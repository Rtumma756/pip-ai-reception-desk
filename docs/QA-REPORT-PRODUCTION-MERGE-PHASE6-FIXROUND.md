# Independent QA — PIP Phase 6 fix-round production merge

**Verdict: SHIP** — no product defects found in 193 independently executed
live checks (0 failed). One open condition: the user's batched phone test
(real audible voice, real speech recognition, real iOS push-to-talk taps,
real-device 390px layout — §8). One environment caveat: the final clean
390px re-run was blocked by a prolonged egress-proxy outage at the end of
the round; the 390px overflow checks themselves passed live earlier in the
round (§5, §7).

- **Date:** 2026-12-11 (EST; probe runs ~01:20–02:10).
- **Production verified:** https://pip-ai-reception-desk-rtumma756.vercel.app
  — serves the fix-round build (deployment `dpl_DSBDm6izJ5MUxQFgNb9LB4objhnD`,
  commit `1fa35ed`), NOT the old fix-round-2 build. Identity re-verified
  from scratch (§1): homepage md5 `b04e9a86fab1c02992b4084c5dec8014`
  (byte-identical to the Preview), served page chunk byte-identical to a
  fresh clean local build of `1fa35ed`. No alias or deployment was touched.
- **Spec:** `docs/PHASE6.md` (authority). The prior Preview QA report was
  read for scope only; its probes and evidence were never reused. All probe
  drivers were written fresh from the spec in
  `/home/hatch/pip-qa-prod-merge-p6/` (`qa-lib.mjs`, `probe-d1.mjs`,
  `probe-d1h.mjs`, `probe-d23.mjs`, `probe-voice.mjs`,
  `probe-regression.mjs`, `probe-390.mjs`).
