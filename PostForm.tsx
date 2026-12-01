"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import type { PostDTO } from "@/lib/data";
import { Avatar, Pill } from "@/components/ui";
import { Glyph } from "@/components/Icons";
import { compactHours } from "@/lib/format";

export type SkillOption = { id: number; name: string; category: string; glyph: string };

export function PostForm({
  skills,
  openPosts,
  viewer,
}: {
  skills: SkillOption[];
  openPosts: PostDTO[];
  viewer: { id: number; name: string; accent: string };
}) {
  const router = useRouter();
  const [kind, setKind] = useState<"request" | "offer">("request");
  const [skillId, setSkillId] = useState<number>(skills[0]?.id ?? 0);
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [hours, setHours] = useState(1.5);
  const [urgency, setUrgency] = useState(2);
  const [deadline, setDeadline] = useState<number | null>(48);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ id: number; proposals: number } | null>(null);

  const categories = useMemo(() => [...new Set(skills.map((s) => s.category))], [skills]);
  const skill = skills.find((s) => s.id === skillId);

  const counterparts = useMemo(() => {
    const want = kind === "request" ? "offer" : "request";
    return openPosts.filter(
      (p) =>
        p.kind === want &&
        p.member.id !== viewer.id &&
        (p.skill.id === skillId || p.skill.category === skill?.category),
    );
  }, [openPosts, kind, skillId, skill?.category, viewer.id]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/api/posts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind,
        skillId,
        title,
        details,
        hours,
        urgency,
        neededInHours: kind === "request" ? deadline : null,
      }),
    });
    const data = (await res.json().catch(() => ({}))) as { id?: number; proposals?: number; error?: string };
    setBusy(false);
    if (!res.ok || !data.id) {
      setError(data.error ?? "Could not save that post.");
      return;
    }
    setDone({ id: data.id, proposals: data.proposals ?? 0 });
    router.refresh();
  }

  if (done) {
    return (
      <div className="panel grain relative overflow-hidden p-8 text-center">
        <span className="anim-breathe mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-lantern/40 bg-lantern/10 text-lantern">
          <Glyph name="check" className="h-7 w-7" />
        </span>
        <h2 className="mt-6 font-display text-[30px] font-semibold leading-tight text-mist-50">
          Posted. The matcher ran immediately.
        </h2>
        <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-mist-300">
          {done.proposals > 0 ? (
            <>
              <b className="num text-lantern">{done.proposals}</b> neighbour{done.proposals === 1 ? "" : "s"} cleared the
              54-point floor for <b className="text-mist-50">{title.trim() || skill?.name}</b>. Every score comes with its
              working shown.
            </>
          ) : (
            <>
              Nobody in town cleared the 54-point floor for this one yet. It stays on the open board and is re-scored
              every time a new offer lands.
            </>
          )}
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link href="/matches" className="btn btn-primary sheen">
            <Glyph name="swap" className="h-4 w-4" />
            See the matches
          </Link>
          <Link href="/board" className="btn btn-ghost">
            Back to the board
          </Link>
          <button
            type="button"
            onClick={() => {
              setDone(null);
              setTitle("");
              setDetails("");
            }}
            className="btn btn-ghost"
          >
            <Glyph name="plus" className="h-4 w-4" />
            Post another
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="grid gap-5 lg:grid-cols-[1.25fr_1fr] lg:items-start">
      <div className="panel p-6">
        <div className="flex rounded-full border border-ink-700 p-0.5">
          {(["request", "offer"] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setKind(k)}
              className={`flex-1 rounded-full px-4 py-2 text-[13px] font-semibold transition-all ${
                kind === k
                  ? k === "request"
                    ? "bg-lantern text-ink-950"
                    : "bg-signal text-ink-950"
                  : "text-mist-300 hover:text-mist-50"
              }`}
            >
              {k === "request" ? "I need a hand" : "I can give a hand"}
            </button>
          ))}
        </div>

        <fieldset className="mt-6">
          <legend className="text-[11px] uppercase tracking-[0.18em] text-mist-500">Skill</legend>
          <div className="mt-3 space-y-3">
            {categories.map((cat) => (
              <div key={cat}>
                <p className="mb-1.5 text-[11px] font-semibold text-mist-700">{cat}</p>
                <div className="flex flex-wrap gap-1.5">
                  {skills
                    .filter((s) => s.category === cat)
                    .map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setSkillId(s.id)}
                        className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[12.5px] transition-all ${
                          skillId === s.id
                            ? "border-lantern/60 bg-lantern/10 text-lantern"
                            : "border-ink-700 text-mist-300 hover:border-ink-600 hover:text-mist-50"
                        }`}
                      >
                        <Glyph name={s.glyph} className="h-3.5 w-3.5" />
                        {s.name}
                      </button>
                    ))}
                </div>
              </div>
            ))}
          </div>
        </fieldset>

        <label className="mt-6 block">
          <span className="text-[11px] uppercase tracking-[0.18em] text-mist-500">Headline</span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            minLength={6}
            maxLength={90}
            placeholder={kind === "request" ? "Kitchen tap will not stop weeping" : "Bench in my yard, wheels true in an hour"}
            className="mt-2 w-full rounded-xl border border-ink-700 bg-ink-900/70 px-3.5 py-3 font-display text-[17px] text-mist-50 placeholder:font-sans placeholder:text-[14px] placeholder:text-mist-700 focus:border-lantern/60 focus:outline-none"
          />
        </label>

        <label className="mt-4 block">
          <span className="text-[11px] uppercase tracking-[0.18em] text-mist-500">
            Anything they should know <span className="normal-case tracking-normal text-mist-700">(optional)</span>
          </span>
          <textarea
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            rows={3}
            maxLength={600}
            placeholder="Access, timing, who else is in the house, how bad it is…"
            className="mt-2 w-full resize-none rounded-xl border border-ink-700 bg-ink-900/70 px-3.5 py-3 text-[14px] leading-relaxed text-mist-100 placeholder:text-mist-700 focus:border-lantern/60 focus:outline-none"
          />
        </label>

        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div>
            <div className="flex items-baseline justify-between">
              <span className="text-[11px] uppercase tracking-[0.18em] text-mist-500">Hours</span>
              <span className="num text-[19px] font-semibold text-lantern">{compactHours(hours)}h</span>
            </div>
            <input
              type="range"
              min={0.5}
              max={8}
              step={0.5}
              value={hours}
              onChange={(e) => setHours(Number(e.target.value))}
              className="mt-3 w-full accent-[#ffc46b]"
            />
            <div className="num mt-1 flex justify-between text-[10px] text-mist-700">
              <span>0.5</span>
              <span>4</span>
              <span>8</span>
            </div>
          </div>

          <div>
            <span className="text-[11px] uppercase tracking-[0.18em] text-mist-500">How soon</span>
            <div className="mt-2.5 flex rounded-xl border border-ink-700 p-0.5">
              {[1, 2, 3].map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => setUrgency(u)}
                  className={`flex-1 rounded-[10px] px-2 py-2 text-[12px] font-medium transition-all ${
                    urgency === u
                      ? u === 3
                        ? "bg-urgent/20 text-urgent"
                        : u === 2
                          ? "bg-lantern/15 text-lantern"
                          : "bg-ink-700 text-mist-100"
                      : "text-mist-500 hover:text-mist-300"
                  }`}
                >
                  {u === 1 ? "Whenever" : u === 2 ? "This week" : "Urgent"}
                </button>
              ))}
            </div>

            {kind === "request" && (
              <select
                value={deadline === null ? "none" : String(deadline)}
                onChange={(e) => setDeadline(e.target.value === "none" ? null : Number(e.target.value))}
                className="mt-2.5 w-full rounded-xl border border-ink-700 bg-ink-900/70 px-3 py-2.5 text-[13px] text-mist-300 focus:border-lantern/60 focus:outline-none"
              >
                <option value="none">No fixed deadline</option>
                <option value="12">Needed today</option>
                <option value="48">Needed within two days</option>
                <option value="168">Needed within a week</option>
              </select>
            )}
          </div>
        </div>

        {error && (
          <p className="mt-5 flex items-center gap-2 rounded-xl border border-urgent/40 bg-urgent/10 px-3.5 py-2.5 text-[13px] text-urgent">
            <Glyph name="x" className="h-4 w-4" />
            {error}
          </p>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-ink-800 pt-5">
          <button type="submit" disabled={busy || title.trim().length < 6} className="btn btn-primary sheen disabled:opacity-45">
            <Glyph name="spark" className="h-4 w-4" />
            {busy ? "Scoring the market…" : kind === "request" ? "Post the need" : "Post the offer"}
          </button>
          <p className="text-[12px] text-mist-500">
            Posting runs the matcher straight away — no queue, no moderation.
          </p>
        </div>
      </div>

      {/* live preview */}
      <aside className="panel sticky top-24 p-5">
        <p className="flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-mist-500">
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-signal opacity-70" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-signal" />
          </span>
          Live market preview
        </p>
        <h3 className="mt-3 font-display text-[21px] font-semibold leading-snug text-mist-50">
          {counterparts.length > 0
            ? `${counterparts.length} ${counterparts.length === 1 ? "person" : "people"} could answer this today`
            : "Nobody is offering this yet"}
        </h3>
        <p className="mt-2 text-[13px] leading-relaxed text-mist-500">
          {skill ? (
            <>
              Showing open {kind === "request" ? "offers" : "needs"} for{" "}
              <b className="text-mist-100">{skill.name}</b> and the rest of {skill.category.toLowerCase()}.
            </>
          ) : (
            "Pick a skill to see the market."
          )}
        </p>

        <ul className="mt-4 space-y-2">
          {counterparts.slice(0, 6).map((p) => (
            <li
              key={p.id}
              className="group flex items-center gap-3 rounded-xl border border-ink-700 bg-ink-850/70 p-2.5 transition-colors hover:border-signal/40"
            >
              <Avatar name={p.member.name} accent={p.member.accent} size={30} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12.5px] font-medium text-mist-50">{p.member.name}</span>
                <span className="block truncate text-[11px] text-mist-500">{p.title}</span>
              </span>
              <span className="num shrink-0 text-[11.5px] text-mist-300">{compactHours(p.hours)}h</span>
            </li>
          ))}
          {counterparts.length === 0 && (
            <li className="rounded-xl border border-dashed border-ink-600 p-4 text-center text-[12.5px] text-mist-500">
              The board is empty for this skill. If you post it, you will be the first — which is how most of these
              things start.
            </li>
          )}
        </ul>

        <div className="mt-5 rounded-2xl border border-ink-700 bg-ink-900/60 p-4">
          <p className="flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-mist-500">
            <Glyph name="scale" className="h-3.5 w-3.5 text-moss" />
            What happens to the hours
          </p>
          <div className="mt-3 space-y-1.5 text-[12.5px]">
            <div className="flex items-center justify-between">
              <span className="text-mist-500">{kind === "request" ? "You spend" : "You earn"}</span>
              <span className={`num ${kind === "request" ? "text-lantern" : "text-signal"}`}>
                {kind === "request" ? "−" : "+"}
                {compactHours(hours)}h
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-mist-500">The other side</span>
              <span className={`num ${kind === "request" ? "text-signal" : "text-lantern"}`}>
                {kind === "request" ? "+" : "−"}
                {compactHours(hours)}h
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-ink-700 pt-1.5">
              <span className="text-mist-500">Net for Fernbrook</span>
              <span className="num text-moss">0h</span>
            </div>
          </div>
        </div>

        <p className="mt-4 flex items-center gap-2 text-[11.5px] text-mist-700">
          <Pill tone="neutral">posting as</Pill>
          <Avatar name={viewer.name} accent={viewer.accent} size={20} />
          {viewer.name}
        </p>
      </aside>
    </form>
  );
}
