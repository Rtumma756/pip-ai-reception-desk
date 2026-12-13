# PIP Phase 11 — Clinical-adjacent request routing

Date: 2026-12-12. Stage: Phase 11, Preview only, branch
`pip-phase11` from `pip-phase10` @ `057f5ca` (Phase 10 CONDITIONAL
SHIP). Do not touch production or any production alias; never re-pin
`dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`. Parent sequences independent QA,
UAT, merge, and the one batched phone test at the end (Phases 10–14).

Origin: `docs/WHOLESOME-ROADMAP.md` Phase 11, verbatim scope:
"Refill request intake (medication as on bottle, pharmacy, run-out
date → clinician-review ticket, approval never promised); results
enquiry (→ nurse/clinician callback, nothing disclosed,
missing-requisition branch); referral outbound status lifecycle
(requested→sent→received→info needed→booked→consult note) + inbound
referral completeness queue; general message for clinician/nurse;
pharmacy caller queue (clarification → prescriber/nurse, front desk
never authorizes)."

Brand: PIP — AI Front Desk & Contact Center, white/ice-blue system;
Maplewood Family Clinic is the sample business. Everything
simulated, localStorage, free, "Simulated" labelling on every new
surface. No real telephony/SMS/email/fax/eReferral is sent, and the
product says so wherever a request could imply one.

## Hard safety boundary (the point of this phase)

PIP **never** approves refills, **never** discloses results, **never**
gives clinical advice, diagnosis or triage. It takes structured
intake, verifies identity (Phase 9 two-identifier gate) before any
patient-specific status is shared, routes to the right human queue
(clinician / nurse / pharmacy / referrals), states honest turnaround
expectations, and tracks status. Urgent symptoms leave this phase
immediately for the Phase 9 red-flag handoff + emergency guidance.
The boundary is explicit in-product copy, e.g. "A clinician reviews
every refill request — PIP can't approve medication", "I can't share
or interpret results", "the front desk never authorizes medication".
No clinical data is invented: medications, pharmacies, specialists
and people are labelled synthetic samples. Staff decisions shown in
the queues (clinician approved/declined, nurse callback completed,
referral accepted/returned) are labelled simulated human decisions —
PIP records them, PIP never makes them.

Matcher: frozen tight whitelist (user, Dec 12). `app/matcher.tsx`
is not modified. New voice beats commit only on the exact chip
label/reply text; anything else clarifies and chips stay primary.
Urgent keywords inside a clinical scene interrupt to Phase 9.

Templates (~/workspace/design-templates/TEMPLATES.md + premium
bar): in-call overlay is a P8 call scene (every state in words,
chips + the call's own voice capture + talk timer + 60 s cap);
queue rows are P5 compact rows under one heading + summary strip
(Dec 7 declutter standard); ticket additions are P6 labelled rows.
Status is always labelled text, never colour alone. Phone 390px +
tablet 834px + desktop 1440px, zero overflow.

## 0. Architecture — a clinical store beside the beats

`app/demo.tsx` (91,393 / 92,160 bytes) and `app/lifecycle.tsx`
(86,974) are near the per-file deploy cap. New code lives in
`app/clinical.tsx`: the clinical store, its transitions, the
section UI, and the in-call overlay hook (precedent:
`app/lifecycle.tsx`, `app/safety.tsx`). The voice-input panel JSX
moves verbatim from `app/demo.tsx` to `app/voice.tsx` to fund the
wiring (split before growing; behaviour unchanged).

Two stores, one truth per fact:

- **Tickets** (`pip-tickets-v1`, existing): every clinical intake
  and staff action files or updates a ticket, so inbox, detail,
  timeline, search, CSV/JSON export, Command Center and hero
  activity stay in sync by construction. New fields (§7) are
  exported and searchable like every Phase 7–10 field. A clinical
  intake files its **own** ticket — it never overwrites the call
  ticket (the Phase 10 F1 lesson), and the call beat never moves.
- **Clinical store** (`pip-clinical-v1`, new): referral records
  (outbound lifecycle + inbound completeness), pharmacy
  clarifications, and the queue records behind refill / results /
  message tickets. Every write is read-modify-write from
  localStorage; a `storage` listener reloads on another tab's
  write (two-tab sync). `?fresh=1` and "Clear saved tickets" reset
  it to the seed. Seeded records are labelled synthetic sample
  data; acting on one files its ticket then, so no ticket is
  fabricated for a record nobody touched.

Seeded records (synthetic): outbound referrals — Sam Rivera →
Cardiology (Received), Maya Patel → Dermatology (Sent), Nadia
Hassan → Cardiology (Sent), Grace Liu → Dermatology (Info needed),
Tom Becker → Physiotherapy (Booked), Elena Petrova →
Ophthalmology (Requested); inbound referrals — Ruth Adler from
Dr. Chen's office (incomplete: reason for referral, supporting
documents, patient contact missing), Chris Novak from Dr. Patel's
office (complete, ready for clinician review); pharmacy
clarifications — Maplewood Pharmacy re Sam Rivera (directions
unclear), Riverside Pharmacy re Nadia Hassan (quantity/repeats
unclear). Specialist/pharmacy names are sample labels, not real
businesses; no medication names are real — refill intake uses
"Sample medication A 10 mg (synthetic)" style bottle labels.

