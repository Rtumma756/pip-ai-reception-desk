# Phase 8 D-9 fix — independent re-QA

Date: Dec 11, 2026. Branch `phase8-complete-flow` at `2411164`
(clean detached worktree; builder probe code not read or reused —
own matcher battery + own headless-Chromium E2E with stubbed
`SpeechRecognition`/`getUserMedia`, local production build of the
exact commit). Preview only; production untouched.

## Verdict: CONDITIONAL SHIP

D-9 is fixed as specified — all twelve phrases now clarify / pick
the stated alternative, and D-1–D-8 behaviour regressed clean in
my probes. But my unseen adversarial battery found a new MEDIUM
defect of the same class (**D-10** below): natural negated /
ambiguous phrasings outside `stripNegatedExplicit`'s patterns are
still guessed into the refused chip (pronoun-mediated
"don't book me for ten" books ten; "maybe … instead" commits;
handoff "can't keep going" declines the handoff). Same contained
matcher fix shape as D-8/D-9. **Blocks production merge; does not
block Preview / phone test** (real audio/iOS remain phone-only).
Independent re-QA of the D-10 fix should precede any production
decision.

## Counts

- **Matcher battery (own, unseen phrasings): 364 checks —
  334 passed, 30 failed** (13 of the passes are safe clarifies
  where a distinct alternative could have matched — missed
  matches, not guesses). All 30 failures are D-10.
- **E2E (headless Chromium, stubbed recognition): 28 checks —
  25 passed, 3 failed**, the 3 failures being D-10 phrases
  confirmed end-to-end (below). Tap flows, negotiation
  agree/decline, Sam cancel, routing, review queue, search,
  CSV/JSON downloads read back, `?fresh=1` + tour, share
  presence, 390 px zero overflow, zero page errors (external
  mascot GIFs unreachable from the VM — tunnel failure, not an
  app error).
- Static/identity: build clean, lint 0 errors / 7 pre-existing
  warnings, sizes under cap, Preview/production identity below.

Honesty notes: four initial probe expectations of mine were wrong
and are counted by observed correct/safe behaviour — synonym chips
("I'm a new patient" / "I need to reschedule" land on the first
synonym chip, same next beat), "won't work Thursday" correctly
requests a change, and "never/won't cancel, Thursday …" /
"can't book Thursday, help instead" safely clarify instead of
honouring the alternative.

## D-9 disposition — FIXED as specified

The twelve phrases (negotiation today-offer unless noted):
"not in the morning", "no ten", "don't do tomorrow morning",
"ten is no good", "no three", "no today at three",
"today at three doesn't work", "three is no good" — all clarify,
no chip guessed; slot "don't book Thursday morning" /
"Thursday morning doesn't work" clarify; Sam
"don't move it to Thursday afternoon" clarifies;
"no cancel, Thursday afternoon" picks Thursday afternoon.
Voice-confirmed end-to-end: "today at three doesn't work" stays
on the negotiation beat, no callback invented.

