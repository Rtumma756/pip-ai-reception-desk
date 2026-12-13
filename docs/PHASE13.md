# PIP Phase 13 — Call-center operations resilience

Date: 2026-12-13. Stage: Phase 13, Preview only, branch
`pip-phase13` from `pip-phase12` @ `5c97df8` (Phase 12 SHIP).
Do not touch production or any production alias; never re-pin
`dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`. Parent sequences independent
QA, UAT, merge, and the one batched phone test at the end
(Phases 10–14).

Origin: `docs/WHOLESOME-ROADMAP.md` Phase 13, verbatim scope:
"Overflow queue + virtual hold (emergency screen first, position,
callback-when-free promise kept in staff queue); voicemail inbox
(greeting script, categorize, red-flag jump, callback aging,
safe-to-leave-message rules); provider schedule-change board
(fictional day list, pre-assigned tiers, per-patient contact
outcomes, nobody left "cancelled, unknown"); complaints/feedback
(service vs care vs safety categories, callback promise, CPSO info
given neutrally); non-patient callers (wrong number, vendor,
insurer/lawyer/employer → consent gate, other clinic/lab
circle-of-care); caregiver/third-party consent capture; language
preference + interpreter-for-visit booking; accessibility
preference capture (large print/plain language/relay note,
format-request task)."

Brand: PIP — AI Front Desk & Contact Center, white/ice-blue
system; Maplewood Family Clinic is the sample business.
Everything simulated, localStorage, free, "Simulated" labelling on
every new surface. No real telephony, voicemail system, queue,
interpreter, TTY/relay or ASL service is contacted or provided,
and the product says so wherever a request could imply one.

## Hard boundaries (the point of this phase)

- **Simulated only, honestly labelled.** There is no real call
  queue, hold music, voicemail box, outbound dialling, interpreter
  or relay connection. Positions, wait estimates, message aging
  and contact outcomes are labelled simulated sample values.
- **Overflow hold never traps the caller.** Emergency screen
  first (urgent → Phase 9). The caller is told their simulated
  position and an honest simulated wait expectation, and can
  always choose callback-when-free, voicemail, or leave. Abandoning
  hold converts to a callback promise in the staff queue — the
  promise is kept on a ticket, never dropped.
- **Voicemail is message-taking, not disclosure.** PIP records a
  categorized simulated message and a callback promise. A
  red-flag message jumps the inbox for a human immediately; PIP
  does not assess it. Safe-to-leave-message preference is captured
  and honoured in the callback wording. Urgent symptoms on a live
  call leave for Phase 9, never into voicemail.
- **Mass reschedule never silently cancels.** A provider-unavailable
  batch is proposed, staff approve it (labelled simulated staff
  action) before any offer goes out, and every affected patient
  gets an explicit choice: rebook at an offered time, join the
  waitlist, or request a callback. Declining an offer leaves the
  patient "not cancelled — staff callback", never "cancelled,
  unknown". Partial responses keep the batch open with per-patient
  outcomes visible. Contact tiers are staff-assigned contact
  order, explicitly not a clinical priority decision by PIP.
- **Complaints: empathetic intake, no admission.** PIP listens,
  categorizes (service / care / safety / positive feedback),
  promises a manager callback, and gives CPSO information
  neutrally. PIP never admits fault or liability, never judges
  care, and never promises an outcome. A safety complaint where
  someone may be unsafe right now goes to a human immediately
  (Phase 9 urgent guidance + URGENT manager ticket).
- **Non-patient callers get no patient information.** Wrong
  number: polite close, nothing disclosed. Vendor/solicitor:
  message for the office or polite decline, no transfer.
  Insurer/lawyer/employer: consent gate — PIP confirms nothing,
  not even whether someone is a patient; the request goes to staff
  privacy review and needs the patient's signed consent.
  Other clinic/lab: message taken for staff to verify
  circle-of-care; PIP shares nothing.
- **Caregiver/proxy: consent on file or message-taking only.**
  No disclosure and no changes for another person without a
  recorded consent on file (simulated consent record with scope).
  Absent or revoked consent → message-taking only + staff review,
  and the wording says so. Consent scope is honoured (appointment
  help/messages does not extend to results or records — those stay
  with Phase 11/12 gates). Consent capture is identity-gated and
  staff-confirmed before it becomes active; revocation is honoured
  immediately in the flow.
