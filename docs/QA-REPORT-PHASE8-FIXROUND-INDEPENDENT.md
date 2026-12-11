# PIP Phase 8 fix round — independent re-QA report

Date: 2026-12-11. Independent re-QA (not the builder, not the fix-round
author). Branch `phase8-complete-flow`, HEAD `8b9a098` (fix code
`b6a538f`, builder report `8b9a098`), verified in a separate clean
worktree from `origin/phase8-complete-flow`; the main workspace
(`pip-rebrand-wholesome`, dirty concurrent tree) was not modified,
checked out, stashed, or cleaned. Preview
https://pip-ai-reception-desk-m1gptuig2-rtumma756.vercel.app
(`dpl_4KwCL57WN9fYJCVsVZ7Hmia4DcCK`). Production and every alias
untouched by this re-QA; no product code modified; the only commit
from this re-QA is this report.

## Verdict: CONDITIONAL SHIP

All seven original defects D-1–D-7 are fixed and independently
verified, both originally-blocked items now pass, and full Phase 1–8
regression held. **Do not merge to production yet:** adversarial
matcher probing found one new defect of the same class as D-1
(D-8 below — negated/counter-offer speech is guessed into the
opposite chip). It is a small, contained matcher fix; independent
re-QA of that fix should precede any production decision. Preview
phone test may proceed in parallel — real audio/recognition/iOS
remain phone-only (Limitations).

## Counts

**196 checks: 193 passed, 3 failed, 0 blocked.**
189 headless behaviour checks (own Playwright probes written for this
re-QA — builder/fix-round probe code was not read or reused —
stubbed `SpeechRecognition`/`getUserMedia`, fake advancing clock,
device-timezone emulation, seeded pre-Phase-8 localStorage, two tabs
in one context, iOS-UA + desktop recognition configuration, 390px
emulation, reduced-motion emulation, real CSV/JSON downloads read
back, local production build of exact HEAD `8b9a098`) + 7
static/identity checks. The 3 failures are the 3 phrases of new
defect D-8. Three of my own probe expectations were wrong and are
counted by observed correct behaviour, stated here for honesty:
"not today, tomorrow morning" safely no-matches/clarifies (not a
guess); at Toronto 23:59 all today callback slots are correctly
past-dropped leaving only tomorrow; a stored "Slot booked" plus a
later "Slot adjusted by staff" are two real events, not a derived
duplicate. One invalid probe assertion (CSV header matched its own
"Needs human" column) was discarded and re-probed correctly via JSON.

Method note: the VM cannot drive the Preview interactively; Preview
was verified by HTTP/chunk identity plus local exact-commit
behaviour, same limitation as the original independent QA.

## D-1–D-7 disposition (all FIXED, independently verified)

- **D-1 matcher day-match — FIXED.** Today-3 p.m. offer (alt tomorrow
  10 a.m.): "tomorrow", "tomorrow afternoon", "yes tomorrow",
  "tomorrow at three", bare "today", "today at four", "today or
  tomorrow" all no-match; by stubbed voice each leaves the beat in
  place with clarify feedback, sets no callback, and does not change
  ticket status. Tomorrow-3 p.m. offer (alt tomorrow 4 p.m.): bare
  "today", bare "tomorrow", "yes today", ambiguous "afternoon" /
  "tomorrow afternoon", "morning", "ten" all no-match (voice-verified
  for "today" and "afternoon"). Exact answers still match by voice
  and tap: "today at three"/"three"/"yes" agree, "ten"/"tomorrow
  morning" alt, "four" alt on the tomorrow offer, decline tap and
  voice. Agree/alt/decline taps verified; agreed ticket ends
  Scheduled with `callbackSource: "in-call"`, declined ends Resolved
  with post-call scheduling offered. (But see new D-8: negation and
  counter-offer phrasing outside the original defect's scope still
  guesses.)
- **D-2 Toronto time — FIXED.** Device Asia/Kolkata at 20:38 IST
  (= 10:08 EST) now gets the **today** 3:00 p.m. Toronto offer.
  Callback slot lists are byte-identical across Asia/Kolkata /
  America/Toronto / UTC devices at the same instant, with Toronto
  dates. Negotiation boundary verified on a Kolkata device: Toronto
  14:29 offers today, 14:30 offers tomorrow. Toronto midnight:
  23:59 EST drops all (past) today slots, 00:01 EST rolls "Today"
  to the new Toronto date. DST verified via slot dates: spring
  forward 2026-03-08 01:30 EST and 03:30 EDT, fall back 2026-11-01
  01:30 EDT and 01:30 EST — correct Toronto today/tomorrow in all
  four. Staff-adjust slot labels are Toronto dates on a Kolkata
  device; displayed clinic timestamps render Toronto time (Dec 11,
  10:08 AM, not Kolkata 8:38 PM); export filename uses the Toronto
  date even when the Kolkata device is already on the next day
  (`pip-tickets-2026-12-11.csv` at Toronto Dec 11 23:30). Stored
  label format unchanged: a pre-fix label displays verbatim with
  exactly one "· Toronto time" suffix.
