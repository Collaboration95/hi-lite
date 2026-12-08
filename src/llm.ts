import type { CoachResult, MoveId, NodResult, SituationId } from './types.ts';
import { scriptedCoach, scriptedNod } from './coach.ts';
import { classify } from './safety.ts';

const moves = new Set<MoveId>(['name-weight', 'say-what-you-hear', 'ask-one-thing', 'dont-fix-yet', 'offer-to-stay', 'drop-the-at-least']);
export function validateCoach(value: unknown, draft: string): CoachResult | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;
  if (typeof v.phrase !== 'string' || typeof v.move !== 'string' || !moves.has(v.move as MoveId)) return null;
  const start = v.phrase ? draft.indexOf(v.phrase) : -1;
  if (v.phrase && start < 0) return null;
  return { highlight: start < 0 ? null : { start, end: start + v.phrase.length, text: v.phrase }, sigh: null, move: v.move as MoveId, source: 'live' };
}
async function request(task: 'coach' | 'nod', situation: SituationId, draft: string): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const response = await fetch('/api/llm', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ task, situation, draft }), signal: controller.signal });
    if (!response.ok) throw new Error('request failed');
    const body: unknown = await response.json();
    if (!body || typeof body !== 'object' || typeof (body as Record<string, unknown>).text !== 'string') throw new Error('invalid response');
    return JSON.parse((body as { text: string }).text) as unknown;
  } finally { clearTimeout(timer); }
}
let probe: Promise<boolean> | undefined;
let live = false;
export function forcedDemo(): boolean { return new URLSearchParams(globalThis.location?.search ?? '').get('demo') === '1'; }
export function isLive(): boolean { return live && !forcedDemo(); }
export function probeLive(): Promise<boolean> {
  if (forcedDemo()) return Promise.resolve(false);
  return probe ??= request('coach', 'exam', 'hello').then(value => {
    live = validateCoach(value, 'hello') !== null;
    return live;
  }).catch(() => { live = false; return false; });
}
export async function coachDraft(situation: SituationId, draft: string): Promise<CoachResult> {
  const fallback = scriptedCoach(situation, draft);
  if (situation === 'safety' || classify(draft).level !== 'none' || !isLive()) return fallback;
  try { return validateCoach(await request('coach', situation, draft), draft) ?? fallback; } catch { return fallback; }
}
export async function checkRewrite(situation: SituationId, text: string): Promise<NodResult> {
  const fallback = scriptedNod(text);
  if (situation === 'safety' || classify(text).level !== 'none' || !isLive()) return fallback;
  try {
    const result = await request('nod', situation, text);
    if (!result || typeof result !== 'object' || typeof (result as Record<string, unknown>).nod !== 'boolean') return fallback;
    return { nod: (result as { nod: boolean }).nod, source: 'live' };
  } catch { return fallback; }
}
