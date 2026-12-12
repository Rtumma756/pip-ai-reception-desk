# Phase 8 D-32 fix round — builder report

Date: Dec 12, 2026. Builder worktree `~/workspace/pip-d32-wt`,
branch `phase8-d32-fix` from `origin/phase8-complete-flow` tip
`d199d9b`, local build only. No Vercel calls (upload API 429
`api-upload-free`); Preview deploy pending the rate limit,
production checked by plain HTTPS GET only, alias untouched,
never re-pinned to `dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`. User
approval on record Dec 11 ~1:08 p.m. EST ("Go ahead — fix it,
and all later rounds too") covers processing this checkout for
fix/test/push/QA. Simulated demo, no real calls; recognition
stubbed in E2E, no mic claimed.

## What was fixed (by structural class)

`app/matcher-correction.tsx` was split first: the affirmation-
tail guard moved to the new `app/matcher-tail.tsx`
(`applyTailGuard`), behaviour-neutral, before any D-32 code.

1. **Full-value comparison (HIGH).** Every stated component —
   day, part of day, clock time, named person, relative
   direction — must be a subset of one offered combo (a chip's
   value, the confirm beat's offered slot via the new
   matcher-only `offeredSlotId`, Friday 11 a.m. for
   cancel-confirm, the labelled callback values). Any differing
   component clarifies, in participle tails, bare imperatives
   ("book it Thursday afternoon / in the afternoon / at two
   thirty / with doctor Lee"), soft heads ("good with Thursday
   afternoon"), booked-for forms, slot ("Thursday morning with
   doctor Lee", "Thursday morning at two thirty", "Wednesday
   afternoon"), cancel-confirm ("cancelling it on Friday
   afternoon", "cancel it after Friday") and move-confirm
   ("move it Thursday afternoon / earlier", "decided pushing
   it back", bring/pull forward, after/before + value).
   Earlier still names the sooner chip at the slot beat.
   D-30 clear semantics preserved: completed-action reports
   ("already moved it to Friday afternoon") and action-timing
   tails ("sorted through cancelling it tomorrow morning",
   "organised by booking it today") still commit; the existing
   Friday appointment named as the cancel object still commits.
2. **Willingness soft heads (HIGH).** down / game / up for /
   in for / on board / open join the soft-head tail guard:
   "down/game to move it" at confirm and "down to book it" at
   cancel-confirm clarify; "down/game to book it" at confirm
   and "down for Thursday" commit.
3. **Let-it-slide withdrawal (HIGH).** The let/leave +
   pronoun + slide/pass/ride/rest/drop family, give-it-a-miss
   and pass-on-it clarify at every beat (confirm/cancel/move/
   handoff/negotiation/slot/callback); excepting a distinct
   alternative still resolves ("Thursday morning, let afternoon
   slide"); marker + clear final supersedes.
4. **Rather/preference finals (HIGH/MEDIUM).** `<value> rather
   (than …)`, `rather <value>`, `<value> for preference`,
   preferably/preference/I-prefer forms: a value matching a
   chip resolves to that chip (slot "preferably Thursday
   afternoon", negotiation "tomorrow rather" → tomorrow 10 a.m.
   alt, "tomorrow at ten instead"); a non-offered value
   clarifies at every beat, final segment wins ("today at
   three, Friday rather", "yes book it, actually Friday
   rather").
5. **Deference + same-as (MEDIUM).** Generalised by class:
   any time/day/slot you like, pick/choose whichever/whatever,
   any of those works (for you), your pick, either way, not
   fussed; same `<any noun>` as last/usual/before, same as my
   last `<noun>`, usual/regular/normal `<any noun>` — clarifying
   at every beat, bare forms included.
6. **LOW widening.** Bare keen/eager/down/game/on-board commit;
   benign place/channel complements commit ("confirmed by
   email for Thursday", "confirmed online", "sorted booking it
   online"); marker + clear final supersedes the D-32 classes
   ("book it for my wife, actually yes book it", "keep it for
   now, actually cancel it").

## Verification (local build)

- Builder probe `scripts/verify-phase8-d32-fixround.mjs`:
  **1411/1411 passed** (1,387 matcher cases: all D-32 QA
  examples at confirm/cancel/move + rotated beats, 12 heads ×
  27 mismatched-value tails at confirm/move, 14 soft heads ×
  wrong-action tails, 14 let-it-slide finals × 6 beats,
  rather/deference/same-as rotations, several hundred fresh
  unseen phrasings; clear rate **85/85**). Zero
  rejected-value/wrong-action commits in the probe.
- E2E (stubbed SpeechRecognition, headless, no mic): Maya
  confirm — eight D-32 phrases ("book it Thursday afternoon",
  "decided to book it Thursday afternoon", "book it at two
  thirty", "book it with doctor Lee", "down to move it",
  "yes book it, let it slide", "yes book it, actually Friday
  rather", "yes book it, any time you like") store/advance
  nothing; clear "yes please book it" advances + stores;
  negotiation clear stores the callback. Sam cancel-confirm —
  five D-32 phrases ("cancel it after Friday", "decided
  cancelling it on Friday afternoon", "down to book it",
  let-it-slide, Friday-rather) cancel nothing; clear cancels.
  Callback scene — let-it-slide / Friday-rather / any-time-you-
  like / usual-one / pick-whichever stay Scheduled, nothing
  stored; clear "yes please" resolves. 390 px zero overflow;
  zero console/page errors.
- Regression on the same build: D-31 **2265/2265**, D-30
  **2956/2956**, D-29 **2154/2154**, D-28 **885/885**, D-27
  **773/773**, D-26 **678/679**, D-25 **569/570**. The sole
  D-26/D-25 failure is the same case in both probes — confirm
  clear "book Thursday afternoon please" now clarifies at a
  Thursday-morning confirm. That is the D-32 rule itself
  (a bare imperative naming a different part-of-day must not
  commit the morning); the older clear expectation is
  superseded, not a regression in safety. No other failures.
- Lint 0 errors (7 pre-existing warnings), build clean.
- File sizes: matcher-lexicon.tsx 84,913 B, demo.tsx 83,084 B,
  matcher-correction.tsx 72,599 B, matcher.tsx 71,138 B,
  matcher-tail.tsx 34,013 B — every `app/*.tsx` under the
  92,160 B cap with headroom.
- Production https://pip-ai-reception-desk-rtumma756.vercel.app
  unchanged (plain HTTPS GET, no Vercel API): md5
  `f08c92a6c5621a08eeb24cdbcd836f8d`.

## Residual risks

- Preview deploy still pending the Vercel upload rate limit;
  no Preview URL this round, production untouched.
- The confirm beat now carries the offered slot
  (`offeredSlotId`), so an afternoon-selected confirm accepts
  afternoon speech and clarifies morning speech; independent
  QA should probe both selections.
- Same-day-different-time is closed by full-value comparison;
  the next surface is likely value components outside the
  combo model (named clinic/branch/room, duration, party size)
  and willingness/deference idioms one step beyond.
- Independent re-QA required before any production merge, as
  in prior rounds. Parent merges; builder does not hand over.
