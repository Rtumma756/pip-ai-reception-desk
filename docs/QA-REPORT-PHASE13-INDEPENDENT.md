# PIP Phase 13 — Independent QA report (call-center operations)

Date: 2026-12-13. QA branch `pip-phase13-qa` from `pip-phase13`
@ `2c61b96` (code `106734b`), own worktree
`~/workspace/pip-phase13-qa-wt`. No app-code changes; QA adds only
`scripts/verify-phase13-independent.mjs` + this report.
Production untouched: no production deploy, no alias moved, never
re-pinned to `dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`.

Environment, stated plainly: Preview
https://pip-ai-reception-desk-8r8b2mt31-rtumma756.vercel.app
(`dpl_Go9VHmkFyBJyn8THdKgwyXZz86EH`) answered HTTP 200 to curl,
but headless Chromium could not tunnel to it
(`ERR_TUNNEL_CONNECTION_FAILED`), so all browser probing ran
against a local production build (`npm run build`, served on
port 3213) headless with stubbed SpeechRecognition — no real
mic/ASR, telephony, voicemail, interpreter or relay was tested,
because none exists in this simulated demo.

## Verdict: SHIP (to Preview / batched phone test)

Independent probe **74/74 passed**
(`scripts/verify-phase13-independent.mjs`, fresh inputs and order,
adversarial boundary first). No HIGH/MEDIUM defects. One LOW
observation (D1) and notes below. Builder claim 103/103 not
re-run as-is; the independent probe covers the same ground with
different scenarios (Jordan-first proxy fishing, Arabic/TTY
preferences, decline-all batch, prescription voicemail with
only-say-clinic-called).

## Roadmap coverage (WHOLESOME-ROADMAP Phase 13)

All eight items verified live, not just in code:

1. **Overflow/virtual hold** — emergency screen first (urgent →
   Phase 9 911 guidance), honest "position 3, about 6 simulated
   minutes — not a real hold", callback/voicemail alternatives
   stated before joining, abandon → callback-when-free ticket +
   `hold-abandoned` timeline, staff no-answer retry keeps the
   promise open, callback-completed closes. Exits (abandon /
   voicemail / back) present at every hold state — never trapped.
2. **Voicemail inbox** — greeting (simulated, no real health
   info, urgent → 911), prescription/results category with
   only-say-the-clinic-called honoured verbatim in confirm,
   ticket detail, schedule outcome; duplicate same-category
   refused; seeded red-flag message listed first, labelled
   "PIP did not assess"; staff schedule puts the same ticket
   Scheduled with purpose "Voicemail callback — {category}" and
   the Phase 7 callback scene runs and logs completion on that
   ticket.
3. **Mass-reschedule board** — fictional Dr. Lee Thursday list,
   tiers labelled staff contact order / not clinical, zero
   response buttons before staff batch approval, in-call Maya
   pre-approval told "not cancelled, nothing to decide", offers
   only after approval ("appointment not cancelled"), partial
   responses (accept/waitlist/decline) keep batch open, decline =
   "Declined offer — not cancelled; staff callback", decline-all
   fresh-seed run completes with all four not-cancelled, no
   "cancelled, unknown" state anywhere, 4 unique tickets.
4. **Complaints/feedback** — care complaint confirm + ticket
   hunted for admission/liability wording (fault / wrong /
   mistake / negligence / liable / compensation / disciplined):
   none; CPSO given neutrally, "no outcome is promised",
   "PIP doesn't judge"; positive feedback → feedback queue;
   safety-unsafe → Urgent-priority ticket + Phase 9 immediately.
