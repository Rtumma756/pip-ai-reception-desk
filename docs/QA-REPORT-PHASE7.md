# PIP Phase 7 — builder QA report

Date: 2026-12-11. Builder self-check only — **not** the independent QA
pass, not live-browser UAT, not the user's phone test. Preview only;
production untouched (verified below). Spec: `docs/PHASE7.md`, from
`docs/SCOPE-AUDIT.md`'s Phase 7 decision list. The audit's Options
(domain re-skin, staff review queue, in-call negotiation, routing
rules, carried nits) were **not** built.

- **Commit:** `02f5358` on `main`, pushed to `origin/main`
  (Rtumma756/pip-ai-reception-desk; the push also carried the two
  prior local Phase 6 commits).
- **Preview:** https://pip-ai-reception-desk-n1rhhxnpd-rtumma756.vercel.app
  — deployment `dpl_oyKBeT7raJNHrgfyGHnrfDeEJH8B`, created by
  `node scripts/deploy-vercel.mjs` (181 files staged; only the two
  concept GIFs + `package-lock.json` skipped over the upload cap, as
  before). Production alias not touched, not re-pinned.
- **Production check:** https://pip-ai-reception-desk-rtumma756.vercel.app
  still serves the Phase 6 build — its chunks contain zero
  "Simulate callback call" markers; the Preview chunks contain all
  Phase 7 markers (Simulate callback call, simulated-callback label,
  1042/1043, Speak to a person, Needs human, Toronto time, Callback
  purpose, Ticket timeline, Case reference). 15 of the 27 new voice
  MP3s spot-fetched from the Preview: HTTP 200, byte sizes matching
  the generated files.

## Build / lint / sizes

- `npm run build` exit 0. `npm run lint` exit 0, 0 errors, the same 6
  pre-existing warnings as Phase 6 (4× `no-img-element` page.tsx,
  1× exhaustive-deps demo.tsx, 1× unused var deploy script).
- File sizes vs the 92,160-byte upload cap: `app/demo.tsx` 89,379
  (was 83,240 — split first: `app/callback.tsx` 22,799 and
  `app/panels.tsx` 7,121 are new), `app/business.tsx` 31,712,
  `app/voice.tsx` 26,711, `app/page.tsx` 14,787, `app/globals.css`
  40,409. Nothing over cap except the known skipped GIFs/lockfile.
- Voice: 27 new MP3s (9 lines × warm-us/warm-uk/calm), offline Kokoro
  (`scripts/gen-voices-phase7.py`), 64 kbps mono, largest 85,293 bytes
  (calm/b-ref). Two calm lines initially failed the cap (calm/b-ref
  112,941, calm/cb-message 92,781); both lines were shortened (speak
  text = on-screen text, verified programmatically for all 9) and the
  calm pack runs those two lines slightly faster (1.25×/1.12×, words
  unchanged). Note: `/tmp` on this VM was full (another project's
  503 MB test dir, left alone) — the generator's scratch + `TMPDIR`
  now point at `~/.cache/kokoro`.

## Headless probes (local `next start`, fresh profiles, stubbed recognition)

Probes: `~/pip-qa-phase7-builder/probe.mjs` (**99/99 PASS**) +
`probe2.mjs` (**14/14 PASS**), reports `report.json` / `report2.json`
beside them. Stubbed `SpeechRecognition` + fake `getUserMedia`
injected before load — a stub result is never reported as heard audio.
Covered:

- **Maya reference beat:** line + Curious mood; matcher accepts "two",
  "3", "1042", "one zero four two", "it ends in three"; "1042 or
  1043" and nonsense → null (never guesses); tap and voice paths;
  ambiguous voice utterance saved as not-matched, beat held, then
  matched on retry; reference stored (1042 tap run, 1043 voice run),
  shown in panel/detail, searchable, exported.
- **Callback scene:** from ended-call screen, declined view, inbox
  detail, and dashboard row; honest "Simulated callback — no real
  call is placed"; card references ticket/purpose/slot/Toronto
  time/case reference; booked confirm → same ticket Resolved,
  `callbackCompletedAt`, outcome + timeline logged, turns appended to
  transcript; different-time → stays Scheduled, outcome logged;
  message scene book Thursday 10:30 → slot booked + Resolved; message
  help → Needs human; voice confirm with "You said:" capture; abandon
  before confirming writes nothing (no speech) and stays Scheduled.
- **Purpose + Toronto time:** per-scenario defaults (booked + message
  variants), editable, stored, shown in scheduler confirmation, inbox
  row, dashboard row, detail, scene, timeline, CSV/JSON; every
  callback time Toronto-labelled, including a seeded pre-Phase-7
  ticket's.
- **Timeline:** inbound/created/case-reference/slot-booked/
  callback-scheduled (purpose + Toronto)/callback-completed/outcome
  with timestamps on new tickets; pre-Phase-7 ticket derives
  inbound/created/slot/callback/outcome from existing fields with no
  invented purpose or timestamps; old ticket then completes a
  callback and gains the stored events.
- **Handoff:** Speak to a person at beat 0 and mid-intake; Calm line +
  mood; matcher yes/no; decline resumes intake at the same beat;
  accept flags Needs human (row/detail/search/export), outcome +
  timeline recorded, exactly one ticket even from beat 0; assign +
  note work on the flagged ticket.
- **Regression:** all 3 scenarios end to end (Maya Thu + Wed slots,
  Jordan booking, Sam reschedule + cancel); Decline + new Try another
  scenario; cancelled = no scheduler/simulate/actions anywhere;
  multi-call sequence in one profile with earlier tickets
  byte-identical afterwards (exactly one ticket per call); re-file
  hint visible while live, gone after next reply; filters + detail
  closes when filter excludes its ticket; assign/note/resolve;
  dashboard counts agree; search incl. transcript words, purpose,
  reference, needs-human; CSV/JSON via hooks **and real downloads**
  (CDP download dir, files read back: new columns/fields, blank/null
  conventions for absent values); settings save; tour dismiss; share
  `?fresh=1` clears; voice picker mid-call switch; mute/pause;
  390px zero overflow on load and in-call; zero console
  errors/exceptions; zero failed local requests.
- Probe bugs found and fixed during the round (probe, not product):
  the speak helper toggled the still-listening mic off after a
  no-match; an old-ticket check matched the scheduler's purpose label
  instead of the panel row; a handoff check expected the wrong
  scenario's caller. First full run was 93/99 + 13/14 with those
  three probe bugs; re-runs 99/99 + 14/14.

## Not verified here (open conditions)

- **Real audio / real recognition / iOS push-to-talk** — headless has
  no mic or speakers. The new Kokoro lines are verified as files
  (duration/peak/size, served 200 from the Preview), never heard.
  Recognition is stub-proven only. The user's phone test in real
  Safari is the final proof, as every phase.
- **60 s cap** — not re-probed this round; the cap code in
  `app/voice.tsx` is untouched by Phase 7 (matcher-only changes) and
  was proven in Phase 6. The callback scene and handoff reuse the
  same `useVoiceCapture` hook, so capture/timer/cap behaviour is the
  Phase 6 behaviour by construction; the listening timer and
  "You said:" capture were re-proven in the callback scene.
- **Live-browser UAT on the Preview** — headless Chrome on this VM
  cannot reach the external internet (egress proxy auth), so the
  Preview was verified by HTTP fetch + chunk-marker + voice-file
  checks, and the full probe suite ran against the identical local
  production build. Parent live-browser UAT + independent QA + merge
  still owed; production stays on Phase 6 until then.
