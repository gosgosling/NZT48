import "server-only";
import { endOfDay, getDay, parseISO, subWeeks } from "date-fns";
import { getPeriod, type Period } from "../kpi/periods";

export const SUNDAY_CHECKIN_START_HOUR = 18;

/** Воскресенье с 18:00 до конца дня — окно чекина. */
export function isInSundayCheckinWindow(now: Date = new Date()): boolean {
  return getDay(now) === 0 && now.getHours() >= SUNDAY_CHECKIN_START_HOUR;
}

/** Неделя закрыта: понедельник 00:00 после воскресенья period.end. */
export function isWeekPeriodClosed(period: Period, now: Date = new Date()): boolean {
  const weekEnd = endOfDay(parseISO(`${period.end}T12:00:00`));
  return now > weekEnd;
}

export function previousWeekPeriod(now: Date = new Date()): Period {
  return getPeriod("weekly", subWeeks(now, 1));
}

export function currentWeekPeriod(now: Date = new Date()): Period {
  return getPeriod("weekly", now);
}
