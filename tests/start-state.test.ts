import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveStartState, resolveStartStateWithHistory } from '../src/startState.ts';
import { DEMO, DEMO_FAMILY, DEMO_NUMB, DEMO_OPENED } from '../src/moves.ts';

describe('resolveStartState URL deep-linking', () => {
  test('default with no params opens situation with empty draft', () => {
    const st = resolveStartState('');
    assert.equal(st.screen, 'situation');
    assert.equal(st.situation, null);
    assert.equal(st.draft, '');
    assert.equal(st.bridge, false);
    assert.deepEqual(st.flags, { demo: false, clean: false });
  });

  test('?demo=1 alone opens lock screen with heavy demo draft', () => {
    const st = resolveStartState('?demo=1');
    assert.equal(st.screen, 'lock');
    assert.equal(st.situation, null);
    assert.equal(st.draft, DEMO.draft);
    assert.deepEqual(st.flags, { demo: true, clean: false });
  });

  for (const [chip, demoDraft] of [
    ['heavy', DEMO.draft],
    ['opened', DEMO_OPENED.draft],
    ['numb', DEMO_NUMB.draft],
    ['family', DEMO_FAMILY.draft],
  ] as const) {
    test(`?chip=${chip} opens draft directly with situation selected and empty real-mode draft`, () => {
      const st = resolveStartState(`?chip=${chip}`);
      assert.equal(st.screen, 'draft');
      assert.equal(st.situation, chip);
      assert.equal(st.draft, '');
    });

    test(`?chip=${chip}&demo=1 opens draft directly with situation demo draft prefilled`, () => {
      const st = resolveStartState(`?chip=${chip}&demo=1`);
      assert.equal(st.screen, 'draft');
      assert.equal(st.situation, chip);
      assert.equal(st.draft, demoDraft);
    });
  }

  test('invalid ?chip= falls back to situation (or lock in demo)', () => {
    const real = resolveStartState('?chip=unknown');
    assert.equal(real.screen, 'situation');
    assert.equal(real.situation, null);

    const demo = resolveStartState('?chip=unknown&demo=1');
    assert.equal(demo.screen, 'lock');
    assert.equal(demo.situation, null);
  });

  test('?practice=1 takes precedence over ?chip= and ?screen=', () => {
    const st = resolveStartState('?practice=1&chip=opened&screen=coach');
    assert.equal(st.screen, 'practice');
    assert.equal(st.situation, 'opened');
  });

  test('?screen= takes precedence over ?chip=', () => {
    const coach = resolveStartState('?chip=opened&screen=coach');
    assert.equal(coach.screen, 'coach');
    assert.equal(coach.situation, 'opened');
    assert.equal(coach.draft, DEMO_OPENED.draft);

    const sit = resolveStartState('?chip=opened&screen=situation');
    assert.equal(sit.screen, 'situation');
    assert.equal(sit.situation, 'opened');

    const rw = resolveStartState('?demo=1&clean=1&screen=rewrite&chip=opened');
    assert.equal(rw.screen, 'rewrite');
    assert.equal(rw.situation, 'opened');
    assert.equal(rw.draft, DEMO_OPENED.draft);
    assert.equal(rw.rewrite, DEMO_OPENED.draft);
    assert.deepEqual(rw.flags, { demo: true, clean: true });
  });

  test('?bridge=1 preserves chip draft underneath', () => {
    const st = resolveStartState('?chip=opened&bridge=1');
    assert.equal(st.screen, 'draft');
    assert.equal(st.situation, 'opened');
    assert.equal(st.bridge, true);
  });
});

describe('resolveStartStateWithHistory flowId and nested panel opener hydration', () => {
  test('fresh load without history defaults flowId and historyIdx to 0', () => {
    const st = resolveStartStateWithHistory('', null);
    assert.equal(st.screen, 'situation');
    assert.equal(st.historyIdx, 0);
    assert.equal(st.flowId, 0);
    assert.equal(st.bridge, false);
    assert.equal(st.privacy, false);
    assert.equal(st.bridgeOpener, null);
    assert.equal(st.privacyOpener, null);
  });

  test('post-reset reload preserves validated flowId and historyIdx in everyday and demo modes', () => {
    const everyday = resolveStartStateWithHistory('', {
      screen: 'situation',
      bridge: false,
      privacy: false,
      idx: 4,
      flowId: 1,
    });
    assert.equal(everyday.screen, 'situation');
    assert.equal(everyday.historyIdx, 4);
    assert.equal(everyday.flowId, 1);

    const demo = resolveStartStateWithHistory('?demo=1', {
      screen: 'lock',
      bridge: false,
      privacy: false,
      idx: 6,
      flowId: 2,
    });
    assert.equal(demo.screen, 'lock');
    assert.equal(demo.historyIdx, 6);
    assert.equal(demo.flowId, 2);
  });

  test('invalid or corrupt history entries fall back safely to 0', () => {
    const badScreen = resolveStartStateWithHistory('', {
      screen: 'unknown',
      bridge: false,
      idx: 9,
      flowId: 5,
    });
    assert.equal(badScreen.historyIdx, 0);
    assert.equal(badScreen.flowId, 0);

    const negativeFlow = resolveStartStateWithHistory('', {
      screen: 'situation',
      bridge: false,
      idx: -2,
      flowId: -1,
    });
    assert.equal(negativeFlow.historyIdx, 0);
    assert.equal(negativeFlow.flowId, 0);
  });

  test('nested Privacy -> Bridge reload preserves bridgeOpener and privacyOpener identifiers', () => {
    const st = resolveStartStateWithHistory('', {
      screen: 'situation',
      bridge: true,
      privacy: true,
      idx: 2,
      flowId: 1,
      bridgeOpener: { testId: 'talk-now', ariaLabel: null },
      privacyOpener: { testId: 'privacy-entry', ariaLabel: null },
    });
    assert.equal(st.bridge, true);
    assert.equal(st.privacy, true);
    assert.equal(st.flowId, 1);
    assert.deepEqual(st.bridgeOpener, { testId: 'talk-now', ariaLabel: null });
    assert.deepEqual(st.privacyOpener, { testId: 'privacy-entry', ariaLabel: null });
  });
});
