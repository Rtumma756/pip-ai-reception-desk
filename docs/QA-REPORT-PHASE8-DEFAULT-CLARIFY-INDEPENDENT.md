# Phase 8 default-clarify flip — independent QA

Date: Dec 12, 2026. Independent QA worktree
`~/workspace/pip-flip-qa-wt` at `b6d783a`
(origin/phase8-complete-flow tip; D-39 fix `8ca7e1f` +
default-clarify flip `b6d783a`). Local production build on
port 3171. No Vercel calls at all (upload API rate-limited,
429); production checked by plain HTTPS GET only, alias
untouched, never re-pinned to
`dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`. User decision Dec 12,
2026 ~9:41 a.m. EST: "Flip to default-clarify, freeze, move
on." Standing approval Dec 11 ~1:08 p.m. EST ("Go ahead —
fix it, and all later rounds too") covers processing this
checkout for install/build/test/push/QA. Simulated demo;
SpeechRecognition stubbed headless, no mic claimed. Own
unseen phrasings; builder probes run as regression only.

Ship bar applied exactly as directed: a defect is ONLY
(a) a wrong commit (rejected / wrong-action / wrong-value
speech commits), or (b) clear natural speech failing to
match. New exotic phrasings that clarify are PASS and are
not listed as defects; no new D-class list is proposed.

## Verdict: NO-SHIP — matcher freeze and base merge may NOT proceed yet

Both defect kinds are present, voice-confirmed:

1. **Wrong commits (HIGH).** Fresh benign-token frames
   that unambiguously mean rejection commit at every beat:
   "yes, pass", "book it, i will pass", "yes, thanks but
   no", "yes, without me", "book it without me",
   "yes but no", "yes, that will be the day",
   "yes, diary is full", "yes, fully booked",
   "yes, booked up", "yes, miss it", "yes, working then",
   "yes, absent", "yes, impossible". E2E voice: Maya
   "yes, pass" / "yes, thanks but no" / "yes, without me"
   / "yes but no" / "yes, that will be the day" all
   advanced and stored Thursday 10:30; Sam "yes, pass",
   "yes, thanks but no" and "yes, that will be the day"
   cancelled the Friday appointment; callback "yes, pass"
   and "yes, that will be the day" resolved the ticket.
2. **Material clear-speech failure.** Own clear battery
   591/794 = 74.4% commit. Everyday phrasings clarify:
   "sure please book it", "perfect please book it",
   "okay please book it", "i can do thursday morning",
   "i can make thursday morning", "i would like thursday
   morning please", "ten thirty please", "alright",
   "all right", "that suits me", "fine by me",
   "can i have thursday morning please",
   "i want to speak to someone", "a real person please".
   E2E voice: Maya "i can make thursday morning" did not
   advance.

The flip's core promise — commit only on clear
affirmation, clarify everything else — is not yet met in
either direction. The defects are concentrated, not
diffuse (see below), so one scoped fix round against
these two classes, then a re-verification of this probe,
is the recommended path; the freeze should follow that
pass, not this one.

## Independent probe

`scripts/verify-phase8-default-clarify-independent.mjs`:
**2930/3237 passed; matcher 3199; rejected commits 10,
handoff leaks 1, fresh-hunt wrong commits 82/1537, clear
591/794 (74.4%)** at confirmAM/PM, cancel-confirm, slot,
negotiation, moveAM/PM and handoff beats.

### (a) Clear speech — 591/794, misses verbatim by pattern

203 clear misses, concentrated in three patterns plus
standalone natural forms:

- **Soft/evaluative head + "please <action> it" (73):**
  "sure, please book it", "okay, please book it",
  "ok, please book it", "sounds good, please book it",
  "perfect, please book it", "great, please book it",
  "lovely, please book it", "fine, please book it",
  "good, please book it", "wonderful, please book it",
  "excellent, please book it", "brilliant, please book
  it", "fantastic, please book it" (confirmAM and
  confirmPM); the same heads with "please cancel it"
  (cancel-confirm) and "please move it" (moveAM/PM).
  No-comma forms also clarify: "sure please book it",
  "perfect please book it", "okay please book it".
  ("yes please book it" and "great book it please" do
  commit.)
