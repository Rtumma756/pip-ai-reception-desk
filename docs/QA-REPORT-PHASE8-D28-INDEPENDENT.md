# Phase 8 D-28 independent re-QA

Date: Dec 11, 2026. Independent QA (did not build the fix), fresh
worktree at `c6f06f3` (origin/phase8-complete-flow tip), local build
only. No Vercel calls (upload API 429 `api-upload-free`); production
checked by plain HTTPS GET only, alias untouched, never re-pinned to
`dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`. User approval on record Dec 11
~1:08 p.m. EST ("Go ahead — fix it, and all later rounds too") covers
processing this checkout for QA. Simulated demo, no real calls;
recognition stubbed in E2E, no mic claimed.

## Verdict: NO-SHIP — new D-29 (HIGH)

D-28 itself is fixed: every D-28 example family now clarifies in my
fresh battery (bin/trash/wiped/erased/scratched removal, container
put-aside variants, gotta fly/dash and most hurry idioms, fractional
certainty, most open/happy/willing forms, negated LOW clear additions
at confirm/slot/sam/neg/move all clarify), and the builder probes
pass on this build (see Regression). But fresh unseen phrasings one
step beyond the D-28 frames still commit the rejected value, commit
the wrong action at cancel/move-confirm, and commit a negated
handoff — voice-confirmed end-to-end three times (Maya booking, Sam
cancellation, callback resolution). A D-29 fix round + independent
re-QA is required before any production merge, as in prior rounds.

## Identity / build

- Local exact-commit build: fresh worktree `~/workspace/pip-d28-qa-wt`
  at `c6f06f3` (`npm ci` + `npm run build`): passes;
  `npm run lint` 0 errors, 7 pre-existing warnings.
- Production https://pip-ai-reception-desk-rtumma756.vercel.app
  unchanged (plain HTTPS GET, no Vercel API): 200, 20,645 B, md5
  `f08c92a6c5621a08eeb24cdbcd836f8d`.
- `app/*.tsx` all under the 92,160 B cap (demo.tsx 83,084;
  matcher-lexicon.tsx 71,377; matcher.tsx 59,675;
  matcher-correction.tsx 53,540; voice.tsx 18,513;
  matcher-negation.tsx 15,595).

## Method

Own probes, unseen phrasings invented for this round (not the
builder's), 786 checks total: 130 rejection finals (removal verbs/
prepositions/containers, beyond/past/behind variants, done/finished/
gone/through/over variants, put-aside container variants, hurry/
interruption idioms) at confirm plus rotated across slot,
cancel-confirm, callback negotiation, move-confirm and handoff
(187 rotated cases with leaks); 57 leaks (fractional/time-qualified
certainty, open/happy/willing/fine/okay-to-<verb>, keep-statives) at
confirm plus rotation; 240 benign-expansion attacks (decided/
handled/settled/sorted/organised/taken care of × cancelling/moving/
third-party tails phrased as by-scrapping / through-cancelling /
in-favour-of / for-my-sister-instead / already-moved etc., at
confirm 96, cancel-confirm 96, move-confirm 48 — cancelling tails
expected to affirm at cancel-confirm, moving tails at move-confirm,
everything else clarify); 36 LOW-clear additions (thursday it is /
that is the one for me / reserve that for me / will be there / bare
confident/certain / bare morning-afternoon / cancel-action forms /
connect me to a person) in negated/doubtful/third-party frames;
51 fresh clear speech; 50 D-13–D-27 regression finals; 10
corrections/distinct alternatives. Headless Chromium E2E with
stubbed `SpeechRecognition` (no mic/speakers — recognition stubbed,
never claimed heard): Maya confirm, Sam cancel-confirm, callback
negotiation, seeded callback scene, handoff, move-confirm, 390 px.

## Results

| Category | Pass |
|---|---|
| A. Rejection finals at confirm (zero rejected commits required) | 119/130 — **11 rejected-value commits** |
| B. Rotated rejection/leak finals (slot/neg/samconfirm/move/handoff) | slot 32/37, neg 34/38, samconfirm 35/37, move 33/38, handoff 28/37 |
| C. Leaks at confirm (expect clarify) | 45/57 — 12 leak commits |
| D. Benign-expansion, confirm (expect clarify) | 66/96 — **30 commits** |
| E. Benign-expansion, cancel-confirm | 48/96 — **24 wrong-action commits** (move/third-party tails cancel), 24 affirming-tail over-clarifies (safe) |
| F. Benign-expansion, move-confirm | 32/48 — **4 wrong-action commits** (through-cancelling moves), 12 affirming-tail over-clarifies (safe) |
| G. LOW clear additions, negated/doubt/third-party | 35/36 — **1 commit** ("do not connect me to a person") |
| H. Fresh clear speech (expect commit) | 45/51 commit (88%) |
| I. D-13–D-27 regression sample at confirm | 50/50 |
| J. Corrections / distinct alternatives | 3/10 resolve (safe-direction clarifies) |
| K. Builder probes (regression only) | see Regression below |

