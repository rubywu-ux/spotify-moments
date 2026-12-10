# Moments — a Spotify concept prototype

**A playlist that remembers where you were.** An interactive, high-fidelity prototype for iPhone and CarPlay, built for DES 481 by **Ruby, Echo, Esther, Tara** from the *Mid-Fidelity → (12/08)* sections of the Figma file (`prototype (12/08)` B01–B14 and `Moments in CarPlay (12/08)` C1–C10, P1–P2).

**Live demo:** [spotify-moments.vercel.app](https://spotify-moments.vercel.app)

Both devices share one state: like a song in the car and it appears on the phone immediately.

## Setup (first time)

1. Install **Node.js 18 or newer** from [nodejs.org](https://nodejs.org) (the LTS button). Check with `node -v` in a terminal.
2. Get the project folder (clone the repo or copy the folder), then in a terminal:

```bash
cd spotify-moments
npm install
npm run dev
```

3. Open the printed URL (usually `http://localhost:5173`) in **Chrome** — it has the best speech-recognition and audio support. The terminal also prints a `Network:` URL you can open on your phone if it's on the same Wi-Fi (portrait = phone app, landscape = CarPlay).

`npm run build` makes a static site in `dist/` you can deploy anywhere (Netlify/Vercel drag-and-drop works).

> Tip: the header has toggles for **Guide** and **Car voice** (spoken feedback). The Guide draws Figma-style annotations — a dot on the device frame, a short dashed leader, and the next suggested tap written in the black space beside the screen (never over the content). If the target is scrolled out of view, a small bobbing chevron says "scroll down". Sound on!

## The demo in 3 beats

| | Phone | CarPlay |
|---|---|---|
| **Say it** | Create (+) → Moment → type, hold to talk, or use the Suggested moment (drafted from phone signals — tap "Based on…" to adjust). Spotify underlines what it understood. Add a song reference and a photo | Start a moment by voice. Hum a song (live mic waveform → "Sounds like Motion Sickness"). Stop early to see the road-noise edge case |
| **Hear it** | Music is the confirmation. Tap the underlined "moody" to tune it; the queue refreshes in place, with Undo. Use the "Not quite?" chips to steer | Summary card → Play, or tap the big mic and say "read it to me", "make it darker", or describe the music ("something calm and jazzy") — the words appear live and the assistant answers. Like, Shift mood, Up next |
| **Keep it** | Liked Songs keeps each song's origin (moments ✦ / friends / elsewhere). Tap ✦ for the memory card; add a note; Replay the moment | Maps → Arrive home → moment saved → the phone lock screen nudges you to add a cover photo |

## What's real

- **Music** — real royalty-free tracks (39 MP3s in `public/audio/`), matched to each playlist by measured tempo, loudness, brightness and vocal presence. *Darker / Lighter / Fewer words / More like the voice* swap in audibly different queues, and free-form descriptions ("something calm and jazzy, no words") match tracks the same way. Playback runs through Web Audio (per-track loudness trim, ducking under the voice, live analyser driving the visuals). The three name-dropped reference songs (Motion Sickness, Apocalypse, Kiss Of Life) are composed live by the generative engine from their sonic profiles — no copyrighted recordings ship with the repo.
- **Voice** — the car's spoken lines are pre-rendered with [Kokoro](https://github.com/thewh1teagle/kokoro-onnx), a local neural TTS (clips in `public/audio/voice/`). Every reachable line has a clip — there is no browser-TTS fallback, so the voice never changes.
- **Speech & mic** — real speech recognition and mic metering where the browser allows it, with a scripted fallback so the demo always works (e.g. over screen-share).

## Making edits

| You want to change… | Where |
|---|---|
| Titles, sentences, queues, which song plays when | `src/data.ts` — the whole content model lives here (tracks, moments, queues with "why" lines, idea starters, signals) |
| The music itself | Drop MP3s in `public/audio/`, add a track entry in `src/data.ts` (the `t(...)` helper — id, title, artist, duration, bpm, brightness…), then reference its id in a queue |
| What the AI voice says | Three places must match: the strings in `src/carplay/CarPlay.tsx`, the same strings in `src/audio/voiceLines.ts`, and the clips — regenerate those with `tools/voice/` (README inside has copy-paste setup; runs fully local, and `--blend`/`--speed` tone the voice) |
| Screens & layout | `src/phone/` (one file per screen) and `src/carplay/CarPlay.tsx`; all styling is plain CSS in `src/styles.css` |
| The suggested-moment signals | `SIGNAL_GROUPS` in `src/data.ts` + `src/phone/Suggest.tsx` |
| Guide annotations (text + placement) | `src/Guide.tsx` — `phoneHint`/`carHint` pick the next tap and its copy; `Annotation` places the dot-and-leader in the free margin (left first, flipping right or above/below when a side is blocked) |
| The intro / lock screen look | `Intro` in `src/App.tsx` (time-capsule polaroids), `.lock-*` styles in `src/styles.css` (focus-mode blur) |

After an edit, the browser hot-reloads automatically. Run `npx tsc -b` to check for type errors before sharing.

## Structure

```
src/
  data.ts            content model (tracks, moments, queues, copy)
  state/store.ts     shared state for phone and car (zustand)
  audio/engine.ts    playback, earcons, Kokoro voice clips
  audio/voiceLines.ts the scripted voice lines (must match the clips)
  audio/mic.ts       mic metering, speech recognition, scripted fallback
  phone/             Home, Compose (Say it), Suggest, MomentPage (Hear it),
                     Liked (Keep it), NowPlaying, Library, AfterPark
  carplay/CarPlay.tsx C1–C10 + Maps
  Guide.tsx          Figma-style guide annotations (leader lines + scroll cue)
  App.tsx            presentation shell, intro page (Phone / Phone + CarPlay / CarPlay)
public/
  audio/             the real music          audio/voice/  the AI voice clips
  img/               photos from the Figma file
tools/
  voice/             regenerate the voice locally (Kokoro) — see its README
```

## If something's off

- **No sound** — click anywhere once (browsers block audio before a user gesture), and check the tab isn't muted.
- **Mic/voice features greyed out** — use Chrome over `localhost` or HTTPS; allow the mic prompt.
- **Port already in use** — `npm run dev -- --port 5317`.
- **A clean slate** — refresh the page; the prototype resets (nothing is stored).
