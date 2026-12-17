import { eq } from "drizzle-orm";
import { db } from "@/db";
import { predicciones, usuarios } from "@/db/schema";
import { hashPassword, verifyPassword } from "@/lib/passwords";
import { ready } from "@/lib/ready";
import { clearSession, setSession } from "@/lib/session";

export const dynamic = "force-dynamic";

const g = globalThis as typeof globalThis & {
  __msAuthRL?: Map<string, { n: number; ts: number }>;
};
const RL = (g.__msAuthRL ??= new Map<string, { n: number; ts: number }>());
const RL_MAX = 12;
const RL_WINDOW = 60_000;

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const cur = RL.get(ip);
  if (!cur || now - cur.ts > RL_WINDOW) {
    RL.set(ip, { n: 1, ts: now });
    return false;
  }
  cur.n++;
  return cur.n > RL_MAX;
}

function clientIp(req: Request): string {
  const h = req.headers;
  return (
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    h.get("x-real-ip") ||
    "unknown"
  );
}

export async function POST(req: Request) {
  const ip = clientIp(req);
  if (rateLimited(ip)) {
    return Response.json(
      { error: "Demasiados intentos. Espera un minuto." },
      { status: 429 },
    );
  }

  try {
    await ready();
    const body = await req.json().catch(() => ({}));
    const mode = String(body.mode ?? "login");

    const rawId = String(body.userId ?? "").replace(/\s/g, "");
    if (!/^-?\d{3,18}$/.test(rawId)) {
      return Response.json(
        { error: "Escribe tu ID numérico (usa /whoami en el bot)" },
        { status: 400 },
      );
    }
    const userId = Number(rawId);
    if (!Number.isSafeInteger(userId)) {
      return Response.json({ error: "ID inválido" }, { status: 400 });
    }

    const password = String(body.password ?? "");
    if (password.length < 6 || password.length > 100) {
      return Response.json(
        { error: "La contraseña debe tener entre 6 y 100 caracteres" },
        { status: 400 },
      );
    }

    if (mode === "login") {
      const u = await db
        .select()
        .from(usuarios)
        .where(eq(usuarios.userId, userId))
        .limit(1);

      const row = u[0];
      if (!row || !row.passwordHash) {
        return Response.json(
          { error: "Usuario o contraseña incorrectos" },
          { status: 401 },
        );
      }
      if (!verifyPassword(password, row.passwordHash)) {
        return Response.json(
          { error: "Usuario o contraseña incorrectos" },
          { status: 401 },
        );
      }
      await setSession(userId);
      return Response.json({
        ok: true,
        user: { id: userId, username: row.username ?? null, hasPassword: true },
      });
    }

    if (mode === "register") {
      if (!body.acepto) {
        return Response.json(
          { error: "Debes aceptar los términos" },
          { status: 400 },
        );
      }

      const existing = await db
        .select()
        .from(usuarios)
        .where(eq(usuarios.userId, userId))
        .limit(1);

      if (existing[0]) {
        return Response.json(
          { error: "Ese ID ya está registrado. Inicia sesión." },
          { status: 409 },
        );
      }

      await db.insert(usuarios).values({
        userId,
        username: null,
        passwordHash: hashPassword(password),
        aceptadoEn: new Date().toISOString(),
        creadoEn: new Date().toISOString(),
      });

      await setSession(userId);
      return Response.json({
        ok: true,
        user: { id: userId, username: null, hasPassword: true },
      });
    }

    if (mode === "set-password") {
      if (!body.acepto) {
        return Response.json(
          { error: "Debes aceptar los términos" },
          { status: 400 },
        );
      }

      const u = await db
        .select()
        .from(usuarios)
        .where(eq(usuarios.userId, userId))
        .limit(1);

      const row = u[0];
      let username: string | null = row?.username ?? null;

      if (!row) {
        const p = await db
          .select({ username: predicciones.username })
          .from(predicciones)
          .where(eq(predicciones.userId, userId))
          .limit(1);
        if (!p[0]) {
          return Response.json(
            { error: "No encontré ese ID. Revisa que sea el de tu cuenta del bot." },
            { status: 404 },
          );
        }
        username = p[0].username;
        await db.insert(usuarios).values({
          userId,
          username,
          passwordHash: hashPassword(password),
          aceptadoEn: new Date().toISOString(),
          creadoEn: new Date().toISOString(),
        });
      } else if (row.passwordHash) {
        return Response.json(
          { error: "Ese usuario ya tiene contraseña. Inicia sesión." },
          { status: 409 },
        );
      } else {
        await db
          .update(usuarios)
          .set({
            passwordHash: hashPassword(password),
            aceptadoEn: new Date().toISOString(),
            creadoEn: new Date().toISOString(),
          })
          .where(eq(usuarios.userId, userId));
      }

      await setSession(userId);
      return Response.json({
        ok: true,
        user: { id: userId, username, hasPassword: true },
      });
    }

    return Response.json(
      { error: "Modo de autenticación inválido" },
      { status: 400 },
    );
  } catch (e) {
    const code = (e as { code?: string }).code;
    if (code === "23505") {
      return Response.json(
        { error: "Ese ID ya está registrado" },
        { status: 409 },
      );
    }
    console.error("POST /api/auth failed", e);
    return Response.json({ error: "Error interno" }, { status: 500 });
  }
}

export async function DELETE() {
  await clearSession();
  return Response.json({ ok: true });
}
