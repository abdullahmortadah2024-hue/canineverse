// Production Cloud PostgreSQL Mirror Schema (Ready for Cloud Migration Stage)
import { pgTable, text, integer, real, boolean, timestamp } from "drizzle-orm/pg-core";

export const pgUsers = pgTable("users", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull().default("user"),
  subscriptionTier: text("subscription_tier").notNull().default("free"),
  countryCode: text("country_code").notNull().default("SA"),
  createdAt: timestamp("created_at").defaultNow().notNull()
});

export const pgPets = pgTable("pets", {
  id: text("id").primaryKey(),
  ownerId: text("owner_id").notNull().references(() => pgUsers.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  breedLabel: text("breed_label").notNull(),
  dob: text("dob").notNull(),
  weightKg: real("weight_kg").notNull(),
  qrPublicToken: text("qr_public_token").notNull().unique(),
  isLost: boolean("is_lost").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull()
});

export const pgInvoices = pgTable("invoices", {
  id: text("id").primaryKey(),
  invoiceCode: text("invoice_code").notNull().unique(),
  userId: text("user_id").notNull().references(() => pgUsers.id, { onDelete: "cascade" }),
  planId: text("plan_id").notNull(),
  amountUsd: real("amount_usd").notNull(),
  currencyCode: text("currency_code").notNull(),
  status: text("status").notNull().default("paid"),
  createdAt: timestamp("created_at").defaultNow().notNull()
});

export const pgEvidenceNodes = pgTable("evidence_nodes", {
  id: text("id").primaryKey(),
  petId: text("pet_id").notNull().references(() => pgPets.id, { onDelete: "cascade" }),
  domain: text("domain").notNull(),
  epistemicTier: text("epistemic_tier").notNull(),
  sourceType: text("source_type").notNull(),
  summaryAr: text("summary_ar").notNull(),
  confidencePct: integer("confidence_pct").notNull().default(80),
  consentScope: text("consent_scope").notNull().default("private_care"),
  createdAt: timestamp("created_at").defaultNow().notNull()
});

export const pgCareExperiments = pgTable("care_experiments", {
  id: text("id").primaryKey(),
  petId: text("pet_id").notNull().references(() => pgPets.id, { onDelete: "cascade" }),
  category: text("category").notNull(),
  titleAr: text("title_ar").notNull(),
  hypothesisAr: text("hypothesis_ar").notNull(),
  interventionAr: text("intervention_ar").notNull(),
  confoundersJson: text("confounders_json").notNull().default("[]"),
  status: text("status").notNull().default("active"),
  startedAt: timestamp("started_at").defaultNow().notNull()
});
