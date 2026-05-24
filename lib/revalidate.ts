import "server-only";
import { revalidatePath } from "next/cache";

type Area = "goals" | "dashboard" | "metrics" | "calendar" | "reports" | "settings" | "all";

const PATHS: Record<Exclude<Area, "all">, string> = {
  dashboard: "/",
  goals: "/goals",
  metrics: "/metrics",
  calendar: "/calendar",
  reports: "/reports",
  settings: "/settings",
};

/** Точечная инвалидация — без сброса всего layout (это давало ~2–3 с задержки). */
export function revalidateArea(...areas: Area[]) {
  const set = new Set(areas);
  if (set.has("all")) {
    for (const path of Object.values(PATHS)) revalidatePath(path);
    return;
  }
  if (set.has("dashboard")) revalidatePath(PATHS.dashboard);
  if (set.has("goals")) revalidatePath(PATHS.goals);
  if (set.has("metrics")) revalidatePath(PATHS.metrics);
  if (set.has("calendar")) revalidatePath(PATHS.calendar);
  if (set.has("reports")) revalidatePath(PATHS.reports);
  if (set.has("settings")) revalidatePath(PATHS.settings);
}

/** Цели / дедлайны затрагивают несколько экранов. */
export function revalidateGoalsData() {
  revalidateArea("dashboard", "goals", "metrics", "calendar");
}

export function revalidateSettingsData() {
  revalidateArea("settings", "goals", "dashboard", "metrics", "calendar");
}

export function revalidateReportsData() {
  revalidateArea("reports");
}

export function revalidateScoreData() {
  revalidateArea("dashboard", "metrics", "reports");
}
