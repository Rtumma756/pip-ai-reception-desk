# Phase 8 D-11 fix — independent re-QA

Date: Dec 11, 2026. Branch `phase8-complete-flow` at `9ca424e`
(clean detached worktree via `git worktree add --detach` from the
existing repo; builder probe code not read or reused — own matcher
battery transpiled from `app/voice.tsx` + own headless-Chromium E2E
with stubbed `SpeechRecognition`/`getUserMedia`, fixed Toronto
clock, local production build of the exact commit). Preview only;
production untouched. User approval on record Dec 11 ~11:29 a.m.
EST ("Go ahead — fix it").

## Verdict: CONDITIONAL SHIP

25 of the 27 D-11 phrases now clarify, and D-1–D-10 behaviour
regressed clean in my probes. **But D-11 is not fully fixed:** the
two "in for a …" phrases from the original 27 still commit,
voice-confirmed end-to-end, contradicting the builder report.
My unseen adversarial battery also found the same class again
(**D-12** below): hedge synonyms beyond the builder's list
("tentatively / provisionally / hypothetically / conceivably /
in theory / presumably …") commit at every beat, and further
natural noun mediation ("don't move my appointment to Thursday
afternoon") is guessed. **Blocks production merge; does not block
Preview / phone test** (real audio/iOS remain phone-only).
Independent re-QA of the next fix should precede any production
decision.

## Counts

- **Matcher battery (own, unseen phrasings): 151 checks —
  118 passed, 33 failed.** Breakdown: D-11 original 27 phrases
  25/27, hedge-unseen 12/32, noun-mediation variants 15/22,
  double/triple negation 12/12, trailing negation 5/8,
  idioms/clear positives 18/18, distinct alternatives 9/10,
  clear declines 6/6, D-1–D-10 regression spot checks 16/16.
  Of the 33 failures, 1 is safe behaviour counted against my
  expectation (below); 32 are guesses/commits (2 residual D-11 +
  30 D-12).
- **E2E (headless Chromium, stubbed recognition): 37 checks —
  36 passed, 1 failed** (the residual D-11 phrase advancing),
  plus a follow-up probe confirming the second residual phrase
  sets a callback. Tap flows (Maya/Jordan/Sam), negotiation
  agree/decline, Sam cancel, handoff accept, routing, review
  queue, search, CSV/JSON downloads read back, `?fresh=1` + tour,
  share presence, 390 px zero overflow, zero page errors.
- Static/identity: build clean, lint 0 errors / 7 pre-existing
  warnings, sizes under cap, Preview/production identity below.

Honesty note: one probe expectation of mine was safe behaviour —
"don't book Thursday, help" clarifies instead of picking help
(missed match, not a guess; the builder report claimed it
resolves). A few hedge probes are judgement calls ("seems like
Thursday morning", "apparently …", "I reckon ten", "presumably
Maya Patel"); the D-12 verdict does not depend on them — the
core hedges (tentatively/provisionally/hypothetically/
conceivably/in theory/presumably) are unambiguously
non-committal and commit at slot, negotiation, case-reference,
handoff, callback, Sam and confirm beats.

## D-11 disposition — 25/27 fixed; 2 still commit

Fixed: all 17 hedge-synonym phrases clarify ("perhaps four
instead", "possibly/probably four instead", "perhaps tomorrow
morning instead", "perhaps Thursday morning instead", "possibly
Thursday afternoon", "perhaps book Thursday", "perhaps 1042",
"perhaps get someone", "perhaps a different time", "perhaps
book it", "might do ten", "I might do Thursday morning",
"sort of ten", "kind of Thursday morning", "I guess ten",
"I suppose Thursday morning"); noun mediation "don't book me an
appointment Thursday morning" / "don't book me a check up
Thursday morning" / "don't book a check up Thursday morning" /
"don't book me a callback for ten" clarify; trailing
"Thursday morning move won't work" / "Thursday afternoon move
doesn't work" clarify; booked-scene double negation clarifies
both orders. Builder-list hedges at other beats also clarify
(likely/hopefully/I think/may combos, 12/12 in my battery).

**Still committing (original D-11 phrases, double preposition
before the article):**

- "don't book me **in for a check up** Thursday morning" →
  **thu-am** (matcher and E2E: advanced to the confirm beat).
- "don't book me **in for a callback** at ten" →
  **callback-alt** (matcher and E2E: agreed line shown, ticket
  stored with the tomorrow 10:00 a.m. callback set).

Voice-confirmed end-to-end (stubbed recognition, local
exact-commit build): "perhaps tomorrow morning instead" stayed
on the negotiation beat with no `callbackAt`/
`callbackSource: "in-call"` set; "don't book me an appointment
Thursday morning" did not advance from the slot beat.

## D-12 MEDIUM — hedge synonyms beyond the list; further noun mediation (unseen)

Same "matcher never guesses" rule (PHASE8.md §2/§9–§12).
30 phrases in three sub-classes:

1. **Hedge synonyms beyond the builder list commit (20):**
   "conceivably Thursday morning" → thu-am; "presumably ten" →
   alt; "tentatively Thursday afternoon" → thu-pm;
   "hypothetically four instead" → alt; "in theory tomorrow
   morning instead" → alt; "provisionally book Thursday" →
   book; "I reckon ten" → alt; "apparently Thursday morning" →
   thu-am; "seems like Thursday morning" → thu-am;
   "tentatively four instead" → alt; "presumably 1043" → 1043;
   "conceivably get someone" → handoff-accept; "tentatively a
   different time" → change; "presumably cancel it" → cancel;
   "presumably I missed my appointment" → missed; "presumably
   Maya Patel" → name; "tentatively book it" → book-it chip;
   "hypothetically help with something else" → help; "in theory
   Thursday afternoon" → thu-pm; "provisionally tomorrow
   morning" → alt. Each fix round has extended the synonym
   list; the list approach keeps leaking. A structural guard
   (e.g. clarify on any unrecognised leading adverbial before a
   value, or a much wider hedge lexicon) should be considered
   instead of another list append.
2. **Further noun mediation guessed (7):** "don't book me any
   appointment Thursday morning" / "don't book me an early
   appointment Thursday morning" → thu-am; "don't move **my
   appointment** to Thursday afternoon" → thu-pm; "can't move
   my visit to Thursday morning" → thu-am; "don't reschedule
   my appointment Thursday afternoon" → thu-pm; "do not book me
   in for the checkup Thursday morning" → thu-am; "can't book
   me in for a visit Thursday morning" → thu-am. Possessive
   object ("my appointment/visit") and adjective/determiner
   variants (any/early) re-open the stripper; the Sam forms are
   among the most natural phrasings a caller would use.
3. **Trailing negation with stacked nouns (3):** "Thursday
   afternoon appointment move doesn't work" → thu-pm; "four
   o'clock callback will not work" → alt; "a different time
   appointment won't help" → change.

Severity MEDIUM by D-1/D-8–D-11's own standard
(opposite-intent / unconfirmed guess); blocks production
merge, not Preview/phone test. Fix shape: allow stacked
prepositions ("in for a …") and possessive/adjective object
noun phrases in the negated action+value target; trailing
stacked nouns; hedge handling beyond a synonym list (above).
Distinct stated alternatives must keep matching (9/10 in my
battery; the one miss is safe).

## Regression (D-1–D-10, Phase 1–8 smoke)

- Tap: Maya full flow → in-call callback agreed
  (`callbackSource: "in-call"`, `callbackAgreedInCall: true`),
  case ref 1042 stored, routed Priya — Reception; Jordan
  negotiation decline → no in-call callback, routed Dr. Lee;
  Sam cancel → Cancelled, no negotiation/callback; handoff →
  Needs human, routed Nurse Alex.
- Search finds Maya, no-match honest; CSV read back (Callback
  source column, in-call value), JSON parses with the ticket;
  review queue + "How routing works" visible; share button
  present.
- `?fresh=1` strips the param and re-shows the tour; 390 px
  zero horizontal overflow; zero page errors in all contexts.
- Matcher-level D-1–D-10 spot checks 16/16; double/triple
  negation 12/12; idioms ("no problem, ten", "can't wait,
  Thursday morning", "no doubt, three") match; clear declines
  decline (6/6).

## Identity / sizes / build

- Commit `9ca424e` on `origin/phase8-complete-flow`; clean
  detached worktree, `npm ci`.
- `npm run build` clean (Next.js 16.5.1, TypeScript clean);
  `npm run lint` 0 errors, 7 pre-existing warnings.
- `app/*.tsx` bytes, all under the 92,160 cap: business 38,200 ·
  callback 23,306 · demo 83,084 · layout 625 · page 15,170 ·
  panels 7,947 · review 12,999 · scenarios 14,942 · share 2,347 ·
  speech 12,768 · tour 8,231 · voice 54,250.
- Preview https://pip-ai-reception-desk-f2cr1pvpa-rtumma756.vercel.app
  (deployment `dpl_8odyMNRxJTgH87cREzrM2tcf73X6`) 200, 22,848 B,
  title "PIP — AI Reception Desk"; served chunks carry Phase 8
  markers ("Would a callback", "neg-offer-today", "How routing
  works", hedge guard "perhaps|possibly") matching the local
  exact-commit build.
- Production https://pip-ai-reception-desk-rtumma756.vercel.app
  untouched: 200, 20,645 B, md5
  `f08c92a6c5621a08eeb24cdbcd836f8d` (Phase 7), re-checked at
  report time. No alias moved;
  `dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN` not re-pinned.

## Limitations

Headless Chromium with stubbed recognition only: real audio,
recognition accuracy, iOS Safari push-to-talk, and the user's
phone test are not claimed. Preview verified by HTTP/chunk
identity plus local exact-commit behaviour (VM cannot drive the
Preview interactively).

## Merge recommendation

Do not merge to production yet. Fix the two residual D-11
phrases and D-12 (prefer a structural hedge guard over another
synonym append; possessive/adjective noun mediation; stacked
prepositions/nouns), deploy Preview, independent re-QA with
fresh unseen phrasings, then merge decision. Preview phone
test may proceed in parallel.
