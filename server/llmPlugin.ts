import type { Plugin } from 'vite';

// STUB: owned by the logic delegate. Returns 503 no-key until implemented.
export function llmPlugin(_apiKey: string): Plugin {
  return {
    name: 'hi-lite-llm',
    configureServer(server) {
      server.middlewares.use('/api/llm', (_req, res) => {
        res.statusCode = 503;
        res.setHeader('content-type', 'application/json');
        res.end(JSON.stringify({ error: 'no-key' }));
      });
    },
  };
}
