import { useEffect, useRef, useState } from 'react';
import { classify } from '../engine';
import { DEMO, DEMO_OPENED } from '../moves';
import type { SituationId } from '../types';
import Mascot from '../components/Mascot';
import TalkNow from '../components/TalkNow';
import '../styles/flow.css';

const OPENED_REPLY = 'ok can, I keep Part B';
const OPENED_STORYBOARD_REWRITE = DEMO_OPENED.rewrite.replace(/^thanks for telling us\.\s*/i, '');

function normalizeStoryboard(text: string): string {
  return text.trim().toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ');
}

export function isScriptedStoryboardReply(situation: SituationId, text: string): boolean {
  const norm = normalizeStoryboard(text);
  if (!norm) return false;
  if (situation === 'opened') {
    return norm === normalizeStoryboard(DEMO_OPENED.rewrite) || norm === normalizeStoryboard(OPENED_STORYBOARD_REWRITE);
  }
  if (situation === 'heavy') {
    return norm === normalizeStoryboard(DEMO.rewrite);
  }
  return false;
}

const HOSTILE_PATTERNS: RegExp[] = [
  /\b(?:don['’]?t|do not|dont|dun|never|stop)\s+(?:call|text|message|msg|dm|contact|talk to|bother|annoy)\s+me\b/i,
  /\bleave me alone\b/i,
  /\bwhy are you like this\b/i,
  /\b(?:shut up|go away|get lost|f+u+c+k\s*off|piss off|screw you|i hate you)\b/i,
  /\b(?:you['’]?re|you are|ur)\s+(?:so\s+)?(?:annoying|pathetic|useless|dramatic|selfish|toxic|crazy|attention[- ]seeking)\b/i,
  /\b(?:stop|quit)\s+(?:whining|complaining|crying|being dramatic|bothering me)\b/i,
  /\bnot my problem\b/i,
  /\bi\s+(?:don['’]?t|do not|dont|dun)\s+care\b/i,
  /\bas if (?:i|anyone|anybody)(?:\s+even)?\s+cares?\b/i,
  /\bwho(?:\s+even|\s+actually)?\s+cares\b/i,
  /\b(?:nobody|no one|no-one)\s+(?:likes|wants|cares about)\s+(?:you|u)\b/i,
  /\b(?:lol\s+)?(?:jk|j\/k|just\s+(?:kidding|joking)|sike)\b/i,
  /\bblock(?:ing)?\s+you\b/i,
];

function isHostileText(text: string): boolean {
  return HOSTILE_PATTERNS.some((p) => p.test(text));
}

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
  const isUnsafe = classify(text).level !== 'none';
  const showReply = nodded && !isUnsafe && !isHostileText(text) && isScriptedStoryboardReply(situation, text);
  const [localSent, setLocalSent] = useState(Boolean(sentProp));
  const sent = sentProp ?? localSent;
  const mountedSent = useRef(sent);
  const [step, setStep] = useState(() => (sent && showReply ? 2 : 0));

  useEffect(() => {
    if (sentProp === undefined) {
      setLocalSent(false);
    }
    if (!sentProp) {
      mountedSent.current = false;
      setStep(0);
    }
  }, [situation, text, sentProp]);

  useEffect(() => {
    if (!sent || !showReply) {
      setStep(0);
      return;
    }
    if (calm || mountedSent.current) {
      mountedSent.current = false;
      setStep(2);
      return;
    }
    setStep(0);
    const a = window.setTimeout(() => setStep(1), 180);
    const b = window.setTimeout(() => setStep(2), 700);
    return () => {
      window.clearTimeout(a);
      window.clearTimeout(b);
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
        <div className="bubble them">
          {friendText}
          <time>{inTime}</time>
        </div>

        {sent && (
          <div className="bubble me" data-testid="sent-bubble">
            {text}
            <time>{sentTime}</time>
          </div>
        )}

        {sent && showReply && step === 1 && (
          <div className="bubble them typing" aria-hidden="true">
            <i />
            <i />
            <i />
          </div>
        )}

        {sent && showReply && step === 2 && (
          <div className="bubble them reply sent-reply" data-testid="friend-reply">
            <span className="bubble-drama" data-testid="dramatised">
              dramatised
            </span>
            <span className="bubble-reply-text">{friendReply}</span>
            <time>{replyTime}</time>
          </div>
        )}

        {sent && !showReply && (
          <p className="sent-copied" data-testid="reply-copied">
            reply copied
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
