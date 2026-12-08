import { DEMO, DEMO_OPENED } from './moves.ts';
import { classify, DIRECT_ASK_LINE, isDirectSafetyAsk } from './safety.ts';
import type { BeamZone, SituationId } from './types.ts';

const OPENED_STORYBOARD_REWRITE = DEMO_OPENED.rewrite.replace(/^thanks for telling us\.\s*/i, '');

function normalizeStoryboard(text: string): string {
  return text.trim().toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ');
}

export function isScriptedStoryboardReply(situation: SituationId, text: string): boolean {
  const norm = normalizeStoryboard(text);
  if (!norm) return false;
  if (situation === 'opened') {
    return norm === normalizeStoryboard(DEMO_OPENED.rewrite) || norm === normalizeStoryboard(OPENED_STORYBOARD_REWRITE);
  }
  if (situation === 'heavy') {
    return norm === normalizeStoryboard(DEMO.rewrite);
  }
  return false;
}

const HOSTILE_PATTERNS: RegExp[] = [
  /\b(?:don['’]?t|do not|dont|dun|never|stop)\s+(?:call|text|message|msg|dm|contact|talk to|bother|annoy)\s+me\b/i,
  /\bleave me alone\b/i,
  /\bwhy are you like this\b/i,
  /\b(?:shut up|go away|get lost|f+u+c+k\s*off|piss off|screw you|i hate you)\b/i,
  /\b(?:you['’]?re|you are|ur)\s+(?:so\s+)?(?:annoying|pathetic|useless|dramatic|selfish|toxic|crazy|attention[- ]seeking)\b/i,
  /\b(?:stop|quit)\s+(?:whining|complaining|crying|being dramatic|bothering me)\b/i,
  /\bnot my problem\b/i,
  /\bi\s+(?:don['’]?t|do not|dont|dun)\s+care\b/i,
  /\bas if (?:i|anyone|anybody)(?:\s+even)?\s+cares?\b/i,
  /\bwho(?:\s+even|\s+actually)?\s+cares\b/i,
  /\b(?:nobody|no one|no-one)\s+(?:likes|wants|cares about)\s+(?:you|u)\b/i,
  /\b(?:lol\s+)?(?:jk|j\/k|just\s+(?:kidding|joking)|sike)\b/i,
  /\bblock(?:ing)?\s+you\b/i,
];

export function isHostileSentText(text: string): boolean {
  return HOSTILE_PATTERNS.some((p) => p.test(text));
}

export interface BeamDisplayState {
  effectiveZone: BeamZone | null;
  canAnimate: boolean;
  targetKey: BeamZone | 'neutral';
  displayZone: BeamZone | null;
  displayKey: BeamZone | 'neutral';
  activeTag: BeamZone | null;
  showStartOutline: boolean;
  litKnob: 'avoid' | 'pity' | null;
}

/**
 * Pure visual state for the Balance Beam.
 * In calm/ambiguous check-in mode, the beam is immediately level and unscored
 * (no lime on avoid/equal/pity, no lit knob, no active zone, no transition lag).
 */
export function resolveBeamDisplay(opts: {
  zone: BeamZone | null;
  settledZone: BeamZone | null;
  animate: boolean;
  reducedMotion: boolean;
  calm: boolean;
}): BeamDisplayState {
  const effectiveZone: BeamZone | null = opts.calm ? null : opts.zone;
  const canAnimate = opts.animate && !opts.reducedMotion && !opts.calm;
  const displayZone: BeamZone | null = canAnimate ? opts.settledZone : effectiveZone;
  return {
    effectiveZone,
    canAnimate,
    targetKey: effectiveZone ?? 'neutral',
    displayZone,
    displayKey: displayZone ?? 'neutral',
    activeTag: displayZone,
    showStartOutline: !opts.calm && displayZone === null,
    litKnob: displayZone === 'avoid' || displayZone === 'pity' ? displayZone : null,
  };
}

export const SAFETY_CHECKIN_LINE = 'worried about your safety or theirs?';

export interface PracticeCheckinState {
  show: boolean;
  kind: 'direct-ask' | 'ambiguous' | null;
  line: string | null;
}

/**
 * Pure check-in banner state for Practice Draft and Practice Retry:
 * - Direct helper safety questions ("are you thinking about suicide?", etc.) show DIRECT_ASK_LINE.
 * - Other ambiguous safety wording shows the general safety check-in line.
 * - Safe, clear-risk, or empty text shows no inline check-in banner.
 */
export function resolvePracticeCheckin(text: string): PracticeCheckinState {
  if (!text.trim() || classify(text).level !== 'ambiguous') {
    return { show: false, kind: null, line: null };
  }
  if (isDirectSafetyAsk(text)) {
    return { show: true, kind: 'direct-ask', line: DIRECT_ASK_LINE };
  }
  return { show: true, kind: 'ambiguous', line: SAFETY_CHECKIN_LINE };
}

export interface PracticeRetryFeedbackState {
  isAmbiguous: boolean;
  beamZone: BeamZone | null;
  showApproval: boolean;
  nextButtonClass: 'btn-hl' | 'btn-ink';
}

/**
 * Pure feedback state for Practice "in your words" (retry):
 * - Ambiguous safety check-in (including direct helper safety asks) immediately forces beamZone to null
 *   and suppresses approval.
 * - On beam/disclosure scenarios, approval ("you left the choice with them" + lime "next chat")
 *   appears only once the beam has settled on 'equal'.
 */
export function resolvePracticeRetryFeedback(opts: {
  text: string;
  showBeam: boolean;
  nod: boolean;
  retryZone: BeamZone | null;
  beamSettledZone: BeamZone | null;
}): PracticeRetryFeedbackState {
  const isAmbiguous = resolvePracticeCheckin(opts.text).show;
  const beamZone: BeamZone | null = isAmbiguous ? null : opts.retryZone;
  const showApproval = !isAmbiguous && (opts.showBeam ? opts.nod && opts.beamSettledZone === 'equal' : opts.nod);
  return {
    isAmbiguous,
    beamZone,
    showApproval,
    nextButtonClass: showApproval ? 'btn-hl' : 'btn-ink',
  };
}

export interface SentOutcome {
  isUnsafe: boolean;
  showReply: boolean;
  statusBadge: 'sent in this demo' | null;
}

/**
 * Pure outcome for SentScreen:
 * - Only nodded, safe, non-hostile scripted storyboard replies receive the dramatised friend reply.
 * - Any other sent reply (including free-typed non-storyboard text) ends at the student's bubble
 *   with the "sent in this demo" status badge.
 */
export function resolveSentOutcome(opts: {
  situation: SituationId;
  text: string;
  nodded: boolean;
  sent: boolean;
}): SentOutcome {
  const isUnsafe = classify(opts.text).level !== 'none';
  const showReply =
    opts.nodded && !isUnsafe && !isHostileSentText(opts.text) && isScriptedStoryboardReply(opts.situation, opts.text);
  return {
    isUnsafe,
    showReply,
    statusBadge: opts.sent && !showReply ? 'sent in this demo' : null,
  };
}
