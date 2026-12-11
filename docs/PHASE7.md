# PIP Phase 7 — completing the original concept flow

Date: 2026-12-11. Stage: Phase 7, Preview only. Do not merge to production;
do not touch the production alias. The merge happens later, after
independent QA + live verification + the user's phone test, as usual.

Origin: `docs/SCOPE-AUDIT.md` (Dec 11, ~8:30 a.m. EST) — the original
concept GIFs (`public/pip-demo.gif`, `public/pip-mascot.gif`) audited
against production (Phase 6 fix-round, commit `1fa35ed`). The audit's
verdict: the implemented flow Incoming → AI intake → Ticket → Schedule →
Callback → Outcome works end to end, but against the *depicted* flow the
Callback step is only a scheduled time (the AI never calls back), the
staff-review half of Schedule (purpose + Toronto time) is absent, the
closing ticket timeline is missing, and two intake details depicted in
both GIFs — case-reference disambiguation and the human-handoff offer —
were never built. This phase builds exactly the audit's Phase 7 decision
list, nothing from its Options list.

## What this phase adds

### 0. Split first — `app/demo.tsx` has ~9 KB of headroom

`app/demo.tsx` is **83,240 / 92,160 bytes** against the single-file upload
cap in `scripts/deploy-vercel.mjs` (which SKIPS over-cap files). The
Phase 7 code therefore lands mostly in new files, following the Phase
4/5/6 pattern (`app/business.tsx`, `app/tour.tsx`, `app/share.tsx`,
`app/voice.tsx`):

- `app/callback.tsx` (new) — the Phase 7 module: callback slots +
  scheduler (moved from `demo.tsx`, now with the purpose field), the
  simulated outbound callback scene, the ticket timeline (event type,
  derivation for pre-Phase-7 tickets, timeline view), the Toronto-time
  label helper, and the per-scenario purpose defaults.
- `app/panels.tsx` (new) — `VoicePicker`, `TicketPanel`,
  `TranscriptTurn`, and the waveform bars, moved out of `demo.tsx`
  unchanged in behaviour, so the handoff + Maya-beat wiring fits.
- `app/demo.tsx` keeps the call flow, the ticket store, and decides what
  the new scenes mean for the ticket (the same division as Phase 6).

### 1. Simulated outbound callback call (audit item 13 — the Callback step)

From a Scheduled ticket — reachable from the inbox detail view, from the
dashboard history row, and from the ended-call screen after scheduling
(declined/message view included) — a **"Simulate callback call"** action
runs an outbound-call scene, honestly labelled **"Simulated callback —
no real call is placed"** throughout:

- PIP calls back at the agreed time. The scene card references the
  ticket (number + caller), the callback purpose, the agreed callback
  time (Toronto time), and the booked slot. The spoken line is fixed
  text (so the recording says exactly what is on screen — see §8); the
  dynamic ticket/purpose/slot details live on the card, not in the
  spoken words.
- Booked-slot tickets: PIP confirms the booked slot with the caller —
  reply chips plus voice input with the existing Phase 6 capture
  ("You said:" line, listening timer, talk time, 60 s cap, iOS
  push-to-talk). Confirming logs the outcome on the **same ticket**,
  status → **Resolved**, callback-completed recorded (timeline +
  outcome text). Asking for a different time also completes the
  callback and logs it, but the ticket stays **Scheduled** for
  follow-up — PIP never silently rebooks.
- Declined/message tickets with a scheduled callback get the adapted
  scene: PIP follows up on the message and offers to book/help
  (Thursday 10:30 a.m. offered; accepting books that slot on the same
  ticket and resolves it; declining the time completes the callback and
  leaves the ticket Scheduled for follow-up).
- Cancelled tickets never offer the action (same terminal rule as
  scheduling/assign/notes). A ticket with no scheduled callback never
  offers it either — the scene is the callback that was agreed, not a
  free-floating call.
- The callback conversation is appended to the ticket's transcript
  (PIP line + caller reply, voice capture included), so talk time,
  search, and export all see it. Exactly one ticket per call is
  preserved: the scene only ever updates the ticket it was launched
  from.

### 2. Ticket timeline (audit item 15 — the Outcome step)

