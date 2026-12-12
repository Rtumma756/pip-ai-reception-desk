# Phase 8 D-24 fix round — builder QA

Date: Dec 11, 2026. Builder round for D-24 from the independent
D-23 re-QA (`docs/QA-REPORT-PHASE8-D23-INDEPENDENT.md`, CONDITIONAL
SHIP). User approval on record Dec 11 ~1:08 p.m. EST ("Go ahead —
fix it, and all later rounds too"), covering processing PIP
checkouts for fix/test/deploy Preview/push/QA rounds. Preview
only; production untouched. Simulated demo, no real calls.

## Verdict: FIXED locally; Preview deploy BLOCKED by Vercel rate limit

All D-24 classes are fixed by class and verified on the local
exact-commit build (below). The Preview deploy via
`scripts/deploy-vercel.mjs` failed on a Vercel API 429
(`rate_limited`, code `api-upload-free`, "Too many requests - try
again in 24 hours (more than 5000)") during file upload, after
the script's own retries; no Preview deployment was created for
this round and the deploy was not retried further (429 is a hard
stop). Production is unchanged (evidence below). Independent
re-QA is still required before any production merge, and the
Preview deploy must be re-run once the Vercel upload rate limit
clears.

## Fix by class

1. **HIGH except finals with pronoun/noun values.** An exception
   marker + ANY referent (pronoun/demonstrative/noun phrase — that
   one/slot/option/choice/visit/appointment/booking, the morning
   one, patel), not only a day/part/hour/name value, clarifies
   however postposed or preposed (that one aside/excluded/
   excepted/out-of-it/left-out/ruled-out/is-out, with that one
   excluded, besides/barring/excluding/without/omit/leave-out/
   exclude that one, not that one, verb + referent +
   aside/away/out, verb-away-referent). Excepting a distinct
   stated alternative still resolves ("Thursday morning,
   afternoon aside / exclude afternoon / leave afternoon out");
   leading discourse "besides Thursday afternoon" and
   without-a-doubt/problem idioms stay clear.
2. **HIGH away-verbs outside class.** The away/aside particle
   deletes the affirmed value whatever the verb (move/slide/roll/
   carry/give/turn/take/back/shift/drag it away included; benign
   move-it/give-me/take-that frames do not exempt it), and
   closure-verb + object + up (lock/bag/seal/box/pack/close/shut/
   zip/fold/stash it up) withdraws. Clear reserves preserved:
   put me down for Thursday, lock it in, bag/grab/take Thursday
   morning, set Thursday/it aside for me, book it right away,
   wrap it up, sign me up.
3. **HIGH done finals beyond time/enough.** The done scale is
   completion/farewell generally: wrapping up/things up, away/off
   i go, back to work/it/business, show over, over to you, that
   is the/your/my lot, full stop, period, over and done, done and
   dusted, final answer, closing up, calling it a day, see-you/
   take-care finals clarify after an affirmation/value. Ambiguous
   already-settled (settled already / it is settled / all settled)
   and toss-up clarify. Lone/marker wrap-it-up, done-and-dusted,
   final-answer and thank-you beats stay clear.
4. **MEDIUM leaks.** One/a problem and one/a question (and bare
   problem/question finals, question-for-you, problem-is) clarify
   like one/a concern/catch do; no problem / not a problem stay
   clear.
5. **LOW clear.** "I am new here" picks the new-patient chip
   (first-time forms pick first-visit); "thanks so much" picks the
   great-thanks chip. Also fixed: "the morning one yes" confirms,
   "cancel Friday please" cancels, "speak to a person please"
   accepts the handoff.

A marker + clear final segment supersedes every class above
("that one aside, actually yes book it", "move it away, actually
book it", "one problem, actually yes book it").

## Verification (local exact-commit build, headless, stubbed recognition)

Builder probe `scripts/verify-phase8-d24-fixround.mjs`:
**595/595 passed**, including:

- All D-24 QA examples (120 cases: round-1 + round-2
  characterisation across confirm/slot/negotiation/name/
  move-confirm/cancel-confirm/handoff/thanks beats, MEDIUM leak,
  LOW clear) — all clarify / pick the right chip.
- 163 fresh doubt/withdrawal/keep/done finals across all beats —
  zero rejected-value commits.
- 76 fresh leaks — all clarify.
- 165 fresh clear — 165/165 committed (100%), incl.
  distinct-alternative except forms and reserve idioms.
- 27 corrections/alternatives/superseded-doubt — final segment
  wins.
- E2E with stubbed `SpeechRecognition`: Maya slot/confirm/
  negotiation — "yes book it, that one aside" and "yes book it,
  move it away" stay on the confirm beat with nothing
  stored/advanced (ticket slot/callback/status unchanged), clear
  "book Thursday morning please" advances and stores Thursday
  10:30; negotiation doubt stays, clear affirmation stores the
  today-3 callback. Sam branch/cancel-confirm — "yes, already
  settled" and "yes cancel it, that one aside" stay, not
  cancelled; clear "yes that is right" cancels. Jordan — "I am
  new here" advances via the new-patient chip; slot that-one-aside
  stays, clear advances. Handoff that-one-aside stays. Callback
  scenes (booked + message) — that-one-aside / move-it-away /
  back-it-away / wrapping-up / one-problem stay, clear commits.
- 390 px zero horizontal overflow; zero in-app console/page
  errors.

Regression on the same build: D-23 probe **514/514**, D-22 probe
**1112/1112** (two initial D-22 regressions from this round —
except-distinct stripping and the book-it-away exemption masking
"away with it" — were fixed and re-verified green).
`npm run lint` 0 errors, 7 pre-existing warnings; `npm run build`
clean. `app/*.tsx` all under the 92,160 B cap (matcher.tsx
92,090; demo.tsx 83,084; matcher-lexicon.tsx 63,157;
matcher-negation.tsx 15,295).

## Deploy / production evidence

- Preview deploy attempted via `scripts/deploy-vercel.mjs`
  (Preview only): failed during upload with Vercel API 429
  `rate_limited` (`api-upload-free`, try again in 24 hours). No
  Preview deployment created for this round; not retried (429
  hard stop). The previous Preview
  (dpl_5Ym9fJkhWGCHGLKeE7wsv9K9zXz2) still serves the D-23 build.
- Production https://pip-ai-reception-desk-rtumma756.vercel.app
  unchanged before and after the deploy attempt: 200, 20,645 B,
  md5 `f08c92a6c5621a08eeb24cdbcd836f8d`. Production alias never
  touched or re-pinned.

## Residual risks

- No Preview URL for this round until the Vercel upload rate
  limit clears; independent re-QA should run against the local
  exact-commit build or a re-run Preview deploy.
- Each round's benign expansion remains the next round's attack
  surface: a final whose rejection is carried outside the
  except-referent, away/aside-particle, closure-up and
  done/farewell frames may still slip past by vocabulary.
- matcher.tsx is 70 B under the 92,160 B cap; the next matcher
  round will need a split or comment trim.
- Real audio / iOS / phone not claimed; headless stubbed
  recognition only. Production merge still gated on independent
  re-QA.
