import { getCompeticion } from "@/lib/competitions";
import { getPartidos } from "@/lib/football";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params;
  const comp = getCompeticion(id);
  if (!comp) {
    return Response.json({ error: "Competición desconocida" }, { status: 404 });
  }

  try {
    const { partidos, origen } = await getPartidos(id, 12);
    return Response.json(
      {
        origen,
        partidos: partidos.map((m) => ({
          id: m.id,
          utcDate: m.utcDate,
          status: m.status,
          home: m.homeTeam.name || m.homeTeam.shortName || "?",
          away: m.awayTeam.name || m.awayTeam.shortName || "?",
          homeCrest: m.homeTeam.crest ?? null,
          awayCrest: m.awayTeam.crest ?? null,
        })),
      },
      { headers: { "Cache-Control": "private, max-age=60" } },
    );
  } catch (e) {
    console.error("GET /api/ligas failed", e);
    return Response.json({ error: "Error interno" }, { status: 502 });
  }
}
