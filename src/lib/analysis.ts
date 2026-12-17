import {
  cacheGet,
  cacheSet,
  fechaAjustada,
  getMatch,
  h2hEquipos,
  statsEquipo,
} from "./football";
import { simular, type H2H, type Probs, type TeamStats } from "./model";
import { getCompeticion } from "./competitions";
import { getAnalisisIA } from "./ai";

export interface Analisis {
  info: {
    matchId: number;
    homeId: number;
    awayId: number;
    home: string;
    away: string;
    homeCrest: string | null;
    awayCrest: string | null;
    fecha: string;
    utcDate: string;
    liga: string;
    ligaNombre: string;
  };
  prob: Probs;
  homeStats: TeamStats;
  awayStats: TeamStats;
  h2h: H2H | null;
  ia: string | null;
  generado: number;
}

export class AnalisisError extends Error {
  constructor(msg: string, public status = 400) {
    super(msg);
  }
}

const TTL_ANALISIS = 3 * 3600;

function promptIA(a: Omit<Analisis, "ia" | "generado">) {
  const { info, prob, homeStats: sl, awayStats: sv, h2h } = a;
  const h2hTxt = h2h
    ? `${h2h.wins_a}V-${h2h.draws}E-${h2h.wins_b}V (${h2h.partidos})`
    : "sin H2H";
  const f = (s: TeamStats) =>
    `forma ${(s.factor_forma * 100).toFixed(0)}%, pos ${s.posicion ?? "-"}, GF ${s.goles_favor.toFixed(1)}, GC ${s.goles_contra.toFixed(1)}`;
  return `Eres Max, analista de fútbol. Explica este análisis SIN inventar cifras. Máx 60 palabras, español, sin markdown.
${info.home} vs ${info.away}
1X2: ${prob["1"].toFixed(0)}/${prob.X.toFixed(0)}/${prob["2"].toFixed(0)} · xG ${prob.xg_local.toFixed(1)}-${prob.xg_visitante.toFixed(1)}
O1.5 ${prob.over_15.toFixed(0)}% · O2.5 ${prob.over_25.toFixed(0)}% · O3.5 ${prob.over_35.toFixed(0)}% · BTTS ${prob.ambos_marcan.toFixed(0)}%
${info.home}: ${f(sl)}
${info.away}: ${f(sv)}
H2H: ${h2hTxt}
2 frases: mercado más respaldado y aviso si hay contradicción ("Ojo:").`;
}

export async function getAnalisis(
  matchId: number,
  liga: string,
): Promise<Analisis> {
  const key = `app:analisis:${matchId}`;
  const c = await cacheGet<Analisis>(key, TTL_ANALISIS);
  if (c) {
    // Si el partido ya empezó, no servimos caché vieja
    if (new Date(c.info.utcDate).getTime() <= Date.now()) {
      throw new AnalisisError("Este partido ya comenzó", 409);
    }
    return c;
  }

  const match = await getMatch(matchId);
  if (!match) throw new AnalisisError("No encontré ese partido", 404);
  if (!["SCHEDULED", "TIMED"].includes(match.status)) {
    const msg: Record<string, string> = {
      IN_PLAY: "Este partido ya está en juego",
      PAUSED: "Este partido está en el descanso",
      FINISHED: "Este partido ya terminó",
      SUSPENDED: "Este partido está suspendido",
      POSTPONED: "Este partido fue aplazado",
      CANCELLED: "Este partido fue cancelado",
    };
    throw new AnalisisError(
      msg[match.status] ?? `Partido no disponible (${match.status})`,
      409,
    );
  }

  const comp = getCompeticion(liga);
  const info = {
    matchId,
    homeId: match.homeTeam.id,
    awayId: match.awayTeam.id,
    home: match.homeTeam.name || match.homeTeam.shortName || "?",
    away: match.awayTeam.name || match.awayTeam.shortName || "?",
    homeCrest: match.homeTeam.crest ?? null,
    awayCrest: match.awayTeam.crest ?? null,
    fecha: fechaAjustada(match.utcDate),
    utcDate: match.utcDate,
    liga,
    ligaNombre: comp?.nombre ?? "Competición",
  };

  const sl = await statsEquipo(info.homeId, liga, "home");
  if (!sl) throw new AnalisisError(`Sin estadísticas de ${info.home}`, 422);
  const sv = await statsEquipo(info.awayId, liga, "away");
  if (!sv) throw new AnalisisError(`Sin estadísticas de ${info.away}`, 422);
  const h2h = await h2hEquipos(info.homeId, info.awayId, liga, 10);

  const prob = simular(sl, sv, h2h);
  const base = { info, prob, homeStats: sl, awayStats: sv, h2h };

  // IA cacheada por matchId (todos los usuarios comparten el texto)
  const ia = await getAnalisisIA(matchId, promptIA(base));

  const res: Analisis = { ...base, ia, generado: Date.now() };
  await cacheSet(key, res);
  return res;
}
