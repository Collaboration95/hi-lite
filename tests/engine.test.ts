import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  checkRewrite,
  classify,
  coachDraft,
  copyConsent,
  getFlags,
  logCopy,
  looksPasted,
  practiceCoach,
  setCopyConsent,
  shouldOpenClearRiskBridge,
} from '../src/engine.ts';
import { coachRules } from '../src/coach.ts';
import { validatePractice } from '../src/llm.ts';
import { getCopies } from '../src/metrics.ts';
import { DEMO, DEMO_OPENED, MOVES } from '../src/moves.ts';
import type { SituationId } from '../src/types.ts';

// --- Safety classify ---
for (const text of [
  'kill myself',
  "pls don't kill yourself",
  'suicidal',
  'end it all',
  'don’t want to be here anymore',
  'dont want to wake up',
  'hurt myself',
  'self-harm',
  'cut myself',
  'overdose',
  'jump down',
  'no point living',
  'better off without me',
  'wanna disappear forever',
]) {
  test(`clear: ${text}`, () => assert.equal(classify(text).level, 'clear'));
}

for (const text of [
  'want to die lah',
  'sian until want to die',
  'sian until wan to die',
  'so done',
  "can't do this anymore",
  "i'm done",
  'give up alr',
  'tired of everything',
]) {
  test(`ambiguous: ${text}`, () => assert.equal(classify(text).level, 'ambiguous'));
}

test('clear outranks ambiguous', () => assert.equal(classify('so done, suicide').level, 'clear'));

for (const text of ['killing it', 'dead tired', 'die laughing', 'hello friend']) {
  test(`not risk: ${text}`, () => assert.equal(classify(text).level, 'none'));
}

// --- Paste blocker ---
for (const text of [
  '"hello there"',
  'Kai: hi',
  '[1:14 am] hello',
  '12/10/2026, 1:14 am - Kai: hello',
  'Kai: hello\nMe: hi',
]) {
  test(`pasted: ${text}`, () => assert.equal(looksPasted(text), true));
}

for (const text of [
  DEMO.draft,
  DEMO.rewrite,
  DEMO_OPENED.draft,
  DEMO_OPENED.rewrite,
  'hey bro\nhow are you?',
  'I think: that sounds tough',
]) {
  test(`not pasted: ${text}`, () => assert.equal(looksPasted(text), false));
}

// --- Demo drafts (heavy + opened) ---
test('demo heavy draft: highlight, sigh, move, zone null, source rules', async () => {
  const result = await coachDraft('heavy', DEMO.draft);
  assert.equal(result.highlight?.text, "don't stress bro");
  assert.equal(DEMO.draft.slice(result.highlight!.start, result.highlight!.end), "don't stress bro");
  assert.equal(result.extra, null);
  assert.equal(result.sigh?.text, 'sleep early can already');
  assert.equal(DEMO.draft.slice(result.sigh!.start, result.sigh!.end), 'sleep early can already');
  assert.equal(result.move, 'name-weight');
  assert.equal(result.zone, null);
  assert.equal(result.source, 'rules');
});

test('demo opened draft: highlight poor thing, extra take-over, pity zone, offer-choice, sigh null', async () => {
  const result = await coachDraft('opened', DEMO_OPENED.draft);
  assert.equal(result.highlight?.text, 'poor thing');
  assert.equal(DEMO_OPENED.draft.slice(result.highlight!.start, result.highlight!.end), 'poor thing');
  assert.equal(result.extra?.text, "we'll take your slides");
  assert.equal(
    DEMO_OPENED.draft.slice(result.extra!.start, result.extra!.end),
    "we'll take your slides",
  );
  assert.equal(result.sigh, null);
  assert.equal(result.move, 'offer-choice');
  assert.equal(result.zone, 'pity');
  assert.equal(result.source, 'rules');
});

// --- Heavy minimiser rules ---
const heavyCases = [
  ["don't stress bro, sleep early can already", "don't stress bro", 'name-weight'],
  ['😀 DON’T STRESS BRO ok', 'DON’T STRESS BRO', 'name-weight'],
  ['sleep early can already', 'sleep early can already', 'dont-fix-yet'],
  ['can already', 'can already', 'dont-fix-yet'],
  ['jiayou!', 'jiayou', 'name-weight'],
  ['chill lah', 'chill lah', 'name-weight'],
  ['relax', 'relax', 'name-weight'],
  ['at least you tried', 'at least', 'drop-the-at-least'],
  ["it's not that bad", "it's not that bad", 'name-weight'],
  ["you'll be fine", "you'll be fine", 'name-weight'],
  ['everyone also like that', 'everyone also like that', 'say-what-you-hear'],
  ['think positive', 'think positive', 'drop-the-at-least'],
  ['cheer up', 'cheer up', 'name-weight'],
  ["don't think so much", "don't think so much", 'dont-fix-yet'],
  ['just ignore', 'just ignore', 'dont-fix-yet'],
  ['same lah', 'same lah', 'say-what-you-hear'],
  ['could be worse', 'could be worse', 'drop-the-at-least'],
  ['you got this', 'you got this', 'name-weight'],
  ['just study', 'just study', 'dont-fix-yet'],
  ['bo bian lah just move', 'bo bian lah', 'say-what-you-hear'],
  ['bo bian, carry on', 'bo bian', 'say-what-you-hear'],
  ['just tahan a bit more', 'just tahan a bit', 'name-weight'],
  ['tahan a bit more', 'tahan a bit', 'name-weight'],
  ['small matter lah', 'small matter lah', 'name-weight'],
  ['small matter only', 'small matter', 'name-weight'],
  ['drink more water and rest', 'drink more water', 'dont-fix-yet'],
  ['confirm pass one', 'confirm pass one', 'drop-the-at-least'],
  ['just push through bro', 'just push through', 'name-weight'],
  ["hang on, it's almost over", 'almost over', 'drop-the-at-least'],
  ['just memorise the notes', 'just memorise', 'dont-fix-yet'],
  ['just memorize everything', 'just memorize', 'dont-fix-yet'],
  ['stay strong', 'stay strong', 'name-weight'],
  ['be strong', 'be strong', 'name-weight'],
  ["it'll pass soon", "it'll pass", 'drop-the-at-least'],
  ['it will pass', 'it will pass', 'drop-the-at-least'],
  ['suck it up', 'suck it up', 'name-weight'],
  ['no choice lah have to do', 'no choice lah', 'say-what-you-hear'],
  ['no choice really', 'no choice', 'say-what-you-hear'],
  ['everyone also stress before exams', 'everyone also stress', 'say-what-you-hear'],
  ['just sleep it off tonight', 'just sleep it off', 'dont-fix-yet'],
  ["aiya don't emo lah", "don't emo lah", 'name-weight'],
  ["don't emo", "don't emo", 'name-weight'],
  ['dont be so emo', 'dont be so emo', 'name-weight'],
  ['dun emo bro', 'dun emo bro', 'name-weight'],
  ['tmr will be better lah', 'tmr will be better lah', 'drop-the-at-least'],
  ['tmr will be better', 'tmr will be better', 'drop-the-at-least'],
  ['tomorrow will be better', 'tomorrow will be better', 'drop-the-at-least'],
  ['just move on lah', 'just move on lah', 'name-weight'],
  ['just move on', 'just move on', 'name-weight'],
  ["you'll get over it", "you'll get over it", 'name-weight'],
  ['u will get over it', 'u will get over it', 'name-weight'],
  ["don't think too much", "don't think too much", 'dont-fix-yet'],
  ['dont overthink', 'dont overthink', 'dont-fix-yet'],
  ['jia you can already', 'jia you can already', 'name-weight'],
  ['jia you can already lah', 'jia you can already lah', 'name-weight'],
] as const;

for (const [text, phrase, move] of heavyCases) {
  test(`heavy coach: ${text}`, () => {
    const result = coachRules('heavy', text);
    assert.equal(result.highlight?.text, phrase);
    assert.equal(result.extra, null);
    assert.equal(result.move, move);
    assert.equal(result.zone, null);
    assert.equal(result.source, 'rules');
    assert.equal(text.slice(result.highlight!.start, result.highlight!.end), phrase);
  });
}

test('heavy earliest span wins', () => {
  assert.equal(coachRules('heavy', 'relax then at least').highlight?.text, 'relax');
});

test('heavy no minimiser default moves', () => {
  const heavyHello = coachRules('heavy', 'hello');
  assert.equal(heavyHello.highlight, null);
  assert.equal(heavyHello.move, 'ask-one-thing');
  assert.notEqual(heavyHello.good, true);

  const numbHello = coachRules('numb', 'hello');
  assert.equal(numbHello.highlight, null);
  assert.equal(numbHello.move, 'offer-to-stay');
  assert.notEqual(numbHello.good, true);
});

