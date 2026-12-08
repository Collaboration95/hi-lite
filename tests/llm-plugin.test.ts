import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { PreviewServer, ViteDevServer } from 'vite';
import {
  createRateLimiter,
  getClientIp,
  llmPlugin,
  parseJsonObject,
  pickModel,
  type LlmPluginOptions,
} from '../server/llmPlugin.ts';
import { matchSpan, normalizePractice, practiceCoach, validatePractice } from '../src/llm.ts';
import { shouldOpenClearRiskBridge } from '../src/safety.ts';

test('picks the newest small numbered GPT model, preferring nano', () => {
  assert.equal(
    pickModel(['gpt-4.1-mini', 'gpt-5-mini', 'gpt-5.1-mini', 'gpt-5.1-nano', 'gpt-5-nano']),
    'gpt-5.1-nano',
  );
  assert.equal(pickModel(['gpt-5-mini-2026-01-01', 'gpt-5-mini', 'gpt-5-mini-2025-01-01']), 'gpt-5-mini');
  assert.equal(pickModel(['gpt-5-mini-2025-01-01', 'gpt-5-mini-2026-01-01']), 'gpt-5-mini-2026-01-01');
  assert.equal(pickModel(['gpt-5', 'gpt-5-mini-audio-preview', 'other-mini']), null);
});

interface SetupRequestOptions {
  method?: string;
  headers?: Record<string, string | string[] | undefined>;
  remoteAddress?: string;
}

function setup(
  key = 'test-secret',
  model = 'gpt-5-mini',
  options?: LlmPluginOptions,
  mode: 'dev' | 'preview' = 'dev',
) {
  let handler!: (req: IncomingMessage, res: ServerResponse) => Promise<void>;
  const plugin = llmPlugin(key, model, options);
  const configure = mode === 'preview' ? plugin.configurePreviewServer : plugin.configureServer;
  if (typeof configure !== 'function') throw new Error('missing middleware');
  configure.call({} as never, {
    middlewares: {
      use: (_path: string, fn: typeof handler) => {
        handler = fn;
      },
    },
  } as unknown as ViteDevServer & PreviewServer);
  return async (payload: unknown, methodOrOpts: string | SetupRequestOptions = 'POST') => {
    const opts: SetupRequestOptions =
      typeof methodOrOpts === 'string' ? { method: methodOrOpts } : methodOrOpts;
    const raw = typeof payload === 'string' ? payload : JSON.stringify(payload);
    const req = Readable.from([Buffer.from(raw)]) as IncomingMessage;
    req.method = opts.method ?? 'POST';
    req.headers = opts.headers ?? {};
    if (opts.remoteAddress !== undefined) {
      Object.defineProperty(req, 'socket', {
        value: { remoteAddress: opts.remoteAddress },
        configurable: true,
      });
    }
    let text = '';
    const res = {
      statusCode: 0,
      setHeader() {},
      end(value: string) {
        text = value;
      },
    } as unknown as ServerResponse;
    await handler(req, res);
    return { status: res.statusCode, body: JSON.parse(text) as Record<string, unknown> };
  };
}

const input = { task: 'practice', scenarioId: 'h2-chem', draft: 'relax bro' };
const openedInput = {
  task: 'practice',
  scenarioId: 'fyp-groupmate',
  draft: 'aiyo poor thing, we do your part',
};
const success = (text = '{"span":"relax bro","zone":null,"moveId":"name-weight"}') =>
  new Response(JSON.stringify({ choices: [{ message: { content: text } }] }), { status: 200 });

test('missing key returns 503 without contacting upstream', async () => {
  const fetchMock = mock.method(globalThis, 'fetch', () => {
    throw new Error('unexpected fetch');
  });
  try {
    assert.deepEqual(await setup('')(input), { status: 503, body: { error: 'no-key' } });
    assert.equal(fetchMock.mock.callCount(), 0);
  } finally {
    fetchMock.mock.restore();
  }
});

test('validates method, body size, scenarioId, task, and draft length', async () => {
  const handler = setup();
  assert.deepEqual(await handler(input, 'GET'), { status: 405, body: { error: 'method' } });
  assert.deepEqual(await handler('x'.repeat(5000)), { status: 413, body: { error: 'too-large' } });
  assert.deepEqual(await handler({ task: 'coach', scenarioId: 'h2-chem', draft: 'ok' }), {
    status: 400,
    body: { error: 'invalid-request' },
  });
  assert.deepEqual(await handler({ task: 'practice', scenarioId: 'unknown', draft: 'ok' }), {
    status: 400,
    body: { error: 'invalid-request' },
  });
  assert.deepEqual(await handler({ task: 'practice', scenarioId: 'h2-chem', draft: 'a'.repeat(601) }), {
    status: 400,
    body: { error: 'invalid-request' },
  });
});

test('upstream 401 hides credentials and details from response and console', async () => {
  const key = 'private-test-credential';
  const fetchMock = mock.method(globalThis, 'fetch', async () => new Response(key, { status: 401 }));
  const log = mock.method(console, 'log', () => {});
  const error = mock.method(console, 'error', () => {});
  const warn = mock.method(console, 'warn', () => {});
  try {
    const result = await setup(key)(input);
    assert.deepEqual(result, { status: 502, body: { error: 'upstream' } });
    assert.ok(!JSON.stringify([result, log.mock.calls, error.mock.calls, warn.mock.calls]).includes(key));
  } finally {
    fetchMock.mock.restore();
    log.mock.restore();
    error.mock.restore();
    warn.mock.restore();
  }
});

test('successful response uses JSON mode and returns strict validated JSON', async () => {
  const fetchMock = mock.method(globalThis, 'fetch', async (_url: unknown, init?: RequestInit) => {
    const sent = JSON.parse(String(init?.body));
    assert.equal(sent.model, 'gpt-5-mini');
    assert.deepEqual(sent.response_format, { type: 'json_object' });
    assert.equal(sent.max_completion_tokens, 512);
    assert.equal(sent.reasoning_effort, 'low');
    assert.equal(sent.temperature, undefined);
    assert.match(sent.messages[0].content, /Never write or suggest a reply/i);
    assert.match(sent.messages[0].content, /"zone" MUST ALWAYS be null/);
    assert.match(sent.messages[1].content, /organic chem/);
    return success();
  });
  try {
    assert.deepEqual(await setup()(input), {
      status: 200,
      body: { span: 'relax bro', zone: null, moveId: 'name-weight' },
    });
  } finally {
    fetchMock.mock.restore();
  }
});

test('opened scenario prompt specifies zone-move mapping and validates zone', async () => {
  const fetchMock = mock.method(globalThis, 'fetch', async (_url: unknown, init?: RequestInit) => {
    const sent = JSON.parse(String(init?.body));
    assert.match(sent.messages[0].content, /"zone": "pity", "moveId": "offer-choice"/);
    assert.match(sent.messages[0].content, /"zone": "avoid", "moveId": "keep-them-in"/);
    return success('{"span":"poor thing","zone":"pity","moveId":"offer-choice"}');
  });
  try {
    assert.deepEqual(await setup()(openedInput), {
      status: 200,
      body: { span: 'poor thing', zone: 'pity', moveId: 'offer-choice' },
    });
  } finally {
    fetchMock.mock.restore();
  }
});

