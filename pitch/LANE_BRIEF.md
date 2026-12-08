You are building ONE complete variant of a pitch deck for Hi-Lite v2 (Youth Impact Hack 2026, Mental Health track, Singapore; 5-minute pitch). Other lanes build other directions from the same spine. Work ONLY in your folder `PITCH/vN` (given below). Do not edit app code, other lanes' folders, pitch/BRIEF.md or pitch/shared. Do not git commit. Never open windows on the user's machine; render headlessly.

SKILL = /Users/speedpowermac/.claude/skills/pitch-deck
PROJECT = /Users/speedpowermac/Documents/projects/CODE_MAIN/personal/hi-lite
PITCH = PROJECT/pitch

## Read first (in this order)
1. SKILL/references/taste.md: the rules. Not suggestions; each one cost the user a feedback round.
2. SKILL/references/golden.md and every image in SKILL/references/golden/: the bar for craft. Do not copy their look: a deck that looks like tftf (or Prompt Fu) with new colours has failed.
3. SKILL/references/look.md: absorbing the product, families, packs, tiny details, effects menu.
4. PITCH/BRIEF.md: optimisation target, ethos, golden demo run, claims inventory, spine (fixed headlines), world bible, YOUR row of the diversity matrix, shared assets. Copy comes from here only. Never invent a number, quote, user or partner.
5. SKILL/assets/packs/CONTRACT.md and the pack folders (reveals/ scenes/ stories/ carry/): parts you may install and then make your own. The `balance` story and `point-field` / `pan` carry packs are relevant to some lanes.
6. Look at the real app screens in PITCH/shared/screens/ (open several images) and Nib art in PITCH/shared/art/.

## What your deck must have
- Slides 0–11 + appendix exactly per the BRIEF spine (00 intro reveal, 01..11, then appendix as the last slide). Headlines are the BRIEF's words verbatim. If you think a headline fails in your layout, keep it and say so in your return note.
- Its own reveal, born from your world and Hi-Lite (never the stock `tile-draw`).
- An arrival micro-story on every spoken slide that shows its claim (≤ 1.5 s, readable on frame one, then rest). No in-slide clicks.
- Ambient life on one clock (`Deck.clock`), at the edge of attention.
- Your carry device across slides.
- Your own type, components and layout from your row; the content rules in taste.md stay fixed.
- Every app screen in a real `.phone` frame (9:19.5, bezel, Dynamic Island). Use the real screens from PITCH/shared/screens (copy what you use into your src/assets/; you may crop to the region that carries the claim, but keep them inside phone frames).
- The deck field must never be cream/white/paper and must never be the app's own backgrounds (cream #fff7ec, navy lock screen #241f48, bridge grey #e6e5ea), so the demo doesn't melt into the slides.
- A small "Dramatised demo" qualifier (≥ 22 px, quiet) on slides 1, 4 and 5 (fictional scenes). The incoming reply on screen 07 already carries "Dramatised" beside the bubble: keep it visible if you show that screen.
- Slide 6 (crisis) is still and calm: Nib capped grey, no playful motion, numbers readable at 8 m: 995 · SOS 1767 · mindline 1771. Never 6389 2222.
- Close: big QR (≥ 420 px) to https://hi-lite.54-251-104-130.sslip.io/ (generate it as SVG locally, e.g. `npx -y qrcode` into a scratch folder or a small node script with the `qrcode` package installed under your folder's tools/; no network requests from the deck).
- Speaker notes `<aside class="notes">` with `<b>Say</b>` lines on every spoken slide. The whole spoken path must fit 4:45 (~620 words total, ~55 words per slide). Notes may carry the caveats (estimate, proposed partners, untested cue, HAILEY offered rewrites, BtL as cited).
- Appendix tiles per the BRIEF (1–9, 0), each: one small diagram or table, at most three short lines, the source.
- `DETAILS.md` in your folder: at least 15 tiny considered details (slide · detail · why it fits Hi-Lite).
- Fonts: Titan One + Fredoka woff2 are in PITCH/shared/fonts (copy into src/assets/fonts and declare @font-face in theme.css). Any extra OFL/Apache font: `npm i --prefix <your folder>/tools @fontsource/<name>` and copy the woff2; never a network link.
- PDF size: keep out/deck.pdf ≤ 5 MB if you can (≤ 20 MB hard cap). Rasterise heavy filtered SVG scenes to JPG for print if needed.

## Build
- Scaffold: `node SKILL/scripts/new-deck.mjs PITCH/vN --title "Hi-Lite" --bare`, then replace `00-intro.html` with your reveal (`node SKILL/scripts/use-pack.mjs reveals/<x> PITCH/vN --as 0 --force --word hi-lite` or your own).
- Write `src/theme.css` (journey fields, accent, fonts) and one `src/slides/NN-name.html` per spine slide (engine examples: SKILL/assets/engine/src/slides/). Deck-wide code in src/lib/.
- Run commands from PROJECT (playwright-core and Chrome resolve there): `cd PROJECT && node SKILL/scripts/build.mjs pitch/vN` and `node SKILL/scripts/export.mjs pitch/vN`.

## Before you return
1. `export.mjs` passes with no problems. Fix every lint line or justify it in one sentence. Domain strings the lint flags on purpose go in `src/deck.json` "lintAllow"; never reword real claims to dodge the lint.
2. Read `out/sheet.png` and a few `out/NN.png`. Check against taste.md: headline-only story makes sense; no labels or chrome; no white/cream fields; one continuous colour journey; every phone framed; nothing under 22 px; no 3-line runs; marker 1–3 times; each slide one dominant visual; slide 1 tension felt and two-sided; numbers legible.
3. Run `export.mjs pitch/vN --motion` and read a few `out/motion/NN-a.png` / `NN-b.png` pairs: the arrival story readable at 0.3 s and finished at 1.6 s.
4. If you invented a reusable reveal, scene, story or carry device, save a copy in SKILL/assets/packs/<kind>/<name>/ in the CONTRACT.md format with product specifics as params.
5. Return (final message): folder path, out/sheet.png path, PDF size, one paragraph on the direction, the five details you're proudest of, and any copy you could not fit within the rules. Aim to return within about 45 minutes; a finished, lint-clean deck beats a perfect half-deck.
