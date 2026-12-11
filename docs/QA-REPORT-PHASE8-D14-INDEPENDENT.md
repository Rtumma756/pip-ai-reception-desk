# Phase 8 D-14 fix round — independent QA

Date: Dec 11, 2026. Independent QA (did not build the fix; probes
written from the spec/defect description in `docs/PHASE8.md` §15 and
`docs/QA-REPORT-PHASE8-D13-INDEPENDENT.md`, not the builder's probe or
evidence). Builder commit `883e640` on `phase8-complete-flow`.
Preview only; production untouched. User approval on record Dec 11
~1:08 p.m. EST ("Go ahead — fix it, and all later rounds too").

## Verdict: CONDITIONAL SHIP

The residue backstop works: fresh-hedge leaks fell from 49/114 (43%,
D-13 round) to 5/187 (2.7%) in this round, and D-14's own examples
all clarify. But a fresh battery found a new same-family class,
**D-15 (MEDIUM)**: a small set of residual leak frames still commit
uncertain speech, one self-correction form commits the *rejected*
value, and the backstop over-clarifies a measurable share of clear
direct speech with novel vocabulary. A D-15 fix round + independent
re-QA is required before any production merge, as in prior rounds.
Simulated demo, no real calls; a safe direction (clarify/tap) exists
for every failure except the wrong-value self-correction commit,
which is why that item is called out separately below.

## Identity / build

- Preview https://pip-ai-reception-desk-co84ap5xp-rtumma756.vercel.app
  200, 22,848 B, title "PIP — AI Reception Desk"; served chunks carry
  D-14 markers ("weather holding", "ruled out", "come what may",
  "lock it in", "for now", "gut", "fingers crossed").
- Production https://pip-ai-reception-desk-rtumma756.vercel.app
  unchanged: 200, 20,645 B, md5 `f08c92a6c5621a08eeb24cdbcd836f8d`.
- Clean build of `883e640` in a fresh worktree: `npm run build`
  passes; `npm run lint` 0 errors, 7 pre-existing warnings.
- `app/*.tsx` all under the 92,160 B cap (largest demo.tsx 83,084;
  voice.tsx 76,746).

## Method

Own probes (487 + 284 cases, two rounds): transpiled `app/voice.tsx`
from the QA worktree and called `matchSpeechToChoice` with choice
sets for every beat (Maya intent/name/case-reference/slot/confirm,
Jordan intent/name/slot, Sam intent/name/branch/cancel-confirm,
callback negotiation both variants, handoff, callback booked/message
scenes). Round 2 characterised the round-1 leak families with
variants, self-corrections, and an everyday clear-speech battery.
Plus headless Chromium E2E with stubbed `SpeechRecognition` against
the local exact-commit build (Preview identity verified separately
above; no mic/speakers — recognition stubbed, never claimed heard).

## Results

| Category | Pass |
|---|---|
| A. Fresh hedge/provisional/conditional/epistemic/dependency (expect clarify) | 182/187 |
| B. Fresh third-party / possessive mediation (expect clarify) | 34/35 |
| C. Fresh trailing rejection predicates (expect clarify) | 36/37 |
| C-alt. Distinct alternative after a rejection predicate (expect pick it) | 2/8 |
| D. Fresh clear speech, novel vocab/politeness/fillers/compound (expect commit) | 148/179 |
| E. D-9–D-14 regression sample | 40/41 |
| L. Leak-family variants + further fresh hedge forms (expect clarify) | 109/130 |
| S. Self-corrections (expect final value or clarify; wrong value = fail) | 15/18 |
| D2. Everyday clear speech (expect commit) | 88/136 |

D-14 originals all clarify: "for now Thursday morning", "as things
stand …", "my gut says …", "don't quote me but …", "fifty fifty …",
"need to run it by my partner …", "move my brother's appointment to
Thursday morning", "cancel my mother's appointment", "my husband
needs Thursday morning", "call my assistant at three", "Thursday
morning is ruled out", "three is ruled out", "Thursday afternoon is
crossed off", "Thursday morning is a write-off", "tentatively /
presumably / maybe / perhaps / probably Thursday morning" — all null.
Regression sample otherwise green (D-9 negation, D-12 -ly, D-13
conditionals, distinct alternatives "three is out, ten works" → ten,
polite conditionals "if possible / how about / could we do … instead"
still commit). The one E miss is safe-direction: "not 1042, 1043"
clarifies instead of picking 1043.

## D-15 (new, MEDIUM)

