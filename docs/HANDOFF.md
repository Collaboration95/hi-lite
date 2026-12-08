# Hi-Lite v2 handoff

Status: DRAFT (03:45 SGT, 9 Dec). This draft gets finalised after the 06:30 release deploy, the live UAT and the final media renders.

## Submission checklist (deadline 12:00 SGT, Wed 9 Dec)

| Deliverable | Where | Status |
|---|---|---|
| Slide deck (PDF) | `media/deck.pdf` (slides session, `pitch/`) | Final from the slides session at 09:30 |
| Presentation video, ≤5 min | `media/hi-lite-presentation.mp4` (+ `media/hi-lite-presentation.srt`) | Final render after 09:30 |
| Product demo video, 45 s | `media/hi-lite-demo.mp4` | Final render after the 06:30 deploy |
| Walkthrough video, 82 s | `media/hi-lite-walkthrough.mp4` | Final render after the 06:30 deploy |
| Live app | https://hi-lite.54-251-104-130.sslip.io/ | Live |
| Team particulars + organiser form | Organiser form | **User** |
| Team name in the pitch opener | `pitch/script.txt` line 5 `[team name]` | **User**. Then the VO gets regenerated with `node scripts/media/pres/vo.mjs` (or `--team-name "…"`) |

## Open items only the user can close

1. **Team name** for the pitch opener (script, deck and VO).
2. **Real student quotes.** The judges cap "Needs" at about 8.1 without 5–6 genuine local student quotes. Never fabricate them.
3. **Organiser form** and team particulars.
4. **After the hackathon.** The unused old instance `yih-hi-lite` (47.128.152.13) can be deleted. Touch only resources named `yih-hi-lite*`.

## Live URL and deploy

- **Live:** https://hi-lite.54-251-104-130.sslip.io/ runs on the shared Lightsail host `yih-care-label` (static IP 54.251.104.130), port 3003, systemd unit `yih-hi-lite`, behind Caddy.
- **Deploy:** run `deploy/deploy.sh <git-ref>` (usually `main`). The host is shared with other apps, so deploy only through this script. See `deploy/README.md` and `deploy/RESOURCES.md`.
- **Release flow:**
  1. Run `bash scripts/check-secrets.sh`.
  2. Run `git push origin v2:main && git branch -f main v2`.
  3. Run `deploy/deploy.sh main`.
  4. Live-check `/`, `/card.html` and `POST /api/llm`.

## Run locally

```sh
npm install
npm run dev                  # http://localhost:5181
npm run build && npx vite preview --port 5181 --strictPort --host 127.0.0.1   # production preview (SW + /api/llm)
npm test                     # 562 tests
npm run shots                # headless screenshots + flow assertions
bash scripts/check-secrets.sh
```

- **Live practice:** needs `OPENAI_API_KEY` in the gitignored `.env.local` (chmod 600). Without a key, scripted practice still works.
- **Useful flags:**
  - `?demo=1`: scripted storyboard.
  - `?clean=1`: hides the demo tag.
  - `?stage=1`: wide projector layout.
  - `?screen=lock|situation|draft|coach|rewrite|sent|practice`: jumps to a screen.
  - `?chip=opened`: goes straight to the draft for that situation.
  - `?practice=1`, `?bridge=1`, `?frame=1`.
  - `Ctrl+.` types the storyboard reply.

## Media pipeline

- **Shot list:** `media/SHOTLIST.md` (locked, with v1-review amendments). The shot data lives in `scripts/media/shots.json`.
- **App videos:** with the production preview on :5181, run `npm run media:all`. That records with Playwright at 1920×1080, captures Web Audio, composes with ffmpeg and normalises to −16 LUFS. Outputs go to `media/raw/demo.mp4` and `media/raw/walkthrough.mp4`.
- **Presentation:**
  1. `node scripts/media/pres/vo.mjs` builds the ElevenLabs voice "River" clips, cached per slide. `ELEVENLABS_API_KEY` is read from `.env.local` and never printed.
  2. `node scripts/media/pres/render.mjs --with-demo --demo-path media/raw/demo.mp4 --demo-start 4 --demo-end 34 --fade-frames 0` builds the video. A 5:00 guard drops the demo splice if the video runs over, and soft English subtitles plus an `.srt` are included.
