# PIP Phase 8 — fix-round builder report (D-1–D-7)

Date: 2026-12-11. Builder fix round responding to
`docs/QA-REPORT-PHASE8-INDEPENDENT.md` (CONDITIONAL SHIP, 149 checks:
138 passed / 9 failed / 2 blocked). Branch `phase8-complete-flow`,
code commit `b6a538f` on top of `7339639`. **Preview only — production
and every alias untouched, no merge.** Independent re-QA still required
before any production decision; this report is builder evidence, not
independent QA.

Preview: https://pip-ai-reception-desk-m1gptuig2-rtumma756.vercel.app
(`dpl_4KwCL57WN9fYJCVsVZ7Hmia4DcCK`, `target: null`, `alias: []` —
created by the existing `scripts/deploy-vercel.mjs`; no alias moved,
`dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN` not re-pinned). Deploy log: 206
files uploaded, **no skipped files**. Preview `/` 200; served chunks
contain the fix markers (`America/Toronto` ×2, "None on this ticket",
"Staff review queue", "Callback agreed on the call", `neg-offer-today`).
Production https://pip-ai-reception-desk-rtumma756.vercel.app `/` 200
(20,645 B, same as independent QA measured) with **zero** Phase 8/fix
markers in HTML or any served chunk — still Phase 7. The VM cannot
drive the Preview interactively; behaviour was verified on a local
production build of the exact code commit + Preview HTTP/chunk
identity, same limitation as independent QA.

## Defect-by-defect

- **D-1 MEDIUM matcher guesses — FIXED.** Negotiation matching
  (`app/voice.tsx`) now parses each chip's day/time/part and requires
  spoken day/time/part to be consistent with the chip it would pick.
  Bare "tomorrow" / "tomorrow afternoon" / "yes tomorrow" /
  "tomorrow at three" during a today-3 p.m. offer are no-match (beat
  stays, clarify); bare "today"/"tomorrow" during a tomorrow offer
  likewise; "afternoon" against tomorrow-3 vs tomorrow-4 is ambiguous
  → no-match. Unambiguous answers still match ("three", "today at
  three", "tomorrow morning"/"ten", "four", "yes", decline). 22
  matcher cases probed across both offers, plus agree/alt/decline taps.
- **D-2 MEDIUM device-local "Toronto time" — FIXED.** New
  `torontoParts()`/`torontoSlotLabel()` (`app/business.tsx`, Intl
  `timeZone: "America/Toronto"`) drive `negotiationFor()`,
  `callbackSlots()` (staff adjust + scheduler), displayed clinic
  timestamps, and export filenames. Stored label format unchanged, so
  existing records are compatible. Evidence: Asia/Kolkata device at
  20:38 IST (=10:08 EST) now gets the today-3 p.m. offer and Toronto
  slot list; slot matrix passed for Asia/Kolkata / America/Toronto /
  UTC, Toronto 14:29 vs 14:30 negotiation boundary, Toronto midnight,
  DST spring-forward (2026-03-08 01:30 EST and 03:30 EDT) and
  fall-back repeat hour (2026-11-01 01:30 EDT and EST).
- **D-3 MEDIUM derived duplicate timeline — FIXED.** `deriveTimeline()`
  coverage map: stored `callback-agreed-in-call`/`callback-adjusted`
  cover derived `callback-scheduled`; `slot-adjusted` covers derived
  `slot-booked`. Detail timeline, CSV, and JSON each show exactly one
  callback event with its real timestamp, before and after staff adjust.
- **D-4 LOW rapid staff actions reorder — FIXED.** Rank reordering now
  applies only to filing-moment event types within 1 s (preserving the
  handoff-after-inbound fold, re-probed); staff/later events keep real
  timestamp/insertion sequence. Rapid approve→adjust lists approved
  before adjusted.
- **D-5 LOW approve doesn't prefill scheduler purpose — FIXED.**
  Inbox scheduler default purpose reads the ticket's approved purpose,
  and `CallbackScheduler` syncs its field when the prop changes while
  untouched (typed purposes never overwritten). Probed: approve with no
  callback → purpose input becomes "… · approved slot" → scheduling
  stores it exactly once, `callbackSource: "post-call"`.
- **D-6 LOW review panel omits case reference — FIXED.** Intake summary
  gains a Case reference row (value, or honest "None on this ticket").
  Probed with Maya 1042.
- **D-7 LOW adjust erases agreed-in-call history — FIXED.**
  `adjustCallback` preserves `callbackAgreedInCall`; only
  `callbackSource` becomes `"staff-adjusted"`. CSV "Callback agreed in
  call" stays Yes and JSON `true` after adjustment (probed).

QA blocked items, now verified by builder probe: staff-note save
persists to the ticket; exact dashboard counts asserted on a seeded
2-ticket store (Total 2 / Open 0 / Scheduled 0 / Resolved 1 /
Cancelled 1).

## Checks

`scripts/verify-phase8-fixround.mjs` (headless Chromium, stubbed
clock/timezone, matcher via `__pipMatchSpeech` — no mic, real audio
never claimed): **53/53 passed** against the local production build of
`b6a538f`, including handoff R1 + timeline-order fold, alt/decline
taps, 390 px zero overflow at negotiation, zero in-app console/page
errors. `next build` clean, `tsc --noEmit` clean, lint 0 errors /
7 pre-existing warnings.

File sizes (cap 92,160, all under): business 38,200 · callback 23,306 ·
demo 83,084 · layout 625 · page 15,170 · panels 7,947 · review 12,999 ·
scenarios 14,942 · share 2,347 · speech 12,768 · tour 8,231 ·
voice 29,145.

## Limitations

Real audio/recognition accuracy, iOS Safari push-to-talk, and the 60 s
cap end-to-end remain phone-only (user phone test in real Safari is the
final proof per the pre-handover gate; hosted-DB items N/A,
localStorage-only). Preview verified by HTTP/chunk identity + local
exact-commit behaviour, not interactive drive. Independent re-QA of
this fix round is still required before merge/production.
