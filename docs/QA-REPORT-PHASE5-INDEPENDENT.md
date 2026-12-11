# QA Report — PIP AI Reception Desk, Phase 5 (final) — INDEPENDENT re-verification

- **QA agent:** a separate, independent QA subagent (depth 1). I did not build this code. All checks below are my own fresh probes, written for this round from `docs/PHASE5.md` and the Phase 1–4 spec/docs; the builder's and the prior QA's claims were treated as unverified until re-tested. Fresh probe drivers for this round (`harness.mjs`, `ind-a.mjs`, `ind-b.mjs`, `ind-b2.mjs`, `ind-c.mjs`, `ind-c2.mjs`, `ind-c3.mjs`, `ind-c4.mjs`, `ind-c4-local.mjs`, `ind-final.mjs`, plus debug scripts `dbg*.mjs`) live in `/home/hatch/pip-qa-p5-ind/` — raw CDP over the DevTools WebSocket, Node 24 built-in WebSocket only. **I never ran or reused any script from `/home/hatch/pip-qa-phase5/` or `/home/hatch/pip-qa-phase5-builder/`.** I read `docs/PHASE5.md` and `docs/QA-REPORT-PHASE5.md` for scope only, and read the app source (`app/tour.tsx`, `app/share.tsx`, `app/demo.tsx`, `app/business.tsx`) to know selectors and expected behaviour — that is reading the code under test, not reusing evidence.
- **Separation note (read first):** this re-verification exists because the Phase 5 build agent also ran its own QA in the same session (depth limit prevented spawning a separate QA agent), which weakens the standing independent-QA rule. This report is the truly independent pass: separate agent, separate scratch directory, separate drivers, and every first-run FAIL investigated to root cause (probe artefact vs product defect vs environment) with a named passing re-run before it counts.
- **Date:** 2026-12-10, ~20:35–22:00 EST (Dec 11, 2026, 01:35–03:00 UTC)
- **Live Production URL verified:** https://pip-ai-reception-desk-rtumma756.vercel.app (deployment `dpl_AqZ5ZKb2KexGgDiDxDo8MPAXoCLL`, commit `cee9928`; workspace HEAD at QA time `07774a6`, a merge-record commit on top of `cee9928` with an identical tree)
- **Repo:** https://github.com/Rtumma756/pip-ai-reception-desk, branch `main`. Workspace HEAD at QA time: `07774a6`.
- **Findings under test:** the six Phase 5 items in `docs/PHASE5.md` — (1) first-visit onboarding tour, (2) shareable demo link, (3) accessibility pass, (4) re-file hint (Phase 4 QA O-1), (5) clear-search on clear (Phase 4 UAT cosmetic), (6) everything stays in-browser / simulated / free / honestly labelled — plus the full Phase 1–4 regression suite.

## Verdict: SHIP

All six Phase 5 items are built and verified **live on production**, and the full Phase 1–4 regression suite is green:

1. **Tour** (§2). Auto-opens on first visit, 3 steps with dots/Back/Next/Skip/×/Escape/click-outside, seen flag written on every close path, absent on repeat visit, "Take the tour" re-opens at step 1, focus enters the dialog and returns to the opener, Tab trapped inside, fits 390 px.
2. **Share** (§3). Copies the exact URL `https://pip-ai-reception-desk-rtumma756.vercel.app/?fresh=1#demo` (verified by real clipboard read-back); the shared link strips `?fresh=1` and lands on the incoming-call picker; a seen visitor gets no tour on the shared link.
3. **Accessibility** (§4). Tab moves through controls in order with a 2 px teal outline on every stop; tour dialog is labelled, focus-trapped, Escape-closable; every visible button has an accessible name; reduced motion hides both GIFs (posters show) and stops the waveform, live-dot pulse, and fade-in.
4. **Re-file hint** (§5). Inbox Mark resolved while the call is live → live panel Resolved + the hint visible; next reply re-files the beat-derived status and the hint disappears. The re-file rule itself is unchanged.
5. **Clear search** (§6). "Clear saved tickets" empties the inbox search box AND the dashboard history search box, zeroes the store, and returns the picker.
6. **Regression** (§7–§8). Jordan + Sam reschedule + Sam cancel + Decline, filters, ticket actions, callback scheduling from the real clock, dashboard, real CSV/JSON downloads byte-identical to the export hooks, profile save + empty-name refusal, persistence across reload, matcher matrix, stubbed recognition (interim/final/no-match), voice-switch exactly-once playback, mute/pause, Replay, unsupported-browser path (verified by removing the API pre-load — see O-6), 390 px zero overflow — all green, zero console errors, zero page exceptions, zero failed local requests in every clean final run.

