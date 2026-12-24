// Tournure: the screens and behaviour of the offline translator.
import {
  CONTEXTS, BASE_CONTEXTS, CATEGORIES, ENTRIES, gendered, typo, categoryLabel, baseOf,
} from './phrasebook.js';
import {
  lookupEnglishAll, lookupFrench, meaningScore, register, looksFrench, looksEnglish, normEn, normFr,
} from './match.js';
import { frenchVersions, englishVersions, prepareEnglish, normKey } from './variants.js';
import { detectContext } from './detect.js';
import * as voiceIn from './voice.js';
import * as engine from './engine.js';
import * as ai from './ai.js';
import * as store from './store.js';

const APP_VERSION = '0.4';
const { state } = store;
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[c]);
const MB = (n) => `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)} MB`;
const GB = (n) => `${(n / 1e9).toFixed(1)} GB`;
const SIZE = (n) => (n >= 1e9 ? GB(n) : MB(n));

const CTX = Object.fromEntries(CONTEXTS.map((c) => [c.key, c]));
const CTX_KEYS = CONTEXTS.map((c) => c.key);
const BASE_KEYS = BASE_CONTEXTS.map((c) => c.key);
const TOTAL_PACKS = engine.packSize('enfr') + engine.packSize('fren');
const TABS = ['translate', 'phrasebook', 'saved', 'settings'];
const canSpeak = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent)
  || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isAndroid = /android/i.test(navigator.userAgent);
const isComputer = !isIOS && !isAndroid;
const isMac = isComputer && /mac/i.test(navigator.platform || navigator.userAgent);
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const THEME_COLORS = { light: '#f4f2ee', dark: '#161412' };

const ICONS = {
  translate: '<path d="M4 4h11a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H9l-4 3v-3H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/><path d="M20 9a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-1v3l-4-3h-4a2 2 0 0 1-2-2v-1"/>',
  book: '<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z"/><path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3"/>',
  bookmark: '<path d="M7 3h10a1 1 0 0 1 1 1v17l-6-4-6 4V4a1 1 0 0 1 1-1z"/>',
  sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  swap: '<path d="M4 8h15l-3.5-3.5M20 16H5l3.5 3.5"/>',
  speak: '<path d="M4 9.5v5h3.5L12 18V6L7.5 9.5H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M15 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h3"/>',
  paste: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4.5V3h6v1.5M9 10h6M9 14h4"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5v.01"/>',
  download: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>',
  bulb: '<path d="M9.5 18h5M10.5 21h3"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1.1 2V16h5v-.2c.1-.8.5-1.5 1.1-2A6 6 0 0 0 12 3z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M2.5 12h2M19.5 12h2M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
  moon: '<path d="M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10z"/>',
  auto: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor" stroke="none"/>',
  share: '<path d="M12 3v11M8.5 6.5 12 3l3.5 3.5"/><path d="M8.5 10H7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-1.5"/>',
  addbox: '<rect x="4" y="4" width="16" height="16" rx="3.5"/><path d="M12 8.5v7M8.5 12h7"/>',
  dots: '<circle cx="12" cy="5.5" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="12" cy="18.5" r="1.2" fill="currentColor"/>',
  chevron: '<path d="M9.5 6l6 6-6 6"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  spark: '<path d="M11 3.5l1.9 4.8 4.8 1.9-4.8 1.9L11 17l-1.9-4.9-4.8-1.9 4.8-1.9z"/><path d="M18.5 14.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.3-4.9L4 8"/><path d="M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.3 4.9L20 16"/><path d="M20 20v-4h-4"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>',
  stop: '<rect x="7" y="7" width="10" height="10" rx="2.5" fill="currentColor" stroke="none"/>',
};
const icon = (name) => `<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;

const els = {
  input: $('#input'), result: $('#result'), setup: $('#setup'), recent: $('#recent'), install: $('#install'),
  contexts: $('#contexts'), contextHint: $('#context-hint'), insights: $('#insights'), voice: $('#voice-btn'),
  fromLang: $('#from-lang'), toLang: $('#to-lang'),
  status: $('#status'), toast: $('#toast'), paste: $('#paste-btn'),
  pbSearch: $('#pb-search'), pbCats: $('#pb-cats'), pbList: $('#pb-list'),
  savedList: $('#saved-list'), savedCount: $('#saved-count'), settings: $('#settings-body'),
  sheet: $('#sheet'), sheetBody: $('#sheet-body'),
};

let packs = {
  enfr: { have: 0, total: engine.packSize('enfr'), ready: false },
  fren: { have: 0, total: engine.packSize('fren'), ready: false },
};
let current = null; // what the result area shows
let generation = 0; // guards against late answers from an older request
let download = null; // { controller, done, total } while the packs download
let installPrompt = null;
let voices = [];
let pbCat = 'all';
let aiSupport = null; // what this device can run: see ai.support()
let aiDownload = null; // { controller, done, total, phase } while the AI writer downloads
let aiPartial = 0; // bytes a paused download has stored (runtime and model), as the bar counts them
let aiStarting = null; // { loaded, total } while its model loads onto the graphics chip
let aiBroken = ''; // why the AI writer couldn't start, if it failed in this session
let voice = null; // { phase: 'listening' | 'writing', ms, stop } while voice input runs
let aiHold = null; // { promise, release } while voice input runs: the AI writer's queue waits

// ── Helpers ─────────────────────────────────────────────────────
const frShown = (raw) => typo(gendered(raw, state.settings.gender));
const frSpoken = (raw) => gendered(raw, state.settings.gender === 'f' ? 'f' : 'm');
const plain = (s) => s.replace(/[\u00a0\u202f]/g, ' ').replace(/[’‘]/g, "'");
const packReady = (d) => (d === 'en-fr' ? packs.enfr.ready : packs.fren.ready);
const allReady = () => packs.enfr.ready && packs.fren.ready;
const remainingBytes = () => TOTAL_PACKS - packs.enfr.have - packs.fren.have;
const isVisible = (tab) => !$(`#view-${tab}`).hidden;
const aiUsable = () => !!aiSupport?.ok && state.settings.ai.installed && state.settings.ai.on && !aiBroken;
const srcLang = (c) => (c.dir === 'en-fr' ? 'en' : 'fr');
const lowerFirst = (s) => s.charAt(0).toLowerCase() + s.slice(1);

/** The contexts shown as chips: the AI writer's own only when it can be used, minus any hidden. */
function visibleContexts() {
  const hidden = state.settings.hiddenContexts || [];
  const list = CONTEXTS.filter((c) => (!c.ai || aiUsable()) && !hidden.includes(c.key)).map((c) => c.key);
  return list.length ? list : BASE_KEYS;
}

/** The context shown first: the one chosen, or the closest one that is shown. */
function ctxNow() {
  const k = state.settings.context;
  const shown = visibleContexts();
  if (shown.includes(k)) return k;
  return shown.includes(baseOf(k)) ? baseOf(k) : shown[0];
}

/**
 * Same words, ignoring capitals, punctuation and contractions: a "fix" that only changes those
 * ("We're" → "We are") isn't one. A missing apostrophe ("dont") still counts as a mistake.
 */
