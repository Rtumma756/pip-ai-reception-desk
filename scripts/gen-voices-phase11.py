#!/usr/bin/env python3
"""Generate PIP Phase 11 voice lines with Kokoro-82M (offline, free).

Lines: clinical-adjacent routing (refill/results/referral/message/pharmacy). 10 lines x 3 voices = 30 MP3s, 64 kbps mono, each
verified < 90 KB (the Vercel deploy upload cap), 0.8 s < duration < 12 s,
peak 0.2-0.99.

Usage (model files NOT shipped; download once):
  mkdir -p ~/.cache/kokoro
  # kokoro-v1.0.int8.onnx + voices-v1.0.bin from
  # https://github.com/thewh1teagle/kokoro-onnx/releases (model-files-v1.0)
  python3 -m venv ~/.venvs/kokoro && ~/.venvs/kokoro/bin/pip install kokoro-onnx
  ~/.venvs/kokoro/bin/python scripts/gen-voices-phase9.py
Speak text is identical to the on-screen line in app/clinical.tsx.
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
TMP = Path.home() / ".cache" / "kokoro" / "tmp-phase11"

VOICE_PACKS = [
    ("warm-us", "af_heart", "en-us"),
    ("warm-uk", "bf_emma", "en-gb"),
    ("calm", "af_nicole", "en-us"),
]

LINES = {
    "clinical-menu": "I can take a refill, results enquiry, referral question, clinician message, or pharmacy clarification, and route it to the team. I can't approve medication, share results, or give advice.",
    "clinical-identity-ask": "For that, please state your full name and your case reference. Please don't share a health-card number.",
    "clinical-identity-failed": "I couldn't verify those details, so I can't share any status or results information. I've ticketed a callback to the number on file instead.",
    "refill-ask": "Let's take the details exactly as they are on the bottle. Which medication is it?",
    "refill-done": "Sent for clinician review. A clinician reviews every refill \u2014 PIP can't approve medication, so approval is never promised. Simulated.",
    "refill-incomplete": "No problem \u2014 I've ticketed it as incomplete, and staff will call to confirm the bottle details. PIP won't guess a medication. This is simulated.",
    "results-done": "I've ticketed a nurse callback. I can't share or interpret results \u2014 the nurse will go through them with you. This is simulated.",
    "results-no-requisition": "I've ticketed that for the front desk to re-issue the requisition. No result is being shared or implied. This is simulated.",
    "message-done": "Your message is queued for the team. PIP can't give clinical advice \u2014 a clinician or nurse replies. This is simulated.",
    "pharmacy-done": "Ticketed for the prescriber. The front desk never authorizes medication \u2014 the prescriber or nurse answers the pharmacy. This is simulated.",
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
                {"clinical-menu": 1.8, "refill-done": 1.6, "refill-incomplete": 1.5}.get(line_id, 1.3)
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
