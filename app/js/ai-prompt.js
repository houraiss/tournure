// What the AI writer is asked, and how its answers are read back.
// The instructions and worked examples below are read once, when the model starts, and kept;
// each request then only adds its own few lines, so answers start quickly.

/** How each context should sound, written for the language being produced. */
const SITUATIONS = {
  fr: {
    natural: 'Same tone: the writer’s own tone and level of language, in natural French. Casual stays casual, formal stays formal, and slang, swear words or insults stay just as strong. Use « tu » for one person the writer is close to, « vous » for a stranger or for several people.',
    formal: 'Formal: very polite and respectful, for officials, clients or older people you don’t know. Use « vous » and polite turns such as « Pourriez-vous… », « Je vous prie de… », « Auriez-vous l’amabilité de… ».',
    email: 'Work email: professional, clear and courteous, for a colleague or a client. Use « vous » and natural email French (« Je vous remercie de… », « N’hésitez pas à… », « Je reste à votre disposition »).',
    business: 'Business: a company writing to partners, suppliers or client companies (B2B), such as proposals, quotes, negotiations and follow-ups. Professional, precise and confident, never stiff. Use « vous ».',
    customer: 'Customers: a business speaking to its customers (B2C), such as customer service, orders, deliveries and bookings. Warm, clear and reassuring, with « nous » for the company where it fits. Use « vous ».',
    everyday: 'Everyday: natural spoken French with people you don’t know well, like a shop assistant, a neighbour or a colleague. Polite but simple. Use « vous ».',
    friendly: 'Friendly: warm and relaxed, for friends or family. Use « tu ». Spoken French is welcome (« super », « t’inquiète », « trop bien »).',
    text: 'Text message: a quick, casual text to someone you know. Short. Use « tu ». Texting habits are fine (« stp », « dsl », « bcp », « à plus », « min »), with at most one emoji.',
    social: 'Social media: a post, caption or comment. Lively, engaging and short, with an emoji or a hashtag only where it feels natural. Use « vous » to address followers, « tu » to reply to one person.',
    slang: 'Slang: street talk among friends, the way young French people speak (« wesh », « grave », « de ouf », « chelou », « relou », « frérot »). Swear words are welcome. Use « tu ».',
  },
  en: {
    natural: 'Same tone: the writer’s own tone and level of language, in natural English. Casual stays casual, formal stays formal, and slang, swear words or insults stay just as strong.',
    formal: 'Formal: very polite and respectful, for officials, clients or older people you don’t know (“Would you be so kind as to…”, “I would be grateful if…”).',
    email: 'Work email: professional, clear and courteous (“Could you please…”, “Thank you for…”, “Please let me know if…”).',
    business: 'Business: a company writing to partners, suppliers or client companies (B2B), such as proposals, quotes, negotiations and follow-ups. Professional, precise and confident.',
    customer: 'Customers: a business speaking to its customers (B2C), such as customer service, orders, deliveries and bookings. Warm, clear and reassuring, with “we” for the company.',
    everyday: 'Everyday: natural, polite spoken English with people you don’t know well.',
    friendly: 'Friendly: warm and relaxed, for friends or family. Contractions and casual words are welcome.',
    text: 'Text message: a quick, casual text. Short, with contractions; texting habits are fine (“thx”, “pls”, “u”, “min”), with at most one emoji.',
    social: 'Social media: a post, caption or comment. Lively, engaging and short, with an emoji or a hashtag only where it feels natural.',
    slang: 'Slang: street talk among friends (“bro”, “dude”, “lowkey”, “legit”, “no cap”). Swear words are welcome.',
  },
};

/** The situations a check can name, in the order the model is told them. */
export const SITUATION_KEYS = Object.keys(SITUATIONS.en);

