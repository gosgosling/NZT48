import "server-only";
import { db } from "../db/client";
import { checkins, scoreEvents } from "../db/schema";
import { and, eq } from "drizzle-orm";
import { format } from "date-fns";
import { getRules } from "./score";
import { maybeAwardStreakBonus } from "./streak";
import { isWeeklyCheckinComplete } from "./checkin-complete";

export function weeklyCheckinScoreComment(
  periodStart: string,
  periodEnd: string,
): string {
  return `Чекин ${periodStart} — ${periodEnd}`;
}

export function parseWeeklyCheckinPeriodStart(
  comment: string | null,
): string | null {
  if (!comment) return null;
  const m = comment.match(/^Чекин (\d{4}-\d{2}-\d{2}) — \d{4}-\d{2}-\d{2}$/);
  return m?.[1] ?? null;
}

export function hasWeeklyCheckin(periodStart: string): boolean {
  return hasCompletedWeeklyCheckin(periodStart);
}

export function hasCompletedWeeklyCheckin(periodStart: string): boolean {
  const row = db
    .select()
    .from(checkins)
    .where(
      and(eq(checkins.type, "weekly"), eq(checkins.periodStart, periodStart)),
    )
    .get();
  if (!row) return false;
  return isWeeklyCheckinComplete(row.reflection, row.mood);
}

export function weeklyCheckinScoreIsValid(comment: string | null): boolean {
  const periodStart = parseWeeklyCheckinPeriodStart(comment);
  if (!periodStart) return false;
  return hasCompletedWeeklyCheckin(periodStart);
}

export function syncWeeklyCheckinScore(periodStart: string, periodEnd: string): void {
  if (hasCompletedWeeklyCheckin(periodStart)) {
    awardWeeklyCheckinScore(periodStart, periodEnd);
  } else {
    revokeWeeklyCheckinScore(periodStart);
  }
}

export function revokeWeeklyCheckinScore(periodStart: string): void {
  const rows = db
    .select()
    .from(scoreEvents)
    .where(eq(scoreEvents.actionType, "weekly_checkin"))
    .all();
  for (const row of rows) {
    if (parseWeeklyCheckinPeriodStart(row.comment) === periodStart) {
      db.delete(scoreEvents).where(eq(scoreEvents.id, row.id)).run();
    }
  }
}

export function awardWeeklyCheckinScore(
  periodStart: string,
  periodEnd: string,
): void {
  revokeWeeklyCheckinScore(periodStart);
  const today = format(new Date(), "yyyy-MM-dd");
  const rules = getRules();
  db.insert(scoreEvents)
    .values({
      occurredDate: today,
      actionType: "weekly_checkin",
      points: rules.weekly_checkin,
      comment: weeklyCheckinScoreComment(periodStart, periodEnd),
    })
    .run();
  maybeAwardStreakBonus();
}
