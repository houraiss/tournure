// The AI writer: Gemma 4 on this device's graphics chip, through Google's LiteRT-LM runtime in
// a worker (js/ai-worker.js). For each context it writes natural versions of a sentence, the way
// a native speaker would say it, instead of a word-for-word translation.
import { AI_MODEL, RUNTIME, modelParts } from './ai-models.js';
import { PREFACE, requestText, parseVersions } from './ai-prompt.js';

export const RUNTIME_CACHE = `tournure-ai-runtime-${RUNTIME.version}`;
export const AI_BYTES = AI_MODEL.size + RUNTIME.size;
export const MODEL_NAME = AI_MODEL.name;

const APP_ROOT = new URL('../', import.meta.url);
const abs = (p) => new URL(p, APP_ROOT).href;
const ON_THIS_COMPUTER = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
const MODEL_DIR = 'ai-writer'; // in the site's private file storage (see js/ai-worker.js)
const OLD_STORE = 'litertlm-models'; // where a test build kept the model; cleared on remove
const MAX_TOKENS = 3072; // instructions and examples (1,624 tokens) + request (~100) + answer (≤ 640)
const MAX_OUTPUT = 640;
// Tried 0.15: no better (one first version came out wrong), and the versions varied less.
const SAMPLER = { temperature: 0.35, p: 0.9, k: 40 };
// Extra Engine.create options. Speculative decoding (the model's MTP head) was tried: on a
// laptop's Intel graphics it wrote no faster (34 vs 32 characters a second) and started 5 s slower.
const ENGINE_OPTIONS = {};

const abortError = () => new DOMException('Stopped', 'AbortError');

// ── Can this device run it? ───────────────────────────────────────
let supportPromise = null;
/** { ok, reason?, lowMemory? }. Reasons: 'ios', 'webgpu', 'browser', 'gpu'. */
export function support() {
  supportPromise ??= (async () => {
    const ua = navigator.userAgent;
    if (/iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) {
      return { ok: false, reason: 'ios' };
    }
    if (!('gpu' in navigator)) return { ok: false, reason: 'webgpu' };
    // The runtime build bundled here needs JSPI (Chrome and Edge 137 or later); the model goes in
    // the private file system (its worker-only fast access came long before JSPI).
    if (typeof WebAssembly?.Suspending !== 'function' || !('caches' in self) || !navigator.storage?.getDirectory) {
      return { ok: false, reason: 'browser' };
    }
    let adapter = null;
    try { adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }); } catch { /* none */ }
    if (!adapter) return { ok: false, reason: 'gpu' };
    const mem = navigator.deviceMemory; // in GB, rounded down; Chrome caps it at 8
    return { ok: true, lowMemory: typeof mem === 'number' && mem < 6 };
  })();
  return supportPromise;
}

// ── Where the model comes from ───────────────────────────────────
let sourcePromise = null;
function modelSource() {
  sourcePromise ??= (async () => {
    let url = AI_MODEL.url;
    if (ON_THIS_COMPUTER) {
      try {
        const r = await fetch(abs(AI_MODEL.local), { method: 'HEAD', cache: 'no-store' });
        if (r.ok) url = abs(AI_MODEL.local);
      } catch { /* no local copy: use Hugging Face */ }
    }
    return { url, file: AI_MODEL.file, sha256: AI_MODEL.sha256, size: AI_MODEL.size };
  })();
  return sourcePromise;
}

// ── The worker ───────────────────────────────────────────────────
let worker = null;
let seq = 0;
const calls = new Map(); // id → { resolve, reject, onProgress, onPartial }
let started = null;

function reset(err) {
  worker?.terminate();
  worker = null;
  started = null;
  for (const c of calls.values()) c.reject(err || new Error('the AI writer stopped'));
  calls.clear();
}

