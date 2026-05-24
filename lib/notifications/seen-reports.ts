import "server-only";
import { db } from "../db/client";
import { settings } from "../db/schema";
import { eq } from "drizzle-orm";

const SEEN_REPORTS_KEY = "seen_report_ids";

export function getSeenReportIds(): number[] {
  const row = db
    .select()
    .from(settings)
    .where(eq(settings.key, SEEN_REPORTS_KEY))
    .get();
  if (!row) return [];
  try {
    const parsed = JSON.parse(row.value) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is number => typeof id === "number");
  } catch {
    return [];
  }
}

export function markReportsSeen(reportIds: number[]): void {
  if (reportIds.length === 0) return;
  const seen = new Set(getSeenReportIds());
  for (const id of reportIds) seen.add(id);
  const value = JSON.stringify([...seen]);
  db.delete(settings).where(eq(settings.key, SEEN_REPORTS_KEY)).run();
  db.insert(settings)
    .values({ key: SEEN_REPORTS_KEY, value })
    .run();
}
