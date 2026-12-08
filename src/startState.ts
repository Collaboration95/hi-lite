import { DEMO, DEMO_FAMILY, DEMO_NUMB, DEMO_OPENED } from './moves.ts';
import type { Screen, SituationId } from './types.ts';

export const SCREENS: Screen[] = ['lock', 'situation', 'draft', 'coach', 'rewrite', 'sent', 'practice'];
export const CHIPS: SituationId[] = ['heavy', 'opened', 'numb', 'family'];

export interface StartFlags {
  demo: boolean;
  clean: boolean;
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
