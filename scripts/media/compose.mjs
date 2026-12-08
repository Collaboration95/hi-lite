#!/usr/bin/env node
/**
 * Hi-Lite v2 media compositor (FFmpeg).
 *
 * - Trims each recorded segment to its exact frame-synced start/duration (NO zoom,
 *   scale-up, crop, pan, or Ken Burns: every frame is full 1920x1080).
 * - Concats segments with hard cuts by default (crossfadeFrames 0; optional <=6-frame crossfade via xfade + acrossfade).
 * - Renders high-contrast rounded pill overlays using the local OFL fonts in
 *   scripts/media/fonts/ (Fredoka + Titan One) and composites them cleanly via FFmpeg
 *   overlay (with optional drawtext fallback if FFmpeg was built with libfreetype).
 * - Places "Dramatised demo" top-right (64 px from top & right, ~28 px) for the whole clip,
 *   and action/source callouts lower-left (~x72, y920).
 * - Muxes synced Web Audio SFX + optional locally-synthesised soft ambient pad (>=18 dB
 *   below app sounds, completely muted during Crisis Bridge windows).
 * - Loudness-normalises to -16 LUFS, outputs H.264 yuv420p 30 fps + AAC, <=50 MB.
 *
 * Usage:
 *   node scripts/media/compose.mjs [--video demo|walkthrough|all] [--no-music]
 */

import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { chromium } from 'playwright-core';

const execFileAsync = promisify(execFile);

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const DEFAULT_SHOTS = path.join(ROOT, 'scripts/media/shots.json');
const DEFAULT_RAW = path.join(ROOT, 'media/raw');
const FONTS_DIR = path.join(ROOT, 'scripts/media/fonts');
const FFMPEG_BIN = process.env.FFMPEG_BIN || 'ffmpeg';
const FFPROBE_BIN = process.env.FFPROBE_BIN || 'ffprobe';
const MAC_CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const MAX_BYTES = 50 * 1024 * 1024;

function parseArgs(argv) {
  const opts = {
    video: 'all',
    shotsPath: DEFAULT_SHOTS,
    rawDir: DEFAULT_RAW,
    music: true,
    renderer: 'auto', // auto | pill | drawtext
    crossfadeFrames: null,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--video' && argv[i + 1]) opts.video = argv[++i];
    else if (arg === '--shots' && argv[i + 1]) opts.shotsPath = path.resolve(argv[++i]);
    else if (arg === '--raw-dir' && argv[i + 1]) opts.rawDir = path.resolve(argv[++i]);
    else if (arg === '--no-music') opts.music = false;
    else if (arg === '--renderer' && argv[i + 1]) opts.renderer = argv[++i];
    else if (arg === '--crossfade-frames' && argv[i + 1]) opts.crossfadeFrames = Number(argv[++i]);
    else if (arg === '--help' || arg === '-h') {
      console.log(
        'Usage: node scripts/media/compose.mjs [--video demo|walkthrough|all] [--no-music] [--renderer auto|pill|drawtext] [--crossfade-frames 0..6]',
      );
      process.exit(0);
    }
  }
  if (opts.crossfadeFrames !== null && (!Number.isInteger(opts.crossfadeFrames) || opts.crossfadeFrames < 0 || opts.crossfadeFrames > 6)) {
    throw new Error(`--crossfade-frames must be an integer between 0 and 6 (got ${opts.crossfadeFrames})`);
  }
  return opts;
}

async function runCmd(bin, args, label) {
  try {
    return await execFileAsync(bin, args, { maxBuffer: 50 * 1024 * 1024 });
  } catch (err) {
    const stderr = err.stderr ? `\n${err.stderr.toString().slice(-2500)}` : '';
    throw new Error(`${label || bin} failed (code ${err.code}): ${err.message}${stderr}`);
  }
}

async function ffmpegHasDrawtext() {
  try {
    const { stdout } = await execFileAsync(FFMPEG_BIN, ['-hide_banner', '-filters'], { maxBuffer: 10 * 1024 * 1024 });
    return /\bdrawtext\b/.test(stdout);
  } catch {
    return false;
  }
}

async function probeMedia(filePath) {
  const { stdout } = await runCmd(
    FFPROBE_BIN,
    ['-v', 'error', '-show_format', '-show_streams', '-of', 'json', filePath],
    `ffprobe ${path.basename(filePath)}`,
  );
  return JSON.parse(stdout);
}

