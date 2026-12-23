// Short fixed phrases ("Pas de problème.", "No worries!", "À demain !") with hand-written
// versions for the five contexts. The general rules in variants.js and english.js are made
// for full sentences, so these phrases are looked up here first.
//
// How to add one: copy an F(...) block. The pattern is matched against the phrase in lower
// case, without final punctuation or emoji; a question ends with " ?". Use {1} for the part
// the pattern captures. Each context line is "French or English :: tip"; the first line of a
// context is shown first, so keep the five first lines different.

const KEYS = ['formal', 'email', 'everyday', 'friendly', 'text'];

function block(text) {
  const v = Object.fromEntries(KEYS.map((k) => [k, []]));
  let ctx = null;
  for (const raw of text.split('\n')) {
    let line = raw.trim();
    if (!line) continue;
    const m = line.match(/^(formal|email|everyday|friendly|text)\s+(.*)$/);
    if (m) { ctx = m[1]; line = m[2]; }
    if (!ctx) continue;
    const [t, tip = ''] = line.split(' :: ');
    v[ctx].push({ text: t.trim(), tip: tip.trim() });
  }
  return v;
}
const F = (re, text) => ({ re, v: block(text) });

/** The phrase as the patterns see it. */
export function normPhrase(s) {
  const raw = String(s).trim();
  const q = /\?\s*\p{Extended_Pictographic}*\s*$/u.test(raw);
  const n = raw.toLowerCase()
    .replace(/\{([^{}|]*)\|[^{}]*\}/g, '$1').replace(/\{[^{}]*\}/g, '')
    .replace(/[’‘`´]/g, "'")
    .replace(/[\p{Extended_Pictographic}\u200d\ufe0f]/gu, '')
    .replace(/[.!?…,;:«»"]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return q ? `${n} ?` : n;
}

const DAYS = /\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/g;
function fill(v, m, lang) {
  const part = (m[1] || '').trim();
  const value = lang === 'en' ? part.replace(DAYS, (d) => d[0].toUpperCase() + d.slice(1)) : part;
  // French keeps its space before ! and ?; English loses the one an empty {1} leaves.
  const tight = lang === 'en' ? /\s+([,.!?])/g : /\s+([,.])/g;
  const sub = (t) => {
    const out = t.replace(/\{1\}/g, value).replace(/\s{2,}/g, ' ').replace(tight, '$1').trim();
    return t.startsWith('{1}') ? out.charAt(0).toUpperCase() + out.slice(1) : out;
  };
  return Object.fromEntries(KEYS.map((k) => [k, v[k].map((x) => ({ text: sub(x.text), tip: sub(x.tip), framed: false }))]));
}

function find(table, sentence, lang) {
  const n = normPhrase(sentence);
  if (!n || n.length > 60) return null;
  for (const f of table) {
    const m = n.match(f.re);
    if (m) return fill(f.v, m, lang);
  }
  return null;
}

// ── French ───────────────────────────────────────────────────────
const FR = [
  F(/^(?:pas de (?:problème|souci|soucis)|aucun (?:problème|souci)|(?:il )?n'y a pas de (?:problème|souci)|y a pas de (?:problème|souci)|ça ne pose (?:aucun|pas de) problème)$/, `
    formal   Cela ne pose aucun problème. :: Polished and calm, spoken or written.
             Ce n'est rien, je vous assure. :: Reassuring a client, a guest or someone older.
    email    Aucun problème. :: Short and professional, e.g. replying to a request.
             Aucun souci. :: Same meaning, a little warmer.
    everyday Pas de problème. :: Natural with anyone.
             Pas de souci. :: Very common, a little more relaxed.
    friendly T'inquiète, pas de souci ! :: Very common with friends.
             Y a pas de souci ! :: Spoken: « y a » = il y a.
    text     Pas de souci 👍 :: A quick reply by text.
             Tkt, pas de souci :: « Tkt » = t'inquiète.
  `),
  F(/^(?:d'accord|ok|okay|ok d'accord|d'accord ok|entendu|c'est d'accord|ça marche|ça me va|ça me convient)$/, `
    formal   Très bien. :: Formal agreement, e.g. with a client or an official.
             C'est entendu. :: Confirming formally: “understood, agreed”.
    email    C'est noté, merci. :: Acknowledging a message at work.
             Cela me convient. :: Agreeing to a proposal or a date.
    everyday D'accord. :: Neutral, with anyone.
             Entendu. :: A little more formal, still natural.
    friendly Ça marche ! :: Relaxed yes to a friend.
             OK, ça me va ! :: Agreeing to a plan.
    text     Ok 👍 :: The quickest reply.
             Dac ! :: « Dac » = d'accord, very casual.
  `),
  F(/^(?:parfait|c'est parfait|super|génial|top)$/, `
    formal   C'est parfait, je vous remercie. :: Thanking someone formally for what they did.
    email    Parfait, merci. :: Short reply at work.
    everyday Parfait ! :: With anyone.
    friendly Top ! :: « Top » = great, very common.
             Nickel ! :: « Nickel » = perfect, spoken.
    text     Parfait 👌 :: Texting.
             Top 👍 :: Texting.
  `),
  F(/^à (demain|bientôt|plus tard|tout à l'heure|tout de suite|ce soir|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|la semaine prochaine|la prochaine)$/, `
    formal   Au revoir, et à {1}. :: Polite goodbye to a client or someone older.
             Je vous dis à {1}. :: Courteous goodbye, spoken or written.
    email    Bonne journée, et à {1} ! :: Friendly close to a work email.
             À {1}, :: Short sign-off before your name.
    everyday À {1} ! :: With anyone.
             Au revoir, à {1} ! :: Leaving a shop, an office or a neighbour.
    friendly Allez, à {1} ! :: Leaving friends: « allez » = right then.
             À {1}, bisous ! :: Close friends and family.
    text     À {1} 👋 :: Texting.
             À {1} 😘 :: Texting someone close.
  `),
  F(/^(?:à plus|a plus|à \+|à\+|a\+|ciao|tchao|bye)$/, `
    formal   Au revoir, à bientôt. :: The formal way to say it.
    email    À bientôt, :: Short sign-off before your name.
    everyday À plus tard ! :: With anyone.
    friendly À plus ! :: Casual “see ya”.
             Ciao ! :: Used in French too.
    text     À+ 👋 :: « À+ » = à plus.
             Bye ! :: Used in French texts.
  `),
  F(/^(?:au revoir|au revoir et bonne journée|au revoir et merci)$/, `
    formal   Au revoir, Madame / Monsieur. :: Leaving a shop or an office: say « Madame » or « Monsieur » to match the person.
             Je vous souhaite une bonne journée. :: Courteous goodbye.
    email    Bien cordialement, :: Closing a work email, before your name.
             Bonne journée, :: Friendly email close.
    everyday Au revoir ! :: With anyone.
             Au revoir, bonne journée ! :: Leaving a shop or a café.
    friendly Salut ! :: « Salut » also means bye.
             Allez, à plus ! :: Casual goodbye.
    text     Bye 👋 :: Used in French texts.
             À+ :: « À+ » = à plus.
  `),
  F(/^(?:bonjour|salut|coucou|hello|bonjour à (?:tous|toutes|vous)|salut à tous|coucou tout le monde)$/, `
    formal   Bonjour Madame / Monsieur. :: Say « Madame » or « Monsieur » to match the person.
             Bonjour à vous. :: Courteous greeting.
    email    Bonjour, j'espère que vous allez bien. :: Friendly opening line for a work email.
             Bonjour à tous, :: Writing to a team or to several people.
    everyday Bonjour ! :: Shops, neighbours, anyone you meet.
    friendly Salut ! :: Friends, family, people your age.
             Salut, ça va ? :: “Hi, how are you?” in one go.
    text     Coucou ! :: Warm and casual, for friends and family.
             Hello ! :: Used in French texts too.
  `),
  F(/^bonsoir(?: à (?:tous|vous))?$/, `
    formal   Bonsoir Madame / Monsieur. :: Evening greeting: match « Madame » or « Monsieur » to the person.
             Bonsoir à vous. :: Courteous.
    email    Bonsoir, :: An email sent in the evening.
    everyday Bonsoir ! :: From late afternoon on.
    friendly Salut ! :: Friends and family, any time of day.
    text     Coucou ! :: Texting friends and family.
  `),
  F(/^(?:bienvenue|soyez (?:le |la |les )?bienvenu(?:e|s|es)?)(?: à (?:vous|tous|toi))?$/, `
    formal   Bienvenue à vous. :: Welcoming a guest or a client.
             Nous sommes ravis de vous accueillir. :: Hosts, hotels and events.
    email    Bienvenue parmi nous ! :: Welcoming a new colleague.
             Bienvenue dans l'équipe ! :: Welcoming someone to the team.
    everyday Bienvenue ! :: With anyone.
             Soyez les bienvenus ! :: Welcoming several people.
    friendly Entre, fais comme chez toi ! :: Welcoming a friend at home.
             Trop content{e} de te voir ! :: Happy to see a friend arrive.
    text     Bienvenue !! 🎉 :: Texting, e.g. in a group chat.
             Bienvenue 😊 :: Texting.
  `),
  F(/^bonne nuit(?: à (?:vous|toi|tous))?$/, `
    formal   Je vous souhaite une bonne nuit. :: Formal and kind, e.g. to a host or a guest.
             Bonne soirée à vous. :: Leaving a dinner or an event.
    email    Bonne soirée, :: Closing an evening email.
    everyday Bonne nuit ! :: With anyone, at bedtime.
             Bonne nuit, à demain ! :: When you'll see them tomorrow.
    friendly Dors bien ! :: Friends and family.
             Fais de beaux rêves ! :: Partner, children, close family.
    text     Bonne nuit 😴 :: Last text of the evening.
             Bonne nuit, bisous 😘 :: Texting someone close.
  `),
  F(/^(?:je ne sais pas|je sais pas|aucune idée|je n'en sais rien|j'en sais rien|je n'en ai aucune idée)$/, `
    formal   Je l'ignore. :: Formal: “I don't know”.
             Je ne saurais vous dire. :: Very polite: “I couldn't tell you”.
    email    Je ne dispose pas de cette information. :: At work, when you don't have the answer.
             Je n'ai pas l'information pour le moment. :: “I don't have it yet.”
    everyday Je ne sais pas. :: Neutral, with anyone.
             Je ne sais pas trop. :: “I'm not really sure.”
    friendly Aucune idée ! :: With friends.
             Je sais pas, moi ! :: Spoken and relaxed.
    text     Jsp :: « Jsp » = je sais pas.
             Aucune idée 🤷 :: Texting.
  `),
  F(/^(?:je ne suis pas (?:sûr|sûre|sûr\(e\)|certain|certaine|certain\(e\))|je suis pas (?:sûr|sûre)|pas sûr|pas sûre|je ne sais pas trop)$/, `
    formal   Je n'en suis pas certain{e}. :: Meetings, clients, interviews.
             Je ne saurais l'affirmer. :: Very formal: “I couldn't say for sure”.
    email    Je n'en suis pas tout à fait sûr{e}. :: Cautious, in a work email.
             Je dois vérifier. :: “I need to check.”
    everyday Je ne suis pas sûr{e}. :: Neutral, with anyone.
             Je n'en suis pas sûr{e}. :: “I'm not sure about that.”
    friendly Je sais pas trop. :: Spoken and relaxed.
             Pas sûr{e}, franchement. :: Honest and casual.
    text     Pas sûr{e} 🤔 :: Texting.
             Chais pas trop :: Very casual: « chais pas » = je sais pas.
  `),
  F(/^(?:je ne (?:pense|crois) pas|je (?:pense|crois) pas|je (?:pense|crois) que non|je ne (?:pense|crois) pas non)$/, `
    formal   Je ne le pense pas. :: Disagreeing politely with a client or an official.
             Je ne le crois pas. :: Formal and calm.
    email    Je ne pense pas que ce soit le cas. :: Polite correction in a work email.
             Il me semble que non. :: Cautious: “it seems not”.
    everyday Je ne pense pas. :: Neutral, with anyone.
             Je ne crois pas. :: Same meaning, also very common.
    friendly Je crois pas, non. :: Spoken, with friends.
             Bof, je pense pas. :: « Bof » shows doubt.
    text     Je pense pas 🤔 :: Texting.
             Pas sûr{e} :: Short and casual.
  `),
  F(/^(?:je (?:pense|crois) que oui|oui je (?:pense|crois)|je pense bien)$/, `
    formal   Je le pense, oui. :: Formal and polite.
             Je le crois. :: Calm and formal.
    email    Il me semble que oui. :: Cautious yes in a work email.
    everyday Je pense que oui. :: Neutral, with anyone.
             Je crois que oui. :: Same meaning, also very common.
    friendly Oui, je crois ! :: With friends.
    text     Je crois 👍 :: Texting.
             Je pense oui :: Casual texting.
  `),
  F(/^(?:bien sûr|bien entendu|évidemment|oui bien sûr|mais bien sûr|bien sûr que oui|naturellement)$/, `
    formal   Bien entendu. :: Courteous yes to a client or an official.
             Certainement. :: Formal and polite.
    email    Oui, bien sûr. :: Clear yes in a work email.
             Absolument. :: An enthusiastic yes.
    everyday Bien sûr. :: Natural with anyone.
             Bien sûr, pas de problème. :: Agreeing and reassuring.
    friendly Évidemment ! :: With friends: “obviously!”.
             Carrément ! :: Enthusiastic yes, very casual.
    text     Bien sûr 👍 :: Texting.
             Évidemment 😉 :: Texting, with a wink.
  `),
  F(/^(?:avec plaisir|volontiers|avec grand plaisir|ce sera avec plaisir)$/, `
    formal   Avec grand plaisir. :: Accepting an invitation or an offer formally.
             Ce sera avec plaisir. :: Courteous acceptance.
    email    Volontiers. :: Accepting at work: “gladly”.
             Avec plaisir, merci. :: Warm acceptance.
    everyday Avec plaisir ! :: With anyone.
    friendly Carrément ! :: Very casual: “absolutely!”.
             Grave ! :: Slang yes, with close friends.
    text     Avec plaisir 😊 :: Texting.
             Carrément 👍 :: Texting.
  `),
  F(/^(?:de rien|je vous en prie|je t'en prie|il n'y a pas de quoi|y a pas de quoi|pas de quoi)$/, `
    formal   Je vous en prie. :: The polite reply to « merci ».
             C'était un plaisir. :: Formal and warm: “it was a pleasure”.
    email    Avec plaisir. :: Replying to thanks at work.
             Je reste à votre disposition. :: Offering more help, at the end of an email.
    everyday De rien ! :: With anyone.
             Il n'y a pas de quoi. :: “Don't mention it.”
    friendly De rien, c'est normal ! :: « C'est normal » = of course, anytime.
             Pas de quoi ! :: Casual.
    text     De rien 😊 :: Texting.
             Pas de quoi 👍 :: Texting.
  `),
  F(/^(?:oui|ouais|oui oui)$/, `
    formal   Oui, tout à fait. :: Formal yes.
             Certainement. :: Courteous yes.
    email    Oui, c'est exact. :: Confirming at work: “yes, that's right”.
             Oui, je confirme. :: Confirming something.
    everyday Oui. :: With anyone.
    friendly Ouais ! :: Spoken « oui », with friends.
             Oui, oui ! :: Relaxed and friendly.
    text     Oui 👍 :: Texting.
             Ouep :: Very casual “yep”.
  `),
  F(/^(?:non|nan|non non)$/, `
    formal   Non, je regrette. :: Saying no politely.
             Je crains que non. :: Formal: “I'm afraid not”.
    email    Malheureusement, non. :: Saying no at work.
    everyday Non. :: With anyone.
             Non, désolé{e}. :: A softer no.
    friendly Bah non ! :: Spoken and relaxed.
             Non, pas du tout ! :: “Not at all!”
    text     Nan :: Casual “no”.
             Non 🙅 :: Texting.
  `),
  F(/^(?:non merci|non je vous remercie|non je te remercie|non ça ira merci|ça ira merci)$/, `
    formal   Non, je vous remercie. :: Declining politely.
             Ce ne sera pas nécessaire, je vous remercie. :: Formal refusal of an offer.
    email    Merci, mais ce ne sera pas nécessaire. :: Declining at work.
    everyday Non merci. :: With anyone, e.g. in a shop.
             Ça ira, merci. :: “I'll be fine, thanks.”
    friendly Non, ça va, merci ! :: With friends.
    text     Non merci 🙂 :: Texting.
             Nan merci :: Very casual.
  `),
  F(/^(?:félicitations|toutes mes félicitations|bravo|bravo à (?:toi|vous|tous|toutes|tout le monde|toute l'équipe)|félicitations à (?:toi|vous|tous|toutes|tout le monde|toute l'équipe))$/, `
    formal   Toutes mes félicitations. :: Cards, speeches, clients.
             Je vous adresse mes sincères félicitations. :: Formal letters.
    email    Félicitations pour cette belle réussite ! :: Replying to good news at work.
             Bravo pour ce beau travail ! :: Praising a colleague's work.
    everyday Félicitations ! :: With anyone.
             Bravo ! :: Praising someone in person.
    friendly Bravo, je suis trop {fier|fière} de toi ! :: Cheering a friend.
             Trop bien, félicitations ! :: Excited, with friends.
    text     Félicitations !! 🎉 :: Texting good news.
             Bravo 👏👏 :: Texting.
  `),
  F(/^(?:bon courage|courage)(?: à (?:toi|vous|tous))?$/, `
    formal   Je vous souhaite bon courage. :: Encouraging a client or someone older.
             Tous mes encouragements. :: Formal: “all my encouragement”.
    email    Bon courage pour la suite ! :: Encouraging a colleague.
    everyday Bon courage ! :: With anyone: “hang in there”.
    friendly Courage, tu vas y arriver ! :: Cheering a friend on.
             Allez, courage ! :: Relaxed encouragement.
    text     Bon courage 💪 :: Texting.
             Courage !! 💪 :: Texting someone close.
  `),
  F(/^bon appétit(?: à (?:toi|vous|tous))?$/, `
    formal   Je vous souhaite un bon appétit. :: At the table with guests or clients.
    email    Bon déjeuner ! :: Wishing a colleague a good lunch.
    everyday Bon appétit ! :: With anyone, before eating.
    friendly Régale-toi ! :: Friends and family: “enjoy!”.
             Bon app' ! :: Spoken short form.
    text     Bon appétit 😋 :: Texting.
  `),
  F(/^(?:ce n'est pas grave|c'est pas grave|pas grave|ce n'est rien|c'est rien|ne (?:t'inquiète|vous inquiétez) pas|t'inquiète(?: pas)?|ne t'en fais pas|ne vous en faites pas)$/, `
    formal   Ne vous inquiétez pas. :: Reassuring a client, a customer or someone older.
             Ce n'est rien, je vous assure. :: Kind and formal.
    email    Je vous rassure, ce n'est pas un problème. :: Reassuring in writing.
    everyday Ce n'est pas grave. :: When someone apologises: “it's no big deal”.
             Ne vous en faites pas. :: Reassuring someone you say « vous » to.
    friendly T'inquiète pas ! :: Very common with friends.
             C'est rien, t'inquiète ! :: Relaxed and kind.
    text     Tkt 😉 :: « Tkt » = t'inquiète.
             Pas grave 😊 :: Texting.
  `),
  F(/^(?:enchanté|enchantée|enchanté\(e\)|ravie? de vous rencontrer|ravie? de faire votre connaissance)$/, `
    formal   Enchanté{e}. :: Formal introductions.
             Ravi{e} de faire votre connaissance. :: Warm and polite.
    email    Ravi{e} d'avoir fait votre connaissance. :: Follow-up email after meeting someone.
    everyday Ravi{e} de vous rencontrer. :: Meeting someone new.
    friendly Content{e} de te rencontrer ! :: Relaxed, e.g. meeting a friend's friend.
    text     Ravi{e} de faire ta connaissance 😊 :: A text after meeting someone.
  `),
  F(/^(?:tu me manques|vous me manquez|tu me manques beaucoup|vous me manquez beaucoup|tu me manques trop)$/, `
    formal   Vous me manquez beaucoup. :: Formal « vous »: an older relative or a mentor.
             Votre présence me manque. :: In a letter: “I miss having you around”.
    email    Nos échanges me manquent. :: To a former colleague: “I miss our conversations”.
    everyday Tu me manques. :: Family and partners, calm and sincere.
             Tu me manques beaucoup. :: Stronger, still calm.
    friendly Tu me manques trop ! :: Friends and family, with feeling.
    text     Tu me manques ❤️ :: Texting someone close.
             Tu me manques !! :: Texting.
  `),
  F(/^(?:je t'aime|je vous aime|je t'aime fort|je t'aime beaucoup)$/, `
    formal   Je vous aime. :: With « vous »: rare, e.g. in old-fashioned letters.
    email    Je t'embrasse. :: To family by email: “love”, before your name.
    everyday Je t'aime. :: Partner and family.
    friendly Je t'aime fort ! :: Warm, to family and close friends.
    text     Je t'aime ❤️ :: Texting.
             Love you ❤️ :: English is common in French texts too.
  `),
  F(/^(?:(?:c'est une |quelle )?(?:bonne|excellente|super|très bonne|belle) idée)$/, `
    formal   C'est une excellente idée. :: Replying to a client or someone senior.
             Votre idée me paraît excellente. :: Formal praise for a proposal.
    email    C'est une excellente proposition. :: Replying to a proposal by email.
             Très bonne idée, merci. :: Short and positive at work.
    everyday C'est une bonne idée. :: With anyone.
             Bonne idée ! :: Quick and positive.
    friendly Trop bonne idée ! :: « Trop » = really, with friends.
             Grave, bonne idée ! :: « Grave » = totally, slang.
    text     Top idée 👍 :: Texting.
             Bonne idée !! :: Texting, enthusiastic.
  `),
  F(/^(?:je suis d'accord|je suis tout à fait d'accord|tout à fait|exactement|absolument|je suis d'accord avec (?:toi|vous))$/, `
    formal   Je suis tout à fait d'accord avec vous. :: Agreeing politely in a meeting.
             Je partage votre avis. :: Formal: “I share your view”.
    email    Je suis entièrement d'accord. :: Agreeing in a work email.
             Je rejoins votre point de vue. :: Formal agreement in writing.
    everyday Je suis d'accord. :: With anyone.
             Tout à fait. :: “Absolutely”, polite.
    friendly Carrément ! :: “Totally!” with friends.
             Grave ! :: Slang: “totally”.
    text     +1 :: Agreeing in a group chat.
             Clairement 👍 :: Texting.
  `),
  F(/^(?:pas du tout|absolument pas)$/, `
    formal   Pas du tout, je vous assure. :: Polite and firm.
    email    Absolument pas. :: A firm “not at all”.
    everyday Pas du tout. :: With anyone.
    friendly Mais non, pas du tout ! :: Reassuring a friend.
    text     Pas du tout 😅 :: Texting.
  `),
  F(/^(?:(?:mes|toutes mes|nos|toutes nos) (?:sincères |plus sincères )?condoléances|sincères condoléances|je vous présente mes (?:sincères )?condoléances|je suis (?:vraiment |sincèrement |tellement |profondément )?(?:désolé|désolée|navré|navrée) pour (?:votre|ta|ton) (?:perte|deuil))$/, `
    formal   Je vous présente mes sincères condoléances. :: Formal condolences, in a card or a letter.
             Veuillez accepter mes plus sincères condoléances. :: Very formal, in writing.
    email    Toutes mes condoléances. :: Condolences to a colleague or client.
             Je suis de tout cœur avec vous. :: Warm and kind: “my heart goes out to you”.
    everyday Mes condoléances. :: Short and sincere, with anyone.
             Je suis sincèrement désolé{e} pour votre perte. :: Kind and personal.
    friendly Je suis vraiment désolé{e}, je pense fort à toi. :: Comforting a friend.
             Je suis là si tu as besoin. :: “I'm here if you need me.”
    text     Je pense fort à toi ❤️ :: A short, caring text.
             Toutes mes pensées sont avec toi ❤️ :: Warm, by text.
  `),
  F(/^(?:bonne chance|bonne chance à (?:toi|vous|tous)|je te souhaite bonne chance|je vous souhaite bonne chance)$/, `
    formal   Je vous souhaite bonne chance. :: Polite wish to a colleague, client or someone older.
             Tous mes vœux de réussite. :: Formal, in writing: “every success”.
    email    Bonne chance pour la suite ! :: Friendly wish in a work email.
             Je vous souhaite plein de succès. :: Warm and professional.
    everyday Bonne chance ! :: With anyone.
    friendly Bonne chance, tu vas assurer ! :: Encouraging a friend: « assurer » = to nail it.
             Je croise les doigts pour toi ! :: “Fingers crossed for you!”
    text     Bonne chance 🍀 :: Texting.
             Je croise les doigts 🤞 :: A quick, warm text.
  `),
  F(/^(?:pas maintenant|pas tout de suite|pas pour le moment|pas pour l'instant)$/, `
    formal   Pas pour le moment, je suis désolé{e}. :: Turning something down politely.
    email    Ce n'est pas possible pour le moment. :: A clear “not now” at work.
             Pas dans l'immédiat, malheureusement. :: Polite and professional.
    everyday Pas maintenant. :: Plain and neutral.
             Pas tout de suite. :: “Not right away.”
    friendly Pas maintenant, plus tard ! :: Relaxed, with friends.
    text     Pas mtn :: Texting shorthand: « mtn » = maintenant.
             Plus tard 🙏 :: A quick “later” by text.
  `),
  F(/^(?:pas encore|toujours pas|non pas encore)$/, `
    formal   Pas encore, je vous prie de m'excuser. :: Polite, to a client or someone senior.
    email    Pas encore, je reviens vers vous dès que possible. :: “Not yet, I'll get back to you soon.”
    everyday Pas encore. :: Plain and neutral.
    friendly Pas encore, mais ça vient ! :: “Not yet, but it's coming!”
    text     Pas encore 🙈 :: Texting.
  `),
  F(/^(?:peut-être|peut-être plus tard|on verra|je verrai|je vais voir)$/, `
    formal   C'est possible, je vous tiendrai informé{e}. :: Polite and noncommittal.
    email    Je vous redirai. :: “I'll let you know.”
             Pourquoi pas, je reviens vers vous. :: Open, professional.
    everyday Peut-être. :: Plain and neutral.
             On verra. :: “We'll see.”
    friendly Peut-être, on verra ! :: Relaxed, with friends.
    text     Pê 🤔 :: Texting: « pê » = peut-être.
             On verra 😉 :: Light and casual.
  `),
  F(/^(?:moi aussi|moi de même|pareil pour moi|moi pareil|pareil)$/, `
    formal   Moi de même. :: Formal: “likewise”.
    email    C'est également mon cas. :: Professional: “the same goes for me”.
    everyday Moi aussi. :: Plain and natural.
    friendly Pareil pour moi ! :: Relaxed, with friends.
    text     Pareil 😄 :: Texting.
             Moi aussi !! :: Enthusiastic text.
  `),
  F(/^(?:moi non plus|moi pas non plus|pareil moi non plus)$/, `
    formal   Moi non plus, je l'avoue. :: Polite agreement.
    email    Ce n'est pas mon cas non plus. :: Professional.
    everyday Moi non plus. :: Plain and natural.
    friendly Moi non plus, franchement ! :: Relaxed, with friends.
    text     Moi non plus 😅 :: Texting.
  `),
  F(/^(?:pourquoi pas|oui pourquoi pas)$/, `
    formal   Pourquoi pas, c'est une possibilité. :: Polite and open.
    email    Cela me semble envisageable. :: Professional: “that sounds feasible”.
    everyday Pourquoi pas ? :: Plain and natural.
    friendly Ouais, pourquoi pas ! :: Relaxed, with friends.
    text     Pk pas 😄 :: Texting: « pk » = pourquoi.
  `),
  F(/^(?:j'arrive|j'arrive tout de suite|j'arrive bientôt|je suis en route|je suis en chemin|j'arrive dans (\d+ minutes?))$/, `
    formal   J'arrive dans un instant. :: Polite, to someone waiting for you.
    email    Je suis en route. :: A short update to a colleague.
    everyday J'arrive ! :: The usual “coming!”.
             Je suis en route. :: “I'm on my way.”
    friendly J'arrive, j'arrive ! :: Relaxed, with friends.
    text     J'arrive 🏃 :: Texting.
             En route ! :: A quick update by text.
  `),
  F(/^(?:un instant|un moment|une seconde|une minute|un instant s'il vous plaît|un moment s'il vous plaît|attendez|attends|attends une seconde)$/, `
    formal   Un instant, s'il vous plaît. :: Polite, on the phone or at a desk.
             Veuillez patienter un instant. :: Very formal.
    email    Je reviens vers vous dans un instant. :: “I'll get back to you shortly.”
    everyday Un instant ! :: Plain and natural.
             Une seconde ! :: Just as common.
    friendly Attends deux secondes ! :: Relaxed, with friends.
    text     2 sec ! :: Texting shorthand.
             Attends 2 min :: A quick text.
  `),
  F(/^(?:j'espère que (?:vous allez|tu vas) bien|j'espère que tout va bien|en espérant que (?:vous allez|tu vas) bien)$/, `
    formal   J'espère que vous vous portez bien. :: Formal and courteous: « se porter bien » = to be well.
    email    J'espère que vous allez bien. :: The classic opener of a work email.
             J'espère que tout va bien de votre côté. :: Warm opener for a contact you know.
    everyday J'espère que tout va bien pour vous. :: Kind and natural.
    friendly J'espère que tu vas bien ! :: Friends and family.
             J'espère que tout roule ! :: Casual: « tout roule » = all is going well.
    text     J'espère que tu vas bien 😊 :: Texting.
             Tout va bien ? :: A short check-in by text.
  `),
  F(/^(?:ça va|comment ça va|comment allez-vous|comment vas-tu|tu vas bien|vous allez bien|ça va bien|comment tu vas) \?$/, `
    formal   Comment allez-vous ? :: Polite: clients, older people.
             J'espère que vous allez bien. :: Formal, often in letters.
    email    J'espère que vous allez bien. :: The classic opener of a work email.
             Comment allez-vous depuis notre dernier échange ? :: Following up with a contact.
    everyday Vous allez bien ? :: Natural, with someone you say « vous » to.
             Comment ça va ? :: Neutral and common.
    friendly Ça va ? :: With friends.
             Comment tu vas ? :: Spoken and relaxed.
    text     Ça va ? 😊 :: Texting.
             Cv ? :: « Cv » = ça va, very casual.
  `),
  F(/^(?:ça va|ça va bien|je vais bien|très bien merci|ça va merci|je vais bien merci|bien merci|ça va très bien)$/, `
    formal   Je vais bien, je vous remercie. :: Formal reply to « Comment allez-vous ? ».
             Très bien, merci. Et vous ? :: Polite, asking back.
    email    Je vais bien, merci. :: Replying in an email.
    everyday Ça va bien, merci. :: With anyone.
             Très bien, merci ! :: Natural and polite.
    friendly Ça va, et toi ? :: With friends, asking back.
             Super bien ! :: Enthusiastic, with friends.
    text     Ça va et toi ? :: Texting.
             Tranquille 😎 :: Casual: “all good”.
  `),
];

// ── English ──────────────────────────────────────────────────────
const EN = [
  F(/^(?:hello|hi|hey|hiya|hello there|hi there|hey there|greetings|hello everyone|hi everyone|hi all|hey everyone)$/, `
    formal   Good morning. :: Formal greeting; “Good afternoon” after midday.
             Good afternoon. :: Formal greeting from midday to early evening.
    email    Hello, I hope you're well. :: A friendly opener for a work email.
             Hi all, :: Writing to a team.
    everyday Hello! :: With anyone: shops, neighbours, colleagues.
    friendly Hi! :: Friends, family, people your age.
             Hey, how's it going? :: Hi and how are you, in one go.
    text     Hey! :: Texting a friend.
             Hiya 👋 :: Very casual texting.
  `),
  F(/^good (morning|afternoon|evening)(?: everyone| all| to you)?$/, `
    formal   Good {1}. :: Formal greeting.
             Good {1} to you. :: Very courteous.
    email    Hello, :: The safe opener for a work email.
    everyday Hi, good {1}! :: With anyone.
    friendly Hey, good {1}! :: Friends and family.
    text     Hey 👋 :: Texting.
  `),
  F(/^(?:goodbye|good bye|bye|bye bye|bye now|farewell)$/, `
    formal   Goodbye. :: Leaving an office, a shop or a formal meeting.
             Thank you, goodbye. :: Ending a call or a visit politely.
    email    Best regards, :: The usual way to end a work email.
             Kind regards, :: A slightly more formal email closing.
    everyday Bye, have a nice day! :: Leaving a shop or a café.
             Bye for now! :: Relaxed and polite.
    friendly See you! :: Leaving friends.
             Take care! :: A warm goodbye.
    text     Bye 👋 :: Texting.
             Cya! :: Very casual: “see you”.
  `),
  F(/^see you(?: (soon|later|tomorrow|tonight|then|next week|on monday|on tuesday|on wednesday|on thursday|on friday|on saturday|on sunday|this weekend|around))?$/, `
    formal   I look forward to seeing you {1}. :: Formal: clients, people senior to you.
             Goodbye, and see you {1}. :: Polite goodbye.
    email    Looking forward to seeing you {1}. :: Friendly close to a work email.
    everyday See you {1}! :: With anyone.
    friendly Catch you {1}! :: Relaxed, with friends.
             See ya {1}! :: Very casual.
    text     C u {1}! :: Texting shorthand.
             See u {1} 👋 :: Texting.
  `),
  F(/^(?:talk to you|speak to you|speak with you) (later|soon|tomorrow)$/, `
    formal   I look forward to speaking with you {1}. :: Formal: clients, people senior to you.
    email    Speak to you {1}. :: Ending a work email or call.
    everyday Talk to you {1}! :: With anyone.
    friendly Catch you {1}! :: Relaxed, with friends.
    text     Ttyl 👋 :: « Ttyl » = talk to you later.
             Talk {1}! :: Texting.
  `),
  F(/^(?:no problem|no problem at all|not a problem|no worries|no prob|np|that's no problem|it's no problem|no trouble at all|it's no trouble)$/, `
    formal   Not at all. :: Polite reply to thanks or an apology.
             It's no trouble at all. :: Reassuring a client or a guest.
    email    No problem at all. :: Friendly and professional.
             Happy to help. :: Replying to thanks from a colleague.
    everyday No problem. :: Natural with anyone.
    friendly No worries! :: Very common with friends.
             Don't mention it! :: A warm reply to thanks.
    text     np! :: Texting shorthand for “no problem”.
             No prob 👍 :: Casual text.
  `),
  F(/^(?:you're welcome|you are welcome|you're very welcome|you're most welcome|my pleasure|it was my pleasure|it's my pleasure|don't mention it)$/, `
    formal   You're most welcome. :: Courteous reply to thanks.
             It was my pleasure. :: Formal and warm.
    email    You're very welcome. :: Replying to thanks in an email.
             Glad I could help. :: After helping a colleague.
    everyday You're welcome. :: The usual reply to “thank you”.
    friendly Anytime! :: With friends: happy to help again.
             No worries! :: Relaxed.
    text     Np 😊 :: Texting.
             Anytime 👍 :: Texting.
  `),
  F(/^(?:ok|okay|ok then|okay then|alright|all right|fine|sounds good|that works|agreed|k|kk|okey)$/, `
    formal   Very well. :: Formal agreement.
             Certainly. :: A courteous yes.
    email    Noted, thank you. :: Acknowledging a message at work.
             That works for me. :: Agreeing to a proposal or a date.
    everyday Okay. :: Neutral, with anyone.
             All right. :: Natural and polite.
    friendly Sure! :: An easy-going yes to a friend.
             Sounds good! :: Agreeing to a plan.
    text     Ok 👍 :: The quickest reply.
             Kk :: Very casual.
  `),
  F(/^(perfect|great|excellent|wonderful|brilliant|awesome|fantastic|super)$/, `
    formal   Excellent, thank you. :: Formal and appreciative.
    email    Perfect, thanks. :: Short reply at work.
    everyday {1}! :: With anyone.
    friendly Awesome! :: With friends.
             Brilliant! :: British, very common.
    text     Perfect 👌 :: Texting.
             Great 👍 :: Texting.
  `),
  F(/^(?:yes|yeah|yep|yup|yes indeed)$/, `
    formal   Yes, certainly. :: A formal yes.
             Yes, indeed. :: Formal, confirming.
    email    Yes, that's right. :: Confirming at work.
             Yes, I confirm. :: Confirming formally in writing.
    everyday Yes. :: With anyone.
    friendly Yeah! :: Spoken, with friends.
             Yep! :: A casual yes.
    text     Yep 👍 :: Texting.
             Ya :: Very casual.
  `),
  F(/^(?:of course|yes of course|sure|certainly|absolutely|definitely|naturally|yes sure|sure thing)$/, `
    formal   Certainly. :: A courteous yes to a client or an official.
             Of course, with pleasure. :: Agreeing graciously.
    email    Yes, of course. :: A clear yes in a work email.
             Absolutely. :: An enthusiastic yes.
    everyday Of course. :: Natural with anyone.
             Sure. :: Short and easy.
    friendly Sure thing! :: A relaxed yes to a friend.
             Yeah, of course! :: Spoken, with friends.
    text     Ofc 👍 :: « Ofc » = of course.
             Sure! :: Texting.
  `),
  F(/^(?:no|nope|nah)$/, `
    formal   No, I'm afraid not. :: Saying no politely.
    email    Unfortunately not. :: Saying no at work.
    everyday No. :: With anyone.
             No, sorry. :: A softer no.
    friendly Nope! :: Casual, with friends.
    text     Nah :: Very casual.
             No 🙅 :: Texting.
  `),
  F(/^(?:no thanks|no thank you|no thanks i'm good|i'm good thanks|no thank you very much)$/, `
    formal   No, thank you. :: Declining politely.
             That won't be necessary, thank you. :: Formal refusal of an offer.
    email    Thanks, but that won't be necessary. :: Declining at work.
    everyday No, thanks. :: With anyone, e.g. in a shop.
    friendly Nah, I'm good, thanks! :: With friends.
    text     No thx 🙂 :: Texting.
             I'm good, thx :: Texting.
  `),
  F(/^(?:not at all|not in the least|absolutely not)$/, `
    formal   Not in the slightest. :: Formal and firm.
    email    Not at all. :: Clear and polite in writing.
    everyday No, not at all. :: With anyone.
    friendly Nah, not at all! :: With friends.
    text     Nope, not at all :: Texting.
  `),
  F(/^(?:congratulations|congrats|well done|bravo|congratulations to you|many congratulations)$/, `
    formal   My warmest congratulations. :: Cards, speeches, clients.
             Please accept my congratulations. :: Formal letters.
    email    Congratulations on the great news! :: Replying to good news at work.
             Well done, great work! :: Praising a colleague's work.
    everyday Congratulations! :: With anyone.
             Well done! :: Praising someone in person.
    friendly Congrats! :: With friends.
             Way to go! :: Cheering a friend.
    text     Congrats!! 🎉 :: Texting good news.
             Woohoo, congrats! 🥳 :: Texting someone close.
  `),
  F(/^(?:good night|goodnight|night|nighty night)$/, `
    formal   Have a pleasant evening. :: Leaving a dinner or an event.
             Good night. :: Formal and polite.
    email    Have a good evening, :: Closing an evening email.
    everyday Good night! :: With anyone, at bedtime.
             Good night, see you tomorrow! :: When you'll see them tomorrow.
    friendly Sleep well! :: Friends and family.
             Sweet dreams! :: Partner, children, close family.
    text     Night! 😴 :: The last text of the evening.
             Gn 🌙 :: « Gn » = good night.
  `),
  F(/^(?:how are you|how are you doing|how's it going|how is it going|how are things|how do you do|are you well|are you okay|you okay|how have you been|how are you today) \?$/, `
    formal   How are you? :: Polite: clients, older people.
             I hope you are well. :: Formal, often in letters.
    email    I hope you're doing well. :: The classic email opener.
             I hope this email finds you well. :: A formal email opener.
    everyday How are you doing? :: Natural, with anyone.
    friendly How's it going? :: With friends.
             What's up? :: Very casual.
    text     How r u? :: Texting a friend.
             Sup? 😄 :: A very casual text.
  `),
  F(/^(?:(?:my|our) (?:sincere |deepest |heartfelt )?condolences|(?:sincere|deepest|heartfelt) condolences|i(?:'m| am) (?:so |very |truly |really |deeply )?sorry for your loss|sorry for your loss)$/, `
    formal   Please accept my deepest condolences. :: Formal condolences, in a card or a letter.
             I am deeply sorry for your loss. :: Formal and sincere.
    email    Please accept my sincere condolences. :: Condolences to a colleague or client.
             I was very sorry to hear of your loss. :: Kind and professional.
    everyday I'm so sorry for your loss. :: Sincere, with anyone.
             My condolences. :: Short and sincere.
    friendly I'm so sorry. I'm here if you need anything. :: Comforting a friend.
             I'm thinking of you. :: Warm and simple.
    text     So sorry for your loss ❤️ :: Condolences by text.
             Thinking of you ❤️ :: A short, caring text.
  `),
  F(/^(?:good luck|good luck to you|best of luck|i wish you good luck|i wish you luck|wish you luck)$/, `
    formal   I wish you the best of luck. :: Polite wish to a colleague, client or someone older.
             I wish you every success. :: Formal, in writing.
    email    Best of luck! :: A friendly wish in a work email.
             Wishing you every success. :: Warm and professional.
    everyday Good luck! :: With anyone.
    friendly Good luck, you've got this! :: Encouraging a friend.
             Fingers crossed for you! :: Warm, with friends.
    text     Good luck 🍀 :: Texting.
             Fingers crossed 🤞 :: A quick, warm text.
  `),
  F(/^(?:not now|not right now|not at the moment|not at this time)$/, `
    formal   Not at the moment, I'm afraid. :: Turning something down politely.
    email    That won't be possible at the moment. :: A clear “not now” at work.
             Not at this time, unfortunately. :: Polite and professional.
    everyday Not now. :: Plain and neutral.
             Not right now. :: Softer.
    friendly Not now, maybe later! :: Relaxed, with friends.
    text     Not now 🙏 :: Texting.
             Later! :: A quick text.
  `),
  F(/^(?:not yet|still not|no not yet|not quite yet)$/, `
    formal   Not yet, I'm afraid. :: Polite, to a client or someone senior.
    email    Not yet, I'll get back to you as soon as possible. :: Professional update.
    everyday Not yet. :: Plain and neutral.
    friendly Not yet, but it's coming! :: Relaxed, with friends.
    text     Not yet 🙈 :: Texting.
  `),
  F(/^(?:maybe|maybe later|perhaps|we'll see|i'll see|possibly)$/, `
    formal   Possibly, I will let you know. :: Polite and noncommittal.
    email    I'll let you know. :: Professional and open.
             Maybe, I'll get back to you. :: Open, professional.
    everyday Maybe. :: Plain and neutral.
             We'll see. :: Noncommittal.
    friendly Maybe, we'll see! :: Relaxed, with friends.
    text     Maybe 🤔 :: Texting.
             We'll see 😉 :: Light and casual.
  `),
  F(/^(?:me too|same here|same|likewise|me as well|so do i|so am i)$/, `
    formal   Likewise. :: Formal and brief.
    email    The same goes for me. :: Professional.
    everyday Me too. :: Plain and natural.
    friendly Same here! :: Relaxed, with friends.
    text     Same 😄 :: Texting.
             Me too!! :: Enthusiastic text.
  `),
  F(/^(?:me neither|me either|neither do i|nor do i|neither am i)$/, `
    formal   Neither do I, I must admit. :: Polite agreement.
    email    The same is true for me. :: Professional.
    everyday Me neither. :: Plain and natural.
    friendly Me neither, honestly! :: Relaxed, with friends.
    text     Me neither 😅 :: Texting.
  `),
  F(/^(?:why not|sure why not|yeah why not)$/, `
    formal   Why not, that is a possibility. :: Polite and open.
    email    That sounds feasible. :: Professional.
    everyday Why not? :: Plain and natural.
    friendly Yeah, why not! :: Relaxed, with friends.
    text     Y not 😄 :: Texting.
  `),
  F(/^(?:i'm coming|coming|on my way|i'm on my way|be right there|i'll be right there|omw)$/, `
    formal   I will be there shortly. :: Polite, to someone waiting for you.
    email    I'm on my way. :: A short update to a colleague.
    everyday Coming! :: The usual reply.
             On my way. :: Short update.
    friendly Coming, coming! :: Relaxed, with friends.
    text     Omw 🏃 :: Texting shorthand: “on my way”.
             Be right there! :: A quick text.
  `),
  F(/^(?:one moment|just a moment|one second|just a second|one minute|just a minute|hold on|wait a moment|wait a second|one moment please|just a moment please)$/, `
    formal   One moment, please. :: Polite, on the phone or at a desk.
             Please bear with me for a moment. :: Very formal.
    email    I'll get back to you shortly. :: Professional.
    everyday Just a moment! :: Plain and natural.
             One second! :: Just as common.
    friendly Hang on a sec! :: Relaxed, with friends.
    text     1 sec! :: Texting shorthand.
             Brb :: “Be right back”.
  `),
  F(/^(?:i hope you're well|i hope you are well|i hope you're doing well|i hope you are doing well|hope you're well|hope you're doing well|i hope all is well|i hope everything is well|i hope you're okay|i hope you are okay)$/, `
    formal   I hope you are well. :: Formal and courteous.
             I trust you are well. :: Very formal, mostly in letters.
    email    I hope you're doing well. :: The classic email opener.
             I hope this email finds you well. :: A formal email opener.
    everyday Hope you're well. :: Kind and natural.
    friendly Hope you're doing great! :: Friends and family.
             Hope all's good with you! :: Casual and warm.
    text     Hope ur good 😊 :: Texting.
             All good with u? :: A short check-in by text.
  `),
  F(/^(?:i'm fine|i am fine|i'm good|i'm well|i am well|fine thanks|fine thank you|i'm fine thanks|i'm fine thank you|very well thank you|good thanks|i'm doing well|very well thanks)$/, `
    formal   I am very well, thank you. :: Formal reply to “How are you?”.
             Very well, thank you. And you? :: Polite, asking back.
    email    I'm doing well, thank you. :: Replying in an email.
    everyday I'm fine, thanks. :: With anyone.
             Fine, thanks. And you? :: Natural, asking back.
    friendly I'm good, you? :: With friends, asking back.
             Doing great! :: Enthusiastic.
    text     All good, u? :: Texting.
             Good thx 😊 :: Texting.
  `),
  F(/^(?:nice to meet you|pleased to meet you|it's nice to meet you|it's a pleasure to meet you|glad to meet you|lovely to meet you|delighted to meet you|it is a pleasure to meet you)$/, `
    formal   Pleased to meet you. :: Formal introductions.
             It's a pleasure to meet you. :: Warm and polite.
    email    It was a pleasure meeting you. :: A follow-up email after a meeting.
    everyday Nice to meet you. :: Meeting someone new.
    friendly Great to meet you! :: Relaxed, with new friends.
    text     Nice meeting u! 😊 :: A text after meeting someone.
  `),
  F(/^(?:long time no see|it's been a long time|it's been ages|it's been a while)$/, `
    formal   It's been a long time. :: Meeting an acquaintance or a client again.
             What a pleasure to see you again. :: Warm and polite.
    email    It's been a while! :: Reconnecting with a contact.
    everyday Long time no see! :: With anyone you know.
    friendly It's been ages! :: With friends.
    text     Long time no see!! 😄 :: Texting.
             Been ages! :: Texting.
  `),
  F(/^(?:welcome|welcome everyone|welcome all|welcome aboard)$/, `
    formal   We are delighted to welcome you. :: Hosts, hotels and events.
             Welcome, please come in. :: Greeting a guest at the door.
    email    Welcome aboard! :: Welcoming a new colleague.
             A warm welcome to you. :: A formal welcome in writing.
    everyday Welcome! :: With anyone.
    friendly Come on in! :: Welcoming friends at home.
             So glad you're here! :: Happy to see a friend arrive.
    text     Welcome!! 🎉 :: Texting, e.g. in a group chat.
             Yay, welcome! 😊 :: Texting.
  `),
  F(/^(?:enjoy your meal|bon appetit|bon appétit|enjoy)$/, `
    formal   I hope you enjoy your meal. :: At the table with guests or clients.
    email    Enjoy your lunch! :: To a colleague going for lunch.
    everyday Enjoy your meal! :: With anyone, before eating.
    friendly Dig in! :: Relaxed, at the table with friends.
             Bon appétit! :: Used in English too.
    text     Enjoy! 😋 :: Texting.
  `),
  F(/^(?:take care|take care of yourself|look after yourself)$/, `
    formal   Take good care of yourself. :: Warm but formal.
    email    Take care, :: A warm email sign-off.
             All the best, :: A friendly sign-off.
    everyday Take care! :: With anyone.
    friendly Look after yourself! :: Warm, with friends and family.
    text     Take care ❤️ :: Texting someone close.
             Tc! :: « Tc » = take care.
  `),
  F(/^(?:don't worry|don't worry about it|do not worry|do not worry about it|never mind|it doesn't matter|it's nothing|it's not a big deal|it's okay|it's ok|it's fine|no big deal|it's not serious)$/, `
    formal   Please don't worry. :: Reassuring a client or someone older.
             There is no need to worry. :: Calm and formal.
    email    Rest assured, it's not a problem. :: Reassuring in writing.
             No need to worry about it. :: Friendly and professional.
    everyday Don't worry about it. :: With anyone.
             It doesn't matter. :: When someone apologises.
    friendly No worries! :: Very common with friends.
             Don't sweat it! :: Very relaxed.
    text     All good 😊 :: Texting.
             Nvm :: « Nvm » = never mind.
  `),
  F(/^(?:i don't know|i do not know|no idea|i have no idea|dunno|i dunno)$/, `
    formal   I'm afraid I don't know. :: Polite and formal.
             I couldn't tell you. :: Courteous: “I don't know”.
    email    I don't have that information yet. :: At work, when you don't have the answer.
    everyday I don't know. :: With anyone.
    friendly No idea! :: With friends.
             Dunno! :: Very casual, spoken.
    text     Idk :: « Idk » = I don't know.
             No idea 🤷 :: Texting.
  `),
  F(/^(?:i'm not sure|i am not sure|not sure|i'm not really sure|i'm not certain|i am not certain)$/, `
    formal   I am not certain. :: Meetings, clients, interviews.
             I could not say for sure. :: Very formal.
    email    I'm not entirely sure. :: Cautious, in a work email.
             I'd need to check. :: “I need to check.”
    everyday I'm not sure. :: With anyone.
    friendly Not sure, to be honest. :: Honest and casual.
             Hmm, not sure. :: Spoken, thinking it over.
    text     Not sure 🤔 :: Texting.
             Hmm idk :: Very casual.
  `),
  F(/^(?:i don't think so|i do not think so|i don't believe so|i do not believe so)$/, `
    formal   I do not believe so. :: Disagreeing politely.
             I don't believe so. :: Formal and calm.
    email    I don't think that's the case. :: A polite correction in a work email.
    everyday I don't think so. :: With anyone.
    friendly Nah, I don't think so. :: With friends.
    text     Don't think so 🤔 :: Texting.
             Nah :: Very casual.
  `),
  F(/^(?:i think so|i believe so|yes i think so)$/, `
    formal   I believe so. :: Formal and calm.
    email    I believe that's the case. :: Cautious yes at work.
    everyday I think so. :: With anyone.
    friendly Yeah, I think so! :: With friends.
    text     Think so 👍 :: Texting.
  `),
  F(/^(?:i agree|i totally agree|i completely agree|i fully agree|exactly|absolutely right|you're right|you are right|that's right|that's true)$/, `
    formal   I completely agree with you. :: Agreeing politely in a meeting.
             I share your view. :: Formal agreement.
    email    I fully agree. :: Agreeing in a work email.
             That's a fair point. :: Agreeing with someone's argument.
    everyday I agree. :: With anyone.
             Exactly. :: Short and natural.
    friendly Totally! :: With friends.
             So true! :: Agreeing warmly.
    text     +1 :: Agreeing in a group chat.
             Exactly 👍 :: Texting.
  `),
  F(/^(?:(?:that's|that is|what) an? )?(?:great|good|brilliant|excellent|nice|lovely) idea$/, `
    formal   That is an excellent idea. :: Replying to a client or someone senior.
             Your idea sounds excellent. :: Formal praise for a proposal.
    email    That's an excellent suggestion. :: Replying to a proposal by email.
             Great idea, thanks. :: Short and positive at work.
    everyday That's a great idea! :: With anyone.
    friendly Love that idea! :: Enthusiastic, with friends.
             Ooh, good idea! :: Spoken and warm.
    text     Great idea 👍 :: Texting.
             Yesss, good idea! :: Texting, excited.
  `),
  F(/^please find (?:attached|enclosed) (.+)$/, `
    formal   Please find {1} enclosed. :: Formal letters and official emails.
             I am enclosing {1} for your attention. :: Very formal.
    email    Please find {1} attached. :: The standard line in a work email.
             I've attached {1}. :: Simpler, still professional.
    everyday Here's {1}. :: Handing it over or sending it simply.
    friendly Here you go, {1}! :: Relaxed, to a close colleague.
    text     Sent u {1} 📎 :: Texting.
             Attached: {1} 📎 :: Short and casual.
  `),
  F(/^please find (.+?) (?:attached|enclosed)$/, `
    formal   Please find {1} enclosed. :: Formal letters and official emails.
             I am enclosing {1} for your attention. :: Very formal.
    email    Please find {1} attached. :: The standard line in a work email.
             I've attached {1}. :: Simpler, still professional.
    everyday Here's {1}. :: Handing it over or sending it simply.
    friendly Here you go, {1}! :: Relaxed, to a close colleague.
    text     Sent u {1} 📎 :: Texting.
             Attached: {1} 📎 :: Short and casual.
  `),
  F(/^(?:best regards|kind regards|regards|best wishes|yours sincerely|sincerely|yours faithfully|warm regards|all the best|cordially|best)$/, `
    formal   Yours sincerely, :: Formal letters (UK); “Sincerely,” in the US.
             Yours faithfully, :: Formal letters to “Dear Sir or Madam”.
    email    Best regards, :: The usual work email sign-off.
             Kind regards, :: Slightly more formal.
    everyday All the best, :: A friendly sign-off.
    friendly Cheers, :: A relaxed sign-off (UK).
             Take care, :: A warm sign-off.
    text     Talk soon! :: Ending a chat.
             Bye for now 👋 :: Texting.
  `),
  F(/^(?:i miss you|i miss you so much|i miss you a lot|miss you)$/, `
    formal   I miss you very much. :: Formal and sincere.
             You are greatly missed. :: In a card or a letter.
    email    We miss having you around. :: To a former colleague.
    everyday I miss you. :: Family and partners.
    friendly I miss you so much! :: With feeling.
             Miss you loads! :: Warm and casual (UK).
    text     Miss u ❤️ :: Texting someone close.
             Miss you!! :: Texting.
  `),
  F(/^(?:i love you|love you|i love you so much)$/, `
    formal   I love you dearly. :: Tender, a little formal.
    email    Love, :: Signing off an email to family.
    everyday I love you. :: Partner and family.
    friendly Love you so much! :: Warm, to family and close friends.
    text     Love u ❤️ :: Texting.
             Ily 💕 :: « Ily » = I love you.
  `),
  F(/^(?:excuse me|pardon me|pardon)$/, `
    formal   I beg your pardon. :: Very formal: after bumping into someone, or to get attention.
             Excuse me, please. :: Polite, to get past or to get attention.
    email    Apologies for the interruption. :: Interrupting a colleague in writing.
    everyday Excuse me. :: With anyone.
    friendly Sorry! :: Quick and casual.
             Oops, sorry! :: After a small mistake.
    text     Sry! :: Texting.
             Oops 🙈 :: Texting.
  `),
];

/** Hand-written versions of a short French phrase, or null. */
export const formulaFr = (s) => find(FR, s, 'fr');
/** Hand-written versions of a short English phrase, or null. */
export const formulaEn = (s) => find(EN, s, 'en');
