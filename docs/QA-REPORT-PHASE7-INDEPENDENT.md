# PIP Phase 7 — INDEPENDENT QA report

Date: 2026-12-11. Independent QA agent (did not build Phase 7; probes written
fresh from `docs/PHASE7.md` + `docs/SCOPE-AUDIT.md`, builder probes/evidence not
reused). No code changed, nothing deployed, production alias untouched.

- **Build under test:** Preview
  https://pip-ai-reception-desk-n1rhhxnpd-rtumma756.vercel.app
  (deployment `dpl_oyKBeT7raJNHrgfyGHnrfDeEJH8B`, commit `02f5358`, docs `7073cbe`).
- **Production:** https://pip-ai-reception-desk-rtumma756.vercel.app — verified
  still Phase 6 (below).
- **Verdict: CONDITIONAL SHIP** — one Medium defect (ticket-timeline merge:
  duplicated "Callback completed", "Callback scheduled" loses its timestamp,
  also in exports) must be fixed and that slice re-verified before the
  production merge. Everything else verified passes. The user's phone test in
  real Safari remains the final proof for real audio/recognition/iOS.

## Method (exactly what ran where)

- Headless Chromium on this VM **cannot reach the Preview directly**
  (`ERR_TUNNEL_CONNECTION_FAILED` on navigation, reproduced). So:
  - **Preview + production identity and all 27 voice MP3s:** HTTP fetches
    (curl through the egress proxy) — HTML, all JS chunks, marker scan,
    byte-compare of every MP3 against the repo files.
  - **All behaviour:** my own Playwright probes (98 checks) against a local
    production build (`next build` + `next start`) of the same commit
    (`7073cbe` = `02f5358` + docs), fresh browser contexts per scenario,
    stubbed `SpeechRecognition` + fake `getUserMedia`, recorded
    `HTMLAudioElement.play()` calls, fake clock for the 60 s cap, real
    CSV/JSON downloads read back from disk, 390 px viewport emulation.
    A stub result is never reported as heard audio.
- Probe artifacts: `~/pip-qa-phase7-independent/` (`probe.mjs`, `probe2.mjs`,
  `http-check.py`, logs, downloaded `a.csv`/`a.json`).

## Results: 94/98 checks pass; 4 fails, all one defect

(Three initial probe bugs — a voice-chip selector hitting the hero mood strip,
CSS-uppercase `innerText`, a fake-clock timer expectation — were re-probed and
pass; see Limitations for the external-GIF console errors.)

### 1. Identity / build — PASS
- Preview HTTP 200; its 7 JS chunks (658,519 B) contain **all** Phase 7
  markers: "Simulate callback call", "Simulated callback — no real call is
  placed", "1042 or 1043", "Speak to a person", "Needs human", "Toronto time",
  "Callback purpose", "Ticket timeline", "Case reference".
- Production HTTP 200; its chunks (637,697 B, different fingerprint) contain
  **none** of those markers — still the Phase 6 build. ("Try another scenario"
  exists in both; it predates Phase 7 on the ended-call screen.)
- `npm run build` exit 0; `npm run lint` exit 0, 0 errors, 6 pre-existing
  warnings. Largest source file `app/demo.tsx` 89,379 B < 92,160 cap; every
  `app/`/`public/voices/` file under cap (only the two known concept GIFs are
  over, as before).

### 2. Outbound callback scene — PASS
- Reachable from **ended-call screen, declined view, inbox detail, dashboard
  row** — each exercised. Only for Scheduled tickets with a callback: a
  just-resolved ticket with no callback offers no Simulate button; cancelled
  tickets offer none anywhere (ended screen, detail, dashboard row) and no
  scheduler/actions.
- Scene card references ticket number+caller, purpose, agreed time with
  "Toronto time", booked slot, and Maya's case reference; honest
  "Simulated callback — no real call is placed" throughout; waveform present.
- Chips + stubbed voice: listening timer ticks (0:01 observed), voice confirm
  ("yes that time still works") → **same ticket** Resolved,
  `callbackCompletedAt` set, outcome "Callback completed — appointment
  confirmed (Thursday at 10:30 a.m.)", "You said:" + matched label + talk time
  in transcript, no duplicate ticket.
