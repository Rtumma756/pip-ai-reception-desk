# Phase 8 D-26 fix round — builder QA

Date: Dec 11, 2026. Builder round for D-26 from the independent
D-25 re-QA (`docs/QA-REPORT-PHASE8-D25-INDEPENDENT.md`,
CONDITIONAL SHIP). Base `93f56c8` on `phase8-complete-flow`.
Preview only; production untouched. User approval on record
Dec 11 ~1:08 p.m. EST ("Go ahead — fix it, and all later rounds
too"), covering processing PIP checkouts for fix/test/deploy
Preview/push/QA rounds.

**No Vercel calls this round.** The Vercel upload API is
rate-limited (429 `api-upload-free`, ~24 h from Dec 11 evening
EST), so no Preview exists for D-24/D-25/D-26 yet. Builder QA ran
on a local production build; production was checked by plain
HTTPS GET only. **Preview deploy pending** the rate limit, to be
re-run by the parent, then identity re-check + independent re-QA
before any production merge.

## What was fixed (by class)

1. **HIGH postposed removal qualifiers** — any referent + removal
   participle clarifies generally: parked/ditched/nixed/benched/
   dumped/axed/jettisoned/torpedoed/kiboshed/quashed/spiked/
   blackballed/redlined/voided/annulled/rescinded/revoked/
   withdrawn/retracted/unscheduled/unbooked/tabled/mothballed/
   scuttled/trashed/junked/discarded/buried/killed/slashed/
   chopped/… and any other -ed participle (clear participles
   exempt: confirmed/booked/sorted/agreed/settled/fixed/arranged/
   scheduled/reserved/saved/secured/locked/pinned/noted/marked/
   included/added/listed/registered/enrolled/accepted/approved/
   wanted/needed/preferred/chosen/picked/selected),
   struck/crossed/rubbed/whited through/out, out-of-the-<noun> /
   off-the-<noun> / not-on-the-<noun> frames generally
   (diary/calendar/running/contention/picture/agenda/roster/
   books/menu/slate/docket/board/list/table/cards…),
   in-the-bin/trash, down-the-drain, dead-and-buried, bare removal
   predicate finals. Removal verb + referent final clarifies
   generally (dump/drop/ditch/bin/axe/nix/park/bench/scrap/
   scratch/strike/cross/rub/wipe/knock/clear/toss/chuck/throw/
   jettison/torpedo/veto/quash/spike/redline/void/annul/rescind/
   revoke/withdraw/retract/delete/erase/remove/exclude/omit/skip/
   forget/abandon/shelve/table/kill/bury/blackball/kibosh/
   unschedule/unbook/mothball/scuttle/trash/junk/discard/slash/
   chop/cut/trim/get-rid-of/do-away-with + referent, ± particle);
   removal verbs also join the rejection-verb stripper so
   corrections resolve ("dump Thursday morning, Thursday
   afternoon"). Distinct stated alternative still resolves
   ("Thursday morning, afternoon parked / out of the diary / dump
   afternoon"); confirm/book/keep/take that-one and
   that-one-confirmed/booked stay clear at a book-confirm beat.
2. **HIGH hurry/farewell/keep residuals** — done scale generally:
   (running) behind schedule, late already / already late,
   see-you-next-time/anon (see-you tail generally), bare whatever
   (whatever-happens stays clear), things/as-things as they are,
   same again, the usual, adios/ciao/cheerio/so-long/farewell/
   au-revoir, clock-is-ticking, my-ride/taxi-is-here,
   overdue/expected/due elsewhere clarify after affirmation/value.
3. **MEDIUM leaks** — one/a + noun doubt class generally
   (thing/note/problem/question/snag/ask/reminder/point/hitch/
   wrinkle/hiccup/worry/reservation/hesitation/qualm/misgiving/
   doubt/query/favour/favor/request/heads-up/warning/footnote/
   addendum/detail/catch/caveat/concern/issue/red-flag/flag/
   spanner/fly-in-the-ointment; another/one-last/just-one/quick/
   small/tiny/little forms and bare snag/ask/reminder/point
   finals). One moment/second/minute not in the noun class; sure
   thing / first thing stay clear.
4. **LOW over-clarification** — "afternoon/morning would be good"
   and "morning works for me" pick that part's slot; "confirm
   cancel/move/book please" confirms the named action at a
   confirm beat; repeated polite tail ("please thanks") stays
   polite on distinct-alternative and affirmation forms.

Marker + clear final supersedes the new doubt classes ("that one
parked, actually yes book it", "one snag, actually yes book it",
"behind schedule, actually yes book it").

## Verification (local production build, stubbed recognition)

Builder probe `scripts/verify-phase8-d26-fixround.mjs`:
**679/679 passed**, exit 0.

- Battery: qa=66 (every D-26 QA example incl. LOW clear),
  doubt=210 fresh doubt/withdrawal/keep/done finals across all
  beats (Maya intent/name/reference/slot/confirm, Jordan
  intent/name/slot, Sam intent/branch/cancel-confirm/
  move-confirm, handoff, callback negotiation today + tomorrow,
  callback-book/confirm scenes, thanks) with **zero
  rejected-value commits**, leaks=126 fresh leaks all clarify,
  clear=204 fresh clear, corr=29 corrections/alternatives/
  superseded doubt.
- Clear speech committed **204/204 (100%)**, incl.
  distinct-alternative removal forms, reserve idioms,
  confirm-cancel, afternoon-would-be-good, polite-tail forms.
- E2E (headless Chromium, stubbed `SpeechRecognition`, no mic):
  Sam "yes cancel it, that one parked" stays on cancel-confirm
  and **cancels nothing**; "yes cancel it, one snag" likewise;
  clear "yes that is right" then cancels. Maya slot/confirm/
  negotiation parked/behind-schedule/one-snag/see-you-next-time
  store/advance nothing; clear confirm + thumbs-up complete.
  Jordan/Sam-branch/handoff parked/ditched/nixed stay; callback
  booked scene parked/behind-schedule/one-snag/see-you-next-time
  stay, count-me-in confirms; callback message scene
  parked/dump-that-one/one-reminder stay, clear book-me-down
  commits.
- 390 px zero horizontal overflow; zero in-app console/page
  errors.
- Regression on the same build: D-25 probe **570/570**, D-24
  probe **595/595** (both exit 0, clear 180/180 and 165/165).
  D-9–D-25 originals are covered by those probes' QA/regression
  batteries.
- Lint: 0 errors, 7 pre-existing warnings. Build clean
  (`next build`, TypeScript pass).
- File sizes (cap 92,160 B): matcher.tsx 55,559;
  matcher-lexicon.tsx 65,874; matcher-negation.tsx 15,595;
  matcher-correction.tsx 45,491; demo.tsx 83,084. All under cap.

## Production evidence

Plain HTTPS GET https://pip-ai-reception-desk-rtumma756.vercel.app
— 200, 20,645 B, md5 `f08c92a6c5621a08eeb24cdbcd836f8d`, title
"PIP — AI Reception Desk". Unchanged; no Vercel API/deploy/upload
calls made.

## Residual risks

- The generic -ed participle guard exempts an enumerated clear
  set; a novel clear participle after a referent (e.g. "that one
  highlighted") clarifies instead of committing — safe direction,
  UX cost only. A novel removal form outside participle /
  out-of-the-<noun> / removal-verb frames (e.g. a fresh idiom
  with no removal morphology) can still slip by vocabulary, as in
  prior rounds; each benign expansion is the next round's attack
  surface.
- "Same again" / "the usual" / bare "whatever" now clarify even
  where a benign affirmation reading exists (deliberate, per
  D-26); lone wrap-it-up / thank-you beats stay clear.
- Superseded novel doubt and preposed distinct-alternative forms
  outside the recognised classes may clarify instead of resolving
  (safe direction).
- Preview deploy pending the Vercel upload rate limit; Preview
  identity still needs verifying once deployed. Real audio / iOS
  / phone not claimed — headless stubbed recognition only.
  Independent re-QA required before any production merge.
