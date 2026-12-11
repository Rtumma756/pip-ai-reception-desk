# PIP Phase 7 fix round — INDEPENDENT re-QA report

Date: 2026-12-11. Independent re-QA agent (did not build Phase 7 or the fix;
probes written fresh from `docs/PHASE7.md` + defect D-1 in
`docs/QA-REPORT-PHASE7-INDEPENDENT.md`; builder/prior-QA probes and evidence
not reused). No code changed, nothing deployed, production alias untouched.

- **Build under test:** Preview
  https://pip-ai-reception-desk-4rwpwy1rs-rtumma756.vercel.app
  (deployment `dpl_B4rUatXbmHeKmppfPi4LSNEcyVPV`, fix commit `abe9694`;
  HEAD `cda6f52` differs from `abe9694` only by the builder report doc).
- **Production:** https://pip-ai-reception-desk-rtumma756.vercel.app — verified
  still Phase 6 (below).
- **Verdict: SHIP** — D-1 is fixed, no regression found in the spot round.
  Remaining gates: live-browser UAT on the Preview (parent) + the user's
  phone test in real Safari, then production merge by alias assignment.

## Method (exactly what ran where)

- Headless Chromium on this VM **cannot reach the Preview**
  (`ERR_TUNNEL_CONNECTION_FAILED` on navigation, reproduced this round).
  So:
  - **Preview + production identity:** HTTP fetches through the egress
    proxy — HTML, all JS chunks, marker scan, compiled-logic fingerprint.
  - **All behaviour:** my own Playwright probe (48 checks) against a local
    production build (`next build` + `next start`) of `abe9694`'s code,
    fresh browser contexts per scenario, stubbed `SpeechRecognition` +
    fake `getUserMedia`, recorded `HTMLAudioElement.play()` targets, real
    CSV/JSON downloads read back and parsed from disk, seeded
    pre-Phase-7 tickets in localStorage, 390 px viewport emulation.
    A stub result is never reported as heard audio.
- Probe artifacts: `~/pip-qa-phase7-reqa/` (`probe.mjs`, `probe.log`,
  `results.json`, `identity.py`, downloaded `a.csv`/`a.json`, build/lint
  logs). One initial probe bug (CSV substring count matched the outcome
  detail text "Callback completed — appointment confirmed" inside the
  Outcome segment) was corrected to count event segments and the full
  probe re-run clean: **48/48 PASS**.

## Results: 48/48 checks pass

### 1. D-1 fixed — PASS
Completed-callback ticket (Maya, stubbed-voice confirm), verbatim timeline
from ticket detail, identical in the parsed CSV Timeline cell and JSON
`timeline` array (label order compared programmatically — all three agree):

```
Inbound call captured        Dec 11, 2:09 PM
Ticket created               Dec 11, 2:09 PM
Case reference confirmed     1043                                    Dec 11, 2:09 PM
Slot booked                  Thursday at 10:30 a.m.                  Dec 11, 2:09 PM
Outcome logged               Confirmed — see you Thursday            Dec 11, 2:09 PM
Callback scheduled           Today · Fri, Dec 11 · 4:00 PM (afternoon) · Toronto time · Purpose: ReQA confirm Maya slot   Dec 11, 2:09 PM
Callback completed           Today · Fri, Dec 11 · 4:00 PM (afternoon) · Toronto time · Purpose: ReQA confirm Maya slot   Dec 11, 2:09 PM
Outcome logged               Callback completed — appointment confirmed (Thursday at 10:30 a.m.)   Dec 11, 2:09 PM
```

"Callback completed" exactly once, timestamped; "Callback scheduled"
exactly once, **with** its timestamp (the D-1 loss is gone), in detail,
CSV (segment count + timestamp parenthesis), and JSON (`at` non-null for
both). The two legitimate outcomes are preserved and the inbound outcome
now correctly precedes "Callback scheduled"; scheduled < completed <
final outcome.

Also verified:
- **Handoff ticket:** "Human handoff (simulated)" exactly once,
  timestamped; no derived "Needs human" timeline duplicate.
- **Message-ticket callback "help":** "Needs human" exactly once;
  scheduled/completed once each, timestamped; flag set on the ticket.
- **Re-scheduled callback:** both stored "Callback scheduled" events kept,
  timestamped, no derived third — before and after a different-time
  callback (completed once, ticket stays Scheduled, final outcome logged).
- **Message "book" variant:** slot-booked/completed/scheduled once each,
  timestamped, ticket Resolved.
- **Scheduled-not-completed:** scheduled once, timestamped, custom purpose
  + Toronto time, no completed event.
- **Inbound-only:** inbound/created/case-reference/slot/outcome once each,
  all timestamped, no callback events.
- **Cancelled (Sam):** inbound/created/outcome only, no slot/callback
  events, all timestamped.
