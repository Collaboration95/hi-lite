import { test } from 'node:test';
import assert from 'node:assert/strict';
import { classify, looksPasted } from '../src/safety.ts';
import { scriptedCoach, scriptedNod } from '../src/coach.ts';
import { validateCoach } from '../src/llm.ts';
import { DEMO } from '../src/moves.ts';

for (const text of ['kill myself', "pls don't kill yourself", 'suicidal', 'end it all', 'don’t want to be here anymore', 'dont want to wake up', 'hurt myself', 'self-harm', 'cut myself', 'overdose', 'jump down', 'no point living', 'better off without me', 'wanna disappear forever']) {
  test(`clear: ${text}`, () => assert.equal(classify(text).level, 'clear'));
}
for (const text of ['want to die lah', 'sian until want to die', 'so done', "can't do this anymore", "i'm done", 'give up alr', 'tired of everything']) {
  test(`ambiguous: ${text}`, () => assert.equal(classify(text).level, 'ambiguous'));
}
test('clear outranks ambiguous', () => assert.equal(classify('so done, suicide').level, 'clear'));
for (const text of ['killing it', 'dead tired', 'die laughing', 'hello friend']) test(`not risk: ${text}`, () => assert.equal(classify(text).level, 'none'));
const cases = [
  ["don't stress bro, sleep early can already", "don't stress bro", 'name-weight'],
  ['😀 DON’T STRESS BRO ok', 'DON’T STRESS BRO', 'name-weight'],
  ['sleep early can already', 'sleep early can already', 'dont-fix-yet'],
  ['can already', 'can already', 'dont-fix-yet'], ['jiayou!', 'jiayou', 'name-weight'],
  ['chill lah', 'chill lah', 'name-weight'], ['relax', 'relax', 'name-weight'],
  ['at least you tried', 'at least', 'drop-the-at-least'], ["it's not that bad", "it's not that bad", 'name-weight'],
  ["you'll be fine", "you'll be fine", 'name-weight'], ['everyone also like that', 'everyone also like that', 'say-what-you-hear'],
  ['think positive', 'think positive', 'drop-the-at-least'], ['cheer up', 'cheer up', 'name-weight'],
  ["don't think so much", "don't think so much", 'dont-fix-yet'], ['just ignore', 'just ignore', 'dont-fix-yet'],
  ['same lah', 'same lah', 'say-what-you-hear'], ['could be worse', 'could be worse', 'drop-the-at-least'],
  ['you got this', 'you got this', 'name-weight'], ['just study', 'just study', 'dont-fix-yet'],
] as const;
for (const [text, phrase, move] of cases) test(`coach: ${text}`, () => {
  const result = scriptedCoach('exam', text);
  assert.equal(result.highlight?.text, phrase); assert.equal(result.move, move);
  assert.equal(text.slice(result.highlight!.start, result.highlight!.end), phrase);
});
test('demo sigh', () => assert.equal(scriptedCoach('exam', DEMO.draft).sigh?.text, 'sleep early can already'));
test('earliest span', () => assert.equal(scriptedCoach('exam', 'relax then at least').highlight?.text, 'relax'));
test('no minimiser', () => assert.equal(scriptedCoach('exam', 'hello').highlight, null));
for (const text of [DEMO.rewrite, 'that sounds tough', 'what happened?', 'I can stay with you']) test(`nod: ${text}`, () => assert.equal(scriptedNod(text).nod, true));
for (const text of ['hello', 'relax, sounds tough', 'are you ok?']) test(`no nod: ${text}`, () => assert.equal(scriptedNod(text).nod, false));
for (const text of ['"hello there"', 'Kai: hi', '[1:14 am] hello', '12/10/2026, 1:14 am - Kai: hello', 'Kai: hello\nMe: hi']) test(`pasted: ${text}`, () => assert.equal(looksPasted(text), true));
for (const text of [DEMO.draft, DEMO.rewrite, 'hey bro\nhow are you?', 'I think: that sounds tough']) test(`not pasted: ${text}`, () => assert.equal(looksPasted(text), false));
test('model validates exact substring and offsets', () => assert.deepEqual(validateCoach({ phrase: 'relax', move: 'name-weight' }, '😀 relax'), { highlight: { start: 3, end: 8, text: 'relax' }, sigh: null, move: 'name-weight', source: 'live' }));
test('model rejects changed phrase', () => assert.equal(validateCoach({ phrase: 'Relax', move: 'name-weight' }, 'relax'), null));
test('model rejects invalid move', () => assert.equal(validateCoach({ phrase: 'relax', move: 'rewrite' }, 'relax'), null));
