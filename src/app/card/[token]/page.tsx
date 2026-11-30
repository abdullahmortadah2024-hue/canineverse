import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { pets, medicalRecords, outcomeAssessments } from "@/db/schema";
import { ensureDatabaseSeeded } from "@/db/seed";
import { verifyVetShareToken } from "@/modules/auth/session";
import { ShieldAlert, QrCode, Stethoscope, ArrowRight, Sparkles, PlaneTakeoff, PhoneCall, CheckCircle2 } from "lucide-react";
import { bi, COUNTRY_PROFILES, localizeKnownDogField, type AppLang } from "@/modules/i18n/localization";
import { VetValidationClient } from "@/components/VetValidationClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  robots: { index: false, follow: false }
};

export default async function PublicPetCardPage({ params }: { params: Promise<{ token: string }> }) {
  await ensureDatabaseSeeded();
  const { token } = await params;
  const cookieStore = await cookies();
  const lang: AppLang = cookieStore.get("canineverse_lang")?.value === "en" ? "en" : "ar";

  const vetJwt = await verifyVetShareToken(token);
  const rows = vetJwt
    ? await db.select().from(pets).where(eq(pets.id, vetJwt.petId)).limit(1)
    : await db.select().from(pets).where(eq(pets.qrPublicToken, token)).limit(1);

  const pet = rows[0];

  if (!pet) {
    return (
      <div dir={lang === "ar" ? "rtl" : "ltr"} className="min-h-screen flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 rounded-3xl p-8 border border-slate-200 dark:border-slate-800 text-center space-y-4">
          <h1 className="text-xl font-black">
            {bi(lang, "البطاقة غير موجودة أو انتهت صلاحية الرابط", "Pet Identity Card Not Found or Link Expired")}
          </h1>
          <Link href="/" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 text-white text-xs font-bold">
            <ArrowRight className={`w-4 h-4 ${lang === "en" ? "rotate-180" : ""}`} />
            <span>{bi(lang, "العودة إلى Canineverse", "Return to Canineverse")}</span>
          </Link>
        </div>
      </div>
    );
  }

  const records = vetJwt ? await db.select().from(medicalRecords).where(eq(medicalRecords.petId, pet.id)) : [];
  const validatedOutcomes = await db
    .select()
    .from(outcomeAssessments)
    .where(and(eq(outcomeAssessments.petId, pet.id), eq(outcomeAssessments.promotedTier, "validated")))
    .orderBy(desc(outcomeAssessments.assessedAt))
    .limit(5);

  const isAr = lang === "ar";
  const alignCls = isAr ? "text-right" : "text-left";
  const petNameLoc = localizeKnownDogField(pet.name, lang);
  const petBreedLoc = localizeKnownDogField(pet.breedLabel, lang);
  const petTagLoc = localizeKnownDogField(pet.personalityTag, lang);

  return (
    <div
      dir={isAr ? "rtl" : "ltr"}
      className="min-h-screen py-10 px-4 bg-gradient-to-br from-slate-900 via-slate-950 to-amber-950 text-white flex flex-col items-center justify-center"
    >
      <div className="max-w-lg w-full space-y-5">
        {pet.isLost && (
          <div className={`p-4 rounded-2xl bg-rose-600 text-white flex items-start gap-3 shadow-xl ${alignCls}`}>
            <ShieldAlert className="w-6 h-6 shrink-0 mt-0.5" />
            <div className="text-xs space-y-1">
              <strong className="text-sm block">
                {bi(lang, "تنبيه: هذا الكلب مُبلّغ عنه كمفقود", "ALERT: This Dog Is Reported Lost")}
              </strong>
              <p>
                {bi(
                  lang,
                  `آخر موقع مسجل: ${pet.lostLastSeen || "غير محدد"}. تم إخفاء بيانات التواصل الحساسة للمالك حمايةً للخصوصية.`,
                  `Last seen location: ${pet.lostLastSeen || "Unspecified"}. Owner contact details are masked for privacy protection.`
                )}
              </p>
            </div>
          </div>
        )}

        <div className="rounded-3xl bg-white/10 backdrop-blur-xl border border-white/15 overflow-hidden shadow-2xl">
          <div className="p-6 sm:p-8 text-center space-y-4">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/30 text-amber-300 text-[11px] font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {vetJwt
                  ? bi(lang, "عرض طبي موقّت للطبيب البيطري (للقراءة والتوثيق)", "Temporary Veterinary View (Clinical Read & Sign)")
                  : bi(lang, "بطاقة الهوية الرقمية · Canineverse ID", "Digital Identity Card · Canineverse ID")}
              </span>
            </div>

            <div className="w-28 h-28 mx-auto rounded-full overflow-hidden border-4 border-amber-400 shadow-lg">
              <img src={pet.avatarUrl} alt={pet.name} className="w-full h-full object-cover" />
            </div>

            <div>
              <h1 className="text-3xl font-black">{petNameLoc}</h1>
              <p className="text-amber-300 text-sm font-bold mt-1">{petBreedLoc}</p>
              <span className="inline-block mt-2 px-3 py-1 rounded-lg bg-white/10 text-xs font-semibold">{petTagLoc}</span>
            </div>

            {vetJwt && (
              <div className="grid grid-cols-3 gap-2 text-xs pt-4 border-t border-white/10">
                <div className="p-2.5 rounded-xl bg-white/5">
                  <span className="text-slate-400 block text-[10px]">{bi(lang, "الميلاد", "Birth Date")}</span>
                  <strong>{pet.dob}</strong>
                </div>
                <div className="p-2.5 rounded-xl bg-white/5">
                  <span className="text-slate-400 block text-[10px]">{bi(lang, "الوزن", "Weight")}</span>
                  <strong>{pet.weightKg} {bi(lang, "كجم", "kg")}</strong>
                </div>
                <div className="p-2.5 rounded-xl bg-white/5">
                  <span className="text-slate-400 block text-[10px]">{bi(lang, "الشريحة", "Microchip")}</span>
                  <strong>{pet.microchip}</strong>
                </div>
              </div>
            )}

            {vetJwt && records.length > 0 && (
              <div className={`${alignCls} space-y-2 pt-3 border-t border-white/10`}>
                <h2 className="text-xs font-bold flex items-center gap-1.5 text-sky-300">
                  <Stethoscope className="w-4 h-4" />
                  <span>{bi(lang, "السجل الطبي الموثق", "Verified Clinical Records")}</span>
                </h2>
                {records.map((r) => (
                  <div key={r.id} className="p-2.5 rounded-xl bg-white/5 text-xs flex justify-between gap-2">
                    <span>{localizeKnownDogField(r.title, lang)}</span>
                    <span className="text-slate-400 font-jakarta">{r.recordedAt}</span>
                  </div>
                ))}
              </div>
            )}

            {validatedOutcomes.length > 0 && (
              <div className={`${alignCls} space-y-2 pt-3 border-t border-white/10`}>
                <h2 className="text-xs font-bold flex items-center gap-1.5 text-emerald-300">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{bi(lang, "النتائج السلوكية والتقدم الموثّق (Validated Outcomes Only)", "Validated Care & Behavioral Outcomes")}</span>
                </h2>
                {validatedOutcomes.map((out) => (
                  <div key={out.id} className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-400/20 text-xs flex justify-between gap-2">
                    <span>{out.summaryAr}</span>
                    <span className="text-emerald-300 font-bold shrink-0">Δ {out.deltaScore >= 0 ? `+${out.deltaScore}` : out.deltaScore}</span>
                  </div>
                ))}
              </div>
            )}

            {vetJwt?.scope === "vet_validate" && (
              <VetValidationClient petId={pet.id} petName={petNameLoc} vetGrantToken={token} lang={lang} />
            )}

            <div className={`p-3 rounded-2xl bg-white/5 border border-white/10 ${alignCls} text-xs space-y-1.5`}>
              <div className="flex items-center justify-between text-emerald-300 font-bold">
                <span className="flex items-center gap-1.5">
                  <PlaneTakeoff className="w-4 h-4" />
                  {bi(lang, "شبكة هوية Pawprint الدولية", "Pawprint International Identity Network")}
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20">Microchip Ready</span>
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                {bi(lang, `إرشاد السفر المرجعي (راجع جهة السفر والطبيب): ${COUNTRY_PROFILES.SA.rabiesRuleAr}`, `Travel Reference (Verify with Airline & Vet): ${COUNTRY_PROFILES.SA.rabiesRuleEn}`)}
              </p>
              <div className="flex items-center gap-1.5 text-[11px] text-amber-200 pt-1">
                <PhoneCall className="w-3.5 h-3.5" />
                <span>
                  {bi(lang, "هاتف العيادة المرجعية:", "Reference Vet Clinic Phone:")}{" "}
                  {pet.isLost
                    ? bi(lang, "محجوب لحماية المالك — تواصل عبر بلاغ المنصة", "Masked for owner privacy — report sighting via platform")
                    : pet.vetPhone}
                </span>
              </div>
            </div>

            <div className="pt-4 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-300">
              <span className="flex items-center gap-1.5">
                <QrCode className="w-4 h-4 text-amber-400" />
                <code className="font-jakarta">{pet.qrPublicToken}</code>
              </span>
              <Link href="/" className="text-amber-300 font-bold hover:underline">
                {bi(lang, "أنشئ بطاقة لكلبك مجاناً ←", "Create a free card for your dog →")}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
