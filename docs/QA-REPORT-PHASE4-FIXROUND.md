# QA Report — PIP AI Reception Desk, Phase 4 fix round (F-1 / F-2 / F-3)

- **QA agent:** independent QA (did not build this phase or the fix round). All checks below are my own fresh probes; builder claims were treated as unverified until re-tested. Fresh probe drivers written for this round (`harness.mjs`, `qa-fix.mjs`, `qa-regress.mjs`, `qa-edge.mjs`, `qa-audio.mjs` in `/home/hatch/pip-qa-phase4-fixround2/` — raw CDP over the DevTools WebSocket, Node 24 built-in WebSocket only; no builder probe scripts used, no builder scripts reused).
- **Date:** 2026-12-10, ~18:28–19:47 EST (Dec 10, 2026, 23:28–2026-12-11 00:47 UTC)
- **Live Preview URL verified:** https://pip-ai-reception-desk-95jwmio56-rtumma756.vercel.app (deployment `dpl_2yfsM1gZuWoPzEkS4QrzWFw1Yh2P`)
- **Repo:** https://github.com/Rtumma756/pip-ai-reception-desk, branch `main`. Workspace HEAD at QA time: `67c8918` (fix-round commits `f4fff18` + `67c8918`).
- **Findings under test:** the three live-browser UAT findings in `docs/PHASE4.md` — F-1 (stale demo-panel ticket status), F-2 (scenario picker one-shot), F-3 minors (b: empty-name save strands a blank field; c: in-progress call history shows "—" for the caller).
- **Prior round:** the Q4-1 + Q4-2 fix-round report that previously lived at this path is preserved as `docs/QA-REPORT-PHASE4-FIXROUND-Q41-Q42.md` (deployment `dpl_EQFtsX23fQeWxMq5gFbzUxZh2on5`); this report supersedes it for the new deployment.

## Verdict: SHIP

All three UAT findings are fixed and verified **live on the new Preview** (not on a local build — see §10 for the one exception, a harness-diagnostic local run), and the full Phase 1–4 regression suite is green:

1. **F-1 — Live panel reads the filed record** (§2). Outcome scheduler → Scheduled in panel + inbox + dashboard; inbox Mark resolved → Resolved in all three; inbox re-schedule → Scheduled in all three; after reload the inbox detail and dashboard still agree (Scheduled + `callbackAt` persisted). The builder's stated reload caveat is confirmed as true: after a reload the live panel only renders once a new call starts (call state is in-memory) — the inbox/dashboard agreement after reload is what must hold, and it holds.
2. **F-2 — Picker reachable after a call** (§3). In ONE browser profile with no storage clearing by hand: Maya → "Try another scenario" → Jordan → "Run it again" (restarts same scenario, no new ticket before the first choice) → mid-call "Try another scenario" → Sam cancel → "Try another scenario" → Decline. The decline files a **fresh** ticket (PIP-1005, count 4 → 5) and Sam's Cancelled PIP-1003 is untouched — the latent overwrite bug is fixed. "Clear saved tickets" returns to the picker immediately with zeroed stats.
3. **F-3 minors** (§4). A refused empty-name save reverts the name field to the saved name ("Maplewood Family Clinic") and leaves the saved profile untouched; a call-history row names the caller from beat 1 ("Maya Patel", not "—") in the store, the history row, and the live panel.

No new defects were found. Build + lint are green at `67c8918`; production alias is untouched. This Preview can go to live-browser UAT and the user's phone test (batched at the end of all phases per the standing rules).

## Check tally

107 checks asserting correct behaviour across the four probe runs (all final runs live on the Preview; probe artifacts — my own wrong expectations/selectors, each corrected and re-covered — are excluded from this count; see §9):

| Probe | Scope | Pass | Fail |
|---|---|---|---|
| qa-fix (A) | F-1, F-2, F-3b, F-3c, hygiene | 51 | 0 |
| qa-regress (B) | Phase 1–4 regression: voice, mic stubs, scenarios, filters, dashboard, search, real export downloads, persistence, 390px | 44 | 0 |
| qa-audio (X) | Focused re-probe: line plays through to `ended`, voice-switch re-play | 5 | 0 |
| qa-edge (C) | Unsupported browser, reduced motion | 7 | 0 |
| **Total** | | **107** | **0** |

