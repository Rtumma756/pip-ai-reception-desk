# Phase 8 D-17 fix round — builder QA

Date: Dec 11, 2026. Builder round for D-17 from the independent
D-16 re-QA (`docs/QA-REPORT-PHASE8-D16-INDEPENDENT.md`,
CONDITIONAL SHIP). Preview only; production untouched. User
approval on record Dec 11 ~1:08 p.m. EST ("Go ahead — fix it, and
all later rounds too"), covering processing PIP checkouts for
fix/test/deploy Preview/push/QA rounds. Simulated demo, no real
calls; recognition stubbed in E2E, never claimed heard.

## What changed

- `app/matcher.tsx` (90,667 B): final-segment-wins made
  vocabulary-independent — any substantive prefix + correction
  marker / trailing negated clause / trailing withdrawal clause is
  judged by the final segment alone (negation, withdrawal verbs,
  keep where move/cancel is on offer, cancel where cancel is not
  on offer, question-form), whatever affirmed before it; distinct
  positive alternatives still resolve. Leak guards: possessive +
  any noun, she/he/they mediation, name-on-<noun>,
  check-<noun>-first dependency, could/would/should + direct verb
  tentative (polite requests exempt), question-form uncertainty.
  Clear-speech classes: undoubtedly/indeed, carry on/fire away,
  make it so/happen, seal it, accept, enrol/enroll, earliest,
  o'clock, pencil-firmly, yes+name fallthrough, did-not-show-up
  intent.
- `app/matcher-lexicon.tsx` (7,488 B, new): benign lexicon split
  out of matcher.tsx at the 92,160 B cap, behaviour-neutral.
- `scripts/verify-phase8-d17-fixround.mjs` (new probe),
  `docs/PHASE8.md` §18.

## Verification (local exact build, headless Chromium, stubbed SR)

Builder probe `scripts/verify-phase8-d17-fixround.mjs`:
**528/528 passed**, clear speech committed **132/132 (100%)** in
the clear-flagged matrix. Coverage: every D-17 example from the
independent D-16 re-QA (negation-final families, third-party
possessive + benign noun, check-<noun>-first, could-modal + novel
verb, name mediation, over-clarification list); 144 fresh
negation-final/withdrawal/question forms matrix-run across all beats
(confirm, slot, Sam branch, cancel-confirm, move-confirm,
negotiation, handoff, intent, name, case-reference, callback
scenes) with **zero rejected-value commits**; 112 fresh leak forms
all clarify; 143 fresh clear forms in the harness battery
(132 matrix-run in the browser probe, the rest callback-scene
voice checks); self-corrections/distinct alternatives 38/38
("actually Thursday afternoon", "book Thursday afternoon, do not
book Thursday morning", "rebook, I did not miss it", "ends in two,
do not put 1043" → 1042, …).

Regression on the same build: D-16 probe **372/372** (clear
143/143), D-15 probe **404/404** (clear 154/154). One regression
found and fixed during the round ("Thursday morning actually do
not move it" at the Sam branch — distinct-action exception
narrowed to cancel/change/reschedule).

E2E (stubbed recognition): at Maya's confirm beat, "by all means,
wait, do not book it" clarifies, stays on the confirm beat, and
stores/advances nothing (ticket state byte-identical before/after);
"yes, actually scrap that booking" likewise stays; clear "carry on
please" confirms to negotiation with Thursday 10:30 stored.
Hedged slot speech ("Thursday morning for his course", "could
register Thursday morning", "check my course first Thursday
morning") stays + clarifies, nothing stored; "enrol me Thursday
morning" advances. Negotiation hedges store no callback; "today
three o clock please" and (tomorrow-offer clock) "tomorrow three
o clock please" store the in-call callback. Sam: "cancel it,
actually keep my appointment" and cancel-confirm "yes, actually
keep the appointment" stay, never cancelled. Handoff: "yes please,
wait, do not put me through" stays + clarifies. Callback scenes:
negation-final/withdrawal/possessive/could-modal forms stay
Scheduled with no completion; clear "carry on please" / "enrol me
Thursday" commit. 390 px zero horizontal overflow; zero in-app
console/page errors (external-image resource errors in the local
headless environment only, filtered as in prior rounds).

Lint: 0 errors, 7 pre-existing warnings. Build: clean
(`npm run build`). `app/*.tsx` all under the 92,160 B cap
(matcher.tsx 90,667; matcher-lexicon.tsx 7,488; demo.tsx 83,084).

## Preview / production

Preview: https://pip-ai-reception-desk-41nxxbf89-rtumma756.vercel.app
(dpl_C3X8pb1BTRodcfrSfyHpgSnyEGpw) 200, 22,848 B, title
"PIP — AI Reception Desk"; served chunks carry D-17 markers
("enrol", "earliest", "carry on", "fire away", "undoubtedly",
"o clock", "hold off").
Production https://pip-ai-reception-desk-rtumma756.vercel.app
unchanged: 200, 20,645 B, md5 `f08c92a6c5621a08eeb24cdbcd836f8d`
(verified before and after the Preview deploy; production alias
never touched, dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN never re-pinned).

## Residual risks

- The final-segment principle no longer depends on affirmation
  vocabulary, but withdrawal/question vocabulary itself can still
  be out-invented (a novel withdrawal idiom whose words are all
  benign and which carries no negation/marker could commit; the
  residue backstop clarifies only unexplained words). Independent
  re-QA should attack novel withdrawal idioms, keep/stay/later
  variants at every beat, and clear speech built from the new
  benign words (carry on/fire away/accept/enrol/earliest/o'clock)
  in hedge frames.
- matcher.tsx has ~1.5 KB of headroom under the cap; a further
  split (hedge/third-party guards) may be needed next round.
- Real audio / iOS / phone not claimed; headless stubbed
  recognition only. Production merge still gated on independent
  re-QA.
