# PIP — Rebrand spec: new look, keep the PIP name

Date: 2026-12-11. Stage: rebrand phase, Preview only, branch
`pip-rebrand-wholesome`, base commit `7339639` (Phase 8 landed:
staff review queue, in-call callback negotiation, intake routing,
polish nits + folds). Do not touch production or any production
alias; the parent sequences UATs and merges. If
`phase8-complete-flow` advances (independent-QA fix round), merge it
into this branch before deploying and re-run regression.

## 0. Decision record (user, Dec 11, 2026)

- Brand proposals received ~9:45 a.m. EST: "Voxa — AI Front Desk &
  Contact Center" (tagline "Every conversation. Every customer.
  Taken care of.", headline "Your front desk. Reimagined with AI.")
  and a hero mockup under the name "ReceptionAI" (headline "Your AI
  Receptionist. Your Complete Business Operations.", premium white /
  ice-blue palette, 3D robot receptionist with headset, floating live
  activity cards, Command Center dashboard preview, industries strip,
  six-item feature row).
- Name check: **both names are taken in-category** (multiple live
  AI-receptionist products named Voxa / VVOXA / Reception.ai /
  ReceptionAI). User decision ~9:46 a.m.: **"New look, keep the PIP
  name."**
- Brand going forward: **PIP — AI Front Desk & Contact Center**.
  The mockup is the visual target; the name, honesty rules, and
  always-free rule are ours.
- Program: rebrand → Phases 9–14 (`docs/WHOLESOME-ROADMAP.md`) under
  the new look → comprehensive testing round (business-flow E2E,
  negative, alternative-path, overall sync; independent QA,
  `docs/QA-REPORT-COMPREHENSIVE.md`) → wholesome verification →
  parent UAT/merge → user's batched phone test. User direction
  ~9:43 a.m.: "complete till phase 14, do a comprehensive business
  flow testing, negative, alternative, and overall sync testing.
  And then tell me."

## 1. Hero copy (proposed final)

- Brand lockup: voice-wave mark + **PIP** / small caps
  "AI FRONT DESK & CONTACT CENTER".
- Eyebrow pill: "The AI Front Desk & Contact Center Platform"
  with a "Simulated demo" qualifier adjacent (see §7 honesty).
- H1: "Your AI Receptionist. Your Complete **Business
  Operations.**" (final phrase in blue→violet gradient, per mockup).
- Lede: "From the first hello to the final resolution, PIP answers
  calls, books appointments, helps customers, manages requests and
  keeps your business moving around the clock."
- Checklist (two columns, check icons): "24/7 call answering" ·
  "Bookings & scheduling" · "Service & support" · "Human handoff
  when needed" · "Every callback tied to its ticket" · "Built for
  any service business". (Every item must be true of the demo or
  labelled simulated — all six are.)
- CTAs: primary "Try the live demo" (→ `#demo`); secondary "Watch
  how it works" (→ tour overlay + demo; no video exists, so the
  label must not promise one — use "See how it works" if the tour
  is the target, or wire it to the concept-demo section; builder
  picks one and keeps the label honest). NO "Start free trial",
  NO pricing, NO login — always-free, no paywall theatre.
- Speech bubble by the mascot: "Hi! I'm PIP 👋 I answer calls, help
  your customers and keep your business running smoothly, 24/7."
  (Emoji per mockup; keep or drop for icon consistency — builder's
  call, note it.)
- Tagline "Every conversation. Every customer. Taken care of."
  appears in the hero sub-area or footer (builder picks one home,
  not both).
- Hero note (kept, reworded): "Simulated demo for {businessName} —
  no real calls, synthetic data only. Always free." The sample
  business defaults to Maplewood Family Clinic and follows the
  business-profile setting, as today.

## 2. Design system — premium white / ice-blue

Replace the dark navy/teal system (`app/globals.css` `:root`)
wholesale; every screen moves (hero, demo call panel, tickets inbox,
dashboard→Command Center, tour, settings, share, review queue).
Behaviour does not change in this phase — visual + copy only, except
the Command Center additions in §5 and activity cards in §4.

Tokens (builder may tune values, must keep roles + contrast):

- `--bg: #f7faff` page; `--surface: #ffffff`; `--surface-2:
  #eef4ff` (ice tint); `--surface-3: #e2ecfd` (deeper ice).
- `--ink: #0b1b33` headings; `--body: #33475f` body text;
  `--muted: #5b6f88`; `--faint: #8496ad` (large text / icons only).
- `--line: #dbe6f5`; `--line-strong: #c3d5ee`.
- `--primary: #1668e3` (buttons/links); `--primary-strong:
  #0f55c4`; gradient accent `--grad: linear-gradient(92deg,
  #1668e3, #7c5cff)` for H1 phrase, brand mark, key highlights.
