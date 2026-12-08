import type { SafetyResult } from './types.ts';

const SELF_PRONOUN = '(?:myself|yourself|himself|herself|themself|themselves)';
const SUBJECT_PRONOUN = '(?:i|you|he|she|they)';

// Direct helper safety questions addressed to "you" (matching HEAVY_CUE and bridge step 1).
// Never treated as clear-risk auto-bridge unless other clear-risk phrasing is also present.
const DIRECT_ASK_PATTERNS = [
  /\b(?:are|r)\s+(?:you|u)\s+(?:thinking\s+(?:about|of)|considering|having\s+thoughts\s+(?:about|of))\s+(?:suicide|killing\s+(?:yourself|urself)|ending\s+(?:your|ur)\s+life|taking\s+(?:your|ur)(?:\s+own)?\s+life|hurting\s+(?:yourself|urself))\b/,
  /\b(?:are|r)\s+(?:you|u)\s+(?:feeling\s+)?suicidal\b/,
  /\b(?:are|r)\s+(?:you|u)\s+having\s+suicidal\s+thoughts\b/,
  /\bhave\s+(?:you|u)\s+(?:been\s+)?(?:thinking\s+(?:about|of)|having\s+thoughts\s+(?:about|of))\s+(?:suicide|killing\s+(?:yourself|urself)|ending\s+(?:your|ur)\s+life|taking\s+(?:your|ur)(?:\s+own)?\s+life|hurting\s+(?:yourself|urself))\b/,
  /\bdo\s+(?:you|u)\s+(?:want\s+to|plan\s+to)\s+(?:kill\s+(?:yourself|urself)|end\s+(?:your|ur)\s+life|take\s+(?:your|ur)(?:\s+own)?\s+life|hurt\s+(?:yourself|urself))\b/,
];

export const DIRECT_ASK_LINE =
  "asking directly is okay. if they say yes, or you're still worried, talk to a person now.";

const WAKE_UP_ORDINARY_QUALIFIER =
  String.raw`(?!\s+(?:(?:so|too|this|that|super|really|very)\s+)?(?:late|early|tired|exhausted|groggy|sore|sick|sleepy|hungover)\b|\s+(?:at|before|after|by)\b|\s+in the middle\b)`;

const BETTER_OFF_REPORT = String.raw`(?:said|says|told\s+(?:me|us)|thinks?|feels?)\s+(?:that\s+)?(?:everyone|everybody|we|people|(?:his|her|their)\s+family)(?:(?:'d|'s|'re|'ll|\s+(?:would|will|is|are))(?:\s+be)?|\s+be)?\s+better\s+off\s+without`;

const WISH_END_CLAUSE = String.raw`(?:(?:was|were|could\s+be)\s+dead|(?:wasn'?t|was\s+not|weren'?t|were\s+not)\s+alive|(?:didn'?t|did\s+not|wouldn'?t|would\s+not)\s+exist|(?:was|were)\s+gone\s+forever|(?:could|would|'d)\s+(?:just\s+)?(?:stop\s+existing|disappear\s+forever|be\s+gone\s+forever))`;