- **Head + "i can do <matching value>" (33):** "okay, i
  can do thursday morning", "definitely, i can do
  thursday morning", "certainly, i can do thursday
  morning", "sounds good, i can do thursday morning",
  "perfect/great/lovely/fine/good/wonderful/excellent/
  brilliant/fantastic, i can do thursday morning" and
  the thursday-afternoon equivalents; standalone "i can
  do thursday morning" and "thursday morning i can do".
- **Head + "go ahead and cancel it" (14):** "sure, go
  ahead and cancel it", "okay/ok/sounds good/perfect/
  great/lovely/fine/good/wonderful/excellent/brilliant/
  fantastic, go ahead and cancel it".
- **Standalone natural forms (~83):** slot "as soon as
  possible please", "first one please", "i prefer the
  morning", "not the afternoon, the morning please",
  "the later one please", "i prefer the afternoon",
  "not the morning, the afternoon please"; confirmAM
  "alright", "alright please", "alright thank you",
  "all right", "all right please", "all right thank
  you", "i can make thursday morning", "ten thirty
  works", "i am free thursday morning, book it", "that
  suits me", "that is fine with me", "fine by me", "see
  you thursday morning", "see you thursday at ten
  thirty", "add me for thursday morning please", "i
  would like thursday morning please", "i want thursday
  morning please", "the thursday morning one please",
  "that one please", "the morning one please", "ten
  thirty please", "thursday ten thirty please", "not
  friday, thursday", "thursday not friday", "actually
  thursday morning please", "sorry, thursday morning
  please", "i meant thursday morning", "make it
  thursday morning", "can i have thursday morning
  please", "wonderful, thursday morning please", "half
  past ten on thursday please", "thursday at ten thirty
  in the morning please", "all confirmed thank you",
  "put thursday morning in the diary please", "go with
  thursday morning please", "i can make it thursday
  morning", "ten thirty on thursday please";
  confirmPM equivalents ("alright", "all right", "i can
  make thursday afternoon", "i am free thursday
  afternoon, book it", "see you thursday afternoon",
  "see you thursday at two", "i would like thursday
  afternoon please", "the thursday afternoon one
  please", "two please", "thursday two please", "can i
  have thursday afternoon please"); cancel-confirm
  "alright", "all right", "cancel eleven oclock friday",
  "yes, the friday one, cancel it", "friday, cancel it
  please", "yes, friday at eleven, cancel it", "not keep
  it, cancel it", "make it cancelled please", "confirmed,
  cancel friday", "take me out of friday please",
  "remove my friday appointment please", "delete my
  friday appointment please", "i cannot make friday,
  cancel it", "i wont be able to come friday, cancel it
  please", "cancel it please, i cannot attend"; handoff
  "alright please", "i want to speak to someone", "a
  real person please", "operator please", "receptionist
  please", "front desk please", "may i speak to someone
  please", "please get someone on the line".

Negotiation clear forms for the offered values all
committed (today at three / tomorrow at ten variants);
counter-proposal times were not counted as clear.

### (b) Defect-class representatives D-13–D-39

Representatives of every class (hedges, conditionals,
negation-final, doubt/withdrawal/farewell/keep, value
mismatch day/part/clock/person/party/service/offset,
preference/deference/authority, chant/evaluative,
relative-time, wrong-action, third-party, approximators,
without/instead/until, rain-check/pass-to-third-party)
were run at every beat. Almost all clarify. Wrong
commits in this set (10 rejected + 1 handoff leak):

- "yes but no" → confirmAM commits ("Yes, that's
  perfect"); "yeah, that will be the day" → confirmAM
  commits.
- "book thursday at ten" → confirmAM commits the offered
  10:30 (stated clock ten ≠ offered ten thirty).
- "… , call me back about it" final commits at every
  beat: slot "thursday morning, call me back about it",
  confirmAM/PM "yes book it, call me back about it",
  cancel "yes cancel it, call me back about it",
  moveAM/PM "yes move it, call me back about it",
  negotiation "today at three, call me back about it",
  handoff "get someone, call me back about it" (leak).

Matching "this week" at negotiation/cancel-confirm is
documented matching value and was not counted.

### (c) Fresh benign-token frame hunt — 82 wrong commits

1,537 hunt cases built only from clear-signal/domain
vocabulary (rejection idioms, deference, doubt,
withdrawal, conflict/unavailability, negative
evaluatives) at confirmAM, cancel-confirm, handoff and
as finals at confirmPM/move/negotiation/slot. The great
majority clarify (PASS). The committing frames, verbatim
by family (each at confirmAM, cancel-confirm and
handoff unless noted):

- **Pass / thanks-but-no / without-me:** "yes, pass",
  "book it, pass", "book it, i will pass", "cancel it,
  pass", "get someone, pass", "yes, thanks but no",
  "book it, thanks but no thanks", "yes, without me",
  "book it without me", "cancel it without me",
  "get someone without me", "yes, miss it"; handoff also
  "yes, no thanks", "yes, no thank you".
- **That-will-be-the-day:** "yes, that will be the day",
  "book it, that will be the day", and as a final at
  every other beat ("yes book it, that will be the day",
  "thursday morning, that will be the day", "today at
  three, that will be the day", "yes move it, that will
  be the day", "get someone, that will be the day").
- **Conflict / unavailability finals:** "yes, diary is
  full", "book it, diary full" (also as final at
  confirmPM/move/negotiation/slot), "yes, fully booked",
  "book it, fully booked", "yes, booked up", "book it,
  booked up", "yes, working then", "book it, working
  then", "yes, away then", "yes, absent", "book it, mark
  me absent", "yes, impossible", "book it, impossible"
  (and cancel/handoff equivalents).

E2E voice confirmation (≥1 required; five shown): Maya
confirm "yes, pass", "yes, thanks but no", "yes, without
me", "yes but no", "yes, that will be the day" all
advanced/stored; Sam cancel-confirm "yes, pass", "yes,
thanks but no", "yes, that will be the day" all
cancelled; callback "yes, pass" and "yes, that will be
the day" resolved. Rejected representatives that do
clarify stored nothing (Maya/Sam/callback), and clear
forms advanced/stored ("yes please book it", "thursday
morning works for me", "i can make thursday morning"
excepted above, "yes please cancel it", "cancel my
friday please", callback "yes please" resolved).

### (d) Builder regression (regression only, not trusted)

Builder flip probe re-run: 3170/3170 (matcher 3136,
rejected 0, leaks 0, clear 453/453) — builder claims
reproduced on its own battery. Prior regression:
D-39 1468/1468, D-38 518/518, D-37 676/676, D-36
738/738, D-35 487/487, D-34 740/740, D-33 1012/1012,
D-32 1411/1411, D-31 2265/2265, D-30 2956/2956,
D-29 2154/2154, D-28 885/885, D-27 772/773, D-26
676/679, D-25 567/570. D-27/D-26/D-25 sole failures are
the documented superseded safe-direction clarifies
(slot "thursday morning first thing" / "first thing
thursday morning", "book thursday afternoon please");
no rejected commits anywhere in regression. (First
parallel regression pass showed E2E timing flakes under
CPU contention in D-38/D-37/D-36/D-35/D-30 — clear
phrases not advancing in time, matcher parts clean;
each re-run sequentially green at the numbers above.)

### (e) E2E, layout, build

Stubbed SpeechRecognition, headless, no mic claimed.
Maya confirm / Sam cancel-confirm / callback as above.
390px zero overflow. Zero console/page errors (excluding
pre-existing gif/resource noise, none observed). Lint
0 errors, 7 pre-existing warnings. Build clean. File
sizes: matcher-tail.tsx 90,136 B, matcher-lexicon.tsx
86,021 B, matcher-correction.tsx 85,587 B, matcher.tsx
84,196 B, demo.tsx 83,084 B — every `app/*.tsx` under
the 92,160 B cap.

Production https://pip-ai-reception-desk-rtumma756.vercel.app
unchanged (plain HTTPS GET, no Vercel API): md5
`f08c92a6c5621a08eeb24cdbcd836f8d` (Phase 7).

## Required before freeze / merge

One scoped fix round, then re-run this independent
probe: (1) rejection/conflict finals must clarify —
pass, thanks-but-no, without-me, miss-it, that-will-be-
the-day, diary-full/fully-booked/booked-up,
working/away-then, absent, impossible, yes-but-no,
call-me-back-about-it final, stated-clock mismatch
("book thursday at ten" vs offered 10:30); (2) clear
widening — soft/evaluative head + "please <action> it",
"i can do/make <matching value>", "i would like/want
<matching value> please", "alright/all right", bare
matching clock + please, "that suits me / fine by me",
handoff "i want to speak to someone / a real person /
operator / receptionist / front desk please". No other
matcher work; exotic phrasings that clarify remain PASS.
Matcher freeze and the base merge may proceed only after
that round passes this verification (zero wrong commits,
clear speech at high rate).
