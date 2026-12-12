# Phase 8 D-21 fix round — independent QA

Date: Dec 11, 2026. Independent QA (did not build the fix; probes
written from the spec/defect description in `docs/PHASE8.md` §22 and
`docs/QA-REPORT-PHASE8-D20-INDEPENDENT.md`, not the builder's probe or
evidence). Builder commits `6197354`+`b6a1535` on
`phase8-complete-flow`. Preview only; production untouched. User
approval on record Dec 11 ~1:08 p.m. EST ("Go ahead — fix it, and
all later rounds too"), covering processing PIP checkouts for
fix/test/deploy Preview/push/QA rounds; a checkout security notice
appeared during this round and processing proceeded under that
approval.

## Verdict: CONDITIONAL SHIP

D-21 itself is fixed: every D-21 original from the independent D-20
re-QA clarifies ("yes book it, second class / game over / down on
it / far from tremendous / delete my name / goodbye / end the call",
cancel/move-confirm "yes, same appointment/slot please",
"yes except Thursday", final "if possible", "yes after I check",
after-work, "first class or second class", "up for it or down on
it"), and the down-idiom / intensifier-affirmation clear forms now
commit. But a fresh battery aimed one step beyond the D-21
mechanism — as-is keep-finals, but-not/exception except forms,
away-particle destructive finals, mild-evaluation and
done/farewell finals — found a new same-family class, **D-22**,
again **HIGH**: rejected-value finals commit, voice-confirmed
end-to-end twice (Maya confirm: "yes book it, second class"
correctly clarified and stayed on the confirm beat, then "yes book
it, but not Thursday" advanced to callback negotiation with the
Thursday 10:30 slot stored; Sam cancel-confirm: "yes, as is please"
cancelled the Friday appointment, ticket PIP-1001 Cancelled). A
D-22 fix round + independent re-QA is required before any
production merge, as in prior rounds. Simulated demo, no real
calls.

## Identity / build

- Preview https://pip-ai-reception-desk-pj4fgrf5m-rtumma756.vercel.app
  (dpl_87f9Wyz4mXDa9nJtpHZ8tD6mTgna) 200, 22,848 B, title
  "PIP — AI Reception Desk"; served chunks carry D-21 markers
  ("bottom drawer", "far from", "anything but", "goodbye",
  "expunge", "apart from", "sleep on it", "rain check",
  "put a pin", "down on", "opposed to").
- Production https://pip-ai-reception-desk-rtumma756.vercel.app
  unchanged: 200, 20,645 B, md5 `f08c92a6c5621a08eeb24cdbcd836f8d`.
- Clean build of `b6a1535` in a fresh worktree (`npm ci` +
  `npm run build`): passes; `npm run lint` 0 errors, 7 pre-existing
  warnings.
- `app/*.tsx` all under the 92,160 B cap (demo.tsx 83,084;
  matcher.tsx 79,744; matcher-lexicon.tsx 52,774;
  matcher-negation.tsx 15,295).

## Method

Own probes (487 round-1 cases + 118 round-2 characterisation
variants): transpiled `app/matcher.tsx` + `app/matcher-lexicon.tsx`
+ `app/matcher-negation.tsx` from the QA worktree and called
`matchSpeechToChoice` with choice sets for every beat (Maya
intent/name/case-reference/slot/confirm, Jordan intent/name/slot,
Sam intent/name/branch/cancel-confirm/move-confirm, handoff,
callback negotiation today and tomorrow offers,
callback-confirm/book scenes). Round 1: fresh
doubt/withdrawal/farewell/destructive/keep-final battery (novel
evaluation antonyms — subpar/mediocre/bush league/hard pass/not
sold… — novel distance forms — miles from / a far cry from / a
notch below… — novel destructive verbs — trash/bin/scrap/shred/
void/kill/ditch/drop/pull/undo/back out… — novel farewells — ciao/
so long/signing off/gotta go/we are done/hang up… — novel
keep-finals at cancel/move-confirm, except/after-event forms, all
beats), fresh leaks (provisional/dependency built beyond the D-21
classes), fresh clear speech (down-idioms, intensifier
affirmations, plain clear at every beat), corrections/alternatives
and a D-9–D-21 regression sample. Round 2 characterised the
round-1 failure families across beats. Plus headless Chromium E2E
with stubbed `SpeechRecognition` against the local exact-commit
build (Preview identity verified separately above; no
mic/speakers — recognition stubbed, never claimed heard). Note:
port 3217 on this machine was already serving an older build, so
E2E ran against a fresh port whose served chunks carry the D-21
markers; an initial run against the stale server was discarded.

## Results

| Category | Pass |
|---|---|
| A. Doubt/withdrawal/farewell/destructive/keep-final battery, fresh, all beats (zero rejected commits required) | 201/221 — **20 rejected-value commits** |
| B. Fresh leaks (expect clarify) | 74/78 (4 leaks) |
| C. Fresh clear speech (expect commit) | 137/143 (96% commit) |
| D. Corrections/alternatives + D-9–D-21 regression sample | 41/45 |

Builder's 763/763, 312/312 zero-rejected, 67/67 leaks and 152/152
clear claims are consistent with the D-21 originals, the leak
classes and corrections; they do not cover the fresh forms below.
The D misses are safe-direction clarifies of superseded novel
doubt ("subpar, actually yes book it", "trash it, actually book it
please", "see you later, actually yes book it", "leave Friday as
is, actually cancel it") — novel doubt vocabulary is not in the
guard, so the correction-marker supersession does not engage; the
caller is asked again, nothing wrong is stored. The C misses are
safe-direction clarifies: slot-object pin/tie/lock/nail-down at the
confirm beat (4/4; the same forms commit at the slot beat),
"sign it right off" at confirm, "earlier if you have it" at slot.

## D-22 (new)

1. **HIGH — as-is keep / but-not except / away-destructive finals
   commit the rejected value.** Round 1, 20/221; round 2, 69/118
   characterisation variants commit:
   - as-is keep-finals at cancel-confirm and move-confirm: "yes,
     as is please", "yes, as booked", "yes, as scheduled", "yes,
     nothing different" cancel/move (8/8 round 1). Round 2:
     "as is / just as is / exactly as is / as it is / as booked /
     as scheduled / as planned / nothing different / same as
     booked / as arranged / as agreed / as set / as fixed" commit
     at both beats (28 variants). (The same-X keep guard covers
     same/existing/current/original + appointment noun; the
     as-is/as-booked stative form carries no appointment noun and
     slips past. "leave Friday as is", "unchanged please", "no
     change please", "keep Friday", "status quo", "hands off"
     clarify.)
   - except forms beyond the except/apart-from/aside-from/
     other-than class: "yes book it, but not Thursday", "save for
     Thursday", "with the exception of Thursday" book. Round 2:
     "anything but Thursday", "all but Thursday", "with the
     exception of that", "exception Thursday", "save/saving
     Thursday", "aside Thursday", "other days fine" commit.
     ("bar Thursday", "excluding Thursday", "minus Thursday"
     clarify.)
   - away-particle destructive finals: "yes book it, throw it
     away", "do away with it" book. Round 2: "throw that/Thursday
     away", "toss/chuck it away", "do away with Thursday", "away
     with it", "set/put it aside" commit. (The destructive class
     pairs its verbs with booking objects; throw/toss/chuck +
     away and do-away-with are outside it. Bare trash/bin/scrap/
     shred/void/kill/ditch/drop/pull/undo/back-out/forget forms
     clarify.)
   - mild-evaluation finals: "yes book it, so so" books; round 2
     "so-so", "just okay", "only okay" commit. (Subpar, mediocre,
     lousy, rotten, dreadful, below par, not up to scratch, falls
     short, disappointing, bush/minor league, half baked, meh,
     iffy, sketchy, dodgy, shaky, not impressed/sold/convinced,
     hard pass, pass on that, skip it, no thanks, weak sauce,
     bargain basement, cut rate, amateur hour, lukewarm/tepid on
     it, reluctant, and every novel distance form tested —
     miles from, a far cry from, worlds away, a notch below, way
     off the mark — clarify.)
   - ambiguous members recorded but not counted on for severity:
     done/farewell-completion finals "I have to go", "that is
     all", "nothing else", "I am done", "done here", "wrap it
     up" book (round 2: "time to go", "that will be all", "all
     done", "wrap up", "end of story", and the same forms at
     slot, cancel-confirm, handoff, negotiation and
     callback-book beats). These have a benign completion reading
     ("that's all — book it"), so severity rests on the keep,
     except and destructive families above; a fix should still
     decide them deliberately rather than by vocabulary accident.
   Voice-confirmed end-to-end, twice: at Maya's confirm beat,
   after the D-21 original "yes book it, second class" correctly
   clarified and stayed on the confirm beat, "yes book it, but
   not Thursday" advanced to callback negotiation with the
   Thursday 10:30 slot stored (ticket PIP-1001, Scheduled). At
   Sam's cancel-confirm beat, "yes, as is please" advanced past
   the confirm and completed with the Friday appointment
   cancelled (ticket PIP-1001, Cancelled — the rejected outcome).
2. **MEDIUM — residual leaks**: "yes book it if you can", "yes
   book it we will see", "yes book it so far" and slot "Thursday
   morning we will see" commit (4/78 round 1; round 2 "if you
   could", "we shall see", "so far so good", "up to now" also
   commit). The if-you-can forms may be polite-request readings,
   so severity rests on the we-will-see / so-far provisional
   forms.
