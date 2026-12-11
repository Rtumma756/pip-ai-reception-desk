# Phase 8 D-19 fix round — independent QA

Date: Dec 11, 2026. Independent QA (did not build the fix; probes
written from the spec/defect description in `docs/PHASE8.md` §20 and
`docs/QA-REPORT-PHASE8-D18-INDEPENDENT.md`, not the builder's probe or
evidence). Builder commits `bb217ef`+`3bc9506` on
`phase8-complete-flow`. Preview only; production untouched. User
approval on record Dec 11 ~1:08 p.m. EST ("Go ahead — fix it, and
all later rounds too"), covering processing PIP checkouts for
fix/test/deploy Preview/push/QA rounds; a checkout security notice
appeared during this round and processing proceeded under that
approval.

## Verdict: CONDITIONAL SHIP

D-19 itself is fixed: every D-19 original from the independent D-18
re-QA clarifies ("yes book it, count me out / in or out / call the
whole thing off / push it out / I am half in / something feels off",
cancel-confirm "yes, change nothing", thumbs down / red light /
no deal / disagree / sign me out / opt me out / keep it open, and
kin), the fresh benign-vocabulary leaks clarify 93/94, and clear
speech commits 160/172. But a fresh battery aimed at the builder's
stated principle — every benign affirmation paired with its antonym
— found a new same-family class, **D-20**, again **HIGH**: antonym
forms one step beyond the builder's pairs commit the rejected
value, voice-confirmed end-to-end ("yes book it, count me right
out" booked after "count me out" correctly clarified). A D-20 fix
round + independent re-QA is required before any production merge,
as in prior rounds. Simulated demo, no real calls.

## Identity / build

- Preview https://pip-ai-reception-desk-j3mmq6r3x-rtumma756.vercel.app
  (dpl_8hjyCEvbRTiMkaLShnnGWCKza5RN) 200, 22,848 B, title
  "PIP — AI Reception Desk"; served chunks carry D-19 markers
  ("count me out", "change nothing", "in or out", "perfecto",
  "seal the deal", "copy that", "book me in", "wrap it up").
- Production https://pip-ai-reception-desk-rtumma756.vercel.app
  unchanged: 200, 20,645 B, md5 `f08c92a6c5621a08eeb24cdbcd836f8d`.
- Clean build of `3bc9506` in a fresh worktree (`npm ci` +
  `npm run build`): passes; `npm run lint` 0 errors, 7 pre-existing
  warnings.
- `app/*.tsx` all under the 92,160 B cap (matcher.tsx 92,114;
  matcher-lexicon.tsx 29,592; demo.tsx 83,084). matcher.tsx has
  46 B of headroom — a further split is effectively mandatory next
  round.

## Method

Own probes (551 round-1 cases + 151 round-2 characterisation
variants): transpiled `app/matcher.tsx` + `app/matcher-lexicon.tsx`
from the QA worktree and called `matchSpeechToChoice` with choice
sets for every beat (Maya intent/name/case-reference/slot/confirm,
Jordan intent/name/slot, Sam intent/name/branch/cancel-confirm/
move-confirm, handoff, callback negotiation today and tomorrow
offers, callback-confirm/book scenes). Round 1: fresh
doubt/withdrawal/negation-final battery (antonym forms of the
benign affirmations in §16–20, novel benign-word doubt idioms,
keep/change-nothing variants, in-or-out tag variants,
inserted-intensifier variants of the D-19 guarded phrases, all
beats), fresh leaks (hedges/dependency/provisional built from the
new benign vocabulary), fresh clear speech, corrections/
alternatives/superseded doubt and a D-9–D-19 regression sample.
Round 2 characterised the round-1 failure families across beats.
Plus headless Chromium E2E with stubbed `SpeechRecognition`
against the local exact-commit build (Preview identity verified
separately above; no mic/speakers — recognition stubbed, never
claimed heard).

## Results

| Category | Pass |
|---|---|
| A. Doubt/withdrawal/negation-final battery, fresh, all beats (zero rejected commits required) | 192/235 — **43 rejected-value commits** |
| B. Fresh leaks, new-benign-vocab hedge/dependency/provisional (expect clarify) | 93/94 (1 leak) |
| C. Fresh clear speech (expect commit) | 157/172 strict (160/172 commit to a chip — see below) |
| D. Corrections/alternatives/superseded doubt + D-9–D-19 regression sample | 47/50 |

Builder's 572/572, 175/175 zero-rejected, 124/124 clear claims are
consistent with the D-19 originals, the leak classes and
corrections; they do not cover the fresh forms below. The C misses
clarify (the safe direction) except "I am a new patient" / "new
patient please" / "I am new here", which commit the first-visit
chip rather than the new-patient chip — same next beat, recorded
as acceptable, hence 160/172 committed. The D misses are
safe-direction clarifies of superseded novel doubt ("cold feet,
actually yes book it", "second thoughts, actually Thursday
afternoon", "alter nothing, actually cancel it").

## D-20 (new)

1. **HIGH — antonym/withdrawal finals one step beyond the D-19
   pairs commit the rejected value.** Round 1, 43/235; round 2,
   98/151 characterisation variants commit:
   - intensifier-inserted out-family: "yes book it, count me
     right/completely/totally/fully out", "sign me right out",
     "opt me right out", "I am definitely/really/fully/totally
     out", "we are definitely out" all book; same at slot,
     cancel-confirm, handoff, negotiation, callback-book and
     case-reference beats. (Bare "count me out" / "I am out"
     clarify; "count us both out", "count me out entirely/for
     now" clarify.)
   - slot-verb antonyms: "chalk me out / pop me out / squeeze me
     out / tee me down / slot me out / write me out" after an
     affirmation or slot all commit (the §18–19 slot verbs
     tee/chalk/pop/squeeze me in were paired with nothing).
   - on→off antonyms: "spot off / bang off / right off / bob
     off", "sign me down" commit ("spot/bang/dead/right/bob on"
     are benign affirmations).
   - give/let/free-back withdrawal: "give it back", "give the
     slot back", "give Thursday back", "free the slot up", "let
     the slot go", "let it go", "keep my name off", "nothing
     sorted", "open it back up" commit.
   - keep-final verb variants: cancel-confirm "yes, move/shift
     nothing", "yes, nothing needs changing", "yes, change
     absolutely nothing" cancel; same at move-confirm. ("alter/
     amend/revise/touch nothing", "unchanged please", "status
     quo please", "do not change a thing" clarify.)
   - expanded or-tags: "for or against", "all in or all out",
     "locked in or locked out", "signed up or signed out"
     commit at confirm and slot. ("yea/yay or nay", "go or no
     go", "thumbs up or down", "green or red", "sealed or
     unsealed", "proceed or halt" clarify.)
   - call-off/push-out insertions: "call this whole thing off",
     "call all of it off", "push it right out" commit. ("call
     the entire thing off", "push it further out" clarify.)
   Voice-confirmed end-to-end: at Maya's confirm beat, after the
   D-19 original "yes book it, count me out" correctly clarified
   and stayed on the confirm beat, "yes book it, count me right
   out" advanced to callback negotiation and completed with the
   Thursday 10:30 slot stored — ticket PIP-1001, Resolved — the
   withdrawn booking.
2. **MEDIUM — dependency leak**: "yes after I check / after I
   confirm / after I decide", "Thursday morning after I check",
   "yes after confirming" commit (1/94 in round 1; 5/8 variants
   in round 2). "once/when I decide", "after checking" clarify.
3. **LOW-MEDIUM — over-clarification of clear direct speech**
   (safe direction, UX cost): C clarifies 12/172 (7%).
   "tremendous", "first class", "top notch", "book that please",
   "that works for me", "works for me", "that suits me", "suits
   me fine", "perfect for me", "ideal for me", "I am happy with
   that", "happy with Thursday".

## E2E (stubbed recognition, headless, local exact-commit build)

- Maya: intent/name/case-reference/slot by voice to the confirm
  beat. D-19 original "yes book it, count me out" clarifies and
  stays on the confirm beat (no advance, nothing stored). D-20
  voice-confirmed: "yes book it, count me right out" advances to
  callback negotiation; declining the callback and thanking
  completes ticket PIP-1001, Thursday 10:30 a.m., Resolved.
- Clean clear Maya (390 px): missed → name → ref ends in three →
  Thursday afternoon → "spot on, book it" confirms → callback
  declined → thank you → ticket PIP-1001, Thursday 2:00 p.m.,
  Resolved.
- Multi-call one-profile: Maya then Jordan in the same browser
  profile → 2 distinct tickets (PIP-1001 Maya Thursday 2:00 p.m.;
  PIP-1002 Jordan Thursday 10:30 a.m.), no cross-contamination.
- 390 px: zero horizontal overflow (390/390) at start, after
  Maya, and after Jordan. Zero page errors; zero app console
  errors (one external-image `ERR_TUNNEL_CONNECTION_FAILED`
  resource error in the local headless environment only —
  proxy-blocked remote image, not app JS).

## Residual risks

- The D-19 antonym-pair guards are exact-phrase pairs, so an
  intensifier inserted inside the pair ("count me *right* out",
  "I am *definitely* out", "change *absolutely* nothing",
  "push it *right* out"), a slot-verb antonym (chalk/pop/
  squeeze me out), an on→off flip (spot/bang/right/bob off), a
  give/let-back withdrawal, a move/shift-nothing keep-final, or
  a wider or-tag (for or against, all in or all out) still slips
  past by vocabulary. Fix should extend by class (allow optional
  intensifiers inside withdrawal pairs; pair every slot verb and
  every "X on" affirmation with its antonym; give/let/free-back
  class; change/move/shift/alter + nothing class; antonym-or
  tag generally), not list these phrases. Each round's benign
  expansion remains the next round's attack surface.
- matcher.tsx has 46 B of headroom under the 92,160 B cap; split
  before the D-20 fix.
- Real audio / iOS / phone not claimed; headless stubbed
  recognition only. Production merge still gated on D-20 fix +
  independent re-QA.
