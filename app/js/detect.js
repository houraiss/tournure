// Smart detect without the AI writer: a quick guess at the context a sentence is written for,
// from words and habits typical of each. When the AI writer reads the sentence, its answer
// replaces this guess.

// Whole words only, accents included (\b treats « é » as a word boundary).
const words = (list) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${list})(?![\\p{L}\\p{N}])`, 'iu');
const EMOJI = /\p{Extended_Pictographic}/u;
const TAGS = /(?:^|\s)[#@][\p{L}\p{N}_]+/u;

// Checked in order: the first that matches wins.
const RULES = [
  ['slang',
    words("fuck\\w*|shit\\w*|bitch\\w*|damn|wtf|lmao|bro|bruh|dude|homie|ngl|gonna|wanna|ain'?t|y'all"),
    words('putain|merde\\w*|bordel|wesh|frérot|fréro|grave|de ouf|chelou|relou|vénère|osef|mdr|ptdr|con|connard|conne|bouffon|wallah|kiffe?r?')],
  ['social',
    words('link in bio|follow us|new post|giveaway|subscribe|like and share'),
    words('lien en bio|abonnez-vous|nouveau post|concours|likez|partagez')],
  ['customer',
    words('dear (?:customer|client)|your (?:order|booking|reservation|refund|account|purchase|delivery|subscription)|refund\\w*|our (?:store|shop|customers)|customer service|we apologi[sz]e|thank you for (?:your order|shopping|choosing)'),
    words('cher client|chère cliente|votre (?:commande|réservation|remboursement|compte|achat|livraison|abonnement)|rembours\\w*|notre (?:boutique|magasin)|service client|nous vous remercions|nous nous excusons')],
  ['business',
    words('proposal|quote|quotation|invoice|contract|partnership|supplier|vendor|pricing|purchase order|terms and conditions|wholesale|tender|negotiat\\w*|stakeholders?|b2b'),
    words("devis|facture|contrat|partenariat|fournisseur|tarifs?|bon de commande|conditions générales|appel d'offres|négoci\\w*|proposition commerciale|grossiste")],
  ['formal',
    words('dear (?:sir|madam)|to whom it may concern|i would be grateful|kindly|yours (?:faithfully|sincerely)|respectfully'),
    words("madame, monsieur|je vous prie|veuillez agréer|salutations distinguées|auriez-vous l'amabilité")],
  ['email',
    words('please find attached|attached (?:is|are)|the attached|meeting|deadline|kind regards|best regards|follow(?:ing)? up|as discussed|colleagues?|agenda|asap'),
    words('ci-joint|veuillez trouver|réunion|échéance|cordialement|bien à vous|suite à notre|comme convenu|collègues?|ordre du jour')],
  ['friendly',
    words('love you|miss you|mom|mum|dad|grandma|sweetie|honey|buddy|mate|bestie|xoxo'),
    words("je t'aime|tu me manques|maman|papa|mamie|chérie?|ma belle|mon pote|bisous")],
  ['text',
    words('u|ur|thx|pls|plz|omg|btw|idk|brb|lol|imo|tmrw'),
    words('stp|svp|dsl|bcp|slt|cc|jsp|tkt|pk|pcq|rdv|bjr|mtn|jtm')],
];

/** The context a sentence seems written for ('' when nothing stands out). lang: 'en' or 'fr'. */
export function detectContext(text, lang) {
  const s = String(text).replace(/[’‘]/g, "'");
  if (TAGS.test(s)) return 'social';
  for (const [ctx, en, fr] of RULES) if ((lang === 'fr' ? fr : en).test(s)) return ctx;
  if (EMOJI.test(s) && s.length < 80) return 'text';
  return '';
}
