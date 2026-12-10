# PIP Phase 4 — the business side (dashboard, ticket actions, profile, search, export)

Date: 2026-12-10. Stage: Phase 4, Preview only. Do not merge to production.
Advance approval: user, Dec 10, 2026, ~8:40 a.m. EST ("Move forward will
all phases for pip till complete"). Preview only in this phase; the merge
happens after QA + live verification.

## What was built

### 1. Dashboard (new view, `#dashboard` + nav link)

After the tickets inbox, in the same page. P3/W1 pattern: five stat
cards above the fold, then the call history, then the profile settings.

- **Counts** — Total calls, Open, Scheduled, Resolved, Cancelled. Every
  figure derives from the same ticket list as the inbox (one ledger, no
  second count). "Total calls" counts calls that filed a ticket — a call
  that never gets past the greeting files nothing, same as the inbox.
- **Call history** — every demo call that filed a ticket, newest first:
  caller, scenario, outcome, ticket number, time filed, status pill, and
  assignee when one is set. Clicking a row opens that ticket's inbox
  detail view. Time comes from the new `createdAt` field (ISO, set when
  the ticket is first filed); tickets filed before Phase 4 have none and
  show "—".
- **Empty state first** — with no calls the stats read 0 and the history
  says where calls come from ("answer a call above…"). Export buttons
  are disabled until there is something to export.

### 2. Ticket actions (inbox detail view)

- **Assign** — a select with a fixed staff list: Priya — Reception,
  Dr. Lee, Nurse Alex. "Nurse Alex", not "Nurse Sam", so staff are never
  confused with caller Sam Rivera. Assignment is immediate (the select
  is the action, no separate save) and shows in the detail view, the
  live ticket panel, the dashboard history row, and the export.
  "Unassigned" clears it.
- **Mark resolved** — moves the ticket to Resolved. Shown only for
  Open/Scheduled tickets: Resolved tickets show "Resolved", Cancelled
  tickets show "Cancelled — no further action" and get no actions at all.
- **Add a note** — textarea + Add note; notes list under it with
  timestamps, oldest first, persisted in localStorage.
- All three write the same `pip-tickets-v1` store as the inbox, so the
  detail view, dashboard, and export always read the same record.
  Re-filing a live call (`persistTicket`) preserves assignee, notes,
  filed time, and callback time — the call re-filing never wipes work
  done on the ticket from the inbox.

### 3. Business profile settings (dashboard section)

Business name, hours, services (one per line) — editable, persisted in
`pip-profile-v1`, reflected in the demo header ("{name} · Simulated —
no real calls…"), the hero note ("Simulated demo for {name}…"), the
incoming screen ("Answering for {name}"), and the dashboard (name +
hours in the sub-line, services as chips). Defaults describe the small
clinic the demo scenarios imply: **Maplewood Family Clinic**,
Mon–Fri 9:00 a.m.–5:00 p.m. · Sat 9:00 a.m.–1:00 p.m., Check-ups /
New-patient visits / Prescription renewals.

- Name is required: an empty name is refused inline ("Business name
  can't be empty.") and the saved profile is untouched, so valid work
  is never lost to one bad field. Hours and services are optional.
- The greeting line ("Hi, this is Pip, your AI receptionist…") has no
  business reference in it, so there is nothing to reflect there. The
  pre-recorded greeting audio says the same words as the on-screen
  line, and changing the words would make the audio lie — so the
  greeting is deliberately unchanged.

### 4. Ticket search

Search box in the inbox and in the dashboard history, same matcher:
caller name, ticket number, need/keyword (need, outcome, slot,
callback, assignee, scenario, note text). Every word must match
somewhere, so "maya thursday" narrows instead of widening. Combines
with the status filter. A no-results state keeps the query, names it,
and offers recovery (Clear search / Clear button) — P10.

### 5. Export

Download CSV and Download JSON buttons in the dashboard header
(browser download, no server). Both cover the same columns: ticket,
caller, scenario, need, status, slot booked, outcome, callback time,
assigned to ("Unassigned" in CSV, null in JSON), notes (with
timestamps), filed at. Filename `pip-tickets-YYYY-MM-DD.csv` / `.json`.
CSV values are escaped (quotes doubled, fields quoted when they contain
a comma, quote, or newline).

## Files changed

- `app/business.tsx` — **new**. Phase 4 data model on top of the ticket
  store (`SavedTicket` with `createdAt` / `assignee` / `notes`,
  `ticketBucket`), the staff list, the profile store (defaults, load,
  save), the search matcher, the export generators + download helper,
  and the `Dashboard`, `TicketActions`, and `ProfileSettings`
  components. Split out of `app/demo.tsx` on purpose: demo.tsx was
  already 78,682 bytes and the Vercel upload path caps a single file at
  ~90 KB — a single-file Phase 4 would have been skipped by the deploy
  script and the Preview would have served stale code. demo.tsx is now
  84,767 bytes, business.tsx 19,020 — both under the cap.
- `app/demo.tsx` — imports the Phase 4 module; profile state + save
  handler; `persistTicket` preserves Phase 4 fields on re-file;
  TicketPanel shows the assignee; inbox search box + combined
  filter/search; `TicketActions` in the detail view; `Dashboard`
  rendered after the inbox; business name in the demo bar and the
  incoming screen; test hooks `__pipExportCsv` / `__pipExportJson` /
  `__pipTickets` (read-only views of the ticket list, same pattern as
  the Phase 3 hooks). No Phase 1–3 flow changed: scenario beats,
  matcher, voice input, callback scheduling, and ticket filing are
  untouched.
- `app/page.tsx` — Dashboard nav link; hero note shows the business
  name (via the `onProfileName` callback from the demo); passes the
  callback through to the demo.
- `app/globals.css` — dashboard stat cards, history rows, search
  inputs, ticket actions, profile form, `#dashboard` scroll-margin,
  `color-scheme: dark` for native controls, 390px stacking (stat grid
  5 → 2 columns).

## Data model

```ts
// localStorage pip-tickets-v1 (per ticket, additions in bold)
{ id: "PIP-1001", scenario, caller, need, preferred, slot, callback,
  outcome, status, transcript, callbackAt?,
  createdAt?: string,   // ISO, set on first file; pre-Phase 4 tickets lack it
  assignee?: string,    // "Priya — Reception" | "Dr. Lee" | "Nurse Alex"
  notes?: { text: string; at: string }[] }

// localStorage pip-profile-v1
{ name: string, hours: string, services: string[] }
```

## Deliberate rules

- **Simulated, browser-only, free.** No backend, no keys, no spending,
  no data leaves the browser. Honest "Simulated — no real calls,
  synthetic data only" labelling throughout, same as Phases 1–3.
- **One ledger.** Dashboard counts, history, inbox, detail view, and
  export all read the same `pip-tickets-v1` list; nothing is
  double-counted and no figure is hard-coded.
- **Cancelled is terminal.** Cancelled tickets never offer scheduling
  (Phase 3 rule, unchanged) and get no ticket actions either.
- **A still-live call can overwrite a manual status change.** If a
  ticket is marked Resolved from the inbox while its call is still
  live, the next beat re-files the ticket with the beat-derived status.
  Assignee, notes, filed time, and callback time survive (they are
  preserved on re-file); only the status can be overwritten, and only
  while the call is still running. After the call ends nothing re-files.
- **The greeting never names the business** (see §3 above) — the
  pre-recorded audio and the on-screen line must stay identical.

## Local verification (this round, headless Chrome, `next start`)

- `npm run build` exit 0; `npm run lint` exit 0, 0 errors, 6 warnings
  (the same 6 pre-existing warnings as Phase 3 — no new ones). Two
  `react-hooks/set-state-in-effect` errors found during the round (the
  profile load and the settings-draft sync) and fixed with the same
  deferred-microtask pattern Phase 3 uses for the inbox load.
- Builder probe (61 checks, `/home/hatch/pip-qa-phase4-builder/probe.mjs`,
  fresh CDP driver, report `report.json`, local egress relay as
  transport only): dashboard empty state (stats 0, export disabled,
  default name in hero + demo bar), Maya full call → Total 1 /
  Resolved 1 / history row with outcome, Jordan full call → Total 2 /
  Resolved 2 / newest-first, Sam decline → Total 3 / Open 1, inbox
  search ("maya" → 1, "PIP-1002" → 1, no-match message, "thursday" →
  2, clear restores 3), assign Dr. Lee (persisted + shown in detail +
  history), add note (shown + persisted), Resolved ticket has no
  second Resolve button, manual resolve of the declined ticket
  (Resolved 3 / Open 0), CSV header + 3 rows + assignee/note content,
  JSON parses with assignee/notes/filedAt, **a real CSV download
  captured and byte-identical to the generator output**
  (`pip-tickets-2026-12-10.csv`, 650 chars), profile save (hero, demo
  bar, dashboard hours/services, persisted, survives reload), empty
  name refused inline with the saved name untouched, callback
  scheduling regression (outcome → Scheduled 1, callbackAt persisted),
  cancel regression (no scheduler on the cancel outcome, Cancelled 1),
  390px no overflow on load / in-call / on dashboard, zero console
  errors / exceptions / failed requests — **61/61 PASS**.
- One probe artifact, not a product bug: the first run (Chrome without
  the egress relay) reported 2 failed requests for the GitHub raw GIF
  URLs (`ERR_TUNNEL_CONNECTION_FAILED`) — the sandbox has no direct
  internet; with the relay (as the Phase 3 QA round ran it) the GIFs
  load and the run is 61/61 with zero failed requests. The GIFs are
  served from GitHub raw URLs by design (90 KB upload cap) with local
  poster fallbacks; see `app/page.tsx`.

## Fix round — Q4-1 + Q4-2 (independent QA NO SHIP, `docs/QA-REPORT-PHASE4.md`)

- **Q4-1 — Cancelled tickets offered assign + notes, and the writes
  persisted.** `TicketActions` (`app/business.tsx`) now renders no
  assign select and no note form for Cancelled tickets — only the
  "Cancelled — no further action" line and the read-only list of notes
  already on the ticket. Defence in depth: `assignTicket` and
  `addTicketNote` (`app/demo.tsx`) refuse writes to Cancelled tickets.
  Open/Resolved tickets are unchanged.
- **Q4-2 — after any recognition error the mic was dead until the 15 s
  watchdog fired.** `onerror` (`app/demo.tsx`) now clears the stale
  recognition ref and disarms the watchdog, so the next mic tap starts
  a fresh session — and the watchdog can no longer swap the error for a
  misleading timeout message (O-2). Same one-line clear added to the
  `recog.start()` catch, the same stale-ref trap. The plain-language
  error stays visible until the next attempt.
- Builder self-check (headless Chrome, `next start`, stubbed
  recognition — no audio heard): Q4-1 11/11, Q4-2 15/15, including the
  exact QA reproductions (Cancelled detail: no assign select, no note
  form, ticket untouched across reload; network error → immediate
  re-tap starts a fresh session, start-attempts 1 → 2, no watchdog-15s
  event, fresh session matches and advances the beat). `npm run build`
  exit 0; `npm run lint` exit 0, 0 errors, 6 pre-existing warnings.
  `app/demo.tsx` 86,005 bytes, `app/business.tsx` 19,679 bytes — both
  under the 90 KB upload cap. Independent re-QA still owed; this
  Preview is not presented as done.
- **Fix-round Preview (Dec 10, commit `f4fff18`):**
  `dpl_2yfsM1gZuWoPzEkS4QrzWFw1Yh2P` —
  https://pip-ai-reception-desk-95jwmio56-rtumma756.vercel.app
  (deployment created with no alias). Builder re-verified all three
  UAT findings headless on the local build of the same commit (52/52
  checks, one profile, Maya → Jordan → Sam-cancel → Decline) and
  confirmed the Preview serves the new code ("Try another scenario"
  in the served JS chunk; "Business dashboard" / "Maplewood" in the
  served HTML). Production alias verified untouched (still Phase 3:
  Maya Patel / PIP, no dashboard or profile markers). Headless
  Chromium could not reach the Preview URL directly in this sandbox
  (egress proxy `ERR_TUNNEL_CONNECTION_FAILED`), so no live-browser
  tap-through ran on the Preview itself — the live-browser UAT
  re-check is still owed.
- **New Preview deployment:** `dpl_EQFtsX23fQeWxMq5gFbzUxZh2on5` —
  https://pip-ai-reception-desk-4glnl7afe-rtumma756.vercel.app
  (commit `4554015`). Builder re-verified both fixes live on this
  Preview with fresh headless probes (Q4-1 11/11, Q4-2 15/15, zero
  console errors / exceptions); production alias untouched (deployment
  created with no alias).

## Fix round — live-browser UAT findings (Dec 10)

Three findings from live-browser UAT on the Phase 4 Preview, fixed in
this round (Preview only; production alias untouched).

### F-1 — Stale demo-panel ticket status (real defect)
After marking PIP-1001 Resolved in the inbox detail view, the live
demo panel still showed "Scheduled" — and the inbox and dashboard
correctly showed Resolved. Root cause: the live panel rendered
beat-derived rows (`ticketRowsFor`) plus a `callbackScheduled` state
override, never the filed record — so an inbox change (Mark resolved,
schedule a callback) could not reach it. Fix (`app/demo.tsx`):
the panel now reads `status` / `callback` / `callbackAt` from the
filed record in `pip-tickets-v1` (`liveTicketRecord`, moved up to the
panel derivation) whenever one exists; the beat-derived rows still
supply caller / need / slot / outcome, and the `callbackScheduled`
override survives only as a fallback for a record storage failed to
persist. While a call is still live each choice re-files the
beat-derived status, so the stored status agrees with the live call —
the documented still-live-call overwrite rule stands; only after the
call ends can inbox and panel diverge, and the store is the
tie-breaker. Verified headless: outcome scheduler → Scheduled in
panel + inbox + dashboard; inbox Mark resolved → Resolved in all
three; inbox scheduler → Scheduled in all three; re-resolve →
Resolved in all three; after reload, inbox detail + dashboard still
Resolved (the live panel only renders for the current call, so after
a reload it appears only once a new call starts — stated plainly,
not claimed as checked).

### F-2 — Scenario picker is one-shot (product limitation)
After the first call the picker never reappeared: "Run it again" /
"Replay call" re-answered the same scenario, "Clear saved tickets" +
reload did not reset the demo/call state, and Decline existed only
on the first-visit incoming screen — so UAT could not run Jordan,
Decline, and Sam-cancel paths in one browser profile. Fix
(`app/demo.tsx`): new `backToPicker()` helper (stops listening /
speech, `started`/`declined` false, beat 0, callback + selection
cleared) wired to a new "Try another scenario" button in the outcome
view AND in the call-controls row (mid-call escape, so a restart by
habit never strands the user in the same scenario until the call
ends); "Clear saved tickets" now also calls `backToPicker()` and
resets the provisional ticket number. "Run it again" and "Replay
call" keep their long-verified restart-same-scenario behaviour.
Decline is unchanged on the incoming screen — now reachable after
every call via the picker. **Latent bug found by this fix while
verifying it:** `decline()` reused `filedIdRef` from the previous
call, so declining after a completed call overwrote that call's
ticket (Sam's Cancelled PIP-1003 was re-filed as an Open
message-taken ticket). `decline()` now claims a fresh number first,
mirroring `start()`. Verified headless in ONE profile, no storage
clearing by hand: Maya → "Try another scenario" → Jordan → "Run it
again" (restart confirmed) → mid-call "Try another scenario" →
Sam-cancel → "Try another scenario" → Decline (PIP-1004, Sam's
Cancelled PIP-1003 intact) → "Clear saved tickets" returns to the
picker with zeroed stats.

### F-3 — minors
- **(b)** A refused empty-name save left the profile name field
  blank. Fix (`app/business.tsx`, `ProfileSettings.save`): the field
  reverts to the saved name on refusal.
- **(c)** A call-history row for a call still in progress showed "—"
  for the caller until intake completed. Fix (`app/demo.tsx`,
  `ticketRowsFor`): caller is named from beat 1 — the ticket is first
  filed on the first choice, when the caller is already known from
  the incoming screen. Beat 0 (never filed) keeps "—".

Headless verification this round: 52/52 checks green (local
`next start`, Playwright Chromium, one profile; voice muted —
headless has no speakers/mic, so audio/TTS is not claimed). No
Phase 1–4 behaviour changed besides the three fixes above:
scenario paths, Decline, callback scheduling, voice picker,
mute/pause, inbox filters incl. Cancelled, dashboard, search,
export, persistence all re-checked in the same run; 390px shows no
horizontal overflow on load or mid-call. `app/demo.tsx` is now
89,718 bytes — still under the deploy script's 92,160-byte
single-file upload cap, but close; the next change that grows it
past the cap will need another split like Phase 4's `business.tsx`.

## Deployments (Preview only — no production merge in this phase)

- `dpl_8Fib7CgRApx3qKGmyrimPNRVpTRf` — final, builder-verified build:
  https://pip-ai-reception-desk-m7syen1ou-rtumma756.vercel.app
  (verified serving Phase 4: "Business dashboard", "Download CSV",
  "Maplewood Family Clinic" in the served HTML)
- Production alias verified untouched (still Phase 2 — Phase 3 is
  being merged in parallel by another worker; this phase adds no
  production change).

## What was NOT heard

As in Phases 1–3: no audio was heard anywhere — headless Chrome has no
speakers and no real microphone. Voice input, the Kokoro lines, and the
browser-TTS fallback were not re-probed here (unchanged Phase 1–3
code, covered by the Phase 3 QA report); the probe clicked reply chips
through the calls. Whether anything sounds right on a real phone is
decided only by the user's phone test in real Safari, batched at the
end of all phases per the standing rules. The live-browser UAT
tap-through is still owed for this phase.
