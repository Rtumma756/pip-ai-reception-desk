# Independent QA — PIP Phase 6: voice capture & talk timer

**Verdict: CONDITIONAL SHIP** — no defects found; one condition (live-browser UAT on the Preview, including the iOS push-to-talk tap-through — see §9). Do not merge to production until the condition clears.

- **Date:** 2026-12-11 (EST; probe runs ~03:17–04:00).
- **Preview verified (live):** https://pip-ai-reception-desk-ixh7ab3s2-rtumma756.vercel.app — deployment `dpl_22BsvBrqYk43pfiAJcv4Eeadyu8y`, commits `d302fc6` + `87ee2f2` on `origin/main`.
- **Production:** https://pip-ai-reception-desk-rtumma756.vercel.app — verified untouched (still the older build; §1).
- **Spec:** `docs/PHASE6.md` (authority), with `docs/PHASE3.md` / `PHASE4.md` / `PHASE5.md` for the regression.
- **QA agent:** independent — I did not build this code. All probes were written from scratch in `/home/hatch/pip-qa-p6-ind2/` (`probe.mjs`, `probe2.mjs`, `probe3.mjs`, `probe3-local.mjs`, `switch-probe.mjs`, `identity.mjs`, `relay.mjs`). Nothing in `/home/hatch/pip-qa-p6-ind/` or `/home/hatch/pip-qa-phase6-builder/` was read, run, or reused, and the builder's `docs/QA-REPORT-PHASE6.md` was used as scope reference only, never as evidence.
- **Method:** headless Chromium (Playwright, `~/.cache/ms-playwright/chromium-1255`) driven against the **live Preview**, with `SpeechRecognition` / `webkitSpeechRecognition` and `getUserMedia` **stubbed** (a stub result is never reported as heard audio — see §8). Fresh browser contexts per section; zero console errors / page exceptions / failed requests in every section (one documented filter: `.mp3` `ERR_ABORTED` when speech is deliberately stopped mid-play — mute/pause/switch — is expected, not a failure).

## Counts

| Surface | Passed | Failed | Not tested |
|---|---|---|---|
| Live Preview: A tour/share | 20 | 0 | 0 |
| Live Preview: B Phases 1–5 regression | 39 | 0 | 0 |
| Live Preview: C Phase 6 voice (stubbed) | 65 | 0 | 0 |
| Live Preview: D dashboard/settings/actions/390px | 25 | 0 | 0 |
| **Live Preview subtotal** | **149** | **0** | **0** |
| Local build of HEAD: E iOS push-to-talk | 10 | 0 | — (see below) |
| **Total executed** | **159** | **0** | — |
| Live Preview: E iOS push-to-talk | — | — | **10 (blocked — VM-wide egress outage, §7)** |

The 10 iOS checks **passed on a fresh local `next start` build of HEAD** whose page chunk is byte-identical to the Preview's (§1), but they are recorded as **NOT TESTED on the live Preview** — the egress outage (§7) made the Preview unreachable before the live iOS run could start. They are folded into the §9 condition (live-browser UAT must include the iOS tap-through).

