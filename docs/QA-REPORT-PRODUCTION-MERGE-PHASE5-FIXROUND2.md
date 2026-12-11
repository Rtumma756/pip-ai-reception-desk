# Independent QA Report — PIP AI Reception Desk, Production Merge, Phase 5 Fix Round 2

- **Verdict: SHIP**
- **Date:** Dec 10–11, 2026 (probe runs ~01:30–02:00 UTC, Dec 11; 8:30–9:00 p.m. EST Dec 10)
- **QA agent:** independent (this report). The builder's report and probe scripts were **not** used or trusted — all probes below are my own, written fresh for this round from the spec (`docs/PHASE5.md`) and the app source. The prior fix-round-2 independent QA's report was read for scope only; its scripts and evidence were not reused.
- **Production tested:** https://pip-ai-reception-desk-rtumma756.vercel.app
- **Fix-round 2 Preview (identity reference):** https://pip-ai-reception-desk-2b87wmc70-rtumma756.vercel.app
- **Claimed fix commit:** `ccd1858` — "literal &rsquo; in mic-hint strings — use real apostrophes" (2 lines in `app/demo.tsx`)
- **Claimed deployment:** `dpl_48hGKn3FNnpd1rXJkpcTXHay3Pv8`

## Method (my own probes, not the builder's)

- Fresh headless Chromium (Playwright chromium-1255 build) driven by a minimal CDP client I wrote for this round (`/home/hatch/pip-qa-prod-merge-fix2/driver.mjs`, Node 24 built-in WebSocket). Clicks are real mouse events at element centres; inputs are set through the native setter + `input`/`change` events so React handlers run.
- Network reached production through a small CONNECT relay I wrote for this round (`/home/hatch/pip-qa-prod-merge-fix2/relay.mjs`) forwarding to the VM egress proxy with proxy auth taken from the environment (never logged). The relay serialises CONNECT handshakes because the egress proxy stalls concurrent bursts.
- Probe scripts (all mine, in `/home/hatch/pip-qa-prod-merge-fix2/`): `probe.mjs` (main desktop run, 35 checks), `probe-ios.mjs` (iOS branch, 7 checks). Results: `probe-results.json`, `probe-ios-results.json`; real downloads in `downloads/`.
- Build/lint run by me in a fresh worktree at exactly `ccd1858` (`/home/hatch/pip-ccd1858-wt2`, clean `npm ci`; worktree removed afterwards).
- Byte check: served production and Preview HTML + all 7 referenced JS chunks downloaded via curl and compared / searched (see §4).
- **Final clean runs: main probe 35/35 PASS, iOS probe 7/7 PASS.** Earlier runs failed only on probe-side bugs (documented in §6); every one was traced to root cause and re-verified with a corrected probe. No product failure was found in any run.

## 1. Identity — production is the fix-round 2 build

| # | Check | Result | Evidence |
|---|-------|--------|----------|
| ID1 | Production serves the fix-round 2 build | PASS | Production HTML md5 `84cfe040f053ab95c5f232177e996535` — **identical** to the fix-round 2 Preview HTML md5, verified independently by me (same value the coordinator reported; not taken on trust). `data-pip-build="phase5-fix1"` in the live DOM; URL is the production alias. |
| ID2 | Served chunks byte-identical to Preview | PASS | All 7 JS chunks referenced by the served HTML downloaded from production and from the Preview — all 7 md5s match exactly (e.g. app chunk `41n1z6po0_5fr.js` `68838718efce7d2b326038b2e363dacd` on both). |
| ID3 | Served chunk contains the fixed strings + deployment id | PASS | Production app chunk contains `that's perfect` and `you'd tap it`; chunk `3sv35gwav5qun.js` embeds deployment id `dpl_48hGKn3FNnpd1rXJkpcTXHay3Pv8` on both production and Preview. |
| ID4 | Zero `rsquo` in served JS | PASS | `grep -c rsquo` = 0 in all 7 production chunks (and in the served HTML); no `&rsquo;` / `&amp;` / `&quot;` literal in any chunk. |

## 2. Fix verification — both branches confirmed from the live DOM

