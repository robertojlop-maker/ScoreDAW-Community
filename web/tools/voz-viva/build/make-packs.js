/* =====================================================================
 *  Voz Viva — make the script packs (tools/voz-viva/packs/)
 *  ---------------------------------------------------------------------
 *  A page opened from disk (file://) cannot fetch() files, but it CAN run
 *  <script> files. Like the Guitar / Piano / Wind Labs, every file of the
 *  voice bank (assets/voices) gets a twin script that hands its data to
 *  ScoreDAW:
 *
 *      packs/index.json.js             VozVivaPacks.add("index.json", "<json text>", "text")
 *      packs/audio/f01/x.wav.js        VozVivaPacks.add("audio/f01/x.wav", "<base64>", "b64")
 *      packs/packs-ready.js            VozVivaPacks.ready = { count, bytes, built }   (written last)
 *
 *  The WAV and JSON files themselves are not changed.
 *
 *  Run (Node 18+), from tools/voz-viva:
 *      node build/make-packs.js [maxSeconds]
 *  It is resumable: packs that are already complete are skipped, so it can
 *  be run again until it prints "ALL PACKS READY".
 * ===================================================================== */
'use strict';
const fs = require('fs'), path = require('path');

const CONFIG = {
  root: path.resolve(__dirname, '..'),      // tools/voz-viva
  bank: 'assets/voices',                    // source files (read only)
  out: 'packs',                             // script packs
  maxSeconds: +(process.argv[2] || 0) || Infinity
};

const t0 = Date.now();
const bankDir = path.join(CONFIG.root, CONFIG.bank), outDir = path.join(CONFIG.root, CONFIG.out);

/** every file of the bank, as paths relative to assets/voices ('index.json', 'audio/f01/x.wav') */
function listFiles(dir, rel = '') {
  const out = [];
  for (const e of fs.readdirSync(path.join(dir, rel), { withFileTypes: true })) {
    const r = rel ? rel + '/' + e.name : e.name;
    if (e.isDirectory()) out.push(...listFiles(dir, r));
    else if (/\.(wav|json)$/i.test(e.name)) out.push(r);
  }
  return out.sort();
}

/** the text of one pack */
function packText(rel, buf) {
  const isText = /\.json$/i.test(rel);
  const data = isText ? JSON.stringify(buf.toString('utf8')) : '"' + buf.toString('base64') + '"';
  return 'VozVivaPacks.add(' + JSON.stringify(rel) + ',' + data + ',"' + (isText ? 'text' : 'b64') + '");\n';
}

const files = listFiles(bankDir);
let made = 0, skipped = 0, bytes = 0, stopped = false;
for (const rel of files) {
  if ((Date.now() - t0) / 1000 > CONFIG.maxSeconds) { stopped = true; break; }
  const src = path.join(bankDir, rel), dst = path.join(outDir, rel + '.js');
  // a WAV pack has a known size (base64 of the file): a complete one is skipped without reading the WAV
  const isText = /\.json$/i.test(rel);
  if (!isText) {
    const expect = packText(rel, Buffer.alloc(0)).length + 4 * Math.ceil(fs.statSync(src).size / 3);
    bytes += expect;
    try { if (fs.statSync(dst).size === expect) { skipped++; continue; } } catch (e) { /* not made yet */ }
  }
  const text = packText(rel, fs.readFileSync(src));
  const size = Buffer.byteLength(text, 'utf8');
  if (isText) {
    bytes += size;
    try { if (fs.statSync(dst).size === size) { skipped++; continue; } } catch (e) { /* not made yet */ }
  }
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.writeFileSync(dst, text);
  made++;
}
if (stopped) {
  console.log('made ' + made + ', already done ' + skipped + ', time limit reached — run again');
} else {
  const ready = 'VozVivaPacks.ready = ' + JSON.stringify({ count: files.length, bytes, built: new Date().toISOString() }) + ';\n';
  fs.writeFileSync(path.join(outDir, 'packs-ready.js'), ready);
  console.log('made ' + made + ', already done ' + skipped + ' · ALL PACKS READY (' + files.length + ' files, ' + (bytes / 1048576).toFixed(1) + ' MB)');
}
