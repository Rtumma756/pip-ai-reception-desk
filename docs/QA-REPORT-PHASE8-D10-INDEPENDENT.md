# Phase 8 D-10 fix — independent re-QA

Date: Dec 11, 2026. Branch `phase8-complete-flow` at `b5bca24`
(clean detached worktree via `git worktree add --detach` from the
existing repo; builder probe code not read or reused — own matcher
battery + own headless-Chromium E2E with stubbed
`SpeechRecognition`/`getUserMedia`, local production build of the
exact commit). Preview only; production untouched. User approval
on record Dec 11 ~11:29 a.m. EST ("Go ahead — fix it").

## Verdict: CONDITIONAL SHIP

D-10 is fixed as specified — all 30 phrases clarify / pick the
stated alternative / accept the handoff, voice-confirmed
end-to-end, and D-1–D-9 behaviour regressed clean in my probes.
But my unseen adversarial battery found a new MEDIUM defect of the
same class (**D-11** below): hedge synonyms of "maybe"
("perhaps/possibly/probably/might … instead") still commit, and
noun-mediated negated booking ("don't book me an appointment
Thursday morning") still books the refused slot. Same contained
matcher fix shape as D-8/D-9/D-10. **Blocks production merge;
does not block Preview / phone test** (real audio/iOS remain
phone-only). Independent re-QA of the D-11 fix should precede any
production decision.

## Counts

- **Matcher battery (own, unseen phrasings): 187 checks —
  155 passed, 32 failed.** Breakdown: D-10 original phrases
  31/31 (the 30 specified + "not three, not ten either" also run
  against the tomorrow-offer), adversarial battery 105/111,
  D-9 regression 12/12, D-11 scope probes 7/33. Of the 32
  failures, 5 are safe behaviour counted against my expectation
  (see honesty notes); 27 are D-11 guesses/commits.
- **E2E (headless Chromium, stubbed recognition): 29 checks —
  29 passed, 0 failed.** Tap flows (Maya/Jordan/Sam), negotiation
  agree/decline, Sam cancel, handoff accept, routing, review
  queue, search, CSV/JSON downloads read back, `?fresh=1` + tour,
  share presence, 390 px zero overflow, zero page errors.
- Static/identity: build clean, lint 0 errors / 7 pre-existing
  warnings, sizes under cap, Preview/production identity below.

Honesty notes: five probe expectations of mine were wrong and are
counted by observed safe behaviour — "don't get someone, don't
get a person" correctly declines the handoff; "don't want to
keep going" / "I don't want to continue" / "can't go on like
this" safely clarify instead of accepting (missed matches, not
guesses); booked-scene "don't confirm it" safely clarifies
instead of resolving to change.

## D-10 disposition — FIXED as specified