- **Language support is preference capture + a human interpreter
  booking task.** PIP does not interpret and does not claim to.
  The preference persists per patient; staff book a human
  interpreter (simulated task).
- **Accessibility is preference capture + a staff task.** Large
  print, plain language, TTY/relay note, support person — PIP
  provides no fake TTY/relay/ASL service and says so; staff
  arrange the format/support (simulated task). Preferences
  persist per patient.
- No clinical advice/disclosure/approval anywhere; urgent →
  Phase 9. Synthetic data only.

Matcher: frozen tight whitelist (user, Dec 12). `app/matcher.tsx`
is not modified. New voice beats commit only on the exact chip
label/reply text; anything else clarifies and chips stay primary.
Urgent keywords inside an operations scene interrupt to Phase 9.

Templates (~/workspace/design-templates/TEMPLATES.md + premium
bar): in-call overlay is a P8 call scene (every state in words,
chips + the call's own voice capture + talk timer + 60 s cap);
queue rows are P5 compact rows under one heading + summary strip
(Dec 7 declutter standard); ticket additions are P6 labelled
rows; the mass-reschedule board is a labelled per-patient outcome
list, never colour alone. Phone 390px + tablet 834px + desktop
1440px, zero overflow.

## 0. Architecture — an operations store beside the beats

`app/demo.tsx` (91,565 / 92,160 bytes) and `app/lifecycle.tsx`
(91,235) are near the per-file deploy cap. New code lives in
`app/operations.tsx`: the operations store, its transitions, the
section UI, the in-call overlay hook, and small wiring helpers
(inbox line, field preserve/extras). The entry chip is added to
`EntryChips` in `app/admin.tsx`. To fund the demo wiring, the
inbox search + status-filter toolbar moves verbatim from
`app/demo.tsx` to `app/panels.tsx` (`TicketSearchBar`, split
before growing, behaviour unchanged — precedent: Phase 12
EntryChips move).

Two stores, one truth per fact:

- **Tickets** (`pip-tickets-v1`, existing): every operations
  intake and staff action files or updates a ticket, so inbox,
  detail, timeline, search, CSV/JSON export, Command Center and
  hero activity stay in sync by construction. New fields (§9) are
  exported and searchable like every Phase 7–12 field. An
  operations intake files its **own** ticket — it never overwrites
  the call ticket, and the call beat never moves. (One exception,
  §5: a wrong-number call files no ticket — there is no patient
  and nothing to action; the closed record shows in the section.)
- **Operations store** (`pip-operations-v1`, new): queue records
  (hold / voicemail / mass-reschedule / complaint / non-patient /
  proxy / language / accessibility), consent records, per-patient
  language + accessibility preferences, and the mass-reschedule
  batch state. Every write is read-modify-write from localStorage;
  a `storage` listener reloads on another tab's write (two-tab
  sync). `?fresh=1` and "Clear saved tickets" reset it to the
  seed. Seeded records are labelled synthetic sample data; acting
  on one files its ticket then, so no ticket is fabricated for a
  record nobody touched.

Seeded records (synthetic): hold — Chris Novak position 1, Ruth
Adler position 2, callback-when-free promised; voicemail — Tom
Becker red-flag message (jumped to top, urgent), Grace Liu
appointment message waiting a simulated 2 hours, Elena Petrova
billing message waiting a simulated 1 business day;
mass-reschedule — Dr. Lee Thursday clinic unavailable (simulated
fictional day), affected Maya Patel / Nadia Hassan / Tom Becker /
Grace Liu with staff-assigned contact tiers and offered times,
batch awaiting staff approval; complaint — Nadia Hassan service
complaint in the manager queue; non-patient — vendor delivery
message, insurer records request held at the consent gate; proxy —
message taken for Sam Rivera, no consent on file; language —
Elena Petrova interpreter booking task; accessibility — Ruth
Adler large-print format request. Consents: Maya Patel → Alex
Patel (sample caregiver), active, scope appointment help +
messages; Grace Liu → sample caregiver, **revoked**; Sam Rivera
has no consent on file. Preferences: Elena (language), Ruth
(large print) persisted.