## 1. Entry — one chip, one menu (in-call overlay)

Entry: **"Refill, results or referral"** chip beside the Phase 9/10
chips, from call start (never during callback negotiation or the
handoff offer). Fixed Kokoro line `clinical-menu` states the
boundary up front. Menu chips (exact-text voice forms only):
"Prescription refill", "Test results enquiry", "Referral status",
"Message for clinician", "Pharmacy calling", "I have urgent
symptoms" (→ Phase 9 urgent menu), "Back to my call" (abandon is
always safe; nothing files until an intake completes).

## 2. Prescription refill intake → clinician-review ticket

Structured chips, in order: medication as on the bottle ("Sample
medication A 10 mg (synthetic)" / "Sample medication B 5 mg
(synthetic)" / "I don't have the bottle with me") → pharmacy
("Maplewood Pharmacy (simulated)" / "Riverside Pharmacy
(simulated)" / "Another pharmacy") → run-out ("Runs out today" /
"Runs out in 2–3 days" / "Runs out next week" / "Already out") →
confirm summary (dynamic `tts:` exact text) with "Send refill
request" / "Start again" / "Back to my call".

- Complete intake → own ticket, needs human, routed **Dr. Lee**
  (clinician review), `clinicalKind: "refill"`, state "Awaiting
  clinician review (simulated)", queue "Clinician review",
  turnaround "Clinician review within 2 business days
  (simulated)" — "Runs out today" / "Already out" shorten the
  stated expectation to "same business day" and flag needs-human
  prominently; that is queue priority, never a clinical judgement
  and never an approval promise. Fixed line `refill-done` (exact
  shipped on-screen/speak text, corrected in the fix round, D8):
  "Sent for clinician review. A clinician reviews every refill —
  PIP can't approve medication, so approval is never promised.
  Simulated."
- Incomplete (no bottle) → ticket still files, state "Incomplete —
  staff to confirm bottle details (simulated)", routed Priya —
  Reception for a confirming callback; PIP never guesses the
  medication. Fixed line `refill-incomplete`. Staff actions on an
  incomplete row are only "Request bottle details (simulated)",
  "Callback completed — bottle details confirmed (simulated)"
  (unlocks clinician review; routed Dr. Lee) and "Needs
  appointment first (simulated)" — clinician approve/decline and
  any pharmacy-notified state are unreachable until the medication
  is confirmed (fix round D1; guarded in the action handler too).
- Duplicate: the same caller + medication + pharmacy already
  awaiting review is refused in words ("already in the clinician
  queue as ticket PIP-…"), no second ticket — regardless of the
  run-out date stated (fix round D3).
- Staff queue actions on a confirmed refill (simulated human
  decisions, labelled):
  "Clinician approved (simulated)" / "Clinician needs an
  appointment first (simulated)" / "Clinician declined
  (simulated)" — each updates record + ticket + timeline and
  clears needs-human. PIP/front desk never approves. Refill and
  pharmacy tickets state that the clinician/prescriber verifies
  identity before acting (fix round D6).

## 3. Results enquiry → nurse callback, nothing disclosed

Identity gate first (Phase 9 two identifiers, stated not
confirmed; the stated identity must be the caller — stating
someone else's details fails). Fixed line `clinical-identity-ask`.

- **Verified** → enquiry chips: "Blood test done last week
  (simulated)" / "Imaging done last week (simulated)" / "I don't
  have a requisition" / "I haven't had the test yet".
  - Test done → ticket routed **Nurse Alex**, state "Awaiting
    nurse callback — nothing disclosed (simulated)", turnaround
    "Nurse callback within 1 business day (simulated)". Fixed
    line `results-done`: "I've ticketed a nurse callback. I can't
    share or interpret results — the nurse will go through them
    with you (simulated)."
  - Missing requisition / not yet tested → **missing-requisition
    branch**: ticket routed Priya — Reception, state "Missing
    requisition — staff to re-issue (simulated)", fixed line
    `results-no-requisition`. No result is implied to exist.
- **Not verified / identity mismatch** → fixed line
  `clinical-identity-failed`; ticket routed Priya, identityState
  "failed", callback to the number on file; **no status, test or
  result information is disclosed**, and the ticket says so. The
  promised callback also files an identity/referral enquiry queue
  record (fix round D4): counted in the section strip and Command
  Center, rowed in the callback queue, closable by staff
  ("Callback / staff update completed (simulated)"); a repeat
  failure while one is open files no second ticket. Verified
  referral-status enquiries file the same kind of enquiry record
  for the staff update — never a lifecycle stage.
- Staff actions: "Nurse callback completed (simulated)" /
  "Requisition re-issued by staff (simulated)" close the loop on
  record + ticket + timeline.

## 4. Referrals — outbound lifecycle + inbound completeness queue

Outbound status enquiry (in-call): identity gate as §3, then the
caller's seeded outbound referral status is stated (dynamic
`tts:` exact text: specialty, current stage, what happens next,
"PIP can't speed a referral up or promise an appointment"), and
an enquiry ticket files routed Priya — Reception with the stage
mirrored in `clinicalState`. No referral on file → staff-check
ticket, honestly worded. Failed identity → §3 failed path, no
status disclosed.

Outbound lifecycle (staff queue): stages **Requested → Sent →
Received → Info needed → Booked → Consult note received**
(terminal). "Advance to {next stage} (simulated)" moves one stage
at a time — no skipping, no going backwards, terminal stage
renders its outcome with no button. Double-tap safe (fix round
D7): the button disables during the transition, a repeat tap
inside 300 ms is a no-op in words, and a stale-stage click is
refused. Each
advance files/updates the referral's ticket + timeline event
`referral-stage`. Advancing past "Info needed" records that the
requested information was supplied (simulated staff note).

Inbound completeness queue (staff): each inbound referral shows
its checklist (reason for referral / supporting documents /
patient contact — present or missing, labelled text). Actions:
"Request missing info (simulated)" (state "Info requested from
sender", ticket Priya), "Mark info received (simulated)" (only
after a request; clears the missing list), "Accept for clinician
review (simulated)" (only when complete; routes Dr. Lee — PIP
never accepts a referral clinically), "Return to sender
(simulated)" (staff decision, state "Returned to sender").
Accepting an incomplete referral is refused in words.

## 5. General message for clinician/nurse

Topic chips: "Question about my medication" (→ Dr. Lee),
"Question about my care plan" (→ Nurse Alex), "Form or letter for
the clinician" (→ Dr. Lee), "Another message" (→ Nurse Alex) →
symptom check chips: "It's routine" files the message ticket
(state "Message queued for clinician/nurse (simulated)",
turnaround "Reply within 2 business days (simulated)", fixed line
`message-done` — "PIP can't give clinical advice; a clinician or
nurse replies"); "New or worsening symptoms" leaves the flow for
the Phase 9 urgent menu — PIP never triages the message. Spoken
worsening variants interrupt the same way (fix round D5, explicit
keyword list in `app/safety.tsx`, matcher untouched):
"worsening badly/quickly/fast/rapidly", "symptoms (are)
worsening", "worsening symptoms", "new or worsening", "symptoms
(are) getting worse", "getting worse quickly/fast/rapidly",
"getting much worse", "much worse now/today", "deteriorating
badly/quickly/fast/rapidly". Judged not urgent (clarify; chip
stays primary): ordinary "worse" alone, "a bit worse", "worse
than yesterday", "worsening" with no symptom/intensifier. No
disclosure happens, so no identity gate; the clinician verifies
before acting, and the ticket says so.

## 6. Pharmacy caller queue

In-call: "Pharmacy calling" → pharmacy chips (Maplewood /
Riverside, simulated) → patient chips (Sam Rivera / Nadia Hassan
(synthetic) / "Another patient — staff will confirm") →
clarification chips ("Directions unclear" / "Quantity or repeats
unclear" / "Refill too soon — prescriber to decide") → ticket
routed **Dr. Lee** (prescriber), queue "Pharmacy clarifications",
fixed line `pharmacy-done`: "Ticketed for the prescriber. The
front desk never authorizes medication — the prescriber or nurse
answers the pharmacy (simulated)."

Staff queue actions on seeded + filed clarifications: "Route to
prescriber (simulated)" (Dr. Lee), "Route to nurse (simulated)"
(Nurse Alex), "Answered by clinician (simulated)" (closes;
labelled a human answer, never PIP's), "Close as duplicate
(simulated)". Resolved rows render outcomes, not buttons.

## 7. Ticket / timeline / search / export / CC / activity sync

New `SavedTicket` fields (absent on older tickets, nothing
fabricated): `clinicalKind` ("refill" | "results" | "referral-out"
| "referral-in" | "message" | "pharmacy"), `clinicalState`
(human-readable), `clinicalQueue`, `clinicalDetail` (medication /
pharmacy / run-out, test type, specialty, topic, clarification —
the structured intake in words), `clinicalTurnaround`. Ticket
panel shows a labelled "Clinical request (simulated)" row; inbox
rows show a clinical line; search indexes all five plus timeline
labels; CSV gains Clinical kind / Clinical state / Clinical queue
/ Clinical detail / Turnaround; JSON gains the same keys (null
when absent). Timeline event types: refill-requested,
refill-incomplete, refill-decision, results-enquiry,
results-missing-requisition, results-callback, referral-enquiry,
referral-stage, referral-inbound, referral-returned,
clinician-message, pharmacy-clarification, pharmacy-answered.
Command Center gains a clinical-queues summary panel (counts
derive from the clinical store + tickets, same numbers as the
section strip). Hero activity cards label clinical tickets by
their actual event ("Refill — Clinician Review", "Results —
Nurse Callback", …); queue-only tickets never claim "Call
Answered" / "Call Transferred".

## 8. Voice lines (Kokoro ×3, speak text = on-screen text)

Fixed lines, `scripts/gen-voices-phase11.py`, each < 92,160 B:
`clinical-menu`, `clinical-identity-ask`,
`clinical-identity-failed`, `refill-ask`, `refill-done`,
`refill-incomplete`, `results-done`, `results-no-requisition`,
`message-done`, `pharmacy-done`. Dynamic lines (refill summary,
referral status) use `tts:` exact text. Queue/staff surfaces are
not call scenes and carry no spoken line. Every clinical call
scene reuses the call's voice capture + talk timer + 60 s cap.

## 9. Carry-in: Phase 10 G1 (LOW) — late decision vs cancel/move

Sam reports late beyond grace, then cancels (or moves) in the main
flow: the pending late decision must not stay queued for a
cancelled/moved appointment. Fix: cancelling or moving the
appointment — main-flow Sam cancel/reschedule, reminder
cancel/reschedule, staff board cancel — withdraws/resolves the
pending late decision for that person+appointment with a timeline
note ("Late decision withdrawn — appointment cancelled/moved
(simulated)"), clears needs-human/staff status, and the queue +
summary counts update. Probe cases cover Sam late → main-flow
cancel, main-flow move (fix round D2: the late decision may live
on the call ticket itself, whose slot the move already updated to
Thursday, so the Thursday slot — not the ticket status — is the
move signal; the move outcome is preserved), reminder
cancel/move, board cancel and board no-show.

## 10. Negative / alternative cases (all probed)

Refill complete / incomplete / runs-out-today flag / duplicate
refused; results identity pass / fail / mismatch (never
discloses) / missing-requisition; referral status pass / fail /
no-referral; outbound advance through every stage + terminal
no-button + no-skip; inbound request-info → received → accept,
accept-incomplete refused, return-to-sender; clinician message
each topic routing + worsening-symptoms → urgent handoff;
pharmacy intake + each queue action; urgent-symptoms chip from
the menu; double-tap on every staff action (no duplicate
tickets); mid-flow abandon at every stage (nothing files); stale
actions refused in words; non-whitelist voice clarifies, exact
chip voice commits; two-tab clinical + ticket sync; persistence
across reload; fresh-link reset; search + real CSV/JSON downloads
containing clinical fields; 390/834/1440 zero overflow; zero
console errors; full regression (whitelist, Phase 9 + fixround,
rebrand + fixround, merge, Phase 10 probes).

## Deviations from roadmap wording

None in scope. Two honest-shape notes: (1) identity verification
gates results and referral-status enquiries (patient-specific
status) per the Phase 9 rule; refill/message/pharmacy intake is
taken without disclosure and the ticket states the clinician
verifies before acting — the roadmap requires the gate "where the
roadmap requires" and Phase 9 requires it before disclosure.
(2) Staff queue decisions are simulated human decisions recorded
by PIP, labelled as such; no real clinician, pharmacy or referral
system is contacted.
