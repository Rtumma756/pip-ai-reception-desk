# QA Report — PIP AI Reception Desk, Voice-Smoothing Stage

- **QA agent:** independent QA (did not build this stage). All checks below are my own probes on the live Preview; builder claims were treated as unverified until re-tested. Fresh probe drivers written for this round (`probe-vs1.mjs` … `probe-vs9.mjs` in `/home/hatch/pip-qa-vs/` — raw CDP over the DevTools WebSocket, Node 24 built-in WebSocket only; no builder probe scripts used). The prior rounds' local relay (`/home/hatch/pip-qa/relay.mjs`, port 18080) was reused after restarting it.
- **Date:** 2026-12-09, ~23:00–23:55 EST (Dec 9, 2026)
- **New live Preview URL verified:** https://pip-ai-reception-desk-mug03zqrp-rtumma756.vercel.app
- **Alias URL:** https://pip-ai-reception-desk-rtumma756.vercel.app (serves a DIFFERENT, older build — no `warm-uk` / `/voices/` strings in it; do NOT test it or share it as this build)
- **Repo:** https://github.com/Rtumma756/pip-ai-reception-desk, branch `main`, HEAD `cd6c077` (verified: workspace checkout `git rev-parse HEAD` = `cd6c077b6207c54657c6ff141e1a7fc7ca735036`). `cd6c077` = audio-start timeout 3 s → 5 s (1 file, `app/demo.tsx`, +6/−1). The voice-smoothing work itself is `5dc1a32` (`app/demo.tsx` + `app/globals.css` + `docs/VOICE-SMOOTHING.md` + 30 MP3s in `public/voices/`).
- **Prior QA report:** `docs/QA-REPORT-PHASE1-FIXROUND.md` (CONDITIONAL SHIP; the single condition was real-voice audibility, still open — see verdict).

## Verdict: CONDITIONAL SHIP

Everything measurable passes: all 30 MP3s fetch and decode live, the picker works on both screens and re-speaks on switch, audio-first playback with waveform tracking real audio (`onplaying`/`onended`) is proven, both fallback legs are proven (exact honest note with zero voices; browser TTS with per-accent voice pick and prosody), all three slot paths pass end to end in all three voices, and the full regression suite from the prior rounds passes with zero console errors and zero failed page assets. `npm run build` and `npm run lint` both pass in the workspace copy (exit 0). **No product defects found.**

The verdict stays CONDITIONAL SHIP, not SHIP, for exactly one reason, carried over from the prior rounds: **naturalness cannot be decided headlessly.** No audio was heard anywhere in this round — headless Chrome has no voices and no speakers. MP3s were verified by measurement only (fetch, decode, durations, peak/RMS energy, silence structure). Whether PIP actually *sounds* natural — Warm US vs Warm UK vs Calm, pacing, the ~1 s pauses in the Calm voice — is decided only by the user's phone test in real Safari. Give the user the **new Preview URL** for that test, not the alias.

## Per-check results

### 1. Deployment identity — PASS
- **Served code is the new build:** the app chunk served by the Preview, `2mxjeh_nbsal2.js` (21,196 bytes, under `/_next/static/immutable/chunks/`), contains `warm-uk`, `/voices/`, `onplaying`, `Voice unavailable in this browser`, `PIP-1001`, and `Answer the call`. (My first probe run reported this FAIL — it looked for chunks under the old `/_next/static/chunks/` path; the re-test with the correct Turbopack `immutable/chunks/` path passes. Probe bug, not a page defect.)
- **Preview returns HTTP 200**, no login challenge (SSO protection off), demo present (`Answer the call`, `Decline`, `PIP-1001`).
- **Alias still serves the older build:** fetched and grepped — no `warm-uk` / `/voices/` strings. Do not share it.
- **Not directly verified:** the Vercel dashboard `READY` state field for `dpl_4h9RYwVvAE82xrsCThLmakzqn8xC` — no `VERCEL_TOKEN` is present in this environment and the `vercel` binary here is the connector CLI (no inspect/deployment subcommand). The material fact — this exact deployment URL serves the new code — is verified above.

