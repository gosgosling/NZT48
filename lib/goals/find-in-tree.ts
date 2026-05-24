import type { GoalsPageData, MilestoneNode } from "@/lib/queries/goals";

export type EditableGoalType = "annual" | "quarterly" | "weekly" | "monthly";

export interface EditableGoalInfo {
  goalId: number;
  goalType: EditableGoalType;
  title: string;
  description: string | null;
  quarter?: number;
  targetDate?: string | null;
}

export function findGoalInData(
  data: GoalsPageData,
  goalId: number,
): EditableGoalInfo | null {
  for (const s of data.spheres) {
    for (const a of s.annuals) {
      if (a.id === goalId) {
        return {
          goalId: a.id,
          goalType: "annual",
          title: a.title,
          description: a.description,
        };
      }
      for (const q of a.quarterlies) {
        if (q.id === goalId) {
          return {
            goalId: q.id,
            goalType: "quarterly",
            title: q.title,
            description: q.description,
            quarter: q.quarter,
            targetDate: q.targetDate,
          };
        }
      }
    }
    for (const q of s.orphanQuarterlies) {
      if (q.id === goalId) {
        return {
          goalId: q.id,
          goalType: "quarterly",
          title: q.title,
          description: q.description,
          quarter: q.quarter,
          targetDate: q.targetDate,
        };
      }
    }
    for (const g of [...s.weeklyGoals, ...s.monthlyGoals]) {
      if (g.id === goalId) {
        return {
          goalId: g.id,
          goalType: g.type,
          title: g.title,
          description: g.description,
          targetDate: g.targetDate,
        };
      }
    }
  }
  return null;
}

export function findMilestoneInData(
  data: GoalsPageData,
  milestoneId: number,
): (MilestoneNode & { goalId: number }) | null {
  for (const s of data.spheres) {
    const scan = (ms: MilestoneNode[]) => {
      const m = ms.find((x) => x.id === milestoneId);
      return m ?? null;
    };
    for (const a of s.annuals) {
      const fromAnnual = scan(a.milestones);
      if (fromAnnual) return fromAnnual;
      for (const q of a.quarterlies) {
        const m = scan(q.milestones);
        if (m) return m;
      }
    }
    for (const q of s.orphanQuarterlies) {
      const m = scan(q.milestones);
      if (m) return m;
    }
    for (const g of [...s.weeklyGoals, ...s.monthlyGoals]) {
      const m = scan(g.milestones);
      if (m) return m;
    }
  }
  return null;
}
