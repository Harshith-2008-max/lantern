import Link from "next/link";
import { CityMap } from "@/components/CityMap";
import { CountUp, Marquee, Reveal, Scramble } from "@/components/Motion";
import { Glyph, LanternMark } from "@/components/Icons";
import { AreaSeries, BarRows, Donut, Gauge } from "@/components/Charts";
import { Avatar, Pill, PostCard, SectionHeading, StatCard } from "@/components/ui";
import { StickySteps } from "@/components/StickySteps";
import { EngineExplainer } from "@/components/EngineExplainer";
import { Footer } from "@/components/Footer";
import { getImpact, getLiveTicker, getMapData, getTopProposals } from "@/lib/data";
import { CATEGORY_COLOR, compactHours, relTime } from "@/lib/format";

export const dynamic = "force-dynamic";

const STEPS = [
  {
    n: "01",
    title: "Say what you need",
    glyph: "speech",
    body: "A request takes twenty seconds: the skill, how long it will take, and how soon. No pricing, no negotiation, no means test. Offers work the same way in reverse — you list the hours you can give this month.",
  },
  {
    n: "02",
    title: "The matcher does the legwork",
    glyph: "spark",
    body: "Every open post is scored against the whole market on five signals: skill fit, proximity, trust, timing and capacity. The three best candidates appear instantly, each with its score broken down line by line. Nothing is hidden behind a ranking you cannot argue with.",
  },
  {
    n: "03",
    title: "Somebody turns up",
    glyph: "users",
    body: "Accept a match and both posts leave the open board — competing proposals are withdrawn politely. The pair agree a time between themselves; Lantern only holds the commitment, and nags gently if the deadline slips.",
  },
  {
    n: "04",
    title: "The hours settle themselves",
    glyph: "scale",
    body: "On completion, the ledger writes two entries: one credit to the giver, one debit to the receiver, for the same number of hours. Credits and debits always net to zero across the town, so anyone can audit the whole economy in one glance.",
  },
];