## 1. Entry — one chip, one menu (in-call overlay)

Entry: **"Queue, messages & preferences"** chip beside the Phase
9–12 chips, from call start (never during callback negotiation or
the handoff offer). Fixed Kokoro line `ops-menu` states the
boundary up front. Menu chips (exact-text voice forms only):
"Join the hold queue", "Leave a voicemail", "Respond to a
schedule-change offer", "Complaint or feedback", "I'm not a
patient", "Calling for someone else", "Language or interpreter",
"Accessibility preferences", "I have urgent symptoms" (→ Phase 9
urgent menu), "Back to my call" (abandon is always safe; nothing
files until an intake completes, except joining hold / leaving a
message, which file at that explicit choice).

## 2. Overflow queue + virtual hold

Emergency screen first: "Is this urgent?" — "This is urgent" →
Phase 9; "Not urgent — show the queue" → position screen
(dynamic `tts:` exact text): simulated position (seeded queue +
caller), honest simulated wait expectation ("about N simulated
minutes — this is a simulated queue, not a real hold"), and the
alternatives stated before joining. Chips: "Join virtual hold",
"Call me back when free instead", "Leave a voicemail instead",
back (files nothing).

- Join → hold record + own ticket, needs human, queue "Overflow
  queue — virtual hold", state "In virtual hold — position N
  (simulated)", callback-when-free promise on the ticket. Fixed
  line `hold-done` (you can leave any time; callback alternative).
  Duplicate open hold for the same caller refused in words with
  the ticket reference.
- Callback-when-free instead → same queue, state "Callback when
  free requested — position held in staff queue (simulated)".
- In hold, chips: "Keep holding" (stays, position restated),
  "Abandon hold — call me back" (position released, record +
  ticket become callback-when-free; timeline event), "Leave a
  voicemail instead" (hold closed as converted, voicemail flow),
  "Back to my call" (hold record stays queued — stated in words).
- Staff queue actions (labelled simulated): "Caller reached —
  hold complete (simulated)" closes; "Callback when free
  completed (simulated)" closes; "No answer — retry callback
  (simulated)" stays open. Double-tap/stale safe. The
  callback-when-free promise is visible in the staff queue until
  kept or closed by staff from the inbox (§9).

## 3. Voicemail inbox

Greeting first (fixed line `voicemail-greeting`: simulated
voicemail, don't share real health information, urgent → 911 /
Phase 9). Category chips: "Appointment message", "Prescription
or results message" (staff/clinician callback — nothing
disclosed, approval never promised), "Billing message", "Other
message", "This is urgent" (→ Phase 9, never voicemail). Then
safe-to-leave-message: "Safe to leave a detailed message" / "Only
say the clinic called" — captured on the record + ticket and
honoured in staff callback wording. Then a synthetic sample
message summary chip (per category; no real message is recorded)
→ confirm → voicemail record + own ticket, queue "Voicemail
inbox", state "Voicemail waiting — callback promised
(simulated)", aging shown ("just left (simulated)" / seeded
waits). Fixed line `voicemail-done`. Duplicate open voicemail
(same caller + category) refused in words.

Inbox order: red-flag messages first (seeded Tom Becker message
mentions a red-flag symptom — labelled "red-flag words in message
— human callback immediately; PIP did not assess"), then oldest
waiting. Staff actions (labelled simulated): "Schedule callback
(simulated)" — sets the ticket Scheduled with a callback slot +
purpose "Voicemail callback — {category}", so the Phase 7
simulated callback scene runs on the same ticket; "Callback
completed by staff (simulated)" closes record + ticket (wording
honours safe-to-leave-message); urgent red-flag row offers
"Urgent callback by staff (simulated)". Double-tap safe; a second
schedule/completion is refused in words.

## 4. Provider schedule-change board (mass reschedule)

