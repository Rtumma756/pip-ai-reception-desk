# Phase 8 D-39 fix round (builder)

Date: Dec 12, 2026. Builder worktree `~/workspace/pip-d39-wt`
(fresh, branch `phase8-d39-fix` from
origin/phase8-complete-flow tip `18bae6a`; builder/QA
worktrees not reused). Local production build on port 3163.
No Vercel calls at all (upload API rate-limited, 429
`api-upload-free`); Preview deploy pending the limit, parent
re-runs. Production checked by plain HTTPS GET only, alias
untouched, never re-pinned to
`dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`. User approval on record
Dec 11, 2026 ~1:08 p.m. EST ("Go ahead — fix it, and all
later rounds too") covers processing this checkout for
install/build/test/push/QA. Simulated demo;
SpeechRecognition stubbed headless, no mic claimed.

## Verdict: D-39 fixed locally — independent re-QA required

Both D-39 HIGH classes and both MEDIUM classes from
independent D-38 re-QA
(`docs/QA-REPORT-PHASE8-D38-INDEPENDENT.md`) are closed by
structural class, with the LOW clear rate on that probe
widened from 84/95 to 95/95. Not a ship claim: independent
re-QA and the parent's merge/Preview still gate production.

## Fix by class

1. **Sam evaluative/chant Friday (HIGH).** Root cause: the
   plain-object test checked only what preceded Friday;
   evaluative/vocative tokens and day repetition are benign
   residue. Fix: evaluative/vocative tails (the whole
   evaluative adjective class, stacked/intensified, "friday
   is great") join the ONE preference-frame source,
   value-aware at every beat (matching Thursday evaluative
   affirms/resolves, standalone too; non-offered clarifies;
   cancel-confirm never affirms). Repeated-day chant is the
   same frame, exact repeat only, run before date
   canonicalisation so "cancel friday december eleventh"
   is not a spoken chant. The plain-object test is exact on
   both sides: after Friday only an object complement
   (morning / at eleven / appointment / one / polite);
   "yes cancel it, this/that friday" clarifies, "cancel
   this/that friday" commits.
2. **Stated relative-time finals (HIGH).** Root cause:
   benign-token time phrases parsed as no stated time.
   Fix: relative-time phrases are stated value components
   in statedCombo at every beat, final segment wins —
   this-morning/afternoon/evening and tonight = today at
   that part, yesterday/weekend = non-offered day,
   end/close-of-day = today evening, this-week = week
   offset (today/tomorrow/Friday this week, Wednesday/
   Thursday next), first-thing = early sub-part no chip
   offers at any beat, in/within-N-minutes/hours and
   N-from-now = offset from now, early/late/mid sub-part
   modifiers likewise outside slot. Matching relative
   values affirm (neg this-afternoon/this-week, Sam
   this-week); negated relative + clear final resolves.
   First-thing at slot supersedes the older D-27/D-26/D-25
   slot clear (the D-38 independent probe expects clarify
   there) — documented superseded, safe direction.
3. **Authority-noun deference (MEDIUM).** The whole
   authority family (boss/chief/captain/manager/king/queen/
   leader/director/supervisor/governor/president/principal/
   commander/general/colonel/sergeant/officer/master/lord/
   lady/dealer/judge/head honcho/big cheese) joins the leak
   guard: authority + decide/choose verb family,
   let-<authority>-decide, you-are-the-<authority>,
   authority's call, as-the-<authority> wishes,
   over/back-to-the-<authority>, bare authority final —
   clarify at every beat; address inside clear speech
   ("yes chief/captain/manager book it") commits.
4. **Handoff stated-time leak (MEDIUM).** Same stated-
   component fix: tonight/yesterday/end-of-day/in-N-
   minutes/first-thing/this-week/weekend/this-morning/
   afternoon/evening/early-morning at handoff clarify;
   bare/now/asap/right-now/immediately/today/soon commit.
5. **LOW widening.** Chief/manager/king address, bare
   matching stated value at a yes beat ("thursday at ten
   thirty please", "ten thirty thursday please", "thursday
   morning please"), standalone matching evaluative finals,
   slot sub-part preference, negated-relative distinct
   alternative, marker supersede after evaluative/chant/
   relative/authority/twelve-thirty prefixes.

## Verification

Builder probe `scripts/verify-phase8-d39-fixround.mjs`:
**1468/1468 passed, matcher 1434, rejected commits 0,
leaks 0, clear 219/219** — every D-39 QA example at
confirmAM/PM, cancel, move, neg, slot, handoff plus fresh
unseen rotations (39 evaluative tails × Sam/confirm, 22
authority nouns deciding at every beat, 8 authority nouns
× 10 deference patterns at every beat, relative-time
finals at every beat, chant forms, address/supersede
clears). E2E stubbed SpeechRecognition (headless, no mic):
Maya captain-decides/manager-chose/you-are-the-queen/
end-of-day/this-morning/in-ten-minutes/first-thing/friday-
baby/tonight/thursday-afternoon-great store nothing;
thursday-morning-great, yes-chief-book-it and thursday-at-
ten-thirty-please advance/store Thursday. Sam friday-baby/
great/chant/cancel-it-friday-friday/captain-decides/end-
of-day/manager-decides/friday-darling cancel nothing;
cancel-my-friday, cancel-friday-morning, yes-chief-cancel-
it cancel. Callback friday-baby/captain-decides/end-of-
day/tonight/manager-chose/in-ten-minutes stay Scheduled;
clear resolves. 390px zero overflow; zero console/page
errors.

D-38 independent probe re-run: **652/652, matcher 619,
rejected 0, leaks 0, clear 95/95** (was 471/652, rejected
52, leaks 108, clear 84/95).

Regression: D-38 518/518, D-37 676/676 (one E2E timing
flake first run — ticket stored, advanced-flag missed —
green on re-run), D-36 738/738, D-35 487/487, D-34 740/740,
D-33 1012/1012, D-32 1411/1411, D-31 2265/2265, D-30
2956/2956, D-29 2154/2154, D-28 885/885, D-27 772/773,
D-26 676/679, D-25 567/570. Only failures are documented
superseded safe-direction clarifies: slot first-thing
(D-27 one case, D-26/D-25 two each, superseded by D-39)
and the long-documented D-26/D-25 "book thursday afternoon
please" case. No rejected commits anywhere.

Lint 0 errors (7 pre-existing warnings), build clean.
File sizes: matcher-tail.tsx 89,481 B, matcher-lexicon.tsx
86,021 B, matcher-correction.tsx 85,587 B, demo.tsx
83,084 B, matcher.tsx 71,169 B — every `app/*.tsx` under
the 92,160 B cap.

Production https://pip-ai-reception-desk-rtumma756.vercel.app
unchanged (plain HTTPS GET, no Vercel API): md5
`f08c92a6c5621a08eeb24cdbcd836f8d` (Phase 7).

## Required before ship

Independent re-QA with fresh unseen phrasings. Preview
deploy still pending the Vercel upload rate limit;
production untouched. Residual risks: evaluative/
authority/relative vocabularies are class-based but finite
(a novel evaluative or authority noun outside the class
lists would fall to residue/guard behaviour — unknown
tokens clarify, benign-token frames are the risk surface);
first-thing/early/late sub-part clarifies are safe-
direction over-clarification by design; matching relative
values (this-afternoon/this-week at neg, this-week at Sam)
affirm by value-awareness and should be spot-checked by
independent QA.
