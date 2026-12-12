# Phase 8 D-30 fix round (builder report)

Date: Dec 12, 2026. Builder fix for independent D-29 re-QA
NO-SHIP (`docs/QA-REPORT-PHASE8-D29-INDEPENDENT.md`). Local
build only; no Vercel calls (upload API 429 `api-upload-free`)
— **Preview deploy pending the rate limit**, to be re-run by
the parent. Production checked by plain HTTPS GET only, alias
untouched, never re-pinned to
`dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`. User approval on record
Dec 11 ~1:08 p.m. EST ("Go ahead — fix it, and all later rounds
too") covers processing this checkout for the fix round.
Simulated demo, no real calls; recognition stubbed in E2E, no
mic claimed.

## Root cause

The D-28/D-29 tail grammar enumerated forms; any tail one step
beyond it committed because some participle heads (sorted, also
agreed/confirmed) are bare affirmation words in the inner rules
and a yes-prefix commits via the book-it/move-it rules, while
the other participles clarified only because they carry no
affirmation of their own. REJECT_TAIL had no infinitive
(to + base verb), no after/once/following + gerund, no
for-the-next-patient/for-the-clinic, bare different/another
only before day/time nouns, already + participle + particle
("already passed it on") broke the anchor, and a trailing time
phrase ("through cancelling it tomorrow morning", "already
moved it to Friday afternoon") escaped the anchored final.

## Fix by class (structural, not phrase list)

1. **General participle-tail guard** (the backstop): for EVERY
   clear-participle head uniformly, the exemption holds only
   for an empty/benign tail (polite tail, sorted out, done
   deal, locked in, on/for/with a stated offered value, for
   me/us, an object/diary complement, to go ahead/attend) or a
   tail affirming exactly this beat's action and nothing else
   rejecting. Any other substantive tail — a different action
   however phrased (infinitive, gerund, participle, bare verb),
   a different person/day/value, against/instead/pending, or a
   tail the matcher does not understand at all — clarifies.
   Runs after marker-supersede + correction rewrite, so
   "handled by scrapping it, actually yes book it" still
   resolves; a prefix affirming a different action never
   re-exempts a voiding tail. Affirming tails in every grammar
   form affirm their beat (decided to cancel/shift/reserve it,
   sorted after cancelling it, decided once moved, following
   cancellation, already cancelled it yesterday).
2. **Tail grammar generalised** as a second layer:
   after/once/following/before + gerund or participle;
   infinitive to + base verb + object/particle symmetric for
   every action verb (move/book/cancel/shift/keep/change/
   reschedule/scrap/reserve…); for + the/my/next-party noun
   generally (for Thursday/morning value complements stay
   benign); bare different/another/other + ANY noun (clinic/
   doctor/week/month/dentist…); already + participle + object
   + particle (passed it on, freed it up, handed it over);
   trailing time phrases in the qualifier tail, offered-day
   values excluded so a distinct stated alternative
   ("dump Thursday morning, Thursday afternoon") is never eaten
   as trailing time.
3. **Moved-on / write-off finals**: have/has/we/i + moved on +
   optional from/to object (moved on to a stated offered value
   stays the move itself); value-is-a-write-off/lost-cause/
   dead-loss/non-starter predicates and write-it-off; plus
   ship-has-sailed, value-is-history and at-the-door
   interruptions — all clarify like beyond/history, at every
   beat including callback/handoff. Excepting a distinct
   stated alternative still resolves (Thursday afternoon,
   morning ship has sailed; Thursday morning, afternoon is a
   write off); marker + clear final supersedes every class.
4. **Rotated leaks**: open/fine/okay/happy-class + for/to/
   with/about + a third party taking the value (happy for
   someone else / for the next patient / for the clinic), a
   giving-up gerund/infinitive (open to giving it up, happy to
   hand it over), or a stated value marked instead (okay with
   Thursday afternoon instead — happy with Thursday itself
   stays clear); deference to another party (whatever suits
   the clinic/you, whatever works for the team, whatever you
   decide, your call); same-<noun>-as-last-time/before/usual
   keep-statives at every beat, tagged handoff/callback
   included.
5. **LOW clear**: bare part + works/suits/fits picks that part
   (afternoon works); wanting the offered appointment
   (I would like that appointment) confirms where no
   cancel/move chip makes it ambiguous; move my/the appointment
   affirms a single move chip (two-move-chip beat with no
   stated slot still clarifies); novel-doubt corrections
   (ship has sailed / someone at the door / that one is
   history / handled pending a move / moved on / write-off /
   sorted a different week / decided to move it, actually …)
   resolve to the clear final.

## Verification (local exact build, headless, stubbed recognition)

- Builder probe `scripts/verify-phase8-d30-fixround.mjs`:
  **2956/2956 passed**. All D-30 QA examples at confirm/
  cancel-confirm/move-confirm + rotated slot/negotiation/
  handoff beats; 15 participles × 50 novel tails × 3 beats =
  2,250 cases plus 360 yes-prefixed tails — zero
  rejected-value or wrong-action commits, affirming tails
  commit only at their own beat; 85 fresh moved-on/write-off
  finals and 98 rotated leaks all clarify; clear speech
  **46/46 (100%)** committed; corrections/distinct
  alternatives resolve.
- E2E (stubbed `SpeechRecognition`, no mic claimed): Maya
  confirm — "yes book it, i have moved on from that one",
  "yes book it, thursday is a write-off", "yes book it,
  handled after cancelling it", "sorted a different week",
  "decided to move it" each stay + clarify, nothing stored/
  advanced; clear "i would like that appointment" advances to
  negotiation and stores the Thursday slot. Negotiation —
  happy-for-someone-else / whatever-suits-the-clinic /
  today-at-three-write-off stay, no callback/status change;
  clear today-at-three stores the callback. Sam
  cancel-confirm — "sorted after moving it", "decided to book
  it", "yes cancel it, i have moved on from that one" stay,
  not cancelled, nothing changed; clear "decided to cancel it"
  cancels. Move-confirm — okay-with-instead stays; clear
  "move my appointment please" advances. Handoff —
  same-slot-as-last-time stays. Callback scene (seeded) —
  moved-on / write-off / sorted-after-cancelling / same-slot
  stay Scheduled, nothing stored; clear count-me-in resolves.
  390 px zero overflow; zero in-app console/page errors.
- Regression on the same build: D-29 **2154/2154**, D-28
  **885/885**, D-27 **773/773**, D-26 **679/679**, D-25
  **570/570**. (Two interim regressions — "locked in" and
  "dump Thursday morning, Thursday afternoon" — were found by
  the D-28/D-27 probes during the round and fixed structurally
  before the final run: particle tails locked-in/pinned-down
  are benign, done-in stays a rejection final, and offered-day
  values are excluded from trailing-time consumption.)
- Lint 0 errors (7 pre-existing warnings); build clean.
- File sizes: matcher.tsx 67,017 B, matcher-lexicon.tsx
  84,653 B, matcher-correction.tsx 76,017 B, demo.tsx
  83,084 B, matcher-negation.tsx 15,595 B — all under the
  92,160 B cap.
- Production https://pip-ai-reception-desk-rtumma756.vercel.app
  unchanged by plain HTTPS GET: 200, 20,645 B, md5
  `f08c92a6c5621a08eeb24cdbcd836f8d`. No Vercel calls;
  **Preview deploy pending the upload rate limit**.

## Residual risks

- Affirming tails in unlisted grammar forms may still clarify
  (safe direction) rather than commit; wrong-action commits
  require a tail the general guard classifies as affirming
  this beat while meaning another action.
- Participle + benign-tail complements beyond the enumerated
  benign classes (e.g. "confirmed at reception") clarify
  instead of committing — safe direction, measured by the
  clear-commit rate in independent re-QA.
- Real audio / iOS / phone not claimed; independent re-QA
  required before any production merge.
