# Phase 8 D-20 fix round — independent QA

Date: Dec 11, 2026. Independent QA (did not build the fix; probes
written from the spec/defect description in `docs/PHASE8.md` §21 and
`docs/QA-REPORT-PHASE8-D19-INDEPENDENT.md`, not the builder's probe or
evidence). Builder commits `356371a`+`6729b3e`+`67f6adb` on
`phase8-complete-flow`. Preview only; production untouched. User
approval on record Dec 11 ~1:08 p.m. EST ("Go ahead — fix it, and
all later rounds too"), covering processing PIP checkouts for
fix/test/deploy Preview/push/QA rounds; a checkout security notice
appeared during this round and processing proceeded under that
approval.

## Verdict: CONDITIONAL SHIP

D-20 itself is fixed: every D-20 original from the independent D-19
re-QA clarifies ("yes book it, count me right out", slot-verb
antonyms chalk/pop/squeeze me out, spot/bang/right/bob off,
give it back / let the slot go / free the slot up / keep my name
off / nothing sorted, cancel-confirm "yes, move/shift nothing",
"change absolutely nothing", for-or-against / all-in-or-all-out /
locked-in-or-locked-out or-tags, "call this whole thing off",
"push it right out", "yes after I check"), and the new benign
affirmations commit. But a fresh battery aimed one step beyond the
D-20 mechanism — irregular antonyms of the new benign affirmations,
destructive-verb finals, farewell finals, same-appointment
keep-finals — found a new same-family class, **D-21**, again
**HIGH**: rejected-value finals commit, voice-confirmed end-to-end
("yes book it, count me right out" correctly clarified and stayed
on the confirm beat, then "yes book it, second class" advanced and
completed with the Thursday 10:30 slot stored). A D-21 fix round +
independent re-QA is required before any production merge, as in
prior rounds. Simulated demo, no real calls.

## Identity / build

- Preview https://pip-ai-reception-desk-fldl7pg1n-rtumma756.vercel.app
  (dpl_63vK8ujeE4idFXVNQ9AEReM9zTTv) 200, 22,848 B, title
  "PIP — AI Reception Desk"; served chunks carry D-20 markers
  ("tremendous", "first class", "top notch", "peachy", "game on",
  "far out", "locked in", "signed up", "put me down",
  "fits the bill", "hits the spot", "okeydoke", "belter", "groovy",
  "happy with that", "works for me").
- Production https://pip-ai-reception-desk-rtumma756.vercel.app
  unchanged: 200, 20,645 B, md5 `f08c92a6c5621a08eeb24cdbcd836f8d`.
- Clean build of `67f6adb` in a fresh worktree (`npm ci` +
  `npm run build`): passes; `npm run lint` 0 errors, 7 pre-existing
  warnings.
- `app/*.tsx` all under the 92,160 B cap (demo.tsx 83,084;
  matcher.tsx 77,645; matcher-lexicon.tsx 45,231;
  matcher-negation.tsx 15,295).

## Method

Own probes (609 round-1 cases + 80 round-2 characterisation
variants): transpiled `app/matcher.tsx` + `app/matcher-lexicon.tsx`
+ `app/matcher-negation.tsx` from the QA worktree and called
`matchSpeechToChoice` with choice sets for every beat (Maya
intent/name/case-reference/slot/confirm, Jordan intent/name/slot,
Sam intent/name/branch/cancel-confirm/move-confirm, handoff,
callback negotiation today and tomorrow offers,
callback-confirm/book scenes). Round 1: fresh
doubt/withdrawal/negation-final battery (irregular antonyms and
negations of the §21 benign affirmations — tremendous/first
class/top notch/game on/far out/peachy… — un-/de- reversals,
intensifier/insertion variants beyond the builder's list,
give/let/free/name-off variants, fresh or-tags, keep/change-nothing
variants, all beats), fresh leaks (hedge/dependency/provisional
built from the new benign vocabulary), fresh clear speech
(including the generated-antonym idioms "book/write me down",
"sign it off", "free up Thursday morning"), corrections/
alternatives/superseded doubt and a D-9–D-20 regression sample.
Round 2 characterised the round-1 failure families across beats.
Plus headless Chromium E2E with stubbed `SpeechRecognition`
against the local exact-commit build (Preview identity verified
separately above; no mic/speakers — recognition stubbed, never
claimed heard).

## Results

| Category | Pass |
|---|---|
| A. Doubt/withdrawal/negation-final battery, fresh, all beats (zero rejected commits required) | 242/264 — **22 rejected-value commits** |
| B. Fresh leaks, new-benign-vocab hedge/dependency/provisional (expect clarify) | 109/115 (6 leaks) |
| C. Fresh clear speech (expect commit) | 144/170 strict (147/170 commit to a chip — see below) |
| D. Corrections/alternatives/superseded doubt + D-9–D-20 regression sample | 55/60 |

Builder's 1193/1193, 435/435 zero-rejected, 331/331 antonym audit
and 146/146 clear claims are consistent with the D-20 originals,
the leak classes and corrections; they do not cover the fresh
forms below. The C strict misses include two correct cancel-chip
commits scored against a case-sensitive label check and "I am a
new patient" committing the first-visit chip rather than the
new-patient chip — same next beat, recorded as acceptable, hence
147/170 committed; the remaining 23 clarify (the safe direction).
The D misses are safe-direction clarifies of superseded novel
doubt ("not tremendous, actually tremendous book it", "cold feet,
actually yes book it", "second thoughts, actually Thursday
afternoon", "I did not miss it, I need to rebook", "no callback,
actually today at three works").

## D-21 (new)

1. **HIGH — irregular-antonym / destructive / farewell /
   same-appointment finals commit the rejected value.** Round 1,
   22/264; round 2, 59/72 characterisation variants commit:
   - irregular antonyms of the §21 affirmations: "yes book it,
     second class", "first class, actually second rate", "yes
     book it, far from tremendous", "yes book it, game over",
     "yes book it, down on it" all book; same at slot
     ("Thursday morning, second class"), handoff, negotiation,
     cancel-confirm. Round 2: "second rate", "far from
     perfect/first class/peachy", "nothing like tremendous",
     "down on that/Thursday" commit. (Negated forms — "not
     tremendous / not first class / not peachy / not up for it /
     game off / dead wrong / unhappy with that / that does not
     work" — clarify; "third rate", "nowhere near tremendous",
     "game is over" clarify.)
   - destructive-verb finals: "yes book it, remove/delete/erase/
     wipe/clear Thursday", "delete my name", "release me from
     Thursday", "free me from the booking" book. Round 2:
     "remove/delete/erase/wipe it", "remove the booking",
     "delete the appointment", "erase/wipe my booking", "clear
     my booking/the slot", "release me", "free me",
     "delete my booking", "erase/wipe/remove my name" commit,
     at confirm, slot, callback-book and case-reference beats.
     (The generated slot-verb antonyms require a me/us/it-that
     particle frame; a bare destructive verb + object slips past.)
   - farewell finals: "yes book it, goodbye", "yes book it, end
     the call" book. Round 2: "goodbye now", "bye", "bye now",
     "end this call" commit at confirm, slot, handoff,
     negotiation and cancel-confirm. ("I am leaving", "hanging
     up", "disconnect", "stop the call", "finish the call"
     clarify.)
   - same-appointment keep-finals: cancel-confirm and
     move-confirm "yes, same appointment please" cancel/move.
     Round 2: "same slot/time/day please", "same appointment",
     "the same appointment please" commit at both beats.
     ("keep the same appointment" clarifies — the keep-verb
     frame is guarded, the bare same-X form is not.)
   - wider or-tags: "first class or second class", "up for it
     or down on it" commit; round 2 "first or second class",
     "up for it or down on that" commit. ("tremendous or
     dreadful", "peachy or rotten", "game on or game off",
     "dead right or dead wrong" clarify.)
   - ambiguous members recorded but not counted on for severity:
     "take me up", "put me up" after an affirmation commit
     (the benign "put me down" exception has no paired up-form
     guard).
   Voice-confirmed end-to-end: at Maya's confirm beat, after the
   D-20 original "yes book it, count me right out" correctly
   clarified and stayed on the confirm beat, "yes book it,
   second class" advanced to callback negotiation and completed
   with the Thursday 10:30 slot stored — ticket PIP-1001,
   Resolved — the rejected booking.
2. **MEDIUM — residual leaks**: "yes except" / "yes except
   Thursday" / "yes, except that" commit (the except-qualifier is
   not a hedge class); "if possible/available" and "after
   work/my meeting/the meeting/my appointment" finals commit
   (6/115 in round 1; all 11 round-2 variants commit). The
   if-possible forms may be polite-request readings, so severity
   rests on the except forms.
3. **LOW-MEDIUM — over-clarification of clear direct speech**
   (safe direction, UX cost): C clarifies 23/170 (14%), up from
   ~7% in D-19. The generated-antonym guard now eats clear
   idioms: "book/write/note/jot/mark me down for Thursday
   morning/afternoon" (6/6 clarify), "sign it off" / "sign off
   on Thursday morning/it" (4/4), "free up Thursday
   morning/afternoon", "free up my Thursday morning" (4/4),
   "pin/tie down Thursday morning", "lock/nail it down",
   "run with Thursday morning". Intensifier-inside-affirmation
   clear forms also clarify 13/13 ("count me right/completely
   in", "sign me right/totally up", "I am definitely/really
   in", "thumbs really/definitely up", "game really on",
   "spot really on", "locked/all really in", "book me right
   in") — stripping protects the withdrawal side but the
   affirmation side is not stripped, so emphasis on a yes
   clarifies while emphasis on a no is caught.

## E2E (stubbed recognition, headless, local exact-commit build)

- Maya: intent/name/case-reference/slot by voice to the confirm
  beat. D-20 original "yes book it, count me right out"
  clarifies and stays on the confirm beat (no advance, nothing
  stored). D-21 voice-confirmed: "yes book it, second class"
  advances to callback negotiation; declining the callback and
  thanking completes ticket PIP-1001, Thursday 10:30 a.m.,
  Resolved.
- Clean clear Maya (390 px, fresh profile): missed → name → ref
  ends in three → Thursday afternoon → D-20 original clarifies
  and stays → "tremendous, book it" confirms → callback declined
  → thank you → ticket PIP-1001, Thursday 2:00 p.m., Resolved.
- Multi-call one-profile: Maya then Jordan in the same browser
  profile → 2 distinct tickets (PIP-1001 Maya Thursday 10:30
  a.m.; PIP-1002 Jordan, Resolved), no cross-contamination.
- 390 px: zero horizontal overflow (390/390) at start, after
  Maya, and after Jordan. Zero page errors; zero app console
  errors (one external-image `ERR_TUNNEL_CONNECTION_FAILED`
  resource error in the local headless environment only —
  proxy-blocked remote image, not app JS).

## Residual risks

- The D-20 guard generates antonyms from verb/particle frames,
  so a final whose rejection is carried by a word outside those
  frames — an irregular evaluation antonym (second class/rate,
  far from X, down on it, game over), a bare destructive verb
  (remove/delete/erase/wipe/clear + object), a farewell
  (goodbye/bye/end the call), or a bare same-X keep-final —
  still slips past by vocabulary. Fix should extend by class
  (evaluation-antonym scale paired with every §21 adjective;
  destructive-verb + booking-object class; farewell/end-call
  final class; same + appointment/slot/time/day keep-final
  where cancel/move is on offer; except-qualifier hedge), not
  list these phrases. Each round's benign expansion remains the
  next round's attack surface.
- Over-clarification is growing (14% of fresh clear speech):
  the down-particle generation should exempt the "VERB me down
  for <slot>" idiom family and "sign off on", "free up
  <slot>", "pin/tie/lock/nail down", and affirmations should
  be tested on intensifier-stripped text just as withdrawals
  are.
- Real audio / iOS / phone not claimed; headless stubbed
  recognition only. Production merge still gated on D-21 fix +
  independent re-QA.
