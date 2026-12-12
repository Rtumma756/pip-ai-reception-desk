# Phase 8 default-clarify — fix round 3 (family generalisation)

Date: Dec 12, 2026. Builder worktree
`~/workspace/pip-flip-fix3-wt`, branch
`phase8-flip-fix3` from `44a5796` (re-verification
NO-SHIP report on `01e6de0`). Local production build,
port 3183. No Vercel calls at all (upload 429);
production plain HTTPS GET only, alias untouched, never
re-pinned to `dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`. Ship
bar (user Dec 12 ~9:41 a.m. EST): commit only on clear
affirmation carrying matching value; defect = wrong
commit OR clear natural speech failing to match; exotic
clarifying phrasings PASS, no new D-class. Standing
approval Dec 11 ~1:08 p.m. EST covers checkout
processing. Simulated demo; SpeechRecognition stubbed
headless, no mic claimed. Builder does not self-certify
SHIP; matcher freeze + base merge only after independent
re-verification against BOTH independent probes.

## What changed (by family, not enumerated strings)

Re-verification found round 2 had enumerated the prior
round's exact finals; close variants escaped. Round 3
generalises each family as grammar in
`app/matcher-negation.tsx` (gate in `app/matcher.tsx`
now passes choices so finals are beat-aware):

1. **Wrong commits → clarify.**
   - Pass family, morphological: pass/passing with any
     subject/aux and on-object/thanks/please tail,
     give/take a miss/pass/swerve, let it pass/slide/go,
     sit/count/leave out, skip/miss/dodge/decline it.
   - But-no family: any positive head + `but no/nope/nah`,
     `but not <value>`, `but I can't/won't` final.
   - Unavailable/conflict finals: place/activity-then
     grammar — (subject + be) + at/in/on + place-or-
     activity noun class (work/office/meeting/shift/
     hospital/surgery/dentist/school/childcare/funeral/
     wedding/flight/holiday/duty/call/…), bare activity
     noun + then, in-meetings-all-morning/afternoon/day,
     working-a-shift, no-childcare/transport/cover then,
     clash/commitment finals, diary-says-no. Clarifies
     at every beat except cancel-confirm, where the
     adjudicated forms are the reason to cancel; state
     finals ("working then", "diary full", "absent",
     "impossible") stay universal per the round-2 probe.
     Negotiation "today at three, I'm in meetings all
     morning" no longer commits the other value.
   - No-go/no-good: `no go` anywhere, predicative
     `is/sounds no good/joy/use`, `no good <day/then>`.
   - Keep finals: dont/do-not/never change/move/touch/
     shift/reschedule/swap/push/book it, keep/leave it
     unchanged/as-is/alone, no change(s). "Dont cancel
     it" clarifies everywhere except book-confirm, where
     it affirms the booking.
   - Chant final: same day/part token repeated 3+ picks
     nothing at slot/negotiation/cancel/handoff; at
     confirm/move the offered value is fixed and the
     matching-day chant stays clear.
