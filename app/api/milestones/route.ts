import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { milestones } from "@/lib/db/schema";
import { revalidateGoalsData } from "@/lib/revalidate";
import { z } from "zod";

const CreateMilestoneSchema = z.object({
  goalId: z.number().int().positive(),
  title: z.string().min(1).max(200),
  description: z.string().optional().nullable(),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  isMajor: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = CreateMilestoneSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.format() }, { status: 400 });
  }
  const v = parsed.data;
  const res = db
    .insert(milestones)
    .values({
      goalId: v.goalId,
      title: v.title,
      description: v.description ?? null,
      dueDate: v.dueDate,
      isMajor: v.isMajor ?? false,
    })
    .returning()
    .all();
  revalidateGoalsData();
  return NextResponse.json(res[0]);
}
