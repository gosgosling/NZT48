import "server-only";
import { db } from "../db/client";
import { settings } from "../db/schema";
import { eq } from "drizzle-orm";
import { format } from "date-fns";

const KEY = "app_started_at";

export function ensureAppStartedAt(): string {
  const row = db.select().from(settings).where(eq(settings.key, KEY)).get();
  if (row) return row.value;
  const today = format(new Date(), "yyyy-MM-dd");
  db.insert(settings).values({ key: KEY, value: today }).run();
  return today;
}

export function getAppStartedAt(): string {
  return ensureAppStartedAt();
}

/** Период полностью до начала использования приложения. */
export function isPeriodBeforeAppUse(periodEnd: string): boolean {
  const started = getAppStartedAt();
  return periodEnd < started;
}
