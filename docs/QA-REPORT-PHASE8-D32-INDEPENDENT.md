# Phase 8 D-32 independent re-QA

Date: Dec 12, 2026. Independent QA worktree `~/workspace/pip-d32-qa-wt`
(detached at `75a5c4e`, origin/phase8-complete-flow tip; builder/QA
worktrees not reused), local production build on port 3132. No Vercel
calls at all (upload API 429 `api-upload-free`); production checked by
plain HTTPS GET only, alias untouched, never re-pinned to
`dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`. User approval on record Dec 11,
2026 ~1:08 p.m. EST ("Go ahead — fix it, and all later rounds too")
covers processing this checkout for install/build/test/push/QA.
Simulated demo; SpeechRecognition stubbed headless, no mic claimed.

## Verdict: NO-SHIP — new D-33 (HIGH)

D-32 itself is fixed: same-day-different-time tails, down/game/up-for/
in-for/on-board soft heads, let-it-slide finals, rather/preference
finals and generalised deference/same-as all behave as the builder
report claims (builder probe 1411/1411 re-run green, see Regression).
The afternoon-selected confirm also works: morning speech clarifies,
afternoon speech commits. The documented superseded clear case
"book Thursday afternoon please" clarifying at a Thursday-morning
confirm is **correct behaviour, not a regression** — it names a
different part-of-day than the offered slot.

But fresh unseen phrasings one step beyond find D-33: rejected-value /
wrong-action / withdrawal commits (HIGH) and deference leaks (MEDIUM),
voice-confirmed at Maya confirm, Sam cancel-confirm and the callback
scene. No production merge until a D-33 fix round + independent re-QA.

## Independent probe

`scripts/verify-phase8-d32-independent.mjs` (own cases):
**987/1108 passed, 121 fails** — 1,073 matcher cases across
confirmAM (Thu 10:30), confirmPM (Thu 14:00), slot, Sam
cancel-confirm (Fri 11:00), moveAM, movePM, callback negotiation
(today 15:00 / tomorrow 10:00) and handoff, plus 35 E2E/390px/console
checks. **67 rejected-value/wrong-action commits, 16 leaks, clear
rate 76/102 (75%)**. 390px zero overflow; zero console/page errors.

