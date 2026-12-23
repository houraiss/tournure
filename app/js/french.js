// French tools for Tournure. Plain rules, no model and no network:
//   fixFrench()         grammar fixes for the translation model's output
//   toTu(), toVous()    switch a sentence between « tu » and « vous »
//   nousToOn(), onToNous()
//   parseQuestion() + asInversion() / asEstCeQue() / asIntonation() / indirect()
//   parseRequest(), infToImperative(), textStyle(), formalWords(), casualWords()
// variants.js combines them into five context versions of any sentence.

// ── Text basics ─────────────────────────────────────────────────
const TOKEN = /\p{L}+|['’]|-|\s+|[^\p{L}\s'’-]+/gu;
const isWord = (t) => /^\p{L}+$/u.test(t);
const tokenize = (s) => s.match(TOKEN) || [];
const list = (s) => s.trim().split(/\s+/);
const H_ASPIRE = new Set(list('haut hâte honte hasard héros hall handicap hockey hors huit hausse haine hamburger hibou'));
export const startsVowel = (w) => /^[aeiouyàâäéèêëîïôöûùüœæh]/i.test(w || '')
  && !H_ASPIRE.has(String(w).toLowerCase().replace(/[^\p{L}].*$/u, ''));
export const cap = (s) => s.replace(/^([^\p{L}]*)(\p{L})/u, (_, sp, c) => sp + c.toUpperCase());
export const lowerFirst = (s) => s.replace(/^([^\p{L}]*)(\p{L})/u, (_, sp, c) => sp + c.toLowerCase());

function matchCase(src, out) {
  if (!src || !out) return out;
  if (src.length > 1 && src === src.toUpperCase() && /\p{Lu}/u.test(src)) return out.toUpperCase();
  return /^\p{Lu}/u.test(src) ? out.charAt(0).toUpperCase() + out.slice(1) : out;
}

// Gender markup such as « désolé{e} » is set aside while a sentence is rewritten.
// Calls can nest (textStyle → dropNe), so each level numbers its own placeholders.
let guardDepth = 0;
function guarded(s, fn) {
  const saved = [];
  const d = guardDepth++;
  try {
    const t = s.replace(/\{[^{}]*\}/g, (m) => { saved.push(m); return `\uE000${d}\uE002${saved.length - 1}\uE001`; });
    return fn(t).replace(new RegExp(`\uE000${d}\uE002(\\d+)\uE001`, 'g'), (_, i) => saved[Number(i)]);
  } finally {
    guardDepth--;
  }
}

