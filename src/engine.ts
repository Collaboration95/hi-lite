// Public engine API used by the UI. Export signatures follow docs/CONTRACT.md.
import type { CoachResult, NodResult, SafetyResult, SituationId } from './types.ts';
import * as safety from './safety.ts';
import { checkRewriteRules, coachRules } from './coach.ts';
import * as llm from './llm.ts';
import * as metrics from './metrics.ts';

export interface Flags {
  demo: boolean;
  clean: boolean;
}

export function getFlags(): Flags {
  const q = new URLSearchParams(globalThis.location?.search ?? '');
  return { demo: q.get('demo') === '1', clean: q.get('clean') === '1' };
}

export function probeLive(): Promise<boolean> {
  return llm.probeLive();
}

export function classify(text: string): SafetyResult {
  return safety.classify(text);
}

export function shouldOpenClearRiskBridge(
  text: string,
  trigger: safety.BridgeTrigger,
  lastAutoText: string | null,
): boolean {
  return safety.shouldOpenClearRiskBridge(text, trigger, lastAutoText);
}

export function looksPasted(draft: string): boolean {
  return safety.looksPasted(draft);
}

/** On-device rules only (never cloud). Returns a resolved Promise for compat. */
export async function coachDraft(situation: SituationId, draft: string): Promise<CoachResult> {
  return coachRules(situation, draft, 'rules');
}

/** On-device rules only (never cloud). */
export function checkRewrite(situation: SituationId, text: string): NodResult {
  return checkRewriteRules(situation, text);
}

/** Cloud model via /api/llm for fictional practice only; falls back to scripted rules on error/timeout. */
export function practiceCoach(scenarioId: string, draft: string): Promise<CoachResult> {
  return llm.practiceCoach(scenarioId, draft);
}

export function logCopy(): void {
  metrics.logCopy();
}

export function copyConsent(): boolean {
  return metrics.copyConsent();
}

export function setCopyConsent(v: boolean): void {
  metrics.setCopyConsent(v);
}
