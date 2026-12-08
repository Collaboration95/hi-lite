import { classify } from '../engine';
import { HEAVY_CUE, SITUATIONS } from '../moves';
import type { SituationId } from '../types';
import Mascot from '../components/Mascot';
import InkText from '../components/InkText';
import TalkNow from '../components/TalkNow';

interface Props {
  situation: SituationId;
  draft: string;
  pasted: boolean;
  onChange: (t: string) => void;
  onSubmit: () => void;
  onBack: () => void;
  onTalk: () => void;
}

export default function DraftScreen({ situation, draft, pasted, onChange, onSubmit, onBack, onTalk }: Props) {
  const label = SITUATIONS.find((s) => s.id === situation)?.label ?? '';
  const showHeavyCue = situation === 'heavy' || situation === 'numb' || situation === 'family';
  const isAmbiguous = Boolean(draft.trim()) && classify(draft).level === 'ambiguous';

  return (
    <section className="screen draft" data-testid="screen-draft" aria-label="your draft">
      <button type="button" className="back" onClick={onBack}>
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path
            d="M12.5 4 6.5 10l6 6"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        {label}
      </button>

      <h1 className="display">your draft</h1>

      <div className="draft-box">
        {isAmbiguous && (
          <div className="draft-checkin" role="status" data-testid="draft-checkin">
            <p className="draft-checkin-text">worried about your safety or theirs?</p>
            <button type="button" className="draft-help-btn" data-testid="draft-checkin-talk" onClick={onTalk}>
              talk to a person
            </button>
          </div>
        )}
        <div className="draft-head">
          <p className="draft-label">your reply only. leave their message out.</p>
          <Mascot pose="ready" className="draft-mascot enter-hop" />
        </div>
        <InkText
          value={draft}
          onChange={onChange}
          testId="draft-input"
          label="your reply only. leave their message out."
          placeholder="type only your reply"
        />
      </div>

      {showHeavyCue && <p className="quiet-cue">{HEAVY_CUE}</p>}

      {pasted && (
        <div className="warn draft-warn" role="alert">
          <p className="draft-warn-text">their text stays out. type yours.</p>
          <button type="button" className="draft-help-btn" data-testid="draft-warn-talk" onClick={onTalk}>
            talk to a person
          </button>
        </div>
      )}

      <div className="draft-action">
        <button
          type="button"
          className="btn btn-ink"
          data-testid="check-draft"
          onClick={onSubmit}
          disabled={!draft.trim() || pasted}
        >
          check draft
        </button>
      </div>

      <div className="grow" />
      <div className="foot">
        <TalkNow onClick={onTalk} />
      </div>
    </section>
  );
}
