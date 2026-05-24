import type { GoalsPageData } from "@/lib/queries/goals";
import { userMilestones } from "./milestone-visibility";

export type GoalEditChild =
  | {
      kind: "quarterly";
      id: number;
      title: string;
      description: string | null;
      quarter: number;
      status: string;
    }
  | {
      kind: "milestone";
      id: number;
      title: string;
      description: string | null;
      dueDate: string;
      isMajor: boolean;
      status: string;
    };

/** Дочерние цели для редактирования внутри родителя (без смены привязки). */
export function getGoalEditChildren(
  data: GoalsPageData,
  goalId: number,
): GoalEditChild[] {
  for (const s of data.spheres) {
    for (const a of s.annuals) {
      if (a.id === goalId) {
        const quarterlies: GoalEditChild[] = a.quarterlies.map((q) => ({
          kind: "quarterly",
          id: q.id,
          title: q.title,
          description: q.description,
          quarter: q.quarter,
          status: q.status,
        }));
        const direct: GoalEditChild[] = userMilestones(a.milestones).map((m) => ({
          kind: "milestone",
          id: m.id,
          title: m.title,
          description: m.description,
          dueDate: m.dueDate,
          isMajor: m.isMajor,
          status: m.status,
        }));
        return [...quarterlies, ...direct];
      }
      for (const q of a.quarterlies) {
        if (q.id === goalId) {
          return userMilestones(q.milestones).map((m) => ({
            kind: "milestone",
            id: m.id,
            title: m.title,
            description: m.description,
            dueDate: m.dueDate,
            isMajor: m.isMajor,
            status: m.status,
          }));
        }
      }
    }
    for (const q of s.orphanQuarterlies) {
      if (q.id === goalId) {
        return userMilestones(q.milestones).map((m) => ({
          kind: "milestone",
          id: m.id,
          title: m.title,
          description: m.description,
          dueDate: m.dueDate,
          isMajor: m.isMajor,
          status: m.status,
        }));
      }
    }
  }
  return [];
}
