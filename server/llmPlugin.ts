import type { Plugin } from 'vite';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { classify } from '../src/safety.ts';
import { normalizePractice } from '../src/llm.ts';
import { getPracticeScenario } from '../src/practice.ts';
import { buildPracticeSystemPrompt, buildPracticeUserMessage } from '../src/prompts.ts';

const MAX_BODY_BYTES = 4096;
const MAX_DRAFT_CHARS = 600;
const SERVER_TIMEOUT_MS = 8000;
const MAX_COMPLETION_TOKENS = 512;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_PER_IP = 20;
const RATE_LIMIT_GLOBAL = 300;

export interface RateLimitOptions {
  windowMs?: number;
  perIpLimit?: number;
  globalLimit?: number;
  now?: () => number;
}

export interface RateLimitDecision {
  allowed: boolean;
  retryAfterSeconds?: number;
}

export interface RateLimiter {
  check(ip: string): RateLimitDecision;
  prune(now?: number): void;
  trackedIpCount(): number;
}

export interface LlmPluginOptions {
  rateLimit?: RateLimitOptions;
}

export function getClientIp(req: Pick<IncomingMessage, 'headers' | 'socket'>): string {
  const forwarded = req.headers?.['x-forwarded-for'];
  const raw = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  if (typeof raw === 'string') {
    const first = raw.split(',')[0]?.trim();
    if (first) return first;
  }
  const remote = req.socket?.remoteAddress?.trim();
  return remote || 'unknown';
}

function pruneTimestamps(timestamps: number[], cutoff: number): void {
  let firstValid = 0;
  while (firstValid < timestamps.length && timestamps[firstValid] <= cutoff) {
    firstValid++;
  }
  if (firstValid > 0) {
    timestamps.splice(0, firstValid);
  }
}

export function createRateLimiter(options: RateLimitOptions = {}): RateLimiter {
  const windowMs = options.windowMs ?? RATE_LIMIT_WINDOW_MS;
  const perIpLimit = options.perIpLimit ?? RATE_LIMIT_PER_IP;
  const globalLimit = options.globalLimit ?? RATE_LIMIT_GLOBAL;
  const nowFn = options.now ?? Date.now;

  const globalHits: number[] = [];
  const ipHits = new Map<string, number[]>();
  let lastPruneAt = nowFn();

  const prune = (now = nowFn()) => {
    const cutoff = now - windowMs;
    pruneTimestamps(globalHits, cutoff);
    for (const [ip, hits] of ipHits) {
      pruneTimestamps(hits, cutoff);
      if (hits.length === 0) {
        ipHits.delete(ip);
      }
    }
    lastPruneAt = now;
  };

  const check = (ip: string): RateLimitDecision => {
    const now = nowFn();
    const cutoff = now - windowMs;

    if (now - lastPruneAt >= windowMs || ipHits.size > globalLimit) {
      prune(now);
    } else {
      pruneTimestamps(globalHits, cutoff);
    }

    const existing = ipHits.get(ip);
    if (existing) {
      pruneTimestamps(existing, cutoff);
      if (existing.length === 0) {
        ipHits.delete(ip);
      }
    }

    if (globalHits.length >= globalLimit) {
      const oldest = globalHits[0] ?? now;
      return {
        allowed: false,
        retryAfterSeconds: Math.max(1, Math.ceil((oldest + windowMs - now) / 1000)),
      };
    }

    const currentIpHits = ipHits.get(ip);
    if (currentIpHits && currentIpHits.length >= perIpLimit) {
      const oldest = currentIpHits[0] ?? now;
      return {
        allowed: false,
        retryAfterSeconds: Math.max(1, Math.ceil((oldest + windowMs - now) / 1000)),
      };
    }

    globalHits.push(now);
    if (currentIpHits) {
      currentIpHits.push(now);
    } else {
      ipHits.set(ip, [now]);
    }
    return { allowed: true };
  };

  return {
    check,
    prune,
    trackedIpCount: () => ipHits.size,
  };
}

/** Prefer the newest numbered GPT family, then nano over mini, then the canonical ID. */
export function pickModel(ids: string[]): string | null {
  const candidates = ids.flatMap((id) => {
    const match = /^gpt-(\d+)(?:\.(\d+))?-(nano|mini)(?:-(\d{4}-\d{2}-\d{2}))?$/.exec(id);
    return match
      ? [{ id, major: Number(match[1]), minor: Number(match[2] ?? 0), size: match[3], date: match[4] ?? '' }]
      : [];
  });
  candidates.sort(
    (a, b) =>
      b.major - a.major ||
      b.minor - a.minor ||
      (a.size === b.size ? 0 : a.size === 'nano' ? -1 : 1) ||
      (a.date === b.date ? 0 : !a.date ? -1 : !b.date ? 1 : b.date.localeCompare(a.date)),
  );
  return candidates[0]?.id ?? null;
}

export function parseJsonObject(text: string): unknown {
  const trimmed = text.trim();
  if (!trimmed) return null;
  try {
    return JSON.parse(trimmed);
  } catch {
    // Fall through to fence/brace extraction.
  }

  const unfenced = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();
  if (unfenced !== trimmed) {
    try {
      return JSON.parse(unfenced);
    } catch {
      // Fall through to brace extraction.
    }
  }

  const start = trimmed.indexOf('{');
  const end = trimmed.lastIndexOf('}');
  if (start >= 0 && end > start) {
    try {
      return JSON.parse(trimmed.slice(start, end + 1));
    } catch {
      return null;
    }
  }
  return null;
}

