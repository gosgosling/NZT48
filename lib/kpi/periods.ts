import {
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  startOfQuarter,
  endOfQuarter,
  startOfYear,
  endOfYear,
  format,
  getISOWeek,
  getQuarter,
  subWeeks,
} from "date-fns";

export type PeriodType = "weekly" | "monthly" | "quarterly" | "annual";

export interface Period {
  start: string;
  end: string;
  startDate: Date;
  endDate: Date;
  label: string;
}

const ISO = (d: Date) => format(d, "yyyy-MM-dd");

export function getPeriod(type: PeriodType, ref: Date = new Date()): Period {
  switch (type) {
    case "weekly": {
      const s = startOfWeek(ref, { weekStartsOn: 1 });
      const e = endOfWeek(ref, { weekStartsOn: 1 });
      return {
        start: ISO(s),
        end: ISO(e),
        startDate: s,
        endDate: e,
        label: `Неделя ${getISOWeek(ref)} · ${ref.getFullYear()}`,
      };
    }
    case "monthly": {
      const s = startOfMonth(ref);
      const e = endOfMonth(ref);
      return {
        start: ISO(s),
        end: ISO(e),
        startDate: s,
        endDate: e,
        label: format(ref, "LLLL yyyy"),
      };
    }
    case "quarterly": {
      const s = startOfQuarter(ref);
      const e = endOfQuarter(ref);
      return {
        start: ISO(s),
        end: ISO(e),
        startDate: s,
        endDate: e,
        label: `Q${getQuarter(ref)} ${ref.getFullYear()}`,
      };
    }
    case "annual": {
      const s = startOfYear(ref);
      const e = endOfYear(ref);
      return {
        start: ISO(s),
        end: ISO(e),
        startDate: s,
        endDate: e,
        label: String(ref.getFullYear()),
      };
    }
  }
}

/** weekOffset: 0 = текущая, -1 = прошлая, -2 = две назад */
export function getWeekPeriod(weekOffset = 0, ref: Date = new Date()): Period & {
  weekOffset: number;
  isCurrent: boolean;
} {
  const clamped = Math.min(0, weekOffset);
  const anchor = clamped === 0 ? ref : subWeeks(ref, -clamped);
  const period = getPeriod("weekly", anchor);
  return { ...period, weekOffset: clamped, isCurrent: clamped === 0 };
}

export function getPreviousPeriod(type: PeriodType, ref: Date = new Date()): Period {
  const map: Record<PeriodType, number> = {
    weekly: 7,
    monthly: 32,
    quarterly: 95,
    annual: 366,
  };
  const past = new Date(ref.getTime() - map[type] * 24 * 60 * 60 * 1000);
  return getPeriod(type, past);
}
