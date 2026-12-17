import { cacheGet, cacheSet } from "./football";

const FOOTBALL_HOST = "https://v3.football.api-sports.io";

interface ApiSportsResponse<T> {
  errors?: Record<string, string> | string[];
  response: T;
}

export async function apiSportsFootball<T>(
  endpoint: string,
  params: Record<string, string | number> = {},
  ttl = 7 * 86400,
): Promise<T> {
  const key = process.env.API_SPORTS_KEY;
  if (!key) throw new Error("Falta API_SPORTS_KEY en el servidor");

  const qs = Object.entries(params)
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([k, v]) => `${k}=${v}`)
    .join("&");
  const cacheKey = `apisports:football:${endpoint}?${qs}`;

  const cached = await cacheGet<ApiSportsResponse<T>>(cacheKey, ttl);
  if (cached) return cached.response;

  const r = await fetch(`${FOOTBALL_HOST}/${endpoint}${qs ? `?${qs}` : ""}`, {
    headers: { "x-apisports-key": key },
    signal: AbortSignal.timeout(20000),
    cache: "no-store",
  });

  if (!r.ok) throw new Error(`API-Sports football (${r.status})`);

  const data = (await r.json()) as ApiSportsResponse<T>;
  if (data.errors && !Array.isArray(data.errors)) {
    const msgs = Object.values(data.errors).filter(Boolean);
    if (msgs.length) throw new Error(msgs.join(", "));
  }
  if (Array.isArray(data.errors) && data.errors.length) {
    throw new Error(data.errors.join(", "));
  }

  await cacheSet(cacheKey, data);
  return data.response;
}
