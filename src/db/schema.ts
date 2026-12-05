import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export const ADMIN_PERMISSIONS = [
  "overview",
  "orders",
  "prices",
  "inquiries",
  "gallery",
  "designs",
  "reviews",
] as const;

export type AdminPermission = (typeof ADMIN_PERMISSIONS)[number];

export const pricingItems = pgTable("pricing_items", {
  id: serial("id").primaryKey(),
  category: text("category").notNull(),
  workName: text("work_name").notNull(),
  startingPrice: integer("starting_price").notNull(),
  priceUnit: text("price_unit").notNull().default("starting"),
  notes: text("notes").notNull().default(""),
  sortOrder: integer("sort_order").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const inquiries = pgTable("inquiries", {
  id: serial("id").primaryKey(),
  customerName: text("customer_name").notNull(),
  phone: text("phone").notNull(),
  workType: text("work_type").notNull(),
  notes: text("notes").notNull().default(""),
  neededBy: text("needed_by").notNull().default(""),
  referenceImageUrl: text("reference_image_url").notNull().default(""),
  status: text("status").notNull().default("new"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  orderCode: text("order_code").notNull().unique(),
  customerName: text("customer_name").notNull(),
  phone: text("phone").notNull(),
  workType: text("work_type").notNull(),
  stage: text("stage").notNull().default("received"),
  totalAmount: integer("total_amount").notNull().default(0),
  advanceAmount: integer("advance_amount").notNull().default(0),
  dueDate: text("due_date").notNull().default(""),
  referenceImageUrl: text("reference_image_url").notNull().default(""),
  designNotes: text("design_notes").notNull().default(""),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const galleryItems = pgTable("gallery_items", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  category: text("category").notNull(),
  imageUrl: text("image_url").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const reviews = pgTable("reviews", {
  id: serial("id").primaryKey(),
  customerName: text("customer_name").notNull(),
  garmentType: text("garment_type").notNull(),
  rating: integer("rating").notNull().default(5),
  comment: text("comment").notNull(),
  photoUrl: text("photo_url").notNull().default(""),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const designs = pgTable("designs", {
  id: serial("id").primaryKey(),
  designCode: text("design_code").notNull().unique(),
  title: text("title").notNull(),
  category: text("category").notNull(),
  imageUrl: text("image_url").notNull().default(""),
  threadNotes: text("thread_notes").notNull().default(""),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const adminUsers = pgTable("admin_users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull().default(""),
  avatarUrl: text("avatar_url").notNull().default(""),
  googleSub: text("google_sub").notNull().default(""),
  status: text("status").notNull().default("pending"),
  isSuperAdmin: boolean("is_super_admin").notNull().default(false),
  roleLabel: text("role_label").notNull().default("Pending Approval"),
  permissions: jsonb("permissions")
    .$type<AdminPermission[]>()
    .notNull()
    .default([]),
  requestedAt: timestamp("requested_at").defaultNow().notNull(),
  reviewedAt: timestamp("reviewed_at"),
  reviewedBy: text("reviewed_by").notNull().default(""),
  lastLoginAt: timestamp("last_login_at"),
});

export type PricingItem = typeof pricingItems.$inferSelect;
export type NewPricingItem = typeof pricingItems.$inferInsert;
export type Inquiry = typeof inquiries.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type GalleryItem = typeof galleryItems.$inferSelect;
export type Review = typeof reviews.$inferSelect;
export type DesignItem = typeof designs.$inferSelect;
export type AdminUser = typeof adminUsers.$inferSelect;
