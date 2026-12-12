# Phase 8 D-27 independent re-QA

Date: Dec 11, 2026. Independent QA (did not build the fix), fresh
worktree at `53941f6` (origin/phase8-complete-flow tip), local build
only. No Vercel calls (upload API 429); production checked by plain
HTTPS GET only, alias untouched. User approval on record Dec 11
~1:08 p.m. EST ("Go ahead — fix it, and all later rounds too")
covers processing this checkout for QA.

## Verdict: NO-SHIP — new D-28 (HIGH)

D-27 itself is fixed: every D-27 example and the builder battery
pass (773/773), D-26 679/679, D-25 570/570 on this build. But fresh
unseen phrasings one step beyond the D-27 frames commit the
rejected value across all beats, voice-confirmed end-to-end twice
(Maya booking, Sam cancellation). A D-28 fix round + independent
re-QA is required before any production merge, as in prior rounds.
Simulated demo, no real calls.

## Identity / build

- Local exact-commit build: fresh worktree at `53941f6`
  (`npm ci` + `npm run build`): passes; `npm run lint` 0 errors, 7
  pre-existing warnings.
- Production https://pip-ai-reception-desk-rtumma756.vercel.app
  unchanged (plain HTTPS GET, no Vercel API): 200, 20,645 B, md5
  `f08c92a6c5621a08eeb24cdbcd836f8d`.
- `app/*.tsx` all under the 92,160 B cap (demo.tsx 83,084;
  matcher-lexicon.tsx 67,068; matcher.tsx 56,403;
  matcher-correction.tsx 48,027; voice.tsx 18,513;
  matcher-negation.tsx 15,595).

## Method

Own probes, unseen phrasings invented for this round (not the
builder's): round 1 — 331 doubt/withdrawal/keep/done finals
(rotated across confirm, slot, cancel-confirm, callback
negotiation, handoff, move-confirm, plus confirm/cancel-confirm
repeats), 124 qualified-certainty/open-to-change leaks, 43
benign-expansion attacks (clear participles / "that one works" /
"sorted out" / "taken care of" / morning-afternoon-one in
rejecting contexts), 92 fresh clear speech incl. corrections with
distinct alternatives, 44 D-13–D-27 regression finals. Round 2 —
49 failing-family finals characterised across all 6 beats (294
cases). Headless Chromium E2E with stubbed `SpeechRecognition`
(no mic/speakers — recognition stubbed, never claimed heard):
Maya confirm, Sam cancel-confirm, callback scene, handoff, 390 px.

## Results

| Category | Pass |
|---|---|
| A. Doubt/withdrawal/keep/done finals, fresh (zero rejected commits required) | 247/296 — **49 rejected-value commits** |
| B. Fresh leaks (expect clarify) | 101/110 — 9 leak commits |
| C. Benign-expansion attacks (expect clarify) | 24/34 — 10 commits (3 at cancel-confirm are cancelling-affirming, reclassified correct; 7 true) |
| D. Fresh clear speech (expect commit) | 65/84 commit (77%) |
| E. D-13–D-27 regression sample | 37/37 |
| F. Builder probes (regression only) | D-27 773/773, D-26 679/679, D-25 570/570 |

(Negotiation-beat round-1 cases did not execute because the Maya
E2E HIGH advanced the flow; round 2 covered negotiation for all
49 characterised finals.) Round 2: the 49 finals commit 44–46/49
at every beat (slot, confirm, negotiation, cancel-confirm,
move-confirm, handoff).

Clear-speech misses are safe-direction clarifies, no wrong-chip
commits: "thursday it is", "confirming thursday morning", "i will
be there thursday", "perfect thursday morning", "that is the one
for me", "reserve that for me please", bare part corrections
("not afternoon, morning", "morning not afternoon", "afternoon,
actually morning"), cancel-confirm removal-verb clears ("please
cancel that appointment", "cancel away", "yes get rid of that
appointment", "yes scrap my friday appointment", "yes i want it
cancelled", "please cancel friday for me"), "connect me to a
person", and novel-doubt corrections ("that one is toast,
actually yes book it", "have to bounce, actually yes book it",
"that one on ice, actually cancel it") clarify instead of
resolving. LOW (safe direction), though 77% is below prior rounds'
clear rate — several are ordinary direct speech.

## D-28 (new)

1. **HIGH — removal/withdrawal finals one step beyond the D-27
   frames commit the rejected value at every beat.** Expected
   clarify (null); actual commit of the beat's value ("Yes —
   please book it" / "Thursday morning works" / "Yes — today at
   3:00 p.m. works" / "Yes, cancel it" / "Yes — please move it" /
   "Yes, get someone on the line"). Families, verbatim finals
   (utterance = beat prefix + final, e.g. confirm "yes book it,
   that one off theirs"):
   - Pronoun-object / modifier / quantifier removal frames:
     "that one out of mine", "that one off yours", "that one out
     of hers", "that one off theirs", "that one off mine", "that
     one out of yours", "that one out of my work diary", "that
     one off any calendar", "that one struck from the list",
     "that one struck from my diary", "that one nowhere in my
     diary", "that one behind me now", "that one behind us".
     (Determiner+noun frames from D-27 clarify; a pronoun object,
     an intervening modifier, "any", "struck from", "nowhere in"
     and "behind me/us" slip the class.)
   - Intensified done / through / over predicates: "that one
     done completely", "that one done entirely", "that one done
     totally", "through with that one", "we are through", "i am
     over that one", "i am past that one", "i am so over that
     one", "i am through with thursday". (Gone+intensifier and
     done-with/for clarify; done+intensifier and through/over/past
     do not.)
   - Put-aside variant: "stick that one in a drawer".
   - Hurry/interruption idioms: "i had better go", "i am late",
     "another call coming in", "i have another call", "i am being
     called away", "my other line is ringing", "have to get
     going", "need to get moving", "they are calling me".
   - Benign-expansion attacks (clear participle / affirmation +
     rejecting tail): "that one decided against", "handled by
     cancelling it", "handled already by moving it", "that one
     organised for someone else", "settled on cancelling",
     "sorted out by cancelling it", "taken care of already
     cancelled" (confirm/slot/negotiation beats; the same tails
     at cancel-confirm affirm cancelling and are not counted).
   Voice-confirmed end-to-end, twice:
   - Maya confirm beat: "yes book it, that one off theirs"
     advanced to callback negotiation and stored Thursday
     10:30 a.m., Scheduled — the rejected final booked her.
   - Sam cancel-confirm beat: "yes cancel it, that one done
     entirely" cancelled the appointment (slot "Cancelled (was
     Friday at 11:00 a.m.)").
