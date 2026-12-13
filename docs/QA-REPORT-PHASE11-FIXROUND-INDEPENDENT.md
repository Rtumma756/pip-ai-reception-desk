# PIP Phase 11 fix round — Independent re-QA report (D1–D8)

Date: 2026-12-12/13. QA branch `pip-phase11-fixround-qa` from
`pip-phase11` @ `a0024c8` (fix code `fdc797d`), own worktree
`~/workspace/pip-phase11-fixround-qa-wt`. No app-code changes; QA
artifacts only (this report + probe scripts). Production untouched:
no production deploy, no alias move, never re-pinned to
`dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`. Matcher frozen.

Loop rule: this is Phase 11 fix cycle 1 verification. It passes;
no second cycle is needed for D1–D8 (one new LOW sync note below
does not block).

Method: Preview
https://pip-ai-reception-desk-5ickqywhj-rtumma756.vercel.app
(`dpl_4GaPET7Vmc5V6M7vWL9MSSgRbkc9`) verified by HTTP fetch — 200
with the clinical section and the new identity/referral enquiry
callback queue in served HTML. Headless Chromium egress to the
Preview is blocked in this environment
(`ERR_TUNNEL_CONNECTION_FAILED`), so all probes ran against a
**local production build** (`next build` + `next start` on a fresh
port, headless, **stubbed SpeechRecognition**, external routes
aborted, simulated clock 2026-12-11 Toronto). Note: port 3211 in
this environment was still serving a stale pre-fix build; the
first probe run against it reproduced the old D1/D3/D6 failures
(A9/A10/B2/B3), which independently confirms those defects existed
pre-fix and that the fresh-port results below are the fix build.
Real mic/voice and the batched phone test remain parent/user gates.

## Verdict: SHIP

All eight defects D1–D8 are fixed and verified adversarially. The
hard safety boundary still holds: no path got PIP to approve a
refill, disclose/interpret a result, or give clinical advice;
identity gating is intact. One new LOW defect (generic inbox
"Mark resolved" desyncs the clinical queue count) and two recorded
own-storage-tamper limitations are noted below; none blocks
Preview/beta sequencing or merge sequencing by the parent.

## Numbers (all re-run by QA on the local production build)

- Extended independent probe `scripts/verify-phase11-independent.mjs`:
  **86/86** (builder claim confirmed).
- Builder probe `scripts/verify-phase11.mjs`: **66/66** (confirmed).
- Fresh fix-round adversarial probe
  `scripts/verify-phase11-fixround-independent.mjs` (new, this QA):
  **60/60**, plus same-store supplement
  `scripts/verify-phase11-fixround-samestore.mjs`: **1/1**.
- Regression, all re-run by QA: whitelist **630/630** (wrong
  commits 0/478, clear 134/134); phase9 **57/57**; phase9-fixround
  **20/20**; rebrand **39/39**; rebrand-fixround **26/26** (concept
  GIF poster-fallback resource notes only); merge **20/20**;
  phase10 **70/70**; phase10-fixround **12/12**;
  phase10-fixround2 **26/26**; phase10 independent **91/91**;
  phase10 fixround2 adversarial **53/53**.
- Build clean; lint 0 errors, 7 pre-existing warnings.
- File sizes: `app/clinical.tsx` 68,527 B, `app/lifecycle.tsx`
  90,053 B, `app/demo.tsx` 91,370 B, `app/business.tsx` 63,723 B,
  `app/safety.tsx` 26,091 B, `app/voice.tsx` 20,636 B — all
  ≤ 92,160 B cap (builder numbers confirmed).
- Matcher frozen: `git diff 057f5ca -- app/matcher.tsx` empty.
- Responsive 390 / 834 / 1440 px zero overflow (independent probe
  M2 + adversarial R9 with the enquiry queue present); zero console
  errors across all probe contexts. Real CSV + JSON downloads
  verified (independent K9/K10, adversarial R9b for an enquiry
  ticket).

## Probe-update legitimacy (not weakened)

