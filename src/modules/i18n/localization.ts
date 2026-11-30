// Multi-Country, Multi-Currency, Timezone, Payment Methods & Local Canine Legal Profiles (AR + EN)

export type AppLang = "ar" | "en";
export type CountryCode = "YE" | "SA" | "AE" | "EG" | "US" | "UK";

export function bi(lang: AppLang, ar: string, en: string): string {
  return lang === "en" ? en : ar;
}

export function localizeKnownDogField(text: string, lang: AppLang): string {
  if (lang === "ar") return text;
  const known: Record<string, string> = {
    "صقر (ملف تجريبي)": "Saqr (Reference Profile)",
    "صقر (ملف عينة مرجعي)": "Saqr (Reference Profile)",
    "السلوقي العربي": "Arabian Saluki",
    "العدّاء النبيل الهادئ": "Calm Noble Sprinter",
    "اللقاح السنوي DHPP + الليبتوسبيرا (AAHA 2024)": "Vaccine Review Reminder: Core DHPP (3-yr) + Lepto (Annual)",
    "سجل مراجعة التطعيمات: DHPP (التعزيز كل 3 سنوات عادةً) والليبتوسبيرا (تقييم سنوي)": "Vaccine Review Record: Core DHPP (Typically 3-Year Booster) & Annual Leptospirosis Evaluation",
    "الوقاية الشهرية من القراد والديدان": "Monthly Tick & Parasite Prevention",
    "د. سلمى البيطرية": "Dr. Salma, DVM",
    "بداية المتابعة": "Baseline check-in",
    "نمو طبيعي": "Healthy growth",
    "الوزن المثالي": "Optimal weight"
  };
  return known[text] ?? text;
}

export interface CountryProfile {
  code: CountryCode;
  nameAr: string;
  nameEn: string;
  currencyCode: string;
  currencySymbolAr: string;
  currencySymbolEn: string;
  rateFromSar: number;
  timezone: string;
  paymentRailsAr: string;
  paymentRailsEn: string;
  rabiesRuleAr: string;
  rabiesRuleEn: string;
  travelAndAdoptionLawAr: string;
  travelAndAdoptionLawEn: string;
  travelSourceTitle: string;
  travelSourceUrl: string;
  travelLastReviewedAt: string;
}

