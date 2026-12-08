// STUB (shell slice)
import type { CoachResult, MoveId, NodResult, SituationId, Span } from './types.ts';

// Ordered alternatives favour longer matches when they start at the same position.
const phrases: Array<[RegExp, MoveId]> = [
  [/\bdon['’]?t stress(?: bro)?\b/i, 'name-weight'],
  [/\bsleep early(?: can already)?\b/i, 'dont-fix-yet'],
  [/\bcan already\b/i, 'dont-fix-yet'], [/\bjiayou\b/i, 'name-weight'],
  [/\bchill(?: lah)?\b/i, 'name-weight'], [/\brelax\b/i, 'name-weight'],
  [/\bat least\b/i, 'drop-the-at-least'], [/\bit['’]?s not that bad\b/i, 'name-weight'],
  [/\byou['’]?ll be fine\b/i, 'name-weight'], [/\beveryone also like that\b/i, 'say-what-you-hear'],
  [/\bthink positive\b/i, 'drop-the-at-least'], [/\bcheer up\b/i, 'name-weight'],
  [/\bdon['’]?t think so much\b/i, 'dont-fix-yet'], [/\bjust ignore\b/i, 'dont-fix-yet'],
  [/\bsame lah\b/i, 'say-what-you-hear'], [/\bcould be worse\b/i, 'drop-the-at-least'],
  [/\byou got this\b/i, 'name-weight'], [/\bjust study\b/i, 'dont-fix-yet'],
];
function span(text: string, match: RegExpExecArray): Span {
  return { start: match.index, end: match.index + match[0].length, text: text.slice(match.index, match.index + match[0].length) };
}
export function scriptedCoach(situation: SituationId, draft: string): CoachResult {
  const matches = phrases.flatMap(([pattern, move]) => {
    const match = pattern.exec(draft);
    return match ? [{ match, move }] : [];
  }).sort((a, b) => a.match.index - b.match.index || b.match[0].length - a.match[0].length);
  const first = matches[0];
  const sighMatch = /\bsleep early can already\b/i.exec(draft);
  return { highlight: first ? span(draft, first.match) : null,
    sigh: sighMatch && first && sighMatch.index !== first.match.index ? span(draft, sighMatch) : null,
    move: first?.move ?? (situation === 'numb' ? 'offer-to-stay' : 'ask-one-thing'), zone: null, source: 'demo' };
}
export function scriptedNod(text: string): NodResult {
  const listening = /\b(?:heavy|tough|hard|rough|painful|lonely|exhausted|overwhelmed|sounds|hear you|here for you|stay with you|sit (?:with you|on call)|(?:call|listen|vent)\b)/i.test(text)
    || /\b(?:what|how|when|where|why|want to|would you)\b[^?]*\?/i.test(text);
  return { nod: !scriptedCoach('heavy', text).highlight && listening, zone: null, source: 'demo' };
}
