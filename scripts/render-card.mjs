// Generates the inline QR SVG in public/card.html, verifies PDF pagination & QR scan-decoding,
// and renders both A4 pages to docs/images/card-p1.png and docs/images/card-p2.png.
// Usage: node scripts/render-card.mjs
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { chromium } from 'playwright-core';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const ROOT = resolve(new URL('..', import.meta.url).pathname);
const PUBLIC_DIR = join(ROOT, 'public');
const CARD_HTML = join(PUBLIC_DIR, 'card.html');
const IMAGES_DIR = join(ROOT, 'docs', 'images');
const QR_URL = 'https://hi-lite.54-251-104-130.sslip.io/';

// ---------------------------------------------------------------------------
// Dependency-free ISO/IEC 18004 QR Code Encoder (Version 3-M: 29x29, 1 block)
// Capacity: 44 data codewords (up to 42 bytes in Byte mode), 26 EC codewords.
// ---------------------------------------------------------------------------
const VERSION = 3;
const QR_SIZE = 17 + 4 * VERSION; // 29
const DATA_CODEWORDS = 44;
const EC_CODEWORDS = 26;
const EC_LEVEL_M_BITS = 0b00; // ISO/IEC 18004 Table 25: L=01, M=00, Q=11, H=10
const FORMAT_MASK = 0x5412;
const FORMAT_POLY = 0x537;
const ALIGN_CENTER = 22; // Version 3 alignment pattern center (22, 22)

function gfMul(a, b) {
  let res = 0;
  let x = a;
  let y = b;
  while (y > 0) {
    if (y & 1) res ^= x;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
    y >>= 1;
  }
  return res;
}

function gfPow(base, exp) {
  let res = 1;
  for (let i = 0; i < exp; i++) res = gfMul(res, base);
  return res;
}

function rsGeneratorPoly(degree) {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const root = gfPow(2, i);
    const next = new Array(poly.length + 1).fill(0);
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], root);
    }
    poly = next;
  }
  return poly;
}

function rsEncode(data, ecCount) {
  const gen = rsGeneratorPoly(ecCount);
  const rem = new Array(ecCount).fill(0);
  for (const byte of data) {
    const factor = byte ^ rem[0];
    rem.shift();
    rem.push(0);
    for (let j = 0; j < ecCount; j++) {
      rem[j] ^= gfMul(gen[j + 1], factor);
    }
  }
  return rem;
}

function rsVerifySyndromes(codewords, ecCount) {
  for (let i = 0; i < ecCount; i++) {
    const root = gfPow(2, i);
    let val = 0;
    for (const cw of codewords) {
      val = gfMul(val, root) ^ cw;
    }
    if (val !== 0) return false;
  }
  return true;
}

function computeFormatBits(ecBits, maskId) {
  const data = (ecBits << 3) | maskId;
  let rem = data << 10;
  for (let i = 14; i >= 10; i--) {
    if ((rem >> i) & 1) rem ^= FORMAT_POLY << (i - 10);
  }
  return ((data << 10) | rem) ^ FORMAT_MASK;
}

function encodeDataCodewords(text) {
  const bytes = Array.from(new TextEncoder().encode(text));
  if (bytes.length > DATA_CODEWORDS - 2) {
    throw new Error(`Payload too long for Version 3-M (${bytes.length} bytes)`);
  }
  const bits = [];
  const pushBits = (value, count) => {
    for (let i = count - 1; i >= 0; i--) bits.push((value >> i) & 1);
  };
  pushBits(0b0100, 4); // Byte mode
  pushBits(bytes.length, 8);
  for (const b of bytes) pushBits(b, 8);

  const maxBits = DATA_CODEWORDS * 8;
  const termLen = Math.min(4, maxBits - bits.length);
  pushBits(0, termLen);
  while (bits.length % 8 !== 0) bits.push(0);

  const out = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
    out.push(byte);
  }
  const pads = [0xec, 0x11];
  let p = 0;
  while (out.length < DATA_CODEWORDS) {
    out.push(pads[p % 2]);
    p++;
  }
  return out;
}

