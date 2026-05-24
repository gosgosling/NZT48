import { eachDayOfInterval, format, getISODay, parseISO } from "date-fns";
import { habitMatchesDay, parseDaysOfWeek } from "./days";

export interface HabitOccurrence {
  habitId: number;
  scheduledDate: string;
  time: string;
  title: string;
  sphereId: number;
  sphereName: string;
  sphereColor: string;
  completed: boolean;
}

export function getHabitOccurrencesInRange(
  habits: Array<{
    id: number;
    sphereId: number;
    title: string;
    dayOfWeek: number;
    daysOfWeek: number[];
    time: string;
    sphereName: string;
    sphereColor: string;
  }>,
  start: string,
  end: string,
  completedKeys: Set<string>,
): HabitOccurrence[] {
  const startDate = parseISO(start);
  const endDate = parseISO(end);
  const days = eachDayOfInterval({ start: startDate, end: endDate });
  const out: HabitOccurrence[] = [];

  for (const day of days) {
    const isoDow = getISODay(day);
    const dateStr = format(day, "yyyy-MM-dd");
    for (const h of habits) {
      const days =
        h.daysOfWeek.length > 0
          ? h.daysOfWeek
          : parseDaysOfWeek(null, h.dayOfWeek);
      if (!habitMatchesDay(days, isoDow)) continue;
      const key = `${h.id}-${dateStr}`;
      out.push({
        habitId: h.id,
        scheduledDate: dateStr,
        time: h.time,
        title: h.title,
        sphereId: h.sphereId,
        sphereName: h.sphereName,
        sphereColor: h.sphereColor,
        completed: completedKeys.has(key),
      });
    }
  }

  return out.sort((a, b) => {
    const d = a.scheduledDate.localeCompare(b.scheduledDate);
    if (d !== 0) return d;
    return a.time.localeCompare(b.time);
  });
}