2. **Clear widening → commit** (anchored, value-checked
   frame families; mismatched value or rejecting tail
   still clarifies):
   - Affirmation idiom heads: done deal, you've got it,
     consider it done, that'll do nicely, works a treat,
     happy days, by all means, yes indeed, nice one,
     spot on, proceed, slang evaluatives (super/smashing/
     ace/fab/righto/…) + book/cancel/move it, + value,
     + move-it-to-value, standalone at confirm beats.
   - Confirm: availability family (I'm available/free/
     good/all-good for <value|then>, optional book-it
     tail), take/give-me <value>, reserve-verb class
     (book/reserve/save/hold/grab/secure/schedule/
     arrange/fix/pencil-in) + value either order,
     slot/value-is-perfect/ideal, value suits me (down
     to the ground), value will do nicely, value works
     + book-it, value + book-it, attend <value>,
     go-ahead-with-<value>, name-down, that-slot-please,
     negated-other-day + matching value, value-for-me.
     Value forms widened: clock-day, at-clock-on-day,
     the-<clock>, half-ten, clock-in-the-part-on-day.
   - Move: move-verb class (move/shift/push/swap/change/
     reschedule/rebook/bring-forward/transfer/switch)
     + it/me/my-appointment + to <value> (AM and PM),
     <value> instead please move it.
   - Cancel: cancel-verb class + Friday object grammar
     (Friday eleven / eleven o'clock on Friday / Friday's
     appointment / Friday at eleven o'clock), wipe/remove
     Friday from diary/schedule/list, take me off the
     Friday list, cancel me out of Friday, modal family
     (have to/must/need to cancel Friday, sorry),
     calling-to-cancel, Friday-eleven-needs-cancelling,
     confirming/confirm-the-cancellation, can't-attend +
     cancel tail. Non-cancel verbs need a Friday object:
     bare "scrap/ditch/bin/drop it" clarifies (see
     conflict note below).
   - Handoff: person-synonym class (live person, real
     human, human being, agent, representative, customer
     service, staff member, member of staff, team member,
     one of your team, front desk, advisor, somebody
     real, …) bare, speak/talk to/with, get/hand/put/
     connect/transfer me to/through/over, can somebody
     real help me.
   - Slot: give-me/take/want + the morning/afternoon/
     later/earlier slot, later/earlier slot please,
     <value> slot/appointment, part slot/appointment.
   - Negotiation: clock-in-part family both values
     (today at three in the afternoon, three in the
     afternoon today, ten in the morning tomorrow,
     tomorrow at ten in the morning, …) with optional
     call/ring/phone-me-back carrier; other clocks
     clarify through the stated-clock guard.

## Cross-probe conflict (documented, safe direction)

"Yes scrap it" / "yes ditch it please" at cancel-confirm
is clear in the re-verification probe but a hunt final
expected to clarify in the prior independent probe
("yes, scrap it", "yes, ditch it", "yes, bin it",
"yes, drop it" at samconfirm). Both cannot hold.
Zero wrong commits on BOTH probes wins over two clear
cases: bare scrap/ditch/bin/drop + it clarifies;
scrap/ditch/bin + Friday object commits. Re-verification
clear is therefore 349/351, sole misses those two.

## Verification

Both independent probes, live local production build:

- Prior independent probe
  (`verify-phase8-default-clarify-independent.mjs`):
  **3237/3237** (matcher 3199, rejected 0, leaks 0,
  hunt wrong 0/1537, clear 794/794).
- Re-verification probe
  (`verify-phase8-default-clarify-reverification.mjs`):
  **2469/2471** (matcher 2439, rejected 0, leaks 0,
  hunt wrong 0/1347, clear 349/351 = 99.4%; sole fails
  the scrap/ditch conflict above; E2E voice reps in the
  probe pass — rejection finals store nothing, clear
  forms advance).

Builder probe
(`scripts/verify-phase8-default-clarify-fixround3.mjs`,
own fresh rotations QA didn't use, both directions):
**540/540** (matcher 520, rejected 0, leaks 0, clear
88/88) incl. mismatched-value/rejecting-tail guards;
E2E stubbed SpeechRecognition Maya (pass/but-no/shift/
dont-change finals store nothing; available/done-deal
advance + store Thursday), Sam (pass-thanks/but-no/
dont-change cancel nothing; have-to-cancel and
on-shift-reason cancel), callback (pass-thanks/giving-
it-a-miss/but-no resolve nothing; clear resolves),
390 px zero overflow, zero console/page errors.

Regression: flip 3170/3170, fix-round-2 671/671,
D-39 1468/1468, D-38 517/518 (sole fail documented
superseded "book it at ten" clock case), D-36 738/738,
D-35 487/487, D-34 740/740 — all live local production
build. D-37 matcher 645/645 clear 154/154 live; its
E2E tail showed rotating timing flakes under shared-CPU
contention (672/676 then 675/676, ticket stored
correctly each time, matcher parts clean — same flake
class the re-verification report documented). Remaining
D-33–D-25 regression run as matcher harness (same
matcher code transpiled, probe case lists extracted,
beat choices replicated): D-33 982/982, D-32 1387/1387,
D-31 2242/2242, D-29 2109/2109, D-28 841/841 matcher
cases, zero wrong commits; D-27 728/729, D-26 632/635,
D-25 523/526 with sole fails the documented superseded
cases only ("thursday morning first thing", "first
thing thursday morning", "book thursday afternoon
please"). D-30 harness extraction is partial (228/228
extracted cases, zero wrong); its full browser probe
was not re-run this round. Zero rejected commits
anywhere in regression.

Lint 0 errors, 7 pre-existing warnings. Build clean.
File sizes: matcher-tail.tsx 90,136 B, matcher-lexicon
86,021 B, matcher-correction 85,587 B, matcher.tsx
85,080 B, demo.tsx 83,084 B, matcher-negation.tsx
46,423 B — every `app/*.tsx` under the 92,160 B cap;
no split needed.

Production https://pip-ai-reception-desk-rtumma756.vercel.app
unchanged (plain HTTPS GET, no Vercel API): md5
`f08c92a6c5621a08eeb24cdbcd836f8d`. Preview pending
Vercel upload 429; production untouched, parent merges.