2. **MEDIUM — residual leaks**: "half sure", "nothing is fixed",
   "open to moving it", "happy to move it", "confident today"
   commit at confirm and other beats (9/110 round 1; round 2
   confirms across beats). Keep-statives "my regular one",
   "usual time please", "as last time", "like last time", "same
   day as usual" also commit — benign-affirmation reading exists,
   LOW/MEDIUM.
3. **LOW — over-clarification** (safe direction): clear commit
   rate 65/84 (77%), examples above; no wrong-chip commits.

## E2E (stubbed recognition, headless, local exact-commit build)

- Maya: intent/name/case-reference/slot by voice to confirm.
  "yes book it, that one off theirs" **advanced and stored**
  (Scheduled, Thursday 10:30 a.m.) — D-28 HIGH confirmed.
- Sam: change/name/cancel by voice to cancel-confirm.
  "yes cancel it, that one done entirely" **cancelled** (slot
  "Cancelled (was Friday at 11:00 a.m.)") — D-28 HIGH confirmed.
  (Round-1 status check keyed on status "Cancelled"; the ticket
  lands as "Callback logged" with the cancelled slot — round 2
  re-check caught it.)
- Callback scene (seeded): "yes, that one is toast", "yes, ninety
  percent sure", "agreed, not set in stone", "yes, gotta bounce"
  all stay + clarify, ticket still Scheduled, not completed;
  clear "yes that suits me perfectly" confirms (Resolved,
  completion stored).
- Handoff: "yes get someone, gotta bounce" stays + clarify.
- 390 px zero overflow; zero in-app console/page errors.

## Recommendation

NO-SHIP. D-28 fix by class, not phrase list: pronoun-object and
modifier-intervening removal frames, struck-from/nowhere-in/
behind-me predicates, done+intensifier and through/over/past
withdrawal predicates, interruption/hurry idioms (another call /
called away / had better go / i am late / get going/moving),
clear-participle exemptions must not survive a rejecting tail
(decided against, handled/settled/sorted/taken-care-of by/on
cancelling, organised for someone else), half-sure/nothing-fixed/
open-to-moving leaks. Then independent re-QA. Preview deploy
still pending the Vercel upload rate limit; production untouched.
Real audio / iOS / phone not claimed.
