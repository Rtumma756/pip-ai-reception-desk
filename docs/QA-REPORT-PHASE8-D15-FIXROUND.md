# Phase 8 D-15 fix round — builder report

Date: Dec 11, 2026. Builder round for D-15 from the independent
D-14 re-QA (`docs/QA-REPORT-PHASE8-D14-INDEPENDENT.md`, CONDITIONAL
SHIP, 771 cases): residual leak frames, a wrong-value
self-correction commit, over-clarification of clear speech (fresh
clear speech 236/315, 75%), and distinct alternatives after novel
rejection predicates clarifying. Preview only; production
untouched. User approval on record Dec 11 ~1:08 p.m. EST ("Go
ahead — fix it, and all later rounds too"). Independent re-QA
required before any production merge, as in prior rounds.

## Fix

`app/voice.tsx` (76,746 → 91,853 B; cap 92,160 B), extending the
residue principle (`docs/PHASE8.md` §15–§16) by class:

1. **Self-correction commits the final value only, never the
   rejected first value.** "Thursday morning no afternoon
   (please)" booked the morning because the bare-"no" stripper
   removed "no afternoon" as a negated value. A correction pattern
   (value + no/no wait/wait/actually/I mean/sorry/hang on/scratch
   that/or rather + value) now rewrites the utterance to the final
   value in place before any rule or residue check, keeping day
   context for a bare part/hour and dropping a negation that
   scoped the rejected value ("not Thursday morning, actually
   Thursday afternoon" → afternoon). Strong trailing markers with
   no final value ("Thursday morning no wait", "book it scratch
   that") and bare trailing "no" ("book it no", "yes no") clarify
   or resolve to "no" — never the rejected value. "Thursday
   morning, not afternoon" is not a correction and still commits
   the morning. Audited across slot, callback negotiation, confirm,
   Sam move/cancel, name, intent, handoff, and case-reference
   (mention-level negation: "not 1042, 1043" commits 1043;
   "1042 not 1043" commits 1042; only-negated clarifies).
2. **Residual leak frames guarded by class:** dependency verb +
   with + any party (confirm/verify/check/consult/discuss/clear
   with work/my boss/the team…; "confirm/check with you" stays
   clear), let-me-confirm/verify/check/ask/see, ask-<party>,
   check-my-diary/calendar, look-at-my-calendar, see-if, get-back,
   touch-base; qualifier frames (so to speak / as it were /
   loosely/broadly/strictly speaking / quote unquote / so called);
   hypothetical frames (were it up to me / up to me/us/my boss /
   were the choice mine / given the choice / choice would be / in
   a perfect world); epistemic benign-verb frames (I take it /
   leading take it / I make it / I gather / I presume / as I
   understand it); modal suitability (could/would/might/should +
   suit/work/fit, could/might be fine — present "works/suits" and
   "would be perfect" still commit); partial frames (on the whole
   / all in all / in the main / more often than not); trailing
   rejection predicates (is over/done/gone/finished/history/toast/
   kaput/a goner/off the cards/a dud, won't fly, doesn't cut it,
   bare toast/kaput); name-beat third-party mediation (calling
   for / on behalf of / in place of a named or possessive person,
   a slot/name for a named person, a named person's possessive
   appointment — "I'm calling for Maya Patel" clarifies).
3. **Over-clarification: benign vocabulary expanded structurally**
   (words that cannot carry uncertainty/negation/dependency;
   residue backstop unchanged for everything else): direct-choice
   verbs (choose/choosing/picking/opting for/reserve/save/secure/
   fix/plan/organize/grab/claim/elect/settle/finalize/attend/
   stick/mark/note/ink/nail/snap…), affirmation adjectives and
   emotions (cool/amazing/sweet/neat/handy/ideal/marvellous/
   splendid/smashing/fabulous/terrific/superb/delightful/pleasant/
   cracking/ace/magic/glad/happy/pleased/delighted…), discourse
   fillers (alright/cheers/ta/erm/basically/listen/anyway/besides/
   righto/okey dokey/aye/roger/copy/affirmative…), emphatic idioms
   (without a doubt / hands down / beyond doubt / for certain /
   dead certain / rest assured / top notch), polite modals (may/
   might/could/can I have/book/take…, would/could/can you book…),
   diary/calendar nouns (check-my-diary guarded as dependency),
   and exact clock expressions ("half past ten Thursday" = 10:30
   slot, "quarter past nine" = 9:15 slot; any other half/quarter/
   past time clarifies at slot, negotiation, and callback scenes).
   Affirmation alone ("cool", "sounds amazing", "alright",
   "basically yes") confirms where a yes chip is on offer; a bare
   first name ("Maya", "my name is Maya") commits where that name
   is on offer. Hedge frames built from the new benign words stay
   guarded (opt out, plan is, ask <party>, check my diary).
4. **Distinct alternative after a novel rejection predicate picks
   consistently:** trailing-predicate class extended (above) plus
   rejection verbs (scratch/scrap/forget/ditch/nix/bin/drop/skip
   <value> negates that value; "scratch that, Thursday afternoon"
   is a correction, not a negation), so "Thursday morning is
   toast / won't fly / is kaput, Thursday afternoon" and "scratch
   Thursday morning, Thursday afternoon instead" pick the stated
   alternative, as the ruled-out class already did.

## Verification

Builder probe `scripts/verify-phase8-d15-fixround.mjs` against the
local exact build, headless Chromium, stubbed `SpeechRecognition`
(no mic/speakers — recognition stubbed, never claimed heard):
**404/404 passed.**

- D-15 QA examples: 18/18 slot leak frames clarify, plus callback
  "three so to speak" / "three is over" and name-beat "I'm calling
  for Maya Patel" clarify; all QA clear-speech examples commit.
- Fresh invented leak forms: 61 slot + 32 other-beat = **93/93
  clarify** (dependency/qualifier/hypothetical/epistemic/modal-
  suitability/partial/trailing-predicate/third-party variants).
- Fresh clear speech with novel vocabulary: **154/154 committed
  (100%)**, vs the ≥90% target and 75% (236/315) in the D-14
  re-QA battery.
- Self-corrections: **43/43** across slot/callback/confirm/Sam/
  name/intent/handoff/case-reference — final value or clarify,
  never the rejected value.
- Distinct alternatives after rejection predicates: 11/11 pick
  the stated alternative.
- D-9–D-14 regression sample in-probe: 49/49. Full prior probes
  on the same build: D-14 probe **441/441** (positives 175/175),
  D-13 probe **233/233**. (The D-13 probe caught one real bug
  mid-round — mention "two" misread as 1043 — fixed, with bare-
  "two" cases added to the D-15 probe.)
- E2E (stubbed recognition): hedged slot/negotiation/name/callback
  speech clarifies, stays on the beat, stores nothing (no slot, no
  callback, no status change); "Thursday morning no afternoon
  please" stores Thursday 2:00 p.m., never the rejected morning;
  "tomorrow at ten no today at three" stores the final today-3:00
  in-call callback; "not 1042, 1043" advances the reference beat;
  "cancel it no move it to Thursday morning" moves, never cancels;
  clear speech ("alright Maya Patel", "alright Thursday morning
  cheers", "cool") completes and stores Thursday 10:30.
- 390 px: zero horizontal overflow. Zero in-app console/page
  errors (external-image resource errors in the local headless
  environment only, filtered as in prior rounds).
- `npm run build` clean; `npm run lint` 0 errors, 7 pre-existing
  warnings. `app/*.tsx` all under the 92,160 B cap (voice.tsx
  91,853; demo.tsx 83,084).

## Deployment

- Preview: https://pip-ai-reception-desk-ofgtvwoav-rtumma756.vercel.app
  (deployment `dpl_FryjXF5xRSXt6iyYtXySc5JMg6FL`, target null, no
  alias — Preview only; production alias untouched, never
  re-pinned). 200, 22,848 B, title "PIP — AI Reception Desk";
  served chunks carry D-15 markers ("hands down", "so to speak",
  "on the whole", "half past ten", "scratch that", "marvellous",
  "without a doubt"). Headless Chromium cannot reach the Preview
  URL from this VM (proxy `ERR_TUNNEL_CONNECTION_FAILED`), so the
  probe ran against the local exact build and Preview identity was
  verified by chunk markers, as in prior rounds.
- Production https://pip-ai-reception-desk-rtumma756.vercel.app
  unchanged: 200, 20,645 B, md5 `f08c92a6c5621a08eeb24cdbcd836f8d`
  (verified before and after the Preview deploy).

## Residual risks

- The benign vocabulary is broader, so the binding constraint
  moves again: a future hedge built entirely from benign words
  (as "confirm with work" was) can still leak until its class is
  guarded; the residue backstop bounds the blast radius to frames
  the benign classes wrongly explain. Independent re-QA with fresh
  inventions is the check, as in every round.
- Modal suitability now clarifies "Thursday morning would work"
  (tentative by class, per the D-14 re-QA); present-tense
  "works/suits" and "would be perfect" still commit.
- voice.tsx is 307 B under the 92,160 B cap; the next round may
  need to split the matcher or trim comments before adding classes.
- Real audio / iOS / phone not claimed; headless stubbed
  recognition only. Production merge still gated on independent
  D-15 re-QA and the user's phone test.
