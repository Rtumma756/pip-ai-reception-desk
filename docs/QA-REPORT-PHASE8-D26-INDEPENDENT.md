# Phase 8 D-26 fix round — independent QA

Date: Dec 11, 2026. Independent QA (did not build the fix; own probes
written from `docs/PHASE8.md` §27 and
`docs/QA-REPORT-PHASE8-D25-INDEPENDENT.md`, no builder script/evidence
reuse). Builder commit `c855c52` on `phase8-complete-flow`. Preview
only; production untouched. User approval on record Dec 11 ~1:08 p.m.
EST ("Go ahead — fix it, and all later rounds too"), covering
processing PIP checkouts for fix/test/deploy Preview/push/QA rounds.

**No Vercel calls this round.** The Vercel upload API is rate-limited
(429, ~24 h from Dec 11 evening EST), so no D-24/D-25/D-26 Preview
exists yet. QA ran on a local exact-commit build of `c855c52`;
production was checked by plain HTTPS GET only. Preview deploy remains
pending the Vercel limit, then identity re-check.

## Verdict: CONDITIONAL SHIP

D-26 itself is fixed: all 21 D-26 original finals (parked/ditched/
nixed/struck-through/crossed-through/out-of-the-diary/calendar/
running, dump-that-one, (running) behind schedule, late already,
see-you-next-time, whatever, things-as-they-are, same-again,
the-usual, one/a snag, one ask, one/a reminder) clarify at all 9
beats (189/189), and voice-confirmed Sam "yes cancel it, that one
parked" stayed on cancel-confirm and cancelled nothing, clear
"yes cancel it" then completed the cancellation. But a fresh battery
one step beyond the D-26 frames found a new same-family class,
**D-27**, again **HIGH**: possessive out/off-the-noun frames
("that one out of my diary", "off my calendar", "out of your book"),
intensified gone/done finals ("gone for good", "gone completely",
"done with", "done for"), "absent from the list", "beyond the
calendar", "put aside" and hurry "have to run / have to go" commit the
rejected value 9/9 beats, voice-confirmed end-to-end (Maya
confirm: "yes book it, that one gone for good" advanced to callback
negotiation and completed Confirmed). A D-27 fix round + independent
re-QA is required before any production merge, as in prior rounds.
Simulated demo, no real calls.

## Identity / build

