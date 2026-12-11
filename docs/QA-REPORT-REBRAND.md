# PIP Rebrand — builder QA report

Date: 2026-12-11. Builder verification only — **not independent QA**
(that follows separately, `docs/QA-REPORT-REBRAND-INDEPENDENT.md`).
Branch `pip-rebrand-wholesome`, base Phase 8 `7339639` + spec
`67e2978` (`phase8-complete-flow` had not advanced past `7339639`,
checked before building — no merge needed). Preview only;
production and every production alias untouched.

Headless limits, plainly: no mic/speakers in this environment. Voice
capture, spoken lines and iOS behaviour were **not** heard or
exercised; the demo was driven by tap replies, and speaking state
was observed only as UI state (waveform/badge class). Real voice is
decided by the user's phone test in real Safari. 390px was viewport
emulation.

## What shipped (docs/REBRAND.md §8 order)

1. **Tokens + globals restyle** — white/ice-blue system (§2 values;
   semantic text colours darkened where the spec swatch failed
   4.5:1: success `#0b7a55` 5.34:1, warning `#b45309` 5.02:1,
   danger `#b91c1c` 6.47:1, info `#0369a1` 5.93:1, gradient violet
   end `#6d4bd8` 5.76:1; muted `#5b6f88` 5.15:1 on white, primary
   `#1668e3` 5.09:1). Legacy token names kept as aliases so every
   screen (nav, hero, demo call panel, tickets inbox, review queue,
   dashboard, tour, settings, share) moved in one sweep; behaviour
   frozen. `color-scheme: light`; focus-visible outlines kept;
   reduced-motion now also kills mascot float/blink/wave and
   activity-card bob.
2. **Hero rebuild** (`app/hero.tsx`, new) — §1 copy verbatim (H1,
   lede, six-item checklist, eyebrow pill + "Simulated demo"
   qualifier, tagline in hero only, hero note follows business
   profile). CTAs: "Try the live demo" → `#demo`; secondary "See
   how it works" → tour overlay (honest label, no video promised).
   Speech bubble without the emoji (icon-consistency call).
   Nav per §6 (real anchors only; Command Center label, `#dashboard`
   anchor kept). Industries = labelled examples with the §6 caption;
   six feature tiles each link to their proving section; "Book &
   Manage" copy says "slots, callbacks and reminders" (no calendar
   claim). How-it-works no longer claims phone-number capture.
   The mascot concept GIF moved to the moods strip (poster fallback
   O-1 preserved); the demo concept GIF stays in its section.
3. **Mascot (§3): premium layered SVG shipped, not WebGL.**
   White shell, dark visor, glowing crescent eyes, headset + mic,
   voice-wave chest badge animating only while PIP is speaking
   (real `speaking` state mirrored from the demo), idle float +
   blink, wave on Delighted, six distinct visor expressions driven
   by the existing `onStateChange` index. Measurements: zero new
   dependencies; `app/hero.tsx` is 22,261 bytes source (~6.7 KB
   gzipped) for mascot + activity cards + industries + features;
   total client JS 211,221 bytes gzipped. The WebGL route was
   measured and rejected for this phase: `three` alone (AURI's
   library, `three.module.js` in the indiainvest workspace) is
   658,900 bytes / 129,980 gzipped before any scene, model or
   expression work, and headless emulation cannot prove sustained
   smooth 390px animation or expression readability on the user's
   phone — the exact quality gate Story-to-Screen 3D was paused
   on. Per §3 rule 2 that is a success outcome, stated plainly:
   SVG now; 3D only with on-device proof.
4. **Floating activity cards (§4)** — derived from the ticket store
   only (Call Answered / Service Request Created / Appointment
   Booked / Callback Scheduled / Call Transferred / Callback
   Completed / Review Approved), newest first, max 4. Empty store
   shows the four seeded samples under "Sample activity —
   simulated"; samples are never written to the store. First real
   event replaces them and the label becomes "Live activity —
   simulated demo". Clear tickets and `?fresh=1` both fall back to
   labelled sample (probed). 390px: stack under the mascot.
