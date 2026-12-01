import { and, count, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  endorsements,
  ledger,
  matches,
  memberSkills,
  members,
  neighborhoods,
  posts,
  skills,
} from "@/db/schema";
import { scorePair, type MatchSide } from "@/lib/match";

/* ------------------------------------------------------------------ *
 * Deterministic PRNG so every sandbox seeds the same town of Fernbrook
 * ------------------------------------------------------------------ */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(20260419);
const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rnd() * arr.length)];
const between = (lo: number, hi: number) => lo + rnd() * (hi - lo);
const intBetween = (lo: number, hi: number) => Math.floor(between(lo, hi + 1));

const DISTRICTS = [
  { name: "Old Harbour", code: "OHB", accent: "#3ED8C2", cx: 178, cy: 468, radius: 132 },
  { name: "Kiln District", code: "KLN", accent: "#FFC46B", cx: 398, cy: 524, radius: 122 },
  { name: "Verge Park", code: "VRG", accent: "#A9E06A", cx: 646, cy: 466, radius: 138 },
  { name: "Ironworks", code: "IRN", accent: "#FF8A6B", cx: 838, cy: 392, radius: 124 },
  { name: "Lantern Hill", code: "LTH", accent: "#EF9FC9", cx: 524, cy: 206, radius: 154 },
  { name: "Salt Meadow", code: "SLM", accent: "#7DD3FC", cx: 208, cy: 188, radius: 126 },
] as const;

const SKILLS = [
  { name: "Elder check-in", category: "Care", glyph: "heart" },
  { name: "Meal train", category: "Care", glyph: "pot" },
  { name: "Childcare", category: "Care", glyph: "kite" },
  { name: "Bike repair", category: "Repair", glyph: "bike" },
  { name: "Plumbing", category: "Repair", glyph: "wrench" },
  { name: "Electronics", category: "Repair", glyph: "chip" },
  { name: "Carpentry", category: "Repair", glyph: "saw" },
  { name: "Language tutoring", category: "Teaching", glyph: "speech" },
  { name: "Homework help", category: "Teaching", glyph: "book" },
  { name: "Digital literacy", category: "Teaching", glyph: "cursor" },
  { name: "Grocery run", category: "Transport", glyph: "basket" },
  { name: "Lift & drive", category: "Transport", glyph: "car" },
  { name: "Sewing & mending", category: "Making", glyph: "needle" },
  { name: "Baking", category: "Making", glyph: "bread" },
  { name: "Garden work", category: "Making", glyph: "leaf" },
  { name: "Form filling", category: "Admin", glyph: "doc" },
] as const;

