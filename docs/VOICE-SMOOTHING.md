# PIP voice smoothing — what was tried, what won, why

Date: 2026-12-09. Stage: voice-smoothing, Preview only. The user heard the
browser voice on his iPhone in real Safari and it sounded robotic. Goal: make
PIP sound natural, still always free, still Preview only.

## The bar to beat

Browser `speechSynthesis` with the first `en-US` voice — the compact default
(Samantha compact on iOS). Robotic: flat prosody, mechanical pacing.

## Candidates

### (a) Best on-device voice + prosody tuning — KEPT, as the fallback

- What: pick the best `speechSynthesis` voice the browser offers instead of
  the first `en-US` one — prefer names matching premium / enhanced / natural
  / neural (on iOS Safari these are the "(Enhanced)" / "(Premium)" variants),
  in the matching locale (`en-GB` for Warm UK), then any voice in that
  locale, then any English voice. Tune `rate`/`pitch` per voice
  (Warm 0.98 / 1.05, Calm 0.92 / 0.95). Natural pauses via punctuation in
  the spoken text (commas, em-dashes, ellipses) — the only pause mechanism
  `speechSynthesis` honours.
- Cost: free, no download, no keys. Works everywhere `speechSynthesis` does.
- Why not the winner: even the best system voice is still a system voice —
  the quality ceiling is the device's installed voices, and headless/older
  browsers may have only the robotic compact voice. It is the honest
  fallback, not the natural voice.

### (b) Free neural TTS running client-side (Kokoro via ONNX/WASM) — REJECTED

- What: load Kokoro-82M in the browser (ONNX Runtime Web / kokoro-js) and
  synthesise each line on the device.
- Measured cost (Dec 9, 2026): the int8 ONNX model is **92,361,271 bytes
  (~88 MB)** and the voices file is **28,214,398 bytes (~27 MB)** — about
  **115 MB** before any code, downloaded on first use, plus the WASM/ONNX
  runtime. The fp16 model is ~155 MB; fp32 ~310 MB.
- Why rejected: a ~115 MB first-use download makes first load slow and
  risks the same iOS tab kill that ended the NLLB browser path (the phone
  browser could not hold ~895 MB there; 115 MB + WASM runtime is still a
  heavy tab for a demo). It also adds a runtime dependency (model CDN,
  WASM threads) to a page that currently has none. Revisit only if a
  much smaller neural model appears.

### (c) Pre-rendered neural voice audio (Kokoro-82M, generated offline) — WINNER

- What: generate PIP's lines once, offline, with Kokoro-82M
  (Apache-2.0, free, no keys), and ship them as small MP3s under
  `public/voices/<voice>/<line>.mp3`. The demo plays the recording for the
  current beat/slot with a plain `<audio>` element; the browser voice from
  (a) is the fallback when a recording can't play.
- Measured: 10 distinct lines × 3 voices = 30 files, 64 kbps mono MP3,
  **13–68 KB each, 1,122 KB total**. Each line is fetched lazily on demand
  (~30 KB), so first load is unchanged — nothing is downloaded until the
  user answers the call.
- Why it wins: genuinely neural prosody (Kokoro-82M is widely regarded as
  near-commercial quality for English), zero runtime cost, zero keys, works
  in real Safari on iPhone (plain audio playback — the most compatible path
  there is), and the page stays free of model downloads and third-party
  services. The only cost is that PIP can only say its scripted lines —
  which is all this demo ever says.
- Voices (picker, default Warm US):
  - **Warm US** — Kokoro `af_heart`, `en-us`, speed 1.0. Greeting 3.97 s.
  - **Warm UK** — Kokoro `bf_emma`, `en-gb`, speed 1.0. Greeting 3.75 s.
  - **Calm** — Kokoro `af_nicole`, `en-us`, speed 1.0. Soft, unhurried;
    noticeably slower (greeting 5.76 s, longest line 8.36 s) — that is the
    voice's character, not a defect, but the user may find it too slow.
- Generation: `kokoro-onnx` (int8 model) + ffmpeg, in the VM only — the
  model (~115 MB) is NOT shipped. Generator script and line list were in
  `/tmp/gen_all.py` (ephemeral); to regenerate, re-run Kokoro with the
  line/speak texts below and encode 64 kbps mono MP3.
  - Speak text = display text, except two pause-only tweaks (words
    identical): b0 uses an em-dash after "Pip", b1 uses an ellipsis after
    "rebooked". All other lines are spoken exactly as displayed.
  - Verification per file at generation: 0.8 s < duration < 12 s,
    peak 0.2–0.99 (no clipping, no silence), size < 90 KB (the deploy
    upload cap). All 30 files passed.

## Behaviour

- Default voice Warm US. The picker (Warm US / Warm UK / Calm) sits on the
  incoming screen and in the call panel; switching mid-call re-speaks the
  current line in the new voice immediately.
- Playback: one shared `<audio>` element; `onplaying`/`onended` drive the
  waveform and clear the honest voice note, so the waveform now tracks real
  audio instead of a timer. A 3 s play timeout stops and unloads the
  element before falling back, so a late start can never double up with
  the fallback voice. **Use `onplaying`, never `onplay`, as the "it is
  really speaking" signal**: the `play` event fires the moment `play()`
  un-pauses the element, even when the file then fails to load and nothing
  is ever heard — the fallback probe caught this (blocked MP3 reported
  "playing", the honest note never appeared). `playing` fires only once
  audio is actually rendering.
- Fallback chain per line: recorded MP3 → browser TTS (best voice + prosody
  from (a)) → timed waveform + the honest "Voice unavailable in this
  browser — showing text + waveform." note. The note appears only when
  neither voice actually produced sound.
- Mute / pause / replay / Decline / ticket PIP-1001 / all three slot paths
  are unchanged in behaviour; pause resumes by re-speaking the current
  line (same as before).

## What was NOT heard

No audio was heard anywhere in this round: the cloud/headless browser has
no voices and no speakers, and the MP3s were verified by measurement only
(duration, peak/RMS energy per 0.5 s window, decode check). Kokoro's
naturalness is the model's published reputation plus the measured prosody
(varied energy, sensible durations, times pronounced — e.g. the
"10:30 a.m." line runs 4.07 s, not swallowed). **Whether PIP actually
sounds natural is decided only by the user's phone test in real Safari.**
If Warm US still sounds off to him, Warm UK and Calm are one tap away, and
the fallback voice pick can be re-tuned from his verdict.
