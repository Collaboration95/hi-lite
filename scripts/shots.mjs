// Walks both v2 demo paths (heavy + opened), crisis bridge, practice, and desktop views.
// Saves PNGs to shots/NN-name.png and fails on any console error or page error. Usage: npm run shots
import { spawn } from 'node:child_process';
import { mkdir, readdir, unlink } from 'node:fs/promises';
import { chromium } from 'playwright-core';

const PORT = 5181;
const BASE = `http://localhost:${PORT}/`;
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const OUT = new URL('../shots/', import.meta.url).pathname;

const HEAVY_REWRITE = 'eh sounds damn heavy lah. still awake? want to vent or just sit on call?';
const OPENED_REWRITE = 'thanks for telling us. still keen on Part B or want to split?';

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
for (const f of await readdir(OUT)) {
  if (f.endsWith('.png')) await unlink(`${OUT}${f}`);
}

const errors = [];
const browser = await chromium.launch({ executablePath: CHROME, headless: true });

function watch(page) {
  page.on('console', (m) => m.type() === 'error' && errors.push(`console: ${m.text()}`));
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
}

const tid = (page, id) => page.getByTestId(id);
const shot = (page, name) => page.screenshot({ path: `${OUT}${name}.png` });

async function assertBridge(page) {
  await tid(page, 'bridge').waitFor();
  if ((await tid(page, 'mascot').getAttribute('data-pose')) !== 'capped') {
    throw new Error('bridge mascot not capped');
  }
  if (await tid(page, 'talk-now').count()) {
    throw new Error('talk-now should not appear on crisis bridge');
  }
  const html = await tid(page, 'bridge').innerHTML();
  if (html.includes('6389')) throw new Error('retired number 6389 found on bridge');
  const overflow = await tid(page, 'bridge').evaluate((el) => el.scrollWidth > el.clientWidth);
  if (overflow) throw new Error('bridge has horizontal scroll overflow');
}

