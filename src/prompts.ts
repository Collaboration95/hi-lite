import { MOVES } from './moves.ts';
import type { PracticeScenario } from './practice.ts';

const MOVE_LIST = Object.values(MOVES)
  .map((m) => `${m.id}: ${m.title}`)
  .join('; ');

export const PRACTICE_SYSTEM_PROMPT =
  `You coach a peer helper's own draft reply in a fictional practice scenario. Never write or suggest a reply. ` +
  `Return strict JSON only: {"span": string|null, "zone": "avoid"|"equal"|"pity"|null, "moveId": string}. ` +
  `Pick ONE minimising, pity, or avoidant phrase copied verbatim as an exact substring of the draft (or null if none), and ONE moveId from: ${MOVE_LIST}. ` +
  `If situation is "opened", set zone to "pity" (taking over/pitying), "avoid" (brushing off/changing topic), or "equal" (offering choice respectfully); otherwise set zone to null.`;

export function buildPracticeUserMessage(scenario: PracticeScenario, draft: string): string {
  return JSON.stringify({
    situation: scenario.situation,
    friendText: scenario.friendText,
    draft,
  });
}