const BREAK = /[.!?;:,()«»"\n…]/;

// A sentence as words plus whatever sits between them, editable in place.
function view(s) {
  const toks = tokenize(s);
  const idx = [];
  toks.forEach((t, i) => { if (isWord(t)) idx.push(i); });
  const n = idx.length;
  const v = {
    toks,
    n,
    w: (k) => (k >= 0 && k < n ? toks[idx[k]] : ''),
    lw: (k) => (k >= 0 && k < n ? toks[idx[k]].toLowerCase() : ''),
    link(k) {
      if (k < -1 || k >= n) return '';
      const a = k < 0 ? 0 : idx[k] + 1;
      const b = k + 1 < n ? idx[k + 1] : toks.length;
      return toks.slice(a, b).join('');
    },
    set(k, val) { toks[idx[k]] = matchCase(toks[idx[k]], val); },
    setLink(k, val) {
      const a = idx[k] + 1;
      const b = k + 1 < n ? idx[k + 1] : toks.length;
      if (a === b) { toks[idx[k]] += val; return; }
      for (let i = a; i < b; i++) toks[i] = i === a ? val : '';
    },
    same: (k) => !BREAK.test(v.link(k)), // word k and k+1 in the same clause
    start: (k) => k === 0 || BREAK.test(v.link(k - 1)),
    endPunct(k) {
      for (let i = (idx[k] ?? 0) + 1; i < toks.length; i++) {
        const m = toks[i].match(/[.!?]/);
        if (m) return m[0];
      }
      return '.';
    },
    text: () => toks.join(''),
  };
  return v;
}

// Word-boundary replace that understands accented letters (no lookbehind, for older Safari).
function swap(s, body, to, flags = 'giu') {
  const re = new RegExp(`(^|[^\\p{L}'’])(${body})(?![\\p{L}])`, flags);
  return s.replace(re, (all, pre, word, ...rest) => pre + matchCase(word, typeof to === 'function' ? to(word, ...rest) : to));
}

// ── Verbs ───────────────────────────────────────────────────────
const F = (p1p, p2s, p2p, p3s, i2s, i2p, fut, ipf, s2s, s2p, pp) => ({ p1p, p2s, p2p, p3s, i2s, i2p, fut, ipf, s2s, s2p, pp });
const IRREGULAR = {
  être: F('sommes', 'es', 'êtes', 'est', 'sois', 'soyez', 'ser', 'ét', 'sois', 'soyez', 'été'),
  avoir: F('avons', 'as', 'avez', 'a', 'aie', 'ayez', 'aur', 'av', 'aies', 'ayez', 'eu'),
  aller: F('allons', 'vas', 'allez', 'va', 'va', 'allez', 'ir', 'all', 'ailles', 'alliez', 'allé'),
  faire: F('faisons', 'fais', 'faites', 'fait', 'fais', 'faites', 'fer', 'fais', 'fasses', 'fassiez', 'fait'),
  dire: F('disons', 'dis', 'dites', 'dit', 'dis', 'dites', 'dir', 'dis', 'dises', 'disiez', 'dit'),
  pouvoir: F('pouvons', 'peux', 'pouvez', 'peut', '', '', 'pourr', 'pouv', 'puisses', 'puissiez', 'pu'),
  vouloir: F('voulons', 'veux', 'voulez', 'veut', 'veuille', 'veuillez', 'voudr', 'voul', 'veuilles', 'vouliez', 'voulu'),
  savoir: F('savons', 'sais', 'savez', 'sait', 'sache', 'sachez', 'saur', 'sav', 'saches', 'sachiez', 'su'),
  devoir: F('devons', 'dois', 'devez', 'doit', '', '', 'devr', 'dev', 'doives', 'deviez', 'dû'),
  croire: F('croyons', 'crois', 'croyez', 'croit', 'crois', 'croyez', 'croir', 'croy', 'croies', 'croyiez', 'cru'),
  boire: F('buvons', 'bois', 'buvez', 'boit', 'bois', 'buvez', 'boir', 'buv', 'boives', 'buviez', 'bu'),
  lire: F('lisons', 'lis', 'lisez', 'lit', 'lis', 'lisez', 'lir', 'lis', 'lises', 'lisiez', 'lu'),
  vivre: F('vivons', 'vis', 'vivez', 'vit', 'vis', 'vivez', 'vivr', 'viv', 'vives', 'viviez', 'vécu'),
  suivre: F('suivons', 'suis', 'suivez', 'suit', 'suis', 'suivez', 'suivr', 'suiv', 'suives', 'suiviez', 'suivi'),
  rire: F('rions', 'ris', 'riez', 'rit', 'ris', 'riez', 'rir', 'ri', 'ries', 'riiez', 'ri'),
  plaire: F('plaisons', 'plais', 'plaisez', 'plaît', 'plais', 'plaisez', 'plair', 'plais', 'plaises', 'plaisiez', 'plu'),
  asseoir: F('asseyons', 'assieds', 'asseyez', 'assied', 'assieds', 'asseyez', 'assiér', 'assey', 'asseyes', 'asseyiez', 'assis'),
  mourir: F('mourons', 'meurs', 'mourez', 'meurt', 'meurs', 'mourez', 'mourr', 'mour', 'meures', 'mouriez', 'mort'),
  envoyer: F('envoyons', 'envoies', 'envoyez', 'envoie', 'envoie', 'envoyez', 'enverr', 'envoy', 'envoies', 'envoyiez', 'envoyé'),
  conclure: F('concluons', 'conclus', 'concluez', 'conclut', 'conclus', 'concluez', 'conclur', 'conclu', 'conclues', 'concluiez', 'conclu'),
};
const PREFIXED = {
  refaire: 'faire', défaire: 'faire', satisfaire: 'faire', redire: 'dire', relire: 'lire', élire: 'lire',
  revivre: 'vivre', survivre: 'vivre', poursuivre: 'suivre', sourire: 'rire', déplaire: 'plaire', renvoyer: 'envoyer',
};
const DRE = new Set(list('attendre entendre rendre vendre descendre répondre perdre prétendre défendre dépendre tendre détendre étendre mordre tordre fondre confondre correspondre suspendre revendre redescendre'));
const TIR3 = new Set(list('partir repartir sortir ressortir sentir ressentir consentir mentir dormir endormir servir desservir'));
const IR2 = new Set(list('finir choisir réfléchir remplir réussir agir saisir avertir établir grandir grossir maigrir rougir vieillir obéir punir unir réunir nourrir guérir fournir garantir investir ralentir accomplir applaudir bâtir divertir envahir rajeunir rétablir ravir réagir définir aboutir convertir enrichir élargir approfondir embellir refroidir salir'));
const FAMILY = list('venir revenir devenir prévenir souvenir convenir intervenir parvenir tenir obtenir retenir maintenir contenir soutenir appartenir détenir entretenir prendre apprendre comprendre reprendre surprendre entreprendre mettre permettre promettre remettre transmettre admettre soumettre commettre battre combattre débattre recevoir apercevoir décevoir concevoir connaître reconnaître paraître apparaître disparaître écrire décrire inscrire prescrire conduire traduire produire construire détruire réduire introduire cuire séduire instruire craindre plaindre peindre éteindre atteindre joindre rejoindre courir parcourir secourir accourir ouvrir rouvrir couvrir découvrir recouvrir offrir souffrir voir revoir prévoir');
const DOUBLE = new Set(list('appeler rappeler épeler renouveler jeter rejeter projeter'));
const ER = list(`parler aimer adorer détester regarder écouter chercher trouver donner demander penser oublier
  travailler jouer marcher arriver entrer rentrer rester tomber passer porter apporter emporter montrer raconter
  expliquer appeler rappeler téléphoner contacter informer confirmer annuler réserver commander payer acheter
  préparer cuisiner goûter dîner déjeuner manger visiter habiter louer garer laisser quitter fermer allumer utiliser
  essayer aider remercier excuser pardonner inviter accepter refuser proposer organiser planifier décider discuter
  rencontrer retrouver noter signer imprimer copier coller partager vérifier contrôler tester réparer changer modifier
  ajouter supprimer enlever garder sauvegarder télécharger charger installer cliquer appuyer taper toucher pleurer
  chanter danser nager voyager rêver réveiller lever coucher reposer laver brosser habiller presser dépêcher calmer
  inquiéter occuper amuser ennuyer intéresser répéter épeler étudier enseigner deviner imaginer espérer souhaiter
  compter calculer gagner dépenser économiser emprunter prêter rembourser coûter échanger livrer expédier déposer
  récupérer retourner rapporter continuer arrêter commencer terminer durer avancer reculer retarder reporter décaler
  déplacer valider approuver manquer tarder hésiter oser tenter risquer éviter empêcher autoriser tromper présenter
  représenter recommander conseiller suggérer tourner traverser monter déménager emménager bouger nettoyer ranger
  jeter repasser sécher fêter célébrer féliciter embrasser saluer serrer fumer chauffer brûler couper verrouiller
  préférer compléter régler protéger considérer exagérer gérer posséder céder révéler libérer opérer peser mener
  amener emmener promener ramener geler rejeter projeter renouveler employer essuyer tutoyer vouvoyer annoncer placer
  lancer prononcer remplacer renoncer effacer menacer arranger déranger corriger diriger exiger interroger juger loger
  mélanger obliger songer plonger prolonger engager encourager accompagner apprécier créer entraîner embaucher licencier
  négocier signaler indiquer préciser communiquer participer assister animer rédiger chiffrer facturer prier crier
  photocopier publier simplifier justifier identifier marier confier envier nier plier étonner tarder poster
  partager informer adresser dresser baisser laisser glisser pousser tousser casser passer penser repenser fixer
  relancer rattraper rater sauter lâcher cacher chercher fâcher gâcher toucher marcher attacher boucher accrocher
  raccrocher décrocher approcher rapprocher reprocher coucher mériter visiter quitter imiter inviter éviter discuter
  profiter hériter habiter noter compter conter monter raconter ajouter goûter douter écouter coûter jouer louer
  avouer échouer nouer secouer tuer saluer continuer remuer distribuer contribuer attribuer évaluer situer habituer
  appuyer ennuyer essuyer`);

const hard = (stem) => (stem.endsWith('c') ? `${stem.slice(0, -1)}ç` : stem.endsWith('g') ? `${stem}e` : stem);
const CONS = 'bcçdfgjklmnpqrstvwxz';
function erForms(inf) {
  const stem = inf.slice(0, -2);
  let soft = stem;
  let fut = inf;
  if (DOUBLE.has(inf)) { soft = stem + stem.slice(-1); fut = `${soft}er`; }
  else if (/[oua]y$/.test(stem)) { soft = `${stem.slice(0, -1)}i`; fut = `${soft}er`; }
  else if (new RegExp(`e[${CONS}][lr]?$`).test(stem)) { soft = stem.replace(new RegExp(`e([${CONS}][lr]?)$`), 'è$1'); fut = `${soft}er`; }
  else if (new RegExp(`é[${CONS}]+$`).test(stem)) soft = stem.replace(new RegExp(`é([${CONS}]+)$`), 'è$1');
  return F(`${hard(stem)}ons`, `${soft}es`, `${stem}ez`, `${soft}e`, `${soft}e`, `${stem}ez`, fut, stem, `${soft}es`, `${stem}iez`, `${stem}é`);
}
function ir2Forms(inf) {
  const b = inf.slice(0, -2);
  return F(`${b}issons`, `${b}is`, `${b}issez`, `${b}it`, `${b}is`, `${b}issez`, inf, `${b}iss`, `${b}isses`, `${b}issiez`, `${b}i`);
}
function familyForms(inf) {
  let m;
  const P = (p, a) => F(...a.map((x) => (x ? p + x : '')));
  if ((m = inf.match(/^(.*)venir$/))) return P(m[1], ['venons', 'viens', 'venez', 'vient', 'viens', 'venez', 'viendr', 'ven', 'viennes', 'veniez', 'venu']);
  if ((m = inf.match(/^(.*)tenir$/))) return P(m[1], ['tenons', 'tiens', 'tenez', 'tient', 'tiens', 'tenez', 'tiendr', 'ten', 'tiennes', 'teniez', 'tenu']);
  if ((m = inf.match(/^(.*)prendre$/))) return P(m[1], ['prenons', 'prends', 'prenez', 'prend', 'prends', 'prenez', 'prendr', 'pren', 'prennes', 'preniez', 'pris']);
  if ((m = inf.match(/^(.*)mettre$/))) return P(m[1], ['mettons', 'mets', 'mettez', 'met', 'mets', 'mettez', 'mettr', 'mett', 'mettes', 'mettiez', 'mis']);
  if ((m = inf.match(/^(.*)battre$/))) return P(m[1], ['battons', 'bats', 'battez', 'bat', 'bats', 'battez', 'battr', 'batt', 'battes', 'battiez', 'battu']);
  if ((m = inf.match(/^(.*)cevoir$/))) return P(m[1], ['cevons', 'çois', 'cevez', 'çoit', 'çois', 'cevez', 'cevr', 'cev', 'çoives', 'ceviez', 'çu']);
  if ((m = inf.match(/^(.*)aître$/))) return P(m[1], ['aissons', 'ais', 'aissez', 'aît', 'ais', 'aissez', 'aîtr', 'aiss', 'aisses', 'aissiez', 'u']);
  if ((m = inf.match(/^(.*)crire$/))) return P(m[1], ['crivons', 'cris', 'crivez', 'crit', 'cris', 'crivez', 'crir', 'criv', 'crives', 'criviez', 'crit']);
  if ((m = inf.match(/^(.*)uire$/))) return P(m[1], ['uisons', 'uis', 'uisez', 'uit', 'uis', 'uisez', 'uir', 'uis', 'uises', 'uisiez', 'uit']);
  if ((m = inf.match(/^(.*[aeo])indre$/))) return P(m[1], ['ignons', 'ins', 'ignez', 'int', 'ins', 'ignez', 'indr', 'ign', 'ignes', 'igniez', 'int']);
  if ((m = inf.match(/^(.*)courir$/))) return P(m[1], ['courons', 'cours', 'courez', 'court', 'cours', 'courez', 'courr', 'cour', 'coures', 'couriez', 'couru']);
  if ((m = inf.match(/^(.*[vf])rir$/))) {
    const b = `${m[1]}r`;
    return F(`${b}ons`, `${b}es`, `${b}ez`, `${b}e`, `${b}e`, `${b}ez`, `${b}ir`, b, `${b}es`, `${b}iez`, `${m[1]}ert`);
  }
  if ((m = inf.match(/^(.*)voir$/))) {
    return P(m[1], ['voyons', 'vois', 'voyez', 'voit', 'vois', 'voyez', inf === 'prévoir' ? 'voir' : 'verr', 'voy', 'voies', 'voyiez', 'vu']);
  }
  return null;
}
const CONJ = new Map();
function conj(inf, ir2 = false) {
  const key = inf + (ir2 ? '#2' : '');
  if (CONJ.has(key)) return CONJ.get(key);
  let c = null;
  if (IRREGULAR[inf]) c = IRREGULAR[inf];
  else if (PREFIXED[inf]) {
    const base = IRREGULAR[PREFIXED[inf]];
    const p = inf.slice(0, inf.length - PREFIXED[inf].length);
    c = Object.fromEntries(Object.entries(base).map(([k, val]) => [k, val ? p + val : '']));
  } else if (TIR3.has(inf)) {
    const b = inf.slice(0, -3);
    const cc = inf.slice(-3, -2);
    c = F(`${b}${cc}ons`, `${b}s`, `${b}${cc}ez`, `${b}t`, `${b}s`, `${b}${cc}ez`, inf, b + cc, `${b}${cc}es`, `${b}${cc}iez`, `${b}${cc}i`);
  } else if (DRE.has(inf)) {
    const b = inf.slice(0, -2);
    c = F(`${b}ons`, `${b}s`, `${b}ez`, b, `${b}s`, `${b}ez`, `${b}r`, b, `${b}es`, `${b}iez`, `${b}u`);
  } else if (FAMILY.includes(inf)) c = familyForms(inf);
  else if (IR2.has(inf) || (ir2 && inf.endsWith('ir'))) c = ir2Forms(inf);
  else if (inf.endsWith('er')) c = erForms(inf);
  CONJ.set(key, c);
  return c;
}

function formOf(c, tag) {
  switch (tag) {
    case 'f2s': return `${c.fut}as`;
    case 'f2p': return `${c.fut}ez`;
    case 'f1p': return `${c.fut}ons`;
    case 'f3s': return `${c.fut}a`;
    case 'c2s': return `${c.fut}ais`;
    case 'c2p': return `${c.fut}iez`;
    case 'c1p': return `${c.fut}ions`;
    case 'c3s': return `${c.fut}ait`;
    case 'o2s': return `${hard(c.ipf)}ais`;
    case 'o2p': return `${c.ipf}iez`;
    case 'o1p': return `${c.ipf}ions`;
    case 'o3s': return `${hard(c.ipf)}ait`;
    default: return c[tag] || '';
  }
}
const TAGS = ['p1p', 'p2s', 'p2p', 'p3s', 'i2s', 'i2p', 's2s', 's2p', 'f2s', 'f2p', 'f1p', 'f3s', 'c2s', 'c2p', 'c1p', 'c3s', 'o2s', 'o2p', 'o1p', 'o3s'];
const FORMS = new Map(); // conjugated form -> [{ inf, tag }]
const PARTICIPLES = new Set();
function addForm(form, inf, tag) {
  if (!form) return;
  const k = form.toLowerCase();
  if (!FORMS.has(k)) FORMS.set(k, []);
  FORMS.get(k).push({ inf, tag });
}
for (const inf of new Set([...Object.keys(IRREGULAR), ...Object.keys(PREFIXED), ...DRE, ...TIR3, ...IR2, ...FAMILY, ...ER])) {
  const c = conj(inf);
  if (!c) continue;
  for (const tag of TAGS) addForm(formOf(c, tag), inf, tag);
  addForm(inf, inf, 'inf');
  if (c.pp && !['pu', 'dû', 'su', 'eu', 'été', 'ri', 'plu'].includes(c.pp)) PARTICIPLES.add(c.pp);
}

let FUT1S = null;
/** "rappellerai" → "rappeler": the infinitive of a first person singular future, or null. */
export function infinitiveOfFuture1s(form) {
  if (!FUT1S) {
    FUT1S = new Map();
    for (const list of FORMS.values()) {
      for (const f of list) {
        if (f.tag !== 'inf') continue;
        const c = conj(f.inf);
        if (c?.fut) FUT1S.set(`${c.fut}ai`, f.inf);
      }
    }
  }
  const w = String(form).toLowerCase();
  if (FUT1S.has(w)) return FUT1S.get(w);
  const m = w.match(/^(.+er)ai$/);
  return m ? m[1] : null;
}

const unhard = (s) => (s.endsWith('ç') ? `${s.slice(0, -1)}c` : s.endsWith('ge') ? s.slice(0, -1) : s);
function unsoft(s) {
  if (/([lt])\1$/.test(s) && DOUBLE.has(`${s.slice(0, -1)}er`)) return s.slice(0, -1);
  if (/[oua]i$/.test(s)) return `${s.slice(0, -1)}y`;
  if (/è[^aeiouyéèêë]+$/.test(s)) {
    const e = s.replace(/è([^aeiouyéèêë]+)$/, 'e$1');
    return ER.includes(`${e}er`) ? e : s.replace(/è([^aeiouyéèêë]+)$/, 'é$1');
  }
  return s;
}
const NOT_VERBS = new Set(list('assez chez nez rez lez tes les des mes ses ces es très après près dès exprès jamais mais désormais frais anglais français mauvais épais délais relais palais marais vrais niais biais'));
// Forms of verbs that aren't in the lists above, read from their endings.
function guess(lw) {
  if (NOT_VERBS.has(lw) || lw.length < 4) return null;
  let m;
  const two = (inf, a, b, extra = {}) => [{ inf, tag: a, ...extra }, { inf, tag: b, ...extra }];
  if ((m = lw.match(/^(.+)issez$/)) && !/a$/.test(m[1]) && !/^(gl|h|pl|t|p|b|cr|v|dév)$/.test(m[1])) return two(`${m[1]}ir`, 'p2p', 'i2p', { ir2: true });
  if ((m = lw.match(/^(.+er)ez$/))) return [{ inf: m[1], tag: 'f2p' }];
  if ((m = lw.match(/^(.+er)iez$/))) return [{ inf: m[1], tag: 'c2p' }];
  if ((m = lw.match(/^(.+)iez$/))) return two(`${unhard(m[1])}er`, 'o2p', 's2p');
  if ((m = lw.match(/^(.+)ez$/))) return two(`${m[1]}er`, 'p2p', 'i2p');
  if ((m = lw.match(/^(.+)eras$/))) return [{ inf: `${unsoft(m[1])}er`, tag: 'f2s' }];
  if ((m = lw.match(/^(.+)erais$/))) return [{ inf: `${unsoft(m[1])}er`, tag: 'c2s' }];
  if ((m = lw.match(/^(.+)ais$/))) return [{ inf: `${unhard(m[1])}er`, tag: 'o2s' }];
  if ((m = lw.match(/^(.+)es$/))) return two(`${unsoft(m[1])}er`, 'p2s', 's2s');
  if ((m = lw.match(/^(.+)erons$/))) return [{ inf: `${m[1]}er`, tag: 'f1p' }];
  if ((m = lw.match(/^(.+)ions$/))) return [{ inf: `${unhard(m[1])}er`, tag: 'o1p' }];
  if ((m = lw.match(/^(.+)ons$/))) return [{ inf: `${unhard(m[1])}er`, tag: 'p1p' }];
  return null;
}

const TO_2S = { p2p: 'p2s', i2p: 'i2s', s2p: 's2s', f2p: 'f2s', c2p: 'c2s', o2p: 'o2s' };
const TO_2P = Object.fromEntries(Object.entries(TO_2S).map(([a, b]) => [b, a]));
const TO_3S = { p1p: 'p3s', f1p: 'f3s', c1p: 'c3s', o1p: 'o3s' };
const TO_1P = Object.fromEntries(Object.entries(TO_3S).map(([a, b]) => [b, a]));
const PREF = {
  ind2s: ['p2p', 'f2p', 'c2p', 'o2p', 's2p', 'i2p'],
  imp2s: ['i2p', 'p2p'],
  subj2s: ['s2p', 'p2p', 'o2p'],
  ind2p: ['p2s', 'f2s', 'c2s', 'o2s', 's2s', 'i2s'],
  imp2p: ['i2s', 'p2s'],
  subj2p: ['s2s', 'p2s'],
};
const hitsOf = (form, guessOk) => FORMS.get(form.toLowerCase()) || (guessOk ? guess(form.toLowerCase()) : null);
function convertVerb(form, prefs, map, guessOk) {
  const hits = hitsOf(form, guessOk);
  if (!hits) return null;
  for (const tag of prefs) {
    const h = hits.find((x) => x.tag === tag);
    if (!h) continue;
    const c = conj(h.inf, h.ir2);
    const out = c && formOf(c, map[tag]);
    if (out) return matchCase(form, out);
  }
  return null;
}
const to2s = (form, mood = 'ind', guessOk = true) => convertVerb(form, PREF[`${mood}2s`], TO_2S, guessOk);
const to2p = (form, mood = 'ind', guessOk = true) => convertVerb(form, PREF[`${mood}2p`], TO_2P, guessOk);
const hasTag = (form, tags, guessOk = false) => !!hitsOf(form, guessOk)?.some((h) => tags.includes(h.tag));
const PLURAL2 = ['p2p', 'f2p', 'c2p', 'o2p', 's2p', 'i2p'];
const SINGULAR2 = ['p2s', 'f2s', 'c2s', 'o2s', 's2s', 'i2s'];
function infinitiveOf(form, tags, guessOk = true) {
  const hits = hitsOf(form, guessOk);
  const h = hits?.find((x) => !tags || tags.includes(x.tag));
  return h ? { inf: h.inf, ir2: !!h.ir2 } : null;
}
const looksVerb = (w) => !!w && (FORMS.has(w.toLowerCase()) || /(er|ir|re|oir)$/i.test(w) || /^plaît$/i.test(w));

// ── Nouns ───────────────────────────────────────────────────────
const FEM_NOUNS = new Set(list(`réunion lettre facture commande réservation chambre clé clef porte fenêtre table salle
  journée semaine soirée année heure minute seconde fois adresse réponse question demande offre proposition idée
  solution raison chose personne famille mère sœur fille femme amie copine équipe entreprise société banque carte photo
  vidéo musique chanson fête nuit matinée date liste note page langue ville rue route gare place plage mer montagne
  campagne région école classe leçon université bibliothèque boutique pharmacie boulangerie cuisine douche eau bière
  boisson viande soupe salade tarte pizza glace addition assiette tasse bouteille valise robe chemise veste jupe
  chaussure taille couleur santé maladie fièvre tête main jambe bouche dent oreille voix vie mort peur envie chance
  nouvelle information situation présentation conférence formation mission tâche affaire vente livraison signature
  version application connexion batterie imprimante souris boîte enveloppe fin suite arrivée sortie entrée attente aide
  attention part partie sorte façon manière histoire vérité erreur faute panne plainte réclamation inscription
  candidature invitation permission autorisation assurance location opinion décision discussion conversation rencontre
  saison voiture maison clinique piscine poste mairie préfecture police ambulance urgence douane frontière chaise pièce
  cave terrasse lumière télé télévision radio tablette montre caméra taxe dette somme monnaie caisse queue file tante
  grand-mère nièce cousine voisine directrice patronne cliente serveuse vendeuse infirmière avocate union religion
  communion légion clientèle dame madame mademoiselle copie offre promotion remise visite promenade balade sieste
  douleur chaleur couleur fleur valeur odeur peur sœur soeur radio moto auto météo photo chambre gare perte
  découverte nouvelle faim soif fin victoire erreur humeur faveur clé main foi loi croix paix part dent`));
const MASC_EXC = new Set(list('été côté comité pâté traité député thé silence génie incendie parapluie musée lycée trophée stade grade magazine domaine capitaine gorille chèvrefeuille'));
const FEM_END = /(?:tion|sion|xion|ette|esse|ance|ence|ure|ude|ière|euse|trice|aison|té|ie|ée|ise|ade|elle|ine|erte|[^q]ue|ille|onne|aine)$/;
function isFeminine(noun) {
  const w = String(noun).toLowerCase();
  if (FEM_NOUNS.has(w)) return true;
  const sg = w.replace(/[sx]$/, '');
  if (FEM_NOUNS.has(sg)) return true;
  if (MASC_EXC.has(sg)) return false;
  return FEM_END.test(sg);
}
const FEM_ADJ = new Set(list('nouvelle belle grande petite bonne première dernière prochaine seule vieille grosse meilleure longue courte vraie fausse entière chère'));

// ── tu ⇄ vous ───────────────────────────────────────────────────
const SUBJECTS = new Set(list('je j il elle on nous ils elles qui cela ça ce'));
const CLITICS = new Set(list('me m te t se s nous vous le la l les lui leur y en'));
const SUBJ_TRIGGERS = new Set(list('faut veux voudrais voudrait aimerais aimerait souhaite souhaiterais pour afin avant bien sans important essentiel nécessaire préférable mieux attends exige demande peur'));

function subjunctiveBefore(v, k) {
  if (!['que', 'qu'].includes(v.lw(k - 1))) return false;
  for (let j = k - 2; j >= Math.max(0, k - 7); j--) {
    if (SUBJ_TRIGGERS.has(v.lw(j))) return true;
    if (!v.same(j)) break;
  }
  return false;
}

// Skips « ne » and object pronouns after word k; returns the index of the verb (or -1).
function verbAfter(v, k, onClitic) {
  let j = k + 1;
  if (!v.same(k)) return -1;
  while (j < v.n && ['ne', 'n'].includes(v.lw(j)) && v.same(j)) j++;
  while (j < v.n && CLITICS.has(v.lw(j)) && v.same(j)) { onClitic?.(j); j++; }
  return j < v.n ? j : -1;
}

function objectPronoun(v, k, to) {
  // « te » becomes « t' » before a vowel: je te aide → je t'aide
  if (to === 'te' && v.link(k) === ' ' && startsVowel(v.w(k + 1))) {
    v.set(k, 't');
    v.setLink(k, "'");
  } else v.set(k, to);
}

function possessive(v, k) {
  const next = v.lw(k + 1);
  if (!next || startsVowel(next)) return 'ton';
  return FEM_ADJ.has(next) || isFeminine(next) ? 'ta' : 'ton';
}

function isClauseImperative(v, k) {
  let j = k - 1;
  let clitic = false;
  while (j >= 0 && CLITICS.has(v.lw(j)) && v.same(j)) { j--; clitic = true; }
  if (['ne', 'n'].includes(v.lw(j)) && v.same(j)) j--;
  else if (clitic) return false; // « vous venez », « la porte »: not a command
  return j < 0 || !v.same(j) || ['et', 'puis', 'ou', 'mais', 'alors', 'donc', 'sinon'].includes(v.lw(j));
}

// Common words that are both nouns and command forms (« Facture jointe » vs « Garde la monnaie »).
const NOUNISH = new Set(list('facture note commande réserve visite marche porte compte place file poste livre signe copie rencontre demande offre aide change coupe danse garde reste tente ferme pause course montre cause contrôle échange rappel appel essai fête plante'));
const AFTER_COMMAND = new Set(list('le la les l un une des du de d ce cet cette ces mon ma mes ton ta tes son sa ses notre nos votre vos leur leurs à au aux moi toi lui bien vite que qu en y'));

/** Rewrites a sentence from « vous » (polite, singular) to « tu ». */
export function toTu(s) {
  return guarded(s, (text) => {
    text = text.replace(/(^|[^\p{L}])(V|v)euillez\s+([^.!?\n]+)/gu, (all, pre, V, rest) => {
      const imp = infToImperative(rest, '2s');
      return pre + (imp ? (V === 'V' ? imp : lowerFirst(imp)) : `${V === 'V' ? 'M' : 'm'}erci ${startsVowel(rest) ? "d'" : 'de '}${rest}`);
    });
    const v = view(text);
    for (let k = 0; k < v.n; k++) {
      const w = v.lw(k);
      if (w === 'vous') {
        if (v.link(k - 1) === '-' && v.lw(k - 1) === 'rendez') continue; // le rendez-vous
        if (v.link(k - 1) === '-') {
          const question = v.endPunct(k) === '?';
          const verb = to2s(v.w(k - 1), question ? 'ind' : 'imp');
          if (!verb) continue;
          v.set(k - 1, verb);
          if (question) v.set(k, 'tu');
          else if (v.link(k) === '-' && v.lw(k + 1) === 'en') { v.set(k, 't'); v.setLink(k, "'"); } else v.set(k, 'toi');
          continue;
        }
        if (v.link(k) === '-' && /^mêmes?$/.test(v.lw(k + 1))) { v.set(k, 'toi'); v.set(k + 1, 'même'); continue; }
        if (['tous', 'toutes', 'deux', 'trois', 'autres'].includes(v.lw(k + 1)) && v.same(k)) continue; // « vous tous »: plural
        let reflexive = -1;
        const j = verbAfter(v, k, (c) => { if (v.lw(c) === 'vous') reflexive = c; });
        const verb = j >= 0 ? v.w(j) : '';
        // « Ne vous inquiétez pas » → « Ne t'inquiète pas »
        if (verb && ['ne', 'n'].includes(v.lw(k - 1)) && v.start(k - 1)) {
          const out = to2s(verb, 'imp');
          if (out) { objectPronoun(v, k, 'te'); v.set(j, out); continue; }
        }
        // « Comment vous appelez-vous ? »: the first « vous » is the object
        if (verb && v.link(j) === '-' && v.lw(j + 1) === 'vous') { objectPronoun(v, k, 'te'); continue; }
        if (verb && hasTag(verb, PLURAL2, true) && !NOT_VERBS.has(verb.toLowerCase())) {
          const out = to2s(verb, subjunctiveBefore(v, k) ? 'subj' : 'ind');
          if (out) {
            v.set(k, 'tu');
            if (reflexive >= 0) objectPronoun(v, reflexive, 'te');
            v.set(j, out);
            continue;
          }
        }
        if (verb && (looksVerb(verb) || SUBJECTS.has(v.lw(k - 1)) || ['ne', 'n'].includes(v.lw(k - 1)))) objectPronoun(v, k, 'te');
        else v.set(k, 'toi');
      } else if (w === 'votre') v.set(k, possessive(v, k));
      else if (w === 'vos') v.set(k, 'tes');
      else if (/^vôtres?$/.test(w) && ['le', 'la', 'les'].includes(v.lw(k - 1))) {
        v.set(k, { le: 'tien', la: 'tienne', les: 'tiens' }[v.lw(k - 1)]);
      }
    }
    // Commands: « Envoyez-moi… », « N'oubliez pas… » → « Envoie-moi… », « N'oublie pas… »
    for (let k = 0; k < v.n; k++) {
      const w = v.w(k);
      if (!isClauseImperative(v, k)) continue;
      const lw = w.toLowerCase();
      if (lw === 'rendez' && v.lw(k + 1) === 'vous') continue;
      const known = hasTag(w, ['i2p', 'p2p']);
      const guessed = !known && /ez$/.test(lw) && lw.length >= 5 && !NOT_VERBS.has(lw) && (v.link(k) === '-' || ['pas', 'moi'].includes(v.lw(k + 1)));
      if (!known && !guessed) continue;
      let out = to2s(w, 'imp');
      if (!out) continue;
      if (v.link(k) === '-' && ['en', 'y'].includes(v.lw(k + 1)) && /[ea]$/.test(out)) out += 's';
      v.set(k, out);
    }
    return v.text();
  });
}

/** Rewrites a sentence from « tu » to « vous ». */
export function toVous(s) {
  return guarded(s, (text) => {
    const v = view(text);
    for (let k = 0; k < v.n; k++) {
      const w = v.lw(k);
      if (w === 'tu') {
        if (v.link(k - 1) === '-') {
          const verb = to2p(v.w(k - 1), 'ind');
          if (verb) { v.set(k - 1, verb); v.set(k, 'vous'); }
          continue;
        }
        const refl = [];
        const j = verbAfter(v, k, (c) => { if (['te', 't'].includes(v.lw(c))) refl.push(c); });
        if (j < 0) continue;
        const out = to2p(v.w(j), subjunctiveBefore(v, k) ? 'subj' : 'ind');
        if (!out) continue;
        v.set(k, 'vous');
        for (const c of refl) { if (v.lw(c) === 't') v.setLink(c, ' '); v.set(c, 'vous'); }
        v.set(j, out);
      } else if (w === 't' && v.link(k) === "'" && v.link(k - 1) === '-') {
        // Va-t'en → Allez-vous-en
        const verb = to2p(v.w(k - 1), 'imp');
        if (verb) { v.set(k - 1, verb); v.set(k, 'vous'); v.setLink(k, '-'); }
      } else if ((w === 'te' || (w === 't' && v.link(k) === "'"))) {
        // spoken « t'as », « t'es »
        if (w === 't' && v.start(k) && ['as', 'es', 'avais', 'étais'].includes(v.lw(k + 1))) {
          v.set(k, 'vous');
          v.setLink(k, ' ');
          v.set(k + 1, to2p(v.w(k + 1)) || v.w(k + 1));
          continue;
        }
        if (w === 't') v.setLink(k, ' ');
        v.set(k, 'vous');
      } else if (w === 'toi') {
        if (v.link(k - 1) === '-') {
          const verb = to2p(v.w(k - 1), 'imp');
          if (verb) v.set(k - 1, verb);
        }
        v.set(k, 'vous');
      } else if (w === 'ton' || w === 'ta') v.set(k, 'votre');
      else if (w === 'tes') v.set(k, 'vos');
      else if (/^tien(ne)?s?$/.test(w) && ['le', 'la', 'les'].includes(v.lw(k - 1))) v.set(k, w.endsWith('s') ? 'vôtres' : 'vôtre');
    }
    for (let k = 0; k < v.n; k++) {
      const w = v.w(k);
      if (!isClauseImperative(v, k)) continue;
      const lw = w.toLowerCase();
      if (['tu', 'vous', 'te', 'toi'].includes(lw)) continue;
      const imperativeShape = v.link(k) === '-' || (['ne', 'n'].includes(v.lw(k - 1)) && ['pas', 'plus', 'jamais'].includes(v.lw(k + 1)));
      if (!hasTag(w, ['i2s']) && !(imperativeShape && hasTag(w, ['p2s']))) continue;
      if (v.lw(k + 1) === 'tu') continue;
      if (NOUNISH.has(lw) && !imperativeShape && !AFTER_COMMAND.has(v.lw(k + 1))) continue;
      const out = to2p(w, 'imp');
      if (out) v.set(k, out);
    }
    return v.text();
  });
}

// « nous » ⇄ « on » (spoken French says « on » for "we").
export function nousToOn(s) {
  return guarded(s, (text) => {
    const v = view(text);
    for (let k = 0; k < v.n; k++) {
      if (v.lw(k) !== 'nous' || v.link(k - 1) === '-') continue;
      let refl = -1;
      const j = verbAfter(v, k, (c) => { if (v.lw(c) === 'nous' && refl < 0) refl = c; });
      if (j < 0 || !hasTag(v.w(j), ['p1p', 'f1p', 'c1p', 'o1p'], true)) continue;
      const out = convertVerb(v.w(j), ['p1p', 'f1p', 'c1p', 'o1p'], TO_3S, true);
      if (!out) continue;
      v.set(k, 'on');
      if (refl >= 0) objectPronoun(v, refl, 'se');
      v.set(j, out);
      if (refl >= 0 && v.link(refl) === ' ' && startsVowel(v.w(refl + 1))) { v.set(refl, 's'); v.setLink(refl, "'"); }
    }
    return v.text();
  });
}

export function onToNous(s) {
  return guarded(s, (text) => {
    const v = view(text);
    for (let k = 0; k < v.n; k++) {
      if (v.lw(k) !== 'on' || v.link(k - 1) === '-') continue;
      let refl = -1;
      const j = verbAfter(v, k, (c) => { if (['se', 's'].includes(v.lw(c))) refl = c; });
      if (j < 0) continue;
      const out = convertVerb(v.w(j), ['p3s', 'f3s', 'c3s', 'o3s'], TO_1P, false);
      if (!out) continue;
      v.set(k, 'nous');
      if (refl >= 0) { if (v.lw(refl) === 's') v.setLink(refl, ' '); v.set(refl, 'nous'); }
      v.set(j, out);
    }
    return v.text();
  });
}

/** 'vous', 'tu', 'mixed' or null. */
export function registerOf(fr) {
  const s = ` ${String(fr).toLowerCase().replace(/\{[^{}]*\}/g, '').replace(/rendez-vous/g, 'rdv').replace(/[’']/g, "' ").replace(/[^\p{L}' -]+/gu, ' ')} `;
  const vous = /[ -](vous|votre|vos|vôtre)(?= )/.test(s);
  const tu = /[ -](tu|te|toi|ton|ta|tes|tien|tienne)(?= )|[ -]t' /.test(s);
  if (vous && tu) return 'mixed';
  return vous ? 'vous' : tu ? 'tu' : null;
}

// ── Agreement fixes ─────────────────────────────────────────────
const DET = {
  la: ['f', 's'], une: ['f', 's'], cette: ['f', 's'], ma: ['f', 's'], ta: ['f', 's'], sa: ['f', 's'],
  le: ['m', 's'], un: ['m', 's'], ce: ['m', 's'], cet: ['m', 's'], mon: ['m?', 's'], ton: ['m?', 's'], son: ['m?', 's'],
  l: ['?', 's'], notre: ['?', 's'], votre: ['?', 's'], leur: ['?', 's'],
  les: ['?', 'p'], des: ['?', 'p'], ces: ['?', 'p'], mes: ['?', 'p'], tes: ['?', 'p'], ses: ['?', 'p'],
  nos: ['?', 'p'], vos: ['?', 'p'], leurs: ['?', 'p'], toutes: ['f', 'p'], tous: ['m', 'p'],
};
const PRE_ADJ = new Set(list('nouveau nouvel nouvelle nouveaux nouvelles petit petite petits petites grand grande grands grandes bon bonne bons bonnes premier première premiers premières dernier dernière derniers dernières prochain prochaine prochains prochaines seul seule seuls seules même mêmes autre autres beau bel belle beaux belles vieux vieil vieille jeune jeunes gros grosse meilleur meilleure meilleurs meilleures les la le'));
const COPULA = new Set(list('est sont était étaient sera seront serait seraient soit soient reste restent devient deviennent semble semblent paraît demeure'));
const PLURAL_VERBS = new Set(list('sont étaient seront seraient soient restent deviennent semblent ont avaient auront auraient vont doivent peuvent devraient pourraient risquent allaient'));
const HAVE = new Set(list('a ont avait avaient aura auront aurait auraient'));
const MODAL = new Set(list('va vont doit doivent peut peuvent devrait devraient pourrait pourraient risque risquent semble semblent allait allaient'));
const ADV = new Set(list('très bien déjà encore toujours souvent vraiment complètement entièrement parfaitement malheureusement finalement enfin aussi également tout totalement trop si tellement assez plutôt presque désormais maintenant officiellement définitivement correctement automatiquement immédiatement récemment hier pas plus jamais'));
const NOT_PP = new Set(list('été côté thé café bébé santé société qualité quantité liberté activité réalité clé pâté comité traité député musée lycée idée année journée soirée entrée arrivée'));
const ADJ_FORMS = {
  complet: ['complet', 'complète', 'complets', 'complètes'], prêt: ['prêt', 'prête', 'prêts', 'prêtes'],
  plein: ['plein', 'pleine', 'pleins', 'pleines'], cher: ['cher', 'chère', 'chers', 'chères'],
  heureux: ['heureux', 'heureuse', 'heureux', 'heureuses'], nouveau: ['nouveau', 'nouvelle', 'nouveaux', 'nouvelles'],
  ouvert: ['ouvert', 'ouverte', 'ouverts', 'ouvertes'], fermé: ['fermé', 'fermée', 'fermés', 'fermées'],
  gratuit: ['gratuit', 'gratuite', 'gratuits', 'gratuites'], inclus: ['inclus', 'incluse', 'inclus', 'incluses'],
  compris: ['compris', 'comprise', 'compris', 'comprises'], épuisé: ['épuisé', 'épuisée', 'épuisés', 'épuisées'],
  content: ['content', 'contente', 'contents', 'contentes'], satisfait: ['satisfait', 'satisfaite', 'satisfaits', 'satisfaites'],
  mort: ['mort', 'morte', 'morts', 'mortes'], endormi: ['endormi', 'endormie', 'endormis', 'endormies'],
  cassé: ['cassé', 'cassée', 'cassés', 'cassées'], vide: ['vide', 'vide', 'vides', 'vides'],
};
const ADJ_INDEX = new Map();
for (const [base, forms] of Object.entries(ADJ_FORMS)) for (const f of forms) ADJ_INDEX.set(f, base);

function ppBase(w) {
  if (ADJ_INDEX.has(w)) return { base: ADJ_INDEX.get(w), kind: 'map' };
  if (NOT_PP.has(w) || NOT_PP.has(w.replace(/e?s?$/, ''))) return null;
  const m = w.match(/^(.+é)(e?s?)$/);
  if (m) return { base: m[1], kind: 'e' };
  for (const suf of ['es', 'e', 's', '']) {
    if (!w.endsWith(suf)) continue;
    const b = suf ? w.slice(0, -suf.length) : w;
    if (PARTICIPLES.has(b)) return { base: b, kind: b.endsWith('s') ? 's' : 'e' };
  }
  return null;
}

function agreed(w, g, n) {
  const info = ppBase(w);
  if (!info) return null;
  const fem = g === 'f';
  const pl = n === 'p';
  if (info.kind === 'map') return ADJ_FORMS[info.base][(fem ? 1 : 0) + (pl ? 2 : 0)];
  if (info.kind === 's') return info.base + (fem ? 'e' : '') + (fem && pl ? 's' : '');
  return info.base + (fem ? 'e' : '') + (pl ? 's' : '');
}

function subjectOf(v, k) {
  let j = k - 1;
  while (j >= 0 && ['ne', 'n', 'se', 's', 'y', 'en'].includes(v.lw(j)) && v.same(j)) j--;
  if (j < 0 || !v.same(j)) return null;
  const pw = v.lw(j);
  if (pw === 'elle') return { g: 'f', n: 's', sure: true };
  if (pw === 'elles') return { g: 'f', n: 'p', sure: true };
  if (pw === 'ils') return { g: 'm', n: 'p', sure: true };
  if (pw === 'il') return { g: 'm', n: 's', sure: true };
  for (let d = j; d >= Math.max(0, j - 6); d--) {
    const det = v.lw(d);
    if (DET[det] && (v.start(d) || ['et', 'mais', 'car', 'donc', 'que', 'qu', 'quand', 'si', 'lorsque', 'comme', 'puis', 'parce'].includes(v.lw(d - 1)))) {
      let h = d + 1;
      while (h <= j && PRE_ADJ.has(v.lw(h)) && h < j) h++;
      for (let x = h + 1; x <= j; x++) if (['qui', 'que', 'qu', 'dont', 'où', 'et', 'ou'].includes(v.lw(x))) return null;
      const noun = v.lw(h);
      let [g, n] = DET[det];
      let sure = g === 'f' || g === 'm';
      if (g === 'm?') { g = startsVowel(noun) && isFeminine(noun) ? 'f' : 'm'; sure = true; }
      if (g === '?') { g = isFeminine(noun) ? 'f' : 'm'; sure = g === 'f'; }
      if (det === 'toutes' || det === 'tous') n = 'p';
      return { g, n, sure };
    }
    if (d > 0 && !v.same(d - 1)) break;
  }
  return null;
}

function fixAgreement(text) {
  const v = view(text);
  for (let k = 0; k < v.n; k++) {
    const w = v.lw(k);
    let start = k;
    let p = -1;
    if (COPULA.has(w)) p = k + 1;
    else if (HAVE.has(w) && v.lw(k + 1) === 'été' && v.same(k)) p = k + 2;
    else if (MODAL.has(w) && v.lw(k + 1) === 'être' && v.same(k)) p = k + 2;
    else continue;
    if (['ce', 'c', 'ça', 'cela', 'qui', 'on'].includes(v.lw(k - 1))) continue;
    if (['se', 's'].includes(v.lw(k - 1))) start = k - 1;
    while (p < v.n && ADV.has(v.lw(p)) && v.same(p - 1)) p++;
    if (p >= v.n || !v.same(p - 1)) continue;
    const subj = subjectOf(v, start);
    if (!subj) continue;
    if ((subj.n === 'p') !== PLURAL_VERBS.has(w)) continue; // « La plupart des gens sont partis »
    const pp = v.lw(p);
    // Reflexive verbs: only agree when nothing follows that could be a direct object.
    if (start !== k && !(p + 1 >= v.n || !v.same(p) || ['à', 'au', 'aux', 'en', 'pour', 'avec', 'dans', 'sur', 'hier', 'bien', 'très'].includes(v.lw(p + 1)))) continue;
    const out = agreed(pp, subj.g, subj.n);
    if (!out || out === pp) continue;
    // When the subject's gender is only a guess, never remove a feminine ending.
    if (!subj.sure && subj.g === 'm' && /e(s)?$/.test(pp) && !/e(s)?$/.test(out)) continue;
    v.set(p, out);
  }
  return v.text();
}

// ── First person: « Je suis désolée » → « Je suis désolé{e} » (the gender setting decides) ──
const ADJ_PAIRS = {
  heureux: 'heureuse', sérieux: 'sérieuse', curieux: 'curieuse', nerveux: 'nerveuse', amoureux: 'amoureuse',
  jaloux: 'jalouse', malheureux: 'malheureuse', anxieux: 'anxieuse', fier: 'fière', inquiet: 'inquiète',
  actif: 'active', sportif: 'sportive', attentif: 'attentive', naïf: 'naïve', premier: 'première', dernier: 'dernière',
  gentil: 'gentille', bon: 'bonne', ancien: 'ancienne', reconnaissant: 'reconnaissante', épuisé: 'épuisée',
  sûr: 'sûre', ravi: 'ravie', déçu: 'déçue', perdu: 'perdue', confus: 'confuse', surpris: 'surprise', assis: 'assise',
  pris: 'prise', né: 'née', mort: 'morte', prêt: 'prête', content: 'contente', certain: 'certaine', seul: 'seule',
  absent: 'absente', présent: 'présente', prudent: 'prudente', impatient: 'impatiente', patient: 'patiente',
  convaincu: 'convaincue', venu: 'venue', revenu: 'revenue', parti: 'partie', sorti: 'sortie', reparti: 'repartie',
  endormi: 'endormie', ému: 'émue', intéressant: 'intéressante', motivé: 'motivée', désolé: 'désolée', navré: 'navrée',
};
const FEM_TO_MASC = new Map(Object.entries(ADJ_PAIRS).map(([m, f]) => [f, m]));
const FIRST_VERBS = new Set(list('suis serai serais étais reste resterai deviens sens sentais trouve'));

function genderMark(word) {
  const lw = word.toLowerCase();
  const masc = FEM_TO_MASC.get(lw) || (ADJ_PAIRS[lw] ? lw : null);
  if (masc) {
    const fem = ADJ_PAIRS[masc];
    return fem === `${masc}e` ? `${masc}{e}` : `{${masc}|${fem}}`;
  }
  if (/é$/.test(lw)) return `${lw}{e}`;
  if (/ée$/.test(lw)) return `${lw.slice(0, -1)}{e}`;
  if (PARTICIPLES.has(lw) && /[iu]$/.test(lw)) return `${lw}{e}`;
  if (/[iu]e$/.test(lw) && PARTICIPLES.has(lw.slice(0, -1))) return `${lw.slice(0, -1)}{e}`;
  return null;
}

function markFirstPerson(text) {
  return guarded(text, (t) => {
    const v = view(t);
    for (let k = 0; k < v.n; k++) {
      if (!['je', 'j'].includes(v.lw(k))) continue;
      let j = k + 1;
      if (!v.same(k)) continue;
      while (j < v.n && ['ne', 'n', 'me', 'm'].includes(v.lw(j)) && v.same(j - 1)) j++;
      let ok = FIRST_VERBS.has(v.lw(j));
      if (!ok && v.lw(j) === 'ai' && v.lw(j + 1) === 'été') { ok = true; j++; }
      if (!ok || !v.same(j)) continue;
      let p = j + 1;
      while (p < v.n && v.same(p - 1)) {
        while (p < v.n && ADV.has(v.lw(p)) && v.same(p - 1)) p++;
        if (p >= v.n || !v.same(p - 1)) break;
        const mark = genderMark(v.w(p));
        if (!mark) break;
        v.set(p, mark);
        if (v.lw(p + 1) === 'et' && v.same(p)) p += 2; else break;
      }
    }
    return v.text();
  });
}

// ── Model slips seen in testing, fixed with the English sentence as a guide ──
const LEXICAL = [
  // "moved to Thursday" is « déplacée », not « reportée » (postponed)
  [/\b(?:moved?|moving)\b[^.?!]*\bto\b/i, 'report(?:é|ée|és|ées|er)', (w) => w.replace(/^report/i, 'déplac')],
  [/\b(?:help(?:ing)? (?:me|us|you|him|her|them) move|mov(?:e|es|ed|ing) (?:house|out|in|flats?|apartments?)|(?:we|i|they)(?:'re| are|'m| am) moving)\b/i, 'bouger|déplacer', () => 'déménager'],
  [/\btables?\b/i, '(?:le|un|du|au|ce) tableau', (w) => ({ le: 'la', un: 'une', du: 'de la', au: 'à la', ce: 'cette' })[w.split(' ')[0].toLowerCase()] + ' table'],
  [/\breservations?\b/i, '(?:la|une|ma|ta|sa|votre|notre|leur|cette) réserve', (w) => w.replace(/réserve$/, 'réservation')],
  [/\blet'?s meet\b/i, 'rejoignons-nous', () => 'Retrouvons-nous'],
];

/**
 * Cleans up the model's French: agreement (« La réunion a été reportée »), first-person
 * gender markup, and a few word choices the small model gets wrong.
 */
export function fixFrench(fr, en = '') {
  let s = String(fr).replace(/’/g, "'").replace(/\s+([?!:;])/g, ' $1').replace(/([^\s])([?!;])/g, '$1 $2').trim();
  for (const [enRe, body, to] of LEXICAL) {
    if (enRe.test(en)) s = swap(s, body, (word) => matchCase(word, to(word)));
  }
  s = fixAgreement(s);
  s = markFirstPerson(s);
  return s;
}

// ── Questions ───────────────────────────────────────────────────
const PRONOUNS = 'tu|vous|il|elle|on|nous|ils|elles';
const WH = "à quelle heure|depuis quand|combien de temps|combien de [\\p{L}]+|combien|comment|pourquoi|quand|où|avec qui|à qui|pour qui|de quoi|à quoi|qu'est-ce que|qu'est-ce qu'|qu'est-ce qui|que|qu'|qui|quel(?:le)?s? [\\p{L}]+";
const CLIT_RE = "(?:(?:me|te|se|nous|vous|le|la|les|lui|leur|y|en)\\s+|[mtsl]')*";
const PRE_RE = "(?:(?:bonjour|salut|coucou|hé|hey|dis|dites|excusez-moi|pardon|alors|au fait|et|bon|sinon)(?:\\s+[\\p{L}]+)?\\s*,\\s*)";

/** Splits a one-clause question into parts, or returns null. */
export function parseQuestion(sentence) {
  const s = sentence.trim();
  if (!/\?$/.test(s)) return null;
  let body = s.replace(/\s*\?+$/, '');
  let pre = '';
  const pm = body.match(new RegExp(`^${PRE_RE}`, 'iu'));
  if (pm) { pre = pm[0]; body = body.slice(pre.length); }
  let wh = '';
  const wm = body.match(new RegExp(`^(${WH})(?=[\\s'-]|$)\\s*`, 'iu'));
  if (wm) { wh = wm[1]; body = body.slice(wm[0].length); }
  const lwh = wh.toLowerCase();
  if (/^qu'est-ce qu/.test(lwh)) {
    if (lwh === "qu'est-ce qui") return null;
    // « Qu'est-ce que tu veux ? » = est-ce que + what
    const m = body.match(new RegExp(`^(${PRONOUNS}|je|j')\\s*((?:ne\\s+|n')?)(${CLIT_RE})([\\p{L}]+)(.*)$`, 'iu'));
    if (!m) return null;
    return { pre, wh: 'que', form: 'esk', pro: m[1].toLowerCase(), neg: m[2], clitics: m[3], verb: m[4], rest: m[5], negTail: '' };
  }
  // est-ce que
  let m = body.match(new RegExp(`^est-ce qu(?:e\\s+|')(${PRONOUNS}|je|j')\\s*((?:ne\\s+|n')?)(${CLIT_RE})([\\p{L}]+)(.*)$`, 'iu'));
  if (m) {
    const { negTail, rest } = splitNegTail(m[5], m[3]);
    return { pre, wh, form: 'esk', pro: normPro(m[1]), neg: m[2], clitics: m[3], verb: m[4], negTail, rest };
  }
  // inversion with a pronoun subject
  m = body.match(new RegExp(`^((?:ne\\s+|n')?)(${CLIT_RE})([\\p{L}]+)(-t)?-(${PRONOUNS}|je)(?![\\p{L}])(.*)$`, 'iu'));
  if (m) {
    const { negTail, rest } = splitNegTail(m[6], m[1]);
    return { pre, wh, form: 'inv', pro: m[5].toLowerCase(), neg: m[1], clitics: m[2], verb: m[3], negTail, rest };
  }
  // intonation: subject pronoun first
  m = body.match(new RegExp(`^(${PRONOUNS}|je|j')\\s*((?:ne\\s+|n')?)(${CLIT_RE})([\\p{L}]+)(.*)$`, 'iu'));
  if (m && hasTag(m[4], [...PLURAL2, ...SINGULAR2, 'p3s', 'p1p', 'f3s', 'c3s', 'o3s'], true)) {
    let { negTail, rest } = splitNegTail(m[5], m[2]);
    let w = wh;
    // « Tu fais quoi ce soir ? », « Tu pars quand ? »: the question word comes last in speech
    if (!w) {
      const inner = rest.match(/^\s+(quoi|où|quand|comment|combien)(?=[\s,]|$)(.*)$/iu) || rest.match(/^(.*?)\s+(quoi|où|quand|comment|combien)\s*$/iu);
      if (inner) {
        const first = /^\s/.test(inner[0]) && /^(quoi|où|quand|comment|combien)$/i.test(inner[1]);
        const word = (first ? inner[1] : inner[2]).toLowerCase();
        w = word === 'quoi' ? 'que' : word;
        rest = first ? inner[2] : inner[1];
      }
    }
    return { pre, wh: w, form: 'int', pro: normPro(m[1]), neg: m[2], clitics: m[3], verb: m[4], negTail, rest };
  }
  // noun subject with a pronoun echo: « Le petit-déjeuner est-il inclus ? »
  m = body.match(/^(.+?)\s+([\p{L}]+)(-t)?-(il|elle|ils|elles)(?![\p{L}])(.*)$/iu);
  if (m && !wh) return { pre, wh, form: 'noun', subject: m[1], verb: m[2], rest: m[5], pro: m[4].toLowerCase() };
  if (wh) return { pre, wh, form: 'other', rest: ` ${body}`.replace(/\s+$/, '') };
  return { pre, wh: '', form: 'plain', rest: ` ${body}` };
}
const normPro = (p) => (p.toLowerCase() === "j'" ? 'je' : p.toLowerCase());
function splitNegTail(rest, neg) {
  if (!neg) return { negTail: '', rest };
  const m = rest.match(/^(\s+(?:pas|plus|jamais|rien|personne|guère))(.*)$/i);
  return m ? { negTail: m[1], rest: m[2] } : { negTail: '', rest };
}
const join = (...parts) => parts.join('').replace(/\s+/g, ' ').replace(/ ([,.])/g, '$1').trim();
export const elide = (s) => s
  .replace(/(^|[^\p{L}-])(je|me|te|se|ce|de|que|ne|le|la)\s+(?=([\p{L}]+))/giu, (all, pre, w, next) => {
    if (!startsVowel(next)) return all;
    if (/^ce$/i.test(w) && !/^(est|était|étaient)$/i.test(next)) return all;
    return `${pre}${w.slice(0, -1)}'`;
  })
  .replace(/(^|[^\p{L}])(s)i (ils?)(?![\p{L}])/giu, "$1$2'$3");
const qMark = (s) => `${s.trim()} ?`;
const plainVerb = (q) => (q.pro === 'je' && /^puis$/i.test(q.verb) ? 'peux' : q.verb.toLowerCase());
const withPre = (q, body) => cap(q.pre ? q.pre + body : body);

function invertVerb(verb, pro) {
  const t = ['il', 'elle', 'on'].includes(pro) && /[ae]$/i.test(verb) ? '-t' : '';
  return `${verb}${t}-${pro}`;
}

/** « Pouvez-vous… ? » */
export function asInversion(q, { polite = false } = {}) {
  if (!q || !['inv', 'esk', 'int'].includes(q.form)) return null;
  let verb = q.verb.toLowerCase();
  if (q.pro === 'je') {
    if (verb !== 'peux' && verb !== 'puis') return null;
    verb = 'puis';
  }
  if (polite) verb = POLITE_COND[verb] || verb;
  const clit = q.clitics.toLowerCase();
  const neg = q.neg ? 'ne ' : '';
  const core = join(neg, clit, invertVerb(verb, q.pro), q.negTail, q.rest);
  return qMark(withPre(q, elide(join(q.wh ? `${q.wh.toLowerCase()} ` : '', core))));
}
const POLITE_COND = { pouvez: 'pourriez', voulez: 'voudriez', avez: 'auriez', êtes: 'seriez', savez: 'sauriez', connaissez: 'connaîtriez', acceptez: 'accepteriez', peux: 'pourrais', veux: 'voudrais', as: 'aurais', es: 'serais', sais: 'saurais' };

/** « Est-ce que vous pouvez… ? » */
export function asEstCeQue(q) {
  if (!q || !['inv', 'esk', 'int'].includes(q.form)) return null;
  const lwh = q.wh.toLowerCase();
  const wh = lwh ? `${lwh === 'que' || lwh === "qu'" ? "qu'est-ce" : `${lwh} est-ce`}` : 'est-ce';
  const core = join(`${q.pro} `, q.neg ? 'ne ' : '', q.clitics.toLowerCase(), plainVerb(q), q.negTail, q.rest);
  return qMark(withPre(q, elide(join(wh, ' que ', core))));
}

/** « Vous pouvez… ? » / « Tu fais quoi ? » */
export function asIntonation(q) {
  if (!q || !['inv', 'esk', 'int'].includes(q.form)) return null;
  const lwh = q.wh.toLowerCase();
  if (/^(quel|combien de )/.test(lwh)) return asEstCeQue(q);
  const word = !lwh ? '' : lwh === 'que' || lwh === "qu'" ? 'quoi' : lwh === 'pourquoi' ? '' : lwh;
  const lead = lwh === 'pourquoi' ? 'pourquoi ' : '';
  const rest = word ? placeWh(q.rest, word) : q.rest;
  const core = join(lead, `${q.pro} `, q.neg ? 'ne ' : '', q.clitics.toLowerCase(), plainVerb(q), q.negTail, rest);
  return qMark(withPre(q, elide(core)));
}

// Where the question word goes in « Tu fais quoi ce soir ? », « Tu habites où ? », « Tu as vu qui ? »
const TIME_WORDS = /^\s+(ce soir|ce matin|cet après-midi|ce week-end|demain|aujourd'hui|maintenant|samedi|dimanche|lundi|mardi|mercredi|jeudi|vendredi|la semaine prochaine|cette semaine|tout à l'heure|exactement|ensuite|après)(?![\p{L}])/iu;
function placeWh(rest, word) {
  const m = rest.match(/^(\s+[\p{L}]+)?(.*)$/u);
  let head = '';
  let tail = rest;
  const first = (m[1] || '').trim().toLowerCase();
  if (first && (PARTICIPLES.has(first) || /é(e?s?)$/.test(first))) { head = m[1]; tail = m[2]; }
  if (word === 'quoi' || TIME_WORDS.test(tail)) return `${head} ${word}${tail}`;
  return `${head}${tail} ${word}`;
}

/** « Où est la gare ? » → « La gare, c'est où ? »; « Quand part le train ? » → « Le train part quand ? » */
export function colloquialWh(q, { text = false } = {}) {
  if (!q || q.form !== 'other') return null;
  const lwh = q.wh.toLowerCase();
  if (!/^(où|quand|comment|combien|à quelle heure|combien de temps)$/.test(lwh)) return null;
  const NP = "(?:le|la|les|l'|ce|cet|cette|ces|mon|ma|mes|ton|ta|tes|son|sa|ses|notre|votre|leur|nos|vos|leurs)";
  let m = q.rest.match(new RegExp(`^\\s+est\\s+(${NP}\\s*.+)$`, 'iu'));
  if (m && lwh === 'où') return qMark(withPre(q, text ? `c'est où ${m[1]}` : `${m[1]}, c'est où`));
  m = q.rest.match(new RegExp(`^\\s+((?:se\\s+|s')?)([\\p{L}]+)\\s+(${NP}\\s*.+)$`, 'iu'));
  if (!m || !hasTag(m[2], ['p3s', 'f3s', 'c3s', 'o3s'], true)) return null;
  return qMark(withPre(q, elide(join(m[3], ' ', m[1], m[2], ` ${lwh}`))));
}

/** The question as a clause: « où est la gare », « si vous avez une chambre », « ce que tu veux ». */
export function indirect(q) {
  if (!q) return null;
  const lwh = q.wh.toLowerCase();
  if (q.form === 'other') return elide(join(lwh, q.rest));
  if (q.form === 'noun') return elide(join('si ', lowerFirst(q.subject), ' ', q.verb, q.rest));
  if (!['inv', 'esk', 'int'].includes(q.form)) return null;
  const lead = !lwh ? 'si ' : lwh === 'que' || lwh === "qu'" ? 'ce que ' : `${lwh} `;
  return elide(join(lead, `${q.pro} `, q.neg ? 'ne ' : '', q.clitics.toLowerCase(), plainVerb(q), q.negTail, q.rest));
}

// ── Requests ────────────────────────────────────────────────────
const IMP_CLITIC = { moi: 'me', toi: 'te', nous: 'nous', vous: 'vous', lui: 'lui', leur: 'leur', le: 'le', la: 'la', les: 'les', en: 'en', y: 'y' };
const CLITIC_ORDER = ['me', 'te', 'se', 'nous', 'vous', 'le', 'la', 'les', 'lui', 'leur', 'y', 'en'];

function cliticsBefore(list2, next) {
  const sorted = [...list2].sort((a, b) => CLITIC_ORDER.indexOf(a) - CLITIC_ORDER.indexOf(b));
  return elide(`${sorted.join(' ')} ${next}`).trim();
}

/** « Envoyez-moi le rapport » → « m'envoyer le rapport ». */
export function impToInfinitive(sentence) {
  const s = sentence.trim().replace(/[.!]+$/, '');
  let m = s.match(/^(?:ne\s+|n')((?:(?:me|te|nous|vous|le|la|les|lui|leur|y|en)\s+|[mtl]')*)([\p{L}]+)\s+(pas|plus|jamais)(.*)$/iu);
  if (m) {
    const inf = infinitiveOf(m[2], ['i2p', 'i2s', 'p2p', 'p2s']);
    if (!inf) return null;
    return elide(join('ne ', m[3].toLowerCase(), ' ', m[1].toLowerCase(), inf.inf, m[4]));
  }
  m = s.match(/^([\p{L}]+)((?:-(?:moi|toi|nous|vous|lui|leur|le|la|les|en|y))*)(?![\p{L}'])(.*)$/iu);
  if (!m) return null;
  const tags = m[2] ? ['i2p', 'i2s', 'p2p', 'p2s'] : ['i2p', 'i2s'];
  const inf = infinitiveOf(m[1], tags, !!m[2] || /ez$/i.test(m[1]));
  if (!inf || ['pouvoir', 'devoir', 'être', 'avoir'].includes(inf.inf)) return null;
  const clitics = m[2].split('-').filter(Boolean).map((c) => IMP_CLITIC[c.toLowerCase()]);
  return join(cliticsBefore(clitics, inf.inf), m[3]);
}

/** « m'envoyer le rapport » → « Envoie-moi le rapport » ('2s') or « Envoyez-moi le rapport » ('2p'). */
export function infToImperative(inf, person = '2s') {
  const s = inf.trim().replace(/[.!]+$/, '');
  const m = s.match(/^(ne pas\s+)?((?:(?:me|te|se|nous|vous|le|la|les|lui|leur|y|en)\s+|[mtsl]')*)([\p{L}]+)(.*)$/iu);
  if (!m) return null;
  const c = conj(m[3].toLowerCase());
  if (!c) return null;
  let imp = person === '2s' ? c.i2s : c.i2p;
  if (!imp) return null;
  const clit = (m[2].match(/(me|te|se|nous|vous|le|la|les|lui|leur|y|en)(?=\s|')|[mtsl](?=')/giu) || []).map((x) => ({ m: 'me', t: 'te', s: 'se', l: 'le' })[x.toLowerCase()] || x.toLowerCase());
  if (m[1]) {
    const before = clit.length ? cliticsBefore(clit, imp) : imp;
    return cap(elide(join('ne ', before, ' pas', m[4])));
  }
  const DIRECT = ['le', 'la', 'les'];
  const order = (x) => (DIRECT.includes(x) ? 0 : ['me', 'te', 'se', 'nous', 'vous', 'lui', 'leur'].includes(x) ? 1 : x === 'y' ? 2 : 3);
  const after = [...clit].sort((a, b) => order(a) - order(b)).map((x) => {
    if (x === 'me') return 'moi';
    if (x === 'te' || (x === 'se' && person === '2s')) return 'toi';
    if (x === 'se') return 'vous';
    return x;
  });
  if (after.length && ['en', 'y'].includes(after[0]) && person === '2s' && /[ea]$/.test(imp)) imp += 's';
  let tail = after.length ? `-${after.join('-')}` : '';
  tail = tail.replace(/-moi-en$/, "-m'en").replace(/-toi-en$/, "-t'en");
  return cap(join(imp, tail, m[4]));
}

/**
 * Finds a request in a French sentence. Returns { inf, neg } where inf is the
 * infinitive phrase (« m'envoyer le rapport d'ici vendredi »), or null.
 */
export function parseRequest(sentence) {
  const s = sentence.trim();
  let core = s.replace(/^s'il (?:vous|te) plaît,?\s*/i, '').replace(/,?\s*s'il (?:vous|te) plaît(?=\s*[.!?]*$)/i, '');
  const q = parseQuestion(core);
  if (q && !q.wh && !q.neg && ['vous', 'tu'].includes(q.pro) && ['inv', 'esk', 'int'].includes(q.form)) {
    const inf = infinitiveOf(q.verb, null, false);
    const rest = q.rest.trim();
    if (inf && inf.inf === 'pouvoir' && rest && looksInfinitive(rest)) return { inf: rest, neg: false };
    return null;
  }
  if (/\?\s*$/.test(core)) return null;
  core = core.replace(/[.!]+$/, '');
  let m = core.match(/^veuillez\s+(.+)$/i);
  if (m) return { inf: m[1], neg: /^ne pas/i.test(m[1]) };
  m = core.match(/^merci de\s+(.+)$|^merci d'(.+)$/i);
  if (m && looksInfinitive(m[1] || m[2])) return { inf: m[1] || m[2], neg: /^ne pas/i.test(m[1] || '') };
  m = core.match(/^je vous prie de (?:bien vouloir )?(.+)$|^je vous prie d'(.+)$/i);
  if (m) return { inf: m[1] || m[2], neg: /^ne pas/i.test(m[1] || '') };
  const first = core.match(/^(?:ne\s+|n')?(?:(?:me|te|nous|vous|le|la|les|lui|leur|y|en)\s+|[mtl]')*([\p{L}]+)/iu);
  if (!first) return null;
  const isNeg = /^(?:ne\s|n')/i.test(core);
  const shape = /^[\p{L}]+-(?:moi|toi|nous|vous|lui|leur|le|la|les|en|y)(?![\p{L}])/iu.test(core) || isNeg;
  if (!(hasTag(first[1], ['i2p', 'i2s']) && (shape || hasTag(first[1], ['i2p']) || /^[\p{L}]+\s/u.test(core)))) {
    if (!(shape && /ez$/i.test(first[1]))) return null;
  }
  if (SUBJECTS.has(first[1].toLowerCase())) return null;
  const inf = impToInfinitive(core);
  return inf ? { inf, neg: isNeg } : null;
}
function looksInfinitive(phrase) {
  const m = phrase.trim().match(/^(?:ne pas\s+)?(?:(?:me|te|se|nous|vous|le|la|les|lui|leur|y|en)\s+|[mtsl]')*([\p{L}]+)/iu);
  return !!m && (hasTag(m[1], ['inf']) || /(?:er|ir|re|oir)$/i.test(m[1]));
}

// ── Style ───────────────────────────────────────────────────────
const NUMBERS = { deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, onze: 11, douze: 12, quinze: 15, vingt: 20, trente: 30, quarante: 40, cinquante: 50, soixante: 60 };

/** Drops « ne » the way people speak and text: « je ne sais pas » → « je sais pas ». */
export function dropNe(s) {
  return guarded(s, (text) => {
    const v = view(text);
    for (let k = 0; k < v.n; k++) {
      if (!['ne', 'n'].includes(v.lw(k))) continue;
      let ok = false;
      for (let j = k + 1; j <= Math.min(v.n - 1, k + 4); j++) {
        if (['pas', 'plus', 'jamais', 'rien', 'personne'].includes(v.lw(j))) { ok = true; break; }
        if (!v.same(j - 1)) break;
      }
      if (!ok) continue;
      const wasCap = /^N/.test(v.w(k));
      v.set(k, '');
      v.setLink(k, '');
      if (wasCap && k + 1 < v.n) v.set(k + 1, cap(v.w(k + 1)));
    }
    return elide(v.text().replace(/ {2,}/g, ' ').replace(/^\s+/, ''));
  });
}

/** Texting style. 'light' = what most people write; 'short' = very casual. */
export function textStyle(s, level = 'light') {
  if (level === 'short') s = s.replace(/(^|[^\p{L}])(?:je suis )?(?:vraiment )?désolé(?:\{e\}|e)?(?![\p{L}])/giu, '$1dsl');
  return guarded(s, (text) => {
    let t = dropNe(text);
    t = t.replace(/s'il te plaît/gi, 'stp').replace(/s'il vous plaît/gi, 'svp');
    t = swap(t, 'beaucoup', 'bcp');
    t = swap(t, 'quelque chose', 'qqch');
    t = swap(t, "quelqu'un", 'qqn');
    t = swap(t, 'rendez-vous', 'rdv');
    t = swap(t, 'tu es', () => "t'es");
    t = swap(t, 'tu as', () => "t'as");
    t = swap(t, `(${Object.keys(NUMBERS).join('|')}) (minutes?|heures?|jours?|semaines?|mois|ans|euros|personnes|nuits)`, (w, num, unit) => `${NUMBERS[num.toLowerCase()]} ${/^minute/i.test(unit) ? 'min' : unit}`);
    t = t.replace(/(\d+) minutes?/g, '$1 min');
    if (level === 'short') {
      t = swap(t, 'je ne sais pas|je sais pas', 'jsp');
      t = swap(t, 'pourquoi', 'pk');
      t = swap(t, 'quand', 'qd');
      t = swap(t, 'toujours', 'tjrs');
      t = swap(t, 'réunion', 'réu');
      t = swap(t, 'libres?|disponibles?', 'dispo');
      t = swap(t, 'week-end', 'we');
      t = swap(t, 'téléphone', 'tel');
      t = swap(t, 'je suis', () => 'chuis');
      t = t.replace(/(^|[^\p{L}])il y a(?![\p{L}])/giu, (a, pre) => `${pre}${/^I/.test(a.trim()) ? 'Y' : 'y'} a`);
      t = swap(t, 'petit-déjeuner', 'petit-déj');
      t = swap(t, "d'accord", 'dac');
    }
    return t.replace(/\s*\.\s*$/, '').replace(/ {2,}/g, ' ').trim();
  });
}

/** Words that sound more formal: ça → cela, on → nous, content → ravi. */
export function formalWords(s) {
  let t = onToNous(s);
  t = swap(t, 'ça', 'cela');
  t = swap(t, 'super|génial', 'excellent');
  t = swap(t, 'boulot', 'travail');
  t = swap(t, 'truc', 'chose');
  t = swap(t, 'vraiment (désolé|navré|content|heureux|ravi|reconnaissant)', (w, adj) => `sincèrement ${adj}`);
  return t;
}

/** Words that sound more relaxed: cela → ça, nous → on. */
export function casualWords(s) {
  let t = nousToOn(s);
  t = swap(t, 'cela', 'ça');
  t = t.replace(/^Je te remercie (pour|de|d')/i, (a, p) => `Merci ${p}`);
  return t;
}

const STARTERS = new Set(list(`je j tu t vous nous il elle on ils elles le la les l un une des du ce c ça cela cette ces cet
  mon ma mes ton ta tes son sa ses notre nos votre vos leur leurs est-ce merci désolé désolée excusez excuse pardon où
  quand comment pourquoi qui que qu quel quelle quels quelles combien à au aux en dans pour avec sans si s y n ne pas
  juste bien très tout toute tous toutes petite petit dis dites veuillez serait-il voici voilà bonne bon joyeux
  félicitations bienvenue attention franchement au fait pour info sinon alors bref enfin désormais dsl stp svp bcp
  encore mille trop vraiment surtout oublie oubliez rappelle rappelez aucun aucune tkt dac nan non oui ouais ok top
  parfait entendu carrément grave évidemment volontiers enchanté enchantée ravi ravie content contente entre allez
  courage régale dors fais nickel certainement absolument naturellement malheureusement exactement clairement perso
  jsp chais cv tranquille super génial sachez soyez nous avons j'espère espère réunion rendez-vous livraison paiement
  rien personne plus toujours jamais demain aujourd'hui hier ici là maintenant déjà bientôt après avant excellent
  excellente belle beau magnifique dommage pareil presque moins autant assez peut-être sûrement heureusement bravo
  quel quelle quels quelles`));

/** Lower-cases the first letter when the sentence goes after « Bonjour, », « Au fait, »…; keeps names. */
export function lowerStart(s) {
  const m = String(s).match(/^([^\p{L}]*)(\p{L}+)/u);
  if (!m) return s;
  const w = m[2];
  if (w.length > 1 && w === w.toUpperCase()) return s; // acronym
  const lw = w.toLowerCase();
  if (!STARTERS.has(lw) && !FORMS.has(lw) && !FEM_NOUNS.has(lw)) return s;
  return lowerFirst(s);
}

// Words after which a verb form is really a noun: « bon voyage », « la porte », « ma commande ».
const NOUN_AFTER = new Set(list(`le la les l un une des du de d mon ma mes ton ta tes son sa ses notre nos votre vos leur
  leurs ce cet cette ces bon bonne bons bonnes joyeux joyeuse excellent excellente beau belle bel quel quelle quels quelles`));
const COMMON_VERBS = new Set(list('ai vais sont ont font vont suis sommes êtes avons avez faut pleut'));
/** True when the sentence has a conjugated verb, so it can follow « Je vous signale que… ». */
export function hasVerb(s) {
  const words = String(s).toLowerCase().replace(/[’']/g, ' ').match(/[\p{L}-]+/gu) || [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    if (i > 0 && NOUN_AFTER.has(words[i - 1])) continue;
    if (COMMON_VERBS.has(w)) return true;
    if (FORMS.get(w)?.some((f) => f.tag !== 'inf')) return true;
    // « ils parlent »: third person plural of -er verbs
    if (w.length > 4 && w.endsWith('ent') && FORMS.get(w.slice(0, -2))?.some((f) => f.tag === 'p3s')) return true;
  }
  return false;
}

export const _internals = { conj, to2s, to2p, FORMS, isFeminine, agreed, guess };
