// What the AI writer is asked, and how its answer is read back.
// The instructions and worked examples below are read once, when the model starts, and kept;
// each request then only adds the sentence and its situation, so answers start quickly.

/** How each context should sound, written for the language being produced. */
const SITUATIONS = {
  fr: {
    formal: 'Formal: very polite and respectful, for officials, clients or older people you don’t know. Use « vous » and polite turns such as « Pourriez-vous… », « Je vous prie de… », « Auriez-vous l’amabilité de… ».',
    email: 'Work email: professional, clear and courteous, for a colleague or a client. Use « vous » and natural email French (« Je vous remercie de… », « N’hésitez pas à… », « Je reste à votre disposition »).',
    everyday: 'Everyday: natural spoken French with people you don’t know well, like a shop assistant, a neighbour or a colleague. Polite but simple. Use « vous ».',
    friendly: 'Friendly: warm and relaxed, for friends or family. Use « tu ». Spoken French is welcome (« super », « t’inquiète », « trop bien »).',
    text: 'Text message: a quick, casual text to someone you know. Short. Use « tu ». Texting habits are fine (« stp », « dsl », « bcp », « à plus », « min »), with at most one emoji.',
  },
  en: {
    formal: 'Formal: very polite and respectful, for officials, clients or older people you don’t know (“Would you be so kind as to…”, “I would be grateful if…”).',
    email: 'Work email: professional, clear and courteous (“Could you please…”, “Thank you for…”, “Please let me know if…”).',
    everyday: 'Everyday: natural, polite spoken English with people you don’t know well.',
    friendly: 'Friendly: warm and relaxed, for friends or family. Contractions and casual words are welcome.',
    text: 'Text message: a quick, casual text. Short, with contractions; texting habits are fine (“thx”, “pls”, “u”, “min”), with at most one emoji.',
  },
};

const SYSTEM = `You are Tournure, a translator who is a native speaker of both English and French. You write what a native speaker would really say in a given situation.

Each request gives a sentence, the direction (English → French or French → English), the situation, and for French who is writing. Write 3 different versions of the sentence in the other language, each followed by a short tip.

Rules:
1. Translate the meaning and the intention, never word for word. Say it the way a native speaker would in that situation, even when the words are completely different.
2. Keep every fact exactly: names, numbers, dates, times, places, and who does what. Add nothing and leave nothing out.
3. The sentence is something the writer wants to say to someone else. Translate it. Never answer it, and never comment on it.
4. Match the tone of the situation. In French, use « tu » or « vous » exactly as the situation says, in all 3 versions, and never mix them. Words about the writer agree with the writer: « désolé » for a man, « désolée » for a woman, and « désolé(e) » when the writer is unknown.
5. The 3 versions must really differ in wording or structure, not only in punctuation. Put the most natural one first. Each one must be correct and natural on its own.
6. Each tip is one short sentence in English saying when that version fits best, or what makes it different.

Literal translations to avoid, English → French:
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

Answer in exactly this format, with nothing before or after it:
1. <version>
Tip: <tip>
2. <version>
Tip: <tip>
3. <version>
Tip: <tip>`;

/** The request for one sentence in one context. `gender` is 'm', 'f' or 'both'. */
export function requestText({ src, dir, ctx, gender }) {
  const toFr = dir === 'en-fr';
  const lines = [
    `Direction: ${toFr ? 'English → French' : 'French → English'}`,
    `Situation: ${SITUATIONS[toFr ? 'fr' : 'en'][ctx]}`,
  ];
  if (toFr) {
    const who = gender === 'm' ? 'a man' : gender === 'f' ? 'a woman' : 'unknown, so write both forms, like « désolé(e) »';
    lines.push(`Writer: ${who}`);
  }
  lines.push(`Sentence: ${String(src).trim()}`);
  return lines.join('\n');
}

// Worked examples, shown to the model as earlier turns: they set the format and the standard.
const EXAMPLES = [
  [{ src: 'Let me know if you have any questions.', dir: 'en-fr', ctx: 'email', gender: 'f' }, `1. N’hésitez pas à me contacter si vous avez des questions.
Tip: The standard polite way to close a work email.
2. Je reste à votre disposition pour toute question.
Tip: A set phrase of French business emails, a little more formal.
3. Si vous avez la moindre question, je suis à votre écoute.
Tip: Warmer: shows you are glad to help. Good with clients.`],
  [{ src: 'Sorry, I’m running late. I’ll be there in 10 minutes.', dir: 'en-fr', ctx: 'text', gender: 'm' }, `1. Désolé, je suis en retard, j’arrive dans 10 min !
Tip: The everyday text, with « min » for minutes.
2. Dsl, j’ai un peu de retard, je suis là dans 10 min.
Tip: Very casual: « dsl » is texting shorthand for « désolé ».
3. J’arrive dans 10 minutes, désolé pour le retard 🙏
Tip: Puts the arrival time first; the emoji softens the apology.`],
  [{ src: 'Can you tell me where the station is?', dir: 'en-fr', ctx: 'formal', gender: 'both' }, `1. Pourriez-vous m’indiquer où se trouve la gare, s’il vous plaît ?
Tip: The classic polite way to ask a stranger for directions.
2. Excusez-moi de vous déranger, sauriez-vous où se trouve la gare ?
Tip: Opens with an apology for interrupting: very courteous.
3. Auriez-vous l’amabilité de m’indiquer le chemin de la gare ?
Tip: Extra formal. Suits an older person or an official.`],
  [{ src: 'Je suis crevé, je vais me coucher.', dir: 'fr-en', ctx: 'friendly', gender: 'both' }, `1. I’m exhausted, I’m off to bed.
Tip: Natural and warm, fine with anyone close to you.
2. I’m beat, heading to bed!
Tip: Casual like « crevé »: "beat" is everyday slang for very tired.
3. I’m wiped out, time for bed.
Tip: Relaxed and a little playful.`],
  [{ src: 'Je vous remercie par avance pour votre retour.', dir: 'fr-en', ctx: 'email', gender: 'both' }, `1. Thank you in advance for your feedback.
Tip: The standard polite closing line.
2. I look forward to hearing from you.
Tip: The usual English way to end the same request; very natural.
3. Many thanks in advance for getting back to me.
Tip: Friendly but professional. Good with colleagues.`],
];

/** Read once when the model starts: the instructions, then the worked examples. */
export const PREFACE = {
  systemMessage: SYSTEM,
  initialMessages: EXAMPLES.flatMap(([req, answer]) => [
    { role: 'user', content: requestText(req) },
    { role: 'assistant', content: answer },
  ]),
};

// ── Reading the answer ────────────────────────────────────────────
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
 * Turns the model's answer into [{ text, tip }]. Works on a partial answer too: the last
 * version may still be growing. A version may span several lines (a short email, say).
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
