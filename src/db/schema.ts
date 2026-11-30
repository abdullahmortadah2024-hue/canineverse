import { pgTable, text, integer, real, boolean } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role", { enum: ["user", "provider", "verified_vet", "admin"] }).notNull().default("user"),
  subscriptionTier: text("subscription_tier", { enum: ["free", "plus", "pro"] }).notNull().default("free"),
  countryCode: text("country_code", { enum: ["GLOBAL", "YE", "SA", "AE", "EG", "US", "UK"] }).notNull().default("GLOBAL"),
  preferredLang: text("preferred_lang", { enum: ["ar", "en"] }).notNull().default("ar"),
  preferredTheme: text("preferred_theme", { enum: ["light", "dark"] }).notNull().default("light"),
  createdAt: text("created_at").notNull()
});

export const breeds = pgTable("breeds", {
  id: text("id").primaryKey(),
  apiSlug: text("api_slug").notNull(),
  nameAr: text("name_ar").notNull(),
  nameEn: text("name_en").notNull(),
  groupCode: text("group_code").notNull(),
  groupAr: text("group_ar").notNull(),
  recognitionStatus: text("recognition_status", {
    enum: ["official_akc_fci", "regional_heritage", "hybrid_designer"]
  }).notNull().default("official_akc_fci"),
  size: text("size", { enum: ["small", "medium", "large"] }).notNull(),
  category: text("category").notNull(),
  originAr: text("origin_ar").notNull(),
  originEn: text("origin_en").notNull(),
  lifespan: text("lifespan").notNull(),
  weightRange: text("weight_range").notNull(),
  heightRange: text("height_range").notNull(),
  exerciseMin: integer("exercise_min").notNull(),
  groomingHrs: real("grooming_hrs").notNull(),
  coatTypeAr: text("coat_type_ar").notNull(),
  costTier: text("cost_tier").notNull(),
  temperamentAr: text("temperament_ar").notNull(),
  descriptionAr: text("description_ar").notNull(),
  descriptionEn: text("description_en").notNull(),
  historyAr: text("history_ar").notNull(),
  careTipAr: text("care_tip_ar").notNull(),
  healthTestsAr: text("health_tests_ar").notNull(),
  sourcesJson: text("sources_json").notNull(),
  lastReviewedAt: text("last_reviewed_at").notNull(),
  ratingsJson: text("ratings_json").notNull(),
  compatibleJson: text("compatible_json").notNull(),
  imageUrl: text("image_url").notNull()
});

export const pets = pgTable("pets", {
  id: text("id").primaryKey(),
  ownerId: text("owner_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  breedId: text("breed_id"),
  name: text("name").notNull(),
  breedLabel: text("breed_label").notNull(),
  dob: text("dob").notNull(),
  weightKg: real("weight_kg").notNull(),
  microchip: text("microchip").notNull().default("—"),
  vetPhone: text("vet_phone").notNull().default("—"),
  avatarUrl: text("avatar_url").notNull(),
  personalityTag: text("personality_tag").notNull().default("المستكشف الودود"),
  qrPublicToken: text("qr_public_token").notNull().unique(),
  isLost: boolean("is_lost").notNull().default(false),
  lostLastSeen: text("lost_last_seen"),
  walkMinutesToday: integer("walk_minutes_today").notNull().default(0),
  createdAt: text("created_at").notNull()
});

export const weightLogs = pgTable("weight_logs", {
  id: text("id").primaryKey(),
  petId: text("pet_id").notNull().references(() => pets.id, { onDelete: "cascade" }),
  weightKg: real("weight_kg").notNull(),
  recordedAt: text("recorded_at").notNull(),
  note: text("note")
});

export const medicalRecords = pgTable("medical_records", {
  id: text("id").primaryKey(),
  petId: text("pet_id").notNull().references(() => pets.id, { onDelete: "cascade" }),
  recordType: text("record_type", { enum: ["vaccine", "visit", "medication", "allergy"] }).notNull().default("visit"),
  title: text("title").notNull(),
  notes: text("notes"),
  vetSignedBy: text("vet_signed_by"),
  recordedAt: text("recorded_at").notNull()
});

export const trainingProgress = pgTable("training_progress", {
  id: text("id").primaryKey(),
  petId: text("pet_id").notNull().references(() => pets.id, { onDelete: "cascade" }),
  stepId: text("step_id").notNull(),
  completed: boolean("completed").notNull().default(false),
  updatedAt: text("updated_at").notNull()
});

export const providers = pgTable("providers", {
  id: text("id").primaryKey(),
  userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  nameAr: text("name_ar").notNull(),
  role: text("role", { enum: ["trainer", "boarding", "walker", "groomer"] }).notNull(),
  roleAr: text("role_ar").notNull(),
  cityAr: text("city_ar").notNull(),
  pricePerUnit: integer("price_per_unit").notNull(),
  unitAr: text("unit_ar").notNull(),
  verificationStatus: text("verification_status", { enum: ["pending", "verified", "rejected"] }).notNull().default("pending"),
  licenseRef: text("license_ref"),
  bioAr: text("bio_ar").notNull(),
  badgesJson: text("badges_json").notNull()
});

export const trustVerifications = pgTable("trust_verifications", {
  id: text("id").primaryKey(),
  entityId: text("entity_id").notNull(),
  entityName: text("entity_name").notNull(),
  badgeType: text("badge_type", {
    enum: ["verified_vet", "verified_provider", "verified_shelter", "verified_seller"]
  }).notNull(),
  certificateRef: text("certificate_ref").notNull(),
  issuerAuthority: text("issuer_authority").notNull(),
  issuedAt: text("issued_at").notNull(),
  expiresAt: text("expires_at").notNull(),
  status: text("status", { enum: ["active", "expired", "revoked"] }).notNull().default("active")
});

export const bookings = pgTable("bookings", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  providerId: text("provider_id").notNull().references(() => providers.id, { onDelete: "cascade" }),
  petId: text("pet_id").references(() => pets.id, { onDelete: "set null" }),
  appointmentDate: text("appointment_date").notNull(),
  qty: integer("qty").notNull(),
  totalPrice: integer("total_price").notNull(),
  notes: text("notes").notNull(),
  status: text("status", { enum: ["pending", "confirmed", "completed", "cancelled"] }).notNull().default("pending"),
  createdAt: text("created_at").notNull()
});

