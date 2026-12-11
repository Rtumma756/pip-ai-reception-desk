# PIP — AI Reception Desk: original-scope audit

**Date:** Dec 11, 2026 (~8:30 a.m. EST) · **Directed by:** the user — "U can check the
original scope and business flows given to you if anything was missing."
**Production audited:** https://pip-ai-reception-desk-rtumma756.vercel.app
(Phase 6 fix-round build, commit `1fa35ed`, deployment `dpl_DSBDm6izJ5MUxQFgNb9LB4objhnD`).

**Method.** (1) The two original concept GIFs (`public/pip-demo.gif`,
`public/pip-mascot.gif`) were frame-extracted (16 frames each; both are 60-second
loops of six ~10-second scenes) and read literally — the images are the source of
truth for the original scope. (2) `docs/PHASE2.md`–`PHASE6.md` + `VOICE-SMOOTHING.md`
read in full; all 31 QA/investigation docs mined for deferrals and carried-over items.
(3) Production probed live with fresh headless-Chrome probes (multiple isolated
profiles, real export downloads, stubbed `SpeechRecognition`, fake clock for the 60s
cap, 390px emulation). Headless limits, plainly: no mic/speakers, so real audio,
real recognition accuracy, and iOS push-to-talk were not verified — voice was judged
from transcript, "You said:" lines, timers, and stubbed results. 390px was viewport
emulation, not a real device.

---

## What the original GIFs depict

**`pip-demo.gif`** (header "AI RECEPTION DESK / PRODUCT CONCEPT"). Every scene: dark
navy, headline block, standing subcopy **"One business number. / Every callback tied
to its ticket."**, a right-hand card, and a bottom progress bar with six steps —
**Incoming · AI intake · Ticket · Schedule · Callback · Outcome**.

1. **INCOMING CALL** — "A missed appointment. / An incoming call." Card: "Incoming
   call / **Maya Patel**", waveform, caller: *"My installation was scheduled for
   today. The technician hasn't arrived."* (A missed **technician/installation**
   visit, not a clinic appointment.)
2. **AI RECEPTIONIST** — "AI answers / and asks what happened." Card: "AI
   receptionist / **Intake in progress**", *"I can help get this to the right team.
   Can I confirm your case reference?"* (Intake includes **routing to the right
   team** and **confirming a case reference**.)
3. **SERVICE DESK** — "The conversation / becomes a ticket." Card: "**Ticket
   SR-1042** / **Missed installation**", *"Customer reports a missed technician
   visit. Next action: confirm a new appointment."* (Ticket has an SR-style number,
   a title, a summary, an explicit **next action**.)
4. **SCHEDULING** — "Staff review the notes / and schedule a callback." Card:
   "Schedule callback / **Maya Patel**", *"Today at 3:00 p.m. Toronto time /
   Purpose: confirm the approved slot."* (A distinct **staff step**: review notes,
   then schedule, with a **purpose**, an explicit **timezone**, and a slot
   **approved** before the callback.)
5. **OUTBOUND CALL** — "The AI calls back / at the agreed time." Card: "Outbound
   callback / **Connected**", *"We have Thursday at 10 a.m. available. Maya confirms
   the appointment."* (The AI **places the outbound callback call**, offers the slot
   on that call, the customer confirms on that call. The rebooking happens on the
   callback, not the inbound call.)
6. **TICKET TIMELINE** — "The outcome stays / with the original ticket." Card:
   "Ticket SR-1042 / **Appointment confirmed**", *"Inbound call captured / Callback
   completed / Thursday at 10:00 a.m. / Logged"* (An event **timeline** on the
   original ticket.)

**`pip-mascot.gif`** (header "PIP / AI RECEPTION DESK / MASCOT CONCEPT"). Six states,
each with its own colour and expression, bottom strip **Warm · Empathetic · Curious ·
Calm · Reassuring · Delighted**:

1. **WARM** (mint/teal) — "A new caller" — *"Hi, this is Pip, your AI receptionist.
   How can I help today?"*
2. **EMPATHETIC** (peach/orange) — "A missed appointment" — *"You set time aside and
   nobody showed. I'm sorry. Let's get this sorted."*
3. **CURIOUS** (lavender) — "An unclear reference" — *"I heard either 1042 or 1043.
   Could you read the last digit again?"* (**Reference-number disambiguation**.)
4. **CALM** (sky blue) — "A frustrated caller" — *"I can hear how frustrating this
   has been. Would you like me to get someone on the line?"* (**Human handoff**
   offer.)
5. **REASSURING** (pink) — "Scheduling a callback" — *"Would 3 p.m. Toronto time
   work for you? I'll add that to your ticket."* (Callback time **negotiated in-call**,
   timezone stated, explicitly **added to the ticket**.)
6. **DELIGHTED** (yellow) — "A confirmed follow-up" — *"Thursday at ten is confirmed.
   Thanks, Maya. You're all set!"*

No buttons, phone keypad, dashboard, settings, or notifications appear in either GIF.

