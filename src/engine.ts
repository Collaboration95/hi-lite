// Public engine API used by the UI. Export signatures are a shared contract.
import type { CoachResult, NodResult, SafetyResult, SituationId } from './types.ts';
import * as safety from './safety.ts';
import * as llm from './llm.ts';

export interface Flags {
  demo: boolean;
  clean: boolean;
}
export function getFlags(): Flags {
  const q = new URLSearchParams(globalThis.location?.search ?? '');
  return { demo: !llm.isLive(), clean: q.get('clean') === '1' };
}
export async function probeLive(): Promise<boolean> { return llm.probeLive(); }
export function classify(text: string): SafetyResult { return safety.classify(text); }
export function looksPasted(draft: string): boolean { return safety.looksPasted(draft); }
export async function coachDraft(situation: SituationId, draft: string): Promise<CoachResult> { return llm.coachDraft(situation, draft); }
export async function checkRewrite(situation: SituationId, text: string): Promise<NodResult> { return llm.checkRewrite(situation, text); }