- Semantic: `--success: #0e9f6e`; `--warning: #d97706`;
  `--danger: #dc2626`; `--info: #0284c7`. Status is always labelled
  text, never colour alone (existing rule).
- Radius: cards 20px, controls 12px, pills 999px. Shadows: soft
  blue-grey, layered (`0 1px 2px rgba(11,27,51,.05), 0 12px 32px
  rgba(22,104,227,.08)` family); floating cards get the deeper
  variant. No dark glass, no neon glow.
- Typography: system sans stack (keep; no webfont download cost),
  tight tracking on display sizes, H1 clamp(40px, 6vw, 64px),
  section H2 clamp(28px, 4.5vw, 44px), body 16–17px/1.6.
- `color-scheme: light`; form controls render light.
- Contrast: body text ≥ 4.5:1 on its surface; muted ≥ 4.5:1 where
  it carries meaning; focus-visible 2px `--primary` outline with
  offset on every interactive element (Phase 5 rule survives).
- Motion: Framer-style ease-out entrances, floating cards gentle
  bob (transform only), voice-wave bars animating only while PIP
  speaks/listens (real state, not decoration loop), all of it off
  under `prefers-reduced-motion` (existing rule). No layout shift
  from animation; 390px zero overflow everywhere.

Templates: W6 landing + W1 dashboard patterns in
`~/workspace/design-templates/TEMPLATES.md` still govern layout;
this light system supersedes the dark palette note there — builder
appends a short dated note to TEMPLATES.md recording the PIP light
system as the current reference implementation.

## 3. The receptionist — 3D if it earns it, premium 2D otherwise

The mockup's expressive 3D robot (white shell, dark visor face,
glowing crescent eyes, headset with mic, waving arm, voice-wave
badge on chest) evolves the PIP mascot; the six states (Warm,
Empathetic, Curious, Calm, Reassuring, Delighted) MUST survive as
distinct expressions, driven by the same state the demo already
emits (`onStateChange`).

Decision rule (quality gate is the user's phone; Story-to-Screen 3D
was paused for quality — do not repeat that):

1. First choice: a premium layered SVG/CSS mascot — gradients,
   soft shadows, headset, expressive visor face per state, idle
   float + blink, wave on Delighted, voice-wave badge animating
   with speech state. Zero bundle cost, crisp at 390px, poster =
   itself. This is the safe ship.
2. 3D (WebGL) only if the builder can prove, with measurements in
   the QA report: added JS ≤ ~250 KB gzipped, sustained smooth
   animation at 390px emulation, no jank in the call panel, poster
   fallback + reduced-motion still, and expressions at least as
   readable as the SVG. Precedent to inspect: AURI in the
   indiainvest workspace. If any measure fails, ship the SVG and
   say so plainly in the report — that is a success outcome, not a
   compromise to hide.
3. The concept GIFs (mascot + demo, served from GitHub raw) stay in
   their sections (moods strip / concept demo) unless the new
   mascot fully replaces the hero GIF; poster fallbacks and the
   no-blank-box preload behaviour (O-1) must not regress.

## 4. Floating live activity cards — real events, labelled sample

Mockup cards: Call Answered / Appointment Booked / Service Request
Created / Call Transferred (to human agent, with context), each
with icon + green check.

- Cards derive from the ticket store (single source of truth):
  ticket filed → "Call Answered"; slot booked → "Appointment
  Booked — {slot}"; ticket created with need → "Service Request
  Created — {ticket} · {need}"; handoff → "Call Transferred — to
  human agent (with context)"; callback scheduled/completed and
  review approved may rotate in. Newest first, max 4 visible,
  gentle entrance; they update live while the demo runs below.
- First visit / empty store: seeded sample cards, visibly labelled
  "Sample activity — simulated" on the stack. Once real demo
  events exist, sample cards are replaced and the label goes.
  Seeded samples must never be written into the ticket store.
- Sync rule (comprehensive-testing target): every card must match
  a store event; clearing tickets clears cards back to labelled
  sample; `?fresh=1` likewise.
- 390px: cards stack under the mascot or become a horizontal
  snap row — no overlap, no overflow, text legible.

## 5. Command Center — dashboard evolution

The Phase 4 dashboard (`#dashboard`) becomes the Command Center
(mockup preview panel). Keep `#dashboard` as a working anchor
(alias) so shared links and tour steps don't break; nav label may
become "Command Center".