- Different-time → stays Scheduled, outcome logged, completion recorded.
- Message variants: book Thursday 10:30 → slot booked + Resolved on same
  ticket; help → "Needs human", Open, outcome logged.
- Abandoning silently writes nothing (ticket byte-identical); abandoning after
  a no-match utterance files the words, stays Scheduled, no completion stamp.

### 3. Ticket timeline — FAIL (Medium defect, see below)
Events present and persisted across reload: inbound, ticket-created, case
reference, slot booked, callback scheduled (purpose + Toronto time), callback
completed, outcome; handoff tickets log human-handoff. A seeded pre-Phase-7
ticket derives inbound/created/slot/callback/outcome from existing fields with
**no invented purpose or timestamps** (derived entries show "—"), gains the
Toronto label, and completes a callback normally. **But** on any Phase 7
ticket that completes a callback, the displayed/exported timeline is wrong
(evidence in Defects).

### 4. Purpose + Toronto time — PASS
Per-scenario defaults verified (Maya booked "Confirm the rebooked
appointment", Maya message "Follow up — rebook the missed appointment",
Jordan "Confirm the first visit" / message variant, Sam "Confirm the
appointment change" / "Follow up — change the appointment", handoff ticket
included); editable (custom purpose stored/shown), blank falls back to the
default (never blank). Purpose + "Toronto time" verified in scheduler chips
and confirmation, inbox row, dashboard row, detail panel, scene card,
timeline detail, CSV, and JSON (`callbackTimezone: "Toronto time"`).

### 5. Rows — PASS
Inbox and dashboard history rows both show "Callback: … · Toronto time ·
Purpose: …" (and "Needs human" where flagged) without opening detail.

