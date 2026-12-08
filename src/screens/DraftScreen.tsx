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

  return (
    <section className="screen draft" data-testid="screen-draft" aria-label="your draft">
      <button type="button" className="back" onClick={onBack}>
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path d="M12.5 4 6.5 10l6 6" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {label}
      </button>

      <h1 className="display">your draft</h1>

      <div className="draft-box">
        <Mascot pose="ready" className="draft-mascot enter-hop" />
        <InkText
          value={draft}
          onChange={onChange}
          testId="draft-input"
          label="your draft reply"
          placeholder="type what you'd send"
        />
      </div>

      {showHeavyCue && <p className="quiet-cue">{HEAVY_CUE}</p>}

      {pasted && (
        <p className="warn" role="alert">
          type your own words. their text stays out.
        </p>
      )}

      <div className="grow" />
      <div className="foot">
        <button
          type="button"
          className="btn btn-ink"
          data-testid="check-draft"
          onClick={onSubmit}
          disabled={!draft.trim() || pasted}
        >
          check draft
        </button>
        <TalkNow onClick={onTalk} />
      </div>
    </section>
  );
}
