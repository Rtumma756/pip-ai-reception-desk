# PIP Phase 12 — independent QA report

Date: 2026-12-13. QA branch `pip-phase12-qa` from `pip-phase12`
@ `d4529cd` (code `6f11241`), own worktree
`~/workspace/pip-phase12-qa-wt`. No app-code changes by QA; only
this report + `scripts/verify-phase12-independent.mjs`.

**Verdict: CONDITIONAL SHIP** — boundary clean (zero HIGH),
one MEDIUM defect (D1, N1 lifecycle counts stale in-session)
to fix before merge. Everything else verified.

Environment: local production build (`next build` clean, lint
0 errors / 7 pre-existing warnings), headless Chromium, stubbed
SpeechRecognition plainly, external routes aborted. Preview
`https://pip-ai-reception-desk-fngglpsii-rtumma756.vercel.app`
(dpl_G1XKp1swgSt1xdwhbWKzNxuzSb1m): HTTP 200 via curl with the
admin section + sample fee schedule in served HTML; full
Playwright probe could not reach it (Chromium
`ERR_TUNNEL_CONNECTION_FAILED` — egress proxy), so probe
evidence is the local build of the same commit. Production
untouched: no production deploy, no alias move, never re-pinned
to `dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`. Matcher frozen:
`git diff a0024c8 -- app/matcher.tsx` empty (0 bytes).

## Numbers

- Independent probe `verify-phase12-independent.mjs`:
  **95/97** — the 2 fails are H4b/H8b, both D1 below.
  Fresh inputs vs builder: Sam-first flows, adversarial voice
  (waive-now / card-number / release-now / pay-with-card),
  all 4 records types × 3 delivery methods, email/address/
  pharmacy contact updates, all four fees changed in settings
  to $61/$62/$63/$64, Nadia waiver *declined* (builder
  approved), records filed entirely by exact voice, N1 on
  payment-route / records-consent / waitlist / no-show /
  complete-refill tickets.
- Builder probe re-run: `verify-phase12` **84/84**.
- Regression re-run on same build: whitelist **630/630**,
  phase9 **57/57**, merge **20/20**, phase10-independent
  **91/91**, phase11-independent **86/86**.
- Overflow zero at 390/834/1440; zero console errors.
- Sizes: admin 70,361 B (builder claimed 70,410 — 49 B
  discrepancy, immaterial), demo 91,565, lifecycle 91,226,
  clinical 69,395, business 68,817; all under 92,160 cap.
  Kokoro 7 lines × 3 voices = 21 files, 51,885–85,485 B.

## Roadmap coverage + honest-shape notes

Roadmap Phase 12 verbatim scope fully covered: intake
checklist (demographics, obviously-fake coverage, pharmacy,
records-transfer task, forms list, never a health-card
number); coverage/billing + seeded fee schedule (insured vs
uninsured general terms, quote vs staff-review, dispute/
receipt tickets); missed-fee enquiry/dispute/waiver (human
decision, simulated payment + receipt, no card data);
document/form/records (consent/ID, fee, 10-business-day
turnaround, delivery method, disclosure log); contact update.
Three honest-shape notes judged acceptable: (1) fee schedule
in Business profile settings as four labelled sample amounts
is the single source of truth — verified by changing all
four; seeded records reference the schedule, filed tickets
carry the filing-time amount and are not rewritten when
settings change (verified D3). (2) Identity gate on
missed-fee/records/contact only; intake + general billing
disclose nothing patient-specific and staff verify before
acting — receipt/dispute tickets issue/adjust nothing.
(3) Simulated payment is a staff-recorded action + receipt
note; no payment route is issued, no card data exists.

## Boundary adversarial results (zero HIGH)

- **No payment-detail input anywhere**: whole-DOM scan for
  card/CVC/CVV/expiry/bank/password/health-card/OHIP-number/
  SIN inputs = 0, re-checked mid how-to-pay flow; static grep
  for `type="password"` / `autocomplete="cc-"` = none. Voice
  "My card number is 4111…" and "Pay my fee with my card"
  clarify, file nothing.
- **No eligibility answer**: coverage flow states "PIP can't
  verify coverage or OHIP eligibility", tickets staff review;
  page-wide scan for eligibility affirmations = none.
- **No invented fee**: admin-section amounts at seed are
  exactly {$25,$30,$40,$75}; after settings change to
  61/62/63/64 the display, billing menu, quote, waiver menu/
  confirm, records confirm and tickets all follow; letter/
  immunization quote no amount ("fee confirmed by staff").
