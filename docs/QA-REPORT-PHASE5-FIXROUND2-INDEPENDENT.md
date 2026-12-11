# Independent QA Report — PIP AI Reception Desk, Phase 5 Fix Round 2

- **Verdict: SHIP**
- **Date:** Dec 10–11, 2026 (probe runs ~00:00–01:30 UTC, Dec 11)
- **QA agent:** independent (this report). The builder's report and probe scripts were **not** used or trusted — all probes below are my own, written fresh for this round.
- **Preview tested:** https://pip-ai-reception-desk-2b87wmc70-rtumma756.vercel.app
- **Claimed fix commit:** `ccd1858` — "literal &rsquo; in mic-hint strings — use real apostrophes"
- **Claimed deployment:** `dpl_48hGKn3FNnpd1rXJkpcTXHay3Pv8`
- **Production:** https://pip-ai-reception-desk-rtumma756.vercel.app — checked only to confirm it is untouched (no fix marker); **not** used as the fix target.

## Method (my own probes, not the builder's)

- Fresh headless Chromium (Playwright chromium-1255 build) driven by a minimal CDP client I wrote for this round (`/home/hatch/pip-qa-fixround2-ind/cdp.mjs`, Node 24 built-in WebSocket). Clicks are real mouse events at element centres; inputs are set through the native setter + `input` events so React handlers run.
- Network reached the Preview through a small CONNECT relay I wrote (`/home/hatch/pip-qa-fixround2-ind/relay.mjs`) forwarding to the VM egress proxy with proxy auth taken from the environment (never logged). The relay itself needed two fixes during the round, both environment-side, neither product behaviour: (a) a plain-HTTP request from Chrome crashed it (Node 24 `Host`-header validation) — fixed with a header fix + uncaught-exception guard; (b) the egress proxy stalls concurrent CONNECT bursts, so tunnel establishment is now serialised (one handshake at a time, 20 s cap per attempt).
- Probe scripts (all mine, in `/home/hatch/pip-qa-fixround2-ind/`): `probe.mjs` (main round, 30 checks), `probe-ios.mjs` (iOS branch, 5 checks). Results: `probe-results.json`, `probe-ios-results.json`, `console-state.json`, real downloads in `downloads/`.
- Build/lint run by me in a fresh worktree at exactly `ccd1858` (`/home/hatch/pip-ccd1858-wt`, clean `npm ci`).
- Byte check: served Preview chunks downloaded via curl and searched for the fix strings / the literal entity / the deployment id (see §4).
- **Final clean run: main probe 30/30 PASS, iOS probe 5/5 PASS.** Earlier runs failed only on probe-side bugs (documented in §6) and on the egress proxy stalling (see §6); every one was traced to root cause and re-verified with a corrected probe. No product failure was found in any run.

## 1. Fix verification — both branches confirmed from the live DOM

| # | Check | Result | Evidence |
|---|-------|--------|----------|
| F1 | Desktop mic hint, rendered text | PASS | Live `.mic-hint` textContent: `Speak a reply — e.g. “Thursday morning” or “Yes, that's perfect.”` — plain apostrophe, no literal `&rsquo;`. SpeechRecognition supported in this headless Chrome (`support=true`), so the hint branch renders. |
| IOS1 | iOS push-to-talk hint, rendered text (UA override) | PASS | iPhone UA override (`iPhone OS 18_2`, mobile metrics 390×844, touch on); `isIOSDevice()` true in the live page; live `.mic-hint` textContent: `Push-to-talk: one tap, one reply — say it like you'd tap it.` — plain apostrophe, no literal `&rsquo;`. |
| J1 | Entity sweep, desktop render | PASS | Full-page `innerText` contains none of `&rsquo; &amp; &quot; &lt; &gt; &ldquo; &rdquo; &nbsp; &#39;`. |
| IOS2 | Entity sweep, iOS render | PASS | Same sweep on the iOS-UA render: clean. |
| — | Served-chunk check (curl, not DOM) | PASS | Served app chunk `41n1z6po0_5fr.js` contains both fixed strings (`that's perfect`, `you'd tap it`); **zero** occurrences of `&rsquo;` (or `rsquo`) in any of the 7 served JS chunks; the served chunk embeds deployment id `dpl_48hGKn3FNnpd1rXJkpcTXHay3Pv8`. |

The claimed defect (literal `&rsquo;` in both mic hints) is fixed in both branches, verified from the rendered DOM, not from source.

## 2. Re-file hint — the spec'd case, verified end to end

| # | Check | Result | Evidence |
|---|-------|--------|----------|
| R1 | Live ticket filed on first reply | PASS | Maya call, first chip `I missed my appointment` → 1 ticket filed, status `Call in progress — intake`. |
| R2 | Mark Resolved from inbox while live → hint visible | PASS | Inbox detail `Mark resolved` → stored status `Resolved`; live panel shows `Changed from the inbox — while this call is still live, the next reply re-files the ticket with the call's status.` |
| R3 | Next reply re-files → hint gone | PASS | Next reply tapped → hint gone; ticket status now `Open — ticket created` (beat-derived). |
| R4 | Finish call; no hint after call ends | PASS | Outcome shown; hint absent after end; final status `Resolved`. |
| R5 | Re-run after end files a FRESH ticket (design behaviour, not a defect) | PASS | `Run it again` → second run filed `PIP-1002` alongside `PIP-1001`; the ended call's ticket is not re-filed. |

