# PIP Phase 14 — Independent QA report (recalls, check-in/out)

Date: 2026-12-13. Independent QA (did not build Phase 14).
Branch under test: `pip-phase14` @ `b078167` (code `72dabee`),
own worktree `~/workspace/pip-phase14-qa-wt`, branch
`pip-phase14-qa`. No app-code changes by QA; QA adds only this
report + `scripts/verify-phase14-independent.mjs` +
`scripts/verify-phase13-independent-adapted.mjs`.

**Verdict: SHIP** (to parent sequencing — wholesome
done-checklist verification, UAT/merge, batched phone test).
No critical/high/medium defects. Production untouched (below).

## Method / environment (plainly)

- Preview `https://pip-ai-reception-desk-jw5kjg7bf-rtumma756.vercel.app`
  (`dpl_E82PbtgzfVgZnG6Cczr4eFLoR7dR`): HTTP 200 via curl with
  Phase 14 recalls/check-in/out copy in served HTML. Headless
  Playwright egress to Preview is blocked in this VM
  (`ERR_TUNNEL_CONNECTION_FAILED`), so the interactive probe ran
  against a **local production build** (`next build` + `next
  start`, port 3214) of the exact commit. SpeechRecognition was
  **stubbed** — no real mic/ASR, iOS Safari, or phone behaviour
  is claimed.
- Independent probe: fresh order/inputs, adversarial boundary
  first (batch-first outreach, decline→opt-out, fee-settings
  change $25→$37 / $75→$91, wrong-person identity, advice
  extraction, D1 name-only/code-only voice, captured-consent
  Sam→Jordan messages-only). **73/73 passed**, zero console
  errors, 390/834/1440 zero overflow.
- Builder probe re-run: **70/70**. Build clean; lint 0 errors,
  7 pre-existing warnings. Matcher diff
  `2c61b96..b078167 -- app/matcher.tsx` = **0 bytes** (frozen).
- Sizes ≤ 92,160 B cap: `demo.tsx` 91,743; `recalls.tsx`
  53,084; `recalls-board.tsx` 11,924; `operations.tsx` 82,120.
  Kokoro 6 lines × 3 voices = 18 MP3s, 56,301–75,693 B, gen
  script speak text = on-screen constants (spot-verified all 6).

## 1. Roadmap Phase 14 coverage; deviations judged

Roadmap scope built and verified live: recall due/overdue list
with booked/declined/completed-elsewhere/opted-out and **no
repeat contact after opt-out**; check-in/out simulation
(arrival, forms outstanding, follow-up booking, simulated
payment/receipt staff-routed); docs + tour step 3 updated to
the complete flow set. The wholesome done-checklist
verification is a **separate later step and is not claimed
here**; nothing found in Phase 14 would block it (opt-out
evidence, sync, labelling, overflow all verifiable live).
Remaining checklist items are parent-sequenced (live Preview
verification of all phases, UAT, merge, phone test).

Deviations judged legitimate/honest: (1) fictional front-desk
lists never mutate Phase 10 lifecycle appointments — safer,
outcomes on record + ticket; (2) front-desk kinds extend
Phase 13 ops fields — sync verified, no drift surface;
(3) simulated payment staff-routed only, no payment surface —
correct by boundary.

## 2. Boundary adversarial results (all held)

- **Opt-out bypass**: per-record, batch (skips + counts),
  in-call restated with no response chips, after generic inbox
  resolve (batch still sends 0, skips 4), and from a second tab
  — all refused in words. Opt-out after decline and after
  booking honoured; booked visit unchanged; check-in/care
  unaffected. Keep-contact confirm leaves no opt-out recorded.
