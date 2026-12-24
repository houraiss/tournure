# Tournure: offline English ⇄ French

**Open the app: https://houraiss.github.io/tournure/** and tap **Download app** to install it
on your phone.

A small installable web app (PWA) for iPhone, Android, laptops and desktops. Type or speak a
sentence and get versions for each context: Formal, Work email, Everyday, Friendly and Text
message, plus Same tone, Business, Customers, Social media and Slang with the AI writer. It works
both ways (English → French and French → English). After a one-time setup it needs no
internet: everything runs on the device, and nothing you type or say is sent anywhere.

On Android phones and computers it can also use an **AI writer**: a small language model that
runs on the device and writes each version the way a native speaker would say it, instead of
word for word. It also fixes spelling, suggests the best context, offers other ways to say the
sentence, and writes down what you say.

"Tournure" (French for a turn of phrase) is a working name.

## What it does

- **AI writer (Android and computers).** Gemma 4, Google DeepMind's on-device model, runs on
  the device's graphics chip through Google's LiteRT-LM runtime (WebGPU). It comes in two
  sizes: **Standard** (E2B, 2.4 GB), the default on phones, and **Best quality** (E4B, 3.4 GB),
  the default on computers. E4B writes more natural and more varied French and picks contexts
  better, at about half the speed. You can keep one or both (Settings → AI writer → Model).
  For any sentence outside the phrasebook it writes three versions per context with a tip
  each, keeping the meaning and the intention rather than the words: "Let me know when
  you're free to catch up" becomes « Dis-moi quand tu es libre pour qu'on se voie », where the
  quick translator wrote « libre de rattraper votre retard ». The context shown first is written
  first and appears word by word; the others follow. While it writes, the quick translation
  below is shown as a draft. It is also used for the meaning check, and in place of the AI
  writer if that ever stops. It's a one-time download (Settings → AI writer) that you can
  pause and resume. It is checked against its SHA-256 and then works offline. The
  instructions and examples it is given are in `app/js/ai-prompt.js`.
- **Faithful, not filtered.** The AI writer keeps every part of the message (greetings, the
  people addressed, jokes, emojis) and never adds or repeats anything. Slang, swearing and
  insults keep their strength: only Formal, Work email, Business and Customers change the
  wording, and keep the meaning. If the model's own safety training refuses a crude sentence
  anyway, the app asks again in a way it answers.
- **It reads your sentence first** (Settings → AI writer → Check my sentence first):
  - **Did you mean:** spelling and grammar fixes, with the changed words marked, to use or
    copy. Slang, shorthand and contractions are not treated as mistakes.
  - **Best fit:** the context that suits the sentence (for example Customers for a refund
    apology, Business for a quote) is marked with a spark and written early. Without the AI
    writer, a quick word-based guess does this (`app/js/detect.js`).
  - **Other ways to say it:** three rephrasings in the same language, to translate or copy.
  - **Understood as:** what the AI writer took the sentence to mean.
- **Ten contexts.** Formal, Work email, Everyday, Friendly and Text message are in the
  phrasebook too; Same tone (your own tone, in natural words), Business (B2B), Customers (B2C),
  Social media and Slang come with the AI writer. Each chip shows its own first version, then
  "More ways", each with a tip on when it fits best. **Write again** asks for new versions.
  Settings → Contexts hides the ones you don't use, and **Your instructions** (for example "Use
  Québec French") applies to every version.
- **Voice input.** The microphone button records up to 30 seconds. With the AI writer, the same
  model writes down what you said, on the device (about 6 seconds for a sentence, in English or
  French), then translates it. Without it, the browser's own speech recognition is used only if
  it runs on the device; otherwise the app suggests your keyboard's microphone key.
- **Laptops and desktops.** A navigation rail, the text box beside the results, grids for the
  phrasebook, saved items and settings, and keyboard shortcuts: Ctrl+Enter (⌘+Enter on a Mac)
  translates, / jumps to the text box, Esc stops a recording. On phones the context chips
  scroll sideways in one row. Chrome and Edge can install it as a desktop app.
- **Live examples.** "See it in an email / a text message / a conversation" shows the main
  version inside a mock email (with greeting and sign-off), a text bubble, or a short scene.
- **Phrasebook.** 82 everyday sentences written by hand, with two to four versions per
  context and a tip for each (`app/js/phrasebook.js`).
- **Common phrases.** Greetings, thanks, "no problem", "see you tomorrow", condolences,
  short replies such as "not yet" or "me too", and so on: hand-written tables in both
  languages (`app/js/formulas.js`).
