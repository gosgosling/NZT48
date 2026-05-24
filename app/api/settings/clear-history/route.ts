import { NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { scoreEvents, checkins } from "@/lib/db/schema";
import { revalidateScoreData } from "@/lib/revalidate";

export async function POST() {
  db.delete(scoreEvents).run();
  db.delete(checkins).run();
  revalidateScoreData();
  return NextResponse.json({ ok: true });
}
