# PIP Phase 2 — new scenarios + Tickets inbox

Date: 2026-12-09. Stage: Phase 2, Preview only. Do not merge to production.

## What was built

**Scenario picker** — the incoming-call screen now offers three simulated
scenarios (P5 card pattern: tag + title + caller line, one obvious next
action — Answer). Maya Patel stays the default, so the Phase 1 first load
is unchanged.

| Scenario | Caller | Flow |
|---|---|---|
| Missed appointment (Phase 1) | Maya Patel | Rebook a missed appointment |
| New-patient booking | Jordan Lee | First visit, check-up, slot pick |
| Reschedule / cancel | Sam Rivera | Existing appt Friday at 11:00 a.m. — move it (new slot pick) or cancel it |

Each scenario runs the same six-beat state flow (Warm → Empathetic →
Curious → Calm → Reassuring → Delighted) with its own lines, its own
ticket values, a Decline path (message taken, ticket opened), Replay and
mute/pause. The cancel branch files `Cancelled (was Friday at 11:00 a.m.)`
as the slot — never a new slot — and its own confirm/cancelled lines.

**Tickets inbox** — a `#tickets` section under the demo listing every
ticket filed in this browser (localStorage keys `pip-tickets-v1` /
`pip-ticket-counter-v1`, so it survives reload). Numbers continue from
PIP-1001 (first filed ticket is PIP-1001, then PIP-1002, …). Status
filter: All / Open / Scheduled / Resolved. Clicking a ticket opens a
detail view with the full ticket plus its call transcript. A "Clear saved
tickets" button resets the inbox and the counter.

**Filing rule (deliberate):** answering alone files nothing. The ticket
number is claimed on the first caller choice (or on Decline); until then
the live panel shows the next number as provisional. Otherwise every
Replay would litter the inbox with blank "Call in progress" tickets.
A call abandoned mid-way keeps its last filed state (e.g. "Open — ticket
created", "Scheduled") — that is the honest record of an unfinished call.

## Voice lines

Same approach as Phase 1 (see `docs/VOICE-SMOOTHING.md`): Kokoro-82M
generated offline in the VM, 64 kbps mono MP3, lazy-loaded, browser TTS
fallback unchanged. Beat 0 is the same greeting in every scenario, so all
three share `b0.mp3` (not regenerated).

- Scenario A: `a1, a2, a3-{thu-am,thu-pm,wed-am}, a4-{thu,wed}, a5-{thu,wed}`
  (9 per voice)
- Scenario B: `r1, r2, r3-{thu-am,thu-pm,wed-am}, r3-cancel, r4-{thu,wed},
  r4-cancel, r5-{thu,wed}, r5-cancel` (12 per voice)
- 21 lines × 3 voices (Warm US `af_heart`, Warm UK `bf_emma`, Calm
  `af_nicole`) = **63 new MP3s**, 13,485–87,405 bytes each, all < 90 KB
  (deploy upload cap), durations 1.60–11.69 s, peaks 0.43–0.86.
- Generator: `scripts/gen-voices-phase2.py` (Kokoro int8 model +
  `voices-v1.0.bin`, both downloaded once to `~/.cache/kokoro`, not
  shipped). Speak text is identical to the on-screen line in `app/demo.tsx`.
- One line was shortened for the Calm voice: the first `a4` draft ran
  12.91 s / ~104 KB in Calm (over both caps). The shipped `a4` is
  "You're all set. I'll send a confirmation and a reminder the day before
  your {day} visit." — the new-patient-forms detail stays on the ticket
  (Callback row) and in the outcome paragraph instead of the spoken line.

## Files changed

- `app/demo.tsx` — scenario-driven beats, scenario picker, ticket store
  (`localStorage`), Tickets inbox + detail view.
- `app/page.tsx` — "Tickets" nav link; showcase lede mentions the three
  scenarios.
- `app/globals.css` — scenario picker + inbox styles, `#tickets`
  scroll-margin, 390px inbox stacking.
- `public/voices/{warm-us,warm-uk,calm}/` — 63 new MP3s (31 files per
  voice pack now: 10 Phase 1 + 21 Phase 2).
- `scripts/gen-voices-phase2.py` — voice generator for this phase.

## Local verification (this round, headless Chrome, `next start`)

- `npm run build` exit 0; `npm run lint` 0 errors, 5 pre-existing warnings.
- Probe round 1 (31 checks): picker, Maya path A, Scenario A (Thu 2 p.m.,
  PIP-1002), Scenario B reschedule (Thu 10:30, PIP-1003) and cancel
  (PIP-1004), inbox list/filter/detail/persistence, Decline (PIP-1005),
  390px zero overflow, zero console errors / exceptions / failed requests
  on all six tabs — **31/31 PASS**.
- Probe round 2 (22 checks): all 63 new MP3s play in-page in all three
  voices, Maya paths B/C, mute/unmute, pause/play, D-1 anchors, O-1
  posters, Warm UK Scenario A, Calm Scenario B cancel, mid-call voice
  switch — **21/22 PASS** on first run; the one FAIL was a probe bug
  (checked the pill after advancing a beat). D-2 re-tested standalone:
  **PASS**.

## What was NOT heard

As in Phase 1: no audio was heard anywhere — headless Chrome has no
voices and no speakers. The 63 new MP3s are verified by measurement only
(fetch, decode, `playing` events, durations, peaks). Whether the new
lines sound natural is decided only by the user's phone test in real
Safari.
