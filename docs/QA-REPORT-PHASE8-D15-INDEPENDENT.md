# Phase 8 D-15 fix round — independent QA

Date: Dec 11, 2026. Independent QA (did not build the fix; probes
written from the spec/defect description in `docs/PHASE8.md` §16 and
`docs/QA-REPORT-PHASE8-D14-INDEPENDENT.md`, not the builder's probe or
evidence). Builder commit `071dd93` on `phase8-complete-flow`.
Preview only; production untouched. User approval on record Dec 11
~1:08 p.m. EST ("Go ahead — fix it, and all later rounds too"),
covering processing PIP checkouts for fix/test/deploy Preview/push/QA
rounds.

## Verdict: CONDITIONAL SHIP

D-15 itself is fixed: every D-15 original from the D-14 re-QA now
clarifies or resolves correctly, "Thursday morning no afternoon"
commits the final (afternoon) value, distinct alternatives after
novel rejection predicates pick correctly (10/10), and fresh clear
speech improved from 236/315 (75%) to ~85%. But a fresh battery
aimed at the builder's stated residual risk — hedges built from
benign vocabulary — found a new same-family class, **D-16**, whose
first item is **HIGH**: a self-correction whose final value is a
negation ("yes, actually do not book it") commits the rejected
value, voice-confirmed end-to-end (the ticket books). Residual
benign-vocab leak frames also remain (~8% of fresh hedges), and
over-clarification persists at ~15% of fresh clear speech. A D-16
fix round + independent re-QA is required before any production
merge, as in prior rounds. Simulated demo, no real calls.

## Identity / build

- Preview https://pip-ai-reception-desk-ofgtvwoav-rtumma756.vercel.app
  (dpl_FryjXF5xRSXt6iyYtXySc5JMg6FL) 200, 22,848 B, title
  "PIP — AI Reception Desk"; served chunks carry D-15 markers
  ("so to speak", "on the whole", "confirm with", "scratch that",
  "half past", "without a doubt", "hands down", "marvellous",
  "weather holding", "lock it in").
- Production https://pip-ai-reception-desk-rtumma756.vercel.app
  unchanged: 200, 20,645 B, md5 `f08c92a6c5621a08eeb24cdbcd836f8d`.
- Clean build of `071dd93` in a fresh worktree (`npm ci` +
  `npm run build`): passes; `npm run lint` 0 errors, 7 pre-existing
  warnings.
- `app/*.tsx` all under the 92,160 B cap (voice.tsx 91,853 —
  307 B headroom; demo.tsx 83,084).

## Method

Own probes (525 cases, three rounds): transpiled `app/voice.tsx`
from the QA worktree and called `matchSpeechToChoice` with choice
sets for every beat (Maya intent/name/case-reference/slot/confirm,
Jordan intent/name/slot, Sam branch/cancel-confirm, callback
negotiation, handoff, callback booked/message scenes). Round 1:
fresh leaks deliberately built from benign vocabulary, fresh clear
speech, self-corrections, D-9–D-15 regression sample, distinct
alternatives. Round 2 characterised the round-1 leak families with
variants. Round 3 targeted negation-final corrections. Plus
headless Chromium E2E with stubbed `SpeechRecognition` against the
local exact-commit build (Preview identity verified separately
above; no mic/speakers — recognition stubbed, never claimed heard).

## Results

| Category | Pass |
|---|---|
| A. Fresh leaks, benign-vocab hedges/conditionals/provisional/epistemic/dependency/modal/third-party/trailing, all beats (expect clarify) | 164/179 |
| A2. Leak-family variants + further benign hedges (expect clarify) | 38/74 raw (see fairness note) |
| B. Fresh clear speech, novel vocab/fillers/verbs/affirmations/time (expect commit) | 101/120 (102/120 counting "reschedule please" → change-appointment as equivalent) |
| B2. Clear-speech variants (expect commit) | 12/22 |
| C. Self-corrections, all beats (final value or clarify; rejected = HIGH fail) | 28 final + 12 clarify + 1 wrong / 41 |
| C2. Correction variants | 8 final + 2 clarify + 3 wrong / 13 |
| C3. Negation-final corrections (targeted) | 4 rejected-value commits / 16 |
| D. D-9–D-15 regression sample | 50/50 |
| E. Distinct alternative after rejection predicate | 10/10 |

D-15 originals all behave: "let me confirm with work Thursday
morning", "Thursday morning so to speak", "were it up to me …",
"I take it …", "Thursday morning could/would suit", "on the whole
…", "Thursday morning is over/done", "I'm calling for Maya Patel"
all clarify; "Thursday morning no afternoon (please)" and
"Thursday afternoon no morning" commit the final value; "not 1042,
1043" commits 1043; "Thursday morning is toast / won't fly / is
kaput, Thursday afternoon …" picks the afternoon. Builder's
404/404, 93/93, 154/154, 43/43 claims are consistent with the
regression sample and D-15 originals; they do not cover the fresh
forms below.

Fairness note (A2): ~11 of the 36 raw A2 "fails" are my
over-strict expectations, not leaks — "I prefer / my preference is
/ first choice Thursday morning", "Thursday morning right now
please", "yes Thursday morning, well", "the name is Maya Patel"
are clear enough to commit, and "works today" is borderline. The
genuine A2 leak variants are ~25, in the families below.

## D-16 (new)

