# Hi-Lite Sound Notes (`src/sound.ts`)

All cues are synthesized on the fly with the Web Audio API (no audio files or external libraries), sharing one lazily created `AudioContext`. All exports are SSR/Node-safe and never throw. When `prefers-reduced-motion: reduce` matches, every sound still plays at `0.38×` gain.

## Sounds

- **`squeak()` (~450 ms)** — Signature felt-tip highlighter swipe across paper. Layers band-passed white noise (`2.1 → 2.85 kHz`, Q `3.0`) for paper friction with a low-passed (`3.4 kHz`) triangle chirp (`1.95 → 2.78 → 2.58 → 2.92 → 2.38 kHz`) modulated by a fast `34 Hz` sine vibrato (`±95 → ±40 Hz`) so it reads as cute stick-slip nib squeak rather than a shrill whistle.
- **`sigh()` (~600 ms)** — Deadpan tiny `"hff…"` exhale during the laugh beat. White noise high-passed at `220 Hz` to remove rumble, then swept down through a warm low-pass filter (`1550 → 920 → 380 Hz`, Q `1.6`) with a soft falling breath envelope.
- **`pop()` (~120 ms)** — Warm wooden pop when the mascot nods at an edited reply. A hollow sine pitch scoop (`270 → 540 → 470 Hz`) paired with a brief (`42 ms`) triangle wood-knock overtone (`820 → 610 Hz`).
- **`cardSnap()` (~90 ms)** — Soft matte card-flip snap when the single listening-move card pops up. An upward-sweeping band-passed noise flick (`950 → 2400 Hz`, Q `1.8`) plus a tiny low sine settle thump (`240 → 115 Hz`) at `+12 ms`.
- **`capClick()` (~60 ms)** — Crisp, quiet plastic cap click when the mascot caps itself for the safety/support screen. A tight band-passed detent impulse (`2.9 kHz`, Q `4.2`) with a quiet damped shell sine (`1480 → 880 Hz`); calm and tactile, never alarming.

## Controls

- **`unlockAudio()`** — Call on the first user gesture to lazily create and resume the shared `AudioContext` (including a 1-sample silent trigger when suspended for mobile Safari).
- **`setMuted(muted)` / `isMuted()`** — Toggles and queries global mute state; muted calls return immediately without scheduling audio.
