// Phrasebook: hand-written French for common sentences, several ways per context.
//
// How to add a phrase: copy one P(...) block and change it.
//   P(category, English, [other English wordings, lower case], `
//   formal   First formal version :: tip: when it works best
//            Another formal version :: its tip
//   email    …
//   everyday …
//   friendly …
//   text     …
//   `)
// The first line of each context is the one shown first, so make the five first
// lines different from each other. A tip is optional (leave out " :: …").
// Gendered words follow the "I'm writing as" setting:
//   "désolé{e}"            -> désolé / désolée / désolé(e)
//   "{heureux|heureuse}"   -> heureux / heureuse / heureux/heureuse

// Contexts marked `ai` are written by the AI writer only: the phrasebook and the quick
// translator have the other five, and fall back to the closest of those (CLOSEST).
export const CONTEXTS = [
  { key: 'natural', label: 'Same tone', hint: 'Your own tone, in natural words', ai: true },
  { key: 'formal', label: 'Formal', hint: 'Strangers, officials, older people' },
  { key: 'email', label: 'Work email', hint: 'Professional writing' },
  { key: 'business', label: 'Business', hint: 'Partners, suppliers and client companies (B2B)', ai: true },
  { key: 'customer', label: 'Customers', hint: 'Speaking to customers: service, orders, bookings (B2C)', ai: true },
  { key: 'everyday', label: 'Everyday', hint: 'Polite and natural' },
  { key: 'friendly', label: 'Friendly', hint: 'Friends, family, close colleagues' },
  { key: 'text', label: 'Text message', hint: 'Short, casual messages' },
  { key: 'social', label: 'Social media', hint: 'Posts, captions and comments', ai: true },
  { key: 'slang', label: 'Slang', hint: 'Street talk, with swear words kept', ai: true },
];
export const BASE_CONTEXTS = CONTEXTS.filter((c) => !c.ai);
export const CLOSEST = { natural: 'everyday', business: 'email', customer: 'email', social: 'friendly', slang: 'text' };
/** The hand-written context closest to `key` (itself for the five base contexts). */
export const baseOf = (key) => CLOSEST[key] || key;

export const CATEGORIES = [
  ['basics', 'Polite basics'],
  ['greetings', 'Greetings & small talk'],
  ['work', 'Work & meetings'],
  ['email', 'Emails'],
  ['plans', 'Plans & invitations'],
  ['travel', 'Travel & hotels'],
  ['food', 'Restaurants & cafés'],
  ['shopping', 'Shopping'],
  ['help', 'Problems & emergencies'],
  ['feelings', 'Opinions & feelings'],
  ['phone', 'Phone & messages'],
];

const KEYS = BASE_CONTEXTS.map((c) => c.key);
function P(cat, en, alt, block) {
  const v = Object.fromEntries(KEYS.map((k) => [k, []]));
  let ctx = null;
  for (const raw of block.split('\n')) {
    let line = raw.trim();
    if (!line) continue;
    const m = line.match(/^(formal|email|everyday|friendly|text)\s+(.*)$/);
    if (m) { ctx = m[1]; line = m[2]; }
    if (!ctx) continue;
    const [text, tip = ''] = line.split(' :: ');
    v[ctx].push({ text: text.trim(), tip: tip.trim() });
  }
  return { cat, en, alt, v };
}

