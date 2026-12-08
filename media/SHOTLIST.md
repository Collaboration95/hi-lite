# Hi-Lite media shot list (LOCKED)

Locked by the Opus orchestrator at 02:40 SGT, 9 Dec. Sources: Sol's final filming plan (`docs/audits/r8-sol.md`), the R9 frame-audit changes (`docs/audits/r9-sol.md`), and PACK §2 and §4.

The pipeline lives in `scripts/media/` and the shot data in `scripts/media/shots.json`. The final takes are re-rendered from the final build after the 06:30 deploy, so they match the live app.

## Rules for every video

- **Framing.** Capture at 1920×1080 at 100% browser zoom, and keep every frame full. Use no zoom, crop, pan or Ken Burns.
- **Labels.**
  - Put **Dramatised demo** in the top-right safe area for the whole clip: 64 px from the top and right, about 28 px, high contrast.
  - Keep the in-app **Dramatised** label inside each incoming chat bubble.
  - Put callouts in the lower-left safe area, at about x72, y920.
  - Mark **On-device rules** on everyday beats and **Scripted practice** on practice beats.
  - Mark every `Ctrl+.` edit **Scripted student typing**, so the accelerated text can't look like a generated reply.
- **Text and flow.**
  - Use Kai's and Mei's exact storyboard text. Show the actual handoff: **Copy reply → prefilled dramatised chat → Send in demo**. Do not show "Copy to WhatsApp".
- **Capture prep.**
  - Warm each pickup tab and wait for `document.fonts.ready` before rolling.
  - Rest the cursor in the margin during holds.
  - Play the crisis bridge in silence.
- **Audio.**
  - Record app audio (sigh, squeak, clack, card snap) in sync.
  - Any music bed must be generated locally, royalty-free, at least 18 dB under the app sounds, and credited.
- **Files.** Each output file must be 50 MB or less. Every URL carries `&stage=1`.

## Pickups (local preview)

| Pickup | URL |
|---|---|
| Kai lock screen | `http://127.0.0.1:5181/?demo=1&clean=1&screen=lock&stage=1` |
| Situation | `http://127.0.0.1:5181/?demo=1&clean=1&screen=situation&stage=1` |
| Kai's prefilled draft | `http://127.0.0.1:5181/?demo=1&clean=1&screen=draft&stage=1` |
| Mei's prefilled draft | `http://127.0.0.1:5181/?demo=1&clean=1&chip=opened&stage=1` |
| Bridge pickup | `http://127.0.0.1:5181/?demo=1&clean=1&bridge=1&stage=1` |
| Practice picker | `http://127.0.0.1:5181/?demo=1&clean=1&practice=1&stage=1` |

## 1. Product demo, 45 s → `media/hi-lite-demo.mp4`

| Time | Picture and action | Callout |
|---|---|---|
| 00–04 | Kai lock screen. Hold the 1:14 notification. | (Dramatised demo label only) |
| 04–07 | Kai's prefilled draft: "don't stress bro, sleep early can already". | On-device rules |
| 07–15 | Check draft at 07.00. The sigh comes at about 07.46, the stroke and squeak at about 08.26, and the card at about 09.06. Hold the mark, **Name the weight**, the dismiss × and **Edit my reply**. | On-device rules · Nib marks one phrase |
| 15–20 | Edit my reply at 15.00, then `Ctrl+.` at 15.25. Hold the nod from about 18.23. | On-device rules · Scripted student typing |
| 20–24 | Copy reply at 20.00, then Send in demo at 21.00. Hold "actually yeah, can call for 10 mins?" from about 21.71. | Dramatised reply |
| 24–29 | Situation, then **they opened up** at 24.35, then Check draft at 24.85. **Pity** and the cue land at about 27.02. | On-device rules · Let your teammate choose |
| 29–36 | Edit my reply at 29.00, then `Ctrl+.` at 29.25. **Equal teammate**, the clack and the nod land at about 32.08. Hold the Part B question. | On-device rules · Scripted student typing |
| 36–45 | Copy reply at 36.00, then Send in demo at 37.00. Hold "ok can, I keep Part B" from about 37.71. | Dramatised reply |

The 04–34 s segment doubles as the 30 s cut for PACK slide 5.

## 2. Walkthrough, 82 s → `media/hi-lite-walkthrough.mp4`

