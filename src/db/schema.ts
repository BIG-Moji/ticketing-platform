import {
  pgTable,
  pgEnum,
  uuid,
  text,
  integer,
  timestamp,
  boolean,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// ---------- Enums ----------
export const userRole = pgEnum("user_role", ["buyer", "organizer", "admin"]);
export const eventStatus = pgEnum("event_status", [
  "draft",
  "published",
  "cancelled",
  "ended",
]);
export const orderStatus = pgEnum("order_status", [
  "pending",
  "paid",
  "failed",
  "expired",
  "refunded",
]);
export const ticketStatus = pgEnum("ticket_status", [
  "valid",
  "used",
  "cancelled",
]);
export const paymentProvider = pgEnum("payment_provider", [
  "paystack",
  "hubtel",
  "flutterwave",
  "stripe",
]);
export const paymentStatus = pgEnum("payment_status", [
  "initiated",
  "succeeded",
  "failed",
]);
export const payoutStatus = pgEnum("payout_status", [
  "pending",
  "processing",
  "paid",
  "failed",
]);

// ---------- Users & organizers ----------
export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull(),
    name: text("name").notNull(),
    phone: text("phone"),
    role: userRole("role").notNull().default("buyer"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("users_email_idx").on(t.email)],
);

export const organizers = pgTable("organizers", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description"),
  approved: boolean("approved").notNull().default(false),
  // Provider sub-account used for split payments (e.g. Paystack subaccount code)
  payoutAccountRef: text("payout_account_ref"),
  // Platform fee in basis points (500 = 5%). Null means use the platform default.
  feeBps: integer("fee_bps"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ---------- Events & tiers ----------
export const events = pgTable(
  "events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizerId: uuid("organizer_id")
      .notNull()
      .references(() => organizers.id),
    title: text("title").notNull(),
    slug: text("slug").notNull().unique(),
    description: text("description"),
    venue: text("venue").notNull(),
    city: text("city").notNull(),
    imageUrl: text("image_url"),
    startsAt: timestamp("starts_at").notNull(),
    endsAt: timestamp("ends_at"),
    status: eventStatus("status").notNull().default("draft"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("events_status_starts_idx").on(t.status, t.startsAt)],
);

export const ticketTiers = pgTable("ticket_tiers", {
  id: uuid("id").primaryKey().defaultRandom(),
  eventId: uuid("event_id")
    .notNull()
    .references(() => events.id, { onDelete: "cascade" }),
  name: text("name").notNull(), // Regular, VIP, Early bird...
  description: text("description"),
  // Money is always stored as integer pesewas (GHS minor units) to avoid float errors.
  priceMinor: integer("price_minor").notNull(),
  currency: text("currency").notNull().default("GHS"),
  quantityTotal: integer("quantity_total").notNull(),
  quantitySold: integer("quantity_sold").notNull().default(0),
  // Tickets held by unpaid, unexpired orders. Released when the order expires.
  quantityReserved: integer("quantity_reserved").notNull().default(0),
  maxPerOrder: integer("max_per_order").notNull().default(10),
  salesStartAt: timestamp("sales_start_at"),
  salesEndAt: timestamp("sales_end_at"),
});

// ---------- Orders, tickets, payments ----------
export const orders = pgTable(
  "orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    reference: text("reference").notNull().unique(), // sent to the payment provider
    userId: uuid("user_id").references(() => users.id), // null for guest checkout
    buyerEmail: text("buyer_email").notNull(),
    buyerName: text("buyer_name").notNull(),
    buyerPhone: text("buyer_phone"),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id),
    status: orderStatus("status").notNull().default("pending"),
    subtotalMinor: integer("subtotal_minor").notNull(),
    platformFeeMinor: integer("platform_fee_minor").notNull().default(0),
    totalMinor: integer("total_minor").notNull(),
    currency: text("currency").notNull().default("GHS"),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    paidAt: timestamp("paid_at"),
  },
  (t) => [index("orders_event_idx").on(t.eventId)],
);

export const orderItems = pgTable("order_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderId: uuid("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  tierId: uuid("tier_id")
    .notNull()
    .references(() => ticketTiers.id),
  quantity: integer("quantity").notNull(),
  unitPriceMinor: integer("unit_price_minor").notNull(),
});

export const tickets = pgTable(
  "tickets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id),
    tierId: uuid("tier_id")
      .notNull()
      .references(() => ticketTiers.id),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id),
    // Random, unguessable code encoded in the QR. Verified server-side at the gate.
    code: text("code").notNull().unique(),
    attendeeName: text("attendee_name"),
    status: ticketStatus("status").notNull().default("valid"),
    checkedInAt: timestamp("checked_in_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("tickets_event_idx").on(t.eventId)],
);

export const payments = pgTable(
  "payments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id),
    provider: paymentProvider("provider").notNull(),
    providerRef: text("provider_ref"), // provider's transaction id
    status: paymentStatus("status").notNull().default("initiated"),
    amountMinor: integer("amount_minor").notNull(),
    currency: text("currency").notNull().default("GHS"),
    method: text("method"), // momo, card...
    rawPayload: text("raw_payload"), // last webhook body, for debugging/audit
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  // One provider transaction can only ever be recorded once (webhook replays are safe).
  (t) => [uniqueIndex("payments_provider_ref_idx").on(t.provider, t.providerRef)],
);

export const payouts = pgTable("payouts", {
  id: uuid("id").primaryKey().defaultRandom(),
  organizerId: uuid("organizer_id")
    .notNull()
    .references(() => organizers.id),
  eventId: uuid("event_id").references(() => events.id),
  amountMinor: integer("amount_minor").notNull(),
  currency: text("currency").notNull().default("GHS"),
  status: payoutStatus("status").notNull().default("pending"),
  providerRef: text("provider_ref"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  paidAt: timestamp("paid_at"),
});

export const checkIns = pgTable("check_ins", {
  id: uuid("id").primaryKey().defaultRandom(),
  ticketId: uuid("ticket_id")
    .notNull()
    .references(() => tickets.id),
  eventId: uuid("event_id")
    .notNull()
    .references(() => events.id),
  scannedBy: uuid("scanned_by").references(() => users.id),
  result: text("result").notNull(), // ok | already_used | invalid | wrong_event
  scannedAt: timestamp("scanned_at").notNull().defaultNow(),
});

// ---------- Relations ----------
export const organizersRelations = relations(organizers, ({ one, many }) => ({
  user: one(users, { fields: [organizers.userId], references: [users.id] }),
  events: many(events),
}));

export const eventsRelations = relations(events, ({ one, many }) => ({
  organizer: one(organizers, {
    fields: [events.organizerId],
    references: [organizers.id],
  }),
  tiers: many(ticketTiers),
}));

export const ticketTiersRelations = relations(ticketTiers, ({ one }) => ({
  event: one(events, { fields: [ticketTiers.eventId], references: [events.id] }),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  event: one(events, { fields: [orders.eventId], references: [events.id] }),
  items: many(orderItems),
  tickets: many(tickets),
  payments: many(payments),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, { fields: [orderItems.orderId], references: [orders.id] }),
  tier: one(ticketTiers, {
    fields: [orderItems.tierId],
    references: [ticketTiers.id],
  }),
}));

export const ticketsRelations = relations(tickets, ({ one }) => ({
  order: one(orders, { fields: [tickets.orderId], references: [orders.id] }),
  tier: one(ticketTiers, { fields: [tickets.tierId], references: [ticketTiers.id] }),
  event: one(events, { fields: [tickets.eventId], references: [events.id] }),
}));
