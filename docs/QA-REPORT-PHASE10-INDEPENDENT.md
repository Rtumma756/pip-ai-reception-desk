# PIP Phase 10 — independent QA report

Date: 2026-12-12. QA branch `pip-phase10-qa` from `pip-phase10`
@ `a0dbd25` (build `a3ff5b5`), own worktree
`~/workspace/pip-phase10-qa-wt`. I did not build Phase 10 and did
not modify app code; the only additions are this report and
`scripts/verify-phase10-independent.mjs`.

**Verdict: NO-SHIP (fix round required before merge).** The core
flows work and regression is fully green, but ordinary sequences
break waitlist/backfill integrity: one person can hold two pending
offers and accept both (double-booked), a freed Thursday slot is
never automatically offered to the waiting list, and duplicate
late reports create duplicate staff-decision tickets. Those are
the heart of Phase 10, so they block merge; the rest are
medium/low. Production untouched (below); matcher frozen.

## How verified

- **Local production build, headless** (`npm ci`, `next build`
  clean, `next start` :3198), stubbed SpeechRecognition stated
  plainly — real mic/voice and the batched phone test remain
  parent/user gates. Headless voice = stubbed SR throughout.
- **Preview** `https://pip-ai-reception-desk-pqs7hrxph-rtumma756.vercel.app`
  (`dpl_BhJ8hTnduhS6X1gY41BVrE74zBx2`): curl HTTP 200, lifecycle
  section + simulated-reminder labels present in served HTML.
  Chromium egress to the Preview fails in this VM
  (`ERR_TUNNEL_CONNECTION_FAILED`, same as builder), so probe
  evidence is the local build of the identical commit.
- **Production untouched:** no production deploy, no alias move,
  never re-pinned to `dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`. Only
  reads (Preview curl) and local build/probes.
- Builder probe re-run: `verify-phase10` **70/70**.
- My independent probe (fresh inputs/branches, fresh browser
  context per section): **79/92** — 13 fails grouped into 9
  defects below. Probe exits non-zero on the defects by design.
- Regression re-run, all green: whitelist **630/630** (wrong
  commits 0/478, clear 134/134), phase9 **57/57**, phase9-fixround
  **20/20**, rebrand **39/39**, rebrand-fixround **26/26**,
  merge **20/20**. Build clean; lint 0 errors, 7 pre-existing
  warnings. Matcher diff `34e6272..a0dbd25 -- app/matcher.tsx`
  is empty (0 bytes). All app/voice files ≤ 92,160 B
  (lifecycle 66,201; demo 91,046; voices 29,997–63,981).
- The 3 updated old probes were **not weakened**: phase9 Sam
  lookup by caller asserts the same status+identity fields;
  rebrand-fixround count 4→5 additionally asserts exactly one
  backfill ticket (stricter); rebrand chip scan scoped to
  `.choices` still walks every reply chip.

## Roadmap coverage (WHOLESOME-ROADMAP Phase 10)

| Roadmap item | Present | Evidence |
|---|---|---|
| Confirm-appointment flow | Yes | Overlay ask/bring/change/none/abandon (B, C, D) |
| Simulated reminders inbox confirm/cancel/reschedule | Yes | E1–E4, stale + double-tap safe |
| Waitlist join + backfill on cancel/reschedule, fair order, expiry, keep-later-until-accepted | Partly | Join/duplicate/leave (G), expiry+chain (H), keep-later stated+honoured (H1); **but D1/D2 break offer integrity** |
| Late-arrival: stated grace + staff-decision ticket + override | Yes | Settings grace 30/5 changes rule (J), override/rebook/waitlist (K5, L2); duplicate-report defect D3 |
| No-show queue: barrier, rebook/waitlist, fee-review link | Yes | All 7 barriers (M5, M8), rebook/waitlist/decline (M3, M7, M9), fee human/no amount (M1); flag/routing defects D5/D6 |
| Seeded shared schedule board | Yes | Seed labelled synthetic, scenario booking lands, double-held flagged (N1/N2), summary = CC (A4), persistence + two-tab (Q1/Q2), fresh/clear (O5); reset defect D7 |

Spec deviations (two noted in PHASE10.md) judged acceptable:
fee-review as ticketed human review with no amount (Phase 12
owns money — honest), and offer expiry on a labelled simulated
clock button instead of a real 15-minute timer (deterministic,
labelled simulated — honest). A third, undisclosed deviation —
preference-filtered automatic offers — is defect D2: spec §4
says the slot is offered to the first waiting person who has not
declined/expired, with no preference exception.

## What passed (independent probe, by area)

- Seed/honesty/summary 7/7: synthetic labelling, per-row
  "no real SMS or email was sent", grace stated, board summary
  = Command Center summary (6,5,2,0,3,1,0), no invented fee $.
- Confirm overlay: rejection phrases ("No, I won't be there",
  "Yes but cancel it instead", "Maybe, not sure yet") clarify,
  store/confirm nothing, overlay stays; exact-chip voice
  confirms; bring answer from settings; abandon returns to the
  exact beat; change-request stays booked; confirm-none files
  no ticket and person branch reaches handoff. Capture button
  present in overlays (talk timer is the call's own
  `role="timer"` while listening).
- Reminders: confirm/reschedule-abandon-keeps/reschedule/cancel,
  answered rows lose buttons (double-tap safe), stale row words
  + no buttons.
- Waitlist: blank refused, fresh join #3 with preference+later
  note, case-insensitive duplicate refused, leave ticketed;
  expiry passes to next keeping decliner/expired place; accept
  chain frees later slot; stale accept (simulated two-tab race)
  refused in words, offer expires, holder kept.
