/* =============================================================================
 *  EXPORT.JS — File → Export: audio (WAV / MP3), MIDI, MusicXML, Print / PDF
 *  -----------------------------------------------------------------------------
 *  AUDIO     the song is rendered OFFLINE by the audio engine (audio.js
 *            renderOffline): every instrument, pedalboard, reverb / delay bus,
 *            mixer volume / pan, mute / solo, swing and the repeats / alternate
 *            endings. WAV 16 / 24-bit, or MP3 (LAME encoder, js/lib/lame.min.js).
 *  MIDI      Standard MIDI File type 1 (480 PPQ): a tempo track with key, time
 *            signature and section markers, one track per instrument with its
 *            General MIDI program, volume and pan, drums on channel 10, bends
 *            as pitch-bend. Repeats are unfolded.
 *  MUSICXML  for Guitar Pro, MuseScore, Sibelius, Finale: one part per melodic
 *            track (notation + TAB staff for guitar / bass), voices, ties,
 *            triplets, dynamics, techniques (H, P, slides, bends, harmonics,
 *            vibrato, tap, palm mute, dead / ghost notes, accents, staccato,
 *            strums), chord symbols, sections, repeats and alternate endings.
 *  PRINT     score / tab / score+tab of the chosen tracks in a print page —
 *            choose "Save as PDF" in the print dialog for a PDF.
 *  PDF       (ScoreDAW for Windows, 0.1.62) the same page saved straight to a PDF file:
 *            a "Save as" window chooses the folder and the name (EX.exportPdf → MainForm.SavePdf).
 * ============================================================================= */

