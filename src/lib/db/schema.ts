import { sql } from 'drizzle-orm'
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  smallint,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'

const ts = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' })

export const menuCategory = pgEnum('menu_category', ['starter', 'main', 'dessert', 'drink'])
export const offerType = pgEnum('offer_type', ['welcome', 'birthday', 'referral'])
export const messageTemplate = pgEnum('message_template', [
  'welcome',
  'reminder',
  'last_chance',
  'birthday',
  'referral',
])

export type OfferSettings = {
  title: string
  description: string
  validityDays: number
}

export type MessageTemplates = Record<(typeof messageTemplate.enumValues)[number], string>

/** Owner edits made inside one demo session. Missing keys fall back to the restaurant. */
export type SessionSettings = {
  offer?: Partial<OfferSettings>
  templates?: Partial<MessageTemplates>
}

export const restaurant = pgTable('restaurant', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  logoUrl: text('logo_url'),
  googleReviewUrl: text('google_review_url').notNull(),
  offerSettings: jsonb('offer_settings').$type<OfferSettings>().notNull(),
  messageTemplates: jsonb('message_templates').$type<MessageTemplates>().notNull(),
})

export const menuItem = pgTable('menu_item', {
  id: text('id').primaryKey(), // readable slug, e.g. "spicy-fried-plantain"
  restaurantId: uuid('restaurant_id')
    .notNull()
    .references(() => restaurant.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  category: menuCategory('category').notNull(),
  priceCents: integer('price_cents').notNull(),
  description: text('description').notNull(),
  highlight: text('highlight').notNull(), // short key ingredient shown on menu cards
  tags: text('tags')
    .array()
    .notNull()
    .default(sql`'{}'::text[]`),
  allergens: text('allergens')
    .array()
    .notNull()
    .default(sql`'{}'::text[]`),
  sortOrder: smallint('sort_order').notNull().default(0),
})

/** One per visitor browser. Holds the demo clock and keeps visitors' data apart. */
export const demoSession = pgTable('demo_session', {
  id: text('id').primaryKey(),
  createdAt: ts('created_at').notNull().defaultNow(),
  lastSeenAt: ts('last_seen_at').notNull().defaultNow(),
  clockOffsetMinutes: integer('clock_offset_minutes').notNull().default(0),
  settings: jsonb('settings').$type<SessionSettings>().notNull().default({}),
})

/** Fixed-window counters (e.g. AI questions per hashed IP), shared across serverless instances. */
export const rateLimit = pgTable('rate_limit', {
  key: text('key').primaryKey(),
  windowStart: ts('window_start').notNull(),
  count: integer('count').notNull().default(0),
})

const sessionRef = () =>
  text('session_id').references(() => demoSession.id, { onDelete: 'cascade' })

export const customer = pgTable(
  'customer',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    restaurantId: uuid('restaurant_id')
      .notNull()
      .references(() => restaurant.id, { onDelete: 'cascade' }),
    sessionId: sessionRef(), // null = shared sample guest
    firstName: text('first_name').notNull(),
    phone: text('phone').notNull(),
    birthdayMonth: smallint('birthday_month').notNull(),
    joinedAt: ts('joined_at').notNull(),
    tableNumber: smallint('table_number').notNull(),
    visitCount: integer('visit_count').notNull().default(1),
    referredBy: uuid('referred_by'),
    referralCode: text('referral_code').notNull().unique(),
  },
  (t) => [
    index('customer_session_idx').on(t.sessionId, t.joinedAt),
    check('customer_birthday_month', sql`${t.birthdayMonth} between 1 and 12`),
  ],
)

export const offer = pgTable(
  'offer',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    customerId: uuid('customer_id')
      .notNull()
      .references(() => customer.id, { onDelete: 'cascade' }),
    sessionId: sessionRef(),
    code: text('code').notNull().unique(),
    type: offerType('type').notNull(),
    title: text('title').notNull(),
    createdAt: ts('created_at').notNull(),
    expiresAt: ts('expires_at').notNull(),
    redeemedAt: ts('redeemed_at'),
  },
  (t) => [index('offer_customer_idx').on(t.customerId)],
)

export const message = pgTable(
  'message',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    customerId: uuid('customer_id')
      .notNull()
      .references(() => customer.id, { onDelete: 'cascade' }),
    sessionId: sessionRef(),
    template: messageTemplate('template').notNull(),
    dueAt: ts('due_at').notNull(),
    sentAt: ts('sent_at'),
    cancelledAt: ts('cancelled_at'),
    body: text('body'),
  },
  (t) => [index('message_session_due_idx').on(t.sessionId, t.dueAt)],
)

export const rating = pgTable(
  'rating',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    customerId: uuid('customer_id')
      .notNull()
      .references(() => customer.id, { onDelete: 'cascade' }),
    sessionId: sessionRef(),
    stars: smallint('stars').notNull(),
    feedback: text('feedback'),
    sentToGoogle: boolean('sent_to_google').notNull().default(false),
    createdAt: ts('created_at').notNull(),
  },
  (t) => [
    index('rating_customer_idx').on(t.customerId),
    check('rating_stars', sql`${t.stars} between 1 and 5`),
  ],
)

export type Restaurant = typeof restaurant.$inferSelect
export type MenuItem = typeof menuItem.$inferSelect
export type DemoSession = typeof demoSession.$inferSelect
export type Customer = typeof customer.$inferSelect
export type Offer = typeof offer.$inferSelect
export type Message = typeof message.$inferSelect
export type Rating = typeof rating.$inferSelect
export type MessageTemplateKey = (typeof messageTemplate.enumValues)[number]
