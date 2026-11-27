import { NextResponse } from "next/server";
import { db } from "@/db";
import { products } from "@/db/schema";
import { ensureDatabaseSeeded } from "@/db/seed";
import { generateEthicalRecommendations } from "@/modules/recommendations/engine";

export async function POST(req: Request) {
  await ensureDatabaseSeeded();
  const body = (await req.json().catch(() => ({}))) as {
    sizeCategory?: "small" | "medium" | "large";
    climate?: "hot" | "moderate" | "cold";
    activityLevel?: "low" | "moderate" | "high";
  };

  const catalog = await db.select().from(products);
  const result = generateEthicalRecommendations(
    {
      sizeCategory: body.sizeCategory || "medium",
      climate: body.climate || "hot",
      activityLevel: body.activityLevel || "moderate"
    },
    catalog
  );

  return NextResponse.json(result);
}