export const COUNTRY_PROFILES: Record<CountryCode, CountryProfile> = {
  YE: {
    code: "YE",
    nameAr: "الجمهورية اليمنية",
    nameEn: "Yemen",
    currencyCode: "YER",
    currencySymbolAr: "ر.ي",
    currencySymbolEn: "YER",
    rateFromSar: 66.7,
    timezone: "Asia/Aden",
    paymentRailsAr: "دفع عند الاستلام · حوالات/محافظ محلية (وضع معاينة)",
    paymentRailsEn: "Cash on Delivery · Local Transfers & Wallets (Preview)",
    rabiesRuleAr: "تطعيم داء الكلب وشهادة صحية بيطرية معتمدة قبل التنقل، مع الالتزام بشروط بلد الوصول ونافذة الفحص المسبق.",
    rabiesRuleEn: "Rabies vaccination and an authorized veterinary health certificate required prior to travel, subject to destination entry/quarantine rules.",
    travelAndAdoptionLawAr: "التنسيق المباشر مع عيادات صنعاء وعدن للوقاية من الطفيليات والتحقق من صلاحية الشريحة قبل السفر.",
    travelAndAdoptionLawEn: "Coordinate with Sana'a and Aden veterinary clinics for parasite prevention and ISO microchip checks before travel.",
    travelSourceTitle: "WOAH Animal Health Standards",
    travelSourceUrl: "https://www.woah.org/en/what-we-do/standards/codes-and-manuals/",
    travelLastReviewedAt: "2026-11-30"
  },
  SA: {
    code: "SA",
    nameAr: "المملكة العربية السعودية",
    nameEn: "Saudi Arabia",
    currencyCode: "SAR",
    currencySymbolAr: "ر.س",
    currencySymbolEn: "SAR",
    rateFromSar: 1,
    timezone: "Asia/Riyadh",
    paymentRailsAr: "مدى · Apple Pay · Visa/Mastercard · تمارا",
    paymentRailsEn: "Mada · Apple Pay · Visa/Mastercard · Tamara",
    rabiesRuleAr: "تطعيم داء الكلب + شهادة صحية بيطرية وإذن استيراد إلكتروني عبر منصة أنعام، وتُراجع مدة الصلاحية ومسار الوصول مع الجهة المختصة.",
    rabiesRuleEn: "Rabies vaccination, veterinary health certificate, and Anaam e-import permit required; confirm exact validity windows and route rules before travel.",
    travelAndAdoptionLawAr: "يُشترط التسجيل بالشريحة الإلكترونية والالتزام بنظام الرفق بالحيوان لدول مجلس التعاون.",
    travelAndAdoptionLawEn: "ISO microchip registration and GCC Animal Welfare compliance required.",
    travelSourceTitle: "MEWA / Anaam Portal (SA)",
    travelSourceUrl: "https://www.mewa.gov.sa/",
    travelLastReviewedAt: "2026-11-30"
  },
  AE: {
    code: "AE",
    nameAr: "الإمارات العربية المتحدة",
    nameEn: "United Arab Emirates",
    currencyCode: "AED",
    currencySymbolAr: "د.إ",
    currencySymbolEn: "AED",
    rateFromSar: 0.98,
    timezone: "Asia/Dubai",
    paymentRailsAr: "Apple Pay · Visa/Mastercard · Tabby",
    paymentRailsEn: "Apple Pay · Visa/Mastercard · Tabby",
    rabiesRuleAr: "تطعيم داء الكلب + اختبار عيار الأجسام المضادة (RNATT) بحسب بلد المغادرة وتصريح استيراد مسبق عبر وزارة التغير المناخي والبيئة.",
    rabiesRuleEn: "Rabies vaccination + RNATT titer test (route-dependent) and prior MOCCAE import permit required.",
    travelAndAdoptionLawAr: "إلزامي تسجيل الكلب في البلدية (مثل بلدية دبي/أبوظبي) وتجديد البطاقة سنوياً.",
    travelAndAdoptionLawEn: "Mandatory municipal pet registration (Dubai/Abu Dhabi Municipality) renewed annually.",
    travelSourceTitle: "UAE MOCCAE Pet Import Rules",
    travelSourceUrl: "https://www.moccae.gov.ae/",
    travelLastReviewedAt: "2026-11-30"
  },
  EG: {
    code: "EG",
    nameAr: "جمهورية مصر العربية",
    nameEn: "Egypt",
    currencyCode: "EGP",
    currencySymbolAr: "ج.م",
    currencySymbolEn: "EGP",
    rateFromSar: 13.1,
    timezone: "Africa/Cairo",
    paymentRailsAr: "ميزة · فوري · بطاقات بنكية · محافظ إلكترونية",
    paymentRailsEn: "Meeza · Fawry · Bank Cards · Mobile Wallets",
    rabiesRuleAr: "تطعيم داء الكلب وشهادة بيطرية رسمية من الحجر البيطري، مع التحقق من شروط بلد الوجهة (مثل RNATT للاتحاد الأوروبي/الخليج).",
    rabiesRuleEn: "Rabies vaccination and official veterinary quarantine certificate; verify destination rules (such as RNATT) prior to departure.",
    travelAndAdoptionLawAr: "يتطلب ترخيص حيازة الكلاب السنوي وتركيب لوحة معدنية تعريفية وفق القانون المصري.",
    travelAndAdoptionLawEn: "Annual dog possession licensing and metal ID tag mandatory under Egyptian law.",
    travelSourceTitle: "GOVS Egypt Veterinary Quarantine",
    travelSourceUrl: "https://www.gov.uk/bring-pet-to-great-britain",
    travelLastReviewedAt: "2026-11-30"
  },
  US: {
    code: "US",
    nameAr: "الولايات المتحدة",
    nameEn: "United States",
    currencyCode: "USD",
    currencySymbolAr: "$",
    currencySymbolEn: "$",
    rateFromSar: 0.27,
    timezone: "America/New_York",
    paymentRailsAr: "Stripe · Apple Pay · ACH · Credit/Debit",
    paymentRailsEn: "Stripe · Apple Pay · ACH · Credit/Debit",
    rabiesRuleAr: "قواعد CDC لدخول الكلاب: عمر 6 أشهر فأكثر، شريحة ISO، ونماذج CDC واستيفاء متطلبات بلد المغادرة (منخفض/مرتفع الخطورة لداء الكلب).",
    rabiesRuleEn: "US CDC dog entry rules require >=6 months age, ISO microchip, CDC import form, and country-of-departure rabies risk compliance.",
    travelAndAdoptionLawAr: "يتبع معايير USDA / CDC وتراخيص المقاطعة والولاية لتجديد اللقاح (1 أو 3 سنوات).",
    travelAndAdoptionLawEn: "Subject to CDC/USDA federal import standards plus state/county booster ordinances.",
    travelSourceTitle: "CDC Dog Importation Rules",
    travelSourceUrl: "https://www.cdc.gov/importation/dogs/index.html",
    travelLastReviewedAt: "2026-11-30"
  },
  UK: {
    code: "UK",
    nameAr: "المملكة المتحدة",
    nameEn: "United Kingdom",
    currencyCode: "GBP",
    currencySymbolAr: "£",
    currencySymbolEn: "£",
    rateFromSar: 0.21,
    timezone: "Europe/London",
    paymentRailsAr: "Stripe UK · Faster Payments · Apple Pay",
    paymentRailsEn: "Stripe UK · Faster Payments · Apple Pay",
    rabiesRuleAr: "شريحة إلكترونية + تطعيم داء الكلب + شهادة AHC/وثيقة سارية + علاج الدودة الشريطية (Praziquantel) قبل 24 إلى 120 ساعة (1–5 أيام) من الدخول بتوثيق بيطري — ويُستثنى القدوم المباشر من فنلندا وأيرلندا ومالطا والنرويج بحسب مسار الرحلة (GOV.UK).",
    rabiesRuleEn: "ISO microchip + rabies vaccine + valid AHC/passport + vet-recorded tapeworm treatment (praziquantel) 24–120 hours (1–5 days) before arrival — excluding direct routes from Finland, Ireland, Malta, or Norway per GOV.UK rules.",
    travelAndAdoptionLawAr: "إلزامي قانوناً تركيب الشريحة الإلكترونية وتحديث بيانات المالك من عمر 8 أسابيع، مع التحقق من قائمة الدول المعفاة أو فحوص الدم في GOV.UK قبل السفر.",
    travelAndAdoptionLawEn: "Microchipping legally mandatory from 8 weeks of age; always verify route-specific exemptions & blood-test windows on GOV.UK before departure.",
    travelSourceTitle: "GOV.UK Pet Travel Checks",
    travelSourceUrl: "https://www.gov.uk/government/publications/pet-travel-checks-on-pets-by-transport-carriers/pet-travel-checks-on-pets-by-transport-carriers",
    travelLastReviewedAt: "2026-11-30"
  }
};

