# PIP D-W6 — Independent final spot re-QA

**Verdict: SHIP** (for parent merge sequencing; checklist item 10 —
parent live UAT + merge + user's batched phone test in real Safari —
remains the final gate and is NOT covered here).

- Under test: `pip-phase14` @ `51b17b5` (fix `e5e2c68`), own worktree
  `~/workspace/pip-dw6-qa-wt`, branch `pip-dw6-qa`. No app-code changes.
- Preview: https://pip-ai-reception-desk-rh40hiw6l-rtumma756.vercel.app
  (`dpl_FQbF1Gcjva4VnqtSqxfqsZT6Fbm9`) — HTTP 200 via curl, served HTML
  carries the new hero copy ("Example businesses below — clinic-first…").
  Behavioural probing of Preview headless was NOT possible: Chromium
  egress fails (`net::ERR_TUNNEL_CONNECTION_FAILED`; curl works through
  the proxy, Chromium does not). All behavioural evidence is the
  identical local production build (`npm run build` clean, served on
  :3259, same hero copy verified before probing).
- Headless Chromium, stubbed `SpeechRecognition` plainly — real
  voice/mic/iOS Safari behaviour is the user's phone test, not this.
- Production https://pip-ai-reception-desk-rtumma756.vercel.app
  untouched: HTTP 200, old Phase 7 title ("PIP — AI Reception Desk"),
  no new hero copy; no alias moved, never re-pinned to
  `dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`.

## Results (all local identical build)

| Suite | Result |
|---|---|
| Fresh wholesome-fixround independent probe (`verify-wholesome-fixround-independent.mjs`) | **46/46 PASS** |
| Own D-W6 fresh variants (`verify-dw6-independent.mjs`, new) | **32/32 PASS** |
| Wholesome probe (`verify-wholesome-independent.mjs`) | **96/96 PASS** |
| Comprehensive probe (`verify-comprehensive.mjs`, full) | **253/253 PASS** |
| Whitelist regression (`verify-whitelist.mjs`) | **630/630** (wrong commits 0/478, clear 134/134) |
| Phase 14 regression (`verify-phase14.mjs`) | **70/70 PASS** |
| Build / lint | build clean; lint 0 errors, 8 pre-existing warnings |
| Viewports | zero horizontal overflow at 390/834/1440 (variants + fresh + phase14 probes) |
| Console | zero console/page errors across variants, fresh, phase14 probes |
| Matcher | diff empty (`git diff e5e2c68^..51b17b5 -- app/matcher.tsx app/scenarios.tsx app/demo.tsx` = 0 lines; fix touched only admin/clinical/operations/recalls/store-guard loaders) |

Builder claims (46/46, 96/96, 253/253, whitelist 630, phase14 70)
all reproduced exactly.

## D-W6 fresh variants covered (32/32)

- Genuine first visit (key absent) still seeds: Maya consent active,
  Grace revoked; Tom Becker opted out, outreach not paused.
- Ops store `""` / `" "` / `"null"` / `"[]"` → consents `[]` every time
  (fail-closed, no seed resurrection).
- Front store `""` / `" "` / `"null"` / `"[]"` → `outreachPaused: true`
  every time, seed opt-out (Tom Becker) preserved.
- Opt-out entries `[null]`, `[""]`, `[" "]`, `[123]`, `[{}]`,
  `["Maya Patel","","Tom Becker"]`, `["Sam Rivera",null]`,
  `["Nadia Hassan","  ",42]` → paused in every case; valid names
  preserved; no blank/non-string entries retained.
- Healthy opt-out list → NOT paused (no false pause).
- UI revoke Maya → set ops store to `""` → reload → consents `[]`,
  Maya never active again; second reload still fail-closed.
- Front `""` → reload → still paused (no self-heal to unpaused).
- Resume flow (mixed valid+blank): send-all while paused contacts
  nobody → staff resume clears pause, opt-out kept → send-all excludes
  opted-out Maya (stays "Recall due"), Sam sent → reload keeps pause
  cleared and opt-out persisted.

## Defects

None found. No new LOWs.

## Honest limits

Simulated demo throughout — synthetic patients, localStorage only, no
real telephony/SMS/email/payment/clinical system. Corrupt-store cases
are synthetic tampering. Preview behavioural probing was blocked by
Chromium egress (above); evidence is the identical local build plus
Preview HTTP/copy verification. Stubbed speech recognition; real
voice/mic/iOS Safari, parent live UAT, merge sequencing and the user's
batched phone test remain the final gate (checklist item 10).
