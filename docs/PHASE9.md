# PIP Phase 9 — Safety & trust front door

Date: 2026-12-11. Stage: Phase 9, Preview only, branch
`pip-rebrand-wholesome` (base HEAD `531de1d`, rebrand SHIP). Do not
touch production or any production alias; never re-pin
`dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`. Parent sequences UAT/merge.

Origin: `docs/WHOLESOME-ROADMAP.md` Phase 9. Brand: PIP — AI Front
Desk & Contact Center, white/ice-blue system (`docs/REBRAND.md`);
Maplewood Family Clinic is the sample business. Everything simulated,
localStorage, free, "Simulated" labelling on every new surface.

Boundaries that never move: PIP never triages, diagnoses, advises,
approves prescriptions, or discloses results. Urgent → emergency
guidance wording + a human-owned ticket. No real telephony/SMS/email,
no real identity proofing, no health-card numbers, no fake stats.
Excluded items are labelled "not performed" where a caller might
otherwise assume they happen (this demo cannot call 911/988/811).

Template patterns (~/workspace/design-templates/TEMPLATES.md): every
new call scene is P8 (call — every state explicit in words, chips +
voice, talk timer); ticket/morning-queue rows are P5 compact rows
under a single toolbar/filter row (Dec 7 declutter standard); ticket
detail additions are P6 labelled rows; settings additions are P9/W5
labelled fields. Status/priority is always labelled text, never
colour alone. Contrast ≥4.5:1, focus-visible, reduced-motion, 390px
zero overflow.

## 0. Architecture — a safety layer beside the beats, not inside them

`app/demo.tsx` is 83,916 / 92,160 bytes (per-file deploy cap; the
deploy script silently skips over-cap files). New code therefore
lives in a new module, `app/safety.tsx` (precedent: `app/review.tsx`,
`app/scenarios.tsx`): red-flag list + urgent branches, FAQ answers
from the profile, identity records/check, phone validation, the
after-hours clock logic, and the safety scene/panel components.
`app/demo.tsx` keeps the call state machine and decides what a safety
action means for the ticket (same split as Phase 8 review).

The safety layer is an interruptible overlay scene, like the Phase 7
handoff offer: opening it does not move the scenario beat; closing it
returns to the exact beat. That is what keeps the 3 scenarios, the
callback arc, and every existing regression beat byte-identical.

Entry points, reachable from call start and mid-call (never during
the callback-negotiation offer, which is a yes/no moment; urgent
voice keywords still interrupt even there):

- A labelled chip row in the call panel, under the reply chips:
  **"This is urgent"**, **"Clinic questions"** (FAQ),
  **"My appointment details"** (identity gate). Beside the existing
  "Speak to a person" handoff button — urgent and handoff compose:
  an urgent ticket is also flagged Needs human and routed R1-style
  to Nurse Alex.
- Voice keywords, checked before the chip matcher at every beat
  (explicit keyword lists only — the matcher never guesses):
  urgent/emergency/red-flag words → urgent scene (specific branch
  when the words name one); hours/parking/directions/services/
  what-to-bring → FAQ answer; "my appointment details" → identity
  gate. Anything else falls through to the existing matcher
  unchanged. A keyword turn is saved on the transcript with heard
  words + talk time, matched to its safety chip label.

## 1. Urgent-symptom escalation

Fixed red-flag list, shown verbatim in the urgent scene (PIP does not
assess which applies — the caller picks, or none):

chest pain or pressure · trouble breathing · signs of stroke (face,
arm, speech) · severe bleeding · fainting or unresponsive · severe
allergic reaction · thoughts of harming yourself · poisoning or
overdose.

Opening line (Kokoro, speak text = on-screen text):
"If this could be an emergency, please hang up and call 911 now.
I can't assess symptoms, and this demo cannot call for help."

Branches (chips + voice keywords; each branch line is Kokoro):

| Branch | Guidance given | Ticket |
|---|---|---|
| Emergency / red flag (911) | Hang up, call 911 now, or ask someone near to call; demo cannot call for help; PIP can't assess symptoms | URGENT |
| Thoughts of harming myself (988) | Call or text 988 (Suicide Crisis Helpline); if you might act, call 911; demo cannot call | URGENT |
| Poisoning / overdose | Ontario Poison Centre 1-800-268-9017; very unwell → 911; demo cannot call | URGENT |
| Not sure — nurse advice | Health811: dial 8-1-1 for nurse advice in Ontario; emergency → 911 | URGENT (advice sought, human follow-up) |
| Not an emergency — back to my call | Returns to the beat; no ticket change | — |

Ticket semantics: `priority: "Urgent"`, `needsHuman: true`, status
"Open — URGENT, needs human", routed to Nurse Alex with reason
"Urgent escalation — human follow-up (simulated)", timeline event
"Urgent escalation (simulated)" with the branch, outcome naming the
guidance given. Mid-call, the SAME ticket is upgraded (a booked slot
already on it is not erased from the record; status/priority carry
the urgency). Before any reply, the urgent action files the call's
ticket itself — an urgent caller is never lost because intake never
started. The scene ends with "End simulated call" (back to picker;
ticket stays URGENT) and, for demo purposes, "I'm safe — back to my
call". PIP never asks follow-up symptom questions.

