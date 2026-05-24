import "server-only";
import { db } from "../db/client";
import { goals, milestones, scoreEvents, spheres } from "../db/schema";
import { between } from "drizzle-orm";
import { getPlannedMax, type IndexResult, type SphereBreakdown } from "./score";
import { weeklyCheckinScoreIsValid } from "./checkin-score";
import type { ActionType } from "./rules";

let goalIdsCache: Set<number> | null = null;
let milestoneIdsCache: Set<number> | null = null;

function existingGoalIds(): Set<number> {
  if (!goalIdsCache) {
    goalIdsCache = new Set(
      db
        .select({ id: goals.id })
        .from(goals)
        .all()
        .map((g) => g.id),
    );
  }
  return goalIdsCache;
}

function existingMilestoneIds(): Set<number> {
  if (!milestoneIdsCache) {
    milestoneIdsCache = new Set(
      db
        .select({ id: milestones.id })
        .from(milestones)
        .all()
        .map((m) => m.id),
    );
  }
  return milestoneIdsCache;
}

/** Сброс кэша после удаления целей (опционально). */
export function invalidateRelevantActivityCache(): void {
  goalIdsCache = null;
  milestoneIdsCache = null;
}

export function isRelevantScoreEvent(row: {
  actionType: string;
  goalId: number | null;
  milestoneId: number | null;
  comment: string | null;
}): boolean {
  if (row.actionType === "weekly_checkin") {
    return weeklyCheckinScoreIsValid(row.comment);
  }
  if (row.actionType === "habit_done") {
    return true;
  }
  if (row.milestoneId != null && existingMilestoneIds().has(row.milestoneId)) {
    return true;
  }
  if (row.goalId != null && existingGoalIds().has(row.goalId)) {
    return true;
  }
  return false;
}

export function getRelevantScoreEventsInPeriod(
  periodStart: string,
  periodEnd: string,
) {
  return db
    .select()
    .from(scoreEvents)
    .where(between(scoreEvents.occurredDate, periodStart, periodEnd))
    .all()
    .filter(isRelevantScoreEvent);
}

function zoneFromIndex(index: number) {
  if (index >= 80) return "green" as const;
  if (index >= 50) return "yellow" as const;
  return "red" as const;
}

export function computeIndexRelevant(
  periodStart: string,
  periodEnd: string,
  plannedMax: number,
): IndexResult {
  const rows = getRelevantScoreEventsInPeriod(periodStart, periodEnd);

  let points = 0;
  let positive = 0;
  let negative = 0;
  for (const r of rows) {
    points += r.points;
    if (r.points > 0) positive += r.points;
    else negative += r.points;
  }

  const safeMax = plannedMax > 0 ? plannedMax : 1;
  const indexRaw = (points / safeMax) * 100;
  const index = Math.max(0, Math.round(indexRaw));

  return {
    points,
    max: plannedMax,
    index,
    zone: zoneFromIndex(index),
    positive,
    negative,
    eventCount: rows.length,
  };
}

export function indexForWeekRelevant(
  periodStart: string,
  periodEnd: string,
): IndexResult {
  return computeIndexRelevant(
    periodStart,
    periodEnd,
    getPlannedMax().weekly,
  );
}

export function breakdownBySphereRelevant(
  periodStart: string,
  periodEnd: string,
): SphereBreakdown[] {
  const rows = getRelevantScoreEventsInPeriod(periodStart, periodEnd);
  const bySphere = new Map<
    number,
    { sphereName: string; color: string; points: number; eventCount: number }
  >();

  for (const r of rows) {
    if (r.sphereId == null) continue;
    const cur = bySphere.get(r.sphereId) ?? {
      sphereName: "",
      color: "",
      points: 0,
      eventCount: 0,
    };
    cur.points += r.points;
    cur.eventCount += 1;
    bySphere.set(r.sphereId, cur);
  }

  const sphereList = db.select().from(spheres).all();
  const nameMap = new Map(sphereList.map((s) => [s.id, s]));

  return [...bySphere.entries()]
    .map(([sphereId, agg]) => {
      const s = nameMap.get(sphereId);
      return {
        sphereId,
        sphereName: s?.name ?? "—",
        color: s?.color ?? "0 0% 50%",
        points: agg.points,
        eventCount: agg.eventCount,
      };
    })
    .filter((r) => r.eventCount > 0);
}

export function breakdownByActionRelevant(
  periodStart: string,
  periodEnd: string,
): Array<{ actionType: ActionType; points: number; count: number }> {
  const rows = getRelevantScoreEventsInPeriod(periodStart, periodEnd);
  const map = new Map<ActionType, { points: number; count: number }>();

  for (const r of rows) {
    const action = r.actionType as ActionType;
    const cur = map.get(action) ?? { points: 0, count: 0 };
    cur.points += r.points;
    cur.count += 1;
    map.set(action, cur);
  }

  return [...map.entries()].map(([actionType, v]) => ({
    actionType,
    points: v.points,
    count: v.count,
  }));
}

export function dailyPointsRelevant(
  periodStart: string,
  periodEnd: string,
): Array<{ date: string; points: number }> {
  const rows = getRelevantScoreEventsInPeriod(periodStart, periodEnd);
  const byDate = new Map<string, number>();
  for (const r of rows) {
    byDate.set(r.occurredDate, (byDate.get(r.occurredDate) ?? 0) + r.points);
  }
  return [...byDate.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, points]) => ({ date, points }));
}

export function hasRelevantScoreInRange(
  periodStart: string,
  periodEnd: string,
): boolean {
  return getRelevantScoreEventsInPeriod(periodStart, periodEnd).length > 0;
}
