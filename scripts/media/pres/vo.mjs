#!/usr/bin/env node
/**
 * Generate per-slide voiceover clips for the Hi-Lite presentation video.
 *
 * Reads pitch/script.txt, strips slide markers and [bracketed] presenter cues,
 * handles the [team name] placeholder, and synthesises one MP3 per slide section
 * into media/raw/pres/vo-XX.mp3 using ElevenLabs (falling back to macOS `say`
 * if the API key is missing or rejected).
 *
 * Never prints, logs, or writes ELEVENLABS_API_KEY anywhere.
 */

import { execFileSync, execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(__dirname, '..', '..', '..');

const DEFAULT_SCRIPT = resolve(REPO_ROOT, 'pitch', 'script.txt');
const DEFAULT_OUT_DIR = resolve(REPO_ROOT, 'media', 'raw', 'pres');
const DEFAULT_VOICE_ID = 'SAz9YHcvj6GT2YYXdXww'; // River - Relaxed, Neutral, Informative
const DEFAULT_MODEL_ID = 'eleven_multilingual_v2';
const DEFAULT_SAY_VOICE = 'Samantha';

function parseArgs(argv) {
  const opts = {
    script: DEFAULT_SCRIPT,
    outDir: DEFAULT_OUT_DIR,
    voice: null,
    model: DEFAULT_MODEL_ID,
    teamName: null,
    speed: 0.98,
    slowSpeed: 0.91,
    force: false,
    fallbackSay: false,
    dryRun: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--script' && argv[i + 1]) opts.script = resolve(argv[++i]);
    else if (a === '--out-dir' && argv[i + 1]) opts.outDir = resolve(argv[++i]);
    else if (a === '--voice' && argv[i + 1]) opts.voice = argv[++i];
    else if (a === '--model' && argv[i + 1]) opts.model = argv[++i];
    else if (a === '--team-name' && argv[i + 1]) opts.teamName = argv[++i];
    else if (a === '--speed' && argv[i + 1]) opts.speed = Number(argv[++i]);
    else if (a === '--slow-speed' && argv[i + 1]) opts.slowSpeed = Number(argv[++i]);
    else if (a === '--force') opts.force = true;
    else if (a === '--fallback-say') opts.fallbackSay = true;
    else if (a === '--dry-run') opts.dryRun = true;
    else if (a === '--help' || a === '-h') {
      console.log(`Usage: node scripts/media/pres/vo.mjs [options]

Options:
  --script <path>      Path to pitch script (default: pitch/script.txt)
  --out-dir <path>     Output directory for vo-XX.mp3 (default: media/raw/pres)
  --voice <id>         ElevenLabs voice ID (default: ${DEFAULT_VOICE_ID}, River)
  --model <id>         ElevenLabs model ID (default: ${DEFAULT_MODEL_ID})
  --team-name <name>   Replace [team name] placeholder instead of omitting it
  --speed <num>        Normal speech speed multiplier (default: 0.98)
  --slow-speed <num>   Speed multiplier for [pause, slower] slides (default: 0.91)
  --force              Re-generate all clips even if unchanged
  --fallback-say       Force macOS say placeholder voice instead of ElevenLabs
  --dry-run            Parse script and print cleaned sections without generating audio
`);
      process.exit(0);
    } else {
      throw new Error(`Unknown argument: ${a}`);
    }
  }
  return opts;
}

/**
 * Load ELEVENLABS_API_KEY from env or .env.local (repo root, or main git worktree root).
 * Never logs or returns the key in errors.
 */
function loadElevenLabsApiKey() {
  if (process.env.ELEVENLABS_API_KEY && process.env.ELEVENLABS_API_KEY.trim()) {
    return { key: process.env.ELEVENLABS_API_KEY.trim(), source: 'process.env' };
  }
  const candidates = [resolve(REPO_ROOT, '.env.local')];
  try {
    const commonGit = execSync('git rev-parse --git-common-dir', {
      cwd: REPO_ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    const mainRoot = resolve(REPO_ROOT, commonGit, '..');
    const mainEnv = resolve(mainRoot, '.env.local');
    if (!candidates.includes(mainEnv)) candidates.push(mainEnv);
  } catch {
    // Not inside a git worktree or git unavailable; repo root candidate is enough.
  }

  for (const envPath of candidates) {
    if (!existsSync(envPath)) continue;
    const raw = readFileSync(envPath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const m = trimmed.match(/^(?:export\s+)?ELEVENLABS_API_KEY\s*=\s*(.*)$/);
      if (m) {
        const val = m[1].trim().replace(/^["']|["']$/g, '').trim();
        if (val) return { key: val, source: '.env.local' };
      }
    }
  }
  return { key: null, source: null };
}

function redact(text, secret) {
  if (!secret || !text) return String(text ?? '');
  return String(text).split(secret).join('[REDACTED]');
}

function parseTimeCue(mmss) {
  const m = mmss.match(/^(\d+):(\d{2})$/);
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

/**
 * Parse pitch/script.txt into ordered slide sections.
 * Mapping verified against media/deck.pdf & pitch/HANDOFF.md:
 *   slide N (0..11) -> PDF page N + 1 (1..12).
 */
export function parseScript(scriptText, teamName = null) {
  const lines = scriptText.split(/\r?\n/);
  const sections = [];
  let current = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    // Stop at presenter footer sections
    if (/^(IF YOU'RE RUNNING LONG|KEYS)\b/.test(line)) {
      break;
    }

    const headerMatch = line.match(/^\(slide\s+(\d+)([^)]*)\)(.*)$/i);
    if (headerMatch) {
      if (current) sections.push(current);
      const slideIndex = Number(headerMatch[1]);
      const meta = headerMatch[2] || '';
      const trailing = headerMatch[3] || '';
      const doneMatch = meta.match(/done\s+by\s+(\d+:\d{2})/i);
      const bracketCues = [];
      for (const bm of trailing.matchAll(/\[([^\]]+)\]/g)) {
        bracketCues.push(bm[1].trim());
      }
      current = {
        slide: slideIndex,
        pdfPage: slideIndex + 1,
        header: line,
        doneBy: doneMatch ? doneMatch[1] : null,
        doneBySec: doneMatch ? parseTimeCue(doneMatch[1]) : null,
        cues: bracketCues,
        rawLines: [],
      };
      continue;
    }

    if (current && line.length > 0) {
      current.rawLines.push(line);
    }
  }
  if (current) sections.push(current);

  return sections.map((sec) => {
    let text = sec.rawLines.join(' ');
    const hadTeamPlaceholder = /\[team name\]/i.test(text);

    // Handle [team name] placeholder before stripping presenter brackets
    if (hadTeamPlaceholder) {
      if (teamName && teamName.trim()) {
        text = text.replace(/\[team name\]/gi, teamName.trim());
      } else {
        // Speak the opener cleanly without the placeholder
        text = text.replace(
          /Hi,\s+we're\s+\[team name\],?\s+and\s+this\s+is\s+Hi-Lite\.?/i,
          'Hi, this is Hi-Lite.'
        );
        // Safety fallback if wording changes slightly
        text = text.replace(/\[team name\]/gi, '');
      }
    }

    // Collect any inline bracket cues and remove them from spoken text
    for (const bm of text.matchAll(/\[([^\]]+)\]/g)) {
      sec.cues.push(bm[1].trim());
    }
    text = text.replace(/\[[^\]]*\]/g, '');
    // Strip any inline slide markers
    text = text.replace(/\(slide\s+\d+[^)]*\)/gi, '');
    // Normalize spaces and punctuation spacing
    text = text.replace(/\s+/g, ' ').replace(/\s+([,.;:?!])/g, '$1').trim();

    const isSlower = sec.cues.some((c) => /slower|pause/i.test(c));
    const ttsText = formatForTts(text);

    return {
      slide: sec.slide,
      pdfPage: sec.pdfPage,
      doneBy: sec.doneBy,
      doneBySec: sec.doneBySec,
      cues: sec.cues,
      isSlower,
      hadTeamPlaceholder,
      spokenText: text,
      ttsText,
      wordCount: text.split(/\s+/).filter(Boolean).length,
    };
  });
}

/**
 * Light phonetic formatting so TTS reads Singapore acronyms and helpline digits
 * naturally without altering any words or facts.
 */
function formatForTts(text) {
  return text
    .replace(/\b(\d+(?::\d{2})?)\s+am\b/gi, '$1 a.m.')
    .replace(/\bFY2025\b/g, 'F Y 2025')
    .replace(/\bMOH\b/g, 'M O H')
    .replace(/\bSOS\b/g, 'S O S')
    .replace(/\bHPB\b/g, 'H P B')
    .replace(/\bIHLs\b/g, 'I.H.L.s')
    .replace(/\bNYC\b/g, 'N Y C')
    .replace(/\bPAYM\b/g, 'P A Y M')
    .replace(/\b995\b/g, '9-9-5')
    .replace(/\b1767\b/g, '1-7-6-7')
    .replace(/\b1771\b/g, '1-7-7-1');
}

function probeDurationSec(filePath) {
  const out = execFileSync(
    'ffprobe',
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', filePath],
    { encoding: 'utf8' }
  ).trim();
  const dur = Number(out);
  if (!Number.isFinite(dur)) throw new Error(`Could not probe duration for ${filePath}`);
  return dur;
}

async function listElevenLabsVoices(apiKey) {
  const res = await fetch('https://api.elevenlabs.io/v1/voices', {
    headers: { 'xi-api-key': apiKey },
  });
  if (!res.ok) {
    const body = redact(await res.text(), apiKey).slice(0, 240);
    const err = new Error(`ElevenLabs /v1/voices failed (${res.status}): ${body}`);
    err.status = res.status;
    throw err;
  }
  const data = await res.json();
  return data.voices || [];
}

function pickVoice(voices, preferredId) {
  if (preferredId) {
    const exact = voices.find((v) => v.voice_id === preferredId);
    if (exact) return exact;
  }
  const byDefault = voices.find((v) => v.voice_id === DEFAULT_VOICE_ID);
  if (byDefault) return byDefault;

  // Score available voices for calm, natural, youthful-neutral conversational delivery
  const scored = voices.map((v) => {
    const l = v.labels || {};
    let score = 0;
    if (l.language === 'en' || !l.language) score += 2;
    if (l.gender === 'neutral') score += 5;
    if (l.age === 'young') score += 3;
    if (l.descriptive === 'calm' || l.descriptive === 'chill') score += 4;
    if (l.use_case === 'conversational') score += 3;
    if (/relaxed|calm|neutral|natural/i.test(`${v.name} ${v.description || ''}`)) score += 3;
    return { v, score };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored[0]?.v || voices[0];
}

async function synthesizeElevenLabs({
  apiKey,
  voiceId,
  modelId,
  text,
  previousText,
  nextText,
  speed,
  outFile,
}) {
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`;
  const voiceSettings = {
    stability: 0.56,
    similarity_boost: 0.75,
    style: 0.08,
    use_speaker_boost: true,
    speed,
  };
  const body = {
    text,
    model_id: modelId,
    voice_settings: voiceSettings,
  };
  if (previousText) body.previous_text = previousText;
  if (nextText) body.next_text = nextText;

  let res = await fetch(url, {
    method: 'POST',
    headers: {
      'xi-api-key': apiKey,
      'Content-Type': 'application/json',
      Accept: 'audio/mpeg',
    },
    body: JSON.stringify(body),
  });

  // If a model rejects `speed`, retry cleanly without it
  if (res.status === 400 || res.status === 422) {
    const errText = redact(await res.text(), apiKey);
    if (/speed/i.test(errText)) {
      delete body.voice_settings.speed;
      res = await fetch(url, {
        method: 'POST',
        headers: {
          'xi-api-key': apiKey,
          'Content-Type': 'application/json',
          Accept: 'audio/mpeg',
        },
        body: JSON.stringify(body),
      });
    } else {
      const err = new Error(`ElevenLabs TTS failed (${res.status}): ${errText.slice(0, 240)}`);
      err.status = res.status;
      throw err;
    }
  }

  if (!res.ok) {
    const errText = redact(await res.text(), apiKey).slice(0, 240);
    const err = new Error(`ElevenLabs TTS failed (${res.status}): ${errText}`);
    err.status = res.status;
    throw err;
  }

  const buf = Buffer.from(await res.arrayBuffer());
  writeFileSync(outFile, buf);
}

function pickMacSayVoice() {
  try {
    const list = execFileSync('say', ['-v', '?'], { encoding: 'utf8' });
    const preferred = ['Samantha', 'Ava', 'Daniel', 'Alex', 'Karen', 'Moira'];
    for (const name of preferred) {
      if (new RegExp(`^${name}\\s+`, 'm').test(list)) return name;
    }
  } catch {
    // ignore
  }
  return DEFAULT_SAY_VOICE;
}

function synthesizeMacSay({ voiceName, text, isSlower, outFile }) {
  const aiffFile = outFile.replace(/\.mp3$/i, '.aiff');
  const rate = isSlower ? 152 : 168;
  execFileSync('say', ['-v', voiceName, '-r', String(rate), '-o', aiffFile, text], {
    stdio: ['ignore', 'ignore', 'pipe'],
  });
  execFileSync(
    'ffmpeg',
    ['-y', '-v', 'error', '-i', aiffFile, '-ar', '44100', '-ac', '1', '-b:a', '128k', outFile],
    { stdio: ['ignore', 'ignore', 'pipe'] }
  );
  if (existsSync(aiffFile)) unlinkSync(aiffFile);
}

function clipHash(payload) {
  return createHash('sha256').update(JSON.stringify(payload)).digest('hex').slice(0, 16);
}

function formatMMSS(sec) {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!existsSync(opts.script)) {
    throw new Error(`Script file not found: ${opts.script}`);
  }
  const scriptRaw = readFileSync(opts.script, 'utf8');
  const sections = parseScript(scriptRaw, opts.teamName);
  if (sections.length === 0) {
    throw new Error(`No slide sections found in ${opts.script}`);
  }

  const totalWords = sections.reduce((acc, s) => acc + s.wordCount, 0);
  console.log(`Parsed ${sections.length} slide sections (${totalWords} words) from pitch/script.txt`);

  if (opts.dryRun) {
    for (const sec of sections) {
      console.log(
        `\n[slide ${String(sec.slide).padStart(2, '0')} -> PDF p.${sec.pdfPage}] ` +
          `doneBy=${sec.doneBy || '-'} words=${sec.wordCount}` +
          (sec.isSlower ? ' [SLOWER]' : '') +
          (sec.hadTeamPlaceholder ? ' [team-name placeholder handled]' : '')
      );
      console.log(`  spoken: ${sec.spokenText}`);
      if (sec.ttsText !== sec.spokenText) console.log(`  tts:    ${sec.ttsText}`);
    }
    return;
  }

  mkdirSync(opts.outDir, { recursive: true });
  const manifestPath = resolve(opts.outDir, 'vo-manifest.json');
  const prevManifest = existsSync(manifestPath)
    ? JSON.parse(readFileSync(manifestPath, 'utf8'))
    : null;
  const prevBySlide = new Map((prevManifest?.clips || []).map((c) => [c.slide, c]));

  let provider = 'elevenlabs';
  let voiceId = opts.voice || DEFAULT_VOICE_ID;
  let voiceName = 'River - Relaxed, Neutral, Informative';
  let voiceLabels = {};
  let fallbackReason = null;

  const { key: apiKey } = opts.fallbackSay ? { key: null } : loadElevenLabsApiKey();

  if (opts.fallbackSay) {
    provider = 'macos-say';
    fallbackReason = 'Forced via --fallback-say';
  } else if (!apiKey) {
    provider = 'macos-say';
    fallbackReason = 'ELEVENLABS_API_KEY not found in environment or .env.local';
  } else {
    try {
      const voices = await listElevenLabsVoices(apiKey);
      const chosen = pickVoice(voices, opts.voice);
      if (!chosen) throw new Error('No voices returned by ElevenLabs account');
      voiceId = chosen.voice_id;
      voiceName = chosen.name;
      voiceLabels = chosen.labels || {};
      console.log(`ElevenLabs voice selected: ${voiceName} (${voiceId}) [model: ${opts.model}]`);
    } catch (err) {
      provider = 'macos-say';
      fallbackReason = redact(err.message, apiKey);
      console.warn(`WARNING: ElevenLabs unavailable (${fallbackReason}). Falling back to macOS say placeholder voice.`);
    }
  }

  if (provider === 'macos-say') {
    voiceName = pickMacSayVoice();
    voiceId = `macos-say:${voiceName}`;
    console.log(`Using placeholder voice via macOS say: ${voiceName} (reason: ${fallbackReason})`);
  }

  const clips = [];
  for (let i = 0; i < sections.length; i++) {
    const sec = sections[i];
    const idStr = String(sec.slide).padStart(2, '0');
    const outFile = resolve(opts.outDir, `vo-${idStr}.mp3`);
    const speed = sec.isSlower ? opts.slowSpeed : opts.speed;
    const hash = clipHash({
      provider,
      voiceId,
      model: provider === 'elevenlabs' ? opts.model : 'macos-say',
      speed,
      ttsText: sec.ttsText,
    });

    const cached = prevBySlide.get(sec.slide);
    const canReuse = !opts.force && cached && cached.hash === hash && existsSync(outFile);

    if (canReuse) {
      const durationSec = probeDurationSec(outFile);
      console.log(`  vo-${idStr}.mp3 (cached)  ${durationSec.toFixed(2)}s  slide ${sec.slide} -> PDF p.${sec.pdfPage}`);
      clips.push({
        ...sec,
        file: `media/raw/pres/vo-${idStr}.mp3`,
        durationSec: Number(durationSec.toFixed(3)),
        speed,
        hash,
      });
      continue;
    }

    if (provider === 'elevenlabs') {
      try {
        await synthesizeElevenLabs({
          apiKey,
          voiceId,
          modelId: opts.model,
          text: sec.ttsText,
          previousText: i > 0 ? sections[i - 1].ttsText : undefined,
          nextText: i < sections.length - 1 ? sections[i + 1].ttsText : undefined,
          speed,
          outFile,
        });
      } catch (err) {
        fallbackReason = redact(err.message, apiKey);
        console.warn(
          `WARNING: ElevenLabs synthesis failed on slide ${sec.slide} (${fallbackReason}). Switching remaining clips to macOS say placeholder.`
        );
        provider = 'macos-say';
        voiceName = pickMacSayVoice();
        voiceId = `macos-say:${voiceName}`;
        // Regenerate any already-generated ElevenLabs clips with macOS say so the voice stays consistent
        for (const prev of clips) {
          const prevFile = resolve(REPO_ROOT, prev.file);
          synthesizeMacSay({
            voiceName,
            text: prev.spokenText,
            isSlower: prev.isSlower,
            outFile: prevFile,
          });
          prev.durationSec = Number(probeDurationSec(prevFile).toFixed(3));
          prev.hash = clipHash({
            provider,
            voiceId,
            model: 'macos-say',
            speed: prev.speed,
            ttsText: prev.ttsText,
          });
        }
        synthesizeMacSay({
          voiceName,
          text: sec.spokenText,
          isSlower: sec.isSlower,
          outFile,
        });
      }
    } else {
      synthesizeMacSay({
        voiceName,
        text: sec.spokenText,
        isSlower: sec.isSlower,
        outFile,
      });
    }

    const durationSec = probeDurationSec(outFile);
    console.log(`  vo-${idStr}.mp3 (new)     ${durationSec.toFixed(2)}s  slide ${sec.slide} -> PDF p.${sec.pdfPage}`);
    clips.push({
      ...sec,
      file: `media/raw/pres/vo-${idStr}.mp3`,
      durationSec: Number(durationSec.toFixed(3)),
      speed,
      hash: clipHash({
        provider,
        voiceId,
        model: provider === 'elevenlabs' ? opts.model : 'macos-say',
        speed,
        ttsText: sec.ttsText,
      }),
    });
  }

  const totalAudioSec = clips.reduce((acc, c) => acc + c.durationSec, 0);
  const manifest = {
    generatedAt: new Date().toISOString(),
    provider,
    isPlaceholder: provider !== 'elevenlabs',
    fallbackReason,
    voice: {
      id: voiceId,
      name: voiceName,
      model: provider === 'elevenlabs' ? opts.model : 'macos-say',
      labels: voiceLabels,
    },
    teamNameUsed: opts.teamName || null,
    totalWords,
    totalAudioSec: Number(totalAudioSec.toFixed(3)),
    clips,
  };
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');

  console.log(`\nDone! Provider: ${provider} (${voiceName})`);
  console.log(`Total pure VO duration: ${totalAudioSec.toFixed(2)}s (${formatMMSS(totalAudioSec)})`);
  console.log(`Manifest written: media/raw/pres/vo-manifest.json`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(`ERROR: ${err.message}`);
    process.exit(1);
  });
}
