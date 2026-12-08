import { SITUATIONS } from '../moves';
import type { SituationId } from '../types';
import Mascot from '../components/Mascot';
import TalkNow from '../components/TalkNow';
import '../styles/privacy.css';

function WarningIcon() {
  return (
    <svg className="unsafe-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 3.2 21.4 19.6a1.4 1.4 0 0 1-1.2 2.1H3.8a1.4 1.4 0 0 1-1.2-2.1L12 3.2Z"
        fill="#fff8ec"
        stroke="#2b2350"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path d="M12 9.4v5.2" stroke="#2b2350" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="12" cy="17.8" r="1.4" fill="#2b2350" />
    </svg>
  );
}

interface Props {
  skipEnter?: boolean;
  onPick: (id: SituationId) => void;
  onUnsafe: () => void;
  onPractice: () => void;
  onPrivacy: () => void;
  onTalk: () => void;
}

export default function SituationScreen({ skipEnter = false, onPick, onUnsafe, onPractice, onPrivacy, onTalk }: Props) {
  return (
    <section className="screen situation" data-testid="screen-situation" aria-label="pick the situation">
      <div className="sit-head">
        <Mascot pose="peek" className={skipEnter ? 'sit-mascot' : 'sit-mascot enter-hop'} />
        <h1 className="display">what happened?</h1>
        <p className="sub">pick one. get a cue on your reply.</p>
      </div>

      <div className="chips">
        <button type="button" className="chip chip-unsafe" data-testid="unsafe" onClick={onUnsafe}>
          <WarningIcon />
          <span>I'm worried they may be unsafe</span>
        </button>

        {SITUATIONS.map((s) => (
          <button
            key={s.id}
            type="button"
            className="chip"
            data-testid={`chip-${s.id}`}
            onClick={() => onPick(s.id)}
          >
            {s.label}
          </button>
        ))}
      </div>

      <p className="sit-caption" data-testid="sit-caption">
        their text stays out
      </p>

      <div className="grow" />
      <div className="foot">
        <div className="sit-links">
          <button type="button" className="link" data-testid="practice-entry" onClick={onPractice}>
            practice
          </button>
          <span className="sit-links-dot" aria-hidden="true">
            ·
          </span>
          <a
            href="/card.html"
            target="_blank"
            rel="noopener noreferrer"
            className="link sit-privacy"
            data-testid="table-game-link"
          >
            table game
          </a>
          <span className="sit-links-dot" aria-hidden="true">
            ·
          </span>
          <button type="button" className="link sit-privacy" data-testid="privacy-entry" onClick={onPrivacy}>
            privacy
          </button>
        </div>
        <TalkNow onClick={onTalk} />
      </div>
    </section>
  );
}
