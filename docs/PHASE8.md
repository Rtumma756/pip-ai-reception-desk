# PIP Phase 8 — completing the flow: staff review, in-call callback, routing

Date: 2026-12-11. Stage: Phase 8, Preview only, branch
`phase8-complete-flow`. Do not merge to main; do not touch production or
any production alias (a separate coordinator merges Phase 7
concurrently).

Origin: `docs/SCOPE-AUDIT.md` Options list, approved in full by the user
Dec 11 ~9:20 a.m. EST ("Then add all of it"). Clinic identity kept; no
service-desk re-skin; no real telephony. Everything simulated,
localStorage, free, honestly labelled "Simulated".

Template patterns (~/workspace/design-templates/TEMPLATES.md): review
queue = P4 search+filters over a P5 list (count line, compact rows
carrying the data needed to compare, status as labelled text); ticket
detail/review panel = P6 detail (labelled rows, progressive sections);
in-call negotiation = P8 call (every state explicit in words); dashboard
rows stay P3/W1. No new screen lacks a pattern.

## 0. Split first — demo.tsx has 2,781 bytes of headroom

`app/demo.tsx` is 89,379 / 92,160 bytes (deploy upload cap; the deploy
script SKIPS over-cap files). Before growing it:

- `app/scenarios.tsx` (new) — scenario scripts/beats, slot/action/choice
  types, `lineIdFor`, `ticketRowsFor`, `declinedRowsFor`, moved from
  demo.tsx behaviour-neutrally (voice.tsx/business.tsx precedent).
  demo.tsx re-exports `Choice` so existing imports keep working.
- `app/review.tsx` (new) — Phase 8 module: routing rules + evaluation,
  review-state derivation, the review queue, and the staff review panel.
  demo.tsx keeps the ticket store and decides what actions mean.
- Verify every uploaded source file < 92,160 bytes before deploy and
  verify the Preview actually contains Phase 8 markers.

## 1. Staff review queue + slot approval

Orthogonal to ticket status (Open/Scheduled/Resolved/Cancelled/Needs
human unchanged): `reviewState: "New" | "Reviewed" | "Approved"`,
`reviewUpdatedAt` (ISO), `reviewedBy` (the assignee at review time, or
"Staff (simulated)").

- Queue: a "Staff review queue (simulated)" section with filter chips
  All / New / Reviewed / Approved (counts), P5 rows (ticket, caller,
  need, slot/callback, assignee, review state as text). Cancelled
  tickets are excluded (terminal). Selecting a row opens the ticket
  detail. Empty states say what belongs there and how to get it.
- Review panel in ticket detail: intake summary (need, preferred, slot,
  callback + purpose, case reference, notes, transcript turn count —
  full transcript remains below), then actions in sequence:
  **Mark reviewed** (New → Reviewed), then **Approve slot / callback**
  (Reviewed → Approved; disabled before Reviewed, with the reason
  stated — never a silent dead button).
- Adjust: staff can adjust the proposed appointment slot (the three
  demo slots) or the callback time (the Phase 7 callback slots) from
  the review panel. Adjusting after approval returns the ticket to
  Reviewed (it must be re-approved) and says so. Adjusting a callback
  keeps its purpose; adjusting never un-cancels or resurrects a
  terminal ticket (cancelled = no review actions at all).
- Approval is reflected in the timeline ("Slot approved by staff",
  detail = slot and/or callback + purpose) and in the callback purpose:
  on approval the purpose becomes/keeps an "approved slot" purpose
  (e.g. "Confirm the approved slot — Thursday at 10:30 a.m." when a slot
  is booked and no purpose exists yet; an existing purpose gains
  "· approved slot" once, idempotently). If no callback exists yet, the
  approved purpose pre-fills the scheduler.
- Pre-Phase-8 tickets: no fabricated approvals/timestamps. A
  non-cancelled old ticket derives review state **New** (it has simply
  never been reviewed) and enters the queue as such; its export/search
  value is "New". Review actions on it record real timestamps from
  then on. Cancelled old tickets stay out of the queue.

## 2. In-call callback negotiation (the Reassuring beat)

After the caller confirms the slot (the confirm beat) and before
"You're all set", PIP negotiates the callback in-call, per the GIF:
*"Would a callback today at 3:00 p.m. Toronto time work for you? I'll
add that to your ticket, so we can confirm everything is set."*
(Tomorrow variant when today 3 p.m. is no longer ahead.) Chips + voice:
agree the offered time, pick the alternative (tomorrow 10:00 a.m. /
tomorrow 4:00 p.m.), or "No callback needed". The matcher never guesses
(tags `callback-agree/-alt/-decline`).

- Agreed: the callback lands on the SAME ticket (`callbackAt` label in
  the existing scheduler format, Toronto time; `callbackPurpose` =
  per-scenario default; `callbackSource: "in-call"`,
  `callbackAgreedInCall: true`), timeline event "Callback agreed on the
  call". At call end the ticket is **Scheduled** (not Resolved) so the
  Phase 7 simulated outbound callback can run; completing it resolves
  the ticket as before. No duplication/conflict with Phase 7: the
  outbound scene is unchanged and still requires a Scheduled ticket
  with an agreed callback.
- Declined in-call: no callback is set; post-call scheduling remains
  available exactly as before (ended-call screen, declined/message
  tickets, inbox detail) with `callbackSource: "post-call"`. Staff
  adjustment sets `callbackSource: "staff-adjusted"`.
- Cancel branch, declined calls, and human handoff skip negotiation
  (cancelled is terminal; message tickets schedule post-call; handoff
  is its own outcome).
- New spoken lines via the existing offline Kokoro pipeline
  (`scripts/gen-voices-phase8.py`), all 3 voices, speak text exactly
  equals on-screen text: offer (today), offer (tomorrow), agreed,
  declined. 4 lines × 3 voices = 12 MP3s.

## 3. Intake routing / auto-assign

Rules are visible in the UI (a "How routing works" list in the queue
section) — no black box. Evaluated once, at first filing, from scenario
+ need + caller words; the result is stored (`routedTo`,
`routingReason`, `routingRule`, `assigneeSource: "routing"`) and shown
on the ticket panel, rows, timeline ("Routed to … — reason"), search,
and export.

| Rule | Condition | Routed to | Reason shown |
|---|---|---|---|
| R1 human | Caller asked for a person (handoff) | Nurse Alex | Needs a person — clinical team member picks it up |
| R2 clinical | Need/words mention prescription, medication, results, pain, symptoms | Nurse Alex | Clinical question — nurse follow-up |
| R3 new patient | New-patient booking | Dr. Lee | First visit — doctor's list |
| R4 scheduling | Missed appointment rebook, reschedule/cancel, message taken | Priya — Reception | Scheduling — reception desk |

- Manual re-assign remains (existing assign select); it sets
  `assigneeSource: "manual"`, keeps the original routing record visible
  ("Routed to X — reason · manually re-assigned to Y"), and logs a
  timeline event. Later re-files never overwrite a manual assignment.
- Handoff re-routes to Nurse Alex (R1) with a timeline event — unless
  staff already manually assigned, in which case the assignment is kept
  and the routing suggestion is logged instead.
- Pre-Phase-8 tickets are NOT retro-routed and existing/manual
  assignments are never overwritten: they show "Not routed (filed
  before Phase 8)" with a suggested route staff can apply with one
  button ("Apply suggested routing"), which records it then, honestly
  timestamped.

## 4. Polish nits

- **Replay resets the voice picker** to the default (Warm US) before
  restarting; picking a voice on the incoming screen then answering
  still uses the picked voice.
- **`?fresh=1` also resets the tour-seen flag** (`pip-tour-seen-v1`
  removed synchronously before the param is stripped), so a shared link
  shows the tour; ticket clearing and param stripping unchanged.
- **Inbox-resolve while the call is live — staff action wins.** Marking
  resolved (or scheduling a callback) from the inbox during a live call
  sets a staff status the live re-file no longer overwrites; the
  transcript and intake rows still file, the hint states the rule, and
  a final cancel branch still ends Cancelled. No silent overwrite.
- **Two-tab race mitigation:** (a) a `storage` listener refreshes the
  inbox when another tab writes, with a visible notice; (b) every write
  merges by ticket id (union; newer `updatedAt` wins per ticket) so a
  stale tab cannot drop another tab's ticket — clearing tickets is the
  one deliberate whole-store removal and bypasses merge; (c) ticket
  number allocation skips ids already present in the store. Remaining
  limitation, stated plainly: two tabs in the *same* call scenario at
  the same moment can still interleave transcript writes on one ticket
  (last writer wins per ticket); localStorage has no transactions.
