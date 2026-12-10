# QA Report — PIP AI Reception Desk, Production Merge (Phase 3, `08237cf`)

- **QA agent:** independent QA (did not build this phase or the merge). All checks below are my own fresh probes on the live production URL; builder and merge-worker claims were treated as unverified until re-tested. No builder scripts were used; fresh probe drivers written for this round (`p3a-matcher.mjs`, `p3b-voice.mjs`, `p3b2-reevidence.mjs`, `p3c-sched.mjs`, `p3d-regress.mjs`, `p3e-extra.mjs` in `/tmp/pip-qa-prod3/`, CDP transport copied from the prior independent QA round's harness — transport only, not its drivers).
- **Date:** 2026-12-10, ~09:50–10:10 EST (Dec 10, 2026, 14:50–15:10 UTC)
- **Production URL verified:** https://pip-ai-reception-desk-rtumma756.vercel.app
- **Repo:** https://github.com/Rtumma756/pip-ai-reception-desk, branch `main`, HEAD `08237cf` ("Phase 3: real voice input + callback scheduling (Preview only)").
- **Deployment under test:** the production alias, promoted to deployment `dpl_HmK17EJJDQFvkJ2gQzfHxjJtHG6V` (per task handoff; the Vercel dashboard `READY` field itself was not directly verified — no `VERCEL_TOKEN` here. The material fact — the alias serves the `08237cf` Phase 3 build — is verified byte-for-byte in §1).
- **Prior QA reports (regression context only, not evidence):** `docs/QA-REPORT-PHASE3.md` (91/91 PASS on the Preview, CONDITIONAL SHIP), `docs/QA-REPORT-PRODUCTION-MERGE-PHASE2.md`.

## Verdict: CONDITIONAL SHIP

Everything this agent could verify on production passes: the alias serves byte-for-byte the `08237cf` build the prior round QA'd on the Preview (production HTML md5-identical to that Preview's HTML; all 7 served chunks md5-identical; the app chunk also md5-identical to a fresh clean build of `08237cf`); the full matcher matrix re-passes live (33/33 incl. all ambiguous must-not-match cases); stubbed recognition drives a full call, shows live interim text, refuses to guess on no-match, maps errors to plain language, and in this mic-less environment the mic tap correctly reports "No microphone found on this device — tap a reply instead." with the raw error name confined to the diagnostics log; callback scheduling works from all three entry points, re-schedules, persists across reload, and never offers scheduling for a cancelled ticket; the full Phase 1–2 regression suite passes with zero console errors and zero failed assets, including 390 px with no overflow and the unsupported-browser path.

The verdict stays CONDITIONAL SHIP, not SHIP, for one reason, carried over from every prior round: **this subagent cannot operate a live browser, and no audio was heard anywhere here.** Live-browser UAT on production and the user's phone test in real Safari remain open conditions (§7). Nothing failed; nothing was waived — the outstanding items are unrun by this agent, not passed.

## Check tally

**137 unique checks, 137 pass, 0 fail, 0 blocked** (after re-evidence — see §8 for the 2 raw first-run FAILs, both traced to probe bugs with named passing re-runs; no FAIL was waived).

| Area | Checks | Result |
|---|---|---|
| 1. Deployment identity + build/lint + MP3s (static) | 8 | 8 pass |
| 2. Matcher matrix + slots (probe A) | 37 | 37 pass |
| 3. Voice input, stubbed + real no-mic behaviour (probe B + B2 re-evidence) | 29 | 29 pass |
| 4. Callback scheduling (probe C) | 25 | 25 pass |
| 5. Regression + 390 px + unsupported (probe D) | 16 | 16 pass |
| 6. Hero / voice switch / Replay / Decline / inbox / reduced motion (probe E) | 22 | 22 pass |

## 1. Deployment identity — PASS (static, byte-level)

