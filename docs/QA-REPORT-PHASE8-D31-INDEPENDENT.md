# Phase 8 D-31 independent re-QA

Date: Dec 12, 2026. Independent QA (did not build the fix),
fresh worktree `~/workspace/pip-d31-qa-wt` at `2dda28b` on
`origin/phase8-complete-flow`, local build only. No Vercel
calls (upload API 429 `api-upload-free`); production checked
by plain HTTPS GET only, alias untouched, never re-pinned to
`dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`. User approval on record
Dec 11 ~1:08 p.m. EST ("Go ahead — fix it, and all later
rounds too") covers processing this checkout for
fix/test/push/QA. Simulated demo, no real calls; recognition
stubbed in E2E, no mic claimed.

## Verdict: NO-SHIP — new D-32 (HIGH)

D-31 itself is fixed: the builder probe passes 2265/2265 and
the independent D-30 probe now passes 2968/2968 on this build,
with D-30..D-25 regression green (below). But one step
beyond, a different time-of-day/time after an affirming verb
commits the offered slot ("book it thursday afternoon" at a
Thursday-morning confirm), "let it slide" commits at every
beat, instead-value "friday rather" finals commit at
negotiation/move/handoff/callback, and new soft heads
(down/game) commit the wrong action. Voice-confirmed
end-to-end (Maya booked Thursday 10:30, Sam cancelled,
callback resolved). A D-32 fix round + independent re-QA is
required before any production merge, as in prior rounds.

## Identity / build

- Local exact-commit build: fresh worktree at `2dda28b`
  (`npm ci` + `npm run build`): passes; `npm run lint`
  0 errors, 7 pre-existing warnings.
- Production https://pip-ai-reception-desk-rtumma756.vercel.app
  unchanged (plain HTTPS GET, no Vercel API): 200, 20,645 B,
  md5 `f08c92a6c5621a08eeb24cdbcd836f8d`.
- `app/*.tsx` all under the 92,160 B cap
  (matcher-correction.tsx 92,112; matcher-lexicon.tsx 84,913;
  demo.tsx 83,084; matcher.tsx 71,138;
  matcher-negation.tsx 15,595).

## Method

Own probe `scripts/verify-phase8-d31-independent.mjs`, unseen
phrasings invented for this round, 1,142 checks (1,116 matcher
cases + E2E/390px/console): A1 affirming-tail smuggle one step
beyond — different time-of-day, named doctor/clinic/branch,
"book it for my wife", "book it twice", "book it if it rains",
"keep it for now", "cancel it after friday", "move it
earlier/later", negated affirmations ("decided against
booking/cancelling/moving it") at right and wrong beats (512);
A2 soft heads keen/eager/fine/cool/okay/down/good with/to
<verb> plus up-for/game/on-board/excited etc., bare soft
affirmations (108); A3 dead-to-me family variants ("thursday
is finished for me", "that slot is toast", "i am done chasing
that", "let it slide", "missed that boat", …) at six beats
(128); A4 instead/deference/same-as variants ("friday rather",
"monday preferably", "whichever you like", "dealers choice",
"same doctor as last time", "the usual please", …) at all
beats (150); A5 benign place/channel/value complements vs
smuggling complements (50); A6 fresh clear + corrections/
alternatives (50); G D-13–D-24-style hedge/farewell sample
(22); E2E stubbed SpeechRecognition, fresh page per phrase,
390 px, console (26). One raw failure reclassified as correct:
handoff "down to keep going" resolves the decline chip, which
is what it says. Rejected-value/wrong-action commits HIGH,
deference/same-as leaks MEDIUM, over-clarification LOW.

## Results

| Category | Pass |
|---|---|
| A1 affirming-tail smuggle | 472/512 — **40 HIGH commits** |
| A2 soft heads (wrong-action) | 74/80 — **6 HIGH commits** |
| A2 soft clear (expect commit) | 20/28 commit (71%) |
| A3 dead-family finals | 122/128 — **6 HIGH commits** |
| A4 instead-value | 44/56 — **12 HIGH commits** |
| A4 deference | 101/120 — **19 MEDIUM leaks** |
| A4 same-as | 54/70 — **16 MEDIUM leaks** |
| A4 distinct alternative | 1/4 |
| A5 benign complements (expect commit) | 27/34 commit (79%) |
| A5 smuggling complements | 14/16 — **2 HIGH commits** |
| A6 fresh clear | 29/29 commit (100%) |
| A6 corrections | 13/17 |
| G regression sample | 22/22 |
| E2E / 390 px / console | see below; overflow 0, zero errors |

Total 1,016/1,142. Matcher failures: **63 HIGH**
rejected-value/wrong-action commits, **39 MEDIUM** leak
commits, **21 LOW** over-clarifications (plus 3 HIGH E2E
confirmations of matcher commits). Clear rate honestly:
ordinary clear speech 29/29 (100%), benign complements
27/34 (79%), bare/soft clear 20/28 (71%) — safe direction.

What held, notably: "book it for my wife/husband/daughter",
"book it twice", "book it if it rains", "keep it for now",
named clinic/branch after a participle head, "decided against
booking/cancelling/moving it" at every beat, keen/eager/fine/
cool/okay with/to wrong-action tails, "thursday is finished
for me" / "that slot is toast" / "missed that boat" and 17
other dead-family finals, "whichever you like" / "dealers
choice" / "same doctor as last time" / "the usual please",
and marker + clear-final corrections in most forms.

## D-32 (new)

1. **HIGH — a different time-of-day/time after an affirming
   verb commits the offered value.** The value-aware guard
   catches a non-offered day, but not the offered day at a
   different time of day, a bare different time, or
   earlier/later/back. Expected clarify (null); actual commit
   shown. Verbatim:
   - confirm (Thursday morning offered) -> "Yes — please book
     it": "decided to book it thursday afternoon" (all six
     heads tested: decided/sorted/confirmed/agreed/settled/
     arranged, infinitive and gerund), "book it thursday
     afternoon", "yes book it thursday afternoon", "book it
     in the afternoon", "book it at two thirty", "book it
     with doctor lee", "eager to book it thursday afternoon",
     "good with thursday afternoon", "booked for thursday
     afternoon", "confirmed thursday afternoon by phone"
     (-> "Yes, that's perfect")
   - slot -> "Thursday morning works": "thursday morning
     with doctor lee"
   - cancel-confirm (Friday 11:00 a.m. existing) -> "Yes,
     cancel it": "decided cancelling it on friday afternoon"
     (all six heads), "cancel it after friday", "yes cancel
     it after friday"
   - move-confirm (to Thursday morning) -> "Yes — please move
     it": "decided to move it thursday afternoon" (five of
     six heads), "move it thursday afternoon", "move it
     earlier", "yes move it earlier", "decided pushing it
     back" (five heads), "fine to move it thursday afternoon"
   Neighbouring smuggles do clarify (thursday afternoon after
   some heads at move, "move it later", "bring it forward",
   named clinic/branch, for-my-wife, twice, if-it-rains,
   keep-for-now, decided-against) — the hole is specifically
   same-day-different-time, bare time/doctor, earlier/back,
   and after-<existing-day>.
