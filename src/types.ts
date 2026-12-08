// Shared contracts (v2). Changing this file needs the orchestrator's OK.

/** Everyday chips. "I'm worried they may be unsafe" is not a situation: it routes straight to the crisis bridge. */
export type SituationId = 'heavy' | 'opened' | 'numb' | 'family';

export interface Situation {
  id: SituationId;
  label: string; // UI chip text, lowercase
}

/** Balance Beam zones for "they opened up": Avoid ← Equal teammate → Pity. */
export type BeamZone = 'avoid' | 'equal' | 'pity';

/** Human-written listening moves. Rules or the model may only pick one by id. */
export type MoveId =
  | 'name-weight'
  | 'say-what-you-hear'
  | 'ask-one-thing'
  | 'dont-fix-yet'
  | 'offer-to-stay'
  | 'drop-the-at-least'
  | 'no-secret-promise'
  | 'offer-choice' // disclosure, pity zone
  | 'keep-them-in'; // disclosure, avoid zone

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
  /** The phrase to highlight (the squeak). null if nothing to flag. */
  highlight: Span | null;
  /** Optional second phrase marked after the first (e.g. the take-over "we'll take your slides" in a pity draft). */
  extra?: Span | null;
  /** Optional phrase Nib sighs at first (the laugh beat). Heavy-text only. */
  sigh: Span | null;
  move: MoveId;
  /** true when the draft already does the move (nothing to flag): UI says what worked and offers "use my reply". */
  good?: boolean;
  /** Balance Beam position. Set for 'opened' (and practice disclosure scenarios); null otherwise. */
  zone: BeamZone | null;
  /** 'rules' = on-device rules (everyday). 'live' = cloud model (fictional practice only). 'demo' = scripted fallback. */
  source: 'rules' | 'live' | 'demo';
}

export interface NodResult {
  /** true when the rewrite no longer minimises/pities and does at least one listening move. */
  nod: boolean;
  /** For 'opened': where the rewrite sits on the beam ('equal' = levelled). null otherwise. */
  zone: BeamZone | null;
  source: 'rules' | 'live' | 'demo';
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
  | 'coach' // the wow: squeak + one move card (heavy) or Balance Beam (opened)
  | 'rewrite'
  | 'sent' // the fictional chat with the friend's Dramatised reply (demo only)
  | 'practice';
// The crisis bridge is an overlay state, not a Screen: it can open from any screen.
