# Phase 8 D-18 fix round — independent QA

Date: Dec 11, 2026. Independent QA (did not build the fix; probes
written from the spec/defect description in `docs/PHASE8.md` §19 and
`docs/QA-REPORT-PHASE8-D17-INDEPENDENT.md`, not the builder's probe or
evidence). Builder commits `fbfb0fd`+`3eaba8e` on
`phase8-complete-flow`. Preview only; production untouched. User
approval on record Dec 11 ~1:08 p.m. EST ("Go ahead — fix it, and
all later rounds too"), covering processing PIP checkouts for
fix/test/deploy Preview/push/QA rounds.

## Verdict: CONDITIONAL SHIP

D-18 itself is fixed: every D-18 original from the independent D-17
re-QA clarifies ("yes please book it, are we sure / is that right /
do we want that / shall we", "actually table it / as you were / come
back to it", cancel-confirm "yes, keep things as they are",
"carry on please, take it back", lone "shall we book it", "is
Thursday morning ok", "would carry on Thursday morning"), the
interrogative/tag/elliptical-doubt finals and the keep/stay/as-is
finals are closed in fresh forms (the whole interrogative-final
family in my battery clarified), fresh leaks built from the new
benign vocabulary (spot on / crack on / green light / tee up /
soonest) clarify 82/82, and polite question requests still commit
("could we do Thursday morning" and kin 14/15). But a fresh battery
aimed at the builder's stated residual risk — novel doubt/withdrawal
idioms made of benign words — found a new same-family class,
**D-19**, again **HIGH**: benign-word withdrawal/doubt finals
("count me out", "in or out", "change nothing") commit the rejected
value, voice-confirmed end-to-end. Over-clarification of fresh clear
speech is ~11%. A D-19 fix round + independent re-QA is required
before any production merge, as in prior rounds. Simulated demo, no
real calls.

## Identity / build

- Preview https://pip-ai-reception-desk-89fwdomov-rtumma756.vercel.app
  (dpl_GxJ3RoYzmFoWxrGzcaoJ4EDJqcQj) 200, 22,848 B, title
  "PIP — AI Reception Desk"; served chunks carry D-18 markers
  ("spot on", "crack on", "green light", "soonest", "as you were",
  "come back", "take it back", plus D-17 "by all means" / "diarise"
  / "enrol").
- Production https://pip-ai-reception-desk-rtumma756.vercel.app
  unchanged: 200, 20,645 B, md5 `f08c92a6c5621a08eeb24cdbcd836f8d`.
- Clean build of `3eaba8e` in a fresh worktree (`npm ci` +
  `npm run build`): passes; `npm run lint` 0 errors, 7 pre-existing
  warnings.
- `app/*.tsx` all under the 92,160 B cap (matcher.tsx 90,307;
  matcher-lexicon.tsx 24,593; demo.tsx 83,084).

## Method

Own probes (426 round-1 cases + 59 round-2 characterisation
variants): transpiled `app/matcher.tsx` + `app/matcher-lexicon.tsx`
from the QA worktree and called `matchSpeechToChoice` with choice
sets for every beat (Maya intent/name/case-reference/slot/confirm,
Jordan intent/name/slot, Sam branch/cancel-confirm/move-confirm,
callback negotiation today and tomorrow offers, handoff,
callback-confirm/book scenes). Round 1: fresh
doubt/withdrawal/negation-final battery (novel declarative doubt
idioms from benign words, tag questions, elliptical doubt,
keep/stay/as-is finals, novel withdrawal idioms, all beats), fresh
leaks (hedges built from the new benign vocabulary, would-modal,
third-party, dependency, provisional), fresh clear speech (polite
question requests, new affirmations, slot verbs, sooner forms,
intent/name/ref, clock forms), corrections/alternatives and a
D-9–D-18 regression sample. Round 2 characterised the round-1
failure families. Plus headless Chromium E2E with stubbed
`SpeechRecognition` against the local exact-commit build (Preview
identity verified separately above; no mic/speakers — recognition
stubbed, never claimed heard).

## Results

| Category | Pass |
|---|---|
| A. Doubt/withdrawal/negation-final battery, fresh, all beats (zero rejected commits required) | 151/160 — **9 rejected-value commits** |
| B. Fresh leaks, new-benign-vocab hedge/would-modal/third-party/dependency/provisional (expect clarify) | 82/82 (0 leaks) |
| C. Fresh clear speech, polite requests/novel affirmations/verbs/clock forms (expect commit) | 106/121 strict (108/121 commit to a chip — see below) |
| D. Self-corrections + distinct alternatives + D-9–D-18 regression sample | 43/43 |

Builder's 615/615, 210/210 zero-rejected, 180/180 clear claims are
consistent with the D-18 originals, the leak classes and
corrections; they do not cover the fresh forms below. No wrong-value
commits in B; the C misses clarify (the safe direction) except
"I am new here" / "first timer here", which commit the first-visit
chip rather than the new-patient chip — same next beat, recorded as
acceptable, hence 108/121 committed. Polite question requests commit
14/15 (only "could you cancel it" at the Sam branch clarifies).

## D-19 (new)

1. **HIGH — benign-word withdrawal/doubt finals commit the rejected
   value.** Round 1, 9/160; round 2, 25/59 variants commit:
   - out-family withdrawal: "yes book it, count me out" books;
     "Thursday morning, count me out / I am out" commits the slot;
     cancel-confirm "yes, count me out" cancels; handoff "yes get
     someone, count me out" accepts; "I want out / opt me out /
     sign me out" after an affirmation all book. (Lone "count me
     out" / "I am out" clarify; "leave me out" clarifies.)
   - "in or out" tag: "Thursday morning, in or out", "book it, in
     or out", "yes book it, in or out" and negotiation "today at
     three, in or out" all commit the value being questioned.
   - keep-final variants: cancel-confirm "yes, change nothing"
     cancels, "yes, do not change anything" cancels; Sam branch
     "cancel it, change nothing" cancels; move-confirm "yes move
     it, change nothing" moves. (Lone "change nothing" and "yes,
     nothing changes / keep everything / everything stays"
     clarify.)
   - open/half/off doubt: lone "keep it open" commits the confirm
     chip ("Yes, that's perfect"); "Thursday morning, keep it
     open" commits the slot; "yes book it, I am half in / I am
     only half in / half in half out" book; "yes book it,
     something feels off / it feels off" and "Thursday morning,
     something feels off" commit. ("keep my options open" and
     "leave it open please" clarify.)
   - defer/call-off kin: "yes book it, call the whole thing off"
     books ("call it off" clarifies everywhere); "yes book it,
     push it out" and "Thursday morning, push it out" commit
     ("push it back" clarifies — the D-18 push-back guard does not
     cover push-out).
   Voice-confirmed end-to-end: at Maya's confirm beat, after the
   D-18 original "yes please book it, are we sure" correctly
   clarified and stayed on the confirm beat, "yes book it, count
   me out" advanced to callback negotiation with the Thursday
   10:30 slot stored — the withdrawn booking.
