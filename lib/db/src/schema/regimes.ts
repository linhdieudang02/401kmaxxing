import { pgTable, serial, text, real, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const marketRegimesTable = pgTable("market_regimes", {
  id: serial("id").primaryKey(),
  date: text("date").notNull(),
  primaryRegime: text("primary_regime").notNull(),
  secondaryRegime: text("secondary_regime"),
  confidenceScore: real("confidence_score").notNull().default(0.5),
  explanation: text("explanation").notNull().default(""),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertMarketRegimeSchema = createInsertSchema(marketRegimesTable).omit({ id: true, createdAt: true });
export type InsertMarketRegime = z.infer<typeof insertMarketRegimeSchema>;
export type MarketRegime = typeof marketRegimesTable.$inferSelect;
