# QA Report — PIP AI Reception Desk, Phase 5 Fix Round 2 (builder's verification)

**Date:** Dec 10, 2026 (evening EST)
**Scope:** one defect only — literal `&rsquo;` entity in the voice-input mic hint.
**Preview:** https://pip-ai-reception-desk-2b87wmc70-rtumma756.vercel.app
**Deployment:** `dpl_48hGKn3FNnpd1rXJkpcTXHay3Pv8` (Preview only — production alias untouched)
**Commit:** `ccd1858` — "Fix round 2: literal &rsquo; in mic-hint strings — use real apostrophes" (pushed to `origin/main`, repo `Rtumma756/pip-ai-reception-desk`)
**Verdict:** **PASS — 69/69 checks, 0 failures.** The defect is fixed in both branches, live, read from the DOM. Full regression green.

## The fix (exact diff — the only change)

`app/demo.tsx`, lines 2012–2013 — the two strings are JS string literals in a ternary, so the entity rendered literally in every call:

```diff
-                            ? "Push-to-talk: one tap, one reply — say it like you&rsquo;d tap it."
-                            : "Speak a reply — e.g. “Thursday morning” or “Yes, that&rsquo;s perfect.”"}
+                            ? "Push-to-talk: one tap, one reply — say it like you'd tap it."
+                            : "Speak a reply — e.g. “Thursday morning” or “Yes, that's perfect.”"}
```

- `app/demo.tsx` size: **92,057 → 92,045 bytes** (shrinks 12 bytes; under the 92,160-byte deploy cap — no split needed).
- Post-fix audit re-run: **zero `&[a-z]+;` entities inside JS string literals anywhere in `app/`** (double- and single-quoted strings both checked). The remaining entities (demo.tsx:558, 1936, 1998, 2019, 2142; business.tsx:425-426, 577; share.tsx:67; page.tsx:128, 223) are all in JSX text, where they are correct — confirmed unchanged.
- No other code touched. The re-file hint behaviour is unchanged (second UAT item was ruled out of spec by the coordinator; no change made).

## Build / lint

- `npm run build`: **green** (Next.js 16.5.1, compiled + TypeScript + static generation clean).
- `npm run lint`: **0 errors, 6 pre-existing warnings** (same 6 as before the fix: demo.tsx:952 exhaustive-deps, page.tsx 4× no-img-element, deploy script unused var).

## How it was verified

Fresh headless-Chrome probe written for this round (`/home/hatch/pip-qa-fixround2-builder/probe.mjs` + `probe2.mjs`, Playwright) against the live Preview, reading text from the live DOM, not from source. Two runs:

- **Stage 1** (`probe.mjs` v3): 53/53 PASS — tour, both mic-hint branches (desktop), Maya/Jordan/Sam-reschedule/Sam-cancel, Decline, callback persistence, re-file hint, voice switch, mute/pause, inbox filters, dashboard/settings, assign+note, CSV/JSON downloads. The run then died on sandbox-network flakiness (egress proxy `ERR_TIMED_OUT`) at the first navigation of section O — a tooling/environment failure, not an app failure.
- **Stage 2** (`probe2.mjs`): 16/16 PASS — desktop mic-hint re-check, share-link (`?fresh=1` ×2 + plain reload), 390px overflow, Simulated labelling, iOS mic-hint branch, console/network cleanliness.

### The defect — direct evidence (read from the live DOM)

- **Desktop branch:** mic-hint reads `Speak a reply — e.g. “Thursday morning” or “Yes, that's perfect.”` — plain apostrophe, no `&rsquo;`.
- **iOS branch (verified live, not from source):** with CDP user-agent override to an iPhone UA (`Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) … Safari/604.1`, touch enabled), `isIOSDevice()` takes the iOS branch and the mic-hint reads `Push-to-talk: one tap, one reply — say it like you'd tap it.` — plain apostrophe, push-to-talk branch confirmed, no `&rsquo;`.

### Regression results (all live on the Preview)