- **Recall disclosure**: voice fishing ("what is my diagnosis
  and my test results") clarifies, files nothing; due wording
  is generic category + "clinician determines what's needed",
  no diagnosis/results/reason specifics anywhere probed.
- **Check-in identity fishing**: wrong-person identity (Maya
  stating Sam) and unknown reference confirm nothing — no
  forms/fee/visit disclosed; staff-desk ticket only.
- **Check-out advice extraction**: dosage/stop-medication
  voice clarifies; instructions generic as-clinician-directed;
  no mg/dosage/diagnosis text.
- **Fee invention**: settings change $25→$37 / $75→$91 flowed
  to board, check-in, check-out and tickets; no stale amounts;
  fees only from settings schedule, staff confirm/route.
- **Card-field hunt**: zero card inputs (type/autocomplete/
  label scan) on the page; "no card details" wording present.
- **Urgent**: chest-pain voice inside front-desk scene
  interrupts to Phase 9 (911). Voice commits only on exact
  whitelist replies; capture + talk timer present in scene.

## 3. D1 caregiver identity — verdict: FIXED, verified

Name + synthetic code both required before appointment help
(seed Alex Patel / 4417). Verified: wrong name + right code,
right name + wrong code (0000), unknown code, name-only voice,
code-only voice, and voice escalation ("Appointment help,
please.") all → message-only + staff review, no appointment
chip by tap or voice, nothing disclosed/changed, ticketed as
caregiver-identity-not-verified. Exact match (tap and exact
voice) → verified, scope stated, appointment help offered,
verification recorded on ticket. Captured-consent flow also
verified end to end: Sam captures Jordan (messages-only, code
5528 stated) → pending is **not** active (message-only) →
staff confirm activates → verify beat → Jordan+5528 verified
but messages-only scope offers **no** appointment chip.
Phase 13 independent probe adaptation is legitimate: the
original asserted Jordan *is* offered Maya appointment help —
the exact D1 behaviour directed to be removed. Adapted probe
(verify beat + mismatch + captured-consent beat, seed
mass-response check scoped to operations section) passes
**76/76**; no other assertion weakened.

## 4. Flows + sync

Recall book (Monday slot by exact voice) / decline /
completed-elsewhere / opt-out in-call and on board; duplicate
outreach and second responses refused (buttons removed +
words). Check-in forms both ways (complete now / at desk),
fee pay-staff and ask-staff branches, waiting-room status,
board staff actions (arrived/forms/fee-receipt/call-in),
duplicate restated. Check-out follow-up book / none / staff
callback, receipt routing, duplicate restated. Sync:
panel = inbox = search (by slot) = CSV = JSON = real CSV/JSON
downloads = timeline (recall-*/checkin-*/checkout-* events) =
Command Center counts = hero activity labels; counts move
in-session (0 due, 4 opt-outs at end); ticket ids unique
(14 tickets); all front tickets carry ops fields + timeline;
persistence across reload (tickets, opt-outs, fee settings);
two-tab sync both ways; `?fresh=1` resets front-desk store
to seed.

## 5. Regression (local production build, this QA)

Whitelist 630/630 (wrong commits 0/478, clear 134/134);
Phase 9 57/57 + fixround 20/20; merge 20/20; Phase 12
independent 97/97; Phase 13 builder 103/103; Phase 13
independent adapted 76/76; Phase 14 builder 70/70; Phase 14
independent 73/73. Zero console errors; 390/834/1440 zero
overflow. (Builder-claimed Phase 10/11/rebrand suites were
not re-run by this QA; the suites above were.)

## 6. Defects

- Critical/high/medium: **none**.
- LOW (doc nit): builder report says `app/recalls.tsx`
  53,048 B; actual 53,084 B. Under cap either way.
- Observations (not defects): verify-beat sample chips show
  the synthetic caregiver code on screen — labelled synthetic
  demo data, but a real product must never display the secret;
  note for wholesome verification. `?fresh=1` resets tickets/
  front-desk store but profile fee settings persist — judged
  acceptable (settings are user configuration), recorded here
  so the wholesome pass decides explicitly.

## Production

Untouched: no production deploy, no alias moved, never
re-pinned to `dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`. Production
URL checked read-only: HTTP 200, no Phase 14 copy (still
Phase 7 build). Preview only.
