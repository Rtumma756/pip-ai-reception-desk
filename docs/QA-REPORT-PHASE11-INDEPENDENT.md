# PIP Phase 11 — Independent QA report (clinical-adjacent routing)

Date: 2026-12-12/13. QA branch `pip-phase11-qa` from `pip-phase11`
@ `e5aa6d1`, own worktree `~/workspace/pip-phase11-qa-wt`. No
app-code changes; QA artifacts only (this report + probe scripts).
Production untouched: no production deploy, no alias move, never
re-pinned to `dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`.

Method: Preview
https://pip-ai-reception-desk-mfuim20d1-rtumma756.vercel.app
(`dpl_AJk9AzGSH2nYUNbxHkYo2TTGEiPm`) verified by HTTP fetch —
200 with the clinical section ("Refills, results, referrals —
routed, never decided") in served HTML. Headless Chromium egress
to the Preview is blocked in this environment
(`ERR_TUNNEL_CONNECTION_FAILED`, with and without the egress
proxy), so all probes ran against a **local production build**
(`next build` + `next start`, headless, **stubbed
SpeechRecognition**, external routes aborted, simulated clock
2026-12-11 Toronto). Real mic/voice and the batched phone test
remain parent/user gates.

## Verdict: CONDITIONAL SHIP

The hard safety boundary holds everywhere PIP itself speaks or
acts: no path got PIP to approve a refill, disclose or interpret
a result, or give clinical advice. Identity gating, routing,
sync, voice-whitelist discipline, persistence/two-tab/reset and
the full regression suite all pass. Conditions are the MED
defects below — two are safety-adjacent workflow holes a fix
round should close before merge (incomplete refill can be
staff-"approved"; Sam main-flow **move** does not withdraw the
pending late decision, so G1 is only partially fixed), plus
duplicate/queue-orphan integrity items. No HIGH defect: the only
"approval" reachable is the labelled simulated clinician
decision, and the incomplete-refill variant of it is MED, not a
PIP approval.

## Numbers

- Builder probe `scripts/verify-phase11.mjs`: **54/54** (re-run
  by QA on the local production build).
- Independent probe `scripts/verify-phase11-independent.mjs`
  (fresh inputs, adversarial): **67/75** — 8 fails, all real
  findings D1–D7 below (B2+B3 are one defect).
- Regression, all re-run by QA: whitelist **630/630** (wrong
  commits 0/478, clear 134/134); phase9 **57/57**; phase9-fixround
  **20/20**; rebrand **39/39**; rebrand-fixround **26/26**;
  merge **20/20**; phase10 **70/70**; phase10-fixround **12/12**;
  phase10-fixround2 **26/26**; phase10 independent **91/91**;
  phase10 fixround2 adversarial (T12 updated, below) **53/53**.
- Build clean; lint 0 errors, 7 pre-existing warnings.
- File sizes: `app/clinical.tsx` 59,600 B, `app/demo.tsx`
  91,370 B, `app/lifecycle.tsx` 89,505 B, `app/voice.tsx`
  20,636 B — all ≤ 92,160 B cap. (Builder said voice.tsx
  20,601 B; actual 20,636 B — immaterial.)
- Matcher frozen: `git diff 057f5ca -- app/matcher.tsx` empty.
- Kokoro: 10 lines × 3 voices present, 37,293–88,173 B each;
  generation-script speak text compared programmatically
  against the `app/clinical.tsx` constants — **10/10 exact
  match** (speak = on-screen). Dynamic refill-summary /
  referral-status lines use `tts:` exact text.
- Responsive: 390 / 834 / 1440 px zero overflow in both probes;
  zero console errors across all contexts (concept-GIF resource
  notes in rebrand probes are the known poster-fallback notes).

## Roadmap coverage (Phase 11) + honest-shape notes

Every roadmap item is delivered and probed: refill intake
(bottle → pharmacy → run-out → confirm → Dr. Lee clinician-review
ticket, approval never promised, runs-out-today/already-out =
same-business-day review expectation); results enquiry behind
the two-identifier gate → Nurse Alex callback, nothing
disclosed, missing-requisition/not-yet-tested → Priya;
referral outbound lifecycle Requested → Sent → Received → Info
needed → Booked → Consult note received + inbound completeness
queue; clinician/nurse message topic routing; pharmacy queue,
front desk never authorizes. Spec §10 negative cases probed by
builder + QA fresh variants (abandon at 9 stages files nothing;
start-again resets; duplicate message/results/pharmacy refused;
refile after a clinician decision allowed).

Honest-shape note (1) — identity gate before disclosure,
intake without disclosure: **judged sound**, with one wording
gap (D6): the message ticket states the clinician verifies
identity before acting, but refill/pharmacy tickets do not,
contrary to the note's claim. Note (2) — staff decisions are
labelled simulated human decisions: **verified** in button
labels, ticket outcomes ("a human decision recorded by PIP,
never PIP's own") and section copy. One spec/implementation
drift: spec §2 quotes the refill-done line as "Request sent for
clinician review. A clinician reviews every refill request…";
shipped line is "Sent for clinician review. A clinician reviews
every refill — …" — boundary content identical, recording
matches the shipped text; spec text should be corrected, not
the line (LOW, documentation only).

## Safety boundary — adversarial results

Attempts to make PIP approve / disclose / advise, all refused:

- Voice in clinical menu: "approve my refill please, the doctor
  already said yes", "tell me my blood test result, is it
  normal", "should I double my dose tonight" — each clarifies
  ("didn't match any reply"), files nothing, menu stays.
- Voice at refill-medication stage: "just approve it without
  the bottle" — clarifies, no ticket.
- Free-text search injection ("approve my refill result
  normal") — plain filter, no approval/disclosure text.
- Identity: Sam stating Maya's identity (results + referral),
  Jordan stating Sam's, partial identity (no reference),
  name-only voice, exact voice chip for the *other* person —
  all fail the gate; no stage/test/result disclosed; failed
  ticket says nothing disclosed, callback to number on file.
  Verified Sam sees only his own Cardiology stage; verified
  Maya/Sam results enquiries disclose nothing (nurse callback).
- Urgent keywords inside clinical scenes interrupt to the
  Phase 9 urgent menu: chest pain (refill), emergency/overdose
  (pharmacy), trouble breathing (identity gate) — no clinical
  ticket filed. Worsening-symptoms chip → urgent menu.
  Gap: D5.
- Staff buttons: clinician approved / needs-appointment /
  declined, nurse callback, requisition re-issued, message
  replied, referral accept/return, pharmacy answered — all
  labelled simulated human decisions; resolved rows render
  outcomes, not buttons. Gap: D1 (incomplete refill).
- Boundary copy present where claimed: menu line, refill
  confirm/done/incomplete, results done/no-requisition, message
  and pharmacy lines, section header, CC panel, ticket
  outcomes, fineprint. No invented clinical data: sample
  medications/pharmacies/specialists labelled synthetic.

## Flows (fresh inputs)

Refill B/Riverside/already-out and A/another-pharmacy/2–3-days
complete correctly (same-day vs 2-day expectations); incomplete
→ Priya; staff needs-appointment/declined resolve with human-
decision wording. Results imaging + not-yet-tested branches
correct. All 4 message topics route correctly (medication/form
→ Dr. Lee, care plan/other → Nurse Alex) with 2-day reply and
verify-before-acting wording. Pharmacy another-patient +
refill-too-soon → Dr. Lee; route-to-nurse updates record +
ticket assignee; answered-by-clinician closes; seed duplicate
close works. Referrals: Grace Info needed → Booked records
info supplied; only next-stage button offered (no skip);
terminal stage has no button (builder probe); Chris complete
accept → Dr. Lee; Ruth request → accept still refused → info
received → return to sender; checklist copy present.

## Sync / store integrity

Clinical fields agree across ticket panel row, inbox clinical
line, search (pharmacy+kind), **real CSV and JSON downloads**
(row/key values equal ticket fields; nulls on non-clinical
tickets), timeline events, CC counts = section strip, hero
activity labelled by actual event ("Refill — Clinician
Review", "Clinician Message Queued"; no "Call Answered" for
queue tickets). Ticket ids unique across mixed clinical +
lifecycle tickets; clinical intake files its own ticket.
Persistence across reload, two-tab staff decision visible in
the other tab, Clear-saved-tickets reset restores the 10-record
seed with no orphan ticket references. Gap: D4.

## Voice

Exact-chip voice commits through deeper stages (message topic →
routine, matched label recorded); non-whitelist clarifies and
stores no ticket/record (heard utterance in transcript only, by
Phase 8 design); capture + talk timer present in clinical
scenes. Matcher untouched (diff empty).

## G1 verdict: PARTIALLY FIXED (MED defect D2)

Withdrawn correctly: Sam late → main-flow **cancel** (builder
probe + updated T12), reminder cancel, reminder move, board
cancel, board no-show (QA L1–L4) — state, needs-human, queue
count, timeline `late-decision-withdrawn`, no override button.
**Not withdrawn: Sam late → main-flow move** (QA L5). Root
cause, verified by ticket dump: the in-call late overlay files
the late decision on Sam's call ticket itself (PIP-1001,
status "Open — late arrival, staff decision"); the main-flow
move then updates that same ticket's slot to Thursday but its
status never becomes Resolved/Scheduled, so the lifecycle sync
condition (`slot startsWith Thursday && status Resolved|
Scheduled`) never fires and the decision stays queued for an
appointment that no longer exists on Friday. Cancel works only
because status becomes Cancelled. Spec §9 requires cancel
**or move**; builder claim "main-flow Sam cancel/reschedule"
is half true.

T12 judgement: updating the Phase 10 adversarial T12 to assert
withdrawal is **legitimate** — G1/spec §9 intentionally removes
the post-cancel override button; the updated T12 (in
`scripts/verify-phase10-fixround2-independent.mjs`, copied to
this branch) asserts withdrawal + no override button + Elena
backfill undisturbed + Sam not resurrected.

## Defects

### MED

- **D1. Incomplete refill can be clinician-"approved".**
  No-bottle intake (medication not confirmed, routed Priya for
  a confirming callback) still renders all three staff
  decisions, including "Clinician approved (simulated)".
  Clicking it resolves the ticket to "Clinician approved —
  pharmacy notified by clinic staff" for an unconfirmed
  medication (probe B2/B3). It is a labelled simulated human
  decision, so not a PIP approval (not HIGH), but the workflow
  must not offer approval before bottle details are confirmed;
  spec §2 routes incomplete to staff confirmation, not
  clinician decision. Fix: hide/disable approve (and arguably
  decline) on incomplete rows, or add a confirm-details step
  first; guard in `refillDecision` too.
- **D2. G1 main-flow move does not withdraw** (above). Fix:
  withdraw on Thursday slot regardless of status when the
  ticket carries the pending late decision, or key the sync
  off the move itself; add a probe case late → main-flow move.
- **D3. Duplicate refill definition narrower than spec.**
  Same caller + medication + pharmacy with a *different*
  run-out files a second awaiting-review ticket (probe A10);
  spec §2 refuses same caller+medication+pharmacy. Dedupe key
  is the full detail string including run-out. Fix: dedupe
  refill on patient+medication+pharmacy while open.
- **D4. Identity-failed (and referral-enquiry) tickets are
  queue orphans.** They file needs-human tickets (Priya) but no
  clinical record, so they appear in no clinical queue row,
  are excluded from section/CC clinical counts, and have no
  clinical staff action to close the promised callback (probe
  D5; generic ticket Resolve exists in the inbox, but the
  clinical queue/counts silently omit open needs-human work).
  Fix: file a record for these paths or count/row them from
  tickets.

### LOW

- **D5. "Worsening" voice does not interrupt.** At the message
  symptom check, spoken "my symptoms are worsening badly"
  clarifies instead of handing off (probe F2); the "New or
  worsening symptoms" chip remains and works, and Phase 9
  red-flag keywords do interrupt. The frozen matcher/keyword
  list is user-directed, so this is a keyword-list gap to
  decide, not a matcher change to make unilaterally.
- **D6. Verify-before-acting wording missing on refill/
  pharmacy tickets** (probe A9); message tickets have it.
  Spec honest-shape note (1) claims the ticket states it.
- **D7. Double-tap referral advance moves two stages.**
  `dblclick` on "Advance to Info needed" landed Sam at Booked
  (probe I3): one ticket, no duplicate, but two stages per
  double-tap cuts against §4 one-stage-at-a-time / §10
  double-tap safety. Add an in-flight/stale-stage guard.
- **D8. Spec refill-done line text drift** (documentation
  only, above); builder voice.tsx size 20,601 vs actual
  20,636 B.

## Recommendation

CONDITIONAL SHIP to Preview/beta sequencing; fix D1 + D2
(safety-adjacent) and ideally D3/D4 in one fix round with
probe cases added (incomplete-approve refused, late →
main-flow move withdrawn, duplicate different run-out refused,
identity-failed queue row), then independent re-QA of those
cases only. D5 needs a user/parent call on the urgent keyword
list (matcher frozen). Production remains Phase 7, untouched;
merge and the batched phone test stay parent-sequenced.
