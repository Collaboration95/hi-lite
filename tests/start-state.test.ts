import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveStartState } from '../src/startState.ts';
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
