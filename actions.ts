import { and, eq, inArray, ne, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { endorsements, ledger, matches, memberSkills, members, posts, skills } from "@/db/schema";
import { scorePair, type MatchSide } from "@/lib/match";
import { recomputeRatings } from "@/lib/seed";

type Ctx = {
  skillById: Map<number, { id: number; name: string; category: string }>;
  skillsOf: Map<number, number[]>;
  memberById: Map<number, typeof members.$inferSelect>;
};

async function loadCtx(): Promise<Ctx> {
  const [skillRows, linkRows, memberRows] = await Promise.all([
    db.select().from(skills),
    db.select().from(memberSkills),
    db.select().from(members),
  ]);
  const skillsOf = new Map<number, number[]>();
  for (const l of linkRows) skillsOf.set(l.memberId, [...(skillsOf.get(l.memberId) ?? []), l.skillId]);
  return {
    skillById: new Map(skillRows.map((s) => [s.id, s])),
    skillsOf,
    memberById: new Map(memberRows.map((m) => [m.id, m])),
  };
}

function sideOf(post: typeof posts.$inferSelect, ctx: Ctx): MatchSide | null {
  const member = ctx.memberById.get(post.memberId);
  const skill = ctx.skillById.get(post.skillId);
  if (!member || !skill) return null;
  return {
    memberId: member.id,
    memberName: member.name,
    neighborhoodId: member.neighborhoodId,
    x: member.x,
    y: member.y,
    rating: member.rating,
    reviews: member.reviews,
    availability: member.availability,
    skillId: skill.id,
    skillCategoryId: skill.category,
    skillIds: ctx.skillsOf.get(member.id) ?? [],
    hours: post.hours,
    balance: Math.round((member.hoursGiven - member.hoursReceived) * 10) / 10,
  };
}

/**
 * Runs the real match engine over every open post on the other side of the
 * market and stores the best candidates as `proposed` matches.
 */
/**
 * Write a thank-you after an exchange and recompute the recipient's rating,
 * which is what the trust signal in the matcher actually reads.
 */
export async function endorseMatch(
  matchId: number,
  fromMemberId: number,
  rating: number,
  note: string,
) {
  const rows = await db
    .select({ match: matches, request: posts })
    .from(matches)
    .innerJoin(posts, eq(matches.requestId, posts.id))
    .where(eq(matches.id, matchId))
    .limit(1);
  const row = rows[0];
  if (!row) throw new Error("Match not found");
  if (row.match.status !== "completed") throw new Error("You can only thank someone once the exchange is done");

  const offerRows = await db.select({ memberId: posts.memberId }).from(posts).where(eq(posts.id, row.match.offerId)).limit(1);
  const requester = row.request.memberId;
  const giver = offerRows[0]?.memberId;
  if (!giver) throw new Error("Counterpart missing");
  if (fromMemberId !== requester && fromMemberId !== giver) {
    throw new Error("Only the two people in this exchange can write a thank-you");
  }

  const clamped = Math.max(1, Math.min(5, Math.round(rating)));
  const inserted = await db
    .insert(endorsements)
    .values({
      matchId,
      fromMemberId,
      toMemberId: fromMemberId === requester ? giver : requester,
      rating: clamped,
      note: note.trim().slice(0, 240),
    })
    .onConflictDoNothing()
    .returning({ id: endorsements.id });

  if (!inserted.length) throw new Error("You have already thanked them for this exchange");

  await recomputeRatings();
  return { ok: true, rating: clamped };
}

export async function proposeFor(postId: number, minScore = 54, limit = 3) {
  const ctx = await loadCtx();
  const target = await db.select().from(posts).where(eq(posts.id, postId)).limit(1);
  const post = target[0];
  if (!post) return [] as number[];

  const wantKind = post.kind === "request" ? "offer" : "request";
  const candidates = await db
    .select()
    .from(posts)
    .where(and(eq(posts.kind, wantKind), eq(posts.status, "open"), ne(posts.memberId, post.memberId)));

  const me = sideOf(post, ctx);
  if (!me) return [];
  const neededInHours = post.neededBy ? (post.neededBy.getTime() - Date.now()) / 3600_000 : null;

  const scored = candidates
    .map((c) => {
      const other = sideOf(c, ctx);
      if (!other) return null;
      const res =
        wantKind === "offer"
          ? scorePair({ request: me, offer: other, urgency: post.urgency, neededInHours })
          : scorePair({ request: other, offer: me, urgency: c.urgency, neededInHours: c.neededBy ? (c.neededBy.getTime() - Date.now()) / 3600_000 : null });
      return { post: c, res };
    })
    .filter((v): v is { post: typeof posts.$inferSelect; res: ReturnType<typeof scorePair> } => v !== null)
    .filter((v) => v.res.score >= minScore)
    .sort((a, b) => b.res.score - a.res.score)
    .slice(0, limit);

  if (!scored.length) return [];

  const inserted = await db
    .insert(matches)
    .values(
      scored.map((s) => ({
        requestId: wantKind === "offer" ? post.id : s.post.id,
        offerId: wantKind === "offer" ? s.post.id : post.id,
        score: s.res.score,
        breakdown: s.res.breakdown,
        status: "proposed" as const,
      })),
    )
    .returning({ id: matches.id });

  return inserted.map((r) => r.id);
}

/** Accept a proposed match: both posts leave the open board. */
export async function acceptMatch(matchId: number) {
  const [match] = await db.select().from(matches).where(eq(matches.id, matchId)).limit(1);
  if (!match) throw new Error("Match not found");
  if (match.status === "completed") throw new Error("Already completed");

  await db.update(matches).set({ status: "accepted" }).where(eq(matches.id, matchId));
  await db.update(posts).set({ status: "matched" }).where(inArray(posts.id, [match.requestId, match.offerId]));
  // Any competing proposals for the same pair of posts are politely withdrawn.
  await db
    .update(matches)
    .set({ status: "declined" })
    .where(
      and(
        eq(matches.status, "proposed"),
        ne(matches.id, matchId),
        or(inArray(matches.requestId, [match.requestId]), inArray(matches.offerId, [match.offerId])),
      ),
    );
  return { ok: true };
}

export async function declineMatch(matchId: number) {
  const [match] = await db.select().from(matches).where(eq(matches.id, matchId)).limit(1);
  if (!match) throw new Error("Match not found");
  await db.update(matches).set({ status: "declined" }).where(eq(matches.id, matchId));
  await db.update(posts).set({ status: "open" }).where(inArray(posts.id, [match.requestId, match.offerId]));
  return { ok: true };
}

/**
 * Complete an accepted match: writes the double-entry ledger pair and rolls
 * the hour totals up onto both members.
 */
export async function completeMatch(matchId: number) {
  const rows = await db
    .select({ match: matches, request: posts, offer: posts })
    .from(matches)
    .innerJoin(posts, eq(matches.requestId, posts.id))
    .where(eq(matches.id, matchId))
    .limit(1);
  const row = rows[0];
  if (!row) throw new Error("Match not found");
  if (row.match.status === "completed") throw new Error("Already completed");

  const offerPost = await db.select().from(posts).where(eq(posts.id, row.match.offerId)).limit(1);
  const offer = offerPost[0];
  if (!offer) throw new Error("Offer missing");

  const requester = row.request.memberId;
  const giver = offer.memberId;
  const hours = Math.max(0.25, Math.round(((row.request.hours + offer.hours) / 2) * 4) / 4);
  const skillRow = await db.select().from(skills).where(eq(skills.id, row.request.skillId)).limit(1);
  const skillName = skillRow[0]?.name ?? "Help";
  const requesterRow = await db.select().from(members).where(eq(members.id, requester)).limit(1);
  const now = new Date();

  await db.transaction(async (tx) => {
    await tx
      .update(matches)
      .set({ status: "completed", completedAt: now })
      .where(eq(matches.id, matchId));
    await tx.update(posts).set({ status: "done" }).where(inArray(posts.id, [row.request.id, offer.id]));
    await tx.insert(ledger).values([
      {
        matchId,
        memberId: giver,
        direction: "credit",
        hours,
        note: `${skillName} for ${requesterRow[0]?.name ?? "a neighbour"}`,
        createdAt: now,
      },
      {
        matchId,
        memberId: requester,
        direction: "debit",
        hours,
        note: `${skillName} — ${row.request.title}`,
        createdAt: now,
      },
    ]);
    await tx
      .update(members)
      .set({
        hoursGiven: sql`${members.hoursGiven} + ${hours}`,
        reviews: sql`${members.reviews} + 1`,
      })
      .where(eq(members.id, giver));
    await tx
      .update(members)
      .set({ hoursReceived: sql`${members.hoursReceived} + ${hours}` })
      .where(eq(members.id, requester));
  });

  return { ok: true, hours };
}
