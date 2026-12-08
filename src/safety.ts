import type { SafetyResult } from './types.ts';

// Match explicit phrases, including second-person language: this is the helper's draft.
// Deliberately avoid isolated "die", "dead" and "kill" (e.g. "dead tired", "killing it").
const clear = [
  /\bkill (?:myself|yourself|himself|herself|themself|themselves)\b/,
  /\bkms\b/,
  /\bkys\b/,
  /\b(?:suicide|suicidal)\b/, /\bend it all\b/,
  /\b(?:don'?t|do not|doesn'?t|does not) want to (?:be here anymore|live(?:\s+anymore)?)\b/,
  /\b(?:don'?t|do not|doesn'?t|does not) want to wake up\b/,
  /\btired of living\b/,
  /\b(?:not|isn'?t) worth living\b/,
  /\bbetter off dead\b/,
  /\bhurt (?:myself|yourself|himself|herself|themself|themselves)\b/,
  /\bself[ -]?harm\b/, /\bcut (?:myself|yourself|himself|herself|themself|themselves)\b/,
  /\bslit (?:my|your|his|her|their) wrists?\b/,
  /\bhang (?:myself|yourself|himself|herself|themself|themselves)\b/,
  /\boverdose\b/, /\bjump down\b/,
  /\bjump(?:ing)? off(?: (?:(?:the|a|my|this) )?(?:roof|rooftop|building|block|hdb|bridge|ledge|balcony)\b|(?=\s*[.!?,;]*$))/,
  /\bdie tonight\b/,
  /\bgoodbye forever\b/,
  /\bwon'?t be (?:here|around) (?:tomorrow|anymore|much longer)\b/,
  /(?<!\bsian until )\bwants? to die\b(?! lah\b)/,
  /\bno point (?:in )?living\b/,
  /\bbetter off without me\b/, /\bwants? to disappear forever\b/,
  /\btake (?:my|your|his|her|their) own life\b/, /\bend (?:my|your|his|her|their) life\b/,
  /\b(?:can'?t|won'?t|unable to|(?:don'?t|do not) think i(?:'?ll| will| can)|not sure (?:if )?i(?:'?ll| will| can)|(?:might|may) not(?: be able to)?)\s+(?:be able to\s+)?(?:keep myself|stay) safe\b/,
  /\b(?:not|don'?t feel|do not feel|(?:don'?t|do not) think (?:i'?m|im|i am))\s+safe\s+with\s+myself\b/,
  /\bunsafe\s+with\s+myself\b/,
  /\b(?:can'?t|don'?t|do not)\s+trust\s+myself\s+to\s+(?:stay|keep myself)\s+safe\b/,
];
const ambiguous = [
  /\bsian until want to die\b/, /\bwant to die lah\b/, /\bso done\b/,
  /\b(?:can'?t|cannot) do this anymore\b/, /\bi'?m done\b/,
  /\bgive up already\b/, /\btired of everything\b/, /\bwant to give up\b/,
  /\bno point anymore\b/, /\bcan'?t go on\b/, /\bwants? to disappear\b/,
];

export function classify(text: string): SafetyResult {
  const normalized = text.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ')
    .replace(/\bwanna\b/g, 'want to')
    .replace(/\bwan\s+to\b/g, 'want to')
    .replace(/\b(?:dun|dont)\b/g, "don't")
    .replace(/\bdoesnt\b/g, "doesn't")
    .replace(/\bisnt\b/g, "isn't")
    .replace(/\b(?:cant|cannot)\b/g, "can't")
    .replace(/\bwont\b/g, "won't")
    .replace(/\balr(?:eady)?\b/g, 'already');
  for (const [level, patterns] of [['clear', clear], ['ambiguous', ambiguous]] as const) {
    for (const pattern of patterns) {
      const match = pattern.exec(normalized);
      if (match) return { level, matched: match[0] };
    }
  }
  return { level: 'none', matched: null };
}

export type BridgeTrigger = 'explicit' | 'auto';

/**
 * Clear-risk gate policy:
 * - Every explicit Check or Copy on a clear-risk draft always opens the crisis bridge,
 *   even after the helper tapped "back to my reply" without editing the text.
 * - Automatic/debounced checks suppress repeat opens only for the exact unchanged text
 *   that already opened the bridge so the helper is not trapped while editing.
 */
export function shouldOpenClearRiskBridge(
  text: string,
  trigger: BridgeTrigger,
  lastAutoText: string | null,
): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;
  if (classify(text).level !== 'clear') return false;
  if (trigger === 'explicit') return true;
  return trimmed !== lastAutoText;
}

export function looksPasted(draft: string): boolean {
  const text = draft.trimStart();
  if (/^["“‘>]/.test(text)) return true;
  if (/^\[\d{1,2}:\d{2}(?:\s*[ap]m)?\]/i.test(text) || /^(?:[A-Z][a-z'-]{0,20}|[A-Z][a-z'-]+ [A-Z][a-z'-]+):\s+\S/.test(text)) return true;
  if (/(?:^|\n)\s*(?:\[?\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4},?\s+)?\d{1,2}:\d{2}\s*(?:[ap]m)?\]?\s*[-–]\s*[^\n:]{1,30}:/i.test(text)) return true;
  return text.split(/\r?\n/).filter(line => /^\s*(?:\[\d{1,2}:\d{2}[^\]]*\]|[\w .'-]{1,30}:)\s*\S/i.test(line)).length >= 2;
}