- Header: "Command Center — Your front desk and contact center at
  a glance." + "AI Online" pill (simulated qualifier in title/
  aria) — the pill reflects demo state honestly (e.g. "Simulated
  — AI online" wording; never imply a real line is live).
- Stat cards from real store data: Calls Today (tickets filed
  today), AI Resolved % (resolved without handoff / completed —
  define denominator in code comment + tooltip; empty store shows
  "—", never a fake 94%), Appointments (booked slots), Needs
  Attention (Open + Needs human + unreviewed count, high-priority
  subset labelled). Seeded/sample numbers only if labelled sample;
  default is real-or-dash.
- Live Conversations: in-progress call (if any) + most recent
  tickets with status, caller, need, elapsed/age; clicking opens
  the ticket detail (existing behaviour preserved).
- Call Activity: CSS bar chart of tickets by day/hour from store
  timestamps; empty state explains how activity appears. No
  chart library needed; bars are labelled for screen readers
  (table or aria summary).
- Everything Phase 4/8 put on the dashboard survives: history,
  search, filters, review queue, settings, export, clear. Layout
  follows W1 (single toolbar row, no stacked chip rows — Dec 7
  declutter standard).

## 6. Industries + feature sections (honest adaptation)

- Industries strip replaces "Trusted by": heading "Built for
  service businesses like" + example businesses with icons:
  HealthPlus Clinic · Rivermere Law Group · Summit Real Estate ·
  Oakwood Hotel — captioned as examples ("Example businesses —
  PIP adapts to yours in settings"), never presented as customers.
  Where an industry implies flows PIP doesn't demo yet, copy stays
  at capability level the roadmap will make true; no invented
  integrations.
- Feature row (six, per mockup): Answer & Route Calls (24/7 AI
  receptionist) · Book & Manage Appointments (with your calendar —
  reword to "slots, callbacks and reminders" until calendar sync
  exists; it is excluded-with-reason) · Support & Service (create,
  track and resolve requests) · Automate Workflows (from inquiry
  to resolution) · Gain Real Insights (calls, customers,
  performance) · Built for Your Industry (templates and best
  practices). Each item links to the live section that proves it
  (demo / tickets / command center / how-it-works) — no dead
  marketing tiles.
- Nav (mockup: Product / Solutions / Industries / Resources /
  Pricing / Log in / Get a demo) adapts to real anchors only:
  How it works · PIP's moods · Live demo · Tickets · Command
  Center + primary CTA "Try the live demo". No dropdown theatre,
  no pricing, no login.

## 7. Copy generalization + honesty (never moves)

- Framing: front desk & contact center for any service business;
  Maplewood Family Clinic is the sample business the demo runs
  for. Existing scenarios (Maya/Jordan/Sam) keep working verbatim;
  clinical-adjacent roadmap flows remain the clinic demo's flows.
- "Simulated" labelling on hero, demo, activity cards, Command
  Center, footer. No fake customers/testimonials/stats. No
  pricing/trial/login. Always free. No real telephony/SMS/email
  implied anywhere.
- Fix-or-remove rule: any copy claiming a capability must be true
  in the build (the roadmap's "phone number captured" hero defect
  is Phase 9's to fix in flow; rebrand must not reintroduce it —
  hero/how-it-works copy in this phase must not claim phone
  capture until Phase 9 implements it).

## 8. Build order + acceptance

1. Tokens + globals restyle; component sweep (nav, buttons, chips,
   inputs, cards, lists, tour, demo panel, inbox, review queue,
   settings, share) — behaviour frozen, regression green.
2. Hero rebuild (copy §1, mascot §3, activity cards §4, industries
   + features §6, nav §6). Split hero into `app/hero.tsx` if
   `page.tsx` would approach the 92,160-byte upload cap (check
   every `app/*.tsx`; split before growing — demo.tsx is 83,052
   at base).
3. Command Center (§5) on the existing dashboard data paths.
4. Independent QA (separate agent): full regression (multi-call
   one-profile integrity, exports read literally, search,
   tour/share, review queue, callback arc, handoff), activity-card
   sync vs store, Command Center figures vs store, 390px zero
   overflow, contrast spot-checks, reduced-motion, zero console
   errors; voice judged via transcript/timer/waveform + stubbed
   recognition, stated plainly. Report
   `docs/QA-REPORT-REBRAND-INDEPENDENT.md`.
5. Preview deploy via `scripts/deploy-vercel.mjs`; verify Preview
   contains rebrand markers; production untouched. Report to
   parent: Preview URL, deployment, commit, QA verdict, 3D-vs-SVG
   decision with measurements, file sizes.

Then Phases 9–14 per `docs/WHOLESOME-ROADMAP.md` under this system,
each spec-first with independent QA, followed by the comprehensive
testing round and wholesome verification (program brief).
