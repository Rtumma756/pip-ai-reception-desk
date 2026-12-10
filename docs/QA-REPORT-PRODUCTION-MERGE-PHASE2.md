# QA Report — PIP AI Reception Desk, Production Merge (Phase 2, `2f5d3ec`)

- **QA agent:** independent QA (did not build this round). All checks below are my own fresh probes on the live production URL; builder claims were treated as unverified until re-tested. No builder scripts were used.
- **Date:** 2026-12-09, ~22:30–23:30 EST (Dec 10, 2026, 03:30–04:30 UTC)
- **Production URL verified:** https://pip-ai-reception-desk-rtumma756.vercel.app
- **Repo:** https://github.com/Rtumma756/pip-ai-reception-desk, branch `main`, HEAD `2f5d3ec` (workspace checkout verified; `origin/main` is also `2f5d3ec` — the fix commit is pushed, closing the prior round's process finding F-1). `2f5d3ec` = "Fix voice-switch double-speak: generation-guard the play() rejection, onerror, and TTS fallback".
- **Prior QA reports (regression context only, not evidence):** `docs/QA-REPORT-PHASE2.md`, `docs/QA-REPORT-PHASE2-FIXROUND.md`, `docs/VOICE-SWITCH-DOUBLE-SPEAK.md`. The user phone-tested and APPROVED the `2f5d3ec` Preview build Dec 9, 2026 ~10:22 p.m. EST.
- **Deployment under test:** the production alias, promoted to deployment `dpl_EQNakfwSHjZeboNbWC5RWrHpXLjr` (per task handoff; the Vercel dashboard field itself was not directly verified — no `VERCEL_TOKEN` here. The material fact — the alias serves the `2f5d3ec` build — is verified in §1).

## Verdict: CONDITIONAL SHIP

