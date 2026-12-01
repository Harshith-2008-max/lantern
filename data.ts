import { and, asc, count, desc, eq, inArray, or, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  endorsements,
  ledger,
  matches,
  memberSkills,
  members,
  neighborhoods,
  posts,
  skills,
  type ScorePart,
} from "@/db/schema";
import { ensureSeeded } from "@/lib/seed";

export type PostDTO = {
  id: number;
  kind: "request" | "offer";
  status: "open" | "matched" | "done" | "cancelled";
  title: string;
  details: string;
  hours: number;
  urgency: number;
  createdAt: Date;
  neededBy: Date | null;
  member: {
    id: number;
    name: string;
    handle: string;
    x: number;
    y: number;
    rating: number;
    reviews: number;
    availability: string;
    hoursGiven: number;
    hoursReceived: number;
    neighborhood: string;
    neighborhoodCode: string;
    accent: string;
  };
  skill: { id: number; name: string; category: string; glyph: string };
  proposalCount?: number;
};

export type Thanks = {
  fromMemberId: number;
  fromName: string;
  accent: string;
  rating: number;
  note: string;
  createdAt: Date;
};

export type MatchDTO = {
  id: number;
  score: number;
  status: "proposed" | "accepted" | "declined" | "completed";
  breakdown: ScorePart[];
  createdAt: Date;
  completedAt: Date | null;
  distanceKm: number;
  request: PostDTO;
  offer: PostDTO;
  thanks: Thanks[];
};

async function ready() {
  await ensureSeeded();
}

function toPostDTO(row: {
  post: typeof posts.$inferSelect;
  member: typeof members.$inferSelect;
  skill: typeof skills.$inferSelect;
  hood: typeof neighborhoods.$inferSelect;
  proposals?: number | null;
}): PostDTO {
  const { post, member, skill, hood } = row;
  return {
    id: post.id,
    kind: post.kind as PostDTO["kind"],
    status: post.status as PostDTO["status"],
    title: post.title,
    details: post.details,
    hours: post.hours,
    urgency: post.urgency,
    createdAt: post.createdAt,
    neededBy: post.neededBy,
    member: {
      id: member.id,
      name: member.name,
      handle: member.handle,
      x: member.x,
      y: member.y,
      rating: member.rating,
      reviews: member.reviews,
      availability: member.availability,
      hoursGiven: member.hoursGiven,
      hoursReceived: member.hoursReceived,
      neighborhood: hood.name,
      neighborhoodCode: hood.code,
      accent: hood.accent,
    },
    skill: { id: skill.id, name: skill.name, category: skill.category, glyph: skill.glyph },
    proposalCount: row.proposals ?? 0,
  };
}

/**
 * Fresh builder per call: Drizzle's select builder mutates its own config,
 * so a module-level instance would leak `where`/`limit`/`orderBy` between
 * concurrent requests.
 */
function postJoin() {
  return db
    .select({ post: posts, member: members, skill: skills, hood: neighborhoods })
    .from(posts)
    .innerJoin(members, eq(posts.memberId, members.id))
    .innerJoin(skills, eq(posts.skillId, skills.id))
    .innerJoin(neighborhoods, eq(members.neighborhoodId, neighborhoods.id));
}

export async function getReferenceData() {
  await ready();
  const [hoods, skillList, people] = await Promise.all([
    db.select().from(neighborhoods).orderBy(asc(neighborhoods.id)),
    db.select().from(skills).orderBy(asc(skills.category), asc(skills.name)),
    db.select().from(members).orderBy(asc(members.name)),
  ]);
  return { hoods, skillList, people };
}

