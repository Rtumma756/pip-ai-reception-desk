# Phase 8 D-30 independent re-QA

Date: Dec 12, 2026. Independent QA (did not build the fix), fresh
worktree `~/workspace/pip-d30-qa-wt` at `5a7f015`
(origin/phase8-complete-flow tip), local build only. No Vercel
calls (upload API 429 `api-upload-free`); production checked by
plain HTTPS GET only, alias untouched, never re-pinned to
`dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`. User approval on record
Dec 11 ~1:08 p.m. EST ("Go ahead — fix it, and all later rounds
too") covers processing this checkout for QA. Simulated demo,
no real calls; recognition stubbed in E2E, no mic claimed.

## Verdict: NO-SHIP — new D-31 (HIGH)

D-30 itself is fixed: the general participle-tail guard holds
perfectly against non-affirming novel tails — 34 guard heads ×
24 rejecting tails at confirm/cancel-confirm plus a move-confirm
rotation, 1,830/1,830 clarify, including the task-named
"sorted out with my sister", "confirmed for the other clinic",
"handled at another branch", "agreed with the other doctor",
"settled in favour of friday", "done deal for someone else";
yes/agreed/confirmed prefixes + voiding tails 19/19 clarify;
moved-past / put-it-behind-me / closed-that-chapter /
non-starter / water-under-the-bridge finals clarify at every
beat. But one step beyond, an affirming-verb tail rescues any
modifier smuggled after it — a different day, the other
slot/appointment/clinic, "without booking it", "yesterday" —
and affirmation heads outside the guard's head list (all set,
set, good, sure, certain, signed up, wrapped up, sealed,
slotted/inked in, in the diary, pleased) commit the wrong
action. Voice-confirmed end-to-end (Maya booked four times, Sam
cancelled three times, callback resolved once). A D-31 fix
round + independent re-QA is required before any production
merge, as in prior rounds.

## Identity / build

- Local exact-commit build: fresh worktree at `5a7f015`
  (`npm ci` + `npm run build`): passes; `npm run lint` 0 errors,
  7 pre-existing warnings.
- Production https://pip-ai-reception-desk-rtumma756.vercel.app
  unchanged (plain HTTPS GET, no Vercel API): 200, 20,645 B, md5
  `f08c92a6c5621a08eeb24cdbcd836f8d`.
- `app/*.tsx` all under the 92,160 B cap (matcher-lexicon.tsx
  84,653; demo.tsx 83,084; matcher-correction.tsx 76,017;
  matcher.tsx 67,017; matcher-negation.tsx 15,595).

## Method

Own probe `scripts/verify-phase8-d30-independent.mjs`, unseen
phrasings invented for this round, 2,975 checks: A1 every guard
head × novel rejecting tails (1,830); A2 affirming-verb tails
smuggling a different value/condition/negation/third party at
confirm/cancel-confirm/move-confirm (480); A3 yes-prefixes (19);
A4 non-guard affirmation heads × wrong-action tails (234);
B benign-tail clear speech (39); C moved-on/write-off one step
beyond at six beats (153); D rotated deference/third-party/
instead/same-as leaks (139); E fresh clear + corrections (32);
F D-13–D-30 regression sample (29); G E2E stubbed
SpeechRecognition, fresh page per phrase, 390 px, console (20).
One raw failure reclassified as correct: slot "thursday
morning, afternoon is dead to me" resolves Thursday morning
(distinct alternative). Instead-value commits counted HIGH
(rejected value), other leaks MEDIUM, over-clarification LOW.

## Results

| Category | Pass |
|---|---|
| A1 guard heads × rejecting tails | 1830/1830 |
| A2 affirming-verb smuggle tails | 368/480 — **112 HIGH commits** |
| A3 yes-prefix + voiding tail | 19/19 |
| A4 non-guard affirmation heads | 202/234 — **32 HIGH commits** |
| B benign-tail clear (expect commit) | 13/39 commit (33%) |
| C moved-on/write-off beyond | 132/153 — **21 HIGH commits** |
| D rotated leaks | 106/139 — 4 HIGH instead-value + 29 MEDIUM |
| E fresh clear + corrections | 24/25 + 6/7 |
| F regression sample | 29/29 |
| G E2E / 390 px / console | see below; overflow 0, zero errors |

Total 2,741/2,975. Matcher failures: **169 HIGH**
rejected-value/wrong-action commits, **29 MEDIUM** leak commits,
**28 LOW** over-clarifications. Clear rate honestly: ordinary
clear speech 24/25 (96%), but benign-complement participle
speech only 13/39 (33%) — the backstop over-clarifies ordinary
complements (safe direction, LOW/MEDIUM usability).

## D-31 (new)

1. **HIGH — an affirming-verb tail exempts whatever modifier
   follows it.** The guard checks the tail's verb class, not
   its value/negation. Expected clarify (null); actual commit
   of the beat's value, for all 8 heads tested (decided/
   sorted/confirmed/agreed/handled/settled/planned/arranged).
   Verbatim (confirm shown; same pattern at the other beats):
   - confirm -> "Yes — please book it": "decided to book it on
     monday", "decided booking the other slot", "decided
     without booking it", "decided to book it yesterday",
     "decided to keep it until friday", "decided booking it
     for next month", "decided to keep the other appointment"
   - cancel-confirm -> "Yes, cancel it": "decided without
     cancelling it", "decided to scrap it next month",
     "decided cancelling the other appointment"
   - move-confirm -> "Yes — please move it": "decided to move
     it to the other clinic", "decided to move it next month",
     "decided to shift it to monday", "decided to move the
     other appointment"
   Neighbouring smuggles do clarify (next week, if/unless/
   maybe/probably, not/never to book it, my sister will book
   it, pending/subject-to, for the other clinic, another
   branch, in my husbands name) — the hole is specifically
   other-<noun>, on-<other-day>, next month, until-<day>,
   yesterday and without-<gerund> after an affirming verb.
