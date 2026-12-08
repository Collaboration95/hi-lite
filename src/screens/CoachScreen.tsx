import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { MOVES } from '../moves';
import type { BeamZone, CoachResult, SituationId, Span } from '../types';
import Beam from '../components/Beam';
import { InkCard } from '../components/InkText';
import Mascot, { FEET_FY, SWEEP_BOX, SWEEP_TIP, type Pose } from '../components/Mascot';
import TalkNow from '../components/TalkNow';
import { cardSnap, sigh as sighSound, squeak } from '../sound';
import '../styles/coach.css';

type Phase = 'wait' | 'hop' | 'sigh' | 'sweep' | 'beam' | 'card' | 'done';

export interface CoachScreenProps {
  situation: SituationId;
  draft: string;
  coach: CoachResult | null;
  checkin: boolean;
  played: boolean;
  onPlayed: () => void;
  onDismiss: () => void;
  onWrite: () => void;
  onTalk: () => void;
  caption?: string;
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

interface FloatNote {
  id: string;
  text: string;
  x: number;
  y: number;
}

// Beat timings (ms). Total heavy sequence ~3.3s, opened beam sequence ~2.7s.
const T = {
  settle: 120,
  hop: 440,
  sigh: 820,
  jump: 180,
  sweep: 660,
  toCard: 320,
  toBeam: 260,
  beamTilt: 820,
  card: 460,
};

const FLY_W = 86;
const SWEEP_W = 118;

/** Trust UTF-16 offsets when exact; fall back to case-insensitive search if drifted. */
function fixSpan(draft: string, s: Span | null): Span | null {
  if (!s || !s.text) return null;
  if (s.start >= 0 && s.end <= draft.length && s.end > s.start && draft.slice(s.start, s.end) === s.text) {
    return s;
  }
  const i = draft.toLowerCase().indexOf(s.text.toLowerCase());
  return i >= 0 ? { start: i, end: i + s.text.length, text: draft.slice(i, i + s.text.length) } : null;
}

const nextFrame = () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export default function CoachScreen({
  situation,
  draft,
  coach,
  checkin,
  played,
  onPlayed,
  onDismiss,
  onWrite,
  onTalk,
  caption = 'on-device rules',
}: CoachScreenProps) {
  const isBeam = situation === 'opened' || Boolean(coach?.zone);
  const targetZone: BeamZone = coach?.zone ?? 'pity';
  const hl = coach ? fixSpan(draft, coach.highlight) : null;
  let sg = !isBeam && coach ? fixSpan(draft, coach.sigh) : null;
  if (hl && sg && sg.start < hl.end && hl.start < sg.end) sg = null;
  const move = coach ? MOVES[coach.move] : null;

  const root = useRef<HTMLElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  const markEl = useRef<HTMLSpanElement>(null);
  const sighEl = useRef<HTMLSpanElement>(null);
  const slot = useRef<HTMLDivElement>(null);
  const beamSlot = useRef<HTMLDivElement>(null);
  const flyer = useRef<HTMLDivElement>(null);
  const onPlayedRef = useRef(onPlayed);
  onPlayedRef.current = onPlayed;

  const [phase, setPhase] = useState<Phase>(() => (!coach ? 'wait' : played ? 'done' : 'wait'));
  const [flyPose, setFlyPose] = useState<Pose | null>(null);
  const [flyAt, setFlyAt] = useState('');
  const [bars, setBars] = useState<Bar[]>([]);
  const [marked, setMarked] = useState(() => Boolean(coach && played));
  const [beamZone, setBeamZone] = useState<BeamZone>(() => (played ? targetZone : 'equal'));
  const [notes, setNotes] = useState<FloatNote[]>([]);

  const reduced = prefersReducedMotion();
  const effectivePhase: Phase = !coach ? 'wait' : played || reduced ? 'done' : phase;
  const effectiveMarked = Boolean(coach) && (played || reduced || marked);
  const effectiveBeamZone: BeamZone = !coach ? 'equal' : played || reduced ? targetZone : beamZone;

  const scale = () => {
    const el = root.current;
    if (!el || !el.offsetWidth) return 1;
    return el.getBoundingClientRect().width / el.offsetWidth || 1;
  };

  const relTo = (r: DOMRect, base: HTMLElement): Box => {
    const s = scale();
    const b = base.getBoundingClientRect();
    return {
      x: (r.left - b.left) / s - base.clientLeft,
      y: (r.top - b.top) / s - base.clientTop,
      w: r.width / s,
      h: r.height / s,
    };
  };

  const markRects = (base: HTMLElement): Box[] =>
    markEl.current
      ? Array.from(markEl.current.getClientRects())
          .filter((r) => r.width > 1)
          .map((r) => relTo(r, base))
      : [];

  const barFor = (r: Box): Box => ({ x: r.x - 3, y: r.y + r.h * 0.42, w: r.w + 6, h: r.h * 0.56 });

  const computeStaticBars = useCallback(() => {
    if (!paper.current) return;
    setBars(markRects(paper.current).map((r) => ({ ...barFor(r), delay: 0, dur: 0 })));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the finished lime highlight glued to the draft text on layout/font changes.
  useLayoutEffect(() => {
    if (!effectiveMarked || !hl || !paper.current) {
      if (!effectiveMarked) setBars([]);
      return;
    }
    computeStaticBars();
    let alive = true;
    void document.fonts?.ready.then(() => {
      if (alive) computeStaticBars();
    });
    const ro = new ResizeObserver(() => computeStaticBars());
    ro.observe(paper.current);
    return () => {
      alive = false;
      ro.disconnect();
    };
  }, [effectiveMarked, draft, hl?.start, hl?.end, computeStaticBars]);

  // Sequence the wow moment once when coach arrives and !played.
  useEffect(() => {
    if (!coach) {
      setPhase('wait');
      setFlyPose(null);
      setMarked(false);
      setBeamZone('equal');
      setNotes([]);
      return;
    }
    if (played) {
      setPhase('done');
      setFlyPose(null);
      setMarked(true);
      setBeamZone(targetZone);
      setNotes([]);
      return;
    }

    let dead = false;
    const finishInstant = () => {
      setFlyPose(null);
      setMarked(true);
      setBeamZone(targetZone);
      setPhase('done');
      onPlayedRef.current();
    };

    if (prefersReducedMotion()) {
      finishInstant();
      return;
    }

    setPhase('wait');
    setFlyPose(null);
    setMarked(false);
    setBeamZone('equal');
    setNotes([]);

    const runSweep = async (
      rootEl: HTMLElement,
      paperEl: HTMLDivElement,
      P: Box,
      from: { x: number; y: number; w: number; h: number },
    ): Promise<{ x: number; y: number; w: number; h: number }> => {
      const rects = markRects(rootEl);
      if (!hl || !rects.length) return from;
      const paperRects = markRects(paperEl);
      const SH = (SWEEP_W * SWEEP_BOX.h) / SWEEP_BOX.w;
      const tipTo = (x: number, y: number) => ({ x: x - SWEEP_TIP.fx * SWEEP_W, y: y - SWEEP_TIP.fy * SH });
      const lineY = (r: Box) => r.y + r.h * 0.82;
      const total = rects.reduce((acc, r) => acc + r.w, 0);
      const first = tipTo(rects[0].x, lineY(rects[0]));
      const tr = (x: number, y: number) => `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;

      setFlyAt(tr(from.x + (from.w - SWEEP_W) / 2, from.y));
      setFlyPose('sweep');
      setPhase('sweep');
      await nextFrame();
      if (dead || !flyer.current) return from;

      flyer.current.animate(
        [
          { transform: tr(from.x + (from.w - SWEEP_W) / 2, from.y) },
          { transform: tr(first.x, first.y) },
        ],
        { duration: T.jump, easing: 'ease-in', fill: 'forwards' },
      );
      await wait(T.jump);
      if (dead || !flyer.current) return from;

      squeak();
      const frames: Keyframe[] = [];
      const barList: Bar[] = [];
      let acc = 0;
      rects.forEach((r, i) => {
        const a = tipTo(r.x, lineY(r));
        const b = tipTo(r.x + r.w, lineY(r));
        const o0 = acc / total;
        const dur = (r.w / total) * T.sweep;
        barList.push({ ...barFor(paperRects[i] ?? r), delay: o0 * T.sweep, dur });
        acc += r.w;
        const o1 = acc / total;
        frames.push({ transform: tr(a.x, a.y), offset: i === 0 ? 0 : Math.min(1, o0 + 0.001) });
        frames.push({ transform: tr(b.x, b.y + (i % 2 ? 1 : -1)), offset: o1 });
      });

      setBars(barList);
      flyer.current.animate(frames, { duration: T.sweep, easing: 'linear', fill: 'forwards' });
      setNotes([
        {
          id: 'squeak',
          text: 'squeak!',
          x: Math.max(12, Math.min(rootEl.offsetWidth - 110, rects[0].x - 4)),
          y: Math.max(36, Math.min(rects[0].y, P.y) - 34),
        },
      ]);
      await wait(T.sweep);
      if (dead) return from;
      setMarked(true);
      const endRect = rects[rects.length - 1];
      const e = tipTo(endRect.x + endRect.w, lineY(endRect));
      return { x: e.x, y: e.y, w: SWEEP_W, h: SH };
    };

    (async () => {
      await document.fonts?.ready;
      await nextFrame();
      if (dead || !root.current || !paper.current) return;
      if (prefersReducedMotion()) {
        finishInstant();
        return;
      }

      const rootEl = root.current;
      const paperEl = paper.current;
      const P = relTo(paperEl.getBoundingClientRect(), rootEl);
      const H = (FLY_W * 150) / 140;
      const tr = (x: number, y: number) => `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;

      await wait(T.settle);
      if (dead) return;

      if (isBeam) {
        // Opened-chip sequence: squeak highlight → land on Balance Beam → spring tilt → move card.
        const startPos = { x: rootEl.offsetWidth + 8, y: Math.max(24, P.y - 26), w: SWEEP_W, h: (SWEEP_W * SWEEP_BOX.h) / SWEEP_BOX.w };
        const last = await runSweep(rootEl, paperEl, P, startPos);
        if (dead) return;

        if (beamSlot.current) {
          const B = relTo(beamSlot.current.getBoundingClientRect(), rootEl);
          setFlyPose('hop');
          await nextFrame();
          if (dead || !flyer.current) return;
          const sx = last.x + (last.w - FLY_W) / 2;
          const sy = last.y + (last.h - H) / 2;
          const scl = B.w / FLY_W;
          flyer.current.animate(
            [
              { transform: `${tr(sx, sy)} scale(1)` },
              { transform: `${tr((sx + B.x) / 2, Math.min(sy, B.y) - 36)} scale(${(1 + scl) / 2})`, offset: 0.45 },
              { transform: `${tr(B.x + (B.w - FLY_W) / 2, B.y + (B.h - H) / 2)} scale(${scl})` },
            ],
            { duration: T.toBeam, easing: 'ease-in-out', fill: 'forwards' },
          );
          await wait(T.toBeam);
          if (dead) return;
        }

        setFlyPose(null);
        setPhase('beam');
        await nextFrame();
        if (dead) return;
        setBeamZone(targetZone);
        await wait(T.beamTilt);
        if (dead) return;

        setPhase('card');
        cardSnap();
        await wait(T.card);
        if (dead) return;

        setPhase('done');
        onPlayedRef.current();
        return;
      }

      // Heavy-chip sequence: hop onto paper → deadpan sigh (0.8s) → squeak sweep → hold up ONE move card.
      const standAt = (cx: number) => {
        const x = Math.max(P.x + FLY_W / 2 - 6, Math.min(P.x + P.w - FLY_W / 2 + 6, cx));
        return { x: x - FLY_W / 2, y: P.y + 3 - FEET_FY * H };
      };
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
          { transform: tr((fx + stand.x) / 2, stand.y - 68), offset: 0.55 },
          { transform: tr(stand.x, stand.y) },
        ],
        { duration: T.hop, easing: 'cubic-bezier(.3,.7,.4,1)', fill: 'forwards' },
      );
      await wait(T.hop);
      if (dead) return;

      // 2 · deadpan sigh at the sigh span
      if (sg) {
        setFlyPose('sigh');
        setPhase('sigh');
        sighSound();
        setNotes([
          {
            id: 'hff',
            text: 'hff…',
            x: Math.min(rootEl.offsetWidth - 78, stand.x + FLY_W - 2),
            y: Math.max(30, stand.y + 4),
          },
        ]);
        await wait(T.sigh);
      } else {
        setFlyPose('ready');
        await wait(280);
      }
      if (dead) return;

      // 3 · squeak streak under the highlight span
      const last = await runSweep(rootEl, paperEl, P, { x: stand.x, y: stand.y, w: FLY_W, h: H });
      if (dead) return;

      // 4 · hop down and hold up one move card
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
      onPlayedRef.current();
    })();

    return () => {
      dead = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [coach, played, isBeam, targetZone, draft]);

  const showCard = Boolean(coach) && (effectivePhase === 'card' || effectivePhase === 'done');
  const animateCardPop = !played && !reduced && effectivePhase === 'card';
  const showBeamMascot = Boolean(coach) && isBeam && !flyPose && (effectivePhase === 'beam' || effectivePhase === 'card' || effectivePhase === 'done');

  // Build draft segments with highlight & sigh spans.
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
          <span
            key="hl"
            ref={markEl}
            className={`coach-hl-span${effectiveMarked ? ' is-marked' : ''}`}
            data-testid={effectiveMarked ? 'hl-mark' : undefined}
          >
            {draft.slice(s.start, s.end)}
          </span>
        ) : (
          <span
            key="sigh"
            ref={sighEl}
            className={`coach-sigh-span${effectivePhase === 'sigh' ? ' is-dimmed' : ''}`}
          >
            {draft.slice(s.start, s.end)}
          </span>
        ),
      );
      at = s.end;
    }
    segments.push(draft.slice(at));
  }

  const screenCls = [
    'screen',
    'coach',
    !coach ? 'coach-loading' : isBeam ? 'coach-beam-mode' : 'coach-heavy-mode',
  ].join(' ');

  const moveCard = (extraClass = '') => (
    <div
      className={`coach-move-card${showCard ? ' is-up' : ''}${animateCardPop ? ' is-pop' : ''}${extraClass ? ` ${extraClass}` : ''}`}
      data-testid={showCard ? 'move-card' : undefined}
      aria-hidden={!showCard}
    >
      {move && (
        <>
          <p className="coach-move-kicker">one move</p>
          <h2 className="coach-move-title">{move.title}</h2>
          <p className="coach-move-line">{move.line}</p>
          <button
            type="button"
            className="coach-move-x"
            data-testid="move-dismiss"
            aria-label="dismiss move"
            onClick={onDismiss}
            tabIndex={showCard ? 0 : -1}
          >
            <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
              <path d="M5 5l10 10M15 5 5 15" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
            </svg>
          </button>
        </>
      )}
    </div>
  );

  return (
    <section
      ref={root}
      className={screenCls}
      data-testid="screen-coach"
      data-phase={effectivePhase}
      aria-label="your draft, coached"
    >
      <p className="coach-caption">{caption}</p>

      <div className="coach-lead" />

      <InkCard ref={paper} className="coach-paper">
        {bars.map((b, i) => (
          <span
            key={i}
            className={`coach-hl-bar${b.dur ? ' is-drawing' : ''}`}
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
        <p className="coach-paper-text">{segments}</p>
      </InkCard>

      {!coach ? (
        <div className="coach-loading-stage">
          <Mascot pose="ready" className="coach-loading-mascot" />
        </div>
      ) : isBeam ? (
        <div className="coach-beam-stage">
          <Beam zone={effectiveBeamZone} animate={!played && !reduced} size="lg">
            <div ref={beamSlot} className="beam-rider-slot">
              {showBeamMascot ? (
                <Mascot pose="tilt" />
              ) : (
                <div className="beam-rider-placeholder" aria-hidden="true" />
              )}
            </div>
          </Beam>
          {moveCard('coach-beam-card')}
        </div>
      ) : (
        <div className="coach-card-stage">
          {moveCard()}
          <div className="coach-slot" ref={slot}>
            {showCard && <Mascot pose="card" className="coach-slot-mascot" />}
            {!showCard && !flyPose && effectivePhase === 'wait' && (
              <Mascot pose="ready" className="coach-slot-mascot" />
            )}
          </div>
        </div>
      )}

      <div className="grow" />

      <div className="foot">
        {checkin && (
          <p className="coach-checkin" role="note">
            could they mean more? ask directly.
          </p>
        )}
        <p className="coach-no-rewrite">no rewrite. your words.</p>
        <button type="button" className="btn btn-ink" data-testid="write-reply" onClick={onWrite}>
          write my reply
        </button>
        <TalkNow onClick={onTalk} />
      </div>

      {flyPose && (
        <div
          ref={flyer}
          className="coach-flyer"
          style={{ width: flyPose === 'sweep' ? SWEEP_W : FLY_W, transform: flyAt }}
        >
          <Mascot pose={flyPose} />
        </div>
      )}

      {notes.map((n) => (
        <span key={n.id} className="coach-note" style={{ left: n.x, top: n.y }} aria-hidden="true">
          {n.text}
        </span>
      ))}
    </section>
  );
}
