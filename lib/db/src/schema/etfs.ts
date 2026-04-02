import { pgTable, serial, text, real, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const etfsTable = pgTable("etfs", {
  id: serial("id").primaryKey(),
  ticker: text("ticker").notNull().unique(),
  name: text("name").notNull(),
  assetClass: text("asset_class").notNull(),
  subAssetClass: text("sub_asset_class"),
  expenseRatio: real("expense_ratio").notNull().default(0),
  region: text("region"),
  style: text("style"),
  durationBucket: text("duration_bucket"),
  inflationSensitiveFlag: boolean("inflation_sensitive_flag").notNull().default(false),
  defensiveFlag: boolean("defensive_flag").notNull().default(false),
  activeStatus: boolean("active_status").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertEtfSchema = createInsertSchema(etfsTable).omit({ id: true, createdAt: true });
export type InsertEtf = z.infer<typeof insertEtfSchema>;
export type Etf = typeof etfsTable.$inferSelect;
