# QA Report — PIP AI Reception Desk, Phase 4 (business side)

- **QA agent:** independent QA (did not build this phase). All checks below are my own fresh probes on the live Preview; builder claims were treated as unverified until re-tested. Fresh probe drivers written for this round (`q4-harness.mjs`, `q4a-core.mjs`, `q4a2-followup.mjs`, `q4b-profile-search-export.mjs`, `q4c-regress.mjs`, `q4c2-regress2.mjs`, `q4c3-regress3.mjs`, `q4c4-regress4.mjs` in `/home/hatch/pip-qa-phase4/` — raw CDP over the DevTools WebSocket, Node 24 built-in WebSocket only; no builder probe scripts used).
- **Date:** 2026-12-10, ~15:15–16:00 EST (Dec 10, 2026, 20:15–21:00 UTC)
- **Live Preview URL verified:** https://pip-ai-reception-desk-m7syen1ou-rtumma756.vercel.app (deployment `dpl_8Fib7CgRApx3qKGmyrimPNRVpTRf`)
- **Repo:** https://github.com/Rtumma756/pip-ai-reception-desk, branch `main`. Workspace HEAD at QA time: `c66bcd0` (Phase 4 commits `21ec662` + `c66bcd0`).
- **Prior QA reports (regression context only, not evidence):** `docs/QA-REPORT-PHASE3.md`, `docs/PHASE4.md` (builder verification: 61/61 local).

## Verdict: NO SHIP

Phase 4 itself is nearly all verified live — dashboard, ticket actions on Open/Resolved tickets, profile, search, and real-download export all pass (see §2–§7), and the full Phase 1–3 regression suite passes (see §8) with zero console errors and zero failed requests across every probe. But **two real Medium defects were found, both user-visible, both with a small fix**:

1. **Q4-1 — Cancelled tickets offer assign + notes, and the writes persist** (§10). The spec says, twice, that Cancelled tickets get "no actions at all" (`PHASE4.md` §2 and the "Cancelled is terminal" rule), and the detail view itself says "Cancelled — no further action" — while rendering a live assign dropdown and note form next to it. I assigned Dr. Lee and added a note to a Cancelled ticket through the UI; both persisted across reload.
2. **Q4-2 — After any recognition error, the mic button is dead until the 15 s watchdog fires** (§10). The error handler never clears the stale recognition ref, so `startSession` early-returns on every later tap: no new session, no new diagnosis event, the stale error stays on screen. A transient network blip kills voice input for the rest of the call (up to 15 s, then the watchdog recovers it — and swaps the message to a misleading timeout wording).

Fix Q4-1 and Q4-2, re-verify with fresh probes, and this Preview can go to live-browser UAT and the user's phone test. Until then it should not be handed over — both defects would surface in the phone test (a cancelled ticket that still takes assignments; a mic that stops responding after one flaky-network moment).

## Check tally

180 checks asserting correct behaviour across the seven probe runs (probe artifacts — my own bad expectations/selectors, each corrected and re-covered — are excluded from this count; see §11):

| Probe | Scope | Pass | Fail |
|---|---|---|---|
| q4a | Dashboard, ticket actions, live re-file, legacy ticket | 46 | 3 (Q4-1) |
| q4a2 | Follow-up: legacy "—" (corrected check), Cancelled note-write + persistence | 4 | 2 (Q4-1) |
| q4b | Profile, search matrix, real export downloads | 53 | 0 |
| q4c | Callback scheduling, stubbed voice core | 21 | 1 (Q4-2) |
| q4c2 | Post-error mic deadlock, voice picker, mute/pause, replay | 17 | 3 (Q4-2) |
| q4c3 | Run-it-again (corrected), Sam cancel, hero/labels, anchors, 390px, reduced motion | 22 | 0 |
| q4c4 | Unsupported browser, Sam reschedule | 8 | 0 |
| **Total** | | **171** | **9** |

