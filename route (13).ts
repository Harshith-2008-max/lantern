import { NextResponse } from "next/server";
import { db } from "@/db";
import { members, neighborhoods } from "@/db/schema";
import { asc, eq } from "drizzle-orm";
import { getSessionMemberId, setSessionMemberId } from "@/lib/session";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function GET() {
  await ensureSeeded();
  const rows = await db
    .select({
      id: members.id,
      name: members.name,
      handle: members.handle,
      neighborhood: neighborhoods.name,
      accent: neighborhoods.accent,
      hoursGiven: members.hoursGiven,
      hoursReceived: members.hoursReceived,
    })
    .from(members)
    .innerJoin(neighborhoods, eq(members.neighborhoodId, neighborhoods.id))
    .orderBy(asc(members.name));
  const current = await getSessionMemberId();
  return NextResponse.json({ members: rows, current });
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { memberId?: number };
  const memberId = Number(body.memberId ?? 0);
  if (!Number.isFinite(memberId) || memberId <= 0) {
    await setSessionMemberId(null);
    return NextResponse.json({ ok: true, current: null });
  }
  await setSessionMemberId(memberId);
  return NextResponse.json({ ok: true, current: memberId });
}
