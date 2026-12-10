# QA Report — PIP AI Reception Desk, Phase 4 fix round (Q4-1 + Q4-2)

- **QA agent:** independent re-QA (did not build this phase or the fix round). All checks below are my own fresh probes on the live new Preview; builder claims were treated as unverified until re-tested. Fresh probe drivers written for this round (`harness.mjs`, `qa1-q41.mjs`, `qa2-q42.mjs`, `qc1-business.mjs`, `qc2-regress.mjs` in `/home/hatch/pip-qa-phase4-fixround/` — raw CDP over the DevTools WebSocket, Node 24 built-in WebSocket only; no builder probe scripts used).
- **Date:** 2026-12-10, ~16:50–18:00 EST (Dec 10, 2026, 21:50–23:00 UTC)
- **Live Preview URL verified:** https://pip-ai-reception-desk-4glnl7afe-rtumma756.vercel.app (deployment `dpl_EQFtsX23fQeWxMq5gFbzUxZh2on5`)
- **Repo:** https://github.com/Rtumma756/pip-ai-reception-desk, branch `main`. Workspace HEAD at QA time: `7d6419b` (fix-round commits `4554015` + `7d6419b`).
- **Prior QA report (the defects under test):** `docs/QA-REPORT-PHASE4.md` — NO SHIP, 171/180 pass, two Medium defects Q4-1 and Q4-2.
- **Old Preview NOT tested:** https://pip-ai-reception-desk-m7syen1ou-rtumma756.vercel.app still serves the defective build; no probe in this round touched it, and it must not be handed to anyone.

## Verdict: SHIP

Both Medium defects from the prior round are fixed and verified live on the new Preview with the exact prior reproductions, and the full regression suite is green:

1. **Q4-1 — Cancelled tickets take no actions** (§3). The Cancelled detail renders zero write controls (no assign select, no note textarea, no Add note button, no Resolve button) — only "Cancelled — no further action" — and a note + assignee added while the ticket was Open stay visible read-only and survive reload. Open/Resolved tickets still offer assign + notes + resolve, and those writes persist.
2. **Q4-2 — Mic recovers after a recognition error** (§8). The exact prior failure (stubbed `network` error, then an immediate re-tap) now starts a fresh session (start-attempts 1 → 2), hears the stubbed result, and advances the beat; the error clears on the next attempt; no `watchdog-15s` event fires afterwards and the message is never swapped to timeout wording. The blocked-mic path after an error and the throwing-`start()` catch path both work too.

No new defects were found. Build + lint are green on a clean worktree at `7d6419b`; production alias is untouched. This Preview can go to live-browser UAT and the user's phone test (batched at the end of all phases per the standing rules).

## Check tally

172 checks asserting correct behaviour across the four probe runs (probe artifacts — my own bad expectations/selectors, each corrected and re-covered — are excluded from this count; see §10):

| Probe | Scope | Pass | Fail |
|---|---|---|---|
| qa1 | Q4-1: Cancelled actions, Open/Resolved still work, dashboard | 34 | 1 (transport, §10 O-3) |
| qa2 | Q4-2: error → immediate re-tap, blocked mic, throwing start() | 24 | 0 |
| qc1 | Business regression: dashboard, search, profile, real export downloads, callback scheduling | 70 | 1 (transport, §10 O-3) |
| qc2 | Phase 1–3 regression: stubbed voice core, picker, mute/pause, Replay/Run it again, reschedule, filters, hero/labels, anchors, 390px, reduced motion, unsupported browser | 42 | 0 |
| **Total** | | **170** | **2** |

The 2 fails are the same environment artifact in two runs: `net::ERR_TIMED_OUT` on document navigations through my local egress relay (the tunnel to the upstream proxy intermittently takes 60–90 s to establish; the page always loaded on retry and every behaviour check in those runs passed). They are not product failures — the final qc2 run on the same relay recorded zero failed requests. Raw JSON per probe: `/home/hatch/pip-qa-phase4-fixround/qa1.json`, `qa2.json`, `qc1.json`, `qc2.json`. Real downloaded export files: `/home/hatch/pip-qa-phase4-fixround/downloads/pip-tickets-2026-12-10.csv` (702 chars) and `.json`.

## Per-check results

