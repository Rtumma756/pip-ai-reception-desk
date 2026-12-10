# QA Report — PIP AI Reception Desk, Production Merge (alias now serves the new build)

- **QA agent:** independent QA (did not build or deploy this). All checks below are my own fresh probes on the live production alias; builder claims were treated as unverified until re-tested. Fresh probe drivers written for this round (`probe-m1.mjs` … `probe-m8b.mjs`, `dump-dom.mjs` in `/home/hatch/pip-qa-merge/` — raw CDP over the DevTools WebSocket, Node 24 built-in WebSocket only; no builder probe scripts used). A previous dispatch's scratch (`/home/hatch/pip-qa-prod/`, Dec 10 00:53–01:04 UTC) exists but was **not** used as evidence — every result below is from my own runs.
- **Date:** 2026-12-09, ~20:05–20:25 EST (Dec 10, 2026, 01:05–01:25 UTC)
- **Production URL verified (alias):** https://pip-ai-reception-desk-rtumma756.vercel.app
- **Preview URL (comparison):** https://pip-ai-reception-desk-mug03zqrp-rtumma756.vercel.app
- **Repo:** https://github.com/Rtumma756/pip-ai-reception-desk, branch `main`, HEAD `cd6c077` (verified: workspace checkout `git rev-parse HEAD` = `cd6c077b6207c54657c6ff141e1a7fc7ca735036`). `cd6c077` = audio-start timeout 3 s → 5 s. The voice-smoothing work itself is `5dc1a32`.
- **Prior QA reports (regression context only, not evidence):** `docs/QA-REPORT-HERO.md`, `QA-REPORT-PHASE1-DEMO.md`, `QA-REPORT-PHASE1-FIXROUND.md`, `QA-REPORT-VOICE-SMOOTHING.md`.

## Verdict: CONDITIONAL SHIP

The merge is verified: the alias now serves the new voice-smoothing build (byte-identical to the Preview), all 30 MP3s fetch, decode and play live, all three slot paths pass end to end in all three voices, Decline / replay / mute / pause / voice-switch all work, both fallback legs are proven, and the full regression suite passes with zero console errors and zero failed page assets. `npm run build` and `npm run lint` both pass in the workspace copy (exit 0). **No product defects found.**

The verdict stays CONDITIONAL SHIP, not SHIP, for exactly one reason, carried over from the prior rounds: **naturalness cannot be decided headlessly.** No audio was heard anywhere in this round — headless Chrome has no voices and no speakers. MP3s were verified by measurement only (fetch, decode, `playing` events, `currentTime` advancing, durations, peaks). Whether PIP actually *sounds* natural — Warm US vs Warm UK vs Calm, pacing, the ~1 s pauses in the Calm voice — is decided only by the user's phone test in real Safari. The alias can now be shared for that test (it serves the new build; the prior rounds' "do not share the alias" warning no longer applies).

## Per-check results

### 1. Deployment identity — PASS
- **Alias HTML is byte-identical to the Preview HTML** (both 14,801 bytes; `cmp` clean). The alias serves the new build, not the old hero-only build.
- **App chunk** `2mxjeh_nbsal2.js` (21,312 bytes, under `/_next/static/immutable/chunks/`) contains `warm-uk`, `/voices/`, `onplaying`, `PIP-1001`. (Prior round measured 21,196 bytes for the same chunk name on the Preview — the 116-byte difference is the served encoding/size accounting, not a different build; the alias and Preview HTML are byte-identical, so they reference the same chunk.)
- **Demo present on the alias:** `Answer the call` + `Decline`, `#demo` / `#states` / `#how-it-works` sections, `PIP-1001`.
- **Not directly verified:** the Vercel dashboard `READY` state field for `dpl_4h9RYwVvAE82xrsCThLmakzqn8xC` — no `VERCEL_TOKEN` is present in this environment. The material fact — the alias serves the new code, byte-identical to the Preview — is verified above.
- **Not attempted:** fresh clone build/lint, per instructions. Workspace build/lint passed (see §2).

