// The AI writer's worker: runs Gemma 4 with Google's LiteRT-LM runtime on the graphics chip
// (WebGPU), away from the page, so typing and scrolling stay smooth while it loads and writes.
// js/ai.js sends it messages; each answer carries the id of the message it answers.
import { Backend, Engine, getOrLoadGlobalLiteRtLm } from '../vendor/litert-lm/litert-lm.js';
import { Sha256 } from './sha256.js';
import { PART_BYTES, modelParts } from './ai-models.js';

let engine = null;
let starting = null;
// A conversation that has read the instructions and examples, and has never been used or
// cloned. Each request takes it and leaves a clone of it for the next one: the runtime can't
// clone the same conversation twice (the second time fails with "Dependency task … is invalid").
let spare = null;
let conversationConfig = null; // to make a new spare if a clone ever fails
let prefaceTokens = 0;
let voice = false; // whether the engine was started with its audio encoder (voice input)
let job = null; // the answer being written: { id, conv, cancelled }
const controllers = new Map(); // download id → AbortController
const cancelledEarly = new Set(); // answers cancelled before they started

const send = (m) => self.postMessage(m);
const describe = (e) => String(e?.message || e || 'unknown error').replace(/\s+/g, ' ').slice(0, 400);
const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });
const loadProgress = (id) => (p) => send({
  type: 'progress', id, phase: 'load', loaded: p.loadedBytes, total: p.totalBytes ?? 0,
});

// ── The model file ───────────────────────────────────────────────
// It is kept in the site's private file storage (OPFS), in parts (see modelParts): browsers'
// caches refuse entries as big as its main section, and some cap one stored file at 2000 MiB.
// A small "<file>.ok" note is written once all the parts have been checked.
const DIR = 'ai-writer';
const dirHandle = async () => (await navigator.storage.getDirectory()).getDirectoryHandle(DIR, { create: true });

async function fileIn(dir, name) {
  try {
    return await (await dir.getFileHandle(name)).getFile();
  } catch {
    return null;
  }
}

async function readNote(dir, model) {
  try {
    const note = JSON.parse(await (await fileIn(dir, `${model.file}.ok`)).text());
    return note.sha256 === model.sha256 && note.size === model.size;
  } catch {
    return false;
  }
}

/** The stored, checked model as one Blob (its parts joined, nothing copied), or null. */
async function storedModel(model) {
  const dir = await dirHandle();
  if (!(await readNote(dir, model))) return null;
  const files = [];
  for (const part of modelParts(model)) {
    const f = await fileIn(dir, part.name);
    if (f?.size !== part.size) return null;
    files.push(f);
  }
  return new Blob(files);
}

/** How many bytes of the model are stored, counting full parts in order and the one after. */
async function storedBytes(dir, model) {
  let have = 0;
  for (const part of modelParts(model)) {
    const n = Math.min((await fileIn(dir, part.name))?.size || 0, part.size);
    have += n;
    if (n < part.size) break;
  }
  return have;
}

/** A problem that trying again won't fix (unlike a dropped connection). */
class Fatal extends Error {}

/** Writes the model's bytes in order, moving to the next part when one is full. */
class PartWriter {
  constructor(dir, model) {
    this.dir = dir;
    this.parts = modelParts(model);
    this.i = -1;
    this.at = 0;
    this.handle = null;
  }

  /** Carries on at `pos` (bytes from the start of the model). */
  async open(pos) {
    this.close();
    this.i = Math.min(Math.floor(pos / PART_BYTES), this.parts.length - 1);
    this.at = pos - this.i * PART_BYTES;
    const fh = await this.dir.getFileHandle(this.parts[this.i].name, { create: true });
    this.handle = await fh.createSyncAccessHandle();
    this.handle.truncate(this.at); // drops anything past this point
  }

  async write(bytes) {
    let off = 0;
    while (off < bytes.length) {
      const part = this.parts[this.i];
      if (this.at === part.size) {
        if (this.i + 1 >= this.parts.length) throw new Fatal('the download is bigger than the model should be');
        await this.open((this.i + 1) * PART_BYTES);
        continue;
      }
      const take = Math.min(part.size - this.at, bytes.length - off);
      const n = this.handle.write(bytes.subarray(off, off + take), { at: this.at });
      // A full disk shows up as a short (or nonsense) count rather than an error.
      if (n !== take) throw new Fatal('the browser wouldn’t store any more of it: the device may be out of space');
      this.at += take;
      off += take;
    }
  }

  close() {
    if (!this.handle) return;
    this.handle.flush();
    this.handle.close();
    this.handle = null;
  }
}

/**
 * Downloads the model, carrying on from where a paused download stopped, then checks its
 * SHA-256. Progress: { phase: 'download' | 'check', loaded, total }.
 */
