import "server-only";
import { format } from "date-fns";
import { db } from "../db/client";
import { goals, habitCompletions, habits, spheres } from "../db/schema";
import { and, asc, eq, gte, lte } from "drizzle-orm";
import { getHabitOccurrencesInRange } from "../habits/schedule";
import { parseDaysOfWeek } from "../habits/days";

export interface HabitRow {
  id: number;
  sphereId: number;
  goalId: number | null;
  goalTitle: string | null;
  goalType: "annual" | "quarterly" | null;
  title: string;
  description: string | null;
  dayOfWeek: number;
  daysOfWeek: number[];
  time: string;
  isActive: boolean;
  sphereName: string;
  sphereColor: string;
  completedToday: boolean;
}

function mapHabitRow(row: {
  id: number;
  sphereId: number;
  goalId: number | null;
  goalTitle: string | null;
  goalType: string | null;
  title: string;
  description: string | null;
  dayOfWeek: number;
  daysOfWeek: string;
  time: string;
  isActive: boolean;
  sphereName: string;
  sphereColor: string;
}): HabitRow {
  const daysOfWeek = parseDaysOfWeek(row.daysOfWeek, row.dayOfWeek);
  const gt =
    row.goalType === "annual" || row.goalType === "quarterly"
      ? row.goalType
      : null;
  return {
    id: row.id,
    sphereId: row.sphereId,
    goalId: row.goalId,
    goalTitle: row.goalTitle,
    goalType: gt,
    title: row.title,
    description: row.description,
    dayOfWeek: row.dayOfWeek,
    daysOfWeek,
    time: row.time,
    isActive: row.isActive,
    sphereName: row.sphereName,
    sphereColor: row.sphereColor,
    completedToday: false,
  };
}

export function getActiveHabits(): HabitRow[] {
  const rows = db
    .select({
      id: habits.id,
      sphereId: habits.sphereId,
      goalId: habits.goalId,
      goalTitle: goals.title,
      goalType: goals.type,
      title: habits.title,
      description: habits.description,
      dayOfWeek: habits.dayOfWeek,
      daysOfWeek: habits.daysOfWeek,
      time: habits.time,
      isActive: habits.isActive,
      sphereName: spheres.name,
      sphereColor: spheres.color,
    })
    .from(habits)
    .innerJoin(spheres, eq(habits.sphereId, spheres.id))
    .leftJoin(goals, eq(habits.goalId, goals.id))
    .where(eq(habits.isActive, true))
    .orderBy(asc(habits.dayOfWeek), asc(habits.time))
    .all();

  return rows.map(mapHabitRow);
}

export function getActiveHabitsForToday(): HabitRow[] {
  const today = format(new Date(), "yyyy-MM-dd");
  const completedKeys = getHabitCompletionsInRange(today, today);
  return getActiveHabits().map((h) => ({
    ...h,
    completedToday: completedKeys.has(`${h.id}-${today}`),
  }));
}

export function getHabitCompletionsInRange(start: string, end: string): Set<string> {
  const rows = db
    .select({
      habitId: habitCompletions.habitId,
      scheduledDate: habitCompletions.scheduledDate,
    })
    .from(habitCompletions)
    .where(
      and(
        gte(habitCompletions.scheduledDate, start),
        lte(habitCompletions.scheduledDate, end),
      ),
    )
    .all();
  return new Set(rows.map((r) => `${r.habitId}-${r.scheduledDate}`));
}

export function getHabitOccurrencesForPeriod(start: string, end: string) {
  const list = getActiveHabits();
  const completed = getHabitCompletionsInRange(start, end);
  return getHabitOccurrencesInRange(list, start, end, completed);
}