Board (section UI): "Dr. Lee — Thursday clinic unavailable
(simulated fictional day)". Affected list with pre-assigned
contact tiers (staff-assigned contact order, not a clinical
decision), original time, offered alternative, per-patient
outcome. Batch states: proposed → staff approve → offers out →
per-patient outcomes → batch complete only when every patient
has an outcome (rebooked / waitlist / callback requested /
declined-offer staff callback). Nobody is left "cancelled,
unknown"; the board says so and each row states its outcome.

- Staff: "Approve batch & send offers (simulated)" — files a
  ticket per affected patient (queue "Provider schedule change"),
  state "Offer sent — awaiting patient response (simulated);
  appointment not cancelled". Approving twice refused in words.
  Responses are not offered before approval, and the handler
  refuses them.
- Patient response (board buttons labelled "Simulated patient
  response", and in-call for Maya, §1 menu): "Accept offered
  time" → rebooked outcome + ticket state "Rebooked to {offered}
  after provider schedule change (simulated)"; "Join the
  waitlist" → waitlist outcome, staff to offer cancellations;
  "Request a callback" → callback outcome; "Decline the offer" →
  "Declined offer — not cancelled; staff callback (simulated)".
  Each response is one-shot: a second response is refused in
  words (partial responses leave the rest awaiting, batch open).
- In-call (Maya): before approval, honest line — staff haven't
  approved the change yet, her appointment is not cancelled,
  nothing to decide now. After approval, her offer with the same
  choices. After she responds, the outcome is restated; no second
  response. A caller with no affected appointment (Sam/Jordan)
  is told there is no schedule-change offer for them and nothing
  was cancelled.
- The fictional day list lives in the operations store; lifecycle
  board appointments are not cancelled or moved by the batch
  (honest-shape note §10).

## 5. Complaints / feedback

Category chips: "Service complaint" (wait, phone, billing
experience), "Care complaint" (concern about care — PIP never
judges care), "Safety complaint", "Positive feedback". Safety →
"Is anyone unsafe right now?" — yes → URGENT manager ticket +
Phase 9 urgent guidance immediately; no → manager queue, same-day
callback promise. Then a synthetic sample detail chip per
category → confirm summary (dynamic `tts:`: empathetic, no
admission/liability wording, manager callback promise, CPSO info
given neutrally: "You can also contact the College of Physicians
and Surgeons of Ontario — staff can share how; PIP doesn't judge
complaints") → file. Fixed line `complaint-done`. Ticket queue
"Manager queue — complaints", needs human; positive feedback
queue "Manager queue — feedback", thanked, no callback promised
unless asked (chip). Duplicate open complaint (same caller +
category + detail) refused in words — an urgent safety complaint
does not block a distinct later safety complaint.

Staff actions (labelled simulated human actions): "Manager
callback completed (simulated)" (stays open for review or closes
feedback), "Complaint reviewed by manager (simulated)" closes —
the review outcome itself is never stated by PIP. Urgent safety
rows are flagged Priority: Urgent.

## 6. Non-patient callers

"I'm not a patient" → who chips: "Wrong number", "Vendor or
delivery", "Sales / solicitor", "Insurer, lawyer or employer",
"Another clinic or lab", back.

- Wrong number → fixed line `nonpatient-done` variant (polite,
  nothing disclosed), closed record in the section, **no ticket**
  (no patient, nothing to action — §10 note).
- Vendor/delivery → message chips (delivery / service visit /
  invoice query) → ticket queue "Non-patient messages — office",
  no patient information shared, no transfer promised.
- Solicitor → polite decline line, closed record + ticket state
  "Solicitor declined politely — no information shared
  (simulated)" so the office can see it; no callback promised.
- Insurer/lawyer/employer → consent-gate line (dynamic `tts:`):
  PIP can't confirm whether anyone is a patient or share records
  without the patient's signed consent; request ticketed to staff
  privacy review, queue "Privacy review — third-party requests".
  Staff action: "Privacy review completed by staff (simulated)"
  closes — disclosure, if any, is a staff decision never stated
  by PIP.
- Another clinic/lab → message taken, queue "Circle-of-care
  messages — staff verify", staff verify before anything is
  shared; PIP shares nothing on the call.
Duplicate open non-patient message (same caller + type) refused.

## 7. Caregiver / proxy consent

"Calling for someone else" → patient chips (synthetic): "Calling
for Maya Patel", "Calling for Sam Rivera", "Calling for Grace
Liu", plus "Record who may call for me" (consent capture, below).

- Consent on file (Maya → Alex Patel, scope appointment help +
  messages): line states the recorded consent and its scope
  limits (not results/records — those need their own gates);
  request chips "Appointment help for Maya" / "Leave a message
  for Maya" → ticket queue "Caregiver / proxy — consent on
  file", detail carries proxy + scope. No clinical disclosure.
- No consent (Sam) or revoked (Grace): fixed line
  `proxy-no-consent` — PIP can't share or change anything for
  that person; message-taking only + staff review. Message chip
  → ticket queue "Caregiver / proxy — staff review", state
  "Message taken only — no consent on file (simulated)" (revoked
  wording when revoked). Nothing disclosed, nothing changed.
- Consent capture: identity gate first (Phase 9 two identifiers,
  stated identity must be the caller; failure → message-taking +
  staff review ticket, nothing recorded). Verified → caregiver
  sample chip + scope chips ("Appointment help and messages" /
  "Messages only") → consent record **pending staff confirmation**
  + ticket queue "Consent records — staff confirm". Staff action
  "Consent confirmed with patient by staff (simulated)" activates
  it; only then does the proxy flow treat it as on file.
- Consent list in the section with staff action "Revoke consent
  (simulated staff action)"; revocation is honoured immediately
  by the proxy flow (present → revoked probe). Double-tap safe.

## 8. Language / interpreter + accessibility preferences

Language: language chips (French, Punjabi, Mandarin, Spanish,
Arabic, "Another language — staff to confirm") → interpreter
chips ("Book a human interpreter for my visit" / "Preference
only — no interpreter needed" / "Interpreter for callbacks too")
→ confirm (dynamic `tts:`: PIP does not interpret; staff book a
human interpreter, simulated task) → preference persisted per
patient + ticket queue "Language & interpreter booking", state
"Interpreter booking task — staff book a human interpreter
(simulated)" or "Language preference recorded (simulated)".
Fixed line `language-done`. Updating the preference replaces the
persisted preference and files a new task ticket; an identical
open task is refused as duplicate. Staff action: "Interpreter
booked by staff (simulated)" / "Preference noted by staff
(simulated)" closes the task; the preference stays on file.

Accessibility: preference chips ("Large print", "Plain language",
"TTY / relay note", "Support person with me", "Quiet waiting
area") → support-person chip if not already chosen ("Support
person will come with me" / "No support person") → confirm
(dynamic `tts:`: PIP can't connect TTY/relay or provide ASL in
this demo; staff note the preference and arrange the format /
support, simulated task) → preference persisted per patient +
ticket queue "Accessibility preferences", state "Format/support
request — staff to arrange (simulated)". Fixed line
`accessibility-done`. Staff action: "Format/support arranged by
staff (simulated)" closes the task; preference stays on file.
Duplicate identical open request refused; a changed preference
updates the persisted record.

## 9. Ticket / timeline / search / export / CC / activity sync

New `SavedTicket` fields (absent on older tickets, nothing
fabricated): `opsKind` ("hold" | "voicemail" | "mass-reschedule" |
"complaint" | "non-patient" | "proxy" | "language" |
"accessibility"), `opsState` (human-readable), `opsQueue`,
`opsDetail` (the structured intake in words, incl. position,
safe-to-leave-message, consent scope, preference), `opsTurnaround`
(the promise: callback window / manager callback / staff task).
Ticket panel shows a labelled "Call-center operations
(simulated)" row; inbox rows show an operations line; search
indexes all five plus timeline labels; CSV gains Operations kind /
state / queue / detail / turnaround; JSON gains the same keys
(null when absent). Timeline event types: hold-joined,
hold-abandoned, callback-when-free, voicemail-left,
voicemail-callback, mass-reschedule-offer, mass-reschedule-outcome,
complaint-filed, complaint-reviewed, nonpatient-message,
proxy-message, consent-recorded, consent-revoked,
language-preference, accessibility-preference. Command Center
gains an operations-queues summary panel (counts derive from the
operations store, same numbers as the section strip). Hero
activity cards label operations tickets by their actual event
("Virtual Hold", "Voicemail Callback", "Schedule-Change Offer",
"Complaint — Manager Queue", "Non-Patient Message", "Caregiver
Message", "Interpreter Booking", "Accessibility Preference");
queue tickets never claim "Call Answered" / "Call Transferred".

Generic inbox "Mark resolved" on an operations ticket also
closes/syncs the linked open operations record (Phase 12 N1
pattern) as "Closed by staff from inbox (simulated)" —
housekeeping only: no complaint is reviewed, no consent is
granted, no appointment is cancelled, no interpreter is booked by
that action; ticket outcome + timeline say so, and section/CC
counts drop in-session (reload deps `[tick, tickets]`).

## 10. Voice lines (Kokoro ×3, speak text = on-screen text)

Fixed lines, `scripts/gen-voices-phase13.py`, each < 92,160 B:
`ops-menu`, `hold-done`, `voicemail-greeting`, `voicemail-done`,
`complaint-done`, `nonpatient-done`, `proxy-no-consent`,
`language-done`, `accessibility-done`. Dynamic lines (position /
wait, confirm summaries, consent scope, mass-reschedule offer,
consent-gate wording) use `tts:` exact text. Queue/staff surfaces
are not call scenes and carry no spoken line. Every operations
call scene reuses the call's voice capture + talk timer + 60 s cap.

## 11. Negative / alternative cases (all probed)

Hold: emergency screen → Phase 9; join (position + wait stated)
→ keep holding → abandon → callback-when-free ticket; callback
instead; duplicate hold refused; staff reached / callback
completed / no-answer retry; abandon at menu files nothing.
Voicemail: greeting; each category; urgent → Phase 9 not
voicemail; safe / not-safe wording on ticket + staff callback;
duplicate refused; red-flag seed first + urgent; schedule
callback → Phase 7 callback scene on same ticket; double-tap
schedule/complete refused. Mass reschedule: response before
approval refused; approve (double-tap refused) → partial
responses (accept / waitlist / callback / decline-not-cancelled)
→ batch still open → all outcomes → complete; in-call Maya
before/after approval + second response refused; Sam no-offer.
Complaints: service / care / safety-not-unsafe / safety-unsafe →
URGENT + Phase 9; feedback; no admission/liability wording
anywhere; CPSO neutral; duplicate refused; manager callback +
review. Non-patient: wrong number (no ticket, nothing
disclosed); vendor; solicitor; insurer consent gate (nothing
confirmed); other clinic circle-of-care; duplicate refused.
Proxy: consent present (scope honoured) / absent / revoked →
message-only; consent capture identity pass → pending → staff
confirm → proxy flow honours it; identity fail records nothing;
staff revoke → flow refuses again. Language/accessibility:
preference + task, persistence across reload, update replaces,
duplicate refused, staff close keeps preference, no-interpret /
no-TTY-ASL wording. Voice: non-whitelist clarifies, exact chip
voice commits; urgent chip + urgent voice interrupt to Phase 9.
Sync: search + real CSV/JSON downloads with operations fields;
generic-resolve sync; two-tab operations + ticket sync;
persistence; fresh-link reset; 390/834/1440 zero overflow; zero
console errors; full regression (whitelist, Phase 9 + fixround,
rebrand + fixround, merge, Phase 10 probes, Phase 11 probes,
Phase 12 probe).

## Deviations from roadmap wording

None in scope. Four honest-shape notes: (1) the mass-reschedule
fictional day list lives in the operations store (roadmap:
"fictional day list") rather than mutating Phase 10 lifecycle
board appointments, so the batch can never silently cancel or
move a board appointment; accepted rebooks are recorded as
outcomes on the board + ticket. (2) A wrong-number call files no
ticket (no patient, nothing to action, nothing disclosed); the
closed record is visible in the operations section. Every other
flow files its own ticket. (3) Complaints route to a labelled
manager queue owned by Priya — Reception in this demo's staff
list (no separate manager identity exists in the sample data);
the queue name and callback promise carry the manager routing.
(4) Voicemail "messages" are synthetic sample summaries chosen by
chip — no audio is recorded and no real voicemail box exists;
aging labels are simulated sample values.
