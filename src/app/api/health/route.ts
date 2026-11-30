import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db, getDatabaseTargetInfo } from "@/db";
import { getStorageTargetInfo } from "@/modules/storage/objectStorage";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await db.execute(sql`SELECT 1`);
    return NextResponse.json({
      ok: true,
      service: "canineverse",
      database: getDatabaseTargetInfo(),
      storage: getStorageTargetInfo(),
      billingMode: process.env.STRIPE_SECRET_KEY ? "stripe_configured" : "free_sandbox_ledger",
      aiVisionConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 10),
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Health check failed" },
      { status: 500 }
    );
  }
}
