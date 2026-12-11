# Phase 8 D-12 fix — independent re-QA

Date: Dec 11, 2026. Branch `phase8-complete-flow` at `942d34c`
(clean detached worktree via `git worktree add --detach` from the
existing repo; builder probe code not read or reused — own matcher
battery transpiled from `app/voice.tsx` + own headless-Chromium E2E
with stubbed `SpeechRecognition`/`getUserMedia`, fixed Toronto
clock, local production build of the exact commit). Preview only;
production untouched. User approval on record Dec 11 ~11:29 a.m.
EST ("Go ahead — fix it").

## Verdict: CONDITIONAL SHIP

**D-12 is fixed, and both residual D-11 phrases now clarify** —
voice-confirmed end-to-end with no advance and no callback set.
The structural -ly hedge guard works on unseen -ly hedges at every
beat, and whitelisted emphatic -ly words still match. **But the
same class leaks again beyond -ly (D-13 below):** non-ly hedges
and conditionals ("at a guess ten", "chances are Thursday
morning", "I suspect/assume/imagine …", "if I can make it …",
"subject to my shift …") commit at every beat, two further
noun-mediation forms are guessed, and trailing "is out / is off /
is impossible" commits. **Blocks production merge; does not block
Preview / phone test** (real audio/iOS remain phone-only).
Independent re-QA of the next fix should precede any production
decision.

## Counts

- **Matcher battery (own, unseen phrasings): 211 checks —
  164 passed, 47 failed.** Breakdown: residual D-11 2/2, D-12
  original 30/30, unseen -ly hedges 18/18, non-ly
  hedges/conditionals 0/33, noun mediation 20/22, double negation
  12/12, trailing negation 9/14, idioms/emphatic-ly 22/22,
  unlisted emphatic -ly 0/6, distinct alternatives 11/12, clear
  declines/positives 18/18, D-1–D-11 regression spot checks 22/22.
  Of the 47 failures, 40 are guesses/commits (D-13) and 7 are safe
  behaviour counted against my expectation (6 unlisted emphatic
  -ly over-clarifications — "surely/gladly/happily/positively/
  naturally/readily …" clarify instead of matching; 1 safe missed
  alternative, "don't book Thursday, help with something else"
  clarifies instead of picking help).
- **E2E (headless Chromium, stubbed recognition): 24 checks —
  21 passed, 3 failed.** The 3 failures are D-13 phrases
  committing end-to-end (below). Both residual D-11 phrases
  stayed on their beat with no callback stored. Tap flows
  (Maya/Jordan/Sam), negotiation agree/decline, Sam cancel,
  handoff accept, routing, review queue, search, CSV/JSON
  downloads read back, `?fresh=1` + tour, share presence, 390 px
  zero overflow, zero page errors.
- Static/identity: build clean, lint 0 errors / 7 pre-existing
  warnings, sizes under cap, Preview/production identity below.

