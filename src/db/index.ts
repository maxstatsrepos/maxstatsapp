import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required");
}

const isProd = process.env.NODE_ENV === "production";

// En serverless (Vercel, etc.) cada lambda crea su propio pool.
// Ajusta max según tu proveedor de Postgres.
const pool =
  (globalThis as typeof globalThis & { __arenaNextJsPostgresqlPool?: Pool })
    .__arenaNextJsPostgresqlPool ??
  new Pool({
    connectionString: databaseUrl,
    max: Number(process.env.PG_POOL_MAX ?? 10),
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
    statement_timeout: 15_000,
    // SSL: si la URL trae sslmode=require, pg lo respeta; si no, lo forzamos en prod
    ssl:
      isProd && !/[?&]sslmode=/.test(databaseUrl)
        ? { rejectUnauthorized: false }
        : undefined,
  });

if (!isProd) {
  (globalThis as typeof globalThis & { __arenaNextJsPostgresqlPool?: Pool })
    .__arenaNextJsPostgresqlPool = pool;
}

export const db = drizzle(pool);
export { pool };
