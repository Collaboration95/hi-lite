<img src="docs/art/hi-lite.png" width="128" height="128" alt="Hi-Lite, the highlighter mascot">

# Hi-Lite: coaches your reply, never writes it

**Youth Impact Hack 2026 · Mental Health track · Phone web app**

When a friend texts *"honestly I'm so done lol"* at 1:14 am, you freeze and type *"don't stress bro, sleep early can already"*. **Hi-Lite highlights the minimising phrase in your draft and suggests one listening move.** There is no rewrite button—you reply in your own voice, or open a calm crisis bridge to bring in a human together.

[**Demo video**](media/demo.mp4) · [**Walkthrough**](media/walkthrough.mp4) · [**Run locally**](#run-locally)

![Hi-Lite phone screen with the highlighter mascot marking a minimising phrase in a draft reply](docs/images/hero.png)

## How it works

1. **Pick the situation.** Tap one of five chips—no login, and your friend's message never enters the app.
2. **Type your own draft.** Write the rough reply you were about to send in your own words.
3. **See one highlight and one move.** The highlighter squeaks under the minimising phrase and holds up one of six human-written listening moves, with no rewrite button.
4. **Rewrite in your own voice.** Edit until it sounds like you, take the mascot's nod, copy the text, and send it yourself in WhatsApp or Telegram.
5. **Rehearse before 1 am.** Practice mode offers five fictional Singapore scenarios so peer supporters can try replies and the crisis bridge in the daytime.

## Safety

If you are scared for a friend's safety—or tap **Talk to a person now** on any screen—the mascot caps itself in calm grey with no animation or humour and opens a three-step bridge: immediate danger first (**995**), ask directly, stay in touch if safe without promising secrecy, and bring in a trusted adult or responder together (**SOS 1767**, **SOS CareText** WhatsApp **9151 1767**, **mindline 1771** or WhatsApp **+65 6669 1771**, all 24/7). Helpers can reach out for themselves too; Hi-Lite never diagnoses and never claims therapy.

## Why it works

Hi-Lite is anchored on HAILEY (Sharma et al., 2023, *Nature Machine Intelligence*, [doi:10.1038/s42256-022-00593-2](https://doi.org/10.1038/s42256-022-00593-2)): "In a 300-person TalkLife trial, AI feedback was associated with 19.6% higher conversational empathy" (and a 38.9% increase among supporters who reported difficulty providing support).

HAILEY tested suggested rewrites with adult TalkLife peer supporters. Adapting that evidence to highlight-only cues for youth is untested and would be evaluated in a proposed four-week Singapore peer-supporter pilot.

## Inside

**Safety runs first.** React screens call `src/engine.ts`, which runs the deterministic classifier in `src/safety.ts` before any model call.

**Constrained coaching.** `src/engine.ts` routes to scripted `src/coach.ts` or live `src/llm.ts`, calling a Vite dev plugin at `/api/llm` (`server/llmPlugin.ts`) that keeps `ANTHROPIC_API_KEY` server-side. Responses are JSON-only: the highlighted phrase must be an exact substring of your draft and the move must be one of six fixed IDs (`src/moves.ts`), so the model can never write a reply.

**Works with no key.** When `/api/llm` has no key—or on any error or timeout—scripted demo mode runs automatically.

## Privacy

Your friend's message never enters the app; your draft goes to `/api/llm` only in live mode, and nothing is stored.

## Run locally

```sh
npm install
npm run dev          # opens http://localhost:5181/?demo=1
npm test             # unit and safety tests
npm run build        # typecheck and production build
npm run shots        # headless screenshots of the main flow
```

Scripted demo mode works out of the box with no API key. For live coaching, copy `.env.example` to `.env.local` and set `ANTHROPIC_API_KEY` (read server-side by the Vite plugin only).

<details>
<summary><strong>Repository guide</strong></summary>

| Path | What's there |
| --- | --- |
| [`src/App.tsx`](src/App.tsx) | Root phone shell, routing and global support sheet |
| [`src/screens/`](src/screens/) | Lock, situation, draft, highlight, rewrite, sent and practice screens |
| [`src/components/`](src/components/) | Highlighter mascot SVG, support sheet and shared controls |
| [`src/engine.ts`](src/engine.ts) | Public engine API coordinating safety, coaching and rewrite checks |
| [`src/safety.ts`](src/safety.ts) | Deterministic clear-risk and ambiguous-phrase classifier |
| [`src/coach.ts`](src/coach.ts) | Scripted highlight and move logic for demo and fallback mode |
| [`src/llm.ts`](src/llm.ts) | Typed `/api/llm` client with JSON validation and timeout fallback |
| [`src/prompts.ts`](src/prompts.ts) | Constrained JSON-only system prompts |
| [`src/moves.ts`](src/moves.ts) | Six human-written listening moves, situations, demo text and helplines |
| [`src/practice.ts`](src/practice.ts) | Five fictional Singapore peer-support practice scenarios |
| [`src/sound.ts`](src/sound.ts) | Marker squeak, sigh, nod and cap-click audio cues |
| [`server/llmPlugin.ts`](server/llmPlugin.ts) | Vite dev middleware for `POST /api/llm` with server-side key |
| [`scripts/shots.mjs`](scripts/shots.mjs) | Playwright headless walkthrough and screenshot capture |
| [`tests/`](tests/) | Engine, safety classifier and contract tests |
| [`docs/brief/`](docs/brief/) | Spec, finalist pack, build brief and verified research anchors |
| [`docs/EVAL.md`](docs/EVAL.md) | Pilot evaluation plan and metrics |
| [`docs/LOOP.md`](docs/LOOP.md) | Build loop log |
| [`media/`](media/) | Demo and walkthrough video recordings |

</details>

---

## Notes from the references

- **Prompt Fu (opening stack):** 128px mascot image, `# Name: pitch`, one bold `·`-separated context line, a tight hook, a single links row, and a full-width hero image before the first heading.
- **Prompt Fu (rhythm and length):** numbered bold-lead one-sentence steps in **How it works** and short bold-lead paragraphs in **Inside** keep the whole README skimmable under 100 lines.
- **Prompt Fu (progressive disclosure):** a collapsible `<details>` repository table keeps the top clean for judges while indexing every file for contributors.
- **Sollu (concrete scene):** opens straight into the real local moment and exact words people use, with zero marketing filler.
- **Sollu (honest boundaries):** names the deterministic safety check that runs before the model and spells out exact no-key behaviour and runnable commands.
- **Speedback experiments (brevity):** mascot visual up top, no badges or emoji, and every sentence earns its line.
