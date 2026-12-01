"use client";

import { useEffect, useMemo, useRef, useState } from "react";

function useInView<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const io = new IntersectionObserver(
      (e) => {
        if (e[0]?.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    io.observe(node);
    return () => io.disconnect();
  }, []);
  return { ref, seen };
}

function smoothPath(pts: { x: number; y: number }[]) {
  if (pts.length < 2) return "";
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const p = pts[i];
    const n = pts[i + 1];
    const cx = (p.x + n.x) / 2;
    d += ` C ${cx} ${p.y}, ${cx} ${n.y}, ${n.x} ${n.y}`;
  }
  return d;
}

export function AreaSeries({
  data,
  height = 190,
  accent = "#ffc46b",
}: {
  data: { label: string; hours: number; exchanges: number }[];
  height?: number;
  accent?: string;
}) {
  const W = 620;
  const H = height;
  const pad = { l: 8, r: 8, t: 18, b: 26 };
  const { ref, seen } = useInView<HTMLDivElement>();
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const max = Math.max(1, ...data.map((d) => d.hours)) * 1.15;
  const pts = data.map((d, i) => ({
    x: pad.l + (i * (W - pad.l - pad.r)) / Math.max(1, data.length - 1),
    y: pad.t + (1 - d.hours / max) * (H - pad.t - pad.b),
  }));
  const line = smoothPath(pts);
  const area = `${line} L ${pts[pts.length - 1]?.x ?? 0} ${H - pad.b} L ${pts[0]?.x ?? 0} ${H - pad.b} Z`;
  const gid = useMemo(() => `area-${Math.random().toString(36).slice(2, 8)}`, []);

  return (
    <div ref={ref} className="relative w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        onMouseLeave={() => setHoverIdx(null)}
        onMouseMove={(e) => {
          const rect = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
          const rel = ((e.clientX - rect.left) / rect.width) * W;
          let best = 0;
          pts.forEach((p, i) => {
            if (Math.abs(p.x - rel) < Math.abs(pts[best].x - rel)) best = i;
          });
          setHoverIdx(best);
        }}
      >
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={accent} stopOpacity="0.42" />
            <stop offset="100%" stopColor={accent} stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 0.25, 0.5, 0.75, 1].map((t) => (
          <line
            key={t}
            x1={pad.l}
            x2={W - pad.r}
            y1={pad.t + t * (H - pad.t - pad.b)}
            y2={pad.t + t * (H - pad.t - pad.b)}
            stroke="#1c2937"
            strokeWidth="1"
          />
        ))}
        <path d={area} fill={`url(#${gid})`} opacity={seen ? 1 : 0} style={{ transition: "opacity 900ms ease 250ms" }} />
        <path
          d={line}
          fill="none"
          stroke={accent}
          strokeWidth="2.4"
          strokeLinecap="round"
          pathLength={1}
          strokeDasharray={1}
          strokeDashoffset={seen ? 0 : 1}
          style={{ transition: "stroke-dashoffset 1500ms cubic-bezier(.2,.8,.3,1)" }}
        />
        {pts.map((p, i) => (
          <g key={i}>
            {hoverIdx === i && (
              <line x1={p.x} x2={p.x} y1={pad.t - 6} y2={H - pad.b} stroke={accent} strokeOpacity="0.35" strokeWidth="1" />
            )}
            <circle
              cx={p.x}
              cy={p.y}
              r={hoverIdx === i ? 5.5 : 3}
              fill="#0a0f16"
              stroke={accent}
              strokeWidth="2"
              opacity={seen ? 1 : 0}
              style={{ transition: "opacity 400ms ease 900ms, r 160ms ease" }}
            />
            <text
              x={p.x}
              y={H - 8}
              textAnchor="middle"
              fontSize="10.5"
              fill={hoverIdx === i ? "#e3ecf4" : "#5d7285"}
              style={{ fontFamily: "var(--font-mono)" }}
            >
              {data[i].label}
            </text>
          </g>
        ))}
      </svg>
      {hoverIdx !== null && (
        <div
          className="pointer-events-none absolute -top-1 rounded-lg border border-ink-600 bg-ink-950/95 px-2.5 py-1.5 text-[11px] shadow-xl"
          style={{ left: `${(pts[hoverIdx].x / W) * 100}%`, transform: "translateX(-50%)" }}
        >
          <span className="num text-lantern">{data[hoverIdx].hours}h</span>
          <span className="text-mist-500"> · {data[hoverIdx].exchanges} exchanges</span>
        </div>
      )}
    </div>
  );
}

