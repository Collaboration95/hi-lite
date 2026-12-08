import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
} from 'react';
import { checkRewrite, classify, coachDraft, getFlags, looksPasted, practiceCoach } from '../engine';
import { resolvePracticeCheckin, resolvePracticeRetryFeedback } from '../feedbackState';
import { PRACTICE, type PracticeScenario } from '../practice';
import { MOVES } from '../moves';
import type { BeamZone, CoachResult } from '../types';
import Beam from '../components/Beam';
import InkText from '../components/InkText';
import Mascot from '../components/Mascot';
import CoachScreen from './CoachScreen';
import '../styles/practice.css';

type Step = 'pick' | 'scenario' | 'coach' | 'retry';

interface PracticeHistoryState {
  screen?: string;
  bridge?: boolean;
  privacy?: boolean;
  practiceStep?: Step;
  scenarioId?: string | null;
  practiceDepth?: number;
}

interface ScenarioCache {
  safetyReturned: boolean;
  draft: string;
  pasted: boolean;
  pastePrompt: boolean;
  coach: CoachResult | null;
  coachPlayed: boolean;
  coachDismissed: boolean;
  retryText: string;
  retryPasted: boolean;
  nod: boolean;
  retryZone: BeamZone | null;
  retryBridgeSuppressed: string | null;
}

interface PracticeSnapshot extends ScenarioCache {
  step: Step;
  scenarioIdx: number;
  depth: number;
}

function isPracticeStep(value: unknown): value is Step {
  return value === 'pick' || value === 'scenario' || value === 'coach' || value === 'retry';
}

function isPracticeStepState(state: unknown): state is PracticeHistoryState & { practiceStep: Step } {
  return Boolean(state && typeof state === 'object' && isPracticeStep((state as PracticeHistoryState).practiceStep));
}

