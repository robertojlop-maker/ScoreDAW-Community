# Voz Viva in ScoreDAW — files made for pages opened from disk (file://)

When `index.html` is opened straight from disk (`file:///C:/...`) the browser
blocks ES modules (`.mjs`), module workers and `fetch()`. The Voz Viva engine
and its voice bank need all three, so ScoreDAW adds two kinds of files.
The original VocalSet WAV recordings remain intact. The December 2026 lyric
extension adds English diction, project metadata and lyric routing to the engine.

| File | What it is | How it is made |
|---|---|---|
| `build/voz-viva-engine.js` | The same engine code as `src/*.mjs`, as one plain script (`VozVivaFactory`) | esbuild 0.24: `esbuild src/engine.mjs --bundle --format=iife --global-name=__vvEngine --define:import.meta.url=VV_ENGINE_URL --target=es2020`, then wrapped in `VozVivaFactory(VV_ENGINE_URL)` (see the header of the file for the source checksums) |
| `packs/**.js` | One script per file of `assets/voices` (base64 for WAV, text for JSON) that calls `VozVivaPacks.add()` | `node build/make-packs.js` (run it from `tools/voz-viva`; run again until it prints `ALL PACKS READY`) |

Served over http(s) (`http://localhost/...`) ScoreDAW does not use these files:
it runs `src/render-worker.mjs` and reads `assets/voices` directly.

If the Voz Viva engine or its voices are updated: copy the new `src` and
`assets/voices` into this folder, rebuild `build/voz-viva-engine.js` with the
command above and run `node build/make-packs.js` again.

English lyric resources can be rebuilt separately:

1. Run `build-english.py --help`. It uses local Kokoro-82M ONNX/voice models,
   eSpeak NG, NumPy, SciPy and ONNX Runtime. `english-vocabulary.json` is the
   source word list. `english_analysis.py` contains the pitch-analysis helpers.
2. Run `node build/build-engine.cjs <path-to-esbuild>` to rebuild the classic
   engine from the current modules. This also records source SHA-256 hashes.
3. Run `node build/make-english-packs.cjs` for the English script twins.
   Every generated JSON payload is executed in an isolated receiver and checked.

The app needs no Python during playback. English solo lyrics use the bundled
ONNX Runtime Web vocoder and prepared word features; other vocal modes retain
their existing sample engine.
Natural-word diction covers all 100 original English lyric templates. Custom
CMU dictionary words use a concatenated-phone approximation. Unrecognized words
are rejected with a spelling message. Voicebank resources are loaded on demand.

See `../../../docs/Vocal-Lyrics.html` for the user guide and
`../FUENTES-Y-LICENCIAS.md` for attribution and the eight English speaker profiles.


## Approved neural English singing

`src/neural.mjs` uses the same mel/f0 construction as the user-approved listening
prototype, with a single NSF-HiFiGAN output stream. Pitch/gain gestures come from
measured VocalSet singing. `lyricExpression` defaults to 100; the Inspector saves
it as the track's `params.vv.expression`. Cache keys include both that value and
the backend version, so old granular renders are not reused.

`assets/voices/neural/**/*.json.js` works both over HTTP (read as text) and file://
(load as script). Features are stored once, with log-mel quantization 1/2048.
The model and WASM are split/packaged so each deployed resource is below 25 MiB.
No inference service is contacted. The original English PCM and VocalSet WAVs
remain intact. First use loads the runtime and 56.8 MB model; later phrases reuse
the session. The model is separate from Chiaki's acoustic model or singing voice.

Rebuild word features with `python build/build-neural-bank.py --help` using the
existing prepared English bank, pyworld, NumPy, SciPy and english_analysis.py.
The expression curves retain per-curve source recording paths. Runtime release
is fixed to ONNX Runtime Web 1.23.2. Check `neural/model/index.json.js` for the
vocoder byte length and SHA-256. Preserve `neural-runtime` licenses and notices.
After source edits rebuild the classic bundle with `node build/build-engine.cjs`.
See `FUENTES-Y-LICENCIAS.md` for the model's origin, unchanged hash and license.