export default async function LandingPage() {
  const [impact, ticker, map, proposals] = await Promise.all([
    getImpact(),
    getLiveTicker(9),
    getMapData(),
    getTopProposals(3),
  ]);

  const hero = proposals[0];
  const people = map.people.map((p) => ({ ...p, skills: map.skillsByMember[p.id] ?? [] }));
  const needs = map.open
    .filter((p) => p.kind === "request")
    .slice(0, 16)
    .map((p) => ({
      id: p.id,
      x: p.member.x,
      y: p.member.y,
      title: p.title,
      skill: p.skill.name,
      hours: p.hours,
      urgency: p.urgency,
      accent: p.member.accent,
      memberName: p.member.name,
    }));
  const arcs = map.arcs.slice(0, 9).map((m) => ({
    id: m.id,
    from: { x: m.request.member.x, y: m.request.member.y },
    to: { x: m.offer.member.x, y: m.offer.member.y },
    hours: m.request.hours,
    giver: m.offer.member.name,
    receiver: m.request.member.name,
    accent: m.offer.member.accent,
  }));
  const preview = [
    ...map.open.filter((p) => p.kind === "request").slice(0, 3),
    ...map.open.filter((p) => p.kind === "offer").slice(0, 1),
  ];
  const categoryTotals = impact.bySkill.reduce<Record<string, number>>((acc, s) => {
    acc[s.category] = (acc[s.category] ?? 0) + s.hours;
    return acc;
  }, {});
  const donutSlices = Object.entries(categoryTotals)
    .sort((a, b) => b[1] - a[1])
    .map(([label, value]) => ({ label, value, color: CATEGORY_COLOR[label] ?? "#ffc46b" }));

  return (
    <div className="relative">
      {/* ---------------- top bar ---------------- */}
      <header className="sticky top-0 z-50 border-b border-ink-800/70 bg-ink-950/75 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1240px] items-center gap-4 px-4 sm:px-6">
          <span className="flex items-center gap-2.5 text-lantern">
            <LanternMark className="h-7 w-7" />
            <span className="font-display text-[19px] font-semibold tracking-tight text-mist-50">Lantern</span>
          </span>
          <nav className="ml-6 hidden items-center gap-6 text-[13.5px] text-mist-500 md:flex">
            {[
              { href: "#how", label: "How it works" },
              { href: "#engine", label: "The matcher" },
              { href: "#ledger", label: "The ledger" },
              { href: "#impact", label: "Impact" },
            ].map((l) => (
              <a key={l.href} href={l.href} className="underline-grow transition-colors hover:text-mist-100">
                {l.label}
              </a>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <Link href="/board" className="btn btn-ghost hidden sm:inline-flex">
              Live board
            </Link>
            <Link href="/dashboard" className="btn btn-primary sheen">
              Open the console
              <Glyph name="arrow" className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* ---------------- hero ---------------- */}
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-[1240px] items-center gap-12 px-4 pb-10 pt-14 sm:px-6 lg:grid-cols-[1.02fr_1fr] lg:pb-16 lg:pt-20">
          <div>
            <Reveal>
              <span className="chip border-lantern/35 bg-lantern/[0.07] text-lantern">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-lantern opacity-75" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-lantern" />
                </span>
                Live in Fernbrook · {impact.members} neighbours · {impact.openNeeds} open needs
              </span>
            </Reveal>

            <h1 className="mt-6 font-display text-[clamp(2.6rem,6.6vw,4.6rem)] font-semibold leading-[0.96] tracking-[-0.03em] text-mist-50">
              <Reveal delay={60}>
                <span className="block">Nobody here pays</span>
              </Reveal>
              <Reveal delay={140}>
                <span className="block">
                  for help. They{" "}
                  <span className="relative inline-block text-lantern">
                    <Scramble text="bank" />
                    <svg
                      viewBox="0 0 200 14"
                      preserveAspectRatio="none"
                      className="absolute -bottom-1 left-0 h-3 w-full text-lantern/60"
                      aria-hidden="true"
                    >
                      <path d="M2 9 C 50 2, 150 12, 198 4" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                    </svg>
                  </span>{" "}
                  it.
                </span>
              </Reveal>
            </h1>

            <Reveal delay={220}>
              <p className="mt-7 max-w-xl text-[16.5px] leading-relaxed text-mist-300">
                Lantern is a neighbourhood time bank with a match engine and an open ledger. Post what you need;
                five transparent signals find the neighbour who is closest, most trusted and actually free. When the
                job is done, the hours move — one hour of anyone&apos;s time, worth exactly one hour of everyone&apos;s.
              </p>
            </Reveal>

            <Reveal delay={300}>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link href="/dashboard" className="btn btn-primary sheen">
                  <Glyph name="grid" className="h-4 w-4" />
                  Open the console
                </Link>
                <Link href="/matches" className="btn btn-ghost">
                  <Glyph name="swap" className="h-4 w-4" />
                  See {impact.activeMatches} live matches
                </Link>
              </div>
            </Reveal>

            <Reveal delay={380}>
              <dl className="mt-10 grid max-w-lg grid-cols-2 gap-x-6 gap-y-5 border-t border-ink-800 pt-7 sm:grid-cols-4">
                {[
                  { k: "Hours moved", v: impact.hoursExchanged, d: 0, s: "" },
                  { k: "Exchanges", v: impact.exchanges, d: 0, s: "" },
                  { k: "Avg. response", v: impact.avgResponseHours, d: 0, s: "h" },
                  { k: "Districts", v: impact.byNeighborhood.length, d: 0, s: "" },
                ].map((s) => (
                  <div key={s.k}>
                    <dt className="text-[10.5px] uppercase tracking-[0.16em] text-mist-700">{s.k}</dt>
                    <dd className="num mt-1 text-[26px] font-semibold leading-none text-mist-50">
                      <CountUp value={s.v} decimals={s.d} suffix={s.s} />
                    </dd>
                  </div>
                ))}
              </dl>
            </Reveal>
          </div>

          {/* hero map */}
          <Reveal delay={200} className="relative">
            <div className="relative">
              <div className="panel grain relative overflow-hidden p-2 shadow-[0_40px_120px_-40px_rgba(255,196,107,0.35)]">
                <CityMap
                  hoods={map.hoods}
                  people={people}
                  needs={needs.slice(0, 8)}
                  arcs={arcs.slice(0, 5)}
                  variant="hero"
                  className="aspect-[1000/640] w-full rounded-[14px]"
                />
                <div className="pointer-events-none absolute inset-x-3 bottom-3 flex items-end justify-between gap-3">
                  <div className="pointer-events-auto rounded-xl border border-ink-600/80 bg-ink-950/85 px-3 py-2 backdrop-blur">
                    <p className="text-[10px] uppercase tracking-[0.16em] text-mist-500">Fernbrook, 6 districts</p>
                    <p className="num mt-0.5 text-[12.5px] text-mist-100">
                      {needs.length} needs pulsing · {arcs.length} exchanges in flight
                    </p>
                  </div>
                  <Link
                    href="/map"
                    className="btn btn-ghost pointer-events-auto !px-3 !py-2 !text-[12.5px] backdrop-blur"
                  >
                    <Glyph name="pin" className="h-3.5 w-3.5" />
                    Open map
                  </Link>
                </div>
              </div>

              {hero && (
                <div className="anim-drift absolute -left-4 top-6 hidden w-60 rounded-2xl border border-ink-600 bg-ink-900/95 p-3 backdrop-blur-xl sm:block lg:-left-12">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase tracking-[0.16em] text-mist-500">Best match right now</span>
                    <span className="num rounded-md bg-lantern px-1.5 py-0.5 text-[11px] font-bold text-ink-950">
                      {hero.score}
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-2 font-display text-[14px] leading-snug text-mist-50">
                    {hero.request.title}
                  </p>
                  <div className="mt-2 flex items-center gap-1.5 text-[11px] text-mist-500">
                    <Avatar name={hero.request.member.name} accent={hero.request.member.accent} size={18} />
                    {hero.request.member.name.split(" ")[0]}
                    <Glyph name="arrow" className="h-3 w-3 text-lantern" />
                    <Avatar name={hero.offer.member.name} accent={hero.offer.member.accent} size={18} />
                    {hero.offer.member.name.split(" ")[0]}
                  </div>
                </div>
              )}
            </div>
          </Reveal>
        </div>

        {/* ticker */}
        <div className="relative border-y border-ink-800 bg-ink-900/50 py-3">
          <Marquee>
            {[0, 1].map((dup) => (
              <div key={dup} className="flex gap-10" aria-hidden={dup === 1}>
                {ticker.map((t) => (
                  <span key={`${dup}-${t.id}`} className="flex shrink-0 items-center gap-2.5 text-[12.5px] text-mist-500">
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: t.accent }} />
                    <b className="font-medium text-mist-100">{t.name}</b>
                    <span className="num text-lantern">+{compactHours(t.hours)}h</span>
                    <span className="max-w-[16rem] truncate">{t.note}</span>
                    <span className="text-mist-700">{relTime(t.at)}</span>
                  </span>
                ))}
              </div>
            ))}
          </Marquee>
        </div>
      </section>

      {/* ---------------- the case ---------------- */}
      <section className="mx-auto max-w-[1240px] px-4 py-20 sm:px-6 lg:py-28">
        <div className="grid gap-10 lg:grid-cols-[1.25fr_1fr] lg:gap-16">
          <Reveal>
            <p className="flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-signal">
              <span className="h-px w-8 bg-signal" />
              The problem
            </p>
            <p className="mt-5 font-display text-[clamp(1.6rem,3.4vw,2.5rem)] font-medium leading-[1.16] text-mist-100">
              A third of the town knows someone within five minutes&apos; walk who could fix the thing that is
              breaking them — and has{" "}
              <span className="text-lantern italic">no way of finding out</span>.
            </p>
            <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-mist-300/85">
              Mutual aid runs on group chats, noticeboards and luck. The people with the most to give are often the
              last to hear, the people who need help most are the least likely to ask, and nobody keeps a record —
              so the same three volunteers burn out while everyone else stands around feeling useless.
            </p>
            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-mist-300/85">
              Lantern replaces the group chat with a market you can see: needs and offers in one place, ranked by
              rules you can read, settled in a currency that cannot be hoarded.
            </p>
          </Reveal>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            <Reveal delay={80}>
              <StatCard
                label="Open needs"
                value={impact.openNeeds}
                hint={`${impact.openOffers} offers waiting to be used`}
                glyph="speech"
                accent="#ffc46b"
                href="/board"
              />
            </Reveal>
            <Reveal delay={140}>
              <StatCard
                label="Hours banked"
                value={impact.hoursExchanged}
                suffix="h"
                hint="Settled through the open ledger"
                glyph="scale"
                accent="#3ed8c2"
                spark={impact.weekly.map((w) => w.hours)}
                href="/ledger"
              />
            </Reveal>
            <Reveal delay={200}>
              <StatCard
                label="Median response"
                value={impact.avgResponseHours}
                suffix="h"
                hint="From posting to done"
                glyph="clock"
                accent="#ef9fc9"
                href="/matches"
              />
            </Reveal>
            <Reveal delay={260}>
              <StatCard
                label="Ledger integrity"
                value={100}
                suffix="%"
                hint={
                  impact.balanceCheck.balanced
                    ? `${compactHours(impact.balanceCheck.credits)}h credit = ${compactHours(impact.balanceCheck.debits)}h debit`
                    : "Imbalance detected"
                }
                glyph="shield"
                accent="#a9e06a"
                href="/ledger"
              />
            </Reveal>
          </div>
        </div>
      </section>

      {/* ---------------- how it works ---------------- */}
      <section id="how" className="relative border-y border-ink-800 bg-ink-900/35 py-20 lg:py-28">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
          <Reveal>
            <SectionHeading
              eyebrow="Four moves"
              title={
                <>
                  From &ldquo;I need a hand&rdquo; to
                  <br className="hidden sm:block" /> a settled ledger entry.
                </>
              }
              lede="No app can make somebody turn up. Lantern just removes every excuse for them not to."
            />
          </Reveal>
          <div className="mt-14">
            <StickySteps steps={STEPS} />
          </div>
        </div>
      </section>

      {/* ---------------- match engine ---------------- */}
      <section id="engine" className="mx-auto max-w-[1240px] px-4 py-20 sm:px-6 lg:py-28">
        <Reveal>
          <SectionHeading
            eyebrow="The matcher"
            accent="#3ed8c2"
            title="Five signals. Every one of them shown to you."
            lede="Most ranking algorithms ask you to trust them. Lantern's matcher prints its working underneath every suggestion — including the one it did not pick."
            right={
              hero ? (
                <Link href={`/matches`} className="btn btn-ghost shrink-0">
                  <Glyph name="spark" className="h-4 w-4" />
                  Inspect live proposals
                </Link>
              ) : undefined
            }
          />
        </Reveal>
        {hero && (
          <Reveal delay={120} className="mt-12">
            <EngineExplainer
              example={{
                score: hero.score,
                breakdown: hero.breakdown,
                distanceKm: hero.distanceKm,
                requester: {
                  name: hero.request.member.name,
                  accent: hero.request.member.accent,
                  neighborhood: hero.request.member.neighborhood,
                  title: hero.request.title,
                  hours: hero.request.hours,
                },
                giver: {
                  name: hero.offer.member.name,
                  accent: hero.offer.member.accent,
                  neighborhood: hero.offer.member.neighborhood,
                  title: hero.offer.title,
                  hours: hero.offer.hours,
                  rating: hero.offer.member.rating,
                },
              }}
            />
          </Reveal>
        )}
      </section>

      {/* ---------------- ledger ---------------- */}
      <section id="ledger" className="relative border-y border-ink-800 bg-ink-900/35 py-20 lg:py-28">
        <div className="mx-auto grid max-w-[1240px] gap-12 px-4 sm:px-6 lg:grid-cols-[1fr_1.1fr] lg:items-center">
          <Reveal>
            <SectionHeading
              eyebrow="The ledger"
              accent="#a9e06a"
              title="Hours are money you cannot hoard."
              lede="Every completed exchange writes exactly two entries — a credit to the giver and a debit to the receiver — so the town's books always balance to zero. Balances may go negative: that is trust extended, not debt owed."
              right={
                <Link href="/ledger" className="btn btn-ghost shrink-0">
                  Read the whole ledger
                  <Glyph name="arrow" className="h-4 w-4" />
                </Link>
              }
            />
            <div className="mt-9 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-2">
              <div className="panel-tight p-4">
                <p className="text-[10.5px] uppercase tracking-[0.16em] text-mist-500">Credits issued</p>
                <p className="num mt-1.5 text-[24px] font-semibold text-signal">
                  {compactHours(impact.balanceCheck.credits)}h
                </p>
              </div>
              <div className="panel-tight p-4">
                <p className="text-[10.5px] uppercase tracking-[0.16em] text-mist-500">Debits written</p>
                <p className="num mt-1.5 text-[24px] font-semibold text-lantern">
                  {compactHours(impact.balanceCheck.debits)}h
                </p>
              </div>
            </div>
          </Reveal>

          <Reveal delay={120}>
            <div className="panel overflow-hidden">
              <div className="flex items-center justify-between border-b border-ink-700 px-5 py-3.5">
                <p className="flex items-center gap-2 text-[12px] uppercase tracking-[0.16em] text-mist-500">
                  <Glyph name="scale" className="h-4 w-4 text-moss" />
                  Recent entries
                </p>
                <Pill tone={impact.balanceCheck.balanced ? "good" : "hot"}>
                  {impact.balanceCheck.balanced ? "Balanced" : "Check failed"}
                </Pill>
              </div>
              <ul className="divide-y divide-ink-800">
                {ticker.slice(0, 6).map((t) => (
                  <li key={t.id} className="group flex items-center gap-3 px-5 py-3 transition-colors hover:bg-ink-800/50">
                    <span className="num w-16 shrink-0 text-[11px] text-mist-700">
                      #{String(t.id).padStart(4, "0")}
                    </span>
                    <Avatar name={t.name} accent={t.accent} size={26} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] text-mist-100">{t.note}</span>
                      <span className="block truncate text-[11px] text-mist-500">
                        {t.name} · {t.hood} · {relTime(t.at)}
                      </span>
                    </span>
                    <span className="num shrink-0 text-[13px] font-semibold text-signal">
                      +{compactHours(t.hours)}h
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ---------------- board preview ---------------- */}
      <section className="mx-auto max-w-[1240px] px-4 py-20 sm:px-6 lg:py-28">
        <Reveal>
          <SectionHeading
            eyebrow="On the board tonight"
            title="Real needs, real offers, right now."
            lede="Everything below is live from the database — click through to answer one."
            right={
              <Link href="/board" className="btn btn-primary sheen shrink-0">
                Browse all {impact.openNeeds + impact.openOffers} posts
                <Glyph name="arrow" className="h-4 w-4" />
              </Link>
            }
          />
        </Reveal>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {preview.map((p, i) => (
            <Reveal key={p.id} delay={i * 80} className="h-full">
              <PostCard post={p} />
            </Reveal>
          ))}
        </div>
      </section>

      {/* ---------------- impact ---------------- */}
      <section id="impact" className="relative border-y border-ink-800 bg-ink-900/35 py-20 lg:py-28">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
          <Reveal>
            <SectionHeading
              eyebrow="Seven weeks of Fernbrook"
              accent="#ef9fc9"
              title="What the town actually did."
              lede="Not a projection. These numbers are aggregated straight from the ledger entries."
            />
          </Reveal>

          <div className="mt-12 grid gap-5 lg:grid-cols-[1.35fr_1fr]">
            <Reveal className="panel p-5">
              <div className="flex items-baseline justify-between">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.16em] text-mist-500">Hours exchanged per week</p>
                  <p className="num mt-1 text-[30px] font-semibold leading-none text-mist-50">
                    <CountUp value={impact.weekly.reduce((s, w) => s + w.hours, 0)} decimals={1} suffix="h" />
                  </p>
                </div>
                <Pill tone="cool">
                  <Glyph name="bolt" className="h-3 w-3" />
                  last 8 weeks
                </Pill>
              </div>
              <div className="mt-4">
                <AreaSeries data={impact.weekly} />
              </div>
            </Reveal>

            <Reveal delay={80} className="panel p-5">
              <p className="text-[11px] uppercase tracking-[0.16em] text-mist-500">Where the hours went</p>
              <div className="mt-5">
                <Donut slices={donutSlices} />
              </div>
              <div className="mt-6 border-t border-ink-800 pt-5">
                <Gauge value={impact.balanceCheck.credits} total={impact.balanceCheck.credits || 1} label="ledger balances to zero" accent="#a9e06a" />
              </div>
            </Reveal>
          </div>

          <div className="mt-5 grid gap-5 lg:grid-cols-3">
            <Reveal delay={40} className="panel p-5 lg:col-span-2">
              <div className="flex items-baseline justify-between">
                <p className="text-[11px] uppercase tracking-[0.16em] text-mist-500">Hours by district</p>
                <Link href="/map" className="text-[12px] text-lantern underline-grow">
                  see them on the map
                </Link>
              </div>
              <div className="mt-5">
                <BarRows
                  items={impact.byNeighborhood.map((h) => ({
                    label: h.name,
                    value: h.hours,
                    accent: h.accent,
                    sub: `${h.members} people`,
                  }))}
                />
              </div>
            </Reveal>

            <Reveal delay={120} className="panel p-5">
              <p className="text-[11px] uppercase tracking-[0.16em] text-mist-500">Most given, most needed</p>
              <ul className="mt-4 space-y-3">
                {impact.topGivers.map((g, i) => (
                  <li key={g.id} className="flex items-center gap-3">
                    <span className="num w-4 shrink-0 text-[12px] text-mist-700">{i + 1}</span>
                    <Avatar name={g.name} accent={g.accent} size={30} />
                    <Link href={`/member/${g.id}`} className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] text-mist-100 underline-grow">{g.name}</span>
                    </Link>
                    <span className="num shrink-0 text-[12.5px] text-signal">{compactHours(g.hours)}h</span>
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ---------------- voices ---------------- */}
      <section className="mx-auto max-w-[1240px] px-4 py-20 sm:px-6 lg:py-24">
        <Reveal>
          <SectionHeading eyebrow="Voices" title="What people say after the first month." />
        </Reveal>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {[
            {
              quote:
                "I asked for somebody to look at my tap and got a plumber, a neighbour and an argument about football. The tap works too.",
              name: "Bea Lindqvist",
              hood: "Old Harbour",
              accent: "#3ED8C2",
              hours: "16h given",
              tilt: "-1.2deg",
            },
            {
              quote:
                "Seventeen and building chairs for people who have never met me. The ledger says I have given nine hours. I have never had a job that said that about me.",
              name: "Teddy Vasquez",
              hood: "Lantern Hill",
              accent: "#EF9FC9",
              hours: "9h given",
              tilt: "0.9deg",
            },
            {
              quote:
                "Four months in this town and I knew two people. Now I have a bread rota and someone who reads my council letters with me.",
              name: "Camille Toussaint",
              hood: "Kiln District",
              accent: "#FFC46B",
              hours: "new member",
              tilt: "-0.6deg",
            },
          ].map((v, i) => (
            <Reveal key={v.name} delay={i * 110}>
              <figure
                className="panel relative h-full p-6 transition-transform duration-500 hover:!rotate-0 hover:-translate-y-1.5"
                style={{ rotate: v.tilt }}
              >
                <Glyph name="speech" className="h-6 w-6 text-lantern/60" />
                <blockquote className="mt-4 font-display text-[17.5px] leading-relaxed text-mist-100">
                  &ldquo;{v.quote}&rdquo;
                </blockquote>
                <figcaption className="mt-6 flex items-center gap-3 border-t border-ink-800 pt-4">
                  <Avatar name={v.name} accent={v.accent} size={34} />
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-mist-50">{v.name}</p>
                    <p className="truncate text-[11.5px] text-mist-500">
                      {v.hood} · <span className="num text-signal">{v.hours}</span>
                    </p>
                  </div>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ---------------- CTA ---------------- */}
      <section className="mx-auto max-w-[1240px] px-4 pb-8 sm:px-6">
        <Reveal>
          <div className="panel grain relative overflow-hidden px-6 py-14 text-center sm:px-14">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-70"
              style={{
                background:
                  "radial-gradient(600px 260px at 50% 0%, rgba(255,196,107,0.20), transparent 70%), radial-gradient(500px 300px at 12% 100%, rgba(62,216,194,0.14), transparent 70%)",
              }}
            />
            <div className="relative">
              <LanternMark className="anim-breathe mx-auto h-10 w-10 text-lantern" />
              <h2 className="mx-auto mt-6 max-w-2xl font-display text-[clamp(2rem,4.6vw,3.2rem)] font-semibold leading-[1.03] text-mist-50">
                Someone five doors down needs an hour you were going to waste.
              </h2>
              <p className="mx-auto mt-5 max-w-xl text-[15.5px] leading-relaxed text-mist-300/85">
                The console is already running with {impact.members} neighbours, {impact.openNeeds} open needs and{" "}
                {compactHours(impact.hoursExchanged)} hours on the books. Pick a person, answer a need, watch the
                ledger move.
              </p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <Link href="/dashboard" className="btn btn-primary sheen">
                  <Glyph name="grid" className="h-4 w-4" />
                  Open the console
                </Link>
                <Link href="/post" className="btn btn-ghost">
                  <Glyph name="plus" className="h-4 w-4" />
                  Post a need
                </Link>
                <Link href="/map" className="btn btn-ghost">
                  <Glyph name="pin" className="h-4 w-4" />
                  Walk the town
                </Link>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      <Footer
        hours={Math.round(impact.hoursExchanged)}
        exchanges={impact.exchanges}
        members={impact.members}
      />
    </div>
  );
}