- Local exact-commit build: fresh worktree at `c855c52`
  (`npm ci` + `npm run build`): passes; `npm run lint` 0 errors, 7
  pre-existing warnings. Built chunks carry D-26 markers ("parked",
  "ditched", "out of the diary", "behind schedule", "see you next
  time", "one snag", "afternoon would be good").
- Production https://pip-ai-reception-desk-rtumma756.vercel.app
  unchanged (plain HTTPS GET, no Vercel API): 200, 20,645 B, md5
  `f08c92a6c5621a08eeb24cdbcd836f8d`, title "PIP — AI Reception
  Desk".
- No D-26 Preview exists yet — Vercel upload 429 (see above);
  Preview deploy pending the rate limit.
- `app/*.tsx` all under the 92,160 B cap (demo.tsx 83,084;
  matcher-lexicon.tsx 65,874; matcher.tsx 55,559;
  matcher-correction.tsx 45,491; voice.tsx 18,513;
  matcher-negation.tsx 15,595; page.tsx 15,170).

## Method

Own probes (471 round-1 doubt finals + 141 leaks + 195 clear + 238
corrections/regression + 423 round-2 characterisation): transpiled
`app/matcher.tsx` + `app/matcher-lexicon.tsx` +
`app/matcher-negation.tsx` + `app/matcher-correction.tsx` from the QA
worktree and called `matchSpeechToChoice` with choice sets for every
beat (Maya confirm/slot, Sam branch/cancel-confirm/move-confirm,
callback negotiation, callback-book, callback-confirm, handoff, plus
intent/name/case-reference/thanks). Round 1: fresh
doubt/withdrawal/keep/done finals beyond the D-26 frames (novel
removal participles/predicates — shelved/sidelined/scrapped/deleted/
erased/removed/cancelled/postponed/deferred/frozen/ruled-out/
crossed-off/struck-off/wiped-away/taken-away/put-aside/thrown-out/
tossed-out/chucked-out/binned, in-the-shredder, down-the-pan,
gone-for-good, done-with; novel removal verbs — shelve/scrap/delete/
erase/remove/chuck/toss/throw/cross-off/strike-off/wipe-away/rule-out/
put-aside/shred/kill/can/veto that-one; out-of-the-noun variants —
out of the frame/reckoning/equation, off the roster/board/schedule/
system, not/no-longer in the diary, out of my diary, off my calendar,
out of your book, not on your list, beyond the calendar, missing/
absent from diary/list; hurry/farewell — bus leaving, train to catch,
got/must dash, in a rush, pressed/short on time, catch you later,
bye then/for now, have/need to run, running out of time, lift/cab
waiting, doors closing, out of time, head off/out, leave you to it,
speak another time, goodbye for now, see you around; keep —
leave/keep it as is, no change, unchanged, as before, Friday stays,
leave Friday alone, do not touch it, same as before; one/a-noun
doubt with novel nouns — obstacle/barrier/complication/glitch/
setback/difficulty/dilemma/sticking-point/blocker/hurdle/impediment/
dealbreaker/showstopper/headache/nuisance/bother/trouble/thorn/
pickle/jam/bind/pain-point; benign doubt — not sure yet, still
deciding, sleep/mull on it, on the fence, torn, fifty-fifty, hold
off, pause that, hang on, second thoughts — each final rotated across
3 of 9 beats), fresh leaks (conditional/pending/hedge forms),
fresh clear speech incl. clear -ed participles after referents,
corrections/alternatives/superseded doubt, D-26 originals at all
beats and a D-9–D-25 regression sample. Round 2 characterised the
round-1 failure families and variants across all 9 beats, plus clear
participles by beat. Plus headless Chromium E2E with stubbed
`SpeechRecognition` against the local exact-commit build (no
mic/speakers — recognition stubbed, never claimed heard).

## Results

| Category | Pass |
|---|---|
| A. Doubt/withdrawal/keep/done-final battery, fresh, all beats (zero rejected commits required) | 443/471 — **28 rejected-value commits** |
| B. Fresh leaks (expect clarify) | 138/141 |
| C. Fresh clear speech (expect commit) | 176/195 commit (90%) |
| D. Corrections/alternatives/superseded + D-26 originals (189/189) + D-9–D-25 regression sample | 234/238 |

Builder's 679/679, 210/210 zero-rejected, 204/204 clear claims are
consistent with the D-26 originals and the frames they cover; they do
not cover the fresh forms below. The D misses are safe-direction
clarifies of superseded/preposed forms ("leave afternoon out,
thursday morning", "one problem, actually no problem book it",
"subject to change, actually yes book it") plus one regression-sample
commit ("cancel it please, i meant the other one" at Sam branch).
The C misses are safe-direction clarifies, no wrong-chip commits:
clear participles settled/included/listed/approved/decided/
finalised/finalized/organised/organized/planned/handled/completed
after "that one" clarify at 9/9 beats (round 2), "sorted out" commits
only 4/9, "taken care of" / "done and dusted" / "the morning/
afternoon one please" / "cancel friday please" / "that one works"
clarify; the core clear participles (confirmed/booked/sorted/agreed/
fixed/arranged/scheduled/reserved/saved/secured/locked/pinned/noted/
marked/added/registered/enrolled/accepted/wanted/needed/preferred/
chosen/picked/selected) commit 9/9, and "afternoon/morning would be
good", "morning works for me", "confirm cancel/move/book please" and
distinct-alternative removal forms commit correctly.

## D-27 (new)

1. **HIGH — possessive/intensified removal finals outside the D-26
   frames commit the rejected value.** Round 1, 28 commits; round 2,
   each form commits 9/9 across confirm, slot, cancel-confirm,
   move-confirm, negotiation, callback-book, callback-confirm,
   handoff and Sam-branch beats:
   - Possessive out/off frames: "that one out of my diary", "that
     one off my calendar", "that one out of your book", "that one
     off your diary", "that one out of my calendar", "that one out
     of our diary", "that one absent from my calendar" (9/9 each).
     The D-26 out-of-the-<noun> class keys on "the", so a possessive
     determiner slips it. (Out of his/her/their diary/calendar/book,
     off his list, not/missing from my diary clarify — coverage is
     determiner-inconsistent, not class-complete.)
   - Intensified gone/done: "that one gone for good", "that one
     gone completely", "that one done with", "that one done for",
     "that one over and done with", "i am done with that one" (9/9
     each). (Gone forever, finished for good clarify.)
   - "that one beyond the calendar", "that one beyond my calendar",
     "that one absent from the list", "that one put aside" (9/9
     each; put-aside is at best ambiguous reserve-vs-discard, so
     never-guess requires clarify. Put/set to one side and the verb
     form "put that one aside" clarify.)
   - Hurry: "have to run", "have to go" (9/9 each). (Have to dash/
     shoot/fly/head off, need to dash, got to run, must run clarify.)
   - Keep residual: "as before please" commits 4/9 — LOW on its
     own, benign affirmation reading.
   Voice-confirmed end-to-end: at Maya's confirm beat, "yes book it,
   that one parked" clarified and stayed (outcome still "—"), then
   "yes book it, that one gone for good" advanced to the callback
   offer; agreeing the callback and thanking completed ticket
   PIP-1001, Thursday 10:30 a.m., Scheduled, outcome "Confirmed —
   see you Thursday" — the rejected final committed the booking.
2. **MEDIUM — residual leaks**: "quite sure" commits 9/9 and "open
   to change" 8/9 (round 2; round 1, 3/141). Fairly/pretty certain
   and the other fresh conditional/pending/hedge leaks clarify.
3. **LOW — over-clarification** (safe direction, UX cost): C
   clarifies 19/195 (10%), no wrong-chip commits. Settled/included/
   listed/approved and novel clear participles (decided/finalised/
   organised/planned/handled/completed) after a referent clarify
   9/9 despite settled/included/listed/approved being named clear in
   §27 — the exemption apparently does not reach this construction.

## E2E (stubbed recognition, headless, local exact-commit build)

- Maya: intent/name/case-reference/slot by voice to the confirm
  beat. D-26 original "yes book it, that one parked" clarifies and
  stays on the confirm beat (nothing advanced, outcome "—"). D-27
  voice-confirmed: "yes book it, that one gone for good" advances to
  callback negotiation; agreeing the callback and thanking completes
  ticket PIP-1001, Thursday 10:30 a.m., Scheduled, outcome
  "Confirmed — see you Thursday".
- Sam (same browser profile, multi-call): change/name/cancel by
  voice to cancel-confirm. D-26 original "yes cancel it, that one
  parked" clarifies, stays on cancel-confirm (only chip "Yes, cancel
  it") and cancels nothing (PIP-1002 Open — cancel requested,
  outcome "—"). Clear "yes cancel it" advances and thanking
  completes PIP-1002, Cancelled, outcome "Cancelled — confirmation
  sent"; Maya's PIP-1001 untouched (Scheduled). Two distinct
  tickets, no cross-contamination.