Also verified across every beat (both negotiation offers, slot
pick/confirm, Sam move/cancel + cancel-confirm, case reference,
handoff, callback booked/message, intent/name): verb/filler
mediation, trailing negation, bare "no <value>", can't/won't/
never/isn't/didn't, or/nor scope, re-asserted negated values
clarify, distinct alternatives match ("not ten, three",
"today at three doesn't work, tomorrow at ten",
"Wednesday won't work, Thursday morning"), instead/but
counter-offers, clear decline + explicit time clarifies,
positive idioms ("no problem, ten", "can't wait, tomorrow
morning", "no doubt, three") match, D-1 day/time consistency,
clear declines decline, ambiguous negations clarify.

## D-10 MEDIUM — negated/ambiguous phrasings still guessed (unseen)

Same "matcher never guesses" rule (PHASE8.md §2/§9/§10). Five
sub-classes, 30 phrases:

1. **Pronoun-mediated action + value (8)** — a pronoun between
   the negated verb and the value defeats the stripper (it strips
   only "don't book", leaving "me for ten" positive):
   "do not book me for ten" → **alt**; "don't book me for
   tomorrow morning" → **alt**; "can't book me in for ten" →
   **alt**; "never book me for ten" → **alt**;
   "don't book me Thursday morning" → **picks Thursday morning**;
   "don't book me in for Thursday morning" → **thu-am**;
   "don't move me to Thursday afternoon" → **picks that move**;
   "can't move me Thursday morning" → **thu-am**.
   Voice-confirmed end-to-end: "do not book me for ten" advanced
   the negotiation and set `callbackAt` Tomorrow · 10:00 AM,
   `callbackSource: "in-call"`; Sam's "don't move me to Thursday
   afternoon" advanced to confirm.
2. **Double negation, second value survives (2):**
   "not three, not ten either" → **alt**; "no three, no ten" →
   **alt** ("not three and not ten" correctly clarifies).
3. **"Maybe" commits instead of clarifying (9):**
   "maybe tomorrow morning instead" / "maybe but tomorrow
   morning" → **alt**; "maybe four instead" → **alt**;
   "maybe Thursday morning instead" → **thu-am**;
   "maybe cancel instead" → **cancel**; "maybe 1042" → **1042**;
   "maybe change it" → **change**; "maybe book Thursday" →
   **book**; "maybe help" → **help**. (Bare "maybe ten" /
   "maybe Thursday morning" correctly clarify — the
   instead/but contrast exemption and the case-reference /
   callback-scene rules bypass the ambiguity guard.)
4. **Handoff negated keep-going / idiom (8):**
   "don't keep going, get someone" → **decline**;
   "can't keep going" / "can't keep going, get someone" /
   "I can't keep going like this" → **decline** (voice-confirmed:
   offer dismissed); "won't keep going, get a person" →
   clarify (missed); "can't wait, get someone" → **decline**;
   "didn't say get someone" / "isn't a person better" →
   **decline** instead of clarify.
5. **Callback booked-scene trailing negation (3):**
   "different time won't help" → **change**;
   "a different time is no good" → **change**;
   "didn't say change" → **confirm** instead of clarify.

These are natural phrasings ("don't book me for ten",
"can't keep going", "maybe Thursday morning instead"), not
exotic ones. Severity MEDIUM by D-1/D-8/D-9's own standard
(opposite-intent / unconfirmed guess); blocks production merge,
not Preview/phone test. Fix shape: pronoun (me/us) mediation in
the action+value target, repeated-negation scoping, ambiguity
guard not exempted by instead/but and applied at case-reference
and callback-scene beats, handoff keep-going negation + idiom
handling, booked-scene trailing "won't help / is no good".

## Regression (D-1–D-8, Phase 1–8 smoke)

- Tap: Maya full flow → Scheduled, `callbackSource: "in-call"`,
  `callbackAgreedInCall: true`, case ref 1042 stored, routed
  Priya — Reception; Jordan decline → Resolved, no callback,
  routed Dr. Lee; Sam cancel → Cancelled, no negotiation.
- Search finds Maya, no-match honest; CSV read back (Routed to /
  Callback source columns, in-call value), JSON parses with the
  ticket; review queue + "How routing works" visible.
- `?fresh=1` clears tickets, strips the param, re-shows the tour;
  390 px zero horizontal overflow; share button present; zero
  page errors.
- Matcher-level D-8 matrix (declines, counter-offers, negation
  guard, slot/confirm/cancel/handoff/case-ref audits) preserved
  in the battery above.

## Identity / sizes / build

- Commit `2411164f5c5027f4d965dc77724064a1d9666370` on
  `origin/phase8-complete-flow`; clean worktree, `npm ci`.
- `npm run build` clean (Next.js 16.5.1, TypeScript clean);
  `npm run lint` 0 errors, 7 pre-existing warnings.
- `app/*.tsx` bytes, all under the 92,160 cap: business 38,200 ·
  callback 23,306 · demo 83,084 · layout 625 · page 15,170 ·
  panels 7,947 · review 12,999 · scenarios 14,942 · share 2,347 ·
  speech 12,768 · tour 8,231 · voice 51,124.
- Preview https://pip-ai-reception-desk-plkl631ct-rtumma756.vercel.app
  200, 22,848 B, title "PIP — AI Reception Desk"; served chunks
  carry Phase 8/D-9 markers ("Would a callback today",
  "neg-offer-today", "no complaints", "callback-agreed-in-call",
  "How routing works") matching the local exact-commit build.
- Production https://pip-ai-reception-desk-rtumma756.vercel.app
  untouched: 200, 20,645 B, md5
  `f08c92a6c5621a08eeb24cdbcd836f8d` (Phase 7), re-checked at
  report time; its chunks lack the Phase 8 markers. No alias
  moved; `dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN` not re-pinned.

## Limitations

Headless Chromium with stubbed recognition only: real audio,
recognition accuracy, iOS Safari push-to-talk, and the user's
phone test are not claimed. Preview verified by HTTP/chunk
identity plus local exact-commit behaviour (VM cannot drive the
Preview interactively).

## Merge recommendation

Do not merge to production yet. Fix D-10 (same contained matcher
shape), deploy Preview, independent re-QA with fresh unseen
phrasings, then merge decision. Preview phone test may proceed
in parallel.
