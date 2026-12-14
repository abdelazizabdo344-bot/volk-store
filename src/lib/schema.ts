import {
  pgTable,
  serial,
  integer,
  text,
  boolean,
  timestamp,
  jsonb,
  uniqueIndex,
  index,
  pgEnum,
  check,
} from "drizzle-orm/pg-core";
import { relations, sql } from "drizzle-orm";
import type { SizeChart } from "./size-chart";

export const productStatus = pgEnum("product_status", ["draft", "active", "archived"]);
export const orderStatus = pgEnum("order_status", [
  "pending_review",
  "confirmed",
  "preparing",
  "shipped",
  "delivered",
  "cancelled",
]);
export const paymentStatus = pgEnum("payment_status", ["unpaid", "pending", "paid", "failed", "refunded"]);
export const adminRole = pgEnum("admin_role", ["owner", "staff"]);
export const reviewStatus = pgEnum("review_status", ["pending", "approved", "rejected"]);
export const discountKind = pgEnum("discount_kind", ["percent", "fixed"]);
export const creditReason = pgEnum("credit_reason", [
  "referral_reward",
  "referral_reversal",
  "order_payment",
  "order_refund",
  "admin_adjust",
  // Product links ("share and earn"): credit that only counts toward one product
  "link_reward",
  "link_reversal",
  "link_spend",
  "link_spend_refund",
  "gift_redeem",
  "gift_restore",
  "withdrawal",
  "withdrawal_refund",
]);
export const withdrawalStatus = pgEnum("withdrawal_status", ["pending", "paid", "rejected"]);
export const linkStatus = pgEnum("link_status", ["active", "paused"]);
/** Where an order stands for the owner of the link it came from. */
export const referralState = pgEnum("referral_state", ["pending", "credited", "rejected", "void"]);

export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  nameAr: text("name_ar").notNull(),
  nameEn: text("name_en").notNull(),
  imageUrl: text("image_url"),
  sort: integer("sort").notNull().default(0),
});

export const products = pgTable(
  "products",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    categoryId: integer("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "restrict" }),
    nameAr: text("name_ar").notNull(),
    nameEn: text("name_en").notNull(),
    descriptionAr: text("description_ar").notNull().default(""),
    descriptionEn: text("description_en").notNull().default(""),
    materialsAr: text("materials_ar").notNull().default(""),
    materialsEn: text("materials_en").notNull().default(""),
    /** Price in whole Egyptian pounds */
    price: integer("price").notNull(),
    compareAtPrice: integer("compare_at_price"),
    /** Garment measurements in cm per size, filled in Admin > Products. Null = no size guide. */
    sizeChart: jsonb("size_chart").$type<SizeChart>(),
    /** Optional "the model is 182 cm and wears L" line next to the size picker */
    modelHeight: integer("model_height"),
    modelSize: text("model_size"),
    status: productStatus("status").notNull().default("draft"),
    featured: boolean("featured").notNull().default(false),
    /** Rows created by the test-data script. `npm run test-data:clear` removes them. */
    isTest: boolean("is_test").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("products_category_idx").on(t.categoryId),
    index("products_status_created_idx").on(t.status, t.createdAt),
    check("products_price_positive", sql`${t.price} > 0`),
  ],
);

export const productImages = pgTable(
  "product_images",
  {
    id: serial("id").primaryKey(),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    width: integer("width"),
    height: integer("height"),
    /** "model" = editorial shot on a model, "product" = clean product shot */
    kind: text("kind").notNull().default("product"),
    /** Optional: the colour this photo shows, so picking a colour switches the gallery */
    colorKey: text("color_key"),
    sort: integer("sort").notNull().default(0),
  },
  (t) => [index("product_images_product_idx").on(t.productId)],
);

