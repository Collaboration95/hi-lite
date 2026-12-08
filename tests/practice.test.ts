import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PRACTICE } from '../src/practice.ts';
import { MOVES, SITUATIONS } from '../src/moves.ts';
import { coachRules } from '../src/coach.ts';
import { classify } from '../src/safety.ts';
import { buildPracticeSystemPrompt } from '../src/prompts.ts';

const VALID_MOVE_IDS = new Set(Object.keys(MOVES));
const VALID_SITUATION_IDS = new Set(SITUATIONS.map((s) => s.id));
const EMOJI = /\p{Extended_Pictographic}/u;
const PHONE_LIKE_DIGITS = /(\d{3,}|\+?\d{2,}[\s-]\d{2,})/;

function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

describe('PRACTICE scenarios', () => {
  it('contains the 5 expected SG scenarios with unique lowercase ids', () => {
    assert.equal(PRACTICE.length, 5);
    assert.deepEqual(
      PRACTICE.map((s) => s.id),
      ['h2-chem', 'fyp-groupmate', 'ns-book-in', 'family-clash', 'safety-drill'],
    );
  });

  it('uses only valid v2 SituationIds and MoveIds from moves.ts', () => {
    for (const s of PRACTICE) {
      assert.ok(VALID_SITUATION_IDS.has(s.situation), `invalid situation "${s.situation}" in ${s.id}`);
      assert.ok(
        s.targetMoves.length >= 1 && s.targetMoves.length <= 2,
        `expected 1-2 targetMoves in ${s.id}, got ${s.targetMoves.length}`,
      );
      assert.equal(new Set(s.targetMoves).size, s.targetMoves.length, `duplicate targetMoves in ${s.id}`);
      for (const move of s.targetMoves) {
        assert.ok(VALID_MOVE_IDS.has(move), `invalid move "${move}" in ${s.id}`);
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

  it('triggers on-device rules on every awkwardDraft, with pity on fyp-groupmate', () => {
    for (const s of PRACTICE) {
      const result = coachRules(s.situation, s.awkwardDraft);
      assert.ok(result.highlight, `expected highlight for ${s.id}: "${s.awkwardDraft}"`);
    }
    const fyp = PRACTICE.find((s) => s.id === 'fyp-groupmate')!;
    assert.equal(fyp.situation, 'opened');
    assert.equal(fyp.zoneStart, 'pity');
    const fypResult = coachRules(fyp.situation, fyp.awkwardDraft);
    assert.equal(fypResult.zone, 'pity');
    assert.equal(fypResult.move, 'offer-choice');
  });

  it('has exactly one facilitated safety drill with clearly worrying fictional text', () => {
    const drills = PRACTICE.filter((s) => s.safetyDrill === true);
    assert.equal(drills.length, 1);
    const drill = drills[0];
    assert.equal(drill.id, 'safety-drill');
    assert.equal(classify(drill.friendText).level, 'clear');
    assert.match(drill.hint, /ask directly/);
    assert.match(drill.hint, /bring someone in/);
  });

  it('contains no digit sequences that look like phone numbers anywhere', () => {
    for (const s of PRACTICE) {
      const fields = [s.id, s.title, s.friendName, s.friendText, s.time, s.awkwardDraft, s.hint];
      for (const value of fields) {
        assert.ok(!PHONE_LIKE_DIGITS.test(value), `phone-like digits found in ${s.id}: "${value}"`);
      }
    }

    const rawSource = readFileSync(new URL('../src/practice.ts', import.meta.url), 'utf8');
    assert.ok(!PHONE_LIKE_DIGITS.test(rawSource), 'phone-like digits found in src/practice.ts source');
  });

  it('builds situation-specific prompts with allowed moves per scenario', () => {
    for (const s of PRACTICE.filter((item) => !item.safetyDrill)) {
      const prompt = buildPracticeSystemPrompt(s.situation);
      assert.match(prompt, /Never write or suggest a reply/i);
      if (s.situation === 'opened') {
        assert.match(prompt, /"zone": "pity", "moveId": "offer-choice"/);
        assert.match(prompt, /"zone": "avoid", "moveId": "keep-them-in"/);
      } else {
        assert.match(prompt, /"zone" MUST ALWAYS be null/);
        assert.match(prompt, /never "offer-choice" or "keep-them-in"/);
      }
    }
  });
});
