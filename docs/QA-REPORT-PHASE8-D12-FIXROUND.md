# Phase 8 D-12 fix round — builder report

Date: Dec 11, 2026. Branch `phase8-complete-flow`, based on
`8f99cf0` (independent D-11 re-QA: CONDITIONAL SHIP, D-11 25/27,
D-12 MEDIUM). Preview only; production untouched.

## Fix (`app/voice.tsx`, spec `docs/PHASE8.md` §13)

1. Residual D-11: stacked prepositions in negated target —
   "don't book me in for a check up Thursday morning" and
   "don't book me in for a callback at ten" clarify.
2. Structural hedge guard `hasHedge`: phrase lexicon (maybe,
   perhaps, in theory, seems like, I reckon, …) plus any
   unrecognised -ly adverbial (tentatively, provisionally,
   hypothetically, conceivably, presumably, apparently, …)
   clarifies at every beat; emphatic -ly words whitelisted
   (really/definitely/certainly/exactly/only/early/family…),
   so "really Thursday morning" / "definitely ten" still match.
3. Possessive/adjective noun mediation: "don't move my
   appointment to Thursday afternoon", "can't move my visit…",
   "don't book me any/early appointment…" clarify; distinct
   stated alternative still matches.
4. Trailing stacked nouns: "Thursday afternoon appointment move
   doesn't work", "four o'clock callback will not work" clarify;
   "a different time appointment won't help" confirms.

## Evidence

- Builder probe `scripts/verify-phase8-d12-fixround.mjs`:
  **244/244 passed** (residual D-11 + all 30 D-12 phrases, every
  beat, headless stubbed recognition).
- D-11 regression probe: **244/244 passed**.
- Build clean; lint 0 errors, 7 pre-existing warnings;
  `app/voice.tsx` 54,895 B under 92,160 cap.
- Real audio/iOS/phone not claimed. Independent re-QA required.
