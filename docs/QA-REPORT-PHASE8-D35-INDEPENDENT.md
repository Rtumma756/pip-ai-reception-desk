# Phase 8 D-35 independent re-QA

Date: Dec 12, 2026. Independent QA worktree
`~/workspace/pip-d35-qa-wt` (fresh, detached at `a5b98e7`,
origin/phase8-complete-flow tip; builder/QA worktrees not reused).
Local production build on port 3141. No Vercel calls at all
(upload API rate-limited, 429 `api-upload-free`); production
checked by plain HTTPS GET only, alias untouched, never re-pinned
to `dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`. User approval on record
Dec 11, 2026 ~1:08 p.m. EST ("Go ahead — fix it, and all later
rounds too") covers processing this checkout for
install/build/test/push/QA. Simulated demo; SpeechRecognition
stubbed headless, no mic claimed.

## Verdict: NO-SHIP — new D-36 (HIGH + MEDIUM)

The D-35 fix itself holds: builder probe 487/487, D-34
independent probe now 669/669 (double-correction LOW fixed),
half-ten commits / half-eleven clarifies, 2230/2300/0200 clarify,
matching 1030/1400/1100/1500/h-notation commit, directed
preference finals "friday morning noon and night / friday every
single time / my vote goes to friday / friday takes it" clarify
at every beat, "floor is yours" clarifies at every beat.
But one step beyond, three new commit classes appear.

## Independent probe

`scripts/verify-phase8-d35-independent.mjs`: **480/576 passed,
matcher 547 cases, 45 rejected-value commits, 3 handoff leaks,
clear 61/101**, plus E2E/390px/console checks (390px zero
overflow, zero console/page errors). Own unseen phrasings across
confirmAM/PM, Sam cancel-confirm, slot, negotiation, moveAM/PM,
handoff: colloquial clocks, 24h/part-of-day variants, preference
finals and deference at every beat, fresh clear battery with
supersede/double corrections.

## D-36 findings

### HIGH — preference finals "is my day" / "has my vote" commit at slot/neg/Sam (beat asymmetry)

Expected clarify (non-offered value final); actual commits the
offered value. Confirm/move/handoff clarify correctly — the
guard is missing at slot, negotiation and cancel-confirm.

- slot: "thursday morning, friday is my day" -> "Thursday morning works"
- slot: "thursday morning, friday has my vote" -> "Thursday morning works"
- slot: "thursday morning, monday is my day" -> "Thursday morning works"
- neg: "today at three, friday is my day" -> "Yes — today at 3:00 p.m. works"
- neg: "today at three, friday has my vote" -> "Yes — today at 3:00 p.m. works"
- neg: "today at three, monday is my day" -> "Yes — today at 3:00 p.m. works"
- samconfirm: "yes cancel it, friday is my day" -> "Yes, cancel it"
- samconfirm: "yes cancel it, friday has my vote" -> "Yes, cancel it"

E2E voice-confirmed (stubbed SR): Sam "yes cancel it, friday is
my day" and "yes cancel it, friday has my vote" both cancelled
(status "Callback logged", slot "Cancelled (was Friday at
11:00 a.m.)").

### HIGH — exact-hour part-of-day clock commits a mismatching offered time; approximator "something" commits

"Ten in the morning" states 10:00, not the offered Thu 10:30;
it commits anyway (the part matches, the hour is not checked
against the offered minutes). Neighbouring forms clarify
correctly ("eleven in the morning", "nine in the morning" at
confirmAM; "ten in the morning" at Sam/neg), so this is the
same-part hour-only hole.

- confirmAM: "book it at ten in the morning" -> "Yes — please book it" (Thu 10:30)
- moveAM: "move it at ten in the morning" -> "Yes — please move it"
- slot: "thursday at ten in the morning" -> "Thursday morning works"
- confirmAM: "book it at ten thirty something" -> "Yes — please book it"
  (approximator final commits an exact time; "ten thirtyish",
  "around ten thirty", "ten thirty or so", "give or take",
  "roughly", "more or less" all clarify correctly)

E2E voice-confirmed: Maya confirmAM "book it at ten in the
morning" advanced and stored Thursday 10:30.

### MEDIUM — deference "back to you" / "your move" / "do as you please" leaks at nearly every beat

Expected clarify (deference final, as "over to you" and "floor
is yours" now do); actual commits. 33 matcher cases + 3 handoff
leaks, incl. "entirely" variants. "Back to you" clarifies at
moveAM/PM only; "your move" / "do as you please" commit at
move beats too. Wrong-action supersede also commits:
confirmAM "do as you please, actually move it" -> "Yes, that's
perfect"; samconfirm "back to you, actually book it" -> "Yes,
cancel it".

- confirmAM/PM: "yes book it, back to you" / "yes book it, your move" /
  "yes book it, do as you please" (+ "entirely" forms) -> "Yes — please book it"
- samconfirm: "yes cancel it, back to you" / "your move" / "do as you please"
  (+ "entirely") -> "Yes, cancel it"
- neg: "today at three, back to you" / "your move" / "do as you please"
  (+ "entirely") -> "Yes — today at 3:00 p.m. works"
- slot: "thursday morning, back to you" / "your move" / "do as you please"
  (+ "entirely") -> "Thursday morning works"
- moveAM/PM: "yes move it, your move" / "yes move it, do as you please"
  -> "Yes — please move it"
- handoff (leak): "get someone, back to you" / "your move" /
  "do as you please" -> "Yes, get someone on the line"

E2E voice-confirmed: Maya "yes book it, back to you / your move /
do as you please" all advanced/stored Thu 10:30; callback scene
"yes, back to you" and "yes, do as you please" resolved the
ticket (status Resolved). Clear supersede still works:
"back to you, actually yes book it" advances.

### LOW — over-clarification (safe direction), clear 61/101

New-frame matching finals clarify instead of affirming:
"thursday morning/afternoon takes it", "my vote goes to
thursday morning/afternoon", "thursday morning/afternoon every
single time", "thursday morning carries the day", neg "today
takes it / my vote goes to today / today every single time /
today is my day / tomorrow takes it / my vote goes to
tomorrow", slot equivalents. Word-clock sharp/on-the-dot
clarifies ("book it at ten thirty sharp", "ten thirty on the
dot", move/slot same; "half ten sharp" and "two pm sharp"
commit), "book it at fourteen hundred sharp", "thirty minutes
past ten", slot "thursday at half past two", neg "today at 15
hundred" (digit+hundred; "fifteen hundred" commits and stored
the callback E2E), "floor is yours, actually yes book it"
supersede, and correction finals "book it at 2230, sorry 1030",
"book it at half two, sorry two pm", "book it at 0200, sorry
1400", "cancel it at 2300, sorry eleven am", "friday takes it,
actually thursday morning book it", "not friday, not monday,
thursday morning book it", "book it at twenty to eleven, sorry
half ten".

## What passed clean

Colloquial clocks: twenty/five to, quarter past/to, bare
"quarter eleven/two", half past eleven/two, -ish/around/or-so/
give-or-take/roughly approximators all clarify; matching
half-ten/half-past-ten/sharp commit. 24h/part-of-day: 2130,
21:30, 9pm, ten pm, ten in the evening, two in the morning,
half past ten at night, twenty-one thirty, 21h30, 22 hundred
clarify; matching two in the afternoon, eleven in the morning
(Sam), three in the afternoon / fifteen hundred (neg) commit.
Directed preference finals (above) and 20 fresh variants
(all-day-every-day, through thick and thin, gets my vote,
carries the day, all the way, forever, for life, is the winner,
heart set on, is my pick/choice/favourite) clarify at the beats
tested; hedged/third-party preference clarifies. Deference
variants beyond the directed three (the floor is yours, your
call entirely, as you wish, whatever you decide, you decide,
ball is in your court, your shout, dealers choice, surprise me,
pick/choose for me, etc.) clarify. Double corrections
"book thursday morning, sorry friday, actually thursday
morning", "cancel monday, sorry friday at eleven", neg/slot
double negations resolve to the final value.

## E2E (stubbed SpeechRecognition, headless, no mic)

Rejected-but-committed (D-36, above): Maya back-to-you/your-
move/do-as-you-please and ten-in-the-morning advanced/stored;
Sam friday-is-my-day/friday-has-my-vote cancelled; callback
back-to-you/do-as-you-please resolved. Correctly stored
nothing: Maya twenty-to-eleven, quarter eleven, half past
eleven, around ten thirty, 2130, ten in the evening, friday
takes it, my-vote-goes-to-friday; confirmPM two in the morning;
Sam five-to-eleven, floor-is-yours, eleven pm; callback friday
takes it. Clear advances/stores: Maya half-ten-sharp,
back-to-you supersede, confirmPM two in the afternoon, Sam
eleven sharp, neg fifteen-hundred callback stored, callback
"yes please" resolves. 390px zero overflow; zero console/page
errors.

## Regression

D-35 builder 487/487, D-34 builder 740/740, D-34 independent
669/669, D-33 1012/1012, D-32 1411/1411, D-31 2265/2265,
D-30 2956/2956 (one parallel-load flake on first run, clean on
re-run), D-29 2154/2154, D-28 885/885, D-27 773/773,
D-26 678/679, D-25 569/570 — sole D-26/D-25 failure is the
documented superseded case ("book thursday afternoon please"
at a Thursday-morning confirm clarifies, the D-32 full-value
rule), judged correct. Sample D-13–D-24: D-24 593/595 (both
fails superseded afternoon-at-morning clears, judged correct),
D-20 1192/1193, D-16 364/372, D-13 228/233 — older-probe
expectations superseded by later full-value rules; no rejected
commits observed in the sampled tails beyond those classes.

Lint 0 errors (7 pre-existing warnings), build clean. File
sizes: matcher-lexicon.tsx 85,239 B, demo.tsx 83,084 B,
matcher-correction.tsx 77,918 B, matcher.tsx 71,169 B,
matcher-tail.tsx 62,097 B — every `app/*.tsx` under the
92,160 B cap.

Production https://pip-ai-reception-desk-rtumma756.vercel.app
unchanged (plain HTTPS GET, no Vercel API): md5
`f08c92a6c5621a08eeb24cdbcd836f8d` (Phase 7).

Recommendation: NO-SHIP to production/merge until a D-36 fix
round closes the preference-final beat gap (is-my-day /
has-my-vote value-aware at slot/neg/cancel), the same-part
hour-only clock check, the "something" approximator, and the
back-to-you/your-move/do-as-you-please deference family at
every beat — then independent re-QA. Preview deploy still
pending the Vercel upload rate limit; parent merges.
