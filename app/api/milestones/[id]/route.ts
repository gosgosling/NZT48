import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { milestones, scoreEvents, goals, deadlineMoves } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { format } from "date-fns";
import { getRules } from "@/lib/kpi/score";
import { maybeAwardStreakBonus } from "@/lib/kpi/streak";
import { revokeMilestoneScoreEvents } from "@/lib/kpi/revoke-score";
import { revalidateGoalsData } from "@/lib/revalidate";
import { PERIOD_DEADLINE_MARKER } from "@/lib/goals/milestone-visibility";

const PatchSchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().optional().nullable(),
  status: z.enum(["pending", "in_progress", "done", "missed"]).optional(),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  isMajor: z.boolean().optional(),
  moveReason: z.string().optional(),
});

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const body = await req.json();
  const parsed = PatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.format() }, { status: 400 });
  }

  const msId = parseInt(id, 10);
  const existing = db.select().from(milestones).where(eq(milestones.id, msId)).get();
  if (!existing) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const today = format(new Date(), "yyyy-MM-dd");
  const rules = getRules();
  const goalRow = db.select().from(goals).where(eq(goals.id, existing.goalId)).get();
  const sphereId = goalRow?.sphereId ?? null;

  const updates: Record<string, unknown> = { ...parsed.data };
  delete updates.moveReason;

  if (parsed.data.status === "done" && existing.status !== "done") {
    updates.completedAt = new Date().toISOString();
    const wasOverdue = existing.dueDate < today;
    let points: number;
    let action: "micro_done" | "major_done" | "overdue_done";
    if (wasOverdue) {
      points = rules.overdue_done;
      action = "overdue_done";
    } else if (existing.isMajor) {
      points = rules.major_done;
      action = "major_done";
    } else {
      points = rules.micro_done;
      action = "micro_done";
    }
    db.insert(scoreEvents)
      .values({
        occurredDate: today,
        actionType: action,
        points,
        sphereId,
        goalId: existing.goalId,
        milestoneId: msId,
        comment: wasOverdue
          ? `${existing.title} (закрыт после ${existing.dueDate})`
          : existing.title,
      })
      .run();
    maybeAwardStreakBonus();
  }

  if (parsed.data.status && parsed.data.status !== "done") {
    if (existing.status === "done") {
      updates.completedAt = null;
    }
    // Снимаем очки за выполнение (в т.ч. если статус уже pending, но очки остались).
    revokeMilestoneScoreEvents(msId);
  }

  if (parsed.data.dueDate && parsed.data.dueDate !== existing.dueDate) {
    const oldDue = existing.dueDate;
    const newDue = parsed.data.dueDate;
    const reason = parsed.data.moveReason?.trim();

    if (reason && reason.length > 0) {
      db.insert(deadlineMoves)
        .values({ milestoneId: msId, oldDue, newDue, reason })
        .run();
      db.insert(scoreEvents)
        .values({
          occurredDate: today,
          actionType: "moved_with_reason",
          points: rules.moved_with_reason,
          sphereId,
          goalId: existing.goalId,
          milestoneId: msId,
          comment: reason,
        })
        .run();
    } else if (oldDue < today) {
      db.insert(scoreEvents)
        .values({
          occurredDate: today,
          actionType: "missed_no_reason",
          points: rules.missed_no_reason,
          sphereId,
          goalId: existing.goalId,
          milestoneId: msId,
          comment: `Перенос без причины: ${oldDue} → ${newDue}`,
        })
        .run();
    }
  }

  db.update(milestones).set(updates).where(eq(milestones.id, msId)).run();

  if (
    existing.description === PERIOD_DEADLINE_MARKER &&
    parsed.data.dueDate &&
    goalRow
  ) {
    db.update(goals)
      .set({ targetDate: parsed.data.dueDate })
      .where(eq(goals.id, existing.goalId))
      .run();
  }

  revalidateGoalsData();
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  db.delete(milestones).where(eq(milestones.id, parseInt(id, 10))).run();
  revalidateGoalsData();
  return NextResponse.json({ ok: true });
}
