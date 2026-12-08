import { useEffect, useRef, type ReactNode } from 'react';
import type { BeamZone } from '../types';
import { clack } from '../sound';
import '../styles/coach.css';

export interface BeamProps {
  zone: BeamZone;
  animate?: boolean;
  size?: 'lg' | 'sm';
  /** Optional mascot riding on top of the pivoting plank. */
  children?: ReactNode;
}

const ZONE_LABEL: Record<BeamZone, string> = {
  avoid: 'Avoid',
  equal: 'Equal teammate',
  pity: 'Pity',
};

export default function Beam({ zone, animate = true, size = 'lg', children }: BeamProps) {
  const prevZone = useRef<BeamZone>(zone);

  useEffect(() => {
    const prev = prevZone.current;
    prevZone.current = zone;
    if (prev !== 'equal' && zone === 'equal') {
      const reduced =
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!reduced) clack();
    }
  }, [zone]);

  const cls = [
    'beam',
    `beam-${size}`,
    `beam-zone-${zone}`,
    animate ? 'beam-anim' : 'beam-static',
    children ? 'beam-has-rider' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={cls}
      data-testid="beam"
      data-zone={zone}
      role="img"
      aria-label={`Balance beam: ${ZONE_LABEL[zone]}`}
    >
      <div className="beam-stage">
        <div className="beam-arm">
          {children && <div className="beam-rider">{children}</div>}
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
        <span className={`beam-tag${zone === 'avoid' ? ' is-active' : ''}`}>Avoid</span>
        <span className={`beam-tag beam-tag-center${zone === 'equal' ? ' is-active' : ''}`}>
          ← Equal teammate →
        </span>
        <span className={`beam-tag${zone === 'pity' ? ' is-active' : ''}`}>Pity</span>
      </div>
    </div>
  );
}
