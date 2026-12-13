# PIP — Comprehensive independent QA report (Phases 8–14)

Date: 2026-12-13. Independent QA owner (did not build these phases).
Base: `pip-phase14` @ `b078167`. QA branch: `pip-comprehensive-qa`
(own worktree `~/workspace/pip-comprehensive-qa-wt`). No app code
modified — report + probe script only. Production
https://pip-ai-reception-desk-rtumma756.vercel.app untouched: no
production deploy, no alias moved, never re-pinned to
`dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`.

User direction (Dec 11): complete till Phase 14, then comprehensive
business-flow, negative, alternative-path and overall-sync testing.
Matcher frozen (tight whitelist; idiom clear-rate is not a defect).

## Verdict: CONDITIONAL

All 14 cross-phase business journeys pass in one accumulating
profile, alternative-path matrix passes, overall sync holds after
every journey, and the full regression floor is green. Two negative-
quadrant defects block an unconditional SHIP, both in storage
robustness (explicit criterion: stale/corrupt localStorage must not
crash the app):

- **D-C1 (MEDIUM)** — partial/missing-field stored records crash the
  whole app to a blank page.
- **D-C2 (LOW)** — storage-quota write failure throws an uncaught
  error during ticket filing (call still progresses in-memory).

Fix round: validate/normalise records on load (tickets + front-desk
at minimum; audit every loader the same way) and guard the ticket
counter write; re-run `scripts/verify-comprehensive.mjs` isolated
cases + a regression spot round. Then SHIP for parent merge
sequencing. No safety, identity, consent, opt-out, clinical-boundary
or sync defect was found; nothing here blocks merge sequencing
planning, and the batched user phone test remains the final proof
for real voice/device behaviour.

## Method / environment

