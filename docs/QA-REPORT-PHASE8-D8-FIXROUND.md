# PIP Phase 8 — D-8 fix-round builder report

Date: 2026-12-11. Builder fix round responding to
`docs/QA-REPORT-PHASE8-FIXROUND-INDEPENDENT.md` (CONDITIONAL SHIP:
D-1–D-7 fixed, new MEDIUM D-8 — negotiation matcher guesses on
negation / counter-offer). That re-QA report is copied into this
branch exactly as-is (md5 `c06ecfd2e32745de1b43444448b0c9fc`, verified
against the source copy before commit). Branch
`phase8-complete-flow`, code commit `4515a73` on top of `8b9a098`.
**Preview only — production and every alias untouched, no merge.**
Independent re-QA of this fix is still required before any production
decision; this report is builder evidence, not independent QA.

Preview: https://pip-ai-reception-desk-1zg62y57w-rtumma756.vercel.app
(`dpl_67c264ZUj25nzisoMmKDoEPor29X`, `target: null`, `alias: []` —
created by the existing `scripts/deploy-vercel.mjs` from an isolated
clean worktree; no alias moved,
`dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN` not re-pinned). Deploy log: 208
files uploaded, **no skipped files**. Preview `/` 200 (22,848 B);
served chunks contain the Phase 8 + D-8 markers ("Staff review
queue", "Apply suggested routing", "Callback agreed on the call",
`neg-offer-today`, `America/Toronto` ×2, "None on this ticket",
"skip the callback" — a D-8 clear-decline phrase that only exists in
the new matcher — "Would a callback today", "team follow-up
scheduled", "staff action wins"). Production
https://pip-ai-reception-desk-rtumma756.vercel.app `/` 200
(20,645 B, byte-identical before and after this deploy) with **zero**
Phase 8/D-8 markers in HTML or any served chunk — still Phase 7.
The VM cannot drive the Preview interactively; behaviour was verified
on a local production build of the exact code commit + Preview
HTTP/chunk identity, same limitation as independent QA.

## D-8 disposition — FIXED (builder-verified)

All matcher changes are in `app/voice.tsx`; no other product file
changed. Semantics are documented in `docs/PHASE8.md` §9.

- **The three defect phrases** (today-3 p.m. offer): "don't add it"
  now **declines** (was: agreed today 3 p.m.); "not perfect" now
  **no-matches/clarifies**, beat stays, no callback/status change
  (was: agreed); "no, tomorrow morning instead" now picks the
  **tomorrow-10 a.m. alternative** (was: declined the callback
  entirely). All three verified via the matcher hook and the last
  two also by stubbed voice end-to-end (below).
- **Fix shape, as required:** explicit day/time counter-offer is
  evaluated before any bare-"no" decline and before the yes rules;
  a negation guard runs before the yes/agree rules; the matcher
  never guesses. Scoped negation ("not today, tomorrow morning")
  rules out the negated value and honours the explicit alternative;
  re-asserting a negated value ("not tomorrow, tomorrow morning")
  and clear-decline-plus-time ("don't add it tomorrow morning")
  are contradictory → clarify.
- **Clear declines decline** (unambiguous at this beat): "don't add
  it", "do not add it", "no callback", "don't call me", "no thanks"
  / "no thank you" (the decline chip's own reply is "No callback
  needed, thanks", so "no thanks" is unambiguous here), "I don't
  need a callback", "not needed", "skip it", bare "no".
- **Ambiguous negations clarify** (no-match, beat stays, no
  callback/status change): "not perfect", "not really", "not
  good", "not today" / "not tomorrow" with no explicit alternative,
  "that doesn't work", "not sure", "don't know", "no, not today",
  "no, tomorrow" (bare-day counter-offer is still not enough — D-1),
  bare "never".
- **Explicit counter-offers pick the exact alternative only:**
  "no, tomorrow morning instead", "tomorrow morning instead",
  "make it tomorrow at 10", "tomorrow 10 a.m.", "yes but tomorrow
  morning", "not today, tomorrow morning", "tomorrow at ten",
  "ten", "morning"; on the tomorrow offer "no, tomorrow at four
  instead", "yes but tomorrow at four", "make it tomorrow at 4".
  Contradictory/ambiguous combos clarify: "tomorrow morning at
  three", "today at ten", "tomorrow afternoon" (today offer),
  "tomorrow at three" (today offer), "today or tomorrow".
- **D-1 preserved:** bare "tomorrow" during a today offer, bare
  "today" during a tomorrow offer, "yes tomorrow" / "yes today"
  against the wrong offer, ambiguous "afternoon" / "tomorrow
  afternoon" / "morning" / "ten" on the tomorrow offer all
  no-match; exact agree/alt/decline still work by tap and voice
  (chip replies spoken verbatim match their own chips).

## Other yes/no beat audit — same class found and fixed

Probed with the same negation/counter-offer matrix shape; fixed only
where the same clear opposite-guess defect existed:

- **Slot confirmation / slot pick / cancel (generic beats):**
  "don't book it" / "please don't book it" previously picked the
  book-it chip; "don't cancel it" at Sam's move/cancel beat
  previously picked Cancel; "not Thursday morning" / "not
  Wednesday" / "not sooner" previously picked the negated slot.
  Scoped negated phrases are now removed before the keyword rules,
  explicit alternatives after a negation still match ("not
  Thursday morning, Thursday afternoon instead", "don't cancel,
  Thursday morning"), two un-negated slot signals clarify
  ("Thursday morning or afternoon"), and token-overlap never runs
  under a negation. Also fixed in the same beat: "yes, cancel it"
  previously matched nothing at the cancel-confirm beat (cancel
  rule returned a null action match) and "yes, that's right"
  previously picked the "Yes, cancel it" chip; specific
  confirmation phrasing now picks its own chip. Intent/name
  negations probed too ("don't rebook", "not Maya Patel" clarify;
  "I didn't miss my appointment, I need to rebook" picks rebook).
- **Callback scene:** booked scene — "not perfect" previously
  confirmed, "don't change it" previously changed; now "not
  perfect" / "don't confirm" clarify with the scene staying
  Connected and the ticket still Scheduled, "don't change it"
  confirms (binary scene: explicit negated-other resolves to the
  remaining chip) and "that doesn't work" requests a different
  time (stays Scheduled, no silent rebook). Message scene —
  "don't book Thursday", "no help needed", and bare "no"
  previously guessed book/help; all now clarify, scene stays,
  ticket stays Scheduled. Chip replies and the declined-help fold
  (help → stays Scheduled, team-follow-up outcome, same ticket)
  re-verified by stubbed voice.
- **Handoff:** "don't get someone" / "not a person" / "I don't
  need a human" previously accepted the handoff; now they decline
  it. "not sure" / "please don't" previously accepted via
  sure/please; now clarify. Contradictory "no, get someone"
  clarifies. Chip replies unchanged; decline continues intake.
- **Case reference:** "not 1042" / "don't pick 1042" previously
  picked 1042; now clarify. "not 1042, it ends in three" picks
  1043, "it ends in two, not three" picks 1042, both-candidates
  still clarifies.

No other matcher behaviour was changed; unrelated matchers
(names/intents beyond the negation guard, token-overlap threshold,
recognition lifecycle) are untouched.

## Checks

`scripts/verify-phase8-d8-fixround.mjs` (headless Chromium, stubbed
clock, stubbed `SpeechRecognition`/`getUserMedia` — no mic, real
audio never claimed): **154/154 passed** against the local
production build of `4515a73`:

- 52 negotiation cases on the today offer + 22 on the tomorrow
  offer (matrix above), via the `__pipMatchSpeech` hook;
- voice integration: "not perfect" leaves the beat in place with
  clarify feedback and byte-identical ticket status/callback, then
  "no, tomorrow morning instead" agrees the alternative and the
  finished ticket is Scheduled with
  `callbackAt = Tomorrow · Sat, Dec 12 · 10:00 AM (morning)`,
  `callbackSource: "in-call"`; "don't add it" by voice declines →
  Resolved, no callback invented; agree/alt/decline taps;
- other-beat matrices: intent 5, name 4, case reference 9, slot
  11, confirm 7, handoff 10 + decline-continues-intake, Sam
  branch 6 + cancel-confirm 4;
- callback scene by stubbed voice on seeded tickets: booked
  negations stay Connected/Scheduled then "don't change it"
  confirms → Resolved; "that doesn't work" → different time,
  stays Scheduled; chip-reply change; message negations stay,
  help stays Scheduled with team follow-up, book reply resolves;
- 390 px zero overflow at negotiation; zero in-app console/page
  errors (external GIF tunnel failures filtered, as in prior
  rounds).

Regression: `scripts/verify-phase8-fixround.mjs` (D-1–D-7 +
blocked items: Toronto timezone/boundary/DST, timeline
dedupe/order, approve prefill, case-reference row, agreed-history,
dashboard counts, staff note, handoff routing/order, alt/decline
taps, 390 px, console) **53/53 passed** on the same build.
`next build` clean, `tsc --noEmit` clean (after build), lint
0 errors / 7 pre-existing warnings. The Phase 5-era
`scripts/verify-fixround.mjs` is stale against Phase 8
(`?fresh=1` now re-opens the tour by design and that probe does
not dismiss it again); it was not used as evidence.

File sizes (cap 92,160, all under): business 38,200 · callback
23,306 · demo 83,084 · layout 625 · page 15,170 · panels 7,947 ·
review 12,999 · scenarios 14,942 · share 2,347 · speech 12,768 ·
tour 8,231 · voice 40,174 (was 29,145; the only file that grew).

Clinic identity, Simulated labelling, localStorage-only, free tier,
and honest labelling are unchanged — this round touches matcher
logic only.

## Limitations

Real audio/recognition accuracy, iOS Safari push-to-talk, and the
60 s cap end-to-end remain phone-only (user phone test in real
Safari is the final proof per the pre-handover gate; hosted-DB gate
items N/A, localStorage-only). Preview verified by HTTP/chunk
identity + local exact-commit behaviour, not interactive drive.
390 px is emulation, not a device. Negation handling is
phrase-scoped, not full language understanding: unusual phrasings
outside the probed matrix clarify rather than guess, by design.
Independent re-QA of the D-8 fix is still required before any
merge/production decision.
