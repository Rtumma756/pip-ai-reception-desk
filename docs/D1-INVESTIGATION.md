# D1 investigation — phantom / duplicate tickets (Phase 6 UAT)

**Date:** 2026-12-11 (EST; runs ~04:25–04:46 UTC).
**Verdict: NOT A PRODUCT DEFECT — no code fix, no new Preview.**
D1 as filed ("3 tap-only calls leave 6 tickets") does not reproduce.
The phantoms are genuine tickets from genuine call-runs the UAT
session/profile performed outside the three calls in the stated repro.
Forcing a code fix (e.g. deduping by caller, reusing ticket numbers)
would destroy real records and is explicitly NOT done.

**Merge status:** D1 does not block the merge as a defect. The merge
still waits on the standing items: the user's phone test (real voice /
iOS push-to-talk — his, not ours) and the Phase 6 live-browser UAT
condition (QA-REPORT-PHASE6-INDEPENDENT.md §9), which the D1 UAT
itself was part of.

## The UAT report (Dec 10, 11:16–11:19 p.m. EST, cloud browser)

After clearing saved tickets to 0, three tap-only calls — Maya rebook,
Sam cancel, Jordan decline+callback — allegedly left 6 tickets
(1 Open, 2 Scheduled, 2 Resolved, 1 Cancelled):
- (a) PIP-1001 Jordan Lee, Resolved, "Confirmed — see you Thursday",
  11:16 PM, appeared during Maya's call; also present on first load
  before the clear.
- (b) PIP-1003 Sam Rivera, Resolved, "Confirmed — see you Thursday",
  beside PIP-1004 Sam Rivera, Cancelled, from a single cancel-only
  Sam call.
- (c) PIP-1006 Sam Rivera, "Call in progress — intake", after
  Jordan's callback was scheduled.
- The same session's later export pair held **7** tickets
  (PIP-1001–PIP-1007); an earlier pair held 6 — the count **grew
  during the session**, i.e. tickets were filed outside the stated
  three calls.

## Root cause

**One ticket per call-run that gets past the first choice — nothing
else files a ticket.** The invariant is airtight in code
(`app/demo.tsx`):

- `persistTicket` is the only ticket creator. It claims a number
  only when `filedIdRef.current` is null, then updates that ticket
  in place on every later choice. Its only call sites are `choose()`
  (per tap), `decline()`, and `appendCallerUtterance()` (in-place
  update only — it checks `filedIdRef.current` first).
- `filedIdRef.current` is nulled in exactly two places: `start()`
  (Answer / "Run it again" / "Replay call") and `decline()`.
  Nothing else — no effect, no timer, no voice callback — files.
- There is **no seed data**: `loadTickets()` returns `[]` on an
  empty store; a fresh profile loads 0 tickets (proven, below).
- `clearTicketStore()` removes both `pip-tickets-v1` and
  `pip-ticket-counter-v1`; the clear was proven to wipe everything
  with no resurrection (Phase B below).
- The only other writers to the store are `scheduleCallback` and
  `updateTicketFields`, both load-then-update-in-place by id.
  No other file touches the ticket store (verified by grep).

So a second ticket for "one call" requires an intervening
`start()` / `decline()` — i.e. a **new call-run**. Each phantom
maps to exactly one such run:

- (a) PIP-1001 Jordan Resolved = a **completed Jordan call**
  (beat 5, non-cancel branch). It was already on first load, so it
  was filed by a call-run in that browser profile before the clear
  (the profile had visited this Preview origin before, or the
  tester ran Jordan earlier in the session). No code path can file
  a Jordan ticket while the scenario is Maya.
- (b) PIP-1003 Sam Resolved + PIP-1004 Sam Cancelled = a Sam
  **reschedule run to completion** ("Run it again") followed by a
  Sam **cancel run**. Reproduced exactly (R1 below).
- (c) PIP-1006 Sam "Call in progress — intake" = a Sam run
  abandoned after its first choice (beat-1 rows), e.g. a mid-call
  "Replay call" restart or an abandoned re-run. Reproduced exactly
  (R2 below).

## Reproduction (local `next start`, headless Chromium, tap-only)

Probe: `/home/hatch/pip-qa-d1/repro.mjs` (log `repro.log`).

- **Phase A (fresh profile):** clear (no-op) → Maya rebook → Sam
  cancel → Jordan decline+callback = **exactly 3 tickets**:
  PIP-1001 Maya Resolved "Confirmed — see you Thursday",
  PIP-1002 Sam Cancelled, PIP-1003 Jordan Scheduled. No phantoms.
- **Phase B (leftover, then clear):** a full Jordan call filed
  PIP-1001 Jordan Resolved; UI clear → 0 tickets, counter gone;
  same 3 calls = **exactly 3 fresh tickets** (new timestamps,
  PIP-1001/1002/1003). The cleared ticket did **not** reappear.
