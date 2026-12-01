import type { Metadata } from "next";
import Link from "next/link";
import { Avatar, Pill, StatCard } from "@/components/ui";
import { Glyph } from "@/components/Icons";
import { Reveal } from "@/components/Motion";
import { BarRows } from "@/components/Charts";
import { getCaptainReport } from "@/lib/data";
import { compactHours, relTime, urgencyLabel } from "@/lib/format";

export const metadata: Metadata = {
  title: "Street captain",
  description:
    "The coordinator's view: needs nobody can answer, skills the town is short of, and neighbours quietly burning out.",
};

export const dynamic = "force-dynamic";

export default async function CaptainPage() {
  const r = await getCaptainReport();
  const worst = r.unmet[0];

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-urgent">
            <span className="h-px w-8 bg-urgent" />
            Street captain
          </p>
          <h1 className="mt-3 font-display text-[clamp(2rem,4.4vw,3.1rem)] font-semibold leading-[1.03] text-mist-50">
            Where Fernbrook is
            <br className="hidden sm:block" /> about to let somebody down.
          </h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-mist-300">
            The neighbour view answers &ldquo;who can help me&rdquo;. This one answers the harder question: which needs
            will go unmet, which skills the town does not have, and which people are carrying too much of it alone.
          </p>
        </div>
        <Link href="/post" className="btn btn-primary sheen shrink-0">
          <Glyph name="plus" className="h-4 w-4" />
          Post an offer
        </Link>
      </div>

      {/* triage */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Needs nobody can answer"
          value={r.totals.unmet}
          glyph="bolt"
          accent="#ff7a6b"
          hint={r.totals.unmet ? "No candidate cleared 54 points" : "Every need has a candidate"}
          href="#unmet"
        />
        <StatCard
          label="Waiting over two days"
          value={r.totals.aging}
          glyph="clock"
          accent="#ffc46b"
          hint={worst ? `Oldest: ${relTime(worst.post.createdAt)}` : "Nothing ageing"}
          href="#aging"
        />
        <StatCard
          label="Offers going unused"
          value={r.totals.openOffers}
          glyph="home"
          accent="#3ed8c2"
          hint="Capacity the town is not spending"
          href="#gaps"
        />
        <StatCard
          label="In progress"
          value={r.totals.matched}
          glyph="swap"
          accent="#a9e06a"
          hint="Agreed, not yet settled"
          href="/matches"
        />
      </div>

      {/* unmet */}
      <section id="unmet" className="mt-12">
        <Reveal>
          <div className="flex items-baseline gap-3">
            <span className="h-px w-8 shrink-0 bg-urgent" />
            <h2 className="font-display text-[24px] font-semibold text-mist-50">Needs nobody can answer</h2>
            <Pill tone="hot">{r.totals.unmet}</Pill>
          </div>
          <p className="mt-1.5 max-w-2xl pl-11 text-[13px] text-mist-500">
            The matcher scored these against every open offer in town and nothing reached the floor. They need a
            human, not an algorithm.
          </p>
        </Reveal>

        {r.unmet.length ? (
          <ul className="mt-5 space-y-2.5">
            {r.unmet.map(({ post, ageHours }, i) => {
              const urg = urgencyLabel(post.urgency);
              const stale = ageHours > 72;
              return (
                <Reveal as="li" key={post.id} delay={i * 45}>
                  <div
                    className={`panel group flex flex-wrap items-center gap-4 p-4 transition-all duration-300 hover:-translate-y-0.5 ${
                      stale ? "border-urgent/40" : ""
                    }`}
                  >
                    <span
                      className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border"
                      style={{
                        borderColor: `${post.member.accent}44`,
                        color: post.member.accent,
                        background: `${post.member.accent}10`,
                      }}
                    >
                      <Glyph name={post.skill.glyph} className="h-5 w-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-[16.5px] font-semibold text-mist-50">{post.title}</p>
                      <p className="mt-0.5 truncate text-[12px] text-mist-500">
                        {post.member.name} · {post.member.neighborhood} · {post.skill.name} ·{" "}
                        <span className={stale ? "text-urgent" : ""}>open {relTime(post.createdAt)}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Pill tone={urg.tone === "hot" ? "hot" : urg.tone === "warm" ? "warm" : "neutral"}>
                        {urg.label}
                      </Pill>
                      <span className="num rounded-lg border border-ink-700 px-2 py-1 text-[12px] text-mist-300">
                        {compactHours(post.hours)}h
                      </span>
                      {stale && <Pill tone="hot">stale</Pill>}
                      <Link
                        href={`/member/${post.member.id}`}
                        className="btn btn-ghost !px-3 !py-1.5 !text-[12px] opacity-80 transition-opacity group-hover:opacity-100"
                      >
                        Who is it
                      </Link>
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </ul>
        ) : (
          <div className="panel mt-5 flex items-center gap-4 border-moss/35 bg-moss/[0.06] p-6">
            <Glyph name="check" className="h-7 w-7 shrink-0 text-moss" />
            <div>
              <h3 className="font-display text-[19px] font-semibold text-mist-50">Nothing is stranded</h3>
              <p className="mt-1 text-[13.5px] text-mist-300">
                Every open need in Fernbrook has at least one candidate above the floor. This is the good state — keep
                it by recruiting givers before the next storm.
              </p>
            </div>
          </div>
        )}
      </section>

      {/* gaps + coverage */}
      <section id="gaps" className="mt-12 grid gap-5 lg:grid-cols-[1.15fr_1fr]">
        <Reveal className="panel p-5">
          <h2 className="font-display text-[21px] font-semibold text-mist-50">Skills the town is short of</h2>
          <p className="mt-1 text-[12.5px] text-mist-500">
            Open needs against the number of people who list that skill. Recruit for the top of this list first.
          </p>
          <ul className="mt-4 space-y-3">
            {r.gaps.slice(0, 7).map((g) => {
              const pressure = Math.min(100, (g.openNeeds / Math.max(1, g.givers)) * 100);
              return (
                <li key={g.skill} className="group">
                  <div className="flex items-center gap-3">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-ink-700 text-lantern">
                      <Glyph name={g.glyph} className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-[13.5px] text-mist-100">{g.skill}</span>
                        <span className="num shrink-0 text-[11.5px] text-mist-500">
                          {g.openNeeds} need{g.openNeeds === 1 ? "" : "s"} · {g.givers} giver{g.givers === 1 ? "" : "s"}
                        </span>
                      </span>
                      <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-ink-800">
                        <span
                          className="block h-full rounded-full transition-all duration-700"
                          style={{
                            width: `${pressure}%`,
                            background:
                              pressure > 66 ? "#ff7a6b" : pressure > 33 ? "#ffc46b" : "#3ed8c2",
                          }}
                        />
                      </span>
                    </span>
                    {g.openOffers === 0 && <Pill tone="hot">no offers</Pill>}
                  </div>
                </li>
              );
            })}
            {!r.gaps.length && <li className="text-[13px] text-mist-500">No skill shortages right now.</li>}
          </ul>
        </Reveal>

        <Reveal delay={80} className="panel p-5">
          <h2 className="font-display text-[21px] font-semibold text-mist-50">District coverage</h2>
          <p className="mt-1 text-[12.5px] text-mist-500">
            Needs against offers, per district. A district with needs and no offers is a doorstep knock, not a push
            notification.
          </p>
          <div className="mt-4">
            <BarRows
              items={r.coverage.map((c) => ({
                label: c.name,
                value: c.needs,
                accent: c.unmet > 0 ? "#ff7a6b" : c.accent,
                sub: `${c.offers} offers`,
              }))}
            />
          </div>
          <ul className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {r.coverage.map((c) => (
              <li key={c.code} className="rounded-xl border border-ink-700 bg-ink-850/60 p-3">
                <p className="flex items-center gap-1.5 text-[12px] text-mist-100">
                  <span className="h-2 w-2 rounded-full" style={{ background: c.accent }} />
                  {c.name}
                </p>
                <p className="num mt-1.5 text-[11px] text-mist-500">
                  {c.members} people · {c.needs} needs
                </p>
                <p className={`num mt-0.5 text-[11px] ${c.unmet ? "text-urgent" : "text-moss"}`}>
                  {c.unmet ? `${c.unmet} stranded` : "all covered"}
                </p>
              </li>
            ))}
          </ul>
        </Reveal>
      </section>

      {/* people to check on */}
      <section className="mt-12 grid gap-5 lg:grid-cols-2">
        <Reveal className="panel p-5">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl border border-lantern/40 bg-lantern/10 text-lantern">
              <Glyph name="heart" className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2 className="font-display text-[20px] font-semibold text-mist-50">Giving far more than taking</h2>
              <p className="text-[12px] text-mist-500">Burnout risk — spread the load before they stop turning up.</p>
            </div>
          </div>
          <ul className="mt-4 space-y-2.5">
            {r.burnout.map((m) => (
              <li key={m.id}>
                <Link
                  href={`/member/${m.id}`}
                  className="flex items-center gap-3 rounded-xl border border-ink-700 bg-ink-850/60 p-2.5 transition-colors hover:border-lantern/45"
                >
                  <Avatar name={m.name} accent={m.accent} size={32} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] text-mist-50">{m.name}</span>
                    <span className="block truncate text-[11px] text-mist-500">{m.hood}</span>
                  </span>
                  <span className="num shrink-0 text-right text-[11.5px]">
                    <span className="block text-signal">+{compactHours(m.given)}h given</span>
                    <span className="block text-mist-700">{compactHours(m.received)}h taken</span>
                  </span>
                </Link>
              </li>
            ))}
            {!r.burnout.length && <li className="text-[13px] text-mist-500">Nobody is over-giving right now.</li>}
          </ul>
        </Reveal>

        <Reveal delay={80} className="panel p-5">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl border border-urgent/40 bg-urgent/10 text-urgent">
              <Glyph name="shield" className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2 className="font-display text-[20px] font-semibold text-mist-50">Drawing on the town&apos;s trust</h2>
              <p className="text-[12px] text-mist-500">
                Deeply negative balances are allowed by design — but check they are not being asked too often.
              </p>
            </div>
          </div>
          <ul className="mt-4 space-y-2.5">
            {r.stretched.map((m) => (
              <li key={m.id}>
                <Link
                  href={`/member/${m.id}`}
                  className="flex items-center gap-3 rounded-xl border border-ink-700 bg-ink-850/60 p-2.5 transition-colors hover:border-urgent/45"
                >
                  <Avatar name={m.name} accent={m.accent} size={32} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] text-mist-50">{m.name}</span>
                    <span className="block truncate text-[11px] text-mist-500">{m.hood}</span>
                  </span>
                  <span className="num shrink-0 text-right text-[11.5px]">
                    <span className="block text-lantern">{compactHours(m.balance)}h</span>
                    <span className="block text-mist-700">{compactHours(m.received)}h received</span>
                  </span>
                </Link>
              </li>
            ))}
            {!r.stretched.length && <li className="text-[13px] text-mist-500">Everyone is within a few hours of even.</li>}
          </ul>
        </Reveal>
      </section>

      {/* ageing */}
      {r.aging.length > 0 && (
        <section id="aging" className="mt-12">
          <div className="flex items-baseline gap-3">
            <span className="h-px w-8 shrink-0 bg-lantern" />
            <h2 className="font-display text-[24px] font-semibold text-mist-50">Ageing requests</h2>
            <Pill tone="warm">{r.aging.length} over 48h</Pill>
          </div>
          <div className="mt-5 grid gap-3 md:grid-cols-2">
            {r.aging.slice(0, 6).map(({ post, ageHours }) => (
              <div key={post.id} className="panel-tight flex items-center gap-3 p-3.5">
                <span className="num w-14 shrink-0 text-center">
                  <span className={`block text-[17px] font-semibold ${ageHours > 72 ? "text-urgent" : "text-lantern"}`}>
                    {Math.round(ageHours / 24)}
                  </span>
                  <span className="block text-[9.5px] uppercase tracking-[0.12em] text-mist-700">days</span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] text-mist-50">{post.title}</span>
                  <span className="block truncate text-[11px] text-mist-500">
                    {post.member.name} · {post.skill.name} · {compactHours(post.hours)}h
                  </span>
                </span>
                {(post.proposalCount ?? 0) > 0 ? (
                  <Pill tone="cool">{post.proposalCount} candidates</Pill>
                ) : (
                  <Pill tone="hot">no candidates</Pill>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      <Reveal>
        <div className="panel mt-12 flex flex-wrap items-center justify-between gap-4 p-6">
          <div className="max-w-xl">
            <h2 className="font-display text-[21px] font-semibold text-mist-50">
              The captain&apos;s only real lever: recruit one more giver.
            </h2>
            <p className="mt-2 text-[13.5px] leading-relaxed text-mist-300">
              Every stranded need above exists because nobody within reach has that skill listed. One offer from one
              person re-scores the whole market instantly.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {r.gaps.slice(0, 3).map((g) => (
              <Link key={g.skill} href="/post" className="btn btn-ghost !py-2 !text-[12.5px]">
                <Glyph name={g.glyph} className="h-4 w-4" />
                Offer {g.skill.toLowerCase()}
              </Link>
            ))}
          </div>
        </div>
      </Reveal>
    </div>
  );
}
