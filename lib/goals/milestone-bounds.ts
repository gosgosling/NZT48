import {
  eachMonthOfInterval,
  endOfMonth,
  endOfQuarter,
  endOfYear,
  format,
  parseISO,
  startOfMonth,
  startOfQuarter,
  startOfYear,
} from "date-fns";
import { ru } from "date-fns/locale";
import type { EditableGoalInfo } from "./find-in-tree";

function quarterlyPeriodEnd(year: number, quarter: number): string {
  const q = Math.min(4, Math.max(1, quarter));
  const ref = new Date(year, (q - 1) * 3 + 1, 1);
  return format(endOfQuarter(ref), "yyyy-MM-dd");
}

function annualPeriodEnd(year: number): string {
  return format(endOfYear(new Date(year, 6, 1)), "yyyy-MM-dd");
}

export interface MilestoneDateBounds {
  min: string;
  max: string;
  defaultDue: string;
  /** Быстрые пресеты (концы месяцев, квартала и т.д.) */
  presets: { label: string; date: string }[];
  contextLabel: string;
}

function iso(d: Date): string {
  return format(d, "yyyy-MM-dd");
}

function dedupePresets(
  presets: { label: string; date: string }[],
): { label: string; date: string }[] {
  const seen = new Set<string>();
  return presets.filter((p) => {
    if (seen.has(p.date)) return false;
    seen.add(p.date);
    return true;
  });
}

function monthEndPresets(start: Date, end: Date): { label: string; date: string }[] {
  return dedupePresets(
    eachMonthOfInterval({ start, end }).map((m) => {
      const endM = endOfMonth(m);
      return {
        label: format(endM, "d MMM", { locale: ru }),
        date: iso(endM),
      };
    }),
  );
}

export function milestoneDateBounds(
  year: number,
  goal: EditableGoalInfo | null,
): MilestoneDateBounds | null {
  if (!goal) return null;

  if (goal.goalType === "quarterly" && goal.quarter != null) {
    const q = goal.quarter;
    const start = startOfQuarter(new Date(year, (q - 1) * 3, 1));
    const max = goal.targetDate ?? quarterlyPeriodEnd(year, q);
    const end = parseISO(max);
    const quarterEnd = goal.targetDate ?? quarterlyPeriodEnd(year, q);
    const presets = dedupePresets([
      ...monthEndPresets(start, end),
      { label: `Конец Q${q}`, date: quarterEnd },
    ]);
    return {
      min: iso(start),
      max,
      defaultDue: max,
      presets,
      contextLabel: `Квартал Q${q} · ${goal.title}`,
    };
  }

  if (goal.goalType === "annual") {
    const start = startOfYear(new Date(year, 0, 1));
    const max = annualPeriodEnd(year);
    const end = parseISO(max);
    const presets = dedupePresets([
      ...[1, 2, 3, 4].map((q) => ({
        label: `Конец Q${q}`,
        date: quarterlyPeriodEnd(year, q),
      })),
      { label: "Конец года", date: max },
    ]);
    return {
      min: iso(start),
      max,
      defaultDue: max,
      presets,
      contextLabel: `Год ${year} · ${goal.title}`,
    };
  }

  if (goal.goalType === "monthly" && goal.targetDate) {
    const end = parseISO(goal.targetDate);
    const start = startOfMonth(end);
    const max = goal.targetDate;
    return {
      min: iso(start),
      max,
      defaultDue: max,
      presets: monthEndPresets(start, end),
      contextLabel: `Месяц · ${goal.title}`,
    };
  }

  if (goal.goalType === "weekly" && goal.targetDate) {
    const max = goal.targetDate;
    return {
      min: iso(new Date()),
      max,
      defaultDue: max,
      presets: [
        { label: "Сегодня", date: iso(new Date()) },
        { label: "Конец недели", date: max },
      ],
      contextLabel: `Неделя · ${goal.title}`,
    };
  }

  return null;
}
