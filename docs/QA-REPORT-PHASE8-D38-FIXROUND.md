# Phase 8 D-38 fix round (builder)

Date: Dec 12, 2026. Builder worktree `~/workspace/pip-d38-wt`
(fresh, branch `phase8-d38-fix` from
origin/phase8-complete-flow tip `ccb4b17`; builder/QA
worktrees not reused). Local production build on port 3161.
No Vercel calls at all (upload API rate-limited, 429
`api-upload-free`); Preview deploy pending the limit, parent
re-runs. Production checked by plain HTTPS GET only, alias
untouched, never re-pinned to
`dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`. User approval on record
Dec 11, 2026 ~1:08 p.m. EST ("Go ahead — fix it, and all
later rounds too") covers processing this checkout for
install/build/test/push/QA. Simulated demo;
SpeechRecognition stubbed headless, no mic claimed.

## Verdict: D-38 fixed locally — independent re-QA required

Both D-38 HIGH classes and both MEDIUM classes from
independent D-37 re-QA
(`docs/QA-REPORT-PHASE8-D37-INDEPENDENT.md`) are closed by
structural class, with the LOW clear rate on that probe
widened from 74/101 to 101/101. Not a ship claim:
independent re-QA and the parent's merge/Preview still gate
production.

## Fix by class

1. **Sam single-Friday benign unknown frame (HIGH).** Root
   cause: only/world/everything/nothing-but are benign
   residue tokens, statedCombo read the single Friday as
   fitting the cancel combo, and the Friday object exemption
   ate the preference final ("yes cancel it, only friday" /
   "friday world" / "all friday everything" / "nothing but
   friday" / "only friday, yes cancel it" cancelled).
   Related: "cancel friday thursday" cancelled because the
   final-day guard exempted the first day as a source object
   and statedCombo read only it. Fix, structural in
   `app/matcher-tail.tsx`: at cancel-confirm a stated Friday
   affirms ONLY as the plain cancel object ("cancel friday",
   "cancel it friday", "cancel it on friday", "cancel the
   friday appointment", "the friday appointment, cancel it",
   "friday cancellation please", canonicalised-date
   appositive "cancel friday december eleventh") — Friday
   inside any other segment/frame (only/nothing-but/all/
   world/everything wrappers, unknown frames, bare "friday,
   yes cancel it", "move friday to thursday morning")
   clarifies, whatever benign tokens carry it; a marker +
   clear cancel final supersedes. The final-day guard's
   source-object exemption is now move-class/destination
   only, so a cancel verb naming two days states both and
   the final day wins ("cancel friday thursday", "cancel
   friday and thursday" clarify; reverse already did).
   Unknown-frame preference tails (energy / vibes / mood /
   squad / world / everything / only) and only /
   nothing-but heads join the ONE preference-frame source,
   value-aware at every beat.
2. **Midday clock (HIGH) + handoff clock leak (MEDIUM).**
   Root cause: noon/midday were benign tokens parsed as no
   clock at all, so "book it at midday" committed Thu 10:30
   and Thu 14:00, "cancel it at midday" committed Sam, and
   "get someone at noon/midday" committed the handoff
   (midnight/twelve clarified only by residue/combo
   accident). Fix: noon/midday/midnight are exact 12:00
   clock components in statedCombo (afternoon/evening part),
   unified at every beat; "noon and night" stays the
   preference tail; a matching noon/midday canonicalises to
   the offered clock word if a 12:00 slot is ever offered
   (none currently — clarify everywhere). Handoff has no
   offered time, so any stated clock/day/part component
   there clarifies (audited: at three/twelve/eleven,
   thursday morning, friday, tomorrow at ten, 10am, ten
   thirty, 1030 hrs, morning, bare twelve/eleven/12/five).
3. **Boss deference (MEDIUM).** "you are the boss" /
   "youre the boss" / bare "boss" finals committed at
   confirm/Sam/move/neg/slot/handoff (benign tokens). Fix:
   the boss deference family joins the leak guard —
   second-person authority attribution ("you are the boss",
   "boss decides", "the boss has spoken") and a bare
   boss/captain final segment clarify at every beat;
   "boss" as address inside clear speech ("yes boss book
   it", "boss, yes book it") is not a final segment and
   still commits. Marker + clear final supersedes
   ("you are the boss, actually yes book it"); wrong-action
   finals clarify. Correction-layer supersede prefix classes
   gained boss / you-decide / decide-for-me / your-shout /
   rain-check / unknown-frame / hrs / noon forms.
4. **Benign-token audit (related HIGH surface).** A bare
   trailing hour word/digit after an affirmation/action/
   value is a stated clock component ("book it twelve/
   eleven/five", "cancel it ten", "get someone twelve"
   committed any offered slot); it must name an offered
   combo's hour. A lone wrong-action imperative at a value
   beat clarifies whatever tail it carries ("book it five"
   cancelled at Sam, "cancel it eleven" booked at confirm,
   "boss book it" cancelled at Sam) — the exact-form test
   let benign tails slip; marker supersede still resolves
   to the final segment, callback book-action stays on
   offer at callback beats.
5. **LOW over-clarification.** Matching unknown-frame
   finals affirm/resolve ("thursday morning vibes only/
   energy/mood/squad/only/world", "only thursday morning",
   "nothing but thursday morning", neg "today energy/
   vibes", "only today"); marker supersede after an unknown
   frame ("friday energy, actually yes book it / thursday
   morning", Sam equivalent) and after deference ("you
   decide, actually …" at confirm/Sam/move/handoff);
   matching hrs/h clocks commit ("book it at 1030 hrs",
   "10:30 hrs", "1030h", Sam "cancel it at 1100 hrs",
   neg "today at 1500 hrs", mismatching "1430 hrs" /
   "10 hrs" clarify); bare-no correction between single
   stated values resolves to the final ("friday, no
   thursday morning" at slot/confirm, "friday energy, no
   thursday morning").

## Verification

Builder probe `scripts/verify-phase8-d38-fixround.mjs`:
**518/518** (matcher 487, zero rejected commits, zero
leaks, clear 150/150) — every D-38 QA example at
confirmAM/PM, cancel, move, neg, slot, handoff plus fresh
unseen rotations; E2E stubbed SpeechRecognition (headless,
no mic claimed): Maya midday/noon/boss/bare-twelve/
1430-hrs/only-friday/friday-energy store nothing,
1030-hrs / vibes-only / boss-supersede advance, confirmPM
1400-hrs advances and midday stores nothing, Sam
only-friday/friday-world/cancel-friday-thursday/midday/
boss/nothing-but-friday cancel nothing and 1100-hrs
cancels, callback only-friday/boss/friday-energy stay
Scheduled and clear resolves, 390 px zero overflow, zero
console errors. D-37 independent probe re-run: **831/831**
(matcher 800, zero rejected/leaks, clear 101/101 — was
773/831, rejected 15, leaks 10, clear 74/101).
Regression: D-37 676/676, D-36 738/738, D-35 487/487,
D-34 740/740, D-33 1012/1012, D-32 1411/1411, D-31
2265/2265, D-30 2956/2956, D-29 2154/2154, D-28 885/885,
D-27 773/773, D-26 678/679, D-25 569/570 — the sole
D-26/D-25 failure is the documented superseded case,
judged correct. Lint 0 errors (7 pre-existing warnings),
build clean. File sizes: matcher-lexicon.tsx 85,372 B,
matcher-correction.tsx 83,875 B, demo.tsx 83,084 B,
matcher-tail.tsx 79,950 B, matcher.tsx 71,169 B — every
`app/*.tsx` under the 92,160 B cap. Preview deploy pending
the Vercel upload rate limit; production unchanged (HTTPS
GET, md5 `f08c92a6c5621a08eeb24cdbcd836f8d`).

## Residual risks

Unknown preference frames beyond the audited class at
non-Sam beats still clarify by residue (safe direction);
matching unknown frames outside energy/vibes/mood/squad/
world/everything/only may over-clarify. A future 12:00
slot needs the noon canonicalisation exercised live.
Independent re-QA with fresh unseen phrasings required
before any production merge.