function makeFunctionLayout() {
  const modules = Array.from({ length: QR_SIZE }, () => new Uint8Array(QR_SIZE));
  const isFunc = Array.from({ length: QR_SIZE }, () => new Uint8Array(QR_SIZE));

  const setFunc = (r, c, dark) => {
    if (r < 0 || r >= QR_SIZE || c < 0 || c >= QR_SIZE) return;
    modules[r][c] = dark ? 1 : 0;
    isFunc[r][c] = 1;
  };

  // Finder patterns + 1-module separators
  const drawFinder = (top, left) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = top + dr;
        const c = left + dc;
        if (r < 0 || r >= QR_SIZE || c < 0 || c >= QR_SIZE) continue;
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const onBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
        const inCenter = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        setFunc(r, c, inOuter && (onBorder || inCenter));
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, QR_SIZE - 7);
  drawFinder(QR_SIZE - 7, 0);

  // Alignment pattern at (22, 22)
  for (let dr = -2; dr <= 2; dr++) {
    for (let dc = -2; dc <= 2; dc++) {
      const dist = Math.max(Math.abs(dr), Math.abs(dc));
      setFunc(ALIGN_CENTER + dr, ALIGN_CENTER + dc, dist !== 1);
    }
  }

  // Timing patterns
  for (let i = 8; i <= QR_SIZE - 9; i++) {
    setFunc(6, i, i % 2 === 0);
    setFunc(i, 6, i % 2 === 0);
  }

  // Reserve format info slots
  for (let i = 0; i <= 8; i++) {
    if (i !== 6) {
      setFunc(8, i, false);
      setFunc(i, 8, false);
    }
  }
  for (let i = 0; i < 8; i++) {
    setFunc(8, QR_SIZE - 1 - i, false);
    setFunc(QR_SIZE - 1 - i, 8, false);
  }

  // Dark module at (4*V + 9, 8) = (21, 8)
  setFunc(4 * VERSION + 9, 8, true);

  return { modules, isFunc };
}

function getFormatCoords() {
  // Copy 1 (bits 14..0) and Copy 2 (bits 14..0) per ISO/IEC 18004 Fig. 25
  const copy1 = [
    [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
    [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8],
  ];
  const copy2 = [
    [QR_SIZE - 1, 8], [QR_SIZE - 2, 8], [QR_SIZE - 3, 8], [QR_SIZE - 4, 8],
    [QR_SIZE - 5, 8], [QR_SIZE - 6, 8], [QR_SIZE - 7, 8],
    [8, QR_SIZE - 8], [8, QR_SIZE - 7], [8, QR_SIZE - 6], [8, QR_SIZE - 5],
    [8, QR_SIZE - 4], [8, QR_SIZE - 3], [8, QR_SIZE - 2], [8, QR_SIZE - 1],
  ];
  return { copy1, copy2 };
}

function applyFormatBits(grid, formatBits) {
  const { copy1, copy2 } = getFormatCoords();
  for (let i = 0; i < 15; i++) {
    const bit = (formatBits >> (14 - i)) & 1;
    const [r1, c1] = copy1[i];
    const [r2, c2] = copy2[i];
    grid[r1][c1] = bit;
    grid[r2][c2] = bit;
  }
}

function maskBit(maskId, r, c) {
  switch (maskId) {
    case 0: return (r + c) % 2 === 0;
    case 1: return r % 2 === 0;
    case 2: return c % 3 === 0;
    case 3: return (r + c) % 3 === 0;
    case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    default: throw new Error(`Invalid mask ${maskId}`);
  }
}

function scorePenalty(grid) {
  let score = 0;
  // Rule 1: 5+ consecutive same-colour modules in row/col
  const checkRuns = (line) => {
    let runColor = line[0];
    let runLen = 1;
    for (let i = 1; i < line.length; i++) {
      if (line[i] === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) score += 3 + (runLen - 5);
        runColor = line[i];
        runLen = 1;
      }
    }
    if (runLen >= 5) score += 3 + (runLen - 5);
  };
  for (let r = 0; r < QR_SIZE; r++) checkRuns(grid[r]);
  for (let c = 0; c < QR_SIZE; c++) {
    const col = [];
    for (let r = 0; r < QR_SIZE; r++) col.push(grid[r][c]);
    checkRuns(col);
  }

  // Rule 2: 2x2 blocks of same colour
  for (let r = 0; r < QR_SIZE - 1; r++) {
    for (let c = 0; c < QR_SIZE - 1; c++) {
      const v = grid[r][c];
      if (v === grid[r][c + 1] && v === grid[r + 1][c] && v === grid[r + 1][c + 1]) {
        score += 3;
      }
    }
  }

  // Rule 3: finder-like 1:1:3:1:1 patterns with 4 light modules on either side
  const pA = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
  const pB = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
  const matchPattern = (arr, idx, pat) => {
    for (let k = 0; k < pat.length; k++) if (arr[idx + k] !== pat[k]) return false;
    return true;
  };
  for (let r = 0; r < QR_SIZE; r++) {
    for (let c = 0; c <= QR_SIZE - 11; c++) {
      if (matchPattern(grid[r], c, pA) || matchPattern(grid[r], c, pB)) score += 40;
    }
  }
  for (let c = 0; c < QR_SIZE; c++) {
    const col = [];
    for (let r = 0; r < QR_SIZE; r++) col.push(grid[r][c]);
    for (let r = 0; r <= QR_SIZE - 11; r++) {
      if (matchPattern(col, r, pA) || matchPattern(col, r, pB)) score += 40;
    }
  }

  // Rule 4: dark module balance
  let dark = 0;
  for (let r = 0; r < QR_SIZE; r++) {
    for (let c = 0; c < QR_SIZE; c++) dark += grid[r][c];
  }
  const pct = (dark * 100) / (QR_SIZE * QR_SIZE);
  score += Math.floor(Math.abs(pct - 50) / 5) * 10;
  return score;
}

