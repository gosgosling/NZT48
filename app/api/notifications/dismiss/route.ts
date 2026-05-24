import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { markReportsSeen } from "@/lib/notifications/seen-reports";
import { revalidateArea } from "@/lib/revalidate";

const Schema = z.object({
  reportIds: z.array(z.number().int()).optional(),
});

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = Schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.format() }, { status: 400 });
  }

  if (parsed.data.reportIds?.length) {
    markReportsSeen(parsed.data.reportIds);
  }

  revalidateArea("dashboard", "reports");
  return NextResponse.json({ ok: true });
}
