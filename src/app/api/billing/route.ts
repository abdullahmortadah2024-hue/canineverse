import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users, invoices, auditLogs } from "@/db/schema";
import { ensureDatabaseSeeded } from "@/db/seed";
import { getSession } from "@/modules/auth/session";
import { COUNTRY_PROFILES, type CountryCode } from "@/modules/i18n/localization";
import {
  POLYGON_CHAIN_ID,
  USDT_POLYGON_CONTRACT,
  USDT_POLYGON_DEPOSIT_ADDRESS,
  verifyPolygonUsdtTransfer
} from "@/modules/payments/usdtPolygon";
import { checkRateLimit } from "@/modules/security/rateLimit";

const FREE_PLATFORM_PLAN = [
  {
    id: "free" as const,
    nameAr: "الوصول الكامل المجاني للأبد",
    nameEn: "100% Free Full Access Forever",
    priceUsd: 0,
    featuresAr: [
      "جميع حاسبات الطوارئ والسمّية والتطعيمات (AAHA 2024) مجانية بالكامل",
      "التوأم الرقمي لعدد غير محدود من الكلاب وروابط الطبيب المؤقتة 48 ساعة",
      "موسوعة السلالات الموثقة، الماسح، التحديات، المسابقات، وخريطة العالم"
    ],
    featuresEn: [
      "All Clinical Toxicity, ER Triage & AAHA Vaccine Reminders 100% Free Forever",
      "Unlimited Digital Twin Dog Profiles, Baseline Logs & 48h Vet Share Links",
      "Verified Breeds Registry, Scanner Studio, Championships & World Map"
    ]
  }
];

function computeLocalAmount(priceUsd: number, country: CountryCode): { currencyCode: string; localAmount: number } {
  const prof = COUNTRY_PROFILES[country] || COUNTRY_PROFILES.GLOBAL;
  if (prof.currencyCode === "USD") {
    return { currencyCode: "USD", localAmount: Math.round(priceUsd * 100) / 100 };
  }
  const sarEquivalent = priceUsd * 3.75;
  const localAmount = Math.round(sarEquivalent * prof.rateFromSar * 100) / 100;
  return { currencyCode: prof.currencyCode, localAmount: Math.round(localAmount) };
}

export async function GET() {
  await ensureDatabaseSeeded();
  const session = await getSession();
  const billingProviderMode = "free_platform_voluntary_usdt_pol";
  const usdtSupport = {
    address: USDT_POLYGON_DEPOSIT_ADDRESS,
    networkAr: "Polygon POS (POL / Chain ID 137)",
    networkEn: "Polygon POS (POL / Chain ID 137)",
    token: "USDT (ERC-20)",
    contract: USDT_POLYGON_CONTRACT,
    chainId: POLYGON_CHAIN_ID,
    nonRefundable: true
  };

  if (!session) {
    return NextResponse.json(
      {
        plans: FREE_PLATFORM_PLAN,
        subscriptionTier: "free",
        countryCode: "GLOBAL",
        invoices: [],
        billingProviderMode,
        usdtSupport
      },
      { headers: { "Cache-Control": "private, no-store" } }
    );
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

  return NextResponse.json(
    {
      plans: FREE_PLATFORM_PLAN,
      subscriptionTier: "free",
      countryCode: user?.countryCode || "GLOBAL",
      invoices: userInvoices,
      billingProviderMode,
      usdtSupport
    },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}

const ActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("claim_free"),
    countryCode: z.enum(["GLOBAL", "YE", "SA", "AE", "EG", "US", "UK"]).optional()
  }),
  z.object({
    action: z.literal("record_usdt_support"),
    txHash: z.string().regex(/^0x[0-9a-fA-F]{64}$/),
    declaredUsdt: z.number().min(0.5).max(100000).optional(),
    countryCode: z.enum(["GLOBAL", "YE", "SA", "AE", "EG", "US", "UK"]).optional()
  })
]);

