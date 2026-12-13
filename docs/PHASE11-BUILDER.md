# PIP Phase 11 — builder report

Branch `pip-phase11` (worktree `~/workspace/pip-phase11-wt`), from
`pip-phase10` @ `057f5ca`. Spec: `docs/PHASE11.md` (spec-first,
roadmap wording verbatim; two honest-shape notes at its end —
identity gate before disclosure, staff decisions are simulated
human decisions). Production untouched: no production deploy, no
alias move, never re-pinned to `dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`.
Preview only via `scripts/deploy-vercel.mjs`. Matcher frozen:
`git diff 057f5ca -- app/matcher.tsx` is empty; new voice beats
commit only on exact chip label/reply text.

## Scope delivered vs roadmap

- **Refill request intake** — in-call overlay ("Refill, results or
  referral" chip beside Phase 9/10 chips): medication as on bottle
  (synthetic sample labels) → pharmacy → run-out → confirm summary
  → own clinician-review ticket (Dr. Lee, needs human, turnaround
  stated; runs-out-today/already-out = same-business-day review
  expectation, never an approval promise). No-bottle branch files
  an incomplete ticket for a staff confirming callback — PIP never
  guesses. Duplicate open request refused in words. Staff queue:
  clinician approved / needs appointment first / declined —
  labelled simulated human decisions.
- **Results enquiry** — Phase 9 two-identifier identity gate first
  (stated identity must be the caller; mismatch discloses
  nothing, callback to number on file ticketed). Verified: blood /
  imaging enquiry → Nurse Alex callback ticket, nothing disclosed;
  missing-requisition / not-yet-tested branch → Priya re-issue
  ticket, no result implied. Staff: nurse callback completed /
  requisition re-issued.
- **Referral outbound lifecycle** — identity-gated status enquiry
  on the call (stage stated, "PIP can't speed a referral up"),
  staff queue advancing Requested → Sent → Received → Info needed
  → Booked → Consult note received, one stage at a time, terminal
  renders outcome with no button, every stage on the ticket
  timeline. Six seeded synthetic referrals.
- **Inbound referral completeness queue** — checklist (reason /
  supporting documents / patient contact) shown per record;
  request missing info → mark received → accept for clinician
  review (Dr. Lee); accepting an incomplete referral refused in
  words; return to sender. Two seeded synthetic inbound referrals
  (one incomplete, one complete).
- **General message for clinician/nurse** — topic routing
  (medication/form → Dr. Lee, care plan/other → Nurse Alex),
  routine check: new/worsening symptoms leave the flow for the
  Phase 9 urgent menu. Turnaround stated; PIP gives no advice.
- **Pharmacy caller queue** — in-call pharmacy intake (pharmacy →
  patient → clarification type) → prescriber ticket; staff queue
  route to prescriber/nurse, answered by clinician, close as
  duplicate. Front desk never authorizes — stated in the spoken
  line, the section copy and the ticket outcome.
- **Safety boundary evidence** — boundary copy in the menu line,
  refill confirm/done lines, results lines, message/pharmacy
  lines, section header, Command Center panel and ticket
  outcomes; identity mismatch probe proves nothing is disclosed;
  urgent-symptoms chip + worsening-symptoms branch + urgent voice
  keywords all hand off to Phase 9. No invented clinical data:
  sample medications/pharmacies/specialists labelled synthetic.
- **Sync** — new ticket fields `clinicalKind`, `clinicalState`,
  `clinicalQueue`, `clinicalDetail`, `clinicalTurnaround`: ticket
  panel row, inbox clinical line, search, CSV columns + JSON
  keys, timeline events, Command Center clinical-queues panel
  (same counts as the section strip), hero activity labelled by
  actual event. Clinical store `pip-clinical-v1`: read-modify-
  write, two-tab `storage` sync, persistence, `?fresh=1` / Clear
  reset to seed. A clinical intake files its own ticket — the
  call ticket is never overwritten and the beat never moves.
- **Voice** — 10 fixed lines × 3 Kokoro voices
  (`scripts/gen-voices-phase11.py`, 30/30 generated, 37,293–
  88,173 B each, speak text = on-screen text verified against
  `app/clinical.tsx` constants): clinical-menu,
  clinical-identity-ask/-failed, refill-ask/-done/-incomplete,
  results-done, results-no-requisition, message-done,
  pharmacy-done. Dynamic refill summary + referral status via
  `tts:` exact text. Call scenes reuse the call's voice capture +
  talk timer + 60 s cap.

## Carry-in G1 (Phase 10 LOW) — fixed

Cancelling or moving an appointment withdraws a pending
late-arrival staff decision for that person+appointment
(`withdrawLateDecision` in `app/lifecycle.tsx`): main-flow Sam
cancel/reschedule (order-independent sync check), reminder
cancel/reschedule, staff board cancel, board no-show. The late
ticket's state becomes "Late decision withdrawn — appointment
cancelled/moved (simulated)", needs-human/staff status cleared,
timeline event `late-decision-withdrawn`, queue + summary counts
update (they derive from lifecycleState). Probe case in
`scripts/verify-phase11.mjs` (Sam late 25 → main-flow cancel →
withdrawn, 0 pending, no override button, timeline note).
`scripts/verify-phase10.mjs` updated for the legitimate behaviour
change (its Sam-cancel section previously clicked the now-withdrawn
override). Note for independent QA: the Phase 10 fixround2
adversarial probe's T12 case ("stale late decision after main-flow
cancel: staff override harmless") is superseded by this fix — the
override button no longer exists after a cancel, by design.

## Files

New `app/clinical.tsx` 59,600 B (store, transitions, section UI,
overlay hook). `app/demo.tsx` 91,370 B (cap 92,160; voice-input
panel JSX moved verbatim to `app/voice.tsx` 20,601 B to fund the
wiring). `app/lifecycle.tsx` 89,505 B (G1), `app/business.tsx`
63,462 B, `app/panels.tsx` 10,323 B, `app/hero.tsx` 27,847 B.
All files under the 92,160 B cap.

## Self-test (local production build, headless, stubbed SR)

Build clean; lint 0 errors (7 pre-existing warnings).

- `scripts/verify-phase11.mjs`: **54/54** — seeds/labels/CC
  summary; menu abandon files nothing; refill complete
  (runs-out-today same-day expectation) / duplicate refused /
  incomplete; results identity mismatch (nothing disclosed) /
  pass → nurse callback / missing-requisition; referral status
  verified; message routing + worsening-symptoms → urgent;
  pharmacy duplicate-vs-seed + intake; non-whitelist voice
  clarifies, exact chip voice commits; staff actions (clinician
  approved, nurse callback, requisition re-issued, message
  replied, outbound lifecycle through every stage + terminal
  no-button, inbound accept-incomplete refused → request →
  received → accept, return to sender, pharmacy route/answered/
  duplicate); G1 case; search; CSV/JSON content + real CSV
  download; persistence; two-tab sync; Kokoro ×3 presence/sizes;
  1440/834/390 zero overflow; zero console errors.
- Regression: verify-whitelist **630/630** (wrong commits 0/478,
  clear 134/134); verify-phase9 **57/57**; verify-phase9-fixround
  **20/20**; verify-rebrand **39/39**; verify-rebrand-fixround
  **26/26**; verify-merge **20/20**; verify-phase10 **70/70**
  (G1-updated check); verify-phase10-fixround **12/12**;
  verify-phase10-fixround2 **26/26**; Phase 10 independent probe
  **91/91**. The Phase 10 fixround2 adversarial probe stops at its
  T12 case, which clicks the staff-override button after a
  main-flow cancel — that button no longer exists because G1
  withdraws the decision (the intended Phase 11 behaviour); QA
  should update T12 to assert withdrawal instead.

## Preview

Preview deployed (one attempt via `scripts/deploy-vercel.mjs`):
https://pip-ai-reception-desk-mfuim20d1-rtumma756.vercel.app
(deployment `dpl_AJk9AzGSH2nYUNbxHkYo2TTGEiPm`, target null,
alias [] — Preview only). Verified HTTP 200 with the clinical
queues section ("Refills, results, referrals — routed, never
decided") in served HTML after build completed. Headless probe
evidence above is the local production build; independent QA
should probe the Preview.

Production untouched confirmation: only the Preview deployment
above was created; production alias and
`dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN` were not touched. Headless
voice = stubbed SpeechRecognition; real mic/voice and the batched
phone test remain parent/user gates. Independent QA is the next
step; no merge without parent sequencing.