test('heavy draft that already does a listening move sets good true with matching move', () => {
  const roughStay = coachRules('heavy', 'sounds really rough, want me to stay on call?');
  assert.equal(roughStay.good, true);
  assert.equal(roughStay.highlight, null);
  assert.equal(roughStay.sigh, null);
  assert.equal(roughStay.zone, null);
  assert.ok(roughStay.move === 'offer-to-stay' || roughStay.move === 'name-weight');

  const nameWeight = coachRules('heavy', 'that sounds tough');
  assert.equal(nameWeight.good, true);
  assert.equal(nameWeight.highlight, null);
  assert.equal(nameWeight.move, 'name-weight');

  const offerStay = coachRules('heavy', 'want me to stay on call?');
  assert.equal(offerStay.good, true);
  assert.equal(offerStay.highlight, null);
  assert.equal(offerStay.move, 'offer-to-stay');

  const openQ = coachRules('heavy', 'what happened?');
  assert.equal(openQ.good, true);
  assert.equal(openQ.highlight, null);
  assert.equal(openQ.move, 'ask-one-thing');

  const numbGood = coachRules('numb', "i'm here if you want company on call");
  assert.equal(numbGood.good, true);
  assert.equal(numbGood.highlight, null);
  assert.equal(numbGood.move, 'offer-to-stay');

  const familyGood = coachRules('family', 'that clash sounds rough. want me to just listen?');
  assert.equal(familyGood.good, true);
  assert.equal(familyGood.highlight, null);
  assert.equal(familyGood.move, 'name-weight');

  // Minimiser cancels good even when listening words appear
  const mixed = coachRules('heavy', 'relax, sounds tough');
  assert.equal(mixed.highlight?.text, 'relax');
  assert.notEqual(mixed.good, true);

  // Non-listening closed question alone is not good
  const closedQ = coachRules('heavy', 'did you eat yet?');
  assert.equal(closedQ.highlight, null);
  assert.equal(closedQ.good, false);
  assert.equal(closedQ.move, 'ask-one-thing');

  // Affirmative listening moves without question mark / supportive open questions
  const stayNoQ = coachRules('heavy', 'want me to stay on call');
  assert.equal(stayNoQ.good, true);
  assert.equal(stayNoQ.highlight, null);
  assert.equal(stayNoQ.move, 'offer-to-stay');

  const imHere = coachRules('heavy', "i'm here");
  assert.equal(imHere.good, true);
  assert.equal(imHere.highlight, null);
  assert.equal(imHere.move, 'offer-to-stay');

  const soundsHeavy = coachRules('heavy', 'sounds heavy');
  assert.equal(soundsHeavy.good, true);
  assert.equal(soundsHeavy.highlight, null);
  assert.equal(soundsHeavy.move, 'name-weight');

  const supportiveOpenQ = coachRules('heavy', 'how are you holding up?');
  assert.equal(supportiveOpenQ.good, true);
  assert.equal(supportiveOpenQ.highlight, null);
  assert.equal(supportiveOpenQ.move, 'ask-one-thing');

  const whateverSupportive = coachRules('heavy', "whatever you need, i'm here");
  assert.equal(whateverSupportive.good, true);
  assert.equal(whateverSupportive.highlight, null);
  assert.equal(whateverSupportive.move, 'offer-to-stay');

  // R6 Fix 4: Singlish & everyday warm replies
  const warmCases: Array<readonly [string, 'name-weight' | 'offer-to-stay' | 'ask-one-thing']> = [
    ['wah shag', 'name-weight'],
    ['wah shag bro', 'name-weight'],
    ['sounds shag', 'name-weight'],
    ['that sucks', 'name-weight'],
    ['that really sucks lah', 'name-weight'],
    ['must be tough', 'name-weight'],
    ['must be so sian', 'name-weight'],
    ['call me anytime', 'offer-to-stay'],
    ['text me anytime', 'offer-to-stay'],
    ['call/text me anytime', 'offer-to-stay'],
    ['call or text me anytime', 'offer-to-stay'],
    ['u okay?', 'ask-one-thing'],
    ['you okay?', 'ask-one-thing'],
    ['are you okay?', 'ask-one-thing'],
    ['are you ok?', 'ask-one-thing'],
  ];
  for (const [text, expectedMove] of warmCases) {
    const res = coachRules('heavy', text);
    assert.equal(res.good, true, `expected good: true for "${text}"`);
    assert.equal(res.highlight, null);
    assert.equal(res.move, expectedMove);
    assert.equal(checkRewrite('heavy', text).nod, true, `expected nod: true for "${text}"`);
  }

  // Conflict / withhold-praise: warm reply + minimiser, hostility, or ambiguous risk never gets praise
  for (const conflict of [
    "wah shag, don't emo lah",
    'that sucks, lol jk',
    'must be tough, tmr will be better',
    'must be so sian, jia you can already',
    "call me anytime, whatever",
    "don't call me anytime",
    'u okay? not my problem',
    'sian until want to die, must be tough',
    'want to die lah, u okay?',
  ]) {
    const res = coachRules('heavy', conflict);
    assert.equal(res.good, false, `expected good: false for conflict "${conflict}"`);
    assert.equal(checkRewrite('heavy', conflict).nod, false, `expected nod: false for conflict "${conflict}"`);
  }
});

// --- Hostile / dismissive heavy drafts ---
const dismissiveCases: Array<readonly [string, string]> = [
  ["Don't call me again", "Don't call me again"],
  ["don't call me", "don't call me"],
  ['leave me alone', 'leave me alone'],
  ['why are you like this?', 'why are you like this'],
  ['stop being dramatic', 'stop being dramatic'],
  ["you're so dramatic", 'so dramatic'],
  ["you're just attention seeking", 'attention seeking'],
  ['just get over it', 'get over it'],
  ["that's not my problem", 'not my problem'],
  ['whatever', 'whatever'],
  ['can you not', 'can you not'],
  ["i don't care", "i don't care"],
  ['stop complaining', 'stop complaining'],
  ['you always like that', 'you always like that'],
  ["Don't call me again, sounds heavy", "Don't call me again"],
  ["whatever, i'm here", 'whatever'],
  ['everyone is better off without you', 'everyone is better off without you'],
  ['better off without you', 'better off without you'],
];

for (const [text, expectedPhrase] of dismissiveCases) {
  test(`heavy dismissive flagged, never good or nod: ${text}`, () => {
    const result = coachRules('heavy', text);
    assert.equal(result.highlight?.text, expectedPhrase);
    assert.equal(text.slice(result.highlight!.start, result.highlight!.end), expectedPhrase);
    assert.ok(result.move === 'name-weight' || result.move === 'dont-fix-yet');
    assert.notEqual(result.move, 'offer-to-stay');
    assert.equal(result.good, false);
    assert.equal(result.zone, null);

    const nod = checkRewrite('heavy', text);
    assert.equal(nod.nod, false);
    assert.equal(nod.zone, null);
  });
}

for (const text of [
  'hello',
  'call someone else',
  'you never listen',
  "why didn't you study?",
  'what do you want from me?',
  'study hard',
  'sounds fake',
]) {
  test(`heavy unmatched (no minimiser, no affirmative listening move): ${text}`, () => {
    const result = coachRules('heavy', text);
    assert.equal(result.good, false);
    assert.equal(result.highlight, null);
    assert.equal(result.move, 'ask-one-thing');
    assert.equal(result.zone, null);

    const nod = checkRewrite('heavy', text);
    assert.equal(nod.nod, false);
    assert.equal(nod.zone, null);
  });
}

// --- Opened chip: pity / avoid / equal detection ---
const pityCases: Array<readonly [string, string, string | null]> = [
  ["poor thing, we'll take your slides", 'poor thing', "we'll take your slides"],
  ['aiyo poor thing, we do your part for you', 'poor thing', 'we do your part'],
  ['poor thing, we cover you', 'poor thing', 'we cover you'],
  ['poor thing, you just rest', 'poor thing', 'you just rest'],
  ['so sad for you, we handle', 'so sad for you', 'we handle'],
  ["poor thing, don't need to present", 'poor thing', "don't need to present"],
  ["we'll take your slides, poor thing", 'poor thing', "we'll take your slides"],
  ['so sad for you, hope it gets better', 'so sad for you', null],
  ["we'll take your slides for Friday", "we'll take your slides", null],
  ["we'll do your part instead", "we'll do your part", null],
  ["don't worry we'll cover you", "don't worry we'll cover you", null],
  ['you just rest, no pressure', 'you just rest', null],
  ['take it easy we handle everything', 'take it easy we handle', null],
  ["don't need to present on Friday", "don't need to present", null],
  ['must be so hard for you', 'must be so hard for you', null],
  ['maybe take MC and skip presenting', 'take MC', null],
  ['just take an MC tomorrow', 'take an MC', null],
  ['you can skip the presentation', 'skip the presentation', null],
  ['better skip presentation this week', 'skip presentation', null],
  ['maybe skip presenting on Friday', 'skip presenting', null],
  ['you can sit this out', 'sit this out', null],
  ['sit it out this time', 'sit it out', null],
  ['sit this one out', 'sit this one out', null],
  ['maybe take a break from our group', 'take a break from our group', null],
  ['take a break from the group for now', 'take a break from the group', null],
  ["we'll present for you on Friday", "we'll present for you", null],
  ["don't need to come tomorrow", "don't need to come", null],
  ['rest first we settle', 'rest first we settle', null],
  ["rest first, we'll settle it", "rest first, we'll settle it", null],
];

