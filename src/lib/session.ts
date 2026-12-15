import { createHmac, timingSafeEqual } from "crypto";
import { cookies, headers } from "next/headers";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { predicciones, usuarios } from "@/db/schema";
import { ready } from "./ready";

const COOKIE = "ms_session";

// En producción, SESSION_SECRET es obligatorio. Nunca uses el default.
const SECRET = (() => {
  const s = process.env.SESSION_SECRET || process.env.TELEGRAM_TOKEN;
  if (s) return s;
  if (process.env.NODE_ENV === "production") {
    throw new Error("SESSION_SECRET (o TELEGRAM_TOKEN) es obligatorio en producción");
  }
  return "maxstats-dev-secret-change-me";
})();

const mac = (v: string) => createHmac("sha256", SECRET).update(v).digest("base64url");

export async function setSession(userId: number) {
  const h = await headers();
  const secure = h.get("x-forwarded-proto") === "https";
  const v = String(userId);
  (await cookies()).set(COOKIE, `${v}.${mac(v)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
}

export async function clearSession() {
  (await cookies()).delete(COOKIE);
}

export async function getSessionId(): Promise<number | null> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const i = raw.lastIndexOf(".");
  if (i < 1) return null;
  const v = raw.slice(0, i);
  const sig = raw.slice(i + 1);
  const exp = mac(v);
  const a = Buffer.from(sig);
  const b = Buffer.from(exp);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  const n = Number(v);
  return Number.isSafeInteger(n) ? n : null;
}

export async function getUser() {
  const id = await getSessionId();
  if (id == null) return null;
  await ready();
  const u = await db
    .select()
    .from(usuarios)
    .where(eq(usuarios.userId, id))
    .limit(1);
  let username = u[0]?.username ?? null;
  if (!u[0]) {
    const p = await db
      .select({ username: predicciones.username })
      .from(predicciones)
      .where(eq(predicciones.userId, id))
      .limit(1);
    if (!p[0]) return null;
    username = p[0].username;
  }
  return { id, username };
}

export async function getResumen(userId: number) {
  await ready();
  const r = await db.execute(sql`
    SELECT
      COUNT(*) FILTER (WHERE estado='acierto')::int AS aciertos,
      COUNT(*) FILTER (WHERE estado='fallo')::int AS fallos,
      COUNT(*) FILTER (WHERE estado='pendiente')::int AS pendientes
    FROM predicciones WHERE user_id = ${userId}`);
  const row = (r.rows[0] ?? {}) as Record<string, number>;
  return {
    aciertos: row.aciertos ?? 0,
    fallos: row.fallos ?? 0,
    pendientes: row.pendientes ?? 0,
  };
}
