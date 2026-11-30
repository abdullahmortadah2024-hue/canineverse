import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import * as schema from "./schema";

const rawUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL || "";
const effectiveUrl = rawUrl.startsWith("postgres") ? rawUrl : "postgresql://postgres:postgres@127.0.0.1:5432/canineverse";

const globalForDb = globalThis as unknown as {
  __canineversePg?: ReturnType<typeof postgres>;
};

const needsSsl = effectiveUrl.includes("supabase.co") || effectiveUrl.includes("pooler.supabase.com") || effectiveUrl.includes("sslmode=require");

export const client =
  globalForDb.__canineversePg ??
  postgres(effectiveUrl, {
    prepare: false,
    max: 5,
    idle_timeout: 20,
    ...(needsSsl ? { ssl: "require" } : {})
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__canineversePg = client;
}

export const db = drizzle(client, { schema });

export function getDatabaseTargetInfo() {
  const configured = rawUrl.startsWith("postgres");
  return {
    mode: configured ? "supabase_postgresql_cloud" : "postgresql_unconfigured_env",
    pooledPreparedFalse: true
  };
}
