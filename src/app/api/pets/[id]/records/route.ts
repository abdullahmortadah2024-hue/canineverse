import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { pets, weightLogs, medicalRecords, communityPosts, auditLogs } from "@/db/schema";
import { getSession, createVetShareToken } from "@/modules/auth/session";
import { verifyPetWriteAccess } from "@/modules/auth/petAccess";
import { recordEvidenceNode } from "@/modules/intelligence/evidenceGraph";

const RecordActionSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("weight"),
    weightKg: z.number().min(0.5).max(110),
    note: z.string().max(120).optional(),
    vetGrantToken: z.string().optional()
  }),
  z.object({
    type: z.literal("medical"),
    recordType: z.enum(["vaccine", "visit", "medication", "allergy"]),
    title: z.string().min(3).max(140),
    notes: z.string().max(400).optional(),
    vetGrantToken: z.string().optional()
  }),
  z.object({
    type: z.literal("toggle_lost"),
    isLost: z.boolean(),
    lostLastSeen: z.string().max(160).optional()
  }),
  z.object({
    type: z.literal("vet_share_link"),
    allowValidation: z.boolean().optional()
  }),
  z.object({
    type: z.literal("walk"),
    minutes: z.number().int().min(0).max(240)
  }),
  z.object({
    type: z.literal("personality"),
    personalityTag: z.string().min(2).max(60)
  })
]);

export async function POST(req: Request, context: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const { id } = await context.params;
  const body = await req.json();
  const parsed = RecordActionSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "بيانات غير صالحة." }, { status: 400 });

  const headerGrant = req.headers.get("x-vet-grant-token");
  const bodyGrant = "vetGrantToken" in parsed.data ? parsed.data.vetGrantToken : undefined;
  const access = await verifyPetWriteAccess(id, session, bodyGrant || headerGrant);

  if (!access.authorized || !access.pet) {
    return NextResponse.json({ error: "ملف الكلب غير موجود أو غير مصرح به." }, { status: 403 });
  }
  const pet = access.pet;
  const now = new Date().toISOString();

  // Only owner or admin can trigger lost alerts, vet grants, walk, or personality edits
  if (
    access.accessVia === "vet_grant" &&
    !["weight", "medical"].includes(parsed.data.type)
  ) {
    return NextResponse.json({ error: "صلاحية الطبيب مقتصرة على السجل الطبي والوزن." }, { status: 403 });
  }

  if (parsed.data.type === "weight") {
    const wlId = `wl-${crypto.randomUUID()}`;
    await db.insert(weightLogs).values({
      id: wlId,
      petId: pet.id,
      weightKg: parsed.data.weightKg,
      recordedAt: now.split("T")[0],
      note: parsed.data.note || "قياس دوري"
    });
    await db.update(pets).set({ weightKg: parsed.data.weightKg }).where(eq(pets.id, pet.id));

    await recordEvidenceNode({
      petId: pet.id,
      domain: "health",
      sourceType: access.accessVia === "vet_grant" || session.role === "verified_vet" ? "verified_vet" : "measured_metric",
      sourceRefId: wlId,
      summaryAr: `قياس وزن مسجل: ${parsed.data.weightKg} كجم (${parsed.data.note || "قياس دوري"})`,
      context: { weightKg: parsed.data.weightKg },
      createdByUserId: session.userId,
      actorRole: session.role
    });

    return NextResponse.json({ ok: true });
  }

  if (parsed.data.type === "medical") {
    const mrId = `mr-${crypto.randomUUID()}`;
    const isVet = session.role === "verified_vet";
    await db.insert(medicalRecords).values({
      id: mrId,
      petId: pet.id,
      recordType: parsed.data.recordType,
      title: parsed.data.title.trim(),
      notes: parsed.data.notes?.trim() || null,
      vetSignedBy: isVet ? session.name : "توثيق المالك",
      recordedAt: now.split("T")[0]
    });

    await recordEvidenceNode({
      petId: pet.id,
      domain: "health",
      sourceType: isVet ? "verified_vet" : "owner",
      sourceRefId: mrId,
      summaryAr: `توثيق ${parsed.data.recordType}: ${parsed.data.title.trim()}`,
      context: { recordType: parsed.data.recordType, accessVia: access.accessVia },
      consentScope: isVet ? "vet_shared" : "private_care",
      createdByUserId: session.userId,
      actorRole: session.role
    });

    return NextResponse.json({ ok: true, id: mrId });
  }

  if (parsed.data.type === "toggle_lost") {
    await db
      .update(pets)
      .set({ isLost: parsed.data.isLost, lostLastSeen: parsed.data.lostLastSeen || null })
      .where(eq(pets.id, pet.id));

    if (parsed.data.isLost) {
      await db.insert(communityPosts).values({
        id: `post-${crypto.randomUUID()}`,
        userId: session.userId,
        authorName: session.name,
        petName: pet.name,
        postType: "lost_alert",
        title: `بلاغ كلب مفقود: ${pet.name} (${pet.breedLabel})`,
        content: `آخر موقع شوهد فيه: ${parsed.data.lostLastSeen || "غير محدد"}. يمكن مسح بطاقة QR للتبليغ الفوري دون كشف البيانات الحساسة.`,
        cityAr: parsed.data.lostLastSeen || "تنبيه جغرافي",
        likesCount: 0,
        createdAt: now
      });
    }

    await db.insert(auditLogs).values({
      id: `aud-${crypto.randomUUID()}`,
      actorUserId: session.userId,
      actorRole: session.role,
      action: parsed.data.isLost ? "PET_MARKED_LOST" : "PET_FOUND_CLEARED",
      targetType: "pet",
      targetId: pet.id,
      detailsJson: JSON.stringify({ lastSeen: parsed.data.lostLastSeen || null }),
      createdAt: now
    });
    return NextResponse.json({ ok: true });
  }

  if (parsed.data.type === "walk") {
    await db.update(pets).set({ walkMinutesToday: parsed.data.minutes }).where(eq(pets.id, pet.id));
    return NextResponse.json({ ok: true });
  }

  if (parsed.data.type === "personality") {
    await db.update(pets).set({ personalityTag: parsed.data.personalityTag.trim() }).where(eq(pets.id, pet.id));
    return NextResponse.json({ ok: true });
  }

  if (parsed.data.type === "vet_share_link") {
    const scope = parsed.data.allowValidation ? "vet_validate" : "vet_read_only";
    const token = await createVetShareToken(pet.id, scope);
    await db.insert(auditLogs).values({
      id: `aud-${crypto.randomUUID()}`,
      actorUserId: session.userId,
      actorRole: session.role,
      action: "VET_SHARE_TOKEN_ISSUED",
      targetType: "pet",
      targetId: pet.id,
      detailsJson: JSON.stringify({ scope }),
      createdAt: now
    });
    return NextResponse.json({ shareToken: token, scope, expiresInHours: 48 });
  }

  return NextResponse.json({ ok: true });
}
