import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { MOVES, SITUATIONS, SUPPORT } from '../moves';
import type { CoachResult, SituationId, Span } from '../types';
import Mascot, { FEET_FY, SWEEP_BOX, SWEEP_TIP, type Pose } from '../components/Mascot';
import TalkNow from '../components/TalkNow';
import { cardSnap, sigh as sighSound, squeak } from '../sound';

type Phase = 'wait' | 'hop' | 'squint' | 'sweep' | 'card' | 'done';

interface Props {
  situation: SituationId;
  draft: string;
  coach: CoachResult | null;
  checkin: boolean;
  played: boolean;
  onPlayed: () => void;
  onDismiss: () => void;
  onWrite: () => void;
  onTalk: () => void;
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
interface Bar extends Box {
  delay: number;
  dur: number;
}

// Beat lengths (ms). Hop in, sigh, sweep, card.
const T = { hop: 400, squint: 800, jump: 160, sweep: 600, toCard: 260, card: 300 };
const FLY_W = 86; // upright mascot width while it walks the text
const SWEEP_W = 118;

/** Trust the offsets, but fall back to searching for the text if they drifted. */
function fixSpan(draft: string, s: Span | null): Span | null {
  if (!s) return null;
  if (s.start >= 0 && s.end <= draft.length && s.end > s.start && draft.slice(s.start, s.end) === s.text) return s;
  const i = draft.toLowerCase().indexOf(s.text.toLowerCase());
  return i >= 0 && s.text ? { start: i, end: i + s.text.length, text: draft.slice(i, i + s.text.length) } : null;
}

const nextFrame = () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));