export function BarRows({
  items,
  unit = "h",
}: {
  items: { label: string; value: number; accent: string; sub?: string }[];
  unit?: string;
}) {
  const { ref, seen } = useInView<HTMLUListElement>();
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul ref={ref} className="space-y-2.5">
      {items.map((it, i) => (
        <li key={it.label} className="group grid grid-cols-[7.5rem_1fr_auto] items-center gap-3">
          <span className="truncate text-[13px] text-mist-300 transition-colors group-hover:text-mist-50">
            {it.label}
          </span>
          <span className="relative h-2.5 overflow-hidden rounded-full bg-ink-800">
            <span
              className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-[1100ms] ease-out"
              style={{
                width: seen ? `${(it.value / max) * 100}%` : "0%",
                transitionDelay: `${i * 70}ms`,
                background: `linear-gradient(90deg, ${it.accent}55, ${it.accent})`,
              }}
            />
          </span>
          <span className="num text-[12px] text-mist-300">
            {it.value}
            {unit}
            {it.sub ? <span className="ml-1 text-mist-700">{it.sub}</span> : null}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function Gauge({
  value,
  total,
  label,
  accent = "#3ed8c2",
}: {
  value: number;
  total: number;
  label: string;
  accent?: string;
}) {
  const { ref, seen } = useInView<HTMLDivElement>();
  const pct = total > 0 ? Math.min(1, value / total) : 0;
  const R = 42;
  const C = Math.PI * R; // half circle
  return (
    <div ref={ref} className="flex flex-col items-center">
      <svg viewBox="0 0 120 68" className="w-full max-w-[168px]">
        <path d={`M 18 60 A ${R} ${R} 0 0 1 102 60`} fill="none" stroke="#1a2634" strokeWidth="9" strokeLinecap="round" />
        <path
          d={`M 18 60 A ${R} ${R} 0 0 1 102 60`}
          fill="none"
          stroke={accent}
          strokeWidth="9"
          strokeLinecap="round"
          pathLength={C}
          strokeDasharray={C}
          strokeDashoffset={seen ? C - C * pct : C}
          style={{ transition: "stroke-dashoffset 1300ms cubic-bezier(.2,.8,.3,1)" }}
        />
        <text
          x="60"
          y="56"
          textAnchor="middle"
          fontSize="21"
          fill="#f2f7fb"
          style={{ fontFamily: "var(--font-mono)", fontWeight: 600 }}
        >
          {Math.round(pct * 100)}%
        </text>
      </svg>
      <span className="mt-1 text-center text-[11px] uppercase tracking-[0.16em] text-mist-500">{label}</span>
    </div>
  );
}

export function Donut({
  slices,
  size = 168,
}: {
  slices: { label: string; value: number; color: string }[];
  size?: number;
}) {
  const { ref, seen } = useInView<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const total = slices.reduce((s, x) => s + x.value, 0) || 1;
  const R = 54;
  const C = 2 * Math.PI * R;
  let acc = 0;

  return (
    <div ref={ref} className="flex items-center gap-5">
      <svg viewBox="0 0 140 140" style={{ width: size, height: size }} className="shrink-0 -rotate-90">
        <circle cx="70" cy="70" r={R} fill="none" stroke="#131c27" strokeWidth="16" />
        {slices.map((s, i) => {
          const frac = s.value / total;
          const dash = frac * C;
          const el = (
            <circle
              key={s.label}
              cx="70"
              cy="70"
              r={R}
              fill="none"
              stroke={s.color}
              strokeWidth={hover === i ? 20 : 16}
              strokeDasharray={`${seen ? dash : 0} ${C}`}
              strokeDashoffset={-acc}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
              style={{ transition: "stroke-dasharray 1100ms cubic-bezier(.2,.8,.3,1), stroke-width 200ms ease" }}
            />
          );
          acc += dash;
          return el;
        })}
      </svg>
      <ul className="min-w-0 flex-1 space-y-1.5">
        {slices.map((s, i) => (
          <li
            key={s.label}
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
            className={`flex cursor-default items-center justify-between gap-3 rounded-lg px-2 py-1 text-[12.5px] transition-colors ${
              hover === i ? "bg-ink-800 text-mist-50" : "text-mist-300"
            }`}
          >
            <span className="flex min-w-0 items-center gap-2">
              <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: s.color }} />
              <span className="truncate">{s.label}</span>
            </span>
            <span className="num shrink-0 text-mist-500">{Math.round((s.value / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Sparkline({ values, accent = "#3ed8c2" }: { values: number[]; accent?: string }) {
  const W = 96;
  const H = 30;
  const max = Math.max(1, ...values);
  const pts = values.map((v, i) => ({
    x: (i * W) / Math.max(1, values.length - 1),
    y: H - (v / max) * (H - 4) - 2,
  }));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-8 w-24" aria-hidden="true">
      <path d={smoothPath(pts)} fill="none" stroke={accent} strokeWidth="1.8" strokeLinecap="round" opacity="0.9" />
      <circle cx={pts[pts.length - 1]?.x} cy={pts[pts.length - 1]?.y} r="2.4" fill={accent} />
    </svg>
  );
}
