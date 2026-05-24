import "server-only";
import { endOfQuarter, endOfYear, format } from "date-fns";

/** Конец календарного года: 31.12.YYYY */
export function annualPeriodEnd(year: number): string {
  return format(endOfYear(new Date(year, 6, 1)), "yyyy-MM-dd");
}

/** Конец квартала (Q1 → 31.03, Q2 → 30.06, …) */
export function quarterlyPeriodEnd(year: number, quarter: number): string {
  const q = Math.min(4, Math.max(1, quarter));
  const ref = new Date(year, (q - 1) * 3 + 1, 1);
  return format(endOfQuarter(ref), "yyyy-MM-dd");
}

export function periodEndForGoal(goal: {
  type: string;
  year: number;
  quarter: number | null;
}): string | null {
  if (goal.type === "annual") return annualPeriodEnd(goal.year);
  if (goal.type === "quarterly" && goal.quarter != null) {
    return quarterlyPeriodEnd(goal.year, goal.quarter);
  }
  return null;
}