const PEOPLE: { name: string; handle: string; bio: string; district: string; avail: string }[] = [
  { name: "Maren Okonjo", handle: "maren", bio: "Retired harbour pilot. I fix what leaks and I never miss a Sunday roast.", district: "OHB", avail: "Weekday mornings" },
  { name: "Tobias Lund", handle: "tobias", bio: "Bike courier by day, bike mechanic by evening. Two kids, one cargo trike.", district: "KLN", avail: "Weekday evenings" },
  { name: "Aya Farouk", handle: "aya", bio: "Nurse on night shifts. Arabic and English tutoring, mostly weekends.", district: "LTH", avail: "Weekends" },
  { name: "Desmond Pryce", handle: "desmond", bio: "Ex-council electrician. 41 years of fixing other people's wiring.", district: "IRN", avail: "Any time" },
  { name: "Ines Varga", handle: "ines", bio: "Baker. I trade sourdough for help with the Hungarian paperwork.", district: "KLN", avail: "Weekday mornings" },
  { name: "Rowan Adeyemi", handle: "rowan", bio: "Software apprentice. I teach grandparents phones, they teach me patience.", district: "LTH", avail: "Weekday evenings" },
  { name: "Hattie Brannigan", handle: "hattie", bio: "84, sharp as a tack, terrible with stairs. Great with crosswords.", district: "OHB", avail: "Flexible" },
  { name: "Kwame Boateng", handle: "kwame", bio: "Community gardener at Verge Park allotments. Compost evangelist.", district: "VRG", avail: "Weekends" },
  { name: "Sofia Marchetti", handle: "sofia", bio: "Seamstress. Hemming, darning, and turning curtains into coats.", district: "VRG", avail: "Weekday mornings" },
  { name: "Nils Harstad", handle: "nils", bio: "Fishmonger with a van. If it needs moving across town, it moves.", district: "OHB", avail: "Any time" },
  { name: "Priya Raghunathan", handle: "priya", bio: "Tax volunteer, form-filler, small-prints reader. Bring me your envelopes.", district: "SLM", avail: "Weekends" },
  { name: "Cormac Devlin", handle: "cormac", bio: "Joiner. I built the Lantern Hill bench you probably sat on.", district: "LTH", avail: "Weekday evenings" },
  { name: "Yuki Tanabe", handle: "yuki", bio: "Illustrator. Homework help for the little ones, Japanese for the grown-ups.", district: "SLM", avail: "Flexible" },
  { name: "Amara Nwosu", handle: "amara", bio: "Midwife and meal-train organiser. I coordinate the cooking rota.", district: "IRN", avail: "Any time" },
  { name: "Gus Pellegrini", handle: "gus", bio: "Plumber, third generation. I will fix it properly, not quickly.", district: "IRN", avail: "Weekday mornings" },
  { name: "Elke Brandt", handle: "elke", bio: "Librarian. Digital literacy clinics every Thursday, no judgement.", district: "SLM", avail: "Weekday evenings" },
  { name: "Samir Haddad", handle: "samir", bio: "Driving instructor. Free lifts for anyone who has lost their confidence.", district: "VRG", avail: "Flexible" },
  { name: "Nora Fitzsimmons", handle: "nora", bio: "Single mum of three. I need a village and I am happy to be one.", district: "KLN", avail: "Weekends" },
  { name: "Ivo Petranek", handle: "ivo", bio: "Watchmaker. Tiny hands, tiny screws, enormous patience.", district: "LTH", avail: "Weekday mornings" },
  { name: "Delphine Roux", handle: "delphine", bio: "Sous chef. Batch cooking for anyone recovering or newly arrived.", district: "OHB", avail: "Weekday evenings" },
  { name: "Malik Sarr", handle: "malik", bio: "University student. Homework help in maths and French, cheap at zero.", district: "SLM", avail: "Weekends" },
  { name: "Rosa Iglesias", handle: "rosa", bio: "Elder check-in volunteer. I knock on 22 doors a week and stay for tea.", district: "VRG", avail: "Any time" },
  { name: "Fenwick Achebe", handle: "fenwick", bio: "Bicycle framebuilder. Welding, brazing, and unreasonable opinions on gears.", district: "IRN", avail: "Weekday evenings" },
  { name: "Joanna Kiel", handle: "joanna", bio: "Pharmacist. I translate the leaflets so you actually read them.", district: "KLN", avail: "Flexible" },
  { name: "Teddy Vasquez", handle: "teddy", bio: "17, learning carpentry, needs someone to practise on. Bring me your wobbly chairs.", district: "LTH", avail: "Weekends" },
  { name: "Bea Lindqvist", handle: "bea", bio: "Knits socks for the whole harbour. Wants a roof fixed in return.", district: "OHB", avail: "Weekday mornings" },
  { name: "Oscar Njemba", handle: "oscar", bio: "Sound engineer. I will fix your laptop and your speaker, in that order.", district: "SLM", avail: "Any time" },
  { name: "Marguerite Sol", handle: "marguerite", bio: "91. Gardener. My tomatoes win prizes and my knees do not.", district: "VRG", avail: "Weekday mornings" },
  { name: "Halvard Sten", handle: "halvard", bio: "Ferry engineer, now on shore. Electronics bench open Tuesdays.", district: "OHB", avail: "Weekday evenings" },
  { name: "Camille Toussaint", handle: "camille", bio: "New in Fernbrook, four months. Looking for a reason to know people.", district: "KLN", avail: "Flexible" },
];

