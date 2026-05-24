import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

export async function GET() {
  const dbPath = resolve(process.cwd(), "data", "nzt48.db");
  try {
    const buf = await readFile(dbPath);
    return new NextResponse(buf, {
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename="nzt48-${new Date()
          .toISOString()
          .slice(0, 10)}.db"`,
      },
    });
  } catch (e) {
    return NextResponse.json({ error: "db_not_found" }, { status: 404 });
  }
}
