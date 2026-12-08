#!/usr/bin/env node
/**
 * Hi-Lite v2 media recorder (Playwright Chromium, 1920x1080 @ deviceScaleFactor 1).
 *
 * Records each segment defined in scripts/media/shots.json:
 * - Warms each pickup URL and awaits document.fonts.ready + initial animation settle
 *   behind a top-left magenta pre-roll sync square before rolling.
 * - Captures all Web Audio API sound effects (src/sound.ts) directly via an injected
 *   AudioContext PCM tap synchronized to the exact frame the pre-roll marker clears.
 * - Shows a simple visible cursor dot that glides to targets and rests in the margin
 *   during holds.
 * - Detects the exact video trimStartSec from the pre-roll sync square so video and
 *   audio stay aligned within <= 1 frame.
 *
 * Usage:
 *   node scripts/media/record.mjs [--video demo|walkthrough|all] [--base-url http://127.0.0.1:5181]
 */

import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { chromium } from 'playwright-core';

const execFileAsync = promisify(execFile);

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const DEFAULT_SHOTS = path.join(ROOT, 'scripts/media/shots.json');
const DEFAULT_OUT = path.join(ROOT, 'media/raw');
const DEFAULT_BASE_URL = process.env.BASE_URL || 'http://127.0.0.1:5181';
const FFMPEG_BIN = process.env.FFMPEG_BIN || 'ffmpeg';
const FFPROBE_BIN = process.env.FFPROBE_BIN || 'ffprobe';
const MAC_CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

function parseArgs(argv) {
  const opts = {
    video: 'all',
    baseUrl: DEFAULT_BASE_URL,
    shotsPath: DEFAULT_SHOTS,
    outDir: DEFAULT_OUT,
    crossfadeFrames: null,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--video' && argv[i + 1]) opts.video = argv[++i];
    else if (arg === '--base-url' && argv[i + 1]) opts.baseUrl = argv[++i];
    else if (arg === '--shots' && argv[i + 1]) opts.shotsPath = path.resolve(argv[++i]);
    else if (arg === '--out-dir' && argv[i + 1]) opts.outDir = path.resolve(argv[++i]);
    else if (arg === '--crossfade-frames' && argv[i + 1]) opts.crossfadeFrames = Number(argv[++i]);
    else if (arg === '--help' || arg === '-h') {
      console.log(
        'Usage: node scripts/media/record.mjs [--video demo|walkthrough|all] [--base-url URL] [--shots PATH] [--out-dir DIR] [--crossfade-frames 0..6]',
      );
      process.exit(0);
    }
  }
  if (opts.crossfadeFrames !== null && (!Number.isInteger(opts.crossfadeFrames) || opts.crossfadeFrames < 0 || opts.crossfadeFrames > 6)) {
    throw new Error(`--crossfade-frames must be an integer between 0 and 6 (got ${opts.crossfadeFrames})`);
  }
  opts.baseUrl = opts.baseUrl.replace(/\/+$/, '');
  return opts;
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, Math.max(0, ms)));
}

function encodeWavMono16(int16Buf, sampleRate) {
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
  const blockAlign = numChannels * (bitsPerSample / 8);
  const dataSize = int16Buf.byteLength;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16); // PCM chunk size
  header.writeUInt16LE(1, 20); // AudioFormat = PCM
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(dataSize, 40);
  return Buffer.concat([header, int16Buf]);
}

/**
 * Detect exact frame PTS where the top-left #ff00ff pre-roll sync square disappears.
 * Returns { trimStartSec, method, firstMagentaPts, firstCleanPts }.
 */