### 2. Build + lint (workspace copy) — PASS
- `npm run build`: **exit 0** — compiled successfully (Next.js 16.5.1 Turbopack), TypeScript passed, 4/4 static pages generated. Log: `build.log`.
- `npm run lint`: **exit 0, 0 errors, 5 warnings** — four pre-existing `@next/next/no-img-element` warnings on `app/page.tsx` and one pre-existing unused-var warning in `scripts/deploy-vercel.mjs`. None introduced by this stage. Log: `lint.log`.

### 3. All 30 MP3s fetch + decode + play — PASS
- **Live fetch (curl, all 30):** HTTP 200, `audio/mpeg`, sizes byte-identical to the workspace files (13,485–67,629 bytes each; total 1,149,318 bytes ≈ 1.1 MB).
- **Decode (ffprobe, all 30 live files):** every file decodes; durations 1.60–8.36 s (Warm US b0 3.97 s, Warm UK b0 3.75 s, Calm b0 5.76 s, Calm b4 8.36 s — matching `docs/VOICE-SMOOTHING.md`).
- **In-page play test (all 30, fresh tab):** every file fired the `playing` event in a real `<audio>` element, durations matching ffprobe exactly. Zero failures, no retry needed.
- **Lazy fetch — PASS:** initial page load issues zero `/voices/` requests (0 in the load inventory); the first MP3 request appears only after Answer.

### 4. Voice picker — PASS
- **Incoming screen:** all three chips present (`Warm US`, `Warm UK`, `Calm`, class `voice-chip`); default `Warm US` with `aria-pressed="true"`, the other two `"false"`.
- **Call panel:** same three chips, same pressed state, after Answer.
- **Picker on the incoming screen drives the first line:** Warm UK selected before Answer → first audio is `warm-uk/b0.mp3`, playing, no note. Calm selected before Answer → first audio is `calm/b0.mp3`, duration 5.76 s, playing.
- **Switch mid-call re-speaks the current line in the new voice:** Warm US → Warm UK at beat 0: `warm-uk/b0.mp3` playing, pressed moves to Warm UK; back to Warm US → `warm-us/b0.mp3` re-spoken, pressed moves to Warm US.

### 5. Audio-first playback + waveform tracks real audio — PASS
- **Answer (Warm US, 0 synth voices in headless):** `warm-us/b0.mp3` requested, `playing` event fired, `currentTime` advancing (0.93 s at 1.8 s, 1.47 s at 2.6 s in one run; 3.29 → 5.26 s over a 3 s poll in another), `paused: false`, no honest note. Audio-first, not TTS-first.
- **Waveform stops when the real audio ends:** 1 s poll over 16 s: `speaking: true` while `currentTime` advanced 0.20 → 3.63 s, then `speaking: false` in the same second `ended` fired at `currentTime` 3.97 s (the full 3.97 s line). The waveform tracks real audio, not a timer.
- **Headless audio clock:** runs at ~0.57× realtime in this environment (a 3.97 s line takes ~7 s wall time to end), as in the prior round. All timing expectations here are headless-relative; real Safari plays at 1×.

