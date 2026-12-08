import type { Move, MoveId, Situation } from './types';

// Human-written. Draft copy pending practitioner review.
export const MOVES: Record<MoveId, Move> = {
  'name-weight': { id: 'name-weight', title: 'name the weight', line: 'say what sounds hard, first' },
  'say-what-you-hear': { id: 'say-what-you-hear', title: 'say what you hear', line: 'echo what you heard' },
  'ask-one-thing': { id: 'ask-one-thing', title: 'ask one thing', line: 'one open question, then wait' },
  'dont-fix-yet': { id: 'dont-fix-yet', title: "don't fix yet", line: 'ask before you fix' },
  'offer-to-stay': { id: 'offer-to-stay', title: 'offer to stay', line: "say you're here now" },
  'drop-the-at-least': { id: 'drop-the-at-least', title: "drop the 'at least'", line: 'skip the silver lining' },
  'no-secret-promise': {
    id: 'no-secret-promise',
    title: "don't promise secrecy",
    line: 'listen first; if safety is in doubt, bring in someone you trust together',
  },
  'offer-choice': { id: 'offer-choice', title: 'offer choice, not pity', line: 'let them choose what help they want' },
  'keep-them-in': { id: 'keep-them-in', title: 'keep them in', line: 'thank them, then carry on as normal' },
};

export const SITUATIONS: Situation[] = [
  { id: 'heavy', label: 'heavy text' },
  { id: 'opened', label: 'they opened up' },
  { id: 'numb', label: 'exhausted / numb' },
  { id: 'family', label: 'family / NS' },
];

/** Quiet cue under the draft box for heavy-text chips (SPEC screen 2). */
export const HEAVY_CUE = 'could it mean more? you can ask directly.';

// Storyboard sample text (PACK.md). Fictional.
export const DEMO = {
  friendName: 'kai',
  friendText: "honestly I'm so done lol",
  time: '1:14',
  draft: "don't stress bro, sleep early can already",
  rewrite: 'eh sounds damn heavy lah. still awake? want to vent or just sit on call?',
  friendReply: 'actually yeah, can call for 10 mins?',
};

/** Second beat: a groupmate discloses. Fictional. */
export const DEMO_OPENED = {
  friendName: 'mei',
  friendText: "actually I've been seeing a psychiatrist",
  draft: "poor thing, we'll take your slides",
  rewrite: 'thanks for telling us. still keen on Part B or want to split?',
};

export const DEMO_NUMB = {
  draft: 'just sleep it off bro, tmr will be better',
  rewrite: "sounds like you're running on empty. want company on call or just space tonight?",
};

export const DEMO_FAMILY = {
  draft: 'at least you still got a roof over your head',
  rewrite: 'that clash sounds rough. want to rant or want me to just listen?',
};

// Never 6389 2222.
export const SUPPORT = [
  { id: '995', name: '995', note: 'immediate danger', href: 'tel:995' },
  { id: 'sos', name: 'SOS 1767', note: '24/7 call', href: 'tel:1767' },
  { id: 'caretext', name: 'SOS CareText', note: 'WhatsApp 9151 1767', href: 'https://wa.me/6591511767' },
  { id: 'mindline', name: 'mindline 1771', note: '24/7 call', href: 'tel:1771' },
  { id: 'mindline-wa', name: 'mindline WhatsApp', note: '+65 6669 1771', href: 'https://wa.me/6566691771' },
] as const;
