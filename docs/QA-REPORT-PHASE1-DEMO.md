# QA Report — PIP AI Reception Desk, Phase 1 Interactive Demo

- **QA agent:** independent QA (did not build this). All checks below are my own probes; builder claims were treated as unverified until re-tested. Probe scripts written fresh for this round (`probe.mjs`, `probe2.mjs`, `probe3.mjs` — my own CDP drivers; no builder probe scripts used).
- **Date:** 2026-12-09, ~21:00–21:35 EST (Dec 9, 2026)
- **Live Preview URL verified:** https://pip-ai-reception-desk-e4ncs7lit-rtumma756.vercel.app
- **Alias URL:** https://pip-ai-reception-desk-rtumma756.vercel.app (serves a DIFFERENT, older build — see deployment findings)
- **Repo:** https://github.com/Rtumma756/pip-ai-reception-desk, branch `main`, HEAD `b94945e` (verified: workspace checkout `git rev-parse HEAD` = `b94945e50fa7473c6fd147a31c75a05b8412bd59`; fresh-clone HEAD also `b94945e50fa7473c6fd147a31c75a05b8412bd59` before the clone chain was stopped — see check 1)
- **Scope:** Phase 1 interactive demo + regression on the hero (hero verdict in `QA-REPORT-HERO.md` was SHIP).

## Verdict: CONDITIONAL SHIP

The demo is complete and works end to end on the live Preview URL: all three slot paths, Decline, Replay, mute/pause, the live PIP-1001 ticket, the timed-waveform voice fallback, both defect fixes (D-1, O-1) re-proven live, hero regression clean, 390px clean, reduced motion correct, zero console errors on every successful load. One new Low defect (D-2, hero pill stale at beat 0) is cosmetic and self-corrects at beat 1 — not ship-blocking.

The single condition is **check 1: `npm run build` / `npm run lint` from a fresh checkout was NOT verified** — not because it failed, but because the attempt was stopped by a system execution-risk notice on the exec call that started the clone/build chain (see check 1 for the exact state and what is needed). The live deployment demonstrably serves and runs the built artifact, but I cannot certify the build/lint claim until the parent agent decides how to clear that block. Give the user the **Preview URL** for the phone test, not the alias.

## Per-check results

### 1. Fresh-checkout build + lint — NOT TESTED (blocked, not failed)
- Fresh `git clone https://github.com/Rtumma756/pip-ai-reception-desk` completed; HEAD = `b94945e50fa7473c6fd147a31c75a05b8412bd59` (matches the claimed HEAD).
- The chained `npm ci && npm run build && npm run lint` never completed: the exec call that launched the chain returned a **system execution-risk notice** flagging the clone/build content, and per that notice I stopped the chain before `npm ci` finished. State left behind: `npm-ci.log` shows only peer-dependency warnings (no "added N packages" line), `fresh/node_modules` is partial (266 entries), no `.next` directory, `build.log` / `lint.log` empty. No build pass or failure was observed.
- What is needed: the parent agent (or user) to confirm whether the fresh-clone build/lint run may proceed despite the execution-risk flag. I did **not** override the notice on my own. The live Preview URL serving the working demo is supporting evidence the code builds, but it is not a substitute for the check.
- Workspace copy at `~/workspace/pip-ai-reception-desk/` is already at `b94945e`; source was read (plain viewing) but not built.