export async function getBoard(opts: {
  kind?: "request" | "offer" | "all";
  status?: "open" | "matched" | "done" | "all";
  limit?: number;
  memberId?: number | null;
}): Promise<PostDTO[]> {
  await ready();
  const conditions = [];
  if (opts.kind && opts.kind !== "all") conditions.push(eq(posts.kind, opts.kind));
  if (opts.status && opts.status !== "all") conditions.push(eq(posts.status, opts.status));
  if (opts.memberId) conditions.push(eq(posts.memberId, opts.memberId));

  const rows = await postJoin()
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(posts.createdAt))
    .limit(opts.limit ?? 200);

  const counts = await db
    .select({ requestId: matches.requestId, n: count() })
    .from(matches)
    .where(eq(matches.status, "proposed"))
    .groupBy(matches.requestId);
  const countByRequest = new Map(counts.map((c) => [c.requestId, Number(c.n)]));

  return rows
    .map((r) => toPostDTO({ ...r, proposals: countByRequest.get(r.post.id) ?? 0 }))
    .sort((a, b) => {
      const rank = (p: PostDTO) => (p.status === "open" ? 0 : p.status === "matched" ? 1 : 2);
      return rank(a) - rank(b) || b.createdAt.getTime() - a.createdAt.getTime();
    });
}

export async function getPost(id: number): Promise<PostDTO | null> {
  await ready();
  const rows = await postJoin().where(eq(posts.id, id)).limit(1);
  return rows[0] ? toPostDTO(rows[0]) : null;
}

/** Matches where the given member is on either side. */
export async function getMatchesForMember(memberId: number, statuses?: MatchDTO["status"][]) {
  await ready();
  const myPosts = await db.select({ id: posts.id }).from(posts).where(eq(posts.memberId, memberId));
  const ids = myPosts.map((p) => p.id);
  if (!ids.length) return [];
  const cond = statuses?.length ? inArray(matches.status, statuses) : undefined;

  const all = await db
    .select()
    .from(matches)
    .where(
      and(
        or(inArray(matches.requestId, ids), inArray(matches.offerId, ids)),
        cond,
      ),
    )
    .orderBy(desc(matches.score))
    .limit(80);

  const hydrated = await hydrateMatches(all);
  return hydrated.sort((a, b) => b.score - a.score);
}

export async function getMatchesForPost(postId: number): Promise<MatchDTO[]> {
  await ready();
  const post = await db.select().from(posts).where(eq(posts.id, postId)).limit(1);
  if (!post[0]) return [];
  const isRequest = post[0].kind === "request";
  const rows = await db
    .select()
    .from(matches)
    .where(isRequest ? eq(matches.requestId, postId) : eq(matches.offerId, postId))
    .orderBy(desc(matches.score))
    .limit(20);
  return hydrateMatches(rows);
}

export async function getRecentMatches(limit = 12): Promise<MatchDTO[]> {
  await ready();
  const rows = await db
    .select()
    .from(matches)
    .where(eq(matches.status, "completed"))
    .orderBy(desc(matches.completedAt))
    .limit(limit);
  return hydrateMatches(rows);
}

export type LedgerRow = {
  id: number;
  direction: "credit" | "debit";
  hours: number;
  note: string;
  createdAt: Date;
  member: { id: number; name: string; handle: string; accent: string; neighborhood: string };
  counterparty: string | null;
};