Raw JSON per probe: `/home/hatch/pip-qa-phase4-fixround2/qa-fix.json`, `qa-regress.json`, `qa-audio.json`, `qa-edge.json`. Real downloaded export files: `/home/hatch/pip-qa-phase4-fixround2/downloads/pip-tickets-2026-12-10.csv` (813 chars) and `.json`.

## Per-check results

### 1. Deployment identity, build + lint, production untouched — PASS
- **New Preview returns HTTP 200** and serves the fix-round build: "Business dashboard" (×2) and "Maplewood" (×6) in the served HTML; "Try another scenario" present in a served JS chunk (`chunk_2nrhihwqf5ozd.js`); `__pipTickets` / `pip-tickets-v1` hooks present in the same chunk.
- **Build + lint (workspace at `67c8918`):** `npm run build` exit 0; `npm run lint` exit 0, 0 errors, 6 warnings — the same 6 pre-existing warnings as Phase 3 (four `no-img-element` on `app/page.tsx`, one `exhaustive-deps` in `app/demo.tsx`, one unused var in `scripts/deploy-vercel.mjs`). No new warnings.
- **File sizes:** `app/demo.tsx` 89,718 bytes, `app/business.tsx` 19,899 bytes — both under the 92,160-byte single-file upload cap noted in `docs/PHASE4.md` (demo.tsx is close; the next change that grows it past the cap will need another split).
- **Production alias untouched:** https://pip-ai-reception-desk-rtumma756.vercel.app returns 200 (17,072 bytes, byte-identical size to the start of this round) with 0 occurrences of "Business dashboard", "Maplewood", "Download CSV", or "Try another scenario" — still the pre-Phase-4 build. Nothing was merged or deployed by this QA round.
- **Not directly verified:** the Vercel dashboard `READY` state field for `dpl_2yfsM1gZuWoPzEkS4QrzWFw1Yh2P` — no `VERCEL_TOKEN` in this environment. The material fact — this exact deployment URL serves the fixed code — is verified above and by the live behaviour below.

### 2. Fix verification, F-1 — PASS (qa-fix, 14 checks)
- **Outcome scheduler → Scheduled everywhere:** Maya full call → live panel Resolved; first callback slot ("Tomorrow · Fri, Dec 11 · 10:00 AM (morning)") → panel Scheduled + "Callback scheduled —" text, dashboard Scheduled 1 / Resolved 0, store `callbackAt` set.
- **Inbox Mark resolved → Resolved everywhere:** PIP-1001 detail → "Mark resolved" → live panel Resolved, detail panel Resolved, dashboard Resolved 1 / Scheduled 0, inbox Resolved filter (1).
- **Inbox re-schedule → Scheduled everywhere:** last slot in the detail scheduler ("Tomorrow · Fri, Dec 11 · 4:00 PM (afternoon)") → panel Scheduled, dashboard Scheduled 1, store `callbackAt` updated to the new slot.
- **After reload:** store still Scheduled + same `callbackAt`; dashboard Scheduled 1; picker shown with **no live call panel** (confirmed: `.demo-grid aside.ticket-panel` is absent — call state is in-memory, exactly as the builder stated); inbox detail still opens with Scheduled status. The inbox/dashboard agreement after reload is what must hold, and it holds.

### 3. Fix verification, F-2 — PASS (qa-fix, 16 checks)
All in **one browser profile, no storage clearing by hand**:
- **Outcome → picker:** Jordan full call → "Try another scenario" (outcome view) → picker visible with Decline present.
- **"Run it again" unchanged:** Maya re-answered from the picker, completed, "Run it again" → fresh live call at beat 0 ("On the call", greeting shown), no new ticket filed before the first choice.
- **Mid-call escape:** "Try another scenario" in the call-controls row (same call, beat 0) → picker visible with Decline present.
- **Sam cancel:** "I need to change my appointment" → "Sam Rivera" → "Cancel it, please" → "Yes, cancel it" → "Thank you!" → outcome "cancelled", ticket Cancelled, **no scheduler on the cancelled outcome**.
- **Decline after a completed call files fresh:** picker → Decline → "Message taken — ticket PIP-1005 is open"; ticket count 4 → 5; Sam's PIP-1003 still Cancelled; the declined ticket is its own record ("Open — message taken", panel shows exactly that status); declined-view scheduler moves it to Scheduled.
- **"Clear saved tickets":** "Back to incoming call" → picker; "Clear saved tickets" → picker immediately (no reload needed), stats all 0, store empty.