export function llmPlugin(apiKey: string, configuredModel = '', options: LlmPluginOptions = {}): Plugin {
  let modelPromise: Promise<string | null> | undefined;
  const noReasoningEffort = new Set<string>();
  const useLegacyMaxTokens = new Set<string>();
  const rateLimiter = createRateLimiter(options.rateLimit);

  const getModel = (signal: AbortSignal): Promise<string | null> => {
    if (configuredModel.trim()) return Promise.resolve(configuredModel.trim());
    return (modelPromise ??= (async () => {
      const response = await fetch('https://api.openai.com/v1/models', {
        headers: { Authorization: `Bearer ${apiKey}` },
        signal,
      });
      if (!response.ok) return null;
      const data: unknown = await response.json();
      if (!data || typeof data !== 'object' || !Array.isArray((data as { data?: unknown }).data)) return null;
      const ids = (data as { data: unknown[] }).data.flatMap((item) =>
        item && typeof item === 'object' && typeof (item as { id?: unknown }).id === 'string'
          ? [(item as { id: string }).id]
          : [],
      );
      return pickModel(ids);
    })()
      .catch(() => null)
      .then((picked) => {
        if (!picked) modelPromise = undefined;
        return picked;
      }));
  };

  const handler = async (req: IncomingMessage, res: ServerResponse) => {
    const send = (status: number, body: object) => {
      res.statusCode = status;
      res.setHeader('content-type', 'application/json');
      res.end(JSON.stringify(body));
    };

    if (req.method !== 'POST') return send(405, { error: 'method' });

    const limit = rateLimiter.check(getClientIp(req));
    if (!limit.allowed) {
      if (limit.retryAfterSeconds !== undefined) {
        res.setHeader('retry-after', String(limit.retryAfterSeconds));
      }
      return send(429, { error: 'rate_limited' });
    }

    if (!apiKey) return send(503, { error: 'no-key' });

    let body: unknown;
    try {
      let size = 0;
      const chunks: Buffer[] = [];
      for await (const chunk of req) {
        const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
        size += bytes.length;
        if (size > MAX_BODY_BYTES) return send(413, { error: 'too-large' });
        chunks.push(bytes);
      }
      body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    } catch {
      return send(400, { error: 'invalid-request' });
    }

    if (!body || typeof body !== 'object') return send(400, { error: 'invalid-request' });
    const { task, scenarioId, draft } = body as Record<string, unknown>;
    if (
      task !== 'practice' ||
      typeof scenarioId !== 'string' ||
      typeof draft !== 'string' ||
      draft.length > MAX_DRAFT_CHARS
    ) {
      return send(400, { error: 'invalid-request' });
    }

    const scenario = getPracticeScenario(scenarioId);
    if (!scenario) return send(400, { error: 'invalid-request' });

    if (scenario.safetyDrill || classify(draft).level !== 'none') {
      return send(422, { error: 'safety' });
    }

    try {
      const signal = AbortSignal.timeout(SERVER_TIMEOUT_MS);
      const model = await getModel(signal);
      if (!model) return send(502, { error: 'upstream' });

      const payload: Record<string, unknown> = {
        model,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: buildPracticeSystemPrompt(scenario.situation) },
          { role: 'user', content: buildPracticeUserMessage(scenario, draft) },
        ],
      };
      if (useLegacyMaxTokens.has(model)) {
        payload.max_tokens = MAX_COMPLETION_TOKENS;
      } else {
        payload.max_completion_tokens = MAX_COMPLETION_TOKENS;
      }
      if (!noReasoningEffort.has(model)) {
        payload.reasoning_effort = 'low';
      }

      const request = (data: object) =>
        fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: { 'content-type': 'application/json', Authorization: `Bearer ${apiKey}` },
          body: JSON.stringify(data),
          signal,
        });

      let response = await request(payload);
      for (let attempt = 0; attempt < 2 && !response.ok && response.status === 400; attempt++) {
        let error: unknown;
        try {
          error = await response.json();
        } catch {
          break;
        }
        const detail =
          error && typeof error === 'object'
            ? (error as { error?: { param?: unknown; code?: unknown; message?: unknown } }).error
            : undefined;
        const message = typeof detail?.message === 'string' ? detail.message : '';
        if (
          'reasoning_effort' in payload &&
          (detail?.param === 'reasoning_effort' || message.includes('reasoning_effort'))
        ) {
          noReasoningEffort.add(model);
          delete payload.reasoning_effort;
          response = await request(payload);
          continue;
        }
        if (
          'max_completion_tokens' in payload &&
          detail?.param === 'max_completion_tokens' &&
          (detail.code === 'unsupported_parameter' || detail.code === 'unknown_parameter')
        ) {
          useLegacyMaxTokens.add(model);
          delete payload.max_completion_tokens;
          payload.max_tokens = MAX_COMPLETION_TOKENS;
          response = await request(payload);
          continue;
        }
        break;
      }

      if (!response.ok) return send(502, { error: 'upstream' });
      const result: unknown = await response.json();
      const text = (result as { choices?: Array<{ message?: { content?: unknown } }> })?.choices?.[0]?.message
        ?.content;
      if (typeof text !== 'string' || !text.trim() || text.includes(apiKey)) {
        return send(502, { error: 'upstream' });
      }

      const value = parseJsonObject(text);
      const validated = normalizePractice(value, draft, scenario.situation);
      if (!validated) return send(502, { error: 'upstream' });

      return send(200, {
        span: validated.highlight?.text ?? null,
        zone: validated.zone,
        moveId: validated.move,
      });
    } catch {
      return send(502, { error: 'upstream' });
    }
  };

  return {
    name: 'hi-lite-llm',
    configureServer(server) {
      server.middlewares.use('/api/llm', handler);
    },
    configurePreviewServer(server) {
      server.middlewares.use('/api/llm', handler);
    },
  };
}