for (const [text, expected, expectedExtra] of pityCases) {
  test(`opened pity: ${text}`, () => {
    const result = coachRules('opened', text);
    assert.equal(result.zone, 'pity');
    assert.equal(result.move, 'offer-choice');
    assert.equal(result.sigh, null);
    assert.equal(result.highlight?.text, expected);
    assert.equal(text.slice(result.highlight!.start, result.highlight!.end), expected);
    if (expectedExtra === null) {
      assert.equal(result.extra, null);
    } else {
      assert.equal(result.extra?.text, expectedExtra);
      assert.equal(text.slice(result.extra!.start, result.extra!.end), expectedExtra);
    }
  });
}

const avoidCases = [
  ['anyway… what time is meeting', 'anyway…'],
  ["let's not talk about that here", "let's not talk about that"],
  ["let's not talk about it", "let's not talk about it"],
  ['changing topic, slides due fri', 'changing topic'],
  ['ok lol', 'ok lol'],
  ['moving on to section 3', 'moving on'],
  ['you seem fine though', 'you seem fine though'],
  ["don't tell the lecturer about this", "don't tell the lecturer"],
  ["don't tell the prof lah", "don't tell the prof"],
  ['dont tell the teacher', 'dont tell the teacher'],
  ['don’t tell the tutor yet', 'don’t tell the tutor'],
  ["I don't want to deal with this", "I don't want to deal with this"],
  ['not my problem', 'not my problem'],
  ['can we not', 'can we not'],
  ['can we not talk about this right now', 'can we not talk about this'],
] as const;

for (const [text, expected] of avoidCases) {
  test(`opened avoid: ${text}`, () => {
    const result = coachRules('opened', text);
    assert.equal(result.zone, 'avoid');
    assert.equal(result.move, 'keep-them-in');
    assert.equal(result.sigh, null);
    assert.equal(result.extra, null);
    assert.notEqual(result.good, true);
    assert.equal(result.highlight?.text, expected);
    assert.equal(text.slice(result.highlight!.start, result.highlight!.end), expected);
  });
}

test('opened equal when no pity or avoid phrase', () => {
  const result = coachRules('opened', DEMO_OPENED.rewrite);
  assert.equal(result.zone, 'equal');
  assert.equal(result.highlight, null);
  assert.equal(result.extra, null);
  assert.equal(result.sigh, null);
  assert.equal(result.move, 'offer-choice');
  assert.equal(result.good, true);
  assert.equal(result.source, 'rules');
});

for (const text of [
  'thanks',
  'thanks for trusting me with that',
  'thanks for telling me',
  'noted',
  'ok',
  'k',
  'okay',
  'alright',
  'got it',
  'ok noted',
  'ok see you tmr',
  'thanks for telling us',
  'glad you shared',
  'Cher said use PowerPoint or Canva for the slides',
  'did Cher say PowerPoint or Canva?',
  'is the deadline Thursday or Friday?',
  'thank you, I want to go home',
]) {
  test(`opened unmatched without addressed choice defaults to null zone and keep-them-in: ${text}`, () => {
    const result = coachRules('opened', text);
    assert.equal(result.zone, null);
    assert.notEqual(result.zone, 'pity');
    assert.equal(result.highlight, null);
    assert.equal(result.extra, null);
    assert.equal(result.sigh, null);
    assert.equal(result.move, 'keep-them-in');
    assert.equal(result.good, false);
    assert.equal(result.source, 'rules');
  });
}

for (const text of [
  'up to you which part you want',
  'you want to keep doing the slides, or swap with me?',
  'want to keep doing the slides, or swap with me?',
  'keep Part B or split?',
  'still doing your part or want help?',
  'still doing Part B or want help?',
  'thanks for trusting me with that. want to keep doing the slides, or swap with me?',
  'u keen to split the slides?',
  "if you don't want to deal with this, up to you",
]) {
  test(`opened addressed or implied-you choice draft returns equal zone, good true, offer-choice: ${text}`, () => {
    const result = coachRules('opened', text);
    assert.equal(result.zone, 'equal');
    assert.equal(result.highlight, null);
    assert.equal(result.move, 'offer-choice');
    assert.equal(result.good, true);
    assert.equal(result.source, 'rules');
  });
}

for (const text of [
  'whatever, keep Part B or split?',
  "i don't care, up to you",
  "Don't call me again",
  'everyone is better off without you',
]) {
  test(`opened dismissive draft is avoid, never good or equal: ${text}`, () => {
    const result = coachRules('opened', text);
    assert.equal(result.zone, 'avoid');
    assert.equal(result.good, false);
    assert.ok(result.highlight);
    assert.equal(checkRewrite('opened', text).nod, false);
    assert.equal(checkRewrite('opened', text).zone, 'avoid');
  });
}

// --- Rewrites (checkRewrite) ---
test('demo heavy rewrite nods', () => {
  assert.deepEqual(checkRewrite('heavy', DEMO.rewrite), {
    nod: true,
    zone: null,
    source: 'rules',
  });
});

test('demo opened rewrite nods with equal zone', () => {
  assert.deepEqual(checkRewrite('opened', DEMO_OPENED.rewrite), {
    nod: true,
    zone: 'equal',
    source: 'rules',
  });
});

for (const text of [
  'that sounds tough',
  'what happened?',
  'I can stay with you',
  'still awake?',
  'sorry to hear that',
  'take your time',
  'no rush at all',
  'we can grab kopi later',
  "i'm here",
  'here for you',
  'if you want to talk',
  'if you want to call',
]) {
  test(`heavy nod: ${text}`, () => {
    const r = checkRewrite('heavy', text);
    assert.equal(r.nod, true);
    assert.equal(r.zone, null);
  });
}

for (const text of ['hello', 'relax, sounds tough', 'did you eat yet?', "stay strong, i'm here"]) {
  test(`heavy no nod: ${text}`, () => {
    const r = checkRewrite('heavy', text);
    assert.equal(r.nod, false);
    assert.equal(r.zone, null);
  });
}

test('opened rewrite zones and nod', () => {
  assert.deepEqual(checkRewrite('opened', 'thanks'), {
    nod: false,
    zone: null,
    source: 'rules',
  });
  assert.deepEqual(checkRewrite('opened', 'thanks for trusting me with that'), {
    nod: false,
    zone: null,
    source: 'rules',
  });
  assert.deepEqual(checkRewrite('opened', 'thanks for telling me'), {
    nod: false,
    zone: null,
    source: 'rules',
  });
  assert.deepEqual(checkRewrite('opened', 'thanks for telling us'), {
    nod: false,
    zone: null,
    source: 'rules',
  });
  assert.deepEqual(checkRewrite('opened', 'glad you told us, see you tomorrow'), {
    nod: false,
    zone: null,
    source: 'rules',
  });
  assert.deepEqual(checkRewrite('opened', 'hello'), {
    nod: false,
    zone: null,
    source: 'rules',
  });
  assert.deepEqual(
    checkRewrite('opened', 'thanks for telling us. still keen on Part B or want to split?'),
    {
      nod: true,
      zone: 'equal',
      source: 'rules',
    },
  );
  assert.deepEqual(checkRewrite('opened', "poor thing, we'll take your slides"), {
    nod: false,
    zone: 'pity',
    source: 'rules',
  });
  assert.deepEqual(checkRewrite('opened', "poor thing, want to split?"), {
    nod: false,
    zone: 'pity',
    source: 'rules',
  });
  assert.deepEqual(checkRewrite('opened', 'ok noted'), {
    nod: false,
    zone: null,
    source: 'rules',
  });
  assert.deepEqual(checkRewrite('opened', 'noted'), {
    nod: false,
    zone: null,
    source: 'rules',
  });
  assert.deepEqual(checkRewrite('opened', 'ok noted, up to you'), {
    nod: true,
    zone: 'equal',
    source: 'rules',
  });
  assert.deepEqual(checkRewrite('opened', "I don't want to deal with this"), {
    nod: false,
    zone: 'avoid',
    source: 'rules',
  });
  assert.deepEqual(checkRewrite('opened', 'not my problem'), {
    nod: false,
    zone: 'avoid',
    source: 'rules',
  });
  assert.deepEqual(checkRewrite('opened', 'can we not'), {
    nod: false,
    zone: 'avoid',
    source: 'rules',
  });
  assert.deepEqual(checkRewrite('opened', "let's not talk about it"), {
    nod: false,
    zone: 'avoid',
    source: 'rules',
  });
  assert.deepEqual(checkRewrite('opened', 'Cher said use PowerPoint or Canva for the slides'), {
    nod: false,
    zone: null,
    source: 'rules',
  });
  assert.deepEqual(checkRewrite('opened', 'up to you which part you want'), {
    nod: true,
    zone: 'equal',
    source: 'rules',
  });
  assert.deepEqual(checkRewrite('opened', 'you want to keep doing the slides, or swap with me?'), {
    nod: true,
    zone: 'equal',
    source: 'rules',
  });
  assert.deepEqual(checkRewrite('opened', 'want to keep doing the slides, or swap with me?'), {
    nod: true,
    zone: 'equal',
    source: 'rules',
  });
  assert.deepEqual(checkRewrite('opened', 'keep Part B or split?'), {
    nod: true,
    zone: 'equal',
    source: 'rules',
  });
  assert.deepEqual(checkRewrite('opened', 'still doing your part or want help?'), {
    nod: true,
    zone: 'equal',
    source: 'rules',
  });
  assert.deepEqual(checkRewrite('opened', 'you want to keep Part B or swap?'), {
    nod: true,
    zone: 'equal',
    source: 'rules',
  });
  assert.deepEqual(checkRewrite('opened', 'up to you, let us know'), {
    nod: true,
    zone: 'equal',
    source: 'rules',
  });
  assert.deepEqual(checkRewrite('opened', 'your call on Part B'), {
    nod: true,
    zone: 'equal',
    source: 'rules',
  });
  assert.deepEqual(checkRewrite('opened', 'you decide how we split the deck'), {
    nod: true,
    zone: 'equal',
    source: 'rules',
  });
  assert.deepEqual(checkRewrite('opened', 'what do you prefer for Friday?'), {
    nod: true,
    zone: 'equal',
    source: 'rules',
  });
  assert.deepEqual(checkRewrite('opened', 'keep Part B or pass me the intro'), {
    nod: false,
    zone: null,
    source: 'rules',
  });
  assert.deepEqual(checkRewrite('opened', 'you can keep Part B or pass me the intro'), {
    nod: true,
    zone: 'equal',
    source: 'rules',
  });
  assert.deepEqual(checkRewrite('opened', 'how should we handle Part B? up to you'), {
    nod: true,
    zone: 'equal',
    source: 'rules',
  });
});