/**
 * Render crisp, high-contrast rounded pill PNGs using the local OFL Fredoka & Titan One
 * TTFs in scripts/media/fonts/. This matches Hi-Lite's Prompt Fu visual language and works
 * identically whether or not FFmpeg was compiled with libfreetype/drawtext.
 */
async function renderOverlayPills(specs, overlayDir) {
  await mkdir(overlayDir, { recursive: true });
  const fredokaPath = path.join(FONTS_DIR, 'Fredoka.ttf');
  const titanPath = path.join(FONTS_DIR, 'TitanOne-Regular.ttf');
  if (!existsSync(fredokaPath)) {
    throw new Error(`Missing font ${fredokaPath}. Download Google Fonts Fredoka TTF first.`);
  }
  const fredokaB64 = (await readFile(fredokaPath)).toString('base64');
  const titanB64 = existsSync(titanPath) ? (await readFile(titanPath)).toString('base64') : '';

  const launchOpts = { headless: true };
  const chromePath = process.env.CHROME_PATH || (existsSync(MAC_CHROME) ? MAC_CHROME : undefined);
  if (chromePath) launchOpts.executablePath = chromePath;

  const browser = await chromium.launch(launchOpts);
  const rendered = [];

  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 260 }, deviceScaleFactor: 1 });
    await page.setContent(`<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  @font-face {
    font-family: 'FredokaLocal';
    src: url(data:font/ttf;base64,${fredokaB64}) format('truetype');
    font-weight: 300 700;
    font-style: normal;
  }
  ${
    titanB64
      ? `@font-face {
    font-family: 'TitanLocal';
    src: url(data:font/ttf;base64,${titanB64}) format('truetype');
    font-weight: 400;
    font-style: normal;
  }`
      : ''
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { background: transparent; overflow: hidden; }
  .wrap {
    display: inline-flex;
    padding: 4px 6px 10px 4px;
    background: transparent;
  }
  .pill {
    display: inline-flex;
    align-items: center;
    gap: 12px;
    font-family: 'FredokaLocal', sans-serif;
    font-weight: 600;
    line-height: 1.15;
    letter-spacing: 0.01em;
    white-space: nowrap;
    -webkit-font-smoothing: antialiased;
  }
  .pill-dramatised {
    font-size: 28px;
    padding: 10px 22px;
    border-radius: 999px;
    background: #2b2350;
    color: #fff8ec;
    border: 3px solid #fff8ec;
    box-shadow: 0 4px 0 rgba(18, 13, 42, 0.55);
  }
  .pill-callout {
    font-size: 30px;
    padding: 11px 22px;
    border-radius: 18px;
    background: #fffdf8;
    color: #2b2350;
    border: 3px solid #2b2350;
    box-shadow: 0 4px 0 #2b2350;
  }
  .pill-callout.has-subtext {
    align-items: flex-start;
    padding: 12px 24px;
  }
  .pill-callout.has-subtext .dot {
    margin-top: 11px;
  }
  .pill-text-col {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .pill-subtext {
    font-size: 22px;
    font-weight: 500;
    line-height: 1.2;
    color: #463c6e;
    white-space: nowrap;
  }
  .pill-callout.is-calm {
    background: #f6f6f8;
    color: #25213b;
    border-color: #25213b;
    box-shadow: 0 4px 0 #25213b;
  }
  .dot {
    width: 12px;
    height: 12px;
    border-radius: 999px;
    background: #e4ff3a;
    border: 2.5px solid #2b2350;
    flex: none;
  }
  .pill-callout.is-calm .dot {
    display: none;
  }
</style>
</head>
<body><div id="mount"></div></body>
</html>`);

    await page.evaluate(() => document.fonts.ready);

    for (const spec of specs) {
      const pngPath = path.join(overlayDir, `${spec.id}.png`);
      await page.evaluate(
        ({ kind, text, subtext, fontSize, calm }) => {
          const mount = document.getElementById('mount');
          mount.innerHTML = '';
          const wrap = document.createElement('div');
          wrap.className = 'wrap';
          const pill = document.createElement('div');
          pill.className =
            kind === 'dramatised'
              ? 'pill pill-dramatised'
              : `pill pill-callout${calm ? ' is-calm' : ''}${subtext ? ' has-subtext' : ''}`;
          if (fontSize) pill.style.fontSize = `${fontSize}px`;
          if (kind !== 'dramatised') {
            const dot = document.createElement('span');
            dot.className = 'dot';
            pill.appendChild(dot);
          }
          if (subtext) {
            const col = document.createElement('div');
            col.className = 'pill-text-col';
            const mainSpan = document.createElement('span');
            mainSpan.textContent = text;
            const subSpan = document.createElement('span');
            subSpan.className = 'pill-subtext';
            subSpan.textContent = subtext;
            col.appendChild(mainSpan);
            col.appendChild(subSpan);
            pill.appendChild(col);
          } else {
            const span = document.createElement('span');
            span.textContent = text;
            pill.appendChild(span);
          }
          wrap.appendChild(pill);
          mount.appendChild(wrap);
        },
        {
          kind: spec.kind,
          text: spec.text,
          subtext: spec.subtext || '',
          fontSize: spec.fontSize,
          calm: Boolean(spec.calm),
        },
      );

      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      const wrapLoc = page.locator('#mount .wrap');
      const box = await wrapLoc.boundingBox();
      await wrapLoc.screenshot({ path: pngPath, omitBackground: true });
      rendered.push({
        ...spec,
        pngPath,
        width: Math.ceil(box.width),
        height: Math.ceil(box.height),
      });
    }
  } finally {
    await browser.close();
  }

  return rendered;
}

