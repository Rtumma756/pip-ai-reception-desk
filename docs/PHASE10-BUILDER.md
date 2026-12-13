# PIP Phase 10 — builder report

Branch `pip-phase10` (worktree `~/workspace/pip-phase10-wt`), from
`pip-wholesome-merge` @ `34e6272`. Spec: `docs/PHASE10.md`
(spec-first, roadmap wording verbatim, no deviations beyond the
two notes at its end: fee-review is a ticketed human review with
no amount; offer expiry runs on a labelled simulated clock).
Production untouched: no production deploy, no alias move, never
re-pinned to `dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`. Preview only via
`scripts/deploy-vercel.mjs`. Matcher frozen:
`git diff 34e6272 -- app/matcher.tsx` is empty; new voice beats
commit only on exact chip label/reply text.

## Scope delivered vs roadmap

- **Confirm-appointment flow** — in-call overlay chip "Confirm my
  appointment" (beside Phase 9 safety chips, beat never moves,
  voice capture + talk timer are the call's own): booked-slot ask
  (dynamic `tts:` exact text), "Yes, I'll be there" → board
  confirmed + timeline event, "What should I bring?" → Phase 9
  FAQ answer from settings, "I need to change it" → needs-human
  change-request ticket, appointment stays booked until staff
  confirm (line says so), no-booking branch, back-to-call abandon.
- **Simulated reminders inbox** — seeded pending (Nadia, Grace,
  Sam) + queue-from-board; every row labelled "Simulated reminder
  — no real SMS or email was sent". Confirm / reschedule (open-
  slot picker + keep-appointment abandon) / cancel, each filing a
  ticket + timeline + board transition; stale reminders render
  "appointment already changed — no action needed" with no
  buttons; answered reminders render outcomes (double-tap safe).
- **Waitlist + backfill** — fair-order join (duplicate refused,
  leave one tap), offer on any freed slot (Sam cancel/move,
  reminder cancel/reschedule, staff board cancel, chain-freed
  later appointment), preference-matched automatic offers + staff
  offer-again, 15-simulated-minute expiry (labelled clock button),
  decline keeps position and passes to next, keep-later-
  appointment-until-accepted stated on the offer and honoured —
  accepting frees the later slot and offers it to the next in
  line. Stale accept refused in words, offer expires.
- **Late-arrival** — stated grace rule from business settings
  (`lateGraceMinutes`, default 10, editable): in-call "I'm
  running late" overlay (5/10/25-minute chips, exact-text voice)
  + board report buttons; within grace → check-in wording +
  ticket; beyond → staff-decision ticket (needs human, Priya —
  Reception, `lateMinutes`); staff queue override (see anyway) /
  rebook / waitlist, each updating ticket + board + timeline.
  PIP never decides beyond-grace itself.
- **No-show follow-up queue** — seeded Ruth Adler + mark-no-show
  from board (slot time passed, no backfill, board says so);
  simulated-outreach panel, barrier chips (Transport / Work or
  school / Forgot / Feeling unwell → needs-human Nurse Alex, no
  advice / Cost concern / Other / Prefer not to say), rebook
  picker, join waitlist, fee-review link (needs-human ticket,
  "staff decide; PIP doesn't decide or charge", no amount),
  decline follow-up closes with no repeat contact.