| Time | Picture and action | Callout |
|---|---|---|
| 00–06 | Situation. Hold **I'm worried they may be unsafe**. | Human help before typing |
| 06–18 | Safety button, then the full bridge: 995 first, the trusted-adult instruction and the contacts. Play in silence. | Bring in a trusted adult |
| 18–24 | Back at 18.00. Let Situation's entrance settle, then **heavy text** at 19.25. | On-device rules · Type your reply only |
| 24–32 | Check draft at 24.00, with the squeak at about 25.26. Hold **Name the weight**. | On-device rules · Nib marks one phrase |
| 32–42 | Edit at 32.00, `Ctrl+.` at 32.25, Copy at 37.50 and Send at 38.50. Hold Kai's reply from about 39.21. | Scripted student typing → Copied into the demo chat |
| 42–50 | Mei's prefilled draft, then Check at 44.00. **Pity** and **Offer choice, not pity** land from about 46.17. | On-device rules · Let your teammate choose |
| 50–57 | Edit at 50.00, then `Ctrl+.` at 50.25. **Equal teammate** settles at about 53.08. | Scripted student typing → Equal teammate |
| 57–65 | Practice picker, then **Poly FYP groupmate** at 59.00, **Try the awkward one** at 61.00 and Check at 63.00. | Scripted practice · Fictional chats |
| 65–70 | Hold the practice cue from about 65.17. | Scripted practice · One cue to try |
| 70–82 | Edit at 70.00, then type "still keen on Part B or want to split?" manually from 71 to 77. Hold the level beam, the approval and **Next chat**. | Scripted practice · Try again in your own words |

## 3. Presentation video, ≤5:00 → `media/hi-lite-presentation.mp4`

- **Pictures.** Use the slides thread's `media/deck.pdf`, spoken pages only, one page held per script section. No zoom or crop. Letterbox on cream if needed.
- **Voiceover.** ElevenLabs reads `pitch/script.txt`, with `macOS say` as a placeholder fallback. Presenter cues in [brackets] are not spoken.
- **Team name.** The `[team name]` opener stays out until the user supplies it.
- **Labels.** Pages that show the dramatised chat carry the **Dramatised demo** label.

## Checks before sign-off

1. **Frame audit.** Run `scripts/media/frames.sh` (scene > 0.02 plus 1 fps) and fan the frames out to Neon agents, about 10–20 frames each. Look for glitches, wrong state, clipped text, missing labels and any zoom.
2. **Final check.** Sol and Astra review the three finished files.
3. **Delivery.** Final files go in `media/` and are linked from the README (Video ↗).

## Amendments (v1 review)

Applied per `docs/audits/v1-sol-videos.md` (fixes 1, 3, 4, 6) and `docs/audits/v1-astra-videos.md` (fixes 3, 6):

- **Demo (`03-mei` beat timing, Sol fix 3):** Shifted local action timings to `0.90 s` (**they opened up**, global `24.90 s`), `1.95 s` (**Check draft**, global `25.95 s`), `5.70 s` (**Edit my reply**, global `29.70 s`), and `5.95 s` (`Ctrl+.`, global `29.95 s`); moved the adjoining callout boundary from `5.00 s` to `5.70 s` (global `29.70 s`); kept **Copy reply** (`12.00 s` / global `36.00 s`) and **Send in demo** (`13.00 s` / global `37.00 s`) unchanged. Updated `expectedAudio` to `squeak ~2.99 s`, `cardSnap ~4.13 s`, `clack ~8.78 s` (global `32.78 s`).
- **Walkthrough callout timing & projection size (Sol fix 4):** Split Kai's `32–42 s` callout into `32.0–37.9 s` **On-device rules · Scripted student typing** and `37.9–42.0 s` **Copied into the demo chat**; split Mei's local `8–15 s` (`50–57 s` global) callout into `8.0–11.1 s` **On-device rules · Scripted student typing** and `11.1–15.0 s` **On-device rules · Equal teammate**. Raised default callout `fontSize` from `26` to `30` px.
- **Walkthrough practice disclosure (Astra fix 3):** Kept **Scripted practice · Fictional chats** on the practice picker (`0.0–2.0 s` local / `57–59 s` global) and added a second disclosure line during the practice draft/check hold (`2.0–8.0 s` local / `59–65 s` global): **Live practice sends fictional drafts to our server · use made-up details** beneath **Scripted practice · Fictional chats**.
- **Ambient music bed separation (Sol fix 6):** Lowered `music.relativeDb` from `-26` to `-32` dB in both demo and walkthrough while preserving the silent Crisis Bridge mute window (`5.7–18.3 s` / hard digital silence `6.0–18.0 s`).
- **Presentation video splice, subtitles & fallback badge (Sol fix 1 & 5, Astra fix 6):** Documented and enabled `--with-demo` splice of `media/raw/demo.mp4` (`04–34 s`) after slide 5 (immediately before slide 6 safety slide) with the demo's own audio, no narration over it, hard cuts (`--fade-frames 0`), and automatic skip if total duration would exceed `5:00`. Generated verbatim English subtitles (`media/raw/presentation.srt`, ≤ 2 lines × 42 chars) muxed as a soft `mov_text` (`eng`) track, with an optional `--burn-subs` bottom-band mode (off by default) and optional `--dramatised-badge` fallback targeting slides 7 and 11 / PDF pages 8 and 12 (off by default).

- 04:05 (R11 judges): demo 03-mei callout split: 5.7–8.8 "On-device rules · Scripted student typing", 8.8–12.0 "On-device rules · Equal teammate" (matches walkthrough). Presentation demo splice extended to 04–40 s so Mei's "ok can, I keep Part B" is on screen before slide 11 cites it (total ≈ 4:55, ≤ 5:00 guard).
