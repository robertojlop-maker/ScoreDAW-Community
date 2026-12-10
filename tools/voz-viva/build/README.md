# Voz Viva in ScoreDAW — files made for pages opened from disk (file://)

When `index.html` is opened straight from disk (`file:///C:/...`) the browser
blocks ES modules (`.mjs`), module workers and `fetch()`. The Voz Viva engine
and its voice bank need all three, so ScoreDAW adds two kinds of files.
None of the engine source files or recordings are changed.

| File | What it is | How it is made |
|---|---|---|
| `build/voz-viva-engine.js` | The same engine code as `src/*.mjs`, as one plain script (`VozVivaFactory`) | esbuild 0.24: `esbuild src/engine.mjs --bundle --format=iife --global-name=__vvEngine --define:import.meta.url=VV_ENGINE_URL --target=es2020`, then wrapped in `VozVivaFactory(VV_ENGINE_URL)` (see the header of the file for the source checksums) |
| `packs/**.js` | One script per file of `assets/voices` (base64 for WAV, text for JSON) that calls `VozVivaPacks.add()` | `node build/make-packs.js` (run it from `tools/voz-viva`; run again until it prints `ALL PACKS READY`) |

Served over http(s) (`http://localhost/...`) ScoreDAW does not use these files:
it runs `src/render-worker.mjs` and reads `assets/voices` directly.

If the Voz Viva engine or its voices are updated: copy the new `src` and
`assets/voices` into this folder, rebuild `build/voz-viva-engine.js` with the
command above and run `node build/make-packs.js` again.
