# Phase 8 D-34 fix round — builder report

Date: Dec 12, 2026. Builder worktree `~/workspace/pip-d34-wt`,
branch `phase8-d34-fix` from `origin/phase8-complete-flow` tip
`7e109a4`, local production build only (port 3135). No Vercel
calls at all (upload API 429 `api-upload-free`, ~24h from
Dec 11 evening EST); Preview deploy pending the rate limit,
production checked by plain HTTPS GET only, alias untouched,
never re-pinned to `dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`. User
approval on record Dec 11 ~1:08 p.m. EST ("Go ahead — fix it,
and all later rounds too") covers processing this checkout for
install/build/test/push/QA. Simulated demo, no real calls;
SpeechRecognition stubbed headless in E2E, no mic claimed.

## What was fixed (by structural class)

Mostly `app/matcher-tail.tsx` (`applyTailGuard`), plus small
`app/matcher-correction.tsx` / `app/matcher-lexicon.tsx` /
`app/matcher.tsx` fixes noted below. Standing rule throughout:
never guess, never commit a rejected value; hedged /
conditional / provisional / negated / third-party / doubt /
withdrawal / farewell / keep speech clarifies; clear direct
speech commits; final segment wins; distinct alternative
resolves; marker + clear final supersedes.

1. **Party plus-forms (HIGH).** The party component now covers
   arithmetic forms — plus <number/pronoun/determiner>
   ("for me plus one/two", "plus my husband"), pronoun +
   number ("for us three", "we two", "them three"), bare
   "for three", "<n> people/guests/adults", extra/additional
   person/guest/seat, one more person, bringing a friend /
   someone, me and one other — at confirmAM/PM, move, slot,
   Sam cancel-confirm, negotiation and handoff. Any party
   statement beyond the single-person offer clarifies;
   "book it for me / just me / for myself" still commits.
2. **Offsets beyond one week (HIGH).** The week-offset
   component generalises to any distance: in/after N
   weeks/months/years/days ("in two/three/four weeks",
   "in two months", "in a month/year", "in 14 days"), N
   weeks/months + day ("two weeks thursday", "a month
   thursday"), the <day/week/month/day> after (next)
   ("the thursday after", "the week after", "week after
   next"), next/last month/year, a fortnight, plural-day
   counts ("two thursdays from now"), new year, and
   non-December month names. The action-timing tail
   ("sorted through moving it next week") is preserved.
3. **Run-together HHMM + hundred-form clock (HIGH/LOW).**
   HHMM (3–4 digit, leading zero, 24-hour: "1045", "0915",
   "1430") and hundred-form word clocks ("fourteen
   hundred", "fifteen hundred", "ten/eleven hundred") and
   24-hour hour+minute words ("fourteen thirty") parse as
   exact clock components and compare against the offered
   combo. Matching forms canonicalise and commit ("1030"
   at Thu 10:30, "1400"/"fourteen hundred" at Thu 2 p.m.,
   "1100"/"eleven hundred" at Fri 11 a.m. cancel,
   "1500"/"fifteen hundred" today-3 callback,
   "1000"/"ten hundred" tomorrow-10 callback, slot
   "wednesday at 0915" picks the Wednesday (sooner) chip);
   mismatching forms clarify at every beat, including exact
   on-the-hour forms ("1000" is 10:00, not the bare hour
   "at ten" for a 10:30 slot), invalid digit tokens
   ("1099"), and meridiem part mismatches ("1030 pm",
   "1400 am", "two am" at the 2 p.m. confirm). A bare
   24-hour at-hour ("today at 15") names the offered hour.
   Root-cause find: "ten/eleven hundred" was being eaten by
   the generic -ed removal-participle except-final
   ("hundred" ends in -ed after a ten/eleven except-value);
   hundred is now exempt from that class.
4. **Willingness heads (HIGH).** Count/sign/lock/book/
   pencil/slot/write/add/tee/chalk/pop/squeeze/ink/mark/
   note/jot/register/enrol/put + me/us + in/up/down (plus
   lock it/that/this in) are tail-guard soft heads:
   wrong-action tails clarify ("count us in to move it" at
   book-confirm, "lock me in to book it" / "sign us up to
   book it" at cancel-confirm, "lock me in to book it" at
   move), wrong-value tails clarify ("lock me in for
   friday" at cancel-confirm, "count us in for friday
   morning" at book-confirm); bare and right-action /
   matching-value forms commit ("count us in", "lock me in
   for thursday morning", "count us in to cancel it").
5. **Preference finals (HIGH/MEDIUM + LOW clears).**
   <value> all day / all <value> / all the way / every
   time, heart-says, vote-is / gets-my-vote, hands-down
   and leaning frames join the value-aware preference-final
   class at every beat: a non-offered value clarifies
   whatever affirmed before it ("yes cancel it, friday all
   day", "today at three, friday all day", "thursday
   morning, friday all day", "my heart says friday" at
   handoff), a matching value affirms/resolves ("my heart
   says thursday morning", "thursday morning gets my vote
   / hands down / all day", slot "my heart says thursday
   afternoon", neg "my heart says tomorrow morning"). At
   cancel-confirm a preference final never affirms the
   cancel. A residual all-day duration with no stated
   value ("yes book it all day") clarifies. Hands-down is
   exempted from the trailing-down antonym withdrawal.
6. **Deference (MEDIUM).** The as-you-see-fit family
   generalises: as you see fit / think best / think fit /
   wish / prefer / like, however you see fit, do what you
   think best, whatever you think best, you think best, in
   your hands / your hands clarify at every beat. Sit/bow/
   count-out, skip/pass/miss/leave this round/one/turn,
   give-it-a-bye and rain-check withdrawal finals are in
   the same leak guard.
7. **LOW matching clears.** Month + word-ordinal and
   abbreviated-month dates canonicalise ("december
   seventeenth", "dec 17", "dec seventeenth", "the 17th of
   december", "december 17 2026", "december eleventh" at
   Sam, slot "wednesday december sixteenth" / "thursday
   december seventeenth afternoon"); a day named with an
   inconsistent date ("wednesday december seventeenth",
   "thursday december eleventh") clarifies. Marker + clear
   final supersedes withdrawal/deference/preference/party/
   offset prefixes ("sit this one out, actually yes book
   it", "in your hands, actually yes book it", "as you see
   fit, actually yes book it", "friday all day, actually
   yes book it"); a marker final naming an action not on
   offer clarifies ("in your hands, actually cancel it" at
   book-confirm, "sit this one out, actually book it" at
   cancel-confirm). Bare offered value + for me/us affirms
   at a yes beat; "book it for myself" commits.

## Verification (same local build)

Builder probe `scripts/verify-phase8-d34-fixround.mjs`:
**740/740 passed** — matcher 706 cases across confirmAM
(Thu 10:30), confirmPM (Thu 14:00), slot, Sam cancel-confirm
(Fri 11:00), moveAM, movePM, callback negotiation (today
15:00 / tomorrow 10:00) and handoff, plus 34 E2E/390px/
console checks. **Zero rejected-value/wrong-action commits,
zero leaks, clear rate 119/119.** All D-34 QA examples plus
several hundred fresh unseen party/offset/HHMM/willingness/
preference/deference/withdrawal/date rotations.

Independent D-33 probe re-run on the same build:
**749/750**, matcher 715, zero rejected commits, zero leaks,
clear 91/92. The sole failure is that probe's slot expectation
`wednesday at 0915 -> ~wednesday`: the Wednesday slot chip is
labelled "I need something sooner" (slotId wed-am), so no
matcher return can contain "wednesday"; the utterance now
picks that Wednesday chip via the canonicalised 9:15 clock,
which the builder probe asserts as `~sooner`. Judged a probe
label expectation, not a matcher defect.

E2E (stubbed SpeechRecognition, headless, no mic): Maya
confirm "book it for me plus one / for us three / the
thursday after / in two weeks / at 1045 / count us in to
move it / friday all day final / as you see fit final /
december eighteenth / my heart says friday / sit this one
out" store/advance nothing; clear "book it december
seventeenth / at 1030 / my heart says thursday morning"
complete; confirmPM "book it at 1030" stores nothing, clear
"at 1400 / fourteen hundred" complete. Sam "lock me in to
book it / count us in to move it / friday all day / cancel
at 1030 / as you see fit / plus one / in two weeks" cancel
nothing; clear "cancel friday at 1100" and "lock me in to
cancel it" cancel. Callback scene "yes, as you see fit /
sit this one out / in your hands / friday all day" stay
Scheduled, nothing stored; clear "yes please" resolves.
Negotiation clear "today at 1500" stores the 3:00 callback.
390px zero overflow; zero console/page errors.

Regression on the same build: D-33 1012/1012, D-32 1411/1411,
D-31 2265/2265, D-30 2956/2956, D-29 2154/2154, D-28
885/885, D-27 773/773, D-26 678/679, D-25 569/570 — the sole
D-26/D-25 failure is the documented superseded case ("book
thursday afternoon please" at a Thursday-morning confirm
clarifies, the D-32 full-value rule itself).
Lint 0 errors (7 pre-existing warnings), build clean.
File sizes: matcher-lexicon.tsx 85,239 B, demo.tsx 83,084 B,
matcher-correction.tsx 75,937 B, matcher.tsx 71,169 B,
matcher-tail.tsx 57,112 B — every `app/*.tsx` under the
92,160 B cap.

Production https://pip-ai-reception-desk-rtumma756.vercel.app
unchanged (plain HTTPS GET, no Vercel API): md5
`f08c92a6c5621a08eeb24cdbcd836f8d` (Phase 7). Preview deploy
pending the Vercel upload rate limit (429); parent merges
after independent re-QA. Builder does not hand over.
