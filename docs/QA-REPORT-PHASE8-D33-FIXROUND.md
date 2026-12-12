# Phase 8 D-33 fix round — builder report

Date: Dec 12, 2026. Builder worktree `~/workspace/pip-d33-wt`,
branch `phase8-d33-fix` from `origin/phase8-complete-flow` tip
`f7b4392`, local build only (port 3133). No Vercel calls at all
(upload API 429 `api-upload-free`, ~24h from Dec 11 evening EST);
Preview deploy pending the rate limit, production checked by
plain HTTPS GET only, alias untouched, never re-pinned to
`dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`. User approval on record
Dec 11 ~1:08 p.m. EST ("Go ahead — fix it, and all later rounds
too") covers processing this checkout for install/build/test/
push/QA. Simulated demo, no real calls; SpeechRecognition
stubbed headless in E2E, no mic claimed.

## What was fixed (by structural class)

All in `app/matcher-tail.tsx` (`applyTailGuard`) plus three
small `app/matcher-correction.tsx` fixes noted in (6).

1. **Outside-combo stated values (HIGH).** Party size, named
   service, week-offset day, calendar date and clock in any
   notation are now components of the full-value comparison:
   - Party: for <any number> of us/them/you, both/all of us,
     party of <n>, for <n> people/patients/adults/children/
     kids/guests, for me and my <noun>, for us both clarify
     ("for two of us" no longer reads as the 2 p.m. clock).
   - Service: checkup/check up, blood/eye/hearing test,
     dental cleaning/check-up, vaccination/vaccine, physio/
     physiotherapy, x ray, ultrasound, consultation clarify
     unless a chip on offer names that service (the
     new-patient check-up slot chips still pick).
   - Week offset: next/following/coming <day|week>, <day>
     week / next week / after next, a week <day>, week on
     <day>, in a week / a week from now clarify; the
     action-timing tail ("sorted through moving it next
     week") is preserved.
   - Date: stated ordinal/month date compared against the
     offered day's date (today/existing Friday 11th, tomorrow
     12th, Wednesday 16th, Thursday 17th). Matching date
     canonicalises to the day and commits ("book it on the
     17th", "move it on the 17th", December 17, seventeenth);
     any other date clarifies.
   - Clock: digit pair ("10 45", "2 45", neg "3 45"),
     minutes past/to ("ten to eleven" = 10:50, "twenty past
     ten", "five to eleven"), half/quarter past/to and
     hour + minute words ("ten twenty") parse and compare
     against the offered combo. Matching notation
     canonicalises and commits (half past ten, thirty to
     eleven, 10 30, 2 00, 11 00, neg 3 00 / 10 00).
   A marker + clear final supersedes every outside-combo
   component ("book it for two of us, actually yes book it"
   class behaviour via the supersede check).
2. **Wrong-action heads (HIGH).** I-am-in / im-in / we-are-in /
   all-in (plus lock-in / pencil-me-in) joined the tail-guard
   soft heads: "i am in to move it" at confirm, "i am in to
   book it" at cancel-confirm/move clarify; bare "i am in" /
   "all in" and right-action tails commit.
3. **Withdrawal finals (HIGH).** Pass/skip this/that time/one
   and give it/that/this (one) a miss/pass/skip/rest/break
   clarify at every beat (confirmAM/PM, cancel, move, neg,
   slot, handoff, callback scene). Marker + clear final
   supersedes; excepting a distinct alternative resolves
   ("thursday morning, skip afternoon this time").
4. **Preference finals (HIGH/MEDIUM).** Every preference frame
   — rather, preferably, ideally, if possible, by/for choice,
   first choice, my pick, suits/works best (incl. "works best
   for me"), given the choice, if I had my way, would
   choose/pick, in/for preference — is value-aware at every
   beat, closing the neg/cancel-only beat-coverage gap. A
   matching value resolves to its chip (distinct alternative:
   slot ideally Thursday afternoon, neg ideally tomorrow
   morning) or affirms the offered value (ideally Thursday
   morning at a Thursday-morning confirm); a non-offered
   value clarifies whatever affirmed before it; at
   cancel-confirm a preference final never affirms the cancel
   (naming Friday prefers the existing appointment).
5. **Deference (MEDIUM).** You know best, any/anything/either/
   any-one will do, like/just-like before, as you wish,
   whatever you reckon, same again clarify at every beat,
   bare forms included; marker + clear final supersedes.
6. **LOW matching clears.** Lock in / pencil me in for /
   perfect see you + offered value (never at cancel-confirm,
   where naming Friday means keep), book/move/cancel it and
   send a text/email (benign channel complement), cancel
   Friday at eleven (combo-hour exemption in the
   smuggled-clock rule; "cancel my friday at eleven
   appointment" canonicalised), happy-days/stuff + right-
   action tail, leave-it-be + marker + clear final
   (withdrawal prefix supersede in matcher-correction), and
   final-segment correction to the offered value at a
   yes-confirm beat ("book it Thursday afternoon, sorry
   Thursday morning"). Two correction-guard fixes: a
   minutes-past clock is not an except-final segment ("half
   past ten" no longer matches past-<hour>), and a date
   ordinal is not a container noun ("move it on the 17th").

## Builder probe

`scripts/verify-phase8-d33-fixround.mjs`: **1012/1012 passed**
— 982 matcher cases (all D-33 QA examples at confirmAM/PM,
Sam cancel-confirm, moveAM/PM, negotiation, slot, handoff,
plus several hundred fresh unseen party/service/week-offset/
digit-clock/in-head/withdrawal/preference/deference rotations
and hedged/third-party/doubt rotations), **zero rejected/
wrong-action commits, zero leaks, clear rate 109/109**, plus
30 E2E/390px/console checks.

E2E (stubbed SpeechRecognition, headless, no mic): Maya
confirm "book it for two of us", "yes book it, pass this
time", "book it next thursday", "book it at 10 45", "i am in
to move it", "yes book it, you know best", "book it for a
checkup", "yes book it, give this one a miss", "book it a
week thursday", "yes book it, any will do" store/advance
nothing; clear "book it at half past ten" and "ideally
thursday morning" advance + store; confirmPM rejected/clear
as expected. Sam "i am in to book it", "yes cancel it, pass
this time", "yes cancel it, friday by choice", "cancel the
friday checkup", "yes cancel it, you know best" cancel
nothing; clear "cancel it friday at eleven please" and "yes
please cancel it" cancel. Callback scene "yes, pass this
time", "yes, you know best", "yes, give this one a miss",
"yes, any will do", "yes, like before please" stay Scheduled,
nothing stored; clear "yes please" resolves. Negotiation
clear stores the callback. 390px zero overflow; zero
console/page errors.

Independent D-32 probe re-run on the same build:
**1107/1108**, matcher 1073, zero rejected commits, zero
leaks, clear 102/102. The sole fail is that probe's Sam E2E
advanced detection — it checks the body no longer contains
"Yes, cancel it", but the transcript keeps the chip reply
text while the ticket shows Cancelled/Callback logged; the
builder E2E above checks ticket status and passes.

## Regression (same local build)

D-32 **1411/1411**, D-31 **2265/2265**, D-30 **2956/2956**,
D-29 **2154/2154**, D-28 **885/885**, D-27 **773/773**,
D-26 **678/679**, D-25 **569/570** — the sole D-26/D-25
failure is the documented superseded case ("book thursday
afternoon please" at a Thursday-morning confirm clarifies;
the D-32 full-value rule itself), no new fails.

Lint 0 errors (7 pre-existing warnings), build clean. File
sizes: matcher-lexicon.tsx 84,913 B, demo.tsx 83,084 B,
matcher-correction.tsx 74,019 B, matcher.tsx 71,138 B,
matcher-tail.tsx 45,050 B — every `app/*.tsx` under the
92,160 B cap.

Production https://pip-ai-reception-desk-rtumma756.vercel.app
unchanged (plain HTTPS GET, no Vercel API): md5
`f08c92a6c5621a08eeb24cdbcd836f8d` (Phase 7). Preview deploy
pending the Vercel upload rate limit (429 `api-upload-free`);
parent to re-run Preview when the limit lifts.

## Residual risks

- Fresh phrasings one step beyond each class remain the
  known failure mode of this matcher (every round D-28..D-33
  found the next class); independent re-QA with unseen
  phrasings is required before any production merge.
- Service/party/week-offset guards are frame-based: a service
  noun outside the lexicon (e.g. "for a scan") relies on the
  residue backstop, which held for the QA battery's other
  services but is not a proof for every noun.
- Date comparison assumes the demo week (Dec 11–17, 2026)
  baked into the scenarios; it is a demo-calendar component,
  not a general calendar.
- Preview not deployed (Vercel 429); phone test still owed
  after Preview + independent re-QA. Parent merges.
