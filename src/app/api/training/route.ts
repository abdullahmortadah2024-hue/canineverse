import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { pets, trainingProgress } from "@/db/schema";
import { getSession } from "@/modules/auth/session";
import { recordEvidenceNode } from "@/modules/intelligence/evidenceGraph";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ completedSteps: [] });

  const url = new URL(req.url);
  const petId = url.searchParams.get("petId");
  if (!petId) return NextResponse.json({ completedSteps: [] });

  const ownPet = await db
    .select()
    .from(pets)
    .where(and(eq(pets.id, petId), eq(pets.ownerId, session.userId)))
    .limit(1);
  if (!ownPet[0]) return NextResponse.json({ completedSteps: [] });

  const rows = await db.select().from(trainingProgress).where(eq(trainingProgress.petId, petId));
  return NextResponse.json({
    completedSteps: rows.filter((r) => r.completed).map((r) => r.stepId)
  });
}

const ToggleStepSchema = z.object({
  petId: z.string().min(1),
  stepId: z.string().min(1),
  completed: z.boolean()
});

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const body = await req.json();
  const parsed = ToggleStepSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "بيانات غير صالحة" }, { status: 400 });

  const ownPet = await db
    .select()
    .from(pets)
    .where(and(eq(pets.id, parsed.data.petId), eq(pets.ownerId, session.userId)))
    .limit(1);
  if (!ownPet[0]) return NextResponse.json({ error: "غير مصرح" }, { status: 403 });

  const existing = await db
    .select()
    .from(trainingProgress)
    .where(and(eq(trainingProgress.petId, parsed.data.petId), eq(trainingProgress.stepId, parsed.data.stepId)))
    .limit(1);

  const now = new Date().toISOString();
  if (existing[0]) {
    await db
      .update(trainingProgress)
      .set({ completed: parsed.data.completed, updatedAt: now })
      .where(eq(trainingProgress.id, existing[0].id));
  } else {
    const tpId = `tp-${crypto.randomUUID()}`;
    await db.insert(trainingProgress).values({
      id: tpId,
      petId: parsed.data.petId,
      stepId: parsed.data.stepId,
      completed: parsed.data.completed,
      updatedAt: now
    });
  }

  if (parsed.data.completed) {
    await recordEvidenceNode({
      petId: parsed.data.petId,
      domain: "training",
      sourceType: "owner",
      sourceRefId: parsed.data.stepId,
      summaryAr: `إنجاز خطوة تدريب من المنهج (${parsed.data.stepId})`,
      createdByUserId: session.userId,
      actorRole: session.role
    });
  }

  return NextResponse.json({ ok: true });
}
