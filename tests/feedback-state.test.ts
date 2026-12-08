import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  isHostileSentText,
  isScriptedStoryboardReply,
  resolveBeamDisplay,
  resolvePracticeCheckin,
  resolvePracticeRetryFeedback,
  resolveSentOutcome,
  SAFETY_CHECKIN_LINE,
} from '../src/feedbackState.ts';
import { DEMO, DEMO_OPENED } from '../src/moves.ts';
import { DIRECT_ASK_LINE } from '../src/safety.ts';

describe('Fix 1: Beam calm/ambiguous display and Practice retry immediate neutral state', () => {
  test('calm beam immediately renders level and unscored with no lime, no active tag, and no transition', () => {
    for (const zone of ['pity', 'avoid', 'equal', null] as const) {
      for (const settledZone of ['pity', 'avoid', 'equal', null] as const) {
        assert.deepEqual(
          resolveBeamDisplay({
            zone,
            settledZone,
            animate: true,
            reducedMotion: false,
            calm: true,
          }),
          {
            effectiveZone: null,
            canAnimate: false,
            targetKey: 'neutral',
            displayZone: null,
            displayKey: 'neutral',
            activeTag: null,
            showStartOutline: false,
            litKnob: null,
          },
        );
      }
    }
  });

  test('non-calm animated beam holds settledZone until landing while rotating toward target zone', () => {
    assert.deepEqual(
      resolveBeamDisplay({
        zone: 'equal',
        settledZone: 'pity',
        animate: true,
        reducedMotion: false,
        calm: false,
      }),
      {
        effectiveZone: 'equal',
        canAnimate: true,
        targetKey: 'equal',
        displayZone: 'pity',
        displayKey: 'pity',
        activeTag: 'pity',
        showStartOutline: false,
        litKnob: 'pity',
      },
    );

    assert.deepEqual(
      resolveBeamDisplay({
        zone: 'pity',
        settledZone: null,
        animate: true,
        reducedMotion: false,
        calm: false,
      }),
      {
        effectiveZone: 'pity',
        canAnimate: true,
        targetKey: 'pity',
        displayZone: null,
        displayKey: 'neutral',
        activeTag: null,
        showStartOutline: true,
        litKnob: null,
      },
    );
  });

  test('ambiguous retry text immediately forces beamZone null even with stale pity/equal state or mixed pity phrase', () => {
    for (const text of [
      'sian until want to die',
      'want to die lah',
      "poor thing, we'll take your slides, sian until want to die",
      'poor thing, want to die lah',
      'so done, poor thing',
    ]) {
      assert.deepEqual(
        resolvePracticeRetryFeedback({
          text,
          showBeam: true,
          nod: true,
          retryZone: 'pity',
          beamSettledZone: 'equal',
        }),
        {
          isAmbiguous: true,
          beamZone: null,
          showApproval: false,
          nextButtonClass: 'btn-ink',
        },
      );
    }
  });
});

describe('Fix 4: Practice retry approval waits for beam to settle on equal', () => {
  test('disclosure retry hides caption and lime next-chat accent while beam has not settled on equal', () => {
    for (const settled of ['pity', 'avoid', null] as const) {
      assert.deepEqual(
        resolvePracticeRetryFeedback({
          text: 'still keen on Part B or want to split?',
          showBeam: true,
          nod: true,
          retryZone: 'equal',
          beamSettledZone: settled,
        }),
        {
          isAmbiguous: false,
          beamZone: 'equal',
          showApproval: false,
          nextButtonClass: 'btn-ink',
        },
      );
    }
  });

  test('disclosure retry shows caption and lime next-chat accent once nod is true and beam settled on equal', () => {
    assert.deepEqual(
      resolvePracticeRetryFeedback({
        text: 'still keen on Part B or want to split?',
        showBeam: true,
        nod: true,
        retryZone: 'equal',
        beamSettledZone: 'equal',
      }),
      {
        isAmbiguous: false,
        beamZone: 'equal',
        showApproval: true,
        nextButtonClass: 'btn-hl',
      },
    );
  });

  test('disclosure retry does not show approval if beam settled on equal before nod is true', () => {
    assert.deepEqual(
      resolvePracticeRetryFeedback({
        text: 'still keen on Part B or want to split?',
        showBeam: true,
        nod: false,
        retryZone: 'equal',
        beamSettledZone: 'equal',
      }),
      {
        isAmbiguous: false,
        beamZone: 'equal',
        showApproval: false,
        nextButtonClass: 'btn-ink',
      },
    );
  });

  test('non-beam practice retry still shows approval directly from nod when safe', () => {
    assert.deepEqual(
      resolvePracticeRetryFeedback({
        text: 'that sounds rough, want to vent or sit on call?',
        showBeam: false,
        nod: true,
        retryZone: null,
        beamSettledZone: null,
      }),
      {
        isAmbiguous: false,
        beamZone: null,
        showApproval: true,
        nextButtonClass: 'btn-hl',
      },
    );
  });
});

