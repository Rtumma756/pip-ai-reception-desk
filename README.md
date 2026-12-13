# PIP — AI Reception Desk (simulated demo)

PIP is a simulated AI reception desk for a clinic, built as a free,
in-browser demo. It answers simulated calls by voice or tap, files a
ticket for every call, and routes work to staff queues — appointments
and lifecycle (book / confirm / remind / reschedule / cancel / waitlist
backfill / late / no-show), clinical-adjacent requests (refills,
results enquiries, referrals, messages, pharmacy), admin and money
(intake, coverage questions, fee quotes, waivers, records requests),
operations (overflow hold, voicemail, mass reschedule, complaints,
non-patient and caregiver/proxy consent gates, language and
accessibility preferences), and front-desk recalls with permanent
opt-outs plus check-in / check-out.

## Honest scope

- **Simulated throughout.** Synthetic patients and sample values only;
  data lives in the browser's localStorage. There is no real telephony,
  SMS, email, payment, EMR, or clinical system behind it, and PIP never
  triages, diagnoses, approves prescriptions, discloses results, or
  takes card details — those route to humans, and the UI says so.
- **Always free.** Free tiers only; no paid keys or spending.
- Corrupt or tampered saved data is validated on load: incomplete
  records are dropped, consent fails closed (message-taking only),
  and an unverifiable opt-out list pauses recall outreach for staff
  review rather than silently re-contacting anyone.

## Run locally

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # production build
npm run lint
```

## Where things live

- `app/` — the demo (call scenes, boards, Command Center, hero, tour).
  The speech matcher (`app/matcher.tsx`) is frozen: voice commits only
  on a tight whitelist of exact clear forms; everything else clarifies,
  with tap chips primary.
- `docs/` — phase specs, builder notes, QA reports, and
  `docs/WHOLESOME-ROADMAP.md` (coverage map + done-checklist).
- `scripts/verify-*.mjs` — headless-Chromium probe suites (stubbed
  speech recognition; real voice/mic is verified on a real phone).
  `scripts/deploy-vercel.mjs` deploys a Preview build.

Production serves the Phase 7 build until a later phase is promoted
after QA and a real-phone test; Preview builds are where new work is
verified first.
