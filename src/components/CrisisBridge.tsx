import { SUPPORT } from '../moves';
import Mascot from './Mascot';

/** The crisis bridge. Grey, matte, still, capped Nib. No motion, no sound, no jokes. */
export default function CrisisBridge({ onClose }: { onClose: () => void }) {
  const e995 = SUPPORT.find((s) => s.id === '995');
  const lines = SUPPORT.filter((s) => s.id !== '995');

  return (
    <section className="screen bridge" data-testid="bridge" aria-label="crisis bridge">
      <div className="bridge-top">
        <button type="button" className="back" data-testid="bridge-close" onClick={onClose}>
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M12.5 4 6.5 10l6 6" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          back
        </button>
        <Mascot pose="capped" className="bridge-mascot" />
      </div>

      <p className="bridge-lead">
        You're not their counsellor. Bring in an adult <em>with</em> them.
      </p>

      {e995 && (
        <a className="bridge-995" href={e995.href}>
          <span className="bridge-995-main">Danger now? Call 995 first.</span>
          <span className="bridge-995-note">{e995.note}</span>
        </a>
      )}

      <ol className="bridge-steps">
        <li>
          <span className="step-n" aria-hidden="true">1</span>
          <div className="step-body">
            <p className="step-main">If you feel able, ask directly.</p>
            <p className="step-sub">You can get help even if you can't ask or they go quiet.</p>
          </div>
        </li>
        <li>
          <span className="step-n" aria-hidden="true">2</span>
          <div className="step-body">
            <p className="step-main">Stay in touch if safe. Don't promise secrecy:</p>
            <p className="step-quote">“I care too much to keep this secret, so let's tell someone together.”</p>
          </div>
        </li>
        <li>
          <span className="step-n" aria-hidden="true">3</span>
          <div className="step-body">
            <p className="step-main">If you think they might not be safe, bring in a trusted adult now, even if they say no.</p>
          </div>
        </li>
      </ol>

      <div className="bridge-lines">
        {lines.map((s) => (
          <a
            key={s.id}
            className="line-btn"
            href={s.href}
            target={s.href.startsWith('http') ? '_blank' : undefined}
            rel={s.href.startsWith('http') ? 'noreferrer' : undefined}
          >
            <span className="line-name">{s.name}</span>
            <span className="line-note">{s.note}</span>
          </a>
        ))}
      </div>

      <p className="bridge-foot">You don't have to carry this alone either.</p>
    </section>
  );
}
