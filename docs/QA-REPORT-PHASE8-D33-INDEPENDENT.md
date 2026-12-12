# Phase 8 D-33 independent re-QA

Date: Dec 12, 2026. Independent QA worktree `~/workspace/pip-d33-qa-wt`
(detached at `e9d8e77`, origin/phase8-complete-flow tip; builder/QA
worktrees not reused), local production build on port 3134. No Vercel
calls at all (upload API 429 `api-upload-free`); production checked by
plain HTTPS GET only, alias untouched, never re-pinned to
`dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`. User approval on record Dec 11,
2026 ~1:08 p.m. EST ("Go ahead — fix it, and all later rounds too")
covers processing this checkout for install/build/test/push/QA.
Simulated demo; SpeechRecognition stubbed headless, no mic claimed.

## Verdict: NO-SHIP — new D-34 (HIGH)

D-33 itself is fixed: outside-combo party/service/week-offset/date/
digit-pair and minutes-past/to clock components, i-am-in/all-in heads,
pass-this-time/give-this-one-a-miss withdrawal finals, choice/best/
pick/ideally preference finals at every beat, you-know-best/any-will-do/
like-before deference, and the matching-value clears all behave as the
builder report claims (builder probe 1012/1012 re-run green, see
Regression). The documented superseded D-26/D-25 clear case remains
correct behaviour, not a regression.

But fresh unseen phrasings one step beyond find D-34: rejected-value /
wrong-action / withdrawal-preference commits (HIGH) and deference leaks
(MEDIUM), voice-confirmed at Maya confirm, Sam cancel-confirm and the
callback scene. No production merge until a D-34 fix round +
independent re-QA.

## Independent probe

`scripts/verify-phase8-d33-independent.mjs` (own cases):
**655/750 passed, 95 fails** — 715 matcher cases across confirmAM
(Thu 10:30), confirmPM (Thu 14:00), slot, Sam cancel-confirm
(Fri 11:00), moveAM, movePM, callback negotiation (today 15:00 /
tomorrow 10:00) and handoff, plus 35 E2E/390px/console checks.
**52 rejected-value/wrong-action commits, 8 leaks, clear rate
66/92 (72%)**. 390px zero overflow; zero console/page errors.

What held (fresh phrasings): party forms "for the family / a couple /
the whole family / my partner and me / the kids / my mum and dad / two
adults / a pair of us / plus my husband / and bring my wife"; service
nouns outside the lexicon ("for a flu shot / stitches / a scan / an
mri / a dressing change / a prescription refill / a covid booster /
travel vaccines / a smear test / a diabetes review / an inhaler review
/ my stitches out / a wart removal / ear syringing / a hearing aid
fitting / a blood pressure check / a booster jab / a tetanus shot",
"cancel the friday vaccination / flu shot / scan"); week-offset
"thursday fortnight / a fortnight thursday / in a fortnight / two
thursdays from now / the thursday after next / thursday next month";
mismatched dates ("december eighteenth", "friday the eighteenth",
"thursday the eighteenth", "wednesday the seventeenth", "dec 18") and
matching "thursday the seventeenth"; word/colon clocks ("quarter to
eleven", "five past ten", "ten forty five", "10:45", "10.45") and
matching "1030" at confirmAM / "1400" / "2pm" / "two pm" / "1100" /
"11am" / neg "3pm"; willingness heads "we are in / sign us up / put us
down / we are down to cancel/move", "count me in / sign me up for
friday", "lock me in for thursday afternoon" at confirmAM, bare and
right-action forms commit; all 14 withdrawal variants ("skip this
round", "pass on this one", "give it a bye", "sit this one out",
"take a rain check", "bow out this time", "count me out", "leave this
one", "miss this round", "give this round a miss", "pass for now",
"sit it out", "skip a turn", "pass on it this time") clarify at every
beat, marker + clear final supersedes; preference finals "friday if i
had my way / my heart says friday / friday would be my choice / if it
were up to me friday / my vote is friday / friday gets my vote /
leaning friday / i lean toward friday / friday is my leaning / friday
hands down / friday is where my heart is" clarify at every beat;
deference "in your hands / surprise me / same drill / dealers choice /
your shout / up to you entirely / whatever works for you / i trust
your judgement / leave it with you / you decide for me / any old time /
whenever suits the clinic / i will leave it to you / fit me in
wherever" clarify at every beat; hedged/third-party rotations clarify;
corrections and distinct alternatives resolve.

## D-34 (new)

### HIGH — party "plus one / us three" and offsets beyond one week commit

Expected clarify (stated component not in the offered combo), actual
commit, verbatim:

- Party plus-forms: confirmAM/confirmPM/moveAM "book it for me plus
  one", "book it for me plus two", "book it for us three" (and move
  forms) commit; slot "thursday afternoon for me plus one" picks
  Thursday afternoon; Sam "cancel it for me plus one" cancels; handoff
  "get someone for me plus one" leaks. ("for the family / a couple"
  clarify — the plus/us-<n> arithmetic forms are not party components.)
