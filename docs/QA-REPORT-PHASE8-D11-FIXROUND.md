# Phase 8 D-11 fix round — builder report

Date: Dec 11, 2026. Branch `phase8-complete-flow` (worktree
`phase8-d9-fix`), based on `97f506f` (independent D-10 re-QA:
CONDITIONAL SHIP, D-10 fixed, D-11 MEDIUM). Preview only;
production untouched.

## Fix (`app/voice.tsx`, spec `docs/PHASE8.md` §12)

1. Hedge synonyms clarify at every beat: perhaps, possibly,
   probably, likely, might, may, sort of, kind of, I guess,
   I suppose, I think, hopefully (joining maybe / not sure /
   don't know / not really).
2. Object-noun mediation: "don't book me an appointment Thursday
   morning", "don't book me in for a check up Thursday morning",
   "don't book me a callback for ten" clarify; distinct stated
   alternatives still match.
3. Trailing noun mediation: "Thursday morning move won't work"
   clarifies.
4. Callback-scene contradictory double negation clarifies
   ("don't change it, don't confirm it", both orders;
   "don't book Thursday, don't help"); a distinct stated
   alternative after a negated chip still resolves
   ("don't change it, confirm it" confirms;
   "don't book Thursday, help" picks help).

## Evidence

- Builder probe `scripts/verify-phase8-d11-fixround.mjs` (headless
  Chromium, stubbed recognition, fixed Toronto clock):
  **244/244 passed** — all 27 D-11 phrases, D-10/D-9 spot checks,
  every voice beat.
- D-10 regression probe: **244/244 passed**.
- `npm run build` clean; `npm run lint` 0 errors, 7 pre-existing
  warnings. `app/voice.tsx` 54,250 B — all `app/*.tsx` under the
  92,160-byte cap.
- Headless stubbed recognition only; real audio/iOS/phone not
  claimed. Independent re-QA required before merge.
