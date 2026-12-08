// STUB (shell slice)
import type { BeamZone } from '../types';
import Mascot from './Mascot';

interface Props {
  zone: BeamZone;
  animate?: boolean;
  size?: 'lg' | 'sm';
}

const ANGLE: Record<BeamZone, number> = {
  avoid: -12,
  equal: 0,
  pity: 12,
};

export default function Beam({ zone, animate = true, size = 'lg' }: Props) {
  const angle = ANGLE[zone];
  const pose = zone === 'equal' ? 'nod' : 'ready';
  return (
    <div
      className={`beam beam-${size}${animate ? ' beam-anim' : ''}`}
      data-testid="beam"
      data-zone={zone}
      aria-label={`Balance Beam: ${zone}`}
    >
      <div className="beam-stage">
        <div className="beam-arm" style={{ transform: `rotate(${angle}deg)` }}>
          <div className="beam-mascot">
            <Mascot pose={pose} className={zone === 'equal' ? 'is-nodding' : undefined} />
          </div>
          <div className="beam-plank" aria-hidden="true">
            <span className="beam-cap beam-cap-l" />
            <span className={`beam-cap beam-cap-r${zone === 'pity' ? ' is-hit' : ''}`} />
          </div>
        </div>
        <svg className="beam-fulcrum" viewBox="0 0 36 26" aria-hidden="true">
          <polygon points="18,3 33,24 3,24" fill="#fffdf8" stroke="#2b2350" strokeWidth="3" strokeLinejoin="round" />
          <circle cx="18" cy="6" r="2.8" fill="#2b2350" />
        </svg>
      </div>
      <div className="beam-labels">
        <span className={`beam-tag${zone === 'avoid' ? ' is-hit' : ''}`}>Avoid</span>
        <span className={`beam-tag${zone === 'equal' ? ' is-hit' : ''}`}>Equal teammate</span>
        <span className={`beam-tag${zone === 'pity' ? ' is-hit' : ''}`}>Pity</span>
      </div>
    </div>
  );
}
