import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { spheres } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { revalidateSettingsData } from "@/lib/revalidate";

const Schema = z.object({
  spheres: z.array(
    z.object({
      id: z.number().int(),
      name: z.string().min(1),
      color: z.string(),
      icon: z.string(),
      order: z.number().int(),
    }),
  ),
});

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = Schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.format() }, { status: 400 });
  }

  const existing = db.select({ id: spheres.id }).from(spheres).all();
  const existingIds = new Set(existing.map((s) => s.id));
  const incomingIds = new Set(
    parsed.data.spheres.filter((s) => s.id > 0).map((s) => s.id),
  );

  for (const id of existingIds) {
    if (!incomingIds.has(id)) {
      db.delete(spheres).where(eq(spheres.id, id)).run();
    }
  }

  for (const s of parsed.data.spheres) {
    if (s.id > 0) {
      db.update(spheres)
        .set({ name: s.name, color: s.color, icon: s.icon, order: s.order })
        .where(eq(spheres.id, s.id))
        .run();
    } else {
      db.insert(spheres)
        .values({ name: s.name, color: s.color, icon: s.icon, order: s.order })
        .run();
    }
  }

  revalidateSettingsData();
  return NextResponse.json({ ok: true });
}