export async function getLedger(opts: { limit?: number; memberId?: number | null } = {}): Promise<LedgerRow[]> {
  await ready();
  const rows = await db
    .select({
      entry: ledger,
      member: members,
      hood: neighborhoods,
      match: matches,
    })
    .from(ledger)
    .innerJoin(members, eq(ledger.memberId, members.id))
    .innerJoin(neighborhoods, eq(members.neighborhoodId, neighborhoods.id))
    .leftJoin(matches, eq(ledger.matchId, matches.id))
    .where(opts.memberId ? eq(ledger.memberId, opts.memberId) : undefined)
    .orderBy(desc(ledger.createdAt), desc(ledger.id))
    .limit(opts.limit ?? 60);

  const otherIds = rows
    .map((r) => (r.match ? (r.entry.direction === "credit" ? r.match.requestId : r.match.offerId) : null))
    .filter((v): v is number => v !== null);
  const otherPosts = otherIds.length
    ? await postJoin().where(inArray(posts.id, [...new Set(otherIds)]))
    : [];
  const otherById = new Map(otherPosts.map((p) => [p.post.id, p]));

  return rows.map((r) => {
    const otherPostId = r.match ? (r.entry.direction === "credit" ? r.match.requestId : r.match.offerId) : null;
    const other = otherPostId ? otherById.get(otherPostId) : undefined;
    return {
      id: r.entry.id,
      direction: r.entry.direction as LedgerRow["direction"],
      hours: r.entry.hours,
      note: r.entry.note,
      createdAt: r.entry.createdAt,
      member: {
        id: r.member.id,
        name: r.member.name,
        handle: r.member.handle,
        accent: r.hood.accent,
        neighborhood: r.hood.name,
      },
      counterparty: other ? other.member.name : null,
    };
  });
}

export type Impact = {
  members: number;
  hoursExchanged: number;
  exchanges: number;
  openNeeds: number;
  openOffers: number;
  activeMatches: number;
  avgResponseHours: number;
  weekly: { label: string; hours: number; exchanges: number }[];
  byNeighborhood: { name: string; code: string; accent: string; hours: number; members: number }[];
  bySkill: { name: string; category: string; hours: number; open: number }[];
  topGivers: { id: number; name: string; handle: string; hours: number; accent: string }[];
  balanceCheck: { credits: number; debits: number; balanced: boolean };
};

