"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LanternMark, Glyph } from "@/components/Icons";
import { compactHours } from "@/lib/format";

export type NavMember = {
  id: number;
  name: string;
  handle: string;
  neighborhood: string;
  accent: string;
  hoursGiven: number;
  hoursReceived: number;
};

const LINKS = [
  { href: "/dashboard", label: "Console", glyph: "grid" },
  { href: "/board", label: "Board", glyph: "home" },
  { href: "/matches", label: "Matches", glyph: "swap" },
  { href: "/captain", label: "Captain", glyph: "shield" },
  { href: "/ledger", label: "Ledger", glyph: "scale" },
  { href: "/map", label: "Map", glyph: "pin" },
];

export function Nav({ people, currentId }: { people: NavMember[]; currentId: number }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [busy, setBusy] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const current = people.find((p) => p.id === currentId) ?? people[0];
  const balance = current ? Math.round((current.hoursGiven - current.hoursReceived) * 10) / 10 : 0;

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  useEffect(() => {
    setMobile(false);
  }, [pathname]);

  async function switchTo(id: number) {
    setBusy(true);
    setOpen(false);
    await fetch("/api/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ memberId: id }),
    });
    setBusy(false);
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-50 border-b border-ink-700/70 bg-ink-950/82 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1240px] items-center gap-4 px-4 sm:px-6">
        <Link href="/" className="group flex items-center gap-2.5">
          <span className="relative text-lantern transition-transform duration-300 group-hover:-rotate-6">
            <LanternMark className="h-7 w-7" />
            <span className="absolute inset-0 -z-10 rounded-full bg-lantern/25 blur-md opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
          </span>
          <span className="font-display text-[19px] font-semibold tracking-tight text-mist-50">
            Lantern
          </span>
          <span className="hidden rounded-md border border-ink-600 px-1.5 py-0.5 text-[9.5px] uppercase tracking-[0.18em] text-mist-500 sm:inline">
            Fernbrook
          </span>
        </Link>

        <nav className="ml-4 hidden items-center gap-0.5 lg:flex">
          {LINKS.map((l) => {
            const active = pathname === l.href || pathname.startsWith(`${l.href}/`);
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`relative flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13.5px] font-medium transition-colors ${
                  active ? "text-ink-950" : "text-mist-300 hover:text-mist-50"
                }`}
              >
                {active && <span className="absolute inset-0 rounded-full bg-lantern" />}
                <Glyph name={l.glyph} className="relative h-4 w-4" />
                <span className="relative">{l.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <Link href="/post" className="btn btn-primary sheen hidden sm:inline-flex">
            <Glyph name="plus" className="h-4 w-4" />
            Post a need
          </Link>

          <div className="relative" ref={boxRef}>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              disabled={busy}
              className="flex items-center gap-2 rounded-full border border-ink-600 bg-ink-850 py-1 pl-1 pr-3 transition-colors hover:border-lantern/60 disabled:opacity-60"
              aria-haspopup="listbox"
              aria-expanded={open}
            >
              <span
                className="grid h-7 w-7 place-items-center rounded-full text-[11px] font-bold text-ink-950"
                style={{ background: current?.accent ?? "#ffc46b" }}
              >
                {current?.name.split(" ").map((n) => n[0]).join("").slice(0, 2)}
              </span>
              <span className="hidden text-left leading-tight sm:block">
                <span className="block text-[12.5px] font-semibold text-mist-50">{current?.name}</span>
                <span className="num block text-[10.5px] text-mist-500">
                  {balance >= 0 ? "+" : ""}
                  {compactHours(balance)}h banked
                </span>
              </span>
              <Glyph name="chevron" className={`h-3.5 w-3.5 text-mist-500 transition-transform ${open ? "rotate-90" : ""}`} />
            </button>

            {open && (
              <div
                role="listbox"
                className="anim-rise absolute right-0 top-[calc(100%+10px)] max-h-[24rem] w-80 overflow-y-auto rounded-2xl border border-ink-600 bg-ink-900/97 p-2 shadow-2xl backdrop-blur-xl"
              >
                <p className="px-2.5 pb-2 pt-1.5 text-[10.5px] uppercase tracking-[0.18em] text-mist-500">
                  Demo identity — switch any time
                </p>
                {people.map((p) => {
                  const bal = Math.round((p.hoursGiven - p.hoursReceived) * 10) / 10;
                  const isActive = p.id === currentId;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => switchTo(p.id)}
                      className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors ${
                        isActive ? "bg-ink-800" : "hover:bg-ink-850"
                      }`}
                    >
                      <span
                        className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-[11px] font-bold text-ink-950"
                        style={{ background: p.accent }}
                      >
                        {p.name.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-medium text-mist-50">{p.name}</span>
                        <span className="block truncate text-[11px] text-mist-500">{p.neighborhood}</span>
                      </span>
                      <span className={`num shrink-0 text-[11px] ${bal >= 0 ? "text-signal" : "text-lantern"}`}>
                        {bal >= 0 ? "+" : ""}
                        {compactHours(bal)}h
                      </span>
                      {isActive && <Glyph name="check" className="h-3.5 w-3.5 shrink-0 text-lantern" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <button
            type="button"
            className="grid h-9 w-9 place-items-center rounded-full border border-ink-600 text-mist-300 transition-colors hover:border-lantern/60 hover:text-lantern lg:hidden"
            onClick={() => setMobile((v) => !v)}
            aria-label="Toggle navigation"
            aria-expanded={mobile}
          >
            <Glyph name={mobile ? "x" : "grid"} className="h-4 w-4" />
          </button>
        </div>
      </div>

      {mobile && (
        <div className="anim-rise border-t border-ink-700 bg-ink-900/97 px-4 py-3 lg:hidden">
          <div className="grid grid-cols-2 gap-2">
            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm ${
                  pathname === l.href ? "border-lantern/60 bg-ink-800 text-lantern" : "border-ink-700 text-mist-300"
                }`}
              >
                <Glyph name={l.glyph} className="h-4 w-4" />
                {l.label}
              </Link>
            ))}
            <Link
              href="/post"
              className="col-span-2 flex items-center justify-center gap-2 rounded-xl bg-lantern px-3 py-2.5 text-sm font-semibold text-ink-950"
            >
              <Glyph name="plus" className="h-4 w-4" />
              Post a need
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
