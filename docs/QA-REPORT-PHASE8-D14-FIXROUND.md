# Phase 8 D-14 fix round — builder report

Date: Dec 11, 2026. Builder round for D-14 from the independent
D-13 re-QA (`docs/QA-REPORT-PHASE8-D13-INDEPENDENT.md`, CONDITIONAL
SHIP 175/242). Preview only; production untouched. User approval on
record Dec 11 ~1:08 p.m. EST ("Go ahead — fix it, and all later
rounds too"). Independent re-QA required before any production
merge, as in prior rounds.

## Fix

`app/voice.tsx` (62,781 → 76,746 B; cap 92,160 B):

1. **Residue backstop (structural, the main change).** Rounds
   D-9–D-14 showed class guards alone keep leaking (~40% of fresh
   inventions commit). A commit is now allowed only when the
   utterance is fully explained by the choices on offer plus known
   benign frames (function words, greetings, fillers, polite
   requests, emphatic affirmations, direct request verbs,
   appointment/domain nouns, day/time/number words, negation and
   rejection-predicate vocabulary, source phrases, negated spans,
   known commitment idioms). Any unexplained clause material
   ("gut", "quote", "paper", "fence", "shooting", "weather
   holding", "run it by…") clarifies at every beat instead of
   guessing. Principle documented in `docs/PHASE8.md` §15 so future
   rounds extend the principle, not phrase lists.
2. **Provisional/epistemic/dependency classes:** provisional-time
   frames (for now / at this stage / as things stand / to be
   confirmed / plan A / in mind), epistemic frames (gut/instinct/
   figure/let's say/call it/off the record/top of my head/on
   paper), odds constructions (ten to one / fifty fifty / coin
   toss / percent unless hundred), dependency/approval frames
   (run it by / clear it with / all else equal / weather holding /
   willing / not my call / will confirm / let you know),
   aiming/wishing/approximators (shooting for / cross my fingers /
   standalone ish).
3. **Possessive third-party mediation:** person-noun class extended
   (spouse/assistant/manager/secretary/… and possessive plurals
   "my brother's", "my mother's"), as object or subject of the
   need/preference, at slot/negotiation/confirm/cancel/handoff/
   callback beats; from-phrase mediation in the negated target
   ("don't move the appointment from Friday to Thursday morning"
   clarifies; the positive move still commits).
4. **Trailing rejection predicates:** ruled out / crossed off /
   write-off / vetoed / rejected / off-limits / out-of-the-question
   / unworkable / impractical / … (copula optional for the
   strongest), negating the value/action before them at every
   beat; a distinct stated alternative after a ruled-out value is
   picked consistently ("Thursday morning is ruled out, Thursday
   afternoon works" → Thursday afternoon; "three is ruled out,
   ten works" → ten).

## Verification (builder)

Probe `scripts/verify-phase8-d14-fixround.mjs`, headless Chromium,
stubbed `SpeechRecognition` (no mic; real audio never claimed),
against the local production build:

- **441/441 passed.** Every D-14 example from the independent QA
  (provisional/epistemic/dependency slot frames, negotiation
  "for now three", confirm "for now yes book it", case-reference
  "my gut says 1043", possessive third-party, trailing predicates)
  clarifies; 79 fresh invented slot frames plus fresh
  third-party/trailing/other-beat forms (≥80 fresh total) clarify.
- **Preserved positives 175/175 committed — over-clarification
  0/175** (emphatic -ly incl. literally/honestly/frankly/
  precisely, polite conditionals, commitment idioms incl. "come
  what may", distinct alternatives, double-negation clarifications,
  clear declines, plain choices at every beat).
- Regression: D-13 probe 233/233, D-12 probe 244/244 on the same
  build (one D-12 E2E case, callback "that doesn't work", caught a
  missing benign verb "work" in the residue lexicon — fixed and
  re-run green; page-load waits switched to domcontentloaded in
  throwaway copies only, external GIFs hang networkidle).
- E2E stubbed recognition: hedged slot/negotiation/Sam/callback
  speech clarifies, advances no beat, stores no callback/booking;
  clear speech completes (slot → confirm, negotiation stores the
  in-call callback, callback help commits, ruled-out different
  time confirms).
- 390 px zero horizontal overflow; zero in-app console/page
  errors (external-image resource errors excluded, as prior
  rounds).
- `npm run build` clean; `npm run lint` 0 errors, 7 pre-existing
  warnings. All `app/*.tsx` under 92,160 B (largest demo.tsx
  83,084; voice.tsx 76,746).

## Preview / production

- Preview: https://pip-ai-reception-desk-co84ap5xp-rtumma756.vercel.app (200, 22,848 B, title "PIP — AI Reception Desk"; served chunks carry D-14 markers "for the time being", "ruled out", "cross my fingers", "coin toss", "gut says") (deployment dpl_6rWdB7tF6GZmLBH6zpR6ifrU16Ni, target null, alias []), verified 200 with
  D-14 markers in served chunks.
- Production https://pip-ai-reception-desk-rtumma756.vercel.app
  unchanged: 200, 20,645 B, md5 `f08c92a6c5621a08eeb24cdbcd836f8d`
  (checked before and after the Preview deploy; no alias moved,
  production deployment never re-pinned).

## Residual risks

- The residue backstop trades a small over-clarification risk on
  genuinely clear speech containing novel vocabulary (safe
  direction: clarify/tap) against the D-9–D-14 guessing leaks;
  builder positives show 0/175, independent QA should probe fresh
  clear phrasings as hard as fresh hedges.
- Benign-frame lexicon is the new surface: a future hedge built
  entirely from benign words (e.g. "for now" class) still needs
  the class guards — both layers must be maintained together.
- Real audio / iOS / phone not claimed; headless stubbed
  recognition only. Production merge still gated on independent
  D-14 re-QA and the user's phone test.
