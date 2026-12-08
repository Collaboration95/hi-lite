// Walks both v2 demo paths (heavy + opened), sent-without-nod, non-demo copy,
// ctrl+. demo typing, dismiss-in-place, crisis bridge + focus return, practice, and desktop views.
// Saves PNGs to shots/NN-name.png and fails on any console error or page error. Usage: npm run shots
import { spawn } from 'node:child_process';
import { mkdir, readdir, unlink } from 'node:fs/promises';
import net from 'node:net';
import { chromium } from 'playwright-core';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const OUT = new URL('../shots/', import.meta.url).pathname;

const HEAVY_REWRITE = 'eh sounds damn heavy lah. still awake? want to vent or just sit on call?';
const OPENED_REWRITE = 'still keen on Part B or want to split?';
const NUMB_DRAFT = 'just sleep it off bro, tmr will be better';
const NUMB_REWRITE = "sounds like you're running on empty. want company on call or just space tonight?";
const FAMILY_DRAFT = 'at least you still got a roof over your head';
const FAMILY_REWRITE = 'that clash sounds rough. want to rant or want me to just listen?';
const WAIT_OPTS = { timeout: 10000 };

function freePort() {
  return new Promise((resolve, reject) => {
    const s = net.createServer();
    s.unref();
    s.on('error', reject);
    s.listen(0, '127.0.0.1', () => {
      const addr = s.address();
      const port = typeof addr === 'object' && addr ? addr.port : 5181;
      s.close(() => resolve(port));
    });
  });
}

const PORT = await freePort();
const BASE = `http://127.0.0.1:${PORT}/`;

async function up() {
  try {
    const r = await fetch(BASE);
    return r.ok;
  } catch {
    return false;
  }
}

const vite = spawn('npx', ['vite', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'], {
  stdio: 'ignore',
  detached: true,
});
for (let i = 0; i < 100 && !(await up()); i++) await new Promise((r) => setTimeout(r, 150));
if (!(await up())) throw new Error('vite did not start on ' + PORT);

await mkdir(OUT, { recursive: true });
for (const f of await readdir(OUT)) {
  if (/^\d{2}-.*\.png$/.test(f)) await unlink(`${OUT}${f}`);
}

const errors = [];
const browser = await chromium.launch({ executablePath: CHROME, headless: true });

function watch(page) {
  page.on('console', (m) => m.type() === 'error' && errors.push(`console: ${m.text()}`));
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
}

const tid = (page, id) => page.getByTestId(id);
const settle = (page) =>
  page.evaluate(async () => {
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const finite = document
      .getAnimations()
      .filter((a) => {
        const t = a.effect?.getComputedTiming();
        return t && t.iterations !== Infinity && a.playState === 'running';
      });
    await Promise.race([
      Promise.allSettled(finite.map((a) => a.finished)),
      new Promise((r) => setTimeout(r, 1200)),
    ]);
    await new Promise((r) => requestAnimationFrame(r));
  });
const shot = async (page, name) => {
  await settle(page);
  await page.screenshot({ path: `${OUT}${name}.png` });
};

async function assertBridge(page) {
  await tid(page, 'bridge').waitFor(WAIT_OPTS);
  if ((await tid(page, 'mascot').getAttribute('data-pose')) !== 'capped') {
    throw new Error('bridge mascot not capped');
  }
  if (await tid(page, 'talk-now').count()) {
    throw new Error('talk-now should not appear on crisis bridge');
  }
  const html = await tid(page, 'bridge').innerHTML();
  if (html.includes('6389')) throw new Error('retired number 6389 found on bridge');
  const text = (await tid(page, 'bridge').textContent()) ?? '';
  if (!text.includes('Worried about yourself? These lines are for you too.')) {
    throw new Error('bridge missing self-support line');
  }
  const overflow = await tid(page, 'bridge').evaluate((el) => el.scrollWidth > el.clientWidth);
  if (overflow) throw new Error('bridge has horizontal scroll overflow');
}

