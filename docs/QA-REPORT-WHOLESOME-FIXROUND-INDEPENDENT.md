# PIP — Wholesome LOW fix round (D-W1–D-W5) independent re-QA

Date: 2026-12-13. Independent QA (did not build the fix round).
Base: `pip-phase14` @ `0e3acd3` (fix code `237a4ab`). QA branch:
`pip-wholesome-fixround-qa` (own worktree). No app code modified —
report + fresh probe script only. Production
https://pip-ai-reception-desk-rtumma756.vercel.app (Phase 7)
untouched: no production deploy, no alias moved, never re-pinned to
`dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`. Matcher frozen (diff vs
`2c61b96` = 0 bytes, verified).

## Verdict: CONDITIONAL SHIP (for parent merge sequencing)

D-W1–D-W5 are **fixed as claimed** and every builder number
reproduced exactly. One residual LOW (D-W6, below) in the same
corrupt-shape family: an empty-string store is treated as a genuine
first visit, and null/blank opt-out entries don't pause outreach.
Synthetic-tamper only, no normal-operation impact — it does not
block merge sequencing, but should be fixed in one tiny change
before/at production promotion (then re-run the fresh probe,
expected 46/46, plus the wholesome probe — no full loop).
Checklist item 10 (parent live UAT + production merge + user's
batched phone test in real Safari) remains pending by design.

## Method / environment

- Preview https://pip-ai-reception-desk-djyr49t2g-rtumma756.vercel.app
  (`dpl_dyLagFWoHPnF8hk1ArcRGDPTjhE2`): HTTP 200 via curl, new hero
  copy ("Example businesses below — clinic-first…") in served HTML,
  old "Templates and best practices" claim absent, Simulated
  labelling present. Behavioural probing ran against the identical
  local production build (`npm run build` clean, `npm run lint`
  0 errors / 8 pre-existing warnings), headless Chromium, **stubbed
  SpeechRecognition plainly** (real voice/mic/iOS Safari = user's
  batched phone test), external routes aborted, clock fixed
  2026-12-11T15:08Z.
- Note: my first wholesome run hit a stale pre-fix server still
  listening on the probe's default port 3221 (75/96, exactly the
  pre-fix failures — itself confirmation the probe detects the
  defects). That run was discarded; all numbers below are from a
  fresh server on port 3241, verified serving the new hero copy
  before probing.

## Builder claims reproduced

| Battery | Builder | Independent re-run |
|---|---|---|
| Wholesome probe | 96/96 | **96/96 PASS** |
| Comprehensive probe | 253/253 | **253/253 PASS** (J1–J14, B, C, D-sync) |
| Whitelist | 630 | **630/630** (wrong commits 0/478, clear 134/134) |
| Phase 9 | 57 | **57/57** |
| Merge | 20 | **20/20** |
| Phase 14 | 70 | **70/70** |

Expectation updates in the copied wholesome probe are **legitimate**:
every change is stricter than the original (huge counter must mint
exactly PIP-1002; duplicate ids must collapse x1, previously
report-only; wrong-typed consent must be empty, previously
report-only; wrong-typed opt-out must recover + pause, previously
report-only), and the four urgent-copy checks now open the
urgent-help panel where that copy lives (the artefact the original
QA report itself named). Phase 14's tour expectation matches the
new D-W5 copy verbatim. Nothing was loosened to pass.

Build clean; lint 0 errors / 8 pre-existing warnings; zero
horizontal overflow at 390/834/1440 and zero console/page errors
(wholesome + fresh probe); app files all ≤ 92,160 B cap (largest
demo.tsx 91,743 B); matcher diff empty.

## Fresh per-defect attacks (own probe, 42/46)

`scripts/verify-wholesome-fixround-independent.mjs` — own cases,
different from the builder's. 42 PASS; the 4 FAILs are D-W6.

- **D-W1 FIXED.** Counters: float `1002.9`, negative `-5000` (taken
  chain 1001–1003 → PIP-1004), junk `1005abc`, hex `0x3E9`,
  exponent `1e3` all restart safely; leading zeros `0001005` +
  taken → PIP-1006; valid counter taken-chain → next free; at-cap
  `999999999` with PIP-999999999 taken → well-formed PIP-1000000000,
  unique, never exponential. Huge/negative/string seqs in
  clinical/admin/ops/front stores all cap sane.
