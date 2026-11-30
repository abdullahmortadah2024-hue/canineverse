import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users, invoices, auditLogs } from "@/db/schema";
import { ensureDatabaseSeeded } from "@/db/seed";
import { getSession } from "@/modules/auth/session";
import { COUNTRY_PROFILES, type CountryCode } from "@/modules/i18n/localization";

const SUBSCRIPTION_PLANS = [
  {
    id: "free" as const,
    nameAr: "الخطة المجانية",
    nameEn: "Free Safety Plan",
    priceUsd: 0,
    featuresAr: [
      "فاحص السمّية والطوارئ السريري (مجاني 100% دائماً)",
      "موسوعة السلالات وخريطة Canineverse World",
      "جواز رقمي لكلب واحد"
    ],
    featuresEn: [
      "Clinical Toxicity & ER Triage (100% Free Forever)",
      "Verified Breeds Registry & Canineverse World Map",
      "Digital Passport & QR for 1 Dog"
    ]
  },
  {
    id: "plus" as const,
    nameAr: "خطة بلس للعناية",
    nameEn: "Canineverse Plus",
    priceUsd: 5,
    featuresAr: [
      "توأم رقمي متكامل حتى 3 كلاب",
      "مشاركة السجل الطبي بالرابط المؤقت للطبيب",
      "قصص Dog Story Universe ومسابقات البطولة"
    ],
    featuresEn: [
      "Full Digital Twin & Intelligence Lab up to 3 Dogs",
      "48h Temporary Vet Medical Validation Links",
      "Dog Story Universe & Seasonal Championships"
    ]
  },
  {
    id: "pro" as const,
    nameAr: "خطة برو العالمية",
    nameEn: "Canineverse Pro",
    priceUsd: 12,
    featuresAr: [
      "عدد غير محدود من ملفات الكلاب والتوأم الرقمي",
      "محرك توصيات شخصي وأولوية التوثيق والمراجعة",
      "تصدير الفواتير وتذكيرات ذكية غير محدودة"
    ],
    featuresEn: [
      "Unlimited Dog Profiles, Experiments & Digital Twins",
      "Ethical Recommendation Engine & Priority Verification",
      "Unlimited Invoices & Smart Preventive Reminders"
    ]
  }
];

function computeLocalAmount(priceUsd: number, country: CountryCode): { currencyCode: string; localAmount: number } {
  const prof = COUNTRY_PROFILES[country] || COUNTRY_PROFILES.SA;
  if (prof.currencyCode === "USD") {
    return { currencyCode: "USD", localAmount: priceUsd };
  }
  const sarEquivalent = priceUsd * 3.75;
  const localAmount = Math.round(sarEquivalent * prof.rateFromSar * 100) / 100;
  return { currencyCode: prof.currencyCode, localAmount: Math.round(localAmount) };
}

export async function GET() {
  await ensureDatabaseSeeded();
  const session = await getSession();
  const billingProviderMode = process.env.STRIPE_SECRET_KEY ? "stripe_live" : "local_ledger_mode";

  if (!session) {
    return NextResponse.json({
      plans: SUBSCRIPTION_PLANS,
      subscriptionTier: "free",
      countryCode: "SA",
      invoices: [],
      billingProviderMode
    });
  }

  const [user] = await db
    .select({ subscriptionTier: users.subscriptionTier, countryCode: users.countryCode })
    .from(users)
    .where(eq(users.id, session.userId))
    .limit(1);

  const userInvoices = await db
    .select()
    .from(invoices)
    .where(eq(invoices.userId, session.userId))
    .orderBy(desc(invoices.createdAt))
    .limit(20);

  return NextResponse.json({
    plans: SUBSCRIPTION_PLANS,
    subscriptionTier: user?.subscriptionTier || "free",
    countryCode: user?.countryCode || "SA",
    invoices: userInvoices,
    billingProviderMode
  });
}

const SubscribeSchema = z.object({
  planId: z.enum(["free", "plus", "pro"]),
  countryCode: z.enum(["YE", "SA", "AE", "EG", "US", "UK"]).optional()
});

