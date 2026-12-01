"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Glyph } from "@/components/Icons";

export function RerunMatches({ postIds }: { postIds: number[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  async function run() {
    if (!postIds.length) return;
    setBusy(true);
    setResult(null);
    let created = 0;
    for (const id of postIds) {
      const res = await fetch("/api/matches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ postId: id }),
      });
      const data = (await res.json().catch(() => ({}))) as { created?: number };
      created += data.created ?? 0;
    }
    setBusy(false);
    setResult(
      created > 0
        ? `${created} new proposal${created === 1 ? "" : "s"} added`
        : "No new candidates cleared the floor",
    );
    router.refresh();
  }

  return (
    <span className="flex items-center gap-3">
      <button type="button" onClick={run} disabled={busy || !postIds.length} className="btn btn-ghost !py-2 !text-[12.5px] disabled:opacity-45">
        <Glyph name="bolt" className="h-4 w-4" />
        {busy ? "Scoring…" : "Re-run the matcher"}
      </button>
      {result && (
        <span className="anim-rise num text-[12px] text-signal">{result}</span>
      )}
    </span>
  );
}
