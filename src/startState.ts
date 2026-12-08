import { DEMO, DEMO_FAMILY, DEMO_NUMB, DEMO_OPENED } from './moves.ts';
import type { Screen, SituationId } from './types.ts';

export const SCREENS: Screen[] = ['lock', 'situation', 'draft', 'coach', 'rewrite', 'sent', 'practice'];
export const CHIPS: SituationId[] = ['heavy', 'opened', 'numb', 'family'];

export interface StartFlags {
  demo: boolean;
  clean: boolean;
}

export interface HistoryFocusTarget {
  testId: string | null;
  ariaLabel: string | null;
}

export interface HistoryState {
  screen: Screen;
  bridge?: boolean;
  privacy?: boolean;
  idx?: number;
  flowId?: number;
  bridgeOpener?: HistoryFocusTarget | null;
  privacyOpener?: HistoryFocusTarget | null;
}

export function normalizeHistoryFocusTarget(raw: unknown): HistoryFocusTarget | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as { testId?: unknown; ariaLabel?: unknown };
  const testId = typeof candidate.testId === 'string' && candidate.testId ? candidate.testId : null;
  const ariaLabel = typeof candidate.ariaLabel === 'string' && candidate.ariaLabel ? candidate.ariaLabel : null;
  if (!testId && !ariaLabel) return null;
  return { testId, ariaLabel };
}

export function demoFor(sit: SituationId | null): { draft: string; rewrite: string } {
  switch (sit) {
    case 'opened':
      return DEMO_OPENED;
    case 'numb':
      return DEMO_NUMB;
    case 'family':
      return DEMO_FAMILY;
    default:
      return DEMO;
  }
}

export function resolveStartState(search: string, flagsOverride?: StartFlags) {
  const q = new URLSearchParams(search);
  const flags: StartFlags = flagsOverride ?? {
    demo: q.get('demo') === '1',
    clean: q.get('clean') === '1',
  };
  const asked = q.get('screen') as Screen | null;
  const jump = asked && SCREENS.includes(asked) ? asked : null;
  const askedChip = q.get('chip') as SituationId | null;
  const chip = askedChip && CHIPS.includes(askedChip) ? askedChip : null;
  const screen: Screen =
    q.get('practice') === '1'
      ? 'practice'
      : (jump ?? (chip !== null ? 'draft' : flags.demo ? 'lock' : 'situation'));
  const deep = jump !== null && ['draft', 'coach', 'rewrite', 'sent'].includes(jump);
  const situation: SituationId | null = chip ?? (deep ? 'heavy' : null);
  const sample = demoFor(situation);
  const initialRewrite = jump === 'sent' ? sample.rewrite : jump === 'rewrite' ? sample.draft : '';
  return {
    flags,
    screen,
    situation,
    draft: deep || flags.demo ? sample.draft : '',
    rewrite: initialRewrite,
    sentText: jump === 'sent' ? sample.rewrite : '',
    sentNod: jump === 'sent',
    bridge: q.get('bridge') === '1',
  };
}

export function resolveStartStateWithHistory(
  search: string,
  rawHistory: unknown,
  flagsOverride?: StartFlags,
) {
  const base = resolveStartState(search, flagsOverride);
  const raw = rawHistory !== null && typeof rawHistory === 'object' ? (rawHistory as HistoryState) : null;
  const validHistory =
    raw !== null &&
    typeof raw.screen === 'string' &&
    SCREENS.includes(raw.screen as Screen) &&
    typeof raw.bridge === 'boolean';
  const restoreBridge = Boolean(validHistory && raw.bridge);
  const restorePrivacy = Boolean(validHistory && raw.privacy && (restoreBridge || !base.bridge));
  const historyIdx =
    validHistory && typeof raw.idx === 'number' && Number.isInteger(raw.idx) && raw.idx >= 0 ? raw.idx : 0;
  const flowId =
    validHistory && typeof raw.flowId === 'number' && Number.isInteger(raw.flowId) && raw.flowId >= 0 ? raw.flowId : 0;
  return {
    ...base,
    bridge: base.bridge || restoreBridge,
    privacy: restorePrivacy,
    historyIdx,
    flowId,
    bridgeOpener: restoreBridge ? normalizeHistoryFocusTarget(raw?.bridgeOpener) : null,
    privacyOpener: restorePrivacy ? normalizeHistoryFocusTarget(raw?.privacyOpener) : null,
  };
}
