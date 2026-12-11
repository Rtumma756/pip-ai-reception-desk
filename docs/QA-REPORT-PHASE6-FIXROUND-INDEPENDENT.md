# Independent QA — PIP Phase 6 fix round (Defects 1–3)

**Verdict: SHIP** — no defects found in 208 independently executed checks
(0 failed, 0 blocked on the product). One open condition: the parent's
live-browser UAT on the Preview, then the production merge + batched phone
test (§9). Do not merge until the condition clears.

- **Date:** 2026-12-11 (EST; probe runs ~05:05–06:00).
- **Fix-round Preview verified:** https://pip-ai-reception-desk-mfynm7dyb-rtumma756.vercel.app
  — deployment `dpl_DSBDm6izJ5MUxQFgNb9LB4objhnD`, fix commit `1fa35ed`
  (docs commit `02a8d66`). Identity re-verified from scratch (§1) — the
  served page chunk is byte-identical to a fresh local build of `1fa35ed`.
- **Production:** https://pip-ai-reception-desk-rtumma756.vercel.app —
  verified untouched (serves a different, older page chunk; §1).
- **Spec:** `docs/PHASE6.md` (authority). The builder's
  `docs/QA-REPORT-PHASE6-FIXROUND.md` was read for scope only, never as
  evidence; the builder's probes in `/home/hatch/pip-fixround6/` were
  never read, run, or reused.
- **QA agent:** independent — I did not build this code. All probes were
  written from scratch in `/home/hatch/pip-qa-p6fix-ind/` (`driver.mjs`,
  `relay.mjs`, `probe-d1.mjs`, `probe-d1h.mjs`, `probe-d23.mjs`,
  `probe-regression.mjs`, `probe-r2r5.mjs`, `probe-gif.mjs`).
- **Method:** headless Chromium (Playwright, `~/.cache/ms-playwright/
  chromium-1255`) against the **live Preview** for the great majority of
  checks, via a local unauthenticated CONNECT relay to the authenticated
  egress proxy (credentials from env only, never logged). `SpeechRecognition`
  / `webkitSpeechRecognition` and `getUserMedia` were **stubbed** where the
  spec calls for voice input — a stub result is never reported as heard
  audio (see §8). Zero console errors / page exceptions / failed requests
  in every final green run (two documented, root-caused abort classes are
  excluded — see §7).

## Counts

| Surface | Passed | Failed | Blocked / not tested |
|---|---|---|---|
| D1: exact 6-call sequence, one profile, frozen-ticket audit (live) | 81 | 0 | 0 |
| D1 hardening: mid-call picker escape + standalone re-file (live) | 21 | 0 | 0 |
| D2 + D3: mixed export + search, both places (live, stubbed voice) | 35 | 0 | 0 |
| Regression R1: tour + share link + persistence + labelling (live) | 18 | 0 | 0 |
| Regression R3: voice picker mid-line switch, mute/pause (live) | 10 | 0 | 0 |
| Regression R3-390: 390px zero overflow, load + in-call (live) | 3 | 0 | 0 |
| Regression R4: 60 s cap (live, stubbed) | 7 | 0 | 0 |
| Regression R2 + R5: callback/filters/assign/note/dashboard/settings/clear + iOS push-to-talk (live) | 33 | 0 | 0 |
| **Total** | **208** | **0** | **0** |

A GIF root-cause probe ran 3/4 (see §7): its one non-pass is an
environmental inconclusive (the 1.8 MB demo GIF still downloading over
the slow relay at +23 s), not a product failure — zero failed requests
and zero console errors on that run.

## 1. Identity — the Preview serves the fix commit; production is untouched

Fresh clean build of `1fa35ed` in the repo (`npm run build` exit 0;
`npm run lint` exit 0, **0 errors, 6 warnings** — the same 6 pre-existing
warnings as Phases 3–6). Served chunks fetched with `curl` and compared
by SHA-256 against that build:

