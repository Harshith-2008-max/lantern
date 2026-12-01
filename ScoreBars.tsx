"use client";

import { useEffect, useRef, useState } from "react";
import type { ScorePart } from "@/db/schema";
import { scoreLabel } from "@/lib/match";

export function ScoreDial({ score, size = 62 }: { score: number; size?: number }) {
  const [on, setOn] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const io = new IntersectionObserver(
      (e) => {
        if (e[0]?.isIntersecting) {
          setOn(true);
          io.disconnect();
        }
      },
      { threshold: 0.4 },
    );
    io.observe(node);
    return () => io.disconnect();
  }, []);

  const R = 26;
  const C = 2 * Math.PI * R;
  const tone = scoreLabel(score).tone;
  const color = tone === "hot" ? "#ffc46b" : tone === "good" ? "#3ed8c2" : tone === "ok" ? "#a9e06a" : "#7d92a5";

  return (
    <div ref={ref} className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 64 64" className="-rotate-90" style={{ width: size, height: size }}>
        <circle cx="32" cy="32" r={R} fill="none" stroke="#1a2634" strokeWidth="5" />
        <circle
          cx="32"
          cy="32"
          r={R}
          fill="none"
          stroke={color}
          strokeWidth="5"
          strokeLinecap="round"
          pathLength={C}
          strokeDasharray={C}
          strokeDashoffset={on ? C - (C * score) / 100 : C}
          style={{ transition: "stroke-dashoffset 1100ms cubic-bezier(.2,.8,.3,1)" }}
        />
      </svg>
      <span
        className="num absolute inset-0 grid place-items-center text-[15px] font-semibold"
        style={{ color }}
      >
        {score}
      </span>
    </div>
  );
}

export function ScoreBars({ breakdown, dense = false }: { breakdown: ScorePart[]; dense?: boolean }) {
  const [on, setOn] = useState(false);
  const ref = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const io = new IntersectionObserver(
      (e) => {
        if (e[0]?.isIntersecting) {
          setOn(true);
          io.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    io.observe(node);
    return () => io.disconnect();
  }, []);

  return (
    <ul ref={ref} className={dense ? "space-y-1.5" : "space-y-2.5"}>
      {breakdown.map((p, i) => (
        <li key={p.label} className="group grid grid-cols-[5.2rem_1fr_auto] items-center gap-2.5">
          <span className="truncate text-[11px] uppercase tracking-[0.1em] text-mist-500">{p.label}</span>
          <span className="relative h-1.5 overflow-hidden rounded-full bg-ink-800">
            <span
              className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-lantern/40 to-lantern transition-[width] duration-[900ms] ease-out"
              style={{ width: on ? `${(p.points / p.max) * 100}%` : "0%", transitionDelay: `${i * 90}ms` }}
            />
          </span>
          <span className="num shrink-0 text-[11px] text-mist-300" title={p.detail}>
            {p.points}
            <span className="text-mist-700">/{p.max}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
