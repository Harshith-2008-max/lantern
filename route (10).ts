import { NextResponse } from "next/server";
import { getMatchesForPost } from "@/lib/data";
import { proposeFor } from "@/lib/actions";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const postId = Number(url.searchParams.get("postId") ?? 0);
  if (!postId) return NextResponse.json({ matches: [] });
  const rows = await getMatchesForPost(postId);
  return NextResponse.json({ matches: rows });
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { postId?: number; minScore?: number };
  const postId = Number(body.postId ?? 0);
  if (!postId) return NextResponse.json({ error: "postId required" }, { status: 400 });
  const ids = await proposeFor(postId, body.minScore ?? 50, 4);
  const rows = await getMatchesForPost(postId);
  return NextResponse.json({ created: ids.length, matches: rows });
}