The 9 fails decompose into exactly the two defects above: Q4-1 ×5, Q4-2 ×4. Raw JSON per probe: `/home/hatch/pip-qa-phase4/q4a.json`, `q4a2.json`, `q4b.json`, `q4c.json`, `q4c2.json`, `q4c3.json`, `q4c4.json`. Real downloaded export files: `/home/hatch/pip-qa-phase4/downloads/pip-tickets-2026-12-10.csv` (702 chars) and `.json`.

## Per-check results

### 1. Deployment identity, build + lint, production untouched — PASS
- **Preview returns HTTP 200** and serves the Phase 4 build: "Business dashboard", "Download CSV", "Maplewood Family Clinic" in the served page; `__pipExportCsv` / `__pipExportJson` / `__pipTickets` hooks present.
- **Build + lint (workspace copy, HEAD `c66bcd0`):** `npm run build` exit 0; `npm run lint` exit 0, 0 errors, 6 warnings — the same 6 pre-existing warnings as Phase 3 (four `no-img-element` on `app/page.tsx`, one unused var in `scripts/deploy-vercel.mjs`, one `exhaustive-deps`). No new warnings.
- **File sizes:** `app/demo.tsx` 84,974 bytes, `app/business.tsx` 19,163 bytes — both under the ~90 KB Vercel upload cap (spec text says 84,767 / 19,020; trivial drift, see §11).
- **Production alias untouched:** https://pip-ai-reception-desk-rtumma756.vercel.app returns 200 with 0 occurrences of "Business dashboard" and 0 of "Tap to speak" — still the pre-Phase-3 build. Nothing was merged or deployed by this QA round.
- **Not directly verified:** the Vercel dashboard `READY` state field for `dpl_8Fib7CgRApx3qKGmyrimPNRVpTRf` — no `VERCEL_TOKEN` in this environment. The material fact — this exact deployment URL serves the Phase 4 code — is verified above.

### 2. Dashboard — PASS (q4a)
- **Empty state:** stats all 0 (`Total calls 0, Open 0, Scheduled 0, Resolved 0, Cancelled 0`); both export buttons disabled; history empty-state text ("No calls yet — answer a call above…"); inbox empty-state text.
- **Abandoned call files nothing:** Answer, then reload without choosing — still 0 tickets.
- **Stats derive from the same ledger:** after Maya + Jordan full calls, Total 2 / Resolved 2; after a Sam decline, Total 3 / Open 1; after a Sam cancel, Total 4 / Cancelled 1 / Resolved 3. Every figure matched `__pipTickets()` after each step.
- **History newest-first:** `[PIP-1002, PIP-1001]` after Maya + Jordan; 4-ticket order verified after the cancel run.
- **Row fields:** Jordan row reads `PIP-1002 · Jordan Lee · New-patient booking · Confirmed — see you Thursday · Dec 10, 3:20 PM · Resolved` — caller, scenario, outcome, ticket number, time filed (not "—"), status pill all present. Assignee appears as "Assigned: Nurse Alex" once set.
- **Row navigation:** clicking the PIP-1003 history row opens that ticket's inbox detail (heading `Ticket PIP-1003 — Sam Rivera`, detail panel present).

### 3. Ticket actions — PASS except Q4-1 (q4a, q4a2)
- **Assign (all three staff):** Dr. Lee assigned mid-call to PIP-1001; Nurse Alex to the Open declined ticket; Priya — Reception to the Resolved Jordan ticket. Each showed in the detail view, the history row ("Assigned: …"), the live ticket panel (Dr. Lee, mid-call), and the export. **Unassigned clears it** (Jordan ticket back to no assignee).
- **Mark resolved:** declined Open ticket → Resolved 3 / Open 0; detail then shows the "Resolved" state with **no second Resolve button**, while assign + note form stay available. Resolved tickets keep assign + notes, per spec.
- **Add a note:** two notes on PIP-1003, oldest-first with timestamps, rendered in the detail list; empty draft disables the Add note button; notes persist across reload.
- **Persistence:** after reload, stats (Total 4 / Resolved 3 / Cancelled 1), Maya's assignee + note, and Sam's 2 notes all survive; every ticket has `createdAt`.
- **Cancelled tickets — FAIL (Q4-1):** no Resolve button and "Cancelled — no further action" are shown, but the assign select and the note form are also rendered and fully live — see §10.

