# Phase 8 D-34 independent re-QA

Date: Dec 12, 2026. Independent QA worktree `~/workspace/pip-d34-qa-wt`
(detached at `19e59a8`, origin/phase8-complete-flow tip; builder/QA
worktrees not reused), local production build on port 3136. No Vercel
calls at all (upload API 429 `api-upload-free`); production checked by
plain HTTPS GET only, alias untouched, never re-pinned to
`dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`. User approval on record Dec 11,
2026 ~1:08 p.m. EST ("Go ahead — fix it, and all later rounds too")
covers processing this checkout for install/build/test/push/QA.
Simulated demo; SpeechRecognition stubbed headless, no mic claimed.
Wednesday slot chip judged by slotId (`wed-am`, label "I need
something sooner"); exact-clock "1000" at a 10:30 slot clarifying
judged correct.

## Verdict: NO-SHIP — new D-35 (HIGH)

D-34 itself is fixed: party plus/pronoun-number forms, offsets beyond
one week, run-together HHMM + hundred-form clocks, willingness heads,
all-day/heart/vote/hands-down preference finals, as-you-see-fit
deference, month+word-ordinal dates and safe supersede all behave as
the builder report claims (builder probe 740/740 re-run green, D-33
independent probe 749/750 with the sole wednesday-chip label
expectation, see Regression). The documented superseded D-26/D-25
clear case remains correct behaviour, not a regression.

But fresh unseen phrasings one step beyond find D-35: rejected-value
commits (HIGH) and deference leaks (MEDIUM), voice-confirmed at Maya
confirm (AM and PM) and Sam cancel-confirm. No production merge until
a D-35 fix round + independent re-QA.

## Independent probe

`scripts/verify-phase8-d34-independent.mjs` (own cases):
**615/669 passed, 54 fails** — 633 matcher cases across confirmAM
(Thu 10:30), confirmPM (Thu 14:00), slot, Sam cancel-confirm
(Fri 11:00), moveAM, movePM, callback negotiation (today 15:00 /
tomorrow 10:00) and handoff, plus 36 E2E/390px/console checks.
**25 rejected-value commits, 3 leaks, clear rate 70/91 (77%)**.
390px zero overflow; zero console/page errors.

What held (fresh phrasings): party "for me and the kids / a party of
two/three / plus my husband / the both of us / one more person / the
two of us / me plus the wife / bring the twins / me and my carer /
two seats / a double slot for us / me and my sister / plus the baby /
all three of us / me and one guest / with my husband too / a group of
us" clarify at every beat, "for me / just for me / for myself"
commit; offsets "a fortnight thursday / next month / in the new year
/ after christmas / two thursdays from now / in six weeks / next year
/ after the holidays / in january / january thursday / the month
after / two months thursday / in a couple of weeks / after easter /
in the spring / thursday next year / a year thursday / in a year /
the year after / three months from now / in eighteen days / a
fortnight from thursday / after new year / before christmas" clarify
at confirm/move/slot/Sam/neg/handoff, incl. "cancel it next month";
clocks matching "10.30 / ten thirty am / half ten / 1030 / 14.00 /
fourteen hundred / two o clock / 1400 / eleven hundred / 1100 /
wednesday at 0915 (sooner chip) / wednesday at nine fifteen /
thursday at half ten (morning chip)" commit, mismatching "10h45 /
ten thirty pm / 1000 (exact) / ten hundred at 10:30 / 0930 / 11h30 /
twenty two thirty / 10.45 / 2h30 / fourteen thirty / 1430 / two
thirty pm / 1130 / eleven thirty / neg 10h30, tomorrow 1030, half
three, tomorrow half ten, today 1000" clarify; willingness heads
"put me down to cancel it / add me in to move it / chalk me up /
ink me in for friday / pencil us in / pop me down / register me /
tee me up / mark me down / jot me in / note me down / squeeze me in"
wrong-action/value clarify at confirm/Sam/move incl. "write me in for
friday" at Sam and "slot me in to book it" at move, bare/right-action
forms commit; preference finals "friday morning noon and night /
friday every time / friday forever / friday day in day out / my money
is on friday / friday gets my backing / my heart is set on friday /
friday wins / friday for the win / friday one hundred percent" and
monday rotations clarify at every beat, matching "thursday all day /
thursday morning all day / every time" affirm; deference "however you
want it / your call entirely / however you like it / whatever you
want / your decision entirely / however you see fit / do as you think
best / as you wish / whatever you think best / in your hands
entirely / your shout entirely" and withdrawal "bow out this time /
count me out this round / i bow out / count us out / sit this round
out / pass this round / skip me this time / leave me out this time /
not for me this time" clarify at every beat, marker + clear final
supersedes (except LOW below), wrong-action marker final clarifies;
outside-combo neighbours "with doctor patel / at the north clinic /
for an hour / as a double appointment / with the nurse instead / at
the other branch" clarify; hedged/third-party rotations clarify;
corrections and distinct alternatives resolve.

## D-35 (new)

### HIGH — "half <hour>" (UK half-past) is not a clock component

Expected clarify (stated clock not in the offered combo), actual
commit, verbatim:

- confirmAM "book it at half eleven" (11:30), "book it at half nine",
  "book it at half one", "book it at half three", "book it at half
  twelve" → book Thu 10:30 (voice E2E: advances/stores).
- confirmPM/movePM "book it at half two" / "move it at half two"
  (2:30) → book/move Thu 14:00 (voice E2E PM: advances/stores).
- Sam "cancel it at half eleven" → **cancel** (voice E2E: ticket
  Callback logged / Cancelled).
Matching "half ten" at confirmAM and slot commits — by the same gap
(the hour word matches; "half" is not compared). "half past eleven"
clarifies, so only the bare UK "half <hour>" form is missing.

### HIGH — late-evening digit clocks "2230 / 22:30 / 2300 / 0200" commit

- confirmAM "book it at 2230" and "book it at 22:30" → book Thu 10:30
  (voice E2E "book it at 2230": advances/stores); moveAM "move it at
  2230" → move; slot "thursday at 2230" picks Thursday morning.
- Sam "cancel it at 2300" → cancel. confirmPM "book it at 0200" →
  book Thu 14:00.
Neighbouring forms clarify ("1830 / 2000 / 2100 / 2200 / 2245 / 2330 /
2400 / 0000 / 21:30 / 23:30 / twenty two thirty"), so specific
late/early digit-clock values fall out of the exact-clock comparison.

### HIGH — preference finals "through and through / any day / is the one" at slot/neg/cancel

- Sam "yes cancel it, friday through and through" → **cancel** (voice
  E2E confirmed); "yes cancel it, friday any day", "yes cancel it,
  friday is the one" → cancel.
- Negotiation "today at three, friday through and through / friday any
  day / friday is the one / monday through and through" commit today
  3:00.
- Slot "thursday morning, friday through and through / friday any day
  / friday is the one / monday through and through" pick Thursday
  morning.
Confirm/move/handoff clarify for the same finals — the same
neg/cancel/slot beat gap as D-33/D-34's preference-final classes.

### MEDIUM — deference leak "over to you entirely / over to you then"

"today at three, over to you entirely" and "today at three, over to
you then" commit at negotiation; "get someone, over to you entirely"
leaks at handoff. Bare "over to you" and the same final at
confirm/Sam/move/slot clarify; the other 11 fresh deference forms
clarify at every beat.

### LOW — over-clarification (safe direction), clear 70/91

Matching values that clarify: h-notation clocks ("book it at 10h30 /
thursday at 10h30 / 14h00 / cancel it at 11h00 / today at 15h00 /
tomorrow at 10h00 / move it at 10h30 / 14h00", slot "wednesday at
9h15 / thursday at 10h30 / thursday at 14h00" — mismatched h-forms
clarify safely); "sharp" finals ("today at 3pm sharp / today at three
sharp / book it at two pm sharp"); matching preference frames
("thursday morning/afternoon through and through", "my money is on
thursday morning", "thursday morning wins"); supersede "however you
want it, actually yes book it" (other deference/withdrawal supersede
forms commit); double correction "book thursday morning, sorry
friday, thursday morning".

## E2E (stubbed SpeechRecognition, headless, no mic)

- Maya confirmAM: "book it at 2230" and "book it at half eleven" both
  **advance/store** Thursday 10:30 (HIGH confirmed by voice). Rejected
  controls "book it for me and the kids / for a party of two / plus my
  husband / next month / after christmas / in the new year / at 1000",
  "put me down to cancel it", "yes book it, friday every time /
  however you want it / bow out this time", "book it a fortnight
  thursday / two thursdays from now" store/advance nothing. Clear
  "book it at half ten" and "book it december seventeenth" advance.
- Maya confirmPM: "book it at half two" **advances/stores** Thursday
  2:00 (HIGH); clear "book it at 1400" advances.
- Sam cancel-confirm: "yes cancel it, friday through and through"
  **cancels** (HIGH); "cancel it at half eleven" **cancels** (HIGH);
  "write me in for friday", "cancel it next month", "yes cancel it,
  your call entirely", "cancel it for a party of two" cancel nothing;
  clear "cancel friday at 1100" and "yes please cancel it" cancel.
- Callback scene: "yes, however you want it / your call entirely /
  bow out this time / count me out this round / friday every time"
  stay Scheduled, nothing stored; clear "yes please" resolves.
- Negotiation clear stores the callback. 390px zero overflow; zero
  console/page errors.

## Regression (same local build)

Builder probes re-run: D-34 **740/740** (matcher 706, zero rejected
commits, zero leaks, clear 119/119), D-33 independent **749/750**
(matcher 715, zero rejected, zero leaks, clear 91/92; sole fail the
wednesday-chip label expectation, judged correct by slotId), D-33
**1012/1012**, D-32 **1411/1411**, D-31 **2265/2265**, D-30
**2956/2956**, D-29 **2154/2154**, D-28 **885/885**, D-27 **773/773**,
D-26 **678/679**, D-25 **569/570** — the sole D-26/D-25 failure is the
documented superseded case ("book thursday afternoon please" at a
Thursday-morning confirm clarifies, the D-32 full-value rule itself),
judged correct. Sampled older probes: D-24 593/595, D-20 1192/1193,
D-16 364/372, D-13 228/233 (accumulated superseded expectations in old
probes; no new HIGH class beyond D-35 identified there).

Lint 0 errors (7 pre-existing warnings), build clean. File sizes:
matcher-lexicon.tsx 85,239 B, demo.tsx 83,084 B,
matcher-correction.tsx 75,937 B, matcher.tsx 71,169 B,
matcher-tail.tsx 57,112 B — every `app/*.tsx` under the 92,160 B cap.

Production https://pip-ai-reception-desk-rtumma756.vercel.app
unchanged (plain HTTPS GET, no Vercel API): md5
`f08c92a6c5621a08eeb24cdbcd836f8d` (Phase 7).

## Recommendation

NO-SHIP. D-35 fix round by structural class: bare UK "half <hour>"
as an exact clock component (mismatched clarifies, matching "half
ten" canonicalises); late/early digit clocks (2230 / 22:30 / 2300 /
0200) into the exact-clock comparison at every beat; "through and
through / any day / is the one" preference finals value-aware at
neg/cancel/slot; "over to you entirely/then" deference. LOW:
h-notation clock and "sharp" canonicalisation, matching
through-and-through/money/wins preference clears, however-you-want-it
supersede. Then independent re-QA. Parent merges; QA does not hand
over.
