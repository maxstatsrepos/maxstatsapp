import { AnalisisError, getAnalisis } from "@/lib/analysis";
import { getCompeticion } from "@/lib/competitions";
import { getFixtureTeams, getTeamLogosByLeague, findTeamLogo } from "@/lib/logos";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function GET(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params;
  const liga = new URL(req.url).searchParams.get("liga") ?? "";
  const mid = Number(id);
  const comp = getCompeticion(liga);
  if (!Number.isInteger(mid) || !comp) {
    return Response.json({ error: "Parámetros inválidos" }, { status: 400 });
  }

  try {
    const a = await getAnalisis(mid, liga);

    // Crests actualizados desde API-Sports (sin romper si falla)
    let homeCrest = a.info.homeCrest;
    let awayCrest = a.info.awayCrest;
    let home = a.info.home;
    let away = a.info.away;

    const fx = await getFixtureTeams(mid);
    if (fx) {
      home = fx.home.name || home;
      away = fx.away.name || away;
      homeCrest = fx.home.logo || homeCrest;
      awayCrest = fx.away.logo || awayCrest;
    } else {
      // Fallback: buscar por nombre en la liga
      const season = new Date().getFullYear();
      const map = await getTeamLogosByLeague(comp.code, season);
      homeCrest = findTeamLogo(map, home) || homeCrest;
      awayCrest = findTeamLogo(map, away) || awayCrest;
    }

    return Response.json(
      {
        ...a,
        info: {
          ...a.info,
          home,
          away,
          homeCrest,
          awayCrest,
        },
      },
      { headers: { "Cache-Control": "private, max-age=60" } },
    );
  } catch (e) {
    if (e instanceof AnalisisError) {
      return Response.json({ error: e.message }, { status: e.status });
    }
    console.error("GET /api/partido failed", e);
    return Response.json({ error: "Error interno" }, { status: 502 });
  }
}