export const adoptableDogs = pgTable("adoptable_dogs", {
  id: text("id").primaryKey(),
  nameAr: text("name_ar").notNull(),
  breedAr: text("breed_ar").notNull(),
  ageAr: text("age_ar").notNull(),
  genderAr: text("gender_ar").notNull(),
  size: text("size", { enum: ["small", "medium", "large"] }).notNull(),
  cityAr: text("city_ar").notNull(),
  vaccinated: boolean("vaccinated").notNull().default(true),
  neutered: boolean("neutered").notNull().default(false),
  goodWithKids: boolean("good_with_kids").notNull().default(true),
  goodWithCats: boolean("good_with_cats").notNull().default(false),
  storyAr: text("story_ar").notNull(),
  medicalNoteAr: text("medical_note_ar").notNull(),
  imageUrl: text("image_url").notNull(),
  status: text("status", { enum: ["available", "pending", "adopted"] }).notNull().default("available")
});

export const adoptionApplications = pgTable("adoption_applications", {
  id: text("id").primaryKey(),
  dogId: text("dog_id").notNull().references(() => adoptableDogs.id, { onDelete: "cascade" }),
  userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  applicantName: text("applicant_name").notNull(),
  applicantPhone: text("applicant_phone").notNull(),
  housingType: text("housing_type").notNull(),
  notes: text("notes").notNull(),
  status: text("status", { enum: ["submitted", "under_review", "approved", "declined"] }).notNull().default("submitted"),
  createdAt: text("created_at").notNull()
});

export const products = pgTable("products", {
  id: text("id").primaryKey(),
  nameAr: text("name_ar").notNull(),
  nameEn: text("name_en").notNull(),
  category: text("category").notNull(),
  brand: text("brand").notNull(),
  price: integer("price").notNull(),
  badgeAr: text("badge_ar").notNull(),
  specsAr: text("specs_ar").notNull(),
  descAr: text("desc_ar").notNull(),
  imageUrl: text("image_url").notNull(),
  stock: integer("stock").notNull().default(25)
});

export const orders = pgTable("orders", {
  id: text("id").primaryKey(),
  orderCode: text("order_code").notNull().unique(),
  userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  customerName: text("customer_name").notNull(),
  itemsJson: text("items_json").notNull(),
  subtotal: integer("subtotal").notNull(),
  discount: integer("discount").notNull(),
  total: integer("total").notNull(),
  couponCode: text("coupon_code"),
  status: text("status", { enum: ["pending_payment", "confirmed", "shipped", "cancelled"] }).notNull().default("confirmed"),
  createdAt: text("created_at").notNull()
});

