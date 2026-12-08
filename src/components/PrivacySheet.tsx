import { useEffect, useRef, useState } from 'react';
import { clearLocalData, getCopies } from '../metrics';
import TalkNow from './TalkNow';
import '../styles/privacy.css';

const PRIVACY_LINES = [
  "your draft is checked on this phone. it isn't sent anywhere.",
  'fictional practice drafts may be sent to our server for one cue. use made-up details.',
  'copy reply puts the text on your clipboard.',
  'no accounts. no chat import.',
  'copy times are saved only if you tick the box. no text.',
  'not therapy. not a diagnosis. worried someone is unsafe? use talk to a person now.',
] as const;

interface Props {
  skipFocus?: boolean;
  onClose: () => void;
  onTalk: () => void;
}

/** Privacy & about sheet. Prompt Fu style: cream, ink, thick outlines, plain short lines. */
export default function PrivacySheet({ skipFocus = false, onClose, onTalk }: Props) {
  const [copyCount, setCopyCount] = useState<number>(() => getCopies().length);
  const [cleared, setCleared] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (skipFocus) return;
    headingRef.current?.focus({ preventScroll: true });
  }, [skipFocus]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleClear = () => {
    clearLocalData();
    setCopyCount(getCopies().length);
    setCleared(true);
  };

  return (
    <section className="screen privacy" data-testid="privacy" aria-labelledby="privacy-heading">
      <div className="privacy-top">
        <button type="button" className="back" data-testid="privacy-close" onClick={onClose}>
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
          back
        </button>
      </div>

      <h1 id="privacy-heading" ref={headingRef} tabIndex={-1} className="display privacy-heading">
        what stays on your phone
      </h1>

      <div className="privacy-card">
        <ul className="privacy-list">
          {PRIVACY_LINES.map((line) => (
            <li key={line}>
              <span className="privacy-bullet" aria-hidden="true" />
              <span>{line}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="privacy-actions">
        <p className="privacy-count" data-testid="privacy-count">
          copies saved on this phone: {copyCount} (times only, no text)
        </p>
        <button
          type="button"
          className="btn btn-plain privacy-clear"
          data-testid="privacy-clear"
          onClick={handleClear}
        >
          clear saved copy times and reset consent
        </button>
        <p className="privacy-status" role="status" aria-live="polite" data-testid="privacy-status">
          {cleared ? 'cleared.' : ''}
        </p>
      </div>

      <div className="grow" />
      <div className="foot">
        <TalkNow onClick={onTalk} />
      </div>
    </section>
  );
}
