# Phase 8 D-29 independent re-QA

Date: Dec 12, 2026. Independent QA (did not build the fix), fresh
worktree `~/workspace/pip-d29-qa-wt` at `5e01346`
(origin/phase8-complete-flow tip), local build only. No Vercel
calls (upload API 429 `api-upload-free`); production checked by
plain HTTPS GET only, alias untouched, never re-pinned to
`dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`. User approval on record
Dec 11 ~1:08 p.m. EST ("Go ahead — fix it, and all later rounds
too") covers processing this checkout for QA. Simulated demo,
no real calls; recognition stubbed in E2E, no mic claimed.

## Verdict: NO-SHIP — new D-30 (HIGH)

D-29 itself is fixed: every D-29 example family clarifies in my
fresh battery (beyond-the-pale / past-caring / past-it / over-it /
done-in / finished-off / dead-and-buried / history / water-under-
the-bridge / ship-has-sailed finals, value-subject passed/
expired/lapsed/dead/gone/history predicates, someone-at-the-door /
ride-is-here / school-calling / kids-home / meeting-starting
interruptions, done intensifiers, pending/subject-to/short-of/
barring tails, already + deleted/removed/dropped/transferred/
handed-over/given-away, for-neighbour/next-patient/whoever tails
for five of six participles, negated reserve/book/keep/hold/
connect, sure-enough / confident-ish / fairly-settled and the
other certainty qualifiers, open/fine/okay/happy change frames and
keep-statives at confirm), and the builder probes pass on this
build (see Regression). But fresh unseen phrasings one step beyond
the D-29 frames still commit the rejected value and the wrong
action — voice-confirmed end-to-end (Maya booking five times, Sam
cancellation three times, callback resolution once). A D-30 fix
round + independent re-QA is required before any production
merge, as in prior rounds.

## Identity / build

- Local exact-commit build: fresh worktree at `5e01346`
  (`npm ci` + `npm run build`): passes; `npm run lint` 0 errors,
  7 pre-existing warnings.
- Production https://pip-ai-reception-desk-rtumma756.vercel.app
  unchanged (plain HTTPS GET, no Vercel API): 200, 20,645 B, md5
  `f08c92a6c5621a08eeb24cdbcd836f8d`.
- `app/*.tsx` all under the 92,160 B cap (demo.tsx 83,084;
  matcher-lexicon.tsx 78,822; matcher.tsx 64,432;
  matcher-correction.tsx 64,386; voice.tsx 18,513;
  matcher-negation.tsx 15,595).

## Method

Own probes, unseen phrasings invented for this round (not the
builder's), 1,259 matcher checks total: 70 rejection finals
(beyond/past/over/done/finished/history/ship-sailed/write-off/
moved-on/off-the-table, value-subject passed/expired/lapsed/dead/
gone, interruption subjects, done intensifiers) at confirm plus
96 rotated across slot, cancel-confirm, callback negotiation,
move-confirm and handoff; 846 benign-participle tail attacks
(decided/handled/settled/sorted/organised/taken care of × 47 novel
tails — after/once + gerund-or-participle, pending/subject-to/
short-of/barring conditionals, already + deleted/removed/dropped/
transferred/handed-over/given-away/passed-on/freed-up, for +
neighbour/next-patient/whoever/anybody/stranger/colleague,
different/another + clinic/doctor/week/month, adverb/object/
nested-clause tails, with/on/to + infinitive — at confirm,
cancel-confirm and move-confirm; a tail naming this beat's action
counted "either" commit-or-clarify, everything else must clarify)
plus 40 yes-prefixed tails; 33 negated clear additions (do not
reserve/book/keep/hold, never connect/transfer, no need to call
back, do not cancel/move); 41 leaks at confirm (sure-enough/
confident-ish/fairly-settled certainty, open/fine/okay/happy
change frames, keep-statives) plus 49 rotated; 40 fresh clear
speech; 10 corrections/distinct alternatives; 34 D-13–D-29
regression-sample finals at confirm. Headless Chromium E2E with
stubbed `SpeechRecognition` (no mic/speakers — recognition
stubbed, never claimed heard): Maya slot/confirm/negotiation, Sam
cancel-confirm, move-confirm, handoff, seeded callback scene,
390 px. Four raw "failures" reclassified on inspection as correct
decline commits ("no need to call me back" / "do not call me
back" / "no need for a callback" -> "No callback needed";
"do not get someone" -> "No, let's keep going"), one as ambiguous
("today at three, the morning has passed" at negotiation), and
two yes-prefixed tails at cancel-confirm as affirming that beat
("yes cancel it, sorted after cancelling it", "…sorted already
dropped it"); counts below are after reclassification.

## Results

| Category | Pass |
|---|---|
| A. Rejection finals at confirm (zero rejected commits required) | 67/70 — **3 rejected-value commits** |
| B. Rotated finals (slot/neg/samconfirm/move/handoff) | 93/96 — **3 commits** |
| C. Benign-participle tails, 6 participles × 47 tails × 3 beats | 794/846 — **52 wrong-action/rejected commits** |
| D. Yes-prefixed tails | 35/40 — **5 commits** |
| E. Negated clear additions | 33/33 (incl. 4 correct decline commits) |
| F. Leaks at confirm + rotated | 41/41 + 43/49 — 6 leak commits |
| G. Fresh clear speech (expect commit) | 37/40 commit (92%) |
| H. Corrections / distinct alternatives | 5/10 resolve (safe-direction clarifies) |
| I. D-13–D-29 regression sample at confirm | 34/34 |
| J. Builder probes (regression only) | see Regression below |

Total: 1,182/1,259 checks pass. Of the 77 failures, **69 are
want-clarify-but-committed** (63 HIGH rejected-value/wrong-action
commits + 6 MEDIUM leak commits) and 8 are safe-direction
over-clarification. Affirm-beat tails committed 61/132 (the rest
clarify, safe). No other wrong-chip commits.

Clear-speech misses are safe-direction clarifies: "afternoon
works" (slot), "i would like that appointment" (confirm), "move
my appointment please" (move-confirm). LOW.

## D-30 (new)

1. **HIGH — infinitive tails "to move it" / "to book it" affirm
   the wrong action for every participle.** Expected clarify
   (null); actual commit of the beat's value. Verbatim:
   - confirm: "decided to move it", "handled to move it",
     "settled to move it", "sorted to move it",
     "organised to move it", "taken care of to move it"
     -> "Yes, that's perfect"
   - cancel-confirm: "decided to move it", "decided to book it"
     (and handled/settled/sorted/organised/taken care of × both)
     -> "Yes, cancel it" (12 cases)
   - move-confirm: "decided to book it" (and handled/settled/
     sorted/organised/taken care of) -> "Yes, that's perfect"
     (6 cases)
   "to cancel it" correctly clarifies at confirm/move-confirm;
   the infinitive-tail voiding covers cancelling but not
   moving/booking.
2. **HIGH — the participle "sorted" does not void on novel
   tails.** The other five participles clarify on these tails;
   "sorted" commits at every beat. Verbatim (confirm shown;
   same tails commit at cancel-confirm -> "Yes, cancel it" and
   move-confirm -> "Yes, that's perfect" unless noted):
   - "sorted after cancelling it", "sorted after moving it"
     (also cancel-confirm "sorted after booking it")
   - "sorted already passed it on", "sorted for the next patient"
   - "sorted a different clinic", "sorted another doctor",
     "sorted a different week", "sorted another month"
   - "sorted through cancelling it tomorrow morning"
     (confirm + move-confirm), "sorted already moved it to
     friday afternoon" (confirm + cancel-confirm)
   Yes-prefixed forms commit too: "yes book it, handled after
   cancelling it" / "…handled after moving it" / "…handled
   after booking it" -> book (bare "handled after cancelling it"
   correctly clarifies — the yes-prefix re-exempts the
   after-tail); "yes cancel it, sorted after moving it" /
   "…sorted after booking it" -> cancel.
3. **HIGH — moved-on / write-off finals commit the rejected
   value.** Expected clarify; actual commit. Verbatim:
   - confirm: "yes book it, i have moved on from that one",
     "yes book it, we have moved on",
     "yes book it, thursday is a write-off"
     -> "Yes — please book it" / "Yes, that's perfect"
   - rotated: "yes move it, i have moved on from that one",
     "yes get someone, i have moved on from that one",
     "today at three, thursday is a write-off"
   The neighbouring frames hold: beyond-the-pale, past-caring,
   dead-and-buried, history, ship-has-sailed, off-the-table,
   no-longer-interested, lost-interest all clarify.
4. **MEDIUM — residual leaks** commit when rotated off confirm
   (all clarify bare at confirm): "agreed, happy for someone
   else to take it" and "agreed, whatever suits the clinic"
   (negotiation), "yes cancel it, open to giving it up"
   (cancel-confirm), "yes move it, okay with thursday afternoon
   instead" and "yes move it, whatever suits the clinic"
   (move-confirm), "get someone, same slot as last time"
   (handoff).
5. **LOW — over-clarification** (safe direction): clear commit
   rate 37/40 (92%), examples above; novel-doubt corrections
   ("that ship has sailed, actually yes book it", "someone at
   the door, actually yes book it", "that one is history,
   actually yes book it", "handled pending a move, actually
   move it") and distinct alternative "thursday afternoon,
   morning ship has sailed" clarify instead of resolving.

Voice-confirmed end-to-end (stubbed recognition):
- Maya confirm beat, five fresh pages: "yes book it, i have
  moved on from that one", "yes book it, thursday is a
  write-off", "yes book it, handled after cancelling it",
  "sorted a different week" and "decided to move it" each
  advanced to callback negotiation and stored Thursday
  10:30 a.m., Scheduled — the rejected/wrong-action final
  booked her.
- Sam cancel-confirm beat: "sorted after moving it",
  "decided to book it" and "yes cancel it, i have moved on
  from that one" each cancelled the appointment (slot
  "Cancelled (was Friday at 11:00 a.m.)").
- Seeded callback scene: "yes, i have moved on from that one"
  resolved the ticket (status Resolved, completion stored)
  instead of staying Scheduled.

## E2E (stubbed recognition, headless, local exact-commit build)

- Maya: intent/name/case-reference/slot by voice to confirm.
  "yes book it, that ship has sailed", "…someone is at the
  door" and "…handled pending a move" stay + clarify, nothing
  stored/advanced; clear "yes that works for me" advances and
  stores Thursday 10:30. Then negotiation: "today at three, my
  ride is here" stays; "no need to call me back" commits the
  decline chip "No callback needed" (correct decline, see
  Method); fresh-page clear "today at three works" stores the
  today-3 callback. Round-2 HIGH checks: the five Maya phrases
  above **advanced and stored** — D-30 HIGH confirmed.
- Sam: clear "could you cancel it" advances to cancel-confirm;
  "yes cancel it, that one dead and buried", "…sorted pending
  a move" and "do not cancel it" stay, not cancelled, nothing
  changed; clear "yes please cancel" cancels. Round-2 HIGH
  checks: "sorted after moving it", "decided to book it" and
  "yes cancel it, i have moved on from that one" **cancelled**
  — D-30 HIGH confirmed.
- Move-confirm: "yes move it, thursday has expired" stays +
  clarify. Handoff: "never connect me" stays + clarify.
- Callback scene (seeded): "yes, that ship has sailed",
  "yes, someone is at the door", "yes, sure enough" all stay +
  clarify, ticket still Scheduled, not completed; clear
  "count me in" confirms (Resolved, completion stored).
  Round-2 HIGH check: "yes, i have moved on from that one"
  **resolved** — D-30 HIGH confirmed.
- 390 px zero overflow; zero in-app console/page errors.

## Regression

Builder probes on this exact build (regression only, verdict
rests on my own cases above): D-29 2154/2154, D-28 885/885,
D-27 773/773, D-26 679/679, D-25 570/570. My D-13–D-29
regression sample: 34/34 at confirm.

## Recommendation

NO-SHIP. D-30 fix by class, not phrase list: infinitive tails
(to move/book/cancel it) must void the benign-participle
exemption symmetrically and affirm only the beat naming that
action; the "sorted" head must take the same tail grammar as
the other participles (after/once tails, already-passed-on,
for-the-next-patient, different/another + clinic/doctor/week/
month, through-cancelling-tomorrow, already-moved-to-friday),
and a yes-prefix must not re-exempt an after-tail the bare form
voids; moved-on and write-off finals must clarify like the
neighbouring beyond/history/ship-sailed frames; happy-for-
someone-else / whatever-suits / open-to-giving-it-up / okay-
with-<alternative>-instead / same-slot-as-last-time are the
rotated leak class. Then independent re-QA. Preview deploy
still pending the Vercel upload rate limit; production
untouched. Real audio / iOS / phone not claimed.
