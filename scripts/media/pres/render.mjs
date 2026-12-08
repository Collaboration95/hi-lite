#!/usr/bin/env node
/**
 * Render the Hi-Lite presentation video (<= 5:00, 1920x1080, 30 fps, -16 LUFS).
 *
 * Pipeline:
 *   1. Read media/raw/pres/vo-manifest.json (produced by vo.mjs)
 *   2. Rasterise needed media/deck.pdf pages via pdftoppm at >= 1920x1080
 *   3. Build exact slide timeline (letterboxed with deck cream #fff7ec if aspect
 *      differs; NO zoom, crop, pan, or Ken Burns), hard cuts by default (optional <= 6-frame crossfades)
 *   4. Optional (--with-demo, off by default): splice media/raw/demo.mp4 [04..34s]
 *   5. Mix VO clips onto the exact timeline and 2-pass loudness-normalise to -16 LUFS
 *   6. Encode H.264 yuv420p 30 fps + AAC <= 50 MB -> media/raw/presentation.mp4
 */

import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(__dirname, '..', '..', '..');

const WIDTH = 1920;
const HEIGHT = 1080;
const FPS = 30;
const CREAM_BG = '#fff7ec';
const MAX_DURATION_SEC = 300; // 5:00 hard cap
const MAX_BYTES = 50 * 1024 * 1024; // 50 MB cap

function parseArgs(argv) {
  const opts = {
    deck: resolve(REPO_ROOT, 'media', 'deck.pdf'),
    workDir: resolve(REPO_ROOT, 'media', 'raw', 'pres'),
    output: resolve(REPO_ROOT, 'media', 'raw', 'presentation.mp4'),
    fadeFrames: 0, // 0 for hard cuts (default); 1..6 for crossfades
    prePad: 0.4,
    postPad: 0.55,
    titlePrePad: 0.6,
    titlePostPad: 0.8,
    slowPrePad: 0.85,
    slowPostPad: 0.75,
    endHold: 2.0,
    dramatisedBadge: false, // deck pages 2, 5, 6 already render "Dramatised demo"
    withDemo: false, // optional splice hook, off by default
    demoPath: resolve(REPO_ROOT, 'media', 'raw', 'demo.mp4'),
    demoStart: 4,
    demoEnd: 34,
    demoAfterSlide: 4,
    demoAudio: 'keep', // 'keep' | 'mute'
    crf: 20,
  };

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--deck' && argv[i + 1]) opts.deck = resolve(argv[++i]);
    else if (a === '--work-dir' && argv[i + 1]) opts.workDir = resolve(argv[++i]);
    else if (a === '--output' && argv[i + 1]) opts.output = resolve(argv[++i]);
    else if (a === '--fade-frames' && argv[i + 1]) opts.fadeFrames = Number(argv[++i]);
    else if (a === '--pre-pad' && argv[i + 1]) opts.prePad = Number(argv[++i]);
    else if (a === '--post-pad' && argv[i + 1]) opts.postPad = Number(argv[++i]);
    else if (a === '--end-hold' && argv[i + 1]) opts.endHold = Number(argv[++i]);
    else if (a === '--dramatised-badge') opts.dramatisedBadge = true;
    else if (a === '--with-demo') opts.withDemo = true;
    else if (a === '--demo-path' && argv[i + 1]) opts.demoPath = resolve(argv[++i]);
    else if (a === '--demo-start' && argv[i + 1]) opts.demoStart = Number(argv[++i]);
    else if (a === '--demo-end' && argv[i + 1]) opts.demoEnd = Number(argv[++i]);
    else if (a === '--demo-after-slide' && argv[i + 1]) opts.demoAfterSlide = Number(argv[++i]);
    else if (a === '--demo-audio' && argv[i + 1]) opts.demoAudio = argv[++i];
    else if (a === '--crf' && argv[i + 1]) opts.crf = Number(argv[++i]);
    else if (a === '--help' || a === '-h') {
      console.log(`Usage: node scripts/media/pres/render.mjs [options]

Options:
  --deck <path>           PDF deck path (default: media/deck.pdf)
  --work-dir <path>       Working dir with vo-manifest.json (default: media/raw/pres)
  --output <path>         Output MP4 path (default: media/raw/presentation.mp4)
  --fade-frames <0..6>    Crossfade length in frames at 30 fps (default: 0 = hard cuts; 1..6 = crossfade)
  --pre-pad <sec>         Lead-in silence per slide (default: 0.40)
  --post-pad <sec>        Tail silence per slide (default: 0.55)
  --end-hold <sec>        Extra hold on final QR slide (default: 2.00)
  --dramatised-badge      Draw extra "Dramatised demo" pill on slides 4-5 (off by default; deck already includes it)
  --with-demo             Splice demo clip into presentation (off by default)
  --demo-path <path>      Demo MP4 to splice (default: media/raw/demo.mp4)
  --demo-start <sec>      Demo clip start seconds (default: 4)
  --demo-end <sec>        Demo clip end seconds (default: 34)
  --demo-after-slide <n>  Insert demo segment after slide N (default: 4)
  --demo-audio <mode>     Demo audio handling: keep | mute (default: keep)
  --crf <num>             x264 CRF quality (default: 20)
`);
      process.exit(0);
    } else {
      throw new Error(`Unknown argument: ${a}`);
    }
  }

  if (!Number.isInteger(opts.fadeFrames) || opts.fadeFrames < 0 || opts.fadeFrames > 6) {
    throw new Error(`--fade-frames must be an integer between 0 and 6 (got ${opts.fadeFrames})`);
  }
  return opts;
}

