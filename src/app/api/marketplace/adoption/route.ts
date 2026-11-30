import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { adoptableDogs, adoptionApplications } from "@/db/schema";
import { ensureDatabaseSeeded } from "@/db/seed";
import { getSession } from "@/modules/auth/session";
import { checkRateLimit } from "@/modules/security/rateLimit";

const ApplySchema = z.object({
  dogId: z.string().min(1),
  applicantName: z.string().min(2).max(80),
  applicantPhone: z.string().min(6).max(25),
  housingType: z.string().min(2).max(50),
  notes: z.string().min(5).max(600)
});

export async function GET() {
  await ensureDatabaseSeeded();
  const dogs = await db.select().from(adoptableDogs);
  return NextResponse.json({ dogs });
}

export async function POST(req: Request) {
  const ipKey = req.headers.get("x-forwarded-for") || "local-adopt";
  const rate = checkRateLimit(`adoption:${ipKey}`, 8, 60_000);
  if (!rate.allowed) {
    return NextResponse.json({ error: "تم إرسال طلبات كثيرة مؤخراً؛ حاول بعد دقيقة." }, { status: 429 });
  }
  await ensureDatabaseSeeded();
  const session = await getSession();
  const body = await req.json();
  const parsed = ApplySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "أكمل بيانات طلب التبني بشكل صحيح." }, { status: 400 });
  }

  const dogRows = await db.select().from(adoptableDogs).where(eq(adoptableDogs.id, parsed.data.dogId)).limit(1);
  if (!dogRows[0]) return NextResponse.json({ error: "الكلب غير موجود." }, { status: 404 });

  const id = `adp-${crypto.randomUUID().slice(0, 8)}`;
  await db.insert(adoptionApplications).values({
    id,
    dogId: parsed.data.dogId,
    userId: session?.userId || null,
    applicantName: parsed.data.applicantName.trim(),
    applicantPhone: parsed.data.applicantPhone.trim(),
    housingType: parsed.data.housingType.trim(),
    notes: parsed.data.notes.trim(),
    status: "submitted",
    createdAt: new Date().toISOString()
  });

  return NextResponse.json({ applicationId: id, status: "submitted" }, { status: 201 });
}
