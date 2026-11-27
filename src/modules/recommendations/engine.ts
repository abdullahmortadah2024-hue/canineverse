// Privacy-Safe Personalized Recommendation Engine
// STRICT PRIVACY FIREWALL: Sensitive medical diagnoses/allergies/medications are NEVER used for commercial product targeting.

export interface NonMedicalPreferenceProfile {
  sizeCategory: "small" | "medium" | "large";
  climate: "hot" | "moderate" | "cold";
  activityLevel: "low" | "moderate" | "high";
}

export interface ProductRowLite {
  id: string;
  nameAr: string;
  nameEn?: string;
  category: string;
  price: number;
  descAr: string;
}

export function generateEthicalRecommendations(
  prefs: NonMedicalPreferenceProfile,
  catalog: ProductRowLite[]
) {
  const recommendedProducts = catalog
    .map((prod) => {
      let relevance = 50;
      let reasonAr = "مناسب للرعاية اليومية العامة";
      let reasonEn = "Suitable for everyday general dog care";

      if (prefs.climate === "hot" && (prod.category === "tech" || prod.nameAr.includes("ماء"))) {
        relevance += 35;
        reasonAr = "دعم الترطيب والحماية في الطقس الحار";
        reasonEn = "Supports hydration and cooling in hot climates";
      }
      if (prefs.activityLevel === "high" && prod.category === "training") {
        relevance += 30;
        reasonAr = "مناسب لتفريغ الطاقة والتدريب الحركي";
        reasonEn = "Ideal for high-energy enrichment and training";
      }
      if (prefs.sizeCategory === "large" && (prod.nameAr.includes("مفاصل") || prod.category === "food")) {
        relevance += 25;
        reasonAr = "يدعم احتياجات الأحجام الكبيرة";
        reasonEn = "Tailored to large-breed nutritional requirements";
      }

      return { product: prod, relevance, reasonAr, reasonEn };
    })
    .sort((a, b) => b.relevance - a.relevance)
    .slice(0, 3);

  return {
    privacyFirewall: "medical_records_excluded",
    privacyNoticeAr:
      "تعتمد هذه التوصيات على الحجم والطقس والنشاط فقط؛ السجلات الطبية الحساسة والأدوية محجوبة تماماً عن محرك التوصيات التجارية.",
    privacyNoticeEn:
      "Recommendations rely strictly on size, climate, and activity; sensitive medical records are completely isolated by our privacy firewall.",
    recommendedProducts
  };
}
