// Tournure: the screens and behaviour of the offline translator.
import { CONTEXTS, CATEGORIES, ENTRIES, gendered, typo, categoryLabel } from './phrasebook.js';
import {
  lookupEnglishAll, lookupFrench, meaningScore, register, looksFrench, looksEnglish, normEn, normFr,
} from './match.js';
import { frenchVersions, englishVersions, prepareEnglish } from './variants.js';
import * as engine from './engine.js';
import * as store from './store.js';

const APP_VERSION = '0.2';
const { state } = store;
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[c]);
const MB = (n) => `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)} MB`;

const CTX = Object.fromEntries(CONTEXTS.map((c) => [c.key, c]));
const CTX_KEYS = CONTEXTS.map((c) => c.key);
const TOTAL_PACKS = engine.packSize('enfr') + engine.packSize('fren');
const TABS = ['translate', 'phrasebook', 'saved', 'settings'];
const canSpeak = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent)
  || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isAndroid = /android/i.test(navigator.userAgent);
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
};
const icon = (name) => `<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;

const els = {
  input: $('#input'), result: $('#result'), setup: $('#setup'), recent: $('#recent'), install: $('#install'),
  contexts: $('#contexts'), contextHint: $('#context-hint'),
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

// ── Helpers ─────────────────────────────────────────────────────
const frShown = (raw) => typo(gendered(raw, state.settings.gender));
const frSpoken = (raw) => gendered(raw, state.settings.gender === 'f' ? 'f' : 'm');
const plain = (s) => s.replace(/[\u00a0\u202f]/g, ' ').replace(/[’‘]/g, "'");
const packReady = (d) => (d === 'en-fr' ? packs.enfr.ready : packs.fren.ready);
const allReady = () => packs.enfr.ready && packs.fren.ready;
const remainingBytes = () => TOTAL_PACKS - packs.enfr.have - packs.fren.have;
const isVisible = (tab) => !$(`#view-${tab}`).hidden;

// ── Version sets ────────────────────────────────────────────────
// Every result is a "set": for each context, a list of { text, tip }; the first is shown first.
const shownText = (set, text) => (set.lang === 'fr' ? frShown(text) : text);
const spokenText = (set, text) => (set.lang === 'fr' ? frSpoken(text) : text);

function versionsFor(set, ctx) {
  if (set.versions[ctx]?.length) return set.versions[ctx];
  const k = CTX_KEYS.find((x) => set.versions[x]?.length);
  return k ? set.versions[k] : [];
}