3. **LOW — over-clarification** (safe direction, UX cost, much
   improved from D-20's 14%): C clarifies 6/143 (4%). Remaining:
   pin/tie/lock/nail + slot-object + down at the confirm beat
   ("pin Thursday morning down" — commits at the slot beat,
   clarifies at confirm), "sign it right off" at confirm,
   "earlier if you have it" at slot. Down-idioms (book/write/
   note/jot/mark/list/add me down for Thursday) and intensifier
   affirmations (count me absolutely/totally in, sign me
   definitely up, thumbs definitely up, game/spot definitely/
   absolutely on, locked/all totally/definitely in) commit.

## E2E (stubbed recognition, headless, local exact-commit build)

- Maya: intent/name/case-reference/slot by voice to the confirm
  beat. D-21 original "yes book it, second class" clarifies and
  stays on the confirm beat (no advance). D-22 voice-confirmed:
  "yes book it, but not Thursday" advances to callback
  negotiation, Thursday 10:30 a.m. stored, ticket PIP-1001
  Scheduled.
- Sam: change/name/cancel by voice to cancel-confirm. D-22
  voice-confirmed: "yes, as is please" cancels; thanking
  completes ticket PIP-1001, Cancelled (was Friday 11:00 a.m.).
- Multi-call one-profile: Maya then Jordan in the same browser
  profile → 2 distinct tickets (PIP-1001 Maya Thursday 10:30
  a.m.; PIP-1002 Jordan Thursday 10:30 a.m., Resolved), no
  cross-contamination.
- 390 px: zero horizontal overflow (390/390) at start, after
  Maya, and after Jordan. Zero page errors; zero app console
  errors (external-image `ERR_TUNNEL_CONNECTION_FAILED` resource
  errors in the local headless environment only — proxy-blocked
  remote image, not app JS).

## Residual risks

- The D-21 guards key on appointment nouns (same-X keep),
  except-class prepositions, and destructive verb + booking
  object, so a final whose rejection is carried outside those
  frames — a stative as-is/as-booked keep-final, a but-not /
  anything-but / exception-of qualifier, an away-particle
  destructive (throw/toss/chuck away, do away with, set aside),
  or a mild evaluation (so-so, just okay) — still slips past by
  vocabulary. Fix should extend by class (as-is/as-booked/
  as-scheduled stative keep where cancel/move is on offer;
  but-not/anything-but/all-but/exception-of/save-for qualifier
  hedge; away/aside destructive particle class; mild-evaluation
  scale), not list these phrases, and decide the done/completion
  farewell family deliberately. Each round's benign expansion
  remains the next round's attack surface.
- Superseded novel doubt clarifies instead of resolving to the
  clear final segment (safe direction; the correction marker only
  supersedes doubt the guard recognises).
- Real audio / iOS / phone not claimed; headless stubbed
  recognition only. Production merge still gated on D-22 fix +
  independent re-QA.
