# QA Report — PIP AI Reception Desk, Phase 2 Fix Round (e24e372)

- **QA agent:** independent QA (did not build this round). All checks below are my own fresh probes; builder claims were treated as unverified until re-tested. No builder scripts were used.
- **Date:** 2026-12-09, ~22:00–22:40 EST (Dec 10, 2026, 03:00–03:40 UTC)
- **Live Preview URL verified:** https://pip-ai-reception-desk-2ranpq9r9-rtumma756.vercel.app — this exact URL, never the plain alias and never the older `97i207xgg` Preview.
- **Repo:** https://github.com/Rtumma756/pip-ai-reception-desk, branch `main`. Workspace checkout HEAD `e24e372ebb60e46e6f7c10d8b978472efb5d95ac` (verified: `git rev-parse HEAD`). `e24e372` = "Fix round: Cancelled ticket status + filter, double-period nit, voice-switch stale-timeout race". Parent commit `32cbb8c` = Phase 2.
- **Prior QA report (regression context only, not evidence):** `docs/QA-REPORT-PHASE2.md` (CONDITIONAL SHIP, zero product defects, one trivial copy nit — Observation 1, the double period).
- **Deployment under test:** `dpl_5TsFx7KY5kZQ3xYhR9bnPwUwfg7U`, state READY (per task handoff; the Vercel dashboard READY field itself was not directly verified — no `VERCEL_TOKEN` in this environment. The material fact — this exact deployment URL serves the `e24e372` code — is verified in §1).

## Verdict: CONDITIONAL SHIP

Everything this agent could verify without a live browser passes: the deployed Preview serves byte-for-byte the `e24e372` build (local build chunk identical to the deployed chunk), and a targeted diff of the deployed app chunk against the Phase 2 app chunk shows exactly the three claimed fixes and nothing else functional. Build and lint pass; all 63 MP3s are live and byte-identical; the production alias still serves Phase 1.

The verdict stays CONDITIONAL SHIP, not SHIP, for one reason: **the live interactive checks this round exists to prove were not run by this agent.** This subagent cannot operate a live browser (no browser control tools), so the Sam cancel path end to end, the voice-switch race probe, and the full live regression suite are **NOT VERIFIED** here — they are outstanding and must be run by a browser-capable agent on the new Preview before handover, and the user's phone test in real Safari remains the final proof (as in every prior round, no audio was heard anywhere here either). The conditions are listed in §7. Nothing failed; nothing was waived — the outstanding items are unrun, not passed.

## 1. Deployment identity — PASS (static, byte-level)

- **Preview returns HTTP 200** (16,952 bytes HTML), demo markers present.
- **Served code is the `e24e372` build — proven by byte identity, not by string-spotting alone:**
  - Local `npm run build` in the workspace at `e24e372` produced app chunk `.next/static/chunks/1l9mul9but7f0.js` (31,448 bytes), **byte-identical** (`cmp` clean) to the deployed Preview chunk `/_next/static/immutable/chunks/23geh3zhodxzv.js` (31,448 bytes). Only the filename hash differs; content is identical.
  - The other four deployed chunks (`0c0hxoamwjsbw`, `1q8whztc7zr3n`, `33bg37e2fthuf`, `43bk5qwc6yr3x`) are **byte-identical** to the Phase 2 round's copies — unchanged, as expected for a one-file fix.
  - The Phase 2 app chunk was `3zcz55_zyapba.js` (31,328 bytes); the new one is 120 bytes larger, consistent with the fix.
- **Old-vs-new app-chunk diff (segment diff, old `3zcz55_zyapba.js` vs new `23geh3zhodxzv.js`):** every changed segment maps to one of the three fixes below, plus the identifier renames that ripple from the one added `useRef` (minifier re-letters `af/ag/ah…`). No other functional change exists in the deployed bundle.
- **Production alias untouched:** https://pip-ai-reception-desk-rtumma756.vercel.app returns 200 with **0** occurrences of `scenario-picker` / `Jordan Lee` — still the Phase 1 build. Nothing was merged or deployed to production by this round.
- **Not directly verified:** the Vercel dashboard `READY` field for `dpl_5TsFx7KY5kZQ3xYhR9bnPwUwfg7U` (no API token here); the deployment URL serving the `e24e372` code is the verified fact instead.

