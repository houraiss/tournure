// Phrasebook matching and sentence similarity: instant, offline, no model needed.
import { ENTRIES, BASE_CONTEXTS, gendered } from './phrasebook.js';

const strip = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

// English is normalised so that "I'm", "i am" and "Im" all read the same.
const EN_RULES = [
  [/\bwon't\b/g, 'will not'], [/\bcan't\b/g, 'can not'], [/\bcannot\b/g, 'can not'], [/\bshan't\b/g, 'shall not'],
  [/n't\b/g, ' not'], [/\bi'm\b/g, 'i am'], [/'re\b/g, ' are'], [/'ve\b/g, ' have'], [/'ll\b/g, ' will'], [/'d\b/g, ' would'],
  [/\blet's\b/g, 'let us'], [/\b(it|that|what|where|who|how|there|here|he|she)'s\b/g, '$1 is'],
  [/\b(so much|very much|a lot|a bit)\b/g, ' '],
  [/\b(could|would) you\b/g, 'can you'], [/\b(could|may) i\b/g, 'can i'],
];

const SLANG = new Map(Object.entries({
  pls: 'please', plz: 'please', u: 'you', ur: 'your', r: 'are', thx: 'thank you', thanks: 'thank you', ty: 'thank you',
  tnx: 'thank you', tmrw: 'tomorrow', tmr: 'tomorrow', tmw: 'tomorrow', bday: 'birthday', asap: 'as soon as possible',
  wanna: 'want to', gonna: 'going to', gotta: 'got to', ok: 'okay', k: 'okay', kk: 'okay', msg: 'message', ppl: 'people',
  bc: 'because', cuz: 'because', coz: 'because', im: 'i am', dont: 'do not', cant: 'can not', wont: 'will not',
  didnt: 'did not', doesnt: 'does not', isnt: 'is not', ive: 'i have',
}));

// Words that change the tone but not the meaning. Two sentences that only differ
// by these count as the same phrase ("Thanks so much for your help!" = "Thanks for your help").
const FILLERS = new Set(['please', 'so', 'very', 'really', 'just', 'the', 'a', 'an', 'oh', 'well', 'actually', 'now']);

export function normEn(text) {
  let s = strip(String(text).toLowerCase()).replace(/[’‘`´]/g, "'");
  for (const [re, rep] of EN_RULES) s = s.replace(re, rep);
  return s.replace(/[^a-z0-9']+/g, ' ').replace(/'/g, '').split(' ').filter(Boolean)
    .map((w) => SLANG.get(w) ?? w).join(' ');
}

export function normFr(text) {
  return strip(String(text).toLowerCase()).replace(/œ/g, 'oe').replace(/æ/g, 'ae')
    .replace(/[^a-z0-9]+/g, ' ').trim();
}

const contentOf = (n) => n.split(' ').filter((w) => w && !FILLERS.has(w)).join(' ');
const sortedWords = (c) => c.split(' ').sort().join(' ');

function grams(s) {
  const m = new Map();
  const p = ` ${s} `;
  for (let i = 0; i < p.length - 2; i++) {
    const g = p.slice(i, i + 3);
    m.set(g, (m.get(g) || 0) + 1);
  }
  return m;
}

function bag(s) {
  const m = new Map();
  for (const w of s.split(' ')) if (w) m.set(w, (m.get(w) || 0) + 1);
  return m;
}

function dice(a, b) {
  let na = 0; let nb = 0; let both = 0;
  for (const v of a.values()) na += v;
  for (const v of b.values()) nb += v;
  for (const [k, v] of a) { const w = b.get(k); if (w) both += Math.min(v, w); }
  return na + nb ? (2 * both) / (na + nb) : 0;
}

const profile = (n) => ({ n, grams: grams(n), words: bag(n) });
// 1 = identical; blends letter-level and word-level overlap.
const score = (p, q) => (p.n === q.n ? 1 : 0.5 * dice(p.grams, q.grams) + 0.5 * dice(p.words, q.words));

const EN_INDEX = ENTRIES.map((entry, id) => ({
  id,
  entry,
  forms: [entry.en, ...entry.alt].map((t) => {
    const n = normEn(t);
    const c = contentOf(n);
    return { ...profile(n), c, sorted: sortedWords(c) };
  }),
}));

/** Best phrasebook matches for one English sentence. */
export function lookupEnglish(text) {
  const n = normEn(text);
  if (!n) return { exact: null, similar: [] };
  const p = profile(n);
  const c = contentOf(n);
  const sorted = sortedWords(c);
  const scored = EN_INDEX.map(({ id, entry, forms }) => {
    let best = 0;
    for (const f of forms) {
      if (f.n === n || (c && f.c === c)) return { id, entry, score: 1, exact: true };
      const s = score(p, f);
      // Same words in another order ("I'm running late, sorry") still count.
      if (c && f.sorted === sorted && s >= 0.9) return { id, entry, score: s, exact: true };
      best = Math.max(best, s);
    }
    return { id, entry, score: best, exact: false };
  }).sort((a, b) => b.score - a.score);
  return {
    exact: scored.find((s) => s.exact) || null,
    similar: scored.filter((s) => !s.exact && s.score >= 0.45).slice(0, 3),
  };
}

export function splitSentences(text) {
  return (String(text).match(/[^.!?\n]+(?:[.!?]+|\n|$)/g) || []).map((s) => s.trim()).filter(Boolean);
}

/**
 * English input → 'phrase' (one phrasebook sentence), 'compose' (every sentence is
 * in the phrasebook) or 'none' (needs the model; `similar` lists close phrases).
 */
export function lookupEnglishAll(text) {
  const whole = lookupEnglish(text);
  if (whole.exact) return { kind: 'phrase', entry: whole.exact.entry, id: whole.exact.id };
  const parts = splitSentences(text);
  if (parts.length > 1) {
    const hits = parts.map((part) => lookupEnglish(part).exact);
    if (hits.every(Boolean)) return { kind: 'compose', entries: hits.map((h) => h.entry) };
    const seen = new Set();
    const similar = [...hits.filter(Boolean), ...whole.similar]
      .filter((s) => !seen.has(s.id) && seen.add(s.id)).slice(0, 4);
    return { kind: 'none', similar };
  }
  return { kind: 'none', similar: whole.similar };
}

// Every French version of every phrase (all contexts, all variants, both genders).
const FR_INDEX = [];
ENTRIES.forEach((entry, id) => {
  for (const { key } of BASE_CONTEXTS) {
    for (const item of entry.v[key] || []) {
      const forms = new Set(['m', 'f'].map((g) => normFr(gendered(item.text, g))));
      for (const n of forms) FR_INDEX.push({ id, ctx: key, ...profile(n) });
    }
  }
});

/** If French text is one of the phrasebook's versions: which phrase, in which context(s). */
export function lookupFrench(text) {
  const p = profile(normFr(text));
  if (!p.n) return null;
  let best = 0;
  let bestId = -1;
  const scores = FR_INDEX.map((f) => {
    const s = score(p, f);
    if (s > best) { best = s; bestId = f.id; }
    return s;
  });
  if (best < 0.9) return null;
  const ctxs = [...new Set(FR_INDEX.filter((f, i) => f.id === bestId && scores[i] >= best - 1e-9).map((f) => f.ctx))];
  return { id: bestId, entry: ENTRIES[bestId], ctxs, score: best };
}

// For the meaning check only: words that say the same thing in another register count as one
// ("Hello buddies" = "Hi there, my friends"), so a natural rewrite isn't flagged for its wording,
// while a dropped or changed part still is.
function sameWords(groups) {
  const m = new Map();
  for (const [key, list] of Object.entries(groups)) for (const w of list.split(' ')) m.set(w, key);
  return m;
}
const SAME = {
  en: sameWords({
    hello: 'hello hi hey hiya howdy greetings yo sup',
    friend: 'friend friends buddy buddies pal pals mate mates guys folks fellas bro bros dude dudes homie homies everyone everybody yall gang crew lads',
    bye: 'bye goodbye cya farewell',
    thank: 'thank thanks cheers grateful appreciate',
    sorry: 'sorry apologies apologize apologise apology',
    swear: 'fuck fucking fuckin fucked damn damned shit shitty crap bloody freaking frigging goddamn',
    okay: 'okay alright fine',
    yes: 'yes yeah yep yup',
    no: 'no nope nah',
    can: 'can could able',
    refund: 'refund refunds refunded reimburse reimbursed reimbursement repay repaid repayment',
    process: 'process processed processing handle handled handling dealt',
    delay: 'delay delays delayed late lateness',
    quote: 'quote quotation estimate',
    push: 'push postpone postponed reschedule rescheduled',
    see: 'see saw seen watch watched',
    crazy: 'crazy insane wild',
  }),
  fr: sameWords({
    salut: 'salut bonjour bonsoir coucou hello yo wesh hey',
    ami: 'ami amis amie amies pote potes poto potos copain copains copine copines gars mecs frerot frero bro monde tous',
    merci: 'merci remercie remercions',
    desole: 'desole desolee desoles desolees pardon excuse excusez navre navree',
    juron: 'putain merde bordel',
    accord: 'accord ok okay dac',
    oui: 'oui ouais ouaip',
    non: 'non nan',
    tu: 'tu vous toi te t',
    ton: 'ton ta votre',
    tes: 'tes vos',
  }),
};
const DROP = {
  en: new Set([...FILLERS, 'my', 'um', 'uh']),
  fr: new Set(['le', 'la', 'les', 'l', 'un', 'une', 'des', 'de', 'du', 'd', 'mon', 'ma', 'mes', 'alors', 'bon', 'ben', 'bah', 'eh', 'oh', 'juste', 'vraiment', 'tres', 'donc', 'quoi']),
};
function canon(n, lang) {
  const out = [];
  for (const w of n.split(' ')) {
    const k = SAME[lang].get(w) ?? w;
    if (!k || DROP[lang].has(k)) continue;
    if (k === 'there' && out[out.length - 1] === 'hello') continue; // "hello there" = "hello"
    out.push(k);
  }
  return out.join(' ');
}

/** How close two sentences in the same language are, 0..1 (used by the meaning check). */
export function meaningScore(a, b, lang) {
  const l = lang === 'fr' ? 'fr' : 'en';
  const norm = l === 'fr' ? normFr : normEn;
  return score(profile(canon(norm(a), l)), profile(canon(norm(b), l)));
}

/** 'vous', 'tu', 'mixed' or null for a French sentence. */
export function register(fr) {
  const s = ` ${strip(String(fr).toLowerCase()).replace(/[’'`]/g, "' ").replace(/[^a-z' -]+/g, ' ')} `;
  const vous = /[ -](vous|votre|vos)(?= )/.test(s);
  const tu = /[ -](tu|te|toi|ton|ta|tes)(?= )|[ -]t' /.test(s);
  if (vous && tu) return 'mixed';
  return vous ? 'vous' : tu ? 'tu' : null;
}

const FR_HINTS = new Set(('je j tu il elle nous vous ils elles le la les un une des du est sont suis es pas ne que qui '
  + 'et mais pour avec dans sur ce cette ces mon ma mes ton ta tes votre vos merci bonjour salut oui non tres bien '
  + 'ai as avez peux pouvez veux voulez c qu l').split(' '));
const EN_HINTS = new Set(('i you he she we they the is are am was were not that this these those my your our their '
  + 'thanks thank hello hi yes no very well can could would will please do does did have has what where when why how '
  + 'it its').split(' '));

function hints(text) {
  let fr = 0; let en = 0;
  for (const w of normFr(text).split(' ')) { if (FR_HINTS.has(w)) fr++; if (EN_HINTS.has(w)) en++; }
  return { fr, en };
}
export const looksFrench = (t) => { const h = hints(t); return h.fr >= 2 && h.fr > h.en * 2; };
export const looksEnglish = (t) => { const h = hints(t); return h.en >= 2 && h.en > h.fr * 2; };
