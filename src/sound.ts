// Pure Web Audio API sound effects for the Hi-Lite highlighter mascot.
// Zero audio files, zero external dependencies, SSR-safe, never throws.

type WebkitWindow = Window & { webkitAudioContext?: typeof AudioContext };
type Pt = readonly [dt: number, val: number];
type Curve = readonly [Pt, ...Pt[]];

const REDUCED_MOTION_GAIN = 0.38;
const EPS = 0.0001;

let audioCtx: AudioContext | null = null;
let noiseBuf: AudioBuffer | null = null;
let muted = false;
let popSuppressed = false;
const activeSources = new Set<AudioScheduledSourceNode>();
const activeGains = new Set<GainNode>();

function trackSource<T extends AudioScheduledSourceNode>(src: T, gain?: GainNode): T {
  activeSources.add(src);
  if (gain) activeGains.add(gain);
  const cleanup = () => {
    activeSources.delete(src);
    if (gain) activeGains.delete(gain);
  };
  if (typeof src.addEventListener === 'function') {
    src.addEventListener('ended', cleanup, { once: true });
  } else {
    src.onended = cleanup;
  }
  return src;
}

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (audioCtx && audioCtx.state !== 'closed') return audioCtx;
  const Ctor = window.AudioContext ?? (window as WebkitWindow).webkitAudioContext;
  if (!Ctor) return null;
  audioCtx = new Ctor();
  noiseBuf = null;
  return audioCtx;
}

function expCurve(param: AudioParam, t: number, pts: Curve): void {
  param.setValueAtTime(Math.max(EPS, pts[0][1]), t + pts[0][0]);
  for (let i = 1; i < pts.length; i++) {
    param.exponentialRampToValueAtTime(Math.max(EPS, pts[i][1]), t + pts[i][0]);
  }
}

function makeFilter(ctx: AudioContext, type: BiquadFilterType, q: number, t: number, freq: Curve): BiquadFilterNode {
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.Q.setValueAtTime(q, t);
  expCurve(f.frequency, t, freq);
  return f;
}

function gainEnv(ctx: AudioContext, t: number, pts: Curve): GainNode {
  const g = ctx.createGain();
  g.gain.setValueAtTime(EPS, t);
  for (let i = 0; i < pts.length - 1; i++) g.gain.linearRampToValueAtTime(Math.max(EPS, pts[i][1]), t + pts[i][0]);
  const last = pts[pts.length - 1];
  g.gain.exponentialRampToValueAtTime(Math.max(EPS, last[1]), t + last[0]);
  return g;
}

function playNoise(ctx: AudioContext, t: number, dur: number, chain: AudioNode[], env: Curve): void {
  if (!noiseBuf || noiseBuf.sampleRate !== ctx.sampleRate) {
    const len = Math.max(1, Math.floor(ctx.sampleRate));
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
  }
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const g = gainEnv(ctx, t, env);
  trackSource(src, g);
  let node: AudioNode = src;
  for (const next of chain) node = node.connect(next);
  node.connect(g).connect(ctx.destination);
  src.start(t);
  src.stop(t + dur);
}

function playTone(
  ctx: AudioContext, type: OscillatorType, t: number, dur: number,
  freq: Curve, env: Curve, filter?: BiquadFilterNode,
): OscillatorNode {
  const osc = ctx.createOscillator();
  osc.type = type;
  expCurve(osc.frequency, t, freq);
  const g = gainEnv(ctx, t, env);
  trackSource(osc, g);
  (filter ? osc.connect(filter) : osc).connect(g).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur);
  return osc;
}

function volumeScale(): number {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return 1;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? REDUCED_MOTION_GAIN : 1;
}

function withAudio(play: (ctx: AudioContext, t: number, v: number) => void): void {
  if (muted) return;
  try {
    const ctx = getContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
    play(ctx, ctx.currentTime + 0.002, volumeScale());
  } catch {
    // Sound is non-critical; never throw.
  }
}

export function setMuted(value: boolean): void { muted = Boolean(value); }
export function isMuted(): boolean { return muted; }
export function setPopSuppressed(value: boolean): void { popSuppressed = Boolean(value); }

/** Immediately stop and disconnect any in-flight sound effects (e.g. when the crisis bridge opens). */
export function stopAllSounds(): void {
  if (!activeSources.size && !activeGains.size) return;
  const sources = Array.from(activeSources);
  const gains = Array.from(activeGains);
  activeSources.clear();
  activeGains.clear();
  const now = audioCtx && audioCtx.state !== 'closed' ? audioCtx.currentTime : 0;
  for (const g of gains) {
    try {
      g.gain.cancelScheduledValues(now);
      g.gain.setValueAtTime(EPS, now);
      g.disconnect();
    } catch { /* never throw */ }
  }
  for (const src of sources) {
    try {
      src.stop(now);
    } catch { /* already stopped or unstarted */ }
    try {
      src.disconnect();
    } catch { /* never throw */ }
  }
}

/** Call on the first user gesture to create and resume the shared AudioContext. */
export function unlockAudio(): void {
  try {
    const ctx = getContext();
    if (!ctx || ctx.state !== 'suspended') return;
    void ctx.resume().catch(() => {});
    const silent = ctx.createBufferSource();
    silent.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
    silent.connect(ctx.destination);
    silent.start();
  } catch { /* never throw */ }
}

