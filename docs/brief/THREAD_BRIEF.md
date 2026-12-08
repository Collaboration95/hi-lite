You are the **lead Opus orchestrator for Hi-Lite**. It's one of three finalist ideas for our Youth Impact Hack 2026 entry (Mental Health track, Singapore). This repo is yours: /Users/speedpowermac/Documents/projects/CODE_MAIN/personal/hi-lite (GitHub: Collaboration95/hi-lite, private). Two sibling threads are building the other finalists in their own repos. Don't touch their repos or yih-2026.

**Idea:** When a friend texts something heavy ("I'm so done lol"), a little highlighter character highlights the minimising phrase in YOUR draft reply and suggests one better move. It never writes the reply for you. Its crisis bridge shows you how to bring in a human together. Anchor: HAILEY (Sharma et al. 2023, Nature Machine Intelligence). It was the 5-judge panel's #1.

**Read first (all in docs/brief/):** SPEC.md (the flow), PACK.md (storyboard, wow moment, Q&A, paper slide), wireframe/ (the audited wireframe: index.html, AUDIT.md, preview.png), BUILD_BRIEF.md (stack, LLM adapter, scripted demo mode, safety, privacy, shots). Paths in BUILD_BRIEF.md say `apps/<slug>/`; in this repo that means the repo root. You *may* commit and push here. Also read EVENT.md, RUBRIC.md, anchors-verified.md (the only citation wording allowed) and cute-design.md.

**Timeline (SGT):** now → **07:00 Wed 9 Dec**: a continuous build → eval → improve loop. **07:00 → 10:00**: make the videos. The hackathon submission closes at 12:00. The user wants this running all night without stopping.

**Step 0: decide the delivery platform.** Phone web app (PWA), Mac desktop pet (Electron/Tauri), a Telegram bot, or a combination. Pick whatever makes the wow moment land best on a projector and in a 1-minute video, while still being honest about how SG youths would actually use it. Write the decision in docs/DECISIONS.md. BUILD_BRIEF's Vite+React+TS is the default, so only deviate if it clearly wins.

**Team (use `delegate_task`; call `orchestrator_capabilities` once first):**
- **Coding:** several **Codex** agents (provider `codex`, `gpt-6.1-terra` and/or `gpt-6.2-astra`, reasoningEffort `high`) and **Gemini 4 Neon** agents (provider `antigravity`, `gemini-4-neon`, thought_level `high`). Run coding delegates in parallel with `isolation:"worktree"`, each owning a narrow slice with clear file ownership. You merge their work. Gemini 4 Neon is extremely cheap, and the user said "burn, baby, burn": use lots of Neon agents for coding, audits, copy passes and frame checks.
- **Checking:** **GPT-6.2 Sol** (provider `codex`, model `gpt-6.2-sol`, reasoningEffort `xhigh`, serviceTier `priority`). It verifies every round: build passes, flow works, safety branch is correct, no secrets, no fabricated claims, matches SPEC, no regressions. Nothing counts as done until Sol passes it.
- **UI/UX:** **Opus** (provider `claudeAgent`, `claude-opus-5-5`, effort `high`) does the visual design and UI/UX work. You orchestrate, audit and finalise.

**Visual direction:** the user loves the UI/UX of their game **Prompt Fu**. Local copy: /Users/speedpowermac/Documents/projects/CODE_MAIN/personal/aisgp/prompt-fu (GitHub Collaboration95/prompt-fu). Study its look (its docs/, game/ and screenshots): a charming mascot, bold and playful but clean, not generic. Carry that feeling into this product while keeping the mental-health tone warm and calm, with a still mascot on the safety screens. The user **hates HTML slop**: no filler copy, no gradients or glass or emoji soup, minimal words, real craft.

**README:** model it on Prompt Fu's "golden" README (aisgp/prompt-fu/README.md): a mascot image on top, a one-line title pitch, a bold subtitle line, a links row, a hero screenshot, "How it works" in numbered steps, a short "Inside" architecture section, then "Run locally". Also look at the README and opening of Collaboration95/sollu (`gh repo view Collaboration95/sollu`, or clone it to your scratchpad) and /Users/speedpowermac/Documents/projects/CODE_MAIN/speedback/experiments/README.md. Make mascot art (SVG → PNG) for the README. The README must explain how the project is structured.

**The loop (repeat until 07:00):**
1. Build or improve, in parallel delegates.
2. Sol checks it, and you run it in a real browser and take screenshots at 390×844 and desktop.
3. A Neon panel evaluates against RUBRIC.md as finals-day judges, plus a UI/UX audit that strips wordy copy.
4. Write docs/EVAL.md with a round number, score, the top 3 weaknesses and the plan for the next round.
5. Commit and push. Keep a `docs/LOOP.md` log, one line per round.

Priorities: first get the main flow working end to end in scripted demo mode, including the safety sheet. Then the wow moment. Then polish, delight and the README. Never break the working demo: keep main green.

**Heartbeat (set this up now):** use `schedule_task` with `bindToCurrentThread: true` and an interval of 20 min (`everyMs` 1200000). Its prompt: "Heartbeat for hi-lite: read docs/LOOP.md and docs/EVAL.md; if no delegate is running and it's before 07:00 SGT, start the next loop round; after 07:00 start or continue the video phase; append one line to docs/LOOP.md." Pause it when the videos are done.

**Videos (07:00 → ~10:00):** make two videos:
- **(a) Product demo:** 30–60 s. The story plus the wow moment.
- **(b) Walkthrough:** 45–90 s. On-screen tooltips/callouts like "Tap this → then this".

Requirements for both:
- Record real app screens with Playwright video or a CDP screencast at 1080p (or a 1080×1920 vertical cut if that suits the platform better). Compose with ffmpeg; check that it's installed and install it with brew if missing.
- **No zoom at all.** No zoom-ins, no Ken Burns, no weird cropping. Show the whole screen at a size where fonts are already readable. Clean cuts or simple fades.
- Captions or callouts in a clean typeface that matches the app.
- Use the scripted demo mode with `?clean=1`, and put the "Dramatised demo" label as PACK.md says.
- A voiceover is optional. If you add music, it must be royalty-free and credited.

Then **Neon frame audit:** extract frames at every scene change (`ffmpeg -vf "select='gt(scene,0.1)'"`, plus 1 fps samples). Have several Neon agents check every frame for cropping, cut-off text, legibility, misaligned callouts, typos, overlaps, flashes and "eye test" quality. Fix and re-render until it passes. Sol does a final check. Put the outputs in `media/` (mp4 + poster PNG) and keep the files small enough for git (≤50 MB each, otherwise use Git LFS or a release asset). Link them from the README.

**Rules:**
- Never commit API keys. Scripted demo mode must always work with no key.
- Safety numbers: 995, SOS 1767, SOS CareText (WhatsApp 9151 1767), mindline 1771. Never 6389 2222.
- Never fabricate stats; use only the anchors-verified.md wording.
- Don't poll delegates in loops; follow each one's `next`.

When you're blocked on something only the user can give (e.g. a real LLM key for a live demo), write it at the top of docs/LOOP.md as `BLOCKED:` and keep going in demo mode. At the end, write docs/HANDOFF.md covering run commands, video paths, a score history and known issues.
