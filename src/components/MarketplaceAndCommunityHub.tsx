"use client";

import { useEffect, useState } from "react";
import { CalendarCheck, ShoppingBag, HeartHandshake, Users, ThumbsUp, ShieldCheck, MapPin, X, Flag, CreditCard, Award, Copy, Check, Wallet } from "lucide-react";
import type { AuthUser } from "./AuthModal";
import { CanineWorldMap, type MapMarkerItem } from "./CanineWorldMap";
import { bi, COUNTRY_PROFILES, formatLocalizedPrice, type AppLang, type CountryCode } from "@/modules/i18n/localization";
import {
  BADGE_LABELS,
  SAMPLE_PREVIEW_PROVIDER_IDS,
  SAMPLE_PREVIEW_TRUST_IDS,
  SAMPLE_PREVIEW_PRODUCT_IDS,
  type TrustBadgeType
} from "@/modules/trust/badges";
import { USDT_POLYGON_DEPOSIT_ADDRESS } from "@/modules/payments/usdtPolygon";

const DOG_FRIENDLY_PLACES = [
  {
    id: "pl-1",
    nameAr: "حديقة الكلاب المسوّرة — حي حطين",
    nameEn: "Hittin Fenced Dog Park",
    cityAr: "الرياض",
    cityEn: "Riyadh",
    typeAr: "منتزه وممشى",
    typeEn: "Park & Trail",
    noteAr: "سياج مزدوج للأمان ومحطات مياه شرب للكلاب.",
    noteEn: "Double safety gating with dedicated canine hydration stations.",
    lat: 24.769,
    lng: 46.611
  },
  {
    id: "pl-2",
    nameAr: "شاطئ بالم ويست المفتوح للحيوانات",
    nameEn: "Palm West Dog-Friendly Beach",
    cityAr: "دبي",
    cityEn: "Dubai",
    typeAr: "شاطئ ومطاعم",
    typeEn: "Beach & Dining",
    noteAr: "مسموح بالكلاب المقودة صباحاً ومساءً.",
    noteEn: "Leashed dogs welcome along the promenade mornings and evenings.",
    lat: 25.106,
    lng: 55.145
  },
  {
    id: "pl-3",
    nameAr: "ممشى الواجهة البحرية — المسار المخصص",
    nameEn: "Corniche Waterfront Dog Path",
    cityAr: "جدة",
    cityEn: "Jeddah",
    typeAr: "ممشى رياضي",
    typeEn: "Active Walkway",
    noteAr: "مناسب للجري الصباحي قبل ارتفاع الحرارة.",
    noteEn: "Ideal for early sunrise jogs before midday pavement heat.",
    lat: 21.602,
    lng: 39.108
  },
  {
    id: "pl-4",
    nameAr: "حديقة جزيرة الحديريات للحيوانات الأليفة",
    nameEn: "Al Hudayriyat Island Pet Park",
    cityAr: "أبوظبي",
    cityEn: "Abu Dhabi",
    typeAr: "منطقة لعب حرة",
    typeEn: "Off-Leash Play Zone",
    noteAr: "قسم منفصل للكلاب الصغيرة والكبيرة.",
    noteEn: "Separate fenced play zones for small and large breeds.",
    lat: 24.417,
    lng: 54.343
  },
  {
    id: "pl-5",
    nameAr: "حديقة السبعين وممشى حدة الصباحي للكلاب المقودة",
    nameEn: "Al-Sabeen Park & Hadda Morning Trail (Leashed)",
    cityAr: "صنعاء",
    cityEn: "Sana'a",
    typeAr: "ممشى وحديقة",
    typeEn: "Walkway & Park",
    noteAr: "مسار صباحي مناسب للتمشية بالمقود في أجواء صنعاء المعتدلة.",
    noteEn: "Crisp morning leashed walking route in Sana'a's mild climate.",
    lat: 15.324,
    lng: 44.205
  },
  {
    id: "pl-6",
    nameAr: "ممشى ساحل جولد مور (ساعات الفجر)",
    nameEn: "Gold Mohur Coastline Trail (Dawn Hours)",
    cityAr: "عدن",
    cityEn: "Aden",
    typeAr: "ساحل وممشى",
    typeEn: "Coastal Trail",
    noteAr: "مناسب قبل ارتفاع حرارة الرمال؛ احرص على حمل ماء شرب عذب للكلب.",
    noteEn: "Best visited at dawn before sand temperatures rise; carry fresh water.",
    lat: 12.766,
    lng: 44.985
  }
];

const SEED_PROVIDER_EN: Record<string, { name: string; role: string; city: string; unit: string; bio: string }> = {
  "prov-1": {
    name: "Tariq Behavioral Academy",
    role: "Training & Behavior Modification",
    city: "Riyadh",
    unit: "per session",
    bio: "Force-free positive reinforcement, separation anxiety rehab, and reliable outdoor recall."
  },
  "prov-2": {
    name: "Sara's Cage-Free Home Boarding",
    role: "Cage-Free Home Boarding",
    city: "Jeddah",
    unit: "per night",
    bio: "Fully fenced private yard, max 2 dogs per stay, with daily photo & video updates."
  },
  "prov-3": {
    name: "Soft Fur Mobile Clinic & Spa",
    role: "Mobile Grooming & Care",
    city: "Dubai",
    unit: "per package",
    bio: "Equipped mobile grooming van with medical shampoo and low-stress nail trimming."
  },
  "prov-4": {
    name: "Sana'a Reference Veterinary Clinic",
    role: "Vet Exams, Vaccines & Guidance",
    city: "Sana'a",
    unit: "per session",
    bio: "Routine vaccinations, parasite checks, and travel certificate guidance serving Sana'a and Aden."
  }
};

const SEED_PRODUCT_DESC_EN: Record<string, string> = {
  "prod-1": "Complete balanced kibble formulated to support skin, joint mobility, and lean muscle.",
  "prod-2": "Stainless steel collar smart tag linking to a privacy-first emergency QR lost-dog card.",
  "prod-3": "Distributes chest pressure away from the trachea for comfortable loose-leash training."
};

const SEED_ADOPT_EN: Record<string, { name: string; breed: string; age: string; city: string; story: string; medical: string }> = {
  "adopt-1": {
    name: "Coco",
    breed: "Golden Mix",
    age: "1 yr 4 mos",
    city: "Riyadh",
    story: "Calm indoors and well-mannered on loose-leash neighborhood walks.",
    medical: "AAHA vaccination file complete and veterinarian-signed."
  },
  "adopt-2": {
    name: "Suhail",
    breed: "Pure Arabian Saluki",
    age: "2 years",
    city: "Abu Dhabi",
    story: "Gentle Arabian Saluki at home who loves fenced sprinting sessions.",
    medical: "Negative blood & parasite panel + registered ISO microchip."
  }
};

