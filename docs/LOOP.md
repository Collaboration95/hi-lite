# Loop log

BLOCKED: both keys in .env.local are rejected (checked 20:50). OPENAI_API_KEY → "expired_secret_key"; ELEVENLABS_API_KEY → 401 "invalid_api_key". The app runs in scripted demo mode; the adapter is OpenAI-ready, so a fresh key needs no code change. For video voiceover we can use the ElevenLabs connector in this session if the user OKs the credits.
One line per round or heartbeat. Newest last. Times SGT.

- 20:10 · R0 · platform = PWA (D1). Scaffold + shared contracts (src/types.ts, src/moves.ts) committed. Heartbeat on, every 20 min.
- 20:20 · R1 launched · 5 delegates in worktrees: UI/UX (Opus), logic + safety + LLM adapter (Terra), sound (Neon), practice content (Neon), README draft (Neon). Next: merge → Sol check → shots → Neon judge panel → EVAL.md.
- 20:50 · repo is PUBLIC. Added scripts/check-secrets.sh (dist, tracked files, git history, literal .env.local values). Clean. Switching LLM adapter to OpenAI.
- 21:35 · R1 merged (UI, logic, OpenAI adapter, sound, practice data, README draft). build ✓ · 82 tests ✓ · shots ✓ · secrets clean. Reviews out: Sol, Neon judges, Neon UI/UX audit. R2 started early: practice mode UI (Astra), mascot art + PWA icons (Neon).
