/**
 * Word-level subtitle alignment using OpenAI Whisper (whisper-1 verbose_json)
 * with per-clip SHA-256 disk caching and tolerant DP sequence alignment.
 *
 * Never prints, logs, or writes OPENAI_API_KEY anywhere.
 */

import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';

const WHISPER_MODEL = 'whisper-1';
const OPENAI_TRANSCRIPTIONS_URL = 'https://api.openai.com/v1/audio/transcriptions';

const LEAD_SEC = 0.05;
const TAIL_SEC = 0.3;
const MIN_CUE_DUR_SEC = 0.8;

const NUMBER_WORDS = new Map([
  ['zero', 0],
  ['oh', 0],
  ['one', 1],
  ['two', 2],
  ['three', 3],
  ['four', 4],
  ['five', 5],
  ['six', 6],
  ['seven', 7],
  ['eight', 8],
  ['nine', 9],
  ['ten', 10],
  ['eleven', 11],
  ['twelve', 12],
  ['thirteen', 13],
  ['fourteen', 14],
  ['fifteen', 15],
  ['sixteen', 16],
  ['seventeen', 17],
  ['eighteen', 18],
  ['nineteen', 19],
  ['twenty', 20],
  ['thirty', 30],
  ['forty', 40],
  ['fifty', 50],
  ['sixty', 60],
  ['seventy', 70],
  ['eighty', 80],
  ['ninety', 90],
  ['hundred', 100],
  ['thousand', 1000],
]);

const SPELLING_ALIASES = new Map([
  ['counsellor', 'counselor'],
  ['counsellors', 'counselors'],
  ['dramatised', 'dramatized'],
  ['normalised', 'normalized'],
  ['practise', 'practice'],
  ['organisation', 'organization'],
  ['mins', 'minutes'],
  ['min', 'minute'],
  ['highlight', 'hilite'],
  ['highlights', 'highlights'],
  ['hailey', 'hailey'],
  ['haley', 'hailey'],
  ['hayley', 'hailey'],
  ['kognito', 'kognito'],
  ['cognito', 'kognito'],
  ['lah', 'lah'],
  ['la', 'lah'],
]);

function redact(text, secret) {
  const s = String(text ?? '');
  if (!secret) return s;
  return s.split(secret).join('[REDACTED]');
}

/**
 * Load OPENAI_API_KEY from process.env or .env.local (repo root / main worktree root).
 * If process.env.OPENAI_API_KEY is explicitly defined (even as empty string),
 * honour it so callers can explicitly disable API calls for fallback testing.
 */