// Felt-tip marker squeak across paper (~550 ms by default; starts immediately at first contact;
// pass scale < 1 for a shorter second squeak):
// band-passed white noise (2.1 -> 2.85 kHz, Q 3.0) for paper friction + low-passed triangle
// chirp (1.95 -> 2.78 -> 2.58 -> 2.92 -> 2.38 kHz) with fast 34 Hz sine vibrato (+/-95 Hz).
export function squeak(scale = 1): void {
  const s = Math.max(0.45, Math.min(1.4, scale));
  withAudio((ctx, t, v) => {
    const bp = makeFilter(ctx, 'bandpass', 3.0, t, [[0, 2100], [0.53 * s, 2850]]);
    playNoise(ctx, t, 0.55 * s, [bp], [[0.012 * s, 0.18 * v], [0.28 * s, 0.14 * v], [0.44 * s, 0.15 * v], [0.54 * s, EPS]]);

    const soft = makeFilter(ctx, 'lowpass', 0.8, t, [[0, 3400]]);
    const chirp = playTone(
      ctx, 'triangle', t, 0.54 * s,
      [[0, 1950], [0.13 * s, 2780], [0.26 * s, 2580], [0.39 * s, 2920], [0.52 * s, 2380]],
      [[0.014 * s, 0.095 * v], [0.43 * s, 0.08 * v], [0.53 * s, EPS]], soft,
    );
    const lfo = trackSource(ctx.createOscillator());
    lfo.frequency.setValueAtTime(34, t);
    const depth = ctx.createGain();
    depth.gain.setValueAtTime(95, t);
    depth.gain.linearRampToValueAtTime(40, t + 0.52 * s);
    lfo.connect(depth).connect(chirp.frequency);
    lfo.start(t);
    lfo.stop(t + 0.54 * s);
  });
}

// Deadpan tiny sigh "hff..." (~600 ms):
// breathy white noise high-passed at 220 Hz, low-passed down (1550 -> 920 -> 380 Hz, Q 1.6),
// shaped with a soft falling breath envelope.
export function sigh(): void {
  withAudio((ctx, t, v) => {
    const hp = makeFilter(ctx, 'highpass', 0.7, t, [[0, 220]]);
    const lp = makeFilter(ctx, 'lowpass', 1.6, t, [[0, 1550], [0.2, 920], [0.6, 380]]);
    playNoise(ctx, t, 0.61, [hp, lp], [[0.045, 0.24 * v], [0.22, 0.16 * v], [0.44, 0.055 * v], [0.6, EPS]]);
  });
}

// Warm wooden pop for the mascot nod (~120 ms):
// hollow sine pitch scoop (270 -> 540 -> 470 Hz) + short triangle wood-knock overtone (820 -> 610 Hz).
export function pop(): void {
  if (popSuppressed) return;
  withAudio((ctx, t, v) => {
    playTone(ctx, 'sine', t, 0.125, [[0, 270], [0.032, 540], [0.12, 470]], [[0.008, 0.21 * v], [0.05, 0.09 * v], [0.12, EPS]]);
    playTone(ctx, 'triangle', t, 0.046, [[0, 820], [0.038, 610]], [[0.004, 0.065 * v], [0.042, EPS]]);
  });
}

// Soft card flip snap (~90 ms):
// upward-sweeping band-passed noise (950 -> 2400 Hz, Q 1.8) for matte paper flick + tiny sine settle thump.
export function cardSnap(): void {
  withAudio((ctx, t, v) => {
    const bp = makeFilter(ctx, 'bandpass', 1.8, t, [[0, 950], [0.085, 2400]]);
    playNoise(ctx, t, 0.095, [bp], [[0.012, 0.22 * v], [0.05, 0.08 * v], [0.09, EPS]]);
    playTone(ctx, 'sine', t + 0.012, 0.068, [[0, 240], [0.05, 115]], [[0.006, 0.085 * v], [0.062, EPS]]);
  });
}

// Crisp, quiet plastic cap click (~60 ms) for the serious safety screen:
// tight band-passed detent impulse (2.9 kHz, Q 4.2) + quiet damped shell sine (1480 -> 880 Hz). Calm, not alarming.
export function capClick(): void {
  withAudio((ctx, t, v) => {
    const t0 = t + 0.006;
    const bp = makeFilter(ctx, 'bandpass', 4.2, t0, [[0, 2900]]);
    playNoise(ctx, t0, 0.05, [bp], [[0.004, 0.15 * v], [0.044, EPS]]);
    playTone(ctx, 'sine', t0, 0.054, [[0, 1480], [0.036, 880]], [[0.004, 0.055 * v], [0.049, EPS]]);
  });
}

// Warm wooden balance-beam clack (~115 ms) when the beam levels to "equal teammate":
// hardwood knock (band-passed transient + hollow 640 -> 390 Hz triangle + 1520 -> 1060 Hz wood overtone)
// followed by a tiny 36 ms settle click.
export function clack(): void {
  withAudio((ctx, t, v) => {
    const bp1 = makeFilter(ctx, 'bandpass', 3.0, t, [[0, 1350], [0.04, 720]]);
    playNoise(ctx, t, 0.05, [bp1], [[0.003, 0.24 * v], [0.022, 0.08 * v], [0.046, EPS]]);
    playTone(ctx, 'triangle', t, 0.07, [[0, 640], [0.028, 390]], [[0.003, 0.22 * v], [0.026, 0.08 * v], [0.065, EPS]]);
    playTone(ctx, 'sine', t, 0.052, [[0, 1520], [0.025, 1060]], [[0.002, 0.1 * v], [0.048, EPS]]);

    const t2 = t + 0.036;
    const bp2 = makeFilter(ctx, 'bandpass', 2.8, t2, [[0, 1100], [0.038, 620]]);
    playNoise(ctx, t2, 0.046, [bp2], [[0.003, 0.13 * v], [0.042, EPS]]);
    playTone(ctx, 'sine', t2, 0.055, [[0, 480], [0.032, 340]], [[0.003, 0.11 * v], [0.05, EPS]]);
  });
}