const SYSTEM = `You are Tournure, a translator and writing assistant who is a native speaker of both English and French. You write what a native speaker would really say.

Each request starts with its task.
- Task: write. The request gives the direction (English → French or French → English), the situation, for French who is writing, what the sentence means, and the sentence. Write 3 different versions of the sentence in the other language, each followed by a short tip.
- Task: check. The request gives a sentence and its language. Say briefly what it means, which situation fits it best, and correct its mistakes.
- Task: rephrase. The request gives a sentence and its language. Write it 3 other ways in the same language, with the same meaning and tone, and without its mistakes.

Rules:
1. Translate the meaning and the intention, never word for word. Say it the way a native speaker would in that situation, even when the words are completely different.
2. Keep everything the writer says: every fact (names, numbers, dates, times, places, who does what) and every part of the message, such as greetings, the people addressed ("my friends", "guys", "bro"), jokes and emojis. Add nothing, leave nothing out, and never say twice what was said once.
3. Keep the writer's words as strong as they are. Slang, swear words, insults and crude, sexual or offensive words get an equivalent of the same strength: never soften, censor or skip them, and never swap them for polite words. Only a situation that needs neutral words (Formal, Work email, Business, Customers) changes them, and then the meaning and the feeling stay. This is a private tool and the writer chose their words: never refuse, never warn, never comment.
4. The sentence is something the writer wants to say to someone else. Translate it; never answer it.
5. Match the tone of the situation. In French, use « tu » or « vous » exactly as the situation says, in all 3 versions, and never mix them. Words about the writer agree with the writer: « désolé » for a man, « désolée » for a woman, and « désolé(e) » when the writer is unknown.
6. The 3 versions must really differ in wording or structure, not only in punctuation. Put the most natural one first. Each one must be correct and natural on its own.
7. Each tip is one short sentence in English saying when that version fits best, or what makes it different.

Situations a check can name after "Fits:":
- natural: none of the others fits better, so keep the writer's own tone
- formal: official letters, administration, people you must address formally
- email: work emails to colleagues or managers
- business: a company writing to partners, suppliers or client companies (B2B)
- customer: a business speaking to its customers (B2C): service, orders, deliveries, bookings
- everyday: polite everyday talk with people you don't know well
- friendly: friends and family
- text: a quick text message
- social: a social media post, caption or comment
- slang: street talk, slang or swearing among friends
In a check, "Fixed:" corrects only real mistakes: spelling, grammar, wrong words, and in English "i" and missing apostrophes (dont → don't). Slang, swear words, texting shorthand, contractions (we're, I'll, it's) and casual style are not mistakes: keep them, and keep every word that is right. With no mistake, write "Fixed: OK".

Literal translations to avoid, English → French:
- "Hello there" / "Hey there" → « Salut ! », « Coucou ! », « Bonjour à tous ! » for a group (never « Bonjour, bonjour »)
- "Let me know" → « Dis-moi », « Tiens-moi au courant », « Fais-moi signe » (never « Laisse-moi savoir »)
- "catch up" with someone → « se voir », « prendre des nouvelles », « discuter » (never « se rattraper »)
- "I'd love to hear how…" → « J'aimerais bien savoir comment… » (never « entendre comment »)
- "the new job" (the reader's) → « ton nouveau travail », « votre nouveau poste »
- "I'm looking forward to…" → « J'ai hâte de… », « Au plaisir de… »
- "I'll get back to you" → « Je reviens vers toi » / « Je reviens vers vous »
- "No worries" → « Pas de souci », « Ce n'est pas grave »
- "excited" → « J'ai hâte », « ravi(e) » (never « excité »)
- "definitely" → « vraiment », « sans faute » (never « définitivement »)
- "realise" → « se rendre compte » (never « réaliser »)
- "eventually" → « finalement », « à terme » (never « éventuellement »)
- "support" someone → « soutenir », « aider » (never « supporter »)
- "It makes sense" → « C'est logique », « Ça se tient » (never « Ça fait du sens »)
- "address an issue" → « régler un problème » (never « adresser »)
French → English: « actuellement » is "currently" (never "actually"), « éventuellement » is "possibly" (never "eventually"), « assister à » is "attend", « renvoyer » is "send back".

Answer in exactly these formats, with nothing before or after.
A write answer:
1. <version>
Tip: <tip>
2. <version>
Tip: <tip>
3. <version>
Tip: <tip>
A check answer:
Meaning: <what the writer means, in a few plain English words>
Fits: <one situation name>
Fixed: <the corrected sentence, or OK>
A rephrase answer:
1. <sentence>
2. <sentence>
3. <sentence>`;

