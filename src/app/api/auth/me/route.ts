import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { clearSessionCookie, getSession } from "@/modules/auth/session";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ user: null }, { headers: { "Cache-Control": "private, no-store" } });

  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      subscriptionTier: users.subscriptionTier,
      countryCode: users.countryCode,
      preferredLang: users.preferredLang,
      preferredTheme: users.preferredTheme
    })
    .from(users)
    .where(eq(users.id, session.userId))
    .limit(1);

  return NextResponse.json({ user: rows[0] || null }, { headers: { "Cache-Control": "private, no-store" } });
}

const PrefsSchema = z.object({
  preferredLang: z.enum(["ar", "en"]).optional(),
  preferredTheme: z.enum(["light", "dark"]).optional(),
  countryCode: z.enum(["GLOBAL", "YE", "SA", "AE", "EG", "US", "UK"]).optional()
});

export async function PATCH(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const body = await req.json();
  const parsed = PrefsSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid preferences" }, { status: 400 });

  await db.update(users).set(parsed.data).where(eq(users.id, session.userId));
  return NextResponse.json({ ok: true });
}

export async function DELETE() {
  await clearSessionCookie();
  return NextResponse.json({ ok: true });
}
