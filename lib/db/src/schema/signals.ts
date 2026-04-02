import { pgTable, serial, integer, real, text, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { clientsTable } from "./clients";
import { optimizationRunsTable } from "./optimizations";

export const rebalanceSignalsTable = pgTable("rebalance_signals", {
  id: serial("id").primaryKey(),
  clientId: integer("client_id").notNull().references(() => clientsTable.id, { onDelete: "cascade" }),
  runId: integer("run_id").references(() => optimizationRunsTable.id),
  signalDate: timestamp("signal_date").notNull().defaultNow(),
  signalType: text("signal_type").notNull().default("no_action"),
  driftScore: real("drift_score").notNull().default(0),
  requiresAction: boolean("requires_action").notNull().default(false),
  summaryText: text("summary_text").notNull().default(""),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const rebalanceTradesTable = pgTable("rebalance_trades", {
  id: serial("id").primaryKey(),
  signalId: integer("signal_id").notNull().references(() => rebalanceSignalsTable.id, { onDelete: "cascade" }),
  etfId: integer("etf_id").notNull(),
  currentWeight: real("current_weight").notNull().default(0),
  targetWeight: real("target_weight").notNull().default(0),
  weightDiff: real("weight_diff").notNull().default(0),
  actionType: text("action_type").notNull().default("hold"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertRebalanceSignalSchema = createInsertSchema(rebalanceSignalsTable).omit({ id: true, createdAt: true, signalDate: true });
export const insertRebalanceTradeSchema = createInsertSchema(rebalanceTradesTable).omit({ id: true, createdAt: true });
export type InsertRebalanceSignal = z.infer<typeof insertRebalanceSignalSchema>;
export type InsertRebalanceTrade = z.infer<typeof insertRebalanceTradeSchema>;
export type RebalanceSignal = typeof rebalanceSignalsTable.$inferSelect;
export type RebalanceTrade = typeof rebalanceTradesTable.$inferSelect;