- **Frame audit:** `bash scripts/media/frames.sh <video> <name>` (scene > 0.02 plus 1 fps) writes to `media/frames/` (gitignored).
- **Rules:** no zoom, crop, pan or Ken Burns. "Dramatised demo" labels throughout. The music bed is generated locally (credited in `scripts/media/CREDITS.md`). Each file must be ≤50 MB.

## Score history

| Round | Judges (5-persona panel) | PS fit | Sol projector / video | Astra |
|---|---|---|---|---|
| R1 | 7.51 | 8.40 | 5 / – | 6 |
| R3 | – | – | 7 / 6 | 7 |
| R4 | – | – | 8 / 7 | 7 |
| R6 | 8.19 | 8.86 | 8 / 8.5 | 6 |
| R7 | – | – | 8.7 / 9.0 | 6 |
| R8 | 8.48 | 9.06 | 9.0 / 9.2 | 7 |
| R9 | – | – | video frame audit 8.6 | a11y 6.5 · Lighthouse 100/100/100 |
| R10 | 8.63 | 9.20 | – | 7.5 |
| Video drafts v1 | – | – | demo 8.5 · walkthrough 8.8 · presentation 7.5 | demo/walkthrough revise · presentation hold → fixed |
| R11 | _pending_ | _pending_ | – | _pending_ |

Details are in `docs/EVAL.md` and `docs/audits/`.

## Problem statement → outcome mapping

| PS outcome | How Hi-Lite delivers it | Where |
|---|---|---|
| 1. From awareness to concrete, respectful action | It coaches the actual reply a young person is about to send. It gives one highlighted phrase and one listening move, and it never writes the reply, so the action stays theirs. | Draft → Coach → Rewrite; `src/coach.ts`, `src/moves.ts` |
| 2. Inclusive spaces where peers with mental-health challenges feel accepted | The Balance Beam (Avoid ← Equal teammate → Pity) catches pity and sidelining when a peer opens up, and it rewards offering choice and keeping them in. | "they opened up" flow; `src/components/Beam.tsx` |
| 3. Help-seeking as strength | A helper-first crisis bridge is reachable from every screen: 995 first, then SOS 1767, SOS CareText WhatsApp 9151 1767, mindline 1771 and mindline WhatsApp +65 6669 1771. It also covers bringing in a trusted adult, refusing secrecy, and asking directly. A deterministic on-device safety gate runs before any coaching. | `src/components/CrisisBridge.tsx`, `src/safety.ts` |
| Everyday experience, not a campaign | It's a 1 am reply moment on the phone, plus fictional practice chats and the printable Marker & Beam table game for peer-supporter workshops. | `?practice=1`, `/card.html` |
| Barriers: stigma, uncertainty, social norms | Singlish-aware rules name the minimisers ("don't emo", "at least…", "others have it worse"), and practice builds confidence without real-world stakes. | `src/coach.ts`, `src/practice.ts` |

## Known issues and limits

- Everyday coaching is rule-based on the device, so unusual phrasings can get a generic cue. Clear crisis phrasings always go to the bridge first; the gate's test suite covers first and third person, idioms and false positives.
- Live practice uses OpenAI behind `/api/llm`, rate-limited to 20 requests per minute per IP and 300 per minute overall. If the AI fails, practice falls back to scripted rules.
- Not validated with young people or practitioners yet. The pilot in the deck is *proposed*.
- Final R11 findings: _pending_.

## Shared-checkout etiquette (for any session continuing here)

- The slides session owns `pitch/` and `media/deck.pdf`. The ops session owns `deploy/`.
- Never `git add -A`, `git commit -a` or `git checkout <branch>` here. Stage explicit paths, or use `git commit -- <paths>`.
- The heartbeat scheduled task `9ad00bd5-1ae6-469a-a018-659d16cca781` gets paused when this file is final.