Ticket detail gains an event timeline, persisted in the same
localStorage store: **Inbound call captured · Ticket created · Slot
booked · Callback scheduled** (with purpose + Toronto time) **· Callback
completed · Outcome logged** — plus Human handoff / Needs human where
that happens — each with a timestamp. Events are recorded as they
happen from Phase 7 on. Pre-Phase-7 tickets derive what they can from
existing fields (filed time → inbound/ticket-created; a booked slot, a
callback time, a final outcome) **without inventing events or
timestamps they don't have** — derived entries say what is known and no
more. The live call re-filing a ticket never wipes its timeline (same
preservation rule as assignee/notes/callback time).

### 3. Callback purpose + Toronto-time label (audit item 11)

Scheduling a callback now captures a **purpose**: a sensible
per-scenario default (e.g. Maya: "Confirm the rebooked appointment"),
editable before picking a time, stored on the ticket, and shown in the
ticket detail, the inbox/dashboard rows, the callback scene, the
timeline, and the export. Every callback time is labelled **"Toronto
time"** wherever it is shown (scheduler, rows, detail, scene, timeline,
export) — the GIFs state the timezone, so the build now does too.
Pre-Phase-7 tickets with a callback time but no purpose show the time
with the Toronto label and no invented purpose.

### 4. Callback time in list rows (audit item 11, partial)

Inbox list rows and dashboard history rows now show the callback time
(and purpose, when present) directly — previously detail/call-screen
only. Rows keep the P5 list pattern: the data needed to compare is on
the row, no tap forced just to see the callback.

### 5. Case reference + disambiguation in Maya's intake (audit item 5)