const phraseSet = (entry) => ({ lang: 'fr', badge: 'Phrasebook', versions: entry.v });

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
  for (const k of CTX_KEYS) {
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
  if (ctx === 'email') {
    what = 'an email';
    mock = mailHtml(text, lang);
  } else if (ctx === 'text') {
    what = 'a text message';
    mock = `<div class="mock sms">
      <div class="sms-top"><span class="avatar">L</span><span>Léa</span></div>
      <div class="sms-body"><p class="bubble me" lang="${lang}">${esc(text)}</p><span class="sms-meta">Delivered</span></div>
    </div>`;
  } else {
    what = 'a conversation';
    mock = `<div class="mock talk">
      <p class="scene">${esc(SCENES[ctx])}</p>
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
  const head = other
    ? `<button type="button" class="ctx-btn" data-action="context" data-ctx="${ctx}" data-scroll="1" aria-label="Show ${esc(label)} first">${esc(label)}${icon('chevron')}</button>`
    : `<span class="ctx">${esc(label)}</span>`;
  return `<article class="card ${featured ? 'result featured' : 'variant'}${other ? ' other' : ''}">
    <div class="v-head">${head}<span class="badges">${registerBadge(set, v.text)}${featured ? `<span class="badge">${esc(set.badge)}</span>` : ''}</span></div>
    <p class="${set.lang}${featured ? ' big' : ''}" lang="${set.lang}">${esc(text)}</p>
    ${tipHtml(v.tip)}
    ${actionsHtml({ text, speech: spokenText(set, v.text), lang: set.lang, src: c.src, label: `${label} · ${set.badge}`, dir: c.dir })}
    ${featured && c.kind === 'model' ? checkHtml(c) : ''}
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
  const ctx = state.settings.context;
  const list = versionsFor(set, ctx);
  if (!list.length) return '';
  const [main, ...more] = list;
  let html = versionCard(c, main, ctx, { featured: true });
  if (c.kind === 'frphrase') html += frFoundHtml(c);
  if (more.length) {
    html += `<h2 class="section-title">More ways · ${esc(CTX[ctx].label)}</h2>
      <div class="variants">${more.map((v) => versionCard(c, v, ctx)).join('')}</div>`;
  }
  const others = CTX_KEYS.filter((k) => k !== ctx && set.versions[k]?.length);
  if (others.length) {
    html += `<h2 class="section-title">Other contexts</h2>
      <div class="variants">${others.map((k) => versionCard(c, set.versions[k][0], k, { other: true })).join('')}</div>`;
  }
  return html;
}

function checkHtml(c) {
  if (c.checking) return '<div class="check wait"><span class="spinner"></span><span>Checking the meaning…</span></div>';
  if (!c.back) return '';
  const toFr = c.dir === 'en-fr';
  const s = meaningScore(c.input, c.back, toFr ? 'en' : 'fr');
  const [cls, title] = s >= 0.8 ? ['ok', 'Meaning check passed']
    : s >= 0.55 ? ['warn', 'Meaning check: close, worth a look'] : ['bad', 'Meaning check: it reads differently'];
  return `<div class="check ${cls}">${icon(cls === 'ok' ? 'check' : 'alert')}<div><strong>${title}</strong>
    <span>The plain translation, back in ${toFr ? 'English' : 'French'}: “${esc(toFr ? c.back : typo(c.back))}”</span></div></div>`;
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
    html += setHtml(c);
    html += `<p class="info">Translated on this device, then rewritten for each context. For anything important, read the meaning check above.</p>`;
  }
  return html + similarHtml(c.similar);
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
  const v = versionsFor(c.set, state.settings.context)[0];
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
  if (current.kind !== 'model') {
    renderResult();
    return;
  }
  if (!packReady(d)) {
    current.needPacks = true;
    renderResult();
    return;
  }
  renderResult();

  const c = current;
  const [from, to] = d === 'en-fr' ? ['en', 'fr'] : ['fr', 'en'];
  try {
    const out = (await engine.translate(plain(c.input), from, to)).trim();
    if (gen !== generation) return;
    c.set = d === 'en-fr'
      ? { lang: 'fr', badge: 'Offline model', ...frenchVersions(out, { en: c.input, prep: c.prep }) }
      : { lang: 'en', badge: 'Offline model', ...englishVersions(out) };
    c.checking = state.settings.meaningCheck && packReady(d === 'en-fr' ? 'fr-en' : 'en-fr');
    renderResult();
    if (!c.checking) return;
    const base = d === 'en-fr' ? gendered(c.set.base, 'm') : c.set.base;
    const back = (await engine.translate(plain(base), to, from)).trim();
    if (gen !== generation) return;
    c.back = back;
    c.checking = false;
    renderResult();
  } catch (err) {
    if (gen !== generation || engine.isStale(err)) return;
    console.error(err);
    if (c.set) c.checking = false; else c.error = err?.message || String(err);
    renderResult();
  }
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
  const pct = download ? Math.round((download.done / download.total) * 100) || 0 : 0;
  els.status.classList.toggle('ready', allReady() && !download);
  els.status.classList.toggle('busy', !!download);
  els.status.textContent = download ? `Downloading ${pct}%` : allReady() ? 'Offline ready' : 'Phrasebook only';
}

function renderSetup() {
  if (allReady()) {
    els.setup.innerHTML = '';
    return;
  }
  const started = packs.enfr.have + packs.fren.have > 0;
  els.setup.innerHTML = `<section class="card setup">
    <div><h2>${started ? 'Finish the offline packs' : 'Get the offline packs'}</h2>
    <p>${MB(TOTAL_PACKS)}, once. Then any sentence translates without internet. The phrasebook already works offline.</p></div>
    ${downloadHtml()}
  </section>`;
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
      <h2>Get Tournure on your phone</h2>
      <p>Install it like an app: its own icon, full screen, and it works offline.</p>
      <button type="button" class="primary btn-sm" data-action="install">${icon('download')}<span>Download app</span></button>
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
  toastTimer = setTimeout(hide, opts.action ? 9000 : 2800);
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
  els.input.placeholder = enfr ? 'Type or paste English…' : 'Tapez ou collez du français…';
  els.input.lang = enfr ? 'en' : 'fr';
}

