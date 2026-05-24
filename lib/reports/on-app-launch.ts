import "server-only";
import {
  autoGenerateScheduledReports,
  pruneEmptyReports,
} from "./auto-generate";
import { generateMissedWeeklyReportIfNeeded } from "../sunday-checkin/missed-report";
import type { ReportRow } from "../queries/reports";

/** Отчёты при запуске: пропущенная неделя без чекина, затем квартал/год по расписанию. */
export async function runReportsOnAppLaunch(
  now: Date = new Date(),
): Promise<ReportRow[]> {
  await pruneEmptyReports();
  const generated: ReportRow[] = [];

  const missed = await generateMissedWeeklyReportIfNeeded(now);
  if (missed) generated.push(missed);

  const scheduled = await autoGenerateScheduledReports(now);
  generated.push(...scheduled);

  return generated;
}