- **Production returns HTTP 200** (17,072 bytes HTML), demo markers present.
- **Production HTML is byte-identical** (`md5 76c8043dd26b79bbe3e96c37e480853c`, `cmp` clean) to the `dpl_HmK17EJJDQFvkJ2gQzfHxjJtHG6V` Preview HTML (`https://pip-ai-reception-desk-o31vrhqwp-rtumma756.vercel.app/`). The merge worker's reported md5 is confirmed, not trusted.
- **All 7 served chunks are byte-identical prod vs Preview** (md5, `cmp` clean): `0c0hxoamwjsbw`, `1i85jrd8krqgz`, `1q8whztc7zr3n`, `22psqcllvrt8r`, `33bg37e2fthuf`, `43bk5qwc6yr3x`, `turbopack-19dr8k-3m82lf`.
- **Production app chunk is the `08237cf` build — proven by byte identity against a fresh clean build:** a clean worktree at `08237cf` (Turbopack `npm run build`, exit 0) produced app chunk `0fa1a32bw1ry5.js` with **md5 `6366cf85e62aabc16229e7a41a4a962c`, byte-identical** to the deployed production chunk `/_next/static/immutable/chunks/22psqcllvrt8r.js`. Only the filename hash differs. 5 of the 7 clean-build chunks are byte-identical to the deployed ones; the other two are the framework chunks, which differ only in trailing minified module-ID details across builds (first difference at byte 227,566 of 229,921 and byte 173,073 of 189,325 respectively — same modules, different emitted identifiers; no app code involved).
- **Phase 3 markers present in the served app chunk** (`22psqcllvrt8r.js`): `Tap to speak`, `Schedule a callback`, `callback-scheduler`, `webkitSpeechRecognition`, `Listening… tap to stop`, `callbackAt`, `pip-voice-diag-v1`, `__pipMatchSpeech`, `__pipCallbackSlots`, `Voice diagnostics`, `Heard` — all confirmed by direct fetch, and live in the browser (probe A, A04–A05).
- **Old Phase 2 chunk gone from the alias:** the served HTML contains **0 references** to the Phase 2 app chunk `27wvc0ihlixvj.js` (grep count 0 on both production and Preview HTML). The old chunk file itself still returns HTTP 200 if requested directly — that is Vercel keeping old immutable assets addressable, not the alias serving Phase 2 code; what matters is that nothing served references it.
- **Build + lint (clean worktree at `08237cf`):** `npm run build` exit 0 (Turbopack; a webpack build of the same tree also exits 0); `npm run lint` **exit 0, 0 errors, 6 warnings** — the same six as the prior round (four pre-existing `@next/next/no-img-element`, one pre-existing unused-var in `scripts/deploy-vercel.mjs`, one `react-hooks/exhaustive-deps` for the matcher-hook `ctx` dep). See §8, item P-1, for why the main workspace's lint currently fails — it is uncommitted Phase 4 work, not this build.
- **All 63 Phase 3 MP3s live on production:** HTTP 200, `audio/mpeg`, sizes **byte-identical** to the workspace files — **63/63 pass, 0 fail**. (Files: `a1 a2 a3-thu-am a3-thu-pm a3-wed-am a4-thu a4-wed a5-thu a5-wed r1 r2 r3-thu-am r3-thu-pm r3-wed-am r3-cancel r4-thu r4-wed r4-cancel r5-thu r5-wed r5-cancel` × `warm-us warm-uk calm`.)
- **Not directly verified:** the Vercel dashboard `READY` field / deployment id for `dpl_HmK17EJJDQFvkJ2gQzfHxjJtHG6V` (no API token here); the alias serving the `08237cf` build is the verified fact instead.

## 2. Matcher matrix + slots — PASS (probe A, 37/37, live production)

Probed through `window.__pipMatchSpeech` at each beat (Maya path), re-run from the spec, not copied from the prior round's results:

- **Beat 0:** "I missed my appointment" → missed chip; "I need to rebook my appointment" → rebook chip (not the missed chip); gibberish → null; empty → null.
- **Beat 1:** "Maya Patel" → bare-name chip; "It's Maya Patel, M-A-Y-A" → "It's Maya Patel" chip; "John Smith" → null.
- **Beat 2 (slots):** "Thursday morning works for me" → Thu-am; "Thursday afternoon would be good" → Thu-pm; "I need something sooner" → Wed-am; "Wednesday at nine fifteen" → Wed-am; "ten thirty" → Thu-am; "two o'clock in the afternoon" → Thu-pm; **"Thursday" alone → null; "morning" alone → null; "afternoon" alone → null** (ambiguous, must never pick a slot); "cancel everything" at this beat → null (no cancel chip here).
- **Beat 3 (confirm):** "Yes, that's perfect" → perfect chip; "Yes, please book it" → book-it chip; "yeah sounds good" → yes chip; "no, not that one" → null (no no-chip exists).
- **Beat 4 (thanks):** "Thank you!" → thanks chip; "Great, thanks so much" → great-thanks chip; "what is the weather" → null.
- **Callback slots:** 4 slots at probe time (`Today · Thu, Dec 10 · 4:00 PM`, `Tomorrow · Fri, Dec 11 · 10:00 AM / 2:00 PM / 4:00 PM`), unique ids, dates match the real calendar (no hard-coded weekday), times only 10:00 AM / 2:00 PM / 4:00 PM. (Today's 10:00 AM and 2:00 PM are correctly dropped as past at the ~10 a.m. probe time.)
- Mic button present in the live call; incoming fineprint notes no microphone is used unless the mic is tapped.
- Zero console errors / exceptions / failed requests.

## 3. Voice input — PASS (probe B + B2 re-evidence, 29/29, live production)

Own fake `SpeechRecognition` + fake `getUserMedia` injected before load; scripted transcripts only. A stub result is never reported as heard audio.

- **Mic present after Answer**; no unsupported note when recognition exists; mic hint shown.
- **Interim text:** stub fires interim "Thursday morn" — "Heard: “Thursday morn”" appears live, button shows "Listening… tap to stop" — then the final "Thursday morning works for me" advances the beat to the confirm line; transcript contains the spoken reply.
- **Diagnostics:** localStorage `pip-voice-diag-v1` holds `start-attempt`, `result-final`, `match` (≥ 3 events); "Voice diagnostics" panel visible in the call.
- **No-match:** stub speaks "purple monkey dishwasher" — beat stays on confirm, "Heard “purple monkey dishwasher” — that didn't match any reply. Try again, or tap a reply." is shown, `no-match` logged. On desktop (headless Chrome UA) the mic **keeps listening for the retry** (continuous, correct — the Q3-4 auto-restart fix holds); tapping it stops cleanly and the label returns to "Tap to speak" — the button is never stuck.
- **Sam cancel by voice:** "cancel it please" at beat 2 advances to the cancel-confirm line; transcript shows "Please cancel it."
- **Error mapping:** stub fires `network` → "No connection — check Wi-Fi or mobile data, then try again." shown; `error`/`network` logged in diagnostics.
- **Real no-mic behaviour (unstubbed, this mic-less environment):** headless Chrome does expose `SpeechRecognition`/`webkitSpeechRecognition`, so the mic button renders; tapping it primes with `getUserMedia`, which fails `NotFoundError` (no mic device), and the page shows the plain-language **"No microphone found on this device — tap a reply instead."** in `.voice-error`, the diagnostics log records `start-attempt: desktop-continuous` + `mic-prime-failed: NotFoundError`, the button is not stuck in Listening, the error stays visible, and the reply chips still drive the call. The raw error name appears only inside the diagnostics log — never in the user-facing message. (The first-run B22 FAIL was a probe bug: it tested `document.body.textContent` for the raw name, which the diagnostics view legitimately contains. Re-evidenced with the corrected selector, 6/6 — see §8.)
- Zero console errors / exceptions / failed requests on both tabs.

## 4. Callback scheduling — PASS (probe C, 25/25, live production)

- **Outcome (Maya full call):** scheduler present with ≥ 3 slots under "Schedule a callback"; picking the first shows "Callback scheduled — …", live ticket flips to **Scheduled** with the time shown, booked slot stays "Thursday at 10:30 a.m."; Scheduled filter `Scheduled (1)`.
- **Re-schedule:** picking a different slot from the same outcome panel shows the new time, still exactly one Scheduled ticket, `callbackAt` in localStorage updated to the new slot.
- **Declined view:** scheduler present on the message-taken screen; scheduling moves the ticket to Scheduled; filter `Scheduled (2)`.
- **Inbox detail:** Scheduled filter lists exactly 2; opening the declined ticket shows its detail + scheduler; re-scheduling from detail shows the new time.
- **Persistence:** after a full page reload, still `Scheduled (2)`, and every Scheduled ticket's `callbackAt` survives with `callback` starting "Callback scheduled —".
- **Cancelled tickets never schedule:** Sam cancel path — outcome panel shows NO scheduler, ticket lands in `Cancelled (1)`, and the inbox detail for it shows NO scheduler.
- Zero console errors / exceptions / failed requests.

## 5. Regression + 390 px + unsupported — PASS (probe D, 16/16, live production)

- **Unsupported path:** with `SpeechRecognition`/`webkitSpeechRecognition` deleted before load, the call screen shows "Voice input isn't available in this browser — tap a reply instead", no mic button, and the chips still drive the call ("I missed my appointment" → name prompt).
- **Jordan (new-patient):** full path resolves, "Thursday at 2:00 p.m.", status Resolved, transcript 11 turns.
- **Mute/pause:** Pause → "Play voice" → back to "Pause voice"; Voice on → "Voice muted".
- **D-1 anchors:** `#demo`, `#how-it-works`, `#states`, `#tickets` each land 15 px below the nav bottom — all clear the sticky nav.
- **Honest labels:** "Simulated — no real calls" and "Always free" present.
- **390 px (device-metrics emulation, DSF 2):** `scrollWidth == clientWidth == body.scrollWidth == 390` on load, in-call with the mic button, and on the outcome with the scheduler; full Maya call completes at 390 px.
- Zero console errors / exceptions / failed requests on desktop and mobile.

## 6. Hero / voice switch / Replay / Decline / inbox / reduced motion — PASS (probe E, 22/22, live production)

- **Hero six-state strip:** all six clicked live (Warm → Empathetic → Curious → Calm → Reassuring → Delighted); hero pill updates each time.
- **Scenario picker:** 3 cards (Maya pressed by default); **voice picker:** `Warm US`, `Warm UK`, `Calm` all present.
- **Beat-0 sync:** click `Delighted`, then Answer → call pill `Warm`.
- **Mid-line voice switch:** US → UK while b0 plays — b0 `warm-us` playing ×1 then b0 `warm-uk` playing ×1 (partial old + full new, by design), zero `failed` logs, zero TTS fall-through (`synth.speak` path not entered).
- **Maya full call:** Resolved, "Thursday at 10:30 a.m.", exactly 1 ticket filed.
- **Replay after completion** (`Run it again`): ticket count unchanged — no duplicate filing.
- **Decline (Maya default) → Open.** Panel shows `Message taken`; stored ticket status `Open — message taken`.
- **Sam reschedule:** Resolved, "Thursday at 10:30 a.m.".
- **Inbox:** `All (3) / Open (1) / Scheduled (0) / Resolved (2) / Cancelled (0)` — exactly the three filed tickets; Resolved filter lists 2, Open lists 1; detail opens with a full transcript (first turn `PIP: Hi, this is Pip, your AI receptionist. How can I help today?`); after a full page reload the inbox still lists all three.
- **Reduced motion** (`prefers-reduced-motion: reduce`): mascot-gif `display: none`, mascot-poster `block`.
- Zero console errors / exceptions / failed requests on desktop and reduced-motion tabs.

## 7. What was NOT verified — conditions on this ship

This subagent cannot operate a live browser, so the following were **not run** and are **not passed**. They are conditions, not waivers:

- **C1 — Live-browser UAT on production (browser-capable agent):** tap-through of the production alias in a real browser — all three scenarios, Sam cancel, voice input by hand, callback scheduling from all three entry points, inbox filters/detail, voice-switch mid-line, Decline/Replay/mute/pause, 390 px layout. This agent's headless CDP probes are the closest available here, not a substitute for the live-browser UAT the standing rules require.
- **C2 — User's phone test in real Safari (final proof):** real speech recognition (iOS push-to-talk, interim text, mic-prime grant, blocked-mic guidance), the 15 s watchdog on a real silent hang, 390 px in real Safari, and real-voice audibility. The user has not phone-tested this Phase 3 build yet (he approved the Phase 2 build on his phone Dec 9; Phase 3's voice input is new since then).
- **C3 — Vercel dashboard READY field / deployment id** for `dpl_HmK17EJJDQFvkJ2gQzfHxjJtHG6V` (no API token in this environment); the alias serving the `08237cf` build is the verified fact instead (§1).
- **Not triggered headlessly (recorded as not tested, not as passes):** the 15 s watchdog (no probe ran a 15 s silent session — the stub always answers in ~150 ms); iOS push-to-talk (headless Chrome reports a desktop UA, so every probe ran the desktop continuous branch); the blocked-mic path on a real device (the `NotFoundError` no-mic path is proven here; a real `NotAllowedError` blocked-mic grant needs a live browser/phone).