export async function getImpact(): Promise<Impact> {
  await ready();
  const [creditRows, debitRows] = await Promise.all([
    db
      .select({ hours: ledger.hours, at: ledger.createdAt })
      .from(ledger)
      .where(eq(ledger.direction, "credit")),
    db.select({ total: sql<number>`coalesce(sum(${ledger.hours}),0)::float` }).from(ledger).where(eq(ledger.direction, "debit")),
  ]);

  const credits = creditRows.reduce((s, r) => s + r.hours, 0);
  const debits = Number(debitRows[0]?.total ?? 0);

  const [memberAgg] = await db.select({ n: count() }).from(members);

  const [openAgg] = await db
    .select({
      needs: sql<number>`count(*) filter (where ${posts.kind} = 'request' and ${posts.status} = 'open')::int`,
      offers: sql<number>`count(*) filter (where ${posts.kind} = 'offer' and ${posts.status} = 'open')::int`,
    })
    .from(posts);

  const [activeAgg] = await db
    .select({ n: count() })
    .from(matches)
    .where(inArray(matches.status, ["proposed", "accepted"]));

  const [resp] = await db
    .select({
      avgHours: sql<number | null>`avg(extract(epoch from (${matches.completedAt} - ${matches.createdAt}))/3600)::float`,
    })
    .from(matches)
    .where(and(eq(matches.status, "completed"), sql`${matches.completedAt} is not null`));

  const now = new Date();
  const weeks: { label: string; hours: number; exchanges: number }[] = [];
  for (let w = 7; w >= 0; w -= 1) {
    const end = new Date(now.getTime() - w * 7 * 86400_000);
    weeks.push({
      label: end.toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
      hours: 0,
      exchanges: 0,
    });
  }
  for (const r of creditRows) {
    const ageWeeks = Math.floor((now.getTime() - r.at.getTime()) / (7 * 86400_000));
    if (ageWeeks >= 0 && ageWeeks <= 7) {
      const bucket = weeks[7 - ageWeeks];
      bucket.hours = Math.round((bucket.hours + r.hours) * 10) / 10;
      bucket.exchanges += 1;
    }
  }

  const hoodRows = await db
    .select({
      name: neighborhoods.name,
      code: neighborhoods.code,
      accent: neighborhoods.accent,
      memberCount: sql<number>`count(distinct ${members.id})::int`,
      hours: sql<number>`coalesce(sum(case when ${ledger.direction} = 'credit' then ${ledger.hours} else 0 end),0)::float`,
    })
    .from(members)
    .innerJoin(neighborhoods, eq(members.neighborhoodId, neighborhoods.id))
    .leftJoin(ledger, eq(ledger.memberId, members.id))
    .groupBy(neighborhoods.id)
    .orderBy(desc(sql`coalesce(sum(case when ${ledger.direction} = 'credit' then ${ledger.hours} else 0 end),0)`));

  const skillRows = await db
    .select({
      name: skills.name,
      category: skills.category,
      hours: sql<number>`coalesce(sum(case when ${ledger.direction} = 'credit' then ${ledger.hours} else 0 end),0)::float`,
    })
    .from(matches)
    .innerJoin(posts, eq(matches.requestId, posts.id))
    .innerJoin(skills, eq(posts.skillId, skills.id))
    .innerJoin(ledger, eq(ledger.matchId, matches.id))
    .where(eq(matches.status, "completed"))
    .groupBy(skills.id)
    .orderBy(desc(sql`coalesce(sum(case when ${ledger.direction} = 'credit' then ${ledger.hours} else 0 end),0)`))
    .limit(8);

  const openBySkill = await db
    .select({ skillId: posts.skillId, n: count() })
    .from(posts)
    .where(and(eq(posts.kind, "request"), eq(posts.status, "open")))
    .groupBy(posts.skillId);
  const openBySkillName = new Map(
    (await db.select({ id: skills.id, name: skills.name }).from(skills)).map((s) => [s.id, s.name]),
  );
  const openCountByName = new Map<string, number>();
  for (const row of openBySkill) {
    const name = openBySkillName.get(row.skillId);
    if (name) openCountByName.set(name, Number(row.n));
  }

  const giverRows = await db
    .select({
      id: members.id,
      name: members.name,
      handle: members.handle,
      hours: members.hoursGiven,
      accent: neighborhoods.accent,
    })
    .from(members)
    .innerJoin(neighborhoods, eq(members.neighborhoodId, neighborhoods.id))
    .orderBy(desc(members.hoursGiven))
    .limit(5);

  return {
    members: Number(memberAgg?.n ?? 0),
    hoursExchanged: Math.round(credits * 10) / 10,
    exchanges: creditRows.length,
    openNeeds: Number(openAgg?.needs ?? 0),
    openOffers: Number(openAgg?.offers ?? 0),
    activeMatches: Number(activeAgg?.n ?? 0),
    avgResponseHours: Math.max(1, Math.round(Number(resp?.avgHours ?? 18))),
    weekly: weeks,
    byNeighborhood: hoodRows.map((h) => ({
      name: h.name,
      code: h.code,
      accent: h.accent,
      hours: Math.round(Number(h.hours) * 10) / 10,
      members: Number(h.memberCount),
    })),
    bySkill: skillRows.map((s) => ({
      name: s.name,
      category: s.category,
      hours: Math.round(Number(s.hours) * 10) / 10,
      open: openCountByName.get(s.name) ?? 0,
    })),
    topGivers: giverRows.map((g) => ({ ...g, hours: Math.round(g.hours * 10) / 10 })),
    balanceCheck: {
      credits: Math.round(credits * 10) / 10,
      debits: Math.round(debits * 10) / 10,
      balanced: Math.abs(credits - debits) < 0.01,
    },
  };
}

export async function getMemberCount() {
  await ready();
  const [row] = await db.select({ n: count() }).from(members);
  return Number(row?.n ?? 0);
}

export type MemberProfile = {
  member: typeof members.$inferSelect;
  hood: typeof neighborhoods.$inferSelect;
  skillList: { name: string; category: string; glyph: string; level: number }[];
  myPosts: PostDTO[];
  balance: number;
  rank: number;
  given: number;
  received: number;
};

