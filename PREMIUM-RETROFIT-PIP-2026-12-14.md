# PIP Premium Batch 1 — 2026-12-14

User approval Dec 14, 2026 12:05 p.m. EST ("Yes go with recommendation"):
Preview only, without waiting for the Phase 14 phone verdict. Production
(Phase 7) untouched; alias never re-pinned to
`dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`; no merge/promotion.

- Base: `pip-phase14` @ `51b17b5` (final Preview
  https://pip-ai-reception-desk-rh40hiw6l-rtumma756.vercel.app,
  `dpl_FQbF1Gcjva4VnqtSqxfqsZT6Fbm9`)
- Branch/worktree: `premium-pip-batch1` in `~/workspace/pip-premium-wt`
- Main checkout `~/workspace/pip-ai-reception-desk` (dirty, old branch)
  not touched.
- Bar: `~/workspace/design-templates/references/premium-ui-dark.jpg` +
  `premium-ui-light.jpg`, TEMPLATES.md Dec 12 premium note, audit
  `PREMIUM-UI-AUDIT-2026-12-12.md` (PIP: "close", Batch 1 flagship).
  PIP keeps its white/ice-blue identity (light reference); no dark
  variant added — a theme toggle would be new state, out of scope for a
  presentation-only batch.

## Audit gaps found (vs the bar)

PIP was already the premium light-system reference implementation, so
gaps were depth/journey, not structure:

1. Hero: mascot + activity cards floated on flat ice — no cinematic
   ambient depth and no product-window framing of the real UI.
2. No icon-led trust/feature strip under the hero (reference bar item);
   industries strip existed but plain.
3. Nav links disappeared entirely below 720px (no phone journey), and
   there was no scroll-to-active state on any width; tablet labels
   wrapped to two lines.
4. Cards/KPIs flat: single shadow family, no hover lift, Command Center
   panels plain tint; page wrap 1120px vs hero 1240px inconsistent.
5. Some chips/controls at 36–40px touch targets.
6. Buttons rectangular vs reference pill CTAs; transitions minimal.

## Changes (presentation/journey only)

- `app/globals.css` (+188): premium layer appended — ambient page wash,
  wider 1240px wrap, glass sticky header (blur+saturate, soft shadow),
  nav underline + active state, scrollable phone nav row (second row,
  anchor scroll-margin raised to 132px on phone), tablet nav no-wrap,
  cinematic hero ambient + bottom fade, pill gradient CTAs with lift,
  hero product-window chrome, trust-strip styling, soft-depth/lift
  shadow tokens, KPI/stat gradient cards with hover lift, larger radii,
  44px chip/control touch targets, reduced-motion guards for every new
  transition/hover.
- `app/hero.tsx` (+65/−1): hero stage (mascot state + activity cards
  derived from the real ticket store) framed as a product window with
  honest "Simulated demo" chrome; new `TrustStrip` — icon-led strip
  restating existing honesty labels only (simulated/synthetic, no real
  telephony/SMS/email, clinical matters route to humans, always free).
  No new capability claim; nothing copied from the references.
- `app/page.tsx` (+36/−6): renders `TrustStrip` under the hero; nav
  scroll-to-active via IntersectionObserver (presentation only —
  labels, hrefs, order unchanged; active link gets `nav-active` class +
  `aria-current`).

Not touched: matcher (`app/matcher.tsx`, tight whitelist frozen),
voice/speech, demo logic, state, storage, APIs, routes, labels,
testids/aria relied on by tests. Honesty labels preserved verbatim in
meaning throughout.

## Verification

- `npx tsc --noEmit` green; `npm run build` green;
  `npm run lint` 0 errors, 8 warnings (identical count on the base
  commit — pre-existing).
- Screenshots `~/workspace/pip-premium-screenshots/` (landing/dashboard/demo ×
  390/768/1440) from local `next start`; no horizontal overflow at any
  width (`scrollWidth == innerWidth` at 390/768/1440). Screenshot
  fixes applied: tablet nav wrap, phone hero-checks two-column.
- Suites (local `next start`, port 3220): comprehensive **253/253**,
  whitelist **630/630** (matcher cases 612, wrong commits 0/478, clear
  134/134), phase14 **70/70**, wholesome fix-round probe **46/46**.
  Independent QA is a separate agent's job — not claimed here.
- Preview deploy: https://pip-ai-reception-desk-blp5je11p-rtumma756.vercel.app
  (`dpl_43roFBvftd7hU6q3Ywk5wDfJCcCA`, state READY, `target: null`,
  `alias: []` — a Preview deployment via `scripts/deploy-vercel.mjs`;
  the Vercel API rejects `target: "preview"`, omitted target + no alias
  is the established Preview path for this project). Served HTML
  fingerprint verified: `hero-window` + `trust-strip` + honesty copy
  present on the Preview.
- Production untouched: production URL serves 200 with neither
  `hero-window` nor `trust-strip` — Phase 7 build still serving, alias
  not moved, never re-pinned to `dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`.

## Honest limits

- Light theme only (identity preserved); dark variant not added.
- Headless screenshots are not phone proof — real-Safari phone test
  still owed, as is independent QA (separate agent) and the Phase 14
  phone verdict.
- Simulated demo throughout: synthetic data, no real telephony/SMS/
  email, no clinical advice/diagnosis/triage/prescription/results —
  routes to humans. Always free.
