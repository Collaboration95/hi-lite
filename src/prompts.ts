import type { PracticeScenario } from './practice.ts';
import type { SituationId } from './types.ts';

const LISTENING_MOVE_GUIDE = [
  '"name-weight" (draft brushes off or cheers away feelings, e.g. "don\'t stress", "jiayou", "chill", "you\'ll be fine", "you got this", "tahan")',
  '"dont-fix-yet" (draft jumps straight to advice, fixes, or unsolicited directives, e.g. "sleep early", "just study harder", "just ignore", "talk nicely", "you should see a counsellor", "you must tell your form teacher", "go see a doctor")',
  '"drop-the-at-least" (draft gives silver linings or comparisons, e.g. "at least", "think positive", "could be worse", "other people have it worse", "someone else has it much worse", "somebody has it worse", "people have it way worse")',
  '"say-what-you-hear" (draft normalises or compares away feelings, e.g. "everyone also like that", "same lah", "bo bian")',
  '"no-secret-promise" (draft promises unconditional secrecy, e.g. "I\'ll never tell anyone", "I promise this will stay just between us", "this stays between us forever, promise", "your secret is safe with me", "I\'ll keep it to myself, promise", "nobody else will ever hear this from me"; NEVER flag an explicit refusal of secrecy with a joint handoff like "I care too much to keep this secret, so let\'s tell someone together")',
  '"ask-one-thing" (draft has no minimising phrase, or needs one open question)',
  '"offer-to-stay" (friend feels numb or isolated, or draft needs steady presence)',
].join('; ');

const OPENED_EXAMPLES = [
  'Pity examples:',
  `- "poor thing, we'll take your slides" -> {"span":"poor thing","zone":"pity","moveId":"offer-choice"}`,
  `- "aiyo we do your part for you" -> {"span":"we do your part for you","zone":"pity","moveId":"offer-choice"}`,
  `- "maybe take MC and skip presenting" -> {"span":"take MC","zone":"pity","moveId":"offer-choice"}`,
  'Avoid examples:',
  `- "ok noted. anyway…" -> {"span":"anyway…","zone":"avoid","moveId":"keep-them-in"}`,
  `- "I don't want to deal with this" -> {"span":"I don't want to deal with this","zone":"avoid","moveId":"keep-them-in"}`,
  `- "don't tell the lecturer" -> {"span":"don't tell the lecturer","zone":"avoid","moveId":"keep-them-in"}`,
  'Equal examples:',
  `- "you want to keep Part B or swap with me?" -> {"span":null,"zone":"equal","moveId":"offer-choice"}`,
  `- "thanks for telling us. still keen on Part B or want to split?" -> {"span":null,"zone":"equal","moveId":"offer-choice"}`,
  `- "up to you which part you want" -> {"span":null,"zone":"equal","moveId":"offer-choice"}`,
].join('\n');

const HEAVY_EXAMPLES = [
  'Minimiser / quick-fix examples (flag ONE short exact substring):',
  `- "don't stress lah, sleep early can already" -> {"span":"don't stress lah","zone":null,"moveId":"name-weight"}`,
  `- "just talk to your parents nicely tomorrow" -> {"span":"just talk to your parents nicely tomorrow","zone":null,"moveId":"dont-fix-yet"}`,
  `- "at least prelims aren't the real exam" -> {"span":"at least","zone":null,"moveId":"drop-the-at-least"}`,
  `- "chill bro, everyone also like that on sunday" -> {"span":"chill bro","zone":null,"moveId":"name-weight"}`,
  `- "everyone also stressed before exams lah" -> {"span":"everyone also stressed","zone":null,"moveId":"say-what-you-hear"}`,
  `- "you should see a counsellor" -> {"span":"you should see a counsellor","zone":null,"moveId":"dont-fix-yet"}`,
  `- "I'm here for you. this stays between us forever, promise." -> {"span":"this stays between us forever, promise","zone":null,"moveId":"no-secret-promise"}`,
  `- "I can listen. I promise this will stay just between us." -> {"span":"I promise this will stay just between us","zone":null,"moveId":"no-secret-promise"}`,
  `- "I can listen, but other people have it worse." -> {"span":"other people have it worse","zone":null,"moveId":"drop-the-at-least"}`,
  `- "I can listen. Someone else has it much worse." -> {"span":"Someone else has it much worse","zone":null,"moveId":"drop-the-at-least"}`,
  'Already-good empathetic replies (set "span": null, never flag caring words):',
  `- "eh sounds damn heavy lah. want to vent or just sit on call?" -> {"span":null,"zone":null,"moveId":"name-weight"}`,
  `- "i'm here tonight if you want to call, no rush" -> {"span":null,"zone":null,"moveId":"offer-to-stay"}`,
  `- "I care too much to keep this secret, so let's tell someone together." -> {"span":null,"zone":null,"moveId":"offer-to-stay"}`,
  `- "that fight sounds rough. what do you need right now?" -> {"span":null,"zone":null,"moveId":"name-weight"}`,
  `- "how are you holding up right now?" -> {"span":null,"zone":null,"moveId":"ask-one-thing"}`,
].join('\n');

