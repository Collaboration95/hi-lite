#!/usr/bin/env node
/**
 * Render the Hi-Lite presentation video (<= 5:00, 1920x1080, 30 fps, -16 LUFS).
 *
 * Pipeline:
 *   1. Read media/raw/pres/vo-manifest.json (produced by vo.mjs)
 *   2. Rasterise needed media/deck.pdf pages via pdftoppm at >= 1920x1080
 *   3. Build exact slide timeline (letterboxed with deck cream #fff7ec if aspect
 *      differs; NO zoom, crop, pan, or Ken Burns), hard cuts by default (optional <= 6-frame crossfades)
 *   4. Optional (--with-demo): splice media/raw/demo.mp4 [04..34s] after slide 5
 *      (before the safety slide) with the demo's own audio and no narration over it.
 *      Enforces the 5:00 (300 s) hard cap: if still over after tightening padding,
 *      the demo splice is skipped automatically with a clear warning.
 *   5. Generate English SRT from exact spoken VO text in vo-manifest.json
 *      (<= 2 lines x ~42 chars per cue, proportional sentence-level timing) ->
 *      media/raw/presentation.srt and mux as soft mov_text (eng) track.
 *      Optional (--burn-subs, off by default): burn captions into a clean bottom
 *      band without covering slide content.
 *   6. Optional (--dramatised-badge, off by default): draw high-contrast pill
 *      overlay on fallback slides (default slides 7 & 11 -> PDF pages 8 & 12)
 *      using local Fredoka.ttf PNG overlays (no FFmpeg drawtext dependency).
 *   7. Mix VO + optional demo audio on the exact timeline and 2-pass loudness-
 *      normalise to -16 LUFS.
 *   8. Encode H.264 yuv420p 30 fps + AAC + mov_text <= 50 MB -> media/raw/presentation.mp4
 */

import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import {
  alignCueLinesToWords,
  computeAlignedSlideCues,
  getClipWordTimestamps,
  loadOpenAIApiKey,
} from './align-subtitles.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(__dirname, '..', '..', '..');
const FONTS_DIR = resolve(REPO_ROOT, 'scripts', 'media', 'fonts');
const MAC_CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const WIDTH = 1920;
const HEIGHT = 1080;
const FPS = 30;
const SUB_BAND_HEIGHT = 108;
const CREAM_BG = '#fff7ec';
const MAX_DURATION_SEC = 300; // 5:00 hard cap
const MAX_BYTES = 50 * 1024 * 1024; // 50 MB cap
const MAX_SUB_LINE_CHARS = 42;

function parseSlideList(raw) {
  return raw
    .split(',')
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isInteger(n) && n >= 0);
}

function parseArgs(argv) {
  const opts = {
    deck: resolve(REPO_ROOT, 'media', 'deck.pdf'),
    workDir: resolve(REPO_ROOT, 'media', 'raw', 'pres'),
    output: resolve(REPO_ROOT, 'media', 'raw', 'presentation.mp4'),
    srtOutput: null, // defaults to media/raw/presentation.srt (or derived from --output)
    fadeFrames: 0, // 0 for hard cuts (default); 1..6 for crossfades
    prePad: 0.4,
    postPad: 0.55,
    titlePrePad: 0.6,
    titlePostPad: 0.8,
    slowPrePad: 0.85,
    slowPostPad: 0.75,
    endHold: 2.0,
    dramatisedBadge: false, // off by default; fallback for PDF pages 8 & 12 (slides 7 & 11)
    dramatisedSlides: [7, 11],
    withDemo: false, // pass --with-demo to splice 04-34s demo clip after slide 5
    demoPath: resolve(REPO_ROOT, 'media', 'raw', 'demo.mp4'),
    demoStart: 4,
    demoEnd: 34,
    demoAfterSlide: 5, // after slide 5 = immediately before safety slide (slide 6)
    demoAudio: 'keep', // 'keep' | 'mute'
    burnSubs: false, // off by default; soft mov_text track is always muxed
    crf: 20,
  };

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--deck' && argv[i + 1]) opts.deck = resolve(argv[++i]);
    else if (a === '--work-dir' && argv[i + 1]) opts.workDir = resolve(argv[++i]);
    else if (a === '--output' && argv[i + 1]) opts.output = resolve(argv[++i]);
    else if (a === '--srt-output' && argv[i + 1]) opts.srtOutput = resolve(argv[++i]);
    else if (a === '--fade-frames' && argv[i + 1]) opts.fadeFrames = Number(argv[++i]);
    else if (a === '--pre-pad' && argv[i + 1]) opts.prePad = Number(argv[++i]);
    else if (a === '--post-pad' && argv[i + 1]) opts.postPad = Number(argv[++i]);
    else if (a === '--end-hold' && argv[i + 1]) opts.endHold = Number(argv[++i]);
    else if (a === '--dramatised-badge') opts.dramatisedBadge = true;
    else if (a === '--dramatised-slides' && argv[i + 1]) opts.dramatisedSlides = parseSlideList(argv[++i]);
    else if (a === '--with-demo') opts.withDemo = true;
    else if (a === '--no-demo') opts.withDemo = false;
    else if (a === '--demo-path' && argv[i + 1]) opts.demoPath = resolve(argv[++i]);
    else if (a === '--demo-start' && argv[i + 1]) opts.demoStart = Number(argv[++i]);
    else if (a === '--demo-end' && argv[i + 1]) opts.demoEnd = Number(argv[++i]);
    else if (a === '--demo-after-slide' && argv[i + 1]) opts.demoAfterSlide = Number(argv[++i]);
    else if (a === '--demo-audio' && argv[i + 1]) opts.demoAudio = argv[++i];
    else if (a === '--burn-subs') opts.burnSubs = true;
    else if (a === '--crf' && argv[i + 1]) opts.crf = Number(argv[++i]);
    else if (a === '--help' || a === '-h') {
      console.log(`Usage: node scripts/media/pres/render.mjs [options]

Options:
  --deck <path>             PDF deck path (default: media/deck.pdf)
  --work-dir <path>         Working dir with vo-manifest.json (default: media/raw/pres)
  --output <path>           Output MP4 path (default: media/raw/presentation.mp4)
  --srt-output <path>       Output English SRT path (default: <output>.srt -> media/raw/presentation.srt)
  --fade-frames <0..6>      Crossfade length in frames at 30 fps (default: 0 = hard cuts; 1..6 = crossfade)
  --pre-pad <sec>           Lead-in silence per slide (default: 0.40)
  --post-pad <sec>          Tail silence per slide (default: 0.55)
  --end-hold <sec>          Extra hold on final QR slide (default: 2.00)
  --with-demo               Splice demo clip after slide 5 (before safety slide); auto-skipped if total > 5:00
  --no-demo                 Disable demo splice
  --demo-path <path>        Demo MP4 to splice (default: media/raw/demo.mp4)
  --demo-start <sec>        Demo clip start seconds (default: 4)
  --demo-end <sec>          Demo clip end seconds (default: 34)
  --demo-after-slide <n>    Insert demo segment after slide N (default: 5)
  --demo-audio <mode>       Demo audio handling: keep | mute (default: keep)
  --dramatised-badge        Draw fallback "Dramatised demo" pill on targeted slides (off by default)
  --dramatised-slides <csv> Comma-separated slide indices for --dramatised-badge (default: 7,11 -> PDF p.8 & p.12)
  --burn-subs               Burn English subtitles into a bottom band without covering slide content (off by default)
  --crf <num>               x264 CRF quality (default: 20)
`);
      process.exit(0);
    } else {
      throw new Error(`Unknown argument: ${a}`);
    }
  }

  if (!opts.srtOutput) {
    opts.srtOutput = opts.output.replace(/\.[^.]+$/, '') + '.srt';
  }
  if (!Number.isInteger(opts.fadeFrames) || opts.fadeFrames < 0 || opts.fadeFrames > 6) {
    throw new Error(`--fade-frames must be an integer between 0 and 6 (got ${opts.fadeFrames})`);
  }
  if (opts.demoAudio !== 'keep' && opts.demoAudio !== 'mute') {
    throw new Error(`--demo-audio must be "keep" or "mute" (got ${opts.demoAudio})`);
  }
  return opts;
}

