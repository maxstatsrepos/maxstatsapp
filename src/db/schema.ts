import {
  bigint,
  doublePrecision,
  integer,
  pgTable,
  real,
  serial,
  text,
} from "drizzle-orm/pg-core";

// ---------------------------------------------------------------------------
// Estas tablas son IDÉNTICAS a las que creaba el bot de Telegram (Railway).
// Si DATABASE_URL apunta a la misma base de datos, la app ve todo el historial.
// ---------------------------------------------------------------------------

export const cache = pgTable("cache", {
  key: text("key").primaryKey(),
  data: text("data"),
  ts: doublePrecision("ts"),
});

export const usuarios = pgTable("usuarios_aceptaron_terminos", {
  userId: bigint("user_id", { mode: "number" }).primaryKey(),
  username: text("username"),
  aceptadoEn: text("aceptado_en"),
});

export const predicciones = pgTable("predicciones", {
  id: serial("id").primaryKey(),
  userId: bigint("user_id", { mode: "number" }).notNull(),
  username: text("username"),
  matchId: integer("match_id"),
  liga: text("liga"),
  ligaNombre: text("liga_nombre"),
  local: text("local"),
  visitante: text("visitante"),
  fecha: text("fecha"),
  probLocal: real("prob_local"),
  probEmpate: real("prob_empate"),
  probVisitante: real("prob_visitante"),
  probOver15: real("prob_over15"),
  probOver25: real("prob_over25"),
  probOver35: real("prob_over35"),
  probAmbos: real("prob_ambos"),
  xgLocal: real("xg_local"),
  xgVisitante: real("xg_visitante"),
  golesTotal: real("goles_total"),
  mercado: text("mercado"),
  seleccion: text("seleccion"),
  cuota: real("cuota"),
  probSeleccion: real("prob_seleccion"),
  estado: text("estado").default("pendiente"),
  resultadoReal: text("resultado_real"),
  verificadoEn: text("verificado_en"),
  notificado: integer("notificado").default(0),
  creadaEn: text("creada_en"),
  marcadaPor: bigint("marcada_por", { mode: "number" }),
  marcadaEn: text("marcada_en"),
});
