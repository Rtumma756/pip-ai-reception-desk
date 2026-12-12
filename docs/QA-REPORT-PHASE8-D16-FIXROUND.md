# Phase 8 D-16 fix round — builder QA

Date: Dec 11, 2026. Builder round for D-16 from the independent
D-15 re-QA (`docs/QA-REPORT-PHASE8-D15-INDEPENDENT.md`, CONDITIONAL
SHIP, 525 cases). Preview only; production untouched. User approval
on record Dec 11 ~1:08 p.m. EST ("Go ahead — fix it, and all later
rounds too"), covering processing PIP checkouts for
fix/test/deploy Preview/push/QA rounds. Independent re-QA required
before any production merge. Simulated demo, no real calls; headless
stubbed `SpeechRecognition` only, real audio never claimed.

## Split first

`app/voice.tsx` was 91,853 B against the 92,160 B per-file cap
(307 B headroom). The pure matcher moved verbatim to the new
`app/matcher.tsx` (74,049 B at the split; 85,186 B after the fix);
`app/voice.tsx` is now 18,513 B (recognition capture, diagnostics,
talk-time helpers) and re-exports `matchSpeechToChoice`, so callers
are unchanged. Behaviour-unchanged verified on the split build
before the fix: D-15 probe 404/404, D-14 probe 441/441. Every
`app/*.tsx` is under the cap after the fix (largest: matcher.tsx
85,186 B, demo.tsx 83,084 B).

## Fixes (by class, extending the residue principle)

1. **HIGH — negation-final correction.** A trailing negated
   imperative / negation-final segment overrides any earlier
   affirmation or value; if the final segment negates the action
   the matcher clarifies, never commits the rejected value, at
   every beat: "yes perfect, no, do not book it", "yes, actually
   do not book it", "yes cancel it, no, do not cancel it",
   "Thursday morning, actually do not book it", plus variants
   (forget it / never mind / I do not want it / go for it actually
   do not book it). Lone negated imperatives keep decline/clarify
   handling; a distinct positive value after the negation still
   picks; "Thursday morning, not afternoon" still commits the
   morning. Intent corrections resolve to the final intent
   (rebook → missed; change → reschedule picks its own chip).
2. **MEDIUM — residual benign-vocab leaks.** Can-modal suitability
   (can work/suit/fit, can be good — "I can do…", "can I/you
   book…" stay clear); bare unavailability scoped as negation
   ("I am unavailable Thursday morning" clarifies, distinct
   alternative picks); copula-less and leading rejection predicates
   ("off the table Thursday morning", "Thursday morning off the
   table"); third-party pronoun beneficiary / possessive domain
   nouns ("book Thursday morning for her/them", "her
   appointment…"); third-person name mediation ("her/his name is
   Maya Patel", "she/he is Maya Patel", "this is about Maya
   Patel", "her reference ends in two"); check/see-first
   dependency; approximators ("or something (like that)",
   "something like…"); provisional-later intent ("I can change it
   later").
3. **LOW-MEDIUM — over-clarification.** Confirm affirmations
   without "yes" (go for it / do it / proceed / confirmed / that is
   correct/right / exactly right / book away / of course / by all
   means / please do / certainly / definitely), novel verbs
   (snag / register / shift / push / sort / jot / diarise, with
   "at a push" / "could shift" guarded), exact clock forms ("2pm
   Thursday", "Thursday at 10:30 a.m.", "ten thirty a.m.
   Thursday", negotiation "3pm today" / "10am tomorrow"; non-chip
   clock times clarify, never round).

## Verification (builder probe, local exact-commit build)

`scripts/verify-phase8-d16-fixround.mjs` — **372/372 passed**:

- Every D-16 QA example (slot/confirm/name/negotiation leaks,
  clear slot/confirm forms, the four HIGH negation-final cases,
  intent corrections).
- 83 fresh invented leak forms by class, all beats — all clarify.
- 54 negation-final/correction cases across intent, name,
  case-reference, slot, confirm, negotiation, Sam branch,
  cancel-confirm, and handoff beats — zero rejected-value commits;
  final values commit where stated.
- Fresh clear speech **143/143 committed (100%)**, target ≥90%.
- D-9–D-15 regression sample 40/40; prior probes on the same
  build: D-15 **404/404**, D-14 **441/441**.
- E2E stubbed recognition: at Maya's confirm beat, "yes, actually
  do not book it" stays on the confirm beat with the clarify
  message and stores/advances nothing (ticket status/slot/callback
  unchanged); hedged slot speech ("Thursday morning can work",
  "I am unavailable Thursday morning", "book Thursday morning for
  her") stores nothing; Sam cancel-confirm negation-final does not
  cancel; callback booked/message negation-final and third-party
  phrases stay; clear speech completes (snag Thursday morning →
  go for it → negotiation, Thursday 10:30 stored; tomorrow-10
  callback stored).
- 390 px zero horizontal overflow; zero in-app console/page
  errors. `npm run lint` 0 errors, 7 pre-existing warnings;
  `npm run build` clean.

## Preview / production

- Preview https://pip-ai-reception-desk-fwkwfqrdx-rtumma756.vercel.app
  (dpl_Ejy66juxUDx3PwCWUxsRPNU9MWM5, target null, alias []) 200,
  22,848 B, title "PIP — AI Reception Desk"; served chunks carry
  D-16 markers ("go for it", "off the table", "by all means",
  "alrighty", "snag", "or something"). Preview only; production
  alias untouched, dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN not re-pinned.
  Headless Chromium cannot reach the Preview URL from this VM
  (ERR_TUNNEL_CONNECTION_FAILED), so E2E ran against the local
  exact-commit build and Preview identity was verified separately,
  as in prior rounds.
- Production https://pip-ai-reception-desk-rtumma756.vercel.app
  unchanged before and after deploy: 200, 20,645 B, md5
  `f08c92a6c5621a08eeb24cdbcd836f8d`.

## Residual risks

- Benign vocabulary remains the attack surface in both directions:
  fresh frames built from the newly-benign words (proceed / snag /
  shift / register / course / means) or new affirmation/verb/clock
  forms may leak or over-clarify; the residue backstop bounds
  leaks to frames it wrongly explains. Independent re-QA with a
  fresh benign-vocab battery is the gate, as in prior rounds.
- Negation-final forms outside the guarded shapes (e.g. a final
  segment negating with a novel verb, or a correction whose final
  segment is a question) clarify only if the residue/hedge classes
  catch them.
- Real audio / iOS / phone not claimed; headless stubbed
  recognition only. Production merge still gated on independent
  re-QA and the user's phone test.
