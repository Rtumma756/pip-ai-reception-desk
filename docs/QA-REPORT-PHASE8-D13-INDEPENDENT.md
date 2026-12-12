# Phase 8 D-13 fix round — independent QA

Date: Dec 11, 2026. Independent QA (did not build the fix; probes
written from the spec/defect description in `docs/PHASE8.md` §14 and
`docs/QA-REPORT-PHASE8-D12-INDEPENDENT.md`, not the builder's probe).
Builder commit `78a9db0` on `phase8-complete-flow`. Preview only;
production untouched. User approval on record Dec 11 ~1:08 p.m. EST
("Go ahead — fix it, and all later rounds too").

## Verdict: CONDITIONAL SHIP

D-13 is fixed, but a fresh unseen-phrasing battery found a new
same-family defect class, **D-14 (MEDIUM)**: provisional/epistemic
frames outside the builder's grammatical classes, possessive
third-party noun mediation, and further trailing rejection predicates
still commit. A D-14 fix round + independent re-QA is required before
any production merge, as in prior rounds. Simulated demo, no real
calls; safe direction (clarify/tap) exists for every failure.

## Identity / build

- Preview https://pip-ai-reception-desk-pq0relfpj-rtumma756.vercel.app
  200, 22,848 B, title "PIP — AI Reception Desk"; served chunks carry
  D-13 markers ("fingers crossed", "permitting", "Would a callback",
  "subject to", "off the table", "chances are", "at a guess").
- Production https://pip-ai-reception-desk-rtumma756.vercel.app
  unchanged: 200, 20,645 B, md5 `f08c92a6c5621a08eeb24cdbcd836f8d`.
- Clean build of `78a9db0` in a fresh worktree: `npm run build`
  passes; `npm run lint` 0 errors, 7 pre-existing warnings.
- `app/*.tsx` all under the 92,160 B cap (largest demo.tsx 83,084;
  voice.tsx 62,781).

## Method

Own probe (242 cases): transpiled `app/voice.tsx` from the QA
worktree and called `matchSpeechToChoice` with choice sets for every
beat (Maya intent/name/case-reference/slot/confirm, Jordan
intent/name/slot, Sam intent/name/branch/cancel-confirm, callback
negotiation both variants, handoff, callback booked/message scenes).
Plus headless Chromium E2E with stubbed `SpeechRecognition` against
the local exact-commit build (Preview identity verified separately
above; no mic/speakers — recognition stubbed, never claimed heard).

## Results

| Category | Pass |
|---|---|
| A. Fresh hedge/conditional/uncertainty (expect clarify) | 65/114 |
| B. Noun mediation / third party | 16/24 |
| C. Trailing predicative negation | 12/19 |
| D. Preserved positives | 57/60 |
| E. D-9–D-13 regression sample | 25/25 |
| **Total** | **175/242** |

D-13 originals all clarify: "at a guess ten", "chances are Thursday
morning", "if I can make it Thursday morning", "subject to my shift
Thursday morning", "don't move the appointment I have to Thursday
afternoon", "don't book my daughter in for Thursday morning", "ten
is out", "Thursday afternoon is out", "Thursday morning move is
impossible" — 9/9 null. Regression sample (D-9 negation, D-10/D-11
maybe/mediation, D-12 -ly/idioms, distinct alternatives, double
negation) 25/25.

