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

const CreateSchema = z
  .object({
    sphereId: z.number().int().positive(),
    goalId: z.number().int().positive().optional().nullable(),
    title: z.string().min(1).max(200),
    description: z.string().optional().nullable(),
    dayOfWeek: z.number().int().min(1).max(7).optional(),
    daysOfWeek: z.array(z.number().int().min(1).max(7)).min(1).max(7).optional(),
    time: z.string().regex(/^\d{2}:\d{2}$/),
  })
  .refine((d) => (d.daysOfWeek?.length ?? 0) > 0 || d.dayOfWeek != null, {
    message: "Укажите хотя бы один день недели",
  });

function resolveHabitGoal(goalId: number | null | undefined, sphereId: number) {
  if (goalId == null) return { goalId: null as number | null, sphereId };
  const goal = db.select().from(goals).where(eq(goals.id, goalId)).get();
  if (!goal) {
    return { error: "goal_not_found" as const };
  }
  if (goal.type !== "annual" && goal.type !== "quarterly") {
    return { error: "goal_type_invalid" as const };
  }
  if (goal.sphereId !== sphereId) {
    return { goalId, sphereId: goal.sphereId };
  }
  return { goalId, sphereId };
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = CreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.format() }, { status: 400 });
  }
  const v = parsed.data;
  const days = normalizeDaysOfWeek(
    v.daysOfWeek ?? (v.dayOfWeek != null ? [v.dayOfWeek] : [1]),
  );

  const linked = resolveHabitGoal(v.goalId ?? null, v.sphereId);
  if ("error" in linked) {
    return NextResponse.json({ error: linked.error }, { status: 400 });
  }

  const res = db
    .insert(habits)
    .values({
      sphereId: linked.sphereId,
      goalId: linked.goalId,
      title: v.title,
      description: v.description ?? null,
      dayOfWeek: primaryDayOfWeek(days),
      daysOfWeek: serializeDaysOfWeek(days),
      time: v.time,
    })
    .returning()
    .all();
  revalidateGoalsData();
  return NextResponse.json(res[0]);
}

export async function GET() {
  const list = db.select().from(habits).all();
  return NextResponse.json(list);
}
