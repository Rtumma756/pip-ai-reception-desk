# PIP base merge + Phase 9 LOW fix round — builder report

Branch `pip-wholesome-merge` (worktree `~/workspace/pip-merge-wt`),
from `pip-rebrand-wholesome` @ 752dc52, merging `phase8-whitelist`
@ f416ea3 (merge base 7339639). Production untouched: no production
deploy, no alias move, never re-pinned to
dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN. Preview-only via
scripts/deploy-vercel.mjs.

User decisions honoured: Dec 11 standing checkout-processing
approval; Dec 12 "Tight whitelist, verify once, freeze" — matcher
logic unmodified (`git diff phase8-whitelist -- app/matcher.tsx`
is empty; whitelist version verbatim, 16,532 B).

## Uncommitted Phase 9 tree — call: KEEP AND RESUME

The main workspace held an interrupted fix round: app/business.tsx,
app/safety.tsx, 9 regenerated urgent MP3s, scripts/gen-voices-
phase9.py, untracked scripts/verify-phase9-fixround.mjs. Judged
against docs/QA-REPORT-PHASE9-INDEPENDENT.md D1/D2/D3 it was
exactly on-spec (phone-event update-in-place; urgent-menu/988/
poison lines restored to spec wording in safety.tsx AND the
generation script, speak text = on-screen text; MP3s regenerated
×3 voices, all < 92,160 B). Preserved first as a patch + MP3 copies
in the worktree, then applied onto the merged tree (text via
git apply, MP3s copied — binary patch lacked full index lines).
Main workspace tree left undisturbed. tsconfig.tsbuildinfo
discarded as build noise.

## Merge conflicts

One file conflicted: app/demo.tsx (2 hunks). The rebrand/Phase 9
side had refactored the ticket store to app/business.tsx, handoff/
negotiation to app/scenarios.tsx, and staff actions to
useTicketActions in app/review.tsx; the whitelist side had modified
the old inline copies. Resolution: refactored structure (HEAD) wins
both hunks, with whitelist behaviour ported into the new homes
where auto-merge had not already carried it:

- Two-tab store guards (allocTicketNumber skip-taken,
  mergeWriteTickets union/newer-wins): auto-merged into
  business.tsx. Verified present.
- Toronto-time negotiation (D-2): scenarios.tsx copy was still
  device-local; ported torontoParts/torontoSlotLabel version from
  the whitelist inline code; unused toronto imports dropped from
  demo.tsx.
- D-7 agreed-in-call history: review.tsx adjustCallback still
  wrote `callbackAgreedInCall: false`; changed to preserve
  `t.callbackAgreedInCall ?? false` with the D-7 comment.
- Auto-merged clean: business.tsx, callback.tsx (Toronto slots,
  D-5 purpose sync), review.tsx (case-reference row), scenarios.tsx
  (offeredSlotId), voice.tsx (matcher re-export), PHASE8.md,
  deploy script. Inbox scheduler defaultPurpose (D-5) already
  merged in demo.tsx.

Phase 8 behaviour surviving: review queue, in-call negotiation,
routing, timeline, Toronto-time, two-tab sync. Rebrand look +
Phase 9 safety flows surviving; copy generalised to front desk &
contact center, Maplewood Family Clinic = sample business.

File sizes (cap 92,160 B): demo 87,875; business 56,952; safety
25,169; hero 25,047; callback 23,306; review 20,785; scenarios
18,634; voice 18,513; matcher 16,532; page 15,040; speech 12,989;
panels 9,008; tour 8,231; share 2,347; layout 680. No split needed.

## Phase 9 LOWs

- D1 phone timeline duplicate: appendTimeline updates the single
  phone-captured event in place (detail + timestamp), collapsing
  stored duplicates.
- D2 urgent-menu line: "If this could be an emergency, please hang
  up and call 911 now. I can't assess symptoms, and this demo
  cannot call for help."
- D3 988/poison lines append "This demo cannot call."
- MP3s regenerated ×3 voices (calm/warm-uk/warm-us), 60,525–83,757 B.
- Evidence: scripts/verify-phase9-fixround.mjs 20/20 (exact lines
  on screen, recording URLs requested, single phone event after
  re-save with updated detail/timestamp, identity/after-hours/CC
  regressions, 390px zero overflow, zero console errors).

## Self-test (local production build, headless, stubbed SR)

Build clean (next build, TypeScript ok); lint 0 errors (7
pre-existing warnings). Note: worktree node_modules copied from
main workspace (symlink breaks Turbopack; npm ci stalled on
egress) — build evidence is from that tree.

- verify-whitelist.mjs: 630/630; matcher 612 cases, wrong commits
  0/478, clear 134/134.
- verify-phase9-fixround.mjs: 20/20.
- verify-phase9.mjs: 56/57 — sole fail "zero console errors" from
  two ERR_TIMED_OUT resource loads (concept GIFs from GitHub raw
  under egress contention; poster fallback covers them; not an app
  error). All safety/identity/after-hours/FAQ/multi-call/search/
  export/review/CC checks passed.
- verify-rebrand.mjs 39/39; verify-rebrand-fixround.mjs 26/26.
- verify-merge.mjs (new): 20/20 — hero labelled sample, Maya case
  reference 1042 + chips + Toronto negotiation agree (stored
  "Today · Fri, Dec 11 · 3:00 PM (afternoon)", agreed-in-call),
  simulated outbound callback, review→approve stored Approved,
  routing recorded, search by case reference, real CSV+JSON
  downloads, share + Command Center present, 1440/834/390px zero
  overflow, zero app console errors.
- verify-phase8-fixround.mjs could not run: it waits for
  networkidle and the external GIF fetch times out in this
  environment (2 attempts). Its D-1..D-7 substance is covered by
  whitelist + merge probes above; independent QA should re-run it
  where egress allows.

Standing gates: simulated + honest labelling, synthetic data only,
always free, no fake customers/stats (labelled sample), no
clinical advice/triage (urgent → handoff + 911/988/811 guidance),
no real telephony/SMS/email, voice capture + talk timer retained,
rebrand premium level retained (rebrand probes green), phone +
tablet + desktop verified.

## Preview

Preview deployed (second attempt; first timed out at the tool
level after uploading most files, second resumed staging):
deployment dpl_5vwrdDWs5ebbHpxbL7esGaSCVaVn,
https://pip-ai-reception-desk-99q926ep9-rtumma756.vercel.app —
marker fetch 200 with rebrand hero copy. Note the deploy ran
before this doc/commit, from the same tree minus docs/MERGE-
BUILDER.md and the merge commit itself.

Production untouched throughout.
