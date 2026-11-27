import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { careExperiments } from "@/db/schema";
import { getSession } from "@/modules/auth/session";
import { verifyPetWriteAccess } from "@/modules/auth/petAccess";
import { addExperimentMeasurementAndAssess, startCareExperiment } from "@/modules/intelligence/experiments";
import { buildIndividualIntelligenceSnapshot } from "@/modules/intelligence/individualLearning";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const petId = new URL(req.url).searchParams.get("petId");
  if (!petId) return NextResponse.json({ error: "petId مطلوب" }, { status: 400 });

  const access = await verifyPetWriteAccess(petId, session, req.headers.get("x-vet-grant-token"));
  if (!access.authorized) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });

  const snap = await buildIndividualIntelligenceSnapshot(petId);
  return NextResponse.json({
    experiments: snap?.experiments || [],
    observations: snap?.observations || [],
    assessments: snap?.assessments || [],
    cohortPriors: snap?.cohortPriors || []
  });
}

const StartExperimentSchema = z.object({
  petId: z.string().min(1),
  category: z.enum(["food_change", "training_protocol", "behavior_desensitization", "environment_shift", "social_intro"]),
  titleAr: z.string().min(3).max(100),
  hypothesisAr: z.string().min(5).max(300),
  interventionAr: z.string().min(5).max(300),
  baselineMetricLabelAr: z.string().min(2).max(100),
  baselineScore1To10: z.number().int().min(1).max(10),
  confounders: z.array(z.string()).optional(),
  durationDays: z.number().int().min(3).max(90).optional(),
  linkedEvidenceNodeId: z.string().optional(),
  cohortPriorRef: z.string().optional()
});

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const body = await req.json();
  const parsed = StartExperimentSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "بيانات التجربة غير مكتملة." }, { status: 400 });

  const access = await verifyPetWriteAccess(parsed.data.petId, session);
  if (!access.authorized) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });

  const exp = await startCareExperiment({
    ...parsed.data,
    ownerUserId: session.userId,
    actorRole: session.role
  });

  return NextResponse.json({ ok: true, experiment: exp }, { status: 201 });
}

const ObserveSchema = z.object({
  experimentId: z.string().min(1),
  phase: z.enum(["baseline_pre", "mid_check", "post_outcome"]),
  metricLabelAr: z.string().min(2).max(100),
  scoreScale1To10: z.number().int().min(1).max(10),
  notesAr: z.string().min(2).max(300),
  extraConfounders: z.array(z.string()).optional(),
  finalizeAssessment: z.boolean().optional(),
  vetGrantToken: z.string().optional()
});

export async function PATCH(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const body = await req.json();
  const parsed = ObserveSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "بيانات القياس غير صالحة." }, { status: 400 });

  const [exp] = await db.select().from(careExperiments).where(eq(careExperiments.id, parsed.data.experimentId)).limit(1);
  if (!exp) return NextResponse.json({ error: "التجربة غير موجودة." }, { status: 404 });

  const access = await verifyPetWriteAccess(
    exp.petId,
    session,
    parsed.data.vetGrantToken || req.headers.get("x-vet-grant-token")
  );
  if (!access.authorized) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });

  const result = await addExperimentMeasurementAndAssess({
    ...parsed.data,
    actorUserId: session.userId,
    actorRole: session.role
  });

  return NextResponse.json(result);
}
