/* =====================================================================
 *  GUITAR LAB — sampler.js : REAL RECORDINGS engine
 *  ---------------------------------------------------------------------
 *  Plays multi-sampled real guitars (open-licence libraries bundled in
 *  samples/*.bin + *.json, or any SFZ library the user loads from a folder).
 *
 *  · per-string voices (a new note on a string replaces the old one, like a real guitar)
 *  · velocity layers + round robins (never the same sample twice in a row)
 *  · release noises (finger lifting off the string) and fret / mute noises
 *  · pitch: exact sample when available, otherwise the nearest one re-pitched
 *  · bends, delayed vibrato, slides (glide), hammer-ons, palm mute, dead notes
 *  · RECORDED ARTICULATIONS when the library has them (region.art):
 *      'stac'   staccato / palm-muted notes  → palm mute (PM) and staccato notes
 *      'hammer' hammer-ons / legato notes    → hammer-ons and pull-offs
 *      'harm'   harmonics                    → natural / pinch harmonics
 *      'dead'   dead (fully muted) notes     → dead notes (x)
 *      'vib'    notes with vibrato           → notes marked vibrato
 *    and 'noise' regions (fret / string noises) → the string squeaks
 *  · looped samples (short libraries) get a natural exponential decay
 *  Events are the same as the physical model's: {type:'on'|'off'|'bend', t, s, midi, vel, id, ...}
 * ===================================================================== */