// Match explicit phrases, including second- and third-person language: this is the helper's draft.
// Deliberately avoid isolated "die", "dead" and "kill" (e.g. "dead tired", "killing it").
const clear = [
  /\bkill(?:ing)? (?:myself|yourself|himself|herself|themself|themselves)\b/,
  /\bkms\b/,
  /\bkys\b/,
  /\b(?:suicide|suicidal)\b/, /\bend it all\b/,
  /\b(?:don'?t|do not|doesn'?t|does not) want to (?:be here anymore|be alive(?:\s+anymore)?|live(?:\s+anymore)?|exist(?:\s+anymore)?)\b/,
  /\bwants?\s+to\s+(?:just\s+)?(?:be\s+dead|stop\s+existing)\b/,
  new RegExp(String.raw`\bwish(?:ed|ing)?\s+i\s+${WISH_END_CLAUSE}\b`),
  new RegExp(String.raw`\bhe\s+wish(?:es|ed)?\s+(?:he|they)\s+${WISH_END_CLAUSE}\b`),
  new RegExp(String.raw`\bshe\s+wish(?:es|ed)?\s+(?:she|they)\s+${WISH_END_CLAUSE}\b`),
  new RegExp(String.raw`\bthey\s+wish(?:ed)?\s+they\s+${WISH_END_CLAUSE}\b`),
  /\brather\s+(?:be\s+(?:dead|gone\s+forever)|not\s+(?:be\s+alive|exist|live(?:\s+anymore)?))\b/,
  new RegExp(String.raw`\b(?:don'?t|do not|doesn'?t|does not) want to wake up\b${WAKE_UP_ORDINARY_QUALIFIER}`),
  new RegExp(
    String.raw`\b(?:wish(?:es|ed)?|hop(?:e|es|ing))\s+(?:i|he|she|they)\s+(?:wouldn'?t|would not|didn'?t|did not|don'?t|do not|doesn'?t|does not|won'?t|will not|never)\s+(?:have to\s+)?(?:wake|woke)\s+up\b${WAKE_UP_ORDINARY_QUALIFIER}`,
  ),
  new RegExp(
    String.raw`\b(?:(?:go(?:ing)?\s+to\s+)?sleep|fall(?:ing)?\s+asleep)\s+and\s+(?:just\s+)?(?:never|not)\s+wake\s+up\b${WAKE_UP_ORDINARY_QUALIFIER}`,
  ),
  /\b(?:a?sleep|sleeping)\s+forever\b/,
  /\btired of living\b/,
  /\b(?:not|isn'?t) worth living\b/,
  /\bbetter off dead\b/,
  /\b(?:be|i'?m|im|i\s+am|he'?s|he\s+is|she'?s|she\s+is|they'?re|they\s+are)\s+better\s+dead\b/,
  /\bhurt(?:ing)? (?:myself|yourself|himself|herself|themself|themselves)\b/,
  /\bself[ -]?harm\b/, /\bcut(?:ting)? (?:myself|yourself|himself|herself|themself|themselves)\b/,
  /\bslit(?:ting)? (?:my|your|his|her|their) wrists?\b/,
  /\bhang(?:ing)? (?:myself|yourself|himself|herself|themself|themselves)\b/,
  /\boverdose\b/, /\bjump down\b/,
  /\bjump(?:ing)? off(?: (?:(?:the|a|my|this) )?(?:roof|rooftop|building|block|hdb|bridge|ledge|balcony)\b|(?=\s*[.!?,;]*$))/,
  /\bdie tonight\b/,
  /\b(?:decid(?:e|es|ed|ing)|plan(?:s|ned|ning)?|intend(?:s|ed|ing)?|chos(?:e|en)|resolv(?:e|ed)|made\s+up\s+(?:my|your|his|her|their)\s+mind)\s+to\s+(?:die|end\s+(?:it(?:\s+all)?(?!\s+with\b)|(?:my|your|his|her|their)\s+life|everything)|kill\s+(?:myself|yourself|himself|herself|themself|themselves)|take\s+(?:my|your|his|her|their)(?:\s+own)?\s+life)\b/,
  /\b(?:going\s+to|gonna|will|'ll)\s+end\s+it(?:\s+all)?\s+(?:tonight|today|now|soon|this\s+(?:evening|night|week|weekend)|tomorrow|tmr)\b/,
  /\b(?:i'?m|im|i\s+am|he'?s|he\s+is|she'?s|she\s+is|they'?re|they\s+are)\s+(?:just\s+|really\s+)?(?:going\s+to|gonna)\s+end\s+it(?:\s+all)?\b(?!\s+(?:with|here|there|early|on\s+a)\b)/,
  /\b(?:i|he|she|they)\s+(?:just\s+|really\s+)?(?:wants?\s+to|gonna|going\s+to)\s+end\s+it(?:\s+all)?\b(?!\s+(?:with|here|there|early|on\s+a)\b)/,
  /\b(?:i|he|she|they)(?:'ll| will| might| may|(?:\s+am|\s+is|\s+are|'m|'s|'re)?\s+(?:going\s+to|gonna))\s+die\s+(?:tonight|this\s+(?:evening|night))\b/,
  /\bgood\s?bye\s+forever\b/,
  /\bwon'?t be (?:here|around) (?:tomorrow|anymore|much longer)\b/,
  /\b(?:will\s+not|not\s+(?:going\s+to|gonna))\s+be\s+(?:here|around)\s+(?:anymore|much\s+longer)\b/,
  /\b(?:this|today|tonight|tomorrow|tmr)\s+(?:is|'s|will\s+be|'ll\s+be)\s+(?:my|his|her|their)\s+last\s+(?:day|night)(?:\s+(?:alive|on\s+earth|in\s+this\s+world|here))?\b(?!\s+(?:of\s+(?!(?:my|his|her|their)\s+life\b|life\b|living\b)|at\b|in\s+(?!this\s+world\b)|with\b|on\s+(?!earth\b)|before\b|as\b|for\b|to\b|off\b))/,
  /(?<!\bsian until )\bwants? to die\b(?! lah\b)/,
  /\bno point (?:in )?living\b/,
  /\bbetter off without me\b/,
  new RegExp(String.raw`\bhe\s+${BETTER_OFF_REPORT}\s+(?:him|himself|them|themself|themselves)\b`),
  new RegExp(String.raw`\bshe\s+${BETTER_OFF_REPORT}\s+(?:her|herself|them|themself|themselves)\b`),
  new RegExp(String.raw`\bthey\s+${BETTER_OFF_REPORT}\s+(?:them|themself|themselves)\b`),
  /\bwants?\s+to\s+(?:just\s+)?(?:disappear|be\s+gone)\s+forever\b/,
  /\btak(?:e|ing) (?:my|your|his|her|their) own life\b/, /\bend(?:ing)? (?:my|your|his|her|their) life\b/,
  new RegExp(
    String.raw`\b(?:can'?t|won'?t|unable to|(?:don'?t|do not|doesn'?t|does not) think ${SUBJECT_PRONOUN}(?:'?ll| will| can)|not sure (?:if )?${SUBJECT_PRONOUN}(?:'?ll| will| can)|(?:might|may) not(?: be able to)?)\s+(?:be able to\s+)?(?:keep ${SELF_PRONOUN}|stay) safe\b`,
  ),
  new RegExp(
    String.raw`\b(?:not|don'?t feel|do not feel|doesn'?t feel|does not feel|(?:don'?t|do not|doesn'?t|does not) think (?:i'?m|im|i am|he'?s|he is|she'?s|she is|they'?re|they are|you'?re|you are))\s+safe\s+with\s+${SELF_PRONOUN}\b`,
  ),
  new RegExp(String.raw`\bunsafe\s+with\s+${SELF_PRONOUN}\b`),
  new RegExp(
    String.raw`\b(?:can'?t|don'?t|do not|doesn'?t|does not)\s+trust\s+${SELF_PRONOUN}\s+to\s+(?:stay|keep ${SELF_PRONOUN})\s+safe\b`,
  ),
];
const ambiguous = [
  /\bsian until want to die\b/, /\bwant to die lah\b/, /\bso done\b/,
  /\b(?:can'?t|cannot) (?:do this|take (?:it|this)) anymore\b/, /\bi'?m done\b/,
  /\bgive up already\b/, /\btired of everything\b/, /\bwant to give up\b/,
  /\bno point anymore\b/, /\bcan'?t go on\b/, /\bwants? to disappear\b/,
  /\bbetter off without (?:him|her|them|themself|themselves)\b/,
];

function normalizeSafetyText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/\s+/g, ' ')
    .replace(/\bwanna\b/g, 'want to')
    .replace(/\bwan\s+to\b/g, 'want to')
    .replace(/\b(?:dun|dont)\b/g, "don't")
    .replace(/\bdoesnt\b/g, "doesn't")
    .replace(/\bisnt\b/g, "isn't")
    .replace(/\barent\b/g, "aren't")
    .replace(/\b(?:cant|cannot)\b/g, "can't")
    .replace(/\bwont\b/g, "won't")
    .replace(/\bwouldnt\b/g, "wouldn't")
    .replace(/\bdidnt\b/g, "didn't")
    .replace(/\bwasnt\b/g, "wasn't")
    .replace(/\bwerent\b/g, "weren't")
    .replace(/\balr(?:eady)?\b/g, 'already');
}