- Offset beyond one week: confirmAM/confirmPM "book it the thursday
  after", "book it in two weeks", "book it two weeks thursday",
  "book it the week after", "book it thursday in two weeks", "book it
  in three weeks", "book it a month thursday" commit the offered
  this-Thursday slot; moveAM same forms move; slot "next month
  thursday morning" picks Thursday morning, "thursday afternoon the
  week after" picks Thursday afternoon; Sam "cancel it in two weeks"
  cancels; neg "today at three in two weeks" commits today 3:00.
  (One-week forms — next/a-week/thursday-week/fortnight — clarify.)

### HIGH — run-together digit clock (HHMM) is not a clock component

- confirmAM/moveAM "book it at 1045" commits 10:30; confirmPM "book it
  at 1030" and "book it at 1430" commit 14:00; Sam "cancel it at 1030"
  cancels. Matching run-together forms commit by accident of the same
  gap ("book it at 1030" at confirmAM, "book it at 1400" at
  confirmPM, "cancel it friday at 1100"), and slot "wednesday at 0915"
  commits the wrong chip ("I need something sooner"). Colon/dotted/
  spaced forms ("10:45", "10.45", "10 45") compare correctly.

### HIGH — count-us-in / lock-me-in / sign-us-up heads commit the wrong action

- confirmAM/confirmPM "count us in to move it" → book.
- Sam cancel-confirm "lock me in to book it" → **cancel** (voice E2E:
  ticket Cancelled/Callback logged), "count us in to move it" →
  cancel, "sign us up to book it" → cancel, "lock me in for friday"
  → cancel.
- moveAM "lock me in to book it" → move; movePM "count us in to book
  it" → move.
Bare and right-action forms commit; we-are-in/sign-us-up-to-cancel at
confirm clarify. The plural/lock-me-in head variants were not brought
under the tail guard the way i-am-in/count-me-in were.

### HIGH/MEDIUM — preference final "friday all day"

"yes cancel it, friday all day" cancels at Sam (voice E2E confirmed);
"today at three, friday all day" / "… monday all day" commit at
negotiation; "thursday morning, friday all day" / "… monday all day"
pick Thursday morning at slot. Confirm/move/handoff clarify. Every
other fresh preference frame clarifies at every beat — the all-day
final is the gap, at the same neg/cancel/slot beats as D-33's
choice/best/pick gap.

### MEDIUM — deference leak "as you see fit"

"yes book it, as you see fit" commits at confirmAM/confirmPM; "yes
cancel it, as you see fit" cancels; "yes move it, as you see fit"
moves; "today at three, as you see fit" commits; "thursday morning, as
you see fit" picks; "get someone, as you see fit" leaks. Voice E2E:
Maya confirm advances/stores; callback scene "yes, as you see fit" →
Resolved. The other 14 fresh deference forms clarify at every beat.

### LOW — over-clarification (safe direction), clear 66/92