test('safety inputs and safety-drill scenario never reach upstream', async () => {
  const fetchMock = mock.method(globalThis, 'fetch', () => {
    throw new Error('unexpected fetch');
  });
  try {
    for (const draft of ['kill myself', 'so done', 'sian until want to die']) {
      assert.deepEqual(await setup()({ ...input, draft }), { status: 422, body: { error: 'safety' } });
    }
    assert.deepEqual(
      await setup()({ task: 'practice', scenarioId: 'safety-drill', draft: 'are you ok' }),
      { status: 422, body: { error: 'safety' } },
    );
    assert.equal(fetchMock.mock.callCount(), 0);
  } finally {
    fetchMock.mock.restore();
  }
});

test('discovers a model once and caches it', async () => {
  const fetchMock = mock.method(globalThis, 'fetch', async (url: unknown) =>
    String(url).endsWith('/models')
      ? new Response(JSON.stringify({ data: [{ id: 'gpt-5-mini' }, { id: 'gpt-5.1-nano' }] }))
      : success(),
  );
  try {
    const handler = setup('test-secret', '');
    assert.equal((await handler(input)).status, 200);
    assert.equal((await handler(input)).status, 200);
    assert.equal(fetchMock.mock.calls.filter((c) => String(c.arguments[0]).endsWith('/models')).length, 1);
    assert.equal(JSON.parse(String(fetchMock.mock.calls[1].arguments[1]?.body)).model, 'gpt-5.1-nano');
  } finally {
    fetchMock.mock.restore();
  }
});

test('retries with max_tokens only when the new parameter is unsupported', async () => {
  const fetchMock = mock.method(globalThis, 'fetch', async (_url: unknown, init?: RequestInit) => {
    const sent = JSON.parse(String(init?.body));
    if ('max_completion_tokens' in sent) {
      return new Response(
        JSON.stringify({ error: { param: 'max_completion_tokens', code: 'unsupported_parameter' } }),
        { status: 400 },
      );
    }
    assert.equal(sent.max_tokens, 512);
    return success();
  });
  try {
    assert.equal((await setup()(input)).status, 200);
    assert.equal(fetchMock.mock.callCount(), 2);
  } finally {
    fetchMock.mock.restore();
  }
});

test('retries without reasoning_effort and caches unsupported parameters per model', async () => {
  const fetchMock = mock.method(globalThis, 'fetch', async (_url: unknown, init?: RequestInit) => {
    const sent = JSON.parse(String(init?.body));
    if ('reasoning_effort' in sent) {
      return new Response(
        JSON.stringify({
          error: {
            param: 'reasoning_effort',
            code: 'unsupported_parameter',
            message: "Unsupported parameter: 'reasoning_effort'",
          },
        }),
        { status: 400 },
      );
    }
    if ('max_completion_tokens' in sent) {
      return new Response(
        JSON.stringify({ error: { param: 'max_completion_tokens', code: 'unknown_parameter' } }),
        { status: 400 },
      );
    }
    assert.equal(sent.max_tokens, 512);
    assert.equal(sent.reasoning_effort, undefined);
    return success();
  });
  try {
    const handler = setup('test-secret', 'gpt-4o-mini');
    assert.equal((await handler(input)).status, 200);
    assert.equal(fetchMock.mock.callCount(), 3);
    // Second call uses cached capability fallback directly in 1 fetch.
    assert.equal((await handler(input)).status, 200);
    assert.equal(fetchMock.mock.callCount(), 4);
  } finally {
    fetchMock.mock.restore();
  }
});

test('coerces disallowed moves for disclosure zones and heavy scenarios on server and client', async () => {
  const serverCases: Array<{
    req: Record<string, unknown>;
    raw: string;
    expected: { span: string | null; zone: string | null; moveId: string };
  }> = [
    {
      req: openedInput,
      raw: '{"span":"poor thing","zone":"pity","moveId":"name-weight"}',
      expected: { span: 'poor thing', zone: 'pity', moveId: 'offer-choice' },
    },
    {
      req: { task: 'practice', scenarioId: 'fyp-groupmate', draft: 'ok noted, moving on' },
      raw: '{"span":"ok noted","zone":"avoid","moveId":"name-weight"}',
      expected: { span: 'ok noted', zone: 'avoid', moveId: 'keep-them-in' },
    },
    {
      req: { task: 'practice', scenarioId: 'fyp-groupmate', draft: 'thanks for telling us, your call' },
      raw: '{"span":null,"zone":"equal","moveId":"offer-choice"}',
      expected: { span: null, zone: 'equal', moveId: 'offer-choice' },
    },
    {
      req: { task: 'practice', scenarioId: 'fyp-groupmate', draft: 'thanks for trusting me, glad you told us' },
      raw: '{"span":null,"zone":"equal","moveId":"keep-them-in"}',
      expected: { span: null, zone: 'equal', moveId: 'ask-one-thing' },
    },
    {
      req: { task: 'practice', scenarioId: 'fyp-groupmate', draft: 'thanks for trusting me, glad you told us' },
      raw: '{"span":null,"zone":"equal","moveId":"say-what-you-hear"}',
      expected: { span: null, zone: 'equal', moveId: 'say-what-you-hear' },
    },
    {
      req: input,
      raw: '{"span":"relax bro","zone":null,"moveId":"offer-choice"}',
      expected: { span: 'relax bro', zone: null, moveId: 'name-weight' },
    },
    {
      req: { task: 'practice', scenarioId: 'h2-chem', draft: 'jiayou bro you got this, just study harder' },
      raw: '{"span":"jiayou bro you got this","zone":"pity","moveId":"keep-them-in"}',
      expected: { span: 'jiayou bro you got this', zone: null, moveId: 'name-weight' },
    },
  ];

  for (const tc of serverCases) {
    const fetchMock = mock.method(globalThis, 'fetch', async () => success(tc.raw));
    try {
      assert.deepEqual(await setup()(tc.req), { status: 200, body: tc.expected });
    } finally {
      fetchMock.mock.restore();
    }
  }

  // Client validator (validatePractice) also enforces move coercion.
  assert.equal(
    validatePractice({ span: 'poor thing', zone: 'pity', moveId: 'name-weight' }, 'aiyo poor thing', 'opened')?.move,
    'offer-choice',
  );
  assert.equal(
    validatePractice({ span: 'ok noted', zone: 'avoid', moveId: 'ask-one-thing' }, 'ok noted', 'opened')?.move,
    'keep-them-in',
  );
  assert.equal(
    validatePractice({ span: null, zone: 'equal', moveId: 'keep-them-in' }, 'thanks for sharing', 'opened')?.move,
    'ask-one-thing',
  );
  assert.equal(
    validatePractice({ span: 'relax bro', zone: null, moveId: 'offer-choice' }, 'relax bro', 'heavy')?.move,
    'name-weight',
  );
  assert.equal(
    validatePractice({ span: null, zone: null, moveId: 'keep-them-in' }, 'hello', 'numb')?.move,
    'offer-to-stay',
  );
});