export function formatLocalizedPrice(priceInSar: number, country: CountryCode, lang: AppLang = "ar"): string {
  const prof = COUNTRY_PROFILES[country] || COUNTRY_PROFILES.SA;
  const converted = Math.round(priceInSar * prof.rateFromSar);
  const symbol = lang === "en" ? prof.currencySymbolEn : prof.currencySymbolAr;
  return prof.currencyCode === "USD" || prof.currencyCode === "GBP"
    ? `${symbol}${converted.toLocaleString()}`
    : `${converted.toLocaleString()} ${symbol}`;
}

export const UI_DICTIONARY = {
  ar: {
    brandSubtitle: "المنظومة العالمية لصحة وتدريب ومجتمع الكلاب",
    tabs: {
      breeds: "السلالات",
      clinic: "العيادة السريرية",
      training: "التدريب والسلوك",
      viral: "الماسح والهوية",
      passport: "التوأم الرقمي وAI",
      market: "السوق والمجتمع",
      signature: "العالم والمسابقات"
    }
  },
  en: {
    brandSubtitle: "Global Canine Health, AI & Community SaaS",
    tabs: {
      breeds: "Breeds",
      clinic: "Clinical Vet",
      training: "Training & Behavior",
      viral: "Scanner & ID",
      passport: "Digital Twin & AI",
      market: "Market & Safety",
      signature: "World & Championships"
    }
  }
} as const;
