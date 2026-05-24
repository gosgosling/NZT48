import type { GoalsPageData } from "@/lib/queries/goals";
import { recomputeGoalsPageData } from "./goal-progress";

function collectChildGoalIds(data: GoalsPageData, goalId: number): Set<number> {
  const ids = new Set<number>([goalId]);
  for (const s of data.spheres) {
    for (const a of s.annuals) {
      if (a.id === goalId) {
        for (const q of a.quarterlies) ids.add(q.id);
      }
      for (const q of a.quarterlies) {
        if (q.id === goalId) ids.add(q.id);
      }
    }
    for (const q of s.orphanQuarterlies) {
      if (q.id === goalId) ids.add(q.id);
    }
    for (const g of [...s.weeklyGoals, ...s.monthlyGoals]) {
      if (g.id === goalId) ids.add(g.id);
    }
  }
  return ids;
}

export function removeGoalFromData(data: GoalsPageData, goalId: number): GoalsPageData {
  const removeIds = collectChildGoalIds(data, goalId);

  return recomputeGoalsPageData({
    ...data,
    spheres: data.spheres.map((s) => ({
      ...s,
      annuals: s.annuals
        .filter((a) => !removeIds.has(a.id))
        .map((a) => ({
          ...a,
          quarterlies: a.quarterlies.filter((q) => !removeIds.has(q.id)),
        })),
      orphanQuarterlies: s.orphanQuarterlies.filter((q) => !removeIds.has(q.id)),
      weeklyGoals: s.weeklyGoals.filter((g) => !removeIds.has(g.id)),
      monthlyGoals: s.monthlyGoals.filter((g) => !removeIds.has(g.id)),
    })),
  });
}

function mapMilestones<T extends { milestones: GoalsPageData["spheres"][0]["annuals"][0]["milestones"] }>(
  node: T,
  milestoneId: number,
  patch: (m: T["milestones"][number]) => T["milestones"][number],
): T {
  return {
    ...node,
    milestones: node.milestones.map((m) =>
      m.id === milestoneId ? patch(m) : m,
    ),
  };
}

export function removeMilestoneFromData(
  data: GoalsPageData,
  milestoneId: number,
): GoalsPageData {
  const strip = <T extends { milestones: GoalsPageData["spheres"][0]["annuals"][0]["milestones"] }>(
    node: T,
  ): T => ({
    ...node,
    milestones: node.milestones.filter((m) => m.id !== milestoneId),
  });

  return recomputeGoalsPageData({
    ...data,
    spheres: data.spheres.map((s) => ({
      ...s,
      annuals: s.annuals.map((a) => ({
        ...a,
        milestones: a.milestones.filter((m) => m.id !== milestoneId),
        quarterlies: a.quarterlies.map(strip),
      })),
      orphanQuarterlies: s.orphanQuarterlies.map(strip),
      weeklyGoals: s.weeklyGoals.map(strip),
      monthlyGoals: s.monthlyGoals.map(strip),
    })),
  });
}

export function toggleMilestoneInData(
  data: GoalsPageData,
  milestoneId: number,
  status: "pending" | "done",
): GoalsPageData {
  const patchMilestone = (
    m: GoalsPageData["spheres"][0]["annuals"][0]["milestones"][number],
  ) =>
    m.id === milestoneId
      ? {
          ...m,
          status,
          completedAt: status === "done" ? new Date().toISOString() : null,
        }
      : m;

  const patchNode = <T extends { milestones: GoalsPageData["spheres"][0]["annuals"][0]["milestones"] }>(
    node: T,
  ): T => mapMilestones(node, milestoneId, patchMilestone);

  return recomputeGoalsPageData({
    ...data,
    spheres: data.spheres.map((s) => ({
      ...s,
      annuals: s.annuals.map((a) => ({
        ...a,
        milestones: a.milestones.map(patchMilestone),
        quarterlies: a.quarterlies.map(patchNode),
      })),
      orphanQuarterlies: s.orphanQuarterlies.map(patchNode),
      weeklyGoals: s.weeklyGoals.map(patchNode),
      monthlyGoals: s.monthlyGoals.map(patchNode),
    })),
  });
}

export function toggleGoalStatusInData(
  data: GoalsPageData,
  goalId: number,
  status: "active" | "done" | "archived",
): GoalsPageData {
  const patchStatus = <T extends { id: number; status: typeof status }>(g: T): T =>
    g.id === goalId ? { ...g, status } : g;

  return recomputeGoalsPageData({
    ...data,
    spheres: data.spheres.map((s) => ({
      ...s,
      annuals: s.annuals.map((a) =>
        a.id === goalId ? { ...a, status } : { ...a, quarterlies: a.quarterlies.map(patchStatus) },
      ),
      orphanQuarterlies: s.orphanQuarterlies.map(patchStatus),
      weeklyGoals: s.weeklyGoals.map(patchStatus),
      monthlyGoals: s.monthlyGoals.map(patchStatus),
    })),
  });
}
