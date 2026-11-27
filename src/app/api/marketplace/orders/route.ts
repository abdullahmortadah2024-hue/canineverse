import { NextResponse } from "next/server";
import { eq, desc, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { products, orders, auditLogs } from "@/db/schema";
import { ensureDatabaseSeeded } from "@/db/seed";
import { getSession } from "@/modules/auth/session";

const OrderSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        qty: z.number().int().min(1).max(20)
      })
    )
    .min(1),
  couponCode: z.string().max(20).optional()
});

export async function GET() {
  await ensureDatabaseSeeded();
  const session = await getSession();
  const productRows = await db.select().from(products);
  const userOrders = session
    ? await db.select().from(orders).where(eq(orders.userId, session.userId)).orderBy(desc(orders.createdAt))
    : [];

  return NextResponse.json({ products: productRows, orders: userOrders });
}

export async function POST(req: Request) {
  await ensureDatabaseSeeded();
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "يرجى تسجيل الدخول لإتمام الطلب وحفظ الفاتورة." }, { status: 401 });
  }

  const body = await req.json();
  const parsed = OrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "السلة فارغة أو الكميات غير صالحة." }, { status: 400 });
  }

  const productIds = parsed.data.items.map((i) => i.productId);
  const dbProducts = await db.select().from(products).where(inArray(products.id, productIds));

  let subtotal = 0;
  const lineItems: { productId: string; nameAr: string; unitPrice: number; qty: number }[] = [];

  for (const item of parsed.data.items) {
    const prod = dbProducts.find((p) => p.id === item.productId);
    if (!prod) return NextResponse.json({ error: `المنتج ${item.productId} غير موجود.` }, { status: 404 });
    if (prod.stock < item.qty) {
      return NextResponse.json({ error: `المخزون غير كافٍ للمنتج: ${prod.nameAr}` }, { status: 409 });
    }
    subtotal += prod.price * item.qty;
    lineItems.push({ productId: prod.id, nameAr: prod.nameAr, unitPrice: prod.price, qty: item.qty });
  }

  const coupon = (parsed.data.couponCode || "").trim().toUpperCase();
  const discount = coupon === "DOG10" ? Math.round(subtotal * 0.1) : 0;
  const total = subtotal - discount;

  const orderId = `ord-${crypto.randomUUID()}`;
  const orderCode = `CNV-${Date.now().toString(36).toUpperCase()}`;
  const now = new Date().toISOString();

  // Atomic transaction for stock verification, deduction, and order creation
  await db.transaction(async (tx) => {
    for (const line of lineItems) {
      const prod = dbProducts.find((p) => p.id === line.productId)!;
      await tx
        .update(products)
        .set({ stock: Math.max(0, prod.stock - line.qty) })
        .where(eq(products.id, prod.id));
    }

    await tx.insert(orders).values({
      id: orderId,
      orderCode,
      userId: session.userId,
      customerName: session.name,
      itemsJson: JSON.stringify(lineItems),
      subtotal,
      discount,
      total,
      couponCode: discount > 0 ? "DOG10" : null,
      status: "confirmed",
      createdAt: now
    });

    await tx.insert(auditLogs).values({
      id: `aud-${crypto.randomUUID()}`,
      actorUserId: session.userId,
      actorRole: session.role,
      action: "ORDER_CREATED",
      targetType: "order",
      targetId: orderCode,
      detailsJson: JSON.stringify({ total, items: lineItems.length }),
      createdAt: now
    });
  });

  return NextResponse.json({ orderCode, subtotal, discount, total, status: "confirmed" }, { status: 201 });
}
