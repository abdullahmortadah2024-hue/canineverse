import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "./schema";

const rawUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL || "";
const effectiveUrl = rawUrl.startsWith("postgres") ? rawUrl : "postgresql://postgres:postgres@127.0.0.1:5432/canineverse";

const globalForDb = globalThis as unknown as {
  __canineversePgPool?: Pool;
};

const needsSsl =
  effectiveUrl.includes("supabase.co") ||
  effectiveUrl.includes("pooler.supabase.com") ||
  effectiveUrl.includes("sslmode=require");

const normalizedConnectionString = effectiveUrl.replace(/([?&])sslmode=require(&|$)/, "$1").replace(/[?&]$/, "");

export const client =
  globalForDb.__canineversePgPool ??
  new Pool({
    connectionString: normalizedConnectionString,
    max: 5,
    idleTimeoutMillis: 20000,
    connectionTimeoutMillis: 10000,
    ...(needsSsl ? { ssl: { rejectUnauthorized: false } } : {})
  });

if (!globalForDb.__canineversePgPool) {
  client.on("error", (err) => {
    console.error("PostgreSQL pool idle client error:", err.message);
  });
  globalForDb.__canineversePgPool = client;
}

export const db = drizzle(client, { schema });

export function getDatabaseTargetInfo() {
  const configured = rawUrl.startsWith("postgres");
  return {
    mode: configured ? "supabase_postgresql_cloud" : "postgresql_unconfigured_env",
    pooledPreparedFalse: true
  };
}
