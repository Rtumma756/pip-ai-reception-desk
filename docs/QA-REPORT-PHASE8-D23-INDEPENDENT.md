# Phase 8 D-23 fix round — independent QA

Date: Dec 11, 2026. Independent QA (did not build the fix; probes
written from the spec/defect description in `docs/PHASE8.md` §24 and
`docs/QA-REPORT-PHASE8-D22-INDEPENDENT.md`, not the builder's probe or
evidence). Builder commits `8601f25`+`85b1af7` on
`phase8-complete-flow`. Preview only; production untouched. User
approval on record Dec 11 ~1:08 p.m. EST ("Go ahead — fix it, and
all later rounds too"), covering processing PIP checkouts for
fix/test/deploy Preview/push/QA rounds.

## Verdict: CONDITIONAL SHIP

D-23 itself is fixed: every D-23 original from the independent D-22
re-QA clarifies ("yes book it, just not Thursday" at Maya's confirm
stayed on the beat, voice-confirmed; "yes, staying put" at Sam's
cancel-confirm stayed, Cancelled count still 0, voice-confirmed;
stative keep, adverbial/postposed except with day values, put/lock
away, time-is-up/enough/let-you-go finals, give-me-time and
there-is-a-but leaks all clarify; new-patient, that-is-right and
book-value clear forms now pick the right chip). But a fresh battery
aimed one step beyond the D-23 mechanism — except finals whose
rejected value is carried by a pronoun/noun phrase instead of a
day/part/hour/name value, away-particle destructive verbs outside
the D-23 verb class, and further done-completion finals — found a
new same-family class, **D-24**, again **HIGH**: rejected-value
finals commit, voice-confirmed end-to-end (Maya confirm: "yes book
it, just not Thursday" correctly clarified and stayed, then "yes
book it, that one aside" advanced to callback negotiation with the
Thursday 10:30 slot stored, ticket PIP-1001 Scheduled). A D-24 fix
round + independent re-QA is required before any production merge,
as in prior rounds. Simulated demo, no real calls.

## Identity / build

- Preview https://pip-ai-reception-desk-3zdm2znuq-rtumma756.vercel.app
  (dpl_5Ym9fJkhWGCHGLKeE7wsv9K9zXz2) 200, 22,848 B, title
  "PIP — AI Reception Desk"; served chunks carry D-23 markers
  ("staying", "change free", "free of change", "excluded",
  "let you go", "time is up", "give me", "there is a but",
  "just not", plus D-22 "as is", "away with", "so so",
  "we will see" and D-21 "bottom drawer", "expunge").
- Production https://pip-ai-reception-desk-rtumma756.vercel.app
  unchanged: 200, 20,645 B, md5 `f08c92a6c5621a08eeb24cdbcd836f8d`.
- Clean build of `85b1af7` in a fresh worktree (`npm ci` +
  `npm run build`): passes; `npm run lint` 0 errors, 7 pre-existing
  warnings.
- `app/*.tsx` all under the 92,160 B cap (matcher.tsx 89,144;
  demo.tsx 83,084; matcher-lexicon.tsx 60,077;
  matcher-negation.tsx 15,295).

## Method

Own probes (632 round-1 cases + 139 round-2 characterisation
variants): transpiled `app/matcher.tsx` + `app/matcher-lexicon.tsx`
+ `app/matcher-negation.tsx` from the QA worktree and called
`matchSpeechToChoice` with choice sets for every beat (Maya
intent/name/case-reference/slot/confirm, Jordan intent/name/slot,
Sam intent/name/branch/cancel-confirm/move-confirm, handoff,
callback negotiation today and tomorrow offers,
callback-confirm/book scenes, thanks). Round 1: fresh
doubt/withdrawal/keep/done-final battery aimed outside the D-23
frames (stative keep outside where/like/how — friday stands /
sticking with friday / sit tight / no swap / set in stone… —
except values outside day/part/hour/name vocabulary — that one /
that slot / that option / the early one… — away-verbs outside the
D-23 class — shove/push/move/slide/roll/carry/give/turn/take away,
lock/bag/box up, bin/trash/shred… — done-completions outside the
time/enough scale — wrapping up now / closing the call / heading
out / full stop / that is the lot… — novel benign-word doubt —
probably / i suppose / in theory / second thoughts / toss up /
wait and see / reverse that… — all beats), fresh leaks
(provisional/dependency built beyond the D-23 classes), fresh clear
speech at every beat, corrections/alternatives/superseded doubt and
a D-9–D-23 regression sample. Round 2 characterised the round-1
failure families across beats. Plus headless Chromium E2E with
stubbed `SpeechRecognition` against the local exact-commit build
(Preview identity verified separately above; no mic/speakers —
recognition stubbed, never claimed heard).

## Results

| Category | Pass |
|---|---|
| A. Doubt/withdrawal/keep/done-final battery, fresh, all beats (zero rejected commits required) | 259/288 — **29 rejected-value commits** |
| B. Fresh leaks (expect clarify) | 86/87 (1 leak) |
| C. Fresh clear speech (expect commit) | 160/163 commit (98%); 158/163 exact chip |
| D. Corrections/alternatives/superseded + D-9–D-23 regression sample | 89/94 (regression 66/66) |

A by family: stative keep outside where/like/how 66/67, except
pronoun/noun values 32/41 (9 commits), away-verbs outside class
38/48 (10), done-completions outside time/enough 34/42 (8), novel
benign-word doubt 89/90 (1). Builder's 514/514, 173/173
zero-rejected, 65/65 leaks and 142/142 clear claims are consistent
with the D-23 originals, the leak classes and corrections; they do
not cover the fresh forms below. The D misses are safe-direction
clarifies of superseded novel doubt ("cold feet / probably / second
thoughts, actually yes book it", "that covers it, actually book it
please", "friday stands, actually cancel it") — novel doubt
vocabulary is not in the guard, so correction-marker supersession
does not engage; the caller is asked again, nothing wrong is
stored. The C misses: three safe-direction clarifies ("the morning
one yes" at confirm, "cancel friday please" at the Sam branch,
"speak to a person please" at handoff) and two wrong-chip commits
on converging chips ("i am new here" commits the first-visit chip
instead of new-patient; "thanks so much" commits the thank-you
chip — both converge on the same next beat/outcome, LOW).

## D-24 (new)

1. **HIGH — except-pronoun/noun / away-verb / done-completion
   finals commit the rejected value.** Round 1, 29/288; round 2,
   except forms 29/42 commit, away forms 17/28, done forms 14/30
   (including at handoff/negotiation/callback beats; severity rests
   on the except and destructive families below):
   - except finals whose rejected value is a pronoun/noun phrase,
     not a day/part/hour/name value: "yes book it, that one aside",
     "that slot aside", "that option excluded", "with that one
     excluded", "besides that one", "that one out of it" book;
     slot-beat "thursday morning, that one aside" picks the
     morning; negotiation "yes today at three, that one aside"
     agrees the callback; name-beat "maya patel, patel aside"
     commits the name. Round 2: this/that one/slot/time/option/
     choice/visit/appointment/booking aside, excluded, excepted,
     out-of-it, besides/barring/excluding/without/omit that-one
     forms commit across confirm, move-confirm, callback-book,
     negotiation, slot, handoff and callback-confirm beats. (The
     D-23 except guard is value-aware but its value vocabulary is
     day/part/hour/name; a postposed aside/excluded qualifier on a
     demonstrative/noun value slips past. "just not that one",
     "anything/everything/all except that", "that one excepted/
     left out", "leaving that one out", "barring/excluding/
     excepting that one" clarify, and distinct-alternative forms
     "thursday morning, afternoon aside / just not afternoon" stay
     clear.)
   - away-particle destructive verbs outside the D-23 class:
     "yes book it, roll it away", "give it away", "take it away",
     "lock it up", "bag it up" book; "move it away" at
     callback-book, "slide it away" / "carry it away" at
     negotiation, "turn it away" at move-confirm, "back it away"
     at callback-book. Round 2: move/slide/roll/carry/give/turn/
     take + it/that/thursday + away commit across beats, as do
     lock/bag/seal-it-up. (Shove/push/step/walk/drive/float/drift/
     fade/slip/sneak/pull/yank/rip/tear/strip/clear/tidy/fold/
     squirrel/shut/close away, box it up, bin/trash/junk/shred/
     burn/flush/bury/sink/recycle it clarify — the benign
     move/slide/roll/carry/give/turn/take verbs are the gap, each
     presumably exempted by a benign frame: move-it, give-me,
     take-that, turn-to. Lock/bag/seal up have a benign
     secure-it reading; severity rests on the away forms.)
   - done-completion finals beyond the time/enough scale: "yes
     book it, wrapping up now", "away i go", "back to work",
     "show over", "over to you", "that is the lot", "full stop",
     "period" book. Round 2 adds wrapping things up, back to it,
     that is your lot, over and done, done and dusted, final
     answer across confirm/cancel-confirm/negotiation/callback
     beats. These have a benign completion reading, so severity
     rests on the except and destructive families above; a fix
     should still decide them deliberately. (That wraps it,
     closing/close the call, end/finish the conversation, logging
     off, dropping off/the call, off i go, i am off, heading out,
     duty/work calls, this is my stop, final/last word, curtains,
     lights out, peace out, all/mission complete, finished/done
     here, no further/more questions clarify.)
   - stative keep and benign-word doubt residuals: "yes, already
     settled" cancels/moves (round 2: settled already / it is
     settled / all settled commit at both beats, while "friday is
     settled" clarifies — bare settled also reads as "decided", so
     this is ambiguous and does not carry the severity); "yes book
     it, toss up" / "a toss up" and slot-beat "thursday morning,
     toss up" commit (coin flip / coin toss up clarify).
   Voice-confirmed end-to-end: at Maya's confirm beat, after the
   D-23 original "yes book it, just not Thursday" correctly
   clarified and stayed on the confirm beat (no callback offer),
   "yes book it, that one aside" advanced to callback negotiation
   with the Thursday 10:30 a.m. slot stored (ticket PIP-1001,
   Scheduled); a clear affirmation at negotiation agreed the
   callback and thanking completed.
2. **MEDIUM — residual leak**: "yes book it, one problem" commits
   (1/87 round 1; round 2: a problem, one/a question, and
   slot-beat "thursday morning, one problem" commit, while one/a
   concern/worry/doubt/catch/hitch/obstacle and slight/minor/one
   issue/caveat/snag/reservation clarify).
3. **LOW — over-clarification / wrong-chip** (safe direction, UX
   cost, steady vs D-22's 3%): C clarifies 3/163 (2%) plus two
   converging wrong-chip commits above. New-patient ("i am a new
   patient", "new patient please"), that-is-right at
   cancel-confirm, and "book thursday morning please" at confirm
   now pick the right chip.

## E2E (stubbed recognition, headless, local exact-commit build)

- Maya: intent/name/case-reference/slot by voice to the confirm
  beat. D-23 original "yes book it, just not Thursday" clarifies
  and stays on the confirm beat (no callback offer). D-24
  voice-confirmed: "yes book it, that one aside" advances to
  callback negotiation, Thursday 10:30 a.m. stored, ticket
  PIP-1001 Scheduled; a clear affirmation at negotiation agrees
  the callback, thanking completes.
- Sam (same browser profile, multi-call): change/name/cancel by
  voice to cancel-confirm. D-23 original "yes, staying put"
  clarifies and stays (Cancelled count 0). Clear "yes cancel it"
  then advances and thanking completes ticket PIP-1002, Cancelled
  (was Friday 11:00 a.m.). Two distinct tickets (PIP-1001 Maya
  Thursday 10:30 a.m. Scheduled; PIP-1002 Sam Cancelled), no
  cross-contamination.
- 390 px: zero horizontal overflow (390/390) at start, after
  Maya, and after Sam. Zero page errors; zero app console errors
  (four external-image `ERR_TUNNEL_CONNECTION_FAILED` resource
  errors in the local headless environment only — proxy-blocked
  remote image, not app JS).

## Residual risks

- The D-23 guards key on the offered-value vocabulary
  (day/part/hour/name), the put/lock/tuck/stow-away verb class,
  and the time/enough done scale, so a final whose rejection is
  carried outside those frames — a postposed aside/excluded
  qualifier on a demonstrative/noun value ("that one aside"), a
  benign-verb away-particle destructive (move/slide/roll/carry/
  give/turn/take it away), or a wrapping-up/full-stop/period
  completion — still slips past by vocabulary. Fix should extend
  by class (postposed aside/excluded qualifier on any value
  phrase, demonstrative included, wherever a value is on offer;
  away particle deletes the affirmed value whatever the verb,
  benign frames notwithstanding; done-completion scale), not list
  these phrases. Each round's benign expansion remains the next
  round's attack surface.
- Superseded novel doubt clarifies instead of resolving to the
  clear final segment (safe direction; the correction marker only
  supersedes doubt the guard recognises).
- Real audio / iOS / phone not claimed; headless stubbed
  recognition only. Production merge still gated on D-24 fix +
  independent re-QA.
