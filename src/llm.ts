import type { BeamZone, CoachResult, MoveId, SituationId, Span } from './types.ts';
import { MOVES } from './moves.ts';
import { coachRules, isDraftFullyRecognised, isPureAcknowledgment } from './coach.ts';
import { getPracticeScenario } from './practice.ts';
import { classify } from './safety.ts';

const VALID_MOVES = new Set<MoveId>(Object.keys(MOVES) as MoveId[]);
const LISTENING_MOVES = new Set<MoveId>([
  'name-weight',
  'say-what-you-hear',
  'ask-one-thing',
  'dont-fix-yet',
  'offer-to-stay',
  'drop-the-at-least',
  'no-secret-promise',
]);
const POSITIVE_LISTENING_MOVES = new Set<MoveId>([
  'name-weight',
  'say-what-you-hear',
  'ask-one-thing',
  'offer-to-stay',
]);
const VALID_ZONES = new Set<BeamZone>(['avoid', 'equal', 'pity']);
const CLIENT_TIMEOUT_MS = 9000;

export interface ValidatePracticeOptions {
  tolerant?: boolean;
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function trimSpanQuotes(raw: string): string {
  let out = raw.trim();
  const pairs: Array<[string, string]> = [
    ['"', '"'],
    ["'", "'"],
    ['“', '”'],
    ['‘', '’'],
    ['`', '`'],
  ];
  let changed = true;
  while (changed && out.length >= 2) {
    changed = false;
    for (const [open, close] of pairs) {
      if (out.startsWith(open) && out.endsWith(close)) {
        out = out.slice(open.length, out.length - close.length).trim();
        changed = true;
      }
    }
  }
  return out;
}

function exactSpan(needle: string, draft: string): Span | null {
  const start = draft.indexOf(needle);
  if (start < 0) return null;
  return { start, end: start + needle.length, text: draft.slice(start, start + needle.length) };
}

function caseInsensitiveSpan(needle: string, draft: string): Span | null {
  const direct = new RegExp(escapeRegExp(needle), 'i').exec(draft);
  if (direct) {
    return {
      start: direct.index,
      end: direct.index + direct[0].length,
      text: draft.slice(direct.index, direct.index + direct[0].length),
    };
  }
  const tokens = needle.split(/\s+/).filter(Boolean);
  if (tokens.length > 0) {
    const pattern = tokens.map((t) => escapeRegExp(t).replace(/['’]/g, "['’]")).join('\\s+');
    const flex = new RegExp(pattern, 'i').exec(draft);
    if (flex) {
      return {
        start: flex.index,
        end: flex.index + flex[0].length,
        text: draft.slice(flex.index, flex.index + flex[0].length),
      };
    }
  }
  return null;
}

export function matchSpan(rawSpan: string, draft: string): Span | null {
  if (rawSpan.length === 0) return null;
  const verbatim = exactSpan(rawSpan, draft);
  if (verbatim) return verbatim;

  const trimmed = trimSpanQuotes(rawSpan);
  if (!trimmed) return null;

  if (trimmed !== rawSpan) {
    const trimmedExact = exactSpan(trimmed, draft);
    if (trimmedExact) return trimmedExact;
  }

  const ci = caseInsensitiveSpan(trimmed, draft);
  if (ci) return ci;

  const depunct = trimmed.replace(/^[.,!?;:…]+|[.,!?;:…]+$/g, '').trim();
  if (depunct && depunct !== trimmed) {
    return exactSpan(depunct, draft) ?? caseInsensitiveSpan(depunct, draft);
  }
  return null;
}

function parseMoveId(raw: unknown, tolerant: boolean): MoveId | null {
  if (typeof raw !== 'string') return null;
  if (!tolerant) return VALID_MOVES.has(raw as MoveId) ? (raw as MoveId) : null;

  const cleaned = raw.trim().toLowerCase();
  if (VALID_MOVES.has(cleaned as MoveId)) return cleaned as MoveId;
  const colon = cleaned.indexOf(':');
  if (colon > 0) {
    const prefix = cleaned.slice(0, colon).trim();
    if (VALID_MOVES.has(prefix as MoveId)) return prefix as MoveId;
  }
  return null;
}

export function coerceMove(
  moveId: MoveId,
  situation: SituationId,
  zone: BeamZone | null,
  draft: string,
): MoveId {
  if (situation === 'opened') {
    if (zone === 'pity') return 'offer-choice';
    if (zone === 'avoid') return 'keep-them-in';
    if (zone === null) return moveId === 'no-secret-promise' ? 'no-secret-promise' : 'keep-them-in';
    if (moveId === 'offer-choice' || (LISTENING_MOVES.has(moveId) && moveId !== 'no-secret-promise')) {
      return moveId;
    }
    return 'ask-one-thing';
  }
  return LISTENING_MOVES.has(moveId) ? moveId : coachRules(situation, draft).move;
}

export function applyRulesGuardrail(
  modelResult: { highlight: Span | null; zone: BeamZone | null; move: MoveId },
  draft: string,
  situation: SituationId,
): CoachResult {
  const rules = coachRules(situation, draft);
  const { zone, move } = modelResult;
  const hasSafetyRisk = classify(draft).level !== 'none';

  if (hasSafetyRisk) {
    return {
      highlight: rules.highlight,
      ...(rules.extra ? { extra: rules.extra } : {}),
      sigh: null,
      move: rules.move,
      good: false,
      zone: situation === 'opened' && (rules.zone === 'pity' || rules.zone === 'avoid') ? rules.zone : null,
      source: 'live',
    };
  }

  if (rules.move === 'no-secret-promise' && rules.highlight !== null) {
    return {
      highlight: rules.highlight,
      sigh: null,
      move: 'no-secret-promise',
      good: false,
      zone: null,
      source: 'live',
    };
  }

  const highlight = zone === 'equal' ? null : modelResult.highlight;

  if (situation === 'opened') {
    if (rules.zone === 'equal') {
      return {
        highlight: null,
        sigh: null,
        move: rules.move,
        good: true,
        zone: 'equal',
        source: 'live',
      };
    }
    if (rules.zone === 'pity' || rules.zone === 'avoid') {
      if (zone !== rules.zone || highlight === null) {
        return {
          highlight: rules.highlight,
          ...(rules.extra ? { extra: rules.extra } : {}),
          sigh: null,
          move: rules.move,
          zone: rules.zone,
          source: 'live',
        };
      }
      return {
        highlight,
        sigh: null,
        move: rules.move,
        zone,
        source: 'live',
      };
    }
    if (
      zone === null ||
      (zone === 'pity' && (highlight === null || isPureAcknowledgment(draft))) ||
      (zone === 'avoid' && isPureAcknowledgment(draft))
    ) {
      return {
        highlight: null,
        sigh: null,
        move: 'keep-them-in',
        good: false,
        zone: null,
        source: 'live',
      };
    }
    if (zone === 'equal') {
      if (modelResult.highlight !== null || !isDraftFullyRecognised(draft)) {
        return {
          highlight: modelResult.highlight,
          sigh: null,
          move: 'keep-them-in',
          good: false,
          zone: null,
          source: 'live',
        };
      }
      return {
        highlight: null,
        sigh: null,
        move,
        good: true,
        zone: 'equal',
        source: 'live',
      };
    }
    return {
      highlight,
      sigh: null,
      move,
      zone,
      source: 'live',
    };
  }

  if (rules.good) {
    const modelDisagrees = highlight !== null || !POSITIVE_LISTENING_MOVES.has(move);
    return {
      highlight: null,
      sigh: null,
      move: modelDisagrees ? rules.move : move,
      good: true,
      zone: null,
      source: 'live',
    };
  }

  if (rules.highlight !== null && highlight === null) {
    return {
      highlight: rules.highlight,
      sigh: rules.sigh,
      move: rules.move,
      zone: null,
      source: 'live',
    };
  }

  return {
    highlight,
    sigh: null,
    move,
    zone: null,
    source: 'live',
  };
}

export function validatePractice(
  value: unknown,
  draft: string,
  situation: SituationId,
  options?: ValidatePracticeOptions,
): CoachResult | null {
  const tolerant = options?.tolerant === true;
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;
  const rawMove = parseMoveId(v.moveId, tolerant);
  if (!rawMove) return null;

  let zone: BeamZone | null = null;
  if (situation === 'opened') {
    if (v.zone === null && (v.span === null || rawMove === 'no-secret-promise')) {
      zone = null;
    } else {
      if (typeof v.zone !== 'string') return null;
      const normalizedZone = tolerant ? v.zone.trim().toLowerCase() : v.zone;
      if (!VALID_ZONES.has(normalizedZone as BeamZone)) return null;
      zone = normalizedZone as BeamZone;
    }
  } else {
    if (!tolerant && v.zone !== null) return null;
    zone = null;
  }

  let highlight: Span | null = null;
  if (!tolerant) {
    if (v.span !== null && typeof v.span !== 'string') return null;
    if (typeof v.span === 'string' && v.span.length > 0) {
      const matched = exactSpan(v.span, draft);
      if (!matched) return null;
      highlight = matched;
    }
  } else {
    if (v.span !== null && v.span !== undefined && typeof v.span !== 'string') return null;
    if (typeof v.span === 'string' && v.span.trim().length > 0) {
      const matched = matchSpan(v.span, draft);
      if (matched) {
        highlight = matched;
      } else {
        const rules = coachRules(situation, draft);
        highlight =
          situation === 'opened'
            ? zone === 'equal'
              ? null
              : rules.zone === zone
                ? rules.highlight
                : null
            : rules.highlight;
      }
    }
  }

  return applyRulesGuardrail(
    {
      highlight,
      zone,
      move: coerceMove(rawMove, situation, zone, draft),
    },
    draft,
    situation,
  );
}

export function normalizePractice(
  value: unknown,
  draft: string,
  situation: SituationId,
): CoachResult | null {
  return validatePractice(value, draft, situation, { tolerant: true });
}

async function requestPractice(scenarioId: string, draft: string): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS);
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