- **Any other sentence, without the AI writer.** Translated on the device by Mozilla's
  Bergamot engine (WebAssembly), then rewritten for each context. The rewriting handles:
  - tu / vous;
  - formal and casual wording, and texting style;
  - requests, questions, promises, opinions, apologies, sympathy and wishes;
  - grammar fixes: agreement, elision, possessives, and no "que" framing on sentences
    without a verb.
- **Messages built from phrases.** If every sentence you type is in the phrasebook
  ("Hi! Sorry for the late reply. Best regards,"), you get the whole message in each context.
- **Meaning check.** The main version is translated back and compared with what you wrote:
  passed, close, or reads differently.
- **tu / vous badges, "I'm writing as"** (désolé / désolée), Listen, Copy, Save, Recent, a
  searchable phrasebook, and a **theme** setting (Auto, Light, Dark) at the top of Settings.

## Install it on your phone

1. Open https://houraiss.github.io/tournure/ in **Safari** (iPhone) or **Chrome** (Android).
2. Tap **Download app**. It is on the Translate screen, and in Settings → Install & storage.
   - **Android:** confirm Chrome's install prompt. If none appears, use the menu ⋮ → Install app.
   - **iPhone:** the app shows the steps: Share (on recent iOS, tap ••• first) → Add to Home
     Screen → Add.
3. Open Tournure from its new icon. Go to **Settings → Offline packs → Download** (53 MB, once).
   On iPhone, do this inside the installed app: it keeps its own storage, separate from Safari.
4. **Android and computers:** for natural versions of any sentence, spelling fixes and voice
   input, also get **Settings → AI writer → Download** (once; Wi-Fi recommended). Choose
   **Standard** (Gemma 4 E2B, 2.4 GB) or **Best quality** (Gemma 4 E4B, 3.4 GB, for computers).
   On a phone it needs a recent model with about 8 GB of memory, in Chrome. On iPhone this
   section explains why it isn't available (see Known limits).
5. Turn on airplane mode and translate something to check it works offline.

## Run it on this computer

```powershell
python scripts/serve.py
```

Then open http://127.0.0.1:8080. The engine and models are in `app/`. On a fresh copy, or to
check them, `python scripts/fetch_assets.py` downloads them again (about 58 MB) and checks every
file against its published SHA-256 hash.

