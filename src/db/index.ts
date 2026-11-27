import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

const dbUrl = process.env.DATABASE_URL || "file:./canineverse.db";
const authToken = process.env.DATABASE_AUTH_TOKEN || undefined;

const globalForDb = globalThis as unknown as {
  __canineverseClient?: ReturnType<typeof createClient>;
};

export const client =
  globalForDb.__canineverseClient ??
  createClient({
    url: dbUrl,
    ...(authToken ? { authToken } : {})
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__canineverseClient = client;
}

export const db = drizzle(client, { schema });

export function getDatabaseTargetInfo() {
  const isRemote = dbUrl.startsWith("libsql://") || dbUrl.startsWith("https://");
  return {
    mode: isRemote ? "remote_libsql_cloud" : "local_sqlite_file",
    hasAuthToken: Boolean(authToken)
  };
}
