# PIP Phase 12 — Admin, coverage & money

Date: 2026-12-12. Stage: Phase 12, Preview only, branch
`pip-phase12` from `pip-phase11` @ `a0024c8` (Phase 11 SHIP).
Do not touch production or any production alias; never re-pin
`dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`. Parent sequences independent
QA, UAT, merge, and the one batched phone test at the end
(Phases 10–14).

Origin: `docs/WHOLESOME-ROADMAP.md` Phase 12, verbatim scope:
"New-patient intake checklist (demographics, coverage status with
obviously-fake values, pharmacy, records-transfer task, forms list
— never ask for a real health-card number); coverage/billing
enquiry with seeded fee schedule (insured vs uninsured, quote vs
staff-review, dispute/receipt tickets); missed-fee
enquiry/dispute/waiver review (human decision, simulated payment +
receipt, no card data); document/form/records request
(consent/ID steps, fee, turnaround, delivery method, disclosure
log); contact/demographic update flow."

Brand: PIP — AI Front Desk & Contact Center, white/ice-blue
system; Maplewood Family Clinic is the sample business.
Everything simulated, localStorage, free, "Simulated" labelling on
every new surface. No real telephony/SMS/email/payment/records
system is contacted, and the product says so wherever a request
could imply one.

## Hard boundaries (the point of this phase)

- **No real payment collection, no card details ever.** There is
  no field, chip or prompt anywhere in this phase that asks for a
  card number, expiry, CVC, bank detail or password. "How do I
  pay?" is answered with a staff-issued simulated invoice/payment
  route; PIP never takes payment. Staff "payment recorded" and
  "receipt issued" actions are labelled simulated human actions.
- **No real eligibility/OHIP verification.** PIP states plainly
  it can't verify coverage or OHIP eligibility, explains insured
  vs uninsured in general terms only, and routes every
  patient-specific coverage question to staff review.
- **Fee amounts come only from the labelled sample fee schedule
  in settings** (Business profile: missed-appointment fee,
  records-copy fee, form-completion fee, uninsured-visit fee —
  editable, defaults are sample values). PIP quotes the schedule
  value and says staff confirm the final amount; it never invents
  a per-caller amount. Changing a settings fee changes the quote,
  the fee-schedule display and new tickets (single source of
  truth, like Phase 9 FAQs).
- **Waiver decisions are human.** PIP takes the waiver-review
  request and the reason; approve/decline buttons are labelled
  simulated staff decisions. PIP never waives, charges or
  promises an outcome.
- **Records requests are identity-gated** (Phase 9 two-identifier
  gate; stated identity must be the caller), **never released by
  PIP** — routed to staff with honest turnaround, signed-consent
  and ID-check steps stated, and a disclosure log on the ticket
  timeline when staff record a simulated release.
- **Contact updates are identity-gated and confirmed back**
  (old value → new value read back before filing; the old value
  is retained in the ticket detail and timeline after staff apply
  the update). Synthetic sample values only.
- **Never ask for a real health-card number** — intake coverage
  status uses obviously-fake/sample choices, and the identity
  line repeats "don't share a health-card number".
- Urgent symptoms leave this phase immediately for the Phase 9
  red-flag handoff. No clinical advice/disclosure/approval.

Matcher: frozen tight whitelist (user, Dec 12). `app/matcher.tsx`
is not modified. New voice beats commit only on the exact chip
label/reply text; anything else clarifies and chips stay primary.
Urgent keywords inside an admin scene interrupt to Phase 9.

Templates (~/workspace/design-templates/TEMPLATES.md + premium
bar): in-call overlay is a P8 call scene (every state in words,
chips + the call's own voice capture + talk timer + 60 s cap);
queue rows are P5 compact rows under one heading + summary strip
(Dec 7 declutter standard); ticket additions are P6 labelled
rows; the fee schedule is a labelled sample table, never colour
alone. Phone 390px + tablet 834px + desktop 1440px, zero
overflow.

## 0. Architecture — an admin store beside the beats

`app/demo.tsx` (91,370 / 92,160 bytes) and `app/lifecycle.tsx`
(90,053) are near the per-file deploy cap. New code lives in
`app/admin.tsx`: the admin store, its transitions, the section
UI, the in-call overlay hook, and small wiring helpers (entry
chips moved verbatim from `app/demo.tsx`, inbox line, field
preserve/extras) to fund the demo wiring — split before growing,
behaviour unchanged (precedent: `app/clinical.tsx`, voice panel).

Two stores, one truth per fact:

- **Tickets** (`pip-tickets-v1`, existing): every admin intake
  and staff action files or updates a ticket, so inbox, detail,
  timeline, search, CSV/JSON export, Command Center and hero
  activity stay in sync by construction. New fields (§7) are
  exported and searchable like every Phase 7–11 field. An admin
  intake files its **own** ticket — it never overwrites the call
  ticket, and the call beat never moves.
- **Admin store** (`pip-admin-v1`, new): intake / billing /
  waiver / records / contact queue records plus identity-enquiry
  records. Every write is read-modify-write from localStorage; a
  `storage` listener reloads on another tab's write (two-tab
  sync). `?fresh=1` and "Clear saved tickets" reset it to the
  seed. Seeded records are labelled synthetic sample data;
  acting on one files its ticket then, so no ticket is
  fabricated for a record nobody touched.