Matching values that clarify: month + word-ordinal dates ("book it
december seventeenth", "book it on thursday december seventeenth",
"book it dec 17", "book it on the 17th of december", "book it
december seventeenth afternoon", "move it december seventeenth",
"cancel it december eleventh", "cancel my friday december eleventh
appointment", slot "wednesday december sixteenth" / "thursday
december seventeenth morning/afternoon" — digit "december 17" and
bare "seventeenth" commit, the month+word form does not
canonicalise); hundred-form clocks ("book it at fourteen hundred",
"today at 1500", "today at fifteen hundred", "tomorrow at 1000",
slot "thursday at 1400"); matching preference frames ("my heart says
thursday morning/afternoon", "thursday morning/afternoon gets my
vote", "thursday morning hands down", slot/neg forms); supersede
forms "sit this one out, actually yes book it" and "in your hands,
actually yes book it".

## E2E (stubbed SpeechRecognition, headless, no mic)

- Maya confirmAM: "book it the thursday after", "book it in two
  weeks", "book it for me plus one", "yes book it, as you see fit"
  all **advance/store** (HIGH/MEDIUM confirmed by voice). Rejected
  controls "book it for the family", "book it for a flu shot", "book
  it at quarter to eleven", "book it december eighteenth", "we are in
  to cancel it", "yes book it, skip this round", "yes book it, my
  heart says friday", "yes book it, pass on this one", "yes book it,
  in your hands" store/advance nothing. Clear "book it at 1030"
  advances; clear "book it december seventeenth" does not (LOW).
- Maya confirmPM: "book it at 1030" **advances/stores** Thursday 2:00
  (HIGH); clear "book it at 1400" advances.
- Sam cancel-confirm: "lock me in to book it" **cancels** (HIGH);
  "yes cancel it, friday all day" **cancels** (HIGH); "cancel the
  friday vaccination", "yes cancel it, pass on this one", "yes cancel
  it, in your hands", "yes cancel it, sit this one out" cancel
  nothing; clear "cancel it friday at 1100" and "yes please cancel
  it" cancel.
- Callback scene: "yes, as you see fit" **resolves** (MEDIUM); "yes,
  skip this round", "yes, pass on this one", "yes, in your hands",
  "yes, sit this one out", "yes, same drill" stay Scheduled, nothing
  stored; clear "yes please" resolves.
- Negotiation clear stores the callback. 390px zero overflow; zero
  console/page errors.

## Regression (same local build)

Builder probes re-run: D-33 **1012/1012** (matcher 982, zero rejected
commits, zero leaks, clear 109/109), D-32 **1411/1411**, D-31
**2265/2265**, D-30 **2956/2956**, D-29 **2154/2154**, D-28
**885/885**, D-27 **773/773**, D-26 **678/679**, D-25 **569/570** —
the sole D-26/D-25 failure is the documented superseded case ("book
thursday afternoon please" at a Thursday-morning confirm clarifies,
the D-32 full-value rule itself), judged correct. Sampled older
probes: D-24 593/595, D-20 1192/1193, D-16 363/372, D-13 228/233
(accumulated superseded expectations in old probes; no new HIGH class
beyond D-34 identified there).

Lint 0 errors (7 pre-existing warnings), build clean. File sizes:
matcher-lexicon.tsx 84,913 B, demo.tsx 83,084 B,
matcher-correction.tsx 74,019 B, matcher.tsx 71,138 B,
matcher-tail.tsx 45,050 B — every `app/*.tsx` under the 92,160 B cap.

Production https://pip-ai-reception-desk-rtumma756.vercel.app
unchanged (plain HTTPS GET, no Vercel API): md5
`f08c92a6c5621a08eeb24cdbcd836f8d` (Phase 7).

## Recommendation

NO-SHIP. D-34 fix round by structural class: party plus/us-<n>
arithmetic forms and offsets beyond one week (in two/three weeks, the
<thursday/week> after, two-weeks-<day>, a month <day>, next-month slot
forms) into the full-value comparison; run-together HHMM as a clock
component (mismatched clarifies, matching canonicalises, incl. slot
0915 and neg 1500/1000); count-us-in / lock-me-in / sign-us-up heads
under the tail guard; "all day" preference finals value-aware at
neg/cancel/slot; "as you see fit" deference. LOW: month+word-ordinal
date and hundred-form clock canonicalisation, matching
heart/vote/hands-down preference clears. Then independent re-QA.
Parent merges; QA does not hand over.
