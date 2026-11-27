import crypto from "crypto";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users, invoices, auditLogs } from "@/db/schema";

function verifyStripeSignature(payload: string, sigHeader: string, secret: string): boolean {
  const parts = Object.fromEntries(
    sigHeader.split(",").map((kv) => {
      const [k, v] = kv.split("=");
      return [k?.trim(), v?.trim()];
    })
  );
  const timestamp = parts.t;
  const v1 = parts.v1;
  if (!timestamp || !v1) return false;

  const ageSec = Math.abs(Math.floor(Date.now() / 1000) - Number(timestamp));
  if (Number.isNaN(ageSec) || ageSec > 300) return false;

  const expected = crypto.createHmac("sha256", secret).update(`${timestamp}.${payload}`).digest("hex");
  const a = Buffer.from(v1, "hex");
  const b = Buffer.from(expected, "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const rawBody = await req.text();

  if (secret) {
    const sig = req.headers.get("stripe-signature");
    if (!sig || !verifyStripeSignature(rawBody, sig, secret)) {
      return NextResponse.json({ error: "Invalid Stripe webhook signature" }, { status: 400 });
    }
  } else if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "STRIPE_WEBHOOK_SECRET missing" }, { status: 503 });
  }

  let event: { type?: string; data?: { object?: Record<string, unknown> } };
  try {
    event = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Malformed JSON payload" }, { status: 400 });
  }

  const obj = event.data?.object || {};
  const metadata = (obj.metadata || {}) as Record<string, string>;
  const now = new Date().toISOString();

  if (event.type === "checkout.session.completed") {
    const invoiceId = metadata.invoiceId;
    const userId = metadata.userId;
    const planId = metadata.planId as "free" | "plus" | "pro" | undefined;
    if (invoiceId && userId && planId) {
      await db.transaction(async (tx) => {
        await tx.update(invoices).set({ status: "paid" }).where(eq(invoices.id, invoiceId));
        await tx.update(users).set({ subscriptionTier: planId }).where(eq(users.id, userId));
        await tx.insert(auditLogs).values({
          id: `aud-${crypto.randomUUID()}`,
          actorUserId: userId,
          actorRole: "stripe_webhook",
          action: "STRIPE_CHECKOUT_COMPLETED",
          targetType: "invoice",
          targetId: invoiceId,
          detailsJson: JSON.stringify({ planId }),
          createdAt: now
        });
      });
    }
  } else if (event.type === "charge.refunded" && metadata.invoiceId) {
    await db.update(invoices).set({ status: "refunded", refundReason: "Stripe webhook refund" }).where(eq(invoices.id, metadata.invoiceId));
  }

  return NextResponse.json({ received: true, eventType: event.type || "unknown" });
}
