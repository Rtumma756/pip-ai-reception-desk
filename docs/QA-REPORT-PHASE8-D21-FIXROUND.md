# Phase 8 D-21 fix round — builder QA

Date: Dec 11, 2026. Builder round for D-21 from the independent
D-20 re-QA (`docs/QA-REPORT-PHASE8-D20-INDEPENDENT.md`,
CONDITIONAL SHIP). Preview only; production untouched. User
approval on record Dec 11 ~1:08 p.m. EST ("Go ahead — fix it, and
all later rounds too"), covering processing PIP checkouts for
fix/test/deploy Preview/push/QA rounds. Simulated demo, no real
calls; headless stubbed `SpeechRecognition` only — no mic, real
audio never claimed.

## What was fixed (by class)

1. **HIGH irregular-antonym finals** — every benign affirmation
   paired with its irregular antonym forms: evaluation scale
   step-down (second/third/fourth class/rate, bottom drawer,
   low/poor class/rate), distance forms (far from / nothing like
   / nowhere near / anything but / not remotely / not exactly /
   less than + any evaluation affirmation), game over, down-on,
   not up/down for, opposed to. Wider antonym-or tag: an antonym
   pair anywhere in the phrases either side of "or" ("first
   class or second class", "up for it or down on it").
2. **HIGH destructive-verb finals** — remove/delete/erase/wipe/
   clear/destroy/purge/expunge/scrub + object (it/that/this/day/
   daypart, the/my/your booking/appointment/slot/visit/name/
   callback), release/free me/us, let me go.
3. **HIGH farewell finals** — goodbye/bye/end|finish|stop
   the|this|my call; deferral idioms (put a pin in it, sleep on
   it, rain check, run away) in the same guard.
4. **HIGH same-appointment keep-finals** — same/existing/current/
   original + appointment/slot/time/day/booking/visit rejects
   where cancel/move is on offer (bare same-X, lone and trailing);
   still confirms at callback-confirm.
5. **MEDIUM leaks** — except-qualifier hedge (except / apart
   from / aside from / other than), after-event dependency
   (after work/school/class/lunch, after my/the meeting/
   appointment/shift/class/course, when/once work ends), and
   final-position if-possible/available after a bare affirmation
   clarifies while the D-13 polite value-attached form stays
   clear ("Thursday morning if possible", "if possible Thursday
   morning", "something sooner if possible").
6. **LOW-MEDIUM over-clarification** — clear-idiom exemptions
   before the generated-antonym guard (raw + intensifier-
   stripped): VERB me/us down for <slot> (bare "book me down"
   still withdraws), sign it/that off, sign off on it/<slot>
   (needing/waiting for sign-off still pends), free up
   <day/daypart> (free up the slot still withdraws),
   pin/tie/lock/nail (it) down / down <slot> (lock me down still
   withdraws), run with it/<slot>. Affirmation matching is
   intensifier-stripped symmetric with withdrawal guards at
   every beat (count me right in, sign me totally up, I am
   definitely in, thumbs really up, game/spot really on,
   locked/all really in, book me right in). Slot picks only
   return when that slot chip is on offer, so "free up Thursday
   morning" at confirm reaches the affirmation rules.
   Marker + clear final still supersedes doubt ("second class,
   actually tremendous", "goodbye, actually yes book it",
   "same appointment, actually cancel it").

## Results

Builder probe `scripts/verify-phase8-d21-fixround.mjs` (own
battery, all beats — Maya intent/name/ref/slot/confirm/
negotiation today+tomorrow, Jordan intent/name/slot, Sam
intent/branch/cancel-confirm/move-confirm, handoff, callback
booked/message scenes):

| Category | Pass |
|---|---|
| All D-21 QA examples (round 1 + characterisation) | 99/99 |
| Fresh doubt/withdrawal finals, all beats (zero rejected commits) | 312/312 |
| Fresh leaks (except/after-event/final if-possible/hedge) | 67/67 clarify |
| Fresh clear speech (intensifier affirmations, down-idioms, sign-off, free-up, pin/tie/lock/nail, run-with, polite if-possible) | 152/152 committed (100%) |
| Corrections/alternatives/superseded doubt | 25/25 |
| **Total** | **763/763** |

Regression on the same build: D-20 probe 1193/1193, D-19 probe
572/572, D-18 probe 615/615 (the D-18 round caught "put a pin in
it" committing once pin became benign for pin-down; deferral
idioms added to the guard and D-18 re-ran green).

E2E (stubbed recognition, headless, local exact-commit build):
Maya slot "Thursday morning, second class/goodbye/delete
Thursday" clarifies and stays; "book me down for Thursday
morning" advances. Confirm "yes book it, second class" stays on
the confirm beat, stores/advances nothing (ticket state
byte-identical), "yes book it, goodbye" stays, "count me right
in" confirms to negotiation with Thursday 10:30 stored.
Negotiation doubt finals stay with no callback/status change;
"thumbs really up" stores the today-3 callback; tomorrow offer
"sign me right up" stores. Sam "cancel it, same appointment
please" and cancel-confirm "yes, same appointment please" /
"yes, second class" stay, not cancelled; move-confirm "yes,
same slot please" stays. Jordan "free up Thursday morning"
advances. Handoff goodbye stays. Callback booked/message doubt
finals stay Scheduled; clear intensifier affirmations commit.
390 px zero horizontal overflow; zero in-app console/page
errors (external images route-aborted in the harness).

## Build / identity

- `npm run build` clean; `npm run lint` 0 errors, 7 pre-existing
  warnings.
- `app/*.tsx` all under the 92,160 B cap: demo.tsx 83,084;
  matcher.tsx 79,744; matcher-lexicon.tsx 52,774;
  matcher-negation.tsx 15,295.
- Preview: https://pip-ai-reception-desk-pj4fgrf5m-rtumma756.vercel.app
  (dpl_87f9Wyz4mXDa9nJtpHZ8tD6mTgna, 200, 22,848 B, title
  "PIP — AI Reception Desk"; served chunks carry D-21 markers
  "far from", "bottom drawer", "goodbye", "put a pin in it") — deployed via
  `scripts/deploy-vercel.mjs`, Preview only; production alias
  never touched, never re-pinned.
- Production https://pip-ai-reception-desk-rtumma756.vercel.app
  unchanged: 200, 20,645 B, md5
  `f08c92a6c5621a08eeb24cdbcd836f8d` (verified before and after
  the Preview deploy).

## Residual risks

- Each round's benign expansion remains the next round's attack
  surface: a rejection carried by vocabulary outside the guard
  classes (a novel irregular antonym, destructive verb, farewell
  form, or keep-final) can still slip past until paired. The
  classes now cover scale/distance antonyms, destructive verbs,
  farewells, and same-X keeps; independent re-QA should aim one
  step beyond each.
- Farewell guard clarifies at every beat, including a closing
  "thank you, goodbye" at the thank-you beat (safe direction).
- "Thursday morning if possible" / "today at three if possible"
  commit as polite value-attached requests (D-13 form, prior
  probes require it); bare-affirmation final if-possible
  clarifies. If independent QA reads the value-attached form as
  dependency, that is a spec call against the D-13 regression.
- Real audio / iOS / phone not claimed. Production merge still
  gated on independent D-21 re-QA.
