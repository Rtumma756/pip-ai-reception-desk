# Phase 8 default-clarify fix round 2 — builder report

Date: Dec 12, 2026. Worktree `~/workspace/pip-flip-fix-wt`
on origin/phase8-complete-flow tip `2f1e632` (independent
verification NO-SHIP). Local production build, port 3172.
No Vercel calls (upload 429); production plain HTTPS GET
only, alias untouched, never re-pinned to
`dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`. Ship bar (user Dec 12
~9:41 a.m. EST): commit only on clear affirmation carrying
matching value; defect = wrong commit or clear speech
failing to match; exotic clarifying phrasings PASS.
Standing approval Dec 11 ~1:08 p.m. EST covers checkout
processing. Simulated demo; SpeechRecognition stubbed
headless, no mic claimed. Builder does not self-certify
SHIP; independent re-verification decides freeze + merge.

A previous builder errored mid-round (restart drain)
leaving uncommitted changes (app/matcher-negation.tsx,
app/matcher.tsx, docs/PHASE8.md, untracked builder probe).
Judged keep-and-resume: the changes were scoped exactly to
the two defect kinds, and verification below confirms them
(one narrowing fix applied during regression: bare
"absent" over-matched the D-27 clear case "afternoon
absent from the list"; absent is now final/day-scoped or
"mark me absent").

## Fix (scoped only)

1. **Wrong commits → clarify every beat** (gate in
   app/matcher.tsx `defaultClarifyGate`, classes in
   app/matcher-negation.tsx `hasRejectionFinal`, judged on
   the marker-superseded final segment): pass / "i will
   pass" / "pass on this one" / "give it a miss",
   "miss/skip it", "thanks but no (thanks)", "no thanks /
   no thank you" finals, "without me/us", "yes but/and
   no", "that will/would be the day", unavailable finals
   (diary/calendar/schedule full, fully booked, booked
   up/solid, working/away/busy/travelling/absent/
   unavailable then, absent final, "mark me absent",
   impossible / not possible), callback-request final
   "call/ring/phone me back about it" (negotiation "call
   me back today at three" still commits). Stated exact
   clock must match an offered clock
   (`statedClockMismatch`): "book thursday at ten"
   clarifies vs offered 10:30; matching clocks, digit
   clocks, negated clocks and pronoun "one" handled.
2. **Clear widening → commit** (anchored whole-utterance
   frames in `clearFrameRewrite`, value-checked against
   the beat, rewriting to the canonical form the pipeline
   already commits; mismatched value or rejecting tail
   never rewrites and clarifies through normal guards):
   soft/evaluative head + "please <book|cancel|move> it"
   and head + "go ahead and cancel it"; head + "i can do
   <matching value>", standalone "i can do/make (it)
   <value>", "<value> i can do"; alright/all right
   (+please/thank you) at book/move/cancel/handoff; bare
   matching clock/value + please ("ten thirty works/
   please", "thursday ten thirty please", "half past ten
   on thursday please", "two please"); "i would like/
   want <value> please", "can i have <value> please",
   "the <value> one please", "that one please", "not
   friday, thursday", "thursday not friday", "actually/
   sorry/i meant <value> please", "make it/go with
   <value>", "see you <value>", "add me for <value>
   please", "put <value> in the diary please", "i am
   free <value>, book it", "that suits me", "that is
   fine with me", "fine by me", "all confirmed thank
   you"; cancel equivalents ("remove/delete my friday
   appointment please", "take me out of friday please",
   "cancel eleven oclock friday", "yes, the friday one,
   cancel it", "friday, cancel it please", "not keep it,
   cancel it", "make it cancelled please", "confirmed,
   cancel friday", "i cannot make friday, cancel it",
   "cancel it please, i cannot attend"); slot "as soon
   as possible please", "first one please", "the later
   one please", "i prefer the morning/afternoon", "not
   the afternoon, the morning please" and reverse;
   handoff "i want to speak to someone", "may i speak to
   someone please", "a real person please", "operator/
   receptionist/front desk please", "please get someone
   on the line".

## Verification (local build, sequential)

- Independent probe re-run
  (`scripts/verify-phase8-default-clarify-independent.mjs`):
  **3237/3237, matcher 3199, rejected commits 0, leaks 0,
  fresh-hunt wrong commits 0/1537, clear 794/794** (was
  2930/3237, 82 hunt wrong, clear 591/794).
- Builder probe
  (`scripts/verify-phase8-default-clarify-fixround2.mjs`):
  **671/671, matcher 647, rejected 0, leaks 0, clear
  281/281**, incl. widened-frame mismatched-value and
  rejecting-tail guards, marker-supersede, E2E stubbed
  SpeechRecognition Maya/Sam/callback (rejection finals
  store/resolve nothing; clear widening advances/cancels/
  resolves), 390 px zero overflow, zero console errors.
- Regression: flip 3170/3170, D-39 1468/1468, D-38
  517/518, D-37 676/676, D-36 738/738, D-35 487/487,
  D-34 740/740, D-33 1012/1012, D-32 1411/1411, D-31
  2265/2265, D-30 2956/2956, D-29 2154/2154, D-28
  885/885, D-27 772/773, D-26 676/679, D-25 567/570.
  Sole fails are documented superseded safe-direction
  clarifies only: D-38 "book it at ten" (stated 10:00 vs
  offered 10:30 — same class as the verification's "book
  thursday at ten" wrong commit; clock exactness
  supersedes it), D-27 "thursday morning first thing",
  D-26/D-25 "book thursday afternoon please" (+ the
  previously documented D-26/D-25 cases). No rejected
  commits anywhere in regression.
- Lint 0 errors, 7 pre-existing warnings. Build clean.
  File sizes: matcher-tail.tsx 90,136 B, matcher-lexicon
  86,021 B, matcher-correction 85,587 B, matcher.tsx
  85,062 B, demo.tsx 83,084 B, matcher-negation.tsx
  28,666 B — every `app/*.tsx` under the 92,160 B cap;
  no split needed.
- Production https://pip-ai-reception-desk-rtumma756.vercel.app
  unchanged (plain HTTPS GET): md5
  `f08c92a6c5621a08eeb24cdbcd836f8d`.

## Next

Independent re-verification of this round; matcher freeze
+ base merge only after it passes. Preview deploy still
pending Vercel upload 429. Builder does not self-certify
SHIP.