Seeded records (synthetic): intake — Elena Petrova, forms
outstanding; billing — Grace Liu, receipt request; waiver —
Nadia Hassan, waiver review pending (illness reason), Tom
Becker, missed fee outstanding; records — Chris Novak, copy of
records awaiting signed consent; contact — Ruth Adler, phone
update awaiting staff apply. Seed details name the sample fee
schedule, not a hard-coded amount, so a settings change never
makes a seed lie; amounts on filed tickets are the schedule
value at filing time.

Sample fee schedule (settings defaults, labelled sample):
missed-appointment fee $40 · copy of records $30 ·
form completion $25 · uninsured visit $75. Displayed in the
admin section and editable in Business profile settings.

Sample contact values on file (synthetic, for confirm-back):
Maya Patel — phone ending 7781, maya.sample@example.invalid,
Maplewood Pharmacy (simulated); Sam Rivera — phone ending 3310,
sam.sample@example.invalid, Riverside Pharmacy (simulated).
New values offered are synthetic samples (phone ending 0142,
new.sample@example.invalid, "14 Sample Street (simulated)",
the other sample pharmacy).

## 1. Entry — one chip, one menu (in-call overlay)

Entry: **"Admin, coverage or fees"** chip beside the Phase 9/10/11
chips, from call start (never during callback negotiation or the
handoff offer). Fixed Kokoro line `admin-menu` states the
boundary up front. Menu chips (exact-text voice forms only):
"New-patient intake", "Coverage or billing question",
"Missed-appointment fee", "Documents or records",
"Update my contact details", "I have urgent symptoms"
(→ Phase 9 urgent menu), "Back to my call" (abandon is always
safe; nothing files until an intake completes).

## 2. New-patient intake checklist

Structured chips, in order: demographics confirm ("My details
are as stated on this call (synthetic)" / "Staff to confirm my
details") → coverage status, obviously-fake values ("OHIP
covered (sample — no number shared)" / "Extended health
(sample)" / "No coverage — uninsured (sample)" / "Not sure —
staff to check") → pharmacy (Maplewood / Riverside / another,
simulated) → records transfer ("Transfer my records from my
previous clinic (simulated)" / "No records to transfer" /
"Staff to confirm") → forms list stated in the confirm summary
(intake form, privacy consent, records-transfer consent when
transferring — to complete before the first visit) → confirm
summary (dynamic `tts:` exact text) with "Send intake checklist"
/ "Start again" / "Back to my call". The checklist never asks
for a health-card number, and the summary says so.

