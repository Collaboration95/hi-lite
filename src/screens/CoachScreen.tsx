import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { MOVES } from '../moves';
import { DIRECT_ASK_LINE, isDirectSafetyAsk } from '../safety';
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
  dismissed?: boolean;
  demo?: boolean;
  keyboardFocus?: boolean;
  onPlayed: () => void;
  onDismiss: () => void;
  onWrite: (e?: MouseEvent<HTMLButtonElement>) => void;
  onCopy?: () => void | Promise<'ok' | 'fail' | 'blocked' | 'pasted'>;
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
  key: string;
  delay: number;
  dur: number;
}

// Beat timings (ms). Heavy reveals card + CTA together by ~2.5s; disclosure ~1.9–2.4s.
const T = {
  settle: 80,
  hop: 320,
  sigh: 580,
  jump: 180,
  sweep: 550,
  betweenSweeps: 120,
  sweepExtra: 350,
  toCard: 220,
  toBeam: 220,
  beamTilt: 500,
  beamLift: 300,
  beamAfterLift: 80,
  card: 340,
};

const FLY_W = 74;
const SWEEP_W = 40;
const BEAM_NIB_W = 52;
const STROKE_H = 10;
const TIP_BELOW_BASELINE = 3;
const PENDING_CAPTION = 'checking practice draft…';

/** Trust UTF-16 offsets when exact; fall back to case-insensitive search if drifted. */
function fixSpan(draft: string, s: Span | null | undefined): Span | null {
  if (!s || !s.text) return null;
  if (s.start >= 0 && s.end <= draft.length && s.end > s.start && draft.slice(s.start, s.end) === s.text) {
    return s;
  }
  const i = draft.toLowerCase().indexOf(s.text.toLowerCase());
  return i >= 0 ? { start: i, end: i + s.text.length, text: draft.slice(i, i + s.text.length) } : null;
}

function overlaps(a: Span | null, b: Span | null): boolean {
  return Boolean(a && b && a.start < b.end && b.start < a.end);
}