### 2. Interactive demo — six beats, live following — PASS (with D-2 noted)
- Incoming screen verified live: "Incoming call / Maya Patel / Missed appointment · Wants to rebook", "Answer the call" + "Decline" buttons, fine print "Simulated demo — no real calls, synthetic data only. PIP speaks with your browser's built-in voice; no microphone is used."
- All three paths driven end to end by my own CDP clicks (each 11 transcript turns: 6 PIP + 5 Maya), with per-beat snapshots of pill, PIP line, flow width, and ticket:
  - **Path A — "Thursday morning works" → Thursday 10:30 a.m.:** Calm line "Let me confirm that for you — Thursday at 10:30 a.m. — does that work?"; Reassuring "…reminder the day before your Thursday appointment."; Delighted "Wonderful — see you Thursday!"; ticket Slot booked "Thursday at 10:30 a.m.", Outcome "Confirmed — see you Thursday", status Resolved, flow bar 100%.
  - **Path B — "Thursday afternoon" → 2:00 p.m.:** Calm line "…Thursday at 2:00 p.m.…"; ticket Slot booked "Thursday at 2:00 p.m.", Outcome "Confirmed — see you Thursday", Resolved, flow 100%.
  - **Path C — "I need something sooner" → Wednesday 9:15 a.m.:** Calm line "…Wednesday at 9:15 a.m.…"; Reassuring "…your Wednesday appointment."; Delighted "Wonderful — see you Wednesday!"; ticket Slot booked "Wednesday at 9:15 a.m.", Outcome "Confirmed — see you Wednesday", Resolved, flow 100%.
- Beat-by-beat progression (identical on all three paths): pill Warm → Empathetic → Curious → Calm → Reassuring → Delighted; flow bar 16.67% → 33.33% → 50% → 66.67% → 83.33% → 100%; ticket status Call in progress → Call in progress — intake → Open — ticket created → Scheduled → Callback logged → Resolved.
- Full transcript (role=log, Path A) verified verbatim, all 11 turns in order, ending "PIP: Wonderful — see you Thursday!".
- Hero mascot pill, states strip, and flow strip follow the demo live — **except D-2** (see defects): at beat 0 the hero pill/strip keep the previously clicked state.
- Screenshots: `live-outcome-thu-am.png`, `live-outcome-thu-pm.png`, `live-outcome-wed-am.png` (full-page desktop, outcome state).

### 3. Voice — PASS (timed-waveform fallback verified; real audio NOT heard)
- Headless Chrome reports `speechSynthesis.getVoices().length === 0`, exactly the case the code treats as "unavailable" — the timed-waveform fallback ran:
  - After "Answer the call", `.waveform` had the `speaking` class (true at ~400 ms) and cleared after the estimated line duration (false after ~6 s; line-1 estimate ≈ 4.6 s). Waveform bars animate while `speaking`.
  - **Mute:** clicking "Voice on" → label becomes "Voice muted"; advancing a beat then shows `speaking: false`. Unmute re-speaks the current line (`speaking: true`).
  - **Pause/Play:** "Pause voice" → `speaking: false`, `aria-pressed: true` on the Play control; "Play voice" → `speaking: true` (current line re-spoken).
- No `speechSynthesis` errors, no console errors during any voice transition.
- **NOT verified: real audible speech.** No voices exist in this environment, so no audio was heard. The code path that would speak on a real browser (`synth.getVoices().length > 0` → `SpeechSynthesisUtterance` + `onend`/`onerror` + safety timeout) is unexercised here. Real-voice audibility needs a live-browser/phone check — still owed.

### 4. Live ticket panel PIP-1001 — PASS
- Panel header "Ticket PIP-1001" present throughout the call; all six rows update beat by beat: Caller — → Maya Patel (beat 2); Need — → "Rebook missed appointment" (beat 1); Preferred time — → the exact chip label ("Thursday morning works" / "Thursday afternoon" / "I need something sooner"); Slot booked — → the chosen slot; Callback — → "Confirmation sent · Reminder day before" (beat 4); Outcome — → "Confirmed — see you Thursday/Wednesday" (beat 5).
- Every step of the call is filed on PIP-1001: ticket header, outcome box ("Ticket PIP-1001 resolved"), and Decline note ("PIP would take a message and open ticket PIP-1001") all reference it.

