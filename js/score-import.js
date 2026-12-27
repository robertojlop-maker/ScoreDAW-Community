/* ScoreDAW · Open a score as a new song (0.1.69)
 * ------------------------------------------------------------------------------------------------
 * Import → "Score file": MusicXML (.musicxml / .xml / .mxl — MuseScore, Sibelius, Finale, Dorico…)
 * and Guitar Pro (.gp / .gpx / .gp5 / .gp4 / .gp3). The file is read by musicxml-import.js or
 * gp-import.js into a neutral SCORE object (see musicxml-import.js); this file turns that score into
 * a NEW ScoreDAW song:
 *
 *   - one track per part, with a sound chosen from the part's General MIDI program and name
 *     (guitars get the realistic Guitar Rig when it is installed, drums the Studio Kit…);
 *   - the notes keep their timing, duration, velocity, voice, triplets, guitar string / fret and
 *     techniques (hammer-on, pull-off, slide, bend, vibrato, harmonics, palm mute, dead / ghost notes…);
 *   - the lyrics stay under their notes; chord symbols, rehearsal marks (→ song sections), repeats,
 *     alternate endings, segno / coda, tempo, key and time signature come along.
 *
 * ScoreDAW has one tempo and one time signature per song: a score that changes them keeps its notes
 * in time and the import report says so. The current song is replaced only after the file has been
 * read without errors (and after the usual "Save changes?" question when the song has changes).
 * Nothing here touches the song generators or the singers.
 * ------------------------------------------------------------------------------------------------ */