export async function getMemberProfile(id: number): Promise<MemberProfile | null> {
  await ready();
  const rows = await db
    .select({ member: members, hood: neighborhoods })
    .from(members)
    .innerJoin(neighborhoods, eq(members.neighborhoodId, neighborhoods.id))
    .where(eq(members.id, id))
    .limit(1);
  const row = rows[0];
  if (!row) return null;

  const skillList = await db
    .select({ name: skills.name, category: skills.category, glyph: skills.glyph, level: memberSkills.level })
    .from(memberSkills)
    .innerJoin(skills, eq(memberSkills.skillId, skills.id))
    .where(eq(memberSkills.memberId, id))
    .orderBy(desc(memberSkills.level));

  const myPosts = await getBoard({ memberId: id, limit: 40 });

  const ranked = await db
    .select({ id: members.id })
    .from(members)
    .orderBy(desc(members.hoursGiven));
  const rank = ranked.findIndex((r) => r.id === id) + 1;

  return {
    member: row.member,
    hood: row.hood,
    skillList,
    myPosts,
    balance: Math.round((row.member.hoursGiven - row.member.hoursReceived) * 10) / 10,
    rank: rank || ranked.length,
    given: row.member.hoursGiven,
    received: row.member.hoursReceived,
  };
}

export async function getDefaultMemberId() {
  await ready();
  const [row] = await db.select({ id: members.id }).from(members).orderBy(asc(members.id)).limit(1);
  return row?.id ?? 1;
}

/** The identity used when no session cookie has been set yet (a good demo persona). */
export async function getDemoMemberId() {
  await ready();
  const rows = await db.select({ id: members.id, handle: members.handle }).from(members);
  return rows.find((r) => r.handle === "delphine")?.id ?? rows[0]?.id ?? 1;
}

export async function getMapData() {
  await ready();
  const people = await db
    .select({
      id: members.id,
      name: members.name,
      handle: members.handle,
      x: members.x,
      y: members.y,
      rating: members.rating,
      hoursGiven: members.hoursGiven,
      hoursReceived: members.hoursReceived,
      availability: members.availability,
      hood: neighborhoods.name,
      code: neighborhoods.code,
      accent: neighborhoods.accent,
    })
    .from(members)
    .innerJoin(neighborhoods, eq(members.neighborhoodId, neighborhoods.id));

  const links = await db
    .select({ memberId: memberSkills.memberId, name: skills.name, glyph: skills.glyph, category: skills.category })
    .from(memberSkills)
    .innerJoin(skills, eq(memberSkills.skillId, skills.id));

  const open = await getBoard({ status: "open", limit: 120 });
  const arcs = await getRecentMatches(14);
  const hoods = await db.select().from(neighborhoods);

  return {
    hoods,
    people,
    skillsByMember: links.reduce<Record<number, { name: string; glyph: string; category: string }[]>>((acc, l) => {
      acc[l.memberId] = [...(acc[l.memberId] ?? []), { name: l.name, glyph: l.glyph, category: l.category }];
      return acc;
    }, {}),
    open,
    arcs,
  };
}

export async function getLiveTicker(limit = 10) {
  await ready();
  const rows = await db
    .select({ entry: ledger, member: members, hood: neighborhoods })
    .from(ledger)
    .innerJoin(members, eq(ledger.memberId, members.id))
    .innerJoin(neighborhoods, eq(members.neighborhoodId, neighborhoods.id))
    .where(eq(ledger.direction, "credit"))
    .orderBy(desc(ledger.createdAt))
    .limit(limit);
  return rows.map((r) => ({
    id: r.entry.id,
    name: r.member.name,
    hood: r.hood.name,
    accent: r.hood.accent,
    hours: r.entry.hours,
    note: r.entry.note,
    at: r.entry.createdAt,
  }));
}