function renderContexts() {
  els.contexts.innerHTML = CONTEXTS.map((c) => `<button type="button" class="chip" role="radio" aria-checked="${c.key === state.settings.context}" data-action="context" data-ctx="${c.key}">${esc(c.label)}</button>`).join('');
  els.contextHint.textContent = `${CTX[state.settings.context].label}: ${CTX[state.settings.context].hint.toLowerCase()}.`;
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
  const ctx = state.settings.context;
  const groups = CATEGORIES.map(([k, label]) => ({ label, items: hits.filter((h) => h.e.cat === k) }))
    .filter((g) => g.items.length);
  els.pbList.innerHTML = groups.map((g) => `<section class="pb-group"><h2 class="section-title">${esc(g.label)}</h2>
    <div class="card list">${g.items.map(({ e, id }) => `<button type="button" class="list-item pb-item" data-action="open-entry" data-id="${id}">
      <span class="pb-en" lang="en">${esc(e.en)}</span><span class="pb-fr" lang="fr">${esc(frShown(e.v[ctx][0].text))}</span></button>`).join('')}</div></section>`).join('')
    + `<p class="pb-count">${ENTRIES.length} sentences, each written for ${CONTEXTS.length} contexts, with tips. Previews show the ${esc(CTX[ctx].label)} version.</p>`;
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

let settingsToken = 0;
async function renderSettings() {
  const token = ++settingsToken;
  const info = await storageInfo();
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
      <select data-setting="context">${CONTEXTS.map((c) => `<option value="${c.key}"${c.key === s.context ? ' selected' : ''}>${esc(c.label)}</option>`).join('')}</select></label>
    <div class="row col"><span>I'm writing as</span>
      <div class="seg" role="radiogroup" aria-label="I'm writing as">${genderSeg}</div>
      <p class="hint">Changes words like désolé / désolée. “Show both” writes désolé(e).</p></div>
    <label class="row"><span>Meaning check<small>Translates the result back to compare it with what you wrote.</small></span>
      <input type="checkbox" class="switch" data-setting="meaningCheck"${s.meaningCheck ? ' checked' : ''}></label>
  </section>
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
    <p>Tournure ${APP_VERSION}. Everything runs on this device: nothing you type is sent anywhere.</p>
    <p>Phrasebook: ${ENTRIES.length} sentences, each written by hand in ${CONTEXTS.length} contexts, with tips. Other sentences are translated on the device and rewritten for each context.</p>
    <p>Translation engine: Bergamot (Mozilla Public License 2.0). English–French models: the Bergamot project (browser.mt) and Mozilla Firefox Translations, shared under CC BY-SA 4.0.</p>
  </section>`;
}

// ── Events ──────────────────────────────────────────────────────
function showContext(ctx, scroll) {
  state.settings.context = ctx;
  store.persist();
  renderContexts();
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
    if (current) renderResult();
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
  else if (key === 'voice-fr') state.settings.voice.fr = el.value;
  else if (key === 'voice-en') state.settings.voice.en = el.value;
  store.persist();
  if (key === 'context') {
    renderContexts();
    renderPhrasebookList();
  }
  if ((key === 'context' || key === 'showExample') && current) renderResult();
}

function route() {
  const name = location.hash.slice(1);
  const tab = TABS.includes(name) ? name : 'translate';
  for (const t of TABS) $(`#view-${t}`).hidden = t !== tab;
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
  });
  darkQuery.addEventListener?.('change', () => {
    if (state.settings.theme === 'auto') applyTheme();
  });
  els.pbSearch.addEventListener('input', renderPhrasebookList);
  els.input.addEventListener('input', () => {
    autosize();
    if (!els.input.value.trim() && current) {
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
  registerServiceWorker();
}

init();
