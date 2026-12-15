import { eq } from "drizzle-orm";
import { db } from "@/db";
import { cache } from "@/db/schema";
import { ready } from "./ready";
import type { H2H, TeamStats } from "./model";

const BASE = "https://api.football-data.org/v4";

export const TTL_FIXTURES = 1800;
export const TTL_TEAM_MATCHES = 7200;
export const TTL_STANDINGS = 7200;
export const TTL_H2H = 86400;

// ---------------------------------------------------------------- tipos
export interface FDTeam {
  id: number;
  name?: string;
  shortName?: string;
  crest?: string;
}
export interface FDMatch {
  id: number;
  utcDate: string;
  status: string;
  matchday?: number | null;
  homeTeam: FDTeam;
  awayTeam: FDTeam;
  score?: { fullTime?: { home: number | null; away: number | null } };
}

// ---------------------------------------------------------------- cache (misma tabla/keys que el bot)
export async function cacheGet<T>(key: string, ttl: number): Promise<T | null> {
  await ready();
  const r = await db.select().from(cache).where(eq(cache.key, key)).limit(1);
  const row = r[0];
  if (!row || row.data == null || row.ts == null) return null;
  if (Date.now() / 1000 - row.ts > ttl) return null;
  try {
    return JSON.parse(row.data) as T;
  } catch {
    return null;
  }
}

export async function cacheSet(key: string, data: unknown) {
  await ready();
  const ts = Date.now() / 1000;
  const json = JSON.stringify(data);
  await db
    .insert(cache)
    .values({ key, data: json, ts })
    .onConflictDoUpdate({ target: cache.key, set: { data: json, ts } });
}

// ---------------------------------------------------------------- limitador (10 req/min en plan gratis)
const g = globalThis as typeof globalThis & {
  __msChain?: Promise<unknown>;
  __msLast?: number;
};
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function limited<T>(fn: () => Promise<T>): Promise<T> {
  const prev = g.__msChain ?? Promise.resolve();
  const run = prev.then(async () => {
    const d = Date.now() - (g.__msLast ?? 0);
    if (d < 6200) await sleep(6200 - d);
    try {
      return await fn();
    } finally {
      g.__msLast = Date.now();
    }
  });
  g.__msChain = run.catch(() => undefined);
  return run;
}

async function rawFetch(endpoint: string, params?: Record<string, string | number>) {
  const key = process.env.FOOTBALL_DATA_KEY;
  if (!key) throw new Error("Falta FOOTBALL_DATA_KEY en el servidor");
  const qs = params
    ? "?" + new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)])).toString()
    : "";
  const r = await limited(() =>
    fetch(`${BASE}/${endpoint}${qs}`, {
      headers: { "X-Auth-Token": key },
      signal: AbortSignal.timeout(20000),
      cache: "no-store",
    }),
  );
  if (r.status === 429) throw new Error("Límite de la API alcanzado, prueba en un minuto");
  if (r.status === 403) throw new Error("Competición no disponible en el plan de la API");
  if (r.status === 404) throw new Error("No encontrado");
  if (!r.ok) throw new Error(`Error de la API (${r.status})`);
  return r.json();
}

// misma construcción de key que `_get` del bot → reaprovecha su caché
export async function apiGet<T = unknown>(
  endpoint: string,
  params?: Record<string, string | number>,
  ttl = 3600,
): Promise<T> {
  const key =
    endpoint +
    "?" +
    Object.entries(params ?? {})
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([k, v]) => `${k}=${v}`)
      .join("&");
  const c = await cacheGet<T>(key, ttl);
  if (c !== null) return c;
  const data = (await rawFetch(endpoint, params)) as T;
  await cacheSet(key, data);
  return data;
}

// ---------------------------------------------------------------- partidos
const todayISO = () => new Date().toISOString().slice(0, 10);
const addDays = (n: number) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

