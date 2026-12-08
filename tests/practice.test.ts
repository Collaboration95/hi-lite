import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PRACTICE } from '../src/practice.ts';
import { MOVES, SITUATIONS } from '../src/moves.ts';

const VALID_MOVE_IDS = new Set(Object.keys(MOVES));
const VALID_SITUATION_IDS = new Set(SITUATIONS.map((s) => s.id));
const MINIMISING_PHRASE =
  /\b(don't stress|at least|jiayou|sleep early|chill|you'll be fine|think positive|everyone also like that)\b/i;
const EMOJI = /\p{Extended_Pictographic}/u;
const PHONE_LIKE_DIGITS = /(\d{3,}|\+?\d{2,}[\s-]\d{2,})/;

function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

describe('PRACTICE scenarios', () => {
  it('contains exactly 5 scenarios with unique non-empty ids', () => {
    assert.equal(PRACTICE.length, 5);
    const ids = PRACTICE.map((s) => s.id);
    assert.equal(new Set(ids).size, 5);
    for (const id of ids) {
      assert.ok(id.length > 0);
      assert.equal(id, id.toLowerCase());
    }
  });

  it('uses only valid SituationIds and MoveIds from moves.ts', () => {
    for (const s of PRACTICE) {
      assert.ok(
        VALID_SITUATION_IDS.has(s.situation),
        `invalid situation "${s.situation}" in ${s.id}`,
      );
      assert.ok(
        s.targetMoves.length >= 1 && s.targetMoves.length <= 2,
        `expected 1-2 targetMoves in ${s.id}, got ${s.targetMoves.length}`,
      );
      assert.equal(
        new Set(s.targetMoves).size,
        s.targetMoves.length,
        `duplicate targetMoves in ${s.id}`,
      );
      for (const move of s.targetMoves) {
        assert.ok(
          VALID_MOVE_IDS.has(move),
          `invalid move "${move}" in ${s.id}`,
        );
      }
    }
  });

  it('respects word limits, lowercase style, and has no emoji', () => {
    for (const s of PRACTICE) {
      assert.ok(wordCount(s.title) <= 4, `title too long in ${s.id}`);
      assert.ok(wordCount(s.friendText) <= 14, `friendText too long in ${s.id}`);
      assert.ok(wordCount(s.awkwardDraft) <= 12, `awkwardDraft too long in ${s.id}`);
      assert.ok(wordCount(s.hint) <= 10, `hint too long in ${s.id}`);
      assert.match(s.time, /^\d{1,2}:\d{2}\s(?:am|pm)$/, `bad time format in ${s.id}`);

      const fields = [s.id, s.title, s.friendName, s.friendText, s.time, s.awkwardDraft, s.hint];
      for (const value of fields) {
        assert.ok(value.trim().length > 0, `empty field in ${s.id}`);
        assert.equal(value, value.toLowerCase(), `expected lowercase in ${s.id}: "${value}"`);
        assert.ok(!EMOJI.test(value), `emoji found in ${s.id}: "${value}"`);
      }
    }
  });

  it('includes a common minimising phrase in every awkwardDraft', () => {
    for (const s of PRACTICE) {
      assert.match(
        s.awkwardDraft,
        MINIMISING_PHRASE,
        `missing minimising phrase in ${s.id}: "${s.awkwardDraft}"`,
      );
    }
  });

  it('has exactly one facilitated safety drill with situation "safety"', () => {
    const drills = PRACTICE.filter((s) => s.safetyDrill === true);
    assert.equal(drills.length, 1);
    const drill = drills[0];
    assert.equal(drill.situation, 'safety');
    assert.match(drill.hint, /ask directly/);
    assert.match(drill.hint, /bring someone in/);

    for (const s of PRACTICE) {
      if (s !== drill) {
        assert.notEqual(s.safetyDrill, true, `unexpected safetyDrill on ${s.id}`);
        assert.notEqual(s.situation, 'safety', `unexpected safety situation on ${s.id}`);
      }
    }
  });

  it('contains no digit sequences that look like phone numbers anywhere', () => {
    for (const s of PRACTICE) {
      const fields = [s.id, s.title, s.friendName, s.friendText, s.time, s.awkwardDraft, s.hint];
      for (const value of fields) {
        assert.ok(
          !PHONE_LIKE_DIGITS.test(value),
          `phone-like digits found in ${s.id}: "${value}"`,
        );
      }
    }

    const rawSource = readFileSync(new URL('../src/practice.ts', import.meta.url), 'utf8');
    assert.ok(
      !PHONE_LIKE_DIGITS.test(rawSource),
      'phone-like digits found in src/practice.ts source',
    );
  });
});
