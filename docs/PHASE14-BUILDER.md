# PIP Phase 14 — Builder report (recalls, check-in/out)

Date: 2026-12-13. Branch `pip-phase14`, worktree
`~/workspace/pip-phase14-wt`, base `pip-phase13` @ `2c61b96`.
Code commit `72dabee`. Spec-first: `docs/PHASE14.md` (roadmap
wording quoted; deviations recorded there and below). Final build
phase — wholesome verification against the roadmap done-checklist
is a separate later step and is **not** claimed here.

## Scope vs roadmap

All roadmap Phase 14 build items built, simulated and labelled:

1. **Recall campaigns** — annual check-up / routine preventive
   due+overdue list (seeded Maya/Sam/Grace/Nadia due, Tom opted
   out, Elena completed elsewhere); per-record + batch simulated
   outreach (no real SMS/email/call, labelled); booked / declined
   / completed-elsewhere / opted-out responses in-call (identity
   first) and as labelled simulated patient responses on the
   board; duplicate outreach and second responses refused in
   words; **no repeat contact after opt-out** — per-record and
   batch outreach refuse/skip opted-out patients, opt-out is
   immediate and permanent in the demo store, survives generic
   inbox resolve, and never cancels a booked visit.
2. **Check-in** — identity confirm before any forms/fee flag is
   shown (failed verification confirms nothing, staff-desk
   ticket); arrival, forms outstanding (complete sample form now
   / at desk with staff), fee flag only from the settings sample
   schedule with payment routed to staff (no card fields),
   waiting-room status with honest simulated wait; board staff
   actions (arrived/forms received/fee handled + simulated
   receipt/call patient in), duplicate check-in restated.
3. **Check-out** — follow-up booking offer framed
   clinician-directed (book sample slot / none / staff callback),
   generic instructions summary ("as your clinician directed",
   no clinical advice), fee/receipt routing to staff (simulated
   receipt issued by staff, PIP takes no payment); board staff
   actions, duplicate check-out restated.
4. **Docs + tour** — spec + this report; tour step 3 updated to
   the complete flow set (recalls, check-in/out).

Entry chip "Recalls, check-in & check-out" in-call; front-desk
section with all three queues + permanent opt-out list; Command
Center summary; ticket kinds recall/check-in/check-out extend the
Phase 13 operations fields (`opsKind/opsState/opsQueue/opsDetail/
opsTurnaround`) so panel = inbox = search = CSV/JSON = timeline =
Command Center = hero activity; generic inbox resolve closes the
linked record housekeeping-only (never a recall response/opt-out,
check-in, follow-up or payment decision; opt-out survives);
persistence + two-tab sync; `?fresh=1` / clear resets the store.
Matcher frozen (`git diff 2c61b96 -- app/matcher.tsx` = 0 bytes);
voice commits only on exact whitelist replies, urgent interrupts
to Phase 9.

## Carry-in D1 (Phase 13 LOW) — fixed

Proxy-with-consent now verifies the caller is the named caregiver
before appointment help is offered: stated name must match the
consent record **and** the synthetic caregiver code on the record
must match (seed Maya→Alex code 4417; captured consents get a
sample code stated to the patient and shown in the consent list;
stored seed consent backfilled on load). Match → scope-honoured
help, verification recorded on the ticket. Name mismatch, code
mismatch, or unknown code → message-only + staff review, no
appointment-help chip by tap or voice, nothing disclosed/changed.
Probed both ways in `scripts/verify-phase14.mjs` (Jordan-for-Maya
name mismatch, wrong code, unknown code, exact-voice match).
Phase 13 builder probe updated for the extra verification beat
(same 103 checks, green).

## Deviations (honest shape, from spec)

- Due list / today's visit list are fictional front-desk-store
  lists; they never mutate Phase 10 lifecycle-board appointments.
- Front-desk ticket fields extend the Phase 13 operations field
  set instead of a parallel set, so sync surfaces cannot drift;
  panel label distinguishes front-desk rows.
- "Simulated payment/receipt" is staff-routed only: PIP quotes
  the sample schedule and tickets the fee flag; labelled
  simulated staff actions record fee handled / receipt issued.

## Files

New: `app/recalls.tsx` (53,048 B), `app/recalls-board.tsx`,
`docs/PHASE14.md`, `scripts/verify-phase14.mjs`,
`scripts/gen-voices-phase14.py`, 18 Kokoro MP3s (6 lines ×
warm-us/warm-uk/calm, 56,301–75,693 B, speak = on-screen).
Modified: `app/demo.tsx` (91,743 B; live-ticket extras moved
verbatim to `app/panels.tsx` as `liveTicketExtras` to fund
wiring), `app/admin.tsx` (entry chip), `app/business.tsx`
(kinds + CC summary), `app/hero.tsx`, `app/operations.tsx` (D1),
`app/operations-board.tsx`, `app/panels.tsx`, `app/review.tsx`,
`app/tour.tsx`, `scripts/verify-phase13.mjs` (D1 beat). All files
≤ 92,160 B cap.

## Tests (local production build, port 3194)

- Build clean; lint 0 errors, 7 pre-existing warnings.
- Phase 14 probe `scripts/verify-phase14.mjs`: **70/70 passed**
  on the shipped build (all flows + branches + negatives:
  opt-out then re-outreach refused per-record/batch/in-call,
  duplicate outreach/response/check-in/check-out, identity-fail
  disclosure hunt, forms/fee branches, abandon files nothing,
  D1 caregiver match/name-mismatch/code-mismatch/unknown,
  voice whitelist + urgent interrupt, generic-resolve sync with
  opt-out surviving, search/CSV/JSON/downloads, reload, two-tab,
  fresh reset, Kokoro sizes, 1440/834/390 zero overflow, zero
  console errors). Two probe-round fixes en route: batch outreach
  no longer counts identity-failed records; recall board aria
  labels renamed so they cannot false-positive the Phase 13
  mass-response check.
- Regression all green: whitelist 630/630, Phase 9 57/57 + 20/20,
  rebrand 39/39 + 26/26, merge 20/20, Phase 10 70/70, 12/12,
  26/26, 91/91, 53/53, Phase 11 66/66 + 86/86, Phase 12 88/88 +
  independent 97/97 + fixround-independent 55/55, Phase 13
  builder 103/103.
- Phase 13 **independent** probe (74, QA-owned, in
  `pip-phase13-qa-wt`) does not rerun green against Phase 14 by
  design: it asserts Jordan (not Alex) **is** offered appointment
  help under Maya→Alex consent — the exact D1 behaviour this
  phase was directed to remove — and then times out on the old
  flow. That is the intended behaviour change, not a regression;
  independent QA for Phase 14 should adapt it (verify beat +
  mismatch cases are covered in the Phase 14 probe).

## Preview / production

- Preview (one attempt, `scripts/deploy-vercel.mjs`, target null):
  deployment `dpl_E82PbtgzfVgZnG6Cczr4eFLoR7dR`,
  https://pip-ai-reception-desk-jw5kjg7bf-rtumma756.vercel.app —
  verified HTTP 200 with Phase 14 recalls/check-in/out copy in
  served HTML.
- Production untouched: no production deploy, no alias moved,
  never re-pinned to `dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`.
- Independent QA, wholesome done-checklist verification, parent
  UAT/merge and the batched phone test remain parent-sequenced;
  not claimed here.
