import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { ensureDatabaseSeeded } from "@/db/seed";
import { setSessionCookie, UserRole } from "@/modules/auth/session";
import { checkRateLimit } from "@/modules/security/rateLimit";

const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1)
});

export async function POST(req: Request) {
  try {
    const ip = req.headers.get("x-forwarded-for") || "local";
    const rl = checkRateLimit(`login:${ip}`, 20, 60_000);
    if (!rl.allowed) {
      return NextResponse.json({ error: "محاولات دخول كثيرة؛ انتظر دقيقة وحاول مجدداً." }, { status: 429 });
    }
    await ensureDatabaseSeeded();
    const body = await req.json();
    const parsed = LoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "أدخل بريداً إلكترونياً وكلمة مرور صحيحة." }, { status: 400 });
    }

    const emailLower = parsed.data.email.trim().toLowerCase();
    const rows = await db.select().from(users).where(eq(users.email, emailLower)).limit(1);
    const user = rows[0];
    if (!user) {
      return NextResponse.json({ error: "بيانات الدخول غير صحيحة." }, { status: 401 });
    }

    const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: "بيانات الدخول غير صحيحة." }, { status: 401 });
    }

    await setSessionCookie({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role as UserRole
    });

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        subscriptionTier: user.subscriptionTier,
        preferredLang: user.preferredLang,
        preferredTheme: user.preferredTheme
      }
    });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "خطأ في تسجيل الدخول." }, { status: 500 });
  }
}