function runCmd(cmd, args, { captureStderr = false } = {}) {
  try {
    return execFileSync(cmd, args, {
      encoding: 'utf8',
      maxBuffer: 32 * 1024 * 1024,
      stdio: captureStderr ? ['ignore', 'pipe', 'pipe'] : ['ignore', 'pipe', 'inherit'],
    });
  } catch (err) {
    if (captureStderr && err.stderr) {
      throw new Error(`${cmd} failed: ${err.stderr.slice(-800)}`);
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
  const subtitle = streams.find((s) => s.codec_type === 'subtitle') || null;
  return {
    durationSec: Number(data.format?.duration || 0),
    sizeBytes: Number(data.format?.size || 0),
    video,
    audio,
    subtitle,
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
  const tenths = Math.round(Math.max(0, sec) * 10);
  const m = Math.floor(tenths / 600);
  const r = (tenths % 600) / 10;
  return `${m}:${r < 10 ? '0' : ''}${r.toFixed(1)}`;
}

function formatMMSSInt(sec) {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

function snapToFrame(sec) {
  return Number((Math.round(sec * FPS) / FPS).toFixed(4));
}

function createTimelineItems(clips, pageMap, opts, includeDemo) {
  const fadeSec = opts.fadeFrames / FPS;
  const badgeSlides = new Set(opts.dramatisedSlides || [7, 11]);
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
    const rawSlot = prePad + voDur + postPad;
    const slotSec = snapToFrame(rawSlot);
    const adjustedPostPad = Number(Math.max(0, slotSec - prePad - voDur).toFixed(4));

    items.push({
      kind: 'slide',
      slide: c.slide,
      pdfPage: c.pdfPage,
      doneBy: c.doneBy,
      doneBySec: c.doneBySec,
      spokenText: (c.spokenText || c.ttsText || '').trim(),
      imagePath: pageMap.get(c.pdfPage),
      audioPath: voFile,
      voDurSec: Number(voDur.toFixed(4)),
      prePadSec: Number(prePad.toFixed(4)),
      postPadSec: adjustedPostPad,
      slotSec,
      addDramatisedBadge: opts.dramatisedBadge && badgeSlides.has(c.slide),
    });

    if (includeDemo && c.slide === opts.demoAfterSlide) {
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
      const clipDur = snapToFrame(end - start);
      items.push({
        kind: 'demo',
        label: `demo (${start}s-${end}s)`,
        demoPath: opts.demoPath,
        trimStartSec: start,
        trimEndSec: Number((start + clipDur).toFixed(4)),
        hasAudio: Boolean(demoProbe.audio) && opts.demoAudio !== 'mute',
        slotSec: clipDur,
        addDramatisedBadge: false, // demo.mp4 already carries the continuous "Dramatised demo" pill
      });
    }
  }
  return items;
}

function tightenPaddingToFit(items, fadeSec, targetCapSec) {
  let totalSec = items.reduce((acc, it) => acc + it.slotSec, 0);
  if (totalSec <= targetCapSec) return totalSec;

  const minPre = Math.max(0.2, fadeSec + 0.08);
  const minPost = 0.25;
  const reducible = items.reduce((acc, it) => {
    if (it.kind !== 'slide') return acc;
    return acc + Math.max(0, it.prePadSec - minPre) + Math.max(0, it.postPadSec - minPost);
  }, 0);
  const excess = totalSec - targetCapSec;
  if (reducible <= 0) return totalSec;

  const ratio = Math.min(1, excess / reducible);
  for (const it of items) {
    if (it.kind !== 'slide') continue;
    const cutPre = Math.max(0, it.prePadSec - minPre) * ratio;
    const cutPost = Math.max(0, it.postPadSec - minPost) * ratio;
    it.prePadSec = Number((it.prePadSec - cutPre).toFixed(4));
    const newSlot = snapToFrame(it.prePadSec + it.voDurSec + (it.postPadSec - cutPost));
    it.slotSec = Math.max(snapToFrame(it.prePadSec + it.voDurSec + minPost * 0.5), newSlot);
    it.postPadSec = Number(Math.max(0, it.slotSec - it.prePadSec - it.voDurSec).toFixed(4));
  }
  return items.reduce((acc, it) => acc + it.slotSec, 0);
}

function buildTimeline(clips, pageMap, opts) {
  const fadeSec = opts.fadeFrames / FPS;
  let withDemoApplied = Boolean(opts.withDemo);
  let demoSkippedDueToDuration = false;
  let demoSkipReason = null;

  let items = createTimelineItems(clips, pageMap, opts, withDemoApplied);
  let totalSec = items.reduce((acc, it) => acc + it.slotSec, 0);

  if (totalSec > MAX_DURATION_SEC) {
    totalSec = tightenPaddingToFit(items, fadeSec, MAX_DURATION_SEC - 0.5);
    if (totalSec <= MAX_DURATION_SEC) {
      console.log(`Adjusted slide padding to fit <= 5:00 cap (new total: ${formatMMSS(totalSec)})`);
    }
  }

  // Hard 5:00 guard: if the spliced timeline is STILL over 300s, skip the demo splice automatically
  if (withDemoApplied && totalSec > MAX_DURATION_SEC) {
    const attemptedSec = totalSec;
    demoSkippedDueToDuration = true;
    withDemoApplied = false;
    demoSkipReason = `Spliced duration ${attemptedSec.toFixed(2)}s (${formatMMSS(attemptedSec)}) exceeds the 5:00 (${MAX_DURATION_SEC}s) hard limit even after tightening slide padding; skipped --with-demo splice automatically.`;
    console.warn(`\nWARNING: ${demoSkipReason}\n`);

    items = createTimelineItems(clips, pageMap, opts, false);
    totalSec = items.reduce((acc, it) => acc + it.slotSec, 0);
    if (totalSec > MAX_DURATION_SEC) {
      totalSec = tightenPaddingToFit(items, fadeSec, MAX_DURATION_SEC - 0.5);
      console.log(`Adjusted slide-only padding to fit <= 5:00 cap (new total: ${formatMMSS(totalSec)})`);
    }
  }

  // Compute exact frame-aligned start/end timestamps
  let cursor = 0;
  for (const it of items) {
    it.startSec = Number(cursor.toFixed(4));
    cursor += it.slotSec;
    it.endSec = Number(cursor.toFixed(4));
  }

  return {
    items,
    totalSec: Number(cursor.toFixed(4)),
    withDemoApplied,
    demoSkippedDueToDuration,
    demoSkipReason,
  };
}

// ---------- Subtitle (SRT) generation ----------

function splitIntoSentences(text) {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];

  // Protect common abbreviations from sentence-break splitting
  const protectedText = cleaned.replace(
    /\b(Mr|Mrs|Ms|Dr|Prof|St|vs|etc|e\.g|i\.e|a\.m|p\.m)\./gi,
    (m) => m.replace(/\./g, '\uE000')
  );

  const raw = protectedText.split(/(?<=[.?!]["”’)]*)\s+(?=[A-Z0-9"“‘'])/);
  return raw
    .map((s) => s.replace(/\uE000/g, '.').trim())
    .filter(Boolean);
}

function wrapTwoLines(text, maxLineLen = MAX_SUB_LINE_CHARS) {
  const s = text.trim();
  if (s.length <= maxLineLen) return [s];

  const words = s.split(/\s+/);
  if (words.length === 1) return [s];

  let best = null;
  let bestScore = Infinity;

  for (let i = 1; i < words.length; i++) {
    const line1 = words.slice(0, i).join(' ');
    const line2 = words.slice(i).join(' ');
    if (line1.length <= maxLineLen && line2.length <= maxLineLen) {
      // Balance line lengths, slightly preferring a slightly longer first line or punctuation break
      const diff = Math.abs(line1.length - line2.length);
      const punctBonus = /[,;:\-–—]$/.test(line1) ? -6 : 0;
      const score = diff + punctBonus;
      if (score < bestScore) {
        bestScore = score;
        best = [line1, line2];
      }
    }
  }
  return best;
}

function splitLongChunkIntoCues(sentence, maxLineLen = MAX_SUB_LINE_CHARS) {
  const direct = wrapTwoLines(sentence, maxLineLen);
  if (direct) return [direct];

  const words = sentence.split(/\s+/);
  // Try increasing cue counts k = 2, 3, ... until every piece fits cleanly in <= 2 lines x maxLineLen
  for (let k = 2; k <= words.length; k++) {
    const pieces = [];
    let startIdx = 0;
    let ok = true;

    for (let part = 0; part < k; part++) {
      if (part === k - 1) {
        const chunk = words.slice(startIdx).join(' ');
        const wrapped = wrapTwoLines(chunk, maxLineLen);
        if (!wrapped) {
          ok = false;
          break;
        }
        pieces.push(wrapped);
        break;
      }

      const remainingWords = words.slice(startIdx);
      const remainingChars = remainingWords.join(' ').length;
      const targetChars = remainingChars / (k - part);

      let bestSplit = -1;
      let bestCost = Infinity;
      let accLen = 0;

      for (let w = startIdx; w < words.length - (k - part - 1); w++) {
        accLen += (w > startIdx ? 1 : 0) + words[w].length;
        const candidate = words.slice(startIdx, w + 1).join(' ');
        if (!wrapTwoLines(candidate, maxLineLen)) {
          if (accLen > maxLineLen * 2 + 4) break;
          continue;
        }
        let cost = Math.abs(accLen - targetChars);
        // Prefer breaking at natural clause punctuation or before conjunctions
        if (/[,;:\-–—]$/.test(words[w])) cost -= 14;
        const nextWord = (words[w + 1] || '').toLowerCase();
        if (/^(and|but|or|yet|so|that|with|which|because|while|then|for)$/.test(nextWord)) {
          cost -= 8;
        }
        if (cost < bestCost) {
          bestCost = cost;
          bestSplit = w + 1;
        }
      }

      if (bestSplit <= startIdx) {
        ok = false;
        break;
      }
      const chunk = words.slice(startIdx, bestSplit).join(' ');
      const wrapped = wrapTwoLines(chunk, maxLineLen);
      if (!wrapped) {
        ok = false;
        break;
      }
      pieces.push(wrapped);
      startIdx = bestSplit;
    }

    if (ok && pieces.length === k) return pieces;
  }

  // Fallback greedy word-chunker if an individual token exceeds maxLineLen
  const fallback = [];
  let cur = '';
  for (const w of words) {
    const cand = cur ? `${cur} ${w}` : w;
    if (cur && !wrapTwoLines(cand, maxLineLen)) {
      fallback.push(wrapTwoLines(cur, maxLineLen) || [cur]);
      cur = w;
    } else {
      cur = cand;
    }
  }
  if (cur) fallback.push(wrapTwoLines(cur, maxLineLen) || [cur]);
  return fallback;
}

function splitTextIntoSubtitleLines(text, maxLineLen = MAX_SUB_LINE_CHARS) {
  const sentences = splitIntoSentences(text);
  const cues = [];
  for (const sent of sentences) {
    const wrappedCues = splitLongChunkIntoCues(sent, maxLineLen);
    for (const lines of wrappedCues) {
      cues.push(lines);
    }
  }
  return cues;
}

function formatSrtTimestamp(sec) {
  const totalMs = Math.max(0, Math.round(sec * 1000));
  const ms = totalMs % 1000;
  const totalS = Math.floor(totalMs / 1000);
  const s = totalS % 60;
  const totalM = Math.floor(totalS / 60);
  const m = totalM % 60;
  const h = Math.floor(totalM / 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
}

function buildProportionalSlideCues(it, lineGroups) {
  const clipStart = it.startSec + it.prePadSec;
  const clipEnd = Math.min(it.endSec, clipStart + it.voDurSec);
  const span = Math.max(0.1, clipEnd - clipStart);

  // Weight each cue proportionally to its character count plus light pause weight for punctuation
  const weights = lineGroups.map((lines) => {
    const joined = lines.join(' ');
    const endPause = /[.?!]["”’)]*$/.test(joined) ? 5 : /[,;:]$/.test(joined) ? 2 : 0;
    return Math.max(4, joined.length + endPause);
  });
  const totalWeight = weights.reduce((a, b) => a + b, 0);

  const slideCues = [];
  let cursor = clipStart;
  for (let i = 0; i < lineGroups.length; i++) {
    const dur = (span * weights[i]) / totalWeight;
    const startSec = Number(cursor.toFixed(3));
    const endSec = i === lineGroups.length - 1 ? Number(clipEnd.toFixed(3)) : Number((cursor + dur).toFixed(3));
    cursor += dur;
    slideCues.push({
      slide: it.slide,
      startSec,
      endSec: Math.max(startSec + 0.05, endSec),
      lines: lineGroups[i],
    });
  }
  return slideCues;
}

function formatCueTime(sec) {
  const s = Math.max(0, sec);
  const m = Math.floor(s / 60);
  const r = s - m * 60;
  return `${m}:${r < 10 ? '0' : ''}${r.toFixed(2)}`;
}

async function buildSubtitles(items, opts) {
  const { key: openaiApiKey, source: keySource } = loadOpenAIApiKey(REPO_ROOT);
  const cues = [];
  let seq = 1;
  let alignedSlides = 0;
  let fallbackSlides = 0;
  let cachedSlides = 0;
  let apiSlides = 0;
  let warnedNoKey = false;

  for (let itemIdx = 0; itemIdx < items.length; itemIdx++) {
    const it = items[itemIdx];
    if (it.kind !== 'slide' || !it.spokenText) continue;

    const lineGroups = splitTextIntoSubtitleLines(it.spokenText, MAX_SUB_LINE_CHARS);
    if (lineGroups.length === 0) continue;

    const propCues = buildProportionalSlideCues(it, lineGroups);
    const nextItemKind = items[itemIdx + 1]?.kind || null;

    let finalSlideCues = null;
    let timingSource = 'fallback';
    let fallbackReason = null;

    const tsRes = await getClipWordTimestamps({
      audioPath: it.audioPath,
      slide: it.slide,
      spokenText: it.spokenText,
      workDir: opts.workDir,
      apiKey: openaiApiKey,
    });

    if (tsRes.words) {
      const alignment = alignCueLinesToWords(lineGroups, tsRes.words, it.voDurSec);
      if (alignment.ok) {
        finalSlideCues = computeAlignedSlideCues({
          lineGroups,
          item: it,
          cueWordSpans: alignment.cueWordSpans,
          nextItemKind,
        });
        timingSource = tsRes.source === 'cache' ? 'whisper-cache' : 'whisper-api';
        alignedSlides++;
        if (tsRes.source === 'cache') cachedSlides++;
        else apiSlides++;
      } else {
        fallbackReason = alignment.reason;
      }
    } else {
      fallbackReason = tsRes.reason;
      if (tsRes.source === 'none' && !warnedNoKey) {
        warnedNoKey = true;
        console.warn(
          'WARNING: OPENAI_API_KEY not found in env or .env.local (and clip not cached); falling back to proportional subtitle timing.'
        );
      }
    }

    if (!finalSlideCues) {
      fallbackSlides++;
      if (fallbackReason && tsRes.source !== 'none') {
        console.warn(
          `WARNING: Slide ${String(it.slide).padStart(2, '0')} subtitle alignment failed (${fallbackReason}); falling back to proportional timing.`
        );
      } else if (tsRes.source === 'none') {
        console.warn(
          `WARNING: Slide ${String(it.slide).padStart(2, '0')} using proportional subtitle timing (no cached Whisper timestamps and no API key).`
        );
      }
      finalSlideCues = propCues;
      timingSource = 'fallback';
    }

    for (let i = 0; i < finalSlideCues.length; i++) {
      const c = finalSlideCues[i];
      const oldStartSec = propCues[i].startSec;
      const deltaSec = Number((c.startSec - oldStartSec).toFixed(3));
      cues.push({
        index: seq++,
        slide: it.slide,
        startSec: c.startSec,
        endSec: c.endSec,
        oldStartSec,
        deltaSec,
        timingSource,
        wordStartSec: c.wordStartSec ?? null,
        wordEndSec: c.wordEndSec ?? null,
        lines: c.lines,
      });
    }
  }

  console.log(
    `\nSubtitle alignment summary: ${alignedSlides} aligned (${cachedSlides} cached, ${apiSlides} OpenAI API` +
      `${keySource ? `, key=${keySource}` : ''}), ${fallbackSlides} proportional fallback`
  );
  console.log('Per-cue timing report (old start -> new start, delta):');
  for (const c of cues) {
    const sign = c.deltaSec >= 0 ? '+' : '';
    const preview = c.lines.join(' ').slice(0, 48);
    const srcTag = c.timingSource === 'fallback' ? 'prop' : 'word';
    console.log(
      `  #${String(c.index).padStart(2, ' ')} [s${String(c.slide).padStart(2, '0')}/${srcTag}]  ` +
        `${formatCueTime(c.oldStartSec)} -> ${formatCueTime(c.startSec)} (${sign}${c.deltaSec.toFixed(2)}s)  ` +
        `end ${formatCueTime(c.endSec)}  "${preview}"`
    );
  }
  console.log('');

  return {
    cues,
    alignmentSummary: {
      alignedSlides,
      cachedSlides,
      apiSlides,
      fallbackSlides,
    },
  };
}

function formatSrt(cues) {
  return (
    cues
      .map(
        (c) =>
          `${c.index}\n${formatSrtTimestamp(c.startSec)} --> ${formatSrtTimestamp(c.endSec)}\n${c.lines.join('\n')}`
      )
      .join('\n\n') + '\n'
  );
}

// ---------- Playwright Chromium PNG overlay helpers (no FFmpeg drawtext/libass needed) ----------

async function renderDramatisedBadgePng(outPngPath) {
  const fredokaPath = resolve(FONTS_DIR, 'Fredoka.ttf');
  if (!existsSync(fredokaPath)) {
    throw new Error(`Missing font ${fredokaPath}`);
  }
  const fredokaB64 = readFileSync(fredokaPath).toString('base64');

  const launchOpts = { headless: true };
  const chromePath = process.env.CHROME_PATH || (existsSync(MAC_CHROME) ? MAC_CHROME : undefined);
  if (chromePath) launchOpts.executablePath = chromePath;

  const browser = await chromium.launch(launchOpts);
  try {
    const page = await browser.newPage({ viewport: { width: 800, height: 160 }, deviceScaleFactor: 1 });
    await page.setContent(`<!doctype html>
<html>
<head><meta charset="utf-8" />
<style>
  @font-face {
    font-family: 'FredokaLocal';
    src: url(data:font/ttf;base64,${fredokaB64}) format('truetype');
    font-weight: 300 700;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { background: transparent; overflow: hidden; }
  .wrap { display: inline-flex; padding: 4px 6px 10px 4px; background: transparent; }
  .pill {
    display: inline-flex;
    align-items: center;
    font-family: 'FredokaLocal', sans-serif;
    font-weight: 600;
    font-size: 26px;
    line-height: 1.15;
    letter-spacing: 0.01em;
    white-space: nowrap;
    padding: 9px 20px;
    border-radius: 999px;
    background: #2b2350;
    color: #fff8ec;
    border: 3px solid #fff8ec;
    box-shadow: 0 4px 0 rgba(18, 13, 42, 0.55);
    -webkit-font-smoothing: antialiased;
  }
</style>
</head>
<body><div class="wrap"><div class="pill">Dramatised demo</div></div></body>
</html>`);
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const wrap = page.locator('.wrap');
    const box = await wrap.boundingBox();
    await wrap.screenshot({ path: outPngPath, omitBackground: true });
    return {
      pngPath: outPngPath,
      width: Math.ceil(box.width),
      height: Math.ceil(box.height),
    };
  } finally {
    await browser.close();
  }
}

/**
 * Render bottom-band subtitle PNGs (1920 x SUB_BAND_HEIGHT) using local Fredoka.ttf
 * and emit an FFmpeg concat demuxer script covering [0, totalSec].
 */
async function renderBurnedSubtitleTrack(cues, totalSec, subDir) {
  mkdirSync(subDir, { recursive: true });
  const fredokaPath = resolve(FONTS_DIR, 'Fredoka.ttf');
  if (!existsSync(fredokaPath)) {
    throw new Error(`Missing font ${fredokaPath}`);
  }
  const fredokaB64 = readFileSync(fredokaPath).toString('base64');

  const launchOpts = { headless: true };
  const chromePath = process.env.CHROME_PATH || (existsSync(MAC_CHROME) ? MAC_CHROME : undefined);
  if (chromePath) launchOpts.executablePath = chromePath;

  const blankPng = resolve(subDir, 'band-blank.png');
  const browser = await chromium.launch(launchOpts);

  try {
    const page = await browser.newPage({
      viewport: { width: WIDTH, height: SUB_BAND_HEIGHT },
      deviceScaleFactor: 1,
    });
    await page.setContent(`<!doctype html>
<html>
<head><meta charset="utf-8" />
<style>
  @font-face {
    font-family: 'FredokaLocal';
    src: url(data:font/ttf;base64,${fredokaB64}) format('truetype');
    font-weight: 300 700;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: ${WIDTH}px;
    height: ${SUB_BAND_HEIGHT}px;
    background: #1b1533;
    overflow: hidden;
  }
  .band {
    width: ${WIDTH}px;
    height: ${SUB_BAND_HEIGHT}px;
    border-top: 2px solid rgba(255, 248, 236, 0.24);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 6px 80px;
    text-align: center;
    font-family: 'FredokaLocal', sans-serif;
    font-weight: 500;
    font-size: 32px;
    line-height: 1.24;
    letter-spacing: 0.01em;
    color: #fffdf8;
    -webkit-font-smoothing: antialiased;
  }
  .line { white-space: nowrap; }
</style>
</head>
<body><div class="band" id="band"></div></body>
</html>`);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: blankPng });

    for (const cue of cues) {
      const cuePng = resolve(subDir, `sub-${String(cue.index).padStart(4, '0')}.png`);
      await page.evaluate((lines) => {
        const band = document.getElementById('band');
        band.innerHTML = '';
        for (const text of lines) {
          const div = document.createElement('div');
          div.className = 'line';
          div.textContent = text;
          band.appendChild(div);
        }
      }, cue.lines);
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      await page.screenshot({ path: cuePng });
      cue.pngPath = cuePng;
    }
  } finally {
    await browser.close();
  }

  // Build concat demuxer timeline covering [0, totalSec]
  const concatLines = [];
  const addEntry = (filePath, durSec) => {
    if (durSec <= 0.001) return;
    const escaped = filePath.replace(/'/g, "'\\''");
    concatLines.push(`file '${escaped}'`);
    concatLines.push(`duration ${durSec.toFixed(4)}`);
  };

  let cursor = 0;
  for (const cue of cues) {
    const s = Math.max(cursor, cue.startSec);
    const e = Math.min(totalSec, cue.endSec);
    if (s > cursor + 0.002) {
      addEntry(blankPng, s - cursor);
      cursor = s;
    }
    if (e > cursor + 0.002) {
      addEntry(cue.pngPath, e - cursor);
      cursor = e;
    }
  }
  if (totalSec > cursor + 0.002) {
    addEntry(blankPng, totalSec - cursor);
  }
  // FFmpeg concat demuxer requires repeating the final file without duration
  const lastEsc = blankPng.replace(/'/g, "'\\''");
  concatLines.push(`file '${lastEsc}'`);

  const concatPath = resolve(subDir, 'subs-concat.txt');
  writeFileSync(concatPath, concatLines.join('\n') + '\n');
  return concatPath;
}

// ---------- Audio mixing & loudness normalisation ----------

function buildAudioMixAndNormalise(items, totalSec, workDir) {
  const rawMix = resolve(workDir, 'vo-mix-raw.wav');
  const normMix = resolve(workDir, 'vo-mix-norm.wav');

  const args = ['-y', '-v', 'error'];
  args.push('-f', 'lavfi', '-t', totalSec.toFixed(4), '-i', 'anullsrc=r=48000:cl=stereo');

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
      args.push('-ss', String(it.trimStartSec), '-t', it.slotSec.toFixed(4), '-i', it.demoPath);
      const delayMs = Math.round(it.startSec * 1000);
      const label = `a${inputIdx}`;
      // Tame sustained loud demo hits (~5-6 dB off Kai's squeak / Mei's pity hit) before final
      // loudnorm while preserving short/quiet SFX (card snap, Mei's crisp clack), and smooth
      // splice boundaries with 50 ms audio fades while keeping hard picture cuts.
      const fadeSec = Math.min(0.05, it.slotSec / 4);
      const fadeOutStart = Math.max(0, it.slotSec - fadeSec);
      const demoDynamics =
        'compand=attacks=0.20:decays=0.35:points=-80/-80|-27/-27|-15/-26|0/-25:soft-knee=2:delay=0.08';
      const demoFades =
        `afade=t=in:st=0:d=${fadeSec.toFixed(4)}:curve=qsin,` +
        `afade=t=out:st=${fadeOutStart.toFixed(4)}:d=${fadeSec.toFixed(4)}:curve=qsin`;
      filterParts.push(
        `[${inputIdx}:a]aresample=48000,aformat=channel_layouts=stereo,atrim=0:${it.slotSec.toFixed(4)},asetpts=PTS-STARTPTS,${demoDynamics},${demoFades},adelay=${delayMs}|${delayMs}[${label}]`
      );
      mixLabels.push(`[${label}]`);
      inputIdx++;
    }
  }

  filterParts.push(
    `${mixLabels.join('')}amix=inputs=${mixLabels.length}:duration=first:dropout_transition=0:normalize=0,atrim=0:${totalSec.toFixed(4)},asetpts=PTS-STARTPTS[aout]`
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

  console.log('Mixing positioned VO + optional demo audio timeline...');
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

// ---------- Final video + subtitle mux ----------

function getDramatisedBadgePosition(slide, burnSubs) {
  const activeHeight = burnSubs ? HEIGHT - SUB_BAND_HEIGHT : HEIGHT;
  const sideInset = burnSubs ? 96 : 0; // (1920 - 1728) / 2 when slide is fitted above the 108 px subtitle band
  if (slide === 7) {
    // PDF page 8 ("Workshops come before... Hi-Lite is during"): clear bottom-right margin
    return { x: `W-w-${56 + sideInset}`, y: `${activeHeight}-h-20` };
  }
  if (slide === 11) {
    // PDF page 12 (Close / QR): centered above the QR card on the clean right margin
    const yTop = burnSubs ? 42 : 48;
    return { x: `W-w-${172 + Math.round(sideInset * 0.85)}`, y: String(yTop) };
  }
  return { x: `W-w-${64 + sideInset}`, y: '64' };
}

function renderVideo({
  items,
  totalSec,
  audioWavPath,
  srtPath,
  badgeInfo,
  subsConcatPath,
  withDemoApplied,
  opts,
  crf,
}) {
  const fadeSec = opts.fadeFrames / FPS;
  const args = ['-y', '-v', 'error'];

  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const isLast = i === items.length - 1;
    const clipDur = it.slotSec + (!isLast && fadeSec > 0 ? fadeSec : 0);

    if (it.kind === 'slide') {
      args.push('-loop', '1', '-framerate', String(FPS), '-t', clipDur.toFixed(6), '-i', it.imagePath);
    } else {
      args.push('-ss', String(it.trimStartSec), '-t', (it.slotSec + 0.15).toFixed(6), '-i', it.demoPath);
    }
  }

  // Audio input
  const audioInputIdx = items.length;
  args.push('-i', audioWavPath);

  // Soft subtitle SRT input (always muxed as mov_text eng)
  const srtInputIdx = audioInputIdx + 1;
  args.push('-i', srtPath);

  let nextIdx = srtInputIdx + 1;

  // Optional dramatised pill PNG input
  let badgeInputIdx = null;
  if (badgeInfo) {
    badgeInputIdx = nextIdx++;
    args.push('-i', badgeInfo.pngPath);
  }

  // Optional burned-in bottom subtitle band concat stream
  let subsBandInputIdx = null;
  if (subsConcatPath) {
    subsBandInputIdx = nextIdx++;
    args.push('-f', 'concat', '-safe', '0', '-i', subsConcatPath);
  }

  const filterParts = [];
  const contentHeight = opts.burnSubs ? HEIGHT - SUB_BAND_HEIGHT : HEIGHT;
  const scalePad = opts.burnSubs
    ? `scale=${WIDTH}:${contentHeight}:force_original_aspect_ratio=decrease:flags=lanczos,pad=${WIDTH}:${HEIGHT}:(ow-iw)/2:0:color=${CREAM_BG},setsar=1,fps=${FPS},format=yuv420p`
    : `scale=${WIDTH}:${HEIGHT}:force_original_aspect_ratio=decrease:flags=lanczos,pad=${WIDTH}:${HEIGHT}:(ow-iw)/2:(oh-ih)/2:color=${CREAM_BG},setsar=1,fps=${FPS},format=yuv420p`;

  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const isLast = i === items.length - 1;
    const clipDur = it.slotSec + (!isLast && fadeSec > 0 ? fadeSec : 0);
    const exactFrames = Math.round(clipDur * FPS);
    const parts = [scalePad];

    if (it.kind === 'demo') {
      parts.push(`tpad=stop_mode=clone:stop_duration=0.25`);
    }
    parts.push(`trim=start_frame=0:end_frame=${exactFrames}`, 'setpts=PTS-STARTPTS');

    filterParts.push(`[${i}:v]${parts.join(',')}[v${i}]`);
  }

  let finalVideoLabel = 'v0';
  if (items.length > 1) {
    if (fadeSec > 0) {
      let prev = 'v0';
      for (let i = 1; i < items.length; i++) {
        const outLabel = i === items.length - 1 ? 'vcat' : `vx${i}`;
        const offset = items[i - 1].endSec;
        filterParts.push(
          `[${prev}][v${i}]xfade=transition=fade:duration=${fadeSec.toFixed(6)}:offset=${offset.toFixed(6)}[${outLabel}]`
        );
        prev = outLabel;
      }
      finalVideoLabel = 'vcat';
    } else {
      const concatInputs = items.map((_, i) => `[v${i}]`).join('');
      filterParts.push(`${concatInputs}concat=n=${items.length}:v=1:a=0[vcat]`);
      finalVideoLabel = 'vcat';
    }
  }

  // Optional dramatised pill overlay targeted strictly to configured slides
  if (badgeInfo && badgeInputIdx !== null) {
    const badgeTargets = items.filter((it) => it.kind === 'slide' && it.addDramatisedBadge);
    for (let b = 0; b < badgeTargets.length; b++) {
      const it = badgeTargets[b];
      const pos = getDramatisedBadgePosition(it.slide, opts.burnSubs);
      const outLabel = `vbadge${b}`;
      const endOp = it.endSec >= totalSec ? 'lte' : 'lt';
      filterParts.push(
        `[${finalVideoLabel}][${badgeInputIdx}:v]overlay=x=${pos.x}:y=${pos.y}:enable='gte(t,${it.startSec.toFixed(3)})*${endOp}(t,${it.endSec.toFixed(3)})':format=auto[${outLabel}]`
      );
      finalVideoLabel = outLabel;
    }
  }

  // Optional burned-in subtitle bottom band (y = 972..1080, never touches slide content)
  if (subsBandInputIdx !== null) {
    const bandY = HEIGHT - SUB_BAND_HEIGHT;
    filterParts.push(`[${subsBandInputIdx}:v]fps=${FPS},format=rgba[vsubband]`);
    filterParts.push(`[${finalVideoLabel}][vsubband]overlay=x=0:y=${bandY}:eof_action=pass:format=auto[vsubout]`);
    finalVideoLabel = 'vsubout';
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
    '-map',
    `${srtInputIdx}:0`,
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

  // Use stillimage tune only when no live-motion demo is spliced
  if (!withDemoApplied) {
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
    '-c:s',
    'mov_text',
    '-metadata:s:s:0',
    'language=eng',
    '-metadata:s:s:0',
    'title=English',
    '-movflags',
    '+faststart',
    '-t',
    totalSec.toFixed(4),
    opts.output
  );

  console.log(
    `Encoding ${relative(REPO_ROOT, opts.output)} (${WIDTH}x${HEIGHT} ${FPS}fps H.264 yuv420p, CRF ${crf}, ` +
      `${opts.fadeFrames > 0 ? `${opts.fadeFrames}-frame crossfades` : 'hard cuts'}` +
      `${withDemoApplied ? ', with demo splice' : ''}` +
      `${opts.burnSubs ? ', burned subs band' : ', soft mov_text subs'})...`
  );
  const res = spawnSync('ffmpeg', args, { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
  if (res.status !== 0) {
    throw new Error(`ffmpeg render failed:\n${(res.stderr || '').slice(-1200)}`);
  }
}

async function main() {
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

  // 2. Build exact timeline (with automatic 5:00 hard-cap guard for --with-demo)
  const { items, totalSec, withDemoApplied, demoSkippedDueToDuration, demoSkipReason } = buildTimeline(
    clips,
    pageMap,
    opts
  );

  console.log('\nTimeline plan:');
  for (const it of items) {
    if (it.kind === 'slide') {
      const cueStr = it.doneBy
        ? `cue ${it.doneBy} (${it.endSec <= it.doneBySec ? 'OK' : `+${(it.endSec - it.doneBySec).toFixed(1)}s`})`
        : 'opener';
      const badgeTag = it.addDramatisedBadge ? ' [+badge]' : '';
      console.log(
        `  slide ${String(it.slide).padStart(2, '0')} (PDF p.${String(it.pdfPage).padStart(2, ' ')})  ` +
          `${formatMMSS(it.startSec)} -> ${formatMMSS(it.endSec)}  ` +
          `(slot ${it.slotSec.toFixed(2)}s = ${it.prePadSec.toFixed(2)} + vo ${it.voDurSec.toFixed(2)} + ${it.postPadSec.toFixed(2)})  ${cueStr}${badgeTag}`
      );
    } else {
      console.log(
        `  DEMO     (${it.label})  ${formatMMSS(it.startSec)} -> ${formatMMSS(it.endSec)}  (slot ${it.slotSec.toFixed(2)}s, audio=${it.hasAudio ? 'keep' : 'mute'})`
      );
    }
  }
  console.log(`Planned total duration: ${totalSec.toFixed(2)}s (${formatMMSSInt(totalSec)})\n`);

  if (totalSec > MAX_DURATION_SEC) {
    console.warn(`WARNING: Total duration (${totalSec.toFixed(2)}s) exceeds 5:00 (${MAX_DURATION_SEC}s) limit!`);
  }

  // 3. Generate English SRT aligned to real Whisper word timestamps (or proportional fallback)
  const { cues: subCues, alignmentSummary } = await buildSubtitles(items, opts);
  mkdirSync(dirname(opts.srtOutput), { recursive: true });
  writeFileSync(opts.srtOutput, formatSrt(subCues), 'utf8');
  console.log(`Generated English SRT (${subCues.length} cues): ${relative(REPO_ROOT, opts.srtOutput)}`);

  // 4. Optional PNG overlays (dramatised fallback pill / burned bottom subtitle band)
  let badgeInfo = null;
  if (opts.dramatisedBadge && items.some((it) => it.kind === 'slide' && it.addDramatisedBadge)) {
    badgeInfo = await renderDramatisedBadgePng(resolve(opts.workDir, 'pill-dramatised.png'));
    console.log(
      `Rendered fallback dramatised pill (${badgeInfo.width}x${badgeInfo.height}) for slides: ${opts.dramatisedSlides.join(', ')}`
    );
  }

  let subsConcatPath = null;
  if (opts.burnSubs) {
    console.log(`Rendering ${subCues.length} bottom-band subtitle PNGs (y=${HEIGHT - SUB_BAND_HEIGHT}..${HEIGHT})...`);
    subsConcatPath = await renderBurnedSubtitleTrack(subCues, totalSec, resolve(opts.workDir, 'subs-band'));
  }

  // 5. Mix audio + 2-pass -16 LUFS loudnorm
  const { rawMix, normMix } = buildAudioMixAndNormalise(items, totalSec, opts.workDir);
  const loudnormStats = runLoudnormTwoPass(rawMix, normMix);

  // 6. Render final video (auto-retry with higher CRF if > 50 MB)
  let crf = opts.crf;
  renderVideo({
    items,
    totalSec,
    audioWavPath: normMix,
    srtPath: opts.srtOutput,
    badgeInfo,
    subsConcatPath,
    withDemoApplied,
    opts,
    crf,
  });
  let fileSizeBytes = statSync(opts.output).size;
  if (fileSizeBytes > MAX_BYTES) {
    console.warn(`Output ${(fileSizeBytes / 1024 / 1024).toFixed(2)} MB > 50 MB; re-encoding at CRF 25...`);
    crf = 25;
    renderVideo({
      items,
      totalSec,
      audioWavPath: normMix,
      srtPath: opts.srtOutput,
      badgeInfo,
      subsConcatPath,
      withDemoApplied,
      opts,
      crf,
    });
    fileSizeBytes = statSync(opts.output).size;
  }

  // 7. Verify final output via ffprobe
  const outProbe = probeMedia(opts.output);
  const sizeMB = fileSizeBytes / (1024 * 1024);

  const report = {
    renderedAt: new Date().toISOString(),
    output: relative(REPO_ROOT, opts.output),
    srtOutput: relative(REPO_ROOT, opts.srtOutput),
    subtitleCueCount: subCues.length,
    subtitleAlignment: alignmentSummary,
    burnSubs: opts.burnSubs,
    dramatisedBadge: opts.dramatisedBadge,
    dramatisedSlides: opts.dramatisedBadge ? opts.dramatisedSlides : [],
    provider: manifest.provider,
    isPlaceholder: manifest.isPlaceholder,
    voice: manifest.voice,
    withDemoRequested: opts.withDemo,
    withDemo: withDemoApplied,
    demoSkippedDueToDuration,
    demoSkipReason,
    demoAfterSlide: withDemoApplied ? opts.demoAfterSlide : null,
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
    subtitle: outProbe.subtitle
      ? {
          codec: outProbe.subtitle.codec_name,
          language: outProbe.subtitle.tags?.language || null,
          title: outProbe.subtitle.tags?.title || null,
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
            addDramatisedBadge: it.addDramatisedBadge,
          }
        : {
            kind: 'demo',
            label: it.label,
            startSec: it.startSec,
            endSec: it.endSec,
            slotSec: it.slotSec,
            hasAudio: it.hasAudio,
          }
    ),
  };

  const reportPath = resolve(opts.workDir, 'render-report.json');
  writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n');

  console.log('\nRender complete!');
  console.log(`  Output:    ${report.output}`);
  console.log(`  SRT:       ${report.srtOutput} (${report.subtitleCueCount} cues)`);
  console.log(`  Duration:  ${report.durationSec}s (${report.durationFormatted}) [<=5:00: ${report.underFiveMinutes ? 'PASS' : 'FAIL'}]`);
  console.log(`  Size:      ${report.fileSizeMB} MB [<=50 MB: ${report.underFiftyMB ? 'PASS' : 'FAIL'}]`);
  console.log(`  Video:     ${report.video?.codec} ${report.video?.width}x${report.video?.height} ${report.video?.pixFmt} @ ${report.video?.fps}`);
  console.log(`  Audio:     ${report.audio?.codec} ${report.audio?.sampleRate}Hz ${report.audio?.channels}ch, ${loudnormStats.output?.output_i ?? '-16'} LUFS`);
  console.log(`  Subtitles: ${report.subtitle?.codec ?? 'none'} (lang=${report.subtitle?.language ?? '?'}, burned=${report.burnSubs})`);
  console.log(`  Report:    ${relative(REPO_ROOT, reportPath)}`);

  if (!report.underFiveMinutes || !report.underFiftyMB) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(`ERROR: ${err.message}`);
  process.exit(1);
});
