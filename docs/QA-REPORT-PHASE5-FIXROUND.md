# QA Report — PIP Phase 5 Fix Round (fresh-link defect + dashboard double period)

- **Date:** Dec 10, 2026 (evening EST)
- **Preview URL verified:** https://pip-ai-reception-desk-9p4uv0s9e-rtumma756.vercel.app (deployment `dpl_bsQwE5VX9ehKsM7KmsBVahBpegVv`)
- **Commit:** `6d20b74` (fix) + `f61abd0` (deploy-script resilience, same push) — both on `origin/main`
- **Production:** untouched — https://pip-ai-reception-desk-rtumma756.vercel.app still serves the Phase 5 build (`cee9928` / `dpl_AqZ5ZKb2KexGgDiDxDo8MPAXoCLL`); no `data-pip-build` marker in its HTML. No alias change, no merge.
- **Method:** headless Playwright probe (`scripts/verify-fixround.mjs`, 37 checks), run twice against a clean local build of `6d20b74` and once live against the Preview. Voice is state-only headless — nothing was heard; audio lines were never claimed as heard.

## Findings fixed

### F1 — REAL DEFECT: shared demo link did not start fresh (FIXED, verified)
`?fresh=1` used to only land on the picker and strip the param; the opener's
stored tickets (`pip-tickets-v1`) survived. The mount effect in `app/demo.tsx`
now reads the flag synchronously (before the param is stripped), clears the
ticket store (`pip-tickets-v1` + `pip-ticket-counter-v1`, via the new shared
`clearTicketStore()` helper — "Clear saved tickets" uses the same helper)
before the deferred inbox load runs, and sets an empty inbox. Plain loads
without `?fresh=1` keep tickets untouched. `app/share.tsx` comment corrected
(it previously claimed a shared link could never show tickets).

Evidence (live Preview, fresh browser profile, real UI — tickets filed via
Decline, not seeded storage):
- 2 tickets filed (PIP-1001, PIP-1002) → new tab `?fresh=1#demo` →
  localStorage tickets `null`, counter `null`, inbox "No tickets yet",
  dashboard Total calls 0, picker visible, `?fresh=1` stripped from the URL.
- 1 ticket filed in that fresh tab (numbered PIP-1001 again — counter reset)
  → second `?fresh=1#demo` open → empty again.
- 1 ticket filed → plain reload (no `?fresh=1`) → ticket kept.

### F2 — COSMETIC: dashboard subtitle double period (FIXED, verified)
`app/business.tsx`: the subtitle appended `.` after hours that already end in
"p.m.". It now adds the period only when the hours text does not end in one.
Live subtitle reads: "Maplewood Family Clinic · Mon–Fri 9:00 a.m.–5:00 p.m. ·
Sat 9:00 a.m.–1:00 p.m. Every call that filed a ticket in this browser,
newest first. Simulated demo data, no real calls." — single period.

## Verification — 37/37 PASS (local build + live Preview)

Regression covered in the same probe run, all live on the Preview:
tour (auto-open + on-demand + Skip), share link copy (clipboard read-back is
the Preview `?fresh=1#demo` URL), Jordan Lee full call (5 beats, ticket filed,
transcript shown), Sam Rivera cancel path (Cancelled ticket, Cancelled filter),
Decline filing, callback scheduling from the inbox detail (persists
`callbackAt`, ticket moves to Scheduled), re-file hint (resolving a ticket from
the inbox mid-call shows "Changed from the inbox" in the live panel; the next
reply re-files and the hint clears), voice picker mid-line switch (Warm US →
Warm UK while b0 plays), pause (→ "Play voice") and mute ("Voice on" →
"Voice muted"), inbox filters incl. Cancelled, dashboard search, CSV/JSON
export hooks, persistence across plain reload, 390px zero horizontal overflow
(scrollWidth 390, no element wider), honest "Simulated" labelling, zero app
console errors, zero failed app requests.

Build + lint: `npm run build` clean, `npm run lint` 0 errors (6 pre-existing
warnings). Preview HTML carries the fix marker `data-pip-build="phase5-fix1"`
on `<body>`; Preview app chunk is the fresh build of `6d20b74`.

## Notes / limitations

- **Deploy friction (environment, not product):** the 136-file sequential
  upload died twice late in the run on connector grant errors ("query
  connector grant", then "check for expired transient grants"); a parallel
  OneDocket deploy was running at the same time. `scripts/deploy-vercel.mjs`
  now retries each connector call 3× with backoff, logs progress every 20
  files, and resumes staged shas from `~/workspace/pip-deploy-progress.json`
  (commit `f61abd0`). The third run succeeded after two retried grant
  failures mid-upload. A `git push` also failed once on a proxy timeout and
  succeeded on retry.
- **demo.tsx is 103 bytes under the deploy script's 90 KB per-file upload
  cap** (92,057 / 92,160). The first deploy attempt skipped it (92,838 bytes
  after the fix) and was killed before creating a deployment; comments were
  trimmed to fit. The next edit to demo.tsx may push it over the cap again —
  the script will skip it with a warning and deploy the old file.
- **Not verified headlessly:** audible voice lines (no speakers/mic in
  headless Chrome — voice switching verified by control state only);
  speech-recognition input; live-browser UAT and the user's phone test in
  real Safari (standing final proof — still owed).
- The two concept GIFs load from `raw.githubusercontent.com`; they failed
  through the sandbox egress proxy on the local runs and loaded fine on the
  Preview run via the relay. No app requests failed on the Preview run.