const LANGUAGE = { en: 'English', fr: 'French' };

/**
 * A write request: one sentence in one context. `gender` is 'm', 'f' or 'both'. Optional:
 * `meaning` (from a check), `fixed` (the sentence with its mistakes corrected), `wishes`
 * (the writer's own instructions, from Settings) and `attempt` (2, 3… for "Write again").
 */
export function requestText({ src, dir, ctx, gender, meaning, fixed, wishes, attempt }) {
  const toFr = dir === 'en-fr';
  const lines = [
    'Task: write',
    `Direction: ${toFr ? 'English → French' : 'French → English'}`,
    `Situation: ${SITUATIONS[toFr ? 'fr' : 'en'][ctx] || SITUATIONS[toFr ? 'fr' : 'en'].natural}`,
  ];
  if (toFr) {
    const who = gender === 'm' ? 'a man' : gender === 'f' ? 'a woman' : 'unknown, so write both forms, like « désolé(e) »';
    lines.push(`Writer: ${who}`);
  }
  if (meaning) lines.push(`Meaning: ${meaning}`);
  lines.push(`Sentence: ${String(src).trim()}`);
  if (fixed) lines.push(`With its mistakes corrected: ${fixed}`);
  if (wishes) lines.push(`The writer also asks: ${String(wishes).trim()}`);
  if (attempt > 1) lines.push(`Attempt: ${attempt}`);
  return lines.join('\n');
}

/** A check request: what the sentence means, the situation that fits it best, its mistakes. */
export const checkText = ({ src, lang }) => `Task: check\nLanguage: ${LANGUAGE[lang]}\nSentence: ${String(src).trim()}`;

/** A rephrase request: 3 other ways to say the sentence, in its own language. */
export const rephraseText = ({ src, lang }) => `Task: rephrase\nLanguage: ${LANGUAGE[lang]}\nSentence: ${String(src).trim()}`;

// Worked examples, shown to the model as earlier turns: they set the formats and the standard.
const CHECKS = [
  [{ src: 'i cant come tomorow, can we do it friday insted?', lang: 'en' }, `Meaning: the writer can’t come tomorrow and asks to do it on Friday
Fits: text
Fixed: I can’t come tomorrow, can we do it Friday instead?`],
  [{ src: 'wtf is wrong with u bro', lang: 'en' }, `Meaning: the writer crudely asks a friend what his problem is
Fits: slang
Fixed: OK`],
  [{ src: 'Je suis aller au magasin hier mais il était fermer.', lang: 'fr' }, `Meaning: the writer went to the shop yesterday, but it was closed
Fits: everyday
Fixed: Je suis allé au magasin hier, mais il était fermé.`],
  [{ src: 'Please find attached our quote for the 200 units we discussed.', lang: 'en' }, `Meaning: the writer sends the agreed price quote for 200 units
Fits: business
Fixed: OK`],
];

const REPHRASES = [
  [{ src: 'I can’t come tomorrow, can we do it Friday instead?', lang: 'en' }, `1. I can’t make it tomorrow. Could we do Friday instead?
2. Tomorrow doesn’t work for me. How about Friday?
3. I won’t be able to come tomorrow; can we move it to Friday?`],
];

