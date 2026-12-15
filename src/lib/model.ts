// Modelo Dixon-Coles (port del bot). Calculo exacto sobre la matriz de goles,
// sin muestreo: resultados deterministas y mas rapidos que el Montecarlo.

export const RHO_DC = -0.13;

export interface TeamStats {
  partidos: number;
  goles_favor: number;
  goles_contra: number;
  factor_forma: number;
  puntos_ponderados?: number;
  posicion?: number;
  puntos?: number;
  factor_posicion?: number;
  gf_local?: number;
  gc_local?: number;
  gf_visit?: number;
  gc_visit?: number;
}

export interface H2H {
  partidos: number;
  wins_a: number;
  wins_b: number;
  draws: number;
  win_rate_a: number;
  win_rate_b: number;
  draw_rate: number;
}

export interface Probs {
  "1": number;
  X: number;
  "2": number;
  over_05: number;
  under_05: number;
  over_15: number;
  under_15: number;
  over_25: number;
  under_25: number;
  over_35: number;
  under_35: number;
  ambos_marcan: number;
  win_nil_local: number;
  win_nil_visitante: number;
  dnb_local: number;
  dnb_visitante: number;
  ah_l_menos1: number;
  ah_v_menos1: number;
  xg_local: number;
  xg_visitante: number;
  xg_total: number;
  goles_total_medio: number;
}

function pmf(k: number, lam: number) {
  if (lam <= 0) return k === 0 ? 1 : 0;
  let f = 1;
  for (let i = 2; i <= k; i++) f *= i;
  return (Math.exp(-lam) * Math.pow(lam, k)) / f;
}

function dcMatrix(ll: number, lv: number, rho = RHO_DC, maxg = 10) {
  const P: number[][] = [];
  const pl = Array.from({ length: maxg + 1 }, (_, i) => pmf(i, ll));
  const pv = Array.from({ length: maxg + 1 }, (_, i) => pmf(i, lv));
  for (let i = 0; i <= maxg; i++) {
    P.push([]);
    for (let j = 0; j <= maxg; j++) P[i].push(pl[i] * pv[j]);
  }
  P[0][0] *= 1 - ll * lv * rho;
  P[0][1] *= 1 + ll * rho;
  P[1][0] *= 1 + lv * rho;
  P[1][1] *= 1 - rho;
  let s = 0;
  for (const r of P) {
    for (let j = 0; j < r.length; j++) {
      if (r[j] < 0) r[j] = 0;
      s += r[j];
    }
  }
  return P.map((r) => r.map((v) => v / s));
}

export function simular(
  sl: TeamStats,
  sv: TeamStats,
  h2h: H2H | null,
  factorLocalia = 0.45,
): Probs {
  let xgL = sl.goles_favor * 0.58 + sv.goles_contra * 0.42 + 0.1;
  let xgV = sv.goles_favor * 0.58 + sl.goles_contra * 0.42 + 0.1;
  const ffL = sl.factor_forma ?? 0.5;
  const ffV = sv.factor_forma ?? 0.5;
  xgL *= 0.75 + ffL * 0.5;
  xgV *= 0.75 + ffV * 0.5;
  if (sl.factor_posicion !== undefined) xgL *= 0.88 + sl.factor_posicion * 0.24;
  if (sv.factor_posicion !== undefined) xgV *= 0.88 + sv.factor_posicion * 0.24;
  if (sl.gf_local !== undefined && sv.gf_visit !== undefined) {
    xgL = (xgL + sl.gf_local * 0.5) / 1.5;
    xgV = (xgV + sv.gf_visit * 0.5) / 1.5;
  }
  if (h2h) {
    xgL *= 0.88 + (h2h.win_rate_a ?? 0.33) * 0.3;
    xgV *= 0.88 + (h2h.win_rate_b ?? 0.33) * 0.3;
  }
  xgL *= 1 + factorLocalia * 0.1;
  xgL = Math.max(0.25, Math.min(4, xgL));
  xgV = Math.max(0.25, Math.min(4, xgV));

  const P = dcMatrix(xgL, xgV);
  let pL = 0, pX = 0, pV = 0;
  let o05 = 0, o15 = 0, o25 = 0, o35 = 0;
  let btts = 0, wnL = 0, wnV = 0, ahL = 0, ahV = 0;
  let eg = 0;
  for (let i = 0; i < P.length; i++) {
    for (let j = 0; j < P[i].length; j++) {
      const p = P[i][j];
      const t = i + j;
      if (i > j) pL += p;
      else if (i === j) pX += p;
      else pV += p;
      if (t > 0.5) o05 += p;
      if (t > 1.5) o15 += p;
      if (t > 2.5) o25 += p;
      if (t > 3.5) o35 += p;
      if (i > 0 && j > 0) btts += p;
      if (i > 0 && j === 0) wnL += p;
      if (j > 0 && i === 0) wnV += p;
      if (i - j >= 2) ahL += p;
      if (j - i >= 2) ahV += p;
      eg += p * t;
    }
  }
  const noDraw = Math.max(1 - pX, 0.001);
  const c = (x: number) => x * 100;
  return {
    "1": c(pL), X: c(pX), "2": c(pV),
    over_05: c(o05), under_05: c(1 - o05),
    over_15: c(o15), under_15: c(1 - o15),
    over_25: c(o25), under_25: c(1 - o25),
    over_35: c(o35), under_35: c(1 - o35),
    ambos_marcan: c(btts),
    win_nil_local: c(wnL), win_nil_visitante: c(wnV),
    dnb_local: c(pL / noDraw), dnb_visitante: c(pV / noDraw),
    ah_l_menos1: c(ahL), ah_v_menos1: c(ahV),
    xg_local: xgL, xg_visitante: xgV, xg_total: xgL + xgV,
    goles_total_medio: eg,
  };
}
