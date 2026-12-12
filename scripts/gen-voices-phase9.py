#!/usr/bin/env python3
"""Generate PIP Phase 9 voice lines with Kokoro-82M (offline, free).

Lines: safety front door (privacy/urgent/faq/identity/after-hours/phone). 13 lines x 3 voices = 39 MP3s, 64 kbps mono, each
verified < 90 KB (the Vercel deploy upload cap), 0.8 s < duration < 12 s,
peak 0.2-0.99.

Usage (model files NOT shipped; download once):
  mkdir -p ~/.cache/kokoro
  # kokoro-v1.0.int8.onnx + voices-v1.0.bin from
  # https://github.com/thewh1teagle/kokoro-onnx/releases (model-files-v1.0)
  python3 -m venv ~/.venvs/kokoro && ~/.venvs/kokoro/bin/pip install kokoro-onnx
  ~/.venvs/kokoro/bin/python scripts/gen-voices-phase9.py
Speak text is identical to the on-screen line in app/safety.tsx.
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
TMP = Path.home() / ".cache" / "kokoro" / "tmp-phase9"

VOICE_PACKS = [
    ("warm-us", "af_heart", "en-us"),
    ("warm-uk", "bf_emma", "en-gb"),
    ("calm", "af_nicole", "en-us"),
]

LINES = {
    "privacy-notice": "Before we start: this simulated call may be recorded for the demo. Please don't share real health information.",
    "urgent-menu": "If this could be an emergency, please hang up and call 911 now. I can't assess symptoms, and this demo cannot call for help.",
    "urgent-911": "Hang up and call 911 now, or ask someone near you to call. This demo cannot call for help.",
    "urgent-988": "Call or text 988 — Suicide Crisis Helpline. If you might act, call 911. This demo cannot call.",
    "urgent-poison": "Call the Ontario Poison Centre: 1-800-268-9017. This demo cannot call.",
    "urgent-811": "For nurse advice in Ontario, call Health811: dial 8-1-1. If it becomes an emergency, call 911.",
    "faq-intro": "I can answer general clinic questions \u2014 no identity check needed. What would you like to know?",
    "identity-ask": "To share appointment details, please state your full name and your case reference. Please don't share a health-card number.",
    "identity-failed": "I couldn't verify those details, so I can't share appointment information. I can share general information, or arrange a callback to the number on file.",
    "identity-ok": "Thank you \u2014 I've verified those two details for this simulated demo. Here is what I can share.",
    "afterhours-preamble": "The clinic is closed in this simulated after-hours demo. If this is an emergency, call 911.",
    "afterhours-queued": "Your request is in the next-business-day morning queue. The team will follow up in the promised window on your ticket.",
    "phone-ask": "You can add a synthetic callback number, like 416-555-0142. It's optional \u2014 please don't enter a real number.",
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
                {"urgent-poison": 1.4, "urgent-988": 1.5, "urgent-811": 1.5, "phone-ask": 1.5}.get(line_id, 1.3)
                if pack == "calm" and (len(text) > 85 or line_id == "urgent-poison")
                else 1.12 if len(text) > 110 else 1.0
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
