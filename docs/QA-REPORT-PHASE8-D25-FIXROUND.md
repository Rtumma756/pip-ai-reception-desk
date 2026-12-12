# Phase 8 D-25 fix round — builder QA

Date: Dec 11, 2026. Builder round for D-25 from the independent
D-24 re-QA (`docs/QA-REPORT-PHASE8-D24-INDEPENDENT.md`,
CONDITIONAL SHIP). User approval on record Dec 11 ~1:08 p.m. EST
("Go ahead — fix it, and all later rounds too"), covering
processing PIP checkouts for fix/test/deploy Preview/push/QA
rounds. Preview only; production untouched. Simulated demo, no
real calls.

## Verdict: FIXED locally; Preview deploy PENDING Vercel rate limit

All D-25 classes are fixed by class and verified on the local
build (below). **No Vercel calls were made this round**: the
Vercel upload API is rate-limited (429 `api-upload-free`, ~24 h
from Dec 11 evening EST, hit by the D-24 builder), so no Preview
deploy was attempted; it must be re-run by the parent once the
limit clears, then identity-checked. Production is unchanged
(evidence below, plain HTTPS GET only). Independent re-QA is
still required before any production merge.

## Split first

matcher.tsx was 92,090 B against the 92,160 B per-file cap (70 B
headroom). `applySelfCorrection` (the final-segment guard) moved
verbatim to the new `app/matcher-correction.tsx`;
`app/matcher.tsx` imports it. Behaviour-neutral move — the
D-24/D-23/D-22 probes are green on the split+fix build (below).
Sizes now: matcher.tsx 54,032 B, matcher-correction.tsx 42,308 B,
matcher-lexicon.tsx 64,533 B, demo.tsx 83,084 B — all
`app/*.tsx` under the 92,160 B cap.

## Fix by class