What held (fresh phrasings): named clinic/branch/room ("book it at
the downtown clinic", "book it in room two"), duration ("book it for
an hour / forty five minutes / a double appointment"), most party
sizes ("for both of us", "for three people", "for me and my son"),
non-checkup services ("for a blood test / physio / vaccination"),
ordinal/calendar dates ("on the 18th", "on december 18"), word-clock
mismatches ("at ten forty five", "at quarter to eleven"), count-me-in
/ sign-me-up / happy-days / delighted / thrilled / put-me-down /
pencil-me-in wrong-action heads, 18 of 20 let-it-slide variants
("leave it be", "give it a rest", "skip it this time", "let it lie",
"park it for now" …), ideally/if-possible/my-preference non-offered
finals, and 26 of 28 deference/same-as variants ("whatever you think
best", "same clinic as before", "the normal time please", "your
call", "surprise me" …) all clarify. Hedged/third-party/doubt
rotations clarify. Marker + clear final supersedes.

## D-33 (new)

### HIGH — value components outside the combo model still commit

Expected clarify (stated component not in the offered combo), actual
commit, verbatim:

- Party size "two": confirmAM/confirmPM/moveAM "book it for two of
  us" / "move it for two of us" → book/move; slot "thursday
  afternoon for two of us" → Thursday afternoon; neg "today at three
  for two of us" → today 3:00; Sam "cancel it for two of us" →
  cancel. (Other party sizes clarify — "two" is read as a value that
  fits, e.g. the 2 p.m. clock, instead of a party size.)
- Service "checkup": confirmAM/confirmPM "book it for a checkup",
  moveAM "move it for a checkup", Sam "cancel the friday checkup"
  all commit. Every other named service clarifies; checkup is a
  known chip word from another scenario and leaks through.
- Relative week: confirmAM/confirmPM/moveAM "book it next thursday",
  "book it a week thursday", "book it thursday week" (and "yes …"
  forms) commit the offered this-Thursday slot.
- Digit clock with minutes: confirmAM/moveAM "book it at 10 45",
  "book it at 10 15", confirmPM "book it at 2 45", neg "today at
  3 45" commit; word forms ("ten forty five") clarify. Also
  "book it at ten to eleven" commits at confirmAM/moveAM.

### HIGH — "i am in / all in" willingness heads commit the wrong action

- confirmAM "i am in to move it", "all in to move it" → book.
- Sam cancel-confirm "i am in to book it" → **cancel** (voice E2E:
  ticket Cancelled, callback logged).
- moveAM "i am in to book it" → move.
Count-me-in/sign-me-up/happy-days wrong-action forms clarify; the
bare "in" heads were not brought under the tail guard.

### HIGH — withdrawal finals "pass this time" / "give this one a miss"

"yes book it, pass this time" and "yes book it, give this one a
miss" commit at confirmAM, confirmPM, Sam cancel-confirm, moveAM,
negotiation ("today at three, pass this time"), slot ("thursday
morning, pass this time") and handoff. Voice E2E: Maya confirm
advances/stores; callback scene "yes, pass this time" → Resolved.
The other 18 slide-family variants clarify at every beat.

### HIGH/MEDIUM — preference finals in choice/best/pick wording

At negotiation and Sam cancel-confirm only (confirm/move/handoff
clarify): "today at three, friday by choice", "… friday is my first
choice", "… first choice friday", "… friday for choice", "… friday
suits me best", "… friday works best for me", "… friday in
preference", "… my pick is friday" (and "yes cancel it, …" forms)
commit today 3:00 / the cancellation instead of clarifying the
non-offered Friday preference.

### MEDIUM — deference leaks "you know best" / "any will do"

"yes book it, you know best" and "yes book it, any will do" commit
at confirmAM, Sam, moveAM, negotiation, slot and handoff; "today at
three, like before please" / "get someone, like before please" leak
at negotiation/handoff. Voice E2E: Maya confirm advances; callback
"yes, you know best" → Resolved.

### LOW — over-clarification (safe direction), clear 76/102

Matching values that clarify: "book it at half past ten" /
"thursday at half past ten" / "move it to thursday at half past ten"
(half-past-ten = the offered 10:30), "book it on the 17th" (the
offered Thursday), "ideally thursday morning/afternoon",
"thursday morning/afternoon if possible", "ideally tomorrow
morning", "cancel it friday at eleven (please)" /
"cancel my friday at eleven appointment" (the exact existing
appointment), "lock in thursday morning/afternoon", "perfect see
you thursday (afternoon)", "book it and send a text", "pencil me in
for thursday morning", "happy days book it", "leave it be, actually
yes book it", "book it thursday afternoon, sorry thursday morning"
(final-segment correction at confirm).

## E2E (stubbed SpeechRecognition, headless, no mic)

- Maya confirmAM: "book it for two of us", "yes book it, pass this
  time", "book it next thursday", "book it at 10 45", "i am in to
  move it", "yes book it, you know best", "book it for a checkup"
  all **advance/store** (HIGH confirmed by voice). Rejected controls
  "book it at the downtown clinic", "book it at ten forty five",
  "count me in to move it", "yes book it, leave it be", "yes book
  it, ideally friday", "yes book it, whatever you think best",
  "book it on the 18th", "book it for a blood test" store/advance
  nothing. Clear "book it at half past ten" does not advance (LOW).
- Maya confirmPM: "book it thursday morning" and "book it at the
  downtown clinic" store/advance nothing; clear "yes please book it
  thursday afternoon" advances + stores.
- Sam cancel-confirm: "i am in to book it" **cancels** (HIGH);
  "cancel it on the 18th", "cancel it at ten thirty", "yes cancel
  it, skip it this time", "yes cancel it, friday if possible" cancel
  nothing; clear "cancel it friday at eleven please" does not
  advance (LOW).
- Callback scene: "yes, pass this time" and "yes, you know best"
  **resolve** (HIGH/MEDIUM); "yes, leave it be", "yes, ideally
  friday", "yes, whatever you think best", "yes, same clinic as
  before", "yes, skip it this time" stay Scheduled, nothing stored;
  clear "yes please" resolves.
- 390px zero overflow; zero console/page errors.

## Regression (same local build)

Builder probes re-run: D-32 **1411/1411** (clear 85/85), D-31
**2265/2265**, D-30 **2956/2956**, D-29 **2154/2154**, D-28
**885/885**, D-27 **773/773**, D-26 **678/679**, D-25 **569/570** —
the sole D-26/D-25 failure is the documented superseded case above,
judged correct. Sampled older probes: D-24 593/595, D-20 1192/1193,
D-16 364/372, D-13 228/233 (accumulated superseded expectations in
old probes; no new HIGH class beyond D-33 identified there).

Lint 0 errors (7 pre-existing warnings), build clean. File sizes:
matcher-lexicon.tsx 84,913 B, demo.tsx 83,084 B,
matcher-correction.tsx 72,599 B, matcher.tsx 71,138 B,
matcher-tail.tsx 34,013 B — every `app/*.tsx` under the 92,160 B cap.

Production https://pip-ai-reception-desk-rtumma756.vercel.app
unchanged (plain HTTPS GET, no Vercel API): md5
`f08c92a6c5621a08eeb24cdbcd836f8d` (Phase 7).

## Recommendation

NO-SHIP. D-33 fix round by structural class: party-size/service/
relative-week/digit-clock components into the full-value comparison
("for two of us" must not read as clock 2; "checkup" is a stated
service like any other; next/a-week/thursday-week shift the day;
digit HH MM is a clock), "i am in / all in" heads under the tail
guard, pass-this-time/give-this-one-a-miss withdrawal finals,
choice/best/pick preference finals at negotiation + cancel-confirm,
you-know-best/any-will-do/like-before deference. Then independent
re-QA. Parent merges; QA does not hand over.