function generateQr(text) {
  const dataCodewords = encodeDataCodewords(text);
  const ecCodewords = rsEncode(dataCodewords, EC_CODEWORDS);
  const allCodewords = [...dataCodewords, ...ecCodewords];
  const bitStream = [];
  for (const cw of allCodewords) {
    for (let b = 7; b >= 0; b--) bitStream.push((cw >> b) & 1);
  }
  // Version 3 has 7 remainder bits (0)
  while (bitStream.length < 567) bitStream.push(0);

  const { modules: base, isFunc } = makeFunctionLayout();

  // Place data bits in ISO zigzag order
  let bitIdx = 0;
  let upward = true;
  for (let col = QR_SIZE - 1; col >= 0; col -= 2) {
    if (col === 6) col = 5;
    for (let step = 0; step < QR_SIZE; step++) {
      const row = upward ? QR_SIZE - 1 - step : step;
      for (const c of [col, col - 1]) {
        if (!isFunc[row][c]) {
          base[row][c] = bitStream[bitIdx++] ?? 0;
        }
      }
    }
    upward = !upward;
  }
  if (bitIdx !== 567) throw new Error(`Expected 567 data slots, got ${bitIdx}`);

  let bestGrid = null;
  let bestMask = 0;
  let bestScore = Infinity;

  for (let maskId = 0; maskId < 8; maskId++) {
    const candidate = base.map((row) => Uint8Array.from(row));
    for (let r = 0; r < QR_SIZE; r++) {
      for (let c = 0; c < QR_SIZE; c++) {
        if (!isFunc[r][c] && maskBit(maskId, r, c)) {
          candidate[r][c] ^= 1;
        }
      }
    }
    applyFormatBits(candidate, computeFormatBits(EC_LEVEL_M_BITS, maskId));
    const penalty = scorePenalty(candidate);
    if (penalty < bestScore) {
      bestScore = penalty;
      bestMask = maskId;
      bestGrid = candidate;
    }
  }

  return { grid: bestGrid, maskId: bestMask, penalty: bestScore };
}

