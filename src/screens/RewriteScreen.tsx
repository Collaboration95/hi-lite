import { useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react';
import { copyConsent, setCopyConsent } from '../engine';
import { MOVES } from '../moves';
import type { BeamZone, CoachResult, SituationId } from '../types';
import Beam from '../components/Beam';
import Mascot from '../components/Mascot';
import TalkNow from '../components/TalkNow';
import '../styles/flow.css';

// Beam in the merged coach slice accepts `zone: BeamZone | null` and `nib?: boolean`.
type BeamCompatProps = {
  zone: BeamZone | null;
  animate?: boolean;
  size?: 'lg' | 'sm';
  nib?: boolean;
  children?: ReactNode;
};
const BalanceBeam = Beam as unknown as ComponentType<BeamCompatProps>;

interface Props {
  situation: SituationId;
  draft: string;
  coach: CoachResult | null;
  text: string;
  nod: boolean;
  zone: BeamZone | null;
  typing?: boolean;
  onChange: (t: string) => void;
  onJudge: (t: string) => Promise<void>;
  onCopy: () => void;
  onStartOver?: () => void;
  onTalk: () => void;
}

function renderMarked(text: string, phrases: Array<string | null | undefined>): ReactNode {
  const lower = text.toLowerCase();
  const spans: Array<{ start: number; end: number }> = [];
  for (const phrase of phrases) {
    if (!phrase) continue;
    const idx = lower.indexOf(phrase.toLowerCase());
    if (idx < 0) continue;
    const end = idx + phrase.length;
    if (spans.some((s) => idx < s.end && s.start < end)) continue;
    spans.push({ start: idx, end });
  }
  if (!spans.length) return text;
  spans.sort((a, b) => a.start - b.start);

  const out: ReactNode[] = [];
  let at = 0;
  for (const s of spans) {
    if (s.start > at) out.push(text.slice(at, s.start));
    out.push(<mark key={s.start}>{text.slice(s.start, s.end)}</mark>);
    at = s.end;
  }
  if (at < text.length) out.push(text.slice(at));
  return out;
}

export default function RewriteScreen({
  situation,
  draft,
  coach,
  text,
  nod,
  zone,
  typing = false,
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
  const backRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const isOpened = situation === 'opened';
  const nodLine = isOpened ? 'you left the choice with them' : "that's all you";

  // Autofocus the prefilled editor on entry with caret at the end.
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.focus({ preventScroll: true });
    const len = el.value.length;
    try {
      el.setSelectionRange(len, len);
    } catch {
      // ignore if browser disallows selection range on unfocused element
    }
  }, []);

  // Clear copied feedback whenever the reply text changes.
  useEffect(() => {
    setCopied(false);
  }, [text]);

  // Live on-device check as they type (300 ms debounce).
  useEffect(() => {
    const t = text.trim();
    if (!t) {
      if (touched.current) void onJudge('');
      return;
    }
    if (!touched.current && t === draft.trim()) return;
    touched.current = true;
    const id = window.setTimeout(() => void onJudge(t), 300);
    return () => window.clearTimeout(id);
  }, [text, draft, onJudge]);

  const marks = [coach?.highlight?.text, coach?.extra?.text];

  return (
    <section
      className={`screen rewrite${isOpened ? ' rw-opened' : ' rw-heavy'}`}
      data-testid="screen-rewrite"
      aria-label="edit your reply"
    >
      {isOpened ? (
        <header className="rw-opened-head">
          <h1 className="display">edit your reply</h1>
          {move && (
            <div className="rw-move-box">
              <p className="rw-move-title">{move.title}</p>
              <p className="rw-move-line">{move.line}</p>
            </div>
          )}
        </header>
      ) : (
        <header className="rw-head">
          <Mascot pose={nod ? 'nod' : 'ready'} className={`rw-mascot${nod ? ' is-nodding' : ''}`} />
          <div className="rw-titles">
            <h1 className="display">edit your reply</h1>
            {move && (
              <div className="rw-move-box">
                <p className="rw-move-title">{move.title}</p>
                <p className="rw-move-line">{move.line}</p>
              </div>
            )}
          </div>
        </header>
      )}

      <div className="ink-text rw-editor">
        <div className="ink-back" ref={backRef} aria-hidden="true">
          {renderMarked(text, marks)}
          {'\n'}
        </div>
        <textarea
          ref={inputRef}
          data-testid="rewrite-input"
          aria-label="edit your reply"
          value={text}
          placeholder="type your reply"
          spellCheck={false}
          autoCapitalize="off"
          rows={isOpened ? 3 : 4}
          onChange={(e) => {
            touched.current = true;
            setCopied(false);
            onChange(e.target.value);
          }}
          onScroll={(e) => {
            if (backRef.current) backRef.current.scrollTop = e.currentTarget.scrollTop;
          }}
        />
      </div>

      {isOpened && (
        <div className="rw-beam-wrap">
          <BalanceBeam zone={zone} animate size="lg" nib />
        </div>
      )}

      <p className={`rw-nod-line${nod ? ' is-shown' : ''}`} aria-live="polite">
        {nod && <span data-testid="nod">{nodLine}</span>}
      </p>

      <div className="rw-actions">
        <button
          type="button"
          className="btn btn-hl rw-copy-btn"
          data-testid="copy"
          onClick={() => {
            if (typing || !text.trim()) return;
            setCopied(true);
            onCopy();
          }}
          disabled={typing || !text.trim()}
        >
          copy reply
        </button>

        <p className="rw-copy-status" role="status" aria-live="polite" data-testid="copy-status">
          {copied ? 'copied. paste it in WhatsApp.' : ''}
        </p>

        <label className="rw-consent">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => {
              const next = e.target.checked;
              setConsent(next);
              setCopyConsent(next);
            }}
          />
          <span className="rw-consent-copy">
            <span className="rw-consent-label">save copy times on this device</span>
            <span className="rw-consent-desc">only the time is saved.</span>
          </span>
        </label>

        {onStartOver && (
          <button type="button" className="link rw-start-over" data-testid="start-over" onClick={onStartOver}>
            start over
          </button>
        )}
      </div>

      <div className="grow" />
      <div className="foot flow-foot">
        <TalkNow onClick={onTalk} />
      </div>
    </section>
  );
}
