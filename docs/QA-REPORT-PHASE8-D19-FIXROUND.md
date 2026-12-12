# Phase 8 D-19 fix round — builder QA

Date: Dec 11, 2026. Builder report for the D-19 fix (independent
re-QA still required before any production merge). Source defect:
`docs/QA-REPORT-PHASE8-D18-INDEPENDENT.md` (CONDITIONAL SHIP,
D-19 HIGH benign-word withdrawal/doubt finals commit the rejected
value, voice-confirmed; over-clarification ~11%). Spec:
`docs/PHASE8.md` §20. User approval on record Dec 11 ~1:08 p.m.
EST ("Go ahead — fix it, and all later rounds too"), covering
processing PIP checkouts for fix/test/deploy Preview/push/QA
rounds. Preview only; production untouched. Simulated demo, no
real calls.

## Fix

Antonym-pair guards: every benign affirmation is paired with its
antonym form, which withdraws/doubts instead of committing, at
every beat (count me in/out, sign me up/out, lock it in/out,
thumbs up/down, green/red light, seal/break the deal,
agreed/disagree, roger/negative, crack/carry on/off, lets
roll/roll back, fire away/hold fire, go ahead/go back, done
deal/no deal, accept/reject, proceed/halt, put me through/hang
up). D-19 classes guarded by class in the hedge lexicon
(`app/matcher-lexicon.tsx`) and the final-segment logic
(`app/matcher.tsx`; D-19 regexes exported from the lexicon to
stay under the 92,160 B cap): out-family withdrawal (count/sign/
opt/leave/cross/strike/scratch/rub/take/book me out/off, I am
out, I want out, bow/drop/walk/step back-out), the "in or out"
antonym-or tag (yes or no, on or off, up or down), keep-finals
phrased as change-nothing (change nothing / nothing changes /
do not change anything reject a cancel/move on offer),
open/half/off doubt (keep/leave it open, options open, half in /
half in half out, something feels off / feels wrong), call-off
with any object (call the whole thing off), push-out defer
(push/shove/bump it out unless a target day follows). Final
segment wins both ways: a doubt prefix superseded by a correction
marker + clear final affirmation/value resolves to the final
segment ("count me out, actually yes book it", "change nothing,
actually cancel it").

Benign vocabulary expanded by class, each paired with the guards
above: confirm affirmations (I am in, book me in, get me booked,
make the booking, finalise/finalize it, wrap it up, seal the
deal, agreed, I agree, copy that, perfecto) at confirm,
cancel/move-confirm, negotiation, handoff and callback scenes;
polite requests with cancel/change verbs ("could you cancel it"
at the Sam branch); "another visit/appointment" at the Jordan
intent beat; count me in / sign me up accept the handoff. The
residue backstop still clarifies everything unexplained.

## Identity / build

- Fix commit `bb217ef` on `phase8-d19-fix` from
  `origin/phase8-complete-flow` tip `13c4f18`.
- Preview https://pip-ai-reception-desk-j3mmq6r3x-rtumma756.vercel.app
  (dpl_8hjyCEvbRTiMkaLShnnGWCKza5RN, target null, alias []) 200,
  22,848 B, title "PIP — AI Reception Desk"; served chunks carry
  D-19 markers ("count me out", "seal the deal", "copy that",
  "change nothing", "in or out", "perfecto", plus D-18 "spot
  on"). Deployed via `scripts/deploy-vercel.mjs`, Preview only;
  production alias never touched or re-pinned.
- Production https://pip-ai-reception-desk-rtumma756.vercel.app
  unchanged before and after deploy: 200, 20,645 B, md5
  `f08c92a6c5621a08eeb24cdbcd836f8d`.
- Clean build in the worktree (`npm ci` + `npm run build`):
  passes; `npm run lint` 0 errors, 7 pre-existing warnings.
- `app/*.tsx` all under the 92,160 B cap (matcher.tsx 92,114;
  matcher-lexicon.tsx 29,592; demo.tsx 83,084).

## Method

Builder probe `scripts/verify-phase8-d19-fixround.mjs` against
the local exact-commit production build (headless Chromium cannot
reach external URLs in this environment — Preview identity
verified separately above by served-chunk markers; recognition
stubbed, never claimed heard). Matrix cases call
`window.__pipMatchSpeech` at every beat (Maya intent/name/
case-reference/slot/confirm, negotiation today and tomorrow
offers, Sam intent/branch/cancel-confirm/move-confirm, Jordan
intent/name/slot, handoff, callback booked/message scenes by
stubbed voice). Plus E2E stubbed-recognition flows, 390 px
overflow and console-error checks. D-18/D-17/D-16 builder probes
re-run on the same build.

## Results

| Category | Pass |
|---|---|
| D-19 QA examples from the independent D-18 re-QA | 59/59 |
| Fresh doubt/withdrawal/negation finals, all beats (zero rejected commits) | 175/175 |
| Antonym-pair audit (clear commits, antonym clarifies) | 57/57 |
| Fresh leaks from the new benign vocabulary (expect clarify) | 64/64 |
| Fresh clear speech (expect commit) | 124/124 (100%) |
| Corrections / alternatives / superseded doubt | 25/25 |
| E2E stubbed voice + 390 px + console | all pass |
| **Total** | **572/572** |

Regression on the same build: D-18 probe 615/615 (clear
180/180), D-17 probe 528/528 (clear 132/132), D-16 probe
372/372 (clear 143/143).

E2E highlights: at Maya's confirm beat "yes book it, count me
out" clarifies and stays, storing/advancing nothing (ticket
state byte-identical before/after), "yes book it, half in half
out" stays, then "seal the deal" confirms to negotiation with
Thursday 10:30 stored; negotiation "today at three, in or out"
stays with no callback change, "agreed" stores the today-3
callback; Sam branch "cancel it, change nothing" stays, "could
you cancel it" advances, cancel-confirm "yes, change nothing"
and "yes, do not change anything" stay, never cancelled;
move-confirm "yes move it, change nothing" stays; handoff "yes
get someone, count me out" stays; callback booked scene
count-me-out/change-nothing/in-or-out/half-in stay Scheduled,
"copy that" confirms to Resolved; callback message scene
count-me-out/change-nothing/push-it-out stay, "book me in
Thursday" commits. 390 px zero horizontal overflow; zero in-app
console/page errors (external-image resource errors in the local
headless environment only).

## Residual risks

- The antonym-pair principle closes the known benign affirmations'
  opposites, but a novel benign-word doubt/withdrawal idiom
  outside the guarded classes can still slip past by vocabulary,
  as in every round since D-9; independent re-QA with fresh
  inventions is the gate, and any new benign affirmation must be
  added with its antonym guard in the same round.
- Doubt/withdrawal finals now clarify even where a keep chip
  could theoretically be inferred (change-nothing at
  cancel-confirm clarifies rather than picking a keep outcome) —
  the safe direction, by design.
- matcher.tsx has 46 B of headroom under the 92,160 B cap; the
  next round will need a further split before adding matcher
  logic (lexicon has ample room).
- Real audio / iOS / phone not claimed; headless stubbed
  recognition only. Production merge still gated on independent
  D-19 re-QA.