- **R1 (re-run):** Sam reschedule to completion → "Run it again"
  → Sam cancel = PIP-1001 Sam Resolved + PIP-1002 Sam Cancelled
  — D1(b)'s exact signature, from two call-runs.
- **R2 (mid-call replay):** Sam 1 chip → "Replay call" → 1 chip
  = two Sam "Call in progress — intake" tickets — D1(c)'s
  signature, from a restart.
- **R3 (abandon mid-call):** Maya 1 chip → "Try another scenario"
  → Jordan Decline = Maya intake + Jordan Open — a partial call
  keeps its ticket, by design ("nothing falls through the cracks").

Two probe bugs found and fixed along the way (probe, not product):
the scenario picker must be clicked via `.scenario-card` — a hero
mood button ("Empathetic — A missed appointment") also matches the
name "Missed appointment" and misdirects a role-based click.

## Regression

Builder probe (`/home/hatch/pip-qa-d1/builder-probe.mjs`, the
Phase 6 62-check suite, re-pointed at the local build):
**62/62 PASS** — unchanged code, no regressions. `npm run build`
green, `npm run lint` unchanged (0 errors, 6 pre-existing warnings).

## Independent verification

A separate verifier agent wrote its own fresh probe from the spec
(`/home/hatch/pip-qa-d1-verify/probe.js`, `probe2.js`) and ran the
repro twice against the same local build: **exactly 3 tickets both
times** (PIP-1001 Maya Resolved, PIP-1002 Sam Cancelled, PIP-1003
Jordan Scheduled); replay path confirmed one ticket per run
(reschedule pair PIP-1004 Resolved + PIP-1005 Cancelled after
"Run it again"); 0 page errors. Claim confirmed.

Verifier observations (not defects):
- Mid-verification the local `.next` was rebuilt and the 3101
  server restarted by another process; the stale window 404'd a
  chunk until the restart completed. Environment, not product.
- After Jordan Decline + callback, there is no "Try another
  scenario" button — the declined view offers "Back to incoming
  call" only. That is the designed path back to the picker, but a
  UAT operator expecting a scenario button here can get confused
  (reloads / re-clicks). It files no tickets.

## What was NOT changed

No product code was modified (git status clean apart from
pre-existing untracked QA reports). No fix commit, no new Preview
(the Phase 6 Preview `dpl_22BsvBrqYk43pfiAJcv4Eeadyu8y` already
serves this exact code — page chunk byte-identical per the
independent QA report), no merge. Re-file hint rule, matcher
behaviour, and Phase 6 voice-capture behaviour untouched.

## Concurrent work found in the tree (not mine — flagging, not testing)

While this investigation ran, **uncommitted changes appeared in the
working tree** (`app/demo.tsx`, `app/business.tsx`) that I did not
make and did not test. They were absent at the start of this round
(`git status` clean apart from untracked QA reports) and present
afterwards, so another agent is working a D1 fix in parallel.

What the diff does:
- `persistTicket` gains a scenario-mismatch guard ("Fix round
  (Defect 1)"): if the stored record under `filedIdRef`'s id belongs
  to a different scenario than the current call, claim a fresh
  number instead of overwriting in place.
- `ticketMatches` gains preferred time + every transcript turn's
  text ("Fix round (Defect 3)"): tap-only words become searchable.

Assessment: the guard addresses a **real but different hazard** —
a cross-tab / restored-page stale ref can make one call overwrite
another scenario's ticket in place (e.g. tab A files PIP-1001
Maya, tab B clears and files PIP-1001 Jordan, tab A's next tap
overwrites PIP-1001 with Maya's rows). That hazard produces
*changed / flipped* tickets, not *extra* tickets, so it does not
explain D1's 6-from-3 inflation, and in the single-tab UI
`start()` / `decline()` always null the ref before any persist.
The search change addresses a search gap, not D1. The parent
should reconcile this parallel work (keep / test / ship / revert)
separately — **my no-defect verdict above is about HEAD as
committed (`87ee2f2`)**, and I have not verified the uncommitted
changes.

## Recommendation

Close D1 as **not a defect** (UAT-session accounting, not a filing
bug). Do not change the filing logic: one ticket per call-run is
the correct invariant, and the inbox already shows abandoned /
re-run tickets honestly as separate records. If the tester wants
the UAT repeated cleanly, the exact repro is: fresh profile (or
"Clear saved tickets" → 0) → Maya rebook → Sam cancel → Jordan
decline+callback, tapping reply chips only and not touching
"Run it again" / "Replay call" — expected result is exactly 3
tickets (Maya Resolved, Sam Cancelled, Jordan Scheduled).