### 1. Deployment identity, build + lint, production untouched — PASS
- **New Preview returns HTTP 200** and serves the Phase 4 fix build: "Business dashboard", "Download CSV", "Maplewood Family Clinic" in the served page; `__pipExportCsv` / `__pipExportJson` / `__pipTickets` hooks present.
- **Build + lint (clean worktree at `7d6419b`, `/home/hatch/pip-verify-worktree`, fresh `npm ci`):** `npm run build` exit 0; `npm run lint` exit 0, 0 errors, 6 warnings — the same 6 pre-existing warnings as Phase 3 (four `no-img-element` on `app/page.tsx`, one unused var in `scripts/deploy-vercel.mjs`, one `exhaustive-deps`). No new warnings.
- **File sizes:** `app/demo.tsx` 86,005 bytes, `app/business.tsx` 19,679 bytes — both under the ~90 KB Vercel upload cap.
- **Production alias untouched:** https://pip-ai-reception-desk-rtumma756.vercel.app returns 200 with 0 occurrences of "Business dashboard" and 0 of "Tap to speak" — still the pre-Phase-3 build. Nothing was merged or deployed by this QA round.
- **Not directly verified:** the Vercel dashboard `READY` state field for `dpl_EQFtsX23fQeWxMq5gFbzUxZh2on5` — no `VERCEL_TOKEN` in this environment. The material fact — this exact deployment URL serves the fixed Phase 4 code — is verified above and by the live behaviour below.

### 2. Fix verification, Q4-1 — PASS (qa1, 34 checks)
- **Cancelled detail has no write controls:** after a Sam cancel call, the PIP-1002 detail shows no assign select, no note textarea, no Add note button, and no Mark resolved button; the action area contains zero `select`/`textarea`/`button` elements — only the "Cancelled — no further action" line.
- **Pre-existing work survives, read-only:** a note ("Pre-cancel note — added while open") and assignee (Nurse Alex) added while the ticket was Open are still shown in the Cancelled detail, survive a reload unchanged, and the store still holds exactly that one note and that assignee. The export still carries the pre-existing note.
- **No write path is reachable:** the detail page contains no assign/note control anywhere for the Cancelled ticket, so no write can be attempted through the UI at all; the store is byte-identical across reload (assignee + 1 note only).
- **Defence-in-depth guard (code inspection, not a live call):** `assignTicket` and `addTicketNote` in `app/demo.tsx` refuse Cancelled ids (verified in the fix commit `4554015` diff and in the workspace files at HEAD). No page-reachable path invokes those handlers outside the removed UI, so the guard itself could not be exercised live — the UI-level fix is what was verified live, and it leaves nothing to invoke.
- **Open/Resolved tickets unchanged:** Resolved PIP-1001 offers assign + notes (no second Resolve button); assigning Dr. Lee and adding a note persist across reload. The Open declined ticket PIP-1003 offers assign + notes + resolve; assign (Priya — Reception) + note persist, manual resolve applies, and the newly Resolved ticket still offers assign + notes with no second Resolve button.
- **Dashboard counts:** Total 3 / Resolved 2 / Cancelled 1 / Open 0 after the three calls, matching `__pipTickets()`.

### 3. Fix verification, Q4-2 — PASS (qa2, 24 checks)
- **Exact prior failure, fixed:** stubbed `network` error → "No connection — check Wi-Fi or mobile data, then try again." + `error/network` in the diagnostics; the error stays visible until the next attempt; an immediate re-tap starts a fresh session (start-attempts 1 → 2), the stubbed result "I missed my appointment" is heard (`result-final` + `match`), the beat advances to the name prompt, and the error clears.
- **No watchdog event, no message swap:** after the recovered session, a 16 s wait produces no `watchdog-15s` diag event anywhere in the run, and the error is never swapped to the timeout wording (O-2 from the prior round is gone).
- **Blocked mic after an error (the q4c failure mode):** a second network error, then a tap with `getUserMedia` denying, reaches the blocked-mic path — "Microphone is blocked — allow microphone access in your browser's site settings, then tap the mic again." + `mic-prime-failed`/`NotAllowedError` logged, with a new start-attempt recorded.
- **Throwing `start()` (the catch path):** a stub whose `start()` throws shows "Voice input didn't start — tap a reply instead, or tap the mic to try again." + `start-failed` logged; the next tap starts a fresh session (start-attempts 5 → 6) and advances the beat.
- **Zero console errors / exceptions / failed requests** in this probe run.

