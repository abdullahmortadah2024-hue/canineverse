import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { notifications, pets } from "@/db/schema";
import { ensureDatabaseSeeded } from "@/db/seed";
import { getSession } from "@/modules/auth/session";

export async function GET() {
  await ensureDatabaseSeeded();
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ notifications: [], unreadCount: 0 });
  }

  let rows = await db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, session.userId))
    .orderBy(desc(notifications.createdAt))
    .limit(20);

  // Auto-generate smart contextual notifications if user has none yet
  if (rows.length === 0) {
    const userPets = await db.select().from(pets).where(eq(pets.ownerId, session.userId)).limit(1);
    const petName = userPets[0]?.name || "كلبك";
    const now = new Date().toISOString();

    const defaults = [
      {
        id: `ntf-${crypto.randomUUID().slice(0, 8)}`,
        userId: session.userId,
        category: "vaccine" as const,
        titleAr: `تذكير مراجعة التطعيمات — ${petName}`,
        bodyAr: "تذكير يراجعه طبيب بيطري: تعزيز DHPP الأساسي عادةً كل 3 سنوات بعد السلسلة الأولية، بينما الليبتوسبيرا سنوي حسب التعرض ونوع اللقاح.",
        isRead: false,
        createdAt: now
      },
      {
        id: `ntf-${crypto.randomUUID().slice(0, 8)}`,
        userId: session.userId,
        category: "medication" as const,
        titleAr: "موعد الوقاية الشهرية من القراد والديدان",
        bodyAr: "تأكد من مطابقة الجرعة لآخر قياس وزن مسجل في التوأم الرقمي.",
        isRead: false,
        createdAt: now
      },
      {
        id: `ntf-${crypto.randomUUID().slice(0, 8)}`,
        userId: session.userId,
        category: "training" as const,
        titleAr: "تحدي الـ 30 يوماً — جلسة 5 دقائق",
        bodyAr: "حافظ على سلسلة التقدم اليومية بـ 10 دقائق من تمرين الاستدعاء والمشي.",
        isRead: false,
        createdAt: now
      }
    ];
    await db.insert(notifications).values(defaults);
    rows = defaults;
  }

  const unreadCount = rows.filter((r) => !r.isRead).length;
  return NextResponse.json({ notifications: rows, unreadCount });
}

export async function PATCH(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const { notificationId } = (await req.json().catch(() => ({}))) as { notificationId?: string };
  if (notificationId) {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(and(eq(notifications.id, notificationId), eq(notifications.userId, session.userId)));
  } else {
    await db.update(notifications).set({ isRead: true }).where(eq(notifications.userId, session.userId));
  }
  return NextResponse.json({ ok: true });
}