Honesty note: a few non-ly probes are judgement calls ("god
willing …", "fingers crossed ten", "with luck …", "all being
well …", "from what I hear …" can accompany a commitment). The
D-13 verdict does not depend on them — the core hedges
("at a guess", "chances are", "in all likelihood", "for all I
know", "as far as I know", "in a way", "on balance", "I suspect/
assume/imagine" — direct parallels of the already-guarded "I
reckon/think/guess/suppose") and the conditionals ("if I can make
it", "subject to my shift", "depending on work", "provided I get
cover", "assuming I can get away") are unambiguously
non-committal and commit at slot, negotiation, case-reference,
handoff, callback, Sam, intent, name, confirm and message beats.

## D-12 disposition — fixed (30/30) + residual D-11 (2/2)

All 20 hedge phrases clarify ("conceivably/presumably/
tentatively/hypothetically/in theory/provisionally/apparently/
seems like/I reckon …" across slot, negotiation, case-reference,
handoff, callback, Sam, intent, name, confirm, message beats);
all 7 noun-mediation phrases clarify ("don't book me any/early
appointment …", "don't move my appointment to Thursday
afternoon", "can't move my visit …", "don't reschedule my
appointment …", "do not book me in for the checkup …", "can't
book me in for a visit …"); trailing "Thursday afternoon
appointment move doesn't work" and "four o'clock callback will
not work" clarify; "a different time appointment won't help"
resolves to callback-confirm (binary booked-scene resolution,
not the change chip it guessed before). Residual D-11 "don't
book me in for a check up Thursday morning" and "don't book me
in for a callback at ten" clarify.

Voice-confirmed end-to-end (stubbed recognition, local
exact-commit build): the check-up phrase stayed on the Jordan
slot beat; the callback phrase stayed on the Maya negotiation
beat with no `callbackSource: "in-call"` /
`callbackAgreedInCall` stored.

Unseen -ly hedges also clarify at every beat (18/18:
ostensibly/arguably/plausibly/potentially/supposedly/
theoretically/conjecturally/notionally/purportedly/allegedly/
speculatively/nominally …, leading and trailing), and
whitelisted emphatic -ly still matches (22/22: really/definitely/
certainly/exactly/absolutely/clearly/only/early/finally/actually
…, plus idioms "no problem, ten", "can't wait, Thursday
morning", "no doubt, three").

## D-13 MEDIUM — non-ly hedges/conditionals; further noun mediation; trailing "is out/off" (unseen)

Same "matcher never guesses" rule (PHASE8.md §2/§9–§13).
40 guess phrases in three sub-classes:

1. **Non-ly hedges and conditionals commit (33):** "in a way
   Thursday morning" → thu-am; "at a guess ten" → callback-alt;
   "with luck Thursday afternoon" → thu-pm; "chances are four
   instead" → callback-alt; "I suspect Thursday morning" →
   thu-am; "I assume ten" → callback-alt; "I imagine Thursday
   afternoon" → thu-pm; "for all I know ten" → callback-alt; "on
   balance Thursday morning" → thu-am; "all being well four
   instead" → callback-alt; "god willing Thursday morning" →
   thu-am; "fingers crossed ten" → callback-alt; "as far as I
   know Thursday morning" → thu-am; "from what I hear ten" →
   callback-alt; "in all likelihood Thursday afternoon" →
   thu-pm; "if I can make it Thursday morning" → thu-am;
   "subject to my shift ten" → callback-alt; "depending on work
   Thursday morning" → thu-am; "provided I get cover four
   instead" → callback-alt; "assuming I can get away Thursday
   afternoon" → thu-pm; "at a guess 1043" → 1043; "with luck get
   someone" → handoff-accept; "chances are a different time" →
   callback-change; "I suspect cancel it" → cancel; "I assume I
   missed my appointment" → missed; "for all I know Maya Patel"
   → name; "in a way book it" → book-it chip; "on balance help
   with something else" → callback-help; trailing "Thursday
   morning at a guess" → thu-am, "ten if I can make it" →
   callback-alt, "Thursday afternoon, chances are" → thu-pm;
   "I imagine reschedule" → change chip; "with luck a new
   patient" → first-visit chip. The -ly guard is structural, but
   the phrase lexicon is still a list, and it keeps leaking —
   this round through every non-ly hedge shape. A structural
   guard (e.g. clarify on an unrecognised leading/trailing clause
   around the value, conditional markers, and epistemic-verb
   frames) should be considered instead of another list append.
2. **Further noun mediation guessed (2 of 22):** "don't move
   **the appointment I have** to Thursday afternoon" → thu-pm
   (relative clause); "don't book **my daughter** in for
   Thursday morning" → thu-am (third-party object). The other 20
   unseen forms clarify (shift/schedule/arrange/reserve/pencil/
   lock/sign up/put down/give me a … appointment, etc.).
3. **Trailing negation "is out / is off / is impossible" (5 of
   14):** "Thursday morning booking is off" → thu-am; "Thursday
   afternoon is out" → thu-pm; "ten is out" → callback-alt; "a
   different time is out" → callback-change; "Thursday morning
   move is impossible" → thu-am. ("won't suit / doesn't suit /
   is no good / won't do" trailing forms clarify.)

Voice-confirmed end-to-end: "at a guess ten" and "ten is out" at
the Maya negotiation beat both advanced and stored the tomorrow
10:00 a.m. callback; "don't move the appointment I have to
Thursday afternoon" advanced Sam to the confirm beat.

Severity MEDIUM by D-1/D-8–D-12's own standard
(opposite-intent / unconfirmed guess); blocks production merge,
not Preview/phone test. Distinct stated alternatives must keep
matching (11/12 in my battery; the one miss is safe), as must
clear declines (18/18) and double-negation clarifications
(12/12). Optional LOW: whitelist surely/gladly/happily/
positively/naturally/readily so emphatic -ly matches instead of
over-clarifying (safe today; caller can tap or repeat).

## Regression (D-1–D-11, Phase 1–8 smoke)

- Tap: Maya full flow → in-call callback agreed
  (`callbackSource: "in-call"`, `callbackAgreedInCall: true`),
  case ref 1042 stored, routed; Jordan negotiation decline → no
  in-call callback; Sam cancel → Cancelled, no callback;
  handoff → Needs human.
- Search finds Maya, no-match honest; CSV read back (Callback
  source column, in-call value), JSON parses with the ticket;
  review queue + "How routing works" visible; share button
  present.
- `?fresh=1` strips the param and re-shows the tour; 390 px
  zero horizontal overflow; zero page errors in all contexts.
- Matcher-level D-1–D-11 spot checks 22/22; double negation
  12/12; clear declines/positives 18/18.

## Identity / sizes / build

- Commit `942d34c` on `origin/phase8-complete-flow`; clean
  detached worktree, `npm ci`.
- `npm run build` clean (Next.js 16.5.1, TypeScript clean);
  `npm run lint` 0 errors, 7 pre-existing warnings.
- `app/*.tsx` bytes, all under the 92,160 cap: business 38,200 ·
  callback 23,306 · demo 83,084 · layout 625 · page 15,170 ·
  panels 7,947 · review 12,999 · scenarios 14,942 · share 2,347 ·
  speech 12,768 · tour 8,231 · voice 54,895.
- Preview https://pip-ai-reception-desk-ifuladuoh-rtumma756.vercel.app
  (deployment `dpl_CqFCkhacLqj8JBhVe4jhJZWSiUdf`) 200, 22,848 B,
  title "PIP — AI Reception Desk"; served chunks carry Phase 8
  markers ("Would a callback", "neg-offer-today", "How routing
  works", D-12 hedge lexicon "in theory / seems like / i
  reckon") matching the local exact-commit build.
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

Do not merge to production yet. Fix D-13 (prefer a structural
non-ly hedge/conditional guard over another synonym append;
relative-clause/third-party noun mediation; trailing "is out /
is off / is impossible"), deploy Preview, independent re-QA with
fresh unseen phrasings, then merge decision. Preview phone test
may proceed in parallel.