### 4. Dashboard, ticket actions, search — PASS (qc1)
- **Empty state:** stats all 0, both export buttons disabled, history empty-state text.
- **Dashboard:** after Maya + Jordan full calls and a Sam decline, Total 3 / Resolved 2 / Open 1; history newest-first `[PIP-1003, PIP-1002, PIP-1001]`; Jordan row carries caller, scenario, outcome, and time filed; clicking a history row opens that ticket's inbox detail.
- **Assign + notes:** Dr. Lee + voicemail note on Maya; Nurse Alex + a comma-and-quote note on Jordan — both stored.
- **Search matrix (inbox, 3 tickets):** "maya" → 1; "PIP-1002" → 1; "jordan" → 1; "thursday" → 2; "confirmed" → 2; "message taken" → 1; "voicemail" → 1 (note text); "thanks" → 1 (note text with quotes); "nurse alex" → 1; "dr. lee" → 1; "maya thursday" → 1; "PIP-1001 thursday" → 1; "rebook" → 1; "new-patient" → 1; "cancel" → 1 (scenario "Reschedule / cancel"). No-match "maya friday" → 0 with the query named and a Clear button; Clear restores 3. Combined with the status filter: Resolved + "thursday" → 2; Open + "thursday" → 0; Open + "sam" → 1.
- **Dashboard search:** "sam" → "1 of 3"; "zzz-no-match" → no-results + "Clear search" link; Clear restores 3.

### 5. Business profile — PASS (qc1)
- **Save + reflection:** name "Riverside Health Centre", hours "Mon–Fri 8:00 a.m.–6:00 p.m.", services "Walk-ins / Flu shots" saved to `pip-profile-v1` and reflected in the hero note, demo bar, incoming screen ("Answering for Riverside Health Centre"), dashboard sub-line, and service chips — and persisted across reload.
- **Empty name refused:** blank name → inline "Business name can't be empty.", saved profile untouched in storage, header still "Riverside Health Centre"; whitespace-only name refused the same way; still Riverside after reload.

### 6. Export — PASS (qc1)
- **Real downloads captured** via CDP download behaviour (not just the generator hooks): `pip-tickets-2026-12-10.csv` (702 chars) and `pip-tickets-2026-12-10.json`, both byte-identical to `__pipExportCsv()` / `__pipExportJson()` output.
- **CSV:** exact header `Ticket,Caller,Scenario,Need,Status,Slot booked,Outcome,Callback time,Assigned to,Notes,Filed at`; header + 3 rows; Maya row carries "Dr. Lee" + the voicemail note; Jordan's note is correctly escaped (field quoted, quotes doubled); Sam's row shows "Unassigned" and an ISO `filedAt`.
- **JSON:** parses to 3 entries with the exact keys `ticket, caller, scenario, need, status, slot, outcome, callbackTime, assignee, notes, filedAt`; Sam's `assignee` is `null`, Maya's is "Dr. Lee", notes carry timestamps, every entry has `filedAt`.
- **Empty-state export disabled:** both buttons disabled with 0 tickets.

### 7. Callback scheduling — PASS (qc1)
- **Outcome entry:** fresh Maya call → scheduler present with ≥ 3 slots; first pick shows "Callback scheduled —"; filter Scheduled (1); re-schedule from the same panel (new time, still 1 Scheduled, `callbackAt` updated in storage).
- **Declined-view entry:** decline → scheduler present; scheduling gives filter Scheduled (2).
- **Inbox-detail entry:** detail scheduler present for the Scheduled ticket; re-schedule from detail shows the new time.
- **Persistence:** Scheduled (2) and both `callbackAt` values survive reload.
- **Cancelled tickets never schedule:** no scheduler on the cancel outcome or in the cancelled detail; cancelled detail shows the transcript ("Please cancel it.").