export default function HighlightScreen(p: Props) {
  const { draft, coach, played } = p;
  const label = SITUATIONS.find((s) => s.id === p.situation)?.label ?? '';
  const hl = coach ? fixSpan(draft, coach.highlight) : null;
  let sg = coach ? fixSpan(draft, coach.sigh) : null;
  if (hl && sg && sg.start < hl.end && hl.start < sg.end) sg = null;
  const move = coach ? MOVES[coach.move] : null;

  const root = useRef<HTMLElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  const markEl = useRef<HTMLSpanElement>(null);
  const sighEl = useRef<HTMLSpanElement>(null);
  const slot = useRef<HTMLDivElement>(null);
  const flyer = useRef<HTMLDivElement>(null);

  const [phase, setPhase] = useState<Phase>(played ? 'done' : 'wait');
  const [flyPose, setFlyPose] = useState<Pose | null>(null);
  const [flyAt, setFlyAt] = useState('');
  const [bars, setBars] = useState<Bar[]>([]);
  const [marked, setMarked] = useState(played);
  const [notes, setNotes] = useState<{ id: string; text: string; x: number; y: number }[]>([]);

  const scale = () => {
    const el = root.current!;
    return el.getBoundingClientRect().width / el.offsetWidth || 1;
  };
  const relTo = (r: DOMRect, base: HTMLElement): Box => {
    const s = scale();
    const b = base.getBoundingClientRect();
    return { x: (r.left - b.left) / s - base.clientLeft, y: (r.top - b.top) / s - base.clientTop, w: r.width / s, h: r.height / s };
  };
  const markRects = (base: HTMLElement): Box[] =>
    markEl.current ? Array.from(markEl.current.getClientRects()).filter((r) => r.width > 1).map((r) => relTo(r, base)) : [];
  const barFor = (r: Box): Box => ({ x: r.x - 3, y: r.y + r.h * 0.42, w: r.w + 6, h: r.h * 0.56 });

  const staticBars = useCallback(() => {
    if (!paper.current) return;
    setBars(markRects(paper.current).map((r) => ({ ...barFor(r), delay: 0, dur: 0 })));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the finished highlight glued to the text if the layout changes.
  useLayoutEffect(() => {
    if (!marked || !hl || !paper.current) return;
    staticBars();
    const ro = new ResizeObserver(() => staticBars());
    ro.observe(paper.current);
    return () => ro.disconnect();
  }, [marked, hl?.start, hl?.end, staticBars]);

  useEffect(() => {
    if (!coach || played) return;
    let dead = false;
    const finish = () => {
      setFlyPose(null);
      setMarked(true);
      setPhase('done');
      p.onPlayed();
    };
    (async () => {
      await document.fonts?.ready;
      await nextFrame();
      if (dead || !root.current || !paper.current) return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        finish();
        return;
      }
      const rootEl = root.current;
      const P = relTo(paper.current.getBoundingClientRect(), rootEl);
      const H = (FLY_W * 150) / 140;
      const standAt = (cx: number) => {
        const x = Math.max(P.x + FLY_W / 2 - 8, Math.min(P.x + P.w - FLY_W / 2 + 8, cx));
        return { x: x - FLY_W / 2, y: P.y + 3 - FEET_FY * H };
      };
      const tr = (x: number, y: number) => `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;

      // 1 · hop in from the right edge onto the paper
      const sRect = sighEl.current?.getClientRects()[0];
      const lookAt = sRect ? relTo(sRect, rootEl) : P;
      const stand = standAt(lookAt.x + lookAt.w / 2);
      const fx = rootEl.offsetWidth + 10;
      setFlyAt(tr(fx, stand.y - 30));
      setFlyPose('hop');
      setPhase('hop');
      await nextFrame();
      if (dead || !flyer.current) return;
      flyer.current.animate(
        [
          { transform: tr(fx, stand.y - 30) },
          { transform: tr((fx + stand.x) / 2, stand.y - 74), offset: 0.55 },
          { transform: tr(stand.x, stand.y) },
        ],
        { duration: T.hop, easing: 'cubic-bezier(.3,.7,.4,1)', fill: 'forwards' },
      );
      await wait(T.hop);
      if (dead) return;

      // 2 · the deadpan sigh
      if (sg) {
        setFlyPose('squint');
        setPhase('squint');
        sighSound();
        setNotes([{ id: 'hff', text: 'hff…', x: stand.x + FLY_W - 4, y: stand.y + 6 }]);
        await wait(T.squint);
      } else {
        setFlyPose('ready');
        await wait(260);
      }
      if (dead) return;

      // 3 · squeak: ride along the flagged words, drawing the highlight
      let last = { x: stand.x, y: stand.y, w: FLY_W, h: H };
      const rects = markRects(rootEl);
      if (hl && rects.length) {
        const paperRects = markRects(paper.current);
        const SH = (SWEEP_W * SWEEP_BOX.h) / SWEEP_BOX.w;
        const tipTo = (x: number, y: number) => ({ x: x - SWEEP_TIP.fx * SWEEP_W, y: y - SWEEP_TIP.fy * SH });
        const line = (r: Box) => r.y + r.h * 0.82;
        const total = rects.reduce((a, r) => a + r.w, 0);
        const first = tipTo(rects[0].x, line(rects[0]));
        setFlyPose('sweep');
        setPhase('sweep');
        await nextFrame();
        if (dead || !flyer.current) return;
        // jump from standing to the start of the phrase
        flyer.current.animate(
          [
            { transform: tr(last.x + (FLY_W - SWEEP_W) / 2, last.y) },
            { transform: tr(first.x, first.y) },
          ],
          { duration: T.jump, easing: 'ease-in', fill: 'forwards' },
        );
        await wait(T.jump);
        if (dead || !flyer.current) return;
        squeak();
        const frames: Keyframe[] = [];
        const barList: Bar[] = [];
        let acc = 0;
        rects.forEach((r, i) => {
          const a = tipTo(r.x, line(r));
          const b = tipTo(r.x + r.w, line(r));
          const o0 = acc / total;
          const dur = (r.w / total) * T.sweep;
          barList.push({ ...barFor(paperRects[i] ?? r), delay: (acc / total) * T.sweep, dur });
          acc += r.w;
          const o1 = acc / total;
          if (i === 0 || frames.length === 0) frames.push({ transform: tr(a.x, a.y), offset: 0 });
          else frames.push({ transform: tr(a.x, a.y), offset: Math.min(1, o0 + 0.001) });
          frames.push({ transform: tr(b.x, b.y + (i % 2 ? 1 : -1)), offset: o1 });
        });
        setBars(barList);
        flyer.current.animate(frames, { duration: T.sweep, easing: 'linear', fill: 'forwards' });
        const end = rects[rects.length - 1];
        setNotes([{ id: 'squeak', text: 'squeak!', x: Math.max(10, rects[0].x - 6), y: Math.min(rects[0].y, P.y) - 40 }]);
        await wait(T.sweep);
        if (dead) return;
        setMarked(true);
        const e = tipTo(end.x + end.w, line(end));
        last = { x: e.x, y: e.y, w: SWEEP_W, h: SH };
      }

      // 4 · hop down and hold up one move
      if (slot.current) {
        const S = relTo(slot.current.getBoundingClientRect(), rootEl);
        setFlyPose('hop');
        await nextFrame();
        if (dead || !flyer.current) return;
        const sx = last.x + (last.w - FLY_W) / 2;
        const sy = last.y + (last.h - H) / 2;
        const scl = S.w / FLY_W;
        flyer.current.animate(
          [
            { transform: `${tr(sx, sy)} scale(1)` },
            { transform: `${tr((sx + S.x) / 2, Math.min(sy, S.y) - 40)} scale(${(1 + scl) / 2})`, offset: 0.45 },
            { transform: `${tr(S.x + (S.w - FLY_W) / 2, S.y + (S.h - H) / 2)} scale(${scl})` },
          ],
          { duration: T.toCard, easing: 'ease-in-out', fill: 'forwards' },
        );
        await wait(T.toCard);
        if (dead) return;
      }
      setFlyPose(null);
      setPhase('card');
      cardSnap();
      await wait(T.card);
      if (dead) return;
      setPhase('done');
      p.onPlayed();
    })();
    return () => {
      dead = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [coach, played]);

  const showCard = phase === 'card' || phase === 'done';
  const segments: ReactNode[] = [];
  {
    const spans = [
      hl && { ...hl, kind: 'hl' as const },
      sg && { ...sg, kind: 'sigh' as const },
    ]
      .filter((s): s is Span & { kind: 'hl' | 'sigh' } => Boolean(s))
      .sort((a, b) => a.start - b.start);
    let at = 0;
    for (const s of spans) {
      if (s.start > at) segments.push(draft.slice(at, s.start));
      segments.push(
        s.kind === 'hl' ? (
          <span key="hl" ref={markEl} className={`hl-span${marked ? ' is-marked' : ''}`} data-testid={marked ? 'hl-mark' : undefined}>
            {draft.slice(s.start, s.end)}
          </span>
        ) : (
          <span key="sigh" ref={sighEl} className={`sigh-span${phase === 'squint' ? ' is-looked' : ''}`}>
            {draft.slice(s.start, s.end)}
          </span>
        ),
      );
      at = s.end;
    }
    segments.push(draft.slice(at));
  }

  const firstLines = SUPPORT.filter((s) => s.id === 'sos' || s.id === 'mindline' || s.id === '995');

  return (
    <section ref={root} className="screen highlight" data-testid="screen-highlight" data-phase={phase} aria-label="your draft, highlighted">
      <p className="ctx">{label}</p>

      {p.checkin && (
        <div className="checkin" role="note">
          <p>if they mean it, ask directly</p>
          <div className="checkin-lines">
            {firstLines.map((s) => (
              <a key={s.id} href={s.href}>
                {s.name}
              </a>
            ))}
          </div>
        </div>
      )}

      <div className="hl-lead" />
      <div className="paper" ref={paper}>
        {bars.map((b, i) => (
          <span
            key={i}
            className={`hl-bar${b.dur ? ' is-drawing' : ''}`}
            aria-hidden="true"
            style={{
              left: b.x,
              top: b.y,
              width: b.w,
              height: b.h,
              animationDuration: `${b.dur}ms`,
              animationDelay: `${b.delay}ms`,
            }}
          />
        ))}
        <p className="paper-text">{segments}</p>
      </div>

      <div className="card-stage">
        <div className={`move-card${showCard ? ' is-up' : ''}`} data-testid={showCard ? 'move-card' : undefined} aria-hidden={!showCard}>
          {move && (
            <>
              <p className="move-kicker">one move</p>
              <h2 className="move-title">{move.title}</h2>
              <p className="move-line">{move.line}</p>
              <button type="button" className="move-x" data-testid="move-dismiss" aria-label="dismiss, it misread the banter" onClick={p.onDismiss} tabIndex={showCard ? 0 : -1}>
                <svg viewBox="0 0 20 20" aria-hidden="true">
                  <path d="M5 5l10 10M15 5 5 15" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                </svg>
              </button>
            </>
          )}
        </div>
        <div className="slot" ref={slot}>
          {(showCard || phase === 'wait') && <Mascot pose={showCard ? 'card' : 'ready'} className={showCard ? 'slot-mascot' : 'slot-mascot is-waiting'} />}
        </div>
      </div>

      <div className="grow" />
      <div className="foot bar">
        <button type="button" className="btn btn-ink" data-testid="write-reply" onClick={p.onWrite}>
          write my reply
        </button>
        <TalkNow onClick={p.onTalk} />
      </div>

      {flyPose && (
        <div ref={flyer} className="flyer" style={{ width: flyPose === 'sweep' ? SWEEP_W : FLY_W, transform: flyAt }}>
          <Mascot pose={flyPose} />
        </div>
      )}
      {notes.map((n) => (
        <span key={n.id} className="float-note" style={{ left: n.x, top: n.y }} aria-hidden="true">
          {n.text}
        </span>
      ))}
    </section>
  );
}