export async function POST(req: Request) {
  await ensureDatabaseSeeded();
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "يجب تسجيل الدخول لإدارة الاشتراك والفواتير." }, { status: 401 });
  }

  const body = await req.json();
  const parsed = SubscribeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "بيانات الاشتراك غير صالحة." }, { status: 400 });
  }

  const [userRow] = await db.select().from(users).where(eq(users.id, session.userId)).limit(1);
  if (!userRow) {
    return NextResponse.json({ error: "المستخدم غير موجود." }, { status: 404 });
  }

  const plan = SUBSCRIPTION_PLANS.find((p) => p.id === parsed.data.planId)!;
  const activeCountry = (parsed.data.countryCode || userRow.countryCode || "SA") as CountryCode;
  const { currencyCode, localAmount } = computeLocalAmount(plan.priceUsd, activeCountry);
  const now = new Date().toISOString();
  const invoiceId = `inv-${crypto.randomUUID()}`;
  const invoiceCode = `INV-${now.slice(0, 7).replace("-", "")}-${Math.floor(1000 + Math.random() * 9000)}`;
  const stripeKey = process.env.STRIPE_SECRET_KEY;

  if (stripeKey && plan.priceUsd > 0) {
    const appUrl = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");
    const form = new URLSearchParams({
      mode: "payment",
      success_url: `${appUrl}/?billing=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appUrl}/?billing=cancelled`,
      "line_items[0][price_data][currency]": "usd",
      "line_items[0][price_data][product_data][name]": `Canineverse ${plan.nameEn}`,
      "line_items[0][price_data][unit_amount]": String(Math.round(plan.priceUsd * 100)),
      "line_items[0][quantity]": "1",
      "metadata[invoiceId]": invoiceId,
      "metadata[userId]": session.userId,
      "metadata[planId]": plan.id
    });

    const stripeRes = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${stripeKey}`,
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body: form.toString()
    });
    const stripeJson = await stripeRes.json();
    if (!stripeRes.ok || !stripeJson.url) {
      return NextResponse.json({ error: stripeJson?.error?.message || "Stripe checkout failed" }, { status: 502 });
    }

    await db.insert(invoices).values({
      id: invoiceId,
      invoiceCode,
      userId: session.userId,
      planId: plan.id,
      amountUsd: plan.priceUsd,
      currencyCode,
      localAmount,
      status: "pending",
      refundReason: null,
      createdAt: now
    });

    return NextResponse.json({
      ok: true,
      billingProviderMode: "stripe_checkout",
      checkoutUrl: stripeJson.url,
      sessionId: stripeJson.id
    });
  }

  await db.transaction(async (tx) => {
    await tx
      .update(users)
      .set({
        subscriptionTier: plan.id,
        ...(parsed.data.countryCode ? { countryCode: parsed.data.countryCode } : {})
      })
      .where(eq(users.id, session.userId));

    await tx.insert(invoices).values({
      id: invoiceId,
      invoiceCode,
      userId: session.userId,
      planId: plan.id,
      amountUsd: plan.priceUsd,
      currencyCode,
      localAmount,
      status: "paid",
      refundReason: null,
      createdAt: now
    });

    await tx.insert(auditLogs).values({
      id: `aud-${crypto.randomUUID()}`,
      actorUserId: session.userId,
      actorRole: session.role,
      action: "SUBSCRIPTION_UPDATED",
      targetType: "invoice",
      targetId: invoiceId,
      detailsJson: JSON.stringify({ planId: plan.id, invoiceCode, currencyCode, localAmount }),
      createdAt: now
    });
  });

  const [createdInvoice] = await db.select().from(invoices).where(eq(invoices.id, invoiceId)).limit(1);
  return NextResponse.json({ ok: true, subscriptionTier: plan.id, invoice: createdInvoice }, { status: 201 });
}

const RefundSchema = z.object({
  invoiceId: z.string().min(1),
  refundReason: z.string().min(3).max(200)
});

export async function PATCH(req: Request) {
  await ensureDatabaseSeeded();
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = RefundSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "أدخل سبب استرداد واضح (3 أحرف على الأقل)." }, { status: 400 });
  }

  const [inv] = await db.select().from(invoices).where(eq(invoices.id, parsed.data.invoiceId)).limit(1);
  if (!inv) {
    return NextResponse.json({ error: "الفاتورة غير موجودة." }, { status: 404 });
  }
  if (inv.userId !== session.userId && session.role !== "admin") {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }
  if (inv.status !== "paid") {
    return NextResponse.json({ error: "لا يمكن استرداد فاتورة مستردة أو غير مدفوعة." }, { status: 400 });
  }

  const now = new Date().toISOString();
  await db.transaction(async (tx) => {
    await tx
      .update(invoices)
      .set({ status: "refunded", refundReason: parsed.data.refundReason.trim() })
      .where(eq(invoices.id, inv.id));

    if (inv.planId === "plus" || inv.planId === "pro") {
      await tx.update(users).set({ subscriptionTier: "free" }).where(eq(users.id, inv.userId));
    }

    await tx.insert(auditLogs).values({
      id: `aud-${crypto.randomUUID()}`,
      actorUserId: session.userId,
      actorRole: session.role,
      action: "INVOICE_REFUNDED",
      targetType: "invoice",
      targetId: inv.id,
      detailsJson: JSON.stringify({ invoiceCode: inv.invoiceCode, reason: parsed.data.refundReason.trim() }),
      createdAt: now
    });
  });

  return NextResponse.json({ ok: true, downgradedToFree: inv.planId === "plus" || inv.planId === "pro" });
}
