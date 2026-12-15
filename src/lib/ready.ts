import { pool } from "@/db";

// Igual que init_db() del bot: crea las tablas solo si no existen.
// Así la app funciona tanto con la base de Railway (datos previos) como con una vacía.
const g = globalThis as typeof globalThis & { __msReady?: Promise<void> };

export function ready(): Promise<void> {
  if (!g.__msReady) {
    g.__msReady = pool
      .query(
        `
      CREATE TABLE IF NOT EXISTS cache (key TEXT PRIMARY KEY, data TEXT, ts DOUBLE PRECISION);
      CREATE TABLE IF NOT EXISTS usuarios_aceptaron_terminos (
        user_id BIGINT PRIMARY KEY, username TEXT, aceptado_en TEXT);
      CREATE TABLE IF NOT EXISTS predicciones (
        id SERIAL PRIMARY KEY, user_id BIGINT NOT NULL, username TEXT,
        match_id INTEGER, liga TEXT, liga_nombre TEXT, local TEXT, visitante TEXT, fecha TEXT,
        prob_local REAL, prob_empate REAL, prob_visitante REAL,
        prob_over15 REAL, prob_over25 REAL, prob_over35 REAL, prob_ambos REAL,
        xg_local REAL, xg_visitante REAL, goles_total REAL,
        mercado TEXT, seleccion TEXT, cuota REAL, prob_seleccion REAL,
        estado TEXT DEFAULT 'pendiente', resultado_real TEXT, verificado_en TEXT,
        notificado INTEGER DEFAULT 0, creada_en TEXT,
        marcada_por BIGINT, marcada_en TEXT);
      `,
      )
      .then(() => undefined)
      .catch((e) => {
        g.__msReady = undefined;
        throw e;
      });
  }
  return g.__msReady;
}
