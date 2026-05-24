import { NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import {
  spheres,
  goals,
  milestones,
  scoreEvents,
  checkins,
  deadlineMoves,
  settings,
} from "@/lib/db/schema";

export async function GET() {
  const payload = {
    exportedAt: new Date().toISOString(),
    version: 1,
    spheres: db.select().from(spheres).all(),
    goals: db.select().from(goals).all(),
    milestones: db.select().from(milestones).all(),
    scoreEvents: db.select().from(scoreEvents).all(),
    checkins: db.select().from(checkins).all(),
    deadlineMoves: db.select().from(deadlineMoves).all(),
    settings: db.select().from(settings).all(),
  };

  return new NextResponse(JSON.stringify(payload, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="nzt48-export-${new Date()
        .toISOString()
        .slice(0, 10)}.json"`,
    },
  });
}
