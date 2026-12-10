# PIP — AI Reception Desk, Phase 5 (final)

Last phase. Preview first; production merge only after independent QA
passes and the pre-handover gate items that apply are green (hosted-DB
gate N/A — static demo, no hosted DB).

## What this phase adds

1. **First-visit onboarding tour** (`app/tour.tsx`, rendered from
   `app/page.tsx`). Three steps, standing 3-step UI pattern (P1 in
   `~/workspace/design-templates/TEMPLATES.md`): one step at a time,
   each with its own background tint + inline-SVG visual, one-line
   value statement, progress dots, primary button names the next step
   ("Next" / "Try the demo"), Skip link visible on every screen.
   Steps: 1. Answer a call — pick a scenario, then answer. 2. PIP
   files a ticket — every reply becomes a ticket. 3. Find it in the
   inbox — tickets, callbacks and outcomes in one place. Opens once,
   on first visit only: any close (Skip, Done, ×, Escape, click
   outside) writes `pip-tour-seen-v1` and repeat visits never see it.
   "Take the tour" in the hero re-opens it on demand. Dialog
   semantics (`role="dialog"`, `aria-modal`, labelled heading), focus
   moves into the card on open and returns on close, Escape closes, Tab
   cycles inside the dialog. 390px-safe (card is
   `min(420px, viewport − 32px)`).
2. **Shareable demo link** (`app/share.tsx`, in the demo bar). "Share
   this demo" copies
   `{origin}{pathname}?fresh=1#demo` — a clean URL that opens the demo
   fresh: `?fresh=1` means "start at the incoming-call picker" (the
   demo strips the param on load so the address bar stays clean) and
   `#demo` lands on the demo. Call state is in-memory only, so a fresh
   load always lands on the picker; tickets are per-browser
   localStorage, so a shared link never carries the sharer's tickets.
   Copy uses the Clipboard API with a textarea fallback; success shows
   "Link copied — it opens the demo fresh." and a denied copy says so
   plainly instead of pretending it worked.
3. **Accessibility pass.**
   - Keyboard: every control is a native button / input / select /
     details-summary in DOM order — reachable and operable by Tab,
     Enter, Space, Escape (tour). No div-buttons, no tabindex hacks.
   - Visible focus: global `:focus-visible` teal outline on every
     control (inputs restated after their `outline: none` focus rules
     so keyboard focus still shows).
   - Screen reader: dialog labelling on the tour, `aria-label` on the
     close (×) and share controls, `aria-current="step"` on the tour
     dots, `role="status"` on copy feedback and on the re-file hint;
     all existing `aria-pressed` / `aria-live` / `role="log"` labelling
     unchanged.
   - Reduced motion: the existing `prefers-reduced-motion` block
     already hid both concept GIFs (posters show instead), stopped the
     waveform bars, the live-dot pulse and the incoming-avatar ring,
     and collapsed all animation/transition durations to 0.01 ms; the
     tour's step-change animation is covered by that same global rule
     and its visuals carry no animation of their own.
4. **Re-file hint (carried from Phase 4 QA, O-1).** A ticket marked
   Resolved from the inbox while its call is still live can have its
   status overwritten by the next beat's re-file. The re-file rule is
   UNCHANGED — only the behaviour is now visible: while the call is
   live and the filed status differs from the beat-derived status, the
   live ticket panel shows "Changed from the inbox — while this call
   is still live, the next reply re-files the ticket with the call's
   status." After the call ends nothing re-files, so the hint never
   shows then; after the next reply the overwrite has happened and the
   hint is gone.
5. **Clear search on clear (carried from Phase 4 UAT).** "Clear saved
   tickets" now also clears the inbox search box and the dashboard
   history search box (via a `searchResetKey` counter passed to the
   Dashboard), so a stale query never filters an empty list.
6. **Everything stays in-browser** (localStorage), simulated, free,
   honest "Simulated — no real calls, synthetic data only" labelling
   throughout — including the tour fine print.

## File-size note

`app/demo.tsx` is now **91,818 / 92,160 bytes** — 342 bytes under the
single-file upload cap in `scripts/deploy-vercel.mjs`. Any future
change that grows it needs another split like Phase 4's `business.tsx`
split (the tour and the share button already live in their own files
for exactly this reason).

## Local verification (this round, headless Chrome, `next start`)

- `npm run build` exit 0; `npm run lint` exit 0, 0 errors, 6 warnings
  (the same 6 pre-existing warnings as Phase 3/4 — four
  `no-img-element` on `app/page.tsx`, one `exhaustive-deps` in
  `app/demo.tsx`, one unused var in `scripts/deploy-vercel.mjs`).
  Two `react-hooks/set-state-in-effect` errors and one
  `react-hooks/immutability` error found during the round (the tour
  step reset, the dashboard search reset, the tour `close` used before
  declaration) and fixed with the same deferred-microtask pattern
  Phase 4 uses.
- Builder probe (45 checks, `/home/hatch/pip-qa-phase5-builder/probe.mjs`,
  fresh CDP driver, report `probe.json`, local `next start` on port
  3100): tour auto-opens first visit → 3 steps → Done → seen flag set
  → absent on reload → "Take the tour" re-opens at step 1 → Escape
  closes; share copies the `?fresh=1#demo` URL (real clipboard
  read-back) → shared link strips `?fresh=1` and lands on the picker;
  Maya call → inbox Mark resolved while live → hint visible → next
  reply re-files beat status, hint gone; inbox + dashboard search
  "maya" → Clear saved tickets empties both boxes, stats 0, picker
  returns; Tab moves through controls with a 2px teal outline;
  reduced motion hides both GIFs and stops the waveform; 390px no
  overflow on load, in the tour, and in a call; Decline files an Open
  ticket; export hooks return header + row; zero console errors, zero
  page exceptions, zero failed local requests.
- Two probe artefacts found and fixed during the round (my probe, not
  the product): `el.click()` is not a user gesture, so clipboard
  writes fail in headless — the share test now uses real CDP mouse
  events; `scrollIntoView` under `scroll-behavior: smooth` hadn't
  finished when the click coordinates were read, so the click missed
  — the probe now scrolls with `behavior: 'instant'` and re-reads the
  rect before dispatching.

## Not verified here (open conditions)

- **Live-browser UAT** on the Preview (tap-through, not headless)
  plus the **user's phone test** in real Safari — the standing final
  proof for every phase, batched at the end of all phases. Real voice
  input, iOS push-to-talk, mic behaviour, and 390px in real Safari are
  decided only there.
- **Real audible voice / real speech recognition** — headless Chrome
  has no speakers and no real microphone; no audio was heard anywhere
  in this round. Playback is proven only via `play()`/`ended` events
  in the prior rounds.
