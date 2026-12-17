import { apiSportsFootball } from "./apisports";

// Código football-data → id de liga API-Sports
const LEAGUE_CODE_TO_ID: Record<string, number> = {
  PD: 140,
  PL: 39,
  SA: 135,
  BL1: 78,
  FL1: 61,
  DED: 88,
  PPL: 94,
  ELC: 40,
  BSA: 71,
  CL: 2,
  EL: 3,
  ECL: 848,
  EC: 4,
  CLI: 13,
  WC: 1,
};

export function leagueIdFromCode(code: string): number | null {
  return LEAGUE_CODE_TO_ID[code] ?? null;
}

interface LeagueRow {
  league: { id: number; name: string; logo: string | null };
}

interface TeamRow {
  team: { id: number; name: string; logo: string | null };
}

interface FixtureTeam {
  id: number;
  name: string;
  logo: string | null;
}

interface FixtureRow {
  fixture: { id: number };
  teams: { home: FixtureTeam; away: FixtureTeam };
  league: { id: number; name: string; season: number };
}

/** Logo de una competición por código football-data (PD, PL, ...). */
export async function getLeagueLogo(code: string): Promise<string | null> {
  const id = leagueIdFromCode(code);
  if (!id) return null;
  try {
    const data = await apiSportsFootball<LeagueRow[]>("leagues", { id });
    return data[0]?.league?.logo ?? null;
  } catch {
    return null;
  }
}

/** Mapa nombre-normalizado → logo de todos los equipos de una liga. */
export async function getTeamLogosByLeague(
  code: string,
  season: number,
): Promise<Record<string, string>> {
  const id = leagueIdFromCode(code);
  if (!id) return {};
  try {
    const data = await apiSportsFootball<TeamRow[]>("teams", {
      league: id,
      season,
    });
    const out: Record<string, string> = {};
    for (const d of data) {
      if (d.team?.name && d.team.logo) {
        out[d.team.name.toLowerCase().trim()] = d.team.logo;
      }
    }
    return out;
  } catch {
    return {};
  }
}

/** Busca logo por nombre dentro de un mapa de liga (match exacto o parcial). */
export function findTeamLogo(
  map: Record<string, string>,
  teamName: string,
): string | null {
  const k = teamName.toLowerCase().trim();
  if (map[k]) return map[k];
  for (const [name, logo] of Object.entries(map)) {
    if (name.includes(k) || k.includes(name)) return logo;
  }
  return null;
}

/**
 * Datos actualizados (nombre + logo) de un partido concreto desde API-Sports.
 * Se usa para corregir crests/nombres que football-data devuelve viejos.
 */
export async function getFixtureTeams(
  matchId: number,
): Promise<{ home: FixtureTeam; away: FixtureTeam } | null> {
  try {
    const data = await apiSportsFootball<FixtureRow[]>(
      "fixtures",
      { id: matchId },
      86400,
    );
    const f = data[0];
    if (!f?.teams?.home || !f?.teams?.away) return null;
    return { home: f.teams.home, away: f.teams.away };
  } catch {
    return null;
  }
}
