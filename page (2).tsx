import type { Metadata } from "next";
import Link from "next/link";
import { AreaSeries, BarRows, Gauge } from "@/components/Charts";
import { Avatar, Pill, PostCard, StatCard } from "@/components/ui";
import { MatchCard } from "@/components/MatchCard";
import { Glyph } from "@/components/Icons";
import { Reveal } from "@/components/Motion";
import { RerunMatches } from "@/components/RerunMatches";
import { getBoard, getDemoMemberId, getImpact, getLedger, getMatchesForMember, getMemberProfile } from "@/lib/data";
import { getSessionMemberId } from "@/lib/session";
import { compactHours, relTime } from "@/lib/format";

export const metadata: Metadata = {
  title: "Console",
  description: "Your matches, your balance, and the pulse of the whole town.",
};

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const sessionId = await getSessionMemberId();
  const demoId = await getDemoMemberId();
  const me = (await getMemberProfile(sessionId ?? demoId)) ?? (await getMemberProfile(demoId));
  const [impact, ledgerRows, allOpen] = await Promise.all([
    getImpact(),
    getLedger({ limit: 8 }),
    getBoard({ status: "open", limit: 120 }),
  ]);

  if (!me) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <h1 className="font-display text-3xl font-semibold text-mist-50">No member selected</h1>
        <p className="mt-3 text-mist-500">Pick a neighbour from the switcher in the top bar.</p>
      </div>
    );
  }

  const matches = await getMatchesForMember(me.member.id);
  const live = matches.filter((m) => m.status === "proposed" || m.status === "accepted");
  const settled = matches.filter((m) => m.status === "completed").slice(0, 3);

  const nearby = allOpen
    .filter((p) => p.kind === "request" && p.member.id !== me.member.id)
    .map((p) => ({
      p,
      d: Math.round(Math.hypot(p.member.x - me.member.x, p.member.y - me.member.y) * 0.0094 * 10) / 10,
    }))
    .filter((x) => x.d <= 3.2)
    .sort((a, b) => a.d - b.d || b.p.urgency - a.p.urgency)
    .slice(0, 4);

  const myOpenPostIds = allOpen.filter((p) => p.member.id === me.member.id).map((p) => p.id);
  const weeklyHours = impact.weekly.map((w) => w.hours);
  const townBalance = impact.hoursExchanged;
  const localHour = new Date().getHours();
  const greeting =
    localHour < 5 ? "Still up" : localHour < 12 ? "Morning" : localHour < 18 ? "Afternoon" : "Evening";

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-10 sm:px-6">
      {/* greeting */}
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="flex items-center gap-4">
          <Avatar name={me.member.name} accent={me.hood.accent} size={60} />
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-mist-500">
              {me.hood.name} · member #{String(me.member.id).padStart(3, "0")}
            </p>
            <h1 className="mt-1 font-display text-[clamp(1.9rem,4vw,2.7rem)] font-semibold leading-tight text-mist-50">
              {greeting}, {me.member.name.split(" ")[0]}.
            </h1>
            <p className="mt-1.5 max-w-xl text-[14px] leading-relaxed text-mist-300">{me.member.bio}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Pill tone={me.balance >= 0 ? "cool" : "warm"}>
            <Glyph name="scale" className="h-3 w-3" />
            {me.balance >= 0 ? "+" : ""}
            {compactHours(me.balance)}h banked
          </Pill>
          <RerunMatches postIds={myOpenPostIds} />
          <Link href="/post" className="btn btn-primary sheen !py-2 !text-[12.5px]">
            <Glyph name="plus" className="h-4 w-4" />
            New post
          </Link>
        </div>
      </div>

      {/* guided tour */}
      <div className="panel mt-7 flex flex-wrap items-center gap-x-6 gap-y-3 border-lantern/25 bg-lantern/[0.045] p-4">
        <span className="flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-lantern">
          <Glyph name="bolt" className="h-4 w-4" />
          Sixty-second tour
        </span>
        <ol className="flex flex-1 flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px] text-mist-300">
          {[
            "Accept a match below",
            "Mark it done — the hours write themselves to the ledger",
            "Switch identity in the top bar and see the town from the other side",
            "Open the map and watch hours travel between districts",
          ].map((step, i) => (
            <li key={step} className="flex items-center gap-2">
              <span className="num grid h-5 w-5 place-items-center rounded-full border border-lantern/40 text-[10.5px] text-lantern">
                {i + 1}
              </span>
              {step}
            </li>
          ))}
        </ol>
      </div>

      {/* KPIs */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Your balance"
          value={me.balance}
          decimals={1}
          suffix="h"
          hint={`${compactHours(me.given)}h given · ${compactHours(me.received)}h received`}
          glyph="scale"
          accent={me.balance >= 0 ? "#3ed8c2" : "#ffc46b"}
          href="/ledger"
        />
        <StatCard
          label="Live matches"
          value={live.length}
          hint={live.length ? `${live.filter((m) => m.status === "accepted").length} in progress` : "Nothing pending"}
          glyph="swap"
          accent="#ef9fc9"
          href="/matches"
        />
        <StatCard
          label="Open posts of yours"
          value={myOpenPostIds.length}
          hint={myOpenPostIds.length ? "Being scored against the town" : "Post a need or an offer"}
          glyph="home"
          accent="#a9e06a"
          href="/board"
        />
        <StatCard
          label="Town hours moved"
          value={townBalance}
          suffix="h"
          hint={`${impact.exchanges} exchanges · ${impact.members} neighbours`}
          glyph="users"
          accent="#ffc46b"
          spark={weeklyHours}
          href="/ledger"
        />
      </div>

      {/* matches */}
      <section className="mt-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-lantern">
              <span className="h-px w-8 bg-lantern" />
              The matcher has been busy
            </p>
            <h2 className="mt-2.5 font-display text-[clamp(1.6rem,3vw,2.2rem)] font-semibold leading-tight text-mist-50">
              {live.length ? `${live.length} match${live.length === 1 ? "" : "es"} waiting on you` : "Nothing waiting on you"}
            </h2>
          </div>
          <Link href="/matches" className="btn btn-ghost !py-2 !text-[12.5px]">
            All matches
            <Glyph name="arrow" className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6 space-y-4">
          {live.length ? (
            live.slice(0, 3).map((m, i) => (
              <Reveal key={m.id} delay={i * 70}>
                <MatchCard match={m} viewerId={me.member.id} expanded={i === 0} />
              </Reveal>
            ))
          ) : (
            <div className="panel flex flex-col items-center gap-3 px-6 py-12 text-center">
              <span className="grid h-12 w-12 place-items-center rounded-2xl border border-ink-600 text-mist-500">
                <Glyph name="spark" className="h-5 w-5" />
              </span>
              <h3 className="font-display text-xl font-semibold text-mist-50">No proposals yet</h3>
              <p className="max-w-md text-sm leading-relaxed text-mist-500">
                The matcher scores your posts every time the market changes. Post something — or list a skill you can
                give — and candidates appear here within seconds.
              </p>
              <Link href="/post" className="btn btn-primary sheen mt-1">
                <Glyph name="plus" className="h-4 w-4" />
                Post something
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* two column: nearby needs + town pulse */}
      <section className="mt-12 grid gap-5 lg:grid-cols-[1.1fr_1fr]">
        <div className="panel p-5">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-[20px] font-semibold text-mist-50">Needs within walking distance</h2>
            <Link href="/board" className="text-[12px] text-lantern underline-grow">
              whole board
            </Link>
          </div>
          <p className="mt-1 text-[12.5px] text-mist-500">Sorted by how close they are to {me.hood.name}.</p>
          <div className="mt-4 space-y-2.5">
            {nearby.length ? (
              nearby.map(({ p, d }) => (
                <Link
                  key={p.id}
                  href="/board"
                  className="group flex items-center gap-3 rounded-2xl border border-ink-700 bg-ink-850/60 p-3 transition-all hover:-translate-y-0.5 hover:border-lantern/45"
                >
                  <span
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border"
                    style={{ borderColor: `${p.member.accent}44`, color: p.member.accent, background: `${p.member.accent}10` }}
                  >
                    <Glyph name={p.skill.glyph} className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] font-medium text-mist-50 group-hover:text-lantern">
                      {p.title}
                    </span>
                    <span className="block truncate text-[11.5px] text-mist-500">
                      {p.member.name} · {p.skill.name} · {relTime(p.createdAt)}
                    </span>
                  </span>
                  <span className="num shrink-0 text-right">
                    <span className="block text-[12.5px] text-mist-100">{compactHours(p.hours)}h</span>
                    <span className="block text-[10.5px] text-mist-700">{d} km</span>
                  </span>
                  {p.urgency >= 3 && <Pill tone="hot">urgent</Pill>}
                </Link>
              ))
            ) : (
              <p className="rounded-2xl border border-dashed border-ink-600 p-5 text-center text-[13px] text-mist-500">
                Nothing open within 3 km. Try the whole board — Fernbrook is small enough that a lift is usually worth
                it.
              </p>
            )}
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {settled.slice(0, 2).map((m) => (
              <div key={m.id} className="rounded-2xl border border-ink-700 bg-ink-850/60 p-3.5">
                <p className="flex items-center gap-2 text-[10.5px] uppercase tracking-[0.14em] text-moss">
                  <Glyph name="check" className="h-3 w-3" />
                  Settled {m.completedAt ? relTime(m.completedAt) : ""}
                </p>
                <p className="mt-2 line-clamp-2 font-display text-[14.5px] leading-snug text-mist-100">
                  {m.request.title}
                </p>
                <p className="num mt-1.5 text-[11px] text-mist-500">
                  {m.request.member.name} ← {m.offer.member.name} · {compactHours(m.request.hours)}h
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-5">
          <div className="panel p-5">
            <div className="flex items-baseline justify-between">
              <h2 className="font-display text-[20px] font-semibold text-mist-50">Town pulse</h2>
              <Pill tone="warm">last 8 weeks</Pill>
            </div>
            <div className="mt-3">
              <AreaSeries data={impact.weekly} height={160} />
            </div>
          </div>

          <div className="panel p-5">
            <h2 className="font-display text-[20px] font-semibold text-mist-50">District league</h2>
            <div className="mt-4">
              <BarRows
                items={impact.byNeighborhood.map((h) => ({
                  label: h.name,
                  value: h.hours,
                  accent: h.accent,
                  sub: `${h.members}p`,
                }))}
              />
            </div>
          </div>

          <div className="panel grid grid-cols-2 gap-4 p-5">
            <Gauge
              value={impact.openNeeds}
              total={Math.max(1, impact.openNeeds + impact.openOffers)}
              label="of the board is needs"
              accent="#ffc46b"
            />
            <Gauge
              value={impact.balanceCheck.credits}
              total={Math.max(0.001, impact.balanceCheck.debits)}
              label="credits vs debits"
              accent="#a9e06a"
            />
          </div>
        </div>
      </section>

      {/* activity + top givers */}
      <section className="mt-12 grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <div className="panel p-5">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-[20px] font-semibold text-mist-50">Latest ledger entries</h2>
            <Link href="/ledger" className="text-[12px] text-lantern underline-grow">
              full ledger
            </Link>
          </div>
          <ul className="mt-4 divide-y divide-ink-800">
            {ledgerRows.map((r) => (
              <li key={r.id} className="flex items-center gap-3 py-2.5">
                <Avatar name={r.member.name} accent={r.member.accent} size={28} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] text-mist-100">{r.note}</span>
                  <span className="block truncate text-[11px] text-mist-500">
                    {r.member.name} · {r.member.neighborhood} · {relTime(r.createdAt)}
                  </span>
                </span>
                <span
                  className={`num shrink-0 text-[13px] font-semibold ${r.direction === "credit" ? "text-signal" : "text-lantern"}`}
                >
                  {r.direction === "credit" ? "+" : "−"}
                  {compactHours(r.hours)}h
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="panel p-5">
          <h2 className="font-display text-[20px] font-semibold text-mist-50">Skills the town is short of</h2>
          <p className="mt-1 text-[12.5px] text-mist-500">
            Open needs per skill — these are the gaps you could fill for hours.
          </p>
          <ul className="mt-4 space-y-2">
            {impact.bySkill
              .filter((s) => s.open > 0)
              .slice(0, 6)
              .map((s) => (
                <li key={s.name} className="flex items-center gap-3">
                  <span className="min-w-0 flex-1 truncate text-[13px] text-mist-300">{s.name}</span>
                  <span className="num shrink-0 rounded-md bg-lantern/12 px-2 py-0.5 text-[11.5px] text-lantern">
                    {s.open} open
                  </span>
                  <span className="num w-14 shrink-0 text-right text-[11.5px] text-mist-700">{compactHours(s.hours)}h</span>
                </li>
              ))}
            {!impact.bySkill.some((s) => s.open > 0) && (
              <li className="rounded-xl border border-dashed border-ink-600 p-4 text-center text-[12.5px] text-mist-500">
                No skill shortages right now — a rare and lovely thing.
              </li>
            )}
          </ul>
          <Link href="/post" className="btn btn-ghost mt-5 w-full !py-2 !text-[12.5px]">
            <Glyph name="plus" className="h-4 w-4" />
            Offer one of your skills
          </Link>
        </div>
      </section>

      {/* board strip */}
      <section className="mt-12">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-[20px] font-semibold text-mist-50">Fresh on the board</h2>
          <Link href="/board" className="text-[12px] text-lantern underline-grow">
            browse everything
          </Link>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {allOpen.slice(0, 4).map((p) => (
            <PostCard key={p.id} post={p} />
          ))}
        </div>
      </section>
    </div>
  );
}
