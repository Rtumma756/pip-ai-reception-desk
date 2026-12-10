# Voice-switch double-speak — cause, fix, probe evidence

## Observation (live-browser UAT, Phase 2 fix round)

After a second mid-line voice switch (Warm UK → Calm on Maya Patel line 2),
the line was heard twice in full in the audio capture. The UAT could not tell
voices apart from the transcript, so it was unclear whether this was a real
double-speak or a capture artifact.

## Verdict: REAL, not a capture artifact

The double-speak is real and was reproduced headlessly. The fix round's
generation guard (`audioGenRef`) covered only the 5 s load-timeout in
`tryAudioLine`. Two other fall-through paths were unguarded:

1. **`play()` rejection catch (the confirmed mechanism).** When a voice switch
   lands while a line is still loading, `stopAudio()` pauses the shared
   element and removes its `src`, so the superseded attempt's pending
   `play()` rejects with `AbortError`. The catch called `done(false)`
   unconditionally, so the superseded `speakLine` fell through to the TTS
   fallback and re-spoke the old line in the old voice while the new line's
   MP3 played — the line heard twice in full.
2. **`onerror` handler.** Same unguarded `done(false)`; a load error racing a
   switch would fall through the same way.

Two adjacent holes of the same class were closed in the same fix:

3. `speakLine` started with `stopAudio()` only, so a previous line's TTS
   fallback utterance could keep speaking over a new line's recording.
4. A switch during the 1.5 s `waitForVoices` wait could let a superseded
   `speakLine` reach `synth.speak`.

## Fix (commit `2f5d3ec`, `app/demo.tsx` only — 30 insertions, 3 deletions)

- `play()` catch: `done(false)` only when `gen === audioGenRef.current`
  (a stale attempt stays silent and never settles — same rule as the stale
  5 s timeout).
- `onerror`: same generation guard.
- `speakLine` now starts with `stopSpeech()` (stops the audio element AND
  cancels any in-flight synth utterance) instead of `stopAudio()`.
- Generation check immediately before `synth.speak(u)`: if a newer line
  started while waiting for voices, the superseded line stays silent.

## Probe evidence

Probes: `/home/hatch/pip-qa-phase2/probe-ds1.mjs`, `probe-ds3.mjs`,
`probe-ds4.mjs`, `probe-ds4b.mjs`. Headless Chrome (Playwright Chromium)
via the project's CDP harness, against the live Preview.

- **DS1 (unthrottled, mid-play switches):** switches landed mid-play, so the
  old line was partial and the new line full by design — no fall-through.
  Also exposed probe issues: window-level listeners never see a detached
  audio element's events; CDP clicks need a `mouseMoved` first and a settle
  after smooth scrolling; clicks before hydration (~2–3 s) silently do
  nothing.
- **DS2: INVALID — probe artifact, discarded.** Its `on*` setter patch
  targeted `HTMLMediaElement.prototype`, but `onplaying`/`onended`/`onerror`
  live on `HTMLElement.prototype`, so the patch silently swallowed the app's
  handlers and every line "failed". (Verified with a descriptor-chain probe.)
- **DS3 pre-fix (throttled 25 KB/s + 300 ms latency, mid-load switches),
  old deployment: 5/7.** Each line's MP3 played exactly once in the new
  voice (`playing`/`ended` counts correct), BUT the superseded attempts
  logged `failed — falling back` twice and `no voices available` twice —
  the fall-through path was entered. Defect reproduced.
- **DS3 post-fix (same probe, new deployment): 7/7.** Zero `failed` logs,
  zero fallback warns; each line plays and ends exactly once in the new
  voice; zero `speechSynthesis.speak` calls.
- **DS4 regression (new deployment): 15/15** (11 direct passes + 4
  re-evidenced by DS4b 6/6 — DS4's four ticket checks failed only on a probe
  bug: `snapTicket` returns id `"Ticket PIP-1001"` with the "Ticket "
  prefix while the checks compared exact `"PIP-1001"`; the filed values
  were correct). Maya Thu 10:30 → Resolved, Jordan Thu 2:00 p.m. →
  Resolved, Sam reschedule Thu 10:30 → Resolved, Sam cancel → Cancelled,
  Decline → Open PIP-1005, inbox All 5 / Open 1 / Resolved 3 / Cancelled 1
  / Scheduled 0 with detail view + reload persistence, mute/pause toggles,
  mid-play switch (old partial + new full, zero failed logs), hero strip +
  `Simulated` labelling, zero console errors/exceptions.

Build `npm run build` exit 0; `npm run lint` exit 0, 0 errors
(5 pre-existing warnings).

## Deployment

- **New Preview:** https://pip-ai-reception-desk-dvktu0d5n-rtumma756.vercel.app
- Deployment `dpl_EQNakfwSHjZeboNbWC5RWrHpXLjr` (READY, HTTP 200),
  commit `2f5d3ec` pushed to `origin/main`.
- Production alias untouched — still serves Phase 1. No production merge.

## Caveat — what headless probing cannot prove

This headless Chrome has **zero** `speechSynthesis` voices, so the TTS
re-speak itself could never be heard here. What the probes prove is that the
fall-through path into TTS (the `failed — falling back` log + the
`no voices` warn) is no longer entered by a superseded line. Final proof is
the user's phone test in real Safari (which has voices): switch voices
mid-line, including while a line is still loading on a slow connection, and
confirm the line is heard exactly once, in the new voice.
