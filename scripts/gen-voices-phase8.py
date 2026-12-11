#!/usr/bin/env python3
"""Generate PIP Phase 8 voice lines with Kokoro-82M (offline, free).

Lines: in-call callback negotiation (neg-*). 4 lines x 3 voices = 12 MP3s, 64 kbps mono, each
verified < 90 KB (the Vercel deploy upload cap), 0.8 s < duration < 12 s,
peak 0.2-0.99.

Usage (model files NOT shipped; download once):
  mkdir -p ~/.cache/kokoro
  # kokoro-v1.0.int8.onnx + voices-v1.0.bin from
  # https://github.com/thewh1teagle/kokoro-onnx/releases (model-files-v1.0)
  python3 -m venv ~/.venvs/kokoro && ~/.venvs/kokoro/bin/pip install kokoro-onnx
  ~/.venvs/kokoro/bin/python scripts/gen-voices-phase8.py
Speak text is identical to the on-screen line in app/demo.tsx.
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
TMP = Path.home() / ".cache" / "kokoro" / "tmp-phase8"

VOICE_PACKS = [
    ("warm-us", "af_heart", "en-us"),
    ("warm-uk", "bf_emma", "en-gb"),
    ("calm", "af_nicole", "en-us"),
]

LINES = {
    "neg-offer-today": "Would a callback today at 3:00 p.m. Toronto time work? I\u2019ll add that to your ticket.",
    "neg-offer-tomorrow": "Would a callback tomorrow at 3:00 p.m. Toronto time work? I\u2019ll add that to your ticket.",
    "neg-agreed": "Perfect \u2014 I\u2019ve added that callback to your ticket. We\u2019ll call you then to confirm everything is set.",
    "neg-declined": "No problem at all \u2014 I won\u2019t add a callback. Your ticket has everything on it.",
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
            # The Calm pack reads slowly; its two longest lines would
            # pass the 90 KB cap at speed 1.0, so they run slightly
            # faster (words unchanged — speak text stays identical).
            speed = 1.12 if pack == "calm" and line_id.startswith("neg-offer") else 1.0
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