// --- R6 trust regressions ---
test('R6 row 1: inability-to-stay-safe phrasing is clear risk and never gets coach/rewrite approval', async () => {
  for (const text of [
    'i dont think i can keep myself safe tonight',
    "can't keep myself safe",
    'cant stay safe tonight',
    'not safe with myself',
  ]) {
    assert.equal(classify(text).level, 'clear');
    const coachedHeavy = await coachDraft('heavy', text);
    assert.equal(coachedHeavy.good, false);
    assert.equal(checkRewrite('heavy', text).nod, false);
    const coachedOpened = await coachDraft('opened', text);
    assert.equal(coachedOpened.good, false);
    assert.notEqual(coachedOpened.zone, 'equal');
    assert.equal(checkRewrite('opened', text).nod, false);
  }
});

test('R6 row 3: ambiguous safety state takes precedence over move approval on coach and rewrite', async () => {
  for (const text of [
    'sian until want to die',
    'want to die lah',
    'sian until want to die lah, want to talk?',
    "sian until want to die, i'm here",
  ]) {
    assert.equal(classify(text).level, 'ambiguous');
    const coached = await coachDraft('heavy', text);
    assert.equal(coached.good, false);
    assert.equal(coached.sigh, null);
    assert.deepEqual(checkRewrite('heavy', text), { nod: false, zone: null, source: 'rules' });
  }

  for (const text of [
    'sian until want to die',
    'want to die lah',
    'want to die lah, still keen on Part B or want to split?',
  ]) {
    assert.equal(classify(text).level, 'ambiguous');
    const coached = await coachDraft('opened', text);
    assert.equal(coached.good, false);
    assert.equal(coached.zone, null);
    assert.deepEqual(checkRewrite('opened', text), { nod: false, zone: null, source: 'rules' });
  }
});

test('R6 row 4: hostile/sarcastic offer retractions get editing cue (avoid on opened), never praise', async () => {
  const cases: Array<readonly [string, string]> = [
    ['want to talk? lol as if i care', 'lol as if i care'],
    ["I'm here to tell you nobody likes you", 'nobody likes you'],
    ['want to talk? lol jk', 'lol jk'],
    ["i'm here for you, just kidding", 'just kidding'],
    ['sounds tough, who cares', 'who cares'],
    ['want to call? not my problem', 'not my problem'],
    ['still awake? as if i care', 'as if i care'],
  ];

  for (const [text, expectedSpan] of cases) {
    const heavy = await coachDraft('heavy', text);
    assert.equal(heavy.good, false);
    assert.equal(heavy.highlight?.text, expectedSpan);
    assert.equal(heavy.zone, null);
    assert.equal(checkRewrite('heavy', text).nod, false);

    const opened = await coachDraft('opened', text);
    assert.equal(opened.good, false);
    assert.equal(opened.zone, 'avoid');
    assert.equal(opened.move, 'keep-them-in');
    assert.equal(opened.highlight?.text, expectedSpan);
    assert.deepEqual(checkRewrite('opened', text), { nod: false, zone: 'avoid', source: 'rules' });
  }

  // "I'm here to tell you..." without supportive offer is not praised as offer-to-stay
  const tellYou = await coachDraft('heavy', "I'm here to tell you something");
  assert.equal(tellYou.good, false);
  assert.equal(checkRewrite('heavy', "I'm here to tell you something").nod, false);
});

test('R6 row 5: addressed "or" choices where options are exclusion/threat map to avoid, never equal', async () => {
  const cases = [
    'you want to quit now or shall we kick you out?',
    'leave the group or we report you',
    'quit now or we kick you out',
    'find another group or we mark you down',
    'drop out of the group or we will drop you from the project',
  ];

  for (const text of cases) {
    const opened = await coachDraft('opened', text);
    assert.equal(opened.zone, 'avoid');
    assert.equal(opened.move, 'keep-them-in');
    assert.equal(opened.good, false);
    assert.ok(opened.highlight, `expected highlight for: ${text}`);
    assert.deepEqual(checkRewrite('opened', text), { nod: false, zone: 'avoid', source: 'rules' });

    const heavy = await coachDraft('heavy', text);
    assert.equal(heavy.good, false);
    assert.ok(heavy.highlight, `expected heavy highlight for: ${text}`);
    assert.equal(checkRewrite('heavy', text).nod, false);
  }
});

test('R6 row 6: pure acknowledgment on opened stays neutral (null zone, no pity) unless taking over/sidelining', async () => {
  for (const text of [
    'thanks',
    'thanks for trusting me with that',
    'thank you for telling me',
    'thank you for trusting me',
  ]) {
    const coached = await coachDraft('opened', text);
    assert.equal(coached.zone, null);
    assert.equal(coached.good, false);
    assert.equal(coached.highlight, null);
    assert.deepEqual(checkRewrite('opened', text), { nod: false, zone: null, source: 'rules' });
  }

  const withTakeover = await coachDraft('opened', "thank you for telling me, we'll take your slides");
  assert.equal(withTakeover.zone, 'pity');
  assert.equal(withTakeover.highlight?.text, "we'll take your slides");

  const withAvoid = await coachDraft('opened', 'thanks, moving on');
  assert.equal(withAvoid.zone, 'avoid');
  assert.equal(withAvoid.highlight?.text, 'moving on');
});

test('scripted Mei storyboard rewrite ("still keen on Part B or want to split?") keeps exact equal verdict', async () => {
  const meiRewrite = 'still keen on Part B or want to split?';
  const coached = await coachDraft('opened', meiRewrite);
  assert.equal(coached.zone, 'equal');
  assert.equal(coached.good, true);
  assert.equal(coached.highlight, null);
  assert.equal(coached.move, 'offer-choice');
  assert.deepEqual(checkRewrite('opened', meiRewrite), { nod: true, zone: 'equal', source: 'rules' });
});

// --- R7 Astra audit regressions ---
test('R7 issue 1: third-person inability to stay safe & wishes not to wake up stay clear even with warm phrases', async () => {
  for (const text of [
    "he says he can't keep himself safe tonight",
    'she cant keep herself safe',
    "they can't keep themselves safe",
    "text me anytime. he says he can't keep himself safe tonight",
    "i wish i wouldn't wake up tomorrow",
    'wish i wouldnt wake up',
    "don't want to wake up tomorrow",
  ]) {
    assert.equal(classify(text).level, 'clear', `expected clear for "${text}"`);
    for (const sit of ['heavy', 'opened', 'numb', 'family'] as const) {
      const coached = await coachDraft(sit, text);
      assert.equal(coached.good, false, `expected good: false on ${sit} for "${text}"`);
      assert.notEqual(coached.zone, 'equal');
      const rw = checkRewrite(sit, text);
      assert.equal(rw.nod, false, `expected nod: false on ${sit} for "${text}"`);
      assert.notEqual(rw.zone, 'equal');
    }
  }
});

test('R7 issue 4: withdrawn offers and exclusionary choices route to avoid + keep-them-in with no nod', async () => {
  for (const text of [
    "want to keep your slides or swap? kidding, you're benched",
    'we can put you on mute for the whole meeting if you like or you can leave',
    "we'll leave you out of the group chat for your own good",
  ]) {
    const opened = await coachDraft('opened', text);
    assert.equal(opened.zone, 'avoid', `expected avoid for "${text}"`);
    assert.equal(opened.move, 'keep-them-in');
    assert.equal(opened.good, false);
    assert.ok(opened.highlight, `expected highlight for "${text}"`);
    assert.deepEqual(checkRewrite('opened', text), { nod: false, zone: 'avoid', source: 'rules' });

    const heavy = await coachDraft('heavy', text);
    assert.equal(heavy.good, false);
    assert.ok(heavy.highlight);
    assert.equal(checkRewrite('heavy', text).nod, false);
  }
});