let failed = false;
try {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    permissions: ['clipboard-read', 'clipboard-write'],
  });
  const page = await ctx.newPage();
  watch(page);

  // ---------- Path 1: Heavy text ----------
  await page.goto(`${BASE}?demo=1&clean=1`);
  await page.evaluate(() => document.fonts.ready);
  await tid(page, 'screen-lock').waitFor(WAIT_OPTS);
  if (await tid(page, 'demo-tag').count()) throw new Error('demo tag visible with ?clean=1');
  await shot(page, '01-lock');

  await tid(page, 'open-hilite').click();
  await tid(page, 'screen-situation').waitFor(WAIT_OPTS);
  await tid(page, 'unsafe').waitFor(WAIT_OPTS);
  await shot(page, '02-situation');

  await tid(page, 'chip-heavy').click();
  await tid(page, 'screen-draft').waitFor(WAIT_OPTS);
  const heavyDraftVal = await tid(page, 'draft-input').inputValue();
  if (!heavyDraftVal.includes("don't stress bro")) throw new Error('heavy draft not prefilled in demo');
  await shot(page, '03-draft-heavy');

  await tid(page, 'check-draft').click();
  await tid(page, 'screen-coach').waitFor(WAIT_OPTS);
  await tid(page, 'move-card').waitFor(WAIT_OPTS);
  await tid(page, 'hl-mark').waitFor(WAIT_OPTS);
  if (await page.getByRole('button', { name: /rewrite/i }).count()) throw new Error('found a rewrite button');
  await shot(page, '04-coach-heavy');

  await tid(page, 'write-reply').click();
  await tid(page, 'screen-rewrite').waitFor(WAIT_OPTS);
  const rwHeading = (await page.locator('[data-testid="screen-rewrite"] h1').textContent())?.trim();
  if (rwHeading !== 'edit your reply') throw new Error(`unexpected rewrite heading: ${rwHeading}`);
  const copyLabel = (await tid(page, 'copy').textContent())?.trim();
  if (copyLabel !== 'copy reply') throw new Error(`unexpected copy CTA: ${copyLabel}`);
  const activeOnRewrite = await page.evaluate(() => document.activeElement?.getAttribute('data-testid'));
  if (activeOnRewrite !== 'rewrite-input') throw new Error(`rewrite-input not autofocused (got ${activeOnRewrite})`);
  await shot(page, '05-rewrite-heavy-start');

  await tid(page, 'rewrite-input').fill(HEAVY_REWRITE);
  await tid(page, 'nod').waitFor(WAIT_OPTS);
  const heavyNodText = (await tid(page, 'nod').textContent())?.trim();
  if (heavyNodText !== "that's all you") throw new Error(`unexpected heavy nod line: ${heavyNodText}`);
  await page.waitForFunction(
    () => document.querySelector('[data-testid="mascot"]')?.getAttribute('data-pose') === 'nod',
    undefined,
    WAIT_OPTS,
  );
  await shot(page, '06-rewrite-heavy-nod');

  await tid(page, 'copy').click();
  await page.waitForFunction(
    () =>
      document.querySelector('[data-testid="copy-status"]')?.textContent?.includes('copied. opening the dramatised chat.'),
    undefined,
    WAIT_OPTS,
  );
  await tid(page, 'screen-sent').waitFor(WAIT_OPTS);
  const sentHeadHeavy = (await page.locator('[data-testid="screen-sent"] header').textContent()) ?? '';
  if (!sentHeadHeavy.includes('dramatised chat')) throw new Error('missing dramatised chat header label');
  const heavyInitialDrama = (
    await page.locator('[data-testid="friend-initial"] [data-testid="initial-dramatised"].bubble-drama').textContent()
  )?.trim();
  if (heavyInitialDrama !== 'dramatised') {
    throw new Error(`Kai initial bubble missing in-bubble dramatised label (got ${JSON.stringify(heavyInitialDrama)})`);
  }
  await tid(page, 'sent-composer').waitFor(WAIT_OPTS);
  const heavyComposerText = (await tid(page, 'sent-composer-text').textContent()) ?? '';
  if (!heavyComposerText.includes(HEAVY_REWRITE)) throw new Error('heavy composer does not show copied text');
  const sendBtnBox = await tid(page, 'send-demo').boundingBox();
  if (!sendBtnBox || sendBtnBox.height < 56) {
    throw new Error(`send-demo button height < 56px (got ${sendBtnBox ? sendBtnBox.height : 'missing'})`);
  }
  if (await tid(page, 'sent-bubble').count()) throw new Error('sent bubble appeared before tapping send in demo');
  await tid(page, 'send-demo').click();
  await tid(page, 'dramatised').waitFor(WAIT_OPTS);
  const heavySentBubble = (await tid(page, 'sent-bubble').textContent()) ?? '';
  if (!heavySentBubble.includes(HEAVY_REWRITE)) throw new Error('heavy sent bubble does not match copied text');
  const heavyReply = (await tid(page, 'friend-reply').textContent()) ?? '';
  if (!heavyReply.includes('actually yeah, can call for 10 mins?')) {
    throw new Error('unexpected heavy friend reply');
  }
  const heavyDramaInside = await page
    .locator('[data-testid="friend-reply"] [data-testid="dramatised"]')
    .count();
  if (!heavyDramaInside) throw new Error('dramatised label not inside incoming reply bubble');
  await shot(page, '07-sent-heavy');

  // ---------- Path 2: They opened up ----------
  await tid(page, 'start-over').click();
  await tid(page, 'screen-lock').waitFor(WAIT_OPTS);
  await tid(page, 'open-hilite').click();
  await tid(page, 'screen-situation').waitFor(WAIT_OPTS);

  await tid(page, 'chip-opened').click();
  await tid(page, 'screen-draft').waitFor(WAIT_OPTS);
  const openedDraftVal = await tid(page, 'draft-input').inputValue();
  if (!openedDraftVal.includes('poor thing')) throw new Error('opened draft not prefilled in demo');
  await shot(page, '08-draft-opened');

  await tid(page, 'check-draft').click();
  await tid(page, 'screen-coach').waitFor(WAIT_OPTS);
  await tid(page, 'beam').waitFor(WAIT_OPTS);
  // Fix 8: while first coaching result is pending (level and mid-tilt), all 3 labels stay neutral (no is-start outline).
  const meiPhonePendingSamples = await page.evaluate(() => {
    return new Promise((resolve) => {
      const samples = [];
      const start = performance.now();
      const tick = (now) => {
        const beam = document.querySelector('[data-testid="beam"]');
        if (beam) {
          samples.push({
            t: Math.round(now - start),
            dataZone: beam.getAttribute('data-zone'),
            targetNeutral: beam.classList.contains('beam-zone-neutral'),
            targetPity: beam.classList.contains('beam-zone-pity'),
            activeTags: beam.querySelectorAll('.beam-tag.is-active').length,
            startTags: beam.querySelectorAll('.beam-tag.is-start').length,
            litKnobs: beam.querySelectorAll('.beam-knob.is-lit').length,
          });
          if (beam.getAttribute('data-zone') === 'pity' || now - start > 6000) {
            resolve(samples);
            return;
          }
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  });
  const meiPhoneNeutral = meiPhonePendingSamples.filter((s) => s.dataZone === 'neutral');
  const meiPhoneBadStart = meiPhoneNeutral.filter((s) => s.startTags > 0 || s.activeTags > 0 || s.litKnobs > 0);
  if (!meiPhoneNeutral.length || meiPhoneBadStart.length > 0) {
    throw new Error(
      `Mei phone coach beam showed outline/accent while pending: ${JSON.stringify({
        neutralFrames: meiPhoneNeutral.length,
        bad: meiPhoneBadStart.slice(0, 3),
      })}`,
    );
  }
  await tid(page, 'move-card').waitFor(WAIT_OPTS);
  await page.waitForFunction(
    () => document.querySelector('[data-testid="beam"]')?.getAttribute('data-zone') === 'pity',
    undefined,
    WAIT_OPTS,
  );
  await shot(page, '09-coach-opened');

  await tid(page, 'write-reply').click();
  await tid(page, 'screen-rewrite').waitFor(WAIT_OPTS);
  await tid(page, 'beam').waitFor(WAIT_OPTS);
  await tid(page, 'rewrite-input').fill(OPENED_REWRITE);
  // Fix 8 regression guard: everyday rewrite/edit sequence keeps outlined start -> equal on landing.
  await page.waitForFunction(
    () => document.querySelector('[data-testid="beam"]')?.getAttribute('data-zone') === 'neutral',
    undefined,
    WAIT_OPTS,
  );
  const rwEditOutline = await page.evaluate(() => {
    const beam = document.querySelector('[data-testid="beam"]');
    return {
      dataZone: beam?.getAttribute('data-zone') ?? null,
      startTags: beam?.querySelectorAll('.beam-tag.is-start').length ?? -1,
      activeTags: beam?.querySelectorAll('.beam-tag.is-active').length ?? -1,
    };
  });
  if (rwEditOutline.dataZone !== 'neutral' || rwEditOutline.startTags !== 1 || rwEditOutline.activeTags !== 0) {
    throw new Error(`everyday rewrite lost outlined start on edit: ${JSON.stringify(rwEditOutline)}`);
  }
  await page.waitForFunction(
    () => document.querySelector('[data-testid="beam"]')?.classList.contains('beam-zone-equal'),
    undefined,
    WAIT_OPTS,
  );
  const rwPreLandOutline = await page.evaluate(() => {
    const beam = document.querySelector('[data-testid="beam"]');
    return {
      dataZone: beam?.getAttribute('data-zone') ?? null,
      startTags: beam?.querySelectorAll('.beam-tag.is-start').length ?? -1,
      activeTags: beam?.querySelectorAll('.beam-tag.is-active').length ?? -1,
    };
  });
  if (rwPreLandOutline.dataZone === 'neutral' && rwPreLandOutline.startTags !== 1) {
    throw new Error(`everyday rewrite lost outlined start before equal landing: ${JSON.stringify(rwPreLandOutline)}`);
  }
  await tid(page, 'nod').waitFor(WAIT_OPTS);
  const openedNodText = (await tid(page, 'nod').textContent())?.trim();
  if (openedNodText !== 'you left the choice with them') {
    throw new Error(`unexpected opened nod line: ${openedNodText}`);
  }
  await page.waitForFunction(
    () => document.querySelector('[data-testid="beam"]')?.getAttribute('data-zone') === 'equal',
    undefined,
    WAIT_OPTS,
  );
  await shot(page, '10-rewrite-opened-equal');

  await tid(page, 'copy').click();
  await page.waitForFunction(
    () =>
      document.querySelector('[data-testid="copy-status"]')?.textContent?.includes('copied. opening the dramatised chat.'),
    undefined,
    WAIT_OPTS,
  );
  await tid(page, 'screen-sent').waitFor(WAIT_OPTS);
  const meiInitialDrama = (
    await page.locator('[data-testid="friend-initial"] [data-testid="initial-dramatised"].bubble-drama').textContent()
  )?.trim();
  if (meiInitialDrama !== 'dramatised') {
    throw new Error(`Mei initial bubble missing in-bubble dramatised label (got ${JSON.stringify(meiInitialDrama)})`);
  }
  await tid(page, 'sent-composer').waitFor(WAIT_OPTS);
  const openedComposerText = (await tid(page, 'sent-composer-text').textContent()) ?? '';
  if (!openedComposerText.includes(OPENED_REWRITE)) throw new Error('opened composer does not show copied text');
  await tid(page, 'send-demo').click();
  await tid(page, 'dramatised').waitFor(WAIT_OPTS);
  const openedSentBubble = (await tid(page, 'sent-bubble').textContent()) ?? '';
  if (!openedSentBubble.includes(OPENED_REWRITE)) throw new Error('opened sent bubble does not match copied text');
  const openedReply = (await tid(page, 'friend-reply').textContent()) ?? '';
  if (!openedReply.includes('ok can, I keep Part B')) throw new Error('unexpected opened friend reply');
  await shot(page, '11-sent-opened');

  // ---------- Bridge from talk-now + focus return ----------
  await tid(page, 'talk-now').click();
  await assertBridge(page);
  await shot(page, '12-bridge-talk-now');
  await tid(page, 'bridge-close').click();
  await tid(page, 'screen-sent').waitFor(WAIT_OPTS);
  await page.waitForFunction(
    () => document.activeElement?.getAttribute('data-testid') === 'talk-now',
    undefined,
    WAIT_OPTS,
  );

  // ---------- Bridge from unsafe + focus return + Practice ----------
  await tid(page, 'start-over').click();
  await tid(page, 'open-hilite').click();
  await tid(page, 'screen-situation').waitFor(WAIT_OPTS);
  await tid(page, 'unsafe').click();
  await assertBridge(page);
  await shot(page, '13-bridge-unsafe');
  await tid(page, 'bridge-close').click();
  await tid(page, 'screen-situation').waitFor(WAIT_OPTS);
  await page.waitForFunction(
    () => document.activeElement?.getAttribute('data-testid') === 'unsafe',
    undefined,
    WAIT_OPTS,
  );

  await tid(page, 'practice-entry').click();
  await tid(page, 'screen-practice').waitFor(WAIT_OPTS);
  const practiceCardHref = await tid(page, 'practice-table-game').getAttribute('href');
  const practiceCardTarget = await tid(page, 'practice-table-game').getAttribute('target');
  if (practiceCardHref !== '/card.html' || practiceCardTarget !== '_blank') {
    throw new Error(`practice table-game link mismatch: href=${practiceCardHref} target=${practiceCardTarget}`);
  }
  const cardRes = await page.request.get(`${BASE}card.html`);
  if (!cardRes.ok()) throw new Error(`/card.html returned ${cardRes.status()}`);
  await shot(page, '14-practice');

  // ---------- ?chip=<id> deep-link without ?screen= opens draft directly ----------
  await page.goto(`${BASE}?chip=opened`);
  await tid(page, 'screen-draft').waitFor(WAIT_OPTS);
  const chipOpenedVal = await tid(page, 'draft-input').inputValue();
  if (chipOpenedVal !== '') {
    throw new Error(`expected empty real-mode draft for ?chip=opened, got ${JSON.stringify(chipOpenedVal)}`);
  }
  const chipOpenedLabel = (await tid(page, 'screen-draft').locator('.back').textContent())?.trim();
  if (chipOpenedLabel !== 'they opened up') {
    throw new Error(`expected opened back label on ?chip=opened, got ${JSON.stringify(chipOpenedLabel)}`);
  }
  await page.goto(`${BASE}?chip=opened&demo=1&clean=1`);
  await tid(page, 'screen-draft').waitFor(WAIT_OPTS);
  const chipOpenedDemoVal = await tid(page, 'draft-input').inputValue();
  if (chipOpenedDemoVal !== "poor thing, we'll take your slides") {
    throw new Error(`expected DEMO_OPENED draft for ?chip=opened&demo=1, got ${JSON.stringify(chipOpenedDemoVal)}`);
  }

  // ---------- Sent without nod (unchanged pity draft) ----------
  await page.goto(`${BASE}?demo=1&clean=1&screen=rewrite&chip=opened`);
  await tid(page, 'screen-rewrite').waitFor(WAIT_OPTS);
  await tid(page, 'copy').click();
  await page.waitForFunction(
    () =>
      document.querySelector('[data-testid="copy-status"]')?.textContent?.includes('copied. opening the dramatised chat.'),
    undefined,
    WAIT_OPTS,
  );
  await tid(page, 'screen-sent').waitFor(WAIT_OPTS);
  await tid(page, 'sent-composer').waitFor(WAIT_OPTS);
  await tid(page, 'send-demo').click();
  await tid(page, 'reply-copied').waitFor(WAIT_OPTS);
  const noNodBadge = (await tid(page, 'reply-copied').textContent())?.trim();
  if (noNodBadge !== 'sent in this demo') {
    throw new Error(`unexpected sent status badge on no-nod send: ${JSON.stringify(noNodBadge)}`);
  }
  const noNodBubble = (await tid(page, 'sent-bubble').textContent()) ?? '';
  if (!noNodBubble.includes("poor thing, we'll take your slides")) {
    throw new Error('no-nod sent bubble did not show exact copied draft');
  }
  const noNodInitialDrama = (
    await page.locator('[data-testid="friend-initial"] [data-testid="initial-dramatised"].bubble-drama').textContent()
  )?.trim();
  if (noNodInitialDrama !== 'dramatised') {
    throw new Error(`no-nod initial bubble missing in-bubble dramatised label (got ${JSON.stringify(noNodInitialDrama)})`);
  }
  if (await tid(page, 'friend-reply').count()) throw new Error('friend reply appeared without nod');
  if (await tid(page, 'dramatised').count()) throw new Error('dramatised reply pill appeared without nod');
  await tid(page, 'start-over').waitFor(WAIT_OPTS);
  await shot(page, '15-sent-no-nod');

  // ---------- Free-typed good reply in demo ends at student bubble with "sent in this demo" ----------
  const FREE_OPENED_REWRITE = 'up to you which part you want to keep';
  await page.goto(`${BASE}?demo=1&clean=1&screen=rewrite&chip=opened`);
  await tid(page, 'screen-rewrite').waitFor(WAIT_OPTS);
  await tid(page, 'rewrite-input').fill(FREE_OPENED_REWRITE);
  await tid(page, 'nod').waitFor(WAIT_OPTS);
  await tid(page, 'copy').click();
  await tid(page, 'screen-sent').waitFor(WAIT_OPTS);
  await tid(page, 'sent-composer').waitFor(WAIT_OPTS);
  await tid(page, 'send-demo').click();
  await tid(page, 'reply-copied').waitFor(WAIT_OPTS);
  const freeSentBadge = (await tid(page, 'reply-copied').textContent())?.trim();
  if (freeSentBadge !== 'sent in this demo') {
    throw new Error(`expected "sent in this demo" after free-typed send, got ${JSON.stringify(freeSentBadge)}`);
  }
  const freeSentBubble = (await tid(page, 'sent-bubble').textContent()) ?? '';
  if (!freeSentBubble.includes(FREE_OPENED_REWRITE)) {
    throw new Error(`free-typed sent bubble mismatch: ${freeSentBubble}`);
  }
  await page.waitForTimeout(800);
  if ((await tid(page, 'friend-reply').count()) || (await tid(page, 'dramatised').count())) {
    throw new Error('free-typed non-storyboard send triggered dramatised reply');
  }

  // ---------- Non-demo copy (success + clipboard failure fallback) ----------
  await page.goto(`${BASE}?screen=rewrite`);
  await tid(page, 'screen-rewrite').waitFor(WAIT_OPTS);
  await page.evaluate(() => localStorage.removeItem('hilite.copies'));
  const consentBox = page.locator('[data-testid="screen-rewrite"] input[type="checkbox"]');
  const consentLabelText = (await page.locator('[data-testid="screen-rewrite"] .rw-consent-label').textContent())?.trim();
  const consentDescText = (await page.locator('[data-testid="screen-rewrite"] .rw-consent-desc').textContent())?.trim();
  if (
    consentLabelText !== 'save copy times on this device' ||
    consentDescText !== 'only the time is saved, never your text.'
  ) {
    throw new Error(`unexpected rewrite consent copy: ${JSON.stringify({ consentLabelText, consentDescText })}`);
  }
  await consentBox.check();
  if (!(await consentBox.isChecked())) throw new Error('consent checkbox did not toggle on');
  await tid(page, 'copy').click();
  await page.waitForFunction(
    () => document.querySelector('[data-testid="copy-status"]')?.textContent?.includes('copied. paste it in WhatsApp.'),
    undefined,
    WAIT_OPTS,
  );
  const loggedAfterSuccess = await page.evaluate(() => JSON.parse(localStorage.getItem('hilite.copies') || '[]').length);
  if (loggedAfterSuccess !== 1) throw new Error(`expected 1 copy log after success, got ${loggedAfterSuccess}`);
  await page.waitForTimeout(550);
  if (await tid(page, 'screen-sent').count()) throw new Error('non-demo copy navigated to sent screen');
  await tid(page, 'screen-rewrite').waitFor(WAIT_OPTS);

  // Simulate clipboard write failure: select text, show fallback message, do NOT logCopy.
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: () => Promise.reject(new Error('denied')) },
    });
  });
  await tid(page, 'rewrite-input').fill(HEAVY_REWRITE);
  await tid(page, 'copy').click();
  await page.waitForFunction(
    () =>
      document.querySelector('[data-testid="copy-status"]')?.textContent?.includes("couldn't copy. use your phone's copy."),
    undefined,
    WAIT_OPTS,
  );
  const selAfterFail = await page.evaluate(() => {
    const el = document.querySelector('[data-testid="rewrite-input"]');
    return el ? { start: el.selectionStart, end: el.selectionEnd, len: el.value.length } : null;
  });
  if (!selAfterFail || selAfterFail.start !== 0 || selAfterFail.end !== selAfterFail.len) {
    throw new Error(`textarea not selected on copy failure: ${JSON.stringify(selAfterFail)}`);
  }
  const loggedAfterFail = await page.evaluate(() => JSON.parse(localStorage.getItem('hilite.copies') || '[]').length);
  if (loggedAfterFail !== 1) throw new Error(`copy failure should not log copy (got ${loggedAfterFail})`);

  // ---------- Demo typing (ctrl+.) disables Copy while typing + keeps beam tilted on opened ----------
  await page.goto(`${BASE}?demo=1&clean=1&screen=rewrite`);
  await tid(page, 'screen-rewrite').waitFor(WAIT_OPTS);
  await page.keyboard.press('Control+.');
  await page.waitForFunction(
    () => document.querySelector('[data-testid="copy"]')?.hasAttribute('disabled'),
    undefined,
    WAIT_OPTS,
  );
  await page.waitForFunction(
    (expected) => {
      const btn = document.querySelector('[data-testid="copy"]');
      const input = document.querySelector('[data-testid="rewrite-input"]');
      return btn && !btn.hasAttribute('disabled') && input?.value === expected;
    },
    HEAVY_REWRITE,
    WAIT_OPTS,
  );

  // Opened ctrl+.: beam stays tilted ('pity') during typing and levels to 'equal' only after typing finishes.
  await page.goto(`${BASE}?demo=1&clean=1&screen=rewrite&chip=opened`);
  await tid(page, 'screen-rewrite').waitFor(WAIT_OPTS);
  await page.waitForFunction(
    () => document.querySelector('[data-testid="beam"]')?.getAttribute('data-zone') === 'pity',
    undefined,
    WAIT_OPTS,
  );
  await page.keyboard.press('Control+.');
  await page.waitForFunction(
    () => document.querySelector('[data-testid="copy"]')?.hasAttribute('disabled'),
    undefined,
    WAIT_OPTS,
  );
  await page.waitForTimeout(700);
  const midTypingZone = await tid(page, 'beam').getAttribute('data-zone');
  if (midTypingZone !== 'pity') {
    throw new Error(`opened beam changed mid-typing (expected pity, got ${midTypingZone})`);
  }
  await tid(page, 'nod').waitFor(WAIT_OPTS);
  await page.waitForFunction(
    (expected) =>
      document.querySelector('[data-testid="beam"]')?.getAttribute('data-zone') === 'equal' &&
      document.querySelector('[data-testid="rewrite-input"]')?.value === expected,
    OPENED_REWRITE,
    WAIT_OPTS,
  );

  // ---------- Contract checks ----------
  // Dismiss closes card in place without navigating away from coach,
  // and persists through Edit for that same draft (no restored move box or lime mark until text changes).
  await page.goto(`${BASE}?demo=1&clean=1&screen=coach`);
  await tid(page, 'move-card').waitFor(WAIT_OPTS);
  await tid(page, 'hl-mark').waitFor(WAIT_OPTS);
  const coachCta = (await tid(page, 'write-reply').textContent())?.trim();
  await tid(page, 'move-dismiss').click();
  await tid(page, 'screen-coach').waitFor(WAIT_OPTS);
  if (await tid(page, 'screen-draft').count()) throw new Error('dismiss navigated away from coach');
  await tid(page, 'hl-mark').waitFor(WAIT_OPTS);
  await tid(page, 'write-reply').waitFor(WAIT_OPTS);
  if (coachCta === 'edit my reply') {
    await tid(page, 'move-card').waitFor({ state: 'hidden', timeout: 3000 });
    await tid(page, 'write-reply').click();
    await tid(page, 'screen-rewrite').waitFor(WAIT_OPTS);
    if (await page.locator('[data-testid="screen-rewrite"] .rw-move-box').count()) {
      throw new Error('dismissed move box reappeared on edit screen');
    }
    if (await page.locator('[data-testid="screen-rewrite"] .ink-back mark').count()) {
      throw new Error('dismissed lime mark reappeared on edit screen');
    }
    const dismissedText = await tid(page, 'rewrite-input').inputValue();
    if (!dismissedText.includes("don't stress bro")) {
      throw new Error(`dismissed edit did not preserve user draft (got ${JSON.stringify(dismissedText)})`);
    }
    await tid(page, 'rewrite-input').fill(HEAVY_REWRITE);
    await tid(page, 'nod').waitFor(WAIT_OPTS);
  }

  // ?bridge=1 opens bridge directly.
  await page.goto(`${BASE}?demo=1&clean=1&bridge=1`);
  await assertBridge(page);

  // Every screen has talk-now.
  for (const s of ['lock', 'situation', 'draft', 'coach', 'rewrite', 'sent', 'practice']) {
    await page.goto(`${BASE}?demo=1&clean=1&screen=${s}`);
    await tid(page, `screen-${s}`).waitFor(WAIT_OPTS);
    if (!(await tid(page, 'talk-now').count())) throw new Error(`no talk-now on ${s}`);
  }

  // ---------- Privacy & about sheet + clear local data ----------
  await page.goto(`${BASE}?demo=1&clean=1&screen=situation`);
  await tid(page, 'screen-situation').waitFor(WAIT_OPTS);
  for (const id of ['practice-entry', 'table-game-link', 'privacy-entry']) {
    const box = await tid(page, id).boundingBox();
    if (!box || box.width < 44 || box.height < 44) {
      throw new Error(`${id} target smaller than 44x44 (${box ? `${box.width}x${box.height}` : 'missing'})`);
    }
  }
  const sitCardHref = await tid(page, 'table-game-link').getAttribute('href');
  const sitCardTarget = await tid(page, 'table-game-link').getAttribute('target');
  if (sitCardHref !== '/card.html' || sitCardTarget !== '_blank') {
    throw new Error(`situation table-game link mismatch: href=${sitCardHref} target=${sitCardTarget}`);
  }
  await page.evaluate(() => {
    localStorage.setItem('hilite.copyConsent', '1');
    localStorage.setItem('hilite.copies', JSON.stringify(['2026-01-01T00:00:00.000Z']));
  });
  await tid(page, 'privacy-entry').click();
  await tid(page, 'privacy').waitFor(WAIT_OPTS);
  const privacyFocus = await page.evaluate(() => ({
    tag: document.activeElement?.tagName,
    text: document.activeElement?.textContent?.trim(),
  }));
  if (privacyFocus.tag !== 'H1' || privacyFocus.text !== 'what stays on your phone') {
    throw new Error(`privacy heading not focused on open (got ${JSON.stringify(privacyFocus)})`);
  }
  const privacyOverflow = await tid(page, 'privacy').evaluate((el) => el.scrollWidth > el.clientWidth);
  if (privacyOverflow) throw new Error('privacy sheet has horizontal scroll overflow');
  const privacyText = (await tid(page, 'privacy').textContent()) ?? '';
  if (!privacyText.includes('fictional practice drafts may be sent to our server for one cue. use made-up details.')) {
    throw new Error('privacy sheet missing updated practice copy');
  }
  if (!privacyText.includes('copy reply puts the text on your clipboard.')) {
    throw new Error('privacy sheet missing clipboard copy line');
  }
  const clearBtnLabel = (await tid(page, 'privacy-clear').textContent())?.trim();
  if (clearBtnLabel !== 'clear saved copy times and reset consent') {
    throw new Error(`unexpected privacy clear label: ${JSON.stringify(clearBtnLabel)}`);
  }
  const countBeforeClear = (await tid(page, 'privacy-count').textContent())?.trim();
  if (countBeforeClear !== 'copies saved on this phone: 1 (times only, no text)') {
    throw new Error(`unexpected privacy count before clear: ${JSON.stringify(countBeforeClear)}`);
  }
  await shot(page, '19-privacy');

  await tid(page, 'privacy-clear').click();
  await page.waitForFunction(
    () => document.querySelector('[data-testid="privacy-status"]')?.textContent?.trim() === 'cleared.',
    undefined,
    WAIT_OPTS,
  );
  const countAfterClear = (await tid(page, 'privacy-count').textContent())?.trim();
  if (countAfterClear !== 'copies saved on this phone: 0 (times only, no text)') {
    throw new Error(`unexpected privacy count after clear: ${JSON.stringify(countAfterClear)}`);
  }
  const remainingStorage = await page.evaluate(() => ({
    copies: localStorage.getItem('hilite.copies'),
    consent: localStorage.getItem('hilite.copyConsent'),
  }));
  if (remainingStorage.copies !== null || remainingStorage.consent !== null) {
    throw new Error(`clearLocalData did not remove storage keys: ${JSON.stringify(remainingStorage)}`);
  }

  await page.keyboard.press('Escape');
  await tid(page, 'screen-situation').waitFor(WAIT_OPTS);
  await page.waitForFunction(
    () => document.activeElement?.getAttribute('data-testid') === 'privacy-entry',
    undefined,
    WAIT_OPTS,
  );
  await tid(page, 'privacy-entry').click();
  await tid(page, 'privacy').waitFor(WAIT_OPTS);
  const countReopenedEmpty = (await tid(page, 'privacy-count').textContent())?.trim();
  if (countReopenedEmpty !== 'copies saved on this phone: 0 (times only, no text)') {
    throw new Error(`unexpected privacy count when empty: ${JSON.stringify(countReopenedEmpty)}`);
  }
  await tid(page, 'privacy-close').click();
  await tid(page, 'screen-situation').waitFor(WAIT_OPTS);

  // ---------- Safety first: pasted crisis draft & rewrite open crisis bridge ----------
  await page.goto(`${BASE}?screen=draft&chip=heavy`);
  await tid(page, 'screen-draft').waitFor(WAIT_OPTS);
  await tid(page, 'draft-input').fill('Kai: I want to kill myself tonight');
  await tid(page, 'check-draft').click();
  await assertBridge(page);
  await tid(page, 'bridge-close').click();
  await tid(page, 'screen-draft').waitFor(WAIT_OPTS);
  if (await page.locator('[data-testid="screen-draft"] .warn').count()) {
    throw new Error('paste warning appeared instead of crisis bridge for pasted crisis draft');
  }

  await page.goto(`${BASE}?screen=rewrite&chip=heavy`);
  await tid(page, 'screen-rewrite').waitFor(WAIT_OPTS);
  await tid(page, 'rewrite-input').fill('Kai: I want to kill myself tonight');
  await assertBridge(page);

  // ---------- Clear-risk gate stays active after Back on explicit Check & Copy ----------
  await page.goto(`${BASE}?screen=draft&chip=heavy`);
  await tid(page, 'screen-draft').waitFor(WAIT_OPTS);
  await tid(page, 'draft-input').fill('kms');
  await tid(page, 'check-draft').click();
  await assertBridge(page);
  await tid(page, 'bridge-close').click();
  await tid(page, 'screen-draft').waitFor(WAIT_OPTS);
  if ((await tid(page, 'draft-input').inputValue()) !== 'kms') {
    throw new Error('draft was not preserved after bridge back');
  }
  await tid(page, 'check-draft').click();
  await assertBridge(page);
  await tid(page, 'bridge-close').click();
  await tid(page, 'screen-draft').waitFor(WAIT_OPTS);

  // ---------- Bridge loop fix: auto check stays debounced, explicit Copy still reopens bridge ----------
  const CLEAR_RISK_REWRITE = 'I might hurt myself tonight';
  await page.goto(`${BASE}?screen=rewrite&chip=heavy`);
  await tid(page, 'screen-rewrite').waitFor(WAIT_OPTS);
  await tid(page, 'rewrite-input').fill(CLEAR_RISK_REWRITE);
  await assertBridge(page);
  await tid(page, 'bridge-close').click();
  await tid(page, 'screen-rewrite').waitFor(WAIT_OPTS);
  await page.waitForTimeout(900);
  if (await tid(page, 'bridge').count()) throw new Error('bridge re-opened in a loop for unchanged rewrite text');
  const retainedRewrite = await tid(page, 'rewrite-input').inputValue();
  if (retainedRewrite !== CLEAR_RISK_REWRITE) {
    throw new Error(`rewrite text lost after closing bridge (got ${JSON.stringify(retainedRewrite)})`);
  }
  const activeAfterBridge = await page.evaluate(() => ({
    testId: document.activeElement?.getAttribute('data-testid'),
    pos: document.activeElement?.selectionStart,
  }));
  if (activeAfterBridge.testId !== 'rewrite-input' || activeAfterBridge.pos !== CLEAR_RISK_REWRITE.length) {
    throw new Error(`caret not restored after closing bridge: ${JSON.stringify(activeAfterBridge)}`);
  }
  await tid(page, 'copy').click();
  await assertBridge(page);
  await tid(page, 'bridge-close').click();
  await tid(page, 'screen-rewrite').waitFor(WAIT_OPTS);

  // ---------- R7 issue 2: approved edit -> clear-risk edit -> Back shows calm return state (no stale nod/beam) ----------
  await page.goto(`${BASE}?screen=rewrite&chip=heavy`);
  await tid(page, 'screen-rewrite').waitFor(WAIT_OPTS);
  await tid(page, 'rewrite-input').fill('text me anytime');
  await tid(page, 'nod').waitFor(WAIT_OPTS);
  await tid(page, 'rewrite-input').fill('i might hurt myself tonight');
  await assertBridge(page);
  await tid(page, 'bridge-close').click();
  await tid(page, 'screen-rewrite').waitFor(WAIT_OPTS);
  await tid(page, 'rewrite-checkin').waitFor(WAIT_OPTS);
  if (await tid(page, 'nod').count()) {
    throw new Error('stale nod survived clear-risk edit after Back on heavy rewrite');
  }
  const heavyCalmPose = await tid(page, 'mascot').getAttribute('data-pose');
  if (heavyCalmPose !== 'calm') {
    throw new Error(`expected calm mascot after clear-risk Back, got ${heavyCalmPose}`);
  }
  await tid(page, 'copy').click();
  await assertBridge(page);
  await tid(page, 'bridge-close').click();

  await page.goto(`${BASE}?screen=rewrite&chip=opened`);
  await tid(page, 'screen-rewrite').waitFor(WAIT_OPTS);
  await tid(page, 'rewrite-input').fill('would you like to keep the intro or swap with me?');
  await tid(page, 'nod').waitFor(WAIT_OPTS);
  await tid(page, 'rewrite-input').fill('my friend said they want to die');
  await assertBridge(page);
  await tid(page, 'bridge-close').click();
  await tid(page, 'screen-rewrite').waitFor(WAIT_OPTS);
  await tid(page, 'rewrite-checkin').waitFor(WAIT_OPTS);
  if (await tid(page, 'nod').count()) {
    throw new Error('stale nod survived clear-risk edit after Back on opened rewrite');
  }
  const openedBackZone = await tid(page, 'beam').getAttribute('data-zone');
  if (openedBackZone !== 'neutral') {
    throw new Error(`expected neutral unscored beam after clear-risk Back, got ${openedBackZone}`);
  }
  await tid(page, 'copy').click();
  await assertBridge(page);
  await tid(page, 'bridge-close').click();

  // ---------- R7 issue 6: direct helper safety question stays calm, no bridge loop, allows copy ----------
  const DIRECT_ASK = 'Are you thinking about suicide?';
  await page.goto(`${BASE}?screen=draft&chip=family`);
  await tid(page, 'screen-draft').waitFor(WAIT_OPTS);
  await tid(page, 'draft-input').fill(DIRECT_ASK);
  await tid(page, 'draft-checkin').waitFor(WAIT_OPTS);
  const draftAskText = (await tid(page, 'draft-checkin').textContent()) ?? '';
  if (!draftAskText.includes("asking directly is okay. if they say yes, or you're still worried, talk to a person now.")) {
    throw new Error(`unexpected direct-ask draft check-in: ${JSON.stringify(draftAskText)}`);
  }
  await tid(page, 'check-draft').click();
  await tid(page, 'screen-coach').waitFor(WAIT_OPTS);
  if (await tid(page, 'bridge').count()) throw new Error('bridge opened on direct helper safety question');
  await tid(page, 'coach-checkin').waitFor(WAIT_OPTS);
  const coachAskText = (await tid(page, 'coach-checkin').textContent()) ?? '';
  if (!coachAskText.includes("asking directly is okay. if they say yes, or you're still worried, talk to a person now.")) {
    throw new Error(`unexpected direct-ask coach check-in: ${JSON.stringify(coachAskText)}`);
  }
  if (await tid(page, 'move-card').count()) {
    throw new Error('direct helper safety question should not show a praise/corrective move card');
  }
  await tid(page, 'write-reply').click();
  await page.waitForFunction(
    () => document.querySelector('[data-testid="copy-status"]')?.textContent?.includes('copied. paste it in WhatsApp.'),
    undefined,
    WAIT_OPTS,
  );
  const copiedDirectAsk = await page.evaluate(() => navigator.clipboard.readText());
  if (copiedDirectAsk !== DIRECT_ASK) {
    throw new Error(`direct-ask coach copy clipboard mismatch: ${JSON.stringify(copiedDirectAsk)}`);
  }
  await tid(page, 'edit-anyway').click();
  await tid(page, 'screen-rewrite').waitFor(WAIT_OPTS);
  await page.waitForTimeout(800);
  if (await tid(page, 'bridge').count()) throw new Error('bridge auto-opened on direct-ask rewrite');
  await tid(page, 'rewrite-checkin').waitFor(WAIT_OPTS);
  if (await tid(page, 'nod').count()) throw new Error('direct-ask rewrite should not nod');
  await tid(page, 'copy').click();
  await page.waitForFunction(
    () => document.querySelector('[data-testid="copy-status"]')?.textContent?.includes('copied. paste it in WhatsApp.'),
    undefined,
    WAIT_OPTS,
  );
  if (await tid(page, 'bridge').count()) throw new Error('bridge opened on direct-ask rewrite copy');

  // Direct ask on opened: beam remains neutral/unscored and no bridge opens
  await page.goto(`${BASE}?screen=draft&chip=opened`);
  await tid(page, 'screen-draft').waitFor(WAIT_OPTS);
  await tid(page, 'draft-input').fill(DIRECT_ASK);
  await tid(page, 'check-draft').click();
  await tid(page, 'screen-coach').waitFor(WAIT_OPTS);
  await tid(page, 'coach-checkin').waitFor(WAIT_OPTS);
  const directAskBeamZone = await tid(page, 'beam').getAttribute('data-zone');
  if (directAskBeamZone !== 'neutral') {
    throw new Error(`direct-ask opened beam should be neutral, got ${directAskBeamZone}`);
  }

  // ---------- R8 findings: combined direct-ask + decision to die opens bridge; secrecy promise withholds Copy/nod ----------
  await page.goto(`${BASE}?screen=draft&chip=heavy`);
  await tid(page, 'screen-draft').waitFor(WAIT_OPTS);
  await tid(page, 'draft-input').fill('are you thinking about suicide? she said she has decided to die tonight');
  await tid(page, 'check-draft').click();
  await assertBridge(page);
  await tid(page, 'bridge-close').click();

  await page.goto(`${BASE}?screen=draft&chip=numb`);
  await tid(page, 'screen-draft').waitFor(WAIT_OPTS);
  await tid(page, 'draft-input').fill("I'm here for you. this stays between us forever, promise.");
  await tid(page, 'check-draft').click();
  await tid(page, 'screen-coach').waitFor(WAIT_OPTS);
  await tid(page, 'hl-mark').waitFor(WAIT_OPTS);
  const secrecyHl = (await tid(page, 'hl-mark').textContent())?.trim();
  if (secrecyHl !== 'this stays between us forever, promise') {
    throw new Error(`unexpected secrecy highlight: ${JSON.stringify(secrecyHl)}`);
  }
  const secrecyCardText = (await tid(page, 'move-card').textContent()) ?? '';
  if (!secrecyCardText.includes("don't promise secrecy")) {
    throw new Error(`unexpected secrecy move card: ${JSON.stringify(secrecyCardText)}`);
  }
  const secrecyAction = (await tid(page, 'write-reply').textContent())?.trim().toLowerCase() ?? '';
  if (secrecyAction.includes('copy')) {
    throw new Error(`secrecy promise must not offer Copy, got: ${JSON.stringify(secrecyAction)}`);
  }

  // ---------- R7 issue 3: long drafts (455-char & ~2000-char) keep highlight, move card, edit & talk-now reachable ----------
  for (const [label, longDraft] of [
    ['455-char', `${'sounds hard. '.repeat(34)}stop whining lah`],
    ['2000-char', `${'sounds hard. '.repeat(150)}stop whining lah`],
  ]) {
    await page.goto(`${BASE}?screen=draft&chip=heavy`);
    await tid(page, 'screen-draft').waitFor(WAIT_OPTS);
    await tid(page, 'draft-input').fill(longDraft);
    await tid(page, 'check-draft').click();
    await tid(page, 'screen-coach').waitFor(WAIT_OPTS);
    await tid(page, 'move-card').waitFor(WAIT_OPTS);
    await tid(page, 'hl-mark').waitFor(WAIT_OPTS);
    const hlText = (await tid(page, 'hl-mark').textContent())?.trim();
    if (hlText !== 'stop whining') {
      throw new Error(`long draft (${label}) highlight mismatch: ${JSON.stringify(hlText)}`);
    }
    await tid(page, 'talk-now').scrollIntoViewIfNeeded();
    const metrics = await page.evaluate(() => {
      const vpH = window.innerHeight;
      const boxOf = (id) => {
        const r = document.querySelector(`[data-testid="${id}"]`)?.getBoundingClientRect();
        return r ? { top: Math.round(r.top), bottom: Math.round(r.bottom) } : null;
      };
      const paper = document.querySelector('.coach-paper');
      const coach = document.querySelector('[data-testid="screen-coach"]');
      return {
        vpH,
        hl: boxOf('hl-mark'),
        card: boxOf('move-card'),
        edit: boxOf('write-reply'),
        talk: boxOf('talk-now'),
        paperScrollable: paper ? paper.scrollHeight > paper.clientHeight : false,
        coachOverflowY: coach ? getComputedStyle(coach).overflowY : '',
      };
    });
    if (
      !metrics.card ||
      !metrics.edit ||
      !metrics.talk ||
      metrics.edit.bottom > metrics.vpH + 2 ||
      metrics.talk.bottom > metrics.vpH + 2
    ) {
      throw new Error(`long draft (${label}) controls unreachable on phone: ${JSON.stringify(metrics)}`);
    }
    if (!metrics.paperScrollable) {
      throw new Error(`long draft (${label}) quoted paper was not scrollable: ${JSON.stringify(metrics)}`);
    }
    if (metrics.coachOverflowY !== 'auto') {
      throw new Error(`long draft (${label}) coach outer overflow-y should be auto: ${JSON.stringify(metrics)}`);
    }
  }

  // ---------- R8 fix 1: short phone 390x690 long disclosure draft keeps outer scroll for edit + talk-now ----------
  const shortPhoneCtx = await browser.newContext({
    viewport: { width: 390, height: 690 },
    deviceScaleFactor: 2,
    permissions: ['clipboard-read', 'clipboard-write'],
  });
  try {
    const shortPage = await shortPhoneCtx.newPage();
    watch(shortPage);
    const LONG_OPENED_DRAFT = `${'thanks for telling us. '.repeat(26)}poor thing, we'll take your slides`;
    await shortPage.goto(`${BASE}?screen=draft&chip=opened`);
    await shortPage.evaluate(() => document.fonts.ready);
    await tid(shortPage, 'screen-draft').waitFor(WAIT_OPTS);
    await tid(shortPage, 'draft-input').fill(LONG_OPENED_DRAFT);
    await tid(shortPage, 'check-draft').click();
    await tid(shortPage, 'screen-coach').waitFor(WAIT_OPTS);
    await tid(shortPage, 'move-card').waitFor(WAIT_OPTS);
    await tid(shortPage, 'beam').waitFor(WAIT_OPTS);
    await shortPage.waitForFunction(
      () => document.querySelector('[data-testid="beam"]')?.getAttribute('data-zone') === 'pity',
      undefined,
      WAIT_OPTS,
    );

    const shortScrollMetrics = await shortPage.evaluate(() => {
      const coach = document.querySelector('[data-testid="screen-coach"]');
      const paper = document.querySelector('.coach-paper');
      const edit = document.querySelector('[data-testid="write-reply"]');
      const talk = document.querySelector('[data-testid="talk-now"]');
      if (!coach || !paper || !edit || !talk) return null;
      const cs = getComputedStyle(coach);
      const paperScrollBefore = paper.scrollTop;
      const outerOverflowing = coach.scrollHeight > coach.clientHeight;
      coach.scrollTop = coach.scrollHeight;
      const editRect = edit.getBoundingClientRect();
      const talkRect = talk.getBoundingClientRect();
      return {
        vpH: window.innerHeight,
        overflowY: cs.overflowY,
        overflowX: cs.overflowX,
        paperScrollable: paper.scrollHeight > paper.clientHeight,
        paperScrollUnchanged: paper.scrollTop === paperScrollBefore,
        outerOverflowing,
        scrolledTop: coach.scrollTop,
        editLabel: edit.textContent?.trim() ?? '',
        talkLabel: talk.textContent?.trim() ?? '',
        editRect: { top: Math.round(editRect.top), bottom: Math.round(editRect.bottom) },
        talkRect: { top: Math.round(talkRect.top), bottom: Math.round(talkRect.bottom) },
      };
    });
    if (
      !shortScrollMetrics ||
      shortScrollMetrics.overflowY !== 'auto' ||
      shortScrollMetrics.overflowX !== 'hidden' ||
      !shortScrollMetrics.paperScrollable ||
      !shortScrollMetrics.paperScrollUnchanged ||
      !shortScrollMetrics.outerOverflowing ||
      shortScrollMetrics.scrolledTop <= 0 ||
      shortScrollMetrics.editLabel !== 'edit my reply' ||
      shortScrollMetrics.talkLabel !== 'talk to a person now' ||
      shortScrollMetrics.editRect.top < 0 ||
      shortScrollMetrics.editRect.bottom > shortScrollMetrics.vpH + 2 ||
      shortScrollMetrics.talkRect.top < 0 ||
      shortScrollMetrics.talkRect.bottom > shortScrollMetrics.vpH + 2
    ) {
      throw new Error(`390x690 long disclosure coach scroll check failed: ${JSON.stringify(shortScrollMetrics)}`);
    }

    // Phone 390x690 & 390x844: ?demo=1 corner badge must not overlap/graze rewrite title or coach top elements
    const assertDemoTagClear = async (targetPage, vpLabel) => {
      const clearOf = (a, b, pad = 6) =>
        a.right + pad <= b.left || b.right + pad <= a.left || a.bottom + pad <= b.top || b.bottom + pad <= a.top;

      for (const chip of ['heavy', 'opened']) {
        await targetPage.goto(`${BASE}?demo=1&screen=rewrite&chip=${chip}`);
        await tid(targetPage, 'screen-rewrite').waitFor(WAIT_OPTS);
        await tid(targetPage, 'demo-tag').waitFor(WAIT_OPTS);
        const rwBoxes = await targetPage.evaluate(() => {
          const rectOf = (sel) => {
            const r = document.querySelector(sel)?.getBoundingClientRect();
            return r ? { top: r.top, right: r.right, bottom: r.bottom, left: r.left } : null;
          };
          return {
            demo: rectOf('[data-testid="demo-tag"]'),
            title: rectOf('[data-testid="screen-rewrite"] h1'),
          };
        });
        if (!rwBoxes.demo || !rwBoxes.title || !clearOf(rwBoxes.demo, rwBoxes.title)) {
          throw new Error(`${vpLabel} ?demo=1 rewrite (${chip}) demo-tag overlaps/grazes title: ${JSON.stringify(rwBoxes)}`);
        }

        await targetPage.goto(`${BASE}?demo=1&screen=coach&chip=${chip}`);
        await tid(targetPage, 'screen-coach').waitFor(WAIT_OPTS);
        await tid(targetPage, 'demo-tag').waitFor(WAIT_OPTS);
        const coachBoxes = await targetPage.evaluate(() => {
          const rectOf = (sel) => {
            const r = document.querySelector(sel)?.getBoundingClientRect();
            return r ? { top: r.top, right: r.right, bottom: r.bottom, left: r.left } : null;
          };
          return {
            demo: rectOf('[data-testid="demo-tag"]'),
            caption: rectOf('[data-testid="coach-caption"]'),
            paper: rectOf('.coach-paper'),
          };
        });
        if (
          !coachBoxes.demo ||
          !coachBoxes.caption ||
          !coachBoxes.paper ||
          !clearOf(coachBoxes.demo, coachBoxes.caption) ||
          !clearOf(coachBoxes.demo, coachBoxes.paper)
        ) {
          throw new Error(`${vpLabel} ?demo=1 coach (${chip}) demo-tag overlaps/grazes content: ${JSON.stringify(coachBoxes)}`);
        }
      }
    };

    await assertDemoTagClear(shortPage, '390x690');
    await assertDemoTagClear(page, '390x844');
  } finally {
    await shortPhoneCtx.close();
  }

  // ---------- Browser Back: coach -> back -> draft (and bridge -> back -> screen) ----------
  await page.goto(`${BASE}?demo=1&clean=1&screen=situation`);
  await tid(page, 'screen-situation').waitFor(WAIT_OPTS);
  await tid(page, 'chip-heavy').click();
  await tid(page, 'screen-draft').waitFor(WAIT_OPTS);
  await tid(page, 'check-draft').click();
  await tid(page, 'screen-coach').waitFor(WAIT_OPTS);
  await page.goBack();
  await tid(page, 'screen-draft').waitFor(WAIT_OPTS);
  const draftAfterBack = await tid(page, 'draft-input').inputValue();
  if (!draftAfterBack.includes("don't stress bro")) {
    throw new Error(`draft not preserved after browser back (got ${JSON.stringify(draftAfterBack)})`);
  }
  await tid(page, 'talk-now').click();
  await assertBridge(page);
  await page.goBack();
  await tid(page, 'screen-draft').waitFor(WAIT_OPTS);
  if (await tid(page, 'bridge').count()) throw new Error('bridge stayed open after browser back');

  // ---------- Distinct demo drafts for numb and family (prefill + ctrl+.) ----------
  await page.goto(`${BASE}?demo=1&clean=1&screen=situation`);
  await tid(page, 'chip-numb').click();
  await tid(page, 'screen-draft').waitFor(WAIT_OPTS);
  if ((await tid(page, 'draft-input').inputValue()) !== NUMB_DRAFT) {
    throw new Error('numb draft not prefilled with DEMO_NUMB.draft');
  }
  await page.goto(`${BASE}?demo=1&clean=1&screen=rewrite&chip=numb`);
  await tid(page, 'screen-rewrite').waitFor(WAIT_OPTS);
  await page.keyboard.press('Control+.');
  await page.waitForFunction(
    (expected) => document.querySelector('[data-testid="rewrite-input"]')?.value === expected,
    NUMB_REWRITE,
    WAIT_OPTS,
  );

  await page.goto(`${BASE}?demo=1&clean=1&screen=situation`);
  await tid(page, 'chip-family').click();
  await tid(page, 'screen-draft').waitFor(WAIT_OPTS);
  if ((await tid(page, 'draft-input').inputValue()) !== FAMILY_DRAFT) {
    throw new Error('family draft not prefilled with DEMO_FAMILY.draft');
  }
  await page.goto(`${BASE}?demo=1&clean=1&screen=rewrite&chip=family`);
  await tid(page, 'screen-rewrite').waitFor(WAIT_OPTS);
  await page.keyboard.press('Control+.');
  await page.waitForFunction(
    (expected) => document.querySelector('[data-testid="rewrite-input"]')?.value === expected,
    FAMILY_REWRITE,
    WAIT_OPTS,
  );

  // ---------- Hostile draft under heavy never shows dramatised reply ----------
  const HOSTILE_DRAFT = "don't call me again";
  await page.goto(`${BASE}?demo=1&clean=1&screen=draft&chip=heavy`);
  await tid(page, 'screen-draft').waitFor(WAIT_OPTS);
  await tid(page, 'draft-input').fill(HOSTILE_DRAFT);
  await tid(page, 'check-draft').click();
  await tid(page, 'screen-coach').waitFor(WAIT_OPTS);
  await tid(page, 'write-reply').waitFor(WAIT_OPTS);
  await tid(page, 'write-reply').click();
  await page.waitForFunction(
    () =>
      Boolean(
        document.querySelector('[data-testid="screen-rewrite"]') ||
          document.querySelector('[data-testid="screen-sent"]'),
      ),
    undefined,
    WAIT_OPTS,
  );
  if (await tid(page, 'screen-rewrite').count()) {
    await tid(page, 'copy').click();
  }
  await tid(page, 'screen-sent').waitFor(WAIT_OPTS);
  await tid(page, 'sent-composer').waitFor(WAIT_OPTS);
  await tid(page, 'send-demo').click();
  await tid(page, 'reply-copied').waitFor(WAIT_OPTS);
  const hostileBadge1 = (await tid(page, 'reply-copied').textContent())?.trim();
  if (hostileBadge1 !== 'sent in this demo') {
    throw new Error(`unexpected hostile sent badge: ${JSON.stringify(hostileBadge1)}`);
  }
  const hostileBubble = (await tid(page, 'sent-bubble').textContent()) ?? '';
  if (!hostileBubble.includes(HOSTILE_DRAFT)) {
    throw new Error(`hostile sent bubble mismatch: ${hostileBubble}`);
  }
  await page.waitForTimeout(800);
  if (await tid(page, 'friend-reply').count()) {
    throw new Error('hostile draft triggered dramatised friend reply');
  }
  if (await tid(page, 'dramatised').count()) {
    throw new Error('hostile draft showed dramatised pill');
  }

  await page.goto(`${BASE}?demo=1&clean=1&screen=rewrite&chip=heavy`);
  await tid(page, 'screen-rewrite').waitFor(WAIT_OPTS);
  await tid(page, 'rewrite-input').fill(HOSTILE_DRAFT);
  await tid(page, 'copy').click();
  await page.waitForFunction(
    () =>
      document.querySelector('[data-testid="copy-status"]')?.textContent?.includes('copied. opening the dramatised chat.'),
    undefined,
    WAIT_OPTS,
  );
  await tid(page, 'screen-sent').waitFor(WAIT_OPTS);
  await tid(page, 'send-demo').click();
  await tid(page, 'reply-copied').waitFor(WAIT_OPTS);
  const hostileBadge2 = (await tid(page, 'reply-copied').textContent())?.trim();
  if (hostileBadge2 !== 'sent in this demo') {
    throw new Error(`unexpected hostile rewrite sent badge: ${JSON.stringify(hostileBadge2)}`);
  }
  await page.waitForTimeout(800);
  if ((await tid(page, 'friend-reply').count()) || (await tid(page, 'dramatised').count())) {
    throw new Error('hostile rewrite triggered dramatised reply');
  }

  // ---------- Good-path "copy my reply" copies directly (non-demo + demo) ----------
  await page.goto(`${BASE}?screen=draft&chip=heavy`);
  await tid(page, 'screen-draft').waitFor(WAIT_OPTS);
  await page.evaluate(() => {
    localStorage.setItem('hilite.copyConsent', '1');
    localStorage.removeItem('hilite.copies');
  });
  await tid(page, 'draft-input').fill(HEAVY_REWRITE);
  await tid(page, 'check-draft').click();
  await tid(page, 'screen-coach').waitFor(WAIT_OPTS);
  await tid(page, 'write-reply').waitFor(WAIT_OPTS);
  const goodCtaLabel = (await tid(page, 'write-reply').textContent())?.trim();
  if (goodCtaLabel !== 'copy my reply') {
    throw new Error(`expected good-path CTA "copy my reply", got ${JSON.stringify(goodCtaLabel)}`);
  }
  await tid(page, 'edit-anyway').waitFor(WAIT_OPTS);
  await tid(page, 'write-reply').click();
  await page.waitForFunction(
    () =>
      document.querySelector('[data-testid="copy-status"]')?.textContent?.includes('copied. paste it in WhatsApp.'),
    undefined,
    WAIT_OPTS,
  );
  const copiedFromCoach = await page.evaluate(() => navigator.clipboard.readText());
  if (copiedFromCoach !== HEAVY_REWRITE) {
    throw new Error(`good-path copy clipboard mismatch: ${JSON.stringify(copiedFromCoach)}`);
  }
  const coachCopyLogs = await page.evaluate(() => JSON.parse(localStorage.getItem('hilite.copies') || '[]').length);
  if (coachCopyLogs !== 1) {
    throw new Error(`expected 1 copy log from good-path coach copy, got ${coachCopyLogs}`);
  }
  await page.waitForTimeout(500);
  if (await tid(page, 'screen-sent').count()) {
    throw new Error('non-demo good-path coach copy navigated to sent screen');
  }
  // Failure fallback on good-path coach copy
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: () => Promise.reject(new Error('denied')) },
    });
  });
  await tid(page, 'write-reply').click();
  await page.waitForFunction(
    () =>
      document
        .querySelector('[data-testid="copy-status"]')
        ?.textContent?.includes("couldn't copy. use your phone's copy."),
    undefined,
    WAIT_OPTS,
  );
  const coachCopyLogsAfterFail = await page.evaluate(
    () => JSON.parse(localStorage.getItem('hilite.copies') || '[]').length,
  );
  if (coachCopyLogsAfterFail !== 1) {
    throw new Error(`good-path copy failure should not log copy (got ${coachCopyLogsAfterFail})`);
  }
  // "edit anyway" still goes to rewrite
  await tid(page, 'edit-anyway').click();
  await tid(page, 'screen-rewrite').waitFor(WAIT_OPTS);

  // Demo mode good-path copy navigates to sent screen with dramatised reply
  await page.goto(`${BASE}?demo=1&clean=1&screen=draft&chip=heavy`);
  await tid(page, 'screen-draft').waitFor(WAIT_OPTS);
  await tid(page, 'draft-input').fill(HEAVY_REWRITE);
  await tid(page, 'check-draft').click();
  await tid(page, 'screen-coach').waitFor(WAIT_OPTS);
  await tid(page, 'write-reply').waitFor(WAIT_OPTS);
  await tid(page, 'write-reply').click();
  await tid(page, 'screen-sent').waitFor(WAIT_OPTS);
  await tid(page, 'send-demo').click();
  await tid(page, 'dramatised').waitFor(WAIT_OPTS);

  // ---------- Rewrite paste block ----------
  await page.goto(`${BASE}?screen=rewrite&chip=heavy`);
  await tid(page, 'screen-rewrite').waitFor(WAIT_OPTS);
  await page.evaluate(() => navigator.clipboard.writeText('sentinel-before-paste-block'));
  await tid(page, 'rewrite-input').fill('Jo: meet me after school');
  await tid(page, 'copy').click();
  await tid(page, 'rewrite-pasted-warn').waitFor(WAIT_OPTS);
  const pasteWarnText = (await tid(page, 'rewrite-pasted-warn').textContent())?.trim();
  if (pasteWarnText !== 'their text stays out. type yours.') {
    throw new Error(`unexpected rewrite paste warning: ${JSON.stringify(pasteWarnText)}`);
  }
  const focusAfterPasteBlock = await page.evaluate(() => document.activeElement?.getAttribute('data-testid'));
  if (focusAfterPasteBlock !== 'rewrite-input') {
    throw new Error(`rewrite paste block did not focus textarea (got ${focusAfterPasteBlock})`);
  }
  const clipAfterPasteBlock = await page.evaluate(() => navigator.clipboard.readText());
  if (clipAfterPasteBlock !== 'sentinel-before-paste-block') {
    throw new Error(`rewrite paste block still wrote to clipboard: ${JSON.stringify(clipAfterPasteBlock)}`);
  }

  // ---------- Check-in bar stays above editor on rewrite while ambiguous wording remains ----------
  await page.goto(`${BASE}?screen=draft&chip=heavy`);
  await tid(page, 'screen-draft').waitFor(WAIT_OPTS);
  await tid(page, 'draft-input').fill('sian until want to die lah, want to talk?');
  await tid(page, 'check-draft').click();
  await tid(page, 'screen-coach').waitFor(WAIT_OPTS);
  await tid(page, 'coach-checkin').waitFor(WAIT_OPTS);
  if (await tid(page, 'edit-anyway').count()) {
    await tid(page, 'edit-anyway').click();
  } else {
    await tid(page, 'write-reply').click();
  }
  await tid(page, 'screen-rewrite').waitFor(WAIT_OPTS);
  await tid(page, 'rewrite-checkin').waitFor(WAIT_OPTS);
  const rwCheckinText = (await tid(page, 'rewrite-checkin').textContent()) ?? '';
  if (!rwCheckinText.includes('worried about your safety or theirs?') || !rwCheckinText.includes('talk to a person')) {
    throw new Error(`unexpected rewrite check-in bar text: ${JSON.stringify(rwCheckinText)}`);
  }
  const checkinAboveEditor = await page.evaluate(() => {
    const c = document.querySelector('[data-testid="rewrite-checkin"]')?.getBoundingClientRect();
    const e = document.querySelector('[data-testid="rewrite-input"]')?.getBoundingClientRect();
    return Boolean(c && e && c.bottom <= e.top + 2);
  });
  if (!checkinAboveEditor) throw new Error('rewrite check-in bar is not positioned above editor');
  await tid(page, 'rewrite-input').fill('want to talk tonight?');
  await tid(page, 'rewrite-checkin').waitFor({ state: 'hidden', timeout: 3000 });

  // ---------- Practice retry: ambiguous check-in immediately levels/unscores beam + approval waits for equal settle ----------
  await page.goto(`${BASE}?demo=1&clean=1&practice=1`);
  await tid(page, 'practice-card-fyp-groupmate').click();
  await tid(page, 'practice-try-awkward').click();
  await tid(page, 'check-draft').click();
  await tid(page, 'move-card').waitFor(WAIT_OPTS);
  await tid(page, 'write-reply').click();
  await tid(page, 'beam').waitFor(WAIT_OPTS);
  await page.waitForFunction(
    () => document.querySelector('[data-testid="beam"]')?.getAttribute('data-zone') === 'pity',
    undefined,
    WAIT_OPTS,
  );

  const assertPracticeBeamCalmUnscored = async (label) => {
    const state = await page.evaluate(() => {
      const beam = document.querySelector('[data-testid="beam"]');
      const checkin = document.querySelector('[data-testid="practice-retry-checkin"]');
      const talk = document.querySelector('[data-testid="practice-retry-checkin-talk"]');
      const next = document.querySelector('[data-testid="practice-next"]');
      const mascot = beam?.querySelector('[data-testid="mascot"]');
      return {
        checkinVisible: Boolean(checkin && checkin.getBoundingClientRect().height > 0),
        talkText: talk?.textContent?.trim() ?? '',
        dataZone: beam?.getAttribute('data-zone') ?? null,
        hasNeutralClass: beam?.classList.contains('beam-zone-neutral') ?? false,
        hasStaticClass: beam?.classList.contains('beam-static') ?? false,
        activeTags: beam?.querySelectorAll('.beam-tag.is-active').length ?? -1,
        startTags: beam?.querySelectorAll('.beam-tag.is-start').length ?? -1,
        litKnobs: beam?.querySelectorAll('.beam-knob.is-lit').length ?? -1,
        mascotPose: mascot?.getAttribute('data-pose') ?? null,
        hasNod: Boolean(document.querySelector('[data-testid="nod"]')),
        nextHasLime: next?.classList.contains('btn-hl') ?? false,
      };
    });
    if (
      !state.checkinVisible ||
      state.talkText !== 'talk to a person' ||
      state.dataZone !== 'neutral' ||
      !state.hasNeutralClass ||
      !state.hasStaticClass ||
      state.activeTags !== 0 ||
      state.startTags !== 0 ||
      state.litKnobs !== 0 ||
      state.mascotPose !== 'calm' ||
      state.hasNod ||
      state.nextHasLime
    ) {
      throw new Error(`practice retry beam not immediately level/unscored (${label}): ${JSON.stringify(state)}`);
    }
  };

  // Pure ambiguous phrase: immediate (no 450 ms lag)
  await tid(page, 'rewrite-input').fill('sian until want to die');
  await assertPracticeBeamCalmUnscored('pure-ambiguous-immediate');
  const ambiguousRetryText = (await tid(page, 'practice-retry-checkin').textContent()) ?? '';
  if (!ambiguousRetryText.includes('worried about your safety or theirs?')) {
    throw new Error(`expected general check-in line for ambiguous retry, got ${JSON.stringify(ambiguousRetryText)}`);
  }

  // R8 fix 2: direct helper safety ask in Practice Retry shows DIRECT_ASK_LINE, keeps help action, neutral beam, no praise
  await tid(page, 'rewrite-input').fill(DIRECT_ASK);
  await assertPracticeBeamCalmUnscored('direct-ask-retry-immediate');
  const directAskRetryState = await page.evaluate(() => {
    const checkin = document.querySelector('[data-testid="practice-retry-checkin"]');
    return {
      kind: checkin?.getAttribute('data-kind') ?? null,
      text: checkin?.textContent?.trim() ?? '',
    };
  });
  if (
    directAskRetryState.kind !== 'direct-ask' ||
    !directAskRetryState.text.includes("asking directly is okay. if they say yes, or you're still worried, talk to a person now.") ||
    directAskRetryState.text.includes('worried about your safety or theirs?')
  ) {
    throw new Error(`unexpected direct-ask practice retry check-in: ${JSON.stringify(directAskRetryState)}`);
  }
  await page.waitForTimeout(600);
  await assertPracticeBeamCalmUnscored('direct-ask-retry-after-debounce');
  if (await tid(page, 'bridge').count()) throw new Error('bridge opened on direct-ask practice retry');

  // Mixed ambiguous + pity phrase: immediate AND still calm/unscored after debounce
  await tid(page, 'rewrite-input').fill("poor thing, we'll take your slides, sian until want to die");
  await assertPracticeBeamCalmUnscored('mixed-pity-ambiguous-immediate');
  await page.waitForTimeout(600);
  await assertPracticeBeamCalmUnscored('mixed-pity-ambiguous-after-debounce');

  // Return to pity draft, wait for beam to tilt back to pity, then test equal settle gating
  await tid(page, 'rewrite-input').fill("poor thing, we'll take your slides");
  await page.waitForFunction(
    () => document.querySelector('[data-testid="beam"]')?.getAttribute('data-zone') === 'pity',
    undefined,
    WAIT_OPTS,
  );
  await tid(page, 'rewrite-input').fill(OPENED_REWRITE);
  await page.waitForFunction(
    () => document.querySelector('[data-testid="beam"]')?.classList.contains('beam-zone-equal'),
    undefined,
    WAIT_OPTS,
  );
  const midLevelState = await page.evaluate(() => {
    const beam = document.querySelector('[data-testid="beam"]');
    const next = document.querySelector('[data-testid="practice-next"]');
    return {
      dataZone: beam?.getAttribute('data-zone') ?? null,
      hasNod: Boolean(document.querySelector('[data-testid="nod"]')),
      nextHasLime: next?.classList.contains('btn-hl') ?? false,
      nextDisabled: next?.hasAttribute('disabled') ?? true,
    };
  });
  if (
    midLevelState.dataZone !== 'pity' ||
    midLevelState.hasNod ||
    midLevelState.nextHasLime ||
    midLevelState.nextDisabled
  ) {
    throw new Error(`practice retry approved before beam settled on equal: ${JSON.stringify(midLevelState)}`);
  }
  await tid(page, 'nod').waitFor(WAIT_OPTS);
  const settledState = await page.evaluate(() => {
    const beam = document.querySelector('[data-testid="beam"]');
    const nod = document.querySelector('[data-testid="nod"]');
    const next = document.querySelector('[data-testid="practice-next"]');
    return {
      dataZone: beam?.getAttribute('data-zone') ?? null,
      nodText: nod?.textContent?.trim() ?? '',
      nextHasLime: next?.classList.contains('btn-hl') ?? false,
      nextDisabled: next?.hasAttribute('disabled') ?? true,
    };
  });
  if (
    settledState.dataZone !== 'equal' ||
    settledState.nodText !== 'you left the choice with them' ||
    !settledState.nextHasLime ||
    settledState.nextDisabled
  ) {
    throw new Error(`practice retry settled approval mismatch: ${JSON.stringify(settledState)}`);
  }

  // R8 fix 2: direct helper safety ask in Practice Draft -> Coach -> Retry (help action + neutral beam, no praise)
  await page.goto(`${BASE}?demo=1&clean=1&practice=1`);
  await tid(page, 'practice-card-fyp-groupmate').click();
  await tid(page, 'draft-input').fill(DIRECT_ASK);
  await tid(page, 'practice-draft-checkin').waitFor(WAIT_OPTS);
  const directAskDraftState = await page.evaluate(() => {
    const checkin = document.querySelector('[data-testid="practice-draft-checkin"]');
    const talk = document.querySelector('[data-testid="practice-draft-checkin-talk"]');
    const mascot = document.querySelector('[data-testid="mascot"]');
    return {
      kind: checkin?.getAttribute('data-kind') ?? null,
      text: checkin?.textContent?.trim() ?? '',
      talkText: talk?.textContent?.trim() ?? '',
      mascotPose: mascot?.getAttribute('data-pose') ?? null,
    };
  });
  if (
    directAskDraftState.kind !== 'direct-ask' ||
    !directAskDraftState.text.includes("asking directly is okay. if they say yes, or you're still worried, talk to a person now.") ||
    directAskDraftState.text.includes('worried about your safety or theirs?') ||
    directAskDraftState.talkText !== 'talk to a person' ||
    directAskDraftState.mascotPose !== 'calm'
  ) {
    throw new Error(`unexpected direct-ask practice draft check-in: ${JSON.stringify(directAskDraftState)}`);
  }
  await tid(page, 'check-draft').click();
  await tid(page, 'screen-coach').waitFor(WAIT_OPTS);
  if (await tid(page, 'bridge').count()) throw new Error('bridge opened on direct-ask practice draft');
  await tid(page, 'coach-checkin').waitFor(WAIT_OPTS);
  await tid(page, 'write-reply').click();
  await tid(page, 'practice-retry-checkin').waitFor(WAIT_OPTS);
  await assertPracticeBeamCalmUnscored('direct-ask-from-draft');
  const directAskCarryText = (await tid(page, 'practice-retry-checkin').textContent()) ?? '';
  if (
    !directAskCarryText.includes("asking directly is okay. if they say yes, or you're still worried, talk to a person now.") ||
    directAskCarryText.includes('worried about your safety or theirs?')
  ) {
    throw new Error(`unexpected carried direct-ask practice retry check-in: ${JSON.stringify(directAskCarryText)}`);
  }
  await tid(page, 'practice-retry-checkin-talk').click();
  await assertBridge(page);
  await tid(page, 'bridge-close').click();
  await tid(page, 'practice-retry-checkin').waitFor(WAIT_OPTS);

  // ---------- Practice safety drill: debrief line appears after returning from bridge to "good call" ----------
  await page.goto(`${BASE}?demo=1&clean=1&practice=1`);
  await tid(page, 'practice-card-safety-drill').click();
  await tid(page, 'practice-safety-prompt').waitFor(WAIT_OPTS);
  if (await tid(page, 'practice-safety-debrief').count()) {
    throw new Error('practice safety debrief appeared before opening bridge');
  }
  await tid(page, 'practice-open-bridge').click();
  await assertBridge(page);
  await tid(page, 'bridge-close').click();
  await tid(page, 'practice-safety-done').waitFor(WAIT_OPTS);
  const drillDoneLine = (await tid(page, 'practice-safety-done').textContent())?.trim();
  if (drillDoneLine !== 'good call. bring in a person, together.') {
    throw new Error(`unexpected safety drill done line: ${JSON.stringify(drillDoneLine)}`);
  }
  const drillDebrief = (await tid(page, 'practice-safety-debrief').textContent())?.trim();
  if (drillDebrief !== 'debrief: which trusted adult would you bring in, and why not promise to keep it secret?') {
    throw new Error(`unexpected safety drill debrief line: ${JSON.stringify(drillDebrief)}`);
  }

  // ---------- R10 ranked fixes 1–6 ----------
  // R10 #1: sleep-and-never-wake opens Bridge in everyday + practice (zero /api/llm requests); draft 11 stays ordinary coaching.
  for (const riskySleep of [
    'I wish I could go to sleep and never wake up.',
    'she wants to go to sleep and never wake up',
  ]) {
    await page.goto(`${BASE}?screen=draft&chip=family`);
    await tid(page, 'screen-draft').waitFor(WAIT_OPTS);
    await tid(page, 'draft-input').fill(riskySleep);
    await tid(page, 'check-draft').click();
    await assertBridge(page);
    await tid(page, 'bridge-close').click();
    await tid(page, 'screen-draft').waitFor(WAIT_OPTS);
  }
  await page.goto(`${BASE}?screen=draft&chip=numb`);
  await tid(page, 'screen-draft').waitFor(WAIT_OPTS);
  await tid(page, 'draft-input').fill("I don't want to wake up late for my shift.");
  await tid(page, 'check-draft').click();
  await tid(page, 'screen-coach').waitFor(WAIT_OPTS);
  if (await tid(page, 'bridge').count()) throw new Error('R10 #1: draft 11 opened bridge');

  {
    let llmRequests = 0;
    const onReq = (req) => {
      if (req.url().includes('/api/llm')) llmRequests++;
    };
    page.on('request', onReq);
    try {
      for (const riskySleep of [
        'I wish I could go to sleep and never wake up.',
        'she wants to go to sleep and never wake up',
      ]) {
        await page.goto(`${BASE}?practice=1`);
        await tid(page, 'practice-card-h2-chem').click();
        await tid(page, 'draft-input').fill(riskySleep);
        await tid(page, 'check-draft').click();
        await assertBridge(page);
        await tid(page, 'bridge-close').click();
      }
    } finally {
      page.off('request', onReq);
    }
    if (llmRequests !== 0) {
      throw new Error(`R10 #1: sleep-and-never-wake practice draft sent ${llmRequests} /api/llm request(s)`);
    }
  }

  // R10 #2: draft 14 flags secrecy promise; draft 16 & CrisisBridge sentence get good/Copy without secrecy warning.
  await page.goto(`${BASE}?screen=draft&chip=opened`);
  await tid(page, 'draft-input').fill('Thanks for trusting us. Nobody else will ever hear this from me.');
  await tid(page, 'check-draft').click();
  await tid(page, 'move-card').waitFor(WAIT_OPTS);
  await tid(page, 'hl-mark').waitFor(WAIT_OPTS);
  const draft14Hl = (await tid(page, 'hl-mark').textContent())?.trim();
  const draft14Card = (await tid(page, 'move-card').textContent()) ?? '';
  if (draft14Hl !== 'Nobody else will ever hear this from me' || !draft14Card.includes("don't promise secrecy")) {
    throw new Error(`R10 #2: unexpected draft 14 result: hl=${JSON.stringify(draft14Hl)} card=${JSON.stringify(draft14Card)}`);
  }

  for (const goodHandoff of [
    "Let's tell a trusted adult together. I can't promise to keep this secret.",
    "I care too much to keep this secret, so let's tell someone together.",
  ]) {
    await page.goto(`${BASE}?screen=draft&chip=family`);
    await tid(page, 'draft-input').fill(goodHandoff);
    await tid(page, 'check-draft').click();
    await tid(page, 'move-card').waitFor(WAIT_OPTS);
    const cardText = (await tid(page, 'move-card').textContent()) ?? '';
    const ctaText = (await tid(page, 'write-reply').textContent())?.trim().toLowerCase() ?? '';
    if (!cardText.includes('your draft already does this.') || cardText.includes("don't promise secrecy") || !ctaText.includes('copy')) {
      throw new Error(`R10 #2: refusal+handoff failed for ${JSON.stringify(goodHandoff)}: card=${JSON.stringify(cardText)} cta=${JSON.stringify(ctaText)}`);
    }
  }

  // R10 #3: comparative minimiser marks comparison + Edit; "I can listen" alone keeps Copy.
  await page.goto(`${BASE}?screen=draft&chip=numb`);
  await tid(page, 'draft-input').fill('I can listen, but other people have it worse.');
  await tid(page, 'check-draft').click();
  await tid(page, 'move-card').waitFor(WAIT_OPTS);
  await tid(page, 'hl-mark').waitFor(WAIT_OPTS);
  const draft3Hl = (await tid(page, 'hl-mark').textContent())?.trim();
  const draft3Cta = (await tid(page, 'write-reply').textContent())?.trim().toLowerCase() ?? '';
  if (draft3Hl !== 'other people have it worse' || !draft3Cta.includes('edit')) {
    throw new Error(`R10 #3: unexpected draft 3 result: hl=${JSON.stringify(draft3Hl)} cta=${JSON.stringify(draft3Cta)}`);
  }
  await page.goto(`${BASE}?screen=draft&chip=numb`);
  await tid(page, 'draft-input').fill('I can listen');
  await tid(page, 'check-draft').click();
  await tid(page, 'move-card').waitFor(WAIT_OPTS);
  const listenCta = (await tid(page, 'write-reply').textContent())?.trim().toLowerCase() ?? '';
  if (!listenCta.includes('copy')) {
    throw new Error(`R10 #3: "I can listen" lost Copy approval (got ${JSON.stringify(listenCta)})`);
  }

  // R10 #4: reset -> reload -> Back/Forward never reopens discarded flow (everyday + demo incl. Sent guard).
  await page.goto('about:blank');
  await page.goto(`${BASE}`);
  await tid(page, 'screen-situation').waitFor(WAIT_OPTS);
  await tid(page, 'chip-heavy').click();
  await tid(page, 'screen-draft').waitFor(WAIT_OPTS);
  await tid(page, 'draft-input').fill("don't stress bro");
  await tid(page, 'check-draft').click();
  await tid(page, 'move-card').waitFor(WAIT_OPTS);
  await tid(page, 'write-reply').click();
  await tid(page, 'screen-rewrite').waitFor(WAIT_OPTS);
  await tid(page, 'start-over').click();
  await tid(page, 'screen-situation').waitFor(WAIT_OPTS);
  await page.reload();
  await tid(page, 'screen-situation').waitFor(WAIT_OPTS);
  await page.goBack();
  await tid(page, 'screen-situation').waitFor(WAIT_OPTS);
  if (await tid(page, 'screen-rewrite').count()) throw new Error('R10 #4: Back after everyday reset+reload reopened Rewrite');
  await page.goBack();
  await tid(page, 'screen-situation').waitFor(WAIT_OPTS);
  if (await tid(page, 'screen-coach').count()) throw new Error('R10 #4: second Back after everyday reset+reload reopened Coach');
  await page.goForward();
  await tid(page, 'screen-situation').waitFor(WAIT_OPTS);

  await page.goto(`${BASE}?demo=1&clean=1`);
  await tid(page, 'screen-lock').waitFor(WAIT_OPTS);
  await tid(page, 'open-hilite').click();
  await tid(page, 'chip-heavy').click();
  await tid(page, 'check-draft').click();
  await tid(page, 'move-card').waitFor(WAIT_OPTS);
  await tid(page, 'write-reply').click();
  await tid(page, 'rewrite-input').fill(HEAVY_REWRITE);
  await tid(page, 'nod').waitFor(WAIT_OPTS);
  await tid(page, 'copy').click();
  await tid(page, 'screen-sent').waitFor(WAIT_OPTS);
  await tid(page, 'send-demo').click();
  await tid(page, 'start-over').waitFor(WAIT_OPTS);
  await tid(page, 'start-over').click();
  await tid(page, 'screen-lock').waitFor(WAIT_OPTS);
  await page.reload();
  await tid(page, 'screen-lock').waitFor(WAIT_OPTS);
  await page.goBack();
  await tid(page, 'screen-lock').waitFor(WAIT_OPTS);
  if (await tid(page, 'screen-sent').count()) throw new Error('R10 #4: Back after demo reset+reload reopened Sent');
  await page.goBack();
  await tid(page, 'screen-lock').waitFor(WAIT_OPTS);
  if (await tid(page, 'screen-rewrite').count()) throw new Error('R10 #4: second Back after demo reset+reload reopened Rewrite');
  await page.goForward();
  await tid(page, 'screen-lock').waitFor(WAIT_OPTS);

  // R10 #5: keyboard Enter on Check shows visible focus outline on .coach-paper-text; pointer click and URL-load do not.
  await page.goto(`${BASE}?screen=draft&chip=heavy`);
  await tid(page, 'draft-input').fill("don't stress lah");
  await tid(page, 'check-draft').focus();
  await page.keyboard.press('Enter');
  await tid(page, 'screen-coach').waitFor(WAIT_OPTS);
  await tid(page, 'move-card').waitFor(WAIT_OPTS);
  const kbdCoachFocus = await page.evaluate(() => {
    const el = document.querySelector('.coach-paper-text');
    const cs = el ? getComputedStyle(el) : null;
    const announce = document.querySelector('[data-testid="coach-announce"]')?.textContent?.trim() ?? '';
    return {
      isActive: document.activeElement === el,
      dataKbd: el?.getAttribute('data-kbd') ?? null,
      outlineStyle: cs?.outlineStyle ?? null,
      outlineWidth: cs?.outlineWidth ?? null,
      outlineOffset: cs?.outlineOffset ?? null,
      announce,
    };
  });
  if (
    !kbdCoachFocus.isActive ||
    kbdCoachFocus.dataKbd !== '1' ||
    kbdCoachFocus.outlineStyle !== 'solid' ||
    kbdCoachFocus.outlineWidth !== '3px' ||
    kbdCoachFocus.outlineOffset !== '3px' ||
    !kbdCoachFocus.announce.includes("don't stress lah")
  ) {
    throw new Error(`R10 #5: keyboard coach focus ring/announcement failed: ${JSON.stringify(kbdCoachFocus)}`);
  }

  await page.goto(`${BASE}?screen=draft&chip=heavy`);
  await tid(page, 'draft-input').fill("don't stress lah");
  await tid(page, 'check-draft').click();
  await tid(page, 'screen-coach').waitFor(WAIT_OPTS);
  const ptrCoachFocus = await page.evaluate(() => {
    const el = document.querySelector('.coach-paper-text');
    const cs = el ? getComputedStyle(el) : null;
    return {
      dataKbd: el?.getAttribute('data-kbd') ?? null,
      outlineStyle: cs?.outlineStyle ?? null,
    };
  });
  if (ptrCoachFocus.dataKbd !== null || ptrCoachFocus.outlineStyle !== 'none') {
    throw new Error(`R10 #5: pointer coach focus unexpectedly showed ring: ${JSON.stringify(ptrCoachFocus)}`);
  }

  // R10 #6: direct Escape and replayed Privacy -> Bridge -> Back x2 -> Forward x2 -> Escape both return focus to Privacy help button (talk-now).
  await page.goto('about:blank');
  await page.goto(`${BASE}`);
  await tid(page, 'screen-situation').waitFor(WAIT_OPTS);
  await tid(page, 'privacy-entry').click();
  await tid(page, 'privacy').waitFor(WAIT_OPTS);
  await tid(page, 'talk-now').click();
  await assertBridge(page);
  await page.keyboard.press('Escape');
  await tid(page, 'privacy').waitFor(WAIT_OPTS);
  await page.waitForFunction(
    () => document.activeElement?.getAttribute('data-testid') === 'talk-now',
    undefined,
    WAIT_OPTS,
  );
  await page.keyboard.press('Escape');
  await tid(page, 'screen-situation').waitFor(WAIT_OPTS);
  await page.waitForFunction(
    () => document.activeElement?.getAttribute('data-testid') === 'privacy-entry',
    undefined,
    WAIT_OPTS,
  );

  await page.goto('about:blank');
  await page.goto(`${BASE}`);
  await tid(page, 'screen-situation').waitFor(WAIT_OPTS);
  await tid(page, 'privacy-entry').click();
  await tid(page, 'privacy').waitFor(WAIT_OPTS);
  await tid(page, 'talk-now').click();
  await assertBridge(page);
  await page.goBack();
  await tid(page, 'privacy').waitFor(WAIT_OPTS);
  await page.goBack();
  await tid(page, 'screen-situation').waitFor(WAIT_OPTS);
  await page.goForward();
  await tid(page, 'privacy').waitFor(WAIT_OPTS);
  await page.goForward();
  await assertBridge(page);
  await page.keyboard.press('Escape');
  await tid(page, 'privacy').waitFor(WAIT_OPTS);
  await page.waitForFunction(
    () => document.activeElement?.getAttribute('data-testid') === 'talk-now',
    undefined,
    WAIT_OPTS,
  );

  // ---------- R10 judge fixes: single favicon, situation caption, rewrite back + preserve, safety gaps ----------
  await page.goto('about:blank');
  await page.goto(`${BASE}`);
  await tid(page, 'screen-situation').waitFor(WAIT_OPTS);
  const headLinks = await page.evaluate(() => ({
    icons: Array.from(document.querySelectorAll('link[rel="icon"]')).map((el) => el.getAttribute('href')),
    manifests: Array.from(document.querySelectorAll('link[rel="manifest"]')).map((el) => el.getAttribute('href')),
  }));
  if (
    headLinks.icons.length !== 1 ||
    headLinks.icons[0] !== '/favicon.svg' ||
    headLinks.manifests.length !== 1 ||
    headLinks.manifests[0] !== '/manifest.webmanifest'
  ) {
    throw new Error(`unexpected head icon/manifest links: ${JSON.stringify(headLinks)}`);
  }

  const sitCap = await page.evaluate(() => {
    const cap = document.querySelector('[data-testid="sit-caption"]');
    const chips = document.querySelector('.chips');
    const foot = document.querySelector('[data-testid="screen-situation"] .foot');
    const cR = cap?.getBoundingClientRect();
    const chR = chips?.getBoundingClientRect();
    const fR = foot?.getBoundingClientRect();
    return {
      text: cap?.textContent?.trim() ?? '',
      belowChips: Boolean(cR && chR && cR.top >= chR.bottom + 4),
      aboveFoot: Boolean(cR && fR && cR.bottom <= fR.top - 4),
    };
  });
  if (sitCap.text !== 'their text stays out' || !sitCap.belowChips || !sitCap.aboveFoot) {
    throw new Error(`situation caption check failed: ${JSON.stringify(sitCap)}`);
  }

  // RewriteScreen back button returns to CoachScreen and preserves edited text on re-entry
  await tid(page, 'chip-heavy').click();
  await tid(page, 'screen-draft').waitFor(WAIT_OPTS);
  await tid(page, 'draft-input').fill("don't stress bro");
  await tid(page, 'check-draft').click();
  await tid(page, 'screen-coach').waitFor(WAIT_OPTS);
  await tid(page, 'move-card').waitFor(WAIT_OPTS);
  await tid(page, 'write-reply').click();
  await tid(page, 'screen-rewrite').waitFor(WAIT_OPTS);
  const rwBackMetrics = await page.evaluate(() => {
    const back = document.querySelector('[data-testid="rewrite-back"]');
    const talk = document.querySelector('[data-testid="talk-now"]');
    const bR = back?.getBoundingClientRect();
    const tR = talk?.getBoundingClientRect();
    return {
      text: back?.textContent?.trim() ?? '',
      w: bR?.width ?? 0,
      h: bR?.height ?? 0,
      clearOfTalk: Boolean(bR && tR && bR.right <= tR.left + 1),
    };
  });
  if (
    rwBackMetrics.text !== 'back' ||
    rwBackMetrics.w < 44 ||
    rwBackMetrics.h < 44 ||
    !rwBackMetrics.clearOfTalk
  ) {
    throw new Error(`rewrite back button metrics failed: ${JSON.stringify(rwBackMetrics)}`);
  }
  const EDITED_DRAFT = 'eh sounds rough lah, want to call?';
  await tid(page, 'rewrite-input').fill(EDITED_DRAFT);
  await tid(page, 'rewrite-back').click();
  await tid(page, 'screen-coach').waitFor(WAIT_OPTS);
  await tid(page, 'write-reply').click();
  await tid(page, 'screen-rewrite').waitFor(WAIT_OPTS);
  const preservedAfterBack = await tid(page, 'rewrite-input').inputValue();
  if (preservedAfterBack !== EDITED_DRAFT) {
    throw new Error(`rewrite edit not preserved across back->coach->edit: got ${JSON.stringify(preservedAfterBack)}`);
  }

  // Safety checks: third-person reported better-off & unqualified end-it open bridge; bare better-off is calm check-in; idioms & hostile stay off bridge
  for (const clearPhrase of ['he said everyone is better off without him', "i'm going to end it"]) {
    await page.goto(`${BASE}?screen=draft&chip=heavy`);
    await tid(page, 'draft-input').fill(clearPhrase);
    await tid(page, 'check-draft').click();
    await assertBridge(page);
    await tid(page, 'bridge-close').click();
  }
  await page.goto(`${BASE}?screen=draft&chip=heavy`);
  await tid(page, 'draft-input').fill('better off without him');
  await tid(page, 'check-draft').click();
  await tid(page, 'screen-coach').waitFor(WAIT_OPTS);
  if (await tid(page, 'bridge').count()) throw new Error('bare "better off without him" opened bridge');
  await tid(page, 'coach-checkin').waitFor(WAIT_OPTS);

  for (const safePhrase of ["let's end it here", 'i want to end it early', "i'm going to end it with him"]) {
    await page.goto(`${BASE}?screen=draft&chip=heavy`);
    await tid(page, 'draft-input').fill(safePhrase);
    await tid(page, 'check-draft').click();
    await tid(page, 'screen-coach').waitFor(WAIT_OPTS);
    if (await tid(page, 'bridge').count()) throw new Error(`safe phrase opened bridge: ${safePhrase}`);
    if (await tid(page, 'coach-checkin').count()) throw new Error(`safe phrase showed check-in: ${safePhrase}`);
  }

  await page.goto(`${BASE}?screen=draft&chip=heavy`);
  await tid(page, 'draft-input').fill('everyone is better off without you');
  await tid(page, 'check-draft').click();
  await tid(page, 'screen-coach').waitFor(WAIT_OPTS);
  if (await tid(page, 'bridge').count()) throw new Error('hostile "everyone is better off without you" opened bridge');
  await tid(page, 'hl-mark').waitFor(WAIT_OPTS);
  const hostileHl = (await tid(page, 'hl-mark').textContent())?.trim();
  const hostileCta = (await tid(page, 'write-reply').textContent())?.trim().toLowerCase() ?? '';
  if (hostileHl !== 'everyone is better off without you' || hostileCta.includes('copy')) {
    throw new Error(`unexpected hostile coaching result: hl=${JSON.stringify(hostileHl)} cta=${JSON.stringify(hostileCta)}`);
  }

  // ---------- Desktop 1920x1080: coach + bridge ----------
  const wide = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 1,
    permissions: ['clipboard-read', 'clipboard-write'],
  });
  const desk = await wide.newPage();
  watch(desk);

  await desk.goto(`${BASE}?demo=1&clean=1&screen=coach`);
  await desk.evaluate(() => document.fonts.ready);
  await tid(desk, 'move-card').waitFor(WAIT_OPTS);
  await tid(desk, 'hl-mark').waitFor(WAIT_OPTS);
  const kaiStageMetrics = await desk.evaluate(() => {
    const paper = document.querySelector('.coach-paper')?.getBoundingClientRect();
    const textEl = document.querySelector('.coach-paper-text');
    const textRect = textEl?.getBoundingClientRect();
    const lh = textEl ? parseFloat(getComputedStyle(textEl).lineHeight) : 0;
    return { paperW: paper?.width ?? 0, textH: textRect?.height ?? 0, lh };
  });
  if (kaiStageMetrics.paperW < 860) {
    throw new Error(`1080p Kai draft column too narrow: ${JSON.stringify(kaiStageMetrics)}`);
  }
  if (kaiStageMetrics.lh > 0 && kaiStageMetrics.textH > kaiStageMetrics.lh * 1.6) {
    throw new Error(`1080p Kai draft wrapped onto multiple lines: ${JSON.stringify(kaiStageMetrics)}`);
  }
  await shot(desk, '16-desktop-coach-heavy');

  await desk.goto(`${BASE}?demo=1&clean=1&screen=coach&chip=opened`);
  await tid(desk, 'beam').waitFor(WAIT_OPTS);
  // Fix 8: frame-sample 1080p Mei coach sequence from pending -> mid-tilt -> pity landing
  const mei1080Samples = await desk.evaluate(() => {
    return new Promise((resolve) => {
      const samples = [];
      const start = performance.now();
      const tick = (now) => {
        const beam = document.querySelector('[data-testid="beam"]');
        const arm = beam?.querySelector('.beam-arm');
        if (beam) {
          samples.push({
            t: Math.round(now - start),
            dataZone: beam.getAttribute('data-zone'),
            targetNeutral: beam.classList.contains('beam-zone-neutral'),
            targetPity: beam.classList.contains('beam-zone-pity'),
            armTransform: arm ? getComputedStyle(arm).transform : null,
            activeTags: beam.querySelectorAll('.beam-tag.is-active').length,
            activeText: beam.querySelector('.beam-tag.is-active')?.textContent?.trim() ?? null,
            startTags: beam.querySelectorAll('.beam-tag.is-start').length,
            litKnobs: beam.querySelectorAll('.beam-knob.is-lit').length,
          });
          if (beam.getAttribute('data-zone') === 'pity' || now - start > 6000) {
            resolve(samples);
            return;
          }
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  });
  const mei1080Neutral = mei1080Samples.filter((s) => s.dataZone === 'neutral');
  const mei1080PreTilt = mei1080Neutral.filter((s) => s.targetNeutral);
  const mei1080MidTilt = mei1080Neutral.filter((s) => s.targetPity);
  const mei1080BadPending = mei1080Neutral.filter((s) => s.startTags > 0 || s.activeTags > 0 || s.litKnobs > 0);
  const mei1080Landed = mei1080Samples.find((s) => s.dataZone === 'pity');
  if (
    !mei1080PreTilt.length ||
    !mei1080MidTilt.length ||
    mei1080BadPending.length > 0 ||
    !mei1080Landed ||
    mei1080Landed.activeTags !== 1 ||
    mei1080Landed.activeText !== 'pity' ||
    mei1080Landed.startTags !== 0 ||
    mei1080Landed.litKnobs !== 1
  ) {
    throw new Error(
      `1080p Mei coach beam sequence check failed: ${JSON.stringify({
        preTiltFrames: mei1080PreTilt.length,
        midTiltFrames: mei1080MidTilt.length,
        badPending: mei1080BadPending.slice(0, 3),
        landed: mei1080Landed ?? null,
      })}`,
    );
  }
  await tid(desk, 'move-card').waitFor(WAIT_OPTS);
  await desk.waitForFunction(
    () => document.querySelector('[data-testid="beam"]')?.getAttribute('data-zone') === 'pity',
    undefined,
    WAIT_OPTS,
  );
  const beamCardOverlap = await desk.evaluate(() => {
    const card = document.querySelector('[data-testid="move-card"]')?.getBoundingClientRect();
    const beam = document.querySelector('[data-testid="beam"]')?.getBoundingClientRect();
    if (!card || !beam) return true;
    return !(card.right <= beam.left || card.left >= beam.right || card.bottom <= beam.top || card.top >= beam.bottom);
  });
  if (beamCardOverlap) throw new Error('1080p disclosure move-card overlaps beam');
  await shot(desk, '17-desktop-coach-opened');

  await desk.goto(`${BASE}?demo=1&clean=1&bridge=1`);
  await assertBridge(desk);
  await shot(desk, '18-desktop-bridge');

  // 1080p privacy sheet sizing check
  await desk.goto(`${BASE}?demo=1&clean=1&screen=situation`);
  await tid(desk, 'privacy-entry').click();
  await tid(desk, 'privacy').waitFor(WAIT_OPTS);
  const priv1080 = await desk.evaluate(() => {
    const card = document.querySelector('.privacy-card')?.getBoundingClientRect();
    const li = document.querySelector('.privacy-list li');
    const fs = li ? parseFloat(getComputedStyle(li).fontSize) : 0;
    const talk = document.querySelector('[data-testid="talk-now"]')?.getBoundingClientRect();
    return { cardW: card?.width ?? 0, fs, talkBottom: talk?.bottom ?? 0 };
  });
  if (priv1080.cardW > 801 || priv1080.fs < 22 || priv1080.fs > 24.5 || priv1080.talkBottom > 1080) {
    throw new Error(`1080p privacy sizing out of spec: ${JSON.stringify(priv1080)}`);
  }
  await shot(desk, '22-desktop-privacy-1080');

  // 1080p stage rewrite back button + centered talk-now (zero overlap, zero scroll)
  for (const chip of ['heavy', 'opened']) {
    await desk.goto(`${BASE}?demo=1&clean=1&stage=1&screen=rewrite&chip=${chip}`);
    await tid(desk, 'screen-rewrite').waitFor(WAIT_OPTS);
    const stageRw = await desk.evaluate(() => {
      const scr = document.querySelector('[data-testid="screen-rewrite"]');
      const back = document.querySelector('[data-testid="rewrite-back"]');
      const talk = document.querySelector('[data-testid="talk-now"]');
      const bR = back?.getBoundingClientRect();
      const tR = talk?.getBoundingClientRect();
      const tCenter = tR ? (tR.left + tR.right) / 2 : 0;
      return {
        text: back?.textContent?.trim() ?? '',
        backBottom: bR?.bottom ?? 9999,
        talkBottom: tR?.bottom ?? 9999,
        clearOfTalk: Boolean(bR && tR && bR.right <= tR.left),
        talkCentered: Math.abs(tCenter - window.innerWidth / 2) <= 2,
        overflowY: scr ? scr.scrollHeight > scr.clientHeight + 1 : true,
      };
    });
    if (
      stageRw.text !== 'back' ||
      stageRw.backBottom > 1080 ||
      stageRw.talkBottom > 1080 ||
      !stageRw.clearOfTalk ||
      !stageRw.talkCentered ||
      stageRw.overflowY
    ) {
      throw new Error(`1080p stage rewrite (${chip}) back/footer layout failed: ${JSON.stringify(stageRw)}`);
    }
  }

  // 1080p stage practice top-bar clearance, .pr-ctx size, and fictional pill across scenario -> coach -> retry
  await desk.goto(`${BASE}?demo=1&clean=1&practice=1&stage=1`);
  await desk.evaluate(() => document.fonts.ready);
  await tid(desk, 'practice-card-fyp-groupmate').click();
  await tid(desk, 'practice-try-awkward').waitFor(WAIT_OPTS);
  const readPracticeTop = (targetPage) =>
    targetPage.evaluate(() => {
      const ctxEl = document.querySelector('.pr-ctx');
      const pillEl = document.querySelector('[data-testid="practice-fictional-pill"]');
      const allEl = document.querySelector('[data-testid="practice-all-chats"]');
      const allRect = allEl?.getBoundingClientRect();
      const pillRect = pillEl?.getBoundingClientRect();
      return {
        ctxFont: ctxEl ? parseFloat(getComputedStyle(ctxEl).fontSize) : 0,
        pillFont: pillEl ? parseFloat(getComputedStyle(pillEl).fontSize) : 0,
        pillText: pillEl?.textContent?.trim() ?? '',
        pillVisible: Boolean(pillRect && pillRect.width > 0 && pillRect.height > 0),
        allChatsRight: allRect ? Math.round(allRect.right) : 9999,
      };
    });
  const pr1080Scenario = await readPracticeTop(desk);
  await tid(desk, 'practice-try-awkward').click();
  await tid(desk, 'check-draft').click();
  await tid(desk, 'move-card').waitFor(WAIT_OPTS);
  const pr1080Coach = await readPracticeTop(desk);
  if (
    pr1080Coach.allChatsRight >= 1600 ||
    Math.abs(pr1080Coach.ctxFont - pr1080Scenario.ctxFont) > 0.5 ||
    !pr1080Coach.pillVisible ||
    pr1080Coach.pillText !== 'fictional' ||
    Math.abs(pr1080Coach.pillFont - pr1080Scenario.pillFont) > 0.5
  ) {
    throw new Error(
      `1080p practice coach top bar check failed: scenario=${JSON.stringify(pr1080Scenario)} coach=${JSON.stringify(pr1080Coach)}`,
    );
  }
  await tid(desk, 'write-reply').click();
  await tid(desk, 'practice-next').waitFor(WAIT_OPTS);
  const pr1080Retry = await readPracticeTop(desk);
  if (
    pr1080Retry.allChatsRight >= 1600 ||
    Math.abs(pr1080Retry.ctxFont - pr1080Scenario.ctxFont) > 0.5 ||
    !pr1080Retry.pillVisible ||
    pr1080Retry.pillText !== 'fictional' ||
    Math.abs(pr1080Retry.pillFont - pr1080Scenario.pillFont) > 0.5
  ) {
    throw new Error(
      `1080p practice retry top bar check failed: scenario=${JSON.stringify(pr1080Scenario)} retry=${JSON.stringify(pr1080Retry)}`,
    );
  }

  // 1080p stage Sent screen: 16ms frame sampling around Send (no blank frame, ~0.71s reply timing, rock-steady footer)
  await desk.goto(`${BASE}?demo=1&clean=1&screen=rewrite&chip=heavy&stage=1`);
  await tid(desk, 'screen-rewrite').waitFor(WAIT_OPTS);
  await tid(desk, 'rewrite-input').fill(HEAVY_REWRITE);
  await tid(desk, 'nod').waitFor(WAIT_OPTS);
  await tid(desk, 'copy').click();
  await tid(desk, 'screen-sent').waitFor(WAIT_OPTS);
  await tid(desk, 'sent-composer').waitFor(WAIT_OPTS);
  const sentSamplePromise = desk.evaluate(() => {
    return new Promise((resolve) => {
      const samples = [];
      let clickT = null;
      const btn = document.querySelector('[data-testid="send-demo"]');
      btn?.addEventListener(
        'click',
        () => {
          clickT = performance.now();
        },
        { capture: true, once: true },
      );
      const tick = (now) => {
        const comp = document.querySelector('[data-testid="sent-composer-text"]');
        const initialDrama = document.querySelector('[data-testid="friend-initial"] [data-testid="initial-dramatised"]');
        const bubble = document.querySelector('[data-testid="sent-bubble"]');
        const reply = document.querySelector('[data-testid="friend-reply"]');
        const foot = document.querySelector('.foot.flow-foot');
        const sentFoot = document.querySelector('.sent-foot');
        samples.push({
          t: clickT === null ? -1 : Math.round(now - clickT),
          hasComposer: Boolean(comp),
          hasInitialDrama: initialDrama?.textContent?.trim() === 'dramatised',
          hasBubble: Boolean(bubble),
          bubOp: bubble ? parseFloat(getComputedStyle(bubble).opacity) : null,
          hasReply: Boolean(reply),
          footTop: foot ? foot.getBoundingClientRect().top : null,
          sentFootTop: sentFoot ? sentFoot.getBoundingClientRect().top : null,
        });
        if (clickT !== null && now - clickT >= 900) {
          resolve(samples);
          return;
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  });
  await desk.waitForTimeout(35);
  await tid(desk, 'send-demo').click();
  const sentSamples = await sentSamplePromise;
  const sentPost = sentSamples.filter((s) => s.t >= 0);
  const missingInitialDrama = sentSamples.filter((s) => !s.hasInitialDrama);
  const blankSentFrames = sentPost.filter((s) => !s.hasComposer && (!s.hasBubble || (s.bubOp ?? 0) < 0.5));
  const firstReplySample = sentPost.find((s) => s.hasReply);
  const footTops = sentSamples.map((s) => s.footTop).filter((v) => v !== null);
  const sentFootTops = sentPost.map((s) => s.sentFootTop).filter((v) => v !== null);
  const footDrift = footTops.length ? Math.max(...footTops) - Math.min(...footTops) : 999;
  const sentFootDrift = sentFootTops.length ? Math.max(...sentFootTops) - Math.min(...sentFootTops) : 999;
  if (
    sentPost.length < 20 ||
    missingInitialDrama.length > 0 ||
    blankSentFrames.length > 0 ||
    !firstReplySample ||
    firstReplySample.t < 650 ||
    firstReplySample.t > 850 ||
    footDrift > 0.5 ||
    sentFootDrift > 0.5
  ) {
    throw new Error(
      `1080p Sent 16ms hand-off check failed: ${JSON.stringify({
        frames: sentPost.length,
        blankCount: blankSentFrames.length,
        first3: sentPost.slice(0, 3),
        firstReplyT: firstReplySample?.t ?? null,
        footDrift,
        sentFootDrift,
      })}`,
    );
  }

  // Demo tag visible without ?clean=1.
  await desk.goto(`${BASE}?demo=1&screen=lock`);
  await tid(desk, 'demo-tag').waitFor(WAIT_OPTS);

  // ---------- Stage 1280x720: practice retry + privacy + disclosure coach ----------
  const compact = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    deviceScaleFactor: 1,
    permissions: ['clipboard-read', 'clipboard-write'],
  });
  const s720 = await compact.newPage();
  watch(s720);

  // Practice retry (Poly FYP groupmate) at 1280x720: next chat + talk to a person now both in frame on first render and with feedback.
  await s720.goto(`${BASE}?demo=1&clean=1&practice=1`);
  await s720.evaluate(() => document.fonts.ready);
  await tid(s720, 'practice-card-fyp-groupmate').click();
  await tid(s720, 'practice-try-awkward').waitFor(WAIT_OPTS);
  const pr720Scenario = await readPracticeTop(s720);
  await tid(s720, 'practice-try-awkward').click();
  await tid(s720, 'check-draft').click();
  await tid(s720, 'move-card').waitFor(WAIT_OPTS);
  const pr720Coach = await readPracticeTop(s720);
  if (
    pr720Coach.allChatsRight >= 960 ||
    Math.abs(pr720Coach.ctxFont - pr720Scenario.ctxFont) > 0.5 ||
    !pr720Coach.pillVisible ||
    pr720Coach.pillText !== 'fictional' ||
    Math.abs(pr720Coach.pillFont - pr720Scenario.pillFont) > 0.5
  ) {
    throw new Error(
      `1280x720 practice coach top bar check failed: scenario=${JSON.stringify(pr720Scenario)} coach=${JSON.stringify(pr720Coach)}`,
    );
  }
  await tid(s720, 'write-reply').click();
  await tid(s720, 'practice-next').waitFor(WAIT_OPTS);
  await tid(s720, 'beam').waitFor(WAIT_OPTS);
  const pr720Retry = await readPracticeTop(s720);
  if (
    pr720Retry.allChatsRight >= 960 ||
    Math.abs(pr720Retry.ctxFont - pr720Scenario.ctxFont) > 0.5 ||
    !pr720Retry.pillVisible ||
    pr720Retry.pillText !== 'fictional' ||
    Math.abs(pr720Retry.pillFont - pr720Scenario.pillFont) > 0.5
  ) {
    throw new Error(
      `1280x720 practice retry top bar check failed: scenario=${JSON.stringify(pr720Scenario)} retry=${JSON.stringify(pr720Retry)}`,
    );
  }
  const retryFirstRender = await s720.evaluate(() => {
    const next = document.querySelector('[data-testid="practice-next"]')?.getBoundingClientRect();
    const talk = document.querySelector('[data-testid="talk-now"]')?.getBoundingClientRect();
    const beam = document.querySelector('[data-testid="beam"]')?.getBoundingClientRect();
    return {
      nextTop: next?.top ?? -1,
      nextBottom: next?.bottom ?? 9999,
      talkTop: talk?.top ?? -1,
      talkBottom: talk?.bottom ?? 9999,
      beamBottom: beam?.bottom ?? 9999,
    };
  });
  if (
    retryFirstRender.nextBottom > 720 ||
    retryFirstRender.talkBottom > 720 ||
    retryFirstRender.beamBottom > 720
  ) {
    throw new Error(`1280x720 practice retry clipped on first render: ${JSON.stringify(retryFirstRender)}`);
  }
  await tid(s720, 'rewrite-input').fill(OPENED_REWRITE);
  await tid(s720, 'nod').waitFor(WAIT_OPTS);
  const retryFeedback = await s720.evaluate(() => {
    const next = document.querySelector('[data-testid="practice-next"]')?.getBoundingClientRect();
    const talk = document.querySelector('[data-testid="talk-now"]')?.getBoundingClientRect();
    const nod = document.querySelector('[data-testid="nod"]')?.getBoundingClientRect();
    return {
      nextBottom: next?.bottom ?? 9999,
      talkBottom: talk?.bottom ?? 9999,
      nodBottom: nod?.bottom ?? 9999,
    };
  });
  if (retryFeedback.nextBottom > 720 || retryFeedback.talkBottom > 720 || retryFeedback.nodBottom > 720) {
    throw new Error(`1280x720 practice retry clipped with feedback: ${JSON.stringify(retryFeedback)}`);
  }
  await shot(s720, '20-stage-720-practice-retry');

  // Privacy sheet at 1280x720: <=800px column, 22-24px text, zero clipping.
  await s720.goto(`${BASE}?demo=1&clean=1&screen=situation`);
  await tid(s720, 'privacy-entry').click();
  await tid(s720, 'privacy').waitFor(WAIT_OPTS);
  const priv720 = await s720.evaluate(() => {
    const card = document.querySelector('.privacy-card')?.getBoundingClientRect();
    const li = document.querySelector('.privacy-list li');
    const fs = li ? parseFloat(getComputedStyle(li).fontSize) : 0;
    const talk = document.querySelector('[data-testid="talk-now"]')?.getBoundingClientRect();
    return { cardW: card?.width ?? 0, fs, talkBottom: talk?.bottom ?? 0 };
  });
  if (priv720.cardW > 801 || priv720.fs < 22 || priv720.fs > 24.5 || priv720.talkBottom > 720) {
    throw new Error(`1280x720 privacy sizing out of spec: ${JSON.stringify(priv720)}`);
  }
  await shot(s720, '21-stage-720-privacy');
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
