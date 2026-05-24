import { NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { goals, habits, habitCompletions } from "@/lib/db/schema";
import { cleanupOrphanGoals } from "@/lib/goals/delete-tree";
import { revalidateGoalsData } from "@/lib/revalidate";

/** Удаляет все цели, дедлайны (каскадом) и привычки. */
export async function POST() {
  cleanupOrphanGoals();
  db.delete(habitCompletions).run();
  db.delete(habits).run();
  db.delete(goals).run();
  revalidateGoalsData();
  return NextResponse.json({ ok: true });
}