function getWorker() {
  if (worker) return worker;
  worker = new Worker(new URL('./ai-worker.js', import.meta.url), { type: 'module' });
  worker.onmessage = ({ data: m }) => {
    const c = calls.get(m.id);
    if (!c) return;
    if (m.type === 'progress') c.onProgress?.(m);
    else if (m.type === 'partial') c.onPartial?.(m.text);
    else if (m.type === 'error') {
      calls.delete(m.id);
      const err = new Error(m.message);
      err.name = m.name || 'Error';
      if (/DeviceLost|device was lost|device lost/i.test(`${m.name} ${m.message}`)) {
        err.message = `the graphics chip stopped the AI writer (${m.message})`;
        reset(err);
      }
      c.reject(err);
    } else {
      calls.delete(m.id);
      c.resolve(m);
    }
  };
  worker.onerror = (e) => {
    e.preventDefault?.();
    reset(new Error(e.message || 'the AI writer stopped'));
  };
  return worker;
}

/** Sends a message to the worker; `signal` sends `stopType` (e.g. 'cancel') for this id. */
function call(type, payload = {}, hooks = {}, signal, stopType) {
  if (signal?.aborted) return Promise.reject(abortError());
  const id = ++seq;
  const w = getWorker();
  return new Promise((resolve, reject) => {
    const onAbort = () => w.postMessage({ type: stopType, id });
    const done = (fn) => (v) => {
      signal?.removeEventListener('abort', onAbort);
      fn(v);
    };
    calls.set(id, { resolve: done(resolve), reject: done(reject), ...hooks });
    if (signal && stopType) signal.addEventListener('abort', onAbort, { once: true });
    w.postMessage({ type, id, ...payload });
  });
}

// ── Installed? Install, remove ───────────────────────────────────
async function modelDir(create = false) {
  try {
    return await (await navigator.storage.getDirectory()).getDirectoryHandle(MODEL_DIR, { create });
  } catch {
    return null;
  }
}

async function fileIn(dir, name) {
  try {
    return await (await dir.getFileHandle(name)).getFile();
  } catch {
    return null;
  }
}

/** Whether the checked model and the runtime are both stored on this device. */
export async function isInstalled() {
  try {
    const dir = await modelDir();
    const note = dir && await fileIn(dir, `${AI_MODEL.file}.ok`);
    if (!note || JSON.parse(await note.text()).sha256 !== AI_MODEL.sha256) return false;
    for (const part of modelParts(AI_MODEL)) if ((await fileIn(dir, part.name))?.size !== part.size) return false;
    const files = await caches.open(RUNTIME_CACHE);
    for (const f of RUNTIME.files) if (!(await files.match(abs(f)))) return false;
    return true;
  } catch {
    return false;
  }
}

/** How much of the model a paused download has already stored, in bytes. */
async function downloadedBytes() {
  const dir = await modelDir();
  if (!dir) return 0;
  let have = 0;
  for (const part of modelParts(AI_MODEL)) { // the same count as the worker's
    const n = Math.min((await fileIn(dir, part.name))?.size || 0, part.size);
    have += n;
    if (n < part.size) break;
  }
  return have;
}

/**
 * How much of the whole download a paused download has stored, in the bytes install() counts:
 * the runtime comes first, so once there is some of the model, the runtime is stored too.
 */
export async function pausedBytes() {
  const have = await downloadedBytes();
  return have ? RUNTIME.size + have : 0;
}

/**
 * Downloads the runtime (26 MB) and the model (2.4 GB), carrying on from a paused download,
 * then checks the model. onProgress(done, total, phase): phase 'download' counts bytes of
 * both; 'check' counts bytes of the model read back.
 */
