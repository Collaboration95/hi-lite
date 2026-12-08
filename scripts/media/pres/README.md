# Hi-Lite Presentation Video Pipeline

Tooling to produce the ≤5-minute, 1920×1080 narrated presentation video (`media/raw/presentation.mp4`) from `media/deck.pdf` (pages 1–12) and `pitch/script.txt`.

## TODO before final submission

- **[team name] placeholder:** `pitch/script.txt` line 5 currently reads `Hi, we're [team name], and this is Hi-Lite.`. Until the team name is finalised in `pitch/script.txt`, `vo.mjs` speaks the opener cleanly as **"Hi, this is Hi-Lite."** Once you have a team name, either:
  1. Update `pitch/script.txt` (via the slides thread) and re-run `vo.mjs`, or
  2. Pass `--team-name "Your Team Name"` to `vo.mjs` and re-run `render.mjs`.

## Prerequisites

- Node.js (ESM)
- `pdftoppm` and `pdfinfo` (`brew install poppler`)
- `ffmpeg` and `ffprobe` (`brew install ffmpeg`)
- `ELEVENLABS_API_KEY` in `.env.local` at the repo root (or main git worktree root / environment). Never printed, logged, or committed. If unavailable or rejected, `vo.mjs` automatically falls back to macOS `say`.

## Run Commands

```bash
# 1. Generate per-slide voiceover clips -> media/raw/pres/vo-00.mp3 .. vo-11.mp3
node scripts/media/pres/vo.mjs

# 2. Rasterise deck pages 1-12, mux VO, loudness-normalise (-16 LUFS), encode -> media/raw/presentation.mp4
node scripts/media/pres/render.mjs
```

### Useful Options

```bash
# Dry-run script parser (inspect stripped bracket cues and spoken text)
node scripts/media/pres/vo.mjs --dry-run

# Supply a team name for the opener without editing pitch/script.txt
node scripts/media/pres/vo.mjs --team-name "Team Hi-Lite"

# Force re-synthesis of all VO clips (or force macOS `say` placeholder)
node scripts/media/pres/vo.mjs --force
node scripts/media/pres/vo.mjs --fallback-say --force

# Hard cuts instead of 5-frame crossfades (any value 0..6 supported)
node scripts/media/pres/render.mjs --fade-frames 0

# Optional: splice media/raw/demo.mp4 (04-34 s) after slide 4 (off by default)
node scripts/media/pres/render.mjs --with-demo --demo-path media/raw/demo.mp4 --demo-start 4 --demo-end 34 --demo-after-slide 4
```

## Voice Used

- **Provider:** ElevenLabs (`eleven_multilingual_v2`) — real voiceover (not placeholder)
- **Voice:** River - Relaxed, Neutral, Informative (`SAz9YHcvj6GT2YYXdXww`)
- See [VOICE.md](./VOICE.md) for full voice metadata, settings, and macOS `say` fallback details.

## Slide-to-PDF Mapping & Timings

`media/deck.pdf` has 23 pages (`1440×810 pts`, exact 16:9). Pages 1–12 are spoken (`slide N` → PDF page `N + 1`); page 13 is the Appendix index and pages 14–23 are Appendix cards (not spoken).

Slides 1, 4, and 5 already bake a `"Dramatised demo"` pill into the deck art, so no duplicate corner overlay is added by default (pass `--dramatised-badge` to draw one if rendering a deck without it).

### Verified End-to-End Run (`media/raw/presentation.mp4`)

- **Total duration:** `4:25` (`265.17 s`, PASS `≤ 5:00`; leaves `34.8 s` headroom if `--with-demo` 30 s clip is spliced later)
- **File size:** `12.29 MB` (PASS `≤ 50 MB`)
- **Video:** `1920×1080`, `30 fps`, H.264 High (`yuv420p`, CRF 20, `-tune stillimage`), 5-frame (`0.167 s`) crossfades, zero zoom/crop/pan/Ken Burns (letterbox fallback `#fff7ec` cream)
- **Audio:** AAC `192 kbps`, `48 kHz` stereo, 2-pass `loudnorm` at **`-16.05 LUFS`** (`-1.50 dBTP` true peak)

| Slide | PDF Page | Start | End | Slot (s) | VO (s) | Script "done by" | Delta vs Cue |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 0 | 1 | 0:00.0 | 0:02.5 | 2.52 | 1.12 | *(opener)* | — |
| 1 | 2 | 0:02.5 | 0:29.4 | 26.86 | 25.91 | 0:25 | +4.4 s |
| 2 | 3 | 0:29.4 | 1:08.9 | 39.50 | 38.55 | 0:55 | +13.9 s |
| 3 | 4 | 1:08.9 | 1:23.9 | 15.02 | 14.07 | 1:15 | +8.9 s |
| 4 | 5 | 1:23.9 | 1:48.3 | 24.36 | 23.41 | 1:45 | +3.3 s |
| 5 | 6 | 1:48.3 | 2:04.9 | 16.69 | 15.74 | 2:10 | -5.1 s |
| 6 | 7 | 2:04.9 | 2:37.3 | 32.39 | 30.79 | 2:40 | -2.7 s |
| 7 | 8 | 2:37.3 | 2:55.4 | 18.04 | 17.09 | 3:05 | -9.6 s |
| 8 | 9 | 2:55.4 | 3:18.8 | 23.47 | 22.52 | 3:30 | -11.2 s |
| 9 | 10 | 3:18.8 | 3:44.8 | 25.98 | 25.03 | 3:55 | -10.2 s |
| 10 | 11 | 3:44.8 | 4:16.2 | 31.42 | 30.47 | 4:25 | -8.8 s |
| 11 | 12 | 4:16.2 | 4:25.2 | 8.95 | 6.55 | 4:45 | -19.8 s |

*Note on pacing:* Slides 1–4 run slightly ahead of the early "done by" cues (peaking at `+13.9 s` on the stats-heavy slide 2) because River reads statistics clearly and calmly, then slides 5–11 catch up cleanly and finish 20 seconds ahead of the `4:45` target.

## Credits & Audio Policy

- **Voiceover:** Synthesised with ElevenLabs premade voice **River - Relaxed, Neutral, Informative** (`SAz9YHcvj6GT2YYXdXww`, `eleven_multilingual_v2`), licensed under the team's ElevenLabs Creator account. No background music tracks are used (voiceover only, 100% cleared).
- **Slides & Visuals:** Exported from `media/deck.pdf` (Hi-Lite v1 Highlighter deck in `pitch/`).
- **Rendered Media:** All outputs live under `media/raw/` (gitignored; never committed).