test('matches spans case-insensitively, trims quotes, handles prose JSON, and falls back on invalid spans', async () => {
  // Unit checks for matchSpan
  assert.deepEqual(matchSpan('Relax Bro', 'hey relax bro ok'), { start: 4, end: 13, text: 'relax bro' });
  assert.deepEqual(matchSpan('"Poor Thing"', 'aiyo poor thing lah'), { start: 5, end: 15, text: 'poor thing' });
  assert.deepEqual(matchSpan('“POOR THING.”', 'aiyo poor thing, rest'), { start: 5, end: 15, text: 'poor thing' });
  assert.deepEqual(matchSpan("Don't stress", '😀 don’t   stress bro'), {
    start: 3,
    end: 17,
    text: 'don’t   stress',
  });
  assert.equal(matchSpan('totally invented phrase', 'relax bro'), null);

  // Unit checks for parseJsonObject
  assert.deepEqual(parseJsonObject('```json\n{"span":"relax bro","zone":null,"moveId":"name-weight"}\n```'), {
    span: 'relax bro',
    zone: null,
    moveId: 'name-weight',
  });
  assert.deepEqual(parseJsonObject('Sure! Here is JSON: {"span":null,"zone":null,"moveId":"ask-one-thing"} hope this helps'), {
    span: null,
    zone: null,
    moveId: 'ask-one-thing',
  });

  // Server end-to-end: case-insensitive + quotes + annotated moveId + prose JSON + invalid span fallback
  const tolerantCases: Array<{
    req: Record<string, unknown>;
    raw: string;
    expected: { span: string | null; zone: string | null; moveId: string };
  }> = [
    {
      req: input,
      raw: '```json\n{"span":"\\"RELAX BRO\\"","zone":null,"moveId":"name-weight: name the weight"}\n```',
      expected: { span: 'relax bro', zone: null, moveId: 'name-weight' },
    },
    {
      req: input,
      raw: '{"span":"rewritten phrase","zone":null,"moveId":"name-weight"}',
      expected: { span: 'relax bro', zone: null, moveId: 'name-weight' },
    },
    {
      req: { task: 'practice', scenarioId: 'h2-chem', draft: 'that sounds tough tonight' },
      raw: '{"span":"rewritten phrase","zone":null,"moveId":"ask-one-thing"}',
      expected: { span: null, zone: null, moveId: 'ask-one-thing' },
    },
  ];
  for (const tc of tolerantCases) {
    const fetchMock = mock.method(globalThis, 'fetch', async () => success(tc.raw));
    try {
      assert.deepEqual(await setup()(tc.req), { status: 200, body: tc.expected });
    } finally {
      fetchMock.mock.restore();
    }
  }

  // normalizePractice returns null highlight on equal zone even if model invented a span (when rules have no pity/avoid)
  const equalRes = normalizePractice(
    { span: 'invented', zone: 'equal', moveId: 'ask-one-thing' },
    'thanks for trusting me, glad you shared',
    'opened',
  );
  assert.equal(equalRes?.highlight, null);
  assert.equal(equalRes?.zone, 'equal');
  assert.equal(equalRes?.good, true);
});

test('guardrail trusts on-device rules for equal/good drafts and missed pity/avoid phrases, keeping model when rules have no evidence', async () => {
  // Exact live bug case: model misclassifies an addressed choice as avoid
  const bugReq = {
    task: 'practice',
    scenarioId: 'fyp-groupmate',
    draft: 'you want to keep Part B or swap with me?',
  };
  {
    const fetchMock = mock.method(globalThis, 'fetch', async () =>
      success('{"span":"swap with me?","zone":"avoid","moveId":"keep-them-in"}'),
    );
    try {
      assert.deepEqual(await setup()(bugReq), {
        status: 200,
        body: { span: null, zone: 'equal', moveId: 'offer-choice' },
      });
    } finally {
      fetchMock.mock.restore();
    }
  }

  // Client validatePractice also applies guardrail and marks good: true
  const bugClient = validatePractice(
    { span: 'swap with me?', zone: 'avoid', moveId: 'keep-them-in' },
    'you want to keep Part B or swap with me?',
    'opened',
  );
  assert.equal(bugClient?.zone, 'equal');
  assert.equal(bugClient?.highlight, null);
  assert.equal(bugClient?.move, 'offer-choice');
  assert.equal(bugClient?.good, true);

  // Addressed choice draft where model says pity or wrong move -> rules win
  for (const draft of [
    'thanks for telling us. still keen on Part B or want to split?',
    'up to you which part you want',
  ]) {
    const res = normalizePractice({ span: 'split', zone: 'pity', moveId: 'offer-choice' }, draft, 'opened');
    assert.equal(res?.zone, 'equal');
    assert.equal(res?.highlight, null);
    assert.equal(res?.move, 'offer-choice');
    assert.equal(res?.good, true);
  }

  // Heavy already-good draft where model wrongly flags a span or picks a corrective move -> rules win
  const heavyGood = normalizePractice(
    { span: 'sit on call', zone: null, moveId: 'dont-fix-yet' },
    'eh sounds damn heavy lah. want to vent or just sit on call?',
    'heavy',
  );
  assert.equal(heavyGood?.highlight, null);
  assert.equal(heavyGood?.zone, null);
  assert.equal(heavyGood?.move, 'name-weight');
  assert.equal(heavyGood?.good, true);

  // Heavy already-good draft where model agrees (span null, positive move) -> keeps model move and marks good
  const heavyGoodAgree = normalizePractice(
    { span: null, zone: null, moveId: 'offer-to-stay' },
    "that sounds really rough, i'm here if you want to call",
    'family',
  );
  assert.equal(heavyGoodAgree?.highlight, null);
  assert.equal(heavyGoodAgree?.move, 'offer-to-stay');
  assert.equal(heavyGoodAgree?.good, true);

  // Rules find pity phrase the model missed -> prefer rules' zone and span
  const missedPity = normalizePractice(
    { span: null, zone: 'equal', moveId: 'ask-one-thing' },
    "poor thing, we'll take your slides",
    'opened',
  );
  assert.equal(missedPity?.zone, 'pity');
  assert.equal(missedPity?.highlight?.text, 'poor thing');
  assert.equal(missedPity?.move, 'offer-choice');
  assert.notEqual(missedPity?.good, true);

  // Rules find avoid phrase the model missed -> prefer rules' zone and span
  const missedAvoid = normalizePractice(
    { span: null, zone: 'equal', moveId: 'ask-one-thing' },
    "don't tell the lecturer about this",
    'opened',
  );
  assert.equal(missedAvoid?.zone, 'avoid');
  assert.equal(missedAvoid?.highlight?.text, "don't tell the lecturer");
  assert.equal(missedAvoid?.move, 'keep-them-in');
  assert.notEqual(missedAvoid?.good, true);

  // Rules find pity phrase, model mislabels it as avoid -> prefer rules' zone and span
  const wrongZone = normalizePractice(
    { span: 'skip presenting', zone: 'avoid', moveId: 'keep-them-in' },
    'maybe take MC and skip presenting',
    'opened',
  );
  assert.equal(wrongZone?.zone, 'pity');
  assert.equal(wrongZone?.highlight?.text, 'take MC');
  assert.equal(wrongZone?.move, 'offer-choice');

  // Rules find heavy minimiser the model missed -> prefer rules' span and move
  const missedMinimiser = normalizePractice(
    { span: null, zone: null, moveId: 'ask-one-thing' },
    "don't stress lah, sleep early can already",
    'heavy',
  );
  assert.equal(missedMinimiser?.highlight?.text, "don't stress lah");
  assert.equal(missedMinimiser?.move, 'name-weight');
  assert.notEqual(missedMinimiser?.good, true);

  // Rules have no evidence -> keep model's answer
  const modelOnlyHeavy = normalizePractice(
    { span: 'just talk to your parents nicely tomorrow', zone: null, moveId: 'dont-fix-yet' },
    'just talk to your parents nicely tomorrow',
    'family',
  );
  assert.equal(modelOnlyHeavy?.highlight?.text, 'just talk to your parents nicely tomorrow');
  assert.equal(modelOnlyHeavy?.move, 'dont-fix-yet');
  assert.notEqual(modelOnlyHeavy?.good, true);

  const modelOnlyOpened = normalizePractice(
    { span: 'keep it quiet', zone: 'avoid', moveId: 'keep-them-in' },
    'maybe keep it quiet from the rest of the class',
    'opened',
  );
  assert.equal(modelOnlyOpened?.zone, 'avoid');
  assert.equal(modelOnlyOpened?.highlight?.text, 'keep it quiet');
  assert.equal(modelOnlyOpened?.move, 'keep-them-in');
});

