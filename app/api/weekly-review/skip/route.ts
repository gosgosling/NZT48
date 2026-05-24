import { NextRequest, NextResponse } from "next/server";

import { z } from "zod";

import { snoozeCheckinPromptOneHour } from "@/lib/sunday-checkin/prompt";



const Schema = z.object({

  periodStart: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),

});



export async function POST(req: NextRequest) {

  const body = await req.json();

  const parsed = Schema.safeParse(body);

  if (!parsed.success) {

    return NextResponse.json({ error: parsed.error.format() }, { status: 400 });

  }

  snoozeCheckinPromptOneHour(parsed.data.periodStart);

  return NextResponse.json({ ok: true });

}

