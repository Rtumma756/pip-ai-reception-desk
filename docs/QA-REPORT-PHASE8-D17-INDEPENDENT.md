# Phase 8 D-17 fix round — independent QA

Date: Dec 11, 2026. Independent QA (did not build the fix; probes
written from the spec/defect description in `docs/PHASE8.md` §18 and
`docs/QA-REPORT-PHASE8-D16-INDEPENDENT.md`, not the builder's probe or
evidence). Builder commits `1de9f5a`+`725088c` on
`phase8-complete-flow`. Preview only; production untouched. User
approval on record Dec 11 ~1:08 p.m. EST ("Go ahead — fix it, and
all later rounds too"), covering processing PIP checkouts for
fix/test/deploy Preview/push/QA rounds.

## Verdict: CONDITIONAL SHIP

D-17 itself is fixed: every D-17 original from the independent D-16
re-QA clarifies ("by all means, wait, do not book it", "book it,
actually hold off", "yes, actually scrap that booking",
cancel-confirm "yes, actually keep the appointment", ref "ends in
three, actually do not put 1043", handoff "yes please, wait, do not
put me through"), third-party possessive + benign noun,
check-<noun>-first and could-modal leak classes are closed in fresh
forms (102/103 fresh leaks clarify, vs ~9% leaking last round), and
negation-final forms with the newest affirmations (undoubtedly /
carry on / fire away / accept / enrol) all clarify. But a fresh
battery aimed at the builder's stated residual risks — novel
withdrawal idioms made of benign words, keep/stay/later variants,
question-form finals — found a new same-family class, **D-18**,
again **HIGH**: doubt/question-form finals and a handful of benign
withdrawal idioms commit the rejected value ("yes please book it,
are we sure" books, voice-confirmed end-to-end). Over-clarification
of fresh clear speech is ~19%. A D-18 fix round + independent re-QA
is required before any production merge, as in prior rounds.
Simulated demo, no real calls.

## Identity / build

- Preview https://pip-ai-reception-desk-41nxxbf89-rtumma756.vercel.app
  (dpl_C3X8pb1BTRodcfrSfyHpgSnyEGpw) 200, 22,848 B, title
  "PIP — AI Reception Desk"; served chunks carry D-17 markers
  ("enrol", "earliest", "carry on", "fire away", "undoubtedly",
  "o clock", "hold off", "make it so", "seal it", plus D-16
  "by all means" / "diarise").
- Production https://pip-ai-reception-desk-rtumma756.vercel.app
  unchanged: 200, 20,645 B, md5 `f08c92a6c5621a08eeb24cdbcd836f8d`.
- Clean build of `725088c` in a fresh worktree (`npm ci` +
  `npm run build`): passes; `npm run lint` 0 errors, 7 pre-existing
  warnings.
- `app/*.tsx` all under the 92,160 B cap (matcher.tsx 90,667;
  matcher-lexicon.tsx 7,488; demo.tsx 83,084).

## Method

Own probes (418 round-1 cases + ~55 round-2 characterisation
variants): transpiled `app/matcher.tsx` from the QA worktree and
called `matchSpeechToChoice` with choice sets for every beat (Maya
intent/name/case-reference/slot/confirm, Jordan intent/name/slot,
Sam branch/cancel-confirm/move-confirm, callback negotiation today
and tomorrow offers, handoff, callback-confirm/book scenes).
Round 1: fresh negation-final/withdrawal battery (novel benign-word
withdrawal idioms with no negation/marker, keep/stay/later variants
at every beat, hedge frames built from the new benign words,
question-form finals, double corrections), fresh leaks
(third-party possessive, dependency, could/would-modal, name
mediation, approximators, provisional), fresh clear speech,
self-corrections/distinct alternatives, D-9–D-17 regression sample.
Round 2 characterised the round-1 failure families. Plus headless
Chromium E2E with stubbed `SpeechRecognition` against the local
exact-commit build (Preview identity verified separately above; no
mic/speakers — recognition stubbed, never claimed heard).

## Results

| Category | Pass |
|---|---|
| A. Negation-final/withdrawal battery, fresh, all beats (zero rejected commits required) | 126/138 — **12 rejected-value commits** |
| B. Fresh leaks, possessive/dependency/modal/name-mediation/approximator/provisional (expect clarify) | 102/103 (1 leak, ~1%) |
| C. Fresh clear speech, novel affirmations/verbs/clock forms (expect commit) | 101/125 (81%) |
| D. Self-corrections + distinct alternatives + D-9–D-17 regression sample | 48/52 |

Builder's 528/528, 132/132 clear, zero-in-144 claims are consistent
with the D-17 originals, the leak classes and corrections; they do
not cover the fresh forms below. No wrong-value commits anywhere in
B or C (every miss clarifies — the safe direction). The 4 D misses
are also safe-direction: a withdrawal idiom inside a correction
("Thursday morning, park that, Thursday afternoon", "park it,
actually yes book it") clarifies instead of resolving to the final
value.

## D-18 (new)

1. **HIGH — doubt/question-form finals and benign withdrawal idioms
   commit the rejected value.** Round 1, 12/138:
   - question-form finals (7): "yes please book it, are we sure" /
     "is that right" / "do we want that" / "shall we" / "are you
     sure about that" all book; "earliest please, are we sure" →
     sooner slot; Sam "move it to Thursday morning, are we sure" →
     moves. ("should we", "is that wise", "you reckon", "is that a
     good idea" clarify.) Round 2 confirms the family is
     vocabulary-shaped, not structural: "yes book it, are you sure /
     you sure / sure about that / are we good / we good / is that
     ok / is that alright / does that work / really / honestly" all
     book, lone "shall we book it" books, and the same finals commit
     at slot, negotiation, handoff and cancel-confirm beats. The
     doubt forms (are we/you sure, shall we, do we want that) are
     the core; "is that ok/right", "does that work" are the same
     question-final family but borderline (caller asking PIP).
   - benign withdrawal idioms (5): "yes please book it, actually
     table it" (table = postpone in Canada/US usage), "actually as
     you were", "actually come back to it" all book; cancel-confirm
     "yes, keep things as they are" cancels; "carry on please, take
     it back" books. Round 2: "yes, table it", "table that",
     "lets table it", "yes, as you were", "lets come back to it",
     "keep things as they are" after an affirmation, and
     marker-less "take it/that back" after any affirmation commit
     at confirm, cancel-confirm, move-confirm, Sam branch and slot
     beats; the lone idioms clarify, and "come back later" /
     "I take it back" clarify — so the residue explains these words
     as benign and the final-segment guard never sees a withdrawal.
   Voice-confirmed end-to-end: at Maya's confirm beat, "yes please
   book it, are we sure" advanced to callback negotiation with the
   Thursday 10:30 slot stored — the doubted booking.
2. **LOW — would-modal + phrasal benign verb leak** (B 1/103):
   "would carry on with Thursday afternoon" commits; round 2,
   "would carry on Thursday morning" and "would fire away Thursday
   morning" commit, while could-carry-on and would-enrol/accept
   clarify.
3. **LOW-MEDIUM — over-clarification of clear direct speech**
   (safe direction, UX cost): C clarifies 24/125 (19%). Confirm
   affirmations: "spot on", "bang on", "brill", "fab", "lets roll",
   "crack on", "full steam ahead", "green light", "thumbs up",
   "champion", "wizard", "mint" (all with "book it" where shown).
   Slot verbs: "tee up", "chalk me in", "pop me in", "squeeze me
   in"; sooner forms "soonest", "first available", "whatever is
   earliest". Intent: "I never turned up today", "book me again",
   "another appointment please", "I am new here".

## E2E (stubbed recognition, headless, local exact-commit build)

- Maya: intent/name/case-reference by voice; hedged "I think
  Thursday morning" clarifies, stays on the slot beat, nothing
  stored. Clear "Thursday morning please" reaches confirm. D-17
  original "by all means, wait, do not book it" and withdrawal-final
  "yes please book it, actually park it" both clarify and stay on
  the confirm beat (nothing stored or advanced). D-18
  voice-confirmed: "yes please book it, are we sure" advances to
  negotiation with Thursday 10:30 stored. Hedged "maybe three" and
  off-offer "today at three" (tomorrow offer in force) store no
  callback.
- Clean clear Maya (fresh profile): missed → name → ref ends in
  three → Thursday afternoon → "carry on please" confirms →
  callback declined → ticket PIP-1001, Thursday 2:00 p.m.
- Multi-call one-profile: Maya then Jordan in the same browser
  profile → 2 distinct tickets (PIP-1001 Maya Thursday 2:00 p.m.;
  PIP-1002 Jordan Thursday 10:30 a.m., callback declined), no
  cross-contamination.
- 390 px: zero horizontal overflow at start, after Maya, and after
  Jordan. Zero page errors; zero app console errors (external-image
  `ERR_TUNNEL_CONNECTION_FAILED` resource errors in the local
  headless environment only — proxy-blocked remote images, not app
  JS).

## Residual risks

- The final-segment principle holds wherever the final segment's
  vocabulary is recognised — D-17's own examples, the leak classes
  (1% residual) and corrections are all closed — but two final
  segment shapes still slip past by vocabulary: doubt expressed as
  a short question whose words are all benign ("are we sure",
  "shall we"), and withdrawal idioms whose words the benign lexicon
  explains away ("table it", "as you were", "come back to it",
  "keep things as they are", marker-less "take it back"). Fix
  should extend by class (trailing interrogative/doubt segment
  judged alone whatever its words; withdrawal-idiom class incl.
  table/as-you-were/come-back/keep-things/take-back; would +
  phrasal-verb tentative), not list these phrases, and pair any new
  benign affirmations (spot on / crack on / soonest …) with the
  same guards.
- matcher.tsx has ~1.5 KB of headroom under the 92,160 B cap; a
  further split may be needed next round.
- Real audio / iOS / phone not claimed; headless stubbed
  recognition only. Production merge still gated on D-18 fix +
  independent re-QA.