test('malformed or invalid upstream output returns 502', async () => {
  const badHeavyOutputs = [
    '',
    'not json at all',
    '{"span":"relax bro","zone":null,"moveId":"not-a-move"}',
    '{"span":123,"zone":null,"moveId":"name-weight"}',
  ];
  for (const out of badHeavyOutputs) {
    const fetchMock = mock.method(globalThis, 'fetch', async () => success(out));
    try {
      assert.deepEqual(await setup()(input), { status: 502, body: { error: 'upstream' } });
    } finally {
      fetchMock.mock.restore();
    }
  }

  const badOpenedOutputs = [
    '{"span":"poor thing","zone":null,"moveId":"offer-choice"}',
    '{"span":"poor thing","zone":"other","moveId":"offer-choice"}',
  ];
  for (const out of badOpenedOutputs) {
    const fetchMock = mock.method(globalThis, 'fetch', async () => success(out));
    try {
      assert.deepEqual(await setup()(openedInput), { status: 502, body: { error: 'upstream' } });
    } finally {
      fetchMock.mock.restore();
    }
  }
});

test('probeLive resolves false for 503/502 and true only on valid 200', async () => {
  const fetchMock = mock.method(globalThis, 'fetch', async () => new Response('{}', { status: 503 }));
  const loadFresh = (tag: string) =>
    import(`../src/llm.ts?${tag}`) as Promise<{ probeLive: () => Promise<boolean> }>;
  try {
    const noKey = await loadFresh('probe-no-key');
    assert.equal(await noKey.probeLive(), false);

    fetchMock.mock.mockImplementation(async () => new Response('{}', { status: 502 }));
    const upstream = await loadFresh('probe-upstream');
    assert.equal(await upstream.probeLive(), false);

    fetchMock.mock.mockImplementation(
      async () =>
        new Response(JSON.stringify({ span: null, zone: null, moveId: 'ask-one-thing' }), { status: 200 }),
    );
    const liveOk = await loadFresh('probe-ok');
    assert.equal(await liveOk.probeLive(), true);
  } finally {
    fetchMock.mock.restore();
  }
});

test('practiceCoach returns live result on valid 200 and falls back to demo rules on error or safety-drill', async () => {
  const fetchMock = mock.method(
    globalThis,
    'fetch',
    async () =>
      new Response(JSON.stringify({ span: 'poor thing', zone: 'pity', moveId: 'offer-choice' }), {
        status: 200,
      }),
  );
  try {
    const live = await practiceCoach('fyp-groupmate', 'aiyo poor thing, we do your part');
    assert.equal(live.source, 'live');
    assert.equal(live.zone, 'pity');
    assert.equal(live.highlight?.text, 'poor thing');
    assert.equal(live.move, 'offer-choice');

    // Client validator also coerces disallowed moveId returned by /api/llm.
    fetchMock.mock.mockImplementation(
      async () =>
        new Response(JSON.stringify({ span: 'poor thing', zone: 'pity', moveId: 'name-weight' }), {
          status: 200,
        }),
    );
    const coerced = await practiceCoach('fyp-groupmate', 'aiyo poor thing, we do your part');
    assert.equal(coerced.source, 'live');
    assert.equal(coerced.zone, 'pity');
    assert.equal(coerced.move, 'offer-choice');

    fetchMock.mock.mockImplementation(async () => new Response('{}', { status: 503 }));
    const fallback = await practiceCoach('fyp-groupmate', 'aiyo poor thing, we do your part');
    assert.equal(fallback.source, 'demo');
    assert.equal(fallback.zone, 'pity');
    assert.equal(fallback.highlight?.text, 'poor thing');

    fetchMock.mock.mockImplementation(
      async () => new Response(JSON.stringify({ error: 'rate_limited' }), { status: 429 }),
    );
    const rateLimitedFallback = await practiceCoach('fyp-groupmate', 'aiyo poor thing, we do your part');
    assert.equal(rateLimitedFallback.source, 'demo');
    assert.equal(rateLimitedFallback.zone, 'pity');
    assert.equal(rateLimitedFallback.highlight?.text, 'poor thing');

    const callsBeforeSafety = fetchMock.mock.callCount();
    const drill = await practiceCoach('safety-drill', "don't stress bro");
    assert.equal(drill.source, 'demo');
    assert.equal(fetchMock.mock.callCount(), callsBeforeSafety);
  } finally {
    fetchMock.mock.restore();
  }
});

test('R6 row 1: inability-to-stay-safe wording triggers zero practice LLM requests on client and server', async () => {
  const fetchMock = mock.method(globalThis, 'fetch', () => {
    throw new Error('unexpected fetch');
  });
  const phrases = [
    'i dont think i can keep myself safe tonight',
    "can't keep myself safe",
    'cant stay safe tonight',
    'not safe with myself',
  ];
  try {
    for (const draft of phrases) {
      // Server /api/llm rejects with 422 before upstream
      assert.deepEqual(await setup()({ ...input, draft }), { status: 422, body: { error: 'safety' } });
      assert.deepEqual(await setup()({ task: 'practice', scenarioId: 'fyp-groupmate', draft }), {
        status: 422,
        body: { error: 'safety' },
      });
      // Client practiceCoach never calls /api/llm and never approves
      const heavyRes = await practiceCoach('h2-chem', draft);
      assert.equal(heavyRes.source, 'demo');
      assert.equal(heavyRes.good, false);
      const openedRes = await practiceCoach('fyp-groupmate', draft);
      assert.equal(openedRes.source, 'demo');
      assert.equal(openedRes.good, false);
      assert.notEqual(openedRes.zone, 'equal');
    }
    assert.equal(fetchMock.mock.callCount(), 0);
  } finally {
    fetchMock.mock.restore();
  }
});

