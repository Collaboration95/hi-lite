# Frame Audit — `media/raw/demo.mp4` (Product Demo, 45 s)

- **Source:** `media/raw/demo.mp4` (`1920×1080`, `30 fps`, `45.000 s`) vs `media/SHOTLIST.md` (§1 & Rules for every video)
- **Frames audited:** 25 (`13` scene-change frames + `12` 1-fps samples from `media/frames/demo-audit-list.txt`)
- **Totals:** **3 OK / 22 ISSUE**
- **Global checks that passed on all 25 frames:**
  - Full `1920×1080` framing on every frame (no zoom, crop, pan, or Ken Burns).
  - Top-right **`Dramatised demo`** pill present, legible, and consistently positioned on all 25 frames.
  - Fonts (`Titan One` + `Fredoka`) settled from frame 1 (no font swap).
  - No clipped text on any settled frame; lower-left callout clears `< back` and `talk to a person now`.
  - Nothing writes a reply for the user (`your reply only. leave their message out.`, `your words, not mine`, `that was all you`, `Copy reply → prefilled dramatised chat → Send in demo`, no `"Copy to WhatsApp"`).
  - Dramatised friend replies (`"actually yeah, can call for 10 mins?"` and `"ok can, I keep Part B"`) both carry the in-app **`dramatised`** label.
  - Safety and privacy copy (`talk to a person now`, `could it mean more? you can ask directly.`, `only the time is saved, never your text.`) accurate wherever shown.

> **Key takeaway:** App rendering and timing are mostly clean; **21 of the 22 failing frames** stem from stale lower-left callout strings/windows in `scripts/media/shots.json` that do not match the locked `media/SHOTLIST.md` §1 callout table.

---

## Frame-by-Frame Audit Table

*Timestamps: `scene-*.png` timestamps are exact FFmpeg `pts_time` from `select='gt(scene,0.02)'`; `1fps-NNNN.png` corresponds to second `NNNN-1` (sampled at `~N+0.5 s` by FFmpeg `fps=1`).*

