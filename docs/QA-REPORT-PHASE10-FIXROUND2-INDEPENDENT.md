# PIP Phase 10 fix round 2 — independent re-QA report

Date: 2026-12-12. Re-QA branch `pip-phase10-fixround2-qa` from
`pip-phase10` @ `057f5ca` (fix `320d831`), own worktree
`~/workspace/pip-phase10-fixround2-qa-wt`. I did not build Phase 10
or either fix round and did not modify app code; additions are this
report, the prior independent/adversarial probes carried over
unchanged from `pip-phase10-fixround-qa` (`766def5`) so they re-run
against the fix, and my new fresh-sequence probe
`scripts/verify-phase10-fixround2-independent.mjs`.

**Verdict: CONDITIONAL SHIP.** F1 is genuinely fixed — every builder
claim reproduced exactly, and my fresh sequences (triple overlay
actions, overlay then completing the main call flow, Maya/Jordan
mid-flow overlay then finishing booking, staff decision mid-call
then a second overlay, reload mid-sequence, two-tab overlay
actions) pass 52/52 with per-step invariants: filed lifecycle
tickets never carry caller "—", board summary = Command Center =
ticket states (late-pending queue), ids unique, no duplicate or
orphan lifecycle ticket per caller/state-class, needs-human
preserved. No double-booking, no lost staff decision, no lost
needs-human flag anywhere. One new LOW finding (G1): a beyond-grace
late decision stays queued after the caller then cancels in the
main flow — stale but harmless (staff override on it neither
resurrects the caller nor disturbs the backfill booking). That is
not an F1 recurrence and does not block merge sequencing by the
parent; fix it in a later phase. Production untouched; matcher
frozen. This was Phase 10 fix cycle 2 verification and it passes —
no loop escalation needed.

## How verified

- **Local production build, headless** (`npm ci`, `next build`
  clean, `next start` :3203), stubbed SpeechRecognition stated
  plainly — real mic/voice and the batched phone test at the end of
  Phases 10–14 remain parent/user gates. Headless voice = stubbed
  SR throughout.
- **Preview** `https://pip-ai-reception-desk-o4u3em47j-rtumma756.vercel.app`
  (`dpl_2Caf8LJ9i19bu85NFneQg5hrFrMg`): curl HTTP 200, lifecycle
  section + simulated-reminder labels present in served HTML.
  Chromium egress to the Preview fails in this VM
  (`ERR_TUNNEL_CONNECTION_FAILED`, same as builder and both prior
  QA rounds), so probe evidence is the local build of the
  identical commit.
- **Production untouched:** no production deploy, no alias move,
  never re-pinned to `dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`. Only
  reads (Preview curl) and local build/probes.
- Builder claims reproduced exactly, all exit 0, zero console
  errors: adversarial probe **40/40** (was 36/40; S5e/S5f/S10a/S10b
  now pass), fix-round-2 probe **26/26**, independent probe
  **91/91**, fix-round probe **12/12**, `verify-phase10` **70/70**.
- Regression spot re-run green: whitelist **630/630** (wrong
  commits 0/478, clear 134/134), phase9 **57/57**, merge **20/20**.
  CSV/JSON real downloads and 390/834/1440 zero overflow covered in
  both the independent probe (P2–P4/R3) and my fresh probe (T11).
  Build clean; lint 0 errors, 7 pre-existing warnings. Matcher
  diff `34e6272..057f5ca -- app/matcher.tsx` is empty (0 bytes).
  File sizes as claimed: demo 91,393 B, lifecycle 86,974 B (both
  ≤ 92,160 B cap).

## Fresh-sequence results (my probe, 52/52)

Fresh browser context per section; invariants asserted after every
step, not just at the end:

- **T1 triple late→confirm→late (+4th):** late25 → confirm → late5
  ends within-grace + confirmed, queue 0, exactly 2 tickets, caller
  Sam Rivera throughout; a 4th action late25 re-queues the decision
  on the same late ticket, confirm kept, still 2 tickets.
- **T2 triple confirm→change→late:** all three actions kept as
  separate tickets; change and late both needs-human; caller
  intact; queue = 1 = ticket states.
