// The AI writer's files. The model is Gemma 4 E2B by Google DeepMind (Apache 2.0), in the
// format Google's LiteRT-LM runtime (Apache 2.0) runs in browsers on the graphics chip.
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

export const AI_MODEL = {
  name: 'Gemma 4 E2B',
  file: 'gemma-4-E2B-it-gpu.litertlm', // its name in the site's private file storage
  // Pinned to one commit, so the file can never change under the app.
  url: 'https://huggingface.co/litert-community/gemma-4-E2B-it-litert-lm/resolve/c6a1202a829ddd234650c1adaebfa7215c935c8b/gemma-4-E2B-it-gpu.litertlm',
  // On your own computer, a copy here is used instead (not published: see .gitignore).
  local: 'models/llm/gemma-4-E2B-it-gpu.litertlm',
  sha256: '3128b3d7ac7f261fce24d69fb25f1c6138be9abda54f54d6693c759564121396',
  size: 2386877044,
};

/**
 * The model is stored as parts of 512 MiB: some browsers won't let one stored file grow past
 * 2000 MiB. Joined back into one Blob, the runtime reads it as a single file.
 */
export const PART_BYTES = 512 * 1024 * 1024;
export const modelParts = (m) => Array.from({ length: Math.ceil(m.size / PART_BYTES) }, (_, i) => ({
  name: `${m.file}.${i}`,
  size: Math.min(PART_BYTES, m.size - i * PART_BYTES),
}));
