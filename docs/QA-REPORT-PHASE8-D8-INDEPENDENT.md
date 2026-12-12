# PIP Phase 8 D-8 fix round — independent re-QA report

Date: 2026-12-11. Independent re-QA (not the builder, not the D-8
fix-round author). Branch `phase8-complete-flow`, HEAD `fd198e5`
(D-8 code `4515a73`, builder report `fd198e5`), verified in a separate
clean worktree from `origin/phase8-complete-flow`; the main workspace
(`pip-rebrand-wholesome`, dirty concurrent tree) was not modified,
checked out, stashed, or cleaned. Preview
https://pip-ai-reception-desk-1zg62y57w-rtumma756.vercel.app
(`dpl_67c264ZUj25nzisoMmKDoEPor29X`). Production and every alias
untouched by this re-QA; no product code modified; the only commit
from this re-QA is this report.

## Verdict: CONDITIONAL SHIP

**D-8 as specified is fixed** — every phrase in the D-8 matrix, the
other-beat same-class claims, D-1 preservation, and the full
Phase 1–8 regression pass independently (below). **Do not merge to
production yet:** adversarial probing of *unseen* negation phrasings
(the generalization challenge) found one new defect of the same class
(D-9 below — a negated explicit time/slot is still guessed into the
negated chip when the negation is not in the scoped patterns the fix
recognises, e.g. "today at three doesn't work" agrees to today 3 p.m.).
It is the same small, contained matcher fix shape; independent re-QA
of that fix should precede any production decision. Preview phone
test may proceed in parallel — real audio/recognition/iOS remain
phone-only (Limitations).

## Counts

**315 behaviour checks: 303 passed, 12 failed, 0 blocked**, plus
static/identity checks (build/tsc/lint/sizes/Preview/production/MP3s,
all passing). Own headless-Chromium probes written for this re-QA —
builder/fix-round probe code was not read or reused — stubbed
`SpeechRecognition`/`getUserMedia`, fake advancing clock,
device-timezone emulation, seeded pre-Phase-8 localStorage, two tabs
in one context, iOS-UA + desktop recognition configuration, 390 px
emulation, reduced-motion emulation, real CSV/JSON downloads read
back, local production build of exact HEAD `fd198e5`. The 12 failures
are all D-9 opposite-intent guesses (8 negotiation, 4 slot/Sam).
Honesty notes: four of my own probe expectations were wrong and are
counted by observed correct/safe behaviour — "yes today" on a today
offer correctly agrees (D-1 only bars the wrong day); "not three,
two" (case ref), "no Thursday morning, sooner please" and "no sooner,
Thursday afternoon" (slot) safely clarify instead of honouring the
explicit alternative (a missed match, not a guess). Two probe
artifacts (CSV "0:00" inside "10:00 AM"; inbox-filter check counting
queue/dashboard rows) were re-probed correctly and pass. One
load-timing flake (old-ticket queue row) passed on immediate rerun.

Method note: the VM cannot drive the Preview interactively; Preview
was verified by HTTP/chunk identity plus local exact-commit
behaviour, same limitation as prior independent QA.

## D-8 disposition — FIXED as specified (independently verified)

Today-3 p.m. offer (alt tomorrow 10 a.m.), matcher hook + stubbed
voice + taps:

- **Clear declines decline only:** "don't add it", "do not add it",
  "no callback", "don't call me", "no thanks" / "no thank you",
  "I don't need a callback", "not needed", "skip it", bare "no"
  (plus "skip the callback", "please don't add a callback", "nope",
  "never call me", "I don't want a callback", "do not call" from the
  unseen set). All nine specified phrases also verified end-to-end by
  stubbed voice: call advances, ticket Resolved, no callback invented.
- **Ambiguous negations clarify, nothing changes:** "not perfect",
  "not really", "not good", "not today" / "not tomorrow" with no
  alternative, "that doesn't work", "not sure", "no, tomorrow",
  bare "never" (plus "don't know", "no, not today"). Nine of these
  spoken sequentially by stubbed voice on one beat: beat stays with
  clarify feedback every time, ticket status/callback byte-unchanged.
- **Explicit counter-offers pick the exact alternative:**
  "no, tomorrow morning instead", "tomorrow morning instead",
  "make it tomorrow at 10", "tomorrow 10 a.m.", "yes but tomorrow
  morning", "not today, tomorrow morning" — voice-verified to end
  Scheduled, `callbackAt` Tomorrow · Sat, Dec 12 · 10:00 AM,
  `callbackSource: "in-call"`, `callbackAgreedInCall: true`.
  Contradictory "not tomorrow, tomorrow morning" and "don't add it
  tomorrow morning" clarify. Tomorrow-offer counter-offers
  ("no, tomorrow at four instead", "yes but tomorrow at four",
  "make it tomorrow at 4") pick the tomorrow-4 p.m. alternative;
  "no, tomorrow morning instead" / "tomorrow at ten" on that offer
  clarify (no such chip), as do its declines/negations.
