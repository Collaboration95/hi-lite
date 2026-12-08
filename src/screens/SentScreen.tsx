import { useEffect, useRef, useState } from 'react';
import { isScriptedStoryboardReply, resolveSentOutcome } from '../feedbackState';
import { DEMO, DEMO_OPENED } from '../moves';
import type { SituationId } from '../types';
import Mascot from '../components/Mascot';
import TalkNow from '../components/TalkNow';
import '../styles/flow.css';

const OPENED_REPLY = 'ok can, I keep Part B';

export { isScriptedStoryboardReply };

interface Props {
  situation: SituationId;
  text: string;
  nodded: boolean;
  sent?: boolean;
  onSend?: () => void;
  onStartOver: () => void;
  onTalk: () => void;
}

/** Demo only: fictional chat with a composer bar, outgoing bubble on tap, and (if nodded) a dramatised friend reply. */
export default function SentScreen({
  situation,
  text,
  nodded,
  sent: sentProp,
  onSend,
  onStartOver,
  onTalk,
}: Props) {
  const isOpened = situation === 'opened';
  const friendName = isOpened ? DEMO_OPENED.friendName : DEMO.friendName;
  const friendText = isOpened ? DEMO_OPENED.friendText : DEMO.friendText;
  const friendReply = isOpened ? OPENED_REPLY : DEMO.friendReply;
  const inTime = isOpened ? '9:40 pm' : `${DEMO.time} am`;
  const sentTime = isOpened ? '9:42 pm' : '1:16 am';
  const replyTime = isOpened ? '9:43 pm' : '1:17 am';

  const calm =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [localSent, setLocalSent] = useState(Boolean(sentProp));
  const sent = sentProp ?? localSent;
  const { isUnsafe, showReply, statusBadge } = resolveSentOutcome({
    situation,
    text,
    nodded,
    sent,
  });
  const mountedSent = useRef(sent);
  const [step, setStep] = useState(() => (sent && showReply ? 2 : 0));
  const [showDots, setShowDots] = useState(false);

  useEffect(() => {
    if (sentProp === undefined) {
      setLocalSent(false);
    }
    if (!sentProp) {
      mountedSent.current = false;
      setStep(0);
      setShowDots(false);
    }
  }, [situation, text, sentProp]);

  useEffect(() => {
    if (!sent || !showReply) {
      setStep(0);
      setShowDots(false);
      return;
    }
    if (calm || mountedSent.current) {
      mountedSent.current = false;
      setStep(2);
      setShowDots(false);
      return;
    }
    setStep(0);
    setShowDots(false);
    const a = window.setTimeout(() => {
      setStep(1);
      setShowDots(true);
    }, 180);
    const b = window.setTimeout(() => setStep(2), 700);
    const c = window.setTimeout(() => setShowDots(false), 840);
    return () => {
      window.clearTimeout(a);
      window.clearTimeout(b);
      window.clearTimeout(c);
    };
  }, [sent, showReply, calm]);

  const handleSend = () => {
    mountedSent.current = false;
    if (onSend) {
      onSend();
    } else {
      setLocalSent(true);
    }
  };

  return (
    <section className="screen sent" data-testid="screen-sent" aria-label="your chat">
      <header className="chat-head">
        <span className="chat-avatar" aria-hidden="true">
          {friendName[0]}
        </span>
        <span className="chat-name">{friendName}</span>
        <span className="chat-drama">dramatised chat</span>
      </header>

      <div className="bubbles" aria-live="polite">
        <div className="bubble them" data-testid="friend-initial">
          <span className="bubble-drama" data-testid="initial-dramatised">
            dramatised
          </span>
          <span className="bubble-reply-text">{friendText}</span>
          <time>{inTime}</time>
        </div>

        {sent && (
          <div className="bubble me" data-testid="sent-bubble">
            {text}
            <time>{sentTime}</time>
          </div>
        )}

        {sent && showReply && (
          <div className="sent-reply-slot">
            {showDots && (
              <div className={`bubble them typing${step === 2 ? ' is-exiting' : ''}`} aria-hidden="true">
                <i />
                <i />
                <i />
              </div>
            )}

            {step === 2 && (
              <div className="bubble them reply sent-reply" data-testid="friend-reply">
                <span className="bubble-drama" data-testid="dramatised">
                  dramatised
                </span>
                <span className="bubble-reply-text">{friendReply}</span>
                <time>{replyTime}</time>
              </div>
            )}
          </div>
        )}

        {statusBadge && (
          <p className="sent-copied" data-testid="reply-copied">
            {statusBadge}
          </p>
        )}
      </div>

      <div className="grow" />

      {!sent ? (
        <div className="sent-composer" data-testid="sent-composer">
          <div className="sent-composer-box" data-testid="sent-composer-text">
            {text}
          </div>
          <button
            type="button"
            className="btn btn-hl sent-send-btn"
            data-testid="send-demo"
            onClick={handleSend}
          >
            send in demo
          </button>
        </div>
      ) : (
        <div className="sent-foot">
          {showReply ? (
            <div className="sent-nib">
              <Mascot pose={step === 2 ? 'nod' : 'ready'} className="sent-mascot" />
              {step === 2 && <p className="sent-nib-line">that was all you</p>}
            </div>
          ) : (
            <Mascot pose={isUnsafe ? 'calm' : 'ready'} className="sent-mascot" />
          )}
          <button type="button" className="btn btn-quiet" data-testid="start-over" onClick={onStartOver}>
            start over
          </button>
        </div>
      )}

      <div className="foot flow-foot">
        <TalkNow onClick={onTalk} />
      </div>
    </section>
  );
}