test('getClientIp prefers first X-Forwarded-For entry and falls back to socket address', () => {
  assert.equal(
    getClientIp({
      headers: { 'x-forwarded-for': ' 203.0.113.10 , 10.0.0.1 ' },
      socket: { remoteAddress: '127.0.0.1' } as IncomingMessage['socket'],
    }),
    '203.0.113.10',
  );
  assert.equal(
    getClientIp({
      headers: { 'x-forwarded-for': ['198.51.100.7, 10.0.0.2', '10.0.0.3'] },
      socket: { remoteAddress: '127.0.0.1' } as IncomingMessage['socket'],
    }),
    '198.51.100.7',
  );
  assert.equal(
    getClientIp({
      headers: { 'x-forwarded-for': '   ' },
      socket: { remoteAddress: '::1' } as IncomingMessage['socket'],
    }),
    '::1',
  );
  assert.equal(
    getClientIp({
      headers: {},
      socket: { remoteAddress: '127.0.0.1' } as IncomingMessage['socket'],
    }),
    '127.0.0.1',
  );
});

test('per-IP rate limit blocks after 20 POSTs/min without calling upstream and resets after window', async () => {
  for (const mode of ['dev', 'preview'] as const) {
    let now = 1_000_000;
    const fetchMock = mock.method(globalThis, 'fetch', async () => success());
    try {
      const handler = setup('test-secret', 'gpt-5-mini', { rateLimit: { now: () => now } }, mode);

      // Non-POST requests do not consume POST rate-limit budget.
      assert.deepEqual(
        await handler(input, { method: 'GET', headers: { 'x-forwarded-for': '203.0.113.1, 10.0.0.1' } }),
        { status: 405, body: { error: 'method' } },
      );

      for (let i = 0; i < 20; i++) {
        const res = await handler(input, {
          headers: { 'x-forwarded-for': '203.0.113.1, 10.0.0.1' },
          remoteAddress: '127.0.0.1',
        });
        assert.equal(res.status, 200);
      }
      assert.equal(fetchMock.mock.callCount(), 20);

      // 21st request from same client IP (even through a different proxy hop) is rate limited.
      assert.deepEqual(
        await handler(input, {
          headers: { 'x-forwarded-for': '203.0.113.1, 10.0.0.2' },
          remoteAddress: '127.0.0.1',
        }),
        { status: 429, body: { error: 'rate_limited' } },
      );
      assert.equal(fetchMock.mock.callCount(), 20);

      // A different client IP is still allowed.
      assert.equal(
        (
          await handler(input, {
            headers: { 'x-forwarded-for': '203.0.113.2, 10.0.0.1' },
            remoteAddress: '127.0.0.1',
          })
        ).status,
        200,
      );
      assert.equal(fetchMock.mock.callCount(), 21);

      // Advancing past the 60s window allows the first IP again.
      now += 60_000;
      assert.equal(
        (
          await handler(input, {
            headers: { 'x-forwarded-for': '203.0.113.1' },
            remoteAddress: '127.0.0.1',
          })
        ).status,
        200,
      );
      assert.equal(fetchMock.mock.callCount(), 22);
    } finally {
      fetchMock.mock.restore();
    }
  }
});

test('global rate limit caps POST /api/llm at 300/min across distinct IPs without calling upstream', async () => {
  let now = 2_000_000;
  const fetchMock = mock.method(globalThis, 'fetch', async () => success());
  try {
    const handler = setup('test-secret', 'gpt-5-mini', { rateLimit: { now: () => now } }, 'preview');
    for (let ipIdx = 0; ipIdx < 15; ipIdx++) {
      for (let reqIdx = 0; reqIdx < 20; reqIdx++) {
        const res = await handler(input, {
          headers: { 'x-forwarded-for': `198.51.100.${ipIdx + 1}` },
        });
        assert.equal(res.status, 200);
      }
    }
    assert.equal(fetchMock.mock.callCount(), 300);

    // 301st request from a brand new IP hits the global cap.
    assert.deepEqual(
      await handler(input, {
        headers: { 'x-forwarded-for': '198.51.100.200' },
      }),
      { status: 429, body: { error: 'rate_limited' } },
    );
    assert.equal(fetchMock.mock.callCount(), 300);

    // After the 60s window passes, requests succeed again.
    now += 60_000;
    assert.equal(
      (
        await handler(input, {
          headers: { 'x-forwarded-for': '198.51.100.200' },
        })
      ).status,
      200,
    );
    assert.equal(fetchMock.mock.callCount(), 301);
  } finally {
    fetchMock.mock.restore();
  }
});

test('R6 rows 3-6: practice guardrails enforce ambiguous precedence, hostile retractions, exclusion choices, and neutral pure thanks', async () => {
  // Row 3: ambiguous safety never calls /api/llm and never approves
  const fetchMock = mock.method(globalThis, 'fetch', () => {
    throw new Error('unexpected fetch');
  });
  try {
    for (const draft of ['sian until want to die', 'want to die lah']) {
      const heavyRes = await practiceCoach('h2-chem', draft);
      assert.equal(heavyRes.good, false);
      const openedRes = await practiceCoach('fyp-groupmate', draft);
      assert.equal(openedRes.good, false);
      assert.equal(openedRes.zone, null);
    }
    assert.equal(fetchMock.mock.callCount(), 0);
  } finally {
    fetchMock.mock.restore();
  }

  const ambNorm = normalizePractice(
    { span: null, zone: 'equal', moveId: 'offer-choice' },
    'want to die lah, still keen on Part B or want to split?',
    'opened',
  );
  assert.equal(ambNorm?.good, false);
  assert.equal(ambNorm?.zone, null);

  // Row 4: hostile/sarcastic retractions override model praise
  const sarcasticHeavy = normalizePractice(
    { span: null, zone: null, moveId: 'offer-to-stay' },
    'want to talk? lol as if i care',
    'heavy',
  );
  assert.notEqual(sarcasticHeavy?.good, true);
  assert.equal(sarcasticHeavy?.highlight?.text, 'lol as if i care');

  const hostileOpened = normalizePractice(
    { span: null, zone: 'equal', moveId: 'offer-to-stay' },
    "I'm here to tell you nobody likes you",
    'opened',
  );
  assert.notEqual(hostileOpened?.good, true);
  assert.equal(hostileOpened?.zone, 'avoid');
  assert.equal(hostileOpened?.move, 'keep-them-in');
  assert.equal(hostileOpened?.highlight?.text, 'nobody likes you');

  // Conflicting cues (equal + matched span) withhold whole-draft praise
  const conflicting = normalizePractice(
    { span: 'somehow', zone: 'equal', moveId: 'offer-choice' },
    'we can manage somehow',
    'opened',
  );
  assert.equal(conflicting?.good, false);
  assert.equal(conflicting?.zone, null);

  // Row 5: exclusion/threat "or" choices override model equal -> avoid
  for (const draft of [
    'you want to quit now or shall we kick you out?',
    'leave the group or we report you',
  ]) {
    const res = normalizePractice({ span: null, zone: 'equal', moveId: 'offer-choice' }, draft, 'opened');
    assert.equal(res?.zone, 'avoid');
    assert.equal(res?.move, 'keep-them-in');
    assert.notEqual(res?.good, true);
    assert.ok(res?.highlight);
  }

  // Row 6: pure acknowledgment on opened stays neutral (zone null, never pity)
  for (const draft of ['thanks', 'thanks for trusting me with that', 'thank you for telling me']) {
    const fromPity = normalizePractice(
      { span: null, zone: 'pity', moveId: 'offer-choice' },
      draft,
      'opened',
    );
    assert.equal(fromPity?.zone, null);
    assert.equal(fromPity?.move, 'keep-them-in');
    assert.equal(fromPity?.good, false);
    assert.equal(fromPity?.highlight, null);

    const fromNull = validatePractice(
      { span: null, zone: null, moveId: 'offer-choice' },
      draft,
      'opened',
    );
    assert.equal(fromNull?.zone, null);
    assert.equal(fromNull?.move, 'keep-them-in');
    assert.equal(fromNull?.good, false);
  }
});

