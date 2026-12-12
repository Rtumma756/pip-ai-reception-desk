# Phase 8 D-28 fix round (builder report)

Date: Dec 11, 2026. Builder fix for independent D-27 re-QA
NO-SHIP (`docs/QA-REPORT-PHASE8-D27-INDEPENDENT.md`). Local
build only; no Vercel calls (upload API 429 `api-upload-free`)
— **Preview deploy pending the rate limit**, to be re-run by
the parent. Production checked by plain HTTPS GET only, alias
untouched. User approval on record Dec 11 ~1:08 p.m. EST
("Go ahead — fix it, and all later rounds too") covers
processing this checkout for the fix round. Simulated demo,
no real calls; recognition stubbed in E2E, no mic claimed.

## Fix by class (structural, not phrase list)

1. Removal frames: object generalised to pronoun possessives
   (mine/yours/his/hers/ours/theirs), quantifier + noun (any
   calendar), determiner + modifiers + noun (my work diary);
   struck/crossed/removed-from, nowhere-in, behind-me/us,
   in-a-container frames — after any referent and as bare
   predicate finals.
2. Done/finished/gone + intensifier either order;
   through/over/past predicates with subject and referent
   forms (we are through, I am over/past that one, through
   with Thursday).
3. Put-aside container frame (put/stick/shove/tuck + referent
   + in/into/on/under non-booking container); in-my-diary and
   put/set aside for me reserves stay clear.
4. Hurry/interruption class: had-better-go, I-am-late,
   another call, called away, line ringing, get going/moving,
   they are calling me.
5. Benign-expansion: clear-participle exemption only when the
   tail is not rejecting (decided against, handled/settled/
   sorted by/on cancelling/moving, organised for someone
   else, taken care of already cancelled); a tail naming the
   affirmed action affirms it at cancel/move-confirm.
6. Leaks: half/partly sure, confident today, nothing is
   fixed, open/happy/willing to move/change/cancel,
   keep-statives (my regular one, usual time, as last time).
7. Clear: Thursday it is, please cancel that appointment,
   not afternoon/morning, confirming/perfect Thursday,
   reserve that for me, connect me to a person, bare
   morning/afternoon pick, bare confident/certain.

Distinct-alternative exception still resolves; marker + clear
final still supersedes.

## Verification (local exact build)

- `scripts/verify-phase8-d28-fixround.mjs`: **885/885** —
  113 D-28 QA-example cases (confirm + cancel-confirm + other
  beats; cancelling-tail forms at cancel-confirm correctly
  affirm), 405 fresh doubt/withdrawal/keep/done finals, zero
  rejected-value commits; 167 fresh leaks, all clarify; clear
  speech 138/138 (100%); 18 corrections/alternatives.
- Regression on same build: D-27 773/773, D-26 679/679,
  D-25 570/570.
- E2E headless, stubbed SpeechRecognition: Maya confirm
  "yes book it, that one off theirs" and "…done entirely"
  stay + clarify, nothing stored/advanced; clear "that one
  settled" advances and stores Thursday 10:30. Sam
  cancel-confirm "yes cancel it, that one done entirely" and
  "…i am late" stay, not cancelled; clear "yes that is
  right" cancels. Callback scenes: done-completely / half
  sure / open-to-moving / I-am-late and stick-in-drawer /
  off-theirs / confident-today stay, ticket still Scheduled;
  clear speech confirms/completes. 390 px zero overflow;
  zero in-app console/page errors.
- Lint 0 errors (7 pre-existing warnings); build clean.
- File sizes: demo.tsx 83,084 B, matcher-lexicon.tsx
  71,377 B, matcher.tsx 59,675 B, matcher-correction.tsx
  53,540 B — all under the 92,160 B cap.
- Production https://pip-ai-reception-desk-rtumma756.vercel.app
  unchanged: HTTPS GET 200, 20,645 B, md5
  `f08c92a6c5621a08eeb24cdbcd836f8d`.

## Residual risks

Preview deploy still pending the Vercel upload rate limit —
no Preview URL this round. Independent re-QA required before
any production merge, as in prior rounds; fresh phrasings one
step beyond these frames remain the known risk class. Real
audio / iOS / phone not claimed.
