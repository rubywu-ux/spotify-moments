# Moments voice (Kokoro TTS)

The CarPlay voice lines are pre-rendered MP3s in `public/audio/voice/`, generated
locally with [Kokoro](https://github.com/thewh1teagle/kokoro-onnx) — no cloud, no API key.
The app (`src/audio/engine.ts` → `speak()`) matches spoken text to a clip. There is
**no browser-TTS fallback** — a line without a clip stays silent, so the warm Kokoro
voice is the only voice you'll ever hear. If you add a spoken line, add its clip
(custom "read it to me" summaries fall back to the pre-rendered `summary-generic` clip).

## Regenerate on any computer

```sh
cd tools/voice
python3 -m venv venv            # needs Python 3.10+
./venv/bin/pip install kokoro-onnx soundfile
curl -L -O https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx
curl -L -O https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin
./venv/bin/python generate.py --out ../../public/audio/voice
```

## Tone the voice

- Blend voices: `--blend "af_heart=0.5,af_nicole=0.5"` (nicole = softer/breathier,
  bella = more expressive, heart = warmest). Weights are averaged style vectors.
- Pace: `--speed 0.85` (lower = more chill).
- Audition one line in four blends before committing:
  `./venv/bin/python generate.py --audition "Alright — Rainy night drive is ready whenever you are." --out auditions`
- The default blend/speed live in `lines.json`.

## Edit the script

The lines are in `lines.json`. If you change wording, change the same string in
`src/carplay/CarPlay.tsx` **and** `src/audio/voiceLines.ts` (that's how the app
finds the clip), then regenerate.
