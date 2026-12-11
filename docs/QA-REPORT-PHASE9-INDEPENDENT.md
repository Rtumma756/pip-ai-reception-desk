# PIP Phase 9 — Independent QA report (Safety & trust front door)

Date: 2026-12-11. QA agent independent of the builder; no code fixed.
Branch `pip-rebrand-wholesome`, HEAD `d3256e1` (build `5d1923e`).
Spec `docs/PHASE9.md`; builder claims `docs/QA-REPORT-PHASE9.md`
treated as unverified and re-probed fresh with an independent
Playwright probe (own script, not the builder's `verify-phase9.mjs`)
against a local production build of HEAD (`next build` + `next
start`), plus a Preview marker fetch of
https://pip-ai-reception-desk-mrz4z8cw1-rtumma756.vercel.app
(`dpl_FXtPvb2acgNm1ULVjGUX6dEqMq1L`). Production untouched: no
deploys, no alias moves, `dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN` not
re-pinned.

## Verdict: CONDITIONAL SHIP

Independent probe **58/59 PASS, 1 FAIL, 0 BLOCKED**, plus static
checks (tsc clean, lint 0 errors / 7 pre-existing warnings, build
clean, voice assets, file caps, copy greps). The one failure and two
wording deviations are LOW severity and none blocks the safety
behaviour itself, but the urgent-branch spoken wording deviates from
spec §1 in a safety surface, so a small fix round is recommended
before merge/UAT sign-off. No CRITICAL/HIGH/MEDIUM defects found.

Headless limits, plainly: no mic/speakers — voice judged via stubbed
recognition, transcript and talk-time state only; recorded audio was
never heard. 390px is emulation. Real audio/recognition/iOS
push-to-talk remain for the user's phone test in real Safari.

## Evidence by area

1. **Urgent escalation — PASS (wording notes D2/D3).** All 8 red
   flags verbatim; menu states 911 + "this demo cannot call for
   help" + "PIP can't assess symptoms and never triages". Each
   branch probed: 988 ("Call or text 988 — Suicide Crisis Helpline.
   If you might act, call 911."), Poison Centre 1-800-268-9017,
   Health811 dial 8-1-1, 911 hang-up wording. Every branch: URGENT
   priority, status "Open — URGENT, needs human", routed Nurse Alex
   ("Urgent escalation — human follow-up (simulated)"), timeline
   event, "demo cannot call" stated on screen. Reachable at call
   start (pre-intake ticket filed, single ticket) and mid-call;
   "Not an emergency — back" files nothing and returns to the exact
   beat; normal Maya arc completes afterwards with urgency
   preserved. Stubbed voice "someone swallowed poison" mid-call →
   poison branch, heard turn saved. Copy grep: no triage/diagnosis/
   assessment language anywhere except explicit negations.
2. **Privacy notice — PASS.** Fineprint on incoming screen before
   answering; expanded banner first call with "don't share real
   health information" + Hear notice + Got it; one-line form on
   later calls; non-blocking (safety chips and greeting usable
   immediately); greeting beat byte-identical ("Hi, this is Pip,
   your AI receptionist. How can I help today?").
3. **Identity gate — PASS.** No disclosure before two identifiers;
   wrong name after Maya's confirmed-reference beat → failed line,
   record summary absent, no which-identifier-was-wrong statement;
   Maya beat counts as one (name-only form, says why); don't-know
   chip and Jordan (no record) fail correctly; failure files
   callback-to-number-on-file ticket, `identityState: "failed"`,
   needsHuman, routed Priya — Reception, number never read out;
   FAQ answered with no gate before and after a failure; health-card
   number never asked (ask line says don't share one). Observation,
   spec-sanctioned: synthetic records are listed in-scene so the
   demo is playable — labelled simulated, not identity proofing.
   Builder deviation confirmed in code: Maya accepts 1042 and 1043.
4. **After-hours — PASS.** Toggle judged against settings
   (09:00–17:00 → 8:40 p.m. outside; edit close to 21:00 → "within
   settings hours", no preamble; restored 17:00). Preamble is
   emergency-first (911), shows hours + promise "Next business day
   by 10:00 a.m. Toronto time". Routine request → morning queue,
   ticket `afterHours` + promised window + timeline event; urgent
   after hours → URGENT tier + afterHours, outranks queue; morning
   queue view lists urgent before normal with promised window;
   inbox label "After hours · morning queue"; declining an
   after-hours call files into the queue; search/export/detail
   carry the fields.
5. **FAQ — PASS.** Hours/directions-parking/services/what-to-bring
   answered from settings only (services answer lists the settings
   services verbatim); clearing address+parking+what-to-bring →
   honest "hasn't listed … I won't guess" answers, no invented
   facts, old address absent; settings edit path re-verified via
   close-time flip and field clears; no ticket filed for FAQ;
   after-hours hours answer carries the after-hours note.
6. **Phone capture — PASS except D1.** Optional (Jordan books
   without it), format-tolerant (`+1 (416) 555-0199` and
   `416.555.0142` both stored as `416-555-0142` style), invalid
   911-prefix input → plain inline error, stored value unchanged,
   call unaffected; stored on ticket, shown in detail, searchable
   by literal number, exported literally in CSV+JSON.
7. **Voice assets — PASS.** 13 lines × 3 voices (calm, warm-uk,
   warm-us) = 39 MP3s present, all served 200 from the local
   production build, every file < 92,160 bytes (max 89,517).
   Speak text = on-screen text spot-checked: generation script
   strings match `app/safety.tsx` constants verbatim (12/13 exact
   string match by script; urgent-988 differs only by em-dash
   encoding in the comparison, visually identical). Dynamic
   FAQ/disclosure lines use `tts:` ids (code-inspected in
   `safety.tsx`/`speech.tsx`, no recording lookup, no 404 path).
8. **Regression — PASS.** 3 scenarios (Maya rebook + callback
   negotiation accept, Jordan new-patient + decline negotiation,
   Sam cancel), handoff, review queue present, routing labels,
   activity urgent card ("urgent, needs human") in sync, Command
   Center urgent count matches store (2 urgent = store count),
   multi-call unique ids (5 tickets), CSV/JSON Phase 9 columns and
   values read literally, search (phone/priority/morning queue),
   `?fresh=1` empty store + tour skip, settings save, 390px zero
   overflow in the urgent scene (overflow=0), reduced-motion
   emulation active, contrast spot-check safety panel 8.62:1
   (≥4.5), zero app console errors (2 external concept-GIF tunnel
   failures, poster-covered, environmental — noted separately),
   all `app/` files < 92,160 bytes (largest demo.tsx 87,842),
   "Simulated" labelling on every new surface probed, no
   Voxa/ReceptionAI/pricing/trial/login/fake-stats copy.
   Preview fetch: hero "Callback phone captured (simulated)",
   simulated-time toggle, privacy fineprint, morning-queue section
   and new settings fields all present in served HTML.

## Defects

- **D1 — LOW — Phone re-save duplicates the timeline event.**
  Spec §6: "Re-saving replaces it (event detail updates, no
  duplicates)." Repro: save 416-555-0199, then save 416-555-0142 on
  the same call. Evidence: ticket timeline holds two
  `phone-captured` events (details 416-555-0199 and 416-555-0142);
  stored number correctly replaced. Fix: update the existing event
  detail instead of appending.
- **D2 — LOW — Urgent-menu spoken line shortened vs spec §1.**
  Spec: "If this could be an emergency, please hang up and call 911
  now. I can't assess symptoms, and this demo cannot call for
  help." Built/recording: "If this could be an emergency, hang up
  and call 911 now. This demo cannot call for help." The
  can't-assess/never-triage wording is on the panel, not in the
  spoken line. On-screen text matches the recording (no mismatch),
  but the spec's spoken safety sentence is not what is said.
- **D3 — LOW — 988 and poison spoken lines omit "demo cannot
  call".** Spec §1 table includes it in each branch's guidance. The
  on-screen urgent panel states it ("demo cannot call" in the
  guidance line), but the Kokoro lines for `urgent-988` and
  `urgent-poison` do not say it. A caller listening rather than
  reading does not hear the limitation on those two branches.

## Release recommendation

CONDITIONAL SHIP to Preview/UAT. Recommended fix round before
merge: D1 (timeline de-dupe) and D2/D3 (restore spec wording in the
three spoken lines + regenerate those Kokoro MP3s in all 3 voices,
keeping each < 92,160 bytes and speak text = on-screen text), then
a focused re-QA of the urgent branches and phone re-save. Nothing
found blocks the user's phone test on the current Preview; real
audio/recognition/iOS behaviour can only be decided there.
Production remains untouched by this QA round.
