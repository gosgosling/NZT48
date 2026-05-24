import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { settings } from "@/lib/db/schema";
import { z } from "zod";
import { sql } from "drizzle-orm";
import { revalidateSettingsData } from "@/lib/revalidate";

const Schema = z.object({
  rules: z.object({
    micro_done: z.number().int(),
    major_done: z.number().int(),
    overdue_done: z.number().int(),
    weekly_checkin: z.number().int(),
    streak_3_bonus: z.number().int(),
    missed_no_reason: z.number().int(),
    moved_with_reason: z.number().int(),
  }),
  plannedMax: z.object({
    weekly: z.number().int().positive(),
    monthly: z.number().int().positive(),
    quarterly: z.number().int().positive(),
    annual: z.number().int().positive(),
  }),
});

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = Schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.format() }, { status: 400 });
  }

  db.insert(settings)
    .values({ key: "rules", value: JSON.stringify(parsed.data.rules) })
    .onConflictDoUpdate({
      target: settings.key,
      set: { value: JSON.stringify(parsed.data.rules), updatedAt: sql`CURRENT_TIMESTAMP` },
    })
    .run();

  db.insert(settings)
    .values({ key: "planned_max", value: JSON.stringify(parsed.data.plannedMax) })
    .onConflictDoUpdate({
      target: settings.key,
      set: { value: JSON.stringify(parsed.data.plannedMax), updatedAt: sql`CURRENT_TIMESTAMP` },
    })
      .run();

  revalidateSettingsData();
  return NextResponse.json({ ok: true });
}