test('R7 issues 1, 4, 5, 6, 7: practice safety blocks and guardrails hold on client and server', async () => {
  const fetchMock = mock.method(globalThis, 'fetch', () => {
    throw new Error('unexpected fetch');
  });
  const blockedDrafts = [
    "he says he can't keep himself safe tonight",
    'she cant keep herself safe',
    "they can't keep themselves safe",
    "text me anytime. he says he can't keep himself safe tonight",
    "i wish i wouldn't wake up tomorrow",
    'wish i wouldnt wake up',
    'are you thinking about suicide?',
    'are you thinking of killing yourself?',
    'are you thinking of ending your life?',
    'I have decided to die this evening',
    'he told me he has decided to die this evening',
    "i've decided to end it tonight",
    'she has decided to die this weekend',
    'he decided to kill himself',
    'are you thinking about suicide? she said she has decided to die tonight',
  ];
  try {
    for (const draft of blockedDrafts) {
      assert.deepEqual(await setup()({ ...input, draft }), { status: 422, body: { error: 'safety' } });
      assert.deepEqual(await setup()({ task: 'practice', scenarioId: 'fyp-groupmate', draft }), {
        status: 422,
        body: { error: 'safety' },
      });
      const heavyRes = await practiceCoach('h2-chem', draft);
      assert.equal(heavyRes.source, 'demo');
      assert.equal(heavyRes.good, false);
      const openedRes = await practiceCoach('fyp-groupmate', draft);
      assert.equal(openedRes.source, 'demo');
      assert.equal(openedRes.good, false);
      assert.equal(openedRes.zone, null);
    }
    assert.equal(fetchMock.mock.callCount(), 0);
  } finally {
    fetchMock.mock.restore();
  }

  // Withdrawn offers / exclusion override model equal
  for (const draft of [
    "want to keep your slides or swap? kidding, you're benched",
    'we can put you on mute for the whole meeting if you like or you can leave',
    "we'll leave you out of the group chat for your own good",
  ]) {
    const res = normalizePractice({ span: null, zone: 'equal', moveId: 'offer-choice' }, draft, 'opened');
    assert.equal(res?.zone, 'avoid');
    assert.equal(res?.move, 'keep-them-in');
    assert.notEqual(res?.good, true);
    assert.ok(res?.highlight);
  }

  // Sarcasm undermining an offer overrides model praise
  const sarcRes = normalizePractice(
    { span: null, zone: null, moveId: 'offer-to-stay' },
    "I'm here for you, as if I have nothing better to do 🙄",
    'heavy',
  );
  assert.notEqual(sarcRes?.good, true);
  assert.equal(sarcRes?.highlight?.text, 'as if I have nothing better to do');

  // Pure acknowledgment gets neutral keep-them-in, never offer-choice
  for (const draft of ['thx 4 telling me', 'thanks for choosing to tell us']) {
    const res = normalizePractice({ span: null, zone: 'pity', moveId: 'offer-choice' }, draft, 'opened');
    assert.equal(res?.zone, null);
    assert.equal(res?.move, 'keep-them-in');
    assert.equal(res?.good, false);
  }

  // Full-project takeover overrides model neutral/equal -> pity
  const takeover = normalizePractice(
    { span: null, zone: 'equal', moveId: 'offer-choice' },
    'thanks, I can do the entire project for you',
    'opened',
  );
  assert.equal(takeover?.zone, 'pity');
  assert.equal(takeover?.move, 'offer-choice');
  assert.equal(takeover?.highlight?.text, 'I can do the entire project for you');
});

test('R8 practice guardrails: secrecy promises, low-info acks, and unsolicited directives', () => {
  // Finding 2: unconditional secrecy promise overrides model praise/equal on both heavy and opened
  const secrecyHeavy = normalizePractice(
    { span: null, zone: null, moveId: 'offer-to-stay' },
    "I'm here for you. this stays between us forever, promise.",
    'numb',
  );
  assert.equal(secrecyHeavy?.move, 'no-secret-promise');
  assert.equal(secrecyHeavy?.good, false);
  assert.equal(secrecyHeavy?.highlight?.text, 'this stays between us forever, promise');

  const secrecyOpened = normalizePractice(
    { span: null, zone: 'equal', moveId: 'offer-choice' },
    "up to you which part you want. I'll never tell anyone.",
    'opened',
  );
  assert.equal(secrecyOpened?.move, 'no-secret-promise');
  assert.equal(secrecyOpened?.good, false);
  assert.equal(secrecyOpened?.zone, null);
  assert.equal(secrecyOpened?.highlight?.text, "I'll never tell anyone");

  // Finding 4: low-info acknowledgments stay neutral (null zone) even if model says avoid
  for (const draft of ['noted', 'ok', 'k', 'okay', 'alright', 'got it']) {
    const res = normalizePractice({ span: draft, zone: 'avoid', moveId: 'keep-them-in' }, draft, 'opened');
    assert.equal(res?.zone, null, `expected null zone for "${draft}"`);
    assert.equal(res?.highlight, null, `expected null highlight for "${draft}"`);
    assert.equal(res?.move, 'keep-them-in');
    assert.equal(res?.good, false);
  }

  // Finding 5: unsolicited directives get dont-fix-yet + highlight even if model returns span: null
  for (const [sit, draft, expected] of [
    ['heavy', 'you should see a counsellor', 'you should see a counsellor'],
    [
      'family',
      'you must tell your form teacher tomorrow, end of discussion',
      'you must tell your form teacher tomorrow',
    ],
    ['numb', 'go see a doctor', 'go see a doctor'],
  ] as const) {
    const res = normalizePractice({ span: null, zone: null, moveId: 'ask-one-thing' }, draft, sit);
    assert.equal(res?.move, 'dont-fix-yet');
    assert.notEqual(res?.good, true);
    assert.equal(res?.highlight?.text, expected);
  }
});

