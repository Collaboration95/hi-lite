// STUB (shell slice)
import type { CoachResult, NodResult, SafetyResult, SituationId, Span } from './types.ts';
import * as safety from './safety.ts';

export interface Flags {
  demo: boolean;
  clean: boolean;
}

const CONSENT_KEY = 'hilite_copy_consent';
const LOG_KEY = 'hilite_copy_log';

export function getFlags(): Flags {
  const q = new URLSearchParams(globalThis.location?.search ?? '');
  return {
    demo: q.get('demo') === '1',
    clean: q.get('clean') === '1',
  };
}

export async function probeLive(): Promise<boolean> {
  return false;
}

export function classify(text: string): SafetyResult {
  return safety.classify(text);
}

export function looksPasted(draft: string): boolean {
  return safety.looksPasted(draft);
}

function findSpan(draft: string, re: RegExp): Span | null {
  const m = re.exec(draft);
  if (!m) return null;
  return { start: m.index, end: m.index + m[0].length, text: draft.slice(m.index, m.index + m[0].length) };
}

export async function coachDraft(situation: SituationId, draft: string): Promise<CoachResult> {
  if (situation === 'opened') {
    const pity = findSpan(draft, /\bpoor thing\b|\bwe['’]?ll take your slides\b|\bso sad\b/i);
    if (pity) {
      return { highlight: pity, sigh: null, move: 'offer-choice', zone: 'pity', source: 'rules' };
    }
    const avoid = findSpan(draft, /\bokay lah\b|\banyway\b|\bnever mind\b/i);
    if (avoid) {
      return { highlight: avoid, sigh: null, move: 'keep-them-in', zone: 'avoid', source: 'rules' };
    }
    return { highlight: null, sigh: null, move: 'offer-choice', zone: 'pity', source: 'rules' };
  }

  const hl = findSpan(draft, /\bdon['’]?t stress(?: bro)?\b|\bjiayou\b|\bchill(?: lah)?\b|\brelax\b|\bat least\b/i);
  const sg = findSpan(draft, /\bsleep early can already\b/i);
  return {
    highlight: hl,
    sigh: sg && hl && sg.start !== hl.start ? sg : null,
    move: hl ? 'name-weight' : situation === 'numb' ? 'offer-to-stay' : 'ask-one-thing',
    zone: null,
    source: 'rules',
  };
}

export async function checkRewrite(situation: SituationId, text: string): Promise<NodResult> {
  if (situation === 'opened') {
    const hasPity = /\bpoor thing\b|\bwe['’]?ll take your slides\b/i.test(text);
    const hasChoice = /\b(?:keen|want|split|choice|decide|part b|keep|swap)\b|\?/i.test(text);
    if (!hasPity && hasChoice) {
      return { nod: true, zone: 'equal', source: 'rules' };
    }
    return { nod: false, zone: hasPity ? 'pity' : 'avoid', source: 'rules' };
  }

  const hasFlag = /\bdon['’]?t stress\b|\bsleep early can already\b|\bjiayou\b|\bchill\b/i.test(text);
  const hasListen =
    /\b(?:heavy|tough|hard|rough|sounds|hear you|here for you|stay|vent|call|awake)\b/i.test(text) ||
    /\?/.test(text);
  return { nod: !hasFlag && hasListen, zone: null, source: 'rules' };
}

export async function practiceCoach(_scenarioId: string, draft: string): Promise<CoachResult> {
  return coachDraft('heavy', draft);
}

export function copyConsent(): boolean {
  try {
    return globalThis.localStorage?.getItem(CONSENT_KEY) === '1';
  } catch {
    return false;
  }
}

export function setCopyConsent(v: boolean): void {
  try {
    globalThis.localStorage?.setItem(CONSENT_KEY, v ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}

export function logCopy(): void {
  if (!copyConsent()) return;
  try {
    const raw = globalThis.localStorage?.getItem(LOG_KEY);
    const list: number[] = raw ? (JSON.parse(raw) as number[]) : [];
    list.push(Date.now());
    globalThis.localStorage?.setItem(LOG_KEY, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
}
