# Phase 8 D-13 fix round — builder report

Date: Dec 11, 2026. Branch `phase8-complete-flow`, based on
`49b4d8e` (independent D-12 re-QA: CONDITIONAL SHIP, D-12 fixed
30/30 + residual D-11 2/2, new D-13 MEDIUM). Preview only;
production untouched. User approval on record Dec 11 ~1:08 p.m.
EST ("Go ahead — fix it, and all later rounds too").

## Fix (`app/voice.tsx`, spec `docs/PHASE8.md` §14)

Structural, not phrase lists for the QA examples:

1. **Hedge/conditional guard by grammatical class** (`hasHedge`),
   anywhere in the utterance, leading or trailing, at every beat
   (intent, name, case-reference, slot, confirm, negotiation —
   including hedged agrees/declines — handoff, callback booked/
   message): conditional/dependency clauses (if/unless/provided/
   assuming/supposing/depending/subject to/contingent/pending/
   barring/permitting/in case/as long as/when-or-once-I-…/should-
   my-shift-…/hinges on/awaiting/check with/ask my boss), epistemic-
   verb frames (I suspect/assume/imagine/believe/feel/fear/hope/
   expect/wonder/bet, I'd say), evidential frames (as far as I know,
   for all I know, from what I hear/gather, to my knowledge, it
   seems/appears, looks/sounds like), uncertainty nouns in
   construction (at a guess, chances/odds are, in all likelihood,
   my hunch/feeling is, tentative/provisional/unsure/undecided),
   partial-commitment frames (in a way, on balance, to some extent,
   for the most part, leaning/aiming/hoping, pencil me in, or so,
   give or take, -ish/around approximators), fortune/wish frames
   (with luck, fingers crossed, god willing, all being well, touch
   wood), plus the D-12 unrecognised -ly rule. Polite-request
   conditionals ("Thursday morning if possible", "as soon as
   possible", "how about Thursday", "could we do … instead") and
   positive idioms ("no doubt", "can't wait", "no problem") still
   commit; emphatic -ly whitelist extended with the QA's optional
   LOW (surely/gladly/happily/positively/naturally/readily).
2. **Noun mediation**: the negated target's object is a full noun
   phrase — determiner/possessive + adjective + appointment-class
   OR person-class noun, optional relative clause ("the appointment
   I have / that I made", "the visit we booked"), participial
   ("scheduled/booked for …"), or with/for phrase ("my visit with
   the doctor", "an appointment for my son") — so negation scopes
   over the whole object to the value. A booking/move/callback for
   a third party ("book my daughter in for Thursday", "call my wife
   at ten", "book her in Thursday") clarifies at slot, negotiation,
   and callback beats.
3. **Trailing predicative negation**: copula + rejection predicate
   (is out/off/impossible/not possible/unavailable/not an option/
   off the table/a no go/not happening) negates the value/action
   before it at every beat, including callback-scene keyword
   negation ("a different time is out" confirms in the binary booked
   scene; "Thursday is out" changes; message-scene "book Thursday
   is out" / "help is impossible" clarify). Predicative negation
   registers as a negation and token-overlap never runs after any
   stripped negation, so the ruled-out chip cannot be guessed from
   the raw words.

Preserved: emphatic-ly matches, idioms, double-negation
clarifications, clear declines, distinct stated alternatives
("ten is out, three" agrees; "Thursday morning is out, Thursday
afternoon" picks the afternoon; "don't move the appointment I have
to Thursday afternoon, Thursday morning" picks the morning), and
all D-1–D-12 behaviour (regression below).

## Evidence

- Builder probe `scripts/verify-phase8-d13-fixround.mjs`:
  **233/233 passed** — all 40 D-13 QA phrases, 77 unseen invented
  hedge/conditional constructions at the slot beat alone plus unseen
  forms at intent/name/case-reference/confirm/negotiation/Jordan/
  Sam/handoff/callback beats, noun-mediation/third-party/trailing
  unseen forms, preserved positives/idioms/alternatives/declines,
  and E2E (stubbed recognition): "at a guess ten", "ten is out",
  "weather permitting ten" stay on the Maya negotiation beat with
  clarify and no callback/status change; "don't move the
  appointment I have to Thursday afternoon" stays on the Sam branch
  with no booking/callback stored; third-party booking stays on the
  Jordan slot beat; callback-scene hedges stay, "a different time
  is out" confirms, "Thursday is out" changes. 390 px zero
  overflow, zero console/page errors.
- Regression probes, all green on the same build: D-8 **154/154**,
  D-9 **244/244**, D-10 **244/244**, D-11 **244/244**, D-12
  **244/244**.
- `npm run build` clean; `npm run lint` 0 errors, 7 pre-existing
  warnings.
- `app/*.tsx` bytes, all under the 92,160 cap: business 38,200 ·
  callback 23,306 · demo 83,084 · layout 625 · page 15,170 ·
  panels 7,947 · review 12,999 · scenarios 14,942 · share 2,347 ·
  speech 12,768 · tour 8,231 · voice 62,781 (was 54,895).
- Preview https://pip-ai-reception-desk-pq0relfpj-rtumma756.vercel.app
  (deployment `dpl_7jwax4Qy9tvqnsto5kfT8pSn3sxo`, target null, no
  alias) 200, 22,848 B, title "PIP — AI Reception Desk"; served
  chunks carry D-13 markers ("fingers crossed", "permitting",
  "Would a callback").
- Production https://pip-ai-reception-desk-rtumma756.vercel.app
  untouched: 200, 20,645 B, md5
  `f08c92a6c5621a08eeb24cdbcd836f8d`, re-checked after the Preview
  deploy. No alias moved; `dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN` not
  re-pinned.

## Residual risks

- The guard is class-based, so novel hedge shapes outside the
  classes (e.g. a bare absolute clause with no conditional/
  epistemic marker, or sarcasm/irony) can still commit; independent
  re-QA with fresh unseen phrasings is required before any
  production merge, as in prior rounds.
- Over-clarification is possible by design (e.g. "I hope Thursday
  works", "when I get there Thursday" clarify); the caller can tap
  or repeat — safe direction, never a guess.
- Real audio/iOS/phone not claimed; headless stubbed recognition
  only.
