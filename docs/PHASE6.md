# PIP Phase 6 — voice capture & talk timer

Date: 2026-12-10. Stage: Phase 6, Preview only. Do not merge to production.
Origin: the user's own phone test on production (Dec 10, ~9:00 p.m. EST)
— "The voice gets picked up, but I don't see it being saved — there
should be a way to capture it, and how long they can talk — it has to be
timed with a timer on." The rest of his phone test passed. His go-ahead:
"u can fix that and move forward with other phases and scope pending."
Preview only in this phase; the merge happens after independent QA + live
verification, as usual.

## The problem (Phase 3 behaviour)

The mic button maps speech onto a reply chip and the matched chip runs
the call — but once the chip is chosen, the raw spoken words vanish. The
ticket transcript shows only the matched chip's scripted reply, not what
the caller actually said, and there is no record of how long they spoke.
The call timer tracks total call time, not talk time. An utterance the
matcher cannot match is shown once ("Heard: …") and then lost.

## What this phase adds

### 0. Split first — `app/demo.tsx` was 115 bytes under the upload cap

`app/demo.tsx` was **92,045 / 92,160 bytes** — 115 bytes under the
single-file upload cap in `scripts/deploy-vercel.mjs` (which SKIPS
over-cap files and deploys the old file). Any code added to it would
have pushed it over, so before building the feature the voice-capture
code moved into its own file, following the Phase 4/5 pattern
(`app/business.tsx`, `app/tour.tsx`, `app/share.tsx`):

- `app/voice.tsx` (new) — the recognition lifecycle as a
  `useVoiceCapture` hook (start/stop/toggle, getUserMedia priming,
  15 s watchdog, per-utterance clock + 60 s cap, desktop auto-restart),
  the fuzzy matcher (`matchSpeechToChoice`), the on-device diagnostics
  (`pip-voice-diag-v1`), and the talk-time helpers (`fmtTalkSecs`,
  `talkTimeSecs`, `callerUtterances`, `hasVoiceTurns`).
- `app/demo.tsx` keeps the call flow, the transcript rendering, the
  ticket store, and the callback scheduler; it calls the hook and
  decides what a final result means (match → choose, no-match → save
  and invite a retry, capped → save).

The split is behaviour-neutral: matcher rules, iOS push-to-talk,
desktop auto-restart, watchdog, priming, error wording, and diagnostics
are the same code moved, not rewritten. Verified by the split Preview
serving the split build (byte-checked against a fresh local build) and
a full regression green before the feature was built on top.

### 1. Every spoken utterance is captured

When SpeechRecognition returns a final result, the raw heard text is
saved as a caller line in the transcript — shown live in the call
transcript AND persisted on the filed ticket (same `pip-tickets-v1`
store), visible in the inbox detail transcript and the dashboard call
history. Each caller line shows both what was heard and what PIP
understood:

- Matched: the line shows the chip's scripted reply, with a sub-line
  `You said: "…" · matched "…" · 0:06` — raw words, matched chip
  label, and talk duration.
- Not matched: the line shows the heard words themselves, with a
  sub-line `Not matched — tap a reply · 0:04` — never silently
  dropped, and the beat does not advance (matching is unchanged: a
  wrong guess would book the wrong slot, so no-match is still safer
  than a guess). On desktop the mic keeps listening for the retry; on
  iOS push-to-talk the session ends and a fresh tap retries, as before.
- A not-matched utterance is filed on the ticket as soon as there is a
  ticket to file it on (first choice filed); one spoken before any
  choice is kept in the live transcript and filed with the first
  choice. Nothing spoken is lost while the call is live.

### 2. Live recording timer

While the mic is listening, the voice-hint area shows a live elapsed
timer next to the mic button (`Listening… 0:04`, `role="timer"`),
counting up in real time and resetting per utterance. Plain text,
screen-reader friendly (`aria-label` with the elapsed seconds), 390px-safe.

### 3. Per-utterance duration

Each saved caller line carries its talk duration (e.g. `0:06`),
measured from recognition start to the final result (wall clock, not
the displayed tick count, so it stays exact even if a render is slow).

### 4. Total talk time on the ticket

The sum of caller utterance durations, derived from the transcript
(one source of truth — no second ledger). Shown on the live ticket
panel and the inbox detail view (`Caller talk time 0:18`) and in the
dashboard call history (`· Talk 0:18`), whenever the ticket has any
captured utterance. Tickets filed before Phase 6 have no voice turns
and show nothing — no `0:00` noise.

### 5. A bound, not a surprise cutoff — 60-second auto-stop