## 3. Regression — all checks pass

Final clean run: **30/30** main + **5/5** iOS.

| # | Check | Result | Evidence |
|---|-------|--------|----------|
| ID1 | Preview serves the fix marker | PASS | `document.body data-pip-build="phase5-fix1"` in the live DOM; URL is the claimed Preview. |
| ID2 | Production alias untouched | PASS | Production HTML (HTTP 200) has **no** `data-pip-build` marker; different chunk set. |
| T1 | Tour auto-opens on first visit | PASS | Fresh storage → dialog open, `Step 1 of 3`, `Answer a call`. |
| T2 | Tour 3 steps then Try the demo | PASS | Next → step 2 → step 3 (`Find it in the inbox`) → `Try the demo` closes; `pip-tour-seen-v1=1`. |
| T3 | No auto-open on reload; Take the tour re-opens; Skip closes | PASS | Reload: no dialog; `Take the tour` re-opens at step 1; `Skip tour` closes. |
| S1 | Share copies the exact `?fresh=1#demo` URL | PASS | Real clipboard read-back: `https://pip-ai-reception-desk-2b87wmc70-rtumma756.vercel.app/?fresh=1#demo`; `Link copied` feedback shown. |
| S2 | `?fresh=1` empties tickets (twice) | PASS | Both opens: `All (0)`; param stripped from the URL. |
| S3 | Plain reload keeps tickets | PASS | Decline-filed ticket kept across plain reload: `All (1)` before and after. |
| C1 | Jordan Lee full call | PASS | Outcome reached; `All (2)`. |
| C2 | Sam Rivera reschedule | PASS | Branch at beat 2 (`Move it to Thursday morning` / `…afternoon` / `Cancel it, please`); outcome `You’re all set — see you Thursday!`. |
| C3 | Sam Rivera cancel | PASS | Outcome `All done — your Friday appointment is cancelled.`; `Cancelled (1)`. |
| C4 | Decline files a fresh Open ticket | PASS | Open count +1 (`Open (2)`, `All (5)`). |
| G1 | Callback scheduling persists across reload | PASS | Slot `Today · Fri, Dec 11 · 10:00 AM (morning)`; `Callback scheduled` shown; after plain reload `Scheduled (1)` with identical `callbackAt`. |
| H1 | Voice picker incl. mid-line switch (line exactly once) | PASS | `Warm UK` picked on the incoming screen; mid-line switch to `Calm` (`aria-pressed=true`); exactly one `.pip-line` after the switch. **No audio was heard** — headless has no speakers; audible naturalness is NOT verified here. |
| H2 | Mute and pause toggles | PASS | `Pause voice` → `Play voice` and back; `Voice on` → `Voice muted` and back. |
| I1 | Inbox filters incl. Cancelled + search | PASS | Final counts `All (8) / Open (2) / Scheduled (1) / Resolved (4) / Cancelled (1)`; Cancelled list 1 item; search `Jordan` narrows to 1 item. |
| I2 | Dashboard stats / history / search | PASS | Stats match inbox (`8 Total calls / 2 Open / 1 Scheduled / 4 Resolved / 1 Cancelled`); history 8 rows, newest first (`PIP-1008` first); dashboard search `Sam` → 4 rows. |
| I3 | Settings: save name, empty-name refused | PASS | Saved `QA Test Clinic` (verified in `pip-profile-v1`), then restored to `Maplewood Family Clinic`; empty name refused with `Business name can't be empty.` |
| I4 | Inbox ticket actions: assign + note | PASS | `PIP-1001` assigned to `Priya — Reception`; note `QA note — independent check` saved and present on the ticket. |
| I5 | Real CSV/JSON downloads with genuine ticket data | PASS | Real downloads via the buttons: `pip-tickets-2026-12-11.csv` (9 lines incl. header) and `pip-tickets-2026-12-11.json`, both containing `Maya Patel`, `Jordan Lee`, `Sam Rivera`. |
| J2 | 390 px viewport, zero horizontal overflow | PASS | At 390×844 (desktop + iOS-UA runs): `documentElement.scrollWidth = 390`; no element extends past x=391. |
| J3 | Honest "Simulated" labelling | PASS | Present in hero, demo bar (`Simulated — no real calls`), and dashboard (`Simulated demo data, no real calls`). |
| J4 | Zero console errors / exceptions / failed requests | PASS | 0 console errors, 0 exceptions, 0 HTTP ≥400 across both runs; 0 aborted media requests (no barge-in aborts observed — calls were driven at conversational pace). |
| IOS0 | iOS UA override active | PASS | iPhone UA in the live page; `isIOSDevice()` true. |
| IOS3 | 390 px iOS, zero overflow | PASS | `scrollWidth = 390` under the iPhone UA + mobile metrics. |
| IOS4 | Zero console errors / failed requests (iOS run) | PASS | 0 errors, 0 failed requests in the iOS run. |

