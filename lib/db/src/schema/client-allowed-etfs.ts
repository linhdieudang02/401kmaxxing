import { pgTable, serial, integer, real, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { clientsTable } from "./clients";
import { etfsTable } from "./etfs";

export const clientAllowedEtfsTable = pgTable("client_allowed_etfs", {
  id: serial("id").primaryKey(),
  clientId: integer("client_id").notNull().references(() => clientsTable.id, { onDelete: "cascade" }),
  etfId: integer("etf_id").notNull().references(() => etfsTable.id),
  minWeight: real("min_weight").notNull().default(0),
  maxWeight: real("max_weight").notNull().default(1),
  preferredFlag: boolean("preferred_flag").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertClientAllowedEtfSchema = createInsertSchema(clientAllowedEtfsTable).omit({ id: true, createdAt: true });
export type InsertClientAllowedEtf = z.infer<typeof insertClientAllowedEtfSchema>;
export type ClientAllowedEtf = typeof clientAllowedEtfsTable.$inferSelect;
