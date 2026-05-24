import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { goals, habits } from "@/lib/db/schema";
import { revalidateGoalsData } from "@/lib/revalidate";
import {
  normalizeDaysOfWeek,
  primaryDayOfWeek,
  serializeDaysOfWeek,
} from "@/lib/habits/days";
import { eq } from "drizzle-orm";
import { z } from "zod";

const PatchSchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().optional().nullable(),
  goalId: z.number().int().positive().nullable().optional(),
  dayOfWeek: z.number().int().min(1).max(7).optional(),
  daysOfWeek: z.array(z.number().int().min(1).max(7)).min(1).max(7).optional(),
  time: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const body = await req.json();
  const parsed = PatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.format() }, { status: 400 });
  }

  const updates: Record<string, unknown> = { ...parsed.data };
  delete updates.daysOfWeek;
  delete updates.dayOfWeek;

  if (parsed.data.daysOfWeek) {
    const days = normalizeDaysOfWeek(parsed.data.daysOfWeek);
    updates.daysOfWeek = serializeDaysOfWeek(days);
    updates.dayOfWeek = primaryDayOfWeek(days);
  } else if (parsed.data.dayOfWeek != null) {
    const days = [parsed.data.dayOfWeek];
    updates.daysOfWeek = serializeDaysOfWeek(days);
    updates.dayOfWeek = parsed.data.dayOfWeek;
  }

  if (parsed.data.goalId !== undefined) {
    if (parsed.data.goalId === null) {
      updates.goalId = null;
    } else {
      const habit = db.select().from(habits).where(eq(habits.id, parseInt(id, 10))).get();
      const goal = db
        .select()
        .from(goals)
        .where(eq(goals.id, parsed.data.goalId))
        .get();
      if (!goal || (goal.type !== "annual" && goal.type !== "quarterly")) {
        return NextResponse.json({ error: "goal_invalid" }, { status: 400 });
      }
      updates.goalId = parsed.data.goalId;
      if (habit && goal.sphereId !== habit.sphereId) {
        updates.sphereId = goal.sphereId;
      }
    }
  }

  db.update(habits).set(updates).where(eq(habits.id, parseInt(id, 10))).run();
  revalidateGoalsData();
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  db.delete(habits).where(eq(habits.id, parseInt(id, 10))).run();
  revalidateGoalsData();
  return NextResponse.json({ ok: true });
}
