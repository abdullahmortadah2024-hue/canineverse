import { NextResponse } from "next/server";
import { eq, desc, and } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { providers, bookings, pets, auditLogs } from "@/db/schema";
import { ensureDatabaseSeeded } from "@/db/seed";
import { getSession } from "@/modules/auth/session";

const CreateBookingSchema = z.object({
  providerId: z.string().min(1),
  petId: z.string().optional(),
  appointmentDate: z.string().refine((d) => !Number.isNaN(Date.parse(d)), "تاريخ غير صالح"),
  qty: z.number().int().min(1).max(30),
  notes: z.string().min(3).max(500)
});

export async function GET() {
  await ensureDatabaseSeeded();
  const session = await getSession();
  const providerRows = await db.select().from(providers);

  const parsedProviders = providerRows.map((p) => ({
    ...p,
    badges: JSON.parse(p.badgesJson) as string[]
  }));

  const userBookings = session
    ? await db.select().from(bookings).where(eq(bookings.userId, session.userId)).orderBy(desc(bookings.createdAt))
    : [];

  return NextResponse.json({ providers: parsedProviders, bookings: userBookings });
}

export async function POST(req: Request) {
  await ensureDatabaseSeeded();
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "يرجى تسجيل الدخول لإتمام الحجز." }, { status: 401 });
  }

  const body = await req.json();
  const parsed = CreateBookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "تحقق من تاريخ الموعد والملاحظات (3 أحرف على الأقل)." }, { status: 400 });
  }

  const provRows = await db.select().from(providers).where(eq(providers.id, parsed.data.providerId)).limit(1);
  const prov = provRows[0];
  if (!prov) return NextResponse.json({ error: "مقدم الخدمة غير موجود." }, { status: 404 });

  if (parsed.data.petId) {
    const [petRow] = await db.select({ ownerId: pets.ownerId }).from(pets).where(eq(pets.id, parsed.data.petId)).limit(1);
    if (!petRow || (petRow.ownerId !== session.userId && session.role !== "admin")) {
      return NextResponse.json({ error: "غير مصرح بربط الحجز بملف هذا الكلب." }, { status: 403 });
    }
  }

  // Server-authoritative total calculation
  const totalPrice = prov.pricePerUnit * parsed.data.qty;
  const id = `bkg-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  const now = new Date().toISOString();

  await db.insert(bookings).values({
    id,
    userId: session.userId,
    providerId: prov.id,
    petId: parsed.data.petId || null,
    appointmentDate: parsed.data.appointmentDate,
    qty: parsed.data.qty,
    totalPrice,
    notes: parsed.data.notes.trim(),
    status: "pending",
    createdAt: now
  });

  await db.insert(auditLogs).values({
    id: `aud-${crypto.randomUUID()}`,
    actorUserId: session.userId,
    actorRole: session.role,
    action: "BOOKING_CREATED",
    targetType: "booking",
    targetId: id,
    detailsJson: JSON.stringify({ providerId: prov.id, totalPrice }),
    createdAt: now
  });

  return NextResponse.json({ bookingId: id, totalPrice, status: "pending" }, { status: 201 });
}

export async function PATCH(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const { bookingId } = (await req.json()) as { bookingId: string };
  await db
    .update(bookings)
    .set({ status: "cancelled" })
    .where(and(eq(bookings.id, bookingId), eq(bookings.userId, session.userId)));

  return NextResponse.json({ ok: true });
}
