# PIP Phase 10 fix round — independent re-QA report

Date: 2026-12-12. Re-QA branch `pip-phase10-fixround-qa` from
`pip-phase10` @ `2ed6bf9`, own worktree
`~/workspace/pip-phase10-fixround-qa-wt`. I did not build Phase 10
or its fix round and did not modify app code; additions are this
report, `scripts/verify-phase10-independent.mjs` (carried over
unchanged from `pip-phase10-qa` so the original probe re-runs
against the fix), and my new adversarial probe
`scripts/verify-phase10-fixround-independent.mjs`.

**Verdict: NO-SHIP (one more small fix round before merge).**
All nine original defects D1–D9 are genuinely fixed — every
builder claim reproduced, and 36/40 of my fresh adversarial
checks pass, including three-slots/two-waiters, decline chains,
expiry-vs-leave, accept-after-reset, legacy double-offer guards,
barrier/fee in both orders, and stale-reminder counts. The one
failure is a new-found defect in the same family as D3: a second
in-call overlay action overwrites the call ticket's caller and
lifecycle state, so a beyond-grace late staff decision silently
leaves the staff queue (needs-human flag survives; the decision
itself does not). No double-booking, no orphan offer ticket, no
lost needs-human flag anywhere. Production untouched; matcher
frozen.

## How verified

- **Local production build, headless** (`npm ci`, `next build`
  clean, `next start` :3201), stubbed SpeechRecognition stated
  plainly — real mic/voice and the batched phone test remain
  parent/user gates. Headless voice = stubbed SR throughout.
- **Preview** `https://pip-ai-reception-desk-6b60ci91q-rtumma756.vercel.app`
  (`dpl_ELP7kftzfv6ernrdPH7fym3KcCew`): curl HTTP 200, lifecycle
  section + simulated-reminder labels present in served HTML.
  Chromium egress to the Preview fails in this VM
  (`ERR_TUNNEL_CONNECTION_FAILED`, same as builder and first QA),
  so probe evidence is the local build of the identical commit.
- **Production untouched:** no production deploy, no alias move,
  never re-pinned to `dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`. Only
  reads (Preview curl) and local build/probes.
- Builder claims reproduced exactly: independent probe
  **91/91**, fix-round probe **12/12**, `verify-phase10`
  **70/70**, all exit 0, zero console errors.
- **E6 conditional judged sound.** E6 (accept-both) only runs if
  Elena holds >1 pending offer; E5 now proves she holds exactly
  1 (Friday 9:30) after the original D1 sequence, so dual offers
  are unreachable through the UI and the 91 count is honest, not
  a weakened probe. The accept guard behind it is also real
  under manipulated legacy state — builder fix-round probe
  (injected second pending offer; second accept refused) plus my
  S9 variants below: accepting the *second* legacy offer,
  accepting with the waitlist entry already left, and a
  duplicate-entry second accept after already booking are all
  refused/expired with the slot passing on and exactly one
  booking. Double-accept is both unreachable and guarded.
- Regression spot re-run green: whitelist **630/630** (wrong
  commits 0/478, clear 134/134), phase9 **57/57**, merge
  **20/20**. Multi-call integrity, CSV/JSON downloads,
  390/834/1440 zero overflow and zero console errors are covered
  inside the re-run independent probe (N3/P2/P3/P7/R3/Z1, all
  pass). Build clean; lint 0 errors, 7 pre-existing warnings.
  Matcher diff `34e6272..2ed6bf9 -- app/matcher.tsx` is empty
  (0 bytes). App/voice files ≤ 92,160 B (lifecycle 81,772;
  demo 91,046; hero 27,158; matcher 16,532; no app/voice file
  over cap — the two oversize GIFs in `public/` are Phase 1
  assets, untouched by Phase 10).

## Adversarial results (my probe, 36/40)

Fresh sequences around the fixes, fresh browser context per
section; any double-booking, orphan ticket, lost needs-human or
dishonest label counted as a defect:

- **S1 three slots freeing, two waiters (6/6):** Elena and Chris
  take one offer each, third slot rests open; Elena's decline
  does not re-offer while Chris holds one; Chris's decline
  passes to Elena; staff offer skips the pending holder; both
  accept to exactly one booking each, later slots freed once,
  no orphan pending-offer ticket.
- **S2 expiry vs leaving, both orders (4/4):** holder leaving
  withdraws and passes the offer (expiry button gone); expiry
  then ex-holder leaving leaves Chris's offer intact; accept
  after the other left books once.
- **S3 accept after reset (2/2):** no accept buttons, seed
  restored, offer ticket withdrawn; an injected stale pending
  offer on Sam's re-booked slot is refused in words, Sam kept,
  Elena not double-booked.
