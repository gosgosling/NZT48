import type { FocusGoalNode } from "@/lib/queries/goals";
import type { HabitRow } from "@/lib/queries/habits";

export function habitsForSphere(habits: HabitRow[], sphereId: number): HabitRow[] {
  return habits.filter((h) => h.sphereId === sphereId);
}

export function habitsForGoal(habits: HabitRow[], goalId: number): HabitRow[] {
  return habits.filter((h) => h.goalId === goalId);
}

/** Привычки сферы без привязки к годовой/квартальной цели. */
export function habitsUnlinkedForSphere(
  habits: HabitRow[],
  sphereId: number,
): HabitRow[] {
  return habits.filter((h) => h.sphereId === sphereId && h.goalId == null);
}

export function mergeHabitsById(...lists: HabitRow[][]): HabitRow[] {
  const map = new Map<number, HabitRow>();
  for (const list of lists) {
    for (const h of list) map.set(h.id, h);
  }
  return [...map.values()];
}

export function focusGoalsForParent(
  goals: FocusGoalNode[],
  parentId: number,
  type?: "weekly" | "monthly",
): FocusGoalNode[] {
  return goals.filter(
    (g) =>
      g.parentGoalId === parentId && (type == null || g.type === type),
  );
}

/** Цели сферы без привязки к годовой/квартальной в этой сфере. */
export function orphanFocusGoals(
  weekly: FocusGoalNode[],
  monthly: FocusGoalNode[],
  linkedParentIds: Set<number>,
): { weekly: FocusGoalNode[]; monthly: FocusGoalNode[] } {
  const isOrphan = (g: FocusGoalNode) =>
    g.parentGoalId == null || !linkedParentIds.has(g.parentGoalId);

  return {
    weekly: weekly.filter(isOrphan),
    monthly: monthly.filter(isOrphan),
  };
}

export function linkedParentIdsForSphere(
  annualIds: number[],
  quarterlyIds: number[],
): Set<number> {
  return new Set([...annualIds, ...quarterlyIds]);
}
