# Tight-whitelist voice matcher — builder note

Date: Dec 12, 2026. Branch `phase8-whitelist` (worktree
`~/workspace/pip-whitelist-wt`), branched from `phase8-flip-fix3`
at `3ab0eb7`. User decision Dec 12, ~3:31 p.m. EST: "Tight
whitelist, verify once, freeze." Standing approval Dec 11
("Go ahead — fix it, and all later rounds too") covers checkout
processing. Production
https://pip-ai-reception-desk-rtumma756.vercel.app untouched: no
production deploy, no alias change, never re-pinned to
`dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`. Preview only.

## What changed

Architectural narrowing, not another enumeration round. The old
matcher (token-overlap scoring + ~27 rounds of rejection/hedge
guard enumeration, D-13–D-39, plus the default-clarify flip that
failed verification three times; latest 63 wrong commits on a
fresh probe) is deleted wholesale:

- Deleted: `app/matcher-lexicon.tsx`, `app/matcher-negation.tsx`,
  `app/matcher-correction.tsx`, `app/matcher-tail.tsx`
  (3,644 lines of guard machinery).
- Replaced: `app/matcher.tsx` — one auditable whitelist module,
  16,532 B (was 85,080 B). Largest app file is now
  `app/demo.tsx` at 83,084 B; every file under the 92,160 B
  per-file deploy cap.
- Added: `scripts/verify-whitelist.mjs` (builder self-test).

Non-matcher behaviour unchanged: transcript capture ("You said"
lines), listening/talk timers, 60 s cap, chip behaviour, ticket
filing, exports. `matchSpeechToChoice(spoken, choices)` signature
unchanged; `app/voice.tsx` re-export unchanged.

## How it works

Voice commits ONLY when the whole normalised utterance (case /
apostrophes / punctuation normalised; edge politeness
"please/thanks/hi/hello/hey/thank you" stripped from the very
start/end only) exactly equals a whitelisted form generated for
the choices on offer at that beat. Everything else clarifies
(null): any negation, hedge, conditional, rejection, deference,
idiom, extra clause, mismatched value, unknown frame, or
trailing qualifier. Edge stripping cannot smuggle negation:
"no thanks" strips to "no", which only ever matches an explicit
decline chip. A form mapping to two choices with different
effects clarifies instead of guessing. Tap chips are the primary
path; voice is a bonus.

Whitelist forms per beat (plus, at every beat, the exact chip
label and reply text — saying the words on the button chooses
the button):

- Bare affirmations (confirm / negotiation-agree /
  callback-confirm / handoff-accept): "yes", "yes please",
  "confirm", "confirmed", "that's right", "that's correct",
  "correct". No evaluative/idiom heads ("sounds perfect",
  "sure thing", "great", "okay") commit.
- Exact value statements matching an offered value: day+part
  ("thursday morning/afternoon", "wednesday morning"), day+clock
  ("thursday at ten thirty", "thursday ten thirty"), bare exact
  clock when unique among offered values ("ten thirty", "10:30",
  "2 pm", "half past ten", "nine fifteen"), "see you <day>
  <part>". A stated value that does not match an offered option
  clarifies ("thursday afternoon" at the morning confirm,
  "thursday at ten" vs 10:30).
- Slot beat: value forms above, ordinals ("first one", "the
  second", "third one", "the last one"), unique part forms
  ("the afternoon one"), "something sooner"/"sooner" for the
  Wednesday chip.
- Exact action+value: "book thursday morning", "book me in for
  thursday morning", "yes please book thursday morning",
  "move to / move it to / move me to thursday afternoon",
  "reschedule to …", "cancel friday", "cancel my friday
  appointment", "yes please cancel my friday appointment".
  Bare actions: "book it", "move it", "cancel it", "cancel",
  "could you cancel it", "confirm cancellation".
- Callback negotiation: offered/alternative times read from the
  chip labels so forms track the offered value ("today at
  three", "today at 3pm", "three pm", "tomorrow at ten
  instead", bare "instead" for the alternative), affirmations
  for agree, "no callback needed" / "no callback" / "no thanks"
  for decline.
- Handoff: "speak to a person", "talk to a person", "human
  please", "human", "a person", "get someone (on the line)",
  "yes" accept; "no", "no thanks", "keep going", "no, let's
  keep going" decline.
- Case reference: exact digit/word forms only ("2", "two",
  "1042", "one zero four two", "it ends in two", "the last
  digit is two"). Both candidates or neither clarifies; never
  guesses between 1042/1043.
- Callback scene: affirmations / "that time still works"
  (confirm), "i need a different time" (change), "book it" /
  "book thursday morning" (book), "i need help with something
  else" (help).
- Intake/name/thanks beats: exact chip text plus a few exact
  short forms ("i missed my appointment", "rebook", "new
  patient", "reschedule", "thank you", "thanks").

## Self-test (local production build, headless, stubbed
SpeechRecognition, no mic claimed)

- Builder battery `scripts/verify-whitelist.mjs`: **630/630
  passed**; matcher cases 612, **wrong commits 0/478**, clear
  134/134. Covers whitelist forms per beat, every wrong-commit
  example from the re-verification-2 report (prefixed at every
  beat), negation/hedge/conditional/deference/rejection
  classes, mismatched values, E2E voice (Maya/Sam/callback
  wrong-commit phrases store nothing; whitelist forms advance),
  390 px zero overflow, zero console/page errors (external
  resource-load aborts excluded).
- Prior independent probe (3237 cases, from
  `~/workspace/pip-flip-qa-wt`): **rejectedCommits 0, leaks 0,
  huntWrong 0/1537**; clear 54/794 (6.8%). Its clear class is
  mostly idiom/evaluative heads the whitelist deliberately
  excludes; clear-rate has no gate per the user decision.
- Prior re-verification-2 probe (1629 cases, the battery that
  found 63 wrong commits; run before the final three exact
  frames "see you <day> <part>" / "yes please book/cancel …"
  were added): **rejectedCommits 0, leaks 0, huntWrong 0/835**;
  clear 15/327 (4.6%), same deliberate exclusion.
- Build clean; lint 0 errors / 7 pre-existing warnings.

Honest limit: natural clear speech outside the exact forms
clarifies and the caller taps a chip. That is the directed
trade: a clarifying outcome is always safe; a wrong commit is
the only serious failure.

## Commit / Preview / production

- Commit: see branch `phase8-whitelist` head (this note is in
  it); pushed to origin.
- Preview: one deploy attempt via `scripts/deploy-vercel.mjs`
  (Preview only). First attempt hit the builder's own 280 s
  timeout during the 276-file sequential upload (no 429 seen);
  a second full run was started — result recorded in the
  builder's report to parent. Production alias untouched either
  way.
