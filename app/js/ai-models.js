// The AI writer's files. The model is Gemma 4 (E2B or E4B) by Google DeepMind (Apache 2.0), in
// the format Google's LiteRT-LM runtime (Apache 2.0) runs in browsers on the graphics chip.
// Devices download the model once from Hugging Face into the site's private file storage
// (js/ai-worker.js checks its SHA-256). The runtime itself ships with the app (vendor/litert-lm/).

export const RUNTIME = {
  version: '0.21.0',
  wasmDir: 'vendor/litert-lm/wasm/',
  // Kept in their own offline cache once the AI writer is installed (see js/ai.js and sw.js).
  files: [
    'vendor/litert-lm/litert-lm.js',
    'vendor/litert-lm/litertjs-utils.js',
    'vendor/litert-lm/wasm/litertlm_wasm_internal.js',
    'vendor/litert-lm/wasm/litertlm_wasm_internal.wasm',
  ],
  size: 25767069,
};

// Two sizes of the same model family; the writer picks one in Settings. Each is pinned to one
// commit, so its file can never change under the app. On your own computer, a copy at `local`
// is used instead of Hugging Face (not published: see .gitignore).
export const MODELS = {
  e2b: {
    key: 'e2b',
    name: 'Gemma 4 E2B',
    label: 'Standard',
    blurb: 'Faster and smaller. Runs on recent phones and most computers.',
    file: 'gemma-4-E2B-it-gpu.litertlm', // its name in the site's private file storage
    url: 'https://huggingface.co/litert-community/gemma-4-E2B-it-litert-lm/resolve/c6a1202a829ddd234650c1adaebfa7215c935c8b/gemma-4-E2B-it-gpu.litertlm',
    local: 'models/llm/gemma-4-E2B-it-gpu.litertlm',
    sha256: '3128b3d7ac7f261fce24d69fb25f1c6138be9abda54f54d6693c759564121396',
    size: 2386877044,
  },
  e4b: {
    key: 'e4b',
    name: 'Gemma 4 E4B',
    label: 'Best quality',
    blurb: 'Writes more natural French, with fewer slips. Slower, and needs a strong graphics chip: best on computers.',
    file: 'gemma-4-E4B-it-gpu.litertlm',
    url: 'https://huggingface.co/litert-community/gemma-4-E4B-it-litert-lm/resolve/b36a48015f01c40eb6f973fc4dd3b7e67d1f734e/gemma-4-E4B-it-gpu.litertlm',
    local: 'models/llm/e4b/gemma-4-E4B-it-gpu.litertlm',
    sha256: '06ae3ca30bb4d7f98b4a34444cf67d31ce822d71af91de7ad5b3f808d4508e2a',
    size: 3357796980,
  },
};
export const AI_MODEL = MODELS.e2b; // the default

/**
 * The model is stored as parts of 512 MiB: some browsers won't let one stored file grow past
 * 2000 MiB. Joined back into one Blob, the runtime reads it as a single file.
 */
export const PART_BYTES = 512 * 1024 * 1024;
export const modelParts = (m) => Array.from({ length: Math.ceil(m.size / PART_BYTES) }, (_, i) => ({
  name: `${m.file}.${i}`,
  size: Math.min(PART_BYTES, m.size - i * PART_BYTES),
}));
