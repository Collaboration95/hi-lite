# Walkthrough Frame Audit (`media/raw/walkthrough.mp4`)

- **Source spec:** `media/SHOTLIST.md` (§2 Walkthrough 82 s & Rules for every video)
- **Frame list:** `media/frames/walkthrough-audit-list.txt` (30 frames: 19 `scene-*.png` + 11 `1fps-*.png`)
- **Dimensions checked:** All 30/30 frames verified `1920 × 1080` RGB PNG (no zoom, crop, or pan)
- **Summary:** **22 OK / 8 ISSUE**

> **Timestamp note:** `scene-*.png` times are exact `pts_time` from `ffmpeg -vf "select='gt(scene,0.02)',showinfo"`. `1fps-NNNN.png` times are reported as `NNNN - 1` s per the audit brief (FFmpeg `fps=1` samples near the bin midpoint `NNNN - 0.5` s).

---

## Frame-by-frame audit

| Frame | Time | Verdict | Note |
|---|---:|:---:|---|
| `media/frames/walkthrough/scene-0001.png` | 00:06.03 | **OK** | Crisis Bridge opened cleanly on beat; `Danger now? Call 995 first.`, trusted-adult copy, and all 4 contacts (SOS `1767`, SOS CareText `9151 1767`, mindline `1771`, mindline `+65 6669 1771`) fully legible. `Dramatised demo` top-right; calm `Bring in a trusted adult` lower-left. Click ring mid-fade at trigger point (expected). |
| `media/frames/walkthrough/scene-0002.png` | 00:18.00 | **OK** | Returned to Situation (`what happened?`) on beat. `Dramatised demo` top-right; `On-device rules · Type your reply only` lower-left. Click ring at `< back` position (expected). |
| `media/frames/walkthrough/scene-0003.png` | 00:19.27 | **OK** | Kai prefilled draft (`don't stress bro, sleep early can already`) entered right after `heavy text` click; Nib fading in. `Dramatised demo` top-right; `On-device rules · Type your reply only` lower-left. |
| `media/frames/walkthrough/scene-0004.png` | 00:24.03 | **OK** | Coach screen entered right after `check draft` click (`on-device rules` + Kai's draft + Nib). `Dramatised demo` top-right; `On-device rules · Nib marks one phrase` lower-left. |
| `media/frames/walkthrough/scene-0005.png` | 00:26.13 | **OK** | `"don't stress bro"` highlighted in lime; `name the weight` card (`×` dismiss), `your words, not mine`, and `edit my reply` snapping in; cursor parked in right margin. Labels exact. |
| `media/frames/walkthrough/scene-0006.png` | 00:32.00 | **OK** | `edit your reply` opened (`name the weight`, highlighted draft, `copy reply`). `Dramatised demo` top-right; `On-device rules · Scripted student typing → Copied into the demo chat` lower-left, clear of `< back`. |
| `media/frames/walkthrough/scene-0007.png` | 00:37.97 | **OK** | Kai dramatised chat (`dramatised chat` header) showing actual handoff: prefilled composer (`eh sounds damn heavy lah. still awake? want to vent or just sit on call?`) + `send in demo` (no "Copy to WhatsApp"). Cursor parked. *(Minor app note: opening bubble omits per-bubble `dramatised` tag; see Issue #4.)* |
| `media/frames/walkthrough/scene-0008.png` | 00:38.53 | **OK** | Click-transition frame 33 ms after `send in demo` click (composer dismissed, `start over` + Nib visible; outgoing bubble enters immediately after, settled by `1fps-0041`). Labels exact. |
| `media/frames/walkthrough/scene-0009.png` | 00:42.03 | **ISSUE** | **Overlapping lower-left callout pills** during the 6-frame `01-safety-kai` → `02-mei` crossfade: `On-device rules · Let your teammate choose` renders on top of `On-device rules · Scripted student typing → Copied into the demo chat`, leaving `"ppied into the demo chat"` sticking out to the right. *(The crossfade itself is expected; the stacked opaque pills are a bug. See Issue #1.)* |
| `media/frames/walkthrough/scene-0010.png` | 00:44.03 | **OK** | Mei coach screen entered right after `check draft` (`on-device rules`, `"poor thing, we'll take your slides"`, level balance beam prior to tip). `Dramatised demo` top-right; `On-device rules · Let your teammate choose` lower-left. |
| `media/frames/walkthrough/scene-0011.png` | 00:46.23 | **OK** | Mei coach card snap (`offer choice, not pity` / `let them choose what help they want`, lime highlight on draft, beam tipped to `pity`). Cursor parked in right margin. Labels exact. |
| `media/frames/walkthrough/scene-0012.png` | 00:46.27 | **OK** | Next frame of `offer choice, not pity` card fade-in (~85% opacity), beam tipped to `pity`. Cursor parked. Labels exact. |
| `media/frames/walkthrough/scene-0013.png` | 00:50.00 | **OK** | Mei `edit your reply` opened (`offer choice, not pity`, highlighted draft, `copy reply`, beam at `pity`). `Dramatised demo` top-right; `On-device rules · Scripted student typing → Equal teammate` lower-left. |
| `media/frames/walkthrough/scene-0014.png` | 00:59.03 | **OK** | Practice scenario (`poly FYP groupmate`) opened: Mei's bubble carries in-app `fictional` badge (`mei` \| `fictional`), `write a fictional reply`, `try the awkward one`, `scripted practice · use made-up details.`. `all chats` has ~250 px clearance from `Dramatised demo`. Lower-left `Scripted practice · Fictional chats`. |
| `media/frames/walkthrough/scene-0015.png` | 01:01.03 | **OK** | Right after clicking `try the awkward one`: textarea filled with `"aiyo poor thing, we do your part for you"`, `check draft` enabled, in-app `fictional` badge visible, `all chats` well clear of `Dramatised demo`. Labels exact. |
| `media/frames/walkthrough/scene-0016.png` | 01:03.03 | **ISSUE** | Practice coach screen entered (`scripted practice`, `"aiyo poor thing, we do your part for you"`, beam neutral): **(1)** top-right `all chats` sits ~8–10 px directly above the `Dramatised demo` pill, crowding its top border; **(2)** header `poly FYP groupmate` shrinks to ~14 px (missing `.stage-wide` font-size rule on `.pr-coach-shell`); **(3)** no in-app `fictional` badge (only `scripted practice`). *(See Issues #2 & #3.)* |
| `media/frames/walkthrough/scene-0017.png` | 01:05.17 | **ISSUE** | Practice coach card entering (`offer choice, not pity`, `"poor thing, we do your part"` highlighted, beam tipped to `pity`), lower-left callout switches cleanly to `Scripted practice · One cue to try`, cursor parked — same top-right `all chats` crowding against `Dramatised demo`, tiny `poly FYP groupmate` header, and no in-app `fictional` badge. *(See Issues #2 & #3.)* |
| `media/frames/walkthrough/scene-0018.png` | 01:10.00 | **ISSUE** | Practice retry (`in your words`) opened (`offer choice, not pity`, `next chat`, beam at `pity`), lower-left `Scripted practice · Try again in your own words` — **(1)** `all chats` sits ~8–10 px directly above `Dramatised demo`; **(2)** no in-app `fictional` (or `scripted practice`) badge on the retry screen. *(See Issues #2 & #3.)* |
| `media/frames/walkthrough/scene-0019.png` | 01:17.60 | **ISSUE** | Practice retry approval settled (`"still keen on Part B or want to split?"`, level beam, happy Nib, `← equal teammate →`, `you left the choice with them`, lime `next chat`, cursor parked) — same top-right `all chats` crowding against `Dramatised demo` and no in-app `fictional` badge. *(See Issues #2 & #3.)* |
| `media/frames/walkthrough/1fps-0001.png` | 00:00 | **OK** | Situation hold (`what happened?`, `I'm worried they may be unsafe` prominent at top). `Dramatised demo` top-right; `Human help before typing` lower-left; cursor parked in right margin. Crisp fonts, full 1920×1080. |
| `media/frames/walkthrough/1fps-0009.png` | 00:08 | **OK** | Crisis Bridge settled hold: `Danger now? Call 995 first.`, trusted-adult instruction, SOS `1767`, SOS CareText `9151 1767`, mindline `1771`, mindline `+65 6669 1771`, steps 1–2, all crisp and legible. Calm `Bring in a trusted adult` lower-left; `Dramatised demo` top-right; cursor parked. |
| `media/frames/walkthrough/1fps-0017.png` | 00:16 | **OK** | Crisis Bridge settled hold (second check): identical clean state, all numbers fully legible, cursor parked, labels exact. |
| `media/frames/walkthrough/1fps-0025.png` | 00:24 | **OK** | Kai coach sigh beat (~24.5 s): Nib perched atop draft box sighing; `on-device rules`; `Dramatised demo` top-right; `On-device rules · Nib marks one phrase` lower-left; cursor parked. |
| `media/frames/walkthrough/1fps-0033.png` | 00:32 | **OK** | Kai `Ctrl+.` scripted edit in progress (`"don't stress bro, sl\|"`): lower-left callout clearly shows `Scripted student typing` (`On-device rules · Scripted student typing → Copied into the demo chat`); `Dramatised demo` top-right; cursor parked. |
| `media/frames/walkthrough/1fps-0041.png` | 00:40 | **OK** | Kai dramatised chat settled hold: `"honestly I'm so done lol"`, sent `"eh sounds damn heavy lah. still awake? want to vent or just sit on call?"`, reply `"actually yeah, can call for 10 mins?"` with in-app `dramatised` badge, `that was all you`, `start over`. Cursor parked; labels exact. *(Opening bubble note in Issue #4.)* |
| `media/frames/walkthrough/1fps-0049.png` | 00:48 | **OK** | Mei coach settled hold: `"poor thing, we'll take your slides"` highlighted, `offer choice, not pity` card (`×` dismiss), `edit my reply`, balance beam tipped to `pity`. `Dramatised demo` top-right; `On-device rules · Let your teammate choose` lower-left; cursor parked. |
| `media/frames/walkthrough/1fps-0057.png` | 00:56 | **OK** | Mei rewrite settled hold: `"still keen on Part B or want to split?"`, lime `copy reply`, level beam with happy Nib, `← equal teammate →`, `you left the choice with them`. `Dramatised demo` top-right; `On-device rules · Scripted student typing → Equal teammate` lower-left; cursor parked. |
| `media/frames/walkthrough/1fps-0065.png` | 01:04 | **ISSUE** | Practice coach mid-highlight (~64.5 s): `"poor thing, we do your part"` highlighted with Nib peeking at box edge, lower-left `Scripted practice · Fictional chats`, cursor parked — top-right `all chats` crowded ~8–10 px above `Dramatised demo`, tiny `poly FYP groupmate` header, and no in-app `fictional` badge. *(See Issues #2 & #3.)* |
| `media/frames/walkthrough/1fps-0073.png` | 01:12 | **ISSUE** | Practice manual typing in progress (`"still keen \|"`), beam still tipped to `pity`, lower-left `Scripted practice · Try again in your own words`, cursor parked — top-right `all chats` crowded ~8–10 px above `Dramatised demo` and no in-app `fictional` badge. *(See Issues #2 & #3.)* |
| `media/frames/walkthrough/1fps-0081.png` | 01:20 | **ISSUE** | Practice final hold (`"still keen on Part B or want to split?"`, level beam, `← equal teammate →`, `you left the choice with them`, lime `next chat`, cursor parked) — same top-right `all chats` crowding against `Dramatised demo` and no in-app `fictional` badge. *(See Issues #2 & #3.)* |

---

## Ranked issues & concrete fixes

### 1. [HIGH] Overlapping lower-left callout pills at segment crossfades (and inclusive boundary frames)
- **Observed in:** `scene-0009.png` (42.03 s) — `On-device rules · Let your teammate choose` stacks on top of `On-device rules · Scripted student typing → Copied into the demo chat`, leaving `"ppied into the demo chat"` visibly protruding out the right side for 6 frames (`42.00–42.20 s`). The exact same config bug also overlaps `02-mei`'s final callout with `03-practice`'s first callout across `57.00–57.20 s` (6 frames, between `1fps-0057` and `1fps-0058`).
- **Root cause:**
  1. `scripts/media/shots.json` sets segment-ending callout `end` values 0.2 s past `durationSec` to cover the tail pad (`"end": 42.2` on `01-safety-kai` at line 297; `"end": 15.2` on `02-mei` at line 344; also `"end": 20.2` on demo `02-kai` at line 112), while the next segment's first callout starts at `start: 0.0` (global `42.0` / `57.0`).
  2. `scripts/media/compose.mjs` lines 616 & 633 emit `enable='between(t,start,end)'`, which is inclusive at both endpoints (`start <= t <= end`), so even touching intervals (`end: 42.0` and `start: 42.0`, or `end: 65.0` and `start: 65.0`) draw both pills on the exact boundary frame.
- **Concrete fix (`scripts/media/shots.json` + `scripts/media/compose.mjs`):**
  1. In `scripts/media/shots.json`, clamp each segment's final callout `end` to its nominal `durationSec`:
     - Line 297 (`walkthrough / 01-safety-kai`): `"end": 42.2` → `"end": 42.0`
     - Line 344 (`walkthrough / 02-mei`): `"end": 15.2` → `"end": 15.0`
     - (And for consistency on demo, line 112: `"end": 20.2` → `"end": 20.0`.)
  2. In `scripts/media/compose.mjs`:
     - Line 539: clamp `gEnd` to each segment's nominal end (`Math.min(seg.globalStartSec + seg.spec.durationSec, seg.globalStartSec + c.end)`), and
     - Lines 616 & 633: switch callout enable expressions from inclusive `between(t,start,end)` to half-open `gte(t,${p.start.toFixed(3)})*lt(t,${p.end.toFixed(3)})` (keeping `lte` only when `p.end >= totalDurationSec`), guaranteeing at most one lower-left callout pill on every frame.

### 2. [MEDIUM] Practice `all chats` link crowds the `Dramatised demo` pill + tiny `.pr-ctx` header on coach step
- **Observed in:** `scene-0016.png`, `1fps-0065.png`, `scene-0017.png`, `scene-0018.png`, `1fps-0073.png`, `scene-0019.png`, `1fps-0081.png` (all 7 frames of the two-column Practice coach and retry steps, `63–82 s`).
- **Details:**
  - On the narrow scenario step (`scene-0014`, `scene-0015`), `.pr-top` is constrained to `max-width: 760px`, giving `all chats` ~250 px of horizontal clearance from `Dramatised demo`.
  - On the wide coach (`.pr-coach-top`) and retry (`[data-step='retry'] > .pr-top`) steps, `.pr-top` spans the full wide grid, placing `all chats` at `x ≈ 1610–1690, y ≈ 36–56` — just ~8–10 px directly above the burned-in `Dramatised demo` pill (`insetTop: 64, insetRight: 64`, `x ≈ 1575–1856, y = 64–120`).
  - Additionally, on the coach step (`scene-0016`, `1fps-0065`, `scene-0017`), `poly FYP groupmate` drops to ~14 px because `src/styles/stage.css:1147` scopes `.stage-wide .phone-stage .practice .pr-ctx { font-size: 22px; }` to `.practice`, whereas `src/screens/PracticeScreen.tsx:971` mounts `.pr-coach-shell` without `.practice`.
- **Concrete fix (app CSS — preferred because `SHOTLIST.md` locks `Dramatised demo` at 64 px top/right):**
  1. In `src/styles/practice.css` (`.stage-wide .phone-stage .pr-coach-top` around line 136 and `.stage-wide .phone-stage .screen.practice[data-step='retry'] > .pr-top` around line 620), either constrain the header's right edge out of the top-right safe area (e.g. `padding-right: 340px` or `max-width: 1120px; margin-inline: auto;` aligned with the central column), OR align `all chats` beside `< back` on the left in `.stage-wide` so the top-right corner stays completely clear for the `Dramatised demo` pill.
  2. In `src/styles/stage.css:1147`, add `.stage-wide .phone-stage .pr-coach-shell .pr-ctx` alongside `.stage-wide .phone-stage .practice .pr-ctx` so `poly FYP groupmate` stays `22px` across all practice steps.

### 3. [LOW] In-app `"fictional"` badge absent on Practice coach and retry sub-screens
- **Observed in:** `scene-0016.png`, `1fps-0065.png`, `scene-0017.png` (show `scripted practice` in-app, no `fictional` badge) and `scene-0018.png`, `1fps-0073.png`, `scene-0019.png`, `1fps-0081.png` (show only `poly FYP groupmate` in-app; `Scripted practice · …` is only in the burned-in callout). By contrast, `scene-0014.png` and `scene-0015.png` clearly show the in-app `fictional` badge inside Mei's bubble.
- **Concrete fix (app UI, only if the in-app `fictional` badge is required on every practice sub-screen rather than just the fictional chat bubble):**
  - In `src/screens/PracticeScreen.tsx` (lines 977 & 1032), render `<span className="pr-pill" data-testid="practice-fictional-pill">fictional</span>` next to `<span className="pr-ctx">{scenario.title}</span>` in both the `step === 'coach'` and `step === 'retry'` `.pr-top` bars.

### 4. [INFO / LOW] Opening bubble in Kai's dramatised chat omits per-bubble `dramatised` tag
- **Observed in:** `scene-0007.png`, `scene-0008.png`, `1fps-0041.png`. The chat header clearly displays `dramatised chat` and Kai's reply bubble (`"actually yeah, can call for 10 mins?"`) carries the in-app `dramatised` label (`SentScreen.tsx:139`), while the opening incoming bubble (`"honestly I'm so done lol"`, `SentScreen.tsx:115-118`) does not carry a per-bubble `dramatised` tag.
- **Concrete fix (app UI, only if interpreting `SHOTLIST.md` "inside each incoming chat bubble" strictly for the opening bubble too):**
  - In `src/screens/SentScreen.tsx:115-118`, add `<span className="bubble-drama">dramatised</span>` inside the opening `.bubble.them` div (matching lines 139–141).

---

## Verified passing invariants (all 30 frames)

- **Full-frame 1920×1080:** Every frame is native 1920×1080 with zero zoom, crop, pan, or Ken Burns.
- **Top-right `Dramatised demo` pill:** Present, legible, and high-contrast on 30/30 frames.
- **Crisis Bridge (`scene-0001`, `1fps-0009`, `1fps-0017`):** Shows `Danger now? Call 995 first.` first, trusted-adult guidance, and all four contacts (`SOS 1767`, `SOS CareText 9151 1767`, `mindline 1771`, `mindline +65 6669 1771`) fully legible on the calm palette.
- **Fonts & rendering:** Titan One + Fredoka rendered cleanly on 30/30 frames (no font swap, no FOUT, no magenta sync square, no debug artefacts, cursor cleanly parked during holds).
- **No generated replies / exact handoff:** `Ctrl+.` edits (`1fps-0033`, `1fps-0057`) carry `Scripted student typing`; `your words, not mine` is shown on Kai's coach card (`scene-0005`); handoff shows `copy reply` → prefilled dramatised chat → `send in demo` (`scene-0007`, `1fps-0041`) with no "Copy to WhatsApp"; practice retry (`1fps-0073`, `scene-0019`, `1fps-0081`) is manually typed in `in your words`.
