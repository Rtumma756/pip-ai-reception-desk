# PIP Phase 9 — builder QA report (independent QA follows separately)

Date: 2026-12-11. Branch `pip-rebrand-wholesome`, base `531de1d`,
build commit `5d1923e`. Spec: `docs/PHASE9.md`.
Preview: https://pip-ai-reception-desk-mrz4z8cw1-rtumma756.vercel.app
Deployment `dpl_FXtPvb2acgNm1ULVjGUX6dEqMq1L` (target null, alias [] —
Preview only). Marker verification after build: hero phone-capture
checklist item, after-hours toggle, morning-queue section in served
HTML; `voices/calm/urgent-988.mp3` serves 200 at 87,021 bytes.
Production/aliases untouched; `dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN` not
re-pinned. Deploy via `node scripts/deploy-vercel.mjs` (Preview only).

## What was built

- **Urgent escalation** (`app/safety.tsx`): fixed 8-item red-flag
  list; 911 / 988 / Ontario Poison Centre 1-800-268-9017 / Health811
  branches; URGENT-priority ticket, Needs human, routed Nurse Alex,
  timeline event; reachable from call start and mid-call via chips
  and explicit voice keywords; composes with handoff. PIP never
  triages/assesses; "this demo cannot call for help" stated.
- **Privacy notice**: non-blocking call-opening banner (spec §2
  rationale: never delays urgent, never breaks beats), expanded
  first hearing with Kokoro "Hear notice", one-line after
  (`pip-privacy-seen-v1`); also on the incoming screen.
- **Identity gate**: state-don't-confirm two identifiers (full name +
  case reference or synthetic DOB-style code), never health-card;
  Maya's confirmed reference beat counts as one identifier; verified
  → synthetic disclosure; failed → no disclosure, general info, or
  callback-to-number-on-file ticket (Priya — Reception). FAQ needs
  no gate.
- **After-hours**: simulated-clock toggle (8:40 p.m.) judged against
  settings open/close times; emergency preamble → urgent tier or
  next-business-day morning queue with promised window
  ("Next business day by 10:00 a.m. Toronto time"); morning-queue
  view in Command Center (urgent first); labels/timeline/search/
  export fields.
- **FAQ**: hours / directions & parking / services / what-to-bring
  answered from business settings only (new address/parking/
  whatToBring/open/close settings); editing settings changes the
  answer; empty fields answer honestly; no ticket filed.
- **Phone capture**: optional synthetic callback number in intake +
  ended-call screen, format-tolerant validation, graceful invalid
  handling, stored on ticket, shown in panel/detail/morning queue,
  search + CSV/JSON export, timeline event. Hero checklist now
  truthfully says "Callback phone captured (simulated)".

Splits for the 92,160-byte deploy cap (behaviour-neutral): ticket
store → `app/business.tsx`; handoff/negotiation constants →
`app/scenarios.tsx`; staff ticket actions → `useTicketActions` in
`app/review.tsx`; new `app/safety.tsx`.

## Voice lines

13 new Kokoro lines × 3 voices = 39 MP3s
(`scripts/gen-voices-phase9.py`): privacy-notice, urgent-menu,
urgent-911, urgent-988, urgent-poison, urgent-811, faq-intro,
identity-ask, identity-failed, identity-ok, afterhours-preamble,
afterhours-queued, phone-ask. Speak text = on-screen text; every
MP3 < 90 KB (verified; longest calm/urgent-988 87,021 bytes).
Several lines were shortened and Calm sped up on number-heavy lines
to meet the cap — words on screen match the recordings.
Dynamic lines (FAQ answers, identity disclosure) use exact-text
browser TTS (`tts:` line ids) so a settings edit can never make a
recording lie.

Headless voice limits, plainly: no mic/speakers in headless probes.
Voice was judged via stubbed recognition (urgent + FAQ keywords
interrupt correctly, heard turn + talk time saved), transcript and
timer state only. Real audio/recognition/iOS push-to-talk remain
for the user's phone test in real Safari.

## Checks run

- `npx tsc --noEmit` clean; `npm run lint` 0 errors (7 pre-existing
  warnings); `npm run build` clean.
- `node scripts/verify-phase9.mjs` — **57/57 PASS**: privacy
  first/subsequent; urgent at start (988) and mid-call (911, poison,
  811) with URGENT tickets; identity pass (code variant + after
  reference beat) and fail (wrong reference, no disclosure,
  number-on-file ticket); FAQ four topics + settings-edit answer +
  no ticket; after-hours routine queue + promise + morning queue,
  after-hours urgent, close-time edit flips the clock; phone
  invalid/valid/stored, booking without phone; search (morning
  queue, phone digits); CSV/JSON Phase 9 fields read literally;
  handoff regression; multi-call unique ids; review queue +
  Command Center figures; 390px zero overflow; stubbed-voice
  urgent/FAQ; zero app console errors (external concept-GIF tunnel
  failures in this sandbox excluded, poster fallback intact).
- Regression: `verify-rebrand.mjs` 39/39, `verify-rebrand-fixround.mjs`
  26/26 (both against the Phase 9 build; rebrand script's checklist/
  phone-claim checks updated to Phase 9 truth). The older Phase 5
  `verify-fixround.mjs` fails on pre-existing rebrand subtitle text
  — not a Phase 9 regression, not used as a gate.
- File sizes: demo.tsx 87,842; safety.tsx 25,087; business.tsx
  53,350; globals.css 57,699 — all < 92,160. No MP3 over cap.

## Deviations / notes for independent QA

1. Privacy notice is non-blocking by spec decision (§2), not an
   interstitial.
2. Maya's gate accepts both 1042 and 1043 (her Phase 7 beat treats
   either as confirmed).
3. Identity records are shown in-scene (synthetic, labelled) so the
   demo is playable; this is not identity proofing and says so.
4. Simulated clock models one evening time against open/close
   settings; weekends/holidays not modelled.
5. An urgent flag mid-call persists on the ticket even if the caller
   then completes a booking (priority/needs-human preserved) — staff
   still owe the urgent follow-up.
