# Phase 8 D-9 fix round — builder QA report

Date: Dec 11, 2026. Branch: `phase8-complete-flow` (worktree
`phase8-d9-fix`, based on `608d452`). Preview only; production
untouched. Independent re-QA is still required before any merge —
this report is the builder's own evidence, not a ship verdict.

## Defect

D-9 (MEDIUM, from `docs/QA-REPORT-PHASE8-D8-INDEPENDENT.md`): the
voice matcher could select a negated explicit day/time/slot when the
negation was verb/filler-mediated ("don't book Thursday morning",
"not in the morning", "don't do tomorrow morning"), trailing
("today at three doesn't work", "ten is no good"), or a bare
"no <value>" ("no ten", "no three", "no today at three"). Twelve
phrases failed in independent re-QA; "no cancel, Thursday
afternoon" picked Cancel instead of the stated alternative.

Root cause: the D-8 scoped-negation patterns only recognised a cue
immediately before a day/time, so the explicit value survived into
the positive reading and the explicit-value rules picked exactly
what the caller refused.

## Fix (`app/voice.tsx`, spec `docs/PHASE8.md` §10)

- New `stripNegatedExplicit` negation scoper used by the negotiation
  beat and the generic slot/confirm/cancel/name/intent rules:
  pre-negation with verb/filler mediation, trailing negation, bare
  "no <value>", and `or`/`nor` extension all remove the negated
  explicit value/action from the positive reading and record the
  negated day/part/hour/slot combination.
- Distinct explicit alternatives still match ("not in the morning,
  afternoon"; "ten is no good, three"; "today at three doesn't
  work, tomorrow at ten"; "not tomorrow morning, tomorrow at
  four"); re-asserting a negated value clarifies. Counter-offers
  marked "instead" after a bare "no" stay positive; negated
  cancel/change leaves a following slot as the alternative.
- Safety guards: ambiguous phrases ("maybe tomorrow morning",
  "not sure tomorrow morning") and negations the stripper cannot
  scope clarify rather than guess; a clear decline alongside any
  explicit time clarifies; positive idioms ("no problem", "can't
  wait", "no doubt") still match.
- Same-class audit: case reference ("can't pick 1042", "1042
  doesn't work" clarify; asserted alternative still picks), handoff
  ("can't get someone" / "someone doesn't help" decline; "not sure,
  get someone" clarifies), callback scene ("Thursday doesn't work"
  requests a different time when booked; "change doesn't work"
  confirms; message-scene negated book/help clarifies), intent /
  name / confirm beats ("can't rebook", "Maya doesn't work", "book
  it doesn't work", "yes doesn't work" clarify).

## Evidence (builder-run, headless, stubbed recognition)

- `scripts/verify-phase8-d9-fixround.mjs` against a local production
  build: **244/244 passed**. Includes the twelve D-9 phrases, a
  broad unseen-phrasing negation battery across intent, name, case
  reference, slot, confirm, both negotiation offers, handoff, Sam
  branch/cancel-confirm, and callback booked/message scenes (voice
  integration with stubbed SpeechRecognition), plus the full D-8
  matrix. Voice integration confirms "today at three doesn't work"
  stays on the negotiation beat with a clarify and no
  callback/status change, and the counter-offer then lands.
- `scripts/verify-phase8-d8-fixround.mjs` regression: **154/154
  passed** (D-1–D-8 behaviour preserved).
- `npm run build`: clean (Next.js 16.5.1, TypeScript clean).
  `npm run lint`: 0 errors, 7 pre-existing warnings.
- File sizes, all under the 92,160-byte deploy cap: business 38,200
  · callback 23,306 · demo 83,084 · layout 625 · page 15,170 ·
  panels 7,947 · review 12,999 · scenarios 14,942 · share 2,347 ·
  speech 12,768 · tour 8,231 · voice 51,124.

## Preview / production

- New Preview: https://pip-ai-reception-desk-plkl631ct-rtumma756.vercel.app
  (deployment `dpl_5zeTtPs7TgC9q3xZePGcQAMncMnC`, alias `[]`,
  target null). Homepage 200, 22,848 B, title "PIP — AI Reception
  Desk".
- Production https://pip-ai-reception-desk-rtumma756.vercel.app
  unchanged: 200, 20,645 B, md5 `f08c92a6c5621a08eeb24cdbcd836f8d`
  (Phase 7 `abe9694`). No alias moved;
  `dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN` not re-pinned.

## Limitations

Headless Chromium with stubbed recognition: real audio, real
recognition accuracy, iOS Safari push-to-talk on device, and the
user's phone test are not claimed. Independent re-QA of this fix
(with its own unseen negation phrasings) is required before merge.
