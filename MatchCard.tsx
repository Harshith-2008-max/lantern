"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { MatchDTO } from "@/lib/data";
import { ScoreBars, ScoreDial } from "@/components/ScoreBars";
import { Avatar, Pill } from "@/components/ui";
import { Glyph } from "@/components/Icons";
import { compactHours, relTime, urgencyLabel } from "@/lib/format";
import { scoreLabel } from "@/lib/match";

export function MatchCard({
  match,
  viewerId,
  expanded = false,
}: {
  match: MatchDTO;
  viewerId: number;
  expanded?: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [showBars, setShowBars] = useState(expanded);
  const [flash, setFlash] = useState<string | null>(null);
  const [stars, setStars] = useState(0);
  const [note, setNote] = useState("");

  const iAmGiver = match.offer.member.id === viewerId;
  const iAmRequester = match.request.member.id === viewerId;
  const label = scoreLabel(match.score);
  const iCanThank =
    match.status === "completed" &&
    (iAmGiver || iAmRequester) &&
    !match.thanks.some((t) => t.fromMemberId === viewerId);
  const otherSide = iAmGiver ? match.request.member : match.offer.member;

  async function act(
    action: "accept" | "decline" | "complete" | "endorse",
    extra?: { rating?: number; note?: string },
  ) {
    setBusy(action);
    setFlash(null);
    const res = await fetch(`/api/matches/${match.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, ...extra }),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string; hours?: number };
    setBusy(null);
    if (!res.ok) {
      setFlash(data.error ?? "That did not work");
      return;
    }
    setFlash(
      action === "complete"
        ? `${compactHours(data.hours ?? 0)}h written to the ledger`
        : action === "endorse"
          ? "Thank-you sent — their trust score just moved"
          : action === "accept"
            ? "Accepted — both posts left the board"
            : "Declined — the posts are open again",
    );
    if (action === "endorse") {
      setNote("");
      setStars(0);
    }
    router.refresh();
  }

  const urg = urgencyLabel(match.request.urgency);

  return (
    <article className="panel relative overflow-hidden p-5 transition-colors duration-300 hover:border-ink-600">
      <span
        className="pointer-events-none absolute inset-y-0 left-0 w-[3px]"
        style={{
          background:
            match.status === "completed"
              ? "#a9e06a"
              : match.status === "accepted"
                ? "#3ed8c2"
                : match.status === "declined"
                  ? "#243444"
                  : "#ffc46b",
        }}
      />
      <div className="flex flex-wrap items-start gap-4">
        <ScoreDial score={match.score} size={64} />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Pill tone={label.tone === "hot" ? "warm" : label.tone === "good" ? "cool" : "neutral"}>{label.text}</Pill>
            <Pill tone={match.status === "completed" ? "good" : match.status === "accepted" ? "cool" : "neutral"}>
              {match.status}
            </Pill>
            <Pill tone={urg.tone === "hot" ? "hot" : "neutral"}>{urg.label}</Pill>
            <span className="num ml-auto text-[11.5px] text-mist-500">
              {match.distanceKm} km · proposed {relTime(match.createdAt)}
            </span>
          </div>

          <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
            <Side match={match} side="request" viewerId={viewerId} />
            <div className="hidden justify-center sm:flex">
              <Glyph name="swap" className="h-5 w-5 text-lantern" />
            </div>
            <Side match={match} side="offer" viewerId={viewerId} />
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-ink-800 pt-4">
        <button
          type="button"
          onClick={() => setShowBars((v) => !v)}
          className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[12px] text-mist-500 transition-colors hover:bg-ink-800 hover:text-mist-100"
        >
          <Glyph name="spark" className="h-3.5 w-3.5" />
          {showBars ? "Hide" : "Why"} this score
          <Glyph name="chevron" className={`h-3 w-3 transition-transform ${showBars ? "rotate-90" : ""}`} />
        </button>

        <span className="ml-auto flex flex-wrap items-center gap-2">
          {match.status === "proposed" && (
            <>
              <button
                type="button"
                onClick={() => act("decline")}
                disabled={busy !== null}
                className="btn btn-ghost !px-3.5 !py-1.5 !text-[12.5px] disabled:opacity-50"
              >
                {busy === "decline" ? "…" : "Decline"}
              </button>
              <button
                type="button"
                onClick={() => act("accept")}
                disabled={busy !== null}
                className="btn btn-primary sheen !px-4 !py-1.5 !text-[12.5px] disabled:opacity-50"
              >
                <Glyph name="check" className="h-3.5 w-3.5" />
                {busy === "accept" ? "…" : "Accept match"}
              </button>
            </>
          )}
          {match.status === "accepted" && (
            <span className="flex items-center gap-3">
              <span className="hidden text-right text-[11px] leading-tight text-mist-700 xl:block">
                settles at the midpoint
                <br />
                of both estimates
              </span>
              <button
                type="button"
                onClick={() => act("complete")}
                disabled={busy !== null}
                className="btn !px-4 !py-1.5 !text-[12.5px] disabled:opacity-50"
                style={{ background: "linear-gradient(135deg,#6ff0dc,#3ed8c2)", color: "#05231f" }}
              >
                <Glyph name="scale" className="h-3.5 w-3.5" />
                {busy === "complete" ? "Writing…" : "Mark done & settle hours"}
              </button>
            </span>
          )}
          {match.status === "completed" && (
            <span className="num flex items-center gap-2 rounded-full border border-moss/35 bg-moss/10 px-3 py-1.5 text-[12px] text-moss">
              <Glyph name="check" className="h-3.5 w-3.5" />
              {compactHours(match.request.hours)}h settled {match.completedAt ? relTime(match.completedAt) : ""}
            </span>
          )}
          {match.status === "declined" && (
            <span className="rounded-full border border-ink-600 px-3 py-1.5 text-[12px] text-mist-500">Declined</span>
          )}
        </span>
      </div>

      {showBars && (
        <div className="anim-rise mt-4 grid gap-5 rounded-2xl border border-ink-700 bg-ink-900/60 p-4 md:grid-cols-[1fr_1fr]">
          <ScoreBars breakdown={match.breakdown} dense />
          <ul className="space-y-2 text-[12.5px]">
            {match.breakdown.map((b) => (
              <li key={b.label} className="flex gap-2.5">
                <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-lantern" />
                <span className="text-mist-300/85">
                  <b className="font-semibold text-mist-100">{b.label}:</b> {b.detail}
                </span>
              </li>
            ))}
            {!(iAmGiver || iAmRequester) && (
              <li className="pt-1 text-[11.5px] text-mist-700">
                You are viewing this as a town observer — neither side is you.
              </li>
            )}
            {iAmGiver && <li className="pt-1 text-[11.5px] text-signal">You are the giver in this match.</li>}
            {iAmRequester && <li className="pt-1 text-[11.5px] text-lantern">You asked for this help.</li>}
          </ul>
        </div>
      )}

      {flash && (
        <p className="anim-rise mt-3 flex items-center gap-2 rounded-xl border border-ink-600 bg-ink-800/70 px-3 py-2 text-[12.5px] text-mist-100">
          <Glyph name="bolt" className="h-3.5 w-3.5 text-lantern" />
          {flash}
        </p>
      )}

      {match.status === "completed" && (match.thanks.length > 0 || iCanThank) && (
        <div className="mt-4 border-t border-ink-800 pt-4">
          {match.thanks.length > 0 && (
            <ul className="space-y-2.5">
              {match.thanks.map((t) => (
                <li key={`${t.fromMemberId}-${t.rating}`} className="flex items-start gap-3">
                  <Avatar name={t.fromName} accent={t.accent} size={26} />
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-x-2 text-[12.5px]">
                      <b className="font-semibold text-mist-50">{t.fromName}</b>
                      <Stars value={t.rating} size={11} readOnly />
                      <span className="text-[11px] text-mist-700">{relTime(t.createdAt)}</span>
                    </p>
                    <p className="mt-0.5 font-display text-[14px] italic leading-snug text-mist-300">
                      &ldquo;{t.note}&rdquo;
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {iCanThank && (
            <div className={`rounded-2xl border border-lantern/30 bg-lantern/[0.05] p-4 ${match.thanks.length ? "mt-3.5" : ""}`}>
              <p className="text-[12.5px] text-mist-200">
                Say thanks to <b className="text-lantern">{otherSide.name}</b> — this is the only thing that moves a
                neighbour&apos;s trust score, and trust is one of the five signals the matcher reads.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <Stars value={stars} onChange={setStars} size={22} />
                <span className="num text-[11.5px] text-mist-500">
                  {stars ? `${stars} / 5` : "tap a star"}
                </span>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  maxLength={240}
                  placeholder="Turned up in the rain, stayed for tea…"
                  className="min-w-[14rem] flex-1 rounded-full border border-ink-700 bg-ink-900/70 px-3.5 py-2 text-[13px] text-mist-100 placeholder:text-mist-700 focus:border-lantern/60 focus:outline-none"
                />
                <button
                  type="button"
                  disabled={!stars || busy !== null}
                  onClick={() => act("endorse", { rating: stars, note })}
                  className="btn btn-primary sheen !px-4 !py-2 !text-[12.5px] disabled:opacity-45"
                >
                  <Glyph name="heart" className="h-3.5 w-3.5" />
                  {busy === "endorse" ? "Sending…" : "Send thank-you"}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </article>
  );
}

function Stars({
  value,
  onChange,
  size = 16,
  readOnly = false,
}: {
  value: number;
  onChange?: (v: number) => void;
  size?: number;
  readOnly?: boolean;
}) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  return (
    <span className="flex items-center gap-0.5" onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          disabled={readOnly || !onChange}
          onClick={() => onChange?.(n)}
          onMouseEnter={() => !readOnly && setHover(n)}
          aria-label={`${n} star${n === 1 ? "" : "s"}`}
          className={`transition-transform duration-150 ${readOnly ? "cursor-default" : "cursor-pointer hover:scale-125"}`}
        >
          <svg
            viewBox="0 0 24 24"
            style={{ width: size, height: size }}
            fill={n <= shown ? "#ffc46b" : "none"}
            stroke={n <= shown ? "#ffc46b" : "#3a4c5e"}
            strokeWidth="1.6"
            strokeLinejoin="round"
          >
            <path d="M12 3.4l2.6 5.5 5.9.8-4.3 4.2 1.1 6-5.3-2.9-5.3 2.9 1.1-6L3.5 9.7l5.9-.8L12 3.4Z" />
          </svg>
        </button>
      ))}
    </span>
  );
}

function Side({ match, side, viewerId }: { match: MatchDTO; side: "request" | "offer"; viewerId: number }) {
  const post = side === "request" ? match.request : match.offer;
  const isMine = post.member.id === viewerId;
  return (
    <div className={`panel-tight min-w-0 p-3 ${isMine ? "border-lantern/45" : ""}`}>
      <div className="flex items-center gap-2">
        <Avatar name={post.member.name} accent={post.member.accent} size={26} />
        <div className="min-w-0 flex-1">
          <Link href={`/member/${post.member.id}`} className="block truncate text-[12.5px] font-semibold text-mist-50 hover:text-lantern">
            {post.member.name}
            {isMine && <span className="ml-1.5 text-[10px] uppercase tracking-wider text-lantern">you</span>}
          </Link>
          <p className="truncate text-[11px] text-mist-500">
            {post.member.neighborhood} · {post.member.rating.toFixed(1)}★
          </p>
        </div>
        <Pill tone={side === "request" ? "warm" : "cool"}>{side === "request" ? "needs" : "gives"}</Pill>
      </div>
      <p className="mt-2 line-clamp-2 font-display text-[14.5px] leading-snug text-mist-100">{post.title}</p>
      <p className="num mt-1.5 text-[11px] text-mist-500">
        {post.skill.name} · {compactHours(post.hours)}h
        {post.neededBy ? ` · by ${relTime(post.neededBy)}` : ""}
      </p>
    </div>
  );
}