// Persists across App.tsx unmounting PracticeScreen while CrisisBridge is open or during Back/Forward.
// Kept in memory only so practice text is never written to browser storage.
let savedPracticeState: PracticeSnapshot | null = null;
const savedScenarioCache = new Map<string, ScenarioCache>();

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
  const [initial] = useState<PracticeSnapshot | null>(() => {
    if (savedPracticeState) return savedPracticeState;
    const st = window.history.state as PracticeHistoryState | null;
    if (isPracticeStepState(st) && st.practiceStep !== 'pick' && st.scenarioId) {
      const idx = PRACTICE.findIndex((s) => s.id === st.scenarioId);
      const cached = idx >= 0 ? savedScenarioCache.get(PRACTICE[idx].id) : undefined;
      if (cached) {
        const nextStep: Step = st.practiceStep === 'coach' && !cached.coach ? 'scenario' : st.practiceStep;
        return {
          ...cached,
          step: nextStep,
          scenarioIdx: idx,
          depth: typeof st.practiceDepth === 'number' ? st.practiceDepth : 1,
          coachPlayed: nextStep === 'coach' && cached.coach !== null ? true : cached.coachPlayed,
        };
      }
    }
    return null;
  });
  const [step, setStep] = useState<Step>(() => initial?.step ?? 'pick');
  const [scenarioIdx, setScenarioIdx] = useState<number>(() => initial?.scenarioIdx ?? 0);
  const [safetyReturned, setSafetyReturned] = useState<boolean>(() => initial?.safetyReturned ?? false);
  const [draft, setDraft] = useState<string>(() => initial?.draft ?? '');
  const [pasted, setPasted] = useState<boolean>(() => initial?.pasted ?? false);
  const [pastePrompt, setPastePrompt] = useState<boolean>(() => initial?.pastePrompt ?? false);
  const [coach, setCoach] = useState<CoachResult | null>(() => initial?.coach ?? null);
  const [coachPlayed, setCoachPlayed] = useState<boolean>(() => initial?.coachPlayed ?? false);
  const [coachDismissed, setCoachDismissed] = useState<boolean>(() => initial?.coachDismissed ?? false);
  const [coachKbdFocus, setCoachKbdFocus] = useState(false);
  const checkKbdRef = useRef(false);
  const [retryText, setRetryText] = useState<string>(() => initial?.retryText ?? '');
  const [retryPasted, setRetryPasted] = useState<boolean>(() => initial?.retryPasted ?? false);
  const [nod, setNod] = useState<boolean>(() => initial?.nod ?? false);
  const [retryZone, setRetryZone] = useState<BeamZone | null>(() => initial?.retryZone ?? null);
  const [beamSettledZone, setBeamSettledZone] = useState<BeamZone | null>(() =>
    initial?.retryText.trim() && classify(initial.retryText).level === 'ambiguous' ? null : (initial?.retryZone ?? null),
  );

  const coachReq = useRef(0);
  const retryReq = useRef(0);
  const draftInputRef = useRef<HTMLTextAreaElement>(null);
  const stepRef = useRef(step);
  stepRef.current = step;
  const scenarioIdxRef = useRef(scenarioIdx);
  scenarioIdxRef.current = scenarioIdx;
  const safetyReturnedRef = useRef(safetyReturned);
  safetyReturnedRef.current = safetyReturned;
  const draftRef = useRef(draft);
  draftRef.current = draft;
  const pastedRef = useRef(pasted);
  pastedRef.current = pasted;
  const pastePromptRef = useRef(pastePrompt);
  pastePromptRef.current = pastePrompt;
  const coachRef = useRef(coach);
  coachRef.current = coach;
  const coachPlayedRef = useRef(coachPlayed);
  coachPlayedRef.current = coachPlayed;
  const coachDismissedRef = useRef(coachDismissed);
  coachDismissedRef.current = coachDismissed;
  const retryTextRef = useRef(retryText);
  retryTextRef.current = retryText;
  const retryPastedRef = useRef(retryPasted);
  retryPastedRef.current = retryPasted;
  const nodRef = useRef(nod);
  nodRef.current = nod;
  const retryZoneRef = useRef(retryZone);
  retryZoneRef.current = retryZone;
  const pastePendingRef = useRef(false);
  const pasteTimerRef = useRef<number | null>(null);
  const retryBridgeSuppressedRef = useRef<string | null>(initial?.retryBridgeSuppressed ?? null);
  const hasLoadedScenarioRef = useRef<boolean>(initial !== null && initial.step !== 'pick');
  const depthRef = useRef<number>(
    initial?.depth ??
      (isPracticeStepState(window.history.state) && typeof window.history.state.practiceDepth === 'number'
        ? window.history.state.practiceDepth
        : 0),
  );
  const bridgeReturnPoppedRef = useRef(false);

  const scenario = PRACTICE[scenarioIdx] ?? PRACTICE[0];
  const showRetryBeam = isOpenedScenario(scenario, coach);

  const clearPendingPaste = useCallback(() => {
    pastePendingRef.current = false;
    if (pasteTimerRef.current !== null) {
      window.clearTimeout(pasteTimerRef.current);
      pasteTimerRef.current = null;
    }
  }, []);

  const saveCurrentToCache = useCallback(() => {
    if (stepRef.current === 'pick') return;
    const current = PRACTICE[scenarioIdxRef.current];
    if (!current) return;
    savedScenarioCache.set(current.id, {
      safetyReturned: safetyReturnedRef.current,
      draft: draftRef.current,
      pasted: pastedRef.current,
      pastePrompt: pastePromptRef.current,
      coach: coachRef.current,
      coachPlayed: coachPlayedRef.current,
      coachDismissed: coachDismissedRef.current,
      retryText: retryTextRef.current,
      retryPasted: retryPastedRef.current,
      nod: nodRef.current,
      retryZone: retryZoneRef.current,
      retryBridgeSuppressed: retryBridgeSuppressedRef.current,
    });
  }, []);

  const pushPracticeStep = useCallback((nextStep: Step, scenarioId: string) => {
    const nextDepth = depthRef.current + 1;
    depthRef.current = nextDepth;
    window.history.pushState(
      {
        screen: 'practice',
        practiceStep: nextStep,
        scenarioId,
        practiceDepth: nextDepth,
      } satisfies PracticeHistoryState,
      '',
      window.location.href,
    );
  }, []);

  useEffect(() => {
    if (savedPracticeState !== null) {
      savedPracticeState = null;
    }
    // If CrisisBridge was closed via its back button (App.closeBridge replaceState), pop the extra
    // duplicate bridge entry so the active history entry returns to our practice step entry.
    if (
      !bridgeReturnPoppedRef.current &&
      initial !== null &&
      initial.step !== 'pick' &&
      initial.depth > 0 &&
      !isPracticeStepState(window.history.state)
    ) {
      bridgeReturnPoppedRef.current = true;
      window.history.back();
    }

    const applyPickState = () => {
      saveCurrentToCache();
      coachReq.current++;
      retryReq.current++;
      clearPendingPaste();
      savedPracticeState = null;
      hasLoadedScenarioRef.current = false;
      setCoachKbdFocus(false);
      setPastePrompt(false);
      setStep('pick');
    };

    const restoreStepForScenario = (targetIdx: number, nextStep: Exclude<Step, 'pick'>) => {
      clearPendingPaste();
      savedPracticeState = null;
      setCoachKbdFocus(false);

      const sameScenario = targetIdx === scenarioIdxRef.current && hasLoadedScenarioRef.current;
      let resolvedCoach = coachRef.current;

      if (!sameScenario) {
        coachReq.current++;
        retryReq.current++;
        saveCurrentToCache();
        const nextScenario = PRACTICE[targetIdx] ?? PRACTICE[0];
        const cached = savedScenarioCache.get(nextScenario.id);
        hasLoadedScenarioRef.current = true;
        setScenarioIdx(targetIdx);
        if (cached) {
          resolvedCoach = cached.coach;
          retryBridgeSuppressedRef.current = cached.retryBridgeSuppressed;
          setSafetyReturned(cached.safetyReturned);
          setDraft(cached.draft);
          setPasted(cached.pasted);
          setPastePrompt(cached.pastePrompt);
          setCoach(cached.coach);
          setCoachPlayed(nextStep === 'coach' && cached.coach !== null ? true : cached.coachPlayed);
          setCoachDismissed(cached.coachDismissed);
          setRetryText(cached.retryText);
          setRetryPasted(cached.retryPasted);
          setNod(cached.nod);
          setRetryZone(cached.retryZone);
          setBeamSettledZone(
            cached.retryText.trim() && classify(cached.retryText).level === 'ambiguous' ? null : cached.retryZone,
          );
        } else {
          resolvedCoach = null;
          retryBridgeSuppressedRef.current = null;
          setSafetyReturned(false);
          setDraft('');
          setPasted(false);
          setPastePrompt(false);
          setCoach(null);
          setCoachPlayed(false);
          setCoachDismissed(false);
          setRetryText('');
          setRetryPasted(false);
          setNod(false);
          setRetryZone(null);
          setBeamSettledZone(null);
        }
      } else {
        if (nextStep !== 'coach') {
          coachReq.current++;
        }
        if (nextStep !== 'retry') {
          retryReq.current++;
        }
        if (nextStep === 'coach' && resolvedCoach !== null) {
          setCoachPlayed(true);
        }
      }

      if (nextStep === 'coach' && !resolvedCoach) {
        setStep('scenario');
        return;
      }
      setStep(nextStep);
    };

    const onPopState = (e: PopStateEvent) => {
      const st = e.state as PracticeHistoryState | null;
      if (!st) return;

      // Let App handle bridge/privacy overlays or navigating away from practice.
      if (st.bridge || st.privacy) return;
      if (st.screen && st.screen !== 'practice') return;

      if (isPracticeStep(st.practiceStep)) {
        const nextStep = st.practiceStep;
        depthRef.current = typeof st.practiceDepth === 'number' ? st.practiceDepth : nextStep === 'pick' ? 0 : 1;
        if (nextStep === 'pick') {
          applyPickState();
          return;
        }
        const targetIdx = st.scenarioId ? PRACTICE.findIndex((s) => s.id === st.scenarioId) : -1;
        const resolvedIdx = targetIdx >= 0 ? targetIdx : scenarioIdxRef.current;
        restoreStepForScenario(resolvedIdx, nextStep);
        return;
      }

      // App's base practice entry (no practiceStep) corresponds to the scenario list.
      if (st.screen === 'practice') {
        depthRef.current = 0;
        if (stepRef.current !== 'pick') {
          applyPickState();
        }
      }
    };

    window.addEventListener('popstate', onPopState);
    return () => {
      saveCurrentToCache();
      window.removeEventListener('popstate', onPopState);
      coachReq.current++;
      retryReq.current++;
      if (pasteTimerRef.current !== null) {
        window.clearTimeout(pasteTimerRef.current);
        pasteTimerRef.current = null;
      }
    };
  }, [initial, clearPendingPaste, saveCurrentToCache]);

  const saveSnapshot = useCallback(
    (overrides?: Partial<PracticeSnapshot>) => {
      const nextStep = overrides?.step ?? step;
      const nextCoach = overrides && 'coach' in overrides ? (overrides.coach ?? null) : coach;
      // If leaving while practiceCoach is still pending, return to the draft so CoachScreen never hangs.
      const resolvedStep: Step = nextStep === 'coach' && !nextCoach ? 'scenario' : nextStep;
      savedPracticeState = {
        step: resolvedStep,
        scenarioIdx: overrides?.scenarioIdx ?? scenarioIdx,
        depth: overrides?.depth ?? depthRef.current,
        safetyReturned: overrides?.safetyReturned ?? safetyReturned,
        draft: overrides?.draft ?? draft,
        pasted: overrides?.pasted ?? pasted,
        pastePrompt: overrides?.pastePrompt ?? pastePrompt,
        coach: resolvedStep === 'coach' || resolvedStep === 'retry' ? nextCoach : null,
        coachPlayed: resolvedStep === 'coach' ? true : (overrides?.coachPlayed ?? coachPlayed),
        coachDismissed: overrides?.coachDismissed ?? coachDismissed,
        retryText: overrides?.retryText ?? retryText,
        retryPasted: overrides?.retryPasted ?? retryPasted,
        nod: overrides?.nod ?? nod,
        retryZone: overrides?.retryZone ?? retryZone,
        retryBridgeSuppressed:
          overrides && 'retryBridgeSuppressed' in overrides
            ? (overrides.retryBridgeSuppressed ?? null)
            : retryBridgeSuppressedRef.current,
      };
    },
    [
      step,
      scenarioIdx,
      safetyReturned,
      draft,
      pasted,
      pastePrompt,
      coach,
      coachPlayed,
      coachDismissed,
      retryText,
      retryPasted,
      nod,
      retryZone,
    ],
  );

  const openBridgeWithSnapshot = useCallback(
    (overrides?: Partial<PracticeSnapshot>) => {
      clearPendingPaste();
      saveSnapshot(overrides);
      onBridge();
    },
    [saveSnapshot, onBridge],
  );

  const handleTalk = useCallback(() => {
    clearPendingPaste();
    if (step !== 'pick') {
      saveSnapshot();
    } else {
      savedPracticeState = null;
    }
    onTalk();
  }, [step, saveSnapshot, onTalk]);

  const handleBackFromPractice = () => {
    clearPendingPaste();
    savedPracticeState = null;
    depthRef.current = 0;
    onBack();
  };

  const handleBackToPick = () => {
    saveCurrentToCache();
    coachReq.current++;
    retryReq.current++;
    clearPendingPaste();
    savedPracticeState = null;
    hasLoadedScenarioRef.current = false;
    retryBridgeSuppressedRef.current = null;
    depthRef.current = 0;
    setSafetyReturned(false);
    setPastePrompt(false);
    setStep('pick');
  };

  const handleStepBack = () => {
    if (depthRef.current > 0) {
      window.history.back();
      return;
    }
    handleBackToPick();
  };

  const handleAllChats = () => {
    if (depthRef.current > 0) {
      window.history.go(-depthRef.current);
      return;
    }
    handleBackToPick();
  };

  const openScenario = (index: number) => {
    saveCurrentToCache();
    coachReq.current++;
    retryReq.current++;
    clearPendingPaste();
    savedPracticeState = null;
    retryBridgeSuppressedRef.current = null;
    const nextScenario = PRACTICE[index] ?? PRACTICE[0];
    savedScenarioCache.delete(nextScenario.id);
    hasLoadedScenarioRef.current = true;
    pushPracticeStep('scenario', nextScenario.id);
    setScenarioIdx(index);
    setSafetyReturned(false);
    setDraft('');
    setPasted(false);
    setPastePrompt(false);
    setCoach(null);
    setCoachPlayed(false);
    setCoachDismissed(false);
    setCoachKbdFocus(false);
    setRetryText('');
    setRetryPasted(false);
    setNod(false);
    setRetryZone(null);
    setBeamSettledZone(null);
    setStep('scenario');
  };

  const handleOpenSafetyBridge = () => {
    setSafetyReturned(true);
    openBridgeWithSnapshot({ step: 'scenario', safetyReturned: true });
  };

  const evaluatePastedDraft = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) {
      setPastePrompt(false);
      return;
    }
    const safety = classify(trimmed);
    if (safety.level === 'clear') {
      setPasted(false);
      setPastePrompt(false);
      openBridgeWithSnapshot({ draft: text, pasted: false, pastePrompt: false });
      return;
    }
    setPasted(false);
    setPastePrompt(true);
  };

  const handleDraftPaste = (e: ClipboardEvent<HTMLDivElement>) => {
    const clip = e.clipboardData?.getData('text') ?? '';
    pastePendingRef.current = true;
    if (pasteTimerRef.current !== null) {
      window.clearTimeout(pasteTimerRef.current);
    }
    pasteTimerRef.current = window.setTimeout(() => {
      pasteTimerRef.current = null;
      if (!pastePendingRef.current) return;
      pastePendingRef.current = false;
      const landed = draftInputRef.current?.value ?? draftRef.current;
      const textToCheck = landed.trim() ? landed : clip;
      if (!textToCheck.trim()) return;
      evaluatePastedDraft(textToCheck);
    }, 0);
  };

  const handleUseFictionalPaste = () => {
    setPastePrompt(false);
  };

  const handleClearPaste = () => {
    clearPendingPaste();
    setDraft('');
    setPasted(false);
    setPastePrompt(false);
    draftInputRef.current?.focus();
  };

  const handleCheckDraft = (e?: ReactMouseEvent<HTMLButtonElement>) => {
    const byKeyboard = Boolean((e && e.detail === 0) || checkKbdRef.current);
    checkKbdRef.current = false;
    if (pastePrompt) return;
    const trimmed = draft.trim();
    if (!trimmed) return;

    const safety = classify(trimmed);
    if (safety.level === 'clear') {
      openBridgeWithSnapshot();
      return;
    }
    if (looksPasted(trimmed)) {
      setPasted(true);
      return;
    }

    setPasted(false);
    setPastePrompt(false);
    setCoach(null);
    setCoachPlayed(false);
    setCoachDismissed(false);
    setCoachKbdFocus(byKeyboard);
    pushPracticeStep('coach', scenario.id);
    setStep('coach');

    const reqId = ++coachReq.current;
    const request = getFlags().demo
      ? coachDraft(scenario.situation, draft).then((res) => ({ ...res, source: 'demo' as const }))
      : practiceCoach(scenario.id, draft);

    void request
      .then((res) => {
        if (reqId !== coachReq.current) return;
        setCoach(res);
      })
      .catch(() => {
        if (reqId !== coachReq.current) return;
        const fallbackMove = scenario.targetMoves[0] ?? 'name-weight';
        setCoach({
          highlight: null,
          sigh: null,
          move: fallbackMove,
          zone: null,
          source: 'demo',
        });
      });
  };

  const handleCoachPlayed = useCallback(() => setCoachPlayed(true), []);
  const handleDismissMove = useCallback(() => setCoachDismissed(true), []);

  const handleStartRetry = (e?: ReactMouseEvent<HTMLButtonElement>) => {
    if (e && e.detail > 1) return;
    retryReq.current++;
    retryBridgeSuppressedRef.current = null;
    const initialZone: BeamZone | null =
      draft.trim() && classify(draft).level === 'ambiguous' ? null : (coach ? coach.zone : null);
    setCoachPlayed(true);
    setRetryText(draft);
    setRetryPasted(false);
    setNod(false);
    setRetryZone(initialZone);
    setBeamSettledZone(initialZone);
    pushPracticeStep('retry', scenario.id);
    setStep('retry');
  };

  const handleNextScenario = () => {
    openScenario((scenarioIdx + 1) % PRACTICE.length);
  };

  useEffect(() => {
    if (step !== 'retry') return;
    const trimmed = retryText.trim();
    if (trimmed !== retryBridgeSuppressedRef.current) {
      retryBridgeSuppressedRef.current = null;
    }
    if (!trimmed) {
      retryReq.current++;
      setNod(false);
      setRetryPasted(false);
      setRetryZone(coach ? coach.zone : null);
      return;
    }
    if (classify(trimmed).level === 'ambiguous') {
      retryReq.current++;
      setNod(false);
      setRetryPasted(false);
      if (showRetryBeam) {
        setRetryZone(null);
      }
      setBeamSettledZone(null);
      return;
    }
    if (trimmed === draft.trim()) {
      retryReq.current++;
      setNod(false);
      setRetryPasted(false);
      setRetryZone(coach ? coach.zone : null);
      return;
    }

    const reqId = ++retryReq.current;
    const timer = window.setTimeout(() => {
      const safety = classify(trimmed);
      if (safety.level === 'clear') {
        if (retryBridgeSuppressedRef.current === trimmed) return;
        retryBridgeSuppressedRef.current = trimmed;
        openBridgeWithSnapshot({ retryBridgeSuppressed: trimmed });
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
        const safe = safety.level === 'none';
        setNod(safe && res.nod);
        if (showRetryBeam) {
          setRetryZone(safe ? res.zone : null);
        }
      });
    }, 450);

    return () => window.clearTimeout(timer);
  }, [step, retryText, draft, scenario.situation, showRetryBeam, coach?.zone, openBridgeWithSnapshot]);

  const talkFooter = (
    <button type="button" className="talk-now pr-talk-now" data-testid="talk-now" onClick={handleTalk}>
      talk to a person now
    </button>
  );

  // 1 · Pick a fictional chat
  if (step === 'pick') {
    return (
      <section className="screen practice" data-testid="screen-practice" data-step="pick" aria-label="practice">
        <div className="pr-top">
          <button type="button" className="back" data-testid="practice-back" onClick={handleBackFromPractice}>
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
        <div className="foot pr-pick-foot">
          <a
            href="/card.html"
            target="_blank"
            rel="noopener noreferrer"
            className="link pr-table-game"
            data-testid="practice-table-game"
          >
            printable table game
          </a>
          {talkFooter}
        </div>
      </section>
    );
  }

  // 2 · Scenario (normal draft OR safety drill)
  if (step === 'scenario') {
    const safety = isSafetyDrill(scenario);
    const draftCheckin = resolvePracticeCheckin(draft);
    return (
      <section
        className="screen practice"
        data-testid="screen-practice"
        data-step={safety ? (safetyReturned ? 'safety-drill-done' : 'safety-drill') : 'scenario'}
        aria-label={scenario.title}
      >
        <div className="pr-top">
          <button type="button" className="back" data-testid="practice-back-pick" onClick={handleStepBack}>
            <BackChevron />
            back
          </button>
          <span className="pr-ctx">{scenario.title}</span>
          <button type="button" className="pr-all-chats" data-testid="practice-all-chats" onClick={handleAllChats}>
            all chats
          </button>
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
              <p
                className={`pr-safety-line${safetyReturned ? ' is-returned' : ''}`}
                data-testid={safetyReturned ? 'practice-safety-done' : 'practice-safety-prompt'}
              >
                {safetyReturned ? 'good call. bring in a person, together.' : 'this one needs a person.'}
              </p>
              {safetyReturned && (
                <p className="pr-safety-debrief" data-testid="practice-safety-debrief">
                  debrief: which trusted adult would you bring in, and why not promise to keep it secret?
                </p>
              )}
            </div>

            <div className="pr-cta-block">
              {safetyReturned ? (
                <button
                  type="button"
                  className="btn btn-ink"
                  data-testid="practice-next"
                  onClick={handleNextScenario}
                >
                  next chat
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-ink"
                  data-testid="practice-open-bridge"
                  onClick={handleOpenSafetyBridge}
                >
                  see the safety steps
                </button>
              )}
            </div>

            <div className="grow" />
            <div className="foot">{talkFooter}</div>
          </>
        ) : (
          <>
            <div className="pr-draft-head">
              <h2 className="pr-draft-label">write a fictional reply</h2>
              <Mascot pose={draftCheckin.show ? 'calm' : 'ready'} className="pr-draft-mascot" />
            </div>

            {draftCheckin.show && (
              <div
                className="draft-checkin pr-checkin"
                role="status"
                data-testid="practice-draft-checkin"
                data-kind={draftCheckin.kind ?? undefined}
              >
                <p className="draft-checkin-text">{draftCheckin.line}</p>
                <button
                  type="button"
                  className="draft-help-btn"
                  data-testid="practice-draft-checkin-talk"
                  onClick={handleTalk}
                >
                  talk to a person
                </button>
              </div>
            )}

            <div className="pr-draft-field" onPaste={handleDraftPaste}>
              <InkText
                ref={draftInputRef}
                value={draft}
                onChange={(v) => {
                  setDraft(v);
                  if (pasted) setPasted(false);
                  if (pastePendingRef.current) {
                    clearPendingPaste();
                    evaluatePastedDraft(v);
                  } else if (!v.trim()) {
                    setPastePrompt(false);
                  }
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
                  clearPendingPaste();
                  setDraft(scenario.awkwardDraft);
                  setPasted(false);
                  setPastePrompt(false);
                }}
              >
                try the awkward one
              </button>
            </div>

            {pastePrompt && (
              <div
                className="pr-paste-prompt"
                role="region"
                aria-live="polite"
                aria-label="paste check"
                data-testid="practice-paste-prompt"
              >
                <p className="pr-paste-question">is this your made-up reply?</p>
                <div className="pr-paste-actions">
                  <button
                    type="button"
                    className="btn btn-plain pr-paste-btn"
                    data-testid="practice-paste-use"
                    onClick={handleUseFictionalPaste}
                  >
                    use my fictional reply
                  </button>
                  <button
                    type="button"
                    className="btn btn-plain pr-paste-btn"
                    data-testid="practice-paste-clear"
                    onClick={handleClearPaste}
                  >
                    clear it
                  </button>
                </div>
              </div>
            )}

            {pasted && !pastePrompt && (
              <p className="pr-warn" role="alert" data-testid="practice-pasted-warn">
                their text stays out. type yours.
              </p>
            )}

            <div className="pr-cta-block">
              <p className="pr-cloud-note" data-testid="practice-cloud-note">
                {getFlags().demo
                  ? 'scripted practice · use made-up details.'
                  : 'cloud practice · use made-up details.'}
              </p>
              <button
                type="button"
                className="btn btn-ink"
                data-testid="check-draft"
                disabled={!draft.trim() || pasted || pastePrompt}
                onPointerDown={() => {
                  checkKbdRef.current = false;
                }}
                onBlur={() => {
                  checkKbdRef.current = false;
                }}
                onKeyDown={(e: ReactKeyboardEvent<HTMLButtonElement>) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    checkKbdRef.current = true;
                  }
                }}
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

  // 3 · Coach result (real CoachScreen for full sigh → squeak → move card / Balance Beam animation)
  if (step === 'coach') {
    const caption =
      coach === null
        ? 'checking practice draft…'
        : coach.source === 'live'
          ? 'AI practice feedback'
          : 'scripted practice';
    return (
      <div className="pr-coach-shell" data-testid="screen-practice" data-step="coach">
        <div className="pr-coach-top-wrap">
          <div className="pr-top pr-coach-top">
            <button type="button" className="back" data-testid="practice-coach-back" onClick={handleStepBack}>
              <BackChevron />
              back
            </button>
            <span className="pr-ctx-wrap">
              <span className="pr-ctx">{scenario.title}</span>
              <span className="pr-pill" data-testid="practice-fictional-pill">
                fictional
              </span>
            </span>
            <button type="button" className="pr-all-chats" data-testid="practice-all-chats" onClick={handleAllChats}>
              all chats
            </button>
          </div>
        </div>
        <CoachScreen
          situation={scenario.situation}
          draft={draft}
          coach={coach}
          checkin={classify(draft).level !== 'none'}
          played={coachPlayed}
          dismissed={coachDismissed}
          keyboardFocus={coachKbdFocus}
          onPlayed={handleCoachPlayed}
          onDismiss={handleDismissMove}
          onWrite={handleStartRetry}
          onTalk={handleTalk}
          caption={caption}
        />
      </div>
    );
  }

  // 4 · Retry ("in your words")
  const move = coach ? (MOVES[coach.move] ?? MOVES['name-weight']) : null;
  const retryCheckin = resolvePracticeCheckin(retryText);
  const retryFeedback = resolvePracticeRetryFeedback({
    text: retryText,
    showBeam: showRetryBeam,
    nod,
    retryZone,
    beamSettledZone,
  });
  const isRetryAmbiguous = retryFeedback.isAmbiguous;
  const showRetryNod = retryFeedback.showApproval;
  const retryMark =
    coach?.highlight?.text && retryText.toLowerCase().includes(coach.highlight.text.toLowerCase())
      ? coach.highlight.text
      : coach?.extra?.text && retryText.toLowerCase().includes(coach.extra.text.toLowerCase())
        ? coach.extra.text
        : null;
  const nodCopy = showRetryBeam ? 'you left the choice with them' : "that's all you";

  return (
    <section
      className={`screen practice${showRetryBeam ? ' pr-retry-beam' : ' pr-retry-heavy'}`}
      data-testid="screen-practice"
      data-step="retry"
      aria-label="in your words"
    >
      <div className="pr-top">
        <button type="button" className="back" data-testid="practice-retry-back" onClick={handleStepBack}>
          <BackChevron />
          back
        </button>
        <span className="pr-ctx-wrap">
          <span className="pr-ctx">{scenario.title}</span>
          <span className="pr-pill" data-testid="practice-fictional-pill">
            fictional
          </span>
        </span>
        <button type="button" className="pr-all-chats" data-testid="practice-all-chats" onClick={handleAllChats}>
          all chats
        </button>
      </div>

      {showRetryBeam ? (
        <div className="pr-rw-beam-head">
          <div className="pr-rw-beam">
            <Beam
              zone={retryFeedback.beamZone}
              animate
              size="sm"
              nib
              calm={isRetryAmbiguous}
              onSettledZone={setBeamSettledZone}
            />
          </div>
          <div className="pr-rw-titles">
            <h1 className="display">in your words</h1>
            {!coachDismissed && !isRetryAmbiguous && move && <p className="pr-rw-move">{move.title}</p>}
            {!coachDismissed && !isRetryAmbiguous && move && <p className="pr-rw-move-line">{move.line}</p>}
          </div>
        </div>
      ) : (
        <div className="pr-rw-head">
          <Mascot
            pose={isRetryAmbiguous ? 'calm' : showRetryNod ? 'nod' : 'ready'}
            className={`pr-rw-mascot${showRetryNod ? ' is-nodding' : ''}`}
          />
          <div className="pr-rw-titles">
            <h1 className="display">in your words</h1>
            {!coachDismissed && !isRetryAmbiguous && move && <p className="pr-rw-move">{move.title}</p>}
            {!coachDismissed && !isRetryAmbiguous && move && <p className="pr-rw-move-line">{move.line}</p>}
          </div>
        </div>
      )}

      <div className="pr-rw-editor-wrap">
        {retryCheckin.show && (
          <div
            className="draft-checkin pr-checkin"
            role="status"
            data-testid="practice-retry-checkin"
            data-kind={retryCheckin.kind ?? undefined}
          >
            <p className="draft-checkin-text">{retryCheckin.line}</p>
            <button
              type="button"
              className="draft-help-btn"
              data-testid="practice-retry-checkin-talk"
              onClick={handleTalk}
            >
              talk to a person
            </button>
          </div>
        )}
        <p className="pr-field-label">your reply</p>
        <div className="pr-rw-field">
          <InkText
            value={retryText}
            onChange={setRetryText}
            testId="rewrite-input"
            label="your reply"
            mark={coachDismissed || isRetryAmbiguous ? null : retryMark}
            placeholder="type your reply"
          />
        </div>
        {retryPasted && (
          <p className="pr-warn" role="alert" data-testid="practice-retry-pasted-warn">
            their text stays out. type yours.
          </p>
        )}
      </div>

      {!retryPasted && (
        <p className={`pr-nod-line${showRetryNod ? ' is-shown' : ''}`} aria-live="polite">
          {showRetryNod && <span data-testid="nod">{nodCopy}</span>}
        </p>
      )}

      <div className="pr-cta-block pr-retry-cta">
        <button
          type="button"
          className={`btn ${retryFeedback.nextButtonClass}`}
          data-testid="practice-next"
          onClick={handleNextScenario}
        >
          next chat
        </button>
      </div>

      <div className="grow" />
      <div className="foot">{talkFooter}</div>
    </section>
  );
}