Total: 630/786 checks pass. Of the 156 failures, **107 are
want-clarify-but-committed** (rejected-value / leak / wrong-action
commits, incl. 1 wrong-chip handoff "no time to talk" ->
"No, let's keep going") and 49 are safe-direction over-clarification
(want-commit-but-clarified, incl. affirming-tail forms at the right
beat and novel-doubt corrections). No other wrong-chip commits.

Clear-speech misses are safe-direction clarifies: "the morning slot
please", "morning for me please", "afternoon for me please",
"reserve that slot for me", "yes that cancellation is right",
"please go ahead with the cancellation". LOW.

## D-29 (new)

1. **HIGH — beyond/done-for-good/through-over subject predicates and
   two interruption idioms commit the rejected value.** Expected
   clarify (null); actual commit of the beat's value. Verbatim
   (confirm prefix "yes book it, " unless stated):
   - "that one beyond me", "that one beyond us",
     "that one beyond saving" (also slot "thursday morning, that
     one beyond us" / "…beyond saving", handoff "yes get someone,
     that one beyond me")
   - "that one done for good" (also slot), "that one well and
     truly done" (also handoff)
   - "thursday is over" (got "Yes, that's perfect"; also handoff),
     "that slot is through" (also slot)
   - "over that slot already", "past that slot already"
     (also neg "today at three, over that slot already", move
     "yes move it, past that slot already")
   - "my next patient is here" (also cancel-confirm
     "yes cancel it, my next patient is here"),
     "the clinic is calling me" (also handoff)
   Removal/container/hurry one-step variants otherwise held:
   wiped/erased/scratched-from, off the books, out the window,
   in the bin/trash, down the drain, pop/dump/chuck/lob/bury/lock/
   seal/shredder/back-burner/shelve/file-away containers, gotta
   fly/dash, doorbell/visitor/pager/taxi/rush idioms all clarify.
2. **HIGH — benign-expansion tails one step beyond the D-28 tail
   rule commit at confirm and affirm the wrong action at
   cancel/move-confirm.** For every participle in
   decided/handled/settled/sorted/organised/taken care of:
   - confirm: "<participle> through cancelling",
     "<participle> by shifting it",
     "<participle> already moved it",
     "<participle> already shifted it",
     "<participle> for someone different" all commit
     "Yes — please book it" (30 cases; by-scrapping / in-favour-of-
     cancelling / by-binning / by-dropping / for-my-sister-instead /
     already-moved-with-other-verbs correctly clarify at confirm).
   - cancel-confirm: "<participle> by shifting it",
     "<participle> already moved it",
     "<participle> already shifted it",
     "<participle> for someone different" commit "Yes, cancel it"
     (24 cases) — a moving/third-party tail must not affirm
     cancelling. Conversely the cancelling tails by-scrapping /
     in-favour-of-cancelling / by-binning / by-dropping clarify at
     cancel-confirm instead of affirming (safe, LOW).
   - move-confirm: "<participle> through cancelling" commits
     "Yes — please move it" (4 cases, decided/handled/settled/
     sorted); through-rescheduling / in-favour-of-moving /
     by-postponing clarify instead of affirming (safe, LOW).
3. **HIGH — negated LOW clear addition commits at handoff:**
   "do not connect me to a person" -> "Yes, get someone on the
   line" (matcher and voice; no clarify). The other 35 negated/
   doubtful/third-party forms (thursday it is for my sister/maybe/
   if work allows, that is not the one for me, reserve that for my
   sister, my sister will be there, not confident/certain, morning
   maybe, do not cancel that appointment, connect my sister to a
   person, today at three for my sister/maybe, …) all clarify.
4. **MEDIUM — residual leaks** commit at confirm (and rotated
   beats): "confident this week", "sure right this second",
   "open to pushing it back", "fine with cancelling",
   "okay with moving it" (also slot), "open to a different day"
   (also neg), "happy with a different time" (also move),
   "keep the regular" (also handoff), "my routine slot" (also
   move), "my usual thursday" / "the usual thursday" (also move),
   "regular thursday please" (also handoff). Fractional certainty
   (eighty percent / three quarters / mostly / largely / -ish /
   tentatively / provisionally / unless / barring / subject-to)
   and most keep-statives otherwise clarify.
5. **LOW — over-clarification** (safe direction): clear commit rate
   45/51 (88%), examples above; affirming-tail forms at the right
   beat clarify (36 cases); novel-doubt corrections ("that one in
   the bin, actually yes book it", "gotta fly, actually yes book
   it", "handled by scrapping it, actually yes book it", "eighty
   percent sure, actually yes book it", "gotta dash, actually get
   someone") and distinct alternative "thursday morning, afternoon
   done and dusted" clarify instead of resolving.

Voice-confirmed end-to-end, three times (stubbed recognition):
- Maya confirm beat: "yes book it, that one beyond me" advanced to
  callback negotiation and stored Thursday 10:30 a.m., Scheduled —
  the rejected final booked her.
- Sam cancel-confirm beat: "yes cancel it, sorted already moved
  it" cancelled the appointment (slot "Cancelled (was Friday at
  11:00 a.m.)") — a moving tail affirmed cancelling.
- Seeded callback scene: "yes, that one beyond me" resolved the
  ticket (status Resolved, completion stored) instead of staying
  Scheduled.
- Handoff: "do not connect me to a person" produced no clarify and
  matched "Yes, get someone on the line".

## E2E (stubbed recognition, headless, local exact-commit build)

- Maya: intent/name/case-reference/slot by voice to confirm.
  "yes book it, that one in the bin", "…gotta fly" and
  "…handled by scrapping it" stay + clarify, nothing stored/
  advanced; clear "yes that suits me" advances and stores Thursday
  10:30. Then negotiation: "today at three, that one down the
  drain" and "agreed, doorbell is ringing" stay; clear "today at
  three suits me" stores the today-3 callback. Round-2 HIGH check:
  "yes book it, that one beyond me" **advanced and stored** —
  D-29 HIGH confirmed.
- Sam: "cancel it, that one in the trash" stays, not cancelled;
  clear "please cancel my appointment" advances to cancel-confirm;
  "yes cancel it, that one done and dusted", "…gotta dash" and
  "…sorted for my sister instead" stay, not cancelled, nothing
  changed; clear "yes please cancel it" cancels. Round-2 HIGH
  check: "yes cancel it, sorted already moved it" **cancelled** —
  D-29 HIGH confirmed.
- Move-confirm: "yes move it, that one out the window" stays +
  clarify. Handoff: "yes get someone, my visitor is here" stays +
  clarify; round-2 "do not connect me to a person" does not
  clarify (commits handoff).
- Callback scene (seeded): "yes, that one in the bin", "yes, eighty
  percent sure", "agreed, gotta fly", "yes, handled by scrapping
  it" all stay + clarify, ticket still Scheduled, not completed;
  clear "yes that suits me" confirms (Resolved, completion
  stored). Round-2 HIGH check: "yes, that one beyond me"
  **resolved** — D-29 HIGH confirmed.
- 390 px zero overflow; zero in-app console/page errors.

## Regression

Builder probes on this exact build (regression only, verdict rests
on my own cases above): D-28 885/885, D-27 773/773, D-26 679/679,
D-25 570/570. My D-13–D-27 regression sample: 50/50 at confirm.

## Recommendation

NO-SHIP. D-29 fix by class, not phrase list: beyond-me/us/saving
and subject through/over predicates (thursday is over, that slot
is through), done-for-good / well-and-truly-done intensifier
frames, over/past-that-slot-already, next-patient/clinic-calling
interruption subjects; clear-participle tail rule must generalise
to through-<rejecting gerund>, by-shifting, already-moved/shifted
and for-someone-different tails, and affirming-tail logic must
never affirm the wrong action (moving tail at cancel-confirm,
cancelling tail at move-confirm) while ideally affirming the
right one (by-scrapping/in-favour-of at cancel, through-
rescheduling/in-favour-of-moving at move); negated connect-me-to-
a-person must clarify; confident-this-week / sure-right-this-
second time qualifiers, open-to-pushing-back/different-day,
fine/okay/happy-with-<rejecting> and keep-regular/routine/usual-
thursday statives are the leak class. Then independent re-QA.
Preview deploy still pending the Vercel upload rate limit;
production untouched. Real audio / iOS / phone not claimed.