async function detectSyncTrimSec(webmPath, fallbackSec) {
  const scanSec = Math.max(8, Math.ceil(fallbackSec + 5));
  try {
    const [{ stdout: ptsOut }, { stdout: rgbOut }] = await Promise.all([
      execFileAsync(
        FFPROBE_BIN,
        [
          '-v',
          'error',
          '-select_streams',
          'v:0',
          '-read_intervals',
          `%+${scanSec}`,
          '-show_entries',
          'frame=pts_time,best_effort_timestamp_time',
          '-of',
          'csv=p=0',
          webmPath,
        ],
        { maxBuffer: 20 * 1024 * 1024 },
      ),
      execFileAsync(
        FFMPEG_BIN,
        [
          '-v',
          'error',
          '-t',
          String(scanSec),
          '-i',
          webmPath,
          '-vf',
          'crop=16:16:8:8,scale=1:1:flags=area',
          '-fps_mode',
          'passthrough',
          '-f',
          'rawvideo',
          '-pix_fmt',
          'rgb24',
          'pipe:1',
        ],
        { encoding: 'buffer', maxBuffer: 20 * 1024 * 1024 },
      ),
    ]);

    const ptsLines = ptsOut
      .trim()
      .split(/\r?\n/)
      .filter(Boolean)
      .map((line) => {
        const parts = line.split(',');
        const val = parseFloat(parts[0]) || parseFloat(parts[1]) || 0;
        return Number.isFinite(val) ? val : 0;
      });

    const frameCount = Math.min(ptsLines.length, Math.floor(rgbOut.length / 3));
    let seenMagenta = false;
    let firstMagentaPts = null;

    for (let i = 0; i < frameCount; i++) {
      const r = rgbOut[i * 3];
      const g = rgbOut[i * 3 + 1];
      const b = rgbOut[i * 3 + 2];
      const isMagenta = r > 175 && g < 95 && b > 175;
      if (isMagenta) {
        if (!seenMagenta) firstMagentaPts = ptsLines[i];
        seenMagenta = true;
      } else if (seenMagenta) {
        return {
          trimStartSec: ptsLines[i],
          method: 'sync-marker',
          firstMagentaPts,
          firstCleanPts: ptsLines[i],
        };
      }
    }
  } catch (err) {
    console.warn(`  [warn] sync-marker detection failed (${err.message}), using fallback`);
  }

  return {
    trimStartSec: fallbackSec,
    method: 'clock-fallback',
    firstMagentaPts: null,
    firstCleanPts: fallbackSec,
  };
}

/**
 * Browser init script injected before any app script runs:
 * 1. Places a 48x48 magenta sync marker at (0,0) for pre-roll trimming.
 * 2. Wraps AudioContext + AudioNode.prototype.connect to tap all Web Audio output
 *    into an exact sample-accurate Float32 PCM buffer without latency or codec drift.
 * 3. Adds a clean visible cursor dot overlay that rests in the margin during holds.
 */
