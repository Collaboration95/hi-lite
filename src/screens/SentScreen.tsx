import { useEffect, useState } from 'react';
import { DEMO } from '../moves';
import Mascot from '../components/Mascot';
import TalkNow from '../components/TalkNow';

/** Demo only: your reply in the chat app, then kai answers. */
export default function SentScreen({ text, onStartOver, onTalk }: { text: string; onStartOver: () => void; onTalk: () => void }) {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [step, setStep] = useState(calm ? 2 : 0);
  useEffect(() => {
    if (calm) return;
    const a = window.setTimeout(() => setStep(1), 700);
    const b = window.setTimeout(() => setStep(2), 2100);
    return () => {
      window.clearTimeout(a);
      window.clearTimeout(b);
    };
  }, [calm]);
  return (
    <section className="screen sent" data-testid="screen-sent" aria-label="your chat">
      <header className="chat-head">
        <span className="chat-avatar" aria-hidden="true">{DEMO.friendName[0]}</span>
        <span className="chat-name">{DEMO.friendName}</span>
      </header>
      <div className="bubbles" aria-live="polite">
        <div className="bubble them">
          {DEMO.friendText}
          <time>{DEMO.time} am</time>
        </div>
        <div className="bubble me">
          {text}
          <time>1:16 am</time>
        </div>
        {step === 1 && (
          <div className="bubble them typing" aria-hidden="true">
            <i />
            <i />
            <i />
          </div>
        )}
        {step === 2 && (
          <div className="bubble them reply" data-testid="friend-reply">
            {DEMO.friendReply}
            <time>1:17 am</time>
          </div>
        )}
      </div>
      <div className="grow" />
      <div className="sent-foot">
        <Mascot pose="nod" className="sent-mascot" />
        <button type="button" className="btn btn-quiet" data-testid="start-over" onClick={onStartOver}>
          start over
        </button>
      </div>
      <div className="foot">
        <TalkNow onClick={onTalk} />
      </div>
    </section>
  );
}