- **T3 overlay then main-flow cancel:** late25 → Sam cancels in the
  main flow: Fri 11:00 freed, Elena backfill offer filed, caller
  intact, no duplicate lifecycle ticket. (Stale pending decision:
  see G1.)
- **T4 overlay then main-flow move:** late5 → Sam moves to Thursday
  morning: Fri 11:00 offered to Elena, Sam rebooked, within-grace
  ticket caller intact, queue 0.
- **T5 confirm+change then main-flow cancel:** both overlay tickets
  survive call finish (change still open needs-human), backfill
  offer filed, no clobbering by the main-flow finish.
- **T6 Maya mid-flow overlay then booking:** late25 before identity/
  booking → Maya completes the missed-appointment booking (Thu
  a.m. board holder), decision still queued with caller Maya Patel,
  needs-human true.
- **T7 Jordan mid-flow overlay then booking:** change → late5 after
  slot choice → Jordan finishes booking; change needs-human and
  within-grace tickets both survive the booking finish.
- **T8 staff decision mid-call, then second overlay:** (a) late25 →
  staff override while Sam still in call → confirm: queue 0,
  confirm kept; the resolved override state is superseded on the
  call ticket but retained in the ticket timeline
  (`late-staff-decision`, `late-decision`, `appointment-confirmed`)
  and the appointment stays `checked-in-late` with the override
  note — judged acceptable, not a defect. Then late25 again files a
  fresh queued decision, confirm kept. (b) late25 → staff rebook
  mid-call → confirm: no pending decision, confirm kept, Elena
  offer filed.
- **T9 reload mid-sequence:** late25 + confirm → reload: both
  tickets persist, queue 1; new Sam call late5 updates the same
  late ticket to within-grace, confirm kept, no duplicate. (The
  new in-progress call ticket shows caller "—" with no lifecycle
  kind — the normal pre-identity state, not the F1 defect.)
- **T10 two-tab overlay actions:** tab 1 late25; tab 2 Sam confirm
  syncs to tab 1 with the decision still queued; tab 1 late5 then
  shows within-grace + confirmed in both tabs, single late ticket.
- **T11 downloads/overflow after triple overlay:** CSV/JSON exports
  and real downloads carry Sam's rows with lateMinutes 25 and no
  caller-"—" lifecycle row; 390/834/1440 zero overflow.
- **T12 stale-decision characterization (G1):** late25 → main-flow
  cancel → Elena accepts backfill → staff override on the stale
  decision: Elena's booking undisturbed, Sam not resurrected, queue
  clears.
- Zero console errors across all contexts.

## Defects

### G1 — LOW: beyond-grace late decision stays queued after main-flow cancel (T3/T12)

Sequence: Sam in-call late 25 (decision queued, needs-human) → back
to call → completes main flow cancelling the appointment. The late
ticket's status becomes "Cancelled" but lifecycleState stays "Staff
decision pending", needs-human stays true, and the board/Command
Center still count 1 late decision pending with override/rebook/
waitlist buttons live for an appointment that no longer exists.
Queue, summaries and ticket state agree with each other (no F1-style
silent loss — the opposite: a moot decision remains visible), and
acting on it is harmless: override resolves the ticket without
resurrecting Sam or disturbing Elena's backfill offer/booking
(verified both before and after Elena accepts). Fix direction
(later phase, builder's call): when the main flow cancels/moves an
appointment that has a pending late decision, resolve/withdraw that
decision (e.g. state "Appointment cancelled — decision no longer
needed") and drop it from the queue. A change-requested ticket
likewise stays open needs-human after a main-flow cancel (T5) —
staff-visible follow-up, judged acceptable, but the same tidy-up
could mark it superseded.

No other defects. In particular, no F1 recurrence in any ordering
tested, including triples, staff-decision interleavings, reload and
two-tab paths the builder probe did not cover.

## Recommendation

CONDITIONAL SHIP: merge sequencing by parent may proceed; carry G1
(LOW) into a later phase's fix list rather than another Phase 10
fix cycle. The one batched phone test at the end of Phases 10–14
remains the final gate, per user decision.