Per-utterance auto-stop at 60 seconds with a plain message: "That's a
long message — I've got it, let me confirm what I heard." The captured
text is still saved (as a not-matched caller line with `1:00` and a
"stopped at 60 seconds" note) — the cap never eats words. iOS
push-to-talk already ends per utterance; desktop continuous gets the
cap. The existing 15-second watchdog (no speech heard) and silence
auto-stop are unchanged. A capped utterance never auto-matches a chip:
a 60-second monologue is confirmed, not guessed at.

### 6. Persistence + export

Captured utterances and durations survive reload (same ticket store —
they are transcript turns, so the existing persist path carries them).
Exports gain two columns/fields (same generators the Download CSV /
JSON buttons use, in `app/business.tsx`):

- CSV: `Caller said` (e.g. `"Thursday morning" (0:04, matched
  "Thursday morning works") | "purple monkey dishwasher" (0:03, not
  matched)`) and `Talk time` (`0:18`).
- JSON: `callerSaid` (array of `{text, talkSecs, matched,
  matchedLabel, capped}`) and `talkTimeSecs` / `talkTime`.
- Inbox and dashboard search also match the captured words, so a
  ticket can be found by what the caller actually said.

### 7. Diagnostics

The voice diagnostics log (`pip-voice-diag-v1`) gains utterance
durations (`result-final` now records `"<text>" · 0:04`) and the 60 s
auto-stop event (`cap-60s`, with the saved text or "no text captured").
Same 100-event cap, same on-device-only storage, same "Voice
diagnostics" disclosure in the call panel.

### 8. Honest labelling stays

"Simulated — no real calls, synthetic data only" everywhere it already
is. Captured text is the browser recogniser's transcript of synthetic
demo speech, labelled as what was heard — never presented as a real
call recording. No audio is recorded or stored (heard text only).

## Rules carried over (unchanged)

- iOS push-to-talk (one tap = one utterance), NO timer auto-restart on
  iOS, a timer refusal must NEVER be reported as a blocked mic,
  getUserMedia priming before `start()`, plain-language mic errors,
  15 s watchdog, diagnostics view, browser TTS / Kokoro PIP voice
  unchanged, matcher behaviour unchanged ("Thursday" alone never picks
  a slot), cancelled tickets never offer scheduling, re-file hint rule
  unchanged, always free (no paid keys, no spending), best-layouts
  templates in `~/workspace/design-templates/TEMPLATES.md`,
  pre-handover gate in `~/workspace/quality-gates/PRE-HANDOVER-GATE.md`.

## Also fixed (carried-over observation, trivial + safe)

The dashboard "Clear search" button only rendered when a search
matched nothing — with matches, the query had to be deleted by hand.
It now also renders beside the history search whenever a query is
present, so one tap clears it in either case.

## Files changed

- `app/voice.tsx` (new) — recognition hook, matcher, diagnostics,
  talk-time helpers.
- `app/demo.tsx` — uses the hook; `Turn` gains optional voice fields
  (`heard`, `matchedLabel`, `talkSecs`, `matched`, `capped`); caller
  turns render the voice sub-line; `TicketPanel` gains an optional
  `Caller talk time` row; not-matched utterances are appended to the
  transcript and persisted when a ticket exists.
- `app/business.tsx` — exports gain `Caller said` / `Talk time`
  (CSV) and `callerSaid` / `talkTimeSecs` / `talkTime` (JSON);
  dashboard history rows show talk time; dashboard search gains a
  Clear button with matches; ticket search matches captured words.
- `app/globals.css` — `.turn-voice` sub-line, listening-timer
  emphasis in the mic hint.
- `docs/PHASE6.md` — this file.

## Out of scope (explicitly not built)

- Real audio recording (no MediaRecorder, no audio stored or played
  back) — heard text only.
- Per-utterance playback, transcript audio, or any change to PIP's
  voice or the matcher.
- Any change to ticket numbering, status buckets, callback scheduling,
  or the re-file rule.

## Local verification (this round, headless Chrome, `next start`)

- `npm run build` exit 0; `npm run lint` exit 0, 0 errors, 6 warnings
  (the same 6 pre-existing warnings as Phase 3/4/5 — four
  `no-img-element` on `app/page.tsx`, one `exhaustive-deps` in
  `app/demo.tsx`, one unused var in `scripts/deploy-vercel.mjs`). One
  `react-hooks/refs` error found during the round (the hook's options
  ref assigned during render) and fixed with the effect pattern.
- **Split verified behaviour-neutral first:** after the split alone
  (before the feature), the build was green and the regression suite
  passed; the feature was built on top of the split only after that.