// ---------------------------------------------------------------------------
// Independent pure-JS QR Decoder (verifies structure, BCH, RS, and payload)
// ---------------------------------------------------------------------------
function decodeQrGrid(grid) {
  if (grid.length !== QR_SIZE || grid.some((r) => r.length !== QR_SIZE)) {
    throw new Error(`Unexpected QR size: ${grid.length}x${grid[0]?.length}`);
  }

  const { modules: expectedFunc, isFunc } = makeFunctionLayout();
  const { copy1, copy2 } = getFormatCoords();
  const isFormatSlot = new Set([...copy1, ...copy2].map(([r, c]) => `${r},${c}`));

  // 1. Verify all fixed function patterns (finders, separators, alignment, timing, dark module)
  for (let r = 0; r < QR_SIZE; r++) {
    for (let c = 0; c < QR_SIZE; c++) {
      if (isFunc[r][c] && !isFormatSlot.has(`${r},${c}`)) {
        if (grid[r][c] !== expectedFunc[r][c]) {
          throw new Error(`Function pattern mismatch at (${r}, ${c})`);
        }
      }
    }
  }

  // 2. Read & verify both copies of 15-bit format information
  const readFormat = (coords) => {
    let bits = 0;
    for (const [r, c] of coords) bits = (bits << 1) | (grid[r][c] & 1);
    return bits;
  };
  const fmt1 = readFormat(copy1);
  const fmt2 = readFormat(copy2);
  if (fmt1 !== fmt2) {
    throw new Error(`Format info copies disagree: ${fmt1.toString(2)} vs ${fmt2.toString(2)}`);
  }
  const unmaskedFmt = fmt1 ^ FORMAT_MASK;
  const ecBits = (unmaskedFmt >> 13) & 0b11;
  const maskId = (unmaskedFmt >> 10) & 0b111;
  if (computeFormatBits(ecBits, maskId) !== fmt1) {
    throw new Error(`Format info BCH check failed for ${fmt1.toString(2)}`);
  }
  if (ecBits !== EC_LEVEL_M_BITS) {
    throw new Error(`Expected EC level M (00), got ${ecBits.toString(2)}`);
  }

  // 3. Extract unmasked data bits in zigzag order
  const bits = [];
  let upward = true;
  for (let col = QR_SIZE - 1; col >= 0; col -= 2) {
    if (col === 6) col = 5;
    for (let step = 0; step < QR_SIZE; step++) {
      const row = upward ? QR_SIZE - 1 - step : step;
      for (const c of [col, col - 1]) {
        if (!isFunc[row][c]) {
          let bit = grid[row][c] & 1;
          if (maskBit(maskId, row, c)) bit ^= 1;
          bits.push(bit);
        }
      }
    }
    upward = !upward;
  }

  const codewords = [];
  for (let i = 0; i < (DATA_CODEWORDS + EC_CODEWORDS) * 8; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
    codewords.push(byte);
  }

  // 4. Verify all 26 Reed-Solomon syndromes are zero
  if (!rsVerifySyndromes(codewords, EC_CODEWORDS)) {
    throw new Error('Reed-Solomon syndrome check failed');
  }

  // 5. Decode Byte-mode payload from data codewords
  const dataBits = [];
  for (let i = 0; i < DATA_CODEWORDS; i++) {
    for (let b = 7; b >= 0; b--) dataBits.push((codewords[i] >> b) & 1);
  }
  let pos = 0;
  const readBits = (n) => {
    let val = 0;
    for (let i = 0; i < n; i++) val = (val << 1) | dataBits[pos++];
    return val;
  };
  const mode = readBits(4);
  if (mode !== 0b0100) throw new Error(`Expected Byte mode (0100), got ${mode.toString(2)}`);
  const len = readBits(8);
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) bytes[i] = readBits(8);
  return { text: new TextDecoder().decode(bytes), maskId, ecLevel: 'M', version: VERSION };
}

function qrToSvg(grid, quiet = 4) {
  const dim = QR_SIZE + quiet * 2;
  const segments = [];
  for (let r = 0; r < QR_SIZE; r++) {
    let c = 0;
    while (c < QR_SIZE) {
      if (grid[r][c]) {
        const start = c;
        while (c < QR_SIZE && grid[r][c]) c++;
        const len = c - start;
        segments.push(`M${start + quiet} ${r + quiet}h${len}v1h-${len}z`);
      } else {
        c++;
      }
    }
  }
  return [
    `<svg class="qr-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${dim} ${dim}" shape-rendering="crispEdges" role="img" aria-label="QR code for ${QR_URL}">`,
    `  <rect width="${dim}" height="${dim}" fill="#ffffff" />`,
    `  <path fill="#2b2350" d="${segments.join('')}" />`,
    `</svg>`,
  ].join('\n');
}

// ---------------------------------------------------------------------------
// Static HTTP server for public/
// ---------------------------------------------------------------------------
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
};

function startStaticServer(dir) {
  return new Promise((resolveServer) => {
    const server = createServer(async (req, res) => {
      try {
        const pathname = decodeURIComponent((req.url || '/').split('?')[0]);
        const target = resolve(dir, '.' + pathname);
        if (!target.startsWith(dir)) {
          res.writeHead(403);
          res.end('Forbidden');
          return;
        }
        const data = await readFile(target);
        res.writeHead(200, { 'Content-Type': MIME[extname(target)] || 'application/octet-stream' });
        res.end(data);
      } catch {
        res.writeHead(404);
        res.end('Not found');
      }
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolveServer({ server, port: addr.port });
    });
  });
}

