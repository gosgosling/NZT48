import "server-only";
import { addWeeks, getDay } from "date-fns";
import { getPeriod } from "../kpi/periods";
import { hasCompletedWeeklyCheckin } from "../kpi/checkin-score";
import { collectAllTasks, filterTasksByRange } from "../goals/tasks";
import { getGoalsPageData } from "../queries/goals";
import {
  currentWeekPeriod,
  isInSundayCheckinWindow,
} from "../sunday-checkin/schedule";
import {
  getCheckinPromptSnoozeUntil,
  shouldShowSundayCheckinPrompt,
} from "../sunday-checkin/prompt";

export interface WeeklyReviewStatus {
  isSunday: boolean;
  inCheckinWindow: boolean;
  isRequired: boolean;
  promptSnoozedUntil: string | null;
  currentWeek: { start: string; end: string; label: string };
  nextWeek: { start: string; end: string; label: string };
  needsCheckin: boolean;
  needsNextWeekPlan: boolean;
  nextWeekTaskCount: number;
}

export async function getWeeklyReviewStatus(
  now: Date = new Date(),
): Promise<WeeklyReviewStatus> {
  const isSunday = getDay(now) === 0;
  const inCheckinWindow = isInSundayCheckinWindow(now);
  const currentWeek = currentWeekPeriod(now);
  const nextWeek = getPeriod("weekly", addWeeks(now, 1));

  const needsCheckin = !hasCompletedWeeklyCheckin(currentWeek.start);
  const snoozeUntil = getCheckinPromptSnoozeUntil(currentWeek.start);

  const goalsData = await getGoalsPageData();
  const nextTasks = filterTasksByRange(
    collectAllTasks(goalsData),
    nextWeek.start,
    nextWeek.end,
  ).filter((t) => t.status !== "done");

  const needsNextWeekPlan = nextTasks.length === 0;
  const isRequired = shouldShowSundayCheckinPrompt(now);

  return {
    isSunday,
    inCheckinWindow,
    isRequired,
    promptSnoozedUntil: snoozeUntil?.toISOString() ?? null,
    currentWeek: {
      start: currentWeek.start,
      end: currentWeek.end,
      label: currentWeek.label,
    },
    nextWeek: {
      start: nextWeek.start,
      end: nextWeek.end,
      label: nextWeek.label,
    },
    needsCheckin,
    needsNextWeekPlan,
    nextWeekTaskCount: nextTasks.length,
  };
}