### 6. Maya case-reference beat — PASS
Curious line verbatim ("…can I confirm your case reference? I heard 1042 or
1043. Could you read the last digit again?"), Curious mood, both chips.
Matcher (via the page's own hook at that beat + stubbed voice): "two", "3",
"1042", "one zero four two", "ends in three", "it ends in two" all match the
right chip; "1042 or 1043", "two three", nonsense, empty → no match. Voice
"1042 or 1043" saved as not-matched, beat held, retry "ends in three"
advanced; reference 1043 stored, shown in live panel/detail, searchable,
exported. Ticket numbering unchanged (PIP-1001…); Jordan/Sam flows have no
reference beat and are otherwise unchanged.

### 7. Human handoff — PASS
"Speak to a person" during intake → Calm line verbatim + chips. Decline
resumes the **same beat**; accept (tap and stubbed voice) → exactly one ticket
(including from beat 0, caller named), "Needs human" in row/detail/search/
export, outcome + timeline recorded, honest "Simulated handoff — no real
person was connected". Flagged ticket remains assignable, note-able,
schedulable, and its callback scene runs (help variant re-flags correctly).

### 8. Minor folds — PASS
"Try another scenario" on the declined view returns to the picker (3 scenario
cards; verified via DOM after an `innerText` case artifact in my probe).
Open detail closes when search/filter excludes its ticket.

### 9. Full regression — PASS
All 3 scenarios E2E (Maya Thu slot, Jordan Thu-afternoon, Sam reschedule +
Sam cancel); Decline; voice capture interim "Heard:" + timer; 60 s cap under
fake clock saves the words ("stopped at 60 seconds"), beat not advanced;
re-file hint appears while live after inbox-resolve and clears on next reply
(status re-filed per the standing rule); multi-call integrity in one profile
(callback scene + handoff + decline + 4th live call: exactly one ticket per
call, PIP-1001…1004, first ticket **byte-identical** after every later call);
callback scheduling from ended/declined/inbox/dashboard entry points;
cancelled = no actions; filters with counts; assign/note/resolve; dashboard
counts agree with inbox; search by reference, purpose words, note text,
transcript words, timeline words; **real CSV/JSON downloads** read back (new
columns/fields, Toronto label, blank-CSV/null-JSON for absent
purpose/reference on old tickets, `needsHuman` boolean); settings empty name
refused + field reverted, save reflected; tour 3 steps, not reshown, reopen
path present; `?fresh=1` empties tickets and strips the param, plain reload
keeps them; voice picker mid-line switch replays the same line in the new
pack (`warm-us/b0 → calm/b0 → warm-uk/b0`) with no transcript duplication;
mute/pause toggles; 390 px zero horizontal overflow on load and in-call
(reference beat); zero page errors and zero failed **local** requests.

### 10. New voice MP3s — PASS
All 27 (9 lines × warm-us/warm-uk/calm) fetched from the Preview: HTTP 200,
each < 92,160 B (largest calm/b-ref 85,293 B), **byte-identical** to the repo
files. Speak text = on-screen text for all 9 lines: every `LINES` entry in
`scripts/gen-voices-phase7.py` matches the corresponding string in
`app/demo.tsx`/`app/callback.tsx` (apostrophe-normalised), and the line-id →
file mapping (`b-ref`, `handoff-offer/done`, `cb-booked/message`,
`cb-done-confirm/change/booked/help`) is what the code requests
(`/voices/{pack}/{lineId}.mp3`, observed in recorded play calls).

## Defects

### D-1 (Medium) — Timeline merge duplicates "Callback completed" and drops the "Callback scheduled" timestamp
On every Phase 7 ticket that completes a callback, ticket detail (and the
CSV/JSON timeline) shows, verbatim from my probe:

```
Callback scheduled  Today · Fri, Dec 11 · 4:00 PM (afternoon) · Toronto time · Purpose: QA confirm slot with Maya   —
Outcome logged      Confirmed — see you Thursday                                                                 Dec 11, 1:55 PM
Callback completed                                                                                               Dec 11, 1:55 PM
Callback completed  Today · … · Toronto time · Purpose: QA confirm slot with Maya                                Dec 11, 1:55 PM
Outcome logged      Callback completed — appointment confirmed (Thursday at 10:30 a.m.)                          Dec 11, 1:55 PM
```

JSON export timeline types: `[inbound, ticket-created, case-reference,
slot-booked, callback-scheduled (at: null), outcome, callback-completed,
callback-completed, outcome]`. Same shape in the message-book variant.
Handoff tickets similarly show a derived "Needs human —" with no timestamp
next to the stored, timestamped "Human handoff (simulated)".

Root cause is in `deriveTimeline` (`app/business.tsx`): derived events are
merged with stored events, but (a) a stored `callback-scheduled` is never
allowed to replace its derived twin, so the stored timestamp is discarded;
(b) the derived `callback-completed` (from `callbackCompletedAt`, no detail)
doesn't dedupe against the stored one (with detail), so both render.
The stored record itself is correct — this is display/export derivation only;
no ticket data is lost or mutated. It contradicts PHASE7.md §2 ("each with a
timestamp") on the phase's headline Outcome step, in the UI and both exports,
so it should be fixed before merge. Fix is local to `deriveTimeline`
(prefer stored events over derived twins of the same type; don't derive
`callback-completed`/`needs-human` when a stored equivalent exists), then
re-verify: completed-callback timeline (booked + message variants), handoff
timeline, old-ticket derivation unchanged, exports.

No other defects found. (Two "Outcome logged" entries — inbound outcome, then
callback outcome — are arguably correct history; with D-1 fixed their order
should be checked once, since the un-timestamped scheduled entry currently
sorts ahead of the inbound outcome it actually followed.)

## Limitations (plainly)

- **Real audio, real recognition accuracy, iOS push-to-talk: not verifiable
  headless** (no mic/speakers). Voice judged from transcript, "You said:"
  lines, timers, waveform, recorded play() targets, and stubbed recognition.
  The 27 MP3s are verified as served files with matching speak text, never
  heard. The user's phone test in real Safari is the final proof.
- **Preview not driven in a browser** — VM headless Chromium cannot reach it
  (tunnel failure); behaviour ran on the identical local production build,
  Preview identity/voice files verified over HTTP. Live-browser UAT on the
  Preview is still owed by the parent.
- **390 px is viewport emulation**, not a real device.
- The page's two concept GIFs load from GitHub raw; in this VM those requests
  fail through the proxy (22 console resource errors across probe contexts,
  all that external host; zero page errors / failed local requests). On a
  normal network they load; the poster covers first paint. Pre-existing,
  noted in the scope audit, not a Phase 7 regression.

## Recommendation

Fix D-1, re-run the timeline/export slice (my probes A22–A25, B5, E2–E4,
H9–H10 cover it), then live-browser UAT on the Preview and the user's phone
test, then merge. Production stays on Phase 6 until then — verified untouched.
