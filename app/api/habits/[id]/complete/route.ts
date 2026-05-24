import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { habitCompletions, habits, scoreEvents } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { format } from "date-fns";
import { getRules } from "@/lib/kpi/score";
import { maybeAwardStreakBonus } from "@/lib/kpi/streak";
import {
  habitCompletionScoreComment,
  revokeHabitScoreEvent,
} from "@/lib/kpi/revoke-score";
import { revalidateGoalsData } from "@/lib/revalidate";
import { z } from "zod";

const BodySchema = z.object({
  scheduledDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  undo: z.boolean().optional(),
});

export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const habitId = parseInt(id, 10);
  const body = await req.json();
  const parsed = BodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.format() }, { status: 400 });
  }

  const habit = db.select().from(habits).where(eq(habits.id, habitId)).get();
  if (!habit) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const { scheduledDate, undo } = parsed.data;

  if (undo) {
    db.delete(habitCompletions)
      .where(
        and(
          eq(habitCompletions.habitId, habitId),
          eq(habitCompletions.scheduledDate, scheduledDate),
        ),
      )
      .run();
    revokeHabitScoreEvent(
      habit.sphereId,
      habitCompletionScoreComment(habit.title, scheduledDate, habit.time),
    );
    revalidateGoalsData();
    return NextResponse.json({ ok: true, completed: false });
  }

  const existing = db
    .select()
    .from(habitCompletions)
    .where(
      and(
        eq(habitCompletions.habitId, habitId),
        eq(habitCompletions.scheduledDate, scheduledDate),
      ),
    )
    .get();

  if (existing) {
    return NextResponse.json({ ok: true, completed: true });
  }

  const today = format(new Date(), "yyyy-MM-dd");
  const rules = getRules();

  db.insert(habitCompletions)
    .values({ habitId, scheduledDate })
    .run();

  db.insert(scoreEvents)
    .values({
      occurredDate: today,
      actionType: "habit_done",
      points: rules.habit_done ?? 5,
      sphereId: habit.sphereId,
      comment: habitCompletionScoreComment(
        habit.title,
        scheduledDate,
        habit.time,
      ),
    })
    .run();

  maybeAwardStreakBonus();
  revalidateGoalsData();
  return NextResponse.json({ ok: true, completed: true });
}
