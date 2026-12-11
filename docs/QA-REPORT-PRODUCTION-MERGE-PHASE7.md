# PIP — AI Reception Desk: Independent QA, Phase 7 production merge

Date: 2026-12-11 (~9:18–9:40 a.m. EST). Independent QA agent (not the
builder; fresh probes written from `docs/PHASE7.md` and the task scope —
no builder/prior-QA probe code or evidence reused). No merge, deploy,
code, or alias changes made. Deployment
`dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN` was not touched.

Target: production https://pip-ai-reception-desk-rtumma756.vercel.app
(deployment `dpl_B4rUatXbmHeKmppfPi4LSNEcyVPV`, fix commit `abe9694`),
Preview https://pip-ai-reception-desk-4rwpwy1rs-rtumma756.vercel.app.

Method: headless Chromium (Playwright-core driving the cached Chromium)
against production, routed through a local CONNECT relay chaining to the
VM egress proxy (Chromium cannot authenticate to that proxy directly —
`ERR_TUNNEL_CONNECTION_FAILED`; curl and the relay both succeed, so this
is an environment constraint, not a product failure). Speech recognition
was stubbed where needed. Downloads were saved and read literally.

## Verdict: SHIP

**116 checks: 115 passed, 1 failed (LOW, spec-wording deviation), 0
blocked.** Not tested (environment honesty, below): real audible voice,
real speech-recognition accuracy, real iOS taps, real-device 390px.
Those remain for the user's phone test in real Safari.

## Production identity (re-verified independently)

- Production homepage: HTTP 200, 20,645 B, md5
  `f08c92a6c5621a08eeb24cdbcd836f8d` — byte-identical to the Preview URL
  (same md5/size), matching the coordinator's figures and differing from
  the pre-merge Phase 6 md5.
- All 27 new Phase 7 Kokoro MP3s (9 lines × warm-us/warm-uk/calm) return
  HTTP 200 on production.

## What passed

### Phase 7 scope
- **Simulated callback** from all entry points: ended-call screen,
  inbox detail, dashboard history row, declined/message screen. Scene
  card shows ticket, caller, purpose, agreed time with "Toronto time",
  slot to confirm, case reference; labelled "Simulated callback — no
  real call is placed" throughout. Chips and stubbed voice capture both
  work in the scene ("You said: … · matched … · 0:03").
  - Confirm → same ticket **Resolved**, `callbackCompletedAt` recorded,
    outcome logged, transcript appended, exactly one ticket.
  - Different time (booked ticket) → callback completed, ticket stays
    **Scheduled**, PIP does not rebook.
  - Declined/message variant offers Thursday 10:30 a.m.; accepting
    books that slot on the same ticket and resolves it.
  - No scheduled callback → no Simulate action in detail (verified by
    button inventory; the scheduler helper text quotes the action name,
    which is not a button). Cancelled ticket → no scheduling, assign,
    note, resolve, or simulate in detail.
- **Timeline**: persisted on the ticket (inbound, ticket created, case
  reference, slot booked, outcome, callback scheduled with purpose +
  Toronto time, callback completed, outcome). **D-1 regression check**:
  after callback completion, reload + detail open leaves the stored
  timeline byte-identical — 8 events, no duplicates, no timestamp loss.
  Pre-Phase-7 seeded ticket (no timeline/purpose fields) loads, derives
  a timeline without inventing a purpose, and shows the Toronto label.
