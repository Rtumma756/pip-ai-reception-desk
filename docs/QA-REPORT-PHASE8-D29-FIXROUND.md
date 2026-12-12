# Phase 8 D-29 fix round (builder report)

Date: Dec 11, 2026. Builder fix for independent D-28 re-QA
NO-SHIP (`docs/QA-REPORT-PHASE8-D28-INDEPENDENT.md`). Local
build only; no Vercel calls (upload API 429 `api-upload-free`)
— **Preview deploy pending the rate limit**, to be re-run by
the parent. Production checked by plain HTTPS GET only, alias
untouched, never re-pinned to
`dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`. User approval on record
Dec 11 ~1:08 p.m. EST ("Go ahead — fix it, and all later
rounds too") covers processing this checkout for the fix
round. Simulated demo, no real calls; recognition stubbed in
E2E, no mic claimed.

## Fix by class (structural, not phrase list)

1. Beyond/done/through-over/interruption finals: beyond + ANY
   object (me/us/saving/help/repair; beyond doubt/question
   stay clear); done/finished/gone + for-good/forever/once-
   and-for-all and intensifier frames either order (well and
   truly done, truly finished, good and done); value-noun
   subjects with over/through/past/done predicates (Thursday
   is over, that slot is through, that slot has gone);
   over/past/through + value + already/now; interruption
   subjects generally (next/other/following + any person noun
   is here/has arrived/is waiting, any organisation subject is
   calling/ringing me, no time to talk). Distinct stated
   alternative still resolves; marker + clear final supersedes.
2. Benign-participle tails by grammar: the exemption holds
   only for an empty/benign tail or a tail affirming THIS
   beat's action. Through/by/via/on/to/with/in-favour-of/
   instead-of + any gerund (adverb included), already + any
   completed-action participle with its object, bare action
   gerund/participle, for + a different person (someone
   different/else, another person, him/her/them, my sister),
   a different/another day-time, against + gerund, instead —
   all void the exemption at every beat, symmetrically. The
   exemption is beat-aware and tail-scoped (a prefix affirming
   a different action cannot exempt a wrong-action tail),
   requires a participle head or scrap/get-rid-of-appointment
   form (bare "that one ditched" still rejects), and a move
   tail at a two-move-chip beat affirms only with a stated
   slot. Affirming tails at the right beat affirm (by
   scrapping / in favour of cancelling at cancel-confirm,
   through rescheduling / in favour of moving / by postponing
   at move-confirm, by/through booking at book-confirm).
3. Negated clear additions: negation scopes over connect/
   transfer/pass/put-through/bring/fetch a person (incl.
   transfer my call) and reserve/save/secure/take that slot
   for me. A lone negated connect/reserve clarifies — never
   commits the affirmed action, never guesses the opposite
   chip; shorter negated get/need/want-person forms keep
   their decline reading. Wrong-action finals generally (two
   distinct action imperatives with no marker between them,
   or one action naming a beat not on offer after an
   affirmation) clarify.
4. Leaks: time-qualified certainty generally (certainty +
   this/that/at-this/for-this + any time noun, right this
   second, for now/today/the moment); open/fine/okay/happy-
   class + with/to/about/for + change gerund/infinitive or
   different/other/another value; keep-statives with day
   nouns (keep the regular, my routine slot, my usual
   Thursday, regular Thursday, bare my usual).
5. Clear speech: the morning/afternoon slot please, morning/
   afternoon for me please, reserve that slot for me, that
   cancellation/move/booking is right, go ahead with the
   cancellation/move, settled on Thursday; novel-doubt
   corrections (in the bin / gotta fly / handled by scrapping
   it / eighty percent sure, actually yes book it) resolve to
   the clear final; distinct alternative (afternoon beyond
   me / is over / done and dusted) resolves to the asserted
   slot.

## Verification (local exact-commit build, stubbed recognition)

- Builder probe `scripts/verify-phase8-d29-fixround.mjs`:
  **2154/2154 passed**. Battery: qa=45 (every D-29 QA final
  at confirm/cancel-confirm/move-confirm/slot/negotiation/
  handoff), tailQa=108 (every participle × every QA tail at
  confirm/cancel/move), doubt=500 fresh beyond/done/subject/
  over/interruption finals, tailFresh=1,116 fresh participle
  tails (prep + gerund, already + participle, for-person —
  affirm only at the beat naming that action), leaks=220,
  negated=29, clear=74, corr=17. Zero rejected-value or
  wrong-action commits; clear speech committed 74/74 (100%).
- Regression on the same build: D-28 885/885, D-27 773/773,
  D-26 679/679, D-25 570/570.
- E2E headless, stubbed `SpeechRecognition` (no mic claimed):
  Maya slot/confirm/negotiation — beyond-us, done-for-good
  and confident-this-week slot finals stay + clarify, distinct
  afternoon-beyond-me advances; "yes book it, that one beyond
  me" and "…my next patient is here" stay on confirm, nothing
  stored/advanced; clear handled-by-booking advances and
  stores Thursday 10:30; negotiation over-that-slot-already /
  clinic-calling / fine-with-cancelling stay, clear thumbs-up
  stores the today-3 callback; tomorrow negotiation beyond-
  saving stays, clear sign-me-up stores. Sam — handled-by-
  moving with no slot stays, not cancelled; clear could-you-
  cancel advances; "yes cancel it, sorted already moved it"
  and handled-by-booking stay, not cancelled, nothing
  changed; clear cancellation-is-right cancels. Move-confirm
  handled-through-cancelling stays + clarify. Jordan beyond-
  redemption stays, clear free-up advances. Handoff do-not-
  connect-me-to-a-person stays + clarify (no handoff commit).
  Callback scenes (seeded): booked beyond-me / done-for-good /
  already-moved / confident-this-week stay, still Scheduled;
  clear count-me-in confirms (Resolved, completion stored);
  message book-Thursday beyond-me / done-for-good / keep-the-
  regular stay, no booking; clear book-me-down commits.
  390 px zero overflow; zero in-app console/page errors.
- Lint 0 errors, 7 pre-existing warnings. Build clean.
- File sizes: demo.tsx 83,084 B, matcher-lexicon.tsx
  78,822 B, matcher.tsx 64,432 B, matcher-correction.tsx
  64,386 B — every `app/*.tsx` under the 92,160 B cap.
- Production https://pip-ai-reception-desk-rtumma756.vercel.app
  unchanged by plain HTTPS GET only: 200, 20,645 B, md5
  `f08c92a6c5621a08eeb24cdbcd836f8d`. No Vercel calls;
  Preview deploy pending the upload rate limit (429).

## Residual risks

Independent re-QA required before any production merge, as in
prior rounds. Known safe-direction over-clarification remains
possible for novel clear constructions outside the benign
frames (the residue backstop clarifies rather than guesses);
affirming-tail forms outside the participle-head grammar may
clarify instead of affirming. Real audio / iOS / phone not
claimed; Preview deploy still pending the Vercel limit.
