import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer, type ViteDevServer } from 'vite';
import { DEMO, DEMO_OPENED } from '../src/moves.ts';

type SentScreenComponent = typeof import('../src/screens/SentScreen.tsx').default;
type BeamModule = typeof import('../src/components/Beam.tsx');

let server: ViteDevServer;
let SentScreen: SentScreenComponent;
let Beam: BeamModule['default'];
let shouldShowBeamStartOutline: BeamModule['shouldShowBeamStartOutline'];

before(async () => {
  server = await createServer({
    configFile: false,
    logLevel: 'silent',
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
    plugins: [],
    esbuild: { jsx: 'automatic' },
  });
  const sentMod = (await server.ssrLoadModule('/src/screens/SentScreen.tsx')) as {
    default: SentScreenComponent;
  };
  const beamMod = (await server.ssrLoadModule('/src/components/Beam.tsx')) as BeamModule;
  SentScreen = sentMod.default;
  Beam = beamMod.default;
  shouldShowBeamStartOutline = beamMod.shouldShowBeamStartOutline;
});

after(async () => {
  await server?.close();
});

describe('Audit fix 5: SentScreen initial incoming bubble dramatised label', () => {
  const noop = () => {};

  test('Kai first incoming bubble carries in-bubble bubble-drama "dramatised" before and after send', () => {
    const unsentHtml = renderToStaticMarkup(
      createElement(SentScreen, {
        situation: 'heavy',
        text: DEMO.rewrite,
        nodded: true,
        sent: false,
        onStartOver: noop,
        onTalk: noop,
      }),
    );
    assert.match(
      unsentHtml,
      /<div class="bubble them" data-testid="friend-initial"><span class="bubble-drama" data-testid="initial-dramatised">dramatised<\/span><span class="bubble-reply-text">honestly I&#x27;m so done lol<\/span><time>1:14 am<\/time><\/div>/,
    );
    assert.doesNotMatch(unsentHtml, /data-testid="friend-reply"/);
    assert.doesNotMatch(unsentHtml, /data-testid="dramatised"/);

    const sentHtml = renderToStaticMarkup(
      createElement(SentScreen, {
        situation: 'heavy',
        text: DEMO.rewrite,
        nodded: true,
        sent: true,
        onStartOver: noop,
        onTalk: noop,
      }),
    );
    assert.match(sentHtml, /data-testid="initial-dramatised">dramatised<\/span>/);
    assert.match(sentHtml, /data-testid="friend-reply"><span class="bubble-drama" data-testid="dramatised">dramatised<\/span>/);
  });

  test('Mei first incoming bubble carries in-bubble bubble-drama "dramatised" before and after send', () => {
    const sentHtml = renderToStaticMarkup(
      createElement(SentScreen, {
        situation: 'opened',
        text: 'still keen on Part B or want to split?',
        nodded: true,
        sent: true,
        onStartOver: noop,
        onTalk: noop,
      }),
    );
    assert.match(
      sentHtml,
      /<div class="bubble them" data-testid="friend-initial"><span class="bubble-drama" data-testid="initial-dramatised">dramatised<\/span><span class="bubble-reply-text">actually I&#x27;ve been seeing a psychiatrist<\/span><time>9:40 pm<\/time><\/div>/,
    );
    assert.match(sentHtml, /data-testid="friend-reply"><span class="bubble-drama" data-testid="dramatised">dramatised<\/span>/);
  });

  test('no-nod send keeps initial dramatised label without showing a dramatised reply bubble', () => {
    const html = renderToStaticMarkup(
      createElement(SentScreen, {
        situation: 'opened',
        text: DEMO_OPENED.draft,
        nodded: false,
        sent: true,
        onStartOver: noop,
        onTalk: noop,
      }),
    );
    assert.match(html, /data-testid="friend-initial"><span class="bubble-drama" data-testid="initial-dramatised">dramatised<\/span>/);
    assert.doesNotMatch(html, /data-testid="friend-reply"/);
    assert.doesNotMatch(html, /data-testid="dramatised"/);
    assert.match(html, /data-testid="reply-copied">sent in this demo<\/p>/);
  });
});

describe('Audit fix 8: Beam suppresses start outline while first coaching result is pending', () => {
  test('shouldShowBeamStartOutline suppresses outline before first settlement on neutral/pity/avoid, preserves rewrite outline', () => {
    // Pending first result (level or mid-tilt toward pity/avoid) -> no outline
    assert.equal(shouldShowBeamStartOutline({ showStartOutline: true, hasSettled: false, effectiveZone: null }), false);
    assert.equal(shouldShowBeamStartOutline({ showStartOutline: true, hasSettled: false, effectiveZone: 'pity' }), false);
    assert.equal(shouldShowBeamStartOutline({ showStartOutline: true, hasSettled: false, effectiveZone: 'avoid' }), false);

    // Everyday rewrite sequence (after initial verdict settled, or levelling to equal) -> outline shown
    assert.equal(shouldShowBeamStartOutline({ showStartOutline: true, hasSettled: true, effectiveZone: null }), true);
    assert.equal(shouldShowBeamStartOutline({ showStartOutline: true, hasSettled: true, effectiveZone: 'equal' }), true);
    assert.equal(shouldShowBeamStartOutline({ showStartOutline: true, hasSettled: false, effectiveZone: 'equal' }), true);

    // Calm / settled active tag (resolveBeamDisplay sets showStartOutline=false) -> never outlined
    assert.equal(shouldShowBeamStartOutline({ showStartOutline: false, hasSettled: true, effectiveZone: null }), false);
    assert.equal(shouldShowBeamStartOutline({ showStartOutline: false, hasSettled: true, effectiveZone: 'pity' }), false);
    assert.equal(shouldShowBeamStartOutline({ showStartOutline: false, hasSettled: true, effectiveZone: 'equal' }), false);
  });

  test('initial pending Beam (zone=null) renders level with all three labels neutral and no is-start outline', () => {
    const html = renderToStaticMarkup(createElement(Beam, { zone: null, animate: true, size: 'lg', nib: false }));
    assert.match(html, /class="beam beam-lg beam-zone-neutral beam-anim"/);
    assert.match(html, /data-zone="neutral"/);
    assert.doesNotMatch(html, /is-start/);
    assert.doesNotMatch(html, /is-active/);
    assert.doesNotMatch(html, /is-lit/);
  });

  test('settled pity Beam renders pity active with right knob lit and no start outline', () => {
    const html = renderToStaticMarkup(createElement(Beam, { zone: 'pity', animate: true, size: 'lg', nib: true }));
    assert.match(html, /data-zone="pity"/);
    assert.match(html, /beam-tag-right is-active">pity<\/span>/);
    assert.match(html, /beam-knob-r is-lit/);
    assert.doesNotMatch(html, /is-start/);
  });
});
