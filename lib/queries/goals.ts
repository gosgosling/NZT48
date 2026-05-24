import "server-only";
import { cache } from "react";
import { db } from "../db/client";
import { goals, milestones, spheres } from "../db/schema";
import { asc, desc, eq, inArray } from "drizzle-orm";
import { getActiveHabitsForToday, type HabitRow } from "./habits";
import {
  annualGoalProgress,
  focusGoalProgress,
  quarterlyGoalProgress,
} from "../goals/goal-progress";

export interface MilestoneNode {
  id: number;
  goalId: number;
  title: string;
  description: string | null;
  dueDate: string;
  status: "pending" | "in_progress" | "done" | "missed";
  isMajor: boolean;
  completedAt: string | null;
}

export interface QuarterlyGoalNode {
  id: number;
  title: string;
  description: string | null;
  year: number;
  quarter: number;
  status: "active" | "done" | "archived";
  targetDate: string | null;
  parentGoalId: number | null;
  milestones: MilestoneNode[];
  progress: number;
}

export interface AnnualGoalNode {
  id: number;
  title: string;
  description: string | null;
  year: number;
  status: "active" | "done" | "archived";
  milestones: MilestoneNode[];
  quarterlies: QuarterlyGoalNode[];
  progress: number;
}

export interface FocusGoalNode {
  id: number;
  title: string;
  description: string | null;
  type: "weekly" | "monthly";
  targetDate: string | null;
  status: "active" | "done" | "archived";
  parentGoalId: number | null;
  milestones: MilestoneNode[];
  progress: number;
}

export interface SphereTree {
  id: number;
  name: string;
  color: string;
  icon: string;
  order: number;
  annuals: AnnualGoalNode[];
  orphanQuarterlies: QuarterlyGoalNode[];
  weeklyGoals: FocusGoalNode[];
  monthlyGoals: FocusGoalNode[];
}

export interface GoalsPageData {
  year: number;
  spheres: SphereTree[];
  habits: import("./habits").HabitRow[];
}

function sortByQuarter<T extends { quarter: number | null }>(items: T[]): T[] {
  return [...items].sort((a, b) => (a.quarter ?? 0) - (b.quarter ?? 0));
}

export const getGoalsPageData = cache(async (year?: number): Promise<GoalsPageData> => {
  const y = year ?? new Date().getFullYear();
  const sphereList = db.select().from(spheres).orderBy(asc(spheres.order)).all();

  const allGoals = db
    .select()
    .from(goals)
    .where(eq(goals.year, y))
    .orderBy(asc(goals.quarter), desc(goals.createdAt))
    .all();

  const goalIdsArr = allGoals.map((g) => g.id);
  const msAll =
    goalIdsArr.length > 0
      ? db
          .select()
          .from(milestones)
          .where(inArray(milestones.goalId, goalIdsArr))
          .orderBy(asc(milestones.dueDate))
          .all()
      : [];

  const msByGoal = new Map<number, MilestoneNode[]>();
  for (const m of msAll) {
    const arr = msByGoal.get(m.goalId) ?? [];
    arr.push({
      id: m.id,
      goalId: m.goalId,
      title: m.title,
      description: m.description,
      dueDate: m.dueDate,
      status: m.status,
      isMajor: m.isMajor,
      completedAt: m.completedAt,
    });
    msByGoal.set(m.goalId, arr);
  }

  const result: SphereTree[] = sphereList.map((s) => {
    const sphereGoals = allGoals.filter((g) => g.sphereId === s.id);
    const annuals = sphereGoals.filter((g) => g.type === "annual");
    const quarterlies = sphereGoals.filter((g) => g.type === "quarterly");
    const annualIds = new Set(annuals.map((a) => a.id));

    const quarterliesByParent = new Map<number, typeof quarterlies>();
    const orphans: typeof quarterlies = [];
    for (const q of quarterlies) {
      if (q.parentGoalId && annualIds.has(q.parentGoalId)) {
        const arr = quarterliesByParent.get(q.parentGoalId) ?? [];
        arr.push(q);
        quarterliesByParent.set(q.parentGoalId, arr);
      } else {
        orphans.push(q);
      }
    }

    const buildQuarterly = (
      q: (typeof quarterlies)[number],
      weeklyGoals: FocusGoalNode[],
      monthlyGoals: FocusGoalNode[],
    ): QuarterlyGoalNode => {
      const ms = msByGoal.get(q.id) ?? [];
      const node: QuarterlyGoalNode = {
        id: q.id,
        title: q.title,
        description: q.description,
        year: q.year,
        quarter: q.quarter ?? 0,
        status: q.status,
        targetDate: q.targetDate,
        parentGoalId: q.parentGoalId ?? null,
        milestones: ms,
        progress: 0,
      };
      return {
        ...node,
        progress: quarterlyGoalProgress(node, weeklyGoals, monthlyGoals),
      };
    };

    const buildFocus = (g: (typeof sphereGoals)[number]): FocusGoalNode => {
      const ms = msByGoal.get(g.id) ?? [];
      const node = {
        id: g.id,
        title: g.title,
        description: g.description,
        type: g.type as "weekly" | "monthly",
        targetDate: g.targetDate,
        status: g.status,
        parentGoalId: g.parentGoalId ?? null,
        milestones: ms,
        progress: 0,
      };
      return { ...node, progress: focusGoalProgress(node) };
    };

    const weeklyGoals = sphereGoals
      .filter((g) => g.type === "weekly" && g.status !== "archived")
      .map(buildFocus);
    const monthlyGoals = sphereGoals
      .filter((g) => g.type === "monthly" && g.status !== "archived")
      .map(buildFocus);

    return {
      id: s.id,
      name: s.name,
      color: s.color,
      icon: s.icon,
      order: s.order,
      annuals: annuals.map((a) => {
        const annualMs = msByGoal.get(a.id) ?? [];
        const quarterlies = sortByQuarter(
          quarterliesByParent.get(a.id) ?? [],
        ).map((q) => buildQuarterly(q, weeklyGoals, monthlyGoals));
        const annualNode: AnnualGoalNode = {
          id: a.id,
          title: a.title,
          description: a.description,
          year: a.year,
          status: a.status,
          milestones: annualMs,
          quarterlies,
          progress: 0,
        };
        return {
          ...annualNode,
          progress: annualGoalProgress(annualNode, weeklyGoals, monthlyGoals),
        };
      }),
      orphanQuarterlies: sortByQuarter(orphans).map((q) =>
        buildQuarterly(q, weeklyGoals, monthlyGoals),
      ),
      weeklyGoals,
      monthlyGoals,
    };
  });

  const habitsList: HabitRow[] = getActiveHabitsForToday();

  return { year: y, spheres: result, habits: habitsList };
});