All five sub-classes, 30 phrases: pronoun-mediated
"do not book me for ten" / "don't book me for tomorrow morning" /
"can't book me in for ten" / "never book me for ten" clarify (no
alt guessed); slot "don't book me Thursday morning" / "don't
book me in for Thursday morning" clarify; Sam "don't move me to
Thursday afternoon" / "can't move me Thursday morning" clarify;
double negation "not three, not ten either" / "no three, no ten"
clarify; "maybe … instead/but" clarifies at negotiation (both
offers), slot, Sam cancel, case-reference ("maybe 1042"),
intent ("maybe change it"), and callback message scene
("maybe book Thursday", "maybe help"); handoff negated
keep-going ("don't keep going, get someone", "can't keep
going", "can't keep going, get someone", "I can't keep going
like this", "won't keep going, get a person") accepts, "can't
wait, get someone" accepts, meta/comparative ("didn't say get
someone", "isn't a person better") clarify; booked-scene
"different time won't help" / "a different time is no good"
confirm, "didn't say change" clarifies.

Voice-confirmed end-to-end (stubbed recognition, local exact-
commit build): "do not book me for ten" (tomorrow-offer variant
"do not book me for four" as the clock dictated) stayed on the
negotiation beat with no `callbackAt`/`callbackSource: "in-call"`
set, and "maybe tomorrow morning instead" likewise clarified;
Sam's "don't move me to Thursday afternoon" did not advance to
confirm; handoff "can't keep going" accepted (ticket flagged
Needs human, routed Nurse Alex), not declined.

Also verified across every beat (intent, name, case-ref, slot,
confirm, Sam move/cancel + cancel-confirm, negotiation both
offers, handoff, callback booked/message): pronoun variants
(me/us, in/for/to), maybe/not-sure variants, double/triple
negation, trailing negation, idioms ("no problem, ten",
"can't wait, tomorrow morning", "no doubt, three") match,
distinct alternatives still match ("don't book me for ten,
three works" agrees; "don't book me Thursday morning, Thursday
afternoon instead" picks afternoon; "no three, no ten, four"
picks four), clear declines still decline, meta-negation
("didn't say ten/cancel/help/1042") clarifies.

## D-11 MEDIUM — hedge synonyms commit; noun-mediated negation guessed (unseen)

Same "matcher never guesses" rule (PHASE8.md §2/§9/§10/§11).
27 phrases in four sub-classes:

1. **Hedge synonyms of "maybe" commit instead of clarifying
   (17):** "perhaps four instead" → **alt**; "possibly four
   instead" / "probably four instead" → **alt**; "perhaps
   tomorrow morning instead" → **alt**; "perhaps Thursday
   morning instead" → **thu-am**; "possibly Thursday afternoon"
   → **thu-pm**; "perhaps book Thursday" → **book**; "perhaps
   1042" → **1042**; "perhaps get someone" → **handoff-accept**;
   "perhaps a different time" → **change**; "perhaps book it" →
   **book-it chip**; "might do ten" → **alt**; "I might do
   Thursday morning" → **thu-am**; "sort of ten" → **alt**;
   "kind of Thursday morning" → **thu-am**; "I guess ten" →
   **alt**; "I suppose Thursday morning" → **thu-am**. The
   ambiguity guard lists only maybe/not sure/don't know/not
   really; every natural synonym bypasses it at every beat.
2. **Pronoun + noun mediation defeats the stripper (6):**
   "don't book me an appointment Thursday morning" →
   **thu-am**; "don't book me in for a check up Thursday morning" /
   "don't book me a check up Thursday morning" /
   "don't book a check up Thursday morning" → **thu-am**;
   "don't book me a callback for ten" / "don't book me in for a
   callback at ten" → **alt**. (Bare pronoun mediation fixed by
   D-10; inserting the object noun re-opens it.)
3. **Trailing negation with intervening noun (2):**
   "Thursday morning move won't work" → **thu-am**;
   "Thursday afternoon move doesn't work" → **thu-pm**.
4. **Booked-scene double negation guesses (2, counting both
   orders):** "don't change it, don't confirm it" → **confirm**;
   "don't confirm it, don't change it" → **confirm**.
   Contradictory; the negated-change resolution ignores the
   negated confirm.

These are natural phrasings ("perhaps Thursday morning
instead", "don't book me an appointment Thursday morning"), not
exotic ones. Severity MEDIUM by D-1/D-8/D-9/D-10's own standard
(opposite-intent / unconfirmed guess); blocks production merge,
not Preview/phone test. Fix shape: extend the ambiguity guard
to hedge synonyms (perhaps/possibly/probably/might/sort of/
kind of/I guess/I suppose) at every beat it already applies;
allow an object noun phrase (an appointment / a check up / a
callback) in the negated action+value target; trailing-negation
noun mediation; booked-scene contradictory double negation
clarifies.

## Regression (D-1–D-9, Phase 1–8 smoke)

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
  zero horizontal overflow; zero page errors in all four
  browser contexts.
- Matcher-level D-9 twelve phrases preserved (12/12) in the
  battery above.

## Identity / sizes / build

- Commit `b5bca24` on `origin/phase8-complete-flow`; clean
  detached worktree, `npm ci`.
- `npm run build` clean (Next.js 16.5.1, TypeScript clean);
  `npm run lint` 0 errors, 7 pre-existing warnings.
- `app/*.tsx` bytes, all under the 92,160 cap: business 38,200 ·
  callback 23,306 · demo 83,084 · layout 625 · page 15,170 ·
  panels 7,947 · review 12,999 · scenarios 14,942 · share 2,347 ·
  speech 12,768 · tour 8,231 · voice 52,412.
- Preview https://pip-ai-reception-desk-ks27jnjfy-rtumma756.vercel.app
  (deployment `dpl_HayextVSGaTf1QMN1yfbuEiFG1os`) 200, 22,848 B,
  title "PIP — AI Reception Desk"; served chunks carry Phase 8
  markers ("Would a callback", "neg-offer-today", "How routing
  works") matching the local exact-commit build.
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

Do not merge to production yet. Fix D-11 (same contained matcher
shape), deploy Preview, independent re-QA with fresh unseen
phrasings, then merge decision. Preview phone test may proceed
in parallel.
