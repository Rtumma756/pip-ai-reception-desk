# PIP Phase 8 — independent QA report

Date: 2026-12-11. Independent QA (not the builder). Branch
`phase8-complete-flow`, HEAD `7339639` (builder commits `4786f09`,
`875e04e`, `7339639`; `d6281e6` docs only). Preview
https://pip-ai-reception-desk-h1ta2b392-rtumma756.vercel.app
(`dpl_HRJNYWSHJcTv6YQhJEKHcnMcouYB`). Production and every alias
untouched by this QA; no product code modified.

## Verdict: CONDITIONAL SHIP

Core Phase 8 flows work end to end and Phase 1–7 regression held in
every scenario probed. **Do not merge to production** until a fix round
closes D-1–D-3 (matcher guessing, device-local "Toronto time", derived
duplicate timeline event) and independent re-QA passes; D-4–D-7 should
ride the same round. Preview phone test may proceed in parallel —
real audio/recognition/iOS remain phone-only (below).

## Counts

**149 checks: 138 passed, 9 failed, 2 blocked/not verified.**
143 headless behaviour checks (own probes, stubbed
`SpeechRecognition`/`getUserMedia`, local production build of exact
HEAD `7339639`) + 6 static/identity checks. Failures map to defects
D-1–D-7 (9 failing checks, 7 defects). Blocked: staff-note save
(probe could not reliably open the note form — detail toggle; code
path present, not claimed) and exact dashboard count assertion
(probe selector; queue counts and dashboard history verified).

Method: fresh `tsc`/`lint`/`build`; own Playwright probes (not builder
probe code) across fresh contexts, seeded pre-Phase-8 localStorage,
two tabs in one context, iOS-UA + desktop recognition configuration,
390px emulation, reduced-motion emulation, real CSV/JSON downloads
read back, HTTP identity checks of Preview vs production. Headless
limits, plainly: no mic/speakers — real audio, real recognition
accuracy, iOS push-to-talk on device, and the 60 s cap end-to-end are
**not verified**; voice judged via stubbed results, "You said:" lines,
timers, and MP3 metadata. 390px is emulation, not a device. The VM
cannot drive the Preview interactively; Preview verified by HTTP/chunk
identity (below) + local exact-commit behaviour.

## Defects

### D-1 MEDIUM — negotiation matcher guesses: bare "tomorrow" agrees to TODAY 3 p.m.
Morning Toronto offer (today 3:00 p.m., alt tomorrow 10:00 a.m.):
stubbed voice "tomorrow" set `callbackAt = Today · Fri, Dec 11 ·
3:00 PM`, `callbackSource: in-call`. The caller said the opposite day;
the matcher must never guess (PHASE8.md §2). Cause: `app/voice.tsx`
negotiation rules map bare `today|tomorrow|three` to callback-agree
before checking which day was offered. Same shape: "tomorrow
afternoon" in the morning also agrees to today. Fix: day words must
match the offered day; ambiguous day-only answers are no-match.

### D-2 MEDIUM — "Toronto time" is computed from device-local time
Device timezone Asia/Kolkata (20:38 IST = 10:08 EST): offer read
"Would a callback **tomorrow** at 3:00 p.m. Toronto time work?" —
Toronto today 3 p.m. was still ahead. `negotiationFor()` in
`app/demo.tsx` (and `callbackSlots()` in `app/callback.tsx`, same
pattern) uses local `Date` fields and labels them Toronto time. On a
Toronto-set phone this is invisible; any other timezone gets a wrong
day/time under a Toronto label. Fix: compute in America/Toronto.

### D-3 MEDIUM — derived duplicate "Callback scheduled" timeline event
In-call-agreed ticket detail timeline (and CSV/JSON export) shows both
"Callback agreed on the call — Today · … 3:00 PM" (timestamped) and a
second derived "Callback scheduled — Today · … 3:00 PM" with "—"
timestamp. `deriveTimeline()` (`app/business.tsx`) derives
`callback-scheduled` from `callbackAt` and only suppresses it when a
stored event of the same type exists; in-call/staff-adjusted events
have different types, so the duplicate is invented. Violates the
honest-derived-timeline rule (PHASE8.md §5/§6a). Fix: any stored
callback event covers the derived one.