Preserved positives 57/60: emphatic -ly (surely/gladly/happily/
positively/naturally/readily), polite-request conditionals ("if
possible", "as soon as possible", "how about", "could we do …
instead"), idioms ("no doubt", "can't wait", "no problem"), distinct
alternatives ("three is out, ten works" → ten; "not ten, three" →
three), clear declines, plain choices at every beat all match. The 3
misses: 2 contained synonym-chip landings ("I'm a new patient" /
"I need to reschedule" land on the first synonym chip, same next
beat — known, not a defect) and 1 over-clarification ("come what
may Thursday morning" clarifies). Over-clarification of clear speech:
1/60.

## D-14 (new, MEDIUM) — 64 committing cases in A+B+C

1. **Provisional / epistemic / dependency frames outside the guard
   classes commit** (49/114 in A), e.g. "for now Thursday morning",
   "Thursday morning for the moment / at this stage / to be
   confirmed", "as things stand …", "for the time being …", "plan A
   is …", "the idea is …", "my gut says …", "something tells me …",
   "off the top of my head …", "don't quote me but …", "off the
   record …", "I figure …", "I want to say …", "let's say …",
   "call it Thursday morning for now", "on paper …", "at first
   glance …", "ten to one …", "nine times out of ten …", "in most
   cases …", "fifty fifty …", "it's a coin toss …", "who knows …",
   "hard to say …", "on the fence …", "all else equal …", "absent
   any hiccups …", "weather holding …", "babysitter willing …",
   "need to run it by my partner …", "run it past my boss …",
   "clear it with work first …", "on the assumption …", "working on
   the basis of …", "shooting for …", "cross my fingers …",
   "Thursday morning ish", "gun to my head …". Same at negotiation
   ("for now three", "my gut says three", "fifty fifty three" commit
   the callback), confirm ("for now yes book it"), case-reference
   ("my gut says 1043"), Jordan and Sam beats.
2. **Possessive / spouse third-party mediation commits** (8/24 in B):
   "move my brother's appointment to Thursday morning" moves it,
   "cancel my mother's appointment" cancels, "my husband needs
   Thursday morning" / "my wife would like Thursday afternoon" book,
   "call my assistant at three" / "ring my partner tomorrow at ten"
   commit the callback, "help my son with something else" takes the
   help chip, "don't move the appointment from Friday to Thursday
   morning" moves it (from-phrase mediation).
3. **Further trailing rejection predicates commit** (7/19 in C):
   "Thursday morning is ruled out" books Thursday morning (also
   "three is ruled out" commits the callback, "Thursday morning
   move is ruled out" moves), "Thursday afternoon is crossed off",
   "Thursday morning is a write-off". With a distinct alternative
   ("Thursday morning is ruled out, Thursday afternoon works") it
   clarifies instead of picking the alternative — safe but
   inconsistent. Other predicates (non-starter, off limits, not on,
   out of the question, a no, dead in the water) correctly clarify.

## E2E (stubbed recognition, headless)

- Maya → negotiation: "at a guess ten" clarifies ("didn't match"),
  stays on the negotiation beat, ticket unchanged (no callback, no
  status change). Then clear speech completes normally.
- "Thursday afternoon is out" clarifies at the slot beat; then
  "Thursday afternoon" advances, confirm + "yes three works" stores
  the in-call callback on the ticket.
- D-14 voice-confirmed end-to-end: "for now Thursday morning"
  advances Maya's slot beat to confirm; "for now three" at
  negotiation stores `callbackSource: "in-call"` with the 3 p.m.
  callback on the ticket.
- Multi-call one-profile spot check: Maya call then Jordan call in
  the same browser profile → 2 distinct tickets (Maya Scheduled with
  callback; Jordan Resolved), no cross-contamination.
- 390 px: zero horizontal overflow before and after the flows.
  Zero page errors; zero app console errors (2 external-image
  `ERR_TUNNEL_CONNECTION_FAILED` resource errors in the local
  headless environment only — proxy-blocked remote GIFs, not app JS).

## Residual risks

- The guard remains class-based; D-14 shows common provisional
  frames ("for now", "as things stand", "my gut says") outside the
  classes. Fix should extend the classes structurally (provisional-
  time frames, epistemic "say/figure/gut" frames, approval-pending
  dependency verbs, possessive third-party objects, ruled-out-class
  predicates), not list these phrases.
- Real audio / iOS / phone not claimed; headless stubbed recognition
  only. Production merge still gated on D-14 fix + re-QA and the
  user's phone test.