Complete intake → own ticket, needs human, routed **Priya —
Reception**, `adminKind: "intake"`, state "Intake checklist
filed — forms outstanding (simulated)", queue "New-patient
intake", turnaround "Staff check the checklist within 2 business
days (simulated)". Fixed line `intake-done`. A transfer choice
adds a records-transfer task to the detail ("staff send the
transfer request after signed consent — nothing is sent by
PIP"). Duplicate open intake for the same caller is refused in
words with the existing ticket reference.

Staff queue actions (simulated human actions, labelled):
"Forms pack sent (simulated)" (state forms sent — no real email
or message), "Intake checked — ready for first visit
(simulated)" (closes), "Callback needed — missing details
(simulated)" (stays open, needs human). Double-tap/stale safe.

## 3. Coverage / billing enquiry + fee schedule

Chips: "Is my visit covered?" / "What does an uninsured service
cost?" / "I need a receipt" / "I dispute a charge" / back.

- **Coverage question** → fixed line `billing-done` (PIP can't
  verify coverage or OHIP eligibility; insured vs uninsured in
  general terms; staff review) + ticket routed Priya, state
  "Coverage question — staff to verify (simulated)", queue
  "Coverage & billing", turnaround "Staff review within 2
  business days (simulated)". No eligibility answer is given or
  implied for this caller.
- **Uninsured cost (quote)** → dynamic `tts:` line quoting the
  sample schedule values (uninsured visit, form completion,
  records copy, missed fee) with "sample fee schedule — staff
  confirm the final amount", + ticket state "Fee quote given
  from sample schedule — staff to confirm (simulated)".
  `adminFee` carries the quoted schedule values.
- **Receipt / dispute** → ticket state "Receipt requested —
  staff to issue (simulated)" / "Charge disputed — staff review
  (simulated)"; PIP never adjusts a charge.
- Staff actions (labelled simulated human decisions):
  "Coverage checked by staff (simulated)" / "Quote confirmed by
  staff (simulated)" / "Receipt issued by staff (simulated)" /
  "Dispute reviewed by staff (simulated)" — each closes its
  record + ticket + timeline. The staff result itself is never
  stated by PIP.

The fee schedule is displayed in the admin section ("Sample fee
schedule (simulated) — from Business profile settings; staff
confirm every amount") and edited in settings. No other amount
appears anywhere in the phase.

## 4. Missed-appointment fee — enquiry / dispute / waiver review

Identity gate first (fee on account is patient-specific; stated
identity must be the caller). Verified → dynamic `tts:` line
stating the sample missed fee from settings, that PIP can't
waive or charge it, and the options. Chips: "Request a waiver
review" → reason chips ("I was ill or it was an emergency" /
"Transport let me down" / "The clinic made an error" /
"Financial hardship" / "Another reason") → confirm; "Dispute
the fee"; "How do I pay?"; back.

- Waiver request → ticket routed Priya, state "Waiver review
  requested — human decision pending (simulated)", queue
  "Missed-fee & waiver review", `adminFee` = sample missed fee,
  fixed line `waiver-done` (a person decides; PIP never waives
  or charges; no outcome promised).
- Dispute → state "Missed fee disputed — staff review
  (simulated)".
- How to pay → dynamic `tts:` line: staff issue a simulated
  invoice/payment route; **never share card details with PIP**;
  ticket state "Payment route requested — staff to issue
  invoice (simulated)". No card field exists anywhere.
- Staff actions (labelled simulated human decisions): "Waiver
  approved by staff (simulated)" (closes; fee waived by a
  person, recorded by PIP), "Waiver declined by staff
  (simulated)" (stays open as fee outstanding — staff issue the
  invoice), "Payment recorded by staff + receipt issued
  (simulated)" (closes; simulated payment + receipt, no card
  data was taken), "Dispute reviewed by staff (simulated)".
  Approve-after-decline and other stale actions are refused in
  words; double-tap safe.
- Identity not verified → fixed line `admin-identity-failed`,
  enquiry queue record + ticket (callback to number on file),
  no fee/account information disclosed. Repeat failure while
  one is open files no second ticket.

## 5. Documents / form / records request

Identity gate first (as §4). Verified → request chips: "Copy of
my records" / "Form for the clinician to complete" / "Letter
from the clinic" / "Immunization record (sample)" → delivery
chips: "Pick up with ID (simulated)" / "Secure portal
(simulated)" / "Mail to address on file (simulated)" → confirm
summary (dynamic `tts:`: consent + ID steps, sample fee from
settings for records/form, honest turnaround "within 10
business days (simulated)", "PIP never releases records —
staff do, after consent and ID check") → "Send records
request" / "Start again" / back. Fixed line `records-done`.

Ticket routed Priya, state "Records request filed — awaiting
signed consent (simulated)", queue "Documents & records",
`adminFee` from the schedule (records copy / form completion;
letter/immunization state "fee confirmed by staff" — no amount
invented). Duplicate open request (same caller + type) refused
in words. Identity failure → §4 failed path, nothing disclosed.

Staff actions (labelled simulated human actions, disclosure
log): "Signed consent received (simulated)" → "ID verified by
staff (simulated)" → "Released by staff — disclosure logged
(simulated)" (closes; timeline event `records-disclosure` with
type + delivery method — the disclosure log). Release before
consent/ID is refused in words and the button is not offered.
"Declined by staff (simulated)" closes with the reason on the
timeline. PIP itself never releases anything.

## 6. Contact / demographic update

Identity gate first. Verified → field chips: "Phone number" /
"Email address" / "Home address" / "Preferred pharmacy" → new
synthetic sample value chip (single sample choice per field +
"Staff to confirm the new value") → confirm-back summary
(dynamic `tts:` exact text: "Change phone from ending 7781 to
ending 0142 (sample values)? Staff apply the change; the old
value stays on the ticket.") → "Confirm the update" / "Start
again" / back. Fixed line `contact-done`.

Ticket routed Priya, state "Contact update filed — staff to
apply (simulated)", queue "Contact updates", detail carries
field + old value + new value. Staff actions: "Update applied
by staff (simulated)" (closes; timeline event `contact-updated`
retains the old value), "Callback to confirm first (simulated)"
(stays open). Identity failure → §4 failed path; no contact
detail is disclosed or changed. A caller with no identity
record (Jordan) can never pass — honest failure + callback
ticket, never a guessed change.

## 7. Ticket / timeline / search / export / CC / activity sync

