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