### 4. Live re-file + known limitation (a) — PASS as documented (q4a)
- **Manual resolve mid-call is overwritten by the next beat, exactly as the spec documents:** PIP-1001 marked Resolved at beat 1 (stats briefly Resolved 1); clicking "Maya Patel" re-filed it as "Open — ticket created"; beat 3 re-filed it as "Scheduled"; the finished call is Resolved. Only the status is overwritten.
- **Assignee, notes, and filed time survive re-filing:** Dr. Lee + the mid-call note + the original `createdAt` (`2026-12-10T15:20:00.213Z`) survived both re-files unchanged.
- **Judgement:** acceptable as documented behaviour, with an observation (§11, O-1): the UI offers "Mark resolved" on a live ticket with no hint that the next caller reply will undo it. The spec calls this a deliberate rule, so it is not filed as a defect — but the silent undo is worth a one-line hint in the UI or a follow-up call by the user.

### 5. Business profile — PASS (q4b)
- **Defaults:** Maplewood Family Clinic + the default hours in the hero note, demo bar, and dashboard sub-line.
- **Save:** name "Riverside Health Centre", hours "Mon–Fri 8:00 a.m.–6:00 p.m.", services "Walk-ins / Flu shots" saved to `pip-profile-v1` and reflected in the hero note ("Simulated demo for Riverside Health Centre"), the demo bar, the incoming screen ("Answering for Riverside Health Centre"), the dashboard sub-line, and the service chips — and persisted across reload.
- **Empty name refused:** blank name → inline "Business name can't be empty.", saved profile untouched in storage, header still "Riverside Health Centre"; whitespace-only name refused the same way; still Riverside after reload.
- **Greeting deliberately unchanged:** the greeting line carries no business name (pre-recorded audio must match on-screen words) — confirmed by code review and by the profile save not touching the greeting. Not re-probed for audio (no speakers headless).