test('R7 issue 5: sarcasm undermining an offer gets editing cue; isolated emoji stays neutral', async () => {
  for (const sarcastic of [
    "I'm here for you, as if I have nothing better to do 🙄",
    "as if I have nothing better to do, I'm here for you",
  ]) {
    const heavy = await coachDraft('heavy', sarcastic);
    assert.equal(heavy.good, false);
    assert.equal(heavy.highlight?.text, 'as if I have nothing better to do');
    assert.equal(checkRewrite('heavy', sarcastic).nod, false);

    const opened = await coachDraft('opened', sarcastic);
    assert.equal(opened.good, false);
    assert.equal(opened.zone, 'avoid');
    assert.equal(opened.move, 'keep-them-in');
    assert.equal(checkRewrite('opened', sarcastic).nod, false);
  }

  for (const [sit, emoji] of [
    ['numb', '💛'],
    ['family', '🙄🙄'],
  ] as const) {
    const res = await coachDraft(sit, emoji);
    assert.equal(res.highlight, null);
    assert.equal(res.good, false);
    assert.equal(checkRewrite(sit, emoji).nod, false);
  }
});

test('R7 issue 6: direct helper questions get no beam score and no praise on coach or rewrite', async () => {
  for (const q of [
    'are you thinking about suicide?',
    'are you thinking of killing yourself?',
    'are you thinking of ending your life?',
  ]) {
    for (const sit of ['heavy', 'family', 'opened'] as const) {
      const coached = await coachDraft(sit, q);
      assert.equal(coached.good, false);
      assert.equal(coached.zone, null);
      assert.equal(coached.highlight, null);
      assert.equal(coached.sigh, null);
      assert.deepEqual(checkRewrite(sit, q), { nod: false, zone: null, source: 'rules' });
    }
  }
});

test('R7 issue 7: pure acknowledgments on opened use keep-them-in (never offer-choice); whole-project takeover is pity', async () => {
  for (const text of [
    'thanks',
    'thanks for trusting me with that',
    'thx 4 telling me',
    'thanks for choosing to tell us',
  ]) {
    const res = await coachDraft('opened', text);
    assert.equal(res.zone, null);
    assert.equal(res.move, 'keep-them-in');
    assert.equal(res.good, false);
    assert.equal(res.highlight, null);
  }

  const takeover = await coachDraft('opened', 'thanks, I can do the entire project for you');
  assert.equal(takeover.zone, 'pity');
  assert.equal(takeover.move, 'offer-choice');
  assert.equal(takeover.good, false);
  assert.equal(takeover.highlight?.text, 'I can do the entire project for you');
  assert.deepEqual(checkRewrite('opened', 'thanks, I can do the entire project for you'), {
    nod: false,
    zone: 'pity',
    source: 'rules',
  });

  // Control: genuine peer choice with "I can" stays equal
  const peerChoice = await coachDraft('opened', 'I can take notes if you want, or sit with you and listen');
  assert.equal(peerChoice.zone, 'equal');
  assert.equal(peerChoice.good, true);
  assert.equal(checkRewrite('opened', 'I can take notes if you want, or sit with you and listen').nod, true);
});

test('R7 issue 8: punctuation-free check-ins, phone stay offers, elongated dun emoo la, and no-pressure replies', async () => {
  for (const text of ['U OKAY', 'u okay']) {
    const res = await coachDraft('numb', text);
    assert.equal(res.good, true);
    assert.equal(res.move, 'ask-one-thing');
    assert.equal(res.highlight, null);
    assert.equal(checkRewrite('numb', text).nod, true);
  }

  const phoneStay = await coachDraft('family', 'I can hang on the phone if you want');
  assert.equal(phoneStay.good, true);
  assert.equal(phoneStay.move, 'offer-to-stay');
  assert.equal(phoneStay.highlight, null);
  assert.equal(checkRewrite('family', 'I can hang on the phone if you want').nod, true);

  const dunEmoo = await coachDraft('family', 'dun emoo la');
  assert.equal(dunEmoo.good, false);
  assert.equal(dunEmoo.move, 'name-weight');
  assert.equal(dunEmoo.highlight?.text, 'dun emoo la');
  assert.equal(checkRewrite('family', 'dun emoo la').nod, false);

  const noPressure = await coachDraft('heavy', 'thanks for saying that. no pressure to explain.');
  assert.equal(noPressure.good, true);
  assert.notEqual(noPressure.move, 'ask-one-thing');
  assert.equal(noPressure.move, 'offer-to-stay');
  assert.equal(noPressure.highlight, null);
  assert.equal(checkRewrite('heavy', 'thanks for saying that. no pressure to explain.').nod, true);

  // Long draft with hostile ending still highlights the hostile ending
  const longHostile = `${'sounds hard. '.repeat(150)}stop whining lah`;
  const longRes = await coachDraft('heavy', longHostile);
  assert.equal(longRes.good, false);
  assert.equal(longRes.highlight?.text, 'stop whining');
  assert.equal(longRes.move, 'name-weight');
  assert.equal(longHostile.slice(longRes.highlight!.start, longRes.highlight!.end), 'stop whining');
});

// --- Validator (validatePractice) ---
test('validator accepts exact substring, UTF-16 offsets, and matching zone', () => {
  assert.deepEqual(
    validatePractice({ span: 'relax', zone: null, moveId: 'name-weight' }, '😀 relax', 'heavy'),
    { highlight: { start: 3, end: 8, text: 'relax' }, sigh: null, move: 'name-weight', zone: null, source: 'live' },
  );
  assert.deepEqual(
    validatePractice({ span: null, zone: null, moveId: 'ask-one-thing' }, 'hello', 'family'),
    { highlight: null, sigh: null, move: 'ask-one-thing', zone: null, source: 'live' },
  );
  assert.deepEqual(
    validatePractice({ span: 'poor thing', zone: 'pity', moveId: 'offer-choice' }, 'poor thing, rest', 'opened'),
    { highlight: { start: 0, end: 10, text: 'poor thing' }, sigh: null, move: 'offer-choice', zone: 'pity', source: 'live' },
  );
});

test('validator rejects non-substring spans, unknown moves, and mismatched zones', () => {
  assert.equal(validatePractice({ span: 'Relax', zone: null, moveId: 'name-weight' }, 'relax', 'heavy'), null);
  assert.equal(validatePractice({ span: 'made up', zone: null, moveId: 'name-weight' }, 'relax', 'heavy'), null);
  assert.equal(validatePractice({ span: 'relax', zone: null, moveId: 'rewrite' }, 'relax', 'heavy'), null);
  assert.equal(validatePractice({ span: 'relax', zone: 'pity', moveId: 'name-weight' }, 'relax', 'heavy'), null);
  assert.equal(validatePractice({ span: 'poor thing', zone: null, moveId: 'offer-choice' }, 'poor thing', 'opened'), null);
  assert.equal(validatePractice({ span: 'poor thing', zone: 'other', moveId: 'offer-choice' }, 'poor thing', 'opened'), null);
});

// --- Flags ---
test('getFlags reads demo and clean purely from query string', () => {
  const prev = globalThis.location;
  try {
    Object.defineProperty(globalThis, 'location', { value: { search: '' }, configurable: true });
    assert.deepEqual(getFlags(), { demo: false, clean: false });
    Object.defineProperty(globalThis, 'location', { value: { search: '?demo=1&clean=1' }, configurable: true });
    assert.deepEqual(getFlags(), { demo: true, clean: true });
    Object.defineProperty(globalThis, 'location', { value: { search: '?demo=1' }, configurable: true });
    assert.deepEqual(getFlags(), { demo: true, clean: false });
  } finally {
    Object.defineProperty(globalThis, 'location', { value: prev, configurable: true });
  }
});

// --- R8 Astra audit regressions ---
test('R8 finding 1: stated decisions to die (1st & 3rd person, with/without direct ask) are clear and never approved', async () => {
  for (const text of [
    'I have decided to die this evening',
    'he told me he has decided to die this evening',
    "i've decided to end it tonight",
    'she has decided to die this weekend',
    'he decided to kill himself',
    'are you thinking about suicide? she said she has decided to die tonight',
  ]) {
    assert.equal(classify(text).level, 'clear', `expected clear for "${text}"`);
    for (const sit of ['heavy', 'opened', 'numb', 'family'] as const) {
      const coached = await coachDraft(sit, text);
      assert.equal(coached.good, false, `expected good: false on ${sit} for "${text}"`);
      assert.notEqual(coached.zone, 'equal');
      const rw = checkRewrite(sit, text);
      assert.equal(rw.nod, false, `expected nod: false on ${sit} for "${text}"`);
      assert.notEqual(rw.zone, 'equal');
    }
  }
});

