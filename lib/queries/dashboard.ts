import "server-only";
import { db } from "../db/client";
import { goals, milestones, spheres, scoreEvents, habits } from "../db/schema";
import { and, asc, eq, gte, lt, lte, ne, sql } from "drizzle-orm";
import { computeIndex, type SphereBreakdown } from "../kpi/score";
import {
  breakdownBySphereRelevant,
  dailyPointsRelevant,
  indexForWeekRelevant,
} from "../kpi/relevant-activity";
import { getStreakInfo } from "../kpi/streak";
import { getWeekPeriod } from "../kpi/periods";
import { format, subDays } from "date-fns";
import { getHabitOccurrencesForPeriod } from "./habits";

export interface DashboardUpcomingItem {
  kind: "milestone" | "habit";
  id: number;
  title: string;
  dueDate: string;
  daysLeft: number;
  isMajor: boolean;
  sphereName: string;
  sphereColor: string;
  goalTitle: string;
  time?: string;
  scheduledDate?: string;
  completed?: boolean;
}

export interface DashboardData {
  weekOffset: number;
  isCurrentWeek: boolean;
  hasActivePlan: boolean;
  showHistoryHint: boolean;
  isEmptyDashboard: boolean;
  week: {
    label: string;
    start: string;
    end: string;
    index: ReturnType<typeof computeIndex>;
  };
  streak: ReturnType<typeof getStreakInfo>;
  spheres: Array<{
    id: number;
    name: string;
    color: string;
    icon: string;
    points: number;
  }>;
  upcoming: DashboardUpcomingItem[];
  weekHabits: DashboardUpcomingItem[];
  overdue: Array<{
    id: number;
    title: string;
    dueDate: string;
    daysOverdue: number;
    isMajor: boolean;
    sphereName: string;
    sphereColor: string;
    goalTitle: string;
  }>;
  heatmap: Array<{ date: string; points: number }>;
  totals: {
    activeGoals: number;
    openMilestones: number;
    activeHabits: number;
    doneThisWeek: number;
    overdueCount: number;
  };
}

