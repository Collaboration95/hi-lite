import { useEffect, useRef, useState, type ReactNode } from 'react';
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

export default function Beam({ zone, animate = true, size = 'lg', nib = false, children }: BeamProps) {
  const prevZone = useRef<BeamZone | null>(zone);
  const [nodding, setNodding] = useState(false);

  useEffect(() => {
    const prev = prevZone.current;
    prevZone.current = zone;

    if (zone !== 'equal') {
      setNodding(false);
      return;
    }

    if (prev !== 'equal' && animate && !prefersReducedMotion()) {
      let nodEnd: number | undefined;
      const land = window.setTimeout(() => {
        clack();
        setNodding(true);
        nodEnd = window.setTimeout(() => setNodding(false), NOD_MS);
      }, LEVEL_MS);
      return () => {
        window.clearTimeout(land);
        if (nodEnd !== undefined) window.clearTimeout(nodEnd);
      };
    }
  }, [zone, animate]);

  const zoneKey = zone ?? 'neutral';
  const nibPose: Pose = zone === 'equal' ? 'nod' : zone === 'avoid' || zone === 'pity' ? 'tilt' : 'ready';

  const cls = [
    'beam',
    `beam-${size}`,
    `beam-zone-${zoneKey}`,
    animate ? 'beam-anim' : 'beam-static',
    children ? 'beam-has-rider' : '',
    !children && nib ? 'beam-has-nib' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={cls}
      data-testid="beam"
      data-zone={zoneKey}
      role="img"
      aria-label={`Balance beam: ${zone ? ZONE_LABEL[zone] : 'neutral'}`}
    >
      <div className="beam-stage">
        <div className="beam-arm">
          {children ? (
            <div className="beam-rider">{children}</div>
          ) : nib ? (
            <div className="beam-nib-wrap">
              <Mascot pose={nibPose} className={`beam-nib${nodding ? ' is-level-nod' : ''}`} />
            </div>
          ) : null}
          <div className="beam-plank" aria-hidden="true">
            <span className={`beam-knob beam-knob-l${zone === 'avoid' ? ' is-lit' : ''}`} />
            <span className="beam-pivot-pin" />
            <span className={`beam-knob beam-knob-r${zone === 'pity' ? ' is-lit' : ''}`} />
          </div>
        </div>

        <svg className="beam-fulcrum" viewBox="0 0 46 34" aria-hidden="true" focusable="false">
          <polygon points="23,7 41,32 5,32" fill="#2b2350" />
          <polygon points="23,4 39,28 7,28" fill="#fffdf8" stroke="#2b2350" strokeWidth="3.2" strokeLinejoin="round" />
          <circle cx="23" cy="9" r="3" fill="#2b2350" />
        </svg>
      </div>

      <div className="beam-labels" aria-hidden="true">
        <span className={`beam-tag beam-tag-left${zone === 'avoid' ? ' is-active' : ''}`}>avoid</span>
        <span className={`beam-tag beam-tag-center${zone === 'equal' ? ' is-active' : ''}`}>
          ← equal teammate →
        </span>
        <span className={`beam-tag beam-tag-right${zone === 'pity' ? ' is-active' : ''}`}>pity</span>
      </div>
    </div>
  );
}