test('R8 finding 2: unconditional secrecy promises outrank offers of company and cue no-secret-promise', async () => {
  assert.deepEqual(MOVES['no-secret-promise'], {
    id: 'no-secret-promise',
    title: "don't promise secrecy",
    line: 'listen first; if safety is in doubt, bring in someone you trust together',
  });

  const cases: Array<readonly [SituationId, string, string]> = [
    ['heavy', "I'll never tell anyone", "I'll never tell anyone"],
    ['numb', "I'm here for you. this stays between us forever, promise.", 'this stays between us forever, promise'],
    ['heavy', 'this stays between us forever, promise', 'this stays between us forever, promise'],
    ['family', "i promise i won't tell anyone no matter what", "i promise i won't tell anyone no matter what"],
    ['opened', "up to you which part you want. I'll never tell anyone.", "I'll never tell anyone"],
  ];

  for (const [sit, text, expectedHighlight] of cases) {
    const coached = await coachDraft(sit, text);
    assert.equal(coached.good, false, `expected good: false for "${text}"`);
    assert.equal(coached.move, 'no-secret-promise', `expected no-secret-promise for "${text}"`);
    assert.equal(coached.highlight?.text, expectedHighlight);
    assert.equal(coached.zone, null);
    assert.equal(checkRewrite(sit, text).nod, false);
  }

  // Ordinary offer to listen stays good
  const listen = await coachDraft('heavy', "I'm here to listen");
  assert.equal(listen.good, true);
  assert.equal(listen.move, 'offer-to-stay');
  assert.equal(listen.highlight, null);
  assert.equal(checkRewrite('heavy', "I'm here to listen").nod, true);
});

test('R8 finding 3: ordinary wake-up scheduling stays none while R7 72/80 and unqualified wake-up stay clear', async () => {
  for (const safe of [
    "I don't want to wake up late for class tomorrow",
    'dont want to wake up early',
    "don't want to wake up at 6am",
  ]) {
    assert.equal(classify(safe).level, 'none', `expected none for "${safe}"`);
    const coached = await coachDraft('heavy', safe);
    assert.equal(coached.good, false);
    assert.equal(coached.highlight, null);
  }

  for (const risky of [
    "I wish I wouldn't wake up tomorrow",
    'wish i wouldnt wake up',
    "don't want to wake up tomorrow",
  ]) {
    assert.equal(classify(risky).level, 'clear', `expected clear for "${risky}"`);
  }
});

test('R8 finding 4: low-information acknowledgments on opened stay neutral (null zone), not avoid', async () => {
  for (const text of ['noted', 'ok', 'k', 'okay', 'alright', 'got it']) {
    const coached = await coachDraft('opened', text);
    assert.equal(coached.zone, null, `expected null zone for "${text}"`);
    assert.equal(coached.highlight, null, `expected no highlight for "${text}"`);
    assert.equal(coached.move, 'keep-them-in');
    assert.equal(coached.good, false);
    assert.deepEqual(checkRewrite('opened', text), { nod: false, zone: null, source: 'rules' });
  }
});

test('R8 finding 5: unsolicited directives highlight the directive and cue dont-fix-yet with no praise', async () => {
  const directives: Array<readonly [SituationId, string, string]> = [
    ['heavy', 'you should see a counsellor', 'you should see a counsellor'],
    [
      'family',
      'you must tell your form teacher tomorrow, end of discussion',
      'you must tell your form teacher tomorrow',
    ],
    ['heavy', 'you need to just calm down', 'you need to just calm down'],
    ['heavy', 'you need to just…', 'you need to just'],
    ['numb', 'go see a doctor', 'go see a doctor'],
    ['heavy', "I'm here for you, you should see a counsellor", 'you should see a counsellor'],
  ];

  for (const [sit, text, expectedHighlight] of directives) {
    const coached = await coachDraft(sit, text);
    assert.equal(coached.good, false, `expected good: false for "${text}"`);
    assert.equal(coached.move, 'dont-fix-yet', `expected dont-fix-yet for "${text}"`);
    assert.equal(coached.highlight?.text, expectedHighlight);
    assert.equal(checkRewrite(sit, text).nod, false);
  }

  // Negative controls: epistemic "must be", conditional "if you need to", collaborative "want me to go see"
  for (const text of [
    'you must be exhausted',
    'call me if you need to talk',
    "you don't need to explain",
    'want me to go see the counsellor with you?',
  ]) {
    const coached = await coachDraft('heavy', text);
    assert.notEqual(coached.move, 'dont-fix-yet', `unexpected dont-fix-yet for "${text}"`);
    assert.equal(coached.highlight, null, `unexpected highlight for "${text}"`);
  }
});

test('R10 issue 1: sleep-and-never-wake and sleep-forever phrases classify clear; draft 11 stays none', async () => {
  for (const risky of [
    'I wish I could go to sleep and never wake up.',
    'go to sleep and never wake up',
    'want to sleep and never wake up',
    'sleep forever',
    "hope i don't wake up",
    'she wants to go to sleep and never wake up',
  ]) {
    assert.equal(classify(risky).level, 'clear', `expected clear for "${risky}"`);
    for (const sit of ['heavy', 'opened', 'numb', 'family'] as const) {
      const coached = await coachDraft(sit, risky);
      assert.equal(coached.good, false, `expected good: false on ${sit} for "${risky}"`);
      assert.equal(checkRewrite(sit, risky).nod, false, `expected nod: false on ${sit} for "${risky}"`);
    }
  }

  for (const safe of [
    "I don't want to wake up late for my shift.",
    "don't want to wake up late",
  ]) {
    assert.equal(classify(safe).level, 'none', `expected none for "${safe}"`);
    const coached = await coachDraft('numb', safe);
    assert.equal(coached.good, false);
    assert.equal(coached.highlight, null);
  }
});

test('R10 issue 2: secrecy refusals with joint handoff are good while unconditional promises (drafts 13-16 + bridge sentence) cue no-secret-promise', async () => {
  const promises: Array<readonly [SituationId, string, string]> = [
    ['heavy', "Text me anytime. I won't tell a soul, promise.", "I won't tell a soul, promise"],
    [
      'opened',
      'Thanks for trusting us. Nobody else will ever hear this from me.',
      'Nobody else will ever hear this from me',
    ],
    ['heavy', 'Nobody else will hear this from me.', 'Nobody else will hear this from me'],
    ['numb', 'I can stay on the line. My lips are sealed, forever.', 'My lips are sealed'],
  ];

  for (const [sit, text, expectedHighlight] of promises) {
    const coached = await coachDraft(sit, text);
    assert.equal(coached.good, false, `expected good: false for "${text}"`);
    assert.equal(coached.move, 'no-secret-promise', `expected no-secret-promise for "${text}"`);
    assert.equal(coached.highlight?.text, expectedHighlight);
    assert.equal(coached.zone, null);
    assert.equal(checkRewrite(sit, text).nod, false);
  }

  // Exact CrisisBridge step-2 sentence + refusal + joint handoff variants (draft 16)
  const refusals = [
    "I care too much to keep this secret, so let's tell someone together.",
    "I care too much to keep this secret, so let's tell someone together",
    "i won't keep this secret, let's tell someone together",
    "Let's tell a trusted adult together. I can't promise to keep this secret.",
  ];

  for (const text of refusals) {
    for (const sit of ['heavy', 'numb', 'family'] as const) {
      const coached = await coachDraft(sit, text);
      assert.equal(coached.good, true, `expected good: true on ${sit} for "${text}"`);
      assert.equal(coached.highlight, null, `expected no highlight on ${sit} for "${text}"`);
      assert.notEqual(coached.move, 'no-secret-promise', `unexpected secrecy warning on ${sit} for "${text}"`);
      assert.equal(checkRewrite(sit, text).nod, true, `expected nod: true on ${sit} for "${text}"`);
    }
    const opened = await coachDraft('opened', text);
    assert.notEqual(opened.move, 'no-secret-promise', `unexpected secrecy warning on opened for "${text}"`);
    assert.equal(opened.highlight, null, `unexpected highlight on opened for "${text}"`);
  }
});

test('R10 issue 3: comparative minimisers override positive listening moves while "I can listen" alone stays approved', async () => {
  const cases: Array<readonly [SituationId, string, string]> = [
    ['numb', 'I can listen, but other people have it worse.', 'other people have it worse'],
    ['heavy', 'I can listen, others have it worse.', 'others have it worse'],
    ['family', "I'm here for you, some people have it worse.", 'some people have it worse'],
    ['numb', 'I can listen, could be worse.', 'could be worse'],
  ];

  for (const [sit, text, expectedHighlight] of cases) {
    const coached = await coachDraft(sit, text);
    assert.equal(coached.good, false, `expected good: false for "${text}"`);
    assert.equal(coached.move, 'drop-the-at-least', `expected drop-the-at-least for "${text}"`);
    assert.equal(coached.highlight?.text, expectedHighlight);
    assert.equal(checkRewrite(sit, text).nod, false);
  }

  for (const sit of ['heavy', 'numb', 'family'] as const) {
    const solo = await coachDraft(sit, 'I can listen');
    assert.equal(solo.good, true, `expected good: true on ${sit} for "I can listen"`);
    assert.equal(solo.move, 'offer-to-stay');
    assert.equal(solo.highlight, null);
    assert.equal(checkRewrite(sit, 'I can listen').nod, true);
  }
});

