import { pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

// Example schema - replace with your actual tables
export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Export the type for TypeScript
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