| Area | Result |
|---|---|
| Tour (auto-open first visit, 3 steps, Skip, no auto-open on reload) | PASS |
| Maya call to completion; ticket filed, status `Resolved` (spec: beat 5 → Resolved) | PASS |
| Jordan call to completion; ticket filed `Resolved` | PASS |
| Sam reschedule; need `Reschedule appointment`, slot `Thursday at 10:30 a.m.` | PASS |
| Sam cancel; ticket `Cancelled` | PASS |
| Decline files a fresh Open ticket (`PIP-1005`, new number, not reusing last) | PASS |
| Callback scheduling on declined ticket; persists across reload (`Tomorrow · Fri, Dec 11 · 10:00 AM (morning)`, status `Scheduled`) | PASS |
| Re-file hint, spec'd case only: live ticket marked Resolved from inbox → hint visible → next reply re-files to `Scheduled` → hint gone | PASS |
| Voice picker mid-line switch: exactly **one** shared `Audio` element (tracked via `window.Audio` wrapper); new-voice file `/voices/warm-uk/b0.mp3` played exactly once | PASS |
| Mute toggle (`Voice on` → `Voice muted`), pause toggle (`Pause voice` → `Play voice`) | PASS |
| Inbox filters All/Open/Scheduled/Resolved/Cancelled — chip count == visible rows each (7/0/1/5/1) | PASS |
| Dashboard: 5 stat cards, Total calls matches ticket count (7), history search finds Maya (2 rows) | PASS |
| Settings: empty business name refused inline (`Business name can't be empty.`), saved profile untouched, valid save works | PASS |
| Assign persists (`Priya — Reception`); note persists with timestamp | PASS |
| CSV + JSON downloads contain genuine ticket data (PIP-1001, Maya Patel, statuses, slots) | PASS |
| Share link: `?fresh=1` empties tickets twice; plain reload keeps them | PASS |
| 390px: zero horizontal overflow on landing and live call (`scrollWidth` 390) | PASS |
| Honest `Simulated` labelling (`Simulated — no real calls, synthetic data only`) | PASS |
| Zero console errors, zero page exceptions, zero failed requests / HTTP 4xx+ | PASS |

## Remaining limitations (stated plainly)

- **Headless Chrome has no speakers or mic.** Voice was verified by control state and events only (voice-picker state, mute/pause toggles, and an `Audio`-construction log proving one shared element and one play of the new-voice file). **Speech recognition was not exercised** — the mic was never actually listened through, and no audio was heard. Real-phone voice behaviour still needs the user's phone test.
- **Sandbox network flakiness:** the VM's egress proxy intermittently stalls (up to ~80 s, occasionally `ERR_TIMED_OUT`) and Chromium cannot complete its authenticated CONNECT tunnel directly — the probe ran through a local unauthenticated bridge (`local-proxy.mjs`, 127.0.0.1:18081) that re-issues CONNECTs with the egress credentials from the environment. This affected only the test harness, never the app: the Preview itself served every successful request with HTTP 200, and all 69 checks passed once the path was healthy. Two probe runs died mid-flight on this flakiness (stage 1 at section O, one stage-2 attempt at the iOS step); both were re-run to completion. The earlier "dead Answer button" seen in debugging was the same class of harness race (tour overlay + slow hydration), not an app defect — the Answer flow passed in every full run.
- **Note on statuses:** a completed non-cancel call files status `Resolved` by design (`ticketRowsFor`, beat 5 → `Resolved`); the reschedule branch is proven by need + slot, not by a `Rescheduled` status. No Open ticket existed at the assign/note step (the only Open ticket had been moved to Scheduled by the callback test), so assign + note were verified on a non-Cancelled ticket instead — both actions are status-independent.
- **Not verified here:** anything requiring a real phone (speech recognition, audible playback, iOS Safari push-to-talk behaviour on device). The iOS branch was verified by UA emulation in headless Chrome only.

## Files

- This report: `docs/QA-REPORT-PHASE5-FIXROUND2.md`
- Probe scripts + raw results: `/home/hatch/pip-qa-fixround2-builder/` (`probe.mjs`, `probe2.mjs`, `results-stage2.json`; stage-1 results are in `/tmp/pip-probe-fixround2.log`, 53 PASS / 0 FAIL; stage-2 log in `/tmp/pip-probe2-fixround2.log`, 16/16 PASS)
- Downloads captured during verification: `/home/hatch/pip-qa-fixround2-builder/downloads/`

**Production:** not touched. Independent QA may proceed against the Preview above; no merge by this builder.