### 8. Regression (Phases 1–3) — PASS (qc2, 42 checks)
- **Stubbed voice core (own fake `SpeechRecognition` + fake `getUserMedia`; a stub result is never reported as heard audio):** mic button present after Answer; no unsupported note when recognition exists; interim "I missed my" shows live as "Heard: …"; final "I missed my appointment" advances the beat; diagnostics hold `start-attempt`, `result-final`, `match`; no-match ("purple monkey dishwasher") keeps the beat, shows the retry invite, logs `no-match`; desktop keeps listening after a no-match; tapping the "Listening" mic stops it cleanly (label back to "Tap to speak").
- **Voice picker + mid-line switch:** "Warm UK" selected mid-call (`aria-pressed`), call advances normally afterwards.
- **Mute/pause:** Pause → "Play voice"; Voice on → "Voice muted" → back to "Voice on".
- **Replay / Run it again:** "Replay call" starts a fresh call at beat 0 with no ticket filed yet; the replayed call files a new ticket (Total 2); "Run it again" starts a fresh *live* call at beat 0 (it does not return to the incoming screen).
- **Sam reschedule:** "Move it to Thursday morning" → Resolved, slot "Thursday at 10:30 a.m.", outcome "Confirmed — see you Thursday".
- **Inbox filters incl. Cancelled:** All (3) / Resolved (3) / Cancelled (0) counts correct; 3 tickets survive reload, all with `createdAt`.
- **Unsupported browser:** with `SpeechRecognition`/`webkitSpeechRecognition` deleted before load, the call screen shows "Voice input isn't available in this browser — tap a reply instead" (curly apostrophe), no mic button, and the chips still drive the call.
- **Hero strip, honest labels, anchors:** "Simulated — no real calls" and "Always free" present; hero note + states strip present; `#demo`, `#how-it-works`, `#states`, `#tickets`, `#dashboard` each land at top ≈ 80 px (scroll-margin clears the sticky nav).
- **390 px (device-metrics emulation, DSF 2):** `scrollWidth == clientWidth == 390` on load, in-call, and on the dashboard; a full Maya call completes at 390 px.
- **Reduced motion:** with `prefers-reduced-motion: reduce` emulated, the media query matches and the page loads clean.
- **Zero console errors / exceptions / failed requests** in the final qc2 run (both the main and the unsupported-browser Chrome).

## Defects found

None. Both prior Medium defects (Q4-1, Q4-2) are verified fixed (§2–§3), and no new defect surfaced in the regression suite. The known limitation (a) from the prior round — a live call's next beat overwrites a manual Resolve — was not re-probed this round (unchanged code, documented behaviour); see O-1.

## Observations (not defects)

1. **O-1 — Live-resolve undo is silent (carried from the prior round).** Marking a live ticket Resolved works, then the next caller reply silently reverts it to the beat-derived status. Spec-documented, so not a defect — but a one-line hint would stop a staff user from thinking the app lost their work. User's call.
2. **O-2 — Watchdog message swap is gone.** The prior round's cosmetic-misleading swap (network error replaced by timeout wording after 15 s) no longer occurs: no `watchdog-15s` event fired anywhere in the Q4-2 probe, including a 16 s wait after the recovered session. Closed by the fix.
3. **O-3 — Egress relay degraded repeatedly (environment, not product).** The local no-auth CONNECT relay to the egress proxy intermittently takes 60–90 s to establish a tunnel (hundreds of stale FIN-WAIT-2 sockets system-wide; the proxy itself answers direct curls with 200). Effects in this round: the qa1 clean re-run took ~3 min and recorded 3 timed-out document navigations; qc1 took ~9 min and recorded 13; one C2 startup failed outright on a 60 s load timeout before the relay recovered. Every timed-out navigation was retried and the page loaded; no probe result depends on the relay beyond transport. `/tmp` was also found 100% full (512 MB tmpfs) during the round — my own finished probe profiles were removed to free 82 MB; the 374 MB `/tmp/pt3-worktree` belongs to another worker and was left alone. The shared relay / tmpfs pressure may need a restart or cleanup by whoever owns them.
4. **O-4 — Clicking an already-selected ticket row closes its detail (new observation).** Re-clicking the selected inbox row toggles the detail panel closed (verified explicitly: detail open → re-click → detail gone → click again → re-opens). This is what made the first qa1 run's pre-reload Cancelled-detail checks read a closed panel; the corrected probe re-opens before asserting and everything passes. Plausible intended toggle behaviour, not a defect — noted so the next QA round doesn't repeat the wrong expectation.
5. **O-5 — File-size drift vs the spec text.** `demo.tsx` is 86,005 bytes and `business.tsx` 19,679 bytes (spec text says 86,005 / 19,679 for the fix round — matches; both under the ~90 KB cap).
6. **O-6 — Probe artifacts, documented so the numbers stay honest.** (a) qa1's first run failed the mid-call "Open" check because the live status string is "Open — ticket created", not "Open"; corrected to a prefix match. (b) qa1's first run re-used a Chrome profile from its own earlier run, so stale tickets from run 1 polluted run 2; the clean re-run uses a fresh profile. (c) qa1's first run clicked an already-selected row and read a closed detail panel (see O-4); corrected to check-before-click. (d) qc1's first run failed at startup when the relay was at its slowest (hook waitFor timed out); retried on a fresh relay. (e) qc2's first run checked the interim text at 700 ms, after the final result had already cleared it; corrected to poll from 150 ms. (f) qc2's first run clicked "Tap to speak" to stop a still-listening mic — the label while listening is "Listening"; corrected. (g) qc2's first run clicked the "Reschedule / cancel" scenario card while a live call was in progress; a fresh page load is needed first (same as the prior round's q4c3). (h) qc2's unsupported-browser check used a straight apostrophe against the curly one in the DOM; corrected and re-verified. No FAIL was waived — each has a named passing re-test.