/** Inserts zero-width 44 px lane struts before each word when sweeping so every line carrying a marked span reserves a clear lane. */
function renderMarkedWords(text: string, reserveLane: boolean): ReactNode {
  if (!reserveLane) {
    return (
      <>
        <span className="coach-base-probe" aria-hidden="true" />
        {text}
      </>
    );
  }
  const parts = text.split(/(\s+)/);
  let probed = false;
  return parts.map((part, i) => {
    if (!part) return null;
    if (/^\s+$/.test(part)) return <Fragment key={i}>{part}</Fragment>;
    const needProbe = !probed;
    probed = true;
    return (
      <Fragment key={i}>
        {needProbe && <span className="coach-base-probe" aria-hidden="true" />}
        <span className="coach-lane-strut" aria-hidden="true" />
        {part}
      </Fragment>
    );
  });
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
  dismissed: initialDismissed = false,
  demo = false,
  keyboardFocus = false,
  onPlayed,
  onDismiss,
  onWrite,
  onCopy,
  onTalk,
  caption = 'on-device rules',
}: CoachScreenProps) {
  const pending = !coach || caption === PENDING_CAPTION;
  const isDirectAsk = Boolean(draft.trim()) && isDirectSafetyAsk(draft);
  const isCalm = checkin || isDirectAsk;
  const isGood = !pending && !isCalm && Boolean(coach.good);
  const isBeam = situation === 'opened' || Boolean(!pending && coach.zone);
  const targetZone: BeamZone | null = !pending ? (isDirectAsk ? null : (coach.zone ?? (isGood ? 'equal' : null))) : null;
  const hl = !pending && !isGood ? fixSpan(draft, coach.highlight) : null;
  let ex = !pending && !isGood ? fixSpan(draft, coach.extra) : null;
  if (overlaps(hl, ex)) ex = null;
  let sg = !pending && !isBeam && !isCalm && !isGood ? fixSpan(draft, coach.sigh) : null;
  if (overlaps(hl, sg) || overlaps(ex, sg)) sg = null;
  const move = !pending ? MOVES[coach.move] : null;

  const root = useRef<HTMLElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  const draftTextRef = useRef<HTMLParagraphElement>(null);
  const markEl = useRef<HTMLSpanElement>(null);
  const extraEl = useRef<HTMLSpanElement>(null);
  const sighEl = useRef<HTMLSpanElement>(null);
  const slot = useRef<HTMLDivElement>(null);
  const beamWrap = useRef<HTMLDivElement>(null);
  const flyer = useRef<HTMLDivElement>(null);
  const onPlayedRef = useRef(onPlayed);
  onPlayedRef.current = onPlayed;

  const [phase, setPhase] = useState<Phase>(() => (pending ? 'wait' : played ? 'done' : 'wait'));
  const [flyPose, setFlyPose] = useState<Pose | null>(null);
  const [flyAt, setFlyAt] = useState('');
  const [hlBars, setHlBars] = useState<Bar[]>([]);
  const [extraBars, setExtraBars] = useState<Bar[]>([]);
  const [marked, setMarked] = useState(() => Boolean(!pending && played && hl));
  const [extraMarked, setExtraMarked] = useState(() => Boolean(!pending && played && ex));
  const [beamZone, setBeamZone] = useState<BeamZone | null>(() => (!pending && played ? targetZone : null));
  const [beamLifting, setBeamLifting] = useState(false);
  const [dismissed, setDismissed] = useState(Boolean(initialDismissed));
  const [copyState, setCopyState] = useState<'idle' | 'ok' | 'fail'>('idle');
  const [announcement, setAnnouncement] = useState('');
  const [kbdFocus, setKbdFocus] = useState(Boolean(keyboardFocus));
  const announcedFor = useRef<string | null>(null);
  const copyingRef = useRef(false);

  const reduced = prefersReducedMotion();
  const effectivePhase: Phase = pending ? 'wait' : played || reduced ? 'done' : phase;
  const effectiveMarked = Boolean(!pending && hl) && (played || reduced || marked);
  const effectiveExtraMarked = Boolean(!pending && ex) && (played || reduced || extraMarked);
  const effectiveBeamZone: BeamZone | null = pending ? null : played || reduced ? targetZone : beamZone;

  // Focus the draft excerpt on mount for keyboard & screen-reader orientation.
  useEffect(() => {
    draftTextRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    setKbdFocus(Boolean(keyboardFocus));
  }, [keyboardFocus, draft]);

  useEffect(() => {
    setDismissed(Boolean(initialDismissed));
    setCopyState('idle');
  }, [coach, draft, initialDismissed]);

  const scale = () => {
    const el = root.current;
    if (!el || !el.offsetWidth) return 1;
    return el.getBoundingClientRect().width / el.offsetWidth || 1;
  };

  const relTo = (r: DOMRect, base: HTMLElement): Box => {
    const s = scale();
    const b = base.getBoundingClientRect();
    return {
      x: (r.left - b.left) / s - base.clientLeft + base.scrollLeft,
      y: (r.top - b.top) / s - base.clientTop + base.scrollTop,
      w: r.width / s,
      h: r.height / s,
    };
  };

  const rectsOf = (el: HTMLSpanElement | null, base: HTMLElement): Box[] => {
    if (!el) return [];
    const raw = Array.from(el.getClientRects())
      .filter((r) => r.width > 1)
      .map((r) => relTo(r, base));
    // Merge adjacent boxes on the same line (e.g. trailing wrap space) into one smooth stroke.
    const merged: Box[] = [];
    for (const r of raw) {
      const prev = merged[merged.length - 1];
      if (prev && Math.abs(prev.y - r.y) < 4) {
        const right = Math.max(prev.x + prev.w, r.x + r.w);
        prev.x = Math.min(prev.x, r.x);
        prev.w = right - prev.x;
        prev.h = Math.max(prev.h, r.h);
      } else {
        merged.push({ ...r });
      }
    }
    return merged;
  };

  const baselineDeltaOf = (el: HTMLSpanElement | null, base: HTMLElement, rects: Box[]): number => {
    if (!rects.length) return 0;
    const r0 = rects[0];
    const probe = el?.querySelector('.coach-base-probe') as HTMLElement | null;
    if (probe) {
      const pr = relTo(probe.getBoundingClientRect(), base);
      const delta = pr.y - r0.y;
      if (delta >= r0.h * 0.5 && delta <= r0.h * 1.05) return delta;
    }
    return r0.h * 0.78;
  };

  const barFor = (r: Box, baseDelta: number): Box => ({
    x: r.x - 3,
    y: r.y + baseDelta - (STROKE_H - 2),
    w: r.w + 6,
    h: STROKE_H,
  });

  const scrollPaperToSpan = (spanEl: HTMLSpanElement | null, paperEl: HTMLDivElement | null) => {
    if (!spanEl || !paperEl || paperEl.scrollHeight <= paperEl.clientHeight + 2) return;
    const rects = rectsOf(spanEl, paperEl);
    const first = rects[0];
    if (!first) return;
    const target = Math.max(
      0,
      Math.min(paperEl.scrollHeight - paperEl.clientHeight, first.y - paperEl.clientHeight / 2 + first.h / 2),
    );
    paperEl.scrollTop = target;
  };

  const computeStaticBars = useCallback(() => {
    if (!paper.current) return;
    if (effectiveMarked && hl) {
      const rects = rectsOf(markEl.current, paper.current);
      const bd = baselineDeltaOf(markEl.current, paper.current, rects);
      setHlBars(rects.map((r, i) => ({ ...barFor(r, bd), key: `hl-${i}`, delay: 0, dur: 0 })));
    }
    if (effectiveExtraMarked && ex) {
      const rects = rectsOf(extraEl.current, paper.current);
      const bd = baselineDeltaOf(extraEl.current, paper.current, rects);
      setExtraBars(rects.map((r, i) => ({ ...barFor(r, bd), key: `ex-${i}`, delay: 0, dur: 0 })));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveMarked, effectiveExtraMarked, hl?.start, hl?.end, ex?.start, ex?.end]);

  // Keep finished lime highlights glued to the draft text on layout/font changes.
  useLayoutEffect(() => {
    if (!effectiveMarked) setHlBars([]);
    if (!effectiveExtraMarked) setExtraBars([]);
    if ((!effectiveMarked && !effectiveExtraMarked) || !paper.current) return;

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
  }, [effectiveMarked, effectiveExtraMarked, draft, hl?.start, hl?.end, ex?.start, ex?.end, computeStaticBars]);

  // Sequence the wow moment once when coach arrives and !played.
  useEffect(() => {
    if (pending) {
      setPhase('wait');
      setFlyPose(null);
      setHlBars([]);
      setExtraBars([]);
      setMarked(false);
      setExtraMarked(false);
      setBeamZone(null);
      setBeamLifting(false);
      return;
    }
    if (played) {
      setPhase('done');
      setFlyPose(null);
      setMarked(Boolean(hl));
      setExtraMarked(Boolean(ex));
      setBeamZone(targetZone);
      setBeamLifting(false);
      if (hl) scrollPaperToSpan(markEl.current, paper.current);
      return;
    }

    let dead = false;
    const finishInstant = () => {
      setFlyPose(null);
      setMarked(Boolean(hl));
      setExtraMarked(Boolean(ex));
      setBeamZone(targetZone);
      setBeamLifting(false);
      setPhase('done');
      if (hl) scrollPaperToSpan(markEl.current, paper.current);
      onPlayedRef.current();
    };

    if (prefersReducedMotion()) {
      finishInstant();
      return;
    }

    setPhase('wait');
    setFlyPose(null);
    setHlBars([]);
    setExtraBars([]);
    setMarked(false);
    setExtraMarked(false);
    setBeamZone(null);
    setBeamLifting(false);

    const runQuietSweep = async (
      spanEl: HTMLSpanElement | null,
      keyPrefix: string,
      sweepMs: number,
      setTargetBars: (b: Bar[]) => void,
      paperEl: HTMLDivElement,
    ): Promise<void> => {
      scrollPaperToSpan(spanEl, paperEl);
      const paperRects = rectsOf(spanEl, paperEl);
      if (!paperRects.length) return;
      const bd = baselineDeltaOf(spanEl, paperEl, paperRects);
      const total = paperRects.reduce((acc, r) => acc + r.w, 0);
      if (total <= 0) return;
      const barList: Bar[] = [];
      let acc = 0;
      paperRects.forEach((r, i) => {
        const o0 = acc / total;
        const dur = (r.w / total) * sweepMs;
        barList.push({ ...barFor(r, bd), key: `${keyPrefix}-${i}`, delay: o0 * sweepMs, dur });
        acc += r.w;
      });
      setTargetBars(barList);
      await wait(sweepMs);
    };

    const runSweep = async (
      spanEl: HTMLSpanElement | null,
      keyPrefix: string,
      sweepMs: number,
      soundScale: number,
      jumpMs: number,
      setTargetBars: (b: Bar[]) => void,
      rootEl: HTMLElement,
      paperEl: HTMLDivElement,
      P: Box,
      from: Box | null,
    ): Promise<Box> => {
      scrollPaperToSpan(spanEl, paperEl);
      const rects = rectsOf(spanEl, rootEl);
      if (!rects.length) return from ?? { x: P.x, y: P.y, w: SWEEP_W, h: SWEEP_W };
      const paperRects = rectsOf(spanEl, paperEl);
      const bdRoot = baselineDeltaOf(spanEl, rootEl, rects);
      const bdPaper = baselineDeltaOf(spanEl, paperEl, paperRects);
      const fontSize = draftTextRef.current ? parseFloat(getComputedStyle(draftTextRef.current).fontSize) || 26 : 26;
      const isWideStage = Boolean(rootEl.closest('.stage-wide'));
      // Phone stays 24 px so Nib clears the next line; wide stage scales Nib to 48–52 px for projector legibility.
      const sweepScale = isWideStage
        ? Math.max(1.2, Math.min(1.3, 1.2 + ((fontSize - 32) / 12) * 0.1))
        : Math.max(0.55, Math.min(1.05, (fontSize / 26) * 0.6));
      const SH = (SWEEP_W * SWEEP_BOX.h) / SWEEP_BOX.w;
      const tipOffsetX = SWEEP_W / 2 + (SWEEP_TIP.fx - 0.5) * SWEEP_W * sweepScale;
      const tipOffsetY = SH / 2 + (SWEEP_TIP.fy - 0.5) * SH * sweepScale;
      const tipTo = (x: number, y: number) => ({ x: x - tipOffsetX, y: y - tipOffsetY });
      // Nib's marker tip sits exactly 3 px BELOW the marked line's baseline (band's bottom edge).
      const lineY = (r: Box) => r.y + bdRoot + TIP_BELOW_BASELINE;
      const total = rects.reduce((acc, r) => acc + r.w, 0);
      const first = tipTo(rects[0].x, lineY(rects[0]));
      const tr = (x: number, y: number, s = 1) =>
        `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${s.toFixed(3)})`;

      // Route entry cleanly along the margin/lane so Nib never crosses any line of text.
      const startPos = from
        ? { x: from.x + (from.w - SWEEP_W) / 2, y: from.y + (from.h - SH) / 2 }
        : { x: -SWEEP_W - 8, y: first.y };
      const entryStartScale = from ? Math.min(1.15, from.w / SWEEP_W) : sweepScale;
      const visW = SWEEP_W * sweepScale;
      const visH = SH * sweepScale;

      setFlyAt(tr(startPos.x, startPos.y, entryStartScale));
      setFlyPose('sweep');
      setPhase('sweep');
      await nextFrame();
      if (dead || !flyer.current) return from ?? { x: first.x, y: first.y, w: visW, h: visH };

      const entryFrames: Keyframe[] =
        from && from.y < P.y
          ? [
              { transform: tr(startPos.x, startPos.y, entryStartScale) },
              {
                transform: tr(
                  Math.min(first.x, P.x - SWEEP_W * 0.25),
                  P.y - SH * 0.55,
                  (entryStartScale + sweepScale) / 2,
                ),
                offset: 0.45,
              },
              { transform: tr(first.x, first.y, sweepScale) },
            ]
          : [
              { transform: tr(startPos.x, startPos.y, entryStartScale) },
              { transform: tr(first.x, first.y, sweepScale) },
            ];

      flyer.current.animate(entryFrames, { duration: jumpMs, easing: 'ease-in-out', fill: 'forwards' });
      await wait(jumpMs);
      if (dead || !flyer.current) return from ?? { x: first.x, y: first.y, w: visW, h: visH };

      const frames: Keyframe[] = [];
      const barList: Bar[] = [];
      const wrapCount = Math.max(0, rects.length - 1);
      if (wrapCount === 0) {
        const r = rects[0];
        const a = tipTo(r.x, lineY(r));
        const b = tipTo(r.x + r.w, lineY(r));
        barList.push({ ...barFor(paperRects[0] ?? r, bdPaper), key: `${keyPrefix}-0`, delay: 0, dur: sweepMs });
        frames.push({ transform: tr(a.x, a.y, sweepScale), offset: 0 });
        frames.push({ transform: tr(b.x, b.y, sweepScale), offset: 1 });
      } else {
        // Reserve a short eased hop on each line wrap and hold the next lime segment until touchdown.
        const hopMs = Math.min(110, Math.round((sweepMs * 0.34) / wrapCount));
        const drawMs = Math.max(60, sweepMs - hopMs * wrapCount);
        const HOP_STEPS = 6;
        let tCursor = 0;
        let prevEnd: { x: number; y: number } | null = null;
        rects.forEach((r, i) => {
          const a = tipTo(r.x, lineY(r));
          const b = tipTo(r.x + r.w, lineY(r));
          if (prevEnd) {
            const hopStart = tCursor;
            const hopLift = Math.min(8, Math.max(4, Math.abs(a.y - prevEnd.y) * 0.2));
            for (let step = 1; step < HOP_STEPS; step++) {
              const p = step / HOP_STEPS;
              const ease = p * p * (3 - 2 * p);
              const hx = prevEnd.x + (a.x - prevEnd.x) * ease;
              const hy = prevEnd.y + (a.y - prevEnd.y) * ease - Math.sin(p * Math.PI) * hopLift;
              frames.push({
                transform: tr(hx, hy, sweepScale),
                offset: Math.min(1, (hopStart + hopMs * p) / sweepMs),
              });
            }
            tCursor += hopMs;
          }
          const segDur = (r.w / total) * drawMs;
          barList.push({
            ...barFor(paperRects[i] ?? r, bdPaper),
            key: `${keyPrefix}-${i}`,
            delay: tCursor,
            dur: segDur,
          });
          frames.push({ transform: tr(a.x, a.y, sweepScale), offset: Math.min(1, tCursor / sweepMs) });
          tCursor += segDur;
          frames.push({
            transform: tr(b.x, b.y, sweepScale),
            offset: i === rects.length - 1 ? 1 : Math.min(1, tCursor / sweepMs),
          });
          prevEnd = b;
        });
      }

      // Start lime stroke, marker travel, and squeak together at exact first contact.
      squeak(soundScale);
      setTargetBars(barList);
      flyer.current.animate(frames, { duration: sweepMs, easing: 'linear', fill: 'forwards' });
      await wait(sweepMs);
      if (dead) return from ?? { x: first.x, y: first.y, w: visW, h: visH };
      const endRect = rects[rects.length - 1];
      const e = tipTo(endRect.x + endRect.w, lineY(endRect));
      return {
        x: e.x + (SWEEP_W - visW) / 2,
        y: e.y + (SH - visH) / 2,
        w: visW,
        h: visH,
      };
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

      if (isGood) {
        // Draft already does the move: no squeak, no sigh, Nib nods with card + CTAs.
        if (isBeam) {
          setBeamZone(targetZone);
        }
        setFlyPose(null);
        setPhase('card');
        await wait(T.card);
        if (dead) return;
        setPhase('done');
        onPlayedRef.current();
        return;
      }

      if (isCalm) {
        // Calm mode: skip hop, sigh, and sound. Nib stands still in 'calm' pose; lime stroke marks quietly.
        if (hl) {
          await runQuietSweep(markEl.current, 'hl', T.sweep, setHlBars, paperEl);
          if (dead) return;
          setMarked(true);
        }
        if (ex) {
          await wait(T.betweenSweeps);
          if (dead) return;
          await runQuietSweep(extraEl.current, 'ex', T.sweepExtra, setExtraBars, paperEl);
          if (dead) return;
          setExtraMarked(true);
        }
        if (isBeam) {
          setBeamZone(targetZone);
        }
        setFlyPose(null);
        setPhase('done');
        onPlayedRef.current();
        return;
      }

      if (isBeam) {
        // Disclosure sequence: squeak highlight → optional shorter squeak on extra → hop to beam pivot → 15° tip → card + CTA.
        let last: Box | null = null;
        if (hl) {
          last = await runSweep(markEl.current, 'hl', T.sweep, 1, T.jump, setHlBars, rootEl, paperEl, P, null);
          if (dead) return;
          setMarked(true);
        }
        if (ex) {
          last = await runSweep(
            extraEl.current,
            'ex',
            T.sweepExtra,
            0.66,
            T.betweenSweeps,
            setExtraBars,
            rootEl,
            paperEl,
            P,
            last,
          );
          if (dead) return;
          setExtraMarked(true);
        }

        const nibWrapEl = beamWrap.current?.querySelector('.beam-nib-wrap') as HTMLElement | null;
        const armEl = beamWrap.current?.querySelector('.beam-arm') as HTMLElement | null;
        if (last && (nibWrapEl || armEl)) {
          const targetBox = nibWrapEl
            ? relTo(nibWrapEl.getBoundingClientRect(), rootEl)
            : (() => {
                const A = relTo(armEl!.getBoundingClientRect(), rootEl);
                const nibH = (BEAM_NIB_W * 150) / 140;
                return { x: A.x + A.w / 2 - BEAM_NIB_W / 2, y: A.y + A.h - 5 - nibH, w: BEAM_NIB_W, h: nibH };
              })();
          const sx = last.x + (last.w - FLY_W) / 2;
          const sy = last.y + (last.h - H) / 2;
          const destX = targetBox.x + (targetBox.w - FLY_W) / 2;
          const destY = targetBox.y + (targetBox.h - H) / 2;
          const startScale = last.w / FLY_W;
          const scl = targetBox.w / FLY_W;
          const hopStart = `${tr(sx, sy)} scale(${startScale.toFixed(3)})`;
          setFlyAt(hopStart);
          setFlyPose('hop');
          await nextFrame();
          if (dead || !flyer.current) return;
          flyer.current.animate(
            [
              { transform: hopStart },
              {
                transform: `${tr((sx + destX) / 2, Math.min(sy, destY) - 24)} scale(${((startScale + scl) / 2).toFixed(3)})`,
                offset: 0.45,
              },
              { transform: `${tr(destX, destY)} scale(${scl.toFixed(3)})` },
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
        // Wait for the 500 ms tilt landing: raise Nib's hand, reveal the card in its reserved slot
        // with an 8 px rise + fade, and play the paper snap while all three beam labels stay visible.
        await wait(T.beamTilt);
        if (dead) return;

        setBeamLifting(true);
        setPhase('card');
        cardSnap();
        await wait(T.beamLift);
        if (dead) return;
        setBeamLifting(false);
        await wait(T.beamAfterLift);
        if (dead) return;

        setPhase('done');
        onPlayedRef.current();
        return;
      }

      // Heavy sequence: hop onto paper → glance down & exhale at sigh span → 550 ms below-baseline squeak → card + CTA together.
      const standAt = (cx: number) => {
        const x = Math.max(P.x + FLY_W / 2 - 4, Math.min(P.x + P.w - FLY_W / 2 + 4, cx));
        return { x: x - FLY_W / 2, y: P.y + 3 - FEET_FY * H };
      };
      const sRect = sighEl.current?.getClientRects()[0];
      const lookAt = sRect ? relTo(sRect, rootEl) : P;
      const stand = standAt(lookAt.x + lookAt.w / 2);
      const fx = rootEl.offsetWidth + 10;

      setFlyAt(tr(fx, stand.y - 24));
      setFlyPose('hop');
      setPhase('hop');
      await nextFrame();
      if (dead || !flyer.current) return;

      flyer.current.animate(
        [
          { transform: tr(fx, stand.y - 24) },
          { transform: tr((fx + stand.x) / 2, stand.y - 54), offset: 0.55 },
          { transform: tr(stand.x, stand.y) },
        ],
        { duration: T.hop, easing: 'cubic-bezier(.3,.7,.4,1)', fill: 'forwards' },
      );
      await wait(T.hop);
      if (dead) return;

      // 2 · glance down & exhale at the sigh span
      if (sg) {
        setFlyPose('sigh');
        setPhase('sigh');
        sighSound();
        await wait(T.sigh);
      } else {
        setFlyPose('ready');
        await wait(220);
      }
      if (dead) return;

      // 3 · 550 ms below-baseline squeak under the highlight span (+ optional extra)
      let last: Box = { x: stand.x, y: stand.y, w: FLY_W, h: H };
      if (hl) {
        last = await runSweep(markEl.current, 'hl', T.sweep, 1, T.jump, setHlBars, rootEl, paperEl, P, last);
        if (dead) return;
        setMarked(true);
      }
      if (ex) {
        last = await runSweep(
          extraEl.current,
          'ex',
          T.sweepExtra,
          0.66,
          T.betweenSweeps,
          setExtraBars,
          rootEl,
          paperEl,
          P,
          last,
        );
        if (dead) return;
        setExtraMarked(true);
      }

      // 4 · hop around the right margin down to hold up one move card (+ CTA reveals together)
      if (slot.current) {
        const S = relTo(slot.current.getBoundingClientRect(), rootEl);
        const sx = last.x + (last.w - FLY_W) / 2;
        const sy = last.y + (last.h - H) / 2;
        const destX = S.x + (S.w - FLY_W) / 2;
        const destY = S.y + (S.h - H) / 2;
        const midX = Math.max(sx, P.x + P.w - FLY_W * 0.45);
        const startScale = last.w / FLY_W;
        const scl = S.w / FLY_W;
        const hopStart = `${tr(sx, sy)} scale(${startScale.toFixed(3)})`;
        setFlyAt(hopStart);
        setFlyPose('hop');
        await nextFrame();
        if (dead || !flyer.current) return;
        flyer.current.animate(
          [
            { transform: hopStart },
            {
              transform: `${tr(midX, Math.min(sy, destY))} scale(${((startScale + scl) / 2).toFixed(3)})`,
              offset: 0.45,
            },
            { transform: `${tr(destX, destY)} scale(${scl.toFixed(3)})` },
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
  }, [coach, pending, played, isBeam, isGood, targetZone, draft, isCalm]);

  const showReveal = !pending && (effectivePhase === 'card' || effectivePhase === 'done');
  const suppressMoveCard = isDirectAsk && !hl;
  const showCard = showReveal && !dismissed && !suppressMoveCard;
  const animatePop = !played && !reduced && !isCalm && effectivePhase === 'card' && !isBeam;
  const animateBeamReveal = !played && !reduced && !isCalm && !isGood && isBeam && effectivePhase === 'card';
  const showBeamNib =
    !pending &&
    isBeam &&
    !flyPose &&
    (isCalm || isGood || effectivePhase === 'beam' || effectivePhase === 'card' || effectivePhase === 'done');
  const isNibHolding = !pending && !isBeam && !isCalm && !isGood && showReveal;

  // Announce the move (and any marked phrase) once via aria-live polite region when the card appears.
  useEffect(() => {
    if (pending || !move || !showCard) return;
    const markedPhrases = [hl?.text, ex?.text].filter((t): t is string => Boolean(t && t.trim()));
    const key = `${draft}|${coach.move}|${isGood}|${markedPhrases.join('|')}`;
    if (announcedFor.current === key) return;
    announcedFor.current = key;
    const line = isGood ? 'your draft already does this.' : move.line;
    const markedPrefix =
      markedPhrases.length > 0 ? `marked: ${markedPhrases.map((p) => `"${p}"`).join(' and ')}. ` : '';
    setAnnouncement(`${markedPrefix}${move.title}. ${line}`);
  }, [pending, coach, move, showCard, draft, isGood, hl?.text, ex?.text]);

  const handleDismiss = () => {
    setDismissed(true);
    onDismiss();
  };

  const handleCopy = async () => {
    if (!onCopy || copyingRef.current || !draft.trim()) return;
    copyingRef.current = true;
    try {
      const res = await onCopy();
      if (res === 'ok') {
        setCopyState('ok');
      } else if (res === 'fail') {
        setCopyState('fail');
      }
    } finally {
      copyingRef.current = false;
    }
  };

  // Build draft segments with highlight, extra, and sigh spans.
  const segments: ReactNode[] = [];
  {
    const spans = [
      hl && { ...hl, kind: 'hl' as const },
      ex && { ...ex, kind: 'extra' as const },
      sg && { ...sg, kind: 'sigh' as const },
    ]
      .filter((s): s is Span & { kind: 'hl' | 'extra' | 'sigh' } => Boolean(s))
      .sort((a, b) => a.start - b.start);

    let at = 0;
    for (const s of spans) {
      if (s.start > at) segments.push(draft.slice(at, s.start));
      if (s.kind === 'hl') {
        segments.push(
          <span
            key="hl"
            ref={markEl}
            className={`coach-hl-span${effectiveMarked ? ' is-marked' : ''}`}
            data-testid={effectiveMarked ? 'hl-mark' : undefined}
          >
            {renderMarkedWords(draft.slice(s.start, s.end), !isCalm)}
          </span>,
        );
      } else if (s.kind === 'extra') {
        segments.push(
          <span
            key="extra"
            ref={extraEl}
            className={`coach-hl-span coach-extra-span${effectiveExtraMarked ? ' is-marked' : ''}`}
            data-testid={effectiveExtraMarked ? 'hl-extra' : undefined}
          >
            {renderMarkedWords(draft.slice(s.start, s.end), !isCalm)}
          </span>,
        );
      } else {
        segments.push(
          <span
            key="sigh"
            ref={sighEl}
            className={`coach-sigh-span${effectivePhase === 'sigh' ? ' is-dimmed' : ''}`}
          >
            {draft.slice(s.start, s.end)}
          </span>,
        );
      }
      at = s.end;
    }
    segments.push(draft.slice(at));
  }

  const allBars = [...hlBars, ...extraBars];
  const nibLine = isBeam || isDirectAsk ? null : 'your words, not mine';
  const idlePose: Pose = isCalm ? 'calm' : 'ready';
  const canDirectCopy = (isGood || isDirectAsk) && Boolean(onCopy);

  const screenCls = [
    'screen',
    'coach',
    pending ? 'coach-loading' : isBeam ? 'coach-beam-mode' : 'coach-heavy-mode',
    isCalm ? 'coach-calm' : '',
    isGood ? 'coach-good' : '',
    dismissed ? 'coach-dismissed' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const moveCard = (extraClass = '') => {
    const isVisibleOrFading = showCard || (dismissed && showReveal);
    return (
      <div
        className={`coach-move-card${isVisibleOrFading ? ' is-up' : ''}${dismissed ? ' is-dismissed' : ''}${animatePop && !dismissed ? ' is-pop' : ''}${animateBeamReveal && !dismissed ? ' is-beam-reveal' : ''}${extraClass ? ` ${extraClass}` : ''}`}
        data-testid={showCard ? 'move-card' : undefined}
        aria-hidden={!showCard}
      >
        {move && (
          <>
            <h2 className="coach-move-title">{move.title}</h2>
            <p className="coach-move-line">{isGood ? 'your draft already does this.' : move.line}</p>
            <button
              type="button"
              className="coach-move-x"
              data-testid="move-dismiss"
              aria-label="dismiss move"
              onClick={handleDismiss}
              disabled={!showCard}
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
  };

  return (
    <section
      ref={root}
      className={screenCls}
      data-testid="screen-coach"
      data-phase={effectivePhase}
      aria-label="your draft, coached"
    >
      <p className="coach-caption" data-testid="coach-caption">
        {caption}
      </p>

      <div className="coach-sr-only" role="status" aria-live="polite" aria-atomic="true" data-testid="coach-announce">
        {announcement}
      </div>

      <InkCard ref={paper} className="coach-paper">
        {allBars.map((b) => (
          <span
            key={b.key}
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
        <p
          ref={draftTextRef}
          className="coach-paper-text"
          tabIndex={-1}
          data-kbd={kbdFocus ? '1' : undefined}
          onPointerDown={() => setKbdFocus(false)}
        >
          {segments}
        </p>
      </InkCard>

      {isCalm && (
        <div
          className="coach-checkin"
          data-testid="coach-checkin"
          data-kind={isDirectAsk ? 'direct-ask' : 'ambiguous'}
          role="note"
        >
          <p className="coach-checkin-text">
            {isDirectAsk ? DIRECT_ASK_LINE : 'worried about your safety or theirs?'}
          </p>
          <button
            type="button"
            className="coach-checkin-btn"
            data-testid="checkin-talk"
            onClick={onTalk}
          >
            talk to a person
          </button>
        </div>
      )}

      {pending ? (
        <div className="coach-loading-stage">
          <Mascot pose={idlePose} className="coach-loading-mascot" />
        </div>
      ) : isBeam ? (
        <div ref={beamWrap} className="coach-beam-stage">
          <Beam
            zone={effectiveBeamZone}
            animate={!played && !reduced && !isCalm && !isGood}
            size="lg"
            nib={showBeamNib}
            lifting={beamLifting}
            calm={isCalm}
          />
          {!suppressMoveCard && moveCard('coach-beam-card')}
        </div>
      ) : (
        <div className={`coach-card-stage${dismissed ? ' is-dismissed' : ''}`}>
          {!suppressMoveCard && moveCard()}
          <div className={`coach-slot${isNibHolding ? ' coach-nib-holding' : ''}`} ref={slot}>
            {isCalm ? (
              <Mascot pose="calm" className="coach-slot-mascot" />
            ) : (
              <>
                {showReveal && (
                  <Mascot
                    pose={dismissed ? 'ready' : isGood ? 'nod' : 'card'}
                    className={`coach-slot-mascot${isGood && !dismissed && animatePop ? ' is-nodding' : ''}`}
                  />
                )}
                {!showReveal && !flyPose && effectivePhase === 'wait' && (
                  <Mascot pose="ready" className="coach-slot-mascot" />
                )}
              </>
            )}
          </div>
        </div>
      )}

      {!pending && (
        <div
          className={`coach-cta-wrap${showReveal ? ' is-up' : ''}${animatePop ? ' is-pop' : ''}${animateBeamReveal ? ' is-beam-reveal' : ''}`}
          aria-hidden={!showReveal}
        >
          {nibLine && <p className="coach-nib-line">{nibLine}</p>}
          <button
            type="button"
            className="btn btn-ink coach-cta-btn"
            data-testid="write-reply"
            onClick={canDirectCopy ? () => void handleCopy() : onWrite}
            tabIndex={showReveal ? 0 : -1}
          >
            {canDirectCopy ? 'copy my reply' : isGood ? 'review my reply' : 'edit my reply'}
          </button>
          {canDirectCopy && copyState !== 'idle' && (
            <p className="coach-copy-status" role="status" aria-live="polite" data-testid="copy-status">
              {copyState === 'ok'
                ? demo
                  ? 'copied. opening the dramatised chat.'
                  : 'copied. paste it in WhatsApp.'
                : "couldn't copy. use your phone's copy."}
            </p>
          )}
          {canDirectCopy && (
            <button
              type="button"
              className="link coach-secondary-btn"
              data-testid="edit-anyway"
              onClick={onWrite}
              tabIndex={showReveal ? 0 : -1}
            >
              edit anyway
            </button>
          )}
        </div>
      )}

      <div className="grow" />

      <div className="coach-footer">
        <TalkNow onClick={onTalk} />
      </div>

      {flyPose && (
        <div
          key={flyPose === 'sweep' ? 'sweep' : 'upright'}
          ref={flyer}
          className={`coach-flyer${flyPose === 'sweep' ? ' is-sweeping' : ''}`}
          style={{ width: flyPose === 'sweep' ? SWEEP_W : FLY_W, transform: flyAt }}
        >
          <Mascot pose={flyPose} />
        </div>
      )}
    </section>
  );
}
