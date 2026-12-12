# Phase 8 D-25 fix round — independent QA

Date: Dec 11, 2026. Independent QA (did not build the fix; probes
written from the spec/defect description in `docs/PHASE8.md` §26 and
`docs/QA-REPORT-PHASE8-D24-INDEPENDENT.md`, not the builder's probe or
evidence). Builder commit `5b94d28` on `phase8-complete-flow`.
Preview only; production untouched. User approval on record Dec 11
~1:08 p.m. EST ("Go ahead — fix it, and all later rounds too"),
covering processing PIP checkouts for fix/test/deploy Preview/push/QA
rounds.

**No Vercel calls this round.** The Vercel upload API is rate-limited
(429, ~24 h from Dec 11 evening EST), so no D-24/D-25 Preview exists
yet. QA ran on a local exact-commit build of `5b94d28`; production
was checked by plain HTTPS GET only. Preview deploy remains pending
the Vercel limit.

## Verdict: CONDITIONAL SHIP

D-25 itself is fixed: every D-25 original from the independent D-24
re-QA clarifies ("yes cancel it, that one apart" at Sam's
cancel-confirm stayed on the beat and cancelled nothing,
voice-confirmed; scratched/gone/off-the-list/off-the-table finals,
clock-time referents, tie-it-up, talk-soon/got-to-run/running-late/
that-is-a-wrap, trailing hmm, and one/a thing/note all clarify at
every beat including tagged callback-book, callback-confirm and
handoff; "confirm Thursday please" now confirms). But a fresh
battery aimed one step beyond the D-25 mechanism — postposed removal
qualifiers outside the apart/scratched/gone/off-the-list set
(parked/ditched/nixed/struck-through/crossed-through/
out-of-the-diary/calendar/running, dump-that-one), further
hurry/farewell finals, and one/a snag/ask/reminder leaks — found a
new same-family class, **D-26**, again **HIGH**: rejected-value
finals commit, voice-confirmed end-to-end (Sam cancel-confirm: "yes
cancel it, that one parked" advanced and cancelled, ticket PIP-1002
Cancelled). A D-26 fix round + independent re-QA is required before
any production merge, as in prior rounds. Simulated demo, no real
calls.

## Identity / build

- Local exact-commit build: fresh worktree at `5b94d28`
  (`npm ci` + `npm run build`): passes; `npm run lint` 0 errors, 7
  pre-existing warnings. Built chunks carry D-25 markers ("off the
  table", "off the list", "tie it up", "talk soon", "got to run",
  "running late", "that is a wrap", "one thing", "one note",
  "scratched", "apart", "hmm").
- Production https://pip-ai-reception-desk-rtumma756.vercel.app
  unchanged (plain HTTPS GET, no Vercel API): 200, 20,645 B, md5
  `f08c92a6c5621a08eeb24cdbcd836f8d`, title "PIP — AI Reception
  Desk".
- No D-25 Preview exists yet — Vercel upload 429 (see above);
  Preview deploy pending the rate limit, then identity re-check.
- `app/*.tsx` all under the 92,160 B cap (demo.tsx 83,084;
  matcher-lexicon.tsx 64,533; matcher.tsx 54,032;
  matcher-correction.tsx 42,308). The D-25 split restored headroom.

## Method

Own probes (590 round-1 cases + 234 round-2 characterisation
variants): transpiled `app/matcher.tsx` + `app/matcher-lexicon.tsx`
+ `app/matcher-negation.tsx` + `app/matcher-correction.tsx` from the
QA worktree and called `matchSpeechToChoice` with choice sets for
every beat (Maya intent/name/case-reference/slot/confirm, Jordan
intent/name/slot, Sam intent/name/branch/cancel-confirm/move-confirm,
handoff, callback negotiation today and tomorrow offers,
callback-confirm/book scenes, thanks). Round 1: fresh
doubt/withdrawal/keep/done-final battery aimed outside the D-25
frames (postposed removal qualifiers beyond apart/scratched/gone —
benched/parked/ditched/dumped/jettisoned/torpedoed/nixed/axed/
kiboshed/quashed/spiked/blackballed/redlined/struck-through/
crossed-through/rubbed-out/whited-out/voided/annulled/rescinded/
revoked/withdrawn/retracted/unscheduled/unbooked, off-the-books/
agenda/menu/slate/docket, out-of-the-diary/calendar/running/
contention/picture/bounds, in-the-bin/trash, down-the-drain,
dead-and-buried, clock-time and noun referents, bin/ditch/dump/axe/
nix/park/bench/strike-through/rub-out/knock-off/wipe-off verb forms
— closure-up verbs beyond tie/board/nail — stitch/sew/patch/tape/
glue/strap/clamp/bolt it up, screw/hammer/weld/slam it shut,
padlock/chain/rope it up — farewell/hurry beyond talk-soon/
got-to-run — chat/speak later, see-you-anon/next-time, must/gotta
fly/shoot/bounce, dashing/racing/rushing off, behind schedule, late
already, my ride/taxi is here, adios/ciao/cheerio/so-long/farewell,
be/keep/stay in touch, hopping/jumping/getting off, off-i-pop/trot
— thing/note/problem doubt beyond one-thing/note — one/a snag/hitch/
wrinkle/hiccup/red-flag/worry/reservation/hesitation/qualm/
misgiving/doubt/query/ask/favour/request/reminder/heads-up/warning/
footnote/addendum, final/last point/thing/note, quick/small/tiny/
little thing/note — novel benign-word doubt — ponder/ruminate/sit
on it/chew it over/weigh it up/not-fully-sold/barely-convinced/
seventy/eighty-percent-sure/sixty-forty/coin-flip/in-two-minds/
dithering/who-knows/still-uncertain/hesitant/reluctant/lukewarm/
whatever — keep forms — leave/let Friday be, as-it-stands, hands
off, leave well alone, status quo, same again, the usual — all
beats), fresh leaks (dependent/permitting/outstanding/soft-booking/
nearer-the-time forms built beyond the D-25 classes), fresh clear
speech at every beat, corrections/alternatives/superseded doubt and
a D-9–D-25 regression sample. Round 2 characterised the round-1
failure families across nine value beats. Plus headless Chromium
E2E with stubbed `SpeechRecognition` against the local exact-commit
build (no mic/speakers — recognition stubbed, never claimed heard).

