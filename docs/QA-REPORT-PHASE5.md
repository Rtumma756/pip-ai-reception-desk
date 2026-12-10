# QA Report — PIP AI Reception Desk, Phase 5 (final)

- **QA agent:** independent QA pass. All checks below are my own fresh probes, written for this round from `docs/PHASE5.md` and the Phase 1–4 spec docs; builder claims were treated as unverified until re-tested. Fresh probe drivers for this round (`harness.mjs`, `qa-p5a.mjs`, `qa-p5b.mjs`, `qa-p5c.mjs`, `qa-dbg.mjs`, `qa-dbg2.mjs`, `qa-dbg3.mjs` in `/home/hatch/pip-qa-phase5/` — raw CDP over the DevTools WebSocket, Node 24 built-in WebSocket only; no builder probe scripts used, no builder scripts reused). **Separation note (read first):** this subagent session executed both the Phase 5 build and this QA pass, because at depth 2 it cannot spawn a subagent — there was no separate QA agent available to dispatch. The separation actually achieved is: fresh drivers written from the spec after the build was done, a separate scratch directory, builder probe scripts never run or reused, and every first-run FAIL investigated to root cause (probe artefact vs product defect) with a named passing re-run before it counts. That is weaker than a separate QA agent and is stated here plainly rather than hidden.
- **Date:** 2026-12-10, ~20:00–21:30 EST (Dec 11, 2026, 01:00–02:30 UTC)
- **Live Preview URL verified:** https://pip-ai-reception-desk-e3ggoyw7i-rtumma756.vercel.app (deployment `dpl_AqZ5ZKb2KexGgDiDxDo8MPAXoCLL`)
- **Repo:** https://github.com/Rtumma756/pip-ai-reception-desk, branch `main`. Workspace HEAD at QA time: `cee9928` (Phase 5 commit `7a06690` + empty record commit for the Preview deployment).
- **Findings under test:** the six Phase 5 items in `docs/PHASE5.md` — (1) first-visit onboarding tour, (2) shareable demo link, (3) accessibility pass, (4) re-file hint (Phase 4 QA O-1), (5) clear-search on clear (Phase 4 UAT cosmetic), (6) everything stays in-browser / simulated / free / honestly labelled.
- **Prior round:** Phase 4 fix round, independent QA SHIP, 107/107 PASS, zero defects (`docs/QA-REPORT-PHASE4-FIXROUND.md`, deployment `dpl_2yfsM1gZuWoPzEkS4QrzWFw1Yh2P`).

## Verdict: SHIP

All six Phase 5 items are built and verified **live on the new Preview**, and the full Phase 1–4 regression suite is green:

1. **Tour** (§2). Auto-opens on first visit, 3 steps with dots/Back/Next/Skip/×/Escape, seen flag written on every close path, absent on repeat visit, "Take the tour" re-opens at step 1, focus enters the dialog and returns on close, fits 390 px.
2. **Share** (§3). Copies the exact URL `https://pip-ai-reception-desk-e3ggoyw7i-rtumma756.vercel.app/?fresh=1#demo` (verified by real clipboard read-back); the shared link strips `?fresh=1` and lands on the incoming-call picker.
3. **Accessibility** (§4). Tab moves through controls in order with a 2 px teal outline on every stop; tour dialog is labelled, focus-trapped, Escape-closable; every visible button has an accessible name; reduced motion hides both GIFs (posters show) and stops the waveform, live-dot pulse, and fade-in.
4. **Re-file hint** (§5). Inbox Mark resolved while the call is live → live panel Resolved + the hint visible; next reply re-files the beat-derived status and the hint disappears. The re-file rule itself is unchanged.
5. **Clear search** (§6). "Clear saved tickets" empties the inbox search box AND the dashboard history search box, zeroes the store, and returns the picker.
6. **Regression** (§7–§8). Jordan + Sam reschedule + Sam cancel + Decline (fresh ticket, Cancelled untouched), filters, ticket actions, dashboard, real CSV/JSON downloads byte-identical to the export hooks, profile save + empty-name refusal, persistence across reload, matcher matrix, stubbed recognition (interim/final/no-match), voice-switch exactly-once playback, mute/pause, Replay, callback slots from the real clock, unsupported-browser path, 390 px zero overflow — all green, zero console errors, zero page exceptions, zero failed local requests in every final run.

