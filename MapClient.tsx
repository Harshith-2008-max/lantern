"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { PostDTO } from "@/lib/data";
import { CityMap, type MapArc, type MapHood, type MapNeed, type MapPerson } from "@/components/CityMap";
import { Avatar, Pill, PostCard } from "@/components/ui";
import { Glyph } from "@/components/Icons";
import { compactHours } from "@/lib/format";

export function MapClient({
  hoods,
  people,
  needs,
  arcs,
  openPosts,
  viewerId,
}: {
  hoods: MapHood[];
  people: MapPerson[];
  needs: MapNeed[];
  arcs: MapArc[];
  openPosts: PostDTO[];
  viewerId: number;
}) {
  const [district, setDistrict] = useState<string>("all");
  const [skill, setSkill] = useState<string>("all");
  const [layers, setLayers] = useState({ people: true, needs: true, arcs: true });
  const [selected, setSelected] = useState<MapPerson | null>(null);

  const skillNames = useMemo(() => {
    const set = new Set<string>();
    people.forEach((p) => p.skills?.forEach((s) => set.add(s.name)));
    return [...set].sort();
  }, [people]);

  const visiblePeople = useMemo(
    () =>
      people.filter((p) => {
        if (district !== "all" && p.code !== district) return false;
        if (skill !== "all" && !(p.skills ?? []).some((s) => s.name === skill)) return false;
        return true;
      }),
    [people, district, skill],
  );

  const visibleNeeds = useMemo(
    () =>
      needs.filter((n) => {
        if (district !== "all") {
          const hood = hoods.find((h) => h.code === district);
          if (!hood) return true;
          if (Math.hypot(n.x - hood.cx, (n.y - hood.cy) / 0.72) > hood.radius) return false;
        }
        if (skill !== "all" && n.skill !== skill) return false;
        return true;
      }),
    [needs, district, skill, hoods],
  );

  const districtStats = useMemo(
    () =>
      hoods.map((h) => {
        const locals = people.filter((p) => p.code === h.code);
        return {
          ...h,
          people: locals.length,
          given: Math.round(locals.reduce((s, p) => s + p.hoursGiven, 0) * 10) / 10,
          needs: needs.filter((n) => Math.hypot(n.x - h.cx, (n.y - h.cy) / 0.72) <= h.radius).length,
        };
      }),
    [hoods, people, needs],
  );

  const selectedPosts = selected ? openPosts.filter((p) => p.member.id === selected.id) : [];

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-signal">
            <span className="h-px w-8 bg-signal" />
            Fernbrook, drawn live
          </p>
          <h1 className="mt-3 font-display text-[clamp(2rem,4.4vw,3.1rem)] font-semibold leading-[1.03] text-mist-50">
            Six districts, {people.length} neighbours,
            <br className="hidden sm:block" /> {needs.length} needs still glowing.
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["people", "Neighbours"],
              ["needs", "Open needs"],
              ["arcs", "Recent exchanges"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setLayers((l) => ({ ...l, [key]: !l[key] }))}
              className={`chip transition-colors ${
                layers[key] ? "!border-signal/50 !bg-signal/10 !text-signal" : "!text-mist-700"
              }`}
              aria-pressed={layers[key]}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${layers[key] ? "bg-signal" : "bg-ink-600"}`} />
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-7 grid gap-5 lg:grid-cols-[1fr_20rem]">
        <div className="panel grain relative overflow-hidden p-2">
          <CityMap
            hoods={hoods}
            people={layers.people ? visiblePeople : []}
            needs={layers.needs ? visibleNeeds : []}
            arcs={layers.arcs ? arcs : []}
            selectedId={selected?.id ?? viewerId}
            onSelect={setSelected}
            className="aspect-[1000/640] w-full rounded-[14px]"
          />
          <div className="pointer-events-none absolute left-4 top-4 rounded-xl border border-ink-600/80 bg-ink-950/85 px-3 py-2 text-[11px] backdrop-blur">
            <p className="uppercase tracking-[0.14em] text-mist-500">Legend</p>
            <ul className="mt-1.5 space-y-1 text-mist-300">
              <li className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full border border-lantern bg-ink-950" /> neighbour (size = hours given)
              </li>
              <li className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-urgent" /> urgent need
              </li>
              <li className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-lantern" /> need, not urgent
              </li>
              <li className="flex items-center gap-2">
                <span className="h-0.5 w-4 bg-signal" /> hours travelled, last 14 exchanges
              </li>
            </ul>
          </div>
        </div>

        <aside className="space-y-4">
          <div className="panel p-4">
            <p className="text-[10.5px] uppercase tracking-[0.16em] text-mist-500">Filter the town</p>
            <select
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="mt-2.5 w-full rounded-xl border border-ink-700 bg-ink-900/70 px-3 py-2 text-[13px] text-mist-200 focus:border-signal/60 focus:outline-none"
            >
              <option value="all">All six districts</option>
              {hoods.map((h) => (
                <option key={h.code} value={h.code}>
                  {h.name}
                </option>
              ))}
            </select>
            <select
              value={skill}
              onChange={(e) => setSkill(e.target.value)}
              className="mt-2 w-full rounded-xl border border-ink-700 bg-ink-900/70 px-3 py-2 text-[13px] text-mist-200 focus:border-signal/60 focus:outline-none"
            >
              <option value="all">Any skill</option>
              {skillNames.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <p className="num mt-2.5 text-[11.5px] text-mist-500">
              {visiblePeople.length} neighbours · {visibleNeeds.length} needs in view
            </p>
          </div>

          <div className="panel p-4">
            <p className="text-[10.5px] uppercase tracking-[0.16em] text-mist-500">District league</p>
            <ul className="mt-3 space-y-2.5">
              {districtStats.map((d) => {
                const max = Math.max(1, ...districtStats.map((x) => x.given));
                const on = district === d.code;
                return (
                  <li key={d.code}>
                    <button
                      type="button"
                      onClick={() => setDistrict(on ? "all" : d.code)}
                      className="group w-full text-left"
                    >
                      <span className="flex items-baseline justify-between gap-2 text-[12.5px]">
                        <span className={on ? "font-semibold text-mist-50" : "text-mist-300 group-hover:text-mist-50"}>
                          {d.name}
                        </span>
                        <span className="num text-[11.5px] text-mist-500">{compactHours(d.given)}h</span>
                      </span>
                      <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-ink-800">
                        <span
                          className="block h-full rounded-full transition-all duration-500"
                          style={{ width: `${(d.given / max) * 100}%`, background: d.accent, opacity: on ? 1 : 0.6 }}
                        />
                      </span>
                      <span className="num mt-1 block text-[10px] text-mist-700">
                        {d.people} people · {d.needs} needs nearby
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {selected ? (
            <div className="panel anim-rise p-4">
              <div className="flex items-start gap-3">
                <Avatar name={selected.name} accent={selected.accent} size={40} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-[17px] font-semibold text-mist-50">{selected.name}</p>
                  <p className="truncate text-[11.5px] text-mist-500">
                    {selected.hood} · {selected.availability}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-ink-600 text-mist-500 hover:border-urgent/50 hover:text-urgent"
                  aria-label="Clear selection"
                >
                  <Glyph name="x" className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                {[
                  { k: "given", v: `${compactHours(selected.hoursGiven)}h`, c: "text-signal" },
                  { k: "received", v: `${compactHours(selected.hoursReceived)}h`, c: "text-lantern" },
                  { k: "rating", v: `${selected.rating.toFixed(1)}★`, c: "text-mist-100" },
                ].map((x) => (
                  <div key={x.k} className="rounded-lg border border-ink-700 bg-ink-850 px-1 py-2">
                    <p className={`num text-[13px] font-semibold ${x.c}`}>{x.v}</p>
                    <p className="text-[9.5px] uppercase tracking-[0.12em] text-mist-700">{x.k}</p>
                  </div>
                ))}
              </div>
              {!!selected.skills?.length && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {selected.skills.map((s) => (
                    <span key={s.name} className="rounded-lg bg-ink-800 px-2 py-1 text-[11px] text-mist-300">
                      {s.name}
                    </span>
                  ))}
                </div>
              )}
              <Link href={`/member/${selected.id}`} className="btn btn-ghost mt-3.5 w-full !py-2 !text-[12.5px]">
                Open profile
                <Glyph name="arrow" className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <div className="panel border-dashed p-4 text-center">
              <Glyph name="pin" className="mx-auto h-5 w-5 text-mist-700" />
              <p className="mt-2 text-[12.5px] leading-relaxed text-mist-500">
                Click any pin to see who lives there, what they can give, and what they have banked.
              </p>
            </div>
          )}
        </aside>
      </div>

      {selectedPosts.length > 0 && (
        <section className="mt-8">
          <h2 className="flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-mist-500">
            <Glyph name="home" className="h-3.5 w-3.5" />
            {selected?.name}&apos;s open posts
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {selectedPosts.map((p) => (
              <PostCard key={p.id} post={p} />
            ))}
          </div>
        </section>
      )}

      <section className="mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {openPosts.slice(0, 4).map((p) => (
          <div key={p.id} className="relative">
            <PostCard post={p} />
            <Pill tone={p.kind === "request" ? "warm" : "cool"} className="absolute right-4 top-4">
              {p.kind === "request" ? "need" : "offer"}
            </Pill>
          </div>
        ))}
      </section>
    </div>
  );
}
