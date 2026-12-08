// Shared contracts. Changing this file needs the orchestrator's OK.

export type SituationId = 'exam' | 'numb' | 'family' | 'ghost' | 'safety';

export interface Situation {
  id: SituationId;
  label: string; // UI chip text, lowercase
}

/** The six human-written listening moves. The model may only pick one by id. */
export type MoveId =
  | 'name-weight'
  | 'say-what-you-hear'
  | 'ask-one-thing'
  | 'dont-fix-yet'
  | 'offer-to-stay'
  | 'drop-the-at-least';

export interface Move {
  id: MoveId;
  title: string; // ≤4 words, e.g. "name the weight"
  line: string; // ≤10 words of guidance. Never a ready-to-send reply.
}

/** A span inside the helper's own draft. Offsets are UTF-16 indices into the draft string. */
export interface Span {
  start: number;
  end: number;
  text: string;
}

export interface CoachResult {
  /** The minimising phrase to highlight (the squeak). null if nothing to flag. */
  highlight: Span | null;
  /** Optional phrase the mascot sighs at first (the laugh beat). */
  sigh: Span | null;
  move: MoveId;
  source: 'demo' | 'live';
}

export interface NodResult {
  /** true when the rewrite no longer minimises and does at least one listening move. */
  nod: boolean;
  source: 'demo' | 'live';
}

export type SafetyLevel = 'clear' | 'ambiguous' | 'none';

export interface SafetyResult {
  level: SafetyLevel;
  matched: string | null;
}

export type Screen =
  | 'lock' // 1:14 am notification (demo only)
  | 'situation'
  | 'draft'
  | 'highlight'
  | 'rewrite'
  | 'sent' // the friend's reply (demo only)
  | 'practice';
