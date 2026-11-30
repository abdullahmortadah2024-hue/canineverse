import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users, auditLogs } from "@/db/schema";
import { ensureDatabaseSeeded } from "@/db/seed";
import { setSessionCookie } from "@/modules/auth/session";
import { checkRateLimit } from "@/modules/security/rateLimit";

const RegisterSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  password: z.string().min(8).max(100),
  countryCode: z.enum(["GLOBAL", "YE", "SA", "AE", "EG", "US", "UK"]).optional()
});

export async function POST(req: Request) {
  try {
    const ipKey = req.headers.get("x-forwarded-for") || "local-reg";
    const rate = checkRateLimit(`register:${ipKey}`, 10, 60_000);
    if (!rate.allowed) {
      return NextResponse.json({ error: "محاولات تسجيل كثيرة؛ انتظر دقيقة ثم أعد المحاولة." }, { status: 429 });
    }
    await ensureDatabaseSeeded();
    const body = await req.json();
    const parsed = RegisterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "بيانات التسجيل غير صالحة (كلمة المرور 8 أحرف على الأقل)." }, { status: 400 });
    }

    const emailLower = parsed.data.email.trim().toLowerCase();
    const existing = await db.select().from(users).where(eq(users.email, emailLower)).limit(1);
    if (existing.length > 0) {
      return NextResponse.json({ error: "البريد الإلكتروني مسجل مسبقاً." }, { status: 409 });
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 10);
    const id = `usr-${crypto.randomUUID()}`;
    const now = new Date().toISOString();

    await db.insert(users).values({
      id,
      name: parsed.data.name.trim(),
      email: emailLower,
      passwordHash,
      role: "user",
      subscriptionTier: "free",
      countryCode: parsed.data.countryCode || "GLOBAL",
      preferredLang: "ar",
      preferredTheme: "light",
      createdAt: now
    });

    await db.insert(auditLogs).values({
      id: `aud-${crypto.randomUUID()}`,
      actorUserId: id,
      actorRole: "user",
      action: "USER_REGISTERED",
      targetType: "user",
      targetId: id,
      detailsJson: JSON.stringify({ email: emailLower }),
      createdAt: now
    });

    await setSessionCookie({ userId: id, email: emailLower, name: parsed.data.name.trim(), role: "user" });

    return NextResponse.json({
      user: { id, name: parsed.data.name.trim(), email: emailLower, role: "user", subscriptionTier: "free" }
    }, { status: 201 });
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json({ error: "تعذر إتمام التسجيل." }, { status: 500 });
  }
}
