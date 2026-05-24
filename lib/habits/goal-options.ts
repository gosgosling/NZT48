import type { SphereTree } from "@/lib/queries/goals";

export type HabitGoalOption = {
  id: number;
  label: string;
  type: "annual" | "quarterly";
};

export function habitGoalOptionsForSphere(sphere: SphereTree): HabitGoalOption[] {
  const out: HabitGoalOption[] = [];
  for (const a of sphere.annuals) {
    out.push({ id: a.id, label: `${a.title} (год)`, type: "annual" });
    for (const q of a.quarterlies) {
      out.push({
        id: q.id,
        label: `Q${q.quarter} · ${q.title}`,
        type: "quarterly",
      });
    }
  }
  for (const q of sphere.orphanQuarterlies) {
    out.push({
      id: q.id,
      label: `Q${q.quarter} · ${q.title}`,
      type: "quarterly",
    });
  }
  return out;
}

export function findSphereIdForHabitGoal(
  spheres: SphereTree[],
  goalId: number,
): number | null {
  for (const s of spheres) {
    for (const a of s.annuals) {
      if (a.id === goalId) return s.id;
      for (const q of a.quarterlies) {
        if (q.id === goalId) return s.id;
      }
    }
    for (const q of s.orphanQuarterlies) {
      if (q.id === goalId) return s.id;
    }
  }
  return null;
}