5. **Command Center (§5)** — dashboard evolved in place, `#dashboard`
   anchor kept. Header + "Simulated — AI online" pill (aria/title
   say no real line is live). Stat cards from the store: Calls
   Today; AI Resolved % (denominator = completed Resolved +
   Cancelled, numerator = completed without handoff; empty store
   shows "—" + "No completed calls yet", never a fake %);
   Appointments (booked slots); Needs Attention (distinct tickets
   Open / needs-human / not-yet-approved, with the high-priority
   needs-human subset labelled). Old five ticket counts kept as a
   count line. Live Conversations: in-progress call with Live
   elapsed pill (real demo state) + 3 most recent tickets, click
   opens ticket detail. Call Activity: CSS 7-day bar chart from
   store timestamps with screen-reader summary; honest empty
   state. History, search, review queue, settings, CSV/JSON
   export and clear all survive.

## Checks

- `npx tsc --noEmit` clean. `npm run lint`: 0 errors, 7 warnings —
  identical count to base (pre-existing: ctx deps, unused disable
  directive, `<img>` ×4, deploy-script unused var).
  `npm run build` clean (one fix during build: Command Center
  "today" is read after mount, not during prerender).
- Headless probes against the local production build
  (`scripts/verify-rebrand.mjs`, committed): **39/39 PASS** — hero
  copy/honesty (no Voxa/ReceptionAI/trial/pricing/login/trusted-by,
  no phone-capture claim), mascot + mood switch, sample→real
  activity-card sync through a full Maya call, Command Center
  figures recomputed from `__pipTickets()` and matched, chart aria
  summary, CSV export contains the ticket, live-conversation click
  opens detail, clear → sample cards + honest dash return, 390px
  zero overflow (top and bottom), reduced-motion kills float/bob,
  zero app console/page errors. The only failed requests were the
  two concept GIFs from GitHub raw (sandbox network tunnel),
  pre-existing and poster-covered.
- Extra regression probe (throwaway, /tmp): **10/10 PASS** — Jordan
  booking, Sam cancel as second ticket with the first untouched
  (multi-call integrity), activity stack capped at 4 newest-first,
  review queue renders, inbox search, share link carries
  `?fresh=1`, `?fresh=1` shows tour + clears tickets + sample
  cards return.
- Screenshots eyeballed at 1280px and 390px (hero, Command
  Center): matches the mockup's composition; no overlap, no
  clipped text.
- File sizes vs the 92,160-byte upload cap: largest are
  `app/demo.tsx` 83,916, `app/globals.css` 55,610,
  `app/business.tsx` 43,890, `app/hero.tsx` 22,261 — all under cap,
  nothing silently skipped.
- Design-templates note appended to
  `~/workspace/design-templates/TEMPLATES.md` (dated Dec 11, 2026,
  PIP light system as reference implementation).

## Deliberate deviations from spec

