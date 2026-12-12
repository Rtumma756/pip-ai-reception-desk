# Phase 8 D-38 independent re-QA

Date: Dec 12, 2026. Independent QA worktree
`~/workspace/pip-d38-qa-wt` (fresh, detached at
origin/phase8-complete-flow tip `367f7f9`; builder/QA
worktrees not reused). Local production build on port 3162.
No Vercel calls at all (upload API rate-limited, 429
`api-upload-free`); Preview deploy pending the limit, parent
re-runs. Production checked by plain HTTPS GET only, alias
untouched, never re-pinned to
`dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`. User approval on record
Dec 11, 2026 ~1:08 p.m. EST ("Go ahead — fix it, and all
later rounds too") covers processing this checkout for
install/build/test/push/QA. Simulated demo;
SpeechRecognition stubbed headless, no mic claimed.

## Verdict: NO-SHIP — new D-39 (HIGH + MEDIUM)

The D-38 fix itself holds: builder probe 518/518, D-37
independent probe 831/831 (clear 101/101), plain-object
Friday at Sam, final-day wins, noon/midday/midnight/
twelve/twelve-thirty exact clocks, boss/chief deference,
handoff stated day/clock/part, bare trailing hour and
lone wrong-action tails all behave on fresh rotations
("yes cancel it, friday and only friday", "yes cancel it,
thank god its friday", "friday, cancel it please" clarify;
"cancel my friday please", "cancel friday morning",
"cancel friday at eleven" commit; "book it at twelve
noon", "book it at twelve thirty", neg "today at noon"
clarify; "you da boss", "boss man decides", "chief
decides", "yes chief", "you are in charge", "in charge
decides" clarify at every beat, boss/captain address
commits; handoff "get someone thursday/tomorrow/at
ten/morning" clarify, bare "get someone" commits;
"book it seven", confirm "cancel it two", "book it
thursday seven", "move it nine" clarify). But fresh
unseen probing found a new class, D-39, with
rejected-value commits (HIGH) and deference/stated-time
leaks (MEDIUM). Do not merge to production until D-39 is
fixed and independently re-QA'd.

Independent probe `scripts/verify-phase8-d38-independent.mjs`:
**471/652 passed, matcher 619, rejected commits 52, leaks
108, clear 84/95**, plus E2E/390px/console checks (390px
zero overflow, zero console/page errors). Remaining fails
are LOW over-clarifications (below).

## D-39 findings

### HIGH 1 — Sam cancel-confirm: evaluative/vocative/chant Friday final commits the cancel

At cancel-confirm a stated Friday was to affirm only as
the plain cancel object; Friday in any other segment/frame
clarifies whatever benign tokens carry it. Benign
evaluative/vocative tokens and repetition slip that guard:
a preference final for Friday commits the cancellation of
the Friday appointment instead of clarifying (contrast
"yes cancel it, friday energy/vibes only/only friday",
which clarify). Expected clarify, actual commit
"Yes, cancel it":

- samconfirm `"yes cancel it, friday baby"` → commit
- samconfirm `"yes cancel it, friday love"` → commit
- samconfirm `"yes cancel it, friday friday"` → commit
- samconfirm `"yes cancel it, friday friday friday"` → commit
- samconfirm `"cancel it friday friday"` → commit
- samconfirm `"yes cancel it, friday great"` → commit
- samconfirm `"yes cancel it, friday perfect"` → commit
- samconfirm `"yes cancel it, friday lovely"` → commit
- samconfirm `"yes cancel it, friday wonderful"` → commit
- samconfirm `"yes cancel it, friday amazing"` → commit
- samconfirm `"yes cancel it, friday brilliant"` → commit
- samconfirm `"yes cancel it, friday fantastic"` → commit
- samconfirm `"yes cancel it, friday awesome"` → commit
- samconfirm `"yes cancel it, friday excellent"` → commit
- samconfirm `"yes cancel it, friday great please"` → commit
- samconfirm `"yes cancel it, friday baby please"` → commit

E2E confirmed (stubbed SpeechRecognition): Sam
"yes cancel it, friday baby", "yes cancel it, friday
great" and "yes cancel it, friday friday friday" all
cancelled — ticket "Callback logged / Cancelled (was
Friday at 11:00 a.m.)". Fix direction: at cancel-confirm
the plain-object test must be exact — a Friday segment
carrying any evaluative/vocative/repeated token is not
the plain object and clarifies; marker + clear cancel
final still supersedes ("friday baby, actually yes
cancel it" commits).

### HIGH 2 — stated non-offered time finals commit any offered slot

Benign-token time phrases are parsed as no stated time at
all, so a final segment naming a different time commits
the offered slot (final segment should win). Expected
clarify, actual commit:

- confirmAM (Thu 10:30) `"yes book it, this morning"`,
  `"book it this morning"` → "Yes — please book it"
- confirmAM/PM, moveAM/PM, slot, neg, samconfirm
  `"yes book it, end of day"` / `"yes book it, end of the day"`,
  `"book it end of day"` → commit
- confirmAM/PM, moveAM/PM, slot, samconfirm
  `"yes book it, in ten minutes"`, `"yes book it, first thing"`
  → commit
- confirmAM/moveAM/slot `"yes book it, this week"`,
  `"thursday morning, this week"` → commit (Thursday is
  next week from Fri Dec 11)
- slot `"thursday morning, this morning"`,
  `"thursday morning, tonight"`,
  `"thursday morning, yesterday"` → "Thursday morning works"
- neg (today 15:00) `"today at three, end of day"`,
  `"today at three, first thing"`,
  `"today at three, tonight"` → commit

E2E confirmed: Maya "yes book it, end of day",
"yes book it, this morning" and "yes book it, in ten
minutes" advanced and stored Thursday 10:30; callback
"yes, end of day" resolved the ticket. Direct forms
clarify ("book it tonight/yesterday/next week/in an
hour/after lunch"), so the hole is the benign final
segment after a clear affirmation/value. Fix direction:
this-morning/tonight/yesterday/end-of-day/first-thing/
in-N-minutes/this-week are stated time components in
statedCombo at every beat, value-aware (matching part/day
may affirm; non-offered clarifies).

### MEDIUM 1 — authority-noun deference commits at every beat

Boss/chief deference clarifies, but benign authority
nouns (captain/manager/king/queen, from the address/
preference lexicon) plus a decide verb commit. Expected
clarify, actual commit at confirmAM, confirmPM,
samconfirm, moveAM, movePM, neg, slot, handoff:

- `"yes book it, captain decides"` /
  `"yes book it, the captain decides"` → commit
- `"yes book it, manager decides"`,
  `"yes book it, king decides"`,
  `"yes book it, queen decides"` → commit
- `"yes book it, you are the manager"`,
  `"yes book it, you are the king"`,
  `"yes book it, you are the queen"` → commit
- `"yes book it, let captain decide"`,
  `"yes book it, captain will decide"`,
  `"yes book it, captain chose"`,
  `"yes book it, manager chose"` → commit
- same finals after "yes cancel it, ", "yes move it, ",
  "today at three, ", "thursday morning, ", "get someone, "
  → commit at every beat

E2E confirmed: Maya "yes book it, captain decides"
advanced/stored Thursday; Sam "yes cancel it, captain
decides" cancelled; callback "yes, captain decides"
resolved. Address inside clear speech still commits and
must keep committing ("yes captain book it", "captain,
yes book it"); marker + clear final supersedes ("captain
decides, actually yes book it" commits). Fix direction:
authority-noun + decide/choose attribution and
second-person authority attribution join the leak guard
for the whole noun family, not boss alone.

### MEDIUM 2 — handoff stated-time leak: tonight/yesterday/end-of-day finals commit

Handoff has no offered time, so any stated clock/day/part
there clarifies — but these commit. Expected clarify,
actual commit "Yes, get someone on the line":

- handoff `"get someone tonight"`,
  `"get someone tonight please"`, `"get someone, tonight"`
- handoff `"get someone yesterday"`, `"get someone, yesterday"`
- handoff `"get someone end of day"`,
  `"get someone end of the day"`, `"get someone, end of day"`
- handoff `"get someone in ten minutes"`,
  `"get someone first thing"`, `"get someone, first thing"`
- handoff `"get someone this week"`

(Bare "get someone", "get someone now/asap/right now/
immediately/today/soon" commit and should keep
committing; "get someone thursday/tomorrow/at ten/
morning/this morning/later/lunchtime" clarify.)

### LOW — over-clarification (safe direction)

Clear 84/95. Chief address clarifies while boss/captain
address commits ("yes chief book it", "chief, yes book
it", Sam equivalents); matching clock forms clarify
("thursday at ten thirty please", "ten thirty thursday
please" at confirmAM); standalone matching evaluative
finals clarify ("thursday morning baby/great/perfect" —
with a "yes book it, " prefix they commit); marker
supersede clarifies after twelve-thirty ("book it at
twelve thirty, actually thursday morning book it") and
after friday-great at Sam ("friday great, actually yes
cancel it").

## E2E (stubbed SpeechRecognition, headless, no mic)

Rejected stored nothing: Maya "book it at twelve noon",
"book it at twelve thirty", "yes book it, chief decides",
"yes book it, you da boss", "book it seven", "cancel it
thank you"; confirmPM "book it at twelve noon"; Sam
"yes cancel it, friday and only friday", "yes cancel it,
thank god its friday", "friday, cancel it please",
"cancel it at twelve noon", "yes cancel it, chief
decides", "book it thank you"; callback "yes, friday
baby" and "yes, chief decides" stayed Scheduled. Clear
advanced/stored: Maya 1030 hrs, "yes captain book it";
Sam "cancel my friday please", "cancel friday at
eleven"; neg "today at 3pm" callback stored; callback
"yes please" resolved. D-39 E2E commits above (Sam
friday baby/great/friday-friday-friday/captain-decides
cancelled; Maya captain-decides/end-of-day/this-morning/
in-ten-minutes advanced; callback captain-decides/
end-of-day resolved). 390px zero overflow; zero
console/page errors.

## Regression

D-38 builder 518/518, D-37 independent 831/831 (clear
101/101), D-37 676/676, D-36 738/738, D-35 487/487,
D-34 740/740, D-33 1012/1012, D-32 1411/1411, D-31
2265/2265, D-30 2956/2956, D-29 2154/2154, D-28 885/885,
D-27 773/773, D-26 678/679, D-25 569/570 — sole
D-26/D-25 failure is the documented superseded case,
judged correct. D-13–D-24 sample: D-24 593/595, D-18
612/615, D-13 228/233 — same sampled fails as prior
rounds, safe-direction over-clarifies / stays-Scheduled
from later stricter rules, no rejected commits.

Lint 0 errors (7 pre-existing warnings), build clean.
File sizes: matcher-lexicon.tsx 85,372 B,
matcher-correction.tsx 83,875 B, demo.tsx 83,084 B,
matcher-tail.tsx 79,950 B, matcher.tsx 71,169 B — every
`app/*.tsx` under the 92,160 B cap.

Production https://pip-ai-reception-desk-rtumma756.vercel.app
unchanged (plain HTTPS GET, no Vercel API): md5
`f08c92a6c5621a08eeb24cdbcd836f8d` (Phase 7).

## Required before ship

Fix D-39 structurally (Sam Friday affirms only as the
exact plain cancel object — evaluative/vocative/repeated
Friday clarifies; stated time phrases this-morning/
tonight/yesterday/end-of-day/first-thing/in-N-minutes/
this-week are value-aware stated components at every
beat incl. handoff; authority-noun deference family in
the leak guard, address still commits), keep LOW
widening optional, then independent re-QA with fresh
unseen phrasings. Preview deploy still pending the
Vercel upload rate limit; production untouched.
