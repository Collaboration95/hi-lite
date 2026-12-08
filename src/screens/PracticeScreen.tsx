import Mascot from '../components/Mascot';
import TalkNow from '../components/TalkNow';

/** Placeholder. Practice scenarios land from src/practice.ts. */
export default function PracticeScreen({ onBack, onTalk }: { onBack: () => void; onTalk: () => void }) {
  return (
    <section className="screen practice" data-testid="screen-practice" aria-label="practice">
      <button type="button" className="back" onClick={onBack}>
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12.5 4 6.5 10l6 6" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
        back
      </button>
      <div className="practice-body">
        <Mascot pose="ready" className="practice-mascot" />
        <h1 className="display">practice</h1>
        <p className="sub">made-up friends, real reps</p>
      </div>
      <div className="grow" />
      <div className="foot">
        <TalkNow onClick={onTalk} />
      </div>
    </section>
  );
}
