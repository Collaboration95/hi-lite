# Hi-Lite Presentation Video Pipeline

Tooling to produce the ≤5-minute, 1920×1080 narrated presentation video (`media/raw/presentation.mp4`) plus verbatim English subtitles (`media/raw/presentation.srt`) from `media/deck.pdf` (pages 1–12), `pitch/script.txt`, and the 30-second product demo cut (`media/raw/demo.mp4`, `04–34 s`).

## TODO before final submission

- **[team name] placeholder:** `pitch/script.txt` line 5 currently reads `Hi, we're [team name], and this is Hi-Lite.`. Until the team name is finalised in `pitch/script.txt`, `vo.mjs` speaks the opener cleanly as **"Hi, this is Hi-Lite."** Once you have a team name, either:
  1. Update `pitch/script.txt` (via the slides thread) and re-run `vo.mjs`, or
  2. Pass `--team-name "Your Team Name"` to `vo.mjs` and re-run `render.mjs`.

## Prerequisites

- Node.js (ESM) + `npm ci` (`playwright-core` for optional pill/subtitle PNG overlays)
- `pdftoppm` and `pdfinfo` (`brew install poppler`)
- `ffmpeg` and `ffprobe` (`brew install ffmpeg`)
- `ELEVENLABS_API_KEY` in `.env.local` at the repo root (or main git worktree root / environment). Never printed, logged, or committed. If unavailable or rejected, `vo.mjs` automatically falls back to macOS `say`.

## Run Commands

```bash
# 1. Generate per-slide voiceover clips -> media/raw/pres/vo-00.mp3 .. vo-11.mp3
node scripts/media/pres/vo.mjs

# 2. Recommended final render: rasterise deck pages 1-12, splice media/raw/demo.mp4 (04-34 s)
#    after slide 5 (before the safety slide) with the demo's own audio and no narration over it,
#    hard cuts, -16 LUFS loudnorm, English SRT + soft mov_text track -> media/raw/presentation.mp4
node scripts/media/pres/render.mjs \
  --with-demo --demo-path media/raw/demo.mp4 --demo-start 4 --demo-end 34 \
  --demo-after-slide 5 --demo-audio keep --fade-frames 0
```

> **5:00 hard cap guard:** If the spliced timeline would exceed `5:00` (`300 s`) even after tightening slide padding, `render.mjs` automatically skips `--with-demo` with a clear warning so the exported presentation never breaks the competition limit.

### Useful Options

```bash
# Dry-run script parser (inspect stripped bracket cues and spoken text)
node scripts/media/pres/vo.mjs --dry-run

# Supply a team name for the opener without editing pitch/script.txt
node scripts/media/pres/vo.mjs --team-name "Team Hi-Lite"

# Force re-synthesis of all VO clips (or force macOS `say` placeholder)
node scripts/media/pres/vo.mjs --force
node scripts/media/pres/vo.mjs --fallback-say --force

# Slides-only render (without demo splice; ~4:24)
node scripts/media/pres/render.mjs --no-demo --fade-frames 0

# Burn English subtitles into a dedicated 108 px bottom caption band (off by default;
# scales slides cleanly into the upper 1920x972 area so no slide content is covered)
node scripts/media/pres/render.mjs --with-demo --burn-subs

# Optional fallback "Dramatised demo" pill for PDF pages 8 & 12 (slides 7 & 11) if a deck
# export lacks pills (off by default; customise targets with --dramatised-slides 7,11)
node scripts/media/pres/render.mjs --with-demo --dramatised-badge

# Optional crossfades instead of hard cuts (any integer 0..6 supported; default 0)
node scripts/media/pres/render.mjs --with-demo --fade-frames 5
```

## Subtitles

`render.mjs` always generates an English SubRip file (`media/raw/presentation.srt`, or `--srt-output <path>`) directly from the exact spoken VO text in `media/raw/pres/vo-manifest.json`, split into ≤ 2 lines × 42 characters per cue and timed proportionally to each clip's exact placement in the rendered timeline (with zero captions over the spliced demo window). The SRT is always muxed into `media/raw/presentation.mp4` as a soft `mov_text` track (`language=eng`). Pass `--burn-subs` (off by default) to also burn captions into a non-overlapping bottom band.

## Voice Used

