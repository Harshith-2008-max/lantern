import Link from "next/link";
import { LanternMark, Glyph } from "@/components/Icons";

export function Footer({ hours, exchanges, members }: { hours: number; exchanges: number; members: number }) {
  return (
    <footer className="relative mt-24 border-t border-ink-700/70 bg-ink-900/60">
      <div className="mx-auto max-w-[1240px] px-4 py-14 sm:px-6">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-2.5 text-lantern">
              <LanternMark className="h-7 w-7" />
              <span className="font-display text-lg font-semibold text-mist-50">Lantern</span>
            </div>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-mist-500">
              A time bank for the six districts of Fernbrook. One hour of anyone&apos;s time is worth one hour of
              everyone&apos;s — and the ledger is open to the whole town.
            </p>
            <div className="mt-5 flex flex-wrap gap-4 text-[11px] uppercase tracking-[0.16em] text-mist-700">
              <span>
                <b className="num text-mist-300">{members}</b> neighbours
              </span>
              <span>
                <b className="num text-mist-300">{hours.toLocaleString("en-GB")}</b> hours moved
              </span>
              <span>
                <b className="num text-mist-300">{exchanges}</b> exchanges
              </span>
            </div>
          </div>

          <FooterCol
            title="Use it"
            links={[
              { href: "/dashboard", label: "Console" },
              { href: "/board", label: "Open board" },
              { href: "/matches", label: "Your matches" },
              { href: "/post", label: "Post a need" },
            ]}
          />
          <FooterCol
            title="Inspect"
            links={[
              { href: "/ledger", label: "Hours ledger" },
              { href: "/captain", label: "Street captain" },
              { href: "/map", label: "Town map" },
              { href: "/member/1", label: "A member profile" },
            ]}
          />
          <div>
            <p className="text-[11px] uppercase tracking-[0.18em] text-mist-700">The rules</p>
            <ul className="mt-3 space-y-2.5 text-sm text-mist-500">
              {[
                "An hour is an hour, whatever the skill.",
                "Every exchange writes two entries.",
                "Balances may go negative — that is trust, not debt.",
                "Nobody is charged, nobody is paid.",
              ].map((r) => (
                <li key={r} className="flex gap-2">
                  <Glyph name="check" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-signal" />
                  <span>{r}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-ink-700/70 pt-6 text-[12px] text-mist-700 sm:flex-row sm:items-center sm:justify-between">
          <p>Built in a weekend for Fernbrook. Data is seeded demo data — every neighbour is invented.</p>
          <p className="num">Ledger integrity: credits = debits, always.</p>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-[0.18em] text-mist-700">{title}</p>
      <ul className="mt-3 space-y-2 text-sm">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="underline-grow text-mist-300 transition-colors hover:text-lantern">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
