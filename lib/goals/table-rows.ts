import { endOfQuarter, format } from "date-fns";
import type {
  AnnualGoalNode,
  MilestoneNode,
  QuarterlyGoalNode,
} from "@/lib/queries/goals";
import { userMilestones } from "./milestone-visibility";

export type TableDeadlineRow = {
  kind: "milestone" | "quarterly";
  id: number;
  title: string;
  dueDate: string;
  status: string;
  isMajor: boolean;
  label: string;
  quarter: number;
};

export function quarterlyDeadlineDate(year: number, quarter: number): string {
  const q = Math.min(4, Math.max(1, quarter));
  const ref = new Date(year, (q - 1) * 3 + 1, 1);
  return format(endOfQuarter(ref), "yyyy-MM-dd");
}

/** Строки таблицы: подзадачи или сама квартальная цель (если подзадач нет). */
export function rowsForQuarterly(
  q: QuarterlyGoalNode & { parent?: string | null },
): TableDeadlineRow[] {
  const tasks = userMilestones(q.milestones);
  const ctx = q.parent ?? `Q${q.quarter}`;

  if (tasks.length > 0) {
    return tasks.map((m) => ({
      kind: "milestone",
      id: m.id,
      title: m.title,
      dueDate: m.dueDate,
      status: m.status,
      isMajor: m.isMajor,
      label: `${ctx} · Q${q.quarter}`,
      quarter: q.quarter,
    }));
  }

  if (q.status === "archived") return [];

  const dueDate = q.targetDate ?? quarterlyDeadlineDate(q.year, q.quarter);

  return [
    {
      kind: "quarterly",
      id: q.id,
      title: q.title,
      dueDate,
      status: q.status === "done" ? "done" : "pending",
      isMajor: true,
      label: `${ctx} · квартальная цель`,
      quarter: q.quarter,
    },
  ];
}

/** Этапы годовой цели (для таблицы, когда кварталок нет). */
export function rowsForAnnual(annual: AnnualGoalNode): TableDeadlineRow[] {
  return userMilestones(annual.milestones).map((m) => ({
    kind: "milestone",
    id: m.id,
    title: m.title,
    dueDate: m.dueDate,
    status: m.status,
    isMajor: m.isMajor,
    label: `год · ${annual.title}`,
    quarter: 0,
  }));
}

export function rowsForFocusMilestones(
  milestones: MilestoneNode[],
  goalTitle: string,
  periodLabel: "неделя" | "месяц",
  quarterCode: number,
): TableDeadlineRow[] {
  return userMilestones(milestones).map((m) => ({
    kind: "milestone",
    id: m.id,
    title: m.title,
    dueDate: m.dueDate,
    status: m.status,
    isMajor: m.isMajor,
    label: `${periodLabel} · ${goalTitle}`,
    quarter: quarterCode,
  }));
}