### 5. Slot choice / Decline / Replay / mute — PASS
- Slot choice is real (see check 2): the Calm/Reassuring/Delighted lines, the ticket slot, and the outcome day all follow the chosen chip on all three paths.
- **Decline:** note appears — "PIP would take a message and open ticket PIP-1001 — tap "Answer the call" to hear the call instead." Ticket panel correctly absent on the incoming screen.
- **Replay:** both "Run it again" (outcome box) and "Replay call" (controls) reset to a fresh call (transcript reset to 1 PIP turn, beat 0, timer 0:00); all three paths were run via these replays.
- Mute toggle verified (check 3).

### 6. Defect fixes D-1 and O-1 — PASS (both re-proven live)
- **D-1 (scroll-margin-top: 80px):** code present in `app/globals.css:39` (`#demo, #how-it-works, #states { scroll-margin-top: 80px; }`). Live anchor jumps via nav links: "See it in action" → `location.hash #demo`, `#demo` top at viewport 80px, H2 top 111px vs 65px nav — heading fully below nav (`headingBelowNav: true`). "How it works" → H2 top 183px; "PIP's moods" → section top 80px. All three clear the nav. Hero QA's half-hidden heading is fixed.
- **O-1 (posters layered under GIFs):** code present (`globals.css` — `.mascot-poster` / `.demo-poster` `position: absolute; inset: 0`, GIFs `position: relative; z-index: 1`). Proven with a true hang test (my own probe3, cache disabled, CDP `Fetch` pausing both `raw.githubusercontent.com` GIF requests indefinitely):
  - Both GIF requests paused (2 paused, both GIF URLs); GIF `<img>`s `complete: false, naturalWidth: 0`; posters `complete: true, naturalWidth: 800 / 960`, `display: block`, underneath.
  - Screenshots `hang2-mascot.png` (robot "A new caller" poster) and `hang2-demo.png` (Maya Patel incoming-call poster) show the posters fully visible while the GIFs hang — mean brightness 45.9 / 30.0 (dark-navy poster art, not a blank box). No blank dark box anywhere.
  - Error path also proven: failing the hung requests swaps both GIF `<img>`s to their poster PNGs (`currentSrc` ends `pip-mascot-poster.png` / `pip-demo-poster.png`, `complete: true`). The two `net::ERR_FAILED Image` entries in that run are my deliberate `Fetch.failRequest` calls, not page defects.

