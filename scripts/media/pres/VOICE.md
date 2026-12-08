# Presentation Voice Selection

## Selected ElevenLabs Voice

| Field | Value |
|---|---|
| Provider | ElevenLabs Text-to-Speech API |
| Voice Name | **River - Relaxed, Neutral, Informative** |
| Voice ID | `SAz9YHcvj6GT2YYXdXww` |
| Category | `premade` |
| Labels | `gender: neutral`, `descriptive: calm`, `use_case: conversational`, `accent: american`, `language: en` |
| Model | `eleven_multilingual_v2` |
| Output Format | `mp3_44100_128` |
| Voice Settings | `stability: 0.56`, `similarity_boost: 0.75`, `style: 0.08`, `use_speaker_boost: true`, `speed: 0.98` (`0.91` on `[pause, slower]` slide 6) |

## Why River

- **Tone fit:** Calm, natural, and gender-neutral conversational delivery — matches Hi-Lite's warm, non-preachy tone without sounding like an ad announcer or news anchor.
- **Pacing & gravity:** Holds steady on statistics (slide 2, slide 8) and slows cleanly for the crisis bridge slide (slide 6, `[pause, slower]`).
- **Prosody continuity:** Synthesised clip-by-clip with `previous_text` and `next_text` context so cadence stays consistent across slide cuts.

## Fallback Behaviour

If `ELEVENLABS_API_KEY` is missing, rejected, or the API errors out, `scripts/media/pres/vo.mjs` automatically falls back to macOS `say` (`Samantha`, 168 wpm / 152 wpm on slower slides, transcoded to MP3 via `ffmpeg`) into the exact same `media/raw/pres/vo-XX.mp3` paths and marks `isPlaceholder: true` in `media/raw/pres/vo-manifest.json`.
