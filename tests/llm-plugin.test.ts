import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { ViteDevServer } from 'vite';
import { llmPlugin, pickModel } from '../server/llmPlugin.ts';

test('picks the newest small numbered GPT model, preferring nano', () => {
  assert.equal(pickModel(['gpt-4.1-mini', 'gpt-5-mini', 'gpt-5.1-mini', 'gpt-5.1-nano', 'gpt-5-nano']), 'gpt-5.1-nano');
  assert.equal(pickModel(['gpt-5-mini-2026-01-01', 'gpt-5-mini', 'gpt-5-mini-2025-01-01']), 'gpt-5-mini');
  assert.equal(pickModel(['gpt-5-mini-2025-01-01', 'gpt-5-mini-2026-01-01']), 'gpt-5-mini-2026-01-01');
  assert.equal(pickModel(['gpt-5', 'gpt-5-mini-audio-preview', 'other-mini']), null);
});

function setup(key = 'test-secret', model = 'gpt-5-mini') {
  let handler!: (req: IncomingMessage, res: ServerResponse) => Promise<void>;
  const plugin = llmPlugin(key, model);
  const configure = plugin.configureServer;
  if (typeof configure !== 'function') throw new Error('missing middleware');
  configure({ middlewares: { use: (_path: string, fn: typeof handler) => { handler = fn; } } } as unknown as ViteDevServer);
  return async (payload: unknown) => {
    const req = Readable.from([Buffer.from(JSON.stringify(payload))]) as IncomingMessage;
    req.method = 'POST';
    let text = '';
    const res = { statusCode: 0, setHeader() {}, end(value: string) { text = value; } } as unknown as ServerResponse;
    await handler(req, res);
    return { status: res.statusCode, body: JSON.parse(text) as Record<string, unknown> };
  };
}
const input = { task: 'coach', situation: 'exam', draft: 'hello' };
const success = (text = '{"phrase":"hello","move":"name-weight"}') => new Response(JSON.stringify({ choices: [{ message: { content: text } }] }), { status: 200 });

test('missing key returns 503 without contacting upstream', async () => {
  const fetchMock = mock.method(globalThis, 'fetch', () => { throw new Error('unexpected fetch'); });
  try { assert.deepEqual(await setup('')(input), { status: 503, body: { error: 'no-key' } }); assert.equal(fetchMock.mock.callCount(), 0); } finally { fetchMock.mock.restore(); }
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
  } finally { fetchMock.mock.restore(); log.mock.restore(); error.mock.restore(); warn.mock.restore(); }
});

test('successful response uses JSON mode and passes valid output through', async () => {
  const fetchMock = mock.method(globalThis, 'fetch', async (_url, init) => {
    const sent = JSON.parse(String(init?.body));
    assert.equal(sent.model, 'gpt-5-mini');
    assert.deepEqual(sent.response_format, { type: 'json_object' });
    assert.equal(sent.max_completion_tokens, 120);
    assert.equal(sent.temperature, undefined);
    return success();
  });
  try { assert.deepEqual(await setup()(input), { status: 200, body: { text: '{"phrase":"hello","move":"name-weight"}' } }); } finally { fetchMock.mock.restore(); }
});

test('safety inputs never reach upstream', async () => {
  const fetchMock = mock.method(globalThis, 'fetch', () => { throw new Error('unexpected fetch'); });
  try {
    for (const draft of ['kill myself', 'so done']) assert.deepEqual(await setup()({ ...input, draft }), { status: 422, body: { error: 'safety' } });
    assert.equal(fetchMock.mock.callCount(), 0);
  } finally { fetchMock.mock.restore(); }
});

test('discovers a model once and caches it', async () => {
  const fetchMock = mock.method(globalThis, 'fetch', async (url) => String(url).endsWith('/models') ? new Response(JSON.stringify({ data: [{ id: 'gpt-5-mini' }, { id: 'gpt-5.1-nano' }] })) : success());
  try {
    const handler = setup('test-secret', '');
    assert.equal((await handler(input)).status, 200);
    assert.equal((await handler(input)).status, 200);
    assert.equal(fetchMock.mock.calls.filter(c => String(c.arguments[0]).endsWith('/models')).length, 1);
    assert.equal(JSON.parse(String(fetchMock.mock.calls[1].arguments[1]?.body)).model, 'gpt-5.1-nano');
  } finally { fetchMock.mock.restore(); }
});

test('retries with max_tokens only when the new parameter is unsupported', async () => {
  const fetchMock = mock.method(globalThis, 'fetch', async (_url, init) => {
    const sent = JSON.parse(String(init?.body));
    if ('max_completion_tokens' in sent) return new Response(JSON.stringify({ error: { param: 'max_completion_tokens', code: 'unsupported_parameter' } }), { status: 400 });
    assert.equal(sent.max_tokens, 120);
    return success();
  });
  try { assert.equal((await setup()(input)).status, 200); assert.equal(fetchMock.mock.callCount(), 2); } finally { fetchMock.mock.restore(); }
});

test('malformed or invalid upstream output falls back', async () => {
  const fetchMock = mock.method(globalThis, 'fetch', async () => success('{"phrase":"rewritten","move":"name-weight"}'));
  try { assert.deepEqual(await setup()(input), { status: 502, body: { error: 'upstream' } }); } finally { fetchMock.mock.restore(); }
});

test('probeLive resolves false for 503 and 502 responses', async () => {
  const fetchMock = mock.method(globalThis, 'fetch', async () => new Response('{}', { status: 503 }));
  try {
    const noKey = await import('../src/llm.ts?probe-no-key');
    assert.equal(await noKey.probeLive(), false);
    fetchMock.mock.mockImplementation(async () => new Response('{}', { status: 502 }));
    const upstream = await import('../src/llm.ts?probe-upstream');
    assert.equal(await upstream.probeLive(), false);
  } finally { fetchMock.mock.restore(); }
});
