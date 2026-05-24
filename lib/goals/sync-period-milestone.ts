import "server-only";
import { db } from "../db/client";
import { goals, milestones } from "../db/schema";
import { and, eq, or } from "drizzle-orm";
import { periodEndForGoal } from "./period-deadline";
import { PERIOD_DEADLINE_MARKER } from "./milestone-visibility";

export { PERIOD_DEADLINE_MARKER };

function milestoneStatusFromGoal(
  goalStatus: string,
  current: string,
): "pending" | "in_progress" | "done" | "missed" {
  if (goalStatus === "done") return "done";
  if (goalStatus === "archived") return current as "pending" | "in_progress" | "done" | "missed";
  return current === "done" ? "pending" : (current as "pending" | "in_progress" | "done" | "missed");
}

/** Проставляет targetDate и дедлайн-milestone на конец года/квартала. */
export function syncPeriodDeadlineForGoalId(goalId: number): void {
  const goal = db.select().from(goals).where(eq(goals.id, goalId)).get();
  if (!goal || (goal.type !== "annual" && goal.type !== "quarterly")) return;

  const dueDate = periodEndForGoal(goal);
  if (!dueDate) return;

  if (goal.targetDate !== dueDate) {
    db.update(goals).set({ targetDate: dueDate }).where(eq(goals.id, goalId)).run();
  }

  const tagged = db
    .select()
    .from(milestones)
    .where(
      and(eq(milestones.goalId, goalId), eq(milestones.description, PERIOD_DEADLINE_MARKER)),
    )
    .all();

  if (tagged.length > 0) {
    const primary = tagged[0];
    db.update(milestones)
      .set({
        title: goal.title,
        dueDate,
        isMajor: true,
        status: milestoneStatusFromGoal(goal.status, primary.status),
      })
      .where(eq(milestones.id, primary.id))
      .run();
    for (const extra of tagged.slice(1)) {
      db.delete(milestones).where(eq(milestones.id, extra.id)).run();
    }
    return;
  }

  const msStatus = milestoneStatusFromGoal(goal.status, "pending");
  db.insert(milestones)
    .values({
      goalId,
      title: goal.title,
      description: PERIOD_DEADLINE_MARKER,
      dueDate,
      isMajor: true,
      status: msStatus,
    })
    .run();
}

export function syncAllPeriodDeadlines(): number {
  const list = db
    .select()
    .from(goals)
    .where(or(eq(goals.type, "annual"), eq(goals.type, "quarterly")))
    .all();

  for (const g of list) {
    syncPeriodDeadlineForGoalId(g.id);
  }
  return list.length;
}
