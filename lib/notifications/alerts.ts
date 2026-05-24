import "server-only";
import { getWeeklyReviewStatus } from "../weekly-review/status";
import type { ReportRow } from "../queries/reports";
import { getSeenReportIds } from "./seen-reports";
import { shouldShowSundayCheckinPrompt } from "../sunday-checkin/prompt";

export type SundayReviewAlert = {
  kind: "sunday-review";
  label: string;
  periodStart: string;
  periodEnd: string;
};

export type NewReportsAlert = {
  kind: "new-reports";
  reports: ReportRow[];
};

export type DashboardAlert = SundayReviewAlert | NewReportsAlert;

export async function getDashboardAlerts(
  freshlyGenerated: ReportRow[] = [],
): Promise<DashboardAlert[]> {
  const alerts: DashboardAlert[] = [];
  const review = await getWeeklyReviewStatus();

  if (shouldShowSundayCheckinPrompt()) {
    alerts.push({
      kind: "sunday-review",
      label: review.currentWeek.label,
      periodStart: review.currentWeek.start,
      periodEnd: review.currentWeek.end,
    });
  }

  const seen = new Set(getSeenReportIds());
  const unseen = freshlyGenerated.filter((r) => !seen.has(r.id));
  if (unseen.length > 0) {
    alerts.push({ kind: "new-reports", reports: unseen });
  }

  return alerts;
}