- Local production build (`npm run build` clean; `npm run lint`
  0 errors, 7 pre-existing warnings), served on
  `http://localhost:3220`, headless Chromium (Playwright),
  **stubbed SpeechRecognition** (exact-phrase injection; real
  voice/mic/phone remains the user's batched test), external routes
  aborted, clock fixed 2026-12-11T15:08Z (Toronto morning).
- Preview https://pip-ai-reception-desk-jw5kjg7bf-rtumma756.vercel.app
  (`dpl_E82PbtgzfVgZnG6Cczr4eFLoR7dR`): HTTP 200 via curl with
  Phase 14 recalls/check-in/out copy in served HTML. Headless
  Chromium egress to Vercel fails (`ERR_TUNNEL_CONNECTION_FAILED`),
  so the probe ran against the identical local production build —
  stated plainly, Preview browser probing is **blocked by egress**,
  not passed.
- New probe: `scripts/verify-comprehensive.mjs` (own, this round).
  One main profile: journeys accumulate state (45+ tickets by the
  C-matrix), sync asserted after every journey. Corrupt-storage /
  quota / mic-blocked cases run in isolated contexts.
- Probe iterations: run 1 exposed probe bugs (JSON export key is
  `ticket`, hero label is CSS-uppercased in innerText, duplicate
  outreach button is withdrawn rather than refused, empty identity
  Verify is disabled); run 2 = 242/246 with the 2 real defects +
  2 probe-regex artefacts; run 3 (final, probe artefacts fixed)
  numbers below. No app code was changed between runs.

## Comprehensive probe results (final run)

Total **243/246**. The 3 failing checks are two defects: D-C1
(missing-field crash, counted twice — initial load and the
`?fresh=1` recovery load) and D-C2 (quota).

| Quadrant | Result | Notes |
|---|---|---|
| A. Business-flow E2E | 66/66 PASS | 14 journeys, one profile |
| B. Negative | 47/50 | D-C1 (×2 checks), D-C2 fail (below) |
| C. Alternative paths | 19/19 PASS | branch matrix below |
| D. Overall sync | 111/111 PASS | after every journey + end |

### A. Journeys (all PASS)

Execution order optimised to avoid seed conflicts (J14/J2/J1 first);
each journey asserts end state + ticket/timeline correctness, then
the D-sync battery runs before the next journey.

| # | Journey | Checks |
|---|---|---|
| J1 | Recall outreach (Sam) → book → reminder confirm → check-in → check-out follow-up booked | 8/8 |
| J2 | Missed appointment (Maya) → case-ref 1042 → rebook Thu 10:30 → callback negotiation (alt time) → outbound callback resolves | 9/9 |
| J3 | Refill intake → clinician approval → pharmacy queue answered | 6/6 |
| J4 | Results identity fail → enquiry queue → staff close, count drops in-session | 4/4 |
| J5 | Referral outbound Requested→…→Consult note + inbound incomplete-refused→complete→accept | 5/5 |
| J6 | Mass-reschedule approve → Grace declines / Tom waitlist / Nadia+Maya accept → Grace reminder-reschedule frees slot → Elena decline→Chris expire→offer-again→Elena accept→chain Chris accept | 13/13 |
| J7 | Voicemail red-flag (Tom) → urgent callback scheduled → callback scene books → staff urgent completion; board slot not silently overwritten | 7/7 |
| J8 | Complaint → manager queue → manager callback kept → review resolves | 5/5 |
| J9 | Caregiver consent absent→capture (Sam→Jordan, appointment scope)→pending not active→staff confirm→verified-code proxy appointment help | 7/7 |
| J10 | New-patient intake (Jordan) → coverage question (no eligibility answer) → fee quote $75 sample → waiver review (Maya) → staff decline → staff payment/receipt | 9/9 |
| J11 | Records request → consent → ID → staff release + disclosure-log timeline | 5/5 |
| J12 | Overflow hold (emergency screen, honest position) → keep-holding → abandon → callback promise → staff outbound callback completed | 7/7 |
| J13 | No-show (Ruth) → Transport barrier → fee review (no amount) → rebooked | 3/3 |
| J14 | Late 25 min beyond grace → staff override → check-in (forms+fee post-identity) | 6/6 |

### B. Negative (47/50 — 2 defects, 3 failing checks)

Passed: invalid phone; hedged/negated/rejection/unmatched voice at
name, negotiation, late and all four overlay menus (clarify, store
nothing, beat does not move); duplicate refill/complaint/intake/
hold/recall-response/outreach; double-taps (referral advance,
batch approval, waiver approval, batch outreach, forms-pack,
manager callback, voicemail schedule); mid-flow abandonment in
clinical/admin/operations/front-desk/FAQ overlays (no half-filed
tickets, ticket count unchanged); empty identity form (Verify
disabled), wrong case-reference digits, third-party identity on
recall/records/contact/results/waiver/consent-capture gates;
caregiver wrong-name / wrong-code / unknown-code all fail closed
(no appointment-help chip); empty waitlist name; nonsense search
honest empty state; tampered-JSON in every store (loads, seeds,
nothing fabricated); wrong-typed stores/profile (defaults restored,
no fake fee/grace); mic blocked (plain-language site-settings
guidance, tap path still works).

**D-C1 (MEDIUM) — partial stored records crash the app.**
Reproduction (isolated context, before load):
`localStorage["pip-tickets-v1"] = '[{"id":"PIP-9999"}]'` → pageerror
`Cannot read properties of undefined (reading 'split')`, body
renders ~70 chars (blank app). Independently,
`pip-frontdesk-v1 = {"records":[{"id":"z","kind":"recall"}],"optOuts":[]}`
→ `Cannot read properties of undefined (reading 'startsWith')`
(`app/recalls.tsx` summary assumes `r.state`), same blank app.
Clinical/admin/operations/lifecycle partial records did not crash
in isolation. Loaders check array-ness only
(`loadTickets` app/business.tsx, `loadFront` app/recalls.tsx).
Risk: stale storage from an older build / partial write bricks the
demo. `?fresh=1` clears the stored value, but for the front-desk
tamper the fresh load itself still crashes (state is read before
the clear takes effect; body ~70 chars) — a subsequent plain
reload then recovers. Ticket-store tamper recovers on the fresh
load itself. Fix: shape-validate/filter records on load in every
loader, default missing string fields.

**D-C2 (LOW) — quota write failure is uncaught.**
Reproduction: `Storage.prototype.setItem` throws
`QuotaExceededError` for app keys; answer call → "I missed my
appointment" → uncaught pageerror `quota`. Call still progresses
in-memory and renders. Root: `allocTicketNumber()`
(app/business.tsx:60) writes the counter unguarded, unlike the
guarded store saves. Fix: try/catch the counter write (in-memory
numbering already dedupes against stored ids).

### C. Alternative paths (19/19)

Confirm vs change vs cancel (reminder confirm J1, reminder
reschedule+abandon J6, reminder cancel frees slot, confirm-overlay
exact-voice confirm, what-to-bring); offer accept vs decline vs
expire vs offer-again chain (J6); staff approve vs decline (refill
approve J3, waiver decline J10, waiver approve Nadia, records
decline Chris vs release J11, inbound accept vs incomplete-refuse
J5); within-grace (Tom 8 min) vs beyond-grace (J14); consent
absent/pending/present/revoked (J9 + Grace revoked message-only);
recall book vs decline-not-opt-out (regression) vs opt-out
permanent + re-outreach refused per-record and batch, booking
unchanged (Maya); reminder confirm/reschedule/cancel/stale
(Elena stale after chain, no action offered); hold keep vs abandon
vs callback-instead (J12 + duplicate refusal); negotiation agree
vs alt-time vs decline (J2 alt; decline in regression floor).

### D. Overall sync (111/111)

After **every** journey and at C/B/reload/two-tab/fresh points:
ticket ids unique; inbox row count = Command Center total = ticket
store; JSON export ids = store ids; CSV contains every ticket id +
lifecycle/clinical/admin/operations columns; CC needs-human count =
store; hero activity cards 1–4 with honest sample/live simulated
label; no orphan queue records (clinical/admin/ops/front/lifecycle
`ticketId` links all resolve); every ticket timeline-bearing;
search finds newest ticket by id in-session without reload.
End-of-run: real CSV+JSON downloads = store; ticket detail panel
renders stored timeline; persistence across reload (tickets +
opt-outs identical); two-tab concurrent actions (tab 2 waitlist
join while tab 1 files accessibility task — both land, ids unique,
counts update in-session); `?fresh=1` isolation (tickets cleared,
seeds restored, opt-outs reset); 390/834/1440 zero overflow with
accumulated data and on fresh surfaces; zero console errors in the
main profile; honesty sweep (Simulated labels, Command Center ·
Simulated, boundary copy present, no fake stats/customers/pricing,
no card-detail fields in DOM).

## Regression floor (all re-run, local production build)

| Battery | Result |
|---|---|
| whitelist | 630/630 (612 matcher cases, wrong commits 0/478, clear 134/134) |
| Phase 9 + fixround | 57/57 + 20/20 |
| rebrand + fixround | 39/39 + 26/26 |
| merge | 20/20 |
| Phase 10 (builder/fixround/fixround2/independent/fixround2-independent) | 70/70, 12/12, 26/26, 91/91, 53/53 |
| Phase 11 + independent | 66/66 + 86/86 |
| Phase 12 + independent + fixround-independent | 88/88 + 97/97 + 55/55 |
| Phase 13 builder + adapted independent | 103/103 + 76/76 |
| Phase 14 builder + independent | 70/70 + 73/73 |

Independent scripts for Phase 12/13-adapted/14 live on their QA
branches (`pip-phase12-fixround-qa`, `pip-phase14-qa`); extracted
read-only to /tmp and run against the same build. No regressions.

## Static checks

- Build clean; lint 0 errors, 7 pre-existing warnings.
- Matcher diff empty: `git diff 2c61b96 -- app/matcher.tsx` = 0
  bytes (frozen since the whitelist commit).
- App source files all ≤ 92,160 B (largest `app/demo.tsx`
  91,743 B, `app/lifecycle.tsx` 91,235 B); all 285 Kokoro MP3s
  < cap. Two pre-existing public GIFs exceed the cap
  (`public/pip-demo.gif` 1,826,500 B, `public/pip-mascot.gif`
  613,020 B, since Phase 1/rebrand) — noted, not a Phase 8–14
  regression; parent may treat as LOW housekeeping if the cap is
  meant literally for every file.
- Honesty/labelling: Simulated labels on hero/CC/sections,
  boundary copy present (no real SMS/email/call, PIP never takes
  payment / asks no card details, can't approve medication, never
  releases records, does not interpret), no fake stats, customers,
  testimonials or pricing found in copy sweep.

## Limitations (honest)

- Headless + stubbed SpeechRecognition: real voice recognition,
  mic behaviour on device, iOS Safari, audio playback quality and
  the two-phone experience are **not** proven here — user's batched
  phone test is final proof.
- Preview browser probing blocked by Chromium egress tunnel;
  Preview verified HTTP 200 + Phase 14 copy only. All behavioural
  evidence is the identical local production build of `b078167`.
- Simulated demo throughout: synthetic patients, localStorage only,
  no real telephony/SMS/email/payment/clinical system — by design
  and labelled; this QA does not claim otherwise.
- Corrupt-storage cases are synthetic tampering; D-C1 severity
  reflects demo bricking + stale-storage risk, not real-data loss.

## Release recommendation

**CONDITIONAL SHIP** for parent merge sequencing: merge planning
may proceed; before production promotion, land the D-C1/D-C2
storage-robustness fix round, re-run
`scripts/verify-comprehensive.mjs` (expect 246/246) plus a
regression spot round (whitelist + Phase 14 builder/independent),
then the user's batched phone test on Preview as final proof.
Production remains Phase 7 until the parent sequences promotion.