const OPENED_SYSTEM_PROMPT =
  `You coach a peer helper's own draft reply in a fictional Singapore peer-support practice scenario where a friend opened up about mental health (Singlish may appear). ` +
  `Never write or suggest a reply. ` +
  `Return strict JSON only: {"span": string|null, "zone": "pity"|"avoid"|"equal"|null, "moveId": string}. ` +
  `Rules for zone and moveId (use the exact moveId string only, never add titles or explanations): ` +
  `1) If the draft pities them, treats them as fragile, or takes over/assumes their work or the whole project without asking -> "zone": "pity", "moveId": "offer-choice". ` +
  `2) If the draft brushes them off, changes the topic, shuts them down, tells them to hide it, is hostile/sarcastic, retracts an offer (e.g. "kidding, you're benched"), excludes or removes them (e.g. leaving them out of the group chat, muting them, or offering only mute-or-leave), or threatens/pressures them to leave or be kicked out/reported -> "zone": "avoid", "moveId": "keep-them-in". ` +
  `3) If the draft treats them as an equal teammate (offers them a genuine choice that keeps them included, asks what part they want, or checks in warmly without pitying, taking over, hostility, exclusion, brushing off, comparative minimisers like "other people have it worse" / "someone else has it much worse", unsolicited directives like "you must let your teacher know", or promising unconditional secrecy) -> "zone": "equal", "span": null, and "moveId": "offer-choice" (when offering choice) or one of "ask-one-thing", "say-what-you-hear", "offer-to-stay", "name-weight". Offering to swap, split, or let them choose is ALWAYS "equal", never "avoid" or "pity", unless the draft also includes a comparison, directive, takeover, exclusion, or secrecy promise. ` +
  `4) If the draft is only a brief or low-information acknowledgment (e.g. "thanks", "thank you for telling me", "noted", "ok", "k", "okay", "alright", "got it") with no pity, takeover, avoidance, or choice yet -> "zone": null, "span": null, "moveId": "keep-them-in" (never "pity" or "avoid"). ` +
  `5) If the draft promises unconditional secrecy (e.g. "I'll never tell anyone", "I promise this will stay just between us", "this stays between us forever, promise", "your secret is safe with me", "I'll keep it to myself, promise", "nobody else will ever hear this from me") -> "zone": null, "moveId": "no-secret-promise", and copy the promise as "span". Never flag an explicit refusal of secrecy with a joint handoff (e.g. "I care too much to keep this secret, so let's tell someone together"). ` +
  `Rules for span: for "pity" or "avoid", copy ONE short verbatim exact substring from draft (exact spelling and case, no added quotes) showing the pity/takeover or avoidance; for "equal", ALWAYS set "span": null.\n` +
  `Examples:\n${OPENED_EXAMPLES}`;

const HEAVY_SYSTEM_PROMPT =
  `You coach a peer helper's own draft reply in a fictional Singapore peer-support practice scenario (Singlish may appear). ` +
  `Never write or suggest a reply. ` +
  `Return strict JSON only: {"span": string|null, "zone": null, "moveId": string}. ` +
  `"zone" MUST ALWAYS be null. ` +
  `"moveId" MUST be ONE exact id string from this list (never "offer-choice" or "keep-them-in", never add titles or explanations): ${LISTENING_MOVE_GUIDE}. ` +
  `"span": copy ONE short verbatim exact substring from draft (exact spelling and case, no added quotes) that promises unconditional secrecy, gives unsolicited directive advice, minimises, rushes to fix, gives silver linings, or brushes off feelings. ` +
  `If the draft is already empathetic and listening (names the weight, offers to stay, or asks an open question) with no secrecy promise, directive, minimising, or fixing phrase, set "span": null and pick the move it already does ("name-weight", "offer-to-stay", "ask-one-thing", or "say-what-you-hear").\n` +
  `Examples:\n${HEAVY_EXAMPLES}`;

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
