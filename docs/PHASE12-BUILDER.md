# PIP Phase 12 — builder report

Branch `pip-phase12` (worktree `~/workspace/pip-phase12-wt`), from
`pip-phase11` @ `a0024c8` (Phase 11 SHIP). Spec: `docs/PHASE12.md`
(spec-first, roadmap wording verbatim; three honest-shape notes at
its end — fee schedule in settings, identity gate before
patient-specific account/records/contact data, simulated payment
is staff-recorded with no card data anywhere). Production
untouched: no production deploy, no alias move, never re-pinned
to `dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`. Preview only via
`scripts/deploy-vercel.mjs`. Matcher frozen:
`git diff a0024c8 -- app/matcher.tsx` is empty; new voice beats
commit only on exact chip label/reply text.

## Scope delivered vs roadmap

- **New-patient intake checklist** — in-call overlay ("Admin,
  coverage or fees" chip beside the Phase 9/10/11 chips):
  demographics confirm (synthetic) → coverage status with
  obviously-fake sample values (never a health-card number, and
  the line says so) → pharmacy → records-transfer task → forms
  list in the confirm summary (intake form, privacy consent,
  + records-transfer consent when transferring) → own ticket
  routed Priya — Reception. Duplicate open intake refused in
  words with the ticket reference. Staff queue: forms pack sent
  (simulated — no real email), intake checked — ready for first
  visit, callback needed for missing details.
- **Coverage/billing enquiry + fee schedule** — labelled sample
  fee schedule in Business profile settings (missed $40, records
  copy $30, form completion $25, uninsured visit $75 defaults,
  editable), displayed in the admin section; every amount PIP
  quotes comes from settings (probe changes missed fee to $55
  and the display + quote + payment-route ticket follow).
  Coverage question: PIP states it can't verify coverage/OHIP
  eligibility, explains insured vs uninsured in general terms,
  tickets staff review — no eligibility answer. Quote vs
  staff-review, receipt and dispute tickets; staff decisions
  (coverage checked / quote confirmed / receipt issued / dispute
  reviewed) labelled simulated human decisions.
- **Missed-fee enquiry/dispute/waiver review** — identity-gated
  (Phase 9 two identifiers, stated identity must be the caller;
  mismatch discloses nothing, callback-to-number-on-file enquiry
  ticket + queue record). Waiver request with reason chips →
  human-decision-pending ticket; dispute branch; "How do I
  pay?" → staff-issued simulated invoice, "never share card
  details with PIP". Staff: waiver approved/declined by staff
  (labelled human decisions; approve unreachable after decline),
  dispute reviewed, payment recorded + receipt issued
  (simulated). **No card field exists anywhere** — probe asserts
  zero card/cvc/expiry/bank/password inputs in the DOM.
- **Documents/form/records request** — identity-gated; type →
  delivery method → confirm summary (signed-consent + ID steps,
  sample fee from settings or "fee confirmed by staff" where no
  schedule amount applies, 10-business-day simulated turnaround,
  "PIP never releases records — staff do"). Staff sequence
  consent received → ID verified → released by staff with a
  disclosure-log timeline event; release/ID buttons are not
  offered before their prerequisite and the handler refuses
  out-of-order actions in words. Declined-by-staff closes with
  nothing released. Duplicate open request refused.
- **Contact/demographic update** — identity-gated; field →
  synthetic sample new value (or staff-to-confirm) →
  confirm-back summary with old → new values read back before
  filing; old value retained in ticket detail and in the
  staff-applied timeline event. A caller with no identity record
  (Jordan) can never pass — honest failure + callback ticket,
  nothing disclosed or changed.
- **Sync** — new ticket fields `adminKind`, `adminState`,
  `adminQueue`, `adminDetail`, `adminTurnaround`, `adminFee`:
  ticket panel row, inbox admin line, search, CSV columns + JSON
  keys, timeline events, Command Center admin-queues panel
  (same counts as the section strip), hero activity labelled by
  actual event. Admin store `pip-admin-v1`: read-modify-write,
  two-tab `storage` sync, persistence, `?fresh=1` / Clear reset
  to seed. An admin intake files its own ticket — the call
  ticket is never overwritten and the beat never moves.
- **Voice** — 7 fixed lines × 3 Kokoro voices
  (`scripts/gen-voices-phase12.py`, 21/21 generated,
  51,885–85,485 B each, speak text = on-screen text): admin-menu,
  admin-identity-failed, intake-done, billing-done, waiver-done,
  records-done, contact-done. Identity ask reuses the Phase 11
  `clinical-identity-ask` recording with identical words.
  Dynamic fee quotes / confirm summaries / confirm-back via
  `tts:` exact text. Call scenes reuse the call's voice capture
  + talk timer + 60 s cap. (First generation run failed its size
  check on 5 files; menu line shortened and Calm speeds raised,
  regenerated — all 21 under the 92,160 B cap.)

## Boundary evidence

Boundary copy in the menu line, every done line, the section
header, fee-schedule panel, Command Center panel and ticket
outcomes. Probe proves: coverage question gets no eligibility
answer; quote amounts only from settings ($40→$55 change flows
through display, quote and ticket); identity mismatch/failure
on waiver, records and contact discloses/changes nothing
(including Jordan stating Maya's identity); waiver approve is a
labelled staff decision and unreachable after decline;
release is unreachable before consent + ID; no card-detail
field exists in the DOM; urgent chip and urgent voice interrupt
to the Phase 9 handoff; non-whitelist voice clarifies, exact
chip voice commits. Synthetic data only; simulated labelling
throughout.

## Carry-in N1 (Phase 11 LOW) — fixed

Choice (documented in `docs/PHASE12.md` §9): generic inbox
"Mark resolved" **closes/syncs** the linked open queue record
instead of blocking. `closeClinicalForTicket` /
`closeLifecycleForTicket` / `closeAdminForTicket` close the
record as "Closed by staff from inbox (simulated)" — explicitly
no clinical/waiver/records/payment decision implied (an
incomplete refill is not approved, a waiver is not granted,
records are not released; ticket outcome + timeline say so),
sync the ticket's clinical/lifecycle/admin state, clear
needs-human, and section-strip + Command Center counts drop
consistently. Lifecycle records closed: waiting waitlist entry,
pending offer, pending reminder, no-show follow-up, pending
late decision (ticket-derived count synced via lifecycleState);
appointments are never cancelled by generic resolve. Probe
cases: admin contact ticket, clinical identity enquiry,
incomplete refill, Sam late decision — all counts sync, no
decision fabricated. Queue actions remain how a real decision
is recorded.

## Files

New `app/admin.tsx` 70,410 B (store, transitions, section UI,
overlay hook, entry-chips/inbox-line/field helpers moved or
added to fund demo wiring). `app/demo.tsx` 91,565 B (cap
92,160; entry chips moved verbatim to `app/admin.tsx`),
`app/lifecycle.tsx` 91,226 B (N1 closer), `app/clinical.tsx`
69,395 B (N1 closed flag + closer), `app/business.tsx` 68,817 B
(admin fields, sample fee schedule in profile + settings,
search/export, CC panel), `app/review.tsx` (N1 resolve sync),
`app/panels.tsx`, `app/hero.tsx`. All files under the cap.

## Self-test (local production build, headless, stubbed SR)

Build clean; lint 0 errors (7 pre-existing warnings).

- `scripts/verify-phase12.mjs`: **84/84** — seeds/labels/CC
  summary/fee-schedule display/no-card-fields; menu abandon
  files nothing; intake complete (transfer + forms) / duplicate
  refused; coverage (no eligibility answer) / quote / receipt /
  dispute / duplicate refused; waiver identity mismatch →
  verified request / duplicate refused; records duplicate
  refused; contact confirm-back old→new; voice clarify/commit;
  urgent chip + voice → Phase 9; Jordan records/contact
  identity always fails; Sam dispute + form fee; staff actions
  (forms double-send refused, intake checked, receipt issued,
  waiver approve double-tap = one decision, simulated payment +
  receipt, consent→ID→release + disclosure log with release
  unreachable before prerequisites, contact applied with old
  value in timeline, all Maya billing staff-decided, waiver
  decline → payment, records decline, dispute reviewed,
  enquiries closed); settings fee $40→$55 drives display +
  quote + payment-route ticket; how-to-pay never-share-card
  wording; N1 generic-resolve sync (admin/clinical
  enquiry/incomplete refill/late decision); search; CSV/JSON
  content + real CSV and JSON downloads; persistence; two-tab
  sync; fresh-link reset; Kokoro ×3 presence/sizes;
  1440/834/390 zero overflow; zero console errors.
- Regression, all re-run on the same build: verify-whitelist
  **630/630** (wrong commits 0/478, clear 134/134);
  verify-phase9 **57/57**; verify-phase9-fixround **20/20**;
  verify-rebrand **39/39**; verify-rebrand-fixround **26/26**;
  verify-merge **20/20**; verify-phase10 **70/70**;
  verify-phase10-fixround **12/12**; verify-phase10-fixround2
  **26/26**; verify-phase10-independent **91/91**;
  verify-phase10-fixround2-independent **53/53**;
  verify-phase11 **66/66**; verify-phase11-independent
  **86/86**.

## Preview

Preview deployed (one attempt via `scripts/deploy-vercel.mjs`):
https://pip-ai-reception-desk-fngglpsii-rtumma756.vercel.app
(deployment `dpl_G1XKp1swgSt1xdwhbWKzNxuzSb1m`, target null,
alias [] — Preview only). Verified HTTP 200 with the admin
section ("Intake, coverage, fees, records — routed, never
decided") and sample fee schedule in served HTML after build
completed. Headless probe evidence above is the local
production build; independent QA should probe the Preview.

Production untouched confirmation: only the Preview deployment
above was created; no production deploy, no alias move, and
`dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN` was not touched. Code commit
`6f11241` on `pip-phase12`, pushed to origin.

## Fix round — D1 (independent QA CONDITIONAL SHIP, 2026-12-13)

Defect: after generic inbox "Mark resolved" closed a lifecycle
record (waitlist/no-show/late), board + Command Center counts
stayed stale in-session until reload (storage correct).
`app/lifecycle.tsx` reload effect deps were `[tick]` only, vs
clinical/admin `[tick, tickets]`.

Fix (commit `14eae41`): lifecycle reload deps `[tick, tickets]`
— one line, +9 B (`app/lifecycle.tsx` 91,235 B, cap 92,160).
Class audit of every surface reading lifecycle/clinical/admin
stores: clinical + admin sections already reload on
`[tick, tickets]`; Command Center strips render the section
summaries (`onSummary`), so they refresh with the sections;
hero activity derives directly from the `tickets` prop;
review queue, inbox lines and dashboard counts derive from
tickets. Lifecycle was the only stale surface. D2/D3 (LOW
observations) untouched, as directed.

Probe additions (`scripts/verify-phase12.mjs`, +4 checks):
generic-resolve each lifecycle record kind — waitlist, backfill
offer, no-show, reminder — asserting board AND Command Center
counts each drop by one in-session with no reload (relative
before/after). A pending reminder carries no ticketId in the
normal flow (set only when answered), so that branch is
defensive; the probe simulates a linked pending reminder via
storage, reloads once so the board shows it, then resolves.

Self-test (local production build of `14eae41`, headless,
stubbed SR): build clean; lint 0 errors / 7 pre-existing
warnings; builder probe **88/88** (84 + 4 D1); independent
probe **97/97** (H4b/H8b now pass); regression spot set
whitelist **630/630**, phase9 **57/57**, merge **20/20**,
phase10-independent **91/91**, phase11-independent **86/86**;
390/834/1440 zero overflow; zero console errors; all files
≤ 92,160 B; matcher diff vs `a0024c8` empty (frozen).

Preview (one attempt via `scripts/deploy-vercel.mjs`):
https://pip-ai-reception-desk-ajiqun5l1-rtumma756.vercel.app
(deployment `dpl_E3CoVRk5WNPtBsEsu2FTSB4miBv9`, target null,
alias [] — Preview only). Verified HTTP 200 with the admin
section in served HTML. Probe evidence is the local production
build of the same commit.

Production untouched confirmation: only the Preview deployment
above was created; no production deploy, no alias move, and
`dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN` was not touched. Commits
`14eae41` (fix) + this report on `pip-phase12`, pushed.
