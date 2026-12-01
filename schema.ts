import {
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  real,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export type ScorePart = {
  label: string;
  points: number;
  max: number;
  detail: string;
};

export type PostKind = "request" | "offer";
export type PostStatus = "open" | "matched" | "done" | "cancelled";
export type MatchStatus = "proposed" | "accepted" | "declined" | "completed";
export type LedgerDirection = "credit" | "debit";

/** Districts of the town of Fernbrook. cx/cy/radius drive the SVG city map. */
export const neighborhoods = pgTable("neighborhoods", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  code: text("code").notNull().unique(),
  accent: text("accent").notNull(),
  cx: real("cx").notNull(),
  cy: real("cy").notNull(),
  radius: real("radius").notNull(),
});

export const members = pgTable(
  "members",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    handle: text("handle").notNull().unique(),
    bio: text("bio").notNull().default(""),
    neighborhoodId: integer("neighborhood_id")
      .notNull()
      .references(() => neighborhoods.id),
    x: real("x").notNull(),
    y: real("y").notNull(),
    rating: real("rating").notNull().default(5),
    reviews: integer("reviews").notNull().default(0),
    hoursGiven: real("hours_given").notNull().default(0),
    hoursReceived: real("hours_received").notNull().default(0),
    availability: text("availability").notNull().default("Flexible"),
    hue: integer("hue").notNull().default(38),
    joinedAt: timestamp("joined_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("members_neighborhood_idx").on(t.neighborhoodId)],
);

export const skills = pgTable(
  "skills",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull().unique(),
    category: text("category").notNull(),
    glyph: text("glyph").notNull(),
  },
  (t) => [index("skills_category_idx").on(t.category)],
);

export const memberSkills = pgTable(
  "member_skills",
  {
    memberId: integer("member_id")
      .notNull()
      .references(() => members.id, { onDelete: "cascade" }),
    skillId: integer("skill_id")
      .notNull()
      .references(() => skills.id, { onDelete: "cascade" }),
    level: integer("level").notNull().default(1),
  },
  (t) => [primaryKey({ columns: [t.memberId, t.skillId] })],
);

export const posts = pgTable(
  "posts",
  {
    id: serial("id").primaryKey(),
    kind: text("kind", { enum: ["request", "offer"] }).notNull(),
    memberId: integer("member_id")
      .notNull()
      .references(() => members.id, { onDelete: "cascade" }),
    skillId: integer("skill_id")
      .notNull()
      .references(() => skills.id),
    title: text("title").notNull(),
    details: text("details").notNull().default(""),
    hours: real("hours").notNull().default(1),
    urgency: integer("urgency").notNull().default(2),
    status: text("status", { enum: ["open", "matched", "done", "cancelled"] })
      .notNull()
      .default("open"),
    neededBy: timestamp("needed_by", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("posts_kind_idx").on(t.kind),
    index("posts_status_idx").on(t.status),
    index("posts_member_idx").on(t.memberId),
    uniqueIndex("posts_unique_idx").on(t.memberId, t.title, t.kind),
  ],
);

export const matches = pgTable(
  "matches",
  {
    id: serial("id").primaryKey(),
    requestId: integer("request_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    offerId: integer("offer_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    score: real("score").notNull(),
    breakdown: jsonb("breakdown").notNull().$type<ScorePart[]>(),
    status: text("status", { enum: ["proposed", "accepted", "declined", "completed"] })
      .notNull()
      .default("proposed"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (t) => [
    index("matches_request_idx").on(t.requestId),
    index("matches_offer_idx").on(t.offerId),
    index("matches_status_idx").on(t.status),
  ],
);

/**
 * Thank-yous written after an exchange. These are the only thing that moves a
 * member's rating, and the rating feeds the trust signal in the match engine —
 * so reputation is earned by turning up, not by self-declaration.
 */
export const endorsements = pgTable(
  "endorsements",
  {
    id: serial("id").primaryKey(),
    matchId: integer("match_id")
      .notNull()
      .references(() => matches.id, { onDelete: "cascade" }),
    fromMemberId: integer("from_member_id")
      .notNull()
      .references(() => members.id, { onDelete: "cascade" }),
    toMemberId: integer("to_member_id")
      .notNull()
      .references(() => members.id, { onDelete: "cascade" }),
    rating: integer("rating").notNull(),
    note: text("note").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("endorsement_once_idx").on(t.matchId, t.fromMemberId),
    index("endorsement_to_idx").on(t.toMemberId),
  ],
);

/**
 * Double-entry hours ledger. Every completed exchange writes exactly one
 * `debit` (the neighbour who received help) and one `credit` (the neighbour
 * who gave it), so the community balance always nets to zero.
 */
export const ledger = pgTable(
  "ledger",
  {
    id: serial("id").primaryKey(),
    matchId: integer("match_id").references(() => matches.id, { onDelete: "set null" }),
    memberId: integer("member_id")
      .notNull()
      .references(() => members.id, { onDelete: "cascade" }),
    direction: text("direction", { enum: ["credit", "debit"] }).notNull(),
    hours: real("hours").notNull(),
    note: text("note").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("ledger_member_idx").on(t.memberId), index("ledger_created_idx").on(t.createdAt)],
);