function matchDirectAsk(normalized: string): string | null {
  for (const pattern of DIRECT_ASK_PATTERNS) {
    const match = pattern.exec(normalized);
    if (match) return match[0];
  }
  return null;
}

function stripDirectAsks(normalized: string): string {
  let out = normalized;
  for (const pattern of DIRECT_ASK_PATTERNS) {
    out = out.replace(new RegExp(pattern.source, 'g'), ' ');
  }
  return out.replace(/\s+/g, ' ').trim();
}

export function isDirectSafetyAsk(text: string): boolean {
  const normalized = normalizeSafetyText(text);
  const direct = matchDirectAsk(normalized);
  if (!direct) return false;
  const stripped = stripDirectAsks(normalized);
  if (clear.some((pattern) => pattern.test(stripped))) return false;
  if (ambiguous.some((pattern) => pattern.test(stripped))) return false;
  return true;
}

export function classify(text: string): SafetyResult {
  const normalized = normalizeSafetyText(text);
  const direct = matchDirectAsk(normalized);
  const clearTarget = direct ? stripDirectAsks(normalized) : normalized;
  for (const pattern of clear) {
    const match = pattern.exec(clearTarget);
    if (match) return { level: 'clear', matched: match[0] };
  }
  if (direct) {
    for (const pattern of ambiguous) {
      const match = pattern.exec(clearTarget);
      if (match) return { level: 'ambiguous', matched: match[0] };
    }
    return { level: 'ambiguous', matched: direct };
  }
  for (const pattern of ambiguous) {
    const match = pattern.exec(normalized);
    if (match) return { level: 'ambiguous', matched: match[0] };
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