const CONTRACTIONS = [
  [/\bwon't\b/g, 'will not'], [/\bcan't\b/g, 'can not'], [/\bcannot\b/g, 'can not'], [/n't\b/g, ' not'],
  [/\bi'm\b/g, 'i am'], [/'re\b/g, ' are'], [/'ve\b/g, ' have'], [/'ll\b/g, ' will'], [/'d\b/g, ' would'],
  [/\b(it|that|what|where|who|how|there|here|he|she|let)'s\b/g, '$1 is'],
];
const sameWords = (a, b) => {
  const n = (s) => {
    let t = String(s).toLowerCase().replace(/[’‘`´]/g, "'");
    for (const [re, rep] of CONTRACTIONS) t = t.replace(re, rep);
    return t.replace(/[^\p{L}\p{N}' ]+/gu, ' ').replace(/\s+/g, ' ').trim();
  };
  return n(a) === n(b);
};

// ── Version sets ────────────────────────────────────────────────
// Every result is a "set": for each context, a list of { text, tip }; the first is shown first.
// The AI writer writes « désolé(e) » when the writer's gender isn't set; voices read « désolé ».
const INCLUSIVE = /\((?:e|es|s|ne|nes|le|les|se|ses|te|tes|ve|ves|euse|euses|rice|rices|trice|trices)\)/g;
const shownText = (set, text) => (set.lang === 'fr' ? frShown(text) : text);
const spokenText = (set, text) => (set.lang === 'fr' ? frSpoken(text).replace(INCLUSIVE, '') : text);

function versionsFor(set, ctx) {
  if (set.versions[ctx]?.length) return set.versions[ctx];
  if (set.versions[baseOf(ctx)]?.length) return set.versions[baseOf(ctx)];
  const k = CTX_KEYS.find((x) => set.versions[x]?.length);
  return k ? set.versions[k] : [];
}

const phraseSet = (entry) => ({ lang: 'fr', badge: 'Phrasebook', versions: { ...entry.v } });

// Several phrasebook sentences joined. Greetings and sign-offs ("Bonjour," "Cordialement,")
// get their own paragraph; a casual line with no final punctuation ends with a line break.
function compose(parts) {
  return parts.reduce((out, p, i) => {
    if (!i) return p;
    const prev = parts[i - 1].trim();
    const own = p.trim().endsWith(',') || prev.endsWith(',');
    return out + (own ? '\n\n' : /[.!?…;:]$/.test(prev) ? ' ' : '\n') + p;
  }, '');
}

function composeSet(entries) {
  // Tips come from the longest sentence: "Hi! Can you send me the report?" is about the request.
  const tipFrom = entries.reduce((a, e) => (e.en.length > a.en.length ? e : a), entries[0]);
  const versions = {};
  for (const k of BASE_KEYS) {
    const n = Math.min(3, Math.max(...entries.map((e) => e.v[k].length)));
    const seen = new Set();
    versions[k] = [];
    for (let j = 0; j < n; j++) {
      const text = compose(entries.map((e) => (e.v[k][j] || e.v[k][0]).text));
      if (seen.has(text)) continue;
      seen.add(text);
      versions[k].push({ text, tip: (tipFrom.v[k][j] || tipFrom.v[k][0]).tip });
    }
  }
  return { lang: 'fr', badge: 'Phrasebook', versions };
}

// ── Live examples: the version inside an email, a text or a conversation ──
const SCENES = {
  natural: 'Said your way, in your own tone',
  formal: 'At an office, with a client, or with someone older you don’t know',
  everyday: 'In a shop, at a café, with a neighbour or a colleague',
  friendly: 'With a friend or someone in your family',
};
const GREETING_START = /^(bonjour|bonsoir|salut|coucou|hello|hi|hey|dear|madame|monsieur|mesdames|cher|chère|chers|good (morning|afternoon|evening))(?![\p{L}])/iu;

function mailHtml(text, lang) {
  const t = text.trim();
  const fr = lang === 'fr';
  const hello = fr ? 'Bonjour Claire,' : 'Hi Claire,';
  const bye = fr ? 'Cordialement,' : 'Best regards,';
  const greets = GREETING_START.test(t);
  const signOff = !greets && t.length < 45 && /,$/.test(t) && !t.includes('\n');
  const body = '<p class="filler">…</p>';
  const p = (s) => `<p>${esc(s)}</p>`;
  let parts;
  if (signOff) parts = [p(hello), body, `<p>${esc(t)}<br>Alex</p>`];
  else if (greets && /,$/.test(t)) parts = [p(t), body, `<p>${esc(bye)}<br>Alex</p>`];
  else if (greets) parts = [p(t), `<p>${esc(bye)}<br>Alex</p>`];
  else parts = [p(hello), p(t), `<p>${esc(bye)}<br>Alex</p>`];
  return `<div class="mock mail">
    <div class="mail-head"><span>To</span>Claire Martin</div>
    <div class="mail-body" lang="${lang}">${parts.join('')}</div>
  </div>`;
}

function exampleHtml(ctx, text, lang) {
  let mock;
  let what;
  if (ctx === 'email' || ctx === 'business' || ctx === 'customer') {
    what = 'an email';
    mock = mailHtml(text, lang);
  } else if (ctx === 'social') {
    what = 'a post';
    mock = `<div class="mock post">
      <div class="post-top"><span class="avatar">A</span><span class="post-who"><strong>Alex</strong><small>@alex · 2 min</small></span></div>
      <p class="post-body" lang="${lang}">${esc(text)}</p>
      <div class="post-meta"><span>♡ 24</span><span>↻ 3</span><span>💬 5</span></div>
    </div>`;
  } else if (ctx === 'text' || ctx === 'slang') {
    what = 'a text message';
    mock = `<div class="mock sms">
      <div class="sms-top"><span class="avatar">L</span><span>Léa</span></div>
      <div class="sms-body"><p class="bubble me" lang="${lang}">${esc(text)}</p><span class="sms-meta">Delivered</span></div>
    </div>`;
  } else {
    what = 'a conversation';
    mock = `<div class="mock talk">
      <p class="scene">${esc(SCENES[ctx] || SCENES.everyday)}</p>
      <div class="talk-row"><span class="who">You</span><p class="bubble say" lang="${lang}">${esc(text)}</p></div>
    </div>`;
  }
  return `<details class="example" data-example${state.settings.showExample ? ' open' : ''}>
    <summary>See it in ${what}</summary>${mock}
  </details>`;
}

// ── Result rendering ────────────────────────────────────────────
function actionsHtml(o) {
  const saved = store.isSaved(o.src, o.text);
  return `<div class="actions">
    ${canSpeak ? `<button type="button" class="act" data-action="speak" data-lang="${o.lang}" data-text="${esc(o.speech || o.text)}">${icon('speak')}<span>Listen</span></button>` : ''}
    <button type="button" class="act" data-action="copy" data-text="${esc(o.text)}">${icon('copy')}<span>Copy</span></button>
    <button type="button" class="act${saved ? ' on' : ''}" data-action="save" aria-pressed="${saved}" data-src="${esc(o.src)}" data-text="${esc(o.text)}" data-speech="${esc(o.speech || '')}" data-label="${esc(o.label)}" data-dir="${o.dir}">${icon('bookmark')}<span>${saved ? 'Saved' : 'Save'}</span></button>
    ${o.again ? `<button type="button" class="act" data-action="ai-again" data-ctx="${o.again}" title="Ask the AI writer for new versions">${icon('refresh')}<span>Write again</span></button>` : ''}
  </div>`;
}

const tipHtml = (tip) => (tip ? `<p class="tip">${icon('bulb')}<span>${esc(tip)}</span></p>` : '');

function registerBadge(set, raw) {
  if (set.lang !== 'fr') return '';
  const r = register(gendered(raw, 'm'));
  if (r === 'tu') return '<span class="badge reg" title="Informal « tu »: friends, family, children">tu</span>';
  if (r === 'vous') return '<span class="badge reg" title="Polite « vous », or talking to several people">vous</span>';
  return '';
}

function versionCard(c, v, ctx, { featured = false, other = false } = {}) {
  const { set } = c;
  const text = shownText(set, v.text);
  const label = CTX[ctx].label;
  const byAI = !!(set.ai || set.by?.[ctx]);
  const badge = set.by?.[ctx] || set.badge;
  const again = featured && byAI && aiUsable() && c.ai?.ctx[ctx]?.state === 'done' ? ctx : '';
  const head = other
    ? `<button type="button" class="ctx-btn" data-action="context" data-ctx="${ctx}" data-scroll="1" aria-label="Show ${esc(label)} first">${esc(label)}${icon('chevron')}</button>`
    : `<span class="ctx">${esc(label)}</span>`;
  return `<article class="card ${featured ? 'result featured' : 'variant'}${other ? ' other' : ''}">
    <div class="v-head">${head}<span class="badges">${registerBadge(set, v.text)}${featured ? `<span class="badge${byAI ? ' ai' : ''}">${esc(badge)}</span>` : ''}</span></div>
    <p class="${set.lang}${featured ? ' big' : ''}" lang="${set.lang}">${esc(text)}</p>
    ${tipHtml(v.tip)}
    ${actionsHtml({ text, speech: spokenText(set, v.text), lang: set.lang, src: c.src, label: `${label} · ${badge}`, dir: c.dir, again })}
    ${featured && (c.kind === 'model' || set.by?.[ctx]) ? checkHtml(c, ctx) : ''}
    ${featured ? exampleHtml(ctx, text, set.lang) : ''}
  </article>`;
}

function frFoundHtml(c) {
  const labels = c.ctxs.map((k) => CTX[k].label);
  const which = labels.length > 1 ? `${labels.slice(0, -1).join(', ')} and ${labels[labels.length - 1]}` : labels[0];
  return `<div class="card found">
    <p>Your French is the <strong>${esc(which)}</strong> version of this phrasebook sentence.</p>
    <button type="button" class="link-btn" data-action="open-entry" data-id="${c.id}">See every French version</button>
  </div>`;
}

function setHtml(c) {
  const { set } = c;
  const ctx = ctxNow();
  const slot = c.ai?.ctx[ctx];
  const own = !!set.versions[ctx]?.length;
  // The AI writer fills a set in context by context: one it is still writing shows the writing card.
  const failed = !own && slot?.state === 'error';
  const writing = !own && !failed && (set.ai || ['queued', 'writing'].includes(slot?.state));
  let html = '';
  if (failed) html += aiFailedCard(c, ctx) + draftHtml(c, true);
  else if (writing) html += writingCard(c, ctx) + draftHtml(c, false);
  else {
    const list = versionsFor(set, ctx);
    if (!list.length) return '';
    // A hand-written set has no version for the AI writer's own contexts: show the closest one.
    const shownCtx = own ? ctx : baseOf(ctx);
    if (!own && CTX[ctx].ai) html += closestHtml(ctx, set);
    const [main, ...more] = list;
    html += versionCard(c, main, shownCtx, { featured: true });
    if (c.kind === 'frphrase') html += frFoundHtml(c);
    if (more.length) {
      html += `<h2 class="section-title">More ways · ${esc(CTX[shownCtx].label)}</h2>
        <div class="variants">${more.map((v) => versionCard(c, v, shownCtx)).join('')}</div>`;
    }
  }
  const keys = visibleContexts();
  const others = keys.filter((k) => k !== ctx && set.versions[k]?.length);
  const pending = keys.filter((k) => k !== ctx && !set.versions[k]?.length
    && ['queued', 'writing'].includes(c.ai?.ctx[k]?.state));
  if (others.length || pending.length) {
    html += `<h2 class="section-title">Other contexts</h2>
      <div class="variants">${others.map((k) => versionCard(c, set.versions[k][0], k, { other: true })).join('')}${pending.map((k) => pendingCard(c, k)).join('')}</div>`;
  }
  return html;
}

/** For a set without the AI writer's own contexts (the phrasebook's, or the quick translation). */
function closestHtml(ctx, set) {
  const label = CTX[ctx].label;
  const from = set.badge === 'Phrasebook' ? 'The phrasebook has' : 'The quick translation has';
  return `<div class="notice-inline">${icon('spark')}<span>${from} no ${esc(label)} version of this sentence, so this is its ${esc(CTX[baseOf(ctx)].label)} one.</span>
    ${aiUsable() ? `<button type="button" class="link-btn" data-action="ai-write-ctx" data-ctx="${ctx}">Write a ${esc(label)} version</button>` : ''}</div>`;
}

// ── AI writer: what shows while it writes ───────────────────────
function aiStatusText(c, ctx) {
  if (aiStarting) {
    const pct = aiStarting.total ? Math.round((aiStarting.loaded / aiStarting.total) * 100) : 0;
    return `Starting the AI writer${pct ? ` · ${pct}%` : ''}. The first start after opening the app takes a little while.`;
  }
  if (c.ai?.read?.state === 'writing') return 'Reading your sentence first…';
  if (c.ai?.ctx[ctx]?.state === 'writing') return `Writing the versions for ${CTX[ctx].label}…`;
  if (c.ai?.rephrase?.state === 'writing') return 'Finding other ways to say your sentence first…';
  const busy = CTX_KEYS.find((k) => c.ai?.ctx[k]?.state === 'writing');
  return busy ? `Finishing the versions for ${CTX[busy].label} first…` : 'Waiting for the AI writer…';
}

const streamText = (c, ctx) => {
  const first = c.ai?.ctx[ctx]?.partial?.[0]?.text || '';
  return first ? shownText(c.set, aiClean(first, c.set.lang)) : '';
};

function writingCard(c, ctx) {
  const { lang } = c.set;
  const text = streamText(c, ctx);
  return `<article class="card result featured writing">
    <div class="v-head"><span class="ctx">${esc(CTX[ctx].label)}</span><span class="badges"><span class="badge ai">AI writer</span></span></div>
    <p class="${lang} big stream${text ? '' : ' empty'}" lang="${lang}" data-ai-stream>${esc(text)}</p>
    <p class="working"><span class="spinner"></span><span data-ai-status>${esc(aiStatusText(c, ctx))}</span></p>
  </article>`;
}

function aiFailedCard(c, ctx) {
  return `<article class="card result featured">
    <div class="v-head"><span class="ctx">${esc(CTX[ctx].label)}</span><span class="badges"><span class="badge ai">AI writer</span></span></div>
    <p class="error-text">The AI writer stopped before writing these (${esc(c.aiError || 'unknown reason')}).</p>
    <button type="button" class="secondary" data-action="${aiUsable() ? 'ai-resume' : 'translate'}">Try again</button>
  </article>`;
}

/** The quick, closer-to-literal translation, shown while the AI writer works. */
function draftHtml(c, failed = false) {
  const v = c.draft && versionsFor(c.draft, ctxNow())[0];
  if (!v) return '';
  return `<div class="card draft">
    <p class="draft-label">${failed ? 'Quick translation' : 'Quick draft while the AI writes'} (closer to word for word)</p>
    <p class="${c.draft.lang}" lang="${c.draft.lang}">${esc(shownText(c.draft, v.text))}</p>
  </div>`;
}

function pendingCard(c, k) {
  const now = c.ai.ctx[k].state === 'writing';
  return `<article class="card variant other pending">
    <div class="v-head"><button type="button" class="ctx-btn" data-action="context" data-ctx="${k}" data-scroll="1" aria-label="Show ${esc(CTX[k].label)} first">${esc(CTX[k].label)}${icon('chevron')}</button>
    <span class="badges"><span class="badge">${now ? 'Writing…' : 'Coming up'}</span></span></div>
  </article>`;
}

/** Updates the growing text in place, without redrawing the whole result. */
function updateStream(c, ctx) {
  if (c !== current || ctx !== ctxNow()) return;
  const el = $('[data-ai-stream]', els.result);
  if (el) {
    const text = streamText(c, ctx);
    el.textContent = text;
    el.classList.toggle('empty', !text);
  }
  const st = $('[data-ai-status]', els.result);
  if (st) st.textContent = aiStatusText(c, ctx);
}

function checkHtml(c, ctx) {
  // An AI set is checked context by context: its main version, translated back.
  const aiSet = !!(c.set?.ai || c.set?.by?.[ctx]);
  const checking = aiSet ? c.checkingCtx === ctx : c.checking;
  const back = aiSet ? c.backs?.[ctx] : c.back;
  if (checking) return '<div class="check wait"><span class="spinner"></span><span>Checking the meaning…</span></div>';
  if (!back) return '';
  const toFr = c.dir === 'en-fr';
  // Against the corrected sentence when the AI writer fixed one, so a typo isn't counted as a change.
  const s = meaningScore(aiSet ? c.read?.fixed || c.src : c.input, back, toFr ? 'en' : 'fr');
  const [cls, title] = s >= 0.8 ? ['ok', 'Meaning check passed']
    : s >= 0.55 ? ['warn', 'Meaning check: close, worth a look'] : ['bad', 'Meaning check: it reads differently'];
  return `<div class="check ${cls}">${icon(cls === 'ok' ? 'check' : 'alert')}<div><strong>${title}</strong>
    <span>${aiSet ? 'This version' : 'The plain translation'}, back in ${toFr ? 'English' : 'French'}: “${esc(toFr ? back : typo(back))}”</span></div></div>`;
}

function downloadHtml() {
  if (download) {
    const pct = Math.round((download.done / download.total) * 100) || 0;
    return `<div class="progress" data-progress>
      <div class="bar"><span style="width:${pct}%"></span></div>
      <div class="progress-text"><span data-progress-text>${MB(download.done)} of ${MB(download.total)}</span>
      <button type="button" class="link-btn" data-action="stop-download">Pause</button></div>
    </div>`;
  }
  return `<button type="button" class="primary" data-action="download">${icon('download')}<span>Download · ${MB(remainingBytes())}</span></button>`;
}

function similarHtml(list) {
  if (!list?.length) return '';
  return `<h2 class="section-title">In your phrasebook</h2>
    <div class="similar">${list.map((s) => `<button type="button" class="similar-item" data-action="open-entry" data-id="${s.id}">
      <span lang="en">${esc(s.entry.en)}</span><span class="similar-hint">5 contexts ›</span></button>`).join('')}</div>`;
}

function modelHtml(c) {
  const toFr = c.dir === 'en-fr';
  const outName = toFr ? 'French' : 'English';
  let html = '';
  if (c.needPacks) {
    html += `<article class="card result notice">
      <h2 class="notice-title">This one needs the offline packs</h2>
      <p class="muted">It isn't in the phrasebook. With the packs (${MB(TOTAL_PACKS)}, downloaded once), any sentence translates right here on the device, without internet.</p>
      ${downloadHtml()}
    </article>`;
  } else if (c.error) {
    html += `<article class="card result">
      <div class="v-head"><span class="ctx">${outName}</span></div>
      <p class="error-text">Something went wrong: ${esc(c.error)}.</p>
      <button type="button" class="secondary" data-action="translate">Try again</button>
    </article>`;
  } else if (!c.set) {
    html += `<article class="card result">
      <div class="v-head"><span class="ctx">${outName}</span><span class="badge">Offline model</span></div>
      <p class="working"><span class="spinner"></span><span>Translating on this device…${engine.isWarm() ? '' : ' The first one takes a few seconds.'}</span></p>
    </article>`;
  } else {
    if (c.aiFailed) {
      html += `<div class="notice-inline">${icon('alert')}<span>The AI writer stopped (${esc(c.aiError)}), so this is the quick translation.</span>
        <button type="button" class="link-btn" data-action="translate">Try again</button></div>`;
    }
    html += setHtml(c);
    html += c.set.ai
      ? `<p class="info">Written on this device by the AI writer (${esc(ai.current().name)}), for each context. It can still slip: for anything important, read the meaning check.</p>`
      : `<p class="info">Translated on this device, then rewritten for each context. For anything important, read the meaning check above.</p>`;
  }
  return html + aiPromoHtml(c) + similarHtml(c.similar);
}

/** Under a quick translation: where to get natural versions, on devices that can run the AI writer. */
function aiPromoHtml(c) {
  const a = state.settings.ai;
  if (c.set?.ai || c.needPacks || !aiSupport?.ok || aiDownload) return '';
  if (a.installed) {
    return a.on && aiBroken && !c.aiFailed
      ? `<p class="info">The AI writer couldn’t start on this device, so this is the quick translation. <a class="link-btn" href="#settings">Details</a></p>` : '';
  }
  if (a.dismissed) return '';
  return `<div class="card ai-promo">${icon('spark')}<div>
    <p><strong>Want it the way a native speaker would say it?</strong> The AI writer writes natural versions for each context, right on this device, instead of word for word.</p>
    <a class="link-btn" href="#settings">Get the AI writer · ${GB(ai.bytesFor())}</a></div></div>`;
}

function metaHtml(c) {
  if (c.kind === 'phrase') return `<p class="meta">From your phrasebook · ${esc(categoryLabel[c.entry.cat])}</p>`;
  if (c.kind === 'compose') return `<p class="meta">Put together from ${c.entries.length} phrasebook sentences.</p>`;
  if (c.kind === 'frphrase') return `<p class="meta">English versions of the phrasebook sentence “${esc(c.entry.en)}”</p>`;
  return '';
}

function wrongLangHtml(d) {
  const lang = d === 'en-fr' ? 'French' : 'English';
  const other = d === 'en-fr' ? 'French → English' : 'English → French';
  return `<div class="notice-inline">${icon('alert')}<span>This looks like ${lang}.</span>
    <button type="button" class="link-btn" data-action="flip-translate">Translate ${other}</button></div>`;
}

function renderResult() {
  const c = current;
  renderInsights();
  if (!c) {
    els.result.innerHTML = '';
    renderRecent();
    return;
  }
  els.recent.innerHTML = '';
  let html = c.wrongLang ? wrongLangHtml(c.dir) : '';
  html += c.kind === 'model' ? modelHtml(c) : setHtml(c) + metaHtml(c);
  els.result.innerHTML = html;
}

function currentOutput() {
  const c = current;
  if (!c?.set) return null;
  const v = versionsFor(c.set, ctxNow())[0];
  return v ? plain(shownText(c.set, v.text)) : null;
}

// ── Translating ─────────────────────────────────────────────────
async function runTranslate() {
  const src = els.input.value.trim();
  if (!src) {
    els.input.focus();
    return;
  }
  const gen = ++generation;
  const d = state.settings.dir;
  dropAI();
  store.addHistory(src, d);

  if (d === 'en-fr') {
    const hit = lookupEnglishAll(src);
    if (hit.kind === 'phrase') current = { kind: 'phrase', dir: d, src, entry: hit.entry, set: phraseSet(hit.entry) };
    else if (hit.kind === 'compose') current = { kind: 'compose', dir: d, src, entries: hit.entries, set: composeSet(hit.entries) };
    else {
      const prep = prepareEnglish(src);
      current = { kind: 'model', dir: d, src, prep, input: prep.core || src, similar: hit.similar, wrongLang: looksFrench(src) };
    }
  } else {
    const hit = lookupFrench(src);
    if (hit) {
      current = {
        kind: 'frphrase', dir: d, src, entry: hit.entry, id: hit.id, ctxs: hit.ctxs,
        set: { lang: 'en', badge: 'Phrasebook', ...englishVersions(hit.entry.en) },
      };
    } else current = { kind: 'model', dir: d, src, input: src, similar: [], wrongLang: looksEnglish(src) };
  }
  current.gen = gen;
  current.guess = detectContext(src, d === 'en-fr' ? 'en' : 'fr');
  if (current.kind !== 'model') {
    // The AI writer can still add, when asked, the contexts the phrasebook doesn't have.
    if (aiUsable()) {
      current.ai = newAiState(false);
      current.backs = {};
    }
    renderContexts();
    renderResult();
    return;
  }
  const c = current;
  c.useAI = aiUsable();
  if (!c.useAI && !packReady(d)) {
    c.needPacks = true;
    renderResult();
    return;
  }
  if (c.useAI) {
    // The AI writer reads the sentence, then fills this set in one context at a time (aiWriteAll).
    c.set = { lang: d === 'en-fr' ? 'fr' : 'en', badge: 'AI writer', ai: true, versions: {} };
    c.ai = newAiState(true);
    c.backs = {};
    aiWriteAll(c, gen);
  }
  renderContexts();
  renderResult();
  if (!packReady(d)) return;

  const [from, to] = d === 'en-fr' ? ['en', 'fr'] : ['fr', 'en'];
  try {
    const out = (await engine.translate(plain(c.input), from, to)).trim();
    if (gen !== generation) return;
    const quick = d === 'en-fr'
      ? { lang: 'fr', badge: 'Offline model', ...frenchVersions(out, { en: c.input, prep: c.prep }) }
      : { lang: 'en', badge: 'Offline model', ...englishVersions(out) };
    if (c.useAI && !c.aiFailed) {
      // A draft to read while the AI writes, and the fallback if it stops.
      c.draft = quick;
      if (!c.set.versions[ctxNow()]?.length) renderResult();
      return;
    }
    c.set = quick;
    renderResult();
    quickCheck(c, gen);
  } catch (err) {
    if (gen !== generation || engine.isStale(err)) return;
    console.error(err);
    if (!c.set) c.error = err?.message || String(err);
    renderResult();
  }
}

/** The meaning check for a quick translation: translate it back and compare. */
async function quickCheck(c, gen) {
  const d = c.dir;
  c.checking = state.settings.meaningCheck && packReady(d === 'en-fr' ? 'fr-en' : 'en-fr');
  if (!c.checking) return;
  renderResult();
  const [from, to] = d === 'en-fr' ? ['fr', 'en'] : ['en', 'fr'];
  try {
    const base = d === 'en-fr' ? gendered(c.set.base, 'm') : c.set.base;
    const back = (await engine.translate(plain(base), from, to)).trim();
    if (gen !== generation) return;
    c.back = back;
  } catch (err) {
    if (gen !== generation || engine.isStale(err)) return;
    console.warn('Meaning check failed:', err);
  }
  c.checking = false;
  renderResult();
}

// ── AI writer: writing the versions ────────────────────────────
/** Stops the AI writer working on the result that is being replaced. */
function dropAI() {
  current?.ai?.controller.abort();
}

/** French punctuation the model sometimes glues on (« réunion? »); typo() then spaces it properly. */
function aiClean(text, lang) {
  const t = String(text).trim();
  if (lang !== 'fr') return t;
  return t
    .replace(/([\p{L}\d)»])[\s\u00a0\u202f]*([?!;])(?=\s|$)/gu, '$1 $2')
    .replace(/([\p{L})»])[\s\u00a0\u202f]*:(?=\s)/gu, '$1 :') // not 10:30
    .replace(/«[\s\u00a0\u202f]*/g, '« ')
    .replace(/[\s\u00a0\u202f]*»/g, ' »');
}

/** The model's versions, cleaned: no repeats, nothing in the wrong language, at most 4. */
function aiVersions(list, lang) {
  const seen = new Set();
  const out = [];
  for (const v of list) {
    const text = aiClean(v.text, lang);
    const key = normKey(text);
    if (!key || seen.has(key)) continue;
    if (lang === 'fr' ? looksEnglish(text) && !looksFrench(text) : looksFrench(text) && !looksEnglish(text)) continue;
    seen.add(key);
    out.push({ text, tip: v.tip || '' });
  }
  return out.slice(0, 4);
}

/**
 * What the AI writer does for one result. Contexts go 'idle' (only when asked) or 'queued' →
 * 'writing' → 'done' or 'error'; `read` is the check of the sentence that comes first.
 */
function newAiState(queueAll) {
  return {
    controller: new AbortController(),
    ctx: Object.fromEntries(CTX_KEYS.map((k) => [k, { state: queueAll ? 'queued' : 'idle', partial: [], attempt: 1 }])),
    read: { state: queueAll && state.settings.ai.check ? 'queued' : 'off' },
    rephrase: { state: 'idle', sentences: [] },
  };
}

/** Next job: the context shown, then the best fit, then other ways to say it, then the rest. */
function nextAiJob(c) {
  const queued = (k) => c.ai.ctx[k]?.state === 'queued';
  const shown = ctxNow();
  if (queued(shown)) return shown;
  if (c.bestFit && queued(c.bestFit)) return c.bestFit;
  if (c.ai.rephrase.state === 'queued') return 'rephrase';
  const keys = visibleContexts();
  const i = Math.max(0, keys.indexOf(shown));
  return [...keys.slice(i + 1), ...keys.slice(0, i)].find(queued) || null;
}

function updateAIStartUI() {
  renderStatus();
  if (current?.ai) updateStream(current, ctxNow());
  if (isVisible('settings')) renderSettings();
}

/** Loads the model onto the graphics chip if it isn't there yet. */
function aiEnsureStarted() {
  if (ai.isStarted()) return ai.start();
  aiStarting = { loaded: 0, total: 0 };
  updateAIStartUI();
  const p = ai.start((prog) => {
    aiStarting = { loaded: prog.loaded || 0, total: prog.total || 0 };
    updateAIStartUI();
  });
  p.then(() => {
    aiStarting = null;
    updateAIStartUI();
  }, (err) => {
    aiStarting = null;
    if (err?.name === 'NotInstalled') {
      state.settings.ai.installed = false;
      store.persist();
    } else {
      aiBroken = err?.message || String(err);
      console.error('The AI writer could not start:', err);
    }
    refreshAIUI();
  });
  return p;
}

async function aiWriteAll(c, gen) {
  if (c.ai.running) return; // the running loop picks up whatever was queued
  c.ai.running = true;
  const { signal } = c.ai.controller;
  const live = () => gen === generation && current === c && !signal.aborted;
  try {
    try {
      await aiEnsureStarted();
    } catch (err) {
      if (live()) aiFail(c, err, gen);
      return;
    }
    while (aiHold) await aiHold.promise; // voice input first
    if (c.ai.read.state === 'queued' && live()) await aiReadSentence(c, gen);
    for (;;) {
      while (aiHold) await aiHold.promise;
      if (!live()) return;
      const job = nextAiJob(c);
      if (!job) return;
      if (job === 'rephrase') {
        await aiRephrase(c, gen);
        continue;
      }
      const k = job;
      const slot = c.ai.ctx[k];
      slot.state = 'writing';
      if (k === ctxNow()) updateStream(c, k); else renderResult();
      try {
        const req = {
          src: c.src, dir: c.dir, ctx: k, gender: state.settings.gender, meaning: c.read?.meaning,
          fixed: c.read?.fixed, wishes: state.settings.ai.wishes, attempt: slot.attempt,
        };
        const follow = (list) => {
          slot.partial = list;
          updateStream(c, k);
        };
        let r = await ai.write(req, follow, signal);
        if (!live()) return;
        let versions = aiVersions(r.versions, c.set.lang);
        if (!versions.length && req.meaning) {
          // Its own reading of a crude sentence ("…using a slur") can make the model refuse:
          // the sentence alone, it writes. So: once more, without that reading.
          slot.partial = [];
          r = await ai.write({ ...req, meaning: '', attempt: req.attempt + 1 }, follow, signal);
          if (!live()) return;
          versions = aiVersions(r.versions, c.set.lang);
        }
        if (!versions.length) throw new Error('its answer was empty');
        slot.state = 'done';
        c.set.versions[k] = versions;
        if (!c.set.ai) c.set.by = { ...c.set.by, [k]: 'AI writer' };
        state.settings.ai.lastMs = r.ms;
        store.persist();
        renderResult();
        aiCheck(c, k, gen);
      } catch (err) {
        if (!live() || err?.name === 'AbortError') return;
        slot.state = 'error';
        aiFail(c, err, gen);
        return;
      }
    }
  } finally {
    c.ai.running = false;
  }
}

/** First, the AI writer reads the sentence: what it means, the best context, any mistakes. */
async function aiReadSentence(c, gen) {
  c.ai.read.state = 'writing';
  updateStream(c, ctxNow());
  try {
    const r = await ai.check({ src: c.src, lang: srcLang(c) }, null, c.ai.controller.signal);
    if (gen !== generation || current !== c) return;
    if (r.fixed && sameWords(r.fixed, c.src)) r.fixed = '';
    c.read = r;
    c.ai.read.state = 'done';
    if (r.fits) c.bestFit = r.fits;
    if (r.fixed) c.ai.rephrase.state = 'queued'; // mistakes: also offer other ways to say it
    renderContexts();
    renderInsights();
  } catch (err) {
    if (err?.name === 'AbortError') return;
    c.ai.read.state = 'error';
    console.warn('The AI writer couldn’t read the sentence:', err);
  }
}

/** Three other ways to say the sentence, in its own language. */
async function aiRephrase(c, gen) {
  const slot = c.ai.rephrase;
  slot.state = 'writing';
  renderInsights();
  try {
    const r = await ai.rephrase({ src: c.read?.fixed || c.src, lang: srcLang(c) }, (list) => {
      slot.sentences = list;
      renderInsights();
    }, c.ai.controller.signal);
    if (gen !== generation || current !== c) return;
    slot.sentences = r.sentences.filter((t) => !sameWords(t, c.src)).slice(0, 3);
    slot.state = slot.sentences.length ? 'done' : 'error';
  } catch (err) {
    if (err?.name === 'AbortError') return;
    slot.state = 'error';
    console.warn('The AI writer couldn’t rephrase the sentence:', err);
  }
  renderInsights();
}

/** Falls back to the quick translation when the AI writer stops. */
function aiFail(c, err, gen) {
  console.error('AI writer:', err);
  c.aiError = err?.message || String(err);
  for (const k of CTX_KEYS) if (['queued', 'writing'].includes(c.ai.ctx[k].state)) c.ai.ctx[k].state = 'error';
  if (Object.keys(c.set.versions).length) {
    // Some contexts are written: keep them, and say the rest couldn't be.
    renderResult();
    toast(`The AI writer stopped: ${c.aiError}`);
    return;
  }
  c.aiFailed = true;
  c.set = c.draft || null; // if the quick translation is still coming, runTranslate shows it
  if (!c.set && !packReady(c.dir)) c.error = `the AI writer stopped (${c.aiError})`;
  renderResult();
  if (c.set) quickCheck(c, gen);
}

/** The meaning check for an AI version: translate it back with the quick engine and compare. */
function aiCheck(c, k, gen) {
  const backDir = c.dir === 'en-fr' ? 'fr-en' : 'en-fr';
  if (!state.settings.meaningCheck || !packReady(backDir)) return;
  const [from, to] = c.dir === 'en-fr' ? ['fr', 'en'] : ['en', 'fr'];
  c.checks = (c.checks || Promise.resolve()).then(async () => {
    if (gen !== generation || !(c.set?.ai || c.set?.by?.[k])) return;
    c.checkingCtx = k;
    if (k === ctxNow()) renderResult();
    try {
      const text = plain(c.set.versions[k][0].text.replace(INCLUSIVE, '').replace(/\p{Extended_Pictographic}\uFE0F?/gu, '')).trim();
      c.backs[k] = (await engine.translate(text, from, to)).trim();
    } catch (err) {
      if (!engine.isStale(err)) console.warn('Meaning check failed:', err);
    }
    c.checkingCtx = null;
    if (gen === generation && current === c && k === ctxNow()) renderResult();
  });
}

function setDir(d) {
  state.settings.dir = d;
  store.persist();
  renderDir();
}

function swapDir(moveOutput) {
  const out = moveOutput ? currentOutput() : null;
  const text = els.input.value;
  setDir(state.settings.dir === 'en-fr' ? 'fr-en' : 'en-fr');
  dropAI();
  current = null;
  if (out) els.input.value = out;
  autosize();
  renderResult();
  if (out || (!moveOutput && text.trim())) runTranslate();
}

function openEntry(id) {
  const entry = ENTRIES[id];
  if (!entry) return;
  setDir('en-fr');
  els.input.value = entry.en;
  autosize();
  if (location.hash && location.hash !== '#translate') location.hash = '#translate';
  runTranslate();
  window.scrollTo(0, 0);
}

// ── Offline packs ───────────────────────────────────────────────
function renderStatus() {
  const pct = (d) => Math.round((d.done / d.total) * 100) || 0;
  let text = 'Phrasebook only';
  let cls = '';
  if (download) [text, cls] = [`Downloading ${pct(download)}%`, 'busy'];
  else if (aiDownload) [text, cls] = [`${aiDownload.phase === 'check' ? 'AI check' : 'AI download'} ${pct(aiDownload)}%`, 'busy'];
  else if (aiStarting) [text, cls] = ['AI starting…', 'busy'];
  else if (aiUsable()) [text, cls] = ['AI ready', 'ready'];
  else if (allReady()) [text, cls] = ['Offline ready', 'ready'];
  els.status.classList.toggle('ready', cls === 'ready');
  els.status.classList.toggle('busy', cls === 'busy');
  els.status.textContent = text;
}

function renderSetup() {
  let html = '';
  if (!allReady()) {
    const started = packs.enfr.have + packs.fren.have > 0;
    html += `<section class="card setup">
      <div><h2>${started ? 'Finish the offline packs' : 'Get the offline packs'}</h2>
      <p>${MB(TOTAL_PACKS)}, once. Then any sentence translates without internet. The phrasebook already works offline.</p></div>
      ${downloadHtml()}
    </section>`;
  }
  // Once the packs are in, devices that can run it are offered the AI writer.
  const a = state.settings.ai;
  if (aiSupport?.ok && !a.installed && (aiDownload || (allReady() && !a.dismissed))) html += aiSetupHtml();
  els.setup.innerHTML = html;
}

// ── AI writer: download ─────────────────────────────────────────
const aiPct = () => (aiDownload ? Math.round((aiDownload.done / aiDownload.total) * 100) || 0 : 0);
const aiProgressText = () => (aiDownload.phase === 'check'
  ? `Checking the download · ${aiPct()}%`
  : `${SIZE(aiDownload.done)} of ${SIZE(aiDownload.total)}`);

function aiDownloadHtml() {
  if (aiDownload) {
    return `<div class="progress" data-ai-progress>
      <div class="bar"><span style="width:${aiPct()}%"></span></div>
      <div class="progress-text"><span data-ai-progress-text>${aiProgressText()}</span>
      <button type="button" class="link-btn" data-action="ai-stop-download">Pause</button></div>
    </div>`;
  }
  const label = aiPartial ? `Carry on · ${GB(ai.bytesFor() - aiPartial)} left` : `Download · ${GB(ai.bytesFor())}`;
  return `<button type="button" class="primary" data-action="ai-download">${icon('download')}<span>${label}</span></button>`;
}

function aiSetupHtml() {
  return `<section class="card setup ai-setup">
    <div><h2>${icon('spark')}<span>${aiPartial || aiDownload ? 'Downloading the AI writer' : 'Get the AI writer'}</span></h2>
    <p>Natural versions for every context, the way a native speaker would say it, not word for word, plus spelling fixes and voice input. It runs on this device: ${esc(ai.current().name)} (${esc(ai.current().label)}), ${GB(ai.bytesFor())} once; Wi-Fi recommended. <a class="link-btn" href="#settings">Other size</a></p></div>
    ${aiDownloadHtml()}
    ${aiDownload ? '' : '<button type="button" class="link-btn" data-action="ai-dismiss">Not now</button>'}
  </section>`;
}

function updateAIProgress() {
  if (!aiDownload) return;
  for (const el of $$('[data-ai-progress]')) {
    el.querySelector('.bar > span').style.width = `${aiPct()}%`;
    el.querySelector('[data-ai-progress-text]').textContent = aiProgressText();
  }
  const st = $('[data-ai-dl-status]');
  if (st) st.textContent = aiDownload.phase === 'check' ? `Checking · ${aiPct()}%` : `Downloading ${aiPct()}%`;
  renderStatus();
}

function refreshAIUI() {
  renderStatus();
  renderContexts();
  renderSetup();
  if (current?.kind === 'model' && !current.set?.ai) renderResult();
  if (isVisible('settings')) renderSettings();
}

async function startAIDownload() {
  if (aiDownload) return;
  // eslint-disable-next-line no-alert
  if (navigator.connection?.type === 'cellular' && !confirm(`You seem to be on mobile data. Download ${GB(ai.bytesFor())} anyway?`)) return;
  const controller = new AbortController();
  aiDownload = { controller, done: aiPartial, total: ai.bytesFor(), phase: 'download' };
  refreshAIUI();
  let ok = false;
  try {
    await ai.install((done, total, phase) => {
      const redraw = phase !== aiDownload.phase;
      Object.assign(aiDownload, { done, total, phase });
      if (redraw) refreshAIUI(); else updateAIProgress();
    }, controller.signal);
    ok = true;
  } catch (err) {
    if (err?.name === 'AbortError') toast('Download paused. Tap “Carry on” to continue from here.');
    else toast(`Download stopped: ${err?.message || err}. Tap “Carry on” to try again.`, { long: true });
  } finally {
    aiDownload = null;
  }
  aiPartial = ok ? 0 : await ai.pausedBytes().catch(() => 0);
  if (!ok) {
    refreshAIUI();
    return;
  }
  Object.assign(state.settings.ai, { installed: true, on: true });
  store.persist();
  aiBroken = '';
  refreshAIUI();
  toast('AI writer downloaded. Starting it once to check this device can run it…');
  try {
    await aiEnsureStarted();
    toast('The AI writer is ready. Sentences outside the phrasebook now get natural versions.');
  } catch (err) {
    toast(`Downloaded, but it couldn’t start on this device: ${err?.message || err}`);
  }
}

function updateProgress() {
  if (!download) return;
  const pct = Math.round((download.done / download.total) * 100) || 0;
  for (const el of $$('[data-progress]')) {
    el.querySelector('.bar > span').style.width = `${pct}%`;
    el.querySelector('[data-progress-text]').textContent = `${MB(download.done)} of ${MB(download.total)}`;
  }
  renderStatus();
}

function refreshDownloadUI() {
  renderStatus();
  renderSetup();
  if (current?.needPacks) renderResult();
  if (isVisible('settings')) renderSettings();
}

async function refreshPacks() {
  try { packs = await engine.packStatus(); } catch (err) { console.warn('Could not read the offline packs:', err); }
  refreshDownloadUI();
}

async function startDownload() {
  if (download) return;
  const controller = new AbortController();
  download = { controller, done: TOTAL_PACKS - remainingBytes(), total: TOTAL_PACKS };
  refreshDownloadUI();
  let ok = false;
  try {
    await engine.downloadPacks(['enfr', 'fren'], (done, total) => {
      download.done = done;
      download.total = total;
      updateProgress();
    }, controller.signal);
    ok = true;
    toast('Offline packs ready. Any sentence now translates without internet.');
  } catch (err) {
    if (err?.name === 'AbortError') toast('Download paused. Tap Download to carry on.');
    else toast(`Download failed: ${err?.message || err}`);
  } finally {
    download = null;
    await refreshPacks();
  }
  // A sentence was waiting for the packs: translate it now.
  if (ok && current?.needPacks && els.input.value.trim() === current.src) runTranslate();
}

// ── Install ("Download app") ────────────────────────────────────
function renderInstall() {
  if (isStandalone() || state.settings.installDismissed) {
    els.install.innerHTML = '';
    return;
  }
  els.install.innerHTML = `<section class="card install-card">
    <img class="install-icon" src="icons/icon-192.png" alt="" width="48" height="48">
    <div class="install-text">
      <h2>${isComputer ? 'Install Tournure on this computer' : 'Get Tournure on your phone'}</h2>
      <p>${isComputer ? 'Its own window and icon, and it works offline.' : 'Install it like an app: its own icon, full screen, and it works offline.'}</p>
      <button type="button" class="primary btn-sm" data-action="install">${icon('download')}<span>${isComputer ? 'Install app' : 'Download app'}</span></button>
    </div>
    <button type="button" class="icon-btn" data-action="dismiss-install" aria-label="Not now">${icon('x')}</button>
  </section>`;
}

function installSteps() {
  if (isIOS) {
    return {
      title: 'Add Tournure to your Home Screen',
      steps: [
        ['share', 'Tap the <strong>Share</strong> button. In Safari it sits in the toolbar; on recent iPhones, tap <strong>•••</strong> first.'],
        ['addbox', 'Scroll down and tap <strong>Add to Home Screen</strong>.'],
        ['check', 'Tap <strong>Add</strong>. Tournure now opens from its own icon, full screen.'],
      ],
      note: 'Then open Tournure from the Home Screen and download the offline packs there once: the installed app keeps its own storage, separate from Safari.',
    };
  }
  if (isAndroid) {
    return {
      title: 'Install Tournure on this phone',
      steps: [
        ['dots', 'Open the browser menu <strong>⋮</strong> (top right in Chrome).'],
        ['addbox', 'Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.'],
        ['check', 'Confirm. Tournure opens from its own icon and works offline.'],
      ],
      note: 'No such option? Open this page in Chrome, from its https address (the GitHub Pages link).',
    };
  }
  return {
    title: 'Install Tournure',
    steps: [
      ['download', 'In Chrome or Edge, click the <strong>install icon</strong> at the right of the address bar, or open the menu and choose <strong>Install</strong>.'],
      ['addbox', 'In Safari on a Mac: <strong>File → Add to Dock</strong>.'],
      ['phone', 'On your phone, open the same link and tap <strong>Download app</strong> there.'],
    ],
    note: 'Firefox on a computer can’t install web apps: bookmark the page instead.',
  };
}

function openSheet(html) {
  els.sheetBody.innerHTML = html;
  els.sheet.hidden = false;
  document.body.classList.add('no-scroll');
  $('[data-autofocus]', els.sheet)?.focus();
}

function closeSheet() {
  els.sheet.hidden = true;
  document.body.classList.remove('no-scroll');
}

function showInstallSheet() {
  const s = installSteps();
  openSheet(`<div class="sheet-head"><h2 id="sheet-title">${s.title}</h2>
      <button type="button" class="icon-btn" data-action="close-sheet" aria-label="Close">${icon('x')}</button></div>
    <ol class="steps">${s.steps.map(([ic, t]) => `<li><span class="step-icon">${icon(ic)}</span><span>${t}</span></li>`).join('')}</ol>
    <p class="hint">${s.note}</p>
    <button type="button" class="primary wide" data-action="close-sheet" data-autofocus>Got it</button>`);
}

async function install() {
  if (!installPrompt) {
    showInstallSheet();
    return;
  }
  const prompt = installPrompt;
  installPrompt = null;
  prompt.prompt();
  const choice = await prompt.userChoice.catch(() => null);
  if (choice?.outcome === 'accepted') toast('Installing Tournure…');
  renderInstall();
  if (isVisible('settings')) renderSettings();
}

// ── Theme ───────────────────────────────────────────────────────
const darkQuery = matchMedia('(prefers-color-scheme: dark)');
function applyTheme() {
  const t = state.settings.theme;
  const root = document.documentElement;
  if (t === 'light' || t === 'dark') root.dataset.theme = t; else delete root.dataset.theme;
  const dark = t === 'dark' || (t !== 'light' && darkQuery.matches);
  for (const m of $$('meta[name="theme-color"]')) {
    m.removeAttribute('media');
    m.setAttribute('content', dark ? THEME_COLORS.dark : THEME_COLORS.light);
  }
}

// ── Little helpers ──────────────────────────────────────────────
let toastTimer;
function toast(msg, opts = {}) {
  const el = els.toast;
  el.innerHTML = `<span>${esc(msg)}</span>${opts.action ? `<button type="button">${esc(opts.action)}</button>` : ''}`;
  const hide = () => el.classList.remove('show');
  if (opts.action) el.querySelector('button').addEventListener('click', () => { hide(); opts.onAction(); });
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hide, opts.action || opts.long ? 9000 : 2800);
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;opacity:0';
    document.body.append(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }
  toast('Copied');
}

function loadVoices() {
  if (canSpeak) voices = speechSynthesis.getVoices();
}
const voicesFor = (lang) => voices.filter((v) => (v.lang || '').toLowerCase().startsWith(lang));
function pickVoice(lang) {
  const list = voicesFor(lang);
  return list.find((v) => v.voiceURI === state.settings.voice[lang])
    || (lang === 'fr' && list.find((v) => v.localService && /^fr[-_]fr/i.test(v.lang)))
    || list.find((v) => v.localService && v.default)
    || list.find((v) => v.localService) || list[0] || null;
}

function speak(text, lang) {
  if (!canSpeak) return;
  const v = pickVoice(lang);
  if (!v && voices.length) {
    toast(`No ${lang === 'fr' ? 'French' : 'English'} voice on this device yet. You can add one in the system's speech settings.`);
    return;
  }
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(plain(text));
  u.lang = v?.lang || (lang === 'fr' ? 'fr-FR' : 'en-US');
  if (v) u.voice = v;
  u.rate = lang === 'fr' ? 0.92 : 1;
  speechSynthesis.speak(u);
}

function autosize() {
  const el = els.input;
  el.style.height = 'auto';
  el.style.height = `${Math.min(el.scrollHeight + 2, Math.max(140, window.innerHeight * 0.45))}px`;
}

function setSaveButton(b, on) {
  b.classList.toggle('on', on);
  b.setAttribute('aria-pressed', String(on));
  b.querySelector('span').textContent = on ? 'Saved' : 'Save';
}

// ── Translate screen chrome ─────────────────────────────────────
function renderDir() {
  const enfr = state.settings.dir === 'en-fr';
  els.fromLang.textContent = enfr ? 'English' : 'French';
  els.toLang.textContent = enfr ? 'French' : 'English';
  els.input.placeholder = voice ? (voice.phase === 'listening' ? (enfr ? 'Listening… speak in English' : 'Je vous écoute… parlez en français')
    : 'Writing down what you said…') : enfr ? 'Type, paste or speak English…' : 'Tapez, collez ou dictez du français…';
  els.input.lang = enfr ? 'en' : 'fr';
}

/** The best context for the current sentence: the AI writer's pick, else the quick guess. */
function bestFit() {
  const fit = current && (current.bestFit || current.guess);
  if (!fit || !CTX[fit]) return '';
  const keys = visibleContexts();
  return keys.includes(fit) ? fit : keys.includes(baseOf(fit)) ? baseOf(fit) : '';
}

function renderContexts(smooth = false) {
  const now = ctxNow();
  const fit = bestFit();
  els.contexts.innerHTML = visibleContexts().map((k) => {
    const best = k === fit;
    return `<button type="button" class="chip${best ? ' best' : ''}" role="radio" aria-checked="${k === now}" data-action="context" data-ctx="${k}"${best ? ' title="Best fit for your sentence"' : ''}>${best ? icon('spark') : ''}<span>${esc(CTX[k].label)}</span></button>`;
  }).join('');
  els.contextHint.textContent = `${CTX[now].label}: ${lowerFirst(CTX[now].hint)}.`;
  revealChip(smooth ? 'smooth' : 'auto');
}

/** Keeps the chosen chip in view when the row scrolls sideways (phones). */
function revealChip(behavior = 'auto') {
  clearTimeout(revealChip.timer);
  revealChip.timer = setTimeout(() => { // after the chips settle (they're redrawn when the AI writer is found)
    const row = els.contexts;
    const on = $('[aria-checked="true"]', row);
    if (!on || row.scrollWidth <= row.clientWidth + 4) return;
    const left = on.offsetLeft - row.offsetLeft - (row.clientWidth - on.offsetWidth) / 2;
    row.scrollTo({ left: Math.max(0, left), behavior });
  });
}

/** Marks the words a correction changed. */
function diffHtml(a, b) {
  const A = String(a).split(/\s+/);
  const B = String(b).split(/\s+/);
  const L = Array.from({ length: A.length + 1 }, () => new Array(B.length + 1).fill(0));
  for (let i = A.length - 1; i >= 0; i--) {
    for (let j = B.length - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  }
  const keep = new Set();
  for (let i = 0, j = 0; i < A.length && j < B.length;) {
    if (A[i] === B[j]) { keep.add(j); i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++;
  }
  return B.map((w, k) => (keep.has(k) ? esc(w) : `<mark>${esc(w)}</mark>`)).join(' ');
}

/** About the sentence itself: the best context, spelling fixes, other ways to say it. */
function renderInsights() {
  const c = current;
  if (!c) {
    els.insights.innerHTML = '';
    return;
  }
  const lang = srcLang(c);
  const parts = [];
  const fit = bestFit();
  if (fit && fit !== ctxNow()) {
    parts.push(`<div class="ins-row">${icon('spark')}<span class="ins-text">Best fit for this sentence: <strong>${esc(CTX[fit].label)}</strong>
      <span class="ins-btns"><button type="button" class="link-btn" data-action="context" data-ctx="${fit}">Show it</button></span></span></div>`);
  }
  if (c.read?.fixed) {
    parts.push(`<div class="ins-row">${icon('check')}<span class="ins-text">Did you mean: <q lang="${lang}">${diffHtml(c.src, c.read.fixed)}</q>
      <span class="ins-btns"><button type="button" class="link-btn" data-action="use-fixed">Use this</button>
      <button type="button" class="link-btn" data-action="copy" data-text="${esc(c.read.fixed)}">Copy</button></span></span></div>`);
  }
  const reph = c.ai?.rephrase;
  if (reph?.sentences.length) {
    parts.push(`<div class="ins-alts"><p class="ins-label">Other ways to say it</p>${reph.sentences.map((t, i) => `<div class="ins-alt"><span lang="${lang}">${esc(t)}</span>
      <span class="ins-btns"><button type="button" class="link-btn" data-action="use-rephrase" data-i="${i}">Translate</button>
      <button type="button" class="link-btn" data-action="copy" data-text="${esc(t)}">Copy</button></span></div>`).join('')}</div>`);
  } else if (reph?.state === 'writing' || reph?.state === 'queued') {
    parts.push('<div class="ins-row"><span class="spinner"></span><span class="ins-text muted">Other ways to say it: coming up…</span></div>');
  } else if (c.kind === 'model' && c.ai?.read.state === 'done' && aiUsable() && reph?.state !== 'error') {
    parts.push(`<button type="button" class="link-btn ins-more" data-action="ai-rephrase">Other ways to say it in ${lang === 'en' ? 'English' : 'French'}</button>`);
  }
  if (c.read?.meaning) parts.push(`<p class="ins-meaning">Understood as: ${esc(c.read.meaning)}</p>`);
  els.insights.innerHTML = parts.length ? `<section class="card insights" aria-label="About your sentence">${parts.join('')}</section>` : '';
}

function renderRecent() {
  if (current || !state.history.length) {
    els.recent.innerHTML = '';
    return;
  }
  els.recent.innerHTML = `<h2 class="section-title">Recent</h2>
    <div class="card list">${state.history.slice(0, 8).map((h, i) => `<button type="button" class="list-item recent-item" data-action="recent" data-i="${i}">
      <span class="recent-dir">${h.dir === 'en-fr' ? 'EN → FR' : 'FR → EN'}</span>
      <span class="recent-text" lang="${h.dir === 'en-fr' ? 'en' : 'fr'}">${esc(h.text)}</span></button>`).join('')}</div>`;
}

// ── Phrasebook screen ───────────────────────────────────────────
const PB_EN = ENTRIES.map((e) => normEn([e.en, ...e.alt].join(' | ')));
const PB_FR = ENTRIES.map((e) => normFr(Object.values(e.v).flat()
  .map((v) => `${gendered(v.text, 'm')} ${gendered(v.text, 'f')}`).join(' | ')));

function renderPhrasebookCats() {
  els.pbCats.innerHTML = [['all', 'All'], ...CATEGORIES].map(([k, label]) => `<button type="button" class="chip" data-action="cat" data-cat="${k}" aria-pressed="${k === pbCat}">${esc(label)}</button>`).join('');
}

function renderPhrasebookList() {
  const query = els.pbSearch.value.trim();
  const qe = normEn(query);
  const qf = normFr(query);
  const hits = ENTRIES.map((e, id) => ({ e, id })).filter(({ e, id }) => (pbCat === 'all' || e.cat === pbCat)
    && (!query || PB_EN[id].includes(qe) || PB_FR[id].includes(qf)));
  if (!hits.length) {
    els.pbList.innerHTML = `<div class="card empty"><p>No phrasebook sentence matches “${esc(query)}”.</p>
      ${query ? '<button type="button" class="secondary" data-action="pb-translate">Translate it instead</button>' : ''}</div>`;
    return;
  }
  const ctx = baseOf(ctxNow());
  const groups = CATEGORIES.map(([k, label]) => ({ label, items: hits.filter((h) => h.e.cat === k) }))
    .filter((g) => g.items.length);
  els.pbList.innerHTML = groups.map((g) => `<section class="pb-group"><h2 class="section-title">${esc(g.label)}</h2>
    <div class="card list">${g.items.map(({ e, id }) => `<button type="button" class="list-item pb-item" data-action="open-entry" data-id="${id}">
      <span class="pb-en" lang="en">${esc(e.en)}</span><span class="pb-fr" lang="fr">${esc(frShown(e.v[ctx][0].text))}</span></button>`).join('')}</div></section>`).join('')
    + `<p class="pb-count">${ENTRIES.length} sentences, each written for ${BASE_CONTEXTS.length} contexts, with tips. Previews show the ${esc(CTX[baseOf(ctx)].label)} version.</p>`;
}

// ── Saved screen ────────────────────────────────────────────────
function renderSaved() {
  const list = state.saved;
  if (!list.length) {
    els.savedList.innerHTML = `<div class="card empty"><p><strong>Nothing saved yet</strong></p>
      <p class="muted">Tap Save under any translation to keep it here. Saved items stay on this device.</p></div>`;
    return;
  }
  els.savedList.innerHTML = list.map((s) => {
    const outLang = s.dir === 'fr-en' ? 'en' : 'fr';
    return `<article class="card saved-item">
      <div class="v-head"><span class="ctx">${esc(s.label || '')}</span><span class="badge">${s.dir === 'fr-en' ? 'FR → EN' : 'EN → FR'}</span></div>
      <p class="${outLang} mid" lang="${outLang}">${esc(s.text)}</p>
      <p class="saved-src" lang="${outLang === 'fr' ? 'en' : 'fr'}">${esc(s.src)}</p>
      <div class="actions">
        ${canSpeak ? `<button type="button" class="act" data-action="speak" data-lang="${outLang}" data-text="${esc(s.speech || s.text)}">${icon('speak')}<span>Listen</span></button>` : ''}
        <button type="button" class="act" data-action="copy" data-text="${esc(s.text)}">${icon('copy')}<span>Copy</span></button>
        <button type="button" class="act" data-action="remove-saved" data-id="${esc(s.id)}">${icon('x')}<span>Remove</span></button>
      </div>
    </article>`;
  }).join('');
}

function renderSavedCount() {
  const n = state.saved.length;
  els.savedCount.hidden = !n;
  els.savedCount.textContent = n > 99 ? '99+' : String(n);
}

// ── Settings screen ─────────────────────────────────────────────
async function storageInfo() {
  const out = { usage: null, persisted: null };
  try { out.usage = (await navigator.storage?.estimate?.())?.usage ?? null; } catch { /* not supported */ }
  try { out.persisted = (await navigator.storage?.persisted?.()) ?? null; } catch { /* not supported */ }
  return out;
}

function voiceRow(lang, label) {
  const list = voicesFor(lang);
  if (!canSpeak || !list.length) return `<div class="row"><span>${label}</span><span class="muted">None found</span></div>`;
  const cur = state.settings.voice[lang];
  return `<label class="row"><span>${label}</span><select data-setting="voice-${lang}">
    <option value="">Automatic</option>
    ${list.map((v) => `<option value="${esc(v.voiceURI)}"${v.voiceURI === cur ? ' selected' : ''}>${esc(v.name)}${v.localService ? ' · on device' : ''}</option>`).join('')}
  </select></label>`;
}

function installRowHtml() {
  if (isStandalone()) return '<div class="row"><span>App</span><span class="okc">Installed</span></div>';
  return `<div class="row"><span>Install on this device<small>Its own icon, full screen, works offline.</small></span>
    <button type="button" class="primary btn-sm" data-action="install">${icon('download')}<span>Download app</span></button></div>`;
}

const AI_REASONS = {
  ios: 'iPhone and iPad browsers don’t give web apps enough memory to run a language model yet: Safari closes the page. Here Tournure keeps its phrasebook and quick translator. The AI writer works in Chrome or Edge on a computer, and in Chrome on a recent Android phone.',
  webgpu: 'This browser can’t use the graphics chip for AI (WebGPU). Use the latest Chrome or Edge on a computer, or Chrome on a recent Android phone.',
  browser: 'The AI writer needs Chrome or Edge (version 137 or later) on a computer, or Chrome on a recent Android phone.',
  gpu: 'The browser found no graphics chip it can use. Updating the browser, or the graphics drivers on a computer, may help.',
};

/** The two model sizes, to choose from; states: from ai.modelStates(). */
function modelPickHtml(states) {
  const now = ai.current().key;
  const opts = Object.values(ai.MODELS).map((m) => {
    const st = states?.[m.key] || {};
    const on = m.key === now;
    const status = st.installed ? (on ? 'In use' : 'Downloaded')
      : st.paused ? `Paused at ${Math.round((st.paused / ai.bytesFor(m)) * 100)}%` : 'Not downloaded';
    return `<label class="model-opt${on ? ' on' : ''}">
      <input type="radio" name="ai-model" data-setting="aiModel" value="${m.key}"${on ? ' checked' : ''}${aiDownload ? ' disabled' : ''}>
      <span class="model-text"><span><strong>${esc(m.label)}</strong> · ${esc(m.name)} · ${GB(ai.bytesFor(m))}</span><small>${esc(m.blurb)}</small></span>
      <span class="model-status ${st.installed ? 'okc' : 'muted'}">${status}</span></label>`;
  }).join('');
  const others = Object.values(ai.MODELS).filter((m) => m.key !== now && (states?.[m.key]?.installed || states?.[m.key]?.paused));
  return `<div class="row col"><span>Model<small>Both run on this device. You can keep one or both.</small></span>
      <div class="models" role="radiogroup" aria-label="Model">${opts}</div></div>
    ${others.map((m) => `<div class="row"><span>${esc(m.name)} is also stored<small>${GB(states[m.key].installed ? ai.bytesFor(m) : states[m.key].paused)} on this device</small></span>
      <button type="button" class="secondary danger" data-action="ai-remove-model" data-model="${m.key}">Remove</button></div>`).join('')}`;
}

/** Switches the AI writer to the other model size. */
async function switchModel(key) {
  const a = state.settings.ai;
  if (key === ai.current().key) return;
  if (aiDownload) {
    toast('Pause the download first.');
    renderSettings();
    return;
  }
  dropAI();
  aiStarting = null;
  await ai.useModel(key); // stops the running one, freeing its graphics memory
  a.model = key;
  a.installed = await ai.isInstalled();
  aiPartial = a.installed ? 0 : await ai.pausedBytes().catch(() => 0);
  aiBroken = '';
  store.persist();
  refreshAIUI();
  toast(a.installed ? `Now using ${ai.current().name}.` : `${ai.current().name} needs downloading first (${GB(ai.bytesFor())}).`);
}

function aiSectionHtml(states) {
  const a = state.settings.ai;
  const intro = '<p class="hint pad">Writes natural versions for each context, the way a native speaker would say it, instead of word for word. It runs on this device and works without internet once downloaded; nothing you type leaves the device.</p>';
  let rows;
  if (!aiSupport) rows = '<div class="row"><span>Checking this device…</span><span class="spinner"></span></div>';
  else if (!aiSupport.ok) {
    rows = `<div class="row col"><span>Not available on this device</span><p class="hint">${AI_REASONS[aiSupport.reason]}</p></div>`;
  } else {
    let status = `<span class="muted">${aiPartial ? `Paused at ${Math.round((aiPartial / ai.bytesFor()) * 100)}%` : 'Not downloaded'}</span>`;
    if (aiDownload) status = `<span class="muted" data-ai-dl-status>${aiDownload.phase === 'check' ? 'Checking' : 'Downloading'} ${aiPct()}%</span>`;
    else if (a.installed && aiBroken) status = '<span class="badc">Couldn’t start</span>';
    else if (a.installed && aiStarting) status = '<span class="muted">Starting…</span>';
    else if (a.installed) status = `<span class="okc">${ai.isStarted() ? 'Running' : 'Ready'}</span>`;
    rows = modelPickHtml(states);
    rows += `<div class="row"><span>${esc(ai.current().name)}<small>${GB(ai.bytesFor())} · by Google DeepMind</small></span>${status}</div>`;
    if (a.installed && aiBroken) {
      rows += `<div class="row col"><p class="hint">${esc(aiBroken)}</p>
        <button type="button" class="secondary" data-action="ai-retry">Try again</button></div>`;
    }
    if (a.installed) {
      rows += `<label class="row"><span>Use the AI writer<small>For sentences that aren’t in the phrasebook. Off: the quick translator.</small></span>
          <input type="checkbox" class="switch" data-setting="aiOn"${a.on ? ' checked' : ''}></label>
        <label class="row"><span>Check my sentence first<small>Fixes spelling, finds the best context and other ways to say it. Adds a few seconds.</small></span>
          <input type="checkbox" class="switch" data-setting="aiCheck"${a.check ? ' checked' : ''}></label>
        <div class="row col"><label for="ai-wishes">Your instructions<small>Followed in every version, for example “Use Québec French” or “No emojis”.</small></label>
          <textarea id="ai-wishes" class="wishes" data-setting="aiWishes" rows="2" maxlength="300" placeholder="Optional">${esc(a.wishes)}</textarea></div>`;
      if (a.lastMs) rows += `<div class="row"><span>Last answer took</span><span>${(a.lastMs / 1000).toFixed(1)} s</span></div>`;
      rows += `<div class="row"><span>Free up ${GB(ai.bytesFor())}<small>The phrasebook and quick translator keep working.</small></span>
          <button type="button" class="secondary danger" data-action="ai-remove">Remove</button></div>`;
    } else {
      rows += `<div class="row col">${aiDownloadHtml()}
        <p class="hint">Wi-Fi recommended. You can pause and carry on later. On a phone it needs a recent model with about 8 GB of memory.${aiSupport.lowMemory ? ' This one reports less, so it may not start; if so, Tournure keeps using its quick translator.' : ''}</p></div>`;
      if (aiPartial && !aiDownload) {
        rows += `<div class="row"><span>Paused download<small>${GB(aiPartial)} stored so far</small></span>
          <button type="button" class="secondary danger" data-action="ai-remove" data-partial="1">Delete</button></div>`;
      }
    }
  }
  return `<section class="card set-sec">
    <h2>AI writer</h2>
    ${intro}
    ${rows}
  </section>`;
}

let settingsToken = 0;
async function renderSettings() {
  const token = ++settingsToken;
  const info = await storageInfo();
  const states = aiSupport?.ok ? await ai.modelStates().catch(() => null) : null;
  if (token !== settingsToken) return;
  const s = state.settings;
  const packRows = Object.entries(engine.PAIRS).map(([key, p]) => {
    const st = packs[key];
    const label = st.ready ? '<span class="okc">Ready</span>'
      : `<span class="muted">${st.have ? 'Partly downloaded' : 'Not downloaded'}</span>`;
    return `<div class="row"><span>${esc(p.label)}<small>${MB(st.total)}</small></span>${label}</div>`;
  }).join('');
  const packAction = allReady()
    ? `<div class="row"><span>Free up ${MB(TOTAL_PACKS)}<small>The phrasebook keeps working.</small></span>
        <button type="button" class="secondary danger" data-action="remove-packs">Remove packs</button></div>`
    : `<div class="row col">${downloadHtml()}</div>`;
  const themeSeg = [['auto', 'Auto', 'auto'], ['light', 'Light', 'sun'], ['dark', 'Dark', 'moon']]
    .map(([v, label, ic]) => `<button type="button" role="radio" aria-checked="${s.theme === v}" data-action="theme" data-value="${v}">${icon(ic)}<span>${label}</span></button>`).join('');
  const genderSeg = [['both', 'Show both'], ['m', 'A man'], ['f', 'A woman']]
    .map(([v, label]) => `<button type="button" role="radio" aria-checked="${s.gender === v}" data-action="gender" data-value="${v}">${label}</button>`).join('');

  els.settings.innerHTML = `
  <section class="card set-sec">
    <h2>Appearance</h2>
    <div class="row col"><span>Theme</span>
      <div class="seg seg-icons" role="radiogroup" aria-label="Theme">${themeSeg}</div>
      <p class="hint">Auto follows your phone's light or dark mode.</p></div>
    <label class="row"><span>Message previews<small>Shows the main version inside an email, a text or a conversation.</small></span>
      <input type="checkbox" class="switch" data-setting="showExample"${s.showExample ? ' checked' : ''}></label>
  </section>
  <section class="card set-sec">
    <h2>Translation</h2>
    <label class="row"><span>Context shown first</span>
      <select data-setting="context">${visibleContexts().map((k) => `<option value="${k}"${k === ctxNow() ? ' selected' : ''}>${esc(CTX[k].label)}</option>`).join('')}</select></label>
    <div class="row col"><span>Contexts<small>Tick the ones you use.${aiUsable() ? '' : ' Same tone, Business, Customers, Social media and Slang come with the AI writer.'}</small></span>
      <div class="picks">${CONTEXTS.map((c) => {
    const off = c.ai && !aiUsable();
    const on = !(s.hiddenContexts || []).includes(c.key);
    return `<label class="pick${off ? ' off' : ''}"><input type="checkbox" data-setting="ctxShow" data-ctx="${c.key}"${on ? ' checked' : ''}${off ? ' disabled' : ''}><span>${esc(c.label)}</span></label>`;
  }).join('')}</div></div>
    <div class="row col"><span>I'm writing as</span>
      <div class="seg" role="radiogroup" aria-label="I'm writing as">${genderSeg}</div>
      <p class="hint">Changes words like désolé / désolée. “Show both” writes désolé(e).</p></div>
    <label class="row"><span>Meaning check<small>Translates the result back to compare it with what you wrote.</small></span>
      <input type="checkbox" class="switch" data-setting="meaningCheck"${s.meaningCheck ? ' checked' : ''}></label>
  </section>
  ${aiSectionHtml(states)}
  <section class="card set-sec">
    <h2>Offline packs</h2>
    ${packRows}
    ${packAction}
  </section>
  <section class="card set-sec">
    <h2>Voices</h2>
    ${voiceRow('fr', 'French voice')}
    ${voiceRow('en', 'English voice')}
    <p class="hint pad">Voices marked “on device” also work offline.</p>
  </section>
  <section class="card set-sec">
    <h2>Install & storage</h2>
    ${installRowHtml()}
    <div class="row"><span>Space used</span><span>${info.usage == null ? 'Unknown' : MB(info.usage)}</span></div>
    <div class="row"><span>Protected from automatic clean-up</span>${info.persisted ? '<span class="okc">Yes</span>'
      : '<button type="button" class="secondary" data-action="persist">Protect</button>'}</div>
  </section>
  <section class="card set-sec">
    <h2>Your data</h2>
    <div class="row"><span>Recent translations<small>${state.history.length} kept on this device</small></span>
      <button type="button" class="secondary" data-action="clear-history"${state.history.length ? '' : ' disabled'}>Clear</button></div>
    <div class="row"><span>Saved items</span><span>${state.saved.length}</span></div>
  </section>
  <section class="card set-sec about">
    <h2>About</h2>
    <p>Tournure ${APP_VERSION}. Everything runs on this device: nothing you type or say is sent anywhere.</p>
    <p>Phrasebook: ${ENTRIES.length} sentences, each written by hand in ${BASE_CONTEXTS.length} contexts, with tips. Other sentences are written by the AI writer when it is on, or else translated on the device and rewritten for each context.</p>
    <p>AI writer: Gemma 4 E2B or E4B by Google DeepMind, run with Google’s LiteRT-LM. Both are under the Apache License 2.0. It also fixes spelling, suggests the best context, offers other ways to say a sentence, and writes down what you say.</p>
    <p>Translation engine: Bergamot (Mozilla Public License 2.0). English–French models: the Bergamot project (browser.mt) and Mozilla Firefox Translations, shared under CC BY-SA 4.0.</p>
  </section>`;
}

// ── Voice input ─────────────────────────────────────────────────
// With the AI writer, its model writes down what was said, on this device. Without it, the
// browser's own recognition is used only if it runs on the device too; otherwise a tip.
function holdAI() {
  if (aiHold) return;
  let release;
  const promise = new Promise((r) => { release = r; });
  aiHold = { promise, release };
}

function releaseAI() {
  aiHold?.release();
  aiHold = null;
}

const mmss = (ms) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;

function renderVoice() {
  const b = els.voice;
  if (!b) return;
  b.classList.toggle('rec', voice?.phase === 'listening');
  b.classList.toggle('busy', voice?.phase === 'writing');
  b.disabled = voice?.phase === 'writing';
  b.innerHTML = voice?.phase === 'listening'
    ? `${icon('stop')}<span class="mic-time">${mmss(voice.ms || 0)}</span>`
    : voice?.phase === 'writing' ? '<span class="spinner"></span>' : icon('mic');
  const label = voice?.phase === 'listening' ? 'Stop and use what I said' : voice ? 'Writing down what you said' : 'Speak instead of typing';
  b.setAttribute('aria-label', label);
  b.title = label;
  renderDir();
}

/** Puts what was said in the text box, then translates it. */
function useSpoken(text) {
  const now = els.input.value.trim();
  const keep = now && now !== current?.src; // text typed but not translated yet: add to it
  els.input.value = keep ? `${now} ${text}` : text;
  autosize();
  runTranslate();
}

function voiceError(err) {
  const n = err?.name;
  if (n === 'AbortError') return;
  if (n === 'NotAllowedError' || n === 'SecurityError') toast('Tournure needs your permission to use the microphone (in the browser’s site settings).');
  else if (n === 'NotFoundError' || n === 'OverconstrainedError') toast('No microphone was found on this device.');
  else if (n === 'Silence') toast('Nothing was heard. Try again, a little closer to the microphone.');
  else if (n === 'NoVoice') toast('Voice input can’t run on this device’s graphics chip. Your keyboard’s microphone key works too.');
  else toast(`Voice input stopped: ${err?.message || err}`);
}

async function startVoice() {
  if (voice?.phase === 'listening') {
    voice.stop();
    return;
  }
  if (voice) return;
  const lang = state.settings.dir === 'en-fr' ? 'en' : 'fr';
  if (!aiUsable() || !voiceIn.canRecord()) {
    voiceWithoutAI(lang);
    return;
  }
  holdAI(); // what the AI writer is writing finishes, then it waits for this
  try {
    const rec = await voiceIn.record({
      onTick: (ms) => {
        if (voice?.phase !== 'listening') return;
        voice.ms = ms;
        const t = $('.mic-time', els.voice);
        if (t) t.textContent = mmss(ms);
      },
    });
    voice = { phase: 'listening', ms: 0, stop: rec.stop };
    renderVoice();
    if (!ai.isStarted()) aiEnsureStarted().catch(() => {}); // loads while you speak
    const wav = await rec.done;
    voice = { phase: 'writing' };
    renderVoice();
    const r = await ai.transcribe(wav, lang, (t) => {
      if (t) els.input.placeholder = `${t}…`;
    });
    voice = null;
    releaseAI();
    renderVoice();
    if (r.text) useSpoken(r.text);
    else toast('Nothing was heard. Try again, a little closer to the microphone.');
  } catch (err) {
    console.warn('Voice input:', err);
    voiceError(err);
  } finally {
    voice = null;
    releaseAI();
    renderVoice();
  }
}

async function voiceWithoutAI(lang) {
  const code = lang === 'en' ? 'en-US' : 'fr-FR';
  const local = await voiceIn.localSpeech(code);
  if (local === 'available') {
    try {
      const l = voiceIn.listenLocally(code, (t) => { els.input.placeholder = `${t}…`; });
      voice = { phase: 'listening', ms: 0, stop: l.stop };
      renderVoice();
      const text = await l.done;
      voice = null;
      renderVoice();
      if (text) useSpoken(text);
      else toast('Nothing was heard. Try again, a little closer to the microphone.');
    } catch (err) {
      voiceError(err);
    } finally {
      voice = null;
      renderVoice();
    }
    return;
  }
  const a = state.settings.ai;
  const name = lang === 'en' ? 'English' : 'French';
  const step = (ic, html) => `<li><span class="step-icon">${icon(ic)}</span><span>${html}</span></li>`;
  const aiLine = !aiSupport?.ok ? ''
    : a.installed ? step('spark', 'Turn the <strong>AI writer</strong> on in Settings: it also writes down what you say, on this device.')
      : step('spark', 'Get the <strong>AI writer</strong> in Settings: it also writes down what you say, on this device.');
  openSheet(`<div class="sheet-head"><h2 id="sheet-title">Speak instead of typing</h2>
      <button type="button" class="icon-btn" data-action="close-sheet" aria-label="Close">${icon('x')}</button></div>
    <ol class="steps">
      ${aiLine}
      ${step('mic', 'Or tap the <strong>microphone key</strong> on your keyboard and speak: most phones write it down for you.')}
      ${local === 'downloadable' ? step('download', `This browser can also recognise ${name} offline once it has its speech pack.
        <button type="button" class="link-btn" data-action="voice-pack" data-lang="${code}">Get the ${name} speech pack</button>`) : ''}
    </ol>
    <p class="hint">Tournure never sends your voice anywhere: it only uses recognition that runs on this device.</p>
    <button type="button" class="primary wide" data-action="close-sheet" data-autofocus>Got it</button>`);
}

// ── Events ──────────────────────────────────────────────────────
function showContext(ctx, scroll) {
  state.settings.context = ctx;
  store.persist();
  renderContexts(true);
  if (current) renderResult();
  renderPhrasebookList();
  if (scroll && current) {
    const top = els.result.getBoundingClientRect().top + window.scrollY - 76;
    window.scrollTo({ top, behavior: 'smooth' });
  }
}

const actions = {
  translate: () => runTranslate(),
  clear: () => {
    els.input.value = '';
    autosize();
    dropAI();
    current = null;
    renderResult();
    els.input.focus();
  },
  paste: async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (!text) return;
      els.input.value = text;
      autosize();
      runTranslate();
    } catch {
      toast('Paste was blocked. Long-press the text box to paste instead.');
    }
  },
  swap: () => swapDir(true),
  'flip-translate': () => swapDir(false),
  context: (b) => showContext(b.dataset.ctx, !!b.dataset.scroll),
  speak: (b) => speak(b.dataset.text, b.dataset.lang),
  copy: (b) => copyText(b.dataset.text),
  save: (b) => {
    const on = store.toggleSaved({
      src: b.dataset.src, text: b.dataset.text, speech: b.dataset.speech, label: b.dataset.label, dir: b.dataset.dir,
    });
    setSaveButton(b, on);
    renderSavedCount();
    toast(on ? 'Saved' : 'Removed from Saved');
  },
  'open-entry': (b) => openEntry(Number(b.dataset.id)),
  recent: (b) => {
    const h = state.history[Number(b.dataset.i)];
    if (!h) return;
    setDir(h.dir);
    els.input.value = h.text;
    autosize();
    runTranslate();
  },
  download: () => startDownload(),
  'stop-download': () => download?.controller.abort(),
  'ai-download': () => startAIDownload(),
  voice: () => startVoice(),
  'voice-pack': async (b) => {
    b.disabled = true;
    b.textContent = 'Getting it…';
    const ok = await voiceIn.installLocalSpeech(b.dataset.lang);
    closeSheet();
    toast(ok ? 'Speech pack ready: tap the microphone again.' : 'The browser couldn’t get the speech pack.');
  },
  'ai-again': (b) => {
    const c = current;
    const k = b.dataset.ctx;
    if (!c?.ai || !aiUsable()) return;
    const slot = c.ai.ctx[k];
    Object.assign(slot, { state: 'queued', partial: [], attempt: (slot.attempt || 1) + 1 });
    delete c.set.versions[k];
    if (c.set.by) delete c.set.by[k];
    if (c.backs) delete c.backs[k];
    renderResult();
    aiWriteAll(c, c.gen);
  },
  'ai-resume': () => {
    // Start again where the AI writer stopped: every context it couldn't write goes back in the queue.
    const c = current;
    if (!c?.ai || !aiUsable()) return runTranslate();
    for (const k of CTX_KEYS) if (c.ai.ctx[k].state === 'error') Object.assign(c.ai.ctx[k], { state: 'queued', partial: [] });
    if (c.ai.rephrase.state === 'error') c.ai.rephrase.state = 'idle';
    c.aiError = '';
    renderResult();
    aiWriteAll(c, c.gen);
  },
  'ai-write-ctx': (b) => {
    const c = current;
    if (!c || !aiUsable()) return;
    c.ai ||= newAiState(false);
    c.backs ||= {};
    c.ai.ctx[b.dataset.ctx].state = 'queued';
    renderResult();
    aiWriteAll(c, c.gen);
  },
  'ai-rephrase': () => {
    const c = current;
    if (!c?.ai || !aiUsable()) return;
    c.ai.rephrase.state = 'queued';
    renderInsights();
    aiWriteAll(c, c.gen);
  },
  'use-fixed': () => {
    const c = current;
    if (!c?.read?.fixed) return;
    els.input.value = c.read.fixed;
    autosize();
    c.src = c.read.fixed; // the versions still to come are written for the corrected sentence
    c.read.fixed = '';
    store.addHistory(c.src, c.dir);
    renderInsights();
  },
  'use-rephrase': (b) => {
    const t = current?.ai?.rephrase.sentences[Number(b.dataset.i)];
    if (!t) return;
    els.input.value = t;
    autosize();
    runTranslate();
  },
  'ai-stop-download': () => aiDownload?.controller.abort(),
  'ai-dismiss': () => {
    state.settings.ai.dismissed = true;
    store.persist();
    renderSetup();
    toast('You can get the AI writer any time in Settings.');
  },
  'ai-retry': () => {
    aiBroken = '';
    refreshAIUI();
    aiEnsureStarted().then(() => toast('The AI writer is running.'), (err) => toast(`It still couldn’t start: ${err?.message || err}`));
  },
  'ai-remove-model': async (b) => {
    const m = ai.MODELS[b.dataset.model];
    if (!m || m.key === ai.current().key) return;
    // eslint-disable-next-line no-alert
    if (!confirm(`Remove ${m.name} from this device? You can download it again later.`)) return;
    await ai.remove(m);
    renderSettings();
    toast(`${m.name} removed`);
  },
  'ai-remove': async (b) => {
    const partial = !!b.dataset.partial;
    const question = partial
      ? `Delete the paused download (${GB(aiPartial)})? You can start again later.`
      : `Remove the AI writer’s ${ai.current().name} (${GB(ai.bytesFor())})? Tournure goes back to its quick translator, and you can download it again later.`;
    // eslint-disable-next-line no-alert
    if (!confirm(question)) return;
    dropAI();
    await ai.remove();
    state.settings.ai.installed = false;
    store.persist();
    aiBroken = '';
    aiPartial = 0;
    refreshAIUI();
    toast(partial ? 'Paused download deleted' : 'AI writer removed');
  },
  'remove-packs': async () => {
    // eslint-disable-next-line no-alert
    if (!confirm(`Remove the offline packs (${MB(TOTAL_PACKS)})? The phrasebook keeps working, and you can download them again later.`)) return;
    await engine.removePacks();
    await refreshPacks();
    toast('Offline packs removed');
  },
  gender: (b) => {
    state.settings.gender = b.dataset.value;
    store.persist();
    renderSettings();
    // The AI writer wrote its versions for the old setting: ask it again.
    if (current?.set?.ai && els.input.value.trim() === current.src) runTranslate();
    else if (current) renderResult();
    renderPhrasebookList();
  },
  theme: (b) => {
    state.settings.theme = b.dataset.value;
    store.persist();
    applyTheme();
    renderSettings();
  },
  install: () => install(),
  'dismiss-install': () => {
    state.settings.installDismissed = true;
    store.persist();
    renderInstall();
    toast('You can install it any time from Settings.');
  },
  'close-sheet': () => closeSheet(),
  persist: async () => {
    let ok = false;
    try { ok = await navigator.storage?.persist?.(); } catch { /* not supported */ }
    toast(ok ? 'Storage protected' : 'The browser declined. Installing the app usually helps.');
    renderSettings();
  },
  'clear-history': () => {
    store.clearHistory();
    renderSettings();
    renderRecent();
    toast('Recent translations cleared');
  },
  'remove-saved': (b) => {
    store.removeSaved(b.dataset.id);
    renderSaved();
    renderSavedCount();
  },
  cat: (b) => {
    pbCat = b.dataset.cat;
    renderPhrasebookCats();
    renderPhrasebookList();
  },
  'pb-translate': () => {
    const text = els.pbSearch.value.trim();
    setDir(looksFrench(text) ? 'fr-en' : 'en-fr');
    els.input.value = text;
    location.hash = '#translate';
    autosize();
    runTranslate();
  },
};

function onClick(e) {
  if (e.target === els.sheet) {
    closeSheet(); // tapped outside the panel
    return;
  }
  const b = e.target.closest('[data-action]');
  if (!b || b.disabled) return;
  const fn = actions[b.dataset.action];
  if (!fn) return;
  e.preventDefault();
  fn(b);
}

function onChange(e) {
  const el = e.target.closest('[data-setting]');
  if (!el) return;
  const key = el.dataset.setting;
  if (key === 'context') state.settings.context = el.value;
  else if (key === 'meaningCheck') state.settings.meaningCheck = el.checked;
  else if (key === 'showExample') state.settings.showExample = el.checked;
  else if (key === 'aiOn') state.settings.ai.on = el.checked;
  else if (key === 'aiCheck') state.settings.ai.check = el.checked;
  else if (key === 'aiModel') {
    switchModel(el.value);
    return;
  }
  else if (key === 'aiWishes') state.settings.ai.wishes = el.value.trim();
  else if (key === 'ctxShow') {
    const hidden = new Set(state.settings.hiddenContexts || []);
    if (el.checked) hidden.delete(el.dataset.ctx); else hidden.add(el.dataset.ctx);
    if (!CONTEXTS.some((c) => (!c.ai || aiUsable()) && !hidden.has(c.key))) {
      hidden.delete(el.dataset.ctx); // keep at least one
      el.checked = true;
    }
    state.settings.hiddenContexts = [...hidden];
  }
  else if (key === 'voice-fr') state.settings.voice.fr = el.value;
  else if (key === 'voice-en') state.settings.voice.en = el.value;
  store.persist();
  if (key === 'context') renderPhrasebookList();
  if (key === 'ctxShow' || key === 'context') renderContexts();
  if (key === 'ctxShow') renderSettings();
  if ((key === 'context' || key === 'showExample' || key === 'ctxShow') && current) renderResult();
  if (key === 'aiOn') {
    if (!el.checked) {
      dropAI();
      ai.stop(); // frees the graphics memory it holds; it loads again when switched back on
    }
    refreshAIUI();
    if (current?.kind === 'model' && els.input.value.trim() === current.src) runTranslate();
  }
}

function route() {
  const name = location.hash.slice(1);
  const tab = TABS.includes(name) ? name : 'translate';
  for (const t of TABS) $(`#view-${t}`).hidden = t !== tab;
  if (tab === 'translate') revealChip();
  for (const a of $$('.tabs a')) {
    if (a.dataset.tab === tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
  if (tab === 'saved') renderSaved();
  if (tab === 'settings') renderSettings();
  if (tab === 'phrasebook') renderPhrasebookList();
  window.scrollTo(0, 0);
}

function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').catch((err) => console.warn('Offline support unavailable:', err));
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController) toast('Tournure was updated.', { action: 'Reload', onAction: () => location.reload() });
  });
}

function init() {
  applyTheme();
  for (const el of $$('[data-icon]')) el.outerHTML = icon(el.dataset.icon);
  if (!navigator.clipboard?.readText) els.paste.hidden = true;
  renderDir();
  renderContexts();
  renderStatus();
  renderInstall();
  renderSetup();
  renderRecent();
  renderSavedCount();
  renderPhrasebookCats();
  renderPhrasebookList();
  route();

  window.addEventListener('hashchange', route);
  document.addEventListener('click', onClick);
  document.addEventListener('change', onChange);
  // The live example remembers whether it was left open.
  document.addEventListener('toggle', (e) => {
    if (!e.target.matches?.('details[data-example]')) return;
    state.settings.showExample = e.target.open;
    store.persist();
  }, true);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !els.sheet.hidden) closeSheet();
    else if (e.key === 'Escape' && voice?.phase === 'listening') voice.stop();
    // "/" jumps to the text box, as on many sites (not while typing somewhere).
    if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && els.sheet.hidden
      && !e.target.closest?.('input, textarea, select, [contenteditable]')) {
      e.preventDefault();
      if (location.hash !== '#translate' && location.hash) location.hash = '#translate';
      els.input.focus();
    }
  });
  if (isMac) $('#kbd-hint').textContent = '⌘ + Enter';
  darkQuery.addEventListener?.('change', () => {
    if (state.settings.theme === 'auto') applyTheme();
  });
  els.pbSearch.addEventListener('input', renderPhrasebookList);
  let resizing = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizing);
    resizing = setTimeout(() => revealChip(), 150);
  });
  els.input.addEventListener('input', () => {
    autosize();
    if (!els.input.value.trim() && current) {
      dropAI();
      current = null;
      renderResult();
    }
  });
  els.input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      runTranslate();
    }
  });
  els.input.addEventListener('focus', () => {
    const d = state.settings.dir;
    if (packReady(d)) engine.warmUp(d === 'en-fr' ? 'en' : 'fr', d === 'en-fr' ? 'fr' : 'en');
    // Loading the AI writer's model takes a while: start while the sentence is being typed.
    if (aiUsable() && !ai.isStarted()) aiEnsureStarted().catch(() => {});
  });
  autosize();

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    installPrompt = e;
  });
  window.addEventListener('appinstalled', () => {
    installPrompt = null;
    state.settings.installDismissed = true;
    store.persist();
    renderInstall();
    toast('Tournure is installed');
  });
  if (canSpeak) {
    loadVoices();
    speechSynthesis.addEventListener?.('voiceschanged', () => {
      loadVoices();
      if (isVisible('settings')) renderSettings();
    });
  }
  refreshPacks();
  ai.support().then(async (s) => {
    aiSupport = s;
    if (s.ok) {
      const a = state.settings.ai;
      if (!ai.MODELS[a.model]) {
        // Not chosen yet: the one already stored (or partly), else the best for this device:
        // the larger model on a computer, the faster one on a phone.
        const st = await ai.modelStates().catch(() => ({}));
        const stored = Object.keys(ai.MODELS).find((k) => st[k]?.installed) || Object.keys(ai.MODELS).find((k) => st[k]?.paused);
        a.model = stored || (isComputer && !s.lowMemory ? 'e4b' : 'e2b');
        store.persist();
      }
      await ai.useModel(a.model);
      const installed = await ai.isInstalled();
      if (installed !== state.settings.ai.installed) {
        state.settings.ai.installed = installed; // e.g. the browser cleared its storage
        store.persist();
      }
      if (!installed) aiPartial = await ai.pausedBytes().catch(() => 0);
    }
    refreshAIUI();
  });
  registerServiceWorker();
}

init();
