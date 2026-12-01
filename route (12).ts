import { NextResponse } from "next/server";
import { count, sql } from "drizzle-orm";
import { db } from "@/db";
import { ledger, matches, members, posts } from "@/db/schema";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

/** Bootstraps the demo town and reports what is in the database. */
export async function GET() {
  await ensureSeeded();
  const [m, p, mt, l] = await Promise.all([
    db.select({ n: count() }).from(members),
    db.select({ n: count() }).from(posts),
    db.select({ n: count() }).from(matches),
    db
      .select({ n: count(), hours: sql<number>`coalesce(sum(${ledger.hours}),0)::float` })
      .from(ledger),
  ]);
  return NextResponse.json({
    ok: true,
    members: m[0]?.n ?? 0,
    posts: p[0]?.n ?? 0,
    matches: mt[0]?.n ?? 0,
    ledgerEntries: l[0]?.n ?? 0,
    ledgerHours: Math.round(Number(l[0]?.hours ?? 0) * 10) / 10,
  });
}
