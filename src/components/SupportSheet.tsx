import { SUPPORT } from '../moves';
import Mascot from './Mascot';

const STEPS = ['ask directly', "stay if safe. don't promise secrecy", 'bring someone in, together'];

/** The crisis bridge. Grey, still, plain. No motion, no jokes. */
export default function SupportSheet({ onClose }: { onClose: () => void }) {
  const e995 = SUPPORT.find((s) => s.id === '995');
  const rest = SUPPORT.filter((s) => s.id !== '995');
  return (
    <section className="screen sheet" data-testid="support-sheet" aria-label="support">
      <button type="button" className="back" data-testid="support-close" onClick={onClose}>
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12.5 4 6.5 10l6 6" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
        back
      </button>

      <div className="sheet-head">
        <Mascot pose="capped" className="sheet-mascot" />
        {e995 && (
          <a className="danger" href={e995.href}>
            <span className="danger-q">immediate danger?</span>
            <span className="danger-a">call 995 now</span>
          </a>
        )}
      </div>

      <ol className="steps">
        {STEPS.map((s, i) => (
          <li key={s}>
            <span className="step-n" aria-hidden="true">{i + 1}</span>
            <span>{s}</span>
          </li>
        ))}
      </ol>

      <div className="lines">
        {rest.map((s) => (
          <a key={s.id} className="line-btn" href={s.href} target={s.href.startsWith('http') ? '_blank' : undefined} rel="noreferrer">
            <span className="line-name">{s.name}</span>
            <span className="line-note">{s.note}</span>
          </a>
        ))}
      </div>

      <p className="sheet-foot">you don't have to carry this alone either</p>
    </section>
  );
}
