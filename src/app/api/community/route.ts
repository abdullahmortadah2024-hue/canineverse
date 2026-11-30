import { NextResponse } from "next/server";
import { desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { communityPosts } from "@/db/schema";
import { ensureDatabaseSeeded } from "@/db/seed";
import { getSession } from "@/modules/auth/session";
import { checkRateLimit } from "@/modules/security/rateLimit";

const CreatePostSchema = z.object({
  postType: z.enum(["story", "challenge_30", "lost_alert"]),
  title: z.string().min(3).max(120),
  content: z.string().min(5).max(800),
  petName: z.string().max(60).optional(),
  cityAr: z.string().max(40).optional()
});

export async function GET() {
  await ensureDatabaseSeeded();
  const posts = await db.select().from(communityPosts).orderBy(desc(communityPosts.createdAt)).limit(30);
  return NextResponse.json({ posts });
}

export async function POST(req: Request) {
  await ensureDatabaseSeeded();
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "سجل الدخول للمشاركة في المجتمع." }, { status: 401 });

  const postRate = checkRateLimit(`community-post:${session.userId}`, 10, 60_000);
  if (!postRate.allowed) {
    return NextResponse.json({ error: "تم نشر عدة منشورات متتالية؛ انتظر قليلاً." }, { status: 429 });
  }

  const body = await req.json();
  const parsed = CreatePostSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "العنوان أو المحتوى قصير جداً." }, { status: 400 });

  const id = `post-${crypto.randomUUID()}`;
  await db.insert(communityPosts).values({
    id,
    userId: session.userId,
    authorName: session.name,
    petName: parsed.data.petName?.trim() || null,
    postType: parsed.data.postType,
    title: parsed.data.title.trim(),
    content: parsed.data.content.trim(),
    cityAr: parsed.data.cityAr?.trim() || null,
    likesCount: 0,
    createdAt: new Date().toISOString()
  });

  return NextResponse.json({ id }, { status: 201 });
}

export async function PATCH(req: Request) {
  const ipKey = req.headers.get("x-forwarded-for") || "local-like";
  const rate = checkRateLimit(`community-like:${ipKey}`, 30, 60_000);
  if (!rate.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }
  const { postId } = (await req.json().catch(() => ({}))) as { postId: string };
  if (!postId) return NextResponse.json({ error: "Missing postId" }, { status: 400 });
  await db
    .update(communityPosts)
    .set({ likesCount: sql`${communityPosts.likesCount} + 1` })
    .where(eq(communityPosts.id, postId));
  return NextResponse.json({ ok: true });
}
