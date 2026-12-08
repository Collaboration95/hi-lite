import { useEffect, useRef, useState } from 'react';
import { copyConsent, setCopyConsent } from '../engine';
import { MOVES } from '../moves';
import type { BeamZone, CoachResult, SituationId } from '../types';
import Beam from '../components/Beam';
import InkText from '../components/InkText';
import Mascot from '../components/Mascot';
import TalkNow from '../components/TalkNow';

interface Props {
  situation: SituationId;
  draft: string;
  coach: CoachResult | null;
  text: string;
  nod: boolean;
  zone: BeamZone | null;
  onChange: (t: string) => void;
  onJudge: (t: string) => Promise<void>;
  onCopy: () => void;
  onStartOver?: () => void;
  onTalk: () => void;
}

export default function RewriteScreen({
  situation,
  draft,
  coach,
  text,
  nod,
  zone,
  onChange,
  onJudge,
  onCopy,
  onStartOver,
  onTalk,
}: Props) {
  const move = coach ? MOVES[coach.move] : null;
  const [copied, setCopied] = useState(false);
  const [consent, setConsent] = useState<boolean>(() => copyConsent());
  const touched = useRef(false);
  const isOpened = situation === 'opened';
  const beamZone: BeamZone = zone ?? coach?.zone ?? 'pity';

  // Live on-device check as they type (300 ms debounce).
  useEffect(() => {
    const t = text.trim();
    if (!t) return;
    if (!touched.current && t === draft.trim()) return;
    touched.current = true;
    const id = window.setTimeout(() => void onJudge(t), 300);
    return () => window.clearTimeout(id);
  }, [text, draft, onJudge]);

  return (
    <section className="screen rewrite" data-testid="screen-rewrite" aria-label="in your words">
      {isOpened ? (
        <div className="rw-beam-head">
          <Beam zone={beamZone} animate={true} size="sm" />
          <h1 className="display">in your words</h1>
          {move && <p className="rw-move">{move.title}</p>}
        </div>
      ) : (
        <div className="rw-head">
          <Mascot pose={nod ? 'nod' : 'ready'} className={`rw-mascot${nod ? ' is-nodding' : ''}`} />
          <div className="rw-titles">
            <h1 className="display">in your words</h1>
            {move && <p className="rw-move">{move.title}</p>}
          </div>
        </div>
      )}

      <InkText
        value={text}
        onChange={(t) => {
          touched.current = true;
          setCopied(false);
          onChange(t);
        }}
        testId="rewrite-input"
        label="your reply"
        mark={coach?.highlight?.text}
      />

      <p className="nod-line" aria-live="polite">
        {nod && <span data-testid="nod">that sounds like you</span>}
      </p>

      <div className="grow" />
      <div className="foot">
        <label className="consent-toggle">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => {
              const next = e.target.checked;
              setConsent(next);
              setCopyConsent(next);
            }}
          />
          <span>count my copies (time only)</span>
        </label>

        <button
          type="button"
          className="btn btn-hl"
          data-testid="copy"
          onClick={() => {
            setCopied(true);
            onCopy();
          }}
          disabled={!text.trim()}
        >
          {copied ? 'copied' : 'copy to whatsapp'}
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