Maya's intake gains the depicted **Curious** beat, after her name and
before the slot question. PIP asks to confirm the case reference —
*"Thanks, Maya. Can I confirm your case reference? I heard either 1042
or 1043. Could you read the last digit again?"* — and Maya confirms via
chips ("It ends in 2 — 1042" / "It ends in 3 — 1043") or by voice. The
matcher accepts spoken digits and digit words ("two", "1042", "one zero
four two", "ends in three", …) and **never guesses**: hearing both
candidates, or neither, is a no-match (saved, retry invited), exactly
like every other beat. The confirmed reference is stored on the ticket
and shown in the live panel, ticket detail, and export. PIP ticket
numbering is unchanged (SR-style identity stays an audit Option). The
rest of Maya's flow and both other scenarios' beats are intact; Maya's
call is now seven beats, and transcript / ticket rows / talk-time /
flow strip / mood pill all account for the extra beat (Curious mood,
AI-intake flow step).

### 6. Human handoff (audit item 7 — the Calm beat)

**"Speak to a person"** is available during intake (every live beat).
Tapping it runs PIP's Calm line — *"I can hear how frustrating this has
been. Would you like me to get someone on the line?"* — with chips +
voice. Choosing it runs a **simulated handoff**: PIP confirms, the
ticket is flagged **"Needs human"** (visible in rows, detail, search,
and export), the outcome is recorded on the ticket, the timeline logs
it, and the ticket stays assignable/actionable from the inbox (assign,
note, resolve, schedule a callback). Honest "simulated" labelling — no
real person is connected. Declining the handoff ("No, let's keep
going") continues intake at the same beat, normally; the offer and the
decline are in the transcript. A handoff before the first reply still
files exactly one ticket (the caller is not lost).

### 7. Minor folds (audit carried items)

- **"Try another scenario"** button on the declined view (it previously
  only offered "Back to incoming call").
- An open ticket detail **closes when filter/search excludes its
  ticket**, instead of persisting under a filter that hides it.

## Rules carried over (unchanged)

- Everything simulated, in-browser localStorage, free, honestly labelled
  "Simulated — no real calls, synthetic data only". Always free: no
  paid keys, no spending.
- iOS voice rules: push-to-talk (one tap = one utterance),
  `recognition.start()` only from a user gesture, getUserMedia priming,
  plain-language errors, a timer refusal never reported as a blocked
  mic, 15 s watchdog, 60 s cap that saves the words. The callback scene
  and the handoff offer reuse the existing `useVoiceCapture` hook — no
  second recognition lifecycle.
- Matcher never guesses ("Thursday" alone still picks no slot; "1042 or
  1043" picks no reference). Cancelled = no actions. Re-file hint + rule
  unchanged. Ticket integrity: exactly one ticket per call, earlier
  tickets never mutated. Voice picker mid-line switch, mute/pause,
  tour, share `?fresh=1`, settings, filters, assign/note/resolve,
  dashboard counts, search (incl. transcript words), CSV/JSON export,
  390px zero overflow, zero console errors — all regression-checked.
- New fields (`callbackPurpose`, `caseReference`, `needsHuman`,
  `timeline`, `callbackCompletedAt`) are optional; old stored tickets
  load, display, search, and export without them (blank CSV / null JSON
  conventions for absent values, same as Phase 6 talk time).

### 8. New voice lines (offline Kokoro, free)

New spoken lines are generated with the existing offline Kokoro
pipeline (model + venv on the VM; precedent `scripts/gen-voices-phase2.py`,
new `scripts/gen-voices-phase7.py`): 3 voice packs (warm-us `af_heart`
en-us, warm-uk `bf_emma` en-gb, calm `af_nicole` en-us), 64 kbps mono
MP3, each < 90 KB. **Speak text is identical to the on-screen line.**
Browser-TTS fallback stays for load failures only. Lines: Maya reference
beat, handoff offer + handoff confirmation, callback greeting (booked /
message variants), callback closing (confirmed / different-time /
booked-on-callback variants).

## Files changed (planned)

- `app/callback.tsx` (new) — scheduler + purpose, callback scene,
  timeline, Toronto-time helper, purpose defaults.
- `app/panels.tsx` (new) — voice picker / ticket panel / transcript
  turn / waveform bars (moved).
- `app/demo.tsx` — Maya Curious beat, handoff wiring, callback-scene
  wiring + ticket updates, timeline recording, detail-close fold,
  declined-view fold.
- `app/business.tsx` — `SavedTicket` Phase 7 fields, export columns
  (Callback purpose, Case reference, Needs human, Timeline summary;
  JSON equivalents), search indexing for the new fields, dashboard row
  callback time + Simulate action.
- `app/voice.tsx` — matcher: case-reference digits/words, handoff and
  callback confirm/change phrasing. Existing rules untouched.
- `app/globals.css` — callback scene, timeline, purpose field, row
  callback line, needs-human flag.
- `public/voices/{warm-us,warm-uk,calm}/` — new Phase 7 MP3s.
- `scripts/gen-voices-phase7.py` (new) — the generator.
- `docs/PHASE7.md` (this file), `docs/QA-REPORT-PHASE7.md` (builder QA).

## Out of scope (explicitly not built — the audit's Options)

- Domain re-skin to the missed-installation/service-desk world
  (SR-1042 identity, technician scenarios).
- Staff review queue / slot approval as a distinct workflow.
- In-call callback negotiation replacing post-call scheduling.
- Intake routing rules (auto-assign by need/team).
- Carried nits: Replay resets voice picker; re-file rule change;
  `?fresh=1` resets tour-seen; Calm voice re-tune.

## Verification (planned)

- `npm run build` + `npm run lint` clean (pre-existing warnings only).
- Headless probes against the Preview build (local `next start` first,
  then the deployed Preview): all three scenarios end to end (Maya
  including the reference beat by tap and by stubbed voice — digits,
  words, ambiguous → no guess), Decline + Try another scenario, handoff
  accept + decline, callback scheduling with purpose from every entry
  point, callback scene from inbox/dashboard/ended-call (booked +
  message variants, confirm + different-time), timeline contents,
  Toronto-time labels, row callback times, multi-call ticket integrity
  in one profile, cancelled = no actions, filters + detail-close fold,
  assign/note/resolve, dashboard counts, search incl. transcript words
  and new fields, CSV/JSON export (real downloads), settings, tour,
  share `?fresh=1`, voice picker mid-line switch, mute/pause, 390px
  zero overflow, zero console errors, old-ticket migration (seeded
  pre-Phase-7 records).
- Plainly: headless has no mic/speakers — real audio, real recognition
  accuracy, and iOS push-to-talk are decided only by the user's phone
  test in real Safari. Stubbed recognition is never reported as heard
  audio.

## Builder verification (Dec 11)

Implemented in commit `02f5358`, pushed to `origin/main`. Preview
https://pip-ai-reception-desk-n1rhhxnpd-rtumma756.vercel.app
(deployment `dpl_oyKBeT7raJNHrgfyGHnrfDeEJH8B`); production alias
untouched and verified still serving the Phase 6 build. Builder
probes 99/99 + 14/14 PASS against the local production build
(headless, stubbed recognition — real audio/recognition and iOS
push-to-talk need the user's phone). Full write-up:
`docs/QA-REPORT-PHASE7.md`. Independent QA + live-browser UAT +
merge still owed.