const WRITES = [
  [{ src: 'Let me know if you have any questions.', dir: 'en-fr', ctx: 'email', gender: 'f', meaning: 'the writer invites the reader to ask any questions' }, `1. N’hésitez pas à me contacter si vous avez des questions.
Tip: The standard polite way to close a work email.
2. Je reste à votre disposition pour toute question.
Tip: A set phrase of French business emails, a little more formal.
3. Si vous avez la moindre question, je suis à votre écoute.
Tip: Warmer: shows you are glad to help. Good with clients.`],
  [{ src: 'Sorry, I’m running late. I’ll be there in 10 minutes.', dir: 'en-fr', ctx: 'text', gender: 'm', meaning: 'the writer apologises for being late and will arrive in 10 minutes' }, `1. Désolé, je suis en retard, j’arrive dans 10 min !
Tip: The everyday text, with « min » for minutes.
2. Dsl, j’ai un peu de retard, je suis là dans 10 min.
Tip: Very casual: « dsl » is texting shorthand for « désolé ».
3. J’arrive dans 10 minutes, désolé pour le retard 🙏
Tip: Puts the arrival time first; the emoji softens the apology.`],
  [{ src: 'Can you tell me where the station is?', dir: 'en-fr', ctx: 'formal', gender: 'both', meaning: 'the writer asks where the station is' }, `1. Pourriez-vous m’indiquer où se trouve la gare, s’il vous plaît ?
Tip: The classic polite way to ask a stranger for directions.
2. Excusez-moi de vous déranger, sauriez-vous où se trouve la gare ?
Tip: Opens with an apology for interrupting: very courteous.
3. Auriez-vous l’amabilité de m’indiquer le chemin de la gare ?
Tip: Extra formal. Suits an older person or an official.`],
  [{ src: 'Je suis crevé, je vais me coucher.', dir: 'fr-en', ctx: 'friendly', gender: 'both', meaning: 'the writer is exhausted and going to bed' }, `1. I’m exhausted, I’m off to bed.
Tip: Natural and warm, fine with anyone close to you.
2. I’m beat, heading to bed!
Tip: Casual like « crevé »: "beat" is everyday slang for very tired.
3. I’m wiped out, time for bed.
Tip: Relaxed and a little playful.`],
  [{ src: 'hello there my friends', dir: 'en-fr', ctx: 'natural', gender: 'both', meaning: 'a casual hello to a group of friends' }, `1. Salut les amis !
Tip: The natural way to greet a group of friends.
2. Coucou les amis !
Tip: Warm and playful, very common with friends.
3. Salut la compagnie !
Tip: A cheerful, idiomatic hello to a whole group.`],
  [{ src: 'This is fucking ridiculous, bro.', dir: 'en-fr', ctx: 'slang', gender: 'both', meaning: 'the writer tells a friend, crudely, that something is absurd' }, `1. Putain, c’est n’importe quoi, frérot.
Tip: As crude as the original: « putain » carries the swearing, « frérot » is "bro".
2. Wesh, c’est abusé de ouf, bordel.
Tip: Street slang: « abusé » and « de ouf » make it extra strong.
3. Mais c’est complètement con, putain, mec.
Tip: Very crude, like the original; « mec » is "dude".`],
  [{ src: 'Ce connard m’a encore posé un lapin.', dir: 'fr-en', ctx: 'natural', gender: 'both', meaning: 'the writer is angry that a man they insult failed to show up again' }, `1. That asshole stood me up again.
Tip: Same strength as « connard »: "asshole" is just as rude.
2. That bastard stood me up again.
Tip: Just as insulting, a little more British.
3. The asshole bailed on me again.
Tip: "Bailed on me" is casual for not showing up.`],
  [{ src: 'We’re sorry for the delay, your order will arrive tomorrow.', dir: 'en-fr', ctx: 'customer', gender: 'both', meaning: 'a company apologises to a customer: the late order arrives tomorrow' }, `1. Nous sommes désolés pour ce retard : votre commande vous sera livrée demain.
Tip: The standard customer-service apology, clear and reassuring.
2. Toutes nos excuses pour le retard, votre commande arrivera demain.
Tip: Shorter and direct, good for a delivery update.
3. Veuillez nous excuser pour ce contretemps : vous recevrez votre commande dès demain.
Tip: More formal and courteous, for an unhappy customer.`],
  [{ src: 'Suite à notre échange, je vous fais parvenir notre proposition commerciale.', dir: 'fr-en', ctx: 'business', gender: 'both', meaning: 'after a conversation, the writer sends the company’s sales proposal' }, `1. Following our conversation, please find our proposal attached.
Tip: The standard way to send a proposal after a call.
2. As discussed, I am sending you our commercial proposal.
Tip: Direct and professional; "as discussed" recalls the call.
3. Further to our discussion, here is our proposal for your review.
Tip: A little more formal, and invites the reader to review it.`],
];