(function () {
  'use strict';
  const GL = window.GL = window.GL || {};
  const DECODE_RATE = 32000;              // decoded at 32 kHz: half the memory of 48 kHz, nothing lost below 16 kHz
  const dB = v => Math.pow(10, v / 20);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ------------------------------------------------------ library data */
  /** Decode a bundled library: meta JSON + concatenated audio → AudioBuffers */
  GL.decodeLibrary = async function (meta, bin, onProgress) {
    const oac = new OfflineAudioContext(1, 1, DECODE_RATE);
    const buffers = new Array(meta.samples.length);
    let done = 0;
    const one = async i => {
      const s = meta.samples[i];
      const slice = bin.slice(s.o, s.o + s.n);
      buffers[i] = await oac.decodeAudioData(slice);
      done++; if (onProgress && done % 8 === 0) onProgress(done / meta.samples.length);
    };
    const idx = meta.samples.map((_, i) => i);
    const workers = Array.from({ length: 6 }, async () => { while (idx.length) await one(idx.shift()); });
    await Promise.all(workers);
    if (onProgress) onProgress(1);
    return { meta, buffers };
  };

  /** Fetch + decode a bundled library (needs the local server: http://) */
  GL.loadBundledLibrary = async function (id, onProgress) {
    // fetch() over http(s), script packs from disk (see GL.loadAsset in presets.js)
    const [meta, bin] = await Promise.all([
      GL.loadAsset('samples/' + id + '.json', 'json'),
      GL.loadAsset('samples/' + id + '.bin', 'buffer')
    ]);
    GL.releaseAsset('samples/' + id + '.bin');
    return GL.decodeLibrary(meta, bin, onProgress);
  };

  /* =================================================== USER FOLDERS ==
   * GL.libraryFromFiles(files, onProgress, opts) builds a library from a
   * folder you chose (File objects with webkitRelativePath). It understands:
   *   1. SFZ            (.sfz, with #include / #define, keyswitch articulations,
   *                      CC conditions at their default values, loops)
   *   2. Decent Sampler (.dspreset — most Pianobook libraries)
   *   3. IDMT-SMT-GUITAR (annotation .xml + audio .wav: notes are cut out of the
   *                      recordings, with their playing technique)
   *   4. plain audio files named by note ("Guitar_A3.wav", "gtr-c#4-v2.flac")
   *      or by MIDI number in brackets ("GtrClass-5f,2s(64)~v03.wav", Freesound
   *      Quartertone) — velocity layers "~v1…v5" / "_v2" / pp…ff, string ",2s"
   *   WAV sustain loops ('smpl' chunk) are read and used.
   * Articulations are recognised by name (group label, keyswitch label, file
   * name): staccato / palm mute → 'stac', hammer / legato → 'hammer',
   * harmonic → 'harm', dead / ghost → 'dead', vibrato → 'vib'; fret / string
   * noises → 'noise' regions (used for the string squeaks).
   * ------------------------------------------------------------------- */
  const NOTE = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
  const OPEN = [40, 45, 50, 55, 59, 64];                    // standard tuning, low E first
  function noteNum(v) {
    v = String(v).trim();
    if (/^-?\d+$/.test(v)) return +v;
    const m = /^([a-gA-G])([#b]?)(-?\d+)$/.exec(v);
    if (!m) return 60;
    return NOTE[m[1].toLowerCase()] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (+m[3] + 1) * 12;
  }
  /** articulation from a label / group / file name ('' = normal note, 'skip' = not usable) */
  GL.artOf = function (text) {
    const t = ' ' + String(text || '').toLowerCase().replace(/[_\-.]/g, ' ') + ' ';
    if (/noise|squeak|fret fx|string fx|scrape|\bfx\b|knock|body hit|slap body/.test(t)) return 'noise';
    if (/harm/.test(t)) return 'harm';
    if (/dead|ghost|x note|choke/.test(t)) return 'dead';
    if (/stac|palm|\bpm\b|mute|muted|chug/.test(t)) return 'stac';
    if (/hammer|legato|slur|pull ?off|\bho\b|\bpo\b|\bhp\b/.test(t)) return 'hammer';
    if (/vibrato|\bvib\b/.test(t)) return 'vib';
    if (/slide|gliss|bend|trill|tremolo|strum|chord|rake|sweep|release/.test(t)) return 'skip';
    return '';
  };
  /** Minimal SFZ parser (control / global / master / group / region, #define) */
  GL.parseSFZ = function (text) {
    text = text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
    const defs = {};
    text = text.replace(/#define\s+(\$\w+)\s+(\S+)/g, (m, k, v) => { defs[k] = v; return ''; });
    Object.keys(defs).sort((a, b) => b.length - a.length).forEach(k => { text = text.split(k).join(defs[k]); });
    const scopes = { control: {}, global: {}, master: {}, group: {} }, regions = [];
    const parts = text.split(/<(\w+)>/);
    for (let i = 1; i < parts.length; i += 2) {
      const head = parts[i], body = parts[i + 1], ops = {};
      const re = /(\w+)=/g, ms = [];
      let m; while ((m = re.exec(body))) ms.push(m);
      ms.forEach((mm, j) => { const end = j + 1 < ms.length ? ms[j + 1].index : body.length; ops[mm[1]] = body.slice(mm.index + mm[0].length, end).trim(); });
      if (head === 'control') scopes.control = Object.assign({}, scopes.control, ops);
      else if (head === 'global') { scopes.global = ops; scopes.master = {}; scopes.group = {}; }
      else if (head === 'master') { scopes.master = ops; scopes.group = {}; }
      else if (head === 'group') scopes.group = ops;
      else if (head === 'region') regions.push(Object.assign({}, scopes.global, scopes.master, scopes.group, ops, { _dp: scopes.control.default_path || '', _ctl: scopes.control }));
    }
    return regions;
  };
  /** locc / hicc conditions at the library's default controller values (set_ccN) */
  function ccOk(r) {
    const ctl = r._ctl || {};
    for (const k of Object.keys(r)) {
      const m = /^(lo|hi)cc(\d+)$/.exec(k); if (!m) continue;
      const cc = +(ctl['set_cc' + m[2]] || 0), v = +r[k];
      if (m[1] === 'lo' && cc < v) return false;
      if (m[1] === 'hi' && cc > v) return false;
    }
    return true;
  }
  /** WAV 'smpl' chunk → sustain loop [start, end] in samples + the file's rate */
  function wavLoop(ab) {
    try {
      const dv = new DataView(ab);
      if (dv.getUint32(0, false) !== 0x52494646) return null;                 // 'RIFF'
      let p = 12, sr = 0, loop = null;
      while (p + 8 <= dv.byteLength) {
        const id = dv.getUint32(p, false), len = dv.getUint32(p + 4, true);
        if (id === 0x666d7420) sr = dv.getUint32(p + 12, true);                // 'fmt '
        if (id === 0x736d706c && len >= 60) {                                    // 'smpl'
          const n = dv.getUint32(p + 8 + 28, true);
          if (n > 0) { const a = dv.getUint32(p + 8 + 36 + 8, true), b = dv.getUint32(p + 8 + 36 + 12, true); if (b > a + 64) loop = [a, b]; }
        }
        p += 8 + len + (len & 1);
      }
      return loop && sr ? { loop, sr } : null;
    } catch (e) { return null; }
  }
  const relOf = f => (f.webkitRelativePath || f.name).replace(/\\/g, '/');
  function resolvePath(dir, rel, byPath) {
    const parts = ((dir ? dir + '/' : '') + rel.replace(/\\/g, '/')).split('/'), stack = [];
    parts.forEach(p => { if (p === '..') stack.pop(); else if (p && p !== '.') stack.push(p); });
    return byPath[stack.join('/').toLowerCase()];
  }

  /* --------------------------------------------- 1. SFZ */
  async function regionsFromSFZ(files, byPath) {
    // the main program: shortest path, not a "release" / "noise" sub-file
    const sfzs = files.filter(f => /\.sfz$/i.test(f.name))
      .sort((a, b) => (/(release|noise|fx|_rel)/i.test(a.name) - /(release|noise|fx|_rel)/i.test(b.name)) || relOf(a).length - relOf(b).length);
    const sfz = sfzs[0], dir = relOf(sfz).split('/').slice(0, -1).join('/');
    let text = await sfz.text();
    for (let depth = 0; depth < 5 && /#include/.test(text); depth++) {
      const incs = [...text.matchAll(/#include\s+"([^"]+)"/g)];
      for (const m of incs) { const inc = resolvePath(dir, m[1], byPath); text = text.replace(m[0], inc ? await inc.text() : ''); }
    }
    const regs = GL.parseSFZ(text).filter(r => r.sample && ccOk(r));
    // keyswitches: the default one = normal notes, the others by their label
    const ctl = regs.length ? regs[0]._ctl : {};
    const sws = [...new Set(regs.filter(r => r.sw_last !== undefined).map(r => noteNum(r.sw_last)))];
    const swDefault = regs.find(r => r.sw_default !== undefined) ? noteNum(regs.find(r => r.sw_default !== undefined).sw_default)
      : ctl.sw_default !== undefined ? noteNum(ctl.sw_default) : (sws.length ? Math.min(...sws) : null);
    const out = [];
    regs.forEach(r => {
      let trig = r.trigger || 'attack';
      if (trig !== 'attack' && trig !== 'release' && trig !== 'first' && trig !== 'legato') return;
      let art = '';
      if (r.sw_last !== undefined && noteNum(r.sw_last) !== swDefault) {
        art = GL.artOf((r.sw_label || '') + ' ' + (r.group_label || '') + ' ' + r.sample);
        if (!art || art === 'skip') return;                                    // an articulation we cannot use
      } else if (trig === 'legato') art = 'hammer';
      else if (trig !== 'release') {
        art = GL.artOf((r.group_label || '') + ' ' + r.sample);
        if (art === 'skip') return;
      }
      if (trig === 'first' || trig === 'legato') trig = 'attack';
      if (art === 'noise') { trig = 'noise'; art = ''; }
      const file = resolvePath(dir, (r._dp || '') + r.sample, byPath);
      if (!file) return;
      const lo = r.key !== undefined ? noteNum(r.key) : noteNum(r.lokey || 0), hi = r.key !== undefined ? lo : noteNum(r.hikey || 127);
      const loop = r.loop_start !== undefined && r.loop_end !== undefined && /loop_(continuous|sustain)/.test(r.loop_mode || '') ? [+r.loop_start, +r.loop_end] : null;
      out.push({ file, lo, hi, key: r.pitch_keycenter !== undefined ? noteNum(r.pitch_keycenter) : lo,
        lv: +(r.lovel || 1), hv: +(r.hivel || 127), rand: +(r.seq_position || 0) * 10 + +(r.lorand || 0), trig, art,
        tune: (+r.tune || 0) + 100 * (+r.transpose || 0), vol: +r.volume || 0, loop,
        str: r.string !== undefined && r.string !== '' ? +r.string : undefined });          // 'string=N': ScoreDAW recorder opcode
    });
    return { regions: out, name: sfz.name.replace(/\.sfz$/i, '') };
  }

  /* --------------------------------------------- 2. Decent Sampler */
  async function regionsFromDS(files, byPath) {
    const ds = files.filter(f => /\.dspreset$/i.test(f.name)).sort((a, b) => relOf(a).length - relOf(b).length)[0];
    const dir = relOf(ds).split('/').slice(0, -1).join('/');
    const xml = new DOMParser().parseFromString(await ds.text(), 'application/xml');
    const out = [];
    const attr = (els, k) => { for (const e of els) if (e && e.getAttribute && e.getAttribute(k) !== null) return e.getAttribute(k); return null; };
    const dbv = v => (v === null ? 0 : parseFloat(String(v).replace(/db/i, '')) || 0);
    xml.querySelectorAll('group').forEach(g => {
      if ((g.getAttribute('enabled') || 'true') === 'false') return;
      const groups = g.parentNode;
      const gArt = GL.artOf((g.getAttribute('name') || '') + ' ' + (g.getAttribute('tags') || ''));
      g.querySelectorAll('sample').forEach(sm => {
        const chain = [sm, g, groups];
        const path = sm.getAttribute('path'); if (!path) return;
        const file = resolvePath(dir, path, byPath); if (!file) return;
        let trig = attr(chain, 'trigger') || 'attack';
        if (trig !== 'attack' && trig !== 'release' && trig !== 'first' && trig !== 'legato') return;
        let art = gArt || GL.artOf(path);
        if (art === 'skip') { if (trig !== 'release') return; art = ''; }
        if (trig === 'legato') art = 'hammer';
        if (trig !== 'release') trig = 'attack';
        if (art === 'noise') { trig = 'noise'; art = ''; }
        const root = noteNum(attr(chain, 'rootNote') || 60);
        const lo = attr(chain, 'loNote') !== null ? noteNum(attr(chain, 'loNote')) : root, hi = attr(chain, 'hiNote') !== null ? noteNum(attr(chain, 'hiNote')) : root;
        const ls = attr(chain, 'loopStart'), le = attr(chain, 'loopEnd'), lon = (attr(chain, 'loopEnabled') || 'false') === 'true';
        out.push({ file, lo, hi, key: root, lv: +(attr(chain, 'loVel') || 1), hv: +(attr(chain, 'hiVel') || 127),
          rand: +(attr(chain, 'seqPosition') || 0), trig, art, tune: 100 * (parseFloat(attr(chain, 'tuning') || 0) || 0),
          vol: dbv(attr(chain, 'volume')), loop: lon && ls !== null && le !== null ? [+ls, +le] : null });
      });
    });
    return { regions: out, name: ds.name.replace(/\.dspreset$/i, '') };
  }

  /* --------------------------------------------- 3. IDMT-SMT-GUITAR */
  async function regionsFromIDMT(files, byPath) {
    const xmls = files.filter(f => /\.xml$/i.test(f.name));
    const wavs = {}; files.filter(f => /\.wav$/i.test(f.name)).forEach(f => { wavs[f.name.toLowerCase()] = f; });
    const tag = (ev, re) => { for (const c of ev.children) if (re.test(c.tagName)) return c.textContent.trim(); return null; };
    const out = [];
    for (const xf of xmls) {
      const doc = new DOMParser().parseFromString(await xf.text(), 'application/xml');
      const named = doc.querySelector('audioFileName');
      const wname = (named ? named.textContent.trim().split(/[\\/]/).pop() : xf.name.replace(/\.xml$/i, '.wav')).toLowerCase();
      const file = wavs[wname] || wavs[wname.replace(/\.wav$/, '') + '.wav']; if (!file) continue;
      const evs = [...doc.querySelectorAll('event')].map(ev => ({
        pitch: +tag(ev, /^pitch$/i), on: +tag(ev, /onset/i), off: +tag(ev, /offset/i),
        exc: (tag(ev, /excitation/i) || '').toUpperCase(), exp: (tag(ev, /expression/i) || '').toUpperCase(),
        fret: tag(ev, /fret/i), str: tag(ev, /string/i)
      })).filter(e => isFinite(e.pitch) && e.pitch > 20 && isFinite(e.on));
      evs.sort((a, b) => a.on - b.on);
      evs.forEach((e, i) => {
        // polyphonic moments (chords) cannot be cut into single notes: skip overlapping events
        const prev = evs[i - 1], next = evs[i + 1];
        if ((prev && prev.off > e.on + 0.01) || (next && next.on < (isFinite(e.off) ? e.off : e.on + 1) - 0.01)) return;
        let art = e.exp === 'HA' ? 'harm' : e.exp === 'DN' ? 'dead' : e.exp === 'VI' ? 'vib' : (e.exp === 'BE' || e.exp === 'SL') ? 'skip' : '';
        if (!art && e.exc === 'MU') art = 'stac';
        if (art === 'skip') return;
        const end = next ? Math.min(next.on - 0.002, (isFinite(e.off) ? e.off : e.on + 2) + 0.4) : (isFinite(e.off) ? e.off + 0.4 : e.on + 3);
        out.push({ file, slice: [Math.max(0, e.on - 0.004), Math.max(e.on + 0.12, end)], lo: e.pitch, hi: e.pitch, key: e.pitch,
          lv: 1, hv: 127, rand: e.exc === 'FS' ? 50 : 0, trig: 'attack', art, tune: 0, vol: 0, loop: null, finger: e.exc === 'FS' });
      });
    }
    // picked and finger-style notes of the same pitch: keep the picked ones (finger only where no pick)
    const picked = new Set(out.filter(r => !r.finger).map(r => r.art + '|' + r.key));
    const res = out.filter(r => !r.finger || !picked.has(r.art + '|' + r.key));
    spreadKeys(res.filter(r => r.trig === 'attack' && !r.art));
    ['stac', 'harm', 'dead', 'vib'].forEach(a => spreadKeys(res.filter(r => r.art === a)));
    return { regions: res, name: 'IDMT-SMT-GUITAR' };
  }

  /* --------------------------------------------- 4. audio files named by note */
  function regionsFromNames(files) {
    const out = [];
    files.filter(f => /\.(wav|flac|ogg|mp3)$/i.test(f.name)).forEach(f => {
      const base = f.name.replace(/\.[a-z0-9]+$/i, '');
      let n = null, fret = null, str = null;
      const mm = /\((\d{2,3})\)/.exec(base);                                  // "(64)" = MIDI number (Quartertone)
      if (mm) n = +mm[1];
      else { const m = /(?:^|[^a-z])([a-g])([#b]?)(-?\d)(?![0-9])/i.exec(base); if (m) n = noteNum(m[1] + m[2] + m[3]); }
      const fm = /(\d+)f,(\d)s/i.exec(base); if (fm) { fret = +fm[1]; str = +fm[2]; }   // "5f,2s" = fret 5, string 2
      const art = GL.artOf(base);
      if (n === null) { if (art === 'noise') out.push({ file: f, lo: 0, hi: 127, key: 60, lv: 1, hv: 127, rand: Math.random(), trig: 'noise', art: '', tune: 0, vol: 0 }); return; }
      if (art === 'skip') return;
      // velocity layer: "~v03", "_v2", "-vel3", or a dynamic marking
      let layer = null;
      const vm = /(?:~|_|-|\s)v(?:el)?0*(\d+)\b/i.exec(base); if (vm) layer = +vm[1];
      else { const dm = /(?:^|[^a-z])(ppp|pp|p|mp|mf|f|ff|fff)(?:[^a-z]|$)/i.exec(base); if (dm) layer = ['ppp', 'pp', 'p', 'mp', 'mf', 'f', 'ff', 'fff'].indexOf(dm[1].toLowerCase()) + 1; }
      // string: from the fret position ("5f,2s"): the open string that gives this note
      let s = undefined;
      if (fret !== null && fret >= 0) { const o = OPEN.indexOf(n - fret); if (o >= 0) s = o; }
      out.push({ file: f, lo: n, hi: n, key: n, lv: 1, hv: 127, layer, rand: str || 0, trig: art === 'noise' ? 'noise' : 'attack', art: art === 'noise' ? '' : art, tune: 0, vol: 0, str: s });
    });
    // velocity layers per note → velocity ranges
    const byNote = {};
    out.filter(r => r.layer).forEach(r => { (byNote[r.art + '|' + r.key + '|' + r.str] = byNote[r.art + '|' + r.key + '|' + r.str] || []).push(r); });
    Object.values(byNote).forEach(list => {
      const layers = [...new Set(list.map(r => r.layer))].sort((a, b) => a - b);
      list.forEach(r => { const i = layers.indexOf(r.layer), N = layers.length; r.lv = Math.floor(i * 127 / N) + 1; r.hv = Math.floor((i + 1) * 127 / N); });
    });
    spreadKeys(out.filter(r => r.trig === 'attack' && !r.art));
    ['stac', 'harm', 'dead', 'hammer', 'vib'].forEach(a => spreadKeys(out.filter(r => r.art === a)));
    return { regions: out, name: (files[0] && relOf(files[0]).split('/')[0]) || 'folder' };
  }
  /** single notes: each sample covers the keys half-way to its neighbours */
  function spreadKeys(list) {
    const keys = [...new Set(list.map(r => r.key))].sort((a, b) => a - b);
    list.forEach(r => {
      const i = keys.indexOf(r.key);
      r.lo = i ? Math.floor((keys[i - 1] + r.key) / 2) + 1 : 0;
      r.hi = i < keys.length - 1 ? Math.floor((r.key + keys[i + 1]) / 2) : 127;
    });
  }

  /** Build a library from a folder (see above). opts: { kind: 'di' | 'mic' | 'auto', name } */
  GL.libraryFromFiles = async function (files, onProgress, opts) {
    opts = opts || {};
    const byPath = {};
    files.forEach(f => { byPath[relOf(f).toLowerCase()] = f; });
    let got;
    if (files.some(f => /\.sfz$/i.test(f.name))) got = await regionsFromSFZ(files, byPath);
    else if (files.some(f => /\.dspreset$/i.test(f.name))) got = await regionsFromDS(files, byPath);
    else if (files.some(f => /\.xml$/i.test(f.name)) && files.some(f => /\.wav$/i.test(f.name))) got = await regionsFromIDMT(files, byPath);
    else got = regionsFromNames(files);
    const regionsIn = got.regions;
    if (!regionsIn.length) throw new Error('No playable samples found (needs an .sfz / .dspreset file, IDMT annotations, or note names in the file names)');
    // round-robin numbering per slot
    const slots = {};
    regionsIn.forEach(r => { const k = [r.lo, r.hi, r.lv, r.hv, r.trig, r.art || '', r.str].join('|'); (slots[k] = slots[k] || []).push(r); });
    Object.values(slots).forEach(l => { l.sort((a, b) => a.rand - b.rand); l.forEach((r, i) => { r.rr = i; r.rrN = l.length; }); });
    // decode every file once (IDMT: then cut the notes out of it)
    const oac = new OfflineAudioContext(1, 1, DECODE_RATE), uniqFiles = [], fIdx = new Map();
    regionsIn.forEach(r => { if (!fIdx.has(r.file)) { fIdx.set(r.file, uniqFiles.length); uniqFiles.push(r.file); } });
    const decoded = new Array(uniqFiles.length), loops = new Array(uniqFiles.length); let done = 0;
    const queue = uniqFiles.map((_, i) => i);
    await Promise.all(Array.from({ length: 6 }, async () => {
      while (queue.length) {
        const i = queue.shift();
        try { const ab = await uniqFiles[i].arrayBuffer(); loops[i] = /\.wav$/i.test(uniqFiles[i].name) ? wavLoop(ab) : null; decoded[i] = await oac.decodeAudioData(ab); }
        catch (e) { decoded[i] = null; }
        done++; if (onProgress) onProgress(done / uniqFiles.length);
      }
    }));
    const buffers = [], samples = [], sIdx = new Map();
    const sliceOf = (buf, a, b) => {
      const s0 = Math.floor(a * buf.sampleRate), s1 = Math.min(buf.length, Math.floor(b * buf.sampleRate));
      if (s1 - s0 < 64) return null;
      const out = new AudioBuffer({ length: s1 - s0, numberOfChannels: 1, sampleRate: buf.sampleRate });
      const src = buf.getChannelData(0).subarray(s0, s1), dst = out.getChannelData(0); dst.set(src);
      const fl = Math.min(dst.length >> 2, Math.floor(0.03 * buf.sampleRate));       // fade out the cut
      for (let i = 0; i < fl; i++) dst[dst.length - 1 - i] *= i / fl;
      return out;
    };
    regionsIn.forEach(r => {
      const fi = fIdx.get(r.file), key = fi + (r.slice ? '@' + r.slice.join('-') : '');
      if (!sIdx.has(key)) {
        let b = decoded[fi];
        if (b && r.slice) b = sliceOf(b, r.slice[0], r.slice[1]);
        sIdx.set(key, buffers.length); buffers.push(b);
        const lp = r.loop ? { loop: r.loop, sr: (decoded[fi] && loops[fi] && loops[fi].sr) || 44100 } : (!r.slice && loops[fi]) || null;
        samples.push({ f: r.file.name, loop: lp ? lp.loop : null, sr: lp ? lp.sr : undefined });
      }
      r.s = sIdx.get(key);
    });
    const regions = regionsIn.filter(r => buffers[r.s]).map(r => {
      const o = { s: r.s, lo: r.lo, hi: r.hi, key: r.key, lv: r.lv, hv: r.hv, rr: r.rr, rrN: r.rrN, trig: r.trig, tune: r.tune, vol: r.vol };
      if (r.art) o.art = r.art;
      if (r.str !== undefined) o.str = r.str;
      return o;
    });
    if (!regions.length) throw new Error('The audio files could not be decoded');
    // level: loudest buffer → about -12 dBFS
    let pk = 1e-6; buffers.forEach(b => { if (!b) return; const d = b.getChannelData(0); for (let i = 0; i < d.length; i += 7) pk = Math.max(pk, Math.abs(d[i])); });
    const kind = opts.kind === 'di' || opts.kind === 'mic' ? opts.kind : 'mic';
    const arts = [...new Set(regions.map(r => r.art).filter(Boolean))];
    return { meta: { id: opts.kind === 'auto' || !opts.kind ? 'user' : 'user-' + kind, name: opts.name || got.name, license: 'your library', kind, gain_db: -12 - 20 * Math.log10(pk), samples, regions, arts }, buffers };
  };

  /** AudioBuffer → 24-bit PCM WAV (ArrayBuffer) — your recordings are stored like this */
  GL.encodeWAV = function (buf) {
    const ch = Math.min(2, buf.numberOfChannels), n = buf.length, sr = buf.sampleRate, bps = 3;
    const ab = new ArrayBuffer(44 + n * ch * bps), dv = new DataView(ab);
    const str = (o, t) => { for (let i = 0; i < t.length; i++) dv.setUint8(o + i, t.charCodeAt(i)); };
    str(0, 'RIFF'); dv.setUint32(4, 36 + n * ch * bps, true); str(8, 'WAVE'); str(12, 'fmt ');
    dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, ch, true); dv.setUint32(24, sr, true);
    dv.setUint32(28, sr * ch * bps, true); dv.setUint16(32, ch * bps, true); dv.setUint16(34, 24, true);
    str(36, 'data'); dv.setUint32(40, n * ch * bps, true);
    const data = []; for (let c = 0; c < ch; c++) data.push(buf.getChannelData(c));
    let o = 44;
    for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) {
      const v = Math.max(-1, Math.min(1, data[c][i])), x = Math.round(v * 8388607);
      dv.setUint8(o, x & 255); dv.setUint8(o + 1, (x >> 8) & 255); dv.setUint8(o + 2, (x >> 16) & 255); o += 3;
    }
    return ab;
  };

  /* ============================================================ PLAYER */
  // Match the waveform over a cycle near the steady portion. Never mutate the shared DI buffer.
  const sustainPoints = new WeakMap();
  function holdString(src, buf, root) {
    if (buf.duration < 2.1) return;
    let pair=sustainPoints.get(buf);
    if (!pair) {
      const x=buf.getChannelData(0), sr=buf.sampleRate;
      const period=Math.round(sr/(440*2**((root-69)/12)));
      const start=Math.round(.86*sr), end=Math.round(1.54*sr);
      let best=Infinity, match=end;
      for(let i=end-period;i<=end+period;i++){
        let err=0;
        for(let j=-16;j<72;j+=2) err+=(x[start+j]-x[i+j])**2;
        if(err<best){best=err;match=i}
      }
      pair=[start/sr,match/sr];sustainPoints.set(buf,pair);
    }
    src.loop=true;[src.loopStart,src.loopEnd]=pair;
  }
  class Sampler {
    constructor(ctx) {
      this.ctx = ctx;
      this.out = ctx.createGain();
      this.lib = null;
      this.voices = [null, null, null, null, null, null];   // latest voice per string (schedule order)
      this.byId = new Map();
      this.all = [];
      this.rrCount = {};
      this.P = {};
    }
    setLibrary(lib) { this.stop(); this.lib = lib; this.rrCount = {}; this.index(); }
    get ready() { return !!this.lib; }
    index() {
      const L = this.lib; if (!L) return;
      const att = L.meta.regions.filter(r => r.trig === 'attack');
      // normal notes = attack regions without an articulation; recorded articulations apart
      this.attack = att.filter(r => !r.art || r.art === 'ord');
      if (!this.attack.length) this.attack = att;
      this.arts = {};
      att.filter(r => r.art && r.art !== 'ord').forEach(r => { (this.arts[r.art] = this.arts[r.art] || []).push(r); });
      this.release = L.meta.regions.filter(r => r.trig === 'release');
      this.noise = L.meta.regions.filter(r => r.trig === 'noise');
      this.hasStrings = att.some(r => r.str !== undefined);
      this.layered = this.attack.some(x => x.hv < 127);
    }
    /** what the library can play itself (the rest goes to the string model) */
    caps() { return { harm: !!(this.arts && this.arts.harm), squeak: !!(this.noise && this.noise.length) }; }
    /** best region: same string if the library has per-string samples, key range, velocity layer, round robin */
    pick(list, midi, vel127, str) {
      if (!list || !list.length) return null;
      let c = list;
      // prefer the same string, unless that string has no recording within 3 semitones
      if (this.hasStrings && str !== undefined) {
        const cs = c.filter(r => r.str === str);
        if (cs.some(r => midi >= r.lo - 3 && midi <= r.hi + 3)) c = cs;
      }
      let k = c.filter(r => midi >= r.lo && midi <= r.hi);
      if (!k.length) {                                      // nearest sample (re-pitched)
        let best = 1e9; c.forEach(r => { best = Math.min(best, Math.abs(r.key - midi)); });
        k = c.filter(r => Math.abs(r.key - midi) === best);
      }
      let v = k.filter(r => vel127 >= r.lv && vel127 <= r.hv);
      if (!v.length) v = k;
      const slot = [v[0].lo, v[0].hi, v[0].lv, v[0].hv, v[0].str, v[0].trig].join('|');
      const n = (this.rrCount[slot] = (this.rrCount[slot] || 0) + 1);
      const rrN = Math.max(...v.map(r => r.rr)) + 1;
      return v.find(r => r.rr === n % rrN) || v[0];
    }
    /** Schedule a list of events (absolute times) */
    schedule(list, P) {
      this.P = P;
      for (const e of list) {
        if (e.type === 'on') this.noteOn(e);
        else if (e.type === 'off') this.noteOff(e);
        else if (e.type === 'bend') this.bend(e);
        else if (e.type === 'squeak') this.squeak(e);
      }
    }
    voiceGainFor(r, vel) {
      const P = this.P, L = this.lib;
      // velocity curve: layered libraries already change with velocity → softer curve
      const layered = this.layered;
      const curve = layered ? 0.6 + 0.6 * P.sampleVelCurve : 1 + 1.5 * P.sampleVelCurve;
      return dB(L.meta.gain_db + (r.vol || 0)) * Math.pow(clamp(vel, 0.02, 1), curve);
    }
    noteOn(e) {
      const ctx = this.ctx, P = this.P, L = this.lib; if (!L) return;
      const t = Math.max(e.t, ctx.currentTime);
      const prev = this.voices[e.s];
      const touch=L.meta.id==='emily-di' && !e.pm && !e.dead && !e.squeal ? P.bluesTouch || 0 : 0;
      const bite=clamp((e.vel-.39)/.56,0,1);
      const soft = e.heldSeconds && L.meta.id==='emily-di' ? P.singingLead || 0 : 0;
      if(soft && prev?.alive && e.legato && !e.glide && !prev.bent && !prev.lfo &&
         Math.abs(prev.midi-e.midi)<=4 && Math.abs(prev.cents+(e.midi-prev.midi)*100)<550 &&
         (prev.src.loop || t-prev.start+e.heldSeconds < 1.6)) {
        e={...e,glide:.012};
      }
      // slide / hammer-on on a ringing string: re-pitch the same voice for slides
      if (e.legato && prev && prev.alive && e.glide > 0 && Math.abs(e.midi - prev.midi) <= 7) {
        prev.src.detune.cancelScheduledValues(t);
        prev.src.detune.setValueAtTime(prev.cents, t);
        prev.bent = 0;
        this.byId.delete(prev.id);
        prev.cents += (e.midi - prev.midi) * 100;
        prev.src.detune.linearRampToValueAtTime(prev.cents, t + e.glide);
        prev.midi = e.midi; prev.id = e.id; this.byId.set(e.id, prev);
        if (e.vib) this.vibrato(prev, t, e.vibMul);
        return;
      }
      const vel127 = Math.round(clamp(e.vel, 0.01, 1) * 127);
      // a recorded articulation when the library has one for this kind of note
      const A = this.arts || {};
      let art = '';
      if (e.dead && A.dead) art = 'dead';
      else if (e.harm && A.harm) art = 'harm';
      else if ((e.pm || e.stac) && A.stac) art = 'stac';
      else if (e.legato && !(e.glide > 0) && A.hammer) art = 'hammer';
      else if (e.vib && A.vib) art = 'vib';
      const r = this.pick(art ? A[art] : this.attack, e.midi, vel127, e.s);
      if (!r) return;
      const buf = L.buffers[r.s]; if (!buf) return;
      const smp = L.meta.samples[r.s] || {};
      const src = ctx.createBufferSource(); src.buffer = buf;
      const cents = (e.midi - r.key) * 100 + (r.tune || 0) + (e.det || 0);
      src.detune.value = cents;
      const g = ctx.createGain(), f = ctx.createBiquadFilter();
      f.type = 'lowpass'; f.Q.value = 0.5;
      // brightness: velocity (for single-layer libraries) + tone control + palm mute / dead notes
      const layered = this.layered;
      let fc = 20000 * Math.pow(2, (P.sampleTone || 0) * 2.5);
      if (!layered) fc = Math.min(fc, 2500 + 17500 * Math.pow(clamp(e.vel, 0, 1), 1.2 + P.sampleVelTone * 2));
      // simulated palm mute / dead note — a recorded one only gets a touch of extra damping
      if (e.pm) fc = Math.min(fc, art === 'stac' ? 2200 + 6000 * (1 - P.palmMute) : 700 + 900 * (1 - P.palmMute));
      if (e.dead) fc = Math.min(fc, art === 'dead' ? 4000 : 600);
      f.frequency.value = clamp(fc, 200, 20000);
      let amp = this.voiceGainFor(r, e.vel);
      if(touch){
        amp*=1+touch*(bite-.63)*.56;
        fc=Math.min(fc,20000+(3200+9300*bite-20000)*touch);
      }
      // a recorded hammer-on is already soft; a normal sample used for one is softened + its pick skipped
      if (e.legato) amp *= art === 'hammer' ? 0.75 + 0.3 * P.legatoLevel : 0.55 + 0.4 * P.legatoLevel;
      if (soft) {
        const high=clamp((e.midi-55)/26,0,1);
        f.frequency.setValueAtTime(Math.min(fc, 1200+high*900+(1-soft)*2800),t);
        f.frequency.exponentialRampToValueAtTime(Math.min(fc,6400+high*3000),t+.07);
        if(touch){
          // Let the pick open up and then relax into the body of the note.
          f.frequency.exponentialRampToValueAtTime(Math.min(fc,3200+high*1800+bite*2100),t+.22);
        }
        amp*=1-.16*high*soft;
        if (e.squeal) {
          // Isolate the third partial at the written pinch pitch. The source follows bend and vibrato.
          f.type='bandpass';f.Q.value=1.65;
          f.frequency.cancelScheduledValues(t);
          f.frequency.setValueAtTime(440*2**((e.midi-69)/12),t);
          amp*=1.25;
        } else if (e.midi>=76 && e.heldSeconds>2.1) {
          // Allow the second partial of a sustained high note to bloom under the amp.
          f.Q.setValueAtTime(.5,t);
          f.Q.linearRampToValueAtTime(5*soft,t+1.4);
          f.frequency.exponentialRampToValueAtTime(880*2**((e.midi-69)/12),t+1.4);
        }
        if(e.heldSeconds>1.35 && !smp.loop && !art)holdString(src,buf,r.key);
      }
      const offset = Math.max(0, (P.sampleStart || 0) * (1+touch*(.5-bite)) / 1000 + (e.legato && art !== 'hammer' ? 0.012 : 0));
      const fade = Math.max(0.0008, (P.sampleFade || 0) * (1+touch*(.65-bite)) / 1000);
      g.gain.setValueAtTime(0, t);
      // pick attack: a short overshoot that settles back to the note level (up to +9 dB)
      const punch = clamp(P.samplePunch || 0, 0, 1) * (e.legato || art ? 0.3 : 1);
      g.gain.linearRampToValueAtTime(amp * (1 + 1.8 * punch), t + fade);
      if (punch > 0) g.gain.setTargetAtTime(amp, t + fade + 0.002, 0.012 + 0.01 * punch);
      if(soft && !punch && !smp.loop && e.heldSeconds>.22){
        const peak=t+Math.min(.78,e.heldSeconds*.65);
        g.gain.linearRampToValueAtTime(amp*(1+.48*soft),peak);
        if(src.loop)g.gain.setTargetAtTime(amp*.88,peak+.04,3.2);
      }
      // looped (short) libraries: sustain loop with a natural decay
      if (smp.loop && buf) {
        const sr0 = smp.sr || 44100;
        src.loop = true; src.loopStart = smp.loop[0] / sr0; src.loopEnd = smp.loop[1] / sr0;
        const tt = Math.log(e.midi > 40 ? (440 * Math.pow(2, (e.midi - 69) / 12)) / 82.4 : 1) / Math.log(4);
        const T60 = clamp(P.decayLow * Math.pow(P.decayHigh / P.decayLow, tt), 0.3, 30);
        g.gain.setTargetAtTime(0, t + 0.15, T60 / 6.9);
      }
      if (e.pm) g.gain.setTargetAtTime(0, t + (art === 'stac' ? 0.06 : 0.03), (art === 'stac' ? 0.1 : 0.05) + 0.25 * (1 - P.palmMute));
      if (e.dead && art !== 'dead') g.gain.setTargetAtTime(0, t + 0.01, 0.025);
      src.connect(f); f.connect(g); g.connect(this.out);
      src.start(t, Math.min(offset, buf.duration * 0.5));
      // the previous note on this string stops when the new one starts
      if (prev && prev.alive) this.kill(prev, t, e.legato ? 0.012 : 0.02);
      const v = { src, g, f, midi: e.midi, cents, id: e.id, s: e.s, start: t, alive: true, amp };
      src.onended = () => { v.alive = false; };
      this.voices[e.s] = v; this.byId.set(e.id, v); this.all.push(v);
      if (this.all.length > 400) this.all = this.all.filter(x => x.alive);
      if (e.vib && art !== 'vib') this.vibrato(v, t, e.vibMul);
    }
    /** string squeak (left hand sliding on a wound string): a recorded fret / string noise */
    squeak(e) {
      const P = this.P, L = this.lib; if (!L || !this.noise.length || !(P.squeak > 0)) return;
      const r = this.noise[Math.floor(Math.random() * this.noise.length)], buf = L.buffers[r.s];
      if (!buf) return;
      const t = Math.max(e.t, this.ctx.currentTime);
      const src = this.ctx.createBufferSource(), g = this.ctx.createGain();
      src.buffer = buf; src.playbackRate.value = 0.94 + Math.random() * 0.12;
      g.gain.value = this.voiceGainFor(r, 0.8) * P.squeak * (e.amp || 0.6) * 1.4;
      src.connect(g); g.connect(this.out); src.start(t);
      src.stop(t + Math.min(buf.duration, 0.6));
      src.onended = () => { try { g.disconnect(); } catch (err) { /* */ } };
    }
    /** delayed vibrato; mul = depth multiplier (wide vibrato ≈ 2) */
    vibrato(v, t, mul) {
      const P = this.P, ctx = this.ctx;
      if (v.lfo) { try { v.lfo.stop(t); } catch (err) { /* already ended */ } }
      const lfo = ctx.createOscillator(), lg = ctx.createGain();
      lfo.frequency.value = P.vibRate; lg.gain.setValueAtTime(0, t);
      lg.gain.setValueAtTime(0, t + P.vibDelay);
      lg.gain.linearRampToValueAtTime(P.vibDepth * (mul || 1), t + P.vibDelay + 0.35);
      if (P.singingLead) {
        const at=t+P.vibDelay,depth=P.vibDepth*(mul||1);
        lfo.frequency.setValueAtTime(P.vibRate*.88,at);
        lfo.frequency.linearRampToValueAtTime(P.vibRate*1.06,at+.54);
        lfo.frequency.linearRampToValueAtTime(P.vibRate*.96,at+1.28);
        lg.gain.linearRampToValueAtTime(depth*.67,at+.73);
        lg.gain.linearRampToValueAtTime(depth*1.1,at+1.18);
      }
      lfo.connect(lg); lg.connect(v.src.detune); lfo.start(t);
      v.lfo = lfo;
    }
    kill(v, t, fade) {
      if (!v.alive) return;
      try {
        if (t < v.start) { v.src.stop(); v.alive = false; return; }
        v.g.gain.cancelScheduledValues(t);
        v.g.gain.setTargetAtTime(0, t, fade / 3);
        v.src.stop(t + fade * 4 + 0.05);
        if (v.lfo) v.lfo.stop(t + fade * 4 + 0.05);
      } catch (err) { /* already stopped */ }
      v.alive = false;
    }
    noteOff(e) {
      const v = this.byId.get(e.id); if (!v) return;
      this.byId.delete(e.id);
      if (v.id !== e.id || this.voices[v.s] !== v || !v.alive) return;
      const P = this.P, t = Math.max(e.t, this.ctx.currentTime);
      const rel = Math.max(0.01, P.releaseTime / 1000);
      try {
        v.g.gain.cancelScheduledValues(t);
        v.g.gain.setTargetAtTime(0, t, rel / 3);
        v.src.stop(t + rel * 3 + 0.1);
        if (v.lfo) v.lfo.stop(t + rel * 3 + 0.1);
      } catch (err) { /* */ }
      v.alive = false;
      // release noise (finger leaving the string)
      if (P.sampleRelease > 0 && this.release.length) {
        const r = this.pick(this.release, v.midi, 64, v.s);
        if (r && this.lib.buffers[r.s]) {
          const src = this.ctx.createBufferSource(), g = this.ctx.createGain();
          src.buffer = this.lib.buffers[r.s]; src.detune.value = (v.midi - r.key) * 100;
          g.gain.value = this.voiceGainFor(r, 0.8) * P.sampleRelease;
          src.connect(g); g.connect(this.out); src.start(t);
        }
      }
    }
    bend(e) {
      const v = e.id ? this.byId.get(e.id) : this.voices[e.s];
      if (!v || !v.alive || (e.id && e.id !== v.id)) return;
      const t = Math.max(e.t, this.ctx.currentTime);
      v.src.detune.setValueAtTime(v.cents + (v.bent || 0) * 100, t);
      v.src.detune.linearRampToValueAtTime(v.cents + e.semis * 100, t + Math.max(0.01, e.glide));
      v.bent = e.semis;
    }
    stop() {
      const t = this.ctx.currentTime;
      this.all.forEach(v => this.kill(v, t, 0.04));
      this.all = []; this.byId.clear(); this.voices = [null, null, null, null, null, null];
    }
  }
  GL.Sampler = Sampler;
})();