// ---------------------------------------------------------------------------
// Main: generate QR, inject into public/card.html, verify PDF + PNGs + scan
// ---------------------------------------------------------------------------
const qr = generateQr(QR_URL);
const decodedMatrix = decodeQrGrid(qr.grid);
if (decodedMatrix.text !== QR_URL) {
  throw new Error(`QR self-test mismatch: expected ${QR_URL}, got ${decodedMatrix.text}`);
}
console.log(`QR encoded & verified (v${decodedMatrix.version}-${decodedMatrix.ecLevel}, mask ${qr.maskId}, penalty ${qr.penalty}) -> ${decodedMatrix.text}`);

const qrSvg = qrToSvg(qr.grid, 4);

let html = await readFile(CARD_HTML, 'utf8');
const startMarker = '<!-- QR:START -->';
const endMarker = '<!-- QR:END -->';
const startIdx = html.indexOf(startMarker);
const endIdx = html.indexOf(endMarker);
if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) {
  throw new Error(`Missing ${startMarker} ... ${endMarker} in public/card.html`);
}
html = `${html.slice(0, startIdx + startMarker.length)}\n${qrSvg}\n${html.slice(endIdx)}`;
await writeFile(CARD_HTML, html, 'utf8');
console.log('Injected inline QR SVG into public/card.html');

// Safety & copy assertions on public/card.html
if (html.includes('6389')) {
  throw new Error('Forbidden hotline number (6389 2222) found in public/card.html!');
}
const plainText = html
  .replace(/<style[\s\S]*?<\/style>/g, ' ')
  .replace(/<[^>]+>/g, '')
  .replace(/&amp;/g, '&')
  .replace(/\s+/g, ' ');
const requiredSnippets = [
  'Marker & Beam',
  '20 min table game',
  "honestly I'm so done lol",
  "actually I've been seeing a psychiatrist",
  'name the weight',
  'say what you hear',
  'ask one thing',
  "don't fix yet",
  'offer to stay',
  "drop the 'at least'",
  'offer choice, not pity',
  'keep them in',
  'Scan to try Hi-Lite',
  'their text stays out. your words, not mine.',
  'Worried someone may be unsafe?',
  'Danger now: call 995.',
  'SOS 1767 (24/7)',
  'SOS CareText WhatsApp 9151 1767',
  'mindline 1771 (24/7, WhatsApp +65 6669 1771)',
  'Bring in a trusted adult, even if they say no.',
  'Fictional scenarios. Not therapy. Draft wording pending practitioner review.',
];
for (const snippet of requiredSnippets) {
  if (!plainText.includes(snippet)) {
    throw new Error(`Missing required text in public/card.html: ${snippet}`);
  }
}

await mkdir(IMAGES_DIR, { recursive: true });
const { server, port } = await startStaticServer(PUBLIC_DIR);
const browser = await chromium.launch({ executablePath: CHROME, headless: true });

