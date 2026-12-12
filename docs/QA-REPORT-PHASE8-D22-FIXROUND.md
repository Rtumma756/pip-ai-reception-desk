# Phase 8 D-22 fix round — builder QA

Date: Dec 11, 2026. Builder round for D-22 from the independent
D-21 re-QA (`docs/QA-REPORT-PHASE8-D21-INDEPENDENT.md`, CONDITIONAL
SHIP). User approval on record Dec 11 ~1:08 p.m. EST ("Go ahead —
fix it, and all later rounds too"), covering processing PIP
checkouts for fix/test/deploy Preview/push/QA rounds. Preview
only; production untouched. Simulated demo, no real calls.

## Verdict (builder): D-22 fixed on Preview; independent re-QA required

Every D-22 QA example now clarifies instead of committing the
rejected value, the fresh doubt/keep battery has zero
rejected-value commits, provisional leaks clarify, and clear
speech commits 208/208 including the previously over-clarified
slot-down / sign-right-off / earlier-if-you-have-it forms. This is
the builder's own probe — independent re-QA is still required
before any production merge, as in prior rounds.

## Identity / build

- Fix commit `238bdc8` on `phase8-d22-fix` (from
  `origin/phase8-complete-flow` tip `b1ddd11`), pushed to
  `origin/phase8-complete-flow`.
- Preview https://pip-ai-reception-desk-oxjmvxrmo-rtumma756.vercel.app
  (dpl_7M8qqXPpGrGCEugicSPMY8bnQQDg, target null / Preview) 200,
  22,848 B, title "PIP — AI Reception Desk"; served chunks carry
  D-22 markers ("as booked", "do away with", "nothing different",
  "so so", "we will see").
- Production https://pip-ai-reception-desk-rtumma756.vercel.app
  unchanged before and after the Preview deploy: 200, 20,645 B,
  md5 `f08c92a6c5621a08eeb24cdbcd836f8d`. Production alias never
  touched or re-pinned.
- `npm run lint` 0 errors, 7 pre-existing warnings;
  `npm run build` clean.
- `app/*.tsx` all under the 92,160 B cap (demo.tsx 83,084;
  matcher.tsx 83,666; matcher-lexicon.tsx 58,550;
  matcher-negation.tsx 15,295).

## Fix by class

1. **As-is keep-final (HIGH)** — stative as-<participle> (as is /
   as booked / as scheduled / as planned / as arranged / as agreed
   / as set / as fixed / as confirmed…), same-as-<participle>, and
   nothing-<comparative> (nothing different/new/changed) reject
   where cancel/move is on offer (Sam branch, cancel-confirm,
   move-confirm), bare, yes-prefixed, and as a trailing final.
   Scoped: at callback-confirm "as is" still confirms the same
   time; a marker + clear final supersedes ("as is, actually
   cancel it").
2. **But-not / exception except class (HIGH)** — but-not is
   value-aware: "yes book it, but not Thursday" clarifies,
   "Thursday morning but not afternoon" (distinct alternative
   negated) stays clear. Exception-of, anything/all/everything-
   but, save/saving-for, aside+value, and other-days forms join
   the except hedge class; "no/without exception" stays
   emphatic-clear.
3. **Away/aside-particle destructive class (HIGH)** —
   throw/toss/chuck/dump/fling/hurl + object + away, do-away-with,
   away-with, set/put/lay/brush/cast + it/that/this/booking +
   aside withdraw anywhere; set/put a stated slot aside for me
   stays a reserve.
4. **Mild-evaluation class (HIGH)** — so-so and just/only +
   okay-class clarify and withdraw (marker + clear final
   supersedes).
5. **Done/farewell-completion finals (ambiguous, decided)** — a
   done segment after an affirmation/value ("I have to go / that
   is all / nothing else / all done / wrap it up / end of story")
   clarifies; lone and marker-final "wrap it up / end of story",
   done prefixes superseded by a final value, and thank-you beats
   stay clear.
6. **Provisional/dependency leaks (MEDIUM)** — we will/shall see,
   lets see, see how it goes, so far, up to now / thus far clarify
   anywhere; final if/when-you-can and if-you-have-it after a bare
   affirmation clarify, value-attached polite forms stay clear
   ("Thursday morning if you can", "earlier if you have it",
   "if you can book Thursday morning").
7. **Over-clarification (LOW)** — pin/tie/lock/nail + slot-object
   + down affirms at confirm (intensifier variants included);
   "sign it right off" approves; "earlier if you have it" picks
   the sooner slot.

## Method / results

Builder probe `scripts/verify-phase8-d22-fixround.mjs` against the
local exact-commit build (Preview identity verified separately
above), headless Chromium, stubbed `SpeechRecognition` (no
mic/speakers — recognition stubbed, never claimed heard), every
beat (Maya intent/name/case-reference/slot/confirm, Jordan
intent/name/slot, Sam intent/branch/cancel-confirm/move-confirm,
handoff, callback negotiation today and tomorrow offers, callback
booked/message scenes):

| Category | Pass |
|---|---|
| All D-22 QA examples (round 1 + characterisation) | 99/99 clarify/commit as expected |
| Fresh doubt/withdrawal/keep finals, all beats (zero rejected commits) | 526/526 |
| Fresh leaks (expect clarify) | 119/119 |
| Fresh clear speech (expect commit) | 208/208 (100%) |
| Corrections/alternatives (incl. superseded D-22 doubt) | all pass |
| **Total** | **1112/1112** |

Regression on the same build: D-21 probe 763/763, D-20 probe
1193/1193 (D-9–D-21 classes covered by those probes' batteries).

E2E (stubbed recognition): Maya confirm "yes book it, but not
Thursday" clarifies, stays on the confirm beat, stores/advances
nothing (Thursday 10:30 slot state unchanged, no callback
negotiation); Sam branch "cancel it, as is please" and
cancel-confirm "yes, as is please" / "yes, nothing different"
stay and do not cancel; move-confirm "yes, as booked" stays;
negotiation doubt finals stay with no callback/status change;
clear speech completes each flow (slot stored, callback stored,
callback scenes resolve). 390 px zero horizontal overflow; zero
in-app console/page errors.

## Residual risks

- The guards are class-based, but each round's benign expansion
  remains the next round's attack surface: as-is forms are scoped
  to cancel/move on offer (a bare "yes, as is" at the book-confirm
  beat still books — deliberate, per the keep-class scope);
  but-not resolves only when the negated segment names a distinct
  stated alternative; done/completion finals clarify only as the
  final segment after a substantive prefix.
- Superseded novel doubt outside the guard vocabulary still
  clarifies instead of resolving (safe direction).
- Real audio / iOS / phone not claimed; headless stubbed
  recognition only. Production merge still gated on independent
  re-QA of this round.
