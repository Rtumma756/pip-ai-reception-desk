# PIP Phase 14 — Recalls, check-in/out (final build phase)

Date: 2026-12-13. Stage: Phase 14, Preview only, branch
`pip-phase14` from `pip-phase13` @ `2c61b96` (Phase 13 SHIP;
independent QA 74/74 with one LOW observation D1, carried in
below). Do not touch production or any production alias; never
re-pin `dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`. Parent sequences
independent QA, the wholesome verification against the roadmap
done-checklist (a separate later step — this phase builds the
flows and makes the checklist verifiable, it does not claim it),
UAT, merge, and the one batched phone test at the end.

Origin: `docs/WHOLESOME-ROADMAP.md` Phase 14, verbatim scope:
"Recall campaigns (annual check-up due list, booked/declined/
completed-elsewhere/opted-out, no repeat contact after opt-out);
check-in/check-out simulation (arrival, forms outstanding,
follow-up booking, simulated payment/receipt); final coverage
verification against the checklist below with independent QA;
docs + tour updated to the complete flow set."

Brand: PIP — AI Front Desk & Contact Center, white/ice-blue
system; Maplewood Family Clinic is the sample business.
Everything simulated, localStorage, free, "Simulated" labelling
on every new surface. No real SMS/email/calls are sent, no real
payment is taken, and the product says so wherever a step could
imply one.

## Hard boundaries (the point of this phase)

- **Simulated outreach only.** Recall "outreach" is a labelled
  simulated state change on a ticket. No SMS, email, letter or
  call is sent or placed, and every outreach surface says so.
- **Generic preventive-care reasons only.** Recall reasons are
  generic categories ("annual preventive check-up", "routine
  preventive screening visit", "immunization review visit",
  "routine follow-up visit") in "you're due for a routine
  preventive visit" style. PIP never states a diagnosis, a
  result, or what care is needed — the clinician determines
  what's needed, and the wording says so.
- **Opt-out honoured immediately and permanently** in the demo
  store: once a patient opts out of recall contact, no further
  recall outreach can be sent to them — per-record and batch
  outreach both refuse in words, forever (until the demo store
  is reset). Opting out never cancels an appointment or affects
  care, and the wording says so.
- **Check-in never confirms clinical details to an unverified
  person.** Arrival, forms and fee flags are shown only after
  the Phase 9 two-identifier identity check (stated name + case
  reference, synthetic). Failed verification confirms nothing —
  not even whether a visit exists — and routes to the staff
  desk / message-taking.
- **Fees only from the settings schedule, payment routed to
  staff.** Any fee flag quotes the labelled sample fee schedule
  in Business profile settings (form completion / uninsured
  visit), staff confirm every amount, and payment is handled by
  staff at the desk (simulated). There are no card fields
  anywhere; PIP never takes payment.
- **Check-out instructions are generic** and framed "as your
  clinician directed": follow your clinician's instructions,
  take medication as directed by your clinician / the label,
  contact the clinic with questions, urgent symptoms → Phase 9
  guidance. No clinical advice, no diagnosis, no results.
- No approval/disclosure/advice anywhere; urgent → Phase 9.
  Synthetic data only.

Matcher: frozen tight whitelist (user, Dec 12). `app/matcher.tsx`
is not modified. New voice beats commit only on the exact chip
label/reply text; anything else clarifies and chips stay primary.
Urgent keywords inside a front-desk scene interrupt to Phase 9.

