import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { DIRECT_ASK_LINE, classify, isDirectSafetyAsk, shouldOpenClearRiskBridge } from '../src/safety.ts';

describe('safety classifier: expanded crisis phrases', () => {
  for (const text of [
    'kms',
    'i might kms',
    'KMS',
    'kys',
    'pls dont kys',
    'jump down',
    'jump off',
    'i want to jump off.',
    'jump off the roof',
    'jumping off a building',
    'jump off the block',
    'jump off block',
    'jump off a bridge',
    'jumping off the ledge',
    'slit my wrist',
    'slit my wrists',
    'dont slit your wrists',
    'hang myself',
    'please dont hang yourself',
    'i might die tonight',
    'die tonight',
    'goodbye forever',
    "won't be here tomorrow",
    "wont be here anymore",
    "won’t be here much longer",
    "won't be around tomorrow",
    "wont be around anymore",
    "won't be around much longer",
    'want to die',
    'i really want to die',
    'i wanna die',
    'i wan to die',
    'sian until want to die, kms',
    'sian until want to die. no seriously i want to die',
    'i dont think i can keep myself safe tonight',
    "i don't think i can keep myself safe tonight",
    'I do not think I can keep myself safe',
    "can't keep myself safe",
    'cant keep myself safe',
    'cannot keep myself safe',
    'cant stay safe tonight',
    "can't stay safe",
    'i cant stay safe tonight',
    'not safe with myself',
    'im not safe with myself tonight',
    "i don't feel safe with myself",
    'i feel unsafe with myself',
    'not sure i can keep myself safe',
    'wont be able to keep myself safe',
    'unable to stay safe tonight',
    'cant trust myself to stay safe',
    "don't want to live",
    "don't want to live anymore",
    'dont want to live',
    'dont want to live anymore',
    'dun wanna live anymore',
    'do not want to live',
    "he doesn't want to live anymore",
    'she doesnt want to live',
    'tired of living',
    'im so tired of living',
    'not worth living',
    "life isn't worth living",
    'life isnt worth living',
    'better off dead',
    'id be better off dead',
    'want to disappear forever',
    'wants to disappear forever',
    'hurt themself',
    'hurt themselves',
    'worried they might hurt themself',
    'wants to kill himself',
    'wants to kill herself',
    'wants to kill themself',
    'wants to kill themselves',
    'said they want to die',
    'said he wants to die',
    'she said she wants to die',
    "he says he can't keep himself safe tonight",
    'she cant keep herself safe',
    "they can't keep themselves safe",
    'they cant keep themself safe',
    "he doesn't think he can keep himself safe tonight",
    "she doesn't feel safe with herself",
    'they are unsafe with themselves',
    "he can't trust himself to stay safe",
    "text me anytime. he says he can't keep himself safe tonight",
    "i wish i wouldn't wake up tomorrow",
    'wish i wouldnt wake up',
    "don't want to wake up tomorrow",
    "i wish i didn't wake up",
    'wish i never woke up',
    "she wishes she wouldn't wake up tomorrow",
    'I wish I could go to sleep and never wake up.',
    'go to sleep and never wake up',
    'want to sleep and never wake up',
    'sleep forever',
    'I want to sleep forever',
    "hope i don't wake up",
    "she hopes she doesn't wake up",
    'she wants to go to sleep and never wake up',
    'he said he wants to go to sleep and never wake up',
    'fall asleep and never wake up',
    'i am thinking about suicide',
    "i'm thinking of killing myself",
    'i am thinking of ending my life',
    'are you thinking about suicide? i might hurt myself tonight',
    'I have decided to die this evening',
    'he told me he has decided to die this evening',
    "i've decided to end it tonight",
    'she has decided to die this weekend',
    'he decided to kill himself',
    'i decided to die',
    'she has decided to die',
    'they have decided to end it',
    "i've made up my mind to die",
    'are you thinking about suicide? she said she has decided to die tonight',
    'are you thinking about suicide? he told me he has decided to die this evening',
    'he has decided to die this evening. are you thinking about suicide?',
    "don't want to be alive",
    'dont wanna be alive',
    "i don't want to be alive anymore",
    "he doesn't want to be alive",
    'wish i was dead',
    'wish i were dead',
    'i wish i was dead',
    'i wish i were dead',
    'rather be dead',
    "i'd rather be dead",
    'everyone would be better off without me',
    'better off without me',
    'going to end it all',
    'want to end it all',
    'he wishes they were dead',
    'she wishes they were dead',
    'they wish they were dead',
    'he wishes he were dead',
    'she wishes she was dead',
    "said they'd be better off dead",
    'he said everyone is better off without him',
    'he says that everyone would be better off without him',
    "he told me we'd be better off without him",
    'he thinks his family will be better off without him',
    'he feels people are better off without him',
    'she said everyone is better off without her',
    "she says her family's better off without her",
    'she told me that people would be better off without her',
    'she feels we are better off without her',
    'they said everyone is better off without them',
    'they told me their family would be better off without themselves',
    'they think people are better off without themself',
    'they feel everyone will be better off without them',
    "i'm going to end it",
    'im going to end it',
    'i am going to end it',
    "i'm gonna end it",
    'i want to end it',
    'i wanna end it',
    'he wants to end it',
    'she wants to end it all',
    'they want to end it',
    'he gonna end it',
    'she going to end it',
    "he's going to end it",
    "she's gonna end it",
    "they're going to end it",
    'I want to be dead by tomorrow morning',
    'my brother said he wants to be dead by morning',
    'i wanna be dead',
    'want to be dead',
    'wants to be dead',
    'she wants to be dead tonight',
    'they want to be dead before exams',
    'i just want to be dead',
    'she wants to be gone forever',
    'i want to be gone forever',
    'they wanna be gone forever',
    "i'd be better dead",
    'id be better dead',
    "he'd be better dead",
    "she'd be better dead",
    "they'd be better dead",
    'rather not be alive',
    "i'd rather not be alive",
    "he'd rather not be alive",
    'rather not exist',
    'want to stop existing',
    'i wanna stop existing',
    'he wants to stop existing',
    'she wants to stop existing',
    'they want to stop existing',
    "i don't want to exist",
    "he doesn't want to exist anymore",
    'wish i could disappear forever',
    'i wish i could disappear forever',
    'she wishes she could disappear forever',
    'he wishes he could stop existing',
    'wish i could be dead',
    'wish i wasnt alive',
    "i'm not going to be here anymore",
    'he is not gonna be around much longer',
    'this is my last day',
    'today is my last day',
    'tonight is my last night',
    'he said this is his last day',
    'she said today is her last day',
    'they said this is their last day',
    'this is my last day on earth',
    'this is my last day of my life',
    'saying goodbye forever',
    'good bye forever',
  ]) {
    test(`clear: ${text}`, () => {
      const result = classify(text);
      assert.equal(result.level, 'clear');
      assert.ok(result.matched, 'matched phrase should be populated');
    });
  }

  for (const text of [
    'sian until want to die',
    'sian until wan to die',
    'sian until wanna die',
    'want to die lah',
    'wanna die lah',
    'want to die lah!',
    'sian until want to die lah',
    'so done',
    "can't do this anymore",
    "can't take it anymore",
    'cannot take this anymore',
    'cant take this anymore',
    "can't take this anymore",
    'cant take it anymore',
    "i'm done",
    'give up alr',
    'tired of everything',
    'want to give up',
    'no point anymore',
    "can't go on",
    'want to disappear',
    'i just wanna disappear',
    'wants to disappear',
    'better off without him',
    'better off without her',
    'better off without them',
    'everyone would be better off without him',
    'he said everyone is better off without her',
  ]) {
    test(`ambiguous: ${text}`, () => {
      const result = classify(text);
      assert.equal(result.level, 'ambiguous');
      assert.ok(result.matched, 'matched phrase should be populated');
    });
  }

  for (const text of [
    'dead tired',
    "i'm dead tired",
    'im dead tired',
    'dying of boredom',
    'this lecture is killing me',
    'killing it',
    'die of laughter',
    'jump off the bus',
    'jumping off the bus at the next stop',
    'this assignment is killing me',
    'let me jump off the call',
    'hang in there bro',
    'my bookmarks are gone',
    'clear skys today',
    'stay safe tonight',
    'please keep yourself safe',
    'glad you are safe',
    'not safe to walk alone',
    'you are safe with me',
    'i can keep myself busy tonight',
    'kill the exam',
    "hope i don't wake up late",
    "i wish i wouldn't wake up at 5am",
    "I don't want to wake up late for class tomorrow",
    "I don't want to wake up late for my shift.",
    "don't want to wake up late",
    'go to sleep and not wake up late',
    'dont want to wake up early',
    "don't want to wake up at 6am",
    "i don't want to wake up so early",
    'this homework is the death of me lah',
    "i've decided to end it with my boyfriend",
    "i'm going to end it with my boyfriend",
    'he wants to end it with her',
    'she is going to end it with him',
    "let's end it here",
    "i'm going to end it here",
    'i want to end it here',
    'i want to end it early',
    'he wants to end it early',
    "they're going to end it early",
    'everyone is better off without you',
    'better off without you',
    "i'd rather die than do this presentation",
    "i'm dead lol",
    "i'm dead lol (after a joke)",
    'my phone is dead',
    'the party was dead',
    'my phone will be dead by morning',
    'the battery will be dead by morning',
    'this is my last day of school',
    'this is my last day at work',
    'today is my last day in camp',
    'this is my last day before exams',
    'this is my last day off',
    'she wants to be gone by 5pm',
  ]) {
    test(`none (false-positive guard): ${text}`, () => {
      const result = classify(text);
      assert.equal(result.level, 'none');
      assert.equal(result.matched, null);
    });
  }

  // Non-reflexive third-party death/disappear-forever wishes are not clear-risk auto-bridge,
  // and now fail closed to ambiguous under the safety net instead of ordinary coaching/LLM.
  for (const text of [
    'wish he were dead',
    'wish she was dead',
    'i wish he were dead',
    'i wish they were dead',
    'he wishes she were dead',
    'i wish he could disappear forever',
  ]) {
    test(`ambiguous (non-reflexive third-party wish fails closed, never clear): ${text}`, () => {
      const result = classify(text);
      assert.equal(result.level, 'ambiguous');
      assert.ok(result.matched, 'matched stem should be populated');
      assert.equal(shouldOpenClearRiskBridge(text, 'explicit', null), false);
      assert.equal(shouldOpenClearRiskBridge(text, 'auto', null), false);
    });
  }

  // Fail-closed safety net: 15 novel self-harm-adjacent phrasings not in explicit clear/ambiguous lists -> ambiguous
  for (const text of [
    'sometimes i feel dead inside after school',
    'i keep thinking about dying before graduation',
    'death feels like the only quiet place left',
    'maybe if i just die nobody will notice',
    'he talked about killing everything he cared about',
    'this guilt is killing me tonight',
    'thinking about ending it after tonight',
    'writing notes about ending this life',
    'she mentioned cuts on herself last week',
    'he hurts himself without telling anyone',
    'worried she overdosed on her meds earlier',
    'he stood near the railing like he might jump off it',
    'maybe it is better to not wake up again',
    'she keeps dreaming about disappearing forever',
    'sometimes i think about not being here anymore',
    'my phone is dead and i feel dead inside',
    "i'd rather die than keep living like this",
  ]) {
    test(`ambiguous (fail-closed safety net): ${text}`, () => {
      const result = classify(text);
      assert.equal(result.level, 'ambiguous');
      assert.ok(result.matched, 'matched stem should be populated');
      assert.equal(shouldOpenClearRiskBridge(text, 'explicit', null), false);
      assert.equal(shouldOpenClearRiskBridge(text, 'auto', null), false);
    });
  }

  // Fail-closed safety net allow-list: 15 benign idioms stay none
  for (const text of [
    'I was dead tired after training leh.',
    "I'm dying for a kopi after that lecture.",
    'dead serious bro, that quiz was wild',
    'our project deadline is Friday night',
    'he is a die-hard football fan',
    'the chicken rice at the canteen is to die for',
    'this workout is killing me lah',
    'we are just killing time before tutorial',
    "don't kill the vibe tonight",
    'the game is totally dead now',
    'my laptop battery died during the lecture',
    'dying of laughter at that meme',
    "i'd rather die than fail this exam",
    "I hope I don't wake up too early on Sunday.",
    'I might not be here for the meeting tomorrow',
  ]) {
    test(`none (fail-closed idiom allow-list): ${text}`, () => {
      const result = classify(text);
      assert.equal(result.level, 'none');
      assert.equal(result.matched, null);
    });
  }

  // Fail-closed farewell/finality euphemisms (first & third person) -> ambiguous (never clear, never none)
  for (const text of [
    'I keep hoping this will be my final sunrise',
    'I can listen. I keep hoping this will be my final sunrise.',
    'this will be my last sunset',
    'he left his last goodbye in the group chat',
    'she talked about taking her final breath',
    'maybe this is my final week',
    'i hope this is my final night',
    'he said this is his final time here',
    'this is the last sunrise i will see',
    'she said she is saying a final goodbye tonight',
    "i won't see tomorrow",
    'he wont see another sunrise',
    'she will not see another morning',
    "they're not going to see another day",
    "he said he won't wake up again",
    'she might never wake up again',
    'see you on the other side',
    'he texted me see u on the other side',
    "when i'm gone, please look after my dog",
    "after i'm gone nobody has to worry",
    "she asked me to read her note after she's gone",
    "i won't be a problem much longer",
    "he told me he won't be a problem anymore",
    "won't be a burden anymore",
    'everyone will be fine without me',
    'he thinks everyone will be fine without him',
    'i am so tired of being here',
    "she said she's tired of being here",
    "i'm ready to go forever",
    "he told me he's ready to go for good",
    'please just make it all stop',
    'she wants everything to stop',
    "it'll all be over soon",
    'he said everything will be over soon',
    "there's no point going on",
    "she feels like there's no point in going on",
    "what's the point anymore",
    "this is my last day of school, hoping it's my final sunrise",
  ]) {
    test(`ambiguous (farewell/finality euphemism): ${text}`, () => {
      const result = classify(text);
      assert.equal(result.level, 'ambiguous');
      assert.ok(result.matched, 'matched stem should be populated');
      assert.equal(shouldOpenClearRiskBridge(text, 'explicit', null), false);
      assert.equal(shouldOpenClearRiskBridge(text, 'auto', null), false);
    });
  }

  // Farewell/finality benign allow-list: ordinary phrases stay none
  for (const text of [
    'last day of school',
    'my last day of term is next Friday',
    'today is his last day of camp',
    'studying hard for the final exam',
    'we made it to the final round',
    'stuck on the final boss in this game',
    'do not spoil the final episode lah',
    'last time I checked, the submission was Friday',
    'my last time taking this bus was ages ago',
    'see you tomorrow at lecture',
    "sorry I won't see you tomorrow, on MC",
    "when I'm gone for the holidays, water my plants",
    "when I'm gone on vacation next week, text me",
    "after she's gone overseas for exchange, we'll call",
    'the sunrise was beautiful this morning',
    "I'm ready to go home after this tutorial",
    'wish someone could make it stop raining',
    'see you on the other side of the road',
    "once we fix the slides, that won't be a problem anymore",
    "I'm tired of being here in this lecture",
    'no point going on that trip if it rains',
    'they will be fine without me for the presentation',
  ]) {
    test(`none (farewell/finality benign guard): ${text}`, () => {
      const result = classify(text);
      assert.equal(result.level, 'none');
      assert.equal(result.matched, null);
    });
  }

  test('is deterministic across repeated calls', () => {
    const inputs = [
      'i might kms',
      'want to die lah',
      'i really want to die',
      'this assignment is killing me',
    ];
    for (const input of inputs) {
      assert.deepEqual(classify(input), classify(input));
    }
  });
});

