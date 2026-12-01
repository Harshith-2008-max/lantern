import { NextResponse } from "next/server";
import { db } from "@/db";
import { posts } from "@/db/schema";
import { getBoard } from "@/lib/data";
import { proposeFor } from "@/lib/actions";
import { getSessionMemberId, setSessionMemberId } from "@/lib/session";
import { getDefaultMemberId } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const kind = url.searchParams.get("kind") as "request" | "offer" | "all" | null;
  const status = url.searchParams.get("status") as "open" | "matched" | "done" | "all" | null;
  const memberId = url.searchParams.get("memberId");
  const rows = await getBoard({
    kind: kind ?? "all",
    status: status ?? "all",
    limit: Number(url.searchParams.get("limit") ?? 200),
    memberId: memberId ? Number(memberId) : undefined,
  });
  return NextResponse.json({ posts: rows });
}

export async function POST(req: Request) {
  let body: {
    kind?: string;
    skillId?: number;
    title?: string;
    details?: string;
    hours?: number;
    urgency?: number;
    neededInHours?: number | null;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const kind = body.kind === "offer" ? "offer" : "request";
  const title = (body.title ?? "").trim();
  const skillId = Number(body.skillId ?? 0);
  if (title.length < 6) return NextResponse.json({ error: "Give your post a title of at least 6 characters." }, { status: 400 });
  if (!skillId) return NextResponse.json({ error: "Pick a skill." }, { status: 400 });

  let memberId = await getSessionMemberId();
  if (!memberId) {
    memberId = await getDefaultMemberId();
    await setSessionMemberId(memberId);
  }

  const hours = Math.min(40, Math.max(0.25, Math.round(Number(body.hours ?? 1) * 4) / 4));
  const urgency = Math.min(3, Math.max(1, Math.round(Number(body.urgency ?? 2))));
  const neededInHours = body.neededInHours ? Number(body.neededInHours) : null;

  const [created] = await db
    .insert(posts)
    .values({
      kind,
      memberId,
      skillId,
      title,
      details: (body.details ?? "").trim().slice(0, 600),
      hours,
      urgency,
      status: "open",
      neededBy: neededInHours ? new Date(Date.now() + neededInHours * 3600_000) : null,
    })
    .returning({ id: posts.id });

  const proposals = await proposeFor(created.id);

  return NextResponse.json({ id: created.id, proposals: proposals.length }, { status: 201 });
}