- **D-W2 FIXED (D-W6 edge).** Consents null/number/object, whole
  store JSON `null`/`[]`/whitespace → zero consents, no seed-active
  resurrection. Genuine first visit still seeds (Maya active sample
  present — wholesome probe). Valid revoked Maya stays revoked;
  capitalised `"Active"` status dropped. Genuine sequence
  revoke → corrupt list → reload: no active consent resurrects.
  Records/batch corrupt + valid revoked consent: revoked kept,
  batch approval never fabricated.
- **D-W3 FIXED (D-W6 edge).** Opt-outs number/null, array with a
  lost numeric entry → names preserved + outreach paused. Healthy
  list: no false pause, duplicate names deduped. While paused:
  single send refused (not just send-all); patient-initiated book
  response works; patient-initiated opt-out recorded and pause
  retained; pause + opt-outs survive reload; staff resume survives
  reload with opt-outs retained; send-all after resume+reload
  excludes every opt-out (Maya/Grace/Tom — only Nadia sent).
- **D-W4 FIXED.** Every record duplicated x2 in clinical, admin,
  ops (records/consents/preferences), front-desk, lifecycle
  (appointments/waitlist/offers/reminders) and tickets: counts
  equal seed counts, ids unique, front board summary not
  double-counted ("4 recalls due", "1 opted out").
- **D-W5 FIXED.** Landing audit: no templates/best-practices,
  pricing, trial, HIPAA/PHIPA claims anywhere on the landing
  surface; Simulated-demo + example-business labelling present;
  new tile copy present and backed by real editable profile
  settings (name/hours/services/fees); all feature-tile link
  targets exist; tour step 3 enumerates clinical/admin/operations
  + recalls/check-in/out with simulated footer; README is an
  accurate PIP readme (simulated scope, honest boundaries,
  fail-closed/pause behaviour, run instructions) — no
  create-next-app boilerplate. "24/7" sits inside Simulated-demo
  framing (already judged in the verification round).
- **Boundary spot:** consent fail-closed note, opt-out exclusion,
  identity gate (Phase 9 57/57 + comprehensive J4/J9), no
  card-detail inputs, zero console errors — all intact.

## New defect

- **D-W6 (LOW, residual corrupt-shape)** Two shapes slip the
  fail-closed/pause logic because absence is tested by falsiness /
  entry type rather than presence:
  1. Whole ops/front store = empty string `""` is treated as a
     genuine first visit: seed consents resurrect (Maya
     Patel:active) and front outreach is unpaused with seed
     opt-outs only — exactly the D-W2/D-W3 failure modes, via a
     present-but-empty value. (Whitespace, corrupt JSON, JSON
     null/array all fail closed correctly.)
  2. Opt-out array entries that are `null` or blank strings are
     silently ignored without pausing, while a numeric entry
     correctly pauses — a nulled/blanked name is a lost opt-out
     that completeness cannot prove.
  Fix is trivial: seed only when `localStorage.getItem` returns
  `null` in `loadOps`/`loadFront`, and treat any non-string or
  blank opt-out entry as corruption (pause). Synthetic tamper
  only; no normal-operation, safety, identity or sync impact.

## Release recommendation

1. **Merge sequencing may proceed** (parent-owned): D-W1–D-W5
   fixed, all builder numbers reproduced, regression green.
2. Fix D-W6 before/at production promotion (one small change);
   re-verify with the fresh probe (expect 46/46) + wholesome
   probe spot. Do not loop beyond that.
3. **Batched user phone test in real Safari** remains final proof:
   real voice/mic, talk timer, iOS behaviour — none claimed here
   (stubbed recognition). Parent live UAT + merge = checklist
   item 10, still pending by design.
4. Production stays Phase 7 until the parent promotes; never
   re-pin `dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`.

Honest limits: simulated demo throughout — synthetic patients,
localStorage only, no real telephony/SMS/email/payment/clinical
system. Corrupt-storage cases are synthetic tampering. Preview
behavioural probing was not run headless against Vercel; evidence
is the identical local build + Preview HTTP/copy verification.