(function (SDAW) {
  'use strict';

  /* ============================================================================ CONFIG ==== */
  const CONFIG = {
    accept: '.musicxml,.xml,.mxl,.gp,.gpx,.gp5,.gp4,.gp3',
    maxBytes: 40 * 1024 * 1024,
    maxBars: 2000,
    sectionColors: { intro: '#9b5cff', verse: '#3fa9ff', pre: '#29e0c8', chorus: '#2ee66f', bridge: '#ffb13d', solo: '#ff4fd8', outro: '#8e8fb8', other: '#5f7cff' },
    // General MIDI program (0-127) → ScoreDAW instrument; null = decided by the name of the part
    gm: [
      [0, 3, 'Grand Piano'], [4, 4, 'Electric Piano - Rhodes'], [5, 5, 'Electric Piano - Wurlitzer'], [6, 8, 'Grand Piano'], [9, 9, 'Glockenspiel'], [10, 15, 'Grand Piano'],
      [16, 23, 'Organ'],
      [24, 24, 'guitar:nylon'], [25, 25, 'guitar:steel'], [26, 26, 'guitar:hollow'], [27, 28, 'guitar:clean'], [29, 30, 'guitar:drive'], [31, 31, 'guitar:clean'],
      [32, 32, 'Upright Bass'], [33, 33, 'Electric Bass - Finger'], [34, 34, 'Electric Bass - Pick'], [35, 35, 'Electric Bass - Finger'], [36, 37, 'Electric Bass - Pick'], [38, 39, 'Synth Bass'],
      [40, 40, 'Solo Violin'], [41, 41, 'Solo Viola'], [42, 42, 'Cello Section'], [43, 43, 'Contrabass'], [44, 45, 'Violin Section'], [46, 46, 'Concert Harp'], [47, 47, 'Timpani'],
      [48, 51, 'String Ensemble'], [52, 54, 'Warm Pad'], [55, 55, 'String Ensemble'],
      [56, 56, 'Trumpet'], [57, 57, 'Orchestral Trombone'], [58, 58, 'Tuba'], [59, 59, 'Trumpet - Harmon Mute'], [60, 60, 'French Horn'], [61, 63, 'Trumpet Section (salsa)'],
      [64, 67, 'Tenor Sax'], [68, 69, 'Oboe'], [70, 70, 'Bassoon'], [71, 71, 'Clarinet'], [72, 79, 'Orchestral Flute'],
      [80, 80, 'Square Lead'], [81, 87, 'Saw Lead'], [88, 103, 'Warm Pad'], [104, 107, 'guitar:steel'], [108, 108, 'Glockenspiel'], [109, 109, 'Oboe'], [110, 110, 'Solo Violin'], [111, 111, 'Oboe'],
      [112, 119, 'Grand Piano'], [120, 127, 'Warm Pad']
    ],
    guitars: {      // realistic Guitar Rig / light string model
      nylon: ['Real Classical Guitar (Nylon)', 'Classical Guitar - Nylon'], steel: ['Real Acoustic Guitar (Steel)', 'Acoustic Guitar - Steel'],
      hollow: ['Real Electric - Hollow Body', 'Electric Guitar - Clean'], clean: ['Real Electric - Stratocaster', 'Electric Guitar - Clean'],
      drive: ['Real Electric - Les Paul', 'Electric Guitar - Lead']
    },
    // part names that say what the part is (when the file has no MIDI program)
    names: [
      [/drum|percuss|bater|kit\b/i, 'Studio Kit'], [/bass\s*gu|electric bass|bajo|^bass$|^bass\b(?!oon)/i, 'Electric Bass - Finger'], [/contrabass|double bass|upright/i, 'Upright Bass'],
      [/nylon|classical gu|clásica|clasica|requinto/i, 'guitar:nylon'], [/acoustic|steel|acústica|acustica/i, 'guitar:steel'], [/distort|overdrive|lead gu|solo gu/i, 'guitar:drive'],
      [/guitar|guitarra|gtr/i, 'guitar:clean'], [/piano|keys|teclado/i, 'Grand Piano'], [/organ|órgano/i, 'Organ'], [/violin|violín/i, 'Solo Violin'], [/viola/i, 'Solo Viola'],
      [/cello|chelo/i, 'Cello Section'], [/flute|flauta/i, 'Orchestral Flute'], [/clarinet/i, 'Clarinet'], [/oboe/i, 'Oboe'], [/bassoon|fagot/i, 'Bassoon'], [/horn|trompa/i, 'French Horn'],
      [/trumpet|trompeta/i, 'Trumpet'], [/trombone/i, 'Orchestral Trombone'], [/tuba/i, 'Tuba'], [/sax/i, 'Tenor Sax'], [/harp|arpa/i, 'Concert Harp'], [/string|cuerdas/i, 'String Ensemble'],
      [/voice|vocal|voz|canto|soprano|alto|tenor|baritone|singer|melod/i, 'Orchestral Flute'], [/pad|synth/i, 'Warm Pad']
    ],
    // General MIDI drum note → ScoreDAW drum pad (same as the MIDI import)
    drums: { 35: 'kick', 36: 'kick', 37: 'snare', 38: 'snare', 40: 'snare', 39: 'clap', 42: 'hhc', 44: 'hhc', 46: 'hho', 41: 'floor', 43: 'floor', 45: 'tom2', 47: 'tom2',
      48: 'tom1', 50: 'tom1', 49: 'crash', 52: 'crash', 55: 'crash', 57: 'crash', 51: 'ride', 59: 'ride', 53: 'bell', 56: 'perc', 54: 'perc' }
  };
  const SI = SDAW.scoreImport = { CONFIG };

  /* ============================================================================ UNZIP ==== */
  /**
   * The files of a ZIP archive (.mxl, Guitar Pro 7 .gp) → Map(name → Uint8Array).
   * Stored and deflated entries (the browser's DecompressionStream does the inflating).
   */
  SI.unzip = async function (buffer) {
    const b = new Uint8Array(buffer), v = new DataView(b.buffer, b.byteOffset, b.byteLength), out = new Map();
    let eocd = -1;
    for (let i = b.length - 22; i >= Math.max(0, b.length - 65557); i--) if (v.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) throw Error('The archive is damaged (no ZIP directory).');
    const count = v.getUint16(eocd + 10, true);
    let p = v.getUint32(eocd + 16, true);
    if (count > 5000) throw Error('The archive has too many files.');
    for (let k = 0; k < count; k++) {
      if (v.getUint32(p, true) !== 0x02014b50) throw Error('The archive is damaged.');
      const method = v.getUint16(p + 10, true), csize = v.getUint32(p + 20, true), usize = v.getUint32(p + 24, true);
      const nlen = v.getUint16(p + 28, true), elen = v.getUint16(p + 30, true), clen = v.getUint16(p + 32, true), local = v.getUint32(p + 42, true);
      const name = new TextDecoder().decode(b.subarray(p + 46, p + 46 + nlen));
      p += 46 + nlen + elen + clen;
      if (name.endsWith('/') || usize > CONFIG.maxBytes * 4) continue;
      const lnlen = v.getUint16(local + 26, true), lelen = v.getUint16(local + 28, true), start = local + 30 + lnlen + lelen;
      const data = b.subarray(start, start + csize);
      if (method === 0) out.set(name, data.slice());
      else if (method === 8) out.set(name, await inflateRaw(data));
    }
    return out;
  };
  async function inflateRaw(data) {
    const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }

  /* ======================================================================= INSTRUMENTS ==== */
  /** The ScoreDAW instrument for a part of a score */
  SI.instrumentFor = function (part) {
    let pick = null;
    if (part.isDrum) return SDAW.findInstrument('Studio Kit', 'drums');
    const byName = CONFIG.names.find(([re]) => re.test(part.name || ''));
    if (Number.isFinite(part.program) && part.program >= 0) { const r = CONFIG.gm.find(([a, b]) => part.program >= a && part.program <= b); if (r) pick = r[2]; }
    // a part named "Bass" / "Drums" / "Voice" wins over a generic program (many files keep program 0 = piano)
    if (byName && (!pick || part.program === 0 || /bass|drum|voice|vocal|voz/i.test(part.name || ''))) pick = byName[1];
    if (!pick && part.tab) pick = part.tab.strings.length <= 5 && Math.min(...part.tab.strings) < 40 ? 'Electric Bass - Finger' : 'guitar:steel';
    if (!pick) pick = 'Grand Piano';
    if (pick.startsWith('guitar:')) {
      const [real, light] = CONFIG.guitars[pick.slice(7)] || CONFIG.guitars.clean;
      pick = SDAW.guitarRig && SDAW.guitarRig.ok && SDAW.guitarRig.ok() ? real : light;
    }
    return SDAW.findInstrument(pick);
  };

  /* ========================================================================== BUILD ==== */
  const MAJOR_FROM_FIFTHS = f => ((f * 7) % 12 + 12) % 12;
  /** Section colour from its name */
  function sectionColor(name) {
    const n = String(name || '').toLowerCase();
    const k = /intro/.test(n) ? 'intro' : /pre/.test(n) ? 'pre' : /chorus|coro|refrain|estribillo/.test(n) ? 'chorus' : /verse|estrofa|verso/.test(n) ? 'verse' : /bridge|puente/.test(n) ? 'bridge' : /solo|instrumental|interlude/.test(n) ? 'solo' : /outro|coda|ending|final/.test(n) ? 'outro' : 'other';
    return CONFIG.sectionColors[k];
  }
  /**
   * score → { song, report }. report = { tracks, notes, hits, warnings[], skipped[] }.
   * Does not change the open song.
   */
  SI.toSong = function (score) {
    const report = { tracks: 0, notes: 0, hits: 0, lyrics: 0, warnings: (score.warnings || []).slice(), skipped: [] };
    const song = SDAW.store.newSong();
    song.title = String(score.title || 'Imported score').replace(/\s+/g, ' ').trim().slice(0, 100) || 'Imported score';
    const T = CONFIG_T();
    song.tempo = Math.max(T.minTempo, Math.min(T.maxTempo, Math.round((score.tempo || 120) * 1000) / 1000));
    if (score.tempo && song.tempo !== Math.round(score.tempo * 1000) / 1000) report.warnings.push('The tempo ' + score.tempo + ' BPM is outside ScoreDAW\'s range; it is now ' + song.tempo + ' BPM.');
    // time signature: one of ScoreDAW's meters (the notes keep their timing when the file uses another one)
    const ts = score.timeSig || [4, 4];
    const known = (SDAW.TIME_SIGS || []).find(([n, d]) => n === ts[0] && d === ts[1]);
    song.timeSig = known ? known.slice() : [4, 4];
    if (!known) report.warnings.push('The time signature ' + ts.join('/') + ' is not available in ScoreDAW; the song uses 4/4 and the notes keep their timing.');
    const bar = song.timeSig[0] * 16 / song.timeSig[1];
    // key: the tonic of the key signature (major or minor)
    const fifths = Math.max(-7, Math.min(7, Math.round(score.key ? score.key.fifths : 0)));
    const minor = score.key && /minor/i.test(score.key.mode || '');
    const tonic = (MAJOR_FROM_FIFTHS(fifths) + (minor ? 9 : 0)) % 12;
    song.key = (fifths < 0 ? SDAW.FLAT_NAMES : SDAW.NOTE_NAMES)[tonic];
    if (SDAW.noteIndex(song.key) < 0) song.key = SDAW.NOTE_NAMES[tonic];
    song.scale = minor ? 'minor' : 'major';
    song.keyFixed = true;

    // length of the song in bars
    let last = 0;
    (score.parts || []).forEach(p => { p.notes.forEach(n => { last = Math.max(last, n.tick + n.dur); }); p.hits.forEach(h => { last = Math.max(last, h.tick + 1); }); });
    const grid = score.measureGrid || [];
    const gridEnd = grid.length ? grid[grid.length - 1].start + grid[grid.length - 1].len : 0;
    song.bars = Math.max(1, Math.min(CONFIG.maxBars, Math.ceil(Math.max(last, gridEnd) / bar - 1e-6)));
    if (Math.ceil(Math.max(last, gridEnd) / bar) > CONFIG.maxBars) report.warnings.push('The score is longer than ' + CONFIG.maxBars + ' bars; the rest was left out.');
    const end = song.bars * bar;
    // bar of each measure of the file (when the meter changes, a measure can start inside a ScoreDAW bar)
    const barOf = mi => grid[mi] ? Math.round(grid[mi].start / bar) : mi;

    // sections from rehearsal marks / markers
    const marks = [];
    (score.measures || []).forEach((m, mi) => { if (m && m.marker) marks.push({ bar: barOf(mi), name: m.marker }); });
    if (marks.length) {
      if (marks[0].bar > 0) marks.unshift({ bar: 0, name: 'Intro' });
      marks.forEach((mk, i) => {
        const to = i + 1 < marks.length ? marks[i + 1].bar : song.bars;
        if (to > mk.bar) song.sections.push({ id: SDAW.uid('s'), name: mk.name.slice(0, 40), start: mk.bar, length: to - mk.bar, color: sectionColor(mk.name) });
      });
    } else song.sections.push({ id: SDAW.uid('s'), name: 'Song', start: 0, length: song.bars, color: CONFIG.sectionColors.verse });
    // repeats, endings, segno / coda, texts
    (score.measures || []).forEach((m, mi) => {
      if (!m) return;
      const b = barOf(mi); if (b >= song.bars) return;
      const o = {};
      ['rs', 're', 'segno', 'coda', 'fine', 'tocoda', 'dbl'].forEach(k => { if (m[k]) o[k] = true; });
      if (m.end && m.end.length) o.end = m.end.slice(0, 4);
      if (m.jump) o.jump = m.jump;
      if (m.text) o.text = String(m.text).slice(0, 80);
      if (Object.keys(o).length) song.barMarks[b] = Object.assign(song.barMarks[b] || {}, o);
    });
    song.chords = (score.chords || []).filter(c => c.tick < end && c.name).map(c => ({ tick: Math.max(0, Math.round(c.tick * 24) / 24), name: String(c.name).slice(0, 16) }));

    // tracks
    (score.parts || []).forEach((part, pi) => {
      if (!part.notes.length && !part.hits.length) { report.skipped.push(part.name || 'Part ' + (pi + 1)); return; }
      const inst = SI.instrumentFor(part);
      const name = String(part.name || inst.name).replace(/[<>\x00-\x1f]/g, '').trim().slice(0, 60) || inst.name;
      const track = SDAW.makeTrack(inst, name);
      if (Number.isFinite(part.volume)) track.vol = Math.max(0, Math.min(1, part.volume));
      if (Number.isFinite(part.pan)) track.pan = Math.max(-1, Math.min(1, part.pan));
      if (part.mute) track.mute = true;
      const drums = track.type === 'drums';
      const pattern = SDAW.makePattern(drums ? 'drums' : 'notes', name, end, track.color);
      if (drums) {
        const steps = pattern.length;
        part.hits.forEach(h => {
          const row = CONFIG.drums[h.gm] || 'perc', step = Math.round(h.tick);
          if (step < 0 || step >= steps) return;
          pattern.drum.rows[row][step] = Math.max(pattern.drum.rows[row][step], Math.max(0.1, Math.min(1, (h.vel || 90) / 127)));
          report.hits++;
        });
      } else {
        const gtr = track.type === 'guitar' || track.type === 'bass';
        pattern.notes = part.notes.filter(n => n.tick < end).map(n => {
          const note = { id: SDAW.uid('n'), start: Math.max(0, n.tick), dur: Math.max(1 / 24, Math.min(n.dur, end - n.tick)), pitch: Math.max(0, Math.min(127, Math.round(n.pitch))),
            vel: Math.max(1, Math.min(127, Math.round(n.vel || 90))), tech: Object.assign({}, n.tech || {}) };
          if (n.voice) note.voice = Math.max(0, Math.min(3, n.voice));
          if (n.tup) note.tup = 3;
          if (n.dyn) note.dyn = n.dyn;
          // a string / fret is kept only when it matches ScoreDAW's tuning (fixStrings moves the others)
          if (gtr && Number.isFinite(n.string) && Number.isFinite(n.fret)) { note.string = n.string; note.fret = n.fret; }
          if (n.lyric) { note.lyric = String(n.lyric).slice(0, 40); note.lyricSyllabic = n.lyricSyllabic || 'single'; report.lyrics++; }
          if (n.lyricExtend) note.lyricExtend = true;
          return note;
        });
        if (gtr) SDAW.fixStrings(pattern.notes, track.type);
        report.notes += pattern.notes.length;
        if (report.lyrics && pattern.notes.some(n => n.lyric)) track.lyrics = Object.assign({}, track.lyrics || {}, { show: true });
      }
      song.tracks.push(track);
      song.patterns.push(pattern);
      SDAW.store.placePattern(track, pattern, 0, end);
      report.tracks++;
    });
    if (!song.tracks.length) throw Error('The score has no notes ScoreDAW can play.');
    song.gen = { imported: { source: score.source || 'score', title: song.title, at: new Date().toISOString().slice(0, 10) } };
    return { song, report };
  };
  function CONFIG_T() { const T = (window.CONFIG && window.CONFIG.transport) || {}; return { minTempo: T.minTempo || 30, maxTempo: T.maxTempo || 300 }; }

  /* ============================================================================ OPEN ==== */
  /** A chosen file → score (by its extension and its first bytes) */
  SI.readFile = async function (file) {
    if (!file) throw Error('Choose a score file.');
    if (file.size > CONFIG.maxBytes) throw Error('This score file is too large (more than 40 MB).');
    const buffer = await file.arrayBuffer(), name = file.name || '', ext = name.toLowerCase().split('.').pop();
    const b = new Uint8Array(buffer.slice(0, 64));
    const head = new TextDecoder('latin1').decode(b);
    if (/^gp[345]$/.test(ext) || /FICHIER GUITAR PRO|CLIPBOARD GUITAR PRO/.test(head)) return SDAW.gpImport.read(buffer, name);
    if (ext === 'gpx' || head.startsWith('BCFZ') || head.startsWith('BCFS')) return SDAW.gpImport.read(buffer, name);
    if (ext === 'gp') return SDAW.gpImport.read(buffer, name);
    if (['musicxml', 'xml', 'mxl'].includes(ext) || /<\?xml|<score-partwise/.test(head)) return SDAW.musicXmlImport.read(buffer, name);
    throw Error('Choose a MusicXML (.musicxml, .xml, .mxl) or Guitar Pro (.gp, .gpx, .gp5, .gp4, .gp3) file.');
  };
  /** Read a file and open it as the current song. Returns the report. */
  SI.openFile = async function (file) {
    const score = await SI.readFile(file);
    const { song, report } = SI.toSong(score);
    const bad = SDAW.validateProject ? SDAW.validateProject(song) : null;
    if (bad) throw Error('The imported song is not valid: ' + bad);
    if (SDAW.app.loadSong(song) === false) throw Error('Finish recording, importing or saving your take first.');
    SDAW.app.selectDefaultTrack && SDAW.app.selectDefaultTrack();
    report.source = score.source; report.file = file.name;
    SI.last = report;
    return report;
  };
  /** Import panel → "Score file": asks about unsaved changes, chooses the file, opens it and shows a short report */
  SI.pick = async function () {
    if (SDAW.app.guardUnsaved && !(await SDAW.app.guardUnsaved('open a score'))) return;
    const input = document.createElement('input');
    input.type = 'file'; input.accept = CONFIG.accept;
    input.onchange = async () => {
      const file = input.files && input.files[0];
      if (!file) return;
      try { showReport(await SI.openFile(file)); }
      catch (e) { SDAW.toast('⚠ Could not open ' + file.name + ': ' + (e.message || e) + ' — the current song is still open'); }
    };
    input.click();
  };
  /** A small window after the import: what came in, and what changed (tempo / meter changes…) */
  function showReport(r) {
    const { el } = SDAW;
    const lines = [r.tracks + (r.tracks === 1 ? ' track' : ' tracks') + ' · ' + r.notes + ' notes' + (r.hits ? ' · ' + r.hits + ' drum hits' : '') + (r.lyrics ? ' · ' + r.lyrics + ' lyric syllables' : '')];
    SDAW.toast('Opened ' + (r.source || 'score') + ': ' + r.file + ' · ' + lines[0]);
    if (!r.warnings.length && !r.skipped.length) return;
    const dialog = el('dialog', { class: 'modal si-report', 'aria-labelledby': 'si-title' }, [
      el('h2', { id: 'si-title' }, 'Score opened'),
      el('p', {}, r.file + ' · ' + lines[0]),
      r.warnings.length ? el('ul', {}, r.warnings.map(w => el('li', {}, w))) : null,
      r.skipped.length ? el('p', {}, 'Parts without notes (left out): ' + r.skipped.join(', ')) : null,
      el('div', { class: 'si-actions' }, [el('button', { class: 'btn primary', onclick: () => dialog.close() }, 'OK')])
    ].filter(Boolean));
    dialog.style.cssText = 'margin:auto;color:var(--text,#f3f2ff);background:#1d1f39;width:min(520px,92vw);max-height:80vh;overflow:auto;border:1px solid #595382;padding:20px 22px;border-radius:14px';
    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    document.body.append(dialog); dialog.showModal();
  }
})(window.SDAW);