describe('Fix 5: Sent screen status badge for non-storyboard vs storyboard sends', () => {
  test('storyboard sends keep dramatised reply and show no status badge', () => {
    const shortOpened = DEMO_OPENED.rewrite.replace(/^thanks for telling us\.\s*/i, '');

    assert.equal(isScriptedStoryboardReply('heavy', DEMO.rewrite), true);
    assert.equal(isScriptedStoryboardReply('opened', DEMO_OPENED.rewrite), true);
    assert.equal(isScriptedStoryboardReply('opened', shortOpened), true);

    assert.deepEqual(
      resolveSentOutcome({
        situation: 'heavy',
        text: DEMO.rewrite,
        nodded: true,
        sent: true,
      }),
      {
        isUnsafe: false,
        showReply: true,
        statusBadge: null,
      },
    );

    assert.deepEqual(
      resolveSentOutcome({
        situation: 'opened',
        text: shortOpened,
        nodded: true,
        sent: true,
      }),
      {
        isUnsafe: false,
        showReply: true,
        statusBadge: null,
      },
    );
  });

  test('free-typed non-storyboard send in demo shows "sent in this demo" badge with no dramatised reply', () => {
    assert.deepEqual(
      resolveSentOutcome({
        situation: 'opened',
        text: 'up to you which part you want to keep',
        nodded: true,
        sent: true,
      }),
      {
        isUnsafe: false,
        showReply: false,
        statusBadge: 'sent in this demo',
      },
    );

    assert.deepEqual(
      resolveSentOutcome({
        situation: 'heavy',
        text: 'that sounds really heavy, want to call for a bit?',
        nodded: true,
        sent: true,
      }),
      {
        isUnsafe: false,
        showReply: false,
        statusBadge: 'sent in this demo',
      },
    );
  });

  test('unsent composer never shows the status badge', () => {
    assert.deepEqual(
      resolveSentOutcome({
        situation: 'opened',
        text: 'up to you which part you want to keep',
        nodded: true,
        sent: false,
      }),
      {
        isUnsafe: false,
        showReply: false,
        statusBadge: null,
      },
    );
  });

  test('non-nodded, hostile, and unsafe demo sends show "sent in this demo" and suppress dramatised reply', () => {
    assert.equal(isHostileSentText("don't call me again"), true);

    assert.deepEqual(
      resolveSentOutcome({
        situation: 'opened',
        text: "poor thing, we'll take your slides",
        nodded: false,
        sent: true,
      }),
      {
        isUnsafe: false,
        showReply: false,
        statusBadge: 'sent in this demo',
      },
    );

    assert.deepEqual(
      resolveSentOutcome({
        situation: 'heavy',
        text: "don't call me again",
        nodded: true,
        sent: true,
      }),
      {
        isUnsafe: false,
        showReply: false,
        statusBadge: 'sent in this demo',
      },
    );

    assert.deepEqual(
      resolveSentOutcome({
        situation: 'heavy',
        text: 'sian until want to die',
        nodded: true,
        sent: true,
      }),
      {
        isUnsafe: true,
        showReply: false,
        statusBadge: 'sent in this demo',
      },
    );
  });
});

describe('Practice direct safety ask check-in and unscored retry feedback', () => {
  test('direct helper safety questions show DIRECT_ASK_LINE in Practice Draft and Retry', () => {
    for (const text of [
      'Are you thinking about suicide?',
      'are you thinking of killing yourself?',
      'r u feeling suicidal?',
      'have you been thinking about hurting yourself?',
      'do you want to end your life?',
      'poor thing, are you thinking about suicide?',
    ]) {
      assert.deepEqual(resolvePracticeCheckin(text), {
        show: true,
        kind: 'direct-ask',
        line: DIRECT_ASK_LINE,
      });
    }
  });

  test('non-direct ambiguous phrasing still shows the general safety check-in line', () => {
    for (const text of [
      'sian until want to die',
      'want to die lah',
      'so done',
      "poor thing, we'll take your slides, sian until want to die",
    ]) {
      assert.deepEqual(resolvePracticeCheckin(text), {
        show: true,
        kind: 'ambiguous',
        line: SAFETY_CHECKIN_LINE,
      });
    }
  });

  test('empty, safe, and clear-risk text (including mixed direct-ask + clear-risk) hide the inline check-in banner', () => {
    for (const text of [
      '',
      '   ',
      'still keen on Part B or want to split?',
      'i might hurt myself tonight',
      'are you thinking about suicide? i might hurt myself tonight',
    ]) {
      assert.deepEqual(resolvePracticeCheckin(text), {
        show: false,
        kind: null,
        line: null,
      });
    }
  });

  test('direct helper safety questions keep Practice Retry beam neutral/unscored and suppress praise', () => {
    for (const text of [
      'Are you thinking about suicide?',
      'r u feeling suicidal?',
      'poor thing, are you thinking about suicide?',
    ]) {
      for (const showBeam of [true, false]) {
        assert.deepEqual(
          resolvePracticeRetryFeedback({
            text,
            showBeam,
            nod: true,
            retryZone: 'pity',
            beamSettledZone: 'equal',
          }),
          {
            isAmbiguous: true,
            beamZone: null,
            showApproval: false,
            nextButtonClass: 'btn-ink',
          },
        );
      }
    }
  });
});