export async function getPartidos(cid: string, limite = 12) {
  const hoy = todayISO();
  try {
    const h = await apiGet<{ matches?: FDMatch[] }>(
      `competitions/${cid}/matches`,
      { dateFrom: hoy, dateTo: hoy },
      TTL_FIXTURES,
    );
    const fut = (h.matches ?? []).filter((m) => ["SCHEDULED", "TIMED"].includes(m.status));
    if (fut.length) {
      fut.sort((a, b) => a.utcDate.localeCompare(b.utcDate));
      return { partidos: fut.slice(0, limite), origen: "Hoy" };
    }
  } catch (e) {
    if ((e as Error).message.includes("plan") || (e as Error).message.includes("FOOTBALL")) throw e;
  }
  const f = await apiGet<{ matches?: FDMatch[] }>(
    `competitions/${cid}/matches`,
    { dateFrom: hoy, dateTo: addDays(90) },
    TTL_FIXTURES,
  );
  const futuros = (f.matches ?? []).filter((m) => ["SCHEDULED", "TIMED"].includes(m.status));
  if (!futuros.length) return { partidos: [] as FDMatch[], origen: "Sin partidos próximos" };
  const mds = futuros.map((m) => m.matchday).filter((x): x is number => x != null);
  if (mds.length) {
    const p = Math.min(...mds);
    const j = futuros.filter((m) => m.matchday === p);
    j.sort((a, b) => a.utcDate.localeCompare(b.utcDate));
    return { partidos: j.slice(0, limite), origen: `Jornada ${p}` };
  }
  futuros.sort((a, b) => a.utcDate.localeCompare(b.utcDate));
  return { partidos: futuros.slice(0, limite), origen: "Próximos" };
}

export async function getMatch(mid: number | string): Promise<FDMatch | null> {
  try {
    const d = await apiGet<FDMatch & { matches?: FDMatch[] }>(`matches/${mid}`, undefined, 60);
    if (d && d.homeTeam) return d;
    if (d?.matches?.length) return d.matches[0];
    return null;
  } catch {
    return null;
  }
}

export async function getMatchesByIds(ids: number[]): Promise<FDMatch[]> {
  if (!ids.length) return [];
  try {
    const d = await apiGet<{ matches?: FDMatch[] }>(
      "matches",
      { ids: ids.join(",") },
      60,
    );
    return d.matches ?? [];
  } catch {
    return [];
  }
}

async function matchesEquipo(tid: number, cid: string, limite = 20): Promise<FDMatch[]> {
  const key = `teams/${tid}/matches?cid=${cid}&limit=${limite}`;
  const c = await cacheGet<{ matches?: FDMatch[] } | FDMatch[]>(key, TTL_TEAM_MATCHES);
  if (c !== null) return Array.isArray(c) ? c : (c.matches ?? []);
  const data = (await rawFetch(`teams/${tid}/matches`, {
    competitions: cid,
    status: "FINISHED",
    limit: limite,
  })) as { matches?: FDMatch[] };
  await cacheSet(key, data);
  return data.matches ?? [];
}

async function getStandings(cid: string) {
  return apiGet<{
    standings?: {
      type: string;
      table: {
        position: number;
        points: number;
        playedGames: number;
        goalsFor: number;
        goalsAgainst: number;
        form?: string | null;
        team: { id: number };
        home?: { goalsFor?: number; goalsAgainst?: number; playedGames?: number };
        away?: { goalsFor?: number; goalsAgainst?: number; playedGames?: number };
      }[];
    }[];
  }>(`competitions/${cid}/standings`, undefined, TTL_STANDINGS);
}

// ---------------------------------------------------------------- stats
const ft = (m: FDMatch) => ({
  h: m.score?.fullTime?.home ?? 0,
  a: m.score?.fullTime?.away ?? 0,
});

function statsDesdeMatches(
  matches: FDMatch[],
  tid: number,
  cond: "home" | "away" | "all",
): TeamStats | null {
  let ms = matches.filter(
    (m) => m.status === "FINISHED" && (m.homeTeam.id === tid || m.awayTeam.id === tid),
  );
  ms.sort((a, b) => (b.utcDate || "").localeCompare(a.utcDate || ""));
  if (cond === "home") ms = ms.filter((m) => m.homeTeam.id === tid);
  else if (cond === "away") ms = ms.filter((m) => m.awayTeam.id === tid);
  if (!ms.length) return null;
  let tw = 0, gf = 0, gc = 0, pts = 0;
  ms.forEach((m, i) => {
    const w = Math.exp(-i / 5);
    tw += w;
    const { h, a } = ft(m);
    const local = m.homeTeam.id === tid;
    const f = local ? h : a;
    const c = local ? a : h;
    gf += w * f;
    gc += w * c;
    pts += w * (f > c ? 3 : f === c ? 1 : 0);
  });
  const last5 = ms.slice(0, 5);
  let fp = 0;
  for (const m of last5) {
    const { h, a } = ft(m);
    const local = m.homeTeam.id === tid;
    const f = local ? h : a;
    const c = local ? a : h;
    fp += f > c ? 3 : f === c ? 1 : 0;
  }
  return {
    partidos: ms.length,
    goles_favor: tw ? gf / tw : 0,
    goles_contra: tw ? gc / tw : 0,
    puntos_ponderados: tw ? pts / tw : 0,
    factor_forma: last5.length ? fp / 15 : 0.5,
  };
}

