# PIP base merge + Phase 9 LOW fix round — independent QA

Verdict: **SHIP** (to Preview / next phase; production untouched, user's
phone test remains final proof).

- Under test: branch `pip-wholesome-merge` @ 34e6272 (merge of
  phase8-whitelist f416ea3 into pip-rebrand-wholesome 752dc52 + Phase 9
  LOWs D1/D2/D3), own worktree `~/workspace/pip-merge-qa-wt`, branch
  `pip-wholesome-merge-qa`. No app code modified by QA.
- Method: local production build (`next build` clean, TypeScript ok;
  `next start` :3192), headless Chromium, **stubbed SpeechRecognition**
  (no mic/speakers — spoken lines judged by exact on-screen text +
  recording URL requested + generation-script strings). Preview
  https://pip-ai-reception-desk-99q926ep9-rtumma756.vercel.app
  (dpl_5vwrdDWs5ebbHpxbL7esGaSCVaVn): root 200 with rebrand/simulated
  markers via curl; all 9 urgent MP3s 200 (below). Headless browser
  could not reach Preview (ERR_TUNNEL_CONNECTION_FAILED egress), so
  interactive verification is on the identical local production build.
- Production https://pip-ai-reception-desk-rtumma756.vercel.app not
  touched, no alias move, never re-pinned to
  dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN.
- User decisions honoured: Dec 11 standing checkout approval; Dec 12
  tight-whitelist freeze — low idiom clear-rate not counted a defect.

## Numbers

