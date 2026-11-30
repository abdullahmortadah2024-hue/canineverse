import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { count } from "drizzle-orm";
import { db } from "./index";
import {
  users,
  breeds,
  providers,
  adoptableDogs,
  products,
  pets,
  weightLogs,
  medicalRecords,
  communityPosts,
  auditLogs,
  trustVerifications,
  championshipEntries,
  aiEvalLogs,
  moderationReports,
  dogBaselineProfiles,
  evidenceNodes,
  evidenceRelations,
  careExperiments,
  experimentObservations,
  outcomeAssessments
} from "./schema";
import { INITIAL_BREEDS } from "../modules/breeds/data";

let seededCachePromise: Promise<void> | null = null;

export async function ensureDatabaseSeeded() {
  if (!seededCachePromise) {
    seededCachePromise = runSeedOnce().catch((err) => {
      seededCachePromise = null;
      throw err;
    });
  }
  return seededCachePromise;
}

async function runSeedOnce() {
  const [breedCountRow] = await db.select({ value: count() }).from(breeds);
  const existingUsersQuick = await db.select({ id: users.id }).from(users).limit(1);
  if (Number(breedCountRow?.value || 0) >= INITIAL_BREEDS.length && existingUsersQuick.length > 0) {
    return;
  }

  for (const b of INITIAL_BREEDS) {
    await db
      .insert(breeds)
      .values({
        id: b.id,
        apiSlug: b.apiSlug,
        nameAr: b.nameAr,
        nameEn: b.nameEn,
        groupCode: b.groupCode,
        groupAr: b.groupAr,
        recognitionStatus: b.recognitionStatus,
        size: b.size,
        category: b.category,
        originAr: b.originAr,
        originEn: b.originEn,
        lifespan: b.lifespan,
        weightRange: b.weightRange,
        heightRange: b.heightRange,
        exerciseMin: b.exerciseMin,
        groomingHrs: b.groomingHrs,
        coatTypeAr: b.coatTypeAr,
        costTier: b.costTier,
        temperamentAr: b.temperamentAr,
        descriptionAr: b.descriptionAr,
        descriptionEn: b.descriptionEn,
        historyAr: b.historyAr,
        careTipAr: b.careTipAr,
        healthTestsAr: b.healthTestsAr,
        sourcesJson: JSON.stringify(b.sources),
        lastReviewedAt: b.lastReviewedAt,
        ratingsJson: JSON.stringify(b.ratings),
        compatibleJson: JSON.stringify(b.compatible),
        imageUrl: b.imageUrl
      })
      .onConflictDoUpdate({ target: breeds.id, set: { imageUrl: b.imageUrl } });
  }

  const existingUsers = await db.select().from(users).limit(1);
  const now = new Date().toISOString();

  if (existingUsers.length === 0) {
    // Never ship a predictable public password in production: use env override or cryptographic random lock.
    const allowDemo = process.env.ALLOW_DEMO_ACCOUNTS === "true" && Boolean(process.env.SEED_DEMO_PASSWORD);
    const adminPassword = process.env.ADMIN_BOOTSTRAP_PASSWORD || crypto.randomBytes(24).toString("base64url");
    const lockedRandomPassword = () => crypto.randomBytes(32).toString("base64url");
    const adminPassHash = await bcrypt.hash(adminPassword, 12);
    const vetPassHash = await bcrypt.hash(allowDemo ? process.env.SEED_DEMO_PASSWORD! : lockedRandomPassword(), 12);
    const demoPassHash = await bcrypt.hash(allowDemo ? process.env.SEED_DEMO_PASSWORD! : lockedRandomPassword(), 12);

  await db.insert(users).values([
    {
      id: "usr-admin",
      name: "إدارة المنصة",
      email: "admin@canineverse.app",
      passwordHash: adminPassHash,
      role: "admin",
      subscriptionTier: "pro",
      preferredLang: "ar",
      preferredTheme: "light",
      createdAt: now
    },
    {
      id: "usr-vet",
      name: "د. سلمى البيطرية",
      email: "vet@canineverse.app",
      passwordHash: vetPassHash,
      role: "verified_vet",
      subscriptionTier: "pro",
      preferredLang: "ar",
      preferredTheme: "light",
      createdAt: now
    },
    {
      id: "usr-demo-owner",
      name: "فيصل (ملف عينة مرجعي)",
      email: "demo@canineverse.app",
      passwordHash: demoPassHash,
      role: "user",
      subscriptionTier: "plus",
      preferredLang: "ar",
      preferredTheme: "light",
      createdAt: now
    }
  ]);

  await db.insert(providers).values([
    {
      id: "prov-1",
      userId: null,
      nameAr: "أكاديمية طارق السلوكية",
      role: "trainer",
      roleAr: "تدريب وتعديل سلوك",
      cityAr: "الرياض",
      pricePerUnit: 220,
      unitAr: "للساعة",
      verificationStatus: "verified",
      licenseRef: "CPDT-SA-1042",
      bioAr: "تدريب بالتعزيز الإيجابي، علاج قلق الانفصال، وتأهيل الاستدعاء الموثوق.",
      badgesJson: JSON.stringify(["معتمد بالتوثيق", "جلسات منزلية"])
    },
    {
      id: "prov-2",
      userId: null,
      nameAr: "منزل سارة للاستضافة المنزلية",
      role: "boarding",
      roleAr: "استضافة منزلية بدون أقفاص",
      cityAr: "جدة",
      pricePerUnit: 145,
      unitAr: "لليلة",
      verificationStatus: "verified",
      licenseRef: "VET-HOST-229",
      bioAr: "فناء مسوّر بالكامل واستقبال كلبين بحد أقصى مع تحديثات مصورة.",
      badgesJson: JSON.stringify(["فناء مسور", "بدون أقفاص"])
    },
    {
      id: "prov-3",
      userId: null,
      nameAr: "عيادة وسبا فراء ناعم المتنقل",
      role: "groomer",
      roleAr: "حلاقة وعناية متنقلة",
      cityAr: "دبي",
      pricePerUnit: 185,
      unitAr: "لباقة العناية",
      verificationStatus: "pending",
      licenseRef: "PENDING-DOC",
      bioAr: "وحدة عناية متنقلة مجهزة بشامبو طبي وتقليم أظافر هادئ.",
      badgesJson: JSON.stringify(["قيد المراجعة الإدارية"])
    },
    {
      id: "prov-4",
      userId: null,
      nameAr: "عيادة صنعاء المرجعية للرعاية البيطرية",
      role: "trainer",
      roleAr: "فحص وتوجيه بيطري وتأهيل",
      cityAr: "صنعاء",
      pricePerUnit: 150,
      unitAr: "للجلسة",
      verificationStatus: "verified",
      licenseRef: "YE-VET-SAN-2026",
      bioAr: "متابعة التطعيمات الأساسية والوقاية من الطفيليات وإرشاد التنقل المحلي في صنعاء وعدن.",
      badgesJson: JSON.stringify(["عيادة موثوقة", "تغطية صنعاء وعدن"])
    }
  ]);

  await db.insert(adoptableDogs).values([
    {
      id: "adopt-1",
      nameAr: "كوكو (Coco)",
      breedAr: "جولدن دوودل مكس",
      ageAr: "سنة و4 أشهر",
      genderAr: "أنثى",
      size: "medium",
      cityAr: "الرياض",
      vaccinated: true,
      neutered: true,
      goodWithKids: true,
      goodWithCats: true,
      storyAr: "هادئة داخل المنزل ومتدربة على المشي بالمقود دون شد.",
      medicalNoteAr: "ملف التطعيمات مكتمل وموقّع بيطرياً.",
      imageUrl: "/breeds/goldendoodle-mix.jpg",
      status: "available"
    },
    {
      id: "adopt-2",
      nameAr: "سهيل (Suhail)",
      breedAr: "سلوقي صحراوي أصيل",
      ageAr: "سنتان",
      genderAr: "ذكر",
      size: "large",
      cityAr: "أبوظبي",
      vaccinated: true,
      neutered: true,
      goodWithKids: true,
      goodWithCats: false,
      storyAr: "سلوقي أصيل هادئ بالمنزل ومحترف ركض في الساحات المسورة.",
      medicalNoteAr: "فحص دم وطفيليات سلبي + شريحة مسجلة.",
      imageUrl: "/breeds/saluki.jpg",
      status: "available"
    }
  ]);

  await db.insert(products).values([
    {
      id: "prod-1",
      nameAr: "طعام جاف متوازن بالسلمون والأرز (11.4 كجم)",
      nameEn: "Balanced Salmon & Rice Dry Kibble (11.4kg)",
      category: "food",
      brand: "CanineNutrition",
      price: 345,
      badgeAr: "تغذية متكاملة",
      specsAr: "365 سعرة/100جم · غني بأوميغا 3 · خالٍ من الملونات",
      descAr: "غذاء متوازن مصمم لدعم صحة الجلد والمفاصل والعضلات.",
      imageUrl: "https://images.unsplash.com/photo-1589924691995-400dc9ecc119?auto=format&fit=crop&w=700&q=80",
      stock: 18
    },
    {
      id: "prod-2",
      nameAr: "بطاقة طوق Pawprint QR للطوارئ والمفقودات",
      nameEn: "Pawprint QR Lost-Dog Smart Tag",
      category: "tech",
      brand: "Canineverse Gear",
      price: 75,
      badgeAr: "حماية المفقودات",
      specsAr: "ستانلس ستيل مقاوم للصدأ · رمز QR مرتبط بالسجل دون كشف رقمك",
      descAr: "بطاقة ذكية على الطوق تعرض صفحة طوارئ آمنة وإرسال تنبيه فوري للمالك.",
      imageUrl: "https://images.unsplash.com/photo-1601758124510-52d02ddb7cbd?auto=format&fit=crop&w=700&q=80",
      stock: 42
    },
    {
      id: "prod-3",
      nameAr: "صديرة مشي مانعة للشد (Front-Clip Harness)",
      nameEn: "Ergonomic Front-Clip No-Pull Harness",
      category: "training",
      brand: "Canineverse Gear",
      price: 139,
      badgeAr: "حماية القصبة الهوائية",
      specsAr: "حلقة أمامية · بطانة مهواة · عواكس ليلية",
      descAr: "توزع الضغط على الصدر بدلاً من الرقبة وتساعد في تدريب المشي دون شد.",
      imageUrl: "https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=700&q=80",
      stock: 25
    }
  ]);

  await db.insert(pets).values({
    id: "pet-demo-saluki",
    ownerId: "usr-demo-owner",
    breedId: "saluki",
    name: "صقر (ملف عينة مرجعي)",
    breedLabel: "السلوقي العربي",
    dob: "2024-06-15",
    weightKg: 21.8,
    microchip: "900-118-2044",
    vetPhone: "9200-00123",
    avatarUrl: "/breeds/saluki.jpg",
    personalityTag: "العدّاء النبيل الهادئ",
    qrPublicToken: "qr-saqr-demo-2026",
    isLost: false,
    lostLastSeen: null,
    walkMinutesToday: 45,
    createdAt: now
  });

  await db.insert(weightLogs).values([
    { id: "wl-1", petId: "pet-demo-saluki", weightKg: 18.5, recordedAt: "2025-11-01", note: "بداية المتابعة" },
    { id: "wl-2", petId: "pet-demo-saluki", weightKg: 20.4, recordedAt: "2026-04-01", note: "نمو طبيعي" },
    { id: "wl-3", petId: "pet-demo-saluki", weightKg: 21.8, recordedAt: "2026-11-01", note: "الوزن المثالي" }
  ]);

  await db.insert(medicalRecords).values([
    {
      id: "mr-1",
      petId: "pet-demo-saluki",
      recordType: "vaccine",
      title: "سجل مراجعة التطعيمات: DHPP (التعزيز كل 3 سنوات عادةً) والليبتوسبيرا (تقييم سنوي)",
      notes: "تذكير يراجعه الطبيب البيطري بحسب التاريخ الصحي والمنتج المعتمد ولوائح البلد (AAHA 2024)",
      vetSignedBy: "د. سلمى البيطرية",
      recordedAt: "2026-06-20"
    },
    {
      id: "mr-2",
      petId: "pet-demo-saluki",
      recordType: "medication",
      title: "الوقاية الشهرية من القراد والديدان",
      notes: "جرعة متناسبة مع 20-25 كجم",
      vetSignedBy: "د. سلمى البيطرية",
      recordedAt: "2026-11-05"
    }
  ]);

  await db.insert(communityPosts).values([
    {
      id: "post-1",
      userId: "usr-demo-owner",
      authorName: "فيصل",
      petName: "صقر",
      postType: "challenge_30",
      title: "اليوم 14 في تحدي الـ 30 يوماً — الاستدعاء الموثوق!",
      content: "تمكن صقر أخيراً من الاستجابة لأمر الاستدعاء من مسافة 10 أمتار باستخدام الـ Clicker والمكافآت عالية القيمة.",
      cityAr: "الرياض",
      likesCount: 24,
      createdAt: now
    },
    {
      id: "post-2",
      userId: "usr-vet",
      authorName: "د. سلمى البيطرية",
      petName: null,
      postType: "story",
      title: "تنبيه صيفي: حماية كفوف الكلاب من حرارة الأسفلت",
      content: "اختبر حرارة الأرض بظهر يدك لمدة 5 ثوانٍ قبل المشي مع كلبك؛ النزهات في الخليج تكون فجراً أو بعد الغروب فقط.",
      cityAr: "جدة",
      likesCount: 58,
      createdAt: now
    }
  ]);

    await db.insert(auditLogs).values({
      id: "aud-1",
      actorUserId: "usr-admin",
      actorRole: "admin",
      action: "SEED_INITIALIZED",
      targetType: "system",
      targetId: "canineverse-db",
      detailsJson: JSON.stringify({ seededBreeds: INITIAL_BREEDS.length }),
      createdAt: now
    });
  }

  await db
    .insert(trustVerifications)
    .values([
      {
        id: "tv-vet-salma",
        entityId: "usr-vet",
        entityName: "د. سلمى البيطرية — عيادة النخبة",
        badgeType: "verified_vet",
        certificateRef: "VET-SA-2026-8841",
        issuerAuthority: "وزارة البيئة والمياه والزراعة",
        issuedAt: "2026-01-10",
        expiresAt: "2027-01-10",
        status: "active"
      },
      {
        id: "tv-prov-1",
        entityId: "prov-1",
        entityName: "أكاديمية الفهد للتدريب الإيجابي",
        badgeType: "verified_provider",
        certificateRef: "CCPDT-KSA-4092",
        issuerAuthority: "Canineverse Trust Council",
        issuedAt: "2026-02-01",
        expiresAt: "2027-02-01",
        status: "active"
      },
      {
        id: "tv-shelter-1",
        entityId: "shelter-riyadh",
        entityName: "مأوى رحمة للإنقاذ والتبني",
        badgeType: "verified_shelter",
        certificateRef: "SHLT-RYD-1120",
        issuerAuthority: "هيئة الرفق بالحيوان",
        issuedAt: "2025-12-01",
        expiresAt: "2026-12-30",
        status: "active"
      },
      {
        id: "tv-seller-1",
        entityId: "seller-nutrition",
        entityName: "متجر أوريغين ومستلزمات العناية الموثوق",
        badgeType: "verified_seller",
        certificateRef: "COMM-SA-7731",
        issuerAuthority: "المركز السعودي للأعمال",
        issuedAt: "2026-03-01",
        expiresAt: "2027-03-01",
        status: "active"
      }
    ])
    .onConflictDoNothing();

  await db
    .insert(championshipEntries)
    .values([
      {
        id: "champ-seed-1",
        petId: "pet-demo-saluki",
        userId: "usr-demo-owner",
        petName: "صقر (ملف تجريبي)",
        breedLabel: "السلوقي العربي",
        season: "2026-Q4",
        category: "agility",
        titleAr: "انطلاقة الرمال الذهبية بسرعة 62 كم/س",
        imageUrl: "https://images.unsplash.com/photo-1598133894008-61f7fdb8cc3a?auto=format&fit=crop&w=600&q=80",
        votesCount: 42,
        createdAt: now
      },
      {
        id: "champ-seed-2",
        petId: "pet-demo-saluki",
        userId: "usr-demo-owner",
        petName: "صقر (ملف تجريبي)",
        breedLabel: "السلوقي العربي",
        season: "2026-Q4",
        category: "photography",
        titleAr: "بورتريه الغروب الصحراوي بالثوب التراثي",
        imageUrl: "https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?auto=format&fit=crop&w=600&q=80",
        votesCount: 31,
        createdAt: now
      }
    ])
    .onConflictDoNothing();

  await db
    .insert(aiEvalLogs)
    .values([
      {
        id: "eval-seed-1",
        feature: "scanner",
        modelVersion: "canineverse-scanner-v2.1",
        confidencePct: 86,
        abstained: false,
        latencyMs: 38,
        estimatedCostUsd: 0.0002,
        createdAt: now
      },
      {
        id: "eval-seed-2",
        feature: "scanner",
        modelVersion: "canineverse-scanner-v2.1",
        confidencePct: 44,
        abstained: true,
        latencyMs: 22,
        estimatedCostUsd: 0.0001,
        createdAt: now
      },
      {
        id: "eval-seed-3",
        feature: "companion",
        modelVersion: "grounded-rules-v2",
        confidencePct: 95,
        abstained: false,
        latencyMs: 14,
        estimatedCostUsd: 0.0001,
        createdAt: now
      }
    ])
    .onConflictDoNothing();

  await db
    .insert(moderationReports)
    .values([
      {
        id: "rep-seed-1",
        reporterUserId: "usr-demo-owner",
        targetType: "post",
        targetId: "post-demo-check",
        reason: "fake_review",
        details: "نموذج بلاغ مبدئي لفحص طابور الحماية ضد المراجعات الوهمية في لوحة الإدارة.",
        status: "open",
        createdAt: now
      }
    ])
    .onConflictDoNothing();

  // Seed Intelligence Core (Closed-Loop Evidence Graph + Cross-Dog Research Cohort)
  await db
    .insert(pets)
    .values({
      id: "pet-cohort-saluki",
      ownerId: "usr-vet",
      breedId: "saluki",
      name: "سهم (ملف بحثي متطوع)",
      breedLabel: "السلوقي العربي",
      dob: "2023-08-10",
      weightKg: 22.5,
      microchip: "900-118-9940",
      vetPhone: "9200-00123",
      avatarUrl: "/breeds/saluki.jpg",
      personalityTag: "الهادئ الرياضي",
      qrPublicToken: "qr-sahm-cohort-2026",
      isLost: false,
      lostLastSeen: null,
      walkMinutesToday: 60,
      createdAt: now
    })
    .onConflictDoNothing();

  await db
    .insert(dogBaselineProfiles)
    .values([
      {
        petId: "pet-demo-saluki",
        baselineWeightKg: 21.8,
        baselineActivityMin: 45,
        digestionBaseline: "normal",
        socialThresholdMeters: 5,
        temperamentNotes: "متزن بالمنزل، يتحفز عند رؤية القطط أو الكلاب سريعة الحركة",
        researchConsent: true,
        researchConsentAt: now,
        updatedAt: now
      },
      {
        petId: "pet-cohort-saluki",
        baselineWeightKg: 22.5,
        baselineActivityMin: 55,
        digestionBaseline: "sensitive",
        socialThresholdMeters: 6,
        temperamentNotes: "استجابة ممتازة لروتين التدرج المكاني",
        researchConsent: true,
        researchConsentAt: now,
        updatedAt: now
      }
    ])
    .onConflictDoNothing();

  await db
    .insert(evidenceNodes)
    .values([
      {
        id: "ev-seed-1",
        petId: "pet-demo-saluki",
        domain: "behavior",
        epistemicTier: "observed",
        sourceType: "owner",
        sourceRefId: null,
        summaryAr: "ملاحظة المالك: شدّ المقود عند رؤية كلب آخر من مسافة أقل من 6 أمتار في الحديقة.",
        contextJson: JSON.stringify({ distanceMeters: 5, environment: "حديقة مفتوحة" }),
        confidencePct: 92,
        consentScope: "private_care",
        revisionNumber: 1,
        supersededByNodeId: null,
        createdByUserId: "usr-demo-owner",
        createdAt: now
      },
      {
        id: "ev-seed-2",
        petId: "pet-demo-saluki",
        domain: "behavior",
        epistemicTier: "inferred",
        sourceType: "ai_behavior",
        sourceRefId: "eval-seed-3",
        summaryAr: "استنتاج AI: احتمال ارتفاع استثارة المطاردة البصرية؛ يُنصح ببروتوكول المسافة المتدرجة قبل الاستنتاج النهائي.",
        contextJson: JSON.stringify({ model: "canineverse-behavior-v2.0" }),
        confidencePct: 78,
        consentScope: "private_care",
        revisionNumber: 1,
        supersededByNodeId: null,
        createdByUserId: "usr-demo-owner",
        createdAt: now
      },
      {
        id: "ev-seed-3",
        petId: "pet-demo-saluki",
        domain: "nutrition",
        epistemicTier: "validated",
        sourceType: "verified_vet",
        sourceRefId: "mr-1",
        summaryAr: "مراجعة د. سلمى: ثبات وزن 21.8 كجم وهضم مستقر على تقسيم الوجبة مرتين يومياً دون عوامل متداخلة.",
        contextJson: JSON.stringify({ weightKg: 21.8 }),
        confidencePct: 96,
        consentScope: "vet_shared",
        revisionNumber: 1,
        supersededByNodeId: null,
        createdByUserId: "usr-vet",
        createdAt: now
      }
    ])
    .onConflictDoNothing();

  await db
    .insert(evidenceRelations)
    .values({
      id: "rel-seed-1",
      petId: "pet-demo-saluki",
      fromNodeId: "ev-seed-1",
      toNodeId: "ev-seed-2",
      relationType: "triggers",
      noteAr: "الملاحظة السلوكية استدعت فرضية AI التمهيدية.",
      createdAt: now
    })
    .onConflictDoNothing();

  await db
    .insert(careExperiments)
    .values([
      {
        id: "exp-seed-cohort-1",
        petId: "pet-cohort-saluki",
        ownerUserId: "usr-vet",
        category: "behavior_desensitization",
        titleAr: "المشي الموازي المتدرج على مسافة 8 أمتار لسلوقي نشط",
        hypothesisAr: "زيادة مسافة البدء إلى 8 أمتار تقلل شدّ المقود خلال 14 يوماً.",
        interventionAr: "تطبيق جلستي مشي متدرج يومياً بمسافة تبدأ من 8 أمتار مع مكافأة النظرة الهادئة.",
        linkedEvidenceNodeId: null,
        cohortPriorRef: null,
        confoundersJson: "[]",
        durationDays: 14,
        status: "completed",
        startedAt: now,
        updatedAt: now
      },
      {
        id: "exp-seed-demo-active",
        petId: "pet-demo-saluki",
        ownerUserId: "usr-demo-owner",
        category: "food_change",
        titleAr: "مراقبة طاقة الهضم مع تقسيم البروتين إلى وجبتين متساويتين",
        hypothesisAr: "تقسيم الوجبة يثبت نشاط ما بعد الظهر دون انتفاخ.",
        interventionAr: "50% صباحاً (7:00) و50% مساءً (18:30) لمدة 14 يوماً.",
        linkedEvidenceNodeId: "ev-seed-3",
        cohortPriorRef: null,
        confoundersJson: "[]",
        durationDays: 14,
        status: "active",
        startedAt: now,
        updatedAt: now
      }
    ])
    .onConflictDoNothing();

  await db
    .insert(experimentObservations)
    .values([
      {
        id: "obs-seed-1",
        experimentId: "exp-seed-cohort-1",
        petId: "pet-cohort-saluki",
        phase: "baseline_pre",
        metricLabelAr: "هدوء المقود عند رؤية كلب",
        scoreScale1To10: 4,
        notesAr: "شدّ واضح قبل البدء",
        sourceType: "verified_vet",
        observedAt: now
      },
      {
        id: "obs-seed-2",
        experimentId: "exp-seed-cohort-1",
        petId: "pet-cohort-saluki",
        phase: "post_outcome",
        metricLabelAr: "هدوء المقود عند رؤية كلب",
        scoreScale1To10: 8,
        notesAr: "التزام ثابت بالمسافة",
        sourceType: "verified_vet",
        observedAt: now
      },
      {
        id: "obs-seed-3",
        experimentId: "exp-seed-cohort-1",
        petId: "pet-cohort-saluki",
        phase: "post_outcome",
        metricLabelAr: "هدوء المقود بعد 14 يوماً",
        scoreScale1To10: 9,
        notesAr: "تحسن متكرر مؤكد دون عوامل متداخلة",
        sourceType: "verified_vet",
        observedAt: now
      },
      {
        id: "obs-seed-4",
        experimentId: "exp-seed-demo-active",
        petId: "pet-demo-saluki",
        phase: "baseline_pre",
        metricLabelAr: "استقرار الهضم والطاقة",
        scoreScale1To10: 6,
        notesAr: "القياس المبدئي",
        sourceType: "owner",
        observedAt: now
      }
    ])
    .onConflictDoNothing();

  await db
    .insert(outcomeAssessments)
    .values({
      id: "out-seed-cohort-1",
      experimentId: "exp-seed-cohort-1",
      petId: "pet-cohort-saluki",
      outcomeStatus: "improved",
      causalConfidence: "high_repeated_validated",
      promotedTier: "validated",
      deltaScore: 4.5,
      confoundersDetectedCount: 0,
      summaryAr: "تحسن موثق (+4.5) بعد قياسين متكررين ودون عوامل متداخلة.",
      assessedByRole: "verified_vet",
      assessedAt: now
    })
    .onConflictDoNothing();
}

if (require.main === module) {
  ensureDatabaseSeeded()
    .then(() => {
      console.log("Database seeded successfully.");
      process.exit(0);
    })
    .catch((err) => {
      console.error("Seed error:", err);
      process.exit(1);
    });
}
