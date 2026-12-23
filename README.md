# Tournure: offline English ⇄ French

**Open the app: https://houraiss.github.io/tournure/** and tap **Download app** to install it
on your phone.

A small installable web app (PWA) for iPhone, Android and computers. Type a sentence and get
versions for five contexts: Formal, Work email, Everyday, Friendly and Text message. It works
both ways (English → French and French → English). After a one-time setup it needs no
internet: everything runs on the device, and nothing you type is sent anywhere.

"Tournure" (French for a turn of phrase) is a working name.

## What it does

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
- **Any other sentence.** Translated on the device by Mozilla's Bergamot engine
  (WebAssembly), then rewritten for each context. The rewriting handles:
  - tu / vous;
  - formal and casual wording, and texting style;
  - requests, questions, promises, opinions, apologies, sympathy and wishes;
  - grammar fixes: agreement, elision, possessives, and no "que" framing on sentences
    without a verb.
- **Messages built from phrases.** If every sentence you type is in the phrasebook
  ("Hi! Sorry for the late reply. Best regards,"), you get the whole message in each context.
- **Meaning check.** The plain translation is translated back and compared with what you
  wrote: passed, close, or reads differently.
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
4. Turn on airplane mode and translate something to check it works offline.

## Run it on this computer

```powershell
python scripts/serve.py
```

Then open http://127.0.0.1:8080. The engine and models are in `app/`. On a fresh copy, or to
check them, `python scripts/fetch_assets.py` downloads them again (about 58 MB) and checks every
file against its published SHA-256 hash.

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
| `app/js/store.js` | Settings, saved items and history (kept on the device) |
| `app/js/packs.js` | List of pack files with sizes and hashes (generated) |
| `app/sw.js`, `app/manifest.webmanifest` | Offline support and install details |
| `app/vendor/bergamot/` | Bergamot translator 0.4.9 (engine) |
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
- The app's own code, phrasebook and icons have no licence yet, which means all rights are
  reserved. Add a `LICENSE` file if you want others to reuse them.

## Known limits

- For sentences outside the phrasebook and phrase tables, rules write the context versions.
  They were checked on many sentences, but they can read a little stiffly. Hand-written
  versions are the most natural.
- The translation model can still make mistakes. The meaning check catches changes of
  meaning, not every grammar slip.
- iPhone: browsers can clear storage for web apps that aren't used for weeks. Installing the
  app and using **Protect** in Settings makes this less likely.
