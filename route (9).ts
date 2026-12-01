import { NextResponse } from "next/server";
import { acceptMatch, completeMatch, declineMatch, endorseMatch } from "@/lib/actions";
import { getSessionMemberId } from "@/lib/session";
import { getDemoMemberId } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const matchId = Number(id);
  const body = (await req.json().catch(() => ({}))) as {
    action?: string;
    rating?: number;
    note?: string;
  };
  if (!Number.isFinite(matchId)) return NextResponse.json({ error: "Bad match id" }, { status: 400 });

  try {
    switch (body.action) {
      case "accept":
        await acceptMatch(matchId);
        return NextResponse.json({ ok: true, status: "accepted" });
      case "decline":
        await declineMatch(matchId);
        return NextResponse.json({ ok: true, status: "declined" });
      case "complete": {
        const res = await completeMatch(matchId);
        return NextResponse.json({ ok: true, status: "completed", hours: res.hours });
      }
      case "endorse": {
        const viewer = (await getSessionMemberId()) ?? (await getDemoMemberId());
        const res = await endorseMatch(matchId, viewer, Number(body.rating ?? 5), body.note ?? "");
        return NextResponse.json({ ok: true, status: "endorsed", rating: res.rating });
      }
      default:
        return NextResponse.json({ error: "Unknown action" }, { status: 400 });
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : "Something went wrong";
    return NextResponse.json({ error: message }, { status: 409 });
  }
}
