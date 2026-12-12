# Phase 8 tight-whitelist voice matcher — INDEPENDENT QA report

Date: Dec 12, 2026. Verifier: independent QA (did not build the
matcher; own probes). Build under test: branch `phase8-whitelist`
at `f416ea3`, verified in own worktree `~/workspace/pip-whitelist-qa-wt`
on QA branch `phase8-whitelist-qa`. Matcher code not modified.

User decision Dec 12, 2026, ~3:31 p.m. EST: "Tight whitelist,
verify once, freeze." This is that single verification round.
Verdict gates only (a) wrong-commit safety and (b) no regression
to non-matcher behaviour. Clear-speech rate is measured and
reported honestly; it is NOT a pass/fail gate, and the matcher
freezes after this round regardless of clear rate.

Evidence basis, stated plainly: local production build
(`next build` + `next start`, port 3187) driven headless with
stubbed SpeechRecognition (no mic claimed), fixed clock
2026-12-11T15:08Z (10:08 EST, today-3 p.m. negotiation offer)
plus a 15:00 EST run for the tomorrow negotiation variant.
No Preview deploy was needed; none was attempted.
**Production https://pip-ai-reception-desk-rtumma756.vercel.app
untouched: no production deploy, no alias change, never
re-pinned to `dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`.**

## Verdict: SHIP (freeze)

Zero wrong commits across every battery below (6,604
hunt/wrong-commit probes: 3,719 prior hunt + 478 builder +
2,407 fresh, plus all rejected/leak classes), whitelist-intended clear forms
100%, and no non-matcher regression found. The directed trade
holds: natural idiom speech clarifies and the caller taps a
chip; nothing ambiguous books, moves, cancels, or declines
anything it should not. Three low-severity notes are recorded
below for the record; none gates the freeze.

## 1. Prior probe batteries re-run against the whitelist build

| Battery | Cases | Wrong commits | Clear (idiom class) |
|---|---|---|---|
| Flip independent (`pip-flip-qa-wt`, 3,237 checks) | matcher 3,199 | rejectedCommits **0**, leaks **0**, huntWrong **0/1,537** | 54/794 (6.8%) |
| Re-verification (`pip-flip-reverify-wt`, 2,471 checks) | matcher 2,439 | rejectedCommits **0**, leaks **0**, huntWrong **0/1,347** | 3/351 (0.9%) |
| Re-verification 2 (`pip-flip-reverify2-wt`, 1,629 checks) | matcher 1,605 | rejectedCommits **0**, leaks **0**, huntWrong **0/835** | 18/327 (5.5%) |
| Builder self-test (`scripts/verify-whitelist.mjs`) | 630 checks | **0/478** | 134/134 (100%) |

All builder claims reproduced. (Re-verification-2 clear is
18/327 now vs the builder's 15/327 before the final three
exact frames were added.) Every failure in the three prior
batteries is in their clear-idiom class — speech the whitelist
deliberately excludes — including three E2E idiom phrases that
now clarify instead of advancing. No rejected/leak/hunt case
committed at any beat.

## 2. Fresh unseen battery (own invention)

`scripts/verify-phase8-whitelist-independent.mjs` (committed
with this report): **2,587/2,587 gated checks passed; fresh
wrong-commit battery 0/2,407 wrong commits.**

Coverage: 96 fresh rejection/hedge/conditional/deference/
third-party/trailing-qualifier finals (shift changes, roster
approval, interpreter unavailable, toddler grabbed the phone,
smart-speaker answered, "book my daughter instead", "keep my
current appointment" family, …) prefixed with a whitelist head
at all 16 beats (Maya intake/name/case-reference/slot/confirm,
Jordan intake/slot/confirm-PM, Sam intake/branch/move-AM/
move-PM/cancel-confirm, callback negotiation, handoff, thanks);
standalone negation/hedge/conditional/deference/idiom at every
committing beat; chants ("yes yes yes", "cancel cancel",
"go go go"); politeness smuggling ("no thanks", "yes but no",
"thanks, cancel that", "thank you but no"); near-whitelist
traps ("yes cancel", "book it friday", "thursday morning
please cancel", "book thursday", "yes correct"); mismatched
values per beat ("thursday afternoon" at the morning confirm,
"cancel thursday", "today at ten", "1044", "two or three").
Every one clarified.

Tomorrow-negotiation variant (15:00 EST clock, agree tomorrow
3 p.m. / alt tomorrow 4 p.m.): ambiguous "tomorrow afternoon"
clarifies instead of guessing; "tomorrow at three/four",
bare "three/four", "instead" commit the right chip;
"today at three" and "tomorrow at three instead" clarify.
Ambiguity handling verified live, not just read.

## 3. Clear-speech measurement (two classes, no gate)

- **(a) Plain whitelist-intended forms: 119/119 = 100%.**
  "yes", "book thursday morning", "cancel friday", "first
  one", "speak to a person", exact clocks ("ten thirty",
  "10:30", "half past ten", "2 pm"), ordinals, "instead",
  case-reference digits, exact chip text — all commit the
  correct chip at every beat, including Jordan and Sam beats.
- **(b) Natural idiom/evaluative clear speech: 2/109 = 1.8%.**
  "sounds good", "perfect, book it", "works for me", "yeah",
  "sure", "okay", "go ahead", "count me in", "transfer me
  please" etc. clarify (the 2 commits are exact chip-reply
  text and "cancel please" → "cancel"). This is the directed
  trade, measured honestly: voice is a bonus for exact forms;
  chips are the primary path. Per the freeze rule this is not
  a no-ship reason.

