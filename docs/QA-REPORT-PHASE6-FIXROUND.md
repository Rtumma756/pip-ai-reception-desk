# QA report — PIP Phase 6 fix round (Defects 1–3)

Date: 2026-12-11. Stage: Phase 6 fix round, Preview only. Do not merge
to production — a separate independent QA agent verifies this Preview
after the builder, and the parent runs the live UAT and merge.

- Fix commit: `1fa35ed` — "Phase 6 fix round: ticket-identity
  hardening (Defect 1), export talk time (Defect 2), transcript
  search (Defect 3)".
- New Preview: https://pip-ai-reception-desk-mfynm7dyb-rtumma756.vercel.app
  — deployment `dpl_DSBDm6izJ5MUxQFgNb9LB4objhnD` (147 files
  uploaded, 0 resumed; created via `scripts/deploy-vercel.mjs`).
- Previous Preview (broken build): https://pip-ai-reception-desk-ixh7ab3s2-rtumma756.vercel.app
  (`dpl_22BsvBrqYk43pfiAJcv4Eeadyu8y`, commits `d302fc6` + `87ee2f2`).
- Production: https://pip-ai-reception-desk-rtumma756.vercel.app —
  UNTOUCHED, still serves fix-round 2 (commit `ccd1858`). Verified
  by chunk: production page chunk `41n1z6po0_5fr.js` (60,415 B, sha
  `f5cf796f…`) differs from both the new Preview and the old Phase 6
  Preview.
- Build: `npm run build` exit 0; `npm run lint` exit 0, 0 errors,
  6 warnings (the same 6 pre-existing warnings as Phase 3/4/5/6).
  `app/demo.tsx` 83,240 bytes, `app/business.tsx` 24,165 bytes —
  both under the 92,160-byte deploy cap in
  `scripts/deploy-vercel.mjs`.
- Preview verification: the new Preview's page chunk
  `0vshmkr_0uupy.js` is **byte-identical** to the fresh local build's
  page chunk `3j0fqm8d3lni-.js` (64,380 bytes, sha
  `6bfee774df7f7b67`). A live render check in headless Chrome from
  this VM was NOT possible — Chrome here cannot reach the external
  internet (the egress proxy needs auth Chrome cannot supply; curl
  reaches the Preview fine). The parent's live-browser UAT covers
  the Preview render instead.

## How this round was verified (headless Chrome, local `next start`)

