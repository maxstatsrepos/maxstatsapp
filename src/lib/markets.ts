import type { Probs } from "./model";

export const MARGEN_CASA = 0.07;
export const CUOTA_MIN = 1.01;
export const CUOTA_MAX = 100.0;

export interface Opcion {
  key: string;
  label: string;
  fn: (m: Probs) => number;
}
export interface Mercado {
  titulo: string;
  corto: string;
  opciones: Opcion[];
}

// Mismas claves que usaba el bot (mercado / seleccion) para que el historial coincida.
export const MERCADOS: Record<string, Mercado> = {
  "1X2": {
    titulo: "Resultado final (1X2)", corto: "1X2",
    opciones: [
      { key: "LOCAL", label: "Local", fn: (m) => m["1"] },
      { key: "EMPATE", label: "Empate", fn: (m) => m.X },
      { key: "VISITANTE", label: "Visitante", fn: (m) => m["2"] },
    ],
  },
  DOBLE: {
    titulo: "Doble oportunidad", corto: "Doble",
    opciones: [
      { key: "1X", label: "1X", fn: (m) => m["1"] + m.X },
      { key: "12", label: "12", fn: (m) => m["1"] + m["2"] },
      { key: "X2", label: "X2", fn: (m) => m.X + m["2"] },
    ],
  },
  BTTS: {
    titulo: "Ambos equipos marcan", corto: "BTTS",
    opciones: [
      { key: "SI", label: "Sí", fn: (m) => m.ambos_marcan },
      { key: "NO", label: "No", fn: (m) => 100 - m.ambos_marcan },
    ],
  },
  GOLES_05: {
    titulo: "Goles Over/Under 0.5", corto: "O/U 0.5",
    opciones: [
      { key: "OVER", label: "Over 0.5", fn: (m) => m.over_05 },
      { key: "UNDER", label: "Under 0.5", fn: (m) => m.under_05 },
    ],
  },
  GOLES_15: {
    titulo: "Goles Over/Under 1.5", corto: "O/U 1.5",
    opciones: [
      { key: "OVER", label: "Over 1.5", fn: (m) => m.over_15 },
      { key: "UNDER", label: "Under 1.5", fn: (m) => m.under_15 },
    ],
  },
  GOLES_25: {
    titulo: "Goles Over/Under 2.5", corto: "O/U 2.5",
    opciones: [
      { key: "OVER", label: "Over 2.5", fn: (m) => m.over_25 },
      { key: "UNDER", label: "Under 2.5", fn: (m) => m.under_25 },
    ],
  },
  GOLES_35: {
    titulo: "Goles Over/Under 3.5", corto: "O/U 3.5",
    opciones: [
      { key: "OVER", label: "Over 3.5", fn: (m) => m.over_35 },
      { key: "UNDER", label: "Under 3.5", fn: (m) => m.under_35 },
    ],
  },
  WIN_NIL: {
    titulo: "Ganador a cero", corto: "Win Nil",
    opciones: [
      { key: "LOCAL", label: "Local a cero", fn: (m) => m.win_nil_local },
      { key: "VISITANTE", label: "Visitante a cero", fn: (m) => m.win_nil_visitante },
    ],
  },
  DNB: {
    titulo: "Draw No Bet", corto: "DNB",
    opciones: [
      { key: "LOCAL", label: "Local", fn: (m) => m.dnb_local },
      { key: "VISITANTE", label: "Visitante", fn: (m) => m.dnb_visitante },
    ],
  },
  AH_L_M1: {
    titulo: "Hándicap Local -1", corto: "AH L-1",
    opciones: [
      { key: "SI", label: "Local gana por 2+", fn: (m) => m.ah_l_menos1 },
      { key: "NO", label: "No", fn: (m) => 100 - m.ah_l_menos1 },
    ],
  },
  AH_V_M1: {
    titulo: "Hándicap Visitante -1", corto: "AH V-1",
    opciones: [
      { key: "SI", label: "Visitante gana por 2+", fn: (m) => m.ah_v_menos1 },
      { key: "NO", label: "No", fn: (m) => 100 - m.ah_v_menos1 },
    ],
  },
};

export function probACuota(p: number | null | undefined) {
  if (p == null || p <= 0) return CUOTA_MAX;
  if (p >= 99) p = 99;
  const c = (100 / p) * (1 - MARGEN_CASA);
  return Math.round(Math.max(CUOTA_MIN, Math.min(CUOTA_MAX, c)) * 100) / 100;
}

export function probDeSeleccion(mkey: string, skey: string, m: Probs) {
  const cfg = MERCADOS[mkey];
  const o = cfg?.opciones.find((x) => x.key === skey);
  if (!o) return 0;
  const v = Number(o.fn(m));
  return Number.isFinite(v) ? v : 0;
}

export function etiquetaSeleccion(mkey: string, skey: string) {
  return MERCADOS[mkey]?.opciones.find((x) => x.key === skey)?.label ?? skey;
}

export function verificarSeleccion(
  mercado: string,
  sel: string,
  h: number,
  a: number,
): boolean | null {
  const t = h + a;
  switch (mercado) {
    case "1X2":
      return sel === "LOCAL" ? h > a : sel === "EMPATE" ? h === a : h < a;
    case "DOBLE":
      return sel === "1X" ? h >= a : sel === "12" ? h !== a : h <= a;
    case "BTTS": {
      const both = h > 0 && a > 0;
      return sel === "SI" ? both : !both;
    }
    case "GOLES_05": return sel === "OVER" ? t > 0.5 : t < 0.5;
    case "GOLES_15": return sel === "OVER" ? t > 1.5 : t < 1.5;
    case "GOLES_25": return sel === "OVER" ? t > 2.5 : t < 2.5;
    case "GOLES_35": return sel === "OVER" ? t > 3.5 : t < 3.5;
    case "WIN_NIL":
      return sel === "LOCAL" ? h > 0 && a === 0 : a > 0 && h === 0;
    case "DNB": return sel === "LOCAL" ? h > a : a > h;
    case "AH_L_M1": return sel === "SI" ? h - a >= 2 : !(h - a >= 2);
    case "AH_V_M1": return sel === "SI" ? a - h >= 2 : !(a - h >= 2);
    default: return null;
  }
}
