# PIP — Wholesome verification + comprehensive-fix re-verification (independent QA)

Date: 2026-12-13. Independent QA owner (did not build Phases 8–14 or the
comprehensive fix round). Base: `pip-phase14` @ `704c015` (fix code
`b68c520`). QA branch: `pip-wholesome-verification-qa` (own worktree).
No app code modified — report + probe script only. Production
https://pip-ai-reception-desk-rtumma756.vercel.app (Phase 7) untouched:
no production deploy, no alias moved, never re-pinned to
`dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`. Matcher frozen (diff vs `2c61b96`
= 0 bytes, verified).

## Verdict: CONDITIONAL SHIP (for parent merge sequencing)

D-C1 and D-C2 are **fixed and re-verified**. The wholesome done-checklist
passes 9/10 items; item 10 (parent live UAT + production merge + user's
batched phone test) is **blocked/pending by design** — it is the parent's
sequencing step, not a defect. Five new LOW defects (below) should be
fixed in one small round before/at production promotion; none blocks
merge sequencing or the batched phone test. No MEDIUM/HIGH defect found;
no safety, identity, consent (in normal operation), opt-out (in normal
operation), clinical-boundary or sync defect found.

## Method / environment

- Preview https://pip-ai-reception-desk-qrk9lwtfj-rtumma756.vercel.app
  (`dpl_G7m9tTq7Jb7ydxsUwKJrcAhbTBQD`): HTTP 200 via curl, Phase 14
  recall/check-in copy + Simulated labelling in served HTML. Headless
  Chromium egress to Vercel is blocked in this environment, so
  behavioural probing ran against the **identical local production
  build** (`npm run build` clean, `npm run lint` 0 errors / 8
  pre-existing warnings), served on localhost:3221, headless Chromium,
  **stubbed SpeechRecognition plainly** (exact-phrase injection; real
  voice/mic/iOS Safari remains the user's batched phone test), external
  routes aborted, clock fixed 2026-12-11T15:08Z. Preview browser
  probing is stated as egress-blocked, not passed.
- Probes re-run: `scripts/verify-comprehensive.mjs` (253 checks),
  regression spot (whitelist / Phase 9 / merge / Phase 12 independent
  extracted read-only from `pip-phase12-fixround-qa` / Phase 14), and a
  **fresh independent tamper + wholesome-surface probe**
  `scripts/verify-wholesome-independent.mjs` (79 checks, own cases —
  different missing fields, enum corruption, nested wrong types,
  duplicate/huge ids, counter tamper, consent/opt-out/batch tamper,
  quota per write path, honesty/responsive sweep).

## Part 1 — D-C1 / D-C2 re-verification

### Comprehensive probe: 253/253 PASS
A business-flow 66/66 (J1–J14 all pass), B negative 57/57,
C alternative paths 19/19, D overall sync 111/111. Builder claim
(253/253) reproduced exactly.

### Regression spot: all green
| Battery | Result |
|---|---|
| whitelist | 630/630 (wrong commits 0/478, clear 134/134) |
| Phase 9 | 57/57 |
| merge | 20/20 |
| Phase 12 independent | 97/97 |
| Phase 14 | 70/70 |

App source files all ≤ 92,160 B cap (largest demo.tsx 91,743 B).

### Fresh tamper battery: 74/79, 1 real LOW failure + 4 probe-scope artefacts
The 4 wholesome-copy "failures" (988 / Health811 / Poison Centre /
never-triage wording) are artefacts of checking landing-page text only:
that copy lives in the urgent-help panel (`app/safety.tsx`: "PIP can't
assess symptoms and never triages", "This demo cannot call 911, 988,
Health811 or the Ontario Poison Centre for you", branch lines for
988 / 1-800-268-9017 / Health811 8-1-1) and is covered behaviourally by
Phase 9 probe 57/57. Not defects.

Passed, in isolated contexts, app loads / never blank / zero pageerrors
in every case:
- **Tickets**: each of the 9 core fields deleted in turn, wrong-typed
  caller/id, blank id, non-record entries — all dropped; valid ticket
  survives untouched (transcript/notes/timeline intact). Bogus enums
  (reviewState/priority/identityState/clinicalKind/adminKind/opsKind/
  lifecycleKind/assigneeSource) stripped — identity never fabricated
  "verified". Wrong-typed optionals stripped. Nested: invalid transcript
  turns / notes / timeline entries dropped, valid kept, none fabricated.
- **Duplicate/huge ticket ids**: duplicates collapse to last copy;
  `PIP-999999999999999999999` loads. Counter tamper non-numeric /
  negative / zero / float / empty: filing mints unique well-formed
  `PIP-1002`, no crash. (Huge counter fails — D-W1.)
- **Lifecycle**: appointments missing slotLabel/day/provider/source,
  wrong-typed patient, bogus part/status dropped (no fabricated
  booking); wrong-typed optional note/ticketRefs stripped, record kept.
  Waitlist seq-string / laterLabel-number / bogus status / missing
  patient dropped. Corrupt offers/reminders dropped. Seq tamper floored
  finite (1130); resetIgnoredTicketIds filtered to strings.
- **Clinical / admin**: each core field deleted in turn + bogus kind +
  object state dropped, valid kept. Clinical `missing` filtered to
  strings; enquiry/closed wrong-types stripped. Admin fee as number and
  as object stripped — fee never fabricated.
- **Operations**: incomplete revoked consent (missing scope), bogus
  status, trailing-space `"revoked "` all dropped — none resurrects as
  active. Batch `approved:"yes"` and batch missing provider fall back
  to the **unapproved** seed batch — approval never fabricated.
  Preferences wrong-types stripped, patient-less dropped.
- **Front desk**: state-missing recall (the original D-C1 crash) and
  every other core-field deletion dropped; unknown `feeFlag:"gold"`
  stripped (never a fee); opt-out list with mixed types keeps the real
  names (`["Maya Patel","Tom Becker"]`) — opt-out not lost.
- **Profile/diag/flags**: `99:99`/`25:00` times, negative/huge/string
  fees, grace 9999, blank name — defaults restored, no fake fee/grace
  shown. Wrong-shaped diag/profile load clean.
- **Quota (D-C2)**: quota on **all** writes — call files in memory,
  in-memory ticket exists, honest "Saving to this browser failed…"
  note shown, zero pageerrors. Quota on each single key (tickets,
  counter, lifecycle, clinical, admin, operations, frontdesk, profile):
  no pageerror, app alive. (This flow only attempts counter+tickets
  writes; per-key attempt counting for every saver is in the
  comprehensive probe's 7 added checks, 253/253.)
- **All stores tampered at once** (original D-C1 repro values in every
  store): loads, never blank. `?fresh=1` recovery load itself succeeds,
  seeds restored.

**D-C1 verdict: FIXED.** **D-C2 verdict: FIXED.**

### New LOW defects from the tamper battery
- **D-W1 (LOW)** Huge ticket counter (`999999999999999999999`) mints a
  malformed id `PIP-1e+21` on filing. No crash, id unique, search/export
  still carry it, next filing recovers (stored `1e+21` parses < 1001).
  Fix: cap `peekTicketNumber` to a sane range.
- **D-W2 (LOW)** Consent list wrong-typed (e.g. a string) falls back to
  the **seed** consent list, resurrecting Maya Patel's seed consent as
  `active`. If her consent had been revoked before the corruption, the
  revocation is lost — the builder note's "a recorded revocation is
  never lost" overstates this case. Safer fallback: empty consent list
  (fail closed, like the unapproved batch fallback).
- **D-W3 (LOW)** Opt-out list wrong-typed falls back to seed opt-outs
  (`["Tom Becker"]` only); a non-seed permanent opt-out (e.g. Maya) is
  lost. Data destroyed by tamper cannot be recovered, but the builder
  claim "a permanent opt-out is never lost" overstates it; note it
  honestly. (Mixed-type lists keep real names — verified.)
- **D-W4 (LOW)** Duplicate record ids are deduped only in the ticket
  store. Lifecycle/clinical/admin keep both copies (verified x2),
  double-counting board summaries under tamper. No crash/fabrication.
- **D-W5 (LOW, honesty/docs)** Hero feature tile "Templates and best
  practices for clinics, law firms, hotels and more" links to example
  industries — there is no templates feature (mild unbuilt claim).
  README.md is still create-next-app boilerplate (phase docs in `docs/`
  are current); tour step 3 mentions recalls/check-in/out but does not
  enumerate clinical/admin/operations boards. Tour/docs otherwise
  accurate; no other unbuilt claim found.

## Part 2 — Wholesome done-checklist (docs/WHOLESOME-ROADMAP.md)

| # | Checklist item | Verdict | Evidence |
|---|---|---|---|
| 1 | Every coverage-map flow Covered (Phase 8 + 9–14), verified by independent QA | **PASS** (limitation stated) | Comprehensive J1–J14 exercise every map flow end-to-end in one accumulating profile (66/66) + regression floor above + Phase 9–14 independent rounds on their branches. Behavioural evidence is the identical local production build; Preview verified HTTP 200 + served Phase 14 copy (headless egress blocked — stated, not claimed). |
| 2 | Lifecycle closes the loop book→confirm→remind→reschedule/cancel→waitlist backfill→late/no-show, one shared schedule | **PASS** | J1 (recall→book→reminder confirm→check-in/out), J6 (mass reschedule, offer decline/expire/again chain), J13 (no-show barrier→fee review→rebook), J14 (late beyond grace→override→check-in); D-sync 111/111 (ids unique, inbox=CC=store, export=store, no orphans, search in-session). |
| 3 | Safety front door before disclosure; never triages/diagnoses/approves/discloses, wording says so | **PASS** | Phase 9 57/57; J4 identity-fail→enquiry queue; J7 voicemail red-flag→urgent callback; urgent panel copy (never triages; cannot call 911/988/Health811/Poison Centre); privacy/recording notice; two-identifier gate, failed verification → general info + callback. |
| 4 | Clinical-adjacent (refill/results/referral/message/pharmacy) land as complete routed tickets | **PASS** | J3 refill→clinician approval→pharmacy queue; J4 results (nothing disclosed); J5 referral out lifecycle + inbound completeness refuse→accept; clinical board present (`#clinical`), tickets timeline-bearing (D-sync). |
| 5 | Admin/money fee/consent/turnaround honest; waiver/payment human/simulated | **PASS** | J10 intake→coverage (no eligibility answer)→$75 sample quote→waiver decline→staff payment/receipt; J11 records consent→ID→release+disclosure log; tamper: fee wrong-type stripped, never fabricated; no card fields in DOM. |
| 6 | Operations (overflow/voicemail/mass reschedule/complaints/non-patient/caregiver/language/accessibility) owner + due promise + closed loop | **PASS** | J6/J7/J8 (complaint→manager callback kept)/J9 (caregiver consent absent→capture→pending→confirm→verified-code proxy)/J12 (overflow hold→abandon→callback promise kept); ops board `#operations`, every record carries queue + turnaround. |
| 7 | Recalls + check-in/out complete the day; opt-outs honoured | **PASS** (D-W3 caveat) | J1, J14, Phase 14 70/70; opt-out permanent + re-outreach refused (comprehensive C 19/19); tamper T7 mixed-type opt-out list keeps names. Wrong-typed-list caveat = D-W3 LOW. |
| 8 | Every surface: Simulated labelling, voice+timer in call scenes, Kokoro ×3 speak=on-screen, search/export/timeline include new fields, 390px zero overflow, zero console errors, full regression incl. multi-call integrity | **PASS** (voice stubbed) | 318 "simulated" mentions on the page; boards `#tickets #review-queue #lifecycle #clinical #admin #operations #frontdesk #dashboard` present; voice files identical 95-file sets ×3 voices (calm/warm-us/warm-uk); D-sync export/search/timeline; overflow 0 at 390/834/1440 (fresh probe + comprehensive); zero console errors main profile; regression spot all green. Real voice/mic/timer-on-device = phone test (stubbed here, stated). |
| 9 | Excluded list remains excluded and labelled; no surface implies real telephony/records/payment/clinical judgement | **PASS** (D-W5 note) | No PHIPA/HIPAA compliance claim, no SMS/email-send claim anywhere in `app/*.tsx` (grep 0); no card-detail fields; boundary copy verified (results not disclosed, clinician approves refill, eligibility staff-checked, payment to staff/no card, human interpreter, consent gate); industries labelled "Example businesses", hero carries "Simulated demo" tag + "no real calls, synthetic data only. Always free." No fake pricing/trial/customers/stats (regex sweep clean). One mild tile claim = D-W5. |
| 10 | Parent live UAT + production merge + user's batched phone test in real Safari pass | **BLOCKED / PENDING** | By design: parent sequences merge + UAT; phone test is the user's final proof and has not happened for this build. Not a code defect. |

**Checklist: 9 PASS, 0 FAIL, 1 BLOCKED (pending parent/user).**

Excluded-with-reason labelling, item by item: real EMR/eligibility —
coverage questions route to staff, no eligibility answer (J10);
diagnosis/triage — urgent panel "never triages", red-flag script to
911/988/Health811/Poison Centre, "demo cannot call"; prescription
approval — clinician-review ticket, approval never promised (J3);
lab disclosure — results enquiry ticket, nothing disclosed (J4);
real SMS/email/fax/eReferral — simulated in-app reminders/inbox only,
no send claims; real payment/card — staff-routed, no card fields;
records release/signing — consent+ID staff steps, disclosure log (J11);
calling 911/988/811 / warm transfer — "cannot call… please call
directly"; qualified interpretation/ASL/TTY — human-interpreter booking
task, "PIP does not interpret"; real telephony queue/hold — virtual
hold simulated with honest position (J12); PHIPA/HIPAA claims — none.

Honesty sweep: Simulated labelling pervasive (318 mentions, Command
Center · Simulated, hero tag + note); no fake customers (industries
labelled examples), stats, pricing or trial; boundary copy present for
approval/disclosure/advice/eligibility/payment; premium UI surfaces
present (hero/mascot/activity stack, boards, Command Center) at
phone 390 / tablet 834 / web 1440 with zero overflow; tour present on
first visit, steps accurate (D-W5 partial enumeration note); hero copy
audited against built features — bookings/callbacks/reminders/handoff/
phone capture (simulated) all built; "24/7" sits inside Simulated-demo
framing; templates tile = D-W5.

## Release recommendation

1. **Merge sequencing may proceed** (parent-owned): D-C1/D-C2 fixed,
   comprehensive 253/253, regression spot green, checklist 9/10 with
   item 10 pending by design.
2. One small LOW fix round before/at production promotion: D-W1 counter
   cap, D-W2 consent fallback fail-closed, D-W4 duplicate-id dedupe in
   non-ticket stores, D-W5 hero tile + README; D-W3 honest note.
   Re-run comprehensive + tamper probe after it (loop rule applies).
3. **Batched user phone test in real Safari on the Preview** remains
   final proof: real voice/mic, talk timer, iOS behaviour, two-phone
   experience — none of that is claimed here (stubbed recognition).
4. Production stays Phase 7 until the parent promotes; never re-pin
   `dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`.

Honest limits: simulated demo throughout — synthetic patients,
localStorage only, no real telephony/SMS/email/payment/clinical system.
Corrupt-storage cases are synthetic tampering. Preview behavioural
probing was egress-blocked headless; evidence is the identical local
production build + Preview HTTP/copy verification.
