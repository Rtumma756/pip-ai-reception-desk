# QA Report — PIP AI Reception Desk, Phase 3 (real voice input + callback scheduling)

- **QA agent:** independent QA (did not build this phase). All checks below are my own fresh probes on the live Preview; builder claims were treated as unverified until re-tested. Fresh probe drivers written for this round (`qa-cdp.mjs`, `q3-matcher.mjs`, `q3-voice.mjs`, `q3-sched.mjs`, `q3-regress.mjs` in `/home/hatch/pip-qa-phase3/` — raw CDP over the DevTools WebSocket, Node 24 built-in WebSocket only; no builder probe scripts used). The prior rounds' local egress relay (port 18080) was reused as transport only.
- **Date:** 2026-12-10, ~14:00–15:00 EST (Dec 10, 2026, 19:00–20:00 UTC)
- **Live Preview URL verified:** https://pip-ai-reception-desk-o31vrhqwp-rtumma756.vercel.app (deployment `dpl_HmK17EJJDQFvkJ2gQzfHxjJtHG6V`)
- **Repo:** https://github.com/Rtumma756/pip-ai-reception-desk, branch `main`. Workspace HEAD at QA time: see commit in `docs/PHASE3.md` (Phase 3 + fix rounds).
- **Prior QA reports (regression context only, not evidence):** `docs/QA-REPORT-PHASE2.md`, `docs/PHASE2.md`, `docs/PHASE3.md` (builder verification: 43/43 local).

## Verdict: CONDITIONAL SHIP

Everything measurable passes: the fuzzy matcher maps spoken words to the right reply chip across all beats and all three scenarios (33/33, including the ambiguous cases that must NOT match); stubbed recognition drives a full call end to end, shows live interim text, refuses to guess on no-match, and maps errors to plain language (20/20); callback scheduling works from all three entry points (outcome, declined view, inbox detail), persists across reload, re-schedules, and never offers scheduling for a cancelled ticket (23/23); the full Phase 1–2 regression suite passes with zero console errors and zero failed requests, including 390 px with no overflow and the unsupported-browser path (15/15). **Five defects were found during this round and all five were fixed and re-verified before this verdict** (see §10). No defects remain open.

The verdict stays CONDITIONAL SHIP, not SHIP, for exactly one reason, carried over from the prior rounds: **real speech recognition cannot be decided headlessly.** No audio was heard anywhere in this round — headless Chrome has no speakers and no real microphone. Recognition was verified with a stub (a fake `SpeechRecognition` + fake `getUserMedia` injected before load) and by the pure matcher. Whether real speech is recognised on a real phone — iOS push-to-talk, the 15 s watchdog, the mic-prime grant, interim text, and the plain-language errors — is decided only by the user's phone test in real Safari, batched at the end of all phases per the standing rules. Give the user the **new Preview URL** for that test, not the production alias (which still serves Phase 2 — verified untouched, see §1).

## Per-check results

### 1. Deployment identity — PASS
- **Preview returns HTTP 200**, demo present (`Answer the call`, `Decline`, `PIP-1001`, `scenario-picker`, `Tickets` ×5).
- **Served code is the Phase 3 build:** app chunk `1yjdqrk0p5gh3.js` contains `__pipMatchSpeech`, `pip-voice-diag-v1`, `callbackAt`, `Tap to speak`.
- **Production alias untouched:** https://pip-ai-reception-desk-rtumma756.vercel.app returns 200, still serves the Phase 2 build — 0 occurrences of `Tap to speak`, 0 of `pip-voice-diag-v1`. Nothing was merged or deployed by this QA round.
- **Not directly verified:** the Vercel dashboard `READY` state field for `dpl_HmK17EJJDQFvkJ2gQzfHxjJtHG6V` — no `VERCEL_TOKEN` is present in this environment. The material fact — this exact deployment URL serves the Phase 3 code — is verified above.

### 2. Build + lint (workspace copy) — PASS
- `npm run build`: **exit 0** — compiled successfully (Next.js 16.5.1 Turbopack), TypeScript passed, static pages generated.
- `npm run lint`: **exit 0, 0 errors, 6 warnings** — four pre-existing `@next/next/no-img-element` warnings on `app/page.tsx`, one pre-existing unused-var warning in `scripts/deploy-vercel.mjs`, and one new `react-hooks/exhaustive-deps` warning for the `ctx` dep of the matcher-hook effect (cosmetic, same pattern as the existing `ctx` usage). None introduced by this phase except that warning.
- No fresh clone was attempted, per instructions.