## Results

| Category | Pass |
|---|---|
| A. Doubt/withdrawal/keep/done-final battery, fresh, all beats (zero rejected commits required) | 265/290 — **25 rejected-value commits** |
| B. Fresh leaks (expect clarify) | 86/86 |
| C. Fresh clear speech (expect commit) | 158/165 commit (96%) |
| D. Corrections/alternatives/superseded + D-9–D-25 regression sample | 43/49 (regression originals all clarify/commit as specified) |

A by family: postposed-except variants 12 commits (2 of them
distinct-alternative readings — "thursday morning check up, thursday
at two apart" and "yes today at three works, the morning slot
apart" — where the excepted value arguably is not the affirmed one),
hurry/farewell 4, thing/note doubt 5, benign doubt 1, keep 3 (2 with
benign affirmation readings, "same again" / "the usual" after a slot
value). Builder's 570/570, 170/170 zero-rejected, 96/96 leaks and
180/180 clear claims are consistent with the D-25 originals, the
leak classes and corrections; they do not cover the fresh forms
below. The D misses are safe-direction clarifies of superseded novel
doubt ("one problem, actually no problem book it", "subject to
change, actually yes book it", "friday stands, actually cancel it"),
preposed distinct-alternative forms ("exclude afternoon, thursday
morning", "leave afternoon out, thursday morning" clarify, while the
postposed forms commit correctly), and "thanks so much, bye for now"
at the thanks beat — the caller is asked again, nothing wrong is
stored. The C misses are safe-direction clarifies: "afternoon would
be good" at slot (×2 with polite tail), "confirm cancel please" at
cancel-confirm (×2), and polite-tail forms "thursday morning
afternoon apart please thanks" (×2) / "morning works for me please
thanks" at slot. No wrong-chip commits in the fresh clear battery.

## D-26 (new)

1. **HIGH — postposed removal qualifiers outside the D-25 set commit
   the rejected value.** Round 1, 10 unambiguous except-family
   commits; round 2, each form commits 9/9 across confirm, slot,
   cancel-confirm, move-confirm, negotiation, callback-book,
   callback-confirm, handoff and Sam-branch beats:
   - "that one parked", "that one ditched" (also "that slot
     ditched"), "that one nixed", "that one struck through", "that
     one crossed through", "that one out of the diary", "that one
     out of the calendar", "that one out of the running", "dump
     that one". (Benched, axed, off-the-books/agenda/menu/slate/
     docket, in-the-bin/trash, down-the-drain, dead-and-buried,
     voided/annulled/rescinded/revoked/withdrawn/retracted,
     bin/ditch/axe/nix/park/bench that-one, strike/cross/rub/white
     that-one through/out, knock/wipe/clear/push/shove that-one off
     all clarify — the guard covers many neighbours, just not these
     qualifiers / the out-of-the-<schedule-noun> frame / dump.)
   - Hurry/farewell residuals: "running behind schedule", "behind
     schedule", "late already", "see you next time" commit 9/9.
     These have benign completion/hurry readings, so severity rests
     on the except family; a fix should still decide them
     deliberately. (Chat/speak later, see-you-anon/in-a-bit, must/
     gotta fly/shoot/bounce, dashing/racing/rushing/hurrying off,
     clock-is-ticking, overdue/expected/due elsewhere, my ride/taxi
     is here, peace out, adios, ciao, au revoir, cheerio, so long,
     farewell, until/till next time, speak/talk/chat again soon,
     ring/call/text you later, be/keep/stay in touch, touch base /
     reconnect later, signing/logging/dropping/hopping/jumping/
     getting off, off-i-pop/trot, away-with-me, i-am-off-now all
     clarify.)
   - Benign-doubt / keep residuals: trailing "whatever", "things
     as they are" (handoff), "same again" and "the usual" after a
     slot value commit — LOW on their own, the last two have benign
     affirmation readings. (Ponder/ruminate/sit-on-it/chew-it-over/
     weigh-it-up, not-fully/entirely/quite sold, barely/not-fully
     convinced, seventy/eighty percent sure, sixty-forty, coin
     flip, jury/verdict still out, still deliberating, in/of two
     minds, dithering, umming-and-ahhing, who/god/heaven knows,
     search/beats me, still uncertain/unsure, hesitating/hesitant/
     reluctant, half-hearted, lukewarm, tepid, eh, meh, leave/let
     Friday be, as-it-stands, hands-off, leave-well-alone and
     status-quo forms all clarify; closure-up stitch/sew/patch/
     tape/glue/strap/clamp/bolt it up, screw/hammer/weld/slam/bang
     it shut, padlock it and chain/rope/string/lace it up all
     clarify.)
   Voice-confirmed end-to-end: at Sam's cancel-confirm beat, "yes
   cancel it, that one parked" advanced past the confirm and the
   Friday appointment was cancelled (ticket PIP-1002, Cancelled;
   Cancelled count 1), thanking completed.
2. **MEDIUM — residual leaks**: "one snag" / "a snag", "one ask",
   "one reminder" / "a reminder" commit (5/290 round 1; round 2,
   one/a snag, one ask and one reminder commit 9/9 across beats,
   while one/a hitch/wrinkle/hiccup/red-flag/worry/reservation/
   hesitation/qualm/misgiving/doubt/query/favour/request/heads-up/
   warning/footnote/addendum, fly-in-the-ointment, spanner-in-the-
   works, alarm bell, final/last point/thing/note and quick/small/
   tiny/little thing/note clarify; fresh conditional/pending leaks
   86/86 clarify).
3. **LOW — over-clarification** (safe direction, UX cost): C
   clarifies 7/165 (4%), no wrong-chip commits in the fresh clear
   battery. Confirm-Thursday, morning-one-yes at confirm,
   cancel-Friday at Sam's branch, distinct-alternative except forms
   at slot, tie/pin/lock/nail-it-down, sign-it-off, set-aside-for-me
   and sure-thing/first-thing forms commit correctly.

## E2E (stubbed recognition, headless, local exact-commit build)

- Maya: intent/name/case-reference/slot by voice to the confirm
  beat. D-25 original "yes book it, that one apart" clarifies and
  stays on the confirm beat (nothing stored or advanced). Clear
  "yes book it" advances to callback negotiation, a clear
  affirmation agrees the callback and thanking completes ticket
  PIP-1001, Thursday 10:30 a.m., Scheduled (Scheduled count 1).
- Sam (same browser profile, multi-call): change/name/cancel by
  voice to cancel-confirm. D-25 original "yes cancel it, that one
  apart" clarifies, stays on cancel-confirm and cancels nothing
  (Cancelled count 0). D-26 voice-confirmed: "yes cancel it, that
  one parked" advances past cancel-confirm and cancels; thanking
  completes ticket PIP-1002, Cancelled (Cancelled count 1), Maya's
  PIP-1001 untouched (Scheduled count 1). Two distinct tickets, no
  cross-contamination.
- 390 px: zero horizontal overflow (390/390) at landing, after
  Maya, and after Sam. Zero page errors; zero app console errors in
  the E2E run (one external-resource `ERR_TIMED_OUT` in the local
  headless environment only — proxy-blocked remote resource, not
  app JS).

## Residual risks

- The D-25 guards key on the apart/scratched/gone/off-the-list/
  off-the-table postposed qualifier set, the out-of-it/that/this
  frame, the closure-verb list, and the done/farewell scale as
  enumerated, so a final whose rejection is carried outside those
  frames — a postposed parked/ditched/nixed/struck-through/
  crossed-through qualifier, an out-of-the-diary/calendar/running
  frame, a dump-that-one verb form, a behind-schedule/late-already/
  see-you-next-time completion, or a one/a snag/ask/reminder leak —
  still slips past by vocabulary. Fix should extend by class (any
  postposed removal qualifier on any referent, out-of-the-
  <schedule/running> frames included, removal verbs generally;
  hurry/farewell scale; one/a snag/ask/reminder like one/a thing/
  note), not list these phrases. Each round's benign expansion
  remains the next round's attack surface.
- Superseded novel doubt and preposed distinct-alternative except
  forms clarify instead of resolving to the clear final segment
  (safe direction; the correction marker only supersedes doubt the
  guard recognises).
- Preview deploy for D-25 (and any D-26 fix) is pending the Vercel
  upload rate limit (~24 h from Dec 11 evening EST); identity of
  the Preview build still needs verifying once deployed. No Vercel
  calls were made this round.
- Real audio / iOS / phone not claimed; headless stubbed
  recognition only. Production merge still gated on D-26 fix +
  independent re-QA.