- **Method:** headless Chromium (Playwright) against **live production**
  through a fresh local CONNECT relay to the authenticated egress proxy
  (credentials from env only, never logged; `ignoreHTTPSErrors` for the
  proxy's MITM cert — environmental, not a product behaviour).
  `SpeechRecognition` / `webkitSpeechRecognition` and `getUserMedia` were
  **stubbed** where the spec calls for voice input — a stub result is never
  reported as heard audio (§8). Zero console errors / page exceptions /
  failed requests in every final green run (documented abort classes
  excluded — §7).

## Counts

| Surface | Passed | Failed | Blocked / not tested |
|---|---|---|---|
| D1: exact 6-call sequence, one profile, frozen-ticket audit (live) | 55 | 0 | 0 |
| D1 hardening: mid-call picker escape + standalone re-file (live) | 20 | 0 | 0 |
| D2 + D3: mixed export (real downloads) + search, both places (live, stubbed voice) | 39 | 0 | 0 |
| Voice: matched "You said" line, 60 s cap, iOS push-to-talk (live, stubbed) | 29 | 0 | 0 |
| Regression: tour/share/callback/filters/assign/note/dashboard/settings/downloads/picker/mute/clear/labelling (live) | 50 | 0 | 0 |
| **Total** | **193** | **0** | **0** |

Plus the 390px probe: zero-overflow on load, on the picker, and in a call
passed live earlier in the round; its final clean re-run (including the
390px listening-timer text) was environment-blocked by the egress outage
described in §7 — re-evidenced attempts documented there, not counted as a
pass.

## 1. Identity — production serves the fix-round build

- Production homepage md5 `b04e9a86fab1c02992b4084c5dec8014`, byte-identical
  to the fix-round Preview
  (https://pip-ai-reception-desk-mfynm7dyb-rtumma756.vercel.app), re-fetched
  twice during the round. Production is therefore the promoted deployment,
  not the old build (whose page chunk was a different, smaller file).
- Fresh clean build of `1fa35ed` in a new worktree (`npm ci` clean,
  `npm run build` exit 0; `npm run lint` exit 0, **0 errors, 6 warnings** —
  the same 6 pre-existing warnings as Phases 3–6).
- Served chunks vs that build: **5 of 7 byte-identical** by SHA-256,
  including the **page chunk `0vshmkr_0uupy.js`** (64,380 B,
  sha `6bfee774df7f7b67…`, identical to the local page chunk). The other 2
  framework chunks are identical except for a contiguous trailing
  module-id/minifier region.
- Phase 6 markers present in the served page chunk, including the
  `persistTicket` scenario guard in minified form
  (`b.scenario&&b.scenario!==a.name&&(av.current=h=\`PIP-${U()}\`,au(h),k=-1)`),
  `talkTime` / `callerSaid` export fields, `cap-60s`, "You said", and
  transcript-word search indexing.
- **Zero literal HTML entities** (`&amp;`, `&lt;`, `&gt;`, `&quot;`,
  `&#39;`, `&nbsp;`) in any served JS chunk or the homepage HTML.

## 2. Defect 1 — 6-call sequence, re-file, mid-call escape (live)

Exact 6-call sequence in **one** browser profile on production
(`probe-d1.mjs`, 55/55), store + counter dumped after every step, every
finished ticket frozen and byte-compared after every later step:

| Step | Store after step |
|---|---|
| fresh `?fresh=1` | 0 tickets |
| 1. Maya (rebook) | PIP-1001 Resolved, "Thursday morning works", Thu 10:30 a.m., 11 turns |
| 2. Jordan (new patient) | + PIP-1002 Resolved, "A check-up — Thursday morning" |
| 3. Sam reschedule | + PIP-1003 Resolved, "Move it to Thursday morning" |
| 4. Sam cancel | + PIP-1004 Cancelled |
| 5. Sam #2, inbox Mark-resolved mid-call, then reply | PIP-1005 filed after 1st choice; inbox mark sets Resolved; re-file hint visible while live and diverged; next reply re-files to Open with **exactly one** PIP-1005; hint gone after the re-filing reply and absent after the call ends; finishes Resolved |
| 6. Decline | + PIP-1006 Open (message taken); counter `1007` |

Final store: **exactly 6 tickets, PIP-1001–PIP-1006 in order, counter
1007**, every frozen record byte-identical from filing to the end of the
sequence. No corruption, no renumbering, no phantom ticket. No "0:00"
talk-time noise in the inbox or dashboard (tap-only tickets show no talk
time; the live call clock legitimately starts at 0:00).

Hardening (`probe-d1h.mjs`, 20/20): **mid-call picker escape** — Maya
filed PIP-1001 mid-call, left via "Try another scenario", Jordan filed its
own PIP-1002 Resolved, Maya's record byte-identical afterwards, counter
1003. **Standalone re-file** — Maya filed, inbox Mark-resolved, hint
shown, next reply re-filed to Open with exactly one ticket, hint gone,
finished Resolved with 11 turns, hint absent after the call ends. The
re-file case produces no duplicate in either sequence.

## 3. Defect 2 — export talk time (mixed set, real downloads)

Live production, stubbed voice (`probe-d23.mjs`, 39/39). Maya tap-only
(PIP-1001) + Jordan with two stubbed utterances at the slot beat —
"purple monkey dishwasher" (not matched) and "Thursday morning" (matched
to the thu-am chip by the matcher's slot rule, advancing the call) — real
wall-clock durations, total talk time 0:06. The live listening timer
showed "Listening… 0:01/0:02" (`role="timer"`) while waiting, and desktop
continuous recognition kept the **same** session live across utterances
(starts stayed at 1).

Real downloads via the Download CSV / JSON buttons:

- CSV: Maya's **Talk time cell blank** and Caller said blank; Jordan's
  Talk time is the real total (`0:06`), Caller said lists both utterances
  with durations and matched/not-matched state. No `0:00` anywhere in the
  CSV.
- JSON: Maya `"talkTime": null, "talkTimeSecs": 0, "callerSaid": []`;
  Jordan `"talkTime": "0:06", "talkTimeSecs": 6` with both utterances in
  `callerSaid`. No `0:00` anywhere in the JSON.
- UI agrees: Jordan's ticket detail shows "Caller talk time 0:06" and the
  captured words; Maya's detail shows **no** Caller talk time row.

## 4. Defect 3 — search indexes spoken / transcript words, both places

Same mixed set (`probe-d23.mjs`):

| Query | Inbox | Dashboard |
|---|---|---|
| "Thursday morning" | 2 tickets | 2 of 2 |
| "dishwasher" (heard word) | 1 ticket | 1 of 2 |
| "banana" | 0 tickets | 0 of 2 |

Clearing the inbox search restores both tickets. "Thursday morning"
matches Maya via transcript/preferred words (tap-only) and Jordan via the
captured utterance — the fix holds on production in both places.

## 5. Voice capture (Phase 6 core) + full Phase 1–6 regression

Voice (`probe-voice.mjs`, 29/29, stubbed recognition):

- **Matched utterance:** stub "Thursday morning" at Maya's slot beat lands
  in the live transcript as `You said: "Thursday morning" · matched
  "Thursday morning works" · 0:0X` with a real wall-clock duration,
  advances the call, and persists on the ticket (`matched: true`,
  `matchedLabel`, real `talkSecs`).
- **60 s cap:** interim stub results every ~5 s keep the watchdog disarmed;
  the cap fires at ~60 s with exactly "That's a long message — I've got
  it, let me confirm what I heard."; the diagnostics log
  (`pip-voice-diag-v1`) records `cap-60s`; the text is saved as a
  not-matched caller line with `1:00` + "stopped at 60 seconds" and never
  auto-matches a chip.
- **iOS push-to-talk** (iPhone UA, 390px, stubbed): mic hint reads
  "Push-to-talk: one tap, one reply"; one tap = one recognition start;
  recognition created with `continuous: false`; **no timer auto-restart**
  after an unmatched final (starts stayed at 1); the session ends after
  the utterance; an utterance spoken before any choice is filed with the
  first choice, not matched.

Regression (`probe-regression.mjs`, 50/50, live production):

- **Tour:** auto-opens on first visit; Step 1→2→3 of 3 via Next; "Try the
  demo" closes; no re-open on reload; re-opens from hero "Take the tour";
  Skip closes.
- **Share link:** copies the production `?fresh=1#demo` URL — verified by
  **real clipboard read-back**; fresh open empties the inbox and strips
  the param; a fresh call files PIP-1001 again; plain reload keeps
  tickets.
- **Scenario paths:** Maya → Resolved, Jordan → Resolved, Sam reschedule
  → Resolved, Sam cancel → Cancelled, Decline files a fresh Open ticket
  (§2).
- **Callback scheduling:** from the outcome panel, sets `callbackAt` +
  "Callback scheduled — …", moves the ticket to Scheduled, **persists
  across reload**. Cancelled tickets never offer scheduling: no
  scheduler, no assign control, no note form in the cancelled detail.
- **Inbox filters incl. Cancelled:** counts All (2) / Scheduled (1) /
  Cancelled (1); the Cancelled filter lists exactly 1 ticket.
- **Assign + note:** assignee stored from the inbox detail; note saved on
  the ticket.
- **Dashboard:** Call history lists both calls; search "Maya" shows
  1 of 2; **Clear search renders with matches** and empties the query.
- **Business settings:** empty business name refused inline
  ("Business name can't be empty.") and the field reverts to the saved
  name.
- **Real CSV/JSON downloads** with genuine ticket data (both tickets).
- **Voice picker mid-line switch** to Warm UK: aria-pressed true, the
  greeting line appears at most once in the transcript (the line is not
  duplicated by the switch).
- **Mute/pause:** Voice on ↔ Voice muted and Pause voice ↔ Play voice
  toggle correctly both ways.
- **Clear saved tickets** empties the store **and** clears both the inbox
  and dashboard search boxes.
- **Honest labelling:** "Simulated" / "synthetic data only" present
  throughout.
- **390px:** zero horizontal overflow on load, on the scenario picker,
  and in a call (beat 2) — passed live earlier in the round; the final
  clean 390px re-run was environment-blocked (§7). The 390px iPhone-UA
  voice part above also ran clean.
- **Zero console errors, zero page exceptions, zero failed requests** in
  every final green run (documented abort classes excluded — §7).

## 6. Defects found

**None.** No product defect was found in any of the 193 checks.

## 7. Probe bugs and environment failures (every one re-run green or re-evidenced)

Probe bugs (probe, not product — each fixed with a named passing re-run):

1. **Call-end detector:** my first D1 run used "Try another scenario" as
   the end marker, but that button also exists in the live call controls —
   calls stopped after one tap and 11 checks failed on the unfinished
   tickets. Fixed to the outcome panel's "Run it again"; re-run 55/55.
2. **Over-broad "0:00" check:** the live call clock legitimately starts
   at 0:00; the spec's rule is about talk time on tickets/history/exports.
   Scoped the check to inbox/dashboard talk-time contexts; re-run 55/55.
3. **Utterance expectation:** I expected stub "Thursday morning" to be
   unmatched at Jordan's slot beat; the matcher maps it to the thu-am
   slot chip by explicit rule and advances the call (correct behaviour —
   verified in `app/voice.tsx`). Rewrote that part as a matched-utterance
   test; re-run 39/39.
4. **Detail regex:** "Caller talk time0:06" has no space in textContent;
   fixed the regex; re-run 39/39.
5. **Tour handling:** the regression probe's loader dismissed the tour
   before the tour checks ran, and its "Try the demo" click resolved to
   the nav link behind the tour overlay. Fixed both (raw load for the
   tour section; tour-card-scoped click); re-run 50/50.
6. **Callback timing:** the outcome panel exists only in the view right
   after a call ends (a reload lands on the picker); moved scheduling
   into that view; re-run 50/50.
7. **Hash navigation:** a hash-only `goto` does not reset app state, so
   the picker never appeared for the voice-picker section; return via
   "Try another scenario" instead; re-run 50/50.
8. **390px stub:** the 390px probe initially ran without the speech stub,
   so headless Chrome showed no mic button and the timer check could not
   run. Fixed by installing the stub; the clean re-run was then blocked
   by the egress outage below.

Environment failures (re-evidenced, never counted as product results):

- **Browser process deaths** ("Target page, context or browser has been
  closed") in the first D1H/D23 runs under memory pressure; fixed with
  `--disable-dev-shm-usage --no-sandbox`; both probes then passed fully
  (20/20, 39/39).
- **Egress-proxy outage:** repeated `ERR_TIMED_OUT` navigations and
  26–45 s CONNECT establishments through the relay; direct curl through
  the same egress proxy also timed out in the same windows, proving the
  fault is upstream of my relay and of the product. Affected runs were
  re-run green when the path recovered (regression 50/50 after two
  environment-blocked attempts). The **390px probe's final clean re-run
  remained blocked** at the end of the round (four navigation retries,
  all `ERR_TIMED_OUT`, while single-connection curl through the same
  path eventually returned 200 slowly). Its overflow checks had already
  passed live earlier in the round (§5); the 390px listening-timer text
  is the one check without a clean pass — the same timer component was
  verified counting live at desktop width (D23) and the 390px iPhone-UA
  voice part passed (voice probe).
- **Documented abort classes excluded** from failed-request counting:
  PIP's own voice-line `.mp3` fetch aborted when a reply tap stops
  playback, and the 1.8 MB demo GIF aborted when navigating away
  mid-download. Both are probe-induced in-flight aborts, observed with
  zero console errors.

## 8. What could not be verified here (the user's phone test)

- **No real audio was heard anywhere in this round.** Headless Chrome has
  no speakers and no microphone. Speech recognition is proven only via
  stubbed results (scripted transcripts delivered through a fake
  `SpeechRecognition` + fake `getUserMedia` installed before page load);
  talk durations are real wall-clock seconds. A stub result is never
  reported as heard audio.
- **Real audible voice, real speech recognition, real iOS push-to-talk
  taps, and the real-device 390px layout** are NOT verifiable here — they
  are the user's phone test in real Safari, never claimed as heard.
  iOS behaviour was verified headlessly with an iPhone UA + stub, which
  is not a phone test.

## 9. Open condition

**SHIP — subject to** the user's batched phone test (real voice input,
iOS push-to-talk, live timer, 60 s cap, 390px layout in real Safari).
Production already serves this build; nothing was merged, deployed, or
changed by this QA round. The 390px clean re-run should be repeated when
the egress path is healthy, for completeness of the record.

## Appendix — evidence locations

- Probes + run logs: `/home/hatch/pip-qa-prod-merge-p6/` (`probe-d1.mjs`
  → `d1.log` 55/55; `probe-d1h.mjs` → `d1h.log` 20/20; `probe-d23.mjs` →
  `d23.log` 39/39; `probe-voice.mjs` → `voice.log` 29/29;
  `probe-regression.mjs` → `regression.log` 50/50; `probe-390.mjs` →
  `m390.log`, environment-blocked final re-run).
- Real export downloads: `d23-export.csv`, `d23-export.json`,
  `reg-export.csv`, `reg-export.json` in the same directory.
- Identity: served chunks in `identity/`, fresh build worktree
  `build-1fa35ed/` (commit `1fa35ed`). The repo was left as found; no
  source was modified and production was not touched.
