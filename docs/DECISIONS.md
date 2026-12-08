# Decisions

## D1 · Delivery platform: phone web app (PWA), Vite + React + TS
2026-12-08 20:10 SGT

**Pick:** an installable phone web app. On a phone it fills the screen. On a laptop or projector it sits in a phone frame on a cream stage, scaled to the screen height, so the room can read the draft and the highlight.

**Why:**
- The wow is visual and happens *inside your own draft*: a highlighter squeaks under "don't stress bro". That needs a text box, a mascot and motion. A phone screen is where SG youths are when the 1:14 am text arrives.
- Honest about real use: open a link or home-screen icon, no install, no login, no account. Works on any school phone. A keyboard drawer is the real future form factor; we say so and don't fake it.
- One codebase gives the projector demo, the 1080p video (phone frame centred in a 1920×1080 stage, no zoom) and a link judges can open on their own phones.

**Rejected:**
- Mac desktop pet (Electron/Tauri): charming, but youths don't reply to friends on a laptop at 1 am. Wrong device for the story.
- Telegram bot: can't highlight inside a draft, and it invites pasting the friend's message, which we promise never enters the app.
- Combination: no time to do two surfaces well tonight.

## D2 · Visual language from Prompt Fu
Thick ink outlines (#2b2350), solid offset "chunky" shadows (no blur), cream page, Titan One for the few display words, Fredoka for UI. Highlighter yellow-green is the only loud colour. No gradients, glass, emoji or badges. Safety screens: grey, still mascot with its cap on, no motion.

## D3 · v2 platform: same phone web app (PWA), projector stage, no second surface
2026-12-08 21:40 SGT

**Pick:** keep D1. v2 ships as one installable phone web app, deployed at an HTTPS link. On a phone it fills the screen. On a laptop or projector it sits in a phone frame on the cream stage, scaled to the screen height.

**Why for v2:**
- Both wow beats (the squeak under "don't stress bro", the Balance Beam tipping to Pity and snapping level) happen inside the helper's own draft. That needs a text box, a mascot and motion at readable size. A projector reads a framed phone; a video at 1920×1080 shows the full phone with no zoom.
- Honest everyday use: SG youths reply to friends on their phones. A link or home-screen icon, no install, no login. The on-device rules story ("their text stays out") is true in a browser: everyday coaching never leaves the page; only fictional practice calls the cloud.
- The crisis bridge must work instantly and offline after first load. A PWA can cache it.

**Rejected:**
- Telegram bot: can't highlight inside a draft, and invites pasting the friend's chat, which breaks "their text stays out".
- Mac desk pet: wrong device for a 1 am reply.
- Combination: one surface done well beats two done thin. A keyboard extension is the honest future form; we say so in the pitch, we don't fake it.

## D4 · v2 keeps v1 code where it serves the SPEC
Keep: Vite/React/TS shell, PhoneFrame, Mascot SVG (extend poses: sigh, tilt), InkText squeak, safety.ts (two-beat gate + paste blocker), sound.ts, OpenAI server adapter, shots harness, secrets check. Change: chips (heavy · opened · numb · family, ⚠ first), coach screen gains the Balance Beam, support sheet becomes the helper-first crisis bridge, everyday coaching is on-device rules only, cloud model only for fictional practice (strict `{span, zone, moveId}`), content-free copy event. Drop: ghosting/exam chips, live cloud coaching of real drafts.

## D5 · Visual: Prompt Fu feel over the wireframe's monochrome
The audited wireframe sets layout and copy. Style follows Prompt Fu (golden reference): cream, ink-navy outlines, chunky offset shadows, Titan One + Fredoka, one loud lime. Warm and calm; still and grey on the bridge.

## D6 · Stage mode for projector and video (R3)
2026-12-08 22:20 SGT. Sol (5/10 projector) and Astra both flag that the phone frame uses ~21% of a 1080p frame. Pick: keep the phone frame as the honest default and for "it's on your phone" shots; add a wide **stage mode** at ≥1200 px (and `?stage=1`) that drops the bezel for a centred ~1080 px canvas, two columns on coach/rewrite/sent, key quotes 42–46 px, cue titles 44 px, labels ≥24 px. CSS-only over the R2 DOM, so it lands in R3 after R2 settles the markup. Video uses stage mode for the wow beats, no zoom.

## D7 · Local-first loop (user directive, 21:58 SGT)
Audits, judges, screenshots and fixes run against a local preview (`npm run build && npx vite preview --port 5181`, or `npm run dev`), not the live server. Deploy with `deploy/deploy.sh` only at milestones: every 2–3 green rounds and once before media (~06:30). After the final build: one UAT pass on the live URL (full flow, bridge, live AI, phone + desktop), logged in docs/LOOP.md. Media is recorded from local or live, whichever is crisper, matching the final build.
