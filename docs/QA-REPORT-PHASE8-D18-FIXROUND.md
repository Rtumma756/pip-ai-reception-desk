# Phase 8 D-18 fix round — builder QA

Date: Dec 11, 2026. Builder probe for the D-18 fix (independent
D-17 re-QA, `docs/QA-REPORT-PHASE8-D17-INDEPENDENT.md`, CONDITIONAL
SHIP). Preview only; production untouched. User approval on record
Dec 11 ~1:08 p.m. EST ("Go ahead — fix it, and all later rounds
too"), covering processing PIP checkouts for fix/test/deploy
Preview/push/QA rounds. Simulated demo, no real calls.

## What changed

- Split first: hedge guard (`HEDGE_EXEMPT` / `HEDGE_CLASS` /
  `LY_OK` / `hasHedge`) moved verbatim from `app/matcher.tsx` to
  `app/matcher-lexicon.tsx` (matcher had ~1.5 KB headroom under
  the 92,160 B cap).
- Interrogative/doubt final segment clarifies,
  vocabulary-independent: auxiliary inversion, question words, tag
  questions and elliptical doubt ("are we sure", "is that right",
  "do we want that", "shall we", "you sure", "sure about that",
  "we good", "that ok", trailing "really/honestly/huh/or not")
  after any affirmation/value, at every beat. Lone question-form
  requests clarify unless clearly polite ("could we do Thursday?",
  "would you book…", "what/how about…", "do you have…" stay
  clear); polite final naming a distinct value resolves to it;
  doubt superseded by a marker + final affirmation resolves to the
  final affirmation.
- Withdrawal idiom class expanded, marker or no marker: table/park
  it, as you/we were, come back to it / circle back / revisit,
  take it/that back, keep things as they are / leave it as is /
  let it be / same as before (keep/stay/as-is finals clarify where
  move/cancel is on offer; as-is at every beat), not today /
  another day / push it back / hold it / wait a second / let me
  think / sleep on it / rain check / start over and kin. Leading
  withdrawal + distinct alternative still resolves ("scrap
  Thursday morning, Thursday afternoon", "park it, actually yes
  book it").
- Would/should-modal tentative with any verb, phrasal included
  ("would carry on / fire away / tee up Thursday…"); polite
  exemptions preserved, "would like/love/prefer" wants, "would be
  <positive>" accepts. Green-light dependency only in
  need/waiting frames.
- Benign vocabulary expanded by class, paired with the guards:
  spot/bang/dead/right on, brill/fab/mint/wizard/champion, crack
  on, lets roll, full steam ahead, green light, thumbs up, proper
  job, job done, all sorted, nice one, happy days, bob on, lets
  get cracking; tee/chalk/pop/squeeze me in; soonest, first/next
  available, whatever is earliest, asap, quickest/fastest, first
  opening; never turned/showed up, was absent, never made it,
  book me again, another appointment/visit, I am new here, first
  timer.

## Identity / build

- Builder commit `fbfb0fd` on `phase8-d18-fix` (from
  `origin/phase8-complete-flow` tip `058c828`).
- Preview https://pip-ai-reception-desk-89fwdomov-rtumma756.vercel.app
  (dpl_GxJ3RoYzmFoWxrGzcaoJ4EDJqcQj, target null, alias []) 200,
  22,848 B, title "PIP — AI Reception Desk"; served chunks carry
  D-18 markers ("spot on", "crack on", "soonest", "as you were",
  "green light", "tee", "shall").
- Production https://pip-ai-reception-desk-rtumma756.vercel.app
  unchanged before and after deploy: 200, 20,645 B, md5
  `f08c92a6c5621a08eeb24cdbcd836f8d`. Production alias never
  touched or re-pinned.
- `npm run lint`: 0 errors, 7 pre-existing warnings.
  `npm run build`: clean.
- `app/*.tsx` all under the 92,160 B cap (matcher.tsx 90,307;
  matcher-lexicon.tsx 24,593; demo.tsx 83,084).

## Results (builder probe, local exact-commit build)

`scripts/verify-phase8-d18-fixround.mjs` — **615/615 passed**:

| Category | Pass |
|---|---|
| D-18 QA examples (all independent D-17 re-QA forms) | 61/61 |
| Fresh doubt/withdrawal-final, all beats (zero rejected commits) | 210/210 |
| Fresh leaks (would/should-modal, possessive, dependency, hedge frames from new benign words) | 90/90 clarify |
| Fresh clear speech (commit rate) | 180/180 (100%) |
| Corrections / distinct alternatives | 35/35 |
| E2E voice + 390 px + console | remainder, all pass |

Regression on the same build: D-17 probe **528/528**, D-16 probe
**372/372** (clear 132/132 and 143/143). Two regressions found and
fixed during the round: leading withdrawal + distinct alternative
("scrap Thursday morning, Thursday afternoon") and "off the table
Thursday morning, Thursday afternoon" (wd candidate inside the
idiom).

## E2E (stubbed recognition, headless, local exact-commit build)

- Maya slot: "would carry on Thursday morning", "Thursday
  morning, are we sure", "shall we do Thursday morning" clarify,
  stay, nothing stored. Clear "soonest please" advances to
  confirm (Wednesday 9:15).
- Maya confirm: **"yes please book it, are we sure" clarifies,
  stays on the confirm beat, stores/advances nothing** (ticket
  state byte-identical before/after); "yes please book it,
  actually table it" likewise. Clear "spot on" confirms to
  negotiation with Wednesday 9:15 stored.
- Negotiation (today and tomorrow offers): doubt/withdrawal/
  would-modal finals clarify with no callback/status change;
  clear "crack on three" / "tomorrow at four please" store the
  callback.
- Sam branch: "move it to Thursday morning, are we sure" stays,
  not moved/cancelled. Cancel-confirm: "yes, keep things as they
  are" stays, not cancelled. Move-confirm: same, clarifies.
- Jordan: "I am new here" advances to name; "tee up Thursday
  morning" advances to confirm.
- Handoff: "yes please, are we sure" clarifies and stays.
- Callback scenes: booked "yes, are we sure" / "that still works,
  shall we" / "yes, table it" / "yes, keep things as they are"
  stay (still Scheduled); clear "spot on" confirms. Message
  "book Thursday, are we sure" / "yes book Thursday, shall we" /
  "book Thursday, table it" stay with no booking; clear "crack on
  book Thursday" commits.
- 390 px: zero horizontal overflow at negotiation. Zero in-app
  console/page errors (external-image resource errors in the
  local headless environment filtered, as in prior rounds).

Headless Chromium cannot reach the external Preview URL from this
VM (proxy tunnel failure), so the probe ran against the local
exact-commit production build; Preview identity verified
separately above (status, size, title, chunk markers). No mic or
real audio claimed; recognition stubbed throughout.

## Residual risks

- The interrogative guard is structural (auxiliary inversion /
  question word / tag / elliptical doubt), so novel doubt
  vocabulary in question syntax clarifies; doubt expressed as a
  declarative fragment with entirely benign words ("yes book it,
  second thoughts" is covered; a wholly novel benign-word idiom)
  remains the standing residue risk, mitigated by the residue
  backstop for any unexplained word.
- matcher.tsx has ~1.9 KB of headroom under the 92,160 B cap; a
  further split may be needed next round.
- Real audio / iOS / phone not claimed. Production merge still
  gated on independent re-QA of this round.
