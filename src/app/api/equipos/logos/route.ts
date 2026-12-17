import { getTeamLogosByLeague, leagueIdFromCode } from "@/lib/logos";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code") ?? "";
  const season = Number(url.searchParams.get("season") ?? "");
  if (!code || !Number.isInteger(season)) {
    return Response.json({ error: "Falta code o season" }, { status: 400 });
  }
  if (!leagueIdFromCode(code)) {
    return Response.json({ error: "Competición desconocida" }, { status: 404 });
  }
  try {
    const logos = await getTeamLogosByLeague(code, season);
    return Response.json(
      { logos },
      { headers: { "Cache-Control": "private, max-age=3600" } },
    );
  } catch (e) {
    console.error("GET /api/equipos/logos failed", e);
    return Response.json({ logos: {} });
  }
}
