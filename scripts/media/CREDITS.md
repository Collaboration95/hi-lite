# Media Assets & Audio Credits

All media assets used by `scripts/media/` are either original to Hi-Lite v2 or open-licensed.

## Typography (`scripts/media/fonts/`)

- **Fredoka** (`scripts/media/fonts/Fredoka.ttf`)
  - Source: Google Fonts GitHub (`https://github.com/google/fonts/tree/main/ofl/fredoka`)
  - Licence: SIL Open Font License 1.1 (full text in `scripts/media/fonts/Fredoka-OFL.txt`)
- **Titan One** (`scripts/media/fonts/TitanOne-Regular.ttf`)
  - Source: Google Fonts GitHub (`https://github.com/google/fonts/tree/main/ofl/titanone`)
  - Licence: SIL Open Font License 1.1 (full text in `scripts/media/fonts/TitanOne-OFL.txt`)

## Audio

- **App UI & Mascot Sound Effects** (`sigh`, `squeak`, `cardSnap`, `pop`, `clack`, `capClick`)
  - Source: Procedurally synthesised via the browser Web Audio API in `src/sound.ts` (original to Hi-Lite v2; no external audio samples).
  - Captured live per segment by `scripts/media/record.mjs` and muxed in frame-accurate sync.
- **Optional Ambient Music Bed** (enabled by default in `scripts/media/compose.mjs`, disable with `--no-music`)
  - Source: Original procedural warm pad synthesised locally by FFmpeg `aevalsrc` (soft low-passed major-ninth sine harmonics, zero downloaded audio).
  - Level: Mixed well below app sound effects (`-32 dB` relative gain, keeping the pad `≥26 dB` below app SFX peaks after final `-16 LUFS` loudness normalisation — exceeding the `≥18 dB` requirement). No voiceover ducking (these two videos contain no voiceover).
  - Safety rule: Automatically muted to full silence during the Crisis Bridge hold (`06.0–18.0 s` in the walkthrough) per `PACK.md` §2 and `docs/audits/r8-sol.md`.
