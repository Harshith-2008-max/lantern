import Link from "next/link";
import type { ReactNode } from "react";
import { CountUp } from "@/components/Motion";
import { Sparkline } from "@/components/Charts";
import { Glyph } from "@/components/Icons";
import { compactHours, initials, relTime, urgencyLabel } from "@/lib/format";

export function Avatar({
  name,
  accent,
  size = 36,
  className = "",
}: {
  name: string;
  accent: string;
  size?: number;
  className?: string;
}) {
  return (
    <span
      className={`grid shrink-0 place-items-center rounded-full font-bold text-ink-950 ${className}`}
      style={{
        width: size,
        height: size,
        fontSize: size * 0.36,
        background: `linear-gradient(140deg, ${accent}, color-mix(in oklab, ${accent} 45%, #0b1119))`,
        boxShadow: `0 0 0 1px color-mix(in oklab, ${accent} 45%, transparent)`,
      }}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}

export function Pill({
  children,
  tone = "neutral",
  className = "",
}: {
  children: ReactNode;
  tone?: "neutral" | "warm" | "hot" | "cool" | "good";
  className?: string;
}) {
  const tones: Record<string, string> = {
    neutral: "border-ink-600 text-mist-300 bg-white/[0.03]",
    warm: "border-lantern/40 text-lantern bg-lantern/10",
    hot: "border-urgent/45 text-urgent bg-urgent/10",
    cool: "border-signal/40 text-signal bg-signal/10",
    good: "border-moss/40 text-moss bg-moss/10",
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-[3px] text-[10.5px] font-medium uppercase tracking-[0.12em] ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function StatCard({
  label,
  value,
  suffix,
  decimals = 0,
  hint,
  glyph,
  accent = "#ffc46b",
  spark,
  href,
}: {
  label: string;
  value: number;
  suffix?: string;
  decimals?: number;
  hint?: string;
  glyph: string;
  accent?: string;
  spark?: number[];
  href?: string;
}) {
  const body = (
    <div className="group panel relative overflow-hidden p-4 transition-transform duration-300 hover:-translate-y-1">
      <span
        className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full opacity-25 blur-2xl transition-opacity duration-500 group-hover:opacity-50"
        style={{ background: accent }}
      />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10.5px] uppercase tracking-[0.18em] text-mist-500">{label}</p>
          <p className="num mt-1.5 text-[30px] font-semibold leading-none text-mist-50">
            <CountUp value={value} decimals={decimals} suffix={suffix} />
          </p>
          {hint && <p className="mt-2 truncate text-[12px] text-mist-500">{hint}</p>}
        </div>
        <span
          className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border"
          style={{ color: accent, borderColor: `${accent}44`, background: `${accent}12` }}
        >
          <Glyph name={glyph} className="h-4.5 w-4.5" />
        </span>
      </div>
      {spark && spark.length > 1 && (
        <div className="mt-3 opacity-70 transition-opacity duration-300 group-hover:opacity-100">
          <Sparkline values={spark} accent={accent} />
        </div>
      )}
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}

export function SectionHeading({
  eyebrow,
  title,
  lede,
  accent = "#ffc46b",
  right,
}: {
  eyebrow: string;
  title: ReactNode;
  lede?: ReactNode;
  accent?: string;
  right?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
      <div className="max-w-2xl">
        <p className="flex items-center gap-2 text-[11px] uppercase tracking-[0.22em]" style={{ color: accent }}>
          <span className="h-px w-8" style={{ background: accent }} />
          {eyebrow}
        </p>
        <h2 className="mt-3 font-display text-[clamp(1.9rem,4vw,3rem)] font-semibold leading-[1.04] text-mist-50">
          {title}
        </h2>
        {lede && <p className="mt-3.5 text-[15px] leading-relaxed text-mist-500">{lede}</p>}
      </div>
      {right}
    </div>
  );
}

type CardPost = {
  id: number;
  kind: "request" | "offer";
  status: string;
  title: string;
  details: string;
  hours: number;
  urgency: number;
  createdAt: Date | string;
  neededBy: Date | string | null;
  proposalCount?: number;
  member: { id: number; name: string; handle: string; accent: string; neighborhood: string; rating: number; reviews: number };
  skill: { id: number; name: string; category: string; glyph: string };
};

export function PostCard({
  post,
  footer,
  highlighted = false,
}: {
  post: CardPost;
  footer?: ReactNode;
  highlighted?: boolean;
}) {
  const isRequest = post.kind === "request";
  const urg = urgencyLabel(post.urgency);
  return (
    <article
      className={`group panel relative flex h-full flex-col overflow-hidden p-4 transition-all duration-300 hover:-translate-y-1 ${
        highlighted ? "border-lantern/50" : ""
      }`}
    >
      <span
        className="pointer-events-none absolute inset-x-0 top-0 h-px opacity-60 transition-opacity duration-300 group-hover:opacity-100"
        style={{ background: `linear-gradient(90deg, transparent, ${post.member.accent}, transparent)` }}
      />
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <Pill tone={isRequest ? "warm" : "cool"}>{isRequest ? "Needs" : "Gives"}</Pill>
          <span className="flex items-center gap-1.5 text-[11.5px] text-mist-500">
            <Glyph name={post.skill.glyph} className="h-3.5 w-3.5" />
            {post.skill.name}
          </span>
        </div>
        <span className="num text-[15px] font-semibold text-mist-100">
          {compactHours(post.hours)}
          <span className="ml-0.5 text-[11px] text-mist-500">h</span>
        </span>
      </div>

      <h3 className="mt-3 font-display text-[19px] font-semibold leading-snug text-mist-50 transition-colors group-hover:text-lantern">
        <Link href={`/member/${post.member.id}`} className="before:absolute before:inset-0 before:content-['']">
          {post.title}
        </Link>
      </h3>
      <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-mist-500">{post.details}</p>

      <div className="mt-3.5 flex items-center gap-2">
        <Pill tone={urg.tone === "hot" ? "hot" : urg.tone === "warm" ? "warm" : "neutral"}>{urg.label}</Pill>
        {post.status !== "open" && (
          <Pill tone={post.status === "done" ? "good" : "neutral"}>
            {post.status === "done" ? "Completed" : "In progress"}
          </Pill>
        )}
        {!!post.proposalCount && post.status === "open" && (
          <Pill tone="cool">
            <Glyph name="spark" className="h-3 w-3" />
            {post.proposalCount} match{post.proposalCount === 1 ? "" : "es"}
          </Pill>
        )}
      </div>

      <div className="mt-auto flex items-center justify-between gap-3 pt-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <Avatar name={post.member.name} accent={post.member.accent} size={30} />
          <div className="min-w-0">
            <p className="truncate text-[12.5px] font-medium text-mist-100">{post.member.name}</p>
            <p className="truncate text-[11px] text-mist-500">
              {post.member.neighborhood} · {relTime(post.createdAt)}
            </p>
          </div>
        </div>
        {footer}
      </div>
    </article>
  );
}

export function EmptyState({ title, lede, action }: { title: string; lede: string; action?: ReactNode }) {
  return (
    <div className="panel flex flex-col items-center gap-3 px-6 py-14 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-2xl border border-ink-600 text-mist-500">
        <Glyph name="search" className="h-5 w-5" />
      </span>
      <h3 className="font-display text-xl font-semibold text-mist-50">{title}</h3>
      <p className="max-w-sm text-sm text-mist-500">{lede}</p>
      {action}
    </div>
  );
}
