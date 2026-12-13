# PIP — Comprehensive-testing fix round builder note (D-C1 + D-C2)

Date: 2026-12-13. Branch `pip-phase14`, base `b078167` (Phase 14).
Production https://pip-ai-reception-desk-rtumma756.vercel.app
(Phase 7) untouched: no production deploy, no alias moved, never
re-pinned to `dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`. Preview only.
Matcher frozen (diff vs `2c61b96` = 0 bytes).

Source: independent comprehensive QA CONDITIONAL
(`docs/QA-REPORT-COMPREHENSIVE.md` on `pip-comprehensive-qa`,
243/246) — two storage-robustness defects, both fixed here.

## D-C1 (MEDIUM) — partial/missing-field stored records crashed the app

New `app/store-guard.tsx`: shared load-time validation helpers
(`cleanRecord`, `cleanList`, `safeSeq`, one-warning-per-store
diagnostic). Rule applied in **every** loader: a record missing a
required field, with a wrong-typed required field, or with an
unknown kind/status enum is **dropped** — never repaired into
fabricated clinical/admin/consent/booking state; a wrong-typed
**optional** field is stripped, keeping the surviving record;
valid records pass through untouched (same object, extra fields
preserved), so healthy stores keep byte-for-byte semantics. A
store whose overall shape is wrong reseeds to demo state, as
before. One `console.warn` per store per page load when records
were ignored — no error storm, no blank page. Because loaders
now validate before any render reads stored fields, a `?fresh=1`
load succeeds regardless of prior tamper (boards may load the
tampered store before the fresh clear runs; it no longer crashes,
then the clear + reload lands on clean seeds).

Per store:

- **Tickets** (`pip-tickets-v1`, business.tsx): core fields
  (id/scenario/status/caller/need/preferred/slot/callback/outcome)
  required — `[{"id":"PIP-9999"}]` is dropped, not shown as a
  ghost. ~40 optional fields type/enum-checked (reviewState,
  priority, identityState, lifecycle/clinical/admin/ops kinds,
  needsHuman, lateMinutes, …); invalid transcript turns / notes /
  timeline entries dropped from their lists, non-array transcript
  becomes empty (no turns fabricated). Duplicate ids keep the
  last copy (two-tab merge winner).
- **Ticket counter** (`pip-ticket-counter-v1`): guarded read;
  values < 1001 / non-numeric restart at 1001 and allocation
  skips ids already in the store.
- **Lifecycle** (`pip-lifecycle-v1`): appointments (part/status
  enums, patient string-or-null), waitlist (seq must be a finite
  number, laterLabel/laterApptId string-or-null), offers,
  reminders validated; wrong-typed offers/reminders keep only
  survivors; pre-reminders stores still gain seed reminders;
  `resetIgnoredTicketIds` filtered to strings; seq floored above
  existing id suffixes so ids are never re-minted. Parser lives
  in store-guard (lifecycle.tsx is at its per-file cap).
- **Clinical** (`pip-clinical-v1`): kind enum + core fields
  required; `missing` filtered to strings; enquiry/closed must
  be boolean; seq floored.
- **Admin** (`pip-admin-v1`): kind enum + core fields required;
  wrong-typed `fee` stripped (never a fabricated fee); seq floored.
- **Operations** (`pip-operations-v1`): records, consents
  (status enum — unknown status drops the consent; consent is
  never fabricated), preferences validated; wrong-typed consent
  list falls back to the seed list so a recorded revocation is
  never lost; invalid batch falls back to the **unapproved** seed
  batch (approval never fabricated); Phase 14 caregiver-code
  backfill preserved; seq floored.
- **Front desk** (`pip-frontdesk-v1`): kind enum + core fields
  required — the `state`-missing recall that crashed
  `frontSummary` is dropped; unknown `feeFlag` stripped (never
  becomes a fee); opt-out list keeps only real names, wrong-typed
  list falls back to seed opt-outs so a permanent opt-out is
  never lost; seq floored.
- **Business profile** (`pip-profile-v1`): already field-validated;
  open/close times now must be real clock times (`99:99` no
  longer passes). Fees/grace bounds unchanged.
- **Voice diagnostics** (`pip-voice-diag-v1`): entries must have
  string t/event/detail; incomplete entries dropped.
- **Tour/privacy flags**: string-compare only, writes already
  guarded — audited, no change needed.

Audit: every `localStorage` read/write in `app/*.tsx` is now
inside a guarded loader/saver/clear; every `.split`/`.startsWith`/
etc. on stored fields (ticket caller, queue-record state, …) is
covered by the required-string validation above.

## D-C2 (LOW) — quota write failure was uncaught

`allocTicketNumber` counter write guarded (the reported root
cause), and **every** data-store saver now catches quota/denied
failures the same way: ticket store, lifecycle, clinical, admin,
operations, front desk, business profile. In-memory flow always
continues (numbering dedupes against stored ids). Honest
in-product note: the Command Center shows "Saving to this
browser failed (storage full or blocked) — this simulated demo
keeps working in memory, but changes may not survive a reload"
only after a save has actually failed (renders nothing while
saves succeed), plus one `console.warn`. Zero uncaught
pageerrors. Tour/privacy/diag flag writes remain silently
in-memory by design (no data loss to report).

## Self-test

Local production build (`npm run build` clean, `npm run lint`
0 errors), served on localhost:3220, headless Chromium, stubbed
SpeechRecognition (real voice/phone remains the user's batched
test), clock fixed 2026-12-11T15:08Z — same method as QA.

- Comprehensive probe (`scripts/verify-comprehensive.mjs`, copied
  from the QA worktree, original checks untouched): **246/246**
  on the first run; then 7 checks added for this round (partial
  records + missing-field variants in every store, bogus
  consent/batch/feeFlag/opt-out handling, seq flooring, quota on
  counter-only and tickets-only writes, quota on **every** write
  path with per-key attempt counting + save-failed note assert):
  **253/253** (A 66/66, B 57/57, C 19/19, D 111/111), 390/834/1440 zero
  overflow, zero console errors in the main profile.
- Regression spot: whitelist 630/630 (wrong commits 0/478, clear 134/134),
  Phase 9 57/57, merge 20/20, Phase 12 independent 97/97
  (extracted read-only from `pip-phase12-fixround-qa`),
  Phase 14 70/70.
- Matcher diff vs `2c61b96`: 0 bytes. App source files all
  ≤ 92,160 B (largest demo.tsx 91,743 B, lifecycle.tsx 91,337 B).
- Preview: https://pip-ai-reception-desk-qrk9lwtfj-rtumma756.vercel.app
  (`dpl_G7m9tTq7Jb7ydxsUwKJrcAhbTBQD`, one attempt via
  scripts/deploy-vercel.mjs; HTTP 200 with Phase 14 copy in
  served HTML after build).
  Headless Chromium egress to Vercel is blocked in this
  environment, so behavioural evidence is the identical local
  production build; Preview verified by HTTP + served copy.

## Honest limits

Simulated demo throughout: synthetic patients, localStorage
only, no real telephony/SMS/email/payment/clinical system.
Corrupt-storage cases are synthetic tampering; recovery drops
incomplete records rather than guessing at them. Real voice,
mic, iOS Safari and the two-phone experience remain the user's
batched phone test on Preview as final proof. Production stays
Phase 7 until the parent sequences promotion.