### D-4 LOW — rapid staff actions reorder in timeline
Approve then adjust-slot within ~1 s: timeline lists "Slot adjusted by
staff" **before** "Slot approved by staff". The sequence-aware sort
applies event rank to any pair within 1 s (non-transitive comparator),
not just the filing moment it was built for. Real clicks >1 s apart
are unaffected. Fix: rank-order only same-filing-moment event types,
or sort by timestamp with rank as tiebreak within a few ms.

### D-5 LOW — approve with no callback does not prefill scheduler purpose
Declined-negotiation ticket → Mark reviewed → Approve: scheduler
purpose inputs still read "Confirm the rebooked appointment" (no
"approved slot"), though PHASE8.md §1 promises the approved purpose
pre-fills the scheduler. Approval state itself is correct and no
callback is invented. Likely scheduler local state not refreshed from
the ticket after approval.

### D-6 LOW — review panel intake summary omits case reference
Maya ticket (case reference 1042 stored, shown elsewhere) review panel
lists Need / Preferred / Slot proposed / Callback / Intake notes /
Routing — no case-reference row, which PHASE8.md §1 includes in the
intake summary staff review against.

### D-7 LOW — staff callback adjust erases agreed-in-call history
After staff adjusts an in-call-agreed callback,
`callbackAgreedInCall` is set `false` (`app/demo.tsx` adjustCallback);
CSV "Callback agreed in call" goes blank and JSON `false`, losing the
fact the callback was agreed on the call (timeline still shows it).
`callbackSource: staff-adjusted` already records the adjustment; the
history flag should survive.

## What passed (evidence summary)

- **Review queue/approval:** filters All/New/Reviewed/Approved with
  counts, empty states, row data (slot/callback/assignee/review state
  as text); approve disabled before review with stated reason; Mark
  reviewed → Approve sequence with reviewer + timestamp; adjust slot
  or callback after approval returns to Reviewed with timeline events;
  re-approve purpose gains "· approved slot" exactly once; cancelled
  excluded from queue and has no review actions.
- **Negotiation:** today-3 p.m. offer + chips in Toronto morning;
  tomorrow-3 p.m. + alt tomorrow-4 p.m. under fake clock 16:00 EST;
  agree/alt/decline by tap and stubbed voice; no-match voice stays and
  sets nothing; agreed callback on same ticket (`in-call`,
  agreedInCall, purpose, timeline), finished ticket Scheduled, Phase 7
  outbound callback confirms → Resolved, one ticket; declined
  negotiation → Resolved → post-call scheduling (`post-call`); Sam
  cancel and handoff skip negotiation.
- **Routing:** R4 Priya (Maya/Sam/declined), R3 Dr. Lee (Jordan), R1
  Nurse Alex (handoff), R2 Nurse Alex (clinical caller words by voice:
  "prescription results"); visible rules list; shown in queue rows,
  panel, timeline; manual re-assign wins, routing record + timeline
  remain; pre-Phase-8 seeded tickets not retro-routed, suggestion +
  Apply works (incl. R2 clinical suggestion), existing assignee kept
  until applied, no fabricated review/routing/timestamps; old
  non-cancelled derive New, cancelled excluded.
- **Polish:** Replay resets picker to Warm US, Answer keeps picked
  Calm; `?fresh=1` clears tickets, strips param, resets tour-seen so
  tour shows; inbox Mark-resolved during live call wins over re-file
  with hint, transcript still files, final Sam cancel stays Cancelled;
  two-tab storage-event refresh with notice, merge-by-id keeps both
  tickets after stale-tab write, allocation skips taken PIP-1005.