1. **Residual leak frames commit uncertain speech** (A 5/187, B 1/35,
   C 1/37; families confirmed in L, 21 committing variants):
   - dependency: "let me confirm with work Thursday morning" and
     "confirm with work Thursday morning" book the slot (but "check
     with my boss", "ask my boss", "let me verify/ask", "check my
     diary", "look at my calendar", "see if I am free" all clarify —
     "confirm with <party>" is the hole);
   - qualifier: "Thursday morning so to speak" (also afternoon, and
     "three so to speak" commits the callback);
   - hypothetical: "were it up to me Thursday morning", "up to me
     Thursday morning", "were the choice mine Thursday morning"
     ("if it were up to me …" clarifies);
   - epistemic: "I take it Thursday morning/afternoon", "take it
     Thursday morning";
   - modal suitability: "Thursday morning could suit / could work /
     would suit" commit ("might suit", "should suit/work", "ought to
     work/suit" clarify);
   - "on the whole Thursday morning";
   - trailing predicate: "Thursday morning/afternoon is over",
     "three is over" (commits the callback), "Thursday morning is
     done / is gone";
   - name-beat mediation: "I'm calling for Maya Patel" commits the
     name ("calling on behalf of Sam Rivera" clarifies).
   Severity: MEDIUM (leak — commits uncertain speech; same family as
   D-9–D-14 but an order of magnitude rarer than D-14).
2. **Self-correction commits the rejected value** (S 3/18 wrong):
   "Thursday morning no afternoon (please)" and "Thursday afternoon
   no morning" commit the *first* (rejected) value. Other
   self-corrections are safe but mostly clarify: 12/18 clarify,
   3/18 commit the final value ("not Thursday morning Thursday
   afternoon", "Thursday morning rather than afternoon" family).
   Severity: MEDIUM-HIGH within D-15 — the only wrong-value commit
   found; the caller explicitly rejected what gets booked.
3. **Over-clarification of clear direct speech** (safe direction,
   UX cost): D clarifies 30/179 (17%) and D2 clarifies 48/136 (35%)
   of clear, direct choices whose only fault is vocabulary outside
   the benign frames — e.g. "alright Thursday morning", "cheers
   Thursday morning", "ta Thursday morning", "may I have/book
   Thursday morning", "I choose Thursday morning", "picking/opting
   for Thursday morning", "reserve/save/secure/fix/plan/organize
   Thursday morning please", "grab/claim Thursday morning",
   "Thursday morning cool / amazing / sweet / neat / handy / ideal",
   "marvellous/splendid/smashing Thursday morning", "erm Thursday
   morning", "basically / to be honest / listen Thursday morning",
   "without a doubt / hands down Thursday morning", "half past ten
   Thursday", "put it in the diary Thursday morning". The builder's
   175/175 positives hold only within the known benign vocabulary;
   fresh clear speech commits 236/315 (75%) across D+D2.
   Severity: LOW-MEDIUM (never guesses; caller taps or retries).
4. **Distinct alternative after a novel rejection predicate
   clarifies** (C-alt 6/8): "Thursday morning is toast / won't fly /
   is kaput, Thursday afternoon …" and "scratch Thursday morning,
   Thursday afternoon instead" clarify instead of picking the stated
   alternative (known predicates — "is scrapped / is binned, …" —
   pick correctly). Safe but inconsistent with the ruled-out class.

## E2E (stubbed recognition, headless, local exact-commit build)

- Maya: intent/name/case-reference by voice; hedged "pencil me in
  for Thursday morning" clarifies ("didn't match"), stays on the slot
  beat, ticket unchanged (Open, no slot, no callback). Clear
  "Thursday morning please" advances; "yes please book it" reaches
  negotiation; hedged "pencil in three" stores nothing (callback
  still "—"); clear "three please" stores the in-call callback
  (`callbackSource: "in-call"`, tomorrow 3:00 p.m. Toronto) on
  PIP-1001, Scheduled, slot Thursday 10:30 a.m.
- D-15 voice-confirmed end-to-end: "let me confirm with work
  Thursday morning" advances Maya's slot beat to confirm with the
  slot stored (Scheduled, Thursday 10:30 a.m.); "Thursday morning
  no afternoon please" likewise stores Thursday *morning* — the
  rejected value.
- Multi-call one-profile spot check: Maya call (Resolved) then
  Jordan call in the same browser profile → 2 distinct tickets
  (PIP-1001 Maya Resolved Thursday 10:30; PIP-1002 Jordan Resolved
  Thursday 2:00 p.m.), no cross-contamination.
- 390 px: zero horizontal overflow at start, after Maya, and after
  Jordan. Zero page errors; zero app console errors (2 external-image
  `ERR_TUNNEL_CONNECTION_FAILED` resource errors in the local
  headless environment only — proxy-blocked remote images, not app
  JS).

## Residual risks

- The residue principle is the right structure — leak rate dropped
  ~16× round-over-round — but its benign-frame vocabulary is now
  the binding constraint in both directions: frames it wrongly
  explains ("confirm with", "so to speak", "take it", "could/would
  suit", "is over") leak, and clear words it does not explain
  ("alright", "cheers", "choose", "reserve", "organize", "cool")
  over-clarify. Fix should extend the principle (dependency-verb +
  party frames, qualifier/epistemic frames, modal-suitability,
  self-correction "X no Y" handling, broader benign clear-speech
  vocabulary), not list these phrases.
- Real audio / iOS / phone not claimed; headless stubbed recognition
  only. Production merge still gated on D-15 fix + re-QA and the
  user's phone test.
