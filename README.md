# Lantern — the neighbourhood time bank

A full-stack demo built for the fictional town of **Fernbrook**: neighbours post what they need and
what they can give, a transparent five-signal match engine pairs them, and every completed favour
settles through an **append-only double-entry hours ledger** where credits always equal debits.

One hour of anyone's time is worth exactly one hour of everyone's.

---

## Stack

| Layer      | Choice                                              |
| ---------- | --------------------------------------------------- |
| Framework  | Next.js 16 (App Router, Turbopack)                  |
| Language   | TypeScript (strict)                                 |
| Database   | PostgreSQL via Drizzle ORM                          |
| Styling    | Tailwind CSS v4 (`@theme` tokens in `globals.css`)  |
| Type       | Fraunces (display) / DM Sans (body) / JetBrains Mono |
| Charts+map | Hand-written SVG — no chart or map libraries        |

No external APIs, no API keys, no AI calls. Everything you see is computed from the database.

## Quickstart

```bash
npm install
cp .env.example .env          # point DATABASE_URL at any Postgres
npx drizzle-kit push          # create the tables
npm run dev                   # http://localhost:3000
```

The town seeds itself on the first request (`src/lib/seed.ts`, deterministic PRNG — every sandbox
gets the same 30 neighbours, 6 districts, 16 skills, ~7 weeks of exchange history). No manual
seed step, no migration files.

## Routes

| Route          | What it is                                                                  |
| -------------- | --------------------------------------------------------------------------- |
| `/`            | Landing page: live stats, animated city map, engine + ledger explainers     |
| `/dashboard`   | Your console — balance, live matches, needs within walking distance, pulse  |
| `/board`       | Every open post with 7 filters and a slide-over showing matcher output      |
| `/matches`     | Proposals, in-progress and settled exchanges with full score breakdowns     |
| `/captain`     | Coordinator view: stranded needs, skill gaps, burnout watch, coverage       |
| `/ledger`      | The double-entry hours ledger with running balances + integrity check       |
| `/map`         | Interactive SVG town map — pins, need pulses, hour-transfer arcs            |
| `/post`        | Create a need or offer; runs the matcher immediately                        |
| `/member/[id]` | Profile: skills, balance, posts, ledger history, thank-yous received        |

### API

| Endpoint                  | Purpose                                                        |
| ------------------------- | -------------------------------------------------------------- |
| `GET  /api/stats`         | Aggregated impact numbers                                      |
| `GET  /api/seed`          | Bootstrap + report row counts                                  |
| `GET  /api/session`       | List members / current identity                                |
| `POST /api/session`       | Switch identity (cookie session)                               |
| `GET  /api/posts`         | Board, filterable                                              |
| `POST /api/posts`         | Create a post → matcher proposes candidates instantly          |
| `GET  /api/matches`       | Matches for one post                                           |
| `POST /api/matches`       | Re-run the matcher for a post                                  |
| `PATCH /api/matches/[id]` | `accept` \| `decline` \| `complete` \| `endorse`               |
| `GET  /api/download`      | Zips this source tree and streams it back                      |

## The match engine

`src/lib/match.ts` — a pure function, shared by the seeder, the API and the UI, so every number in
the product comes from the same place.

| Signal     | Max | How it works                                                            |
| ---------- | --- | ----------------------------------------------------------------------- |
| Skill fit  | 32  | Exact skill > also-lists-it > same category                             |
| Proximity  | 24  | `24 · e^(−km / 1.9)` — walking distance wins                            |
| Trust      | 18  | Rating shrunk toward 4.2 with 3 priors, so review volume matters        |
| Timing     | 14  | Availability-window overlap × deadline factor                           |
| Capacity   | 12  | Nudges members with hours already banked, so the keenest don't burn out |

Candidates below **54 points** are never proposed. Every score is stored with its full breakdown
and printed in the UI — there is no ranking you cannot argue with.

## The ledger

`completeMatch()` runs in one transaction:

1. match → `completed`, both posts → `done`
2. two ledger rows: **credit** to the giver, **debit** to the receiver, same hours
3. hour totals rolled up onto both members

Hours settle at the midpoint of the two sides' estimates. Balances may go negative — that is trust
extended by the town, not debt. `GET /api/stats` returns `balanceCheck`, and the UI fails loudly if
credits ever stop equalling debits.

## Reputation

Thank-yous (`endorsements`) are the **only** thing that moves a rating: one per match per writer,
only after completion, only from the two people involved. Ratings are recomputed as the mean of
received thank-yous shrunk toward 4.6 — which feeds straight back into the trust signal above.

## Demo script (about 90 seconds)

1. `/dashboard` — read the "sixty-second tour" strip.
2. Accept a proposed match, then **Mark done & settle hours** → watch the ledger write both sides.
3. Give that neighbour **2 stars** → open their profile: their rating dropped, so their next match
   scores lower.
4. Switch identity in the top bar (all 30 neighbours are playable) and see the town from the other
   side.
5. `/captain` — the needs nobody in town can answer, and the skills to recruit for.
6. `/map` — pins, pulsing needs, and arcs showing hours travelling between districts.

## Design notes

Signature motion: scramble-decode headline, scroll-reveal stagger, a sticky step diagram that tracks
scroll position, an infinite exchange ticker, an SVG city with windows that flicker on their own
timers, and count-up/chart-draw animations. Everything collapses cleanly under
`prefers-reduced-motion`.

`postJoin()` in `src/lib/data.ts` is a factory rather than a shared builder on purpose: Drizzle's
select builder mutates its own config, so a module-level instance leaks `where`/`limit`/`orderBy`
between concurrent requests.

## CI

`.github/workflows/ci.yml` spins up a Postgres 16 service container and runs
`drizzle-kit push → next typegen → tsc --noEmit → next build`, then boots the production server and
asserts two things a judge would want asserted: `/api/health` responds, and the ledger still
balances (`"balanced":true`) after seeding the town.

## Licence

MIT — see [LICENSE](LICENSE). Swap the copyright line for your own name before you publish.
