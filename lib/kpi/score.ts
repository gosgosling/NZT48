import "server-only";
import { db } from "../db/client";
import { scoreEvents, settings, spheres } from "../db/schema";
import { and, between, eq, sql } from "drizzle-orm";
import { DEFAULT_RULES, type ScoreRules, type ActionType } from "./rules";

export interface PlannedMax {
  weekly: number;
  monthly: number;
  quarterly: number;
  annual: number;
}

export const DEFAULT_PLANNED_MAX: PlannedMax = {
  weekly: 50,
  monthly: 200,
  quarterly: 600,
  annual: 2400,
};

export type Zone = "green" | "yellow" | "red";

export interface IndexResult {
  points: number;
  max: number;
  index: number;
  zone: Zone;
  positive: number;
  negative: number;
  eventCount: number;
}

export interface SphereBreakdown {
  sphereId: number;
  sphereName: string;
  color: string;
  points: number;
  eventCount: number;
}

export function getRules(): ScoreRules {
  const row = db.select().from(settings).where(eq(settings.key, "rules")).get();
  if (!row) return DEFAULT_RULES;
  try {
    return { ...DEFAULT_RULES, ...JSON.parse(row.value) };
  } catch {
    return DEFAULT_RULES;
  }
}

export function getPlannedMax(): PlannedMax {
  const row = db.select().from(settings).where(eq(settings.key, "planned_max")).get();
  if (!row) return DEFAULT_PLANNED_MAX;
  try {
    return { ...DEFAULT_PLANNED_MAX, ...JSON.parse(row.value) };
  } catch {
    return DEFAULT_PLANNED_MAX;
  }
}

export function pointsForAction(action: ActionType): number {
  const rules = getRules();
  return rules[action];
}

function zoneFromIndex(index: number): Zone {
  if (index >= 80) return "green";
  if (index >= 50) return "yellow";
  return "red";
}

export function computeIndex(
  periodStart: string,
  periodEnd: string,
  plannedMax: number,
): IndexResult {
  const rows = db
    .select({
      points: scoreEvents.points,
    })
    .from(scoreEvents)
    .where(between(scoreEvents.occurredDate, periodStart, periodEnd))
    .all();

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

export function indexForWeek(periodStart: string, periodEnd: string): IndexResult {
  return computeIndex(periodStart, periodEnd, getPlannedMax().weekly);
}

export function indexForMonth(periodStart: string, periodEnd: string): IndexResult {
  return computeIndex(periodStart, periodEnd, getPlannedMax().monthly);
}

export function indexForQuarter(periodStart: string, periodEnd: string): IndexResult {
  return computeIndex(periodStart, periodEnd, getPlannedMax().quarterly);
}

export function indexForYear(periodStart: string, periodEnd: string): IndexResult {
  return computeIndex(periodStart, periodEnd, getPlannedMax().annual);
}

export function breakdownBySphere(
  periodStart: string,
  periodEnd: string,
): SphereBreakdown[] {
  const rows = db
    .select({
      sphereId: scoreEvents.sphereId,
      sphereName: spheres.name,
      color: spheres.color,
      points: sql<number>`COALESCE(SUM(${scoreEvents.points}), 0)`,
      eventCount: sql<number>`COUNT(${scoreEvents.id})`,
    })
    .from(scoreEvents)
    .leftJoin(spheres, eq(scoreEvents.sphereId, spheres.id))
    .where(between(scoreEvents.occurredDate, periodStart, periodEnd))
    .groupBy(scoreEvents.sphereId)
    .all();

  return rows
    .filter((r): r is { sphereId: number; sphereName: string; color: string; points: number; eventCount: number } =>
      r.sphereId !== null && r.sphereName !== null,
    )
    .map((r) => ({
      sphereId: r.sphereId,
      sphereName: r.sphereName,
      color: r.color,
      points: r.points,
      eventCount: r.eventCount,
    }));
}

export function breakdownByAction(
  periodStart: string,
  periodEnd: string,
): Array<{ actionType: ActionType; points: number; count: number }> {
  const rows = db
    .select({
      actionType: scoreEvents.actionType,
      points: sql<number>`COALESCE(SUM(${scoreEvents.points}), 0)`,
      count: sql<number>`COUNT(${scoreEvents.id})`,
    })
    .from(scoreEvents)
    .where(between(scoreEvents.occurredDate, periodStart, periodEnd))
    .groupBy(scoreEvents.actionType)
    .all();

  return rows.map((r) => ({
    actionType: r.actionType as ActionType,
    points: r.points,
    count: r.count,
  }));
}

export function dailyPoints(
  periodStart: string,
  periodEnd: string,
): Array<{ date: string; points: number }> {
  return db
    .select({
      date: scoreEvents.occurredDate,
      points: sql<number>`COALESCE(SUM(${scoreEvents.points}), 0)`,
    })
    .from(scoreEvents)
    .where(between(scoreEvents.occurredDate, periodStart, periodEnd))
    .groupBy(scoreEvents.occurredDate)
    .orderBy(scoreEvents.occurredDate)
    .all();
}
