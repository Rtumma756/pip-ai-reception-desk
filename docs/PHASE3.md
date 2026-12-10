# PIP Phase 3 — real voice input + callback scheduling

Date: 2026-12-10. Stage: Phase 3, Preview only. Do not merge to production.
Advance approval: user, Dec 10, 2026, ~8:40 a.m. EST ("Move forward will
all phases for pip till complete"). Preview only in this phase; the merge
happens after QA + live verification.

## What was built

### 1. Real voice input (caller speaks instead of tapping reply chips)

A **Tap to speak** mic button on the call screen (only while a call is live
and replies are offered, beats 0–4). It uses the browser's built-in
`SpeechRecognition` / `webkitSpeechRecognition` — free, no keys, no audio
sent anywhere except to the browser's own recogniser. PIP's spoken replies
stay Kokoro MP3s, unchanged. Tapping a reply always works instead; the mic
is only ever opened from the mic button's own user tap.

**iOS Safari rules** (from `~/AGENTS.md`, Dec 1 voice findings — they govern
every voice build):

- **Push-to-talk on iOS** — iOS ignores `continuous` and only allows
  `recognition.start()` from a user gesture, so one tap = one utterance;
  results accumulate, the session ends, and only a fresh tap restarts it.
  A timer auto-restart is refused with `not-allowed` and must NEVER be
  reported as a blocked mic — so auto-restart is desktop-only, and the
  only `start()` call in the code runs inside the button's click handler.
- **Continuous + auto-restart on desktop** — the `onend` handler restarts
  (from the end event, not a timer) while the user hasn't stopped it and
  the call is still live; a user stop or an error never restarts.
- **Live interim transcript** — "Heard: …" updates as the caller speaks.
- **Plain-language mic errors** — mic blocked → site-settings guidance;
  no connection → check Wi-Fi/data; no speech → retry or tap; no mic
  found → tap a reply instead. Never a raw error code on screen.
- **Mic primed with `getUserMedia` before `start()`** (iOS 18
  grant-abort); the priming stream is stopped right away — recognition
  opens the mic itself, the prime is only the grant. A priming failure
  (blocked / no mic) is reported plainly and recognition never starts.
- **15 s watchdog** for the silent hang after audio playback (WebKit bug
  321436): recognition that hears nothing for 15 s is aborted with a
  plain timeout message — never a stuck Listening button.
- **Never silently reset** — the button label always says what it will do
  next ("Tap to speak" / "Listening… tap to stop") and any error message
  stays visible until the next attempt.
- **Graceful degradation** — where recognition is unsupported the call
  screen shows "Voice input isn't available in this browser — tap a reply
  instead", never a crash.

**Matching (never guess):** spoken words are fuzzy-matched onto the
current reply chips (`matchSpeechToChoice` in `app/demo.tsx`). Explicit
keyword rules run first — slot picks ("Thursday morning" / "Thursday
afternoon" / "Wednesday" / "sooner" / "two o'clock"), confirmation
("yes" / "that's perfect" / "please book it"), cancel (only ever to the
cancel chip), names, intents — then a token-overlap fallback (≥ 2 shared
content words, score ≥ 0.4). "Thursday" alone never picks a slot (one
word, ambiguous between morning and afternoon). If nothing matches, the
heard text is shown with "that didn't match any reply — try again, or tap
a reply" and the beat does not advance. A matched reply runs the same
`choose()` path as a tap (same ticket, same transcript, same next PIP
line). Recognition is stopped before PIP's next line speaks, so PIP is
never picked up as the caller.

**On-device diagnostics:** every recognition event (start-attempt, result,
match, no-match, error, watchdog, stop, unsupported, mic-prime-failed) is
appended to localStorage `pip-voice-diag-v1` (last 100 events, nothing
sent anywhere) and the last 8 are shown in the call panel under "Voice
diagnostics".

**Test hooks (headless probing only):** `window.__pipMatchSpeech(spoken)`
returns the matched chip label (or null) for the current beat, and
`window.__pipCallbackSlots()` returns the slot list — so the matcher and
the slots can be probed without a microphone. Recognition itself can only
be probed by measurement/stub, never claimed as heard (see below).

### 2. Callback scheduling

After a call ends (outcome panel) or from a ticket's inbox detail view,
the caller picks a callback time and the ticket moves to **Scheduled**
with that time shown on the ticket and in the inbox. A Declined
(Open — message taken) ticket can be scheduled too, from its declined
view as well as from the inbox. Cancelled tickets never offer scheduling.

- Slots are generated from the real clock: today + tomorrow, 10:00 a.m.
  (morning) / 2:00 p.m. (afternoon) / 4:00 p.m. (afternoon), labelled e.g.
  "Tomorrow · Fri, Dec 11 · 10:00 AM (morning)". Past / too-soon slots
  for today are dropped; tomorrow's three always remain, so there is
  always something to pick. No hard-coded weekday anywhere.
- Persisted in the same localStorage store as the inbox
  (`pip-tickets-v1`): the ticket's `status` becomes `Scheduled`, its
  Callback row becomes `Callback scheduled — <time>`, and a `callbackAt`
  field holds the time. The booked slot is untouched. The Scheduled
  filter lists these tickets (the existing bucket already maps
  `Scheduled` → Scheduled).
- Cancelled tickets never offer scheduling — not in the outcome panel
  after a cancel, and not in the inbox detail view (found by independent
  QA on the first Preview: the cancel outcome still showed the scheduler;
  fixed before ship).
- The live ticket panel reflects the schedule immediately; re-scheduling
  picks a new time; starting a new call clears the live-panel schedule.

## Files changed

- `app/demo.tsx` — voice input (recognition lifecycle, matcher,
  diagnostics, test hooks), callback scheduler component + scheduling,
  mic UI, outcome/declined/inbox schedulers, incoming fineprint updated
  ("no microphone is used unless you tap the mic").
- `app/globals.css` — mic button, heard/error/diagnostics, scheduler
  styles, 390px stacking.
- `docs/PHASE3.md` — this file.

## Local verification (this round, headless Chrome, `next start`)

- `npm run build` exit 0; `npm run lint` exit 0, 0 errors, 6 warnings
  (5 pre-existing + 1 new `react-hooks/exhaustive-deps` warning for the
  `ctx` dep of the matcher-hook effect — cosmetic, same pattern as the
  existing `ctx` usage).
- Builder probe (43 checks, `/home/hatch/pip-qa-phase3-builder/probe.mjs`,
  fresh CDP driver, report `report.json`): matcher rules at beats 0–3
  (missed/rebook, name, Thursday morning/afternoon, sooner→Wed,
  two o'clock→Thu pm, yes, nonsense→null, "Thursday" alone→null),
  callback slots (4 slots, Today/Tomorrow labels, unique ids), stubbed
  recognition end-to-end (scripted "Thursday morning" advances the beat,
  transcript + `match` diagnostic logged), stubbed no-match (beat
  unchanged, heard text + retry invite shown, `no-match` logged),
  outcome scheduling (status Scheduled, time on ticket, Scheduled filter
  1), persistence across reload (localStorage + filter), Decline →
  schedule from the declined view (Scheduled filter 2), inbox-detail
  scheduling of a Resolved ticket (flips to Scheduled), zero console
  errors / exceptions / failed requests — **43/43 PASS**.
- One matcher bug found by the probe and fixed before deploy: "I need to
  rebook" matched the missed-appointment chip (shared /missed|rebook/
  pattern returned the first chip); rebook is now checked before missed.
- Three matcher precision misses found by independent QA on the first
  Preview (all near-synonym chips — either choice advances the call
  identically): "please book it" landed on the first yes chip, "great,
  thanks so much" on "Thank you!", "It's Maya Patel, M-A-Y-A" on the
  bare-name chip. Each phrasing now picks its own chip. The last one
  exposed a normaliser bug: apostrophes were replaced with a space, so
  "it's" became "it s" and no `it'?s` pattern could match; apostrophes
  are now stripped ("it's" → "its").
- One auto-restart bug found by independent QA on the first Preview: the
  desktop `onend` restart called the mic toggle, which saw
  `listening === true` and STOPPED listening instead of restarting — so
  desktop listening ended after the first utterance instead of
  continuing. The session starter (`startSession`) is now split from the
  button toggle (`toggleMic`); the restart calls the starter directly.
- Independent QA on the live Preview (see `docs/QA-REPORT-PHASE3.md`):
  **91/91 PASS on the final Preview** (matcher 33/33, stubbed voice
  20/20, scheduling 23/23, regression + 390px + unsupported 15/15),
  **CONDITIONAL SHIP**. Five defects found by QA across the round and
  all fixed + re-verified (see below). Production alias verified
  untouched (still Phase 2).
- One scheduler-scope miss found by independent QA: the cancel outcome
  still showed the callback scheduler. Cancelled tickets never offer
  scheduling now — not in the outcome panel, not in the inbox detail.
- Two probe artifacts, not product bugs: a leaked Chrome from a crashed
  probe run made later runs attach to a stale browser (killed; fresh
  port/profile per run after that), and a stale `next start` serving
  mixed chunks after a rebuild (killed; clean rebuild + fresh server).

## Deployments (Preview only — no production merge in this phase)

- `dpl_HmK17EJJDQFvkJ2gQzfHxjJtHG6V` — final, QA'd build:
  https://pip-ai-reception-desk-o31vrhqwp-rtumma756.vercel.app
- Earlier Preview builds in this round (superseded, not shipped):
  `dpl_DiBHyn1m61RFbaLQFnjmmEdExUnR`,
  `dpl_5xSyDYRz77EEnD7L5xadmoejW7hV`,
  `dpl_FDP72Cc79by99UYZ8eV9zuHupUgG`,
  `dpl_BhuX6MydBZndgVrTSjQmoAGXQz17`.

## What was NOT heard

As in Phases 1–2: no audio was heard anywhere — headless Chrome has no
speakers and no real microphone. Recognition was verified with a STUB
(a fake `SpeechRecognition` + fake `getUserMedia` injected before load,
delivering scripted transcripts) and by the pure matcher, which is the
part that decides what a heard sentence does. Whether real speech is
recognised on a real phone — iOS push-to-talk, the 15 s watchdog, the
mic-prime grant, interim text, and the plain-language errors — is decided
only by the user's phone test in real Safari, batched at the end of all
phases per the standing rules. The live-browser UAT tap-through is still
owed for this phase.
