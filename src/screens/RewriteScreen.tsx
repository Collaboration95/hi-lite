import { useEffect, useRef, useState, type ReactNode } from 'react';
import { classify, copyConsent, setCopyConsent } from '../engine';
import { DIRECT_ASK_LINE, isDirectSafetyAsk } from '../safety';
import { MOVES } from '../moves';
import { setPopSuppressed } from '../sound';
import type { BeamZone, CoachResult, SituationId } from '../types';
import Beam from '../components/Beam';
import Mascot from '../components/Mascot';
import TalkNow from '../components/TalkNow';
import '../styles/flow.css';

interface Props {
  situation: SituationId;
  draft: string;
  coach: CoachResult | null;
  text: string;
  nod: boolean;
  zone: BeamZone | null;
  typing?: boolean;
  demo?: boolean;
  cueDismissed?: boolean;
  onChange: (t: string) => void;
  onJudge: (t: string) => Promise<void>;
  onCopy: () => Promise<'ok' | 'fail' | 'blocked' | 'pasted'>;
  onBack?: () => void;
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
  demo = false,
  cueDismissed = false,
  onChange,
  onJudge,
  onCopy,
  onBack,
  onStartOver,
  onTalk,
}: Props) {
  const move = coach && !cueDismissed ? MOVES[coach.move] : null;
  const [copyState, setCopyState] = useState<'idle' | 'ok' | 'fail'>('idle');
  const [pasted, setPasted] = useState(false);
  const [consent, setConsent] = useState<boolean>(() => copyConsent());
  const [beamSettledZone, setBeamSettledZone] = useState<BeamZone | null>(zone);
  const touched = useRef(false);
  const copyingRef = useRef(false);
  const backRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const isOpened = situation === 'opened';
  const trimmedText = text.trim();
  const safetyLevel = trimmedText ? classify(text).level : 'none';
  const isDirectAsk = Boolean(trimmedText) && isDirectSafetyAsk(text);
  const isCalmState = safetyLevel !== 'none';
  const effectiveZone: BeamZone | null = isCalmState ? null : zone;
  const nodLine = isOpened ? 'you left the choice with them' : "that's all you";
  // On disclosure edit, reveal the nod caption on the exact same frame as the beam clack, nod, and label switch.
  const showNod =
    !isCalmState && (isOpened ? nod && effectiveZone === 'equal' && beamSettledZone === 'equal' : nod);
  const checkinLine = isDirectAsk ? DIRECT_ASK_LINE : 'worried about your safety or theirs?';

  // On disclosure edit, suppress the separate approval pop so the wooden beam clack owns the landing frame.
  useEffect(() => {
    if (!isOpened) return;
    setPopSuppressed(true);
    return () => setPopSuppressed(false);
  }, [isOpened]);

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

  // Clear copy status and paste warning whenever the reply text changes.
  useEffect(() => {
    setCopyState('idle');
    setPasted(false);
  }, [text]);

  // Live on-device check 600 ms after the last keystroke (and after ctrl+. demo typing finishes).
  useEffect(() => {
    if (typing) return;
    const t = text.trim();
    if (!t) {
      if (!touched.current) return;
      const id = window.setTimeout(() => void onJudge(''), 600);
      return () => window.clearTimeout(id);
    }
    if (!touched.current && t === draft.trim()) return;
    touched.current = true;
    const id = window.setTimeout(() => void onJudge(text), 600);
    return () => window.clearTimeout(id);
  }, [text, draft, typing, onJudge]);

  const handleCopy = async () => {
    if (typing || copyingRef.current || !text.trim()) return;
    copyingRef.current = true;
    try {
      const res = await onCopy();
      if (res === 'ok') {
        setPasted(false);
        setCopyState('ok');
      } else if (res === 'pasted') {
        setCopyState('idle');
        setPasted(true);
        inputRef.current?.focus({ preventScroll: true });
      } else if (res === 'fail') {
        setPasted(false);
        setCopyState('fail');
        const el = inputRef.current;
        if (el) {
          el.focus({ preventScroll: true });
          try {
            el.setSelectionRange(0, el.value.length);
          } catch {
            el.select();
          }
        }
      }
    } finally {
      copyingRef.current = false;
    }
  };

  const marks = cueDismissed || isCalmState ? [] : [coach?.highlight?.text, coach?.extra?.text];

  return (
    <section
      className={`screen rewrite${isOpened ? ' rw-opened' : ' rw-heavy'}`}
      data-testid="screen-rewrite"
      aria-label="edit your reply"
    >
      {isOpened ? (
        <header className="rw-opened-head">
          <h1 className="display">edit your reply</h1>
          {move && !isCalmState && (
            <div className="rw-move-box">
              <p className="rw-move-title">{move.title}</p>
              <p className="rw-move-line">{move.line}</p>
            </div>
          )}
        </header>
      ) : (
        <header className="rw-head">
          <Mascot
            pose={isCalmState ? 'calm' : nod ? 'nod' : 'ready'}
            className={`rw-mascot${!isCalmState && nod ? ' is-nodding' : ''}`}
          />
          <div className="rw-titles">
            <h1 className="display">edit your reply</h1>
            {move && !isCalmState && (
              <div className="rw-move-box">
                <p className="rw-move-title">{move.title}</p>
                <p className="rw-move-line">{move.line}</p>
              </div>
            )}
          </div>
        </header>
      )}

      <div className="rw-editor-wrap">
        {isCalmState && (
          <div
            className="rw-checkin"
            role="status"
            data-testid="rewrite-checkin"
            data-kind={isDirectAsk ? 'direct-ask' : safetyLevel}
          >
            <p className="rw-checkin-text">{checkinLine}</p>
            <button
              type="button"
              className="rw-checkin-btn"
              data-testid="rewrite-checkin-talk"
              onClick={onTalk}
            >
              talk to a person
            </button>
          </div>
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
            rows={isOpened ? 2 : 4}
            onChange={(e) => {
              touched.current = true;
              setCopyState('idle');
              setPasted(false);
              onChange(e.target.value);
            }}
            onScroll={(e) => {
              if (backRef.current) backRef.current.scrollTop = e.currentTarget.scrollTop;
            }}
          />
        </div>

        {pasted && (
          <div className="warn rw-warn" role="alert" data-testid="rewrite-pasted-warn">
            <p className="rw-warn-text">their text stays out. type yours.</p>
          </div>
        )}
      </div>

      {isOpened && (
        <div className="rw-beam-wrap">
          <Beam zone={effectiveZone} animate size="lg" nib calm={isCalmState} onSettledZone={setBeamSettledZone} />
        </div>
      )}

      <p className={`rw-nod-line${showNod ? ' is-shown' : ''}`} aria-live="polite">
        {showNod && <span data-testid="nod">{nodLine}</span>}
      </p>

      <div className="rw-actions">
        <button
          type="button"
          className="btn btn-hl rw-copy-btn"
          data-testid="copy"
          onClick={() => void handleCopy()}
          disabled={typing || !text.trim()}
        >
          copy reply
        </button>

        <p className="rw-copy-status" role="status" aria-live="polite" data-testid="copy-status">
          {copyState === 'ok'
            ? demo
              ? 'copied. opening the dramatised chat.'
              : 'copied. paste it in WhatsApp.'
            : copyState === 'fail'
              ? "couldn't copy. use your phone's copy."
              : ''}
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
            <span className="rw-consent-desc">only the time is saved, never your text.</span>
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
        {onBack && (
          <button type="button" className="back rw-back" data-testid="rewrite-back" onClick={onBack}>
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
        )}
        <TalkNow onClick={onTalk} />
      </div>
    </section>
  );
}
