import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { reports } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { readFile, unlink } from "node:fs/promises";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { revalidateReportsData } from "@/lib/revalidate";

export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const r = db.select().from(reports).where(eq(reports.id, parseInt(id, 10))).get();
  if (!r) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const fname = `${r.type}-${r.periodStart}.pdf`;
  const path = resolve(process.cwd(), "generated-reports", fname);

  try {
    const buf = await readFile(path);
    return new NextResponse(buf, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${fname}"`,
      },
    });
  } catch {
    return NextResponse.json({ error: "file_missing" }, { status: 404 });
  }
}

export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const rid = parseInt(id, 10);
  const r = db.select().from(reports).where(eq(reports.id, rid)).get();
  if (r) {
    const fname = `${r.type}-${r.periodStart}.pdf`;
    const path = resolve(process.cwd(), "generated-reports", fname);
    if (existsSync(path)) {
      try {
        await unlink(path);
      } catch (e) {
        console.error("Failed to delete PDF file:", e);
      }
    }
  }
  db.delete(reports).where(eq(reports.id, rid)).run();
  revalidateReportsData();
  return NextResponse.json({ ok: true });
}