2. **LOW-MEDIUM — over-clarification of clear direct speech**
   (safe direction, UX cost): C clarifies 13/121 (11%).
   Confirm affirmations beyond the builder's list: "I am in",
   "book me in", "get me booked", "make the booking", "finalise
   it", "wrap it up", "seal the deal", "agreed", "I agree",
   "copy that", "perfecto"; Sam branch "could you cancel it";
   Jordan intent "another visit please". ("count me in", "sign me
   up", "put me down for it", "go ahead and book", "done deal",
   "affirmative", "roger that", "grand", "sound" all commit —
   note "count me in" committing while "count me out" also
   commits is the D-19 asymmetry in miniature.)

## E2E (stubbed recognition, headless, local exact-commit build)

- Maya: intent/name/case-reference/slot by voice to the confirm
  beat. D-18 original "yes please book it, are we sure" clarifies
  and stays on the confirm beat (no advance). D-19 voice-confirmed:
  "yes book it, count me out" advances to callback negotiation with
  Thursday 10:30 stored on ticket PIP-1001.
- Clean clear Maya (390 px): missed → name → ref ends in three →
  Thursday afternoon → "spot on, book it" confirms → callback
  declined → thank you → ticket PIP-1001, Thursday 2:00 p.m.,
  Resolved.
- Multi-call one-profile: Maya then Jordan in the same browser
  profile → 2 distinct tickets (PIP-1001 Maya Thursday 2:00 p.m.;
  PIP-1002 Jordan Thursday 10:30 a.m.), no cross-contamination.
- 390 px: zero horizontal overflow at start, after Maya, and after
  Jordan. Zero page errors; zero app console errors (external-image
  `ERR_TUNNEL_CONNECTION_FAILED` resource errors in the local
  headless environment only — proxy-blocked remote images, not app
  JS).

## Residual risks

- The interrogative-final principle holds — every fresh
  auxiliary-inversion, tag-question and elliptical-doubt final in
  the battery clarified, and leaks are at 0/82 — but declarative
  doubt/withdrawal finals whose words are all benign still slip
  past by vocabulary: the out-family (count me out / I am out /
  want out / opt out), "in or out", keep-finals phrased as
  change-nothing, keep-it-open, half-in, feels-off, call-the-whole-
  thing-off, push-it-out. Fix should extend by class (out-family
  withdrawal, in-or-out tag, change-nothing keep, open/half/off
  doubt, push-out defer), not list these phrases, and pair any new
  benign affirmations ("agreed / book me in / seal the deal …")
  with the same guards — each round's benign expansion remains the
  next round's attack surface ("count me in" added as clear makes
  "count me out" the test).
- matcher.tsx has ~1.9 KB of headroom under the 92,160 B cap; a
  further split may be needed next round.
- Real audio / iOS / phone not claimed; headless stubbed
  recognition only. Production merge still gated on D-19 fix +
  independent re-QA.
