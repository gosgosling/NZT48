import "server-only";
import { db } from "../db/client";
import {
  checkins,
  deadlineMoves,
  goals,
  habitCompletions,
  habits,
  milestones,
  scoreEvents,
  spheres,
} from "../db/schema";
import { and, asc, between, desc, eq, gte, lte, sql } from "drizzle-orm";
import { getPlannedMax, type SphereBreakdown } from "../kpi/score";
import {
  breakdownByActionRelevant,
  breakdownBySphereRelevant,
  computeIndexRelevant,
} from "../kpi/relevant-activity";
import { ACTION_LABELS, type ActionType } from "../kpi/rules";
import { getStreakInfo } from "../kpi/streak";
import { getPeriod, getPreviousPeriod, type PeriodType } from "../kpi/periods";

export interface CompletedItem {
  title: string;
  isMajor: boolean;
  sphereName: string;
  sphereColor: string;
  date: string;
}

export interface MissedItem {
  title: string;
  reason: string | null;
  oldDue: string;
  newDue: string | null;
}

export interface ReportPayload {
  period: ReturnType<typeof getPeriod>;
  previous: ReturnType<typeof getPeriod>;
  type: PeriodType;
  index: ReturnType<typeof computeIndexRelevant>;
  previousIndex: ReturnType<typeof computeIndexRelevant>;
  sphereBreakdown: SphereBreakdown[];
  allSpheres: Array<{ id: number; name: string; color: string }>;
  actionBreakdown: Array<{ action: string; points: number; count: number }>;
  completed: CompletedItem[];
  missed: MissedItem[];
  upcoming: Array<{
    title: string;
    dueDate: string;
    isMajor: boolean;
    sphereName: string;
    sphereColor: string;
  }>;
  streak: ReturnType<typeof getStreakInfo>;
  reflection: string | null;
  totalPoints: number;
}

export function buildReportPayload(type: PeriodType, ref: Date = new Date()): ReportPayload {
  const period = getPeriod(type, ref);
  const previous = getPreviousPeriod(type, ref);
  const planned = getPlannedMax();
  const plannedMax =
    type === "weekly"
      ? planned.weekly
      : type === "monthly"
        ? planned.monthly
        : type === "quarterly"
          ? planned.quarterly
          : planned.annual;

  const index = computeIndexRelevant(period.start, period.end, plannedMax);
  const previousIndex = computeIndexRelevant(
    previous.start,
    previous.end,
    plannedMax,
  );

  const sphereBreakdown = breakdownBySphereRelevant(period.start, period.end);
  const allSpheres = db
    .select({ id: spheres.id, name: spheres.name, color: spheres.color })
    .from(spheres)
    .orderBy(asc(spheres.order))
    .all();

  const actionBreakdown = breakdownByActionRelevant(period.start, period.end).map((a) => ({
    action: ACTION_LABELS[a.actionType as ActionType] ?? a.actionType,
    points: a.points,
    count: a.count,
  }));

  const doneRows = db
    .select({
      title: milestones.title,
      isMajor: milestones.isMajor,
      sphereName: spheres.name,
      sphereColor: spheres.color,
      date: milestones.completedAt,
    })
    .from(milestones)
    .innerJoin(goals, eq(milestones.goalId, goals.id))
    .innerJoin(spheres, eq(goals.sphereId, spheres.id))
    .where(
      and(
        eq(milestones.status, "done"),
        gte(milestones.completedAt, period.start),
        lte(milestones.completedAt, period.end + "T23:59:59"),
      ),
    )
    .orderBy(desc(milestones.completedAt))
    .all();

  const habitDoneRows = db
    .select({
      title: habits.title,
      sphereName: spheres.name,
      sphereColor: spheres.color,
      scheduledDate: habitCompletions.scheduledDate,
    })
    .from(habitCompletions)
    .innerJoin(habits, eq(habitCompletions.habitId, habits.id))
    .innerJoin(spheres, eq(habits.sphereId, spheres.id))
    .where(between(habitCompletions.scheduledDate, period.start, period.end))
    .orderBy(desc(habitCompletions.scheduledDate))
    .all();

  const completed: CompletedItem[] = [
    ...doneRows.map((r) => ({
      title: r.title,
      isMajor: r.isMajor,
      sphereName: r.sphereName,
      sphereColor: r.sphereColor,
      date: (r.date ?? "").slice(0, 10),
    })),
    ...habitDoneRows.map((r) => ({
      title: `${r.title} (привычка)`,
      isMajor: false,
      sphereName: r.sphereName,
      sphereColor: r.sphereColor,
      date: r.scheduledDate,
    })),
  ];

  const movesRows = db
    .select({
      title: milestones.title,
      reason: deadlineMoves.reason,
      oldDue: deadlineMoves.oldDue,
      newDue: deadlineMoves.newDue,
    })
    .from(deadlineMoves)
    .innerJoin(milestones, eq(deadlineMoves.milestoneId, milestones.id))
    .where(between(deadlineMoves.movedAt, period.start, period.end + "T23:59:59"))
    .all();

  const missedFromEvents = db
    .select({
      title: milestones.title,
      reason: scoreEvents.comment,
      oldDue: milestones.dueDate,
    })
    .from(scoreEvents)
    .innerJoin(milestones, eq(scoreEvents.milestoneId, milestones.id))
    .where(
      and(
        eq(scoreEvents.actionType, "missed_no_reason"),
        between(scoreEvents.occurredDate, period.start, period.end),
      ),
    )
    .all();

  const missed: MissedItem[] = [
    ...movesRows.map((r) => ({
      title: r.title,
      reason: r.reason,
      oldDue: r.oldDue,
      newDue: r.newDue,
    })),
    ...missedFromEvents.map((r) => ({
      title: r.title,
      reason: r.reason,
      oldDue: r.oldDue,
      newDue: null,
    })),
  ];

  const upcomingRows = db
    .select({
      title: milestones.title,
      dueDate: milestones.dueDate,
      isMajor: milestones.isMajor,
      sphereName: spheres.name,
      sphereColor: spheres.color,
    })
    .from(milestones)
    .innerJoin(goals, eq(milestones.goalId, goals.id))
    .innerJoin(spheres, eq(goals.sphereId, spheres.id))
    .where(
      and(
        eq(goals.status, "active"),
        gte(milestones.dueDate, period.end),
        eq(milestones.status, "pending"),
      ),
    )
    .orderBy(asc(milestones.dueDate))
    .limit(8)
    .all();

  const checkin = db
    .select()
    .from(checkins)
    .where(
      and(
        eq(checkins.type, type),
        eq(checkins.periodStart, period.start),
      ),
    )
    .get();

  return {
    period,
    previous,
    type,
    index,
    previousIndex,
    sphereBreakdown,
    allSpheres,
    actionBreakdown,
    completed,
    missed,
    upcoming: upcomingRows,
    streak: getStreakInfo(),
    reflection: checkin?.reflection ?? null,
    totalPoints: index.points,
  };
}