export const ENTRIES = [
  // ── Polite basics ──────────────────────────────────────────────
  P('basics', "Thank you!",
    ["thanks", "thank you", "thanks a lot", "thank you very much", "many thanks", "cheers", "thx"], `
    formal   Je vous remercie. :: Thanking someone you don’t know, an official or a client.
             Je vous remercie infiniment. :: Heartfelt thanks, still formal.
    email    Merci beaucoup. :: Friendly but professional, in any work email.
             Avec mes remerciements, :: Written thanks just before your signature.
    everyday Merci ! :: Shops, cafés, neighbours: the everyday word.
             Merci bien. :: Polite and a little warmer.
    friendly Merci, t'es top ! :: « T'es top » = you're the best.
             Merci, c'est sympa ! :: « C'est sympa » = that's kind of you.
    text     Merci 🙏 :: The usual thank-you text, to anyone.
             Merci !! :: A doubled “!” sounds warm in a text.
  `),

  P('basics', "Thank you so much for your help.",
    ["thanks for your help", "thank you for your help", "thanks a lot for your help", "thank you very much for your help"], `
    formal   Je vous remercie vivement pour votre aide. :: Formal thanks to a client, an official or someone senior.
             Je vous suis très reconnaissant{e} pour votre aide. :: Deep gratitude, e.g. in a letter.
    email    Je vous remercie sincèrement pour votre aide. :: A classic line before signing off with « Cordialement ».
             Un grand merci pour votre aide. :: Warmer thanks to a colleague.
    everyday Merci beaucoup pour votre aide. :: Polite with anyone you call « vous ».
             C'est très gentil, merci pour votre aide. :: When someone went out of their way.
    friendly Merci mille fois pour ton aide ! :: « Mille fois » (a thousand times) sounds warm.
             T'es un amour, merci pour ton aide ! :: Affectionate, for close friends.
    text     Merci bcp pour ton aide ! :: « Bcp » = beaucoup.
             Merci pour ton aide 🙏 :: Texting, with the usual emoji.
  `),

  P('basics', "You're welcome.",
    ["you are welcome", "my pleasure", "it was my pleasure"], `
    formal   Je vous en prie. :: The polite reply to « merci ».
             Il n'y a pas de quoi, je vous en prie. :: A little warmer, still formal.
    email    Je vous en prie, c'est avec plaisir. :: Replying to thanks by email.
             Avec plaisir. :: Short and friendly at work.
    everyday De rien. :: The everyday reply to « merci ».
             Avec plaisir ! :: Warm: “my pleasure”.
    friendly Je t'en prie ! :: Friendly but still kind.
             C'est normal ! :: “Of course, it's nothing”: among friends.
    text     Pas de quoi ! :: Casual: “no problem”.
             De rien 😉 :: Texting, with a wink.
  `),

  P('basics', "Sorry, I didn't understand.",
    ["i didn't understand", "sorry i don't understand", "i don't understand", "sorry i did not understand"], `
    formal   Excusez-moi, je n'ai pas bien compris. :: Asking a stranger or an official to clarify.
             Pardonnez-moi, je n'ai pas saisi. :: Very polite; « saisir » = to grasp.
    email    Je ne suis pas certain{e} d'avoir bien compris votre demande. :: In writing: “I'm not sure I understood your request”.
             Pourriez-vous me préciser votre demande ? :: Asking for clarification by email.
    everyday Pardon, je n'ai pas compris. :: Polite and natural in conversation.
             Désolé{e}, je n'ai pas compris. :: A little more apologetic.
    friendly Désolé{e}, j'ai pas compris. :: Dropping « ne » is normal in casual speech.
             Hein ? J'ai pas compris. :: Very relaxed, with close friends.
    text     Dsl, j'ai pas compris :: « Dsl » = désolé(e).
             J'ai pas compris 😅 :: Texting, with an emoji.
  `),

  P('basics', "Could you repeat that, please?",
    ["can you repeat that please", "could you repeat please", "can you say that again", "could you say that again please", "can you repeat that"], `
    formal   Pourriez-vous répéter, s'il vous plaît ? :: Strangers, officials, older people.
             Auriez-vous l'amabilité de répéter ? :: Extra courteous.
    email    Pourriez-vous me préciser ce point ? :: In writing you ask for clarification, not repetition.
             Pourriez-vous reformuler votre question ? :: When a written question isn't clear.
    everyday Vous pouvez répéter, s'il vous plaît ? :: Natural spoken French, polite.
             Pardon ? :: Short and common: “Sorry?”
    friendly Tu peux répéter ? :: With friends and family.
             Quoi ? Tu peux répéter ? :: With close friends when you didn't catch it; blunt with others.
    text     Tu peux reformuler ? :: In a message, ask the other person to rephrase.
             Hein ? :: Very casual: “what?”
  `),

  P('basics', "Could you speak more slowly, please?",
    ["can you speak more slowly", "can you speak slower", "could you speak slower please", "please speak slowly", "can you speak more slowly please"], `
    formal   Pourriez-vous parler plus lentement, s'il vous plaît ? :: Strangers, officials, older people.
             Excusez-moi, pourriez-vous ralentir un peu ? :: At a counter or on the phone: asks for “a bit” slower, politely.
    email    Lors de notre appel, pourriez-vous parler un peu plus lentement ? :: For a call you're arranging by email.
             Mon français étant limité, pourriez-vous parler lentement pendant l'appel ? :: Explaining why, before a call.
    everyday Vous pouvez parler plus lentement, s'il vous plaît ? :: Natural spoken French, polite.
             Plus lentement, s'il vous plaît. :: Short and clear.
    friendly Tu peux parler plus lentement ? :: With friends and family.
             Doucement, tu parles trop vite ! :: « Doucement » = slow down, playful.
    text     Tu peux parler moins vite dans tes vocaux ? :: « Vocaux » = voice messages.
             Parle moins vite stp 😅 :: Voice notes from a friend who talks fast; the emoji keeps it light.
  `),

  P('basics', "Excuse me, do you have a minute?",
    ["do you have a minute", "have you got a minute", "got a minute", "do you have a moment", "excuse me do you have a moment"], `
    formal   Excusez-moi, auriez-vous un moment à m'accorder ? :: Asking someone senior or a stranger.
             Pardon de vous déranger, auriez-vous une minute ? :: Very polite interruption.
    email    Auriez-vous quelques minutes à m'accorder cette semaine ? :: Turns it into a request to meet this week.
             Seriez-vous disponible pour un court échange ? :: Asking for a short call or meeting.
    everyday Excusez-moi, vous avez une minute ? :: Colleagues, neighbours, shop staff.
             Vous avez deux minutes ? :: Common: « deux minutes » = a moment.
    friendly T'as une minute ? :: « T'as » = tu as, spoken.
             T'aurais deux secondes ? :: Softer, very common.
    text     T'as 2 min ? :: Digits and « min » are normal in texts.
             Dispo 2 min ? :: « Dispo » = disponible.
  `),

  P('basics', "No problem.",
    ["no problem at all", "not a problem", "it's no problem", "no worries"], `
    formal   Je vous en prie, il n'y a aucun problème. :: Reassuring a client or a stranger.
             Ce n'est rien, je vous assure. :: Kind and formal.
    email    Il n'y a aucun problème. :: « Aucun souci » is common too, slightly less formal.
             Aucun souci. :: Relaxed but professional.
    everyday Pas de problème. :: Natural with anyone.
             Ce n'est pas grave. :: “It doesn't matter.”
    friendly Pas de souci ! :: Friendly and very common.
             T'inquiète ! :: « T'inquiète » = don't worry.
    text     Tkt, pas de souci :: « Tkt » = t'inquiète (don't worry).
             Np ! :: Borrowed from English “no problem”, very casual.
  `),

  P('basics', "I'm sorry for the inconvenience.",
    ["sorry for the inconvenience", "sorry for the trouble", "i apologize for the inconvenience", "apologies for the inconvenience"], `
    formal   Je vous prie de m'excuser pour la gêne occasionnée. :: Formal apology to a client or a stranger.
             Je vous présente mes excuses pour ce désagrément. :: Very formal; « désagrément » = inconvenience.
    email    Veuillez nous excuser pour la gêne occasionnée. :: « Nous » when you write on behalf of a company.
             Toutes mes excuses pour ce contretemps. :: « Contretemps » = hitch, delay.
    everyday Désolé{e} pour le dérangement. :: Polite spoken apology.
             Excusez-moi pour le dérangement. :: To someone you've disturbed.
    friendly Désolé{e} de t'embêter avec ça. :: “Sorry to bother you with this.”
             Pardon pour le dérangement ! :: Light and friendly.
    text     Dsl pour le dérangement :: « Dsl » = désolé(e).
             Dsl de t'embêter 🙏 :: Texting, apologetic.
  `),

  P('basics', "Yes, of course.",
    ["of course", "yes sure", "sure", "certainly", "yes of course"], `
    formal   Certainement. :: Formal and courteous.
             Bien entendu, avec plaisir. :: Agreeing graciously.
    email    Bien entendu. :: Polished in writing.
             Tout à fait. :: “Absolutely”, professional.
    everyday Oui, bien sûr. :: Natural with anyone.
             Bien sûr ! :: Quick yes to a neighbour, a shop assistant or a colleague.
    friendly Ouais, carrément ! :: « Carrément » = totally.
             Évidemment ! :: “Obviously!”, warm.
    text     Grave ! :: Slang for “totally!”.
             Bien sûr 👍 :: Texting, with a thumbs-up.
  `),

  P('basics', "What do you mean?",
    ["what do you mean by that", "what does that mean", "what do you mean exactly"], `
    formal   Qu'entendez-vous par là ? :: Asking for clarification formally.
             Pourriez-vous préciser ce que vous entendez par là ? :: Meetings or interviews: asks for details without sounding lost.
    email    Pourriez-vous préciser votre pensée ? :: Asking for detail in writing.
             Pourriez-vous m'en dire un peu plus ? :: A softer request for detail.
    everyday Qu'est-ce que vous voulez dire ? :: With someone you say « vous » to: a shop, an office, a neighbour.
             C'est-à-dire ? :: Short: “meaning?”
    friendly Tu veux dire quoi ? :: With friends or family when something they said isn't clear.
             Comment ça ? :: “How so?”, very common.
    text     Cad ? :: « Cad » = c'est-à-dire, in texts.
             Genre ? :: Slang: “like, meaning?”
  `),

  P('basics', "I'm sorry.",
    ["sorry", "i am sorry", "i'm so sorry", "so sorry", "my apologies", "i apologize", "i apologise"], `
    formal   Je vous prie de m'excuser. :: Formal apology to a stranger or an official.
             Je vous présente toutes mes excuses. :: Very formal and sincere.
    email    Je vous prie de bien vouloir m'excuser. :: Formal written apology.
             Toutes mes excuses. :: Short apology at work.
    everyday Je suis désolé{e}. :: Sincere everyday apology.
             Pardon. :: Quick apology, e.g. bumping into someone.
    friendly Je suis vraiment désolé{e} ! :: When you really mean it.
             Désolé{e}, vraiment ! :: Emphatic, with a friend.
    text     Dsl ! :: « Dsl » = désolé(e).
             Désolé{e} 😔 :: Texting, with feeling.
  `),

  P('basics', "Okay.",
    ["ok", "okay", "alright", "all right", "sure thing", "got it"], `
    formal   Très bien. :: Acknowledging formally.
             Entendu. :: “Understood”, polite and crisp.
    email    C'est noté. :: “Noted”: the usual way to acknowledge something at work.
             Bien reçu, merci. :: Acknowledging an email or a document.
    everyday D'accord. :: Natural with anyone.
             OK, très bien. :: Agreeing politely.
    friendly OK, ça marche ! :: « Ça marche » = that works.
             Ça roule ! :: Slang: “all good!”
    text     Dac ! :: « Dac » = d'accord.
             Ok 👍 :: The quickest reply to confirm a plan or a time.
  `),

  P('basics', "I don't speak French very well.",
    ["i don't speak french well", "i do not speak french very well", "my french isn't very good", "my french is not very good", "sorry my french is not very good"], `
    formal   Excusez-moi, je ne parle pas très bien français. :: Apologising politely to a stranger.
             Veuillez m'excuser, mon français est limité. :: Formal and clear.
    email    Je vous prie d'excuser mon français approximatif. :: At the end of an email.
             Le français n'étant pas ma langue maternelle, je vous prie d'excuser mes erreurs. :: Formal email disclaimer.
    everyday Je ne parle pas très bien français. :: Plain and polite.
             Je parle un peu français, mais pas très bien. :: Shows you're trying.
    friendly Désolé{e}, mon français est pas top ! :: « Pas top » = not great.
             Mon français est un peu rouillé ! :: « Rouillé » = rusty.
    text     Dsl, mon français est pas top :: « Dsl » = désolé(e).
             Mon français est nul 😅 :: Self-deprecating, casual.
  `),

  P('basics', "Do you speak English?",
    ["can you speak english", "do you speak any english", "speak english"], `
    formal   Parlez-vous anglais, s'il vous plaît ? :: Asking a stranger or an official.
             Excusez-moi, parlez-vous anglais ? :: A polite opener.
    email    Serait-il possible d'échanger en anglais ? :: “Could we write to each other in English?”
             Accepteriez-vous que nous poursuivions en anglais ? :: Very polite, by email.
    everyday Vous parlez anglais ? :: Shops, hotels, the street: say « Bonjour » first.
             Est-ce que vous parlez anglais ? :: Clear and neutral.
    friendly Tu parles anglais ? :: With friends or people your age.
             Tu te débrouilles en anglais ? :: « Se débrouiller » = to get by.
    text     On peut parler en anglais ? :: Suggesting English by text.
             Anglais ok pour toi ? :: Short, casual.
  `),

  // ── Greetings & small talk ─────────────────────────────────────
  P('greetings', "Hello!",
    ["hello", "hi", "hey", "hi there", "hello there", "good morning", "good afternoon"], `
    formal   Bonjour Madame / Monsieur. :: Say « Madame » or « Monsieur » to match the person; polite in shops too.
             Madame, Monsieur, bonjour. :: Greeting a group or an audience.
    email    Bonjour, j'espère que vous allez bien. :: Friendly opening line for a work email.
             Bonjour à tous, :: Writing to a team or to several people.
             Madame, Monsieur, :: Formal letters when you don't know the name.
    everyday Bonjour ! :: Shops, neighbours, anyone you meet.
             Bonsoir ! :: From late afternoon on.
    friendly Salut ! :: Friends, family, people your age.
             Salut, ça va ? :: “Hi, how are you?” in one go.
    text     Coucou ! :: Warm and casual, for friends and family.
             Hello ! :: Used in French texts too.
  `),

  P('greetings', "Goodbye!",
    ["goodbye", "bye", "bye bye", "see you"], `
    formal   Au revoir, Madame / Monsieur. :: A polite goodbye, shops included.
             Au revoir, et merci. :: Leaving a shop or an office.
    email    Bien cordialement, :: Emails end with a sign-off rather than « au revoir ».
             Belle journée, :: A friendly sign-off at work.
    everyday Au revoir ! :: Neutral, with anyone.
             Bonne fin de journée ! :: Common when leaving in the afternoon.
    friendly Salut ! :: Between friends « salut » means hello and goodbye.
             Ciao ! :: Casual, borrowed from Italian.
    text     À plus ! :: Often written « A+ ».
             Bisous ! :: Between friends and family.
  `),

  P('greetings', "See you soon!",
    ["see you soon", "talk soon", "see you later", "until next time"], `
    formal   Au plaisir de vous revoir. :: A polite goodbye to a client or an acquaintance.
             À très bientôt, j'espère. :: Warm but polite.
    email    Au plaisir de vous revoir prochainement. :: An email closing.
             Au plaisir d'échanger à nouveau. :: After a call or a meeting.
    everyday À bientôt ! :: Neutral, with anyone.
             À la prochaine ! :: “Until next time!”
    friendly À très vite ! :: Warm, among friends.
             On se voit bientôt ! :: “See you soon!”
    text     À+ ! :: « À+ » = à plus.
             À très vite 😘 :: Texting, affectionate.
  `),

  P('greetings', "Have a nice day!",
    ["have a good day", "have a great day", "enjoy your day"], `
    formal   Je vous souhaite une excellente journée. :: A formal goodbye to a client or a stranger.
             Excellente journée à vous. :: Ending a call or a visit with a client, a customer or an official.
    email    Je vous souhaite une bonne journée. :: A friendly line just before the sign-off.
             Belle journée à vous, :: A warm sign-off.
    everyday Bonne journée ! :: Shops, neighbours, anyone.
             Bonne fin de journée ! :: In the afternoon.
    friendly Bonne journée à toi ! :: To a friend.
             Passe une bonne journée ! :: Saying bye to a friend or relative in the morning.
    text     Bonne journée 😊 :: Texting, with a smile.
             Belle journée ☀️ :: A cheerful text.
  `),

  P('greetings', "Good night!",
    ["good night", "goodnight", "night", "sleep well"], `
    formal   Je vous souhaite une bonne nuit. :: Formal, e.g. to a hotel guest or your host.
             Bonne nuit, Madame / Monsieur. :: A polite goodnight.
    email    Je vous souhaite une bonne soirée. :: Emails don't say goodnight; wish a good evening instead.
             Bonne soirée, :: As a sign-off in the evening.
    everyday Bonne nuit ! :: To anyone going to bed.
             Bonne nuit, à demain ! :: When you'll see them tomorrow.
    friendly Bonne nuit, dors bien ! :: « Dors bien » = sleep well.
             Fais de beaux rêves ! :: “Sweet dreams!”
    text     Bonne nuit 😴 :: Last message of the evening to a friend or partner.
             Nuit ! :: Very short, casual.
  `),

  P('greetings', "Nice to meet you.",
    ["pleased to meet you", "nice meeting you", "it's nice to meet you", "glad to meet you", "it is nice to meet you"], `
    formal   Enchanté{e} de faire votre connaissance. :: Formal introductions.
             C'est un plaisir de vous rencontrer. :: Warm but formal.
    email    Ravi{e} de faire votre connaissance. :: A first email after an introduction.
             Ce fut un plaisir d'échanger avec vous. :: After a first call or meeting.
    everyday Enchanté{e} ! :: The usual reply when you're introduced.
             Ravi{e} de vous rencontrer. :: Meeting a friend's parents, a new neighbour or a colleague.
    friendly Ravi{e} de te rencontrer ! :: Meeting a friend of a friend.
             Trop cool de te rencontrer ! :: Enthusiastic.
    text     C'était cool de te rencontrer ! :: Sent after you've met.
             Content{e} d'avoir fait ta connaissance 😊 :: A warm text after meeting.
  `),

  P('greetings', "How are you?",
    ["how are you doing", "how's it going", "how are things", "how have you been"], `
    formal   Comment allez-vous ? :: Strangers, officials, older people.
             Comment vous portez-vous ? :: Very formal, a bit old-fashioned.
    email    J'espère que vous allez bien. :: Email opener: “I hope you're well”.
             J'espère que vous vous portez bien. :: A more formal email opener.
    everyday Comment ça va ? :: Works with almost anyone.
             Vous allez bien ? :: Polite, with « vous ».
    friendly Ça va, toi ? :: « Toi » makes it personal.
             Comment tu vas ? :: Friendly and caring.
    text     Cv ? :: « Cv » = ça va.
             Quoi de neuf ? :: “What's new?”
  `),

  P('greetings', "Have a nice weekend!",
    ["have a good weekend", "enjoy your weekend", "have a great weekend", "have a nice weekend"], `
    formal   Je vous souhaite un excellent week-end. :: A formal goodbye on a Friday.
             Excellent week-end à vous. :: Friday goodbye to a client or someone senior.
    email    Je vous souhaite un bon week-end. :: A friendly way to end a Friday email.
             Bon week-end à vous, :: Just before the sign-off.
    everyday Bon week-end ! :: Anyone, on a Friday.
             Bonne fin de semaine ! :: Common on Thursday or Friday.
    friendly Bon week-end à toi ! :: To a friend.
             Profite bien de ton week-end ! :: “Enjoy your weekend!”
    text     Bon we ! :: « We » = week-end in messages.
             Bon week-end 😎 :: Friday text to a friend or a relaxed colleague.
  `),

  P('greetings', "Long time no see!",
    ["it's been a long time", "it has been ages", "it's been ages", "it's been a while"], `
    formal   Cela fait bien longtemps ! :: Meeting an acquaintance again.
             Quel plaisir de vous revoir ! :: Meeting an older acquaintance or a former client again.
    email    Cela fait longtemps que je n'ai pas eu de vos nouvelles. :: Reconnecting by email.
             J'espère que vous allez bien depuis notre dernier échange. :: Reconnecting politely.
    everyday Ça fait longtemps ! :: Natural with anyone.
             Ça fait plaisir de vous revoir ! :: “Good to see you again!”
    friendly Ça fait une éternité ! :: “It's been forever!”
             Ça fait trop longtemps ! :: Enthusiastic.
    text     Ça fait une paye ! :: « Une paye »: slang for a long time.
             Ça fait un bail !! :: « Un bail » = ages, slang.
  `),

  P('greetings', "See you tomorrow.",
    ["see you tomorrow", "until tomorrow", "see you tmrw"], `
    formal   Je vous dis à demain. :: A polite goodbye at the end of the day.
             À demain, Madame / Monsieur. :: A formal goodbye.
    email    Au plaisir de vous voir demain. :: Before a meeting the next day.
             Je vous retrouve demain. :: “I'll see you tomorrow”, at work.
    everyday À demain ! :: Neutral, with anyone.
             Bonne soirée, à demain ! :: Leaving in the evening.
    friendly Allez, à demain ! :: « Allez » softens the goodbye.
             On se voit demain ! :: Leaving friends or teammates you'll see again tomorrow.
    text     À d'main ! :: Spoken spelling, for friends.
             À demain 👋 :: Ending a chat with someone you'll see tomorrow.
  `),

  P('greetings', "Happy birthday!",
    ["happy bday", "happy birthday to you", "many happy returns"], `
    formal   Je vous souhaite un excellent anniversaire. :: To a colleague, a client or an older person.
             Tous mes vœux pour votre anniversaire. :: In a formal card.
    email    Je vous souhaite un très joyeux anniversaire. :: Birthday wishes by email.
             Joyeux anniversaire, et belle journée à vous ! :: Warm, still polite.
    everyday Joyeux anniversaire ! :: The usual wish.
             Bon anniversaire ! :: Just as common.
    friendly Joyeux anniversaire, profite bien de ta journée ! :: “Enjoy your day!”
             Bon anniv ! Plein de bisous ! :: Warm, for close friends.
    text     Joyeux anniv ! 🎉 :: « Anniv » is the casual short form.
             Bon anniv !! :: Very common in texts.
  `),

  P('greetings', "Congratulations!",
    ["congrats", "well done", "congratulations to you"], `
    formal   Toutes mes félicitations ! :: Formal congratulations.
             Je vous adresse mes sincères félicitations. :: Very formal, e.g. in a card.
    email    Je tiens à vous adresser toutes mes félicitations. :: Congratulating a colleague by email.
             Félicitations pour cette belle réussite ! :: For an achievement.
    everyday Félicitations ! :: With anyone.
             Bravo ! :: Short and warm.
    friendly Bravo, je suis trop content{e} pour toi ! :: Sharing a friend's joy.
             Génial, bravo ! :: Enthusiastic.
    text     Bravooo ! :: Stretching the word adds enthusiasm.
             Félicitations 🎉🎉 :: Reply to good news in a group chat: a job, a baby, an exam.
  `),

  // ── Work & meetings ────────────────────────────────────────────
  P('work', "Can you send me the report by Friday?",
    ["could you send me the report by friday", "can you send the report by friday", "please send me the report by friday"], `
    formal   Pourriez-vous m'envoyer le rapport d'ici vendredi, s'il vous plaît ? :: The conditional « pourriez » makes it a polite request.
             Auriez-vous l'amabilité de m'envoyer le rapport d'ici vendredi ? :: Extra courteous.
    email    Je vous serais reconnaissant{e} de bien vouloir me transmettre le rapport d'ici vendredi. :: Classic email formula; « transmettre » sounds professional.
             Pourriez-vous me transmettre le rapport d'ici vendredi ? :: A standard work request.
    everyday Vous pouvez m'envoyer le rapport d'ici vendredi ? :: Polite with colleagues you call « vous ».
             Est-ce que vous pourriez m'envoyer le rapport avant vendredi ? :: Asking a colleague you say « vous » to, gently.
    friendly Tu peux m'envoyer le rapport d'ici vendredi ? :: Close colleagues and friends.
             Tu pourrais m'envoyer le rapport avant vendredi ? :: A gentler ask for a teammate you say « tu » to.
    text     Tu peux m'envoyer le rapport d'ici vendredi stp ? :: « Stp » = s'il te plaît.
             Rapport pour vendredi, ça marche ? :: A short check-in by text.
  `),

  P('work', "I'll get back to you as soon as possible.",
    ["i will get back to you as soon as possible", "i'll get back to you asap", "i'll get back to you soon", "i will get back to you soon"], `
    formal   Je reviens vers vous dans les plus brefs délais. :: Formal: “as soon as possible”.
             Je ne manquerai pas de revenir vers vous rapidement. :: A very formal promise.
    email    Je reviens vers vous dès que possible. :: Very common at work.
             Je vous apporte une réponse au plus vite. :: Professional and clear.
    everyday Je vous recontacte dès que possible. :: Polite, spoken or written.
             Je vous redis ça rapidement. :: « Je vous redis » = I'll let you know.
    friendly Je te redis ça vite. :: « Je te redis » = I'll let you know.
             Je te tiens au courant très vite ! :: Reply to a friend or close colleague waiting for an answer.
    text     Je te redis asap :: « Asap » is used in French messages too.
             Je reviens vers toi vite 👍 :: Quick reply on WhatsApp or Teams to a colleague you say « tu » to.
  `),

  P('work', "Are you available for a meeting tomorrow?",
    ["are you free for a meeting tomorrow", "can we meet tomorrow", "are you available tomorrow for a meeting"], `
    formal   Seriez-vous disponible pour une réunion demain ? :: The polite conditional, for clients or senior staff.
             Pourrions-nous nous réunir demain ? :: A formal suggestion.
    email    Auriez-vous un créneau demain pour une réunion ? :: « Un créneau » = a time slot.
             Seriez-vous disponible demain pour faire un point ? :: « Faire un point » = a catch-up meeting.
    everyday Vous êtes disponible pour une réunion demain ? :: Natural with colleagues.
             On peut se voir demain pour en parler ? :: Relaxed, still polite.
    friendly T'es dispo pour une réunion demain ? :: « Dispo » = disponible.
             On se fait une réunion demain ? :: Casual, among close colleagues.
    text     Dispo demain pour une réu ? :: « Réu » = réunion.
             Réu demain, ça te va ? :: A short check by text.
  `),

  P('work', "Let's schedule a call.",
    ["let's set up a call", "we should schedule a call", "shall we schedule a call", "let's plan a call"], `
    formal   Je vous propose de fixer un rendez-vous téléphonique. :: A formal suggestion.
             Pourrions-nous convenir d'un entretien téléphonique ? :: With a client, a recruiter or someone senior.
    email    Pouvons-nous convenir d'un appel ? :: « Convenir de » = agree on.
             Je vous propose un appel cette semaine : quelles sont vos disponibilités ? :: Proposing a call and asking for availability.
    everyday On peut prévoir un appel ? :: Natural with colleagues.
             Et si on s'appelait ? :: A friendly suggestion.
    friendly On se cale un appel ? :: « Se caler » = to fit something in, casual.
             On s'appelle cette semaine ? :: Suggesting a catch-up call to a friend or close colleague.
    text     On s'appelle ? :: “Shall we call?”, normal by text.
             Un appel cette semaine ? 📞 :: Short chat message to set up a call.
  `),

  P('work', "I'm working from home today.",
    ["i am working from home today", "i'm working remotely today", "i'm wfh today"], `
    formal   Je suis en télétravail aujourd'hui. :: Neutral and correct.
             Je travaille à domicile aujourd'hui. :: Formal wording.
    email    Je suis en télétravail aujourd'hui et reste joignable par e-mail. :: Adds “and reachable by email”, useful at work.
             Je télétravaille aujourd'hui ; n'hésitez pas à m'appeler. :: Inviting calls.
    everyday Je télétravaille aujourd'hui. :: Telling your manager or colleagues, in person or on chat.
             Je suis chez moi aujourd'hui, en télétravail. :: Explaining where you are.
    friendly Je bosse de chez moi aujourd'hui. :: « Bosser » = to work, casual.
             Aujourd'hui, c'est télétravail ! :: Light and friendly.
    text     En TT aujourd'hui :: « TT » = télétravail.
             TT aujourd'hui 🏠 :: « TT » = télétravail, common in office chats.
  `),

  P('work', "Could you take a look at this?",
    ["can you take a look at this", "could you have a look at this", "can you check this", "could you look at this"], `
    formal   Pourriez-vous y jeter un œil ? :: A polite request to a colleague or a client.
             Pourriez-vous examiner ce document ? :: Formal: “review this document”.
    email    Pourriez-vous prendre connaissance du document ci-joint ? :: Formal email: “please review the attached document”.
             Pourriez-vous relire ce document et me faire part de vos remarques ? :: Asking for feedback.
    everyday Vous pouvez regarder ça ? :: Natural with colleagues.
             Vous pourriez jeter un œil à ça ? :: Polite and relaxed.
    friendly Tu peux jeter un œil ? :: “Take a look”, casual and common.
             Tu peux regarder vite fait ? :: « Vite fait » = quickly.
    text     Tu peux checker ? :: « Checker » is borrowed from English, very casual.
             Tu peux regarder stp ? 👀 :: Chat message to a teammate, with a link or a file.
  `),

  P('work', "That sounds good to me.",
    ["sounds good", "that works for me", "sounds good to me", "fine by me", "that's fine with me"], `
    formal   Cela me convient tout à fait. :: Formal agreement.
             Votre proposition me convient. :: Agreeing to a proposal.
    email    Cela me convient parfaitement. :: Agreeing in a work email.
             C'est parfait pour moi. :: Professional and warm.
    everyday Ça me va. :: Natural with anyone.
             Très bien, ça me convient. :: A little more formal.
    friendly Parfait, ça me va ! :: Agreeing to a friend's plan or a teammate's proposal.
             Ça me va très bien ! :: Enthusiastic.
    text     Ça marche ! :: “Works for me!”, very common.
             Ok pour moi 👍 :: Agreeing in a group chat.
  `),

  P('work', "I'll keep you posted.",
    ["i will keep you posted", "i'll keep you updated", "i'll keep you informed"], `
    formal   Je vous tiendrai au courant. :: A formal promise to update.
             Je vous informerai de la suite. :: Formal: “I'll let you know what happens next”.
    email    Je ne manquerai pas de vous tenir au courant. :: A very common line at work.
             Je reviendrai vers vous avec des nouvelles. :: Promising an update.
    everyday Je vous tiens au courant. :: Ending a conversation with a colleague, a landlord or a client.
             Je vous redis. :: Short: “I'll let you know”.
    friendly Je te tiens au courant. :: With friends or close colleagues.
             Je te redis ! :: Everyday spoken French for “I'll let you know”.
    text     Je te tiens au jus :: « Au jus » = in the loop, slang.
             Je te redis dès que je sais :: “I'll tell you as soon as I know.”
  `),

  P('work', "Can we push the meeting back?",
    ["can we postpone the meeting", "could we postpone the meeting", "can we move the meeting", "could we push back the meeting"], `
    formal   Serait-il possible de reporter la réunion ? :: A polite request to postpone.
             Pourrions-nous reporter notre rendez-vous ? :: To a doctor's office, a client or an official appointment.
    email    Serait-il possible de décaler notre réunion à une date ultérieure ? :: A formal email request.
             Pourrions-nous décaler la réunion à la semaine prochaine ? :: Suggesting a new time.
    everyday On peut décaler la réunion ? :: « Décaler » = to move, natural.
             Est-ce qu'on pourrait reporter la réunion ? :: Asking colleagues gently, in a meeting or by phone.
    friendly On peut décaler la réu ? :: « Réu » = réunion.
             Ça te dérange si on décale la réunion ? :: Considerate.
    text     On décale la réu ? :: « Réu » = réunion: chat with teammates.
             Réu décalée ? :: Telegraphic.
  `),

  P('work', "I'm in a meeting, I'll call you back.",
    ["i am in a meeting i will call you back", "in a meeting i'll call you back", "i'm in a meeting i'll call you later"], `
    formal   Je suis en réunion, je vous rappelle dès que possible. :: A polite reply.
             Je suis actuellement indisponible, je vous rappelle au plus vite. :: An auto-reply, or a text to a client.
    email    Je suis actuellement en réunion et vous rappellerai dès que possible. :: A written reply.
             En réunion jusqu'à 15 h, je vous rappelle ensuite. :: Giving a time.
    everyday Je suis en réunion, je vous rappelle. :: Quick reply to a client or colleague you say « vous » to.
             Je ne peux pas parler, je vous rappelle. :: “I can't talk.”
    friendly Je suis en réunion, je te rappelle. :: To a friend or partner calling during work.
             Je peux pas parler là, je te rappelle ! :: Whispered into the phone to a friend or family member.
    text     En réu, je te rappelle :: A telegraphic text.
             Réu, je te rappelle 📞 :: Fastest text while stuck in a meeting.
  `),

  // ── Emails ─────────────────────────────────────────────────────
  P('email', "Please find the document attached.",
    ["please find attached the document", "attached is the document", "i've attached the document", "please see attached", "i attached the document"], `
    formal   Veuillez trouver ci-joint le document. :: The formal written phrase.
             Je vous prie de trouver ci-joint le document demandé. :: Official letters, administrations, legal or HR emails.
    email    Vous trouverez ci-joint le document. :: The standard email phrase.
             Je vous transmets le document en pièce jointe. :: Common at work.
    everyday Je vous envoie le document en pièce jointe. :: Plain and polite.
             Voici le document. :: Handing over a paper copy, or a quick email.
    friendly Je t'envoie le document en pièce jointe. :: To a friend or a close colleague.
             Voilà le doc ! :: « Doc » = document: sending a file to a close colleague.
    text     Je t'envoie le doc :: « Doc » = document.
             Doc envoyé 👍 :: Telegraphic.
  `),

  P('email', "Thank you for your quick reply.",
    ["thanks for your quick reply", "thanks for the quick response", "thank you for your quick response", "thanks for getting back to me so quickly"], `
    formal   Je vous remercie de votre réponse rapide. :: Formal thanks.
             Je vous remercie pour la rapidité de votre réponse. :: Replying to an administration, a lawyer or a senior client.
    email    Merci pour votre retour rapide. :: « Retour » (reply, feedback) is everywhere in work emails.
             Merci pour votre réactivité. :: « Réactivité » = responsiveness, a work favourite.
    everyday Merci pour votre réponse rapide. :: Replying to anyone you say « vous » to: a shop, a landlord, a colleague.
             Merci de m'avoir répondu aussi vite. :: Sounds spoken and warm: good on the phone too.
    friendly Merci d'avoir répondu si vite ! :: Replying to a friend or a colleague you say « tu » to.
             Merci, t'es rapide ! :: Playful.
    text     Merci pour ta rapidité ! :: Quick thanks in a chat.
             Merci pour la réponse 🙏 :: Thanks in a chat to anyone, even someone you barely know.
  `),

  P('email', "Thanks in advance.",
    ["thank you in advance", "thanks in advance for your help", "thank you in advance for your help"], `
    formal   Je vous remercie par avance. :: End of a formal request: an administration, a landlord, a client.
             En vous remerciant par avance, :: A classic closing before the signature.
    email    Merci par avance. :: Common just before « Cordialement ».
             Merci d'avance pour votre aide. :: Explicit.
    everyday Merci d'avance ! :: End of a request to anyone: email, message or note.
             Merci d'avance, c'est gentil. :: When someone has agreed to do you a favour.
    friendly Merci d'avance, t'es top ! :: « T'es top » = you're the best.
             Merci d'avance pour le coup de main ! :: « Coup de main » = help.
    text     Merci d'avance 🙏 :: After asking a favour in a chat.
             Merci d'av ! :: « D'av » = d'avance, very casual.
  `),

  P('email', "Sorry for the late reply.",
    ["sorry for the delay", "sorry for my late reply", "apologies for the late reply", "sorry for replying late", "sorry for the late response"], `
    formal   Je vous prie de m'excuser pour ce retard de réponse. :: A formal apology.
             Veuillez pardonner le délai de ma réponse. :: Late reply to an official or a senior client.
    email    Veuillez excuser ma réponse tardive. :: Standard at work.
             Je reviens vers vous avec un peu de retard, veuillez m'en excuser. :: A common opener.
    everyday Désolé{e} pour la réponse tardive. :: First line of an email or message that comes late.
             Pardon de répondre si tard. :: Light apology to a neighbour, a landlord or a colleague.
    friendly Désolé{e} de répondre si tard ! :: Late reply to a friend or relative.
             Oups, désolé{e} pour le retard ! :: Light.
    text     Dsl pour le retard ! :: « Dsl » = désolé(e).
             Dsl, je viens de voir ton message :: “Just saw your message.”
  `),

  P('email', "Let me know if you have any questions.",
    ["let me know if you have questions", "feel free to ask if you have any questions", "if you have any questions let me know", "don't hesitate if you have any questions"], `
    formal   N'hésitez pas à me contacter si vous avez des questions. :: A polite offer.
             Je me tiens à votre disposition pour tout renseignement complémentaire. :: Closing line of a formal email or letter, before the sign-off.
    email    Je reste à votre disposition pour toute question. :: The classic closing line of a French work email.
             N'hésitez pas à revenir vers moi si besoin. :: Common at work.
    everyday Dites-moi si vous avez des questions. :: End of a talk with a client or a colleague you say « vous » to.
             Si vous avez des questions, n'hésitez pas. :: Common closing line in emails to clients or colleagues.
    friendly Dis-moi si t'as des questions ! :: To a teammate you say « tu » to, after explaining something.
             Si t'as besoin, je suis là ! :: Offering help to a friend, not only for questions.
    text     Si t'as des questions, dis-moi ! :: After sending information by chat.
             Des questions ? Dis-moi ! :: Quick line under a shared file or link.
  `),

  P('email', "Just a quick reminder about tomorrow's meeting.",
    ["quick reminder about tomorrow's meeting", "a reminder about tomorrow's meeting", "reminder about the meeting tomorrow", "just a reminder about tomorrow's meeting"], `
    formal   Je me permets de vous rappeler la réunion de demain. :: « Je me permets de… » softens a reminder.
             Je vous rappelle que la réunion aura lieu demain. :: A formal notice.
    email    Petit rappel concernant la réunion de demain. :: A short work email.
             Pour rappel, la réunion se tiendra demain. :: A standard reminder.
    everyday Petit rappel pour la réunion de demain. :: Quick message or email to colleagues the day before.
             N'oubliez pas la réunion de demain. :: Direct, with « vous ».
    friendly N'oublie pas la réunion de demain ! :: To a close colleague.
             Pense à la réunion de demain ! :: « Pense à » = remember.
    text     Rappel : réu demain ! :: Telegraphic.
             Oublie pas la réu demain :: Dropping « ne » is normal in texts.
  `),

  P('email', "Looking forward to hearing from you.",
    ["i look forward to hearing from you", "looking forward to your reply", "hope to hear from you soon", "i look forward to your reply"], `
    formal   Dans l'attente de votre réponse, je vous prie d'agréer mes salutations distinguées. :: A very formal letter closing.
             Je reste dans l'attente de votre réponse. :: Formal, before signing off.
    email    Dans l'attente de votre retour, :: Followed by « Cordialement ».
             Au plaisir de vous lire. :: A friendly professional closing.
    everyday Au plaisir d'avoir de vos nouvelles. :: Ending a message to someone you've just met or a new contact.
             J'attends votre réponse. :: Can sound impatient: use it when you really need the answer.
    friendly J'attends de tes nouvelles ! :: End of a message to a friend you'd like to hear from.
             Donne-moi des nouvelles ! :: “Keep in touch!”
    text     Tiens-moi au courant ! :: “Keep me posted!” after a friend shares news.
             J'attends ta réponse 😉 :: A playful nudge in a chat; the wink keeps it friendly.
  `),

  P('email', "Best regards,",
    ["best regards", "kind regards", "regards", "best wishes", "sincerely"], `
    formal   Je vous prie d'agréer, Madame, Monsieur, l'expression de mes salutations distinguées. :: Formal letters only.
             Veuillez agréer mes salutations distinguées. :: A shorter formal closing.
    email    Cordialement, :: The default sign-off in work emails.
             Bien cordialement, :: A bit warmer than « Cordialement »: clients you know.
    everyday Bien à vous, :: Warmer than « Cordialement ».
             Belle journée, :: A friendly sign-off.
    friendly Bises, :: “Kisses”: for friends and family.
             Je t'embrasse, :: Warm, for family.
    text     Bisous ! :: Very common between friends.
             Biz ! :: A casual spelling.
  `),

  // ── Plans & invitations ────────────────────────────────────────
  P('plans', "Let's grab a coffee tomorrow.",
    ["let's get a coffee tomorrow", "shall we get coffee tomorrow", "want to grab a coffee tomorrow", "let's have a coffee tomorrow"], `
    formal   Que diriez-vous de prendre un café demain ? :: « Que diriez-vous de… » (how about…) makes it a polite invitation.
             Accepteriez-vous de prendre un café avec moi demain ? :: A very polite invitation.
    email    Seriez-vous disponible demain pour prendre un café ? :: Inviting a colleague.
             Je vous propose un café demain, si cela vous convient. :: A proposal with a polite way out.
    everyday On se prend un café demain ? :: « On » instead of « nous », as people speak.
             Vous voulez prendre un café demain ? :: With « vous ».
    friendly Ça te dit un café demain ? :: « Ça te dit… ? » = do you fancy…?
             On se fait un café demain ? :: « Se faire un café » = grab a coffee: friends, colleagues.
    text     Café demain ? :: Short and very natural.
             Un café demain, ça te dit ? :: Chat invite to a friend or a colleague you say « tu » to.
  `),

  P('plans', "Are you free this weekend?",
    ["are you available this weekend", "you free this weekend", "are you busy this weekend"], `
    formal   Êtes-vous disponible ce week-end ? :: To a client, a contractor or someone you say « vous » to.
             Seriez-vous libre ce week-end ? :: Softer: the conditional makes the question less direct.
    email    Auriez-vous un moment ce week-end ? :: Polite, written.
             Seriez-vous disponible ce week-end pour un échange ? :: A work context.
    everyday Vous êtes libre ce week-end ? :: Natural with « vous ».
             Vous faites quelque chose ce week-end ? :: “Are you doing anything this weekend?”
    friendly T'es libre ce week-end ? :: Spoken « T'es » = tu es: friends and family.
             Tu fais quoi ce week-end ? :: “What are you up to this weekend?”
    text     Dispo ce we ? :: « We » = week-end.
             Tu fais quoi ce we ? :: « We » = week-end in texts; asks what they're up to.
  `),

  P('plans', "Do you want to have dinner together?",
    ["would you like to have dinner together", "do you want to have dinner", "want to have dinner together", "shall we have dinner together"], `
    formal   Souhaiteriez-vous que nous dînions ensemble ? :: A formal invitation.
             Me feriez-vous le plaisir de dîner avec moi ? :: A very gracious invitation.
    email    Je serais ravi{e} de vous inviter à dîner. :: A polite written invitation.
             Seriez-vous disponible pour un dîner ? :: A work dinner.
    everyday Vous voulez dîner ensemble ? :: In Québec, Belgium and Switzerland « dîner » means lunch; dinner is « souper ».
             Ça vous dirait de dîner ensemble ? :: Friendly, with « vous ».
    friendly Ça te dit qu'on dîne ensemble ? :: « Ça te dit » = do you fancy: friends, or a date.
             On dîne ensemble ce soir ? :: A direct suggestion.
    text     Dîner ensemble ? :: Very short text invitation.
             On se fait un resto ? :: « Resto » = restaurant.
  `),

  P('plans', "I can't make it tonight.",
    ["i cannot make it tonight", "i can't come tonight", "i won't be able to make it tonight", "i can't come this evening"], `
    formal   Je suis au regret de ne pas pouvoir venir ce soir. :: Formal: “I regret…”.
             Je crains de ne pas pouvoir être présent{e} ce soir. :: Formal and soft.
    email    Je ne pourrai malheureusement pas être présent{e} ce soir. :: Declining by email.
             Je suis désolé{e}, je ne serai pas disponible ce soir. :: Declining an evening work event or a dinner with a client.
    everyday Je ne pourrai pas venir ce soir. :: Telling a host, a neighbour or a colleague.
             Désolé{e}, je ne peux pas ce soir. :: A natural apology.
    friendly Je pourrai pas venir ce soir, désolé{e} ! :: Spoken style, « ne » dropped: friends and family.
             Ce soir, c'est mort pour moi, désolé{e} ! :: « C'est mort » = no way, slang.
    text     Je peux pas ce soir, dsl :: « Dsl » = désolé(e): texting a friend.
             Ce soir pas possible 😕 :: Quick, honest no in a chat.
  `),

  P('plans', "What time works for you?",
    ["what time suits you", "what time is good for you", "when works for you", "what time would work for you"], `
    formal   Quelle heure vous conviendrait ? :: To a client or an office when setting an appointment.
             À quelle heure seriez-vous disponible ? :: Asks about their availability rather than their preference.
    email    Quel horaire vous conviendrait le mieux ? :: Standard at work.
             Pourriez-vous m'indiquer vos disponibilités ? :: Asking for availability.
    everyday Quelle heure vous arrange ? :: « Arranger » = to suit.
             À quelle heure ça vous va ? :: Spoken « vous »: a plumber, a neighbour, a colleague.
    friendly Quelle heure t'arrange ? :: « T'arrange » = suits you: friends and family.
             Tu préfères quelle heure ? :: Spoken question order, very natural.
    text     T'es dispo à quelle heure ? :: « Dispo » = disponible: texting friends.
             Quelle heure pour toi ? :: Shortest version for a chat.
  `),

  P('plans', "I'm on my way.",
    ["i am on my way", "on my way", "i'm coming", "i'm on the way"], `
    formal   Je suis en route. :: Neutral and correct.
             Je suis en chemin, j'arrive bientôt. :: Calling ahead to a client, a doctor or a host.
    email    Je suis en chemin et serai là sous peu. :: A written message to a client or colleague you say « vous » to.
             Je serai là dans une dizaine de minutes. :: Giving a time.
    everyday J'arrive. :: « J'arrive » = I'm coming, I'm on my way.
             J'arrive dans cinq minutes. :: Giving a time.
    friendly Je suis en route, j'arrive ! :: Calling friends who are waiting for you.
             J'arrive, je suis presque là ! :: “Almost there!”
    text     En route ! :: The classic message, even when you've only just left.
             J'arrive dans 5 min :: Digits are normal in texts.
  `),

  P('plans', "Sorry, I'm running late.",
    ["sorry i am running late", "i'm running late", "sorry i'll be late", "i'm going to be late", "sorry i'm late"], `
    formal   Veuillez m'excuser, je vais avoir un peu de retard. :: Calling a client, an interviewer or an official.
             Je vous prie de m'excuser, je serai légèrement en retard. :: Very respectful: an interview, a senior person.
    email    Je vous prie de m'excuser, j'aurai un peu de retard. :: Message or email to the people waiting for you at work.
             Je vous informe que j'aurai environ dix minutes de retard. :: Giving details.
    everyday Désolé{e}, je suis en retard. :: Said on arrival, to anyone.
             Excusez-moi, j'ai un peu de retard. :: Calling ahead to a shop, a doctor or a colleague.
    friendly Désolé{e}, je suis à la bourre ! :: « À la bourre » = running late, casual.
             J'ai un peu de retard, désolé{e} ! :: Calling or messaging friends.
    text     Dsl, chuis en retard :: « Chuis » = je suis, spelled as spoken.
             En retard, dsl 🙏 :: Fastest text while rushing.
  `),

  // ── Travel & hotels ────────────────────────────────────────────
  P('travel', "I'd like to cancel my reservation.",
    ["i would like to cancel my reservation", "i want to cancel my reservation", "i'd like to cancel my booking", "i want to cancel my booking", "i need to cancel my reservation"], `
    formal   Je souhaiterais annuler ma réservation. :: Calling a hotel or a restaurant: « souhaiterais » is very courteous.
             Je vous prie de bien vouloir annuler ma réservation. :: A formal written request.
    email    Je vous écris afin d'annuler ma réservation. :: Add your booking number and dates.
             Pourriez-vous procéder à l'annulation de ma réservation ? :: A formal request.
    everyday Je voudrais annuler ma réservation. :: At the desk or on the phone with a hotel or restaurant.
             Est-ce que je peux annuler ma réservation ? :: Asking if it's possible.
    friendly Je voudrais annuler ma résa. :: « Résa » = réservation, casual.
             Je dois annuler ma résa. :: “I have to cancel.”
    text     Bonjour, je voudrais annuler ma réservation svp :: Still « vous » (svp): you're writing to a business.
             Annulation de ma résa svp :: « Résa » = réservation: an SMS to a small business.
  `),

  P('travel', "I'd like to book a room for two nights.",
    ["i would like to book a room for two nights", "i want to book a room for two nights", "i'd like a room for two nights", "do you have a room for two nights"], `
    formal   Je souhaiterais réserver une chambre pour deux nuits. :: Calling or emailing a hotel: very courteous.
             Serait-il possible de réserver une chambre pour deux nuits ? :: A polite question.
    email    Je vous contacte afin de réserver une chambre pour deux nuits. :: A written booking.
             Auriez-vous une chambre disponible pour deux nuits ? :: Checking availability.
    everyday Je voudrais réserver une chambre pour deux nuits. :: At a hotel desk or on the phone.
             Vous avez une chambre pour deux nuits ? :: Asking at reception.
    friendly Je voudrais une chambre pour deux nuits. :: Relaxed, at a small guesthouse or a campsite.
             Il vous reste une chambre pour deux nuits ? :: “Do you have a room left?”
    text     Bonjour, vous auriez une chambre pour 2 nuits ? :: Still « vous » with a hotel.
             Chambre dispo pour 2 nuits ? :: SMS or WhatsApp to a B&B or a holiday rental host.
  `),

  P('travel', "What time is check-out?",
    ["what time is checkout", "when is check out", "when is checkout", "what time do we have to check out"], `
    formal   À quelle heure faut-il libérer la chambre ? :: « Libérer la chambre » = to check out.
             Pourriez-vous me dire à quelle heure je dois libérer la chambre ? :: At the reception of a nice hotel.
    email    Pourriez-vous m'indiquer l'heure de départ ? :: Emailing the hotel before your stay.
             À quelle heure le départ est-il prévu ? :: Short written question to a hotel or a host.
    everyday Le départ, c'est à quelle heure ? :: Asking at the reception desk.
             On doit libérer la chambre à quelle heure ? :: « Libérer la chambre » = check out (vacate the room).
    friendly On doit partir à quelle heure ? :: With travel companions.
             Faut rendre la chambre à quelle heure ? :: Asking your travel companions.
    text     Check-out à quelle heure ? :: « Check-out » is understood in hotels.
             Départ à quelle heure ? :: WhatsApp to a rental host.
  `),

  P('travel', "Is breakfast included?",
    ["is breakfast included in the price", "does the price include breakfast", "is the breakfast included"], `
    formal   Le petit-déjeuner est-il inclus ? :: Formal inversion.
             Le petit-déjeuner est-il compris dans le prix ? :: Booking by phone, or at the reception of a hotel.
    email    Pourriez-vous me confirmer si le petit-déjeuner est inclus ? :: Email to the hotel before booking.
             Le tarif inclut-il le petit-déjeuner ? :: Short written question, polished.
    everyday Le petit-déjeuner est compris ? :: At the hotel desk.
             Est-ce que le petit-déjeuner est inclus ? :: Clear.
    friendly Le petit-déj est compris ? :: « Petit-déj » is the casual short form.
             Il y a le petit-déj ? :: « Petit-déj » = petit-déjeuner: with your travel companions.
    text     Petit-déj inclus ? :: Telegraphic.
             Ptit déj compris ? :: A very casual spelling.
  `),

  P('travel', "Where is the train station?",
    ["where's the train station", "where is the station", "how do i get to the train station", "where is the nearest train station"], `
    formal   Excusez-moi, pourriez-vous m'indiquer la gare ? :: A polite question to a stranger.
             Pardon, sauriez-vous où se trouve la gare ? :: Stopping an older person in the street.
    email    Pourriez-vous m'indiquer comment rejoindre la gare ? :: Asking for directions in writing.
             Quel est le meilleur moyen de rejoindre la gare ? :: Asking for the best route.
    everyday Excusez-moi, où est la gare ? :: Asking anyone in the street.
             La gare, c'est par où ? :: “Which way is the station?”
    friendly Tu sais où est la gare ? :: With a friend.
             La gare, c'est loin ? :: “Is the station far?”
    text     C'est où la gare ? :: Texting a friend who knows the town.
             Tu m'envoies l'adresse de la gare ? :: Asking by text.
  `),

  P('travel', "How much is a ticket to Paris?",
    ["how much is a ticket for paris", "how much does a ticket to paris cost", "what's the price of a ticket to paris"], `
    formal   Combien coûte un billet pour Paris, s'il vous plaît ? :: At the ticket office.
             Pourriez-vous me dire le prix d'un billet pour Paris ? :: On the phone with a travel agency or station staff.
    email    Pourriez-vous m'indiquer le prix d'un billet pour Paris ? :: Emailing a travel agency or a coach company.
             Quel est le tarif d'un billet pour Paris ? :: « Tarif » = fare: written enquiries.
    everyday C'est combien, un billet pour Paris ? :: At the ticket counter, spoken.
             Un billet pour Paris, c'est combien ? :: Topic first: very common in speech.
    friendly Tu sais combien coûte un billet pour Paris ? :: With a friend.
             Ça coûte combien, un billet pour Paris ? :: Asking a friend who has made the trip.
    text     Combien le billet pour Paris ? :: Telegraphic.
             Billet pour Paris, ça coûte combien ? :: Texting a friend.
  `),

  P('travel', "Could you call a taxi for me?",
    ["can you call me a taxi", "could you call me a taxi", "can you call a taxi for me", "could you get me a taxi"], `
    formal   Pourriez-vous m'appeler un taxi, s'il vous plaît ? :: A polite request at a hotel or restaurant.
             Auriez-vous l'amabilité de m'appeler un taxi ? :: Extra courteous.
    email    Pourriez-vous me réserver un taxi ? :: A written request.
             Serait-il possible de réserver un taxi pour 18 h ? :: Giving a time.
    everyday Vous pouvez m'appeler un taxi ? :: At a hotel desk or in a restaurant.
             Vous pourriez m'appeler un taxi, s'il vous plaît ? :: A little more polite: hotel reception.
    friendly Tu peux m'appeler un taxi ? :: Asking a friend or relative.
             Tu m'appelles un taxi ? :: Very casual, said as a question.
    text     Tu peux me commander un taxi ? :: « Commander » = book, by app or by phone.
             Taxi stp ! :: Only with people close to you.
  `),

  // ── Restaurants & cafés ────────────────────────────────────────
  P('food', "A table for two, please.",
    ["table for two please", "a table for two", "do you have a table for two", "can we get a table for two"], `
    formal   Bonsoir, auriez-vous une table pour deux personnes ? :: Polite, at a restaurant.
             Bonsoir, nous souhaiterions une table pour deux. :: Arriving at a smart restaurant in the evening.
    email    Je souhaiterais réserver une table pour deux personnes. :: For booking by email.
             Serait-il possible de réserver une table pour deux ce soir ? :: Booking for tonight.
    everyday Une table pour deux, s'il vous plaît. :: Arriving at any restaurant or café.
             Vous avez une table pour deux ? :: Asking.
    friendly Pour deux, s'il vous plaît ! :: Short and natural at a café.
             On est deux ! :: “There are two of us!”
    text     Bonjour, une table pour 2 svp ? :: Messaging a restaurant.
             Table pour 2 ce soir ? :: Messaging a small restaurant on WhatsApp or Instagram.
  `),

  P('food', "Could we have the check, please?",
    ["can we have the check please", "the check please", "could we have the bill please", "can i have the bill please", "the bill please"], `
    formal   Pourrions-nous avoir l'addition, s'il vous plaît ? :: Polite, in a restaurant.
             Excusez-moi, pourrions-nous avoir l'addition ? :: Polite, catching the waiter's attention.
    email    Pourriez-vous m'envoyer la facture du repas ? :: For a work meal, ask for the invoice.
             Merci de m'adresser la note du déjeuner. :: Asking for the bill afterwards by email.
    everyday L'addition, s'il vous plaît. :: The usual way.
             On peut avoir l'addition ? :: Casual cafés and bistros.
    friendly On demande l'addition ? :: Suggesting it to friends.
             On y va ? Je demande l'addition. :: “Shall we go?”
    text     On partage l'addition ? :: Splitting the bill, by text.
             Je te dois combien pour le resto ? :: “How much do I owe you?”
  `),

  P('food', "I'm allergic to nuts.",
    ["i am allergic to nuts", "i have a nut allergy"], `
    formal   Je suis allergique aux fruits à coque. :: « Fruits à coque » = tree nuts; peanuts are « arachides ».
             Je dois vous signaler que je suis allergique aux fruits à coque. :: Making sure the staff know.
    email    Je vous informe que je suis allergique aux fruits à coque. :: Telling a host or a caterer.
             Pour information, je suis allergique aux fruits à coque. :: A heads-up before an event.
    everyday Je suis allergique aux noix. :: Everyday speech uses « noix » for nuts in general.
             Il y a des noix dans ce plat ? Je suis allergique. :: Asking a waiter.
    friendly Je suis allergique aux noix, fais gaffe ! :: « Fais gaffe » = be careful.
             Attention, pas de noix pour moi ! :: A friendly reminder.
    text     Attention, je suis allergique aux noix ! :: Texting a host.
             Rappel : allergique aux noix 🥜 :: Reminding friends before they cook for you.
  `),

  P('food', "What do you recommend?",
    ["what would you recommend", "what do you suggest", "any recommendations", "what's good here"], `
    formal   Que me recommanderiez-vous ? :: Asking the waiter in a nice restaurant.
             Quel plat me conseilleriez-vous ? :: Polite, in a restaurant.
    email    Auriez-vous des recommandations ? :: Emailing a hotel concierge or a host.
             Que nous conseilleriez-vous ? :: Asking for a group.
    everyday Qu'est-ce que vous me conseillez ? :: Asking the waiter or a shop assistant.
             Qu'est-ce qui est bon ici ? :: “What's good here?”
    friendly Tu me conseilles quoi ? :: Asking a friend who knows the place.
             Tu prendrais quoi, toi ? :: “What would you have?”
    text     Tu conseilles quoi ? :: Texting a friend for restaurant ideas.
             Une idée de resto ? :: “Any restaurant idea?”
  `),

  P('food', "Can I pay by card?",
    ["can i pay with a card", "can i pay by credit card", "do you take cards", "do you accept cards", "can i pay with card"], `
    formal   Est-il possible de payer par carte ? :: Before ordering in a smart place.
             Acceptez-vous les cartes bancaires ? :: A polite question.
    email    Le paiement par carte est-il accepté ? :: Email or online form to a business.
             Proposez-vous le paiement par carte ? :: Written question to a supplier or a venue.
    everyday Je peux payer par carte ? :: At the till, anywhere.
             C'est possible par carte ? :: Shorter, said at the till.
    friendly C'est bon si je paie par carte ? :: Asking a friend who's selling you something.
             Ils prennent la carte ici ? :: Asking a friend.
    text     Ils prennent la CB ? :: « CB » = carte bancaire.
             CB acceptée ? :: « CB » = carte bancaire: message to a small business.
  `),

  // ── Shopping ───────────────────────────────────────────────────
  P('shopping', "How much does this cost?",
    ["how much is this", "how much is it", "what does this cost", "how much does it cost"], `
    formal   Combien cela coûte-t-il, s'il vous plaît ? :: In a smart shop or with an antique dealer.
             Pourriez-vous me dire le prix de cet article ? :: Pointing at an item in a shop.
    email    Pourriez-vous m'indiquer le prix ? :: Emailing or messaging a seller.
             Pourriez-vous m'envoyer un devis ? :: For services: “a quote”.
    everyday C'est combien ? :: Markets, shops, anywhere: the most common question.
             Combien ça coûte ? :: Spoken and neutral.
    friendly Ça coûte combien ? :: Asking a friend about something they bought.
             T'as payé combien ? :: “How much did you pay?”, to a friend.
    text     Bonjour, il est à combien ? :: A typical message to a seller online.
             Prix ? :: Very short, to a seller.
  `),

  P('shopping', "I'm just looking, thanks.",
    ["just looking thanks", "i'm just browsing", "just browsing thanks", "i am just looking"], `
    formal   Je regarde simplement, merci. :: Polite to shop staff.
             Merci, je ne fais que regarder. :: Answering a shop assistant in a smart shop.
    email    Je me renseigne pour le moment, merci. :: Replying to a seller by email: “just enquiring”.
             Merci, je reviendrai vers vous si besoin. :: Ending a sales conversation politely.
    everyday Je regarde, merci. :: Answering a shop assistant anywhere.
             Je jette un coup d'œil, merci. :: “I'm having a look”: very common in shops.
    friendly Je jette juste un œil, merci ! :: Relaxed, at a market stall.
             Je fais juste un tour ! :: “Just browsing”: casual shops.
    text     Je regarde juste pour l'instant :: Replying to a seller's message.
             Je réfléchis, merci ! :: “I'm thinking about it.”
  `),

  P('shopping', "Do you have this in another size?",
    ["do you have this in a different size", "do you have another size", "do you have it in another size", "is there another size"], `
    formal   Auriez-vous ce modèle dans une autre taille ? :: Asking a shop assistant in a clothes shop.
             Ce modèle existe-t-il dans une autre taille ? :: Asks whether the size exists at all.
    email    Ce modèle est-il disponible dans une autre taille ? :: Email or chat with an online shop.
             Pourriez-vous me confirmer si cet article existe en taille M ? :: Asking for a specific size.
    everyday Vous l'avez dans une autre taille ? :: Holding the item in a shop.
             Vous avez la taille au-dessus ? :: “The next size up?”
    friendly Ils l'ont dans une autre taille ? :: Asking a friend while shopping.
             Tu crois qu'ils l'ont en plus grand ? :: “In a bigger size?”
    text     Dispo dans une autre taille ? :: Messaging a seller.
             Vous l'avez en M ? :: Messaging a seller with a size.
  `),

  P('shopping', "Can I return this?",
    ["can i return it", "is it possible to return this", "can this be returned"], `
    formal   Est-il possible de retourner cet article ? :: At customer service, with the receipt.
             Puis-je retourner cet article ? :: Courteous, at the till.
    email    Je souhaiterais retourner cet article. :: Email to an online shop's customer service.
             Quelles sont les conditions de retour ? :: Asking about the return policy.
    everyday Je peux le rendre ? :: Asking at the till when you buy.
             C'est possible de le rendre ? :: Asking about the return policy.
    friendly Tu crois que je peux le rendre ? :: Asking a friend.
             Je vais le rendre, je crois. :: “I think I'll return it.”
    text     Je peux le retourner ? :: Messaging a seller.
             Retour possible ? :: Message to a seller on a marketplace app.
  `),

  // ── Problems & emergencies ─────────────────────────────────────
  P('help', "I need help.",
    ["i need some help", "can you help me", "could you help me", "please help me", "help me please"], `
    formal   Pourriez-vous m'aider, s'il vous plaît ? :: Asking a stranger or an official.
             Excusez-moi, j'aurais besoin d'aide. :: Asking a stranger, a staff member or the police.
    email    J'aurais besoin de votre aide. :: The conditional « j'aurais » softens the request.
             Pourriez-vous m'apporter votre aide sur ce point ? :: A work request.
    everyday J'ai besoin d'aide. :: In an emergency, shout « Au secours ! ».
             Vous pouvez m'aider ? :: Asking a passer-by or a shop assistant.
    friendly Tu peux m'aider ? :: Asking a friend, a relative or a close colleague.
             J'ai besoin d'un coup de main ! :: « Un coup de main » = a hand.
    text     Tu peux m'aider stp ? :: Texting a friend.
             Besoin d'aide ! :: Urgent text to someone close.
  `),

  P('help', "I've lost my phone.",
    ["i lost my phone", "i have lost my phone", "i can't find my phone"], `
    formal   Excusez-moi, j'ai perdu mon téléphone. :: Asking for help.
             J'ai égaré mon téléphone. :: « Égarer » = to misplace, formal.
    email    Je vous signale la perte de mon téléphone. :: “I'm reporting the loss of my phone.”
             Je vous informe que j'ai perdu mon téléphone professionnel. :: Telling work.
    everyday J'ai perdu mon téléphone. :: Telling staff, the police or a friend.
             Je ne trouve plus mon téléphone. :: “I can't find my phone.”
    friendly J'ai perdu mon tel ! :: « Tel » = téléphone, casual.
             Je retrouve plus mon portable ! :: « Portable » = mobile phone.
    text     J'ai paumé mon tel :: « Paumer » = to lose, slang.
             Tel perdu 😩 :: Message from a borrowed phone or a laptop.
  `),

  P('help', "Can you call a doctor?",
    ["could you call a doctor", "please call a doctor", "call a doctor please", "i need a doctor"], `
    formal   Pourriez-vous appeler un médecin, s'il vous plaît ? :: Emergency numbers: 112 across Europe, 15 for medical help in France.
             Il faut appeler un médecin, s'il vous plaît. :: Urgent but polite.
    email    Pourriez-vous me recommander un médecin ? :: Writing ahead: ask for a recommendation.
             Je souhaiterais prendre rendez-vous avec un médecin. :: Booking an appointment.
    everyday Vous pouvez appeler un médecin ? :: Asking hotel or shop staff.
             Appelez un médecin, vite ! :: Urgent.
    friendly Tu peux appeler un médecin ? :: Asking a friend or relative.
             Appelle un médecin, vite ! :: Urgent.
    text     Appelle un médecin stp :: Texting someone close; in an emergency call 15 or 112.
             Urgent, appelle un médecin :: When it's really urgent.
  `),

  P('help', "Where is the nearest pharmacy?",
    ["where's the nearest pharmacy", "is there a pharmacy nearby", "where can i find a pharmacy", "where is a pharmacy"], `
    formal   Excusez-moi, où se trouve la pharmacie la plus proche ? :: A polite question to a stranger.
             Pourriez-vous m'indiquer la pharmacie la plus proche ? :: Asking hotel staff or an older passer-by.
    email    Pourriez-vous m'indiquer une pharmacie à proximité ? :: Writing to a hotel or your host.
             Y a-t-il une pharmacie près de l'hôtel ? :: Asking a hotel.
    everyday Où est la pharmacie la plus proche ? :: Asking anyone in the street.
             Il y a une pharmacie près d'ici ? :: “Is there a pharmacy near here?”: very common.
    friendly Tu sais où il y a une pharmacie ? :: With a friend.
             Y a une pharmacie dans le coin ? :: « Dans le coin » = around here.
    text     Pharmacie la plus proche ? :: Telegraphic.
             Une pharmacie ouverte près de toi ? :: Asking a local friend by text.
  `),

  P('help', "It's not working.",
    ["it doesn't work", "it does not work", "it is not working", "this isn't working", "this doesn't work"], `
    formal   Cela ne fonctionne pas. :: Reporting a problem to hotel staff or customer service.
             Il semble y avoir un problème de fonctionnement. :: Tactful.
    email    Je vous signale un dysfonctionnement. :: A formal way to report a problem.
             L'appareil ne fonctionne plus, pourriez-vous intervenir ? :: Asking for a repair.
    everyday Ça ne marche pas. :: Anywhere: the most common way to say it.
             Ça ne fonctionne pas. :: Natural, a bit neutral.
    friendly Ça marche pas ! :: Dropping « ne » in speech.
             C'est en panne ! :: “It's broken down!”
    text     Ça bug :: « Ça bug » = it's glitching.
             Marche pas 😤 :: Frustrated text to a friend.
  `),

  // ── Opinions & feelings ────────────────────────────────────────
  P('feelings', "That's a great idea!",
    ["that is a great idea", "great idea", "what a great idea", "good idea"], `
    formal   C'est une excellente idée. :: Replying to a client or someone senior.
             Votre idée me paraît excellente. :: Formal praise for someone's proposal.
    email    C'est une excellente proposition. :: Replying to a proposal by email.
             Excellente initiative ! :: Praising a colleague's initiative.
    everyday C'est une super idée ! :: With anyone, spoken.
             Bonne idée ! :: Quick, positive reply.
    friendly Trop bonne idée ! :: « Trop » = really, casual.
             Génial, j'adore l'idée ! :: Enthusiastic.
    text     Grave bonne idée ! :: « Grave » = totally, slang.
             Top ! 👍 :: Approving a plan in a group chat.
  `),

  P('feelings', "I'm not sure.",
    ["i am not sure", "not sure", "i'm not certain"], `
    formal   Je n'en suis pas certain{e}. :: Meetings, clients, interviews.
             Je ne saurais vous le dire. :: Formal: “I couldn't say.”
    email    Je ne suis pas en mesure de vous le confirmer pour le moment. :: “I can't confirm that yet”, polite at work.
             Je vérifie et je reviens vers vous. :: Promising to check.
    everyday Je ne suis pas sûr{e}. :: Neutral: works with anyone.
             Je ne sais pas trop. :: “Not really sure.”
    friendly J'sais pas trop. :: Spoken form of « je ne sais pas trop ».
             Aucune idée ! :: “No idea!”
    text     Jsp trop :: « Jsp » = je sais pas.
             Bonne question 🤷 :: When a friend asks something you don't know.
  `),

  P('feelings', "I don't think so.",
    ["i do not think so", "i doubt it"], `
    formal   Je ne le pense pas. :: Disagreeing politely with a client or an official.
             Je ne crois pas, non. :: Softer “no”: spoken and courteous.
    email    Je ne pense pas que ce soit le cas. :: Polite correction in a work email.
             Il ne me semble pas. :: Tactful disagreement.
    everyday Je ne crois pas. :: Neutral: works with anyone.
             Je ne pense pas. :: Same meaning: « penser » or « croire ».
    friendly Je crois pas. :: Dropping « ne » in speech.
             Bof, je pense pas. :: « Bof » = meh.
    text     Jpense pas :: Spoken spelling of « je pense pas ».
             Pas sûr{e} 🤔 :: Doubtful reply in a chat.
  `),

  P('feelings', "I'm really happy for you.",
    ["i am really happy for you", "i'm so happy for you", "i'm very happy for you", "happy for you"], `
    formal   Je suis sincèrement {heureux|heureuse} pour vous. :: Congratulating a client, a boss or an older person.
             Je me réjouis sincèrement pour vous. :: Elegant, for cards and formal speeches.
    email    Je suis ravi{e} pour vous. :: Replying to a colleague's good news by email.
             Toutes mes félicitations, je suis ravi{e} pour vous. :: Congratulating.
    everyday Je suis vraiment content{e} pour vous. :: Neighbours, colleagues, acquaintances.
             Ça me fait vraiment plaisir pour vous. :: Warmer: shows you are touched.
    friendly Je suis trop content{e} pour toi ! :: « Trop » = so: friends and family.
             Ça me fait trop plaisir pour toi ! :: Enthusiastic, for close friends.
    text     Trop content{e} pour toi !! :: Reply to a friend's good news.
             Trop bien pour toi 🥳 :: Party emoji for big news.
  `),

  P('feelings', "Don't worry about it.",
    ["don't worry", "do not worry about it", "don't worry about that"], `
    formal   Ne vous inquiétez pas. :: Reassuring a client, a customer or an older person.
             Ne vous en faites pas, ce n'est rien. :: Reassuring.
    email    Je vous rassure, ce n'est pas un problème. :: Reassuring a client or colleague in writing.
             Aucune inquiétude à avoir. :: Reassuring at work.
    everyday Ne vous en faites pas. :: Reassuring someone you say « vous » to.
             Ce n'est pas grave. :: “It's no big deal”: when someone apologises.
    friendly T'inquiète pas ! :: Very common with friends.
             Te prends pas la tête ! :: “Don't stress about it!”
    text     Tkt ! :: « Tkt » = t'inquiète.
             Tkt, c'est rien :: « Tkt » = t'inquiète: text reply to an apology.
  `),

  P('feelings', "I miss you.",
    ["miss you", "i really miss you", "i miss you so much"], `
    formal   Vous me manquez. :: In French the person missed is the subject: « tu me manques » = I miss you.
             Votre présence me manque. :: In a letter to an older relative or a mentor.
    email    Vous nous manquez beaucoup. :: “We miss you”, to a former colleague.
             Nos échanges me manquent. :: To a former colleague: “I miss our conversations.”
    everyday Tu me manques. :: Natural (usually said with « tu »).
             Tu me manques beaucoup. :: Family and partners, calm and sincere.
    friendly Tu me manques trop ! :: Friends and family, with feeling.
             Il me tarde de te revoir ! :: “I can't wait to see you again!”
    text     Tu m'manques ! :: Spoken spelling.
             Tu me manques ❤️ :: Partner or family, in a text.
  `),

  // ── Phone & messages ───────────────────────────────────────────
  P('phone', "Can you call me back?",
    ["could you call me back", "please call me back", "call me back please"], `
    formal   Pourriez-vous me rappeler, s'il vous plaît ? :: Voicemail for a client, an office or a doctor.
             Auriez-vous l'amabilité de me rappeler ? :: Very courteous voicemail to someone senior.
    email    Pourriez-vous me rappeler au moment qui vous conviendra ? :: Email asking a contact to call when it suits them.
             Pourriez-vous me rappeler dans la journée ? :: Asking for a call today.
    everyday Vous pouvez me rappeler ? :: Spoken request to someone you say « vous » to.
             Vous pourriez me rappeler, s'il vous plaît ? :: Voicemail for a business, a landlord or a plumber.
    friendly Tu peux me rappeler ? :: Voicemail or message to a friend or relative.
             Rappelle-moi quand tu peux ! :: Not urgent: friends and family.
    text     Rappelle-moi stp :: Text after a missed call.
             Tu peux m'appeler ? 📞 :: When it's easier to talk than to text.
  `),

  P('phone', "I'll text you later.",
    ["i will text you later", "i'll message you later", "text you later", "i'll send you a message later"], `
    formal   Je vous enverrai un message plus tard. :: Ending a call with a client or an official.
             Je vous recontacterai par message. :: Promising to follow up in writing.
    email    Je vous recontacterai plus tard dans la journée. :: Email or message to a client or colleague.
             Je vous écris plus tard dans la journée. :: Simpler, still professional.
    everyday Je vous envoie un message plus tard. :: Spoken, to someone you say « vous » to.
             Je vous écris plus tard. :: Shorter: “I'll write to you later.”
    friendly Je t'envoie un texto plus tard. :: « Texto » or « SMS » both work.
             Je t'écris plus tard ! :: To a friend, before hanging up.
    text     Je t'écris + tard :: « + » = plus, in messages.
             Je te texte plus tard :: « Texter » is common.
  `),

  P('phone', "Who's calling?",
    ["who is calling", "who's speaking", "who is this", "who's this"], `
    formal   Qui est à l'appareil, s'il vous plaît ? :: Formal, on the phone.
             À qui ai-je l'honneur ? :: Very formal: “To whom do I have the honour?”
    email    Pourriez-vous vous présenter ? :: Asking who wrote to you.
             Pourriez-vous me rappeler à quel sujet vous me contactez ? :: Asking what it's about.
    everyday C'est de la part de qui ? :: What a receptionist says: “May I ask who's calling?”
             Qui est-ce ? :: At the door or on the intercom.
    friendly C'est qui ? :: Spoken: at home, when a friend or relative calls.
             Allô, c'est qui ? :: Answering the phone casually.
    text     Bonjour, qui est-ce ? :: Replying to a text from a number you don't know.
             Désolé{e}, j'ai pas ton numéro, c'est qui ? :: “I don't have your number saved.”
  `),
];

/** French with the speaker's gender applied: 'm', 'f' or 'both'. */
export function gendered(s, gender = 'both') {
  return s
    .replace(/\{([^{}|]*)\|([^{}]*)\}/g, (_, m, f) => (gender === 'm' ? m : gender === 'f' ? f : `${m}/${f}`))
    .replace(/\{([^{}]*)\}/g, (_, suffix) => (gender === 'm' ? '' : gender === 'f' ? suffix : `(${suffix})`));
}

/** French typography for display: narrow spaces before ? ! ; and inside « », curly apostrophes. */
export function typo(s) {
  return s
    .replace(/'/g, '’')
    .replace(/ :/g, '\u00a0:')
    .replace(/ ([?!;»])/g, '\u202f$1')
    .replace(/« /g, '«\u202f');
}

export const categoryLabel = Object.fromEntries(CATEGORIES);
