import { NextRequest, NextResponse } from "next/server";

import { db } from "@/lib/db/client";

import { checkins } from "@/lib/db/schema";

import { and, eq } from "drizzle-orm";

import { z } from "zod";

import { isWeeklyCheckinComplete } from "@/lib/kpi/checkin-complete";

import { syncWeeklyCheckinScore } from "@/lib/kpi/checkin-score";

import { revalidateScoreData, revalidateReportsData } from "@/lib/revalidate";

import { autoGenerateWeeklyReportAfterCheckin } from "@/lib/reports/auto-generate";

import { clearCheckinPromptSnooze } from "@/lib/sunday-checkin/prompt";



const Schema = z.object({

  type: z.enum(["weekly", "monthly", "quarterly", "annual"]),

  periodStart: z.string(),

  periodEnd: z.string(),

  reflection: z.string().optional().nullable(),

  mood: z.number().int().min(1).max(5).optional().nullable(),

});



export async function POST(req: NextRequest) {

  const body = await req.json();

  const parsed = Schema.safeParse(body);

  if (!parsed.success) {

    return NextResponse.json({ error: parsed.error.format() }, { status: 400 });

  }

  const v = parsed.data;

  const existing = db

    .select()

    .from(checkins)

    .where(and(eq(checkins.type, v.type), eq(checkins.periodStart, v.periodStart)))

    .get();



  const reflection = v.reflection ?? null;

  const mood = v.mood ?? null;



  if (existing) {

    db.update(checkins)

      .set({ reflection, mood })

      .where(eq(checkins.id, existing.id))

      .run();

  } else {

    db.insert(checkins)

      .values({

        type: v.type,

        periodStart: v.periodStart,

        periodEnd: v.periodEnd,

        reflection,

        mood,

      })

      .run();

  }



  if (v.type === "weekly") {

    syncWeeklyCheckinScore(v.periodStart, v.periodEnd);

    clearCheckinPromptSnooze(v.periodStart);



    if (isWeeklyCheckinComplete(reflection, mood)) {

      await autoGenerateWeeklyReportAfterCheckin(v.periodStart);

      revalidateReportsData();

    }

  }



  revalidateScoreData();

  return NextResponse.json({ ok: true });

}

