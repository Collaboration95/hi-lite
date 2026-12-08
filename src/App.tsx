import { useCallback, useEffect, useRef, useState } from 'react';
import { checkRewrite, classify, coachDraft, getFlags, logCopy, looksPasted } from './engine';
import { DEMO, DEMO_FAMILY, DEMO_NUMB, DEMO_OPENED } from './moves';
import { pop } from './sound';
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

const SCREENS: Screen[] = ['lock', 'situation', 'draft', 'coach', 'rewrite', 'sent', 'practice'];
const CHIPS: SituationId[] = ['heavy', 'opened', 'numb', 'family'];

function demoFor(sit: SituationId | null): { draft: string; rewrite: string } {
  switch (sit) {
    case 'opened':
      return DEMO_OPENED;
    case 'numb':
      return DEMO_NUMB;
    case 'family':
      return DEMO_FAMILY;
    default:
      return DEMO;
  }
}

function startState() {
  const q = new URLSearchParams(window.location.search);
  const flags = getFlags();
  const asked = q.get('screen') as Screen | null;
  const jump = asked && SCREENS.includes(asked) ? asked : null;
  const askedChip = q.get('chip') as SituationId | null;
  const chip = askedChip && CHIPS.includes(askedChip) ? askedChip : null;
  const screen: Screen = q.get('practice') === '1' ? 'practice' : (jump ?? (flags.demo ? 'lock' : 'situation'));
  const deep = jump !== null && ['draft', 'coach', 'rewrite', 'sent'].includes(jump);
  const situation: SituationId | null = chip ?? (deep ? 'heavy' : null);
  const sample = demoFor(situation);
  const initialRewrite = jump === 'sent' ? sample.rewrite : jump === 'rewrite' ? sample.draft : '';
  return {
    flags,
    screen,
    situation,
    draft: deep || flags.demo ? sample.draft : '',
    rewrite: initialRewrite,
    sentText: jump === 'sent' ? sample.rewrite : '',
    sentNod: jump === 'sent',
    bridge: q.get('bridge') === '1',
  };
}

interface FocusMemory {
  el: HTMLElement | null;
  testId: string | null;
  ariaLabel: string | null;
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
  const [rewrite, setRewrite] = useState(init.rewrite);
  const [nod, setNod] = useState(false);
  const [rewriteZone, setRewriteZone] = useState<BeamZone | null>(null);
  const [sentText, setSentText] = useState(init.sentText);
  const [sentNod, setSentNod] = useState(init.sentNod);
  const [bridge, setBridge] = useState(init.bridge);
  const [privacy, setPrivacy] = useState(false);
  const [demoTyping, setDemoTyping] = useState(false);

  const coachReq = useRef(0);
  const typing = useRef(0);
  const typingTimer = useRef<number | null>(null);
  const copyTimer = useRef<number | null>(null);
  const rewriteDirty = useRef(false);
  const draftRef = useRef(draft);
  draftRef.current = draft;
  const rewriteRef = useRef(rewrite);
  rewriteRef.current = rewrite;
  const bridgeOpener = useRef<FocusMemory | null>(null);
  const wasBridgeOpen = useRef(init.bridge);
  const privacyOpener = useRef<FocusMemory | null>(null);
  const wasPrivacyOpen = useRef(false);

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

  // Crisis bridge is still and silent — no animation, no sound.
  // Remember what opened it so focus returns there when it closes.
  const openBridge = useCallback(() => {
    stopDemoTyping();
    clearCopyTimer();
    const active = document.activeElement;
    if (active instanceof HTMLElement && active !== document.body) {
      bridgeOpener.current = {
        el: active,
        testId: active.getAttribute('data-testid'),
        ariaLabel: active.getAttribute('aria-label'),
      };
    } else {
      bridgeOpener.current = null;
    }
    setBridge(true);
  }, [stopDemoTyping, clearCopyTimer]);

  const closeBridge = useCallback(() => {
    setBridge(false);
  }, []);

  const openPrivacy = useCallback(() => {
    stopDemoTyping();
    clearCopyTimer();
    const active = document.activeElement;
    if (active instanceof HTMLElement && active !== document.body) {
      privacyOpener.current = {
        el: active,
        testId: active.getAttribute('data-testid'),
        ariaLabel: active.getAttribute('aria-label'),
      };
    } else {
      privacyOpener.current = null;
    }
    setPrivacy(true);
  }, [stopDemoTyping, clearCopyTimer]);

  const closePrivacy = useCallback(() => {
    setPrivacy(false);
  }, []);

  // Return focus to the element that opened the bridge after the underlying screen remounts.
  useEffect(() => {
    const prev = wasBridgeOpen.current;
    wasBridgeOpen.current = bridge;
    if (!prev || bridge) return;
    const mem = bridgeOpener.current;
    bridgeOpener.current = null;
    if (!mem) return;

    if (mem.el?.isConnected) {
      mem.el.focus({ preventScroll: true });
      return;
    }
    if (mem.testId) {
      const target = document.querySelector<HTMLElement>(`[data-testid="${CSS.escape(mem.testId)}"]`);
      if (target) {
        target.focus({ preventScroll: true });
        return;
      }
    }
    if (mem.ariaLabel) {
      const target = document.querySelector<HTMLElement>(`[aria-label="${CSS.escape(mem.ariaLabel)}"]`);
      if (target) target.focus({ preventScroll: true });
    }
  }, [bridge]);

