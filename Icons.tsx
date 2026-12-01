import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement>;

const base = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

export function LanternMark({ className = "h-8 w-8", ...rest }: P) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" {...rest}>
      <path d="M16 2.5v3.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path
        d="M9.4 6.2h13.2l1.9 4.1c.4.9.2 2-.6 2.6l-6.6 5.4v6.4h-2.6v-6.4L8.1 12.9c-.8-.6-1-1.7-.6-2.6l1.9-4.1Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx="16" cy="13" r="3.1" fill="currentColor" opacity="0.9" />
      <path d="M11.4 28.6h9.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M25.6 9.6c3 1.7 4.6 4 4.6 6.4M6.4 9.6c-3 1.7-4.6 4-4.6 6.4" stroke="currentColor" strokeWidth="1.2" opacity="0.45" strokeLinecap="round" />
    </svg>
  );
}

const PATHS: Record<string, string[]> = {
  heart: ["M12 20s-7.2-4.4-8.7-9A4.6 4.6 0 0 1 12 7.4 4.6 4.6 0 0 1 20.7 11c-1.5 4.6-8.7 9-8.7 9Z"],
  pot: ["M4.5 10h15v5.5a4 4 0 0 1-4 4h-7a4 4 0 0 1-4-4V10Z", "M3 10h18", "M8.5 6.5c0-1 1-1.4 1-2.5M12 6.5c0-1 1-1.4 1-2.5M15.5 6.5c0-1 1-1.4 1-2.5"],
  kite: ["M12 3l7 7-7 11-7-11 7-7Z", "M5 10h14M12 3v18"],
  bike: ["M6 18a3.4 3.4 0 1 0 0-6.8 3.4 3.4 0 0 0 0 6.8Z", "M18 18a3.4 3.4 0 1 0 0-6.8 3.4 3.4 0 0 0 0 6.8Z", "M6 14.6l4-7.1h4.3l3.7 7.1", "M9.2 8.6h5.6M13 7.5l2 7.1"],
  wrench: ["M15.4 3.6a5 5 0 0 0-6 6.6L3.8 15.8a2.1 2.1 0 0 0 3 3l5.6-5.6a5 5 0 0 0 6.6-6l-3 3-2.6-.6-.6-2.6 3-3Z"],
  chip: ["M7.5 7.5h9v9h-9z", "M10 3.5v4M14 3.5v4M10 16.5v4M14 16.5v4M3.5 10h4M3.5 14h4M16.5 10h4M16.5 14h4"],
  saw: ["M3 15.5l4.5-1 1.6 1.3 1.8-1.9 1.9 1.8 1.6-2 4.6 1.8", "M20.5 9.2L14 3.5l-11 12 3.4 3.2 14.1-9.5Z"],
  speech: ["M4 5.5h16v10H12l-5 4v-4H4v-10Z", "M8 9.5h8M8 12.2h5"],
  book: ["M4 4.8h6a3 3 0 0 1 3 3v11a2.4 2.4 0 0 0-2.4-2.4H4V4.8Z", "M20 4.8h-6a3 3 0 0 0-3 3v11a2.4 2.4 0 0 1 2.4-2.4H20V4.8Z"],
  cursor: ["M6 3.6l12.4 7.6-5.4 1.3 3.2 5.4-2.3 1.3-3.2-5.4-3.3 4L6 3.6Z"],
  basket: ["M3.6 9.4h16.8l-1.6 9.1a2 2 0 0 1-2 1.7H7.2a2 2 0 0 1-2-1.7L3.6 9.4Z", "M8.4 9.4L11 3.8M15.6 9.4L13 3.8"],
  car: ["M4.2 15.6h15.6v-3.1l-1.7-.6-2-3.9H7.9l-2 3.9-1.7.6v3.1Z", "M7 18.4v-2.8M17 18.4v-2.8", "M4.5 12.5h15"],
  needle: ["M20 4L9.4 14.6", "M6.6 17.4l2.8-2.8-2.8-2.8-3.4 6.2 3.4-.6Z", "M17.2 6.8a2.4 2.4 0 1 0 0-.01"],
  bread: ["M4.5 11.2c0-3.4 3.4-5.6 7.5-5.6s7.5 2.2 7.5 5.6c0 1.5-1.3 2-2.2 2v5.2H6.7V13.2c-.9 0-2.2-.5-2.2-2Z", "M10 9.4v9.4M14 9.4v9.4"],
  leaf: ["M20 4c0 9-5 13-11 13H5c0-7 5-11 11-11h4Z", "M5 20c1.6-4.4 4.6-7.6 9-9.6"],
  doc: ["M6 3.6h8l4.4 4.4v12.4H6V3.6Z", "M14 3.6V8h4.4", "M8.8 12.6h6.4M8.8 15.8h6.4M8.8 9.4h2.6"],
  arrow: ["M4.5 12h15", "M13.5 6l6 6-6 6"],
  check: ["M4.8 12.6l4.6 4.6L19.2 7.4"],
  spark: ["M12 3.2l1.9 5.5 5.5 1.9-5.5 1.9L12 18l-1.9-5.5L4.6 10.6l5.5-1.9L12 3.2Z", "M18.6 16.4l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7.7-2Z"],
  clock: ["M12 3.6a8.4 8.4 0 1 0 0 16.8 8.4 8.4 0 0 0 0-16.8Z", "M12 7.4V12l3.2 2"],
  pin: ["M12 21s6.4-6 6.4-10.4A6.4 6.4 0 0 0 5.6 10.6C5.6 15 12 21 12 21Z", "M12 12.9a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 0 0 0 4.8Z"],
  users: ["M8.4 11.4a3.4 3.4 0 1 0 0-6.8 3.4 3.4 0 0 0 0 6.8Z", "M2.6 19.4c0-3.2 2.6-5.2 5.8-5.2s5.8 2 5.8 5.2", "M16.2 5.2a3.2 3.2 0 0 1 0 6.2", "M17.6 14.6c2.4.5 3.9 2.3 3.9 4.8"],
  scale: ["M12 4v16", "M6.4 20h11.2", "M4 8.6h16", "M4 8.6L1.8 14a2.6 2.6 0 0 0 4.4 0L4 8.6Z", "M20 8.6L17.8 14a2.6 2.6 0 0 0 4.4 0L20 8.6Z"],
  plus: ["M12 5v14M5 12h14"],
  search: ["M10.8 17.6a6.8 6.8 0 1 0 0-13.6 6.8 6.8 0 0 0 0 13.6Z", "M15.8 15.8L21 21"],
  chevron: ["M9 5.4l6.6 6.6L9 18.6"],
  swap: ["M4 8.4h13.4L14 5M20 15.6H6.6L10 19"],
  bolt: ["M13.4 2.6L4.8 13.4h6L10.2 21.4l8.8-11h-6.2l.6-7.8Z"],
  shield: ["M12 3l7.4 2.8v5.6c0 4.6-3.1 8-7.4 9.6-4.3-1.6-7.4-5-7.4-9.6V5.8L12 3Z", "M9 12.2l2.2 2.2 4-4.4"],
  grid: ["M4 4.6h6.4v6.4H4zM13.6 4.6H20v6.4h-6.4zM4 14.2h6.4v6.4H4zM13.6 14.2H20v6.4h-6.4z"],
  home: ["M4 10.6L12 4l8 6.6V20h-5.6v-5.6H9.6V20H4v-9.4Z"],
  x: ["M6 6l12 12M18 6L6 18"],
};

export function Glyph({ name, className = "h-5 w-5", ...rest }: P & { name: string }) {
  const paths = PATHS[name] ?? PATHS.spark;
  return (
    <svg {...base} className={className} aria-hidden="true" {...rest}>
      {paths.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

export type GlyphName = keyof typeof PATHS;
