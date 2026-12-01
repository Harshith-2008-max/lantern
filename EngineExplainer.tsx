"use client";

import { useState } from "react";
import type { ScorePart } from "@/db/schema";
import { ScoreBars, ScoreDial } from "@/components/ScoreBars";
import { Avatar, Pill } from "@/components/ui";
import { Glyph } from "@/components/Icons";
import { compactHours } from "@/lib/format";

const BLURBS: Record<string, string> = {
  "Skill fit": "Exact skill beats same-category. If someone lists the skill you need anywhere in their profile, they jump the queue.",
  Proximity: "Walking distance wins. The score decays exponentially with kilometres — a neighbour two doors down beats a hero across town.",
  Trust: "Ratings shrunk toward the town average, so one glowing review cannot buy a top slot. Volume matters.",
  Timing: "Availability windows have to overlap, and a same-day deadline quietly favours people who are free today.",
  Capacity: "Members with hours already banked are nudged forward — the town spreads the load instead of burning out its keenest.",
};

export function EngineExplainer({
  example,
}: {
  example: {
    score: number;
    breakdown: ScorePart[];
    distanceKm: number;
    requester: { name: string; accent: string; neighborhood: string; title: string; hours: number };
    giver: { name: string; accent: string; neighborhood: string; title: string; hours: number; rating: number };
  };
}) {
  const [sel, setSel] = useState(0);
  const part = example.breakdown[sel];
  const totalMax = example.breakdown.reduce((s, p) => s + p.max, 0);

  return (
    <div className="panel overflow-hidden">
      <div className="grid lg:grid-cols-[1.05fr_1fr]">
        {/* left: the live example */}
        <div className="relative border-b border-ink-700 p-6 lg:border-b-0 lg:border-r">
          <p className="text-[11px] uppercase tracking-[0.18em] text-mist-500">Live example from the board</p>
          <div className="mt-5 flex items-start gap-4">
            <div className="min-w-0 flex-1">
              <div className="panel-tight p-3.5">
                <div className="flex items-center gap-2.5">
                  <Avatar name={example.requester.name} accent={example.requester.accent} size={30} />
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-mist-50">{example.requester.name}</p>
                    <p className="truncate text-[11px] text-mist-500">{example.requester.neighborhood}</p>
                  </div>
                </div>
                <p className="mt-2.5 font-display text-[15px] leading-snug text-mist-100">
                  {example.requester.title}
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <Pill tone="warm">Needs</Pill>
                  <span className="num text-[11.5px] text-mist-500">{compactHours(example.requester.hours)}h</span>
                </div>
              </div>

              <div className="my-3 flex items-center gap-2 pl-1 text-mist-700">
                <span className="h-px flex-1 bg-ink-700" />
                <Glyph name="swap" className="h-4 w-4 text-lantern" />
                <span className="num text-[10.5px]">{example.distanceKm} km apart</span>
                <span className="h-px flex-1 bg-ink-700" />
              </div>

              <div className="panel-tight p-3.5">
                <div className="flex items-center gap-2.5">
                  <Avatar name={example.giver.name} accent={example.giver.accent} size={30} />
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-mist-50">{example.giver.name}</p>
                    <p className="truncate text-[11px] text-mist-500">
                      {example.giver.neighborhood} · {example.giver.rating.toFixed(1)}★
                    </p>
                  </div>
                </div>
                <p className="mt-2.5 font-display text-[15px] leading-snug text-mist-100">{example.giver.title}</p>
                <div className="mt-2 flex items-center gap-2">
                  <Pill tone="cool">Gives</Pill>
                  <span className="num text-[11.5px] text-mist-500">{compactHours(example.giver.hours)}h</span>
                </div>
              </div>
            </div>

            <div className="flex shrink-0 flex-col items-center gap-2">
              <ScoreDial score={example.score} size={70} />
              <span className="text-[10px] uppercase tracking-[0.14em] text-mist-500">match</span>
            </div>
          </div>

          <div className="mt-6">
            <ScoreBars breakdown={example.breakdown} dense />
          </div>
        </div>

        {/* right: factor selector */}
        <div className="p-6">
          <p className="text-[11px] uppercase tracking-[0.18em] text-mist-500">Five signals, no black box</p>
          <div className="mt-4 space-y-1.5">
            {example.breakdown.map((p, i) => {
              const on = i === sel;
              return (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setSel(i)}
                  className={`group flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-all duration-200 ${
                    on ? "border-lantern/50 bg-lantern/[0.07]" : "border-ink-700 hover:border-ink-600 hover:bg-ink-800/60"
                  }`}
                >
                  <span className={`num w-9 shrink-0 text-[13px] ${on ? "text-lantern" : "text-mist-500"}`}>
                    {p.points}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={`block text-[13.5px] font-semibold ${on ? "text-mist-50" : "text-mist-300"}`}>
                      {p.label}
                    </span>
                    <span className="mt-1 block h-1 overflow-hidden rounded-full bg-ink-800">
                      <span
                        className="block h-full rounded-full bg-lantern transition-[width] duration-700"
                        style={{ width: `${(p.points / p.max) * 100}%`, opacity: on ? 1 : 0.4 }}
                      />
                    </span>
                  </span>
                  <span className="num shrink-0 text-[10.5px] text-mist-700">
                    {Math.round((p.max / totalMax) * 100)}% weight
                  </span>
                </button>
              );
            })}
          </div>

          {part && (
            <div key={part.label} className="anim-rise mt-5 rounded-2xl border border-ink-700 bg-ink-900/70 p-4">
              <p className="font-display text-[17px] font-semibold text-mist-50">{part.label}</p>
              <p className="mt-2 text-[13.5px] leading-relaxed text-mist-300/90">{BLURBS[part.label]}</p>
              <p className="num mt-3 border-t border-ink-700 pt-3 text-[12px] text-mist-500">
                <span className="text-lantern">{part.points}</span> / {part.max} points — {part.detail}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
