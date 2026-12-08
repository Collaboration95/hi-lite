# R3 Astra re-audit (local) — 7/10 "use at 1 am" (was 6). Round-1: 7 fixed, 3 partly.
Orchestrator verdicts in [brackets].
1. Rewrite → bridge loop: typing the bridge's own question "Are you thinking about suicide?" opens the bridge, Back re-opens it within a second. Fix: after the bridge shows for a given text, Back restores draft + caret and does not re-trigger until the text changes; bridge gets "back to my reply". [ACCEPT — App]
2. Beam false positives: "thanks" got a PITY tilt on the coach; "I don't want to deal with this" and "Cher said use PowerPoint or Canva for the slides" got equal + nod. Neutral when no evidence; equal only for a choice addressed to the teammate (you/your + or/want/keen). Acceptance: those 3 → not equal; "keep doing the slides, or … swap with me?" → equal. [ACCEPT — rules]
3. Practice paste: plain pasted text (no "Name:" prefix) goes to the cloud. On paste in practice, ask "is this your made-up reply?" with "use my fictional reply" / "clear it"; risk check first. [ACCEPT — practice]
4. Check-in wording assumes speaker: → "worried about your safety or theirs?" + talk-to-a-person button; show the help action with the paste warning too; keep it above the editor while the wording remains. [ACCEPT]
5. Copy: confirm + logCopy only after clipboard write succeeds; on failure select the text and say "couldn't copy. use your phone's copy." [ACCEPT]
6. Draft already does the move (e.g. "sounds really rough, want me to stay on call?"): say what worked ("that already names it") and offer "use my reply" alongside edit. [ACCEPT — coach + rules: add a `good` flag]
7. Browser Back exits the app; practice help → back loses the draft. Use history state per screen; keep scenario/draft across bridge visits. [ACCEPT]
8. Keyboard: after submit, focus the coach heading/draft excerpt; announce the move once (aria-live). [ACCEPT]
