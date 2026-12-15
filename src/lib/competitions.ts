// Seguro para cliente y servidor.
export interface Competicion {
  id: string;
  code: string;
  nombre: string;
  pais: string;
}

export const COMPETICIONES: Competicion[] = [
  { id: "2014", code: "PD", nombre: "La Liga", pais: "España" },
  { id: "2021", code: "PL", nombre: "Premier League", pais: "Inglaterra" },
  { id: "2019", code: "SA", nombre: "Serie A", pais: "Italia" },
  { id: "2002", code: "BL1", nombre: "Bundesliga", pais: "Alemania" },
  { id: "2015", code: "FL1", nombre: "Ligue 1", pais: "Francia" },
  { id: "2003", code: "DED", nombre: "Eredivisie", pais: "Países Bajos" },
  { id: "2017", code: "PPL", nombre: "Primeira Liga", pais: "Portugal" },
  { id: "2016", code: "ELC", nombre: "Championship", pais: "Inglaterra" },
  { id: "2013", code: "BSA", nombre: "Série A", pais: "Brasil" },
  { id: "2001", code: "CL", nombre: "Champions League", pais: "Europa" },
  { id: "2146", code: "EL", nombre: "Europa League", pais: "Europa" },
  { id: "2133", code: "ECL", nombre: "Conference League", pais: "Europa" },
  { id: "2018", code: "EC", nombre: "Eurocopa", pais: "Europa" },
  { id: "2152", code: "CLI", nombre: "Copa Libertadores", pais: "Sudamérica" },
  { id: "2000", code: "WC", nombre: "Copa del Mundo", pais: "Mundial" },
];

export function getCompeticion(id: string | null | undefined) {
  return COMPETICIONES.find((c) => c.id === id) ?? null;
}

export function emblemaUrl(code: string) {
  return `https://crests.football-data.org/${code}.png`;
}

/** Quita emojis/banderas de nombres guardados por el bot (ej. "🇪🇸 La Liga"). */
export function limpiarNombre(n: string | null | undefined) {
  if (!n) return "";
  return n
    .replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{FE0F}\u{E0000}-\u{E007F}]/gu, "")
    .trim();
}
