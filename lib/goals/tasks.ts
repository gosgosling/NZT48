import type { GoalsPageData, MilestoneNode } from "@/lib/queries/goals";
import { userMilestones } from "@/lib/goals/milestone-visibility";
import { getPeriod } from "@/lib/kpi/periods";
import { addWeeks } from "date-fns";

export interface TaskItem {
  id: number;
  goalId: number;
  title: string;
  dueDate: string;
  status: MilestoneNode["status"];
  isMajor: boolean;
  sphereId: number;
  sphereName: string;
  sphereColor: string;
  goalTitle: string;
  goalType: string;
}

export function collectAllTasks(data: GoalsPageData): TaskItem[] {
  const out: TaskItem[] = [];

  for (const s of data.spheres) {
    const pushMs = (
      ms: MilestoneNode[],
      goalTitle: string,
      goalId: number,
      goalType: string,
    ) => {
      for (const m of userMilestones(ms)) {
        out.push({
          id: m.id,
          goalId,
          title: m.title,
          dueDate: m.dueDate,
          status: m.status,
          isMajor: m.isMajor,
          sphereId: s.id,
          sphereName: s.name,
          sphereColor: s.color,
          goalTitle,
          goalType,
        });
      }
    };

    for (const a of s.annuals) {
      pushMs(a.milestones, a.title, a.id, "annual");
      for (const q of a.quarterlies) {
        pushMs(q.milestones, `${a.title} → ${q.title}`, q.id, "quarterly");
      }
    }
    for (const q of s.orphanQuarterlies) {
      pushMs(q.milestones, q.title, q.id, "quarterly");
    }
    for (const g of s.weeklyGoals) {
      pushMs(g.milestones, g.title, g.id, "weekly");
    }
    for (const g of s.monthlyGoals) {
      pushMs(g.milestones, g.title, g.id, "monthly");
    }
  }

  return out.sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}

export function filterTasksByRange(
  tasks: TaskItem[],
  start: string,
  end: string,
): TaskItem[] {
  return tasks.filter((t) => t.dueDate >= start && t.dueDate <= end);
}

/** Задачи с дедлайном в календарной неделе ref (пн–вс). */
export function getThisWeekTasks(data: GoalsPageData): TaskItem[] {
  const week = getPeriod("weekly");
  return filterTasksByRange(collectAllTasks(data), week.start, week.end);
}

/** Задачи с дедлайном на следующей календарной неделе (вкладка «Следующая неделя»). */
export function getNextWeekTasks(data: GoalsPageData): TaskItem[] {
  const next = getPeriod("weekly", addWeeks(new Date(), 1));
  return filterTasksByRange(collectAllTasks(data), next.start, next.end);
}

export function getThisQuarterTasks(data: GoalsPageData): TaskItem[] {
  const q = getPeriod("quarterly");
  return filterTasksByRange(collectAllTasks(data), q.start, q.end);
}

export interface GoalOption {
  id: number;
  label: string;
  sphereName: string;
}

export function listGoalOptions(data: GoalsPageData, sphereId?: number): GoalOption[] {
  const out: GoalOption[] = [];
  const spheres = sphereId ? data.spheres.filter((s) => s.id === sphereId) : data.spheres;

  for (const s of spheres) {
    for (const g of s.weeklyGoals) {
      out.push({ id: g.id, label: g.title, sphereName: s.name });
    }
    for (const g of s.monthlyGoals) {
      out.push({ id: g.id, label: g.title, sphereName: s.name });
    }
    for (const q of s.orphanQuarterlies) {
      out.push({ id: q.id, label: q.title, sphereName: s.name });
    }
    for (const a of s.annuals) {
      for (const q of a.quarterlies) {
        out.push({
          id: q.id,
          label: `${a.title} → ${q.title}`,
          sphereName: s.name,
        });
      }
    }
  }
  return out;
}