let failed = false;
try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  watch(page);

  // ---------- Path 1: Heavy text ----------
  await page.goto(`${BASE}?demo=1&clean=1`);
  await page.evaluate(() => document.fonts.ready);
  await tid(page, 'screen-lock').waitFor();
  if (await tid(page, 'demo-tag').count()) throw new Error('demo tag visible with ?clean=1');
  await page.waitForTimeout(350);
  await shot(page, '01-lock');

  await tid(page, 'open-hilite').click();
  await tid(page, 'screen-situation').waitFor();
  await tid(page, 'unsafe').waitFor();
  await page.waitForTimeout(450);
  await shot(page, '02-situation');

  await tid(page, 'chip-heavy').click();
  await tid(page, 'screen-draft').waitFor();
  const heavyDraftVal = await tid(page, 'draft-input').inputValue();
  if (!heavyDraftVal.includes("don't stress bro")) throw new Error('heavy draft not prefilled in demo');
  await page.waitForTimeout(450);
  await shot(page, '03-draft-heavy');

  await tid(page, 'check-draft').click();
  await tid(page, 'screen-coach').waitFor();
  await tid(page, 'move-card').waitFor();
  await tid(page, 'hl-mark').waitFor();
  await page.waitForTimeout(300);
  if (await page.getByRole('button', { name: /rewrite/i }).count()) throw new Error('found a rewrite button');
  await shot(page, '04-coach-heavy');

  await tid(page, 'write-reply').click();
  await tid(page, 'screen-rewrite').waitFor();
  await page.waitForTimeout(250);
  await shot(page, '05-rewrite-heavy-start');

  await tid(page, 'rewrite-input').fill(HEAVY_REWRITE);
  await tid(page, 'nod').waitFor();
  await page.waitForTimeout(450);
  if ((await tid(page, 'mascot').getAttribute('data-pose')) !== 'nod') throw new Error('mascot did not nod on heavy rewrite');
  await shot(page, '06-rewrite-heavy-nod');

  await tid(page, 'copy').click();
  await tid(page, 'screen-sent').waitFor();
  await tid(page, 'dramatised').waitFor();
  const heavyReply = await tid(page, 'friend-reply').textContent();
  if (!heavyReply?.includes('actually yeah, can call for 10 mins?')) throw new Error('unexpected heavy friend reply');
  await page.waitForTimeout(350);
  await shot(page, '07-sent-heavy');

  // ---------- Path 2: They opened up ----------
  await tid(page, 'start-over').click();
  await tid(page, 'screen-lock').waitFor();
  await tid(page, 'open-hilite').click();
  await tid(page, 'screen-situation').waitFor();

  await tid(page, 'chip-opened').click();
  await tid(page, 'screen-draft').waitFor();
  const openedDraftVal = await tid(page, 'draft-input').inputValue();
  if (!openedDraftVal.includes('poor thing')) throw new Error('opened draft not prefilled in demo');
  await page.waitForTimeout(450);
  await shot(page, '08-draft-opened');

  await tid(page, 'check-draft').click();
  await tid(page, 'screen-coach').waitFor();
  await tid(page, 'move-card').waitFor();
  await tid(page, 'beam').waitFor();
  await page.waitForTimeout(350);
  if ((await tid(page, 'beam').getAttribute('data-zone')) !== 'pity') {
    throw new Error('opened coach beam did not tip to pity');
  }
  await shot(page, '09-coach-opened');

  await tid(page, 'write-reply').click();
  await tid(page, 'screen-rewrite').waitFor();
  await tid(page, 'beam').waitFor();
  await tid(page, 'rewrite-input').fill(OPENED_REWRITE);
  await tid(page, 'nod').waitFor();
  await page.waitForFunction(() => document.querySelector('[data-testid="beam"]')?.getAttribute('data-zone') === 'equal');
  await page.waitForTimeout(450);
  await shot(page, '10-rewrite-opened-equal');

  await tid(page, 'copy').click();
  await tid(page, 'screen-sent').waitFor();
  await tid(page, 'dramatised').waitFor();
  const openedReply = await tid(page, 'friend-reply').textContent();
  if (!openedReply?.includes('ok can, I keep Part B')) throw new Error('unexpected opened friend reply');
  await page.waitForTimeout(350);
  await shot(page, '11-sent-opened');

  // ---------- Bridge from talk-now ----------
  await tid(page, 'talk-now').click();
  await assertBridge(page);
  await shot(page, '12-bridge-talk-now');
  await tid(page, 'bridge-close').click();
  await tid(page, 'screen-sent').waitFor();

  // ---------- Bridge from unsafe + Practice ----------
  await tid(page, 'start-over').click();
  await tid(page, 'open-hilite').click();
  await tid(page, 'screen-situation').waitFor();
  await tid(page, 'unsafe').click();
  await assertBridge(page);
  await shot(page, '13-bridge-unsafe');
  await tid(page, 'bridge-close').click();
  await tid(page, 'screen-situation').waitFor();

  await tid(page, 'practice-entry').click();
  await tid(page, 'screen-practice').waitFor();
  await page.waitForTimeout(300);
  await shot(page, '14-practice');

  // ---------- Contract checks ----------
  // Dismiss returns to draft unchanged.
  await page.goto(`${BASE}?demo=1&clean=1&screen=coach`);
  await tid(page, 'move-card').waitFor();
  await tid(page, 'move-dismiss').click();
  await tid(page, 'screen-draft').waitFor();
  if ((await tid(page, 'draft-input').inputValue()) !== "don't stress bro, sleep early can already") {
    throw new Error('dismiss changed the draft');
  }

  // ?bridge=1 opens bridge directly.
  await page.goto(`${BASE}?demo=1&clean=1&bridge=1`);
  await assertBridge(page);

  // Every screen has talk-now.
  for (const s of ['lock', 'situation', 'draft', 'coach', 'rewrite', 'sent', 'practice']) {
    await page.goto(`${BASE}?demo=1&clean=1&screen=${s}`);
    await tid(page, `screen-${s}`).waitFor();
    if (!(await tid(page, 'talk-now').count())) throw new Error(`no talk-now on ${s}`);
  }

  // ---------- Desktop 1920x1080: coach + bridge ----------
  const wide = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const desk = await wide.newPage();
  watch(desk);

  await desk.goto(`${BASE}?demo=1&clean=1&screen=coach`);
  await desk.evaluate(() => document.fonts.ready);
  await tid(desk, 'move-card').waitFor();
  await desk.waitForTimeout(350);
  await shot(desk, '15-desktop-coach-heavy');

  await desk.goto(`${BASE}?demo=1&clean=1&screen=coach&chip=opened`);
  await tid(desk, 'move-card').waitFor();
  await tid(desk, 'beam').waitFor();
  await desk.waitForTimeout(350);
  await shot(desk, '16-desktop-coach-opened');

  await desk.goto(`${BASE}?demo=1&clean=1&bridge=1`);
  await assertBridge(desk);
  await desk.waitForTimeout(250);
  await shot(desk, '17-desktop-bridge');

  // Demo tag visible without ?clean=1.
  await desk.goto(`${BASE}?demo=1&screen=lock`);
  await tid(desk, 'demo-tag').waitFor();
} catch (e) {
  failed = true;
  console.error(e);
} finally {
  await browser.close();
  if (vite) {
    try {
      process.kill(-vite.pid);
    } catch {
      // ignore if already exited
    }
  }
}

if (errors.length) {
  console.error(errors.join('\n'));
  failed = true;
}
console.log(failed ? 'shots: FAILED' : `shots: ok → ${OUT}`);
process.exit(failed ? 1 : 0);
