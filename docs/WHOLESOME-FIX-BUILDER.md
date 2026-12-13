# PIP wholesome LOW fix round (D-W1–D-W5) — builder note

Date: 2026-12-13. Base: `pip-phase14` @ `704c015`. Fix commit
`237a4ab`. Source: independent wholesome verification CONDITIONAL
SHIP (`docs/QA-REPORT-WHOLESOME-VERIFICATION.md` on the QA branch).
Production https://pip-ai-reception-desk-rtumma756.vercel.app
(Phase 7) untouched — no production deploy, no alias moved, never
re-pinned to `dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`. Matcher frozen
(diff empty). Preview only:
https://pip-ai-reception-desk-djyr49t2g-rtumma756.vercel.app
(`dpl_dyLagFWoHPnF8hk1ArcRGDPTjhE2`, target null, alias none;
HTTP 200 verified, new hero copy in served HTML, old templates
claim absent). Behavioural probing ran against the identical
local production build (headless Chromium, stubbed
SpeechRecognition plainly; real voice/mic/iOS Safari remains the
user's batched phone test).

## Fixes

- **D-W1 counter cap** (`app/business.tsx`, `app/store-guard.tsx`):
  `peekTicketNumber` trusts only a plain integer 1001–999,999,999;
  huge/float/junk counters restart at 1001 and the taken-id skip
  mints the next free number (huge counter + PIP-1001 taken →
  PIP-1002, never `PIP-1e+21`). `safeSeq` capped the same way and
  ignores >9-digit id suffixes, so no store can mint an
  exponential-notation id.
- **D-W2 consent fail-closed** (`app/operations.tsx`,
  `app/operations-board.tsx`): seed consents (incl. Maya's active
  sample) load only on a genuine first visit (store absent). A
  present-but-corrupt store, corrupt JSON, or a wrong-typed /
  missing consent list yields **no consents** — message-taking
  only + staff review everywhere, with an honest "No consent
  records on file" board note. A prior revocation can never be
  resurrected as active by corruption.
- **D-W3 opt-out fail-safe, pause-outreach** (`app/recalls.tsx`,
  `app/recalls-board.tsx`): recoverable names are always
  preserved (array entries; a bare string or object values when
  wrong-typed; the seed name; anyone whose record already says
  opted out). If the list was wrong-typed, missing, or entries
  were lost, completeness cannot be proven, so the store carries
  `outreachPaused`: **all** simulated recall outreach (single +
  batch) is refused with a staff-review note, the board shows a
  paused-for-staff-review banner, and staff resume outreach from
  the board after reviewing the opt-out list (opted-out names
  stay permanently excluded). The pause survives reloads;
  patient-initiated responses/opt-outs still work. Nobody is
  silently re-contacted.
- **D-W4 dedupe everywhere** (`app/store-guard.tsx` `dedupeById`,
  used by lifecycle appointments/waitlist/offers/reminders,
  clinical, admin, operations records + consents, front-desk
  records; preferences dedupe by patient; tickets already did):
  duplicate ids collapse to the last copy, so board summaries
  never double-count under tamper.
- **D-W5 honesty/docs** (`app/hero.tsx`, `app/tour.tsx`,
  `README.md`): hero tile reworded from the unbuilt "Templates
  and best practices…" to the built capability ("Example
  businesses below — clinic-first, with settings that adapt PIP
  to your practice"); tour step 3 now enumerates clinical, admin
  and operations queues alongside recalls/check-in/out; README
  replaced create-next-app boilerplate with an accurate PIP
  readme (simulated scope, honest boundaries, fail-closed /
  pause-outreach behaviour, run instructions, layout).

## Self-test (identical local production build)

- Wholesome probe `scripts/verify-wholesome-independent.mjs`
  (copied from the QA worktree; legitimate expectation updates
  noted in its header: huge counter → PIP-1002, duplicate ids
  x1, consent fail-closed, opt-out recover+pause, urgent-copy
  checks open the urgent-help panel where that copy lives;
  new D-W1–D-W5 per-defect section): **96/96 PASS**.
- Comprehensive probe: **253/253 PASS**.
- Regression spot: whitelist **630/630** (wrong commits 0/478,
  clear 134/134), Phase 9 **57/57**, merge **20/20**, Phase 14
  **70/70** (its tour expectation updated for the D-W5 copy).
- `npm run build` clean; `npm run lint` 0 errors (8 pre-existing
  warnings). Zero horizontal overflow at 390/834/1440 and zero
  console errors (wholesome + Phase 14 probes). App files all
  ≤ 92,160 B (largest demo.tsx 91,743 B). Matcher diff empty.

## Honest limits

Simulated demo throughout — synthetic patients, localStorage
only, no real telephony/SMS/email/payment/clinical system.
Corrupt-storage cases are synthetic tampering; data destroyed
by tampering cannot be recovered, which is exactly why consent
fails closed and outreach pauses instead of guessing. Preview
behavioural probing was not run headless against Vercel;
evidence is the identical local build + Preview HTTP/copy
verification. Parent live UAT + merge sequencing + the user's
batched phone test in real Safari remain the final gate.