type Standings = Awaited<ReturnType<typeof getStandings>>;
function statsDesdeStandings(st: Standings, tid: number): TeamStats | null {
  for (const t of st.standings ?? []) {
    if (t.type !== "TOTAL") continue;
    const total = t.table.length;
    for (const r of t.table) {
      if (r.team.id !== tid) continue;
      const pg = r.playedGames || 1;
      const form = r.form ?? "";
      const cnt = (ch: string) => form.split(ch).length - 1;
      const fpts = cnt("W") * 3 + cnt("D");
      const fmax = form.replace(/,/g, "").length * 3;
      const hm = r.home ?? {};
      const aw = r.away ?? {};
      return {
        partidos: pg,
        posicion: r.position,
        puntos: r.points,
        factor_posicion: 1 - (r.position - 1) / Math.max(total - 1, 1),
        factor_forma: fmax > 0 ? fpts / fmax : 0.5,
        goles_favor: (r.goalsFor || 0) / pg,
        goles_contra: (r.goalsAgainst || 0) / pg,
        gf_local: (hm.goalsFor || 0) / Math.max(hm.playedGames || 1, 1),
        gc_local: (hm.goalsAgainst || 0) / Math.max(hm.playedGames || 1, 1),
        gf_visit: (aw.goalsFor || 0) / Math.max(aw.playedGames || 1, 1),
        gc_visit: (aw.goalsAgainst || 0) / Math.max(aw.playedGames || 1, 1),
      };
    }
  }
  return null;
}

export async function statsEquipo(tid: number, cid: string, cond: "home" | "away") {
  let ms: FDMatch[] = [];
  try {
    ms = await matchesEquipo(tid, cid, 20);
  } catch {
    ms = [];
  }
  let st = statsDesdeMatches(ms, tid, cond);
  if ((!st || st.partidos < 3) && ms.length) {
    const all = statsDesdeMatches(ms, tid, "all");
    if (all) st = all;
  }
  if (!st || st.partidos < 3) {
    try {
      const s2 = statsDesdeStandings(await getStandings(cid), tid);
      if (s2) st = s2;
    } catch {
      /* ignore */
    }
  }
  return st;
}

export async function h2hEquipos(ta: number, tb: number, cid: string, limite = 10): Promise<H2H | null> {
  let ms: FDMatch[] = [];
  try {
    ms = await matchesEquipo(ta, cid, 20);
  } catch {
    ms = [];
  }
  const h = ms
    .filter((m) => m.homeTeam.id === tb || m.awayTeam.id === tb)
    .slice(0, limite);
  if (!h.length) return null;
  let wa = 0, wb = 0, dr = 0;
  for (const m of h) {
    const { h: fh, a: fa } = ft(m);
    const aLocal = m.homeTeam.id === ta;
    if (fh === fa) dr++;
    else if ((aLocal && fh > fa) || (!aLocal && fa > fh)) wa++;
    else wb++;
  }
  const t = h.length;
  return {
    partidos: t, wins_a: wa, wins_b: wb, draws: dr,
    win_rate_a: wa / t, win_rate_b: wb / t, draw_rate: dr / t,
  };
}

// UTC-4, igual que el bot (formato "dd/mm HH:MM")
export function fechaAjustada(utcIso: string) {
  const d = new Date(new Date(utcIso).getTime() - 4 * 3600000);
  if (isNaN(d.getTime())) return "?";
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getUTCDate())}/${p(d.getUTCMonth() + 1)} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`;
}