### 4. Fix verification, F-3 — PASS (qa-fix, 8 checks)
- **F-3b — refused empty-name save reverts the field:** blank name → inline "Business name can't be empty."; the field reverts to "Maplewood Family Clinic"; the saved profile is untouched (nothing stored yet — see O-7 — and the hero still shows Maplewood); a valid save ("Riverside Health Centre") reflects in the demo bar + dashboard and persists across reload.
- **F-3c — caller named from beat 1:** after the first Maya choice ("I missed my appointment"), the filed record's caller is "Maya Patel" (store), the dashboard history row shows "Maya Patel", and the live panel shows "Maya Patel" — never "—". (Beat 0 is never filed, so it keeps "—" by design.)

### 5. Regression, voice + mic — PASS (qa-regress, 15 checks + qa-audio 5/5)
- **Stubbed voice core (own fake `SpeechRecognition` + fake `getUserMedia`; a stub result is never reported as heard audio):** mic button present after Answer; no unsupported note when recognition exists; interim "I missed my" shows live as "Heard: …"; final "I missed my appointment" advances the beat; diagnostics hold `result-final` + `match`; no-match ("purple monkey dishwasher") keeps the beat, shows the retry invite, logs `no-match`; tapping the "Listening" mic stops it cleanly (label back to "Tap to speak").
- **Voice picker + mid-line switch (exactly-once playback):** "Warm UK" selected mid-call (`aria-pressed`); the greeting played exactly once per pack — play events `warm-us/b0.mp3` then `warm-uk/b0.mp3`, each requested exactly once over the network (request URLs, not just play events), no duplicate same-source play, no identical TTS line spoken twice. Focused re-probe (qa-audio, 5/5): the greeting plays through to an `ended` event (mp3 resource completed, responseEnd ≈ 5 s) and the Warm UK re-play also ends.
- **Mute/pause:** "Voice muted" → "Voice on" → back; "Pause voice" → "Play voice" → back. Call timer advances while live ("On the call · 0:02" → "0:04"). Waveform present (visual, not a microphone).

### 6. Regression, scenarios / inbox / dashboard / search / export — PASS (qa-regress)
- **Sam reschedule:** "Move it to Thursday morning" → Resolved, slot "Thursday at 10:30 a.m.", outcome "Confirmed — see you Thursday".
- **Sam cancel + filters:** Cancelled 1, no outcome scheduler; filters All (3) / Resolved (2) / Cancelled (1) / Open (0).
- **Q4-1 regression (prior round):** Cancelled detail has no assign select, no note textarea, no "Mark resolved" / "Add note" button — only "Cancelled — no further action".
- **Decline → Open ticket; assign + note:** Decline files PIP-1004 ("Open — message taken"); assigning Dr. Lee and adding a comma-and-quote note ('Called back, said "thanks" — voicemail') persist.
- **Dashboard search:** "sam" → "3 of 4" (reschedule + cancel + declined — all three are Sam Rivera); "zzz-no-match" → no-results + "Clear search"; Clear restores 4.
- **Export — real downloads captured** via CDP download behaviour (not just the generator hooks): `pip-tickets-2026-12-10.csv` (813 chars) and `.json`, both byte-identical to `__pipExportCsv()` / `__pipExportJson()` output. CSV: exact header `Ticket,Caller,Scenario,Need,Status,Slot booked,Outcome,Callback time,Assigned to,Notes,Filed at` (CRLF line endings), header + 4 rows; Maya/Sam rows carry real values; the declined row carries "Dr. Lee" and the note correctly escaped (field quoted, quotes doubled, timestamp suffix `(Dec 10, 7:40 PM)`). JSON: parses to 4 entries with the exact keys `ticket,caller,scenario,need,status,slot,outcome,callbackTime,assignee,notes,filedAt`; declined entry has `assignee` "Dr. Lee", notes with timestamps, every entry has `filedAt`.
- **Persistence:** 4 tickets survive reload with assignee + note intact; dashboard counts survive reload (Total 4 / Resolved 2 / Cancelled 1 / Open 1).
- **390 px (device-metrics emulation, DSF 2):** `scrollWidth == clientWidth == 390` on load, in-call, and on the dashboard.
- **Unsupported browser + reduced motion (qa-edge, 7/7):** with `SpeechRecognition`/`webkitSpeechRecognition` deleted before load, the call screen shows "Voice input isn’t available in this browser — tap a reply instead", no mic button, and the chips still drive a full Maya call to completion; with `prefers-reduced-motion: reduce` emulated, the media query matches and the page loads clean.
- **Hygiene:** zero console errors, zero page exceptions, zero failed requests/responses in every final run (excluding the two environment classes in §9 O-4/O-5: the external GitHub-raw GIFs, and audio loads superseded by the next line).