No single uninterrupted run covered every section: the VM egress degraded mid-round (a tab crash in one run, a SIGTERM of one exec, then a full egress outage). Each section passed in full in its own clean run against the **same** Preview deployment; no check was edited to pass — probe bugs found along the way are listed in §7, and every one of them failed the *probe*, not the product (the product's own numbers stayed self-consistent throughout, e.g. talk-time sums).

## 1. Identity — the Preview serves the Phase 6 build; production is a different, older build

Fresh clean build of HEAD in a new worktree (`/home/hatch/pip-qa-p6-ind2/wt`, `npm ci`, `npm run build` green, `npm run lint` 0 errors / 6 pre-existing warnings — §2). Served chunks fetched with `curl` and compared by SHA-256 against that build:

| Served chunk | Size | Result |
|---|---|---|
| `1q8whztc7zr3n.js` | 16,905 B | byte-identical to local `0uyl-6artxdov.js` |
| `24741q079giz6.js` | 229,921 B | differs from local `2780rbq3xw2gf.js` — minifier/module-id bytes only (common prefix 227,566 B, common suffix 1,397 B; sampled middle shows identical module code with renamed locals, e.g. `HeadManagerContext`) |
| `43bk5qwc6yr3x.js` | 189,325 B | differs from local `40x24_svp_9bi.js` by 29 vs 32 bytes in one spot — minifier reordering only; **byte-identical to production's copy of the same chunk** |
| `turbopack-19dr8k-3m82lf.js` | 10,548 B | byte-identical |
| `33bg37e2fthuf.js` | 14,024 B | byte-identical |
| **`3v_r3keq-s541.js` (page chunk)** | **64,079 B** | **byte-identical to local `31f4sryo_821u.js`; contains all 8 Phase 6 markers: `You said`, `Not matched`, `cap-60s`, `Caller talk time`, `stopped at 60 seconds`, `Listening`, `Caller said`, `talkTimeSecs`** |
| `0c0hxoamwjsbw.js` | 112,594 B | byte-identical |

5 of 7 chunks byte-identical; the other 2 are framework chunks whose only differences are minifier/module-id bytes, not app code. The page chunk — the app code — is byte-identical to a fresh build of HEAD.

**Production is a different build:** its page chunk is `41n1z6po0_5fr.js`, 60,415 B, contains **no** Phase 6 markers (but does contain Phase 4's "Business dashboard"), and its HTML differs from the Preview's. Production untouched. The feature commit is the feature change only: `d302fc6` touches `app/business.tsx`, `app/demo.tsx`, `app/globals.css`, `app/voice.tsx` plus the two docs files; `87ee2f2` (HEAD) touches only `docs/PHASE6.md` and `docs/QA-REPORT-PHASE6.md` (Preview record).

## 2. Build + lint at HEAD

- `npm ci` clean, `npm run build` exit 0 (Next.js 16.5.1 / Turbopack, 4 static pages).
- `npm run lint` exit 0, **0 errors, 6 warnings** — the same 6 pre-existing warnings as Phases 3–5 (four `no-img-element` on `app/page.tsx`, one `exhaustive-deps` in `app/demo.tsx`, one unused var in `scripts/deploy-vercel.mjs`). No new warnings.
- File sizes: `app/demo.tsx` **81,776** bytes (claim 81,776 — exact), `app/voice.tsx` **23,666** bytes (claim 23,528 — see O-1), both far under the 92,160-byte upload cap. The split is behaviour-neutral per the full regression (§5).

## 3. Phase 6 feature — every design point verified live on the Preview

All with stubbed recognition (scripted transcripts delivered through a fake `SpeechRecognition` + fake `getUserMedia` installed before page load; durations are real wall-clock seconds).

1. **Split first** — §1 + §2 + full regression (§5). Behaviour-neutral: confirmed.
2. **Capture — matched.** Stub "Thursday morning" at Maya beat 2 after a real ~3.0 s utterance: live transcript shows `You said: “Thursday morning” · matched “Thursday morning works” · 0:03`; the beat advances (confirm line shown); the filed ticket keeps `heard: "Thursday morning"`, `matchedLabel: "Thursday morning works"`, `talkSecs: 3`; live panel shows `Caller talk time 0:03`; diagnostics log `result-final: Thursday morning · 0:03`.
3. **Capture — unmatched.** Stub "purple monkey dishwasher" (2.1 s): saved as a caller line `Not matched — tap a reply · 0:02`, plain error `Heard "purple monkey dishwasher" — that didn't match any reply. Try again, or tap a reply.`; the beat does **not** advance (thank-you chips still offered); desktop keeps listening (button stays "Listening… tap to stop", timer re-armed at 0:00); the utterance persists on the filed ticket (`matched: false`).
4. **Capture — before the first choice.** Unmatched stub at beat 0 (no ticket yet): kept in the live transcript (`Not matched — tap a reply · 0:02`), zero tickets filed; tapping the first reply files the ticket **with** the earlier utterance on it.
5. **Live recording timer.** `role="timer"` in the mic-hint area: `Listening… 0:01` at ~1.2 s, `0:02–0:03` just before the final result; interim `Heard: “Thursday morning”` updates live; timer **resets per utterance** (second session starts at `0:01`, not `0:04`).
6. **Per-utterance duration.** Wall-clock from recognition start to final result, exact: 3 s → `0:03`, 1 s → `0:01`, 2 s → `0:02` (a 3.6 s utterance in an early probe run measured `0:04` — the product measured correctly; the probe's wait was long, see §7).
7. **Total talk time.** 3 + 1 + 2 s sums to `Caller talk time 0:06` on the live panel, the inbox ticket detail, and `· Talk 0:06` in the dashboard call history. A tap-only ticket shows **no** talk time anywhere (no `0:00` noise): no `Caller talk time` row on the live panel, no `Talk` on its history row, JSON `callerSaid: []`, `talkTimeSecs: 0`.
8. **60 s auto-stop.** Interim results every ~5 s (keeps the 15 s watchdog disarmed); cap fires at **~60–61 s** with exactly the spec message — "That's a long message — I've got it, let me confirm what I heard." Mic stops; the text is still saved as a not-matched caller line with `1:00` + `stopped at 60 seconds`; the beat does **not** advance (slot chips still offered — never auto-matched); ticket has `talkSecs: 60, capped: true, matched: false`; live panel `Caller talk time 1:00`; diagnostics log `cap-60s` with the saved text.
9. **Persistence + export.** Utterances + durations survive reload (ticket detail still `Caller talk time 0:06`, all three voice sub-lines present). CSV gains `Caller said` + `Talk time` columns; the row carries `"Thursday morning" (0:03, matched "Thursday morning works") | "purple monkey dishwasher" (0:02, not matched)` and Talk time `0:06` (CSV quote-doubling verified). JSON gains `callerSaid` (array of `{text, talkSecs, matched, matchedLabel, capped}`), `talkTimeSecs: 6`, `talkTime: "0:06"`. **Real downloads** captured via the Download buttons: CSV `pip-tickets-2026-12-11.csv` and JSON are byte-identical to the generator-hook output. Heard words are searchable: "dishwasher" finds the ticket in **both** the inbox search and the dashboard history search.
10. **Diagnostics.** `pip-voice-diag-v1` records `result-final` with durations (`Thursday morning · 0:03`), `cap-60s` with saved text, `watchdog-15s`, `mic-prime-failed`, `start-attempt`; the in-page "Voice diagnostics" disclosure lists the recent events with durations.
11. **Honest labelling unchanged.** "Simulated — no real calls" and "synthetic data only" present on the demo bar, hero, fineprint, and ticket copy.
12. **Carried-over fix.** Dashboard "Clear search" now renders **with matches** (not only on zero matches) and one tap clears the query — verified live.

## 4. Carried-over rules — all still hold (code + stubbed behaviour)

- **iOS push-to-talk:** verified on the local build of HEAD (live-Preview run blocked, §7): with an iPhone UA the mic hint reads "Push-to-talk: one tap, one reply"; recognition is created with `continuous: false`; one tap = one start (`__stubStarts` +1); after an unmatched utterance the session ends and **no timer auto-restart** follows (starts unchanged after 2 s); after a matched stop, no restart either. Code confirms the only `start()` paths are the button gesture and the desktop-only `onend` restart (guarded by `!isIOSDevice()` + `wantListening`, which iOS never sets).
- **Timer refusal never reported as a blocked mic:** the `onerror` not-allowed path is reached only from a user-tap start; a priming failure (`NotAllowedError`) reports the plain blocked-mic message and never starts recognition; the next tap starts a fresh session.
- **getUserMedia priming:** stubbed prime resolves before every start; a forced prime failure logs `mic-prime-failed` and blocks the start.
- **Plain-language mic errors:** blocked → site-settings guidance; `not-allowed` recognition error → same; watchdog → "Voice input timed out — no speech heard. Tap the mic to try again, or tap a reply."
- **15 s watchdog:** silence (no results) fires at ~15 s with the plain timeout message, logs `watchdog-15s`, mic stops.
- **Mic recovers after recognition error (Q4-2):** after a `not-allowed` error the next tap starts a fresh session immediately — no waiting for the watchdog.
- **Matcher unchanged:** "Thursday" alone → null; "Thursday morning/afternoon", "please book it" → its own chip, "yes" → a yes chip, "It's Maya Patel" → its own chip, nonsense → null; rebook checked before missed.
- **Cancelled tickets never offer scheduling:** cancel outcome shows no scheduler; Cancelled filter lists the ticket; cancelled detail has no assign select, no note form, no scheduler, and reads "Cancelled — no further action".
- **Always free:** no paid-service hosts contacted in any run (only `raw.githubusercontent.com` for the two concept GIFs and `vercel.live`, the platform's own host). No keys, no spending, no audio recorded or stored — heard text only.

## 5. Full Phases 1–5 regression (live Preview, 39 checks, all pass)

- **Tour:** auto-opens first visit, 3 steps (Answer a call → PIP files a ticket → Find it in the inbox), Skip on every step, Done closes, `pip-tour-seen-v1` written, absent on repeat visit, "Take the tour" re-opens at step 1, Escape closes.
- **Share link:** "Link copied — it opens the demo fresh."; `?fresh=1` empties stored tickets, strips itself from the address bar, lands on the picker; plain reload keeps tickets.
- **Scenario paths:** Maya full call (Thu a.m. + outcome scheduling → Scheduled with callback time on ticket, live panel, and inbox), Jordan full call, Sam reschedule (new slot `Thursday at 10:30 a.m.`), Sam cancel (Cancelled), Decline (Open — message taken, schedulable from the declined view).
- **Callback scheduling:** slots generated from the real clock (Today/Tomorrow, 10:00 a.m. / 2:00 p.m. / 4:00 p.m.); re-scheduling and inbox-detail scheduling work; status persists across reload.
- **Re-file hint:** marking a live call's ticket Resolved from the inbox shows "Changed from the inbox…" on the live panel; the next reply re-files the beat status and the hint disappears.
- **Voice picker / mute / pause:** mid-line switch to Warm UK re-speaks the greeting in Warm UK **exactly once** (verified by `play()` counts with the src attribute — see §7), old voice not replayed, greeting PIP line appears exactly once; mute toggles Voice on/muted; pause toggles Pause/Play voice.
- **Dashboard / settings / actions:** Total calls 2, history newest-first, assign Dr. Lee persists and shows in detail + history, note persists and shows, Mark resolved on an Open ticket works and the button then disappears, profile rename reflects in the demo bar + persists, empty name refused inline with the saved profile untouched and the field reverted.
- **390px:** zero horizontal overflow on load, in a call, and on the dashboard (`scrollWidth == clientWidth == 390`); mic hint fits (282 px).
- **Zero console errors / page exceptions / failed requests** in every section on the live Preview.

## 6. Defects

**None.** 0 fail across 159 executed checks. No product defect was found in this round.

## 7. Observations (not defects)

- **O-1 — builder size claim is 138 bytes off on `voice.tsx`.** The builder's report says 23,528 bytes; the committed file at `d302fc6` is **23,666** bytes (`demo.tsx` 81,776 matches the claim exactly). Both are far under the 92,160 cap; this is a claim inaccuracy, not a product issue.
- **O-2 — CSV "Talk time" for a no-voice ticket is `0:00`.** The generator always writes `fmtTalkSecs(0)` for the Talk time column, even for tap-only / pre-Phase-6 tickets, while the panel, detail, and history show nothing (per spec §4). The spec's "no 0:00 noise" rule is written for the display surfaces, and §6 doesn't say to omit it from exports — so this is recorded as a question for the parent, not a defect. If the intent is "no 0:00 anywhere", it's a one-line export change.
- **O-3 — probe bugs found and fixed during the round (all failed the probe, never the product):** (a) share button's accessible name is its aria-label ("Share this demo — copy link"); (b) tour Skip button is labelled "Skip tour"; (c) duration expectations that didn't account for the probe's own wait time (a 3.6 s utterance correctly measured `0:04`); (d) CSV quote-doubling in the raw file (the parsed cell matches the spec example); (e) a `currentSrc` measurement that lags a newly assigned audio `src` — the voice-switch check now reads the `src` attribute, which is what proved the switch correct (and briefly made it look like the old voice replayed); (f) "Mark resolved" needs an Open ticket — both full calls end Resolved, so the check now uses a Decline ticket; (g) Decline lives on the incoming screen, before Answer.
- **O-4 — environment flakiness in this round (not product):** one headless tab closed mid-run (run 5, during the 60 s cap wait; the cap passed cleanly in runs 3 and 6); one exec SIGTERM'd at 31 s (run 7); the Preview's `load` event timed out twice under egress slowness (worked on retry). **VM-wide egress outage from ~03:44 EST onward:** every external host timed out — `example.com`, `raw.githubusercontent.com`, `vercel.com`, the Preview and the production alias, direct and via the relay. It had not recovered after ~25 minutes of checks. This blocked only the live-Preview iOS run (§9 condition covers it).
- **O-5 — my own relay needed one fix:** the first version decided CONNECT success on the first TCP chunk; under slowness the proxy's `200` headers can arrive split, so it now buffers until `\r\n\r\n`. Chrome also needs `--ignore-certificate-errors` here because the egress proxy MITMs TLS (curl works; Chrome reports `ERR_CERT_AUTHORITY_INVALID` without it). Test-harness-only flags, noted for the record.

## 8. What could and could not be heard / checked

- **Heard: nothing.** Headless Chrome has no speakers and no real microphone; no audio was heard anywhere in this round. PIP's lines were verified by `play()` events with the exact MP3 URL (voice pack + line id), never by listening.
- **Recognition: stubbed only.** Every "spoken" result was a scripted transcript delivered by a fake `SpeechRecognition` installed before page load, with a fake `getUserMedia`. Durations are real wall-clock seconds; the matcher, capture, timer, cap, and diagnostics are the code paths a real result would take — but whether real speech is recognised, and how the mic behaves, is decided only by real Safari.
- **Not checked live on the Preview:** the iOS push-to-talk run (10 checks — passed on the byte-identical local build; §9 condition). Everything else in scope was checked live on the Preview.
- **Not in scope / not attempted:** real audio recording (out of scope — heard text only, confirmed), any production change, any code change (none made), any merge.

## 9. Open conditions for the parent

1. **Live-browser UAT on the Preview** (tap-through, not headless) — the standing open condition. It must include the iOS push-to-talk tap-through (one tap = one utterance, no auto-restart) since the headless live run was blocked by the egress outage, plus the usual render/390px pass.
2. **User's phone test in real Safari** (batched at the end of all phases, per the standing rules) — real voice input, the live timer, and the 60 s cap in real Safari are decided only there.
3. Then **production merge + batched phone test**, as usual. (O-2 is a question, not a merge blocker — confirm whether CSV `0:00` for no-voice tickets is acceptable.)

## Evidence

- Probe + logs (all under `/home/hatch/pip-qa-p6-ind2/`): `probe.mjs` (+ `probe-run6.log`: A/B/C clean, 131 PASS; `probe-run8.log`: A/B re-confirmed, 59 PASS), `probe2.mjs` (+ `probe2-run3.log`: D full, 25 PASS), `probe3-local.mjs` (+ `probe3-local-run1.log`: E on local build, 10/10 PASS), `switch-probe.mjs` (voice-switch isolation), `identity.mjs` (+ `identity/` chunk downloads and hashes), `relay.mjs` (CONNECT relay), `wt/` (fresh worktree at HEAD with clean `npm ci` + build).
- `report.json` / `report2.json` / `report3.json` in that directory hold the per-run machine records (the last full-probe runs ended in environment crashes, so the authoritative counts are the per-section logs cited above, not a single summary file).
