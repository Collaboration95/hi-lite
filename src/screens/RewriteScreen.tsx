import { useEffect, useState } from 'react';
import { MOVES } from '../moves';
import type { CoachResult } from '../types';
import Mascot from '../components/Mascot';
import InkText from '../components/InkText';
import TalkNow from '../components/TalkNow';

interface Props {
  draft: string;
  coach: CoachResult | null;
  text: string;
  nod: boolean;
  onChange: (t: string) => void;
  onJudge: (t: string) => Promise<void>;
  onCopy: () => void;
  onStartOver?: () => void;
  onTalk: () => void;
}

export default function RewriteScreen({ draft, coach, text, nod, onChange, onJudge, onCopy, onStartOver, onTalk }: Props) {
  const move = coach ? MOVES[coach.move] : null;
  const [copied, setCopied] = useState(false);

  // The mascot reads along once you pause typing. No button to press.
  useEffect(() => {
    const t = text.trim();
    if (!t || t === draft.trim()) return;
    const id = window.setTimeout(() => void onJudge(t), 650);
    return () => window.clearTimeout(id);
  }, [text, draft, onJudge]);

  return (
    <section className="screen rewrite" data-testid="screen-rewrite" aria-label="your reply, in your words">
      <div className="rw-head">
        <Mascot pose={nod ? 'nod' : 'ready'} className={`rw-mascot${nod ? ' is-nodding' : ''}`} />
        <div className="rw-titles">
          <h1 className="display">in your words</h1>
          {move && <p className="rw-move">{move.title}</p>}
        </div>
      </div>
      <InkText value={text} onChange={onChange} testId="rewrite-input" label="your reply" mark={coach?.highlight?.text} />
      <p className="nod-line" aria-live="polite">
        {nod && <span data-testid="nod">that sounds like you</span>}
      </p>
      <div className="grow" />
      <div className="foot">
        <button
          type="button"
          className={`btn ${nod ? 'btn-hl' : 'btn-plain'}`}
          data-testid="copy"
          onClick={() => {
            setCopied(true);
            onCopy();
          }}
          disabled={!text.trim()}
        >
          {copied ? 'copied' : 'copy'}
        </button>
        {onStartOver && (
          <button type="button" className="link" data-testid="start-over" onClick={onStartOver}>
            start over
          </button>
        )}
        <TalkNow onClick={onTalk} />
      </div>
    </section>
  );
}