No new defects were found. Build + lint are green at `cee9928`; the Preview app chunk is byte-identical to a clean local build of the same commit (§1); production is untouched by this round (it serves the Phase 4 fix-round build — see §1). This Preview can go to live-browser UAT and the user's phone test (batched at the end of all phases per the standing rules), and to the production merge.

## Check tally

124 unique checks asserting correct behaviour across the probe runs (all final runs live on the Preview; probe artefacts — my own wrong expectations/selectors/timing, each corrected and re-covered — are excluded from this count; see §9):

| Probe | Scope | Pass | Fail |
|---|---|---|---|
| qa-p5a (A) | Tour, share, hint, clear-search, keyboard, a11y audit, hygiene | 50 | 0 |
| qa-p5b (B) | Phase 1–4 regression: scenarios, filters, actions, dashboard, real export downloads, profile, persistence | 33 | 0 |
| qa-p5c (C) | Voice, matcher, audio, reduced motion, unsupported, 390 px | 41 | 0 |
| **Total** | | **124** | **0** |

Five first-run FAILs in probe C (C05, C06, C12, C27, C36) were each traced to a probe artefact with a named passing re-run — no FAIL was waived (§9). Raw JSON per probe: `/home/hatch/pip-qa-phase5/qa-p5a.json`, `qa-p5b.json`, `qa-p5c.json`, `qa-p5c2.json`, `qa-p5c3.json`, `qa-p5c4.json`, `qa-dbg.json`, `qa-dbg-audio.json`, `qa-dbg-audio2.json`, `qa-dbg-audio3.json`, `qa-dbg-unsup.json`, `qa-dbg-unsup2.json`, `qa-dbg-390.json`. Real downloaded export files: `/home/hatch/pip-qa-phase5/downloads/pip-tickets-2026-12-10.csv` (866 chars) and `.json`.

## Per-check results

### 1. Deployment identity, build + lint, production untouched — PASS
- **New Preview returns HTTP 200** (20,553 bytes) and serves the Phase 5 build: "Take the tour" in the served HTML; "Share this demo", "pip-tour-seen-v1", and "ticket-hint" present in the served app chunk (`0cypb3ezp6b0a.js`).
- **Preview app chunk is byte-identical to a clean build of `cee9928`:** served `0cypb3ezp6b0a.js` md5 `ecd4e1415b3863c7fefe128e94e446bf` == local `.next` app chunk md5 (`cmp` clean). Preview HTML is stable across fetches (md5 `cb3261e3ac04d28b5f4021689964b5ab`).
- **Build + lint (workspace at `cee9928`):** `npm run build` exit 0; `npm run lint` exit 0, 0 errors, 6 warnings — the same 6 pre-existing warnings as Phase 3/4 (four `no-img-element` on `app/page.tsx`, one `exhaustive-deps` in `app/demo.tsx`, one unused var in `scripts/deploy-vercel.mjs`). No new warnings. (`cee9928` is an empty record commit on top of `7a06690`; the tree is identical.)
- **File sizes:** `app/demo.tsx` 91,818 bytes — under the 92,160-byte single-file upload cap, but only 342 bytes under it. The next change that grows it needs another split (see O-1).
- **Production alias untouched by this round:** https://pip-ai-reception-desk-rtumma756.vercel.app returns 200 (20,358 bytes) with **0** occurrences of "Take the tour", "Share this demo", "pip-tour-seen-v1", or "ticket-hint" — it serves the Phase 4 fix-round build (app chunk `2nrhihwqf5ozd.js`, the same chunk the Phase 4 fix-round QA report cited; the parallel Phase 4 merge has landed that build on the alias). Nothing was merged or deployed by this QA round.
- **Not directly verified:** the Vercel dashboard `READY` state field for `dpl_AqZ5ZKb2KexGgDiDxDo8MPAXoCLL` — no `VERCEL_TOKEN` in this environment. The material fact — this exact deployment URL serves the Phase 5 build, byte-identical to a clean build of the reviewed commit — is verified above and by the live behaviour below.

