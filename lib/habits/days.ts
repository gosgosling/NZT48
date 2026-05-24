import { dayOfWeekLabel } from "./labels";

export const ALL_DAYS_OF_WEEK = [1, 2, 3, 4, 5, 6, 7] as const;
export const WEEKDAYS = [1, 2, 3, 4, 5] as const;
export const WEEKEND_DAYS = [6, 7] as const;

export function normalizeDaysOfWeek(days: number[]): number[] {
  const uniq = [...new Set(days.filter((d) => d >= 1 && d <= 7))];
  return uniq.sort((a, b) => a - b);
}

export function serializeDaysOfWeek(days: number[]): string {
  return normalizeDaysOfWeek(days).join(",");
}

export function parseDaysOfWeek(
  serialized: string | null | undefined,
  fallbackDay?: number,
): number[] {
  if (serialized?.trim()) {
    const parsed = serialized
      .split(",")
      .map((s) => parseInt(s.trim(), 10))
      .filter((d) => d >= 1 && d <= 7);
    if (parsed.length > 0) return normalizeDaysOfWeek(parsed);
  }
  if (fallbackDay != null && fallbackDay >= 1 && fallbackDay <= 7) {
    return [fallbackDay];
  }
  return [1];
}

export function habitMatchesDay(days: number[], isoDayOfWeek: number): boolean {
  return days.includes(isoDayOfWeek);
}

export function formatDaysOfWeek(days: number[]): string {
  const d = normalizeDaysOfWeek(days);
  if (d.length === 7) return "Каждый день";
  if (
    d.length === 5 &&
    WEEKDAYS.every((wd) => d.includes(wd)) &&
    !WEEKEND_DAYS.some((wd) => d.includes(wd))
  ) {
    return "Будни";
  }
  if (
    d.length === 2 &&
    WEEKEND_DAYS.every((wd) => d.includes(wd)) &&
    !WEEKDAYS.some((wd) => d.includes(wd))
  ) {
    return "Выходные";
  }
  return d.map((n) => dayOfWeekLabel(n)).join(", ");
}

export function primaryDayOfWeek(days: number[]): number {
  return normalizeDaysOfWeek(days)[0] ?? 1;
}