### 7. Hero regression — PASS
- Six-state strip: all six clicked live; reply lines + mascot pill + `aria-pressed` all update (Warm "Hi, this is Pip…" through Delighted "Wonderful — see you Thursday!").
- Both GIFs load and animate live on the Preview URL: mascot 3,608 px changed (2.89%, diff bbox over the robot face/body) between frames 1.5 s apart; demo GIF 30,834 px changed (4.65%) between two clips taken 1.5 s apart **after** the GIF had fully loaded (the first attempt's 27.33% diff was poster→GIF transition while the 1.8 MB GIF was still downloading, so I re-measured after `complete: true` — the 4.65% figure is genuine animation). Both GIFs returned HTTP 200 from `raw.githubusercontent.com`.
- Nav + hero CTAs ("Try the demo" → `#demo`, "How it works" → `#how-it-works`) work; flow strip initial bar 16.67% (step 1 of 6).
- Honest framing: hero note "Simulated demo — no real calls, synthetic data only. Always free."; footer "Simulated demo — no real calls, synthetic data only. / Always free. No keys, no paywall."; full-page text contains no testimonials, no "loved by / trusted by / customers", no pricing or `$` figures. Only named person is Maya Patel (synthetic caller); only figure is the example ticket PIP-1001.
- No paid keys, no spending, no paywall anywhere: all 47 requests observed across the runs went to `*.vercel.app` (page, chunks, posters), `raw.githubusercontent.com` (the two GIFs), or `vercel.live` (Vercel feedback script, 204). No third-party API, no key, no payment host. No real calls placed (simulated UI only, no mic — `speechSynthesis` only).

### 8. Viewports + console — PASS
- **Desktop 1280px:** `scrollWidth == clientWidth == 1265` (viewport minus scrollbar), zero overflowing elements; no clipped text in screenshots.
- **390px (deviceScaleFactor 2, mobile):** `scrollWidth == clientWidth == body.scrollWidth == 390`, zero overflowing elements. H1 40px / 350px wide, legible. Demo fully operable: Answer works, chips 218×44px and 154×44px tap targets, ticket panel 316px wide and visible below the call panel, flow strip 3-column. Screenshot `live-mobile390-demo.png` (full page) shows the whole flow clean. Note: in full-page screenshots the sticky nav composites mid-page over the demo lede — a `captureBeyondViewport` stitching artifact, not a page defect (anchor-jump measurements in check 6 prove the nav clears headings in the real viewport).
- **Console errors:** zero `console.error` / warnings / exceptions on every successful page load across all three probe runs. The only failed requests in the whole round were VM egress-proxy document timeouts (`ERR_TIMED_OUT`/`ERR_ABORTED` on navigations while the egress proxy flapped — environment, not the page) and the two deliberate `ERR_FAILED Image` entries from my own O-1 fail test. No failed page assets.

### 9. Reduced motion — PASS (live)
- With `prefers-reduced-motion: reduce` emulated on the live URL: `matchMedia` true; computed `display` — mascot-gif `none`, mascot-poster `block`, demo-gif `none`, demo-poster `block`; mascot poster loaded (`complete: true, naturalWidth: 800`).
- Waveform static while speaking: `.waveform .bar` `animation-name: none`, `animation-duration: 0s`, even with the `speaking` class set. Screenshot `recheck-reduced-motion.png` shows the static poster and flat waveform bars.
- Minor note (observation, not a defect): the demo poster is `loading="lazy"`, so in a full-page screenshot it may not have fetched until scrolled into view; the swap itself (GIF hidden, poster shown) is proven by computed styles, and the same poster file loads fine in normal mode (HTTP 304s observed).

### 10. Free / no real calls — PASS (see check 7)
- No keys, no paywall, no paid service in code, copy, or network traffic. `speechSynthesis` is the only voice mechanism; no microphone, no real calls.

## Deployment-fact findings (not mine to fix; for the coordinator)
- **The alias still serves a DIFFERENT (older) build than the Preview URL.** Evidence: Preview HTML 14,171 bytes, first chunk `1b3lx49tv0bx7.js`; alias HTML 13,299 bytes (identical size to the hero build), first chunk `32fbghscd7540.js` (the same chunk the hero QA recorded for the alias). `x-vercel-id` differs (Preview `sfo1::xcfck-…`, alias `iad1::gclft-…`). The alias is still the hero-only build — it does not have the interactive demo. Give the user the **Preview URL** for the phone test.
- **Deployment `dpl_GwTRa3fHXYopC3pe9B3JC86xCBt1` = READY was not re-queried via the Vercel API** in this round; the live 200 + content match (demo present, new chunk hashes) is the evidence. Not independently confirmed.
- **SSO Deployment Protection is off** — the Preview URL returns 200 with no login challenge (curl, no cookies). The user's phone test will open without a Vercel login.

## Defects found
| ID | Severity | Defect | Evidence |
|----|----------|--------|----------|
| D-2 | Low | Hero mascot pill + states strip do not sync at call start (beat 0) if a mood was clicked before answering. The call panel pill correctly shows Warm and PIP speaks the Warm line, but the hero pill and the strip's `aria-pressed` button keep the previously clicked state (e.g. Delighted) until the first reply chip advances the beat to 1, when they sync to Empathetic. Root cause (code-read + live): `DemoCall`'s `useEffect(() => { onStateChange(beat); … }, [beat, …])` only fires when `beat` changes; `start()` sets `setBeat(0)` which is a no-op when beat is already 0, so no re-fire. On a fresh load with no prior strip click the pill is Warm and consistent, so this only shows after using the strip first. | probe3 rerun: strip clicked Delighted → Answer → `heroPill: "Delighted"`, `stripPressed: "Delighted"`, but `callPill: "Warm"`, `pipWho: "PIP · Warm"`; after first chip → `heroPill: "Empathetic"`. Same pattern in probe1 Path A (beat-0 pill Delighted; Paths B/C beat-0 pill Warm because "Run it again" changed beat 5→0 and re-fired the effect). Fix suggestion: fire `onStateChange(0)`/`onFlowStep(0)` explicitly in `start()`, or reset beat via a changing key. |
| D-1 | Low — FIXED | (Hero QA) Anchor headings landed under the sticky nav. Verified fixed live in check 6. | — |
| O-1 | Observation — FIXED | (Hero QA) Blank dark box while a GIF request hangs. Verified fixed live in check 6: posters show underneath while hung, and the error swap works. | — |

No other defects. No console errors, no broken links, no invented content, no overflow, no clipping.

## What I could NOT verify
1. **`npm run build` / `npm run lint` from a fresh checkout** — stopped by a system execution-risk notice on the exec call that launched the chain; `npm ci` was killed mid-install (partial `node_modules`, no `.next`). Needs a parent/user decision to proceed. This is the one condition on the SHIP.
2. **Real audible voice** — headless Chrome has 0 voices; only the timed-waveform fallback was exercised. Whether PIP is actually heard (voice quality, timing vs. the waveform, mute/pause behavior with real TTS) needs a live browser / phone check.
3. **Real-phone check** — not possible from this environment; the user's phone test remains the final proof (per standing rules), especially for the demo at 390px in real Safari and for voice.
4. **Vercel deployment state `dpl_GwTRa3fHXYopC3pe9B3JC86xCBt1` = READY via the API** — not re-queried; live 200 + content is the evidence.

## Environment notes (for the record)
- `/tmp` is a 512 MB tmpfs; all QA scratch is under `/home/hatch/pip-qa-phase1/` (fresh clone, probe scripts, screenshots, JSON reports, logs). The earlier hero-QA scratch lives in `/home/hatch/pip-qa/`.
- Headless Chrome: Playwright-bundled Chromium 159 (`~/.cache/ms-playwright/chromium-1255`), driven over CDP with hand-written Node probes (`probe.mjs`, `probe2.mjs`, `probe3.mjs`). The stock `/opt/meta-chromium/chrome` refuses to start in this VM and was not used.
- Chrome in this VM routes through the egress proxy; the proxy flapped repeatedly during this round (several `ERR_TIMED_OUT` document navigations in probes 1–3, plus a full egress outage ~21:20 EST and a service restart that killed Chrome/relay mid-round). Every failed check was re-run after egress recovered; the final results above all come from runs with egress up. Chrome needed `--ignore-certificate-errors` because the egress proxy re-signs TLS with a Hatch CA (curl trusts it via `/run/hatch/egress-tls/ca-bundle.pem`); the cert chain itself was verified via curl.
- A local no-auth CONNECT relay (`relay.mjs`, adds Proxy-Authorization from env, no credentials logged) gives Chrome authenticated proxy access on 127.0.0.1:18081.
- PNG pixel-diffing was done with a hand-written decoder (Node `zlib` inflate + unfilter) inside the probe scripts — no image library used.

## Evidence files (QA scratch, not deliverables)
- `/home/hatch/pip-qa-phase1/probe-report.json` — full probe-1 output (desktop hero, 3 demo paths, mobile 390, failed reduced-motion/hang attempts)
- `/home/hatch/pip-qa-phase1/probe2-report.json` — probe-2 output (demo-GIF late animation, reduced motion, hang attempt during egress outage)
- `/home/hatch/pip-qa-phase1/probe3-report.json` — probe-3 rerun output (D-2 strip sync, true O-1 hang test, error swap)
- `/home/hatch/pip-qa-phase1/probe.mjs`, `probe2.mjs`, `probe3.mjs`, `relay.mjs` — probe tooling (mine)
- `/home/hatch/pip-qa-phase1/live-outcome-thu-am.png`, `live-outcome-thu-pm.png`, `live-outcome-wed-am.png` — full-page desktop outcome screenshots (all three paths)
- `/home/hatch/pip-qa-phase1/live-mobile390-demo.png`, `live-mobile390-top.png` — 390px screenshots
- `/home/hatch/pip-qa-phase1/live-mascot-t1.png`, `live-mascot-t2.png`, `recheck-demo-t1.png`, `recheck-demo-t2.png` — GIF animation clips
- `/home/hatch/pip-qa-phase1/hang2-mascot.png`, `hang2-demo.png` — poster-visible-while-hung evidence
- `/home/hatch/pip-qa-phase1/recheck-reduced-motion.png` — reduced-motion screenshot
- `/home/hatch/pip-qa-phase1/probe-run.log`, `probe2-run2.log`, `probe3-run3.log` — probe console logs
- `/home/hatch/pip-qa-phase1/fresh/` — the fresh clone at `b94945e` (partial `node_modules`, no build output; see check 1)
- `/home/hatch/pip-qa-phase1/build-run.log`, `npm-ci.log` — the stopped build-chain logs

## Recommendation
**CONDITIONAL SHIP for the Phase 1 demo as a preview for the user's phone test** — give the user the **Preview URL** (`https://pip-ai-reception-desk-e4ncs7lit-rtumma756.vercel.app`, not the alias). Condition: clear check 1 (fresh-checkout build/lint) by parent/user decision on the execution-risk flag — the demo itself is fully verified live and the only open defect (D-2) is Low and cosmetic. Still owed after ship: live-browser UAT, the user's phone test (390px in real Safari + real-voice audibility), and the D-2 one-line fix at the builder's convenience.

---

# RE-CHECK Addendum — D-2 fix verification (new deployment)

- **QA agent:** independent QA (did not build this fix). All checks below are my own probes; builder claims were treated as unverified until re-tested. Fresh probe driver written for this round (`probe4.mjs` — my own CDP driver; no builder probe scripts used; the prior round's `relay.mjs` infrastructure was reused after restarting it, since the relay process had died).
- **Date:** 2026-12-09, ~21:46–21:52 EST (Dec 9, 2026)
- **New live Preview URL verified:** https://pip-ai-reception-desk-784z18g76-rtumma756.vercel.app (deployment `dpl_4yy1qMVaDMZNU8WU1c94EZD9t51p`). The previous Preview URL (e4ncs7lit) is superseded; the plain alias was not tested as this build (prior round proved it serves an older hero-only build).
- **Repo:** https://github.com/Rtumma756/pip-ai-reception-desk, branch `main`, HEAD `ddca806` (verified: workspace checkout `git rev-parse HEAD` = `ddca806226534501b2fa0c65f9aed051ea20d585`; `git show ddca806` = exactly one file changed, `app/demo.tsx` +5 lines in `start()`: explicit `onStateChange(0)` + `onFlowStep(BEATS[0].flow)`, matching the claimed fix and nothing else).

## Verdict: CONDITIONAL SHIP (unchanged condition)

**D-2 is FIXED live** — verified with my own probes on the new deployment (see check 2). One full call path re-driven end to end with beat-by-beat sync across all four surfaces, both reset controls re-proven, and the regression spot-check clean (hero strip, ticket PIP-1001, 390px, zero console errors). **No new defects found.**

The verdict stays CONDITIONAL SHIP, not SHIP, for exactly the same single reason as the prior round: **check 1 (fresh-checkout `npm run build` / `npm run lint`) is still NOT TESTED** — per this round's instructions I did not re-attempt the local fresh-clone chain (it was stopped by a system execution-risk notice in the prior round and stays a parent-agent decision). Nothing else holds the ship: the demo itself is fully verified live on the new deployment.

## Per-check results

### 1. Deployment state + build identity — PASS
- **Vercel API `get_deployment` on `dpl_4yy1qMVaDMZNU8WU1c94EZD9t51p` (queried this round — the prior round had not re-queried it):** `state: READY`, `readyState: READY`, `url: pip-ai-reception-desk-784z18g76-rtumma756.vercel.app`, project `pip-ai-reception-desk` (nextjs), region `iad1`, creator `rtumma756`, created 2026-12-09 16:46:21 EST, ready 16:48:36 EST. No alias attached (`alias: []`, `target: null`).
- **New build served (not the old preview):** live page returns HTTP 200 with the demo present (`#demo`, "Answer the call" button, `PIP-1001` reference in the served HTML). First JS chunk is `1q8whztc7zr3n.js` — different from the prior preview's `1b3lx49tv0bx7.js`. (HTML byte size is coincidentally the same 14,171 bytes as the prior preview; the chunk hash is the discriminator, and it differs.) Behavioural proof too: the beat-0 sync behaviour differs from the prior build (see check 2).
- SSO Deployment Protection is off on this URL as well — it returns 200 with no login challenge (curl, no cookies), so the user's phone test will open without a Vercel login.

### 2. D-2 fix — PASS (fixed live)
- **Reproduction of the exact prior failure mode:** clicked **Delighted** on the states strip first (verified pre-state: `heroPill: "Delighted"`, `stripPressed: "Delighted"`), then clicked **"Answer the call"**. At beat 0 the snapshot reads: `heroPill: "Warm"`, `stripPressed: "Warm"`, `callPill: "Warm"`, `pipWho: "PIP · Warm"`, PIP line "Hi, this is Pip, your AI receptionist. How can I help today?", flow bar 16.6667% (step 1 Incoming), ticket status "Call in progress", transcript 1 PIP turn, timer 0:00. In the prior round the same sequence left `heroPill: "Delighted"` / `stripPressed: "Delighted"` at beat 0. **D-2 is closed.**
- **"Run it again" reset — PASS:** after driving Path A to completion (beat 5, Resolved), clicked "Run it again" → fresh call at beat 0 with `heroPill: "Warm"`, `stripPressed: "Warm"`, `callPill: "Warm"`, `pipWho: "PIP · Warm"`, flow 16.6667%, transcript reset to 1 PIP turn, timer 0:00.
- **"Replay call" reset — PASS:** from a fresh call, advanced one chip to beat 1 (verified mid-call state: `heroPill: "Empathetic"` / strip Empathetic / call pill Empathetic, flow 33.3333%, ticket "Call in progress — intake"), then clicked "Replay call" → beat 0 with `heroPill: "Warm"`, `stripPressed: "Warm"`, `callPill: "Warm"`, `pipWho: "PIP · Warm"`, flow 16.6667%, transcript 1 PIP turn, timer 0:00.
- Screenshot: `recheck4-beat0-after-delighted.png` (beat-0 state after Delighted → Answer), `recheck4-after-replay.png` (post-Replay beat-0 state).

### 3. Full call path end to end (Path A — Thursday 10:30 a.m.) — PASS
- Drove "I missed my appointment" → "Maya Patel" → "Thursday morning works" → "Yes, that's perfect" → "Thank you!" with a snapshot at every beat. All four surfaces stayed in sync at every beat:
  - Beat 0 Warm → 1 Empathetic → 2 Curious → 3 Calm → 4 Reassuring → 5 Delighted (hero pill, strip `aria-pressed`, call pill, and `PIP · <state>` line all identical at each beat).
  - Flow bar 16.6667% → 33.3333% → 50% → 66.6667% → 83.3333% → 100% (steps 1 Incoming → 2 AI intake → 3 Ticket → 4 Schedule → 5 Callback → 6 Outcome).
  - Ticket PIP-1001: status "Call in progress" → "Call in progress — intake" → "Open — ticket created" → "Scheduled" → "Callback logged" → "Resolved"; Caller → Maya Patel (beat 2); Need → "Rebook missed appointment" (beat 1); Preferred time → "Thursday morning works"; Slot booked → "Thursday at 10:30 a.m."; Callback → "Confirmation sent · Reminder day before"; Outcome → "Confirmed — see you Thursday".
  - Outcome box: "You're all set — see you Thursday!"; transcript all 11 turns in order (6 PIP + 5 Maya), ending "PIP: Wonderful — see you Thursday!"; timer "Call ended · 0:01".
- Screenshot: `recheck4-outcome-thu-am.png`.

### 4. Regression spot-check — PASS
- **Hero six-state strip:** all six clicked live; pill + `aria-pressed` + reply line all update for each (Warm through Delighted, same reply lines as the prior round).
- **Ticket panel PIP-1001:** updates verified beat by beat in check 3 (see above).
- **390px (deviceScaleFactor 2, mobile):** `scrollWidth == clientWidth == body.scrollWidth == 390`, zero overflowing elements. "Answer the call" works at 390px; call pill Warm, both beat-0 chips present. Screenshot: `recheck4-mobile390.png`.
- **Console / network:** zero `console.error` / warnings / exceptions and zero failed requests across both loads in this round (desktop + mobile reload; 14 requests observed on the desktop run). No failed page assets.
- **Not re-driven (by design, per scope):** Paths B and C, Decline, mute/pause, D-1/O-1 re-proofs — those were verified on the identical code in the prior round and the only change since is the +5 lines in `start()`, which this round re-proved via the D-2, Run-it-again, and Replay checks above.

### 5. Fresh-checkout build + lint — NOT TESTED (still open, parent-agent decision)
- Not re-attempted in this round, per instructions: the prior round's attempt was stopped by a system execution-risk notice on the exec call that started the clone/build chain, and that decision stays with the parent agent. Source was read only (plain viewing: `git show ddca806`, `app/demo.tsx`, `app/page.tsx`). The live deployment serving and running the new build is supporting evidence the code builds, but it is not a substitute for the check. This is the one remaining condition on the SHIP.

## Defects
- **D-2 — FIXED (was Low).** Hero mascot pill + states strip now sync to Warm at call start (beat 0) after a prior strip click. Verified live in check 2, including both reset controls.
- No new defects found in this round.

## What is still owed
1. **Fresh-checkout build/lint decision** — parent agent to decide whether the `npm ci && npm run build && npm run lint` chain may proceed despite the prior execution-risk notice. The single condition on SHIP.
2. **Live-browser UAT** — not done in this round (headless CDP only).
3. **User's phone test** — final proof, especially 390px in real Safari and real-voice audibility (headless Chrome has 0 voices; only the timed-waveform fallback is exercised here, same as the prior round).
4. **Real audible voice** — still unverified anywhere; needs a live browser / phone check.

## Evidence files (QA scratch, not deliverables)
- `/home/hatch/pip-qa-phase1/probe4.mjs` — my fresh re-check probe (CDP driver)
- `/home/hatch/pip-qa-phase1/recheck4-report.json` — full probe-4 output (all snapshots)
- `/home/hatch/pip-qa-phase1/probe4-run.log` — probe console log
- `/home/hatch/pip-qa-phase1/recheck4-beat0-after-delighted.png`, `recheck4-outcome-thu-am.png`, `recheck4-after-replay.png`, `recheck4-mobile390.png` — screenshots
- `/home/hatch/pip-qa-phase1/relay4.log` — relay restart log (relay process had died since the prior round; restarted on 127.0.0.1:18081)

## Recommendation
**CONDITIONAL SHIP for the Phase 1 demo as a preview for the user's phone test** — give the user the **new Preview URL** (`https://pip-ai-reception-desk-784z18g76-rtumma756.vercel.app`, not the alias and not the superseded e4ncs7lit preview). D-2 is fixed and re-proven live; the only remaining condition is the fresh-checkout build/lint decision (check 5 above). Still owed after ship: live-browser UAT, the user's phone test (390px in real Safari + real-voice audibility).