1. **HIGH — negation-final self-correction commits the rejected
   value.** When the correction's final value is a negation with no
   alternative value, the matcher books what the caller just
   rejected: "yes perfect, no, do not book it" → books;
   "yes, actually do not book it" → books; "yes cancel it, no, do
   not cancel it" → cancels; "Thursday morning, actually do not
   book it" → Thursday morning. (Neighbouring forms clarify:
   "yes, no, do not book it", "book it, no, do not book it",
   "yes, actually no", "yes book it, wait, no".) Intent-beat
   corrections also commit the first value: "I need to rebook,
   actually I missed my appointment" → rebook; "I need to change
   my appointment, actually I need to reschedule" → change
   (lower impact — both intents converge — but the same defect).
   Voice-confirmed end-to-end: at Maya's confirm beat, "yes,
   actually do not book it" advanced to callback negotiation with
   the slot stored Scheduled.
2. **MEDIUM — residual leak frames built from benign vocabulary**
   (A 15/179, ~8%; families confirmed in A2):
   - modal suitability with "can": "Thursday morning can work /
     can suit me / can be good", "Thursday afternoon can suit",
     "tomorrow at four can work", "yes it can work" (could/would/
     might/should are closed; "can" is not);
   - bare unavailability commits the unavailable slot: "I am
     unavailable Thursday morning/afternoon", "unavailable
     Thursday morning" (but "not available …", "I can't do …",
     "… is unavailable for me" clarify) — wrong-value flavour;
   - rejection predicate without copula: "off the table Thursday
     morning", "Thursday morning off the table" ("is off the
     table" clarifies);
   - third-party pronoun: "book Thursday morning for her/them",
     "Thursday morning for her please", "reserve Thursday
     afternoon for her" ("for him" clarifies);
   - third-person name mediation: "her/his name is Maya Patel /
     Sam Rivera", "she/he is Maya Patel / Sam Rivera", "this is
     about Maya Patel / Sam Rivera" ("calling for …" is closed);
   - dependency: "check first, Thursday morning", "I need to see,
     Thursday morning", "need to see / see first Thursday
     morning" ("let me check first", "I need to check" clarify);
   - approximators: "Thursday morning, or something (like that)",
     "something like Thursday morning";
   - provisional intent in benign words: "reserve Thursday
     morning, I can change it later", "book Thursday morning, I
     can move it later", "Thursday morning please, I can cancel
     later".
3. **LOW-MEDIUM — over-clarification of clear direct speech**
   (safe direction, UX cost): B clarifies 18/120 (15%), B2 10/22.
   Confirm-beat affirmations without "yes" mostly clarify: "go for
   it", "do it please", "proceed please / please proceed",
   "confirmed, thank you", "that is right, yes", "that is
   correct", "exactly right, yes please", "book away please",
   "brilliant, yes please", "of course, book it". Novel verbs:
   "snag Thursday morning", "register me for Thursday morning",
   "sort Thursday morning please", "shift/push it to Thursday
   morning/afternoon". Clock forms: "Thursday at 2pm / 2 p.m.
   Thursday", "Thursday at 10:30 a.m. / 2:00 p.m. please", "ten
   thirty a.m. Thursday". Fillers/idioms: "of course / by all
   means Thursday morning", "alrighty Thursday morning", "that
   will do nicely, Thursday morning".

## E2E (stubbed recognition, headless, local exact-commit build)

- Maya: intent/name/case-reference by voice; hedged "I think
  Thursday morning" clarifies ("didn't match"), stays on the slot
  beat, ticket Open with no slot/callback stored. Correction
  "Thursday morning no afternoon" stores Thursday 2:00 p.m. only
  (final value). Clear "yes please book it" reaches negotiation;
  hedged "maybe three" stores nothing (callback still "—"); clear
  "tomorrow at three please" stores the in-call callback
  (`callbackSource: "in-call"`, tomorrow 3:00 p.m. Toronto) on
  PIP-1001, Scheduled, slot Thursday 2:00 p.m.
- D-16 voice-confirmed end-to-end (fresh profile): "Thursday
  morning can work" advances Maya's slot beat to confirm; then
  "yes, actually do not book it" advances to negotiation with the
  slot stored (Scheduled, Thursday 10:30 a.m.) — the rejected
  booking.
- Multi-call one-profile spot check: Maya call then Jordan call in
  the same browser profile → 2 distinct tickets (PIP-1001 Maya
  Scheduled Thursday 2:00 p.m. + in-call callback; PIP-1002 Jordan
  Resolved Thursday 2:00 p.m.), no cross-contamination.
- 390 px: zero horizontal overflow at start, after Maya, and after
  Jordan. Zero page errors; zero app console errors (3 external-
  image `ERR_TUNNEL_CONNECTION_FAILED` resource errors in the local
  headless environment only — proxy-blocked remote images, not app
  JS).

## Residual risks

- The residue principle keeps working — D-15's own examples are
  all closed and fresh-leak rate is ~8% against a deliberately
  benign-vocabulary battery — but benign vocabulary is now the
  attack surface in both directions: frames it wrongly explains
  ("can work", "for her", "check first", "or something", "can
  change it later") leak, and clear words it does not explain
  ("snag", "shift", "proceed", "2pm", "of course") over-clarify.
  The negation-final correction hole is the priority: a correction
  ending in "do not …" must clarify, never commit the rejected
  value, at every beat. Fix should extend the principle by class
  (can-modal suitability, bare-unavailable, copula-less rejection
  predicates, pronoun mediation, third-person name frames,
  check/see-first dependency, approximators, provisional-later
  intent, broader confirm affirmations and clock forms), not list
  these phrases.
- voice.tsx has 307 B of headroom under the 92,160 B cap; the
  D-16 fix round will likely need another split first.
- Real audio / iOS / phone not claimed; headless stubbed
  recognition only. Production merge still gated on D-16 fix +
  re-QA and the user's phone test.
