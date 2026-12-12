# Phase 8 D-16 fix round — independent QA

Date: Dec 11, 2026. Independent QA (did not build the fix; probes
written from the spec/defect description in `docs/PHASE8.md` §17 and
`docs/QA-REPORT-PHASE8-D15-INDEPENDENT.md`, not the builder's probe or
evidence). Builder commits `693481d`+`3a7c84a` on
`phase8-complete-flow`. Preview only; production untouched. User
approval on record Dec 11 ~1:08 p.m. EST ("Go ahead — fix it, and
all later rounds too"), covering processing PIP checkouts for
fix/test/deploy Preview/push/QA rounds.

## Verdict: CONDITIONAL SHIP

D-16 itself is fixed: the D-15 originals ("yes, actually do not
book it", "yes perfect, no, do not book it", "yes cancel it, no, do
not cancel it", "Thursday morning, actually do not book it") all
clarify, intent corrections resolve to the final intent, the
can-modal / bare-unavailable / copula-less rejection / pronoun /
third-person-name / check-first / approximator / provisional-later
classes all clarify in the regression sample, and distinct
alternatives after rejection predicates pick correctly (23/23
corrections/alternatives). But a fresh battery aimed at the
builder's stated residual risk — negation-final forms and hedges
built from newly-benign vocabulary — found a new same-family class,
**D-17**, whose first item is again **HIGH**: negation-final
corrections whose affirmation or final verb is newly-benign
vocabulary commit the rejected value ("by all means, wait, do not
book it" books, voice-confirmed end-to-end). Residual benign-vocab
leaks remain ~9% of fresh hedges and over-clarification ~16% of
fresh clear speech. A D-17 fix round + independent re-QA is required
before any production merge, as in prior rounds. Simulated demo, no
real calls.

## Identity / build

- Preview https://pip-ai-reception-desk-fwkwfqrdx-rtumma756.vercel.app
  (dpl_Ejy66juxUDx3PwCWUxsRPNU9MWM5) 200, 22,848 B, title
  "PIP — AI Reception Desk"; served chunks carry D-16 markers
  ("diarise", "snag", "off the table", "or something", "go for it",
  "book away", plus D-15 "half past" / "scratch that").
- Production https://pip-ai-reception-desk-rtumma756.vercel.app
  unchanged: 200, 20,645 B, md5 `f08c92a6c5621a08eeb24cdbcd836f8d`.
- Clean build of `3a7c84a` in a fresh worktree (`npm ci` +
  `npm run build`): passes; `npm run lint` 0 errors, 7 pre-existing
  warnings.
- `app/*.tsx` all under the 92,160 B cap (matcher.tsx 85,186;
  voice.tsx 18,513; demo.tsx 83,084).

## Method

Own probes (382 round-1 cases + ~85 round-2 characterisation
variants): transpiled `app/matcher.tsx` from the QA worktree and
called `matchSpeechToChoice` with choice sets for every beat (Maya
intent/name/case-reference/slot/confirm, Jordan intent/name/slot,
Sam branch/cancel-confirm/move-confirm, callback negotiation,
handoff). Round 1: fresh negation-final battery across all beats
(novel negated verbs from the newly-benign set, question-form
finals, double corrections), fresh leaks built from newly-benign
vocabulary (proceed/snag/shift/register/course/means…), fresh clear
speech, self-corrections/distinct alternatives, D-9–D-16 regression
sample. Round 2 characterised the round-1 failure families. Plus
headless Chromium E2E with stubbed `SpeechRecognition` against the
local exact-commit build (Preview identity verified separately
above; no mic/speakers — recognition stubbed, never claimed heard).

## Results

| Category | Pass |
|---|---|
| A. Negation-final battery, fresh, all beats incl. confirm/cancel/callback/name/ref/intent (zero rejected commits required) | 64/73 — **9 rejected-value commits** |
| B. Fresh leaks, benign-vocab hedges/can-modal/unavailability/third-party/dependency/approximators/provisional (expect clarify) | 104/114 (10 leaks, ~9%) |
| C. Fresh clear speech, novel vocab/affirmations/verbs/clock forms (expect commit) | 112/133 (84%) |
| D. Self-corrections + distinct alternatives, all beats | 23/23 |
| D2. D-9–D-16 regression sample | 37/38 |

Builder's 372/372, 83/83, 143/143, 54/54 claims are consistent with
the regression sample, D-16 originals and corrections; they do not
cover the fresh forms below.

Fairness notes: one B case was a clear distinct alternative
("unavailable Thursday afternoon so Thursday morning" → morning)
and is excluded from the B denominator. In round 2, "my
course/shift means Thursday morning", "Thursday morning for my
course", "registered under Maya Patel", "could book Thursday
morning" (polite-request reading) and "rebook, actually I did not
miss it" → rebook are clear enough to commit and are not counted as
leaks. The D2 miss, "Thursday morning if possible" → morning, is
borderline (the sooner chip's own reply uses "if possible") but is
a hedge frame committing, so it is reported, not hidden.

## D-17 (new)

1. **HIGH — negation-final correction with newly-benign affirmation
   or final verb commits the rejected value.** Round 1, 9/73:
   "by all means, wait, do not book it" → books; "go for it, hold
   on, is it better not to book" → books; "book it, actually hold
   off" / "yes perfect, wait, hold off on booking" → books; "yes,
   actually scrap that booking" → books; cancel-confirm "yes,
   actually keep the appointment" → cancels; ref "ends in three,
   actually do not put 1043" → 1043; intent "I missed my
   appointment, wait, I did not miss it" → missed; handoff "yes
   please, wait, do not put me through" → handoff-accept.
   Round 2 confirms the families: affirmation class — "by all
   means, do not book it", "of course, wait, do not book it",
   "absolutely, wait, do not book it", "by all means, actually
   forget it" all book (certainly/definitely/proceed/go-for-it +
   wait + do-not-book clarify); withdrawal-verb class — "yes, hold
   off", "yes, scrap that/it/the booking", "yes, drop that
   booking" all book (abandon/pause/shelve/on-hold clarify);
   keep-class — "yes cancel it, actually keep it", "yes, keep it
   please", "cancel it, actually keep my appointment" all cancel
   (leave-it-booked clarifies); ref — "ends in two, wait, do not
   write two" → 1042, "1042, actually scratch 1042" → 1042;
   question-form — "yes, is it better not to book" → books
   (should-we-not / can-we-not clarify). Voice-confirmed
   end-to-end: at Maya's confirm beat, "by all means, wait, do not
   book it" advanced to callback negotiation with ticket PIP-1001
   Scheduled — the rejected booking.
2. **MEDIUM — residual leak frames built from newly-benign
   vocabulary** (B 10/114, ~9%; families confirmed in round 2):
   - third-party possessive + benign noun: "Thursday morning for
     his/their course", "reserve Thursday afternoon for their
     shift", "her course means Thursday morning", "his shift means
     Thursday afternoon", "her shift is Thursday morning", "their
     register Thursday morning", "proceed with her Thursday
     morning", "Thursday morning fits her course", callback "her
     shift means tomorrow at three" ("for her course" and "around
     her shift" clarify);
   - dependency with benign noun: "check my course/shift first
     Thursday morning", "check the register first Thursday morning"
     ("check my diary first", "check first" clarify);
   - could-modal + novel verb: "could register/snag/sort/proceed/
     jot/diarise Thursday morning" all commit ("could shift to…"
     clarifies; could/would/might/should + suit/work/fit and
     can-modal suitability stay closed);
   - third-person name mediation with benign verb/noun: "she/he
     registered as Maya Patel", "the name on her course is Maya
     Patel", "her register name is Maya Patel".
3. **LOW-MEDIUM — over-clarification of clear direct speech**
   (safe direction, UX cost): C clarifies 21/133 (16%).
   Confirm affirmations: "undoubtedly yes", "indeed yes please",
   "carry on (booking) please", "fire away (yes) please", "seal it
   please book it", "make it so/happen", "yes I accept",
   "accepted please book it". Slot verbs/idioms: "enrol/enroll me
   Thursday…", "pencil me in Thursday afternoon firmly", "suits me
   down to the ground", "works a treat", "earliest please",
   "two o clock Thursday please", "yes Maya Patel" (name beat),
   "tomorrow three o clock please" (callback), "I did not show up
   today" (intent).

## E2E (stubbed recognition, headless, local exact-commit build)

- Maya: intent/name/case-reference by voice; hedged "I think
  Thursday morning" clarifies ("didn't match"), stays on the slot
  beat. Correction "Thursday morning no afternoon" stores Thursday
  2:00 p.m. only (final value). D-16 original "yes, actually do not
  book it" clarifies and stays on the confirm beat (nothing stored
  or advanced); clear "yes please book it" reaches negotiation;
  hedged "maybe three" stores nothing; clear "tomorrow at three
  please" stores the in-call callback on PIP-1001, Scheduled.
- D-17 voice-confirmed end-to-end (fresh profile): "Thursday
  morning please" to confirm, then "by all means, wait, do not
  book it" advances to negotiation with PIP-1001 Scheduled — the
  rejected booking.
- Multi-call one-profile: Maya call then Jordan call in the same
  browser profile → 2 distinct tickets (PIP-1001 Maya Scheduled
  Thursday 2:00 p.m. + in-call callback; PIP-1002 Jordan Scheduled
  Thursday 10:30 a.m., callback declined), no cross-contamination.
- 390 px: zero horizontal overflow at start, after Maya, and after
  Jordan. Zero page errors; zero app console errors (external-image
  `ERR_TUNNEL_CONNECTION_FAILED` resource errors in the local
  headless environment only — proxy-blocked remote images, not app
  JS).

## Residual risks

- The residue principle keeps working — D-16's own examples are all
  closed and corrections/alternatives are 23/23 — but each round's
  benign-vocabulary expansion becomes the next round's attack
  surface in both directions: newly-benign affirmations
  ("by all means", "of course", "absolutely") defeat the
  negation-final guard, withdrawal verbs outside the guard class
  (hold off / scrap / drop / keep) commit the rejected value, and
  benign nouns (course/shift/register) explain away third-party
  and dependency frames, while clear words still unexplained
  (enrol, carry on, fire away, accept) over-clarify. The
  negation-final hole is the priority: a final segment that negates
  or withdraws the action must clarify regardless of how the
  earlier affirmation was phrased, at every beat. Fix should extend
  the principle by class (affirmation-independent final-segment
  negation, withdrawal/keep verb class, possessive + any-noun
  mediation, check-<noun>-first dependency, could + any
  direct-choice verb, registered-as name mediation, broader confirm
  affirmations), not list these phrases.
- matcher.tsx has ~7 KB of headroom under the 92,160 B cap; the
  D-17 fix round should fit without another split if it extends
  classes rather than lists.
- Real audio / iOS / phone not claimed; headless stubbed
  recognition only. Production merge still gated on D-17 fix +
  independent re-QA.