### 2. Build + lint (workspace copy) — PASS
- `npm run build`: **exit 0** — compiled successfully in 9.2 s (Next.js 16.5.1 Turbopack), TypeScript passed, 4/4 static pages generated. Log: `build.log`.
- `npm run lint`: **exit 0, 0 errors, 5 warnings** — four pre-existing `@next/next/no-img-element` warnings on `app/page.tsx` and one pre-existing unused-var warning in `scripts/deploy-vercel.mjs`. None introduced by this stage. Log: `lint.log`.
- No fresh clone was attempted, per instructions.

### 3. All 30 MP3s fetch + decode — PASS
- **Live fetch (curl, all 30):** HTTP 200, `audio/mpeg`, sizes byte-identical to the workspace files (13,485–67,629 bytes each; total 1,149,318 bytes ≈ 1.1 MB, matching the builder's claim).
- **In-page decode (AudioContext.decodeAudioData, all 30, live from the Preview):** every file decodes; durations 1.60–8.36 s (Warm US b0 3.97 s, Warm UK b0 3.75 s, Calm b0 5.76 s, Calm b4 8.36 s — matching `docs/VOICE-SMOOTHING.md`); peaks 0.47–0.80 (no clipping, no silence-only files); overall RMS ≈ 0.07 for every file; mono, 44,100 Hz.
- **First probe run flagged the 8 Calm files FAIL** on a min-0.5 s-window RMS threshold (0.0001–0.0002). Re-measured with `ffmpeg silencedetect`: the Calm files contain genuine mid-line pauses (e.g. calm/b0 silent 3.45–4.49 s, 1.04 s; calm/b4-thu silent 0.91–2.18 s, 1.26 s), while Warm US/UK files have only ~0.32–0.33 s pauses. **No file has leading silence** (first silence starts ≥ 0.9 s in). The low windows are real speech pauses — the Calm voice's unhurried character, which the doc already flags ("the user may find it too slow"). Threshold issue, not a defect. Observation 1 below.
- **Lazy fetch — PASS:** initial page load issues zero `/voices/` requests (6 requests on load, none to `/voices/`); the first MP3 request appears only after Answer. First load is unchanged by the voice packs.

### 4. Voice picker — PASS
- **Incoming screen:** all three chips present (`Warm US`, `Warm UK`, `Calm`); default `Warm US` with `aria-pressed="true"`, the other two `"false"`.
- **Call panel:** same three chips, same pressed state, after Answer.
- **Switch mid-call re-speaks the current line in the new voice:** Warm UK → `warm-uk/b0.mp3`, `playing` fired, `currentTime` advancing, picker pressed moves to Warm UK; Calm → `calm/b0.mp3`, duration 5.76 s, `playing` fired, pressed moves to Calm; back to Warm US → `warm-us/b0.mp3` re-spoken. (My first Calm-switch attempt FAILed — the driver clicked the hero states strip's "Calm" button, which sits earlier in the DOM than the voice chip. Scoped re-test passes; the hero pill stayed `Warm`, confirming the strip was not touched. Probe bug, not a page defect.)
- **Picker on the incoming screen drives the first line:** Warm UK selected before Answer → first audio is `warm-uk/b0.mp3`, playing, no note.

### 5. Audio-first playback + waveform tracks real audio — PASS
- **Answer (Warm US, 0 synth voices in headless):** `warm-us/b0.mp3` requested, `playing` event fired, `currentTime` 0.93 s at 1.8 s and advancing (1.47 s at 2.6 s), `paused: false`, waveform `speaking: true`, **no honest note**. Audio-first, not TTS-first.
- **Waveform stops when the real audio ends:** long poll (1 s samples, 18 s): `ended` fired at wall-second 7 and `speaking` flipped to `false` in the same second, note still absent. (My first check FAILed at ~6.1 s — the headless audio clock runs at ~0.57× realtime, so the 3.97 s line takes ~7 s of wall time to end. Checked too early; re-test passes. Headless clock artifact, not a product defect. The safety-net timer at est + 8 s was never needed.)
- **Per-beat × voice (the full claim):** Warm US paths A/B/C (below); **Warm UK path A:** `warm-uk/b1, b2, b3-thu-am, b4-thu, b5-thu` in order, Resolved, slot `Thursday at 10:30 a.m.`; **Calm path C:** `calm/b1, b2, b3-wed-am, b4-wed, b5-wed` in order, Resolved, slot `Wednesday at 9:15 a.m.`. Every beat plays the right line for the selected voice.

### 6. Fallback chain — PASS (both legs)
**(a) Audio blocked + zero synth voices → exact honest note — PASS.** With all `/voices/*` requests failed via CDP Fetch and `speechSynthesis.getVoices().length === 0`: after Answer the note reads exactly `Voice unavailable in this browser — showing text + waveform.` (`role="status"`), the timed waveform runs and then stops, and the note persists. This also proves the `onplaying`-not-`onplay` fix: a blocked MP3 does not report "playing" and the honest fallback engages (the doc says the earlier `onplay` version failed exactly this probe).
**(b) Audio blocked + synth voices present → browser TTS — PASS** (driver-injected fake `speechSynthesis` + fake `SpeechSynthesisUtterance`, as in the prior round — the real setter rejects plain-object voices, so a fake class is required; in a real browser `getVoices()` returns genuine instances):
- Warm US: speaks with `Samantha (Premium)`, `lang en-US`, `rate 0.98`, `pitch 1.05`; `onstart` fired; no note.
- Warm UK: speaks with `Daniel (Enhanced)`, `voiceLang en-GB`, `lang en-GB`, `rate 0.98`; no note.
- Calm: speaks with `Samantha (Premium)`, `en-US`, `rate 0.92`, `pitch 0.95`; no note.
- **Cancel survival:** muting mid-utterance (timed to land while the fake utterance was live) called `cancel()` once, label became `Voice muted`, waveform stopped; unmuting re-spoke the current line (new speak call + new `onstart`, no note). (My first mute/unmute attempt FAILed its assertion — it muted after the 400 ms fake utterance had already ended, so no cancel ever ran; the assertion was vacuous. The mid-speech re-test passes.)

### 7. Slot paths A / B / C end to end (Warm US) — PASS
Each driven live with real CDP mouse clicks, MP3 recorded at every beat:
- **Path A — "Thursday morning works" → Thursday 10:30 a.m.:** MP3s `warm-us/b1, b2, b3-thu-am, b4-thu, b5-thu`; beats Warm → Empathetic → Curious → Calm → Reassuring → Delighted; ticket Slot booked `Thursday at 10:30 a.m.`, Outcome `Confirmed — see you Thursday`, status `Resolved`; outcome `You’re all set — see you Thursday!`; transcript 11 turns (6 PIP + 5 Maya), last `PIP: Wonderful — see you Thursday!`.
- **Path B — "Thursday afternoon" → 2:00 p.m.:** MP3s `warm-us/b1, b2, b3-thu-pm, b4-thu, b5-thu`; Slot booked `Thursday at 2:00 p.m.`, Outcome `Confirmed — see you Thursday`, `Resolved`.
- **Path C — "I need something sooner" → Wednesday 9:15 a.m.:** MP3s `warm-us/b1, b2, b3-wed-am, b4-wed, b5-wed`; Slot booked `Wednesday at 9:15 a.m.`, Outcome `Confirmed — see you Wednesday`, `Resolved`.
- Ticket rows at every step (Caller `Maya Patel` at beat 2, Need `Rebook missed appointment` at beat 1, Preferred time = exact chip label, Callback `Confirmation sent · Reminder day before` at beat 4) match the prior rounds' verified values on all three paths.

### 8. Regression — PASS
- **Decline — PASS:** fresh tab → Decline → heading `Message taken — ticket PIP-1001 is open`, status `Open — message taken`, rows exactly: Caller `Maya Patel`, Need `Rebook missed appointment`, Preferred time `—`, Slot booked `—`, Callback `Message taken — callback pending`, Outcome `Message taken`. `Back to incoming call` returns to the incoming screen (Answer + Decline present, ticket gone); Decline again re-opens the same panel.
- **Replay / Run-it-again — PASS:** `Run it again` resets to beat 0 Warm with 1 transcript turn, blank ticket (`—` rows), status `Call in progress`, and re-speaks `warm-us/b0.mp3`.
- **Mute / unmute — PASS (audio path):** `Voice on` → label `Voice muted`, `speaking: false`, audio `paused: true`; unmute re-speaks `warm-us/b0.mp3` (`paused: false`, `speaking: true`).
- **Play / Pause — PASS:** `Pause voice` → `speaking: false`, `aria-pressed: true` on the Play control; `Play voice` → re-speaks `warm-us/b0.mp3`, `speaking: true`.
- **D-2 (hero pill/strip sync at beat 0) — still fixed:** click `Delighted` on the states strip (hero pill `Delighted`, strip pressed `Delighted`) → Answer → hero pill `Warm`, call pill `Warm`, strip pressed `Warm`.
- **D-1 anchors — PASS:** `#demo` section top 79.9 px, `#how-it-works` 80 px, `#states` 79.7 px vs nav bottom 65 px — all clear the sticky nav. (Two earlier attempts FAILed on `#states`: first the selector assumed an `h2`/`.eyebrow` that the states section doesn't have; then the click used a straight apostrophe in "PIP's moods" while the page uses ’, so the link was never clicked. Re-tested via `a[href="#states"]` — passes. Probe bugs, not page defects.)
- **Hero six-state strip — PASS:** all six clicked live; pill + `aria-pressed` + sample reply line all update (Warm `A new caller` → Delighted `Resolved, with a smile`).
- **O-1 first-load poster — PASS (light re-check):** with both GIF requests paused via CDP Fetch, both posters `complete: true` (mascot 800 w, demo 960 w), `.mascot-media` background is the inline SVG data-URI placeholder; screenshot `vs-hero-hung.png`.
- **390px (deviceScaleFactor 2, mobile) — PASS:** `scrollWidth == clientWidth == body.scrollWidth == 390`, zero overflowing elements; Answer works; call pill Warm; voice picker chips present; chips 218×44 px and 154×44 px; ticket panel 316 px wide. Screenshot: `vs-mobile390.png`.
- **Reduced motion — PASS:** with `prefers-reduced-motion: reduce`: mascot-gif `display: none`, mascot-poster `block`, demo-gif `none`, demo-poster `block`, waveform bars static (`animation-name: none`, `animation-duration: 0s`) while speaking. Screenshot: `vs-reduced-motion.png`.
- **Honest labels / free — PASS:** "Simulated( demo)? — no real calls, synthetic data only" appears 4× (hero note, demo bar, demo fineprint, footer); `Always free` present; 0 `$` figures; no pricing, no testimonials; only named person Maya Patel; only figure the example ticket PIP-1001. (First count FAILed — the regex only matched the demo bar's exact "Simulated — …" wording and missed the hero/footer's "Simulated demo — …" variant. Re-count with the correct pattern passes.)
- **Console / network — PASS on every substantive load:** zero `console.error`, zero exceptions, zero failed page assets across all probe tabs (vs1–vs6). Full-load request inventory (clean run): 15 requests, 0 failed — Document 200, both GIFs 200 (`raw.githubusercontent.com`), both posters 200, CSS 200, all 7 chunks 200, favicon 200, `vercel.live` feedback script 204. The only failed requests anywhere in the round were my own deliberate `Fetch.failRequest` blocks in the fallback tabs, plus transient egress-proxy tunnel failures in my test infra (see Environment notes) — never a page asset.

## Defects found
None. No product defects in this round.

| ID | Severity | Defect | Evidence |
|----|----------|--------|----------|
| — | — | None. Voice picker, audio-first playback, both fallback legs, all slot paths × all voices, and the full regression suite pass live. | probe-vs1…vs9 reports |
| D-2 | Low — FIXED (prior round) | Hero pill/strip stale at beat 0. Re-proven still fixed live. | `D-2-beat0-sync` PASS |
| D-1 | Low — FIXED (prior round) | Anchor headings under the sticky nav. Re-proven still fixed live (all three anchors ~80 px vs nav 65 px). | `D-1-anchors-href` PASS |
| O-1 | Observation — FIXED (prior round) | Blank dark box while GIFs hang / on first load. Re-proven live (light check: posters complete, placeholder bg). | `O-1-hang-poster` PASS |

## Observations (not defects)
1. **Calm voice pauses are long.** `silencedetect` finds genuine mid-line silences up to ~1.26 s in the Calm pack (vs ~0.33 s in Warm US/UK). During those pauses the waveform keeps animating while nothing is heard — inherent to a fixed-bar CSS waveform, not a timer fake — but the user may find Calm too slow, as `docs/VOICE-SMOOTHING.md` already anticipates. His phone test decides; Warm UK is one tap away if so.
2. **Headless audio runs slow.** The media clock in headless Chrome ran at ~0.57× realtime (a 3.97 s line took ~7 s wall time to reach `ended`). All timing expectations in this report are headless-relative; real Safari plays at 1×.
3. **Lint warnings (5, 0 errors)** — four pre-existing `no-img-element` warnings and one unused var in the deploy script; none introduced by this stage. (The prior round's `voicesRef` write-only note is moot — that code is gone in the rewrite.)
4. **Alias is stale** — still serves the pre-voice build. Share only the Preview URL in §1.

## What I could NOT verify
1. **Real audible voice / naturalness** — headless Chrome has 0 voices and no speakers; no audio was heard anywhere. All 30 MP3s are proven to fetch, decode, play (`playing` fired, `currentTime` advancing) with sensible durations, peaks, and energy — but whether PIP *sounds* natural, and which of the three voices the user prefers, is decided only by his phone test in real Safari. This is the one condition on the SHIP.
2. **Real-phone check** — not possible from this environment; the user's phone test remains the final proof (per standing rules), especially 390 px in real Safari and real-voice audibility.
3. **Vercel dashboard READY field** for `dpl_4h9RYwVvAE82xrsCThLmakzqn8xC` — no API token in this environment; the deployment URL serving the new code is the verified fact instead.
4. **Fresh-clone build/lint** — not attempted, per instructions. The workspace build/lint passed and the live deployment serves the built artifact.
5. **Fake-voice caveat (fallback TTS):** the TTS leg was proven with a driver-injected fake `speechSynthesis`/`SpeechSynthesisUtterance` (the real utterance setter rejects plain-object voices). In a real browser `getVoices()` returns genuine instances the setter accepts, and the app's try/catch covers a rejection — that specific setter path is unexercised here, as in the prior round.

## Environment notes (for the record)
- QA scratch under `/home/hatch/pip-qa-vs/` (fresh drivers `probe-vs1.mjs` … `probe-vs9.mjs`, JSON reports, run logs, screenshots `vs-pathA-end.png`, `vs-mobile390.png`, `vs-reduced-motion.png`, `vs-hero-hung.png`, `build.log`, `lint.log`). Prior rounds' scratch lives in `/home/hatch/pip-qa-fixround/` and `/home/hatch/pip-qa-phase1/`.
- Headless Chrome: Playwright-bundled Chromium 159 (`~/.cache/ms-playwright/chromium-1255`), driven over CDP with hand-written Node drivers using only the Node 24 built-in WebSocket.
- **Four initial FAILs were all probe bugs / threshold issues, each re-tested to PASS** (documented inline above so the numbers stay honest): wrong chunk path (`identity`), min-window-RMS threshold vs real Calm pauses (`mp3-decode-30`), checking waveform-end too early for the slow headless audio clock, clicking the hero strip's "Calm" instead of the voice chip, a vacuous mute assertion (muted after the fake utterance had ended), a D-1 selector assuming an `h2` the states section lacks, a straight-vs-curly apostrophe in the "PIP's moods" click, and a regex missing the "Simulated demo — …" variant. No FAIL was waived — each has a named passing re-test.
- **Egress-proxy / relay flapping:** late in the round the local relay path started failing Document loads (`ERR_TUNNEL_CONNECTION_FAILED`, `ERR_TIMED_OUT`) while direct curl through the same proxy returned 200 in ~1–3 s. Restarting the relay (running since Dec 09) restored clean Chrome loads immediately (full inventory 15 requests, 0 failed). The failures were test-infra staleness, not the page — all six substantive probe runs loaded cleanly — but the flakiness is recorded here because it briefly looked like a page failure. Note: Chrome does not accept embedded credentials in `--proxy-server` (`ERR_NO_SUPPORTED_PROXIES`), which is why the relay exists.
- Two probe runs (`vs7` lazy-load inventory, `vs8` request inventory) ran during the flap window; their substantive findings (zero `/voices/` requests before Answer; zero exceptions) stand, and the clean inventory was re-established after the relay restart.

## Recommendation
**CONDITIONAL SHIP for the voice-smoothing stage as a preview for the user's phone test** — give the user the **new Preview URL** (`https://pip-ai-reception-desk-mug03zqrp-rtumma756.vercel.app`, not the alias). Everything measurable is verified live, the regression suite is clean, and the workspace build/lint pass. The single remaining condition is the live-browser/phone check that PIP actually sounds natural in real Safari (Warm US default; Warm UK and Calm one tap away). Still owed after ship: live-browser UAT and the user's phone test (390 px in real Safari + real-voice audibility + his pick among the three voices).
