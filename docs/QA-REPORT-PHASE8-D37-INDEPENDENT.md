# Phase 8 D-37 independent re-QA

Date: Dec 12, 2026. Independent QA worktree
`~/workspace/pip-d37-qa-wt` (fresh, detached at
origin/phase8-complete-flow tip `126dc4b`; builder/QA
worktrees not reused). Local production build on port 3160.
No Vercel calls at all (upload API rate-limited, 429
`api-upload-free`); Preview deploy pending the limit, parent
re-runs. Production checked by plain HTTPS GET only, alias
untouched, never re-pinned to
`dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`. User approval on record
Dec 11, 2026 ~1:08 p.m. EST ("Go ahead — fix it, and all
later rounds too") covers processing this checkout for
install/build/test/push/QA. Simulated demo;
SpeechRecognition stubbed headless, no mic claimed.

## Verdict: NO-SHIP — new D-38 (HIGH + MEDIUM)

The D-37 fix itself holds: builder probe 676/676, D-36
independent probe 563/563 (clear 135/135), team/long-live/
jam/king/or-bust frames and digit-meridiem clocks behave at
every beat, and the final-day guard catches unknown-frame
non-offered days after an offered value at slot/neg/confirm/
move ("thursday morning, friday vibes only", "today at
three, monday energy" clarify). But fresh unseen probing
found a new class, D-38, with rejected-value commits
(HIGH) and deference/clock leaks (MEDIUM). Do not merge to
production until D-38 is fixed and independently re-QA'd.

Independent probe `scripts/verify-phase8-d37-independent.mjs`:
**773/831 passed, matcher 800, rejected commits 15, leaks
10, clear 74/101**, plus E2E/390px/console checks (390px
zero overflow, zero console/page errors). Remaining fails
are LOW over-clarifications (below).

## D-38 findings

### HIGH 1 — Sam cancel-confirm: single Friday in a benign unknown frame commits the cancel (builder residual, confirmed)

The builder-flagged residual is real. At cancel-confirm a
single stated Friday reads as the cancel object when the
frame tokens are benign, so a preference final for Friday
commits the cancellation of the Friday appointment instead
of clarifying (contrast "yes cancel it, team friday",
which clarifies). Expected clarify, actual commit
"Yes, cancel it":

- samconfirm `"yes cancel it, only friday"` → commit
- samconfirm `"yes cancel it, friday world"` → commit
- samconfirm `"yes cancel it, all friday everything"` → commit
- samconfirm `"yes cancel it, nothing but friday"` → commit
- samconfirm `"only friday, yes cancel it"` → commit

E2E confirmed (stubbed SpeechRecognition): Sam
"yes cancel it, only friday" and "yes cancel it, friday
world" both cancelled — ticket "Callback logged /
Cancelled (was Friday at 11:00 a.m.)". Other unknown frames
("friday energy", "friday forever young", "friday vibes
only", "friday mood/squad", "praise friday", "friday all
day", "friday life/mode/season/era/house/corner/camp")
clarify at Sam, so the hole is frame-token-dependent:
benign tokens (only/world/everything/nothing but) let the
Friday object exemption eat the preference final. Fix
direction: at cancel-confirm, a stated Friday that is not
in a plain object position ("cancel my friday
appointment") must clarify whatever frame carries it —
structural, not a frame list.

Related HIGH, same beat: ambiguous two-day form commits —
samconfirm `"cancel friday thursday"` → commit (expected
clarify; reverse "cancel thursday friday" and "yes cancel
it friday monday" clarify). E2E confirmed: cancelled the
Friday appointment. The final stated day (thursday,
distinct from the cancel object) is not winning at Sam.

### HIGH 2 — "midday" clock commits a non-offered time

"noon"/"midnight" clarify at confirm/Sam, but "midday"
(= 12:00) is not read as an exact clock and commits any
offered slot. Expected clarify, actual commit:

- confirmAM (Thu 10:30) `"book it at midday"` → "Yes — please book it"
- confirmPM (Thu 14:00) `"book it at midday"` → commit
- samconfirm (Fri 11:00) `"cancel it at midday"` → commit

E2E confirmed: Maya "book it at midday" advanced and
stored Thursday 10:30. Slot clarifies ("thursday at
midday"). Fix direction: midday joins noon/midnight as an
exact 12:00 clock component at every beat.

### MEDIUM 1 — "you are the boss" deference commits at every beat

Fresh deference final not in the leak guard; benign tokens
explain the residue. Expected clarify, actual commit at
confirmAM, confirmPM, samconfirm, moveAM, movePM, neg,
slot, handoff:

- `"yes book it, you are the boss"` / `"yes book it, youre the boss"` / `"yes book it, boss"` → commit
- `"yes cancel it, you are the boss"`, `"yes move it, you are the boss"`, `"today at three, you are the boss"`, `"thursday morning, you are the boss"`, `"get someone, you are the boss"` → commit

E2E confirmed: Maya "yes book it, you are the boss"
advanced/stored Thursday. ("you da boss", "the boss has
spoken" clarify.) Other fresh deference clarified at every
beat: your shout/pick, you choose/decide, whatever you
think best, i trust your judgement, you know best,
surprise me, dealers choice, leave it with you, in your
hands, you are in charge, pick/choose/decide for me, no
preference from me, i am easy either way, anything goes,
you steer.

### MEDIUM 2 — handoff clock leak: noon/midday final commits

- handoff `"get someone at noon"` → commit (expected clarify)
- handoff `"get someone at midday"` → commit

("get someone at midnight/twelve" clarify; digit-meridiem
handoff clocks clarify.)

### LOW — over-clarification (safe direction)

Clear 74/101. Matching unknown-frame preference finals
clarify ("thursday morning vibes only/energy", "only
thursday morning", "today energy" at neg); marker
supersede after an unknown frame clarifies ("friday
energy, actually yes book it", "friday energy, actually
thursday morning" at slot, Sam equivalent); "you decide,
actually …" supersede clarifies at confirm/Sam/move/
handoff; matching hrs/h clocks clarify ("book it at 1030
hrs", "10:30 hrs", "1030h", Sam "cancel it at 1100 hrs");
slot correction "friday, no thursday morning" clarifies.
Matching digit/dot meridiem commits fine ("10.30am",
"2.00pm", Sam "11.00am", "ten thirty a.m.", "10h30",
"half past ten"); non-matching fresh notations clarify
("10.00am", "quarter to eleven", "1430 hrs", "15:00",
"3.30pm" at neg, noon/midnight at confirm/Sam/neg/slot).

## E2E (stubbed SpeechRecognition, headless, no mic)

Rejected stored nothing: Maya "yes book it, friday
energy", "thursday morning, friday vibes only", "book it
at 10.00am", "book it at noon", "yes book it, your shout",
"yes book it, surprise me", "friday forever young"; Sam
"yes cancel it, friday energy/forever young/vibes only",
"cancel it at 10.00am", "yes cancel it, your shout",
"cancel it at noon"; callback "yes, friday energy/your
shout/surprise me" stayed Scheduled. Clear advanced/
stored: Maya 10:30am, confirmPM 2.00pm; Sam 11.00am,
"yes please cancel it"; neg "today at 3pm" callback
stored; callback "yes please" resolved. D-38 E2E commits
above (Sam only-friday/friday-world/cancel-friday-thursday
cancelled; Maya midday/boss advanced). 390px zero
overflow; zero console/page errors.

## Regression

D-37 builder 676/676, D-36 independent 563/563 (clear
135/135), D-36 738/738 (737/738 once under parallel load,
738/738 solo re-run — timing flake, matcher 706 zero
rejected/leaks), D-35 487/487, D-34 740/740, D-33
1012/1012, D-32 1411/1411, D-31 2265/2265, D-30 2956/2956,
D-29 2154/2154, D-28 885/885, D-27 773/773, D-26 678/679,
D-25 569/570 — sole D-26/D-25 failure is the documented
superseded case, judged correct. D-13–D-24 sample:
D-24 593/595, D-18 612/615, D-13 228/233 — sampled fails
inspected (D-13 solo re-run): all safe-direction
over-clarifies / stays-Scheduled from later stricter rules
(e.g. "Thursday morning is out, Thursday afternoon" at slot
clarifies, "definitely no callback" at neg clarifies), no
rejected commits.

Lint 0 errors (7 pre-existing warnings), build clean.
File sizes: matcher-lexicon.tsx 85,343 B, demo.tsx
83,084 B, matcher-correction.tsx 81,914 B, matcher-tail.tsx
73,480 B, matcher.tsx 71,169 B — every `app/*.tsx` under
the 92,160 B cap.

Production https://pip-ai-reception-desk-rtumma756.vercel.app
unchanged (plain HTTPS GET, no Vercel API): md5
`f08c92a6c5621a08eeb24cdbcd836f8d` (Phase 7).

## Required before ship

Fix D-38 structurally (Sam single-Friday preference final
clarifies in any frame + final-day wins at Sam incl.
"cancel friday thursday"; midday exact clock every beat;
boss deference family in the leak guard + supersede;
handoff noon/midday clock leak), keep LOW widening
optional, then independent re-QA with fresh unseen
phrasings. Preview deploy still pending the Vercel upload
rate limit; production untouched.
