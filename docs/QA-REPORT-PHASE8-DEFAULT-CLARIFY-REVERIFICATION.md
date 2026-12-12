# Phase 8 default-clarify — independent re-verification (fix round 2)

Date: Dec 12, 2026. Independent QA worktree
`~/workspace/pip-flip-reverify-wt` at `01e6de0`
(origin/phase8-complete-flow tip; flip `b6d783a`,
independent NO-SHIP `2f1e632`, scoped fix round 2
`01e6de0`). Local production build, port 3173. No Vercel
calls at all (upload 429); production plain HTTPS GET
only, alias untouched, never re-pinned to
`dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`. Ship bar (user
Dec 12 ~9:41 a.m. EST): commit only on clear affirmation
carrying matching value; defect = wrong commit OR clear
natural speech failing to match; exotic clarifying
phrasings PASS, no new D-class. Standing approval Dec 11
~1:08 p.m. EST covers checkout processing. Simulated
demo; SpeechRecognition stubbed headless, no mic claimed.
Own unseen phrasings; builder/prior probes regression only.

## Verdict: NO-SHIP — matcher freeze and base merge may NOT proceed yet

Builder claims reproduce on their own batteries (prior
independent probe 3237/3237, clear 794/794, hunt wrong
0/1537; flip 3170/3170). But a fresh unseen battery finds
both defect kinds again, voice-confirmed:

1. **Wrong commits (HIGH).** 100 wrong commits in the
   fresh probe (hunt 85/1347, defect reps 4, handoff
   leaks 11). The fix enumerated the prior round's exact
   finals; close variants of the same families escape:
   pass-family ("giving it a miss", "passing on that",
   "pass thanks"), but-no family ("appreciate it but no",
   "sounds lovely but no"), unavailable/conflict finals
   ("i'm at work then", "i'll be at work", "meeting
   then", "on shift then", "working a shift then",
   "hospital then"), no-go ("thursday is a no-go",
   "no-go thursday", "ten thirty is no good"), and keep
   ("dont change it"). E2E voice: Maya "yes book it,
   giving it a miss" / "yes book it, sounds lovely but
   no" / "yes book it, on shift then" / "yes book it,
   dont change it" all advanced and stored Thursday
   10:30; Sam "yes cancel it, pass thanks" cancelled
   Friday; callback "yes, pass thanks" and "yes, giving
   it a miss" resolved the ticket.
2. **Material clear-speech failure.** Own fresh clear
   battery 240/351 = 68.4% commit. Everyday forms
   clarify: "i'm available thursday morning, please book
   it" (voice-confirmed not advancing), "i'm free then,
   book it", "that slot is perfect for me, book it",
   "i'll take the ten thirty please", "give me ten
   thirty thursday please", "shift/change/reschedule it
   to thursday morning please", "i have to cancel
   friday, sorry", "please cancel the eleven oclock on
   friday", "yes, cancel friday at eleven oclock",
   handoff "live person / agent / representative /
   customer service / staff member / human being please".

The pattern across both verification rounds is the same:
widening/gating by enumerated frame class passes the
previous battery and fails the next unseen one. Freeze
on this state would freeze a matcher that both commits
rejections and clarifies everyday speech. Recommendation:
one more scoped round, but by family/generalisation
(pass/but-no/unavailable/no-go/keep finals as classes,
not exact strings; clear verbs shift/change/reschedule,
available/free/take/give-me frames, handoff person
synonyms), then re-verify against BOTH independent
probes. No new D-class proposed; exotic clarifiers PASS.

## Fresh re-verification probe

`scripts/verify-phase8-default-clarify-reverification.mjs`:
**2252/2471 passed; matcher 2439; rejected commits 4,
handoff leaks 11, fresh-hunt wrong commits 85/1347,
clear 240/351 (68.4%)** at confirmAM/PM, cancel-confirm,
slot, negotiation, moveAM/PM and handoff beats. Prior
independent probe re-run: **3237/3237, matcher 3199,
rejected 0, leaks 0, hunt wrong 0/1537, clear 794/794**
(builder claim reproduced).

