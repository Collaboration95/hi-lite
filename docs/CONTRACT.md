# Build contract (all delegates)

## Engine API
`src/engine.ts` exports: `getFlags`, `probeLive`, `classify`, `looksPasted`, `coachDraft`, `checkRewrite`. Types in `src/types.ts`. Copy, moves, situations, demo text and support numbers in `src/moves.ts`. Don't change these signatures without the orchestrator.

## URL flags
`?demo=1` forces scripted mode. `?clean=1` hides the corner "demo" tag (filming). `?screen=<Screen>` jumps straight to a screen (shots/video). `?practice=1` opens Practice mode.

## data-testid contract (UI must provide, harness relies on it)
| testid | element |
|---|---|
| `screen-lock`, `screen-situation`, `screen-draft`, `screen-highlight`, `screen-rewrite`, `screen-sent`, `screen-practice` | root of each screen |
| `talk-now` | "talk to a person now" button, present on EVERY screen |
| `support-sheet` | the crisis bridge / support sheet root (still, grey) |
| `support-close` | back/close on the support sheet |
| `open-hilite` | lock screen CTA |
| `chip-exam`, `chip-numb`, `chip-family`, `chip-ghost`, `chip-safety` | situation chips |
| `draft-input` | the helper's draft textarea |
| `check-draft` | submit draft for a highlight |
| `hl-mark` | the highlighted span in the draft (after the squeak) |
| `move-card` | the one move card |
| `move-dismiss` | dismiss the move ("misread banter") |
| `write-reply` | go to rewrite |
| `rewrite-input` | rewrite textarea |
| `nod` | element present once the mascot has nodded |
| `copy` | copy button |
| `start-over` | restart |
| `practice-entry` | opens Practice mode from the situation screen |
| `mascot` | mascot root; has `data-pose` = `peek`/`ready`/`hop`/`squint`/`sweep`/`card`/`nod`/`capped` |
| `demo-tag` | the corner "demo" tag (absent with `?clean=1`) |

## Safety rules
Numbers: 995 (first), SOS 1767, SOS CareText WhatsApp 9151 1767, mindline 1771 (WhatsApp +65 6669 1771). Never 6389 2222. Support sheet: no animation, no jokes, mascot capped grey. Never diagnose or claim therapy. Never generate a reply for the user.

## Git
Work on your worktree branch. Commit there with clear messages. Do not push to main, do not merge. Report your branch name and final commit SHA.
