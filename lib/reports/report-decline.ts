import "server-only";
import { db } from "../db/client";
import { settings } from "../db/schema";
import { eq } from "drizzle-orm";

export function reportDeclineKey(periodStart: string): string {
  return `report_declined_${periodStart}`;
}

export function isReportDeclined(periodStart: string): boolean {
  const key = reportDeclineKey(periodStart);
  return !!db.select().from(settings).where(eq(settings.key, key)).get();
}

export function setReportDeclined(periodStart: string): void {
  const key = reportDeclineKey(periodStart);
  const value = new Date().toISOString();
  db.delete(settings).where(eq(settings.key, key)).run();
  db.insert(settings).values({ key, value }).run();
}
