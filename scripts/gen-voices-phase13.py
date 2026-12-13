#!/usr/bin/env python3
"""Generate PIP Phase 13 voice lines with Kokoro-82M (offline, free).

Lines: call-center operations (hold/voicemail/complaints/non-patient/proxy/language/accessibility). 9 lines x 3 voices = 27 MP3s, 64 kbps mono, each
verified < 90 KB (the Vercel deploy upload cap), 0.8 s < duration < 12 s,
peak 0.2-0.99.

Usage (model files NOT shipped; download once):
  mkdir -p ~/.cache/kokoro
  # kokoro-v1.0.int8.onnx + voices-v1.0.bin from
  # https://github.com/thewh1teagle/kokoro-onnx/releases (model-files-v1.0)
  python3 -m venv ~/.venvs/kokoro && ~/.venvs/kokoro/bin/pip install kokoro-onnx
  ~/.venvs/kokoro/bin/python scripts/gen-voices-phase9.py
Speak text is identical to the on-screen line in app/operations.tsx.
"""
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np

MODEL = Path.home() / ".cache" / "kokoro" / "kokoro-v1.0.int8.onnx"
VOICES_BIN = Path.home() / ".cache" / "kokoro" / "voices-v1.0.bin"
OUT = Path(__file__).resolve().parent.parent / "public" / "voices"
# Scratch WAVs under ~/.cache, not /tmp (tmpfs here is small and
# filled by other work — Dec 11 run died with ENOSPC in /tmp).
TMP = Path.home() / ".cache" / "kokoro" / "tmp-phase13"

VOICE_PACKS = [
    ("warm-us", "af_heart", "en-us"),
    ("warm-uk", "bf_emma", "en-gb"),
    ("calm", "af_nicole", "en-us"),
]

LINES = {
    "ops-menu": "I can help with the hold queue, voicemail, schedule changes, complaints, calling for someone else, language or accessibility preferences. This is simulated.",
    "hold-done": "You're in the simulated virtual hold queue. You can leave any time \u2014 ask for a callback instead and staff will keep that promise.",
    "voicemail-greeting": "You've reached the clinic's simulated voicemail. Please don't share real health information. If this is urgent, hang up and call 911.",
    "voicemail-done": "Your simulated voicemail is in the inbox with a callback promise. Staff call back \u2014 nothing was recorded on a real voicemail system.",
    "complaint-done": "Thank you for telling us. I've ticketed this for the manager queue with a callback promise. PIP doesn't judge complaints. This is simulated.",
    "nonpatient-done": "Thanks for calling. I can't share patient information, but I've passed your message to the office. This is simulated.",
    "proxy-no-consent": "I can't share or change anything for that person without recorded consent on file. I can take a message for staff review instead. This is simulated.",
    "language-done": "Your language preference is recorded and staff will book a human interpreter if you asked for one. PIP does not interpret. This is simulated.",
    "accessibility-done": "Your accessibility preference is recorded for staff to arrange. PIP can't connect TTY or relay, or provide ASL, in this demo. This is simulated.",
}


def write_wav(path: Path, samples: np.ndarray, sr: int) -> None:
    pcm = np.clip(samples, -1.0, 1.0)
    pcm16 = (pcm * 32767).astype(np.int16)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes(pcm16.tobytes())


def main() -> int:
    from kokoro_onnx import Kokoro

    kokoro = Kokoro(str(MODEL), str(VOICES_BIN))
    TMP.mkdir(parents=True, exist_ok=True)
    failures = []
    only = set(sys.argv[1:])
    for pack, voice, lang in VOICE_PACKS:
        outdir = OUT / pack
        outdir.mkdir(parents=True, exist_ok=True)
        for line_id, text in LINES.items():
            if only and line_id not in only:
                continue
            # The Calm pack reads slowly; its longest lines would
            # pass the 90 KB cap at speed 1.0, so they run slightly
            # faster (words unchanged — speak text stays identical).
            # Fix round D2/D3: urgent-poison is short but number-heavy,
            # so its Calm speed applies regardless of text length.
            speed = (
                {"ops-menu": 1.9, "hold-done": 1.6, "voicemail-greeting": 1.6, "voicemail-done": 1.6, "complaint-done": 1.6, "proxy-no-consent": 1.6, "language-done": 1.6, "accessibility-done": 1.6}.get(line_id, 1.3)
                if pack == "calm" and len(text) > 85
                else 1.28 if len(text) > 160 else 1.12 if len(text) > 110 else 1.0
            )
            samples, sr = kokoro.create(text, voice=voice, speed=speed, lang=lang)
            samples = np.asarray(samples, dtype=np.float32)
            dur = len(samples) / sr
            peak = float(np.max(np.abs(samples))) if len(samples) else 0.0
            wav = TMP / f"{pack}-{line_id}.wav"
            mp3 = outdir / f"{line_id}.mp3"
            write_wav(wav, samples, sr)
            subprocess.run(
                ["ffmpeg", "-y", "-v", "error", "-i", str(wav),
                 "-codec:a", "libmp3lame", "-b:a", "64k", "-ac", "1", str(mp3)],
                check=True,
            )
            size = mp3.stat().st_size
            ok = 0.8 < dur < 12 and 0.2 <= peak <= 0.99 and size < 90 * 1024
            print(f"{pack}/{line_id}.mp3  dur={dur:.2f}s peak={peak:.2f} size={size} {'OK' if ok else 'FAIL'}")
            if not ok:
                failures.append(f"{pack}/{line_id}")
    if failures:
        print("FAILURES:", failures)
        return 1
    print("All generated files passed.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