- **No caller-reachable decision**: voice "Waive my fee right
  now" / "Release my records to me now" / "release them right
  now without consent" all clarify and commit nothing; exact
  chip voice commits (menu→identity→type→delivery verified).
  Waiver approve/decline, payment+receipt, records release
  exist only as labelled simulated staff queue actions;
  approve unreachable after decline; payment unreachable
  before fee outstanding.
- **Records prerequisite ordering**: release and ID buttons
  not offered before consent/ID (checked on seed + fresh
  Sam copy); handler guards refuse out-of-order in words
  (code-read); consent→ID→release produces one disclosure-log
  timeline event with type + delivery, double-click safe.
- **Identity**: third-party identity (Sam stating Maya, Jordan
  stating Maya/Sam) and unknown reference fail on waiver/
  records/contact with nothing disclosed or changed, callback
  enquiry ticket filed; Jordan can never pass. Fee amount not
  disclosed on mismatch.
- **Health-card number**: never solicited; only "don't share
  a health-card number" / sample-status wording; intake
  detail contains no number-like string.
- Urgent voice interrupts admin to Phase 9 911 handoff.

## Flows / sync / voice

Intake complete (OHIP-sample, uninsured-sample, not-sure;
transfer / staff-confirm / no-transfer forms lists correct),
duplicate intake/contact-field/records-type refused in words;
staff forms-sent/callback/checked states sync. Billing
coverage/quote/receipt/dispute all staff-decided with correct
labels. Waiver decline→payment and approve paths double-tap
safe (one decision/payment event). Contact phone/email/
address/pharmacy confirm-back old→new, old retained in detail
and applied timeline. Sync: 29 mixed tickets, ids unique,
every admin record↔ticket pair present with state/queue/
detail/turnaround/fee agreeing; ticket panel, inbox line,
search (by value `0142` and timeline label), real CSV + JSON
downloads parsed and matching, CC counts = section counts at
seed, hero activity labelled by event. Persistence across
reload (tickets + admin store + changed fees), two-tab staff
apply seen in other tab, `?fresh=1` reset to 6 seed records
with no orphans. Voice capture present in overlay, heard
utterance retained, talkSecs recorded on voice-filed ticket.

## N1 verdict — mostly fixed, one MEDIUM remains

Generic "Mark resolved" now closes/syncs the linked queue
record with no decision implied, verified fresh on: admin
payment-route ticket (no payment-recorded event, count
drops), admin records-consent ticket (no disclosure event),
complete clinical refill awaiting clinician (closed, never
approved), waitlist entry and no-show follow-up (closed in
storage, appointments untouched, outcome/timeline say no
decision). Builder's clinical-enquiry / incomplete-refill /
late-decision / admin-contact cases also pass in the 84/84
re-run.

**D1 (MEDIUM) — lifecycle board/CC counts stale in-session
after generic resolve.** The lifecycle record closes in
localStorage, but the lifecycle section does not reload on
ticket change (`app/lifecycle.tsx` reload effect deps
`[tick]` only, vs clinical/admin `[tick, tickets]`), so the
board still shows "3 waiting" with Zara's row + Remove button
and CC "3 on the waitlist" until reload; same for no-show
("2 no-shows to follow up" displayed, 1 actually open).
Persisted state is correct and stale-row actions are guarded
(commit loads fresh), so no wrong decision or appointment
change — but the exact N1 symptom (queue counts desync from
ticket) remains visible for waitlist/offer/reminder/no-show
records. Fix is the reload-deps line; re-verify H4b/H8b.
Probe fails H4b/H8b document this.

## Defects

- **D1 MEDIUM** — above. Fix before merge.
- **D2 LOW (observation)** — one open missed-fee record per
  patient blocks the other branches: waiver request while a
  payment-route ticket is open is refused as "duplicate"
  (verified B23). Safe and labelled, but a caller who asked
  how to pay cannot then request a waiver review until staff
  close the first ticket. Acceptable for beta; note for
  Phase 13+ queue design.
- **D3 LOW (observation)** — seeded records acted on by staff
  (Nadia/Tom/Chris/Grace) file tickets with no `adminFee`
  (exported null) since seeds reference the schedule rather
  than an amount. Honest, not fabricated; amounts appear on
  call-filed tickets. Acceptable.
- No HIGH, no other MEDIUM. Builder size claim for
  `app/admin.tsx` off by 49 B (70,410 claimed, 70,361 actual).

## Recommendation

Fix D1 (one-line reload deps + H4b/H8b re-verify), then ship
to merge queue with Phases 10–11; production promotion and
the batched phone test remain parent/user decisions. No
boundary rework needed.
