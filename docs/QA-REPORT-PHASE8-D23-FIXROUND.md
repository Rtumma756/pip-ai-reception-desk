# Phase 8 D-23 fix round — builder QA

Date: Dec 11, 2026. Builder round for D-23 from the independent
D-22 re-QA (`docs/QA-REPORT-PHASE8-D22-INDEPENDENT.md`,
CONDITIONAL SHIP). User approval on record Dec 11 ~1:08 p.m. EST
("Go ahead — fix it, and all later rounds too"), covering
processing PIP checkouts for fix/test/deploy Preview/push/QA
rounds. Preview only; production untouched. Simulated demo, no
real calls.

## Verdict (builder): D-23 fixed on Preview; independent re-QA required

Every D-23 QA example now clarifies instead of committing the
rejected value, the fresh doubt/keep/done battery has zero
rejected-value commits, the give-me-time / there-is-a-but leaks
clarify, and clear speech commits 142/142 including the
distinct-alternative except forms, reserve idioms, and the LOW
chip fixes. This is the builder's own probe — independent re-QA
is still required before any production merge, as in prior
rounds.

## Identity / build

- Fix commit `8601f25` on `phase8-d23-fix` (from
  `origin/phase8-complete-flow` tip `c9fc0b5`), pushed to
  `origin/phase8-complete-flow`.
- Preview https://pip-ai-reception-desk-3zdm2znuq-rtumma756.vercel.app (dpl_5Ym9fJkhWGCHGLKeE7wsv9K9zXz2, target null / Preview) 200,
  22,848 B, title "PIP — AI Reception Desk"; served chunks
  carry D-23 markers ("staying put", "just not", "put it away"
  class, "time is up", "give me time").
- Production https://pip-ai-reception-desk-rtumma756.vercel.app
  unchanged before and after the Preview deploy: 200, 20,645 B,
  md5 `f08c92a6c5621a08eeb24cdbcd836f8d`. Production alias never
  touched or re-pinned.
- `npm run lint` 0 errors, 7 pre-existing warnings;
  `npm run build` clean.
- `app/*.tsx` all under the 92,160 B cap (demo.tsx 83,084;
  matcher.tsx 89,144; matcher-lexicon.tsx 60,077;
  matcher-negation.tsx 15,295).

## Fix by class

1. **Stative keep-final (HIGH)** — where/like/how stative clauses
   (as things are / exactly where it is / like before / how it
   was), staying-put participles, change-free compounds (change
   free / free of change / without any changes / zero changes),
   and untouched/in-place predicates (unmoved / untouched /
   unaltered / in place / in its current form / the way it is)
   reject bare, yes-prefixed, and as trailing finals wherever a
   value is on offer (cancel/move-confirm included).
   Callback-confirm and thank-you beats keep their benign
   same-time/thanks reading; a marker + clear final supersedes
   ("staying put, actually cancel it").
2. **Adverbial/postposed except class (HIGH)** — value-aware:
   bare/adverbial not-<value> (just/simply/only/merely not
   Thursday, not Thursday, no Thursday), besides/barring/
   excepting/excluding/without/omit/leave-out/skip <value>,
   with-<value>-excluded, and postposed <value>
   aside/excluded/excepted/out-of-it/left-out/omitted finals
   clarify; a distinct stated alternative still resolves
   ("Thursday morning, just not afternoon", "Thursday morning,
   afternoon aside", "not Thursday morning, Thursday afternoon
   instead"), and leading discourse "besides Thursday afternoon"
   stays clear.
3. **Put/lock-away destructive class (HIGH)** — put/lock/tuck/
   stow/file/pack/stash/hide/bury/shelve/store/cast/sweep/brush/
   wave/send/shove/push + object + away (and verb-away-object
   order) withdraw anywhere; put-me-down-for-<value>,
   put-<value>-aside-for-me, lock-it-in/down reserves stay clear.
4. **Done-completion scale (HIGH family)** — time-is-up /
   out-of-time, enough (for today/now, already, that is enough,
   plenty, suffices), let-you-go / leave-you-to-it / heading-off
   / signing-off finals clarify after an affirmation/value and
   lone; lone/marker-final wrap-it-up and end-of-story,
   good/fair-enough-<value>, and thank-you beats stay clear.
5. **Dependency/doubt leaks (MEDIUM)** — give-me/us-(some/more)-
   time, give-me-a-while, need-time, take-my-time, and
   there-is-a-but/catch/caveat/snag clarify anywhere.
6. **Over-clarification / wrong chip (LOW)** — "I am a new
   patient" / "new patient please" pick the new-patient chip,
   first-visit forms pick theirs (no outcome difference before,
   reply line now correct); "yes that is right" picks the
   that's-right chip at cancel-confirm (both confirmed the
   cancel before); "book/move Thursday morning please" confirms
   at a confirm beat.

## Method / results

Builder probe `scripts/verify-phase8-d23-fixround.mjs` against
the local exact-commit build (Preview identity verified
separately above), headless Chromium, stubbed
`SpeechRecognition` (no mic/speakers — recognition stubbed,
never claimed heard), every beat (Maya
intent/name/case-reference/slot/confirm, Jordan intent/name/slot,
Sam intent/branch/cancel-confirm/move-confirm, handoff, callback
negotiation today and tomorrow offers, callback booked/message
scenes):

| Category | Pass |
|---|---|
| All D-23 QA examples (round 1 + characterisation + LOW) | 65/65 clarify/commit as expected |
| Fresh doubt/withdrawal/keep/done finals, all beats (zero rejected commits) | 173/173 |
| Fresh leaks (expect clarify) | 65/65 |
| Fresh clear speech (expect commit) | 142/142 (100%) |
| Corrections/alternatives (incl. superseded D-23 doubt) | 25/25 |
| **Total** | **514/514** |

Regression on the same build: D-22 probe 1112/1112, D-21 probe
763/763, D-20 probe 1193/1193 (D-9–D-22 classes covered by those
probes' batteries).

E2E (stubbed recognition): Maya confirm "yes book it, just not
Thursday" clarifies, stays on the confirm beat, stores/advances
nothing (slot/callback state unchanged, no callback negotiation);
"yes book it, put it away" stays; clear "book Thursday morning
please" confirms and stores Thursday 10:30. Sam branch "cancel
it, staying put" and cancel-confirm "yes, staying put" / "yes,
as things are" stay and do not cancel (ticket state unchanged);
clear "yes that is right" cancels. Move-confirm "yes, exactly
where it is" stays. Negotiation doubt finals stay with no
callback/status change; callback booked/message doubt finals
stay Scheduled; clear speech completes each flow. 390 px zero
horizontal overflow; zero in-app console/page errors.

## Residual risks

- The guards are class-based, but each round's benign expansion
  remains the next round's attack surface: stative-keep forms
  outside the where/like/how + staying-put + change-free +
  untouched/in-place frames, except forms naming a value outside
  the day/part/hour/name vocabulary, away-destructive verbs
  outside the listed class, and done-completions outside the
  time/enough/let-you-go scale can still slip past by vocabulary.
  Stative keep now also clarifies at book-confirm/slot beats
  (safe direction; callback-confirm/thanks exempt).
- Superseded novel doubt outside the guard vocabulary still
  clarifies instead of resolving (safe direction).
- Real audio / iOS / phone not claimed; headless stubbed
  recognition only. Production merge still gated on independent
  re-QA of this round.