- **D-1 preserved:** bare "tomorrow" / "today" against the wrong
  offer, "tomorrow afternoon", "yes tomorrow", "tomorrow at three"
  (today offer), ambiguous "afternoon" / "morning" / "ten" (tomorrow
  offer) all no-match; exact agree/alt/decline still work by tap and
  by voice (chip replies spoken verbatim match their own chips).

## Other yes/no beats — builder claims verified

- **Slot/confirm:** "don't book it" / "please don't book it" /
  "not perfect" / "that doesn't work" clarify at confirm; "not
  Thursday morning" / "not Thursday" / "not Wednesday" / "not
  sooner" never pick the negated slot; "not Thursday morning,
  Thursday afternoon instead" picks the alternative; two un-negated
  signals ("Thursday morning or afternoon") clarify.
- **Sam branch/cancel-confirm:** "don't cancel it" clarifies,
  "don't cancel, Thursday morning" moves, "yes, cancel it" and
  "yes, that's right" pick their own chips; cancel by voice skips
  negotiation, ends Cancelled, no callback. Move-confirm negations
  clarify.
- **Callback booked scene (stubbed voice):** "not perfect" /
  "don't confirm" / "not sure" stay Connected/Scheduled; "don't
  change it" confirms → Resolved + `callbackCompletedAt`; "that
  doesn't work" (and "no, that time doesn't work") requests a
  different time, stays Scheduled, no silent rebook.
- **Callback message scene:** "don't book Thursday" / "no help
  needed" / bare "no" clarify, scene and Scheduled status stay;
  "I need help with something else" stays Scheduled with the
  team-follow-up outcome, no Needs-human flag, same ticket; book
  reply resolves with the Thursday slot.
- **Handoff:** "don't get someone" / "not a person" / "I don't need
  a human" decline and intake continues at the same beat; "not sure"
  / "please don't" / contradictory "no, get someone" clarify; accept
  before first reply → Needs human, R1 Nurse Alex, one ticket,
  "Inbound call captured" first in the timeline.
- **Case reference:** "not 1042" / "don't pick 1042" / "no 1043" /
  "never 1042" clarify; "not 1042, it ends in three" → 1043; "it ends
  in two, not three" → 1042; both candidates clarify. Intent/name
  negations ("don't rebook", "not Maya Patel") clarify.

## New defect

### D-9 MEDIUM — negated explicit time/slot still guessed into the negated chip (unseen phrasings)

Same "matcher never guesses" rule (PHASE8.md §2/§9) as D-1/D-8,
outside the scoped negation patterns the D-8 fix recognises
("not today/tomorrow…", "not Thursday morning" work). When a verb or
other words sit between the negation and the explicit value, or the
negation follows the value, the explicit value wins and the caller
gets exactly what they refused. Negotiation beat, today offer
(matcher hook; "not in the morning" also confirmed by stubbed voice
end-to-end — callback set for tomorrow 10 a.m.):

- "not in the morning" → **alt** (tomorrow morning)
- "no ten" → **alt**; "don't do tomorrow morning" → **alt**;
  "ten is no good" → **alt**
- "no three" → **agree**; "no today at three" → **agree**;
  "today at three doesn't work" → **agree**; "three is no good" →
  **agree**

Slot/Sam beats (same class; "don't book Thursday morning" also
voice-confirmed — advanced to confirm with Thursday 10:30 booked):

- "don't book Thursday morning" → **picks Thursday morning**
- "Thursday morning doesn't work" → **picks Thursday morning**
- "don't move it to Thursday afternoon" → **picks that move**
- "no cancel, Thursday afternoon" → **picks Cancel** (the opposite
  of the stated alternative)

These are natural phrasings, not exotic ones — "today at three
doesn't work" and "Thursday morning doesn't work" are exactly how a
caller declines an offered time. Severity MEDIUM by D-1/D-8's own
standard (opposite-intent guess); blocks production merge, not
Preview/phone test. Fix shape: a negation anywhere in the utterance
that scopes over an explicit day/time/slot value must remove that
value from consideration (or clarify) before any explicit-value
rule fires — including trailing negations ("…doesn't work",
"…is no good") and verb-mediated ones ("don't book/move/do …",
"no <value>"). Safe behaviour elsewhere in the unseen set is good
and should be preserved: "absolutely not", "not a chance", "I'd
rather not", "maybe later", "can we do Friday instead", "how about
tomorrow at noon", "tomorrow at eleven", "today at five instead",
"yes but not today", "stop calling me", "no calls please", "cancel
the callback", "hmm", "whatever you think" all clarify rather than
guess; clear synonyms ("nope", "never call me") decline. No other
new defects found.

## Regression coverage (Phase 1–8, all passing unless noted)

- **Hero/tour/share/fresh:** hero + Simulated labelling, tour
  Next/Skip sets seen flag, share button, mood strip `aria-pressed`,
  `?fresh=1` shows tour, strips param, clears tickets.
- **Scenarios:** Maya case ref 1042 and 1043; Jordan new-patient →
  negotiation decline → Resolved; Sam reschedule-confirm and Sam
  cancel (skips negotiation, Cancelled, no callback); Decline →
  message ticket → post-call schedule → callback scene.