## 2. Fix 1 — Cancelled ticket status + filter — PASS (in source and in the deployed bundle; live E2E NOT RUN — see §7)

Source diff (`git show e24e372 -- app/demo.tsx`, 29 insertions / 7 deletions, `app/demo.tsx` only) and the deployed-bundle diff agree on every element:

- **Beat-5 status:** `4===b?"Callback logged":g?"Cancelled":"Resolved"` in the deployed chunk (was `…"Callback logged":"Resolved"`), where `g = sc.id === "reschedule" && action === "cancel"` (`isCancel`). A cancel path now files `Cancelled` at beat 5; Maya/Jordan paths have `isCancel === false` and still file `Resolved` — the other statuses are untouched by construction, and the diff shows no change to any other status branch.
- **Bucket:** deployed `ticketBucket` is now `return"Cancelled"===a?"Cancelled":"Resolved"===a?"Resolved":"Scheduled"===a||"Callback logged"===a?"Scheduled":"Open"` — the `Cancelled` check comes **before** `Resolved`, so a `Cancelled` ticket can never leak into the Resolved bucket. `Resolved`, `Scheduled`/`Callback logged`, and `Open` mappings are unchanged.
- **Filters:** deployed filter list is `["All","Open","Scheduled","Resolved","Cancelled"]` (was `["All","Open","Scheduled","Resolved"]`).
- **Outcome copy:** deployed cancel branch reads `Ticket ${W} cancelled.` (was `resolved.`); the two other branches still read `Ticket ${W} resolved.` — the change is scoped to the cancel branch only.
- **Live E2E NOT RUN:** the Sam Rivera cancel path end to end on the Preview — ticket ending `Cancelled` in the live ticket panel and detail view, appearing under the Cancelled filter and NOT under Resolved, other statuses unaffected in live state — was not executed by this agent (no live browser). Required before handover; see §7, condition C1.

## 3. Fix 2 — Double period — PASS (in source and in the deployed bundle; rendered text NOT observed live — see §7)

- **Source:** `app/demo.tsx:175` now reads `` `Thanks, Sam. I found your appointment — ${EXISTING_APPT} Would you like to move it, or cancel it?` `` and `EXISTING_APPT = "Friday at 11:00 a.m."` (`demo.tsx:152`), so the rendered string is `…Friday at 11:00 a.m. Would you like…` — a single period.
- **Deployed bundle:** the beat-2 template is `I found your appointment — ${f} Would you like to move it, or cancel it?` — the extra `.` after `${f}` present in the Phase 2 chunk (`${f}. Would`) is gone. The old-vs-new chunk diff shows this as the only change in that segment.
- **Not observed rendered live:** no browser was driven, so the line was not seen on screen or in a live transcript by this agent. The template + constant in the deployed bundle determine the rendered text deterministically; a live eyeball check rides along with condition C1 (§7).

## 4. Fix 3 — Voice-switch stale-timeout race — PASS (guard structurally present in the deployed bundle; live race probe NOT RUN — see §7)

- **Source:** `audioGenRef = useRef(0)` added (`demo.tsx:581`); `stopAudio` bumps it (`audioGenRef.current += 1`, line 629); each `tryAudioLine` captures its own generation (`const gen = ++audioGenRef.current`, line 651); the 5 s load-timeout is now a no-op when stale (`if (gen !== audioGenRef.current) return;`, line 670).
- **Deployed bundle:** the same guard is present in minified form — a new `useRef(0)` (`af=(0,c.useRef)(0)`); `stopAudio` is now `ai=()=>{af.current+=1;…}`; `tryAudioLine` captures `let e=++af.current`; the timeout is now `h=window.setTimeout(()=>{e===af.current&&(d.pause(),d.removeAttribute("src"),d.load(),g(!1))}` — the old unconditional `d.pause(),d.removeAttribute("src"),d.load(),f(!1)` is gone. The stale-timeout path can no longer pause a newer line or resolve `false` (which is what triggered the TTS re-speak of the old line in the old voice).
- **Scope check:** the guard is also the only change in the audio path — `onended`/`onerror`/`onplaying` wiring and the `play()` call are unchanged apart from identifier renames, so the fix does not alter normal playback behaviour.
- **Live race probe NOT RUN:** switching voices mid-call while a line is still loading, and demonstrating the full current line re-playing from the start in the NEW voice (with audio source / playing events / transcript evidence), was not executed by this agent (no live browser). This is the highest-risk item in the round and must be proven live; see §7, condition C2.