- **Purpose + Toronto time**: per-scenario default ("Confirm the
  rebooked appointment" for Maya; "Follow up — rebook the missed
  appointment" on the declined path), editable before scheduling,
  edited value shown in inbox row, dashboard row ("Purpose: …"),
  detail, scene, timeline, and export. "Toronto time" on scheduler
  slots, rows, detail, scene, timeline, export.
- **Case reference (Curious beat)**: question + Curious mood after name;
  chips 1042/1043; stubbed voice "It ends in three" → 1043, "1042" →
  1042; ambiguous "It could be 1042 or 1043" → **no guess** (stays on
  beat, no reference stored, heard words saved with retry guidance).
  Reference on live panel, detail, search (inbox search "1042"), and
  export. PIP numbering unchanged (PIP-1001…).
- **Human handoff**: "Speak to a person" on live beats → Calm line
  verbatim; decline ("No, let's keep going") resumes the same beat;
  accept → one ticket flagged **Needs human** (row, detail, timeline,
  export), honest "Simulated handoff — no real person was connected",
  still assignable and callback-schedulable. Handoff before the first
  reply still files exactly one ticket.

### Required sequences
- **Multi-call one-profile integrity**: Maya, Jordan, Sam reschedule,
  Sam cancel, second Sam call, Decline → exactly 6 tickets
  (PIP-1001…PIP-1006), earlier tickets byte-identical after each later
  call, no phantoms, inbox All (6), dashboard Total calls 6, identical
  after reload.
- **Re-file case**: marking the live ticket Resolved from the inbox
  shows the re-file hint; next reply re-files in place (same PIP-1001,
  no duplicate), timeline preserved.
- **Mid-call "Try another scenario" escape**: first ticket byte-identical,
  no phantom.

### Export (real downloads, read literally)
- CSV header: `Ticket,Caller,Scenario,Need,Status,Slot booked,Outcome,
  Callback time,Callback purpose,Case reference,Needs human,Timeline,
  Assigned to,Notes,Filed at,Caller said,Talk time` — all four new
  columns present; 3 data rows for the 3-ticket profile.
- Tap-only ticket: Talk time **blank** in CSV, `talkTime: null` in JSON.
  No standalone `0:00` talk time anywhere (the only `0:00` substrings
  are inside legitimate "10:00 AM" callback times).
- Voice ticket: real talk time `0:03` in both CSV and JSON.
- `caseReference` 1042, `callbackPurpose`, `timeline` (6 events), and
  `needsHuman: true` present in JSON; CSV carries 1042, purpose,
  "Toronto time", Needs human "Yes", and the timeline summary.

### Prior-phase regression
- Tour auto-opens first visit only, 3 steps via Next, Skip dismisses,
  no auto-open on reload, "Take the tour" re-opens.
- Share `?fresh=1` empties the store and strips the param; plain reload
  keeps tickets.
- All scenarios end to end (Maya/Jordan/Sam reschedule/Sam cancel/
  Decline); callback scheduling + persistence across reload.
- Filters with counts; assign (Priya — Reception) + note saved and
  persisted; open detail closes when search excludes its ticket.
- Dashboard stats/history; inbox and dashboard search including
  "Thursday morning", case reference, and a heard no-match word
  ("banana").
- Settings: empty business name refused; valid rename persists.
- Voice picker mid-line switch: greeting plays once in warm-us, then
  exactly once in warm-uk (`b0.mp3`), no duplicate play. Mute/unmute
  and pause/play toggle correctly.
- Stubbed voice capture: "You said: …" matched lines with talk time,
  live listening timer, no-match saved with "Heard: … didn't match"
  guidance and talk time counted, **60 s cap** stops listening, saves
  the words ("stopped at 60 seconds", 1:00 — verified with accelerated
  long timers after `page.clock` proved incompatible with the app).
- iPhone UA: push-to-talk guidance shown; one tap = one utterance
  advances the beat.
- Honest "Simulated — no real calls, synthetic data only" labelling.
- **Zero console errors, page exceptions, or failed requests** in every
  context (with `ignoreHTTPSErrors` for the proxy; see Limitations).
- 390px viewport: zero horizontal overflow on home, mid-call, and
  ticket detail + timeline (`scrollWidth == innerWidth == 390`).

## Defects

1. **LOW — declined-callback "help" outcome deviates from spec wording.**
   `docs/PHASE7.md` §1 says declining the offered time on a
   declined/message ticket "completes the callback and leaves the ticket
   Scheduled for follow-up". Production instead maps "I need help with
   something else" to status **Open — needs human** (callback completion
   is recorded; the ticket stays actionable/assignable). This is a
   coherent follow-up outcome and matches the builder's "book + help"
   variant naming, but it is not the Scheduled status the spec states,
   and the callback time no longer drives the status. Recommend either
   aligning the spec text or the status; not ship-blocking.
2. **Observation (not counted as a failure)** — on a handoff before the
   first reply, the timeline lists "Human handoff (simulated)" above
   "Inbound call captured" (its stored timestamp is ~30 ms earlier).
   Chronologically consistent with stored timestamps; semantically odd
   ordering only.

Eight initial probe failures were re-evidenced as probe artifacts, not
product defects: inbox-row regex escaping (row text verified literally),
"no Simulate" matching quoted helper text (button inventory empty),
no-match rendering using "Heard:" rather than "You said:" (correct
behaviour), 60 s cap under `page.clock` (verified via accelerated
timers), and three export assertions (talk time is the string `"0:03"`,
tap-only CSV Talk time is blank, `0:00` occurs only inside "10:00 AM").

## Limitations / not tested

- Headless Chromium has no speakers or microphone: **real audible
  voice quality, real speech-recognition accuracy, real iOS taps, and
  real-device 390px rendering are NOT verified.** Recognition was
  stubbed; iOS behaviour was checked only via iPhone user-agent +
  stub. The user's phone test in real Safari remains the proof for
  these, per standing rules.
- The concept GIFs load from `raw.githubusercontent.com`; through this
  VM's egress proxy Chromium initially reported
  `ERR_CERT_AUTHORITY_INVALID` for that host while curl returns 200
  (613,020 B). Environment/proxy artifact, not a product failure;
  contexts ran with `ignoreHTTPSErrors` thereafter and recorded zero
  failed requests.
- Always-free rule respected: no spending, simulated data only, all
  tickets created in throwaway browser profiles on production.
