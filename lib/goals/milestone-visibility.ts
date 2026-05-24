/** Служебный milestone для календаря (конец года/квартала), в UI целей не показывается. */
export const PERIOD_DEADLINE_MARKER = "__period_deadline__";

export function isPeriodDeadlineMilestone(m: {
  description: string | null;
}): boolean {
  return m.description === PERIOD_DEADLINE_MARKER;
}

/** Задачи и этапы, видимые пользователю (без служебного дедлайна периода). */
export function userMilestones<T extends { description: string | null }>(
  milestones: T[],
): T[] {
  return milestones.filter((m) => !isPeriodDeadlineMilestone(m));
}

/**
 * В дереве целей: только задачи на сегодня; если их нет — одна ближайшая будущая
 * (или одна просроченная, если будущих нет).
 */
export function treeFocusMilestones<
  T extends { description: string | null; dueDate: string; status: string },
>(milestones: T[], today: string = isoToday()): T[] {
  const visible = userMilestones(milestones);
  const active = visible.filter((m) => m.status !== "done");

  const dueToday = active.filter((m) => m.dueDate === today);
  if (dueToday.length > 0) {
    return [...dueToday].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }

  const future = active
    .filter((m) => m.dueDate > today)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  if (future.length > 0) {
    return [future[0]];
  }

  const overdue = active
    .filter((m) => m.dueDate < today)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  if (overdue.length > 0) {
    return [overdue[0]];
  }

  return [];
}

/** Фокус в дереве и остальные активные этапы (для раскрытия полного плана). */
export function splitTreeMilestones<
  T extends {
    id: number;
    description: string | null;
    dueDate: string;
    status: string;
  },
>(milestones: T[], today: string = isoToday()): { focus: T[]; rest: T[] } {
  const focus = treeFocusMilestones(milestones, today);
  const focusIds = new Set(focus.map((m) => m.id));
  const rest = userMilestones(milestones)
    .filter((m) => m.status !== "done" && !focusIds.has(m.id))
    .sort(
      (a, b) =>
        a.dueDate.localeCompare(b.dueDate) ||
        String(a.id).localeCompare(String(b.id)),
    );
  return { focus, rest };
}

function isoToday(): string {
  return new Date().toISOString().slice(0, 10);
}

/** @deprecated Используйте focusGoalProgress / quarterlyGoalProgress / annualGoalProgress */
export function progressForGoal(
  goalStatus: "active" | "done" | "archived",
  milestones: Array<{ status: string; description: string | null }>,
): number {
  const visible = userMilestones(milestones);
  if (visible.length === 0) {
    return goalStatus === "done" ? 100 : 0;
  }
  const done = visible.filter((m) => m.status === "done").length;
  return Math.round((done / visible.length) * 100);
}