async function hydrateMatches(rows: (typeof matches.$inferSelect)[]): Promise<MatchDTO[]> {
  if (!rows.length) return [];
  const postIds = [...new Set(rows.flatMap((m) => [m.requestId, m.offerId]))];
  const postRows = await postJoin().where(inArray(posts.id, postIds));
  const byId = new Map(postRows.map((p) => [p.post.id, p]));
  const list = rows
    .map((m) => {
      const req = byId.get(m.requestId);
      const off = byId.get(m.offerId);
      if (!req || !off) return null;
      const request = toPostDTO(req);
      const offer = toPostDTO(off);
      const dto: MatchDTO = {
        id: m.id,
        score: m.score,
        status: m.status as MatchDTO["status"],
        breakdown: m.breakdown,
        createdAt: m.createdAt,
        completedAt: m.completedAt,
        distanceKm:
          Math.round(
            Math.hypot(request.member.x - offer.member.x, request.member.y - offer.member.y) * 0.0094 * 10,
          ) / 10,
        request,
        offer,
        thanks: [],
      };
      return dto;
    })
    .filter((m): m is MatchDTO => m !== null);
  return attachThanks(list);
}

/** Thank-yous only ever exist for completed matches. */
async function attachThanks(list: MatchDTO[]): Promise<MatchDTO[]> {
  const done = list.filter((m) => m.status === "completed");
  if (!done.length) return list;
  const rows = await db
    .select({ entry: endorsements, from: members, hood: neighborhoods })
    .from(endorsements)
    .innerJoin(members, eq(endorsements.fromMemberId, members.id))
    .innerJoin(neighborhoods, eq(members.neighborhoodId, neighborhoods.id))
    .where(inArray(endorsements.matchId, done.map((m) => m.id)));
  const byMatch = new Map<number, Thanks[]>();
  for (const r of rows) {
    const arr = byMatch.get(r.entry.matchId) ?? [];
    arr.push({
      fromMemberId: r.entry.fromMemberId,
      fromName: r.from.name,
      accent: r.hood.accent,
      rating: r.entry.rating,
      note: r.entry.note,
      createdAt: r.entry.createdAt,
    });
    byMatch.set(r.entry.matchId, arr);
  }
  return list.map((m) => ({ ...m, thanks: byMatch.get(m.id) ?? [] }));
}

/** Thank-yous received by one member, newest first. */
export async function getThanksForMember(memberId: number, limit = 12): Promise<Thanks[]> {
  await ready();
  const rows = await db
    .select({ entry: endorsements, from: members, hood: neighborhoods })
    .from(endorsements)
    .innerJoin(members, eq(endorsements.fromMemberId, members.id))
    .innerJoin(neighborhoods, eq(members.neighborhoodId, neighborhoods.id))
    .where(eq(endorsements.toMemberId, memberId))
    .orderBy(desc(endorsements.createdAt))
    .limit(limit);
  return rows.map((r) => ({
    fromMemberId: r.entry.fromMemberId,
    fromName: r.from.name,
    accent: r.hood.accent,
    rating: r.entry.rating,
    note: r.entry.note,
    createdAt: r.entry.createdAt,
  }));
}

/** Highest-scoring live proposals across the whole town. */
export async function getTopProposals(
  limit = 6,
  statuses: MatchDTO["status"][] = ["proposed", "accepted"],
): Promise<MatchDTO[]> {
  await ready();
  const rows = await db
    .select()
    .from(matches)
    .where(inArray(matches.status, statuses))
    .orderBy(desc(matches.score), desc(matches.createdAt))
    .limit(limit);
  return hydrateMatches(rows);
}

export type CaptainReport = {
  unmet: { post: PostDTO; ageHours: number }[];
  aging: { post: PostDTO; ageHours: number }[];
  burnout: { id: number; name: string; handle: string; accent: string; hood: string; given: number; received: number; balance: number }[];
  stretched: { id: number; name: string; handle: string; accent: string; hood: string; given: number; received: number; balance: number }[];
  gaps: { skill: string; category: string; glyph: string; openNeeds: number; openOffers: number; givers: number }[];
  coverage: { name: string; code: string; accent: string; members: number; needs: number; offers: number; unmet: number }[];
  totals: { openNeeds: number; openOffers: number; unmet: number; aging: number; matched: number };
};

