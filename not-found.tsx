import Link from "next/link";
import { LanternMark, Glyph } from "@/components/Icons";

export default function NotFound() {
  return (
    <div className="grain relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-6 text-center">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(700px 380px at 50% 30%, rgba(255,196,107,0.16), transparent 70%)",
        }}
      />
      <LanternMark className="anim-breathe relative h-12 w-12 text-lantern" />
      <p className="num relative mt-8 text-[11px] uppercase tracking-[0.3em] text-mist-500">Error 404</p>
      <h1 className="relative mt-4 font-display text-[clamp(2.2rem,7vw,4.4rem)] font-semibold leading-[0.98] text-mist-50">
        This street does not
        <br />
        exist in Fernbrook.
      </h1>
      <p className="relative mt-5 max-w-md text-[15px] leading-relaxed text-mist-300">
        The lantern is lit, but the address is wrong. Try the board — everything the town is asking for is on it.
      </p>
      <div className="relative mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link href="/" className="btn btn-primary sheen">
          <Glyph name="home" className="h-4 w-4" />
          Back to the front page
        </Link>
        <Link href="/board" className="btn btn-ghost">
          <Glyph name="grid" className="h-4 w-4" />
          Open board
        </Link>
        <Link href="/map" className="btn btn-ghost">
          <Glyph name="pin" className="h-4 w-4" />
          Town map
        </Link>
      </div>
    </div>
  );
}