function buildInitScript(cursorRest, showCursor = true) {
  return `(() => {
    // 1. Visual pre-roll sync marker
    const ensureSyncMarker = () => {
      if (window.__hiliteSyncCleared) return;
      if (document.getElementById('__hilite_sync_marker')) return;
      const el = document.createElement('div');
      el.id = '__hilite_sync_marker';
      el.style.cssText = [
        'position:fixed',
        'left:0',
        'top:0',
        'width:48px',
        'height:48px',
        'background:#ff00ff',
        'z-index:2147483647',
        'pointer-events:none',
      ].join(';');
      (document.body || document.documentElement).appendChild(el);
    };

    if (document.documentElement) ensureSyncMarker();
    document.addEventListener('DOMContentLoaded', ensureSyncMarker, { once: true });

    // 2. Web Audio PCM tap
    const NativeAC = window.AudioContext || window.webkitAudioContext;
    const origConnect = AudioNode.prototype.connect;
    const origStart = AudioScheduledSourceNode.prototype.start;

    const audioState = {
      ctx: null,
      sampleRate: 48000,
      tap: null,
      silentSink: null,
      processor: null,
      keepAlive: null,
      chunks: [],
      totalSamples: 0,
      lastCbCtxTime: 0,
      lastCbSamples: 0,
      rollStartSample: 0,
      rollStartPerf: 0,
      rollStartCtxTime: 0,
      events: [],
    };

    function getSharedCtx() {
      if (audioState.ctx && audioState.ctx.state !== 'closed') return audioState.ctx;
      if (!NativeAC) return null;
      const ctx = new NativeAC({ sampleRate: 48000 });
      audioState.ctx = ctx;
      audioState.sampleRate = ctx.sampleRate || 48000;

      const tap = ctx.createGain();
      tap.gain.value = 1;
      const processor = ctx.createScriptProcessor(1024, 1, 1);
      const silentSink = ctx.createGain();
      silentSink.gain.value = 0;

      // Constant zero signal keeps ScriptProcessorNode actively pulling every quantum
      const keepAlive = ctx.createConstantSource();
      keepAlive.offset.value = 0;
      origConnect.call(keepAlive, tap);
      keepAlive.start(0);

      origConnect.call(tap, processor);
      origConnect.call(processor, silentSink);
      origConnect.call(silentSink, ctx.destination);

      processor.onaudioprocess = (ev) => {
        const input = ev.inputBuffer.getChannelData(0);
        audioState.chunks.push(new Float32Array(input));
        audioState.totalSamples += input.length;
        audioState.lastCbCtxTime = ctx.currentTime;
        audioState.lastCbSamples = audioState.totalSamples;
      };

      audioState.tap = tap;
      audioState.processor = processor;
      audioState.silentSink = silentSink;
      audioState.keepAlive = keepAlive;
      return ctx;
    }

    AudioNode.prototype.connect = function patchedConnect(...args) {
      const target = args[0];
      const res = origConnect.apply(this, args);
      if (
        audioState.ctx &&
        audioState.tap &&
        target === audioState.ctx.destination &&
        this !== audioState.silentSink &&
        this !== audioState.processor
      ) {
        try {
          origConnect.call(this, audioState.tap);
        } catch {
          // ignore already-connected or incompatible node
        }
      }
      return res;
    };

    AudioScheduledSourceNode.prototype.start = function patchedStart(when, ...rest) {
      try {
        if (this !== audioState.keepAlive && audioState.ctx) {
          const schedCtx = typeof when === 'number' && Number.isFinite(when) ? when : audioState.ctx.currentTime;
          audioState.events.push({
            type: this.constructor?.name || 'Source',
            perfMs: performance.now(),
            ctxTime: schedCtx,
            freq: this.frequency ? this.frequency.value : null,
          });
        }
      } catch {
        // never break app audio
      }
      return origStart.call(this, when, ...rest);
    };

    if (NativeAC) {
      function WrappedAudioContext() {
        const ctx = getSharedCtx();
        if (ctx && ctx.state === 'suspended') {
          void ctx.resume().catch(() => {});
        }
        return ctx;
      }
      WrappedAudioContext.prototype = NativeAC.prototype;
      window.AudioContext = WrappedAudioContext;
      if ('webkitAudioContext' in window) {
        window.webkitAudioContext = WrappedAudioContext;
      }
    }

    // 3. Visible cursor dot overlay (hidden on segments with zero pointer actions)
    const cursor = {
      enabled: ${JSON.stringify(Boolean(showCursor))},
      x: ${JSON.stringify(cursorRest.x)},
      y: ${JSON.stringify(cursorRest.y)},
      restX: ${JSON.stringify(cursorRest.x)},
      restY: ${JSON.stringify(cursorRest.y)},
      el: null,
      ring: null,
      animToken: 0,
    };

    const ensureCursor = () => {
      if (!cursor.enabled) return;
      if (cursor.el && cursor.el.isConnected) return;
      const root = document.body || document.documentElement;
      if (!root) return;

      const dot = document.createElement('div');
      dot.id = '__hilite_cursor';
      dot.style.cssText = [
        'position:fixed',
        'left:0',
        'top:0',
        'width:22px',
        'height:22px',
        'border-radius:999px',
        'background:rgba(43,35,80,0.9)',
        'border:3px solid #fff8ec',
        'box-shadow:0 3px 10px rgba(20,14,42,0.34)',
        'pointer-events:none',
        'z-index:2147483640',
        'will-change:transform',
        'transform:translate3d(' + cursor.x + 'px,' + cursor.y + 'px,0) translate(-50%,-50%)',
      ].join(';');

      const ring = document.createElement('div');
      ring.id = '__hilite_cursor_ring';
      ring.style.cssText = [
        'position:fixed',
        'left:0',
        'top:0',
        'width:22px',
        'height:22px',
        'border-radius:999px',
        'border:4px solid #e4ff3a',
        'opacity:0',
        'pointer-events:none',
        'z-index:2147483639',
        'will-change:transform,opacity',
        'transform:translate3d(' + cursor.x + 'px,' + cursor.y + 'px,0) translate(-50%,-50%) scale(1)',
      ].join(';');

      root.appendChild(ring);
      root.appendChild(dot);
      cursor.el = dot;
      cursor.ring = ring;
    };

    const renderCursor = (scale = 1) => {
      if (!cursor.enabled) return;
      ensureCursor();
      if (!cursor.el) return;
      cursor.el.style.transform =
        'translate3d(' + cursor.x.toFixed(1) + 'px,' + cursor.y.toFixed(1) + 'px,0) translate(-50%,-50%) scale(' + scale + ')';
    };

    const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

    window.__hiliteCursor = {
      moveTo(tx, ty, durMs = 240) {
        if (!cursor.enabled) return Promise.resolve();
        ensureCursor();
        const token = ++cursor.animToken;
        const sx = cursor.x;
        const sy = cursor.y;
        if (durMs <= 0 || (Math.hypot(tx - sx, ty - sy) < 1)) {
          cursor.x = tx;
          cursor.y = ty;
          renderCursor(1);
          return Promise.resolve();
        }
        return new Promise((resolve) => {
          const t0 = performance.now();
          const tick = (now) => {
            if (token !== cursor.animToken) return resolve();
            const p = Math.min(1, (now - t0) / durMs);
            const e = easeInOutCubic(p);
            cursor.x = sx + (tx - sx) * e;
            cursor.y = sy + (ty - sy) * e;
            renderCursor(1);
            if (p < 1) requestAnimationFrame(tick);
            else resolve();
          };
          requestAnimationFrame(tick);
        });
      },
      pulseClick() {
        if (!cursor.enabled) return;
        ensureCursor();
        renderCursor(0.76);
        setTimeout(() => renderCursor(1), 95);
        if (cursor.ring) {
          cursor.ring.animate(
            [
              {
                transform: 'translate3d(' + cursor.x.toFixed(1) + 'px,' + cursor.y.toFixed(1) + 'px,0) translate(-50%,-50%) scale(0.9)',
                opacity: 0.9,
              },
              {
                transform: 'translate3d(' + cursor.x.toFixed(1) + 'px,' + cursor.y.toFixed(1) + 'px,0) translate(-50%,-50%) scale(2.4)',
                opacity: 0,
              },
            ],
            { duration: 260, easing: 'ease-out', fill: 'forwards' },
          );
        }
      },
      rest(durMs = 240) {
        if (!cursor.enabled) return Promise.resolve();
        return this.moveTo(cursor.restX, cursor.restY, durMs);
      },
    };

    // 4. Sync start & audio export API
    window.__hiliteMedia = {
      async warmAudio() {
        ensureSyncMarker();
        ensureCursor();
        renderCursor(1);
        const ctx = getSharedCtx();
        if (ctx && ctx.state === 'suspended') {
          await ctx.resume().catch(() => {});
        }
        // Wait briefly so at least 2 audio quanta have flowed
        const startSamples = audioState.totalSamples;
        const t0 = performance.now();
        while (audioState.totalSamples <= startSamples + 1024 && performance.now() - t0 < 400) {
          await new Promise((r) => setTimeout(r, 15));
        }
        return {
          state: ctx?.state || 'none',
          sampleRate: audioState.sampleRate,
          totalSamples: audioState.totalSamples,
        };
      },
      startRoll() {
        ensureCursor();
        renderCursor(1);
        return new Promise((resolve) => {
          requestAnimationFrame(() => {
            window.__hiliteSyncCleared = true;
            const marker = document.getElementById('__hilite_sync_marker');
            if (marker) marker.remove();

            const ctx = audioState.ctx;
            const nowCtx = ctx ? ctx.currentTime : 0;
            const interpDelta =
              ctx && audioState.lastCbSamples > 0
                ? Math.max(0, Math.min(4096, Math.round((nowCtx - audioState.lastCbCtxTime) * audioState.sampleRate)))
                : 0;
            audioState.rollStartSample = audioState.lastCbSamples + interpDelta;
            audioState.rollStartPerf = performance.now();
            audioState.rollStartCtxTime = nowCtx;

            resolve({
              rollStartPerf: audioState.rollStartPerf,
              rollStartCtxTime: audioState.rollStartCtxTime,
              rollStartSample: audioState.rollStartSample,
              sampleRate: audioState.sampleRate,
            });
          });
        });
      },
      exportAudio(targetDurationSec) {
        const sr = audioState.sampleRate;
        const startSample = audioState.rollStartSample;
        const wantedSamples = Math.max(1, Math.ceil(targetDurationSec * sr));

        // Flatten captured chunks into a single Float32 slice starting at startSample
        const out = new Int16Array(wantedSamples);
        let readPos = 0;
        let peak = 0;

        for (const chunk of audioState.chunks) {
          const chunkStart = readPos;
          const chunkEnd = readPos + chunk.length;
          readPos = chunkEnd;
          if (chunkEnd <= startSample) continue;
          const copyStart = Math.max(chunkStart, startSample);
          const copyEnd = Math.min(chunkEnd, startSample + wantedSamples);
          if (copyStart >= copyEnd) break;
          for (let i = copyStart; i < copyEnd; i++) {
            const sample = Math.max(-1, Math.min(1, chunk[i - chunkStart]));
            const abs = Math.abs(sample);
            if (abs > peak) peak = abs;
            out[i - startSample] = sample < 0 ? Math.round(sample * 32768) : Math.round(sample * 32767);
          }
        }

        // Convert Int16Array to base64 in chunks to avoid call-stack overflow
        const bytes = new Uint8Array(out.buffer);
        const parts = [];
        const step = 32768;
        for (let i = 0; i < bytes.length; i += step) {
          parts.push(String.fromCharCode(...bytes.subarray(i, Math.min(bytes.length, i + step))));
        }

        const relEvents = audioState.events
          .filter((e) => e.ctxTime >= audioState.rollStartCtxTime - 0.05)
          .map((e) => ({
            type: e.type,
            sec: Number((e.ctxTime - audioState.rollStartCtxTime).toFixed(3)),
            perfSec: Number(((e.perfMs - audioState.rollStartPerf) / 1000).toFixed(3)),
            freq: e.freq ? Math.round(e.freq) : null,
          }));

        return {
          sampleRate: sr,
          samples: wantedSamples,
          durationSec: Number((wantedSamples / sr).toFixed(4)),
          peakLinear: Number(peak.toFixed(5)),
          peakDb: peak > 0 ? Number((20 * Math.log10(peak)).toFixed(2)) : -Infinity,
          base64: btoa(parts.join('')),
          events: relEvents,
        };
      },
    };
  })();`;
}

