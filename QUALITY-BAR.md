# PIP — AI Reception Desk — QUALITY BAR

Standing rules (all products) + proven-good list. Regression suite must be
green after every fix/update before ship. Phone-only items are marked as
phone tests, never claimed verified from desktop probes.

## Standing rules
- **Beta, simulated demo only.** Synthetic data; no real telephony, SMS or
  email; no clinical advice — clinical matters route to humans, who decide.
- **Matcher is FROZEN.** Do not change matcher logic (`app/matcher.tsx`)
  without Rakesh's explicit direction. Whitelist probe: 630/630, wrong
  commits 0.
- **Always free:** free tiers only, no paid keys, no spending, no paywall.
- **Premium design** per `~/workspace/design-templates/TEMPLATES.md`
  (HomeOS premium bar, PIP light system): cinematic hero with real product
  UI, calm cards, soft depth, honest trust strip. Plain-but-functional is
  a defect.
- **Phone + tablet + web:** 390px phone (no overflow/clipping, all views
  reachable), 768/834 tablet, full desktop — verified by probe; real-phone
  behaviour is a phone test, not claimed from headless runs.
- **Preview ≠ production.** Promotion needs independent-tester pass plus
  Rakesh's separate approval.
- **Security headers** on every route (CSP, nosniff, frame deny, referrer,
  permissions, COOP/CORP — Dec 21 2026; CSP moved to `proxy.ts`
  Dec 25, 2026 with a per-request nonce: script-src/style-src carry
  `'nonce-…' 'strict-dynamic'`, no `'unsafe-inline'`; only the narrow
  `style-src-attr 'unsafe-inline'` remains for React style attributes.
  Probe: `scripts/verify-csp-nonce.mjs`. Dynamic rendering is required
  for nonce stamping — do not re-enable cacheComponents/static shell
  without re-proving the nonce attrs.) No API routes /
  auth / server bodies exist; if one is added it needs auth, CSRF and body
  caps before ship. Text inputs carry `maxLength` caps (localStorage demo).

## Proven-good (regression must hold)
- Comprehensive probe 253/253 (`scripts/verify-comprehensive.mjs`)
- Whitelist 630/630, wrong commits 0 (`scripts/verify-whitelist.mjs`)
- Phase 14 probe 70/70 (`scripts/verify-phase14.mjs`)
- Wholesome probe 46/46; honest labels: Beta, Simulated demo, No real
  calls / No telephony, SMS or email, Clinical matters route to people
- Audit probe (`scripts/verify-audit-20261221.mjs`): headers, labels,
  overflow 0 at 390/768/834/1280, queue-link targets ≥44px

## Preview/production data isolation (Dec 26, 2026 — Preview/local only)
- Every localStorage key (tickets, counter, profile, clinical, lifecycle,
  operations, frontdesk, admin, tour/privacy seen, voice diag) goes through
  `storageGet/storageSet/storageRemove` in `lib/data-env.mjs`, namespaced by
  Vercel's injected `VERCEL_ENV` (baked as `NEXT_PUBLIC_DATA_ENV` in
  next.config; never client input/hostname). Production keeps legacy keys
  byte-for-byte (no migration); Preview/Development use `<key>:preview` /
  `<key>:development`; ambiguous env (production build, missing/unknown
  VERCEL_ENV) fails closed — nothing read/written/removed, fresh simulated
  demo in memory, red banner. Non-production shows an honest banner;
  production UI unchanged. Matcher untouched/frozen.
- Gate: `npm run test:isolation`. Existing probes seed legacy keys, so run
  them against a `VERCEL_ENV=production` build (legacy namespace), or seed
  `:preview` keys on a Preview build — never weaken isolation for a probe.