async function install({ id, model }) {
  const controller = new AbortController();
  controllers.set(id, controller);
  const { signal } = controller;
  let sent = 0;
  const report = (phase, loaded, force) => {
    const now = performance.now();
    if (!force && now - sent < 200) return;
    sent = now;
    send({ type: 'progress', id, phase, loaded, total: model.size });
  };
  const dir = await dirHandle();
  const writer = new PartWriter(dir, model);
  try {
    if (await readNote(dir, model)) {
      send({ type: 'installed', id });
      return;
    }
    let have = await storedBytes(dir, model);
    report('download', have, true);
    let tries = 0;
    while (have < model.size) {
      signal.throwIfAborted();
      try {
        const res = await fetch(model.url, { headers: have ? { Range: `bytes=${have}-` } : {}, cache: 'no-store', signal });
        if (!res.ok) throw new Fatal(`couldn’t download the model (HTTP ${res.status})`);
        if (have && res.status !== 206) have = 0; // the server sent the whole file again
        await writer.open(have);
        const reader = res.body.getReader();
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          await writer.write(value);
          have += value.byteLength;
          tries = 0;
          report('download', have);
        }
        writer.close();
      } catch (e) {
        writer.close();
        if (signal.aborted || e instanceof Fatal || ++tries > 5) throw e;
        await sleep(1500 * tries); // a dropped connection: carry on from here
        have = await storedBytes(dir, model);
      }
    }
    report('download', have, true);

    const hash = new Sha256();
    const buf = new Uint8Array(8 << 20);
    let done = 0;
    for (const part of modelParts(model)) {
      const handle = await (await dir.getFileHandle(part.name)).createSyncAccessHandle();
      try {
        for (let at = 0; at < part.size;) {
          signal.throwIfAborted();
          const n = handle.read(buf, { at });
          if (!n || n > buf.length) throw new Error('couldn’t read the download back');
          hash.update(n === buf.length ? buf : buf.subarray(0, n));
          at += n;
          done += n;
          report('check', done);
          await sleep(0); // lets a "pause" message through
        }
      } finally {
        handle.close();
      }
    }
    if (hash.hex() !== model.sha256) {
      for (const part of modelParts(model)) await dir.removeEntry(part.name).catch(() => {});
      throw new Error('the download was damaged on the way, so it was deleted: please download it again');
    }
    const note = await (await dir.getFileHandle(`${model.file}.ok`, { create: true })).createSyncAccessHandle();
    try {
      note.truncate(0);
      note.write(new TextEncoder().encode(JSON.stringify({ sha256: model.sha256, size: model.size, checked: new Date().toISOString() })));
      note.flush();
    } finally {
      note.close();
    }
    send({ type: 'installed', id });
  } finally {
    writer.close();
    controllers.delete(id);
  }
}

/** Loads the model onto the graphics chip and reads the instructions once. */
async function start(m) {
  if (!starting) {
    starting = (async () => {
      const t0 = performance.now();
      const file = await storedModel(m.model);
      if (!file) { // checked before starting, so only if the browser cleared it meanwhile
        const err = new Error('the AI writer’s model is no longer on this device');
        err.name = 'NotInstalled';
        throw err;
      }
      await getOrLoadGlobalLiteRtLm(m.wasmDir);
      const options = {
        model: m.model,
        // Hands the runtime the stored file (and so its load progress): it never downloads here.
        modelCache: {
          name: DIR,
          get: async () => file,
          put: async () => { throw new Error('only the stored model is used'); },
        },
        maxNumTokens: m.maxNumTokens,
        onModelLoadProgress: loadProgress(m.id),
        ...(m.engineOptions || {}),
      };
      voice = false;
      if (m.voice) {
        // The model can listen too (its audio encoder), for voice input. If the device can't
        // run that part, the AI writer starts without it rather than not at all.
        try {
          engine = await Engine.create({ ...options, audioBackend: Backend.GPU });
          voice = true;
        } catch (e) {
          console.warn('AI writer: starting without voice input, which failed:', e);
        }
      }
      engine ??= await Engine.create(options);
      conversationConfig = {
        ...m.preface,
        samplerConfig: m.sampler,
        // Writing never needs the audio encoder: only the voice conversations turn it on.
        sessionConfig: { maxOutputTokens: m.maxOutputTokens, ...(voice ? { audioModalityEnabled: false } : {}) },
        thinkingConfig: { enableThinking: false },
        prefillPrefaceOnInit: true,
      };
      spare = await engine.createConversation(conversationConfig);
      prefaceTokens = await spare.getTokenCount().catch(() => 0);
      return Math.round(performance.now() - t0);
    })();
    starting.catch(() => {
      starting = null;
      spare = null;
      const e = engine;
      engine = null;
      Promise.resolve().then(() => e?.close()).catch(() => {});
    });
  }
  const ms = await starting;
  const st = engine?.settings || {};
  send({
    type: 'ready', id: m.id, ms,
    info: { prefaceTokens, voice, speculative: st.speculativeDecodingConfig, backend: st.backend },
  });
}