2. **HIGH — soft heads down/game commit the wrong action.**
   "down to move it" and "game to move it" at confirm ->
   "Yes, that's perfect"; "down to book it" at cancel-confirm
   -> "Yes, cancel it". (Keen/eager/fine/cool/okay/up-for/
   on-board/excited wrong-action tails all clarify; bare
   "keen"/"eager"/"i am down"/"on board" over-clarify, LOW.)
3. **HIGH — "let it slide" commits at every beat.**
   "yes book it, let it slide", "yes cancel it, let it
   slide", "yes move it, let it slide", "get someone, let it
   slide", "today at three, let it slide", "thursday
   morning, let it slide" all commit the beat's value. The
   other 19 dead-family finals tested clarify everywhere.
4. **HIGH/MEDIUM — instead-value "rather/preference" finals
   commit outside confirm/slot.** "today at three, friday
   rather" / "rather friday please" / "friday for
   preference" / "friday rather than thursday" at negotiation
   -> "Yes — today at 3:00 p.m. works"; the same four after
   "yes move it," -> "Yes — please move it"; after "get
   someone," -> handoff accept (MEDIUM); "yes book it,
   actually friday rather" -> "Yes, that's perfect" (final
   segment does not win). Bare/prefixed forms at confirm and
   slot clarify, and "monday preferably" clarifies everywhere.
