// Offline translation engine.
// Mozilla's Bergamot translator runs as WebAssembly in a Web Worker. The model files
// ("packs") are downloaded once, checked against their SHA-256 hashes and kept in the
// Cache API. When translating, the engine reads them from there, never from the network.
import {
  TranslatorBacking, LatencyOptimisedTranslator, SupersededError, CancelledError,
} from '../vendor/bergamot/translator.js';
import { PACKS } from './packs.js';

export const MODEL_CACHE = 'tournure-models-v1';
export const PAIRS = {
  enfr: { from: 'en', to: 'fr', label: 'English → French' },
  fren: { from: 'fr', to: 'en', label: 'French → English' },
};

const APP_ROOT = new URL('../', import.meta.url);
const fileUrl = (name) => new URL(name, APP_ROOT).href;
const hasCaches = typeof caches !== 'undefined';

export const packSize = (pair) => Object.values(PACKS[pair]).reduce((n, f) => n + f.size, 0);

export async function packStatus() {
  const cache = hasCaches ? await caches.open(MODEL_CACHE) : null;
  const status = {};
  for (const pair of Object.keys(PACKS)) {
    let have = 0;
    for (const f of Object.values(PACKS[pair])) {
      if (cache && (await cache.match(fileUrl(f.name)))) have += f.size;
    }
    status[pair] = { have, total: packSize(pair), ready: have === packSize(pair) };
  }
  return status;
}

const toHex = (buf) => Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');

/** Downloads the packs' files that aren't stored yet. Resumable file by file. */
export async function downloadPacks(pairs, onProgress, signal) {
  if (!hasCaches) throw new Error('offline storage needs a secure page (https, or localhost)');
  const cache = await caches.open(MODEL_CACHE);
  const files = pairs.flatMap((p) => Object.values(PACKS[p]));
  const total = files.reduce((n, f) => n + f.size, 0);
  let done = 0;
  const report = (extra = 0) => onProgress?.(Math.min(done + extra, total), total);
  report();
  for (const f of files) {
    const url = fileUrl(f.name);
    if (await cache.match(url)) {
      done += f.size;
      report();
      continue;
    }
    const res = await fetch(url, { cache: 'no-store', signal });
    if (!res.ok) throw new Error(`couldn't download ${f.name} (HTTP ${res.status})`);
    const chunks = [];
    if (res.body?.getReader) {
      const reader = res.body.getReader();
      let got = 0;
      for (;;) {
        const { done: end, value } = await reader.read();
        if (end) break;
        chunks.push(value);
        got += value.byteLength;
        report(got);
      }
    } else {
      chunks.push(new Uint8Array(await res.arrayBuffer()));
    }
    const blob = new Blob(chunks);
    if (blob.size !== f.size) throw new Error(`${f.name} arrived incomplete (${blob.size} of ${f.size} bytes)`);
    const digest = toHex(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer()));
    if (digest !== f.expectedSha256Hash) throw new Error(`${f.name} failed its integrity check`);
    await cache.put(url, new Response(blob, { headers: { 'Content-Type': 'application/octet-stream' } }));
    done += f.size;
    report();
  }
  try { await navigator.storage?.persist?.(); } catch { /* optional */ }
}

export async function removePacks() {
  dropTranslator();
  if (hasCaches) await caches.delete(MODEL_CACHE);
}

// Bergamot's own loader fetches a registry and the models over the network; this one
// takes the pack list from packs.js and reads the files from the offline cache.
class OfflineBacking extends TranslatorBacking {
  async loadModelRegistery() {
    return Object.entries(PACKS).map(([key, files]) => ({ from: key.slice(0, 2), to: key.slice(2, 4), files }));
  }

  async fetch(name) {
    const hit = hasCaches && (await (await caches.open(MODEL_CACHE)).match(fileUrl(name)));
    if (!hit) throw new Error('an offline pack file is missing; download the packs again in Settings');
    return hit.arrayBuffer();
  }
}

let translator = null;
let warm = false;
const waiting = new Set();

function failAll(err) {
  for (const w of [...waiting]) w.reject(err);
}

function dropTranslator() {
  const t = translator;
  translator = null;
  warm = false;
  t?.delete().catch(() => {});
}

function getTranslator() {
  if (!translator) {
    // Options are copied into the worker, so they must stay plain data (no functions).
    const backing = new OfflineBacking({ pivotLanguage: null, downloadTimeout: 0, cacheSize: 256 });
    // If the worker dies, Bergamot only reports it here and leaves requests pending.
    backing.onerror = (err) => {
      console.error('Translation engine error:', err);
      failAll(new Error(`the translation engine stopped${err?.message ? ` (${err.message})` : ''}`));
      dropTranslator();
    };
    translator = new LatencyOptimisedTranslator(null, backing);
  }
  return translator;
}

/** Translates plain text. A newer call replaces a waiting one (that one rejects as stale). */
export function translate(text, from, to) {
  const t = getTranslator();
  return new Promise((resolve, reject) => {
    let timer;
    const entry = {
      reject(err) { clearTimeout(timer); waiting.delete(entry); reject(err); },
    };
    waiting.add(entry);
    timer = setTimeout(() => {
      const err = new Error('the translation engine took too long; please try again');
      if (translator === t) { failAll(err); dropTranslator(); } else entry.reject(err);
    }, warm ? 45000 : 120000);
    t.translate({ from, to, text, html: false, qualityScores: false }).then(
      (res) => {
        clearTimeout(timer);
        waiting.delete(entry);
        warm = true;
        resolve(res.target.text);
      },
      (err) => entry.reject(err),
    );
  });
}

/** Starts the engine early (e.g. when the text box gets focus) so the first result is quicker. */
export function warmUp(from, to) {
  if (translator) return;
  translate(from === 'fr' ? 'Bonjour.' : 'Hello.', from, to).catch(() => {});
}

export const isWarm = () => warm;
export const isStale = (err) => err instanceof SupersededError || err instanceof CancelledError;
