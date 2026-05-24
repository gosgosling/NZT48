import type {
  AnnualGoalNode,
  FocusGoalNode,
  MilestoneNode,
  QuarterlyGoalNode,
  SphereTree,
} from "@/lib/queries/goals";
import { userMilestones } from "./milestone-visibility";

type GoalStatus = "active" | "done" | "archived";

type ProgressUnit = { done: boolean };

function progressFromUnits(
  units: ProgressUnit[],
  fallbackStatus: GoalStatus,
): number {
  if (units.length === 0) {
    return fallbackStatus === "done" ? 100 : 0;
  }
  const done = units.filter((u) => u.done).length;
  return Math.round((done / units.length) * 100);
}

function milestoneUnits(
  milestones: Array<{ status: string; description: string | null }>,
): ProgressUnit[] {
  return userMilestones(milestones).map((m) => ({
    done: m.status === "done",
  }));
}

/** Недельная/месячная цель: этапы или сама цель как одна единица. */
export function focusGoalProgress(goal: {
  status: GoalStatus;
  milestones: MilestoneNode[];
}): number {
  const ms = userMilestones(goal.milestones);
  if (ms.length > 0) {
    return progressFromUnits(
      ms.map((m) => ({ done: m.status === "done" })),
      goal.status,
    );
  }
  return progressFromUnits(
    [{ done: goal.status === "done" }],
    goal.status,
  );
}

function quarterlyUnits(
  q: QuarterlyGoalNode,
  weeklyGoals: FocusGoalNode[],
  monthlyGoals: FocusGoalNode[],
): ProgressUnit[] {
  const units = milestoneUnits(q.milestones);
  if (units.length === 0 && q.status === "done") {
    units.push({ done: true });
  }
  for (const g of weeklyGoals) {
    if (g.parentGoalId === q.id) {
      units.push(...focusGoalLeafUnits(g));
    }
  }
  for (const g of monthlyGoals) {
    if (g.parentGoalId === q.id) {
      units.push(...focusGoalLeafUnits(g));
    }
  }
  return units;
}

function focusGoalLeafUnits(g: FocusGoalNode): ProgressUnit[] {
  const ms = userMilestones(g.milestones);
  if (ms.length > 0) {
    return ms.map((m) => ({ done: m.status === "done" }));
  }
  return [{ done: g.status === "done" }];
}

export function quarterlyGoalProgress(
  q: QuarterlyGoalNode,
  weeklyGoals: FocusGoalNode[],
  monthlyGoals: FocusGoalNode[],
): number {
  return progressFromUnits(
    quarterlyUnits(q, weeklyGoals, monthlyGoals),
    q.status,
  );
}

export function annualGoalProgress(
  annual: Pick<AnnualGoalNode, "id" | "status" | "milestones" | "quarterlies">,
  weeklyGoals: FocusGoalNode[],
  monthlyGoals: FocusGoalNode[],
): number {
  const units = milestoneUnits(annual.milestones);
  if (units.length === 0 && annual.status === "done") {
    units.push({ done: true });
  }

  for (const q of annual.quarterlies) {
    units.push(...quarterlyUnits(q, weeklyGoals, monthlyGoals));
  }
  for (const g of weeklyGoals) {
    if (g.parentGoalId === annual.id) {
      units.push(...focusGoalLeafUnits(g));
    }
  }
  for (const g of monthlyGoals) {
    if (g.parentGoalId === annual.id) {
      units.push(...focusGoalLeafUnits(g));
    }
  }

  return progressFromUnits(units, annual.status);
}

/** Пересчёт прогресса по всему дереву сферы (после toggle в UI). */
export function recomputeSphereTree(sphere: SphereTree): SphereTree {
  const weeklyGoals = sphere.weeklyGoals.map((g) => ({
    ...g,
    progress: focusGoalProgress(g),
  }));
  const monthlyGoals = sphere.monthlyGoals.map((g) => ({
    ...g,
    progress: focusGoalProgress(g),
  }));

  const patchQuarterly = (q: QuarterlyGoalNode): QuarterlyGoalNode => ({
    ...q,
    progress: quarterlyGoalProgress(q, weeklyGoals, monthlyGoals),
  });

  const orphanQuarterlies = sphere.orphanQuarterlies.map(patchQuarterly);

  const annuals = sphere.annuals.map((a) => {
    const quarterlies = a.quarterlies.map(patchQuarterly);
    return {
      ...a,
      quarterlies,
      progress: annualGoalProgress(
        { ...a, quarterlies },
        weeklyGoals,
        monthlyGoals,
      ),
    };
  });

  return {
    ...sphere,
    annuals,
    orphanQuarterlies,
    weeklyGoals,
    monthlyGoals,
  };
}

export function recomputeGoalsPageData<T extends { spheres: SphereTree[] }>(
  data: T,
): T {
  return {
    ...data,
    spheres: data.spheres.map(recomputeSphereTree),
  };
}
