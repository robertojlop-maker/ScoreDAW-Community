// Check: the classic-script build renders exactly the same audio as the original ES modules.
// Run from tools/voz-viva:  node build/check-same-sound.mjs
import { readFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import path from 'node:path';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '..');
const fetcher = async (url) => { try { const b = await readFile(fileURLToPath(url)); return { ok: true, status: 200, json: async () => JSON.parse(b.toString('utf8')), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; } catch { return { ok: false, status: 404 }; } };
const mod = await import(pathToFileURL(path.join(root, 'src/engine.mjs')).href);
globalThis.self = globalThis; createRequire(import.meta.url)(path.join(root, 'build/voz-viva-engine.js'));
const bun = globalThis.VozVivaFactory(pathToFileURL(path.join(root, 'src/engine.mjs')).href);
const notes = [0, 2, 4, 5, 7, 9, 7, 4, 2, 0].map((d, i) => ({ id: 'n' + i, midi: 62 + d, beat: i * 0.5, length: 0.5, velocity: 0.8, vowel: 'a', technique: i === 4 ? 'vibrato' : 'auto', part: 'lead', lyric: '' }));
let ok = true;
for (const [voice, mode] of [['f01', 'female'], ['f05', 'female'], ['m01', 'male'], ['m02', 'male']]) {
  const proj = { schema: 'voz-viva', version: 1, mode, voice, vowel: 'auto', technique: 'straight', harmony: 'written', tempo: 60, seed: 4242, controls: {}, notes: mode === 'male' ? notes.map(n => ({ ...n, midi: n.midi - 12 })) : notes };
  const a = await new mod.VoiceEngine({ fetcher }).render(proj, {});
  const b = await new bun.VoiceEngine({ fetcher }).render(proj, {});
  let diff = 0, n = 0;
  for (let c = 0; c < 2; c++) for (let i = 0; i < a.channels[c].length; i++) { diff = Math.max(diff, Math.abs(a.channels[c][i] - b.channels[c][i])); n++; }
  const same = a.channels[0].length === b.channels[0].length && diff === 0;
  ok = ok && same;
  console.log(voice, same ? 'IDENTICAL' : 'DIFFERENT', 'samples ' + n, 'max diff ' + diff);
}
console.log(ok ? 'BUILD SOUNDS EXACTLY LIKE THE ORIGINAL ENGINE' : 'MISMATCH');