**Scope-drift note.** No phase doc records a decision to drop any of the above. The
clinic framing (Maplewood Family Clinic, Dr. Lee, Nurse Alex) first appears in
PHASE4.md as *"Defaults describe the small clinic the demo scenarios imply"* — inferred
by the builders, not sourced from the GIFs. The rebook-on-inbound-call interpretation
was set at Phase 1 (commit `b94945e`), before any phase doc. Almost nothing in the
phase docs is explicitly deferred; the only explicit out-of-scope list is PHASE6.md's
(no real audio recording/playback; no matcher/numbering/status changes).

---

## Coverage table

| # | Original-scope item | Verdict | Evidence (production today) |
|---|---|---|---|
| 1 | Hero page using the GIFs, excellent UI | **Built** | Mascot GIF + poster, six states clickable (aria-pressed, panel updates), demo GIF showcase, "Try the demo" path, honest "Simulated" labelling. Demo GIF loads from GitHub raw and can be slow/abort on first load; poster covers it. |
| 2 | Mascot PIP, six states with own colour/expression | **Built** (in GIF + state strip; in-call mood changes Warm→Delighted) | State strip clickable; intake beats change mood. Per-state colour lives in the GIF/strip, not a live-rendered mascot. |
| 3 | **Incoming** — incoming-call moment, caller identified | **Built** | Per-scenario "INCOMING CALL / Maya Patel / …" with Answer/Decline; Decline files a message ticket (verified Maya + Jordan). |
| 4 | **AI intake** — PIP asks what happened, conversation captured | **Built** | Beat-by-beat intake, chips + real voice input (stub-verified: interim "Heard:", "You said: … · matched … · 0:02", listening timer, per-line + total talk time, 60s cap saves text). |
| 5 | Case reference confirmation + digit disambiguation (1042/1043) | **Missing** | No reference field anywhere in `app/`; the Curious beat was repurposed to the slot question. Depicted in **both** GIFs. |
| 6 | Routing to the right team | **Partial** | Assign-to-staff exists (Priya/Dr. Lee/Nurse Alex); no intake routing/triage or "right team" moment. |
| 7 | Human handoff for a frustrated caller | **Missing** | No escalation/transfer path; Decline (message taken) is the inverse. Calm beat repurposed. |
| 8 | **Ticket** — conversation becomes a ticket, live, persisted | **Built** | Live panel updates beat by beat; files on first caller reply (deliberate PHASE2 rule: "answering alone files nothing"); inbox filters incl. Cancelled; detail + transcript; assign/note/resolve; persists across reload; cancelled = no actions. |
| 9 | Ticket identity/title/summary/next action (SR-1042 shape) | **Partial** | PIP-1001 numbering, need, outcome present; no summary/next-action field; SR-style identity is part of the domain question (see Options). |
| 10 | **Schedule** — slot booked | **Built** (all 3 scenarios) | Maya rebook, Jordan new-patient, Sam reschedule all book slots shown on ticket/detail/export; Sam cancel correctly books nothing. Note: slot is booked + confirmed on the **inbound** call, whereas the GIF confirms it on the callback. |
| 11 | Staff review notes → schedule callback, with purpose + Toronto time | **Partial** | Dashboard/assign/notes approximate "staff"; callback scheduling exists (ended call / declined ticket / inbox detail, persists, cancelled excluded) but there is **no review step, no purpose field, no timezone label**, and the callback **time is not shown in inbox/dashboard rows** (detail + call screen only). |
| 12 | Callback negotiated in-call, added to the ticket | **Partial** | Callback is scheduled **after** the call, not negotiated during it; it is tied to the same ticket record (verified: same ticket, no duplicate, outcome retained). |
| 13 | **Callback** — AI calls back at the agreed time, offers slot, customer confirms | **Missing** | The build schedules a callback time but never simulates PIP placing the call. The GIF's climax (Schedule→Callback→Outcome) collapses into post-call scheduling; outcome is completed inbound. **Biggest flow divergence.** |
| 14 | **Outcome** recorded on the ticket | **Built** | Confirmed/Cancelled/Message taken on ticket, dashboard history, CSV/JSON export (real downloads read: outcome, callbackTime, callerSaid, talkTime). |
| 15 | Ticket timeline (Inbound captured / Callback completed / outcome / Logged) | **Missing** | Transcript + detail + history approximate it; no event timeline, and "Callback completed" can never be logged because the outbound call never happens. |
| 16 | Every callback tied to its ticket | **Built** | Every callback tested (3 entry points × Maya/Jordan/Sam) landed on the same record, moved it to Scheduled, persisted. Not Maya-only. |
| 17 | Domain: missed technician installation / service desk | **Diverged** | Built as a family clinic (Maplewood Family Clinic, PIP-1001). User has phone-approved the clinic build repeatedly ("Rest seems ok", Dec 10). His call — see Options. |

**Business-flow verdict.** As *implemented*, Incoming → AI intake → Ticket → Schedule
→ Callback → Outcome is present, connected, and working in all three scenarios, with
no stubbed or dead-ended step and dashboard counts agreeing with the inbox at every
stage. Against the *depicted* flow, two steps are not what the GIF shows: **Callback**
is a scheduled time, not the AI's outbound call (item 13), and the **staff
review/purpose/timezone** half of Schedule is absent (item 11); the **timeline** that
closes the loop (item 15) is missing. Intake details depicted in both GIFs — case
reference (5) and human handoff (7) — are absent.

