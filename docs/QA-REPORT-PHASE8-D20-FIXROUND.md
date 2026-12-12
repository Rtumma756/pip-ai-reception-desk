# Phase 8 D-20 fix round — builder QA

Date: Dec 11, 2026. Builder report for the D-20 fix (independent
re-QA still required before any production merge). Source defect:
`docs/QA-REPORT-PHASE8-D19-INDEPENDENT.md` (CONDITIONAL SHIP,
D-20 HIGH antonym/withdrawal finals one step beyond the D-19 pairs
commit the rejected value, voice-confirmed "yes book it, count me
right out"; MEDIUM after-clause dependency leak; LOW-MEDIUM
over-clarification ~7%). Spec: `docs/PHASE8.md` §21. User approval
on record Dec 11 ~1:08 p.m. EST ("Go ahead — fix it, and all later
rounds too"), covering processing PIP checkouts for
fix/test/deploy Preview/push/QA rounds. Preview only; production
untouched. Simulated demo, no real calls.

## Split first

`app/matcher.tsx` had 46 B of headroom under the 92,160 B cap
(92,114 B). The negation scoping (`stripNegatedExplicit` and its
pattern classes) moved verbatim to `app/matcher-negation.tsx`
(15,295 B); matcher.tsx 92,114 → 77,277 B. Behaviour-neutral:
D-19 probe 572/572 on the split build before the fix. Split commit
`356371a`, fix commit `6729b3e`, both on `phase8-d20-fix` from
`origin/phase8-complete-flow` tip `f3a8f4f`.

## Fix (structural, not phrase pairs)

`hasAntonymWithdrawal` in `app/matcher-lexicon.tsx`, wired into
`hasHedge` (every beat: Maya intent/name/case-reference/slot/
confirm, Jordan intent/name/slot, Sam intent/branch/cancel-confirm/
move-confirm, handoff, callback negotiation today/tomorrow,
callback-confirm/book scenes) and the final-segment logic in
`app/matcher.tsx`:

- **(a) Intensifier stripping.** Every multiword guard and hedge
  pattern is also tested on intensifier-stripped text
  (right/completely/totally/definitely/really/fully/absolutely/
  just/plainly/entirely/wholly/utterly/straight/flat/way/clean/
  dead/plain/sheer/pure/total/complete/full/real/proper/far/hard/
  all/…), so "count me RIGHT out", "I am DEFINITELY out", "change
  ABSOLUTELY nothing", "push it RIGHT out", "thumbs REALLY down",
  "keep it REALLY open", "check REALLY with my boss" match the
  bare patterns. "Right off/on" and "all in/out" heads are
  protected through stripping ("right completely off", "all
  totally out").
- **(b) Systematic antonym generation.** Every slot verb
  (count/sign/book/tee/chalk/pop/squeeze/slot/write/add/lock/
  pencil/ink/mark/note/jot/register/enrol/snag/grab/claim/
  reserve/save/secure/fix/plan/arrange/schedule/set/stick/put/
  keep/wrap/finalise/copy/seal/accept/enlist/join/include/list/
  enter/record/opt/leave/cross/strike/scratch/rub/take/get/let/
  remove/delete/push/shove/bump/chuck/throw/kick/boot/toss/dump/
  fling/hurl/eject/exclude) pairs with out/off/down/back
  particles for me/us (and out/off/back for it/that/this);
  "put me down" stays the one benign down-form. Every "X on"
  affirmation head (spot/bang/dead/right/bob/crack/carry/roll/
  steam/game) pairs with off. Give/hand/pass/send/return + back,
  let/free/release/open + go/up/back-up, free/open/release up +,
  set/make … free, let go of …, return/yield/vacate/cede …,
  drop/ditch/dump the slot, keep/leave/take/cross/… name off,
  name off, remove/delete/erase/exclude/eject me, nothing
  sorted/done/booked/arranged/confirmed/agreed/settled, against
  it, and change/move/shift/alter/amend/revise/touch/adjust/swap/
  reschedule/rebook/cancel/book/do/make + nothing (plus nothing
  needs changing/moving/…, nothing changes/moves/…, nothing to
  change/…, change not a thing, keep/leave … alone/unchanged/
  as it is) are classes. Call-off takes any object ("call this
  whole thing off", "call all of it off"); push/shove/bump/move/
  shift/slide/kick/boot … out/back defers unless a target day
  follows. A trailing bare particle after an affirmation/value
  ("yes, completely out", "Thursday morning, totally down",
  "agreed, right back") withdraws.
- **(c) General antonym-or tag.** X or <antonym of X> (in/out,
  on/off, up/down, yes/no, yea/nay, for/against, go/stop,
  proceed/halt, accept/reject, agree/disagree, green/red,
  sealed/unsealed, open/closed, right/wrong, sure/unsure,
  book/cancel, keep/cancel, move/stay, …), X or not/no, and
  shared-head flipped particles ("locked in or locked out",
  "all in or all out", "signed up or signed out", "count me in
  or count me out", "in or locked out") clarify.
- **(d) After-clause dependency.** "After I/we
  check/confirm/decide/verify/ask/look/see/think/talk/speak/
  consult" (incl. have checked/…), "after
  checking/confirming/deciding/…/confirmation/approval/a check",
  "following checking/…/my decision/confirmation" clarify.

Final segment wins both ways: a doubt prefix superseded by a
correction marker + clear final affirmation/value resolves to the
final segment ("count me right out, actually yes book it", "give
it back, actually book it", "move nothing, actually cancel it",
"after I check, actually yes book it").

Benign vocabulary expanded by class, antonym-paired above:
evaluation adjectives (tremendous, first class, top notch/drawer,
first rate, world class), suitability (that works/suits/fits,
works/suits for me/us, suits me fine, perfect/ideal/great/fine/
good/right/suitable/convenient for me/us), satisfaction
(happy/pleased/glad/delighted with that/it/Thursday/…), book
that/this please, all in, I am for it, slot-verb in-forms
(tee/chalk/pop/squeeze/slot/write/… me in, count/sign/book us
in, get me in, put me down, locked in, signed up, spot/bang/
dead/right/bob on), dead/quite/too right, that will do, fits the
bill, hits the spot, just the job, peachy/dandy/swell/belter/
groovy/far out, okeydoke/okie dokie/yeppers, up/down for it,
game on, we are in — at confirm, cancel/move-confirm,
negotiation, handoff and callback scenes. The residue backstop
still clarifies everything unexplained.

## Identity / build

- Split commit `356371a`, fix commit `6729b3e` on
  `phase8-d20-fix` from `origin/phase8-complete-flow` tip
  `f3a8f4f`.
- Preview https://pip-ai-reception-desk-fldl7pg1n-rtumma756.vercel.app
  (dpl_63vK8ujeE4idFXVNQ9AEReM9zTTv, target null, alias []) 200,
  22,848 B, title "PIP — AI Reception Desk"; served chunks carry
  D-20 markers ("tremendous", "count me", "top notch"). Preview
  only; production alias untouched, never re-pinned. Deploy note:
  sequential uploads via `scripts/deploy-vercel.mjs` degraded to
  ~18 s/file (expired transient-grant retries; a seeded-resume
  attempt failed `missing_files` and was discarded), so the same
  upload_file/create_deployment calls, file set, resume file and
  Preview body were run with bounded upload concurrency (x6);
  all 236 files uploaded fresh in that run.
- Production https://pip-ai-reception-desk-rtumma756.vercel.app
  unchanged: 200, 20,645 B, md5 `f08c92a6c5621a08eeb24cdbcd836f8d`
  (verified before and after the Preview deploy).
- Local exact-commit build: `npm run build` passes; lint 0
  errors, 7 pre-existing warnings.
- `app/*.tsx` all under the 92,160 B cap: matcher.tsx 77,645;
  matcher-lexicon.tsx 45,231; matcher-negation.tsx 15,295;
  demo.tsx 83,084.

## Results

Builder probe `scripts/verify-phase8-d20-fixround.mjs` against
the local exact-commit build (headless Chromium, stubbed
`SpeechRecognition`, external images route-aborted — the remote
GIFs hang `networkidle` through the proxy; navigation waits for
`domcontentloaded`):

| Category | Pass |
|---|---|
| All D-20 QA examples (confirm/slot/cancel-confirm/move-confirm/handoff/negotiation/case-reference + clear affirmations) | 79/79 |
| Fresh doubt/withdrawal finals, all beats, intensifier insertions systematically varied (zero rejected commits) | 435/435 |
| Antonym audit generated from the benign list (every slot verb × out/off/down/back, every "X on" head × off, clear counterparts commit) | 331/331 |
| Fresh leaks from the new benign vocabulary (expect clarify) | 69/69 |
| Fresh clear speech (expect commit) | 146/146 (100%) |
| Corrections/alternatives/superseded doubt | 25/25 |
| E2E stubbed voice + 390 px + console | all pass |
| **Total** | **1193/1193** |

E2E highlights: at Maya's confirm beat "yes book it, count me
right out" clarifies and stays (nothing stored/advanced, ticket
unchanged), "yes book it, give it back" stays, then "tremendous"
confirms to callback negotiation with Thursday 10:30 stored;
negotiation "today at three, count me right out" / "yes, spot
off" / "agreed, move nothing" stay with no callback/status change,
then "that works for me" stores the today-3 callback; Sam
"cancel it, move nothing" stays not cancelled, cancel-confirm
"yes, move nothing" stays not cancelled, move-confirm "yes move
it, shift nothing" stays; Jordan slot "Thursday morning, chalk
me out" stays, "tee me in Thursday morning" advances; handoff
"yes get someone, count me right out" stays; callback booked
scene "yes, count me right out" / "yes, move nothing" / "agreed,
for or against" / "tremendous, spot off" stay Scheduled, then
"tremendous" confirms Resolved; callback message scene "book
Thursday, count me right out" / "agreed book Thursday, move
nothing" / "book Thursday, push it right out" stay, then "tee me
in Thursday" commits. 390 px zero horizontal overflow; zero
in-app console/page errors.

Regression on the same build: D-19 probe 572/572 (clear 124/124),
D-18 probe 615/615 (clear 180/180), D-17 probe 528/528 (clear
132/132) — run from copies patched only for the external-GIF
`networkidle` hang (route-abort + `domcontentloaded`); cases
unchanged. Split build verified behaviour-neutral before the fix
(D-19 probe 572/572).

## Residual risks

- The guard is structural by class, but each round's benign
  expansion remains the next round's attack surface: a novel
  affirmation whose antonym is not generated by the slot-verb /
  on-head / give-let-free / change-nothing / antonym-or classes
  (e.g. a fresh slang affirmation with an irregular antonym made
  of benign words) could still commit; the residue backstop
  clarifies antonyms containing unexplained vocabulary.
- Safe-direction over-clarification is possible where a generated
  antonym is also a clear idiom in some contexts (e.g. "book me
  down", "write me down", "sign it off", "free up Thursday
  morning", "far out" as a final after an affirmation) — these
  clarify rather than commit.
- Real audio / iOS / phone not claimed; headless stubbed
  recognition only. Production merge still gated on independent
  re-QA.