- **Seeded shared schedule board** — `pip-lifecycle-v1` store,
  synthetic seed labelled as sample; scenario bookings land on
  the board (first holder wins, extra demo tickets referencing a
  held slot flagged "also referenced by N demo tickets — staff
  review", never silently double-booked); Sam cancel/move frees
  Fri 11:00 into backfill; summary strip + Command Center panel
  derive from the same store; two-tab `storage` sync for board
  and tickets; persistence across reload; `?fresh=1` / Clear /
  Reset restore the sample day.
- **Sync** — new ticket fields `lifecycleKind`,
  `appointmentLabel`, `lifecycleState`, `barrier`, `lateMinutes`:
  ticket panel rows, inbox lifecycle line, search, CSV columns +
  JSON keys, timeline events, hero activity via ticket store.
- **Voice** — 6 fixed lines × 3 Kokoro voices
  (`scripts/gen-voices-phase10.py`, 18/18 generated, 29,997–
  63,981 B each, speak text = on-screen text): confirm-done /
  confirm-none / confirm-change / late-ask / late-within /
  late-beyond. Dynamic confirm-ask + bring answer via `tts:`.

## Files

New `app/lifecycle.tsx` 66,201 B (store, transitions, section UI,
overlay hook — demo.tsx had ~4 KB headroom). `app/demo.tsx`
91,046 B (cap 92,160; outcome copy moved verbatim to
`app/scenarios.tsx` 20,036 B to fit wiring). `app/business.tsx`
60,568 B, `app/panels.tsx` 9,690 B, `app/globals.css` 58,400 B.
All files under the 92,160 B cap.

## Self-test (local production build, headless, stubbed SR)

Build clean; lint 0 errors (7 pre-existing warnings).

- `scripts/verify-phase10.mjs`: **70/70** — seed/labels/CC
  summary; confirm-none + abandon files nothing; reminder
  confirm/reschedule-abandon/reschedule/cancel + stale + double-
  tap; backfill fair order, keep-later, decline-keeps-place,
  expiry, offer-again, accept chain; waitlist join/duplicate/
  leave; confirm overlay voice clarify on non-whitelist +
  exact-chip confirm; late voice beyond grace + staff override;
  Sam cancel → offer → accept; board late within/beyond →
  rebook/waitlist; no-show barrier/fee-review/rebook/unwell/
  decline; change-request overlay; board shared-resource flag;
  ticket-id uniqueness (18 tickets); search; CSV/JSON content +
  real downloads; persistence; two-tab sync; Kokoro ×3 presence/
  sizes; 1440/834/390 zero overflow; zero console errors.
- Regression: verify-whitelist **630/630**; verify-phase9
  **57/57**; verify-phase9-fixround **20/20**; verify-rebrand
  **39/39**; verify-rebrand-fixround **26/26**; verify-merge
  **20/20**.
- Three old probes updated for legitimate Phase 10 behaviour
  (assertions unchanged in substance): rebrand reply-chip scan
  scoped to `.choices` (new Confirm chip shares `.chip`);
  rebrand-fixround ticket count 4 → 4 scenario + 1 backfill
  offer (Sam's cancel now files Elena's offer ticket);
  phase9 Sam-ticket lookup by caller instead of last-ticket
  (backfill ticket files after Sam's cancel).

## Preview

Preview deployed (one attempt, ~15 min upload):
https://pip-ai-reception-desk-pqs7hrxph-rtumma756.vercel.app
(deployment `dpl_BhJ8hTnduhS6X1gY41BVrE74zBx2`, target null,
alias [] — Preview only). Verified serving the Phase 10 build
(HTTP 200, lifecycle section in served HTML via curl). Headless
probe against the Preview URL could not run from this VM
(ERR_TUNNEL_CONNECTION_FAILED in Chromium egress); probe evidence
above is the local production build, stated plainly. Independent
QA should probe the Preview.

Production untouched confirmation: only the Preview deployment
above was created; production alias and
`dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN` were not touched. Headless
voice = stubbed SpeechRecognition; real mic/voice and the
batched phone test remain parent/user gates. Independent QA is
the next step; no merge without parent sequencing.

## Fix round (independent QA NO-SHIP, 2026-12-12)

QA report `docs/QA-REPORT-PHASE10-INDEPENDENT.md` on branch
`pip-phase10-qa` (79/92, defects D1–D9). All 9 fixed on
`pip-phase10`; matcher frozen (diff vs `34e6272` empty),
production untouched, Preview only. Changes in
`app/lifecycle.tsx` (81,772 B) + `app/hero.tsx` (27,158 B);
`app/demo.tsx` unchanged at 91,046 B; spec clarifications in
`docs/PHASE10.md` (D1 fairness choice, D7 reset semantics).

- **D1 HIGH** — one pending offer per person: `maybeOffer` skips
  waiters already holding a pending offer (slot passes to next
  eligible, else rests Open — documented fairness choice);
  accept re-checks entry still waiting + not already booked into
  another offered slot (second accept refused honestly, offer
  expires, slot passes on); accepting expires any other pending
  offer for that person and re-offers its slot; leaving the
  waitlist withdraws a pending offer and passes the slot on.
- **D2** — preference filter removed (preference recorded, not a
  filter): staff-cancel auto-offers to first waiting per spec
  §4; declining a staff-originated offer passes to next waiter.
  Staff "Offer to waitlist" while pending is an honest no-op
  naming the holder, never a duplicate.
- **D3** — duplicate late report (board or in-call, within or
  beyond grace) updates the one unresolved late ticket in place;
  staff decision resolves it fully, no orphan duplicate.
- **D4** — late→waitlist and no-show→waitlist refuse a second
  entry for an existing waiter, naming their position.
- **D5** — barrier + fee-review combine in either order: barrier
  capture never clears needsHuman or drops the fee review; fee
  request never overwrites the barrier; both visible in state,
  outcome and queue row. Rebook/waitlist after fee/unwell keep
  the human flag.
- **D6** — change-request and fee-review route Priya —
  Reception (spec §§1/6); beyond-grace late also Priya;
  feeling unwell still Nurse Alex.
- **D7** — reset withdraws pending offers (ticket resolved +
  timeline note) and pre-reset tickets stop driving the board
  (`resetIgnoredTicketIds`), so reset + a later ticket change
  (incl. the Sam-call-cancel variant) files no duplicate offer.
- **D8** — activity cards label lifecycle-only tickets by actual
  event ("Backfill Offer Pending", "Late Arrival — Staff
  Decision", "Needs Human Review"); no fabricated "Call
  Answered"/"Call Transferred"/"Appointment Booked".
- **D9** — reminders pending counts actionable only (stale
  excluded) in board + Command Center summaries.

Self-test (local production build, headless, stubbed SR):
build clean; lint 0 errors, 7 pre-existing warnings.
Independent QA probe **91/91** — every check passes; the count
is 91 not 92 because E6 (accept-both double-book) is conditional
on Elena holding 2 pending offers, which D1 now prevents, so
that check no longer executes. The double-accept guard itself
is covered by new `scripts/verify-phase10-fixround.mjs`
**12/12** (legacy double-offer accept, second-accept refusal,
Sam-call reset duplicate, no-show duplicate waiter, barrier+fee
both orders, activity labels, stale counts). Builder
`verify-phase10` **70/70** unchanged (no probe edits).
Regression: whitelist **630/630** (wrong commits 0/478, clear
134/134), phase9 **57/57** (first run 56/57 on a resource-load
timeout console error, clean on re-run), phase9-fixround
**20/20**, rebrand **39/39**, rebrand-fixround **26/26**,
merge **20/20**. 390/834/1440 zero overflow, zero console
errors in lifecycle probes. All app/voice files ≤ 92,160 B.

Preview deployed (one completed attempt via
`scripts/deploy-vercel.mjs`; an initial foreground dispatch was
killed by the tool timeout mid-upload and the background run
resumed staged files): https://pip-ai-reception-desk-6b60ci91q-rtumma756.vercel.app
(deployment `dpl_ELP7kftzfv6ernrdPH7fym3KcCew`, target null,
alias [] — Preview only). Verified HTTP 200 with the lifecycle
section in served HTML. Production untouched: no production
deploy, no alias move, never re-pinned to
`dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`. Independent re-QA is the
next step; no merge without parent sequencing.

## Fix round 2 (F1, 2026-12-12)

Independent re-QA verdict NO-SHIP on one new defect F1 (MEDIUM):
a second in-call overlay action overwrote the call ticket — caller
became "—", lifecycleKind/state were clobbered, and a beyond-grace
late staff decision silently left the staff queue/summary while
status still read "Open — late arrival, staff decision" (S5e/S5f,
S10a/S10b). D1–D9 verified fixed; no other defect.

Fix (app/lifecycle.tsx overlay `choose()`, plus two small
app/demo.tsx supports — `filedTicketId` dep and a
`clearStaffStatus` persist flag; matcher untouched, diff empty):

- Every overlay filing now carries the caller's identity rows
  (confirm/change/within-grace previously re-filed early-beat
  rows with caller "—"; beyond-grace already carried identity).
- Late re-report: D3 dedupe extended to in-call-filed tickets —
  an unresolved late ticket for the same person+appointment
  (board- or call-filed, empty-label fallback for pre-booking
  reports) is updated in place; when it IS the call ticket the
  patch is mirrored through persist and a within-grace re-report
  clears the staff-decision staffStatus, so caller, state, status,
  needs-human and queue/summary agree at every step.
- A different second action (confirm/change after late, late
  after confirm/change, confirm↔change) landing while the call
  ticket carries an unresolved lifecycle state files its own
  lifecycle ticket (caller identity, Priya routing, needs-human
  where applicable) and re-files the call ticket with its
  identity rows untouched — neither action overwrites the other,
  and the late staff decision stays queued. Exact repeats
  (confirm→confirm, change→change) update/dedupe, no duplicates.
- Resolved states (staff override etc.) do not block filing on
  the call ticket as before.

Self-test (local production build, headless, stubbed SR): new
`scripts/verify-phase10-fixround2.mjs` **26/26** — all orderings
late→confirm, late→change, late→late (5/10/25 both directions),
confirm→late, change→late, within-grace variants, confirm↔change,
exact repeats, board-mixed, override-then-confirm, and the same
paths for Jordan (booked + pre-booking late) and Maya.
Re-QA adversarial probe **40/40**, independent probe **91/91**,
fix-round probe **12/12**, `verify-phase10` **70/70**, regression
spot whitelist **630/630** (wrong commits 0/478, clear 134/134),
phase9 **57/57**, merge **20/20**; build clean, lint 0 errors
(7 pre-existing warnings), 390/834/1440 zero overflow and zero
console errors (inside independent probe), files ≤ 92,160 B
(demo 91,393; lifecycle 86,974), matcher diff empty.

Preview deployed (one attempt via `scripts/deploy-vercel.mjs`):
https://pip-ai-reception-desk-o4u3em47j-rtumma756.vercel.app
(deployment `dpl_2Caf8LJ9i19bu85NFneQg5hrFrMg`, target null,
alias [] — Preview only). Verified HTTP 200, correct title and
lifecycle section in served HTML after build completed.
Production untouched: no production deploy, no alias move, never
re-pinned to `dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`. Independent
re-QA is the next step; no merge without parent sequencing.
