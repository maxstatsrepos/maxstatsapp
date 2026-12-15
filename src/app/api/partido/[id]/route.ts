import { AnalisisError, getAnalisis } from "@/lib/analysis";
import { getCompeticion } from "@/lib/competitions";
import { getSessionId } from "@/lib/session";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function GET(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  // Opcional: exigir sesión para gastar cuota de IA. Si quieres análisis público,
  // borra estas 3 líneas.
  const uid = await getSessionId();
  if (uid == null) {
    return Response.json({ error: "No autenticado" }, { status: 401 });
  }

  const { id } = await ctx.params;
  const liga = new URL(req.url).searchParams.get("liga") ?? "";
  const mid = Number(id);
  if (!Number.isInteger(mid) || !getCompeticion(liga)) {
    return Response.json({ error: "Parámetros inválidos" }, { status: 400 });
  }
  try {
    return Response.json(await getAnalisis(mid, liga), {
      headers: { "Cache-Control": "private, max-age=30" },
    });
  } catch (e) {
    if (e instanceof AnalisisError) {
      return Response.json({ error: e.message }, { status: e.status });
    }
    console.error("GET /api/partido failed", e);
    return Response.json({ error: "Error interno" }, { status: 502 });
  }
}