export async function install(onProgress, signal) {
  const have = await downloadedBytes();
  const est = await navigator.storage?.estimate?.().catch(() => null);
  const need = AI_BYTES - have + 200e6;
  if (est?.quota && est.quota - (est.usage || 0) < need) {
    const free = ((est.quota - (est.usage || 0)) / 1e9).toFixed(1);
    throw new Error(`not enough free space: it needs ${(need / 1e9).toFixed(1)} GB more and the browser allows ${free} GB`);
  }
  const files = await caches.open(RUNTIME_CACHE);
  let got = 0; // runtime bytes so far: on a slow connection the runtime alone takes minutes
  let shown = 0;
  for (const f of RUNTIME.files) {
    const url = abs(f);
    if (await files.match(url)) continue;
    const res = await fetch(url, { cache: 'no-store', signal });
    if (!res.ok || !res.body) throw new Error(`couldn’t download ${f} (HTTP ${res.status})`);
    const counted = res.body.pipeThrough(new TransformStream({
      transform(chunk, out) {
        got += chunk.byteLength;
        if (Date.now() - shown > 200) {
          shown = Date.now();
          onProgress?.(have + Math.min(got, RUNTIME.size), AI_BYTES, 'download');
        }
        out.enqueue(chunk);
      },
    }));
    // Scripts and WebAssembly are only run with the right type, so the type is kept.
    await files.put(url, new Response(counted, { headers: { 'Content-Type': res.headers.get('Content-Type') || '' } }));
  }
  onProgress?.(RUNTIME.size + have, AI_BYTES, 'download');
  try { await navigator.storage?.persist?.(); } catch { /* optional */ }
  await modelDir(true);
  await call('install', { model: await modelSource() }, {
    onProgress: (p) => (p.phase === 'check'
      ? onProgress?.(p.loaded, p.total, 'check')
      : onProgress?.(RUNTIME.size + Math.min(p.loaded || 0, AI_MODEL.size), AI_BYTES, 'download')),
  }, signal, 'abort');
}

/** Removes the model (or a paused download of it) and the runtime from this device. */
export async function remove() {
  reset(new Error('the AI writer was removed'));
  // The stopped worker lets go of the file a moment later.
  for (let i = 0; i < 5; i++) {
    try {
      await (await navigator.storage.getDirectory()).removeEntry(MODEL_DIR, { recursive: true });
      break;
    } catch (e) {
      if (e?.name === 'NotFoundError') break;
      await new Promise((r) => { setTimeout(r, 400); });
    }
  }
  try { await navigator.storageBuckets?.delete?.(OLD_STORE); } catch { /* not supported */ }
  await caches.delete(OLD_STORE);
  await caches.delete(RUNTIME_CACHE);
}

// ── Running ──────────────────────────────────────────────────────
/** Loads the model onto the graphics chip (once). onProgress gets { loaded, total, source }. */
export function start(onProgress) {
  if (!started) {
    started = (async () => {
      // Never download 2.4 GB without being asked: only start a model that is stored.
      if (!(await isInstalled())) {
        const err = new Error('the AI writer’s files are no longer on this device');
        err.name = 'NotInstalled';
        throw err;
      }
      return call('start', {
        model: await modelSource(),
        wasmDir: abs(RUNTIME.wasmDir),
        preface: PREFACE,
        maxNumTokens: MAX_TOKENS,
        sampler: SAMPLER,
        maxOutputTokens: MAX_OUTPUT,
        engineOptions: ENGINE_OPTIONS,
      }, { onProgress });
    })();
    started.catch(() => { started = null; });
  }
  return started;
}

export const isStarted = () => !!started;

let queue = Promise.resolve();
/**
 * Writes the versions of one sentence in one context: { versions: [{ text, tip }], ms }.
 * Requests run one at a time, in order. onPartial(versions) follows the answer as it grows.
 */
export function write(req, onPartial, signal) {
  const job = queue.then(async () => {
    if (signal?.aborted) throw abortError();
    await start();
    const r = await call('write', { text: requestText(req) }, {
      onPartial: (text) => onPartial?.(parseVersions(text)),
    }, signal, 'cancel');
    if (r.cancelled || signal?.aborted) throw abortError();
    return { versions: parseVersions(r.text), raw: r.text, ms: r.ms, firstMs: r.firstMs, tokens: r.tokens };
  });
  queue = job.catch(() => {});
  return job;
}

/** Frees the graphics memory; the next request loads the model again. */
export async function stop() {
  if (!worker) return;
  try { await call('stop'); } catch { /* stopping anyway */ }
  reset(new Error('the AI writer was stopped'));
}
