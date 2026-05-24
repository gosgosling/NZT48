import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { goals, milestones } from "@/lib/db/schema";
import { revalidateGoalsData } from "@/lib/revalidate";
import { periodEndForGoal } from "@/lib/goals/period-deadline";
import { syncPeriodDeadlineForGoalId } from "@/lib/goals/sync-period-milestone";
import { z } from "zod";

const CreateGoalSchema = z.object({
  sphereId: z.number().int().positive(),
  title: z.string().min(1).max(200),
  description: z.string().optional().nullable(),
  type: z.enum(["annual", "quarterly", "monthly", "weekly"]),
  year: z.number().int(),
  quarter: z.number().int().min(1).max(4).optional().nullable(),
  parentGoalId: z.number().int().optional().nullable(),
  targetDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
  weight: z.number().int().min(1).max(10).optional(),
  createMilestone: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = CreateGoalSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.format() }, { status: 400 });
  }
  const v = parsed.data;
  const periodEnd =
    v.type === "annual" || v.type === "quarterly"
      ? periodEndForGoal({
          type: v.type,
          year: v.year,
          quarter: v.quarter ?? null,
        })
      : null;

  const res = db
    .insert(goals)
    .values({
      sphereId: v.sphereId,
      title: v.title,
      description: v.description ?? null,
      type: v.type,
      year: v.year,
      quarter: v.quarter ?? null,
      parentGoalId: v.parentGoalId ?? null,
      targetDate: periodEnd ?? v.targetDate ?? null,
      weight: v.weight ?? 1,
    })
    .returning()
    .all();

  const goal = res[0];

  if (goal && (v.type === "annual" || v.type === "quarterly")) {
    syncPeriodDeadlineForGoalId(goal.id);
  } else {
    const shouldMilestone =
      v.createMilestone !== false &&
      (v.type === "weekly" || v.type === "monthly") &&
      v.targetDate;

    if (shouldMilestone && goal) {
      db.insert(milestones)
        .values({
          goalId: goal.id,
          title: v.title,
          dueDate: v.targetDate!,
          description: v.description ?? null,
          isMajor: false,
        })
        .run();
    }
  }

  revalidateGoalsData();
  return NextResponse.json(goal);
}

export async function GET() {
  const list = db.select().from(goals).all();
  return NextResponse.json(list);
}