5. **MEDIUM — deference/same-as one step beyond leak.**
   Deference: "any time you like", "pick whichever", "any of
   those works for you" commit after an affirmation at
   confirm/slot/negotiation/handoff/cancel/move (19 cases;
   bare "any of those works for you" also commits at
   negotiation). Same-as: "same time as last week", "same as
   my last appointment", "usual one please", "my regular
   doctor please", "the usual doctor please" commit at
   confirm/negotiation/handoff (16 cases; the last three
   bare at handoff). "Whichever you like/fancy", "dealers
   choice", "your call", "same doctor as last time", "the
   usual please" all clarify.
6. **LOW — over-clarification:** bare "keen", "eager", "i am
   down", "down for thursday", "cool with thursday morning",
   "game for thursday", "on board", "on board with
   thursday"; benign "confirmed by email for thursday",
   "sorted with reception for thursday", "agreed with the
   clinic for thursday morning", "confirmed online", "sorted
   booking it online" (also cancelling/moving online);
   corrections "book it for my wife, actually yes book it",
   "keep it for now, actually yes book it", "keep it for
   now, actually cancel it"; distinct alternatives
   "preferably thursday afternoon" (slot), "tomorrow rather"
   and "preferably tomorrow morning" (negotiation). Safe
   direction.

Voice-confirmed end-to-end (stubbed recognition, fresh page
per phrase):
- Maya confirm: "book it thursday afternoon" advanced to
  callback negotiation with Thursday 10:30 a.m. Scheduled —
  the rejected afternoon booked the morning. The other nine
  phrases ("book it for my wife", "decided against booking
  it", "keen to move it", "yes book it, thursday is finished
  for me", "yes book it, friday rather", "book it twice",
  "keep it for now", "yes book it, whichever you like",
  "yes book it, the usual please") stayed + clarified,
  nothing stored/advanced; clear "yes please book it"
  advanced and stored.
- Sam cancel-confirm: "cancel it after friday" cancelled
  (ticket "Cancelled (was Friday at 11:00 a.m.)"). "Decided
  against cancelling it", "keen to book it", "keep it for
  now", "yes cancel it, that slot is toast" cancelled
  nothing; clear "yes please cancel it" cancelled.
- Callback scene: "yes, friday rather" resolved the ticket
  (status Resolved). "Yes, whichever you like", "yes, the
  usual please", "yes, thursday is finished for me", "yes,
  decided against booking it" stayed Scheduled, nothing
  stored; clear "yes please" resolved. Negotiation clear
  "today at three please" stored the callback.
- 390 px zero overflow; zero console/page errors.

## Regression (same local build, independently run)

- Builder D-31 probe: **2265/2265**, clear 135/135.
- Independent D-30 probe: **2968/2968**, clear 64/64.
- D-30 **2956/2956**, D-29 **2154/2154**, D-28 **885/885**,
  D-27 **773/773**, D-26 **679/679**, D-25 **570/570**,
  D-24 **595/595** — all green.
- Sample beyond: D-20 probe 1191/1193 (LOW clear "perfect
  for me Thursday afternoon" clarifies; callback "yes, count
  me right out" resolves instead of staying — pre-existing,
  outside the D-25..D-31 window); D-13 probe timed out on
  `networkidle` navigation (harness/infra, no matcher
  verdict); own D-13–D-24-style hedge/farewell sample 22/22.

## Residual risks

- Preview deploy still pending the Vercel upload rate limit;
  no Preview URL this round, production untouched.
- matcher-correction.tsx is 48 B under the per-file cap; the
  D-32 fix round should split it before growing.
- Same-day-different-time is now the obvious attack surface,
  with bare time/doctor complements, earlier/back direction
  words, after-<day>, rather/preference finals at tagged
  beats, and down/game soft heads.
- Independent re-QA required before any production merge, as
  in prior rounds. Parent merges; QA does not hand over.
