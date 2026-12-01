import type { Metadata } from "next";
import Link from "next/link";
import { MatchCard } from "@/components/MatchCard";
import { RerunMatches } from "@/components/RerunMatches";
import { Pill } from "@/components/ui";
import { Glyph } from "@/components/Icons";
import { getBoard, getDemoMemberId, getMatchesForMember, getMemberProfile, getTopProposals } from "@/lib/data";
import { getSessionMemberId } from "@/lib/session";
import { compactHours } from "@/lib/format";

export const metadata: Metadata = {
  title: "Matches",
  description: "Scored proposals with their full breakdown — accept, decline, or settle the hours.",
};

export const dynamic = "force-dynamic";

export default async function MatchesPage() {
  const [sessionId, demoId] = await Promise.all([getSessionMemberId(), getDemoMemberId()]);
  const viewerId = sessionId ?? demoId;
  const [me, matches, town, board] = await Promise.all([
    getMemberProfile(viewerId),
    getMatchesForMember(viewerId),
    getTopProposals(6),
    getBoard({ status: "open", limit: 120 }),
  ]);

  const proposed = matches.filter((m) => m.status === "proposed");
  const accepted = matches.filter((m) => m.status === "accepted");
  const completed = matches.filter((m) => m.status === "completed");
  const declined = matches.filter((m) => m.status === "declined");
  const myOpenIds = board.filter((p) => p.member.id === viewerId).map((p) => p.id);

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-lantern">
            <span className="h-px w-8 bg-lantern" />
            Your matches
          </p>
          <h1 className="mt-3 font-display text-[clamp(2rem,4.4vw,3.1rem)] font-semibold leading-[1.03] text-mist-50">
            {proposed.length + accepted.length
              ? `${proposed.length + accepted.length} live ${proposed.length + accepted.length === 1 ? "match" : "matches"}`
              : "The matcher is idle"}
          </h1>
          <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-mist-300">
            Every card below shows its full score breakdown. Accept one and the posts leave the open board; mark it
            done and the hours write themselves into the ledger.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <RerunMatches postIds={myOpenIds} />
          <Link href="/post" className="btn btn-primary sheen !py-2 !text-[12.5px]">
            <Glyph name="plus" className="h-4 w-4" />
            Post a need
          </Link>
        </div>
      </div>

      <div className="mt-7 grid gap-3 sm:grid-cols-4">
        {[
          { k: "Proposed", v: proposed.length, tone: "warm" as const, hint: "waiting for a yes" },
          { k: "In progress", v: accepted.length, tone: "cool" as const, hint: "agreed, not yet settled" },
          { k: "Completed", v: completed.length, tone: "good" as const, hint: `${compactHours(completed.reduce((s, m) => s + m.request.hours, 0))}h settled` },
          { k: "Declined", v: declined.length, tone: "neutral" as const, hint: "back on the board" },
        ].map((s) => (
          <div key={s.k} className="panel-tight p-4">
            <div className="flex items-center justify-between">
              <p className="text-[10.5px] uppercase tracking-[0.16em] text-mist-500">{s.k}</p>
              <Pill tone={s.tone}>{s.v}</Pill>
            </div>
            <p className="num mt-2 text-[26px] font-semibold leading-none text-mist-50">{s.v}</p>
            <p className="mt-1.5 text-[11.5px] text-mist-500">{s.hint}</p>
          </div>
        ))}
      </div>

      {proposed.length === 0 && accepted.length === 0 && (
        <div className="panel mt-6 flex flex-col items-center gap-3 px-6 py-14 text-center">
          <span className="grid h-12 w-12 place-items-center rounded-2xl border border-ink-600 text-mist-500">
            <Glyph name="swap" className="h-5 w-5" />
          </span>
          <h2 className="font-display text-xl font-semibold text-mist-50">
            {me ? `${me.member.name.split(" ")[0]} has nothing pending` : "Nothing pending"}
          </h2>
          <p className="max-w-md text-sm leading-relaxed text-mist-500">
            No open post of yours has cleared the 54-point floor against the current market. Post a need, list an
            offer, or re-run the matcher after someone new joins.
          </p>
          <Link href="/post" className="btn btn-primary sheen mt-1">
            <Glyph name="plus" className="h-4 w-4" />
            Post something
          </Link>
        </div>
      )}

      {accepted.length > 0 && (
        <Section title="In progress" lede="Agreed by both sides. Mark done when the hour has actually been given." accent="#3ed8c2">
          {accepted.map((m, i) => (
            <MatchCard key={m.id} match={m} viewerId={viewerId} expanded={i === 0} />
          ))}
        </Section>
      )}

      {proposed.length > 0 && (
        <Section title="Proposed for you" lede="Ranked by score. Declining puts both posts straight back on the board." accent="#ffc46b">
          {proposed.map((m) => (
            <MatchCard key={m.id} match={m} viewerId={viewerId} />
          ))}
        </Section>
      )}

      <Section
        title="Across town"
        lede="The strongest proposals anywhere in Fernbrook right now — useful if you fancy giving an hour to someone you have not met."
        accent="#ef9fc9"
      >
        {town.map((m) => (
          <MatchCard key={m.id} match={m} viewerId={viewerId} />
        ))}
        {!town.length && <p className="panel p-6 text-center text-sm text-mist-500">No live proposals at this moment.</p>}
      </Section>

      {completed.length > 0 && (
        <Section title="Settled" lede="Closed exchanges, with the hours already written to the ledger." accent="#a9e06a">
          {completed.slice(0, 4).map((m) => (
            <MatchCard key={m.id} match={m} viewerId={viewerId} />
          ))}
        </Section>
      )}
    </div>
  );
}

function Section({
  title,
  lede,
  accent,
  children,
}: {
  title: string;
  lede: string;
  accent: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-12">
      <div className="flex items-baseline gap-3">
        <span className="h-px w-8 shrink-0" style={{ background: accent }} />
        <h2 className="font-display text-[22px] font-semibold text-mist-50">{title}</h2>
      </div>
      <p className="mt-1.5 max-w-2xl pl-11 text-[13px] text-mist-500">{lede}</p>
      <div className="mt-5 space-y-4">{children}</div>
    </section>
  );
}
