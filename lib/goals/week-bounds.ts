import { addWeeks, eachDayOfInterval, format, parseISO } from "date-fns";
import { ru } from "date-fns/locale";
import { getPeriod } from "@/lib/kpi/periods";
import type { MilestoneDateBounds } from "./milestone-bounds";

export type WeekScope = "this" | "next";

/** Границы и пресеты дат для задачи на конкретную календарную неделю. */
export function weekMilestoneBounds(
  scope: WeekScope,
  ref: Date = new Date(),
): MilestoneDateBounds {
  const weekRef = scope === "next" ? addWeeks(ref, 1) : ref;
  const period = getPeriod("weekly", weekRef);
  const start = parseISO(period.start);
  const end = parseISO(period.end);
  const presets = eachDayOfInterval({ start, end }).map((d) => ({
    label: format(d, "EEE d MMM", { locale: ru }),
    date: format(d, "yyyy-MM-dd"),
  }));

  return {
    min: period.start,
    max: period.end,
    defaultDue: period.end,
    presets,
    contextLabel:
      scope === "next"
        ? `Следующая неделя (${period.start} — ${period.end})`
        : `Эта неделя (${period.start} — ${period.end})`,
  };
}