const REQUEST_TITLES: Record<string, string[]> = {
  "Elder check-in": ["Ten minutes of company, twice a week", "Someone to check Mum's heating", "A knock on the door before the storm"],
  "Meal train": ["Six days of meals after surgery", "Batch cooking for a new baby", "Something warm for the night shift"],
  Childcare: ["School pickup on Thursdays", "Two hours so I can sit an exam", "Babysit while I do the food shop"],
  "Bike repair": ["Cargo trike brakes have gone soft", "Two kids' bikes, both flat", "Chain keeps dropping on the hill"],
  Plumbing: ["Kitchen tap will not stop weeping", "Radiator cold at the top", "Outside drain backing up in rain"],
  Electronics: ["Laptop will not charge, warranty gone", "Hearing aid keeps cutting out", "Router resets itself at 3am"],
  Carpentry: ["Front step is rotten through", "Bookshelf leaning like Pisa", "Window frame needs a new sill"],
  "Language tutoring": ["Hungarian for the council letter", "English before my interview", "Arabic for my son's new friend"],
  "Homework help": ["Fractions, and I have given up", "Year 9 physics, please send help", "Reading practice, 20 minutes a night"],
  "Digital literacy": ["Teach me to video call my grandson", "Banking app keeps locking me out", "Sorting 9,000 photos off my phone"],
  "Grocery run": ["Weekly shop, I cannot carry it home", "Pharmacy collection on Tuesday", "Bread and milk, that's the whole thing"],
  "Lift & drive": ["Hospital appointment at 7:40am", "Lift to the ferry terminal", "Driving lessons after 20 years off"],
  "Sewing & mending": ["School trousers, both knees gone", "Wedding dress needs taking in", "Zip on my work coat, again"],
  Baking: ["Birthday cake for a six year old", "Bread for the community fridge", "Something to bring to the wake"],
  "Garden work": ["Hedge has swallowed the fence", "Raised bed needs building", "Clear the path before winter"],
  "Form filling": ["Housing application, 34 pages", "Disability allowance appeal", "Bus pass renewal, online only"],
};

const OFFER_TITLES: Record<string, string[]> = {
  "Elder check-in": ["I have two spare mornings and a flask of tea", "Happy to sit with anyone housebound", "Weekly check-in visits, I know the routes"],
  "Meal train": ["I cook in bulk, tell me who needs it", "Sunday roasts for whoever is short", "Night-shift meals, packed and labelled"],
  Childcare: ["Registered childminder, school pickup slots", "Free babysitting for exhausted parents", "I will collect and feed and read to them"],
  "Bike repair": ["Bench in my yard, wheels true in an hour", "Fixing cargo bikes and kids' bikes", "Saturday clinic, no bike turned away"],
  Plumbing: ["Forty-one years on the tools, taps and radiators", "Emergency callouts, evenings", "Drains and gutters, I have the rods"],
  Electronics: ["Bench open Tuesdays, soldering iron hot", "Laptops and hearing aids, I fix the small stuff", "Free diagnostics before you buy new"],
  Carpentry: ["Steps, sills, shelves, and wobbly chairs", "Joiner with a van and offcuts to spare", "I will build the raised bed you drew"],
  "Language tutoring": ["Arabic and English, patient and unhurried", "Hungarian for paperwork and small talk", "French conversation over coffee"],
  "Homework help": ["Maths and physics, years 7 to 11", "Twenty minutes of reading practice a night", "I explain fractions with biscuits"],
  "Digital literacy": ["Thursday clinic at the library, bring your device", "Phones, tablets, and the fear of pressing the wrong thing", "Photo sorting marathons, tea included"],
  "Grocery run": ["Van and a spare hour, shops to doorsteps", "Tuesday pharmacy runs, I pass it anyway", "I do the big shop, you send the list"],
  "Lift & drive": ["Car, insurance, and no rush", "Early hospital runs, I am up at five anyway", "Confidence-building lessons for nervous drivers"],
  "Sewing & mending": ["Hemming, darning, and heroic zip repairs", "Curtains into coats, trousers into shorts", "Mending pile on the table every morning"],
  Baking: ["Sourdough twice a week, first come first served", "Cakes for birthdays and wakes alike", "Bread for the community fridge, always"],
  "Garden work": ["Allotment volunteers, tools provided", "Hedges, beds, and autumn leaves", "I will clear the path and compost the rest"],
  "Form filling": ["I read the small print for a living, effectively", "Housing and benefits forms, done properly", "Appeals, renewals, and 34-page monsters"],
};

