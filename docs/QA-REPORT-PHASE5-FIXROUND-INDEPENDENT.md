# Independent QA Report — PIP AI Reception Desk, Phase 5 Fix Round

- **Verdict: SHIP**
- **Date:** Dec 10, 2026 (~10:00–10:35 p.m. EST)
- **QA agent:** independent (this report). The builder's report and probe scripts were **not** used or trusted — all probes below are my own, written fresh for this round.
- **Preview tested:** https://pip-ai-reception-desk-9p4uv0s9e-rtumma756.vercel.app
- **Claimed fix commit:** `6d20b74` — "?fresh=1 clears stored tickets; dashboard subtitle single period"
- **Claimed deployment:** `dpl_bsQwE5VX9ehKsM7KmsBVahBpegVv`, HTML marker `data-pip-build="phase5-fix1"`
- **Production:** https://pip-ai-reception-desk-rtumma756.vercel.app — checked only to confirm it is untouched (no fix marker); **not** used as the fix target.

## Method (my own probes, not the builder's)

- Fresh headless Chromium (Playwright chromium-1255 build) driven by a minimal CDP client I wrote for this round (`/tmp/qa-pip/cdp.mjs`, Node 24 built-in WebSocket). Clicks are real mouse events at element centres (with a DOM-click fallback only when a sticky element covers the point); inputs are set through the native setter + `input` events so React handlers run.
- Network reached the Preview through a small CONNECT relay I wrote (`/tmp/qa-pip/relay.mjs`) forwarding to the VM egress proxy — the first probe runs failed on proxy/SSL errors until this was in place; that was environment setup, not product behaviour.
- Probe scripts (all mine, in `/tmp/qa-pip/`): `qa-probe.mjs` (main round), `qa-recheck.mjs` (re-verification of the 4 initial FAILs), `qa-final.mjs` (barge-in characterisation + caller attribution). None import the builder's `scripts/verify-fixround.mjs`.
- Build/lint run by me in a fresh worktree at exactly `6d20b74` (`/home/hatch/pip-6d20b74-wt`, clean `npm ci` on the home disk — an earlier attempt on the 512 MB `/tmp` tmpfs failed on disk-full, which was my environment problem, not the product's; the clean re-run is what is reported here).
- Byte check: served Preview chunks downloaded and SHA-256-compared against the fresh local build at `6d20b74` (see §4).

## 1. Fix verification — both claimed fixes confirmed

### Fix 1 — REAL DEFECT: shared link (`?fresh=1`) did not start fresh

| # | Check | Result | Evidence |
|---|-------|--------|----------|
| F1 | Decline files a ticket (baseline) | PASS | Outcome "Message taken — ticket PIP-1001 is open"; filters `All (1) / Open (1)`; `localStorage pip-tickets-v1` = 1 ticket `PIP-1001` ("Open — message taken"), counter `1002` |
| F2 | `?fresh=1#demo` in a new navigation empties inbox + dashboard, strips the param | PASS | Filters all `0`; "No tickets yet — answer a call above and PIP will file the ticket here."; dashboard stats `0 Total calls / 0 Open / 0 Scheduled / 0 Resolved / 0 Cancelled`; URL became `…vercel.app/#demo` (no `fresh=1`); `pip-tickets-v1` and `pip-ticket-counter-v1` both `null` in storage |
| F3 | Repeatable + counter restarts | PASS | Filed a ticket in the fresh tab (again `PIP-1001`, counter `1002`), opened `?fresh=1#demo` again → all counts `0` again |
| F4 | Plain reload without `?fresh=1` keeps the ticket | PASS | After Decline, plain reload → `All (1)`, same ticket `PIP-1001`, counter unchanged |
| F5 | Navigation to `#demo` without the param does NOT clear | PASS | `All (1)` retained after navigating to `…/#demo` |
| F6 | Dashboard subtitle single period | PASS | Subtitle: "Maplewood Family Clinic · Mon–Fri 9:00 a.m.–5:00 p.m. · Sat 9:00 a.m.–1:00 p.m. Every call that filed a ticket in this browser, newest first. Simulated demo data, no real calls." — contains "p.m. Every", no "p.m.." |

The defect as originally reported (shared link showing the opener's old tickets) is fixed: a `?fresh=1` open starts with an empty inbox and numbering restarts at `PIP-1001`, while plain loads keep tickets.

### Fix 2 — COSMETIC: dashboard subtitle double period

Confirmed by F6 above (live subtitle shows `…1:00 p.m. Every…`, single period).

## 2. Regression — all checks pass

Main probe: **22/26 PASS** on first run; the 4 FAILs were all probe-side errors, each re-verified with a corrected probe (see notes). Effective result after re-verification: **26/26 PASS**.

| # | Check | Result | Evidence |
|---|-------|--------|----------|
| M0 | Preview serves the fix marker | PASS | `document.body data-pip-build="phase5-fix1"` in the live DOM (also in raw served HTML) |
| R1 | Guided tour (auto-open first visit, 3 steps, close) | PASS | Auto-opened on fresh profile; steps "Answer a call" → "PIP files a ticket" → "Find it in the inbox" ("Step 1 of 3"); Next advances; "Try the demo" closes; hero "Take the tour" re-opens |
| R2 | "Share this demo" copies the Preview `?fresh=1#demo` URL | PASS* | Button flips to "Link copied"; **real clipboard read** returns exactly `https://pip-ai-reception-desk-9p4uv0s9e-rtumma756.vercel.app/?fresh=1#demo` (also confirmed via an intercept of the app's `writeText` call). *First run read the clipboard promise without awaiting it — probe bug, corrected in recheck R2r. |
| R3 | Maya Patel full call → ticket filed, Resolved | PASS* | Outcome "You're all set — see you Thursday!"; `Resolved (1)`; ticket `PIP-1002`, caller "Maya Patel", status "Resolved" (verified via the read-only `__pipTickets` hook). *First run checked the caller against a reader that has no caller field — probe bug, corrected in final probe R3f. |
| R4 | Jordan Lee full call | PASS | Outcome "You're all set — see you Thursday!"; `All (3)` |
| R5 | Sam Rivera reschedule | PASS | Outcome "You're all set — see you Thursday!"; `All (4)`; live ticket status Resolved |
| R6 | Sam Rivera cancel | PASS | Outcome "All done — your Friday appointment is cancelled."; `Cancelled (1)`; `All (5)` |
| R6b | Cancelled ticket detail: no callback scheduler, transcript present | PASS | No `.callback-scheduler` in detail; transcript 676 chars |
| R7 | Callback scheduling (outcome screen) | PASS | Slot "Tomorrow · Fri, Dec 11 · 10:00 AM (morning)"; "Callback scheduled — Tomorrow · Fri, Dec 11 · 10:00 AM (morning)"; `Scheduled (1)` |
| R7b | Scheduled ticket + `callbackAt` persist across plain reload | PASS* | After reload: `Scheduled (1)`, `All (6)`; stored ticket `PIP-1002` has `status: "Scheduled"`, `callbackAt: "Tomorrow · Fri, Dec 11 · 10:00 AM (morning)"` (raw `localStorage`). *First run checked `callbackAt` against a reader without that field — probe bug, corrected in recheck R7br. |
| R8 | Re-file hint when inbox changes a live call's ticket | PASS | Resolved the live ticket from the inbox mid-call → live panel shows "Changed from the inbox — while this call is still live, the next reply re-files the ticket with the call's status." |
| R9 | Voice picker incl. mid-line switch (control state/events only) | PASS | Picker `Warm US=true` → `Warm UK=true` on incoming screen; mid-call switch to Calm → `Calm=true`, PIP line still rendering. **No audio was heard** — headless has no speakers; audible naturalness is NOT verified here. |
| R10 | Pause/Play and Mute toggles | PASS | "Pause voice" → "Play voice"; "Voice on" → "Voice muted" (and back) |
| R11 | Inbox filters + search | PASS | Counts `All (8) / Open (1) / Scheduled (1) / Resolved (5) / Cancelled (1)`; Open list 1 item, Resolved list 5; search "Jordan" narrows to 1 item (`PIP-1003 Jordan Lee`) |
| R12 | Dashboard stats / history / search / settings | PASS | Stats match inbox (`8 Total calls / 1 Open / 1 Scheduled / 5 Resolved / 1 Cancelled`); history 8 rows, newest first (`PIP-1008` first); dashboard search "Sam" → 2 rows; saved business name "QA Test Clinic" (then restored to "Maplewood Family Clinic"); empty name refused with "Business name can't be empty." and field reverted |
| R13 | Inbox ticket actions: assign + note | PASS | Assigned via the assign select ("Assigned to" shown); note "QA note — independent check" saved and shown in the detail |
| R14 | Exports contain real ticket data | PASS | Real downloads via the buttons: `pip-tickets-2026-12-10.csv` (9 lines incl. header) and `pip-tickets-2026-12-10.json`, both containing `PIP-1001`, "Maya Patel", "Jordan Lee", "Sam Rivera"; the read-only export hooks agree |
| R15 | 390 px viewport, zero horizontal overflow | PASS | At 390×844: `documentElement.scrollWidth = 390`; no element extends past x=391 |
| R16 | Honest "Simulated" labelling | PASS | Present in hero, demo bar ("Simulated — no real calls"), and dashboard ("Simulated demo data, no real calls") |
| R17 | Zero console errors / failed app assets | PASS* | Zero console errors, zero exceptions, zero HTTP ≥400 across all runs. *See the note below on `net::ERR_ABORTED` media requests — they are app-initiated audio stops, not failed assets. |

### Note on R17 — the `net::ERR_ABORTED` media entries (investigated, not a defect)

The first full run recorded 4× `net::ERR_ABORTED Media` against `/voices/warm-us/*.mp3`. I characterised them rather than dismissing them:

- Every aborted URL is a voice mp3 that **serves correctly** — all voice responses observed are HTTP **206** (range responses, normal for `<audio>` streaming); there are zero 4xx/5xx responses for any asset.
- The abort is the app's own `stopAudio()` (pause + unload) firing when the caller replies, switches voice, or pauses mid-line — i.e. barge-in. Proof: in a final probe where the caller let each line finish before replying (6 s before the first reply, 4 s between replies), there were **zero** failed requests across a full Maya call, with 6 voice responses, all 206.
- Rapid taps and a mid-line voice switch + pause in the recheck produced no additional failures beyond the barge-in stops, and no console errors or exceptions at any point.

So the aborts are the audible equivalent of cutting off a line that is no longer being listened to. They are not missing or broken assets. (Whether the waveform/line should keep playing after a fast reply is a product judgement, not a QA failure.)

## 3. Build, lint, byte check (all at commit `6d20b74`)

- `npm ci` (fresh, in the `6d20b74` worktree): **exit 0** — 346 packages.
- `npm run build`: **exit 0** — "Compiled successfully", TypeScript clean, static pages generated (`/` and `/_not-found`).
- `npm run lint`: **exit 0** — 0 errors, 6 warnings (5 pre-existing `@next/next/no-img-element` `<img>` warnings in `app/page.tsx`, 1 unused `e` in `scripts/deploy-vercel.mjs`). No new warnings from the fix.
- **Byte check vs the served Preview:** 8 files referenced by the served HTML (7 JS + 1 CSS) were downloaded and SHA-256-compared with the fresh local build at `6d20b74`. **6 of 8 are byte-identical** (different Turbopack file names, identical content). The 2 that differ are the two large framework/app chunks, and the differences are confined to Vercel Preview deployment instrumentation — the served chunk embeds `data-deployment-id "dpl_bsQwE5VX9ehKsM7KmsBVahBpegVv"` (the claimed deployment) and a `vercel.live` feedback-script injector, plus minifier variable renaming — with no app-code difference. The served app chunk contains the fix's storage keys (`pip-tickets-v1`, `pip-ticket-counter-v1`).
- **Production untouched:** production HTML has **no** `data-pip-build` marker and references a different (older) chunk set; production was not used as a test target.

## 4. Defects found

**None.** No functional defect, no regression, no console error, no failed asset.

## 5. Remaining limitations (what this QA could NOT check)

- **Audible voice is unverifiable headless.** There are no speakers or microphone in this environment. Voice switching (R9) is verified by picker control state and events only; whether Warm US / Warm UK / Calm actually sound right, and whether the spoken lines sound natural, was **not** checked. The voice mp3s do load and serve (206), and the app's own "Voice unavailable" note never appeared.
- **No real phone / real Safari check.** The 390 px check is a headless viewport, not a device. The pre-handover rule still applies: live-browser UAT and the user's phone test are the final proof.
- **Clipboard** was verified with a real `clipboard.readText()` in the headless browser (permission granted via CDP); on a real device the OS clipboard path is the same API, but it was not tapped on a phone here.
- The first build/lint attempt failed on a full `/tmp` (my environment issue, fixed by moving the worktree to the home disk and re-running cleanly — exit 0 for both).

## 6. Open condition for the parent

- **Live-browser UAT on the new Preview** (`https://pip-ai-reception-desk-9p4uv0s9e-rtumma756.vercel.app`), then the **batched phone test** — per the standing pre-handover gate, this headless SHIP is not a substitute for either.
- No code was changed, nothing was deployed, and the production alias was not touched by this QA.
