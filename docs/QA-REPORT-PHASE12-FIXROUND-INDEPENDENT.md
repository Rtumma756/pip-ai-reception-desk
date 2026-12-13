# PIP Phase 12 fix round D1 — independent re-QA report

Date: 2026-12-13. QA branch `pip-phase12-fixround-qa` from
`pip-phase12` @ `5c97df8` (code `14eae41`), own worktree
`~/workspace/pip-phase12-fixround-qa-wt`. No app-code changes by
QA; only this report + `scripts/verify-phase12-independent.mjs`
(copied from the Phase 12 QA branch) +
`scripts/verify-phase12-fixround-independent.mjs` (fresh probe).

**Verdict: SHIP** — D1 is fixed, no new staleness found in a
fresh hunt across every record kind and every close path, no
HIGH/MEDIUM defects. D2/D3 LOW observations from the Phase 12
independent report stand unchanged (untouched, as directed).

Environment: local production build of `5c97df8` (`next build`
clean, lint 0 errors / 7 pre-existing warnings), headless
Chromium, stubbed SpeechRecognition plainly, external routes
aborted. Preview
`https://pip-ai-reception-desk-ajiqun5l1-rtumma756.vercel.app`
(dpl_E3CoVRk5WNPtBsEsu2FTSB4miBv9): HTTP 200 via curl (79,472 B,
admin section in served HTML); Playwright could not reach it
(Chromium `ERR_TUNNEL_CONNECTION_FAILED` — egress proxy), so
probe evidence is the local build of the same commit.
Production untouched: no production deploy, no alias move, never
re-pinned to `dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`. Matcher frozen:
`git diff a0024c8 -- app/matcher.tsx` = 0 bytes. Fix diff audited:
`d4529cd..5c97df8` = one line in `app/lifecycle.tsx`
(reload deps `[tick]` → `[tick, tickets]`, +9 B) + builder probe
+4 cases + builder report. Class audit confirmed by code-read:
lifecycle/clinical/admin sections all reload on `[tick, tickets]`
plus their own store-key `storage` listener; Command Center
strips render the section summaries (`onSummary`); hero activity
and CC ticket counts derive from the ticket store; review queue
and inbox lines derive from tickets. Lifecycle was the only
stale surface and now matches the other two sections.

## Numbers

- Independent probe `verify-phase12-independent.mjs`: **97/97**
  (was 95/97; H4b waitlist board+CC and H8b no-show board counts
  now drop in-session, no reload).
- Builder probe `verify-phase12.mjs`: **88/88**, including the
  4 new D1 generic-resolve count cases
  (waitlist/offer/no-show/reminder).
- Fresh staleness probe
  `verify-phase12-fixround-independent.mjs`: **55/55** (below).
- Regression spot: whitelist **630/630** (wrong commits 0/478,
  clear 134/134), phase11-independent **86/86**. (Builder's
  phase9 57 / merge 20 / phase10-independent 91 not re-run this
  round; the one-line deps change cannot reach them, and the
  Phase 12 independent round ran them green on `d4529cd`.)
- Overflow zero at 390/834/1440; zero console errors in every
  probe. Sizes: lifecycle 91,235 B (builder claim exact), demo
  91,565, admin 70,361, clinical 69,395, business 68,817 — all
  under the 92,160 cap.

## Simulated linked-pending-reminder case — honest

Builder's reminder case attaches a pending reminder to a waitlist
ticket in storage, reloads once, then generic-resolves. Judged
honest: the simulation is disclosed in the probe comment and the
builder report, it does not claim a normal-flow path, and the
reminder count drop can only come from the
`closeLifecycleForTicket` reminder branch (waitlist closure never
touches reminders). Verified independently that in the normal
flow a pending reminder carries **no ticketId** (fresh probe
A9, raw storage), so generic resolve is genuinely not applicable
to it and the branch is defensive. Fresh probe A11 goes further:
the waitlist entry sharing the ticket is retired in storage
first, so resolving moves **only** the reminder count
(board+CC 4→3, waiting unchanged, reminder status `closed`) —
the branch and the reload are isolated. No honesty issue.

## Fresh staleness hunt (55/55)

Every check asserts section/board count **and** Command Center
strip count move together and agree after, in-session with no
reload; hero activity and CC ticket counts asserted where they
carry the event. Relative before/after throughout.

- **Generic Mark-resolved**: waitlist (row + Remove button gone,
  hero/CC resolved update), offer (accept button gone), no-show
  (follow-up row gone, appointment stays no-show/`Closed`),
  late (override button gone), clinical refill (closed-by-staff,
  never approved, hero updates), clinical enquiry (identity-fail;
  close button gone), admin intake/records/contact (closed,
  no waiver/release/payment/update implied). Reminder: N/A in
  normal flow (no ticketId) + simulated linked case above.
- **Queue-action close**: waitlist leave; offer accept (Elena
  accepts earlier slot → her later Fri 1:30 frees and chains to
  Chris: waiting −1, offers/booked/open net-hold, board+CC track
  exactly, hero Backfill Accepted), offer decline with no next
  waiter (offers drop), offer expiry chain across two fresh
  waiters (board+CC track storage at every step, drop on
  exhaust); no-show decline; late override; reminder confirm
  and reminder cancel (booked −1/open +1); clinical pharmacy
  answered, refill clinician-approved; admin waiver approved,
  contact applied, records declined.
- **Two-tab close** (close in tab 2, assert tab 1, no reload):
  waitlist generic, reminder queue-confirm, late queue-override,
  no-show generic, offer queue-accept (chain semantics tracked
  in tab 1), clinical pharmacy generic, clinical enquiry
  generic, admin intake generic.
- **Reverse filing** (file in tab 2, assert tab 1 counts):
  waitlist join (board+CC+hero+CC total), reminder queue
  (storage-only, no ticket — tab 1 still updates via the store
  listener), late report, no-show mark, offer creation, admin
  intake filed on a tab-2 call, clinical refill filed on a
  tab-2 call (hero cards update in tab 1).
- Note: my first fresh-probe run flagged offer-accept as
  "offers/booked didn't drop" — that was a probe expectation
  error, not app staleness: accepting frees the waiter's later
  slot and chains a new offer, so the counts correctly net-hold
  while waiting drops. Assertions were corrected to the chain
  semantics (verified against storage: chained offer patient +
  slot) and the probe re-run clean 55/55.

## Boundary / downloads spot

- Zero card/CVC/CVV/expiry/bank/password/health-card/OHIP-number
  inputs in the whole DOM; admin-section amounts exactly the
  sample schedule {$25,$30,$40,$75} at seed. Amounts-from-settings
  re-verified in the re-run probes (independent: all four fees
  changed to $61/$62/$63/$64 follow everywhere; builder: $55
  missed-fee follows display/quote/ticket).
- Real CSV + JSON downloads parsed: CSV carries admin columns
  and closed-by-staff rows; JSON length = ticket count with
  admin/clinical fields on every record.

## Defects

- None new. No HIGH, no MEDIUM, no new LOW.
- Carried from Phase 12 independent QA, unchanged and accepted
  for beta: D2 LOW (one open missed-fee record per patient
  blocks the other branches as "duplicate"), D3 LOW (seeded
  records acted on by staff file tickets with `adminFee` null —
  honest, not fabricated).

## Recommendation

SHIP. Merge-queue ready with Phases 10–11; production promotion
and the batched phone test remain parent/user decisions.
