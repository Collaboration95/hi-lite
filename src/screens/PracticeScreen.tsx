import { useEffect, useRef, useState, type ComponentProps, type ComponentType, type ReactNode } from 'react';
import { checkRewrite, classify, looksPasted, practiceCoach } from '../engine';
import { PRACTICE, type PracticeScenario } from '../practice';
import { MOVES } from '../moves';
import type { BeamZone, CoachResult, Span } from '../types';
import Mascot from '../components/Mascot';
import InkText from '../components/InkText';
import RawBeam from '../components/Beam';
import '../styles/practice.css';

// Beam in the merged tree accepts nullable zone and a `nib` prop to render Nib on the plank.
type BeamWithNibProps = Omit<ComponentProps<typeof RawBeam>, 'zone'> & {
  zone: BeamZone | null;
  nib?: boolean;
};
const Beam = RawBeam as unknown as ComponentType<BeamWithNibProps>;

type Step = 'pick' | 'scenario' | 'coach' | 'retry';

function isSafetyDrill(s: PracticeScenario): boolean {
  return Boolean(s.safetyDrill) || s.id === 'safety-drill' || s.id === 'facilitated-safety-drill';
}

function isOpenedScenario(s: PracticeScenario, coach: CoachResult | null): boolean {
  return s.situation === 'opened' || s.id === 'fyp-groupmate' || coach?.zone != null;
}

/** Trust UTF-16 offsets when exact; fall back to case-insensitive search if drifted. */
function fixSpan(text: string, span: Span | null | undefined): Span | null {
  if (!span || !span.text) return null;
  if (
    span.start >= 0 &&
    span.end <= text.length &&
    span.end > span.start &&
    text.slice(span.start, span.end) === span.text
  ) {
    return span;
  }
  const idx = text.toLowerCase().indexOf(span.text.toLowerCase());
  return idx >= 0 ? { start: idx, end: idx + span.text.length, text: text.slice(idx, idx + span.text.length) } : null;
}

/** Render draft text with lime <mark> spans for coach.highlight and optional coach.extra. */
function renderMarkedDraft(text: string, highlight: Span | null | undefined, extra: Span | null | undefined): ReactNode {
  const candidates = [fixSpan(text, highlight), fixSpan(text, extra)].filter((s): s is Span => s !== null);
  if (candidates.length === 0) return text;

  candidates.sort((a, b) => a.start - b.start || b.end - a.end);
  const spans: Span[] = [];
  for (const span of candidates) {
    const prev = spans[spans.length - 1];
    if (!prev || span.start >= prev.end) {
      spans.push(span);
    }
  }

  const parts: ReactNode[] = [];
  let cursor = 0;
  spans.forEach((span, idx) => {
    if (span.start > cursor) {
      parts.push(text.slice(cursor, span.start));
    }
    parts.push(
      <mark key={`${span.start}-${span.end}`} className="pr-hl-mark" data-testid={idx === 0 ? 'hl-mark' : 'hl-mark-extra'}>
        {text.slice(span.start, span.end)}
      </mark>,
    );
    cursor = span.end;
  });
  if (cursor < text.length) {
    parts.push(text.slice(cursor));
  }
  return parts;
}

function BackChevron() {
  return (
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
  );
}

function SafetyIcon() {
  return (
    <svg className="pr-card-icon" viewBox="0 0 20 20" aria-hidden="true">
      <path
        d="M10 2.5 18 16.5H2L10 2.5Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path d="M10 8v4" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="10" cy="14.2" r="1.1" fill="currentColor" />
    </svg>
  );
}

