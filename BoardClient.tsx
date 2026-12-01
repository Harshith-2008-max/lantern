"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { MatchDTO, PostDTO } from "@/lib/data";
import { Avatar, EmptyState, Pill, PostCard } from "@/components/ui";
import { MatchCard } from "@/components/MatchCard";
import { Glyph } from "@/components/Icons";
import { compactHours, relTime } from "@/lib/format";

type Filter = {
  kind: "all" | "request" | "offer";
  district: string;
  category: string;
  urgentOnly: boolean;
  query: string;
  sort: "recent" | "urgent" | "hours" | "matches";
};

export function BoardClient({
  posts,
  districts,
  categories,
  viewerId,
}: {
  posts: PostDTO[];
  districts: { name: string; accent: string }[];
  categories: string[];
  viewerId: number;
}) {
  const [f, setF] = useState<Filter>({
    kind: "all",
    district: "all",
    category: "all",
    urgentOnly: false,
    query: "",
    sort: "recent",
  });
  const [openPost, setOpenPost] = useState<PostDTO | null>(null);
  const [matches, setMatches] = useState<MatchDTO[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [onlyMine, setOnlyMine] = useState(false);

  const filtered = useMemo(() => {
    const q = f.query.trim().toLowerCase();
    const rows = posts.filter((p) => {
      if (f.kind !== "all" && p.kind !== f.kind) return false;
      if (f.district !== "all" && p.member.neighborhood !== f.district) return false;
      if (f.category !== "all" && p.skill.category !== f.category) return false;
      if (f.urgentOnly && p.urgency < 3) return false;
      if (onlyMine && p.member.id !== viewerId) return false;
      if (q) {
        const hay = `${p.title} ${p.details} ${p.skill.name} ${p.member.name} ${p.member.neighborhood}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    const sorted = [...rows];
    switch (f.sort) {
      case "urgent":
        sorted.sort((a, b) => b.urgency - a.urgency || a.createdAt.getTime() - b.createdAt.getTime());
        break;
      case "hours":
        sorted.sort((a, b) => b.hours - a.hours);
        break;
      case "matches":
        sorted.sort((a, b) => (b.proposalCount ?? 0) - (a.proposalCount ?? 0));
        break;
      default:
        sorted.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    }
    return sorted;
  }, [posts, f, onlyMine, viewerId]);

  async function openDetail(post: PostDTO) {
    setOpenPost(post);
    setMatches(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/matches?postId=${post.id}`);
      const data = (await res.json()) as { matches: MatchDTO[] };
      setMatches(
        data.matches.map((m) => ({ ...m, createdAt: new Date(m.createdAt), completedAt: m.completedAt ? new Date(m.completedAt) : null })),
      );
    } finally {
      setLoading(false);
    }
  }

  const set = <K extends keyof Filter>(key: K, value: Filter[K]) => setF((prev) => ({ ...prev, [key]: value }));
  const counts = {
    all: posts.length,
    request: posts.filter((p) => p.kind === "request").length,
    offer: posts.filter((p) => p.kind === "offer").length,
  };

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-lantern">
            <span className="h-px w-8 bg-lantern" />
            The open board
          </p>
          <h1 className="mt-3 font-display text-[clamp(2rem,4.4vw,3.1rem)] font-semibold leading-[1.03] text-mist-50">
            {counts.request} needs, {counts.offer} offers,
            <br className="hidden sm:block" /> one town.
          </h1>
        </div>
        <Link href="/post" className="btn btn-primary sheen">
          <Glyph name="plus" className="h-4 w-4" />
          Add yours
        </Link>
      </div>

      {/* controls */}
      <div className="panel sticky top-[4.25rem] z-30 mt-8 p-3.5 backdrop-blur-xl">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-full border border-ink-700 p-0.5">
            {(["all", "request", "offer"] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => set("kind", k)}
                className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-medium capitalize transition-all ${
                  f.kind === k ? "bg-lantern text-ink-950" : "text-mist-300 hover:text-mist-50"
                }`}
              >
                {k === "all" ? "Everything" : k === "request" ? "Needs" : "Offers"}
                <span className="num ml-1.5 text-[10.5px] opacity-70">{counts[k]}</span>
              </button>
            ))}
          </div>

          <label className="relative min-w-[13rem] flex-1">
            <Glyph name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mist-700" />
            <input
              value={f.query}
              onChange={(e) => set("query", e.target.value)}
              placeholder="Search taps, tutoring, lifts, people…"
              className="w-full rounded-full border border-ink-700 bg-ink-900/80 py-2 pl-9 pr-3 text-[13px] text-mist-100 placeholder:text-mist-700 transition-colors focus:border-lantern/60 focus:outline-none"
            />
          </label>

          <select
            value={f.sort}
            onChange={(e) => set("sort", e.target.value as Filter["sort"])}
            className="rounded-full border border-ink-700 bg-ink-900/80 px-3 py-2 text-[12.5px] text-mist-300 focus:border-lantern/60 focus:outline-none"
          >
            <option value="recent">Newest first</option>
            <option value="urgent">Most urgent</option>
            <option value="hours">Biggest ask</option>
            <option value="matches">Most matched</option>
          </select>

          <button
            type="button"
            onClick={() => set("urgentOnly", !f.urgentOnly)}
            className={`chip transition-colors ${f.urgentOnly ? "!border-urgent/50 !bg-urgent/12 !text-urgent" : ""}`}
          >
            <Glyph name="bolt" className="h-3 w-3" />
            Urgent only
          </button>
          <button
            type="button"
            onClick={() => setOnlyMine((v) => !v)}
            className={`chip transition-colors ${onlyMine ? "!border-signal/50 !bg-signal/12 !text-signal" : ""}`}
          >
            <Glyph name="users" className="h-3 w-3" />
            Mine
          </button>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-ink-800 pt-2.5">
          <span className="mr-1 text-[10.5px] uppercase tracking-[0.16em] text-mist-700">District</span>
          <Chip active={f.district === "all"} onClick={() => set("district", "all")} label="All" />
          {districts.map((d) => (
            <Chip
              key={d.name}
              active={f.district === d.name}
              onClick={() => set("district", d.name)}
              label={d.name}
              accent={d.accent}
            />
          ))}
          <span className="mx-1 h-4 w-px bg-ink-700" />
          <span className="mr-1 text-[10.5px] uppercase tracking-[0.16em] text-mist-700">Skill</span>
          <Chip active={f.category === "all"} onClick={() => set("category", "all")} label="All" />
          {categories.map((c) => (
            <Chip key={c} active={f.category === c} onClick={() => set("category", c)} label={c} />
          ))}
        </div>
      </div>

      <p className="num mt-4 text-[12px] text-mist-500">
        Showing {filtered.length} of {posts.length} posts
      </p>

      {filtered.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title="Nothing matches those filters"
            lede="Try widening the district or switching from needs to offers — the board is small enough that a neighbour two streets over is usually the answer."
            action={
              <button
                type="button"
                onClick={() =>
                  setF({ kind: "all", district: "all", category: "all", urgentOnly: false, query: "", sort: "recent" })
                }
                className="btn btn-ghost mt-1"
              >
                Reset filters
              </button>
            }
          />
        </div>
      ) : (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((p) => (
            <div key={p.id} className="relative h-full">
              <PostCard post={p} highlighted={p.member.id === viewerId} />
              <button
                type="button"
                onClick={() => openDetail(p)}
                className="absolute bottom-4 right-4 z-10 flex items-center gap-1.5 rounded-full border border-ink-600 bg-ink-900/90 px-3 py-1.5 text-[11.5px] text-mist-300 backdrop-blur transition-all hover:-translate-y-0.5 hover:border-lantern/60 hover:text-lantern"
              >
                {p.kind === "request" && (p.proposalCount ?? 0) > 0 ? (
                  <>
                    <Glyph name="spark" className="h-3 w-3" />
                    {p.proposalCount} matches
                  </>
                ) : (
                  <>
                    Inspect
                    <Glyph name="chevron" className="h-3 w-3" />
                  </>
                )}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* detail drawer */}
      {openPost && (
        <div className="fixed inset-0 z-[60] flex justify-end">
          <button
            type="button"
            aria-label="Close"
            onClick={() => setOpenPost(null)}
            className="absolute inset-0 bg-ink-950/70 backdrop-blur-sm"
          />
          <aside className="anim-rise relative h-full w-full max-w-[560px] overflow-y-auto border-l border-ink-700 bg-ink-900 p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Pill tone={openPost.kind === "request" ? "warm" : "cool"}>
                    {openPost.kind === "request" ? "Needs" : "Gives"}
                  </Pill>
                  <Pill tone="neutral">{openPost.skill.name}</Pill>
                  <Pill tone="neutral">
                    <span className="num">{compactHours(openPost.hours)}h</span>
                  </Pill>
                </div>
                <h2 className="mt-3 font-display text-[24px] font-semibold leading-tight text-mist-50">
                  {openPost.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setOpenPost(null)}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-ink-600 text-mist-500 transition-colors hover:border-urgent/60 hover:text-urgent"
                aria-label="Close panel"
              >
                <Glyph name="x" className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-3 text-[14px] leading-relaxed text-mist-300">{openPost.details}</p>

            <Link
              href={`/member/${openPost.member.id}`}
              className="mt-4 flex items-center gap-3 rounded-2xl border border-ink-700 bg-ink-850 p-3 transition-colors hover:border-lantern/50"
            >
              <Avatar name={openPost.member.name} accent={openPost.member.accent} size={38} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13.5px] font-semibold text-mist-50">{openPost.member.name}</span>
                <span className="block truncate text-[11.5px] text-mist-500">
                  {openPost.member.neighborhood} · {openPost.member.availability} · {openPost.member.rating.toFixed(1)}★
                  ({openPost.member.reviews})
                </span>
              </span>
              <Glyph name="arrow" className="h-4 w-4 text-mist-500" />
            </Link>

            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              {[
                { k: "Posted", v: relTime(openPost.createdAt) },
                { k: "Deadline", v: openPost.neededBy ? relTime(openPost.neededBy) : "None" },
                { k: "Status", v: openPost.status },
              ].map((x) => (
                <div key={x.k} className="rounded-xl border border-ink-700 bg-ink-850 px-2 py-2.5">
                  <p className="text-[10px] uppercase tracking-[0.14em] text-mist-700">{x.k}</p>
                  <p className="num mt-1 truncate text-[12.5px] capitalize text-mist-100">{x.v}</p>
                </div>
              ))}
            </div>

            <h3 className="mt-7 flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-mist-500">
              <Glyph name="spark" className="h-3.5 w-3.5 text-lantern" />
              Matcher output
            </h3>

            {loading && <p className="mt-4 text-[13px] text-mist-500">Scoring the market…</p>}

            {!loading && matches && matches.length === 0 && (
              <p className="mt-4 rounded-2xl border border-ink-700 bg-ink-850 p-4 text-[13px] leading-relaxed text-mist-500">
                No candidate cleared the 54-point floor yet. This usually means nobody within reach has listed this
                skill — post an offer, or ask the district group.
              </p>
            )}

            <div className="mt-4 space-y-3">
              {matches?.map((m) => <MatchCard key={m.id} match={m} viewerId={viewerId} />)}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

function Chip({
  active,
  onClick,
  label,
  accent,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  accent?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="chip !normal-case !tracking-normal"
      style={
        active
          ? { borderColor: accent ?? "#ffc46b", color: accent ?? "#ffc46b", background: `${accent ?? "#ffc46b"}14` }
          : undefined
      }
      aria-pressed={active}
    >
      {accent && <span className="h-1.5 w-1.5 rounded-full" style={{ background: accent }} />}
      {label}
    </button>
  );
}
