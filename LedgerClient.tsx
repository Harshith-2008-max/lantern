"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { LedgerRow } from "@/lib/data";
import { Avatar, Pill } from "@/components/ui";
import { Glyph } from "@/components/Icons";
import { compactHours, dayLabel, clockLabel } from "@/lib/format";

export function LedgerClient({
  rows,
  totals,
  viewerId,
}: {
  rows: LedgerRow[];
  totals: { credits: number; debits: number; balanced: boolean };
  viewerId: number;
}) {
  const [q, setQ] = useState("");
  const [dir, setDir] = useState<"all" | "credit" | "debit">("all");
  const [mine, setMine] = useState(false);

  const withBalance = useMemo(() => {
    const chrono = [...rows].reverse();
    let running = 0;
    return chrono
      .map((r) => {
        running += r.direction === "credit" ? r.hours : -r.hours;
        return { ...r, running: Math.round(running * 10) / 10 };
      })
      .reverse();
  }, [rows]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return withBalance.filter((r) => {
      if (dir !== "all" && r.direction !== dir) return false;
      if (mine && r.member.id !== viewerId) return false;
      if (needle && !`${r.note} ${r.member.name} ${r.counterparty ?? ""}`.toLowerCase().includes(needle)) return false;
      return true;
    });
  }, [withBalance, q, dir, mine, viewerId]);

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-moss">
            <span className="h-px w-8 bg-moss" />
            The hours ledger
          </p>
          <h1 className="mt-3 font-display text-[clamp(2rem,4.4vw,3.1rem)] font-semibold leading-[1.03] text-mist-50">
            Every hour, both sides,
            <br className="hidden sm:block" /> nothing deleted.
          </h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-mist-300">
            Append-only and double-entry. A credit to the giver, a debit to the receiver, the same number on both
            lines — so the town&apos;s books net to zero and anyone can check.
          </p>
        </div>
        <div
          className={`flex items-center gap-3 rounded-2xl border px-4 py-3 ${
            totals.balanced ? "border-moss/40 bg-moss/[0.07]" : "border-urgent/50 bg-urgent/10"
          }`}
        >
          <Glyph name={totals.balanced ? "shield" : "bolt"} className={`h-5 w-5 ${totals.balanced ? "text-moss" : "text-urgent"}`} />
          <div>
            <p className="text-[10.5px] uppercase tracking-[0.16em] text-mist-500">Integrity check</p>
            <p className="num mt-0.5 text-[15px] font-semibold text-mist-50">
              {compactHours(totals.credits)}h credit = {compactHours(totals.debits)}h debit
            </p>
          </div>
          <Pill tone={totals.balanced ? "good" : "hot"}>{totals.balanced ? "Balanced" : "Broken"}</Pill>
        </div>
      </div>

      <div className="panel sticky top-[4.25rem] z-30 mt-8 flex flex-wrap items-center gap-2 p-3.5 backdrop-blur-xl">
        <label className="relative min-w-[14rem] flex-1">
          <Glyph name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mist-700" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search entries, notes, people…"
            className="w-full rounded-full border border-ink-700 bg-ink-900/80 py-2 pl-9 pr-3 text-[13px] text-mist-100 placeholder:text-mist-700 focus:border-moss/60 focus:outline-none"
          />
        </label>
        <div className="flex rounded-full border border-ink-700 p-0.5">
          {(["all", "credit", "debit"] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDir(d)}
              className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-medium capitalize transition-all ${
                dir === d ? "bg-moss text-ink-950" : "text-mist-300 hover:text-mist-50"
              }`}
            >
              {d === "all" ? "Both sides" : d === "credit" ? "Credits" : "Debits"}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setMine((v) => !v)}
          className={`chip transition-colors ${mine ? "!border-lantern/50 !bg-lantern/12 !text-lantern" : ""}`}
        >
          <Glyph name="users" className="h-3 w-3" />
          Only mine
        </button>
        <span className="num ml-auto text-[12px] text-mist-500">{filtered.length} entries</span>
      </div>

      <div className="panel mt-5 overflow-hidden">
        <div className="hidden grid-cols-[5.5rem_1.6fr_5.5rem_2.4fr_6rem] gap-3 border-b border-ink-700 px-5 py-2.5 text-[10.5px] uppercase tracking-[0.14em] text-mist-700 md:grid">
          <span>When</span>
          <span>Member</span>
          <span className="text-right">Entry</span>
          <span>Note</span>
          <span className="text-right">Running</span>
        </div>
        <ul className="divide-y divide-ink-800">
          {filtered.map((r) => (
            <li
              key={r.id}
              className="group grid grid-cols-2 gap-x-3 gap-y-1.5 px-5 py-3 transition-colors hover:bg-ink-800/50 md:grid-cols-[5.5rem_1.6fr_5.5rem_2.4fr_6rem] md:items-center"
            >
              <span className="num text-[11.5px] text-mist-700">
                <span className="md:hidden">{dayLabel(r.createdAt)} </span>
                <span className="hidden md:inline">{dayLabel(r.createdAt)}</span>
                <span className="ml-1.5 text-mist-500 md:ml-0 md:block">{clockLabel(r.createdAt)}</span>
              </span>
              <Link href={`/member/${r.member.id}`} className="flex min-w-0 items-center gap-2.5">
                <Avatar name={r.member.name} accent={r.member.accent} size={26} />
                <span className="min-w-0">
                  <span className="block truncate text-[12.5px] font-medium text-mist-100 underline-grow group-hover:text-lantern">
                    {r.member.name}
                    {r.member.id === viewerId && <span className="ml-1 text-[10px] uppercase text-lantern">you</span>}
                  </span>
                  <span className="block truncate text-[10.5px] text-mist-700">{r.member.neighborhood}</span>
                </span>
              </Link>
              <span
                className={`num justify-self-start rounded-md px-1.5 py-0.5 text-[11.5px] font-semibold md:justify-self-end ${
                  r.direction === "credit" ? "bg-signal/12 text-signal" : "bg-lantern/12 text-lantern"
                }`}
              >
                {r.direction === "credit" ? "+" : "−"}
                {compactHours(r.hours)}h
              </span>
              <span className="col-span-2 min-w-0 text-[12.5px] text-mist-300 md:col-span-1">
                <span className="line-clamp-1">{r.note}</span>
                {r.counterparty && (
                  <span className="num block truncate text-[10.5px] text-mist-700">
                    {r.direction === "credit" ? "to" : "from"} {r.counterparty}
                  </span>
                )}
              </span>
              <span
                className={`num col-span-2 justify-self-start text-[12.5px] md:col-span-1 md:justify-self-end ${
                  r.running >= 0 ? "text-signal" : "text-lantern"
                }`}
              >
                {r.running >= 0 ? "+" : ""}
                {compactHours(r.running)}h
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
