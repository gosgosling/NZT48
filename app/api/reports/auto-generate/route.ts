import { NextResponse } from "next/server";
import { autoGenerateMissingReports } from "@/lib/reports/auto-generate";
import { revalidateReportsData } from "@/lib/revalidate";

/** Фоновая автогенерация — не блокирует загрузку страницы отчётов. */
export async function POST() {
  const generated = await autoGenerateMissingReports();
  if (generated.length > 0) revalidateReportsData();
  return NextResponse.json({ ok: true, generated });
}