No product defects were found. Build + lint are green at HEAD; the production app chunk is byte-identical to a clean local build of the same commit (§1). This build is cleared for live-browser UAT and the user's phone test (batched at the end of all phases per the standing rules). Production already serves it — no merge action is owed by QA.

## Check tally

140 unique checks asserting correct behaviour across the probe runs (all final runs live on production; probe artefacts — my own wrong expectations/selectors/timing, each corrected and re-covered — are excluded from the unique count; environment failures are listed separately; see §9):

| Probe | Scope | Pass | Fail |
|---|---|---|---|
| ind-a (A) | Tour, share, hint, clear-search, keyboard, a11y, reduced motion, hygiene | 62 | 0 |
| ind-b + ind-b2 (B) | Phase 1–4 regression: scenarios, filters, actions, dashboard, real export downloads, profile, persistence | 34 | 0 |
| ind-c / ind-c2 / ind-c3 / ind-c4-local (C) | Voice, matcher, audio, stubbed recognition, unsupported, 390 px, hygiene | 36 | 2* |
| ind-final (F) | Clean end-to-end hygiene re-evidence on live PROD | 6 | 0 |
| **Total** | | **138** | **2*** |

\* The 2 recorded FAILs (C22h, C30h) are both `net::ERR_TIMED_OUT` on page navigation attempts during egress-proxy outages — transport failures, not product failures. Every in-page hygiene signal (console errors, page exceptions, failed local requests) was zero in those runs, and the clean final probe (F04–F06, 6/6) re-evidences hygiene on live production with zero failures of any kind. No FAIL was waived (§9).

Raw JSON per probe: `/home/hatch/pip-qa-p5-ind/ind-a.json`, `ind-b.json`, `ind-b2.json`, `ind-final.json`, `ind-c4-local.json` (ind-c, ind-c2, ind-c3 crashed mid-run on egress outages before writing JSON; their per-check output is quoted in §9). Real downloaded export files: `/home/hatch/pip-qa-p5-ind/downloads/pip-tickets-2026-12-10.csv` (863 bytes) and `.json` (1,616 bytes).

## Per-check results

### 1. Deployment identity, build + lint — PASS
- **Production returns HTTP 200** (20,553 bytes) and serves the Phase 5 build: "Take the tour" and "Share this demo" in the served HTML; "pip-tour-seen-v1" and "ticket-hint" present in the served app chunk (`0cypb3ezp6b0a.js`).
- **Production HTML md5 `cb3261e3ac04d28b5f4021689964b5ab`** — identical to the Phase 5 Preview HTML md5 cited in the prior report.
- **Production app chunk is byte-identical to a clean build of HEAD:** served `0cypb3ezp6b0a.js` md5 `ecd4e1415b3863c7fefe128e94e446bf` == local `.next` app chunk md5 (`cmp` clean). The local chunk file carries a different generated name (`2q_2k8jlxnpa_.js`); the content is byte-identical.
- **Build + lint (workspace at `07774a6`):** `npm run build` exit 0; `npm run lint` exit 0, 0 errors, 6 warnings — the same 6 pre-existing warnings as Phase 3/4 (four `no-img-element` on `app/page.tsx`, one `exhaustive-deps` in `app/demo.tsx`, one unused var in `scripts/deploy-vercel.mjs`). No new warnings.
- **File sizes:** `app/demo.tsx` 91,818 bytes — under the 92,160-byte single-file upload cap, but only 342 bytes under it. The next change that grows it needs another split (see O-1).
- **Not directly verified:** the Vercel dashboard `READY` state field for `dpl_AqZ5ZKb2KexGgDiDxDo8MPAXoCLL` — no `VERCEL_TOKEN` in this environment. The material fact — the production alias serves the Phase 5 build, byte-identical to a clean build of the reviewed commit — is verified above and by the live behaviour below.

