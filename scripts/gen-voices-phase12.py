#!/usr/bin/env python3
"""Generate PIP Phase 12 voice lines with Kokoro-82M (offline, free).

Lines: admin, coverage & money (intake/billing/waiver/records/contact). 7 lines x 3 voices = 30 MP3s, 64 kbps mono, each
verified < 90 KB (the Vercel deploy upload cap), 0.8 s < duration < 12 s,
peak 0.2-0.99.

Usage (model files NOT shipped; download once):
  mkdir -p ~/.cache/kokoro
  # kokoro-v1.0.int8.onnx + voices-v1.0.bin from
  # https://github.com/thewh1teagle/kokoro-onnx/releases (model-files-v1.0)
  python3 -m venv ~/.venvs/kokoro && ~/.venvs/kokoro/bin/pip install kokoro-onnx
  ~/.venvs/kokoro/bin/python scripts/gen-voices-phase9.py
Speak text is identical to the on-screen line in app/admin.tsx.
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
TMP = Path.home() / ".cache" / "kokoro" / "tmp-phase12"

VOICE_PACKS = [
    ("warm-us", "af_heart", "en-us"),
    ("warm-uk", "bf_emma", "en-gb"),
    ("calm", "af_nicole", "en-us"),
]

LINES = {
    "admin-menu": "I can help with intake, coverage or billing, a missed-appointment fee, records, or contact details. I can't verify coverage, waive fees, release records, or take payment.",
    "admin-identity-failed": "I couldn't verify those details, so I can't share or change any account, records or contact information. I've ticketed a callback to the number on file instead.",
    "intake-done": "Your intake checklist is filed for the front desk, with the forms list to complete before your first visit. Staff check it and call if anything is missing. This is simulated.",
    "billing-done": "I've ticketed that for staff review. PIP can't verify coverage or OHIP eligibility \u2014 staff check your coverage and confirm any amount. This is simulated.",
    "waiver-done": "Your waiver review request is ticketed. A person decides \u2014 PIP never waives or charges a fee, and no outcome is promised. This is simulated.",
    "records-done": "Your records request is ticketed for staff. PIP never releases records \u2014 staff need your signed consent and an ID check first. This is simulated.",
    "contact-done": "Your contact update is ticketed for staff to apply, and the old value stays on the ticket. This is simulated.",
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
                {"admin-menu": 1.9, "admin-identity-failed": 1.6, "intake-done": 1.6, "billing-done": 1.6, "waiver-done": 1.6, "records-done": 1.6}.get(line_id, 1.3)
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