To test the AI writer without downloading it from Hugging Face each time, put
`gemma-4-E2B-it-gpu.litertlm` (from https://huggingface.co/litert-community/gemma-4-E2B-it-litert-lm)
in `app/models/llm/`, and `gemma-4-E4B-it-gpu.litertlm` (from
https://huggingface.co/litert-community/gemma-4-E4B-it-litert-lm) in `app/models/llm/e4b/`, at
the commits pinned in `app/js/ai-models.js`. On localhost the app uses those copies instead.
The folder is git-ignored, and `scripts/serve.py` serves byte ranges so a paused download can
resume.

## Publishing an update

Every push to `main` publishes the `app/` folder to GitHub Pages
(`.github/workflows/pages.yml`). Change `VERSION` in `app/sw.js` for each release. Installed
copies then fetch the new files and show "Tournure was updated · Reload".

## Changing things

- **Phrasebook** (`app/js/phrasebook.js`): each entry is
  `P(category, English, [other ways people write it], block)`. Each block line is
  `context   French text :: tip`. The first line of a context is the version shown first, and
  lines that start with spaces add more versions to the same context.
- **Common phrases** (`app/js/formulas.js`): `F(/pattern/, block)` with the same block format.
  `{1}` repeats a captured word, for example the day in "see you {1}".
- **Gender:** write `désolé{e}` or `{heureux|heureuse}`. "I'm writing as" picks the form.
- **Icons:** `python scripts/make_icons.py` redraws them.

## Files

| Path | What it is |
|---|---|
| `app/index.html`, `app/styles.css` | The page and its look (light and dark) |
| `app/js/app.js` | Screens: versions, tips, live examples, install, settings |
| `app/js/phrasebook.js` | The phrasebook |
| `app/js/formulas.js` | Hand-written tables for common phrases, both languages |
| `app/js/variants.js` | Five distinct context versions for any translation |
| `app/js/french.js` | French rules: conjugation, tu ⇄ vous, agreement, styles |
| `app/js/english.js` | English rules: greetings, contractions, styles |
| `app/js/match.js` | Phrasebook matching, meaning check, tu/vous detection |
| `app/js/engine.js` | Offline packs (download, checks, storage) and the translation engine |
| `app/js/ai.js` | The AI writer: can this device run it, which model, download, start, write, check, rephrase, transcribe |
| `app/js/ai-worker.js` | Runs the model in a worker; stores it in parts in the site's private file storage and checks it |
| `app/js/ai-prompt.js` | What the AI writer is asked (instructions, contexts, worked examples) and how its answers are read |
| `app/js/ai-models.js` | The two models (E2B, E4B) and the runtime: files, sizes and hashes |
| `app/js/detect.js` | Smart detect without the AI writer: the likely context from typical words |
| `app/js/voice.js` | Voice input: records the microphone as a 16 kHz WAV for the model |
| `app/js/sha256.js` | SHA-256 in pieces, to check the 2.4 GB model without holding it in memory |
| `app/js/store.js` | Settings, saved items and history (kept on the device) |
| `app/js/packs.js` | List of pack files with sizes and hashes (generated) |
| `app/sw.js`, `app/manifest.webmanifest` | Offline support and install details |
| `app/vendor/bergamot/` | Bergamot translator 0.4.9 (engine) |
| `app/vendor/litert-lm/` | Google's LiteRT-LM 0.21.0 runtime for the AI writer (see its `NOTICE.md`) |
| `app/models/` | English→French and French→English models |
| `scripts/` | Download assets, serve locally, draw icons |

## Licences

- **Bergamot translator** (`app/vendor/bergamot/`): Mozilla Public License 2.0, unmodified.
  Source: https://github.com/browsermt/bergamot-translator
- **Translation models** (`app/models/`): unmodified files from the Bergamot project's public
  model registry (https://bergamot.s3.amazonaws.com/models/index.json). Bergamot project models
  are released under **CC BY-SA 4.0** (https://github.com/browsermt/students/blob/master/LICENSE.md).
  Mozilla's Firefox Translations models are MPL-2.0. The registry doesn't record which project
  each file comes from, so they are treated as CC BY-SA 4.0, credited in `app/models/NOTICE.md`
  and in the app's About section. **Before an app-store release**, switch to Mozilla's MPL-2.0
  models from https://github.com/mozilla/firefox-translations-models. CC BY-SA terms don't sit
  well with store DRM.
- **AI writer models:** Gemma 4 E2B and E4B by Google DeepMind, Apache License 2.0
  (https://gemma.ai/models/gemma-4/model-card/). They aren't stored in this repository: each
  device downloads the unmodified LiteRT-LM build it uses from
  https://huggingface.co/litert-community/gemma-4-E2B-it-litert-lm or
  https://huggingface.co/litert-community/gemma-4-E4B-it-litert-lm.
- **LiteRT-LM** (`app/vendor/litert-lm/`): Apache License 2.0. `NOTICE.md` there lists the
  files and the two small changes made to them.
- The app's own code, phrasebook and icons have no licence yet, which means all rights are
  reserved. Add a `LICENSE` file if you want others to reuse them.

## Known limits

- **AI writer on iPhone:** not available. iPhone browsers don't give a web page enough memory
  for a language model (Safari closes the page well below the ~2 GB this one needs), whatever
  the phone. It works in Chrome or Edge 137+ on a computer, and in Chrome on a recent Android
  phone. On iPhone a native app could run it; that would need a Mac and an Apple developer
  account.
- **AI writer speed** (measured on a laptop's built-in Intel graphics):

  | | Standard (E2B) | Best quality (E4B) |
  |---|---|---|
  | First start after the app opens | about 35 s | about 85 s |
  | Reading the sentence (fixes, best fit) | 3–4 s | 5–11 s |
  | Each context (first words after) | 8–19 s (1 s) | 18–34 s (4 s) |
  | Voice input, one sentence | about 6 s | about 12 s |

  The context shown first, then the best fit, are written first; all ten take a few minutes.
  Turning off "Check my sentence first" saves the reading step.
- **AI writer quality:** French → English versions read naturally. English → French first
  versions are usually natural. With E2B, the second and third are sometimes clumsy or the
  same as the first, and it can slip (for example « on se voit dans un peu » for "see you in a
  bit"). E4B slips less, but can add a small greeting such as « ça va ? ». Their tips can be
  off too. Read the meaning check for anything important: it compares meaning, so it can
  flag a slang word it doesn't know even when the version is right.
- **Very crude sentences:** the model's own safety training sometimes refuses one (E2B more
  than E4B), against its instructions. The app then asks again without its own reading of the
  sentence, which worked in every case tested.

- For sentences outside the phrasebook and phrase tables, rules write the context versions.
  They were checked on many sentences, but they can read a little stiffly. Hand-written
  versions are the most natural.
- The translation model can still make mistakes. The meaning check catches changes of
  meaning, not every grammar slip.
- iPhone: browsers can clear storage for web apps that aren't used for weeks. Installing the
  app and using **Protect** in Settings makes this less likely.
