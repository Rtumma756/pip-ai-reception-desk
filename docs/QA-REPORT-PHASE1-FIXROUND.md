# QA Report — PIP AI Reception Desk, Phase 1 Fix Round (voice, Decline, O-1 first-load poster)

- **QA agent:** independent QA (did not build these fixes). All checks below are my own probes; builder claims were treated as unverified until re-tested. Fresh probe drivers written for this round (`probe5.mjs`, `probe6.mjs`, plus focused drivers `dbg-o1b.mjs`, `dbg-gif3.mjs` — my own raw-CDP drivers over the DevTools WebSocket; no builder probe scripts used; the prior round's `relay.mjs` infrastructure was reused after restarting it, since the relay process had died).
- **Date:** 2026-12-09, ~22:06–22:25 EST (Dec 9, 2026)
- **New live Preview URL verified:** https://pip-ai-reception-desk-2imcyc2d9-rtumma756.vercel.app
- **Alias URL:** https://pip-ai-reception-desk-rtumma756.vercel.app (serves a DIFFERENT, older build — see deployment findings; do NOT test it as this build)
- **Repo:** https://github.com/Rtumma756/pip-ai-reception-desk, branch `main`, HEAD `30d4365` (verified: workspace checkout `git rev-parse HEAD` = `30d4365d65dcd865c39baac28fe5134ca5bc74fc`; `git show 30d4365` = exactly three files changed, `app/demo.tsx` + `app/globals.css` + `app/page.tsx`, matching the claimed fix scope and nothing else)
- **Prior QA report:** `docs/QA-REPORT-PHASE1-DEMO.md` (Phase 1 demo CONDITIONAL SHIP; D-2 recheck CONDITIONAL SHIP with the single condition = fresh-checkout build/lint decision)

## Verdict: CONDITIONAL SHIP

All three fixes are verified live on the new Preview, the full regression suite passes, and **`npm run build` + `npm run lint` now PASS in the workspace copy** — which clears the one condition left open by the prior two rounds (this round's scope defines the workspace build/lint as the check; no fresh clone was attempted, per instructions). No new defects found.

The verdict stays CONDITIONAL SHIP, not SHIP, for exactly one reason: **Defect 1 (voice audibility) cannot be fully closed on headless evidence alone.** Headless Chrome has 0 voices, so no audio was heard here. Everything the headless environment *can* prove about the voice fix is proven (see check 2, including a fake-voice test that speaks with the en-US voice and survives a cancel), but whether PIP is actually heard — voice quality, timing, mute/pause with real TTS — still needs a live browser / phone check. Give the user the **new Preview URL** for the phone test, not the alias and not the superseded previews.

## Per-check results

### 1. Deployment state + build identity — PASS
- **Vercel API `get_deployment` on `dpl_9qFCKXVxvCdhNHFUiHMMpy3gdCyC` (queried this round):** `state: READY`, `readyState: READY`, `url: pip-ai-reception-desk-2imcyc2d9-rtumma756.vercel.app`, project `pip-ai-reception-desk` (nextjs), region `iad1`, creator `rtumma756`, no alias attached (`alias: []`, `target: null`).
- **New build served (not the old preview):** live page returns HTTP 200 with the demo present (`Answer the call` button, `PIP-1001` reference, preload link — see below). Served HTML is 14,260 bytes (prior preview 14,171 — the +89 bytes are the new preload link). The app chunk is `3979cxy3jw4k0.js` (19,673 bytes), fetched directly: it contains `Voice unavailable in this browser`, `Message taken`, `voiceschanged`, `Back to incoming call`, and `fetchPriority:"high"` — the new code is the code being served.
- SSO Deployment Protection is off — the Preview URL returns 200 with no login challenge (curl, no cookies), so the user's phone test will open without a Vercel login.
- **Alias still serves a DIFFERENT (older) build:** alias HTML 13,299 bytes with chunk `32fbghscd7540.js` (the hero-build chunk from the earlier rounds), versus the Preview's `3979cxy3jw4k0.js`. Give the user the Preview URL.

### 2. Build + lint (workspace copy) — PASS
- `npm run build` in `~/workspace/pip-ai-reception-desk`: **exit 0** — compiled successfully (Next.js 16.5.1 Turbopack), TypeScript passed, 4/4 static pages generated. Log: `build.log`.
- `npm run lint`: **exit 0, 0 errors, 5 warnings** — four pre-existing `@next/next/no-img-element` warnings on `app/page.tsx` (the `<img>` GIF/poster tags, unchanged by this fix round) and one pre-existing unused-var warning in `scripts/deploy-vercel.mjs`. No new lint issues. Log: `lint.log`.
- This clears the prior rounds' open condition. No fresh clone was attempted in this round, per instructions (the earlier fresh-clone chain was stopped by a system execution-risk notice and stays a parent-agent decision).

### 3. Voice fix — PASS (headless proof; real audibility still owed)
**Code review (all claims confirmed present in `app/demo.tsx`):** mount-priming `useEffect` (`getVoices()` + `voiceschanged` listener into `voicesRef`); `waitForVoices(synth, ms = 1500)` bounded wait; explicit voice pick (`en-US` → `en*` → first), `u.voice` in try/catch + `u.lang = "en-US"`; cancel only when `synth.speaking || synth.pending` plus a 50 ms `setTimeout` tick before speaking; `u.onstart` clears the honest note plus a 2.5 s never-started watchdog that falls back to the timed waveform and sets the note; the note itself (`Voice unavailable in this browser — showing text + waveform.`, `role="status"`). One code note: `voicesRef` is written but never read for decisions — `waitForVoices` re-reads `synth.getVoices()` directly — harmless dead weight, not a defect.

**(a) Headless, 0 voices — PASS.** `speechSynthesis.getVoices().length === 0`. After "Answer the call": at ~2.2 s the honest note reads exactly `Voice unavailable in this browser — showing text + waveform.` and the waveform has the `speaking` class; after ~7 s the waveform stops (`speaking: false`) while the note stays visible. The note appears only after a speak is attempted (not on the incoming screen), and the waveform is never silently presented as speech.
- **Mute:** "Voice on" → label becomes "Voice muted", `speaking: false`; unmute re-speaks the current line (`speaking: true`, note still shown).
- **Pause/Play:** "Pause voice" → `speaking: false`, `aria-pressed: true` on the Play control; "Play voice" → `speaking: true` (current line re-spoken).
- Console shows only the app's own honest `console.warn("[PIP demo] speechSynthesis: no voices available — text + waveform only")` per speak attempt — expected in headless, not an error.

**(b) Fake-voice test (async voices + en-US pick + cancel survival) — PASS.** Fresh tab with a driver-injected fake `speechSynthesis` (voices arrive only when armed, 400 ms after the Answer click) plus a fake `SpeechSynthesisUtterance` class (needed because the real `Utterance.voice` setter rejects plain-object voices — they are not genuine `SpeechSynthesisVoice` instances; in a real browser `getVoices()` returns genuine instances, which the setter accepts, and the app's try/catch covers a rejection — see "What I could NOT verify"):
- First `speak()` called at **401 ms after the click** — i.e. `speakLine` waited for `voiceschanged` instead of deciding "no voices" on the empty first call and instead of speaking with no voice.
- The utterance carried `voice: "Fake US English"`, `voiceLang: "en-US"`, `lang: "en-US"` — the explicit en-US pick, not the default.
- `onstart` fired (`started: 1`); the honest note did **not** appear.
- Second utterance after a cancel survived: `cancel()` called once, then a chip tap produced speak call #3 with `onstart` fired (`started: 3`, `calls: 3`) and still no note — the cancel + 50 ms tick does not swallow the next utterance.
- Zero console errors on that tab.

**NOT verified: real audible speech.** No voices exist in this environment, so no audio was heard. This is the one condition on the SHIP — see verdict.

### 4. Decline fix — PASS (fresh tab, exact UAT failure mode)
- Fresh tab → incoming screen → click **Decline** (real CDP mouse click): the message-taken panel appears with heading `Message taken — ticket PIP-1001 is open` and the live ticket panel for PIP-1001 with status `Open — message taken` and rows exactly as claimed: Caller `Maya Patel`, Need `Rebook missed appointment`, Preferred time `—`, Slot booked `—`, Callback `Message taken — callback pending`, Outcome `Message taken`. Screenshot: `fix5-decline.png`.
- **Reset:** "Back to incoming call" returns to the incoming screen (`Answer the call` + `Decline` present, ticket panel gone); clicking **Decline again** re-opens the message-taken panel with the same heading and status. Decline is reachable again after the reset.
- Zero console errors on the Decline tab.

### 5. O-1 first-load poster — PASS (hang test + error swap, both media)
**Code review (all claims confirmed):** `<link rel="preload" as="image" href="/pip-mascot-poster.png" fetchPriority="high" />` in `app/page.tsx` — present in the served HTML; inline zero-network SVG data-URI placeholder as `background-image` of `.mascot-media` and `.showcase-media` in `app/globals.css`; demo poster `loading="lazy"` removed (live DOM: no `loading` attribute on either poster = eager default); the GIF error-swap ref callback untouched.

**Hero hang test (cache disabled, both GIF requests paused indefinitely via CDP Fetch):**
- Both GIF requests paused (2 paused); both GIF `<img>`s `complete: false, naturalWidth: 0`; both posters `complete: true` (mascot 800w, demo 960w); `.mascot-media` computed `background-image` is the `data:image/svg+xml,…` placeholder.
- Hero-region pixel evidence from the hung screenshot (`fix5-hero-hung.png`): **n = 118,991 px, mean luminance 44.14, sd 47.64, 104 distinct 16-level colors, top-color fraction 0.385** — rich poster content, never a blank dark box. (My first probe run mis-measured this as n=0 due to a probe bug — `r.width`/`r.height` on a rect stored as `w`/`h`; re-measured correctly with the same decoder on the same file.)
- **Showcase hang test** (focused re-run, scrolled into view so the lazy demo GIF request fires): both GIFs paused; demo poster `complete: true, naturalWidth: 960` while the demo GIF hangs; showcase-region pixels **mean 30.18, sd 35.65, 122 distinct colors** — poster visible while hung.
- **Error swap — PASS:** failing both hung requests swaps all four `<img>`s to their poster PNGs (`mascot-gif` → `pip-mascot-poster.png`, `demo-gif` → `pip-demo-poster.png`, each `complete: true`, `naturalWidth` 800 / 960). The two `net::ERR_FAILED Image` entries in that run are my deliberate `Fetch.failRequest` calls, not page defects.

### 6. Slot paths A / B / C end to end — PASS
Each driven live with real CDP mouse clicks on the reply chips, snapshots at every beat:
- **Path A — "Thursday morning works" → Thursday 10:30 a.m.:** beats Warm → Empathetic → Curious → Calm → Reassuring → Delighted; ticket Slot booked `Thursday at 10:30 a.m.`, Outcome `Confirmed — see you Thursday`, status `Resolved`; outcome `You’re all set — see you Thursday!`; transcript 11 turns (6 PIP + 5 Maya), last `PIP: Wonderful — see you Thursday!`.
- **Path B — "Thursday afternoon" → 2:00 p.m.:** same beat progression; Slot booked `Thursday at 2:00 p.m.`, Outcome `Confirmed — see you Thursday`, `Resolved`. Reached via "Run it again" reset (beat 0, Warm, transcript reset to 1 turn).
- **Path C — "I need something sooner" → Wednesday 9:15 a.m.:** Slot booked `Wednesday at 9:15 a.m.`, Outcome `Confirmed — see you Wednesday`, `Resolved`.
- Ticket rows at every step (Caller → Maya Patel at beat 2, Need at beat 1, Preferred time = exact chip label, Callback `Confirmation sent · Reminder day before` at beat 4) match the prior round's verified values on all three paths.

### 7. Regression — PASS
- **D-2 (hero pill/strip sync at beat 0) — still fixed:** fresh load → click **Delighted** on the states strip (verified pre-state hero pill `Delighted`, strip pressed `Delighted`) → "Answer the call" → beat 0 reads hero pill `Warm`, call pill `Warm`, strip pressed `Warm`. Also confirmed after pause toggles (hero + call pill both `Warm` at beat 0).
- **D-1 anchors — PASS:** "See it in action" → `#demo`, H2 top 110.9px vs nav bottom 65px; "How it works" → H2 top 183px; "PIP's moods" → section top 79.7px. All headings clear the sticky nav.
- **Hero six-state strip — PASS:** all six clicked live; pill + `aria-pressed` + reply line all update (Warm `A new caller` → Delighted `Resolved, with a smile`).
- **Mute/pause — PASS** (check 3). **Replay / Run-it-again — PASS:** "Run it again" resets to beat 0 Warm with 1 transcript turn (Path B); "Replay call" re-starts the call (fresh beat-0 speak observed in the fake-voice tab).
- **GIF animation — PASS:** mascot GIF 3,944 px changed (3.16%) between frames 1.5 s apart; demo GIF **4,538 px changed (0.7%)** between full-viewport shots 1.5 s apart after `complete: true`. Both GIF files are genuinely animated (parsed: demo 600 frames × 10 cs = 60 s loop at 10 fps; mascot 360 frames × ~16.7 cs = 60 s loop at 6 fps). The demo animation is subtle (screen-recording style) — an observation, not a defect. Note: my probe6 clipped screenshots of the showcase after scrolling captured the wrong region (uniform body background `#0a0f1e`) — a headless clip-coordinate artifact, not a page defect; the full-viewport measurement supersedes it.
- **390px (deviceScaleFactor 2, mobile) — PASS:** `scrollWidth == clientWidth == body.scrollWidth == 390`, zero overflowing elements; "Answer the call" works; call pill Warm; chips 218×44px and 154×44px; ticket panel 316px wide; voice note present. Screenshot: `fix6-mobile390.png`.
- **Reduced motion — PASS:** with `prefers-reduced-motion: reduce` emulated: mascot-gif `display: none`, mascot-poster `block`, demo-gif `none`, demo-poster `block`, poster loaded; waveform bars static while speaking (`animation-name: none`, `animation-duration: 0s`). Screenshot: `fix6-reduced-motion.png`.
- **Console / network — PASS on every load:** zero `console.error`, zero exceptions, zero failed page assets across all six probe tabs. The only warnings anywhere are the app's own honest voice-unavailable `console.warn`s in headless. Request hosts across the runs: only `*.vercel.app` (page, chunks, posters), `raw.githubusercontent.com` (the two GIFs), `vercel.live` (Vercel feedback script), and `data:` (the SVG placeholder). No third-party API, no key, no payment host.
- **Free / no keys / no paywall / no real calls — PASS:** full-page text has 0 `$` figures, no "pricing", no "trusted by / loved by", no testimonials; "Always free" present; "Simulated demo" appears 3×; only named person is Maya Patel (synthetic caller); only figure is the example ticket PIP-1001. Voice is `speechSynthesis` only; no microphone, no real calls.

## Defects found
None. No new defects in this round.

| ID | Severity | Defect | Evidence |
|----|----------|--------|----------|
| — | — | None. Voice, Decline, and O-1 fixes all verified live; regression clean. | — |
| D-2 | Low — FIXED (prior round) | Hero pill/strip stale at beat 0 after a prior strip click. Re-proven still fixed live in check 7. | probe5 `D-2-beat0-after-delighted` PASS |
| D-1 | Low — FIXED (prior round) | Anchor headings under the sticky nav. Re-proven still fixed live in check 7. | probe5 `D-1-anchors` PASS |
| O-1 | Observation — FIXED (prior round, first-load variant fixed this round) | Blank dark box while GIFs hang / on first load. Re-proven live in check 5 (hang + pixel evidence + error swap, both media). | `fix5-hero-hung.png`, `fix5b-showcase-hung.png` |

## Observations (not defects)
1. **Demo GIF animation is subtle** — 0.7% of pixels change in 1.5 s (vs 3.16% for the mascot). It is a screen-recording-style animation; the file itself is 600 frames and demonstrably plays. No action needed.
2. **`voicesRef` is write-only** — primed at mount but never read; `waitForVoices` re-reads `synth.getVoices()` directly. Harmless; a cleanup note for the builder, not a defect.
3. **Lint warnings (5, 0 errors)** — four pre-existing `no-img-element` warnings and one unused var in the deploy script; none introduced by this fix round.

## What I could NOT verify
1. **Real audible voice** — headless Chrome has 0 voices; no audio was heard anywhere. The fake-voice test proves the speak path (wait, en-US pick, onstart, cancel survival, honest note), but voice quality, timing vs. the waveform, and mute/pause with real TTS need a live browser / phone check. This is the one condition on the SHIP. The fake-voice test also replaces `SpeechSynthesisUtterance` with a fake class (the real setter rejects plain-object voices); in a real browser `getVoices()` returns genuine instances the setter accepts, and the app's try/catch covers a rejection — that specific setter path is unexercised here.
2. **Real-phone check** — not possible from this environment; the user's phone test remains the final proof (per standing rules), especially 390px in real Safari and real-voice audibility.
3. **Fresh-clone build/lint** — not attempted in this round, per instructions (parent-agent decision from the prior round's execution-risk notice). The workspace build/lint passed and the live deployment serves the built artifact; that is the check in scope here.

## Environment notes (for the record)
- QA scratch under `/home/hatch/pip-qa-fixround/` (fresh drivers, screenshots, JSON reports, logs, build/lint logs). Prior rounds' scratch lives in `/home/hatch/pip-qa-phase1/`.
- Headless Chrome: Playwright-bundled Chromium 159 (`~/.cache/ms-playwright/chromium-1255`), driven over CDP with hand-written Node drivers using only the Node 24 built-in WebSocket + `zlib` (no builder probes, no prior-round probe code reused; PNG pixel-diffing via a hand-written decoder).
- Two probe bugs found and fixed mid-round (documented so the numbers stay honest): (1) CDP mouse clicks missed after `window.scrollTo` because the page has `scroll-behavior: smooth` — the button moved after its position was measured; fixed with `behavior: 'instant'` scrolling. (2) `Page.captureScreenshot` with an explicit `clip` after scrolling captures the wrong region in this headless Chrome (clipped showcase shots came back as uniform body background `#0a0f1e`); full-viewport screenshots are correct, and the demo-GIF animation verdict rests on those.
- Chrome routes through the egress proxy (relay on 127.0.0.1:18081, restarted this round) with `--ignore-certificate-errors`; the proxy flapped once during the round (one slow 1.8 MB demo-GIF download) and recovered. The two `O-1-hang+swap` / `gif-animation` FAIL lines in the raw probe JSONs are superseded by the focused re-runs above, for the stated reasons (lazy GIF not yet requested / clip artifact + slow download).

## Evidence files (QA scratch, not deliverables)
- `/home/hatch/pip-qa-fixround/probe5-report.json` — full probe-5 output (O-1 hang, voice headless + fake, Decline, paths A/B/C, mute/pause, D-1/D-2, hero strip)
- `/home/hatch/pip-qa-fixround/probe6-report.json` — full probe-6 output (GIF animation attempt, console sweep, free copy, 390px, reduced motion)
- `/home/hatch/pip-qa-fixround/probe5.mjs`, `probe6.mjs`, `dbg-o1b.mjs`, `dbg-gif3.mjs` (+ `dbg.mjs`, `dbg-o1.mjs`, `dbg-gif.mjs`, `dbg-gif2.mjs` diagnostics) — probe tooling (mine)
- `/home/hatch/pip-qa-fixround/fix5-hero-hung.png` — hero poster visible while both GIFs hung
- `/home/hatch/pip-qa-fixround/fix5b-showcase-hung.png` — showcase poster visible while both GIFs hung
- `/home/hatch/pip-qa-fixround/fix5-decline.png` — Decline message-taken panel + PIP-1001 ticket
- `/home/hatch/pip-qa-fixround/fix6-mascot-t1.png`, `fix6-mascot-t2.png` — mascot GIF animation frames
- `/home/hatch/pip-qa-fixround/fix6d-full-showcase.png`, `fix6d-full-showcase2.png` — demo GIF animation frames (full viewport)
- `/home/hatch/pip-qa-fixround/fix6-mobile390.png`, `fix6-reduced-motion.png` — 390px and reduced-motion screenshots
- `/home/hatch/pip-qa-fixround/build.log`, `lint.log` — workspace build (exit 0) and lint (exit 0, 5 warnings) logs
- `/home/hatch/pip-qa-fixround/preview.html`, `alias.html`, `chunk-3979cxy3jw4k0.js` — served-HTML / chunk identity evidence
- `/home/hatch/pip-qa-fixround/probe5-run.log`, `probe6-run.log`, `relay5.log` — probe console logs

## Recommendation
**CONDITIONAL SHIP for the Phase 1 fix round as a preview for the user's phone test** — give the user the **new Preview URL** (`https://pip-ai-reception-desk-2imcyc2d9-rtumma756.vercel.app`, not the alias and not the superseded previews). All three fixes are verified live, the regression suite is clean, and the workspace build/lint pass clears the prior rounds' condition. The single remaining condition is the live-browser/phone check that PIP is actually heard (Defect 1 fully closes only then). Still owed after ship: live-browser UAT and the user's phone test (390px in real Safari + real-voice audibility).