| # | Check | Result | Evidence |
|---|-------|--------|----------|
| F1 | Desktop mic hint, rendered text | PASS | Live `.mic-hint` textContent during a live Maya call: `Speak a reply — e.g. “Thursday morning” or “Yes, that's perfect.”` — plain apostrophe, no literal `&rsquo;`. SpeechRecognition supported in this headless Chrome (`support=true`), so the desktop branch renders. |
| IOS1 | iOS push-to-talk hint, rendered text (UA override) | PASS | iPhone UA override (`iPhone OS 18_2`, mobile metrics 390×844, touch on); live `.mic-hint` textContent: `Push-to-talk: one tap, one reply — say it like you'd tap it.` — plain apostrophe, no literal `&rsquo;`; the iOS branch (not desktop) rendered. |
| J1 | Entity sweep, desktop render | PASS | Full-page `textContent` contains none of `&rsquo; &amp; &quot; &lt; &gt; &ldquo; &rdquo; &nbsp; &#39;`. |
| IOS2 | Entity sweep, iOS render | PASS | Same sweep on the iOS-UA render: clean. |

The claimed defect (literal `&rsquo;` in both mic hints) is fixed in both branches, verified from the rendered DOM on production, not from source.

## 3. Re-file hint — the spec'd case, verified end to end

| # | Check | Result | Evidence |
|---|-------|--------|----------|
| R1 | Live ticket filed on first reply | PASS | Maya call, first chip `I missed my appointment` → live ticket `PIP-1002` filed, status `Call in progress — intake`. |
| R2 | Mark Resolved from inbox while live → hint visible | PASS | Inbox detail `Mark resolved` → stored status `Resolved`; live panel shows `Changed from the inbox — while this call is still live, the next reply re-files the ticket with the call's status.` |
| R3 | Next reply re-files → hint gone | PASS | Next reply tapped → hint gone; ticket status now `Open — ticket created` (beat-derived). |
| R4 | Finish call; no hint after call ends | PASS | Outcome shown; hint absent after end; final status `Resolved`. |
| R5 | Re-run after end files a FRESH ticket (design behaviour, not a defect) | PASS | `Run it again` restarts the call but files **nothing on Answer alone** (per the code comment: filed on first choice or Decline — my probe first asserted the count stays flat after restart, then tapped the first chip) → fresh `PIP-1003` filed; ended `PIP-1002` untouched (`Resolved`). |

## 4. Regression — all checks pass

Final clean run: **35/35** main + **7/7** iOS.

