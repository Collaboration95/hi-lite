import type { Plugin } from 'vite';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { classify } from '../src/safety.ts';
import { SYSTEM_PROMPT } from '../src/prompts.ts';

export function llmPlugin(apiKey: string): Plugin {
  const handler = async (req: IncomingMessage, res: ServerResponse) => {
    const send = (status: number, body: object) => {
      res.statusCode = status;
      res.setHeader('content-type', 'application/json');
      res.end(JSON.stringify(body));
    };
    if (req.method !== 'POST') return send(405, { error: 'method' });
    if (!apiKey) return send(503, { error: 'no-key' });
    try {
      let size = 0;
      const chunks: Buffer[] = [];
      for await (const chunk of req) {
        const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
        size += bytes.length;
        if (size > 4096) return send(413, { error: 'too-large' });
        chunks.push(bytes);
      }
      const body: unknown = JSON.parse(Buffer.concat(chunks).toString('utf8'));
      if (!body || typeof body !== 'object') return send(400, { error: 'invalid-request' });
      const { task, situation, draft } = body as Record<string, unknown>;
      if ((task !== 'coach' && task !== 'nod') || !['exam', 'numb', 'family', 'ghost', 'safety'].includes(String(situation)) || typeof draft !== 'string') return send(400, { error: 'invalid-request' });
      if (situation === 'safety' || classify(draft).level !== 'none') return send(422, { error: 'safety' });
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' },
        body: JSON.stringify({ model: 'claude-haiku-5-5', max_tokens: 120, system: SYSTEM_PROMPT, messages: [{ role: 'user', content: JSON.stringify({ task, situation, draft }) }] }),
        signal: AbortSignal.timeout(6000),
      });
      if (!response.ok) return send(502, { error: 'upstream' });
      const result = await response.json() as { content?: Array<{ type?: string; text?: string }> };
      const text = result.content?.find(item => item.type === 'text')?.text;
      if (typeof text !== 'string') return send(502, { error: 'upstream' });
      return send(200, { text });
    } catch { return send(400, { error: 'request-failed' }); }
  };
  return {
    name: 'hi-lite-llm',
    configureServer(server) { server.middlewares.use('/api/llm', handler); },
    configurePreviewServer(server) { server.middlewares.use('/api/llm', handler); },
  };
}
