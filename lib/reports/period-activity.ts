import "server-only";
import { db } from "../db/client";
import { checkins, goals, habitCompletions, milestones, scoreEvents } from "../db/schema";
import { and, eq, gte, lte, sql } from "drizzle-orm";
import { hasRelevantScoreInRange } from "../kpi/relevant-activity";

/** Есть ли смысл автоматически генерировать отчёт за период (актуальная активность). */
export function periodHasActivity(periodStart: string, periodEnd: string): boolean {
  if (hasRelevantScoreInRange(periodStart, periodEnd)) return true;

  const doneMs =
    db
      .select({ c: sql<number>`COUNT(*)` })
      .from(milestones)
      .innerJoin(goals, eq(milestones.goalId, goals.id))
      .where(
        and(
          eq(milestones.status, "done"),
          gte(milestones.completedAt, periodStart),
          lte(milestones.completedAt, periodEnd + "T23:59:59"),
        ),
      )
      .all()[0]?.c ?? 0;

  if (doneMs > 0) return true;

  const habits =
    db
      .select({ c: sql<number>`COUNT(*)` })
      .from(habitCompletions)
      .where(
        and(
          gte(habitCompletions.scheduledDate, periodStart),
          lte(habitCompletions.scheduledDate, periodEnd),
        ),
      )
      .all()[0]?.c ?? 0;

  if (habits > 0) return true;

  const checkin =
    db
      .select({ c: sql<number>`COUNT(*)` })
      .from(checkins)
      .where(
        and(
          gte(checkins.periodStart, periodStart),
          lte(checkins.periodEnd, periodEnd),
        ),
      )
      .all()[0]?.c ?? 0;

  return checkin > 0;
}

export function isReportEmpty(summaryJson: string | null, indexValue: number | null): boolean {
  if ((indexValue ?? 0) > 0) return false;
  if (!summaryJson) return true;
  try {
    const s = JSON.parse(summaryJson) as {
      points?: number;
      completed?: number;
      missed?: number;
    };
    return (s.points ?? 0) === 0 && (s.completed ?? 0) === 0 && (s.missed ?? 0) === 0;
  } catch {
    return true;
  }
}
