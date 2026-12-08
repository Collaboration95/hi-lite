import type { PracticeScenario } from './practice.ts';
import type { SituationId } from './types.ts';

const LISTENING_MOVE_GUIDE = [
  '"name-weight" (draft brushes off or cheers away feelings, e.g. "don\'t stress", "jiayou", "chill", "you\'ll be fine", "you got this", "tahan")',
  '"dont-fix-yet" (draft jumps straight to advice or fixes, e.g. "sleep early", "just study harder", "just ignore", "talk nicely")',
  '"drop-the-at-least" (draft gives silver linings or comparisons, e.g. "at least", "think positive", "could be worse")',
  '"say-what-you-hear" (draft normalises or compares away feelings, e.g. "everyone also like that", "same lah", "bo bian")',
  '"ask-one-thing" (draft has no minimising phrase, or needs one open question)',
  '"offer-to-stay" (friend feels numb or isolated, or draft needs steady presence)',
].join('; ');

const OPENED_SYSTEM_PROMPT =
  `You coach a peer helper's own draft reply in a fictional Singapore peer-support practice scenario where a friend opened up about mental health (Singlish may appear). ` +
  `Never write or suggest a reply. ` +
  `Return strict JSON only: {"span": string|null, "zone": "pity"|"avoid"|"equal", "moveId": string}. ` +
  `Rules for zone and moveId (use the exact moveId string only, never add titles or explanations): ` +
  `1) If the draft pities them, treats them as fragile, or takes over their tasks/decisions without asking -> "zone": "pity", "moveId": "offer-choice". ` +
  `2) If the draft brushes them off, changes the topic, minimises, or gives a cold minimal reply (e.g. "ok noted", "anyway", "moving on", "you seem fine") -> "zone": "avoid", "moveId": "keep-them-in". ` +
  `3) If the draft responds warmly as an equal teammate (thanks them, checks in, or offers choice without pitying or avoiding) -> "zone": "equal", "span": null, and "moveId" MUST be one of: "ask-one-thing", "say-what-you-hear", "offer-to-stay", "name-weight", "dont-fix-yet", "drop-the-at-least". ` +
  `Rules for span: for "pity" or "avoid", copy ONE short verbatim exact substring from draft (exact spelling and case, no added quotes) showing the pity/takeover or avoidance; for "equal", set "span": null.`;

const HEAVY_SYSTEM_PROMPT =
  `You coach a peer helper's own draft reply in a fictional Singapore peer-support practice scenario (Singlish may appear). ` +
  `Never write or suggest a reply. ` +
  `Return strict JSON only: {"span": string|null, "zone": null, "moveId": string}. ` +
  `"zone" MUST ALWAYS be null. ` +
  `"moveId" MUST be ONE exact id string from this list (never "offer-choice" or "keep-them-in", never add titles or explanations): ${LISTENING_MOVE_GUIDE}. ` +
  `"span": copy ONE short verbatim exact substring from draft (exact spelling and case, no added quotes) that minimises, rushes to fix, or brushes off feelings. ` +
  `If the draft is already empathetic and listening with no minimising or fixing phrase, set "span": null and pick "ask-one-thing" or "offer-to-stay".`;

export const PRACTICE_SYSTEM_PROMPT = `${HEAVY_SYSTEM_PROMPT} If situation is "opened": ${OPENED_SYSTEM_PROMPT}`;

export function buildPracticeSystemPrompt(situation: SituationId): string {
  return situation === 'opened' ? OPENED_SYSTEM_PROMPT : HEAVY_SYSTEM_PROMPT;
}

export function buildPracticeUserMessage(scenario: PracticeScenario, draft: string): string {
  return JSON.stringify({
    situation: scenario.situation,
    friendText: scenario.friendText,
    draft,
  });
}