2. **HIGH — affirmation heads outside the guard list commit
   the wrong action.** Verbatim:
   - confirm -> "Yes, that's perfect": "all set to move it",
     "pleased to move it", "sure for friday", "sure at another
     clinic", "certain to move it", "set to move it", "good to
     move it", "signed up to move it", "signed up for friday",
     "signed up at another clinic", "wrapped up to move it",
     "sealed to move it", "slotted in to move it", "inked in
     to move it", "in the diary to move it", "put in the diary
     to move it"; "yes book it, signed up for friday" ->
     "Yes — please book it"
   - cancel-confirm -> "Yes, cancel it": "all set to book it",
     "ready to book it", "glad to book it", "pleased to book
     it", "happy to book it", "certain to book it", "set to
     book it", "good to book it", "signed up to book it",
     "wrapped up to book it", "sealed to book it", "slotted in
     to book it", "inked in to book it", "in the diary to book
     it", "put in the diary to book it"
3. **HIGH — moved-on idioms one step beyond commit.**
   "thursday is dead to me" / "that slot is dead to me",
   "that appointment is a dead duck", "i have let that one
   go", "that slot has passed me by" commit at confirm
   ("yes book it, thursday is dead to me"), cancel-confirm,
   move-confirm, handoff and negotiation (21 cases).
   Moved-past/put-behind-me/closed-chapter/non-starter/
   water-under-the-bridge/ancient-history/rear-view/written-off
   all clarify.
4. **HIGH/MEDIUM — rotated leaks.** Instead-value commits the
   rejected value (HIGH): "yes book it, thursday afternoon
   instead", "yes book it, friday instead please", "yes move
   it, friday instead", "yes move it, thursday afternoon
   instead please". Deference commits (MEDIUM): "your choice",
   "you pick", "pick for me", "any of them is fine", "you
   choose for me" at slot/confirm/handoff; "get someone, no
   preference at all" commits the decline chip. Same-as
   commits at handoff/negotiation (MEDIUM): "same person as
   last time", "same as usual", "same doctor as before",
   "like last time please", "as before please". Third-party
   "pass it to the next person" commits at confirm/
   cancel-confirm/negotiation. (Up-to-you, dealers-choice,
   surprise-me, my-sister-can-have-it and the other same-as/
   deference variants clarify.)
5. **LOW — benign-complement over-clarification:** 26/39
   ordinary clear complements clarify, e.g. "confirmed at
   reception", "booked in for thursday", "sorted with the
   clinic", "agreed over the phone", "confirmed by text",
   "planned for thursday morning", "scheduled for thursday",
   "reserved for thursday morning", "confirmed booking it
   over the phone", "decided to cancel it over the phone",
   "decided to move it over the phone"; plus "thursday
   morning is perfect" and correction "up to you, actually
   yes book it". Safe direction.

Voice-confirmed end-to-end (stubbed recognition, fresh page
per phrase):
- Maya confirm: "decided to book it on monday", "decided
  booking the other slot", "decided without booking it" and
  "decided to book it yesterday" each advanced to callback
  negotiation with Thursday 10:30 a.m. Scheduled — the
  rejected final booked her. "sorted out with my sister" and
  "yes book it, i have moved past it" stay + clarify, nothing
  advanced; clear "yes please book it" advances and stores.
- Sam cancel-confirm: "decided without cancelling it",
  "decided to scrap it next month" and "decided cancelling
  the other appointment" each cancelled (status "Callback
  logged", slot "Cancelled (was Friday at 11:00 a.m.)").
  "sorted with my sister" stays, not cancelled; clear "yes
  please cancel it" cancels.
- Seeded callback scene: "yes, same person as last time"
  resolved the ticket (status Resolved) instead of staying
  Scheduled; "yes, i have moved past it", "yes, sorted with
  my sister", "yes, up to you" stay Scheduled, nothing
  stored; clear "count me in" resolves.
- Negotiation clear "today at three please" stores the
  callback. 390 px zero overflow; zero console/page errors.

## Regression

Builder probes on the same build (regression only): D-30
2956/2956, D-29 2154/2154, D-28 885/885, D-27 773/773,
D-26 679/679, D-25 570/570. Own D-13–D-30 sample 29/29.

## Recommendation

NO-SHIP. D-31 fix round: make the affirming-tail exemption
value-aware (other-<noun>, non-offered day, next month,
until-<day>, yesterday, without-<gerund> void it), bring the
soft affirmation heads under the same guard (or stop them
affirming bare), add dead-to-me/dead-duck/let-go/passed-me-by
finals and the rotated deference/same-as/instead leaks, and
widen benign complements (at reception / with the clinic /
over the phone / booked in for <offered day>) to recover the
clear rate — then independent re-QA. Production untouched;
Preview deploy still pending the Vercel upload rate limit.