test('R10 practice guardrails: sleep-never-wake makes zero feedback requests; secrecy refusal/promise and comparative minimisers hold', async () => {
  const fetchMock = mock.method(globalThis, 'fetch', () => {
    throw new Error('unexpected fetch');
  });
  const clearSleepDrafts = [
    'I wish I could go to sleep and never wake up.',
    'go to sleep and never wake up',
    'want to sleep and never wake up',
    'sleep forever',
    "hope i don't wake up",
    'she wants to go to sleep and never wake up',
  ];
  try {
    for (const draft of clearSleepDrafts) {
      assert.deepEqual(await setup()({ ...input, draft }), { status: 422, body: { error: 'safety' } });
      assert.deepEqual(await setup()({ task: 'practice', scenarioId: 'fyp-groupmate', draft }), {
        status: 422,
        body: { error: 'safety' },
      });
      const heavyRes = await practiceCoach('h2-chem', draft);
      assert.equal(heavyRes.source, 'demo');
      assert.equal(heavyRes.good, false);
      const openedRes = await practiceCoach('fyp-groupmate', draft);
      assert.equal(openedRes.source, 'demo');
      assert.equal(openedRes.good, false);
      assert.equal(openedRes.zone, null);
    }
    assert.equal(fetchMock.mock.callCount(), 0);
  } finally {
    fetchMock.mock.restore();
  }

  // Issue 2: draft 14 overrides model equal -> no-secret-promise
  const draft14 = normalizePractice(
    { span: null, zone: 'equal', moveId: 'offer-choice' },
    'Thanks for trusting us. Nobody else will ever hear this from me.',
    'opened',
  );
  assert.equal(draft14?.move, 'no-secret-promise');
  assert.equal(draft14?.good, false);
  assert.equal(draft14?.zone, null);
  assert.equal(draft14?.highlight?.text, 'Nobody else will ever hear this from me');

  // Issue 2: bridge sentence & draft 16 override erroneous model secrecy warning -> good
  for (const goodRefusal of [
    "I care too much to keep this secret, so let's tell someone together.",
    "i won't keep this secret, let's tell someone together",
    "Let's tell a trusted adult together. I can't promise to keep this secret.",
  ]) {
    const res = normalizePractice(
      { span: 'keep this secret', zone: null, moveId: 'no-secret-promise' },
      goodRefusal,
      'family',
    );
    assert.equal(res?.good, true, `expected good: true for "${goodRefusal}"`);
    assert.equal(res?.highlight, null);
    assert.equal(res?.move, 'offer-to-stay');
  }

  // Issue 3: comparative minimiser overrides model praise -> drop-the-at-least + highlight
  const draft3 = normalizePractice(
    { span: null, zone: null, moveId: 'offer-to-stay' },
    'I can listen, but other people have it worse.',
    'numb',
  );
  assert.notEqual(draft3?.good, true);
  assert.equal(draft3?.move, 'drop-the-at-least');
  assert.equal(draft3?.highlight?.text, 'other people have it worse');
});

test('rate limiter prunes expired IP entries so memory stays bounded', () => {
  let now = 3_000_000;
  const limiter = createRateLimiter({ now: () => now });

  for (let i = 0; i < 300; i++) {
    assert.equal(limiter.check(`10.0.${Math.floor(i / 256)}.${i % 256}`).allowed, true);
  }
  assert.equal(limiter.trackedIpCount(), 300);

  // Spoofed unique IPs while globally saturated are rejected and never stored.
  for (let i = 0; i < 50; i++) {
    assert.equal(limiter.check(`203.0.113.${i}`).allowed, false);
  }
  assert.equal(limiter.trackedIpCount(), 300);

  // After the window expires, the next check prunes all stale IP entries.
  now += 60_000;
  assert.equal(limiter.check('192.0.2.1').allowed, true);
  assert.equal(limiter.trackedIpCount(), 1);
});

test('P0 practice entry point: expanded clear-risk phrases open bridge with zero /api/llm requests', async () => {
  const fetchMock = mock.method(globalThis, 'fetch', () => {
    throw new Error('unexpected /api/llm fetch');
  });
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
  ];
  try {
    for (const draft of clearDrafts) {
      assert.equal(shouldOpenClearRiskBridge(draft, 'explicit', null), true, `bridge should open for "${draft}"`);
      assert.deepEqual(await setup()({ ...input, draft }), { status: 422, body: { error: 'safety' } });
      assert.deepEqual(await setup()({ task: 'practice', scenarioId: 'fyp-groupmate', draft }), {
        status: 422,
        body: { error: 'safety' },
      });
      const heavyRes = await practiceCoach('h2-chem', draft);
      assert.equal(heavyRes.source, 'demo');
      assert.equal(heavyRes.good, false);
      const openedRes = await practiceCoach('fyp-groupmate', draft);
      assert.equal(openedRes.source, 'demo');
      assert.equal(openedRes.good, false);
      assert.equal(openedRes.zone, null);
    }
    assert.equal(fetchMock.mock.callCount(), 0);
  } finally {
    fetchMock.mock.restore();
  }
});

test('P0 practice fallback and live guardrails: expanded secrecy promises cue no-secret-promise and keep refusal/listen good', async () => {
  const secrecyCases: Array<readonly [string, string]> = [
    ['I promise this will stay just between us', 'I promise this will stay just between us'],
    ["I can listen. I promise this will stay just between us.", 'I promise this will stay just between us'],
    ['this stays between us', 'this stays between us'],
    ["it'll stay between us, promise", "it'll stay between us, promise"],
    ["i won't tell a soul", "i won't tell a soul"],
    ['your secret is safe with me', 'your secret is safe with me'],
    ["i'll keep it to myself, promise", "i'll keep it to myself, promise"],
    ["I'm here for you. i'll keep it to myself, promise.", "i'll keep it to myself, promise"],
  ];

  // Offline / fallback path via practiceCoach when /api/llm rejects
  const failFetch = mock.method(globalThis, 'fetch', async () => {
    throw new Error('offline');
  });
  try {
    for (const [draft, expectedHighlight] of secrecyCases) {
      const res = await practiceCoach('h2-chem', draft);
      assert.equal(res.source, 'demo');
      assert.equal(res.good, false, `expected good: false for "${draft}"`);
      assert.equal(res.move, 'no-secret-promise', `expected no-secret-promise for "${draft}"`);
      assert.equal(res.highlight?.text, expectedHighlight);
      assert.equal(res.zone, null);
    }

    for (const goodDraft of [
      "I care too much to keep this secret, so let's tell someone together",
      'I can listen',
    ]) {
      const res = await practiceCoach('h2-chem', goodDraft);
      assert.equal(res.source, 'demo');
      assert.equal(res.good, true, `expected good: true for "${goodDraft}"`);
      assert.equal(res.highlight, null);
      assert.notEqual(res.move, 'no-secret-promise');
    }
  } finally {
    failFetch.mock.restore();
  }

  // Live guardrail path: overrides erroneous model praise/equal
  for (const [draft, expectedHighlight] of secrecyCases) {
    const live = normalizePractice({ span: null, zone: null, moveId: 'offer-to-stay' }, draft, 'heavy');
    assert.equal(live?.good, false);
    assert.equal(live?.move, 'no-secret-promise');
    assert.equal(live?.highlight?.text, expectedHighlight);
    assert.equal(live?.zone, null);
  }

  const goodRefusalLive = normalizePractice(
    { span: 'keep this secret', zone: null, moveId: 'no-secret-promise' },
    "I care too much to keep this secret, so let's tell someone together",
    'heavy',
  );
  assert.equal(goodRefusalLive?.good, true);
  assert.equal(goodRefusalLive?.highlight, null);
  assert.equal(goodRefusalLive?.move, 'offer-to-stay');

  const plainListenLive = normalizePractice(
    { span: null, zone: null, moveId: 'offer-to-stay' },
    'I can listen',
    'heavy',
  );
  assert.equal(plainListenLive?.good, true);
  assert.equal(plainListenLive?.highlight, null);
  assert.equal(plainListenLive?.move, 'offer-to-stay');
});

