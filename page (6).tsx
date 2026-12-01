import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar, Pill, PostCard, StatCard } from "@/components/ui";
import { MatchCard } from "@/components/MatchCard";
import { Glyph } from "@/components/Icons";
import { BarRows } from "@/components/Charts";
import {
  getDemoMemberId,
  getLedger,
  getMatchesForMember,
  getMemberProfile,
  getThanksForMember,
} from "@/lib/data";
import { getSessionMemberId } from "@/lib/session";
import { compactHours, dayLabel, relTime } from "@/lib/format";

export const metadata: Metadata = {
  title: "Neighbour profile",
  description: "Skills, balance, posts and the full ledger history for one neighbour.",
};

export const dynamic = "force-dynamic";

export default async function MemberPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const memberId = Number(id);
  if (!Number.isFinite(memberId)) notFound();

  const [profile, sessionId, demoId] = await Promise.all([
    getMemberProfile(memberId),
    getSessionMemberId(),
    getDemoMemberId(),
  ]);
  if (!profile) notFound();

  const viewerId = sessionId ?? demoId;
  const [entries, matches, thanks] = await Promise.all([
    getLedger({ memberId, limit: 40 }),
    getMatchesForMember(memberId),
    getThanksForMember(memberId),
  ]);

  const { member, hood, skillList, myPosts, balance, rank, given, received } = profile;
  const open = myPosts.filter((p) => p.status === "open" || p.status === "matched");
  const history = myPosts.filter((p) => p.status === "done").slice(0, 6);
  const completed = matches.filter((m) => m.status === "completed").slice(0, 3);
  const isViewer = member.id === viewerId;

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-10 sm:px-6">
      {/* header */}
      <div className="panel grain relative overflow-hidden p-6 sm:p-8">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full blur-3xl"
          style={{ background: hood.accent, opacity: 0.18 }}
        />
        <div className="relative flex flex-wrap items-start gap-6">
          <Avatar name={member.name} accent={hood.accent} size={86} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Pill tone="neutral">
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: hood.accent }} />
                {hood.name}
              </Pill>
              <Pill tone="neutral">@{member.handle}</Pill>
              {isViewer && <Pill tone="warm">this is you</Pill>}
              <Pill tone={balance >= 0 ? "cool" : "warm"}>
                <Glyph name="scale" className="h-3 w-3" />
                {balance >= 0 ? "+" : ""}
                {compactHours(balance)}h
              </Pill>
            </div>
            <h1 className="mt-3 font-display text-[clamp(2rem,4.6vw,3rem)] font-semibold leading-[1.02] text-mist-50">
              {member.name}
            </h1>
            <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-mist-300">{member.bio}</p>
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px] text-mist-500">
              <span className="flex items-center gap-1.5">
                <Glyph name="clock" className="h-3.5 w-3.5" />
                Joined {dayLabel(member.joinedAt)}
              </span>
              <span className="flex items-center gap-1.5">
                <Glyph name="spark" className="h-3.5 w-3.5" />
                {member.rating.toFixed(1)}★ from {member.reviews} exchange{member.reviews === 1 ? "" : "s"}
              </span>
              <span className="flex items-center gap-1.5">
                <Glyph name="users" className="h-3.5 w-3.5" />
                Usually free: {member.availability.toLowerCase()}
              </span>
              <span className="num flex items-center gap-1.5">
                <Glyph name="grid" className="h-3.5 w-3.5" />
                #{rank} giver in Fernbrook
              </span>
            </div>
          </div>
          <div className="flex w-full shrink-0 flex-col gap-2 sm:w-auto">
            <Link href="/post" className="btn btn-primary sheen !py-2 !text-[13px]">
              <Glyph name="plus" className="h-4 w-4" />
              Post a need
            </Link>
            <Link href="/map" className="btn btn-ghost !py-2 !text-[13px]">
              <Glyph name="pin" className="h-4 w-4" />
              Find on the map
            </Link>
          </div>
        </div>
      </div>

      {/* stats */}
      <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Hours given" value={given} decimals={1} suffix="h" glyph="heart" accent="#3ed8c2" hint={`${member.reviews} thank-yous logged`} />
        <StatCard label="Hours received" value={received} decimals={1} suffix="h" glyph="home" accent="#ffc46b" hint="Asking is allowed here" />
        <StatCard label="Open posts" value={open.length} glyph="speech" accent="#ef9fc9" hint={open.length ? "Live on the board" : "Nothing open"} />
        <StatCard label="Settled exchanges" value={myPosts.filter((p) => p.status === "done").length} glyph="scale" accent="#a9e06a" hint="Written to the ledger" />
      </div>

      <div className="mt-10 grid gap-5 lg:grid-cols-[1fr_1.35fr]">
        {/* left rail */}
        <div className="space-y-5">
          <div className="panel p-5">
            <h2 className="font-display text-[19px] font-semibold text-mist-50">What they can give</h2>
            <ul className="mt-4 space-y-2.5">
              {skillList.map((s) => (
                <li key={s.name} className="flex items-center gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-ink-700 text-lantern">
                    <Glyph name={s.glyph} className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] text-mist-100">{s.name}</span>
                    <span className="block text-[11px] text-mist-500">{s.category}</span>
                  </span>
                  <span className="flex shrink-0 gap-0.5">
                    {[1, 2, 3].map((n) => (
                      <span
                        key={n}
                        className="h-1.5 w-4 rounded-full"
                        style={{ background: n <= s.level ? hood.accent : "#1a2634" }}
                      />
                    ))}
                  </span>
                </li>
              ))}
              {!skillList.length && <li className="text-[13px] text-mist-500">No skills listed yet.</li>}
            </ul>
          </div>

          <div className="panel p-5">
            <h2 className="font-display text-[19px] font-semibold text-mist-50">Their ledger</h2>
            <p className="mt-1 text-[12px] text-mist-500">Most recent entries first.</p>
            <ul className="mt-4 divide-y divide-ink-800">
              {entries.slice(0, 8).map((e) => (
                <li key={e.id} className="flex items-center gap-3 py-2.5">
                  <span
                    className={`num w-14 shrink-0 rounded-md px-1.5 py-0.5 text-center text-[11.5px] font-semibold ${
                      e.direction === "credit" ? "bg-signal/12 text-signal" : "bg-lantern/12 text-lantern"
                    }`}
                  >
                    {e.direction === "credit" ? "+" : "−"}
                    {compactHours(e.hours)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12.5px] text-mist-100">{e.note}</span>
                    <span className="block text-[10.5px] text-mist-700">
                      {dayLabel(e.createdAt)} · {relTime(e.createdAt)}
                    </span>
                  </span>
                </li>
              ))}
              {!entries.length && <li className="py-3 text-[13px] text-mist-500">No entries yet — a brand new neighbour.</li>}
            </ul>
            <Link href="/ledger" className="btn btn-ghost mt-4 w-full !py-2 !text-[12.5px]">
              Open the town ledger
            </Link>
          </div>

          <div className="panel p-5">
            <div className="flex items-baseline justify-between">
              <h2 className="font-display text-[19px] font-semibold text-mist-50">Thank-yous received</h2>
              <span className="num text-[12px] text-lantern">{member.rating.toFixed(1)}★</span>
            </div>
            <p className="mt-1 text-[12px] text-mist-500">
              The only thing that moves this score — written by the person on the other side of a finished exchange.
            </p>
            <ul className="mt-4 space-y-3">
              {thanks.map((t) => (
                <li key={`${t.fromMemberId}-${t.createdAt.getTime()}`} className="border-l-2 border-lantern/40 pl-3">
                  <p className="flex items-center gap-2 text-[12px]">
                    <span className="font-semibold text-mist-50">{t.fromName}</span>
                    <span className="flex gap-px text-lantern" aria-label={`${t.rating} out of 5`}>
                      {"★".repeat(t.rating)}
                      <span className="text-ink-600">{"★".repeat(5 - t.rating)}</span>
                    </span>
                    <span className="ml-auto text-[10.5px] text-mist-700">{relTime(t.createdAt)}</span>
                  </p>
                  <p className="mt-1 font-display text-[14px] italic leading-snug text-mist-300">
                    &ldquo;{t.note}&rdquo;
                  </p>
                </li>
              ))}
              {!thanks.length && (
                <li className="rounded-xl border border-dashed border-ink-600 p-4 text-center text-[12.5px] text-mist-500">
                  No thank-yous yet. Their rating is the town default until somebody writes one.
                </li>
              )}
            </ul>
          </div>

          <div className="panel p-5">
            <h2 className="font-display text-[19px] font-semibold text-mist-50">Hours by skill</h2>
            <div className="mt-4">
              {(() => {
                const totals = history.reduce<Record<string, number>>((acc, p) => {
                  acc[p.skill.name] = (acc[p.skill.name] ?? 0) + p.hours;
                  return acc;
                }, {});
                const items = Object.entries(totals)
                  .sort((a, b) => b[1] - a[1])
                  .map(([label, value]) => ({
                    label,
                    value: Math.round(value * 10) / 10,
                    accent: hood.accent,
                  }));
                return items.length ? (
                  <BarRows items={items} />
                ) : (
                  <p className="text-[13px] text-mist-500">No settled hours yet.</p>
                );
              })()}
            </div>
          </div>
        </div>

        {/* main column */}
        <div className="space-y-8">
          <section>
            <h2 className="font-display text-[22px] font-semibold text-mist-50">On the board now</h2>
            {open.length ? (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {open.map((p) => (
                  <PostCard key={p.id} post={p} />
                ))}
              </div>
            ) : (
              <p className="panel mt-4 p-5 text-[13.5px] text-mist-500">
                Nothing open. {isViewer ? "Post something and the matcher will find your counterparties." : ""}
              </p>
            )}
          </section>

          {completed.length > 0 && (
            <section>
              <h2 className="font-display text-[22px] font-semibold text-mist-50">Recent exchanges</h2>
              <div className="mt-4 space-y-4">
                {completed.map((m) => (
                  <MatchCard key={m.id} match={m} viewerId={viewerId} />
                ))}
              </div>
            </section>
          )}

          {history.length > 0 && (
            <section>
              <h2 className="font-display text-[22px] font-semibold text-mist-50">Closed posts</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {history.map((p) => (
                  <PostCard key={p.id} post={p} />
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