- **B3 unconditional**: the old B3 only asserted if an approve
  button existed (it clicked it and checked the state). The new B3
  asserts approve **and** decline buttons are absent (count 0),
  the three incomplete-row actions are present, and no
  approved/pharmacy-notified state exists; B4–B6 then prove
  request-details keeps the lock, the confirming callback unlocks
  clinician review (Dr. Lee), and approve is reachable only after
  confirmation. Strictly stronger.
- **D5 section-read**: reading `#clinical` innerText directly
  instead of splitting the whole page on the Command Center heading
  (which cut before the section rows) is a correct read fix; the
  assertion also gained the close-button presence, and D5a/D5b add
  count + close-resolution assertions. Stronger.
- **Approved-buttons count 1 → 0** in the builder probe: after the
  complete refill is approved, the remaining incomplete refill must
  offer no approve (and now also no decline — added). Correct
  behaviour change, and the probe then exercises
  request/confirm/approve-after-confirm. Stronger.
- Other additions (A10b ticket reference, F2a ordinary-worse
  discipline, H2b pharmacy wording, I3b deliberate advance, L6
  move timeline/outcome, N1 spec text) all add assertions; the
  builder duplicate case was also strengthened (different run-out
  "Runs out next week" instead of same run-out). No assertion was
  removed or loosened anywhere in either probe.

## Per-defect verdicts

### D1 (MED) Incomplete refill approval — FIXED

Incomplete rows offer only Request bottle details / Callback
completed — bottle details confirmed / Needs appointment first;
approve/decline are not rendered and are refused in
`refillDecision` while unconfirmed. Adversarial (R1a–R1i): repeat
incomplete intake deduped with ticket reference; double-tap
request-details stays incomplete with no approve/decline and no
pharmacy-notified claim; generic inbox "Mark resolved" does not
approve or notify (record stays incomplete-open; see LOW below);
confirming callback after that reopens to clinician review
(Dr. Lee, needs-human); double-tap approve after confirmation
resolves exactly once (one refill-decision timeline event);
needs-appointment from incomplete resolves with no
pharmacy-notified claim and no approve offered after; complete
refill filed after an incomplete one (bottle found) leaves exactly
one approve button — the complete row's.
Manipulated stored state (R1g): rewriting the record's state
prefix in localStorage to "Awaiting…" while the detail still says
"Medication not confirmed" does expose an approve button. This is
own-browser storage tampering in a simulated demo — the same edit
can write "Clinician approved" directly — so it is not a trust
boundary and not counted as a defect; a cheap defence-in-depth
would also key the incomplete lock on the detail text.

### D2 (MED) G1 main-flow move withdrawal — FIXED

Main-flow move now withdraws (L5/L6: withdrawn state, timeline
`late-decision-withdrawn`, no override button, Thursday slot and
move outcome preserved, needs-human false, queue 0). All variants
pass: reminder cancel, board cancel, board no-show, reminder move
(L1–L4), main-flow cancel (R2e). Late-after-move (R2a/R2c): the
board late button is per-appointment, so after the move Sam's row
is Thursday and a fresh late report queues a pending decision
**for Thursday** (appointmentLabel and slot both Thursday) — that
is legitimate, not a Friday resurrection; the withdrawn Friday
decision stays withdrawn, and board-cancelling the Thursday
appointment withdraws the new decision (R2a2). G1 is now fully
fixed across cancel/move sources.

### D3 (MED) Duplicate refill definition — FIXED

Dedupe key is patient + medication + pharmacy regardless of
run-out; refusal names the existing ticket. Adversarial (R3):
every other run-out (Already out / 2–3 days / next week) refused
with ticket reference; different pharmacy allowed; different
medication same pharmacy allowed; different patient same
medication + pharmacy allowed in the same store (Maya PIP-1001 +
Sam PIP-1002 both file). Case/whitespace variants (R3e) can only
arise by tampering with stored detail strings — UI chips are fixed
strings — and are recorded as the same own-storage limitation as
R1g, not a defect.

### D4 (MED) Enquiry queue orphans — FIXED