function runCmd(cmd, args, { captureStderr = false } = {}) {
  try {
    const out = execFileSync(cmd, args, {
      encoding: 'utf8',
      maxBuffer: 32 * 1024 * 1024,
      stdio: captureStderr ? ['ignore', 'pipe', 'pipe'] : ['ignore', 'pipe', 'inherit'],
    });
    return out;
  } catch (err) {
    if (captureStderr && err.stderr) {
      throw new Error(`${cmd} failed: ${err.stderr.slice(-600)}`);
    }
    throw err;
  }
}

function getPdfPageSizePts(pdfPath) {
  const info = runCmd('pdfinfo', [pdfPath], { captureStderr: true });
  const m = info.match(/Page size:\s+([\d.]+)\s+x\s+([\d.]+)\s+pts/i);
  if (!m) return { widthPt: 1440, heightPt: 810 };
  return { widthPt: Number(m[1]), heightPt: Number(m[2]) };
}

function probeMedia(filePath) {
  const out = runCmd(
    'ffprobe',
    ['-v', 'error', '-show_format', '-show_streams', '-of', 'json', filePath],
    { captureStderr: true }
  );
  const data = JSON.parse(out);
  const streams = data.streams || [];
  const video = streams.find((s) => s.codec_type === 'video') || null;
  const audio = streams.find((s) => s.codec_type === 'audio') || null;
  return {
    durationSec: Number(data.format?.duration || 0),
    sizeBytes: Number(data.format?.size || 0),
    video,
    audio,
  };
}

function rasteriseDeckPages(pdfPath, pages, slidesDir) {
  mkdirSync(slidesDir, { recursive: true });
  const minPage = Math.min(...pages);
  const maxPage = Math.max(...pages);
  const { widthPt, heightPt } = getPdfPageSizePts(pdfPath);
  // Choose DPI so rendered image is >= 1920x1080 (for 1440x810 pts, 96 DPI is exact 1920x1080)
  const dpiW = WIDTH / (widthPt / 72);
  const dpiH = HEIGHT / (heightPt / 72);
  const dpi = Math.max(96, Math.ceil(Math.max(dpiW, dpiH)));

  const prefix = resolve(slidesDir, 'page');
  console.log(
    `Rasterising deck pages ${minPage}-${maxPage} at ${dpi} DPI (${widthPt}x${heightPt} pts -> target ${WIDTH}x${HEIGHT})...`
  );
  runCmd('pdftoppm', ['-png', '-r', String(dpi), '-f', String(minPage), '-l', String(maxPage), pdfPath, prefix], {
    captureStderr: true,
  });

  // pdftoppm zero-pads page numbers based on total page count (23 -> 2 digits: page-01.png)
  const pageMap = new Map();
  for (const p of pages) {
    const candidates = [
      resolve(slidesDir, `page-${String(p).padStart(2, '0')}.png`),
      resolve(slidesDir, `page-${String(p).padStart(3, '0')}.png`),
      resolve(slidesDir, `page-${p}.png`),
    ];
    const found = candidates.find((c) => existsSync(c));
    if (!found) {
      throw new Error(`Expected rasterised slide for PDF page ${p} in ${slidesDir}`);
    }
    pageMap.set(p, found);
  }
  return pageMap;
}

