# Phase 8 D-27 fix round — builder QA

Date: Dec 11, 2026. Builder round for D-27 from
`docs/QA-REPORT-PHASE8-D26-INDEPENDENT.md` (CONDITIONAL SHIP).
Preview only; production untouched. User approval on record
Dec 11 ~1:08 p.m. EST ("Go ahead — fix it, and all later rounds
too"), covering processing PIP checkouts for fix/test/deploy
Preview/push/QA rounds.

**No Vercel calls this round.** The Vercel upload API is
rate-limited (429 `api-upload-free`, ~24 h from Dec 11 evening
EST), so no D-24/D-25/D-26/D-27 Preview exists yet. Build/test
ran locally; Preview deploy + identity re-check remain pending
the limit, to be re-run by the parent. Production was checked
by plain HTTPS GET only.

## Fix by class

1. **HIGH possessive/intensified removal finals.** Determiner-
   general frames (out-of/off/not-on/not-in/no-longer-on/beyond/
   outside/absent-from/missing-from/gone-from + any possessive/
   article + noun) after any referent and as bare predicate
   finals; intensified gone/done predicates generally (gone for
   good/completely/entirely/totally/forever/altogether, done
   with/for, finished with/for, over and done with, "I am done
   with that one"); bare put/set-aside (reserve "put/set aside
   for me" stays clear); hurry have/need/must/got-to +
   run/go/dash/leave/fly/shoot/head-off; trailing stative
   keep-final ("as before please"). Distinct stated alternative
   still resolves; marker + clear final supersedes.
2. **MEDIUM leaks.** Qualified-certainty class (quite/fairly/
   pretty/rather/reasonably/mostly/almost/nearly/sort-of/kind-of
   + sure/certain/confident/convinced) and open/subject/liable/
   prone-to-change/revision clarify.
3. **LOW over-clarification.** Clear-participle exemptions
   expanded (decided/finalised/organised/planned/handled/
   completed + settled/included/listed/approved), benign lexicon
   completed, referent affirmation generalised to the full
   clear-participle class (+ sorted-out/taken-care-of/that-one-
   works), bare referent+settled exempt from the settled
   done-final, "the morning/afternoon one please" picks that
   part.

## Results (local build, stubbed recognition)

| Probe | Result |
|---|---|
| D-27 builder `scripts/verify-phase8-d27-fixround.mjs` | 773/773 |
| D-26 regression | 679/679 |
| D-25 regression | 570/570 |
| Lint | 0 errors, 7 pre-existing warnings |
| Build | clean |

D-27 battery: all D-27 QA examples at confirm + cancel-confirm
beats; 242 fresh doubt/withdrawal/keep/done finals across all
beats, zero rejected-value commits; 139 fresh leaks, all
clarify; clear speech 259/259 committed (100%), incl. clear
participles after referents at confirm/slot/cancel-confirm/
negotiation/handoff beats and distinct-alternative removal
forms; 27 corrections/alternatives. E2E (headless, stubbed
`SpeechRecognition`, no mic claimed): Maya "yes book it, that
one gone for good" and "that one out of my diary" stay on the
confirm beat, nothing stored/advanced, then clear "that one
settled" advances to callback negotiation and stores Thursday
10:30; Sam "yes cancel it, that one off my calendar" and "that
one done with" stay on cancel-confirm and cancel nothing, clear
"yes that is right" cancels; callback scenes stay on
gone-for-good/quite-sure/open-to-change/have-to-run and
put-aside/out-of-our-diary, clear speech completes. 390 px zero
overflow; zero in-app console/page errors.

## Identity / sizes

- Production https://pip-ai-reception-desk-rtumma756.vercel.app
  unchanged (plain HTTPS GET, no Vercel API): 200, 20,645 B, md5
  `f08c92a6c5621a08eeb24cdbcd836f8d`, title "PIP — AI Reception
  Desk".
- `app/*.tsx` all under the 92,160 B cap (demo.tsx 83,084;
  matcher-lexicon.tsx 67,068; matcher.tsx 56,403;
  matcher-correction.tsx 48,027; matcher-negation.tsx 15,595).
- Preview deploy pending the Vercel upload rate limit.

## Residual risks

- Each round's benign expansion is the next round's attack
  surface: determiner-general frames and intensified predicates
  are class-complete for the frames enumerated, but a rejection
  carried by a novel frame/preposition/participle outside them
  can still slip by vocabulary. Independent re-QA required
  before any production merge.
- Superseded/preposed novel doubt clarifies instead of resolving
  where the correction marker does not recognise the doubt
  (safe direction).
- Preview identity still to verify once the Vercel limit
  clears. Real audio / iOS / phone not claimed; headless
  stubbed recognition only. Simulated demo, no real calls.