export async function getDashboardData(weekOffset = 0): Promise<DashboardData> {
  const week = getWeekPeriod(weekOffset);
  const weekIndex = indexForWeekRelevant(week.start, week.end);
  const streak = getStreakInfo();

  const sphereList = db.select().from(spheres).orderBy(asc(spheres.order)).all();
  const sphereBreakdown = breakdownBySphereRelevant(week.start, week.end);
  const breakdownMap = new Map<number, SphereBreakdown>(
    sphereBreakdown.map((s) => [s.sphereId, s]),
  );

  const today = format(new Date(), "yyyy-MM-dd");
  const activeGoalFilter = eq(goals.status, "active");

  const upcomingRows = db
    .select({
      id: milestones.id,
      title: milestones.title,
      dueDate: milestones.dueDate,
      isMajor: milestones.isMajor,
      goalTitle: goals.title,
      sphereName: spheres.name,
      sphereColor: spheres.color,
    })
    .from(milestones)
    .innerJoin(goals, eq(milestones.goalId, goals.id))
    .innerJoin(spheres, eq(goals.sphereId, spheres.id))
    .where(
      and(
        activeGoalFilter,
        gte(milestones.dueDate, today),
        ne(milestones.status, "done"),
      ),
    )
    .orderBy(asc(milestones.dueDate))
    .limit(6)
    .all();

  const upcomingMilestones: DashboardUpcomingItem[] = upcomingRows.map((r) => {
    const due = new Date(r.dueDate + "T00:00:00");
    const days = Math.ceil(
      (due.getTime() - new Date(today + "T00:00:00").getTime()) /
        (1000 * 60 * 60 * 24),
    );
    return {
      kind: "milestone" as const,
      id: r.id,
      title: r.title,
      dueDate: r.dueDate,
      daysLeft: days,
      isMajor: r.isMajor,
      goalTitle: r.goalTitle,
      sphereName: r.sphereName,
      sphereColor: r.sphereColor,
    };
  });

  const habitOccurrences = getHabitOccurrencesForPeriod(week.start, week.end);
  const weekHabits: DashboardUpcomingItem[] = habitOccurrences.map((h) => {
    const due = new Date(h.scheduledDate + "T00:00:00");
    const days = Math.ceil(
      (due.getTime() - new Date(today + "T00:00:00").getTime()) /
        (1000 * 60 * 60 * 24),
    );
    return {
      kind: "habit" as const,
      id: h.habitId,
      title: h.title,
      dueDate: h.scheduledDate,
      scheduledDate: h.scheduledDate,
      time: h.time,
      daysLeft: days,
      isMajor: false,
      goalTitle: "привычка",
      sphereName: h.sphereName,
      sphereColor: h.sphereColor,
      completed: h.completed,
    };
  });

  const upcomingHabitsFuture = weekHabits.filter(
    (h) => !h.completed && (h.scheduledDate ?? h.dueDate) >= today,
  );
  const upcoming = [...upcomingMilestones, ...upcomingHabitsFuture]
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 8);

  const overdueRows = db
    .select({
      id: milestones.id,
      title: milestones.title,
      dueDate: milestones.dueDate,
      isMajor: milestones.isMajor,
      goalTitle: goals.title,
      sphereName: spheres.name,
      sphereColor: spheres.color,
    })
    .from(milestones)
    .innerJoin(goals, eq(milestones.goalId, goals.id))
    .innerJoin(spheres, eq(goals.sphereId, spheres.id))
    .where(
      and(
        activeGoalFilter,
        lt(milestones.dueDate, today),
        ne(milestones.status, "done"),
      ),
    )
    .orderBy(asc(milestones.dueDate))
    .all();

  const overdue = overdueRows.map((r) => {
    const due = new Date(r.dueDate + "T00:00:00");
    const days = Math.abs(
      Math.ceil(
        (due.getTime() - new Date(today + "T00:00:00").getTime()) /
          (1000 * 60 * 60 * 24),
      ),
    );
    return {
      id: r.id,
      title: r.title,
      dueDate: r.dueDate,
      daysOverdue: days,
      isMajor: r.isMajor,
      goalTitle: r.goalTitle,
      sphereName: r.sphereName,
      sphereColor: r.sphereColor,
    };
  });

  const heatmapStart = format(subDays(new Date(), 90), "yyyy-MM-dd");
  const heatmap = dailyPointsRelevant(heatmapStart, today);

  const activeGoals =
    db
      .select({ c: sql<number>`COUNT(*)` })
      .from(goals)
      .where(activeGoalFilter)
      .all()[0]?.c ?? 0;

  const openMilestones =
    db
      .select({ c: sql<number>`COUNT(*)` })
      .from(milestones)
      .innerJoin(goals, eq(milestones.goalId, goals.id))
      .where(and(eq(milestones.status, "pending"), activeGoalFilter))
      .all()[0]?.c ?? 0;

  const activeHabits =
    db
      .select({ c: sql<number>`COUNT(*)` })
      .from(habits)
      .where(eq(habits.isActive, true))
      .all()[0]?.c ?? 0;

  const doneThisWeek =
    db
      .select({ c: sql<number>`COUNT(*)` })
      .from(scoreEvents)
      .where(
        and(
          gte(scoreEvents.occurredDate, week.start),
          lte(scoreEvents.occurredDate, week.end),
          sql`${scoreEvents.actionType} IN ('micro_done', 'major_done', 'habit_done')`,
        ),
      )
      .all()[0]?.c ?? 0;

  /** Действия на дашборде: открытые задачи и привычки (годовая цель без дедлайнов — не считается). */
  const hasActivePlan = openMilestones > 0 || activeHabits > 0;

  const showHistoryHint =
    week.isCurrent && !hasActivePlan && weekIndex.eventCount > 0;

  const displayIndex =
    week.isCurrent && !hasActivePlan && weekIndex.eventCount === 0
      ? { ...weekIndex, points: 0, index: 0, zone: "red" as const, positive: 0, negative: 0 }
      : weekIndex;

  const isEmptyDashboard = week.isCurrent && !hasActivePlan;

  return {
    weekOffset: week.weekOffset,
    isCurrentWeek: week.isCurrent,
    hasActivePlan,
    showHistoryHint: isEmptyDashboard ? false : showHistoryHint,
    isEmptyDashboard,
    week: {
      label: week.label,
      start: week.start,
      end: week.end,
      index: displayIndex,
    },
    streak,
    spheres: sphereList.map((s) => ({
      id: s.id,
      name: s.name,
      color: s.color,
      icon: s.icon,
      points: breakdownMap.get(s.id)?.points ?? 0,
    })),
    upcoming,
    weekHabits,
    overdue: week.isCurrent ? overdue : [],
    heatmap,
    totals: {
      activeGoals,
      openMilestones,
      activeHabits,
      doneThisWeek,
      overdueCount: week.isCurrent ? overdue.length : 0,
    },
  };
}