const SEED_POST_EN: Record<string, { title: string; content: string; city?: string }> = {
  "post-1": {
    title: "Day 14 in the 30-Day Challenge — Reliable Recall!",
    content: "Saqr finally responded to a 10-meter recall cue outdoors using clicker timing and high-value rewards.",
    city: "Riyadh"
  },
  "post-2": {
    title: "Summer Alert: Protecting Paw Pads from Hot Asphalt",
    content: "Hold the back of your hand on the pavement for 5 seconds before walking; GCC walks belong at dawn or after sunset.",
    city: "Jeddah"
  }
};

interface TrustBadgeItem {
  id: string;
  entityId: string;
  entityName: string;
  badgeType: TrustBadgeType;
  certificateRef: string;
  issuerAuthority: string;
  expiresAt: string;
  currentlyValid: boolean;
}

interface BillingPlan {
  id: "free";
  nameAr: string;
  nameEn: string;
  priceUsd: number;
  featuresAr: string[];
  featuresEn?: string[];
}

interface InvoiceItem {
  id: string;
  invoiceCode: string;
  planId: string;
  amountUsd: number;
  currencyCode: string;
  localAmount: number;
  status: string;
  refundReason: string | null;
  createdAt: string;
}

export function MarketplaceAndCommunityHub({
  user,
  lang = "ar",
  country = "GLOBAL",
  onOpenAuth
}: {
  user: AuthUser | null;
  lang?: AppLang;
  country?: CountryCode;
  onOpenAuth: () => void;
}) {
  const [subTab, setSubTab] = useState<"services" | "store" | "adoption" | "community" | "places" | "billing">("services");

  const [trustBadges, setTrustBadges] = useState<TrustBadgeItem[]>([]);
  const [billingPlans, setBillingPlans] = useState<BillingPlan[]>([]);
  const [subscriptionTier, setSubscriptionTier] = useState<string>("free");
  const [invoices, setInvoices] = useState<InvoiceItem[]>([]);
  const [billingMode, setBillingMode] = useState<string>("free_platform_voluntary_usdt_pol");
  const [usdtAddress, setUsdtAddress] = useState<string>(USDT_POLYGON_DEPOSIT_ADDRESS);
  const [walletCopied, setWalletCopied] = useState(false);
  const [txHashInput, setTxHashInput] = useState("");
  const [txSubmitting, setTxSubmitting] = useState(false);

  const [providers, setProviders] = useState<Array<{ id: string; nameAr: string; roleAr: string; cityAr: string; pricePerUnit: number; unitAr: string; verificationStatus: string; licenseRef: string | null; bioAr: string; badges: string[] }>>([]);
  const [bookings, setBookings] = useState<Array<{ id: string; providerId: string; appointmentDate: string; qty: number; totalPrice: number; notes: string; status: string }>>([]);
  const [bookProvId, setBookProvId] = useState<string | null>(null);
  const [bookDate, setBookDate] = useState("2026-12-01");
  const [bookQty, setBookQty] = useState(2);
  const [bookNotes, setBookNotes] = useState("");

  const [products, setProducts] = useState<Array<{ id: string; nameAr: string; nameEn?: string; brand: string; price: number; specsAr: string; descAr: string; imageUrl: string; stock: number }>>([]);
  const [orders, setOrders] = useState<Array<{ id: string; orderCode: string; total: number; status: string; createdAt: string }>>([]);
  const [cart, setCart] = useState<Array<{ productId: string; qty: number }>>([]);
  const [coupon, setCoupon] = useState("");

  const [dogs, setDogs] = useState<Array<{ id: string; nameAr: string; breedAr: string; ageAr: string; cityAr: string; storyAr: string; medicalNoteAr: string; imageUrl: string }>>([]);
  const [adoptDog, setAdoptDog] = useState<{ id: string; name: string } | null>(null);
  const [appName, setAppName] = useState("");
  const [appPhone, setAppPhone] = useState("");
  const [appHousing, setAppHousing] = useState("Villa with Yard");
  const [appNotes, setAppNotes] = useState("");

  const [posts, setPosts] = useState<Array<{ id: string; authorName: string; petName: string | null; postType: string; title: string; content: string; cityAr: string | null; likesCount: number }>>([]);
  const [postTitle, setPostTitle] = useState("");
  const [postContent, setPostContent] = useState("");
  const [postType, setPostType] = useState<"story" | "challenge_30" | "lost_alert">("challenge_30");
  const [placeCity, setPlaceCity] = useState("all");

  const [reportModal, setReportModal] = useState<{ targetType: "post" | "provider" | "adoption" | "review"; targetId: string; label: string } | null>(null);
  const [reportReason, setReportReason] = useState<"fake_account" | "adoption_fraud" | "illegal_sale" | "fake_review" | "animal_harm">("fake_account");
  const [reportDetails, setReportDetails] = useState("");

  const [feedback, setFeedback] = useState<string | null>(null);
  const countryProfile = COUNTRY_PROFILES[country] || COUNTRY_PROFILES.GLOBAL;

  async function refreshAll() {
    const [bRes, oRes, aRes, cRes, tRes, bilRes] = await Promise.all([
      fetch("/api/marketplace/bookings").then((r) => r.json()),
      fetch("/api/marketplace/orders").then((r) => r.json()),
      fetch("/api/marketplace/adoption").then((r) => r.json()),
      fetch("/api/community").then((r) => r.json()),
      fetch("/api/trust").then((r) => r.json()).catch(() => ({ badges: [] })),
      fetch("/api/billing").then((r) => r.json()).catch(() => ({ plans: [], invoices: [] }))
    ]);
    setProviders(bRes.providers || []);
    setBookings(bRes.bookings || []);
    setProducts(oRes.products || []);
    setOrders(oRes.orders || []);
    setDogs(aRes.dogs || []);
    setPosts(cRes.posts || []);
    setTrustBadges(tRes.badges || []);
    setBillingPlans(bilRes.plans || []);
    setSubscriptionTier(bilRes.subscriptionTier || "free");
    setInvoices(bilRes.invoices || []);
    setBillingMode(bilRes.billingProviderMode || "free_platform_voluntary_usdt_pol");
    if (bilRes.usdtSupport?.address) setUsdtAddress(bilRes.usdtSupport.address);
  }

  useEffect(() => {
    refreshAll();
  }, [user]);

  function getTrustForEntity(entityId: string) {
    return trustBadges.find((b) => b.entityId === entityId && b.currentlyValid);
  }

  async function submitBooking(e: React.FormEvent) {
    e.preventDefault();
    if (!user) { onOpenAuth(); return; }
    const res = await fetch("/api/marketplace/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ providerId: bookProvId, appointmentDate: bookDate, qty: bookQty, notes: bookNotes })
    });
    const json = await res.json();
    if (!res.ok) { setFeedback(json.error); return; }
    setBookProvId(null);
    setBookNotes("");
    const priceTxt = formatLocalizedPrice(json.totalPrice, country, lang);
    setFeedback(
      bi(
        lang,
        `تم تأكيد حفظ الحجز ${json.bookingId} بمبلغ ${priceTxt} في قاعدة البيانات.`,
        `Booking ${json.bookingId} confirmed for ${priceTxt} and saved to the database.`
      )
    );
    refreshAll();
  }

  async function submitAdoption(e: React.FormEvent) {
    e.preventDefault();
    if (!adoptDog) return;
    const res = await fetch("/api/marketplace/adoption", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dogId: adoptDog.id, applicantName: appName, applicantPhone: appPhone, housingType: appHousing, notes: appNotes })
    });
    const json = await res.json();
    if (!res.ok) { setFeedback(json.error); return; }
    setAdoptDog(null);
    setAppName(""); setAppPhone(""); setAppNotes("");
    setFeedback(
      bi(
        lang,
        `تم حفظ طلب التبني رقم ${json.applicationId} بنجاح لمراجعته.`,
        `Adoption application ${json.applicationId} submitted for shelter review.`
      )
    );
  }

  async function checkoutOrder() {
    if (!user) { onOpenAuth(); return; }
    if (cart.length === 0) return;
    const res = await fetch("/api/marketplace/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: cart, couponCode: coupon })
    });
    const json = await res.json();
    if (!res.ok) { setFeedback(json.error); return; }
    setCart([]);
    const priceTxt = formatLocalizedPrice(json.total, country, lang);
    setFeedback(
      bi(
        lang,
        `تم إنشاء الطلب ${json.orderCode} بمبلغ ${priceTxt} وخصم المخزون ذرياً.`,
        `Order ${json.orderCode} created for ${priceTxt} with atomic inventory deduction.`
      )
    );
    refreshAll();
  }

  async function submitPost(e: React.FormEvent) {
    e.preventDefault();
    if (!user) { onOpenAuth(); return; }
    const res = await fetch("/api/community", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ postType, title: postTitle, content: postContent })
    });
    if (res.ok) {
      setPostTitle("");
      setPostContent("");
      refreshAll();
    }
  }

  async function submitReport(e: React.FormEvent) {
    e.preventDefault();
    if (!reportModal) return;
    const res = await fetch("/api/moderation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        targetType: reportModal.targetType,
        targetId: reportModal.targetId,
        reason: reportReason,
        details: reportDetails
      })
    });
    const j = await res.json();
    if (!res.ok) { setFeedback(j.error); return; }
    setReportModal(null);
    setReportDetails("");
    setFeedback(
      bi(
        lang,
        "تم استلام بلاغ حماية المجتمع وسيتم مراجعته من فريق الإشراف.",
        "Community safety report received and queued for moderation review."
      )
    );
  }

  async function copyUsdtWallet() {
    try {
      await navigator.clipboard.writeText(usdtAddress);
      setWalletCopied(true);
      setTimeout(() => setWalletCopied(false), 2500);
    } catch {
      setFeedback(usdtAddress);
    }
  }

  async function submitUsdtSupport(e: React.FormEvent) {
    e.preventDefault();
    if (!user) { onOpenAuth(); return; }
    setTxSubmitting(true);
    const res = await fetch("/api/billing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "record_usdt_support",
        txHash: txHashInput.trim(),
        countryCode: country
      })
    });
    const j = await res.json();
    setTxSubmitting(false);
    if (!res.ok) {
      setFeedback(j.error);
      return;
    }
    setTxHashInput("");
    setFeedback(
      j.verifiedOnChain
        ? bi(
            lang,
            `شكراً لدعمك! تم التحقق من المعاملة على شبكة Polygon وتسجيل المرجع ${j.invoice?.invoiceCode}.`,
            `Thank you! Verified on Polygon chain — recorded as ${j.invoice?.invoiceCode}.`
          )
        : bi(
            lang,
            `تم تسجيل معرف المعاملة (${j.invoice?.invoiceCode}) بانتظار تأكيد الشبكة/المراجعة الإدارية.`,
            `Transaction hash recorded (${j.invoice?.invoiceCode}) pending network/manual confirmation.`
          )
    );
    refreshAll();
  }

  function updateCartQty(productId: string, delta: number) {
    setCart((prev) =>
      prev
        .map((i) => (i.productId === productId ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    );
  }

  const shelterBadge = getTrustForEntity("shelter-riyadh");
  const sellerBadge = getTrustForEntity("seller-nutrition");

  const cityCoords: Record<string, [number, number]> = {
    الرياض: [24.7136, 46.6753],
    جدة: [21.5433, 39.1728],
    دبي: [25.2048, 55.2708],
    أبوظبي: [24.4539, 54.3773],
    صنعاء: [15.3694, 44.191],
    عدن: [12.7855, 45.0187]
  };

  const mapMarkers: MapMarkerItem[] = [
    ...DOG_FRIENDLY_PLACES.filter((pl) => placeCity === "all" || pl.cityAr === placeCity).map((pl) => ({
      id: pl.id,
      kind: "park" as const,
      title: lang === "en" ? pl.nameEn : pl.nameAr,
      subtitle: lang === "en" ? pl.typeEn : pl.typeAr,
      city: lang === "en" ? pl.cityEn : pl.cityAr,
      lat: pl.lat,
      lng: pl.lng
    })),
    ...providers.map((p, idx) => {
      const enSeed = SEED_PROVIDER_EN[p.id];
      const base = cityCoords[p.cityAr] || [24.7136, 46.6753];
      return {
        id: `map-${p.id}`,
        kind: "provider" as const,
        title: lang === "en" && enSeed ? enSeed.name : p.nameAr,
        subtitle: lang === "en" && enSeed ? enSeed.role : p.roleAr,
        city: lang === "en" && enSeed ? enSeed.city : p.cityAr,
        lat: base[0] + idx * 0.015,
        lng: base[1] - idx * 0.015
      };
    }),
    ...posts
      .filter((po) => po.postType === "lost_alert")
      .map((po, idx) => {
        const base = (po.cityAr && cityCoords[po.cityAr]) || [24.725, 46.69];
        return {
          id: `lost-${po.id}`,
          kind: "lost" as const,
          title: po.title,
          subtitle: bi(lang, "بلاغ كلب مفقود (بيانات التواصل محمية)", "Lost Dog Alert (Contact Masked)"),
          city: po.cityAr || bi(lang, "الرياض", "Riyadh"),
          lat: base[0] - 0.018 * (idx + 1),
          lng: base[1] + 0.018 * (idx + 1)
        };
      })
  ];

  return (
    <div className="space-y-6">
      <div className="p-3.5 rounded-2xl bg-slate-900 text-white text-xs flex flex-wrap items-center justify-between gap-2">
        <div>
          <strong className="text-amber-400">{lang === "en" ? countryProfile.nameEn : countryProfile.nameAr} ({countryProfile.currencyCode})</strong>
          <span className="mx-2 text-slate-400">·</span>
          <span className="text-slate-300">
            {bi(lang, `وسائل الدفع: ${countryProfile.paymentRailsAr}`, `Payment Rails: ${countryProfile.paymentRailsEn}`)}
          </span>
        </div>
        <span className="text-[11px] text-emerald-300 font-bold">
          {lang === "en" ? `${countryProfile.travelAndAdoptionLawEn} · ${countryProfile.rabiesRuleEn}` : `${countryProfile.travelAndAdoptionLawAr} · ${countryProfile.rabiesRuleAr}`}
          {" · "}
          <a
            href={countryProfile.travelSourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="underline text-amber-300"
          >
            {countryProfile.travelSourceTitle} ({countryProfile.travelLastReviewedAt})
          </a>
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        <button onClick={() => setSubTab("services")} className={`px-4 py-2 rounded-xl text-xs font-bold border flex items-center gap-2 ${subTab === "services" ? "bg-amber-500 text-white border-amber-500" : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700"}`}>
          <CalendarCheck className="w-4 h-4" /><span>{bi(lang, "حجز الخدمات", "Services")}</span>
        </button>
        <button onClick={() => setSubTab("store")} className={`px-4 py-2 rounded-xl text-xs font-bold border flex items-center gap-2 ${subTab === "store" ? "bg-amber-500 text-white border-amber-500" : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700"}`}>
          <ShoppingBag className="w-4 h-4" /><span>{bi(lang, "المتجر", "Store")} ({cart.reduce((a, c) => a + c.qty, 0)})</span>
        </button>
        <button onClick={() => setSubTab("adoption")} className={`px-4 py-2 rounded-xl text-xs font-bold border flex items-center gap-2 ${subTab === "adoption" ? "bg-amber-500 text-white border-amber-500" : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700"}`}>
          <HeartHandshake className="w-4 h-4" /><span>{bi(lang, "التبني المسؤول", "Adoption")}</span>
        </button>
        <button onClick={() => setSubTab("community")} className={`px-4 py-2 rounded-xl text-xs font-bold border flex items-center gap-2 ${subTab === "community" ? "bg-amber-500 text-white border-amber-500" : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700"}`}>
          <Users className="w-4 h-4" /><span>{bi(lang, "المجتمع والحماية", "Community & Safety")}</span>
        </button>
        <button onClick={() => setSubTab("places")} className={`px-4 py-2 rounded-xl text-xs font-bold border flex items-center gap-2 ${subTab === "places" ? "bg-amber-500 text-white border-amber-500" : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700"}`}>
          <MapPin className="w-4 h-4" /><span>{bi(lang, "أماكن صديقة للكلاب", "Dog-Friendly Places")}</span>
        </button>
        <button onClick={() => setSubTab("billing")} className={`px-4 py-2 rounded-xl text-xs font-bold border flex items-center gap-2 ${subTab === "billing" ? "bg-amber-500 text-white border-amber-500" : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700"}`}>
          <CreditCard className="w-4 h-4" /><span>{bi(lang, "المجانية والدعم (USDT POL)", "100% Free & Support")}</span>
        </button>
      </div>

      {feedback && <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 text-emerald-800 dark:text-emerald-200 text-xs font-bold">{feedback}</div>}

      {subTab === "services" && (
        <div className="space-y-6">
          <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 text-xs text-amber-900 dark:text-amber-200">
            <strong className="block font-black">
              {bi(lang, "تنبيه شفافية السوق: بيانات معاينة تجريبية (Sample Preview Listings)", "Marketplace Transparency Notice: Sample Preview Listings Only")}
            </strong>
            <span>
              {bi(
                lang,
                "العيادات ومقدمو الخدمات المعروضون أدناه نماذج توضيحية لاختبار واجهة المنصة (Sandbox) وليست جهات مرخصة مفعّلة للحجز الفعلي أو التحصيل المالي.",
                "Listed clinics and providers below are illustrative sandbox previews for interface evaluation — not externally licensed clinics accepting real bookings or payments."
              )}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {providers.map((p) => {
              const badge = getTrustForEntity(p.id);
              const isSample = SAMPLE_PREVIEW_PROVIDER_IDS.has(p.id) || (badge ? SAMPLE_PREVIEW_TRUST_IDS.has(badge.id) : false);
              const enSeed = SEED_PROVIDER_EN[p.id];
              const pName = lang === "en" && enSeed ? enSeed.name : p.nameAr;
              const pRole = lang === "en" && enSeed ? enSeed.role : p.roleAr;
              const pCity = lang === "en" && enSeed ? enSeed.city : p.cityAr;
              const pUnit = lang === "en" && enSeed ? enSeed.unit : p.unitAr;
              const pBio = lang === "en" && enSeed ? enSeed.bio : p.bioAr;
              return (
                <div key={p.id} className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200 dark:border-slate-800 space-y-3 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between text-[11px] mb-1 gap-1">
                      <span className="font-bold text-amber-600">{pRole} · {pCity}</span>
                      <span className={`px-2 py-0.5 rounded font-bold flex items-center gap-1 ${isSample ? "bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200" : badge || p.verificationStatus === "verified" ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-700"}`}>
                        <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                        {isSample
                          ? bi(lang, "معاينة تجريبية (Sample)", "Sample Preview")
                          : badge
                            ? `${BADGE_LABELS[badge.badgeType][lang]} · ${badge.certificateRef}`
                            : p.verificationStatus === "verified"
                              ? bi(lang, "موثق إدارياً", "Admin Verified")
                              : bi(lang, "قيد المراجعة", "Pending Review")}
                      </span>
                    </div>
                    {isSample ? (
                      <p className="text-[10px] text-amber-700 dark:text-amber-300 font-bold mb-1">
                        {bi(lang, "ملف معاينة توضيحي · غير مفعّل للدفع الفعلي", "Illustrative sandbox preview · No real charges")}
                      </p>
                    ) : (
                      badge && (
                        <p className="text-[10px] text-emerald-600 font-bold mb-1">
                          {bi(lang, `صالح حتى ${badge.expiresAt} (${badge.issuerAuthority})`, `Valid until ${badge.expiresAt} (${badge.issuerAuthority})`)}
                        </p>
                      )
                    )}
                    <h3 className="text-base font-black">{pName}</h3>
                    <p className="text-xs text-slate-500 mt-1">{pBio}</p>
                  </div>
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                    <div>
                      <strong className="text-sm font-black">{formatLocalizedPrice(p.pricePerUnit, country, lang)} / {pUnit}</strong>
                      <span className="block text-[10px] text-slate-400">{bi(lang, "تقدير معاينة (مجاني دون تحصيل)", "Preview estimate (no charge)")}</span>
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => setReportModal({ targetType: "provider", targetId: p.id, label: pName })}
                        className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-rose-500"
                        title={bi(lang, "إبلاغ حماية", "Report safety concern")}
                      >
                        <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button type="button" onClick={() => setBookProvId(p.id)} className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold">
                        {isSample ? bi(lang, "تجربة حجز", "Demo Book") : bi(lang, "حجز", "Book")}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {bookProvId && (
            <form onSubmit={submitBooking} className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-amber-400 space-y-3 text-xs">
              <h4 className="font-black text-sm">{bi(lang, "تفاصيل حجز المعاينة التجريبي (Sandbox Demo — لا تحصيل)", "Sandbox Preview Booking Details (Demo Only — $0)")}</h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input type="date" required value={bookDate} onChange={(e) => setBookDate(e.target.value)} className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
                <input type="number" min={1} max={30} value={bookQty} onChange={(e) => setBookQty(Number(e.target.value))} className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
                <input type="text" required minLength={3} placeholder={bi(lang, "ملاحظات عن الكلب...", "Notes about your dog...")} value={bookNotes} onChange={(e) => setBookNotes(e.target.value)} className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              </div>
              <div className="flex gap-2">
                <button type="submit" className="px-5 py-2.5 rounded-xl bg-amber-500 text-white font-bold">{bi(lang, "تأكيد الحجز", "Confirm Booking")}</button>
                <button type="button" onClick={() => setBookProvId(null)} className="px-4 py-2.5 rounded-xl border border-slate-200 font-bold">{bi(lang, "إلغاء", "Cancel")}</button>
              </div>
            </form>
          )}

          {bookings.length > 0 && (
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
              <h4 className="font-black">{bi(lang, "حجوزاتك المسجلة في الخادم:", "Your Confirmed Server Bookings:")}</h4>
              {bookings.map((b) => (
                <div key={b.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 flex justify-between">
                  <span>{b.id} · {bi(lang, "الموعد", "Date")}: {b.appointmentDate} · {bi(lang, "الملاحظات", "Notes")}: {b.notes}</span>
                  <strong className="text-amber-600">{formatLocalizedPrice(b.totalPrice, country, lang)} ({b.status})</strong>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {subTab === "store" && (
        <div className="space-y-6">
          <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 text-xs flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-amber-800 dark:text-amber-200 flex items-center gap-1.5">
              <Award className="w-4 h-4" aria-hidden="true" />
              {bi(
                lang,
                "متجر معاينة تجريبي (Sample Store Preview) — الطلبات أدناه تحفظ نموذجاً اختبارياً دون شحن فعلي أو خصم مالي.",
                "Sample Store Preview — Orders below log test previews only with zero shipping or real charges."
              )}
            </span>
            {sellerBadge && !SAMPLE_PREVIEW_TRUST_IDS.has(sellerBadge.id) && (
              <span className="text-[11px] font-bold text-emerald-700">{sellerBadge.entityName} ({sellerBadge.certificateRef})</span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {products.map((p) => {
              const title = lang === "en" && p.nameEn ? p.nameEn : p.nameAr;
              const desc = lang === "en" && SEED_PRODUCT_DESC_EN[p.id] ? SEED_PRODUCT_DESC_EN[p.id] : p.descAr;
              const isSampleProd = SAMPLE_PREVIEW_PRODUCT_IDS.has(p.id);
              return (
                <div key={p.id} className="bg-white dark:bg-slate-900 rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
                  <div>
                    <img src={p.imageUrl} alt={title} width={400} height={176} loading="lazy" decoding="async" className="h-44 w-full object-cover" />
                    <div className="p-4 space-y-1.5">
                      <div className="flex justify-between text-xs font-bold">
                        <span className="text-amber-600">{p.brand} {isSampleProd ? bi(lang, "· معاينة", "· Sample") : ""}</span>
                        <span>{bi(lang, "المخزون", "Stock")}: {p.stock}</span>
                      </div>
                      <h4 className="font-black text-sm">{title}</h4>
                      <p className="text-xs text-slate-500">{desc}</p>
                    </div>
                  </div>
                  <div className="p-4 pt-0 flex items-center justify-between">
                    <div>
                      <strong className="text-base font-black">{formatLocalizedPrice(p.price, country, lang)}</strong>
                      <span className="block text-[10px] text-slate-400">{bi(lang, "سعر مرجعي (لا تحصيل)", "Reference only ($0 live)")}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCart((prev) => {
                        const ex = prev.find((i) => i.productId === p.id);
                        return ex ? prev.map((i) => i.productId === p.id ? { ...i, qty: i.qty + 1 } : i) : [...prev, { productId: p.id, qty: 1 }];
                      })}
                      className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold"
                    >
                      {bi(lang, "أضف للمعاينة", "Add Preview Item")}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {cart.length > 0 && (
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-amber-400 space-y-3 text-xs">
              <div className="space-y-1.5">
                {cart.map((item) => {
                  const prod = products.find((p) => p.id === item.productId);
                  if (!prod) return null;
                  const title = lang === "en" && prod.nameEn ? prod.nameEn : prod.nameAr;
                  return (
                    <div key={item.productId} className="flex items-center justify-between p-2 rounded-xl bg-slate-50 dark:bg-slate-800">
                      <span className="font-bold">{title} ({formatLocalizedPrice(prod.price * item.qty, country, lang)})</span>
                      <div className="flex items-center gap-2">
                        <button onClick={() => updateCartQty(item.productId, -1)} className="px-2 py-0.5 rounded bg-white dark:bg-slate-700 font-bold">-</button>
                        <span className="font-black">{item.qty}</span>
                        <button onClick={() => updateCartQty(item.productId, 1)} className="px-2 py-0.5 rounded bg-white dark:bg-slate-700 font-bold">+</button>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="flex flex-wrap justify-between items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <input aria-label={bi(lang, "كود الخصم", "Discount coupon code")} type="text" autoComplete="off" placeholder={bi(lang, "كود الخصم (DOG10)", "Coupon code (DOG10)")} value={coupon} onChange={(e) => setCoupon(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
                <button onClick={checkoutOrder} className="px-5 py-2.5 rounded-xl bg-amber-500 text-white font-bold">{bi(lang, "تسجيل طلب معاينة ($0 — Sandbox)", "Submit Preview Order ($0)")}</button>
              </div>
            </div>
          )}

          {orders.length > 0 && (
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
              <h4 className="font-black">{bi(lang, "سجل طلباتك المؤكدة:", "Confirmed Orders:")}</h4>
              {orders.map((o) => (
                <div key={o.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 flex justify-between">
                  <strong className="font-jakarta">{o.orderCode}</strong>
                  <span>{formatLocalizedPrice(o.total, country, lang)} ({o.status})</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {subTab === "adoption" && (
        <div className="space-y-4">
          <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 text-xs flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-amber-800 dark:text-amber-200 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              {shelterBadge && !SAMPLE_PREVIEW_TRUST_IDS.has(shelterBadge.id)
                ? bi(lang, `مأوى تبنٍ موثق (Verified Shelter): ${shelterBadge.entityName} (${shelterBadge.certificateRef})`, `${BADGE_LABELS.verified_shelter.en}: ${shelterBadge.entityName} (${shelterBadge.certificateRef})`)
                : bi(lang, "قوائم تبنٍ تجريبية للمعاينة (Sample Shelter Preview) — التبني إنساني مجاني دائماً.", "Sample Shelter Preview Listings — Humane & free adoption compliance always enforced.")}
            </span>
            <span className="text-[11px] text-emerald-700 dark:text-emerald-300 font-bold">{bi(lang, "التبني مجاني وإنساني وفق الأنظمة", "Humane & free adoption policy")}</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {dogs.map((d) => {
              const enDog = SEED_ADOPT_EN[d.id];
              const dName = lang === "en" && enDog ? enDog.name : d.nameAr;
              const dBreed = lang === "en" && enDog ? enDog.breed : d.breedAr;
              const dAge = lang === "en" && enDog ? enDog.age : d.ageAr;
              const dCity = lang === "en" && enDog ? enDog.city : d.cityAr;
              const dStory = lang === "en" && enDog ? enDog.story : d.storyAr;
              const dMed = lang === "en" && enDog ? enDog.medical : d.medicalNoteAr;
              return (
                <div key={d.id} className="bg-white dark:bg-slate-900 rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row">
                  <img src={d.imageUrl} alt={dName} width={176} height={192} loading="lazy" decoding="async" className="w-full sm:w-44 h-48 sm:h-auto object-cover" />
                  <div className="p-5 space-y-2 text-xs flex-1 flex flex-col justify-between">
                    <div className="space-y-1.5">
                      <h3 className="text-base font-black">{dName}</h3>
                      <p className="text-amber-600 font-bold">{dBreed} · {dAge} · {dCity}</p>
                      <p className="text-slate-600 dark:text-slate-300">{dStory}</p>
                      <p className="text-[11px] text-emerald-600 font-bold">{dMed}</p>
                    </div>
                    <div className="flex items-center gap-2 pt-2">
                      <button onClick={() => setAdoptDog({ id: d.id, name: dName })} className="py-2 px-4 rounded-xl bg-amber-500 text-white font-bold">
                        {bi(lang, "تقديم طلب تبني", "Apply to Adopt")}
                      </button>
                      <button
                        onClick={() => setReportModal({ targetType: "adoption", targetId: d.id, label: dName })}
                        className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-rose-500"
                        title={bi(lang, "إبلاغ عن احتيال تبنٍ أو بيع مخالف", "Report adoption fraud or illegal sale")}
                      >
                        <Flag className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {adoptDog && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={submitAdoption} className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full p-6 border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
            <div className="flex justify-between items-center">
              <h3 className="text-base font-black">{bi(lang, "طلب تبني:", "Adoption Application:")} {adoptDog.name}</h3>
              <button type="button" onClick={() => setAdoptDog(null)} className="p-1"><X className="w-4 h-4" /></button>
            </div>
            <input type="text" required minLength={2} placeholder={bi(lang, "الاسم الكامل", "Full Name")} value={appName} onChange={(e) => setAppName(e.target.value)} className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
            <input type="tel" required minLength={6} placeholder={bi(lang, "رقم الهاتف", "Phone Number")} value={appPhone} onChange={(e) => setAppPhone(e.target.value)} className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
            <select value={appHousing} onChange={(e) => setAppHousing(e.target.value)} className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold">
              <option value="Villa with Yard">{bi(lang, "فيلا بحديقة", "Villa with Yard")}</option>
              <option value="Apartment">{bi(lang, "شقة سكنية", "Apartment")}</option>
              <option value="Farm / Ranch">{bi(lang, "مزرعة", "Farm / Ranch")}</option>
            </select>
            <textarea required minLength={5} rows={3} placeholder={bi(lang, "خبرتك السابقة وبيئة المنزل...", "Prior experience and home setup...")} value={appNotes} onChange={(e) => setAppNotes(e.target.value)} className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-amber-500 text-white font-bold">{bi(lang, "إرسال الطلب", "Submit Application")}</button>
          </form>
        </div>
      )}

      {subTab === "community" && (
        <div className="space-y-5">
          <form onSubmit={submitPost} className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
            <h3 className="font-black text-sm">{bi(lang, "مشاركة في المجتمع أو تحديث تحدي الـ 30 يوماً", "Share with the Community or Log a 30-Day Challenge Update")}</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select value={postType} onChange={(e) => setPostType(e.target.value as never)} className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold">
                <option value="challenge_30">{bi(lang, "تحدي 30 يوماً (30-Day Challenge)", "30-Day Challenge Update")}</option>
                <option value="story">{bi(lang, "قصة أو نصيحة مجتمعية", "Community Story or Tip")}</option>
                <option value="lost_alert">{bi(lang, "بلاغ كلب مفقود", "Lost Dog Alert")}</option>
              </select>
              <input type="text" required minLength={3} placeholder={bi(lang, "عنوان المشاركة", "Post Title")} value={postTitle} onChange={(e) => setPostTitle(e.target.value)} className="sm:col-span-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
            </div>
            <textarea required minLength={5} rows={2} placeholder={bi(lang, "اكتب تفاصيل التجربة أو التقدم...", "Write details of your milestone or tip...")} value={postContent} onChange={(e) => setPostContent(e.target.value)} className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
            <button type="submit" className="px-5 py-2.5 rounded-xl bg-amber-500 text-white font-bold">{bi(lang, "نشر في المجتمع", "Publish Post")}</button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {posts.map((p) => {
              const enPost = SEED_POST_EN[p.id];
              const pTitle = lang === "en" && enPost ? enPost.title : p.title;
              const pContent = lang === "en" && enPost ? enPost.content : p.content;
              const pCity = lang === "en" && enPost?.city ? enPost.city : p.cityAr;
              return (
                <div key={p.id} className={`p-5 rounded-3xl border space-y-2 text-xs ${p.postType === "lost_alert" ? "bg-rose-50 dark:bg-rose-950/30 border-rose-300" : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"}`}>
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-amber-600">{p.authorName} {pCity ? `· ${pCity}` : ""}</span>
                    <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-bold text-[10px]">
                      {p.postType === "lost_alert"
                        ? bi(lang, "بلاغ مفقود", "Lost Alert")
                        : p.postType === "challenge_30"
                          ? bi(lang, "تحدي 30 يوماً", "30-Day Challenge")
                          : bi(lang, "مجتمع", "Community")}
                    </span>
                  </div>
                  <h4 className="text-sm font-black">{pTitle}</h4>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{pContent}</p>
                  <div className="flex items-center justify-between pt-1">
                    <button
                      onClick={() => fetch("/api/community", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ postId: p.id }) }).then(refreshAll)}
                      className="inline-flex items-center gap-1.5 text-slate-500 hover:text-amber-600 font-bold"
                    >
                      <ThumbsUp className="w-3.5 h-3.5" />
                      <span>{p.likesCount}</span>
                    </button>
                    <button
                      onClick={() => setReportModal({ targetType: "post", targetId: p.id, label: pTitle })}
                      className="inline-flex items-center gap-1 text-slate-400 hover:text-rose-500 font-bold"
                    >
                      <Flag className="w-3.5 h-3.5" /> {bi(lang, "إبلاغ حماية", "Report")}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {subTab === "places" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs">
            <h3 className="font-black text-sm">{bi(lang, "دليل الأماكن المناسبة للكلاب (Dog-Friendly World)", "Dog-Friendly Places Directory")}</h3>
            <select value={placeCity} onChange={(e) => setPlaceCity(e.target.value)} className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold">
              <option value="all">{bi(lang, "كل المدن", "All Cities")}</option>
              <option value="صنعاء">{bi(lang, "صنعاء", "Sana'a")}</option>
              <option value="عدن">{bi(lang, "عدن", "Aden")}</option>
              <option value="الرياض">{bi(lang, "الرياض", "Riyadh")}</option>
              <option value="دبي">{bi(lang, "دبي", "Dubai")}</option>
              <option value="جدة">{bi(lang, "جدة", "Jeddah")}</option>
              <option value="أبوظبي">{bi(lang, "أبوظبي", "Abu Dhabi")}</option>
            </select>
          </div>
          <CanineWorldMap lang={lang} items={mapMarkers} />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {DOG_FRIENDLY_PLACES.filter((pl) => placeCity === "all" || pl.cityAr === placeCity).map((pl) => (
              <div key={pl.id} className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-amber-600 font-bold">{lang === "en" ? pl.typeEn : pl.typeAr}</span>
                  <span className="font-bold">{lang === "en" ? pl.cityEn : pl.cityAr}</span>
                </div>
                <h4 className="text-sm font-black">{lang === "en" ? pl.nameEn : pl.nameAr}</h4>
                <p className="text-slate-500">{lang === "en" ? pl.noteEn : pl.noteAr}</p>
                <a
                  href={`https://www.openstreetmap.org/?mlat=${pl.lat}&mlon=${pl.lng}#map=14/${pl.lat}/${pl.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block text-[11px] text-amber-600 font-bold underline pt-1"
                >
                  {bi(lang, "فتح الإحداثيات في OpenStreetMap ↗", "Open coordinates in OpenStreetMap ↗")}
                </a>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === "billing" && (
        <div className="space-y-6 text-xs">
          <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 flex flex-wrap justify-between items-center gap-2">
            <span>
              {bi(lang, "نموذج الوصول:", "Platform Model:")}{" "}
              <strong className="font-jakarta">{billingMode}</strong> ·{" "}
              {bi(lang, "حالة حسابك:", "Access Status:")}{" "}
              <strong className="text-emerald-700 dark:text-emerald-300">100% FREE FOREVER ({subscriptionTier.toUpperCase()})</strong>
            </span>
            <span className="font-bold text-emerald-700 dark:text-emerald-300">
              {bi(lang, "جميع أدوات العيادة والتوأم الرقمي والسلالات مجانية بالكامل للجميع", "Every clinical, AI, breed, and passport feature is 100% free forever")}
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {billingPlans.map((plan) => {
              const features = lang === "en" && plan.featuresEn?.length ? plan.featuresEn : plan.featuresAr;
              const planTitle = lang === "en" ? plan.nameEn : plan.nameAr;
              return (
                <div key={plan.id} className="p-6 rounded-3xl border bg-emerald-50/40 dark:bg-emerald-950/15 border-emerald-500 space-y-4 flex flex-col justify-between">
                  <div className="space-y-2">
                    <span className="text-[11px] font-black text-emerald-700 dark:text-emerald-300 uppercase">FREE ACCESS ($0)</span>
                    <h3 className="text-lg font-black">{planTitle}</h3>
                    <p className="text-2xl font-black tabular-nums">
                      $0{" "}
                      <span className="text-xs text-slate-500 font-normal">
                        ({bi(lang, "دون بطاقات أو اشتراكات مدفوعة", "No credit card or paid subscription required")})
                      </span>
                    </p>
                    <ul className="space-y-1.5 pt-2 text-slate-600 dark:text-slate-300">
                      {features.map((f, i) => <li key={i}>• {f}</li>)}
                    </ul>
                  </div>
                  <div className="py-2.5 px-4 rounded-xl bg-emerald-600 text-white font-bold text-center">
                    {bi(lang, "مفعّل مجاناً لكل المستخدمين 100%", "Unlocked Free for All Users (100%)")}
                  </div>
                </div>
              );
            })}

            <div className="p-6 rounded-3xl border bg-white dark:bg-slate-900 border-amber-400 dark:border-amber-700 space-y-4">
              <div className="space-y-1">
                <span className="text-[11px] font-black text-amber-600 uppercase flex items-center gap-1.5">
                  <Wallet className="w-3.5 h-3.5" aria-hidden="true" />
                  {bi(lang, "دعم مجتمعي طوعي اختياري (USDT · Polygon / POL)", "Voluntary Community Support (USDT · Polygon / POL)")}
                </span>
                <h3 className="text-lg font-black">{bi(lang, "دعم استمرارية المنصة عبر USDT (Polygon)", "Support Canineverse via USDT (Polygon POL)")}</h3>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  {bi(
                    lang,
                    "استخدام المنصة مجاني 100% ولا يلزمك أي دفع. إن رغبت بدعم تكاليف الاستضافة المفتوحة طوعياً، أرسل فقط عملة USDT على شبكة Polygon POS (POL) إلى عنوان الإيداع التالي:",
                    "Canineverse requires zero payment. If you voluntarily wish to support free community hosting, send ONLY USDT on Polygon POS (POL) to the deposit address below:"
                  )}
                </p>
              </div>

              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10px] font-bold text-slate-500">Polygon POS (POL · Chain ID 137) · USDT</span>
                  <button type="button" onClick={copyUsdtWallet} className="px-2.5 py-1 rounded-lg bg-amber-500 text-white text-[11px] font-bold inline-flex items-center gap-1">
                    {walletCopied ? <Check className="w-3 h-3" aria-hidden="true" /> : <Copy className="w-3 h-3" aria-hidden="true" />}
                    {walletCopied ? bi(lang, "تم النسخ", "Copied") : bi(lang, "نسخ العنوان", "Copy Address")}
                  </button>
                </div>
                <code dir="ltr" className="block text-[11px] font-mono break-all font-bold text-slate-900 dark:text-amber-300 select-all">
                  {usdtAddress}
                </code>
                <p className="text-[10px] text-rose-600 dark:text-rose-400 font-bold">
                  {bi(
                    lang,
                    "تحذير الشبكة: أرسل USDT عبر شبكة Polygon (POL) فقط — التحويلات على الشبكات الأخرى قد تضيع، والمساهمات الطوعية المؤكدة على البلوكشين غير قابلة للاسترداد.",
                    "Network Warning: Send USDT over Polygon (POL) ONLY. Confirmed voluntary on-chain transfers are final and non-refundable."
                  )}
                </p>
              </div>

              <form onSubmit={submitUsdtSupport} className="space-y-2">
                <label htmlFor="usdt-tx-hash" className="block font-bold text-[11px]">
                  {bi(lang, "توثيق معرف المعاملة اختيارياً (Polygon TXID):", "Optionally verify & log Polygon TXID:")}
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    id="usdt-tx-hash"
                    dir="ltr"
                    type="text"
                    required
                    pattern="^0x[0-9a-fA-F]{64}$"
                    placeholder="0x..."
                    value={txHashInput}
                    onChange={(e) => setTxHashInput(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-[11px]"
                  />
                  <button type="submit" disabled={txSubmitting} className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-amber-500 text-white font-bold shrink-0">
                    {txSubmitting ? bi(lang, "جارٍ التحقق…", "Checking…") : bi(lang, "تسجيل والتحقق على Polygon", "Verify TXID")}
                  </button>
                </div>
              </form>
            </div>
          </div>

          {invoices.length > 0 && (
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200 dark:border-slate-800 space-y-2.5">
              <h4 className="font-black text-sm">{bi(lang, "سجل مساهمات الدعم الطوعي المسجلة (On-Chain Log)", "Logged Voluntary Support Records")}</h4>
              {invoices.map((inv) => (
                <div key={inv.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <strong className="font-jakarta">{inv.invoiceCode}</strong>
                    <span className="mx-2 text-slate-400">·</span>
                    <span>{inv.planId.toUpperCase()}</span>
                    <span className="mx-2 text-slate-400">·</span>
                    <span>{inv.localAmount} {inv.currencyCode} (${inv.amountUsd})</span>
                  </div>
                  <span className={`px-2 py-0.5 rounded font-bold ${inv.status === "paid" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                    {inv.status === "paid" ? bi(lang, "مؤكدة على السلسلة", "Verified On-Chain") : inv.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {reportModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={submitReport} className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full p-6 border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
            <div className="flex justify-between items-center">
              <h3 className="text-base font-black text-rose-600 flex items-center gap-1.5">
                <Flag className="w-4 h-4" /> {bi(lang, "بلاغ حماية المجتمع:", "Safety Moderation Report:")} {reportModal.label}
              </h3>
              <button type="button" onClick={() => setReportModal(null)} className="p-1"><X className="w-4 h-4" /></button>
            </div>
            <select value={reportReason} onChange={(e) => setReportReason(e.target.value as typeof reportReason)} className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold">
              <option value="fake_account">{bi(lang, "حساب وهمي / انتحال هوية", "Fake Account / Impersonation")}</option>
              <option value="adoption_fraud">{bi(lang, "احتيال في التبني", "Adoption Fraud")}</option>
              <option value="illegal_sale">{bi(lang, "إعلان بيع حيوانات غير قانوني", "Illegal Animal Sale")}</option>
              <option value="fake_review">{bi(lang, "تقييم مزيف ومضلل", "Fake or Misleading Review")}</option>
              <option value="animal_harm">{bi(lang, "محتوى مؤذٍ للحيوانات", "Animal Harm / Abuse")}</option>
            </select>
            <textarea required minLength={5} rows={3} placeholder={bi(lang, "اشرح المخالفة لمراجعتها فوراً...", "Describe the policy violation for immediate review...")} value={reportDetails} onChange={(e) => setReportDetails(e.target.value)} className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-rose-600 text-white font-bold">{bi(lang, "إرسال البلاغ للإدارة", "Submit Moderation Report")}</button>
          </form>
        </div>
      )}
    </div>
  );
}
