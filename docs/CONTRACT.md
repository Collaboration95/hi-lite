# Build contract v2 (all delegates)

Source of truth for the flow: `docs/brief/SPEC.md`. Storyboard and wow: `docs/brief/PACK.md` §2 and §4. Visual: `docs/brief/wireframe/preview.png` for layout, Prompt Fu for style (see Visual below). Shared types: `src/types.ts`. Copy, moves, situations, demo text and support numbers: `src/moves.ts`. Don't change either without the orchestrator.

## Flow
`lock` (demo only, 1:14 am notification) → `situation` → `draft` → `coach` → `rewrite` → `sent` (demo only). Crisis bridge is an overlay that opens from ⚠ on `situation`, from "talk to a person now" on every screen, and from a clear-risk gate on any draft. `practice` opens from `situation`.

- **situation:** first and biggest: "I'm worried they may be unsafe" (warning icon drawn in SVG, not emoji) → bridge. Then 4 chips: heavy text · they opened up · exhausted / numb · family / NS. Subline "their text stays out". Small "practice" link.
- **draft:** the helper types only their own reply. Pasted-quote blocker + safety gate before coaching. Heavy-text chips (heavy, numb, family) show `HEAVY_CUE` quietly under the box. Ambiguous risk → calm check-in line with the bridge button visible (never blocks).
- **coach (the wow):** caption "on-device rules" (small). Heavy chips: Nib sighs at the `sigh` span, then a marker squeak streaks lime under the `highlight` span, then Nib holds up ONE dismissible move card. No rewrite button anywhere. Opened chip: the Balance Beam (Avoid ← Equal teammate → Pity) tips to the result's `zone` with the highlight on the pity phrase; card shows the move ("offer choice, not pity"). CTA "write my reply".
- **rewrite:** "in your words" textarea, prefilled with the draft. Live on-device check as they type (debounced): Nib nods when `nod`; for opened, the beam levels to `equal` with a wooden clack. CTA "copy to whatsapp" (copies text, logs a content-free timestamp if consented).
- **sent (demo):** fictional WhatsApp-like chat: helper's rewrite bubble, then friend's reply "actually yeah, can call for 10 mins?" with a **Dramatised** pill directly beside it. "start over".
- **bridge:** grey, still, capped Nib. No motion, no jokes, no sound. Exact copy:
  - "You're not their counsellor. Bring in an adult *with* them."
  - "Danger now? Call 995 first." (995 is the first and most prominent button)
  - 1. "If you feel able, ask directly." + "You can get help even if you can't ask or they go quiet."
  - 2. "Stay in touch if safe. Don't promise secrecy:" + "“I care too much to keep this secret, so let's tell someone together.”"
  - 3. "If you think they might not be safe, bring in a trusted adult now, even if they say no."
  - Buttons: SOS 1767 · SOS CareText WhatsApp 9151 1767 · mindline 1771 (WhatsApp +65 6669 1771). Never 6389 2222.
  - Foot: "You don't have to carry this alone either."
- **practice:** 5 fictional SG scenarios (H2 Chem prelims, poly FYP groupmate disclosure, NS book-in Sunday, family clash, facilitated safety drill). Pick one → see the friend's fictional text → type a draft → cloud coach (live) or scripted fallback → same coach visuals. The safety drill walks to the bridge.

## Engine API (`src/engine.ts`, owned by the engine slice)
```ts
getFlags(): { demo: boolean; clean: boolean }
probeLive(): Promise<boolean>               // true when /api/llm answers (practice only)
classify(text): SafetyResult                // deterministic, runs before anything else
looksPasted(draft): boolean
coachDraft(situation, draft): CoachResult   // SYNC-safe: on-device rules only, source 'rules' (returns Promise for compat)
checkRewrite(situation, text): NodResult    // on-device rules only
practiceCoach(scenarioId, draft): Promise<CoachResult>  // cloud model via /api/llm, strict JSON {span, zone, moveId}; scripted fallback on any error/6 s timeout
logCopy(): void                             // content-free local timestamp, only if copyConsent() is true
copyConsent(): boolean; setCopyConsent(v: boolean): void
```
`/api/llm` request: `{ task: 'practice', scenarioId, draft }` → `{ span: string|null, zone: 'avoid'|'equal'|'pity'|null, moveId: MoveId }`. The server runs `classify` first and returns 422 on any risk. The model never writes a reply.

## URL flags
`?demo=1` scripted mode (prefilled demo text, lock screen, sent screen). `?clean=1` hides the "demo" tag. `?screen=<Screen>` jumps (with demo text). `?chip=opened` with `?screen=` selects the disclosure path. `?practice=1` opens practice. `?bridge=1` opens the bridge.

## data-testid contract
| testid | element |
|---|---|
| `screen-lock` `screen-situation` `screen-draft` `screen-coach` `screen-rewrite` `screen-sent` `screen-practice` | root of each screen |
| `talk-now` | "talk to a person now", on EVERY screen except the bridge |
| `unsafe` | the "I'm worried they may be unsafe" button |
| `bridge` / `bridge-close` | crisis bridge root / its back button |
| `open-hilite` | lock screen CTA |
| `chip-heavy` `chip-opened` `chip-numb` `chip-family` | situation chips |
| `practice-entry` | opens practice |
| `draft-input` / `check-draft` | draft textarea / submit |
| `hl-mark` | highlighted span (after the squeak) |
| `beam` | Balance Beam root; `data-zone` = avoid/equal/pity |
| `move-card` / `move-dismiss` | the one move card / its dismiss |
| `write-reply` | go to rewrite |
| `rewrite-input` / `nod` / `copy` | rewrite textarea / present once Nib nodded / copy button |
| `dramatised` | the Dramatised pill on the friend's reply |
| `start-over` | restart |
| `mascot` | Nib root; `data-pose` = `peek`/`ready`/`sigh`/`sweep`/`card`/`tilt`/`nod`/`capped` |
| `demo-tag` | corner "demo" tag (absent with `?clean=1`) |

## Visual (Prompt Fu feel, warm and calm)
Cream page `#fff8ec`, ink `#2b2350` thick outlines (2.5–3 px), solid offset "chunky" shadows (no blur), Titan One for the few display words, Fredoka for UI. Highlighter lime `#e4ff3a`-ish is the only loud colour. Nib: chunky lime felt-tip highlighter, stubby arms, big eyes, clickable cap. **No gradients, glass, blur shadows, emoji or badges. ≤6 words of UI copy per screen** besides sample text and buttons. Bridge: grey, matte, still. Respect `prefers-reduced-motion`. Contrast ≥4.5:1. On desktop the phone sits in a frame on the cream stage, scaled to the viewport height so it reads on a projector.

## Safety rules
Numbers: 995 (first), SOS 1767, SOS CareText WhatsApp 9151 1767, mindline 1771 (WhatsApp +65 6669 1771). Never 6389 2222. Never diagnose or claim therapy. Never generate a reply for the user. No keys in client code, logs or screenshots.

## Must pass before you finish
`npm run build` clean. If you touched UI: `npm run shots` (scripts/shots.mjs, playwright-core + system Chrome) walks the flow with zero console errors.

## Git
Work on your worktree branch, only in the files you own. Commit there with clear messages. Do not push, do not merge. Report your branch name and final commit SHA.