| Served chunk | Size | Result |
|---|---|---|
| `1q8whztc7zr3n.js` | 16,905 B | byte-identical to local `0uyl-6artxdov.js` |
| `24b5bqoo-rqhf.js` | 229,921 B | differs from local `2780rbq3xw2gf.js` (229,625 B) at **one** position (char 227,567) — minifier/module-id bytes only, same framework-chunk pattern as prior rounds |
| `43bk5qwc6yr3x.js` | 189,325 B | differs from local `40x24_svp_9bi.js` (189,328 B) at **one** position (char 173,074) — minifier bytes only |
| `turbopack-19dr8k-3m82lf.js` | 10,548 B | byte-identical |
| `33bg37e2fthuf.js` | 14,024 B | byte-identical |
| **`0vshmkr_0uupy.js` (page chunk)** | **64,380 B** | **byte-identical to local `3j0fqm8d3lni-.js`; sha `6bfee774df7f7b67…`** |
| `0c0hxoamwjsbw.js` | 112,594 B | byte-identical |

5 of 7 chunks byte-identical; the other 2 are framework chunks differing
at a single byte position each. The page chunk — the app code — is
byte-identical to a fresh build of `1fa35ed`. The repo was left checked
out at `02a8d66`, as found (I had checked out `1fa35ed` only to build);
no source files were modified.

**Production is a different build:** its page chunk is
`41n1z6po0_5fr.js` (60,415 B); the Preview serves `0vshmkr_0uupy.js`.
Production untouched; nothing was merged.

## 2. Defect 1 — my own verdict: NOT a product defect on this build; hardening holds

### Reproduction evidence (mine, not the builder's)

The exact 6-call UAT sequence ran in **one** browser profile on the
**live Preview** (`probe-d1.mjs`, 81/81 PASS), store + counter dumped
after **every** step, each finished ticket frozen and byte-compared after
every later step:

| Step | Store after step |
|---|---|
| fresh `?fresh=1` | 0 tickets, counter unset |
| 1. Maya (rebook) | PIP-1001 Resolved, "Thursday morning works", Thu 10:30 a.m., 11 turns |
| 2. Jordan (new patient) | + PIP-1002 Resolved, "A check-up — Thursday morning", 11 turns |
| 3. Sam reschedule | + PIP-1003 Resolved, "Move it to Thursday morning" |
| 4. Sam cancel | + PIP-1004 Cancelled, "Cancelled (was Friday at 11:00 a.m.)" |
| 5. Sam #2, inbox-mark-Resolved mid-call, then reply | PIP-1005 filed after 1st choice as "Call in progress — intake"; inbox mark sets Resolved; re-file hint shown; next reply re-files it to "Open — ticket created" with **exactly one** PIP-1005; finishes Resolved, "Move it to Thursday morning" |
| 6. Decline | + PIP-1006 "Open — message taken", 0 turns; counter `1007` |

Final store: **exactly 6 tickets, PIP-1001–PIP-1006, counter 1007**.
Every ticket's number, caller, status, preferred slot, outcome,
transcript length and `createdAt` intact; every frozen record
byte-identical from the moment it was filed to the end of the sequence.
**No corruption, no renumbering, no phantom ticket was reproduced** —
in the exact sequence or in any other path I drove.

**My verdict: D1 as filed is not a product defect on this build.**
That is my own conclusion from my own runs, and it agrees with the
parallel `docs/D1-INVESTIGATION.md` finding ("not a defect —
UAT-session accounting"): the phantoms map to genuine extra call-runs
in the UAT session (re-runs file a new ticket each time by design —
"nothing falls through the cracks" — so a session with re-runs holds
more tickets than the six named calls).

### The hardening, verified directly (not on trust)

- **Mid-call picker escape** (`probe-d1h.mjs`, part A, 10/10): Maya
  filed PIP-1001 mid-call (5 turns), left via "Try another scenario"
  mid-call, started Jordan — Jordan filed its own PIP-1002 Resolved,
  Maya's record byte-identical afterwards, counter 1003. The earlier
  ticket is untouched and the new call files its own ticket.
- **Standalone re-file case** (`probe-d1h.mjs`, part B, 11/11): Maya
  filed after the first choice, marked Resolved from the inbox
  mid-call, hint "Changed from the inbox — … the next reply re-files
  the ticket with the call's status." shown, next reply re-filed to
  "Open — ticket created" with exactly one ticket; finished Resolved
  with 11 turns; hint gone after the call ends.
- **Cross-scenario guard in `persistTicket`** (`app/demo.tsx`
  ~line 1339: refuses to overwrite a stored record whose scenario
  differs, claims a fresh number instead): verified by code read. Its
  trigger is **unreachable from the single-tab UI** — `start()`,
  `decline()` and (now) `backToPicker()` all null `filedIdRef`, so no
  UI path hands `persistTicket` a stale cross-scenario id — which is
  itself why D1 never reproduced. The guard is defense-in-depth for a
  restored page / second tab, not a fix for an observed overwrite. The
  spec'd same-call re-file rule is untouched (proven by the step-5
  re-file above).