const DETAILS = [
  "This is not an emergency but it has been sitting for a while and I would like it finished.",
  "I can pay in hours for anything, I have been banking them since spring.",
  "Tea and biscuits provided. Please let me know if you need the step free entrance.",
  "Happy to meet at the community centre if that is easier than my place.",
  "It will take less time than you think, I have already taken everything apart.",
  "Please come with questions, I am a slow explainer but a fast learner.",
  "Neighbour on my landing recommended Lantern, said people here actually turn up.",
  "I would rather give an hour than pay someone, if that makes sense to you too.",
];

/**
 * Idempotent bootstrap. Seeds the town once, then backfills thank-yous so an
 * existing database gains reputation history without being wiped.
 */
export async function ensureSeeded() {
  const [row] = await db.select({ n: count() }).from(members);
  if (!row || row.n === 0) await seedTown();
  await backfillEndorsements();
}

const THANKS = [
  "Turned up in the rain with a toolbox and stayed for tea.",
  "Fixed in twenty minutes what I had been staring at for a month.",
  "Patient, kind, and never made me feel like a nuisance.",
  "Explained everything so I could do it myself next time.",
  "Came early, left the kitchen cleaner than they found it.",
  "Brought their own ladder. Who does that?",
  "Second time they have helped me. There will be a third.",
  "Exactly what this postcode was missing.",
  "My mother liked them more than she likes me.",
  "Said an hour, took ninety minutes, charged an hour.",
] as const;

const THANKS_BACK = [
  "A pleasure. Kettle was on, job was ready.",
  "They had already taken the thing apart. Saved me half an hour.",
  "Glad to help — I will be calling in the favour for the hedge.",
  "Lovely household. I stayed longer than the job needed.",
  "Door open first time I knocked. That is rare.",
] as const;

async function backfillEndorsements() {
  const [row] = await db.select({ n: count() }).from(endorsements);
  if (row && row.n > 0) return;

  const completed = await db.select().from(matches).where(eq(matches.status, "completed"));
  if (!completed.length) return;
  const postRows = await db.select({ id: posts.id, memberId: posts.memberId }).from(posts);
  const postOwner = new Map(postRows.map((p) => [p.id, p.memberId]));

  const rows: (typeof endorsements.$inferInsert)[] = [];
  for (const m of completed) {
    const requester = postOwner.get(m.requestId);
    const giver = postOwner.get(m.offerId);
    if (!requester || !giver || !m.completedAt) continue;
    if (rnd() < 0.28) continue; // not everybody writes back
    rows.push({
      matchId: m.id,
      fromMemberId: requester,
      toMemberId: giver,
      rating: pick([5, 5, 5, 4, 4, 5, 4, 5, 3]),
      note: pick(THANKS),
      createdAt: new Date(m.completedAt.getTime() + 3600_000),
    });
    if (rnd() < 0.34) {
      rows.push({
        matchId: m.id,
        fromMemberId: giver,
        toMemberId: requester,
        rating: pick([5, 5, 4, 5, 4]),
        note: pick(THANKS_BACK),
        createdAt: new Date(m.completedAt.getTime() + 7200_000),
      });
    }
  }
  if (rows.length) await db.insert(endorsements).values(rows).onConflictDoNothing();
  await recomputeRatings();
}

/** Rating = mean of received thank-yous, shrunk toward 4.6 with three priors. */
export async function recomputeRatings() {
  const agg = await db
    .select({
      memberId: endorsements.toMemberId,
      avg: sql<number>`avg(${endorsements.rating})::float`,
      n: count(),
    })
    .from(endorsements)
    .groupBy(endorsements.toMemberId);
  for (const a of agg) {
    const n = Number(a.n);
    const rating = Math.min(5, Math.round(((Number(a.avg) * n + 4.6 * 3) / (n + 3)) * 10) / 10);
    await db.update(members).set({ rating, reviews: n }).where(eq(members.id, a.memberId));
  }
}

