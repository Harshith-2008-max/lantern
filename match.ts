import type { ScorePart } from "@/db/schema";

export type MatchSide = {
  memberId: number;
  memberName: string;
  neighborhoodId: number;
  x: number;
  y: number;
  rating: number;
  reviews: number;
  availability: string;
  skillId: number;
  skillCategoryId: string;
  skillIds: number[];
  hours: number;
  balance: number;
};

export type MatchInput = {
  request: MatchSide;
  offer: MatchSide;
  urgency: number;
  neededInHours: number | null;
};

export type ScoredMatch = {
  score: number;
  breakdown: ScorePart[];
  distanceKm: number;
};

const AVAILABILITY_GROUPS: Record<string, string[]> = {
  "Weekday mornings": ["week"],
  "Weekday evenings": ["week"],
  Weekends: ["weekend"],
  "Any time": ["week", "weekend"],
  Flexible: ["week", "weekend"],
};

function availabilityOverlap(a: string, b: string) {
  const ga = AVAILABILITY_GROUPS[a] ?? ["week"];
  const gb = AVAILABILITY_GROUPS[b] ?? ["week"];
  const shared = ga.filter((x) => gb.includes(x)).length;
  return shared / Math.max(1, Math.min(ga.length, gb.length));
}

/** Map units -> kilometres. The Fernbrook canvas is 1000 x 640 units ≈ 9.4 km wide. */
export function distanceKm(a: { x: number; y: number }, b: { x: number; y: number }) {
  const d = Math.hypot(a.x - b.x, a.y - b.y);
  return Math.round(d * 0.0094 * 10) / 10;
}

export function scorePair(input: MatchInput): ScoredMatch {
  const { request, offer, urgency, neededInHours } = input;
  const parts: ScorePart[] = [];

  // 1. Skill fit — exact skill, or the giver also lists the requested skill.
  const skillMax = 32;
  let skillPts = 0;
  let skillDetail = "No overlap in listed skills";
  if (offer.skillId === request.skillId) {
    skillPts = skillMax;
    skillDetail = "Exact skill match";
  } else if (offer.skillIds.includes(request.skillId)) {
    skillPts = skillMax * 0.85;
    skillDetail = "Offers this skill alongside another";
  } else if (offer.skillCategoryId === request.skillCategoryId) {
    skillPts = skillMax * 0.45;
    skillDetail = `Same category (${offer.skillCategoryId})`;
  }
  parts.push({ label: "Skill fit", points: round1(skillPts), max: skillMax, detail: skillDetail });

  // 2. Proximity — exponential decay, neighbours within ~1 km score highest.
  const proxMax = 24;
  const km = distanceKm(request, offer);
  const proxPts = proxMax * Math.exp(-km / 1.9);
  parts.push({
    label: "Proximity",
    points: round1(proxPts),
    max: proxMax,
    detail: km <= 0.8 ? "Same block, walkable" : `${km} km away`,
  });

  // 3. Trust — rating weighted by review volume (Bayesian-ish shrinkage to 4.0).
  const trustMax = 18;
  const prior = 4.2;
  const weighted =
    (offer.rating * offer.reviews + prior * 3) / (offer.reviews + 3);
  const trustPts = trustMax * clamp((weighted - 3) / 2, 0, 1);
  parts.push({
    label: "Trust",
    points: round1(trustPts),
    max: trustMax,
    detail: `${offer.rating.toFixed(1)}★ across ${offer.reviews} exchange${offer.reviews === 1 ? "" : "s"}`,
  });

  // 4. Timing — availability overlap plus whether they can make the deadline.
  const timingMax = 14;
  const overlap = availabilityOverlap(request.availability, offer.availability);
  let deadlineFactor = 1;
  let deadlineDetail = "No fixed deadline";
  if (neededInHours !== null) {
    deadlineFactor = neededInHours <= 12 ? 0.75 : neededInHours <= 48 ? 0.9 : 1;
    deadlineDetail =
      neededInHours <= 12 ? "Needed today" : neededInHours <= 48 ? "Needed this week" : "Plenty of runway";
  }
  const timingPts = timingMax * overlap * deadlineFactor;
  parts.push({
    label: "Timing",
    points: round1(timingPts),
    max: timingMax,
    detail: `${offer.availability} · ${deadlineDetail}`,
  });

  // 5. Urgency response — high- urgency needs favour givers with spare capacity.
  const urgencyMax = 12;
  const capacity = clamp(offer.balance / 12, 0, 1);
  const urgencyPts =
    urgency >= 3 ? urgencyMax * (0.45 + 0.55 * capacity) : urgencyMax * (0.6 + 0.4 * capacity);
  parts.push({
    label: "Capacity",
    points: round1(urgencyPts),
    max: urgencyMax,
    detail:
      offer.balance >= 0
        ? `${round1(offer.balance)} hours banked, happy to give`
        : `Drawing on ${round1(Math.abs(offer.balance))} hours of community trust`,
  });

  const total = parts.reduce((sum, p) => sum + p.points, 0);
  return { score: Math.round(clamp(total, 0, 100)), breakdown: parts, distanceKm: km };
}

export function scoreLabel(score: number) {
  if (score >= 85) return { text: "Near-perfect", tone: "hot" as const };
  if (score >= 70) return { text: "Strong", tone: "good" as const };
  if (score >= 55) return { text: "Workable", tone: "ok" as const };
  return { text: "Stretch", tone: "low" as const };
}

function clamp(v: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, v));
}

export function round1(v: number) {
  return Math.round(v * 10) / 10;
}