export function loadOpenAIApiKey(repoRoot) {
  if (Object.prototype.hasOwnProperty.call(process.env, 'OPENAI_API_KEY')) {
    const val = (process.env.OPENAI_API_KEY || '').trim();
    return { key: val || null, source: val ? 'process.env' : null };
  }

  const candidates = [resolve(repoRoot, '.env.local')];
  try {
    const commonGit = execSync('git rev-parse --git-common-dir', {
      cwd: repoRoot,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    const mainRoot = resolve(repoRoot, commonGit, '..');
    const mainEnv = resolve(mainRoot, '.env.local');
    if (!candidates.includes(mainEnv)) candidates.push(mainEnv);
  } catch {
    // Repo root .env.local is sufficient outside git worktrees.
  }

  for (const envPath of candidates) {
    if (!existsSync(envPath)) continue;
    const raw = readFileSync(envPath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const m = trimmed.match(/^(?:export\s+)?OPENAI_API_KEY\s*=\s*(.*)$/);
      if (m) {
        const val = m[1].trim().replace(/^["']|["']$/g, '').trim();
        if (val) return { key: val, source: '.env.local' };
      }
    }
  }
  return { key: null, source: null };
}

function hashFileSha256(filePath) {
  const buf = readFileSync(filePath);
  return { buf, sha256: createHash('sha256').update(buf).digest('hex') };
}

/**
 * Fetch or load cached Whisper-1 word-level timestamps for a single VO clip.
 * Cache is keyed by the audio file's SHA-256 hash inside workDir/whisper-cache/.
 */
export async function getClipWordTimestamps({ audioPath, slide, spokenText, workDir, apiKey }) {
  const { buf, sha256 } = hashFileSha256(audioPath);
  const cacheDir = resolve(workDir, 'whisper-cache');
  const cachePath = resolve(cacheDir, `vo-${String(slide).padStart(2, '0')}-${sha256.slice(0, 16)}.json`);

  if (existsSync(cachePath)) {
    try {
      const cached = JSON.parse(readFileSync(cachePath, 'utf8'));
      if (cached && cached.audioHash === sha256 && Array.isArray(cached.words) && cached.words.length > 0) {
        return {
          words: cached.words,
          duration: cached.duration ?? null,
          source: 'cache',
          cachePath,
        };
      }
    } catch {
      // Corrupt cache entry; will re-fetch if key is available.
    }
  }

  if (!apiKey) {
    return {
      words: null,
      source: 'none',
      reason: 'OPENAI_API_KEY not set and no cached transcription found',
    };
  }

  const form = new FormData();
  form.append('file', new Blob([buf], { type: 'audio/mpeg' }), basename(audioPath));
  form.append('model', WHISPER_MODEL);
  form.append('response_format', 'verbose_json');
  form.append('timestamp_granularities[]', 'word');
  form.append('language', 'en');
  if (spokenText) {
    form.append('prompt', spokenText);
  }

  let res;
  try {
    res = await fetch(OPENAI_TRANSCRIPTIONS_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}` },
      body: form,
    });
  } catch (err) {
    return {
      words: null,
      source: 'error',
      reason: `OpenAI transcription request failed: ${redact(err?.message || err, apiKey)}`,
    };
  }

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    return {
      words: null,
      source: 'error',
      reason: `OpenAI transcription HTTP ${res.status}: ${redact(body.slice(0, 240), apiKey)}`,
    };
  }

  let data;
  try {
    data = await res.json();
  } catch (err) {
    return {
      words: null,
      source: 'error',
      reason: `OpenAI transcription invalid JSON: ${redact(err?.message || err, apiKey)}`,
    };
  }

  const words = Array.isArray(data?.words)
    ? data.words
        .filter((w) => w && typeof w.word === 'string' && Number.isFinite(w.start) && Number.isFinite(w.end))
        .map((w) => ({
          word: w.word.trim(),
          start: Number(w.start),
          end: Number(w.end),
        }))
        .filter((w) => w.word.length > 0)
    : [];

  if (words.length === 0) {
    return {
      words: null,
      source: 'error',
      reason: 'OpenAI transcription returned no word timestamps',
    };
  }

  mkdirSync(cacheDir, { recursive: true });
  const cachePayload = {
    model: WHISPER_MODEL,
    audioHash: sha256,
    duration: Number.isFinite(data.duration) ? data.duration : null,
    text: typeof data.text === 'string' ? data.text : '',
    words,
  };
  writeFileSync(cachePath, JSON.stringify(cachePayload, null, 2) + '\n', 'utf8');

  return {
    words,
    duration: cachePayload.duration,
    source: 'openai',
    cachePath,
  };
}

// ---------- Normalisation & tolerant sequence alignment ----------

function normalizeAtom(raw) {
  let s = String(raw || '')
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/[“”"]/g, '')
    .replace(/%/g, ' percent ')
    .replace(/\$(\d)/g, '$1')
    .replace(/(\d),(\d)/g, '$1$2')
    .replace(/[^a-z0-9'.]+/g, '')
    .replace(/^\.+|\.+$/g, '')
    .replace(/^'+|'+$/g, '');

  // Strip dots inside acronyms like a.m. or i.h.l.s -> am / ihls (keep decimal points like 94.1)
  if (!/^\d+\.\d+$/.test(s)) {
    s = s.replace(/\./g, '');
  }
  s = s.replace(/'/g, '');

  if (SPELLING_ALIASES.has(s)) {
    s = SPELLING_ALIASES.get(s);
  }
  if (NUMBER_WORDS.has(s)) {
    return String(NUMBER_WORDS.get(s));
  }
  return s;
}

/**
 * Split a raw word into atomic alignment tokens (splitting hyphens, colons,
 * decimals, percent signs, and letter-digit boundaries like FY2025 -> fy, 2025).
 */
function splitRawWordToAtoms(raw) {
  let s = String(raw || '').trim();
  if (!s) return [];
  // Remove commas inside numbers (2,200 -> 2200) and currency symbols
  s = s.replace(/(\d),(\d)/g, '$1$2').replace(/\$/g, '');
  // Replace % with separate percent token
  s = s.replace(/%/g, ' percent ');
  // Split decimal points (94.1 -> 94 1), colons (1:14 -> 1 14), hyphens/dashes/slashes
  s = s.replace(/[-–—/:]/g, ' ');
  s = s.replace(/(\d)\.(\d)/g, '$1 $2');
  // Split alpha-digit boundaries like FY2025 -> FY 2025 (but keep ordinals/plurals like 1990s intact if needed)
  s = s.replace(/([a-zA-Z]{2,})(\d+)/g, '$1 $2');

  const parts = s.split(/\s+/).filter(Boolean);
  const atoms = [];
  for (const p of parts) {
    const norm = normalizeAtom(p);
    if (norm) atoms.push(norm);
  }
  return atoms;
}

function buildRefTokens(lineGroups) {
  const tokens = [];
  for (let cueIdx = 0; cueIdx < lineGroups.length; cueIdx++) {
    const words = lineGroups[cueIdx].join(' ').split(/\s+/).filter(Boolean);
    for (const w of words) {
      const atoms = splitRawWordToAtoms(w);
      if (atoms.length === 0) continue;
      for (const atom of atoms) {
        tokens.push({
          norm: atom,
          raw: w,
          cueIdx,
          charLen: Math.max(1, atom.length),
        });
      }
    }
  }
  return tokens;
}

function buildHypTokens(whisperWords) {
  const tokens = [];
  for (const w of whisperWords) {
    const atoms = splitRawWordToAtoms(w.word);
    if (atoms.length === 0) continue;
    const dur = Math.max(0, w.end - w.start);
    const totalChars = atoms.reduce((acc, a) => acc + Math.max(1, a.length), 0);
    let cursor = w.start;
    for (let i = 0; i < atoms.length; i++) {
      const share = (dur * Math.max(1, atoms[i].length)) / totalChars;
      const start = i === 0 ? w.start : cursor;
      const end = i === atoms.length - 1 ? w.end : cursor + share;
      cursor += share;
      tokens.push({
        norm: atoms[i],
        raw: w.word,
        start,
        end: Math.max(start, end),
      });
    }
  }
  return tokens;
}

function levenshtein(a, b) {
  if (a === b) return 0;
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  let prev = new Array(n + 1);
  let curr = new Array(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;
  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    [prev, curr] = [curr, prev];
  }
  return prev[n];
}

function tokenSimilarity(a, b) {
  if (!a || !b) return 0;
  if (a === b) return 1;
  // Treat trailing plural/possessive 's' as very close (e.g. counsellor/counsellors, kai/kais)
  if ((a + 's' === b || b + 's' === a) && Math.min(a.length, b.length) >= 3) {
    return 0.9;
  }
  const maxLen = Math.max(a.length, b.length);
  const dist = levenshtein(a, b);
  return Math.max(0, 1 - dist / maxLen);
}

/**
 * Combine a small sequence of normalised tokens into candidate merged representations
 * (handles spelled-out acronyms like S+O+S -> sos, digit sequences 9+1+5+1 -> 9151,
 * compound words hi+lite -> hilite, and spoken numbers like 2+1000+2+100 -> 2200 or 60+7 -> 67).
 */
function combineTokenForms(norms) {
  const forms = new Set();
  const joined = norms.join('');
  forms.add(joined);
  if (SPELLING_ALIASES.has(joined)) {
    forms.add(SPELLING_ALIASES.get(joined));
  }

  // Spoken number evaluation when tokens are numeric (plus optional "a" or "and")
  const filtered = norms.filter((t) => t !== 'and' && t !== 'a');
  if (filtered.length > 0 && filtered.every((t) => /^\d+$/.test(t))) {
    // Digit concatenation (e.g. ["9","9","5"] -> "995", ["17","67"] -> "1767")
    forms.add(filtered.join(''));

    // Standard English number evaluation (e.g. ["2","1000","2","100"] -> "2200", ["3","100","80"] -> "380")
    let total = 0;
    let current = 0;
    let ok = true;
    for (const t of filtered) {
      const v = Number(t);
      if (!Number.isFinite(v)) {
        ok = false;
        break;
      }
      if (v === 1000) {
        current = (current || 1) * 1000;
        total += current;
        current = 0;
      } else if (v === 100) {
        current = (current || 1) * 100;
      } else if (v < 100) {
        current += v;
      } else {
        ok = false;
        break;
      }
    }
    if (ok && total + current > 0) {
      forms.add(String(total + current));
    }
  }
  return [...forms];
}

function pairMatchCost(a, b) {
  if (a === b) return 0;
  const sim = tokenSimilarity(a, b);
  if (sim >= 0.8) return 0.2;
  if (sim >= 0.65) return 0.45;
  if (sim >= 0.5 && Math.min(a.length, b.length) >= 4) return 0.7;
  return 1.9;
}

function mergedMatchCost(singleNorm, multiNorms) {
  const candidates = combineTokenForms(multiNorms);
  let best = 2.0;
  for (const c of candidates) {
    if (c === singleNorm) return 0.05;
    const sim = tokenSimilarity(singleNorm, c);
    if (sim >= 0.82) best = Math.min(best, 0.25);
    else if (sim >= 0.7 && Math.min(singleNorm.length, c.length) >= 4) best = Math.min(best, 0.45);
  }
  return best;
}

/**
 * Tolerant DP sequence alignment between reference subtitle tokens and Whisper words.
 * Supports 1:1 fuzzy matches, 1:k (k=2..4) splits (e.g. 9151 <-> "nine one five one",
 * SOS <-> "S O S"), and k:1 (k=2..3) merges (e.g. "Hi-Lite" <-> "Highlight").
 */
export function alignCueLinesToWords(lineGroups, whisperWords, voDurSec) {
  const refTokens = buildRefTokens(lineGroups);
  const hypTokens = buildHypTokens(whisperWords);

  if (refTokens.length === 0 || hypTokens.length === 0) {
    return { ok: false, reason: 'empty reference or hypothesis tokens' };
  }

  const R = refTokens.length;
  const H = hypTokens.length;
  const cols = H + 1;

  const dp = new Float64Array((R + 1) * cols);
  const backDr = new Int8Array((R + 1) * cols);
  const backDh = new Int8Array((R + 1) * cols);
  const backMatched = new Uint8Array((R + 1) * cols);

  const SKIP_REF = 1.0;
  const SKIP_HYP = 1.0;

  for (let i = 1; i <= R; i++) {
    dp[i * cols] = i * SKIP_REF;
    backDr[i * cols] = 1;
    backDh[i * cols] = 0;
  }
  for (let j = 1; j <= H; j++) {
    dp[j] = j * SKIP_HYP;
    backDr[j] = 0;
    backDh[j] = 1;
  }

  for (let i = 1; i <= R; i++) {
    const refNorm = refTokens[i - 1].norm;
    for (let j = 1; j <= H; j++) {
      const idx = i * cols + j;

      // Delete ref token
      let bestCost = dp[(i - 1) * cols + j] + SKIP_REF;
      let bestDr = 1;
      let bestDh = 0;
      let bestOk = 0;

      // Insert hyp token
      const insCost = dp[i * cols + (j - 1)] + SKIP_HYP;
      if (insCost < bestCost) {
        bestCost = insCost;
        bestDr = 0;
        bestDh = 1;
        bestOk = 0;
      }

      // 1:1 substitution / match
      const pCost = pairMatchCost(refNorm, hypTokens[j - 1].norm);
      const subCost = dp[(i - 1) * cols + (j - 1)] + pCost;
      if (subCost < bestCost) {
        bestCost = subCost;
        bestDr = 1;
        bestDh = 1;
        bestOk = pCost <= 0.7 ? 1 : 0;
      }

      // 1:k (1 ref token <-> k hyp tokens, e.g. 9151 <-> nine one five one, HPB <-> H P B)
      const maxK = Math.min(4, j);
      for (let k = 2; k <= maxK; k++) {
        const hypSlice = [];
        for (let t = j - k; t < j; t++) hypSlice.push(hypTokens[t].norm);
        const mCost = mergedMatchCost(refNorm, hypSlice);
        if (mCost <= 0.45) {
          const cand = dp[(i - 1) * cols + (j - k)] + mCost + 0.06 * (k - 1);
          if (cand < bestCost) {
            bestCost = cand;
            bestDr = 1;
            bestDh = k;
            bestOk = 1;
          }
        }
      }

      // k:1 (k ref tokens <-> 1 hyp token, e.g. Hi+Lite <-> Highlight, a+thousand <-> 1000)
      const maxKr = Math.min(3, i);
      for (let kr = 2; kr <= maxKr; kr++) {
        const refSlice = [];
        for (let t = i - kr; t < i; t++) refSlice.push(refTokens[t].norm);
        const mCost = mergedMatchCost(hypTokens[j - 1].norm, refSlice);
        if (mCost <= 0.45) {
          const cand = dp[(i - kr) * cols + (j - 1)] + mCost + 0.06 * (kr - 1);
          if (cand < bestCost) {
            bestCost = cand;
            bestDr = kr;
            bestDh = 1;
            bestOk = 1;
          }
        }
      }

      dp[idx] = bestCost;
      backDr[idx] = bestDr;
      backDh[idx] = bestDh;
      backMatched[idx] = bestOk;
    }
  }

  // Backtrack aligned timestamps onto refTokens
  const aligned = new Array(R).fill(null);
  let i = R;
  let j = H;
  let matchedRefCount = 0;

  while (i > 0 || j > 0) {
    const idx = i * cols + j;
    const dr = backDr[idx];
    const dh = backDh[idx];
    const ok = backMatched[idx];

    if (ok && dr > 0 && dh > 0) {
      const segStart = hypTokens[j - dh].start;
      const segEnd = hypTokens[j - 1].end;
      if (dr === 1) {
        aligned[i - 1] = { start: segStart, end: segEnd };
        matchedRefCount++;
      } else {
        // Distribute merged hyp token duration proportionally across the dr ref tokens
        let totalChars = 0;
        for (let t = i - dr; t < i; t++) totalChars += refTokens[t].charLen;
        let cur = segStart;
        const span = Math.max(0, segEnd - segStart);
        for (let t = i - dr; t < i; t++) {
          const share = (span * refTokens[t].charLen) / totalChars;
          const s = t === i - dr ? segStart : cur;
          const e = t === i - 1 ? segEnd : cur + share;
          aligned[t] = { start: s, end: Math.max(s, e) };
          cur += share;
          matchedRefCount++;
        }
      }
    }

    if (dr === 0 && dh === 0) break;
    i -= dr;
    j -= dh;
  }

  const matchRate = matchedRefCount / R;
  if (matchedRefCount === 0 || matchRate < 0.5) {
    return {
      ok: false,
      matchRate,
      reason: `alignment match rate too low (${(matchRate * 100).toFixed(0)}%, ${matchedRefCount}/${R} tokens)`,
    };
  }

  // Anchor-interpolate any unmatched ref tokens from neighbouring matched tokens
  const resolved = aligned.map((a) => (a ? { ...a, interpolated: false } : null));
  let idx = 0;
  while (idx < R) {
    if (resolved[idx]) {
      idx++;
      continue;
    }
    const gapStart = idx;
    while (idx < R && !resolved[idx]) idx++;
    const gapEnd = idx; // exclusive

    const leftTime = gapStart > 0 && resolved[gapStart - 1] ? resolved[gapStart - 1].end : 0;
    const rightTime = gapEnd < R && resolved[gapEnd] ? resolved[gapEnd].start : voDurSec;
    const safeRight = Math.max(leftTime, rightTime);

    let gapChars = 0;
    for (let k = gapStart; k < gapEnd; k++) gapChars += refTokens[k].charLen;

    let cur = leftTime;
    const span = safeRight - leftTime;
    for (let k = gapStart; k < gapEnd; k++) {
      const share = gapChars > 0 ? (span * refTokens[k].charLen) / gapChars : 0;
      const s = cur;
      const e = k === gapEnd - 1 ? safeRight : cur + share;
      resolved[k] = { start: s, end: Math.max(s, e), interpolated: true };
      cur += share;
    }
  }

  // Aggregate per-cue firstWordStart / lastWordEnd
  const cueWordSpans = [];
  for (let c = 0; c < lineGroups.length; c++) {
    let firstStart = null;
    let lastEnd = null;
    let matchedInCue = 0;
    let totalInCue = 0;
    for (let t = 0; t < R; t++) {
      if (refTokens[t].cueIdx !== c) continue;
      totalInCue++;
      if (!resolved[t].interpolated) matchedInCue++;
      if (firstStart === null) {
        let s = resolved[t].start;
        const e = resolved[t].end;
        // Whisper-1 occasionally absorbs a preceding breath/sentence pause into a short
        // sentence-initial word (e.g. "Talk" spanning 1.24s across a 1.0s silence).
        // Trim obvious pause absorption while preserving multi-digit numbers and acronyms.
        const rawClean = refTokens[t].raw.replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, '');
        const isNumberOrAcronym = /\d/.test(rawClean) || /^[A-Z]{2,}s?$/.test(rawClean);
        if (!resolved[t].interpolated && !isNumberOrAcronym && rawClean.length <= 8 && e - s > 0.65) {
          const estWordDur = Math.min(0.45, Math.max(0.2, refTokens[t].norm.length * 0.065));
          s = Math.max(s, e - estWordDur);
        }
        firstStart = s;
      }
      lastEnd = resolved[t].end;
    }
    cueWordSpans.push({
      firstWordStart: firstStart ?? 0,
      lastWordEnd: lastEnd ?? voDurSec,
      matchedInCue,
      totalInCue,
    });
  }

  return {
    ok: true,
    matchRate,
    matchedTokens: matchedRefCount,
    totalTokens: R,
    cueWordSpans,
  };
}

/**
 * Convert aligned per-cue word spans (clip-relative seconds) into global timeline
 * cue start/end timestamps respecting lead/tail, min duration (0.8 s), no overlaps,
 * and strict slide boundaries (nothing inside the demo splice).
 */
export function computeAlignedSlideCues({ lineGroups, item, cueWordSpans, nextItemKind }) {
  const n = lineGroups.length;
  if (n === 0) return [];

  const clipStart = item.startSec + item.prePadSec;
  const hardStart = item.startSec;
  // Leave a small 50 ms safety margin before a demo cut so cues never touch the splice boundary
  const hardEnd = nextItemKind === 'demo' ? Math.max(hardStart + 0.1, item.endSec - 0.05) : item.endSec;
  const availableSpan = Math.max(0.1, hardEnd - hardStart);
  const minDur = Math.min(MIN_CUE_DUR_SEC, availableSpan / n);

  const starts = new Array(n);
  for (let i = 0; i < n; i++) {
    const raw = clipStart + cueWordSpans[i].firstWordStart - LEAD_SEC;
    starts[i] = Math.max(hardStart, Math.min(hardEnd - minDur, raw));
  }

  // Forward pass: guarantee non-decreasing starts spaced by at least minDur
  for (let i = 1; i < n; i++) {
    if (starts[i] < starts[i - 1] + minDur) {
      starts[i] = starts[i - 1] + minDur;
    }
  }

  // Backward pass: ensure final cue still fits inside [hardStart, hardEnd]
  if (starts[n - 1] > hardEnd - minDur) {
    starts[n - 1] = Math.max(hardStart, hardEnd - minDur);
    for (let i = n - 2; i >= 0; i--) {
      if (starts[i] > starts[i + 1] - minDur) {
        starts[i] = Math.max(hardStart, starts[i + 1] - minDur);
      }
    }
  }

  const cues = [];
  for (let i = 0; i < n; i++) {
    const startSec = Number(starts[i].toFixed(3));
    const tailEnd = clipStart + cueWordSpans[i].lastWordEnd + TAIL_SEC;
    let endRaw;
    if (i < n - 1) {
      const nextStart = Number(starts[i + 1].toFixed(3));
      // Hold through last word + tail (at least minDur), capped cleanly at next cue start
      endRaw = Math.min(nextStart, Math.max(startSec + minDur, tailEnd));
    } else {
      endRaw = Math.min(hardEnd, Math.max(startSec + minDur, tailEnd));
    }
    const endSec = Number(Math.max(startSec + 0.05, endRaw).toFixed(3));
    cues.push({
      slide: item.slide,
      startSec,
      endSec,
      lines: lineGroups[i],
      wordStartSec: Number((clipStart + cueWordSpans[i].firstWordStart).toFixed(3)),
      wordEndSec: Number((clipStart + cueWordSpans[i].lastWordEnd).toFixed(3)),
    });
  }

  return cues;
}
