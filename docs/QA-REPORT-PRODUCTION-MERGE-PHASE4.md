# QA Report — PIP AI Reception Desk, Production Merge (Phase 4 fix round, `f4fff18` + `67c8918`)

- **QA agent:** independent QA (did not build this phase, the fix round, or the merge). All checks below are my own fresh probes on the live production URL; builder, fix-round QA, and merge-worker claims were treated as unverified until re-tested. Fresh probe drivers written for this round (`q4a-phase4.mjs`, `q4a2-reevidence.mjs`, `q4b-regress.mjs`, `q4b2-mute.mjs`, `q4c-edge.mjs`, `dbg-search.mjs` in `/home/hatch/pip-qa-prod4/`; CDP transport copied from the prior rounds' harness — transport only, not their drivers).
- **Date:** 2026-12-10, ~15:00–15:30 EST (Dec 10, 2026, 20:00–20:30 UTC)
- **Production URL verified:** https://pip-ai-reception-desk-rtumma756.vercel.app
- **Repo:** https://github.com/Rtumma756/pip-ai-reception-desk, branch `main`, HEAD `67c8918` ("Phase 4 fix round: record Preview deployment dpl_2yfsM1gZuWoPzEkS4QrzWFw1Yh2P"), on top of `f4fff18`.
- **Deployment under test:** production alias promoted to deployment `dpl_2yfsM1gZuWoPzEkS4QrzWFw1Yh2P` (Preview https://pip-ai-reception-desk-95jwmio56-rtumma756.vercel.app) via `assign_alias` by the merge worker this round; verified live below (§1). The old Phase 3 deployment `dpl_HmK17EJJDQFvkJ2gQzfHxjJtHG6V` now holds **zero** aliases.
- **Prior QA report (regression context only, not evidence):** `docs/QA-REPORT-PHASE4-FIXROUND.md` (107/107 PASS on this exact Preview, SHIP).

## Verdict: CONDITIONAL SHIP

Everything this agent could verify on production passes: the alias serves byte-for-byte the `67c8918` build the prior round QA'd on the Preview (production HTML md5-identical to that Preview's HTML; all 7 served chunks md5-identical; the app chunk also md5-identical to a fresh clean build of `67c8918`); the full Phase 4 fix verification re-passes live (F-1 live panel reads the filed record through scheduler / Mark resolved / re-schedule / reload; F-2 picker reachable in one profile with Decline filing a fresh PIP-1005 and Sam's Cancelled PIP-1003 untouched; F-3b empty-name save reverts; F-3c caller named from beat 1); dashboard search, CSV/JSON export (including a real downloaded CSV byte-identical to the hook output), business-profile save/reload, and the full Phase 1–3 regression suite pass with zero console errors and zero failed requests, including 390 px with no overflow and the unsupported-browser path.

The verdict stays CONDITIONAL SHIP, not SHIP, for one reason, carried over from every prior round: **this subagent cannot operate a live browser, and no audio was heard anywhere here.** Live-browser UAT on production and the user's phone test in real Safari remain open conditions (§7). Nothing failed; nothing was waived — the outstanding items are unrun by this agent, not passed.

## Check tally

**99 unique checks, 99 pass, 0 fail, 0 blocked** (after re-evidence — see §8 for the 4 raw first-run FAILs, all traced to probe bugs with named passing re-runs; no FAIL was waived). Re-evidence runs added 12 further checks, all pass.

| Area | Checks | Result |
|---|---|---|
| 1. Deployment identity + build/lint (static) | 10 | 10 pass |
| 2. Phase 4 fixes F-1 / F-2 / F-3 (probe A) | 33 | 33 pass (3 via re-evidence) |
| 3. Dashboard search + export, real download (probe A + A2) | 10 | 10 pass (3 via re-evidence) |
| 4. Matcher + slots, Sam, hero, voice, persistence (probe B) | 32 | 32 pass (1 via re-evidence) |
| 5. 390 px + unsupported + reduced motion (probe C) | 11 | 11 pass |
| 6. Hygiene (console / exceptions / network, across runs) | 3 | 3 pass |

## 1. Deployment identity — PASS (static, byte-level)

- **Promotion verified through the Vercel API:** `assign_alias` moved `pip-ai-reception-desk-rtumma756.vercel.app` from `dpl_HmK17EJJDQFvkJ2gQzfHxjJtHG6V` (Phase 3) to `dpl_2yfsM1gZuWoPzEkS4QrzWFw1Yh2P` (response `oldDeploymentId: dpl_HmK17EJJDQFvkJ2gQzfHxjJtHG6V`). Re-checked after all probes: the alias is listed on `dpl_2yfsM1gZuWoPzEkS4QrzWFw1Yh2P` and the old deployment's alias list is empty. No new deployment was created; no git-linking, DNS change, or spending.
- **Production returns HTTP 200** (20,358 bytes HTML).
- **Production HTML is byte-identical** (`md5 e9623ea4a4fb19ef5a476739bd1624df`, `cmp` clean) to the `dpl_2yfsM1gZuWoPzEkS4QrzWFw1Yh2P` Preview HTML.
- **All 7 served chunks are byte-identical prod vs Preview** (md5, `cmp` clean): `0c0hxoamwjsbw` (112,594 B), `0lyh0zfpxcvlp` (229,921 B), `1q8whztc7zr3n` (16,905 B), `2nrhihwqf5ozd` (53,754 B, app chunk), `33bg37e2fthuf` (14,024 B), `43bk5qwc6yr3x` (189,325 B), `turbopack-19dr8k-3m82lf` (10,548 B).
- **Production app chunk is the `67c8918` build — proven by byte identity against a fresh clean build:** a clean worktree at `67c8918` (Turbopack `npm run build`, exit 0) produced app chunk `13k24-isifq0d.js` with **md5 `5ed7b0b9f130e7796952d05a91aae14b`, byte-identical** to the deployed production chunk `2nrhihwqf5ozd.js` (only the filename hash differs). Four more of the seven clean-build chunks are byte-identical to the deployed ones; the other two are the framework chunks, which differ only in trailing minified module-ID details across builds (first difference at byte 227,567 of 229,921 and byte 173,074 of 189,325 respectively — same modules, different emitted identifiers; no app code involved). This is the same phenomenon recorded in the Phase 3 merge report.
- **Phase 4 markers present in the served app chunk** (`2nrhihwqf5ozd.js`): `Try another scenario`, `Business dashboard`, `__pipTickets`, `pip-tickets-v1`, `Clear saved tickets` — all confirmed by direct fetch, and live in the browser (§§2–3).
- **Old Phase 3 chunk gone from the alias:** the served HTML contains **0 references** to the Phase 3 app chunk `22psqcllvrt8r.js`. The old chunk file itself may still return HTTP 200 if requested directly — that is Vercel keeping old immutable assets addressable, not the alias serving Phase 3 code; what matters is that nothing served references it.
- **Build + lint (clean worktree at `67c8918`):** `npm run build` exit 0; `npm run lint` **exit 0, 0 errors, 6 warnings** — the same six pre-existing warnings as the Phase 3 and Phase 4 rounds (four `no-img-element` on `app/page.tsx`, one `exhaustive-deps` for the matcher-hook `ctx` dep in `app/demo.tsx`, one unused var in `scripts/deploy-vercel.mjs`). No new warnings.
- **Not directly verified:** the Vercel dashboard `READY` field for `dpl_2yfsM1gZuWoPzEkS4QrzWFw1Yh2P` (the API `get_deployment` response used here carries no `READY` field / git source in this environment); the alias serving the `67c8918` build is the verified fact instead, proven byte-for-byte above.

## 2. Phase 4 fixes F-1 / F-2 / F-3 — PASS (probe A, 33/33, live production)

One browser profile, no storage clearing by hand:

- **F-1 — Live panel reads the filed record:** Maya full call → panel Resolved; outcome scheduler (first slot "Tomorrow · Fri, Dec 11 · 10:00 AM (morning)") → panel Scheduled + "Callback scheduled —" text, dashboard Scheduled 1 / Resolved 0, store `callbackAt` set; inbox Mark resolved on PIP-1001 → panel Resolved, detail panel Resolved, dashboard Resolved 1 / Scheduled 0; inbox re-schedule (last slot "Tomorrow · Fri, Dec 11 · 4:00 PM (afternoon)") → panel Scheduled, dashboard Scheduled 1, store `callbackAt` updated to the new slot. **After reload:** store still Scheduled + same `callbackAt`; dashboard Scheduled 1; picker shown with **no live call panel** (call state is in-memory, as documented); inbox detail still opens with Scheduled status.
- **F-2 — Picker reachable after a call:** Jordan full call → "Try another scenario" (outcome view) → picker with Decline present; Maya re-answered → "Run it again" restarts the live call at beat 0 with no new ticket filed before the first choice; mid-call "Try another scenario" (call-controls row) → picker; Sam cancel → "Try another scenario" → picker. **Decline files fresh:** ticket count 4 → 5, new ticket PIP-1005, Sam's PIP-1003 still Cancelled, declined ticket its own record ("Open — message taken", panel shows exactly that status); declined-view scheduler moves it to Scheduled. **"Clear saved tickets":** "Back to incoming call" → picker; Clear → picker immediately, stats all 0, store empty.
- **F-3b — refused empty-name save reverts the field:** blank name → inline "Business name can't be empty."; field reverts to "Maplewood Family Clinic"; valid save ("Riverside Health Centre") reflects in the demo bar + dashboard, is stored in `pip-profile-v1`, and persists across reload.
- **F-3c — caller named from beat 1:** after the first Maya choice ("I missed my appointment"), the filed record's caller is "Maya Patel" (store), the dashboard history row shows "Maya Patel", and the live panel shows "Maya Patel" — never "—".

## 3. Dashboard search + export — PASS (probe A + A2 re-evidence, 10/10, live production)

- **Dashboard search:** with 4 tickets filed (Maya + Sam reschedule + Sam cancel + declined Sam), searching "sam" shows **"3 of 4"** with exactly 3 history rows; searching "zzz-no-match" shows **"No calls match “zzz-no-match”"** with 0 rows and "0 of 4"; "Clear search" restores all 4 rows. (First-run s-2/s-3 FAILs were a probe bug — the driver used the wrong aria-label; see §8.)
- **Export hooks:** `__pipExportCsv()` returns the exact header `Ticket,Caller,Scenario,Need,Status,Slot booked,Outcome,Callback time,Assigned to,Notes,Filed at` (CRLF) with header + 5 rows for 5 tickets; `__pipExportJson()` parses to 5 entries with the exact keys `ticket,caller,scenario,need,status,slot,outcome,callbackTime,assignee,notes,filedAt`.
- **Real download:** a real "Download CSV" click captured via CDP download behaviour lands `pip-tickets-2026-12-10.csv` on disk, **byte-identical** to the hook output.
- **Export disabled with 0 tickets** (button `disabled` on a fresh profile).
- **Audio path active:** play events recorded before reload (`warm-us/b0.mp3` …) and the voice mp3s actually requested over the network; no TTS fall-through in any run. (First-run a12 FAIL was a probe bug — the count was read after a reload, which re-initialises the hook's array; see §8.)

## 4. Regression — PASS (probe B, 32/32, live production)

- **Matcher, probed live at each beat via `__pipMatchSpeech(spoken)`** (one argument, current beat — see §8 for the first-run mistake): beat 0 "I missed my appointment" → missed chip, "I need to rebook my appointment" → rebook chip, gibberish → null, empty → null; beat 1 "Maya Patel" → name chip, "John Smith" → null; beat 2 "Thursday morning works for me" → Thu-am chip, **"Thursday" alone → null, "morning" alone → null, "cancel everything" → null** (ambiguous / no chip here); beat 3 "Yes, that's perfect" → perfect chip, "no, not that one" → null; beat 4 "Thank you!" → thanks chip, "what is the weather" → null. The matcher Maya call files a Resolved ticket, "Thursday at 10:30 a.m.".
- **Callback slots hook:** 3 slots at probe time (`Tomorrow · Fri, Dec 11 · 10:00 AM / 2:00 PM / 4:00 PM (morning/afternoon)`), unique ids, dates match the real calendar.
- **Sam reschedule:** Resolved, "Thursday at 10:30 a.m."; filters All (2) / Resolved (2).
- **Hero six-state strip:** all six clicked live (Warm → Empathetic → Curious → Calm → Reassuring → Delighted); hero pill updates each time. Voice picker: `Warm US`, `Warm UK`, `Calm` all present.
- **Mute/pause:** initial label is "Voice on"; clicking mutes to "Voice muted" and back (re-evidenced 4/4 — first-run v-2 had the labels backwards, §8); "Pause voice" → "Play voice" → back.
- **Persistence:** 3 tickets survive reload with filters All (3) / Resolved (3).
- Zero console errors / exceptions / failed requests on the tab.

## 5. 390 px + unsupported + reduced motion — PASS (probe C, 11/11, live production)

- **390 px (device-metrics emulation, DSF 2):** `scrollWidth == clientWidth == body.scrollWidth == 390` on load, in-call, and on the outcome/dashboard; a full Maya call completes at 390 px.
- **Unsupported browser** (with `SpeechRecognition`/`webkitSpeechRecognition` deleted before load): the call screen shows "Voice input isn’t available in this browser — tap a reply instead", no mic button, and the chips still drive a full Maya call to completion.
- **Reduced motion** (`--force-prefers-reduced-motion`): the media query matches and the page loads clean with the picker visible.
- Zero console errors in all three tabs.

## 6. Hygiene — PASS

Zero console errors, zero page exceptions, and zero failed requests/responses in every final run (excluding the two environment classes already documented in prior rounds: the external GitHub-raw GIFs, and audio loads superseded by the next line, which show as `canceled` — the generation-guard design, never an error or 4xx/5xx). No `failed` audio logs, no TTS fall-through anywhere.

## 7. What was NOT verified — conditions on this ship

This subagent cannot operate a live browser, so the following were **not run** and are **not passed**. They are conditions, not waivers:

- **C1 — Live-browser UAT on production (browser-capable agent):** tap-through of the production alias in a real browser — all three scenarios, Sam cancel, Decline fresh-number, dashboard search/export, profile save, voice input by hand, callback scheduling from all three entry points, inbox filters/detail, voice-switch mid-line, Decline/Replay/mute/pause, 390 px layout. This agent's headless CDP probes are the closest available here, not a substitute for the live-browser UAT the standing rules require.
- **C2 — User's phone test in real Safari (final proof):** real speech recognition (iOS push-to-talk, interim text, mic-prime grant, blocked-mic guidance), the 15 s watchdog on a real silent hang, 390 px in real Safari, and real-voice audibility. Per the standing rules the phone test is batched at the end of all phases.
- **C3 — Vercel dashboard READY field** for `dpl_2yfsM1gZuWoPzEkS4QrzWFw1Yh2P` (see §1); the alias serving the `67c8918` build is the verified fact instead.
- **Not triggered headlessly (recorded as not tested, not as passes):** the 15 s watchdog (no probe ran a 15 s silent session); iOS push-to-talk (headless Chrome reports a desktop UA, so every probe ran the desktop continuous branch); the blocked-mic path on a real device (the `NotFoundError` no-mic path was proven in the Phase 3 round; a real `NotAllowedError` blocked-mic grant needs a live browser/phone).
- **MP3 inventory:** the full 63-MP3 byte check from the Phase 3 round was not re-run; Phase 4 changed no voice assets, and every line played in these probes requested its mp3 over the network and played (play events recorded, §3).

## 8. Raw FAILs and process findings — no product defects

### Raw FAILs — all probe bugs, each with named passing re-evidence; no FAIL was waived

1. **A s-2 / s-3 (probe A first run):** "Search 'sam' narrows history" / "Search no-match shows no-results". The driver called `setInput("Search tickets", …)`, but the dashboard input's aria-label is "Search call history by caller, ticket number, or keyword" (the inbox input is "Search tickets by caller, ticket number, or keyword") — the setter returned `false` and no query was ever typed, so s-4 "Clear search restores full history" also passed vacuously. Re-evidenced by probe A2 (8/8 pass) with the correct label: "3 of 4", "No calls match “zzz-no-match”", "0 of 4", Clear restores 4.
2. **A a12 (probe A first run):** "Audio path active (play/TTS events recorded)". The count was read **after** a `load()` reload for the profile-persistence check; the `AUDIO_HOOK` re-runs on every new document and resets `window.__qaAudio` to `[]`, so the pre-reload events were wiped. Re-evidenced by probe A2, reading the count before any reload: play events for `warm-us/b0.mp3` etc. recorded, and the voice mp3s actually requested (a12r / a12r2, both PASS).
3. **B v-2 (probe B first run):** "Mute toggle: 'Voice muted' clickable". The mute button's initial label is **"Voice on"**, not "Voice muted" — the driver looked for the wrong label, so `clickContains` returned false and v-3 ("flips to 'Voice on'") passed vacuously. Re-evidenced by probe B2 (4/4 pass): initial label "Voice on", click → "Voice muted", click → "Voice on".
4. **B fatal (probe B first run):** the run died on the first matcher call with `page eval threw: Uncaught`. The driver called `__pipMatchSpeech(beat, text)` with two arguments; the hook takes **one** argument (the spoken string) and matches against the current beat — the beat number was treated as the spoken string and threw. Rewritten to probe the hook live at each beat with one argument; probe B re-run clean: 31/32, with only the v-2 probe bug above.

### Process findings (not product defects)

| ID | Severity | Finding | Evidence |
|----|----------|---------|----------|
| P-1 | Process | **Egress relay degraded twice during this round** (environment, not product). Direct shell egress timed out for ~40 min (curl and Node fetch to `example.com` and to the production URL both hit 15–60 s timeouts); a fresh local CONNECT relay to the egress proxy also timed out on its first tunnels, then recovered and stayed up. Effects: one probe-B launch failed at Chrome startup while the build competed for CPU, and two probe runs were slow (headless media clock ~0.57× realtime plus relay latency). Every affected check was re-run green on live production; no result in this report depends on the relay beyond transport. | Relay `relay.mjs` (copy of the prior rounds' relay) on 127.0.0.1:18080; curl to production 200 in 11.6 s once recovered. |
| P-2 | Process | **`/tmp` is a 512 MB tmpfs and filled up mid-round** when the clean-build `node_modules` copy (433 MB) was placed there. The copy was removed, scratch moved to `/home/hatch/pip-qa-prod4/`, and the clean worktree rebuilt under `/home/hatch/pip-clean-67c8918/` (removed after use). No probe data was lost. | `df` showed `/tmp` 100% full; moved before re-running. |
| P-3 | Observation (carried, not a defect) | **After "Clear saved tickets" the dashboard search box keeps its old query text.** Noted in the task handoff as a known cosmetic folded into Phase 5; this merge was not held for it, and this round did not re-test it (search was cleared before the Clear step in probe A). | Task handoff; Phase 5 scope. |

## Defects found

None. No product defects found on production in this round.

| ID | Severity | Defect | Evidence |
|----|----------|--------|----------|
| — | — | None. Deployment identity (10/10), Phase 4 fixes (33/33), search + export (10/10), regression (32/32), edge cases (11/11), and hygiene all pass live on production with zero console errors and zero failed requests — 99/99 unique checks overall, plus 12/12 re-evidence checks. | §§1–6 |

## Remaining limitations

1. **No live browser in this round** — live-browser UAT on production is outstanding per §7, condition C1.
2. **No audio heard** — real speech recognition and voice naturalness are decided only by the user's phone test (C2).
3. **Vercel dashboard READY field** for `dpl_2yfsM1gZuWoPzEkS4QrzWFw1Yh2P` not directly verified (see §1); the alias serving the `67c8918` build is the verified fact instead.
4. **Headless audio runs slow.** The media clock in headless Chrome ran at ~0.57× realtime (carried over from prior rounds). All timing expectations in this report are headless-relative; real Safari plays at 1×.

## Recommendation

**CONDITIONAL SHIP for the Phase 4 production merge** — the production alias now serves byte-for-byte the `67c8918` build the prior round QA'd at 107/107 on the Preview, and every check this agent could run on production passes with zero defects (99/99 unique checks, 12/12 re-evidence checks). The ship is conditional on the browser-capable agent clearing C1 (live-browser UAT on production) and on the user's phone test on the production URL (C2, batched at the end of all phases per the standing rules) — real speech recognition in Safari is the one thing no headless probe can decide. Still owed after ship: live-browser UAT and the batched phone test at the end of all phases.

## Environment notes (for the record)

- QA scratch under `/home/hatch/pip-qa-prod4/` (fresh drivers `q4a-phase4.mjs`, `q4a2-reevidence.mjs`, `q4b-regress.mjs`, `q4b2-mute.mjs`, `q4c-edge.mjs`, `dbg-search.mjs`, `cdp.mjs`/`harness.mjs` transport copies, `relay.mjs`; JSON reports `q4a.json`, `q4a2.json`, `q4b.json`, `q4b2.json`, `q4c.json`; `prod.html`/`prev.html` md5 `e9623ea4a4fb19ef5a476739bd1624df`; `chunks-prod/`/`chunks-prev/`; real download `downloads/pip-tickets-2026-12-10.csv`; `clean-build.log`, `clean-lint.log`). The clean-build worktree (`/home/hatch/pip-clean-67c8918`) was removed after use; the main workspace was not touched (Phase 5 work in progress there was not read, edited, or merged).
- Headless Chrome: Playwright-bundled Chromium 159 (`~/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome`), driven over CDP with hand-written Node drivers using only the Node 24 built-in WebSocket + the local egress relay on 127.0.0.1:18080.
- No code was changed, nothing was deployed by this QA round, and nothing other than the merge worker's alias assignment touched the production alias.
