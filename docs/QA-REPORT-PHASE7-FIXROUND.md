# PIP Phase 7 fix round — builder report (defect D-1)

Date: 2026-12-11. Builder fix round responding to
`docs/QA-REPORT-PHASE7-INDEPENDENT.md` (CONDITIONAL SHIP 94/98, one Medium
defect). **Preview only — production alias untouched, no merge.** Independent
re-QA of the timeline/export slice, live-browser UAT on the new Preview, and
the user's phone test in real Safari are still owed before any production
merge.

- **Fix commit:** `abe9694` (pushed to `origin/main`), one file:
  `app/business.tsx` (+19/−9, comment included). `app/demo.tsx` unchanged at
  89,379 B (cap 92,160); `app/business.tsx` 32,277 B.
- **New Preview:** https://pip-ai-reception-desk-4rwpwy1rs-rtumma756.vercel.app
  (deployment `dpl_B4rUatXbmHeKmppfPi4LSNEcyVPV`, `target: null`,
  `alias: []` — a Preview, nothing re-pinned).
- **Production:** https://pip-ai-reception-desk-rtumma756.vercel.app —
  verified still Phase 6 (below).

## Root cause

`deriveTimeline` merged derived-first: it started from events derived from
the ticket's current fields and let a stored event replace its derived twin
only when the twin had no timestamp — with `callback-scheduled` explicitly
excluded from replacement, so the stored scheduled event (and its timestamp)
was discarded in favour of the un-timestamped derived one. The derived
`callback-completed` carries a timestamp (from `callbackCompletedAt`) but no
detail, so it never matched the stored one (same type, with detail) and both
rendered; likewise the derived un-timestamped `needs-human` sat beside the
stored, timestamped `human-handoff`. Stored data was always correct —
display/export derivation only.

## The fix (local to `deriveTimeline`)

The merge is now **stored-first**: stored events are the record, and a
derived event is added only when no stored equivalent exists —

- same type stored → derived twin suppressed (inbound, ticket-created,
  case-reference, slot-booked, callback-scheduled, callback-completed);
- `needs-human` is covered by a stored `human-handoff` (or `needs-human`);
- `outcome` is the one repeatable type whose derived form is the ticket's
  *current* outcome, so it fills in only when no stored outcome already
  says exactly that (the two legitimate outcomes — inbound, then callback —
  both stay, in chronological order; the inbound outcome now correctly
  precedes "Callback scheduled");
- repeatable stored history is preserved as recorded: a re-scheduled
  callback shows both stored "Callback scheduled" events, timestamped, with
  no derived third;
- pre-Phase-7 tickets derive exactly what they did before — inbound/created
  from `createdAt`, slot/callback/outcome un-timestamped ("—" / `at: null`),
  Toronto label gained, no invented purpose or timestamps. An old ticket
  that completes a callback in Phase 7 keeps its honestly un-timestamped
  derived "Callback scheduled" once, gains one timestamped
  "Callback completed", and shows the final outcome once.

Detail view, CSV (`formatTimeline`), JSON, and search all read the same
`deriveTimeline`, so they agree by construction — and were verified to agree
from real downloads (below).

One deliberate non-change: a message ticket whose callback ends in "help"
has no stored flag event, so the derived "Needs human" (un-timestamped)
still fills that genuine gap, once, beside the timestamped
callback-completed/outcome that record the flagging. Intake-handoff tickets
no longer show it — the stored "Human handoff (simulated)" covers it.

## Verification (builder, headless)

`npm run build` exit 0; `npm run lint` exit 0, 0 errors, 6 pre-existing
warnings. Behaviour probes: own Playwright script (33 checks) against a
local production build of `abe9694` (`next build` + `next start`), stubbed
`SpeechRecognition` + fake `getUserMedia`, recorded audio `play()` calls,
real CSV/JSON downloads read back from disk, 390 px viewport emulation.
**33/33 PASS.**

Timeline states, each read from the ticket-detail DOM:

- Inbound-only (Maya, reference 1043): inbound → created → case-reference →
  slot-booked → outcome, once each, all timestamped.