- **D-3 derived duplicate timeline — FIXED.** In-call-agreed ticket:
  detail timeline, real CSV download, and real JSON download each
  show exactly one callback event ("Callback agreed on the call",
  timestamped) and zero invented "Callback scheduled". After staff
  callback adjustment: zero "Callback scheduled"; the two events
  present are the two real ones (agreed + adjusted, both
  timestamped in JSON). Slot history likewise shows one stored
  "Slot booked" + one "Slot adjusted by staff", no derived twin.
  Builder wording "exactly one callback event … before and after
  staff adjust" is imprecise for the after state (two real events),
  but the product behaviour is correct honest history.
- **D-4 rapid staff order — FIXED.** Real back-to-back clicks
  Approve → adjust-slot (~60 ms apart) list "Slot approved by staff"
  before "Slot adjusted by staff"; adjustment returns the ticket to
  Reviewed. Handoff before the first reply still lists "Inbound
  call captured" first in detail and in the exported JSON timeline,
  with no duplicate inbound event.
- **D-5 approve prefill — FIXED.** Declined-negotiation ticket →
  Mark reviewed → Approve (no callback): scheduler purpose becomes
  the approved-slot purpose exactly once, approval invents no
  callback, and scheduling from there stores that purpose once with
  `callbackSource: "post-call"`. A purpose staff typed themselves is
  never overwritten by the approval sync. Re-approval after adjust
  keeps exactly one "approved slot" in the purpose (idempotent).
- **D-6 case reference row — FIXED.** Maya review summary shows
  "Case reference / 1042" alongside Need / Preferred / Slot proposed
  / Callback / Routing; Jordan shows the honest "None on this
  ticket".
- **D-7 agreed-in-call history — FIXED.** After staff adjusts an
  in-call-agreed callback: `callbackSource: "staff-adjusted"` with
  `callbackAgreedInCall: true` preserved; CSV "Callback agreed in
  call" stays Yes, JSON stays `true`.

Originally blocked items, now verified: **staff-note save persists**
(note on ticket record and visible in detail) and **exact dashboard
counts** (seeded Total 2 / Open 0 / Scheduled 0 / Resolved 1 /
Cancelled 1; also live 1-ticket Scheduled counts).

## New defect

### D-8 MEDIUM — negotiation matcher guesses on negation / counter-offer

Same beat, same "matcher never guesses" rule (PHASE8.md §2/§8) as
D-1, outside the day-match cases the fix round covered. Against the
today-3 p.m. offer (matcher hook, own probes):

- "don't add it" → **agrees** to today 3 p.m. (the yes-rule matches
  "add it" inside the negation).
- "not perfect" → **agrees** to today 3 p.m. ("perfect" yes-rule,
  negation ignored).
- "no, tomorrow morning instead" → **declines the callback
  entirely** ("No callback needed") instead of picking the
  tomorrow-10 a.m. alternative the caller asked for (decline rule
  fires on leading "no" before the counter-offer is considered).

Repro: drive Maya to the negotiation beat (Toronto morning), speak
any phrase above (or evaluate the matcher). The first two set a
callback the caller just refused; the third loses a callback the
caller wanted. Fix shape: a negation guard before the yes-rule
(don't/do not/not/never + yes-phrase → no-match or decline), and
evaluate an explicit day/time counter-offer before the bare-"no"
decline. Severity MEDIUM by D-1's own standard (opposite-intent
guess); blocks production merge, not Preview/phone test. No other
new defects found.

## Regression coverage (Phase 1–8, all passing unless noted)

- **Hero/tour/share/fresh:** hero + Simulated labelling, tour step
  1→2, Skip closes and sets seen flag, share button present,
  `?fresh=1` clears tickets, strips the param, resets tour-seen so
  the tour shows.
- **Scenarios:** Maya case reference tap 1042 and 1043; Jordan
  new-patient to negotiation; Sam reschedule (negotiation offered,
  decline → Resolved) and Sam cancel (skips negotiation, Cancelled,
  excluded from queue, no review/scheduler/simulate actions);
  Decline → message ticket.
- **Handoff:** accept before first reply (Needs human, R1 Nurse
  Alex, one ticket, Inbound-first timeline detail + export), decline
  continues intake at the same beat.
- **Voice capture (stubbed):** matched advances, not-matched saves +
  clarifies + beat stays, listening timer counts, talk time recorded
  on the voice turn, desktop `continuous=true`, iOS UA
  `continuous=false` with push-to-talk hint, 60 s cap under a stubbed
  clock saves the heard words to the transcript with the
  long-message note (by design it does not match/advance). Real
  audio/recognition accuracy not claimed.
- **Negotiation + post-call scheduling:** agree/alt/decline tap +
  voice (D-1 above); post-call scheduling stores purpose +
  `post-call` source (D-5 above).
- **Simulated outbound callback:** confirm → Resolved +
  `callbackCompletedAt`; different-time → stays Scheduled, no silent
  rebook; declined-ticket book → Resolved with Thursday 10:30 slot;
  declined-ticket "I need help with something else" → stays
  Scheduled, no Needs-human flag, team-follow-up outcome, same
  ticket; scene Simulated-labelled with Toronto-time purpose card.
