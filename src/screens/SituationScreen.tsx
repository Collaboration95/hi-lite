import { SITUATIONS } from '../moves';
import type { SituationId } from '../types';
import Mascot from '../components/Mascot';
import TalkNow from '../components/TalkNow';

function CapIcon() {
  return (
    <svg className="chip-icon" viewBox="0 0 24 28" aria-hidden="true">
      <path d="M5 26V9Q5 3 11 3h2q6 0 6 6v17Z" fill="#bdb8cb" stroke="#2b2350" strokeWidth="2.6" strokeLinejoin="round" />
      <rect x="17.5" y="6" width="4" height="12" rx="2" fill="#d6d3de" stroke="#2b2350" strokeWidth="2.2" />
    </svg>
  );
}

export default function SituationScreen({
  onPick,
  onPractice,
  onTalk,
}: {
  onPick: (id: SituationId) => void;
  onPractice: () => void;
  onTalk: () => void;
}) {
  return (
    <section className="screen situation" data-testid="screen-situation" aria-label="pick the situation">
      <div className="sit-head">
        <Mascot pose="ready" className="sit-mascot enter-hop" />
        <h1 className="display">what's happening?</h1>
        <p className="sub">their text stays out</p>
      </div>
      <div className="chips">
        {SITUATIONS.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`chip${s.id === 'safety' ? ' chip-safety' : ''}`}
            data-testid={`chip-${s.id}`}
            onClick={() => onPick(s.id)}
          >
            {s.id === 'safety' && <CapIcon />}
            {s.label}
          </button>
        ))}
      </div>
      <div className="grow" />
      <div className="foot">
        <button type="button" className="link" data-testid="practice-entry" onClick={onPractice}>
          practice first
        </button>
        <TalkNow onClick={onTalk} />
      </div>
    </section>
  );
}
