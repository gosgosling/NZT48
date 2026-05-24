import "server-only";
import { db } from "../db/client";
import { scoreEvents } from "../db/schema";
import { and, eq, inArray } from "drizzle-orm";

const MILESTONE_DONE_ACTIONS = [
  "micro_done",
  "major_done",
  "overdue_done",
] as const;

/** Убирает очки за выполнение этапа при отмене «выполнено». */
export function revokeMilestoneScoreEvents(milestoneId: number): void {
  db.delete(scoreEvents)
    .where(
      and(
        eq(scoreEvents.milestoneId, milestoneId),
        inArray(scoreEvents.actionType, [...MILESTONE_DONE_ACTIONS]),
      ),
    )
    .run();
}

export function habitCompletionScoreComment(
  title: string,
  scheduledDate: string,
  time: string,
): string {
  return `${title} (${scheduledDate} ${time})`;
}

/** Убирает очки за выполнение привычки при отмене отметки. */
export function revokeHabitScoreEvent(
  sphereId: number,
  comment: string,
): void {
  db.delete(scoreEvents)
    .where(
      and(
        eq(scoreEvents.actionType, "habit_done"),
        eq(scoreEvents.sphereId, sphereId),
        eq(scoreEvents.comment, comment),
      ),
    )
    .run();
}