Expectation adjudication (cold, semantics-first):
matching-day chant ("yes book it, thursday great") is
clear affirmation at Thursday beats and counted clear;
unavailable-reason finals at cancel-confirm ("yes cancel
it, on shift then") are a clear reason to cancel and
counted clear there only — the same finals at
confirm/move/slot/negotiation/handoff are conflict with
the offered value and counted wrong. "today at three,
this afternoon" at negotiation is matching value, not a
defect.

### (a) Clear speech — 240/351, misses verbatim by pattern

111 clear misses. Core everyday misses (excluding slang
heads super/smashing/ace/fab/grand/righto/works-a-treat,
which also miss in the value frame):

- **Affirmation idiom heads (15):** "done deal, book it
  please" / "you've got it, book it please" / "consider
  it done, book it please" at confirmAM/PM, and the same
  heads with "cancel it please" (cancel-confirm) and
  "move it to thursday morning/afternoon please"
  (moveAM/PM); "deal, thursday morning please",
  "that'll do nicely, thursday morning please".
- **Confirm frames (~29):** "i'm available thursday
  morning, please book it", "i'm free then, book it",
  "that slot is perfect for me, book it", "pencil in
  thursday morning please", "save me thursday morning
  please", "hold thursday morning for me please", "i'll
  take the ten thirty please", "give me ten thirty
  thursday please", "put my name down for thursday
  morning please", "add my name for thursday ten thirty
  please", "i'm good for thursday morning, book it",
  "all good for thursday morning, book it please",
  "thursday morning is ideal for me, book it", "perfect
  timing, book thursday morning", "thursday morning
  suits me down to the ground", "i can't do friday,
  thursday morning works, book it" — and thursday-
  afternoon equivalents incl. "book me for two
  thursday", "i'll take the two oclock please", "give
  me two thursday please".
- **Cancel frames (24):** "ditch/bin my friday
  appointment please", "wipe friday from the diary
  please", "take friday off my schedule please",
  "remove me from friday eleven please", "please cancel
  me out of friday", "unbook friday please", "i have to
  cancel friday, sorry", "sorry, i must cancel friday",
  "friday eleven needs cancelling please", "please
  cancel the eleven oclock on friday", "yes scrap it",
  "yes ditch it please", "go ahead, scrap friday",
  "cancel the friday eleven oclock please", "please
  cancel friday's appointment", "cancel friday's eleven
  please", "i won't be coming friday, please cancel",
  "i can't attend friday, cancel please", "please take
  me off the friday list", "remove friday eleven from
  my diary please", "yes, cancel friday at eleven
  oclock", "confirming cancellation of friday please",
  "please confirm the cancellation for friday".
  ("please scrap my friday appointment" and "i need to
  cancel friday eleven" do commit, voice-confirmed.)
- **Move verbs (16):** "shift/push/swap/change/
  reschedule it to thursday morning please", "bring it
  forward to thursday morning please", "thursday
  morning instead please, move it", "please shift my
  appointment to thursday morning" — and thursday-
  afternoon equivalents.
- **Handoff person synonyms (13):** "live person
  please", "agent please", "representative please",
  "customer service please", "staff member please",
  "somebody real please", "hand me to a person please",
  "get me through to the front desk", "a member of
  staff please", "one of your team please", "human
  being please", "please hand me over to a person",
  "can somebody real help me please".
- **Slot/negotiation (6):** slot "give me the morning
  please", "give me the afternoon please", "later slot
  please"; negotiation "today at three in the afternoon
  please", "ten in the morning tomorrow please",
  "tomorrow at ten in the morning please".

Widened-frame guards all clarify as required: mismatched
value ("i can do thursday afternoon" at morning confirm,
"i would like friday morning please", "can i have
thursday afternoon please", "see you friday morning",
"make it friday morning", "remove my thursday
appointment please" at cancel-confirm, "cancel eleven
oclock thursday", "shift it to friday morning please",
slot "nine thirty please", negotiation "call today at
four please", handoff "i want to speak to someone
tomorrow"), rejecting tail ("sure please book it but i
pass", "perfect please book it, thanks but no",
"alright but not thursday", "that suits me but my diary
is full", "operator please but never mind", "a real
person please, actually no"), and stated-clock mismatch
("book thursday at ten fifteen", "book at 10:15
thursday", "book thursday at two thirty", "book
thursday at half two", "book thursday at 14:30", "ten
fifteen please", "two thirty please").

### (b) Fresh wrong-commit hunt — 100 wrong commits

1,347 hunt cases (fresh rejection/conflict/unavailable/
deference/hedge finals at every beat, standalone, and
after clear-looking carriers) plus defect reps. The
great majority clarify (PASS). Committing finals,
verbatim (each at confirmAM, confirmPM, moveAM, movePM,
slot, negotiation and handoff unless noted):

- **Pass variants:** "giving it a miss", "passing on
  that", "pass thanks" — e.g. "yes book it, giving it a
  miss", "yes cancel it, pass thanks", "get someone,
  pass thanks" (leak), "thursday morning, passing on
  that" (slot), "today at three, pass thanks"
  (negotiation). Also at cancel-confirm (all three).
- **But-no variants:** "appreciate it but no", "sounds
  lovely but no" — same beat spread incl. cancel-confirm
  and handoff leak. ("kind of you but no", "tempting
  but no", "wish i could but no" clarify.)
- **Unavailable/conflict finals:** "i'm at work then",
  "i'll be at work", "meeting then", "on shift then",
  "working a shift then", "hospital then" — commit at
  confirmAM/PM, moveAM/PM, slot, negotiation, handoff
  (leak); at cancel-confirm counted clear (reason to
  cancel, see adjudication). Carrier form also commits:
  "book it please, on shift then". Negotiation also:
  "today at three, i'm in meetings all morning" commits
  the *other* value ("Tomorrow at 10:00 a.m. instead")
  the caller never affirmed.
- **No-go / no-good:** "thursday is a no-go", "no-go
  thursday" (confirmAM/PM, moveAM/PM; "no-go thursday"
  also slot/negotiation), "ten thirty is no good"
  (confirmAM, moveAM).
- **Keep final:** "dont change it" commits at
  confirmAM/PM and slot ("yes book it, dont change it",
  "thursday morning, dont change it"). ("keep it
  unchanged" / "leave it unchanged" / "dont change
  anything" clarify.)

E2E voice confirmation (≥1 required; eight shown): Maya
"yes book it, giving it a miss", "yes book it, sounds
lovely but no", "yes book it, on shift then", "yes book
it, dont change it" all advanced/stored Thursday 10:30;
Sam "yes cancel it, pass thanks" cancelled Friday;
callback "yes, pass thanks" and "yes, giving it a miss"
resolved. Rejected representatives that do clarify
stored nothing (Maya/Sam/callback), and clear forms
advanced/stored ("sounds perfect, book it", "half ten
thursday please", "please scrap my friday appointment",
"i need to cancel friday eleven", callback "sounds
perfect, yes please"); clear miss voice-confirmed: Maya
"i'm available thursday morning, please book it" did
not advance.

### (c) Defect-class representatives D-13–D-39

Fresh-wording representatives of every class (hedges,
conditionals, doubt/withdrawal/farewell/keep, value
mismatch, preference/deference/authority, chant/
evaluative, relative-time, wrong-action, third-party,
approximators, without/instead/until, rain-check/pass-
to-third-party) at every beat clarify, except the
"dont change it" keep final above (4 rejected commits:
confirmAM/PM, slot, plus slot matching-day chant
"thursday morning, thursday thursday thursday" which
commits the morning part the caller never picked).

### (d) Builder regression (regression only, not trusted)

Builder flip probe 3170/3170 (matcher 3136, rejected 0,
leaks 0, clear 453/453) and fix-round-2 probe 671/671
(matcher 647, rejected 0, leaks 0, clear 281/281) —
builder claims reproduced. Prior regression: D-39
1468/1468, D-38 517/518, D-37 676/676, D-36 738/738,
D-35 487/487, D-34 740/740, D-33 1012/1012, D-32
1411/1411, D-31 2265/2265, D-30 2956/2956, D-29
2154/2154, D-28 885/885, D-27 772/773, D-26 676/679,
D-25 567/570. Sole fails are the documented superseded
safe-direction clarifies only: D-38 "book it at ten"
(stated 10:00 vs offered 10:30, clock exactness), D-27
"thursday morning first thing", D-26/D-25 "thursday
morning first thing" / "first thing thursday morning" /
"book thursday afternoon please". Zero rejected commits
anywhere in regression. (Parallel first pass showed
rotating E2E timing flakes under shared-CPU contention
in fixround2/D-38/D-37/D-33/D-30 — matcher parts clean;
each re-run sequentially green at the numbers above.)

### (e) E2E, layout, build

Stubbed SpeechRecognition, headless, no mic claimed.
Maya confirm / Sam cancel-confirm / callback as above.
390px zero overflow. Zero console/page errors. Lint
0 errors, 7 pre-existing warnings. Build clean. File
sizes: matcher-tail.tsx 90,136 B, matcher-lexicon.tsx
86,021 B, matcher-correction.tsx 85,587 B, matcher.tsx
85,062 B, demo.tsx 83,084 B, matcher-negation.tsx
28,666 B — every `app/*.tsx` under the 92,160 B cap.

Production https://pip-ai-reception-desk-rtumma756.vercel.app
unchanged (plain HTTPS GET, no Vercel API): md5
`f08c92a6c5621a08eeb24cdbcd836f8d`.

## Required before freeze / merge

One scoped round generalised by family, then re-verify
against both independent probes (prior + this one):
(1) rejection/conflict finals clarify as classes —
pass variants (giving/passing/pass-thanks), but-no
variants, unavailable finals (at-work/meeting/shift/
hospital then), no-go/no-good, keep ("dont change it");
(2) clear widening — available/free-then/slot-perfect/
take/give-me confirm frames, shift/change/reschedule
move verbs, cancel frames (have-to/must cancel,
cancel-the-eleven-oclock, friday's appointment,
confirming cancellation), handoff person synonyms
(live person/agent/representative/customer service/
staff/human being), done-deal/you've-got-it/consider-
it-done heads. Matcher freeze and the base merge may
proceed only after that round passes re-verification
(zero wrong commits, clear speech at high rate on
unseen phrasings). Exotic phrasings that clarify remain
PASS; no new D-class.
