# Phase 8 default-clarify flip (builder)

Date: Dec 12, 2026. Builder worktree `~/workspace/pip-d39-wt`
(branch `phase8-d39-fix`, on top of D-39 fix commit
`8ca7e1f`). Local production build on port 3163. No Vercel
calls at all (upload API rate-limited, 429
`api-upload-free`); Preview deploy pending the limit, parent
re-runs. Production checked by plain HTTPS GET only, alias
untouched, never re-pinned to
`dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`. User decision Dec 12,
2026 ~9:41 a.m. EST, plain words: "Flip to default-clarify,
freeze, move on." Standing approval Dec 11 ~1:08 p.m. EST
covers processing this checkout for install/build/test/
push/QA. Simulated demo; SpeechRecognition stubbed
headless, no mic claimed.

## Verdict: flip implemented locally — independent verification required

Not a SHIP claim. One independent verification round
follows separately: clear speech still matches, D-13–D-39
classes clarify, new exotic phrasings that clarify are
PASS. Then the matcher freezes.

## Flip by class

Burden inverted in `defaultClarifyGate` (app/matcher.tsx),
run on every value beat after the correction rewrite and
all D-1–D-39 guards (kept, not weakened). A commit must:

1. **Carry a clear signal** — affirmation head, action
   imperative, stated matching value, willingness idiom,
   participle/soft head, handoff person, sooner pick.
   No clear signal, no commit, whatever benign tokens
   carry it.
2. **Explain every dangerous-class token** inside a
   recognised clear frame. Dangerous tokens are benign
   vocabulary only safe in a specific frame: authority
   nouns (address only), preference-frame words
   (energy/vibes/world/everything/only/team/heart/vote/
   jam — matching value only), relative-time words
   (end/first/last/moment/month/year/week/early/late —
   matching phrase only), same/next/other/another/
   different/true, regular/routine/usual, existing/
   current/upcoming, whole/real/free/open/available/
   possible/suitable/convenient/suit, problem/worries
   (no-problem idiom only), wait, dental/medical, name/
   reference/digit/number/case/patient/new, oclock/
   something/anything/else, check, person/human/someone/
   anyone/line (handoff frame only), follow/own/myself/
   yourself, wheel/ball/yours/hands/live/long/sit/says/
   lean/toward, decide/choose/pick (own pick of a stated
   value only). The gate judges both the corrected text
   and the original utterance (a stripped unknown final
   segment still clarifies; marker-superseded prefixes
   and recognised clear frames are explained).
3. **Carry no benign-token idiom frame** with no clear
   affirmation meaning: six of one, yeah right, fat
   chance, in your dreams, dream on, as if, go figure,
   beats me, when pigs fly, over my dead body, flip/toss
   a coin, ask my mum/dad/wife/husband, check with, run
   it by, pending approval, in theory, on paper, more or
   less, sort/kind of, blah/yada, hopefully, fingers
   crossed, touch wood, without <verb>ing, keep the
   appointment/it/this (participle "decided to keep it"
   and "keep that one" stay clear), instead-of/before/
   after a stated value as the final segment.

Before the flip the flip probe measured **580 leaks**:
dangerous-token tails after a clear affirmation committed
at every beat ("yes book it, jam/wheel/ball/heart/vote/
yours/month/year/week/early/regular/usual/existing/free/
open/available/possible/suitable/convenient/problem/
dental/name/case/patient/same/next/oclock/something/
anything/check/person/someone/line/end/last/first/follow/
own/…", "get someone, six of one/yeah right/without
booking it/keep the appointment"). After: zero.

Clear-speech widening paired with the flip: bare soft/
participle affirmation heads at a yes beat (naturally,
exactly, precisely, willing, content, satisfied,
comfortable, deal, settled, decided, handled, planned,
arranged, scheduled, reserved, fair enough, good job,
cheers, pencil me in, sealed, all set, wrapped up,
signed up, slotted/inked in, in the diary, confident),
bare matching stated value incl. day/date alone and
clock+day+part, works/suits finals, what/how-about a
matching value, matching chant affirming, handoff
connect/transfer/put-me-through, slot earlier/something-
sooner/free-up, would-like, take that one, that is the
one for me, put it aside for me, bag it, tie it down,
run with it, end of story, keep that one.

## Verification

Flip probe `scripts/verify-phase8-default-clarify-fixround.mjs`:
**3170/3170 passed, matcher 3136, rejected commits 0,
leaks 0, clear 453/453** — broad clear-speech battery at
every beat (natural affirmations, slot picks, cancel
confirms, callback times, corrections; clear commit rate
453/453 = 100%), defect-class representatives D-13–D-39
at every beat (hedge/conditional/third-party/keep,
deference, preference, relative-time, authority, chant/
evaluative, noon/midday/midnight, week/month offsets,
party, service, other/different, without/instead/until,
later/earlier/after/before, non-offered day/part/clock,
rain-check/sit-out/pass-to-third-party, removal frames,
negated values/actions, diary/approval/weather
dependency, approximators), dangerous-token/unknown-frame
tails at every beat, plus the full D-39 case set. E2E
stubbed SpeechRecognition (headless, no mic): Maya D-39
utterances store nothing, clear advances/stores; Sam
evaluative/chant/deference cancel nothing, clear cancels;
callback deference/relative-time stay Scheduled, clear
resolves; 390px zero overflow; zero console/page errors.

Regression: D-39 1468/1468 (clear 220/220), D-38
independent 652/652 (clear 95/95), D-38 518/518, D-37
676/676, D-36 738/738, D-35 487/487, D-34 740/740, D-33
1012/1012, D-32 1411/1411, D-31 2265/2265, D-30 2956/2956,
D-29 2154/2154, D-28 885/885, D-27 772/773, D-26 676/679,
D-25 567/570. Only failures are documented superseded
safe-direction clarifies: slot first-thing (D-27 one,
D-26/D-25 two each, superseded by D-39) and the
long-documented D-26/D-25 "book thursday afternoon
please" case. No rejected commits anywhere. (Gate
iterations during this round briefly over-clarified older
clear idioms — participle heads, if-possible, minutes-
past/hundred-hours clocks, handoff connect/transfer,
earlier/all-set/works, organised/taken-care-of,
confident/picked, wrap-it-up/free-up, decided-to-keep-it
— each restored as a recognised clear frame and the
affected probes re-run green; numbers above are final.)

Lint 0 errors (7 pre-existing warnings), build clean.
File sizes: matcher-tail.tsx 90,136 B, matcher-lexicon.tsx
86,021 B, matcher-correction.tsx 85,587 B, matcher.tsx
84,196 B, demo.tsx 83,084 B — every `app/*.tsx` under the
92,160 B cap.

Production https://pip-ai-reception-desk-rtumma756.vercel.app
unchanged (plain HTTPS GET, no Vercel API): md5
`f08c92a6c5621a08eeb24cdbcd836f8d` (Phase 7).

## Required before ship / residual risks

Independent verification round, then freeze. Preview
deploy still pending the Vercel upload rate limit;
production untouched. Residual risks: the clear-signal
and dangerous-token lists are class-based but finite — a
genuinely clear novel affirmation outside the signal
classes will clarify (safe direction, PASS under the new
bar, at some clear-rate cost); a novel benign-token frame
whose tokens are all clear-signal/domain vocabulary could
still commit and is exactly what the verification round
should hunt; intent/name/reference beats are routing, not
value commits, and are not gated.
