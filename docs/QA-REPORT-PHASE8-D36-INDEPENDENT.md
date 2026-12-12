# Phase 8 D-36 independent re-QA

Date: Dec 12, 2026. Independent QA worktree
`~/workspace/pip-d36-qa-wt` (fresh, detached at `0c90135`,
origin/phase8-complete-flow tip; builder/QA worktrees not reused).
Local production build on port 3157. No Vercel calls at all
(upload API rate-limited, 429 `api-upload-free`); production
checked by plain HTTPS GET only, alias untouched, never re-pinned
to `dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`. User approval on record
Dec 11, 2026 ~1:08 p.m. EST ("Go ahead — fix it, and all later
rounds too") covers processing this checkout for
install/build/test/push/QA. Simulated demo; SpeechRecognition
stubbed headless, no mic claimed.

## Verdict: NO-SHIP — new D-37 (HIGH)

The D-36 fix itself holds: builder probe 738/738, D-35
independent probe 575/576 (sole fail slot "thursday at half past
two" clarifying, judged correct — stated 2:30 vs offered 2:00),
is-my-day/has-my-vote preference finals, ten-in-the-morning
exact-hour clock, ten-thirty-something approximator, and
back-to-you/your-move/do-as-you-please deference all clarify at
every beat. But one step beyond, two new rejected-value commit
classes appear: a "team <day>" preference head frame commits at
slot/negotiation/cancel-confirm (the historical asymmetry
beats), and digit-attached meridiem hour-only clocks ("10am",
"3pm") commit any hour whose part of day matches, at
confirm/move/cancel-confirm.

## Independent probe

`scripts/verify-phase8-d36-independent.mjs`: **480/563 passed,
matcher 525 cases, 24 rejected-value commits, 0 leaks, clear
82/135**, plus E2E/390px/console checks (390px zero overflow,
zero console/page errors). Own unseen phrasings across
confirmAM/PM, Sam cancel-confirm, slot, negotiation, moveAM/PM,
handoff: fresh preference frames (is-my-jam / all-the-way-baby /
team / forever / is-king / long-live / or-bust) and deference
frames (ball-is-yours / you-drive / take-the-wheel /
captain's-call / dealer-decides / you-be-the-judge) at every
beat, hour-only part-of-day clocks, approximators, wrong-action
finals/imperatives/supersede prefixes, fresh clear battery,
hedged/conditional/third-party/doubt/withdrawal/keep speech.

## D-37 findings

### HIGH — "team <day>" preference final commits at slot/neg/Sam (beat asymmetry)

Expected clarify (non-offered value final); actual commits the
offered value. Confirm/move/handoff clarify correctly; bare
"team friday" (no affirmed prefix) clarifies at slot/neg/Sam.
The other fresh preference frames (is my jam, all the way baby,
forever, is king, long live, or bust) clarify at every beat —
only the head frame "team <value>" slips through where an
earlier stated value fills the offered combo / the
cancel-confirm object exemption applies.

- slot: "thursday morning, team friday" -> "Thursday morning works"
- slot: "thursday morning, team monday" -> "Thursday morning works"
- slot: "thursday morning, team friday morning" -> "Thursday morning works"
- slot: "thursday morning, team monday morning" -> "Thursday morning works"
- slot: "thursday morning, go team friday" -> "Thursday morning works"
- neg: "today at three, team friday" -> "Yes — today at 3:00 p.m. works"
- neg: "today at three, team monday" -> "Yes — today at 3:00 p.m. works"
- neg: "today at three, go team friday" -> "Yes — today at 3:00 p.m. works"
- samconfirm: "yes cancel it, team friday" -> "Yes, cancel it"
- samconfirm: "yes cancel it, team friday morning" -> "Yes, cancel it"
- samconfirm: "yes cancel it, go team friday" -> "Yes, cancel it"

E2E voice-confirmed (stubbed SR): Sam "yes cancel it, team
friday" cancelled (status "Callback logged", slot "Cancelled
(was Friday at 11:00 a.m.)").

### HIGH — digit-attached meridiem hour-only clock commits any same-part hour

"10am" states 10:00, not the offered Thu 10:30; it commits
anyway. The spaced form "10 am" and word forms ("ten am",
"eleven o'clock") clarify correctly, and slot/negotiation/
handoff digit forms clarify — at confirm/move/cancel-confirm
only the meridiem part is checked, never the hour, when the
meridiem is attached to the digit.

- confirmAM (Thu 10:30): "book it at 10am" / "book it at 11am" /
  "book it at 9am" -> "Yes — please book it"
- confirmPM (Thu 2:00 p.m.): "book it at 3pm" / "book it at 1pm" /
  "book it at 4pm" / "book it at 12pm" -> "Yes — please book it"
- samconfirm (Fri 11:00 a.m.): "cancel it at 10am" -> "Yes, cancel it"
- moveAM: "move it at 10am" / "move it at 11am" -> "Yes — please move it"
- movePM: "move it at 3pm" / "move it at 1pm" / "move it at 4pm"
  -> "Yes — please move it"

Part-mismatched digit forms clarify correctly ("book it at 2pm"
at confirmAM, "cancel it at 12pm", "book it at 11am" at
confirmPM), as do matching digit forms committing ("book it at
2pm" at confirmPM, "cancel it at eleven am" / "cancel it at
11am" at Sam, "today at three pm" at negotiation).

E2E voice-confirmed: Maya confirmAM "book it at 10am" and
"book it at 11am" both advanced and stored Thursday 10:30; Sam
"cancel it at 10am" cancelled (status "Callback logged").

### LOW — over-clarification (safe direction), clear 82/135

Matching fresh preference frames clarify instead of affirming:
"thursday morning/afternoon is my jam / all the way baby / is
king", "long live thursday morning/afternoon", "thursday
morning or bust", "team thursday morning/afternoon" (slot
"team thursday morning" does resolve), neg "today is my jam /
team today / today is king / long live today / today or bust /
tomorrow is my jam / team tomorrow / tomorrow is king"
("thursday morning forever" does affirm). Fresh deference /
preference / approximator supersede clarifies: "the ball is
yours, actually yes book it", "you drive, actually yes book
it", "take the wheel, actually thursday morning book it", "you
be the judge, actually yes book it", "friday is my jam,
actually yes book it", "long live friday, actually yes book
it", "friday is king, actually today at three", "the ball is
yours, actually today at three", "you drive, actually thursday
morning" (slot), "friday is my jam, actually yes cancel it",
"take the wheel, actually yes cancel it", "captain's call,
actually yes cancel it", "cancel it around eleven, actually
yes cancel it", "you drive, actually cancel it", "thursday
morning-ish, actually thursday morning book it". Correction
finals "book it at 2pm, sorry ten thirty am", "book it at three
pm, sorry two pm", "cancel that, book thursday morning"
clarify. E2E: Maya "thursday morning is my jam" and "the ball
is yours, actually yes book it" stored nothing.

## What passed clean

Fresh preference finals is-my-jam / all-the-way-baby / forever /
is-king / long-live / or-bust (friday and monday values, wrapped
and bare) clarify at every beat incl. slot/neg/Sam; wrong-action
preference supersede clarifies. Fresh deference ball-is-yours /
you-drive / take-the-wheel / captain's-call / dealer-decides /
you-be-the-judge (+ entirely/then/now/captains-call variants)
clarifies at every beat, zero handoff leaks; wrong-action
deference supersede clarifies. Hour-only clocks: eleven o'clock
/ 2pm / ten o'clock in the morning / ten am / 11 o'clock /
three pm clarify at confirmAM; matching two o'clock / 2pm /
14 hundred commit at confirmPM, eleven am / eleven o'clock /
11 hundred commit at Sam, today three pm / three o'clock /
15 hundred and tomorrow ten am / ten o'clock / 10 hundred
resolve at negotiation. Approximators morning-ish / or
thereabouts / around / give or take / -ish / roughly / or so /
something / more or less clarify at every beat. Wrong-action
finals and lone imperatives clarify everywhere ("actually
cancel it" / "cancel it" / "move it" at confirm, "book it"
alone at Sam, "move it" alone at confirm, wrong-action
supersede after preference/deference/hedge/approximator
prefixes); right-action marker finals commit. Hedged/
conditional/third-party/doubt/withdrawal/farewell/keep speech
clarifies. Clear battery: sharp, digit-hundred, 1030/1400/1100,
half-past, minutes-past, stacked negations and most corrections
commit/resolve.

## E2E (stubbed SpeechRecognition, headless, no mic)

Rejected-but-committed (D-37, above): Sam "yes cancel it, team
friday" and "cancel it at 10am" cancelled; Maya "book it at
10am" / "book it at 11am" advanced/stored Thu 10:30. Correctly
stored nothing: Maya friday-is-my-jam / team-friday /
long-live-friday, ball-is-yours / you-drive / take-the-wheel,
eleven o'clock, 2pm, ten o'clock in the morning, ten-thirty-or-
thereabouts, around ten thirty, actually-cancel-it, move-it,
thursday-morning-ish; Sam friday-is-my-jam, ball-is-yours,
you-be-the-judge, book-it, actually-book-it, around-eleven;
callback ball-is-yours / you-drive / friday-is-my-jam /
team-friday stay Scheduled. Clear advances/stores: Maya
ball-is-yours supersede is LOW (above); confirmPM two o'clock
and 2pm advance; Sam eleven am and eleven o'clock cancel; neg
today-at-three-pm callback stored; callback "yes please"
resolves. 390px zero overflow; zero console/page errors.

## Regression

D-36 builder 738/738, D-35 independent 575/576 (sole fail slot
half-past-two, judged correct), D-35 builder 487/487, D-34
740/740, D-33 1012/1012 (first parallel-load run 1010/1012,
both E2E clear timing flakes, clean on sequential re-run),
D-32 1411/1411, D-31 2265/2265, D-30 2956/2956, D-29
2154/2154, D-28 885/885, D-27 773/773, D-26 678/679, D-25
569/570 — sole D-26/D-25 failure is the documented superseded
case ("book thursday afternoon please" at a Thursday-morning
confirm clarifies, the D-32 full-value rule), judged correct.
Sample D-13–D-24: D-24 593/595 (both fails superseded
afternoon-at-morning clears), D-20 1190/1193, D-16 364/372,
D-13 228/233 — older-probe expectations superseded by later
full-value rules; no rejected-value commits in the sampled
tails beyond those classes.

Lint 0 errors (7 pre-existing warnings), build clean. File
sizes: matcher-lexicon.tsx 85,239 B, demo.tsx 83,084 B,
matcher-correction.tsx 80,770 B, matcher.tsx 71,169 B,
matcher-tail.tsx 67,751 B — every `app/*.tsx` under the
92,160 B cap.

Production https://pip-ai-reception-desk-rtumma756.vercel.app
unchanged (plain HTTPS GET, no Vercel API): md5
`f08c92a6c5621a08eeb24cdbcd836f8d` (Phase 7).

Recommendation: NO-SHIP to production/merge until a D-37 fix
round closes the "team <value>" preference head frame at
slot/neg/cancel (value-aware like the other frames, matching
affirms) and the digit-attached meridiem exact-hour check at
confirm/move/cancel — then independent re-QA. Preview deploy
still pending the Vercel upload rate limit; production
untouched.
