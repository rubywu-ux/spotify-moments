#!/usr/bin/env python3
"""Generate the Moments voice clips with Kokoro (fully local).

Setup (any machine, ~350 MB download once):
  python3 -m venv venv && ./venv/bin/pip install kokoro-onnx soundfile
  curl -L -O https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx
  curl -L -O https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin

Usage:
  ./venv/bin/python generate.py --out ../../public/audio/voice
  ./venv/bin/python generate.py --audition "Alright — Rainy night drive is ready whenever you are."
  ./venv/bin/python generate.py --blend "af_heart=0.5,af_nicole=0.5" --speed 0.85 --out out/

Voices worth trying for warm-feminine: af_heart (warmest, best quality),
af_bella (expressive), af_nicole (soft / breathy), af_sarah, af_aoede.
Blending averages their style vectors, so "af_heart=0.65,af_bella=0.35"
is 65% heart with bella's expressiveness folded in.

MP3 conversion needs ffmpeg on PATH; without it you still get WAVs.
"""
import argparse, json, shutil, subprocess, sys, tempfile
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

HERE = Path(__file__).parent
LINES = json.loads((HERE / "lines.json").read_text())

def parse_blend(s):
    out = {}
    for part in s.split(","):
        name, w = part.split("=")
        out[name.strip()] = float(w)
    return out

def blended_style(kokoro, blend):
    total = sum(blend.values())
    mix = None
    for name, w in blend.items():
        v = kokoro.get_voice_style(name) * (w / total)
        mix = v if mix is None else mix + v
    return mix

def synth(kokoro, text, style, speed):
    # '&' and digits trip up some G2P paths; speak them naturally.
    clean = text.replace("&", "and").replace("…", "... ").replace("—", ", ")
    samples, sr = kokoro.create(clean, voice=style, speed=speed, lang="en-us")
    return samples, sr

def write(samples, sr, out_mp3):
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as f:
        wav = Path(f.name)
    sf.write(wav, samples, sr)
    if shutil.which("ffmpeg"):
        subprocess.run([
            "ffmpeg", "-y", "-loglevel", "error", "-i", str(wav),
            "-af", "highpass=f=70,acompressor=threshold=-18dB:ratio=2.5:attack=10:release=180,loudnorm=I=-16:TP=-1.5",
            "-codec:a", "libmp3lame", "-q:a", "4", str(out_mp3),
        ], check=True)
        wav.unlink()
    else:
        shutil.move(wav, out_mp3.with_suffix(".wav"))
        print(f"  (no ffmpeg — wrote {out_mp3.with_suffix('.wav').name})")

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--model", default=str(HERE / "kokoro-v1.0.onnx"))
    ap.add_argument("--voices", default=str(HERE / "voices-v1.0.bin"))
    ap.add_argument("--blend", default=None, help='e.g. "af_heart=0.65,af_bella=0.35" (default: lines.json)')
    ap.add_argument("--speed", type=float, default=None, help="default: lines.json")
    ap.add_argument("--out", default=str(HERE / "out"))
    ap.add_argument("--audition", default=None, help="synthesize one line in several blends and exit")
    a = ap.parse_args()

    for p in (a.model, a.voices):
        if not Path(p).exists():
            sys.exit(f"missing {p} — see setup notes at the top of this file")
    kokoro = Kokoro(a.model, a.voices)
    out = Path(a.out); out.mkdir(parents=True, exist_ok=True)
    speed = a.speed if a.speed is not None else LINES["speed"]

    if a.audition:
        for tag, blend in {
            "A-heart": {"af_heart": 1.0},
            "B-heart-bella": {"af_heart": 0.65, "af_bella": 0.35},
            "C-heart-nicole": {"af_heart": 0.55, "af_nicole": 0.45},
            "D-bella": {"af_bella": 1.0},
        }.items():
            s, sr = synth(kokoro, a.audition, blended_style(kokoro, blend), speed)
            write(s, sr, out / f"audition-{tag}.mp3")
            print("wrote", f"audition-{tag}.mp3", blend)
        return

    blend = parse_blend(a.blend) if a.blend else LINES["voice_blend"]
    print("blend:", blend, "speed:", speed)
    for key, text in LINES["lines"].items():
        s, sr = synth(kokoro, text, blended_style(kokoro, blend), speed)
        write(s, sr, out / f"{key}.mp3")
        print(f"  {key}.mp3  ({len(s)/sr:.1f}s)")
    print("done →", out)

if __name__ == "__main__":
    main()