/**
 * Measure audio stats (mean_volume, max_volume) using ffmpeg volumedetect.
 */
async function measureVolume(audioPath) {
  const { stderr } = await runCmd(
    FFMPEG_BIN,
    ['-hide_banner', '-i', audioPath, '-af', 'volumedetect', '-f', 'null', '-'],
    'volumedetect',
  );
  const maxMatch = stderr.match(/max_volume:\s*([-\d.]+)\s*dB/);
  const meanMatch = stderr.match(/mean_volume:\s*([-\d.]+)\s*dB/);
  return {
    maxDb: maxMatch ? parseFloat(maxMatch[1]) : -91,
    meanDb: meanMatch ? parseFloat(meanMatch[1]) : -91,
  };
}

/**
 * Measure EBU R128 loudnorm parameters for two-pass loudness normalisation.
 */
async function measureLoudnorm(audioPath) {
  const { stderr } = await runCmd(
    FFMPEG_BIN,
    ['-hide_banner', '-i', audioPath, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'],
    'loudnorm pass 1',
  );
  const jsonStart = stderr.lastIndexOf('{');
  const jsonEnd = stderr.lastIndexOf('}');
  if (jsonStart < 0 || jsonEnd < 0) return null;
  try {
    return JSON.parse(stderr.slice(jsonStart, jsonEnd + 1));
  } catch {
    return null;
  }
}

/**
 * Generate a soft, warm locally-synthesised ambient pad with FFmpeg aevalsrc.
 * Pure gentle sine harmonics (C3/G3/D4/E4/B4) low-passed at 600 Hz, with smooth
 * mute envelopes over any crisis bridge windows.
 */
async function generateLocalPad(outWav, durationSec, targetPeakDb, muteWindows = []) {
  // Soft Cmaj9 drone with gentle slow breathing LFO
  const expr = [
    '0.30*sin(2*PI*130.81*t)*(0.85+0.15*sin(2*PI*0.09*t))',
    '0.24*sin(2*PI*196.00*t)*(0.85+0.15*sin(2*PI*0.13*t+1.1))',
    '0.18*sin(2*PI*293.66*t)*(0.82+0.18*sin(2*PI*0.11*t+2.4))',
    '0.16*sin(2*PI*329.63*t)*(0.82+0.18*sin(2*PI*0.07*t+0.5))',
    '0.10*sin(2*PI*493.88*t)*(0.80+0.20*sin(2*PI*0.15*t+3.2))',
  ].join('+');

  const amp = Math.pow(10, targetPeakDb / 20);
  const filters = [
    'lowpass=f=620',
    'highpass=f=90',
    `volume=${amp.toFixed(6)}`,
    'afade=t=in:st=0:d=1.2',
    `afade=t=out:st=${Math.max(0, durationSec - 1.5).toFixed(3)}:d=1.5`,
  ];

  // Mute smoothly during Crisis Bridge windows (fade out over 0.35s entering, fade in over 0.45s leaving)
  for (const win of muteWindows) {
    const s = Number(win.start);
    const e = Number(win.end);
    const fadeInLen = 0.45;
    const fadeOutLen = 0.35;
    const pre = Math.max(0, s - fadeOutLen);
    const post = Math.min(durationSec, e + fadeInLen);
    // Piecewise linear envelope: 1 before pre, ramps down to 0 at s, stays 0 until e, ramps up to 1 at post
    const volExpr = `if(between(t,${s.toFixed(3)},${e.toFixed(3)}),0,if(between(t,${pre.toFixed(3)},${s.toFixed(3)}),(${s.toFixed(3)}-t)/${fadeOutLen},if(between(t,${e.toFixed(3)},${post.toFixed(3)}),(t-${e.toFixed(3)})/${fadeInLen},1)))`;
    filters.push(`volume='${volExpr}':eval=frame`);
  }

  await runCmd(
    FFMPEG_BIN,
    [
      '-y',
      '-hide_banner',
      '-f',
      'lavfi',
      '-i',
      `aevalsrc='${expr}':s=48000:c=stereo:d=${durationSec.toFixed(4)}`,
      '-af',
      filters.join(','),
      '-c:a',
      'pcm_s16le',
      outWav,
    ],
    'generate local pad',
  );
}

function escapeDrawtext(text) {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/:/g, '\\:')
    .replace(/'/g, "\\'")
    .replace(/%/g, '\\%');
}

function buildEnableExpr(start, end, totalDurationSec) {
  if (start <= 0 && end >= totalDurationSec) return '';
  const endOp = end >= totalDurationSec ? 'lte' : 'lt';
  return `:enable='gte(t,${start.toFixed(3)})*${endOp}(t,${end.toFixed(3)})'`;
}

async function composeVideo(videoKey, config, opts, useDrawtext) {
  const videoSpec = config.videos[videoKey];
  const fps = config.defaults.fps ?? 30;
  const crossfadeFrames = Math.max(
    0,
    Math.min(6, opts.crossfadeFrames ?? videoSpec.crossfadeFrames ?? config.defaults.crossfadeFrames ?? 0),
  );
  const fadeSec = Number((crossfadeFrames / fps).toFixed(4));

  const segDir = path.join(opts.rawDir, 'segments', videoKey);
  const manifestPath = path.join(segDir, 'recording.json');
  if (!existsSync(manifestPath)) {
    throw new Error(`Missing ${manifestPath}. Run scripts/media/record.mjs --video ${videoKey} first.`);
  }
  const recording = JSON.parse(await readFile(manifestPath, 'utf8'));
  const workDir = path.join(opts.rawDir, '_work', videoKey);
  await rm(workDir, { recursive: true, force: true });
  await mkdir(workDir, { recursive: true });

  console.log(`\n=== Composing ${videoKey} (${videoSpec.title}) ===`);

  // Verify every recorded segment is full 1920x1080 (no scaling/cropping!)
  const segments = videoSpec.segments.map((segSpec, idx) => {
    const rec = recording.segments.find((r) => r.segmentId === segSpec.id) || recording.segments[idx];
    if (!rec) throw new Error(`Segment ${segSpec.id} missing from ${manifestPath}`);
    return {
      spec: segSpec,
      rec,
      webmPath: path.resolve(ROOT, rec.video.webmPath),
      wavPath: path.resolve(ROOT, rec.audio.wavPath),
    };
  });

  for (const seg of segments) {
    const info = await probeMedia(seg.webmPath);
    const vStream = info.streams.find((s) => s.codec_type === 'video');
    if (!vStream || vStream.width !== 1920 || vStream.height !== 1080) {
      throw new Error(
        `Segment ${seg.spec.id} is ${vStream?.width}x${vStream?.height}, expected 1920x1080`,
      );
    }
  }

  // Compute global offsets for each segment (each non-final segment includes fadeSec tail pad)
  let cursorOffset = 0;
  const timeline = segments.map((seg) => {
    const startSec = cursorOffset;
    cursorOffset += seg.spec.durationSec;
    return { ...seg, globalStartSec: startSec };
  });
  const totalDurationSec = Number(cursorOffset.toFixed(4));
  console.log(`  Timeline: ${timeline.length} segments, total=${totalDurationSec}s, crossfade=${crossfadeFrames} frames (${fadeSec}s)`);

  // Step 1: Concat raw SFX audio across segments (aligned to exact trimStartSec -> 0)
  const sfxConcatWav = path.join(workDir, 'sfx_concat.wav');
  {
    const args = ['-y', '-hide_banner'];
    for (const seg of timeline) {
      args.push('-i', seg.wavPath);
    }
    const filterParts = [];
    for (let i = 0; i < timeline.length; i++) {
      const isLast = i === timeline.length - 1;
      const segDur = fadeSec > 0 && !isLast ? timeline[i].spec.durationSec + fadeSec : timeline[i].spec.durationSec;
      filterParts.push(
        `[${i}:a]aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo,apad,atrim=start=0:duration=${segDur.toFixed(4)},asetpts=PTS-STARTPTS[a${i}]`,
      );
    }
    if (timeline.length === 1) {
      filterParts.push('[a0]anull[aout]');
    } else if (fadeSec > 0) {
      let lastLabel = 'a0';
      for (let i = 1; i < timeline.length; i++) {
        const outLabel = i === timeline.length - 1 ? 'aout' : `ax${i}`;
        filterParts.push(`[${lastLabel}][a${i}]acrossfade=d=${fadeSec}:c1=tri:c2=tri[${outLabel}]`);
        lastLabel = outLabel;
      }
    } else {
      const concatInputs = timeline.map((_, i) => `[a${i}]`).join('');
      filterParts.push(`${concatInputs}concat=n=${timeline.length}:v=0:a=1[aout]`);
    }
    args.push('-filter_complex', filterParts.join(';'), '-map', '[aout]', '-c:a', 'pcm_s16le', sfxConcatWav);
    await runCmd(FFMPEG_BIN, args, 'concat SFX audio');
  }

  // Step 2: Boost SFX cleanly so peaks sit near -3 dBFS, then mix optional soft pad (>=18 dB under SFX)
  const sfxVol = await measureVolume(sfxConcatWav);
  // Target SFX peak around -3.0 dBFS so sighs, squeaks, pops, and clacks are crisp and audible
  const sfxGainDb = sfxVol.maxDb > -80 ? Math.min(24, Math.max(0, -3.0 - sfxVol.maxDb)) : 0;
  console.log(`  App SFX peak=${sfxVol.maxDb.toFixed(1)} dB -> applying +${sfxGainDb.toFixed(1)} dB gain`);

  const sfxBoostedWav = path.join(workDir, 'sfx_boosted.wav');
  await runCmd(
    FFMPEG_BIN,
    [
      '-y',
      '-hide_banner',
      '-i',
      sfxConcatWav,
      '-af',
      `volume=${sfxGainDb.toFixed(2)}dB,alimiter=limit=0.89:attack=2:release=40`,
      '-c:a',
      'pcm_s16le',
      sfxBoostedWav,
    ],
    'boost SFX',
  );

  const musicCfg = videoSpec.music || { enabled: false };
  const useMusic = opts.music && musicCfg.enabled;
  const preNormWav = path.join(workDir, 'mix_prenorm.wav');

  if (useMusic) {
    // Keep pad at least 18 dB under app sounds: relativeDb defaults to -22 dB below SFX peak (-3 dBFS -> -25 dBFS peak, ~-28 dBFS RMS)
    const relDb = Math.min(-18, musicCfg.relativeDb ?? -22);
    const padPeakDb = -3.0 + relDb;
    const padWav = path.join(workDir, 'pad.wav');
    await generateLocalPad(padWav, totalDurationSec, padPeakDb, musicCfg.muteWindows || []);
    const padVol = await measureVolume(padWav);
    console.log(
      `  Local ambient pad generated: peak=${padVol.maxDb.toFixed(1)} dB, mean=${padVol.meanDb.toFixed(1)} dB (>=${Math.abs(relDb)} dB under SFX)`,
    );

    await runCmd(
      FFMPEG_BIN,
      [
        '-y',
        '-hide_banner',
        '-i',
        sfxBoostedWav,
        '-i',
        padWav,
        '-filter_complex',
        '[0:a][1:a]amix=inputs=2:duration=first:dropout_transition=0:normalize=0[m]',
        '-map',
        '[m]',
        '-c:a',
        'pcm_s16le',
        preNormWav,
      ],
      'mix SFX + pad',
    );
  } else {
    await runCmd(FFMPEG_BIN, ['-y', '-hide_banner', '-i', sfxBoostedWav, '-c:a', 'copy', preNormWav], 'copy SFX');
  }

  // Step 3: EBU R128 loudness normalisation to -16 LUFS (constant linear gain + transparent true-peak limiter
  // so sparse UI SFX hit -16 LUFS without pumping the quiet ambient bed between beats)
  const finalAudioWav = path.join(workDir, 'audio_final.wav');
  const lnStats = await measureLoudnorm(preNormWav);
  const audioPostFilters = [];
  if (lnStats && Number.isFinite(parseFloat(lnStats.input_i)) && parseFloat(lnStats.input_i) > -65) {
    const measuredI = parseFloat(lnStats.input_i);
    const deltaDb = Math.max(-12, Math.min(18, -16.0 - measuredI));
    audioPostFilters.push(
      `volume=${deltaDb.toFixed(2)}dB`,
      'alimiter=limit=0.84:attack=1.5:release=35:level=false',
    );
  } else {
    audioPostFilters.push('loudnorm=I=-16:TP=-1.5:LRA=11');
  }

  // Enforce strict digital silence during Crisis Bridge windows after loudness norm
  if (musicCfg.muteWindows && musicCfg.muteWindows.length) {
    for (const win of musicCfg.muteWindows) {
      // Only hard-mute the exact planned bridge hold (e.g. 6.0..18.0); app sounds are already silent there
      const bridgeStart = Number(win.start) + 0.3;
      const bridgeEnd = Number(win.end) - 0.3;
      if (bridgeEnd > bridgeStart) {
        audioPostFilters.push(`volume=0:enable='between(t,${bridgeStart.toFixed(3)},${bridgeEnd.toFixed(3)})'`);
      }
    }
  }
  audioPostFilters.push(`atrim=start=0:duration=${totalDurationSec.toFixed(4)}`, 'asetpts=PTS-STARTPTS');

  await runCmd(
    FFMPEG_BIN,
    ['-y', '-hide_banner', '-i', preNormWav, '-af', audioPostFilters.join(','), '-c:a', 'pcm_s16le', finalAudioWav],
    'loudnorm pass 2',
  );
  const finalLn = await measureLoudnorm(finalAudioWav);
  console.log(
    `  Final audio: integrated=${finalLn?.input_i ?? '?'} LUFS, true_peak=${finalLn?.input_tp ?? '?'} dBTP`,
  );

  // Step 4: Prepare overlays (top-right "Dramatised demo" pill + lower-left action/source callouts)
  const labelDefaults = config.defaults.labels;
  const dramaCfg = videoSpec.dramatisedPill || labelDefaults.dramatised;
  const overlaySpecs = [
    {
      id: 'pill-dramatised',
      kind: 'dramatised',
      text: dramaCfg.text || 'Dramatised demo',
      fontSize: labelDefaults.dramatised.fontSize ?? 28,
      start: dramaCfg.start ?? 0,
      end: dramaCfg.end ?? totalDurationSec,
      insetTop: labelDefaults.dramatised.insetTop ?? 64,
      insetRight: labelDefaults.dramatised.insetRight ?? 64,
    },
  ];

  let calloutIdx = 0;
  for (const seg of timeline) {
    const segNominalEnd = seg.globalStartSec + seg.spec.durationSec;
    for (const c of seg.spec.callouts || []) {
      const gStart = Number(Math.max(seg.globalStartSec, seg.globalStartSec + c.start).toFixed(3));
      const gEnd = Number(Math.min(totalDurationSec, segNominalEnd, seg.globalStartSec + c.end).toFixed(3));
      if (gEnd <= gStart) continue;
      const isCalm = /trusted adult/i.test(c.text);
      overlaySpecs.push({
        id: `callout-${String(++calloutIdx).padStart(2, '0')}`,
        kind: 'callout',
        text: c.text,
        subtext: c.subtext || null,
        fontSize: c.fontSize ?? labelDefaults.callout.fontSize ?? 30,
        calm: isCalm,
        start: gStart,
        end: gEnd,
        x: c.x ?? labelDefaults.callout.x ?? 72,
        y: c.y ?? labelDefaults.callout.y ?? 920,
      });
    }
  }

  let renderedPills = [];
  if (!useDrawtext) {
    renderedPills = await renderOverlayPills(overlaySpecs, path.join(workDir, 'pills'));
    console.log(`  Rendered ${renderedPills.length} crisp pill PNG overlays using local Fredoka.ttf`);
  } else {
    console.log(`  Using FFmpeg drawtext with local Fredoka.ttf (${overlaySpecs.length} overlays)`);
  }

  // Step 5: Assemble final video (1920x1080 full-frame, NO zoom/crop/scale, xfade <=6 frames, burn overlays, mux audio)
  const outMp4 = path.resolve(ROOT, videoSpec.output);
  await mkdir(path.dirname(outMp4), { recursive: true });

  const ffArgs = ['-y', '-hide_banner'];
  // Inputs 0..N-1: recorded segment webms
  for (const seg of timeline) {
    ffArgs.push('-i', seg.webmPath);
  }
  // Input N: final normalised audio wav
  const audioInputIdx = timeline.length;
  ffArgs.push('-i', finalAudioWav);

  // Inputs N+1..: overlay pill PNGs (if pill renderer)
  const pillInputStart = audioInputIdx + 1;
  if (!useDrawtext) {
    for (const p of renderedPills) {
      ffArgs.push('-i', p.pngPath);
    }
  }

  const vFilters = [];
  for (let i = 0; i < timeline.length; i++) {
    const isLast = i === timeline.length - 1;
    const segDur = fadeSec > 0 && !isLast ? timeline[i].spec.durationSec + fadeSec : timeline[i].spec.durationSec;
    const exactFrames = Math.round(segDur * fps);
    const trimStart = timeline[i].rec.trimStartSec.toFixed(4);
    const rawTrimDur = (segDur + 0.15).toFixed(4);
    // Strict full-frame 1920x1080: exact frame count + fps=30 + yuv420p + setsar=1, NO scale/crop/zoom
    vFilters.push(
      `[${i}:v]trim=start=${trimStart}:duration=${rawTrimDur},setpts=PTS-STARTPTS,tpad=stop_mode=clone:stop_duration=0.25,fps=${fps}:round=near,trim=start_frame=0:end_frame=${exactFrames},setpts=PTS-STARTPTS,format=yuv420p,setsar=1[v${i}]`,
    );
  }

  let curVideo = 'v0';
  if (timeline.length === 1) {
    vFilters.push('[v0]null[vcat]');
    curVideo = 'vcat';
  } else if (fadeSec > 0) {
    for (let i = 1; i < timeline.length; i++) {
      const nextLabel = i === timeline.length - 1 ? 'vcat' : `vx${i}`;
      const offset = timeline[i].globalStartSec.toFixed(4);
      vFilters.push(`[${curVideo}][v${i}]xfade=transition=fade:duration=${fadeSec}:offset=${offset}[${nextLabel}]`);
      curVideo = nextLabel;
    }
  } else {
    const concatInputs = timeline.map((_, i) => `[v${i}]`).join('');
    vFilters.push(`${concatInputs}concat=n=${timeline.length}:v=1:a=0[vcat]`);
    curVideo = 'vcat';
  }

  if (!useDrawtext) {
    for (let pIdx = 0; pIdx < renderedPills.length; pIdx++) {
      const p = renderedPills[pIdx];
      const inp = pillInputStart + pIdx;
      const outLabel = pIdx === renderedPills.length - 1 ? 'vout' : `vo${pIdx}`;
      const xPos = p.kind === 'dramatised' ? `W-w-${p.insetRight}` : String(p.x);
      const yPos = p.kind === 'dramatised' ? String(p.insetTop) : String(p.y);
      const enable = buildEnableExpr(p.start, p.end, totalDurationSec);
      vFilters.push(`[${curVideo}][${inp}:v]overlay=x=${xPos}:y=${yPos}${enable}:format=auto[${outLabel}]`);
      curVideo = outLabel;
    }
  } else {
    const fontFile = path.join(FONTS_DIR, 'Fredoka.ttf');
    for (let oIdx = 0; oIdx < overlaySpecs.length; oIdx++) {
      const o = overlaySpecs[oIdx];
      const outLabel = oIdx === overlaySpecs.length - 1 ? 'vout' : `vo${oIdx}`;
      const isDrama = o.kind === 'dramatised';
      const xPos = isDrama ? `w-tw-${o.insetRight + 16}` : String(o.x);
      const yPos = isDrama ? String(o.insetTop) : String(o.y);
      const boxColor = isDrama ? '0x2b2350@0.94' : '0xfffdf8@0.95';
      const fontColor = isDrama ? '0xfff8ec' : '0x2b2350';
      const enable = buildEnableExpr(o.start, o.end, totalDurationSec);
      const labelText = o.subtext ? `${o.text} — ${o.subtext}` : o.text;
      vFilters.push(
        `[${curVideo}]drawtext=fontfile='${fontFile}':text='${escapeDrawtext(labelText)}':fontsize=${o.fontSize}:fontcolor=${fontColor}:box=1:boxcolor=${boxColor}:boxborderw=14:x=${xPos}:y=${yPos}${enable}[${outLabel}]`,
      );
      curVideo = outLabel;
    }
  }

  ffArgs.push(
    '-filter_complex',
    vFilters.join(';'),
    '-map',
    `[${curVideo}]`,
    '-map',
    `${audioInputIdx}:a`,
    '-c:v',
    'libx264',
    '-preset',
    'medium',
    '-crf',
    '18',
    '-pix_fmt',
    'yuv420p',
    '-r',
    String(fps),
    '-c:a',
    'aac',
    '-b:a',
    '192k',
    '-ar',
    '48000',
    '-ac',
    '2',
    '-movflags',
    '+faststart',
    '-t',
    totalDurationSec.toFixed(4),
    outMp4,
  );

  await runCmd(FFMPEG_BIN, ffArgs, `compose ${videoKey}`);

  // Verify output specs
  const outStats = await stat(outMp4);
  const outProbe = await probeMedia(outMp4);
  const outV = outProbe.streams.find((s) => s.codec_type === 'video');
  const outA = outProbe.streams.find((s) => s.codec_type === 'audio');
  const outDur = parseFloat(outProbe.format.duration);
  const sizeMb = (outStats.size / (1024 * 1024)).toFixed(2);

  if (outStats.size > MAX_BYTES) {
    throw new Error(`${outMp4} is ${sizeMb} MB, exceeding 50 MB limit!`);
  }
  if (!outV || outV.width !== 1920 || outV.height !== 1080) {
    throw new Error(`${outMp4} resolution is ${outV?.width}x${outV?.height}, expected 1920x1080`);
  }
  if (!outA) {
    throw new Error(`${outMp4} is missing an audio stream!`);
  }

  const report = {
    composedAt: new Date().toISOString(),
    videoKey,
    output: path.relative(ROOT, outMp4),
    durationSec: Number(outDur.toFixed(3)),
    targetDurationSec: videoSpec.targetDurationSec,
    width: outV.width,
    height: outV.height,
    pixFmt: outV.pix_fmt,
    fps: outV.r_frame_rate,
    audioCodec: outA.codec_name,
    audioSampleRate: Number(outA.sample_rate),
    loudnessLufs: finalLn?.input_i ? parseFloat(finalLn.input_i) : null,
    truePeakDbtp: finalLn?.input_tp ? parseFloat(finalLn.input_tp) : null,
    sizeBytes: outStats.size,
    sizeMb: Number(sizeMb),
    crossfadeFrames,
    renderer: useDrawtext ? 'drawtext' : 'pill-overlay',
    musicEnabled: useMusic,
  };

  await writeFile(path.join(workDir, 'compose.report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(
    `  DONE: ${report.output} — ${report.durationSec}s, ${report.width}x${report.height} ${report.pixFmt} @ ${report.fps}, ${report.audioCodec} ${report.loudnessLufs} LUFS, ${report.sizeMb} MB`,
  );
  return report;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const config = JSON.parse(await readFile(opts.shotsPath, 'utf8'));

  const hasDrawtext = await ffmpegHasDrawtext();
  let useDrawtext = false;
  if (opts.renderer === 'drawtext') {
    if (!hasDrawtext) {
      throw new Error(`--renderer drawtext requested, but ${FFMPEG_BIN} does not include the drawtext filter.`);
    }
    useDrawtext = true;
  } else if (opts.renderer === 'auto') {
    // Prefer crisp rounded PNG pill overlays rendered with local Fredoka.ttf
    useDrawtext = false;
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

  const reports = [];
  for (const videoKey of videoKeys) {
    reports.push(await composeVideo(videoKey, config, opts, useDrawtext));
  }

  console.log('\n=== Composition Summary ===');
  for (const r of reports) {
    console.log(
      `  ${r.videoKey}: ${r.output} (${r.durationSec}s / target ${r.targetDurationSec}s, ${r.width}x${r.height}, ${r.sizeMb} MB, ${r.loudnessLufs} LUFS)`,
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