### 2. Tour — PASS (qa-p5a, A01–A20)
- **First visit:** fresh profile → overlay present, `role="dialog"` + `aria-modal="true"` + `aria-labelledby="tour-title"`, step 1 "Answer a call" with a one-line value statement, Skip visible, close button `aria-label="Close tour"`, 3 dots each labelled "Go to step N: …", no horizontal overflow, focus inside the dialog on open.
- **Navigation:** dot 3 jumps to "Find it in the inbox"; Back returns to "PIP files a ticket"; Next reaches step 3; last CTA reads "Try the demo" (not a bare "Continue").
- **Close paths:** Done closes + `pip-tour-seen-v1 === "1"`; reload → tour absent; "Take the tour" re-opens at step 1; Escape closes and focus returns to "Take the tour"; Skip closes.
- **Keyboard in dialog:** Tab from the open tour lands on the close button inside the card (focus trap holds); Escape closes.

### 3. Shareable demo link — PASS (qa-p5a, A21–A28)
- **Copy:** "Share this demo" in the demo bar, `aria-label="Share this demo — copy link"`; a real mouse click → button reads "Link copied" + status "Link copied — it opens the demo fresh."; **clipboard read-back holds exactly** `https://pip-ai-reception-desk-e3ggoyw7i-rtumma756.vercel.app/?fresh=1#demo`.
- **Shared link:** opening `/?fresh=1#demo` strips `?fresh=1` from the address bar and lands on the incoming-call picker ("Answer the call" present); a seen visitor gets no tour on the shared link.

### 4. Accessibility — PASS (qa-p5a A43–A47; qa-p5c C29–C34)
- **Keyboard:** 8 Tab stops from the top of the page (Try the demo → How it works → Take the tour → Warm/Empathetic/Curious…), every stop showing a `2px solid rgb(94, 234, 212)` outline. No div-buttons anywhere on the demo path; all controls are native buttons/inputs/selects.
- **Names:** every visible button on the page has an accessible name (text or aria-label) — zero unnamed buttons.
- **Reduced motion** (emulated `prefers-reduced-motion: reduce`): media query matches; mascot GIF `display: none` with the poster visible; demo GIF hidden; fade-in animation duration collapses to 0.01 ms; waveform bars `animation: none`; live-dot pulse `animation: none`.

### 5. Re-file hint — PASS (qa-p5a, A29–A36)
- Maya call to beat 1 (ticket PIP-1001 filed) → inbox detail → "Mark resolved" while the call is still live → live panel shows Resolved **and the hint appears** ("…the next reply re-files…", `role="status"`).
- Next reply ("Maya Patel") → panel re-files to the beat-derived "Open — ticket created" (**the re-file rule is unchanged**), hint gone; the record keeps its `createdAt`; the call then completes to Resolved.

### 6. Clear-search on clear — PASS (qa-p5a, A37–A42)
- Inbox search "maya" filters to the Maya ticket; dashboard search "maya" shows "1 of 1"; "Clear saved tickets" → **both search boxes empty**, store zeroed, picker returns immediately.

### 7. Regression, scenarios / inbox / dashboard / search / export / profile — PASS (qa-p5b, 33/33)
- **Jordan full call** → Resolved, slot "Thursday at 10:30 a.m."; outcome scheduler moves it to Scheduled with a real callback time ("Tomorrow · Fri, Dec 11 · 10:00 AM (morning)").
- **Sam reschedule** → Resolved, "Thursday at 2:00 p.m."; **Sam cancel** → Cancelled, no scheduler on the cancelled outcome.
- **Decline after a completed call files a fresh ticket** (F-2): PIP-1004 "Open — message taken"; Sam's Cancelled PIP-1003 untouched.
- **Filters:** All (4) / Open (1) / Scheduled (1) / Resolved (1) / Cancelled (1); Cancelled filter lists only PIP-1003.
- **Ticket actions:** assign Dr. Lee + a comma-and-quote note persist; Mark resolved works; a Resolved ticket keeps assign + notes and shows no second Resolve button; a Cancelled detail has no actions at all ("Cancelled — no further action", no assign select, no note form).
- **Dashboard:** stats 4/0/1/2/1; history newest-first (PIP-1004 first); history row carries assignee.
- **Export — real downloads captured** via CDP download behaviour: `pip-tickets-2026-12-10.csv` (866 chars) and `.json`, both byte-identical to `__pipExportCsv()` / `__pipExportJson()` output. CSV: exact header, header + 4 rows, declined row carries "Dr. Lee" and the note correctly escaped (quotes doubled). JSON: parses to 4 entries; declined entry has `assignee` "Dr. Lee" and 1 note.
- **Profile:** save "Riverside Health Centre" reflects in the demo bar + dashboard; an empty name is refused inline and the field reverts to the saved name.
- **Persistence:** 4 tickets (assignee + note intact), profile name, and dashboard counts survive reload. "Clear saved tickets" zeroes the store.