export async function POST(req: Request) {
  await ensureDatabaseSeeded();
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "يرجى تسجيل الدخول لتسجيل مرجع الدعم الطوعي." }, { status: 401 });
  }

  const rate = checkRateLimit(`billing:${session.userId}`, 10, 60_000);
  if (!rate.allowed) {
    return NextResponse.json({ error: "طلبات متكررة؛ انتظر دقيقة ثم حاول مجدداً." }, { status: 429 });
  }

  const body = await req.json();
  const parsed = ActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "بيانات الطلب غير صالحة. تأكد من إدخال معرف معاملة Polygon صحيح يبدأ بـ 0x." },
      { status: 400 }
    );
  }

  const [userRow] = await db.select().from(users).where(eq(users.id, session.userId)).limit(1);
  if (!userRow) {
    return NextResponse.json({ error: "المستخدم غير موجود." }, { status: 404 });
  }

  const activeCountry = (parsed.data.countryCode || userRow.countryCode || "GLOBAL") as CountryCode;
  const now = new Date().toISOString();

  if (parsed.data.action === "claim_free") {
    return NextResponse.json({
      ok: true,
      subscriptionTier: "free",
      message: "كل مزايا Canineverse مفعّلة لك مجاناً بالكامل دون اشتراك مدفوع."
    });
  }

  const txHashLower = parsed.data.txHash.trim().toLowerCase();
  const shortRef = `USDT-${txHashLower.slice(2, 14).toUpperCase()}`;

  const existingDuplicate = await db
    .select({ id: invoices.id })
    .from(invoices)
    .where(eq(invoices.invoiceCode, shortRef))
    .limit(1);

  if (existingDuplicate.length > 0) {
    return NextResponse.json({ error: "معرّف هذه المعاملة مسجّل مسبقاً." }, { status: 409 });
  }

  const chainCheck = await verifyPolygonUsdtTransfer(txHashLower);
  if (!chainCheck.validFormat || (!chainCheck.verifiedOnChain && !chainCheck.pendingConfirmation)) {
    return NextResponse.json(
      { error: chainCheck.reason || "تعذر قبول معاملة الدعم الطوعي على شبكة Polygon." },
      { status: 400 }
    );
  }

  const recordedUsd = chainCheck.amountUsdt ?? parsed.data.declaredUsdt ?? 0;
  const { currencyCode, localAmount } = computeLocalAmount(recordedUsd, activeCountry);
  const invoiceId = `inv-${crypto.randomUUID()}`;
  const status = chainCheck.verifiedOnChain ? ("paid" as const) : ("pending" as const);

  await db.transaction(async (tx) => {
    await tx.insert(invoices).values({
      id: invoiceId,
      invoiceCode: shortRef,
      userId: session.userId,
      planId: "support",
      amountUsd: recordedUsd,
      currencyCode,
      localAmount,
      status,
      refundReason: `Voluntary Polygon USDT TX: ${txHashLower}`,
      createdAt: now
    });

    await tx.insert(auditLogs).values({
      id: `aud-${crypto.randomUUID()}`,
      actorUserId: session.userId,
      actorRole: session.role,
      action: "VOLUNTARY_USDT_POL_SUPPORT_LOGGED",
      targetType: "invoice",
      targetId: invoiceId,
      detailsJson: JSON.stringify({
        txHash: txHashLower,
        verifiedOnChain: chainCheck.verifiedOnChain,
        blockNumber: chainCheck.blockNumber,
        amountUsdt: recordedUsd
      }),
      createdAt: now
    });
  });

  const [createdInvoice] = await db.select().from(invoices).where(eq(invoices.id, invoiceId)).limit(1);
  return NextResponse.json(
    {
      ok: true,
      verifiedOnChain: chainCheck.verifiedOnChain,
      invoice: createdInvoice
    },
    { status: 201 }
  );
}
