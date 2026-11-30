import { NextResponse } from "next/server";
import { eq, desc } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { pets, weightLogs, medicalRecords, trainingProgress, auditLogs } from "@/db/schema";
import { ensureDatabaseSeeded } from "@/db/seed";
import { getSession } from "@/modules/auth/session";
import { validateImageMagicBytes } from "@/modules/storage/objectStorage";

const CreatePetSchema = z.object({
  name: z.string().min(2).max(50),
  breedLabel: z.string().min(2).max(80),
  breedId: z.string().optional(),
  dob: z.string().refine((v) => !Number.isNaN(Date.parse(v)) && new Date(v) <= new Date(), "تاريخ ميلاد غير صالح"),
  weightKg: z.number().min(0.5).max(110),
  microchip: z.string().max(40).optional(),
  vetPhone: z.string().max(30).optional(),
  personalityTag: z.string().max(60).optional(),
  avatarUrl: z.string().max(300000).optional()
});

export async function GET() {
  await ensureDatabaseSeeded();
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ authenticated: false, pets: [] });
  }

  const petRows = await db.select().from(pets).where(eq(pets.ownerId, session.userId)).orderBy(desc(pets.createdAt));

  const enriched = await Promise.all(
    petRows.map(async (p) => {
      const weights = await db.select().from(weightLogs).where(eq(weightLogs.petId, p.id));
      const records = await db.select().from(medicalRecords).where(eq(medicalRecords.petId, p.id));
      const trainings = await db.select().from(trainingProgress).where(eq(trainingProgress.petId, p.id));
      return {
        ...p,
        weights,
        records,
        trainingCompletedCount: trainings.filter((t) => t.completed).length
      };
    })
  );

  return NextResponse.json({ authenticated: true, pets: enriched }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(req: Request) {
  await ensureDatabaseSeeded();
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "يجب تسجيل الدخول لإضافة ملف كلب حقيقي." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = CreatePetSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "تحقق من صحة الاسم والسلالة وتاريخ الميلاد والوزن (0.5 - 110 كجم)." }, { status: 400 });
    }

    const id = `pet-${crypto.randomUUID()}`;
    const qrPublicToken = `qr-${crypto.randomUUID().slice(0, 10)}`;
    const now = new Date().toISOString();

    let avatarUrl = "https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=600&q=80";
    if (parsed.data.avatarUrl) {
      if (parsed.data.avatarUrl.startsWith("data:image/")) {
        const validation = validateImageMagicBytes(parsed.data.avatarUrl);
        if (!validation.valid) {
          return NextResponse.json({ error: validation.error || "ملف الصورة غير صالح." }, { status: 400 });
        }
        avatarUrl = parsed.data.avatarUrl;
      } else if (parsed.data.avatarUrl.startsWith("https://")) {
        avatarUrl = parsed.data.avatarUrl;
      }
    }

    await db.insert(pets).values({
      id,
      ownerId: session.userId,
      breedId: parsed.data.breedId || null,
      name: parsed.data.name.trim(),
      breedLabel: parsed.data.breedLabel.trim(),
      dob: parsed.data.dob,
      weightKg: parsed.data.weightKg,
      microchip: parsed.data.microchip?.trim() || "غير مسجل",
      vetPhone: parsed.data.vetPhone?.trim() || "غير مسجل",
      avatarUrl,
      personalityTag: parsed.data.personalityTag?.trim() || "المستكشف الودود",
      qrPublicToken,
      isLost: false,
      lostLastSeen: null,
      walkMinutesToday: 0,
      createdAt: now
    });

    await db.insert(weightLogs).values({
      id: `wl-${crypto.randomUUID()}`,
      petId: id,
      weightKg: parsed.data.weightKg,
      recordedAt: now.split("T")[0],
      note: "القياس الأولي"
    });

    await db.insert(auditLogs).values({
      id: `aud-${crypto.randomUUID()}`,
      actorUserId: session.userId,
      actorRole: session.role,
      action: "PET_CREATED",
      targetType: "pet",
      targetId: id,
      detailsJson: JSON.stringify({ name: parsed.data.name.trim() }),
      createdAt: now
    });

    return NextResponse.json({ id, qrPublicToken }, { status: 201 });
  } catch (err) {
    console.error("Create pet error:", err);
    return NextResponse.json({ error: "فشل إنشاء ملف الكلب." }, { status: 500 });
  }
}
