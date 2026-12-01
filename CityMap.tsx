"use client";

import { useMemo, useState } from "react";

export type MapHood = {
  id: number;
  name: string;
  code: string;
  accent: string;
  cx: number;
  cy: number;
  radius: number;
};

export type MapPerson = {
  id: number;
  name: string;
  handle: string;
  x: number;
  y: number;
  rating: number;
  hoursGiven: number;
  hoursReceived: number;
  availability: string;
  hood: string;
  code: string;
  accent: string;
  skills?: { name: string; glyph: string; category: string }[];
};

export type MapNeed = {
  id: number;
  x: number;
  y: number;
  title: string;
  skill: string;
  hours: number;
  urgency: number;
  accent: string;
  memberName: string;
};

export type MapArc = {
  id: number;
  from: { x: number; y: number };
  to: { x: number; y: number };
  hours: number;
  giver: string;
  receiver: string;
  accent: string;
};

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function CityMap({
  hoods,
  people,
  needs,
  arcs,
  variant = "full",
  selectedId,
  onSelect,
  className = "",
}: {
  hoods: MapHood[];
  people: MapPerson[];
  needs: MapNeed[];
  arcs: MapArc[];
  variant?: "hero" | "full";
  selectedId?: number | null;
  onSelect?: (p: MapPerson | null) => void;
  className?: string;
}) {
  const [hover, setHover] = useState<MapPerson | null>(null);
  const active = hover ?? people.find((p) => p.id === selectedId) ?? null;

  const city = useMemo(() => {
    const r = rng(90210);
    const blocks: { x: number; y: number; w: number; h: number; o: number }[] = [];
    for (let i = 0; i < 260; i += 1) {
      const x = Math.round(r() * 1000);
      const y = Math.round(r() * 640);
      const inWater = y > 556 && x > 300 && x < 720;
      if (inWater) continue;
      blocks.push({ x, y, w: 6 + Math.round(r() * 22), h: 5 + Math.round(r() * 16), o: 0.06 + r() * 0.22 });
    }
    const windows: { x: number; y: number; d: number }[] = [];
    for (let i = 0; i < 78; i += 1) {
      windows.push({ x: Math.round(r() * 1000), y: Math.round(r() * 600), d: r() * 6 });
    }
    return { blocks, windows };
  }, []);

  const W = 1000;
  const H = 640;
  const interactive = variant === "full";

  return (
    <div className={`relative ${className}`}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-full w-full"
        role="img"
        aria-label="Map of Fernbrook showing neighbours, open needs and recent hour exchanges"
        onMouseLeave={() => interactive && setHover(null)}
      >
        <defs>
          <radialGradient id="mapGlow" cx="50%" cy="42%" r="62%">
            <stop offset="0%" stopColor="#16283a" />
            <stop offset="100%" stopColor="#070b11" />
          </radialGradient>
          <linearGradient id="river" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#0e3a4a" />
            <stop offset="50%" stopColor="#155e6b" />
            <stop offset="100%" stopColor="#0e3a4a" />
          </linearGradient>
          {hoods.map((h) => (
            <radialGradient key={h.id} id={`hood-${h.code}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={h.accent} stopOpacity={interactive ? 0.2 : 0.26} />
              <stop offset="70%" stopColor={h.accent} stopOpacity="0.05" />
              <stop offset="100%" stopColor={h.accent} stopOpacity="0" />
            </radialGradient>
          ))}
          <filter id="soft" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="6" />
          </filter>
        </defs>

        <rect width={W} height={H} fill="url(#mapGlow)" />

        {/* district halos */}
        {hoods.map((h) => (
          <g key={h.id}>
            <circle cx={h.cx} cy={h.cy} r={h.radius} fill={`url(#hood-${h.code})`} />
            <circle
              cx={h.cx}
              cy={h.cy}
              r={h.radius}
              fill="none"
              stroke={h.accent}
              strokeOpacity="0.16"
              strokeDasharray="2 9"
            />
          </g>
        ))}

        {/* street grid */}
        <g stroke="#2a3d50" strokeOpacity="0.5" strokeWidth="1">
          {Array.from({ length: 13 }, (_, i) => (
            <line key={`h${i}`} x1="0" x2={W} y1={40 + i * 48} y2={40 + i * 48} />
          ))}
          {Array.from({ length: 17 }, (_, i) => (
            <line key={`v${i}`} y1="0" y2={H} x1={30 + i * 60} x2={30 + i * 60} />
          ))}
        </g>
        <g stroke="#3c566e" strokeOpacity="0.55" strokeWidth="2.4" fill="none">
          <path d="M0 318 H1000" />
          <path d="M486 0 V640" />
          <path d="M0 120 L1000 470" strokeOpacity="0.28" />
        </g>

        {/* river + harbour */}
        <path
          d="M280 640 C 330 560, 430 548, 500 566 C 580 586, 660 560, 720 640 Z"
          fill="url(#river)"
          opacity="0.75"
        />
        <path
          d="M280 640 C 330 560, 430 548, 500 566 C 580 586, 660 560, 720 640"
          fill="none"
          stroke="#4fd0d8"
          strokeOpacity="0.35"
          strokeWidth="1.4"
        />

        {/* buildings */}
        <g>
          {city.blocks.map((b, i) => (
            <rect key={i} x={b.x} y={b.y} width={b.w} height={b.h} fill="#9fc4e0" opacity={b.o * 0.32} rx="1" />
          ))}
        </g>

        {/* lit windows */}
        <g>
          {city.windows.map((w, i) => (
            <rect
              key={i}
              x={w.x}
              y={w.y}
              width="3"
              height="3"
              rx="0.6"
              fill="#ffd79a"
              style={{ animation: `window-flicker ${6 + w.d}s ease-in-out ${w.d}s infinite` }}
            />
          ))}
        </g>

        {/* exchange arcs */}
        <g fill="none">
          {arcs.map((a) => {
            const mx = (a.from.x + a.to.x) / 2;
            const my = (a.from.y + a.to.y) / 2 - Math.abs(a.from.x - a.to.x) * 0.24 - 26;
            return (
              <g key={a.id}>
                <path
                  d={`M${a.from.x} ${a.from.y} Q ${mx} ${my} ${a.to.x} ${a.to.y}`}
                  stroke={a.accent}
                  strokeOpacity="0.22"
                  strokeWidth="1.6"
                />
                <path
                  d={`M${a.from.x} ${a.from.y} Q ${mx} ${my} ${a.to.x} ${a.to.y}`}
                  stroke={a.accent}
                  strokeOpacity="0.9"
                  strokeWidth="1.8"
                  className="anim-flow"
                />
                <circle cx={a.to.x} cy={a.to.y} r="2.6" fill={a.accent} opacity="0.9" />
              </g>
            );
          })}
        </g>

        {/* open needs — pulsing rings */}
        <g>
          {needs.map((n) => (
            <g key={n.id}>
              <circle
                cx={n.x}
                cy={n.y}
                fill="none"
                stroke={n.urgency >= 3 ? "#ff7a6b" : "#ffc46b"}
                strokeWidth="1.4"
                style={{ animation: "pin-pulse 2.8s ease-out infinite" }}
              />
              <circle cx={n.x} cy={n.y} r="3.4" fill={n.urgency >= 3 ? "#ff7a6b" : "#ffc46b"} />
            </g>
          ))}
        </g>

        {/* people */}
        <g>
          {people.map((p) => {
            const isSel = selectedId === p.id;
            const r = 4 + Math.min(6, p.hoursGiven / 3.2);
            return (
              <g
                key={p.id}
                onMouseEnter={() => interactive && setHover(p)}
                onClick={() => interactive && onSelect?.(p)}
                style={{ cursor: interactive ? "pointer" : "default" }}
              >
                {(isSel || hover?.id === p.id) && (
                  <circle cx={p.x} cy={p.y} r={r + 12} fill="none" stroke={p.accent} strokeOpacity="0.5" strokeWidth="1" />
                )}
                <circle cx={p.x} cy={p.y} r={r + 5} fill={p.accent} opacity="0.14" />
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={r}
                  fill={isSel ? p.accent : "#0b1119"}
                  stroke={p.accent}
                  strokeWidth={isSel ? 2 : 1.5}
                  opacity={active && active.id !== p.id ? 0.45 : 1}
                />
                {interactive && (isSel || hover?.id === p.id) && (
                  <text
                    x={p.x}
                    y={p.y - r - 10}
                    textAnchor="middle"
                    fontSize="13"
                    fill="#eaf2f8"
                    style={{ fontFamily: "var(--font-sans)", fontWeight: 600 }}
                  >
                    {p.name}
                  </text>
                )}
              </g>
            );
          })}
        </g>

        {/* district labels */}
        {interactive &&
          hoods.map((h) => (
            <text
              key={h.id}
              x={h.cx}
              y={h.cy - h.radius + 22}
              textAnchor="middle"
              fontSize="12"
              letterSpacing="3.4"
              fill={h.accent}
              opacity="0.72"
              style={{ fontFamily: "var(--font-mono)", textTransform: "uppercase" }}
            >
              {h.code}
            </text>
          ))}

        {/* beacon */}
        <g transform="translate(524 206)">
          <circle r="26" fill="#ffc46b" opacity="0.1" filter="url(#soft)" className="anim-breathe" />
          <circle r="5" fill="#ffd79a" />
        </g>
      </svg>

      {interactive && active && (
        <div
          className="pointer-events-none absolute z-10 w-56 rounded-xl border border-ink-600 bg-ink-950/92 p-3 shadow-2xl backdrop-blur"
          style={{
            left: `min(calc(100% - 15rem), ${Math.max(8, (active.x / W) * 100)}%)`,
            top: `${Math.min(72, (active.y / H) * 100 + 4)}%`,
          }}
        >
          <div className="flex items-center gap-2">
            <span
              className="h-7 w-7 shrink-0 rounded-full"
              style={{ background: `linear-gradient(140deg, ${active.accent}, #0b1119)` }}
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-mist-50">{active.name}</p>
              <p className="truncate text-[11px] text-mist-500">
                {active.hood} · {active.availability}
              </p>
            </div>
          </div>
          <div className="mt-2.5 flex items-center justify-between border-t border-ink-700 pt-2 text-[11px]">
            <span className="text-mist-500">
              Given <b className="num text-signal">{active.hoursGiven}h</b>
            </span>
            <span className="text-mist-500">
              Received <b className="num text-lantern">{active.hoursReceived}h</b>
            </span>
            <span className="num text-mist-300">{active.rating.toFixed(1)}★</span>
          </div>
          {active.skills?.length ? (
            <div className="mt-2 flex flex-wrap gap-1">
              {active.skills.slice(0, 4).map((s) => (
                <span key={s.name} className="rounded-md bg-ink-800 px-1.5 py-0.5 text-[10px] text-mist-300">
                  {s.name}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
