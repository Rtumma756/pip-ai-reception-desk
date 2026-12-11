# Phase 8 D-10 fix round — builder report

Date: Dec 11, 2026. Branch `phase8-complete-flow` (worktree
`phase8-d9-fix`), based on `26acb26` (independent D-9 re-QA:
CONDITIONAL SHIP, D-9 fixed, D-10 MEDIUM). Preview only; production
untouched.

## Fix (`app/voice.tsx`, spec `docs/PHASE8.md` §11)

1. Pronoun-mediated action+value: the negated target now allows
   me/us/him/her/them + in/for/to/on/at between verb and value
   ("don't book me for ten", "can't book me in for ten",
   "don't move me to Thursday afternoon" clarify; distinct stated
   alternatives still match).
2. Double negation: whitespace collapsed between strip stages so
   "not three, not ten either" / "no three, no ten" both strip and
   clarify; "no three, no ten, four" picks four.
3. "Maybe" no longer commits: ambiguity guard not exempted by
   instead/but; applied at case-reference ("maybe 1042") and
   callback-scene ("maybe change it / book Thursday / help") beats.
4. Handoff: negated keep-going accepts ("can't keep going",
   "won't keep going, get a person"); "can't wait, get someone"
   accepts; "didn't say get someone" / "isn't a person better"
   clarify; "no, let's keep going" still declines.
5. Callback booked scene: "different time won't help" / "a
   different time is no good" confirm; "didn't say change" clarifies.

## Evidence

- Builder probe `scripts/verify-phase8-d10-fixround.mjs` against the
  local production build (headless Chromium, stubbed recognition,
  fixed Toronto clock): **244/244 passed** — all 30 D-10 phrases,
  D-9 regression spot checks, every voice beat.
- D-8 regression probe: **154/154 passed**.
- `npm run build` clean (Next.js 16.5.1, TypeScript clean);
  `npm run lint` 0 errors, 7 pre-existing warnings.
- `app/voice.tsx` 52,412 B, `app/demo.tsx` 83,084 B — all
  `app/*.tsx` under the 92,160-byte deploy cap.
- Headless stubbed recognition only; real audio/recognition/iOS/
  phone not claimed. Independent re-QA required before merge.