### 7. Defects found

None. All three UAT findings (F-1, F-2, F-3b, F-3c) are verified fixed, and no new defect surfaced in the regression suite.

## Observations (not defects)

1. **O-1 — Live-resolve undo is silent (carried from the prior rounds, documented behaviour).** Marking a live ticket Resolved works, then the next caller reply re-files it with the beat-derived status. Assignee, notes, filed time, and callback time survive; only the status can be overwritten, and only while the call is still running. After the call ends nothing re-files. Spec-documented in `docs/PHASE4.md`, so not a defect — but a one-line hint would stop a staff user from thinking the app lost their work. User's call.
2. **O-2 — Declined tickets read "Open — message taken", not "Open".** The status string is `Open — message taken` (`app/demo.tsx`, declined rows); it buckets as Open everywhere (filters, dashboard, export). My first probes expected a bare "Open" and failed on the string, not on behaviour. Not a defect — noted so the next QA round doesn't repeat the wrong expectation.
3. **O-3 — Audio loads superseded by the next line show as `canceled`.** Clicking reply chips quickly (or a voice switch) starts a new line while the previous mp3 is still downloading, so the previous request is aborted (`canceled …/voices/warm-us/….mp3`). That is the generation-guard design (one line at a time), not a failed asset: no error, no 4xx/5xx anywhere in any run, and the focused audio probe shows lines playing through to `ended`. A slow network makes the cancels more visible; on a fast connection the files load before the next line starts.
4. **O-4 — Egress relay degraded repeatedly (environment, not product).** The sandbox has no direct internet; headless Chrome reaches the Preview through a local CONNECT relay to the egress proxy. During this round the relay path went down twice (all external HTTPS timing out, including `example.com` and direct `curl` to the Preview, for ~30 min) and a fresh relay took ~59 s to establish its first tunnel. Effects: one audio re-probe run failed at page load (360 s of load retries, then the relay recovered), and one regression run's `ended` event never arrived within 90 s while the tunnel was stalled (re-probed clean 5/5 once the relay recovered). Every affected check was re-run green on the live Preview; no result in this report depends on the relay beyond transport. The proxy also MITMs TLS with its own CA — Chrome needed `--ignore-certificate-errors` (curl trusts the CA via the system bundle; the product's own cert is fine).
5. **O-5 — Harness artefacts found and fixed during this round (my probes, not the product).** (a) `innerText` omits the demo section until it is scrolled into view (off-screen content), so presence checks and load markers must use `textContent` — the first runs' load waits timed out on `innerText` while the page was fine. (b) The load marker matches SSR HTML before React hydrates, so clicks landed on unhydrated buttons and did nothing — the loader now also waits for the `__pipTickets` hook (assigned by a client effect). (c) `clickText` measured element rects before smooth scrolling finished, so clicks missed — now uses instant scrolling + `elementFromPoint` verification. (d) My first CSV expectation used LF endings and a note without its timestamp suffix; the generator uses CRLF and appends `(Dec 10, 7:40 PM)` to note text — both legitimate. (e) My first dashboard-search expectation said "2 of 4" for "sam" — the declined ticket is also Sam Rivera, so "3 of 4" is correct. (f) My first profile check assumed the default name is stored; `loadProfile()` returns the default without writing it, so nothing is stored until the first save. No FAIL was waived — each has a named passing re-test in the final runs.
6. **O-6 — CSV uses CRLF line endings.** Excel-friendly and valid; the generator output and the download are byte-identical. Noted only because an LF-only comparison fails on it.
7. **O-7 — Default profile is not persisted until the first save.** `loadProfile()` returns `DEFAULT_PROFILE` when `pip-profile-v1` is absent, and `saveProfile()` is only called on save. So "saved profile untouched" after a refused save means "still absent" when nothing was ever saved — the hero/demo bar still show Maplewood, which is the correct behaviour.