/**
 * The coordinator's view: which needs nobody can answer, which skills the town
 * is short of, and which neighbours are quietly burning out.
 */
export async function getCaptainReport(): Promise<CaptainReport> {
  await ready();
  const [board, people, hoods, skillRows, links, matchedRows] = await Promise.all([
    getBoard({ limit: 300 }),
    db.select().from(members),
    db.select().from(neighborhoods),
    db.select().from(skills),
    db.select().from(memberSkills),
    db.select({ id: posts.id }).from(posts).where(eq(posts.status, "matched")),
  ]);

  const now = Date.now();
  const ageHours = (d: Date) => Math.round(((now - d.getTime()) / 3600_000) * 10) / 10;
  const open = board.filter((p) => p.status === "open");
  const requests = open.filter((p) => p.kind === "request");
  const offers = open.filter((p) => p.kind === "offer");

  const unmet = requests
    .filter((p) => (p.proposalCount ?? 0) === 0)
    .map((post) => ({ post, ageHours: ageHours(post.createdAt) }))
    .sort((a, b) => b.ageHours - a.ageHours);

  const aging = requests
    .filter((p) => ageHours(p.createdAt) > 48)
    .map((post) => ({ post, ageHours: ageHours(post.createdAt) }))
    .sort((a, b) => b.ageHours - a.ageHours);

  const giversBySkill = new Map<number, number>();
  for (const l of links) giversBySkill.set(l.skillId, (giversBySkill.get(l.skillId) ?? 0) + 1);

  const gaps = skillRows
    .map((s) => ({
      skill: s.name,
      category: s.category,
      glyph: s.glyph,
      openNeeds: requests.filter((p) => p.skill.id === s.id).length,
      openOffers: offers.filter((p) => p.skill.id === s.id).length,
      givers: giversBySkill.get(s.id) ?? 0,
    }))
    .filter((g) => g.openNeeds > 0)
    .sort((a, b) => b.openNeeds - a.openNeeds || a.givers - b.givers);

  const hoodById = new Map(hoods.map((h) => [h.id, h]));
  const roster = people.map((p) => {
    const hood = hoodById.get(p.neighborhoodId);
    return {
      id: p.id,
      name: p.name,
      handle: p.handle,
      accent: hood?.accent ?? "#ffc46b",
      hood: hood?.name ?? "Fernbrook",
      code: hood?.code ?? "",
      given: Math.round(p.hoursGiven * 10) / 10,
      received: Math.round(p.hoursReceived * 10) / 10,
      balance: Math.round((p.hoursGiven - p.hoursReceived) * 10) / 10,
    };
  });

  const coverage = hoods.map((h) => {
    const locals = roster.filter((m) => m.code === h.code);
    const localRequests = requests.filter((p) => p.member.neighborhoodCode === h.code);
    return {
      name: h.name,
      code: h.code,
      accent: h.accent,
      members: locals.length,
      needs: localRequests.length,
      offers: offers.filter((p) => p.member.neighborhoodCode === h.code).length,
      unmet: localRequests.filter((p) => (p.proposalCount ?? 0) === 0).length,
    };
  });

  return {
    unmet,
    aging,
    burnout: roster.filter((m) => m.given >= 8 && m.balance >= 6).sort((a, b) => b.balance - a.balance).slice(0, 5),
    stretched: roster.filter((m) => m.balance <= -4).sort((a, b) => a.balance - b.balance).slice(0, 5),
    gaps,
    coverage,
    totals: {
      openNeeds: requests.length,
      openOffers: offers.length,
      unmet: unmet.length,
      aging: aging.length,
      matched: matchedRows.length,
    },
  };
}


