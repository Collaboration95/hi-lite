import { useEffect, useRef, useState, type ReactNode } from 'react';
import { resolveBeamDisplay } from '../feedbackState';
import type { BeamZone } from '../types';
import { clack } from '../sound';
import Mascot, { type Pose } from './Mascot';
import '../styles/coach.css';

export interface BeamProps {
  zone: BeamZone | null;
  animate?: boolean;
  size?: 'lg' | 'sm';
  /** Renders a 52 px Nib standing at the pivot that leans with the plank and nods once on levelling to 'equal'. */
  nib?: boolean;
  /** Briefly raises Nib's hand in 'card' pose while lifting the move card from the beam. */
  lifting?: boolean;
  /** Calm/ambiguous check-in mode: neutral Nib face, no animation. */
  calm?: boolean;
  /** Fires on the exact frame the settled visual zone updates (e.g., on clack/nod when levelling to 'equal'). */
  onSettledZone?: (zone: BeamZone | null) => void;
  /** Optional custom rider on top of the pivoting plank (overrides `nib`). */
  children?: ReactNode;
}

const LEVEL_MS = 500;
const NOD_MS = 260;

const ZONE_LABEL: Record<BeamZone, string> = {
  avoid: 'avoid',
  equal: 'equal teammate',
  pity: 'pity',
};

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export function shouldShowBeamStartOutline(opts: {
  showStartOutline: boolean;
  hasSettled: boolean;
  effectiveZone: BeamZone | null;
}): boolean {
  return opts.showStartOutline && (opts.hasSettled || opts.effectiveZone === 'equal');
}

export default function Beam({
  zone,
  animate = true,
  size = 'lg',
  nib = false,
  lifting = false,
  calm = false,
  onSettledZone,
  children,
}: BeamProps) {
  const effectiveZone: BeamZone | null = calm ? null : zone;
  const prevZone = useRef<BeamZone | null>(effectiveZone);
  const [settledZone, setSettledZone] = useState<BeamZone | null>(effectiveZone);
  const settledZoneRef = useRef<BeamZone | null>(effectiveZone);
  const [hasSettled, setHasSettled] = useState<boolean>(() => effectiveZone !== null);
  const [nodding, setNodding] = useState(false);
  const onSettledZoneRef = useRef(onSettledZone);
  onSettledZoneRef.current = onSettledZone;

  const reduced = prefersReducedMotion();
  const canAnimate = animate && !reduced && !calm;

  useEffect(() => {
    const prev = prevZone.current;
    prevZone.current = effectiveZone;

    const commitSettled = (next: BeamZone | null) => {
      settledZoneRef.current = next;
      setSettledZone(next);
      if (next !== null) setHasSettled(true);
      onSettledZoneRef.current?.(next);
    };

    if (!canAnimate) {
      commitSettled(effectiveZone);
      setNodding(false);
      return;
    }

    if (prev === effectiveZone) return;

    // Levelling to 'equal': plank rotates to 0° over 500 ms while previous label/pose hold;
    // clack, active-label switch, Nib's single nod and caption land on the exact same frame at 500 ms.
    if (effectiveZone === 'equal') {
      setNodding(false);
      if (settledZoneRef.current === 'equal') {
        commitSettled(null);
      }
      let nodEnd: number | undefined;
      const land = window.setTimeout(() => {
        clack();
        commitSettled('equal');
        setNodding(true);
        nodEnd = window.setTimeout(() => setNodding(false), NOD_MS);
      }, LEVEL_MS);
      return () => {
        window.clearTimeout(land);
        if (nodEnd !== undefined) window.clearTimeout(nodEnd);
      };
    }

    // Tilting to 'pity' or 'avoid': hold neutral labels until the first judgement lands
    // (or hold the previous label on subsequent transitions), then move the lime accent at 500 ms.
    if (effectiveZone === 'pity' || effectiveZone === 'avoid') {
      setNodding(false);
      const land = window.setTimeout(() => {
        commitSettled(effectiveZone);
      }, LEVEL_MS);
      return () => {
        window.clearTimeout(land);
      };
    }

    setNodding(false);
    commitSettled(effectiveZone);
  }, [effectiveZone, canAnimate]);

  const { targetKey, displayZone, displayKey, activeTag, showStartOutline, litKnob } = resolveBeamDisplay({
    zone,
    settledZone,
    animate,
    reducedMotion: reduced,
    calm,
  });
  const showOutline = shouldShowBeamStartOutline({ showStartOutline, hasSettled, effectiveZone });
  const nibPose: Pose = calm
    ? 'calm'
    : lifting
      ? 'card'
      : displayZone === 'equal'
        ? 'nod'
        : displayZone === 'avoid' || displayZone === 'pity'
          ? 'tilt'
          : 'ready';

  const cls = [
    'beam',
    `beam-${size}`,
    `beam-zone-${targetKey}`,
    canAnimate ? 'beam-anim' : 'beam-static',
    children ? 'beam-has-rider' : '',
    !children && nib ? 'beam-has-nib' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={cls}
      data-testid="beam"
      data-zone={displayKey}
      role="img"
      aria-label={`Balance beam: ${displayZone ? ZONE_LABEL[displayZone] : 'neutral'}`}
    >
      <div className="beam-stage">
        <div className="beam-arm">
          {children ? (
            <div className="beam-rider">{children}</div>
          ) : (
            <div className={`beam-nib-wrap${nib ? '' : ' is-empty'}`} aria-hidden={!nib || undefined}>
              {nib ? (
                <Mascot pose={nibPose} className={`beam-nib${nodding ? ' is-level-nod' : ''}`} />
              ) : (
                <div className="beam-nib-spacer" />
              )}
            </div>
          )}
          <div className="beam-plank" aria-hidden="true">
            <span className={`beam-knob beam-knob-l${litKnob === 'avoid' ? ' is-lit' : ''}`} />
            <span className="beam-pivot-pin" />
            <span className={`beam-knob beam-knob-r${litKnob === 'pity' ? ' is-lit' : ''}`} />
          </div>
        </div>

        <svg className="beam-fulcrum" viewBox="0 0 46 34" aria-hidden="true" focusable="false">
          <polygon points="23,7 41,32 5,32" fill="#2b2350" />
          <polygon points="23,4 39,28 7,28" fill="#fffdf8" stroke="#2b2350" strokeWidth="3.2" strokeLinejoin="round" />
          <circle cx="23" cy="9" r="3" fill="#2b2350" />
        </svg>
      </div>

      <div className="beam-labels" aria-hidden="true">
        <span className={`beam-tag beam-tag-left${activeTag === 'avoid' ? ' is-active' : ''}`}>avoid</span>
        <span
          className={`beam-tag beam-tag-center${
            activeTag === 'equal' ? ' is-active' : showOutline ? ' is-start' : ''
          }`}
        >
          ← equal teammate →
        </span>
        <span className={`beam-tag beam-tag-right${activeTag === 'pity' ? ' is-active' : ''}`}>pity</span>
      </div>
    </div>
  );
}