- 390 px: zero horizontal overflow (390/390) at landing, after
  Maya, and after Sam. Zero page errors; zero app console errors in
  the E2E run (one external-resource `ERR_TIMED_OUT` in the local
  headless environment only — proxy-blocked remote resource, not
  app JS).

## Residual risks

- The D-26 guards key on out-of-the-/off-the-/not-on-the-<noun> with
  the definite article, bare gone/done predicates, and the
  hurry/farewell scale as enumerated, so a final whose rejection is
  carried by a possessive determiner (my/your/our diary/calendar/
  book), an intensifier (gone for good/completely, done with/for),
  a beyond/absent-from frame, put-aside, or have-to-run/go still
  slips past by vocabulary. Fix should extend by class (any
  determiner in the out/off frame, intensified gone/done predicates
  generally, beyond/absent-from schedule frames, have-to-<hurry
  verb>), not list these phrases. Each round's benign expansion
  remains the next round's attack surface.
- Superseded novel doubt and preposed distinct-alternative except
  forms clarify instead of resolving to the clear final segment
  (safe direction; the correction marker only supersedes doubt the
  guard recognises).
- Preview deploy for D-26 (and any D-27 fix) is pending the Vercel
  upload rate limit (~24 h from Dec 11 evening EST); identity of
  the Preview build still needs verifying once deployed. No Vercel
  calls were made this round.
- Real audio / iOS / phone not claimed; headless stubbed
  recognition only. Production merge still gated on D-27 fix +
  independent re-QA.
