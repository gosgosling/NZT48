import "server-only";
import { db } from "../db/client";
import { reports } from "../db/schema";
import { and, eq } from "drizzle-orm";
import { hasCompletedWeeklyCheckin } from "../kpi/checkin-score";
import { generateOneWeeklyReport } from "../reports/auto-generate";
import type { ReportRow } from "../queries/reports";
import { isWeekPeriodClosed, previousWeekPeriod } from "./schedule";
import { periodHasActivity } from "../reports/period-activity";

function weeklyReportExists(periodStart: string): boolean {
  return !!db
    .select({ id: reports.id })
    .from(reports)
    .where(and(eq(reports.type, "weekly"), eq(reports.periodStart, periodStart)))
    .get();
}

/**
 * Если неделя закрылась без чекина — отчёт при следующем запуске приложения.
 * Не создаёт отчёт за текущую неделю до её окончания.
 */
export async function generateMissedWeeklyReportIfNeeded(
  now: Date = new Date(),
): Promise<ReportRow | null> {
  const period = previousWeekPeriod(now);
  if (!isWeekPeriodClosed(period, now)) return null;
  if (hasCompletedWeeklyCheckin(period.start)) return null;
  if (weeklyReportExists(period.start)) return null;
  if (!periodHasActivity(period.start, period.end)) return null;

  return generateOneWeeklyReport(period.startDate);
}
