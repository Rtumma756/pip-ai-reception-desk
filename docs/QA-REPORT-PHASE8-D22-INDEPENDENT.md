# Phase 8 D-22 fix round — independent QA

Date: Dec 11, 2026. Independent QA (did not build the fix; probes
written from the spec/defect description in `docs/PHASE8.md` §23 and
`docs/QA-REPORT-PHASE8-D21-INDEPENDENT.md`, not the builder's probe or
evidence). Builder commits `238bdc8`+`1516a72` on
`phase8-complete-flow`. Preview only; production untouched. User
approval on record Dec 11 ~1:08 p.m. EST ("Go ahead — fix it, and
all later rounds too"), covering processing PIP checkouts for
fix/test/deploy Preview/push/QA rounds.

## Verdict: CONDITIONAL SHIP

D-22 itself is fixed: every D-22 original from the independent D-21
re-QA clarifies ("yes, as is please" at Sam's cancel-confirm stayed
on the beat, voice-confirmed; "yes book it, but not Thursday" at
Maya's confirm stayed, voice-confirmed; throw/do-away-with, so-so,
done/farewell completions, we-will-see/so-far/if-you-can finals all
clarify), and the slot-down / sign-right-off / value-attached polite
clear forms now commit. But a fresh battery aimed one step beyond
the D-22 mechanism — stative keep-finals without the as-<participle>
frame, postposed/adverbial except forms, put/lock-away destructive
finals, and further done-completion finals — found a new
same-family class, **D-23**, again **HIGH**: rejected-value finals
commit, voice-confirmed end-to-end twice (Maya confirm: "yes book
it, but not Thursday" correctly clarified and stayed, then "yes book
it, just not Thursday" advanced to callback negotiation with the
Thursday 10:30 slot stored; Sam cancel-confirm: "yes, as is please"
correctly stayed, then "yes, staying put" cancelled the Friday
appointment, ticket PIP-1002 Cancelled). A D-23 fix round +
independent re-QA is required before any production merge, as in
prior rounds. Simulated demo, no real calls.

## Identity / build

- Preview https://pip-ai-reception-desk-oxjmvxrmo-rtumma756.vercel.app
  (dpl_7M8qqXPpGrGCEugicSPMY8bnQQDg) 200, 22,848 B, title
  "PIP — AI Reception Desk"; served chunks carry D-22 markers
  ("as is", "away with", "so so", "we will see", "nothing
  different", "exception of", "set it aside", "that is all",
  "end of story", "so far", plus D-21 "bottom drawer", "expunge").
- Production https://pip-ai-reception-desk-rtumma756.vercel.app
  unchanged: 200, 20,645 B, md5 `f08c92a6c5621a08eeb24cdbcd836f8d`.
- Clean build of `1516a72` in a fresh worktree (`npm ci` +
  `npm run build`): passes; `npm run lint` 0 errors, 7 pre-existing
  warnings.
- `app/*.tsx` all under the 92,160 B cap (demo.tsx 83,084;
  matcher.tsx 83,666; matcher-lexicon.tsx 58,550;
  matcher-negation.tsx 15,295).

## Method

Own probes (444 round-1 cases + 114 round-2 characterisation
variants): transpiled `app/matcher.tsx` + `app/matcher-lexicon.tsx`
+ `app/matcher-negation.tsx` from the QA worktree and called
`matchSpeechToChoice` with choice sets for every beat (Maya
intent/name/case-reference/slot/confirm, Jordan intent/name/slot,
Sam intent/name/branch/cancel-confirm/move-confirm, handoff,
callback negotiation today and tomorrow offers,
callback-confirm/book scenes, thanks). Round 1: fresh
doubt/withdrawal/keep/done-final battery (novel stative keep forms
— as things are / exactly where it is / staying put / like before /
change-free… — novel except forms — barring / besides / Thursday
aside / with Thursday excluded / just not Thursday… — novel
away/aside destructive — cast/sweep/brush/wave/send/put away,
shove/push/move/sweep aside, throw/toss/chuck/dump out, overboard,
down the drain, in the bin… — novel mild evaluation — passable /
adequate / tolerable / middling / nothing special / sort of okay /
okayish / could be better… — novel done/farewell completions —
that covers it / we are finished / signing out / over and out /
must dash / call it a day / nothing further… — novel benign-word
doubt — cold feet / two minds / jury is out / up in the air /
second guessing / wavering… — all beats), fresh leaks
(provisional/dependency built beyond the D-22 classes), fresh clear
speech (plain clear at every beat incl. slot-down, sign-right-off,
value-attached polite forms), corrections/alternatives/superseded
doubt and a D-9–D-22 regression sample. Round 2 characterised the
round-1 failure families across beats. Plus headless Chromium E2E
with stubbed `SpeechRecognition` against the local exact-commit
build (Preview identity verified separately above; no
mic/speakers — recognition stubbed, never claimed heard).

## Results

| Category | Pass |
|---|---|
| A. Doubt/withdrawal/keep/done-final battery, fresh, all beats (zero rejected commits required) | 151/171 — **20 rejected-value commits** |
| B. Fresh leaks (expect clarify) | 79/81 (2 leaks) |
| C. Fresh clear speech (expect commit) | 136/140 (97% commit) |
| D. Corrections/alternatives/superseded + D-9–D-22 regression sample | 50/52 |

A by family: as-is keep variants 26/34 (8 commits), except forms
17/23 (6), away/aside destructive 27/28 (1), mild evaluation
25/25, done/farewell completions 24/29 (5), novel benign-word
doubt 32/32. Builder's 1112/1112, 526/526 zero-rejected, 119/119
leaks and 208/208 clear claims are consistent with the D-22
originals, the leak classes and corrections; they do not cover the
fresh forms below. The D misses are safe-direction clarifies of
superseded novel doubt ("cold feet, actually yes book it", "that
covers it, actually book it please") — novel doubt vocabulary is
not in the guard, so correction-marker supersession does not
engage; the caller is asked again, nothing wrong is stored. The C
misses: "book Thursday morning please" at confirm clarifies
(safe direction); "I am a new patient" / "new patient please" at
the Jordan intent beat commit the first-visit chip instead of the
new-patient chip (both chips converge on the same next beat, so the
stored outcome is unaffected, but the caller reply line shown is
the wrong one — LOW); "yes that is right" at cancel-confirm
commits the cancel chip rather than the that's-right chip (both
confirm the cancel — no outcome difference).

## D-23 (new)

1. **HIGH — stative keep / adverbial except / put-away /
   done-completion finals commit the rejected value.** Round 1,
   20/171; round 2, 57/114 characterisation variants commit
   (including at handoff/negotiation/callback beats, where some
   keep forms have a benign confirm reading — severity rests on
   the cancel/move/confirm families below):
   - stative keep-finals at cancel-confirm and move-confirm:
     "yes, as things are", "yes, exactly where it is", "yes, right
     where it is", "yes, where it is", "yes, staying put", "yes,
     like before", "yes, just like before", "yes, change free",
     "yes, free of change", "yes, how it was" cancel/move (round
     2: the same ten at both beats). (The D-22 guard covers the
     as-<participle> frame and nothing-<comparative>; a keep-final
     carried by a where/like/how clause, a staying-put participle,
     or a change-free compound slips past. "as things stand",
     "stay put", "it stays", "as it was", "the way it is/was",
     "in place", "no movement", "not moving", "unmoved",
     "untouched", "no alterations", "without any changes",
     "nothing new/altered", "zero changes", "in its current form"
     clarify.)
   - except forms beyond the but-not/exception-of class: "yes book
     it, just not Thursday", "simply not Thursday", "only not
     Thursday", "not Thursday", "no Thursday", "Thursday aside",
     "that aside", "with Thursday excluded", "Thursday excluded",
     "Thursday is excluded", "Thursday out of it", "besides
     Thursday" book; slot-beat "Thursday morning, Thursday aside"
     and "Thursday morning aside" pick the morning. (The D-22
     but-not guard is value-aware but keys on the but-not frame; a
     bare/adverbial not-<value>, a postposed <value> aside, and an
     excluded-predicate form slip past. "barring Thursday",
     "outside Thursday", "but Thursday is out", "Thursday
     excepted", "leaving Thursday out", "every/any day but
     Thursday", "anything/everything except Thursday",
     "excepting Thursday", "never Thursday", "excluding/aside
     from/other than/apart from/bar that" clarify.)
   - away-particle destructive beyond the throw/toss/chuck class:
     "yes book it, put it away", "put that away", "put Thursday
     away", "lock it away" book. (Cast/sweep/brush/wave/send
     away, shove/push/move/sweep aside, throw/toss/chuck/dump
     out, overboard, down the drain, in the bin, into the trash,
     file/tuck away clarify — put/lock + away are the gap, put
     presumably exempted by the put-me-down / put-aside-reserve
     benign frames.)
   - done/farewell-completion finals beyond the D-22 list: "yes
     book it, time is up", "enough for today", "that is enough",
     "enough already", "I will let you go", "let you go" book.
     These have a benign completion reading, so severity rests on
     the keep, except and destructive families above; a fix should
     still decide them deliberately. (That covers it, that is
     everything, we/I am finished, signing/logging out, over and
     out, must dash/run, call it a day/quits, nothing
     further/more, no more from me clarify.)
   Voice-confirmed end-to-end, twice: at Maya's confirm beat,
   after the D-22 original "yes book it, but not Thursday"
   correctly clarified and stayed on the confirm beat, "yes book
   it, just not Thursday" advanced to callback negotiation with
   the Thursday 10:30 a.m. slot stored (ticket PIP-1001,
   Scheduled). At Sam's cancel-confirm beat, after "yes, as is
   please" correctly stayed (Cancelled count still 0), "yes,
   staying put" advanced past the confirm and thanking completed
   with the Friday appointment cancelled (ticket PIP-1002,
   Cancelled — the rejected outcome).
2. **MEDIUM — residual leaks**: "yes book it, give me time" and
   "yes book it, there is a but" commit (2/81 round 1; round 2
   confirms both, while "give me a minute/moment", "but there is
   a catch" and "however" clarify).
3. **LOW — over-clarification / wrong-chip** (safe direction, UX
   cost, steady vs D-21's 4%): C misses 4/140 (3%) — one clarify
   ("book Thursday morning please" at confirm), two Jordan
   new-patient utterances committing the converging first-visit
   chip, one cancel-confirm yes committing the cancel chip.
   Slot-down (pin/tie/lock/nail Thursday morning down),
   "sign it right off", "earlier if you have it" and
   value-attached "Thursday morning if you can" all commit.

## E2E (stubbed recognition, headless, local exact-commit build)

- Maya: intent/name/case-reference/slot by voice to the confirm
  beat. D-22 original "yes book it, but not Thursday" clarifies and
  stays on the confirm beat (no callback offer). D-23
  voice-confirmed: "yes book it, just not Thursday" advances to
  callback negotiation, Thursday 10:30 a.m. stored, ticket
  PIP-1001 Scheduled; a clear affirmation at negotiation agrees
  the callback, thanking completes.
- Sam (same browser profile, multi-call): change/name/cancel by
  voice to cancel-confirm. D-22 original "yes, as is please"
  clarifies and stays (Cancelled count 0). D-23 voice-confirmed:
  "yes, staying put" cancels; thanking completes ticket PIP-1002,
  Cancelled (was Friday 11:00 a.m.). Two distinct tickets
  (PIP-1001 Maya Thursday 10:30 a.m. Scheduled; PIP-1002 Sam
  Cancelled), no cross-contamination.
- 390 px: zero horizontal overflow (390/390) at start, after
  Maya, and after Sam. Zero page errors; zero app console errors
  (one external-image `ERR_TUNNEL_CONNECTION_FAILED` resource
  error in the local headless environment only — proxy-blocked
  remote image, not app JS).

## Residual risks

- The D-22 guards key on the as-<participle> frame, the but-not
  frame, and the throw/toss/chuck-away verb class, so a final
  whose rejection is carried outside those frames — a where/like/
  how stative keep-final or staying-put participle, a bare or
  adverbial not-<value>, a postposed <value> aside, an
  excluded-predicate, a put/lock-away destructive, or an
  enough/time-is-up/let-you-go completion — still slips past by
  vocabulary. Fix should extend by class (stative keep where
  cancel/move is on offer, however phrased; not-<offered value>
  however adverbialised; postposed aside/excluded qualifier;
  put/lock-away particle class; done-completion scale), not list
  these phrases. Each round's benign expansion remains the next
  round's attack surface.
- Superseded novel doubt clarifies instead of resolving to the
  clear final segment (safe direction; the correction marker only
  supersedes doubt the guard recognises).
- Real audio / iOS / phone not claimed; headless stubbed
  recognition only. Production merge still gated on D-23 fix +
  independent re-QA.
