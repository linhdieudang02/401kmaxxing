import { pgTable, serial, integer, text, real, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { clientsTable } from "./clients";

export const backtestRunsTable = pgTable("backtest_runs", {
  id: serial("id").primaryKey(),
  clientId: integer("client_id").notNull().references(() => clientsTable.id, { onDelete: "cascade" }),
  portfolioName: text("portfolio_name").notNull(),
  startDate: text("start_date").notNull(),
  endDate: text("end_date").notNull(),
  initialValue: real("initial_value").notNull().default(100000),
  summary: jsonb("summary").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const backtestRegimePeriodsTable = pgTable("backtest_regime_periods", {
  id: serial("id").primaryKey(),
  runId: integer("run_id").notNull().references(() => backtestRunsTable.id, { onDelete: "cascade" }),
  regime: text("regime").notNull(),
  startDate: text("start_date").notNull(),
  endDate: text("end_date").notNull(),
  days: integer("days").notNull(),
  periodReturn: real("period_return").notNull(),
  benchmarkReturn: real("benchmark_return").notNull(),
  excessReturn: real("excess_return").notNull(),
  confidenceScore: real("confidence_score").notNull(),
  explanation: text("explanation").notNull(),
  allocation: jsonb("allocation").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const backtestDayPointsTable = pgTable("backtest_day_points", {
  id: serial("id").primaryKey(),
  runId: integer("run_id").notNull().references(() => backtestRunsTable.id, { onDelete: "cascade" }),
  date: text("date").notNull(),
  portfolioValue: real("portfolio_value").notNull(),
  benchmarkValue: real("benchmark_value").notNull(),
  regime: text("regime").notNull(),
  dailyReturn: real("daily_return").notNull(),
  benchmarkDailyReturn: real("benchmark_daily_return").notNull(),
  drawdown: real("drawdown").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const backtestAllocationsTable = pgTable("backtest_allocations", {
  id: serial("id").primaryKey(),
  runId: integer("run_id").notNull().references(() => backtestRunsTable.id, { onDelete: "cascade" }),
  regime: text("regime").notNull(),
  startDate: text("start_date").notNull(),
  weights: jsonb("weights").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertBacktestRunSchema = createInsertSchema(backtestRunsTable).omit({ id: true, createdAt: true });
export type InsertBacktestRun = z.infer<typeof insertBacktestRunSchema>;
export type BacktestRun = typeof backtestRunsTable.$inferSelect;
export type BacktestRegimePeriod = typeof backtestRegimePeriodsTable.$inferSelect;
export type BacktestDayPoint = typeof backtestDayPointsTable.$inferSelect;
export type BacktestAllocation = typeof backtestAllocationsTable.$inferSelect;