Five fresh probes, all written from scratch for this round (not the
Phase 6 builder/QA probes), own CDP driver, local `next start` on
port 3101 (port 3100 is held by another app's server — DigiSign QA).
Probes live at `/home/hatch/pip-fixround6/` (not in the repo):

- `probe-defect1.mjs` — the exact 6-call UAT sequence in ONE profile,
  store + counter dumped after EVERY step, each finished ticket
  frozen and byte-compared after every later step. **53/53 PASS.**
- `probe-defect1b.mjs` — alternate driver paths: "Run it again",
  mid-call "Replay call", mid-call picker escape, reload between
  calls, rapid double-tap on a chip, mid-call callback scheduling
  from the inbox. **29/29 PASS.**
- `probe-defect23.mjs` — Defects 2 + 3 with a stubbed-voice ticket
  (fake SpeechRecognition + fake getUserMedia injected before load;
  a stub result is never reported as heard audio). **25/25 PASS**
  on the fixed build; **20/25 on the UNFIXED build** (exactly the
  5 D2/D3 checks fail — see below).
- `probe-regression.mjs` — tour, share-link fresh twice +
  plain-reload persistence, outcome-panel callback scheduling,
  voice picker mid-line switch, mute/pause, inbox filters incl.
  Cancelled, dashboard, honest labelling, zero console errors /
  page exceptions / failed local requests. **28/28 PASS.**
- `probe-390.mjs` — 390×844, zero horizontal overflow on load and
  in a call. **5/5 PASS.**

**Total: 140/140 PASS on the fixed build. Zero console errors,
zero page exceptions in every probe.**

Three probe bugs found and fixed along the way (probe, not product):
(a) the first run hit port 3100, which serves DigiSign, not PIP —
moved to 3101; (b) the regression probe checked for the tour 800 ms
after first paint, before hydration ran the tour effect — now waits
for the overlay; (c) the regression probe evaluated a bare
`document.querySelector(...)` through CDP, which tries to serialize
the whole DOM subtree by value ("Object reference chain is too
long") — coerced to boolean, as the other probes do; (d) a
`filterCount` helper referenced `document` in Node.

## Defect 1 — earlier tickets corrupted / renumbered; phantom tickets

### Reproduction evidence (what the builder actually found)

**The corruption did NOT reproduce in any single-tab path — before
or after the fix.** The exact 6-call UAT sequence (Maya, Jordan,
Sam reschedule, Sam cancel, second Sam call with inbox-mark-Resolved
mid-call then a reply, Decline) ran clean on the UNFIXED code:
53/53 PASS, every frozen ticket byte-identical at every later step,
exactly 6 tickets (PIP-1001–PIP-1006), counter 1007. The alternate
driver paths (29/29 PASS, also pre-fix) were clean too — re-runs
file a new ticket and leave the old one intact, mid-call replay /
picker escape file a new ticket for the new run, reload keeps all
tickets, double-tap files one ticket with one caller turn, mid-call
inbox schedule + mark-Resolved re-file to exactly one ticket.

The write paths were re-verified by reading the code: the ONLY write
path to the ticket store is `persistTicket` (`app/demo.tsx`), called
from `choose`, `decline`, and `appendCallerUtterance` (only when a
ticket already exists for the call). `filedIdRef` is nulled only in
`start()` and `decline()`; `setStarted(true)` happens only inside
`start()`, and chips render only while started — so in one tab a
later call cannot file under an earlier call's id. The voice hook
(`app/voice.tsx`) can fire `onFinal` only from a recognition final
result or the 60 s cap timer, which is armed only inside
`startSession` after a successful mic prime — nothing fires
`onFinal` without recognition; in the mic-blocked UAT browser no
finals fired. The old Preview's page chunk was also proven
byte-identical to the local HEAD build (64,079 bytes, sha
`f6ad0ec670c5f82c`), so the UAT tested exactly this code — a stale
Preview is ruled out.

A parallel investigation running at the same time
(`docs/D1-INVESTIGATION.md`, separate agent) reached the same
conclusion independently — **D1 as filed is not a product defect**:
its own repro of the stated three calls left exactly 3 tickets, and
each phantom maps to a genuine extra call-run in the UAT
session/profile (a completed Jordan call before the clear, a Sam
reschedule run followed by a Sam cancel run via "Run it again", a
Sam run abandoned after its first choice). Its verdict: no code fix,
no new Preview for D1; the parent should reconcile the parallel
work. **The builder agrees with that verdict on the evidence — and
still shipped the hardening below, because the assigned fix round
requires the invariant to hold structurally, and because the hazard
it closes is real even though it is not what produced D1's count.**

### Root cause (the hazard that was actually fixed)

Ticket identity rested on a single mutable ref (`filedIdRef`) that
the write site trusted blindly, with a lifecycle gap:

1. `backToPicker()` did **not** reset `filedIdRef` — the previous
   call's number stayed live after the call was left. `start()` and
   `decline()` both nulled it (the Decline fix closed the same hole
   for Decline), but the picker-escape path did not. Any later file
   that skipped a fresh `start()` would reuse the finished ticket's
   id and overwrite it in place — the exact corruption shape in the
   UAT report (reset to early-beat rows, transcript truncated,
   timestamp bumped, because `persistTicket`'s update-in-place
   branch replaces transcript + rows wholesale).
2. `persistTicket` never validated the record it was about to
   overwrite. A stale ref pointing at another scenario's ticket —
   reachable from a second tab sharing the origin's localStorage, a
   restored page, or any driver path outside the single-tab UI model
   — would silently re-file that ticket under the new call.

### What changed (`app/demo.tsx`)

- `persistTicket` (~line 1321): after loading the store, if the
  record under the filed id exists **and its `scenario` differs
  from the filing scenario**, the call claims a fresh number
  (`allocTicketNumber()`, ref + live panel updated) and pushes a
  new record instead of overwriting. A missing scenario on an old
  record is not treated as a mismatch. The spec'd re-file rule is
  untouched: same call, same scenario, inbox-changed status still
  re-files in place (proven by probe-defect1 step 5).
- `backToPicker` (~line 1497): now resets `filedIdRef` to `null`
  and the provisional panel number to `peekTicketNumber()`, so no
  live call means no filed id — the same invariant `start()` and
  `decline()` already enforced.

### 6-call ticket-integrity proof (fixed build, probe-defect1)

Final store after all 6 calls — counter `1007`, exactly 6 tickets,
and Maya's record is byte-identical from the moment her call
finished to the end of the sequence:

| Ticket | Caller | Status | Preferred | Slot booked | Outcome | Turns |
|---|---|---|---|---|---|---|
| PIP-1001 | Maya Patel | Resolved | Thursday morning works | Thursday at 10:30 a.m. | Confirmed — see you Thursday | 11 |
| PIP-1002 | Jordan Lee | Resolved | A check-up — Thursday morning | Thursday at 10:30 a.m. | Confirmed — see you Thursday | 11 |
| PIP-1003 | Sam Rivera | Resolved | Move it to Thursday morning | Thursday at 10:30 a.m. | Confirmed — see you Thursday | 11 |
| PIP-1004 | Sam Rivera | Cancelled | — | Cancelled (was Friday at 11:00 a.m.) | Cancelled — confirmation sent | 11 |
| PIP-1005 | Sam Rivera | Resolved | Move it to Thursday morning | Thursday at 10:30 a.m. | Confirmed — see you Thursday | 11 |
| PIP-1006 | Maya Patel | Open — message taken | — | — | Message taken | 0 |

Re-file case (second Sam call): live ticket PIP-1005 marked
Resolved from the inbox mid-call → hint "Changed from the inbox —
while this call is still live, the next reply re-files the ticket
with the call's status." shown; next reply re-filed it to Scheduled
with still exactly one ticket for the call; finished Resolved. No
duplicate, no phantom, no earlier ticket touched (all frozen
records byte-identical, including `createdAt` and transcripts).

## Defect 2 — export talk time contradicts the UI

Root cause: the UI guards talk time with `hasVoiceTurns`
(`business.tsx:646`, `demo.tsx:1580/2009`), but the export
generators were unguarded and wrote `fmtTalkSecs(...)` = `"0:00"`
for tap-only tickets.

What changed (`app/business.tsx`):

- `ticketsToCsv` (~line 194): Talk time cell is now blank when the
  ticket has no voice turns.
- `ticketsToJson` (~line 224): `"talkTime"` is now `null` when the
  ticket has no voice turns. `"talkTimeSecs": 0` and
  `"callerSaid": []` are kept — the numeric zero and the empty array
  are factually correct.

Verification (mixed export, probe-defect23 — Maya tap-only
PIP-1001 + Jordan stubbed-voice PIP-1002, stub utterance
"Thursday morning", 3 s measured talk time):

```csv
Ticket,Caller,Scenario,Need,Status,Slot booked,Outcome,Callback time,Assigned to,Notes,Filed at,Caller said,Talk time
PIP-1001,Maya Patel,Missed appointment,Rebook missed appointment,Resolved,Thursday at 10:30 a.m.,Confirmed — see you Thursday,,Unassigned,,2026-12-11T05:01:40.918Z,,
PIP-1002,Jordan Lee,New-patient booking,New-patient booking — first visit (check-up),Resolved,Thursday at 10:30 a.m.,Confirmed — see you Thursday,,Unassigned,,2026-12-11T05:01:48.808Z,"""Thursday morning"" (0:03, not matched)",0:03
```

JSON: PIP-1001 has `"talkTime": null, "talkTimeSecs": 0,
"callerSaid": []`; PIP-1002 has `"talkTime": "0:03",
"talkTimeSecs": 3, "callerSaid": [{"text": "Thursday morning",
"talkSecs": 3, "matched": false, ...}]`.

Before/after proof: the same probe on the UNFIXED build failed
exactly the two D2 checks (CSV cell `"0:00"`, JSON
`"talkTime": "0:00"`) — 20/25; on the fixed build 25/25.

## Defect 3 — search does not index spoken / transcript words

Root cause: `ticketMatches` (`app/business.tsx`, ~line 101) indexed
`callerSaid` texts (voice turns only) but not transcript turn texts
or the `preferred` field — so in a tap-only ticket "morning"
(living only in the chip-reply transcript text and the preferred
label) matched nothing.

What changed (`app/business.tsx`, `ticketMatches`): the haystack now
also includes `t.preferred`, every transcript turn's `text`, and
every turn's `heard`. The every-word-must-match rule is unchanged.
Both inbox and dashboard search already use `ticketMatches`, so one
fix covers both — verified in both.

Verification (probe-defect23, same mixed set):

- Inbox search `"Thursday morning"` → 2 tickets (Maya tap-only via
  transcript/preferred + Jordan via callerSaid). Dashboard search
  `"Thursday morning"` → "2 of 2". On the UNFIXED build both found
  only 1 (Jordan).
- Inbox search `"dishwasher"` → 0 tickets; dashboard → "0 of 2"
  (no false positives).
- Inbox search `"thursday"` → 2 tickets. Clearing the search
  restores both lists.

## Full regression (fixed build)

- Tour auto-opens on first visit; Skip closes + marks seen.
- Share-link `?fresh=1` clears tickets (twice); plain reload keeps
  them; a fresh call files PIP-1001 again after a clear.
- All scenario paths (Maya rebook, Jordan new-patient, Sam
  reschedule, Sam cancel), Decline, callback scheduling from the
  outcome panel and from the inbox, re-file hint in its spec'd case.
- Voice picker mid-line switch to Warm UK (aria-pressed, PIP line
  not duplicated); mute / pause toggles.
- Inbox filters: All 3, Cancelled 1, Scheduled 1, Resolved 0,
  Open 1 (on the regression run's 3-ticket set).
- Dashboard: "Call history — 3 calls", Download CSV + JSON buttons
  present, export contents real (see Defect 2).
- Search + export (see Defects 2–3).
- 390px zero overflow on load and in a call (beats 1 and 3).
- Honest "Simulated" labelling present.
- Zero console errors, zero page exceptions, zero failed local
  requests in every probe.

## Not verified here (open conditions)

- **Live-browser UAT** on the new Preview (tap-through, not
  headless) plus the **user's phone test** in real Safari — the
  standing final proof for every phase. Real voice input, iOS
  push-to-talk, mic behaviour, the live timer, and the 60 s cap in
  real Safari are decided only there.
- **Real audible voice / real speech recognition** — headless
  Chrome has no speakers and no real microphone; no audio was heard
  anywhere in this round. Recognition is proven only via stubbed
  results, as in Phase 3/6. The stubbed utterance above ("Thursday
  morning", 3 s) is a stub result, never claimed as heard audio.
- **Independent QA** by a separate agent on this Preview, then the
  parent's live UAT + merge. This report is the builder's own
  verification, not the independent pass.
- **Defect 1's exact UAT trigger was never reproduced** (see above).
  The hardening makes the reported corruption structurally
  impossible in a single tab and across tabs for the cross-scenario
  case, but the parent should weigh the parallel D1
  investigation's "not a defect — UAT-session accounting" verdict
  when deciding whether the D1 hardening ships as-is. What the
  hardening does NOT change: a re-run ("Run it again" / mid-call
  "Replay call") still files a new ticket for the new run and
  leaves the abandoned / earlier run's ticket in the inbox — that
  is the standing "nothing falls through the cracks" behaviour,
  and it is what produces the extra tickets in a re-run session.
  A second tab writing the same origin's store concurrently can
  still lose a ticket on a last-write-wins race (both tabs load the
  same array, both push, the second save overwrites the first) —
  pre-existing, out of scope for this round, not observed in UAT.
- The "Listening… 0:0X" timer was never seen in the mic-blocked
  UAT browser because mic-prime fails there — expected, not a
  failure; the timer was verified via stubbed recognition in
  Phase 6 QA and will be proven by the user's phone test. The
  390px layout was verified headlessly here (5/5).