async function seedTown() {
  const now = Date.now();
  const hoursAgo = (h: number) => new Date(now - h * 3600_000);

  await db.insert(neighborhoods).values(DISTRICTS.map((d) => ({ ...d })));
  const districtRows = await db.select().from(neighborhoods);
  const districtByCode = new Map(districtRows.map((d) => [d.code, d]));

  await db.insert(skills).values(SKILLS.map((s) => ({ ...s })));
  const skillRows = await db.select().from(skills);
  const skillByName = new Map(skillRows.map((s) => [s.name, s]));

  const memberRowsIn = PEOPLE.map((p, i) => {
    const d = districtByCode.get(p.district)!;
    const angle = between(0, Math.PI * 2);
    const dist = between(0.15, 0.92) * d.radius;
    return {
      name: p.name,
      handle: p.handle,
      bio: p.bio,
      neighborhoodId: d.id,
      x: Math.round(d.cx + Math.cos(angle) * dist),
      y: Math.round(d.cy + Math.sin(angle) * dist * 0.72),
      rating: Math.round(between(4.1, 5) * 10) / 10,
      reviews: 0,
      hoursGiven: 0,
      hoursReceived: 0,
      availability: p.avail,
      hue: (i * 47) % 360,
      joinedAt: hoursAgo(between(24 * 120, 24 * 620)),
    };
  });
  await db.insert(members).values(memberRowsIn);
  const memberRows = await db.select().from(members);
  const memberByHandle = new Map(memberRows.map((m) => [m.handle, m]));

  // Each person lists 2-4 skills they can give.
  const skillLinks: { memberId: number; skillId: number; level: number }[] = [];
  const gives = new Map<number, number[]>();
  PEOPLE.forEach((p, i) => {
    const m = memberByHandle.get(p.handle)!;
    const owned = new Set<number>();
    const primary = skillByName.get(SKILLS[i % SKILLS.length].name)!;
    owned.add(primary.id);
    const extra = intBetween(1, 3);
    for (let k = 0; k < extra; k += 1) owned.add(skillByName.get(pick(SKILLS).name)!.id);
    const list = [...owned];
    gives.set(m.id, list);
    list.forEach((sid, idx) => skillLinks.push({ memberId: m.id, skillId: sid, level: idx === 0 ? 3 : intBetween(1, 2) }));
  });
  await db.insert(memberSkills).values(skillLinks);

  type PostSeed = {
    key: string;
    kind: "request" | "offer";
    handle: string;
    skillName: string;
    title: string;
    hours: number;
    urgency: number;
    status: "open" | "done";
    neededInHours: number | null;
    createdHoursAgo: number;
  };
  const postSeeds: PostSeed[] = [];

  // --- History: 68 completed exchanges spread over the last 7 weeks -------
  type Exchange = { pair: [PostSeed, PostSeed]; giver: number; requester: number; skill: number; hours: number; daysAgo: number };
  const exchanges: Exchange[] = [];
  const handles = PEOPLE.map((p) => p.handle);
  for (let i = 0; i < 68; i += 1) {
    const giverHandle = pick(handles);
    const giver = memberByHandle.get(giverHandle)!;
    const giverSkillIds = gives.get(giver.id) ?? [];
    const skillId = giverSkillIds[Math.floor(rnd() * giverSkillIds.length)];
    const skill = skillRows.find((s) => s.id === skillId)!;
    let requesterHandle = pick(handles);
    let guard = 0;
    while (requesterHandle === giverHandle && guard < 12) {
      requesterHandle = pick(handles);
      guard += 1;
    }
    const daysAgo = Math.round(between(0.6, 49));
    const hours = pick([0.5, 1, 1, 1.5, 2, 2, 2.5, 3, 4, 5, 6]);
    const base = i * 2;
    postSeeds.push({
      key: `h-req-${base}`,
      kind: "request",
      handle: requesterHandle,
      skillName: skill.name,
      title: pick(REQUEST_TITLES[skill.name]),
      hours,
      urgency: intBetween(1, 3),
      status: "done",
      neededInHours: null,
      createdHoursAgo: daysAgo * 24 + intBetween(2, 40),
    });
    postSeeds.push({
      key: `h-off-${base}`,
      kind: "offer",
      handle: giverHandle,
      skillName: skill.name,
      title: pick(OFFER_TITLES[skill.name]),
      hours,
      urgency: 1,
      status: "done",
      neededInHours: null,
      createdHoursAgo: daysAgo * 24 + intBetween(1, 30),
    });
    exchanges.push({
      pair: [postSeeds[postSeeds.length - 2], postSeeds[postSeeds.length - 1]],
      giver: giver.id,
      requester: memberByHandle.get(requesterHandle)!.id,
      skill: skill.id,
      hours,
      daysAgo,
    });
  }

  // --- Live board: 26 open posts ------------------------------------------
  const openPlan: { kind: "request" | "offer"; handle: string; skillName: string; urgency: number; needed: number | null }[] = [
    { kind: "request", handle: "hattie", skillName: "Elder check-in", urgency: 2, needed: null },
    { kind: "request", handle: "nora", skillName: "Childcare", urgency: 3, needed: 9 },
    { kind: "request", handle: "camille", skillName: "Form filling", urgency: 3, needed: 26 },
    { kind: "request", handle: "bea", skillName: "Carpentry", urgency: 2, needed: 120 },
    { kind: "request", handle: "marguerite", skillName: "Garden work", urgency: 2, needed: 72 },
    { kind: "request", handle: "yuki", skillName: "Homework help", urgency: 1, needed: null },
    { kind: "request", handle: "joanna", skillName: "Electronics", urgency: 3, needed: 14 },
    { kind: "request", handle: "teddy", skillName: "Bike repair", urgency: 1, needed: null },
    { kind: "request", handle: "ines", skillName: "Language tutoring", urgency: 2, needed: 96 },
    { kind: "request", handle: "kwame", skillName: "Carpentry", urgency: 2, needed: 160 },
    { kind: "request", handle: "elke", skillName: "Sewing & mending", urgency: 1, needed: null },
    { kind: "request", handle: "delphine", skillName: "Grocery run", urgency: 3, needed: 6 },
    { kind: "request", handle: "rosa", skillName: "Lift & drive", urgency: 2, needed: 40 },
    { kind: "offer", handle: "desmond", skillName: "Electronics", urgency: 1, needed: null },
    { kind: "offer", handle: "gus", skillName: "Plumbing", urgency: 2, needed: null },
    { kind: "offer", handle: "tobias", skillName: "Bike repair", urgency: 1, needed: null },
    { kind: "offer", handle: "sofia", skillName: "Sewing & mending", urgency: 1, needed: null },
    { kind: "offer", handle: "rowan", skillName: "Digital literacy", urgency: 2, needed: null },
    { kind: "offer", handle: "nils", skillName: "Grocery run", urgency: 2, needed: null },
    { kind: "offer", handle: "delphine", skillName: "Meal train", urgency: 1, needed: null },
    { kind: "offer", handle: "amara", skillName: "Elder check-in", urgency: 2, needed: null },
    { kind: "offer", handle: "malik", skillName: "Homework help", urgency: 1, needed: null },
    { kind: "offer", handle: "cormac", skillName: "Carpentry", urgency: 1, needed: null },
    { kind: "offer", handle: "samir", skillName: "Lift & drive", urgency: 2, needed: null },
    { kind: "offer", handle: "aya", skillName: "Language tutoring", urgency: 1, needed: null },
    { kind: "offer", handle: "ines", skillName: "Baking", urgency: 1, needed: null },
  ];

  openPlan.forEach((o, i) => {
    postSeeds.push({
      key: `o-${i}`,
      kind: o.kind,
      handle: o.handle,
      skillName: o.skillName,
      title:
        o.kind === "request"
          ? pick(REQUEST_TITLES[o.skillName])
          : pick(OFFER_TITLES[o.skillName]),
      hours: pick([0.5, 1, 1, 1.5, 2, 2, 3, 4]),
      urgency: o.urgency,
      status: "open",
      neededInHours: o.needed,
      createdHoursAgo: Number(between(1, 130).toFixed(1)),
    });
  });

  // Unique titles per (member, kind) because of posts_unique_idx.
  const seen = new Set<string>();
  const deduped: PostSeed[] = [];
  for (const p of postSeeds) {
    const member = memberByHandle.get(p.handle)!;
    let title = p.title;
    let n = 2;
    while (seen.has(`${member.id}|${p.kind}|${title}`)) {
      title = `${p.title} (no. ${n})`;
      n += 1;
    }
    seen.add(`${member.id}|${p.kind}|${title}`);
    deduped.push({ ...p, title });
  }

  await db.insert(posts).values(
    deduped.map((p) => ({
      kind: p.kind,
      memberId: memberByHandle.get(p.handle)!.id,
      skillId: skillByName.get(p.skillName)!.id,
      title: p.title,
      details: pick(DETAILS),
      hours: p.hours,
      urgency: p.urgency,
      status: p.status,
      neededBy: p.neededInHours === null ? null : hoursAgo(-p.neededInHours),
      createdAt: hoursAgo(p.createdHoursAgo),
    })),
  );

  const postRows = await db.select().from(posts);
  const postByKey = new Map<string, (typeof postRows)[number]>();
  deduped.forEach((p, i) => postByKey.set(p.key, postRows[i]));

  // --- Completed matches + double-entry ledger ----------------------------
  const matchRows: (typeof matches.$inferInsert)[] = [];
  const ledgerRows: (typeof ledger.$inferInsert)[] = [];
  for (const ex of exchanges) {
    const req = postByKey.get(ex.pair[0].key)!;
    const off = postByKey.get(ex.pair[1].key)!;
    const completedAt = hoursAgo(ex.daysAgo * 24);
    matchRows.push({
      requestId: req.id,
      offerId: off.id,
      score: intBetween(62, 99),
      breakdown: [
        { label: "Skill fit", points: 32, max: 32, detail: "Exact skill match" },
        { label: "Proximity", points: intBetween(12, 24), max: 24, detail: "Neighbouring streets" },
        { label: "Trust", points: intBetween(12, 18), max: 18, detail: "Long-standing member" },
        { label: "Timing", points: intBetween(8, 14), max: 14, detail: "Windows overlapped" },
        { label: "Capacity", points: intBetween(6, 12), max: 12, detail: "Hours available" },
      ],
      status: "completed",
      createdAt: hoursAgo(ex.daysAgo * 24 + 5),
      completedAt,
    });
  }
  const insertedMatches = await db.insert(matches).values(matchRows).returning({ id: matches.id });

  exchanges.forEach((ex, i) => {
    const req = postByKey.get(ex.pair[0].key)!;
    const skill = skillRows.find((s) => s.id === ex.skill)!;
    const completedAt = hoursAgo(ex.daysAgo * 24);
    const mid = insertedMatches[i].id;
    ledgerRows.push({
      matchId: mid,
      memberId: ex.giver,
      direction: "credit",
      hours: ex.hours,
      note: `${skill.name} for ${memberRows.find((m) => m.id === ex.requester)?.name ?? "a neighbour"}`,
      createdAt: completedAt,
    });
    ledgerRows.push({
      matchId: mid,
      memberId: ex.requester,
      direction: "debit",
      hours: ex.hours,
      note: `${skill.name} — ${req.title}`,
      createdAt: completedAt,
    });
  });
  await db.insert(ledger).values(ledgerRows);

  // --- Aggregate rollups so the profiles read true ------------------------
  for (const m of memberRows) {
    const [given] = await db
      .select({ h: sql<number>`coalesce(sum(${ledger.hours}),0)::float` })
      .from(ledger)
      .where(and(eq(ledger.memberId, m.id), eq(ledger.direction, "credit")));
    const [received] = await db
      .select({ h: sql<number>`coalesce(sum(${ledger.hours}),0)::float` })
      .from(ledger)
      .where(and(eq(ledger.memberId, m.id), eq(ledger.direction, "debit")));
    const [rev] = await db
      .select({ n: count() })
      .from(ledger)
      .where(and(eq(ledger.memberId, m.id), eq(ledger.direction, "credit")));
    await db
      .update(members)
      .set({
        hoursGiven: Math.round(Number(given?.h ?? 0) * 10) / 10,
        hoursReceived: Math.round(Number(received?.h ?? 0) * 10) / 10,
        reviews: rev?.n ?? 0,
      })
      .where(eq(members.id, m.id));
  }

  // --- Real match-engine proposals for every open request -----------------
  const openPosts = await db.select().from(posts).where(eq(posts.status, "open"));
  const freshMembers = await db.select().from(members);
  const allSkillLinks = await db.select().from(memberSkills);
  const skillListByMember = new Map<number, number[]>();
  for (const link of allSkillLinks) {
    const arr = skillListByMember.get(link.memberId) ?? [];
    arr.push(link.skillId);
    skillListByMember.set(link.memberId, arr);
  }
  const balanceByMember = new Map<number, number>();
  for (const m of freshMembers) balanceByMember.set(m.id, m.hoursGiven - m.hoursReceived);

  const sideFor = (post: (typeof posts.$inferSelect), m: (typeof members.$inferSelect)): MatchSide => ({
    memberId: m.id,
    memberName: m.name,
    neighborhoodId: m.neighborhoodId,
    x: m.x,
    y: m.y,
    rating: m.rating,
    reviews: m.reviews,
    availability: m.availability,
    skillId: post.skillId,
    skillCategoryId: skillRows.find((s) => s.id === post.skillId)?.category ?? "",
    skillIds: skillListByMember.get(m.id) ?? [],
    hours: post.hours,
    balance: balanceByMember.get(m.id) ?? 0,
  });

  const memberById = new Map(freshMembers.map((m) => [m.id, m]));
  const postById = new Map(openPosts.map((p) => [p.id, p]));
  const offers = openPosts.filter((p) => p.kind === "offer");
  const requests = openPosts.filter((p) => p.kind === "request");
  const proposals: (typeof matches.$inferInsert)[] = [];

  for (const req of requests) {
    const reqMember = memberById.get(req.memberId)!;
    const side = sideFor(req, reqMember);
    const neededInHours = req.neededBy ? (req.neededBy.getTime() - now) / 3600_000 : null;
    const scored = offers
      .filter((o) => o.memberId !== req.memberId && o.skillId !== -1)
      .map((o) => {
        const res = scorePair({
          request: side,
          offer: sideFor(o, memberById.get(o.memberId)!),
          urgency: req.urgency,
          neededInHours,
        });
        return { offer: o, res };
      })
      .filter((c) => c.res.score >= 54)
      .sort((a, b) => b.res.score - a.res.score)
      .slice(0, 3);
    for (const c of scored) {
      proposals.push({
        requestId: req.id,
        offerId: c.offer.id,
        score: c.res.score,
        breakdown: c.res.breakdown,
        status: "proposed",
        createdAt: hoursAgo(Math.max(0.2, req.createdAt ? (now - req.createdAt.getTime()) / 3600_000 - 0.1 : 1)),
      });
    }
  }
  if (proposals.length) await db.insert(matches).values(proposals);

  // Seed a couple of in-flight accepted matches so the dashboard has work.
  const accepted = proposals.slice(0, 3).map((p) => ({ ...p, status: "accepted" as const }));
  if (accepted.length) {
    const rows = await db.insert(matches).values(accepted).returning({ id: matches.id });
    await db
      .update(posts)
      .set({ status: "matched" })
      .where(inArray(posts.id, accepted.map((a) => a.requestId)));
    await db
      .update(posts)
      .set({ status: "matched" })
      .where(inArray(posts.id, accepted.map((a) => a.offerId)));
    void rows;
  }
}