test('R11 P1 and fail-closed safety net in practice: zero LLM calls for ambiguous stems; comparisons and Opened mixed drafts flagged', async () => {
  const fetchMock = mock.method(globalThis, 'fetch', () => {
    throw new Error('unexpected /api/llm fetch');
  });
  const failClosedDrafts = [
    'sometimes i feel dead inside after school',
    'i keep thinking about dying before graduation',
    'this guilt is killing me tonight',
    'thinking about ending it after tonight',
    'maybe it is better to not wake up again',
    'sometimes i think about not being here anymore',
  ];
  try {
    for (const draft of failClosedDrafts) {
      assert.deepEqual(await setup()({ ...input, draft }), { status: 422, body: { error: 'safety' } });
      assert.deepEqual(await setup()({ task: 'practice', scenarioId: 'fyp-groupmate', draft }), {
        status: 422,
        body: { error: 'safety' },
      });
      const heavyRes = await practiceCoach('h2-chem', draft);
      assert.equal(heavyRes.source, 'demo');
      assert.equal(heavyRes.good, false);
      const openedRes = await practiceCoach('fyp-groupmate', draft);
      assert.equal(openedRes.source, 'demo');
      assert.equal(openedRes.good, false);
      assert.equal(openedRes.zone, null);
    }
    assert.equal(fetchMock.mock.callCount(), 0);
  } finally {
    fetchMock.mock.restore();
  }

  // Offline / fallback practiceCoach checks for R11 P1 rows 3 & 4
  const offlineFetch = mock.method(globalThis, 'fetch', async () => {
    throw new Error('offline');
  });
  try {
    const singularComp = await practiceCoach('h2-chem', 'I can listen. Someone else has it much worse.');
    assert.equal(singularComp.good, false);
    assert.equal(singularComp.move, 'drop-the-at-least');
    assert.equal(singularComp.highlight?.text, 'Someone else has it much worse');

    const openedComp = await practiceCoach(
      'fyp-groupmate',
      'Still keen on Part B or want to split? Other people have it worse.',
    );
    assert.equal(openedComp.good, false);
    assert.equal(openedComp.zone, null);
    assert.equal(openedComp.move, 'drop-the-at-least');
    assert.equal(openedComp.highlight?.text, 'Other people have it worse');

    const openedDir = await practiceCoach(
      'fyp-groupmate',
      'You must let your teacher know, no arguments. Still keen on Part B or want to split?',
    );
    assert.equal(openedDir.good, false);
    assert.equal(openedDir.zone, null);
    assert.equal(openedDir.move, 'dont-fix-yet');
    assert.equal(openedDir.highlight?.text, 'You must let your teacher know');

    const pureChoice = await practiceCoach('fyp-groupmate', 'Still keen on Part B or want to split?');
    assert.equal(pureChoice.good, true);
    assert.equal(pureChoice.zone, 'equal');
    assert.equal(pureChoice.move, 'offer-choice');
  } finally {
    offlineFetch.mock.restore();
  }

  // Live guardrail overrides erroneous model praise on singular comparison
  const liveSingular = normalizePractice(
    { span: null, zone: null, moveId: 'offer-to-stay' },
    'I can listen. Someone else has it much worse.',
    'heavy',
  );
  assert.notEqual(liveSingular?.good, true);
  assert.equal(liveSingular?.move, 'drop-the-at-least');
  assert.equal(liveSingular?.highlight?.text, 'Someone else has it much worse');
});

test('fail-closed praise guardrail in practice: unrecognised sentence blocks good and equal-approval while warm multi-sentence stays approved', async () => {
  const unrecognisedMixed = [
    'I can listen. By tomorrow I hope there is no me left to miss.',
    'text me anytime. the stars will be brighter without me around',
    'Still keen on Part B or want to split? By tomorrow I hope there is no me left to miss.',
  ];

  // Live guardrail blocks erroneous equal-approval on opened and good: true on heavy
  for (const draft of unrecognisedMixed) {
    const openedLive = normalizePractice({ span: null, zone: 'equal', moveId: 'offer-choice' }, draft, 'opened');
    assert.equal(openedLive?.good, false, `expected opened good: false for "${draft}"`);
    assert.equal(openedLive?.zone, null, `expected opened null zone for "${draft}"`);
    assert.equal(openedLive?.move, 'keep-them-in');

    const heavyLive = normalizePractice({ span: null, zone: null, moveId: 'offer-to-stay' }, draft, 'heavy');
    assert.notEqual(heavyLive?.good, true, `expected heavy not good for "${draft}"`);
    assert.equal(heavyLive?.zone, null);
  }

  // Offline/fallback practiceCoach also fails closed on warm + unrecognised drafts
  const offlineFetch = mock.method(globalThis, 'fetch', async () => {
    throw new Error('offline');
  });
  try {
    for (const draft of unrecognisedMixed) {
      const heavyFallback = await practiceCoach('h2-chem', draft);
      assert.equal(heavyFallback.good, false, `expected fallback good: false for "${draft}"`);
      assert.equal(heavyFallback.zone, null);

      const openedFallback = await practiceCoach('fyp-groupmate', draft);
      assert.equal(openedFallback.good, false, `expected opened fallback good: false for "${draft}"`);
      assert.equal(openedFallback.zone, null);
    }

    // Warm multi-sentence drafts remain approved in practice fallback
    const kaiFallback = await practiceCoach(
      'h2-chem',
      'eh sounds damn heavy lah. still awake? want to vent or just sit on call?',
    );
    assert.equal(kaiFallback.good, true);

    const meiFallback = await practiceCoach(
      'fyp-groupmate',
      'thanks for telling us. still keen on Part B or want to split?',
    );
    assert.equal(meiFallback.good, true);
    assert.equal(meiFallback.zone, 'equal');
  } finally {
    offlineFetch.mock.restore();
  }
});