## 8. Raw FAILs and process findings — no product defects

### Raw FAILs — both probe bugs, each with named passing re-evidence; no FAIL was waived

1. **B22 (probe B first run):** "mic tap yields a plain-language mic/permission note" — the check tested `document.body.textContent` for the raw name `NotFoundError`, which the Voice diagnostics log legitimately renders (`mic-prime-failed: NotFoundError`). The plain-language message was present all along. Re-evidenced by probe B2 (6/6 pass): `.voice-error` reads exactly "No microphone found on this device — tap a reply instead.", the raw name appears only inside `.voice-diag`, diag logs `mic-prime-failed:NotFoundError`, button not stuck, chips still work.
2. **Probe A first run:** `waitFor` timeout on page load — the local egress relay (port 18080) had crashed before the run: an earlier health-check `curl http://127.0.0.1:18080/` (bare `/` path) hit the relay's unhandled plain-HTTP branch (`new URL("/")` throws) and killed the relay process. Test-infra failure, not a page defect. Relay restarted, probe A re-run clean: 37/37 PASS.

### Process finding (not a product defect)

| ID | Severity | Finding | Evidence |
|----|----------|---------|----------|
| P-1 | Process | **The main workspace was being edited concurrently during this round** (Phase 4 work in progress). My first `git status` (~09:50) showed a clean tree at `08237cf` except untracked docs; by ~09:54 `app/demo.tsx` was modified and `app/business.tsx` (Phase 4 dashboard/profile/search/export) was untracked, and by the end of the round `app/globals.css` and `app/page.tsx` were modified too. Running `npm run lint` on that dirty tree exits 1 with one error (`react-hooks/set-state-in-effect` at `app/business.tsx:339`, `setName` inside an effect) — that error belongs to the uncommitted Phase 4 code, not to the shipped Phase 3 commit. | The shipped commit's lint/build status was therefore verified on an isolated clean worktree at `08237cf` instead (removed afterwards, main workspace untouched): build exit 0, lint exit 0 with 0 errors / 6 warnings (§1). Production is unaffected — §1 proves byte-identity with the QA'd Preview build. **Follow-up for the parent:** the main workspace currently fails lint until the Phase 4 code is fixed or committed; do not read that failure as a Phase 3 regression. |