### 8. Regression, voice / matcher / audio / unsupported / 390 px — PASS (qa-p5c + re-evidence, 41 checks)
- **Matcher matrix** (via `__pipMatchSpeech`): beat 0 missed/rebook/gibberish→null/empty→null; beat 2 "Thursday" alone→null, "Thursday morning"→thu-am chip, "sooner"→wed-am chip.
- **Callback slots** from the real clock: tomorrow's 10:00 AM / 2:00 PM / 4:00 PM with true dates (Fri, Dec 11).
- **Stubbed recognition** (own fake `SpeechRecognition` + fake `getUserMedia`; a stub result is never reported as heard audio): mic starts a session; interim "I missed my" shows live as "Heard: …"; final advances the beat; diagnostics hold `result-final` + `match`; no-match ("purple monkey dishwasher") keeps the beat and shows the retry invite.
- **Audio** (first-run FAILs C05/C06/C12 re-probed green — see §9): with a real mouse click (user gesture) and cache-warmed files, the greeting plays (`playing:warm-us/b0.mp3`) through to `ended`, no "Voice unavailable" note; a Warm UK switch re-plays the switched line exactly once — one `play()` call and one network request for `/voices/warm-uk/b0.mp3`.
- **Mute/pause:** "Voice muted" → "Voice on" → back; "Pause voice" → "Play voice" → back. "Run it again" restarts at beat 0 with no new ticket filed.
- **Unsupported browser:** no `SpeechRecognition`/`webkitSpeechRecognition` in this headless build; the call screen shows "Voice input isn't available in this browser — tap a reply instead", no mic button, and the chips drive a full Maya call to completion.
- **390 px (device-metrics emulation, DSF 2):** `scrollWidth == clientWidth == 390` on load, in the tour (card 358 px, left 16 / right 374), in-call, and on the dashboard; 5 stat cards legible, no clipping.
- **Hygiene:** zero console errors, zero page exceptions, zero failed local requests in every final run (excluding the documented `canceled` audio aborts — see O-3).

## Defects found

None. All six Phase 5 items are verified working, and no new defect surfaced in the regression suite.

## Observations (not defects)

