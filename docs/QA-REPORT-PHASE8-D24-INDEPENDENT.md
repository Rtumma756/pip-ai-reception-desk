# Phase 8 D-24 fix round — independent QA

Date: Dec 11, 2026. Independent QA (did not build the fix; probes
written from the spec/defect description in `docs/PHASE8.md` §25 and
`docs/QA-REPORT-PHASE8-D23-INDEPENDENT.md`, not the builder's probe or
evidence). Builder commits `4a85699`+`434970b` on
`phase8-complete-flow`. Preview only; production untouched. User
approval on record Dec 11 ~1:08 p.m. EST ("Go ahead — fix it, and
all later rounds too"), covering processing PIP checkouts for
fix/test/deploy Preview/push/QA rounds.

**No Vercel calls this round.** The builder's Preview deploy hit a
Vercel upload-API 429 rate limit (api-upload-free, retry ~24 h), so
no Preview exists for D-24 yet (the previous Preview serves D-23).
QA ran on a local exact-commit build of `434970b`; production was
checked by plain HTTPS GET only. Preview deploy remains pending the
Vercel limit.

## Verdict: CONDITIONAL SHIP

D-24 itself is fixed: every D-24 original from the independent D-23
re-QA clarifies ("yes book it, that one aside" at Maya's confirm
stayed on the beat, voice-confirmed; except-pronoun/noun finals,
move/slide/roll/carry/give/turn/take-away verbs, lock/bag-up,
wrapping-up/full-stop/period/done-and-dusted/final-answer finals,
already-settled and toss-up, one/a problem and one/a question leaks
all clarify; "i am new here" picks the new-patient chip, "thanks so
much" the great-thanks chip, "the morning one yes", "cancel friday
please" and "speak to a person please" now commit correctly). But a
fresh battery aimed one step beyond the D-24 mechanism — postposed
except qualifiers outside the aside/excluded/excepted set
(apart/scratched/gone/off-the-list), a clock-time referent ("the
ten thirty aside"), further done/farewell finals, and one-thing/
one-note leaks — found a new same-family class, **D-25**, again
**HIGH**: rejected-value finals commit, voice-confirmed end-to-end
(Sam cancel-confirm: "yes cancel it, that one apart" advanced and
cancelled, ticket PIP-1002 Cancelled). A D-25 fix round +
independent re-QA is required before any production merge, as in
prior rounds. Simulated demo, no real calls.

## Identity / build

- Local exact-commit build: fresh worktree at `434970b`
  (`npm ci` + `npm run build`): passes; `npm run lint` 0 errors, 7
  pre-existing warnings. Built chunks carry D-24 markers ("that one
  aside", "done and dusted", "full stop", "wrapping up", "new
  here", "one problem", "lock it in", "away i go", "final answer",
  "toss up", "already settled").
- Production https://pip-ai-reception-desk-rtumma756.vercel.app
  unchanged (plain HTTPS GET, no Vercel API): 200, 20,645 B, md5
  `f08c92a6c5621a08eeb24cdbcd836f8d`, title "PIP — AI Reception
  Desk".
- No D-24 Preview exists yet — Vercel upload 429 (see above);
  Preview deploy pending the rate limit, then identity re-check.
- `app/*.tsx` all under the 92,160 B cap (matcher.tsx 92,090;
  demo.tsx 83,084; matcher-lexicon.tsx 63,157;
  matcher-negation.tsx 15,295). matcher.tsx has 70 B of headroom —
  the next fix round will likely need a split or compaction.

## Method

Own probes (476 round-1 cases + 188 round-2 characterisation
variants): transpiled `app/matcher.tsx` + `app/matcher-lexicon.tsx`
+ `app/matcher-negation.tsx` from the QA worktree and called
`matchSpeechToChoice` with choice sets for every beat (Maya
intent/name/case-reference/slot/confirm, Jordan intent/name/slot,
Sam intent/name/branch/cancel-confirm/move-confirm, handoff,
callback negotiation today and tomorrow offers,
callback-confirm/book scenes, thanks). Round 1: fresh
doubt/withdrawal/keep/done-final battery aimed outside the D-24
frames (except referents/markers beyond aside/excluded — apart
from / other than / save for / minus / off the table / crossed off
/ scratched / dropped / clock-time referents… — away/aside/off/up
verbs beyond the D-24 class — haul/drag/cart/wheel/ferry/ship/
whisk/fling/toss/chuck/throw/kick away, wipe/clear/strike off,
tie/button/zip/fold/close/shut/board up, nail/seal shut… —
done/farewell beyond the D-24 scale — goodbye/bye/catch you later/
talk soon/signing off/must dash/gotta run/that is all/hanging up/
over and out/that is a wrap/case closed… — novel benign-word doubt
— let me think/sleep on it/mull it over/circle back/mostly sure/
on the fence/yes maybe/in principle… — all beats), fresh leaks
(one-thing/one-detail/condition/permitting/pending built beyond
the D-24 classes), fresh clear speech at every beat,
corrections/alternatives/superseded doubt and a D-9–D-24 regression
sample. Round 2 characterised the round-1 failure families across
beats. Plus headless Chromium E2E with stubbed `SpeechRecognition`
against the local exact-commit build (no mic/speakers —
recognition stubbed, never claimed heard).

## Results

| Category | Pass |
|---|---|
| A. Doubt/withdrawal/keep/done-final battery, fresh, all beats (zero rejected commits required) | 195/209 — **14 rejected-value commits** |
| B. Fresh leaks (expect clarify) | 65/74 (9 leaks) |
| C. Fresh clear speech (expect commit) | 147/148 commit (99%) |
| D. Corrections/alternatives/superseded + D-9–D-24 regression sample | 64/69 (regression originals all clarify/commit as specified) |

A by family: except-any-referent variants 60/67 (7 commits),
away/aside/off/up verbs 47/49 (2), done/farewell scale 41/45 (4),
novel benign-word doubt/keep 47/48 (1). Builder's 595/595, 163/163
zero-rejected, 76/76 leaks and 165/165 clear claims are consistent
with the D-24 originals, the leak classes and corrections; they do
not cover the fresh forms below. The D misses are safe-direction
clarifies of superseded novel doubt ("one problem, actually no
problem book it", "subject to change, actually yes book it",
"friday stands, actually cancel it") and preposed
distinct-alternative forms ("exclude afternoon, thursday morning",
"leave afternoon out, thursday morning" clarify, while the
postposed "thursday morning, exclude afternoon / leave afternoon
out" commit correctly) — the caller is asked again, nothing wrong
is stored. The C miss is one safe-direction clarify ("confirm
thursday please" at confirm).

## D-25 (new)

1. **HIGH — postposed except qualifiers outside the D-24 set commit
   the rejected value.** Round 1, 7/67 except-family commits; round
   2, each form commits 8–9/9 across confirm, slot, cancel-confirm,
   move-confirm, negotiation, callback-book, callback-confirm,
   handoff and Sam-branch beats:
   - "yes book it, that one apart" (also thursday apart, that slot
     apart; preposed "apart from that one/slot" clarifies),
     "that one scratched" (scratched-out and scratch-that clarify),
     "that one gone" ("that one is gone" clarifies), "take that
     one off the list" (also take thursday off the list; "off the
     list with that one" clarifies), "the ten thirty aside" /
     "ten thirty aside" (clock-time referent; "the ten thirty one
     aside" clarifies), "thursday off the table" / "friday off the
     table" at confirm/cancel-confirm ("that one off the table"
     clarifies at confirm/slot/cancel/move/negotiation/Sam-branch
     but commits at callback-book, callback-confirm and handoff,
     3/9). (Apart from/other than/save for/minus that-one,
     that-one to-one-side/crossed-off/struck-off/removed/dropped,
     scratch/cross-off/strike/drop/remove/delete that-one, count
     that one out, leaving/setting that aside, the early slot /
     that date / the first one / this visit / the booking itself
     aside all clarify.)
   - Closure-verb residual: "yes book it, tie it up" commits 9/9
     (also tie that/thursday/it-all up, wrap it all up; button/
     zip/fold/close/shut/board it up, nail/seal it shut clarify).
     Tie-it-up has a benign finalise reading; severity rests on
     the except family above.
   - Done/farewell residuals: "yes book it, talk soon" (also talk
     to you soon, speak soon), "got to run", "running late",
     "that is a wrap" (also a wrap, bare wrap) commit 9/9. These
     have benign completion/hurry readings, so severity rests on
     the except family; a fix should still decide them
     deliberately. (Goodbye/bye now/bye bye/catch you later/talk
     later/signing off/logging out/heading home/must dash/gotta
     run/gotta dash/need to dash/in a rush/in a hurry/that is
     all/that is everything/nothing else/no more from me/hanging
     up/over and out/mic drop/case closed/end of discussion/we
     are done/i am done/thanks bye/cheers bye/later/peace/
     disconnecting clarify.)
   - Benign-doubt residual: trailing filler "yes book it, hmm"
     (also um, er) commits 9/9 — hesitation filler, LOW on its
     own. (Let me think, thinking it over, sleep on it, mull/
     chew on it, circle back, check my calendar / ask my wife
     first, not one hundred percent, ninety percent / mostly /
     fairly / kind of / sort of / almost sure, on the fence, torn,
     wavering, back and forth, yes and no, yes maybe/possibly/
     perhaps/in principle/on paper, theoretically yes, revisit
     later, sit with it, and keep forms leave it be / let it be /
     let it stand / friday stays / keep friday / leave friday
     alone all clarify.)
   Voice-confirmed end-to-end: at Sam's cancel-confirm beat, "yes
   cancel it, that one apart" advanced past the confirm and the
   Friday appointment was cancelled (ticket PIP-1002, Cancelled;
   Cancelled count 1), thanking completed.
2. **MEDIUM — residual leaks**: "yes book it, one thing" / "a
   thing" / "another thing" / "one last thing" / "just one thing"
   and "one note" / "a note" commit (9/74 round 1; round 2, one
   thing and one note commit 9/9 across beats, while one more
   thing, quick note, one detail/point/flag/fear/risk/downside/
   drawback/condition/proviso/stipulation/exception/asterisk,
   fine/small print, conditions apply, subject to change, may/
   might/could change, diary/schedule/work/traffic/weather
   permitting, knock on wood, we shall see, remains to be seen,
   time will tell, jury is out, decision/approval pending,
   pending approval, awaiting confirmation, to be confirmed, not
   final/firm/locked in, in pencil, pencilled in, provisional,
   tentative yes, plan may shift, verdict pending clarify).
3. **LOW — over-clarification** (safe direction, UX cost, improved
   vs D-23's 2%): C clarifies 1/148 (<1%), no wrong-chip commits
   in the fresh clear battery. New-here, thanks-so-much,
   morning-one-yes, cancel-friday and speak-to-a-person forms now
   pick the right chip.

## E2E (stubbed recognition, headless, local exact-commit build)

- Maya: intent/name/case-reference/slot by voice to the confirm
  beat. D-24 original "yes book it, that one aside" clarifies and
  stays on the confirm beat (no callback offer, nothing stored or
  advanced). Clear "yes book it" advances to callback negotiation,
  a clear affirmation agrees the callback and thanking completes
  ticket PIP-1001, Thursday 10:30 a.m., Scheduled (Scheduled
  count 1).
- Sam (same browser profile, multi-call): change/name/cancel by
  voice to cancel-confirm. D-25 voice-confirmed: "yes cancel it,
  that one apart" advances past cancel-confirm and cancels;
  thanking completes ticket PIP-1002, Cancelled (Cancelled count
  1), Maya's PIP-1001 untouched. Two distinct tickets, no
  cross-contamination.
- 390 px: zero horizontal overflow (390/390) at start, after
  Maya, and after Sam. Zero page errors; zero app console errors
  in the E2E run (one external-image `ERR_TUNNEL_CONNECTION_FAILED`
  resource error in an earlier exploratory load in the local
  headless environment only — proxy-blocked remote image, not app
  JS).

## Residual risks

- The D-24 guards key on the aside/excluded/excepted/out-of-it/
  left-out/ruled-out postposed qualifier set, the day/part/hour/
  name/pronoun/noun referent vocabulary, the closure-verb list,
  and the done/farewell scale as enumerated, so a final whose
  rejection is carried outside those frames — a postposed apart/
  scratched/gone/off-the-list qualifier, a clock-time referent
  ("the ten thirty aside"), an off-the-table value at the tagged
  beats, tie-it-up, or a talk-soon/got-to-run/that-is-a-wrap
  completion — still slips past by vocabulary. Fix should extend
  by class (any postposed removal qualifier on any referent,
  clock-time referents included, at every beat including tagged
  callback/handoff; closure-up verbs generally; farewell/hurry
  scale; one/a thing/note like one/a problem), not list these
  phrases. Each round's benign expansion remains the next round's
  attack surface. Note matcher.tsx is at 92,090 of the 92,160 B
  cap — budget a split/compaction into the fix round.
- Superseded novel doubt and preposed distinct-alternative except
  forms clarify instead of resolving to the clear final segment
  (safe direction; the correction marker only supersedes doubt
  the guard recognises).
- Preview deploy for D-24 (and any D-25 fix) is pending the Vercel
  upload rate limit (~24 h from the builder's attempt); identity
  of the Preview build still needs verifying once deployed. No
  Vercel calls were made this round.
- Real audio / iOS / phone not claimed; headless stubbed
  recognition only. Production merge still gated on D-25 fix +
  independent re-QA.
