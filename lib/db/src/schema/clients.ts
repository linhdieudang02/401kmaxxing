import { pgTable, serial, text, real, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const riskProfileEnum = ["conservative", "moderate", "aggressive", "very_aggressive"] as const;
export const reportFrequencyEnum = ["weekly", "monthly", "quarterly"] as const;

export const clientsTable = pgTable("clients", {
  id: serial("id").primaryKey(),
  clerkUserId: text("clerk_user_id"),
  fullName: text("full_name").notNull(),
  email: text("email").notNull(),
  portfolioName: text("portfolio_name").notNull(),
  riskProfile: text("risk_profile").notNull().default("moderate"),
  riskAversionLambda: real("risk_aversion_lambda").notNull().default(3.0),
  rebalanceThreshold: real("rebalance_threshold").notNull().default(0.05),
  benchmark: text("benchmark").notNull().default("S&P 500"),
  reportFrequency: text("report_frequency").notNull().default("monthly"),
  activeStatus: boolean("active_status").notNull().default(true),
  emailNotifications: boolean("email_notifications").notNull().default(true),
  emailDigest: boolean("email_digest").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertClientSchema = createInsertSchema(clientsTable).omit({ id: true, createdAt: true });
export type InsertClient = z.infer<typeof insertClientSchema>;
export type Client = typeof clientsTable.$inferSelect;