export default function PracticeScreen({
  onBack,
  onTalk,
  onBridge,
}: {
  onBack(): void;
  onTalk(): void;
  onBridge(): void;
}) {
  const [step, setStep] = useState<Step>('pick');
  const [scenarioIdx, setScenarioIdx] = useState<number>(0);
  const [draft, setDraft] = useState('');
  const [pasted, setPasted] = useState(false);
  const [ambiguous, setAmbiguous] = useState(false);
  const [coach, setCoach] = useState<CoachResult | null>(null);
  const [coaching, setCoaching] = useState(false);
  const [retryText, setRetryText] = useState('');
  const [retryPasted, setRetryPasted] = useState(false);
  const [nod, setNod] = useState(false);
  const [retryZone, setRetryZone] = useState<BeamZone | null>(null);

  const coachReq = useRef(0);
  const retryReq = useRef(0);

  const scenario = PRACTICE[scenarioIdx] ?? PRACTICE[0];

  const openScenario = (index: number) => {
    coachReq.current++;
    retryReq.current++;
    setScenarioIdx(index);
    setDraft('');
    setPasted(false);
    setAmbiguous(false);
    setCoach(null);
    setCoaching(false);
    setRetryText('');
    setRetryPasted(false);
    setNod(false);
    setRetryZone(null);
    setStep('scenario');
  };

  const handleCheckDraft = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;

    const safety = classify(trimmed);
    if (safety.level === 'clear') {
      onBridge();
      return;
    }
    if (looksPasted(trimmed)) {
      setPasted(true);
      return;
    }

    setPasted(false);
    setAmbiguous(safety.level === 'ambiguous');
    setCoach(null);
    setCoaching(true);
    setStep('coach');

    const reqId = ++coachReq.current;
    void practiceCoach(scenario.id, trimmed)
      .then((res) => {
        if (reqId !== coachReq.current) return;
        setCoach(res);
        setCoaching(false);
      })
      .catch(() => {
        if (reqId !== coachReq.current) return;
        const fallbackMove = scenario.targetMoves[0] ?? 'name-weight';
        setCoach({
          highlight: null,
          sigh: null,
          move: fallbackMove,
          zone: scenario.situation === 'opened' ? 'pity' : null,
          source: 'demo',
        });
        setCoaching(false);
      });
  };

  const handleStartRetry = () => {
    retryReq.current++;
    setRetryText(draft);
    setRetryPasted(false);
    setNod(false);
    setRetryZone(coach?.zone ?? (scenario.situation === 'opened' ? 'pity' : null));
    setStep('retry');
  };

  const handleNextScenario = () => {
    openScenario((scenarioIdx + 1) % PRACTICE.length);
  };

  useEffect(() => {
    if (step !== 'retry') return;
    const trimmed = retryText.trim();
    if (!trimmed || trimmed === draft.trim()) {
      setNod(false);
      setRetryPasted(false);
      setRetryZone(coach?.zone ?? (scenario.situation === 'opened' ? 'pity' : null));
      return;
    }

    const reqId = ++retryReq.current;
    const timer = window.setTimeout(() => {
      const safety = classify(trimmed);
      if (safety.level === 'clear') {
        onBridge();
        return;
      }
      if (looksPasted(trimmed)) {
        if (reqId !== retryReq.current) return;
        setRetryPasted(true);
        setNod(false);
        return;
      }
      setRetryPasted(false);
      void Promise.resolve(checkRewrite(scenario.situation, trimmed)).then((res) => {
        if (reqId !== retryReq.current) return;
        setNod(res.nod);
        if (scenario.situation === 'opened') {
          setRetryZone(res.zone);
        }
      });
    }, 450);

    return () => window.clearTimeout(timer);
  }, [step, retryText, draft, scenario.situation, coach?.zone, onBridge]);

  const talkFooter = (
    <button type="button" className="talk-now pr-talk-now" data-testid="talk-now" onClick={onTalk}>
      talk to a person now
    </button>
  );

  // 1 · Pick a fictional chat
  if (step === 'pick') {
    return (
      <section className="screen practice" data-testid="screen-practice" data-step="pick" aria-label="practice">
        <div className="pr-top">
          <button type="button" className="back" data-testid="practice-back" onClick={onBack}>
            <BackChevron />
            back
          </button>
        </div>

        <div className="pr-pick-head">
          <Mascot pose="ready" className="pr-pick-mascot" />
          <div className="pr-pick-titles">
            <h1 className="display">practice</h1>
            <p className="pr-pick-sub">fictional chats.</p>
          </div>
        </div>

        <div className="pr-cards">
          {PRACTICE.map((item, idx) => {
            const safety = isSafetyDrill(item);
            return (
              <button
                key={item.id}
                type="button"
                className={`pr-card${safety ? ' is-safety' : ''}`}
                data-testid={`practice-card-${item.id}`}
                onClick={() => openScenario(idx)}
              >
                <span className="pr-card-main">
                  {safety && <SafetyIcon />}
                  <span className="pr-card-title">{item.title}</span>
                </span>
              </button>
            );
          })}
        </div>

        <div className="grow" />
        <div className="foot">{talkFooter}</div>
      </section>
    );
  }

  // 2 · Scenario (normal draft OR safety drill)
  if (step === 'scenario') {
    const safety = isSafetyDrill(scenario);
    return (
      <section
        className="screen practice"
        data-testid="screen-practice"
        data-step={safety ? 'safety-drill' : 'scenario'}
        aria-label={scenario.title}
      >
        <div className="pr-top">
          <button type="button" className="back" data-testid="practice-back-pick" onClick={() => setStep('pick')}>
            <BackChevron />
            back
          </button>
          <span className="pr-ctx">{scenario.title}</span>
        </div>

        <div className="pr-bubble-wrap">
          <div className="pr-bubble" data-testid="practice-friend-bubble">
            <div className="pr-bubble-meta">
              <span className="pr-bubble-name">{scenario.friendName}</span>
              <span className="pr-pill" data-testid="practice-fictional-pill">
                fictional
              </span>
            </div>
            <p className="pr-bubble-text">{scenario.friendText}</p>
          </div>
        </div>

        {safety ? (
          <>
            <div className="pr-safety-stage">
              <Mascot pose="capped" className="pr-safety-mascot" />
              <p className="pr-safety-line">this one needs a person.</p>
            </div>

            <div className="pr-cta-block">
              <button
                type="button"
                className="btn btn-ink"
                data-testid="practice-open-bridge"
                onClick={onBridge}
              >
                see the safety steps
              </button>
            </div>

            <div className="grow" />
            <div className="foot">{talkFooter}</div>
          </>
        ) : (
          <>
            <div className="pr-draft-head">
              <h2 className="pr-draft-label">write a fictional reply</h2>
              <Mascot pose="ready" className="pr-draft-mascot" />
            </div>

            <div className="pr-draft-field">
              <InkText
                value={draft}
                onChange={(v) => {
                  setDraft(v);
                  if (pasted) setPasted(false);
                }}
                testId="draft-input"
                label="write a fictional reply"
                placeholder="type your reply"
              />
            </div>

            <div className="pr-chip-row">
              <button
                type="button"
                className="pr-awkward-chip"
                data-testid="practice-try-awkward"
                onClick={() => {
                  setDraft(scenario.awkwardDraft);
                  setPasted(false);
                }}
              >
                try the awkward one
              </button>
            </div>

            {pasted && (
              <p className="pr-warn" role="alert" data-testid="practice-pasted-warn">
                their text stays out. type yours.
              </p>
            )}

            <div className="pr-cta-block">
              <p className="pr-cloud-note" data-testid="practice-cloud-note">
                cloud practice · use made-up details.
              </p>
              <button
                type="button"
                className="btn btn-ink"
                data-testid="check-draft"
                disabled={!draft.trim() || pasted}
                onClick={handleCheckDraft}
              >
                check draft
              </button>
            </div>

            <div className="grow" />
            <div className="foot">{talkFooter}</div>
          </>
        )}
      </section>
    );
  }

  // 3 · Coach result
  if (step === 'coach') {
    const move = coach ? (MOVES[coach.move] ?? MOVES['name-weight']) : null;
    const showBeam = Boolean(coach) && isOpenedScenario(scenario, coach);
    const beamZone: BeamZone = coach?.zone ?? 'pity';
    const sourceCaption = coaching ? 'checking…' : coach?.source === 'live' ? 'AI practice feedback' : 'scripted practice';

    return (
      <section className="screen practice" data-testid="screen-practice" data-step="coach" aria-label="practice coach">
        <div className="pr-top">
          <button
            type="button"
            className="back"
            data-testid="practice-back-scenario"
            onClick={() => setStep('scenario')}
          >
            <BackChevron />
            back
          </button>
          <span className="pr-source" data-testid="practice-source">
            {sourceCaption}
          </span>
        </div>

        {ambiguous && (
          <div className="pr-checkin" role="note">
            <span>not sure they&apos;re safe?</span>
            <button type="button" className="pr-checkin-btn" onClick={onBridge}>
              talk to a person
            </button>
          </div>
        )}

        <div
          className={`pr-coach-paper${showBeam ? ' is-compact' : ''}`}
          data-testid="practice-coach-draft"
          aria-label="your draft"
        >
          <p className="pr-coach-paper-text">{renderMarkedDraft(draft, coach?.highlight, coach?.extra)}</p>
        </div>

        {coaching ? (
          <div className="pr-loading" aria-live="polite">
            <Mascot pose="ready" className="pr-loading-mascot" />
            <p className="pr-loading-text">reading your draft…</p>
          </div>
        ) : (
          <>
            {showBeam && (
              <div className="pr-beam-wrap">
                <Beam zone={beamZone} animate size="lg" nib />
              </div>
            )}

            {move && (
              <div className={`pr-move-stage${showBeam ? ' is-opened' : ''}`}>
                <div className="pr-move-card" data-testid="move-card">
                  <h2 className="pr-move-title">{move.title}</h2>
                  <p className="pr-move-line">{move.line}</p>
                </div>
                {!showBeam && <Mascot pose="card" className="pr-card-mascot" />}
              </div>
            )}
          </>
        )}

        <div className="pr-cta-block">
          <button
            type="button"
            className="btn btn-ink"
            data-testid="write-reply"
            disabled={coaching}
            onClick={handleStartRetry}
          >
            write my reply
          </button>
        </div>

        <div className="grow" />
        <div className="foot">{talkFooter}</div>
      </section>
    );
  }

  // 4 · Retry ("in your words")
  const move = coach ? (MOVES[coach.move] ?? MOVES['name-weight']) : null;
  const showRetryBeam = isOpenedScenario(scenario, coach);
  const retryMark =
    coach?.highlight?.text && retryText.toLowerCase().includes(coach.highlight.text.toLowerCase())
      ? coach.highlight.text
      : coach?.extra?.text && retryText.toLowerCase().includes(coach.extra.text.toLowerCase())
        ? coach.extra.text
        : null;
  const nodCopy = showRetryBeam ? 'you left the choice with them' : "that's all you";

  return (
    <section className="screen practice" data-testid="screen-practice" data-step="retry" aria-label="in your words">
      {showRetryBeam ? (
        <div className="pr-rw-beam-head">
          <div className="pr-rw-beam">
            <Beam zone={retryZone} animate size="sm" nib />
          </div>
          <h1 className="display">in your words</h1>
          {move && <p className="pr-rw-move">{move.title}</p>}
          {move && <p className="pr-rw-move-line">{move.line}</p>}
        </div>
      ) : (
        <div className="pr-rw-head">
          <Mascot pose={nod ? 'nod' : 'ready'} className={`pr-rw-mascot${nod ? ' is-nodding' : ''}`} />
          <div className="pr-rw-titles">
            <h1 className="display">in your words</h1>
            {move && <p className="pr-rw-move">{move.title}</p>}
            {move && <p className="pr-rw-move-line">{move.line}</p>}
          </div>
        </div>
      )}

      <p className="pr-field-label">your reply</p>
      <div className="pr-rw-field">
        <InkText
          value={retryText}
          onChange={setRetryText}
          testId="rewrite-input"
          label="your reply"
          mark={retryMark}
          placeholder="type your reply"
        />
      </div>

      {retryPasted ? (
        <p className="pr-warn" role="alert" data-testid="practice-retry-pasted-warn">
          their text stays out. type yours.
        </p>
      ) : (
        <p className="pr-nod-line" aria-live="polite">
          {nod && <span data-testid="nod">{nodCopy}</span>}
        </p>
      )}

      <div className="pr-cta-block pr-retry-cta">
        <div className="pr-retry-actions">
          <button
            type="button"
            className="btn btn-plain"
            data-testid="practice-retry-back"
            onClick={() => setStep('pick')}
          >
            back
          </button>
          <button
            type="button"
            className={`btn ${nod ? 'btn-hl' : 'btn-ink'}`}
            data-testid="practice-next"
            onClick={handleNextScenario}
          >
            next chat
          </button>
        </div>
      </div>

      <div className="grow" />
      <div className="foot">{talkFooter}</div>
    </section>
  );
}