| # | Check | Result | Evidence |
|---|-------|--------|----------|
| T1 | Tour auto-opens on first visit | PASS | Fresh storage → dialog open, `Step 1 of 3`, `Answer a call`. |
| T2 | Tour 3 steps then Try the demo | PASS | Next → step 2 → step 3 (`Find it in the inbox`) → `Try the demo` closes; `pip-tour-seen-v1=1`. |
| T3 | No auto-open on reload; Take the tour re-opens; Skip closes | PASS | Reload: no dialog; `Take the tour` re-opens at step 1; `Skip tour` closes. |
| S1 | Share copies the exact `?fresh=1#demo` URL | PASS | Real clipboard read-back: `https://pip-ai-reception-desk-rtumma756.vercel.app/?fresh=1#demo`; `Link copied — it opens the demo fresh.` feedback shown. |
| S2 | `?fresh=1` empties tickets | PASS | After filing a Decline ticket, opening the shared URL: `All (0)`; param stripped, URL now `…/#demo`. |
| S3 | Plain reload keeps tickets | PASS | Decline-filed ticket kept across plain reload: 1 ticket before and after. |
| C-Jordan | Jordan Lee full call | PASS | Outcome `You’re all set — see you Thursday!`. |
| C-Sam-resched | Sam Rivera reschedule | PASS | Branch at beat 2 (`Move it to Thursday morning`); outcome `You’re all set — see you Thursday!`. |
| C-Sam-cancel | Sam Rivera cancel | PASS | Outcome `All done — your Friday appointment is cancelled.`; exactly 1 Cancelled ticket (`PIP-1006`). |
| C-Decline | Decline files a fresh Open ticket | PASS | `Message taken — ticket PIP-1007 is open`; count 6 → 7. |
| C-Maya | Maya full call (in §3) | PASS | Outcome `You’re all set — see you Thursday!`; final status `Resolved`. |
| G1 | Callback scheduling | PASS | Slot `Today · Fri, Dec 11 · 10:00 AM (morning)` picked on the declined ticket; `Callback scheduled — …` shown. |
| G2 | Callback persists across reload | PASS | After plain reload, identical `callbackAt`; `Scheduled (1)`. |
| H1 | Voice picker incl. mid-line switch (line exactly once) | PASS | `Warm UK` picked on the incoming screen; mid-line switch to `Calm` (`aria-pressed=true`); exactly one `.pip-line` after the switch. **No audio was heard** — headless has no speakers; audible naturalness is NOT verified here. |
| H2 | Mute and pause toggles | PASS | `Pause voice` → `Play voice` and back; `Voice on` → `Voice muted` and back. |
| I1 | Inbox filters incl. Cancelled | PASS | Final counts `All (7) / Open (2) / Scheduled (1) / Resolved (3) / Cancelled (1)`; visible rows per bucket match; buckets sum to All. |
| I2 | Inbox search | PASS | Search `Jordan` narrows to 1 item (`Jordan Lee`). |
| I3 | Dashboard stats / history | PASS | Stats match inbox (7 total; 2 Open / 1 Scheduled / 3 Resolved / 1 Cancelled); history 7 rows, newest first (`PIP-1007` first). |
| I4 | Dashboard search | PASS | Search `Sam` → 2 rows; emptying the input restores all 7. (Note: the dashboard's `Clear search` button only renders in the no-matches empty state — with matches, the input itself is the clear control. See §7 observation O-1.) |
| I5 | Settings: save name | PASS | Saved `QA Test Clinic` (verified in `pip-profile-v1` and reflected on the page). |
| I6 | Settings: empty-name refused | PASS | Empty name refused with `Business name can't be empty.`; saved profile untouched; restored to `Maplewood Family Clinic`. |
| I7 | Inbox ticket actions: assign + note | PASS | `PIP-1002` assigned to `Priya — Reception`; note `QA note — independent production check` saved and persisted in localStorage. |
| I8 | Real CSV/JSON downloads with genuine ticket data | PASS | Real downloads via the buttons: `pip-tickets-2026-12-11.csv` (8 lines incl. header) and `pip-tickets-2026-12-11.json` (7 rows), both containing `Maya Patel`, `Jordan Lee`, `Sam Rivera`. |
| I9 | Clear saved tickets clears searches too | PASS | Inbox + dashboard searches set to `maya`, then `Clear saved tickets`: inbox emptied, both search boxes empty, stats back to 0. |
| J1b | Honest "Simulated" labelling | PASS | Present in hero, demo bar (`Simulated — no real calls`), and dashboard (`Simulated demo data, no real calls`). |
| J2 | 390 px viewport, zero horizontal overflow | PASS | At 390×844 (desktop + iOS-UA runs): `documentElement.scrollWidth` 375 (desktop) / 390 (iOS); no element extends past the viewport edge. |
| J3 | Zero console errors / exceptions / failed requests | PASS | 0 console errors, 0 exceptions, 0 HTTP ≥400 across the whole desktop run (35 checks, 7 tickets filed). |
| IOS0 | iOS UA override active | PASS | iPhone UA in the live page; touch points present. |
| IOS-Tour | Tour on iOS first visit | PASS | Dialog auto-opened at Step 1; `Skip tour` closes. |
| IOS3 | 390 px iOS, zero overflow | PASS | `scrollWidth = 390` under the iPhone UA + mobile metrics. |
| IOS-Call | Maya call under iOS UA | PASS | Full call to the `all set` outcome; 1 ticket filed. |
| IOS4 | Zero console errors / failed requests (iOS run) | PASS | 0 errors, 0 failed requests in the iOS run. |

## 5. Build, lint, byte check (all at commit `ccd1858`)

- `git show ccd1858`: exactly **2 lines changed in 1 file** (`app/demo.tsx`, lines 2012–2013) — the two mic-hint strings, `&rsquo;` → plain apostrophe. Nothing else in the commit.
- `npm ci` (fresh, in my `ccd1858` worktree): **exit 0**.
- `npm run build`: **exit 0** — static pages generated (`/` and `/_not-found`).
- `npm run lint`: **exit 0** — 0 errors, 6 warnings (the same 6 pre-existing warnings as Phase 5 — four `no-img-element` in `app/page.tsx`, one unused `e` in `scripts/deploy-vercel.mjs`, one `exhaustive-deps` in `app/demo.tsx`). No new warnings from the fix.
- **Byte check vs the served Preview:** production HTML md5 equals Preview HTML md5 (`84cfe040f053ab95c5f232177e996535`); all 7 referenced JS chunks md5-identical between production and Preview; the app chunk contains both fixed strings and the claimed deployment id `dpl_48hGKn3FNnpd1rXJkpcTXHay3Pv8`; no chunk contains `rsquo` in any form.

## 6. Defects found

**None.** No functional defect, no regression, no console error, no failed asset. The fix is confirmed in both branches from the live production DOM, the re-file hint behaves exactly as spec'd (visible only while live and diverged, gone after the re-filing reply, absent after the call ends, re-run files a fresh ticket), and the full Phase 1–5 regression passes on production.

## 7. What went wrong on my side (probe, all traced and re-verified)

These are not product defects, but they are on the record because they shaped the runs:

1. **Clipboard read returned a Promise object** — `Runtime.evaluate` without `awaitPromise` returns the Promise itself, so the first run's share URL was `[object Object]` and the following `?fresh=1` navigation failed to deserialize, leaving the page stuck in the declined view and cascading failures through S3–C-Jordan. Fixed by awaiting the promise; the final clean run re-verified every affected check.
2. **Unscoped "Calm" click hit the states-strip mood button** — the page has a `Calm` mood button in the six-moods strip, which sits *before* the demo in DOM order, so a document-wide click for `Calm` never reached the voice picker. The voice-switch check now scopes to the `[aria-label="Choose PIP's voice"]` group. (Same trap did not affect `Warm UK` — no mood is named that.)
3. **Wrong expectation on "Run it again"** — I first asserted a fresh ticket appears on Answer alone; the code files only on the first choice or Decline (stated in the `persistTicket` comment). Corrected probe asserts the count stays flat on restart, then files on the first reply chip — and that the ended ticket is untouched.
4. **Dashboard "Clear search" only renders in the no-matches empty state** — my probe clicked it after a *matching* search, where no such button exists. Corrected probe clears via the input. See observation O-1 below.
5. **Stale inbox search hid a ticket from a later check** — the `Jordan` query from the inbox-search check was still active when the assign/note check opened `PIP-1002`. The probe now clears the inbox search first.
6. **A failure outside a `check()` wrapper crashed one run** — the standalone `backToPicker()` after the (then-failing) Jordan check threw outside the harness. Standalone navigation steps are now failure-tolerant; the final clean run completed end to end.

### Observation (not a defect)

- **O-1 — dashboard search has no clear control while matches exist.** The `Clear search` button renders only when a dashboard search matches nothing. With matches, the only way back to the full history is to delete the query text by hand. The spec (Phase 5 §5) requires only that `Clear saved tickets` clears both search boxes, which passes (I9). Flagging for the parent's call whether a visible clear affordance is wanted when matches exist; no code change requested.

## 8. Remaining limitations (what this QA could NOT check)

- **Audible voice is unverifiable headless.** There are no speakers or microphone in this environment. Voice switching (H1) is verified by picker control state only; whether Warm US / Warm UK / Calm actually sound right, and whether the spoken lines sound natural, was **not** checked. Speech recognition cannot be exercised headless; the iOS push-to-talk flow is verified only as far as the rendered hint text and the branch selection — a real tap-to-talk on a real iPhone is still owed.
- **No real phone / real Safari check.** The 390 px checks are headless viewports (desktop + iPhone-UA emulation), not a device. The pre-handover rule still applies: live-browser UAT and the user's phone test are the final proof.
- **Clipboard** was verified with a real `clipboard.readText()` in the headless browser (permission granted via CDP); on a real device the OS clipboard path is the same API, but it was not tapped on a phone here.
- **Production state was read-only for this QA** except for the test browser's own localStorage (per-browser, never shared) and the two real export downloads saved locally. Nothing was merged, deployed, or changed on production; no production ticket data existed to disturb (the demo store is per-browser localStorage).

## 9. Open condition for the parent

- **Live-browser UAT on production** (`https://pip-ai-reception-desk-rtumma756.vercel.app`), then the **user's phone test in real Safari** — per the standing pre-handover gate, this headless SHIP is not a substitute for either. The phone test should include a real tap on the mic in both branches (desktop Safari + iOS push-to-talk) since headless cannot hear or speak.
- No code was changed, nothing was deployed, and no production state was modified by this QA.
