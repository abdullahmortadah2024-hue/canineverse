import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { supportRequests } from "@/db/schema";
import { getSession } from "@/modules/auth/session";
import { checkRateLimit } from "@/modules/security/rateLimit";

const SupportSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email().max(120),
  topic: z.enum(["privacy", "medical_feedback", "billing_refund", "general"]),
  message: z.string().min(10).max(1500)
});

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for") || "local-support";
  const rate = checkRateLimit(`support:${ip}`, 8, 60_000);
  if (!rate.allowed) {
    return NextResponse.json({ error: "تم تجاوز الحد المؤقت للرسائل، حاول بعد دقيقة." }, { status: 429 });
  }

  const body = await req.json().catch(() => ({}));
  const parsed = SupportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "يرجى إدخال اسم وبريد إلكتروني ورسالة (10 أحرف فأكثر)." }, { status: 400 });
  }

  const session = await getSession();
  const id = `sup-${crypto.randomUUID().slice(0, 12)}`;
  const now = new Date().toISOString();

  await db.insert(supportRequests).values({
    id,
    userId: session?.userId || null,
    name: parsed.data.name.trim(),
    email: parsed.data.email.trim().toLowerCase(),
    topic: parsed.data.topic,
    message: parsed.data.message.trim(),
    status: "open",
    createdAt: now
  });

  return NextResponse.json({ ok: true, ticketId: id }, { status: 201 });
}