  // Return focus to the element that opened the privacy sheet after the underlying screen remounts.
  useEffect(() => {
    const prev = wasPrivacyOpen.current;
    wasPrivacyOpen.current = privacy;
    if (!prev || privacy) return;
    const mem = privacyOpener.current;
    privacyOpener.current = null;
    if (!mem) return;

    if (mem.el?.isConnected) {
      mem.el.focus({ preventScroll: true });
      return;
    }
    if (mem.testId) {
      const target = document.querySelector<HTMLElement>(`[data-testid="${CSS.escape(mem.testId)}"]`);
      if (target) {
        target.focus({ preventScroll: true });
        return;
      }
    }
    if (mem.ariaLabel) {
      const target = document.querySelector<HTMLElement>(`[aria-label="${CSS.escape(mem.ariaLabel)}"]`);
      if (target) target.focus({ preventScroll: true });
    }
  }, [privacy]);

  const runCoach = useCallback((sit: SituationId, text: string) => {
    const id = ++coachReq.current;
    setCoach(null);
    setPlayed(false);
    void Promise.resolve(coachDraft(sit, text)).then((r) => {
      if (id === coachReq.current) {
        setCoach(r);
        if (!rewriteDirty.current) {
          setRewriteZone(r.zone);
        }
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
      setBridge(false);
      setPrivacy(false);
      setScreen(s);
    },
    [stopDemoTyping, clearCopyTimer],
  );

  const pickSituation = (id: SituationId) => {
    coachReq.current++;
    rewriteDirty.current = false;
    setSituation(id);
    setDraft(flags.demo ? demoFor(id).draft : '');
    setRewrite('');
    setSentText('');
    setSentNod(false);
    setPasted(false);
    setCheckin(false);
    setCoach(null);
    setPlayed(false);
    setNod(false);
    setRewriteZone(null);
    go('draft');
  };

  const submitDraft = () => {
    if (!draft.trim()) return;
    const safety = classify(draft);
    if (safety.level === 'clear') {
      openBridge();
      return;
    }
    if (looksPasted(draft)) {
      setPasted(true);
      return;
    }
    rewriteDirty.current = false;
    setCheckin(safety.level === 'ambiguous');
    runCoach(situation ?? 'heavy', draft);
    go('coach');
  };

  const toRewrite = () => {
    rewriteDirty.current = false;
    setRewrite(draft);
    setNod(false);
    setRewriteZone(coach?.zone ?? (situation === 'opened' ? 'pity' : null));
    go('rewrite');
  };

  // CoachScreen closes the move card in place on ×; App does not navigate away.
  const dismissMove = useCallback(() => {}, []);

  const judgeRewrite = useCallback(
    async (text: string) => {
      const sit = situation ?? 'heavy';
      if (!text.trim()) {
        setNod(false);
        if (sit === 'opened') setRewriteZone(null);
        return;
      }
      if (classify(text).level === 'clear') {
        openBridge();
        return;
      }
      const r = await Promise.resolve(checkRewrite(sit, text));
      if (sit === 'opened') {
        setRewriteZone(r.zone);
      }
      setNod((was) => {
        if (r.nod && !was) pop();
        return r.nod;
      });
    },
    [situation, openBridge],
  );

  const copy = () => {
    if (demoTyping) return;
    const copiedText = rewrite;
    if (classify(copiedText).level === 'clear') {
      openBridge();
      return;
    }
    const sit = situation ?? 'heavy';
    const didNod = checkRewrite(sit, copiedText).nod;
    void navigator.clipboard?.writeText(copiedText).catch(() => {});
    logCopy();
    if (flags.demo) {
      setSentText(copiedText);
      setSentNod(didNod);
      clearCopyTimer();
      copyTimer.current = window.setTimeout(() => {
        copyTimer.current = null;
        go('sent');
      }, 420);
    }
  };

  const startOver = () => {
    coachReq.current++;
    rewriteDirty.current = false;
    setSituation(null);
    setDraft(flags.demo ? DEMO.draft : '');
    setRewrite('');
    setSentText('');
    setSentNod(false);
    setCoach(null);
    setPlayed(false);
    setNod(false);
    setRewriteZone(null);
    setCheckin(false);
    setPasted(false);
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
      const target = screen === 'draft' ? sample.draft : isRewrite ? sample.rewrite : null;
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
      const totalMs = situation === 'opened' ? 1800 : 2400;
      const delBudget = delCount > 0 ? Math.min(Math.round(totalMs * 0.2), delCount * 12) : 0;
      const addBudget = Math.max(120, totalMs - delBudget);
      const startTime = performance.now();

      if (isRewrite) rewriteDirty.current = true;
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

  let body;
  if (bridge) {
    body = <CrisisBridge onClose={closeBridge} />;
  } else if (privacy) {
    body = <PrivacySheet onClose={closePrivacy} onTalk={openBridge} />;
  } else {
    switch (screen) {
      case 'lock':
        body = <LockScreen onOpen={() => go('situation')} onTalk={openBridge} />;
        break;
      case 'situation':
        body = (
          <SituationScreen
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
            onPlayed={() => setPlayed(true)}
            onDismiss={dismissMove}
            onWrite={toRewrite}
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
            nod={nod}
            zone={rewriteZone}
            typing={demoTyping}
            onChange={(t) => {
              stopDemoTyping();
              rewriteDirty.current = true;
              setRewrite(t);
            }}
            onJudge={judgeRewrite}
            onCopy={copy}
            onStartOver={flags.demo ? undefined : startOver}
            onTalk={openBridge}
          />
        );
        break;
      case 'sent':
        body = (
          <SentScreen
            situation={activeSituation}
            text={sentText || rewrite || demoFor(activeSituation).rewrite}
            nodded={sentNod}
            onStartOver={startOver}
            onTalk={openBridge}
          />
        );
        break;
      case 'practice':
        body = <PracticeScreen onBack={() => go('situation')} onTalk={openBridge} onBridge={openBridge} />;
        break;
    }
  }

  return <PhoneFrame corner={flags.demo && !flags.clean ? <DemoTag /> : null}>{body}</PhoneFrame>;
}