- **Seeded pre-Phase-7 tickets derive honestly:** booked+scheduled old
  ticket shows unstamped ("—") slot/scheduled/outcome, Toronto label
  gained, no invented purpose; message ticket with no `createdAt` derives
  only callback+outcome, both unstamped; cancelled old ticket derives
  inbound/created/outcome only. The old booked ticket then completed a
  callback live: merged timeline has scheduled once (honestly unstamped),
  completed once timestamped, outcome once, status Resolved. The old
  message ticket ending in "help" shows "Needs human" once, completed
  once, scheduled once.

### 2. No regression from the fix — PASS
- `git show abe9694 --stat`: **1 file, `app/business.tsx`, +19/−9** —
  confined as claimed.
- `npm run build` exit 0; `npm run lint` exit 0, 0 errors, 6 pre-existing
  warnings.
- File sizes under the 92,160-byte cap: largest `app/demo.tsx` 89,379 B,
  `app/business.tsx` 32,277 B; no file under `app/` or `public/voices/`
  over cap.

### 3. Spot regression (own probes) — PASS
- All 3 scenarios E2E (Maya rebook ref 1043, Jordan first visit, Sam
  reschedule; Sam cancel separately).
- Maya case-reference beat: line verbatim with "1042 or 1043"; stubbed
  voice "1042 or 1043" → no match, beat held (matcher never guesses);
  "ends in three" → advanced, reference 1043 stored. Tap path ref 1042
  also verified.
- Callback scene: honest "Simulated callback — no real call is placed",
  purpose/Toronto/reference on the card; voice confirm, different-time,
  message book, and message help variants all exercised.
- Human handoff accept (exactly one ticket, Needs human) and decline
  (resumes the same beat verbatim, intake then completes).
- Multi-call integrity in one profile: Maya → Jordan → Sam decline,
  exactly one ticket per call (PIP-1001…1003), first ticket
  **byte-identical** (stored JSON) after every later call.
- Cancelled = no actions: no Simulate button, no scheduler chips,
  "Cancelled — no further action" in detail.
- Dashboard counts agree with inbox filter counts (1 Total / 1 Resolved
  vs All (1) / Resolved (1) in the Maya context).
- Search by purpose words and by case reference both find the ticket.
- Tour: 3 steps (step 3 "Find it in the inbox"), closes, not reshown on
  reload. Share `?fresh=1`: empties seeded tickets and strips the param.
- Voice picker mid-call switch warm-us → warm-uk replays the reference
  line in the new pack (recorded play targets `warm-us/b-ref.mp3` →
  `warm-uk/b-ref.mp3`); mute and pause toggles flip state/labels.
- 390 px: zero horizontal overflow on load and at the reference beat.
- Zero page errors, zero failed **local** requests, zero non-external
  console errors. The two concept GIFs on GitHub raw fail through the VM
  proxy (36 console resource errors across contexts, all that external
  host) — pre-existing, noted, not failed on.

### 4. Identity — PASS
- Preview HTTP 200; 7 JS chunks, 658,568 B; all Phase 7 markers present
  ("Simulate callback call", "Simulated callback — no real call is
  placed", "1042 or 1043", "Speak to a person", "Needs human",
  "Toronto time", "Callback purpose", "Ticket timeline",
  "Case reference"). The compiled `deriveTimeline` in the served chunk is
  the stored-first coverage logic
  (`"needs-human"===a.type ? c.some(… "human-handoff" …) : "outcome"===a.type ? … : c.some(b=>b.type===a.type)`),
  and the old `"callback-scheduled"!==` exclusion is absent — the Preview
  serves the fix, not just the repo.
- Production HTTP 200; 7 JS chunks, 637,697 B (the Phase 6 fingerprint);
  **zero** Phase 7 markers. Production still serves Phase 6 fix-round
  (`1fa35ed`); alias untouched.

## Defects

None. D-1 is fixed in detail, CSV, and JSON, with no new defect found in
the timeline states or the spot regression round.

## Limitations (plainly)

- **Real audio, real recognition accuracy, iOS push-to-talk: not
  verifiable headless** (no mic/speakers). Voice judged from transcript,
  timers, recorded play() targets, and stubbed recognition — never heard.
  The user's phone test in real Safari is the final proof.
- **Preview not driven in a browser** — VM headless Chromium cannot reach
  it (tunnel failure, reproduced); behaviour ran on the identical local
  production build of `abe9694`, Preview identity + compiled fix verified
  over HTTP. Live-browser UAT on the Preview is still owed by the parent.
- **390 px is viewport emulation**, not a real device.
- External concept-GIF requests fail through the VM proxy (pre-existing);
  zero local failures.

## Recommendation

**SHIP.** Remaining gates, in order: live-browser UAT on the Preview
(parent), the user's phone test in real Safari, then production merge by
alias assignment. Production stays on Phase 6 until then — verified
untouched.