### 2. Tour — PASS (ind-a, A01–A30 + A22b)
- **First visit:** fresh profile → overlay present, `role="dialog"` + `aria-modal="true"` + `aria-labelledby="tour-title"` + `aria-describedby="tour-line"`, step 1 "Answer a call" with the one-line value statement, Skip visible, close button `aria-label="Close tour"`, 3 dots each labelled "Go to step N: …" with `aria-current="step"` on dot 1, no horizontal overflow, focus inside the dialog on open (active element is the tour card).
- **Steps:** each step has its own tint (`tour-tint-1/2/3`) + inline-SVG visual; step 2 "PIP files a ticket", step 3 "Find it in the inbox"; last CTA reads "Try the demo" (not a bare "Continue"); fine print "Simulated demo — no real calls, synthetic data only."
- **Navigation:** Next → step 2, Back → step 1, dot 3 jumps to step 3.
- **Focus trap:** Tab from the last focusable (Skip tour) wraps to the first (close button); Shift+Tab from the first wraps to the last.
- **Close paths (all write the seen flag):** Escape closes + `pip-tour-seen-v1 === "1"` + focus returns to the previously focused element (body on auto-open; "Take the tour" when opened from it — A22b); reload → tour absent; "Take the tour" re-opens at step 1; Skip closes; click-outside closes; "Try the demo" (Done) closes.

### 3. Shareable demo link — PASS (ind-a, A31–A37)
- **Copy:** "Share this demo" in the demo bar, `aria-label="Share this demo — copy link"`; a real mouse click → button reads "Link copied" + status "Link copied — it opens the demo fresh." (`role="status"`); **clipboard read-back holds exactly** `https://pip-ai-reception-desk-rtumma756.vercel.app/?fresh=1#demo`.
- **Shared link:** opening `/?fresh=1#demo` strips `?fresh=1` from the address bar (leaving `#demo`) and lands on the incoming-call picker ("Answer the call" present); a seen visitor gets no tour on the shared link.