---

## Carried-over items, judged against the original scope

- **Replay does not reset the voice picker** (flagged Dec 9; user did not ask for a
  change). Confirmed still so. Not original scope; keeping the chosen voice is
  defensible UX. **Leave; option if he wants it reset.**
- **Inbox-resolve during a live call overwritten by next beat's re-file.** Now
  signposted ("Changed from the inbox" hint shows, clears after re-file); the rule
  itself is unchanged (PHASE5.md §4). Brief says user's call — **not built; option.**
- **`?fresh=1` does not reset the tour-seen flag.** Confirmed: fresh resets
  tickets/counter only; a shared-link recipient who visited before sees no tour.
  Previously left as-is. **Option (tiny fix).**
- **Second-tab concurrent-write race** (last-write-wins can lose a ticket). Noted in
  QA, never observed, out of demo scope. **Leave.**
- **Beat-0 ticket not filed until first reply** (incl. a capped 60s message left
  unfiled if abandoned). Deliberate PHASE2 filing rule, not a gap. **Leave; noted.**
- **Declined view has no "Try another scenario"** (D1 investigation observation).
  Minor UX dead-end feel. **Fold into Phase 7 as a minor fix.**
- **Open ticket detail persists under excluding filter/search.** Minor. **Fold into
  Phase 7 as a minor fix** (detail closes when its ticket is filtered out).
- **Calm voice slowness** (pauses up to ~1.26s; never re-tuned). His phone test
  decides. **Leave.**
- **GIFs from GitHub raw / 5s audio timeout false-fallback.** Infrastructure
  constraints of the free deploy path; poster + TTS fallback cover them. **Leave.**

---

## Decision: build Phase 7 (clearly original scope, missing/partial, demo scale)

Authorized by the user's advance approval ("Move forward will all phases for pip till
complete") + "u can fix that and move forward with other phases and scope pending."
All simulated, localStorage, free, honestly labelled. New spoken lines generated with
the existing offline Kokoro pipeline (free; model + venv present on the VM), 3 voices,
speak text identical to on-screen text.

1. **Simulated outbound callback call** (item 13 — the depicted Callback step). From a
   Scheduled ticket (inbox detail, dashboard, and the ended-call screen after
   scheduling): "Simulate callback call" → PIP calls back, references the ticket and
   purpose, confirms the booked slot with the caller (chips + voice input, "You said:"
   capture applies), outcome logged on the same ticket, status → Resolved with
   "Callback completed". Declined/message tickets with a callback get the same scene
   adapted (PIP follows up on the message).
2. **Ticket timeline** (item 15). Event log on ticket detail — Inbound call captured,
   Ticket created, Slot booked, Callback scheduled (purpose + Toronto time), Callback
   completed, Outcome logged — with timestamps, persisted; pre-Phase-7 tickets derive
   what they can from existing fields.
3. **Callback purpose + Toronto-time label** (item 11). Purpose captured at scheduling
   (sensible per-scenario default, editable), shown on ticket/detail/rows/export;
   callback times labelled "Toronto time".
4. **Callback time in inbox + dashboard rows** (item 11 partial).
5. **Case reference + disambiguation** (item 5). Maya intake gains the Curious beat:
   PIP asks to confirm the case reference, hears "1042 or 1043", caller confirms the
   last digit (chips + voice); reference stored on the ticket, shown in detail/export.
   PIP numbering unchanged (SR-style identity stays an option).
6. **Human handoff** (item 7). "Speak to a person" available during intake; PIP's
   Calm line offers to get someone on the line; simulated handoff flags the ticket
   "Needs human", outcome recorded, assignable from the inbox.
7. Minor folds: "Try another scenario" on the declined view; detail pane closes when
   filter/search excludes its ticket.

## Options for the user's choice (not built)

- **Domain identity** — re-skin to the GIFs' missed-installation/service-desk world
  (SR-1042 tickets, technician scenarios, staff names, all voice lines regenerated).
  Cost: large — every scenario script, line, and label changes; the clinic build he
  has repeatedly phone-approved would be replaced. Benefit: matches the concept GIFs
  literally. **His call.**
- **Staff review queue + slot approval** as a distinct workflow (review state,
  approve-slot action before callback). Cost: moderate; dashboard/assign/notes +
  Phase 7 purpose field approximate it. Benefit: completes the depicted staff step.
- **In-call callback negotiation** replacing post-call scheduling (PIP agrees the
  callback time during intake, per the Reassuring line). Cost: moderate script/flow
  change across scenarios. Benefit: literal GIF fidelity; Phase 7's outbound call
  already completes the depicted arc without it.
- **Intake routing rules** (auto-assign by need/team). Cost: small–moderate; rules
  are ambiguous without his input. Benefit: "right team" made real.
- **Carried nits** — Replay resets voice picker; re-file rule change so inbox-resolve
  wins during a live call; `?fresh=1` also resets tour-seen; Calm voice re-tune.
  Each tiny; none is original scope. His call.