Everything this agent could verify on production passes: the alias serves byte-for-byte the `2f5d3ec` build the user already approved on his phone (production HTML identical to that Preview's HTML; production app chunk identical to a fresh local build at `2f5d3ec`); all three scenarios run end to end with the correct tickets; the Sam cancel path files `Cancelled` and filters correctly; the voice-switch double-speak fix is proven live on production under a throttled mid-load switch (each line plays exactly once in the new voice, zero TTS fall-through); the inbox filters, details and persists; Decline, Replay, mute/pause, hero strip, beat-0 sync, reduced motion and 390 px layout all pass; zero console errors and zero failed assets across all probe tabs.

The verdict stays CONDITIONAL SHIP, not SHIP, for one reason, carried over from every prior round: **this subagent cannot operate a live browser, and no audio was heard anywhere here.** Live-browser UAT on production and the user's phone test in real Safari remain open conditions (§7). Nothing failed; nothing was waived — the outstanding items are unrun by this agent, not passed.

## Check tally

**57 unique checks, 57 pass, 0 fail, 0 blocked, 0 not tested** (after re-evidence — see §8 for the 8 raw first-run FAILs, all traced to probe bugs with named passing re-runs; no FAIL was waived).

| Area | Checks | Result |
|---|---|---|
| 1. Deployment identity + build/lint + MP3s | 6 | 6 pass |
| 2. Scenario paths (Maya / Jordan / Sam reschedule / Sam cancel) | 15 | 15 pass |
| 3. Tickets inbox (filters / detail / persistence) | 12 | 12 pass |
| 4. Voice-switch double-speak (throttled mid-load) | 7 | 7 pass |
| 5. Picker / hero / beat-0 / labels / 390 px | 11 | 11 pass |
| 6. Replay + reduced motion | 6 | 6 pass |

## 1. Deployment identity — PASS (static, byte-level)

- **Production returns HTTP 200** (16,952 bytes HTML), demo markers present.
- **Production HTML is byte-identical** (`cmp` clean) to the `2f5d3ec` Preview HTML (`https://pip-ai-reception-desk-dvktu0d5n-rtumma756.vercel.app/`).
- **Production app chunk is the `2f5d3ec` build — proven by byte identity:** local `npm run build` in the workspace at `2f5d3ec` produced app chunk `.next/static/chunks/0522t5glm_oec.js` (31,507 bytes), **byte-identical** to the deployed production chunk `/_next/static/immutable/chunks/27wvc0ihlixvj.js` (31,507 bytes). Only the filename hash differs. The chunk contains `warm-uk`, `pip-tickets-v1`, `Jordan Lee` — the Phase 2 markers. The old Phase 1 deployment no longer serves the alias: production now serves Phase 2 code.
- **Build + lint (workspace copy at `2f5d3ec`):** `npm run build` exit 0; `npm run lint` exit 0, 0 errors, 5 warnings (the same five pre-existing warnings as prior rounds). Logs in `/tmp/pip-qa-prod/`.
- **All 63 Phase 2 MP3s live on production:** HTTP 200, `audio/mpeg`, sizes **byte-identical** to the workspace files — **63/63 pass, 0 fail**. (Files: `a1 a2 a3-thu-am a3-thu-pm a3-wed-am a4-thu a4-wed a5-thu a5-wed r1 r2 r3-thu-am r3-thu-pm r3-wed-am r3-cancel r4-thu r4-wed r4-cancel r5-thu r5-wed r5-cancel` × `warm-us warm-uk calm`.)
- **Not directly verified:** the Vercel dashboard `READY` field / deployment id for `dpl_EQNakfwSHjZeboNbWC5RWrHpXLjr` (no API token here); the alias serving the `2f5d3ec` build is the verified fact instead.

## 2. Scenario paths — PASS (live, production)

One fresh browser session, four calls in order (probe `probe-prod-regression.mjs`, port 9331):

- **Maya Patel, Thu 10:30 a.m., Warm US → Resolved.** Mid-play voice switch US → UK after b0 starts: b0 `warm-us` playing ×1, b0 `warm-uk` playing ×1 (partial old + full new, by design), zero `failed` logs. Ticket `PIP-1001`, Slot booked `Thursday at 10:30 a.m.`, Outcome `Confirmed — see you Thursday`, Caller `Maya Patel`, Need `Rebook missed appointment`.
- **Jordan Lee, new-patient, Thu 2:00 p.m. → Resolved.** Mute toggle (`Voice on` → `Voice muted` → `Voice on`) and pause toggle (`Pause voice` → `Play voice`) both work mid-call. Ticket `PIP-1002`, Slot booked `Thursday at 2:00 p.m.`, Callback `Confirmation sent · Reminder day before · New-patient forms ready on arrival`, Outcome `Confirmed — see you Thursday`.
- **Sam Rivera, reschedule, Thu 10:30 a.m. → Resolved.** Ticket `PIP-1003`, Slot booked `Thursday at 10:30 a.m.`, Need `Reschedule appointment`, Outcome `Confirmed — see you Thursday`.
- **Sam Rivera, cancel → Cancelled.** Ticket `PIP-1004`, status `Cancelled`, Slot booked `Cancelled (was Friday at 11:00 a.m.)`, Callback `Cancellation confirmation sent`, Outcome `Cancelled — confirmation sent`. Beat 2 renders with a single period: `…Friday at 11:00 a.m. Would you like to move it, or cancel it?` (double-period nit from Phase 2 confirmed fixed on screen and in the stored transcript).
- **Decline (Maya default) → Open.** Panel shows `Message taken — ticket PIP-1005 is open`; stored ticket `PIP-1005`, status `Open — message taken`, Caller `Maya Patel`, Outcome `Message taken`.
- Zero console errors / exceptions on every probe tab.

## 3. Tickets inbox — PASS (live, production)

Same session as §2 (probes `probe-prod-filters.mjs`, `probe-prod-cancelled.mjs`):

- **Counts:** `All (5) / Open (1) / Scheduled (0) / Resolved (3) / Cancelled (1)` — exactly the five filed tickets.
- **Filters:** Cancelled lists exactly `PIP-1004` (pressed state `Cancelled (1)`); Resolved lists 3 with `PIP-1004` absent; Open lists exactly `PIP-1005`; Scheduled lists 0 with the empty message `No scheduled tickets — try another filter.`; All lists 5.
- **Detail view:** `PIP-1004` opens with the full ticket (Slot `Cancelled (was Friday at 11:00 a.m.)`, Outcome `Cancelled — confirmation sent`) and the full 11-turn transcript (first `Sam Rivera: Hi — I need to change my appointment.`, last `PIP: Take care — and call us any time you'd like to rebook.`).
- **Persistence:** after a full page reload the inbox still lists all five; localStorage `pip-tickets-v1` matches the list exactly (5 records with correct `scenario` fields and full transcripts).
- **Filing rule confirmed in source and live:** a ticket is filed at the first caller choice (or Decline) — Answering alone files nothing; an abandoned call keeps its last filed state (`Call in progress — intake` → Open bucket). See §6 for the Replay interaction with this rule.

## 4. Voice-switch double-speak fix — PASS (live, production, throttled mid-load)

Probe `probe-prod-midload.mjs` (DS3 method): network throttled to 25 KB/s + 300 ms latency, two switches landed mid-load — US → UK ~400 ms after Answer (b0 loading), UK → Calm ~400 ms after advancing to beat 1 (b1 loading). Headless Chrome has 0 `speechSynthesis` voices, so the TTS re-speak itself cannot be heard here; what is proven is the fall-through path is not entered:

- b0: `playing` events total **1** (`warm-uk` 1, `warm-us` 0 — the superseded US attempt never started); `ended` total **1** (the line plays fully exactly once, in the new voice).
- b1: `playing` total **1** (`calm` 1, `warm-uk` 0); `ended` total **1**.
- `synth.speak` calls **0**; `failed — falling back` logs **0**; `no voices` fallback warns **0**.
- App logs show only `[PIP demo] audio line b0 (warm-uk): playing` and `[PIP demo] audio line b1 (calm): playing`.
- **Say plainly, as instructed:** headless Chrome has no speakers, so naturalness cannot be judged here — only that audio plays (`playing`/`ended` events, timer, waveform). Real-voice audibility and naturalness are decided only by the user's phone test (condition C2, §7).

## 5. Picker / hero / labels / 390 px — PASS (live, production)

- **Scenario picker:** 3 cards (Maya pressed by default); each selectable live — Jordan → `Jordan Lee`, Sam → `Sam Rivera`, back to Maya → `Maya Patel`.
- **Voice picker:** all three chips present — `Warm US`, `Warm UK`, `Calm`.
- **Hero six-state strip:** all six clicked live; hero pill + pressed button + sample reply all update (Warm → Empathetic → Curious → Calm → Reassuring → Delighted).
- **Beat-0 sync:** click `Delighted`, then Answer → call pill `Warm`, strip pressed `Warm`, hero pill `Warm`.
- **Honest labelling:** `Simulated` ×3, `no real calls` ×4 on the page (hero note, demo bar, demo fineprint, tickets sub-copy, footer); `Always free` present; 0 `$` figures; no pricing/subscribe/buy; only the three synthetic demo persons.
- **390 px (deviceScaleFactor 2, mobile):** `scrollWidth == clientWidth == 390`, zero overflowing elements, both on a fresh load and with a ticket listed; a full Maya call completes at 390 px and files `PIP-1001 Resolved`. Screenshots: `/tmp/pip-qa-prod/prod-mobile390.png`, `prod-mobile390-ticket.png`.
- Zero console errors / exceptions / failed requests on desktop and mobile tabs.

## 6. Replay + reduced motion — PASS (live, production)

- **Replay mid-call** (`Replay call` at beat 1): resets to beat 0 `Warm`, 1 transcript turn, status `Call in progress`; ticket count unchanged — the abandoned intake ticket stays filed per the filing rule (§3), and Replay itself files nothing new.
- **Replayed call completed:** files under the next number (`PIP-1002 Resolved`; the abandoned `PIP-1001` stays `Call in progress — intake`). This is the designed behaviour — `start()` clears `filedIdRef`, so the replayed call is a new call; confirmed in source (`app/demo.tsx:914-919`) and live.
- **Replay after completion** (`Run it again`): ticket count unchanged, beat 0 `Warm` — no duplicate filing.
- **Reduced motion** (`prefers-reduced-motion: reduce`): mascot-gif `display: none`, mascot-poster `block`, demo-gif `none`, demo-poster `block`.
- Zero console errors / exceptions.

## 7. What was NOT verified — conditions on this ship

This subagent cannot operate a live browser, so the following were **not run** and are **not passed**. They are conditions, not waivers:

- **C1 — Live-browser UAT on production (browser-capable agent):** tap-through of the production alias in a real browser — all three scenarios, Sam cancel, inbox filters/detail, voice-switch mid-line, Decline/Replay/mute/pause, 390 px layout. This agent's headless CDP probes are the closest available here, not a substitute for the live-browser UAT the standing rules require.
- **C2 — User's phone test in real Safari (final proof):** 390 px in real Safari, real-voice audibility and naturalness (Warm US vs Warm UK vs Calm), and the Sam cancel flow by hand. The user already approved this exact build (`2f5d3ec`) on his phone as a Preview on Dec 9 ~10:22 p.m., and production serves byte-identical code (§1) — but the phone test on the production URL itself has not happened.
- **C3 — Vercel dashboard READY field / deployment id** for `dpl_EQNakfwSHjZeboNbWC5RWrHpXLjr` (no API token in this environment); the alias serving the `2f5d3ec` build is the verified fact instead (§1).
- **Not re-run live on production:** the hung-GIF first-load poster check (O-1) and the audio-blocked → honest-note / browser-TTS fallback legs. Both were proven on the Preview builds and the code is byte-identical to the approved `2f5d3ec` build; the audio-first path is re-proven live here on every call (no voice note, `playing` logs, waveform tracking real audio).

## 8. Raw FAILs — all probe bugs, each with named passing re-evidence

8 first-run FAILs, none of them product defects; no FAIL was waived:

1. **RG-M3 / RG-J3 / RG-S1 / RG-S2** (regression probe): `snapTicket` returns id `"Ticket PIP-1001"` with the `"Ticket "` prefix while the checks compared exact `"PIP-1001"` — the filed values were correct in the evidence. Re-evidenced by PF-M3/J3/S1/S2 (5/5 pass on the exact localStorage records).
2. **PF-C1** (filters probe): the Cancelled-filter click landed while the page was still smooth-scrolling (stale rect — the same probe issue documented in the Phase 2 round). Re-evidenced by CF-1 (3/3 pass: Cancelled lists exactly PIP-1004, pressed `Cancelled (1)`).
3. **PM-H1 / PM-H2** (mobile probe): compared the pressed button's full `textContent` (`"WarmA new caller"` — name + `<small>` "when" line) against the bare state name. Re-evidenced by PH-1/PH-2 (3/3 pass reading the `<b>` name).
4. **PM-M2** (mobile probe): same `"Ticket "` prefix artifact as (1); values correct (`PIP-1001`, `Resolved`).
5. **Superseded probe runs (not counted):** an early re-evidence attempt used wrong localStorage field names (`slotBooked` vs the real `slot`; status `"Open"` vs the real `"Open — message taken"`) and ran two Chromes concurrently, which also caused two transient `waitFor` timeouts (midload first run, DOM probe) — all re-run solo with corrected field names and passed. One `net::ERR_TIMED_OUT` on the document request through the egress relay was observed once while the page still rendered; curl to production is consistently ~0.9 s and all solo probe loads succeeded — test-infra flake, not a page defect.

## Defects found

None. No product defects found on production in this round.

| ID | Severity | Defect | Evidence |
|----|----------|--------|----------|
| — | — | None. All three scenarios, all three voices, the mid-load voice-switch race, the full inbox (list/filter/detail/persist), Decline, Replay, mute/pause, hero strip, beat-0 sync, reduced motion, 390 px, and honest labelling pass live on production. | §§1–6 |
| F-1 (prior round) | Process (not product) — CLOSED | Fix commit `e24e372` was not pushed to GitHub. Now resolved: `origin/main` is `2f5d3ec`. | §1 |

## Remaining limitations

1. **No live browser in this round** — live-browser UAT on production is outstanding per §7, condition C1.
2. **No audio heard** — naturalness of the three voices is decided only by the user's phone test (C2).
3. **Vercel dashboard READY field** for `dpl_EQNakfwSHjZeboNbWC5RWrHpXLjr` not directly verified (no API token); the alias serving the `2f5d3ec` build is the verified fact instead.
4. **Headless audio runs slow.** The media clock in headless Chrome ran at ~0.57× realtime (a ~4 s line takes ~7 s wall time to end). All timing expectations in this report are headless-relative; real Safari plays at 1×.

## Recommendation

**CONDITIONAL SHIP for the Phase 2 production merge** — the production alias now serves the exact `2f5d3ec` build the user already approved on his phone as a Preview, and every check this agent could run on production passes with zero defects. The ship is conditional on the browser-capable agent clearing C1 (live-browser UAT on production) and on the user's phone test on the production URL (C2). Still owed after ship: live-browser UAT and the user's phone test (390 px in real Safari + real-voice audibility + his pick among the three voices).

## Environment notes (for the record)

- QA scratch under `/tmp/pip-qa-prod/` (fresh drivers `probe-prod-regression.mjs`, `probe-prod-midload.mjs`, `probe-prod-filters.mjs`, `probe-prod-cancelled.mjs`, `probe-prod-mobile.mjs`, `probe-prod-hero.mjs`, `probe-prod-replay2.mjs`, `probe-prod-final.mjs`, `probe-prod-dom*.mjs`; JSON reports; run logs; screenshots `prod-mobile390.png`, `prod-mobile390-ticket.png`, `prod-inbox-cancelled-detail.png`; `build.log`, `lint.log`, `mp3check.sh`, `prod.html`, `chunk-*.js`, `live-*.mp3`). The CDP harness (`q2-cdp.mjs`, `q2-call.mjs`) is a copy of the prior round's own harness. Prior rounds' scratch lives in `/home/hatch/pip-qa-phase2/` etc.
- Headless Chrome: Playwright-bundled Chromium 159 (`~/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome`), driven over CDP with hand-written Node drivers using only the Node 24 built-in WebSocket + the egress relay on 127.0.0.1:18080 (already running from a prior round; reused as transport only).
- No code was changed, nothing was deployed, and the production alias was not touched by this QA round.