| Probe | Result |
|---|---|
| Independent probe `scripts/verify-merge-independent.mjs` (new, fresh inputs) | **58/58** |
| verify-whitelist (builder, re-run) | 630/630, wrong commits 0/478, clear 134/134 |
| verify-phase9-fixround (re-run) | 20/20 |
| verify-phase9 (re-run) | **57/57** (builder's GIF-timeout fail did not recur) |
| verify-merge (re-run) | 20/20 |
| verify-rebrand / verify-rebrand-fixround (re-run) | 39/39, 26/26 |
| verify-phase8-fixround (re-run; builder could not) | 49/53 — 4 fails all superseded, see below |
| Build / lint | build clean; lint 0 errors, 6 warnings |
| File sizes app/*.tsx | max demo.tsx 87,875 B, all ≤ 92,160 B |

## 1. Merge integrity

- Matcher byte-identical: `git diff phase8-whitelist pip-wholesome-merge
  -- app/matcher.tsx` = 0 bytes (16,532 B). Frozen, untouched.
- Toronto negotiation port present (scenarios.tsx torontoParts/
  torontoSlotLabel) and working: offer "callback today at 3:00 p.m.
  Toronto time", stored "Today · Fri, Dec 11 · 3:00 PM (afternoon)",
  agreed-in-call (independent B18/B20; phase8-fixround Kolkata-device
  D-2 checks pass).
- D-7 port present (review.tsx:517 preserves callbackAgreedInCall) and
  working: staff adjust-callback changed time to 2:00 PM while
  agreed-in-call stayed true (B27).
- Review queue New→Reviewed→Approved stored (B25–B29); slot/callback
  approve + adjust work; case reference shown in detail (B24).
- Routing R1–R4 present (review.tsx ROUTING_RULES); observed live:
  urgent/handoff → Nurse Alex (R1), Jordan → Dr. Lee, Maya/Sam →
  Priya — Reception; manual reassign wins, assigneeSource=manual (B30).
- Two-tab sync: ticket filed in tab 1 visible in tab 2 store (D1).
- Timeline order/dedup: no duplicate phone event; phase8-fixround
  timeline-fold + single callback event checks pass.
- Callback purpose sync (D-5): phase8-fixround purpose checks pass
  ("Confirm the rebooked appointment · approved slot", carried once).
- Rebrand: white/ice-blue front-desk hero, mascot, "Sample activity —
  simulated" activity cards, Command Center present with store-derived
  figures (phase9-fixround CC urgent count matches store); rebrand
  probes 39/39 + 26/26.
- Phase 9 safety: urgent red-flag script verbatim, privacy notice
  first call, two-identifier gate (fail = no disclosure, verified
  identity path in verify-phase9 57/57), after-hours queue + promised
  window, FAQ from settings with no identity check and no ticket filed
  (independent C10–C12).

## 2. Phase 9 LOWs

- **D1 PASS**: phone captured three times with fresh numbers
  (647-555-0111 → 0122 → (647) 555 0133): exactly ONE phone-captured
  timeline event, detail + stored number updated to 647-555-0133,
  still single after full call and in JSON export (B11–B13, B23, B34).
- **D2 PASS**: urgent menu on screen exactly "If this could be an
  emergency, please hang up and call 911 now. I can't assess symptoms,
  and this demo cannot call for help."; urgent-menu.mp3 requested (B2/B3).
- **D3 PASS**: 988 line exactly "Call or text 988 — Suicide Crisis
  Helpline. If you might act, call 911. This demo cannot call.";
  poison exactly "Call the Ontario Poison Centre: 1-800-268-9017. This
  demo cannot call."; recordings requested (B5/B6, B9/B10). Speak text
  = on-screen text = scripts/gen-voices-phase9.py strings (verbatim
  match checked in source).
- MP3s ×3 voices on Preview, all 200: calm menu 83,757 / 988 70,509 /
  poison 78,765; warm-uk 60,525 / 67,821 / 68,589; warm-us 60,525 /
  68,397 / 70,893 bytes. Distinct hashes per voice locally.

## 3. Voice (stubbed SR)

- Whitelist forms advance: case-ref "one zero four two" → 1042 (B15),
  slot "thursday morning" (B17), confirm "yes please book it" → Toronto
  negotiation (B18), negotiation "today at three" → agreed (B20);
  Sam/Jordan/handoff/callback beats covered by verify-whitelist E2E
  (630/630, wrong 0/478).
- Rejection/hedge clarify and store nothing: "no thanks, passing on
  that" at name beat (B14, store byte-identical), "maybe thursday, i'll
  check and call back" at slot (B16), "yes, that's a no from me" at
  negotiation (B19) and in outbound callback (C8).
- Transcript heard words saved and searchable (B21, B31). Talk timer /
  60 s cap: VOICE_CAP_SECS=60 in voice.tsx, timer UI present in code;
  not duration-tested headless (stub resolves instantly) — phone test
  item. Chips primary paths unchanged (all chip drives pass).

## 4. Regression

- Multi-call: 6 calls one profile (Jordan/Maya/Sam ×2), ids
  PIP-1001…1006 unique, no phantoms, routing on all (C3–C5).
- Callback scheduling + simulated outbound callback resolves the same
  ticket, no new ticket (C6–C9; note ticket list displays newest
  first — completion landed on PIP-1006, the clicked ticket).
- Search by heard words and by phone (B31/B32); real CSV + JSON
  downloads with contents incl. phone + case ref, JSON parses (B33/B34).
- Tour/share: ?fresh=1 tour offered, Share control present (A1/A6).
- Settings: FAQ answers follow settings edits (verify-phase9).
- 390/834/1440 px zero overflow (A7); zero app console/page errors
  across all probes (external GIF resource failures excluded, poster
  fallback covers).

## 5. Honesty / labelling

Simulated labelling throughout hero/call/CC; sample activity labelled;
no pricing, testimonials, or customer-count claims (A3); urgent path =
handoff + 911/988/811/poison guidance only, no clinical advice (B8);
synthetic data only, demo cannot call — stated on every urgent line.

## Defects

None blocking. No defects by severity: critical 0, high 0, medium 0,
low 0 new.

Notes (not defects):
- verify-phase8-fixround 49/53: 3 fails are pre-whitelist matcher
  expectations ("morning"/"afternoon"/"yes today works" at negotiation)
  superseded by the Dec 12 frozen tight whitelist — clarifying is by
  design. 1 fail expects pre-rebrand `.stat-card` dashboard labels,
  superseded by Command Center (figures verified store-derived).
  Recommend retiring/updating that probe's stale expectations.
- Preview interactive check blocked by headless egress tunnel; MP3 +
  root verified by curl, interaction verified on identical local build.
- Voice timer/60 s cap and real audio remain phone-test items.

## Verdict

**SHIP** — merge integrity, Phase 8 behaviours, rebrand, Phase 9
safety and LOWs D1/D2/D3 all verified independently; matcher frozen
verbatim; production untouched. Next: user's phone test on Preview,
then Phases 10–14 per program.
