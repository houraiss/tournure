// Voice input: records the microphone and hands back a 16 kHz mono WAV, which the AI writer's
// model turns into text on this device. Nothing is sent anywhere.

const RATE = 16000;
export const MAX_MS = 30000; // longer recordings stop by themselves

export const canRecord = () => !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder
  && (window.AudioContext || window.webkitAudioContext) && window.OfflineAudioContext);

/**
 * Starts recording (the browser asks for the microphone the first time).
 * Returns { stop(), cancel(), done }: `done` gives the WAV (an ArrayBuffer) once stopped,
 * by stop() or after MAX_MS. onTick(ms) follows the time.
 */
export async function record({ onTick } = {}) {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
  });
  const type = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus']
    .find((t) => MediaRecorder.isTypeSupported?.(t)) || '';
  const rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
  const chunks = [];
  let cancelled = false;
  rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
  const stopped = new Promise((resolve) => { rec.onstop = resolve; });
  const t0 = performance.now();
  const ticker = setInterval(() => onTick?.(performance.now() - t0), 200);
  const limit = setTimeout(() => stop(), MAX_MS);
  function stop() {
    if (rec.state !== 'inactive') rec.stop();
  }
  const done = stopped.then(async () => {
    clearInterval(ticker);
    clearTimeout(limit);
    for (const t of stream.getTracks()) t.stop();
    if (cancelled) throw new DOMException('Recording cancelled', 'AbortError');
    return toWav(new Blob(chunks, { type: rec.mimeType || type }));
  });
  rec.start(250);
  return {
    stop,
    cancel() {
      cancelled = true;
      stop();
    },
    done,
  };
}

/** Decodes the recording, mixes it to one channel at 16 kHz, and writes it as a WAV file. */
export async function toWav(blob) {
  const AC = window.AudioContext || window.webkitAudioContext;
  const ctx = new AC();
  let audio;
  try {
    audio = await ctx.decodeAudioData(await blob.arrayBuffer());
  } finally {
    ctx.close?.();
  }
  const frames = Math.max(1, Math.ceil(audio.duration * RATE));
  const off = new OfflineAudioContext(1, frames, RATE);
  const src = off.createBufferSource();
  src.buffer = audio;
  src.connect(off.destination);
  src.start();
  const pcm = (await off.startRendering()).getChannelData(0);
  let peak = 0;
  for (let i = 0; i < pcm.length; i++) peak = Math.max(peak, Math.abs(pcm[i]));
  if (peak < 0.01) {
    const err = new Error('nothing was heard');
    err.name = 'Silence';
    throw err;
  }
  return encodeWav(pcm, RATE, Math.min(4, 0.9 / peak)); // a quiet recording is made louder
}

function encodeWav(pcm, rate, gain = 1) {
  const buf = new ArrayBuffer(44 + pcm.length * 2);
  const v = new DataView(buf);
  const text = (at, s) => { for (let i = 0; i < s.length; i++) v.setUint8(at + i, s.charCodeAt(i)); };
  text(0, 'RIFF');
  v.setUint32(4, 36 + pcm.length * 2, true);
  text(8, 'WAVE');
  text(12, 'fmt ');
  v.setUint32(16, 16, true); // format chunk size
  v.setUint16(20, 1, true); // PCM
  v.setUint16(22, 1, true); // one channel
  v.setUint32(24, rate, true);
  v.setUint32(28, rate * 2, true); // bytes a second
  v.setUint16(32, 2, true); // bytes a frame
  v.setUint16(34, 16, true); // bits a sample
  text(36, 'data');
  v.setUint32(40, pcm.length * 2, true);
  for (let i = 0; i < pcm.length; i++) {
    const x = Math.max(-1, Math.min(1, pcm[i] * gain));
    v.setInt16(44 + i * 2, x < 0 ? x * 0x8000 : x * 0x7fff, true);
  }
  return buf;
}

// ── Without the AI writer: the browser's own speech recognition, only if it runs on the device ──
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

/** 'available', 'downloadable', 'downloading' or 'unavailable', for on-device recognition only. */
export async function localSpeech(lang) {
  if (!SR?.available) return 'unavailable';
  try {
    return await SR.available({ langs: [lang], processLocally: true });
  } catch {
    return 'unavailable';
  }
}

/** Asks the browser to get its offline speech pack for a language (it downloads it itself). */
export async function installLocalSpeech(lang) {
  try {
    return !!(await SR?.install?.({ langs: [lang], processLocally: true }));
  } catch {
    return false;
  }
}

/** Listens with on-device recognition. Returns { stop(), done }; onText(text) follows the words. */
export function listenLocally(lang, onText) {
  const r = new SR();
  r.lang = lang;
  r.processLocally = true;
  r.interimResults = true;
  r.continuous = false;
  let text = '';
  r.onresult = (e) => {
    text = [...e.results].map((x) => x[0].transcript).join(' ').replace(/\s+/g, ' ').trim();
    onText?.(text);
  };
  const done = new Promise((resolve, reject) => {
    r.onerror = (e) => reject(Object.assign(new Error(e.error || 'speech recognition failed'), { name: e.error === 'not-allowed' ? 'NotAllowedError' : 'SpeechError' }));
    r.onend = () => resolve(text);
  });
  r.start();
  return { stop: () => r.stop(), done };
}
