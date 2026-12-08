// Public engine API used by the UI. Signatures are a contract: the logic delegate
// implements the bodies (and may split work into safety.ts / coach.ts / llm.ts / prompts.ts),
// but must keep these exports and types unchanged.
import type { CoachResult, NodResult, SafetyResult, SituationId } from './types';
import { DEMO } from './moves';

export interface Flags {
  /** scripted outputs only (forced by ?demo=1, or on when /api/llm returns 503) */
  demo: boolean;
  /** hide the corner "demo" tag (?clean=1, for filming) */
  clean: boolean;
}

export function getFlags(): Flags {
  const q = new URLSearchParams(globalThis.location?.search ?? '');
  return { demo: q.get('demo') === '1', clean: q.get('clean') === '1' };
}

/** Resolves true if a live model is reachable. Never throws. */
export async function probeLive(): Promise<boolean> {
  return false;
}

/** Deterministic, runs before any model call. */
export function classify(_text: string): SafetyResult {
  return { level: 'none', matched: null };
}

/** True when the draft looks like a pasted incoming message rather than the helper's own reply. */
export function looksPasted(_draft: string): boolean {
  return false;
}

/** One highlight + one move id. Never returns rewritten text. Falls back to scripted on any error / 6 s timeout. */
export async function coachDraft(_situation: SituationId, draft: string): Promise<CoachResult> {
  const i = draft.indexOf("don't stress bro");
  const j = draft.indexOf('sleep early can already');
  return {
    highlight: i >= 0 ? { start: i, end: i + 16, text: "don't stress bro" } : null,
    sigh: j >= 0 ? { start: j, end: j + 23, text: 'sleep early can already' } : null,
    move: 'name-weight',
    source: 'demo',
  };
}

/** Did the rewrite earn a nod? */
export async function checkRewrite(_situation: SituationId, text: string): Promise<NodResult> {
  return { nod: text.trim() === DEMO.rewrite || text.includes('?'), source: 'demo' };
}