### 6. Search — PASS (q4b)
Inbox search matrix (3 tickets: Maya Resolved, Jordan Resolved, Sam Open), each count verified against the rendered list:
- "maya" → 1; "PIP-1002" → 1; "jordan" → 1; "thursday" → 2 (both slots); "confirmed" → 2 (both outcomes); "message taken" → 1; "voicemail" → 1 (note text); "thanks" → 1 (note text with quotes); "nurse alex" → 1 (assignee); "dr. lee" → 1 (assignee); "rebook" → 1; "new-patient" → 1; "cancel" → 1 (scenario "Reschedule / cancel" — correct per the spec's haystack, which includes scenario); "maya thursday" → 1 (every word must match); "PIP-1001 thursday" → 1.
- **No-results:** "maya friday" → 0, message names the query, Clear button present; Clear restores 3.
- **Combined with status filter:** Resolved + "thursday" → 2; Open + "thursday" → 0; Open + "sam" → 1; reset to All → 3.
- **Dashboard search (same matcher):** "sam" → "1 of 3"; "zzz-no-match" → no-results + "Clear search" link; Clear restores 3.

### 7. Export — PASS (q4b)
- **Real downloads captured** via CDP download behaviour (not just the generator hooks): `pip-tickets-2026-12-10.csv` (702 chars) and `pip-tickets-2026-12-10.json`, both byte-identical to `__pipExportCsv()` / `__pipExportJson()` output.
- **CSV:** exact header `Ticket,Caller,Scenario,Need,Status,Slot booked,Outcome,Callback time,Assigned to,Notes,Filed at`; header + 3 rows; Maya row carries "Dr. Lee" + the voicemail note; Jordan's note `Called, said "thanks" — confirmed` is correctly escaped (field quoted, quotes doubled: `"Called, said ""thanks"" — confirmed (Dec 10, 3:23 PM)"`); Sam's row shows "Unassigned" and an ISO `filedAt`.
- **JSON:** parses to 3 entries with the exact keys `ticket, caller, scenario, need, status, slot, outcome, callbackTime, assignee, notes, filedAt`; Sam's `assignee` is `null`, Maya's is "Dr. Lee", notes carry timestamps, every entry has `filedAt`.
- **Empty-state export disabled:** both buttons disabled with 0 tickets (verified in q4a and q4b).

### 8. Regression (Phases 1–3) — PASS except Q4-2 (q4c, q4c2, q4c3, q4c4)
- **Scenarios:** Maya full call, Jordan full call (Thursday 2:00 p.m.), Sam reschedule (Thursday 10:30 a.m., Resolved, "Confirmed — see you Thursday"), Sam cancel, Sam decline — all resolve to the expected statuses, slots, and outcomes.
- **Callback scheduling:** outcome entry (scheduler present, ≥ 3 slots, first pick shows "Callback scheduled —", filter Scheduled (1)); re-schedule from the same panel (new time, still 1 Scheduled, `callbackAt` updated in storage); declined-view entry (Scheduled (2)); inbox-detail entry (re-schedule from detail); persistence across reload (Scheduled (2), both `callbackAt` values survive); cancelled tickets never schedule (no scheduler on the cancel outcome or in the cancelled detail).
- **Stubbed voice (own fake `SpeechRecognition` + fake `getUserMedia`; a stub result is never reported as heard audio):** mic button present after Answer; no unsupported note when recognition exists; interim "I missed my" shows live as "Heard: …"; final "I missed my appointment" advances the beat; diagnostics hold `start-attempt`, `result-final`, `match`; no-match ("purple monkey dishwasher") keeps the beat, shows the retry invite, logs `no-match`, desktop keeps listening, tapping the mic stops it cleanly (label back to "Tap to speak"); network error → "No connection — check Wi-Fi or mobile data, then try again." + `error` logged; **blocked mic (clean, no prior error) → "Microphone is blocked — allow microphone access in your browser's site settings, then tap the mic again." + `mic-prime-failed` logged.** Blocked mic *after* an error is Q4-2 (§10).
- **Voice picker + mid-line switch:** the picker is buttons (`.voice-chip`), not a select — "Warm UK" selected mid-call (`aria-pressed`), call advances normally afterwards. (My first probe used a select control and crashed on it; corrected and re-verified.)
- **Mute/pause:** Pause → "Play voice"; Voice on → "Voice muted" → back to "Voice on".
- **Replay / Run it again:** "Replay call" starts a fresh call at beat 0 with no ticket filed yet; the replayed call files a new ticket (Total increments); "Run it again" starts a fresh *live* call at beat 0 (it calls `start()`, it does not return to the incoming screen — my first expectation was wrong; corrected and re-verified).
- **Inbox filters incl. Cancelled:** All / Open / Scheduled / Resolved / Cancelled counts correct; Cancelled filter lists 1; cancelled detail shows the transcript ("Please cancel it.").
- **Unsupported browser:** with `SpeechRecognition`/`webkitSpeechRecognition` deleted before load, the call screen shows "Voice input isn't available in this browser — tap a reply instead" (curly apostrophe), no mic button, and the chips still drive the call.
- **Hero strip, honest labels, anchors:** "Simulated — no real calls" and "Always free" present; hero note + states strip present; `#demo`, `#how-it-works`, `#states`, `#tickets`, `#dashboard` each land at top ≈ 80 px (scroll-margin clears the sticky nav).
- **390 px (device-metrics emulation, DSF 2):** `scrollWidth == clientWidth == 390` on load, in-call, and on the dashboard; a full Maya call completes at 390 px.
- **Reduced motion:** with `prefers-reduced-motion: reduce` emulated, the media query matches and the page loads clean.
- **Zero console errors / exceptions / failed requests** in every probe run.

## Defects found

| ID | Severity | Defect | Evidence (all live on the Preview) | Fix (suggested) |
|----|----------|--------|-------------------------------------|-----------------|
| Q4-1 | Medium | **Cancelled tickets offer assign + notes, and the writes persist** — contradicting the spec ("no actions at all", "Cancelled is terminal") and the on-screen "Cancelled — no further action" label. | q4a: Cancelled detail renders `.assign-select` + note textarea + enabled "Add note" (no Resolve button, terminal text present). Assigning Dr. Lee to PIP-1004 wrote `assignee: "Dr. Lee"`; q4a2: the assign survived reload, and a note added through the live form ("Note on cancelled ticket — should not be offered") persisted and rendered in the detail list. | Gate `TicketActions` for Cancelled tickets (render a read-only state instead of the assign select + note form), or make `assignTicket`/`addTicketNote` refuse Cancelled ids. Re-verify: Cancelled detail shows no assign select, no note form, no note write. |
| Q4-2 | Medium | **After any recognition error, the mic button is dead until the 15 s watchdog fires.** `onerror` sets `wantListening=false` and `listening=false` but never clears `recogRef`; the next `startSession` hits `if (recogRef.current) return` and silently does nothing — no `start-attempt` logged, no `getUserMedia` call, stale error stays on screen. | q4c: after a stubbed `network` error, tapping the mic with a denied `getUserMedia` never produced the "Microphone is blocked" message (diag tail stayed at `error/network` + `end`). q4c2 (clean reproduction): after the network error, a tap with a valid transcript logged **no** new `start-attempt` (2 → 2), the beat did not advance, and the stale network error stayed displayed. The 15 s watchdog then fired (`watchdog-15s`, `stop`), and only then did the mic work again (start-attempts 2 → 3, beat advanced). | In `onerror`, clear the recognition ref (e.g. call `stopListening` / set `recogRef.current = null`) so the next tap starts a fresh session; keep the plain-language error visible until the next attempt. Re-verify: error → immediate re-tap starts a session (new `start-attempt`, beat can advance, or the blocked-mic message appears when `getUserMedia` denies). |

No defects remain open besides Q4-1 and Q4-2. The known limitation (a) — a live call's next beat overwrites a manual Resolve — was re-verified live and behaves exactly as the spec documents (only status; assignee/notes/`createdAt` survive); see §4 and O-1.

## Observations (not defects)

1. **O-1 — Live-resolve undo is silent.** Marking a live ticket Resolved works, then the next caller reply silently reverts it to the beat-derived status (§4). Spec-documented, so not a defect — but a one-line hint ("status may change while the call is live") would stop a staff user from thinking the app lost their work. User's call.
2. **O-2 — Watchdog swaps the error message.** After a network error, the 15 s watchdog fires and replaces "No connection — check Wi-Fi…" with "Voice input timed out — no speech heard…" even though the cause was the network, not silence. Cosmetic-misleading; it falls out of the Q4-2 fix if the error path clears state promptly (the watchdog should not fire for a session that already errored).
3. **O-3 — Egress relay degraded mid-round (environment, not product).** The shared local relay on 127.0.0.1:18080 stopped serving this Preview host part-way through the round (curl via relay → 000, while the same host via the upstream egress proxy returned 200 in <1 s, and other hosts via the relay still worked). I ran fresh relay copies on ports 18081–18087 as transport only (same upstream proxy); each worked until it degraded the same way after a full Chrome run. No probe result depends on the relay beyond transport. The shared relay may need a restart by whoever owns it.
4. **O-4 — File-size drift vs the spec text.** `demo.tsx` is 84,974 bytes and `business.tsx` 19,163 bytes (spec says 84,767 / 19,020). Both are under the ~90 KB cap; the drift is immaterial.
5. **O-5 — "Run it again" starts a call, it doesn't go back.** The button calls `start()`: a fresh live call at beat 0. My first probe expected the incoming screen; corrected and re-verified. No product issue — noted so the next QA round doesn't repeat the wrong expectation.
6. **O-6 — Probe artifacts, documented so the numbers stay honest.** (a) q4a's first run failed the detail-heading check because at beat 1 the caller is legitimately "—" (`Ticket PIP-1001 — —`), and crashed on `setInput` for a textarea (the harness picked the input-element value setter); both fixed in the harness/probe and re-run. (b) q4a's legacy "—" check read the whole history row (which ends with the status pill, not the time); corrected to read the `<small>` line — "Missed appointment · Message taken · —". (c) q4b's "cancel" expectation (0) was wrong — the scenario name "Reschedule / cancel" legitimately matches; verified the matching ticket and corrected to 1. (d) q4c's voice-picker step used a `<select>` that doesn't exist (the picker is buttons); corrected in q4c2. (e) q4c4's unsupported-note check used a straight apostrophe against the curly one in the DOM; corrected and re-verified. (f) One `pkill -f` matched my own shell and killed that exec; the relays were restarted cleanly afterwards. No FAIL was waived — each has a named passing re-test.

## What I could NOT verify

1. **Real audible voice / real speech recognition** — headless Chrome has no speakers and no real microphone; no audio was heard anywhere. All recognition results here are stubbed transcripts; the matcher and the error-mapping paths are the only parts proven with real logic. Whether real speech is recognised on a real phone — iOS push-to-talk, interim text, the 15 s watchdog after audio playback (WebKit bug 321436), and the blocked-mic message on a real device — is decided only by the user's phone test in real Safari, batched at the end of all phases per the standing rules.
2. **iOS Safari behaviour** — push-to-talk, `recognition.start()` from a gesture only, and the watchdog after audio playback are untested on a real iPhone (headless Chrome reports a desktop UA, so every probe ran the desktop continuous branch). Recorded as not tested, not as a pass.
3. **Real-phone check** — not possible from this environment; the user's phone test remains the final proof (per standing rules).
4. **Vercel dashboard READY field** for `dpl_8Fib7CgRApx3qKGmyrimPNRVpTRf` — no API token in this environment; the deployment URL serving the Phase 4 code is the verified fact instead.
5. **Live-browser UAT** — not run by this QA round (headless only); still owed for this phase, as is the phone test.
6. **The 15 s watchdog on a real silent session** — triggered here only via the stubbed error path (§10, Q4-2 recovery); a genuinely silent 15 s session on a real device was not observed.

## Environment notes (for the record)

- QA scratch under `/home/hatch/pip-qa-phase4/` (fresh drivers `q4-harness.mjs`, `q4a-core.mjs`, `q4a2-followup.mjs`, `q4b-profile-search-export.mjs`, `q4c-regress.mjs`, `q4c2-regress2.mjs`, `q4c3-regress3.mjs`, `q4c4-regress4.mjs`, `q4dbg-replay.mjs`; JSON reports `q4a.json`, `q4a2.json`, `q4b.json`, `q4c.json`, `q4c2.json`, `q4c3.json`, `q4c4.json`; real downloads in `downloads/`; relay copies `relay-q4*.mjs`, all stopped at end of round). Builder scratch lives in `/home/hatch/pip-qa-phase4-builder/` (not used). Prior rounds' scratch lives in `/home/hatch/pip-qa-phase3/` etc.
- Headless Chrome: Playwright-bundled Chromium 159 (`~/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome`), driven over CDP with hand-written Node drivers using only the Node 24 built-in WebSocket. Transport: the prior rounds' local egress relay (port 18080) until it degraded for this host (see O-3), then fresh relay copies on ports 18081–18087 (same upstream egress proxy), one per probe run.
- **Raw check tally:** 180 behaviour checks across q4a–q4c4 (49 + 6 + 53 + 22 + 20 + 22 + 8); 171 pass, 9 fail — the 9 fails are Q4-1 ×5 and Q4-2 ×4, nothing else.

## Recommendation

**NO SHIP for Phase 4 as a preview for the user's phone test** — fix Q4-1 (Cancelled tickets must offer no actions) and Q4-2 (clear the stale recognition ref on error so the mic works on the next tap), re-verify both with fresh probes on a new Preview deployment, and then hand the **new Preview URL** to live-browser UAT and the user's phone test (batched at the end of all phases per the standing rules). Do not give the user the current Preview URL (`https://pip-ai-reception-desk-m7syen1ou-rtumma756.vercel.app`) for testing — both defects would surface there. Production alias is untouched and needs no action.
