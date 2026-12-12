# Phase 8 D-37 fix round (builder)

Date: Dec 12, 2026. Builder worktree `~/workspace/pip-d37-wt`
(fresh, branch `phase8-d37-fix` from origin/phase8-complete-flow
tip `6c4e775`; builder/QA worktrees not reused). Local
production build on port 3158. No Vercel calls at all (upload
API rate-limited, 429 `api-upload-free`); Preview deploy
pending the limit, parent re-runs. Production checked by
plain HTTPS GET only, alias untouched, never re-pinned to
`dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`. User approval on record
Dec 11, 2026 ~1:08 p.m. EST ("Go ahead — fix it, and all
later rounds too") covers processing this checkout for
install/build/test/push/QA. Simulated demo;
SpeechRecognition stubbed headless, no mic claimed.

## Verdict: D-37 fixed locally — independent re-QA required

Both D-37 HIGH classes from independent D-36 re-QA
(`docs/QA-REPORT-PHASE8-D36-INDEPENDENT.md`) are closed by
structural class, with the LOW clear rate widened from
82/135 to 135/135 on that probe. Not a ship claim:
independent re-QA and the parent's merge/Preview still gate
production.

## Fix by class

1. **"team <day>" preference final at slot/neg/Sam (HIGH).**
   Root cause: the head frame was outside the single
   preference-frame source, team/friday are benign tokens so
   the residue backstop explained the utterance, and
   statedCombo read only the first stated day — at slot/neg
   an earlier offered value filled the combo first, at
   cancel-confirm the Friday object exemption ate the day,
   confirm/move/handoff clarified only via the smuggled-day
   rule. Fix: (go) team / long-live head frames and
   is-my-jam / is-my-vibe / is-my-thing / is-king / is-queen
   / or-bust / all-the-way-baby tail frames join the ONE
   `PREF_TAIL` + `PREF_HEAD` source in
   `app/matcher-tail.tsx` feeding the final-segment and
   residual guards, value-aware at every beat (non-offered
   clarifies incl. slot/neg/cancel, matching affirms/
   resolves, cancel-confirm never affirms, marker + clear
   final supersedes, wrong-action final clarifies, distinct
   alternative resolves its chip). Residual audit closed
   structurally: a final-day guard makes the last stated
   day win whatever frame carries it — a later distinct day
   that is not negated/excepted, a source object ("move
   friday to thursday morning"), or bare timing "today" is
   a stated final value; a non-offered final clarifies
   ("thursday morning, friday", "today at three, go monday")
   and two distinct offered days with no marker/rather/
   preference resolution clarify as ambiguous.
2. **Digit-attached meridiem hour-only clock (HIGH).**
   Root cause: statedCombo had no digit-attached meridiem
   pattern, so "at 10am" matched no clock branch and only
   the meridiem part-of-day was read — any same-part hour
   committed at confirm/move/cancel ("today at 3:30pm" also
   committed the 3:00 callback). Fix: digit meridiem clocks
   attached or spaced, hour-only or with minutes (10am,
   10 am, 10 a m, 10:30am, 1030am, 10h30am, 2:00pm) parse
   as exact clock components in statedCombo at every beat;
   matching forms canonicalise to the offered clock word
   and commit (11am Sam, 2pm confirmPM, 10:30am confirmAM,
   3pm/10am neg, 9:15am slot sooner); any remaining
   non-fitting digit-meridiem clock clarifies wherever it
   sits; invalid forms (13pm, 10:99am) clarify; marker
   supersede and negated clocks preserved.
3. **LOW over-clarification.** Matching fresh preference
   frames affirm/resolve at confirm/move/slot/neg. Fresh
   deference (ball-is-yours / you-drive / you-are-driving /
   take-the-wheel / captains-call / dealer-decides /
   you-be-the-judge / over-to-the-captain, + entirely/then/
   now variants) clarifies at every beat in the leak guard
   and supersedes with marker + clear final (wrong-action
   final clarifies). Approximator supersede ("cancel it
   around eleven, actually yes cancel it", "thursday
   morning-ish, actually thursday morning book it"),
   correction finals keeping the prefix action ("book it at
   2pm, sorry ten thirty am", "book it at three pm, sorry
   two pm", "cancel it at 10am, sorry 11am"), and leading
   discourse "cancel that, book thursday morning" commit;
   "cancel that, book thursday morning" at Sam still
   clarifies (wrong action).

## Verification

Builder probe `scripts/verify-phase8-d37-fixround.mjs`:
**676/676 passed, matcher 645, zero rejected commits, zero
leaks, clear 154/154**, plus E2E/390px/console checks.
Every D-37 QA example at confirmAM/PM, Sam cancel-confirm,
slot, negotiation, moveAM/PM, handoff, plus fresh unseen
rotations (team/go-team/long-live and fresh tail frames
wrapped and bare at every beat, residual + supersede,
final-day structural cases, digit-meridiem forms incl.
minutes/HHMM/spaced/a-m/sharp/invalid, fresh deference +
supersede, correction finals, hedged/conditional/
third-party/doubt/withdrawal/keep sample).

D-36 independent probe re-run: **563/563, zero
rejected/leaks, clear 135/135** (was 480/563, 24 rejected
commits, clear 82/135).

E2E (stubbed SpeechRecognition, headless, no mic): Maya
"book it at 10am/11am/10:45am", "yes book it, team friday",
"thursday morning, team friday", ball-is-yours, you-drive,
friday-is-my-jam, long-live-friday stored nothing;
10:30am, team-thursday-morning and ball-is-yours supersede
advanced/stored Thursday; confirmPM 2pm advanced, 3pm
stored nothing, team-thursday-afternoon advanced. Sam
"yes cancel it, team friday", "cancel it at 10am/11:30am",
go-team-friday, take-the-wheel cancelled nothing; 11am
cancelled. Callback team-friday / ball-is-yours / you-drive
/ friday-is-my-jam stayed Scheduled; clear resolved; neg
"today at 3pm" callback stored. 390px zero overflow; zero
console/page errors.

Regression: D-36 738/738, D-35 487/487, D-34 740/740,
D-33 1012/1012, D-32 1411/1411, D-31 2265/2265, D-30
2956/2956, D-29 2154/2154, D-28 885/885, D-27 773/773,
D-26 678/679, D-25 569/570 — sole D-26/D-25 failure is the
documented superseded case ("book thursday afternoon
please" at a Thursday-morning confirm clarifies, the D-32
full-value rule), judged correct.

Lint 0 errors (7 pre-existing warnings), build clean. File
sizes: matcher-lexicon.tsx 85,343 B, demo.tsx 83,084 B,
matcher-correction.tsx 81,914 B, matcher-tail.tsx 73,480 B,
matcher.tsx 71,169 B — every `app/*.tsx` under the
92,160 B cap.

Production https://pip-ai-reception-desk-rtumma756.vercel.app
unchanged (plain HTTPS GET, no Vercel API): md5
`f08c92a6c5621a08eeb24cdbcd836f8d` (Phase 7).

Residual risks: preference/deference frame space is open —
a wholly new benign-token frame naming a non-offered day
after an offered value is now caught by the final-day
guard at slot/neg/confirm/move, but at cancel-confirm a
single stated Friday in an unknown frame can still read as
the cancel object; new clock notations one step beyond
digit-meridiem (e.g. word-attached forms) would need the
same exact-component treatment; pre-existing over-clarifies
remain ("tomorrow morning doesn't work, today at three" at
neg, "book thursday morning not friday" at confirmAM).
Preview deploy still pending the Vercel upload rate limit;
production untouched. Independent re-QA required before
any production merge.