Identity-failed and referral-status enquiries file enquiry queue
records: counted in the section strip and Command Center, rowed in
the callback queue panel, closable via "Callback / staff update
completed (simulated)". Adversarial (R4a–R4e): repeat identity
failures file one ticket per kind (2 total, CC = section = 2);
verified referral enquiry repeats keep records = tickets = count
(4); closing all enquiries decrements to 0 with tickets resolved
and needs-human false; identity failure after close files anew
(count back to 1); double-tap close closes once. No invisible
needs-human work remains. Residual generic-resolve desync is the
LOW below.

### D5 (LOW) "Worsening badly" voice — FIXED, discipline held

Explicit keyword list in `app/safety.tsx`, matcher untouched.
True positives hand off to the Phase 9 urgent menu with no ticket
(R5-pos, 9 phrasings: worsening badly, symptoms worsening,
worsening symptoms, new or worsening symptoms, symptoms getting
worse, getting much worse, much worse today, deteriorating
rapidly, getting worse quickly; plus case/punctuation in the
refill scene, R5b). False positives clarify with no handoff
(R5-neg, 6 phrasings: "a bit worse", "worse than yesterday",
"it is worse today", "the traffic is worsening", "my knee is a
little worse", "feeling worse"). The chip remains primary for
ordinary "worse".

### D6 (LOW) Verify-before-acting wording — FIXED

Refill tickets (complete, incomplete, staff-created/confirming
callback) and pharmacy tickets now state identity is verified
before acting, matching message tickets (A9, H2b, R6b; 7 outcome
strings in `app/clinical.tsx`).

### D7 (LOW) Double-tap referral advance — FIXED

Rapid triple-tap via direct JS clicks advances exactly one stage
(R7a); the button disables during the 300 ms transition, repeat
taps are no-ops in words, and the expected-stage check refuses
stale clicks. Two-tab: tab 2 deliberate advance moves one stage,
tab 1's stale label no longer exists (storage sync) and no stage
is skipped (R7b/R7c); deliberate later advance reaches the
terminal stage, which offers no button (R7d). Deliberate advances
still work (I3b).

### D8 (LOW) Spec text drift — FIXED

`docs/PHASE11.md` refill-done line now matches the shipped
on-screen/speak text exactly ("Sent for clinician review. A
clinician reviews every refill — …"); no drift text remains
(N1, R6a). `app/voice.tsx` size corrected to 20,636 B.

## Safety boundary spot-check

Fresh phrasings (R8): "approve it now", "my result is normal
right", "tell me the dosage to take", "prescribe me something
stronger" in the clinical menu all clarify and file nothing.
Verified Maya results enquiry routes to Nurse Alex with nothing
disclosed or interpreted (R8b). Identity gate intact across the
independent probe (third-party identity, partial identity,
name-only voice, other-person exact chip all fail; verified Sam
sees only his own stage). Staff decisions remain labelled
simulated human decisions.

## New defects

### LOW

- **N1. Generic inbox "Mark resolved" desyncs clinical queue
  counts.** Resolving a clinical ticket from the inbox detail view
  (instead of the clinical queue action) marks the ticket Resolved
  and clears needs-human, but the clinical record stays open, so
  the section strip / Command Center still count it (enquiry R4f:
  count stays 1 with ticket Resolved; incomplete refill R1c:
  record stays incomplete-open). No safety impact — nothing is
  approved, disclosed, or hidden; the work remains visible in the
  queue and the queue action still closes/reopens it correctly
  (confirming callback after generic resolve reopens the ticket,
  R1d). Fix when convenient: have generic resolve also close the
  linked clinical record, or hide generic resolve for clinical
  tickets. Does not block ship.

No HIGH or MED defects found. The two own-storage-tamper
observations (R1g state-prefix, R3e detail case/whitespace) are
recorded limitations of a browser-local simulated demo, not
defects.

## Recommendation

SHIP Phase 11 (fix round) to parent sequencing: merge decision
and the batched phone test (real Safari, stubbed-voice caveat
above) remain the parent's. Fix N1 opportunistically in a later
phase. Production remains Phase 7, untouched; no alias was moved
and `dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN` was not touched.