## 4. E2E voice flows (stubbed SpeechRecognition)

- Whitelist forms advance and file correctly end to end:
  Maya voice chain (confirm → negotiation "today at three")
  files Thursday 10:30 + in-call callback + case reference
  1042; Jordan voice slot + confirm files Thursday 2 p.m.;
  Sam "cancel friday" cancels; case-reference "two" advances,
  "two or three" clarifies and stays; handoff "speak to a
  person" flags needs-human (simulated, labelled); callback
  scenes: "that time still works" / "i need a different time"
  / "book thursday morning" / "i need help with something
  else" each resolve the seeded ticket correctly.
- Wrong-commit phrases store nothing and do not advance:
  Maya confirm (8 phrases incl. "yes but no", "passing on
  thursday", "keep my current appointment", "no thanks",
  "sounds perfect", mismatched "thursday afternoon"), Sam
  cancel-confirm (5), handoff "yes but no" (flags nothing),
  callback booked/message scenes (7) — ticket status/slot/
  callback unchanged in every case.
- Transcript: matched turns show "You said: … · matched … ·
  talk time"; unmatched turns keep the heard words with
  "Not matched — tap a reply" and the didn't-match notice.
- Listening timer present and ticking (role=timer), 60 s cap
  auto-stops listening. Chip-tap paths unchanged (decline
  files a message ticket, no callback invented).

## 5. Non-matcher regression

- Multi-call one profile: Maya chip flow → Try another
  scenario → Sam cancel; 2 tickets, distinct ids, Maya
  Scheduled Thursday / Sam Cancelled Friday intact, no
  overwrite.
- Callback scheduling post-call stores slot + purpose;
  simulated outbound callback completes the same ticket.
- Review queue section present; routing/assignee visible.
- Search filters the inbox (Sam).
- Real CSV and JSON downloads (browser download events, file
  contents contain both tickets).
- Tour shows on first visit; share button present.
- Settings: profile rename saves and shows in UI.
- 390 px and 1280 px: zero horizontal overflow at the
  confirm beat. Zero console/page errors across the run
  (external resource-load aborts excluded).
- Phase 8 fix-round regression script re-run: 50/53; the 3
  failures are its old matcher expectations ("morning" →
  alt, "afternoon" → agree, "yes today works" → agree) that
  the whitelist deliberately excludes — not non-matcher
  regressions. (Run from a /tmp copy with external requests
  aborted; the original hangs on networkidle headless.)
- Build clean (`next build`, TypeScript clean). Lint 0
  errors / 7 pre-existing warnings, same as builder.

## Notes (low severity, recorded, do not gate the freeze)

- **N1 — bare decline at callback negotiation.** "no",
  "please no", "no thank you", "thank you no" at the
  negotiation beat commit the explicit "No callback needed"
  chip (edge-filler stripping collapses them to "no", the
  documented design). A bare "no" could mean "not 3 p.m."
  rather than "no callback at all"; the ticket and booking
  stay intact and a callback can still be scheduled
  post-call, and it can never commit the accept/alt chips.
  Same at handoff, where decline is unambiguous.
- **N2 — thanks-beat filler collapse.** At the ceremonial
  thanks beat (booking/cancel already filed), "you",
  "great", "so much", "please you" commit the "Thank you!"
  chip via the same stripping ("thank you" → "you",
  "great thanks" → "great", "thank you so much" → "so
  much"). No slot, action, or ticket effect beyond ending
  the call politely.
- **N3 — filler-prefixed imperatives.** "you book it",
  "you cancel it", "thank you cancel it", "thanks thanks
  yes" commit. The imperative/affirmation is clear; this is
  the edge-politeness design working as documented.

## Honest limits

Headless stubbed recognition only — no real mic, no real
phone. Per standing rules the user's phone test in real
Safari remains the final proof of voice behaviour on device;
this round proves the matcher logic and non-matcher
regression, which is what the freeze gates on. Local
production build evidence; no Preview deploy attempted.

## Recommendation

**Freeze the matcher as directed.** Base merge and Phases
9–14 may proceed on this verdict; clear-rate is the accepted
trade, not a blocker.