- **Caveat (pre-existing, out of scope, not observed):** two tabs
  writing the same origin's store concurrently can still lose a ticket
  on a last-write-wins race (both load the same array, both push, the
  second save overwrites the first). The builder noted the same. I did
  not observe it and did not test it; it is not a D1 finding.

## 3. Defect 2 — export talk time (mixed set, real downloads)

Live Preview, stubbed voice (`probe-d23.mjs`, 35/35 PASS). Maya
tap-only (PIP-1001) + Jordan stubbed-voice (PIP-1002) with two known
utterances: "purple monkey dishwasher" (2 s, not matched) and "Thursday
morning" (3 s, not matched) — durations are real wall-clock seconds
from recognition start to final result; the texts are scripted stub
results, never claimed as heard audio. Talk total 0:05.

Real downloads via the Download CSV / JSON buttons
(`pip-tickets-2026-12-11.csv`, `pip-tickets-2026-12-11.json`):

```csv
PIP-1001,Maya Patel,Missed appointment,Rebook missed appointment,Resolved,Thursday at 10:30 a.m.,Confirmed — see you Thursday,,,Unassigned,,2026-12-11T05:3x:xxZ,,
PIP-1002,Jordan Lee,New-patient booking,New-patient booking — first visit (check-up),Resolved,Thursday at 10:30 a.m.,Confirmed — see you Thursday,,,Unassigned,,2026-12-11T05:3x:xxZ,"""purple monkey dishwasher"" (0:02, not matched) | ""Thursday morning"" (0:03, not matched)",0:05
```

- CSV: Maya's **Talk time cell is blank** and Caller said blank; Jordan's
  Talk time is `0:05`, Caller said lists both utterances with durations
  and "not matched".
- JSON: Maya `"talkTime": null, "talkTimeSecs": 0, "callerSaid": []`;
  Jordan `"talkTime": "0:05", "talkTimeSecs": 5, "callerSaid": [both
  utterances with text/talkSecs/matched]`.
- UI agrees: Maya's ticket detail shows **no** "Caller talk time" row
  and her dashboard history row shows no Talk; Jordan's detail shows
  "Caller talk time 0:05" and her history row shows "· Talk 0:05".
- The live recording timer showed "Listening… 0:01/0:02" while waiting
  for each stub (`role="timer"`), and desktop continuous recognition kept
  the **same** session live after the first not-matched final (starts
  stayed at 1; the hook re-arms the utterance clock — the second
  utterance measured 3 s from the re-arm, as designed).

## 4. Defect 3 — search indexes spoken / transcript words, both places

Same mixed set (`probe-d23.mjs`):

| Query | Inbox | Dashboard |
|---|---|---|
| "Thursday morning" | 2 tickets (Maya via transcript/preferred + Jordan via callerSaid) | "2 of 2" |
| "dishwasher" (heard word) | 1 ticket (Jordan) | "1 of 2" |
| "purple monkey" (heard words) | 1 ticket (Jordan) | — |
| "thursday morning works" (multi-word) | 2 tickets (every word required, both satisfy it) | — |
| "thursday banana" / "banana" | 0 tickets | "0 of 2" |

One fix covers both places, as claimed. Clearing the search restores
both lists.

## 5. Full regression (Phases 1–6, live Preview unless noted)

- **Tour:** auto-opens first visit; Step 1→2→3 of 3 via Next; "Try the
  demo" closes; no re-open on reload; re-opens from hero "Take the
  tour"; Skip closes.
