import "server-only";
import { addDays, addWeeks, format, startOfWeek, subWeeks } from "date-fns";
import { getPlannedMax } from "../kpi/score";
import {
  breakdownByActionRelevant,
  breakdownBySphereRelevant,
  computeIndexRelevant,
} from "../kpi/relevant-activity";
import { db } from "../db/client";
import { spheres } from "../db/schema";
import { asc } from "drizzle-orm";
import type { ActionType } from "../kpi/rules";
import { ACTION_LABELS } from "../kpi/rules";

export interface MetricsData {
  isEmpty: boolean;
  weeklyIndex: Array<{ week: string; index: number; points: number }>;
  actionDistribution: Array<{ action: string; points: number; count: number }>;
  sphereBalance: Array<{ sphere: string; points: number; color: string }>;
  plannedMaxWeek: number;
}

export async function getMetricsData(): Promise<MetricsData> {
  const today = new Date();
  const plannedMaxWeek = getPlannedMax().weekly;

  const weeklyIndex: Array<{ week: string; index: number; points: number }> = [];
  for (let i = 11; i >= 0; i--) {
    const ref = subWeeks(today, i);
    const start = startOfWeek(ref, { weekStartsOn: 1 });
    const end = addDays(start, 6);
    const startIso = format(start, "yyyy-MM-dd");
    const endIso = format(end, "yyyy-MM-dd");
    const res = computeIndexRelevant(startIso, endIso, plannedMaxWeek);
    weeklyIndex.push({
      week: format(start, "dd.MM"),
      index: res.index,
      points: res.points,
    });
  }

  const periodStart = format(subWeeks(today, 11), "yyyy-MM-dd");
  const periodEnd = format(addWeeks(today, 0), "yyyy-MM-dd");

  const actions = breakdownByActionRelevant(periodStart, periodEnd).map((a) => ({
    action: ACTION_LABELS[a.actionType as ActionType] ?? a.actionType,
    points: a.points,
    count: a.count,
  }));

  const sphereRaw = breakdownBySphereRelevant(periodStart, periodEnd);
  const allSpheres = db.select().from(spheres).orderBy(asc(spheres.order)).all();
  const map = new Map(sphereRaw.map((s) => [s.sphereId, s]));
  const sphereBalance = allSpheres.map((s) => ({
    sphere: s.name,
    points: map.get(s.id)?.points ?? 0,
    color: s.color,
  }));

  const hasPoints =
    weeklyIndex.some((w) => w.points !== 0) ||
    actions.some((a) => a.count > 0) ||
    sphereBalance.some((s) => s.points !== 0);

  return {
    isEmpty: !hasPoints,
    weeklyIndex,
    actionDistribution: actions,
    sphereBalance,
    plannedMaxWeek,
  };
}
