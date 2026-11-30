import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import * as webpush from "web-push";
import { db } from "@/db";
import { pushSubscriptions } from "@/db/schema";
import { getSession } from "@/modules/auth/session";
import { getPublicSiteUrl } from "@/modules/seo/siteUrl";

const SubscribeSchema = z.object({
  endpoint: z.string().url(),
  keys: z.object({
    p256dh: z.string().min(10),
    auth: z.string().min(5)
  })
});

function getVapidConfig() {
  const publicKey = (process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "").replace(/^"|"$/g, "").trim();
  const privateKey = (process.env.VAPID_PRIVATE_KEY || "").replace(/^"|"$/g, "").trim();
  const subject = (process.env.VAPID_SUBJECT || "mailto:support@canineverse.netlify.app").replace(/^"|"$/g, "").trim();
  if (!publicKey || !privateKey) return null;
  webpush.setVapidDetails(subject, publicKey, privateKey);
  return { publicKey, privateKey, subject };
}

export async function GET() {
  const session = await getSession();
  const vapidPublicKey = (process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "").replace(/^"|"$/g, "").trim();
  const vapidConfigured = Boolean(vapidPublicKey && process.env.VAPID_PRIVATE_KEY);
  if (!session) {
    return NextResponse.json({ vapidConfigured, publicKey: vapidPublicKey || null, subscriptionsCount: 0 });
  }
  const rows = await db.select({ id: pushSubscriptions.id }).from(pushSubscriptions).where(eq(pushSubscriptions.userId, session.userId));
  return NextResponse.json({
    vapidConfigured,
    publicKey: vapidPublicKey || null,
    subscriptionsCount: rows.length
  });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const vapid = getVapidConfig();
  if (!vapid) {
    return NextResponse.json({ error: "Web Push VAPID server keys are not configured." }, { status: 503 });
  }

  const body = await req.json();
  const parsed = SubscribeSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid push subscription payload" }, { status: 400 });

  const now = new Date().toISOString();
  const id = `psub-${crypto.randomUUID().slice(0, 12)}`;

  await db
    .insert(pushSubscriptions)
    .values({
      id,
      userId: session.userId,
      endpoint: parsed.data.endpoint,
      p256dh: parsed.data.keys.p256dh,
      auth: parsed.data.keys.auth,
      createdAt: now
    })
    .onConflictDoUpdate({
      target: pushSubscriptions.endpoint,
      set: { userId: session.userId, p256dh: parsed.data.keys.p256dh, auth: parsed.data.keys.auth }
    });

  let pushDispatched = false;
  try {
    await webpush.sendNotification(
      {
        endpoint: parsed.data.endpoint,
        keys: parsed.data.keys
      },
      JSON.stringify({
        title: "Canineverse Web Push",
        body: "تم ربط جهازك بنجاح بإشعارات التطعيمات والأدوية وبلاغات الفقدان.",
        url: getPublicSiteUrl(),
        tag: "canineverse-push-welcome"
      })
    );
    pushDispatched = true;
  } catch {
    // Some headless test environments reject synthetic endpoints; subscription is still stored securely
  }

  return NextResponse.json({ ok: true, id, pushDispatched }, { status: 201 });
}

export async function DELETE(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const endpoint = typeof body.endpoint === "string" ? body.endpoint : null;
  if (endpoint) {
    await db
      .delete(pushSubscriptions)
      .where(and(eq(pushSubscriptions.userId, session.userId), eq(pushSubscriptions.endpoint, endpoint)));
  } else {
    await db.delete(pushSubscriptions).where(eq(pushSubscriptions.userId, session.userId));
  }

  return NextResponse.json({ ok: true });
}
