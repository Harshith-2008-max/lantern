import type { Metadata } from "next";
import Link from "next/link";
import { PostForm } from "@/components/PostForm";
import { Glyph } from "@/components/Icons";
import { getBoard, getDemoMemberId, getMemberProfile, getReferenceData } from "@/lib/data";
import { getSessionMemberId } from "@/lib/session";

export const metadata: Metadata = {
  title: "Post a need",
  description: "Twenty seconds to post — the matcher scores the whole market immediately.",
};

export const dynamic = "force-dynamic";

export default async function PostPage() {
  const [ref, board, sessionId, demoId] = await Promise.all([
    getReferenceData(),
    getBoard({ status: "open", limit: 150 }),
    getSessionMemberId(),
    getDemoMemberId(),
  ]);
  const viewerId = sessionId ?? demoId;
  const me = await getMemberProfile(viewerId);
  if (!me) return null;

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-lantern">
            <span className="h-px w-8 bg-lantern" />
            Post to the board
          </p>
          <h1 className="mt-3 font-display text-[clamp(2rem,4.4vw,3.1rem)] font-semibold leading-[1.03] text-mist-50">
            Twenty seconds now,
            <br className="hidden sm:block" /> somebody at your door tonight.
          </h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-mist-300">
            Needs and offers live on the same board and are scored against each other the moment they are posted. No
            pricing, no waiting for a moderator, no group chat archaeology.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            { glyph: "spark", label: "Scored instantly" },
            { glyph: "scale", label: "Settled in hours" },
            { glyph: "shield", label: "Editable by you" },
          ].map((x) => (
            <span key={x.label} className="chip">
              <Glyph name={x.glyph} className="h-3 w-3" />
              {x.label}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-8">
        <PostForm
          skills={ref.skillList}
          openPosts={board.filter((p) => p.member.id !== viewerId)}
          viewer={{ id: me.member.id, name: me.member.name, accent: me.hood.accent }}
        />
      </div>

      <div className="panel mt-8 flex flex-wrap items-center justify-between gap-4 p-5">
        <p className="max-w-xl text-[13.5px] leading-relaxed text-mist-500">
          Posting as <b className="text-mist-100">{me.member.name}</b> in {me.hood.name}. Not you? Use the switcher in
          the top bar — every one of the {ref.people.length} neighbours is playable, and the whole town reacts.
        </p>
        <div className="flex gap-2">
          <Link href="/board" className="btn btn-ghost !py-2 !text-[12.5px]">
            See the board
          </Link>
          <Link href="/matches" className="btn btn-ghost !py-2 !text-[12.5px]">
            Your matches
          </Link>
        </div>
      </div>
    </div>
  );
}