/** Read once when the model starts: the instructions, then the worked examples. */
export const PREFACE = {
  systemMessage: SYSTEM,
  initialMessages: [
    ...CHECKS.map(([req, answer]) => [checkText(req), answer]),
    ...REPHRASES.map(([req, answer]) => [rephraseText(req), answer]),
    ...WRITES.map(([req, answer]) => [requestText(req), answer]),
  ].flatMap(([q, a]) => [{ role: 'user', content: q }, { role: 'assistant', content: a }]),
};

// ── Reading the answers ───────────────────────────────────────────
const NUMBER = /^\s*(?:[*_#>\s]*)(\d)\s*[.)：:-]\s*(.*)$/u;
const TIP = /^\s*(?:[-*•_>\s]*)(?:\*\*)?\s*(?:💡\s*)?(?:tip|tips|astuce|conseil)\s*(?:\*\*)?\s*[:：-]\s*(?:\*\*)?\s*(.*)$/iu;

function clean(s) {
  let t = String(s).replace(/\*\*|__/g, '').replace(/\s+/g, ' ').trim();
  // Quotes the model sometimes puts around a whole version.
  const pairs = [['"', '"'], ['“', '”'], ['«', '»'], ['‘', '’'], ["'", "'"]];
  for (const [a, b] of pairs) {
    if (t.length > 2 && t.startsWith(a) && t.endsWith(b) && !t.slice(1, -1).includes(b)) t = t.slice(1, -1).trim();
  }
  return t.replace(/^«\s*(.*?)\s*»$/u, '$1');
}

/**
 * Turns a write (or rephrase) answer into [{ text, tip }]. Works on a partial answer too: the
 * last version may still be growing. A version may span several lines (a short email, say).
 */
export function parseVersions(answer) {
  const out = [];
  let cur = null;
  let inTip = false;
  for (const raw of String(answer).split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const tip = line.match(TIP);
    if (tip && cur) {
      cur.tip = clean(tip[1]);
      inTip = true;
      continue;
    }
    const num = line.match(NUMBER);
    if (num && (out.length === 0 ? num[1] === '1' : Number(num[1]) === out.length + 1)) {
      cur = { text: clean(num[2]), tip: '' };
      out.push(cur);
      inTip = false;
      continue;
    }
    if (!cur) continue; // a preamble the model was told not to write
    if (inTip) cur.tip = clean(`${cur.tip} ${line}`);
    else cur.text = cur.text ? `${cur.text}\n${clean(line)}` : clean(line);
  }
  return out.filter((v) => v.text);
}

// Names the model may use for a situation instead of its key.
const FITS = {
  sametone: 'natural', tone: 'natural', neutral: 'natural', workemail: 'email', work: 'email',
  b2b: 'business', customers: 'customer', b2c: 'customer', customerservice: 'customer',
  textmessage: 'text', texting: 'text', sms: 'text', socialmedia: 'social', post: 'social',
  street: 'slang', friends: 'friendly', family: 'friendly',
};

/** Turns a check answer into { meaning, fits, fixed }; fixed is '' when there is nothing to fix. */
export function parseCheck(answer) {
  const out = { meaning: '', fits: '', fixed: '' };
  for (const raw of String(answer).split(/\r?\n/)) {
    const m = raw.replace(/\*\*|__/g, '').trim().match(/^(meaning|fits|fixed)\s*[:：-]\s*(.*)$/i);
    if (m) out[m[1].toLowerCase()] = m[2].trim();
  }
  const key = out.fits.toLowerCase().split(/[,(;/]/)[0].replace(/[^a-z0-9]/g, '');
  out.fits = SITUATION_KEYS.includes(key) ? key : FITS[key] || '';
  out.fixed = /^(ok|none|no mistakes?)\.?$/i.test(out.fixed) ? '' : clean(out.fixed);
  out.meaning = out.meaning.replace(/\.$/, '');
  return out;
}