## 5. Build + lint — PASS (workspace copy at `e24e372`)

- `npm run build`: **exit 0** — compiled successfully (Next.js 16.5.1 Turbopack), TypeScript passed, static pages generated. Log: `/tmp/pip-qa-fixround/build.log`.
- `npm run lint`: **exit 0, 0 errors, 5 warnings** — the same five pre-existing warnings as the Phase 2 round (four `@next/next/no-img-element` on `app/page.tsx`, one unused var in `scripts/deploy-vercel.mjs`). None introduced by this fix round. Log: `/tmp/pip-qa-fixround/lint.log`.
- **Fresh clone NOT possible — finding, not a failure of the build:** a fresh `git clone` of `Rtumma756/pip-ai-reception-desk` succeeded, but `origin/main` is still `32cbb8c` (Phase 2) and `e24e372` is **not on GitHub** — `git checkout e24e372` fails (`pathspec did not match`), and the workspace is 1 commit ahead of `origin/main`. The fix commit exists only in the local workspace; the Preview deployment was made from local files (via the deploy script), not from a Git push. The workspace build above is therefore the build of record, and the byte-identity proof in §1 ties that exact code to the deployed Preview. **The fix commit should be pushed to GitHub** so the repo matches what is deployed; until then no fresh-clone verification of `e24e372` is possible.

## 6. Voice lines — all 63 Phase 2 MP3s live on the NEW Preview — PASS

- **Live fetch (curl, all 63, own fresh script `/tmp/pip-qa-fixround/mp3check.sh`):** HTTP 200, `audio/mpeg`, sizes **byte-identical** to the workspace files — **63/63 pass, 0 fail**. (Files: `a1 a2 a3-thu-am a3-thu-pm a3-wed-am a4-thu a4-wed a5-thu a5-wed r1 r2 r3-thu-am r3-thu-pm r3-wed-am r3-cancel r4-thu r4-wed r4-cancel r5-thu r5-wed r5-cancel` × `warm-us warm-uk calm`.)
- No decode re-run this round: the files are byte-identical to the workspace pack that the Phase 2 round already decoded (durations 1.60–10.84 s, peaks −7.8 to −1.7 dB, no clipping, no silence-only files), and the served bytes are the same bytes.

## 7. What was NOT verified — conditions on this ship

This agent has no live-browser tooling, so the following were **not run** and are **not passed**. They are conditions, not waivers:

