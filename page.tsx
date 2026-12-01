import type { Metadata } from "next";
import { BoardClient } from "@/components/BoardClient";
import { getBoard, getDemoMemberId, getReferenceData } from "@/lib/data";
import { getSessionMemberId } from "@/lib/session";

export const metadata: Metadata = {
  title: "Open board",
  description: "Every need and every offer in Fernbrook, filterable by district, skill and urgency.",
};

export const dynamic = "force-dynamic";

export default async function BoardPage() {
  const [posts, ref, sessionId, demoId] = await Promise.all([
    getBoard({ limit: 200 }),
    getReferenceData(),
    getSessionMemberId(),
    getDemoMemberId(),
  ]);

  const live = posts.filter((p) => p.status !== "done");
  const districts = ref.hoods.map((h) => ({ name: h.name, accent: h.accent }));
  const categories = [...new Set(ref.skillList.map((s) => s.category))];

  return <BoardClient posts={live} districts={districts} categories={categories} viewerId={sessionId ?? demoId} />;
}
