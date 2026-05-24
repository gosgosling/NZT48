import "server-only";
import { db } from "../db/client";
import { reports } from "../db/schema";
import { and, eq } from "drizzle-orm";
import { endOfQuarter, endOfYear, getDay, isSameDay } from "date-fns";
import { writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { renderReportPdf } from "../pdf/renderer";
import type { ReportRow } from "../queries/reports";
import { getPeriod, type PeriodType } from "../kpi/periods";
import { periodHasActivity, isReportEmpty } from "./period-activity";
import { isPeriodBeforeAppUse } from "../settings/app-meta";
import { isReportDeclined } from "./report-decline";

function isLastDayOfQuarter(d: Date): boolean {
  return isSameDay(d, endOfQuarter(d));
}

function isLastDayOfYear(d: Date): boolean {
  return isSameDay(d, endOfYear(d));
}

export async function generateOne(
  type: PeriodType,
  ref: Date,
): Promise<ReportRow | null> {
  const period = type === "weekly" ? getPeriod("weekly", ref) : getPeriod(type, ref);

  if (isPeriodBeforeAppUse(period.end)) {
    return null;
  }

  if (isReportDeclined(period.start)) {
    return null;
  }

  if (!periodHasActivity(period.start, period.end)) {
    return null;
  }

  const existing = db
    .select()
    .from(reports)
    .where(and(eq(reports.type, type), eq(reports.periodStart, period.start)))
    .get();

  if (existing && !isReportEmpty(existing.summaryJson, existing.indexValue)) {
    return null;
  }

  if (existing && isReportEmpty(existing.summaryJson, existing.indexValue)) {
    db.delete(reports).where(eq(reports.id, existing.id)).run();
  }

  const { buffer, payload } = await renderReportPdf(type, ref);
  const dir = resolve(process.cwd(), "generated-reports");
  if (!existsSync(dir)) await mkdir(dir, { recursive: true });
  const fname = `${type}-${payload.period.start}.pdf`;
  await writeFile(resolve(dir, fname), buffer);

  const inserted = db
    .insert(reports)
    .values({
      type,
      periodStart: payload.period.start,
      periodEnd: payload.period.end,
      isAuto: true,
      indexValue: payload.index.index,
      summaryJson: JSON.stringify({
        points: payload.index.points,
        max: payload.index.max,
        zone: payload.index.zone,
        completed: payload.completed.length,
        missed: payload.missed.length,
      }),
    })
    .returning()
    .all();

  const r = inserted[0];
  return {
    id: r.id,
    type: r.type,
    periodStart: r.periodStart,
    periodEnd: r.periodEnd,
    generatedAt: r.generatedAt,
    isAuto: r.isAuto,
    indexValue: r.indexValue,
  };
}

/** Только по расписанию: вс — неделя, последний день квартала/года. Без пустых отчётов. */
export async function autoGenerateScheduledReports(
  now: Date = new Date(),
): Promise<ReportRow[]> {
  const generated: ReportRow[] = [];
  const dow = getDay(now);

  // Недельный отчёт — только после чекина или при пропуске (см. generateMissedWeeklyReportIfNeeded).

  if (isLastDayOfQuarter(now)) {
    const q = getPeriod("quarterly", now);
    const row = await generateOne("quarterly", q.startDate);
    if (row) generated.push(row);
  }

  if (isLastDayOfYear(now)) {
    const y = getPeriod("annual", now);
    const row = await generateOne("annual", y.startDate);
    if (row) generated.push(row);
  }

  return generated;
}

/** Устаревший вызов — больше не создаёт пачку пустых отчётов. */
export async function autoGenerateMissingReports(): Promise<ReportRow[]> {
  return autoGenerateScheduledReports();
}

/** После завершённого воскресного чекина. */
export async function autoGenerateWeeklyReportAfterCheckin(
  periodStart: string,
): Promise<ReportRow | null> {
  if (isReportDeclined(periodStart)) return null;
  const period = getPeriod("weekly", new Date(periodStart + "T12:00:00"));
  return generateOne("weekly", period.startDate);
}

export async function generateOneWeeklyReport(
  ref: Date,
): Promise<ReportRow | null> {
  return generateOne("weekly", ref);
}

export async function pruneEmptyReports(): Promise<number> {
  const all = db.select().from(reports).all();
  let n = 0;
  for (const r of all) {
    if (isReportEmpty(r.summaryJson, r.indexValue)) {
      db.delete(reports).where(eq(reports.id, r.id)).run();
      n++;
    }
  }
  return n;
}
