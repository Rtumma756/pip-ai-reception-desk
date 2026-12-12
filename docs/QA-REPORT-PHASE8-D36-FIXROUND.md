# Phase 8 D-36 fix round (builder)

Date: Dec 12, 2026. Builder worktree `~/workspace/pip-d36-wt`
(fresh, branch `phase8-d36-fix` from origin/phase8-complete-flow
tip `b58504b`; builder/QA worktrees not reused). Local
production build on port 3156. No Vercel calls at all (upload
API rate-limited, 429 `api-upload-free`); Preview deploy
pending the limit, parent re-runs. Production checked by
plain HTTPS GET only, alias untouched, never re-pinned to
`dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`. User approval on record
Dec 11, 2026 ~1:08 p.m. EST ("Go ahead — fix it, and all
later rounds too") covers processing this checkout for
install/build/test/push/QA. Simulated demo;
SpeechRecognition stubbed headless, no mic claimed.

## Verdict: D-36 fixed locally — independent re-QA required

All three D-36 classes from independent D-35 re-QA
(`docs/QA-REPORT-PHASE8-D35-INDEPENDENT.md`) are closed by
structural class, with the LOW clear rate widened. Not a
ship claim: independent re-QA and the parent's merge/Preview
still gate production.

## Fix by class

1. **Preference-final beat asymmetry (HIGH).** Root cause:
   the final-segment preference guard and the residual guard
   carried separate drifted frame lists, neither with
   is-my-day / has-my-vote; confirm/move/handoff clarified
   only via the smuggled-day rule, slot/neg committed because
   an earlier stated value filled the offered combo first,
   cancel-confirm via the Friday-object exemption. Fix: ONE
   frame source (`PREF_TAIL` + `PREF_HEAD` in
   `app/matcher-tail.tsx`) feeds both guards, so coverage
   cannot drift by beat. Is-my-day, has-my-vote, takes-it,
   takes/carries-the-day, vote-goes-to, every-single-time,
   all-day-every-day, through-thick-and-thin, for-life,
   is-the-winner, heart/mind-set-on, noon-and-night and the
   audited frames are value-aware at every beat: non-offered
   clarifies (slot/neg/cancel included), matching
   affirms/resolves (incl. neg today/tomorrow distinct
   alternatives), cancel-confirm never affirms, marker +
   clear final supersedes, wrong-action final clarifies.
2. **Exact-hour part-of-day clock + approximator (HIGH).**
   An hour-only clock carrying a part of day (in the
   morning/afternoon/evening, o'clock, am/pm, word or digit)
   states that exact hour in `statedCombo`: "ten in the
   morning" (10:00) clarifies at Thu 10:30 confirm/move/slot,
   "eleven in the morning" commits at Sam 11:00, "two in the
   afternoon" commits at Thu 14:00, "three in the afternoon"
   and "tomorrow at ten in the morning" resolve at neg; bare
   "at ten" still names the offered hour. Approximator finals
   after a stated value (something / ish / or so / give or
   take / more or less / approx / thereabouts) join the
   hedge class and clarify ("ten thirty something" no longer
   books exact); marker + clear final supersedes.
3. **Deference family + wrong-action supersede (MEDIUM).**
   (Over|back) to you, your move/turn/lead/call/choice/
   decision/pick/shout, do as you please/wish/like, as you
   please, floor is yours, ball is in your court, after you,
   lead the way (+ entirely/then/now/completely forms) join
   the every-beat leak guard and the marker-supersede prefix
   classes. Supersede audited generally: ANY marker final at
   a value beat naming a different action than the beat
   offers clarifies, whatever the prefix class ("do as you
   please, actually move it" at confirm, Sam "back to you,
   actually book it", plus party/week/clock-prefix variants);
   a lone wrong-action imperative at a value beat clarifies
   ("move it" alone previously booked at book-confirm).
   Intent/name beats keep their routing.
4. **LOW over-clarification.** Matching preference frames
   affirm/resolve; word-clock sharp/on-the-dot ("ten thirty
   sharp", "fourteen hundred sharp"); minutes-past/to
   ("thirty minutes past ten" = 10:30, "fifteen minutes to
   eleven" clarifies); digit-hundred ("today at 15 hundred",
   "14 hundred", "11 hundred" commit, "23 hundred"
   clarifies); correction finals keep the prefix action
   ("book it at 2230, sorry 1030", "book it at half two,
   sorry two pm", "book it at 0200, sorry 1400", "cancel it
   at 2300, sorry eleven am", "book it at twenty to eleven,
   sorry half ten", "friday takes it, actually thursday
   morning book it"); stacked negated days ("not friday, not
   monday, thursday morning book it"); floor-is-yours
   supersede. Slot "thursday at half past two" deliberately
   still clarifies: it states 2:30 against the offered 2:00
   (never commit a rejected value), judged correct.

## Verification

Builder probe `scripts/verify-phase8-d36-fixround.mjs`:
**738/738 passed, matcher 706 cases, zero rejected-value
commits, zero leaks, clear 129/129.** Every D-36 QA example
at confirmAM/PM, Sam cancel-confirm, slot, negotiation,
moveAM/PM, handoff, plus several hundred fresh unseen
rotations (preference frames × beats, exact-hour clocks,
approximators, deference × beats, wrong-action supersede,
single wrong-action imperatives, LOW clears).

E2E (stubbed SpeechRecognition, headless, no mic): Maya
"yes book it, back to you / your move / do as you please",
"book it at ten in the morning", "book it at ten thirty
something", friday-is-my-day/has-my-vote, wrong-action
supersede store nothing; ten-thirty-sharp, back-to-you
supersede, thursday-morning-takes-it advance/store;
confirmPM two in the afternoon advances, one in the
afternoon and your-move-entirely store nothing. Sam
friday-is-my-day/has-my-vote, deference finals, "back to
you, actually book it", eleven-something cancel nothing;
eleven in the morning and clear cancel. Callback "yes, back
to you / your move / do as you please / friday is my day"
stay Scheduled; clear "yes please" resolves. Negotiation
clear callback stored. 390px zero overflow; zero
console/page errors.

D-35 independent probe re-run: **575/576, zero
rejected/leaks, clear 100/101** (was 480/576, clear 61/101);
sole fail slot "thursday at half past two" -> afternoon,
judged correct clarify (stated 2:30 vs offered 2:00).

## Regression

D-35 builder 487/487, D-34 740/740, D-33 1012/1012, D-32
1411/1411, D-31 2265/2265, D-30 2956/2956, D-29 2154/2154,
D-28 885/885, D-27 773/773, D-26 678/679, D-25 569/570 —
sole D-26/D-25 failure is the documented superseded case
("book thursday afternoon please" at a Thursday-morning
confirm clarifies, the D-32 full-value rule), judged correct.

Lint 0 errors (7 pre-existing warnings), build clean. File
sizes: matcher-lexicon.tsx 85,239 B, demo.tsx 83,084 B,
matcher-correction.tsx 80,770 B, matcher.tsx 71,169 B,
matcher-tail.tsx 67,751 B — every `app/*.tsx` under the
92,160 B cap.

Production https://pip-ai-reception-desk-rtumma756.vercel.app
unchanged (plain HTTPS GET, no Vercel API): md5
`f08c92a6c5621a08eeb24cdbcd836f8d` (Phase 7).

## Residual risks

- Preview deploy still pending the Vercel upload rate limit
  (429); no live Preview verification this round.
- Preference/deference frame families are unified by source,
  but a wholly new idiom one step beyond the audited frames
  can still appear — independent re-QA should probe fresh
  frames at slot/neg/cancel specifically (the asymmetry
  beats).
- Exact-hour semantics now treat o'clock/am-pm hour-only
  clocks as exact ("ten o clock" clarifies at 10:30); if
  product intent differs, that is a deliberate, documented
  choice to revisit.
- Slot half-past-two expectation in the D-35 independent
  probe remains a judged-correct clarify, not a clear.

Recommendation: independent re-QA of D-36, then parent
merges and re-runs Preview once the Vercel upload limit
clears. Production untouched.