| Frame | Time | Verdict | Note |
|---|---|---|---|
| `media/frames/demo/scene-0001.png` | `04.03 s` | **ISSUE** | Mid-crossfade (`01-lock` → `02-kai`): dark lock screen and cream draft text overlap/collide; `On-device rules` pill pops in at 100% opacity while lock screen (`00–04`, label-only) is still ~83% visible. |
| `media/frames/demo/scene-0002.png` | `07.03 s` | **ISSUE** | Wrong lower-left callout: `On-device rules` instead of `On-device rules · Nib marks one phrase` (`07–15`). App state matches Check draft click; click cursor/ring briefly over empty space (`+33 ms` post-click). |
| `media/frames/demo/scene-0003.png` | `09.13 s` | **ISSUE** | Wrong lower-left callout: `On-device rules` instead of `On-device rules · Nib marks one phrase` (`07–15`). Card snap (`name the weight`, dismiss `×`, `your words, not mine`, `edit my reply`) mid-fade-in (`+70 ms`) is otherwise clean. |
| `media/frames/demo/scene-0004.png` | `15.00 s` | **ISSUE** | Wrong lower-left callout: `On-device rules` instead of `On-device rules · Scripted student typing` (`shots.json` delays switch until `15.20 s` instead of `15.00 s`). Rewrite screen + prefilled Kai draft OK. |
| `media/frames/demo/scene-0005.png` | `20.43 s` | **ISSUE** | Wrong lower-left callout: `On-device rules` instead of `Dramatised reply` (`20–24`). Prefilled Kai composer + `send in demo` handoff OK. Initial incoming bubble relies on `dramatised chat` header rather than an in-bubble `dramatised` tag. |
| `media/frames/demo/scene-0006.png` | `21.00 s` | **ISSUE** | Wrong lower-left callout (`On-device rules` instead of `Dramatised reply`), plus 1-frame empty-middle flash on `Send in demo` click: `.sent-composer` unmounts while `.bubble.me` starts `@keyframes rise` at `opacity: 0`. |
| `media/frames/demo/scene-0007.png` | `24.03 s` | **ISSUE** | Mid-crossfade (`02-kai` → `03-mei`): Kai's chat bubbles collide directly over Situation's `what happened?`, `I'm worried they may be unsafe`, and chips; wrong callout (`On-device rules` spills to `24.20 s`, then leaves a `24.20–24.35 s` blank gap); Situation gets only `~0.15 s` clean visibility before `24.35 s` click. (Kai's reply bubble does carry in-app `dramatised`.) |
| `media/frames/demo/scene-0008.png` | `24.40 s` | **ISSUE** | Wrong lower-left callout: `On-device rules` instead of `On-device rules · Let your teammate choose` (`24–29`). Mei's draft (`poor thing, we'll take your slides`) matches; Nib mid-fade-in (`+50 ms`) and click cursor still near former chip spot. |
| `media/frames/demo/scene-0009.png` | `24.87 s` | **ISSUE** | Wrong lower-left callout: `On-device rules` instead of `On-device rules · Let your teammate choose` (`24–29`). App state matches Mei Check draft click (`+17 ms`, initial level beam before tilt). |
| `media/frames/demo/scene-0010.png` | `27.03 s` | **ISSUE** | Wrong lower-left callout: `On-device rules` instead of `On-device rules · Let your teammate choose` (`24–29`). App state matches `pity` beam + `offer choice, not pity` card landing (`+13 ms` mid-fade-in). |
| `media/frames/demo/scene-0011.png` | `29.00 s` | **ISSUE** | Wrong lower-left callout: `On-device rules` instead of `On-device rules · Scripted student typing` (`shots.json` delays switch until `29.20 s` instead of `29.00 s`). Click cursor dot momentarily covers `"on"` in `save copy times on this device`. |
| `media/frames/demo/scene-0012.png` | `36.43 s` | **ISSUE** | Wrong lower-left callout: `On-device rules` instead of `Dramatised reply` (`36–45`). Prefilled Mei composer (`still keen on Part B or want to split?`) + `send in demo` handoff OK; initial incoming bubble relies on `dramatised chat` header. |
| `media/frames/demo/scene-0013.png` | `37.00 s` | **ISSUE** | Wrong lower-left callout (`On-device rules` instead of `Dramatised reply`), plus 1-frame empty-middle flash on `Send in demo` click (`.sent-composer` unmounts while `.bubble.me` starts at `opacity: 0`, same as `scene-0006.png`). |
| `media/frames/demo/1fps-0001.png` | `00 s` | **OK** | Clean `00–04` Kai lock screen (`sunday / 1:14`, `dramatised demo`, `honestly I'm so done lol`, `help me reply`, `talk to a person now`), `Dramatised demo` top-right only, no lower-left callout, full 1920×1080. *(Minor note: resting cursor dot sits on dark right margin despite zero clicks in `01-lock`.)* |
| `media/frames/demo/1fps-0005.png` | `04 s` | **OK** | Clean `04–07` Kai prefilled draft (`don't stress bro, sleep early can already`), `Dramatised demo` top-right, `On-device rules` lower-left, `could it mean more? you can ask directly.`, full 1920×1080, cursor in right margin. |
| `media/frames/demo/1fps-0009.png` | `08 s` | **ISSUE** | Wrong lower-left callout: `On-device rules` instead of `On-device rules · Nib marks one phrase` (`07–15`). Mid-sweep lime highlight behind `"don't st"` is clean with no flyer size-jump flash. |
| `media/frames/demo/1fps-0013.png` | `12 s` | **ISSUE** | Wrong lower-left callout: `On-device rules` instead of `On-device rules · Nib marks one phrase` (`07–15`). Settled `name the weight` card, dismiss `×`, `your words, not mine`, and `edit my reply` are clean. |
| `media/frames/demo/1fps-0017.png` | `16 s` | **OK** | Clean `15–20` Kai `Ctrl+.` scripted student typing (`eh sounds damn heavy lah. stil`), `Dramatised demo` top-right, `On-device rules · Scripted student typing` lower-left, `copy reply` disabled while typing, privacy checkbox copy intact, full 1920×1080. |
| `media/frames/demo/1fps-0021.png` | `20 s` | **ISSUE** | Wrong lower-left callout: `On-device rules` instead of `Dramatised reply` (`20–24`). Prefilled Kai dramatised chat + `send in demo` clean; initial incoming bubble relies on `dramatised chat` header. |
| `media/frames/demo/1fps-0025.png` | `24 s` | **ISSUE** | Wrong lower-left callout: `On-device rules` instead of `On-device rules · Let your teammate choose` (`24–29`). Cursor dot remains parked mid-stage at `(x≈1155, y≈500)` between the `24.35 s` and `24.85 s` clicks. Mei draft text exact. |
| `media/frames/demo/1fps-0029.png` | `28 s` | **ISSUE** | Wrong lower-left callout: `On-device rules` instead of `On-device rules · Let your teammate choose` (`24–29`). Settled `offer choice, not pity` card, dismiss `×`, and tilted `pity` beam are clean. |
| `media/frames/demo/1fps-0033.png` | `32 s` | **ISSUE** | Wrong lower-left callout: reverted to `On-device rules` at `31.15 s` (`shots.json:177`), whereas SHOTLIST §1 specifies `On-device rules · Scripted student typing` for `29–36`. Settled `still keen on Part B or want to split?`, level `← equal teammate →` beam, and `you left the choice with them` are clean. |
| `media/frames/demo/1fps-0037.png` | `36 s` | **ISSUE** | Wrong lower-left callout: `On-device rules` instead of `Dramatised reply` (`36–45`). Prefilled Mei dramatised chat + `send in demo` clean; initial incoming bubble relies on `dramatised chat` header. |
| `media/frames/demo/1fps-0041.png` | `40 s` | **ISSUE** | Wrong lower-left callout: `On-device rules` instead of `Dramatised reply` (`36–45`). Settled Mei chat with `ok can, I keep Part B` carrying in-app `dramatised` label, `that was all you`, nodding Nib, and `start over` is clean. |
| `media/frames/demo/1fps-0045.png` | `44 s` | **ISSUE** | Wrong lower-left callout: `On-device rules` instead of `Dramatised reply` (`36–45`). Clean final hold on Mei's dramatised reply with in-app `dramatised` label. |

---

## Ranked Issues & Concrete Fixes

### 1. [P0 — Critical] Lower-left callouts in `scripts/media/shots.json` do not match `media/SHOTLIST.md` §1 (21/25 frames affected)
- **What's wrong:** `videos.demo.segments` in `scripts/media/shots.json` uses generic `"On-device rules"` across almost the entire clip, omits four locked beat callouts (`On-device rules · Nib marks one phrase`, `On-device rules · Let your teammate choose`, and both `Dramatised reply` beats), starts `Scripted student typing` 0.2 s late (`15.20 s` and `29.20 s`) and ends it early (`17.85 s` and `31.15 s`), spills `02-kai`'s last callout to `24.20 s` (`end: 20.2`), and leaves a `24.20–24.35 s` blank gap (`03-mei` starts at `0.35`).
- **Concrete fix (`scripts/media/shots.json`):** Replace `videos.demo.segments[1].callouts` (`02-kai`, global `04–24 s`) and `videos.demo.segments[2].callouts` (`03-mei`, global `24–45 s`) to match `media/SHOTLIST.md` §1 exactly:
  - In `02-kai` (`lines 97–116`):
    - `0.00–3.00`: `"On-device rules"`
    - `3.00–11.00`: `"On-device rules · Nib marks one phrase"`
    - `11.00–16.00`: `"On-device rules · Scripted student typing"`
    - `16.00–20.00`: `"Dramatised reply"`
  - In `03-mei` (`lines 168–187`):
    - `0.00–5.00`: `"On-device rules · Let your teammate choose"`
    - `5.00–12.00`: `"On-device rules · Scripted student typing"`
    - `12.00–21.00`: `"Dramatised reply"`
- **Related compositor guard (`scripts/media/compose.mjs:613–617` & `630–634`):** Change `enable='between(t,start,end)'` (inclusive on both ends, which double-draws adjacent callouts on exact integer-second frames like `t = 15.000`, `20.000`, `24.000`, `29.000`, `36.000` at 30 fps) to half-open `:enable='gte(t,${p.start.toFixed(3)})*lt(t,${p.end.toFixed(3)})'` (using `lte` only when `p.end >= totalDurationSec`).

### 2. [P1 — High] Crossfade double-exposure & callout pop-in at segment cuts (`scene-0001.png`, `scene-0007.png`) + starved Situation screen
- **What's wrong:**
  - At `t = 4.00–4.20 s` (`scene-0001.png`), the 6-frame `xfade` mixes dark purple `01-lock` with light cream `02-kai`, colliding text (`sleep early` over `dramatised demo`, draft box over `1:14`), while `02-kai`'s lower-left pill cuts in at 100% opacity at `4.00 s` over the still-opaque lock screen.
  - At `t = 24.00–24.20 s` (`scene-0007.png`), `02-kai`'s dramatised chat collides directly over `03-mei`'s Situation screen (`what happened?`, `I'm worried they may be unsafe`, chips). Because `03-mei` clicks `they opened up` at `0.35 s` (`24.35 s`), the Situation screen gets only `~0.15 s` (4–5 frames) of clean visibility after the crossfade ends.
- **Concrete fix (`scripts/media/shots.json` & `scripts/media/compose.mjs`):**
  1. Set `"crossfadeFrames": 0` for `videos.demo` in `scripts/media/shots.json:37` (and guard `compose.mjs:595–600` to use `concat=n=...:v=1:a=0` and `concat=n=...:v=0:a=1` when `crossfadeFrames === 0`). Hard cuts between distinct app screens eliminate all double-exposure text collisions and immediately restore the full `0.35 s` clean Situation view (or extend Situation to `0.60 s` before clicking `they opened up` if a slightly longer read is wanted, shifting `03-mei`'s `Check draft` by `+0.25 s` while keeping total duration `21.0 s`).
  2. If a crossfade is retained instead of hard cuts, delay the incoming segment's first callout in `compose.mjs` by `fadeSec` (`gStart = seg.globalStartSec + (c.start === 0 && segIdx > 0 ? fadeSec : c.start)`) so callouts never pop onto the outgoing lock screen or previous beat.

### 3. [P2 — Medium] 1-frame empty-middle flash when clicking `Send in demo` (`scene-0006.png`, `scene-0013.png`)
- **What's wrong:** On the exact click frame (`t = 21.00 s` and `t = 37.00 s`), `SentScreen.tsx:158` unmounts `.sent-composer` while `.bubble.me` starts `@keyframes rise` at `opacity: 0` (`src/styles.css:522, 560`). For one rendered frame, the user's message disappears completely, leaving an empty gap between the friend's opening bubble and the bottom Nib/`start over` bar.
- **Concrete fix (app polish — `src/styles.css:522, 560`):** Give `.bubble.me` its own entrance animation starting visible (e.g., `@keyframes sent-me-in { from { transform: translateY(8px) scale(0.985); opacity: 0.85; } to { transform: none; opacity: 1; } }`) so the outgoing bubble never flashes blank on the click frame.

### 4. [P2 — Medium] Stray cursor artefacts on zero-click segment and tight back-to-back clicks (`1fps-0001.png`, `1fps-0025.png`, `scene-0011.png`)
- **What's wrong:**
  - `1fps-0025.png` (`24 s`): After clicking `they opened up` at `24.35 s`, the cursor dot stays parked mid-stage at `(x≈1155, y≈500)` during the `0.50 s` gap before `Check draft` (`24.85 s`) because `scripts/media/record.mjs:654` only returns to margin when `gapToNext > 0.9`.
  - `scene-0011.png` (`29.00 s`): On the transition from Coach to Rewrite, the click cursor dot sits directly on top of `"on"` in `save copy times on this device` for `returnDelayMs` (`220 ms`).
  - `1fps-0001.png` (`00–04 s`): The resting cursor dot is rendered on `01-lock` even though `01-lock` has `"actions": []` (no pointer interaction).
- **Concrete fix (`scripts/media/record.mjs`):**
  1. Skip injecting/showing `#__hilite_cursor` when `(segment.actions || []).every((a) => a.type !== 'click' && a.type !== 'type')` so `01-lock` has zero cursor dot.
  2. Immediately start gliding the cursor back to the right margin (`returnDelayMs: 60` instead of `220`, or right after click on screen-changing buttons) so the dot doesn't linger over newly mounted Rewrite copy (`scene-0011.png`).
  3. On short gaps (`0.35 < gapToNext <= 0.9`, e.g. `24.35 → 24.85 s`), immediately begin a smooth glide toward the next target once it mounts (or park in margin) rather than freezing the cursor in blank mid-screen whitespace (`1fps-0025.png`).

### 5. [P3 — Low] Initial incoming chat bubble omits in-bubble `dramatised` tag (`scene-0005.png`, `1fps-0021.png`, `scene-0012.png`, `1fps-0037.png`, `1fps-0041.png`, `1fps-0045.png`)
- **What's wrong:** Both dramatised friend *replies* (`"actually yeah, can call for 10 mins?"` and `"ok can, I keep Part B"`) correctly show `<span className="bubble-drama">dramatised</span>` inside the bubble (`src/screens/SentScreen.tsx:139–141`). However, the *first* incoming bubble (`"honestly I'm so done lol"` / `"actually I've been seeing a psychiatrist"`, `SentScreen.tsx:115–118`) has no in-bubble `dramatised` tag—only the header reads `dramatised chat`. `media/SHOTLIST.md:12` states *"Keep the in-app **Dramatised** label inside each incoming chat bubble."*
- **Concrete fix (app, only if enforcing `SHOTLIST.md:12` literally on the opening bubble too):** Add `<span className="bubble-drama">dramatised</span>` inside `.bubble.them` at `src/screens/SentScreen.tsx:115–118`. Otherwise, confirm `dramatised chat` header + reply-bubble `dramatised` satisfies the rule as written.