New `SavedTicket` fields (absent on older tickets, nothing
fabricated): `adminKind` ("intake" | "billing" | "waiver" |
"records" | "contact"), `adminState` (human-readable),
`adminQueue`, `adminDetail` (the structured intake in words,
incl. old→new contact values), `adminTurnaround`, `adminFee`
(sample-schedule amount in words, when one applies). Ticket
panel shows a labelled "Admin request (simulated)" row; inbox
rows show an admin line; search indexes all six plus timeline
labels; CSV gains Admin kind / Admin state / Admin queue /
Admin detail / Admin turnaround / Admin fee; JSON gains the
same keys (null when absent). Timeline event types:
intake-filed, intake-forms, intake-checked, billing-enquiry,
billing-decision, waiver-requested, waiver-decision,
fee-disputed, payment-recorded, records-requested,
records-consent, records-disclosure, contact-update,
contact-updated. Command Center gains an admin-queues summary
panel (counts derive from the admin store, same numbers as the
section strip). Hero activity cards label admin tickets by
their actual event ("New-Patient Intake", "Coverage & Billing",
"Waiver Review", "Records Request", "Contact Update"); queue
tickets never claim "Call Answered" / "Call Transferred".

## 8. Voice lines (Kokoro ×3, speak text = on-screen text)

Fixed lines, `scripts/gen-voices-phase12.py`, each < 92,160 B:
`admin-menu`, `admin-identity-failed`, `intake-done`,
`billing-done`, `waiver-done`, `records-done`, `contact-done`.
The identity ask reuses the Phase 11 `clinical-identity-ask`
recording with identical on-screen text. Dynamic lines (fee
quotes, confirm summaries, contact confirm-back) use `tts:`
exact text. Queue/staff surfaces are not call scenes and carry
no spoken line. Every admin call scene reuses the call's voice
capture + talk timer + 60 s cap.

## 9. Carry-in N1 (Phase 11 LOW) — generic resolve desync

Generic inbox "Mark resolved" on a ticket with an open
clinical, lifecycle or admin queue record closed the ticket but
left the record open and counted. **Choice: close/sync the
record** (documented here): resolving such a ticket also closes
the linked queue record as "Closed by staff from inbox
(simulated)" — explicitly **no clinical/waiver/records decision
is implied** (an incomplete refill is not approved, a waiver is
not granted, records are not released; the ticket outcome and
timeline say so), clears needs-human, syncs the ticket's
clinical/lifecycle/admin state, and the section strip + Command
Center counts drop consistently. Lifecycle queue records
(waiting waitlist entry, pending offer, pending reminder,
no-show follow-up, pending late decision) close the same way
without cancelling any appointment. The queue actions remain
the way to record an actual decision; generic resolve is only
housekeeping. Probe cases cover clinical enquiry, incomplete
refill, late decision, and admin waiver.

## 10. Negative / alternative cases (all probed)

Intake complete (transfer + forms) / duplicate refused /
abandon at each stage files nothing; coverage question (no
eligibility answer) / quote from settings (change fee in
settings → quote + display change) / receipt / dispute;
missed-fee identity pass / fail / mismatch (nothing disclosed)
/ waiver reasons / dispute / how-to-pay (no card field anywhere
in the DOM) / staff approve / decline → payment recorded +
receipt; records identity pass / fail / each delivery method /
release-before-consent refused / consent → ID → release +
disclosure log / duplicate refused; contact identity pass /
fail / confirm-back old→new / staff apply retains old value in
timeline; double-tap on every staff action (no duplicate
tickets, one decision event); stale actions refused in words;
non-whitelist voice clarifies, exact chip voice commits; urgent
chip + urgent voice interrupt to Phase 9; N1 generic-resolve
sync (clinical/lifecycle/admin); two-tab admin + ticket sync;
persistence across reload; fresh-link reset; search + real
CSV/JSON downloads containing admin fields; 390/834/1440 zero
overflow; zero console errors; full regression (whitelist,
Phase 9 + fixround, rebrand + fixround, merge, Phase 10 probes,
Phase 11 probes).

## Deviations from roadmap wording

None in scope. Three honest-shape notes: (1) the fee schedule
lives in Business profile settings as four labelled sample
amounts (the roadmap's "seeded fee schedule"; task direction:
amounts only from the labelled sample schedule in settings) —
seeded queue records reference the schedule rather than baking
an amount in. (2) Identity verification gates missed-fee,
records and contact flows (patient-specific account/record/
contact data) per the Phase 9 rule; intake and general
coverage/billing questions disclose nothing patient-specific,
so they are taken without the gate and staff verify before
acting — the ticket says so. (3) "Simulated payment + receipt"
is a staff-recorded simulated payment with a receipt note; no
payment route is actually issued and no card data exists
anywhere, per the hard boundary.
