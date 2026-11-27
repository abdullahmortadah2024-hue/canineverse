import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { breeds } from "@/db/schema";
import { ensureDatabaseSeeded } from "@/db/seed";
import { INITIAL_BREEDS, rankBreedsForUser } from "@/modules/breeds/data";

export async function GET() {
  await ensureDatabaseSeeded();
  const rows = await db.select().from(breeds);
  const parsed = rows.map((r) => ({
    ...r,
    sources: JSON.parse(r.sourcesJson) as string[],
    ratings: JSON.parse(r.ratingsJson),
    compatible: JSON.parse(r.compatibleJson)
  }));
  return NextResponse.json({ breeds: parsed });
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
