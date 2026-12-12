# Phase 8 D-35 fix round (builder report)

Date: Dec 12, 2026. Builder worktree `~/workspace/pip-d35-wt`
(branch `phase8-d35-fix` from origin/phase8-complete-flow tip
`0b8f06e`), local production build on port 3137. No Vercel calls
at all (upload API rate-limited, 429 `api-upload-free`); Preview
deploy pending the limit, to be re-run by the parent. Production
checked by plain HTTPS GET only, alias untouched, never re-pinned
to `dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`. User approval on record
Dec 11, 2026 ~1:08 p.m. EST ("Go ahead — fix it, and all later
rounds too") covers processing this checkout for
install/build/test/push/QA. Simulated demo; SpeechRecognition
stubbed headless, no mic claimed.

Note on semantics: bare UK "half <hour>" is half past that hour
("half ten" = 10:30, the matching form independent QA held as
committing; "half eleven" = 11:30, "half two" = 2:30 clarify).

## Fix by structural class

1. **Half-<hour> / colloquial clocks** (`app/matcher-tail.tsx`
   `statedCombo` + canonicalisation): bare "half <hour>" is an
   exact clock component (hour:30) — matching "half ten"
   canonicalises and commits (incl. bare "half ten" affirming at
   a yes beat, never at cancel-confirm), every other half-hour
   clarifies at confirmAM/PM, move, Sam, neg, slot, handoff.
   Past/to forms were already exact (quarter/five/ten/twenty
   past/to audited in the probe); a bare "quarter <hour>" with
   no past/to clarifies rather than guessing a side. The
   correction stage no longer eats a half-hour clock final as
   a removal segment.
2. **24-hour clocks carry part-of-day**: the root cause was the
   12-hour wrap — 2230 normalised to 10:30, 2300 to 11:00, 0200
   to 2:00 and matched the offered combo. Every unambiguous
   24-hour notation (run-together HHMM, colon/digit-pair with
   hour ≥13, leading-zero, or 0; hundred-form; 24-hour
   hour+minute words incl. twenty-one/two/three; h-notation;
   bare at-hour 13–23 / leading-zero / word thirteen–twenty
   three) now states its part (morning / afternoon / evening)
   as a value component, so 2230 / 22:30 / 22 30 / 2300 / 0200 /
   22h30 / twenty-two-thirty / at-22 clarify at every beat
   while matching 1030 / 1400 / 1100 / 1500 / 1000 / fourteen
   hundred / 10h30 / 14h00 / 11h00 / 15h00 / at-14 / at-fourteen
   commit. The at-hour canonicalisation no longer wraps
   22 → "at ten" (afternoon combos only, hour ≤17). Invalid
   clocks (10h99, 25h30, 24h00, 1099, 2360) clarify.
3. **Preference finals at every beat**: through-and-through /
   any-day / is-the-one (incl. "for me") / wins / for-the-win /
   money-is-on / gets-my-backing / all-the-time / day-in-day-out
   join the value-aware preference guard that already runs at
   every value beat symmetrically (confirmAM/PM, cancel, move,
   neg, slot, handoff) — non-offered values clarify everywhere
   (cancel-confirm preference never affirms the cancel),
   matching values affirm/resolve ("thursday morning through
   and through", "my money is on thursday morning", "thursday
   morning wins", neg "today through and through" /
   "tomorrow wins"). "Through and through" canonicalises to
   the every-time frame at correction entry so the
   through/removal finals cannot eat a matching value; the
   residual (non-final) preference guard carries the same
   frames.
4. **Over-to-you deference**: the over-to-you family (bare /
   entirely / then / now / completely / totally / fully /
   altogether) joins the deference leak guard at every beat,
   with marker + clear-final supersede preserved and
   wrong-action finals clarifying.
5. **LOW clears**: h-notation matching clocks commit at every
   beat (mismatching clarify); "sharp" / "on the dot" finals
   after a stated clock are emphasis ("today at 3pm sharp",
   "book it at two pm sharp"); matching preference frames
   affirm (above); "however you want it, actually yes book it"
   supersedes (however/whatever-you-want and over-to-you join
   the correction supersede prefix class); double correction
   "book thursday morning, sorry friday, thursday morning"
   resolves to the final value.

## Probe

`scripts/verify-phase8-d35-fixround.mjs`: **487/487 passed** —
453 matcher cases (all D-35 independent-QA examples at
confirmAM, confirmPM, Sam cancel-confirm, moveAM/PM,
negotiation, slot, handoff, plus fresh unseen rotations),
**zero rejected-value commits, zero leaks, clear 104/104**,
plus E2E/390px/console checks. The D-34 independent probe
re-run on the same build: 668/669 before the double-correction
clear, zero rejected, zero leaks, clear 90/91 (sole fail that
LOW case, now fixed and covered in the D-35 probe).

E2E (stubbed SpeechRecognition, headless, no mic): Maya
confirmAM "book it at half eleven / at 2230 / at 22:30 / at
half nine / at 22h30", "yes book it, friday through and
through / friday any day / over to you entirely", and
wrong-action "however you want it, actually cancel it" store/
advance nothing; clear "book it at half ten / at 10h30" and
"however you want it, actually yes book it" advance/store.
Maya confirmPM "book it at half two / at 0200" store nothing;
clear "book it at 1400 / at 14h00" advance. Sam "cancel it at
half eleven / at 2300", "yes cancel it, friday through and
through / friday any day / friday is the one / over to you
then" cancel nothing; clear "cancel it at 11h00" and "yes
please cancel it" cancel. Callback scene "yes, over to you
entirely / over to you then / friday through and through /
however you want it" stay Scheduled, nothing stored; clear
"yes please" resolves. Negotiation clear "today at 1500"
stores the callback. 390px zero overflow; zero console/page
errors.

## Regression

D-34 740/740, D-33 1012/1012, D-32 1411/1411, D-31
2265/2265, D-30 2956/2956, D-29 2154/2154, D-28 885/885,
D-27 773/773, D-26 678/679, D-25 569/570 — the sole
D-26/D-25 failure is the documented superseded case ("book
thursday afternoon please" at a Thursday-morning confirm
clarifies, the D-32 full-value rule itself), judged correct.

Lint 0 errors (7 pre-existing warnings), build clean. File sizes: matcher-lexicon.tsx
85,239 B, demo.tsx 83,084 B, matcher-correction.tsx 77,918 B,
matcher.tsx 71,169 B, matcher-tail.tsx 62,097 B — every
`app/*.tsx` under the 92,160 B cap.

Production https://pip-ai-reception-desk-rtumma756.vercel.app
unchanged (plain HTTPS GET, no Vercel API): md5
`f08c92a6c5621a08eeb24cdbcd836f8d` (Phase 7).

Preview deploy pending the Vercel upload rate limit (429);
parent merges, independent re-QA required before any
production merge. Residual risk: the next unseen frame one
step beyond these classes (the pattern of D-13…D-35);
colloquial clock forms beyond half/quarter/past/to/h-notation
(e.g. "ten thirtyish" approximators rely on the hedge guard);
bare quarter-hour clarifies by design (never guess a side).
