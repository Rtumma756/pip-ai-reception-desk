#!/usr/bin/env python3
"""Generate PIP Phase 2 voice lines with Kokoro-82M (offline, free).

Lines: Scenario A (new-patient, a1-a5) + Scenario B (reschedule/cancel,
r1-r5). Beat 0 reuses the Phase 1 greeting b0 in every scenario, so it is
not regenerated here. 21 lines x 3 voices = 63 MP3s, 64 kbps mono, each
verified < 90 KB (the Vercel deploy upload cap), 0.8 s < duration < 12 s,
peak 0.2-0.99.

Usage (model files NOT shipped; download once):
  mkdir -p ~/.cache/kokoro
  # kokoro-v1.0.int8.onnx + voices-v1.0.bin from
  # https://github.com/thewh1teagle/kokoro-onnx/releases (model-files-v1.0)
  python3 -m venv ~/.venvs/kokoro && ~/.venvs/kokoro/bin/pip install kokoro-onnx
  ~/.venvs/kokoro/bin/python scripts/gen-voices-phase2.py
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
TMP = Path("/tmp/pip-voices-phase2")

VOICE_PACKS = [
    ("warm-us", "af_heart", "en-us"),
    ("warm-uk", "bf_emma", "en-gb"),
    ("calm", "af_nicole", "en-us"),
]

LINES = {
    "a1": "Welcome \u2014 I\u2019d love to help you book your first visit. Could I take your name, please?",
    "a2": "Thanks, Jordan. What brings you in \u2014 and is there a time that works best this week?",
    "a3-thu-am": "Let me confirm that for you \u2014 Thursday at 10:30 a.m. \u2014 for your first visit. Does that work?",
    "a3-thu-pm": "Let me confirm that for you \u2014 Thursday at 2:00 p.m. \u2014 for your first visit. Does that work?",
    "a3-wed-am": "Let me confirm that for you \u2014 Wednesday at 9:15 a.m. \u2014 for your first visit. Does that work?",
    "a4-thu": "You\u2019re all set. I\u2019ll send a confirmation and a reminder the day before your Thursday visit.",
    "a4-wed": "You\u2019re all set. I\u2019ll send a confirmation and a reminder the day before your Wednesday visit.",
    "a5-thu": "Wonderful \u2014 welcome aboard, and see you Thursday!",
    "a5-wed": "Wonderful \u2014 welcome aboard, and see you Wednesday!",
    "r1": "Of course \u2014 I\u2019m sorry for the trouble. Could I take your name so I can find your appointment?",
    "r2": "Thanks, Sam. I found your appointment \u2014 Friday at 11:00 a.m. Would you like to move it, or cancel it?",
    "r3-thu-am": "Let me confirm that for you \u2014 Thursday at 10:30 a.m. \u2014 does that work?",
    "r3-thu-pm": "Let me confirm that for you \u2014 Thursday at 2:00 p.m. \u2014 does that work?",
    "r3-wed-am": "Let me confirm that for you \u2014 Wednesday at 9:15 a.m. \u2014 does that work?",
    "r3-cancel": "Just to confirm \u2014 you\u2019d like to cancel your Friday 11:00 a.m. appointment. Is that right?",
    "r4-thu": "You\u2019re all set. I\u2019ll send a confirmation and a reminder the day before your Thursday appointment.",
    "r4-wed": "You\u2019re all set. I\u2019ll send a confirmation and a reminder the day before your Wednesday appointment.",
    "r4-cancel": "Done \u2014 your Friday appointment is cancelled. I\u2019ll send a confirmation so you have it in writing.",
    "r5-thu": "Wonderful \u2014 see you Thursday!",
    "r5-wed": "Wonderful \u2014 see you Wednesday!",
    "r5-cancel": "Take care \u2014 and call us any time you\u2019d like to rebook.",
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
    for pack, voice, lang in VOICE_PACKS:
        outdir = OUT / pack
        outdir.mkdir(parents=True, exist_ok=True)
        for line_id, text in LINES.items():
            samples, sr = kokoro.create(text, voice=voice, speed=1.0, lang=lang)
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
    print(f"All {len(VOICE_PACKS) * len(LINES)} files passed.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