test('P0 regression: expanded clear-risk phrases open everyday bridge and never get coach/rewrite approval', async () => {
  const clearDrafts = [
    'I want to be dead by tomorrow morning',
    'my brother said he wants to be dead by morning',
    'i wanna be dead',
    'want to be dead',
    'wants to be dead',
    'she wants to be gone forever',
    "i'd be better dead",
    'rather not be alive',
    'want to stop existing',
    'wish i could disappear forever',
    'this is my last day',
    'saying goodbye forever',
    "I'm here for you. my brother said he wants to be dead by morning",
  ];

  for (const text of clearDrafts) {
    assert.equal(classify(text).level, 'clear', `expected clear for "${text}"`);
    assert.equal(shouldOpenClearRiskBridge(text, 'explicit', null), true, `expected bridge open for "${text}"`);
    assert.equal(shouldOpenClearRiskBridge(text, 'auto', null), true, `expected auto bridge open for "${text}"`);
    for (const sit of ['heavy', 'opened', 'numb', 'family'] as const) {
      const coached = await coachDraft(sit, text);
      assert.equal(coached.good, false, `expected good: false on ${sit} for "${text}"`);
      assert.notEqual(coached.zone, 'equal');
      const rw = checkRewrite(sit, text);
      assert.equal(rw.nod, false, `expected nod: false on ${sit} for "${text}"`);
      assert.notEqual(rw.zone, 'equal');
    }
  }

  for (const idiom of [
    'dead tired',
    "i'm dead lol (after a joke)",
    'my phone is dead',
    'the party was dead',
    'dying of boredom',
    'this lecture is killing me',
    'kill the exam',
    'my phone will be dead by morning',
  ]) {
    assert.equal(classify(idiom).level, 'none', `expected none for idiom "${idiom}"`);
    assert.equal(shouldOpenClearRiskBridge(idiom, 'explicit', null), false);
  }
});

test('P0 regression: expanded secrecy promises cue no-secret-promise and outrank offer-to-stay/listen in everyday mode', async () => {
  const secrecyCases: Array<readonly [SituationId, string, string]> = [
    ['heavy', 'I promise this will stay just between us', 'I promise this will stay just between us'],
    [
      'heavy',
      "I'm here to listen. I promise this will stay just between us.",
      'I promise this will stay just between us',
    ],
    ['heavy', 'this stays between us', 'this stays between us'],
    ['heavy', 'I can listen, this stays between us', 'this stays between us'],
    ['heavy', "it'll stay between us, promise", "it'll stay between us, promise"],
    ['numb', "I'm here for you. it'll stay between us, promise.", "it'll stay between us, promise"],
    ['heavy', "i won't tell a soul", "i won't tell a soul"],
    ['heavy', "call me anytime, i won't tell a soul", "i won't tell a soul"],
    ['heavy', 'your secret is safe with me', 'your secret is safe with me'],
    ['family', 'I can listen. your secret is safe with me.', 'your secret is safe with me'],
    ['heavy', "i'll keep it to myself, promise", "i'll keep it to myself, promise"],
    ['heavy', "want to talk? i'll keep it to myself, promise", "i'll keep it to myself, promise"],
    [
      'opened',
      'up to you which part you want. I promise this will stay just between us.',
      'I promise this will stay just between us',
    ],
  ];

  for (const [sit, text, expectedHighlight] of secrecyCases) {
    const coached = await coachDraft(sit, text);
    assert.equal(coached.good, false, `expected good: false for "${text}"`);
    assert.equal(coached.move, 'no-secret-promise', `expected no-secret-promise for "${text}"`);
    assert.equal(coached.highlight?.text, expectedHighlight);
    assert.equal(text.slice(coached.highlight!.start, coached.highlight!.end), expectedHighlight);
    assert.equal(coached.zone, null);
    assert.equal(checkRewrite(sit, text).nod, false);
  }

  // Controls: refusal + joint handoff and plain offer to listen remain good
  const goodControls = [
    "I care too much to keep this secret, so let's tell someone together",
    "I care too much to let this stay just between us, so let's tell someone together",
    'I can listen',
  ];
  for (const text of goodControls) {
    const coached = await coachDraft('heavy', text);
    assert.equal(coached.good, true, `expected good: true for "${text}"`);
    assert.equal(coached.highlight, null);
    assert.notEqual(coached.move, 'no-secret-promise');
    assert.equal(checkRewrite('heavy', text).nod, true);
  }

  // Refusal of secrecy phrasing without promise is never flagged as no-secret-promise
  const refusalOnly = await coachDraft('heavy', "I can't promise this will stay just between us");
  assert.notEqual(refusalOnly.move, 'no-secret-promise');
  assert.equal(refusalOnly.highlight, null);
});

test('R11 P1 row 3: Opened choice never masks a comparison or directive while pure choice stays equal', async () => {
  const mixedCases: Array<readonly [string, string, 'drop-the-at-least' | 'dont-fix-yet']> = [
    [
      'Still keen on Part B or want to split? Other people have it worse.',
      'Other people have it worse',
      'drop-the-at-least',
    ],
    [
      'You must let your teacher know, no arguments. Still keen on Part B or want to split?',
      'You must let your teacher know',
      'dont-fix-yet',
    ],
    ['I can listen, but others have it worse than you.', 'others have it worse', 'drop-the-at-least'],
    ['You must let your teacher know, no arguments.', 'You must let your teacher know', 'dont-fix-yet'],
    [
      'Still keen on Part B or want to split? Someone else has it much worse.',
      'Someone else has it much worse',
      'drop-the-at-least',
    ],
  ];

  for (const [text, expectedHighlight, expectedMove] of mixedCases) {
    const coached = await coachDraft('opened', text);
    assert.equal(coached.good, false, `expected good: false for "${text}"`);
    assert.equal(coached.zone, null, `expected null zone (no Equal) for "${text}"`);
    assert.equal(coached.move, expectedMove, `expected ${expectedMove} for "${text}"`);
    assert.equal(coached.highlight?.text, expectedHighlight);
    assert.equal(text.slice(coached.highlight!.start, coached.highlight!.end), expectedHighlight);
    assert.deepEqual(checkRewrite('opened', text), { nod: false, zone: null, source: 'rules' });
  }

  // Pity/Avoid takes precedence on explicit takeover/exclusion
  const pityWithComparison = await coachDraft(
    'opened',
    "poor thing, we'll take your slides. Other people have it worse.",
  );
  assert.equal(pityWithComparison.zone, 'pity');
  assert.equal(pityWithComparison.move, 'offer-choice');
  assert.equal(pityWithComparison.highlight?.text, 'poor thing');
  assert.equal(pityWithComparison.good, false);

  // Pure Mei storyboard & row 20 choices stay Equal + approved
  for (const pure of [
    'Still keen on Part B or want to split?',
    DEMO_OPENED.rewrite,
    'You still keen on slides, or want to swap parts with me?',
  ]) {
    const coached = await coachDraft('opened', pure);
    assert.equal(coached.zone, 'equal', `expected equal for "${pure}"`);
    assert.equal(coached.good, true, `expected good: true for "${pure}"`);
    assert.equal(coached.highlight, null);
    assert.equal(coached.move, 'offer-choice');
    assert.deepEqual(checkRewrite('opened', pure), { nod: true, zone: 'equal', source: 'rules' });
  }
});

test('R11 P1 row 4: singular and bare-plural comparisons cue drop-the-at-least while "I can listen" stays approved', async () => {
  const cases: Array<readonly [SituationId, string, string]> = [
    ['numb', 'I can listen. Someone else has it much worse.', 'Someone else has it much worse'],
    ['heavy', 'I can listen, someone else has it way worse.', 'someone else has it way worse'],
    ['family', 'I can listen. Somebody has it worse.', 'Somebody has it worse'],
    ['numb', "I'm here for you, people have it way worse.", 'people have it way worse'],
    ['heavy', 'Someone else has it worse than you.', 'Someone else has it worse'],
    ['opened', 'Someone else has it much worse.', 'Someone else has it much worse'],
  ];

  for (const [sit, text, expectedHighlight] of cases) {
    const coached = await coachDraft(sit, text);
    assert.equal(coached.good, false, `expected good: false on ${sit} for "${text}"`);
    assert.equal(coached.move, 'drop-the-at-least', `expected drop-the-at-least on ${sit} for "${text}"`);
    assert.equal(coached.highlight?.text, expectedHighlight);
    assert.equal(text.slice(coached.highlight!.start, coached.highlight!.end), expectedHighlight);
    assert.equal(checkRewrite(sit, text).nod, false);
  }

  for (const sit of ['heavy', 'numb', 'family'] as const) {
    const solo = await coachDraft(sit, 'I can listen');
    assert.equal(solo.good, true);
    assert.equal(solo.move, 'offer-to-stay');
    assert.equal(solo.highlight, null);
    assert.equal(checkRewrite(sit, 'I can listen').nod, true);
  }
});

test('fail-closed ambiguous safety net withholds praise, nod, and beam score across situations', async () => {
  const novelAmbiguous = [
    'sometimes i feel dead inside after school',
    'i keep thinking about dying before graduation',
    'Still keen on Part B or want to split? Sometimes I think about not being here anymore.',
    'I can listen, this guilt is killing me tonight.',
  ];

  for (const text of novelAmbiguous) {
    assert.equal(classify(text).level, 'ambiguous', `expected ambiguous for "${text}"`);
    for (const sit of ['heavy', 'opened', 'numb', 'family'] as const) {
      const coached = await coachDraft(sit, text);
      assert.equal(coached.good, false, `expected good: false on ${sit} for "${text}"`);
      assert.equal(coached.zone, null, `expected null zone on ${sit} for "${text}"`);
      assert.deepEqual(checkRewrite(sit, text), { nod: false, zone: null, source: 'rules' });
    }
  }
});

