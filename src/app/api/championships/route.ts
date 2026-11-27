import { NextResponse } from "next/server";
import { desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { championshipEntries, pets, auditLogs } from "@/db/schema";
import { ensureDatabaseSeeded } from "@/db/seed";
import { getSession } from "@/modules/auth/session";
import { checkRateLimit } from "@/modules/security/rateLimit";
import { validateImageMagicBytes } from "@/modules/storage/objectStorage";

export async function GET() {
  await ensureDatabaseSeeded();
  const entries = await db
    .select()
    .from(championshipEntries)
    .orderBy(desc(championshipEntries.votesCount), desc(championshipEntries.createdAt))
    .limit(40);
  return NextResponse.json({ entries, season: "2026-Q4" });
}

const CreateEntrySchema = z.object({
  petId: z.string().min(1),
  category: z.enum(["photography", "obedience", "agility"]),
  titleAr: z.string().min(3).max(90),
  imageUrl: z.string().max(400000).optional()
});

export async function POST(req: Request) {
  await ensureDatabaseSeeded();
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "يجب تسجيل الدخول للمشاركة في بطولات Canineverse." }, { status: 401 });
  }

  const body = await req.json();
  const parsed = CreateEntrySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "تحقق من اختيار الكلب وفئة البطولة وعنوان المشاركة." }, { status: 400 });
  }

  const [pet] = await db.select().from(pets).where(eq(pets.id, parsed.data.petId)).limit(1);
  if (!pet) {
    return NextResponse.json({ error: "ملف الكلب غير موجود." }, { status: 404 });
  }
  if (pet.ownerId !== session.userId && session.role !== "admin") {
    return NextResponse.json({ error: "لا تملك صلاحية ترشيح هذا الملف." }, { status: 403 });
  }

  let finalImageUrl = pet.avatarUrl;
  if (parsed.data.imageUrl) {
    if (parsed.data.imageUrl.startsWith("data:image/")) {
      const check = validateImageMagicBytes(parsed.data.imageUrl);
      if (!check.valid) {
        return NextResponse.json({ error: check.error || "صورة غير صالحة." }, { status: 400 });
      }
      finalImageUrl = parsed.data.imageUrl;
    } else if (parsed.data.imageUrl.startsWith("https://")) {
      finalImageUrl = parsed.data.imageUrl;
    }
  }

  const id = `champ-${crypto.randomUUID()}`;
  const now = new Date().toISOString();

  await db.insert(championshipEntries).values({
    id,
    petId: pet.id,
    userId: session.userId,
    petName: pet.name,
    breedLabel: pet.breedLabel,
    season: "2026-Q4",
    category: parsed.data.category,
    titleAr: parsed.data.titleAr.trim(),
    imageUrl: finalImageUrl,
    votesCount: 1,
    createdAt: now
  });

  await db.insert(auditLogs).values({
    id: `aud-${crypto.randomUUID()}`,
    actorUserId: session.userId,
    actorRole: session.role,
    action: "CHAMPIONSHIP_ENTRY_SUBMITTED",
    targetType: "championship_entry",
    targetId: id,
    detailsJson: JSON.stringify({ petId: pet.id, category: parsed.data.category }),
    createdAt: now
  });

  return NextResponse.json({ id, ok: true }, { status: 201 });
}

const VoteSchema = z.object({
  entryId: z.string().min(1)
});

export async function PATCH(req: Request) {
  await ensureDatabaseSeeded();
  const ipKey = req.headers.get("x-forwarded-for") || "local-vote";
  const rate = checkRateLimit(`championship:vote:${ipKey}`, 30, 60_000);
  if (!rate.allowed) {
    return NextResponse.json({ error: "تم تجاوز الحد المؤقت للتصويت (30/دقيقة)." }, { status: 429 });
  }

  const body = await req.json();
  const parsed = VoteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "معرف المشاركة غير صالح." }, { status: 400 });
  }

  await db
    .update(championshipEntries)
    .set({ votesCount: sql`${championshipEntries.votesCount} + 1` })
    .where(eq(championshipEntries.id, parsed.data.entryId));

  const [updated] = await db
    .select()
    .from(championshipEntries)
    .where(eq(championshipEntries.id, parsed.data.entryId))
    .limit(1);

  if (!updated) {
    return NextResponse.json({ error: "المشاركة غير موجودة." }, { status: 404 });
  }

  return NextResponse.json({ ok: true, votesCount: updated.votesCount });
}