## Defects found

None. No product defects found on production in this round.

| ID | Severity | Defect | Evidence |
|----|----------|--------|----------|
| — | — | None. Deployment identity (8/8), matcher matrix + slots (probe A, 37/37), stubbed voice + real no-mic behaviour (probe B + B2 re-evidence, 29/29), scheduling (probe C, 25/25), and the full Phase 1–2 regression suite (probes D + E, 38/38) all pass live on production with zero console errors and zero failed requests — 137/137 overall. | §§1–6 |

## Remaining limitations

1. **No live browser in this round** — live-browser UAT on production is outstanding per §7, condition C1.
2. **No audio heard** — real speech recognition and voice naturalness are decided only by the user's phone test (C2).
3. **Vercel dashboard READY field** for `dpl_HmK17EJJDQFvkJ2gQzfHxjJtHG6V` not directly verified (no API token); the alias serving the `08237cf` build is the verified fact instead.
4. **Headless audio runs slow.** The media clock in headless Chrome ran at ~0.57× realtime (carried over from prior rounds). All timing expectations in this report are headless-relative; real Safari plays at 1×.

## Recommendation

**CONDITIONAL SHIP for the Phase 3 production merge** — the production alias now serves byte-for-byte the `08237cf` build the prior round QA'd at 91/91 on the Preview, and every check this agent could run on production passes with zero defects (137/137). The ship is conditional on the browser-capable agent clearing C1 (live-browser UAT on production) and on the user's phone test on the production URL (C2) — real speech recognition in Safari is the one thing no headless probe can decide. Still owed after ship: live-browser UAT and the user's phone test (real voice input + callback scheduler at 390 px on a real phone).

## Environment notes (for the record)

- QA scratch under `/tmp/pip-qa-prod3/` (fresh drivers `p3a-matcher.mjs`, `p3b-voice.mjs`, `p3b2-reevidence.mjs`, `p3c-sched.mjs`, `p3d-regress.mjs`, `p3e-extra.mjs`, `cdp.mjs` transport; JSON reports `p3a.json`, `p3b.json`, `p3b2.json`, `p3c.json`, `p3d.json`, `p3e.json`; `prod-*.js`/`prev-*.js` chunk copies; `clean-build*.log`, `clean-lint.log`; MP3 copies under `mp3/`). Clean-build worktrees (`/tmp/pip-clean-08237cf`, `/home/hatch/pip-clean-08237cf`) were removed after use; the main workspace was not touched.
- Headless Chrome: Playwright-bundled Chromium 159 (`~/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome`), driven over CDP with hand-written Node drivers using only the Node 24 built-in WebSocket + the egress relay on 127.0.0.1:18080 (restarted once mid-round after a health-check curl crashed it — see §8).
- No code was changed, nothing was deployed, and the production alias was not touched by this QA round.
