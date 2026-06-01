import { pgTable, serial, text, numeric, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const recurringIncomeTable = pgTable("recurring_income", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(),
  sourceId: integer("source_id").notNull(),
  amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
  dayOfMonth: integer("day_of_month").notNull().default(1),
  description: text("description").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertRecurringSchema = createInsertSchema(recurringIncomeTable).omit({ id: true, createdAt: true });
export type InsertRecurring = z.infer<typeof insertRecurringSchema>;
export type RecurringIncome = typeof recurringIncomeTable.$inferSelect;
