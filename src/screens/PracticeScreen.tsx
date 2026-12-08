import { useEffect, useRef, useState } from 'react';
import { checkRewrite, classify, looksPasted, practiceCoach } from '../engine';
import { PRACTICE, type PracticeScenario } from '../practice';
import { MOVES } from '../moves';
import type { BeamZone, CoachResult } from '../types';
import Mascot from '../components/Mascot';
import InkText from '../components/InkText';
import Beam from '../components/Beam';
import '../styles/practice.css';

type Step = 'pick' | 'scenario' | 'coach' | 'retry';

function isSafetyDrill(s: PracticeScenario): boolean {
  return Boolean(s.safetyDrill) || s.id === 'safety-drill' || s.id === 'facilitated-safety-drill';
}

function isOpenedScenario(s: PracticeScenario, coach: CoachResult | null): boolean {
  return s.situation === 'opened' || s.id === 'fyp-groupmate' || coach?.zone != null;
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
    const next = PRACTICE[index] ?? PRACTICE[0];
    coachReq.current++;
    retryReq.current++;
    setScenarioIdx(index);
    setDraft(next.awkwardDraft);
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
        if (res.zone) setRetryZone(res.zone);
      });
    }, 450);

    return () => window.clearTimeout(timer);
  }, [step, retryText, draft, scenario.situation, coach?.zone, onBridge]);

  const talkFooter = (
    <button type="button" className="talk-now" data-testid="talk-now" onClick={onTalk}>
      talk to a person now
    </button>
  );

  // 1 · Pick a fictional scenario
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
            <p className="pr-pick-sub">fictional. for peer supporters.</p>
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
                <span className="pr-card-time">{item.time}</span>
              </button>
            );
          })}
        </div>

        <div className="grow" />
        <div className="foot">{talkFooter}</div>
      </section>
    );
  }

  // 2 · Scenario (normal draft OR facilitated safety drill)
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
              <span className="pr-bubble-time">{scenario.time}</span>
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
            <div className="grow" />
            <div className="foot">
              <button
                type="button"
                className="btn btn-ink"
                data-testid="practice-open-bridge"
                onClick={onBridge}
              >
                open the bridge
              </button>
              {talkFooter}
            </div>
          </>
        ) : (
          <>
            <div className="pr-draft-head">
              <h2 className="pr-draft-label">your draft</h2>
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
                label="your draft"
                placeholder="type your own reply"
              />
            </div>

            {pasted && (
              <p className="pr-warn" role="alert" data-testid="practice-pasted-warn">
                type your own words.
              </p>
            )}

            <div className="grow" />
            <div className="foot">
              <button
                type="button"
                className="btn btn-ink"
                data-testid="check-draft"
                disabled={!draft.trim()}
                onClick={handleCheckDraft}
              >
                check draft
              </button>
              {talkFooter}
            </div>
          </>
        )}
      </section>
    );
  }

  // 3 · Coach
  if (step === 'coach') {
    const move = coach ? (MOVES[coach.move] ?? MOVES['name-weight']) : null;
    const showBeam = Boolean(coach) && isOpenedScenario(scenario, coach);
    const beamZone: BeamZone = coach?.zone ?? 'pity';
    const sourceCaption = coaching ? 'checking…' : coach?.source === 'live' ? 'cloud practice' : 'practice';

    return (
      <section className="screen practice" data-testid="screen-practice" data-step="coach" aria-label="practice coach">
        <div className="pr-top">
          <button type="button" className="back" data-testid="practice-back-scenario" onClick={() => setStep('scenario')}>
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
              open the bridge
            </button>
          </div>
        )}

        <div className={`pr-coach-draft${showBeam ? ' is-compact' : ''}`} aria-readonly="true">
          <InkText
            value={draft}
            onChange={() => {}}
            testId="practice-coach-draft"
            label="your draft"
            mark={coach?.highlight?.text ?? null}
          />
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
                <Mascot pose="tilt" className="pr-beam-mascot" />
                <Beam zone={beamZone} animate size="sm" />
              </div>
            )}

            {move && (
              <div className={`pr-move-stage${showBeam ? ' is-opened' : ''}`}>
                <div className="pr-move-card" data-testid="move-card">
                  <p className="pr-move-kicker">one move</p>
                  <h2 className="pr-move-title">{move.title}</h2>
                  <p className="pr-move-line">{move.line}</p>
                </div>
                {!showBeam && <Mascot pose="card" className="pr-card-mascot" />}
              </div>
            )}
          </>
        )}

        <div className="grow" />
        <div className="foot">
          <button
            type="button"
            className="btn btn-ink"
            data-testid="practice-try-reply"
            disabled={coaching}
            onClick={handleStartRetry}
          >
            try in your words
          </button>
          {talkFooter}
        </div>
      </section>
    );
  }

  // 4 · Retry
  const move = coach ? (MOVES[coach.move] ?? MOVES['name-weight']) : null;
  const showRetryBeam = isOpenedScenario(scenario, coach);

  return (
    <section className="screen practice" data-testid="screen-practice" data-step="retry" aria-label="in your words">
      <div className="pr-rw-head">
        <Mascot pose={nod ? 'nod' : 'ready'} className={`pr-rw-mascot${nod ? ' is-nodding' : ''}`} />
        <div className="pr-rw-titles">
          <h1 className="display">in your words</h1>
          {move && <p className="pr-rw-move">{move.title}</p>}
        </div>
      </div>

      {showRetryBeam && (
        <div className="pr-rw-beam">
          <Beam zone={retryZone ?? coach?.zone ?? 'pity'} animate size="sm" />
        </div>
      )}

      <div className="pr-rw-field">
        <InkText
          value={retryText}
          onChange={setRetryText}
          testId="rewrite-input"
          label="in your words"
          mark={coach?.highlight?.text ?? null}
          placeholder="try it in your own words"
        />
      </div>

      {retryPasted ? (
        <p className="pr-warn" role="alert">
          type your own words.
        </p>
      ) : (
        <p className="pr-nod-line" aria-live="polite">
          {nod && <span data-testid="nod">that&apos;s yours. nice.</span>}
        </p>
      )}

      <div className="grow" />
      <div className="foot">
        <div className="pr-retry-actions">
          <button type="button" className="btn btn-plain" data-testid="practice-retry-back" onClick={() => setStep('pick')}>
            back
          </button>
          <button
            type="button"
            className={`btn ${nod ? 'btn-hl' : 'btn-ink'}`}
            data-testid="practice-next"
            onClick={handleNextScenario}
          >
            next scenario
          </button>
        </div>
        {talkFooter}
      </div>
    </section>
  );
}
