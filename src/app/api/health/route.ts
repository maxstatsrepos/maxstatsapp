import { db } from "@/db";
import { sql } from "drizzle-orm";
import { ready } from "@/lib/ready";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await ready();
    await db.execute(sql`select 1`);
    return Response.json(
      { ok: true, ts: Date.now() },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    console.error("health failed", e);
    return Response.json({ ok: false }, { status: 500 });
  }
}
