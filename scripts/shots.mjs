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
  await tid(page, 'screen-sent').waitFor(WAIT_OPTS);
  const sentHeadHeavy = (await page.locator('[data-testid="screen-sent"] header').textContent()) ?? '';
  if (!sentHeadHeavy.includes('dramatised chat')) throw new Error('missing dramatised chat header label');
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
  await tid(page, 'move-card').waitFor(WAIT_OPTS);
  await tid(page, 'beam').waitFor(WAIT_OPTS);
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
  await tid(page, 'screen-sent').waitFor(WAIT_OPTS);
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
  await shot(page, '14-practice');

  // ---------- Sent without nod (unchanged pity draft) ----------
  await page.goto(`${BASE}?demo=1&clean=1&screen=rewrite&chip=opened`);
  await tid(page, 'screen-rewrite').waitFor(WAIT_OPTS);
  await tid(page, 'copy').click();
  await tid(page, 'screen-sent').waitFor(WAIT_OPTS);
  await tid(page, 'sent-composer').waitFor(WAIT_OPTS);
  await tid(page, 'send-demo').click();
  await tid(page, 'reply-copied').waitFor(WAIT_OPTS);
  const noNodBubble = (await tid(page, 'sent-bubble').textContent()) ?? '';
  if (!noNodBubble.includes("poor thing, we'll take your slides")) {
    throw new Error('no-nod sent bubble did not show exact copied draft');
  }
  if (await tid(page, 'friend-reply').count()) throw new Error('friend reply appeared without nod');
  if (await tid(page, 'dramatised').count()) throw new Error('dramatised reply pill appeared without nod');
  await tid(page, 'start-over').waitFor(WAIT_OPTS);
  await shot(page, '15-sent-no-nod');

  // ---------- Non-demo copy (success + clipboard failure fallback) ----------
  await page.goto(`${BASE}?screen=rewrite`);
  await tid(page, 'screen-rewrite').waitFor(WAIT_OPTS);
  await page.evaluate(() => localStorage.removeItem('hilite.copies'));
  const consentBox = page.locator('[data-testid="screen-rewrite"] input[type="checkbox"]');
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
  // Dismiss closes card in place without navigating away from coach.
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
  for (const id of ['practice-entry', 'privacy-entry']) {
    const box = await tid(page, id).boundingBox();
    if (!box || box.width < 44 || box.height < 44) {
      throw new Error(`${id} target smaller than 44x44 (${box ? `${box.width}x${box.height}` : 'missing'})`);
    }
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
  await shot(page, '19-privacy');

  await tid(page, 'privacy-clear').click();
  await page.waitForFunction(
    () => document.querySelector('[data-testid="privacy-status"]')?.textContent?.trim() === 'cleared.',
    undefined,
    WAIT_OPTS,
  );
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

  // ---------- Bridge loop fix: "Are you thinking about suicide?" does not trap helper ----------
  const DIRECT_ASK = 'Are you thinking about suicide?';
  await page.goto(`${BASE}?screen=rewrite&chip=heavy`);
  await tid(page, 'screen-rewrite').waitFor(WAIT_OPTS);
  await tid(page, 'rewrite-input').fill(DIRECT_ASK);
  await assertBridge(page);
  await tid(page, 'bridge-close').click();
  await tid(page, 'screen-rewrite').waitFor(WAIT_OPTS);
  await page.waitForTimeout(900);
  if (await tid(page, 'bridge').count()) throw new Error('bridge re-opened in a loop for unchanged rewrite text');
  const retainedRewrite = await tid(page, 'rewrite-input').inputValue();
  if (retainedRewrite !== DIRECT_ASK) {
    throw new Error(`rewrite text lost after closing bridge (got ${JSON.stringify(retainedRewrite)})`);
  }
  const activeAfterBridge = await page.evaluate(() => ({
    testId: document.activeElement?.getAttribute('data-testid'),
    pos: document.activeElement?.selectionStart,
  }));
  if (activeAfterBridge.testId !== 'rewrite-input' || activeAfterBridge.pos !== DIRECT_ASK.length) {
    throw new Error(`caret not restored after closing bridge: ${JSON.stringify(activeAfterBridge)}`);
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
  await tid(page, 'screen-sent').waitFor(WAIT_OPTS);
  await tid(page, 'send-demo').click();
  await tid(page, 'reply-copied').waitFor(WAIT_OPTS);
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
  await shot(desk, '16-desktop-coach-heavy');

  await desk.goto(`${BASE}?demo=1&clean=1&screen=coach&chip=opened`);
  await tid(desk, 'move-card').waitFor(WAIT_OPTS);
  await tid(desk, 'beam').waitFor(WAIT_OPTS);
  await desk.waitForFunction(
    () => document.querySelector('[data-testid="beam"]')?.getAttribute('data-zone') === 'pity',
    undefined,
    WAIT_OPTS,
  );
  await shot(desk, '17-desktop-coach-opened');

  await desk.goto(`${BASE}?demo=1&clean=1&bridge=1`);
  await assertBridge(desk);
  await shot(desk, '18-desktop-bridge');

  // Demo tag visible without ?clean=1.
  await desk.goto(`${BASE}?demo=1&screen=lock`);
  await tid(desk, 'demo-tag').waitFor(WAIT_OPTS);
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