- **Share link:** `?fresh=1` empties the inbox and strips the param —
  twice; a plain reload keeps tickets; a fresh call files PIP-1001
  again after a clear.
- **Scenario paths:** all five call paths + Decline verified in the D1
  sequence (§2); each files a fresh Open/Resolved/Cancelled ticket.
- **Callback scheduling:** from the outcome panel (first slot chip),
  sets `callbackAt` + "Callback scheduled — <label>", **persists across
  reload**, and moves the ticket to **Scheduled** status (by design —
  `scheduleCallback` sets `status: "Scheduled"`). Cancelled tickets
  never offer scheduling: the cancelled detail has no scheduler, no
  assign control, no note form, and reads "no further action".
- **Inbox filters:** All 2, Resolved 0 (Maya moved to Scheduled by the
  callback — see above), Scheduled 1, Cancelled 1, Open 0; the
  Cancelled filter lists exactly 1 item.
- **Assign + note:** Maya assigned to "Priya — Reception" from the
  inbox detail (stored); note "Called back — confirmed Thursday
  10:30." saved on the ticket.
- **Dashboard:** "Call history — 2 calls", stat cards present, history
  rows with talk time only where voice exists (§3). **Settings:**
  empty business name is refused inline ("Business name can't be
  empty.") and the field reverts to the saved name.
- **Clear saved tickets:** empties the store **and** clears both the
  inbox and dashboard search boxes.
- **Voice picker:** mid-line switch to Warm UK — the greeting line
  appears exactly once in the transcript; Warm UK shows aria-pressed.
  **Mute/pause:** Voice on ↔ Voice muted and Pause voice ↔ Play voice
  toggle correctly.
- **390px:** zero horizontal overflow on load and in a call (beat 2).
- **60 s cap (stubbed):** interim results every ~5 s keep the watchdog
  disarmed; the cap fires at ~60 s with exactly "That's a long message
  — I've got it, let me confirm what I heard."; the text is saved as a
  not-matched caller line with `1:00` + "stopped at 60 seconds"; the
  diagnostics log (`pip-voice-diag-v1`) records `cap-60s`.
- **iOS push-to-talk (live Preview, iPhone UA, 390px, stubbed):** mic
  hint reads push-to-talk; one tap = one recognition start; recognition
  created with `continuous: false`; **no timer auto-restart** after an
  unmatched final (starts stayed at 1 after 2.5 s).
- **Honest labelling:** "Simulated — no real calls" and "synthetic data
  only" present on the demo bar, hero, fine print, and ticket copy.
- **Real downloads:** CSV/JSON with genuine ticket data (§3); a second
  mixed export in the regression set was not re-downloaded — the D2/D3
  downloads are the evidence.
- **Zero console errors, zero page exceptions, zero failed requests**
  in every final green run (with the two documented abort classes
  excluded — §7).

## 6. Defects found

**None.** No product defect was found in any of the 208 checks.

## 7. Probe bugs found and fixed (probe, not product — every one re-run green)

1. **D1 status assertion:** I compared the Decline ticket's status with
   strict equality to `"Open"`; the real status is `"Open — message
   taken"`. Fixed to a prefix match; re-run 81/81.
2. **D1 failed-requests check:** `.mp3` `ERR_ABORTED` entries — tapping a
   reply stops PIP's voice line mid-play, aborting its audio fetch.
   Expected probe-induced behaviour (same class documented in prior
   rounds); filtered with a named comment; re-run 81/81.
3. **D23 restart assumption:** I waited for a *new* recognition start
   after an unmatched final, but desktop uses `continuous: true` — the
   same session stays live and the hook re-arms the utterance clock.
   Fixed to deliver the second utterance to the same instance; re-run
   35/35.
4. **D23 detail scoping:** my Maya-detail check sliced the whole page
   body and caught the *live* ticket panel's talk-time row for Jordan's
   finished call. Scoped the check to `.ticket-detail`; re-run 35/35.
5. **D23 timing:** the second utterance measured 4 s, not 3 s, because
   my waits summed to ~3.75 s after the re-arm — the product measured
   correctly; the probe waited too long. Shortened the wait; re-run
   35/35.
6. **D23 CSV parsing:** CRLF line endings left a `\r` on the last cell
   and the JSON rows use key `ticket`, not `id`. Fixed the parser and
   the lookup; re-run 35/35.
7. **D23 tour race:** the tour overlay appeared after my fixed 2.5 s
   wait on a slow relay load and intercepted a click. Now waits
   explicitly for the tour; re-run 35/35.
8. **Regression R2 filter matching:** filter buttons read `"All (2)"`,
   not `"All 2"`; and after callback scheduling Maya is **Scheduled**,
   not Resolved (my expectations were wrong on both counts — the code
   sets `status: "Scheduled"`). Fixed; live re-run 33/33.
9. **Regression R2 reload path:** after a reload the page already lands
   on the picker, so there is no "Try another scenario" button to click.
   Removed the stale click; live re-run 33/33.
10. **GIF `ERR_ABORTED` (R1 first run):** the 1.8 MB `pip-demo.gif`
    from `raw.githubusercontent.com` aborted when the probe navigated
    away mid-download. Root-caused with `probe-gif.mjs`: the GIF is
    valid (HTTP 200, 1,826,500 B, GIF 960×540 via curl in 2.9 s); left
    alone on the page it raised **zero** failed requests and **zero**
    console errors — it was simply still downloading over the slow
    relay at +23 s. Navigation-aborted in-flight external-asset fetches
    are excluded with this documented cause. The one GIF-probe check
    that did not pass ("GIF fully loaded when left alone") is recorded
    as environmental-inconclusive, not a product result.
11. **Relay wedged mid-round:** the CONNECT relay stopped forwarding
    (3× 45 s curl timeouts) while direct egress-proxy curls returned
    200 in ~1 s. Restarted the relay process; live loads recovered
    (200 in ~17 s). All runs affected by the outage were re-run green
    on the live Preview.

## 8. What could and could not be heard / checked

- **No real audio was heard anywhere in this round.** Headless Chrome
  has no speakers and no microphone. Speech recognition is proven only
  via stubbed results (scripted transcripts delivered through a fake
  `SpeechRecognition` + fake `getUserMedia` installed before page
  load); talk durations are real wall-clock seconds. A stub result is
  never reported as heard audio.
- **Real voice input, iOS push-to-talk, the live timer, and the 60 s
  cap in real Safari are decided only by the user's phone test** —
  iOS behaviour was verified headlessly with an iPhone UA + stub (§5),
  which is not a phone test.
- **Live render was verified directly** (headless Chromium against the
  live Preview URL, not just the local build) for D1, D1-hardening,
  D2/D3, R1, R3, R3-390, R4, and the R2+R5 re-run. The R2+R5 set was
  also run once against a local `next start` build of the exact fix
  commit while the relay was wedged; that run's only failures were the
  two probe-expectation errors above and the wedged-relay GIF failures,
  and the set was then re-run green **live**, which is the evidence
  that counts.

## 9. Open condition

**SHIP — subject to:** the parent's live-browser UAT on the Preview
(tap-through, including the iOS push-to-talk tap-through), then the
production merge + batched phone test. Real voice / iOS push-to-talk /
live timer / 60 s cap in real Safari are decided only by the user's
phone test.

## Appendix — evidence locations

- Probes + run logs: `/home/hatch/pip-qa-p6fix-ind/` (`probe-d1.mjs`
  → `d1-run3.log` 81/81; `probe-d1h.mjs` → `d1h2.log` 21/21;
  `probe-d23.mjs` → `d23e.log` 35/35; `probe-regression.mjs` →
  `reg3.log` 46/53 with the 7 failures root-caused in §7 and re-run in
  `probe-r2r5.mjs` → `r2r5-live2.log` 33/33; `probe-gif.mjs` root-cause
  run 3/4).
- Real export downloads from the D2/D3 run: `/tmp/p6fix-ind-export.csv`,
  `/tmp/p6fix-ind-export.json`.
- The local `next start` server used for the identity build and the
  one wedged-relay fallback run (port 3102) has been stopped, as has the
  relay. The repo was left at `02a8d66`, as found; no source was
  modified and nothing was merged.