Templates (~/workspace/design-templates/TEMPLATES.md + premium
bar): in-call overlay is a P8 call scene (every state in words,
chips + the call's own voice capture + talk timer + 60 s cap);
queue rows are P5 compact rows under one heading + summary strip
(Dec 7 declutter standard); ticket additions are P6 labelled
rows; recall/check-in/check-out boards are labelled per-patient
outcome lists, never colour alone. Phone 390px + tablet 834px +
desktop 1440px, zero overflow.

## 0. Architecture — a front-desk store beside the beats

`app/demo.tsx` (91,768 / 92,160 bytes) is near the per-file
deploy cap. New code lives in `app/recalls.tsx` (front-desk
store, transitions, in-call overlay hook) and
`app/recalls-board.tsx` (section UI), split before growing. The
entry chip is added to `EntryChips` in `app/admin.tsx`. To fund
the demo wiring, the live-ticket extras construction moves
verbatim from `app/demo.tsx` to `app/panels.tsx`
(`liveTicketExtras`, split before growing, behaviour unchanged —
precedent: Phase 12 EntryChips, Phase 13 TicketSearchBar).

Two stores, one truth per fact:

- **Tickets** (`pip-tickets-v1`, existing): every front-desk
  intake and staff action files or updates a ticket, so inbox,
  detail, timeline, search, CSV/JSON export, Command Center and
  hero activity stay in sync by construction. Front-desk kinds
  extend the Phase 13 operations ticket fields — `opsKind` gains
  `"recall" | "check-in" | "check-out"` and `opsState / opsQueue
  / opsDetail / opsTurnaround` carry the front-desk state, queue,
  structured detail and promise — so panel = inbox = search =
  CSV/JSON = timeline = Command Center = hero activity with no
  parallel field set to drift. A front-desk intake files its
  **own** ticket; it never overwrites the call ticket, and the
  call beat never moves.
- **Front-desk store** (`pip-frontdesk-v1`, new): recall records
  (due/overdue list + campaign outcomes), check-in records
  (expected / waiting room), check-out records (ready / done),
  and the permanent recall opt-out list. Every write is
  read-modify-write from localStorage; a `storage` listener
  reloads on another tab's write (two-tab sync). `?fresh=1` and
  "Clear saved tickets" reset it to the seed. Seeded records are
  labelled synthetic sample data; acting on one files its ticket
  then, so no ticket is fabricated for a record nobody touched.

Seeded records (synthetic): recalls — Maya Patel annual
preventive check-up due this month; Sam Rivera annual preventive
check-up overdue by a simulated 2 months; Grace Liu routine
preventive screening visit overdue by a simulated 1 month;
Nadia Hassan immunization review visit due this month; Tom
Becker **opted out** (on the permanent opt-out list, no outreach
possible); Elena Petrova completed elsewhere (closed). Check-in
— Maya Patel expected today, forms outstanding + sample form-fee
flag; Sam Rivera expected today, forms complete, no fee flag;
Chris Novak checked in, in the waiting room; Ruth Adler checked
in, forms outstanding. Check-out — Maya Patel ready, follow-up
offer + sample receipt/fee flag; Sam Rivera ready, follow-up
offer, no fee flag; Nadia Hassan ready, follow-up offer.

## 1. Entry — one chip, one menu (in-call overlay)

Entry: **"Recalls, check-in & check-out"** chip beside the
Phase 9–13 chips, from call start (never during callback
negotiation or the handoff offer). Fixed Kokoro line
`front-menu` states the boundary up front. Menu chips (exact-text
voice forms only): "Respond to a recall", "Check in for my
visit", "Check out after my visit", "I have urgent symptoms"
(→ Phase 9 urgent menu), "Back to my call" (abandon is always
safe; nothing files until an intake completes at an explicit
confirm choice).

Identity gate (all three flows): before any patient-specific
detail (recall category, forms/fee flags, follow-up offer) the
caller states full name + case reference (synthetic sample
chips, Phase 9 pattern). Verified identity must be the caller.
Failure confirms nothing and offers message-taking / staff desk
help ticket only.

## 2. Recall campaigns

Board (section UI): "Recall campaign — preventive-care due list
(simulated)". Each row: patient, generic category, due/overdue
label (simulated), campaign state, queue, promise, ticket link.
States: due — awaiting simulated outreach → simulated outreach
sent — awaiting response → booked / declined / completed
elsewhere / opted out. Nobody is contacted twice for the same
campaign response, and an opted-out patient is never contacted
again.

- Staff: "Send simulated outreach" per due record, and "Send
  simulated outreach to all due" batch. Outreach is a labelled
  simulated state change + ticket (queue "Recall campaign —
  preventive care"); no real message is sent and the wording
  says so. Duplicate outreach (already sent / already responded)
  is refused in words. Outreach to an opted-out patient is
  refused in words — per-record and in the batch (the batch
  skips and counts them). The refusal button stays visible on
  opted-out rows so the refusal is demonstrable, never silent.
- Patient response (board buttons labelled "Simulated patient
  response", and in-call after identity check): "Book the recall
  visit" (sample slot offered; in-call slot chips) → booked
  outcome + ticket state "Recall visit booked — {slot}
  (simulated)", slot on the ticket; "Decline this recall" →
  declined for this campaign (not an opt-out; staff may recall
  in a future cycle); "Completed elsewhere" → closed, staff
  update the record; "Opt out of recall contact" → permanent
  opt-out recorded immediately, state "Opted out of recall
  contact — no further outreach (simulated)". Each response is
  one-shot: a second response is refused in words (opting out
  remains available after booking/declining — it stops future
  recall contact and never cancels a booked visit).
- In-call: identity first; then the generic due wording ("you're
  due for a routine preventive visit — your clinician determines
  what's needed"), whether simulated outreach was sent, and the
  same four choices. A caller with no recall record (Jordan) is
  told there is no recall for them in this demo and nothing was
  sent. Already-responded / opted-out callers hear their state
  restated; no second response is recorded. Opt-out in-call goes
  through a confirm beat stating permanence + no effect on
  appointments/care before it records.
- Duplicate recall records for the same patient + category are
  refused by construction: the due list is seeded, responses are
  one-shot, and outreach dedupes on the open record.

## 3. Check-in

In-call: identity check → arrival beat ("today's simulated
visit" — no clinical detail) → forms flag (outstanding: complete
the sample form now (simulated) / complete it at the desk with
staff; complete: stated) → fee flag if any (sample fee from
settings schedule, staff confirm, pay staff at the desk —
simulated; or ask staff about the fee → staff task on the same
ticket) → confirm arrival → checked in: waiting-room status
("staff will call your name; simulated wait about 10 minutes —
not a guarantee"), urgent-while-waiting guidance chip → Phase 9.
Fixed line `checkin-done`. Duplicate check-in (already checked
in / in waiting room) restates the waiting status and files no
duplicate. Abandon before confirm files nothing.

Board: expected + waiting-room list with forms/fee flags.
Staff actions (labelled simulated): "Patient arrived — check in
(simulated)" for expected; "Forms received by staff
(simulated)"; "Fee handled by staff — simulated receipt
(simulated)" (only where a fee flag exists; no card data);
"Call patient in (simulated)" waiting → in visit, closing the
check-in. Double-tap/stale safe: a second action is refused in
words.

## 4. Check-out

In-call: identity check → follow-up booking offer framed as
clinician-directed ("If your clinician asked you to return…"):
book a sample follow-up slot / no follow-up needed / staff
callback to arrange → generic instructions summary ("as your
clinician directed" framing, contact-clinic and urgent guidance,
no clinical advice) → fee/receipt routing if a fee flag exists
(sample fee from settings, staff desk handles payment and issues
the simulated receipt; no card fields) or "no fee flag — staff
confirm at the desk" → confirm → check-out ticketed for staff.
Fixed line `checkout-done`. Duplicate check-out restates the
recorded outcome and files no duplicate. Abandon before confirm
files nothing.

Board: ready-for-check-out list with follow-up + fee/receipt
flags. Staff actions (labelled simulated): "Follow-up booked by
staff (simulated)", "Simulated receipt issued by staff
(simulated)" (fee-flag rows), "Check-out complete (simulated)"
closes. Double-tap safe.

## 5. Carry-in D1 (Phase 13 LOW) — caregiver identity check

Phase 13 QA D1: proxy-with-consent did not verify the caller is
the named caregiver (Jordan calling for Maya was offered
appointment help under Maya→Alex consent; nothing disclosed or
changed, ticket staff-to-action). Fix in `app/operations.tsx`:

- Consent records carry a synthetic **caregiver code** (seed:
  Maya → Alex Patel, code 4417, labelled synthetic sample in the
  consent list; captured consents get a sample code stated to
  the patient and shown in the consent list; pre-existing stored
  seed consent is backfilled on load).
- Choosing a patient with active consent now goes to a
  **caregiver verification** beat first (fixed line
  `proxy-verify`): the caller states their name + the caregiver
  code on the consent record (sample chips: matching name+code,
  wrong name, right name wrong code, don't know). Appointment
  help is offered **only** when stated name matches the named
  caregiver **and** the code matches. The verified detail is
  recorded on the ticket ("caregiver identity verified — name +
  synthetic caregiver code").
- Mismatch / unknown code → message-only + staff review (state
  "Message taken only — caregiver identity not verified, staff
  review (simulated)"), no appointment-help chip, nothing
  disclosed or changed. Scope limits still apply after
  verification (messages-only consent offers no appointment
  chip). No-consent / revoked / pending paths unchanged.
- Probe cases both ways (match → help offered + ticketed;
  mismatch name, mismatch code, unknown → message-only), plus
  the Phase 13 builder probe updated for the extra beat (same
  check count; D1 cases live in the Phase 14 probe).

## 6. Ticket / timeline / search / export / CC / activity sync

`opsKind` gains "recall" | "check-in" | "check-out"; the five
operations fields carry front-desk state/queue/detail/turnaround
(§0), so search indexes them, CSV/JSON export them (null when
absent), the ticket panel shows a labelled front-desk row, inbox
rows show the operations line, and hero activity labels them by
their actual event ("Recall Campaign", "Check-In", "Check-Out")
— never "Call Answered" / "Call Transferred" for queue tickets,
never a real-message/payment claim. Timeline event types:
recall-outreach, recall-response, recall-opt-out,
checkin-arrival, checkin-waiting, checkout-followup,
checkout-receipt. Command Center gains a recalls &
check-in/out summary panel (counts derive from the front-desk
store, same numbers as the section strip; reload deps
`[tick, tickets]` so counts move in-session).

Generic inbox "Mark resolved" on a front-desk ticket also
closes/syncs the linked open front-desk record (Phase 12 N1
pattern) as housekeeping only — it never records a recall
response or opt-out, checks anyone in, books a follow-up, or
takes/issues payment; ticket outcome + timeline say so. An
opt-out is never undone by generic resolve.

## 7. Voice lines (Kokoro ×3, speak text = on-screen text)

Fixed lines, `scripts/gen-voices-phase14.py`, each < 92,160 B:
`front-menu`, `recall-done`, `recall-optout-done`,
`checkin-done`, `checkout-done`, `proxy-verify`. Dynamic lines
(identity, due wording, forms/fee flags, follow-up offer,
instructions summary, confirm summaries) use `tts:` exact text.
Board/staff surfaces are not call scenes and carry no spoken
line. Every front-desk call scene reuses the call's voice
capture + talk timer + 60 s cap.

## 8. Docs + tour (roadmap completion items)

Tour step 3 updated to the complete flow set ("Tickets,
callbacks, recalls, check-in/out and outcomes — all in one
place below."). This spec + `docs/PHASE14-BUILDER.md` record
scope, boundaries and test numbers. The wholesome verification
against the roadmap done-checklist is **not** claimed here — it
is the separate later step with independent QA; this phase
makes every checklist item verifiable live (honest labelling,
opt-out evidence, sync, overflow) and says so.

## 9. Negative / alternative cases (all probed)

Recall: outreach per-record + batch (opted-out skipped/refused,
duplicate refused, already-responded refused); book / decline /
completed-elsewhere / opt-out in-call and on board; opt-out then
re-outreach refused (per-record + batch + in-call restated);
second response refused; opt-out after booking honoured without
cancelling; no-recall caller; identity fail discloses no
category; abandon files nothing. Check-in: identity fail
confirms nothing + staff-desk message; forms outstanding both
ways; fee flag from settings + staff routing, no card fields;
duplicate check-in restated; abandon files nothing; board staff
actions + double-tap refusals; urgent while waiting → Phase 9.
Check-out: follow-up book / none / callback; generic
instructions wording hunted for clinical advice; fee/receipt
staff routing; duplicate restated; board staff actions.
D1: caregiver match (help offered), name mismatch, code
mismatch, unknown code (all message-only + staff review, no
appointment chip by tap or voice). Voice: non-whitelist
clarifies, exact chip voice commits; urgent chip + urgent voice
interrupt to Phase 9. Sync: search + real CSV/JSON downloads
with front-desk fields; generic-resolve sync (opt-out survives);
two-tab front-desk + ticket sync; persistence; fresh-link
reset; 390/834/1440 zero overflow; zero console errors; full
regression (whitelist, Phase 9 + fixround, rebrand + fixround,
merge, Phase 10 probes, Phase 11 probes, Phase 12 probe,
Phase 13 probe).

## Deviations from roadmap wording

None in scope. Three honest-shape notes: (1) the due list and
today's visit list are fictional front-desk-store lists (seeded
synthetic samples); they never mutate Phase 10 lifecycle-board
appointments, so a recall booking or check-in can never silently
move or cancel a board appointment — outcomes are recorded on
the front-desk record + ticket. (2) Front-desk ticket fields
extend the Phase 13 operations field set (`opsKind` gains
recall/check-in/check-out) instead of a parallel field set, so
panel/inbox/search/CSV/JSON/timeline/CC/activity cannot drift;
the panel label distinguishes front-desk rows. (3) "Simulated
payment/receipt" is staff-routed only: PIP quotes the sample
schedule and tickets the fee flag; a labelled simulated staff
action records fee handled / receipt issued. No payment surface
exists in PIP, by boundary.
