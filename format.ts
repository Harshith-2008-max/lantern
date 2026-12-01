export function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts[parts.length - 1]?.[0] ?? "")).toUpperCase();
}

export function avatarGradient(hue: number) {
  return `linear-gradient(140deg, hsl(${hue} 72% 62%), hsl(${(hue + 38) % 360} 68% 42%))`;
}

export function hoursLabel(n: number) {
  const v = Math.round(n * 10) / 10;
  return `${v} ${Math.abs(v) === 1 ? "hour" : "hours"}`;
}

export function compactHours(n: number) {
  const v = Math.round(n * 10) / 10;
  return Number.isInteger(v) ? String(v) : v.toFixed(1);
}

export const URGENCY = [
  { label: "Whenever", tone: "calm" },
  { label: "This week", tone: "warm" },
  { label: "Urgent", tone: "hot" },
] as const;

export function urgencyLabel(u: number) {
  return URGENCY[Math.min(2, Math.max(0, u - 1))] ?? URGENCY[1];
}

export function relTime(date: Date | string | null | undefined) {
  if (!date) return "";
  const d = typeof date === "string" ? new Date(date) : date;
  const diff = Date.now() - d.getTime();
  const future = diff < 0;
  const mins = Math.round(Math.abs(diff) / 60000);
  if (mins < 1) return future ? "in a moment" : "just now";
  if (mins < 60) return future ? `in ${mins} min` : `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return future ? `in ${hours} h` : `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return future ? `in ${days} d` : `${days} d ago`;
  const weeks = Math.round(days / 7);
  if (days < 35) return future ? `in ${weeks} wk` : `${weeks} wk ago`;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

export function dayLabel(date: Date | string) {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
}

export function clockLabel(date: Date | string) {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

export function pluralise(n: number, one: string, many?: string) {
  return n === 1 ? one : (many ?? `${one}s`);
}

export const CATEGORY_COLOR: Record<string, string> = {
  Care: "#FF9EB5",
  Repair: "#FFC46B",
  Teaching: "#8FD3FF",
  Transport: "#3ED8C2",
  Making: "#A9E06A",
  Admin: "#C4A6FF",
};