- **S4 staff-cancel preference mismatch + decline chain (5/5):**
  Thursday slot auto-offers Elena despite her Friday-morning
  preference; declines chain Elena → Chris → Zara (joined #3);
  all-declined rests open with order kept; staff fresh-round
  returns to Elena; her accept chains Fri 1:30 to Chris.
- **S5 duplicate late, board + in-call (4/6):** board25 →
  in-call25 → board8 → board25 → override is one ticket
  throughout with correct human flag/queue (S5a–c); in-call25 →
  board25 also one ticket (S5d). **S5e/S5f fail** — see defect.
- **S6 barrier/fee both orders (3/3):** fee → barrier → rebook,
  unwell → fee → waitlist, and barrier → fee → barrier-change
  all retain needs-human, barrier, fee-review words and Priya
  routing; no amount invented; single waiter entry.
- **S7 reset with pending offer, then Sam cancels (3/3):** Sam
  call-cancel offer withdrawn by reset; post-reset Sam reminder
  cancel files exactly one new pending offer; accept books once
  and chains to Chris.
- **S8 stale reminder counts after answering (4/4):** confirm
  Nadia (2 pending), queue + staff-cancel Tom (his reminder goes
  stale, still 2 actionable), cancel Grace (1), confirm Sam
  (0) — board summary = Command Center at every step.
- **S9 legacy double-offer guards (4/4):** injected dual offers,
  accept-second, entry-already-left, and duplicate-entry
  already-booked variants all end with one booking, one pending
  offer to the next waiter, no double-book. (Ordering note, not
  a defect: when accepting expires a second legacy offer, the
  chain-freed later slot is offered before the expired offer's
  slot re-offers, so Chris may hold the later slot while the
  earlier rests open for staff offer — fair, single-pending,
  honestly labelled.)
- **S10 second overlay after beyond-grace late (0/2):** fails —
  see defect.
- Zero console errors across all contexts.

## Defect

### F1 — MEDIUM: second in-call overlay action overwrites the call ticket; late staff decision leaves the queue (S5e, S5f, S10a, S10b)

Sequence A: Sam in-call "running late" → "About 25 minutes"
(beyond grace: ticket caller Sam Rivera, lifecycleKind `late`,
"Staff decision pending", needs-human, queue count 1) → back to
call → board reports Sam 25 late (correctly updates the same
ticket) → in-call "running late" → "About 5 minutes". Expected:
same ticket updated within-grace, caller preserved, honest
status. Actual: the one ticket's caller becomes "—", status
stays "Open — late arrival, staff decision" while state reads
"Within grace (simulated)" and needs-human is false — identity
corrupted and status/state contradict each other in the inbox.

Sequence B: Sam in-call late 25 (as above) → back to call →
"Confirm my appointment" → "Yes, I'll be there". Actual: ticket
caller becomes "—", lifecycleKind/state overwritten to
confirm/"Confirmed on the call", late-decisions-pending summary
drops 1 → 0 and the staff-decision queue row disappears, even
though status still reads "Open — late arrival, staff
decision" and needs-human stays true. The front desk's pending
decision is silently gone from every queue/count that derives
from lifecycle state; only the contradictory status text
remains. "I need to change it" after late-25 behaves the same
(change state overwrites the late decision).

Root cause (code-read): overlay choices persist onto the single
call ticket via `finish()` in `app/lifecycle.tsx`; only the
beyond-grace late path passes caller-carrying rows, and the D3
existing-ticket lookup only matches board-filed
(`scenario === "Appointment lifecycle (simulated)"`) late
tickets — a second overlay action on an in-call-filed ticket
re-files early-beat rows (caller "—") and overwrites
lifecycleKind/lifecycleState. Board ↔ in-call dedupe (S5a–d)
works; in-call ↔ in-call does not. Early-beat caller "—" on a
*first* overlay action is the call ticket's normal pre-identity
state and is not the defect; overwriting an already-identified
ticket and dropping a pending staff decision is.

Fix direction (builder's call): when an overlay action lands on
a call ticket that already carries a lifecycle state (or an
identified caller), update/merge instead of overwriting — e.g.
extend the D3 lookup to the call's own late ticket, preserve
caller/status on within-grace re-report, and never let
confirm/change erase a pending late decision (keep it queued,
or file the second action without clobbering kind/state). Add
S5e/S10 sequences to the fix-round probe. No matcher change
needed.

## Recommendation

One scoped fix round for F1, re-QA with this adversarial probe
(must go 40/40) + independent 91/91 + fix-round 12/12 +
`verify-phase10` 70/70 + regression spot, then merge sequencing
by parent. D1–D9 need no further work. The one batched phone
test at the end of Phases 10–14 remains the final gate, per user
decision.