export const variants = pgTable(
  "variants",
  {
    id: serial("id").primaryKey(),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    size: text("size").notNull(),
    colorKey: text("color_key").notNull(),
    colorNameAr: text("color_name_ar").notNull(),
    colorNameEn: text("color_name_en").notNull(),
    colorHex: text("color_hex").notNull().default("#000000"),
    sku: text("sku"),
    stock: integer("stock").notNull().default(0),
  },
  (t) => [
    uniqueIndex("variants_product_size_color_uq").on(t.productId, t.size, t.colorKey),
    index("variants_product_idx").on(t.productId),
    check("variants_stock_non_negative", sql`${t.stock} >= 0`),
  ],
);

export const customers = pgTable("customers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").unique(),
  phone: text("phone").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  /** Personal code a customer shares with friends, e.g. VOLK-7KQ2M. Created on first visit to the account page. */
  referralCode: text("referral_code").unique(),
  /** Store credit in whole EGP. Every change is also written to credit_ledger. */
  creditBalance: integer("credit_balance").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [check("customers_credit_non_negative", sql`${t.creditBalance} >= 0`)]);

/** Every change to a customer's store credit, positive or negative. */
export const creditLedger = pgTable(
  "credit_ledger",
  {
    id: serial("id").primaryKey(),
    customerId: integer("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    amount: integer("amount").notNull(),
    reason: creditReason("reason").notNull(),
    orderId: integer("order_id").references(() => orders.id, { onDelete: "set null" }),
    /** Set for product credit: it can only be spent on this product. Null = general store credit. */
    productId: integer("product_id").references(() => products.id, { onDelete: "set null" }),
    referralLinkId: integer("referral_link_id").references(() => referralLinks.id, { onDelete: "set null" }),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("credit_ledger_customer_idx").on(t.customerId, t.createdAt), index("credit_ledger_link_idx").on(t.referralLinkId)],
);

/**
 * "Share and earn" settings for one product. Every number is typed by the owner; null = not filled yet,
 * and the program stays off until all are filled and the calculator says an order still makes money.
 */
export const referralPrograms = pgTable("referral_programs", {
  productId: integer("product_id")
    .primaryKey()
    .references(() => products.id, { onDelete: "cascade" }),
  enabled: boolean("enabled").notNull().default(false),
  creditPerOrder: integer("credit_per_order"),
  ordersForGift: integer("orders_for_gift"),
  giftShippingPayer: text("gift_shipping_payer").notNull().default("customer"),
  giftShippingCost: integer("gift_shipping_cost"),
  /** Gifts one customer can get on this product. Null = no limit. */
  maxGifts: integer("max_gifts"),
  unitCost: integer("unit_cost"),
  packaging: integer("packaging"),
  shippingCost: integer("shipping_cost"),
  returnRatePct: integer("return_rate_pct"),
  returnCost: integer("return_cost"),
  paymentFee: integer("payment_fee"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** A customer asks to cash out the credit on one product link. The owner sends it by hand (wallet or InstaPay). */
export const withdrawals = pgTable(
  "withdrawals",
  {
    id: serial("id").primaryKey(),
    customerId: integer("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    referralLinkId: integer("referral_link_id").references(() => referralLinks.id, { onDelete: "set null" }),
    amount: integer("amount").notNull(),
    /** "wallet" (mobile wallet number) or "instapay" (InstaPay address or mobile) */
    method: text("method").notNull(),
    account: text("account").notNull(),
    status: withdrawalStatus("status").notNull().default("pending"),
    /** Progress the withdrawal used up, given back if it is rejected */
    progressUsed: integer("progress_used").notNull().default(0),
    /** Transfer reference the owner types when paying */
    reference: text("reference"),
    note: text("note"),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("withdrawals_status_idx").on(t.status, t.createdAt), check("withdrawals_amount_positive", sql`${t.amount} > 0`)],
);

/** One personal link per customer per product: /product/<slug>?r=<code> */
export const referralLinks = pgTable(
  "referral_links",
  {
    id: serial("id").primaryKey(),
    customerId: integer("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    code: text("code").notNull().unique(),
    status: linkStatus("status").notNull().default("active"),
    clicks: integer("clicks").notNull().default(0),
    /** Completed orders counted toward the next gift. Goes back to 0 when credit is spent or a gift is taken. */
    progress: integer("progress").notNull().default(0),
    giftsTaken: integer("gifts_taken").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("referral_links_customer_product_uq").on(t.customerId, t.productId)],
);

/** Discount codes made in the admin (e.g. LAUNCH10). Referral codes live on customers, not here. */
export const discountCodes = pgTable(
  "discount_codes",
  {
    id: serial("id").primaryKey(),
    code: text("code").notNull().unique(),
    kind: discountKind("kind").notNull(),
    /** Percent (1-90) or whole EGP, depending on kind */
    value: integer("value").notNull(),
    minSubtotal: integer("min_subtotal"),
    /** Total uses allowed across all customers. Null = no limit. */
    maxUses: integer("max_uses"),
    usedCount: integer("used_count").notNull().default(0),
    /** One use per mobile number */
    oncePerCustomer: boolean("once_per_customer").notNull().default(true),
    startsAt: timestamp("starts_at", { withTimezone: true }),
    endsAt: timestamp("ends_at", { withTimezone: true }),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [check("discount_codes_value_positive", sql`${t.value} > 0`)],
);

export const adminUsers = pgTable("admin_users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  role: adminRole("role").notNull().default("staff"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const shippingZones = pgTable("shipping_zones", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  nameAr: text("name_ar").notNull(),
  nameEn: text("name_en").notNull(),
  /** Shipping fee in EGP. NULL means not set yet: the governorate is hidden at checkout. */
  fee: integer("fee"),
  active: boolean("active").notNull().default(true),
  sort: integer("sort").notNull().default(0),
});

export const orders = pgTable(
  "orders",
  {
    id: serial("id").primaryKey(),
    orderNumber: text("order_number").notNull().unique(),
    /** Random token so only the buyer can open their confirmation page */
    accessToken: text("access_token").notNull(),
    customerId: integer("customer_id").references(() => customers.id, { onDelete: "set null" }),
    fullName: text("full_name").notNull(),
    phone: text("phone").notNull(),
    email: text("email"),
    zoneId: integer("zone_id").references(() => shippingZones.id, { onDelete: "set null" }),
    governorate: text("governorate").notNull(),
    area: text("area").notNull(),
    address: text("address").notNull(),
    notes: text("notes"),
    paymentMethod: text("payment_method").notNull(),
    paymentStatus: paymentStatus("payment_status").notNull().default("unpaid"),
    paymentReference: text("payment_reference"),
    status: orderStatus("status").notNull().default("pending_review"),
    subtotal: integer("subtotal").notNull(),
    shippingFee: integer("shipping_fee").notNull(),
    /** Code typed at checkout (discount or referral code), as entered after clean-up */
    discountCode: text("discount_code"),
    discountCodeId: integer("discount_code_id").references(() => discountCodes.id, { onDelete: "set null" }),
    discountAmount: integer("discount_amount").notNull().default(0),
    /** Store credit spent on this order */
    creditUsed: integer("credit_used").notNull().default(0),
    /** Customer whose referral code was used. They get referralReward credit when this order is delivered. */
    referrerId: integer("referrer_id").references(() => customers.id, { onDelete: "set null" }),
    referralReward: integer("referral_reward").notNull().default(0),
    referralRewardedAt: timestamp("referral_rewarded_at", { withTimezone: true }),
    /** Product link this order came from, and the credit it will earn the link's owner (fixed when ordered) */
    referralLinkId: integer("referral_link_id").references(() => referralLinks.id, { onDelete: "set null" }),
    referralCredit: integer("referral_credit").notNull().default(0),
    referralState: referralState("referral_state"),
    /** Reasons the owner should look before approving, e.g. same_address */
    referralFlags: jsonb("referral_flags").$type<string[]>().notNull().default([]),
    /** Product credit the buyer spent on their own link's product, or a gift they took */
    linkSpendLinkId: integer("link_spend_link_id").references(() => referralLinks.id, { onDelete: "set null" }),
    linkCreditUsed: integer("link_credit_used").notNull().default(0),
    /** Progress the spend or gift used up, so a cancel can put it back */
    linkProgressUsed: integer("link_progress_used").notNull().default(0),
    isGift: boolean("is_gift").notNull().default(false),
    deliveredAt: timestamp("delivered_at", { withTimezone: true }),
    returnedAt: timestamp("returned_at", { withTimezone: true }),
    total: integer("total").notNull(),
    courier: text("courier"),
    trackingNumber: text("tracking_number"),
    locale: text("locale").notNull().default("ar"),
    isTest: boolean("is_test").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("orders_status_created_idx").on(t.status, t.createdAt),
    index("orders_customer_idx").on(t.customerId),
    index("orders_phone_idx").on(t.phone),
    index("orders_referrer_idx").on(t.referrerId),
    index("orders_referral_link_idx").on(t.referralLinkId),
  ],
);

export const orderItems = pgTable(
  "order_items",
  {
    id: serial("id").primaryKey(),
    orderId: integer("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: integer("product_id").references(() => products.id, { onDelete: "set null" }),
    variantId: integer("variant_id").references(() => variants.id, { onDelete: "set null" }),
    nameAr: text("name_ar").notNull(),
    nameEn: text("name_en").notNull(),
    size: text("size").notNull(),
    colorNameAr: text("color_name_ar").notNull(),
    colorNameEn: text("color_name_en").notNull(),
    unitPrice: integer("unit_price").notNull(),
    quantity: integer("quantity").notNull(),
    imageUrl: text("image_url"),
  },
  (t) => [index("order_items_order_idx").on(t.orderId), index("order_items_product_idx").on(t.productId)],
);

export const orderEvents = pgTable(
  "order_events",
  {
    id: serial("id").primaryKey(),
    orderId: integer("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    status: orderStatus("status").notNull(),
    note: text("note"),
    actor: text("actor"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("order_events_order_idx").on(t.orderId)],
);

/** Ready for later: reviews tied to a delivered order. Not shown on the store yet. */
export const reviews = pgTable(
  "reviews",
  {
    id: serial("id").primaryKey(),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    orderId: integer("order_id").references(() => orders.id, { onDelete: "set null" }),
    customerId: integer("customer_id").references(() => customers.id, { onDelete: "set null" }),
    rating: integer("rating").notNull(),
    body: text("body"),
    status: reviewStatus("status").notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("reviews_product_idx").on(t.productId),
    check("reviews_rating_range", sql`${t.rating} between 1 and 5`),
  ],
);

export const newsletterSubscribers = pgTable("newsletter_subscribers", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Key/value store settings (payments, WhatsApp, social links, hero media ...) */
export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Editable content pages: about, FAQ, policies ... */
export const contentPages = pgTable("content_pages", {
  slug: text("slug").primaryKey(),
  titleAr: text("title_ar").notNull(),
  titleEn: text("title_en").notNull(),
  bodyAr: text("body_ar").notNull(),
  bodyEn: text("body_en").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const categoriesRelations = relations(categories, ({ many }) => ({ products: many(products) }));
export const productsRelations = relations(products, ({ one, many }) => ({
  category: one(categories, { fields: [products.categoryId], references: [categories.id] }),
  images: many(productImages),
  variants: many(variants),
}));
export const productImagesRelations = relations(productImages, ({ one }) => ({
  product: one(products, { fields: [productImages.productId], references: [products.id] }),
}));
export const variantsRelations = relations(variants, ({ one }) => ({
  product: one(products, { fields: [variants.productId], references: [products.id] }),
}));
export const ordersRelations = relations(orders, ({ many, one }) => ({
  items: many(orderItems),
  events: many(orderEvents),
  customer: one(customers, { fields: [orders.customerId], references: [customers.id] }),
}));
export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, { fields: [orderItems.orderId], references: [orders.id] }),
}));
export const orderEventsRelations = relations(orderEvents, ({ one }) => ({
  order: one(orders, { fields: [orderEvents.orderId], references: [orders.id] }),
}));
