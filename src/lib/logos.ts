import { apiSportsFootball } from "./apisports";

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

export async function getFixtureLogos(
  matchId: number,
): Promise<{ home: string | null; away: string | null } | null> {
  try {
    const data = await apiSportsFootball<FixtureRow[]>(
      "fixtures",
      { id: matchId },
      86400,
    );
    const f = data[0];
    if (!f?.teams?.home || !f?.teams?.away) return null;
    return {
      home: f.teams.home.logo ?? null,
      away: f.teams.away.logo ?? null,
    };
  } catch {
    return null;
  }
}
