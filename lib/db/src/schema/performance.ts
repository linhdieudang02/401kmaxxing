import { pgTable, serial, integer, real, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { clientsTable } from "./clients";

export const performanceSnapshotsTable = pgTable("performance_snapshots", {
  id: serial("id").primaryKey(),
  clientId: integer("client_id").notNull().references(() => clientsTable.id, { onDelete: "cascade" }),
  date: text("date").notNull(),
  portfolioValue: real("portfolio_value").notNull().default(0),
  dailyReturn: real("daily_return").notNull().default(0),
  cumulativeReturn: real("cumulative_return").notNull().default(0),
  volatilityRolling: real("volatility_rolling").notNull().default(0),
  drawdown: real("drawdown").notNull().default(0),
  benchmarkReturn: real("benchmark_return").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertPerformanceSnapshotSchema = createInsertSchema(performanceSnapshotsTable).omit({ id: true, createdAt: true });
export type InsertPerformanceSnapshot = z.infer<typeof insertPerformanceSnapshotSchema>;
export type PerformanceSnapshot = typeof performanceSnapshotsTable.$inferSelect;
