import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { breeds } from "@/db/schema";
import { ensureDatabaseSeeded } from "@/db/seed";
import { INITIAL_BREEDS, rankBreedsForUser } from "@/modules/breeds/data";
import { getBreedAttribution } from "@/modules/breeds/attribution";

export async function GET() {
  await ensureDatabaseSeeded();
  const rows = await db.select().from(breeds);
  const seedById = new Map(INITIAL_BREEDS.map((b) => [b.id, b]));
  const parsed = rows.map((r) => {
    const seed = seedById.get(r.id);
    const sources = seed?.sources || (JSON.parse(r.sourcesJson) as string[]);
    const attr = getBreedAttribution(r.id, seed?.nameEn || r.nameEn, sources);
    return {
      ...r,
      apiSlug: seed?.apiSlug || r.apiSlug,
      recognitionStatus: seed?.recognitionStatus || r.recognitionStatus,
      imageUrl: seed?.imageUrl || r.imageUrl,
      lastReviewedAt: seed?.lastReviewedAt || r.lastReviewedAt,
      sources,
      ratings: JSON.parse(r.ratingsJson),
      compatible: JSON.parse(r.compatibleJson),
      ...attr
    };
  });
  return NextResponse.json(
    { breeds: parsed },
    {
      headers: {
        "Cache-Control": "public, max-age=60, stale-while-revalidate=300",
        "Netlify-CDN-Cache-Control": "public, durable, max-age=300, stale-while-revalidate=600"
      }
    }
  );
}

const WizardSchema = z.object({
  space: z.enum(["apartment", "house", "yard"]),
  climate: z.enum(["hot", "moderate", "cold"]),
  exerciseMinutes: z.number().min(10).max(240),
  firstTime: z.boolean(),
  kids: z.boolean(),
  lowShedding: z.boolean(),
  guardPriority: z.boolean()
});

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = WizardSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "معايير غير صالحة" }, { status: 400 });
  }
  const ranked = rankBreedsForUser(INITIAL_BREEDS, parsed.data);
  return NextResponse.json({ matches: ranked });
}