- **Phase 7 folds:** declined → schedule → simulate → "I need help with
  something else" stays Scheduled, no Needs-human, completion in
  timeline/outcome ("team follow-up scheduled"), same ticket, closing
  line text matches; handoff before first reply: "Inbound call
  captured" precedes handoff in detail and exported timeline, no
  dup/missing (but see D-3/D-4 for other timeline cases).
- **Exports/search:** real downloads read back — CSV adds Review
  state, Routed to, Routing reason, Callback source, Callback agreed
  in call; JSON equivalents incl. routingRule/assigneeSource; old
  ticket reviewState "New" derived, routed blank/null, cancelled
  reviewState blank/null; tap-only talk time blank CSV / null JSON, no
  0:00; search indexes review state, routing reason, caller,
  preferred, transcript.
- **Regression Phase 1–7:** hero/moods/share fresh link, tour
  next/skip/seen, all scenarios incl. Maya case reference (tap 1042,
  voice 1043, voice no-match not guessed), Jordan, Sam
  reschedule/cancel, Decline message ticket, handoff accept/decline,
  voice You said/matched/not matched, listening timer counting,
  callback scheduling/purpose/Toronto label, outbound callback
  confirm + different-time (stays Scheduled), inbox
  filters/detail/assign, settings empty-name refusal, multi-call
  one-profile integrity (earlier ticket byte-stable, no
  renumber/phantom), voice picker/mid-call switch/mute/pause, 390px
  zero overflow (negotiation + queue/dashboard), aria-pressed/labels,
  keyboard focus, reduced-motion load, honest Simulated labelling,
  zero in-app console/page errors (only sandbox-tunnel GitHub-raw GIF
  failures, poster-covered, pre-existing).
- **Voice configuration:** iOS UA → `continuous=false`
  (push-to-talk), desktop → `continuous=true`, stubbed.
- **Build/static:** `tsc --noEmit` clean; lint 0 errors / 7 warnings
  (pre-existing); `next build` clean.

## File sizes (cap 92,160 — independently verified, builder claims exact)

business 35,187 · callback 22,904 · demo 83,052 · layout 625 ·
page 15,170 · panels 7,947 · review 12,846 · scenarios 14,942 ·
share 2,347 · speech 12,768 · tour 8,231 · voice 27,683. All under
cap; no skipped-file risk.

## Voice assets

12 negotiation MP3s (4×3) + 3 regenerated `cb-done-help` present
locally and served 200 from Preview at identical byte sizes
(35,949–77,037 B, all <90 KB). Generator speak text equals on-screen
text for neg-* and cb-done-help (checked against `app/demo.tsx` /
`app/callback.tsx`). Durations: warm-us neg-offer 6.29 s, warm-uk
5.67 s, calm 8.85 s (calm ≈1.4× warm-us, known unhurried pace, no
truncation evidence) — Calm left unchanged is acceptable; phone test
decides. Real audio not claimed.

## Preview / production identity

Preview `/` 200 (22,848 B SSR); its app chunk
`395xxmcd94i9g.js` (103,765 B) contains "Staff review queue",
"Apply suggested routing", "Callback agreed on the call",
"neg-offer-today", "staff action wins", "team follow-up scheduled" —
Phase 8 present, no stale chunk. Production `/` 200 (20,645 B);
**zero** Phase 8 markers in HTML or any served chunk — production
still Phase 7, untouched by this QA. No alias moved, no merge.

## Limitations / not tested

Real audio/recognition accuracy, iOS Safari push-to-talk on device,
60 s cap end-to-end, staff-note save (blocked above), exact dashboard
count assertion (blocked above), same-ticket two-tab transcript
interleaving (documented last-writer-wins), Preview interactive
drive (HTTP identity + local exact-commit behaviour instead). User
phone test in real Safari remains the final proof per pre-handover
gate; hosted-DB gate items are N/A (localStorage-only demo).

## Recommendation

Fix round for D-1–D-7 (D-1–D-3 blocking for production), independent
re-QA of the fix round, then production merge decision + phone test.
No other Phase 8 claim failed verification.