export const invoices = pgTable("invoices", {
  id: text("id").primaryKey(),
  invoiceCode: text("invoice_code").notNull().unique(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  planId: text("plan_id", { enum: ["free", "plus", "pro", "support", "order", "booking"] }).notNull(),
  amountUsd: real("amount_usd").notNull(),
  currencyCode: text("currency_code").notNull(),
  localAmount: real("local_amount").notNull(),
  status: text("status", { enum: ["paid", "refunded", "pending"] }).notNull().default("paid"),
  refundReason: text("refund_reason"),
  createdAt: text("created_at").notNull()
});

export const notifications = pgTable("notifications", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  category: text("category", {
    enum: ["vaccine", "medication", "training", "lost_alert", "vet_share", "booking"]
  }).notNull(),
  titleAr: text("title_ar").notNull(),
  bodyAr: text("body_ar").notNull(),
  isRead: boolean("is_read").notNull().default(false),
  createdAt: text("created_at").notNull()
});

export const communityPosts = pgTable("community_posts", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  authorName: text("author_name").notNull(),
  petName: text("pet_name"),
  postType: text("post_type", { enum: ["story", "challenge_30", "lost_alert"] }).notNull().default("story"),
  title: text("title").notNull(),
  content: text("content").notNull(),
  cityAr: text("city_ar"),
  likesCount: integer("likes_count").notNull().default(0),
  createdAt: text("created_at").notNull()
});

export const moderationReports = pgTable("moderation_reports", {
  id: text("id").primaryKey(),
  reporterUserId: text("reporter_user_id").references(() => users.id, { onDelete: "set null" }),
  targetType: text("target_type", { enum: ["post", "provider", "adoption", "review"] }).notNull(),
  targetId: text("target_id").notNull(),
  reason: text("reason", {
    enum: ["fake_account", "adoption_fraud", "illegal_sale", "fake_review", "animal_harm"]
  }).notNull(),
  details: text("details").notNull(),
  status: text("status", { enum: ["open", "resolved_removed", "dismissed"] }).notNull().default("open"),
  createdAt: text("created_at").notNull()
});

export const aiEvalLogs = pgTable("ai_eval_logs", {
  id: text("id").primaryKey(),
  feature: text("feature", { enum: ["scanner", "companion", "behavior"] }).notNull(),
  modelVersion: text("model_version").notNull(),
  confidencePct: integer("confidence_pct").notNull(),
  abstained: boolean("abstained").notNull().default(false),
  latencyMs: integer("latency_ms").notNull(),
  estimatedCostUsd: real("estimated_cost_usd").notNull(),
  createdAt: text("created_at").notNull()
});

export const championshipEntries = pgTable("championship_entries", {
  id: text("id").primaryKey(),
  petId: text("pet_id").notNull().references(() => pets.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  petName: text("pet_name").notNull(),
  breedLabel: text("breed_label").notNull(),
  season: text("season").notNull(),
  category: text("category", { enum: ["photography", "obedience", "agility"] }).notNull(),
  titleAr: text("title_ar").notNull(),
  imageUrl: text("image_url").notNull(),
  votesCount: integer("votes_count").notNull().default(0),
  createdAt: text("created_at").notNull()
});

export const auditLogs = pgTable("audit_logs", {
  id: text("id").primaryKey(),
  actorUserId: text("actor_user_id"),
  actorRole: text("actor_role").notNull(),
  action: text("action").notNull(),
  targetType: text("target_type").notNull(),
  targetId: text("target_id").notNull(),
  detailsJson: text("details_json").notNull(),
  createdAt: text("created_at").notNull()
});

export const dogBaselineProfiles = pgTable("dog_baseline_profiles", {
  petId: text("pet_id").primaryKey().references(() => pets.id, { onDelete: "cascade" }),
  baselineWeightKg: real("baseline_weight_kg").notNull(),
  baselineActivityMin: integer("baseline_activity_min").notNull().default(40),
  digestionBaseline: text("digestion_baseline", { enum: ["normal", "sensitive", "variable"] }).notNull().default("normal"),
  socialThresholdMeters: integer("social_threshold_meters").notNull().default(5),
  temperamentNotes: text("temperament_notes"),
  researchConsent: boolean("research_consent").notNull().default(false),
  researchConsentAt: text("research_consent_at"),
  updatedAt: text("updated_at").notNull()
});

export const evidenceNodes = pgTable("evidence_nodes", {
  id: text("id").primaryKey(),
  petId: text("pet_id").notNull().references(() => pets.id, { onDelete: "cascade" }),
  domain: text("domain", { enum: ["behavior", "nutrition", "health", "training", "social", "environment"] }).notNull(),
  epistemicTier: text("epistemic_tier", { enum: ["observed", "inferred", "validated"] }).notNull(),
  sourceType: text("source_type", {
    enum: ["owner", "ai_behavior", "ai_companion", "verified_vet", "verified_provider", "measured_metric"]
  }).notNull(),
  sourceRefId: text("source_ref_id"),
  summaryAr: text("summary_ar").notNull(),
  contextJson: text("context_json").notNull().default("{}"),
  confidencePct: integer("confidence_pct").notNull().default(80),
  consentScope: text("consent_scope", { enum: ["private_care", "vet_shared", "anonymized_research"] }).notNull().default("private_care"),
  revisionNumber: integer("revision_number").notNull().default(1),
  supersededByNodeId: text("superseded_by_node_id"),
  createdByUserId: text("created_by_user_id"),
  createdAt: text("created_at").notNull()
});

export const evidenceRelations = pgTable("evidence_relations", {
  id: text("id").primaryKey(),
  petId: text("pet_id").notNull().references(() => pets.id, { onDelete: "cascade" }),
  fromNodeId: text("from_node_id").notNull().references(() => evidenceNodes.id, { onDelete: "cascade" }),
  toNodeId: text("to_node_id").notNull().references(() => evidenceNodes.id, { onDelete: "cascade" }),
  relationType: text("relation_type", { enum: ["precedes", "triggers", "confounds", "supports", "contradicts"] }).notNull(),
  noteAr: text("note_ar"),
  createdAt: text("created_at").notNull()
});

export const careExperiments = pgTable("care_experiments", {
  id: text("id").primaryKey(),
  petId: text("pet_id").notNull().references(() => pets.id, { onDelete: "cascade" }),
  ownerUserId: text("owner_user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  category: text("category", {
    enum: ["food_change", "training_protocol", "behavior_desensitization", "environment_shift", "social_intro"]
  }).notNull(),
  titleAr: text("title_ar").notNull(),
  hypothesisAr: text("hypothesis_ar").notNull(),
  interventionAr: text("intervention_ar").notNull(),
  linkedEvidenceNodeId: text("linked_evidence_node_id").references(() => evidenceNodes.id, { onDelete: "set null" }),
  cohortPriorRef: text("cohort_prior_ref"),
  confoundersJson: text("confounders_json").notNull().default("[]"),
  durationDays: integer("duration_days").notNull().default(14),
  status: text("status", { enum: ["active", "completed", "inconclusive", "stopped"] }).notNull().default("active"),
  startedAt: text("started_at").notNull(),
  updatedAt: text("updated_at").notNull()
});