- **Review queue:** filter counts All/New/Reviewed/Approved and
  per-filter rows, approve disabled before review with stated
  reason, Mark reviewed → Approve sequence with reviewer/timestamp,
  adjust slot/callback after approval → Reviewed + re-approve,
  cancelled excluded with no review actions.
- **Routing:** R4 Priya (Maya/Sam), R3 Dr. Lee (Jordan), R1 Nurse
  Alex (handoff), R2 Nurse Alex (clinical caller words by voice:
  "prescription results"); visible rules; manual re-assign wins and
  survives live re-files with the routing record + "manually
  re-assigned" note visible; handoff after manual assignment keeps
  the assignee and logs the routing suggestion; pre-Phase-8 tickets
  not retro-routed, suggestion + Apply records R2 honestly, existing
  assignee kept until applied, derived New, cancelled excluded, no
  fabricated review/routing/timestamps in UI or export.
- **Replay / staff-status-wins / final cancel:** Replay resets
  picker to Warm US, Answer keeps picked Calm, mid-line switch,
  mute/pause toggles; inbox Mark-resolved during a live call wins
  over re-file with transcript still filed; final Sam cancel still
  ends Cancelled.
- **Two-tab:** storage-event refresh with visible notice in tab 1,
  merge-by-id keeps both tickets after a stale-tab write, allocation
  skips taken PIP-1005.
- **Timeline/inbox/dashboard/search/settings:** timeline order and
  dedupe (D-3/D-4); inbox filters, detail closes when filter
  excludes its ticket; dashboard exact counts; search finds ticket
  by callback source, routed-to, routing reason, review state, and
  case reference, with a no-match empty state; settings empty-name
  refusal inline and save reflected.
- **Exports:** real CSV/JSON downloads read back — new columns/fields
  (Review state, Routed to, Routing reason, Callback source,
  Callback agreed in call; JSON routingRule/assigneeSource/
  reviewUpdatedAt/reviewedBy), old-ticket blank/null conventions,
  cancelled reviewState blank/null, tap-only talk time blank CSV /
  null JSON with no "0:00", Toronto-date filename.
- **Multi-call integrity:** Maya then Jordan in one profile —
  exactly 2 tickets, distinct ids, earlier ticket byte-stable, no
  phantoms.
- **390px / aria / focus / reduced motion / labelling / console:**
  zero horizontal overflow at negotiation and with queue/dashboard
  (emulation), aria-pressed on filter chips and voice picker,
  keyboard Tab lands on an interactive element, reduced-motion load
  renders, Simulated labelling throughout, zero in-app
  console/page errors across all probe contexts — the only console
  errors were sandbox-tunnel failures loading the external
  raw.githubusercontent.com GIFs (poster-covered, pre-existing).

## Sizes / identity / build

- File sizes independently verified, builder claims exact, all
  under the 92,160 cap: business 38,200 · callback 23,306 · demo
  83,084 · layout 625 · page 15,170 · panels 7,947 · review 12,999 ·
  scenarios 14,942 · share 2,347 · speech 12,768 · tour 8,231 ·
  voice 29,145.
- Preview `/` 200 (22,848 B, matches builder); served chunks contain
  Phase 8 + fix markers: "Staff review queue", "Apply suggested
  routing", "Callback agreed on the call", `neg-offer-today`,
  `America/Toronto` ×2, "None on this ticket", "team follow-up
  scheduled", "staff action wins", "Would a callback today".
  All 15 negotiation/help MP3s (4 lines + `cb-done-help`, ×3 voices)
  served 200 from Preview at byte sizes identical to local.
- Production `/` 200 (20,645 B, unchanged); **zero** Phase 8/fix
  markers in HTML or any served chunk — production still Phase 7,
  untouched by this re-QA. No alias moved, no merge,
  `dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN` not re-pinned.
- Fresh `next build` clean; `tsc --noEmit` clean after build (the
  pre-build run fails only on the generated `LayoutProps` type,
  which the build generates — builder's "tsc clean" holds in the
  normal build-then-check order); lint 0 errors / 7 pre-existing
  warnings.

## Limitations / not tested

Real audio, real recognition accuracy, iOS Safari push-to-talk on
device, and the user's phone test in real Safari (final proof per
the pre-handover gate; hosted-DB gate items N/A, localStorage-only).
Preview interactive drive (HTTP identity + local exact-commit
behaviour instead). 390px and reduced motion are emulation, not a
device. Same-ticket two-tab transcript interleaving remains
documented last-writer-wins. The 60 s cap was verified with a
stubbed clock/recognition, not a real 60-second utterance.

## Recommendation

Small fix round for D-8 only (negation guard + counter-offer before
bare-"no" decline, with matcher cases for the three phrases above),
independent re-QA of that fix, then production merge decision +
phone test. D-1–D-7 need no further work; no other Phase 8 claim
failed verification.