- **C1 — Sam cancel path, live E2E (browser-capable agent):** run the Sam Rivera cancel path end to end on the new Preview — the ticket must end with status `Cancelled` in the live ticket panel and in the detail view, appear under the Cancelled filter and NOT under Resolved, the outcome body must read `Ticket … cancelled.`, and the other statuses (Maya/Jordan Resolved, Decline Open, abandoned Scheduled) must be unaffected. Also eyeball Sam beat 2 rendering `Friday at 11:00 a.m. Would you like…` (single period) on screen.
- **C2 — Voice-switch race, live probe (browser-capable agent):** dedicated probe — switch voices mid-call, ideally while a line is still loading, and demonstrate the full current line re-playing from the start in the NEW voice, with named evidence (which line, which voices, audio source, `playing` events, transcript/capture). If it does not re-play fully, that is a FAIL — report exactly what happened. The guard is proven present in the deployed code (§4); only its live behaviour is outstanding.
- **C3 — Full live regression (browser-capable agent):** all Phase 2 scenario paths (Maya, Jordan, Sam including Sam's non-cancel paths), Maya regression, Tickets inbox filters + detail + localStorage persistence, voice picker (Warm US / Warm UK / Calm, mid-call switch), Decline, Replay, mute/pause, hero six-state strip, D-1 anchors, D-2 beat-0 sync, O-1 poster, 390 px zero overflow, reduced motion, honest `Simulated` labelling, zero console errors/exceptions/failed assets. The prior round passed all of these on the Phase 2 build; the chunk diff in §1 shows the only deployed-code changes are the three fixes, but a live re-run is still required by the standing full-E2E rule.
- **C4 — User's phone test in real Safari (final proof):** 390 px in real Safari, real-voice audibility and naturalness (Warm US vs Warm UK vs Calm), and the Sam cancel flow by hand. No audio was heard anywhere in this round — headless/cloud browsers have no speakers; all audio verification here is by measurement (fetch, byte identity, `playing`-event structure in code) only.

## Defects found

None. No product defects found in this round. The three claimed fixes are each present and correctly scoped in the deployed `e24e372` build, with no other functional change in the deployed bundle.

| ID | Severity | Defect | Evidence |
|----|----------|--------|----------|
| — | — | None. | §§1–6 |
| F-1 | Process (not product) | Fix commit `e24e372` is **not pushed to GitHub** — `origin/main` is still `32cbb8c`; the Preview was deployed from local files. No fresh-clone build/lint of `e24e372` is possible until it is pushed. | §5 |
| O-1 (Phase 2) | Observation — FIXED | Double period in Sam beat 2. Fix verified in source and deployed bundle (§3). | Phase 2 report, Observation 1 |

## Remaining limitations

1. **No live browser in this round** — everything interactive (call flows, inbox, voice switching, layout at 390 px, console) is outstanding per §7, conditions C1–C3. This report's PASSes are source + deployed-bundle + build/lint + asset checks only.
2. **No audio heard** — naturalness of the Jordan/Sam lines and the three voices is decided only by the user's phone test (C4).
3. **Vercel dashboard READY field** for `dpl_5TsFx7KY5kZQ3xYhR9bnPwUwfg7U` not directly verified (no API token); the deployment URL serving the `e24e372` build is the verified fact instead.
4. **Fresh-clone build/lint** not possible until `e24e372` is pushed (§5).
5. **Fallback legs not re-run** (audio-blocked → honest note; audio-blocked + synth voices → browser TTS). Both were proven in the two prior rounds and the fallback code is unchanged in this round except for the generation guard, which the §4 diff shows does not alter the fallback path.

## Recommendation

**CONDITIONAL SHIP for the Phase 2 fix round as a preview for the user's phone test** — give the user the **new Preview URL** (`https://pip-ai-reception-desk-2ranpq9r9-rtumma756.vercel.app`), not the production alias (still Phase 1). The fixes are proven in the deployed code and the build is clean, but the ship is conditional on the browser-capable agent clearing C1 (Sam cancel E2E), C2 (voice-switch race probe) and C3 (full live regression) on this Preview, and on the user's phone test (C4). Also owed: push `e24e372` to GitHub so the repo matches the deployment. Still owed after ship: live-browser UAT and the user's phone test (390 px in real Safari + real-voice audibility + his pick among the three voices).

## Environment notes (for the record)

- QA scratch under `/tmp/pip-qa-fixround/` (`preview.html`, `prod.html`, `chunk-*.js` downloaded from the new Preview, `build.log`, `lint.log`, `mp3check.sh`, `live-mp3/`). Prior round's scratch in `/home/hatch/pip-qa-phase2/` (its `chunk-3zcz55_zyapba.js` was the Phase 2 baseline for the §1 diff).
- Fresh clone at `/tmp/pip-qa-fixround/fresh/` (HEAD `32cbb8c`; `e24e372` absent — see §5).
- No browser was launched and no builder probe scripts were used. All deployed-code evidence comes from `curl`-fetched chunks plus a local `npm run build` of the workspace at `e24e372`.