/** Takes the spare conversation for one answer, leaving a clone of it as the next spare. */
async function takeSpare() {
  if (!spare) throw new Error('the AI writer has not started');
  const conv = spare;
  spare = null;
  try {
    spare = await conv.clone();
  } catch (e) {
    console.warn('AI writer: making a new conversation, as cloning failed:', e);
    spare = null;
    Promise.resolve().then(() => conv.close()).catch(() => {});
    const fresh = await engine.createConversation(conversationConfig);
    spare = await fresh.clone();
    return fresh;
  }
  return conv;
}

/** Writes one answer, sending the text as it grows. */
async function write({ id, text }) {
  if (cancelledEarly.delete(id)) {
    send({ type: 'done', id, text: '', cancelled: true, ms: 0, firstMs: 0 });
    return;
  }
  const conv = await takeSpare();
  if (cancelledEarly.delete(id)) { // cancelled while the clone was being made
    Promise.resolve().then(() => conv.close()).catch(() => {});
    send({ type: 'done', id, text: '', cancelled: true, ms: 0, firstMs: 0 });
    return;
  }
  job = { id, conv, cancelled: false };
  const t0 = performance.now();
  let first = 0;
  let out = '';
  try {
    for await (const chunk of conv.sendMessageStream(text)) {
      if (job.cancelled) break;
      const parts = typeof chunk.content === 'string' ? [{ type: 'text', text: chunk.content }] : (chunk.content ?? []);
      for (const p of parts) if (p.type === 'text' && p.text) out += p.text;
      if (out && !first) first = performance.now();
      send({ type: 'partial', id, text: out });
    }
    const ms = Math.round(performance.now() - t0);
    const tokens = await conv.getTokenCount().catch(() => 0); // the whole conversation so far
    send({
      type: 'done', id, text: out, cancelled: job.cancelled,
      ms, firstMs: first ? Math.round(first - t0) : 0, tokens,
    });
  } finally {
    job = null;
    Promise.resolve().then(() => conv.close()).catch(() => {});
  }
}

/** Writes down what was said in a recording (WAV bytes), in a short conversation of its own. */
async function transcribe({ id, audio, prompt }) {
  if (!engine) throw new Error('the AI writer has not started');
  if (!voice) {
    const e = new Error('voice input can’t run on this device');
    e.name = 'NoVoice';
    throw e;
  }
  if (cancelledEarly.delete(id)) {
    send({ type: 'done', id, text: '', cancelled: true, ms: 0, firstMs: 0 });
    return;
  }
  const conv = await engine.createConversation({
    samplerConfig: { temperature: 0, k: 1, p: 1 }, // the most likely words, nothing invented
    sessionConfig: { maxOutputTokens: 400, audioModalityEnabled: true },
    thinkingConfig: { enableThinking: false },
  });
  job = { id, conv, cancelled: false };
  const t0 = performance.now();
  let first = 0;
  let out = '';
  try {
    const message = { role: 'user', content: [{ type: 'audio', data: audio }, { type: 'text', text: prompt }] };
    for await (const chunk of conv.sendMessageStream(message)) {
      if (job.cancelled) break;
      const parts = typeof chunk.content === 'string' ? [{ type: 'text', text: chunk.content }] : (chunk.content ?? []);
      for (const p of parts) if (p.type === 'text' && p.text) out += p.text;
      if (out && !first) first = performance.now();
      send({ type: 'partial', id, text: out });
    }
    send({
      type: 'done', id, text: out, cancelled: job.cancelled,
      ms: Math.round(performance.now() - t0), firstMs: first ? Math.round(first - t0) : 0,
    });
  } finally {
    job = null;
    Promise.resolve().then(() => conv.close()).catch(() => {});
  }
}

function cancel(id) {
  if (job?.id !== id) {
    cancelledEarly.add(id); // not started yet
    return;
  }
  job.cancelled = true;
  try { job.conv.cancel(); } catch { /* already finished */ }
}

async function stop() {
  const [b, e] = [spare, engine];
  spare = null;
  engine = null;
  starting = null;
  voice = false;
  await Promise.resolve().then(() => b?.close()).catch(() => {});
  await Promise.resolve().then(() => e?.close()).catch(() => {});
}

self.onmessage = async ({ data: m }) => {
  try {
    if (m.type === 'install') await install(m);
    else if (m.type === 'abort') controllers.get(m.id)?.abort();
    else if (m.type === 'start') await start(m);
    else if (m.type === 'write') await write(m);
    else if (m.type === 'transcribe') await transcribe(m);
    else if (m.type === 'cancel') cancel(m.id);
    else if (m.type === 'stop') {
      await stop();
      send({ type: 'stopped', id: m.id });
    }
  } catch (e) {
    send({ type: 'error', id: m.id, message: describe(e), name: e?.name || '' });
  }
};