- **Calm voice:** re-tune only on a concrete defect. Durations/pauses
  measured from the shipped MP3s in the QA report; if no defect beyond
  the known unhurried pace, leave it (the user's phone test decides).

## 5. Export / search / timeline impacts

New CSV columns: Review state, Routed to, Routing reason, Callback
source, Callback agreed in call. JSON equivalents (`reviewState`,
`reviewUpdatedAt`, `reviewedBy`, `routedTo`, `routingReason`,
`routingRule`, `assigneeSource`, `callbackSource`,
`callbackAgreedInCall`) with blank/null conventions for absent values;
talk time blank/null for tap-only tickets unchanged. Search indexes
review state, routed-to, routing reason, callback source, and the new
timeline labels. Timeline gains: routed, re-assigned, staff reviewed,
slot approved, slot/callback adjusted, callback agreed on the call,
staff resolved. Derived timeline for old tickets invents none of these.

## 6. Acceptance checks (builder; independent QA follows separately)

Build + lint clean; headless probes (stubbed recognition — no mic/
speakers, real audio never claimed): all 3 scenarios incl. in-call
negotiation agree/alt/decline by tap and stubbed voice, cancel skips
negotiation, handoff routing, review queue filter/sequence/approve/
adjust/re-approve, routing per scenario + manual re-assign + old-ticket
suggestion, replay voice reset, ?fresh=1 tour + tickets + param strip,
inbox-resolve-during-live-call rule, two-tab storage-event + merge,
multi-call one-profile integrity (earlier tickets never mutated/
renumbered, no phantoms), search incl. new fields, real CSV/JSON
downloads read back, tour/share/settings, dashboard counts, 390px zero
overflow, zero console errors, old-ticket migration (seeded pre-Phase-8
records). Preview deploy verified by HTTP markers; production/alias
untouched.

## 6a. Phase 7 production-merge QA folds (SHIP 115/116)

1. **Declined-ticket callback "help" stays Scheduled.** Choosing
   "I need help with something else" in a declined/message ticket's
   simulated callback previously flipped the ticket to
   "Open — needs human"; per docs/PHASE7.md §1 it now stays
   **Scheduled**, no Needs-human flag is set, callback completion is
   still recorded (timeline + outcome "team follow-up scheduled"),
   same ticket. The closing spoken line was regenerated (3 voices) to
   match: "I'll leave a note on your ticket so the team can follow up
   with you directly."
2. **Timeline ordering is sequence-aware.** Events within 1 s are one
   filing moment and sort by event rank/insertion, not millisecond
   noise — a handoff before the first reply no longer lists above
   "Inbound call captured" (~30 ms timestamp inversion). Separated
   events still sort by time; derived pre-Phase-8 events keep honest
   absent timestamps. Applies to detail timeline and export alike
   (both read `deriveTimeline`).

Regression checks for both are in the builder probe (declined →
schedule → simulate → help; handoff-before-first-reply ordering in
detail + exported timeline, no dup/missing events).

## 7. Limitations

Simulated only; localStorage only; review "staff" is the assignee label,
not an authenticated user; routing rules are the fixed table above;
same-ticket two-tab transcript interleaving remains last-writer-wins;
headless cannot verify real audio/recognition/iOS push-to-talk — the
user's phone test in real Safari decides those.

## 8. Fix round (independent QA D-1–D-7, Dec 11)

See `docs/QA-REPORT-PHASE8-INDEPENDENT.md` (CONDITIONAL SHIP) and
`docs/QA-REPORT-PHASE8-FIXROUND.md`. Semantics clarified/changed:

- **Matcher (D-1):** a spoken day/time must match the chip it picks.
  Bare "tomorrow" during a today offer (and vice versa), "tomorrow
  afternoon" against a tomorrow-morning alternative, and any bare day
  word with no time/yes are no-match — the beat stays and clarifies.
  The matcher never guesses a different day than the caller said.
- **Toronto time (D-2):** all callback/negotiation dates, the
  today/tomorrow decision, past-slot dropping, displayed clinic
  timestamps, and export filenames are computed in `America/Toronto`
  (Intl `timeZone`, DST handled by the platform), identical on a
  device set to any timezone. Stored callback labels keep the exact
  pre-fix format, so existing records display/export unchanged.
- **Timeline (D-3/D-4):** a stored callback-agreed-in-call or
  callback-adjusted event covers the derived "Callback scheduled"
  (likewise slot-adjusted covers derived "Slot booked") — no invented
  duplicate. Rank reordering applies only within the filing moment;
  staff actions keep their real sequence even within one second.
- **`callbackAgreedInCall` (D-7)** is history, not current source:
  staff adjustment sets `callbackSource: "staff-adjusted"` and
  preserves `callbackAgreedInCall: true` in UI/CSV/JSON.
- Approval with no callback yet pre-fills the scheduler purpose with
  the approved-slot purpose (D-5); the review intake summary includes
  the case reference row (D-6).

## 9. D-8 fix round (independent re-QA, Dec 11)

See `docs/QA-REPORT-PHASE8-FIXROUND-INDEPENDENT.md` (CONDITIONAL SHIP:
D-1–D-7 fixed, new MEDIUM D-8) and
`docs/QA-REPORT-PHASE8-D8-FIXROUND.md`. Matcher semantics, all in
`app/voice.tsx`, negotiation beat first:

- **Counter-offer before bare "no":** an explicit day/time
  counter-offer is evaluated before any decline, so "no, tomorrow
  morning instead" / "yes but tomorrow morning" pick the exact
  alternative chip; they never decline the callback entirely and
  never agree to the offer. A clear decline alongside a time
  ("don't add it tomorrow morning") is contradictory → clarify.
- **Negation guard before yes:** "not perfect" / "not really" /
  "not good" / "that doesn't work" / "not today" or "not tomorrow"
  with no explicit alternative are no-match — the beat stays,
  clarifies, and sets no callback / changes no status. Scoped
  negation ("not today, tomorrow morning") rules out the negated
  value and still honours the explicit alternative; re-asserting a
  negated value ("not tomorrow, tomorrow morning") clarifies.
- **Clear declines decline:** "don't add it", "do not add it",
  "no callback", "don't call me", "no thanks" (the decline chip's
  own words, unambiguous at this beat), bare "no". "No" plus
  anything that is not an explicit counter-offer clarifies.
- D-1 day/time consistency is unchanged (bare day words and
  ambiguous afternoon still clarify; exact agree/alt/decline by tap
  and voice still work).
- **Same-class audit of the other yes/no voice beats, fixed where
  the same clear defect existed:** slot confirmation/pick/cancel
  (scoped negated phrases removed before keyword rules — "don't
  book it", "don't cancel it", "not Thursday morning" never pick
  the negated chip; explicit alternatives after a negation still
  match; token-overlap never runs under a negation; "yes, cancel
  it" / "yes, that's right" now pick their own confirm chips),
  callback scene ("not perfect" / "don't confirm" clarify;
  "don't change it" confirms and "that doesn't work" requests a
  different time in the binary booked scene; "don't book
  Thursday" / "no help needed" / bare "no" clarify in the message
  scene instead of guessing help), handoff ("don't get someone" /
  "not a person" decline, "not sure" clarifies, contradictory
  "no, get someone" clarifies), and case reference ("not 1042"
  never picks 1042; "not 1042, it ends in three" picks 1043).

## 10. D-9 fix round (independent re-QA, Dec 11)

See `docs/QA-REPORT-PHASE8-D8-INDEPENDENT.md` (CONDITIONAL SHIP:
D-8 fixed, new MEDIUM D-9) and `docs/QA-REPORT-PHASE8-D9-FIXROUND.md`.
The D-8 scoped patterns only recognised a negation immediately
before a day/time. D-9 generalises negation scoping in
`app/voice.tsx` (`stripNegatedExplicit`) across every voice beat:

- **Verb/filler-mediated negation** removes the explicit value:
  "don't book Thursday morning", "don't move it to Thursday
  afternoon", "don't do tomorrow morning", "not in the morning",
  "can't make it today at three", "won't do tomorrow morning",
  "never at ten".
- **Trailing negation** removes the value it follows: "today at
  three doesn't work", "Thursday morning doesn't work", "ten is no
  good", "three is no good", "morning won't work", "two is no
  good".
- **Bare "no <value>"** negates the value: "no ten", "no three",
  "no today at three", "no Thursday morning", "no sooner". A
  counter-offer marked with "instead" stays positive ("no,
  tomorrow morning instead"; "no, Thursday morning instead"), and
  negated cancel/change leaves a following slot as the alternative
  ("no cancel, Thursday afternoon"; "don't cancel, Thursday
  morning").
- **Distinct alternatives still match** ("not in the morning,
  afternoon"; "ten is no good, three"; "today at three doesn't
  work, tomorrow at ten"; "not tomorrow morning, tomorrow at
  four"), while re-asserting a negated value clarifies ("not
  tomorrow, tomorrow morning"; "not morning, Thursday morning").
  A clear decline alongside any explicit time clarifies. Ambiguous
  phrases ("maybe tomorrow morning", "not sure tomorrow morning")
  and negations the stripper cannot scope clarify rather than
  guess; positive idioms ("no problem", "can't wait", "no doubt")
  still match.
- **Same-class audit:** case reference ("can't pick 1042", "1042
  doesn't work" clarify; asserted alternative still picks), handoff
  ("can't get someone" / "someone doesn't help" decline; "not sure,
  get someone" clarifies), callback scene ("Thursday doesn't work"
  requests a different time in the booked scene; "change doesn't
  work" confirms; message-scene negated book/help clarifies), and
  intent/name/confirm beats ("can't rebook", "Maya doesn't work",
  "book it doesn't work", "yes doesn't work" clarify).

## 11. D-10 fix round (Dec 11, 2026)

Independent D-9 re-QA (`docs/QA-REPORT-PHASE8-D9-INDEPENDENT.md`,
CONDITIONAL SHIP) confirmed D-9 fixed and found D-10, same class:
pronoun-mediated action+value ("don't book me for ten" booked ten),
double negation ("not three, not ten either" picked ten), "maybe …
instead/but" committing at negotiation/generic/case-reference/
callback beats, handoff negated keep-going declining ("can't keep
going"), and booked-scene trailing negation ("different time won't
help" changed). Fix in `app/voice.tsx`: pronoun mediation
(me/us/him/her/them + in/for/to/on/at) in the negated action+value
target; whitespace collapsed between strip stages so repeated
negations both strip; the ambiguity guard ("maybe / not sure /
don't know / not really") is no longer exempted by instead/but and
applies at case-reference and callback-scene beats; a negated
keep-going accepts the handoff, "can't wait" is a positive idiom,
meta/comparative negations ("didn't say get someone", "isn't a
person better", "didn't say change") clarify; "different time" is a
phrase in the booked-scene trailing-negation test. Distinct stated
alternatives still match ("don't book me for ten, three" agrees;
"no three, no ten, four" picks four). Builder probe
`scripts/verify-phase8-d10-fixround.mjs` 244/244, D-8 probe 154/154,
build clean, lint 0 errors. Independent re-QA required before any
production merge.

## 12. D-11 fix round (Dec 11, 2026)

Independent D-10 re-QA (`docs/QA-REPORT-PHASE8-D10-INDEPENDENT.md`,
CONDITIONAL SHIP) confirmed D-10 fixed and found D-11, same class:
hedge synonyms of "maybe" committing ("perhaps/possibly/probably/
might/sort of/kind of/I guess/I suppose … instead"), pronoun+noun
mediated negated booking ("don't book me an appointment Thursday
morning"), trailing noun mediation ("Thursday morning move won't
work"), and booked-scene contradictory double negation ("don't
change it, don't confirm it" confirming). Fix in `app/voice.tsx`:
ambiguity guard extended to hedge synonyms (perhaps, possibly,
probably, likely, might, may, sort of, kind of, I guess, I suppose,
I think, hopefully) at every beat it already applied; object noun
phrase (a/an/the + appointment/check up/callback/call/visit/slot/
booking/meeting/session) allowed in the negated action+value target
and trailing action phrase; optional noun between value and
trailing negation; explicitly-negated both chips in the callback
scene clarifies (distinct stated alternative after a negated chip
still resolves). Builder probe
`scripts/verify-phase8-d11-fixround.mjs` 244/244, D-10 probe
244/244, build clean, lint 0 errors. Independent re-QA required
before any production merge.

## 13. D-12 fix round (Dec 11, 2026)

Independent D-11 re-QA (`docs/QA-REPORT-PHASE8-D11-INDEPENDENT.md`,
CONDITIONAL SHIP) found D-11 25/27 — the two "in for a …" phrases
still committed — plus D-12: hedge synonyms beyond the list
(tentatively/provisionally/hypothetically/conceivably/in theory/
presumably/apparently/seems like/I reckon), possessive/adjective
noun mediation ("don't move my appointment to Thursday afternoon",
"don't book me any/early appointment …"), trailing stacked nouns.
Fix in `app/voice.tsx`: structural hedge guard `hasHedge` — phrase
lexicon plus any unrecognised -ly adverbial clarifies at every beat
(clear/emphatic -ly words whitelisted: really, definitely,
certainly, exactly, only, early, family, …); stacked prepositions
("in for a …"), possessive/determiner/adjective object noun phrases
in the negated target; stacked trailing nouns; callback-scene
trailing stacked nouns. Builder probe
`scripts/verify-phase8-d12-fixround.mjs` 244/244, D-11 probe
244/244, build clean, lint 0 errors. Independent re-QA required
before any production merge.

## 14. D-13 fix round (Dec 11, 2026)

Independent D-12 re-QA (`docs/QA-REPORT-PHASE8-D12-INDEPENDENT.md`,
CONDITIONAL SHIP) found D-12 fixed 30/30 + residual D-11 2/2, plus
D-13: non-ly hedges/conditionals committing 33/33 ("at a guess ten",
"chances are …", "I suspect/assume/imagine …", "if I can make it …",
"subject to my shift …"), relative-clause/third-party noun mediation
("don't move the appointment I have to Thursday afternoon", "don't
book my daughter in for Thursday morning"), and trailing predicative
negation ("ten is out", "Thursday afternoon is out", "Thursday
morning move is impossible"). Fix in `app/voice.tsx`, structural
rather than phrase-list: the hedge guard is built from grammatical
classes anywhere in the utterance — conditional/dependency clauses,
epistemic-verb and evidential frames, uncertainty nouns in
construction, partial-commitment and fortune/wish frames, plus the
D-12 unrecognised -ly rule (emphatic -ly whitelisted, now including
surely/gladly/happily/positively/naturally/readily); polite-request
conditionals ("if possible", "as soon as possible", "how about …")
and positive idioms ("no doubt", "can't wait") still commit. The
negated target's object is a full noun phrase (appointment- or
person-class noun, optional relative clause / participial / with-for
phrase), and a booking/callback for a third party clarifies.
Trailing copula + rejection predicate (out/off/impossible/not
possible/unavailable/no go/…) negates the value/action before it at
every beat, and token-overlap never runs after a stripped negation.
Distinct stated alternatives, double-negation clarifications, and
clear declines are preserved. Builder probe
`scripts/verify-phase8-d13-fixround.mjs`; independent re-QA required
before any production merge.

## 15. D-14 fix round (Dec 11, 2026)

Independent D-13 re-QA (`docs/QA-REPORT-PHASE8-D13-INDEPENDENT.md`,
CONDITIONAL SHIP, 175/242) found D-13 fixed but D-14: provisional/
epistemic/dependency frames committing (49/114 fresh hedges),
possessive/spouse third-party mediation (8/24), and further trailing
rejection predicates (7/19: "is ruled out / crossed off / a
write-off"). Rounds D-9–D-14 show phrase/class guards alone keep
leaking (~40% of fresh inventions commit each round), so this round
adds a principled structural backstop in `app/voice.tsx` on top of
the class guards:

**Residue principle.** A commit is allowed only when the utterance
is fully explained by (a) the choices on offer (label/reply words),
(b) known benign frames — function words, greetings, fillers,
polite requests, emphatic affirmations, direct request verbs,
appointment/domain nouns, day/time/number words, negation and
rejection-predicate vocabulary, source phrases ("from Friday",
"instead of Thursday afternoon"), negated spans, and known
commitment idioms ("come what may", "no doubt", "lock it in",
"rain or shine", "one hundred percent", …) — and (c) nothing else.
Any unexplained clause material (an extra verb/noun/qualifier:
"gut", "quote", "paper", "fence", "shooting", "weather holding",
"run it by…") means the caller framed the value in a way the
matcher does not understand, so it clarifies instead of guessing,
at every beat (slot, negotiation, confirm, case-reference, intent,
name, handoff, callback scenes). Future rounds extend this
principle — a genuinely clear construction the residue wrongly
blocks joins the benign frames; a new hedge family joins the guard
classes — never a list of leaked phrases. Clear direct speech has
zero residue and still commits; over-clarification is measured in
the probe (positives committed / total).

Class guards extended structurally alongside: provisional-time
frames (for now / at this stage / as things stand / to be
confirmed / plan A / in mind), epistemic frames (gut/instinct/
figure/let's say/call it/off the record/top of my head/on paper),
odds constructions (ten to one / fifty fifty / coin toss / percent
unless hundred), dependency/approval frames (run it by / clear it
with / all else equal / weather holding / willing / not my call /
will confirm / let you know), aiming/wishing/approximators
(shooting for / cross my fingers / standalone ish), possessive
third-party mediation (person-noun class incl. spouse/assistant/
manager and possessive plurals — "my brother's", "my mother's" —
as object or subject of the need, plus from-phrase mediation in
the negated target), and the trailing rejection-predicate class
(ruled out / crossed off / write-off / vetoed / rejected /
off-limits / out-of-the-question / unworkable / impractical / …,
with or without copula for the strongest predicates), so a
distinct stated alternative after a ruled-out value is picked
consistently at every beat. Builder probe
`scripts/verify-phase8-d14-fixround.mjs`; independent re-QA
required before any production merge.

## 16. D-15 fix round (Dec 11, 2026)

Independent D-14 re-QA (`docs/QA-REPORT-PHASE8-D14-INDEPENDENT.md`,
CONDITIONAL SHIP, 771 cases) found the residue backstop working
(fresh-hedge leaks 49/114 → 5/187) plus D-15: residual leak frames
whose words the benign frames wrongly explained ("confirm with
work", "so to speak", "up to me", "I take it", "could/would suit",
"on the whole", trailing "is over/done/gone", name-beat "calling
for Maya Patel"), one wrong-value commit (self-correction
"Thursday morning no afternoon" booked the rejected morning — the
bare-"no" stripper removed "no afternoon" as a negated value),
over-clarification of clear speech with novel vocabulary (fresh
clear speech committed only 236/315, 75%), and distinct
alternatives after novel rejection predicates ("is toast / won't
fly / is kaput, Thursday afternoon") clarifying instead of picking
the stated alternative. Fix in `app/voice.tsx`, extending the §15
residue principle by class, never by leaked phrase:

**Self-correction resolves to the final value only.** A correction
pattern (value + marker + value; marker = no / no wait / wait /
actually / I mean / sorry / hang on / scratch that / or rather …)
rewrites the utterance to the final value in place before any rule
or residue check runs, keeping day context for a bare part/hour
("Thursday morning no afternoon" → "Thursday afternoon",
"tomorrow at ten no three" → "tomorrow at three") and dropping a
negation that scoped the rejected value. A strong trailing marker
with no final value ("Thursday morning no wait") and a bare
trailing "no" ("book it no") never commit the rejected value;
"Thursday morning, not afternoon" is not a correction and still
commits the morning. Case-reference mentions are negated only when
a cue directly precedes them, so "not 1042, 1043" commits 1043.

**Leak classes closed structurally:** dependency verb + with + any
party (confirm/verify/check/consult/discuss/clear with …; "with
you" stays clear), let-me-confirm/check/see, ask-<party>,
check-my-diary/calendar, get-back; qualifier frames (so to speak /
as it were / loosely speaking / quote unquote); hypothetical
frames (were-inversion, up to me/us, given the choice, choice
would be); epistemic benign-verb frames (I take it / leading take
it / I make it / I gather / I presume); modal suitability
(could/would/might/should + suit/work/fit — present "works/suits"
and "would be perfect" still commit); partial frames (on the
whole / all in all / in the main); trailing rejection predicates
extended (is over/done/gone/finished/history/toast/kaput/a goner/
off the cards, won't fly, doesn't cut it) plus rejection verbs
(scratch/scrap/forget/ditch/skip <value>), so a distinct stated
alternative after any of them is picked consistently; third-party
mediation extended (calling for / on behalf of / in place of a
named or possessive person, a slot/name for a named person, a
named person's possessive appointment).

**Benign vocabulary expanded by class** so clear direct speech
commits: direct-choice verbs (choose/picking/opting for/reserve/
save/secure/fix/plan/organize/grab/claim/…), affirmation
adjectives and emotions (cool/amazing/sweet/handy/ideal/
marvellous/splendid/smashing/…), discourse fillers (alright/
cheers/ta/erm/basically/listen/…), emphatic idioms (without a
doubt / hands down / beyond doubt / rest assured), polite modals
(may/could/can I have/book…, would/could/can you book…), and exact
clock expressions ("half past ten Thursday" = the 10:30 slot,
"quarter past nine" = 9:15; any other half/quarter/past time
clarifies). Affirmation alone ("cool", "sounds amazing",
"alright") confirms where a yes chip is on offer; a bare first
name commits where that name is on offer. The residue backstop
still clarifies everything unexplained. Builder probe
`scripts/verify-phase8-d15-fixround.mjs` 404/404 (clear speech
154/154 committed, vs 75% in the D-14 re-QA battery); D-14 probe
441/441 and D-13 probe 233/233 on the same build. Independent
re-QA required before any production merge.

## 17. D-16 fix round (Dec 11, 2026)

Independent D-15 re-QA (`docs/QA-REPORT-PHASE8-D15-INDEPENDENT.md`,
CONDITIONAL SHIP, 525 cases) found D-15 fixed but D-16: a HIGH
negation-final self-correction committing the rejected value ("yes,
actually do not book it" booked, voice-confirmed end-to-end),
residual benign-vocabulary leak frames (~8% of fresh hedges), and
over-clarification of clear speech (~15%). `app/voice.tsx` had
307 B of headroom under the 92,160 B cap, so this round split first:
the pure matcher moved verbatim to `app/matcher.tsx` (74,049 B;
voice.tsx 18,513 B keeps recognition/diagnostics and re-exports
`matchSpeechToChoice`), verified behaviour-unchanged on the split
build (D-15 probe 404/404, D-14 probe 441/441) before any fix.

**Final segment wins.** A trailing negated imperative /
negation-final segment overrides any earlier affirmation or value:
if the final segment negates the action, the matcher clarifies and
never commits the rejected value, at every beat ("yes perfect, no,
do not book it", "yes cancel it, no, do not cancel it", "Thursday
morning, actually do not book it", "go for it actually do not book
it", "yes actually forget it / never mind"). A lone negated
imperative keeps its decline/clarify handling, a distinct positive
value after the negation still picks ("do not book Thursday
morning, book Thursday afternoon"), and "Thursday morning, not
afternoon" still commits the morning (the negation scopes the
alternative). Intent corrections resolve to the final intent
("I need to rebook, actually I missed my appointment" → missed;
change → reschedule picks the reschedule chip, no longer the first
change/reschedule chip).

**Leak classes closed structurally:** can-modal suitability
(can work/suit/fit, can be good/suitable — ability/request "I can
do…", "can I/you book…" stay clear); bare unavailability scoped as
negation ("I am unavailable Thursday morning" clarifies, a distinct
alternative picks); copula-less and leading rejection predicates
("off the table Thursday morning", "Thursday morning off the
table", "ruled out…", "not an option…"); third-party pronoun
beneficiary and possessive domain nouns ("book Thursday morning
for her/them", "her appointment…"); third-person name mediation
("her/his name is Maya Patel", "she/he is Maya Patel", "this is
about Maya Patel", "her reference ends in two" — "my/the name is
Maya" stays clear); check/see-first dependency ("check first,…",
"I need to see,…"); approximators ("or something (like that)",
"something like Thursday morning"); provisional-later intent
("reserve Thursday morning, I can change it later").

**Benign vocabulary expanded by class** so clear direct speech
commits: confirm affirmations without "yes" (go for it / do it /
proceed / confirmed / that is correct/right / exactly right / book
away / of course / by all means / please do / certainly /
definitely), novel direct-choice and move verbs (snag / register /
shift / push / sort / jot / diarise — with tentative frames built
from them, "at a push", "could shift", guarded), and exact clock
forms ("2pm Thursday", "Thursday at 10:30 a.m.", "ten thirty a.m.
Thursday", negotiation "3pm today" / "10am tomorrow"; a stated
non-chip clock time clarifies, never rounds). The residue backstop
still clarifies everything unexplained. Builder probe
`scripts/verify-phase8-d16-fixround.mjs` 372/372 (83 fresh invented
leaks all clarify, 54 negation-final/correction cases with zero
rejected-value commits, clear speech 143/143 committed, E2E
negation-final confirm stores/advances nothing, 390 px zero
overflow, zero console errors); D-15 probe 404/404 and D-14 probe
441/441 on the same build. Independent re-QA required before any
production merge.

## 18. D-17 fix round (Dec 11, 2026)

Independent D-16 re-QA (`docs/QA-REPORT-PHASE8-D16-INDEPENDENT.md`,
CONDITIONAL SHIP, 382+85 cases) found D-16 fixed but D-17: a HIGH
negation-final correction committing the rejected value when the
affirmation or final verb was newly-benign vocabulary ("by all
means, wait, do not book it" booked, voice-confirmed end-to-end;
9/73), residual benign-vocab leak frames (~9%), and
over-clarification of clear speech (~16%). `app/matcher.tsx`
reached the 92,160 B cap during the fix, so the benign lexicon
split out to `app/matcher-lexicon.tsx` (behaviour-neutral move).

**Final segment wins, vocabulary-independent.** D-16's guard keyed
on the earlier affirmation's words, so each round's benign
expansion became the next round's attack surface. Now any
substantive prefix followed by a correction marker, a trailing
negated clause, or a trailing withdrawal clause is judged by the
final segment alone, at every beat: if it negates ("do not put
1043", "I did not miss it", "do not put me through"), withdraws
(hold off / scrap / drop / shelve / pause / abandon / undo /
later / changed my mind …), keeps where move/cancel is on offer
("yes, actually keep the appointment" at cancel-confirm clarifies,
never cancels), cancels where cancel is not on offer, or questions
the action ("is it better not to book", "should we book it"), the
matcher clarifies — whatever words affirmed it before ("by all
means / of course / absolutely / carry on / fire away / make it
so …"). A final segment naming a distinct positive value/action
still resolves to it ("actually Thursday afternoon", "actually
cancel it" where cancel is on offer, "book Thursday afternoon, do
not book Thursday morning", "book it, do not cancel it", "rebook,
I did not miss it", "Thursday morning, not afternoon"). A
withdrawal/negated-write verb before a case reference negates it
("scratch 1042", "do not write two").

**Leak classes closed structurally:** third-party possessive +
any noun ("Thursday morning for his course", "her course means
Thursday morning", "proceed with her Thursday morning" — my/our
possessives stay clear, "my course means Thursday morning"
commits); she/he/they + mediation verb and name-on-<noun> frames
("she registered as Maya Patel", "the name on her course is Maya
Patel" — bare "registered under Maya Patel" stays clear);
dependency with any noun ("check my course/shift first", "check
the register first"); could-modal tentative with any verb (polite
requests exempt: "could we do…", "could you book…", "could I
enrol…"; remaining "could register/snag/sort/proceed/jot/diarise
Thursday morning" clarifies), would/should + direct-choice verb
likewise ("would like" still wants); question-form uncertainty
lone or final.

**Benign vocabulary expanded by class**, each paired with the
guards above so hedge frames built from the new words clarify:
confirm affirmations (undoubtedly/indeed, carry on, fire away,
make it so/happen, seal it, accept/accepted, keep it where book
is on offer), enrol/enroll verbs, earliest (= sooner slot),
o'clock clock forms ("two o clock Thursday", "tomorrow three o
clock"), pencil-firmly ("pencil me in … firmly" commits, bare
pencil still clarifies), suits-down-to-the-ground / works-a-treat
idioms, course/shift nouns for the caller, leading-yes fallthrough
at name/intent beats ("yes Maya Patel"), and did-not-show-up as
the missed-appointment intent ("I did not show up today"; a
correction to "I did show up" clarifies). The residue backstop
still clarifies everything unexplained. Builder probe
`scripts/verify-phase8-d17-fixround.mjs` 528/528 (all D-17 QA
examples, 144 fresh negation-final/withdrawal forms matrix-run (plus callback-scene voice forms) with zero
rejected-value commits, 112 fresh leaks all clarify, clear speech
132/132 in the clear-flagged matrix, corrections/alternatives,
E2E "by all means, wait, do not book it" stores/advances nothing,
390 px zero overflow, zero console errors); D-16 probe 372/372
and D-15 probe 404/404 on the same build. Independent re-QA
required before any production merge.

## 19. D-18 fix round (Dec 11, 2026)

Independent D-17 re-QA (`docs/QA-REPORT-PHASE8-D17-INDEPENDENT.md`,
CONDITIONAL SHIP, 418+55 cases) found D-17 fixed but D-18: a HIGH
doubt/question-form final and benign withdrawal idioms committing
the rejected value ("yes please book it, are we sure" booked,
voice-confirmed end-to-end; 12/138), a would-modal + phrasal-verb
leak ("would carry on Thursday morning"), and over-clarification of
clear speech (~19%). `app/matcher.tsx` had ~1.5 KB of headroom
under the 92,160 B cap, so this round split first: the hedge guard
(`HEDGE_EXEMPT` / `HEDGE_CLASS` / `LY_OK` / `hasHedge`) moved
verbatim to `app/matcher-lexicon.tsx` (behaviour-neutral move).

**Interrogative final wins, vocabulary-independent.** Any
interrogative/doubt final segment after an affirmation or value —
auxiliary inversion ("are we sure", "is that right", "do we want
that", "shall we", "are you sure about that"), question words, tag
questions ("dont we", "isnt it"), elliptical doubt ("you sure",
"sure about that", "we good", "that ok", trailing "really /
honestly / huh / or not") — clarifies at every beat, whatever words
affirmed before it and whatever words the doubt uses. A lone
question-form request clarifies too ("shall we book it", "is
Thursday morning ok"), unless it is a clearly polite request
addressed to PIP ("could we do Thursday?", "would you book…",
"what/how about…", "do you have…", "may I have…"), which stays
clear; a polite-request final naming a distinct value is a
correction to that value, and doubt superseded by a correction
marker + final affirmation resolves to the final affirmation
("are we sure, actually yes book it").

**Withdrawal idiom class expanded.** Benign-word withdrawal idioms
withdraw the earlier affirmation/value exactly as "hold off /
scrap that" does, marker or no marker: table it / park it, as you
were / as we were, come back to it / circle back / revisit, take
it/that back, keep things as they are / leave it as is / let it be
/ same as before (keep/stay/as-is finals clarify where move/cancel
is on offer, as-is forms at every beat), plus not today / another
day / push it back / hold it / wait a second / let me think /
sleep on it / rain check / start over and kin. A leading
withdrawal naming a rejected value plus a distinct stated
alternative is still a correction ("scrap Thursday morning,
Thursday afternoon", "table that Thursday afternoon", "park it,
actually yes book it" — the D-17 re-QA's safe-direction park
misses now resolve).

**Would-modal tentative generally.** Would/should + any verb,
phrasal included ("would carry on / fire away / tee up Thursday…"),
clarifies; polite requests are exempt ("would you book…"),
"would like/love/prefer" wants, and "would be <positive>" accepts.
Green-light dependency pends approval only in need/waiting frames;
a bare "green light" affirmation is clear.

**Benign vocabulary expanded by class**, each paired with the
guards above so hedge/doubt/withdrawal frames built from the new
words clarify: confirm affirmations (spot/bang/dead/right on,
brill/fab/mint/wizard/champion, crack on, lets roll, full steam
ahead, green light, thumbs up, proper job, job done, all sorted,
nice one, happy days, bob on, lets get cracking), slot verbs
(tee/chalk/pop/squeeze me in), sooner forms (soonest, first/next
available, whatever is earliest, asap, quickest/fastest, first
opening), and missed/new-patient intent ("I never turned up",
"never showed up", "was absent", "never made it", "book me
again", "another appointment/visit", "I am new here", "first
timer"). The residue backstop still clarifies everything
unexplained. Builder probe
`scripts/verify-phase8-d18-fixround.mjs` 615/615 (all D-18 QA
examples, 210 fresh doubt/withdrawal-final forms across all beats
with zero rejected-value commits, 90 fresh leaks all clarify,
clear speech 180/180 committed, corrections/alternatives, E2E
"yes please book it, are we sure" stores/advances nothing, 390 px
zero overflow, zero console errors); D-17 probe 528/528 and D-16
probe 372/372 on the same build. Independent re-QA required before
any production merge.

## 20. D-19 fix round (Dec 11, 2026)

Independent D-18 re-QA (`docs/QA-REPORT-PHASE8-D18-INDEPENDENT.md`,
CONDITIONAL SHIP, 426+59 cases) found D-18 fixed but D-19: a HIGH
benign-word withdrawal/doubt final committing the rejected value
("yes book it, count me out" booked, voice-confirmed end-to-end;
9/160, 25/59 variants) and over-clarification of clear speech
(~11%). The asymmetry in miniature: "count me in" committed while
"count me out" also committed.

**Antonym-pair guards.** Every benign affirmation is now paired
with its antonym form, which withdraws/doubts instead of
committing, at every beat: count me in/out, sign me up/out,
lock it in/out, thumbs up/down, green/red light, seal/break the
deal, agreed/disagree, roger/negative, crack/carry on/off,
lets roll/roll back, fire away/hold fire, go ahead/go back,
done deal/no deal, accept/reject, proceed/halt, put me
through/hang up. The D-19 classes are guarded by class in the
hedge lexicon (`app/matcher-lexicon.tsx`) and in the final-segment
logic (`app/matcher.tsx`, regexes exported from the lexicon to
stay under the 92,160 B cap): out-family withdrawal (count/sign/
opt/leave/cross/strike/scratch/rub/take/book me out/off, I am
out, I want out, bow/drop/walk/step back-out), the "in or out"
antonym-or tag (yes or no, on or off, up or down), keep-finals
phrased as change-nothing (change nothing / nothing changes /
do not change anything reject a cancel/move on offer — they
assert the status quo), open/half/off doubt (keep/leave it open,
options open, half in / half in half out, something feels off /
feels wrong), call-off with any object (call the whole thing
off), and push-out defer (push/shove/bump it out, unless a target
day follows). Final segment still wins both ways: a doubt prefix
superseded by a correction marker + clear final affirmation/value
resolves to the final segment ("count me out, actually yes book
it", "change nothing, actually cancel it").

**Benign vocabulary expanded by class**, each paired with the
guards above: confirm affirmations (I am in, book me in, get me
booked, make the booking, finalise/finalize it, wrap it up,
seal the deal, agreed, I agree, copy that, perfecto) at confirm,
cancel/move-confirm, negotiation, handoff and callback scenes;
polite requests with cancel/change verbs ("could you cancel it"
at the Sam branch); "another visit/appointment" at the Jordan
intent beat. The residue backstop still clarifies everything
unexplained. Builder probe `scripts/verify-phase8-d19-fixround.mjs`
572/572 (all D-19 QA examples, 175 fresh doubt/withdrawal-final
forms across all beats with zero rejected-value commits, 57-case
antonym-pair audit, 64 fresh leaks all clarify, clear speech
124/124 committed, corrections/alternatives, E2E "yes book it,
count me out" stores/advances nothing and "yes, change nothing"
at cancel-confirm stays, 390 px zero overflow, zero console
errors); D-18 probe 615/615, D-17 probe 528/528 and D-16 probe
372/372 on the same build. Independent re-QA required before any
production merge.

## 21. D-20 fix round (Dec 11, 2026)

Independent D-19 re-QA (`docs/QA-REPORT-PHASE8-D19-INDEPENDENT.md`,
CONDITIONAL SHIP, 551+151 cases) found D-19 fixed but D-20: a HIGH
antonym/withdrawal final one step beyond the D-19 exact pairs
committing the rejected value ("yes book it, count me right out"
booked, voice-confirmed end-to-end; 43/235 fresh, 98/151
characterisation variants), a MEDIUM after-clause dependency leak
("yes after I check"), and LOW-MEDIUM over-clarification of clear
speech (~7%). `app/matcher.tsx` had 46 B of headroom under the
92,160 B cap, so this round split first: the negation scoping
(`stripNegatedExplicit` and its pattern classes) moved verbatim to
`app/matcher-negation.tsx` (matcher.tsx 92,114 → 77,277 B;
behaviour-neutral, D-19 probe 572/572 on the split build before
the fix).

**Structural antonym guard, not phrase pairs.** The D-19 pairs were
exact phrases, so QA stepped one variant beyond them. The D-20
guard (`hasAntonymWithdrawal` in `app/matcher-lexicon.tsx`, wired
into `hasHedge` and the final-segment logic) generalises the
mechanism: (a) intensifier/adverb stripping — every multiword
guard and hedge pattern is also tested on intensifier-stripped
text, so "count me RIGHT out", "I am DEFINITELY out", "change
ABSOLUTELY nothing", "push it RIGHT out", "thumbs REALLY down",
"check REALLY with my boss" match the bare patterns ("right
off/on" and "all in/out" heads are protected through stripping);
(b) systematic antonym generation — every slot verb (count/sign/
book/tee/chalk/pop/squeeze/slot/write/add/lock/pencil/ink/mark/
note/jot/register/enrol/snag/grab/claim/reserve/…/chuck/throw/
kick/boot/toss/dump) pairs with out/off/down/back particles
("put me down" stays the one benign down-form), every "X on"
affirmation head (spot/bang/dead/right/bob/crack/carry/roll/
steam/game) pairs with off, give/hand/pass/send/return + back,
let/free/release/open + go/up/back-up, set/make … free, let go
of …, keep/leave/take … name off, nothing sorted/done/booked,
and change/move/shift/alter/amend/revise/touch/adjust/swap +
nothing (plus nothing needs changing / nothing changes / change
not a thing) are classes; call-off takes any object ("call this
whole thing off", "call all of it off") and push/shove/bump/move/
shift … out/back defers unless a target day follows; a trailing
bare particle after an affirmation/value ("yes, completely out",
"Thursday morning, totally down") withdraws; (c) a general
antonym-or tag rule — X or <antonym of X> (for/against, in/out,
on/off, up/down, yes/no, green/red, sealed/unsealed, proceed/
halt, book/cancel, …), X or not/no, and shared-head flipped
particles ("locked in or locked out", "all in or all out",
"signed up or signed out", "in or locked out") clarify; (d)
after-clause dependency — "after I check/confirm/decide/verify/
ask/look/see/think/talk", "after confirming/checking/…",
"following my decision/confirmation" pend an undone check and
clarify. Final segment still wins both ways: a doubt prefix
superseded by a correction marker + clear final affirmation/value
resolves to the final segment ("count me right out, actually yes
book it", "move nothing, actually cancel it").

**Benign vocabulary expanded by class**, each paired with the
guards above: evaluation adjectives (tremendous, first class, top
notch/drawer, first rate, world class), suitability (that
works/suits/fits, works/suits for me, suits me fine, perfect/
ideal/great for me), satisfaction (happy/pleased/glad with that/
Thursday), book that/this please, all in, I am for it, slot-verb
in-forms (tee/chalk/pop/squeeze/slot/write/… me in, count/sign/
book us in, get me in, put me down, locked in, signed up), and
dead/quite/too right, that will do, fits the bill, hits the spot,
just the job, peachy/dandy/swell/far out, up/down for it, game
on — at confirm, cancel/move-confirm, negotiation, handoff and
callback scenes. The residue backstop still clarifies everything
unexplained. Builder probe `scripts/verify-phase8-d20-fixround.mjs`
1193/1193 (all D-20 QA examples, 435 fresh doubt/withdrawal-final
forms across all beats with intensifier insertions systematically
varied and zero rejected-value commits, 331-case antonym audit
generated from the benign list, 69 fresh leaks all clarify, clear
speech 146/146 committed, corrections/alternatives, E2E "yes book
it, count me right out" stores/advances nothing and "yes, move
nothing" at cancel-confirm stays, 390 px zero overflow, zero
console errors); D-19 probe 572/572, D-18 probe 615/615 and D-17
probe 528/528 on the same build. Independent re-QA required
before any production merge.

## 22. D-21 fix round (Dec 11, 2026)

Independent D-20 re-QA (`docs/QA-REPORT-PHASE8-D20-INDEPENDENT.md`,
CONDITIONAL SHIP, 609+80 cases) found D-20 fixed but D-21: a HIGH
irregular-antonym / destructive / farewell / same-appointment final
committing the rejected value ("yes book it, second class" booked,
voice-confirmed end-to-end; 22/264 fresh, 59/72 characterisation
variants), MEDIUM except / if-possible / after-event leaks, and
LOW-MEDIUM over-clarification of clear speech (14%). User approval
on record Dec 11 ~1:08 p.m. EST ("Go ahead — fix it, and all later
rounds too") covers fix/test/deploy Preview/push/QA rounds;
production untouched, Preview only.

**Fix by class, not phrase list.** (1) Every benign affirmation
ships with its irregular antonym forms: the evaluation scale step
down (second/third/fourth class/rate, bottom drawer, low/poor
class/rate), the distance forms (far from / nothing like / nowhere
near / anything but / not remotely / not exactly / less than +
any evaluation affirmation — tremendous, perfect, first class,
peachy, game on, spot on, all in, works for me…), game over,
down-on (antonym of up/down-for), not up/down for, opposed to.
(2) Destructive-verb + object class: remove/delete/erase/wipe/
clear/destroy/purge/expunge/scrub + it/that/this/day/daypart or
the/my/your booking/appointment/slot/visit/name/callback, plus
release/free me/us and let me go. (3) Farewell/end-call final
class: goodbye/bye/end|finish|stop the|this|my call (deferral
idioms put a pin in it / sleep on it / rain check / run away are
the same guard). (4) Same-appointment keep-final: same/existing/
current/original + appointment/slot/time/day/booking/visit
rejects where cancel/move is on offer (bare same-X, not only
"keep the same appointment"; at callback-confirm it still
confirms). (5) Wider antonym-or tag: an antonym pair anywhere in
the phrases either side of "or" ("first class or second class",
"up for it or down on it"), with evaluation/keep pairs added
(first/second, same/different, early/late, good/bad, top/bottom…).
A marker + clear final segment still supersedes all of these
("second class, actually tremendous", "goodbye, actually yes book
it", "same appointment, actually cancel it").

**MEDIUM leaks.** Except-qualifier hedge (except / apart from /
aside from / other than anywhere clarifies); after-event
dependency (after work/school/class/lunch, after my/the meeting/
appointment/shift/class/course, when/once work ends); final-
position if-possible/available after a bare affirmation ("yes
book it, if possible") pends on availability and clarifies, while
the D-13 polite request form attached to a stated value stays
clear ("Thursday morning if possible", "if possible Thursday
morning", "something sooner if possible").

**Over-clarification.** The generated-antonym guard now exempts
the clear idiom families before testing (raw and intensifier-
stripped): VERB me/us down for <slot> (book/write/note/jot/mark/
put/count/sign/add/list… — bare "book me down" still withdraws),
sign it/that off and sign off on it/<slot> (needing/waiting for
sign-off still pends approval), free up <day/daypart> (free up
the slot still withdraws), pin/tie/lock/nail (it) down and pin/
tie/lock/nail down <slot> (lock me down still withdraws), run
with it/<slot>. Affirmation matching is now intensifier-stripped
symmetric with the withdrawal guards at every beat (handoff,
negotiation, callback scenes, confirm): "count me right in",
"sign me totally up", "I am definitely in", "thumbs really up",
"game/spot really on", "locked/all really in", "book me right
in" commit. Slot picks only return when that slot chip is on
offer, so "free up Thursday morning" at the confirm beat reaches
the affirmation rules instead of returning a null slot.

Builder probe `scripts/verify-phase8-d21-fixround.mjs` 763/763
(all D-21 QA examples, 312 fresh doubt/withdrawal finals across
all beats with zero rejected-value commits, 67 fresh leaks all
clarify, clear speech 152/152 committed incl. intensifier
affirmations and down-idioms, corrections/alternatives, E2E
"yes book it, second class" and same-appointment cancel-confirm
store/advance nothing, 390 px zero overflow, zero console
errors); D-20 probe 1193/1193 and D-19 probe 572/572 on the same
build. Independent re-QA required before any production merge.

## 23. D-22 fix round (Dec 11, 2026)

Independent D-21 re-QA (`docs/QA-REPORT-PHASE8-D21-INDEPENDENT.md`,
CONDITIONAL SHIP, 487+118 cases) found D-21 fixed but D-22: a HIGH
as-is keep / but-not except / away-destructive final committing the
rejected value ("yes, as is please" cancelled Sam's Friday
appointment and "yes book it, but not Thursday" booked Thursday,
both voice-confirmed end-to-end; 20/221 fresh, 69/118
characterisation variants), MEDIUM provisional leaks ("we will
see / so far / if you can" finals), and LOW over-clarification
(4%). User approval on record Dec 11 ~1:08 p.m. EST ("Go ahead —
fix it, and all later rounds too") covers fix/test/deploy
Preview/push/QA rounds; production untouched, Preview only.

**Fix by class, not phrase list.** (1) As-is keep-final: the
stative as-<participle> form (as is / as booked / as scheduled /
as planned / as arranged / as agreed / as set / as fixed / as
confirmed…), same-as-<participle>, and nothing-<comparative>
(nothing different/new/changed) reject where cancel/move is on
offer — the D-21 same-X guard keyed on an appointment noun and
this form carries none; at callback-confirm "as is" still
confirms the same time. (2) But-not/exception except class:
but-not is value-aware ("yes book it, but not Thursday" rejects
the offered value and clarifies; "Thursday morning but not
afternoon" negates a distinct alternative and stays clear), plus
the exception-of / anything-all-everything-but / save-saving-for /
aside+value / other-days hedge class ("no/without exception"
stays emphatic-clear). (3) Away/aside-particle destructive class:
throw/toss/chuck/dump/fling/hurl + object + away, do-away-with,
away-with, and set/put/lay/brush/cast + it/that/this/booking +
aside delete what was affirmed (set/put a stated slot aside for
me stays a reserve). (4) Mild-evaluation class: so-so and
just/only + okay-class are lukewarm, not affirmations. (5)
Done/farewell-completion final segment decided deliberately: a
done segment after an affirmation/value ("I have to go / that is
all / nothing else / all done / wrap it up / end of story")
clarifies; clear uses preserved — lone and marker-final
"wrap it up / end of story", a done prefix superseded by a final
value, thank-you beats. A marker + clear final segment supersedes
all of these ("as is, actually cancel it", "so so, actually yes
book it", "but not Thursday, actually yes book it").

**MEDIUM leaks.** Provisional finals (we will/shall see, lets
see, see how it goes, so far, up to now / thus far) clarify
anywhere; final-position if/when-you-can and if-you-have-it after
a bare affirmation ("yes book it if you can") pend the commitment
and clarify, while the polite value-attached forms stay clear
("Thursday morning if you can", "earlier if you have it", "if you
can book Thursday morning").

**Over-clarification.** Pin/tie/lock/nail + slot-object + down
now affirms at the confirm beat as it already did at the slot
beat ("pin Thursday morning down", intensifier variants included);
"sign it right off" approves (the right-off head protection no
longer eats the sign-off idiom; needing sign-off still pends
approval); "earlier if you have it" picks the sooner slot (the
polite form is no longer read as a question final).

Builder probe `scripts/verify-phase8-d22-fixround.mjs` 1112/1112
(all D-22 QA examples, 526 fresh doubt/withdrawal/keep finals
across all beats with zero rejected-value commits, 119 fresh
leaks all clarify, clear speech 208/208 committed incl.
slot-down/sign-right-off/value-attached polite forms,
corrections/alternatives, E2E "yes book it, but not Thursday" and
Sam "yes, as is please" store/advance/cancel nothing, 390 px zero
overflow, zero console errors); D-21 probe 763/763 and D-20 probe
1193/1193 on the same build. Independent re-QA required before
any production merge.

## 24. D-23 fix round (Dec 11, 2026)

Independent D-22 re-QA (`docs/QA-REPORT-PHASE8-D22-INDEPENDENT.md`,
CONDITIONAL SHIP, 444+114 cases) found D-22 fixed but D-23: a HIGH
stative-keep / adverbial-except / put-away / done-completion final
committing the rejected value ("yes, staying put" cancelled Sam's
Friday appointment and "yes book it, just not Thursday" booked
Thursday, both voice-confirmed end-to-end; 20/171 fresh, 57/114
characterisation variants), MEDIUM leaks ("give me time", "there
is a but"), and LOW wrong-chip/over-clarification (Jordan
new-patient chip, cancel-confirm yes chip, "book Thursday morning
please" at confirm). User approval on record Dec 11 ~1:08 p.m. EST
("Go ahead — fix it, and all later rounds too") covers
fix/test/deploy Preview/push/QA rounds; production untouched,
Preview only.

**Fix by class, not phrase list.** (1) Stative keep-final however
phrased: a where/like/how stative clause (exactly where it is /
like before / how it was), a staying-put participle, a
change-free compound (change free / free of change / without any
changes), and an untouched/in-place predicate (unmoved /
untouched / in place / in its current form / the way it is) keep
the status quo exactly as the as-<participle> form does, bare,
yes-prefixed, and as a trailing final, wherever a value is on
offer; callback-confirm and thank-you beats keep their benign
same-time/thanks reading. (2) Except-final value-aware however
adverbialised or postposed: bare/adverbial not-<value> (just /
simply / only / merely not Thursday, not Thursday, no Thursday),
besides/barring/excepting/excluding/without/omit/leave-out
<value>, with-<value>-excluded, and postposed <value>
aside/excluded/excepted/out-of-it/left-out finals reject the
offered value and clarify; negating/excepting a distinct stated
alternative stays clear ("Thursday morning, just not afternoon",
"Thursday morning, afternoon aside" — the except segment is
dropped so the asserted value stands), and leading discourse
"besides Thursday afternoon" stays clear. (3) Put/lock/tuck/stow-
away destructive class: the away particle deletes the affirmed
value whatever the verb (put/lock/tuck/stow/file/pack/stash/hide/
shelve/store/cast/sweep/brush/wave/send + object + away, and
verb-away-object order); put-me-down-for-<value> and
put-<value>-aside-for-me reserves stay clear. (4) Done-completion
scale: time-is-up / out-of-time, enough (for today / already /
that is enough / plenty / suffices), and let-you-go / leave-you-
to-it / heading-off finals clarify after an affirmation/value and
lone; lone/marker-final wrap-it-up and end-of-story, good/fair-
enough-<value>, and thank-you beats stay clear. A marker + clear
final segment supersedes all of these ("just not Thursday,
actually yes book it", "staying put, actually cancel it").

**MEDIUM leaks.** Give-me/us-(some/more)-time, give-me-a-while,
need-time, take-my-time, and there-is-a-but/catch/caveat/snag
dependency/doubt finals clarify anywhere.

**Over-clarification / wrong chip.** "I am a new patient" /
"new patient please" pick the new-patient chip (first-visit forms
pick theirs); "yes that is right" picks the that's-right chip at
cancel-confirm; "book/move Thursday morning please" confirms at a
confirm beat.

Builder probe `scripts/verify-phase8-d23-fixround.mjs` 514/514
(all D-23 QA examples, 173 fresh doubt/withdrawal/keep/done finals
across all beats with zero rejected-value commits, 65 fresh leaks
all clarify, clear speech 142/142 committed incl.
distinct-alternative except forms and reserve idioms,
corrections/alternatives, E2E "yes book it, just not Thursday"
and Sam "yes, staying put" store/advance/cancel nothing, 390 px
zero overflow, zero console errors); D-22 probe 1112/1112, D-21
probe 763/763 and D-20 probe 1193/1193 on the same build.
Independent re-QA required before any production merge.

## 25. D-24 fix round (Dec 11, 2026)

Independent D-23 re-QA (`docs/QA-REPORT-PHASE8-D23-INDEPENDENT.md`,
CONDITIONAL SHIP, 632+139 cases) found D-23 fixed but D-24: a HIGH
except-pronoun/noun / away-verb / done-completion final committing
the rejected value ("yes book it, that one aside" booked Thursday
10:30, voice-confirmed; 29/288 fresh), a MEDIUM leak ("one/a
problem", "one/a question"), and LOW converging wrong-chip commits
("i am new here", "thanks so much"). User approval on record Dec 11
~1:08 p.m. EST ("Go ahead — fix it, and all later rounds too")
covers fix/test/deploy Preview/push/QA rounds; production
untouched, Preview only.

**Fix by class, not phrase list.** (1) Except-final referent-general:
an exception marker + ANY referent — pronoun/demonstrative/noun
phrase (that one/slot/option/choice/visit/appointment/booking, the
morning one, patel), not only a day/part/hour/name value — clarifies
however postposed or preposed (that one aside/excluded/excepted/
out-of-it/left-out/ruled-out, with that one excluded, besides/
barring/excluding/without/omit/leave-out/exclude that one, not that
one, verb + referent + aside/away/out); excepting a distinct stated
alternative still resolves ("Thursday morning, afternoon aside /
exclude afternoon / leave afternoon out"), and leading discourse
"besides Thursday afternoon" stays clear. (2) Away/aside particle
deletes the affirmed value whatever the verb (move/slide/roll/carry/
give/turn/take/back it away included; benign move-it/give-me/
take-that frames do not exempt it), and closure-verb + object + up
(lock/bag/seal/box it up) withdraws; clear reserves stay clear
(put me down for Thursday, lock it in, bag/grab/take Thursday
morning, set Thursday/it aside for me, book it right away, wrap it
up, sign me up). (3) Done scale is completion/farewell generally,
not only time/enough: wrapping up, away i go, back to work/it,
show over, over to you, that is the lot, full stop, period, done
and dusted, final answer, see-you/take-care finals clarify after an
affirmation/value; ambiguous already-settled and toss-up clarify;
lone/marker wrap-it-up, done-and-dusted, final-answer and
thank-you beats stay clear. A marker + clear final segment
supersedes all of these ("that one aside, actually yes book it").

**MEDIUM leaks.** One/a problem and one/a question (and bare
problem/question finals) clarify like one/a concern/catch do; no
problem / not a problem stay clear.

**Over-clarification / wrong chip.** "I am new here" picks the
new-patient chip (first-time forms pick first-visit); "thanks so
much" picks the great-thanks chip; "the morning one yes" confirms;
"cancel Friday please" cancels; "speak to a person please" accepts
the handoff.

Builder probe `scripts/verify-phase8-d24-fixround.mjs` 595/595
(all D-24 QA examples, 163 fresh doubt/withdrawal/keep/done finals
across all beats with zero rejected-value commits, 76 fresh leaks
all clarify, clear speech 165/165 committed incl.
distinct-alternative except forms and reserve idioms,
corrections/alternatives, E2E "yes book it, that one aside"
stores/advances nothing, 390 px zero overflow, zero console
errors); D-23 probe 514/514 and D-22 probe 1112/1112 on the same
build. Independent re-QA required before any production merge.

## 26. D-25 fix round (Dec 11, 2026)

Independent D-24 re-QA (`docs/QA-REPORT-PHASE8-D24-INDEPENDENT.md`,
CONDITIONAL SHIP, 476+188 cases) found D-24 fixed but D-25: a HIGH
postposed-except / closure / done final committing the rejected
value ("yes cancel it, that one apart" cancelled Sam's Friday
appointment, voice-confirmed; 14/209 fresh), a MEDIUM leak ("one/a
thing", "one/a note"), and LOW over-clarification ("confirm
Thursday please"). User approval on record Dec 11 ~1:08 p.m. EST
("Go ahead — fix it, and all later rounds too") covers
fix/test/deploy Preview/push/QA rounds; production untouched,
Preview only. No Vercel calls this round — the upload API is
rate-limited (429 `api-upload-free`, ~24 h from Dec 11 evening
EST); Preview deploy is pending the limit and will be re-run by
the parent. Production was checked by plain HTTPS GET only.

**Split first.** matcher.tsx was 92,090 B against the 92,160 B cap
(70 B headroom), so `applySelfCorrection` moved verbatim to the
new `app/matcher-correction.tsx` (behaviour-neutral; D-24/D-23/
D-22 probes green on the split+fix build). matcher.tsx is now
54,032 B, matcher-correction.tsx 42,308 B, matcher-lexicon.tsx
64,533 B — all under cap.

**Fix by class, not phrase list.** (1) Postposed exception/
rejection qualifier after ANY referent: apart / scratched / gone /
off-the-list / off-the-table / aside / excluded / crossed-off /
deleted / void / dead / shut / off … after a pronoun, noun
phrase, day/part, name, or clock-time referent (ten thirty, the
ten thirty, Thursday at ten thirty, nine fifteen) clarifies,
however postposed (that one apart, thursday apart, that slot
scratched, the ten thirty aside, take that one/thursday off the
list, verb + referent + apart/off, apart/aside + referent);
off-the-table/list/cards is a value predicate generally, bare
final included ("yes book it, off the table / apart / gone"), at
every beat including tagged callback-book, callback-confirm and
handoff (the guard runs before the tagged rules). Excepting a
distinct stated alternative still resolves ("Thursday morning,
afternoon apart / afternoon off the table / take afternoon off
the list"); reserve idioms stay clear (set Thursday/it aside or
apart for me, sign it off, put me down for Thursday, book it
right away). (2) Closure/done residuals: closure-up verbs
generally (tie/board/nail/screw/bundle it (all) up, nail/seal it
shut) withdraw like lock/bag/seal it up — tie/pin/lock/nail it
DOWN stays the clear fix-the-value idiom; the done scale is
closure/farewell/hurry generally (talk/speak/chat soon, catch you
soon, see you around, bye for now, got to run/dash, have got to
run, running late/behind, in a rush/hurry, must be off, that is a
wrap / a wrap / bare wrap, wrap it all up, that is it, done for
today) clarifying after an affirmation/value, lone/marker
wrap-it-up and thank-you beats staying clear; a trailing
hesitation filler (hmm/um/er/erm/uh) after an affirmation/value
clarifies, a leading filler before a clear final stays clear.
A marker + clear final segment supersedes all of these ("that
one apart, actually yes book it", "one thing, actually yes book
it"). (3) MEDIUM leaks: one/a/another/one-last/just-one thing and
one/a note (bare thing/note finals included; sure thing and
first thing stay clear) clarify like one/a problem/question do —
bare problem/question finals fixed too. (4) LOW clear: "confirm
Thursday please" confirms at a confirm beat, as "book Thursday
morning please" does.

Builder probe `scripts/verify-phase8-d25-fixround.mjs` 570/570
(all D-25 QA examples, 170 fresh doubt/withdrawal/keep/done
finals across all beats with zero rejected-value commits, 96
fresh leaks all clarify, clear speech 180/180 committed incl.
distinct-alternative except forms and reserve idioms,
corrections/alternatives, E2E Sam "yes cancel it, that one
apart" cancels nothing and Maya apart/tie-it-up/one-thing store
nothing, callback-scene off-the-table/talk-soon/one-thing/hmm
stay, 390 px zero overflow, zero console errors); D-24 probe
595/595, D-23 probe 514/514 and D-22 probe 1112/1112 on the same
build. Lint 0 errors (7 pre-existing warnings), build clean.
Preview deploy pending the Vercel upload rate limit; production
unchanged (HTTPS GET 200, 20,645 B, md5
`f08c92a6c5621a08eeb24cdbcd836f8d`). Independent re-QA required
before any production merge.

## 27. D-26 fix round (Dec 11, 2026)

Independent D-25 re-QA (`docs/QA-REPORT-PHASE8-D25-INDEPENDENT.md`,
CONDITIONAL SHIP, 590+234 cases) found D-25 fixed but D-26: a HIGH
postposed removal qualifier outside the apart/scratched/gone/
off-the-list set committing the rejected value ("yes cancel it,
that one parked" cancelled Sam's Friday appointment,
voice-confirmed; parked/ditched/nixed/struck-through/
crossed-through/out-of-the-diary/calendar/running and dump-that-one
each 9/9 beats), HIGH hurry/farewell residuals (running behind
schedule, behind schedule, late already, see you next time, 9/9)
plus benign whatever / things as they are / same again / the
usual, a MEDIUM leak (one/a snag, one ask, one/a reminder), and
LOW over-clarification ("afternoon would be good", "confirm
cancel please", polite-tail distinct-alternative forms). User
approval on record Dec 11 ~1:08 p.m. EST ("Go ahead — fix it, and
all later rounds too") covers fix/test/deploy Preview/push/QA
rounds; production untouched, Preview only. No Vercel calls this
round — the upload API is rate-limited (429 `api-upload-free`,
~24 h from Dec 11 evening EST); Preview deploy is pending the
limit and will be re-run by the parent. Production was checked by
plain HTTPS GET only.

**Fix by class, not phrase list.** (1) Postposed removal qualifier
after ANY referent clarifies generally: the removal-participle
class is open-ended (parked/ditched/nixed/benched/dumped/axed/
jettisoned/torpedoed/kiboshed/quashed/spiked/blackballed/
redlined/voided/annulled/rescinded/revoked/withdrawn/retracted/
unscheduled/unbooked/tabled/mothballed/scuttled/trashed/… and any
other -ed participle, with clear participles exempt —
confirmed/booked/sorted/agreed/settled/fixed/arranged/scheduled/
reserved/saved/secured/locked/pinned/noted/marked/included/added/
listed/registered/enrolled/accepted/approved/wanted/needed/
preferred/chosen/picked/selected), struck/crossed/rubbed/whited
through/out forms, out-of-the-<noun> / off-the-<noun> /
not-on-the-<noun> frames generally (diary/calendar/running/
contention/picture/agenda/roster/books/menu/slate/docket…),
in-the-bin/trash, down-the-drain, dead-and-buried; bare removal
predicate finals included. Removal verb + referent final clarifies
generally (dump/drop/ditch/bin/axe/nix/park/bench/scrap/…/
get-rid-of/do-away-with that one / Thursday / the slot, with or
without through/out/off/away particle), and removal verbs join
the rejection-verb stripper so a correction naming a distinct
alternative still resolves ("dump Thursday morning, Thursday
afternoon"). Excepting a distinct stated alternative still
resolves ("Thursday morning, afternoon parked / afternoon out of
the diary / dump afternoon"); confirm/book/keep/take that-one and
that-one-confirmed/booked stay clear at a book-confirm beat.
(2) Hurry/farewell/keep done scale generally: (running) behind
schedule, late already / already late, see-you-next-time/anon and
the see-you tail generally, whatever (bare final; whatever-happens
stays clear), things/as-things as they are, same again, the
usual, adios/ciao/cheerio/so-long/farewell/au-revoir, clock-is-
ticking, my-ride/taxi-is-here, overdue/expected/due elsewhere
clarify after an affirmation/value, lone/marker wrap-it-up and
thank-you beats staying clear. A marker + clear final segment
supersedes all of these ("that one parked, actually yes book
it", "one snag, actually yes book it"). (3) MEDIUM leaks: one/a +
noun doubt class generally (thing/note/problem/question/snag/ask/
reminder/point/hitch/wrinkle/hiccup/worry/reservation/hesitation/
qualm/misgiving/doubt/query/favour/favor/request/heads-up/
warning/footnote/addendum/detail/catch/caveat/concern/issue/red-
flag…, another/one-last/just-one/quick/small forms and bare
snag/ask/reminder/point finals included); one moment/second/
minute are not in the noun class, sure thing and first thing
stay clear. (4) LOW clear: "afternoon/morning would be good" and
"morning works for me" pick that part's slot, "confirm
cancel/move/book please" confirms the named action at a confirm
beat, and a repeated polite tail ("please thanks") stays polite
on distinct-alternative and affirmation forms ("Thursday morning,
afternoon apart please thanks" resolves to Thursday morning).

Builder probe `scripts/verify-phase8-d26-fixround.mjs` 679/679
(all D-26 QA examples, 210 fresh doubt/withdrawal/keep/done
finals across all beats with zero rejected-value commits, 126
fresh leaks all clarify, clear speech 204/204 committed incl.
distinct-alternative removal forms and reserve idioms,
corrections/alternatives, E2E Sam "yes cancel it, that one
parked" cancels nothing and Maya parked/behind-schedule/one-snag
store nothing, callback-scene parked/behind-schedule/one-snag/
see-you-next-time and parked/dump-that-one/one-reminder stay,
390 px zero overflow, zero console errors); D-25 and D-24 probes
re-run on the same build (results in
`docs/QA-REPORT-PHASE8-D26-FIXROUND.md`). Lint 0 errors (7
pre-existing warnings), build clean. File sizes: matcher.tsx
55,559 B, matcher-lexicon.tsx 65,874 B, matcher-negation.tsx
15,595 B, matcher-correction.tsx 45,491 B, demo.tsx 83,084 B —
all under the 92,160 B cap. Preview deploy pending the Vercel
upload rate limit; production unchanged (HTTPS GET 200, 20,645 B,
md5 `f08c92a6c5621a08eeb24cdbcd836f8d`). Independent re-QA
required before any production merge.

## 28. D-27 fix round (Dec 11, 2026)

Independent D-26 re-QA (`docs/QA-REPORT-PHASE8-D26-INDEPENDENT.md`,
CONDITIONAL SHIP, 471+141+195+238+423 cases) found D-26 fixed but
D-27: a HIGH possessive/intensified removal final committing the
rejected value ("yes book it, that one gone for good" booked Maya
end-to-end, voice-confirmed; out-of-my-diary / off-my-calendar /
out-of-your-book / gone-for-good/completely / done-with/for /
over-and-done-with / beyond-the-calendar / absent-from-the-list /
put-aside / have-to-run/go each 9/9 beats), MEDIUM leaks ("quite
sure" 9/9, "open to change" 8/9), and LOW over-clarification
(settled/included/listed/approved/decided/finalised/organised/
planned/handled/completed after "that one" clarifying 9/9). User
approval on record Dec 11 ~1:08 p.m. EST ("Go ahead — fix it, and
all later rounds too") covers fix/test/deploy Preview/push/QA
rounds; production untouched, Preview only. No Vercel calls this
round — the upload API is rate-limited (429 `api-upload-free`,
~24 h from Dec 11 evening EST); Preview deploy is pending the
limit and will be re-run by the parent. Production was checked by
plain HTTPS GET only.

**Fix by class, not phrase list.** (1) Determiner-general removal
frames: out-of / off / not-on / not-in / no-longer-on / beyond /
outside / absent-from / missing-from / gone-from + ANY possessive
or article (the/my/your/our/his/her/their/a/an/this/that) + noun,
after any referent and as a bare predicate final; intensified
gone/done predicates generally (gone for good/ever/completely/
entirely/totally/forever/altogether, done with/for, finished
with/for, over and done with, over with, subject "I am done with
that one"); bare put/set-aside (reserve "put/set aside for me"
stays clear — for-me is not a qualifier tail); hurry
have/need/must/got-to + run/go/dash/leave/fly/shoot/head-off
done scale generally; trailing stative keep-final ("as before
please") clarifies wherever keep scope applies. Excepting a
distinct stated alternative still resolves ("Thursday morning,
afternoon out of my diary / afternoon gone for good / afternoon
put aside"); a marker + clear final segment supersedes all of
these ("that one gone for good, actually yes book it"). (2)
MEDIUM leaks: qualified-certainty class (quite/fairly/pretty/
rather/reasonably/mostly/almost/nearly/sort-of/kind-of +
sure/certain/confident/convinced) and open/subject/liable/prone-
to-change/revision (plus can/could/may/might-be-changed) clarify.
(3) LOW clear: clear-participle exemptions expanded (decided/
finalised/finalized/organised/organized/planned/handled/
completed join settled/included/listed/approved and the D-26
set), the missing participles added to the benign lexicon
(included/listed/approved/handled/completed/taken/care), the
referent affirmation rule generalised to the full clear-
participle class plus sorted-out / taken-care-of / that-one-
works, bare referent+settled exempted from the settled done-final
("already settled" still clarifies), and "the morning/afternoon
one please" picks that part.

Builder probe `scripts/verify-phase8-d27-fixround.mjs` 773/773
(all D-27 QA examples, 242 fresh doubt/withdrawal/keep/done
finals across all beats with zero rejected-value commits, 139
fresh leaks all clarify, clear speech 259/259 committed incl.
clear participles after referents and distinct-alternative
removal forms, corrections/alternatives, E2E Maya "yes book it,
that one gone for good" stores/advances nothing and Sam
off-my-calendar/done-with cancel nothing, callback-scene
gone-for-good/quite-sure/open-to-change/have-to-run and
put-aside/out-of-our-diary stay, 390 px zero overflow, zero
console errors); D-26 probe 679/679 and D-25 probe 570/570 on
the same build. Lint 0 errors (7 pre-existing warnings), build
clean. File sizes: matcher.tsx 56,403 B, matcher-lexicon.tsx
67,068 B, matcher-negation.tsx 15,595 B, matcher-correction.tsx
48,027 B, demo.tsx 83,084 B — all under the 92,160 B cap.
Preview deploy pending the Vercel upload rate limit; production
unchanged (HTTPS GET 200, 20,645 B, md5
`f08c92a6c5621a08eeb24cdbcd836f8d`). Independent re-QA required
before any production merge.

## 29. D-28 fix round (Dec 11, 2026)

Independent D-27 re-QA (`docs/QA-REPORT-PHASE8-D27-INDEPENDENT.md`,
NO-SHIP) found D-27 fixed (773/773) but D-28: HIGH removal finals
one step beyond the D-27 frames committing the rejected value at
every beat, voice-confirmed twice (Maya "yes book it, that one
off theirs" booked; Sam "yes cancel it, that one done entirely"
cancelled), MEDIUM leaks, LOW over-clarification (77% clear).
User approval on record Dec 11 ~1:08 p.m. EST ("Go ahead — fix
it, and all later rounds too") covers fix/test/push/QA rounds;
production untouched, Preview only. No Vercel calls this round —
the upload API is rate-limited (429 `api-upload-free`, ~24 h
from Dec 11 evening EST); Preview deploy is pending the limit
and will be re-run by the parent. Production was checked by
plain HTTPS GET only.

**Fix by structural class, not phrase list.** (1) Removal-frame
object generalised: pronoun possessives (mine/yours/his/hers/
ours/theirs), quantifier + noun (any/every/each calendar),
determiner + intervening modifiers + noun (my work diary);
struck/crossed/removed/deleted/taken-from, nowhere-in/on/near,
behind-me/us/you, and in/into-a-container (non-booking noun)
frames join out-of/off/not-on/beyond/absent-from, after any
referent and as bare predicate finals. (2) Done/finished/gone +
intensifier in either order (done completely, completely
done), and through/over/past predicates generally (we are
through, I am so over that one, through with Thursday).
(3) Put-aside container frame: put/stick/shove/tuck/stash/…
+ referent + in/into/on/under a non-booking container ("stick
that one in a drawer"); in-my-diary/on-the-list reserves and
put/set aside for me stay clear. (4) Hurry/interruption class:
had-better-go, I-am-late (incl. late for work), another call
(coming in / I have another call), being called away, other
line ringing, have/need to get going/moving, they are calling
me. (5) Benign-expansion rule: a clear participle exempts only
when its complement/tail is not itself rejecting — decided
against, handled/settled/sorted/organised by/on/to cancelling/
moving/changing, for someone else / another person, already
cancelled/moved all reject, whatever participle carries them;
a tail naming the very action the prefix affirmed affirms it
(cancel-confirm "handled by cancelling it", move-confirm
"sorted by moving it", scrap/get-rid-of the appointment at a
cancel beat). (6) Leaks: fractional certainty (half/partly/
somewhat sure), time-qualified certainty (confident today),
nothing-is-fixed/set/decided stative, open/happy/willing-to-
move/change/cancel class (happy to book stays clear), and
keep-statives (my regular one, usual time, as/like last time,
same day as usual) clarify wherever keep scope applies.
(7) LOW clear: Thursday-it-is, confirming-Thursday, perfect-
Thursday, that-is-the-one-for-me, reserve-that-for-me,
will-be-there, bare confident/certain, bare morning/afternoon
pick (not afternoon, morning resolves), cancel-action forms
naming the appointment (please cancel that appointment, get
rid of / scrap my Friday appointment, want it cancelled),
connect-me-to-a-person. Excepting a distinct stated
alternative still resolves (Thursday morning, afternoon off
theirs / struck from the list / behind me / in a drawer); a
marker + clear final segment supersedes every class above.

Builder probe `scripts/verify-phase8-d28-fixround.mjs` 885/885
(all D-28 QA examples at confirm + cancel-confirm, 405 fresh
doubt/withdrawal/keep/done finals across all beats with zero
rejected-value commits, 167 fresh leaks all clarify, clear
speech 138/138 committed, corrections/alternatives, E2E Maya
"yes book it, that one off theirs" stores/advances nothing and
Sam "yes cancel it, that one done entirely" cancels nothing,
callback-scene done-completely/half-sure/open-to-moving/I-am-
late and stick-in-drawer/off-theirs/confident-today stay,
390 px zero overflow, zero console errors); D-27 probe
773/773, D-26 probe 679/679, D-25 probe 570/570 on the same
build. Lint 0 errors (7 pre-existing warnings), build clean.
File sizes: matcher.tsx 59,675 B, matcher-lexicon.tsx
71,377 B, matcher-correction.tsx 53,540 B, demo.tsx 83,084 B —
all under the 92,160 B cap. Preview deploy pending the Vercel
upload rate limit; production unchanged (HTTPS GET 200,
20,645 B, md5 `f08c92a6c5621a08eeb24cdbcd836f8d`).
Independent re-QA required before any production merge.

## 30. D-29 fix round (Dec 11, 2026)

Independent D-28 re-QA (`docs/QA-REPORT-PHASE8-D28-INDEPENDENT.md`,
NO-SHIP) found D-28 fixed (885/885) but D-29: HIGH beyond-me/us/
saving, done-for-good, well-and-truly-done, Thursday-is-over,
that-slot-is-through, over/past-that-slot-already and next-
patient/clinic-calling interruption finals committing the
rejected value at every beat, voice-confirmed three times
(Maya "yes book it, that one beyond me" booked; Sam "yes cancel
it, sorted already moved it" cancelled; callback "yes, that one
beyond me" resolved); HIGH benign-participle tails one step
beyond the D-28 tail rule (through cancelling, by shifting,
already moved/shifted, for someone different, every participle)
committing at confirm and affirming the wrong action at cancel/
move-confirm; HIGH negated "do not connect me to a person"
committing the handoff; MEDIUM time-qualified certainty,
open/fine/okay/happy change frames and keep-statives with day
nouns; LOW over-clarification (88% clear, affirming tails at
the right beat, novel-doubt corrections). User approval on
record Dec 11 ~1:08 p.m. EST ("Go ahead — fix it, and all later
rounds too") covers fix/test/push/QA rounds; production
untouched, Preview only. No Vercel calls this round — the
upload API is rate-limited (429 `api-upload-free`, ~24 h from
Dec 11 evening EST); Preview deploy is pending the limit and
will be re-run by the parent. Production was checked by plain
HTTPS GET only.

**Fix by structural class, not phrase list.** (1) Beyond + ANY
object (beyond me/us/saving/help/repair — beyond doubt/question
stay the clear idioms); done/finished/gone + for-good/forever/
once-and-for-all and intensifier frames either order (well and
truly done, truly finished, good and done); value-noun subjects
with over/through/past/done predicates (Thursday is over, that
slot is through, that slot has gone); over/past/through + value
+ already/now; interruption subjects generally (next/other/
following + any person noun is here/has arrived/is waiting, any
organisation subject is calling/ringing me, no time to talk).
Excepting a distinct stated alternative still resolves
(Thursday morning, afternoon beyond me / is over / done and
dusted); a marker + clear final supersedes every class.
(2) Benign-participle tail grammar generally: the exemption
holds only for an empty/benign tail or a tail affirming THIS
beat's action. Any tail naming a different action voids it,
however phrased — through/by/via/on/to/with/in-favour-of/
instead-of + any gerund (adverb included), already + any
completed-action participle with its object, a bare action
gerund/participle, for + a different person (someone different/
else, another person, him/her/them, my sister), a different/
another day-time, against + gerund, instead. The exemption is
beat-aware and tail-scoped (never the whole utterance, so
"yes cancel it, handled by moving it" cannot exempt), requires
a participle head or an explicit scrap/get-rid-of-appointment
form (a bare removal participle, "that one ditched", still
rejects), and a move tail at a two-move-chip beat affirms only
with a stated slot. Affirming tails at the right beat now
affirm (handled by scrapping it at cancel-confirm, settled in
favour of moving at move-confirm, handled by booking it at
book-confirm). (3) Negation scopes over every clear-addition
frame: connect/transfer/pass/put-through/bring/fetch a person
(incl. transfer my call), reserve/save/secure/take that slot
for me — a lone negated connect/reserve clarifies, never
commits the affirmed action and never guesses the opposite
chip; the shorter negated get/need/want-person forms keep
their decline reading. A wrong-action final generally (two
distinct action imperatives with no marker between them, or a
single action naming a beat not on offer after an affirmation)
clarifies. (4) Leaks: time-qualified certainty generally
(certainty + this/that/at-this/for-this + any time noun, right
this second, for now/today/the moment — a stated day value,
"confident this Thursday", stays clear); open/fine/okay/happy-
class + with/to/about/for + a change gerund/infinitive or a
different/other/another value (happy with that/Thursday stays
clear); keep-statives with day nouns generally (keep the
regular, my routine slot, my usual Thursday, regular Thursday,
bare my usual). (5) LOW clear: the morning/afternoon slot
please, morning/afternoon for me please, reserve that slot for
me, that cancellation/move/booking is right, go ahead with
the cancellation/move, settled on Thursday; novel-doubt
corrections (that one in the bin / gotta fly / handled by
scrapping it / eighty percent sure, actually yes book it)
resolve to the clear final.

Builder probe `scripts/verify-phase8-d29-fixround.mjs`
2154/2154 (all D-29 QA examples at confirm + cancel-confirm +
move-confirm + slot/negotiation/handoff, 108 participle-tail
QA cases, 500 fresh doubt/withdrawal/interruption finals and
1,116 fresh participle-tail cases across confirm/cancel/move
with zero rejected-value or wrong-action commits, 220 fresh
leaks all clarify, 29 negated clear additions all clarify,
clear speech 74/74 committed, corrections/alternatives, E2E
Maya "yes book it, that one beyond me" and next-patient store/
advance nothing and handled-by-booking completes, Sam "yes
cancel it, sorted already moved it" and handled-by-booking
cancel nothing and cancellation-is-right cancels, callback-
scene beyond-me/done-for-good/already-moved/confident-this-
week and book-Thursday beyond-me/done-for-good/keep-the-
regular stay, handoff do-not-connect-me clarifies, 390 px
zero overflow, zero console errors); D-28 probe 885/885,
D-27 probe 773/773, D-26 probe 679/679, D-25 probe 570/570
on the same build. Lint 0 errors (7 pre-existing warnings),
build clean. File sizes: matcher.tsx 64,432 B,
matcher-lexicon.tsx 78,822 B, matcher-correction.tsx
64,386 B, demo.tsx 83,084 B — all under the 92,160 B cap.
Preview deploy pending the Vercel upload rate limit;
production unchanged (HTTPS GET 200, 20,645 B, md5
`f08c92a6c5621a08eeb24cdbcd836f8d`). Independent re-QA
required before any production merge.

## 31. D-30 fix round (Dec 12, 2026)

Independent D-29 re-QA (`docs/QA-REPORT-PHASE8-D29-INDEPENDENT.md`,
NO-SHIP) found D-29 fixed but D-30: HIGH infinitive tails
(participle + "to move/book it") committing the wrong action at
confirm/cancel-confirm/move-confirm for every participle; HIGH
the "sorted" head committing on novel tails (after cancelling/
moving, already passed it on, for the next patient, a different
clinic/week, another doctor/month, through cancelling it
tomorrow morning, already moved it to Friday afternoon) while
the other participles clarified, and a yes-prefix re-exempting
after-tails ("yes book it, handled after cancelling it"); HIGH
moved-on/write-off finals committing the rejected value,
voice-confirmed at Maya confirm, Sam cancel-confirm and the
callback scene; MEDIUM rotated leaks (happy for someone else to
take it, whatever suits the clinic, open to giving it up, okay
with Thursday afternoon instead, same slot as last time at
handoff); LOW over-clarification (afternoon works, I would like
that appointment, move my appointment please, novel-doubt
corrections). User approval on record Dec 11 ~1:08 p.m. EST
("Go ahead — fix it, and all later rounds too") covers
fix/test/push/QA rounds; production untouched, Preview only.
No Vercel calls this round — the upload API is rate-limited
(429 `api-upload-free`); Preview deploy is pending the limit
and will be re-run by the parent. Production was checked by
plain HTTPS GET only.

**Root cause.** The tail grammar enumerated forms, and any tail
one step beyond it committed because some heads (sorted, also
agreed/confirmed) are bare affirmation words in the inner rules
and a yes-prefix commits via the book-it/move-it rules — the
other participles clarified only because they carry no
affirmation of their own. REJECT_TAIL had no infinitive
(to + base verb), no after/once/following + gerund, no
for-the-next-patient/for-the-clinic, bare different/another
only before day/time nouns, already + participle + particle
broke the anchor, and a trailing time phrase (tomorrow
morning, to Friday afternoon) escaped the anchored final.

**Fix by structural class, not phrase list.** (1) A general
participle-tail guard enforces the rule the grammar was
approximating, for EVERY clear-participle head uniformly: the
exemption holds only for an empty/benign tail (polite tail,
sorted out, done deal, locked in, on/for/with a stated offered
value, for me/us, an object/diary complement, to go ahead/
attend) or a tail affirming exactly this beat's action and
nothing else rejecting; any other substantive tail — a
different action however phrased (infinitive, gerund,
participle, bare verb), a different person/day/value,
against/instead/pending, or a tail the matcher does not
understand at all — clarifies. It runs after the
marker-supersede and correction rewrite, so "handled by
scrapping it, actually yes book it" still resolves, and a
prefix affirming a different action never re-exempts a
voiding tail. Affirming tails in every grammar form affirm
their beat (decided to cancel/shift/reserve it, sorted after
cancelling it, decided once moved, following cancellation).
(2) The tail grammar itself is generalised as a second layer:
after/once/following/before + gerund or participle, infinitive
to + base verb + object/particle symmetric for every action
verb, for + the/my/next-party noun generally (for Thursday/
morning value complements stay benign), bare different/
another/other + ANY noun, already + participle + object +
particle, trailing time phrases in the qualifier tail
(offered-day values excluded so a distinct stated alternative
is never eaten as trailing time). (3) Moved-on finals
(have/has/we/i + moved on + optional from/to object; moved on
to a stated offered value stays the move itself) and the
write-off predicate family (value is a write-off/lost cause/
dead loss/non-starter, write it off), plus ship-has-sailed,
value-is-history and at-the-door interruptions, clarify like
beyond/history; excepting a distinct stated alternative still
resolves (Thursday afternoon, morning ship has sailed) and a
marker + clear final supersedes every class. (4) Rotated
leaks: open/fine/okay/happy-class + for/to/with/about + a
third party taking the value, a giving-up gerund/infinitive,
or a stated value marked instead (happy with Thursday itself
stays clear); deference to another party (whatever suits the
clinic/you, whatever you decide, your call); same-<noun>-as-
last-time keep-statives at every beat, tagged handoff/callback
included. (5) LOW clear: bare part + works/suits/fits picks
that part, wanting the offered appointment confirms it where
no cancel/move chip makes it ambiguous, move my/the
appointment affirms a single move chip; novel-doubt
corrections (ship has sailed / someone at the door / that one
is history / handled pending a move / moved on / write-off,
actually …) resolve to the clear final.

Builder probe `scripts/verify-phase8-d30-fixround.mjs`
2956/2956 (all D-30 QA examples at confirm/cancel/move +
rotated beats, 15 participles × 50 novel tails × 3 beats =
2,250 cases and 360 yes-prefixed tails with zero rejected-value
or wrong-action commits, 85 fresh moved-on/write-off finals,
98 rotated leaks all clarify, clear speech 46/46 committed,
corrections/alternatives, E2E Maya five D-30 confirm phrases
store/advance nothing and would-like-that-appointment
completes, Sam sorted-after-moving / decided-to-book /
moved-on cancel nothing and decided-to-cancel cancels,
callback-scene moved-on/write-off/sorted-after-cancelling/
same-slot stay Scheduled and count-me-in resolves, handoff
same-slot-as-last-time clarifies, 390 px zero overflow, zero
console errors); D-29 probe 2154/2154, D-28 probe 885/885,
D-27 probe 773/773, D-26 probe 679/679, D-25 probe 570/570
on the same build. Lint 0 errors (7 pre-existing warnings),
build clean. File sizes: matcher.tsx 67,017 B,
matcher-lexicon.tsx 84,653 B, matcher-correction.tsx
76,017 B, demo.tsx 83,084 B — all under the 92,160 B cap.
Preview deploy pending the Vercel upload rate limit;
production unchanged (HTTPS GET 200, 20,645 B, md5
`f08c92a6c5621a08eeb24cdbcd836f8d`). Independent re-QA
required before any production merge.

## 32. D-31 fix round (Dec 12, 2026)

Independent D-30 re-QA (`docs/QA-REPORT-PHASE8-D30-INDEPENDENT.md`,
NO-SHIP) found D-30 fixed but D-31: HIGH affirming-verb tail
smuggling — a tail affirming this beat's verb but carrying a
rejected modifier committed ("decided to book it on Monday",
"decided booking the other slot", "decided without booking
it", "decided to book it yesterday", "decided to keep it until
Friday", "decided booking it for next month", "decided to keep
the other appointment"; cancel-confirm "decided without
cancelling it", "decided to scrap it next month"; move-confirm
"decided to move it to the other clinic", "decided to shift it
to Monday") for every participle head; HIGH soft affirmation
heads outside the guard ("all set / pleased / certain / set /
good / signed up / wrapped up / sealed / slotted in / inked in
/ in the diary to move it", "sure for Friday", "sure at another
clinic"; cancel-confirm "ready/glad/happy/certain/set/good/
signed up to book it" cancelled); HIGH moved-on idioms one
step beyond ("Thursday is dead to me", "that appointment is a
dead duck", "I have let that one go", "that slot has passed
me by") committing at every beat; HIGH instead-value finals
("yes book it, Friday instead please", "yes move it, Friday
instead"); MEDIUM deference ("your choice", "you pick", "pick
for me", "any of them is fine") and same-as ("same person as
last time", "same as usual", "like last time please") at
handoff/negotiation, third-party "pass it to the next person";
LOW benign-complement over-clarification (13/39 — "confirmed
at reception", "booked in for Thursday", "sorted with the
clinic", "agreed over the phone" clarified). Voice-confirmed
at Maya confirm, Sam cancel-confirm and the callback scene.
User approval on record Dec 11 ~1:08 p.m. EST ("Go ahead — fix
it, and all later rounds too") covers fix/test/push/QA rounds;
production untouched, Preview only. No Vercel calls this round
— the upload API is rate-limited (429 `api-upload-free`);
Preview deploy is pending the limit and will be re-run by the
parent. Production was checked by plain HTTPS GET only.

**Root cause.** The D-30 guard checked the affirming tail's
verb class, not its value/negation: once a tail named this
beat's action, any modifier after it (a different day, the
other slot/clinic/appointment, next month, until <day>,
yesterday, without + gerund) was exempted. Soft affirmation
heads were not guard heads at all, so their wrong-action tails
committed via the inner affirmation words. The moved-on
grammar enumerated dead-loss/non-starter/ship-sailed but not
dead-to-me/dead-duck/let-go/passed-me-by. Instead-value,
deference and same-as finals had no value-aware final guard at
handoff/negotiation (the keep-final scope excludes tagged
beats). Benign place/channel complements were not in the
benign-tail grammar, and several benign heads (planned/
scheduled/reserved) had no inner affirmation rule.

**Fix by structural class, not phrase list.** (1) The
affirming-tail exemption is value-aware: a smuggled-modifier
class voids it however phrased — other/another/different +
any noun, a non-offered day as a time, next/last month/year
(next week at a non-move beat), yesterday/tonight/evening
(already + past participle + yesterday is a completed action
and still affirms), until/till <anything>, a later date,
somewhere else, a different person, or negation of the
affirming verb (without/rather-than/instead-of + gerund,
not/never + infinitive/gerund — negating the opposite action,
"book it, do not cancel it", still affirms). After the
affirming verb/object only a benign complement may follow
(offered value, place/channel, for me/us, diary, particle);
any other substantive remainder clarifies. The same smuggle
check applies to a bare affirming action with no head ("book
it on Monday", "move it to the other clinic"). Friday named
as the existing appointment at a cancel/move beat is the
object itself, not a smuggled time. (2) Soft affirmation
heads — all set, ready, willing, prepared, keen, glad,
pleased, content, happy, fine, okay, perfect, great, sure,
certain, set, good, signed up/off, wrapped up, sealed,
closed, logged, recorded, filed, processed, dealt with, seen
to, slotted/inked/pencilled in, in the diary, evaluation
adjectives and idiom heads (cool, lovely, brilliant, count me
in, sign me up, lock it in, done deal, green light, thumbs
up, put me down, book me in) — take the same tail guard; a
complement tail must pass the value-aware check, bare soft
affirmations ("all set", "sure", "sealed", "in the diary")
still commit, and a soft head naming this beat's action
("ready/glad to cancel/move/book it") is clear direct speech,
normalised beat-aware in the inner matcher where the hedge
class is beat-blind. The guard is scoped to value beats
(yes/slot/callback/handoff chips) so intent/name fillers
("count me in, change my appointment") still resolve. (3)
Moved-on finals generalised: dead to me/us, dead duck/dodo,
let (it/that one) go, passed me/us by, drawn a line under,
off my radar, yesterday's news, come and gone, closed that
chapter/book — clarifying at every beat, excepting a distinct
stated alternative still resolves ("Thursday morning,
afternoon is dead to me" picks Thursday morning) and a marker
+ clear final supersedes. (4) Instead-value finals are
value-aware: a stated value marked instead after an
affirmation, or with no chip on offer at this beat, clarifies;
a counter-offer naming a distinct chip on offer still resolves
("not Thursday morning, Thursday afternoon instead", "no,
tomorrow morning instead"). Deference (your choice / you pick
/ pick for me / any of them is fine / either one / no
preference / whatever you prefer …), same-as (same
person/doctor/slot as last time/usual/before, like last
time/visit, as before/usual, the usual arrangement …) and
third-party-pass (pass/give/hand it to the next person,
someone else can use it …) finals clarify at every beat,
handoff and negotiation included; a marker + clear final
supersedes ("up to you, actually yes book it"). (5) Benign
complements widened by class: place/channel complements
(at/with/over/by/through/via/in/on + reception/clinic/front
desk/desk/office/phone/text/email/online/person …,
normalised so "over the phone" is not an over-final), for/on
a stated offered value, in-for/down-for/up-for a value, and
value + place in either order commit; inner affirmation rules
cover benign participle/soft heads, bare soft affirmations,
soft head + this beat's action, and a stated value that is
perfect ("Thursday morning is perfect").

Builder probe `scripts/verify-phase8-d31-fixround.mjs`
2265/2265 (all D-31 QA examples at confirm/cancel/move +
rotated beats, 12 participle heads × 40/21/20 smuggled-
modifier tails at confirm/cancel/move plus wrong-action
rotations, 50 soft heads × 13 wrong-action/different-value
tails, 28 moved-on finals × 5 beats, instead/deference/
same-as/third-party rotations, several hundred fresh unseen
phrasings, clear speech 135/135 committed including benign
complements 39/39 from the QA battery, corrections/
alternatives, E2E Maya seven D-31 confirm phrases store/
advance nothing and clear book-it completes, Sam
decided-without-cancelling / scrap-next-month / cancelling-
the-other / ready-to-book / let-that-one-go cancel nothing
and clear cancel-it cancels, callback-scene same-as/
deference/dead-to-me/without-booking/up-to-you stay Scheduled
and count-me-in resolves, negotiation clear stores the
callback, 390 px zero overflow, zero console errors); the
independent D-30 QA probe itself now passes 2968/2968 (clear
rate 64/64, benign complements 39/39). Regression on the same
build: D-30 probe 2956/2956, D-29 2154/2154, D-28 885/885,
D-27 773/773, D-26 679/679, D-25 570/570. Lint 0 errors (7
pre-existing warnings), build clean. File sizes:
matcher-correction.tsx 92,112 B, matcher-lexicon.tsx 84,913 B,
demo.tsx 83,084 B, matcher.tsx 71,138 B — all under the
92,160 B cap (matcher-correction.tsx has 48 B spare; the next
round should split it before growing). Preview deploy pending
the Vercel upload rate limit; production unchanged (HTTPS GET
200, md5 `f08c92a6c5621a08eeb24cdbcd836f8d`). Independent
re-QA required before any production merge.

## 33. D-32 fix round (Dec 12, 2026)

Independent D-31 re-QA (`docs/QA-REPORT-PHASE8-D31-INDEPENDENT.md`,
NO-SHIP) found D-31 fixed but D-32: HIGH same-day-different-time
affirming tails ("decided to book it Thursday afternoon" at a
Thursday-morning confirm for every head, "book it in the
afternoon / at two thirty / with doctor Lee", "good with
Thursday afternoon", "booked for Thursday afternoon"; slot
"Thursday morning with doctor Lee"; cancel-confirm "decided
cancelling it on Friday afternoon", "cancel it after Friday";
move-confirm "decided to move it Thursday afternoon", "move it
earlier", "decided pushing it back"); HIGH soft heads down/game
committing the wrong action; HIGH "let it slide" committing at
every beat; HIGH/MEDIUM instead-value "Friday rather" finals at
negotiation/move/handoff/callback; MEDIUM deference ("any time
you like", "pick whichever", "any of those works for you") and
same-as ("same time as last week", "usual one please", "my
regular doctor please") one step beyond; LOW benign-complement
27/34 and bare/soft clear 20/28 over-clarification.
Voice-confirmed at Maya confirm, Sam cancel-confirm and the
callback scene. User approval on record Dec 11 ~1:08 p.m. EST
("Go ahead — fix it, and all later rounds too") covers
fix/test/push/QA rounds; production untouched, Preview only.
No Vercel calls this round — the upload API is rate-limited
(429 `api-upload-free`); Preview deploy is pending the limit
and will be re-run by the parent. Production was checked by
plain HTTPS GET only.

**Root cause.** The D-31 value-aware guard compared only the
day: the offered day at a different part-of-day, a bare
different clock time, a named person, and relative direction
(earlier/back/after-<day>) were not components of the check,
and the confirm beat did not tell the matcher which slot was
offered. Down/game willingness heads were not guard heads.
The moved-on grammar had let-go but not let-slide/pass.
Rather/preference finals had no value-aware final guard
outside confirm/slot, and deference/same-as enumerated nouns
instead of generalising. `matcher-correction.tsx` sat 48 B
under the per-file cap.

**Fix by structural class, not phrase list.** First the tail
guard split into `app/matcher-tail.tsx` (`applyTailGuard`),
behaviour-neutral. (1) Full-value comparison: every stated
component — day, part of day, clock time, named person,
relative direction — must be a subset of one offered combo
(a chip's value; the confirm beat's offered slot, now carried
matcher-only as `offeredSlotId` so an afternoon-selected
confirm accepts afternoon and clarifies morning; Friday
11 a.m. for cancel-confirm; the labelled callback values).
Any differing component clarifies in tails, bare imperatives,
soft heads and booked-for forms; earlier still names the
sooner chip at the slot beat. D-30 clear semantics preserved:
completed-action reports ("already moved it to Friday
afternoon"), action-timing tails ("sorted through cancelling
it tomorrow morning", "organised by booking it today") and
the existing Friday appointment as cancel object still commit.
(2) Willingness heads down/game/up-for/in-for/on-board/open
take the same tail guard; bare keen/eager/down/game/on-board
commit. (3) Let-it-slide/pass/ride/rest, give-it-a-miss and
pass-on-it finals clarify at every beat; excepting a distinct
alternative resolves; marker + clear final supersedes.
(4) Rather/preferably/preference finals are value-aware: a
value matching a chip resolves to it (slot "preferably
Thursday afternoon"; negotiation "tomorrow rather" and
"tomorrow at ten instead" resolve the 10 a.m. alt), a
non-offered value clarifies at every beat, final segment wins.
(5) Deference (any time/day/slot you like, pick/choose
whichever/whatever, any of those works for you, your pick,
either way, not fussed) and same-as (same `<any noun>` as
last/usual/before, usual/regular/normal `<any noun>`) clarify
at every beat, bare forms included. (6) Benign place/channel
complements widened ("confirmed by email for Thursday",
"confirmed online", "sorted booking it online"); marker +
clear final supersedes every D-32 class.

Builder probe `scripts/verify-phase8-d32-fixround.mjs`
1411/1411 (all D-32 QA examples at confirm/cancel/move +
rotated beats, 12 heads × 27 mismatched-value tails at
confirm/move, 14 soft heads × wrong-action tails, 14
let-it-slide finals × 6 beats, rather/deference/same-as
rotations, several hundred fresh unseen phrasings, clear
85/85, E2E Maya eight D-32 confirm phrases store/advance
nothing and clear book-it completes, Sam cancel-after-Friday /
cancelling-Friday-afternoon / down-to-book / let-it-slide /
Friday-rather cancel nothing and clear cancel-it cancels,
callback-scene let-it-slide/Friday-rather/deference/same-as
stay Scheduled and clear resolves, negotiation clear stores
the callback, 390 px zero overflow, zero console errors).
Regression on the same build: D-31 2265/2265, D-30 2956/2956,
D-29 2154/2154, D-28 885/885, D-27 773/773, D-26 678/679,
D-25 569/570 — the sole D-26/D-25 failure is the same
superseded clear case in both probes ("book Thursday
afternoon please" at a Thursday-morning confirm now
clarifies, which is the D-32 rule itself). Lint 0 errors (7
pre-existing warnings), build clean. File sizes:
matcher-lexicon.tsx 84,913 B, demo.tsx 83,084 B,
matcher-correction.tsx 72,599 B, matcher.tsx 71,138 B,
matcher-tail.tsx 34,013 B — all under the 92,160 B cap with
headroom. Preview deploy pending the Vercel upload rate
limit; production unchanged (HTTPS GET, md5
`f08c92a6c5621a08eeb24cdbcd836f8d`). Independent re-QA
required before any production merge. Full builder report:
`docs/QA-REPORT-PHASE8-D32-FIXROUND.md`.

## 34. D-33 fix round (Dec 12, 2026)

Independent D-32 re-QA (`docs/QA-REPORT-PHASE8-D32-INDEPENDENT.md`,
NO-SHIP) found D-32 fixed but D-33: HIGH outside-combo stated
values committing ("book it for two of us", "book it for a
checkup" / "cancel the friday checkup", "book it next/a week/
thursday week", digit clock "10 45"/"10 15"/"2 45"/neg "3 45",
"ten to eleven"); HIGH "i am in / all in" willingness heads
committing the wrong action; HIGH withdrawal finals "pass this
time" / "give this one a miss" at every beat; HIGH/MEDIUM
choice/best/pick preference finals at negotiation +
cancel-confirm; MEDIUM deference "you know best" / "any will
do" / "like before"; LOW matching-value over-clarification
(half past ten, the 17th, ideally + offered value, cancel
Friday at eleven, lock in, perfect see you). Voice-confirmed
at Maya confirm, Sam cancel-confirm and the callback scene.
User approval on record Dec 11 ~1:08 p.m. EST ("Go ahead —
fix it, and all later rounds too") covers fix/test/push/QA
rounds; production untouched, Preview only. No Vercel calls
this round — the upload API is rate-limited (429
`api-upload-free`); Preview deploy is pending the limit and
will be re-run by the parent. Production was checked by
plain HTTPS GET only.

**Root cause.** The D-32 full-value comparison modelled day +
part + word-clock + person + relative direction, but party
size ("two" read as the 2 p.m. clock), named service
(checkup is a benign chip word from the new-patient scenario),
week-offset day forms, calendar date, and digit-pair /
minutes-past/to clock notations were not components of the
check. The bare "in" willingness heads were not tail-guard
heads. The moved-on grammar had give-it-a-miss but not
pass-this-time / give-this-one-a-miss. Preference finals were
only rather/preferably/preference frames, and reached
negotiation/cancel-confirm only by accident of the
smuggled-day rule — choice/best/pick/ideally frames had no
value-aware final guard. Deference enumerated forms instead
of the know-best / will-do / like-before classes. Matching
values in other notations (half past ten, the 17th) were not
canonicalised, and "past ten" matched the except-final
pattern in `matcher-correction.tsx`.

**Fix by structural class, not phrase list.** (1) Outside-
combo components join the full-value comparison in
`app/matcher-tail.tsx`: party size in any number/pronoun form
(for two/four of us/them, both/all of us, party of three,
for six people, for me and my wife), named service (checkup/
check up, blood/eye/hearing test, vaccination, physio,
x ray, ultrasound, consultation — exempt only where a chip
on offer names that service, so the new-patient check-up
slot still picks), week-offset day (next/following <day>,
<day> week, a week <day>, week on <day>, <day> after next,
in a week; action-timing tail "sorted through moving it
next week" preserved), calendar date (17th = offered
Thursday, 16th Wednesday, 11th existing Friday/today, 12th
tomorrow; any other date clarifies), and clock in every
notation (digit pair 10 45, minutes past/to — ten to eleven
= 10:50, twenty past ten, hour + minute words) parsed and
compared against the offered combo. Matching notation/date
canonicalises to the offered value and commits (half past
ten, thirty to eleven, 10 30, the 17th/seventeenth/
December 17); a marker + clear final supersedes every
outside-combo component. (2) I-am-in / im-in / we-are-in /
all-in (plus lock-in / pencil-me-in) are tail-guard heads:
wrong-action tails clarify at confirm/cancel/move, bare
"i am in" / "all in" and right-action tails commit.
(3) Pass/skip this/that time/one and give-it/that/this
(one) a miss/pass/skip/rest/break withdrawal finals clarify
at every beat; marker + clear final supersedes, excepting a
distinct alternative resolves. (4) Preference finals in
every frame — rather, preferably, ideally, if possible,
by/for choice, first choice, my pick, suits/works best,
given the choice, if I had my way, would choose/pick, in/for
preference — are value-aware at every beat: a value matching
a chip resolves to it (distinct alternative) or affirms the
offered value (ideally Thursday morning at a Thursday-
morning confirm), a non-offered value clarifies whatever
affirmed before it, and at cancel-confirm a preference final
never affirms the cancel (naming Friday prefers the existing
appointment). (5) Deference generalised: you know best,
any/anything/either/any-one will do, like/just-like before,
as you wish, whatever you reckon, same again clarify at
every beat. (6) LOW matching clears: lock in / pencil me in
for / perfect see you + offered value, book/move/cancel it
and send a text/email, cancel Friday at eleven (combo-hour
exemption in the smuggled-clock rule), happy-days/stuff +
right-action tail, leave-it-be + marker + clear final, and
final-segment correction naming the offered value at a
yes-confirm beat ("book it Thursday afternoon, sorry
Thursday morning"). A minutes-past clock is no longer an
except-final segment, and a date ordinal is not a container
noun ("move it on the 17th").

Builder probe `scripts/verify-phase8-d33-fixround.mjs`
1012/1012 (all D-33 QA examples at confirmAM/PM, cancel,
move, neg, slot, handoff, several hundred fresh unseen
party/service/week-offset/digit-clock/in-head/withdrawal/
preference/deference rotations, matcher 982, zero rejected/
wrong-action commits, zero leaks, clear 109/109, E2E Maya
ten D-33 confirm phrases store/advance nothing and clear
half-past-ten/ideally completes, Sam i-am-in-to-book /
pass-this-time / friday-by-choice / friday-checkup /
you-know-best cancel nothing and clear cancel-Friday-at-
eleven cancels, callback-scene pass-this-time / you-know-
best / give-this-one-a-miss / any-will-do / like-before stay
Scheduled and clear resolves, negotiation clear stores the
callback, 390 px zero overflow, zero console errors). The
independent D-32 probe re-run on the same build: 1107/1108,
matcher 1073, zero rejected commits, zero leaks, clear
102/102 — the sole fail is that probe's Sam E2E advanced
detection (body still contains the chip reply text "Yes,
cancel it" while the ticket shows Cancelled). Regression on
the same build: D-32 1411/1411, D-31 2265/2265, D-30
2956/2956, D-29 2154/2154, D-28 885/885, D-27 773/773,
D-26 678/679, D-25 569/570 — the sole D-26/D-25 failure is
the documented superseded case ("book Thursday afternoon
please" at a Thursday-morning confirm clarifies, the D-32
rule itself). Lint 0 errors (7 pre-existing warnings),
build clean. File sizes: matcher-lexicon.tsx 84,913 B,
demo.tsx 83,084 B, matcher-correction.tsx 74,019 B,
matcher.tsx 71,138 B, matcher-tail.tsx 45,050 B — all under
the 92,160 B cap with headroom. Preview deploy pending the
Vercel upload rate limit; production unchanged (HTTPS GET,
md5 `f08c92a6c5621a08eeb24cdbcd836f8d`). Independent re-QA
required before any production merge. Full builder report:
`docs/QA-REPORT-PHASE8-D33-FIXROUND.md`.

## 35. D-34 fix round (Dec 12, 2026)

Independent D-33 re-QA (`docs/QA-REPORT-PHASE8-D33-INDEPENDENT.md`,
NO-SHIP) found D-33 fixed but D-34: HIGH party plus-forms
("book it for me plus one", "for us three"), HIGH offsets
beyond one week ("the thursday after", "in two weeks", "two
weeks thursday", "a month thursday"), HIGH run-together HHMM
clock ("book it at 1045", confirmPM "at 1030"/"1430", slot
"wednesday at 0915"), HIGH count-us-in / lock-me-in /
sign-us-up heads committing the wrong action, HIGH/MEDIUM
preference final "friday all day" at cancel/negotiation/slot,
MEDIUM deference "as you see fit" at every beat, LOW
over-clarification (month + word-ordinal dates, hundred-form
clocks, matching heart/vote/hands-down preference,
sit-this-one-out / in-your-hands supersede). Voice-confirmed
at Maya confirm, Sam cancel-confirm and the callback scene.
User approval on record Dec 11 ~1:08 p.m. EST ("Go ahead —
fix it, and all later rounds too") covers fix/test/push/QA
rounds; production untouched, Preview only. No Vercel calls
this round — the upload API is rate-limited (429
`api-upload-free`); Preview deploy is pending the limit and
will be re-run by the parent. Production was checked by
plain HTTPS GET only.

**Root cause.** The D-33 party component modelled number-of-us
forms but not plus-arithmetic or pronoun+number; the offset
component modelled one-week forms only; the clock component
modelled spaced/colon digit pairs but not run-together HHMM
or hundred-form word clocks; the tail-guard soft heads
enumerated count-me-in / sign-me-up but not the verb +
pronoun + particle class; preference finals had no all-day /
heart / vote / hands-down frames; deference enumerated forms
instead of the as-you-see-fit/think-best family; month +
word-ordinal dates did not canonicalise, and "ten/eleven
hundred" was eaten by the generic -ed removal-participle
except-final ("hundred" ends in -ed after a ten/eleven
except-value).

**Fix by structural class, not phrase list.** (1) Party
arithmetic forms join the full-value comparison in
`app/matcher-tail.tsx`: plus <number/pronoun/determiner>,
pronoun + number (us three, we two), bare for-<n>, <n>
people/guests, extra/additional person forms, bringing a
friend/someone — any party statement beyond the
single-person offer clarifies at every beat; "for me / just
me / for myself" commits. (2) Offsets generalise to any
distance: in/after N weeks/months/years/days, N
weeks/months + day, the <day/week/month> after (next),
next/last month/year, fortnight, plural-day counts,
non-December month names; the action-timing tail is
preserved. (3) HHMM (3–4 digit, leading zero, 24-hour),
hundred-form ("fourteen/fifteen/ten/eleven hundred") and
24-hour hour+minute word clocks are exact clock components:
matching forms canonicalise and commit (1030, 1400/fourteen
hundred, 1100/eleven hundred, neg 1500/fifteen hundred and
1000/ten hundred, slot wednesday 0915 picks the Wednesday
sooner chip), mismatching/exact-on-the-hour/invalid-digit
forms and meridiem part mismatches ("1030 pm", "two am")
clarify; a bare 24-hour at-hour names the offered hour;
hundred is exempt from the -ed removal-participle class.
(4) Willingness heads are the verb + pronoun + particle
class (count/sign/lock/book/pencil/slot/write/add/put +
me/us + in/up/down, lock it in) under the tail guard:
wrong-action/value tails clarify at confirm/cancel/move,
bare and right-action forms commit. (5) Preference finals
in every frame — <value> all day, all <value>, all the way,
heart-says, vote-is/gets-my-vote, hands-down, leaning — are
value-aware at every beat: non-offered clarifies (cancel-
confirm preference never affirms the cancel), matching
affirms/resolves; a residual all-day duration clarifies;
hands-down is exempt from the trailing-down antonym.
(6) Deference generalises to the as-you-see-fit /
think-best / in-your-hands family, with sit/bow/count-out
and skip/pass/miss-this-round withdrawal finals in the same
leak guard. (7) LOW clears: month + word-ordinal /
abbreviated-month dates canonicalise (december
seventeenth, dec 17, the 17th of december, december
eleventh at Sam; inconsistent day+date clarifies), marker +
clear final supersedes withdrawal/deference/preference/
party/offset prefixes (sit this one out / in your hands /
as you see fit, actually yes book it) while a marker final
naming an action not on offer clarifies, and bare offered
value + for me/us affirms at a yes beat.

Builder probe `scripts/verify-phase8-d34-fixround.mjs`
740/740 (all D-34 QA examples at confirmAM/PM, cancel, move,
neg, slot, handoff, several hundred fresh unseen party/
offset/HHMM/willingness/preference/deference/withdrawal/
date rotations, matcher 706, zero rejected/wrong-action
commits, zero leaks, clear 119/119, E2E Maya eleven D-34
confirm phrases store/advance nothing and clear december-
seventeenth/1030/heart completes, confirmPM 1030 stores
nothing and 1400/fourteen-hundred complete, Sam lock-me-in-
to-book / friday-all-day / cancel-at-1030 / as-you-see-fit
cancel nothing and clear cancel-friday-at-1100 /
lock-me-in-to-cancel cancel, callback-scene as-you-see-fit /
sit-this-one-out / in-your-hands / friday-all-day stay
Scheduled and clear resolves, negotiation clear "today at
1500" stores the callback, 390 px zero overflow, zero
console errors). The independent D-33 probe re-run on the
same build: 749/750, matcher 715, zero rejected commits,
zero leaks, clear 91/92 — the sole failure is that probe's
slot expectation `wednesday at 0915 -> ~wednesday`; the
Wednesday chip is labelled "I need something sooner"
(slotId wed-am), so the utterance picking that chip via the
canonicalised 9:15 clock cannot contain "wednesday" (the
builder probe asserts `~sooner`). Regression on the same
build: D-33 1012/1012, D-32 1411/1411, D-31 2265/2265,
D-30 2956/2956, D-29 2154/2154, D-28 885/885, D-27 773/773,
D-26 678/679, D-25 569/570 — the sole D-26/D-25 failure is
the documented superseded case ("book thursday afternoon
please" at a Thursday-morning confirm clarifies, the D-32
rule itself). Lint 0 errors (7 pre-existing warnings),
build clean. File sizes: matcher-lexicon.tsx 85,239 B,
demo.tsx 83,084 B, matcher-correction.tsx 75,937 B,
matcher.tsx 71,169 B, matcher-tail.tsx 57,112 B — all under
the 92,160 B cap with headroom. Preview deploy pending the
Vercel upload rate limit; production unchanged (HTTPS GET,
md5 `f08c92a6c5621a08eeb24cdbcd836f8d`). Independent re-QA
required before any production merge. Full builder report:
`docs/QA-REPORT-PHASE8-D34-FIXROUND.md`.

## 36. D-35 fix round (Dec 12, 2026)

Independent D-34 re-QA (`docs/QA-REPORT-PHASE8-D34-INDEPENDENT.md`,
NO-SHIP) found D-34 fixed but D-35: HIGH bare UK "half <hour>"
clock not a component ("book it at half eleven/nine/one/three/
twelve" booked Thu 10:30, "half two" booked Thu 14:00, Sam
"cancel it at half eleven" cancelled), HIGH late/early digit
clocks ("2230" / "22:30" / Sam "2300" / confirmPM "0200")
committing, HIGH preference finals "through and through /
any day / is the one" committing at neg/cancel/slot, MEDIUM
deference "over to you entirely/then" leaking at neg/handoff,
LOW over-clarification (h-notation matching clocks, "sharp"
finals, matching preference frames, however-you-want-it
supersede). Voice-confirmed at Maya confirm AM/PM and Sam
cancel-confirm. User approval on record Dec 11 ~1:08 p.m. EST
("Go ahead — fix it, and all later rounds too") covers
fix/test/push/QA rounds; production untouched, Preview only.
No Vercel calls this round — the upload API is rate-limited
(429 `api-upload-free`); Preview deploy is pending the limit
and will be re-run by the parent. Production was checked by
plain HTTPS GET only.

**Root cause.** The clock component modelled half/quarter
past/to but not bare UK half-<hour> (half past that hour:
"half ten" = 10:30) or h-notation; 24-hour notations
normalised through a 12-hour wrap (2230 → 10:30, 2300 → 11:00,
0200 → 2:00) with no part-of-day component, so they matched
the offered combo; preference finals had no through-and-
through / any-day / is-the-one / wins / money frames in the
value-aware guard (confirm/move/handoff clarified only by
accident of other rules — the neg/cancel/slot beat gap);
over-to-you was a farewell final in the lexicon but not in
the every-beat deference leak guard.

**Fix by structural class, not phrase list.** (1) Bare
half-<hour> is an exact clock component (hour:30): matching
"half ten" canonicalises and commits (bare "half ten" affirms
at a yes beat, never at cancel-confirm), every other
half-hour clarifies at every beat; past/to forms audited
(quarter/five/ten/twenty past/to already exact), bare
"quarter <hour>" clarifies rather than guessing a side.
(2) Every unambiguous 24-hour notation — HHMM, colon/digit-
pair hour ≥13 / leading-zero / 0, hundred-form, 24-hour
hour+minute words, h-notation, bare at-hour 13–23 — states
its part of day as a value component: 2230 / 22:30 / 2300 /
0200 / 22h30 / twenty-two-thirty clarify everywhere, matching
1030 / 1400 / 1100 / 1500 / fourteen hundred / 10h30 / 14h00 /
at-fourteen commit; the at-hour canonicalisation no longer
wraps 22 → "at ten"; invalid clocks (10h99, 25h30) clarify.
(3) Through-and-through / any-day / is-the-one / wins /
for-the-win / money-is-on / gets-my-backing preference finals
join the value-aware guard at EVERY beat symmetrically
(non-offered clarifies incl. cancel-confirm, matching
affirms/resolves), residual guard included; "through and
through" canonicalises to the every-time frame so removal
finals cannot eat a matching value. (4) The over-to-you
deference family joins the every-beat leak guard, supersede
preserved, wrong-action final clarifies. (5) LOW clears:
h-notation matching clocks, "sharp"/"on the dot" finals,
matching preference frames, "however you want it, actually
yes book it" supersede, double correction resolving to the
final value.

**Verification.** Builder probe
`scripts/verify-phase8-d35-fixround.mjs`: 487/487 (matcher
453, zero rejected commits, zero leaks, clear 104/104) —
every D-35 QA example at confirmAM/PM, cancel, move, neg,
slot, handoff plus fresh unseen rotations; E2E stubbed
SpeechRecognition (headless, no mic claimed): Maya half-
eleven/2230/22:30 and friday-through-and-through/over-to-you
store nothing, half-ten/10h30/however-supersede advance,
confirmPM half-two/0200 store nothing and 1400/14h00
advance, Sam half-eleven/2300/friday-preference cancel
nothing and 11h00 cancels, callback over-to-you/friday-
through-and-through stay Scheduled and clear resolves,
negotiation "today at 1500" stores, 390 px zero overflow,
zero console errors. D-34 independent probe re-run: 668/669,
zero rejected/leaks, clear 90/91, sole fail the double-
correction LOW since fixed. Regression: D-34 740/740, D-33 1012/1012, D-32 1411/1411, D-31
2265/2265, D-30 2956/2956, D-29 2154/2154, D-28 885/885,
D-27 773/773, D-26 678/679, D-25 569/570 — the sole
D-26/D-25 failure is the documented superseded case ("book
thursday afternoon please" at a Thursday-morning confirm
clarifies, the D-32 full-value rule itself), judged correct..
Lint 0 errors (7 pre-existing warnings), build clean. File
sizes: matcher-lexicon.tsx 85,239 B, demo.tsx 83,084 B,
matcher-correction.tsx 77,918 B, matcher.tsx 71,169 B,
matcher-tail.tsx 62,097 B — all under the 92,160 B cap.
Preview deploy pending the Vercel upload rate limit;
production unchanged (HTTPS GET, md5
`f08c92a6c5621a08eeb24cdbcd836f8d`). Independent re-QA
required before any production merge. Full builder report:
`docs/QA-REPORT-PHASE8-D35-FIXROUND.md`.

## 37. D-36 fix round (Dec 12, 2026)

Independent D-35 re-QA (`docs/QA-REPORT-PHASE8-D35-INDEPENDENT.md`,
NO-SHIP) found D-35 fixed but D-36: HIGH preference finals
"friday is my day / has my vote" committing the offered value
at slot/neg/Sam (beat asymmetry), HIGH exact-hour part-of-day
clock ("book it at ten in the morning" booked Thu 10:30) plus
approximator "ten thirty something" committing exact, MEDIUM
deference "back to you / your move / do as you please" (+
entirely forms) leaking at nearly every beat with wrong-action
supersede committing ("do as you please, actually move it",
Sam "back to you, actually book it"), LOW over-clarification
(clear 61/101). Voice-confirmed at Maya confirm, Sam
cancel-confirm and callback. User approval on record Dec 11
~1:08 p.m. EST ("Go ahead — fix it, and all later rounds too")
covers fix/test/push/QA rounds; production untouched, Preview
only. No Vercel calls this round — the upload API is
rate-limited (429 `api-upload-free`); Preview deploy is
pending the limit and will be re-run by the parent.
Production was checked by plain HTTPS GET only.

**Root cause.** The preference final-segment guard and the
residual guard carried separate, drifted frame lists, and
neither had is-my-day / has-my-vote — confirm/move/handoff
clarified only by accident of the smuggled-day rule, while at
slot/neg an earlier stated value filled the offered combo
first and at cancel-confirm the Friday object exemption ate
the day. The clock component treated an hour-only clock with
a part of day as the bare hour naming the offered hour
("at ten" for 10:30), so "ten in the morning" (stated 10:00)
matched; the approximator hedge class had "or something" but
not bare value-adjacent "something". Back-to-you / your-move /
do-as-you-please were in neither the every-beat deference
leak guard nor the marker-supersede prefix classes, and the
wrong-action supersede guard only fired for enumerated
guard-class prefixes, so a marker final naming a different
action than the beat committed the affirmed chip.

**Fix by structural class, not phrase list.** (1) ONE
preference-frame source (tail frames + head frames) now feeds
both the final-segment guard and the residual guard, so beat
coverage cannot drift: is-my-day / has-my-vote / takes-it /
takes-the-day / carries-the-day / vote-goes-to /
every-single-time / all-day-every-day / through-thick-and-
thin / for-life / is-the-winner / heart-or-mind-set-on /
noon-and-night join the audited frames value-aware at EVERY
beat symmetrically (non-offered clarifies incl. slot/neg/
cancel, matching affirms/resolves, cancel-confirm never
affirms, marker + clear final supersedes, wrong-action final
clarifies). (2) An hour-only clock carrying a part of day
(in the morning/afternoon/evening, o'clock, am/pm, digit or
word) states that exact hour: ten in the morning clarifies
at Thu 10:30, eleven in the morning commits at Sam 11:00,
two in the afternoon commits at Thu 14:00, three in the
afternoon / tomorrow ten in the morning resolve at neg; the
bare hour "at ten" still names the offered hour. An
approximator final after a stated value (something / ish /
or so / give or take / more or less / approx / thereabouts)
is the hedge class and clarifies, supersede preserved.
(3) The deference family generalises at every beat —
(over|back) to you, your move/turn/lead/call/choice/
decision/pick/shout, do as you please/wish/like, as you
please, floor is yours, ball is in your court, after you,
lead the way (+ entirely/then/now forms) — in the leak guard
and the supersede prefixes; ANY marker final at a value beat
naming a different action than the beat offers clarifies,
whatever the prefix class, and a lone wrong-action
imperative at a value beat clarifies ("move it" alone booked
at book-confirm). (4) LOW clears: matching preference
frames, word-clock sharp/on-the-dot ("ten thirty sharp",
"fourteen hundred sharp"), minutes-past/to ("thirty minutes
past ten"), digit-hundred ("15 hundred" neg, "14 hundred",
"11 hundred"; "23 hundred" clarifies), correction finals
keeping the prefix action ("book it at 2230, sorry 1030",
"cancel it at 2300, sorry eleven am", "twenty to eleven,
sorry half ten"), stacked negated days ("not friday, not
monday, thursday morning book it"), floor-is-yours supersede.
Slot "thursday at half past two" still clarifies — it states
2:30 against the offered 2:00, judged correct, not a clear.

**Verification.** Builder probe
`scripts/verify-phase8-d36-fixround.mjs`: 738/738 (matcher
706, zero rejected commits, zero leaks, clear 129/129) —
every D-36 QA example at confirmAM/PM, cancel, move, neg,
slot, handoff plus fresh unseen rotations; E2E stubbed
SpeechRecognition (headless, no mic claimed): Maya
back-to-you/your-move/do-as-you-please, ten-in-the-morning,
ten-thirty-something, friday-is-my-day/has-my-vote store
nothing, ten-thirty-sharp / back-to-you supersede /
thursday-morning-takes-it advance, confirmPM two in the
afternoon advances and one in the afternoon stores nothing,
Sam friday-is-my-day/has-my-vote, deference finals,
wrong-action supersede and eleven-something cancel nothing
and eleven in the morning cancels, callback back-to-you/
your-move/do-as-you-please/friday-is-my-day stay Scheduled
and clear resolves, 390 px zero overflow, zero console
errors. D-35 independent probe re-run: 575/576, zero
rejected/leaks, clear 100/101 (was 61/101), sole fail slot
"thursday at half past two" judged correct (stated 2:30 vs
offered 2:00). Regression: D-35 487/487, D-34 740/740, D-33
1012/1012, D-32 1411/1411, D-31 2265/2265, D-30 2956/2956,
D-29 2154/2154, D-28 885/885, D-27 773/773, D-26 678/679,
D-25 569/570 — the sole D-26/D-25 failure is the documented
superseded case ("book thursday afternoon please" at a
Thursday-morning confirm clarifies, the D-32 full-value rule
itself), judged correct. Lint 0 errors (7 pre-existing
warnings), build clean. File sizes: matcher-lexicon.tsx
85,239 B, demo.tsx 83,084 B, matcher-correction.tsx 80,770 B,
matcher.tsx 71,169 B, matcher-tail.tsx 67,751 B — all under
the 92,160 B cap. Preview deploy pending the Vercel upload
rate limit; production unchanged (HTTPS GET, md5
`f08c92a6c5621a08eeb24cdbcd836f8d`). Independent re-QA
required before any production merge. Full builder report:
`docs/QA-REPORT-PHASE8-D36-FIXROUND.md`.

## 38. D-37 fix round (Dec 12, 2026)

Independent D-36 re-QA (`docs/QA-REPORT-PHASE8-D36-INDEPENDENT.md`,
NO-SHIP) found D-36 fixed but D-37: HIGH "team <day>"
preference final committing the offered value at slot/neg/
Sam (confirm/move/handoff clarified; bare "team friday"
clarified), HIGH digit-attached meridiem hour-only clocks
("book it at 10am/11am" booked Thu 10:30, "3pm/1pm/4pm/12pm"
booked Thu 2:00, Sam "cancel it at 10am" cancelled Fri
11:00, move same), LOW over-clarification (clear 82/135 —
matching fresh preference frames and fresh deference/
preference supersede clarifying). Voice-confirmed at Maya
confirm, Sam cancel-confirm and callback. User approval on
record Dec 11 ~1:08 p.m. EST ("Go ahead — fix it, and all
later rounds too") covers fix/test/push/QA rounds;
production untouched, Preview only. No Vercel calls this
round — the upload API is rate-limited (429
`api-upload-free`); Preview deploy is pending the limit and
will be re-run by the parent. Production was checked by
plain HTTPS GET only.

**Root cause.** (1) "team <value>" was outside the single
preference-frame source, and team/friday are benign tokens,
so the residue backstop explained the whole utterance while
statedCombo read only the FIRST stated day: at slot/neg an
earlier offered value filled the combo first and the
rejected final committed; at cancel-confirm the Friday
object exemption ate the day; confirm/move/handoff
clarified only by accident of the smuggled-day rule. (2)
statedCombo had no digit-attached meridiem pattern — "at
10am" matched no clock branch, so only the meridiem
part-of-day component was read and any same-part hour
committed at confirm/move/cancel (spaced "10 am" and word
forms were exact; slot/neg/handoff clarified via other
guards; "today at 3:30pm" also committed the 3:00 callback).
(3) Fresh preference/deference frames were in neither the
frame source, the deference leak guard, nor the
marker-supersede prefix classes, so matching forms and
supersede clears clarified.

**Fix by structural class, not phrase list.** (1) Head
frames (go) team / long live and tail frames is-my-jam /
is-my-vibe / is-my-thing / is-king / is-queen / or-bust /
all-the-way-baby join the ONE preference-frame source
feeding the final-segment and residual guards, value-aware
at EVERY beat symmetrically (non-offered clarifies incl.
slot/neg/cancel, matching affirms/resolves, cancel-confirm
never affirms, marker + clear final supersedes, wrong-action
final clarifies, distinct alternative resolves its chip).
Residual path closed structurally: a final-day guard in the
tail guard makes the LAST stated day win whatever frame
carries it — a later distinct day that is not
negated/excepted, a source object ("move friday to thursday
morning"), or bare timing "today" is a stated final value;
a non-offered final clarifies ("thursday morning, friday"
at slot) and two distinct offered days with no
marker/rather/preference resolution are ambiguous and
clarify. (2) Digit meridiem clocks, attached or spaced,
hour-only or with minutes (10am, 10 am, 10 a m, 10:30am,
1030am, 10h30am, 2:00pm), parse as exact clock components
in statedCombo at every beat; matching forms canonicalise
to the offered clock word and commit (11am at Sam, 2pm at
confirmPM, 10:30am at confirmAM, 3pm/10am at neg), any
remaining non-fitting digit-meridiem clock clarifies
wherever it sits, invalid forms (13pm, 10:99am) clarify,
marker supersede and negated clocks preserved. (3) LOW
clears: matching fresh preference frames affirm/resolve;
fresh deference (ball-is-yours / you-drive / take-the-wheel
/ captains-call / dealer-decides / you-be-the-judge / over-
to-the-captain) clarifies at every beat in the leak guard
and supersedes with a marker + clear final (wrong-action
final clarifies); approximator supersede ("cancel it around
eleven, actually yes cancel it"), correction finals keeping
the prefix action ("book it at 2pm, sorry ten thirty am",
"book it at three pm, sorry two pm"), and leading discourse
"cancel that, book thursday morning" commit.

**Verification.** Builder probe
`scripts/verify-phase8-d37-fixround.mjs`: 676/676 (matcher
645, zero rejected commits, zero leaks, clear 154/154) —
every D-37 QA example at confirmAM/PM, cancel, move, neg,
slot, handoff plus fresh unseen rotations; E2E stubbed
SpeechRecognition (headless, no mic claimed): Maya 10am /
11am / 10:45am, team-friday, ball-is-yours, you-drive,
friday-is-my-jam, long-live-friday store nothing, 10:30am /
team-thursday-morning / ball-is-yours supersede advance,
confirmPM 2pm advances and 3pm stores nothing, Sam
team-friday / go-team-friday / cancel-at-10am / 11:30am /
take-the-wheel cancel nothing and 11am cancels, callback
team-friday / ball-is-yours / you-drive / friday-is-my-jam
stay Scheduled and clear resolves, 390 px zero overflow,
zero console errors. D-36 independent probe re-run:
563/563, zero rejected/leaks, clear 135/135 (was 82/135).
Regression: D-36 738/738, D-35 487/487, D-34 740/740,
D-33 1012/1012, D-32 1411/1411, D-31 2265/2265, D-30
2956/2956, D-29 2154/2154, D-28 885/885, D-27 773/773,
D-26 678/679, D-25 569/570 — the sole D-26/D-25 failure is
the documented superseded case ("book thursday afternoon
please" at a Thursday-morning confirm clarifies, the D-32
full-value rule itself), judged correct. Lint 0 errors (7
pre-existing warnings), build clean. File sizes:
matcher-lexicon.tsx 85,343 B, demo.tsx 83,084 B,
matcher-correction.tsx 81,914 B, matcher-tail.tsx 73,480 B,
matcher.tsx 71,169 B — all under the 92,160 B cap. Preview
deploy pending the Vercel upload rate limit; production
unchanged (HTTPS GET, md5
`f08c92a6c5621a08eeb24cdbcd836f8d`). Independent re-QA
required before any production merge. Full builder report:
`docs/QA-REPORT-PHASE8-D37-FIXROUND.md`.

## 39. D-38 fix round (Dec 12, 2026)

Independent D-37 re-QA (`docs/QA-REPORT-PHASE8-D37-INDEPENDENT.md`,
NO-SHIP) found D-37 fixed but D-38: HIGH Sam cancel-confirm
single Friday in a benign unknown frame committing the
cancel ("yes cancel it, only friday" / "friday world" /
"all friday everything" / "nothing but friday" / "only
friday, yes cancel it"; related "cancel friday thursday"
committed, reverse clarified), HIGH "midday" clock
committing a non-offered time ("book it at midday" at Thu
10:30 and Thu 14:00, "cancel it at midday" at Sam),
MEDIUM "you are the boss" / "youre the boss" / bare "boss"
deference committing at every beat, MEDIUM handoff
noon/midday clock leak, LOW over-clarification (clear
74/101). Voice-confirmed at Maya confirm, Sam
cancel-confirm and callback. User approval on record
Dec 11 ~1:08 p.m. EST ("Go ahead — fix it, and all later
rounds too") covers fix/test/push/QA rounds; production
untouched, Preview only. No Vercel calls this round — the
upload API is rate-limited (429 `api-upload-free`); Preview
deploy is pending the limit and will be re-run by the
parent. Production was checked by plain HTTPS GET only.

**Root cause.** (1) Only/world/everything/nothing-but are
benign residue tokens, the single stated Friday fit the
cancel combo, and the Friday object exemption ate the
preference final — the hole was frame-token-dependent
("friday energy/vibes only/mood" clarified by residue).
"cancel friday thursday" slipped the final-day guard
because the first day was exempted as a source object and
statedCombo read only it. (2) Noon/midday were benign
tokens parsed as no clock at all; midnight/twelve
clarified only by residue/combo accident, and the handoff
beat has no offered time to mismatch. (3) Boss deference
was in neither the leak guard nor the supersede prefix
classes, and boss is a benign token. Benign-token audit
found the same surface elsewhere: a bare trailing hour
("book it twelve/five", "get someone twelve") and a lone
wrong-action imperative with a benign tail ("book it five"
at Sam, "cancel it eleven" at confirm) committed any
offered slot.

**Fix by structural class, not phrase list.** (1) At
cancel-confirm a stated Friday affirms ONLY as the plain
cancel object ("cancel friday", "cancel it friday",
"cancel it on friday", "cancel the friday appointment",
"the friday appointment, cancel it", "friday cancellation
please") or a marker-superseded segment; Friday inside
any other segment/frame clarifies whatever benign tokens
carry it. The final-day guard's source-object exemption
is move-class/destination only, so a cancel verb naming
two days states both and the final day wins. Unknown-frame
preference tails (energy/vibes/mood/squad/world/
everything/only) and only/nothing-but heads join the ONE
preference-frame source, value-aware at every beat
(matching affirms/resolves, non-offered clarifies,
cancel-confirm never affirms). (2) Noon/midday/midnight
are exact 12:00 clock components in statedCombo at every
beat ("noon and night" stays the preference tail); a
matching noon/midday canonicalises to the offered clock
word if a 12:00 slot is ever offered — none currently, so
clarify everywhere, handoff included (any stated
clock/day/part there clarifies). (3) Boss deference joins
the leak guard: authority attribution ("you are the
boss", "boss decides") and a bare boss/captain final
segment clarify at every beat, address inside clear speech
("yes boss book it") commits, marker + clear final
supersedes. (4) A bare trailing hour must name an offered
combo's hour; a lone wrong-action imperative at a value
beat clarifies whatever tail it carries. (5) LOW clears:
matching unknown-frame finals, supersede after unknown
frame and after deference ("you decide, actually …"),
matching hrs/h clocks ("1030 hrs", "10:30 hrs", "1030h",
Sam "1100 hrs"; mismatching clarify), bare-no correction
between single stated values ("friday, no thursday
morning").

**Verification.** Builder probe
`scripts/verify-phase8-d38-fixround.mjs`: 518/518 (matcher
487, zero rejected commits, zero leaks, clear 150/150) —
every D-38 QA example at confirmAM/PM, cancel, move, neg,
slot, handoff plus fresh unseen rotations; E2E stubbed
SpeechRecognition (headless, no mic claimed): Maya
midday/noon/boss/bare-twelve/1430-hrs/only-friday/
friday-energy store nothing, 1030-hrs / vibes-only /
boss-supersede advance, confirmPM 1400-hrs advances and
midday stores nothing, Sam only-friday/friday-world/
cancel-friday-thursday/midday/boss/nothing-but-friday
cancel nothing and 1100-hrs cancels, callback
only-friday/boss/friday-energy stay Scheduled and clear
resolves, 390 px zero overflow, zero console errors.
D-37 independent probe re-run: 831/831 (matcher 800, zero
rejected/leaks, clear 101/101 — was 773/831, rejected 15,
leaks 10, clear 74/101). Regression: D-37 676/676, D-36
738/738, D-35 487/487, D-34 740/740, D-33 1012/1012,
D-32 1411/1411, D-31 2265/2265, D-30 2956/2956, D-29
2154/2154, D-28 885/885, D-27 773/773, D-26 678/679,
D-25 569/570 — the sole D-26/D-25 failure is the
documented superseded case, judged correct. Lint 0 errors
(7 pre-existing warnings), build clean. File sizes:
matcher-lexicon.tsx 85,372 B, matcher-correction.tsx
83,875 B, demo.tsx 83,084 B, matcher-tail.tsx 79,950 B,
matcher.tsx 71,169 B — all under the 92,160 B cap.
Preview deploy pending the Vercel upload rate limit;
production unchanged (HTTPS GET, md5
`f08c92a6c5621a08eeb24cdbcd836f8d`). Independent re-QA
required before any production merge. Full builder report:
`docs/QA-REPORT-PHASE8-D38-FIXROUND.md`.

## 40. D-39 fix round (Dec 12, 2026)

Independent D-38 re-QA (`docs/QA-REPORT-PHASE8-D38-INDEPENDENT.md`,
NO-SHIP) found D-38 fixed but D-39: HIGH Sam cancel-confirm
evaluative/vocative/chant Friday final committing the cancel
("yes cancel it, friday baby/great/perfect/love",
"friday friday friday", "cancel it friday friday"), HIGH
stated non-offered relative-time finals committing any
offered slot ("yes book it, this morning / end of day /
in ten minutes / first thing", slot "thursday morning,
tonight/yesterday/this week", neg "today at three, end of
day"), MEDIUM authority-noun deference committing at every
beat ("captain/manager/king/queen decides", "you are the
manager", "let captain decide", "manager chose"), MEDIUM
handoff stated-time leak ("get someone tonight/yesterday/
end of day/in ten minutes/first thing/this week"), LOW
over-clarification (clear 84/95). Voice-confirmed at Maya
confirm, Sam cancel-confirm and callback. User approval on
record Dec 11 ~1:08 p.m. EST ("Go ahead — fix it, and all
later rounds too") covers fix/test/push/QA rounds;
production untouched, Preview only. No Vercel calls this
round — the upload API is rate-limited (429
`api-upload-free`); Preview deploy is pending the limit and
will be re-run by the parent. Production was checked by
plain HTTPS GET only.

**Root cause.** (1) The Sam plain-object Friday test checked
only what preceded Friday, and evaluative/vocative tokens
(baby/love/great/perfect/…) plus day repetition are benign
residue, so a preference final for Friday read as the plain
cancel object. (2) Relative-time phrases are built from
benign tokens (end/first/minutes/tonight/yesterday/this/
week) and parsed as no stated time at all, so a final
segment naming a different time committed the offered slot;
the handoff beat has no offered time to mismatch. (3)
Boss/chief deference was guarded, but the rest of the
authority-noun family (captain/manager/king/queen, benign
address tokens) plus a decide/choose verb was in neither
the leak guard nor the supersede prefix classes.

**Fix by structural class, not phrase list.** (1)
Evaluative/vocative tails (baby/love/darling/great/perfect/
lovely/wonderful/amazing/brilliant/fantastic/awesome/
excellent and the wider evaluative adjective class, stacked
and intensified, "friday is great") join the ONE
preference-frame source, value-aware at every beat: matching
affirms/resolves ("thursday morning baby/great/perfect"
standalone too), non-offered clarifies, cancel-confirm
never affirms. Repeated-day chant is the same preference
frame (exact repeat only — "not thursday morning, thursday
afternoon instead" states two distinct values): matching
chant collapses and affirms, non-offered clarifies,
cancel-confirm never affirms; the guard runs before date
canonicalisation so a canonicalised date appositive
("cancel friday december eleventh") is not a spoken chant.
The Sam plain-object test is now exact on both sides —
after Friday only an object complement may follow
(morning / at eleven / appointment / one / polite), and
"yes cancel it, this/that friday" is not the plain object
while "cancel this/that friday" still is. (2) Relative-time
phrases are stated value components in statedCombo at every
beat, final segment wins: this-morning/afternoon/evening
and tonight name today at that part, yesterday/weekend a
non-offered day, end/close-of-day today evening, this-week
the week offset (today/tomorrow/existing Friday this week,
Wednesday/Thursday next week), first-thing an early
sub-part no chip offers at any beat (superseding the older
slot clear "thursday morning first thing" — the D-38
independent probe expects it to clarify at slot, so the
D-27/D-26/D-25 slot first-thing clears are now documented
superseded fails, safe direction), in/within-N-minutes/
hours and N-minutes-from-now an offset from now, early/
late/mid sub-part modifiers likewise outside a slot beat.
Matching relative values still affirm (neg "today at three,
this afternoon / this week"; Sam "yes cancel it, this
week"); a negated relative before a clear final rejects
only that time. Handoff included: any stated relative time
there clarifies, bare/now/asap/today still commits. (3)
The whole authority-noun family (boss/chief/captain/
manager/king/queen/leader/director/supervisor/governor/
president/principal/commander/general/colonel/sergeant/
officer/master/lord/lady/dealer/judge/head honcho/big
cheese) joins the leak guard: authority + decides/decided/
chose/chooses/will-decide/has-spoken/knows-best/says-so/
makes-the-call/calls-the-shots/is-in-charge/rules,
let-<authority>-decide/choose/pick, you-are-the-<authority>,
the authority's call/choice/decision, as-the-<authority>
wishes, over/back-to-the-<authority>, and a bare authority
final segment clarify at every beat; address inside clear
speech ("yes captain/chief/manager book it", "chief, yes
book it") commits. Marker + clear final supersedes every
new class (evaluative/chant/relative/authority/clock
prefixes join the supersede source — "friday great,
actually yes cancel it" and "book it at twelve thirty,
actually thursday morning book it" now resolve). (4) LOW
widening: chief/manager/king address, bare matching stated
value at a yes beat ("thursday at ten thirty please", "ten
thirty thursday please", "thursday morning please"),
standalone matching evaluative finals, slot sub-part
preference ("early morning" / "late afternoon" picks its
part chip), negated-relative distinct alternative.

**Verification.** Builder probe
`scripts/verify-phase8-d39-fixround.mjs`: 1468/1468
(matcher 1434, zero rejected commits, zero leaks, clear
219/219) — every D-39 QA example at confirmAM/PM, cancel,
move, neg, slot, handoff plus several hundred fresh unseen
rotations (39 evaluative tails, 22 authority nouns ×
deference patterns at every beat, relative-time finals at
every beat); E2E stubbed SpeechRecognition (headless, no
mic claimed): Maya captain-decides/manager-chose/queen/
end-of-day/this-morning/in-ten-minutes/first-thing/friday-
baby/tonight/thursday-afternoon-great store nothing,
thursday-morning-great / yes-chief-book-it / thursday-at-
ten-thirty-please advance and store, Sam friday-baby/
great/chant/captain-decides/end-of-day/manager-decides/
friday-darling cancel nothing and cancel-my-friday /
cancel-friday-morning / yes-chief-cancel-it cancel,
callback friday-baby/captain-decides/end-of-day/tonight/
manager-chose/in-ten-minutes stay Scheduled and clear
resolves, 390 px zero overflow, zero console errors.
D-38 independent probe re-run: 652/652 (matcher 619, zero
rejected/leaks, clear 95/95 — was 471/652, rejected 52,
leaks 108, clear 84/95). Regression: D-38 518/518, D-37
676/676 (one E2E timing flake on first run, green on
re-run), D-36 738/738, D-35 487/487, D-34 740/740, D-33
1012/1012, D-32 1411/1411, D-31 2265/2265, D-30 2956/2956,
D-29 2154/2154, D-28 885/885, D-27 772/773, D-26 676/679,
D-25 567/570 — the only failures are the documented
superseded cases: slot first-thing clears superseded by
D-39 (D-27 one, D-26/D-25 two each) and the long-documented
D-26/D-25 "book thursday afternoon please" case, all safe-
direction clarifies, no rejected commits. Lint 0 errors
(7 pre-existing warnings), build clean. File sizes:
matcher-tail.tsx 89,481 B, matcher-lexicon.tsx 86,021 B,
matcher-correction.tsx 85,587 B, demo.tsx 83,084 B,
matcher.tsx 71,169 B — all under the 92,160 B cap.
Preview deploy pending the Vercel upload rate limit;
production unchanged (HTTPS GET, md5
`f08c92a6c5621a08eeb24cdbcd836f8d`). Independent re-QA
required before any production merge. Full builder report:
`docs/QA-REPORT-PHASE8-D39-FIXROUND.md`.

## 41. Default-clarify flip (Dec 12, 2026)

User decision Dec 12 ~9:41 a.m. EST, plain words: "Flip to
default-clarify, freeze, move on." The matcher hardening
loop D-13→D-39 kept finding a new benign-token idiom class
each round; the ship bar flips. The matcher now commits
ONLY on clear affirmation carrying the matching value for
that beat (day/part/clock/action as offered). Everything
else — hedged, conditional, negated, idiomatic, deference,
chant/evaluative, stated-time mismatch, ambiguous, unknown
frame — clarifies or no-matches. New exotic phrasings that
clarify are a PASS, not a new defect round. User approval
Dec 11 ~1:08 p.m. EST ("Go ahead — fix it, and all later
rounds too") covers fix/test/push/QA; production untouched,
Preview only, no Vercel calls (upload API rate-limited,
429 `api-upload-free`; Preview pending the limit, parent
re-runs). Production checked by plain HTTPS GET only.

**Flip by burden inversion, not enumeration.** A final
default-clarify gate (`defaultClarifyGate` in
app/matcher.tsx) runs on every value beat (confirm/cancel/
move/slot/negotiation/handoff/callback) after the
correction rewrite and all D-1–D-39 guards, which stay
unchanged and are not weakened. A commit must (a) carry a
clear signal — affirmation head, action imperative, stated
matching value, willingness idiom, participle/soft head,
handoff person, sooner pick — and (b) explain every
dangerous-class token inside a recognised clear frame.
Dangerous tokens are benign vocabulary only safe inside a
specific frame (authority address, preference frame,
relative-time phrase, same/next/first/last/end, regular/
usual, possible/suitable/convenient, problem/worries,
check, person/someone, moment/month/year/week, jam/wheel/
ball/heart/vote/yours, decide/choose/pick, other/another/
different, true, …). The guards already null the bad
frames and rewrite the clear ones, so any dangerous token
still unexplained at the gate — in the corrected text or
in the original utterance, whose stripped final segment
the gate also judges (marker-superseded prefixes and
recognised clear frames explained) — is an unknown frame
and clarifies. Benign-token idiom frames with no clear
affirmation meaning (six of one, yeah right, fat chance,
in your dreams, flip a coin, ask my mum, check with the
boss, pending approval, in theory, sort/kind of, hopefully,
fingers crossed, without <verb>ing, keep the appointment/
it, instead-of/before/after a stated value as the final)
clarify however carried. Before the flip, a fresh probe of
dangerous-token tails after a clear affirmation committed
580 leaks across every beat ("yes book it, jam/wheel/ball/
heart/vote/yours/month/year/regular/possible/problem/
check/someone/end/first/…", "get someone, six of one/yeah
right/without booking it/keep the appointment"); after the
flip, zero. Clear-speech widening paired with the flip so
natural speech still commits: bare soft/participle
affirmation heads at a yes beat ("naturally", "willing",
"settled", "handled", "fair enough", "good job", "cheers",
"pencil me in", "sealed", "all set", "wrapped up", "in the
diary"), bare matching stated value incl. day/date alone,
clock+day+part, works/suits finals, what/how-about a
matching value, matching chant affirming ("thursday
thursday" at a Thursday confirm), handoff connect/transfer/
put-me-through, slot earlier/something-sooner/free-up.

**Verification.** Flip probe
`scripts/verify-phase8-default-clarify-fixround.mjs`:
3170/3170 (matcher 3136, zero rejected commits, zero
leaks, clear 453/453) — broad clear-speech battery at
every beat (natural affirmations, slot picks, cancel
confirms, callback times, corrections; clear commit rate
453/453), defect-class representatives D-13–D-39 at every
beat, dangerous-token/unknown-frame tails at every beat,
plus the full D-39 case set; E2E stubbed
SpeechRecognition (headless, no mic claimed) Maya/Sam/
callback as in §40, 390 px zero overflow, zero console
errors. Regression: D-39 1468/1468 (clear 220/220), D-38
independent 652/652 (clear 95/95), D-38 518/518, D-37
676/676, D-36 738/738, D-35 487/487, D-34 740/740, D-33
1012/1012, D-32 1411/1411, D-31 2265/2265, D-30 2956/2956,
D-29 2154/2154, D-28 885/885, D-27 772/773, D-26 676/679,
D-25 567/570 — only failures are the documented superseded
safe-direction clarifies (slot first-thing, D-27 one case,
D-26/D-25 two each; long-documented D-26/D-25 "book
thursday afternoon please"). No rejected commits anywhere.
Lint 0 errors (7 pre-existing warnings), build clean.
File sizes: matcher-tail.tsx 90,136 B, matcher-lexicon.tsx
86,021 B, matcher-correction.tsx 85,587 B, matcher.tsx
84,196 B, demo.tsx 83,084 B — all under the 92,160 B cap.
Preview deploy pending the Vercel upload rate limit;
production unchanged (HTTPS GET, md5
`f08c92a6c5621a08eeb24cdbcd836f8d`). Matcher frozen after
one independent verification round (clear speech still
matches + D-13–D-39 classes clarify; new exotic phrasings
that clarify are PASS) — builder does not self-certify
SHIP. Full builder report:
`docs/QA-REPORT-PHASE8-DEFAULT-CLARIFY-FIXROUND.md`.

## 42. Default-clarify fix round 2 (Dec 12, 2026)

Independent verification of the flip (§41) returned
NO-SHIP: fresh benign-token rejection frames committed at
every beat ("yes, pass", "yes, thanks but no", "yes,
without me", "yes but no", "yes, that will be the day",
"yes, diary is full", "yes, fully booked", "yes, booked
up", "yes, working then", "yes, absent", "yes,
impossible", "… , call me back about it" final at every
beat incl. a handoff leak, "book thursday at ten"
committing the offered 10:30) and clear speech matched
only 591/794 (74.4%) — soft/evaluative head + "please
<action> it", "i can do <matching value>", "i would like
<matching value> please", "alright/all right", bare
matching clock + please, "that suits me / fine by me",
handoff "i want to speak to someone / a real person /
operator / receptionist / front desk please" all
clarified. One scoped fix round against exactly those two
defect kinds, then re-verification; no new D-round, exotic
phrasings that clarify remain PASS. User decision Dec 12
~9:41 a.m. EST and standing approval Dec 11 ~1:08 p.m. EST
as §41; production untouched, Preview only, no Vercel
calls (upload 429).

**Wrong commits → clarify, by class** (gate in
app/matcher.tsx, classes in app/matcher-negation.tsx,
judged on the marker-superseded final segment so "pass on
this one, actually yes book it" still commits):
pass/decline finals ("pass", "i will pass", "pass on this
one", "give it a miss", "miss/skip it"), thanks-but-no and
no-thanks/no-thank-you finals, without-me/us, conflicted
"yes but/and no", sarcasm idiom "that will/would be the
day", unavailable-state finals (diary/calendar/schedule
full, fully booked, booked up/solid, working/away/busy/
travelling/absent/unavailable then, absent, impossible/
not possible), callback-request final ("call/ring/phone
me back about it" — a callback request is not an
affirmation; "call me back today at three" at the
negotiation beat still commits). A stated exact clock
must match an offered clock at confirm/move/slot/
negotiation/cancel-confirm beats: "book thursday at ten"
clarifies against offered 10:30, "see you thursday at
two" matches offered 2:00, digit clocks ("10:30am")
match, negated clocks and the pronoun "one" ("cancel the
friday one") are not clocks. One builder-regression clear
case is superseded by clock exactness in the safe
direction: D-38 "book it at ten" at the 10:30 confirm now
clarifies, same class as the verification's "book
thursday at ten" wrong commit.

**Clear widening → commit, by frame class.** Anchored
whole-utterance clear frames carrying the matching value
rewrite to the canonical form the existing pipeline
already commits (`clearFrameRewrite` in
app/matcher-negation.tsx); anything else is untouched and
every D-1–D-39 guard plus the flip gate still applies, so
a widened frame with a mismatched value ("i can do
thursday afternoon" at the morning confirm) or a
rejecting tail ("sure, please book it, pass") clarifies.
Frames: soft/evaluative head (sure/okay/ok/alright/all
right/sounds good/perfect/great/lovely/fine/good/
wonderful/excellent/brilliant/fantastic/definitely/
certainly/absolutely/of course/awesome/superb/…) +
"please <book|cancel|move> it" (comma or not) and head +
"go ahead and cancel it"; head + "i can do <matching
value>", standalone "i can do/make (it) <value>" and
"<value> i can do"; alright/all right standalone
(+please/thank you) at book/move/cancel/handoff;
bare matching clock/value + please ("ten thirty please",
"thursday ten thirty please", "two please", "half past
ten on thursday please"); "i would like/want <value>
please", "can i have <value> please", "the <value> one
please", "that one please", "not friday, thursday",
"thursday not friday", "actually/sorry/i meant <value>",
"make it/go with <value>", "see you <value>", "add me
for <value> please", "put <value> in the diary please",
"i am free <value>, book it", "that suits me", "that is
fine with me", "fine by me", "<clock> works", "all
confirmed thank you"; cancel equivalents ("remove/delete
my friday appointment please", "take me out of friday
please", "cancel eleven oclock friday", "yes, the friday
one, cancel it", "friday, cancel it please", "not keep
it, cancel it", "make it cancelled please", "confirmed,
cancel friday", "i cannot make friday, cancel it",
"cancel it please, i cannot attend" — bare "yes friday
cancel it" stays clarified per D-38); slot "as soon as
possible please" (sooner), "first one please", "the
later one please", "i prefer the morning/afternoon",
"not the afternoon, the morning please" and the reverse;
handoff "i want to speak to someone", "may i speak to
someone please", "a real person please", "operator/
receptionist/front desk please", "please get someone on
the line".

**Verification.** Independent probe re-run
(`scripts/verify-phase8-default-clarify-independent.mjs`):
3237/3237 (matcher 3199, rejected commits 0, leaks 0,
fresh-hunt wrong commits 0/1537, clear 794/794).
Regression: flip 3170/3170, D-39 1468/1468, D-38
517/518 (sole fail the superseded "book it at ten" clock
case above), D-37 676/676, D-36 738/738, D-35 487/487,
D-34 740/740, D-33 1012/1012, D-32 1411/1411, D-31
2265/2265, D-30 2956/2956, D-29 2154/2154, D-28
885/885, D-27 772/773, D-26 676/679, D-25 567/570
(D-27/D-26/D-25 sole fails documented superseded only;
no rejected commits anywhere). Builder probe
`scripts/verify-phase8-default-clarify-fixround2.mjs`:
671/671 (matcher 647, zero rejected commits, zero leaks,
clear 281/281) incl. widened-frame mismatch/rejecting-tail
guards and marker-supersede; E2E stubbed
SpeechRecognition Maya/Sam/callback (rejection finals
store/resolve nothing, clear widening advances/cancels/
resolves), 390 px zero overflow, zero console errors.
Lint/build/sizes/production in
`docs/QA-REPORT-PHASE8-DEFAULT-CLARIFY-FIXROUND2.md`.
Matcher freeze + base merge follow only after independent
re-verification passes; builder does not self-certify
SHIP.

## 43. Default-clarify fix round 3 (Dec 12, 2026)

Independent re-verification of fix round 2
(`docs/QA-REPORT-PHASE8-DEFAULT-CLARIFY-REVERIFICATION.md`,
probe `scripts/verify-phase8-default-clarify-reverification.mjs`)
returned NO-SHIP: builder claims reproduced on the prior
battery, but a fresh unseen battery found 100 wrong
commits (pass variants "giving it a miss / passing on
that / pass thanks", but-no variants "appreciate it but
no / sounds lovely but no", unavailable finals "I'm at
work then / meeting then / on shift then / hospital
then", no-go/no-good, keep "dont change it" — voice-
confirmed Maya/Sam/callback) and fresh clear speech at
240/351 = 68.4% ("I'm available Thursday morning, please
book it", "I'm free then, book it", "I'll take the ten
thirty please", "shift/change/reschedule it to Thursday
morning please", "I have to cancel Friday, sorry",
handoff "live person / agent / representative / customer
service / staff member / human being please"). The
pattern: widening/gating by enumerated frame class
passes the previous battery and fails the next unseen
one. Recommendation: one scoped round generalised by
family, then re-verify against BOTH independent probes.
No new D-class; exotic clarifiers PASS.

**Fix, by family grammar** (`app/matcher-negation.tsx`;
gate in `app/matcher.tsx` passes choices so finals are
beat-aware). Wrong commits → clarify: pass morphology
(pass/passing any subject/aux + tail, give/take a miss,
let it pass, sit/count/leave out, skip/decline it);
but-no (any head + but no/nope, but not <value>, but I
can't); unavailable/conflict place/activity-then
grammar ((subject+be) at/in/on + place/activity noun
class, bare activity noun + then, in meetings all
morning, working a shift, no cover then, clash/
commitment, diary says no) — every beat except
cancel-confirm, where adjudicated forms are the reason
to cancel, state finals ("working then", "diary full")
universal; no-go/no-good predicative; keep finals
(dont change/move/touch it, keep/leave it unchanged,
no change; dont-cancel clarifies except at book-
confirm); chant final (same day/part 3+) picks nothing
at slot/negotiation/cancel/handoff. Clear widening →
commit, anchored and value-checked: done-deal/you've-
got-it/consider-it-done/slang heads; availability
(I'm available/free/good for <value|then>), take/give-
me, reserve-verb class, slot-is-perfect, value suits/
works/will-do, attend, go-ahead-with-value, name-down;
move-verb class (shift/push/swap/change/reschedule/
transfer/switch) to <value> AM+PM; cancel-verb class +
Friday object grammar, modal have-to/must cancel,
confirming-cancellation, can't-attend tail; handoff
person-synonym class; slot give-me/later; negotiation
clock-in-part both values. Mismatched value or
rejecting tail still clarifies. Cross-probe conflict:
bare "yes scrap/ditch it" at cancel-confirm is clear in
the re-verification probe, a hunt final in the prior
independent probe — zero wrong commits on both wins,
it clarifies; scrap/ditch + Friday object commits.

**Verification.** Prior independent probe 3237/3237
(matcher 3199, rejected 0, leaks 0, hunt wrong 0/1537,
clear 794/794). Re-verification probe 2469/2471
(matcher 2439, rejected 0, leaks 0, hunt wrong 0/1347,
clear 349/351 = 99.4%, sole fails the scrap/ditch
conflict above). Builder probe
`scripts/verify-phase8-default-clarify-fixround3.mjs`
(own fresh rotations both directions): 540/540
(matcher 520, rejected 0, leaks 0, clear 88/88); E2E
stubbed SpeechRecognition Maya/Sam/callback, 390 px
zero overflow, zero console errors.
Regression: flip 3170/3170, fix-round-2 671/671,
D-39 1468/1468, D-38 517/518 (sole fail documented
superseded "book it at ten" clock case), D-36 738/738,
D-35 487/487, D-34 740/740 — all live local production
build. D-37 matcher 645/645 clear 154/154 live; its
E2E tail showed rotating timing flakes under shared-CPU
contention (672/676 then 675/676, ticket stored
correctly each time, matcher parts clean — same flake
class the re-verification report documented). Remaining
D-33–D-25 regression run as matcher harness (same
matcher code transpiled, probe case lists extracted,
beat choices replicated): D-33 982/982, D-32 1387/1387,
D-31 2242/2242, D-29 2109/2109, D-28 841/841 matcher
cases, zero wrong commits; D-27 728/729, D-26 632/635,
D-25 523/526 with sole fails the documented superseded
cases only ("thursday morning first thing", "first
thing thursday morning", "book thursday afternoon
please"). D-30 harness extraction is partial (228/228
extracted cases, zero wrong); its full browser probe
was not re-run this round. Zero rejected commits
anywhere in regression.
Lint/build/sizes/production in
`docs/QA-REPORT-PHASE8-DEFAULT-CLARIFY-FIXROUND3.md`.
Matcher freeze + base merge follow only after
independent re-verification passes against both probes;
builder does not self-certify SHIP.
