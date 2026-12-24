# LiteRT-LM for the web

Google's LiteRT-LM runtime (https://github.com/google-ai-edge/LiteRT-LM), which runs the AI
writer's language model on the device's graphics chip (WebGPU). Licensed under the Apache
License 2.0: see `LICENSE` in this folder.

| File | Source | Changes |
|---|---|---|
| `litert-lm.js` | `@litert-lm/core` 0.21.0, as built by jsDelivr (`/npm/@litert-lm/core@0.21.0/+esm`) | Its import of `@litertjs/utils` points at `./litertjs-utils.js`; the source-map comment is removed |
| `litertjs-utils.js` | `@litertjs/utils` 2.6.0, as built by jsDelivr (`/npm/@litertjs/utils@2.6.0/+esm`) | The source-map comment is removed |
| `wasm/litertlm_wasm_internal.js`, `wasm/litertlm_wasm_internal.wasm` | `@litert-lm/core` 0.21.0, `wasm/` folder | None |

The files were checked against the SHA-256 hashes jsDelivr publishes for the package.
