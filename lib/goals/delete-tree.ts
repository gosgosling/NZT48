import "server-only";
import { db } from "../db/client";
import { goals } from "../db/schema";
import { eq } from "drizzle-orm";

/** Удаляет цель и все дочерние (квартальные под годовой и т.д.). Дедлайны удаляются каскадом. */
export function deleteGoalTree(goalId: number): void {
  const children = db
    .select({ id: goals.id })
    .from(goals)
    .where(eq(goals.parentGoalId, goalId))
    .all();

  for (const child of children) {
    deleteGoalTree(child.id);
  }

  db.delete(goals).where(eq(goals.id, goalId)).run();
}

/** Квартальные цели, у которых родитель уже удалён — «призраки» в БД. */
export function cleanupOrphanGoals(): number {
  const all = db.select({ id: goals.id, parentGoalId: goals.parentGoalId }).from(goals).all();
  const ids = new Set(all.map((g) => g.id));
  const orphanIds = all
    .filter((g) => g.parentGoalId != null && !ids.has(g.parentGoalId))
    .map((g) => g.id);

  for (const id of orphanIds) {
    deleteGoalTree(id);
  }
  return orphanIds.length;
}
