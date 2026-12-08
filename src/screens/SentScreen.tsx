import { useEffect, useState } from 'react';
import { DEMO, DEMO_OPENED } from '../moves';
import type { SituationId } from '../types';
import Mascot from '../components/Mascot';
import TalkNow from '../components/TalkNow';

const OPENED_REPLY = 'ok can, I keep Part B';

interface Props {
  situation: SituationId;
  text: string;
  onStartOver: () => void;
  onTalk: () => void;
}

/** Demo only: fictional chat with the helper's rewrite and a dramatised friend reply. */
export default function SentScreen({ situation, text, onStartOver, onTalk }: Props) {
  const isOpened = situation === 'opened';
  const friendName = isOpened ? DEMO_OPENED.friendName : DEMO.friendName;
  const friendText = isOpened ? DEMO_OPENED.friendText : DEMO.friendText;
  const friendReply = isOpened ? OPENED_REPLY : DEMO.friendReply;
  const inTime = isOpened ? '9:40 pm' : `${DEMO.time} am`;
  const sentTime = isOpened ? '9:42 pm' : '1:16 am';
  const replyTime = isOpened ? '9:43 pm' : '1:17 am';

  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [step, setStep] = useState(calm ? 2 : 0);

  useEffect(() => {
    if (calm) return;
    const a = window.setTimeout(() => setStep(1), 400);
    const b = window.setTimeout(() => setStep(2), 1100);
    return () => {
      window.clearTimeout(a);
      window.clearTimeout(b);
    };
  }, [calm]);

  return (
    <section className="screen sent" data-testid="screen-sent" aria-label="your chat">
      <header className="chat-head">
        <span className="chat-avatar" aria-hidden="true">
          {friendName[0]}
        </span>
        <span className="chat-name">{friendName}</span>
      </header>

      <div className="bubbles" aria-live="polite">
        <div className="bubble them">
          {friendText}
          <time>{inTime}</time>
        </div>

        <div className="bubble me">
          {text}
          <time>{sentTime}</time>
        </div>

        {step === 1 && (
          <div className="bubble them typing" aria-hidden="true">
            <i />
            <i />
            <i />
          </div>
        )}

        {step === 2 && (
          <div className="reply-row">
            <div className="bubble them reply" data-testid="friend-reply">
              {friendReply}
              <time>{replyTime}</time>
            </div>
            <span className="pill-drama" data-testid="dramatised">
              Dramatised
            </span>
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