- Builder probe (**62/62 PASS**, `/home/hatch/pip-qa-phase6-builder/probe.mjs`,
  fresh CDP driver, report `report.json`, local `next start` on port
  3100): tour auto-open + Skip; matcher rules at beats 0–2 (missed,
  rebook, name, Thursday morning, nonsense→null, "Thursday"
  alone→null); callback slots; full Maya call by taps + callback
  scheduling; re-file hint visible while live and gone after the next
  reply; Sam cancel path (Cancelled filter, no scheduler on a cancelled
  outcome); Decline; voice picker mid-call (Warm UK), mute/pause
  toggles; dashboard, search, settings, exports, 390px zero overflow
  on load and in a call, honest labelling, zero console errors, zero
  page exceptions, zero failed local requests. Phase 6 with stubbed
  recognition (a stub result is never reported as heard audio):
  matched stub lands as a caller line with raw text + matched chip +
  0:03 duration; live timer shows "Listening… 0:01" while waiting
  (`role="timer"`); interim "Heard" updates; 60 s auto-stop fires on a
  never-ending stub, shows the plain cap message, stops the mic, logs
  `cap-60s`, and still saves the text with 1:00 + "stopped at 60
  seconds"; unmatched utterances are saved once, marked "Not matched —
  tap a reply", beat unchanged; talk time sums correctly (3 + 3 = 0:06
  on ticket detail, history row, and export); persists across reload;
  heard words are searchable ("dishwasher" finds the ticket); CSV gains
  `Caller said` + `Talk time` columns, JSON gains `callerSaid` +
  `talkTimeSecs`/`talkTime`; dashboard Clear search now renders with
  matches and clears the query.
- One probe bug found and fixed during the round (my probe, not the
  product): the first run picked the first non-Scheduled Maya ticket
  instead of the current voice call's ticket, failing 6 checks that the
  product had actually satisfied — fixed to select by the live-panel
  ticket id; re-run 62/62.
- Preview verification: deployment
  `dpl_22BsvBrqYk43pfiAJcv4Eeadyu8y` —
  https://pip-ai-reception-desk-ixh7ab3s2-rtumma756.vercel.app — serves
  the split build: the served page chunk is byte-identical to the fresh
  local build's page chunk (64,079 bytes, all 7 Phase 6 markers
  present); 5 of 7 served chunks byte-identical, the other 2 differing
  only in build-ID bytes. A live render check in headless Chrome from
  this VM was NOT possible — Chrome here cannot reach the external
  internet (the egress proxy needs auth Chrome cannot supply; curl
  reaches the Preview fine). The parent's live-browser UAT covers the
  Preview render instead.

## Not verified here (open conditions)

- **Live-browser UAT** on the Preview (tap-through, not headless)
  plus the **user's phone test** in real Safari — the standing final
  proof for every phase, batched at the end of all phases. Real voice
  input, iOS push-to-talk, mic behaviour, the live timer, and the 60 s
  cap in real Safari are decided only there.
- **Real audible voice / real speech recognition** — headless Chrome
  has no speakers and no real microphone; no audio was heard anywhere
  in this round. Recognition is proven only via stubbed results, as in
  Phase 3.

## Fix round (Dec 11 — live-browser UAT defects, Preview only)

UAT on the Phase 6 Preview found three defects; all three are fixed
in commit `1fa35ed`, Preview
https://pip-ai-reception-desk-mfynm7dyb-rtumma756.vercel.app
(deployment `dpl_DSBDm6izJ5MUxQFgNb9LB4objhnD`). Full write-up:
`docs/QA-REPORT-PHASE6-FIXROUND.md` (builder verification 140/140
headless checks; independent QA + parent live UAT + merge still owed).

- **Defect 1 — earlier tickets corrupted/renumbered; phantoms.**
  The corruption did NOT reproduce in any single-tab path, before or
  after the fix (exact 6-call sequence 53/53, alternate driver paths
  29/29 on the unfixed code; a parallel investigation,
  `docs/D1-INVESTIGATION.md`, independently reached "not a defect —
  UAT-session accounting"). Fixed structurally anyway:
  `persistTicket` now refuses to overwrite a stored record that
  belongs to another scenario (claims a fresh number instead), and
  `backToPicker()` releases `filedIdRef` like `start()`/`decline()`
  already did. Re-proven with the same 6-call sequence: exactly 6
  tickets, every finished ticket byte-identical afterwards.
- **Defect 2 — export talk time contradicts the UI.** CSV Talk time
  is now blank and JSON `talkTime` is `null` for tap-only tickets
  (`talkTimeSecs: 0`, `callerSaid: []` kept); voice tickets keep
  their real values. Proven with a mixed export; the unfixed build
  failed exactly those checks.
- **Defect 3 — search does not index spoken/transcript words.**
  `ticketMatches` now indexes transcript turn texts (`text` +
  `heard`) and the `preferred` field, so "Thursday morning" finds
  a tap-only Maya ticket in both inbox and dashboard search.