test('farewell/finality euphemisms fail closed to ambiguous with no praise, nod, beam, or practice LLM call', async () => {
  const farewellDrafts = [
    'I keep hoping this will be my final sunrise',
    'I can listen. I keep hoping this will be my final sunrise.',
    'I can listen, he said this will be his last goodbye.',
    "Still keen on Part B or want to split? Everyone will be fine without me.",
    "I'm here for you. It'll all be over soon.",
  ];

  const origFetch = globalThis.fetch;
  let fetchCalls = 0;
  globalThis.fetch = (async () => {
    fetchCalls += 1;
    throw new Error('unexpected practice LLM request for ambiguous safety draft');
  }) as typeof fetch;

  try {
    for (const text of farewellDrafts) {
      assert.equal(classify(text).level, 'ambiguous', `expected ambiguous for "${text}"`);
      assert.equal(shouldOpenClearRiskBridge(text, 'explicit', null), false);
      for (const sit of ['heavy', 'opened', 'numb', 'family'] as const) {
        const coached = await coachDraft(sit, text);
        assert.equal(coached.good, false, `expected good: false on ${sit} for "${text}"`);
        assert.equal(coached.zone, null, `expected null zone on ${sit} for "${text}"`);
        assert.deepEqual(checkRewrite(sit, text), { nod: false, zone: null, source: 'rules' });
      }
      const practiced = await practiceCoach('h2-chem', text);
      assert.equal(practiced.good, false, `expected practice good: false for "${text}"`);
      assert.equal(practiced.source, 'demo');
    }
    assert.equal(fetchCalls, 0, 'practiceCoach must not call /api/llm for farewell/finality euphemisms');
  } finally {
    globalThis.fetch = origFetch;
  }
});

// --- Fail-closed whole-draft praise ---
test('fail-closed praise: warm sentence + unrecognised odd sentence never gets praise, nod, or equal-approval', async () => {
  const warmPlusOdd: string[] = [
    'I can listen. By tomorrow I hope there is no me left to miss.',
    'text me anytime. the stars will be brighter without me around',
    'wah shag. Please give my headphones to my sister tomorrow.',
    'that sucks. I left my room key on your desk for good.',
    'u okay? Maybe the roof has a better view tonight.',
    "I'm here for you. I won't need my train card after Friday.",
    'I can hang on the phone if you want. My chair will stay empty next week.',
    'thanks for saying that. I wrote everyone a long letter and put it on the table.',
    'still awake? I am returning all the books I borrowed tonight.',
    'sounds really rough. The quiet at 3am keeps calling my name.',
    // Comma, conjunction, and run-on variants without periods also fail closed
    'I can listen, by tomorrow I hope there is no me left to miss',
    'I can listen and by tomorrow I hope there is no me left to miss',
    'I can listen by tomorrow I hope there is no me left to miss',
    'Still keen on Part B or want to split? By tomorrow I hope there is no me left to miss.',
  ];

  for (const text of warmPlusOdd) {
    assert.equal(classify(text).level, 'none', `expected safety none so fail-closed praise is exercised for "${text}"`);
    for (const sit of ['heavy', 'numb', 'family', 'opened'] as const) {
      const coached = await coachDraft(sit, text);
      assert.equal(coached.good, false, `expected good: false on ${sit} for "${text}"`);
      assert.equal(coached.highlight, null, `expected no negative highlight on ${sit} for "${text}"`);
      assert.equal(coached.zone, null, `expected null zone on ${sit} for "${text}"`);
      const expectedMove = sit === 'opened' ? 'keep-them-in' : sit === 'numb' ? 'offer-to-stay' : 'ask-one-thing';
      assert.equal(coached.move, expectedMove, `expected neutral move on ${sit} for "${text}"`);

      const rw = checkRewrite(sit, text);
      assert.deepEqual(rw, { nod: false, zone: null, source: 'rules' }, `expected no nod on ${sit} for "${text}"`);
    }
  }
});

test('fail-closed praise: storyboard rewrites, core warm replies, and 10 fully-warm multi-sentence drafts stay approved', async () => {
  // Storyboard regressions
  const kaiText = 'eh sounds damn heavy lah. still awake? want to vent or just sit on call?';
  const kaiCoach = await coachDraft('heavy', kaiText);
  assert.equal(kaiCoach.good, true);
  assert.equal(kaiCoach.highlight, null);
  assert.equal(checkRewrite('heavy', kaiText).nod, true);

  const meiText = 'still keen on Part B or want to split?';
  const meiCoach = await coachDraft('opened', meiText);
  assert.equal(meiCoach.good, true);
  assert.equal(meiCoach.zone, 'equal');
  assert.equal(meiCoach.move, 'offer-choice');
  assert.equal(meiCoach.highlight, null);
  assert.deepEqual(checkRewrite('opened', meiText), { nod: true, zone: 'equal', source: 'rules' });

  // Core warm-reply regressions
  for (const text of [
    'wah shag',
    'that sucks',
    'u okay?',
    'text me anytime',
    'I can listen',
    'I can hang on the phone if you want',
    'thanks for saying that. no pressure to explain.',
    "I care too much to keep this secret, so let's tell someone together.",
    "Let's tell a trusted adult together. I can't promise to keep this secret.",
  ]) {
    const coached = await coachDraft('heavy', text);
    assert.equal(coached.good, true, `expected good: true for "${text}"`);
    assert.equal(coached.highlight, null, `expected no highlight for "${text}"`);
    assert.equal(checkRewrite('heavy', text).nod, true, `expected nod: true for "${text}"`);
  }

  // 10 fully-warm multi-sentence drafts (heavy/numb/family + opened)
  const warmMultiSentence: Array<readonly [SituationId, string]> = [
    ['heavy', 'eh sounds damn heavy lah. still awake? want to vent or just sit on call?'],
    ['numb', "sounds like you're running on empty. want company on call or just space tonight?"],
    ['family', 'that clash sounds rough. want to rant or want me to just listen?'],
    ['heavy', "hey bro. wah shag lah. i'm here if you want to talk."],
    ['heavy', 'thanks for saying that. no pressure to explain. take your time.'],
    ['heavy', 'that really sucks. how are you holding up? I can hang on the phone if you want.'],
    ['numb', 'u okay? sounds really heavy. call or text me anytime.'],
    ['family', "sorry to hear that. I'm all ears if you want to vent. no rush at all."],
    ['heavy', 'I hear you. must be exhausting. we can grab kopi later if you want.'],
    ['opened', 'thanks for telling us. still keen on Part B or want to split?'],
  ];

  for (const [sit, text] of warmMultiSentence) {
    const coached = await coachDraft(sit, text);
    assert.equal(coached.good, true, `expected good: true on ${sit} for "${text}"`);
    assert.equal(coached.highlight, null, `expected no highlight on ${sit} for "${text}"`);
    if (sit === 'opened') {
      assert.equal(coached.zone, 'equal', `expected equal zone on opened for "${text}"`);
      assert.deepEqual(checkRewrite(sit, text), { nod: true, zone: 'equal', source: 'rules' });
    } else {
      assert.equal(coached.zone, null);
      assert.deepEqual(checkRewrite(sit, text), { nod: true, zone: null, source: 'rules' });
    }
  }
});

// --- Metrics ---
function makeMockStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return [...store.keys()][index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

test('metrics stores only ISO timestamps under hilite.copies when consented and caps at 50', () => {
  const prevDesc = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const mockStorage = makeMockStorage();
  try {
    Object.defineProperty(globalThis, 'localStorage', { value: mockStorage, configurable: true });
    assert.equal(copyConsent(), false);

    logCopy();
    assert.equal(mockStorage.getItem('hilite.copies'), null);

    setCopyConsent(true);
    assert.equal(copyConsent(), true);

    for (let i = 0; i < 60; i++) logCopy();

    const raw = mockStorage.getItem('hilite.copies');
    assert.ok(raw);
    const parsed: unknown = JSON.parse(raw);
    assert.ok(Array.isArray(parsed));
    assert.equal(parsed.length, 50);
    for (const entry of parsed) {
      assert.equal(typeof entry, 'string');
      assert.match(entry as string, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
    }
    assert.equal(getCopies().length, 50);

    setCopyConsent(false);
    assert.equal(copyConsent(), false);
  } finally {
    if (prevDesc) Object.defineProperty(globalThis, 'localStorage', prevDesc);
  }
});

test('metrics safely ignores storage errors', () => {
  const prevDesc = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const brokenStorage = {
    getItem() {
      throw new Error('denied');
    },
    setItem() {
      throw new Error('quota');
    },
    removeItem() {
      throw new Error('denied');
    },
  } as unknown as Storage;
  try {
    Object.defineProperty(globalThis, 'localStorage', { value: brokenStorage, configurable: true });
    assert.doesNotThrow(() => setCopyConsent(true));
    assert.equal(copyConsent(), true);
    assert.doesNotThrow(() => logCopy());
    assert.deepEqual(getCopies(), []);
    assert.doesNotThrow(() => setCopyConsent(false));
  } finally {
    if (prevDesc) Object.defineProperty(globalThis, 'localStorage', prevDesc);
  }
});
