import "server-only";
import { db } from "../db/client";
import { spheres } from "../db/schema";
import { asc } from "drizzle-orm";
import { getPlannedMax, getRules } from "../kpi/score";
import type { ScoreRules } from "../kpi/rules";
import type { PlannedMax } from "../kpi/score";

export interface SettingsData {
  spheres: Array<{
    id: number;
    name: string;
    color: string;
    icon: string;
    order: number;
  }>;
  rules: ScoreRules;
  plannedMax: PlannedMax;
}

export async function getSettingsData(): Promise<SettingsData> {
  const list = db.select().from(spheres).orderBy(asc(spheres.order)).all();
  return {
    spheres: list.map((s) => ({
      id: s.id,
      name: s.name,
      color: s.color,
      icon: s.icon,
      order: s.order,
    })),
    rules: getRules(),
    plannedMax: getPlannedMax(),
  };
}
