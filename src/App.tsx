import { useCallback, useEffect, useRef, useState } from 'react';
import { checkRewrite, classify, coachDraft, getFlags, logCopy, looksPasted, shouldOpenClearRiskBridge } from './engine';
import { DEMO, DEMO_OPENED } from './moves';
import { pop, stopAllSounds } from './sound';
import {
  demoFor,
  normalizeHistoryFocusTarget,
  resolveStartStateWithHistory,
  SCREENS,
  type HistoryFocusTarget,
  type HistoryState,
} from './startState';
import type { BeamZone, CoachResult, Screen, SituationId } from './types';
import CrisisBridge from './components/CrisisBridge';
import DemoTag from './components/DemoTag';
import PhoneFrame from './components/PhoneFrame';
import PrivacySheet from './components/PrivacySheet';
import CoachScreen from './screens/CoachScreen';
import DraftScreen from './screens/DraftScreen';
import LockScreen from './screens/LockScreen';
import PracticeScreen from './screens/PracticeScreen';
import RewriteScreen from './screens/RewriteScreen';
import SentScreen from './screens/SentScreen';
import SituationScreen from './screens/SituationScreen';

// Defense-in-depth guard: hostile or dismissive text must never trigger Nib's nod or a happy friend reply.
const HOSTILE_PATTERNS: RegExp[] = [
  /\b(?:don['’]?t|do not|dont|dun|never|stop)\s+(?:call|text|message|msg|dm|contact|talk to|bother|annoy)\s+me\b/i,
  /\bleave me alone\b/i,
  /\bwhy are you like this\b/i,
  /\b(?:shut up|go away|get lost|f+u+c+k\s*off|piss off|screw you|i hate you)\b/i,
  /\b(?:you['’]?re|you are|ur)\s+(?:so\s+)?(?:annoying|pathetic|useless|dramatic|selfish|toxic|crazy|attention[- ]seeking)\b/i,
  /\b(?:stop|quit)\s+(?:whining|complaining|crying|being dramatic|bothering me)\b/i,
  /\bnot my problem\b/i,
  /\bi\s+(?:don['’]?t|do not|dont|dun)\s+care\b/i,
  /\bblock(?:ing)?\s+you\b/i,
];

function isHostileDraft(text: string): boolean {
  return HOSTILE_PATTERNS.some((p) => p.test(text));
}

function startState() {
  const raw = typeof window !== 'undefined' ? window.history.state : null;
  return resolveStartStateWithHistory(window.location.search, raw, getFlags());
}

interface RewriteVerdict {
  text: string;
  nod: boolean;
  zone: BeamZone | null;
}

interface FocusMemory {
  el: HTMLElement | null;
  testId: string | null;
  ariaLabel: string | null;
  selectionStart: number | null;
  selectionEnd: number | null;
  selectionDirection: 'forward' | 'backward' | 'none' | null;
}

function toHistoryFocusTarget(mem: FocusMemory | null): HistoryFocusTarget | null {
  if (!mem) return null;
  return normalizeHistoryFocusTarget({ testId: mem.testId, ariaLabel: mem.ariaLabel });
}

function fromHistoryFocusTarget(raw: unknown): FocusMemory | null {
  const target = normalizeHistoryFocusTarget(raw);
  if (!target) return null;
  return {
    el: null,
    testId: target.testId,
    ariaLabel: target.ariaLabel,
    selectionStart: null,
    selectionEnd: null,
    selectionDirection: null,
  };
}

function captureFocus(): FocusMemory | null {
  const active = document.activeElement;
  if (!(active instanceof HTMLElement) || active === document.body) return null;
  const isText = active instanceof HTMLTextAreaElement || active instanceof HTMLInputElement;
  return {
    el: active,
    testId: active.getAttribute('data-testid'),
    ariaLabel: active.getAttribute('aria-label'),
    selectionStart: isText ? active.selectionStart : null,
    selectionEnd: isText ? active.selectionEnd : null,
    selectionDirection: isText ? active.selectionDirection : null,
  };
}

function restoreFocus(mem: FocusMemory | null) {
  if (!mem) return;
  let target: HTMLElement | null = null;
  if (mem.el?.isConnected) {
    target = mem.el;
  } else if (mem.testId) {
    target = document.querySelector<HTMLElement>(`[data-testid="${CSS.escape(mem.testId)}"]`);
  } else if (mem.ariaLabel) {
    target = document.querySelector<HTMLElement>(`[aria-label="${CSS.escape(mem.ariaLabel)}"]`);
  }
  if (!target) return;
  target.focus({ preventScroll: true });
  if (
    (target instanceof HTMLTextAreaElement || target instanceof HTMLInputElement) &&
    mem.selectionStart !== null &&
    mem.selectionEnd !== null
  ) {
    try {
      target.setSelectionRange(mem.selectionStart, mem.selectionEnd, mem.selectionDirection ?? undefined);
    } catch {
      // ignore if element does not support selection range
    }
  }
}

export default function App() {
  const [init] = useState(startState);
  const { flags } = init;
  const [screen, setScreen] = useState<Screen>(init.screen);
  const [situation, setSituation] = useState<SituationId | null>(init.situation);
  const [draft, setDraft] = useState(init.draft);
  const [pasted, setPasted] = useState(false);
  const [checkin, setCheckin] = useState(false);
  const [coach, setCoach] = useState<CoachResult | null>(null);
  const [played, setPlayed] = useState(false);
  const [dismissedDraft, setDismissedDraft] = useState<string | null>(null);
  const [rewrite, setRewrite] = useState(init.rewrite);
  const [rewriteVerdict, setRewriteVerdict] = useState<RewriteVerdict | null>(null);
  const [demoHoldZone, setDemoHoldZone] = useState<BeamZone | null>(null);
  const [sentText, setSentText] = useState(init.sentText);
  const [sentNod, setSentNod] = useState(init.sentNod);
  const [demoSent, setDemoSent] = useState(false);
  const [bridge, setBridge] = useState(init.bridge);
  const [bridgeReturn, setBridgeReturn] = useState(false);
  const [privacy, setPrivacy] = useState(init.privacy);
  const [demoTyping, setDemoTyping] = useState(false);
  const [coachKbdFocus, setCoachKbdFocus] = useState(false);

  const coachReq = useRef(0);
  const typing = useRef(0);
  const typingTimer = useRef<number | null>(null);
  const copyTimer = useRef<number | null>(null);
  const copyInFlightRef = useRef(false);
  const lastCopyRef = useRef<{ text: string; at: number } | null>(null);
  const flowIdRef = useRef(init.flowId);
  const rewriteDirty = useRef(false);
  const bridgeSeenText = useRef<string | null>(null);
  const screenRef = useRef(screen);
  screenRef.current = screen;
  const bridgeRef = useRef(bridge);
  bridgeRef.current = bridge;
  const privacyRef = useRef(privacy);
  privacyRef.current = privacy;
  const coachRef = useRef(coach);
  coachRef.current = coach;
  const historyIdxRef = useRef(init.historyIdx);
  const draftRef = useRef(draft);
  draftRef.current = draft;
  const rewriteRef = useRef(rewrite);
  rewriteRef.current = rewrite;
  const sentTextRef = useRef(sentText);
  sentTextRef.current = sentText;
  const rewriteVerdictRef = useRef(rewriteVerdict);
  rewriteVerdictRef.current = rewriteVerdict;
  const bridgeOpener = useRef<FocusMemory | null>(fromHistoryFocusTarget(init.bridgeOpener));
  const wasBridgeOpen = useRef(init.bridge);
  const privacyOpener = useRef<FocusMemory | null>(fromHistoryFocusTarget(init.privacyOpener));
  const wasPrivacyOpen = useRef(init.privacy);

  const stopDemoTyping = useCallback(() => {
    typing.current++;
    if (typingTimer.current !== null) {
      window.clearTimeout(typingTimer.current);
      typingTimer.current = null;
    }
    setDemoTyping(false);
  }, []);

  const clearCopyTimer = useCallback(() => {
    if (copyTimer.current !== null) {
      window.clearTimeout(copyTimer.current);
      copyTimer.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      if (typingTimer.current !== null) window.clearTimeout(typingTimer.current);
      if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
    };
  }, []);

  // Seed initial history entry (preserving URL flags) and handle Browser Back in-app.
  useEffect(() => {
    const initial: HistoryState = {
      screen: init.screen,
      bridge: init.bridge,
      privacy: init.privacy,
      idx: init.historyIdx,
      flowId: flowIdRef.current,
      bridgeOpener: init.bridge ? init.bridgeOpener : null,
      privacyOpener: init.privacy ? init.privacyOpener : null,
    };
    window.history.replaceState(initial, '', window.location.href);

    const onPopState = (e: PopStateEvent) => {
      stopDemoTyping();
      clearCopyTimer();
      const st = e.state as HistoryState | null;
      if (st && SCREENS.includes(st.screen)) {
        const nextIdx = typeof st.idx === 'number' ? st.idx : 0;
        const goingBack = nextIdx < historyIdxRef.current;
        historyIdxRef.current = nextIdx;
        const entry: Screen = flags.demo ? 'lock' : 'situation';
        const staleFlow = typeof st.flowId === 'number' && st.flowId !== flowIdRef.current;
        if (staleFlow) {
          setCoachKbdFocus(false);
          setBridge(false);
          setPrivacy(false);
          setScreen(entry);
          window.history.replaceState(
            { screen: entry, bridge: false, privacy: false, idx: nextIdx, flowId: flowIdRef.current } satisfies HistoryState,
            '',
            window.location.href,
          );
          return;
        }
        const nextBridge = Boolean(st.bridge);
        const nextPrivacy = Boolean(st.privacy);
        const nextScreen: Screen = st.screen === 'sent' && !sentTextRef.current.trim() ? entry : st.screen;
        if (
          goingBack &&
          nextIdx > 0 &&
          nextScreen === screenRef.current &&
          nextBridge === bridgeRef.current &&
          nextPrivacy === privacyRef.current
        ) {
          window.history.back();
          return;
        }
        if (nextBridge) {
          const replayedBridgeOpener =
            fromHistoryFocusTarget(st.bridgeOpener) ??
            (nextPrivacy ? fromHistoryFocusTarget({ testId: 'talk-now', ariaLabel: null }) : null);
          if (replayedBridgeOpener) {
            bridgeOpener.current = replayedBridgeOpener;
          }
        }
        if (nextPrivacy) {
          const replayedPrivacyOpener = fromHistoryFocusTarget(st.privacyOpener);
          if (replayedPrivacyOpener) {
            privacyOpener.current = replayedPrivacyOpener;
          }
        }
        setCoachKbdFocus(false);
        setBridgeReturn(bridgeRef.current && !nextBridge);
        setBridge(nextBridge);
        setPrivacy(nextPrivacy);
        setScreen(nextScreen);
        if (nextScreen !== st.screen) {
          window.history.replaceState(
            {
              screen: nextScreen,
              bridge: nextBridge,
              privacy: nextPrivacy,
              idx: nextIdx,
              flowId: flowIdRef.current,
              bridgeOpener: nextBridge ? toHistoryFocusTarget(bridgeOpener.current) : null,
              privacyOpener: nextPrivacy ? toHistoryFocusTarget(privacyOpener.current) : null,
            } satisfies HistoryState,
            '',
            window.location.href,
          );
        }
        return;
      }
      if (bridgeRef.current) {
        setBridgeReturn(true);
        setBridge(false);
      } else if (privacyRef.current) {
        setBridgeReturn(false);
        setPrivacy(false);
      }
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [
    init.screen,
    init.bridge,
    init.privacy,
    init.historyIdx,
    init.bridgeOpener,
    init.privacyOpener,
    flags.demo,
    stopDemoTyping,
    clearCopyTimer,
  ]);

  // Crisis bridge is still and silent — no animation, no sound.
  // Remember what opened it (including textarea caret) so focus returns there when it closes.
  const openBridge = useCallback(() => {
    stopAllSounds();
    stopDemoTyping();
    clearCopyTimer();
    const opener = captureFocus();
    const openerTarget =
      toHistoryFocusTarget(opener) ?? (privacyRef.current ? { testId: 'talk-now', ariaLabel: null } : null);
    bridgeOpener.current = opener ?? fromHistoryFocusTarget(openerTarget);
    if (!bridgeRef.current) {
      const nextIdx = ++historyIdxRef.current;
      window.history.pushState(
        {
          screen: screenRef.current,
          bridge: true,
          privacy: privacyRef.current,
          idx: nextIdx,
          flowId: flowIdRef.current,
          bridgeOpener: openerTarget,
          privacyOpener: privacyRef.current ? toHistoryFocusTarget(privacyOpener.current) : null,
        } satisfies HistoryState,
        '',
        window.location.href,
      );
    }
    setBridgeReturn(false);
    setBridge(true);
  }, [stopDemoTyping, clearCopyTimer]);

  const closeBridge = useCallback(() => {
    setBridgeReturn(true);
    const st = window.history.state as HistoryState | null;
    const nextPrivacy = privacyRef.current || Boolean(st?.privacy);
    if (!bridgeOpener.current) {
      bridgeOpener.current =
        fromHistoryFocusTarget(st?.bridgeOpener) ??
        (nextPrivacy ? fromHistoryFocusTarget({ testId: 'talk-now', ariaLabel: null }) : null);
    }
    if (nextPrivacy && !privacyOpener.current && st?.privacyOpener) {
      privacyOpener.current = fromHistoryFocusTarget(st.privacyOpener);
    }
    setBridge(false);
    if (nextPrivacy !== privacyRef.current) {
      setPrivacy(nextPrivacy);
    }
    window.history.replaceState(
      {
        screen: screenRef.current,
        bridge: false,
        privacy: nextPrivacy,
        idx: historyIdxRef.current,
        flowId: flowIdRef.current,
        privacyOpener: nextPrivacy ? toHistoryFocusTarget(privacyOpener.current) : null,
      } satisfies HistoryState,
      '',
      window.location.href,
    );
  }, []);

  const openPrivacy = useCallback(() => {
    stopDemoTyping();
    clearCopyTimer();
    const opener = captureFocus();
    privacyOpener.current = opener;
    if (!privacyRef.current) {
      const nextIdx = ++historyIdxRef.current;
      window.history.pushState(
        {
          screen: screenRef.current,
          bridge: false,
          privacy: true,
          idx: nextIdx,
          flowId: flowIdRef.current,
          privacyOpener: toHistoryFocusTarget(opener),
        } satisfies HistoryState,
        '',
        window.location.href,
      );
    }
    setBridgeReturn(false);
    setPrivacy(true);
  }, [stopDemoTyping, clearCopyTimer]);

  const closePrivacy = useCallback(() => {
    setPrivacy(false);
    window.history.replaceState(
      { screen: screenRef.current, bridge: bridgeRef.current, privacy: false, idx: historyIdxRef.current, flowId: flowIdRef.current } satisfies HistoryState,
      '',
      window.location.href,
    );
  }, []);

  // Return focus (and textarea caret) to the element that opened the bridge after the underlying screen remounts.
  useEffect(() => {
    const prev = wasBridgeOpen.current;
    wasBridgeOpen.current = bridge;
    if (!prev || bridge) return;
    const mem = bridgeOpener.current;
    bridgeOpener.current = null;
    restoreFocus(mem);
  }, [bridge]);

  // Return focus to the element that opened the privacy sheet after the underlying screen remounts.
  useEffect(() => {
    const prev = wasPrivacyOpen.current;
    wasPrivacyOpen.current = privacy;
    if (!prev || privacy) return;
    const mem = privacyOpener.current;
    privacyOpener.current = null;
    restoreFocus(mem);
  }, [privacy]);

  const runCoach = useCallback((sit: SituationId, text: string) => {
    const id = ++coachReq.current;
    setCoach(null);
    setPlayed(false);
    void Promise.resolve(coachDraft(sit, text)).then((r) => {
      if (id === coachReq.current) {
        setCoach(r);
      }
    });
  }, []);

  // A ?screen= jump into coach or rewrite still needs a coach result.
  useEffect(() => {
    if ((screen === 'coach' || screen === 'rewrite') && !coach && coachReq.current === 0) {
      runCoach(situation ?? 'heavy', draft);
    }
  }, [screen, coach, situation, draft, runCoach]);

  const go = useCallback(
    (s: Screen) => {
      stopDemoTyping();
      clearCopyTimer();
      const target: Screen =
        s === 'sent' && !sentTextRef.current.trim() ? (flags.demo ? 'lock' : 'situation') : s;
      const changed = target !== screenRef.current || bridgeRef.current || privacyRef.current;
      setBridgeReturn(false);
      setBridge(false);
      setPrivacy(false);
      setScreen(target);
      if (changed) {
        const nextIdx = ++historyIdxRef.current;
        window.history.pushState(
          { screen: target, bridge: false, privacy: false, idx: nextIdx, flowId: flowIdRef.current } satisfies HistoryState,
          '',
          window.location.href,
        );
      }
    },
    [flags.demo, stopDemoTyping, clearCopyTimer],
  );

  const pickSituation = (id: SituationId) => {
    coachReq.current++;
    rewriteDirty.current = false;
    bridgeSeenText.current = null;
    lastCopyRef.current = null;
    sentTextRef.current = '';
    setSituation(id);
    setDraft(flags.demo ? demoFor(id).draft : '');
    setRewrite('');
    setSentText('');
    setSentNod(false);
    setDemoSent(false);
    setPasted(false);
    setCheckin(false);
    setCoach(null);
    setPlayed(false);
    setDismissedDraft(null);
    setRewriteVerdict(null);
    setDemoHoldZone(null);
    setCoachKbdFocus(false);
    go('draft');
  };

  const submitDraft = (byKeyboard = false) => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    const safety = classify(draft);
    if (shouldOpenClearRiskBridge(draft, 'explicit', bridgeSeenText.current)) {
      bridgeSeenText.current = trimmed;
      openBridge();
      return;
    }
    if (looksPasted(draft)) {
      setPasted(true);
      return;
    }
    rewriteDirty.current = false;
    setDismissedDraft(null);
    setCheckin(safety.level === 'ambiguous');
    setCoachKbdFocus(byKeyboard);
    runCoach(situation ?? 'heavy', draft);
    go('coach');
  };

  const toRewrite = () => {
    if (!rewriteDirty.current) {
      if (bridgeSeenText.current !== null && draft.trim() !== bridgeSeenText.current) {
        bridgeSeenText.current = null;
      }
      setRewrite(draft);
      setRewriteVerdict(null);
      setDemoHoldZone(null);
    }
    go('rewrite');
  };

  // CoachScreen closes the move card in place on ×; remember dismissal for this draft into Edit.
  const dismissMove = useCallback(() => {
    setDismissedDraft(draftRef.current);
  }, []);

  const judgeRewrite = useCallback(
    async (text: string) => {
      const sit = situation ?? 'heavy';
      const trimmed = text.trim();
      setDemoHoldZone(null);
      if (!trimmed) {
        setRewriteVerdict(null);
        return;
      }
      const safety = classify(text);
      if (safety.level === 'clear') {
        setRewriteVerdict(null);
        if (!shouldOpenClearRiskBridge(text, 'auto', bridgeSeenText.current)) return;
        bridgeSeenText.current = trimmed;
        openBridge();
        return;
      }
      if (safety.level === 'ambiguous') {
        setRewriteVerdict({ text, nod: false, zone: null });
        return;
      }
      if (looksPasted(text)) {
        setRewriteVerdict({ text, nod: false, zone: null });
        return;
      }
      const r = await Promise.resolve(checkRewrite(sit, text));
      if (text !== rewriteRef.current) return;
      const hostile = isHostileDraft(text);
      const nextNod = !hostile && r.nod;
      const prevVerdict = rewriteVerdictRef.current;
      const wasNod = prevVerdict?.text === text && prevVerdict.nod;
      if (nextNod && !wasNod) pop();
      setRewriteVerdict({
        text,
        nod: nextNod,
        zone: sit === 'opened' ? r.zone : null,
      });
    },
    [situation, openBridge],
  );

  const copyText = async (
    copiedText: string,
    source: 'coach' | 'rewrite',
  ): Promise<'ok' | 'fail' | 'blocked' | 'pasted'> => {
    if (source === 'rewrite' && demoTyping) return 'blocked';
    const trimmed = copiedText.trim();
    if (!trimmed) return 'blocked';
    if (shouldOpenClearRiskBridge(copiedText, 'explicit', bridgeSeenText.current)) {
      bridgeSeenText.current = trimmed;
      openBridge();
      return 'blocked';
    }
    if (looksPasted(copiedText)) {
      return 'pasted';
    }
    const now = Date.now();
    if (
      copyInFlightRef.current ||
      copyTimer.current !== null ||
      (lastCopyRef.current !== null &&
        lastCopyRef.current.text === copiedText &&
        now - lastCopyRef.current.at < 450)
    ) {
      return 'ok';
    }
    if (!navigator.clipboard?.writeText) {
      lastCopyRef.current = null;
      return 'fail';
    }
    copyInFlightRef.current = true;
    try {
      await navigator.clipboard.writeText(copiedText);
    } catch {
      lastCopyRef.current = null;
      return 'fail';
    } finally {
      copyInFlightRef.current = false;
    }
    lastCopyRef.current = { text: copiedText, at: Date.now() };
    const sit = situation ?? 'heavy';
    const didNod =
      !isHostileDraft(copiedText) &&
      (source === 'coach' ? Boolean(coachRef.current?.good) : checkRewrite(sit, copiedText).nod);
    logCopy();
    if (flags.demo) {
      sentTextRef.current = copiedText;
      setSentText(copiedText);
      setSentNod(didNod);
      setDemoSent(false);
      clearCopyTimer();
      copyTimer.current = window.setTimeout(() => {
        copyTimer.current = null;
        go('sent');
      }, 420);
    }
    return 'ok';
  };

  const startOver = () => {
    flowIdRef.current++;
    coachReq.current++;
    rewriteDirty.current = false;
    bridgeSeenText.current = null;
    lastCopyRef.current = null;
    sentTextRef.current = '';
    setSituation(null);
    setDraft(flags.demo ? DEMO.draft : '');
    setRewrite('');
    setSentText('');
    setSentNod(false);
    setDemoSent(false);
    setCoach(null);
    setPlayed(false);
    setDismissedDraft(null);
    setRewriteVerdict(null);
    setDemoHoldZone(null);
    setCheckin(false);
    setPasted(false);
    setCoachKbdFocus(false);
    go(flags.demo ? 'lock' : 'situation');
  };

  // Presenter shortcut, demo only: ctrl+. types the storyboard text into the active box.
  // Heavy ≈ 2.4 s total, disclosure ('opened') ≈ 1.8 s total. Copy is disabled while typing.
  useEffect(() => {
    if (!flags.demo) return;
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey && e.key === '.')) return;
      if (bridge || privacy) return;
      const sample = demoFor(situation);
      const isRewrite = screen === 'rewrite';
      const openedRewrite = DEMO_OPENED.rewrite.replace(/^thanks for telling us\.\s*/i, '');
      const target =
        screen === 'draft'
          ? sample.draft
          : isRewrite
            ? situation === 'opened'
              ? openedRewrite
              : sample.rewrite
            : null;
      const set = screen === 'draft' ? setDraft : isRewrite ? setRewrite : null;
      const from = screen === 'draft' ? draftRef.current : rewriteRef.current;
      if (!target || !set) return;
      e.preventDefault();

      stopDemoTyping();
      let common = 0;
      while (common < from.length && common < target.length && from[common] === target[common]) {
        common++;
      }
      const delCount = from.length - common;
      const addCount = target.length - common;
      if (delCount === 0 && addCount === 0) return;

      const run = ++typing.current;
      const totalMs = situation === 'opened' ? 1750 : 2400;
      const delBudget = delCount > 0 ? Math.min(Math.round(totalMs * 0.2), delCount * 12) : 0;
      const addBudget = Math.max(120, totalMs - delBudget);
      const startTime = performance.now();

      if (isRewrite) {
        rewriteDirty.current = true;
        setRewriteVerdict(null);
        const startZone =
          situation === 'opened'
            ? (coachRef.current?.zone ?? (init.situation === 'opened' ? 'pity' : null))
            : null;
        setDemoHoldZone(startZone === 'pity' || startZone === 'avoid' ? startZone : null);
      }
      bridgeSeenText.current = null;
      setDemoTyping(true);

      let delDone = 0;
      let addDone = 0;

      const step = () => {
        if (run !== typing.current) return;
        const elapsed = performance.now() - startTime;

        if (delDone < delCount) {
          // Advance deletions smoothly so we stay right on the delBudget schedule.
          const expectedDel = delBudget > 0 ? Math.ceil((elapsed / delBudget) * delCount) : delCount;
          delDone = Math.min(delCount, Math.max(delDone + 1, expectedDel));
          set(from.slice(0, from.length - delDone));
          const nextTime = delBudget * (delDone / delCount);
          const delay = Math.max(8, Math.round(nextTime - (performance.now() - startTime)));
          typingTimer.current = window.setTimeout(step, delay);
          return;
        }

        if (addDone < addCount) {
          const addElapsed = Math.max(0, elapsed - delBudget);
          const expectedAdd = Math.ceil((addElapsed / addBudget) * addCount);
          addDone = Math.min(addCount, Math.max(addDone + 1, expectedAdd));
          set(target.slice(0, common + addDone));
          if (addDone >= addCount) {
            typingTimer.current = null;
            setDemoTyping(false);
            return;
          }
          const nextTime = delBudget + addBudget * (addDone / addCount);
          const jitter = (Math.random() - 0.5) * 10;
          const delay = Math.max(10, Math.round(nextTime - (performance.now() - startTime) + jitter));
          typingTimer.current = window.setTimeout(step, delay);
          return;
        }

        typingTimer.current = null;
        setDemoTyping(false);
      };

      step();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [flags.demo, bridge, privacy, screen, situation, stopDemoTyping]);

  const activeSituation: SituationId = situation ?? 'heavy';
  const rewriteSafety = rewrite.trim() ? classify(rewrite) : { level: 'none' as const, matched: null };
  const verdictMatchesRewrite = rewriteVerdict !== null && rewriteVerdict.text === rewrite;
  const effectiveRewriteNod = rewriteSafety.level === 'none' && verdictMatchesRewrite && rewriteVerdict.nod;
  const effectiveRewriteZone: BeamZone | null =
    activeSituation !== 'opened' || rewriteSafety.level !== 'none'
      ? null
      : verdictMatchesRewrite
        ? rewriteVerdict.zone
        : demoHoldZone !== null
          ? demoHoldZone
          : !rewriteDirty.current && rewrite === draft
            ? (coach ? coach.zone : init.situation === 'opened' ? 'pity' : null)
            : null;

  let body;
  if (bridge) {
    body = <CrisisBridge onClose={closeBridge} backLabel={screen === 'draft' || screen === 'rewrite' ? 'back to my reply' : 'back'} />;
  } else if (privacy) {
    body = <PrivacySheet skipFocus={bridgeReturn} onClose={closePrivacy} onTalk={openBridge} />;
  } else {
    switch (screen) {
      case 'lock':
        body = <LockScreen onOpen={() => go('situation')} onTalk={openBridge} />;
        break;
      case 'situation':
        body = (
          <SituationScreen
            skipEnter={bridgeReturn}
            onPick={pickSituation}
            onUnsafe={openBridge}
            onPractice={() => go('practice')}
            onPrivacy={openPrivacy}
            onTalk={openBridge}
          />
        );
        break;
      case 'draft':
        body = (
          <DraftScreen
            situation={activeSituation}
            draft={draft}
            pasted={pasted}
            onChange={(t) => {
              stopDemoTyping();
              if (bridgeSeenText.current !== null && t.trim() !== bridgeSeenText.current) {
                bridgeSeenText.current = null;
              }
              setDismissedDraft(null);
              setDraft(t);
              setPasted(false);
            }}
            onSubmit={submitDraft}
            onBack={() => go('situation')}
            onTalk={openBridge}
          />
        );
        break;
      case 'coach':
        body = (
          <CoachScreen
            situation={activeSituation}
            draft={draft}
            coach={coach}
            checkin={checkin}
            played={played}
            dismissed={dismissedDraft !== null && dismissedDraft === draft}
            demo={flags.demo}
            keyboardFocus={coachKbdFocus}
            onPlayed={() => setPlayed(true)}
            onDismiss={dismissMove}
            onWrite={toRewrite}
            onCopy={() => copyText(draft, 'coach')}
            onTalk={openBridge}
            caption="on-device rules"
          />
        );
        break;
      case 'rewrite':
        body = (
          <RewriteScreen
            situation={activeSituation}
            draft={draft}
            coach={coach}
            text={rewrite}
            nod={effectiveRewriteNod}
            zone={effectiveRewriteZone}
            typing={demoTyping}
            demo={flags.demo}
            cueDismissed={dismissedDraft !== null && dismissedDraft === draft}
            onChange={(t) => {
              stopDemoTyping();
              rewriteDirty.current = true;
              setRewriteVerdict(null);
              setDemoHoldZone(null);
              if (bridgeSeenText.current !== null && t.trim() !== bridgeSeenText.current) {
                bridgeSeenText.current = null;
              }
              setRewrite(t);
            }}
            onJudge={judgeRewrite}
            onCopy={() => copyText(rewrite, 'rewrite')}
            onBack={() => go('coach')}
            onStartOver={flags.demo ? undefined : startOver}
            onTalk={openBridge}
          />
        );
        break;
      case 'sent':
        if (!sentText.trim()) {
          body = flags.demo ? (
            <LockScreen onOpen={() => go('situation')} onTalk={openBridge} />
          ) : (
            <SituationScreen
              onPick={pickSituation}
              onUnsafe={openBridge}
              onPractice={() => go('practice')}
              onPrivacy={openPrivacy}
              onTalk={openBridge}
            />
          );
        } else {
          body = (
            <SentScreen
              situation={activeSituation}
              text={sentText}
              nodded={sentNod}
              sent={demoSent}
              onSend={() => setDemoSent(true)}
              onStartOver={startOver}
              onTalk={openBridge}
            />
          );
        }
        break;
      case 'practice':
        body = <PracticeScreen onBack={() => go('situation')} onTalk={openBridge} onBridge={openBridge} />;
        break;
    }
  }

  return <PhoneFrame corner={flags.demo && !flags.clean ? <DemoTag /> : null}>{body}</PhoneFrame>;
}