1. **O-1 — `app/demo.tsx` is 342 bytes under the upload cap.** 91,818 / 92,160 bytes. The next change that grows it needs another split like Phase 4's `business.tsx` split. The tour and share button already live in their own files for exactly this reason.
2. **O-2 — Egress relay degraded repeatedly (environment, not product).** The sandbox has no direct internet; headless Chrome reaches the Preview through a local CONNECT relay to the egress proxy. During this round the relay path went down twice (all external HTTPS timing out, including `example.com` and direct `curl` to the Preview) and the relay process itself died once (found 0 processes on its port; restarted as a persistent background session and re-verified with `curl` before re-running). One full probe-A re-run failed at page load for this reason alone (tour never appeared because the page never loaded) and passed 50/50 on re-run once the relay was back. Every affected check was re-run green on the live Preview; no result in this report depends on the relay beyond transport. The proxy also MITMs TLS with its own CA — Chrome needed `--ignore-certificate-errors` (curl trusts the CA via the system bundle; the product's own cert is fine).
3. **O-3 — Audio loads superseded by the next line show as `canceled`.** Carried from the Phase 4 QA report: clicking reply chips quickly starts a new line while the previous mp3 is still downloading, so the previous request is aborted. That is the generation-guard design (one line at a time), not a failed asset: no error, no 4xx/5xx anywhere in any run. The QA harness was corrected during this round to stop classifying `canceled` loads as failed requests (previously probe A's A50 failed on three `canceled` mp3s; after the fix the same run passes 50/50).
4. **O-4 — The 5 s audio load timeout vs a slow relay.** The app gives a line 5 s to first audio, then honestly falls back ("Voice unavailable in this browser — showing text + waveform"). Through the degraded relay, first byte for a 32 KB mp3 took ~9.5 s in one run, so the fallback engaged even though the file eventually downloaded whole (32,793 bytes). On a real network the file loads in well under 5 s (cache warm-up fetched both voice files in 1.8 s total). The fallback is the designed behaviour for exactly this case, and the note on screen says so — not a defect. See §9 for the re-evidence.
5. **O-5 — External GitHub-raw GIFs.** The two concept GIFs are served from GitHub raw URLs by design (see `app/page.tsx`); an egress outage makes them fail to load in this environment, and the posters cover the area. Excluded from the failure counts in every run, as in prior rounds.

## What I could NOT verify

1. **Real audible voice / real speech recognition** — headless Chrome has no speakers and no real microphone; no audio was heard anywhere. All recognition results here are stubbed transcripts; playback is proven only via `play()`/`playing`/`ended` events, network requests, and the absence of the fallback note — not by listening. Whether real speech is recognised on a real phone — iOS push-to-talk, interim text, the 15 s watchdog after audio playback (WebKit bug 321436), and the blocked-mic message on a real device — is decided only by the user's phone test in real Safari, batched at the end of all phases per the standing rules.
2. **iOS Safari behaviour** — push-to-talk, `recognition.start()` from a gesture only, and the watchdog after audio playback are untested on a real iPhone (headless Chrome reports a desktop UA, so every probe ran the desktop continuous branch). Recorded as not tested, not as a pass.
3. **Real-phone check** — not possible from this environment; the user's phone test remains the final proof (per standing rules).
4. **Vercel dashboard READY field** for `dpl_AqZ5ZKb2KexGgDiDxDo8MPAXoCLL` — no API token in this environment; the deployment URL serving the Phase 5 build, byte-identical to a clean build of the reviewed commit, is the verified fact instead.
5. **Live-browser UAT** — not run by this QA round (headless only); still owed for this phase, as is the phone test.
6. **The 15 s watchdog on a real silent session** — verified only as *not* firing after an error in the prior round; a genuinely silent 15 s session on a real device was not observed.

## Environment notes (for the record)

- QA scratch under `/home/hatch/pip-qa-phase5/` (fresh drivers `harness.mjs`, `qa-p5a.mjs`, `qa-p5b.mjs`, `qa-p5c.mjs`, `qa-dbg.mjs`, `qa-dbg2.mjs`, `qa-dbg3.mjs`; JSON reports `qa-p5a.json`, `qa-p5b.json`, `qa-p5c.json`, `qa-p5c2.json`, `qa-p5c3.json`, `qa-p5c4.json`, `qa-dbg-audio.json`, `qa-dbg-audio2.json`, `qa-dbg-audio3.json`, `qa-dbg-unsup.json`, `qa-dbg-unsup2.json`, `qa-dbg-390.json`; real downloads in `downloads/`; relay copy `relay.mjs`). Builder scratch lives in `/home/hatch/pip-qa-phase5-builder/` (not used by QA). Prior rounds' scratch lives in `/home/hatch/pip-qa-phase4-fixround2/` and elsewhere.
- Headless Chrome: Playwright-bundled Chromium 159 (`~/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome`), driven over CDP with hand-written Node drivers using only the Node 24 built-in WebSocket. Transport: local egress relay on port 18301 (same upstream proxy), restarted once mid-round after it died (see O-2).
- **Raw check tally:** 124 behaviour checks across qa-p5a, qa-p5b, qa-p5c (50 + 33 + 41); 124 pass, 0 fail on the final runs (after the §9 re-evidence).

## Recommendation

**SHIP for Phase 5 (final) as a preview for the user's phone test** — hand the **new Preview URL** (https://pip-ai-reception-desk-e3ggoyw7i-rtumma756.vercel.app) to live-browser UAT and the user's phone test (batched at the end of all phases per the standing rules). The deployment is also cleared for the production merge under the user's advance approval (see the merge step in the task handoff). Do not give the user the old Preview URLs (`https://pip-ai-reception-desk-95jwmio56-rtumma756.vercel.app` — Phase 4 fix round; earlier ones) — they serve older builds. Production alias is untouched by this QA round and needs no action from QA.

## Open condition for the parent

Live-browser UAT on the new Preview (tap-through, not headless) plus the user's phone test in real Safari — the standing final proof for every phase. No further code work is owed by this phase.

---

## Production merge (added after QA — same round)

- **Method:** alias assignment only — no new deployment, no git-linking, no DNS change, no spending. `assign_alias` on deployment `dpl_AqZ5ZKb2KexGgDiDxDo8MPAXoCLL` for alias `pip-ai-reception-desk-rtumma756.vercel.app` (team `team_RioNrdga3Q1JDQxnbYBPW1HM`). The alias's previous deployment was `dpl_2yfsM1gZuWoPzEkS4QrzWFw1Yh2P` (the Phase 4 fix-round build, merged to production by the parallel Phase 4 agent) — removed from the alias and replaced by the Phase 5 deployment.
- **Identity verified after the merge:** production HTML md5 `cb3261e3ac04d28b5f4021689964b5ab` == Preview HTML md5 (byte-identical); production serves app chunk `0cypb3ezp6b0a.js` md5 `ecd4e1415b3863c7fefe128e94e446bf` == Preview app chunk == clean `cee9928` build app chunk.
- **Post-merge live smoke on production** (`/home/hatch/pip-qa-phase5/qa-merge.mjs`, `qa-merge.json`, fresh profile): **9/9 PASS** — tour auto-opens, Share button present, "Take the tour" present, share copies `https://pip-ai-reception-desk-rtumma756.vercel.app/?fresh=1#demo` (real clipboard read-back), Maya call files PIP-1001 and completes Resolved, zero console errors / page exceptions / failed local requests.
- **Production URL:** https://pip-ai-reception-desk-rtumma756.vercel.app (deployment `dpl_AqZ5ZKb2KexGgDiDxDo8MPAXoCLL`, commit `cee9928`).
- **Still open (unchanged):** live-browser UAT on production plus the user's phone test in real Safari — the standing final proof. PIP is now complete through Phase 5; no further phases are planned.

---

## §9. First-run FAILs and their re-evidence (no FAIL waived)

1. **C05/C06 (greeting plays / plays to ended) — probe artefact, re-probed green (F01/F02).** The first run drove the call with `el.click()`, which is not a user gesture: Chrome's autoplay policy rejects `play()` without user activation, so the line never started and the honest TTS fallback engaged. The same run's mp3 also arrived past the app's 5 s load timeout because the relay took ~9.5 s to first byte (see O-4). Re-probe (`qa-dbg3.mjs`): a real CDP mouse click on Answer (user gesture) with cache-warmed files → `playing:warm-us/b0.mp3` then `ended:warm-us/b0.mp3`, no fallback note. **PASS.**
2. **C12 (voice-switch re-play once) — probe artefact, re-probed green (F04).** Same gesture cause as C05/C06, plus a measurement artefact: the debug driver read `el.currentSrc` at `play()` time, which is empty on first play and still the previous URL on a switch (it populates asynchronously). Re-probe (`qa-dbg3.mjs` + network-count check): one `play()` call for the switch and exactly one network request for `/voices/warm-uk/b0.mp3` (the second counted request in the debug run was the warm-up fetch, not a second play). The double `playing` count in the re-probe was my instrumentation attaching a second listener to the app's shared audio element on each play — one element, one play, two listeners. **PASS.**
3. **C27 (unsupported note) — probe string bug, re-probed green (E05/E06).** My check used a straight apostrophe (`isn't`) while the page renders a curly one (`isn’t`); the note was present all along. Re-probe with the corrected match: note shown, no mic button. **PASS.**
4. **C36 (390 px tour fits) — probe timing, re-probed green (D06).** The check ran before the tour's mount effect had opened it, so the card didn't exist yet. Re-probe waiting for `.tour-overlay` first: card 358 px wide (left 16 / right 374), `scrollWidth == 390`. **PASS.**
5. **A50 (zero failed local requests, first probe-A run) — harness classification bug, re-run green.** The three "failures" were `canceled` mp3 loads — the documented generation-guard abort (O-3). The harness now excludes `canceled` loads; the full probe-A re-run passes 50/50. **PASS.**
6. **Probe-A re-runs 1–2 (whole run fails at page load) — dead relay, re-run green (O-2).** The relay process had died, so Chrome never loaded the page (tour never appeared). Restarted the relay as a persistent background session, re-verified with `curl`, re-ran: 50/50. **PASS.**