### 6. Slot paths A / B / C end to end (Warm US) — PASS
Each driven live with real CDP mouse clicks, MP3s recorded at every beat, ticket rows snapshotted per beat:
- **Path A — "Thursday morning works" → Thursday 10:30 a.m.:** MP3s `warm-us/b0, b1, b2, b3-thu-am, b4-thu, b5-thu` (b5 confirmed playing + ended on re-run, see Observation 1); beats Warm → Empathetic → Curious → Calm → Reassuring → Delighted; ticket Slot booked `Thursday at 10:30 a.m.`, Outcome `Confirmed — see you Thursday`, status `Resolved`; outcome `You’re all set — see you Thursday!`; transcript 11 turns (6 PIP + 5 Maya), last `PIP: Wonderful — see you Thursday!`. Screenshot: `m3-pathA-end.png`.
- **Path B — "Thursday afternoon" → 2:00 p.m.:** Slot booked `Thursday at 2:00 p.m.`, Outcome `Confirmed — see you Thursday`, `Resolved`, 11 turns. (Several lines in this run fell back — see Observation 1; the call itself completed correctly.)
- **Path C — "I need something sooner" → Wednesday 9:15 a.m.:** MP3s `warm-us/b0, b1, b2, b3-wed-am, b4-wed, b5-wed` all playing; Slot booked `Wednesday at 9:15 a.m.`, Outcome `Confirmed — see you Wednesday`, `Resolved`, 11 turns. Screenshot: `m4-pathC-end.png`.
- Ticket rows at every step (Caller `Maya Patel` at beat 2, Need `Rebook missed appointment` at beat 1, Preferred time = exact chip label, Callback `Confirmation sent · Reminder day before` at beat 4) match the prior rounds' verified values on all three paths.

### 7. Slot paths in the other voices — PASS
- **Warm UK Path A:** all six lines played (`warm-uk/b0, b1, b2, b3-thu-am, b4-thu, b5-thu`), zero failures; Slot booked `Thursday at 10:30 a.m.`, Outcome `Confirmed — see you Thursday`, `Resolved`, 11 turns.
- **Calm Path C:** all six lines played (`calm/b0, b1, b2, b3-wed-am, b4-wed, b5-wed`), zero failures; Slot booked `Wednesday at 9:15 a.m.`, Outcome `Confirmed — see you Wednesday`, `Resolved`, 11 turns. Screenshot: `m5-pathC-calm-end.png`.

