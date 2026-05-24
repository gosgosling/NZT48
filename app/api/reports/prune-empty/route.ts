import { NextResponse } from "next/server";
import { pruneEmptyReports } from "@/lib/reports/auto-generate";
import { revalidateReportsData } from "@/lib/revalidate";

export async function POST() {
  const removed = await pruneEmptyReports();
  revalidateReportsData();
  return NextResponse.json({ ok: true, removed });
}
