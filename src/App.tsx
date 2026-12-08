import { useCallback, useEffect, useRef, useState } from 'react';
import { checkRewrite, classify, coachDraft, getFlags, logCopy, looksPasted } from './engine';
import { DEMO, DEMO_OPENED } from './moves';
import { pop } from './sound';
import type { BeamZone, CoachResult, Screen, SituationId } from './types';
import CrisisBridge from './components/CrisisBridge';
import DemoTag from './components/DemoTag';
import PhoneFrame from './components/PhoneFrame';
import CoachScreen from './screens/CoachScreen';
import DraftScreen from './screens/DraftScreen';
import LockScreen from './screens/LockScreen';
import PracticeScreen from './screens/PracticeScreen';
import RewriteScreen from './screens/RewriteScreen';
import SentScreen from './screens/SentScreen';
import SituationScreen from './screens/SituationScreen';

const SCREENS: Screen[] = ['lock', 'situation', 'draft', 'coach', 'rewrite', 'sent', 'practice'];
const CHIPS: SituationId[] = ['heavy', 'opened', 'numb', 'family'];

function demoFor(sit: SituationId | null) {
  return sit === 'opened' ? DEMO_OPENED : DEMO;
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
  return {
    flags,
    screen,
    situation,
    draft: deep || flags.demo ? sample.draft : '',
    rewrite: jump === 'sent' ? sample.rewrite : jump === 'rewrite' ? sample.draft : '',
    bridge: q.get('bridge') === '1',
  };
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
  const [bridge, setBridge] = useState(init.bridge);
  const coachReq = useRef(0);

  // Crisis bridge is still and silent — no animation, no sound.
  const openBridge = useCallback(() => {
    setBridge(true);
  }, []);

  const runCoach = useCallback((sit: SituationId, text: string) => {
    const id = ++coachReq.current;
    setCoach(null);
    setPlayed(false);
    void Promise.resolve(coachDraft(sit, text)).then((r) => {
      if (id === coachReq.current) {
        setCoach(r);
        setRewriteZone(r.zone);
      }
    });
  }, []);

  // A ?screen= jump into coach or rewrite still needs a coach result.
  useEffect(() => {
    if ((screen === 'coach' || screen === 'rewrite') && !coach && coachReq.current === 0) {
      runCoach(situation ?? 'heavy', draft);
    }
  }, [screen, coach, situation, draft, runCoach]);

  const go = useCallback((s: Screen) => {
    setBridge(false);
    setScreen(s);
  }, []);

  const pickSituation = (id: SituationId) => {
    coachReq.current++;
    setSituation(id);
    setDraft(flags.demo ? demoFor(id).draft : '');
    setRewrite('');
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
    if (looksPasted(draft)) {
      setPasted(true);
      return;
    }
    const safety = classify(draft);
    if (safety.level === 'clear') {
      openBridge();
      return;
    }
    setCheckin(safety.level === 'ambiguous');
    runCoach(situation ?? 'heavy', draft);
    go('coach');
  };

  const toRewrite = () => {
    setRewrite(draft);
    setNod(false);
    setRewriteZone(coach?.zone ?? (situation === 'opened' ? 'pity' : null));
    go('rewrite');
  };

  const dismissMove = () => {
    coachReq.current++;
    setCoach(null);
    setPlayed(false);
    go('draft');
  };

  const judgeRewrite = useCallback(
    async (text: string) => {
      if (classify(text).level === 'clear') {
        openBridge();
        return;
      }
      const sit = situation ?? 'heavy';
      const r = await Promise.resolve(checkRewrite(sit, text));
      if (sit === 'opened') {
        setRewriteZone(r.zone ?? (r.nod ? 'equal' : 'pity'));
      }
      setNod((was) => {
        if (r.nod && !was) pop();
        return r.nod;
      });
    },
    [situation, openBridge],
  );

  const copy = () => {
    void navigator.clipboard?.writeText(rewrite).catch(() => {});
    logCopy();
    if (flags.demo) window.setTimeout(() => go('sent'), 420);
  };

  const startOver = () => {
    coachReq.current++;
    setSituation(null);
    setDraft(flags.demo ? DEMO.draft : '');
    setRewrite('');
    setCoach(null);
    setPlayed(false);
    setNod(false);
    setRewriteZone(null);
    setCheckin(false);
    setPasted(false);
    go(flags.demo ? 'lock' : 'situation');
  };

  // Presenter shortcut, demo only: ctrl+. types the storyboard text into the active box.
  const typing = useRef(0);
  useEffect(() => {
    if (!flags.demo) return;
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey && e.key === '.')) return;
      const sample = demoFor(situation);
      const target = screen === 'draft' ? sample.draft : screen === 'rewrite' ? sample.rewrite : null;
      const set = screen === 'draft' ? setDraft : screen === 'rewrite' ? setRewrite : null;
      const from = screen === 'draft' ? draft : rewrite;
      if (!target || !set) return;
      e.preventDefault();
      const run = ++typing.current;
      let cur = from;
      const step = () => {
        if (run !== typing.current) return;
        if (cur && !target.startsWith(cur)) cur = cur.slice(0, -1);
        else if (cur.length < target.length) cur = target.slice(0, cur.length + 1);
        else return;
        set(cur);
        window.setTimeout(step, target.startsWith(cur) ? 48 + Math.random() * 40 : 16);
      };
      step();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [flags.demo, screen, situation, draft, rewrite]);

  const activeSituation: SituationId = situation ?? 'heavy';

  let body;
  if (bridge) {
    body = <CrisisBridge onClose={() => setBridge(false)} />;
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
            onChange={(t) => setRewrite(t)}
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
            text={rewrite || demoFor(activeSituation).rewrite}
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