## What I could NOT verify

1. **Real audible voice / real speech recognition** — headless Chrome has no speakers and no real microphone; no audio was heard anywhere. All recognition results here are stubbed transcripts; the matcher and the error-mapping paths are the only parts proven with real logic. Playback is proven only via `play()`/`ended` events, timer, and waveform — not by listening. Whether real speech is recognised on a real phone — iOS push-to-talk, interim text, the 15 s watchdog after audio playback (WebKit bug 321436), and the blocked-mic message on a real device — is decided only by the user's phone test in real Safari, batched at the end of all phases per the standing rules.
2. **iOS Safari behaviour** — push-to-talk, `recognition.start()` from a gesture only, and the watchdog after audio playback are untested on a real iPhone (headless Chrome reports a desktop UA, so every probe ran the desktop continuous branch). Recorded as not tested, not as a pass.
3. **Real-phone check** — not possible from this environment; the user's phone test remains the final proof (per standing rules).
4. **Vercel dashboard READY field** for `dpl_2yfsM1gZuWoPzEkS4QrzWFw1Yh2P` — no API token in this environment; the deployment URL serving the fixed code is the verified fact instead.
5. **Live-browser UAT** — not run by this QA round (headless only); still owed for this phase, as is the phone test.
6. **The 15 s watchdog on a real silent session** — the watchdog was verified only as *not* firing after an error in the prior round; a genuinely silent 15 s session on a real device was not observed.

## Environment notes (for the record)

- QA scratch under `/home/hatch/pip-qa-phase4-fixround2/` (fresh drivers `harness.mjs`, `qa-fix.mjs`, `qa-regress.mjs`, `qa-edge.mjs`, `qa-audio.mjs`, debug scripts `dbg*.mjs`; JSON reports `qa-fix.json`, `qa-regress.json`, `qa-audio.json`, `qa-edge.json`; real downloads in `downloads/`; relay copies `relay.mjs`, `relay.log`, `relay2.log`, `relay3.log`, `relay4.log`). Builder scratch lives in `/home/hatch/pip-qa-phase4-builder/` (not used). Prior rounds' scratch lives in `/home/hatch/pip-qa-phase4/` and `/home/hatch/pip-qa-phase4-fixround/`.
- Headless Chrome: Playwright-bundled Chromium 159 (`~/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome`), driven over CDP with hand-written Node drivers using only the Node 24 built-in WebSocket. Transport: fresh local egress relays on ports 18201–18204 (same upstream proxy), one per probe run where needed, as the relay degraded per run (see O-4).
- A local `next start` build of the same commit (port 3100) was used **only** as a harness-diagnostic fallback while the egress path was down: it exposed the `innerText` and hydration-timing artefacts (O-5a–c) and confirmed F-1/F-3c behaviour locally. Every check counted in the tally above was executed live against the Preview URL after the relay recovered.
- **Raw check tally:** 107 behaviour checks across qa-fix, qa-regress, qa-audio, qa-edge (51 + 44 + 5 + 7); 107 pass, 0 fail on the final runs.

## Recommendation

**SHIP for Phase 4 (fix round) as a preview for the user's phone test** — hand the **new Preview URL** (https://pip-ai-reception-desk-95jwmio56-rtumma756.vercel.app) to live-browser UAT and the user's phone test (batched at the end of all phases per the standing rules). Do not give the user the old Preview URLs (`https://pip-ai-reception-desk-4glnl7afe-rtumma756.vercel.app` — Q4-1/Q4-2 build; `https://pip-ai-reception-desk-m7syen1ou-rtumma756.vercel.app` — pre-fix Phase 4) — they serve older builds. Production alias is untouched and needs no action.

## Open condition for the parent

Live-browser UAT on the new Preview (tap-through, not headless) plus the user's phone test in real Safari — the standing final proof for every phase. No further code work is owed by this fix round.