- Scheduled-not-completed: "Callback scheduled" once, timestamped, with
  custom purpose + Toronto time; no completed; inbound outcome sorts before
  it. Re-scheduling shows exactly the two stored scheduled events.
- Completed callback (Maya, stubbed-voice confirm): **completed once
  timestamped, scheduled once timestamped** (D-1 fixed), two outcomes,
  order scheduled < completed < final outcome, same ticket Resolved.
- Different-time (Jordan): stays Scheduled; completed/scheduled once each
  timestamped; final outcome logged.
- Message follow-up (declined Maya → schedule → book on callback):
  slot-booked/completed/scheduled once each timestamped, Resolved.
- Handoff (Jordan accept): "Human handoff (simulated)" once timestamped,
  **no derived "Needs human" item** (D-1 fixed); after schedule + help
  callback, still once each, flag retained.
- Cancelled (Sam): no slot/callback events, each label once, all
  timestamped, no Simulate action in detail.
- Seeded pre-Phase-7 tickets: booked+scheduled derives honestly
  (unstamped slot/scheduled/outcome, Toronto label, no invented purpose);
  message ticket with no `createdAt` derives only callback+outcome;
  cancelled derives inbound/created/outcome only. Old booked ticket
  completing a callback and old message ticket ending in help both produce
  single, correctly-stamped (or honestly unstamped) events as described
  above.

Spot regression in the same run: all 3 scenarios E2E; callback scene
confirm (voice) + different-time + book + help; multi-call integrity in one
profile (6 tickets PIP-1001…1006 across Maya/Jordan/Sam/decline/handoff/
decline, earlier tickets byte-identical after every later call); real
CSV + JSON downloads parsed back — JSON timeline types/timestamps and the
CSV timeline field agree with the detail view (scheduled/completed once
each, both timestamped; seeded export keeps `at: null` for the old derived
scheduled event and `callbackPurpose: null`); 390 px zero horizontal
overflow with the timeline rendering; zero console/page/local-request
errors (the two concept GIFs load from GitHub raw and fail through this
VM's proxy — excluded, pre-existing, noted in the scope audit).

## Preview + production identity (HTTP)

Fetched over HTTP through the egress proxy (headless Chromium on this VM
cannot navigate to the Preview — tunnel failure, as independent QA found):

- New Preview HTTP 200; 7 JS chunks, 658,568 B (old Preview 658,519 B —
  different fingerprint); all Phase 7 markers present ("Simulate callback
  call", "Simulated callback — no real call is placed", "1042 or 1043",
  "Speak to a person", "Needs human", "Toronto time", "Callback purpose",
  "Ticket timeline", "Case reference"). The compiled `deriveTimeline` in
  the served chunk is the stored-first coverage logic
  (`"needs-human"===a.type ? c.some(… "human-handoff" …) : …`), where the
  old Preview's chunk still carries the derived-first merge with the
  `"callback-scheduled"!==b.type` exclusion — the fix is what the Preview
  serves, not just what the repo contains.
- Production HTTP 200; 7 JS chunks, 637,697 B — byte-for-byte the Phase 6
  fingerprint independent QA recorded; **zero** Phase 7 markers (the
  string "Callback scheduled" exists in Phase 6's scheduler confirmation
  and is not a Phase 7 marker). Production alias untouched; nothing was
  re-pinned.

## Limitations (plainly)

- Headless has no mic/speakers: real audio, real recognition accuracy, and
  iOS push-to-talk are **not** verified here — voice was stubbed
  recognition plus recorded `play()` targets, never heard audio. The
  user's phone test in real Safari is the final proof.
- Behaviour ran on the identical local production build; the Preview
  itself was verified over HTTP (identity + compiled fix), not driven in
  a browser. Live-browser UAT on the new Preview is still owed.
- 390 px is viewport emulation, not a real device.

## Recommendation

Independent re-QA of the timeline/export slice on the new Preview
(completed-callback booked + message variants, handoff, old-ticket
derivation, exports), then live-browser UAT + the user's phone test, then
merge. Production stays on Phase 6 until then.