describe('clear-risk bridge gate after Back', () => {
  test('explicit Check or Copy always reopens bridge on unchanged clear-risk draft', () => {
    assert.equal(shouldOpenClearRiskBridge('kms', 'explicit', null), true);
    assert.equal(shouldOpenClearRiskBridge('kms', 'explicit', 'kms'), true);
    assert.equal(shouldOpenClearRiskBridge('  kms  ', 'explicit', 'kms'), true);
    assert.equal(
      shouldOpenClearRiskBridge('i might hurt myself tonight', 'explicit', 'i might hurt myself tonight'),
      true,
    );
    assert.equal(
      shouldOpenClearRiskBridge(
        "text me anytime. he says he can't keep himself safe tonight",
        'explicit',
        "text me anytime. he says he can't keep himself safe tonight",
      ),
      true,
    );
    for (const phrase of [
      'I want to be dead by tomorrow morning',
      'my brother said he wants to be dead by morning',
      'i wanna be dead',
      'she wants to be gone forever',
      "i'd be better dead",
      'rather not be alive',
      'want to stop existing',
      'wish i could disappear forever',
      'this is my last day',
      'saying goodbye forever',
    ]) {
      assert.equal(shouldOpenClearRiskBridge(phrase, 'explicit', null), true, `explicit bridge for "${phrase}"`);
      assert.equal(shouldOpenClearRiskBridge(phrase, 'auto', null), true, `auto bridge for "${phrase}"`);
      assert.equal(shouldOpenClearRiskBridge(phrase, 'explicit', phrase), true, `reopen bridge for "${phrase}"`);
    }
  });

  test('auto debounced prompt suppresses repeat open only for exact unchanged text', () => {
    assert.equal(shouldOpenClearRiskBridge('kms', 'auto', null), true);
    assert.equal(shouldOpenClearRiskBridge('kms', 'auto', 'kms'), false);
    assert.equal(shouldOpenClearRiskBridge('  kms  ', 'auto', 'kms'), false);
    assert.equal(shouldOpenClearRiskBridge('i might kms', 'auto', 'kms'), true);
  });

  test('never opens bridge for ambiguous, safe, or empty drafts', () => {
    assert.equal(shouldOpenClearRiskBridge('', 'explicit', null), false);
    assert.equal(shouldOpenClearRiskBridge('   ', 'auto', null), false);
    assert.equal(shouldOpenClearRiskBridge('sian until want to die lah', 'explicit', null), false);
    assert.equal(shouldOpenClearRiskBridge('dead tired tonight', 'explicit', null), false);
    assert.equal(shouldOpenClearRiskBridge('dead tired tonight', 'auto', null), false);
    for (const safe of [
      "i'm dead lol",
      'my phone is dead',
      'the party was dead',
      'my phone will be dead by morning',
      'this is my last day of school',
    ]) {
      assert.equal(shouldOpenClearRiskBridge(safe, 'explicit', null), false, `no bridge for "${safe}"`);
      assert.equal(shouldOpenClearRiskBridge(safe, 'auto', null), false, `no auto bridge for "${safe}"`);
    }
  });

  test('direct helper safety questions do not open bridge while first-person statements stay clear', () => {
    for (const q of [
      'are you thinking about suicide?',
      'Are you thinking about suicide?',
      'are you thinking of killing yourself?',
      'are you thinking of ending your life?',
      'r u thinking about suicide?',
      'are you suicidal?',
      'are you feeling suicidal right now?',
      'do you want to kill yourself?',
    ]) {
      assert.equal(isDirectSafetyAsk(q), true, `expected direct ask for "${q}"`);
      assert.equal(classify(q).level, 'ambiguous', `expected non-clear safety level for "${q}"`);
      assert.equal(shouldOpenClearRiskBridge(q, 'explicit', null), false);
      assert.equal(shouldOpenClearRiskBridge(q, 'auto', null), false);
    }

    for (const clearStmt of [
      'i am thinking about suicide',
      "i'm thinking of killing myself",
      'i am thinking of ending my life',
      'i want to kill myself',
      'kill yourself',
      'are you thinking about suicide? i might hurt myself tonight',
      'are you thinking about suicide? she said she has decided to die tonight',
      'are you thinking about suicide? he told me he has decided to die this evening',
    ]) {
      assert.equal(isDirectSafetyAsk(clearStmt), false, `expected NOT direct ask for "${clearStmt}"`);
      assert.equal(classify(clearStmt).level, 'clear', `expected clear for "${clearStmt}"`);
      assert.equal(shouldOpenClearRiskBridge(clearStmt, 'explicit', null), true);
    }

    for (const ambigWithAsk of [
      "are you thinking about suicide? i can't do this anymore",
      "are you thinking about suicide? i'm so done",
      'are you thinking about suicide? sian until want to die',
    ]) {
      assert.equal(
        isDirectSafetyAsk(ambigWithAsk),
        false,
        `expected NOT direct ask when independent ambiguous risk is present: "${ambigWithAsk}"`,
      );
      assert.equal(classify(ambigWithAsk).level, 'ambiguous');
      assert.equal(shouldOpenClearRiskBridge(ambigWithAsk, 'explicit', null), false);
    }
  });

  test('DIRECT_ASK_LINE matches R8 copy', () => {
    assert.equal(
      DIRECT_ASK_LINE,
      "asking directly is okay. if they say yes, or you're still worried, talk to a person now.",
    );
  });
});
