<img src="docs/art/nib-happy.png" width="128" height="128" alt="Nib, the Hi-Lite highlighter mascot">

# Hi-Lite: coaches your reply, never writes it

**Youth Impact Hack 2026 · Mental Health · Singapore**

When a friend texts *"I'm so done lol"* at 1:14 am, you freeze and type *"don't stress bro, sleep early can already"*. **Hi-Lite highlights one phrase in your draft and holds up one listening move.** There is no rewrite button—you reply in your own voice, or open the crisis bridge to bring in a human together.

[**Live app ↗**](https://hi-lite.54-251-104-130.sslip.io/) · [**Slides ↗**](media/deck.pdf) · [**Presentation video (4:55) ↗**](media/hi-lite-presentation.mp4) · [**Demo (45 s) ↗**](media/hi-lite-demo.mp4) · [**Walkthrough (82 s) ↗**](media/hi-lite-walkthrough.mp4)

<sub>All videos are 1920×1080. The presentation has soft English subtitles, also provided as [hi-lite-presentation.srt](media/hi-lite-presentation.srt). Chats in the videos are dramatised and labelled as such. Music credits: [scripts/media/CREDITS.md](scripts/media/CREDITS.md).</sub>

![Hi-Lite highlighting a phrase in a draft reply and holding up one move card](shots/16-desktop-coach-heavy.png)

## How it works

1. **Pick the situation or tap I'm worried.** Choose a chip (`heavy text`, `they opened up`, `exhausted / numb`, `family / NS`), or tap **I'm worried they may be unsafe** to jump straight to the crisis bridge before any typing.
2. **Type your own draft.** Write only your reply—their text stays out, backed by an on-device paste blocker and safety gate.
3. **See one highlight and one move.** Nib highlights one phrase in your draft and holds up one move card, or tips the Balance Beam toward Pity when a friend opens up. There is no rewrite button.
4. **Rewrite in your own voice.** Edit until it sounds like you—Nib nods and the beam levels—then tap **copy reply**, paste it into your chat and send it yourself.
5. **Worried about their safety?** Tap **Talk to a person now** on any screen to open the crisis bridge: **995** first for immediate danger, **SOS 1767**, **SOS CareText** WhatsApp **9151 1767**, and **mindline 1771** (WhatsApp **+65 6669 1771**).

**Printable table game:** run the 20-minute **Marker & Beam** card at `/card.html` ([live printable card ↗](https://hi-lite.54-251-104-130.sslip.io/card.html)).

## Inside

![Hi-Lite architecture: everyday coaching stays on-device, fictional practice uses a strict JSON server proxy, and the crisis bridge is cached offline](docs/images/architecture.png)

**Everyday coaching stays on-device.** Your draft runs through the on-device safety gate and paste blocker, then local pattern rules and a phrase library pick one span, one move, and a Balance Beam zone. Copying logs only a content-free local timestamp when you opt in.

**Cloud practice handles fictional drafts only.** Fictional practice chats run the same on-device safety gate before calling `POST /api/llm`, where the server keeps `OPENAI_API_KEY` off the client and requests strict JSON `{span, zone, moveId}` from OpenAI. Responses are validated against your draft and fixed move IDs before feeding the same UI; any error or timeout falls back to scripted rules.

**Offline crisis bridge on every screen.** A small service worker precaches the app shell so the crisis bridge opens offline after first load, while never caching `/api/*`.

## Run locally

```sh
npm install
npm run dev          # http://localhost:5181
```

Append `?demo=1` for scripted walkthrough mode, or `?demo=1&clean=1` to hide the corner demo tag for filming. Create `.env.local` with `OPENAI_API_KEY=` to enable cloud coaching in fictional practice mode; scripted fallback works without a key.

```sh
npm run build        # typecheck and production build
npm test             # unit and safety gate tests
npm run shots        # headless flow screenshots
```

**Deploy:** runs on AWS Lightsail via `deploy/deploy.sh <git-ref>` — see [deploy/README.md](deploy/README.md).

## Safety and privacy

- **Not therapy or diagnosis.** Hi-Lite coaches your reply and never diagnoses, offers therapy, or writes a message for you; when safety is in doubt, Nib caps itself in still grey and hands off to human support (**995**, **SOS 1767**, **SOS CareText 9151 1767**, **mindline 1771**).
- **On-device safety gate first.** The safety gate runs before any coaching or practice proxy call, routing clear risk straight to the crisis bridge and keeping human help visible on ambiguous phrases.
- **Their text stays out.** Everyday coaching runs locally with no accounts and no chat import; an on-device paste blocker flags pasted friend quotes, copying records only a content-free timestamp with consent, and cloud practice is limited to fictional chats.

### Known limits

- **Rule-based coaching is bounded.** On-device pattern matching cannot recognise every phrasing, nuance, or local slang—coaching cues are prompts for your own judgement, not a verdict.
- **Fail-closed safety net.** Unclear self-harm-adjacent wording outside explicit benign idioms fails closed to a calm check-in with human help visible rather than ordinary coaching or cloud practice.
- **Not a crisis service.** Hi-Lite only surfaces existing Singapore human support lines and cannot monitor chats, assess clinical risk, or intervene in an emergency.
- **Unvalidated prototype.** Copy, coaching rules, and safety thresholds have not yet been formally validated with young people or mental health practitioners.

## How the project is structured

```text
hi-lite/
├── src/               # App shell, engine, safety gate, rules, moves, practice, styles
│   ├── screens/       # Lock, situation, draft, coach, rewrite, sent, practice screens
│   └── components/    # Nib SVG mascot, phone frame, balance beam, crisis bridge
├── server/            # Vite / API server proxy for POST /api/llm (key server-side)
├── tests/             # Unit, practice, and safety gate tests
├── scripts/           # Headless flow screenshots, art renderer, secrets check
├── docs/              # Spec, contract, decisions, architecture diagram, Nib art
│   └── audits/        # Copy, UI/UX, and projector review notes
├── public/            # PWA manifest, service worker, favicon, home-screen icons
├── deploy/            # AWS Lightsail provisioning, Caddy TLS, and deploy scripts
└── shots/             # Headless screenshots of the mobile and desktop flows
```