## What I could NOT verify

1. **Real audible voice / real speech recognition** — headless Chrome has no speakers and no real microphone; no audio was heard anywhere. All recognition results here are stubbed transcripts; the matcher and the error-mapping paths are the only parts proven with real logic. Whether real speech is recognised on a real phone — iOS push-to-talk, interim text, the 15 s watchdog after audio playback (WebKit bug 321436), and the blocked-mic message on a real device — is decided only by the user's phone test in real Safari, batched at the end of all phases per the standing rules.
2. **iOS Safari behaviour** — push-to-talk, `recognition.start()` from a gesture only, and the watchdog after audio playback are untested on a real iPhone (headless Chrome reports a desktop UA, so every probe ran the desktop continuous branch). Recorded as not tested, not as a pass.
3. **Real-phone check** — not possible from this environment; the user's phone test remains the final proof (per standing rules).
4. **Vercel dashboard READY field** for `dpl_EQFtsX23fQeWxMq5gFbzUxZh2on5` — no API token in this environment; the deployment URL serving the fixed Phase 4 code is the verified fact instead.
5. **Live-browser UAT** — not run by this QA round (headless only); still owed for this phase, as is the phone test.
6. **The 15 s watchdog on a real silent session** — the watchdog was verified only as *not* firing after an error and after a recovered session; a genuinely silent 15 s session on a real device was not observed.
7. **The Q4-1 defence-in-depth guards as live calls** — `assignTicket`/`addTicketNote` refuse Cancelled ids in code (commit `4554015`), but no page-reachable path invokes them outside the removed UI, so the guards were verified by code inspection, not by a live write attempt. The live-verified fact is that no write control exists for a Cancelled ticket and the store stays untouched.

## Environment notes (for the record)

- QA scratch under `/home/hatch/pip-qa-phase4-fixround/` (fresh drivers `harness.mjs`, `qa1-q41.mjs`, `qa2-q42.mjs`, `qc1-business.mjs`, `qc2-regress.mjs`, diagnostics `dbg.mjs`, `dbg-nostub.mjs`, `dbg-unsupported.mjs`; JSON reports `qa1.json`, `qa2.json`, `qc1.json`, `qc2.json`; real downloads in `downloads/`; relay copies `relay.mjs`, `relay.log`, `relay2.log`, `relay3.log`, `relay4.log`). Builder scratch lives in `/home/hatch/pip-qa-phase4-builder/` (not used). Prior rounds' scratch lives in `/home/hatch/pip-qa-phase4/`.
- Clean-worktree build + lint: `/home/hatch/pip-verify-worktree` (detached HEAD `7d6419b`, fresh `npm ci`).
- Headless Chrome: Playwright-bundled Chromium 159 (`~/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome`), driven over CDP with hand-written Node drivers using only the Node 24 built-in WebSocket. Transport: fresh local egress relays on ports 18101–18104 (same upstream proxy), one per probe run where needed, as the relay degraded per run (see O-3).
- **Raw check tally:** 172 behaviour checks across qa1–qc2 (35 + 24 + 71 + 42); 170 pass, 2 fail — both fails are the relay transport artifact in §10 O-3, not product failures.

## Recommendation

**SHIP for Phase 4 (fix round) as a preview for the user's phone test** — hand the **new Preview URL** (https://pip-ai-reception-desk-4glnl7afe-rtumma756.vercel.app) to live-browser UAT and the user's phone test (batched at the end of all phases per the standing rules). Do not give the user the old Preview URL (`https://pip-ai-reception-desk-m7syen1ou-rtumma756.vercel.app`) — it still serves the defective build. Production alias is untouched and needs no action.
