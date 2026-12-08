import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { ViteDevServer } from 'vite';
import { llmPlugin, parseJsonObject, pickModel } from '../server/llmPlugin.ts';
import { matchSpan, normalizePractice, practiceCoach, validatePractice } from '../src/llm.ts';

test('picks the newest small numbered GPT model, preferring nano', () => {
  assert.equal(
    pickModel(['gpt-4.1-mini', 'gpt-5-mini', 'gpt-5.1-mini', 'gpt-5.1-nano', 'gpt-5-nano']),
    'gpt-5.1-nano',
  );
  assert.equal(pickModel(['gpt-5-mini-2026-01-01', 'gpt-5-mini', 'gpt-5-mini-2025-01-01']), 'gpt-5-mini');
  assert.equal(pickModel(['gpt-5-mini-2025-01-01', 'gpt-5-mini-2026-01-01']), 'gpt-5-mini-2026-01-01');
  assert.equal(pickModel(['gpt-5', 'gpt-5-mini-audio-preview', 'other-mini']), null);
});

function setup(key = 'test-secret', model = 'gpt-5-mini') {
  let handler!: (req: IncomingMessage, res: ServerResponse) => Promise<void>;
  const plugin = llmPlugin(key, model);
  const configure = plugin.configureServer;
  if (typeof configure !== 'function') throw new Error('missing middleware');
  configure.call({} as never, {
    middlewares: {
      use: (_path: string, fn: typeof handler) => {
        handler = fn;
      },
    },
  } as unknown as ViteDevServer);
  return async (payload: unknown, method = 'POST') => {
    const raw = typeof payload === 'string' ? payload : JSON.stringify(payload);
    const req = Readable.from([Buffer.from(raw)]) as IncomingMessage;
    req.method = method;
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
      expected: { span: null, zone: 'equal', moveId: 'ask-one-thing' },
    },
    {
      req: { task: 'practice', scenarioId: 'fyp-groupmate', draft: 'thanks for telling us, your call' },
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

  // normalizePractice returns null highlight on equal zone even if model invented a span
  const equalRes = normalizePractice(
    { span: 'invented', zone: 'equal', moveId: 'ask-one-thing' },
    'poor thing, we cover',
    'opened',
  );
  assert.equal(equalRes?.highlight, null);
  assert.equal(equalRes?.zone, 'equal');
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

    const callsBeforeSafety = fetchMock.mock.callCount();
    const drill = await practiceCoach('safety-drill', "don't stress bro");
    assert.equal(drill.source, 'demo');
    assert.equal(fetchMock.mock.callCount(), callsBeforeSafety);
  } finally {
    fetchMock.mock.restore();
  }
});