## 2. Call-opening recording / privacy notice

Decision (spec's to make): **non-blocking banner at call opening**,
not a blocking interstitial. Rationale: a notice must never delay an
urgent caller, and a blocking step would break every existing
scenario beat/regression script. The banner sits above PIP's line
from the moment the call is answered, before any intake:

"Before we start: this simulated call may be recorded for the demo.
Please don't share real health information." (Kokoro line; a
"Hear notice" button speaks exactly that text.)

First hearing: banner expanded with "Got it" (persisted
`pip-privacy-seen-v1`). After that, later calls show the one-line
form ("Simulated call — may be recorded for the demo. Don't share
real health information." + Hear notice). The greeting beat and its
recording are unchanged. The notice state is also on the incoming
screen fineprint so it is visible before answering.

## 3. Two-identifier identity gate

Before any patient-specific disclosure. General FAQ information
never requires the gate (stated in the FAQ scene and here).

- **State, don't confirm:** PIP asks the caller to *state* two
  identifiers — full name **and** case reference (or the synthetic
  date-of-birth-style code on the demo record). PIP never offers a
  name/reference for a yes/no, never asks for a health-card number
  (the ask line says so), and on failure never says which identifier
  was wrong.
- Synthetic demo records (labelled as such in the scene, so the demo
  is playable): Maya Patel — ref 1042 / code 03-14; Sam Rivera —
  ref 2077 / code 11-02. Jordan Lee is a new patient: no record, so
  the gate correctly cannot verify him.
- Input: two text fields + demo chips ("Maya Patel + 1042",
  "Sam Rivera + 2077", "I don't know my reference") + voice keywords
  for the chips. Name match is case/space-insensitive full name;
  second identifier accepts the reference or the code (format-
  tolerant: `0314`, `03/14`, `March 14`).
- **Integration with the case-reference beat:** if Maya already
  confirmed her reference on this call (Phase 7 beat), that counts
  as the second identifier — the gate then asks only for the full
  name to be stated, and says why. The beat itself is unchanged.
- Verified → Kokoro confirmation line, then the disclosure panel
  (dynamic text, spoken via exact-text TTS — see §7): the synthetic
  record's appointment summary, plus this call's ticket status/slot
  when one exists. Timeline event "Identity verified (simulated)".
  `identityState: "verified"` on the ticket.
- Failed / doesn't know → Kokoro failed line: no disclosure, general
  info offered (FAQ button), and a **callback to the number on file**
  ticket: status "Open — identity not verified", need "Appointment
  details — identity not verified; callback to number on file",
  `identityState: "failed"`, needsHuman, routed Priya — Reception
  (front desk owns identity callbacks), timeline event. The number
  on file is never read out. Mid-call, the same ticket carries the
  failure; the booking flow can still continue afterwards.

## 4. After-hours mode

- **Simulated clock toggle** on the incoming screen: "Simulated
  time: Open hours" / "After hours (8:40 p.m.)". Business settings
  are the source of truth for what "closed" means: the profile gains
  structured `openTime`/`closeTime` (default 09:00/17:00, editable
  in settings) beside the display `hours` text; the simulated 8:40
  p.m. clock is after-hours only when it falls outside
  open–close — edit close to 9:00 p.m. and the same toggle reads
  "within open hours" and no preamble plays.
- Answering after hours opens the **emergency preamble** scene
  (Kokoro line): clinic closed in this simulated demo; emergency →
  911. Panel shows hours from settings + the promise. Choices:
  "This is urgent" (→ §1), "Clinic questions" (→ §5, no gate),
  "Leave a request for the morning queue" (→ normal scenario beats;
  the ticket is labelled after-hours).
- Routine after-hours tickets: `afterHours: true`,
  `promisedWindow: "Next business day by 10:00 a.m. Toronto time"`,
  timeline event "After-hours request — morning queue", inbox row
  labelled "After hours · morning queue", detail rows, search and
  export fields. A booking completed after hours still books (the
  demo's slots are simulated) but the ticket keeps the after-hours
  label + promise so staff review it in the morning queue.
- Urgent after hours: §1 exactly, plus `afterHours: true` — the
  urgent tier outranks the morning queue; guidance is immediate,
  ticket is URGENT.
- **Morning queue view** in the Command Center: "Morning queue —
  after-hours requests (simulated)", P5 rows (ticket, caller, need,
  priority text, promised window, status), urgent first, clicking
  opens the ticket detail. Empty state explains how requests land
  there. Declining an after-hours call also files into the queue.

## 5. FAQ intent — answered from business settings only

Chips + voice keywords: **Hours** · **Directions & parking** ·
**Services** · **What to bring**. Answers are composed at answer
time from the business profile — the single source of truth:

- Hours → `profile.hours` (+ after-hours note when the simulated
  clock is closed).
- Directions & parking → new `profile.address` + `profile.parking`.
- Services → `profile.services` list.
- What to bring → new `profile.whatToBring`.

Editing settings changes the next answer (probe-verified). No facts
beyond settings: an empty field answers honestly ("The clinic
hasn't listed parking details in this demo — staff can confirm on a
callback.") rather than inventing. FAQ files no ticket, needs no
identity gate, and returns to the beat. Settings form gains the new
fields (address, parking, what to bring, open/close times) with the
same save/refusal rules as Phase 4.

## 6. Phone capture (closes the roadmap hero-copy defect)

Simulated phone-number capture in intake, so "phone number captured"
is true in flow:

- Optional panel in the call panel from the first intake beat (and
  on the ended-call screen if still empty): "Callback phone
  (simulated — synthetic numbers only, e.g. 416-555-0142). Optional
  — your booking doesn't depend on it. Please don't enter a real
  number." Input + Save + a synthetic chip ("Use 416-555-0142") +
  Hear-the-ask button (Kokoro line). Never required to complete a
  booking; skipping is silent and final for that call view.
- Format-tolerant validation: punctuation/spaces ignored; 10 digits,
  or 11 starting with 1; stored/displayed as `416-555-0142` style.
  Invalid input → plain inline error, nothing stored, call
  unaffected. `555-01xx` synthetic range is recommended in copy;
  other well-formed numbers are accepted but labelled simulated on
  the ticket (the demo cannot verify a number is synthetic — stated
  plainly).
- Stored `phoneNumber` on the ticket; shown in the live panel,
  inbox detail, morning queue is not required to show it, search
  indexes it, CSV/JSON export carries it, timeline event "Callback
  phone captured (simulated)". Re-saving replaces it (event detail
  updates, no duplicates).

## 7. Voice lines

New fixed spoken lines via the offline Kokoro pipeline
(`scripts/gen-voices-phase9.py`, precedent phase 8), ×3 voices,
speak text = on-screen text, each MP3 < 90 KB:

`privacy-notice`, `urgent-menu`, `urgent-911`, `urgent-988`,
`urgent-poison`, `urgent-811`, `faq-intro`, `identity-ask`,
`identity-failed`, `identity-ok`, `afterhours-preamble`,
`afterhours-queued`, `phone-ask`. 13 lines × 3 = 39 MP3s.

Dynamic lines (FAQ answers from settings, identity disclosure,
after-hours promise panel) cannot be pre-recorded without the
recording lying after a settings edit. They are spoken by the
browser TTS fallback reading the exact on-screen text
(`speakLine` gains a `tts:` line-id prefix that skips the recording
lookup — no 404, no mismatched audio). Voice capture + talk timer
work in every new call scene (same mic control; safety chips are
voice-matchable); the matcher never guesses.

## 8. Data model / export / search / timeline

`SavedTicket` gains (all optional; old tickets derive honestly —
absent priority reads "Normal", absent flags read as not-after-hours
/ not-verified, nothing fabricated): `priority: "Urgent" | "Normal"`,
`phoneNumber`, `afterHours`, `promisedWindow`,
`identityState: "verified" | "failed"`, `urgentBranch`.

CSV columns added: Priority, Callback phone (simulated), After
hours, Promised window, Identity. JSON equivalents (`priority`,
`phoneNumber`, `afterHours`, `promisedWindow`, `identityState`,
`urgentBranch`) with blank/null conventions. Search indexes priority,
phone, after-hours/morning-queue wording, promised window, identity
state, urgent branch. Timeline types added: `urgent-escalation`,
`identity-verified`, `identity-failed`, `after-hours`,
`phone-captured` (ranked in `TIMELINE_ORDER`).

Command Center Needs Attention counts URGENT tickets in its
high-priority subset wording. Activity cards: an urgent ticket
surfaces as "Call Transferred — urgent, needs human (simulated)"
via the existing handoff card path (needsHuman), no new fake events.

## 9. Acceptance checks (builder; independent QA follows separately)

tsc + lint + build clean; headless probes (tap + stubbed voice —
real audio/recognition never claimed): urgent from call start and
mid-call, each branch's guidance + URGENT ticket + routing; privacy
notice first/subsequent; identity pass (ref + code variants),
identity fail (wrong ref, wrong name, don't-know) with no disclosure
and callback-to-number-on-file ticket, gate after Maya's reference
beat, FAQ without gate; after-hours preamble → urgent vs routine
morning queue + promised window + morning-queue view, close-time
edit flips the toggle; FAQ four answers + settings edit changes
answer + empty-field honesty; phone valid/invalid/skip, stored +
detail + export + search; regression: 3 scenarios, callback arc,
review queue, routing, handoff, activity-card sync, Command Center
figures, multi-call integrity, exports literal, search, tour/share;
390px zero overflow; zero console errors; file sizes < 92,160.
Preview deploy verified by markers; production untouched.

## 10. Limitations

Simulated only; localStorage only; identity records are synthetic
and shown in-scene so the demo is playable — this is not identity
proofing and says so; the simulated clock is a toggle, not a real
schedule engine (weekends/holidays not modelled); FAQ/identity
dynamic lines use browser TTS, not Kokoro; headless cannot verify
real audio/recognition/iOS push-to-talk — the user's phone test in
real Safari decides those.