- Semantic swatches darkened for contrast (above) — roles kept.
- Speech-bubble emoji dropped (builder's call per §1).
- Secondary CTA is "See how it works" → tour (builder's pick per §1).
- Tagline home: hero (builder's pick per §1).
- Activity stack also rotates in Callback Scheduled / Callback
  Completed / Review Approved (§4 allows); a just-filed ticket
  therefore shows both Call Answered and Service Request Created.
- Needs Attention is a distinct-ticket union, not a sum of the
  three subsets (a ticket that is both open and unapproved counts
  once); subsets are labelled in the sub-line.

## Preview

- Preview: https://pip-ai-reception-desk-4z1w85pvl-rtumma756.vercel.app
- Deployment: `dpl_4jA8Legza4nLy19WGczYhd7DpF8E` (target null,
  alias [] — Preview only, created by `scripts/deploy-vercel.mjs`)
- Code commit: `f7f5cf7` on `pip-rebrand-wholesome` (pushed)
- Preview marker verification: fetched the Preview after deploy —
  new title "PIP — AI Front Desk & Contact Center", hero H1/lede/
  checklist/tagline, labelled sample activity cards, industries
  examples, feature tiles, moods strip with concept animation,
  Command Center with honest empty figures (0 / — / 0 / 0),
  Live Conversations + Call Activity empty states, review queue,
  tickets inbox and demo all present. No file was skipped by the
  upload cap (sizes above).
- Production untouched: no production deployment, no alias moved
  or re-pinned.

## Fix round (independent QA D1/D2/D3) — builder report

Date: 2026-12-11. Builder verification only — **not independent QA**;
focused independent re-QA of these three spots follows separately
(`docs/QA-REPORT-REBRAND-INDEPENDENT.md`, CONDITIONAL SHIP 166/3).
Exactly the three defects fixed, behaviour otherwise frozen.
Preview only; production and every production alias untouched
(no alias moved or re-pinned).

### Fixes

- **D1 (MEDIUM) activity ordering** — `deriveActivity`
  (`app/hero.tsx`) now stamps each card with when its event actually
  happened and sorts newest-first, max 4: Call Answered / Service
  Request from the `inbound` / `ticket-created` timeline events (or
  `createdAt`), Appointment Booked from the latest `slot-booked` /
  `slot-adjusted`, Callback Scheduled from the latest
  `callback-scheduled` / `callback-agreed-in-call` /
  `callback-adjusted` (the `callbackAt` label itself is not a
  timestamp), Call Transferred from `human-handoff` floored at
  `createdAt` (the handoff event is stamped in `choose()` a few ms
  before the filing), Callback Completed from `callbackCompletedAt`,
  Review Approved from the later of `reviewUpdatedAt` /
  `slot-approved` (re-approval after an adjust may not append a
  timeline event). The old ticket-index + stage order survives only
  as tiebreak for same-moment events and legacy tickets with no
  timestamp. Labels, sample-seed behaviour, clear / `?fresh=1`
  semantics unchanged.
- **D2 (MEDIUM) caption pill contrast** — `.mascot-caption span`
  scoped to `.mascot-caption div span` so it no longer overrides
  the pill, plus explicit `.mascot-caption .state-pill { color:
  #ffffff }`. Computed: white on the blue→violet gradient =
  5.09:1 / 5.76:1 (was ~1.0:1).
- **D3 (LOW) selected mood sublabel** —
  `.state-btn[aria-pressed="true"] small` darkened to `#4c6076`:
  computed 5.40:1 on the selected ice tint `rgb(225,235,252)`
  (was 4.29:1). Unselected sublabels unchanged.

### Checks

- `npx tsc --noEmit` clean; `npm run lint` 0 errors / 7 warnings
  (identical pre-existing set); `npm run build` clean.
- New probe `scripts/verify-rebrand-fixround.mjs` against the local
  production build: **26/26 PASS** — labelled sample on empty store;
  D2 pill white + contrast at both gradient ends; D3 sublabel
  contrast; Maya call card sync (Callback Scheduled / Appointment
  Booked / Service Request Created / Call Answered, live label);
  **D1(a)** approve Maya → Review Approved on top, then simulated
  callback confirm → Callback Completed above the older Review
  Approved (store stamps confirm completion newer than approval,
  same ticket Resolved); Command Center figures recomputed from
  the store and matched (Calls Today 1, AI Resolved 100%,
  Appointments 1, Needs Attention 0); Jordan (no callback) + Sam
  cancel + handoff Maya → 4 tickets, Call Transferred on top;
  **D1(b)** approving the older Jordan last surfaces Review
  Approved (PIP-1002) on top of the max-4 stack; clear and
  `?fresh=1` both return to labelled sample with an empty store;
  390px zero overflow (top and bottom); zero app console/page
  errors (concept-GIF network failures excluded, poster fallback).
- Existing `scripts/verify-rebrand.mjs` re-run: **39/39 PASS**.
- Headless limits as before: tap replies only, no mic/speakers,
  390px is viewport emulation; the Preview could not be driven by
  Playwright through the sandbox tunnel, so Preview verification
  is marker fetch (below) and behavioural proof is the local
  production build of the same commit.
- File sizes vs the 92,160-byte cap: largest `app/demo.tsx`
  83,916, `app/globals.css` 56,037, `app/business.tsx` 43,890,
  `app/hero.tsx` 24,962 — all under cap, nothing skipped.

### Preview

- Preview: https://pip-ai-reception-desk-dl4wm6gri-rtumma756.vercel.app
- Deployment: `dpl_J7kbfpiH9dLnctmarmHiN5rnomqa` (target null,
  alias [] — Preview only, via `scripts/deploy-vercel.mjs`; the
  first upload run was interrupted by a runtime restart at
  ~120/208 files with no deployment created, the re-run resumed
  from the staged shas and completed)
- Code commit: `1ee395c` on `pip-rebrand-wholesome`
- Preview marker verification: fetched after deploy — new title,
  H1/lede/checklist/tagline, labelled sample activity, industries
  examples, feature tiles, moods strip, Command Center honest
  empty figures (0 / — / 0 / 0), Live Conversations + Call
  Activity empty states, review queue, inbox, demo. No
  Voxa/ReceptionAI in the Preview text.
- Production untouched: no production deployment, no alias moved
  or re-pinned.
