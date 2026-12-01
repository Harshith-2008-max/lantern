"use client";

import { useEffect, useRef, useState } from "react";
import { Glyph } from "@/components/Icons";

export type Step = { n: string; title: string; body: string; glyph: string };

export function StickySteps({ steps, accent = "#ffc46b" }: { steps: Step[]; accent?: string }) {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (!visible) return;
        const idx = refs.current.findIndex((n) => n === visible.target);
        if (idx >= 0) setActive(idx);
      },
      { threshold: [0.35, 0.6, 0.85], rootMargin: "-18% 0px -32% 0px" },
    );
    refs.current.forEach((n) => n && io.observe(n));
    return () => io.disconnect();
  }, [steps.length]);

  const progress = steps.length > 1 ? active / (steps.length - 1) : 0;

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-16">
      <div className="hidden lg:block">
        <div className="sticky top-28">
          <svg viewBox="0 0 240 420" className="w-full max-w-[280px]">
            <line x1="46" y1="46" x2="46" y2="374" stroke="#1a2634" strokeWidth="2" />
            <line
              x1="46"
              y1="46"
              x2="46"
              y2={46 + 328 * progress}
              stroke={accent}
              strokeWidth="2.5"
              strokeLinecap="round"
              style={{ transition: "all 700ms cubic-bezier(.2,.8,.3,1)" }}
            />
            {steps.map((s, i) => {
              const y = 46 + (328 * i) / (steps.length - 1);
              const on = i <= active;
              return (
                <g key={s.n} style={{ transition: "opacity 400ms ease" }} opacity={on ? 1 : 0.38}>
                  <circle
                    cx="46"
                    cy={y}
                    r={i === active ? 17 : 12}
                    fill={i === active ? accent : "#0e151e"}
                    stroke={accent}
                    strokeWidth="1.6"
                    style={{ transition: "r 420ms cubic-bezier(.2,.8,.3,1), fill 420ms ease" }}
                  />
                  {i === active && <circle cx="46" cy={y} r="26" fill={accent} opacity="0.12" className="anim-breathe" />}
                  <text
                    x="46"
                    y={y + 4.5}
                    textAnchor="middle"
                    fontSize="12"
                    fill={i === active ? "#0a0f16" : accent}
                    style={{ fontFamily: "var(--font-mono)", fontWeight: 700 }}
                  >
                    {s.n}
                  </text>
                  <text
                    x="80"
                    y={y - 2}
                    fontSize="14.5"
                    fill={i === active ? "#f2f7fb" : "#7d92a5"}
                    style={{ fontFamily: "var(--font-display)", fontWeight: 600, transition: "fill 400ms ease" }}
                  >
                    {s.title.length > 24 ? `${s.title.slice(0, 24)}…` : s.title}
                  </text>
                  <text x="80" y={y + 16} fontSize="11" fill="#56697a" style={{ fontFamily: "var(--font-mono)" }}>
                    step {s.n} of {steps.length}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      <ol className="space-y-5">
        {steps.map((s, i) => (
          <li key={s.n}>
            <div
              ref={(n) => {
                refs.current[i] = n;
              }}
              className={`panel relative overflow-hidden p-6 transition-all duration-500 ${
                active === i ? "border-lantern/45 bg-ink-800/70" : "opacity-70"
              }`}
            >
              <span
                className="pointer-events-none absolute -left-10 -top-10 h-32 w-32 rounded-full blur-3xl transition-opacity duration-500"
                style={{ background: accent, opacity: active === i ? 0.16 : 0 }}
              />
              <div className="flex items-center gap-3">
                <span
                  className="num grid h-9 w-9 shrink-0 place-items-center rounded-xl border text-[13px] font-bold transition-colors lg:hidden"
                  style={{
                    borderColor: active === i ? accent : "#243444",
                    color: active === i ? accent : "#7d92a5",
                  }}
                >
                  {s.n}
                </span>
                <span
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border transition-colors duration-500"
                  style={{
                    borderColor: active === i ? `${accent}66` : "#243444",
                    color: active === i ? accent : "#7d92a5",
                    background: active === i ? `${accent}12` : "transparent",
                  }}
                >
                  <Glyph name={s.glyph} className="h-5 w-5" />
                </span>
                <h3 className="font-display text-[22px] font-semibold leading-tight text-mist-50">{s.title}</h3>
              </div>
              <p className="mt-3.5 text-[15px] leading-relaxed text-mist-300/90">{s.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
