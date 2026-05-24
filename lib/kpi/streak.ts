import "server-only";
import { db } from "../db/client";
import { scoreEvents } from "../db/schema";
import { gt, sql } from "drizzle-orm";
import { getRules } from "./score";

function toIsoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function dayDiff(a: string, b: string): number {
  const ad = new Date(a + "T00:00:00Z").getTime();
  const bd = new Date(b + "T00:00:00Z").getTime();
  return Math.round((bd - ad) / (1000 * 60 * 60 * 24));
}

function activeDays(): string[] {
  const rows = db
    .selectDistinct({ d: scoreEvents.occurredDate })
    .from(scoreEvents)
    .where(gt(scoreEvents.points, 0))
    .orderBy(scoreEvents.occurredDate)
    .all();
  return rows.map((r) => r.d).sort();
}

export interface StreakInfo {
  current: number;
  best: number;
  lastActiveDate: string | null;
}

export function getStreakInfo(today: Date = new Date()): StreakInfo {
  const days = activeDays();
  if (days.length === 0) {
    return { current: 0, best: 0, lastActiveDate: null };
  }

  let best = 1;
  let run = 1;
  for (let i = 1; i < days.length; i++) {
    if (dayDiff(days[i - 1], days[i]) === 1) {
      run += 1;
      best = Math.max(best, run);
    } else {
      run = 1;
    }
  }

  const todayIso = toIsoDate(today);
  const yesterdayIso = toIsoDate(new Date(today.getTime() - 24 * 60 * 60 * 1000));
  const last = days[days.length - 1];

  let current = 0;
  if (last === todayIso || last === yesterdayIso) {
    current = 1;
    for (let i = days.length - 2; i >= 0; i--) {
      if (dayDiff(days[i], days[i + 1]) === 1) current += 1;
      else break;
    }
  }

  return { current, best, lastActiveDate: last };
}

export function maybeAwardStreakBonus(today: Date = new Date()): {
  awarded: boolean;
  points: number;
} {
  const info = getStreakInfo(today);
  const rules = getRules();
  const bonus = rules.streak_3_bonus;

  if (info.current > 0 && info.current % 3 === 0) {
    const todayIso = toIsoDate(today);
    const existing = db
      .select({ c: sql<number>`COUNT(*)` })
      .from(scoreEvents)
      .where(
        sql`${scoreEvents.occurredDate} = ${todayIso} AND ${scoreEvents.actionType} = 'streak_3_bonus'`,
      )
      .all()[0]?.c ?? 0;

    if (existing === 0) {
      db.insert(scoreEvents)
        .values({
          occurredDate: todayIso,
          actionType: "streak_3_bonus",
          points: bonus,
          comment: `Цепочка ${info.current} дней подряд`,
        })
        .run();
      return { awarded: true, points: bonus };
    }
  }

  return { awarded: false, points: 0 };
}