function formatMMSS(sec) {
  const s = Math.max(0, sec);
  const m = Math.floor(s / 60);
  const r = s - m * 60;
  return `${m}:${r < 10 ? '0' : ''}${r.toFixed(1)}`;
}

function formatMMSSInt(sec) {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

function buildTimeline(clips, pageMap, opts) {
  const fadeSec = opts.fadeFrames / FPS;
  const items = [];

  for (let i = 0; i < clips.length; i++) {
    const c = clips[i];
    const isFirst = i === 0;
    const isLast = i === clips.length - 1;
    let prePad = opts.prePad;
    let postPad = opts.postPad;
    if (isFirst) {
      prePad = opts.titlePrePad;
      postPad = opts.titlePostPad;
    } else if (c.isSlower) {
      prePad = opts.slowPrePad;
      postPad = opts.slowPostPad;
    }
    if (isLast) {
      postPad = opts.endHold;
    }
    // Ensure speech never begins during an incoming crossfade
    if (!isFirst && prePad < fadeSec + 0.15) {
      prePad = Number((fadeSec + 0.15).toFixed(3));
    }

    const voFile = resolve(REPO_ROOT, c.file);
    if (!existsSync(voFile)) {
      throw new Error(`Missing VO clip: ${voFile}. Run scripts/media/pres/vo.mjs first.`);
    }
    const voDur = probeMedia(voFile).durationSec;
    const slotSec = Number((prePad + voDur + postPad).toFixed(3));

    items.push({
      kind: 'slide',
      slide: c.slide,
      pdfPage: c.pdfPage,
      doneBy: c.doneBy,
      doneBySec: c.doneBySec,
      imagePath: pageMap.get(c.pdfPage),
      audioPath: voFile,
      voDurSec: Number(voDur.toFixed(3)),
      prePadSec: prePad,
      postPadSec: postPad,
      slotSec,
      addDramatisedBadge: opts.dramatisedBadge && (c.slide === 4 || c.slide === 5),
    });

    if (opts.withDemo && c.slide === opts.demoAfterSlide) {
      if (!existsSync(opts.demoPath)) {
        throw new Error(`--with-demo requested, but demo clip not found: ${opts.demoPath}`);
      }
      const demoProbe = probeMedia(opts.demoPath);
      const start = Math.max(0, opts.demoStart);
      const end = Math.min(demoProbe.durationSec, opts.demoEnd);
      if (end <= start + 0.5) {
        throw new Error(
          `Invalid demo trim window [${opts.demoStart}s..${opts.demoEnd}s] for ${opts.demoPath} (duration ${demoProbe.durationSec.toFixed(2)}s)`
        );
      }
      const clipDur = Number((end - start).toFixed(3));
      items.push({
        kind: 'demo',
        label: `demo (${start}s-${end}s)`,
        demoPath: opts.demoPath,
        trimStartSec: start,
        trimEndSec: end,
        hasAudio: Boolean(demoProbe.audio) && opts.demoAudio !== 'mute',
        slotSec: clipDur,
        addDramatisedBadge: opts.dramatisedBadge,
      });
    }
  }

  // If total duration exceeds 5:00 hard cap, tighten padding automatically
  let totalSec = items.reduce((acc, it) => acc + it.slotSec, 0);
  if (totalSec > MAX_DURATION_SEC) {
    const minPre = Math.max(0.2, fadeSec + 0.08);
    const minPost = 0.25;
    const reducible = items.reduce((acc, it) => {
      if (it.kind !== 'slide') return acc;
      return acc + Math.max(0, it.prePadSec - minPre) + Math.max(0, it.postPadSec - minPost);
    }, 0);
    const excess = totalSec - (MAX_DURATION_SEC - 1.0);
    if (reducible > 0) {
      const ratio = Math.min(1, excess / reducible);
      for (const it of items) {
        if (it.kind !== 'slide') continue;
        const cutPre = Math.max(0, it.prePadSec - minPre) * ratio;
        const cutPost = Math.max(0, it.postPadSec - minPost) * ratio;
        it.prePadSec = Number((it.prePadSec - cutPre).toFixed(3));
        it.postPadSec = Number((it.postPadSec - cutPost).toFixed(3));
        it.slotSec = Number((it.prePadSec + it.voDurSec + it.postPadSec).toFixed(3));
      }
      totalSec = items.reduce((acc, it) => acc + it.slotSec, 0);
      console.log(`Adjusted slide padding to fit <= 5:00 cap (new total: ${formatMMSS(totalSec)})`);
    }
  }

  // Compute exact start/end timestamps
  let cursor = 0;
  for (const it of items) {
    it.startSec = Number(cursor.toFixed(3));
    cursor += it.slotSec;
    it.endSec = Number(cursor.toFixed(3));
  }

  return { items, totalSec: Number(cursor.toFixed(3)) };
}

function buildAudioMixAndNormalise(items, totalSec, workDir) {
  const rawMix = resolve(workDir, 'vo-mix-raw.wav');
  const normMix = resolve(workDir, 'vo-mix-norm.wav');

  // Build ffmpeg filter graph placing every audio clip at its exact millisecond offset
  const args = ['-y', '-v', 'error'];
  // Base silence track of exact total duration so mix never truncates early
  args.push('-f', 'lavfi', '-t', totalSec.toFixed(3), '-i', 'anullsrc=r=48000:cl=stereo');

  const filterParts = [];
  const mixLabels = ['[0:a]'];
  let inputIdx = 1;

  for (const it of items) {
    if (it.kind === 'slide') {
      args.push('-i', it.audioPath);
      const delayMs = Math.round((it.startSec + it.prePadSec) * 1000);
      const label = `a${inputIdx}`;
      filterParts.push(
        `[${inputIdx}:a]aresample=48000,aformat=channel_layouts=stereo,adelay=${delayMs}|${delayMs}[${label}]`
      );
      mixLabels.push(`[${label}]`);
      inputIdx++;
    } else if (it.kind === 'demo' && it.hasAudio) {
      args.push('-ss', String(it.trimStartSec), '-t', it.slotSec.toFixed(3), '-i', it.demoPath);
      const delayMs = Math.round(it.startSec * 1000);
      const label = `a${inputIdx}`;
      filterParts.push(
        `[${inputIdx}:a]aresample=48000,aformat=channel_layouts=stereo,adelay=${delayMs}|${delayMs}[${label}]`
      );
      mixLabels.push(`[${label}]`);
      inputIdx++;
    }
  }

  filterParts.push(
    `${mixLabels.join('')}amix=inputs=${mixLabels.length}:duration=first:dropout_transition=0:normalize=0,atrim=0:${totalSec.toFixed(3)}[aout]`
  );

  args.push(
    '-filter_complex',
    filterParts.join(';'),
    '-map',
    '[aout]',
    '-ar',
    '48000',
    '-ac',
    '2',
    '-c:a',
    'pcm_s24le',
    rawMix
  );

  console.log('Mixing positioned VO timeline...');
  runCmd('ffmpeg', args, { captureStderr: true });

  return { rawMix, normMix };
}

function runLoudnormTwoPass(rawMix, normMix) {
  console.log('Loudness pass 1 (measuring integrated LUFS)...');
  const p1 = spawnSync(
    'ffmpeg',
    ['-hide_banner', '-i', rawMix, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'],
    { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }
  );
  if (p1.status !== 0) {
    throw new Error(`loudnorm pass 1 failed: ${(p1.stderr || '').slice(-400)}`);
  }
  const jsonMatch = (p1.stderr || '').match(/\{[\s\S]*"input_i"[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error('Could not parse loudnorm pass 1 JSON stats');
  }
  const m = JSON.parse(jsonMatch[0]);
  console.log(`  Measured raw mix: I=${m.input_i} LUFS, TP=${m.input_tp} dBTP, LRA=${m.input_lra} LU`);

  console.log('Loudness pass 2 (normalising linearly to -16.0 LUFS)...');
  const lnFilter =
    `loudnorm=I=-16:TP=-1.5:LRA=11:` +
    `measured_I=${m.input_i}:measured_TP=${m.input_tp}:` +
    `measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:` +
    `offset=${m.target_offset}:linear=true:print_format=json`;

  const p2 = spawnSync(
    'ffmpeg',
    ['-y', '-hide_banner', '-i', rawMix, '-af', lnFilter, '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s24le', normMix],
    { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }
  );
  if (p2.status !== 0) {
    throw new Error(`loudnorm pass 2 failed: ${(p2.stderr || '').slice(-400)}`);
  }
  const jsonMatch2 = (p2.stderr || '').match(/\{[\s\S]*"output_i"[\s\S]*\}/);
  const outStats = jsonMatch2 ? JSON.parse(jsonMatch2[0]) : null;
  if (outStats) {
    console.log(`  Normalised mix:   I=${outStats.output_i} LUFS, TP=${outStats.output_tp} dBTP, LRA=${outStats.output_lra} LU`);
  }
  return { input: m, output: outStats };
}

function renderVideo({ items, totalSec, audioWavPath, opts, crf }) {
  const fadeSec = opts.fadeFrames / FPS;
  const args = ['-y', '-v', 'error'];

  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const isLast = i === items.length - 1;
    // Extend each clip except the last by fadeSec so xfade lands at exact it.endSec with zero drift
    const clipDur = it.slotSec + (!isLast && fadeSec > 0 ? fadeSec : 0);

    if (it.kind === 'slide') {
      args.push('-loop', '1', '-framerate', String(FPS), '-t', clipDur.toFixed(6), '-i', it.imagePath);
    } else {
      // Demo clip trimmed from [trimStartSec, trimEndSec]
      // Note: if fadeSec > 0 and not last, pad end frame slightly so xfade never runs out of frames
      args.push('-ss', String(it.trimStartSec), '-t', it.slotSec.toFixed(6), '-i', it.demoPath);
    }
  }

  // Last input: normalised WAV audio
  const audioInputIdx = items.length;
  args.push('-i', audioWavPath);

  const filterParts = [];
  const scalePad = `scale=${WIDTH}:${HEIGHT}:force_original_aspect_ratio=decrease:flags=lanczos,pad=${WIDTH}:${HEIGHT}:(ow-iw)/2:(oh-ih)/2:color=${CREAM_BG},setsar=1,fps=${FPS},format=yuv420p`;

  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const isLast = i === items.length - 1;
    const parts = [scalePad];

    if (it.kind === 'demo' && !isLast && fadeSec > 0) {
      parts.push(`tpad=stop_mode=clone:stop_duration=${fadeSec.toFixed(6)}`);
    }

    if (it.addDramatisedBadge) {
      // Clean high-contrast corner label when explicitly requested
      parts.push(
        `drawbox=x=w-310:y=h-76:w=274:h=46:color=0x120a26@0.78:t=fill`,
        `drawtext=text='Dramatised demo':fontcolor=white:fontsize=24:x=w-290:y=h-63`
      );
    }

    parts.push('setpts=PTS-STARTPTS');
    filterParts.push(`[${i}:v]${parts.join(',')}[v${i}]`);
  }

  let finalVideoLabel = 'v0';
  if (items.length > 1) {
    if (fadeSec > 0) {
      let prev = 'v0';
      for (let i = 1; i < items.length; i++) {
        const outLabel = i === items.length - 1 ? 'vout' : `vx${i}`;
        const offset = items[i - 1].endSec;
        filterParts.push(
          `[${prev}][v${i}]xfade=transition=fade:duration=${fadeSec.toFixed(6)}:offset=${offset.toFixed(6)}[${outLabel}]`
        );
        prev = outLabel;
      }
      finalVideoLabel = 'vout';
    } else {
      const concatInputs = items.map((_, i) => `[v${i}]`).join('');
      filterParts.push(`${concatInputs}concat=n=${items.length}:v=1:a=0[vout]`);
      finalVideoLabel = 'vout';
    }
  }

  const filterGraph = filterParts.join(';\n');
  const filterScriptPath = resolve(opts.workDir, 'render-filter.txt');
  writeFileSync(filterScriptPath, filterGraph + '\n');

  mkdirSync(dirname(opts.output), { recursive: true });

  args.push(
    '-filter_complex',
    filterGraph,
    '-map',
    `[${finalVideoLabel}]`,
    '-map',
    `${audioInputIdx}:a`,
    '-c:v',
    'libx264',
    '-profile:v',
    'high',
    '-level:v',
    '4.1',
    '-pix_fmt',
    'yuv420p',
    '-r',
    String(FPS),
    '-preset',
    'medium',
    '-crf',
    String(crf)
  );

  // Use stillimage tune for crisp slide typography when no live-motion demo is spliced
  if (!opts.withDemo) {
    args.push('-tune', 'stillimage');
  }

  args.push(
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
    '-shortest',
    opts.output
  );

  console.log(
    `Encoding ${relative(REPO_ROOT, opts.output)} (${WIDTH}x${HEIGHT} ${FPS}fps H.264 yuv420p, CRF ${crf}, ` +
      `${opts.fadeFrames > 0 ? `${opts.fadeFrames}-frame crossfades` : 'hard cuts'})...`
  );
  const res = spawnSync('ffmpeg', args, { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
  if (res.status !== 0) {
    throw new Error(`ffmpeg render failed:\n${(res.stderr || '').slice(-1000)}`);
  }
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const manifestPath = resolve(opts.workDir, 'vo-manifest.json');
  if (!existsSync(manifestPath)) {
    throw new Error(`VO manifest not found: ${manifestPath}\nRun: node scripts/media/pres/vo.mjs`);
  }
  if (!existsSync(opts.deck)) {
    throw new Error(`Deck PDF not found: ${opts.deck}`);
  }

  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const clips = manifest.clips || [];
  if (clips.length === 0) {
    throw new Error('vo-manifest.json contains no clips');
  }

  // 1. Rasterise needed PDF pages
  const slidesDir = resolve(opts.workDir, 'slides');
  const pages = [...new Set(clips.map((c) => c.pdfPage))];
  const pageMap = rasteriseDeckPages(opts.deck, pages, slidesDir);

  // 2. Build exact timeline
  const { items, totalSec } = buildTimeline(clips, pageMap, opts);

  console.log('\nTimeline plan:');
  for (const it of items) {
    if (it.kind === 'slide') {
      const cueStr = it.doneBy ? `cue ${it.doneBy} (${it.endSec <= it.doneBySec ? 'OK' : `+${(it.endSec - it.doneBySec).toFixed(1)}s`})` : 'opener';
      console.log(
        `  slide ${String(it.slide).padStart(2, '0')} (PDF p.${String(it.pdfPage).padStart(2, ' ')})  ` +
          `${formatMMSS(it.startSec)} -> ${formatMMSS(it.endSec)}  ` +
          `(slot ${it.slotSec.toFixed(2)}s = ${it.prePadSec.toFixed(2)} + vo ${it.voDurSec.toFixed(2)} + ${it.postPadSec.toFixed(2)})  ${cueStr}`
      );
    } else {
      console.log(
        `  DEMO     (${it.label})  ${formatMMSS(it.startSec)} -> ${formatMMSS(it.endSec)}  (slot ${it.slotSec.toFixed(2)}s)`
      );
    }
  }
  console.log(`Planned total duration: ${totalSec.toFixed(2)}s (${formatMMSSInt(totalSec)})\n`);

  if (totalSec > MAX_DURATION_SEC) {
    console.warn(`WARNING: Total duration (${totalSec.toFixed(2)}s) exceeds 5:00 (${MAX_DURATION_SEC}s) limit!`);
  }

  // 3. Mix audio + 2-pass -16 LUFS loudnorm
  const { rawMix, normMix } = buildAudioMixAndNormalise(items, totalSec, opts.workDir);
  const loudnormStats = runLoudnormTwoPass(rawMix, normMix);

  // 4. Render final video (auto-retry with higher CRF if > 50 MB)
  let crf = opts.crf;
  renderVideo({ items, totalSec, audioWavPath: normMix, opts, crf });
  let fileSizeBytes = statSync(opts.output).size;
  if (fileSizeBytes > MAX_BYTES) {
    console.warn(`Output ${(fileSizeBytes / 1024 / 1024).toFixed(2)} MB > 50 MB; re-encoding at CRF 25...`);
    crf = 25;
    renderVideo({ items, totalSec, audioWavPath: normMix, opts, crf });
    fileSizeBytes = statSync(opts.output).size;
  }

  // 5. Verify final output via ffprobe
  const outProbe = probeMedia(opts.output);
  const sizeMB = fileSizeBytes / (1024 * 1024);

  const report = {
    renderedAt: new Date().toISOString(),
    output: relative(REPO_ROOT, opts.output),
    provider: manifest.provider,
    isPlaceholder: manifest.isPlaceholder,
    voice: manifest.voice,
    withDemo: opts.withDemo,
    fadeFrames: opts.fadeFrames,
    crf,
    durationSec: Number(outProbe.durationSec.toFixed(3)),
    durationFormatted: formatMMSSInt(outProbe.durationSec),
    underFiveMinutes: outProbe.durationSec <= MAX_DURATION_SEC,
    fileSizeBytes,
    fileSizeMB: Number(sizeMB.toFixed(2)),
    underFiftyMB: fileSizeBytes <= MAX_BYTES,
    video: outProbe.video
      ? {
          codec: outProbe.video.codec_name,
          width: outProbe.video.width,
          height: outProbe.video.height,
          pixFmt: outProbe.video.pix_fmt,
          fps: outProbe.video.r_frame_rate,
        }
      : null,
    audio: outProbe.audio
      ? {
          codec: outProbe.audio.codec_name,
          sampleRate: outProbe.audio.sample_rate,
          channels: outProbe.audio.channels,
        }
      : null,
    loudnorm: loudnormStats,
    timeline: items.map((it) =>
      it.kind === 'slide'
        ? {
            kind: 'slide',
            slide: it.slide,
            pdfPage: it.pdfPage,
            startSec: it.startSec,
            endSec: it.endSec,
            slotSec: it.slotSec,
            voDurSec: it.voDurSec,
            prePadSec: it.prePadSec,
            postPadSec: it.postPadSec,
            doneBy: it.doneBy,
            doneBySec: it.doneBySec,
            deltaVsCueSec: it.doneBySec != null ? Number((it.endSec - it.doneBySec).toFixed(2)) : null,
          }
        : {
            kind: 'demo',
            label: it.label,
            startSec: it.startSec,
            endSec: it.endSec,
            slotSec: it.slotSec,
          }
    ),
  };

  const reportPath = resolve(opts.workDir, 'render-report.json');
  writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n');

  console.log('\nRender complete!');
  console.log(`  Output:   ${report.output}`);
  console.log(`  Duration: ${report.durationSec}s (${report.durationFormatted}) [<=5:00: ${report.underFiveMinutes ? 'PASS' : 'FAIL'}]`);
  console.log(`  Size:     ${report.fileSizeMB} MB [<=50 MB: ${report.underFiftyMB ? 'PASS' : 'FAIL'}]`);
  console.log(`  Video:    ${report.video?.codec} ${report.video?.width}x${report.video?.height} ${report.video?.pixFmt} @ ${report.video?.fps}`);
  console.log(`  Audio:    ${report.audio?.codec} ${report.audio?.sampleRate}Hz ${report.audio?.channels}ch, ${loudnormStats.output?.output_i ?? '-16'} LUFS`);
  console.log(`  Report:   ${relative(REPO_ROOT, reportPath)}`);

  if (!report.underFiveMinutes || !report.underFiftyMB) {
    process.exitCode = 1;
  }
}

main();