- **Provider:** ElevenLabs (`eleven_multilingual_v2`) — real voiceover (not placeholder)
- **Voice:** River - Relaxed, Neutral, Informative (`SAz9YHcvj6GT2YYXdXww`)
- See [VOICE.md](./VOICE.md) for full voice metadata, settings, and macOS `say` fallback details.

## Slide-to-PDF Mapping & Timings

`media/deck.pdf` has 23 pages (`1440×810 pts`, exact 16:9). Pages 1–12 are spoken (`slide N` → PDF page `N + 1`); page 13 is the Appendix index and pages 14–23 are Appendix cards (not spoken).

`--dramatised-badge` is off by default; when enabled it targets only slides 7 and 11 (PDF pages 8 and 12) using a Fredoka PNG pill overlay placed in the bottom-right clear margin (page 8) and above the QR card (page 12).

### Verified End-to-End Run (`media/raw/presentation.mp4`, with `--with-demo`)

- **Total duration:** `4:54` (`293.57 s`, PASS `≤ 5:00` with `6.4 s` headroom)
- **File size:** `12.78 MB` (PASS `≤ 50 MB`)
- **Video:** `1920×1080`, `30 fps`, H.264 High (`yuv420p`, CRF 20), hard cuts (`--fade-frames 0`), zero zoom/crop/pan/Ken Burns (letterbox fallback `#fff7ec` cream)
- **Audio:** AAC `192 kbps`, `48 kHz` stereo, 2-pass `loudnorm` at **`-16.0 LUFS`** (`-1.3 dBTP` encoded true peak), demo clip (`2:03.4–2:33.4`) plays with its own audio and zero narration over it
- **Subtitles:** `media/raw/presentation.srt` (`75` cues, max `42` chars/line, max `2` lines/cue), muxed as soft `mov_text` (`language=eng`)

| Segment | PDF Page | Start | End | Slot (s) | VO (s) | Notes |
|---|---:|---:|---:|---:|---:|---|
| Slide 0 | 1 | 0:00.0 | 0:02.5 | 2.50 | 1.11 | Opener |
| Slide 1 | 2 | 0:02.5 | 0:29.4 | 26.87 | 25.91 | Problem setup |
| Slide 2 | 3 | 0:29.4 | 1:08.9 | 39.50 | 38.55 | Needs & stats |
| Slide 3 | 4 | 1:08.9 | 1:23.9 | 15.03 | 14.07 | On-device idea |
| Slide 4 | 5 | 1:23.9 | 1:46.7 | 22.77 | 21.83 | Kai highlight |
| Slide 5 | 6 | 1:46.7 | 2:03.4 | 16.70 | 15.74 | Mei balance beam |
| **Demo splice** | — | **2:03.4** | **2:33.4** | **30.00** | — | `media/raw/demo.mp4` `04–34 s`, demo audio kept, no VO |
| Slide 6 | 7 | 2:33.4 | 3:05.8 | 32.40 | 30.79 | Safety bridge (`[pause, slower]`) |
| Slide 7 | 8 | 3:05.8 | 3:23.8 | 18.03 | 17.09 | Before / during / after |
| Slide 8 | 9 | 3:23.8 | 3:47.3 | 23.47 | 22.52 | Evidence |
| Slide 9 | 10 | 3:47.3 | 4:13.2 | 25.97 | 25.03 | Outcomes |
| Slide 10 | 11 | 4:13.2 | 4:44.6 | 31.40 | 30.46 | Pilot & cost |
| Slide 11 | 12 | 4:44.6 | 4:53.6 | 8.93 | 6.55 | Close & QR |

## Credits & Audio Policy

- **Voiceover:** Synthesised with ElevenLabs premade voice **River - Relaxed, Neutral, Informative** (`SAz9YHcvj6GT2YYXdXww`, `eleven_multilingual_v2`), licensed under the team's ElevenLabs Creator account.
- **Spliced Demo Audio:** Synthesised in-app Web Audio SFX + local Cmaj9 ambient pad (`-32 dB` below SFX) from `media/raw/demo.mp4`.
- **Slides & Visuals:** Exported from `media/deck.pdf` (Hi-Lite deck in `pitch/`).
- **Rendered Media:** All outputs live under `media/raw/` (gitignored; never committed).