export const experimentObservations = pgTable("experiment_observations", {
  id: text("id").primaryKey(),
  experimentId: text("experiment_id").notNull().references(() => careExperiments.id, { onDelete: "cascade" }),
  petId: text("pet_id").notNull().references(() => pets.id, { onDelete: "cascade" }),
  phase: text("phase", { enum: ["baseline_pre", "mid_check", "post_outcome"] }).notNull(),
  metricLabelAr: text("metric_label_ar").notNull(),
  scoreScale1To10: integer("score_scale_1_to_10").notNull(),
  notesAr: text("notes_ar").notNull(),
  sourceType: text("source_type", { enum: ["owner", "verified_vet", "verified_provider"] }).notNull().default("owner"),
  observedAt: text("observed_at").notNull()
});

export const outcomeAssessments = pgTable("outcome_assessments", {
  id: text("id").primaryKey(),
  experimentId: text("experiment_id").notNull().references(() => careExperiments.id, { onDelete: "cascade" }),
  petId: text("pet_id").notNull().references(() => pets.id, { onDelete: "cascade" }),
  outcomeStatus: text("outcome_status", { enum: ["improved", "unchanged", "worsened", "inconclusive"] }).notNull(),
  causalConfidence: text("causal_confidence", {
    enum: ["low_confounded", "moderate_correlational", "high_repeated_validated"]
  }).notNull(),
  promotedTier: text("promoted_tier", { enum: ["observed", "validated"] }).notNull().default("observed"),
  deltaScore: real("delta_score").notNull().default(0),
  confoundersDetectedCount: integer("confounders_detected_count").notNull().default(0),
  summaryAr: text("summary_ar").notNull(),
  assessedByRole: text("assessed_by_role").notNull(),
  assessedAt: text("assessed_at").notNull()
});

export const pushSubscriptions = pgTable("push_subscriptions", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  endpoint: text("endpoint").notNull().unique(),
  p256dh: text("p256dh").notNull(),
  auth: text("auth").notNull(),
  createdAt: text("created_at").notNull()
});

export const supportRequests = pgTable("support_requests", {
  id: text("id").primaryKey(),
  userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  email: text("email").notNull(),
  topic: text("topic", { enum: ["privacy", "medical_feedback", "billing_refund", "general"] }).notNull(),
  message: text("message").notNull(),
  status: text("status", { enum: ["open", "reviewed"] }).notNull().default("open"),
  createdAt: text("created_at").notNull()
});
