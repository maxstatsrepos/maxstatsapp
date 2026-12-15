import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { predicciones } from "@/db/schema";
import { AnalisisError, getAnalisis } from "@/lib/analysis";
import { getCompeticion, limpiarNombre } from "@/lib/competitions";
import { getMatchesByIds } from "@/lib/football";
import {
  MERCADOS,
  etiquetaSeleccion,
  probACuota,
  probDeSeleccion,
  verificarSeleccion,
} from "@/lib/markets";
import { ready } from "@/lib/ready";
import { getSessionId } from "@/lib/session";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function GET() {
  const uid = await getSessionId();
  if (uid == null)
    return Response.json({ error: "No autenticado" }, { status: 401 });

  try {
    await ready();
    const rows = await db
      .select()
      .from(predicciones)
      .where(eq(predicciones.userId, uid))
      .orderBy(desc(predicciones.id))
      .limit(60);

    // Estado en vivo de las pendientes (una sola llamada a la API) + verificación automática
    const pend = rows.filter((r) => r.estado === "pendiente" && r.matchId);
    const ids = [...new Set(pend.map((r) => r.matchId as number))].slice(0, 30);
    const matches = await getMatchesByIds(ids);
    const byId = new Map(matches.map((m) => [m.id, m]));

    const items = [];
    for (const r of rows) {
      let estado = r.estado ?? "pendiente";
      let resultado = r.resultadoReal;
      let live: {
        status: string;
        fh: number | null;
        fa: number | null;
        utcDate: string;
      } | null = null;
      const m = r.matchId ? byId.get(r.matchId) : undefined;
      if (estado === "pendiente" && m) {
        const fh = m.score?.fullTime?.home ?? null;
        const fa = m.score?.fullTime?.away ?? null;
        live = { status: m.status, fh, fa, utcDate: m.utcDate };
        if (
          m.status === "FINISHED" &&
          fh != null &&
          fa != null &&
          r.mercado &&
          r.seleccion
        ) {
          const ok = verificarSeleccion(r.mercado, r.seleccion, fh, fa);
          if (ok !== null) {
            estado = ok ? "acierto" : "fallo";
            resultado = `${fh}-${fa}`;
            try {
              await db
                .update(predicciones)
                .set({
                  estado,
                  resultadoReal: resultado,
                  verificadoEn: new Date().toISOString(),
                  notificado: 1,
                })
                .where(
                  and(
                    eq(predicciones.id, r.id),
                    eq(predicciones.estado, "pendiente"),
                  ),
                );
            } catch (e) {
              // Si el update falla, no rompemos la respuesta: el estado se
              // recalculará en el siguiente poll.
              console.error("verificar update failed", e);
            }
          }
        }
      }
      const comp = getCompeticion(r.liga);
      items.push({
        id: r.id,
        matchId: r.matchId,
        local: r.local,
        visitante: r.visitante,
        fecha: r.fecha,
        liga: r.liga,
        ligaNombre: comp?.nombre ?? limpiarNombre(r.ligaNombre),
        mercado: r.mercado,
        mercadoCorto: MERCADOS[r.mercado ?? ""]?.corto ?? r.mercado,
        seleccion: r.seleccion,
        seleccionLabel: etiquetaSeleccion(r.mercado ?? "", r.seleccion ?? ""),
        cuota: r.cuota,
        prob: r.probSeleccion,
        estado,
        resultado,
        live: estado === "pendiente" ? live : null,
      });
    }
    return Response.json({ items });
  } catch (e) {
    console.error("GET /api/apuestas failed", e);
    return Response.json({ error: "Error interno" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const uid = await getSessionId();
  if (uid == null)
    return Response.json(
      { error: "Inicia sesión para registrar apuestas" },
      { status: 401 },
    );

  try {
    await ready();
    const b = await req.json().catch(() => ({}));
    const matchId = Number(b.matchId);
    const liga = String(b.liga ?? "");
    const mercado = String(b.mercado ?? "");
    const seleccion = String(b.seleccion ?? "");

    if (
      !Number.isInteger(matchId) ||
      !getCompeticion(liga) ||
      !MERCADOS[mercado]
    ) {
      return Response.json({ error: "Datos inválidos" }, { status: 400 });
    }
    if (!MERCADOS[mercado].opciones.some((o) => o.key === seleccion)) {
      return Response.json({ error: "Selección inválida" }, { status: 400 });
    }

    const a = await getAnalisis(matchId, liga);
    if (new Date(a.info.utcDate).getTime() <= Date.now()) {
      return Response.json({ error: "El partido ya comenzó" }, { status: 409 });
    }

    const dup = await db
      .select({ id: predicciones.id })
      .from(predicciones)
      .where(
        and(
          eq(predicciones.userId, uid),
          eq(predicciones.matchId, matchId),
          eq(predicciones.mercado, mercado),
          eq(predicciones.seleccion, seleccion),
          eq(predicciones.estado, "pendiente"),
        ),
      )
      .limit(1);
    if (dup[0])
      return Response.json(
        { error: "Ya registraste esta apuesta" },
        { status: 409 },
      );

    const p = probDeSeleccion(mercado, seleccion, a.prob);
    const cuota = probACuota(p);

    // username del usuario: primero en usuarios, si no en predicciones previas
    const me = await db
      .select({ u: predicciones.username })
      .from(predicciones)
      .where(eq(predicciones.userId, uid))
      .limit(1);

    const ins = await db
      .insert(predicciones)
      .values({
        userId: uid,
        username: me[0]?.u ?? null,
        matchId,
        liga,
        ligaNombre: a.info.ligaNombre,
        local: a.info.home,
        visitante: a.info.away,
        fecha: a.info.fecha,
        probLocal: a.prob["1"],
        probEmpate: a.prob.X,
        probVisitante: a.prob["2"],
        probOver15: a.prob.over_15,
        probOver25: a.prob.over_25,
        probOver35: a.prob.over_35,
        probAmbos: a.prob.ambos_marcan,
        xgLocal: a.prob.xg_local,
        xgVisitante: a.prob.xg_visitante,
        golesTotal: a.prob.goles_total_medio,
        mercado,
        seleccion,
        cuota,
        probSeleccion: p,
        estado: "pendiente",
        creadaEn: new Date().toISOString(),
      })
      .returning({ id: predicciones.id });

    return Response.json({ ok: true, id: ins[0].id, cuota, prob: p });
  } catch (e) {
    // Violación de índice único parcial → duplicado
    const code = (e as { code?: string }).code;
    if (code === "23505") {
      return Response.json(
        { error: "Ya registraste esta apuesta" },
        { status: 409 },
      );
    }
    if (e instanceof AnalisisError) {
      return Response.json({ error: e.message }, { status: e.status });
    }
    console.error("POST /api/apuestas failed", e);
    return Response.json({ error: "Error interno" }, { status: 500 });
  }
}