### 3. Matcher matrix — PASS (q3a, 33/33)
Probed through the `window.__pipMatchSpeech` hook at each beat (Maya path):
- **Beat 0:** "I missed my appointment" → missed chip; "I need to rebook my appointment" → rebook chip (not the missed chip — the builder's first-round bug, fixed); gibberish → null; empty → null.
- **Beat 1:** "Maya Patel" → bare-name chip; "It's Maya Patel, M-A-Y-A" → "It's Maya Patel" chip; "John Smith" → null.
- **Beat 2 (slots):** "Thursday morning works for me" → Thu-am; "Thursday afternoon would be good" → Thu-pm; "I need something sooner" → Wed-am; "Wednesday at nine fifteen" → Wed-am; "ten thirty" → Thu-am; "two o'clock in the afternoon" → Thu-pm; **"Thursday" alone → null; "morning" alone → null; "afternoon" alone → null** (ambiguous, must never pick a slot); "cancel everything" at this beat → null (no cancel chip here).
- **Beat 3 (confirm):** "Yes, that's perfect" → perfect chip; "Yes, please book it" → book-it chip; "yeah sounds good" → yes chip; "no, not that one" → null (no no-chip exists).
- **Beat 4 (thanks):** "Thank you!" → thanks chip; "Great, thanks so much" → great-thanks chip; "what is the weather" → null.
- **Callback slots:** 4 slots (`Today · Thu, Dec 10 · 4:00 PM`, `Tomorrow · Fri, Dec 11 · 10:00 AM / 2:00 PM / 4:00 PM`), unique ids, dates match the real calendar (no hard-coded weekday), times only 10:00 AM / 2:00 PM / 4:00 PM. (Today's 10:00 AM and 2:00 PM are correctly dropped as past at the ~2 p.m. probe time.)
- Zero console errors / exceptions / failed requests.

### 4. Stubbed recognition end-to-end — PASS (q3b, 20/20)
Own fake `SpeechRecognition` + fake `getUserMedia` injected before load; scripted transcripts only. A stub result is never reported as heard audio.
- **Mic present after Answer**; no unsupported note when recognition exists; mic hint shown.
- **Interim text:** stub fires interim "Thursday morn" — "Heard: “Thursday morn”" appears live — then the final "Thursday morning works for me" advances the beat to the confirm line; transcript contains the spoken reply.
- **Diagnostics:** localStorage `pip-voice-diag-v1` holds `start-attempt`, `result-final`, `match` (≥ 3 events); "Voice diagnostics" panel visible in the call.
- **No-match:** stub speaks "purple monkey dishwasher" — beat stays on confirm, "Heard “purple monkey dishwasher” — that didn't match any reply. Try again, or tap a reply." is shown, `no-match` logged. On desktop (headless Chrome UA) the mic **keeps listening for the retry** (continuous, correct); tapping it stops cleanly and the label returns to "Tap to speak" — the button is never stuck.
- **Sam cancel by voice:** "cancel it please" at beat 2 advances to the cancel-confirm line; transcript shows "Please cancel it."
- **Error mapping:** stub fires `network` → "No connection — check Wi-Fi or mobile data, then try again." shown; `error`/`network` logged in diagnostics.
- Zero console errors / exceptions / failed requests.

### 5. Callback scheduling — PASS (q3c, 23/23)
- **Outcome (Maya full call):** scheduler present with ≥ 3 slots; picking the first shows "Callback scheduled — …", live ticket flips to **Scheduled** with the time shown, booked slot stays "Thursday at 10:30 a.m."; Scheduled filter `Scheduled (1)`.
- **Re-schedule:** picking a different slot from the same outcome panel shows the new time, still exactly one Scheduled ticket, `callbackAt` in localStorage updated.
- **Declined view:** scheduler present on the message-taken screen; scheduling moves the ticket to Scheduled; filter `Scheduled (2)`.
- **Inbox detail:** Scheduled filter lists exactly 2; opening the declined ticket shows its detail + scheduler; re-scheduling from detail shows the new time.
- **Persistence:** after a full page reload, still `Scheduled (2)`, and every Scheduled ticket's `callbackAt` survives with `callback` starting "Callback scheduled —".
- **Cancelled tickets never schedule:** Sam cancel path — outcome panel shows NO scheduler, ticket lands in `Cancelled (1)`, and the inbox detail for it shows NO scheduler.
- Zero console errors / exceptions / failed requests.

### 6. Regression + 390px + unsupported — PASS (q3d, 15/15)
- **Unsupported path:** with `SpeechRecognition`/`webkitSpeechRecognition` deleted before load, the call screen shows "Voice input isn't available in this browser — tap a reply instead", no mic button, and the chips still drive the call ("I missed my appointment" → name prompt).
- **Jordan (new-patient):** full path resolves, "Thursday at 2:00 p.m.", status Resolved, transcript 11 turns.
- **Mute/pause:** Pause → "Play voice" → back to "Pause voice"; Voice on → "Voice muted".
- **D-1 anchors:** `#demo`, `#how-it-works`, `#states`, `#tickets` each land 15 px below the nav bottom (nav ~65 px) — all clear the sticky nav.
- **Honest labels:** "Simulated — no real calls" and "Always free" present.
- **390px (device-metrics emulation, DSF 2):** `scrollWidth == clientWidth == body.scrollWidth == 390` on load, in-call with the mic button, and on the outcome with the scheduler; full Maya call completes at 390 px.
- Zero console errors / exceptions / failed requests on desktop and mobile.

## Defects found — all fixed and re-verified

| ID | Severity | Defect | Fix (re-verified on the final Preview) |
|----|----------|--------|----------------------------------------|
| Q3-1 | Low | Matcher: "please book it" landed on the first yes chip ("Yes, that's perfect") instead of the "Yes — please book it" chip. | Specific phrasing now picks its own chip before the generic yes rule. q3a 33/33. |
| Q3-2 | Low | Matcher: "Great, thanks so much" landed on "Thank you!" instead of its own chip. | "great" now picks the great-thanks chip first. q3a 33/33. |
| Q3-3 | Low | Matcher: "It's Maya Patel, M-A-Y-A" landed on the bare-name chip. Root cause: the normaliser replaced apostrophes with a space ("it's" → "it s"), so no `it'?s` pattern could ever match. | Apostrophes are now stripped ("it's" → "its"); "It's Maya" picks the "It's Maya Patel" chip. q3a 33/33. |
| Q3-4 | Medium | Desktop auto-restart broken: the `onend` restart called the mic toggle, which saw `listening === true` and STOPPED listening — desktop listening ended after the first utterance instead of continuing. | Session starter (`startSession`) split from the button toggle (`toggleMic`); the restart calls the starter directly. q3b proves it: after a no-match the mic keeps listening on desktop, and tapping it stops cleanly. 20/20. |
| Q3-5 | Low | Cancel outcome still showed the callback scheduler (a cancelled appointment should never offer scheduling, matching the inbox-detail rule). | Outcome scheduler renders only when the live ticket status isn't Cancelled. q3c 23/23. |

No defects remain open. Q3-1–Q3-3 are near-synonym precision (either chip advances the call identically); Q3-4 is the only one with user-visible behaviour impact, and it is fixed.

## Observations (not defects)
1. **Headless audio runs slow** (carried over from prior rounds). The media clock in headless Chrome ran at ~0.57× realtime. All timing expectations in this report are headless-relative; real Safari plays at 1×.
2. **Lint warnings (6, 0 errors)** — five pre-existing plus one new cosmetic `exhaustive-deps` warning for the matcher-hook effect's `ctx` dep. No action.
3. **The 15 s watchdog was not triggered in this round.** No probe ran a 15 s silent session (the stub always answers in ~150 ms). The watchdog code path (timer + abort + timeout message) is present and reviewed, but untriggered headlessly — it needs the real-phone test, where a silent hang is actually observable. Recorded as not tested, not as a pass.
4. **iOS push-to-talk was not exercised.** Headless Chrome reports a desktop UA, so every probe ran the desktop continuous branch. The iOS branch (`continuous = false`, no auto-restart, one tap = one utterance) is code-reviewed only — it needs the real-phone test in Safari. Recorded as not tested, not as a pass.
5. **Mic-prime failure path not probed live.** `getUserMedia` rejection (blocked mic → site-settings guidance) is exercised only through the error-mapping code path; the stub's `getUserMedia` always resolves. The blocked-mic message needs the real-phone test (or a denied permission in a live browser). Recorded as not tested.
6. **Known behaviours carried over, unchanged:** scenario picker only shows in the incoming-call state; a call abandoned by reload files nothing and its number is reused; Replay starts a fresh call as a new ticket; voice resets to Warm US after a call ends. None re-tested as defects.
7. **Probe artifacts found and fixed mid-round (documented so the numbers stay honest):** (1) A leaked Chrome from a crashed probe run made later runs attach to a stale browser on the same port (fresh port + profile per run after that). (2) Smooth-scroll animation meant a CDP mouse press could land where the button used to be; the harness now scrolls with `behavior: "instant"` and waits for `scrollY` to settle before measuring. (3) The 390 px check first used `--window-size`, which bottoms out at 500 px wide in headless Chrome — real 390 px needs `Emulation.setDeviceMetricsOverride`. (4) D-1 anchors were first measured after scrolling through all four in one loop (only the last position was real); each anchor is now measured right after its own scroll. (5) The unsupported-note check first used a straight apostrophe against the curly one in the DOM. (6) Two `openTab` calls pointed at a dead port after a port bump (`fetch failed`). No FAIL was waived — each has a named passing re-test.

## What I could NOT verify
1. **Real audible voice / real speech recognition** — headless Chrome has 0 voices, no speakers, and no real microphone; no audio was heard anywhere. All recognition results here are stubbed transcripts; the matcher is the only part proven with real logic. Whether real speech is recognised, the mic-prime grant works, interim text streams, and the watchdog fires is decided only by the user's phone test in real Safari. This is the one condition on the SHIP.
2. **iOS Safari behaviour** — push-to-talk, `recognition.start()` from a gesture only, the 15 s watchdog after audio playback (WebKit bug 321436), and the blocked-mic message are all untested on a real iPhone (see Observations 3–5).
3. **Real-phone check** — not possible from this environment; the user's phone test remains the final proof (per standing rules), batched at the end of all phases.
4. **Vercel dashboard READY field** for `dpl_HmK17EJJDQFvkJ2gQzfHxjJtHG6V` — no API token in this environment; the deployment URL serving the Phase 3 code is the verified fact instead.
5. **Fresh-clone build/lint** — not attempted, per instructions. The workspace build/lint passed and the live deployment serves the built artifact.
6. **Fallback legs not re-run this round** (audio-blocked → honest note; audio-blocked + synth voices → browser TTS). Both were proven in the two prior rounds and the fallback code (`speakLine`/`tryAudioLine`) is unchanged in Phase 3 except for the matcher/scheduler additions, which the per-voice path tests do not touch. The audio-first path is re-proven here on every call (no voice note, waveform tracking real audio).

## Environment notes (for the record)
- QA scratch under `/home/hatch/pip-qa-phase3/` (fresh drivers `qa-cdp.mjs`, `q3-matcher.mjs`, `q3-voice.mjs`, `q3-sched.mjs`, `q3-regress.mjs`, JSON reports `q3a.json`, `q3b.json`, `q3c.json`, `q3d.json`, run logs, screenshots none — no screenshot step in this round). Builder scratch lives in `/home/hatch/pip-qa-phase3-builder/`. Prior rounds' scratch lives in `/home/hatch/pip-qa-phase2/`, `/home/hatch/pip-qa-merge/`, `/home/hatch/pip-qa-vs/`, `/home/hatch/pip-qa-fixround/`, `/home/hatch/pip-qa-phase1/`.
- Headless Chrome: Playwright-bundled Chromium 159 (`~/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome`), driven over CDP with hand-written Node drivers using only the Node 24 built-in WebSocket + the egress relay on 127.0.0.1:18080 (already running from a prior round).
- **Raw check tally:** 91 checks across q3a–q3d on the final Preview (33 + 20 + 23 + 15); 0 raw FAILs on the final build. Two earlier Preview builds in this round scored 30/33 (matcher precision) and 22/23 (cancel scheduler) before their fixes; those builds were superseded, not shipped.

## Recommendation
**CONDITIONAL SHIP for Phase 3 as a preview for the user's phone test** — give the user the **new Preview URL** (`https://pip-ai-reception-desk-o31vrhqwp-rtumma756.vercel.app`), not the production alias (still Phase 2). Everything measurable is verified live, the regression suite is clean, and the workspace build/lint pass. The single remaining condition is the live-browser/phone check that real speech is recognised in real Safari (iOS push-to-talk, interim text, watchdog, blocked-mic guidance) and that the callback scheduler reads well at 390 px on a real phone. Still owed after ship: live-browser UAT and the user's phone test (batched at the end of all phases per the standing rules).
