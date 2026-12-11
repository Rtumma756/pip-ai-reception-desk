# PIP Phase 8 — builder QA report

Date: 2026-12-11. Builder verification only — **not independent QA**
(that follows separately). Branch `phase8-complete-flow`, Preview only;
production and every production alias untouched.

Headless limits, plainly: no mic/speakers in this environment. Voice
was verified with stubbed `SpeechRecognition` + stubbed `getUserMedia`
(transcript, "You said:" capture, matcher); real audio, real
recognition accuracy, and iOS push-to-talk are decided only by the
user's phone test in real Safari. 390px was viewport emulation.

## Checks

- `npx tsc --noEmit` clean. `npm run lint`: 0 errors, 7 warnings
  (pre-existing: ctx deps, unused disable directive, `<img>` ×4,
  deploy-script unused var). `npm run build` clean.
- Headless probes against the local production build (`next start`):
  **63/63 PASS** (Phase 8 acceptance + regression) and **13/13 PASS**
  (matcher units, adjust-callback, filters, dashboard counts, profile
  settings, share link, 12 MP3s served, 390px). Zero console/page
  errors in-app; the only failed requests were the concept GIFs from
  GitHub raw (sandbox network tunnel), pre-existing and poster-covered.
- Covered: Maya agree-in-call → Scheduled → review queue
  New→Reviewed→Approved (approve disabled before review) → adjust slot
  returns to Reviewed → re-approve → manual re-assign keeps routing
  record → search → real CSV/JSON downloads read back (new columns,
  blank/null talk time tap-only) → simulated outbound callback →
  Resolved, one ticket. Jordan decline-negotiation → Resolved →
  post-call scheduling (`callbackSource: post-call`), routing Dr. Lee
  R3. Sam cancel skips negotiation, cancelled excluded from queue,
  earlier ticket untouched. Declined message routed Priya R4.
  Handoff routes Nurse Alex R1. Stubbed-voice negotiation agree +
  "You said:" capture. Alt-time chip. Replay resets voice picker to
  Warm US (picked voice kept on Answer). `?fresh=1` shows tour, clears
  tickets, strips param. Inbox-resolve during live call: staff status
  wins, hint states the rule, transcript still files. Pre-Phase-8
  seeded ticket: queue as New, not retro-routed, suggestion + apply,
  assignee kept, no fabricated reviewer, export derived. Ticket-number
  allocation skips taken ids. Two-tab: second tab's write refreshes
  the first tab's inbox with a visible notice. 390px zero overflow.

## File sizes (deploy upload cap 92,160 bytes — all under)

`app/demo.tsx` was over the cap mid-build (95,735); split into
`app/scenarios.tsx` (scripts/rows) and `app/speech.tsx` (speech
engine) before deploying, regression re-run after the split (probes
above are post-split). Final: business 35,187 · callback 22,904 ·
demo 83,052 · layout 625 · page 15,170 · panels 7,947 · review 12,846 ·
scenarios 14,942 · share 2,347 · speech 12,768 · tour 8,231 ·
voice 27,683 · globals.css 41,619. Every file < 92,160 bytes.

## Voice assets

12 new MP3s (4 negotiation lines × 3 voices), offline Kokoro, free,
speak text identical to on-screen text, each < 90 KB, verified by the
generator (`scripts/gen-voices-phase8.py`). Calm offer lines were
shortened after the first generation exceeded the cap (102–104 KB);
regenerated at 71–72 KB.

Calm re-tune: measured durations — calm reads ~1.4–1.5× warm-us
(b0 5.76s vs 3.97s; cb-booked 10.45s vs 6.87s; neg-offer 8.85s vs
6.29s at speed 1.12). That is the pack's known unhurried pace, no
concrete defect (no truncation, peaks in range); left unchanged per
spec — the user's phone test decides.

## Phase 7 production-merge QA folds

- Declined ticket → schedule callback → simulated callback →
  "I need help with something else": status remains **Scheduled**, no
  Needs-human flag, callback completion recorded (timeline + outcome),
  same ticket, no phantom — regression-checked in the probe.
- Handoff before first reply: "Inbound call captured" precedes the
  handoff event in the detail timeline and the exported timeline, no
  duplicated/missing events — regression-checked. `cb-done-help`
  regenerated in all 3 voices for the corrected closing line.

## Known limitations

- Same-ticket transcript interleaving from two tabs in the same call
  remains last-writer-wins (localStorage has no transactions); ticket
  loss/renumbering across tabs is mitigated (merge-by-id writes,
  storage-event refresh, allocation skip).
- Review "staff" is the assignee label, not an authenticated user.
- Routing rules are the fixed R1–R4 table in docs/PHASE8.md §3.
- Real audio/recognition/iOS: phone test only (above).

## Preview

Preview https://pip-ai-reception-desk-h1ta2b392-rtumma756.vercel.app
(deployment `dpl_HRJNYWSHJcTv6YQhJEKHcnMcouYB`, target null, alias []).
Verified live over HTTP: 200, SSR HTML + chunks contain "Staff review
queue", "Review the notes. Approve the slot.", "How routing works",
"Callback agreed on the call", "Apply suggested routing",
"staff action wins", "team follow-up scheduled", `neg-offer-today`;
calm neg-offer MP3 serves 200 (71,469 bytes). Deploy log: 204 files
uploaded, no file skipped for size. Production alias checked after:
200, Phase 7 build, zero "Staff review queue" markers — production
and alias untouched; no merge to main.
