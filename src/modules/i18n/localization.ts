// Multi-Country, Multi-Currency, Timezone, Payment Methods & Local Canine Legal Profiles (AR + EN)

export type AppLang = "ar" | "en";
export type CountryCode = "SA" | "AE" | "EG" | "US" | "UK";

export function bi(lang: AppLang, ar: string, en: string): string {
  return lang === "en" ? en : ar;
}

export function localizeKnownDogField(text: string, lang: AppLang): string {
  if (lang === "ar") return text;
  const known: Record<string, string> = {
    "صقر (ملف تجريبي)": "Saqr (Demo Profile)",
    "السلوقي العربي": "Arabian Saluki",
    "العدّاء النبيل الهادئ": "Calm Noble Sprinter",
    "اللقاح السنوي DHPP + الليبتوسبيرا (AAHA 2024)": "Annual DHPP + Leptospirosis Vaccine (AAHA 2024)",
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
}

export const COUNTRY_PROFILES: Record<CountryCode, CountryProfile> = {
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
    rabiesRuleAr: "تطعيم داء الكلب سنوياً مع شهادة صحية وإذن استيراد إلكتروني (منصة أنعام) عند السفر.",
    rabiesRuleEn: "Annual rabies vaccine, health certificate, and Anaam e-import permit required for cross-border travel.",
    travelAndAdoptionLawAr: "يُشترط التسجيل بالشريحة الإلكترونية والالتزام بنظام الرفق بالحيوان لدول مجلس التعاون.",
    travelAndAdoptionLawEn: "ISO microchip registration and GCC Animal Welfare compliance required."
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
    rabiesRuleAr: "تطعيم سنوي إلزامي + اختبار عيار الأجسام المضادة لداء الكلب (RNATT) قبل السفر الدولي.",
    rabiesRuleEn: "Mandatory annual rabies vaccination + RNATT antibody titer test prior to international entry.",
    travelAndAdoptionLawAr: "إلزامي تسجيل الكلب في البلدية (مثل بلدية دبي/أبوظبي) وتجديد البطاقة سنوياً.",
    travelAndAdoptionLawEn: "Mandatory municipal pet registration (Dubai/Abu Dhabi Municipality) renewed annually."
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
    rabiesRuleAr: "تطعيم داء الكلب سنوياً مع ترخيص بيطري رسمي صادر من مديرية الطب البيطري.",
    rabiesRuleEn: "Annual rabies vaccination paired with an official Directorate of Veterinary Medicine license.",
    travelAndAdoptionLawAr: "يتطلب ترخيص حيازة الكلاب السنوي وتركيب لوحة معدنية تعريفية وفق القانون المصري.",
    travelAndAdoptionLawEn: "Annual dog possession licensing and metal ID tag mandatory under Egyptian law."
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
    rabiesRuleAr: "تنشيط داء الكلب كل 1 أو 3 سنوات بحسب قانون الولاية وتراخيص البلدية.",
    rabiesRuleEn: "1- or 3-year rabies booster depending on state and county ordinance.",
    travelAndAdoptionLawAr: "يتبع معايير USDA / CDC (يشترط شريحة ISO وإثبات عمر >=6 أشهر لدخول البلاد).",
    travelAndAdoptionLawEn: "USDA / CDC entry standards apply (ISO microchip & >=6 months age proof)."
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
    rabiesRuleAr: "تطعيم داء الكلب + شهادة صحة حيوانية (AHC) ومعالجة الدودة الشريطية قبل الدخول.",
    rabiesRuleEn: "Rabies vaccination, Animal Health Certificate (AHC), and tapeworm treatment prior to entry.",
    travelAndAdoptionLawAr: "إلزامي قانوناً تركيب الشريحة الإلكترونية (Microchip) وتحديث بيانات المالك من عمر 8 أسابيع.",
    travelAndAdoptionLawEn: "Microchipping and up-to-date owner registration legally mandatory from 8 weeks of age."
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
