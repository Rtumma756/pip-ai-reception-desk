# PIP Phase 10 — Appointment lifecycle completion

Date: 2026-12-12. Stage: Phase 10, Preview only, branch
`pip-phase10` from `pip-wholesome-merge` @ `34e6272` (independent QA
SHIP). Do not touch production or any production alias; never re-pin
`dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`. Parent sequences independent QA,
UAT, merge, and the one batched phone test at the end (Phases 10–14).

Origin: `docs/WHOLESOME-ROADMAP.md` Phase 10, verbatim scope:
"Confirm-appointment flow; simulated reminders inbox with
confirm/cancel/reschedule response; waitlist join + backfill offer
when a slot frees (cancel/reschedule), fair order, offer expiry,
keep-later-appointment-until-accepted; late-arrival flow (stated
grace rule + staff-decision ticket + override); no-show follow-up
queue (barrier capture, rebook/waitlist, fee-review link). Seeded
schedule board so slots are a shared resource across scenarios
instead of fixed labels."

Brand: PIP — AI Front Desk & Contact Center, white/ice-blue system
(`docs/REBRAND.md`); Maplewood Family Clinic is the sample business.
Everything simulated, localStorage, free, "Simulated" labelling on
every new surface. Reminders are simulated in-app messages — **no
real SMS, email or calls are sent, and the product says so wherever
a reminder appears.**

Boundaries that never move: PIP never triages, diagnoses, advises,
approves prescriptions, or discloses results. A "feeling unwell"
no-show barrier routes to a human; it never draws clinical advice.
Missed-appointment fees are never decided or charged by PIP — the
fee-review link tickets a human decision (Phase 12 owns money).
No real telephony/SMS/email, no health-card numbers, no fake
customers or stats: seeded people are labelled synthetic sample
data, and every count derives from the store.

Matcher: frozen tight whitelist (user, Dec 12). `app/matcher.tsx`
is not modified. New voice beats commit only on the exact chip
label/reply text, which the whitelist already generates for every
choice on offer; anything else clarifies and chips stay primary.

Templates (~/workspace/design-templates/TEMPLATES.md + premium bar):
in-call overlays are P8 call scenes (every state in words, chips +
voice capture + talk timer, same mic as the beats); board / inbox /
queue rows are P5 compact rows under one heading + summary strip
(Dec 7 declutter standard, no stacked chip rows); ticket additions
are P6 labelled rows. Status is always labelled text, never colour
alone. Phone 390px + tablet 834px + desktop 1440px, zero overflow.

## 0. Architecture — a lifecycle store beside the beats

`app/demo.tsx` is 87,875 / 92,160 bytes (per-file deploy cap). New
code lives in `app/lifecycle.tsx` (precedent: `app/safety.tsx`,
`app/review.tsx`): the seeded schedule/waitlist/reminder/offer
store, its pure transitions, the lifecycle section UI, and the
confirm/late overlay definitions. `app/demo.tsx` keeps the call
state machine and decides what an overlay action means for the
current call's ticket; wiring there is kept to a few hundred bytes.

Two stores, one truth per fact:

- **Tickets** (`pip-tickets-v1`, existing): every lifecycle action
  files or updates a ticket, so inbox, detail, timeline, search,
  CSV/JSON export, Command Center and hero activity cards stay in
  sync by construction. New ticket fields (§7) are exported and
  searchable like every Phase 7–9 field.
- **Lifecycle store** (`pip-lifecycle-v1`, new): the shared
  schedule board, waitlist, backfill offers and reminder inbox.
  Every write is read-modify-write from localStorage (never from
  possibly-stale React state), and a `storage` listener reloads it
  when another tab writes — two-tab sync covers the board too.
  `?fresh=1` and "Clear saved tickets" reset it to the seed, so a
  shared link always starts from the same sample day. A "Reset
  simulated schedule" button restores the sample day with honest
  reset semantics (fix round D7): every pending backfill offer is
  withdrawn (ticket resolved with a timeline note — never left
  "Offer pending" with no offer behind it), and tickets that
  existed at reset stay in the inbox unchanged but stop driving
  the board, so a later ticket change cannot re-free a slot or
  file a duplicate offer; new activity re-syncs normally.

