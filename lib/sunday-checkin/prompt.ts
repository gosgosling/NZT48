import "server-only";
import { addHours } from "date-fns";
import { db } from "../db/client";
import { settings } from "../db/schema";
import { eq } from "drizzle-orm";
import { hasCompletedWeeklyCheckin } from "../kpi/checkin-score";
import {
  currentWeekPeriod,
  isInSundayCheckinWindow,
} from "./schedule";

const SNOOZE_HOURS = 1;

function snoozeKey(periodStart: string): string {
  return `checkin_prompt_until_${periodStart}`;
}

export function getCheckinPromptSnoozeUntil(periodStart: string): Date | null {
  const row = db
    .select()
    .from(settings)
    .where(eq(settings.key, snoozeKey(periodStart)))
    .get();
  if (!row?.value) return null;
  const d = new Date(row.value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function isCheckinPromptSnoozed(
  periodStart: string,
  now: Date = new Date(),
): boolean {
  const until = getCheckinPromptSnoozeUntil(periodStart);
  return until != null && now < until;
}

export function snoozeCheckinPromptOneHour(
  periodStart: string,
  now: Date = new Date(),
): void {
  const until = addHours(now, SNOOZE_HOURS).toISOString();
  const key = snoozeKey(periodStart);
  db.delete(settings).where(eq(settings.key, key)).run();
  db.insert(settings).values({ key, value: until }).run();
}

export function clearCheckinPromptSnooze(periodStart: string): void {
  db.delete(settings).where(eq(settings.key, snoozeKey(periodStart))).run();
}

/** Показать модалку чекина: вс 18:00–23:59, чекин не сделан, не отложен. */
export function shouldShowSundayCheckinPrompt(now: Date = new Date()): boolean {
  if (!isInSundayCheckinWindow(now)) return false;
  const week = currentWeekPeriod(now);
  if (hasCompletedWeeklyCheckin(week.start)) return false;
  if (isCheckinPromptSnoozed(week.start, now)) return false;
  return true;
}
