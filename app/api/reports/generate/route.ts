import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { reports } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";
import { writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { renderReportPdf } from "@/lib/pdf/renderer";
import { isPeriodBeforeAppUse } from "@/lib/settings/app-meta";
import { isReportDeclined } from "@/lib/reports/report-decline";
import { getPeriod } from "@/lib/kpi/periods";
import { revalidateReportsData } from "@/lib/revalidate";
import { z } from "zod";

const Schema = z.object({
  type: z.enum(["weekly", "monthly", "quarterly", "annual"]),
  ref: z.string().optional(),
  isAuto: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const parsed = Schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.format() }, { status: 400 });
  }

  const ref = parsed.data.ref ? new Date(parsed.data.ref) : new Date();
  const period = getPeriod(parsed.data.type, ref);

  if (isPeriodBeforeAppUse(period.end)) {
    return NextResponse.json(
      {
        error: "before_app",
        message: "Отчёт за период до начала работы с NZT48 не создаётся.",
      },
      { status: 400 },
    );
  }

  if ((parsed.data.isAuto ?? false) && isReportDeclined(period.start)) {
    return NextResponse.json(
      {
        error: "declined",
        message: "Вы отклонили автоматический отчёт за этот период.",
      },
      { status: 400 },
    );
  }

  const { buffer, payload } = await renderReportPdf(parsed.data.type, ref);

  const existing = db
    .select()
    .from(reports)
    .where(
      and(
        eq(reports.type, parsed.data.type),
        eq(reports.periodStart, payload.period.start),
      ),
    )
    .get();

  if (existing) {
    return NextResponse.json({ ok: true, report: existing, existing: true });
  }

  const dir = resolve(process.cwd(), "generated-reports");
  if (!existsSync(dir)) await mkdir(dir, { recursive: true });

  const fname = `${parsed.data.type}-${payload.period.start}.pdf`;
  const path = resolve(dir, fname);
  await writeFile(path, buffer);

  const inserted = db
    .insert(reports)
    .values({
      type: parsed.data.type,
      periodStart: payload.period.start,
      periodEnd: payload.period.end,
      isAuto: parsed.data.isAuto ?? false,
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

  revalidateReportsData();
  return NextResponse.json({ ok: true, report: inserted[0], path: fname });
}
