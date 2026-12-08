// Walks the main flow in scripted mode and saves a PNG per step to shots/.
// Fails on any console error or page error. Usage: npm run shots
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright-core';

const PORT = 5181;
const BASE = `http://localhost:${PORT}/`;
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const OUT = new URL('../shots/', import.meta.url).pathname;

async function up() {
  try {
    const r = await fetch(BASE);
    return r.ok;
  } catch {
    return false;
  }
}

let vite = null;
if (!(await up())) {
  vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort'], { stdio: 'ignore', detached: true });
  for (let i = 0; i < 100 && !(await up()); i++) await new Promise((r) => setTimeout(r, 150));
  if (!(await up())) throw new Error('vite did not start on ' + PORT);
}

await mkdir(OUT, { recursive: true });
const errors = [];
const browser = await chromium.launch({ executablePath: CHROME, headless: true });

function watch(page) {
  page.on('console', (m) => m.type() === 'error' && errors.push(`console: ${m.text()}`));
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
}
const tid = (page, id) => page.getByTestId(id);
const shot = (page, name) => page.screenshot({ path: `${OUT}${name}.png` });

let failed = false;
try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  watch(page);

  await page.goto(`${BASE}?demo=1&clean=1`);
  await page.evaluate(() => document.fonts.ready);
  await tid(page, 'screen-lock').waitFor();
  if (await tid(page, 'demo-tag').count()) throw new Error('demo tag visible with ?clean=1');
  await page.waitForTimeout(400);
  await shot(page, '01-lock');

  await tid(page, 'open-hilite').click();
  await tid(page, 'screen-situation').waitFor();
  await page.waitForTimeout(600);
  await shot(page, '02-situation');

  await tid(page, 'chip-exam').click();
  await tid(page, 'screen-draft').waitFor();
  await tid(page, 'draft-input').fill("don't stress bro, sleep early can already");
  await page.waitForTimeout(600);
  await shot(page, '03-draft');

  await tid(page, 'check-draft').click();
  await tid(page, 'screen-highlight').waitFor();
  await page.locator('[data-phase="squint"]').waitFor();
  await page.waitForTimeout(250);
  await shot(page, '04-wow-sigh');
  await page.locator('[data-phase="sweep"]').waitFor();
  await page.waitForTimeout(160 + 380);
  await shot(page, '05-wow-sweep');
  await tid(page, 'hl-mark').waitFor();
  await tid(page, 'move-card').waitFor();
  await page.locator('[data-phase="done"]').waitFor();
  await page.waitForTimeout(200);
  if ((await tid(page, 'hl-mark').textContent()) !== "don't stress bro") throw new Error('highlight is on the wrong words');
  if (await page.getByRole('button', { name: /rewrite/i }).count()) throw new Error('found a rewrite button');
  await shot(page, '06-wow-card');

  await tid(page, 'write-reply').click();
  await tid(page, 'screen-rewrite').waitFor();
  await page.waitForTimeout(300);
  await shot(page, '07-rewrite-start');

  await tid(page, 'rewrite-input').fill('eh sounds damn heavy lah. still awake? want to vent or just sit on call?');
  await tid(page, 'nod').waitFor();
  await page.waitForTimeout(500);
  if ((await tid(page, 'mascot').getAttribute('data-pose')) !== 'nod') throw new Error('mascot did not nod');
  await shot(page, '08-rewrite-nod');

  await tid(page, 'copy').click();
  await tid(page, 'screen-sent').waitFor();
  await page.getByTestId('friend-reply').waitFor();
  await page.waitForTimeout(500);
  await shot(page, '09-sent');

  await tid(page, 'talk-now').click();
  await tid(page, 'support-sheet').waitFor();
  if ((await tid(page, 'mascot').getAttribute('data-pose')) !== 'capped') throw new Error('sheet mascot not capped');
  const html = await tid(page, 'support-sheet').innerHTML();
  if (html.includes('6389')) throw new Error('retired number on the sheet');
  await shot(page, '10-support');
  await tid(page, 'support-close').click();
  await tid(page, 'screen-sent').waitFor();

  await tid(page, 'start-over').click();
  await tid(page, 'open-hilite').click();
  await tid(page, 'chip-safety').click();
  await tid(page, 'support-sheet').waitFor();
  await tid(page, 'support-close').click();
  await tid(page, 'practice-entry').click();
  await tid(page, 'screen-practice').waitFor();
  await page.waitForTimeout(300);
  await shot(page, '11-practice');

  // Dismiss returns to the draft, unchanged.
  await page.goto(`${BASE}?demo=1&clean=1&screen=highlight`);
  await page.locator('[data-phase="done"]').waitFor();
  await tid(page, 'move-dismiss').click();
  await tid(page, 'screen-draft').waitFor();
  if ((await tid(page, 'draft-input').inputValue()) !== "don't stress bro, sleep early can already") throw new Error('dismiss changed the draft');

  // Every screen has talk-now.
  for (const s of ['lock', 'situation', 'draft', 'highlight', 'rewrite', 'sent', 'practice']) {
    await page.goto(`${BASE}?demo=1&clean=1&screen=${s}`);
    await tid(page, `screen-${s}`).waitFor();
    if (!(await tid(page, 'talk-now').count())) throw new Error(`no talk-now on ${s}`);
  }

  // Projector / video: 1920×1080, wow end state.
  const wide = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const desk = await wide.newPage();
  watch(desk);
  await desk.goto(`${BASE}?demo=1&clean=1&screen=highlight`);
  await desk.locator('[data-phase="done"]').waitFor();
  await desk.waitForTimeout(300);
  await desk.screenshot({ path: `${OUT}12-desktop-wow.png` });
  await desk.goto(`${BASE}?demo=1&screen=lock`);
  await desk.getByTestId('demo-tag').waitFor();
  await desk.waitForTimeout(300);
  await desk.screenshot({ path: `${OUT}13-desktop-lock-demo-tag.png` });
} catch (e) {
  failed = true;
  console.error(e);
} finally {
  await browser.close();
  if (vite) process.kill(-vite.pid);
}

if (errors.length) {
  console.error(errors.join('\n'));
  failed = true;
}
console.log(failed ? 'shots: FAILED' : `shots: ok → ${OUT}`);
process.exit(failed ? 1 : 0);