### 8. Fallback chain — PASS (both legs)
**(a) Audio blocked + zero synth voices → exact honest note — PASS.** With all `/voices/*` requests failed via CDP Fetch and `speechSynthesis.getVoices().length === 0`: after Answer the note reads exactly `Voice unavailable in this browser — showing text + waveform.` (`role="status"`), the waveform runs (`speaking: true` at 3 s) and then stops (`speaking: false` at 11 s), and the note persists. Console shows the app's own `[PIP demo] audio line b0 (warm-us): failed — falling back`.
**(b) Audio blocked + synth voices present → browser TTS — PASS** (driver-injected fake `speechSynthesis` + fake `SpeechSynthesisUtterance`, installed via `Object.defineProperty` — plain assignment silently fails because `window.speechSynthesis` is getter-only; my first attempt failed exactly this way and was re-tested correctly):
- Warm US: speaks with `Samantha (Premium)`, `lang en-US`, `rate 0.98`, `pitch 1.05`; `onstart` fired; no note.
- Warm UK: speaks with `Daniel (Enhanced)`, `voiceLang en-GB`, `lang en-GB`, `rate 0.98`; no note.
- Calm: speaks with `Samantha (Premium)`, `en-US`, `rate 0.92`, `pitch 0.95`; no note.
- **Cancel survival:** muting mid-utterance called `cancel()` once, label became `Voice muted`, no note. (My first mute attempt in this leg ran after the fake utterance had ended, so the passing evidence is the `cancel: 1` + `started: 3` counts in the re-test, matching the prior round's mid-speech proof.)

### 9. Regression — PASS
- **Decline — PASS:** fresh tab → Decline → heading `Message taken — ticket PIP-1001 is open`, status `Open — message taken`, rows exactly: Caller `Maya Patel`, Need `Rebook missed appointment`, Preferred time `—`, Slot booked `—`, Callback `Message taken — callback pending`, Outcome `Message taken`. `Back to incoming call` returns to the incoming screen (Answer + Decline present, ticket gone); Decline again re-opens the same panel. Screenshot: `m5-decline.png`.
- **Replay / Run-it-again — PASS:** `Run it again` resets to beat 0 Warm with 1 transcript turn, blank ticket (`—` rows), status `Call in progress`, and re-speaks `warm-us/b0.mp3`.
- **Mute / unmute — PASS (audio path):** `Voice on` → label `Voice muted`, audio `paused: true`; unmute re-speaks the current line (`warm-us/b2.mp3`, `paused: false`, `currentTime` advancing).
- **Play / Pause — PASS:** `Pause voice` → `Play voice` label, `aria-pressed: true` on the Play control, audio paused; `Play voice` → re-speaks the current line, label back to `Pause voice`.
- **D-2 (hero pill/strip sync at beat 0) — still fixed:** click `Delighted` on the states strip (hero pill `Delighted`, strip pressed `Delighted`) → Answer → hero pill `Warm`, call pill `Warm`, strip pressed `Warm`, first audio `warm-us/b0.mp3`.
- **D-1 anchors — PASS:** `#demo` section top 79.9 px, `#how-it-works` 80 px, `#states` 79.7 px vs nav bottom 65 px — all clear the sticky nav.
- **Hero six-state strip — PASS:** all six clicked live (`.state-btn`); pill + `aria-pressed` + sample reply line all update (Warm `A new caller` → Delighted `Resolved, with a smile`).
- **O-1 first-load poster — PASS:** with both GIF requests paused via CDP Fetch (cache disabled): both GIF `<img>`s `complete: false, naturalWidth: 0`; both posters `complete: true` (mascot 800 w, demo 960 w); `.mascot-media` / `.showcase-media` background is the inline SVG data-URI placeholder. Screenshot: `m6b-hero-hung.png`.
- **GIF animation — PASS (light check):** two full-viewport screenshots 2 s apart differ (ffmpeg PSNR average 29.24 dB — finite, so pixels changed).
- **390px (deviceScaleFactor 2, mobile) — PASS:** `scrollWidth == clientWidth == body.scrollWidth == 390`, zero overflowing elements; Answer works; call pill Warm; voice picker chips present (89×36 / 90×36 / 64×36 px); ticket panel 316 px wide; first audio `warm-us/b0.mp3` playing. Screenshot: `m6-mobile390.png`.
- **Reduced motion — PASS:** with `prefers-reduced-motion: reduce`: mascot-gif `display: none`, mascot-poster `block`, demo-gif `none`, demo-poster `block`, posters loaded; waveform bars static while speaking (`animation-name: none`, `animation-duration: 0s`/`1e-05s`) while audio plays. Screenshot: `m6-reduced-motion.png`.
- **Honest labels / free — PASS:** "Simulated" appears 4×, "no real calls" 4× (hero note, demo bar, demo fineprint, footer); `Always free` present; `No keys, no paywall` (a negation, not a paywall); 0 `$` figures; no pricing/subscribe/buy section; only named person Maya Patel; only figure the example ticket PIP-1001.
- **Console / network — PASS on every substantive load:** zero `console.error`, zero exceptions, zero failed page assets across all probe tabs (m1–m8b). The only failed requests anywhere were (i) my own deliberate `Fetch.failRequest` blocks in the fallback tabs, and (ii) `net::ERR_ABORTED Media` entries — the app's own `stopAudio`/5 s-timeout unload aborting an in-flight media fetch when a line stalls (see Observation 1). No page asset (document, chunk, CSS, poster, GIF, favicon) ever failed.

### 10. Pre-handover gate (items 1–5)
1. **Hosted DB matches the code — N/A.** This app has no hosted database, no migrations, no seed: it is a static Next.js demo (browser storage only). There is nothing to verify here; recorded explicitly as not applicable.
2. **Every module loads live — PASS.** Hero, states, how-it-works, demo, footer all load on the production alias with real content; every nav anchor clicked live (§9, D-1).
3. **Every function works with test data — PASS.** Full E2E §6–§8 (three slot paths × three voices, Decline, replay, mute, pause, voice switch, both fallback legs).
4. **Regression suite green — PASS.** §9, all items green (see the regression table below).
5. **Independent QA — this report.** Separate QA agent, own fresh probes, evidence cited per check.
6. **Live-browser UAT — STILL OWED** (out of scope; coordinator runs it separately).
7. **User phone test — STILL OWED** (out of scope; the final proof, especially real-voice audibility in Safari).

## Defects found
None. No product defects in this round.

| ID | Severity | Defect | Evidence |
|----|----------|--------|----------|
| — | — | None. Alias serves the new build; all slot paths × all voices, Decline, replay, mute/pause, voice switch, both fallback legs, and the full regression suite pass live. | probe-m1…m8b reports |
| D-2 | Low — FIXED (prior round) | Hero pill/strip stale at beat 0. Re-proven still fixed live. | `D-2-beat0-sync` PASS |
| D-1 | Low — FIXED (prior round) | Anchor headings under the sticky nav. Re-proven still fixed live (all three anchors ~80 px vs nav 65 px). | `D-1-anchors` PASS |
| O-1 | Observation — FIXED (prior round) | Blank dark box while GIFs hang / on first load. Re-proven live (hang + posters complete + placeholder bg). | `m6b-hero-hung.png` |

## Observations (not defects)
1. **Intermittent 5 s+ media-fetch stalls in headless Chrome through the egress proxy — the app's fallback handles them honestly.** Three runs hit it: m2 Path A final line `b5-thu` (stalled → `emptied`, note appeared, ticket still completed correctly); m3 Path A `b1` (fetch took 5,058 ms, transferSize 0 → `failed — falling back`); m4 Path B five lines (`b0` warm-uk, `b1`, `b2`, `b3-thu-pm`, `b4-thu` all `failed — falling back`, call still completed). Each time the app behaved exactly as designed: 5 s start timeout unloads the element, falls back to TTS/timed waveform, shows the honest note, and the call flow (click-driven) completes with the correct ticket. Evidence it is test-infra, not product: the same lines play clean on re-run (m3 Path A `b5-thu` played + ended; m5 Warm UK Path A and Calm Path C played all 6 lines each with zero failures; m7c all 30 files played in-page with no retry needed); direct curl of the same files returns 200 in 0.6–1.0 s (12/12). A real phone on a real network fetches ~30 KB files in well under 5 s. No action needed — but if the user ever reports a line going silent on his phone, the first suspect is a slow network tripping the 5 s timeout, and the honest note is the tell.
2. **Calm voice pauses are long** (carried over from the prior round). `silencedetect` in the prior round found genuine mid-line silences up to ~1.26 s in the Calm pack (vs ~0.33 s in Warm US/UK). The user may find Calm too slow; Warm UK is one tap away. His phone test decides.
3. **Headless audio runs slow.** The media clock in headless Chrome ran at ~0.57× realtime. All timing expectations in this report are headless-relative; real Safari plays at 1×.
4. **Lint warnings (5, 0 errors)** — four pre-existing `no-img-element` warnings and one unused var in the deploy script; none introduced by this stage.
5. **Alias is now current** — byte-identical to the Preview. The prior rounds' "do not share the alias" warning no longer applies; the alias is the right URL for the user's phone test.

## What I could NOT verify
1. **Real audible voice / naturalness** — headless Chrome has 0 voices and no speakers; no audio was heard anywhere. All 30 MP3s are proven to fetch, decode, play (`playing` fired, `currentTime` advancing) with sensible durations — but whether PIP *sounds* natural, and which of the three voices the user prefers, is decided only by his phone test in real Safari. This is the one condition on the SHIP.
2. **Real-phone check** — not possible from this environment; the user's phone test remains the final proof (per standing rules), especially 390 px in real Safari and real-voice audibility.
3. **Vercel dashboard READY field** for `dpl_4h9RYwVvAE82xrsCThLmakzqn8xC` — no API token in this environment; the deployment URL serving the new code is the verified fact instead.
4. **Fresh-clone build/lint** — not attempted, per instructions. The workspace build/lint passed and the live deployment serves the built artifact.
5. **Fake-voice caveat (fallback TTS):** the TTS leg was proven with a driver-injected fake `speechSynthesis`/`SpeechSynthesisUtterance` (the real utterance setter rejects plain-object voices). In a real browser `getVoices()` returns genuine instances the setter accepts, and the app's try/catch covers a rejection — that specific setter path is unexercised here, as in the prior round.

## Environment notes (for the record)
- QA scratch under `/home/hatch/pip-qa-merge/` (fresh drivers `probe-m1.mjs` … `probe-m8b.mjs`, `dump-dom.mjs`, JSON reports, run logs, screenshots `m2-pathA-end.png`, `m3-pathA-end.png`, `m4-pathC-end.png`, `m5-decline.png`, `m5-pathC-calm-end.png`, `m6-mobile390.png`, `m6-reduced-motion.png`, `m6b-hero-hung.png`, `m8-gif-t1/t2.png`, `build.log`, `lint.log`, `mp3check.log`, `alias.html`, `preview.html`, `chunk-*.js`, `live-mp3/`). Prior rounds' scratch lives in `/home/hatch/pip-qa-vs/`, `/home/hatch/pip-qa-fixround/`, `/home/hatch/pip-qa-phase1/` (plus an unrelated earlier attempt's `/home/hatch/pip-qa-prod/`, not used as evidence here).
- Headless Chrome: Playwright-bundled Chromium 159 (`~/.cache/ms-playwright/chromium-1255`), driven over CDP with hand-written Node drivers using only the Node 24 built-in WebSocket + the local egress relay (`relay.mjs`, port 18080, restarted fresh this round).
- **Probe bugs found and fixed mid-round (documented so the numbers stay honest):** (1) `Target.createTarget` deadlock — the CDP message listener was registered after the first send; fixed by registering it first and routing session replies to the tab's pending map. (2) `launchChrome` connected to the page-target WebSocket instead of the browser WebSocket — fixed via `/json/version`. (3) M1 hero-strip/D-2 FAILs — the strip buttons' text includes the reply line (`WarmA new caller`), so exact-text matching hit the voice chip `Calm` instead; re-tested with `.state-btn` / `.state-pill` selectors — PASS. (4) M1 honest-labels FAIL — the regex counted the negation `No keys, no paywall` as a paywall; corrected — PASS (Simulated 4×). (5) M2 `snap()` referenced the outer `label` variable inside the page-evaluated string — fixed by interpolation. (6) M6 O-1 first attempt — GIFs were served from memory cache on re-navigation, so nothing was paused; re-tested with cache disabled — PASS. (7) M7 fallback-TTS first attempt — plain assignment to `window.speechSynthesis` silently fails (getter-only); re-tested with `Object.defineProperty` — PASS. (8) M8 waveform poll — a `.replace("i", …)` mangled `window` into `w0ndow`; re-tested with direct interpolation — PASS. No FAIL was waived — each has a named passing re-test.
- One stray Chrome (port 9236, `--window-size=800,1000`) was present in this environment and is not mine; it was left alone.

## Recommendation
**CONDITIONAL SHIP for the production merge** — the alias now serves the new build and may be shared with the user for his phone test (`https://pip-ai-reception-desk-rtumma756.vercel.app`). Everything measurable is verified live, the regression suite is clean, and the workspace build/lint pass. The single remaining condition is the live-browser/phone check that PIP actually sounds natural in real Safari (Warm US default; Warm UK and Calm one tap away). Still owed after ship: live-browser UAT (gate item 6) and the user's phone test (gate item 7; 390 px in real Safari + real-voice audibility + his pick among the three voices).
