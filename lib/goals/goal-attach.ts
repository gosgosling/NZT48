import type { GoalsPageData } from "@/lib/queries/goals";

export interface QuarterlyAttachOption {
  id: number;
  title: string;
  quarter: number;
}

export interface AnnualAttachOption {
  annualId: number;
  annualTitle: string;
  sphereName: string;
  quarterlies: QuarterlyAttachOption[];
}

export interface OrphanQuarterlyAttachOption {
  id: number;
  title: string;
  quarter: number;
  sphereName: string;
}

export interface AttachPickerData {
  annuals: AnnualAttachOption[];
  orphanQuarterlies: OrphanQuarterlyAttachOption[];
}

export function getAttachPickerData(
  data: GoalsPageData,
  sphereId?: number,
): AttachPickerData {
  const spheres = sphereId
    ? data.spheres.filter((s) => s.id === sphereId)
    : data.spheres;

  const annuals: AnnualAttachOption[] = [];
  const orphanQuarterlies: OrphanQuarterlyAttachOption[] = [];

  for (const s of spheres) {
    for (const a of s.annuals) {
      annuals.push({
        annualId: a.id,
        annualTitle: a.title,
        sphereName: s.name,
        quarterlies: a.quarterlies.map((q) => ({
          id: q.id,
          title: q.title,
          quarter: q.quarter,
        })),
      });
    }
    for (const q of s.orphanQuarterlies) {
      orphanQuarterlies.push({
        id: q.id,
        title: q.title,
        quarter: q.quarter,
        sphereName: s.name,
      });
    }
  }

  return { annuals, orphanQuarterlies };
}

/** Единственная годовая без кварталов — сразу её id. */
export function tryAutoPickParentGoalId(
  picker: AttachPickerData,
): number | null {
  const { annuals, orphanQuarterlies } = picker;
  if (orphanQuarterlies.length > 0) return null;
  if (annuals.length === 1 && annuals[0].quarterlies.length === 0) {
    return annuals[0].annualId;
  }
  if (annuals.length === 0 && orphanQuarterlies.length === 1) {
    return orphanQuarterlies[0].id;
  }
  return null;
}

export function hasAnyParentOption(picker: AttachPickerData): boolean {
  return picker.annuals.length > 0 || picker.orphanQuarterlies.length > 0;
}

export function findSphereIdForGoal(
  data: GoalsPageData,
  goalId: number,
): number | null {
  for (const s of data.spheres) {
    for (const a of s.annuals) {
      if (a.id === goalId) return s.id;
      for (const q of a.quarterlies) {
        if (q.id === goalId) return s.id;
      }
    }
    for (const q of s.orphanQuarterlies) {
      if (q.id === goalId) return s.id;
    }
    for (const g of [...s.weeklyGoals, ...s.monthlyGoals]) {
      if (g.id === goalId) return s.id;
    }
  }
  return null;
}

/** Годовые цели, сгруппированные по сфере (для общего списка). */
export function groupAnnualsBySphere(
  annuals: AnnualAttachOption[],
): Array<{ sphereName: string; items: AnnualAttachOption[] }> {
  const map = new Map<string, AnnualAttachOption[]>();
  for (const a of annuals) {
    const arr = map.get(a.sphereName) ?? [];
    arr.push(a);
    map.set(a.sphereName, arr);
  }
  return [...map.entries()].map(([sphereName, items]) => ({ sphereName, items }));
}
