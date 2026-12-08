import { useCallback, useEffect, useRef, useState } from 'react';
import { checkRewrite, classify, coachDraft, getFlags, looksPasted, probeLive } from './engine';
import { DEMO } from './moves';
import { capClick, pop } from './sound';
import type { CoachResult, Screen, SituationId } from './types';
import PhoneFrame from './components/PhoneFrame';
import SupportSheet from './components/SupportSheet';
import DemoTag from './components/DemoTag';
import LockScreen from './screens/LockScreen';
import SituationScreen from './screens/SituationScreen';
import DraftScreen from './screens/DraftScreen';
import HighlightScreen from './screens/HighlightScreen';
import RewriteScreen from './screens/RewriteScreen';
import SentScreen from './screens/SentScreen';
import PracticeScreen from './screens/PracticeScreen';

const SCREENS: Screen[] = ['lock', 'situation', 'draft', 'highlight', 'rewrite', 'sent', 'practice'];

function startState() {
  const q = new URLSearchParams(window.location.search);
  const flags = getFlags();
  const asked = q.get('screen') as Screen | null;
  const jump = asked && SCREENS.includes(asked) ? asked : null;
  const screen: Screen = q.get('practice') === '1' ? 'practice' : (jump ?? (flags.demo ? 'lock' : 'situation'));
  const deep = jump !== null && ['draft', 'highlight', 'rewrite', 'sent'].includes(jump);
  return {
    flags,
    screen,
    situation: (deep ? 'exam' : null) as SituationId | null,
    draft: deep || flags.demo ? DEMO.draft : '',
    rewrite: jump === 'rewrite' || jump === 'sent' ? DEMO.rewrite : '',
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
  const [sheet, setSheet] = useState(false);
  const [live, setLive] = useState<boolean | null>(null);
  const coachReq = useRef(0);

  useEffect(() => {
    let alive = true;
    if (!flags.demo) void probeLive().then((ok) => alive && setLive(ok));
    return () => {
      alive = false;
    };
  }, [flags.demo]);
  const scripted = flags.demo || live === false;

  const openSheet = useCallback(() => {
    capClick();
    setSheet(true);
  }, []);

  const runCoach = useCallback(
    (sit: SituationId, text: string) => {
      const id = ++coachReq.current;
      setCoach(null);
      setPlayed(false);
      void coachDraft(sit, text).then((r) => {
        if (id === coachReq.current) setCoach(r);
      });
    },
    [],
  );

  // A ?screen= jump into the middle of the flow still needs a coach result.
  useEffect(() => {
    if ((screen === 'highlight' || screen === 'rewrite') && !coach && coachReq.current === 0) {
      runCoach(situation ?? 'exam', draft);
    }
  }, [screen, coach, situation, draft, runCoach]);

  const go = (s: Screen) => {
    setSheet(false);
    setScreen(s);
  };

  const pickSituation = (id: SituationId) => {
    if (id === 'safety') {
      openSheet();
      return;
    }
    setSituation(id);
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
      openSheet();
      return;
    }
    setCheckin(safety.level === 'ambiguous');
    runCoach(situation ?? 'exam', draft);
    go('highlight');
  };

  const toRewrite = () => {
    setRewrite((r) => (r.trim() ? r : draft));
    setNod(false);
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
        openSheet();
        return;
      }
      const r = await checkRewrite(situation ?? 'exam', text);
      setNod((was) => {
        if (r.nod && !was) pop();
        return r.nod;
      });
    },
    [situation, openSheet],
  );

  const copy = () => {
    void navigator.clipboard?.writeText(rewrite).catch(() => {});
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
    setCheckin(false);
    setPasted(false);
    go(flags.demo ? 'lock' : 'situation');
  };

  // Presenter shortcut, demo only: ctrl+. types the storyboard text into the box on screen.
  const typing = useRef(0);
  useEffect(() => {
    if (!flags.demo) return;
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey && e.key === '.')) return;
      const target = screen === 'draft' ? DEMO.draft : screen === 'rewrite' ? DEMO.rewrite : null;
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
  }, [flags.demo, screen, draft, rewrite]);

  let body;
  if (sheet) {
    body = <SupportSheet onClose={() => setSheet(false)} />;
  } else {
    const talk = openSheet;
    switch (screen) {
      case 'lock':
        body = <LockScreen onOpen={() => go('situation')} onTalk={talk} />;
        break;
      case 'situation':
        body = <SituationScreen onPick={pickSituation} onPractice={() => go('practice')} onTalk={talk} />;
        break;
      case 'draft':
        body = (
          <DraftScreen
            situation={situation ?? 'exam'}
            draft={draft}
            pasted={pasted}
            onChange={(t) => {
              setDraft(t);
              setPasted(false);
            }}
            onSubmit={submitDraft}
            onBack={() => go('situation')}
            onTalk={talk}
          />
        );
        break;
      case 'highlight':
        body = (
          <HighlightScreen
            situation={situation ?? 'exam'}
            draft={draft}
            coach={coach}
            checkin={checkin}
            played={played}
            onPlayed={() => setPlayed(true)}
            onDismiss={dismissMove}
            onWrite={toRewrite}
            onTalk={talk}
          />
        );
        break;
      case 'rewrite':
        body = (
          <RewriteScreen
            draft={draft}
            coach={coach}
            text={rewrite}
            nod={nod}
            onChange={(t) => {
              setRewrite(t);
            }}
            onJudge={judgeRewrite}
            onCopy={copy}
            onStartOver={flags.demo ? undefined : startOver}
            onTalk={talk}
          />
        );
        break;
      case 'sent':
        body = <SentScreen text={rewrite || DEMO.rewrite} onStartOver={startOver} onTalk={talk} />;
        break;
      case 'practice':
        body = <PracticeScreen onBack={() => go('situation')} onTalk={talk} />;
        break;
    }
  }

  return <PhoneFrame corner={scripted && !flags.clean ? <DemoTag /> : null}>{body}</PhoneFrame>;
}
