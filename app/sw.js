// Service worker: keeps the app itself (pages, code, translation engine) on the device.
// The language packs live in their own cache, written and read by js/engine.js. The AI writer's
// runtime (vendor/litert-lm/) has its own cache too, filled by js/ai.js when it is installed;
// its model is stored in the site's private file storage by js/ai-worker.js.
// When you publish changes, bump VERSION so phones fetch the new files.
const VERSION = '0.4.1';
const SHELL_CACHE = `tournure-shell-${VERSION}`;
const AI_RUNTIME_CACHE = 'tournure-ai-runtime-0.21.0'; // same name as in js/ai.js
const SHELL = [
  './',
  'index.html',
  'styles.css',
  'manifest.webmanifest',
  'js/ai.js',
  'js/ai-models.js',
  'js/ai-prompt.js',
  'js/ai-worker.js',
  'js/sha256.js',
  'js/app.js',
  'js/detect.js',
  'js/engine.js',
  'js/english.js',
  'js/formulas.js',
  'js/french.js',
  'js/match.js',
  'js/packs.js',
  'js/phrasebook.js',
  'js/store.js',
  'js/variants.js',
  'js/voice.js',
  'vendor/bergamot/translator.js',
  'vendor/bergamot/worker/translator-worker.js',
  'vendor/bergamot/worker/bergamot-translator-worker.js',
  'vendor/bergamot/worker/bergamot-translator-worker.wasm',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png',
];
const SHELL_URLS = new Set(SHELL.map((p) => new URL(p, self.registration.scope).href));
// On your own computer, fetch fresh files first so edits show up; elsewhere use the stored copy first.
const DEV = ['localhost', '127.0.0.1', '[::1]'].includes(self.location.hostname);

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL_CACHE);
    await cache.addAll(SHELL.map((p) => new Request(p, { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith('tournure-shell-') && key !== SHELL_CACHE) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.includes('/models/')) return; // packs: downloaded and read by the app itself
  event.respondWith(DEV ? networkFirst(req) : cacheFirst(req));
});

async function fromCache(req) {
  if (new URL(req.url).pathname.includes('/vendor/litert-lm/')) {
    const hit = await (await caches.open(AI_RUNTIME_CACHE)).match(req, { ignoreSearch: true });
    if (hit) return hit;
  }
  const cache = await caches.open(SHELL_CACHE);
  return (await cache.match(req, { ignoreSearch: true }))
    || (req.mode === 'navigate' ? cache.match('index.html') : undefined);
}

async function cacheFirst(req) {
  const hit = await fromCache(req);
  if (hit) return hit;
  return fetch(req);
}

async function networkFirst(req) {
  try {
    const res = await fetch(req);
    const url = new URL(req.url);
    url.search = '';
    if (res.ok && SHELL_URLS.has(url.href)) {
      const copy = res.clone();
      caches.open(SHELL_CACHE).then((cache) => cache.put(url.href, copy));
    }
    return res;
  } catch (err) {
    const hit = await fromCache(req);
    if (hit) return hit;
    throw err;
  }
}