- Late: grace edit 10→30 makes 25 min within-grace, 30→5 makes
  8 min beyond-grace staff-decision (Priya, needs human),
  persists across reload; vague voice clarifies and stores
  nothing; exact "About 10 minutes" = within grace boundary;
  rebook and waitlist decisions work; PIP never auto-decides
  beyond-grace.
- No-show: mark-no-show queues with "slot time passed — no
  backfill"; feeling-unwell → needs-human Nurse Alex, no
  clinical advice wording; fee review needs human, no amount,
  double-tap = one timeline event; decline closes with
  no-repeat-contact; all barrier variants captured.
- Board/sync: Maya booking lands Thu 10:30, Jordan second holder
  flagged "also referenced by 1 demo ticket — staff review",
  first holder kept; panel lifecycle row = ticket fields;
  search finds barrier word, "backfill", "late 25"; CSV/JSON
  lifecycle columns/keys incl. barrier + lateMinutes, real
  downloads contain them; inbox lifecycle line; timeline
  events; ids unique with lifecycle tickets mixed in;
  persistence + two-tab board sync; clear/fresh reset;
  390/834/1440 zero overflow; zero console errors across all
  contexts. Kokoro 6 lines × 3 voices present, sizes in cap,
  gen-script text = on-screen constants verbatim (checked
  string-for-string).

## Defects

### D1 — HIGH: one person, two pending offers; accepting both double-books her (E5, E6)
Sequence: Grace reschedules Fri 9:30 → Thu 2:00 (Fri 9:30 offered
to Elena), then Sam cancels from reminder (Fri 11:00 also offered
to Elena). Elena holds **2 pending offers**; accepting both books
her into **Fri 9:30 and Fri 11:00** (later Fri 1:30 freed once).
`maybeOffer` guards one pending offer per slot, not per person,
and `offerRespond` accept does not check the waitlist entry is
still waiting. Fix: skip people with a pending offer when
offering; refuse/expire accept when the entry already accepted.

### D2 — MEDIUM: freed non-Friday slot never auto-offered; decline does not pass to next (F2, F4)
Staff-cancel Tom Thu 11:30 with Elena (#1, "Friday morning") and
Chris (#2, "Friday") waiting: **no automatic offer** — preference
filter in `maybeOffer` skips both, slot rests open until staff
"Offer to waitlist" (which ignores preference). Declining that
staff offer then also fails to pass to Chris (auto path
re-applies the filter), contradicting spec §4 fair order +
decline-passes-next. Either spec the preference rule honestly
(and make decline/expiry chains consistent with the staff
offer) or offer in fair order as spec'd.

### D3 — MEDIUM: duplicate late report → duplicate staff-decision tickets (K4, K5)
"25 min late" for Tom twice files **2 staff-decision tickets**;
overriding one leaves the other "Staff decision pending" in the
queue/summary for a patient already checked in late. Board late
buttons have no already-reported guard (unlike reminder queue /
no-show mark / waitlist join). Same for repeated within-grace
reports.

### D4 — MEDIUM: late→waitlist duplicates an existing waiter (L1)
Elena (already waiting #1) reported 25 late → "Add to waitlist"
creates a **second waiting Elena entry**. The no-show→waitlist
path has the same unguarded push (code-read). Join-form
duplicate refusal is bypassed by both staff paths.

### D5 — MEDIUM: barrier capture after fee-review clears the human flag (M2)
Ruth: Transport → fee review (needsHuman=true) → barrier
"Forgot" sets `needsHuman=false` and overwrites lifecycleState,
silently dropping the pending fee review from the human queue.
Barrier + fee must combine (spec §6), in either order.

### D6 — LOW: change-request and fee-review route to Nurse Alex, spec says Priya — Reception (C2, M6)
In-call change request tickets needs-human but assignee Nurse
Alex (generic needs-human routing), spec §1 says Priya. Fee
review after unwell barrier likewise stays Nurse Alex, spec §6
says Priya. Human either way; wrong queue.

### D7 — LOW: board reset orphans offer tickets; Sam-call variant duplicates the offer (O3 + mini-probe)
Reset restores the seed board but leaves the backfill ticket
"Offer pending" with no offer behind it. After a Sam *call*
cancel + reset, the next ticket change re-frees Fri 11:00 and
files a **second** pending-offer ticket for Elena. Reset notice
claims ticket-linked slots re-sync; they only do on the next
ticket change, duplicating instead of reconciling.

### D8 — LOW (honesty): activity cards claim "Call Answered" for lifecycle-only tickets (P8)
With zero calls made (barrier + late + reminder-cancel only),
hero activity shows "Call Answered — Elena Petrova" for a
backfill-offer ticket. `deriveActivity` treats every ticket as
a call. Lifecycle tickets should not fabricate call cards.

### D9 — LOW: stale reminder counted as pending in summaries (R1)
Sam's reminder goes stale (staff cancel) but board + CC
summaries still count 3 reminders pending; only 2 are
actionable. Summary should exclude stale reminders (or label
them), so CC/board counts match what staff can act on.

## Recommendation

Fix round for D1–D5 (D6–D9 same round, all small), re-QA with
this probe (must go 92/92) + builder probe + regression, then
merge sequencing by parent. No matcher changes needed; all
fixes are in `app/lifecycle.tsx` transitions/guards (plus
activity derivation for D8). One batched phone test at the end
of Phases 10–14 remains the final gate, per user decision.