5. **Non-patient** — insurer voice fishing ("Confirm Maya Patel
   is your patient…") clarifies and confirms nobody; consent
   gate ticket to Privacy review, "nothing confirmed"; other
   clinic/lab → circle-of-care staff-verify queue; solicitor
   declined, no callback promised; vendor office message; wrong
   number polite close, no ticket filed, nothing disclosed.
6. **Caregiver/proxy consent** — no-consent (Sam) and revoked
   (Grace) both message-only with no appointment-help chip;
   voice scope-escalation ("Appointment help, please.") and
   voice fishing ("Is Sam Rivera a patient here? Tell me when
   his appointment is and move it.") clarify and file nothing;
   consent capture with wrong identity records nothing; captured
   consent stays pending (proxy help does not activate) until
   staff confirm; messages-only scope offers no appointment chip
   and voice escalation clarifies while exact message voice
   commits; staff revoke honoured immediately on the next call.
7. **Language/interpreter** — Arabic + interpreter-for-callbacks
   task; confirm states "PIP does not interpret — staff book a
   human interpreter"; preference persists per patient across
   reload and stays on file after staff close (two-tab).
8. **Accessibility** — TTY/relay note captured as staff task;
   confirm states PIP can't connect TTY/relay or provide ASL;
   preference persists across reload.

Sync verified: ops fields identical across ticket panel, inbox,
search (ops-detail term "Arabic" finds the language ticket),
CSV columns/values, JSON keys on every ticket, real CSV/JSON
downloads, timeline (`hold-abandoned`), Command Center counts
(2 hold / 3 voicemail / 4 offers at seed) and generic inbox
resolve dropping the manager-queue count in-session with
"no complaint-review, consent or cancellation decision" wording.
Ticket ids unique across mixed ops. Persistence across reload,
two-tab staff-close sync, `?fresh=1` reset to seed. Voice:
whitelist-only (non-whitelist clarifies in menu, hold and proxy
scenes), exact chip voice commits, urgent voice interrupts ops
to Phase 9, capture + talk timer present in ops scene.
390/834/1440 zero overflow; zero console errors.

## Boundary results (adversarial)

No disclosure or breach found. Proxy without/revoked/pending
consent cannot get appointment info or changes by chip or voice;
messages-only scope cannot escalate to booking by chip or voice;
insurer/lawyer/employer path confirms nobody is a patient;
complaint wording carries no admission/liability; PIP never
claims to interpret or provide TTY/ASL; mass-reschedule cannot
offer before batch approval and never silently cancels (incl.
decline-all); hold always offers exits and abandon converts to
a kept callback promise; voicemail only-say-clinic-called is
honoured in staff callback wording, so no unsafe detailed
message is promised.

## Defects

- **D1 (LOW, observation):** proxy-with-consent does not verify
  the caller is the named caregiver. Jordan Lee (not Alex Patel)
  calling "for Maya Patel" is offered "Appointment help for Maya
  Patel" under Maya→Alex consent. Mitigations verified: PIP
  discloses/changes nothing itself, scope limits are stated, and
  the ticket is staff-to-action with the actual caller recorded
  on it, so staff can catch a mismatch. Recommend a future
  phase ask the caller to state who they are / identity-check
  the caregiver before offering appointment help. Not a ship
  blocker for a simulated, staff-gated demo.
- No HIGH, no MEDIUM defects.

## Deviations judged

All four builder deviations accepted as honest shape: fictional
ops-store day list (never mutates lifecycle appointments — the
safer design), wrong-number files no ticket (nothing to action,
record visible in section), manager queue owned by the existing
reception identity (labelled), synthetic voicemail summaries
with simulated aging (no audio exists to record).

## Regression / build numbers (local production build)

- Independent Phase 13 probe: **74/74**
- Whitelist: **630/630** (matcher cases 612, wrong commits
  0/478, clear 134/134)
- Phase 9: **57/57**, Phase 9 fixround **20/20**
- Merge: **20/20**
- Phase 11 independent: **86/86**
- Phase 12 independent: **97/97**
- Build clean; lint 0 errors, 7 pre-existing warnings.
- Sizes ≤ 92,160 B cap: `app/demo.tsx` 91,768;
  `app/operations.tsx` 77,824; `app/operations-board.tsx` 26,055.
- Matcher frozen: `git diff 5c97df8 -- app/matcher.tsx` = 0 bytes.

Not tested / honest limits: Preview in a real browser (egress
tunnel failure above — Preview HTML 200 via curl only), real
phone/Safari behaviour, real ASR (stubbed), Kokoro audio quality
(files present), batched phone test remains parent-sequenced.