## 4. Build, lint, byte check (all at commit `ccd1858`)

- `git show ccd1858`: exactly **2 lines changed in 1 file** (`app/demo.tsx`, lines 2012–2013) — the two mic-hint strings, `&rsquo;` → plain apostrophe. Nothing else in the commit.
- `npm ci` (fresh, in the `ccd1858` worktree): **exit 0** — 346 packages.
- `npm run build`: **exit 0** — static pages generated (`/` and `/_not-found`).
- `npm run lint`: **exit 0** — 0 errors, 6 warnings (the same 6 pre-existing warnings as Phase 5 — four `no-img-element` in `app/page.tsx`, one unused `e` in `scripts/deploy-vercel.mjs`, one `exhaustive-deps`). No new warnings from the fix.
- **Byte check vs the served Preview:** the 7 JS chunks referenced by the served HTML were downloaded and searched. The app chunk contains both fixed strings and the claimed deployment id `dpl_48hGKn3FNnpd1rXJkpcTXHay3Pv8`; no chunk contains `rsquo` in any form.
- **Production untouched:** production HTML has no `data-pip-build` marker and references a different (older) chunk set; production was not used as a test target.

## 5. Defects found

**None.** No functional defect, no regression, no console error, no failed asset. The fix is confirmed in both branches from the live DOM, the re-file hint behaves exactly as spec'd (visible only while live and diverged, gone after the re-filing reply, absent after the call ends), and the full regression passes.

## 6. What went wrong on my side (probe/environment, all traced and re-verified)

These are not product defects, but they are on the record because they shaped the runs:

1. **Egress proxy stalls concurrent CONNECT bursts** (measured: 7 parallel curls all time out; sequential ones take ~1 s; the proxy also went fully unresponsive for ~30 min around 01:10 UTC, then recovered on its own). The relay now serialises tunnel establishment (one handshake at a time, 20 s cap). Two full probe runs died on `hydration timeout` during the outage window; the final clean run (30/30) ran after recovery.
2. **Relay crash on Chrome's plain-HTTP background request** (Node 24 `Host`-header validation, `clients2.google.com`) — fixed with a header fix + uncaught-exception guard so one bad request cannot kill the relay.
3. **Stale DevTools port:** a leftover Chrome from a killed run can hold the fixed debug port, so the next launch silently attaches to the dead tab. The driver now uses a random debug port per run and a random relay port per run.
4. **Probe bugs found and fixed, each re-verified in the final clean run:** `innerText` does not include tour-dialog text in headless Chrome (proved: `innerText` false / `textContent` true for `Step 1 of 3`) — tour checks now read `textContent`; `finishCall` treated the beat-4 PIP line (`You're all set…`) as the outcome — it now waits for the `.outcome` panel; the Sam branch is at beat 2, not after one tap; the outcome heading uses a curly apostrophe (`You’re`) — the check matches on `all set`; dashboard history is a `<ul class="history-list">`, not a table — the check counts `.history-item`; the note field is a `<textarea>`, not an `<input>` — the setter now handles both; a duplicated `answerScenario` call in C1 (leftover from an edit) re-answered a live call — removed; `clickText` now scopes to the open dialog so modal buttons are the ones clicked; clipboard read now awaits the promise.
5. **One probe run was lost to a runtime restart** (exec session `proc_7a7dc08dc71e`, 0-byte log, no results file — the run's outcome is unknown; its effects were confined to the killed headless browser profile). The final clean run above was executed fresh afterwards and is the result reported here.

## 7. Remaining limitations (what this QA could NOT check)

- **Audible voice is unverifiable headless.** There are no speakers or microphone in this environment. Voice switching (H1) is verified by picker control state only; whether Warm US / Warm UK / Calm actually sound right, and whether the spoken lines sound natural, was **not** checked. The voice mp3s were not exercised for audio in this round (no playback was attempted — the mic-hint checks do not play audio). Speech recognition cannot be exercised headless; the iOS push-to-talk flow is verified only as far as the rendered hint text and the `isIOSDevice()` branch — a real tap-to-talk on a real iPhone is still owed.
- **No real phone / real Safari check.** The 390 px checks are headless viewports (desktop + iPhone-UA emulation), not a device. The pre-handover rule still applies: live-browser UAT and the user's phone test are the final proof.
- **Clipboard** was verified with a real `clipboard.readText()` in the headless browser (permission granted via CDP); on a real device the OS clipboard path is the same API, but it was not tapped on a phone here.
- **Flaky environment, not product:** the egress proxy stalled or died twice during this round; if a future run shows load timeouts, check the proxy first — the product loaded fine whenever the proxy was healthy.

## 8. Open condition for the parent

- **Live-browser UAT on the new Preview** (`https://pip-ai-reception-desk-2b87wmc70-rtumma756.vercel.app`), then the **batched phone test** — per the standing pre-handover gate, this headless SHIP is not a substitute for either. The phone test should include a real tap on the mic in both branches (desktop Safari + iOS push-to-talk) since headless cannot hear or speak.
- No code was changed, nothing was deployed, and the production alias was not touched by this QA.