1. **HIGH postposed except qualifiers outside the D-24 set.** A
   postposed exception/rejection qualifier after ANY referent —
   apart / scratched / gone / off-the-list / off-the-table /
   aside / excluded / crossed-off / struck-off / deleted / void /
   dead / finished / shut / closed / off … — clarifies, whatever
   the referent (that one/slot, thursday/friday, the morning one,
   my appointment, the booking itself, patel, and clock-time
   referents: ten thirty, the ten thirty, Thursday at ten thirty,
   nine fifteen). Forms covered by class: referent + (is/got) +
   qualifier (that one apart, that one scratched, that one gone,
   thursday/friday off the table, the ten thirty aside), verb +
   referent + apart/off/off-the-list (take that one/thursday off
   the list, cross/knock/put … off the list/table), apart/aside +
   referent, with-referent-qualifier, and the bare
   rejection-predicate final ("yes book it, off the table /
   apart / scratched / gone") — off-the-table/list/cards as a
   value predicate generally. The guard runs in
   `applySelfCorrection` before the tagged rules, so it holds at
   callback-book, callback-confirm and handoff beats too (the
   D-25 3/9 tagged-beat commits). Excepting a distinct stated
   alternative still resolves ("Thursday morning, afternoon
   apart / afternoon off the table / take afternoon off the
   list"); reserve/clear idioms preserved (set Thursday/it aside
   or apart for me, sign it off, put me down for Thursday, book
   it right away, besides Thursday afternoon).
2. **HIGH closure/done residuals.** Closure-up verbs generally
   withdraw: tie/board/nail/screw/stitch/bundle/tape it (all) up,
   tie up that one, nail/seal/tie it shut — like lock/bag/seal it
   up; tie/pin/lock/nail it DOWN stays the clear fix-the-value
   idiom. The done scale is closure/farewell/hurry generally:
   talk/speak/chat soon/later, talk to you soon, catch you soon,
   see you around, bye for now, got to run/dash, have got to run,
   need to run, running late/behind, in a rush/hurry, must be
   off, better be going, that is a wrap / a wrap / bare wrap,
   wrap it all up, that is it, done for today, all over clarify
   after an affirmation/value; lone/marker wrap-it-up and
   thank-you beats stay clear. A trailing hesitation filler
   (hmm/um/er/erm/uh, repeated included) after an
   affirmation/value clarifies; a leading filler before a clear
   final value ("um, Thursday morning") stays clear.
3. **MEDIUM leaks.** One/a/another/one-last/just-one/one-more
   thing and one/a note (quick/small/last thing/note and bare
   thing/note finals included) clarify like one/a
   problem/question do; sure thing and first thing stay clear.
   Bare problem/question finals fixed on the same mechanism
   (they previously committed).
4. **LOW clear.** "Confirm Thursday please" (and confirm
   Thursday morning / confirm it) confirms at a confirm beat, as
   "book Thursday morning please" does.

A marker + clear final segment supersedes every class above
("that one apart, actually yes book it", "one thing, actually
yes book it", "talk soon, actually yes book it", "hmm, actually
yes book it").

## Verification (local build, headless, stubbed recognition)

Builder probe `scripts/verify-phase8-d25-fixround.mjs`:
**570/570 passed**, including:

- All D-25 QA examples (51 cases: apart/scratched/gone/
  off-the-list/clock-referent/off-the-table at confirm, slot,
  negotiation, cancel-confirm, move-confirm, handoff; tie-it-up
  family; talk-soon/got-to-run/running-late/that-is-a-wrap
  family; hmm/um/er; one/a thing and one/a note family; LOW
  "confirm thursday please") — all clarify / pick the right chip.
  Tagged callback-book/callback-confirm forms are covered by the
  E2E voice phrases below (the `__pipMatchSpeech` hook exposes
  scenario-beat choices, not callback-scene choices).
- 170 fresh doubt/withdrawal/keep/done finals across all beats —
  zero rejected-value commits.
- 96 fresh leaks — all clarify.
- 180 fresh clear — 180/180 committed (100%), incl.
  distinct-alternative except forms, reserve idioms, sure-thing/
  first-thing, leading-filler and sign-it-off forms.
- 29 corrections/alternatives/superseded-doubt — final segment
  wins.
- E2E with stubbed `SpeechRecognition`: Maya slot/confirm/
  negotiation — "Thursday morning, that one apart / tie it up /
  one thing" stay on the slot beat, distinct-alternative
  "Thursday morning, afternoon apart" advances; "yes book it,
  that one apart" and "yes book it, tie it up" stay on the
  confirm beat with nothing stored/advanced (ticket
  slot/callback/status unchanged), clear "confirm Thursday
  please" advances to negotiation and stores Thursday 10:30;
  negotiation apart/talk-soon/one-thing stay, clear affirmation
  stores the today-3 callback; tomorrow-offer apart stays.
  Sam branch/cancel-confirm — "cancel it, that one apart" stays;
  **"yes cancel it, that one apart" stays on cancel-confirm,
  nothing cancelled** (the D-25 voice-confirmed case), one-thing
  stays, clear "yes that is right" cancels. Move-confirm
  tie-it-up stays. Jordan new-here advances via the new-patient
  chip; slot apart stays, clear advances. Handoff off-the-table
  stays. Callback scenes (booked + message) — off-the-table /
  talk-soon / one-thing / hmm and book-Thursday off-the-table /
  tie-it-up / one-thing stay, clear commits.
- 390 px zero horizontal overflow; zero in-app console/page
  errors.

Regression on the same build: D-24 probe **595/595**, D-23 probe
**514/514**, D-22 probe **1112/1112**.
`npm run lint` 0 errors, 7 pre-existing warnings; `npm run build`
clean. (Local `npm ci` hung on the egress proxy this round, so
the build used a copied `node_modules` from the main tree —
identical `package.json`/`package-lock.json`; no dependency
change. `node_modules` is not committed.)

## Deploy / production evidence

- **No Vercel deploy/upload/API calls this round** (429
  `api-upload-free` hard stop). Preview deploy pending the rate
  limit (~24 h from Dec 11 evening EST); the parent re-runs it
  and identity-checks the Preview build. The previous Preview
  still serves the D-23 build; no D-24/D-25 Preview exists yet.
- Production https://pip-ai-reception-desk-rtumma756.vercel.app
  unchanged: plain HTTPS GET 200, 20,645 B, md5
  `f08c92a6c5621a08eeb24cdbcd836f8d`, title "PIP — AI Reception
  Desk". Production alias never touched or re-pinned.

## Residual risks

- No Preview URL for D-24/D-25 until the Vercel upload rate limit
  clears; independent re-QA should run against the local
  exact-commit build or a re-run Preview deploy.
- Each round's benign expansion remains the next round's attack
  surface: a final whose rejection is carried outside the
  postposed-qualifier, closure-up, farewell/hurry and
  thing/note frames may still slip past by vocabulary. Excepting
  a distinct stated value at an unrelated beat (e.g. a clock time
  at the name beat) resolves by the established
  distinct-alternative principle.
- Real audio / iOS / phone not claimed; headless stubbed
  recognition only. Production merge still gated on independent
  re-QA.