try {
  // 1. Verify A4 PDF generation (exactly 2 pages, zero errors)
  const pdfCtx = await browser.newContext({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 2 });
  const page = await pdfCtx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
  });

  await page.goto(`http://127.0.0.1:${port}/card.html`, { waitUntil: 'networkidle' });
  await page.evaluate(async () => {
    await document.fonts.ready;
    const imgs = Array.from(document.querySelectorAll('img'));
    await Promise.all(
      imgs.map((img) =>
        img.complete ? Promise.resolve() : new Promise((r) => { img.onload = r; img.onerror = r; }),
      ),
    );
  });

  // Check all images loaded cleanly
  const brokenImgs = await page.evaluate(() =>
    Array.from(document.querySelectorAll('img'))
      .filter((img) => img.naturalWidth === 0)
      .map((img) => img.getAttribute('src')),
  );
  if (brokenImgs.length) {
    throw new Error(`Broken images in public/card.html: ${brokenImgs.join(', ')}`);
  }

  const pdfBuffer = await page.pdf({
    format: 'A4',
    printBackground: true,
    preferCSSPageSize: true,
  });
  const pdfText = pdfBuffer.toString('latin1');
  const pageMatches = pdfText.match(/\/Type\s*\/Page\b(?!s)/g) || [];
  console.log(`Generated A4 PDF in memory: ${pdfBuffer.length} bytes, ${pageMatches.length} pages`);
  if (pageMatches.length !== 2) {
    throw new Error(`Expected exactly 2 A4 PDF pages, got ${pageMatches.length}`);
  }

  // 2. Render both A4 pages in print media to docs/images/card-p1.png & card-p2.png
  await page.emulateMedia({ media: 'print' });
  await page.waitForTimeout(100);

  const overflowReport = await page.evaluate(() => {
    const sheets = Array.from(document.querySelectorAll('.sheet'));
    return sheets.map((el, idx) => ({
      page: idx + 1,
      clientWidth: el.clientWidth,
      scrollWidth: el.scrollWidth,
      clientHeight: el.clientHeight,
      scrollHeight: el.scrollHeight,
    }));
  });
  for (const r of overflowReport) {
    console.log(`Page ${r.page} print box: ${r.clientWidth}x${r.clientHeight} (scroll ${r.scrollWidth}x${r.scrollHeight})`);
    if (r.scrollHeight > r.clientHeight + 2 || r.scrollWidth > r.clientWidth + 2) {
      throw new Error(`Page ${r.page} overflows its A4 print box: scroll ${r.scrollWidth}x${r.scrollHeight} > client ${r.clientWidth}x${r.clientHeight}`);
    }
  }

  const sheets = page.locator('.sheet');
  const p1Path = join(IMAGES_DIR, 'card-p1.png');
  const p2Path = join(IMAGES_DIR, 'card-p2.png');
  await sheets.nth(0).screenshot({ path: p1Path });
  await sheets.nth(1).screenshot({ path: p2Path });
  console.log('Rendered docs/images/card-p1.png and docs/images/card-p2.png');

  // 3. Scan-test the actual rendered PNG pixels of docs/images/card-p2.png
  const qrBox = await page.evaluate(() => {
    const sheet2 = document.querySelectorAll('.sheet')[1].getBoundingClientRect();
    const svg = document.querySelector('.qr-svg').getBoundingClientRect();
    return {
      x: svg.left - sheet2.left,
      y: svg.top - sheet2.top,
      w: svg.width,
      h: svg.height,
      sheetW: sheet2.width,
      sheetH: sheet2.height,
    };
  });

  const p2B64 = (await readFile(p2Path)).toString('base64');
  const sampledGrid = await page.evaluate(async ({ b64, box, qrSize, quiet }) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await new Promise((resolveImg, rejectImg) => {
      img.onload = resolveImg;
      img.onerror = rejectImg;
    });
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);

    const scaleX = img.naturalWidth / box.sheetW;
    const scaleY = img.naturalHeight / box.sheetH;
    const qx = box.x * scaleX;
    const qy = box.y * scaleY;
    const qw = box.w * scaleX;
    const qh = box.h * scaleY;

    const totalMods = qrSize + quiet * 2;
    const modW = qw / totalMods;
    const modH = qh / totalMods;

    const grid = [];
    for (let r = 0; r < qrSize; r++) {
      const row = [];
      for (let c = 0; c < qrSize; c++) {
        const px = Math.round(qx + (c + quiet + 0.5) * modW);
        const py = Math.round(qy + (r + quiet + 0.5) * modH);
        const [red, green, blue] = ctx.getImageData(px, py, 1, 1).data;
        const luma = 0.299 * red + 0.587 * green + 0.114 * blue;
        row.push(luma < 128 ? 1 : 0);
      }
      grid.push(row);
    }
    return grid;
  }, { b64: p2B64, box: qrBox, qrSize: QR_SIZE, quiet: 4 });

  const decodedFromPng = decodeQrGrid(sampledGrid);
  if (decodedFromPng.text !== QR_URL) {
    throw new Error(`PNG QR scan mismatch: expected ${QR_URL}, got ${decodedFromPng.text}`);
  }
  console.log(`Scan-tested docs/images/card-p2.png pixels -> decoded "${decodedFromPng.text}"`);

  if (errors.length) {
    throw new Error(`Console/page errors detected:\n${errors.join('\n')}`);
  }
  await pdfCtx.close();
} finally {
  await browser.close();
  server.close();
}