async function waitUntilElapsed(startMs, targetSec) {
  const remaining = targetSec * 1000 - (performance.now() - startMs);
  if (remaining > 0) await sleep(remaining);
}

async function recordSegment(browser, baseUrl, videoKey, segment, segIndex, totalSegments, config, outDir, opts) {
  const { viewport, fps, cursor } = config.defaults;
  const crossfadeFrames = Math.max(
    0,
    Math.min(6, opts.crossfadeFrames ?? config.videos[videoKey].crossfadeFrames ?? config.defaults.crossfadeFrames ?? 0),
  );
  const crossfadeSec = crossfadeFrames / fps;
  const isLast = segIndex === totalSegments - 1;
  const tailPadSec = isLast ? 0 : crossfadeSec;
  const exactDurationSec = Number((segment.durationSec + tailPadSec).toFixed(4));
  const recordBufferSec = exactDurationSec + 0.6;
  const actions = segment.actions || [];
  const hasPointerActions = actions.some((a) => a.type === 'click' || a.type === 'type');

  const segDir = path.join(outDir, 'segments', videoKey);
  const tmpVideoDir = path.join(segDir, `_tmp_${segment.id}`);
  await mkdir(segDir, { recursive: true });
  await rm(tmpVideoDir, { recursive: true, force: true });
  await mkdir(tmpVideoDir, { recursive: true });

  const url = `${baseUrl}${segment.pickup}`;
  console.log(`\n[${videoKey}/${segment.id}] Recording ${segment.name} (${exactDurationSec.toFixed(2)} s)`);
  console.log(`  URL: ${url}`);

  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    deviceScaleFactor: viewport.deviceScaleFactor ?? 1,
    permissions: ['clipboard-read', 'clipboard-write'],
    recordVideo: {
      dir: tmpVideoDir,
      size: { width: viewport.width, height: viewport.height },
    },
  });

  await context.addInitScript(buildInitScript(cursor.rest, hasPointerActions));

  const pageErrors = [];
  const contextStartMs = performance.now();
  const page = await context.newPage();
  page.on('console', (msg) => {
    if (msg.type() === 'error') pageErrors.push(`console: ${msg.text()}`);
  });
  page.on('pageerror', (err) => pageErrors.push(`pageerror: ${err.message}`));

  // Load pickup and settle behind the pre-roll sync marker
  await page.goto(url, { waitUntil: 'networkidle' });
  if (segment.waitFor) {
    await page.locator(segment.waitFor).first().waitFor({ state: 'visible', timeout: 15000 });
  }
  await page.evaluate(async () => {
    await document.fonts.ready;
    // Wait for initial finite entrance animations (e.g. Situation enter-hop) to settle
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const finite = document.getAnimations().filter((a) => {
      const t = a.effect?.getComputedTiming();
      return t && t.iterations !== Infinity && a.playState === 'running';
    });
    await Promise.race([
      Promise.allSettled(finite.map((a) => a.finished)),
      new Promise((r) => setTimeout(r, 900)),
    ]);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  });

  // Warm the Web Audio tap while still behind the magenta pre-roll marker
  const audioWarm = await page.evaluate(() => window.__hiliteMedia.warmAudio());
  // Hold the magenta sync marker for >= 250 ms so Playwright's WebM encoder definitely writes magenta frames
  await sleep(280);

  // Start rolling: clears magenta sync square and anchors audio sample 0 on the exact same rAF
  const approxTrimStartSec = (performance.now() - contextStartMs) / 1000;
  const rollInfo = await page.evaluate(() => window.__hiliteMedia.startRoll());
  const rollStartMs = performance.now();

  const actionLog = [];
  const moveMs = cursor.moveMs ?? 240;
  const returnDelayMs = cursor.returnDelayMs ?? 90;
  const directNextThresholdSec = 0.75;
  let restTimer = null;
  let moveStraightToNext = false;

  const cancelPendingRest = () => {
    if (restTimer) {
      clearTimeout(restTimer);
      restTimer = null;
    }
  };

  const scheduleReturnToMargin = (delayMs = returnDelayMs) => {
    if (!hasPointerActions) return;
    cancelPendingRest();
    restTimer = setTimeout(() => {
      restTimer = null;
      void page.mouse.move(cursor.rest.x, cursor.rest.y).catch(() => {});
      void page.evaluate((dur) => window.__hiliteCursor.rest(dur), moveMs).catch(() => {});
    }, delayMs);
  };

  for (let i = 0; i < actions.length; i++) {
    const act = actions[i];
    const nextPointerAct = actions.slice(i + 1).find((a) => a.type === 'click' || a.type === 'type');

    if (act.type === 'click') {
      if (moveStraightToNext) {
        // Short back-to-back click: leave previous click right after pulse and glide straight to the next target
        moveStraightToNext = false;
        await sleep(returnDelayMs);
      } else {
        // Begin gliding slightly before the scheduled click timestamp so click lands right on beat
        const glideLeadSec = Math.min(moveMs / 1000, Math.max(0.05, act.at - (performance.now() - rollStartMs) / 1000));
        await waitUntilElapsed(rollStartMs, Math.max(0, act.at - glideLeadSec));
      }
      cancelPendingRest();

      const loc = page.locator(act.selector).first();
      await loc.waitFor({ state: 'visible', timeout: 10000 });
      const box = await loc.boundingBox();
      if (!box) throw new Error(`Element ${act.selector} has no bounding box`);
      const tx = box.x + box.width / 2;
      const ty = box.y + box.height / 2;

      const remainingForGlide = Math.max(60, Math.min(moveMs, act.at * 1000 - (performance.now() - rollStartMs)));
      await page.evaluate(({ x, y, dur }) => window.__hiliteCursor.moveTo(x, y, dur), {
        x: tx,
        y: ty,
        dur: remainingForGlide,
      });

      await waitUntilElapsed(rollStartMs, act.at);
      const actualSec = (performance.now() - rollStartMs) / 1000;
      await page.evaluate(() => window.__hiliteCursor.pulseClick());
      await page.mouse.click(tx, ty);
      actionLog.push({ ...act, actualSec: Number(actualSec.toFixed(3)) });
      console.log(`  @${actualSec.toFixed(2)}s (plan ${act.at.toFixed(2)}s) click ${act.label || act.selector}`);

      // Return cursor straight to right margin between clicks, or move straight to next target on tight pairs
      const gapToNext = nextPointerAct ? nextPointerAct.at - actualSec : 99;
      if (gapToNext > directNextThresholdSec) {
        scheduleReturnToMargin(returnDelayMs);
      } else if (nextPointerAct) {
        moveStraightToNext = true;
      }
    } else if (act.type === 'keypress') {
      await waitUntilElapsed(rollStartMs, act.at);
      const actualSec = (performance.now() - rollStartMs) / 1000;
      await page.keyboard.press(act.key);
      actionLog.push({ ...act, actualSec: Number(actualSec.toFixed(3)) });
      console.log(`  @${actualSec.toFixed(2)}s (plan ${act.at.toFixed(2)}s) keypress ${act.key} (${act.label || ''})`);
    } else if (act.type === 'type') {
      if (moveStraightToNext) {
        moveStraightToNext = false;
        await sleep(returnDelayMs);
      } else {
        const glideLeadSec = moveMs / 1000;
        await waitUntilElapsed(rollStartMs, Math.max(0, act.at - glideLeadSec));
      }
      cancelPendingRest();

      const loc = page.locator(act.selector).first();
      await loc.waitFor({ state: 'visible', timeout: 10000 });
      const box = await loc.boundingBox();
      if (!box) throw new Error(`Input ${act.selector} has no bounding box`);
      const tx = box.x + Math.min(box.width * 0.5, 220);
      const ty = box.y + box.height * 0.5;

      const remainingForGlide = Math.max(60, Math.min(moveMs, act.at * 1000 - (performance.now() - rollStartMs)));
      await page.evaluate(({ x, y, dur }) => window.__hiliteCursor.moveTo(x, y, dur), {
        x: tx,
        y: ty,
        dur: remainingForGlide,
      });

      await waitUntilElapsed(rollStartMs, act.at);
      const actualSec = (performance.now() - rollStartMs) / 1000;
      await page.evaluate(() => window.__hiliteCursor.pulseClick());
      await page.mouse.click(tx, ty);

      if (act.clearFirst) {
        await loc.evaluate((el) => {
          el.focus();
          if (typeof el.select === 'function') el.select();
        });
        await page.keyboard.press('Backspace');
      }

      // Park cursor in the right margin immediately while typing so it never obscures text
      void page.mouse.move(cursor.rest.x, cursor.rest.y).catch(() => {});
      void page.evaluate((dur) => window.__hiliteCursor.rest(dur), moveMs).catch(() => {});

      const text = act.text || '';
      const totalTypeMs = Math.max(400, (act.durationSec ?? 4.0) * 1000);
      const typeStartMs = performance.now();
      for (let c = 0; c < text.length; c++) {
        const targetCharMs = typeStartMs + (totalTypeMs * c) / Math.max(1, text.length);
        const waitMs = targetCharMs - performance.now();
        if (waitMs > 0) await sleep(waitMs);
        await page.keyboard.type(text[c]);
      }
      const finishSec = (performance.now() - rollStartMs) / 1000;
      actionLog.push({
        ...act,
        actualSec: Number(actualSec.toFixed(3)),
        finishedSec: Number(finishSec.toFixed(3)),
      });
      console.log(
        `  @${actualSec.toFixed(2)}s..${finishSec.toFixed(2)}s (plan ${act.at.toFixed(2)}s) type "${text}"`,
      );
    } else if (act.type === 'wait') {
      await waitUntilElapsed(rollStartMs, act.at);
      actionLog.push({ ...act, actualSec: Number(((performance.now() - rollStartMs) / 1000).toFixed(3)) });
    }
  }

  // Ensure cursor is parked cleanly in the margin for the final hold
  if (hasPointerActions) {
    cancelPendingRest();
    await sleep(returnDelayMs);
    await page.mouse.move(cursor.rest.x, cursor.rest.y).catch(() => {});
    await page.evaluate((dur) => window.__hiliteCursor.rest(dur), moveMs).catch(() => {});
  }

  // Hold through the exact segment duration + tail pad + safety buffer
  await waitUntilElapsed(rollStartMs, recordBufferSec);

  // Export captured Web Audio PCM before closing the page
  const audioDump = await page.evaluate((dur) => window.__hiliteMedia.exportAudio(dur), exactDurationSec);
  const rawVideoPath = await page.video().path();

  await page.close();
  await context.close();

  const webmOut = path.join(segDir, `${segment.id}.webm`);
  const wavOut = path.join(segDir, `${segment.id}.wav`);
  const metaOut = path.join(segDir, `${segment.id}.meta.json`);

  await rm(webmOut, { force: true });
  await rename(rawVideoPath, webmOut);
  await rm(tmpVideoDir, { recursive: true, force: true });

  const pcmBuf = Buffer.from(audioDump.base64, 'base64');
  await writeFile(wavOut, encodeWavMono16(pcmBuf, audioDump.sampleRate));

  const sync = await detectSyncTrimSec(webmOut, approxTrimStartSec);

  const meta = {
    videoKey,
    segmentId: segment.id,
    name: segment.name,
    pickup: segment.pickup,
    url,
    nominalDurationSec: segment.durationSec,
    tailPadSec: Number(tailPadSec.toFixed(4)),
    exactDurationSec,
    trimStartSec: Number(sync.trimStartSec.toFixed(4)),
    syncMethod: sync.method,
    approxTrimStartSec: Number(approxTrimStartSec.toFixed(4)),
    firstMagentaPts: sync.firstMagentaPts,
    audioWarm,
    rollInfo,
    audio: {
      wavPath: path.relative(ROOT, wavOut),
      sampleRate: audioDump.sampleRate,
      durationSec: audioDump.durationSec,
      peakLinear: audioDump.peakLinear,
      peakDb: Number.isFinite(audioDump.peakDb) ? audioDump.peakDb : null,
      eventCount: audioDump.events.length,
      events: audioDump.events,
    },
    video: {
      webmPath: path.relative(ROOT, webmOut),
      width: viewport.width,
      height: viewport.height,
    },
    actions: actionLog,
    expectedAudio: segment.expectedAudio || [],
    pageErrors,
  };

  await writeFile(metaOut, JSON.stringify(meta, null, 2) + '\n');

  console.log(
    `  Saved ${path.relative(ROOT, webmOut)} (trimStart=${meta.trimStartSec}s via ${sync.method}) + ${path.relative(ROOT, wavOut)} (peak=${meta.audio.peakDb ?? 'silent'} dB, ${audioDump.events.length} audio triggers)`,
  );
  if (pageErrors.length) {
    console.warn(`  [warn] Page errors during ${segment.id}:`, pageErrors);
  }
  return meta;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const config = JSON.parse(await readFile(opts.shotsPath, 'utf8'));

  // Verify target server is reachable before launching browser
  try {
    const res = await fetch(opts.baseUrl);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
  } catch (err) {
    console.error(`Error: BASE_URL ${opts.baseUrl} is not reachable (${err.message}).`);
    process.exit(1);
  }

  const videoKeys =
    opts.video === 'all'
      ? Object.keys(config.videos)
      : opts.video.split(',').map((s) => s.trim()).filter(Boolean);

  for (const k of videoKeys) {
    if (!config.videos[k]) {
      console.error(`Unknown video "${k}". Available: ${Object.keys(config.videos).join(', ')}`);
      process.exit(1);
    }
  }

  const launchOpts = {
    headless: true,
    args: [
      '--autoplay-policy=no-user-gesture-required',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--disable-backgrounding-occluded-windows',
      '--font-render-hinting=none',
    ],
  };
  const chromePath = process.env.CHROME_PATH || (existsSync(MAC_CHROME) ? MAC_CHROME : undefined);
  if (chromePath) launchOpts.executablePath = chromePath;

  console.log(`Launching Chromium (${chromePath || 'playwright-bundled'}) against ${opts.baseUrl}`);
  const browser = await chromium.launch(launchOpts);

  try {
    // Quick browser/GPU/font warmup pass before recording segments
    const warmCtx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    const warmPage = await warmCtx.newPage();
    await warmPage.goto(`${opts.baseUrl}/?demo=1&clean=1&screen=lock&stage=1`, { waitUntil: 'networkidle' });
    await warmPage.evaluate(() => document.fonts.ready);
    await warmCtx.close();

    for (const videoKey of videoKeys) {
      const videoSpec = config.videos[videoKey];
      const results = [];
      for (let i = 0; i < videoSpec.segments.length; i++) {
        const meta = await recordSegment(
          browser,
          opts.baseUrl,
          videoKey,
          videoSpec.segments[i],
          i,
          videoSpec.segments.length,
          config,
          opts.outDir,
          opts,
        );
        results.push(meta);
      }

      const manifestPath = path.join(opts.outDir, 'segments', videoKey, 'recording.json');
      await writeFile(
        manifestPath,
        JSON.stringify(
          {
            recordedAt: new Date().toISOString(),
            baseUrl: opts.baseUrl,
            videoKey,
            targetDurationSec: videoSpec.targetDurationSec,
            segments: results,
          },
          null,
          2,
        ) + '\n',
      );
      console.log(`\nWrote recording manifest: ${path.relative(ROOT, manifestPath)}`);
    }
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
