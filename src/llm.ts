import type { BeamZone, CoachResult, MoveId, SituationId, Span } from './types.ts';
import { MOVES } from './moves.ts';
import { coachRules } from './coach.ts';
import { getPracticeScenario } from './practice.ts';
import { classify } from './safety.ts';

const VALID_MOVES = new Set<MoveId>(Object.keys(MOVES) as MoveId[]);
const VALID_ZONES = new Set<BeamZone>(['avoid', 'equal', 'pity']);

export function validatePractice(
  value: unknown,
  draft: string,
  situation: SituationId,
): CoachResult | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;
  if (typeof v.moveId !== 'string' || !VALID_MOVES.has(v.moveId as MoveId)) return null;
  if (v.span !== null && typeof v.span !== 'string') return null;

  let highlight: Span | null = null;
  if (typeof v.span === 'string' && v.span.length > 0) {
    const start = draft.indexOf(v.span);
    if (start < 0) return null;
    highlight = { start, end: start + v.span.length, text: v.span };
  }

  let zone: BeamZone | null = null;
  if (situation === 'opened') {
    if (typeof v.zone !== 'string' || !VALID_ZONES.has(v.zone as BeamZone)) return null;
    zone = v.zone as BeamZone;
  } else {
    if (v.zone !== null) return null;
  }

  return {
    highlight,
    sigh: null,
    move: v.moveId as MoveId,
    zone,
    source: 'live',
  };
}

async function requestPractice(scenarioId: string, draft: string): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const response = await fetch('/api/llm', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ task: 'practice', scenarioId, draft }),
      signal: controller.signal,
    });
    if (!response.ok) throw new Error('request failed');
    return (await response.json()) as unknown;
  } finally {
    clearTimeout(timer);
  }
}

let probe: Promise<boolean> | undefined;

export function probeLive(): Promise<boolean> {
  return (probe ??= requestPractice('h2-chem', 'ok')
    .then((value) => validatePractice(value, 'ok', 'heavy') !== null)
    .catch(() => false));
}

export async function practiceCoach(scenarioId: string, draft: string): Promise<CoachResult> {
  const scenario = getPracticeScenario(scenarioId);
  const situation: SituationId = scenario?.situation ?? 'heavy';
  const fallback = coachRules(situation, draft, 'demo');
  if (!scenario || scenario.safetyDrill || classify(draft).level !== 'none') return fallback;
  try {
    const raw = await requestPractice(scenario.id, draft);
    return validatePractice(raw, draft, scenario.situation) ?? fallback;
  } catch {
    return fallback;
  }
}
