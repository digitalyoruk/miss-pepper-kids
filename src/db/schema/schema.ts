import { pgTable, text, timestamp, uuid, numeric, integer, index } from "drizzle-orm/pg-core";

// ============================================
// CATEGORIES TABLE
// ============================================
export const category = pgTable("category", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  image: text("image"),
  parentId: uuid("parent_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
});

// ============================================
// PRODUCTS TABLE
// ============================================
export const product = pgTable(
  "product",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    price: numeric("price").notNull(),
    /** Sipariş artış miktarı (sepet +/- ve adet yuvarlama). */
    ioq: integer("ioq").notNull().default(1),
    image: text("image"),
    categoryId: uuid("category_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [index("product_name_idx").on(table.name)]
);

// ============================================
// ORDERS TABLE (B2B cart checkout)
// ============================================
export const order = pgTable("order", {
  id: uuid("id").defaultRandom().primaryKey(),
  referenceNumber: text("reference_number").notNull().unique(),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  email: text("email"),
  address: text("address"),
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// ============================================
// ORDER ITEMS TABLE (snapshot of cart at order time)
// ============================================
export const orderItem = pgTable("order_item", {
  id: uuid("id").defaultRandom().primaryKey(),
  orderId: uuid("order_id")
    .notNull()
    .references(() => order.id, { onDelete: "cascade" }),
  productId: uuid("product_id").references(() => product.id),
  name: text("name").notNull(),
  price: numeric("price").notNull(),
  image: text("image"),
  quantity: numeric("quantity").notNull(),
});

// Export types
export type Category = typeof category.$inferSelect;
export type NewCategory = typeof category.$inferInsert;
export type Product = typeof product.$inferSelect;
export type NewProduct = typeof product.$inferInsert;
export type Order = typeof order.$inferSelect;
export type NewOrder = typeof order.$inferInsert;
export type OrderItem = typeof orderItem.$inferSelect;
export type NewOrderItem = typeof orderItem.$inferInsert;