- **Voice capture (stubbed):** interim "Heard:", listening timer
  counts, matched advances with "You said:", talk time on the voice
  turn, no-match saves + clarifies + beat stays, desktop
  `continuous=true`, iOS UA `continuous=false`, 60 s cap under
  stubbed clock saves the heard words with the long-message note and
  does not advance. Real audio/recognition not claimed.
- **Negotiation/post-call/outbound:** agree/alt/decline tap + voice
  (above); post-call scheduling stores purpose + `post-call` source;
  outbound booked/message variants (above), Simulated-labelled.
- **Review queue/approval/adjust:** filter counts, approve disabled
  before review with stated reason, Mark reviewed → Approve with
  reviewer/timestamp, adjust slot and callback after approval →
  Reviewed + re-approve path, approval timeline + purpose prefill
  (D-5), case-reference row incl. honest "None on this ticket" (D-6),
  cancelled excluded.
- **Routing/manual/old ticket:** R4 Priya (Maya), R3 Dr. Lee
  (Jordan), R1 Nurse Alex (handoff), R2 Nurse Alex (clinical words
  "prescription results" by voice); visible rules; manual re-assign
  sets `assigneeSource: "manual"`, keeps routing record +
  "manually re-assigned" note; pre-Phase-8 seed not retro-routed,
  derived New, suggestion + Apply records R2, cancelled excluded,
  no fabricated review/routing in export.
- **Replay/staff-wins/two-tab/multi-call:** Replay resets picker to
  Warm US; pause → "Play voice", mute → "Voice muted" and back;
  inbox Mark-resolved during a live call wins over re-file with
  transcript still filed; two-tab storage refresh keeps one ticket,
  no phantom; earlier ticket byte-stable across a second call.
- **Timeline D3/D4, Toronto D2, D5/D6/D7:** in-call-agreed ticket
  has exactly one callback event and zero derived "Callback
  scheduled" in detail, CSV, and JSON, before and after staff
  adjust; rapid Approve → adjust lists approval first; staff adjust
  keeps `callbackAgreedInCall: true` with
  `callbackSource: "staff-adjusted"` (D-7). Kolkata-device today
  offer, slot lists byte-identical across Kolkata/UTC devices,
  14:29/14:30 Toronto boundary, Toronto midnight rollover, DST
  spring-forward and fall-back slot dates correct.
- **Inbox/dashboard/search/settings/exports:** inbox status filters
  (Cancelled empty, Resolved shows), dashboard present with counts,
  search by routed-to + no-match empty state, settings empty-name
  refusal and save, staff note persists; real CSV/JSON downloads
  read back — Toronto-date filenames, new columns/fields, cancelled
  reviewState null, tap-only talk time blank CSV / null JSON.
- **390 px / aria / focus / reduced motion / labelling / console:**
  zero horizontal overflow at negotiation (emulation), keyboard Tab
  lands on an interactive element, reduced-motion renders,
  Simulated labelling throughout, zero in-app console/page errors
  across all probe contexts — the only console errors were
  sandbox-tunnel failures loading the external
  raw.githubusercontent.com GIFs (poster-covered, pre-existing).

## Sizes / identity / build

- File sizes independently verified, builder claims exact, all under
  the 92,160 cap: business 38,200 · callback 23,306 · demo 83,084 ·
  layout 625 · page 15,170 · panels 7,947 · review 12,999 ·
  scenarios 14,942 · share 2,347 · speech 12,768 · tour 8,231 ·
  voice 40,174.
- Preview `/` 200 (22,848 B, matches builder); served chunks contain
  Phase 8 + D-8 markers: "Staff review queue", "Apply suggested
  routing", "Callback agreed on the call", `neg-offer-today`,
  `America/Toronto` ×2, "None on this ticket", "skip the callback",
  "Would a callback today", "team follow-up scheduled",
  "staff action wins", "How routing works". All 15 negotiation/help
  MP3s (4 lines + `cb-done-help`, ×3 voices) served 200 from Preview
  at byte sizes identical to local.
- Production `/` 200 (20,645 B, unchanged); **zero** Phase 8/D-8
  markers in HTML or any served chunk — production still Phase 7,
  untouched by this re-QA. No alias moved, no merge,
  `dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN` not re-pinned.
- Fresh `next build` clean; `tsc --noEmit` clean after build; lint
  0 errors / 7 pre-existing warnings.

## Limitations / not tested

Real audio, real recognition accuracy, iOS Safari push-to-talk on
device, and the user's phone test in real Safari (final proof per
the pre-handover gate; hosted-DB gate items N/A, localStorage-only).
Preview interactive drive (HTTP identity + local exact-commit
behaviour instead). 390 px and reduced motion are emulation, not a
device. Same-ticket two-tab transcript interleaving remains
documented last-writer-wins. The 60 s cap was verified with a
stubbed clock/recognition, not a real 60-second utterance.

## Recommendation

Small fix round for D-9 only (negation scoping over explicit
day/time/slot values, including trailing and verb-mediated
negations, with matcher cases for the twelve phrases above),
independent re-QA of that fix, then production merge decision +
phone test. D-8 as specified needs no further work; no other
Phase 8 claim failed verification.
