import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { goals } from "@/lib/db/schema";
import { revalidateGoalsData } from "@/lib/revalidate";
import { deleteGoalTree } from "@/lib/goals/delete-tree";
import { syncPeriodDeadlineForGoalId } from "@/lib/goals/sync-period-milestone";
import { eq } from "drizzle-orm";
import { z } from "zod";

const PatchSchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().optional().nullable(),
  status: z.enum(["active", "done", "archived"]).optional(),
  targetDate: z.string().optional().nullable(),
  quarter: z.number().int().min(1).max(4).optional(),
  year: z.number().int().optional(),
  weight: z.number().int().min(1).max(10).optional(),
});

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const body = await req.json();
  const parsed = PatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.format() }, { status: 400 });
  }
  const goalId = parseInt(id, 10);
  db.update(goals).set(parsed.data).where(eq(goals.id, goalId)).run();

  const goal = db.select().from(goals).where(eq(goals.id, goalId)).get();
  if (goal && (goal.type === "annual" || goal.type === "quarterly")) {
    syncPeriodDeadlineForGoalId(goalId);
  }

  revalidateGoalsData();
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  deleteGoalTree(parseInt(id, 10));
  revalidateGoalsData();
  return NextResponse.json({ ok: true });
}
