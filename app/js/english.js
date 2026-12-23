// English tools for Tournure: greetings, contractions and five context versions of an
// English sentence (used for French → English, and to read the English the user typed).
import { formulaEn } from './formulas.js';

const list = (s) => s.trim().split(/\s+/);
const capFirst = (s) => s.replace(/^([^\p{L}]*)(\p{L})/u, (_, sp, c) => sp + c.toUpperCase());
const COMMON = new Set(list(`the a an my your our his her their its it it's this that these those there there's here
  we we're they they're he she you you're all some no nothing everything everyone someone today tomorrow tonight
  yesterday now please can could would will do does did is are was were have has had what where when why who how
  which just so thanks thank sorry let let's don't can't won't if as at in on for to by with btw not never maybe
  still already almost very really great good nice happy same meeting meetings call delivery order payment reminder
  update lunch dinner breakfast party appointment class flight train bus package parcel email message invoice report
  file document deadline event trip holiday weekend office shop store school work traffic weather everybody nobody`));
export function lowerStartEn(s) {
  const m = s.match(/^([\p{L}']+)/u);
  const w = m ? m[1].toLowerCase() : '';
  if (!m || (!COMMON.has(w) && !COMMON.has(w.replace(/'(s|re|ll|ve|d|m)$/, '')))) return s;
  return s.charAt(0).toLowerCase() + s.slice(1);
}
const stripEnd = (s) => s.trim().replace(/\s*[.!]+$/, '');
const endWith = (s, p) => `${stripEnd(s)}${p}`;
const sp = (r) => (r ? (/^[,;:]/.test(r) ? r : ` ${r}`) : '');

// ── Greetings: "Hi John, can you…" → { core: "Can you…", greet: 'hi', name: 'John' } ──
const GREETINGS = [
  [/^(?:hey|hi|hiya|hello|howdy|yo)(?:\s+there)?(?![\p{L}])/iu, 'hi'],
  [/^good\s+morning(?![\p{L}])/iu, 'morning'],
  [/^good\s+afternoon(?![\p{L}])/iu, 'afternoon'],
  [/^good\s+evening(?![\p{L}])/iu, 'evening'],
  [/^dear(?![\p{L}])/iu, 'dear'],
];
const BUDDY = /^(?:my\s+friend|man|mate|dude|bro|buddy|pal|guys|everyone|everybody|all|folks|team|sir|madam|ma'am)(?![\p{L}])/iu;
export const GROUP = new Set(['guys', 'everyone', 'everybody', 'all', 'folks', 'team']);

export function prepareEnglish(text) {
  let s = String(text).trim();
  let greet = null;
  let name = '';
  let buddy = '';
  for (const [re, kind] of GREETINGS) {
    const m = s.match(re);
    if (m) { greet = kind; s = s.slice(m[0].length); break; }
  }
  if (greet) {
    s = s.replace(/^[\s,]+/, '');
    const b = s.match(BUDDY);
    if (b) { buddy = b[0].toLowerCase().replace(/\s+/g, ' '); s = s.slice(b[0].length); }
    else {
      const n = s.match(/^(\p{Lu}[\p{L}'-]+(?:\s+\p{Lu}[\p{L}'-]+)?)(?=\s*[,!.;:-]|\s*$)/u);
      if (n) { name = n[1]; s = s.slice(n[0].length); }
    }
    s = s.replace(/^[\s,!.;:-]+/, '');
  }
  s = s.replace(/,\s*(man|mate|dude|bro|buddy|pal|guys|everyone)(?=\s*[.!?]*\s*$)/i, (all, b) => {
    buddy = buddy || b.toLowerCase();
    return '';
  });
  return { core: capFirst(s.trim()), greet, name, buddy, group: GROUP.has(buddy) };
}

/** The greeting to put back in front of an English version. */
export function englishGreeting(ctx, { greet, name, buddy }) {
  if (!greet) return '';
  const n = name ? ` ${name}` : '';
  if (greet === 'dear') {
    if (buddy === 'sir' || buddy === 'madam' || buddy === "ma'am") {
      const t = buddy === 'sir' ? 'Sir' : 'Madam';
      return ctx === 'formal' || ctx === 'email' ? `Dear ${t},` : 'Hello,';
    }
    return ctx === 'formal' || ctx === 'email' ? `Dear${n || ' all'},` : `Hi${n},`;
  }
  if (GROUP.has(buddy)) return { formal: 'Hello everyone,', email: 'Hi all,', everyday: 'Hi everyone,', friendly: 'Hey guys,', text: 'Hey guys,' }[ctx];
  const tod = greet === 'morning' ? 'Good morning' : greet === 'afternoon' ? 'Good afternoon' : greet === 'evening' ? 'Good evening' : 'Hello';
  return { formal: `${tod}${n},`, email: `Hi${n},`, everyday: `${greet === 'hi' ? 'Hi' : tod}${n},`, friendly: `Hey${n || (buddy && !/sir|madam|ma'am/.test(buddy) ? ' mate' : '')},`, text: `Hey${n},` }[ctx];
}

// ── Contractions ────────────────────────────────────────────────
const W = '(?=\\s+[\\p{L}])'; // a word must follow ("I know who you are" stays)
const CONTRACT = [
  ['I am', "I'm", W], ['you are', "you're", W], ['we are', "we're", W], ['they are', "they're", W],
  ['it is', "it's", W], ['that is', "that's", W], ['there is', "there's", W], ['what is', "what's", W],
  ['where is', "where's", W], ['who is', "who's", W], ['how is', "how's", W],
  ['he is', "he's", W], ['she is', "she's", W], ['I will', "I'll", W], ['you will', "you'll", W], ['we will', "we'll", W],
  ['I would', "I'd", W], ['I have', "I've", '(?=\\s+(?:been|got|done|seen|sent|received|finished|made|had|just|already|never))'],
  ['do not', "don't", ''], ['does not', "doesn't", ''], ['did not', "didn't", ''], ['cannot', "can't", ''], ['can not', "can't", ''],
  ['will not', "won't", ''], ['is not', "isn't", ''], ['are not', "aren't", ''], ['was not', "wasn't", ''], ['were not', "weren't", ''],
  ['have not', "haven't", ''], ['has not', "hasn't", ''], ['could not', "couldn't", ''], ['would not', "wouldn't", ''], ['should not', "shouldn't", ''],
];
const keepCase = (src, out) => (/^\p{Lu}/u.test(src) ? out.charAt(0).toUpperCase() + out.slice(1) : out);
export function contract(s) {
  let t = s;
  for (const [long, short, after] of CONTRACT) {
    const re = new RegExp(`(^|[^\\p{L}'])(${long.replace(' ', '\\s+')})${after}(?![\\p{L}'])`, 'giu');
    t = t.replace(re, (all, pre, w) => pre + keepCase(w, short));
  }
  return t;
}
const EXPAND = [
  [/\b(I)'m\b/g, '$1 am'], [/\b(you|we|they)'re\b/gi, '$1 are'], [/\b(it|that|there|what|who|where|how|when|why|he|she)'s been\b/gi, '$1 has been'],
  [/\b(it|that|there|what|who|where|how|when|why|he|she)'s\b/gi, '$1 is'], [/\b(I|you|we|they|he|she|it)'ll\b/gi, '$1 will'],
  [/\b(I|you|we|they)'ve\b/gi, '$1 have'], [/\b(I|you|we|they|he|she)'d (been|had|done|seen)\b/gi, '$1 had $2'],
  [/\b(I|you|we|they|he|she)'d\b/gi, '$1 would'], [/\bcan't\b/gi, 'cannot'], [/\bwon't\b/gi, 'will not'],
  [/\b(do|does|did|is|are|was|were|have|has|could|would|should)n't\b/gi, '$1 not'],
];
export function expand(s) {
  let t = s;
  for (const [re, to] of EXPAND) t = t.replace(re, (...a) => keepCase(a[0], a[0].replace(new RegExp(re.source, re.flags.replace('g', '')), to)));
  return t;
}

// ── Word choice by register ─────────────────────────────────────
const sw = (s, re, to) => s.replace(re, (m, ...g) => keepCase(m, typeof to === 'function' ? to(m, ...g) : to));
export function formalEn(s) {
  let t = expand(s);
  t = sw(t, /\bthanks a lot\b/gi, 'thank you very much');
  t = sw(t, /\bthanks\b/gi, 'thank you');
  t = sw(t, /\b(yeah|yep|yup)\b/gi, 'yes');
  t = sw(t, /\bnope\b/gi, 'no');
  t = sw(t, /\bkids\b/gi, 'children');
  t = sw(t, /\bdo you want to\b/gi, 'would you like to');
  t = sw(t, /\bdo you want\b/gi, 'would you like');
  t = sw(t, /\bI want to\b/g, 'I would like to');
  t = sw(t, /\bI want\b/g, 'I would like');
  t = sw(t, /\bcan I\b/gi, 'may I');
  t = sw(t, /\bare you free\b/gi, 'are you available');
  t = sw(t, /\bget (my|the|your|our|this) (message|email|e-mail|letter|text|invoice|parcel|package|documents?)\b/gi, (m, a, b) => `receive ${a} ${b}`);
  t = sw(t, /\bgot (my|the|your|our|this) (message|email|e-mail|letter|text|invoice|parcel|package|documents?)\b/gi, (m, a, b) => `received ${a} ${b}`);
  t = sw(t, /\bok(ay)?\b/gi, 'all right');
  t = sw(t, /\bbye\b/gi, 'goodbye');
  t = sw(t, /\basap\b/gi, 'as soon as possible');
  return t;
}
export function casualEn(s) {
  let t = contract(s);
  t = sw(t, /\bthank you very much\b/gi, 'thanks so much');
  t = sw(t, /\bthank you\b/gi, 'thanks');
  t = sw(t, /\bwould you like to\b/gi, 'do you want to');
  t = sw(t, /\bchildren\b/gi, 'kids');
  t = sw(t, /\bgoodbye\b/gi, 'bye');
  t = sw(t, /\bhello\b/gi, 'hi');
  return t;
}
export function textEn(s, short = false) {
  let t = casualEn(s);
  t = sw(t, /\bby the way\b/gi, 'btw');
  t = sw(t, /\bI don't know\b/g, 'idk');
  t = sw(t, /\bas soon as possible\b/gi, 'asap');
  t = sw(t, /\bplease\b/gi, 'pls');
  t = sw(t, /\bthanks\b/gi, 'thx');
  t = sw(t, /\btomorrow\b/gi, 'tmrw');
  t = sw(t, /\bgoing to (?=[a-z])/gi, 'gonna ');
  t = sw(t, /\bwant to\b/gi, 'wanna');
  t = sw(t, /\bokay\b/gi, 'ok');
  t = sw(t, /\bminutes\b/gi, 'mins');
  if (short) {
    t = sw(t, /\byou're\b/gi, 'ur');
    t = sw(t, /\byour\b/gi, 'ur');
    t = sw(t, /\byou\b/gi, 'u');
    t = sw(t, /\bbecause\b/gi, 'cuz');
    t = sw(t, /\bsee you\b/gi, 'cya');
  }
  return t.replace(/\s*\.\s*$/, '');
}

// ── Verb forms ──────────────────────────────────────────────────
const PAST = Object.fromEntries(list(`get:got send:sent see:saw make:made have:had go:went come:came take:took give:gave
  find:found know:knew think:thought tell:told say:said buy:bought bring:brought leave:left pay:paid put:put read:read
  write:wrote speak:spoke meet:met hear:heard forget:forgot lose:lost win:won eat:ate drink:drank sleep:slept sell:sold
  understand:understood begin:began break:broke choose:chose feel:felt keep:kept let:let mean:meant run:ran sit:sat
  stand:stood spend:spent teach:taught catch:caught fly:flew drive:drove ride:rode wear:wore do:did be:was`).map((p) => p.split(':')));
const E_VERBS = new Set(list(`make take give come write close leave have use share save change arrange move prepare drive ride hope
  decide provide include compare receive believe continue update complete schedule reserve organise organize purchase
  introduce practise practice notice place replace reduce produce choose lose refuse excuse pause release increase raise
  phone smile type like love live dance serve care manage exchange create invite advise`));
const DOUBLE = new Set(list('stop plan drop shop chat get put run sit set cut let begin forget swim refer prefer admit commit submit permit regret ship'));
export function gerund(phrase) {
  return phrase.replace(/^(\p{L}+)/u, (v) => {
    const w = v.toLowerCase();
    if (w === 'be') return 'being';
    if (/ie$/.test(w)) return `${w.slice(0, -2)}ying`;
    if (/(ee|oe|ye)$/.test(w)) return `${w}ing`;
    if (/e$/.test(w)) return `${w.slice(0, -1)}ing`;
    if (DOUBLE.has(w)) return `${w}${w.slice(-1)}ing`;
    return `${w}ing`;
  });
}
function baseFromGerund(phrase) {
  return phrase.replace(/^(\p{L}+)ing/u, (all, stem) => {
    if (/(.)\1$/.test(stem) && DOUBLE.has(stem.slice(0, -1))) return stem.slice(0, -1);
    if (E_VERBS.has(`${stem}e`)) return `${stem}e`;
    return stem;
  });
}
function past(v) {
  const w = v.toLowerCase();
  if (PAST[w]) return PAST[w];
  if (/e$/.test(w)) return `${w}d`;
  if (/[^aeiou]y$/.test(w)) return `${w.slice(0, -1)}ied`;
  if (DOUBLE.has(w)) return `${w}${w.slice(-1)}ed`;
  return `${w}ed`;
}
function third(v) {
  const w = v.toLowerCase();
  if (w === 'have') return 'has';
  if (w === 'do' || w === 'go') return `${w}es`;
  if (/(s|sh|ch|x|z)$/.test(w)) return `${w}es`;
  if (/[^aeiou]y$/.test(w)) return `${w.slice(0, -1)}ies`;
  return `${w}s`;
}
const PRO = 'you|he|she|it|we|they|I|there|this|that';
const lowPro = (p) => (p === 'I' ? 'I' : p.toLowerCase());

/** "Are you free tonight?" → "you are free tonight"; "Did you get it?" → "you got it". */
export function declarativeEn(q) {
  const s = q.trim().replace(/\s*\?+$/, '');
  let m = s.match(new RegExp(`^(are|is|am|was|were|have|has|had|can|could|will|would|should|may|might|shall)\\s+(${PRO})\\b(.*)$`, 'i'));
  if (m) return `${lowPro(m[2])} ${m[1].toLowerCase()}${m[3]}`;
  m = s.match(new RegExp(`^(do|does|did)\\s+(${PRO}|(?:the|my|your|our|this|that|his|her|their)\\s+\\p{L}+)\\s+(\\p{L}+)(.*)$`, 'iu'));
  if (m && !/^(to|from|in|at|of|for|with|on)$/i.test(m[3])) {
    const aux = m[1].toLowerCase();
    const pro = new RegExp(`^(${PRO})$`, 'i').test(m[2]);
    const plural = /^(you|I|we|they)$/i.test(m[2]);
    const verb = aux === 'did' ? past(m[3]) : aux === 'does' && !plural ? third(m[3]) : m[3].toLowerCase();
    return `${pro ? lowPro(m[2]) : m[2].replace(/^\p{Lu}(?=\p{Ll})/u, (c) => c.toLowerCase())} ${verb}${m[4]}`;
  }
  // "Is breakfast included?" → "breakfast is included"
  m = s.match(/^(is|are|was|were)\s+((?:the\s+|my\s+|your\s+|our\s+|this\s+|that\s+)?\p{L}+(?:\s+\p{L}+)?)\s+(\p{L}+(?:ed|en)|open|closed|free|available|included|ready|full|possible|necessary|ok|okay|right|true|far|near|expensive|cheap|busy|late|early|on time)$/iu);
  if (m && !/\b(of|in|on|at|to|for|with|from)\b/i.test(m[2])) return `${m[2].replace(/^\p{Lu}(?=\p{Ll})/u, (c) => c.toLowerCase())} ${m[1].toLowerCase()} ${m[3]}`;
  return null;
}
const WH = 'what time|how much|how many|how long|how far|how often|what|where|when|why|who|how|which|whose';
/** "Where is the station?" → "where the station is". */
export function indirectEn(q) {
  const s = q.trim().replace(/\s*\?+$/, '');
  // Subject questions keep their order: "Who is calling?" → "who is calling".
  let m = s.match(/^(who|what|which\s+\p{L}+|what\s+time|how\s+many\s+\p{L}+)\s+(is|are|was|were)\s+(\p{L}+(?:ing|ed))\b(.*)$/iu);
  if (m) return `${m[1].toLowerCase()} ${m[2].toLowerCase()} ${m[3]}${m[4]}`;
  // "What time works for you?" → "what time works for you"; "Who called?" → "who called"
  m = s.match(/^(who|what|what\s+time|which\s+\p{L}+)\s+(\p{L}+(?:s|ed))\b(.*)$/iu);
  if (m && !/^(is|was|does|has|has|was|is|this|these|those|yours|its|hers|his|ours|theirs)$/i.test(m[2])) return `${m[1].toLowerCase()} ${m[2]}${m[3]}`;
  m = s.match(new RegExp(`^(${WH})\\s+(is|are|was|were)\\s+(.+)$`, 'i'));
  if (m) return `${m[1].toLowerCase()} ${m[3]} ${m[2].toLowerCase()}`;
  m = s.match(new RegExp(`^(${WH})\\s+(can|could|will|would|should|have|has|had|may|might)\\s+(${PRO})\\b(.*)$`, 'i'));
  if (m) return `${m[1].toLowerCase()} ${lowPro(m[3])} ${m[2].toLowerCase()}${m[4]}`;
  m = s.match(new RegExp(`^(${WH})\\s+(do|does|did)\\s+(${PRO}|(?:the|my|your|our|this|that|his|her|their)\\s+\\p{L}+)\\s+(\\p{L}+)(.*)$`, 'iu'));
  if (m && !/^(to|from|in|at|of|for|with|on)$/i.test(m[4])) {
    const aux = m[2].toLowerCase();
    const subj = /^(you|I|we|they)$/i.test(m[3]) ? lowPro(m[3]) : m[3].replace(/^\p{Lu}(?=\p{Ll})/u, (c) => c.toLowerCase());
    const plural = /^(you|I|we|they)$/i.test(m[3]);
    const verb = aux === 'did' ? past(m[4]) : aux === 'does' && !plural ? third(m[4]) : m[4].toLowerCase();
    return `${m[1].toLowerCase()} ${subj} ${verb}${m[5]}`;
  }
  return null;
}

// ── Five context versions of one English sentence ───────────────
const V = (text, tip, framed = false) => (text ? { text: text.replace(/\s+/g, ' ').replace(/\s+([,.!?])/g, '$1').trim(), tip, framed } : null);
const IMPERATIVE = new Set(list(`send call tell give let bring take wait come check help show remember keep look listen stop leave put make
  sit write read open close turn pick meet follow try book reserve pay buy order contact confirm cancel forward find get go ask
  answer reply text email ring hold hurry drive watch sign fill print add remove use join say update share save change move
  arrange prepare schedule review approve sort fix call`));

function requestOf(s) {
  const t = s.trim();
  let m = t.match(/^(?:can|could|would|will)\s+you\s+(?:please\s+)?(.+?)(?:,?\s+please)?\s*\?$/i);
  if (m) {
    let x = m[1];
    if (/^mind\s+/i.test(x)) x = baseFromGerund(x.replace(/^mind\s+/i, ''));
    if (/^(like|be able|have time|be free)/i.test(x)) return null;
    return { x, neg: false };
  }
  m = t.match(/^would\s+you\s+mind\s+(.+?)\s*\?$/i);
  if (m) return { x: baseFromGerund(m[1]), neg: false };
  m = t.match(/^please,?\s+(do\s+not|don't)\s+(.+?)\s*[.!]?$/i) || t.match(/^(do\s+not|don't)\s+(.+?)(?:,?\s+please)?\s*[.!]?$/i);
  if (m) return { x: m[2], neg: true };
  m = t.match(/^please,?\s+(.+?)\s*[.!]?$/i);
  if (m) return { x: m[1].replace(/^(\p{Lu})/u, (c) => c.toLowerCase()), neg: false };
  m = t.match(/^(\p{L}+)(.*?)(?:,?\s+please)?\s*[.!]?$/u);
  if (m && IMPERATIVE.has(m[1].toLowerCase()) && !/\?$/.test(t)) return { x: `${m[1].toLowerCase()}${m[2]}`, neg: false };
  return null;
}

function requestPools({ x, neg }) {
  const txt = (y) => textEn(y, true);
  if (neg) {
    const remember = /^forget\s+/i.test(x) ? x.replace(/^forget\s+/i, '') : '';
    return {
      formal: [V(`Please do not ${x}.`, 'Instructions to guests, clients or anyone you address formally.'), V(remember ? `Please remember ${remember}.` : `Please make sure not to ${x}.`, 'A polite written reminder.')],
      email: [V(`Please don't ${x}.`, 'A clear reminder in a work email.'), V(remember ? `Just a reminder ${/^to\b/i.test(remember) ? remember : `to bring ${remember}`}.` : `Just a reminder not to ${x}.`, 'Friendly reminder to colleagues.')],
      everyday: [V(`Don't ${x}, please.`, 'Polite spoken reminder.')],
      friendly: [V(`Don't ${x}!`, 'Reminding a friend.'), V(`Hey, don't ${x}!`, 'Getting a friend’s attention.')],
      text: [V(`Don't ${txt(x)} pls`, 'A quick text reminder.'), V(`Pls don't ${txt(x)}!`, 'Texting a friend.')],
    };
  }
  const hasMe = /\b(me|us)\b/i.test(x);
  return {
    formal: [V(`Could you please ${x}?`, 'Strangers, officials, older people: the safe polite choice.'), V(`Would you be so kind as to ${x}?`, 'Extra courteous, e.g. asking a favour of someone you don’t know.'), V(`I would be grateful if you could ${x}.`, 'Formal letters and official requests.')],
    email: [V(`Could you ${x}, please?`, 'A standard request to a colleague or client.'), V(`Would you mind ${gerund(x)}?`, 'Softer, when you’re asking a favour.'), V(`Please ${x}.`, 'Clear and direct; fine in most work emails.')],
    everyday: [V(`Can you ${x}, please?`, 'Shops, neighbours, colleagues: natural and polite.'), V(`Could you ${x}?`, 'Neutral and polite; works almost anywhere.')],
    friendly: [V(`Can you ${x}?`, 'Friends, family and close colleagues.'), V(hasMe ? `Could you ${x}? Thanks!` : `Could you ${x} for me?`, 'A softer way to ask a friend.'), V(`Mind ${gerund(x)}?`, 'Very relaxed, spoken.')],
    text: [V(`Can u ${txt(x)} pls?`, 'A quick text to a friend.'), V(`Pls ${txt(x)}`, 'Very casual: close friends only.')],
  };
}

const THANKS = /^(?:thank\s+you\s+(?:very|so)\s+much|thanks\s+a\s+lot|thanks\s+so\s+much|many\s+thanks|thank\s+you|thanks)(?![\p{L}])/iu;
const SORRY = /^(?:I'm\s+|I\s+am\s+)?(?:so\s+|very\s+|really\s+|terribly\s+|truly\s+)?sorry(?![\p{L}])|^(?:my\s+)?apologies(?![\p{L}])|^I\s+apologi[sz]e(?![\p{L}])/iu;

function thanksPools(s) {
  let r = stripEnd(s.replace(THANKS, '')).trim();
  if (/^again\b/i.test(r)) {
    r = r.replace(/^again\s*/i, '');
    return {
      formal: [V(`Thank you once again${sp(r)}.`, 'Thanking someone again, formally.')],
      email: [V(`Many thanks again${sp(r)}.`, 'A common way to end a work email.')],
      everyday: [V(`Thank you again${sp(r)}.`, 'Thanking someone again, in person or on the phone.')],
      friendly: [V(`Thanks again${sp(r)}!`, 'Thanking a friend again.')],
      text: [V(`Thx again${sp(textEn(r, true))}!`, 'A quick thank-you text.'), V(`Thanks again${sp(textEn(r, true))} 🙏`, 'Texting, with the usual emoji.')],
    };
  }
  const forPart = /^(for|to)\b/i.test(r);
  // "Thank you so much" keeps its warmth in the everyday version too.
  const strong = /^(?:thank\s+you\s+(?:very|so)\s+much|thanks\s+a\s+lot|thanks\s+so\s+much|many\s+thanks)/i.test(s);
  return {
    formal: [V(`Thank you very much${sp(r)}.`, 'Polite thanks to a client, official or someone you don’t know.'), forPart ? V(`I am very grateful${sp(r)}.`, 'Warm, formal thanks in a letter.') : null],
    email: [V(`Many thanks${sp(r)}.`, 'Friendly but professional thanks in an email.'), V(`Thanks so much${sp(r)}.`, 'Warmer thanks to a colleague.')],
    everyday: [strong ? V(`Thank you so much${sp(r)}.`, 'Warm everyday thanks, in person or on the phone.') : null, V(`Thank you${sp(r)}.`, 'Everyday thanks, in person or on the phone.'), V(`Thanks${sp(r)}.`, 'Short and natural.')],
    friendly: [V(`Thanks a lot${sp(r)}!`, 'Thanking a friend.'), V(`Thanks a million${sp(r)}!`, 'When a friend really helped you.')],
    text: [V(`Thx${sp(textEn(r))}!`, 'A quick thank-you text.'), V(`Thanks${sp(textEn(r))} 🙏`, 'Texting, with the usual emoji.')],
  };
}

// "Sorry, I'll be late." / "I'll be late, sorry." → an apology plus a piece of news.
function sorryClausePools(clause) {
  const m = stripEnd(clause).replace(/^[,;:\s]+/, '');
  return {
    formal: [V(`I apologize, but ${lowerStartEn(expand(m))}.`, 'Formal apology to a client, official or someone senior.'), V(`Please accept my apologies: ${lowerStartEn(expand(m))}.`, 'Polite written apology.')],
    email: [V(`Apologies, but ${lowerStartEn(contract(m))}.`, 'Standard apology in a work email.'), V(`I'm sorry to say that ${lowerStartEn(contract(m))}.`, 'Polite and clear.')],
    everyday: [V(`Sorry, ${lowerStartEn(contract(m))}.`, 'Everyday apology, in person or on the phone.'), V(`${contract(m)}, sorry.`, 'Natural and quick.')],
    friendly: [V(`So sorry, ${lowerStartEn(casualEn(m))}!`, 'Apologising to a friend.'), V(`Really sorry, ${lowerStartEn(casualEn(m))}!`, 'When you really mean it.')],
    text: [V(`Sorry, ${lowerStartEn(textEn(m, true))} 🙏`, 'Quick apology by text.'), V(`Sry ${lowerStartEn(textEn(m, true))}`, 'Very casual texting.')],
  };
}
const CLAUSE_START = /^[,;:\s]*(?:I|I'm|I'll|I've|I'd|we|we're|we'll|you|it|it's|there|the|this|that|my|our|he|she|they)(?![\p{L}])/iu;
const TRAILING_SORRY = /^(.+?)[,;]?\s+(?:sorry(?: about that)?|so sorry|my apologies|apologies)\s*[.!]*$/iu;

// "Sorry for your loss" and "sorry to hear that" are sympathy, not apologies.
function sympathyPools(r) {
  if (/\bloss\b/i.test(r)) return formulaEn('my condolences');
  return {
    formal: [V(`I am very sorry${sp(r)}.`, 'Formal sympathy.')],
    email: [V(`I was sorry${sp(r)}.`, 'Kind and professional.')],
    everyday: [V(`I'm sorry${sp(r)}.`, 'Sincere, with anyone.')],
    friendly: [V(`Oh no, I'm so sorry${sp(r)}!`, 'Comforting a friend.')],
    text: [V(`Oh no 😢 sorry${sp(textEn(r))}`, 'Sympathy by text.')],
  };
}

function sorryPools(s) {
  const r = stripEnd(s.replace(SORRY, '')).trim();
  if (/^(?:to hear|for your loss|about your loss|for what happened)/i.test(r)) return sympathyPools(r);
  if (CLAUSE_START.test(r) && !/^(?:for|about)\b/i.test(r)) return sorryClausePools(r);
  const forPart = /^(for|about)\b/i.test(r);
  return {
    formal: [forPart ? V(`I sincerely apologize${sp(r.replace(/^about\b/i, 'for'))}.`, 'Formal apology to a client, official or someone senior.') : V(`I am very sorry${sp(expand(r))}.`, 'Formal and sincere.'), forPart ? V(`Please accept my apologies${sp(r.replace(/^about\b/i, 'for'))}.`, 'Polite written apology.') : null],
    email: [V(`Apologies${sp(forPart ? r.replace(/^about\b/i, 'for') : r ? `that ${r}` : '')}.`, 'Standard apology in a work email.'), V(`I'm sorry${sp(r)}.`, 'Plain and sincere.')],
    everyday: [V(`I'm sorry${sp(r)}.`, 'Everyday apology, in person or on the phone.'), V(`Sorry${sp(r)}.`, 'Quick and natural.')],
    friendly: [V(`So sorry${sp(r)}!`, 'Apologising to a friend.'), V(`Really sorry${sp(r)}!`, 'When you really mean it.')],
    text: [V(`Sry${sp(textEn(r))}`, 'Quick apology by text.'), V(`Sorry${sp(textEn(r))} 🙏`, 'Texting, a bit warmer.')],
  };
}

function wishPools(s) {
  let m = s.match(/^have\s+a\s+(?:nice|good|great|lovely|wonderful|pleasant)\s+([\p{L}-]+(?:\s+[\p{L}-]+)?)\s*[!.]?$/iu);
  if (m) {
    const n = m[1];
    return {
      formal: [V(`I wish you a pleasant ${n}.`, 'Formal goodbye in a letter or to a client.')],
      email: [V(`Have a great ${n}.`, 'Common email sign-off.'), V(`Wishing you a lovely ${n}.`, 'Warm sign-off.')],
      everyday: [V(`Have a nice ${n}!`, 'Everyday goodbye, e.g. to a shop assistant.')],
      friendly: [V('Have a good one!', 'Relaxed goodbye to a friend.'), V(`Enjoy your ${n}!`, 'Warm and friendly.')],
      text: [V(`Have a good ${n} 😊`, 'Texting a friend.'), V(`Have a gr8 ${n}!`, 'Very casual.')],
    };
  }
  m = s.match(/^happy\s+(.+?)\s*[!.]?$/i);
  if (m) {
    return {
      formal: [V(`I wish you a very happy ${m[1]}.`, 'Formal wishes in a card or letter.')],
      email: [V(`Wishing you a happy ${m[1]}!`, 'Wishes to a colleague.')],
      everyday: [V(`Happy ${m[1]}!`, 'The usual way to say it.')],
      friendly: [V(`Happy ${m[1]}! Hope it’s a great one!`, 'To a friend.')],
      text: [V(`Happy ${m[1]}!! 🎉`, 'Texting a friend.')],
    };
  }
  if (/^good\s+luck\b/i.test(s)) {
    const r = stripEnd(s.replace(/^good\s+luck/i, '')).trim();
    return {
      formal: [V(`I wish you the best of luck${sp(r)}.`, 'Formal good wishes.')],
      email: [V(`Best of luck${sp(r)}!`, 'Encouraging a colleague.')],
      everyday: [V(`Good luck${sp(r)}!`, 'The usual way to say it.')],
      friendly: [V(`Good luck${sp(r)}, you’ve got this!`, 'Cheering on a friend.')],
      text: [V(`Good luck${sp(r)}!! 🤞`, 'Texting a friend.')],
    };
  }
  return null;
}

function questionPools(s, { greeted }) {
  const c = contract(s);
  // "Do you know where the station is?" asks where the station is.
  const know = s.match(/^(?:do|would) you (?:happen to )?know (where|what|when|how|why|who|which|whose|if|whether)\b(.*?)\s*\?*$/i);
  if (know) {
    const ind = `${know[1].toLowerCase()}${know[2]}`;
    return {
      formal: [V(`Could you tell me ${ind}?`, 'Asking a stranger or official for information.'), V(`Would you happen to know ${ind}?`, 'Very polite, e.g. to a passer-by.')],
      email: [V(`Could you let me know ${ind}?`, 'Asking for information at work.'), V(`I was wondering ${ind}.`, 'A gentle way to ask in an email.')],
      everyday: [V(c, 'Natural and neutral.'), V(`Excuse me, ${lowerStartEn(c)}`, 'Stopping someone in the street or a shop.')],
      friendly: [greeted ? null : V(`Hey, ${lowerStartEn(casualEn(s))}`, 'Asking a friend.'), V(`Any idea ${ind}?`, 'Relaxed, with friends.')],
      text: [V(textEn(s, true), 'Texting a friend.'), V(`Any idea ${textEn(ind, true)}?`, 'Asking a friend by text.')],
    };
  }
  const wh = new RegExp(`^(${WH})\\b`, 'i').test(s);
  if (wh) {
    const ind = indirectEn(expand(s));
    // "Do you know what you mean?" makes no sense: only ask if they know about something else.
    const askKnow = ind && !/\b(you|your|yours|yourself)\b/i.test(ind);
    return {
      formal: [ind ? V(`Could you tell me ${ind}?`, 'Asking a stranger or official for information.') : null, V(formalEn(s), 'Complete and polite.')],
      email: [ind ? V(`Could you let me know ${ind}?`, 'Asking for information at work.') : null, ind ? V(`May I ask ${ind}?`, 'Polite and a little formal.') : null, V(formalEn(s), 'Direct question in an email.')],
      everyday: [V(c, 'Natural and neutral.'), V(`Excuse me, ${lowerStartEn(c)}`, 'Stopping someone in the street or a shop.')],
      friendly: [greeted ? null : V(`Hey, ${lowerStartEn(casualEn(s))}`, 'Asking a friend.'), askKnow ? V(`Do you know ${ind}?`, 'Relaxed and friendly.') : null, V(`So, ${lowerStartEn(casualEn(s))}`, 'Mid-conversation with a friend.')],
      text: [V(textEn(s, true), 'Texting a friend.'), askKnow ? V(`Do u know ${textEn(ind, true)}?`, 'Asking a friend by text.') : null, V(textEn(s), 'A normal text.'), V(`Quick q: ${lowerStartEn(textEn(s, true))}`, 'Starting a chat with a question.')],
    };
  }
  const dec = declarativeEn(expand(s));
  const short = c.replace(/^(?:are|do)\s+(you)\s+/i, (m, y) => `${y} `);
  return {
    formal: [V(formalEn(s), 'Most polite: strangers, officials, older people.'), dec ? V(`Could you tell me whether ${formalEn(dec)}?`, 'Formal and indirect, e.g. at a reception desk.') : null, dec ? V(`May I ask whether ${formalEn(dec)}?`, 'Very polite and indirect.') : V(`Excuse me, ${lowerStartEn(formalEn(s))}`, 'Polite way to start with someone you don’t know.')],
    email: [dec ? V(`Could you let me know whether ${dec}?`, 'Soft question in a work email.') : null, dec ? V(`I was wondering whether ${dec}.`, 'Gentle way to ask in an email.') : null, V(formalEn(s), 'Clear question in an email.'), V(`Quick question: ${lowerStartEn(c)}`, 'Short question to a colleague.')],
    everyday: [V(c, 'Neutral and polite; works almost anywhere.')],
    friendly: [greeted ? null : V(`Hey, ${lowerStartEn(casualEn(s))}`, 'How friends usually ask.'), V(`So, ${lowerStartEn(casualEn(s))}`, 'Mid-conversation with a friend.')],
    text: [V(textEn(short !== c ? short : s, true), 'Texting a friend.'), V(textEn(s), 'A normal text.'), V(`Quick q: ${lowerStartEn(textEn(s, true))}`, 'Starting a chat with a question.')],
  };
}

// "That's amazing!" → "That's really amazing!"
function withReally(s) {
  const m = s.match(/\b(is|'s|are|'re|was|were|looks|sounds|seems|feels|am|'m)\s+(?!really\b|very\b|so\b|not\b|a\b|an\b|the\b|too\b)/i);
  if (!m) return null;
  const at = m.index + m[1].length;
  return `${s.slice(0, at)} really${s.slice(at)}`;
}

function exclamationPools(s) {
  const c = contract(s);
  const fo = formalEn(s);
  const strong = withReally(c);
  return {
    formal: [V(endWith(fo, '.'), 'Calm and polished.'), V(`I must say, ${lowerStartEn(endWith(fo, '.'))}`, 'Formal and sincere.')],
    email: [V(strong ? endWith(strong, '!') : `${stripEnd(c)}, I must say.`, 'Warm but professional.')],
    everyday: [V(c, 'Natural and spontaneous.')],
    friendly: [V(`Wow, ${lowerStartEn(casualEn(s))}`, 'Reacting with a friend.'), V(`Honestly, ${lowerStartEn(casualEn(s))}`, 'Sharing your reaction with a friend.')],
    text: [V(`${stripEnd(textEn(s))}!!`, 'Texting a friend.'), V(`${stripEnd(textEn(s))} 😄`, 'Texting, with an emoji.')],
  };
}

// What kind of statement it is decides which framings sound natural.
const PERSONAL_EN = /^(?:i (?:really |truly |so |just |honestly |also |still |do not |don't |really don't )?(?:think|believe|feel|love|like|hate|miss|hope|wish|want|prefer|regret|understand|doubt|guess|suppose|adore|appreciate|enjoy|can't wait|would love|would like|'d love|'d like)|(?:i'm|i am) (?:(?:so|really|very|truly|a bit|not|quite|pretty|super|extremely|incredibly|a little) )*(?:happy|glad|sorry|sad|tired|sick|sure|certain|proud|disappointed|surprised|worried|stressed|lost|excited|grateful|thankful|in love|upset|angry|delighted|thrilled|exhausted|bored|hungry|thirsty|cold|hot|nervous|scared|afraid|confused))\b/i;
const TIME_EN = /\b(?:today|tomorrow|tonight|this (?:morning|afternoon|evening|week|month|year)|next (?:week|month|year)|monday|tuesday|wednesday|thursday|friday|saturday|sunday|january|february|march|april|june|july|august|september|october|november|december|noon|midnight|as soon as possible|asap|until|since)\b|\b\d{1,2}(?::\d{2})?\s*(?:am|pm)\b|\bat \d{1,2}(?::\d{2})?\b/i;
const NEWS_EN = /\b(?:has been|have been|was|were|is|are|will be)\s+(?:(?:now|already|just)\s+)?(?:cancell?ed|postponed|moved|confirmed|sent|received|finished|closed|opened|delivered|approved|signed|scheduled|planned|booked|paid|published|launched|accepted|rejected|updated|changed|delayed|rescheduled)\b|\b(?:closes|opens|starts|begins|ends|finishes|departs|takes place|will take place)\b/i;
const POSITIVE_EN = /\b(?:love|like|adore|enjoy|happy|glad|proud|excited|thrilled|delighted|grateful|thankful|miss|great|amazing|wonderful|can't wait)\b/i;
const NEGATIVE_EN = /\b(?:sad|tired|sick|disappointed|worried|stressed|upset|angry|exhausted|bored|scared|afraid|nervous|hate|sorry)\b/i;
const PROMISE_EN = new Set(list(`call ring text email write send get let keep check look confirm take handle help do try ask bring book reserve
  prepare forward reply answer contact think remember pass tell update follow sort see message`));

function promisePools(subject, rest, s) {
  const we = /^we$/i.test(subject);
  const r = stripEnd(rest);
  return {
    formal: [V(endWith(formalEn(s), '.'), 'Polished wording, safe in any formal situation.'), V(`Rest assured that ${we ? 'we' : 'I'} will ${r}.`, 'A formal promise to a client or someone senior.')],
    email: [V(`${we ? 'We' : 'I'} will make sure to ${r}.`, 'A reliable promise in a work email.'), V(`${we ? "We'll" : "I'll"} be sure to ${r}.`, 'Friendly and professional.')],
    everyday: [V(endWith(contract(s), '.'), 'Natural, with anyone.')],
    friendly: [V(`Don't worry, ${we ? "we'll" : "I'll"} ${casualEn(r)}!`, 'Reassuring a friend.'), V(`${we ? "We'll" : "I'll"} ${casualEn(r)}, promise!`, 'A friendly promise.')],
    text: [V(textEn(s, true), 'How most people would text it.'), V(`Will ${textEn(r, true)} 👍`, 'Texting: dropping “I” is normal.')],
  };
}

function personalPools(s) {
  const c = contract(s);
  const fo = formalEn(s);
  const opinion = /^i (?:really )?(?:think|believe|guess|suppose)\b/i.test(s);
  const emoji = POSITIVE_EN.test(s) ? ' 😊' : NEGATIVE_EN.test(s) ? ' 😕' : ' 🙂';
  // "I think it's a good idea." → "In my opinion, it is a good idea."
  const op = s.match(/^I (?:really )?(?:think|believe|guess|suppose) (?:that )?(.+?)\s*[.!]?$/i);
  if (op && !/^so$/i.test(op[1])) {
    const x = op[1];
    return {
      formal: [V(`In my opinion, ${formalEn(x)}.`, 'Giving your view formally.'), V(`I believe that ${formalEn(x)}.`, 'Formal and confident.')],
      email: [V(`In my view, ${contract(x)}.`, 'Giving your view in a work email.'), V(`I'd say that ${contract(x)}.`, 'Softer, still professional.')],
      everyday: [V(endWith(c, '.'), 'Natural and polite, for most conversations.')],
      friendly: [V(`Honestly, ${lowerStartEn(casualEn(s))}`, 'Speaking frankly with a friend.', true), V(`You know, ${lowerStartEn(casualEn(s))}`, 'Gentle and personal.', true)],
      text: [V(`Tbh ${lowerStartEn(textEn(s, true))}`, '« Tbh » = to be honest.', true), V(`${textEn(s, true)} 🙂`, 'Texting, with an emoji.')],
    };
  }
  // "I hope you had a good weekend." → "I sincerely hope that…", "Hope u had… 🤞"
  const hope = s.match(/^I (?:really )?hope (?:that )?(.+?)\s*[.!]?$/i);
  if (hope) {
    const x = hope[1];
    return {
      formal: [V(`I sincerely hope that ${formalEn(x)}.`, 'Formal and warm.')],
      email: [V(`I do hope ${contract(x)}.`, 'Warm and professional.'), V(`Hoping ${contract(x)}.`, 'A light closing line.')],
      everyday: [V(endWith(c, '.'), 'Natural, with anyone.')],
      friendly: [V(`I really hope ${casualEn(x)}!`, 'Warm, with friends.')],
      text: [V(`Hope ${textEn(x, true)} 🤞`, 'Texting, fingers crossed.')],
    };
  }
  return {
    formal: [V(fo, 'Polished wording for formal situations.'), V(`Please know that ${lowerStartEn(fo)}`, 'Formal and sincere.', true), opinion ? V(`In my opinion, ${fo.replace(/^I (?:really )?(?:think|believe|guess|suppose) (?:that )?/i, '')}`, 'Giving your view formally.', true) : null],
    email: [V(`I wanted to let you know that ${lowerStartEn(c)}`, 'Sharing a feeling or an opinion in a work email.', true), V(`I just wanted to say that ${lowerStartEn(c)}`, 'Warm and simple.', true)],
    everyday: [V(endWith(c, '.'), 'Natural and polite, for most conversations.')],
    friendly: [V(`Honestly, ${lowerStartEn(casualEn(s))}`, 'Speaking from the heart with a friend.', true), V(`You know, ${lowerStartEn(casualEn(s))}`, 'Gentle and personal.', true)],
    text: [V(textEn(s, true), 'How most people would text it.'), opinion ? V(`Tbh ${lowerStartEn(textEn(s, true))}`, '« Tbh » = to be honest.', true) : null, V(`${textEn(s, true)}${emoji}`, 'Texting, with an emoji.')],
  };
}

// "Meeting cancelled." has no verb, so it can't follow "Please note that…".
const AUX_EN = /\b(?:am|is|are|was|were|be|been|has|have|had|do|does|did|will|would|can|could|shall|should|may|might|must|need|needs|want|wants)\b|\p{L}'(?:s|re|ll|ve|d|m)\b/iu;
function hasVerbEn(s) {
  if (AUX_EN.test(s)) return true;
  if (/^(?:i|you|we|they|he|she|it|there|this|that|who|everyone|everybody|nobody|someone)\s+\p{L}+/iu.test(s)) return true;
  return /^(?:the|this|that|these|those|my|our|your|his|her|their|its|a|an|some|every|each|no)\s+(?:\p{L}+\s+){0,3}?\p{L}+(?:s|ed)\s+\p{L}/iu.test(s);
}

function statementPools(s) {
  const c = contract(s);
  if (/!\s*$/.test(s)) return exclamationPools(s);
  const pm = s.match(/^(I|we)(?:'ll| will) (?!not\b)(\S+)(.*)$/i);
  if (pm && PROMISE_EN.has(pm[2].toLowerCase())) return promisePools(pm[1], `${pm[2]}${pm[3]}`, s);
  if (PERSONAL_EN.test(s)) return personalPools(s);
  const that = hasVerbEn(s);
  const news = that && (TIME_EN.test(s) || NEWS_EN.test(s));
  const plain = endWith(c, '.');
  return {
    formal: [V(formalEn(s), 'Polished wording, safe in any formal situation.'), news ? V(`I would like to inform you that ${lowerStartEn(formalEn(s))}`, 'Formal notice to a client, official or someone you don’t know.', true) : null, news ? V(`Please be advised that ${lowerStartEn(formalEn(s))}`, 'Official tone, letters and announcements.', true) : null, that ? V(`I should mention that ${lowerStartEn(formalEn(s))}`, 'Pointing something out politely.', true) : V(`Please note: ${lowerStartEn(formalEn(s))}`, 'A formal heads-up.', true)],
    email: [that ? V(`Please note that ${lowerStartEn(s)}`, 'A heads-up to colleagues or clients.', true) : V(`Just a quick note: ${lowerStartEn(c)}`, 'A heads-up to colleagues or clients.', true), V(`Just to let you know, ${lowerStartEn(c)}`, 'Friendly update to a colleague.', true), that ? V(`I wanted to let you know that ${lowerStartEn(c)}`, 'Polite update by email.', true) : null],
    everyday: [V(plain, 'Natural and polite, for most conversations.')],
    friendly: [V(casualEn(s), 'Plain version for friends and family.'), V(`By the way, ${lowerStartEn(casualEn(s))}`, 'Mentioning it in passing to a friend.', true), V(`Just so you know, ${lowerStartEn(casualEn(s))}`, 'Telling a friend something they should know.', true)],
    text: [V(textEn(s, true), 'How most people would text it.'), V(`FYI ${lowerStartEn(textEn(s))}`, 'Quick heads-up by text.', true), V(`Btw ${lowerStartEn(textEn(s))}`, 'Very casual texting.', true)],
  };
}

/** Candidate versions of one English sentence, per context (first = preferred). */
export function englishPools(sentence, { greeted = false } = {}) {
  const s = sentence.trim();
  if (!s) return null;
  const formula = formulaEn(s);
  if (formula) return { ...formula, minor: true };
  const req = requestOf(s);
  if (req) return requestPools(req);
  if (THANKS.test(s)) return thanksPools(s);
  if (SORRY.test(s)) return sorryPools(s);
  const trailing = s.match(TRAILING_SORRY);
  if (trailing && CLAUSE_START.test(trailing[1])) return sorryClausePools(trailing[1]);
  const wish = wishPools(s);
  if (wish) return wish;
  if (/\?\s*$/.test(s)) return questionPools(s, { greeted });
  return statementPools(s);
}
