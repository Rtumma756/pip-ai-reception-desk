# QA Report — PIP Phase 6 (builder self-check, NOT independent QA)

Date: 2026-12-11 (~2:15 a.m. EST). Builder: Phase 6 builder (this round).
Scope: the file split (`app/demo.tsx` → `app/demo.tsx` + `app/voice.tsx`)
plus the Phase 6 voice-capture & talk-timer feature, per `docs/PHASE6.md`.
Independent QA comes separately afterwards; this report is the builder's
own headless verification before handover, not a certification.

## Result: 62/62 PASS (local `next start`, headless Chrome)

Probe: `/home/hatch/pip-qa-phase6-builder/probe.mjs`, report `report.json`
(local `next start` on port 3100, fresh CDP driver, fresh browser
profile). Recognition probed with a stub (fake SpeechRecognition + fake
getUserMedia) — a stub result is never reported as heard audio.

- `npm run build` exit 0; `npm run lint` exit 0, 0 errors, 6 warnings
  (the same 6 pre-existing warnings as Phase 3/4/5).
- File sizes: `app/demo.tsx` 92,045 → **81,776 bytes** (under the 92,160
  cap with ~10 KB headroom); `app/voice.tsx` new, **23,528 bytes**;
  `app/business.tsx` 20,762 → 22,995 bytes.

## Split (behaviour-neutral) — regression green

Tour auto-open + Skip; matcher rules (beats 0–2, nonsense→null,
"Thursday" alone→null); callback slots; full Maya call by taps +
callback scheduling (Scheduled filter 1); re-file hint visible while
live, gone after next reply; Sam cancel path (Cancelled filter 1, no
scheduler on a cancelled outcome); Decline; voice picker mid-call,
mute/pause toggles; dashboard, search, settings, exports; 390px zero
overflow on load and in a call; honest labelling; zero console errors,
zero page exceptions, zero failed local requests.

## Phase 6 feature — all design points verified with stubbed recognition

1. Capture: matched stub ("Thursday morning works for me", final after
   2.5 s) lands as a caller line `You said: "…" · matched "Thursday
   morning works" · 0:03`; stored turn carries `heard`, `talkSecs: 3`,
   `matched: true`, `matchedLabel`.
2. Live timer: mic hint shows `Listening… 0:01` while waiting
   (`role="timer"`); interim "Heard" updates live.
3. Per-utterance duration: wall-clock from recognition start to final
   (0:03 for a 2.5 s stub).
4. Total talk time: 3 + 3 = 0:06 shown on the live panel, the inbox
   detail row ("Caller talk time"), and the dashboard history row
   ("· Talk 0:06"); detail figure equals the stored sum.
5. 60 s cap: never-ending stub → plain cap message, mic stopped,
   `cap-60s` logged, text still saved with `talkSecs: 60`,
   `matched: false`, "stopped at 60 seconds" shown.
6. Persistence + export: voice turns survive reload; CSV gains
   `Caller said` + `Talk time` columns (matched + unmatched rows);
   JSON gains `callerSaid` + `talkTimeSecs`/`talkTime`; heard words
   are searchable ("dishwasher" finds the ticket).
7. Diagnostics: `result-final` carries the duration; `cap-60s` logged.
8. Honest labelling unchanged. Carried-over fix: dashboard Clear search
   now renders with matches and clears the query (verified).

## Probe bug fixed during the round (probe, not product)

First run was 62/69: six checks failed because the probe picked the
first non-Scheduled Maya ticket instead of the current voice call's
ticket (the product had satisfied all six — e.g. the JSON export
already showed both utterances). Fixed to select by the live-panel
ticket id; re-run 62/62.

## Preview

- Deployment `dpl_22BsvBrqYk43pfiAJcv4Eeadyu8y` —
  https://pip-ai-reception-desk-ixh7ab3s2-rtumma756.vercel.app
- Served page chunk byte-identical to the fresh local build's page
  chunk (64,079 bytes, all 7 Phase 6 markers present); 5 of 7 served
  chunks byte-identical, the other 2 differing only in build-ID bytes.
- A live render check in headless Chrome from this VM was NOT possible
  — Chrome here cannot reach the external internet (the egress proxy
  needs auth Chrome cannot supply; curl reaches the Preview fine). The
  parent's live-browser UAT covers the Preview render instead.

## Not verified here (open conditions)

- **Independent QA** (separate pass) — then the parent's live-browser
  UAT, production merge, and the user's batched phone test.
- **Real speech recognition / real audio** — headless Chrome has no
  microphone or speakers; no audio was heard. The live timer, the 60 s
  cap, and iOS push-to-talk in real Safari are decided only by the
  user's phone test.
- **Production merge** — explicitly not done; Preview only.
