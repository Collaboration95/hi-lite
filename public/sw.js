const CACHE = 'hi-lite-v4';

function parseHtmlAssets(html) {
  const urls = new Set();
  const attrRe = /(?:src|href)=["']([^"']+)["']/gi;
  let match;
  while ((match = attrRe.exec(html)) !== null) {
    const raw = match[1];
    if (!raw.startsWith('/') || raw.startsWith('//')) continue;
    const path = raw.split(/[?#]/)[0];
    if (path.startsWith('/api/')) continue;
    if (
      /^\/assets\/.+\.(?:js|css)$/i.test(path) ||
      path === '/manifest.webmanifest' ||
      path === '/favicon.svg' ||
      path.startsWith('/icons/')
    ) {
      urls.add(path);
    }
  }
  return urls;
}

async function precacheAppShell() {
  const cache = await caches.open(CACHE);
  await cache.addAll(['/']);

  const urls = new Set([
    '/manifest.webmanifest',
    '/favicon.svg',
    '/card.html',
    '/card/nib-sweep.svg',
    '/card/nib-happy.svg',
    '/card/nib-capped.svg',
  ]);

  const rootRes = await fetch(new Request('/', { cache: 'reload' }));
  if (rootRes.ok) {
    const html = await rootRes.clone().text();
    await cache.put('/', rootRes);
    for (const url of parseHtmlAssets(html)) {
      urls.add(url);
    }
  }

  try {
    const manifestRes = await fetch(new Request('/manifest.webmanifest', { cache: 'reload' }));
    if (manifestRes.ok) {
      const manifest = await manifestRes.json();
      if (Array.isArray(manifest?.icons)) {
        for (const icon of manifest.icons) {
          if (typeof icon?.src === 'string' && icon.src.startsWith('/icons/')) {
            urls.add(icon.src.split(/[?#]/)[0]);
          }
        }
      }
    }
  } catch {
    // Manifest icon discovery is best-effort; core shell assets still precache.
  }

  const assets = [...urls].filter((u) => u.startsWith('/') && !u.startsWith('/api/'));
  if (assets.length > 0) {
    await cache.addAll(assets);
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(precacheAppShell().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  if (request.mode === 'navigate') {
    const shellKey = url.pathname === '/' || url.pathname === '/index.html' ? '/' : url.pathname;
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put(shellKey, copy));
          }
          return res;
        })
        .catch(() =>
          caches.open(CACHE).then((cache) =>
            cache
              .match(request, { ignoreVary: true })
              .then((hit) => hit || cache.match(shellKey, { ignoreVary: true }))
              .then((hit) => hit || cache.match('/', { ignoreVary: true })),
          ),
        ),
    );
    return;
  }

  event.respondWith(
    caches.open(CACHE).then((cache) =>
      cache.match(request, { ignoreVary: true }).then((hit) => {
        if (hit) return hit;
        return fetch(request).then((res) => {
          if (res.ok && res.type === 'basic') {
            cache.put(request, res.clone());
          }
          return res;
        });
      }),
    ),
  );
});