### 4. Accessibility — PASS (ind-a A51–A58)
- **Keyboard:** 8 Tab stops from the top of the page (brand → How it works → PIP's moods → See it in action → Tickets → Dashboard → Try the demo → Try the demo), every stop showing a `2px solid rgb(94, 234, 212)` outline. No div-buttons anywhere on the page; all controls are native buttons/inputs/selects.
- **Names:** every visible button on the page has an accessible name (text or aria-label) — zero unnamed buttons.
- **Reduced motion** (emulated `prefers-reduced-motion: reduce`): media query matches; mascot GIF `display: none` with the poster visible; the reduced-motion CSS collapses animations to 0.01 ms; waveform bars `animation: none` during a call.

### 5. Re-file hint — PASS (ind-a, A38–A43)
- Maya call to beat 1 (ticket PIP-1001 filed) → inbox detail → "Mark resolved" while the call is still live → live panel shows Resolved **and the hint appears** ("Changed from the inbox — while this call is still live, the next reply re-files the ticket with the call's status.", `role="status"`).
- Next reply ("Maya Patel") → panel re-files to the beat-derived "Open — ticket created" (**the re-file rule is unchanged**), hint gone; the call then completes to Resolved.

### 6. Clear-search on clear — PASS (ind-a, A44–A50)
- Inbox search "maya" filters; dashboard history search "maya" accepts the query; "Clear saved tickets" → **both search boxes empty**, store zeroed, picker returns immediately.

### 7. Regression, scenarios / inbox / dashboard / search / export / profile — PASS (ind-b 29/34 first run + ind-b2 10/10 re-evidence)
- **Jordan full call** → Resolved, slot "Thursday at 10:30 a.m.", outcome "Confirmed — see you Thursday".
- **Callback scheduling:** first slot chip ("Tomorrow · Fri, Dec 11 · 10:00 AM (morning)") moves Jordan's ticket to Scheduled with the real callback time; "Callback scheduled — …" status text shown.
- **Sam reschedule** → Resolved, "Thursday at 2:00 p.m."; **Sam cancel** → Cancelled, slot "Cancelled (was Friday at 11:00 a.m.)", outcome "Cancelled — confirmation sent"; cancelled detail has no actions at all ("Cancelled — no further action", no assign select, no note form, no scheduler).
- **Decline after a completed call files a fresh ticket** (PIP-1004 "Open — message taken"); Sam's Cancelled PIP-1003 untouched.
- **Filters:** All (4) / Open (1) / Scheduled (1) / Resolved (1) / Cancelled (1); Cancelled filter lists only PIP-1003, Resolved lists PIP-1002 + PIP-1004, Scheduled lists only PIP-1001, Open is empty after all resolve, All lists all 4 (re-evidenced in ind-b2).
- **Ticket actions:** assign "Dr. Lee" persists; a comma-and-quote note persists (`Called back, said "thanks", will confirm`); "Note saved." status shown; Mark resolved works; a Resolved ticket keeps assign + notes and shows no second Resolve button.
- **Dashboard:** stats Total calls 4 / Open 0 / Scheduled 1 / Resolved 2 / Cancelled 1; history newest-first (PIP-1004 first); history row carries assignee.
- **Export — real downloads captured** via CDP download behaviour: `pip-tickets-2026-12-10.csv` (863 bytes) and `.json` (1,616 bytes), both byte-identical to `__pipExportCsv()` / `__pipExportJson()` output. CSV: exact header, header + 4 rows, declined row carries "Dr. Lee" and the note correctly escaped (quotes doubled, with the "(Dec 10, 9:02 PM)" timestamp suffix). JSON: parses to 4 entries keyed by `ticket`; declined entry has `assignee` "Dr. Lee" and 1 note.
- **Profile:** save "Riverside Health Centre" reflects in the demo bar + dashboard; an empty name is refused inline and the field reverts to the saved name.
- **Persistence:** 4 tickets (assignee + note intact), profile name, and dashboard counts survive reload. "Clear saved tickets" zeroes the store.

### 8. Regression, voice / matcher / audio / unsupported / 390 px — PASS (ind-c, ind-c2, ind-c3, ind-c4-local)
- **Matcher matrix** (via `__pipMatchSpeech`): beat 0 "I missed my appointment" → chip, "I need to rebook" → chip, gibberish → null, empty → null; beat 2 "Thursday" alone → null, "Thursday morning" → "Thursday morning works", "sooner" → "I need something sooner".
- **Callback slots** from the real clock: tomorrow's 10:00 AM / 2:00 PM / 4:00 PM with true dates (Fri, Dec 11).
- **Audio** (first-run C09 was a probe artefact, re-probed green — see §9): with a real mouse click (user gesture) and cache-warmed files, the greeting plays (`play()` called for `warm-us/b0.mp3`) through to no "Voice unavailable" note; a Warm UK switch re-plays the switched line exactly once — one `play()` call for `/voices/warm-uk/b0.mp3` and exactly one network request for that file.
- **Mute/pause:** "Voice muted" → "Voice on" → back; "Pause voice" → "Play voice" → back. "Run it again" restarts at beat 0 with no new ticket filed.
- **Stubbed recognition** (own fake `SpeechRecognition` + fake `getUserMedia`; a stub result is never reported as heard audio): mic starts a session; interim "I missed my" shows live as "Heard: …"; final advances the beat; diagnostics hold `result-final` + `match`; no-match ("purple monkey dishwasher", fired on a fresh session) keeps the beat and shows the plain-language retry invite `Heard "purple monkey dishwasher" — that didn't match any reply. Try again, or tap a reply.` plus a `no-match` diagnostic entry.
- **Unsupported browser:** this headless Chromium 159 **does** expose `SpeechRecognition`/`webkitSpeechRecognition` (see O-6), so the unsupported path cannot trigger here unmodified. I verified it by removing both APIs pre-load (simulating an old browser): the call screen shows "Voice input isn’t available in this browser — tap a reply instead", no mic button, and the chips drive a full Maya call to completion (Resolved, Thursday at 10:30 a.m.).
- **390 px (device-metrics emulation, DSF 2, live production):** `scrollWidth == clientWidth == 390` on load, in the tour (card 358 px, left 16 / right 374), in-call, and on the dashboard; 5 stat cards legible, no clipping.
- **Hygiene:** zero console errors, zero page exceptions, zero failed local requests in every clean final run (ind-a A59–A61, ind-b B32–B34, ind-b2, ind-c3 C25h, ind-final F04–F06). The two recorded hygiene FAILs are egress-proxy timeouts on navigation attempts, re-evidenced clean (see §9).

## Defects found

None. All six Phase 5 items are verified working, and no new defect surfaced in the regression suite.

## Observations (not defects)

1. **O-1 — `app/demo.tsx` is 342 bytes under the upload cap.** 91,818 / 92,160 bytes. The next change that grows it needs another split like Phase 4's `business.tsx` split. The tour and share button already live in their own files for exactly this reason.
2. **O-2 — Egress proxy degraded repeatedly and for long stretches (environment, not product).** The sandbox has no direct internet; headless Chrome reaches production through a local CONNECT relay to the egress proxy, and direct `curl` uses the same proxy. During this round the proxy went down repeatedly — all external HTTPS timing out, including `example.com` and direct `curl` to production (one outage lasted 25+ minutes; TCP to the proxy host:3128 stayed open while CONNECT/TLS stalled). Three probe runs died mid-run on it (ind-c at the stub tab, ind-c3 at the 390 px load, ind-c4's first attempt); every affected check was re-run green once the proxy recovered. No result in this report depends on the proxy beyond transport. The proxy also MITMs TLS with its own CA — Chrome needed `--ignore-certificate-errors` (curl trusts the CA via the system bundle; the product's own cert is fine).
3. **O-3 — Audio loads superseded by the next line show as `canceled`.** Carried from the Phase 4 QA report: clicking reply chips quickly starts a new line while the previous mp3 is still downloading, so the previous request is aborted. That is the generation-guard design (one line at a time), not a failed asset: no error, no 4xx/5xx anywhere in any run. The harness excludes `canceled` loads from the failure counts.
4. **O-4 — The 5 s audio load timeout vs a slow relay.** The app gives a line 5 s to first audio, then honestly falls back ("Voice unavailable in this browser — showing text + waveform"). Through the degraded relay, first byte for a 32 KB mp3 took ~9.5 s in the prior round, so the fallback engaged even though the file eventually downloaded whole. On a real network the file loads in well under 5 s (cache warm-up fetched both voice files in ~1.5 s). The fallback is the designed behaviour for exactly this case, and the note on screen says so — not a defect.
5. **O-5 — External GitHub-raw GIFs.** The two concept GIFs are served from GitHub raw URLs by design; an egress outage makes them fail to load in this environment, and the posters cover the area. Excluded from the failure counts in every run, as in prior rounds.
6. **O-6 — This headless Chromium HAS SpeechRecognition (correction to the prior report).** A clean tab (no stub, no injection) reports `'SpeechRecognition' in window === true` and `'webkitSpeechRecognition' in window === true`, and the app therefore shows the mic button. The prior report's claim that the unsupported note shows in this headless build does not match what I measured — the note cannot trigger here unmodified. The unsupported code path itself is verified working (by removing both APIs pre-load: note shown, no mic button, chips complete the call). The product code is correct (`!!(window.SpeechRecognition || window.webkitSpeechRecognition)`); only the environment changed. Whether the mic actually works on a real phone is decided only by the user's phone test.
7. **O-7 — localStorage is shared across tabs in one Chrome profile (probe-design note).** Tabs opened in the same Chrome instance share the origin's localStorage, so tickets filed in one tab appear in another's inbox and the tour-seen flag carries over. Two of my early runs tripped on this (a "1 ticket" expectation saw 2; the 390 px tour card was null because an earlier tab had already set the seen flag). All affected checks were re-run in isolated Chrome launches. Nothing in the product is wrong here — it is the documented per-browser storage design.
8. **O-8 — The 390 px run hit live production, not the local build.** The `ind-c4-local` variant was meant to run against a local `next start` (started because the egress was down), but the URL substitution never applied — the file imports `PROD` from the harness, so it still navigated to the production URL. The two `ERR_TIMED_OUT` requests in its hygiene log are the two navigation attempts during the outage; the page then loaded live during an up-blip and all five layout checks passed against production. The local server was stopped afterwards. No result depends on the local build.

## What I could NOT verify

1. **Real audible voice / real speech recognition** — headless Chrome has no speakers and no real microphone; no audio was heard anywhere. All recognition results here are stubbed transcripts; playback is proven only via `play()` calls, network requests, and the absence of the fallback note — not by listening. Whether real speech is recognised on a real phone — iOS push-to-talk, interim text, the 15 s watchdog after audio playback (WebKit bug 321436), and the blocked-mic message on a real device — is decided only by the user's phone test in real Safari, batched at the end of all phases per the standing rules.
2. **iOS Safari behaviour** — push-to-talk, `recognition.start()` from a gesture only, and the watchdog after audio playback are untested on a real iPhone (headless Chrome reports a desktop UA, so every probe ran the desktop continuous branch). Recorded as not tested, not as a pass.
3. **Real-phone check** — not possible from this environment; the user's phone test remains the final proof (per standing rules).
4. **Vercel dashboard READY field** for `dpl_AqZ5ZKb2KexGgDiDxDo8MPAXoCLL` — no API token in this environment; the production alias serving the Phase 5 build, byte-identical to a clean build of the reviewed commit, is the verified fact instead.
5. **Live-browser UAT** — not run by this QA round (headless only); still owed for this phase, as is the phone test.
6. **The 15 s watchdog on a real silent session** — verified only as *not* firing after an error in the prior round; a genuinely silent 15 s session on a real device was not observed.

## Environment notes (for the record)

- QA scratch under `/home/hatch/pip-qa-p5-ind/` (fresh drivers `harness.mjs`, `ind-a.mjs`, `ind-b.mjs`, `ind-b2.mjs`, `ind-c.mjs`, `ind-c2.mjs`, `ind-c3.mjs`, `ind-c4.mjs`, `ind-c4-local.mjs`, `ind-final.mjs`, `relay.mjs`; JSON reports `ind-a.json`, `ind-b.json`, `ind-b2.json`, `ind-final.json`, `ind-c4-local.json`; real downloads in `downloads/`). Builder scratch lives in `/home/hatch/pip-qa-phase5-builder/` (not used by QA). Prior QA scratch lives in `/home/hatch/pip-qa-phase5/` (not used by QA).
- Headless Chrome: Playwright-bundled Chromium 159 (`~/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome`), driven over CDP with hand-written Node drivers using only the Node 24 built-in WebSocket. Transport: my own local CONNECT relay on port 18401 (same upstream proxy), restarted once after a service restart killed it.
- **Raw check tally:** 140 unique behaviour checks (62 + 34 + 38 + 6); 138 pass, 2 recorded FAILs — both egress-proxy timeouts on navigation attempts (C22h, C30h), re-evidenced clean by the final probe (F04–F06, 6/6).

## Recommendation

**SHIP for Phase 5 (final)** — hand production (https://pip-ai-reception-desk-rtumma756.vercel.app) to live-browser UAT and the user's phone test in real Safari (batched at the end of all phases per the standing rules). Production already serves the Phase 5 build; no merge action is owed. PIP is now complete through Phase 5; no further phases are planned.

## Open condition for the parent

Live-browser UAT on production plus the user's phone test in real Safari — the standing final proof. No further code work is owed by this phase.

---

## §9. First-run FAILs and their re-evidence (no FAIL waived)

1. **A22 (focus returns to Take the tour after Escape close) — probe expectation bug, re-probed green (A22 + A22b).** The tour had opened automatically on first visit, so nothing had focus before it opened — focus correctly returned to the body. The proper test (open via "Take the tour", Escape) returns focus to "Take the tour". **PASS.**
2. **A32 (clipboard read-back) — probe bug, re-probed green.** My driver read `navigator.clipboard.readText()` without `awaitPromise`, so it got a Promise object (`[object Object]`) instead of the text. Re-probe with `awaitPromise: true`: clipboard holds exactly `https://pip-ai-reception-desk-rtumma756.vercel.app/?fresh=1#demo`. **PASS.**
3. **A38–A41 (Maya call files ticket; Mark resolved; re-file hint) — probe bug (below-fold click), re-probed green.** My click helper read the "Answer the call" button's rect without scrolling it into view; the button sat at y≈1066 in a 757 px viewport, so the CDP mouse click landed outside the viewport and the call never started. Fixed the harness to `scrollIntoView({block:'center'})` before reading any click rect; re-run files the ticket at beat 1, Mark resolved works, and the hint appears. **PASS.**
4. **B14 (Cancelled filter lists only PIP-1003) — probe selector bug, re-probed green (B14r).** My check counted `button[aria-label^="Open ticket"]` inside `#tickets`, but inbox rows are `button.ticket-item` with no aria-label (only dashboard history items carry that label). Re-probe counting `.ticket-list .ticket-item-id` texts: Cancelled → [PIP-1003], Resolved → [PIP-1002, PIP-1004], Scheduled → [PIP-1001], Open → empty, All → all 4. **PASS.**
5. **B20/B31 (dashboard stats) — probe label bug, re-probed green (B20r).** The stat card label is "Total calls", not "All"; the values were exactly right (4/0/1/2/1). Re-probe with the correct label. **PASS.**
6. **B24 (CSV note escaping) — probe expectation bug, re-probed green (B24r/B24b).** The note field is correctly escaped with doubled quotes — my expected substring omitted the "(Dec 10, 9:02 PM)" timestamp suffix the export appends. The actual field is `"Called back, said ""thanks"", will confirm (Dec 10, 9:02 PM)"`. **PASS.**
7. **B26 (JSON declined entry) — probe key bug, re-probed green (B26r).** JSON entries are keyed by `ticket`, not `id`; the declined entry has `assignee` "Dr. Lee" and 1 note. **PASS.**
8. **C09 (voice-switch re-play once) — probe measurement artefact, re-probed green (C09r/C09b).** My `play()` patch recorded `this.currentSrc`, which still holds the previous URL at play time (it populates asynchronously). The switch's play was logged under the old voice's URL even though the new file was fetched exactly once. Re-probe recording `this.src` (updated synchronously on assignment): exactly one `play()` for `/voices/warm-uk/b0.mp3` and exactly one network request for it. **PASS.**
9. **C22 (no-match keeps beat + retry invite) — stub limitation, re-probed green (C22r).** After the first final result matched, the app nulled the recognition handlers on stop, so firing a second result on the same stub instance was swallowed — the app never saw it. Re-probe starts a fresh mic session (new stub instance) for the no-match attempt: the plain-language invite shows, the beat is kept, and a `no-match` diagnostic is logged. **PASS.**
10. **C23–C25 (unsupported note / no mic button / chips complete call) — environment assumption bug, re-probed green (C23r–C25r).** My first run assumed this headless build lacks SpeechRecognition; it does not (O-6), so the mic button legitimately showed. Re-probe removes both APIs pre-load (simulating an old browser): the note shows with the curly apostrophe, no mic button, and the chips drive a full Maya call to Resolved. **PASS.**
11. **C27 (390 px tour card) — probe isolation bug, re-probed green (C27r).** The 390 px tab shared a Chrome profile with earlier tabs that had already set the tour-seen flag, so no tour opened and the card was null. Re-probe in a fresh profile: card 358 px, left 16 / right 374. **PASS.**
12. **C22h / C30h (hygiene: failed requests) — environment, re-evidenced clean (F04–F06).** Both list only `net::ERR_TIMED_OUT` on navigation attempts to the production URL during egress-proxy outages — no console errors, no page exceptions, no failed local requests in either run. The final probe (fresh profile, egress back) passes hygiene 6/6 with zero failures of any kind. **Not a product defect.**
13. **Probe-A re-runs 1–2 (whole run fails at page load) — stale-Chrome harness bug + slow relay, re-run green.** Two crashed runs left headless Chrome processes holding port 9333 and the profile; the next runs silently attached to the stale instance, whose tour never appeared. Fixed the harness to kill stale Chromes on the target port before launching and to kill Chrome on uncaught exceptions; also fixed `waitFor` to coerce its expression to boolean (a bare `document.querySelector(...)` returns a DOM node, whose CDP value is undefined → falsy forever). Re-run: 62/62. **PASS.**
14. **ind-c / ind-c3 / ind-c4 crashes — egress outages, re-run green.** ind-c died at the stub tab (tour wait timed out), ind-c3 at the 390 px load, ind-c4's first attempt at page load — all during proxy outages (see O-2). Every affected check was re-run green (C09r, C17–C22r, C23r–C25r, C26r–C30r, F01–F06). **PASS.**