(function (SDAW) {
  'use strict';
  const BAR = () => SDAW.barTicks();          // bar length of the song (time signature)
  const EX = {};
  SDAW.exporter = EX;

  /* ============================================================ helpers == */
  const fileBase = () => SDAW.fileSafe(SDAW.store.song.title, 'song');   // 0.1.66 · accents and ñ are kept
  function download(data, name, type) {
    const blob = data instanceof Blob ? data : new Blob([data], { type: type || 'application/octet-stream' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
  const xmlEsc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const melodicTracks = () => SDAW.store.song.tracks.filter(t => t.type !== 'drums');
  /** Swing of the song as a delay in ticks (same curve as audio.js swingShift) */
  function swingTicks(pos) {
    const song = SDAW.store.song, sw = song.swing || 0;
    if (!sw) return 0;
    const unit = song.swingGrid === 16 ? 2 : 4, tick = Math.floor(pos + 1e-6), frac = pos - tick;
    const x = (tick % unit) + frac, half = unit / 2, late = sw * unit / 6;
    const y = x < half ? x * (half + late) / half : half + late + (x - half) * (half - late) / half;
    return y - x;
  }
  /** Minimal ZIP writer (stored, no compression) for several files in one download */
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u8) { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  EX.zip = async function (files) {           // files: [{ name, blob }]
    const parts = [], central = []; let offset = 0;
    const enc = new TextEncoder();
    for (const f of files) {
      const data = new Uint8Array(await f.blob.arrayBuffer()), name = enc.encode(f.name), crc = crc32(data);
      const h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(8, 0, true); h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, name.length, true);
      parts.push(h.buffer, name, data);
      const c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, name.length, true); c.setUint32(42, offset, true);
      central.push(c.buffer, name);
      offset += 30 + name.length + data.length;
    }
    const csize = central.reduce((a, b) => a + (b.byteLength || b.length), 0);
    const e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, csize, true); e.setUint32(16, offset, true);
    return new Blob([...parts, ...central, e.buffer], { type: 'application/zip' });
  };

  /* ============================================================== AUDIO == */
  function peak(buf) { let p = 0; for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > p) p = v; } } return p; }
  /** WAV (PCM 16 or 24 bit, interleaved) */
  EX.encodeWav = function (buf, bits, gain) {
    const ch = buf.numberOfChannels, sr = buf.sampleRate, len = buf.length, bps = bits / 8;
    const dataSize = len * ch * bps, out = new DataView(new ArrayBuffer(44 + dataSize));
    const str = (o, s) => { for (let i = 0; i < s.length; i++) out.setUint8(o + i, s.charCodeAt(i)); };
    str(0, 'RIFF'); out.setUint32(4, 36 + dataSize, true); str(8, 'WAVE'); str(12, 'fmt ');
    out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, ch, true); out.setUint32(24, sr, true);
    out.setUint32(28, sr * ch * bps, true); out.setUint16(32, ch * bps, true); out.setUint16(34, bits, true);
    str(36, 'data'); out.setUint32(40, dataSize, true);
    const chans = []; for (let c = 0; c < ch; c++) chans.push(buf.getChannelData(c));
    let o = 44;
    for (let i = 0; i < len; i++) for (let c = 0; c < ch; c++) {
      const v = Math.max(-1, Math.min(1, chans[c][i] * gain));
      if (bits === 16) { out.setInt16(o, v < 0 ? v * 0x8000 : v * 0x7FFF, true); o += 2; }
      else { const x = Math.round(v < 0 ? v * 0x800000 : v * 0x7FFFFF); out.setUint8(o, x & 255); out.setUint8(o + 1, (x >> 8) & 255); out.setUint8(o + 2, (x >> 16) & 255); o += 3; }
    }
    return new Blob([out.buffer], { type: 'audio/wav' });
  };
  function loadLame() {
    if (window.lamejs) return Promise.resolve();
    return new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = 'js/lib/lame.min.js'; sc.onload = res; sc.onerror = () => rej(new Error('MP3 encoder missing: js/lib/lame.min.js')); document.head.appendChild(sc); });
  }
  /** MP3 with LAME (async: yields to the interface while encoding) */
  EX.encodeMp3 = async function (buf, kbps, gain, onProgress) {
    await loadLame();
    const sr = buf.sampleRate, enc = new window.lamejs.Mp3Encoder(2, sr, kbps);
    const L = buf.getChannelData(0), Rr = buf.numberOfChannels > 1 ? buf.getChannelData(1) : L;
    const block = 1152, parts = [];
    const l16 = new Int16Array(block), r16 = new Int16Array(block);
    for (let i = 0, n = 0; i < L.length; i += block, n++) {
      const m = Math.min(block, L.length - i);
      for (let j = 0; j < m; j++) { const a = Math.max(-1, Math.min(1, L[i + j] * gain)), b = Math.max(-1, Math.min(1, Rr[i + j] * gain)); l16[j] = a < 0 ? a * 0x8000 : a * 0x7FFF; r16[j] = b < 0 ? b * 0x8000 : b * 0x7FFF; }
      const mp3 = enc.encodeBuffer(m === block ? l16 : l16.subarray(0, m), m === block ? r16 : r16.subarray(0, m));
      if (mp3.length) parts.push(new Uint8Array(mp3));
      if (n % 200 === 0) { if (onProgress) onProgress(i / L.length); await new Promise(r => setTimeout(r, 0)); }
    }
    const end = enc.flush(); if (end.length) parts.push(new Uint8Array(end));
    return new Blob(parts, { type: 'audio/mpeg' });
  };
  /** One WAV per track (each rendered alone, with its pedals and the shared reverb / delay) in a ZIP */
  EX.exportStems = async function (o, progress) {
    const s = SDAW.store, song = s.song;
    const keep = song.tracks.map(t => ({ t, solo: t.solo, mute: t.mute }));
    const playing = song.tracks.filter(t => !t.mute && t.clips.length);
    // Render any missing masters before changing solo states. Undo must capture the user's mix.
    if(playing.some(t=>SDAW.d26?.is(t))){
      await SDAW.d26.beforeExport({trackIds:playing.map(t=>t.id)});
      if(s.song!==song||playing.some(t=>s.track(t.id)!==t))throw Error('The song changed. Start the export again.');
      keep.forEach(k=>{k.solo=k.t.solo;k.mute=k.t.mute});
    }
    const files = [];
    try {
      for (let i = 0; i < playing.length; i++) {
        const tr = playing[i];
        song.tracks.forEach(t => { t.solo = t === tr; });
        const buf = await SDAW.audio.renderOffline({ sampleRate: o.sampleRate, tail: 3, onProgress: p => progress && progress('Stem ' + (i + 1) + '/' + playing.length + ' — ' + tr.name + '…', (i + p) / playing.length) });
        files.push({ name: String(i + 1).padStart(2, '0') + ' ' + SDAW.fileSafe(tr.name, '', true) + '.wav', blob: EX.encodeWav(buf, o.bits || 16, 1) });
      }
    } finally { keep.forEach(k => { k.t.solo = k.solo; k.t.mute = k.mute; }); }
    if (progress) progress('Packing ZIP…', 1);
    if (o.manifest) files.push({name:'README.txt',blob:new Blob(['ScoreDAW stems\nProject: '+song.title+'\nTempo: '+song.tempo+' BPM\nAll WAV tracks begin at time zero and include their effects. Import at the same start position.\nMuted tracks were excluded.\n'+playing.map((t,i)=>(i+1)+'. '+t.name).join('\n')],{type:'text/plain'})});
    const zip = await EX.zip(files);
    download(zip, (o.fileName || fileBase()) + ' (stems).zip');
    return { count: playing.length, size: zip.size };
  };
  /**
   * The mix as one WAV / MP3.
   * Level: o.loudness (0.1.68, a LUFS target such as −14) → loudness.js normalizes with a true-peak limiter
   * (o.ceiling dBTP, default −1); otherwise o.normalize = loudest peak at −1 dB (as before); otherwise the mix level.
   * Without o.loudness this function does exactly what it did before 0.1.68.
   */
  EX.exportAudio = async function (o, progress) {
    if (o.stems) return EX.exportStems(o, progress);
    let buf = await SDAW.audio.renderOffline({ sampleRate: o.sampleRate, tail: 3, onProgress: p => progress && progress('Rendering the song…', p) });
    // trim the silent tail (keep reverb decay)
    let gain = 1, loud = null;
    if (Number.isFinite(o.loudness) && SDAW.loudness) {
      loud = await SDAW.loudness.normalize(buf, { target: o.loudness, ceiling: Number.isFinite(o.ceiling) ? o.ceiling : -1, onProgress: (t, p) => progress && progress(t, p) });
      buf = loud.buffer;
    } else if (o.normalize) { const p = peak(buf); if (p > 0.0001) gain = Math.pow(10, -1 / 20) / p; }
    let blob;
    if (o.format === 'mp3') blob = await EX.encodeMp3(buf, o.kbps || 256, gain, p => progress && progress('Encoding MP3…', p));
    else { if (progress) progress('Writing WAV…', 1); blob = EX.encodeWav(buf, o.bits || 16, gain); }
    download(blob, (o.fileName || fileBase()) + '.' + (o.format === 'mp3' ? 'mp3' : 'wav'));
    const r = { seconds: buf.duration, size: blob.size };
    if (loud) r.loudness = { lufs: loud.after.integrated, truePeak: loud.after.truePeak, before: loud.before.integrated, limitedDb: loud.limitedDb, target: loud.target };
    return r;
  };
  /** 0.1.68 · " · −14.0 LUFS · −1.0 dBTP" for the message after an export with a loudness target */
  EX.loudnessText = r => r && r.loudness ? ' · ' + r.loudness.lufs.toFixed(1) + ' LUFS · ' + r.loudness.truePeak.toFixed(1) + ' dBTP' : '';

  /* =============================================================== MIDI == */
  /** General MIDI program (0-based) of a track */
  EX.gmProgram = function (t) {
    const n = ((t.instrument || '') + ' ' + t.name).toLowerCase();
    if (t.engine === 'vozviva') return 52;   // Voz Viva singers: GM Choir Aahs (their names contain "Bass", "Tenor"…)
    const table = [
      // the orchestra (checked first: "bassoon" and "contrabass" contain "bass")
      [/glockenspiel/, 9], [/chamber organ/, 19], [/bassoon/, 70], [/contrabass|double bass/, 43], [/oboe/, 68], [/clarinet/, 71], [/french horn|\bhorn\b/, 60], [/tuba/, 58], [/timpani|orchestral percussion/, 47], [/cello/, 42],
      [/electric piano|\bep\b/, 4], [/clavinet/, 7], [/vibraphone/, 11], [/organ/, 16], [/accordion/, 21], [/harmonica|melodica/, 22], [/piano/, 0],
      [/nylon|classical|requinto|bossa/, 24], [/steel|acoustic|12-string/, 25], [/lead guitar|electric guitar - lead|overdrive/, 29], [/guitar|telecaster|skank|segunda/, 27],
      [/upright bass|baby bass/, 32], [/808|synth bass/, 38], [/pick|slap/, 34], [/bass/, 33],
      [/harp/, 46], [/fiddle|violin/, 40], [/viola/, 41], [/string/, 48], [/pad/, 89], [/trumpet/, 56], [/trombone/, 57], [/alto sax/, 65], [/tenor sax|sax/, 66], [/flute/, 73],
      [/saw lead|hook/, 81], [/square lead/, 80], [/pluck/, 84]];
    for (const [re, p] of table) if (re.test(n)) return p;
    return { guitar: 25, bass: 33, keys: 0, strings: 48, synth: 81, vocal: 52 }[t.type] || 0;
  };
  /** General MIDI drum notes of each pad for each kind of percussion track */
  const DRUM_GM = {
    default: { kick: 36, snare: 38, hhc: 42, hho: 46, tom1: 48, tom2: 45, clap: 39, perc: 56, crash: 49, ride: 51, floor: 41, bell: 53 },
    latin: { kick: 36, snare: 38, hhc: 42, hho: 46, tom1: 63, tom2: 64, clap: 39, perc: 56, crash: 49, ride: 51, floor: 41, bell: 53 },
    congas: { tom1: 63, tom2: 64, perc: 62, hhc: 62 }, timbales: { tom1: 65, tom2: 66, perc: 37, ride: 56 }, bongo: { tom1: 60, tom2: 61, perc: 56 },
    clave: { perc: 75 }, guiro: { hhc: 73, hho: 74 }, guira: { hhc: 69, hho: 74 }, tambora: { tom2: 41, tom1: 64, snare: 37 },
    maracas: { hhc: 70 }, shaker: { hhc: 70 }, cowbell: { perc: 56 }
  };
  function drumMapFor(t) {
    const base = /latin/i.test(t.instrument || '') && !t.kit ? DRUM_GM.latin : DRUM_GM.default;
    return Object.assign({}, base, DRUM_GM[t.kit] || {});
  }
  EX.drumMapFor = drumMapFor;
  const vlq = n => { const b = [n & 0x7F]; while ((n >>= 7)) b.unshift((n & 0x7F) | 0x80); return b; };
  function midiTrack(events) {
    events.sort((a, b) => a.t - b.t || a.o - b.o);
    const bytes = []; let last = 0;
    events.forEach(e => { bytes.push(...vlq(Math.max(0, Math.round(e.t - last))), ...e.d); last = Math.round(e.t); });
    bytes.push(0, 0xFF, 0x2F, 0);
    return [0x4D, 0x54, 0x72, 0x6B, (bytes.length >>> 24) & 255, (bytes.length >>> 16) & 255, (bytes.length >>> 8) & 255, bytes.length & 255].concat(bytes);
  }
  const textEv = (t, type, str) => { const b = Array.from(String(str)).map(c => { const k = c.charCodeAt(0); return k < 256 ? k : 63; }); return { t, o: 0, d: [0xFF, type, ...vlq(b.length), ...b] }; };   // Latin-1 text (what DAWs read)
  /** Notes of a track in playback order (repeats unfolded) */
  function unfolded(track, order, unfold) {
    const s = SDAW.store, all = s.trackNotes(track), byBar = {};
    all.forEach(n => { const b = Math.floor(n.start / BAR()); (byBar[b] = byBar[b] || []).push(n); });
    const out = [];
    (unfold ? order : order.map((_, i) => i)).forEach((src, j) => (byBar[unfold ? src : j] || []).forEach(n => out.push(Object.assign({}, n, { start: j * BAR() + (n.start - (unfold ? src : j) * BAR()) }))));
    return out;
  }
  function drumHits(track, order, unfold) {
    const s = SDAW.store, hits = [];
    const perBar = {};
    track.clips.forEach(c => {
      if (c.kind !== 'pattern') return;
      const p = s.pattern(c.patternId); if (!p || p.kind !== 'drums') return;
      const L = p.length, o = c.offsetTicks || 0;
      for (let k = 0; k < c.len; k++) SDAW.DRUM_ROWS.forEach(r => { const v = p.drum.rows[r.id][(k + o) % L]; if (v > 0) { const tk = c.start + k, b = Math.floor(tk / BAR()); (perBar[b] = perBar[b] || []).push({ row: r.id, v, off: tk - b * BAR() }); } });
    });
    (unfold ? order : order.map((_, i) => i)).forEach((src, j) => (perBar[src] || []).forEach(h => hits.push({ row: h.row, v: h.v, tick: j * BAR() + h.off })));
    return hits;
  }
  EX.buildMidi = function (o) {
    const s = SDAW.store, song = s.song, PPQ = 480, T16 = PPQ / 4;
    const order = o.unfold ? SDAW.audio.unfoldBars() : [...Array(song.bars).keys()];
    const tracks = [];
    // tempo / meta track
    const meta = [textEv(0, 0x03, song.title || 'Song')];
    (song.markers || []).forEach(m => { order.forEach((bar,index) => { if (bar===Math.floor(m.tick/BAR())) meta.push(textEv((index*BAR()+m.tick%BAR())*T16,0x06,m.name)); }); });
    const us = Math.round(60000000 / song.tempo);
    meta.push({ t: 0, o: 0, d: [0xFF, 0x51, 0x03, (us >> 16) & 255, (us >> 8) & 255, us & 255] });
    { const ts = SDAW.timeSig(); meta.push({ t: 0, o: 0, d: [0xFF, 0x58, 0x04, ts.num, Math.round(Math.log2(ts.den)), SDAW.beatTicks() * 6, 8] }); }   // time signature
    if (song.swing) meta.push(textEv(0, 0x01, 'Swing ' + Math.round(song.swing * 100) + '% (' + (song.swingGrid === 16 ? '16ths' : '8ths') + ') — already applied to the note timing'));
    const FIFTHS = [0, -5, 2, -3, 4, -1, 6, 1, -4, 3, -2, 5];
    let root = SDAW.noteIndex(song.key); if (song.scale === 'minor') root = (root + 3) % 12;
    const sf = FIFTHS[root];
    meta.push({ t: 0, o: 0, d: [0xFF, 0x59, 0x02, sf & 255, song.scale === 'minor' ? 1 : 0] });
    order.forEach((src, j) => { const sec = (song.sections || []).find(x => x.start === src); if (sec && (j === 0 || order[j - 1] !== src - 1 || true)) meta.push(textEv(j * BAR() * T16, 0x06, sec.name)); });
    tracks.push(midiTrack(meta));
    // instrument tracks
    // 0.1.66 · MIDI channels: audio tracks have no notes and no longer use a channel. A MIDI file has
    // 15 melodic channels (channel 10 is drums): when a song has more melodic tracks, an extra track
    // shares the channel of a track with the same General MIDI sound (or the least used channel),
    // and EX.lastMidiInfo.shared lists the tracks that share a channel (the export window warns).
    const FREE = [0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 12, 13, 14, 15], chanOf = new Map(), users = new Map();
    song.tracks.filter(t => t.type !== 'drums' && t.type !== 'audio').forEach((t, i) => {
      let ch;
      if (i < FREE.length) ch = FREE[i];
      else {
        const same = song.tracks.find(x => chanOf.has(x.id) && EX.gmProgram(x) === EX.gmProgram(t));
        ch = same ? chanOf.get(same.id) : FREE.slice().sort((a, b) => (users.get(a) || []).length - (users.get(b) || []).length)[0];
      }
      chanOf.set(t.id, ch); users.set(ch, (users.get(ch) || []).concat(t.name));
    });
    EX.lastMidiInfo = { shared: [...users.entries()].filter(([, names]) => names.length > 1).map(([channel, names]) => ({ channel: channel + 1, tracks: names })) };
    song.tracks.forEach(t => {
      if (t.type === 'drums' && !o.drums) return;
      const ev = [textEv(0, 0x03, t.name)];
      const isDrum = t.type === 'drums', isAudio = t.type === 'audio';
      const ch = isDrum ? 9 : (chanOf.get(t.id) || 0);
      if (!isAudio) {
        ev.push({ t: 0, o: 1, d: [0xC0 | ch, isDrum ? 0 : EX.gmProgram(t)] });
        ev.push({ t: 0, o: 1, d: [0xB0 | ch, 7, Math.round(Math.max(0, Math.min(1, t.vol === undefined ? 0.8 : t.vol)) * 127)] });
        ev.push({ t: 0, o: 1, d: [0xB0 | ch, 10, Math.round(((t.pan || 0) + 1) * 63.5)] });
      }
      if (t.mute) ev.push(textEv(0, 0x01, 'muted in the project'));
      // audio blocks cannot travel in MIDI: a marker says where each one starts
      t.clips.filter(c => c.kind === 'audio').forEach(c => {
        const sm = (song.samples || []).find(x => x.id === c.sampleId);
        const bar = Math.floor(c.start / BAR()), j = order.indexOf(bar);
        if (j >= 0) ev.push(textEv((j * BAR() + c.start % BAR()) * T16, 0x06, 'Audio: ' + (sm ? sm.name : 'clip')));
      });
      if (isDrum) {
        const map = drumMapFor(t);
        drumHits(t, order, o.unfold).forEach(h => {
          const note = map[h.row] || DRUM_GM.default[h.row] || 38, at = (h.tick + swingTicks(h.tick)) * T16, vel = Math.max(1, Math.min(127, Math.round(h.v * 120)));
          ev.push({ t: at, o: 3, d: [0x99, note, vel] }, { t: at + T16 / 2, o: 2, d: [0x89, note, 0] });
        });
      } else if (!isAudio) {
        // 0.1.66 · pitch-bend range: ±2 semitones, or wider when the track bends further (a 1½-tone
        // bend = 3 semitones; up to 12). Before, every bend above 2 semitones was cut to 1 tone.
        const semisOf = tech => typeof tech.bend === 'number' ? tech.bend : ((t.technique && t.technique.bendRange) || 2);
        let widest = 2;
        s.trackNotes(t).forEach(n => { if (n.tech && n.tech.bend) widest = Math.max(widest, Math.abs(semisOf(n.tech))); });
        (t.midiExpr?.bend || []).forEach(point => { widest = Math.max(widest, Math.abs(point.v || 0)); });
        const range = Math.min(12, Math.ceil(widest - 1e-9));
        ev.push({ t: 0, o: 1, d: [0xB0 | ch, 101, 0] }, { t: 0, o: 1, d: [0xB0 | ch, 100, 0] }, { t: 0, o: 1, d: [0xB0 | ch, 6, range] }, { t: 0, o: 1, d: [0xB0 | ch, 38, 0] });
        for (const kind of ['bend','mod','sustain']) for (const point of t.midiExpr?.[kind] || []) {
          const sourceBar=Math.floor(point.t/BAR()); order.forEach((bar,index)=>{if(bar!==sourceBar)return;const at=(index*BAR()+point.t%BAR())*T16;
            if(kind==='bend'){const value=Math.max(0,Math.min(16383,Math.round(8192+point.v/range*8192)));ev.push({t:at,o:1,d:[0xE0|ch,value&127,(value>>7)&127]});}
            else ev.push({t:at,o:1,d:[0xB0|ch,kind==='mod'?1:64,Math.round(point.v)]});
          });
        }
        const DYN = { ppp: 30, pp: 45, p: 60, mp: 75, mf: 90, f: 105, ff: 118, fff: 127 };
        const notes = unfolded(t, order, o.unfold).sort((a, b) => a.start - b.start);
        const ends = {};
        notes.forEach(n => {
          const voicePitch = n.pitch + ':' + (n.voice || 0);
          if (n.tie) {
            const prev = ends[voicePitch];
            if (prev && Math.abs(prev.end - (n.start + swingTicks(n.start)) * T16) < 2) {
              prev.ev.t = (n.start + n.dur + swingTicks(n.start)) * T16;
              prev.end = prev.ev.t;
              return;
            }
          }
          const tech = n.tech || {};
          let vel = n.dyn ? DYN[n.dyn] : (n.vel || 90);
          if (tech.accent) vel += 20; if (tech.ghost) vel *= 0.45;
          vel = Math.max(1, Math.min(127, Math.round(vel)));
          const on = (n.start + swingTicks(n.start)) * T16;
          if (n.lyric) ev.push(textEv(on, 0x05, n.lyric));
          let len = (t.midiExpr?.sustain && Number.isFinite(n.keyDur) ? n.keyDur : n.dur) * T16; if (tech.stacc) len *= 0.5;
          const off = { t: on + (o.separate ? Math.max(1, len) : Math.max(10, len - 4)), o: 2, d: [0x80 | ch, n.pitch, 0] };
          ev.push({ t: on, o: 3, d: [0x90 | ch, n.pitch, vel] }, off);
          ends[voicePitch] = { ev: off, end: on + n.dur * T16 };
          if (tech.bend) {
            const amt = Math.min(range, semisOf(tech)) / range, top = Math.min(16383, Math.round(8192 + amt * 8191));
            const pb = (t2, v) => ({ t: t2, o: 1, d: [0xE0 | ch, v & 127, (v >> 7) & 127] });
            if (tech.bendType === 'pre' || tech.bendType === 'prerelease') ev.push(pb(on - 1, top)); else ev.push(pb(on + len * 0.2, top));
            if (tech.bendType === 'release' || tech.bendType === 'prerelease') ev.push(pb(on + len * 0.65, 8192));
            ev.push(pb(on + len, 8192));
          }
        });
      }
      if (o.separate && ev.some(e=>(e.d[0]&240)===144)) {
        // Include tempo, meter, key and markers in standalone type-0 files.
        const events=ev.concat(meta.filter(e=>e.d[1]!==3));
        o.separate.push({name:t.name, track:t, data:new Uint8Array([77,84,104,100,0,0,0,6,0,0,0,1,PPQ>>8,PPQ&255].concat(midiTrack(events)))});
      }
      tracks.push(midiTrack(ev));
    });
    const head = [0x4D, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 1, (tracks.length >> 8) & 255, tracks.length & 255, (PPQ >> 8) & 255, PPQ & 255];
    const bytes = head.concat(...tracks);
    return new Uint8Array(bytes);
  };
  EX.exportMidi = function (o) { const data = EX.buildMidi(o); download(new Blob([data], { type: 'audio/midi' }), fileBase() + '.mid'); return data.length; };

  /* =========================================================== MUSICXML == */
  const DIV = 24;                         // divisions per quarter → 1 tick (16th) = 6
  const MD = () => BAR() * 6;             // divisions in one measure (96 in 4/4, 72 in 3/4 / 6/8…)
  const timeXml = () => { const ts = SDAW.timeSig(); return `<time><beats>${ts.num}</beats><beat-type>${ts.den}</beat-type></time>`; };
  const KIND = { '': 'major', m: 'minor', '7': 'dominant', maj7: 'major-seventh', m7: 'minor-seventh', dim: 'diminished', aug: 'augmented', sus2: 'suspended-second', sus4: 'suspended-fourth',
    '6': 'major-sixth', m6: 'minor-sixth', '9': 'dominant-ninth', m9: 'minor-ninth', maj9: 'major-ninth', '13': 'dominant-13th', '7sus4': 'suspended-fourth', m7b5: 'half-diminished', dim7: 'diminished-seventh', '7b9': 'dominant', add9: 'major' };
  const SHARP_SP = [['C', 0], ['C', 1], ['D', 0], ['D', 1], ['E', 0], ['F', 0], ['F', 1], ['G', 0], ['G', 1], ['A', 0], ['A', 1], ['B', 0]];
  const FLAT_SP = [['C', 0], ['D', -1], ['D', 0], ['E', -1], ['E', 0], ['F', 0], ['G', -1], ['G', 0], ['A', -1], ['A', 0], ['B', -1], ['B', 0]];
  /** Split a length (divisions) into note values starting at position t (divisions) */
  function splitDur(t, len) {
    const out = [];
    const plain = [[96, 'whole', 0], [72, 'half', 1], [48, 'half', 0], [36, 'quarter', 1], [24, 'quarter', 0], [18, 'eighth', 1], [12, 'eighth', 0], [9, '16th', 1], [6, '16th', 0], [3, '32nd', 0]];
    const trip = [[16, 'quarter'], [8, 'eighth'], [4, '16th']];
    let guard = 0;
    while (len > 0.5 && guard++ < 64) {
      let pick = null;
      if (len % 3 !== 0 && len % 4 === 0) { const tp = trip.find(([v]) => v <= len); if (tp) pick = { d: tp[0], type: tp[1], dot: 0, tup: true }; }
      if (!pick) for (const [v, type, dot] of plain) {
        const base = dot ? v / 1.5 : v, align = Math.min(base, 24);
        if (v <= len + 0.01 && t % align === 0) { pick = { d: v, type, dot, tup: false }; break; }
      }
      if (!pick) { const v = plain.slice().reverse().find(([x]) => x <= len) || [3, '32nd', 0]; pick = { d: v[0], type: v[1], dot: v[2], tup: false }; }
      out.push(pick); t += pick.d; len -= pick.d;
    }
    return out;
  }
  function chordXml(name, offset) {
    const p = SDAW.parseChord(name); if (!p) return '';
    const m = /^([A-G])([#b]?)/.exec(name);
    const alter = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0;
    let bass = '';
    const bm = /\/([A-G])([#b]?)$/.exec(name);       // slash chord: C/E
    if (bm) bass = `<bass><bass-step>${bm[1]}</bass-step>${bm[2] ? `<bass-alter>${bm[2] === '#' ? 1 : -1}</bass-alter>` : ''}</bass>`;
    return `<harmony><root><root-step>${m[1]}</root-step>${alter ? `<root-alter>${alter}</root-alter>` : ''}</root><kind text="${xmlEsc(p.type)}">${KIND[p.type] || 'major'}</kind>${bass}${offset ? `<offset>${offset}</offset>` : ''}</harmony>`;
  }
  /** One part (track) of the score */
  function partXml(t, pid, o) {
    const s = SDAW.store, song = s.song;
    const isGtr = t.type === 'guitar' || t.type === 'bass';
    const tab = o.tab && isGtr;
    const piano = SDAW.isPianoTrack(t);
    const twoStaves = tab || piano;
    const tuning = t.type === 'bass' ? SDAW.BASS_TUNING : CONFIG.guitar.tuning;
    const nStr = tuning.length;
    // notes that cross a barline are split into tied pieces (one per bar)
    const notes = [];
    s.trackNotes(t).forEach(n => {
      let st = n.start, rest = n.dur, first = true;
      while (rest > 0.001) {
        const barEnd = (Math.floor(st / BAR() + 1e-6) + 1) * BAR(), piece = Math.min(rest, barEnd - st);
        const more = rest - piece > 0.001;
        notes.push(Object.assign({}, n, { start: st, dur: piece, tie: first ? n.tie : true, _tieOut: more, tech: first ? n.tech : {} }));
        st += piece; rest -= piece; first = false;
        if (n.tup) break;                                 // tuplets never cross a barline
      }
    });
    if (t.engine === 'bowed') {
      const previous = new Map();
      notes.forEach(n => {
        const key = n.pitch + ':' + (n.voice || 0), prev = previous.get(key);
        if (n.tie && prev && Math.abs(prev.start + prev.dur - n.start) < .001) prev._tieOut = true;
        previous.set(key, n);
      });
    }
    const avg = notes.length ? notes.reduce((a, n) => a + n.pitch, 0) / notes.length : 60;
    const flats = SDAW.songgen ? SDAW.songgen.prefersFlats(SDAW.noteIndex(song.key), song.scale) : false;
    const SP = flats ? FLAT_SP : SHARP_SP;
    const FIFTHS = [0, -5, 2, -3, 4, -1, 6, 1, -4, 3, -2, 5];
    let kr = SDAW.noteIndex(song.key); if (song.scale === 'minor') kr = (kr + 3) % 12;
    const clef = t.type === 'bass' ? '<sign>F</sign><line>4</line><clef-octave-change>-1</clef-octave-change>' : t.type === 'guitar' ? '<sign>G</sign><line>2</line><clef-octave-change>-1</clef-octave-change>' : (avg < 55 ? '<sign>F</sign><line>4</line>' : '<sign>G</sign><line>2</line>');
    const marks = song.barMarks || {};
    let lastDyn = null;
    const measures = [];
    for (let bar = 0; bar < song.bars; bar++) {
      const t0 = bar * BAR(), m = marks[bar] || {};
      let x = `<measure number="${bar + 1}">`;
      if (bar === 0) {
        x += `<attributes><divisions>${DIV}</divisions><key><fifths>${FIFTHS[kr]}</fifths><mode>${song.scale === 'minor' ? 'minor' : 'major'}</mode></key>${timeXml()}`;
        if (tab) {
          x += `<staves>2</staves><clef number="1">${clef}</clef><clef number="2"><sign>TAB</sign><line>5</line></clef><staff-details number="2"><staff-lines>${nStr}</staff-lines>`;
          tuning.forEach((p, i) => { const [st, al] = SHARP_SP[p % 12]; x += `<staff-tuning line="${i + 1}"><tuning-step>${st}</tuning-step>${al ? `<tuning-alter>${al}</tuning-alter>` : ''}<tuning-octave>${Math.floor(p / 12) - 1}</tuning-octave></staff-tuning>`; });
          x += '</staff-details>';
        } else if (piano) {
          x += '<staves>2</staves><clef number="1"><sign>G</sign><line>2</line></clef><clef number="2"><sign>F</sign><line>4</line></clef>';
        } else x += `<clef>${clef}</clef>`;
        x += '</attributes>';
        x += `<direction placement="above"><direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>${song.tempo}</per-minute></metronome></direction-type><sound tempo="${song.tempo}"/></direction>`;
        if (song.swing) {          // swing (MusicXML 4): the notes are written straight and played swung
          const r = Math.max(1.05, 1 + song.swing).toFixed(2);
          x += `<direction placement="above"><direction-type><words>Swing</words></direction-type><sound><swing><first>${Math.round(r * 100)}</first><second>100</second><swing-type>${song.swingGrid === 16 ? '16th' : 'eighth'}</swing-type></swing></sound></direction>`;
        }
      }
      // left barline: repeat start / alternate ending start
      if (m.rs || (m.end && m.end.length)) x += `<barline location="left">${m.rs ? '<bar-style>heavy-light</bar-style><repeat direction="forward"/>' : ''}${m.end && m.end.length ? `<ending number="${m.end.join(',')}" type="start">${m.end.join(', ')}.</ending>` : ''}</barline>`;
      const sec = (song.sections || []).find(z => z.start === bar);
      if (sec) x += `<direction placement="above"><direction-type><rehearsal>${xmlEsc(sec.name)}</rehearsal></direction-type></direction>`;
      if (m.segno) x += '<direction placement="above"><direction-type><segno/></direction-type><sound segno="s1"/></direction>';
      if (m.coda) x += '<direction placement="above"><direction-type><coda/></direction-type><sound coda="c1"/></direction>';
      if (m.text) x += `<direction placement="above"><direction-type><words>${xmlEsc(m.text)}</words></direction-type></direction>`;
      if (o.chords) (song.chords || []).filter(c => c.tick >= t0 && c.tick < t0 + BAR()).forEach(c => { x += chordXml(c.name, Math.round((c.tick - t0) * 6)); });
      // notes of this bar by voice
      const inBar = notes.filter(n => n.start >= t0 - 0.001 && n.start < t0 + BAR() - 0.001);
      const staffBody = (staff) => {
        const staffNotes = piano ? inBar.filter(n => SDAW.pianoStaffForPitch(n.pitch) === staff) : inBar;
        const voices = [...new Set(staffNotes.map(n => n.voice || 0))].sort();
        if (!voices.includes(0)) voices.unshift(0);
        const staffTag = twoStaves ? `<staff>${staff}</staff>` : '';
        const parts = []; let first = true;
        voices.forEach(v => {
          if (!first) parts.push(`<backup><duration>${MD()}</duration></backup>`);
          first = false;
          const vn = staff === 2 ? v + 5 : v + 1;
          const groups = [];
          staffNotes.filter(n => (n.voice || 0) === v).sort((a, b) => a.start - b.start || a.pitch - b.pitch).forEach(n => {
            const st = Math.round((n.start - t0) * 6);
            const g = groups.find(q => q.st === st);
            if (g) g.notes.push(n); else groups.push({ st, notes: [n], tup: !!n.tup, d: Math.round(n.dur * 6) });
          });
          groups.forEach((g, i) => { const nx = groups[i + 1] ? groups[i + 1].st : MD(); g.d = Math.max(1, Math.min(g.d, nx - g.st, MD() - g.st)); });
          let pos = 0, tripCount = 0, prevIdx = null;
          const open = tab && staff === 2 ? '<note print-object="no">' : '<note>';
          const rest = (from, len) => splitDur(from, len).forEach(pc => {
            parts.push(`${open}<rest/><duration>${pc.d}</duration><voice>${vn}</voice><type>${pc.type}</type>${pc.dot ? '<dot/>' : ''}${pc.tup ? '<time-modification><actual-notes>3</actual-notes><normal-notes>2</normal-notes></time-modification>' : ''}${staffTag}</note>`);
          });
          if (!groups.length) { parts.push(`${open}<rest measure="yes"/><duration>${MD()}</duration><voice>${vn}</voice>${staffTag}</note>`); return; }
          groups.forEach(g => {
            if (g.st > pos) rest(pos, g.st - pos);
            const pieces = g.tup && [4, 8, 16].includes(g.d) ? [{ d: g.d, type: g.d === 4 ? '16th' : g.d === 8 ? 'eighth' : 'quarter', dot: 0, tup: true }] : splitDur(g.st, g.d);
            pieces.forEach((pc, pi) => {
              const lastPc = pi === pieces.length - 1, firstPc = pi === 0;
              if (pc.tup) tripCount++;
              g.notes.forEach((n, ni) => {
                const tech = n.tech || {};
                const [step, alter] = SP[n.pitch % 12];
                const oct = Math.floor(n.pitch / 12) - 1;
                let nt = '<note>';
                if (ni > 0) nt += '<chord/>';
                nt += `<pitch><step>${step}</step>${alter ? `<alter>${alter}</alter>` : ''}<octave>${oct}</octave></pitch><duration>${pc.d}</duration>`;
                const tieStart = !lastPc || (lastPc && n._tieOut), tieStop = !firstPc || (n.tie && firstPc);
                if (tieStop) nt += '<tie type="stop"/>'; if (tieStart) nt += '<tie type="start"/>';
                nt += `<voice>${vn}</voice><type>${pc.type}</type>${pc.dot ? '<dot/>' : ''}`;
                if (pc.tup) nt += '<time-modification><actual-notes>3</actual-notes><normal-notes>2</normal-notes></time-modification>';
                if (tech.mute) nt += '<notehead>x</notehead>'; else if (tech.ghost) nt += '<notehead parentheses="yes">normal</notehead>';
                nt += staffTag;
                // notations
                let no = '';
                if (tieStop) no += '<tied type="stop"/>'; if (tieStart) no += '<tied type="start"/>';
                if (firstPc && tech.bowSlur === 'start') no += '<slur type="start" number="1"/>';
                if (lastPc && tech.bowSlur === 'stop') no += '<slur type="stop" number="1"/>';
                if (pc.tup && ni === 0) { const k = (tripCount - 1) % 3; if (k === 0) no += '<tuplet type="start" bracket="yes"/>'; if (k === 2) no += '<tuplet type="stop"/>'; }
                if (firstPc) {
                  let tq = '';
                  if (isGtr && n.string !== undefined) tq += `<string>${nStr - n.string}</string><fret>${n.fret}</fret>`;
                  if (tech.h) tq += '<hammer-on type="stop">H</hammer-on>';
                  if (tech.p) tq += '<pull-off type="stop">P</pull-off>';
                  if (tech.bend) tq += `<bend><bend-alter>${tech.bend}</bend-alter>${tech.bendType === 'pre' || tech.bendType === 'prerelease' ? '<pre-bend/>' : ''}${tech.bendType === 'release' || tech.bendType === 'prerelease' ? '<release/>' : ''}</bend>`;
                  if (tech.harm) tq += '<harmonic><natural/></harmonic>';
                  if (tech.aharm) tq += '<harmonic><artificial/></harmonic>';
                  if (tech.tap) tq += '<tap/>';
                  if (tech.pizz) tq += '<other-technical>pizzicato</other-technical>';
                  if (tech.pm) tq += '<other-technical>P.M.</other-technical>';
                  if (tech.ring) tq += '<other-technical>let ring</other-technical>';
                  if (tq) no += `<technical>${tq}</technical>`;
                  let ar = '';
                  if (tech.accent) ar += '<accent/>'; if (tech.stacc) ar += '<staccato/>';
                  // slides into / out of a note: scoop (from below), plop (from above), falloff, doit
                  if (tech.slide === 'inBelow') ar += '<scoop/>'; else if (tech.slide === 'inAbove') ar += '<plop/>';
                  else if (tech.slide === 'outDown') ar += '<falloff/>'; else if (tech.slide === 'outUp') ar += '<doit/>';
                  if (ar) no += `<articulations>${ar}</articulations>`;
                  let orn = '';
                  if (tech.vib || tech.wvib) orn += '<wavy-line type="start"/><wavy-line type="stop"/>';
                  if (tech.trem) orn += '<tremolo type="single">3</tremolo>';
                  if (orn) no += `<ornaments>${orn}</ornaments>`;
                  if (tech.slide && ['shift', 'legato', true].includes(tech.slide)) no += '<slide type="stop" line-type="solid"/>';
                  if (tech.strum && ni === 0) no += `<arpeggiate direction="${tech.strum === 'down' ? 'up' : 'down'}"/>`;
                }
                if (no) nt += `<notations>${no}</notations>`;
                if (firstPc && !tieStop && ni === 0 && SDAW.lyrics) nt += SDAW.lyrics.exportLyric(n);
                nt += '</note>';
                // hammer-on / pull-off / slide: the START mark goes on the previous note of this voice
                if (firstPc && ni === 0 && prevIdx !== null) {
                  if (tech.h) parts[prevIdx] = addStart(parts[prevIdx], '<hammer-on type="start">H</hammer-on>');
                  if (tech.p) parts[prevIdx] = addStart(parts[prevIdx], '<pull-off type="start">P</pull-off>');
                  if (tech.slide && ['shift', 'legato', true].includes(tech.slide)) parts[prevIdx] = addStartNotation(parts[prevIdx], '<slide type="start" line-type="solid"/>');
                }
                parts.push(nt);
                if (ni === 0 && lastPc) prevIdx = parts.length - 1;
              });
            });
            pos = g.st + g.d;
          });
          if (pos < MD()) rest(pos, MD() - pos);
        });
        return parts.join('');
      };
      // dynamics (staff 1 only, when they change)
      const firstDyn = inBar.find(n => n.dyn);
      if (firstDyn && firstDyn.dyn !== lastDyn) { lastDyn = firstDyn.dyn; x += `<direction placement="below"><direction-type><dynamics><${firstDyn.dyn}/></dynamics></direction-type><offset>${Math.round((firstDyn.start - t0) * 6)}</offset></direction>`; }
      x += staffBody(1);
      if (twoStaves) { x += `<backup><duration>${piano ? MD() : 4 * DIV}</duration></backup>`; x += staffBody(2); }
      // right barline
      if (m.fine) x += '<direction placement="above"><direction-type><words>Fine</words></direction-type><sound fine="yes"/></direction>';
      if (m.tocoda) x += '<direction placement="above"><direction-type><words>To Coda</words></direction-type><direction-type><coda/></direction-type><sound tocoda="c1"/></direction>';
      if (m.jump) { const j = String(m.jump); x += `<direction placement="above"><direction-type><words>${xmlEsc(j)}</words></direction-type><sound ${/S/.test(j.slice(0, 3)) ? 'dalsegno="s1"' : 'dacapo="yes"'}/></direction>`; }
      if (m.re || (m.end && m.end.length) || m.dbl || bar === song.bars - 1) {
        const lastEnding = m.end && m.end.length && !(marks[bar + 1] && marks[bar + 1].end);
        x += `<barline location="right"><bar-style>${m.re ? 'light-heavy' : bar === song.bars - 1 ? 'light-heavy' : m.dbl ? 'light-light' : 'regular'}</bar-style>${m.end && m.end.length ? `<ending number="${m.end.join(',')}" type="${m.re ? 'stop' : (lastEnding ? 'discontinue' : 'stop')}"/>` : ''}${m.re ? `<repeat direction="backward" times="${Math.max(2, m.re | 0)}"/>` : ''}</barline>`;
      }
      x += '</measure>';
      measures.push(x);
    }
    return `<part id="${pid}">${measures.join('')}</part>`;
  }
  /** Add a technical mark (start of H / P) to a serialized note */
  function addStart(noteXml, tag) {
    if (noteXml.includes('<technical>')) return noteXml.replace('<technical>', '<technical>' + tag);
    return addStartNotation(noteXml, `<technical>${tag}</technical>`);
  }
  /** Add a notation (start of a slide) to a serialized note */
  function addStartNotation(noteXml, tag) {
    if (noteXml.includes('<notations>')) return noteXml.replace('<notations>', '<notations>' + tag);
    return noteXml.replace(/<\/note>$/, `<notations>${tag}</notations></note>`);
  }
  /** Percussion part of a drum track (unpitched notes on a 5-line percussion staff) */
  const DRUM_DISPLAY = { kick: ['F', 4, 'normal'], snare: ['C', 5, 'normal'], hhc: ['G', 5, 'x'], hho: ['G', 5, 'circle-x'], tom1: ['E', 5, 'normal'], tom2: ['A', 4, 'normal'],
    clap: ['D', 5, 'x'], perc: ['E', 4, 'triangle'], crash: ['A', 5, 'x'], floor: ['G', 4, 'normal'], bell: ['F', 5, 'diamond'], ride: ['F', 5, 'x'] };
  function drumPartXml(t, pid) {
    const s = SDAW.store, song = s.song, map = drumMapFor(t);
    const hits = drumHits(t, [...Array(song.bars).keys()], false);
    const measures = [];
    for (let bar = 0; bar < song.bars; bar++) {
      const t0 = bar * BAR();
      let x = `<measure number="${bar + 1}">`;
      if (bar === 0) x += `<attributes><divisions>${DIV}</divisions>${timeXml()}<clef><sign>percussion</sign></clef><staff-details><staff-lines>5</staff-lines></staff-details></attributes>`;
      const inBar = hits.filter(h => h.tick >= t0 && h.tick < t0 + BAR());
      const onsets = [...new Set(inBar.map(h => h.tick - t0))].sort((a, b) => a - b);
      if (!onsets.length) { x += `<note><rest measure="yes"/><duration>${MD()}</duration><voice>1</voice></note></measure>`; measures.push(x); continue; }
      let pos = 0;
      const rest = (from, len) => splitDur(from, len).forEach(pc => { x += `<note><rest/><duration>${pc.d}</duration><voice>1</voice><type>${pc.type}</type>${pc.dot ? '<dot/>' : ''}</note>`; });
      onsets.forEach((on, i) => {
        const st = on * 6, nx = (i < onsets.length - 1 ? onsets[i + 1] : BAR()) * 6;
        if (st > pos) rest(pos, st - pos);
        const pc = splitDur(st, Math.min(nx - st, 24))[0];
        inBar.filter(h => h.tick - t0 === on).forEach((h, k) => {
          const [step, oct, head] = DRUM_DISPLAY[h.row] || ['C', 5, 'normal'];
          const inst = pid + '-I' + (map[h.row] || 38);
          x += `<note>${k ? '<chord/>' : ''}<unpitched><display-step>${step}</display-step><display-octave>${oct}</display-octave></unpitched><duration>${pc.d}</duration><instrument id="${inst}"/><voice>1</voice><type>${pc.type}</type>${pc.dot ? '<dot/>' : ''}<stem>up</stem>${head !== 'normal' ? `<notehead>${head}</notehead>` : ''}${h.v >= 0.95 ? '<notations><articulations><accent/></articulations></notations>' : ''}</note>`;
        });
        pos = st + pc.d;
        if (nx > pos) { rest(pos, nx - pos); pos = nx; }
      });
      if (pos < MD()) rest(pos, MD() - pos);
      measures.push(x + '</measure>');
    }
    return `<part id="${pid}">${measures.join('')}</part>`;
  }
  function drumPartList(t, pid) {
    const map = drumMapFor(t), notes = [...new Set(Object.values(map))];
    let x = `<score-part id="${pid}"><part-name>${xmlEsc(t.name)}</part-name>`;
    notes.forEach(n => { x += `<score-instrument id="${pid}-I${n}"><instrument-name>GM ${n}</instrument-name></score-instrument>`; });
    notes.forEach(n => { x += `<midi-instrument id="${pid}-I${n}"><midi-channel>10</midi-channel><midi-unpitched>${n + 1}</midi-unpitched></midi-instrument>`; });
    return x + '</score-part>';
  }
  EX.buildMusicXml = function (o) {
    const song = SDAW.store.song;
    const tracks = melodicTracks().filter(t => !o.tracks || o.tracks.includes(t.id));
    let list = '<part-list>';
    tracks.forEach((t, i) => {
      list += `<score-part id="P${i + 1}"><part-name>${xmlEsc(t.name)}</part-name><score-instrument id="P${i + 1}-I1"><instrument-name>${xmlEsc(t.instrument || t.name)}</instrument-name></score-instrument>` +
        `<midi-instrument id="P${i + 1}-I1"><midi-channel>${(i >= 9 ? i + 2 : i + 1)}</midi-channel><midi-program>${EX.gmProgram(t) + 1}</midi-program><volume>${Math.round((t.vol === undefined ? 0.8 : t.vol) * 100)}</volume><pan>${Math.round((t.pan || 0) * 90)}</pan></midi-instrument></score-part>`;
    });
    const drums = o.drums === false ? [] : SDAW.store.song.tracks.filter(t => t.type === 'drums' && (!o.tracks || o.tracks.includes(t.id)));
    drums.forEach((t, i) => { list += drumPartList(t, 'D' + (i + 1)); });
    list += '</part-list>';
    const parts = tracks.map((t, i) => partXml(t, 'P' + (i + 1), o)).join('') + drums.map((t, i) => drumPartXml(t, 'D' + (i + 1))).join('');
    return `<?xml version="1.0" encoding="UTF-8" standalone="no"?>\n<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">\n` +
      `<score-partwise version="4.0"><work><work-title>${xmlEsc(song.title || 'Song')}</work-title></work><identification><encoding><software>${xmlEsc(CONFIG.app.name)}</software><encoding-date>${new Date().toISOString().slice(0, 10)}</encoding-date></encoding></identification>${list}${parts}</score-partwise>`;
  };
  EX.exportMusicXml = function (o) { const x = EX.buildMusicXml(o); download(new Blob([x], { type: 'application/vnd.recordare.musicxml+xml' }), fileBase() + '.musicxml'); return x.length; };

  /* ========================================================= PRINT / PDF == */
  /**
   * 0.1.62 · The elements of a printed track split by system (line of music). The print view draws the
   * WHOLE track in every system and clips it (a <use> of the track per system): fine on screen, but a
   * PDF of a long song then holds every note once per system. Here each system gets only the elements
   * whose box reaches its band (measured in the page, transforms included), so the PDF shows the same
   * picture with 10–20× fewer elements. null if the boxes cannot be measured (the <use> way is used).
   */
  function systemParts(r) {
    const NS = 'http://www.w3.org/2000/svg', box = document.createElementNS(NS, 'svg');
    box.setAttribute('width', r.width);
    box.setAttribute('height', r.systemTop + (r.lines + 1) * r.sysH);
    box.style.cssText = 'position:fixed;left:-100000px;top:0;visibility:hidden;pointer-events:none';
    try {
      box.innerHTML = r.inner;
      document.body.appendChild(box);
      const origin = box.getBoundingClientRect(), pad = 3;   // pad: strokes are outside the measured box
      const parts = Array.from({ length: r.lines }, () => []);
      for (const node of box.children) {
        const b = node.getBoundingClientRect();
        const top = b.top - origin.top - pad, bottom = b.bottom - origin.top + pad;
        for (let ln = 0; ln < r.lines; ln++) {
          const y0 = ln === 0 ? 0 : r.systemTop + ln * r.sysH, y1 = r.systemTop + (ln + 1) * r.sysH;
          if (bottom >= y0 && top <= y1) parts[ln].push(node.outerHTML);
        }
      }
      return parts.map(p => p.join(''));
    } catch (e) { return null; }
    finally { box.remove(); }
  }
  // The print page of the chosen tracks (every track on a new page). forPdf: without the preview bar
  // and without the automatic print dialog (0.1.62 · used to save the PDF file directly).
  function printPage(o, forPdf) {
    const song = SDAW.store.song;
    const tracks = melodicTracks().filter(t => !o.tracks || o.tracks.includes(t.id));
    if (!tracks.length) return null;
    let defs = '', body = '';
    tracks.forEach((t, ti) => {
      const mode = (t.type === 'guitar' || t.type === 'bass') ? o.mode : 'score';
      const r = SDAW.notation.renderForPrint(t.id, mode, 1060);
      if (!r) return;
      const id = 'trk' + ti;
      // PDF: each system carries only the elements that reach it (the same picture, far fewer elements to draw)
      const parts = forPdf ? systemParts(r) : null;
      if (!parts) defs += `<g id="${id}">${r.inner}</g>`;
      body += `<section class="track${ti ? ' newpage' : ''}">`;
      for (let ln = 0; ln < r.lines; ln++) {
        const y = ln === 0 ? 0 : r.systemTop + ln * r.sysH, h = ln === 0 ? r.systemTop + r.sysH : r.sysH;
        body += `<svg class="sys" viewBox="0 ${y} ${r.width} ${h}" preserveAspectRatio="xMinYMin meet">${parts ? parts[ln] : `<use href="#${id}"/>`}</svg>`;
      }
      body += '</section>';
    });
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${xmlEsc(song.title || 'Song')}</title>
<style>@page{size:A4 portrait;margin:12mm}body{margin:0;background:#fff;font-family:Segoe UI,Arial,sans-serif}.sys{display:block;width:100%;height:auto;break-inside:avoid;page-break-inside:avoid}
.newpage{break-before:page;page-break-before:always}.bar{position:sticky;top:0;background:#f4f2ff;padding:8px 12px;border-bottom:1px solid #ddd;font-size:14px}@media print{.bar{display:none}}</style></head>
<body>${forPdf ? '' : '<div class="bar">Print preview — use <b>Print</b> and choose <b>"Save as PDF"</b> as the printer to get a PDF. <button onclick="print()">🖨 Print / Save as PDF</button></div>'}
<svg width="0" height="0" style="position:absolute"><defs>${defs}</defs></svg>${body}
${forPdf ? '' : '<script>window.onload=function(){setTimeout(function(){window.print()},400)}<\/script>'}</body></html>`;
    if (['score', 'tab', 'scoretab'].includes(SDAW.app.view)) SDAW.notation.render();
    return html;
  }
  EX.print = function (o) {
    if (!melodicTracks().some(t => !o.tracks || o.tracks.includes(t.id))) return SDAW.toast('Choose at least one melodic track');
    const win = window.open('', '_blank');
    if (!win) return SDAW.toast('The browser blocked the print window — allow pop-ups for this page');
    const html = printPage(o, false);
    win.document.open(); win.document.write(html); win.document.close();
  };
  /**
   * 0.1.62 · Save the score as a PDF FILE. In ScoreDAW for Windows a "Save as" window asks for the folder
   * and the file name, and Windows makes the PDF from the same page as the print view (A4, 12 mm margins).
   * o = { tracks, mode, open } — open: show the PDF when it is saved. In a browser: the print view.
   * Returns { path, name, bytes } · { cancelled: true } · null (browser print view).
   */
  EX.exportPdf = async function (o) {
    if (!SDAW.desktop?.on) { EX.print(o); return null; }
    const html = printPage(o, true);
    if (!html) throw Error('Choose at least one melodic track');
    return SDAW.desktop.call('savePdf', { html, name: fileBase() + '.pdf', open: !!o.open, testPath: o.testPath || '' });
  };

  /* ================================================================= UI == */
  EX.last = { tab: 'audio', format: 'wav', bits: 16, kbps: 256, sampleRate: 44100, normalize: true, drums: true, unfold: true, chords: true, tabStaff: true, mode: 'scoretab', openPdf: true };
  EX.open = function (tab) {
    const { el, $ } = SDAW;
    const o = Object.assign({}, EX.last); if (tab) o.tab = tab;
    const mel = melodicTracks();
    const all = SDAW.store.song.tracks;
    if (!o.tracks) o.tracks = all.map(t => t.id);
    o.tracks = o.tracks.filter(id => all.some(t => t.id === id)); if (!o.tracks.length) o.tracks = all.map(t => t.id);
    const body = el('div', { class: 'ex-body' });
    const close = () => back.remove();
    // 0.1.69 · Guitar Pro (.gp5) and Cubase / Ableton (project files) next to MIDI and MusicXML
    const TABS = [['audio', '🎧 Audio (WAV / MP3)'], ['midi', '🎹 MIDI'], ['xml', '🎼 MusicXML'], ['gp', '🎸 Guitar Pro'], ['daw', '🎛 Cubase / Ableton'], ['print', '🖨 Print / PDF']];
    const tabsEl = el('div', { class: 'st-tabs' });
    function render() {
      tabsEl.innerHTML = '';
      TABS.forEach(([id, l]) => tabsEl.appendChild(el('button', { class: 'st-tab' + (o.tab === id ? ' active' : ''), onclick: () => { o.tab = id; render(); } }, l)));
      body.innerHTML = '';
      const row = (label, ctrl) => el('div', { class: 'st-row ag-row' }, [el('label', {}, label), ctrl, el('span')]);
      const radio = (key, val, label) => el('label', { class: 'ag-check-opt' }, [el('input', { type: 'radio', name: 'ex-' + key, checked: o[key] === val ? true : null, onchange: () => { o[key] = val; render(); } }), label]);
      const check = (key, label) => el('label', { class: 'ag-check-opt' }, [el('input', { type: 'checkbox', checked: o[key] ? true : null, onchange: e => { o[key] = e.target.checked; } }), label]);
      const sel = (key, opts, num) => el('select', { onchange: e => { o[key] = num ? +e.target.value : e.target.value; } }, opts.map(([v, l]) => el('option', { value: v, selected: o[key] === v ? true : null }, l)));
      const trackPick = (withDrums) => el('div', { class: 'ex-tracks' }, (withDrums ? SDAW.store.song.tracks : mel).map(t => el('label', { class: 'ag-check-opt' }, [el('input', { type: 'checkbox', checked: o.tracks.includes(t.id) ? true : null, onchange: e => { o.tracks = e.target.checked ? o.tracks.concat(t.id) : o.tracks.filter(x => x !== t.id); } }), (SDAW.TRACK_ICONS[t.type] || '') + ' ' + t.name])));
      const info = txt => el('div', { class: 'st-note' }, txt);
      const go = (label, fn) => el('button', { class: 'btn primary ag-go ex-go', onclick: fn }, label);
      if (o.tab === 'audio') {
        body.append(
          info('The whole song is rendered with every instrument, pedalboard, reverb / delay, mixer volume and pan, swing, and the repeats / alternate endings. Muted tracks are left out (solo works too).'),
          row('Format', el('div', { class: 'sg-inline' }, [radio('format', 'wav', 'WAV (lossless)'), radio('format', 'mp3', 'MP3')])),
          o.format === 'wav' ? row('Bit depth', sel('bits', [[16, '16-bit (CD)'], [24, '24-bit (studio)']], true)) : row('Quality', sel('kbps', [[128, '128 kbps'], [192, '192 kbps'], [256, '256 kbps'], [320, '320 kbps (best)']], true)),
          row('Sample rate', sel('sampleRate', [[44100, '44.1 kHz'], [48000, '48 kHz']], true)),
          // 0.1.68 · Level: peak −1 dB (as before), a loudness target with a true-peak limiter, or the mix level
          SDAW.loudness ? row('Level', el('select', { class: 'ex-level', 'aria-label': 'Level of the exported file', onchange: e => { Object.assign(o, SDAW.loudness.levelOptions(e.target.value)); } },
            SDAW.loudness.LEVELS.map(lv => el('option', { value: lv.id, selected: SDAW.loudness.levelOf(o) === lv.id ? true : null }, lv.label)))) : row('Level', check('normalize', 'Normalize to −1 dB (loudest peak)')),
          row('Stems', check('stems', 'One WAV per track (stems) in a ZIP — for mixing in another program')),
          go('🎧 Export ' + (o.stems ? 'stems (ZIP)' : o.format === 'mp3' ? 'MP3' : 'WAV'), runAudio));
      } else if (o.tab === 'midi') {
        body.append(
          info('Standard MIDI File for Cubase, FL Studio, Ableton, Logic, Reaper… One track per instrument with its General MIDI sound, volume and pan; drums and percussion on channel 10; tempo, key and section markers. Sounds and effects are not part of MIDI; bends become pitch-bend.'),
          row('Drums', check('drums', 'Include drum and percussion tracks')),
          row('Repeats', check('unfold', 'Write the repeats and endings out (as they play)')),
          go('🎹 Export MIDI', () => {
            const n = EX.exportMidi(o); save(); close();
            // 0.1.66 · tell when tracks had to share a MIDI channel (more than 15 melodic tracks)
            const shared = (EX.lastMidiInfo && EX.lastMidiInfo.shared) || [];
            SDAW.toast('MIDI exported (' + Math.round(n / 1024) + ' KB)' + (shared.length ? ' · ⚠ a MIDI file has 15 melodic channels: ' + shared.map(g => g.tracks.length).reduce((a, b) => a + b, 0) +
              ' tracks share ' + shared.length + ' channel(s). In your DAW, give each MIDI track its own instrument.' : ''));
          }));
      } else if (o.tab === 'xml') {
        body.append(
          info('Opens in Guitar Pro, MuseScore, Sibelius and Finale with notation + TAB, voices, ties (also across barlines), triplets, dynamics, techniques (hammer-on, pull-off, slides in / out / between notes, bends, harmonics, vibrato, tap, palm mute, dead / ghost notes), chord symbols (also slash chords), sections, repeats, endings, swing, and drums on a percussion staff.'),
          el('div', { class: 'ag-sub' }, 'Tracks'), trackPick(true),
          row('Guitar / bass', check('tabStaff', 'Add a TAB staff under the notation')),
          row('Chords', check('chords', 'Chord symbols above the staff')),
          go('🎼 Export MusicXML', () => { if (!o.tracks.length) return SDAW.toast('Choose at least one track'); const n = EX.exportMusicXml({ tracks: o.tracks, tab: o.tabStaff, chords: o.chords, drums: true }); save(); close(); SDAW.toast('MusicXML exported (' + Math.round(n / 1024) + ' KB) — open it in Guitar Pro or MuseScore'); }));
      } else if (o.tab === 'gp' && SDAW.gpExport) {
        // 0.1.69 · a Guitar Pro 5 file: opens in Guitar Pro 5–8, TuxGuitar, MuseScore and Songsterr
        body.append(
          info('A Guitar Pro file (.gp5) that opens in Guitar Pro 5, 6, 7 and 8, TuxGuitar, MuseScore and Songsterr: notation + TAB with the strings and frets of each note, techniques (hammer-on, pull-off, slides, bends, vibrato, harmonics, palm mute, let ring, dead and ghost notes, strums), chord names, sections, repeats, tempo and the sound of each track. Guitars that play lower than their open strings get a lower tuning (Drop D, D standard…). Lyrics, audio tracks and the sound of the rigs are not part of the file.'),
          el('div', { class: 'ag-sub' }, 'Tracks'), trackPick(true),
          go('🎸 Export Guitar Pro (.gp5)', () => {
            if (!o.tracks.length) return SDAW.toast('Choose at least one track');
            try {
              const r = SDAW.gpExport.export({ tracks: o.tracks }); save(); close();
              const notes = [];
              if (r.retuned.length) notes.push('lower tuning: ' + r.retuned.join(', '));
              if (r.dropped) notes.push(r.dropped + ' note(s) with no free string left out');
              if (r.skipped.length) notes.push('audio tracks not included: ' + r.skipped.length);
              SDAW.toast('Guitar Pro file exported · ' + r.tracks + ' track(s) · ' + Math.max(1, Math.round(r.bytes / 1024)) + ' KB' + (notes.length ? ' · ' + notes.join(' · ') : ''));
            } catch (e) { SDAW.toast('Guitar Pro: ' + e.message); }
          }));
      } else if (o.tab === 'daw' && SDAW.dawProjects) {
        // 0.1.69 · project files: Cubase (DAWproject) and Ableton Live (.als), notes of every track
        const run = (fn, label) => async ev => {
          const b = ev.currentTarget, text = b.textContent; b.disabled = true; b.textContent = 'Preparing…';
          try {
            const r = await fn(); save(); close();
            SDAW.toast(label + ' exported · ' + r.tracks + ' track(s) · ' + r.notes + ' notes' + (r.skipped.length ? ' · not included (no notes): ' + r.skipped.join(', ') : ''));
          } catch (e) { b.disabled = false; b.textContent = text; SDAW.toast(label + ': ' + e.message); }
        };
        body.append(
          info('A project file that opens directly in the other program, with one MIDI track per ScoreDAW track (its notes, name, volume, pan and mute), the tempo, the time signature and the section names. Repeats are written out as they play. Choose the instruments in the other program; for the sound of ScoreDAW, also export WAV stems (Audio tab).'),
          el('div', { class: 'ex-daw' }, [
            el('div', { class: 'ex-daw-card' }, [el('strong', {}, 'Cubase'), el('span', {}, 'DAWproject file (.dawproject) · Cubase 14 or newer, also Studio One 6.5+ and Bitwig 5+ (File › Import › DAWproject).'),
              el('button', { class: 'btn primary', onclick: run(SDAW.dawProjects.exportCubase, 'Cubase project') }, '🎛 Export for Cubase')]),
            el('div', { class: 'ex-daw-card' }, [el('strong', {}, 'Ableton Live'), el('span', {}, 'Live Set (.als) · Ableton Live 12 or newer (Lite opens up to 16 tracks). Double-click the file or use File › Open Live Set.'),
              el('button', { class: 'btn primary', onclick: run(SDAW.dawProjects.exportAbleton, 'Ableton Live Set') }, '🎛 Export for Ableton Live')])]),
          info('⚠ New in 0.1.69: these files follow the official formats but have not been opened in Cubase or Ableton yet. If one does not open, export MIDI instead (MIDI tab) and tell us.'));
      } else {
        const desk = !!SDAW.desktop?.on;   // ScoreDAW for Windows: the PDF is saved directly to a file
        body.append(...[
          info(desk ? 'Saves the score of each chosen track as a PDF file (A4, every track starts on a new page). A window asks for the folder and the file name.'
            : 'Opens a print page with the score of each chosen track (every track starts on a new page). In the print dialog choose "Save as PDF" to get a PDF file.'),
          el('div', { class: 'ag-sub' }, 'Tracks'), trackPick(),
          row('Guitar / bass', sel('mode', [['scoretab', 'Score + Tab'], ['score', 'Score only'], ['tab', 'Tab only']])),
          desk ? row('After saving', check('openPdf', 'Open the PDF (to view or print it)')) : null,
          desk ? go('📄 Save as PDF…', savePdf)
            : go('🖨 Open print view', () => { if (!o.tracks.length) return SDAW.toast('Choose at least one track'); save(); EX.print({ tracks: o.tracks, mode: o.mode }); close(); })].filter(Boolean));
      }
    }
    function save() { Object.assign(EX.last, o); }
    // 0.1.62 · Save as PDF (Windows): the "Save as" window chooses the folder and the name
    async function savePdf() {
      if (!o.tracks.length) return SDAW.toast('Choose at least one track');
      save();
      const b = body.querySelector('.ex-go'), label = b.textContent;
      b.disabled = true; b.textContent = 'Preparing the PDF…';
      try {
        const r = await EX.exportPdf({ tracks: o.tracks, mode: o.mode, open: o.openPdf });
        if (!r || r.cancelled) { b.disabled = false; b.textContent = label; return; }
        close();
        SDAW.toast('PDF saved · ' + r.name + ' (' + Math.max(1, Math.round(r.bytes / 1024)) + ' KB)');
      } catch (e) { b.disabled = false; b.textContent = label; SDAW.toast('PDF: ' + e.message); }
    }
    async function runAudio() {
      save();
      const prog = el('div', { class: 'ex-progress' }, [el('div', { class: 'ex-msg' }, 'Preparing…'), el('div', { class: 'st-meter' }, [el('i')])]);
      body.innerHTML = ''; body.appendChild(prog);
      const set = (msg, p) => { prog.querySelector('.ex-msg').textContent = msg + ' ' + Math.round(p * 100) + '%'; prog.querySelector('i').style.width = Math.round(p * 100) + '%'; };
      try {
        const r = await EX.exportAudio(o, set);
        close();
        if (o.stems) { SDAW.toast(r.count + ' stems exported in a ZIP (' + (r.size / 1048576).toFixed(1) + ' MB)'); return; }
        SDAW.toast((o.format === 'mp3' ? 'MP3' : 'WAV') + ' exported: ' + Math.floor(r.seconds / 60) + ':' + String(Math.round(r.seconds % 60)).padStart(2, '0') + ' · ' + (r.size / 1048576).toFixed(1) + ' MB' + EX.loudnessText(r));
      } catch (e) { console.error(e); SDAW.toast('Export failed: ' + e.message); render(); }
    }
    const back = el('div', { class: 'modal-back', onmousedown: e => { if (e.target === back) close(); } }, [
      el('div', { class: 'modal st-modal ex-modal' }, [
        el('button', { class: 'close', onclick: close }, '×'),
        el('h2', { style: { margin: '0 0 8px' } }, '⇪ Export'),
        tabsEl, body
      ])
    ]);
    $('#modalRoot').appendChild(back);
    render();
  };

})(window.SDAW);
