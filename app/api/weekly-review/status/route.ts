import { NextResponse } from "next/server";
import { getWeeklyReviewStatus } from "@/lib/weekly-review/status";

export async function GET() {
  return NextResponse.json(await getWeeklyReviewStatus());
}