The board is a shared resource, derived + seeded:

- Seeded appointments (labelled synthetic): Sam Rivera Fri 11:00
  (his existing scenario appointment), Nadia Hassan Thu 9:00
  (confirmed), Tom Becker Thu 11:30 (late-arrival sample), Grace
  Liu Fri 9:30, Elena Petrova Fri 1:30 p.m. and Chris Novak Mon
  10:00 (the waitlisters' later appointments), Ruth Adler Tue
  10:00 (already no-show, awaiting follow-up). Seeded open slots:
  Wed 9:15, Thu 10:30, Thu 2:00 (the three scenario slots), Thu
  3:30, Fri 10:15.
- Scenario bookings land on the board: a filed ticket holding a
  scenario slot marks that board slot booked by that caller (first
  holder wins). A second demo ticket referencing the same slot is
  shown honestly on the row ("also referenced by N demo tickets —
  staff review"), never silently double-booked. Scripted scenario
  chips are unchanged — the board records, it does not re-script
  the call (existing regression beats stay byte-identical).
- Sam cancelling or moving frees Fri 11:00 on the board and starts
  a backfill offer (§4), exactly like a reminder cancel or a staff
  board cancellation. One freeing path, whoever frees the slot.

## 1. Confirm-appointment flow (in-call overlay)

Entry: **"Confirm my appointment"** chip in the call panel, beside
the Phase 9 safety chips, from call start (never during the
callback-negotiation offer or handoff offer). Overlay scene like
Phase 9 safety: opening it does not move the scenario beat;
closing returns to the exact beat. Voice capture + talk timer are
the call's own (same mic button, same 60 s cap).

- PIP line is dynamic (the caller's booked slot), spoken via the
  exact-text `tts:` path, speak text = on-screen text:
  "You're booked for {slot}. Will you be there? I can also tell
  you what to bring." The slot is the call's own context (Sam's
  Fri 11:00; Maya/Jordan's slot once booked on this call) — no
  patient-specific disclosure beyond the call, so the Phase 9
  identity gate is not bypassed; "My appointment details" remains
  the gated disclosure path.
- No booked appointment on this call yet → fixed Kokoro line
  `confirm-none`: "I don't see a booked appointment on this call
  yet. We can book one together, or staff can check for you."
  Chips: back to call / speak to a person (existing handoff).
- Chips (exact-text voice forms only):
  - **"Yes, I'll be there"** → appointment confirmed on the board
    (when it is a board appointment), timeline event
    "Appointment confirmed (simulated)" on the call ticket,
    `lifecycleKind: "confirm"`, fixed Kokoro line `confirm-done`:
    "Perfect — you're confirmed. A simulated reminder will appear
    in your reminder inbox the day before."
  - **"What should I bring?"** → the Phase 9 FAQ bring answer,
    composed from business settings (single source of truth),
    `tts:` exact text. No ticket change.
  - **"I need to change it"** → change request ticketed for the
    front desk (needs human, routed Priya — Reception); the
    appointment **stays booked until staff confirm the change**,
    and the fixed Kokoro line `confirm-change` says so: "No
    problem — I've ticketed your change request for the front
    desk. Your appointment stays booked until staff confirm the
    change." Executing a cancel/reschedule happens in the
    reminder inbox / board (§§2–3), where no scenario script is
    mid-flight.
  - **"Back to my call"** → overlay closes, beat unchanged,
    nothing filed (mid-flow abandon is always safe).

## 2. Simulated reminders inbox + response handling

Section "Appointment lifecycle (simulated)" below the review
queue. Reminder inbox rows (P5): patient, appointment, message
preview, status as labelled text. Every row carries the honest
label: "Simulated reminder — no real SMS or email was sent."
Seeded pending reminders: Nadia Thu 9:00, Grace Fri 9:30, Sam
Fri 11:00. New bookings confirmed on a call do not fabricate a
sent reminder; the confirm line promises the simulated inbox, and
staff can queue a simulated reminder for any booked board
appointment ("Queue simulated reminder" on the board row).

Responses, each filing/updating a ticket + timeline + board state:

- **Confirm** → appointment `confirmed`, reminder `confirmed`,
  ticket Resolved, outcome "Appointment confirmed from simulated
  reminder", event "Reminder confirmed (simulated)".
- **Reschedule** → inline picker of currently-open board slots
  (plus "Keep my appointment" to abandon with no change).
  Picking one: old slot freed (→ backfill offer §4), new slot
  booked by the patient, reminder `rescheduled`, ticket Scheduled
  with the new slot, events "Reminder reschedule (simulated)"
  naming old → new.
- **Cancel** → appointment `cancelled`, slot freed (→ backfill
  offer), reminder `cancelled`, ticket Cancelled (terminal, same
  semantics as Sam's cancel), event "Reminder cancelled
  (simulated)".
- **Stale reminder** (appointment already cancelled/moved by
  another path): row shows "Appointment already changed — no
  action needed" and response buttons are gone. Acting twice is
  impossible: a resolved reminder renders its outcome, not
  buttons (double-tap safe).

## 3. Seeded schedule board (shared resource)

Board rows (P5): slot, patient or "Open", provider, status label
(Booked / Confirmed / Open / Cancelled / No-show / Checked in
late / Offer pending), source (sample seed / this browser's
tickets / waitlist backfill). Staff actions per row, all
simulated and ticketed: queue simulated reminder (booked rows),
mark cancelled (frees → backfill), mark no-show (→ §6 queue),
report running late (→ §5). Open rows show any pending backfill
offer and its expiry. Summary strip counts derive from the store:
booked, open, waitlist waiting, offers pending, reminders
pending, no-shows awaiting follow-up, late decisions pending.
The same summary appears in the Command Center (one panel,
counts + anchor link), so CC never disagrees with the board.

## 4. Waitlist + backfill

- **Join**: name (synthetic — the form says so, placeholder is a
  sample name) + preference (earliest / morning / afternoon) +
  optional later appointment note. Position is fair order:
  joined sequence, seeds first (Elena Petrova #1, Chris Novak
  #2). Joining files an Open waitlist ticket with position;
  joining twice under the same name is refused in words, no
  duplicate entry. Leaving the waitlist is one tap, ticketed.
- **Offer**: when a slot frees (Sam cancel/move, reminder
  cancel/reschedule, staff board cancel, or a waitlister's later
  appointment freed by accepting), the slot is offered to the
  first waiting person who has not already declined/expired for
  that slot. Preference is recorded on the entry but is **not** a
  filter (fix round D2: the undisclosed preference filter that
  starved non-Friday slots is removed — every source, including
  staff-cancel and decline/expiry chains, offers in the same fair
  order). **One pending offer per person (D1 fairness choice):** a
  waiter who already holds a pending offer is skipped for a newly
  freed slot, which passes to the next eligible waiter; if nobody
  is eligible the slot rests Open with the staff "Offer to
  waitlist" action (clicking it while an offer is pending is an
  honest no-op naming the current holder, never a duplicate). Offer row: slot, offered to, "expires after 15
  simulated minutes", and the keep-later promise in words:
  "{name}'s later appointment ({slot}) stays booked until they
  accept." An offer ticket (Open, Priya — Reception) records it.
- **Accept** → patient moves to the freed slot (board + ticket
  updated, event "Backfill accepted (simulated)"), waitlist
  entry closes, and their later appointment is freed and offered
  to the next in line (chain). Accepting a stale offer (slot no
  longer free) is refused in words and the offer expires. Accept
  re-checks that the entry is still waiting and the person is not
  already booked into another offered slot — a second accept is
  refused honestly, that offer expires and the slot passes on;
  accepting also expires any other pending offer for that person
  and re-offers its slot, so double-booking is impossible.
  Leaving the waitlist likewise withdraws a pending offer and
  passes the slot on.
- **Decline** → offer passes to the next in line; the decliner
  keeps their waitlist position for future slots (fair order is
  not punished for one decline), event recorded.
- **Expiry**: "Simulate 15 minutes passing" advances the
  simulated clock for pending offers — expiry is simulated and
  labelled, never a real timer pretending to be one. Expired
  offers pass to the next in line like declines. When everyone
  waiting has declined/expired for a slot, it rests Open with an
  "Offer to waitlist again" staff action (fresh round).
- Double-tap / repeat actions are no-ops: resolved offers render
  outcomes, not buttons; transitions check current store state.

## 5. Late-arrival handling

Grace rule, stated wherever the flow appears and editable in
business settings (single source of truth, `lateGraceMinutes`,
default 10): "Running up to {n} minutes late? Come in and check
in. Later than that, the front desk decides — PIP tickets it,
staff confirm your options."

- In-call entry: **"I'm running late"** chip beside Confirm.
  Fixed Kokoro line `late-ask`: "Thanks for letting us know
  you're running late. How many minutes away are you?" Chips:
  "About 5 minutes" / "About 10 minutes" / "About 25 minutes" /
  "Back to my call" (exact-text voice forms).
  - Within grace → fixed line `late-within`: "You're within the
    grace period — please come in and check in at the front desk
    when you arrive." Ticket event "Running late — within grace
    (simulated)", board appointment (when linked) "Checked in
    late" expected.
  - Beyond grace → fixed line `late-beyond`: "That's past the
    grace period, so the front desk will decide. I've ticketed
    it for them and they'll confirm your options." Staff-decision
    ticket: needs human, routed Priya — Reception, status
    "Open — late arrival, staff decision", `lateMinutes` on the
    ticket, event "Late arrival — staff decision (simulated)".
- Board path: "Report running late" on Tom Becker's row (8 or 25
  simulated minutes) creates the same records without a call, so
  the staff queue is demoable standalone.
- **Duplicate reports (D3)**: one unresolved late ticket per
  person+appointment — a repeat report (board or in-call, within
  or beyond grace) updates that ticket in place; no second
  staff-decision ticket is filed, so a staff decision resolves it
  fully with no orphan pending duplicate.
- **Staff decision + override** (lifecycle queue): "See anyway
  (override)" / "Rebook to {open slot}" / "Add to waitlist".
  Each updates the ticket (needs-human cleared on decision),
  board state and timeline ("Late decision — staff override
  (simulated)" etc.). PIP never decides beyond-grace itself.

## 6. No-show follow-up queue

Queue rows: patient, missed slot, follow-up state. Seeded: Ruth
Adler (Tue 10:00) awaiting follow-up; staff marking any booked
row no-show adds to the queue (slot does **not** backfill — the
time has passed; the board says so). Follow-up is a simulated
outreach panel per row ("Simulated outreach — no real call or
message was sent"):

- **Barrier capture** chips: Transport / Work or school / Forgot
  / Feeling unwell / Cost concern / Other / Prefer not to say.
  Recorded on ticket + queue row. "Feeling unwell" adds "staff
  will check in" wording and needs-human — no advice, ever.
- **Rebook** → open-slot picker, books + ticket Scheduled.
- **Join waitlist** → waitlist entry at fair-order tail + ticket.
- **Fee-review link** → "Ask staff to review the missed-
  appointment fee": ticket flagged needs human, routed Priya,
  wording "Staff decide whether a fee applies — PIP doesn't
  decide or charge anything (simulated)." No amount is invented.
- **Decline follow-up** → queue row closes, ticket Resolved,
  no repeat contact (honoured, like opt-out).
- Barrier + action can combine (capture first, then act); acting
  without a barrier is allowed and recorded as "not captured".
  Barrier + fee-review combine in either order (D5): capturing a
  barrier after a fee review never clears the fee review or its
  needs-human flag, and requesting a fee review after a barrier
  never overwrites the barrier — both needs stay visible in the
  ticket state/outcome and the queue row. Routing (D6): fee
  review and change requests go to Priya — Reception; feeling
  unwell goes to Nurse Alex.
- **No duplicate waiters (D4)**: late→waitlist and
  no-show→waitlist refuse a second entry for a person already
  waiting, in honest words naming their position.

## 7. Ticket / timeline / search / export / CC sync

New `SavedTicket` fields (absent on older tickets, nothing
fabricated): `lifecycleKind` ("confirm" | "reminder" | "waitlist"
| "backfill" | "late" | "no-show"), `appointmentLabel`,
`lifecycleState` (human-readable state, e.g. "Offer pending —
expires in 15 simulated minutes"), `barrier`, `lateMinutes`.
Ticket panel shows labelled rows when present; inbox rows show a
lifecycle line; search indexes all five plus timeline labels;
CSV gains columns Lifecycle / Appointment / Lifecycle state /
Barrier / Late minutes; JSON gains the same keys (null when
absent). Timeline event types: appointment-confirmed,
reminder-confirmed, reminder-rescheduled, reminder-cancelled,
waitlist-joined, waitlist-left, backfill-offered,
backfill-accepted, backfill-declined, backfill-expired,
late-within-grace, late-staff-decision, late-decision, no-show,
no-show-followup. Command Center gains the lifecycle summary
panel (§3) — reminders pending counts actionable reminders only,
excluding stale ones (D9), so board and Command Center match
what staff can act on. Hero activity cards mirror the ticket
store, labelled by actual event (D8): lifecycle-only tickets
(board/reminder/waitlist/backfill/late/no-show, no call behind
them) never claim "Call Answered"/"Call Transferred"/"Appointment
Booked" — they read e.g. "Backfill Offer Pending", "Late Arrival
— Staff Decision", "Needs Human Review".

## 8. Voice lines (Kokoro ×3, speak text = on-screen text)

Fixed lines, `scripts/gen-voices-phase10.py`, each < 92,160 B:
`confirm-done`, `confirm-none`, `confirm-change`, `late-ask`,
`late-within`, `late-beyond` (wording in §§1, 5). Dynamic lines
(confirm ask with slot, FAQ bring answer) use `tts:` exact text.
Reminder/waitlist/board/queue surfaces are message + staff
surfaces, not call scenes; they are labelled simulated and carry
no spoken line. Every new call scene (confirm, late) reuses the
call's voice capture + talk timer + 60 s cap.

## 9. Negative / alternative cases (all probed)

Confirm vs reschedule vs cancel from one reminder; waitlist
accept vs decline vs expiry, chain freeing the later appointment;
keep-later-until-accepted shown and honoured; late within vs
beyond grace + each staff override; no-show barrier + each
follow-up action; double-tap on every action (no duplicate
tickets/offers); mid-flow abandon (overlay back, reschedule
picker keep, join form left blank); stale reminder; stale offer
accept; duplicate waitlist join; two-tab board + ticket sync;
persistence across reload; fresh-link reset; multi-call ticket
integrity with lifecycle tickets interleaved; real CSV/JSON
downloads containing lifecycle fields; 390/834/1440 zero
overflow; zero console errors; full regression (whitelist,
Phase 9 + fixround, rebrand + fixround, merge).

## Deviations from roadmap wording

None. "Fee-review link" is a ticketed human review with no amount
(Phase 12 owns fees/money); offer expiry runs on a labelled
simulated clock button rather than a real 15-minute timer, so the
demo stays deterministic and honest.
