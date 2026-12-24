# Tournure: offline English ⇄ French

**Open the app: https://houraiss.github.io/tournure/** and tap **Download app** to install it
on your phone.

A small installable web app (PWA) for iPhone, Android and computers. Type a sentence and get
versions for five contexts: Formal, Work email, Everyday, Friendly and Text message. It works
both ways (English → French and French → English). After a one-time setup it needs no
internet: everything runs on the device, and nothing you type is sent anywhere.

On Android phones and computers it can also use an **AI writer**: a small language model that
runs on the device and writes each version the way a native speaker would say it, instead of
word for word.

"Tournure" (French for a turn of phrase) is a working name.

## What it does

- **AI writer (Android and computers).** Gemma 4 E2B, Google DeepMind's 2-billion-parameter
  model, runs on the device's graphics chip through Google's LiteRT-LM runtime (WebGPU).
  For any sentence outside the phrasebook it writes three versions per context with a tip
  each, keeping the meaning and the intention rather than the words: "Let me know when
  you're free to catch up" becomes « Dis-moi quand tu es libre pour qu'on se voie », where the
  quick translator wrote « libre de rattraper votre retard ». The context shown first is written
  first and appears word by word; the others follow. While it writes, the quick translation
  below is shown as a draft. It is also used for the meaning check, and in place of the AI
  writer if that ever stops. It's a one-time 2.4 GB download (Settings → AI writer) that you
  can pause and resume. It is checked against its SHA-256 and then works offline. The
  instructions and examples it is given are in `app/js/ai-prompt.js`.
- **Five contexts, five different versions.** Each context chip shows its own first version,
  then "More ways" (up to three more), each with a tip on when it fits best. The other
  contexts are listed underneath; tap one to make it the main version.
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
4. **Android:** for natural versions of any sentence, also get **Settings → AI writer →
   Download** (2.4 GB, once; Wi-Fi recommended). It needs a recent phone with about 8 GB of
   memory, in Chrome. On iPhone this section explains why it isn't available (see Known limits).
5. Turn on airplane mode and translate something to check it works offline.

## Run it on this computer

```powershell
python scripts/serve.py
```

Then open http://127.0.0.1:8080. The engine and models are in `app/`. On a fresh copy, or to
check them, `python scripts/fetch_assets.py` downloads them again (about 58 MB) and checks every
file against its published SHA-256 hash.

To test the AI writer without downloading it from Hugging Face each time, put
`gemma-4-E2B-it-gpu.litertlm` (from https://huggingface.co/litert-community/gemma-4-E2B-it-litert-lm,
the commit pinned in `app/js/ai-models.js`) in `app/models/llm/`. On localhost the app uses that
copy instead. The folder is git-ignored, and `scripts/serve.py` serves byte ranges so a paused
download can resume.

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
| `app/js/ai.js` | The AI writer: can this device run it, download, start, write |
| `app/js/ai-worker.js` | Runs the model in a worker; stores it in parts in the site's private file storage and checks it |
| `app/js/ai-prompt.js` | What the AI writer is asked (instructions, worked examples) and how its answer is read |
| `app/js/ai-models.js` | The model and runtime files, sizes and hashes |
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
- **AI writer model:** Gemma 4 E2B by Google DeepMind, Apache License 2.0
  (https://gemma.ai/models/gemma-4/model-card/). It isn't stored in this repository: each
  device downloads the unmodified LiteRT-LM build from
  https://huggingface.co/litert-community/gemma-4-E2B-it-litert-lm.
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
- **AI writer speed:** on a laptop's built-in Intel graphics, the first start takes about
  20 seconds after the app opens; then each context takes 10–20 seconds (the first words
  appear after about a second). All five contexts take a minute or more.
- **AI writer quality:** French → English versions read naturally. English → French first
  versions are usually natural; the second and third are sometimes clumsy, and it can slip
  (for example « on se voit dans un peu » for "see you in a bit"). It is a 2-billion-parameter
  model, and its tips can be off too. Read the meaning check for anything important.

- For sentences outside the phrasebook and phrase tables, rules write the context versions.
  They were checked on many sentences, but they can read a little stiffly. Hand-written
  versions are the most natural.
- The translation model can still make mistakes. The meaning check catches changes of
  meaning, not every grammar slip.
- iPhone: browsers can clear storage for web apps that aren't used for weeks. Installing the
  app and using **Protect** in Settings makes this less likely.
