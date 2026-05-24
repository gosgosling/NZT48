/** Годовые и квартальные цели в UI всегда считаются «крупными». */
export function isInherentlyMajorGoalType(
  goalType: string,
): boolean {
  return goalType === "annual" || goalType === "quarterly";
}

/** Бейдж «крупная» у подзадачи (milestone) — только если отмечено вручную. */
export function isMajorMilestone(m: { isMajor: boolean }): boolean {
  return m.isMajor;
}
