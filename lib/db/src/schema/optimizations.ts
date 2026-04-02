import { pgTable, serial, integer, real, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { clientsTable } from "./clients";

export const optimizationRunsTable = pgTable("optimization_runs", {
  id: serial("id").primaryKey(),
  clientId: integer("client_id").notNull().references(() => clientsTable.id, { onDelete: "cascade" }),
  runDate: timestamp("run_date").notNull().defaultNow(),
  regimeName: text("regime_name").notNull(),
  expectedReturn: real("expected_return").notNull().default(0),
  expectedVolatility: real("expected_volatility").notNull().default(0),
  expectedSharpe: real("expected_sharpe").notNull().default(0),
  status: text("status").notNull().default("completed"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const optimizedWeightsTable = pgTable("optimized_weights", {
  id: serial("id").primaryKey(),
  runId: integer("run_id").notNull().references(() => optimizationRunsTable.id, { onDelete: "cascade" }),
  etfId: integer("etf_id").notNull(),
  targetWeight: real("target_weight").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertOptimizationRunSchema = createInsertSchema(optimizationRunsTable).omit({ id: true, createdAt: true, runDate: true });
export const insertOptimizedWeightSchema = createInsertSchema(optimizedWeightsTable).omit({ id: true, createdAt: true });
export type InsertOptimizationRun = z.infer<typeof insertOptimizationRunSchema>;
export type InsertOptimizedWeight = z.infer<typeof insertOptimizedWeightSchema>;
export type OptimizationRun = typeof optimizationRunsTable.$inferSelect;
export type OptimizedWeight = typeof optimizedWeightsTable.$inferSelect;
