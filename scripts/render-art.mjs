// Renders standalone Nib SVGs to 512x512 transparent PNGs, PWA icons to public/icons/,
// and docs/architecture.html to docs/images/architecture.png (1600px wide).
// Usage: node scripts/render-art.mjs
import { createServer } from 'node:http';
import { mkdir, readFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { chromium } from 'playwright-core';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const ROOT = resolve(new URL('..', import.meta.url).pathname);
const ART_DIR = join(ROOT, 'docs', 'art');
const IMAGES_DIR = join(ROOT, 'docs', 'images');
const ICONS_DIR = join(ROOT, 'public', 'icons');
const DOCS_DIR = join(ROOT, 'docs');

const POSES = ['nib-happy', 'nib-sweep', 'nib-card', 'nib-tilt', 'nib-capped'];

function nibFaceSvg(maskable) {
  // Maskable icons keep key artwork inside the central 80% safe circle; standard icons fill more of the tile.
  const transform = maskable
    ? 'translate(22 22) scale(0.656)'
    : 'translate(8 6) scale(0.875)';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="512" height="512">
  <defs>
    <clipPath id="pwa-barrel">
      <rect x="24" y="42" width="80" height="76" rx="28" />
    </clipPath>
  </defs>
  <rect x="0" y="0" width="128" height="128" fill="#fff8ec" />
  <g transform="${transform}">
    <polygon points="46,34 52,10 80,17 84,34" fill="#e4ff3a" />
    <polygon points="70,14.5 80,17 84,34 74,34" fill="#bfd924" />
    <polygon points="46,34 52,10 80,17 84,34" fill="none" stroke="#2b2350" stroke-width="4.5" stroke-linejoin="round" />
    <rect x="36" y="30" width="56" height="18" rx="7" fill="#fff8ec" stroke="#2b2350" stroke-width="4.5" />
    <rect x="24" y="42" width="80" height="76" rx="28" fill="#e4ff3a" />
    <g clip-path="url(#pwa-barrel)">
      <path d="M89 38 Q100 82 87 124 L112 124 L112 38 Z" fill="#bfd924" />
    </g>
    <rect x="24" y="42" width="80" height="76" rx="28" fill="none" stroke="#2b2350" stroke-width="4.5" />
    <path d="M34 68 Q34 56 42 51" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity="0.75" />
    <g fill="#ff9db3" opacity="0.7">
      <ellipse cx="36" cy="91" rx="6.5" ry="3.8" />
      <ellipse cx="92" cy="91" rx="6.5" ry="3.8" />
    </g>
    <g>
      <ellipse cx="49" cy="76" rx="9.5" ry="11" fill="#2b2350" />
      <circle cx="46" cy="72" r="3.8" fill="#fff" />
      <circle cx="52.4" cy="80.4" r="1.7" fill="#fff" />
    </g>
    <g>
      <ellipse cx="79" cy="76" rx="9.5" ry="11" fill="#2b2350" />
      <circle cx="76" cy="72" r="3.8" fill="#fff" />
      <circle cx="82.4" cy="80.4" r="1.7" fill="#fff" />
    </g>
    <path d="M56 91 Q64 99 72 91" fill="none" stroke="#2b2350" stroke-width="4.2" stroke-linecap="round" />
  </g>
</svg>`;
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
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

async function renderSvgToPng(browser, svgText, outPath, size, omitBackground) {
  const ctx = await browser.newContext({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.setContent(`<!doctype html>
<html><head><style>
  html, body { margin: 0; padding: 0; width: ${size}px; height: ${size}px; overflow: hidden; background: transparent; }
  svg { display: block; width: ${size}px; height: ${size}px; }
</style></head><body>${svgText}</body></html>`);
  await page.screenshot({ path: outPath, omitBackground });
  await ctx.close();
}

await mkdir(ART_DIR, { recursive: true });
await mkdir(IMAGES_DIR, { recursive: true });
await mkdir(ICONS_DIR, { recursive: true });

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
let staticServer = null;

try {
  // 1. Render 5 standalone Nib pose SVGs to 512x512 transparent PNGs
  for (const pose of POSES) {
    const svgPath = join(ART_DIR, `${pose}.svg`);
    const pngPath = join(ART_DIR, `${pose}.png`);
    const svg = await readFile(svgPath, 'utf8');
    await renderSvgToPng(browser, svg, pngPath, 512, true);
    console.log(`rendered docs/art/${pose}.png (512x512, transparent)`);
  }

  // 2. Render PWA icons (Nib's face on cream)
  await renderSvgToPng(browser, nibFaceSvg(false), join(ICONS_DIR, 'icon-192.png'), 192, false);
  console.log('rendered public/icons/icon-192.png (192x192)');
  await renderSvgToPng(browser, nibFaceSvg(false), join(ICONS_DIR, 'icon-512.png'), 512, false);
  console.log('rendered public/icons/icon-512.png (512x512)');
  await renderSvgToPng(browser, nibFaceSvg(true), join(ICONS_DIR, 'icon-maskable-512.png'), 512, false);
  console.log('rendered public/icons/icon-maskable-512.png (512x512, maskable)');

  // 3. Render docs/architecture.html to docs/images/architecture.png (1600 wide)
  const started = await startStaticServer(DOCS_DIR);
  staticServer = started.server;
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 980 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`http://127.0.0.1:${started.port}/architecture.html?capture=1`, { waitUntil: 'networkidle' });
  await page.evaluate(async () => {
    await document.fonts.ready;
    const imgs = Array.from(document.querySelectorAll('img'));
    await Promise.all(
      imgs.map((img) =>
        img.complete ? Promise.resolve() : new Promise((r) => { img.onload = r; img.onerror = r; }),
      ),
    );
  });
  await page.waitForTimeout(150);
  await page.screenshot({ path: join(IMAGES_DIR, 'architecture.png') });
  await ctx.close();
  if (errors.length) throw new Error(`architecture.html errors: ${errors.join('; ')}`);
  console.log('rendered docs/images/architecture.png (1600x980)');
} finally {
  await browser.close();
  if (staticServer) staticServer.close();
}
