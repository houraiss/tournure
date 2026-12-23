// Five context versions of any translation, each different from the others, plus two or
// three more ways to say it with a short tip. Works on the translation model's output, so
// it covers sentences that aren't in the phrasebook.
import {
  fixFrench, toTu, toVous, registerOf, parseQuestion, asInversion, asEstCeQue, asIntonation, indirect,
  colloquialWh, parseRequest, infToImperative, textStyle, formalWords, casualWords, cap, lowerStart, elide,
  infinitiveOfFuture1s, hasVerb,
} from './french.js';
import { englishPools, prepareEnglish, englishGreeting, contract, lowerStartEn } from './english.js';
import { formulaFr } from './formulas.js';

export const CONTEXT_KEYS = ['formal', 'email', 'everyday', 'friendly', 'text'];
const PRIORITY = ['everyday', 'formal', 'email', 'text', 'friendly']; // who gets first pick
const MAX_PER_CONTEXT = 4;

/** Text as compared for "is this the same version?": no case, punctuation or gender markup. */
export function normKey(s) {
  return String(s).toLowerCase()
    .replace(/\{([^{}|]*)\|[^{}]*\}/g, '$1').replace(/\{[^{}]*\}/g, '')
    .replace(/[’']/g, "'")
    .replace(/[\s.,;:!?"«»()\-–—…\u00a0\u202f]+/g, '');
}

function tidy(s) {
  return String(s)
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.])/g, '$1')
    .replace(/\s*([?!;])/g, ' $1')
    .replace(/([^\d\s])\s*:(?!\d)/g, '$1 :')
    .replace(/([?!]) (?=[?!])/g, '$1')
    .replace(/,\s*([.?!])/g, ' $1')
    .replace(/\.{2,}$/, '.')
    .replace(/ \./g, '.')
    .trim();
}
const V = (text, tip, framed = false) => (text ? { text: tidy(text), tip, framed } : null);
const stripEnd = (s) => String(s).trim().replace(/\s*[.!]+$/, '');
const sp = (r) => (r ? (/^[,;:]/.test(r) ? r : ` ${r}`) : '');
// « Je vous signale que… » needs a real clause after it: never « …que mes condoléances ».
const que = (lead, s) => (hasVerb(s) ? elide(`${lead} ${lowerStart(stripEnd(s))}.`) : null);
const lead = (word, s, end = '.') => `${word}, ${lowerStart(stripEnd(s))}${end === '.' ? '.' : ` ${end}`}`;

// Everyday words → what friends say
const CASUAL_WORDS = [
  [/(^|[^\p{L}])en retard(?![\p{L}])/giu, '$1à la bourre'],
  [/(^|[^\p{L}])(très|vraiment) fatigué(\{e\}|e|s|es)?(?![\p{L}])/giu, '$1crevé$3'],
  [/(^|[^\p{L}])fatigué(\{e\}|e|s|es)?(?![\p{L}])/giu, '$1crevé$2'],
  [/(^|[^\p{L}])(mon|le|du|au) travail(?![\p{L}])/giu, '$1$2 boulot'],
  [/(^|[^\p{L}])(mes|tes|ses|nos|les) amis(?![\p{L}])/giu, '$1$2 potes'],
  [/(^|[^\p{L}])restaurant(?![\p{L}])/giu, '$1resto'],
  [/(^|[^\p{L}])cinéma(?![\p{L}])/giu, '$1ciné'],
  [/(^|[^\p{L}])appartement(?![\p{L}])/giu, '$1appart'],
  [/(^|[^\p{L}])petit-déjeuner(?![\p{L}])/giu, '$1petit-déj'],
  [/(^|[^\p{L}])cet après-midi(?![\p{L}])/giu, '$1cet aprèm'],
  [/(^|[^\p{L}])sympathique(?![\p{L}])/giu, '$1sympa'],
  [/(^|[^\p{L}])beaucoup de(?![\p{L}])/giu, '$1plein de'],
  [/(^|[^\p{L}])très (bien|content|contente|heureux|heureuse|bon|bonne|beau|belle|cher|chère)(?![\p{L}])/giu, '$1super $2'],
  [/(^|[^\p{L}])d'accord(?![\p{L}])/giu, '$1OK'],
];
function casualVocab(s) {
  let t = s;
  for (const [re, to] of CASUAL_WORDS) t = t.replace(re, to);
  return t.replace(/^(\p{Ll})/u, (c) => c.toUpperCase());
}
const friendlyOf = (tu) => casualVocab(casualWords(tu));

// "La réunion a été déplacée à jeudi." → "Réunion déplacée à jeudi" (texts, notifications)
function telegraphic(s) {
  const m = s.match(/^(?:la|le|les|l')\s*([\p{L}-]+)\s+(?:a été|ont été|est|sont)\s+([\p{L}]+(?:é|ée|és|ées|i|ie|is|ies|u|ue|us|ues|t|te|ts|tes))(\s.*)?$/iu);
  return m ? textStyle(`${cap(m[1])} ${m[2]}${m[3] || ''}`) : null;
}

// ── Pools: candidate versions per context, best first ───────────
function requestPools({ inf, neg }, { plural, imperative }) {
  const vInf = toVous(inf);
  const tInf = plural ? vInf : toTu(vInf);
  const de = (x) => elide(`de ${x}`);
  const please = plural ? 'svp' : 'stp';
  const impV = infToImperative(vInf, '2p');
  const impT = plural ? impV : infToImperative(tInf, '2s');
  if (neg) {
    return {
      formal: [V(`Veuillez ${vInf}.`, 'Official instructions, signs and formal letters.'), V(elide(`Je vous prie de ${vInf}.`), 'A polite written reminder to a client or guest.')],
      email: [V(`Merci ${de(vInf)}.`, 'Reminders in work emails: polite but clear.'), V(impV && `${impV}, s'il vous plaît.`, 'Direct reminder to a colleague.')],
      everyday: [V(impV && `${impV}.`, 'Spoken reminder to someone you call « vous ».'), V(impV && `Surtout, ${lowerStart(impV)} !`, 'Insisting kindly: « surtout » = whatever you do.')],
      friendly: [V(impT && `${impT} !`, 'Reminding a friend or family member.'), V(impT && `Surtout, ${lowerStart(impT)} !`, 'Insisting, with a friend.')],
      text: [V(impT && textStyle(`${impT} ${please}`), 'Texting a friend; dropping « ne » is normal in texts.'), V(impT && `${textStyle(impT)} !!`, 'Very casual reminder.')],
    };
  }
  const friendly = plural
    ? [V(`Vous pouvez ${vInf} ?`, 'Asking a group of friends.'), V(`Vous pourriez ${vInf} ?`, 'A softer way to ask a group.')]
    : [V(`Tu peux ${tInf} ?`, 'Friends, family and close colleagues.'), V(`Tu pourrais ${tInf} ?`, 'A softer way to ask a friend.'), V(`Ça te dérangerait ${de(tInf)} ?`, 'When it’s a real favour.')];
  return {
    formal: [V(`Pourriez-vous ${vInf}, s'il vous plaît ?`, 'Strangers, officials, older people: the safe polite choice.'), V(`Auriez-vous l'amabilité ${de(vInf)} ?`, 'Extra courteous, e.g. asking a favour of someone you don’t know.'), V(`Je vous prie de bien vouloir ${vInf}.`, 'Formal letters and official requests.')],
    email: [V(`Pourriez-vous ${vInf} ?`, 'A standard request to a colleague or client.'), V(`Merci de bien vouloir ${vInf}.`, 'Common in work emails: firm but polite.'), V(`Serait-il possible ${de(vInf)} ?`, 'Softer, when asking for a favour or a change of plan.')],
    everyday: imperative && impV
      ? [V(`${impV}, s'il vous plaît.`, 'Direct but polite, e.g. at a counter or on the phone.'), V(`Vous pouvez ${vInf}, s'il vous plaît ?`, 'Shops, neighbours, colleagues: natural spoken French.'), V(`Est-ce que vous pouvez ${vInf} ?`, 'Neutral and clear; works almost anywhere.')]
      : [V(`Vous pouvez ${vInf}, s'il vous plaît ?`, 'Shops, neighbours, colleagues: natural spoken French.'), V(`Est-ce que vous pouvez ${vInf} ?`, 'Neutral and clear; works almost anywhere.')],
    friendly,
    text: [V(textStyle(`${plural ? 'Vous pouvez' : 'Tu peux'} ${tInf} ${please} ?`), 'A quick text to a friend.'), V(impT && textStyle(`${impT} ${please}`), 'Very casual: close friends only.'), V(textStyle(`${plural ? 'Vous pourriez' : 'Tu pourrais'} ${tInf} ?`, 'short'), 'Casual but softer.')],
  };
}

const plainTu = (q) => (q && q.rest ? q.rest : '');
function questionPools(qv, qt, vSentence, tSentence) {
  if (['inv', 'esk', 'int'].includes(qv.form)) {
    const inv = asInversion(qv);
    const pol = asInversion(qv, { polite: true });
    const esk = asEstCeQue(qv);
    const into = asIntonation(qv);
    // "Savez-vous où est la gare ?" asks where the station is: "Pourriez-vous me dire où est la gare ?"
    const knowQ = /^(savez|sais|sauriez|saurais)$/i.test(qv.verb || '')
      && /^\s*(où|quand|comment|pourquoi|qui|quel|quelle|quels|quelles|combien|si|ce que|ce qui|à quelle)(?![\p{L}])/iu.test(qv.rest || '');
    const ind = knowQ ? qv.rest.trim() : indirect(qv);
    const tInt = asIntonation(qt) || tSentence;
    const tEsk = asEstCeQue(qt);
    const tInv = asInversion(qt);
    const invite = /^(voulez|veux|voudriez|voudrais)$/i.test(qv.verb) && /^\s+[\p{L}']+(er|ir|re|oir)(?![\p{L}])/u.test(qv.rest) && !qv.neg;
    const inviteInf = invite ? (plainTu(qt) || qt.rest).trim() : '';
    if (!qv.wh) {
      return {
        formal: [V(pol, 'Most polite: strangers, officials, older people.'), V(inv, 'Formal and correct, also fine in writing.'), V(ind && `Pourriez-vous me dire ${ind} ?`, 'Formal and indirect, e.g. at a reception desk.')],
        email: [V(inv, 'Clear question in a work email.'), V(ind && `Je voulais savoir ${ind}.`, 'Soft way to ask in an email or on the phone.'), V(ind && `Pourriez-vous me confirmer ${ind} ?`, 'Asking for a confirmation at work.')],
        everyday: [V(esk, 'Neutral spoken French; works almost anywhere.'), V(into, 'Relaxed but still polite.')],
        friendly: [V(tInt, 'How friends usually ask.'), invite ? V(elide(`Ça te dirait de ${inviteInf} ?`), 'Inviting a friend: « ça te dirait » = would you fancy.') : null, V(tEsk, 'A little more careful, still friendly.'), V(tInt && `Dis, ${lowerStart(tInt)}`, 'Getting a friend’s attention first.')],
        text: [invite ? V(textStyle(elide(`Ça te dit de ${inviteInf} ?`)), 'Inviting a friend by text: « ça te dit » = do you fancy.') : null, V(textStyle(tInt), 'A normal text message.'), V(textStyle(tInt, 'short'), 'Very casual texting.'), V(tInt && `Petite question : ${lowerStart(textStyle(tInt))}`, 'Starting a chat with a question.')],
      };
    }
    return {
      formal: [V(pol, 'Most polite: strangers, officials, older people.'), V(inv, 'Formal and correct, also fine in writing.'), V(ind && `Puis-je vous demander ${ind} ?`, 'Very polite and indirect.')],
      email: [V(ind && `Pourriez-vous me dire ${ind} ?`, 'Asking for information at work.'), V(ind && `Je voudrais savoir ${ind}.`, 'Soft and indirect, good for a first email.'), V(inv, 'Direct question in an email.')],
      everyday: [V(esk, 'Neutral spoken French.'), V(into, 'Relaxed spoken style.')],
      friendly: [V(tInt, 'How friends usually ask.'), V(tEsk, 'A little more careful, still friendly.'), V(tInv, 'Correct and friendly, also in writing.')],
      text: [V(textStyle(tInt), 'Texting a friend.'), V(textStyle(tInt, 'short'), 'Very casual texting.'), V(tInt && `Petite question : ${lowerStart(textStyle(tInt))}`, 'Starting a chat with a question.')],
    };
  }
  const ind = indirect(qv);
  const tq = parseQuestion(tSentence) || qv;
  // "Tu sais comment tu t'appelles ?" makes no sense: only ask a friend if they know about something else.
  const tIndRaw = indirect(tq) || ind;
  const tInd = tIndRaw && !/(^|[^\p{L}])(tu|t'|te|toi|vous)(?![\p{L}])/iu.test(tIndRaw) ? tIndRaw : null;
  if (qv.form === 'noun') {
    const esk = elide(`Est-ce que ${lowerStart(qv.subject)} ${qv.verb}${qv.rest} ?`);
    const into = `${cap(qv.subject)} ${qv.verb}${qv.rest} ?`;
    return {
      formal: [V(vSentence, 'Formal and correct, also fine in writing.'), V(ind && `Pourriez-vous me dire ${ind} ?`, 'Most polite: strangers, officials, older people.')],
      email: [V(ind && `Pourriez-vous me confirmer ${ind} ?`, 'Asking for a confirmation at work.'), V(ind && `Je voulais savoir ${ind}.`, 'Soft way to ask in an email.')],
      everyday: [V(esk, 'Neutral spoken French; works almost anywhere.'), V(into, 'Relaxed but still polite.')],
      friendly: [V(toTu(into), 'How friends usually ask.'), V(tInd && `Tu sais ${tInd} ?`, 'Asking a friend if they know.')],
      text: [V(textStyle(toTu(into), 'short'), 'Texting a friend.'), V(textStyle(toTu(into)), 'A normal text message.')],
    };
  }
  if (qv.form === 'other') {
    const coll = colloquialWh(qv);
    const collText = colloquialWh(tq, { text: true }) || colloquialWh(tq);
    return {
      formal: [V(ind && `Pourriez-vous m'indiquer ${ind} ?`, 'Asking a stranger or official for information.'), V(ind && `Sauriez-vous ${ind} ?`, 'Very polite, e.g. a hotel receptionist or older person.'), V(`Excusez-moi de vous déranger, ${lowerStart(vSentence)}`, 'Polite way to stop someone.')],
      email: [V(ind && `Pourriez-vous me dire ${ind} ?`, 'Asking for information at work.'), V(ind && `Je voudrais savoir ${ind}.`, 'Soft and indirect, good for a first email.')],
      everyday: [V(vSentence, 'Neutral spoken French.'), V(`Excusez-moi, ${lowerStart(vSentence)}`, 'Stopping someone in the street or in a shop.')],
      friendly: [V(tInd && `Tu sais ${tInd} ?`, 'Asking a friend if they know.'), V(coll && toTu(coll), 'Relaxed spoken style.'), V(`Dis, ${lowerStart(tSentence)}`, 'Getting a friend’s attention first.')],
      text: [V(textStyle(collText || tSentence), 'Texting a friend.'), V(`Petite question : ${lowerStart(textStyle(tSentence))}`, 'Starting a chat with a question.')],
    };
  }
  // "Le magasin est ouvert ?" and other questions without a clear structure
  const body = stripEnd(vSentence).replace(/\s*\?+$/, '');
  const tBody = stripEnd(tSentence).replace(/\s*\?+$/, '');
  return {
    formal: [V(elide(`Pourriez-vous me dire si ${lowerStart(body)} ?`), 'Most polite: strangers, officials, older people.')],
    email: [V(elide(`Savez-vous si ${lowerStart(body)} ?`), 'Asking a colleague or client.'), V(elide(`Je voulais savoir si ${lowerStart(body)}.`), 'Soft way to ask in an email.')],
    everyday: [V(vSentence, 'Neutral spoken French.'), V(elide(`Est-ce que ${lowerStart(body)} ?`), 'Clear and neutral.')],
    friendly: [V(elide(`Tu sais si ${lowerStart(tBody)} ?`), 'Asking a friend.'), V(`Dis, ${lowerStart(tSentence)}`, 'Getting a friend’s attention first.')],
    text: [V(textStyle(tSentence), 'Texting a friend.'), V(`Petite question : ${lowerStart(textStyle(tSentence))}`, 'Starting a chat with a question.')],
  };
}

const THANKS = /^(?:un grand merci|merci beaucoup|merci mille fois|mille mercis|merci|je vous remercie|je te remercie)(?![\p{L}])/iu;
const SORRY = /^(?:je suis (?:vraiment |sincèrement |très )?(?:désolé|navré)(?:\{e\}|e)?|désolé(?:\{e\}|e)?|toutes mes excuses|je m'excuse|excusez-moi|pardon)(?![\p{L}])/iu;

function thanksPools(vS, tS) {
  let rv = stripEnd(vS.replace(THANKS, '')).trim();
  let rt = stripEnd(tS.replace(THANKS, '')).trim();
  const again = /^encore(?![\p{L}])/iu.test(rv);
  if (again) { rv = rv.replace(/^encore\s*/i, ''); rt = rt.replace(/^encore\s*/i, ''); }
  const grateful = /^(pour|de|d')/i.test(rv);
  if (again) {
    return {
      formal: [V(`Je vous remercie encore${sp(rv)}.`, 'Thanking someone again, formally.'), V(`Je vous renouvelle mes remerciements${sp(rv)}.`, 'Very formal, at the end of a letter.')],
      email: [V(`Encore merci${sp(rv)}.`, 'Common way to end a work email.'), V(`Merci encore${sp(rv)}.`, 'Thanking a colleague again.')],
      everyday: [V(`Merci encore${sp(rv)}.`, 'Thanking someone again, in person or on the phone.')],
      friendly: [V(`Merci encore${sp(rt)} !`, 'Thanking a friend again.'), V(`Encore merci${sp(rt)}, c'est super sympa !`, 'Warm thanks to a friend.')],
      text: [V(`Encore merci${sp(rt)} !`, 'A quick thank-you text.'), V(`Merci encore${sp(rt)} 🙏`, 'Texting, with the usual emoji.')],
    };
  }
  return {
    formal: [V(`Je vous remercie${sp(rv)}.`, 'Polite thanks to a client, official or someone you don’t know.'), V(`Je vous remercie sincèrement${sp(rv)}.`, 'Warm, formal thanks in a letter.'), grateful ? V(`Je vous suis très reconnaissant{e}${sp(rv)}.`, 'Deep gratitude, formal.') : null],
    email: [V(`Merci beaucoup${sp(rv)}.`, 'Friendly but professional thanks in a work email.'), V(`Un grand merci${sp(rv)}.`, 'Warmer thanks to a colleague.')],
    everyday: [V(`Merci${sp(rv)}.`, 'Everyday thanks, in person or on the phone.'), V(`Merci beaucoup${sp(rv)} !`, 'A bit warmer.')],
    friendly: [V(`Merci${sp(rt)} !`, 'Thanking a friend.'), V(`Merci mille fois${sp(rt)} !`, 'When a friend really helped you.'), V(`Merci${sp(rt)}, c'est super sympa !`, 'Warm thanks to a friend.')],
    text: [V(textStyle(`Merci beaucoup${sp(rt)} !`), 'A quick thank-you text.'), V(`Merci${sp(rt)} 🙏`, 'Texting, with the usual emoji.'), V(`Mille mercis${sp(rt)} !!`, 'Enthusiastic thanks by text.')],
  };
}

// « désolé d'apprendre ça », « désolé pour votre perte »: sympathy, not an apology.
const SYMPATHY_FR = /^(?:d'apprendre|de l'apprendre|d'entendre|de l'entendre|pour ce qui (?:vous |t')est arrivé|pour (?:vous|toi)$|pour (?:votre|ta|ton|vos|tes) (?:perte|deuil|décès))/iu;

function sympathyPools(rv, rt) {
  if (/perte|deuil|décès/i.test(rv)) return formulaFr('mes condoléances');
  const fv = formalWords(rv);
  return {
    formal: [V(`Je suis navré{e} ${fv}.`, 'Formal sympathy: « navré » = deeply sorry.')],
    email: [V(`Je suis sincèrement désolé{e} ${fv}.`, 'Kind and professional.')],
    everyday: [V(`Je suis désolé{e} ${rv}.`, 'Sincere, with anyone.')],
    friendly: [V(`Oh non, je suis vraiment désolé{e} ${rt} !`, 'Comforting a friend.')],
    text: [V(`Oh non 😢 désolé{e} ${rt}`, 'A quick, caring reaction by text.'), V('Mince, je suis désolé{e} 😢', 'Casual sympathy by text.')],
  };
}

function sorryPools(vS, tS) {
  const rv = stripEnd(vS.replace(SORRY, '')).trim();
  const rt = stripEnd(tS.replace(SORRY, '')).trim();
  if (SYMPATHY_FR.test(rv)) return sympathyPools(rv, rt);
  return {
    formal: [V(`Je vous prie de m'excuser${sp(rv)}.`, 'Formal apology to a client, official or someone senior.'), V(`Je suis sincèrement désolé{e}${sp(rv)}.`, 'Sincere and polite.')],
    email: [V(`Toutes mes excuses${sp(rv)}.`, 'Standard apology in a work email.'), V(`Veuillez m'excuser${sp(rv)}.`, 'Polite apology to a client.')],
    everyday: [V(`Je suis désolé{e}${sp(rv)}.`, 'Everyday apology, in person or on the phone.'), V(`Excusez-moi${sp(rv)}.`, 'Quick, polite apology.')],
    friendly: [V(`Désolé{e}${sp(rt)} !`, 'Apologising to a friend.'), V(`Je suis vraiment désolé{e}${sp(rt)}.`, 'When you really mean it.')],
    text: [V(`Dsl${sp(rt)}`, 'Quick apology by text: « dsl » = désolé.'), V(`Désolé{e}${sp(rt)} 🙏`, 'Texting, a bit warmer.')],
  };
}

const TIME_NOUNS = /^(journée|soirée|week-end|nuit|semaine|vacances|matinée|fin de semaine|fête|séjour)$/i;
// Only real wishes: « Bon voyage ! » yes, « Excellent travail ! » (praise) no.
const WISH_NOUNS = /^(?:journée|soirée|week-end|weekend|nuit|semaine|vacances|matinée|fin de semaine|fin de journée|fête|fêtes|séjour|voyage|route|retour|vol|appétit|anniversaire|année|rentrée|continuation|rétablissement|chance|courage|dimanche|après-midi|réveillon|noël|balade|promenade|visite|spectacle|concert|film|match|repas|déjeuner|dîner)$/i;
const WISH_BARE = /^(?:chance|courage|continuation|appétit)$/i;
function wishPools(vS) {
  const m = stripEnd(vS).match(/^(bonne|bon|joyeux|joyeuse|excellente|excellent|belle|beau)\s+([\p{L}' -]+?)(?:\s+à\s+(?:vous|toi|tous|toutes|tout le monde))?\s*$/iu);
  if (!m || !WISH_NOUNS.test(m[2])) return null;
  const adj = m[1].toLowerCase();
  const noun = m[2];
  const fem = /^(bonne|joyeuse|excellente|belle)$/.test(adj);
  const bare = WISH_BARE.test(noun);
  const det = bare ? '' : fem ? 'une ' : 'un ';
  const best = fem ? 'excellente' : 'excellent';
  const base = `${cap(adj)} ${noun}`;
  return {
    formal: [V(`Je vous souhaite ${det}${adj} ${noun}.`, 'Formal goodbye or wishes in a letter.')],
    email: [bare ? V(`${base} pour la suite !`, 'Friendly wish in a work email.') : V(`Je vous souhaite ${det}${best} ${noun}.`, 'Common email sign-off.'), V(`${base} à vous.`, 'Warm, short sign-off.')],
    everyday: [V(`${base} !`, 'The usual way to say it, e.g. to a shop assistant.')],
    friendly: [V(`${base} à toi !`, 'To a friend.'), TIME_NOUNS.test(noun) ? V(`Passe ${det}${adj} ${noun} !`, 'Warm and natural with friends.') : null],
    text: [V(`${base} 😊`, 'Texting a friend.'), V(`${base} !!`, 'Enthusiastic text.')],
  };
}

function exclamationPools(vS, tS) {
  const m = stripEnd(vS).match(/^c'est (?:très |vraiment |super |trop )?([\p{L}-]+)$/iu);
  if (m) {
    const a = m[1];
    const simple = { magnifique: 'beau', superbe: 'beau', splendide: 'beau', délicieux: 'bon', excellent: 'bien', formidable: 'génial', merveilleux: 'génial', fantastique: 'génial', extraordinaire: 'génial', incroyable: 'dingue' }[a.toLowerCase()] || a;
    return {
      formal: [V(`C'est absolument ${a}.`, 'Calm, formal compliment.')],
      email: [V(`C'est vraiment ${a}.`, 'Warm but professional.')],
      everyday: [V(`C'est ${a} !`, 'Natural reaction.')],
      friendly: [V(`C'est trop ${simple} !`, 'With friends: « trop » means « very ».')],
      text: [V(`Trop ${simple} !!`, 'Texting a friend.'), V(`C'est trop ${simple} 😍`, 'Texting, with an emoji.')],
    };
  }
  const f = friendlyOf(tS);
  const strong = withVraiment(vS);
  return {
    formal: [V(endWithDot(formalWords(vS)), 'Calm and polished.'), V(que('Je dois dire que', formalWords(vS)), 'Formal and sincere: « je dois dire que » = I must say.'), hasVerb(vS) ? null : V(`${stripEnd(formalWords(vS))}, je dois dire.`, 'Formal and sincere: « je dois dire » = I must say.')],
    email: [V(strong ? endWithDot(strong) : `${stripEnd(vS)}, vraiment.`, 'Warm but professional.')],
    everyday: [V(vS, 'Natural reaction.')],
    friendly: [V(f !== vS ? f : null, 'With friends.'), V(`Franchement, ${lowerStart(stripEnd(f))} !`, 'Sharing your reaction with a friend.')],
    text: [V(`${stripEnd(textStyle(f))} !!`, 'Texting a friend.'), V(`${stripEnd(textStyle(f))} 😄`, 'Texting, with an emoji.')],
  };
}

const endWithDot = (s) => `${stripEnd(s)}.`;
// "C'est une bonne idée" → "C'est vraiment une bonne idée": « vraiment » after the first verb.
function withVraiment(s) {
  const m = s.match(/(^|[^\p{L}'])(est|sont|était|étaient|fait|semble|paraît|suis|es|sommes|êtes|ai|as|a|avons|avez|ont|adore|aime|trouve)\s+(?!vraiment|très|pas|trop|super|si |tellement)/iu);
  if (!m) return null;
  const at = m.index + m[1].length + m[2].length;
  return `${s.slice(0, at)} vraiment${s.slice(at)}`;
}

// What kind of statement it is decides which framings sound natural.
const PERSONAL_FR = /^(?:je |j')(?:ne |n')?(?:me |m')?(?:pense|crois|trouve|aime|adore|déteste|préfère|espère|souhaite|veux|voudrais|regrette|comprends|doute|imagine|sens|t'aime|vous aime|t'adore|vous adore|kiffe|ai (?:hâte|envie|peur|besoin|faim|soif|froid|chaud|sommeil|l'impression)|suis (?:(?:vraiment|très|si|trop|tellement|super|un peu|pas|plutôt|assez|sincèrement|tout à fait|vraiment très) )*(?:content|heureux|heureuse|\{heureux|ravi|désolé|triste|fatigué|malade|sûr|certain|fier|fière|\{fier|déçu|surpris|inquiet|inquiète|\{inquiet|stressé|perdu|impatient|reconnaissant|amoureux|\{amoureux|ému|touché|énervé|en colère|d'accord|épuisé|crevé))|^(?:tu me manques|vous me manquez|ça me (?:plaît|manque|fait plaisir)|cela me (?:plaît|fait plaisir))/iu;
const TIME_FR = /(?:^|[^\p{L}])(?:demain|aujourd'hui|ce soir|ce matin|cet après-midi|cette semaine|la semaine prochaine|le mois prochain|l'année prochaine|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre|midi|minuit|dès que possible|jusqu'à|depuis|tout à l'heure|prochain|prochaine)(?![\p{L}])|\d{1,2}\s*h(?:\s*\d{2})?(?![\p{L}])/iu;
const NEWS_FR = /(?:^|[^\p{L}])(?:a été|ont été|est|sont|sera|seront|ai|avons|avez|a|ont)\s+(?:bien\s+|déjà\s+)?(?:annulé|reporté|déplacé|confirmé|envoyé|reçu|terminé|fini|fermé|ouvert|livré|validé|signé|prévu|programmé|arrivé|parti|commencé|changé|modifié|mis à jour|réservé|payé|publié|lancé|accepté|refusé|approuvé|retardé)|(?:^|[^\p{L}])(?:ferme|ouvre|commence|finit|termine|démarre|reprend|aura lieu|a lieu|se tiendra)(?![\p{L}])/iu;
const POSITIVE_FR = /(?:content|heureux|heureuse|ravi|adore|aime|super|génial|manque|fier|fière|hâte|plaisir|reconnaissant|amoureux|ému|touché)/iu;
const NEGATIVE_FR = /(?:triste|fatigué|malade|déçu|stressé|inquiet|inquiète|peur|énervé|colère|désolé|regrette|épuisé|crevé)/iu;
const PROMISE_VERBS = new Set(('rappeler appeler écrire envoyer revenir tenir occuper contacter recontacter répondre regarder vérifier '
  + 'confirmer transmettre prévenir aider faire passer penser renvoyer préparer organiser réserver dire redire informer chercher '
  + 'demander essayer apporter ramener texter faire suivre relancer').split(' '));
const CLITICS = "((?:me |te |vous |nous |le |la |les |lui |leur |l'|m'|t'|y |en )*)";

/** "Je vous rappellerai demain." → { phrase: 'vous rappeler demain' } (a promise), or null. */
function promiseOf(vS) {
  const s = stripEnd(vS);
  let m = s.match(new RegExp(`^je vais ${CLITICS}(\\p{L}+)(.*)$`, 'iu'));
  if (m && PROMISE_VERBS.has(m[2].toLowerCase())) return { phrase: `${m[1]}${m[2]}${m[3]}` };
  m = s.match(new RegExp(`^je ${CLITICS}(\\p{L}+rai)(?![\\p{L}])(.*)$`, 'iu'));
  if (m) {
    const inf = infinitiveOfFuture1s(m[2]);
    if (inf && PROMISE_VERBS.has(inf)) return { phrase: `${m[1]}${inf}${m[3]}` };
  }
  return null;
}

function promisePools(p, vS, tS) {
  const f = friendlyOf(tS);
  const textLight = textStyle(f);
  return {
    formal: [V(formalWords(vS), 'Polished wording, safe in any formal situation.'), V(elide(`Je ne manquerai pas de ${p.phrase}.`), 'A formal promise: « je ne manquerai pas de » = I will be sure to.')],
    email: [V(elide(`Je veillerai à ${p.phrase}.`), 'A reliable promise in a work email: “I’ll make sure to…”.'), V(vS, 'Clear and professional.')],
    everyday: [V(vS, 'Natural, with anyone.')],
    friendly: [V(`T'inquiète, ${lowerStart(stripEnd(f))} !`, 'Reassuring a friend: « t’inquiète » = don’t worry.'), V(`${stripEnd(f)}, promis !`, 'A friendly promise: « promis » = promise.')],
    text: [V(textLight, 'How most people would text it.'), V(`${textLight} 👍`, 'Texting, with a thumbs-up.')],
  };
}

function personalPools(vS, tS) {
  const f = friendlyOf(tS);
  const fw = formalWords(vS);
  const textLight = textStyle(f);
  const opinion = /^(?:je |j')(?:ne |n')?(?:pense|crois|trouve|préfère)(?![\p{L}])/iu.test(vS);
  const emoji = POSITIVE_FR.test(vS) ? ' 😊' : NEGATIVE_FR.test(vS) ? ' 😕' : ' 🙂';
  // "Je pense que c'est une bonne idée." → "J'estime que…", "À mon avis, …"
  const op = stripEnd(vS).match(/^(?:je |j')(?:pense|crois|trouve) (?:que |qu')(.+)$/iu);
  if (op) {
    const restVowel = op[1];
    return {
      formal: [V(elide(`J'estime que ${restVowel}.`), 'Giving your view formally: « j’estime que » = I consider that.'), V(elide(`Il me semble que ${restVowel}.`), 'Cautious and polite: “it seems to me that…”.')],
      email: [V(`À mon avis, ${restVowel}.`, 'Giving your view at work: « à mon avis » = in my opinion.'), V(`Selon moi, ${restVowel}.`, 'Clear and professional: « selon moi » = in my view.')],
      everyday: [V(vS, 'Natural and polite, for most conversations.')],
      friendly: [V(lead('Franchement', f, '!'), 'Speaking frankly with a friend.', true), V(f, 'Plain version for friends and family.')],
      text: [V(`Perso, ${lowerStart(textLight)}`, 'Giving your view by text: « perso » = personally.', true), V(`${textLight} 🙂`, 'Texting, with an emoji.')],
    };
  }
  // "J'espère que tout se passe bien." → "J'espère sincèrement que…", "En espérant que…"
  const hope = stripEnd(vS).match(/^j'espère (?:que |qu')(.+)$/iu);
  if (hope) {
    const x = hope[1];
    return {
      formal: [V(elide(`J'espère sincèrement que ${x}.`), 'Formal and warm: « sincèrement » = sincerely.')],
      email: [V(elide(`En espérant que ${x}.`), 'A common closing line in work emails.')],
      everyday: [V(vS, 'Natural, with anyone.')],
      friendly: [V(`${stripEnd(f).replace(/^j'espère/i, "J'espère vraiment")} !`, 'Warm, with friends.')],
      text: [V(`${textLight} 🤞`, 'Texting, fingers crossed.')],
    };
  }
  return {
    formal: [V(fw, 'Polished wording for formal situations.'), V(que('Sachez que', fw), 'Formal and sincere: « sachez que » = please know that.', true), V(que('Je tiens à vous dire que', fw), 'Saying it formally and warmly.', true)],
    email: [V(que('Je tenais à vous dire que', vS), 'Sharing a feeling or an opinion in a work email.', true), opinion ? V(que('À mon avis,', vS.replace(/^(?:je |j')(?:pense|crois|trouve) (?:que |qu')?/iu, '')), 'Giving your view at work: « à mon avis » = in my opinion.', true) : null],
    everyday: [V(vS, 'Natural and polite, for most conversations.'), V(que('Je voulais vous dire que', vS), 'Bringing it up gently, in person or on the phone.', true)],
    friendly: [V(f, 'Plain version for friends and family.'), V(lead('Franchement', f, '!'), 'Speaking from the heart with a friend.', true), V(`Tu sais, ${lowerStart(stripEnd(f))}.`, 'Gentle and personal: « tu sais » = you know.', true)],
    text: [V(textLight, 'How most people would text it.'), opinion ? V(`Perso, ${lowerStart(textLight)}`, 'Giving your view by text: « perso » = personally.', true) : null, V(`${textLight}${emoji}`, 'Texting, with an emoji.'), V(textStyle(f, 'short'), 'Very casual texting.')],
  };
}

function statementPools(vS, tS) {
  if (/!\s*$/.test(vS)) return exclamationPools(vS, tS);
  const promise = promiseOf(vS);
  if (promise) return promisePools(promise, vS, tS);
  if (PERSONAL_FR.test(vS)) return personalPools(vS, tS);
  const f = friendlyOf(tS);
  const textLight = textStyle(f);
  const textShort = textStyle(f, 'short');
  const news = TIME_FR.test(vS) || NEWS_FR.test(vS);
  return {
    formal: [V(formalWords(vS), 'Polished wording, safe in any formal situation.'), news ? V(que('Je vous informe que', vS), 'Formal notice to a client, official or someone you don’t know.', true) : null, news ? V(que('Veuillez noter que', vS), 'Official tone, letters and announcements.', true) : null, V(que('Je me permets de vous signaler que', vS), 'Courteous way to point something out.', true), hasVerb(vS) ? null : V(`Pour votre information : ${lowerStart(formalWords(vS))}`, 'A formal heads-up.', true)],
    email: [V(lead('Pour information', vS), 'A heads-up to colleagues or clients.', true), V(que('Je vous signale que', vS), 'Pointing out a change or a problem at work.', true), news ? V(que('Je vous informe que', vS), 'Clear, professional update.', true) : null],
    everyday: [V(vS, 'Natural and polite, for most conversations.'), V(que('Je voulais vous dire que', vS), 'Bringing it up politely in person or on the phone.', true)],
    friendly: [V(f, 'Plain version for friends and family.'), V(lead('Au fait', f), 'Mentioning it in passing to a friend.', true), V(`Tu sais quoi ? ${cap(f)}`, 'Sharing news with a friend: « tu sais quoi ? » = guess what?', true), V(que('Je voulais te dire que', f), 'Telling a friend something you meant to share.', true)],
    text: [V(textLight, 'How most people would text it.'), V(telegraphic(vS), 'Quick update, like a notification.'), V(textShort, 'Very casual texting.'), V(`Pour info, ${lowerStart(textLight)}`, 'Quick heads-up by text.', true)],
  };
}

const PLURAL_EN = /\b(you all|all of you|you guys|you both|both of you|y'all|everyone|everybody|you two|you people)\b/i;

/** Pools for one French sentence (already fixed by fixFrench). */
export function frenchPools(sentence, { plural = false } = {}) {
  const reg = registerOf(sentence);
  const vS = reg === 'tu' || reg === 'mixed' ? toVous(sentence) : sentence;
  const tS = plural ? vS : reg === 'tu' ? sentence : toTu(vS);
  const plain = { formal: formalWords(vS), email: vS, everyday: vS, friendly: friendlyOf(tS), text: textStyle(friendlyOf(tS)) };
  let pools;
  const formula = formulaFr(sentence);
  const req = formula ? null : parseRequest(vS);
  if (formula) pools = { ...formula, minor: true };
  else if (req) pools = requestPools(req, { plural, imperative: !/\?\s*$/.test(vS) });
  else if (THANKS.test(vS)) pools = { ...thanksPools(vS, tS), minor: true };
  else if (SORRY.test(vS)) pools = sorryPools(vS, tS);
  else {
    const wish = wishPools(vS);
    if (wish) pools = { ...wish, minor: true };
    else {
      const q = parseQuestion(vS);
      pools = q ? questionPools(q, parseQuestion(tS) || q, vS, tS) : statementPools(vS, tS);
    }
  }
  pools.plain = plain;
  return pools;
}

// ── Splitting, combining and picking ────────────────────────────
const ABBREV = /(?:^|\s)(?:M|Mme|Mlle|Dr|St|Ste|etc|cf|p|av|bd|env|Mr|Mrs|Ms|vs|approx|e\.g|i\.e)$/i;
export function splitSentences(text) {
  const out = [];
  let start = 0;
  const re = /[.!?…]+(?=\s+|$)/g;
  let m;
  while ((m = re.exec(text))) {
    const before = text.slice(start, m.index);
    if (m[0] === '.' && ABBREV.test(before)) continue;
    const piece = text.slice(start, m.index + m[0].length).trim();
    if (piece) out.push(piece);
    start = m.index + m[0].length;
  }
  const rest = text.slice(start).trim();
  if (rest) out.push(rest);
  return out.length ? out : [text.trim()];
}

function joinParts(ctx, parts) {
  let out = '';
  for (const p of parts) {
    if (!out) { out = p; continue; }
    if (ctx === 'text' && !/[.!?…\p{Extended_Pictographic}]$/u.test(out)) {
      const lp = lowerStart(p);
      out += lp !== p ? `, ${lp}` : `. ${p}`;
    }
    else out += ` ${p}`;
  }
  return out;
}

function combine(pools) {
  if (pools.length === 1) return pools[0];
  let lead = pools.findIndex((p) => !p.minor);
  if (lead < 0) lead = 0;
  const out = {};
  for (const ctx of CONTEXT_KEYS) {
    const lists = pools.map((p, i) => {
      const l = (p[ctx] || []).filter(Boolean);
      if (i === lead) return l;
      const plainOnes = l.filter((c) => !c.framed);
      return plainOnes.length ? plainOnes.slice(0, 1) : [V(p.plain[ctx], '')];
    });
    const n = Math.min(MAX_PER_CONTEXT, Math.max(...lists.map((l) => l.length)));
    out[ctx] = [];
    for (let k = 0; k < n; k++) {
      const picks = lists.map((l) => l[Math.min(k, l.length - 1)]).filter(Boolean);
      const leadPick = lists[lead][Math.min(k, lists[lead].length - 1)];
      out[ctx].push({ text: joinParts(ctx, picks.map((p) => p.text)), tip: leadPick?.tip || picks[0]?.tip || '', framed: picks.some((p) => p.framed) });
    }
  }
  return out;
}

/** Gives every context a different first version; the rest become "more ways". */
export function assignDistinct(pools, fallbacks = {}) {
  const used = new Set();
  const out = {};
  for (const ctx of PRIORITY) {
    const seen = new Set();
    const items = [...(pools[ctx] || []), ...(fallbacks[ctx] || [])].filter((c) => {
      if (!c || !c.text) return false;
      const k = normKey(c.text);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
    let i = items.findIndex((c) => !used.has(normKey(c.text)));
    if (i < 0) i = 0;
    const first = items.splice(i, 1)[0];
    out[ctx] = first ? [first, ...items] : [];
    if (first) used.add(normKey(first.text));
  }
  const primaries = new Set(PRIORITY.map((c) => normKey(out[c][0]?.text || '')));
  for (const ctx of CONTEXT_KEYS) {
    const [first, ...rest] = out[ctx];
    const fromFallback = new Set((fallbacks[ctx] || []).filter(Boolean).map((c) => normKey(c.text)));
    out[ctx] = first ? [first, ...rest.filter((c) => !primaries.has(normKey(c.text)) && !fromFallback.has(normKey(c.text))).slice(0, MAX_PER_CONTEXT - 1)] : [];
  }
  return out;
}

function frenchFallbacks(base, plural) {
  const q = /\?\s*$/.test(base);
  const s = stripEnd(base);
  const t = plural ? base : toTu(base);
  return {
    formal: q ? [V(`Excusez-moi de vous déranger, ${lowerStart(base)}`, 'Polite way to start with someone you don’t know.')] : [V(que('Permettez-moi de vous signaler que', s), 'Formal and courteous.', true)],
    email: q ? [V(`Petite question : ${lowerStart(base)}`, 'Quick question to a colleague.')] : [V(lead('Pour rappel', s), 'Reminder in a work email.', true)],
    everyday: [],
    friendly: q ? [V(`Dis, ${lowerStart(t)}`, 'Getting a friend’s attention first.')] : [V(`Franchement, ${lowerStart(stripEnd(friendlyOf(t)))} !`, 'Speaking frankly with a friend.', true)],
    text: q ? [V(`Petite question : ${lowerStart(textStyle(t))}`, 'Starting a chat with a question.')] : [V(`${textStyle(friendlyOf(t))} 🙂`, 'Texting, with an emoji.')],
  };
}

function frenchGreeting(ctx, prep) {
  const { greet, name, buddy, group } = prep;
  const n = name ? ` ${name}` : '';
  const pal = /^(man|mate|dude|bro|buddy|pal|my friend)$/.test(buddy || '');
  if (!greet) return '';
  if (buddy === 'sir' || buddy === 'madam' || buddy === "ma'am") {
    const t = buddy === 'sir' ? 'Monsieur' : 'Madame';
    return greet === 'dear' && (ctx === 'formal' || ctx === 'email') ? `${t},` : `${greet === 'evening' ? 'Bonsoir' : 'Bonjour'} ${t},`;
  }
  if (group) return { formal: 'Bonjour à tous,', email: 'Bonjour à tous,', everyday: 'Bonjour à tous,', friendly: 'Salut tout le monde,', text: 'Coucou tout le monde,' }[ctx];
  const day = greet === 'evening' ? 'Bonsoir' : 'Bonjour';
  const palWord = pal ? ' mon pote' : '';
  return { formal: `${day}${n},`, email: `${day}${n},`, everyday: `${day}${n},`, friendly: `Salut${n || palWord},`, text: `Coucou${n || palWord},` }[ctx];
}

// Short glosses added to a tip when a version uses informal words.
const NOTES = [
  ['à la bourre', 'en retard'], ['crevé', 'très fatigué'], ['boulot', 'travail'], ['potes', 'amis'], ['mon pote', 'mon ami'],
  ['resto', 'restaurant'], ['ciné', 'cinéma'], ['appart', 'appartement'], ['petit-déj', 'petit-déjeuner'], ['aprèm', 'après-midi'],
  ['plein de', 'beaucoup de'], ['stp', 's’il te plaît'], ['svp', 's’il vous plaît'], ['bcp', 'beaucoup'], ['dsl', 'désolé'],
  ['rdv', 'rendez-vous'], ['qqch', 'quelque chose'], ['qqn', 'quelqu’un'], ['réu', 'réunion'], ['dispo', 'disponible'],
  ['jsp', 'je sais pas'], ['pk', 'pourquoi'], ['qd', 'quand'], ['chuis', 'je suis'], ['tjrs', 'toujours'], ['dac', 'd’accord'],
  ['coucou', 'a friendly “hi”'], ['t’es', 'tu es'], ['t’as', 'tu as'], ['y a', 'il y a'],
];
function addNotes(item, base) {
  const low = (x) => ` ${x.toLowerCase().replace(/'/g, '’')} `.replace(/[.,!?;:]/g, ' ');
  const t = low(item.text);
  const b = low(base);
  const tipLow = (item.tip || '').toLowerCase();
  const found = NOTES.filter(([w]) => t.includes(` ${w} `) && !b.includes(` ${w} `) && !tipLow.includes(`« ${w} »`)).slice(0, 2);
  if (!found.length) return item;
  const gloss = found.map(([w, m]) => `« ${w} » = ${m}`).join(', ');
  return { ...item, tip: item.tip ? `${item.tip} ${gloss}.` : `${gloss}.` };
}

function withGreeting(g, text) {
  if (!g) return text;
  return `${g} ${lowerStart(text)}`;
}
function withPal(ctx, text) {
  if (ctx !== 'friendly' && ctx !== 'text') return text;
  const m = text.match(/^(.*?)(\s*[.!?]+|\s*\p{Extended_Pictographic}+)?$/u);
  return `${m[1]}, mon pote${m[2] || ''}`;
}

/**
 * French versions of the model's translation. `prep` is prepareEnglish() of what the user typed.
 * Returns { base, versions: { formal: [{ text, tip }], … } }.
 */
export function frenchVersions(frRaw, { en = '', prep = null } = {}) {
  const plural = !!prep?.group || PLURAL_EN.test(en);
  const base = fixFrench(frRaw, en);
  const pools = splitSentences(base).map((s) => frenchPools(s, { plural }));
  const versions = assignDistinct(combine(pools), frenchFallbacks(base, plural));
  // A greeting on its own ("Hey there!") was translated as it is: don't add it twice.
  if (prep && prep.core && (prep.greet || prep.buddy)) {
    const pal = !prep.greet && /^(man|mate|dude|bro|buddy|pal)$/.test(prep.buddy);
    for (const ctx of CONTEXT_KEYS) {
      const g = frenchGreeting(ctx, prep);
      versions[ctx] = versions[ctx].map((x) => ({ ...x, text: pal ? withPal(ctx, x.text) : withGreeting(g, x.text) }));
    }
  }
  for (const ctx of CONTEXT_KEYS) versions[ctx] = versions[ctx].map((x) => addNotes(x, base));
  return { base, versions };
}

/** English versions of the model's translation from French. */
export function englishVersions(enRaw) {
  const prep = prepareEnglish(enRaw);
  const greetOnly = !prep.core;
  const core = prep.core || enRaw.trim();
  const greeted = !!prep.greet && !greetOnly;
  const pools = splitSentences(core).map((s) => {
    const p = englishPools(s, { greeted }) || {};
    const c = contract(s);
    p.plain = { formal: s, email: s, everyday: c, friendly: c, text: c.replace(/\.$/, '') };
    p.minor = !!p.minor || /^(thanks|thank you|many thanks)/i.test(s);
    return p;
  });
  const versions = assignDistinct(combine(pools));
  if (prep.greet && !greetOnly) {
    for (const ctx of CONTEXT_KEYS) {
      const g = englishGreeting(ctx, prep);
      versions[ctx] = versions[ctx].map((x) => ({ ...x, text: g ? `${g} ${lowerStartEn(x.text)}` : x.text }));
    }
  }
  return { base: enRaw.trim(), versions };
}

export { prepareEnglish };
