/* ScoreDAW · Guitar Pro import (0.1.69)
 * ------------------------------------------------------------------------------------------------
 * Reads Guitar Pro files into the neutral SCORE object of musicxml-import.js (score-import.js then
 * builds the new song):
 *
 *   .gp3 / .gp4 / .gp5   Guitar Pro 3, 4, 5 (binary)
 *   .gpx                 Guitar Pro 6 (compressed BCFZ / BCFS container with score.gpif inside)
 *   .gp                  Guitar Pro 7 and 8 (ZIP with Content/score.gpif)
 *
 * What comes in: tracks with their tuning, MIDI program, volume and pan; every note with string and
 * fret, duration (dots, triplets and other tuplets), voices 1–2 (GP5) / 1–4 (GP6+), velocity, tied
 * notes (one longer note), and the techniques ScoreDAW knows: hammer-on / pull-off, slides (shift,
 * legato, in / out), bends (pre-bend, release), vibrato, natural / artificial harmonics, palm mute,
 * let ring, dead and ghost notes, accents, staccato, tremolo picking, tapping, strums; drum tracks;
 * lyrics; markers (→ sections); repeats and alternate endings; tempo, key and time signature.
 * Effects of the Guitar Pro sound engine (RSE) and automations are not read.
 *
 * Time unit of the result: 1 tick = one 16th note (a quarter note = 4 ticks).
 * ------------------------------------------------------------------------------------------------ */
(function (SDAW) {
  'use strict';

  /* ============================================================================ CONFIG ==== */
  const CONFIG = {
    maxBytes: 40 * 1024 * 1024,
    maxNotes: 400000,
    graceTicks: 0.5,               // a grace note: a 32nd note before its main note
    bendUnit: 50,                  // GP bend value per semitone (100 = a full tone)
    // GP dynamics (GP3-5 velocity steps and GP6+ names) → MIDI velocity
    dyn: { PPP: 15, PP: 31, P: 47, MP: 63, MF: 79, F: 95, FF: 111, FFF: 127 }
  };
  const GPI = SDAW.gpImport = { CONFIG };

  /* =================================================================== BINARY READER ==== */
  class Reader {
    constructor(buffer) { this.b = new Uint8Array(buffer); this.v = new DataView(this.b.buffer, this.b.byteOffset, this.b.byteLength); this.p = 0; }
    need(n) { if (this.p + n > this.b.length) throw Error('The Guitar Pro file is incomplete or damaged.'); }
    skip(n) { this.need(n); this.p += n; }
    u8() { this.need(1); return this.b[this.p++]; }
    i8() { this.need(1); return this.v.getInt8(this.p++); }
    bool() { return this.u8() !== 0; }
    i16() { this.need(2); const x = this.v.getInt16(this.p, true); this.p += 2; return x; }
    i32() { this.need(4); const x = this.v.getInt32(this.p, true); this.p += 4; return x; }
    f64() { this.need(8); const x = this.v.getFloat64(this.p, true); this.p += 8; return x; }
    str(n) { this.need(n); const s = latin1(this.b.subarray(this.p, this.p + n)); this.p += n; return s; }
    byteSizeString(count) { const size = this.u8(); const s = this.str(count); return s.slice(0, Math.min(size, count)); }
    intSizeString() { const n = this.i32(); if (n < 0 || n > 1e6) throw Error('The Guitar Pro file is damaged.'); return this.str(n); }
    intByteSizeString() { const n = this.i32(); if (n < 0 || n > 1e6) throw Error('The Guitar Pro file is damaged.'); return n ? this.byteSizeString(n - 1) : ''; }
    color() { this.skip(4); }
  }
  // Guitar Pro 3-5 texts are in the Windows code page (Latin-1 is the common case)
  const latin1 = bytes => { try { return new TextDecoder('windows-1252').decode(bytes); } catch (e) { return String.fromCharCode(...bytes); } };

  /* ======================================================================= GP 3 / 4 / 5 ==== */
  function readBinary(buffer) {
    const r = new Reader(buffer);
    const version = r.byteSizeString(30);
    const m = version.match(/v(\d)\.(\d+)/);
    if (!m || !/GUITAR PRO/.test(version)) throw Error('This is not a Guitar Pro 3, 4 or 5 file.');
    if (/^CLIPBOARD/.test(version)) throw Error('This is a Guitar Pro clipboard file, not a song.');
    const major = +m[1], minor = +m[2], v5 = major === 5, v4 = major === 4, gp500 = v5 && minor === 0;
    if (major < 3 || major > 5) throw Error('This Guitar Pro version is not supported.');
    const score = newScore('Guitar Pro ' + major);
    // ---- song information
    score.title = r.intByteSizeString().trim(); r.intByteSizeString(); score.artist = r.intByteSizeString().trim();
    r.intByteSizeString(); r.intByteSizeString(); if (v5) r.intByteSizeString();
    r.intByteSizeString(); r.intByteSizeString(); r.intByteSizeString();
    const notices = r.i32(); for (let i = 0; i < notices; i++) r.intByteSizeString();
    let tripletFeel = false;
    if (!v5) tripletFeel = r.bool();
    let lyrics = null;
    if (v4 || v5) { lyrics = { track: r.i32(), lines: [] }; for (let i = 0; i < 5; i++) lyrics.lines.push({ bar: r.i32(), text: r.intSizeString() }); }
    if (v5) {
      if (!gp500) { r.i32(); r.i32(); r.skip(11); }                       // RSE master volume + equalizer
      r.skip(4 * 7); r.skip(2);                                           // page setup sizes, margins, proportion, header flags
      for (let i = 0; i < 10; i++) r.intByteSizeString();                 // page header / footer texts
      r.intByteSizeString();                                              // tempo name
    }
    const tempo = r.i32();
    if (v5 && !gp500) r.bool();                                           // hide tempo
    const keyFifths = v5 ? r.i8() : r.i32();
    if (v4) r.i8(); else if (v5) r.i32();                                 // octave
    // ---- 64 MIDI channels
    const channels = [];
    for (let i = 0; i < 64; i++) { channels.push({ program: r.i32(), volume: r.i8(), pan: r.i8() }); r.skip(4); r.skip(2); }
    // ---- directions (GP5): coda, segno, fine… (bar numbers)
    const directions = {};
    if (v5) {
      ['coda', 'dcoda', 'segno', 'ssegno', 'fine'].forEach(k => { directions[k] = r.i16(); });
      ['DC', 'DC al Coda', 'DC al Double Coda', 'DC al Fine', 'DS', 'DS al Coda', 'DS al Double Coda', 'DS al Fine', 'DSS', 'DSS al Coda', 'DSS al Double Coda', 'DSS al Fine', 'Da Coda', 'Da Double Coda']
        .forEach(k => { directions['jump:' + k] = r.i16(); });
      r.i32();                                                            // master reverb
    }
    const measureCount = r.i32(), trackCount = r.i32();
    if (measureCount < 0 || measureCount > 5000 || trackCount < 1 || trackCount > 64) throw Error('The Guitar Pro file is damaged.');
    score.tempo = tempo >= 20 && tempo <= 400 ? tempo : 120;
    score.key = { fifths: Math.max(-7, Math.min(7, keyFifths)), mode: 'major' };

    // ---- measure headers
    const headers = [];
    let prev = null;
    for (let i = 0; i < measureCount; i++) {
      if (v5 && prev) r.skip(1);
      const flags = r.u8(), h = { num: prev ? prev.num : 4, den: prev ? prev.den : 4, rs: false, re: 0, alt: 0, marker: null, dbl: !!(flags & 0x80) };
      if (flags & 0x01) h.num = r.i8();
      if (flags & 0x02) h.den = r.i8();
      h.rs = !!(flags & 0x04);
      if (flags & 0x08) h.re = r.i8();
      if (!v5 && (flags & 0x10)) h.alt = r.u8();
      if (flags & 0x20) { h.marker = r.intByteSizeString(); r.color(); }
      if (flags & 0x40) { const root = r.i8(), type = r.i8(); if (i === 0) score.key = { fifths: Math.max(-7, Math.min(7, root)), mode: type ? 'minor' : 'major' }; }
      if (v5 && (flags & 0x10)) h.alt = r.u8();
      if (v5) {
        if (flags & 0x03) r.skip(4);                                      // beams
        if (!(flags & 0x10)) r.skip(1);
        h.tripletFeel = r.u8();
      }
      // GP3 / GP4 store the number of the ending; GP5 stores a mask of endings (1, 2, 3…)
      if (!v5 && h.alt) {
        let existing = 0;
        for (let k = headers.length - 1; k >= 0; k--) { if (headers[k].rs) break; existing |= headers[k].alt; }
        h.alt = ((1 << h.alt) - 1) ^ existing;
      }
      if (i > 0 && (h.num !== prev.num || h.den !== prev.den)) score.warnings.push('meterChange');
      headers.push(h); prev = h;
    }
    // ---- tracks
    const tracks = [];
    for (let t = 0; t < trackCount; t++) {
      if (v5 && (t === 0 || gp500)) r.skip(1);
      const flags = r.u8();
      const tr = { name: r.byteSizeString(40).trim(), isDrum: !!(flags & 0x01), mute: v5 ? !!(flags & 0x20) : false, strings: [] };
      const count = r.i32();
      for (let i = 0; i < 7; i++) { const p = r.i32(); if (i < count) tr.strings.push(p); }
      r.i32();                                                            // port
      const ch = r.i32() - 1; r.i32();                                    // channel, effect channel
      const c = channels[ch] || { program: 0, volume: 104, pan: 64 };
      if (ch === 9) tr.isDrum = true;
      tr.program = Math.max(0, c.program);
      tr.volume = Math.max(0, Math.min(127, c.volume * 8)) / 127;        // GP stores volume / 8
      tr.pan = (Math.max(0, Math.min(127, c.pan * 8)) - 64) / 64;
      r.i32(); r.i32(); r.color();                                        // frets, capo, colour
      if (v5) {
        r.i16(); r.u8(); r.u8(); r.u8();                                  // settings, accentuation, bank, humanize
        r.skip(4 * 3); r.skip(12);                                        // clef transpose ×2, unknown, unknown
        r.i32(); r.i32(); r.i32(); if (gp500) { r.i16(); r.skip(1); } else r.i32();    // RSE instrument
        if (!gp500) { r.skip(4); r.intByteSizeString(); r.intByteSizeString(); }        // RSE equalizer, effect, category
      }
      tracks.push(tr);
    }
    if (v5) r.skip(gp500 ? 2 : 1);

    // ---- measures: measure 1 of every track, measure 2 of every track…
    const parts = tracks.map(tr => ({ name: tr.name, program: tr.isDrum ? null : tr.program, isDrum: tr.isDrum, volume: tr.volume, pan: tr.pan, mute: tr.mute,
      tab: tr.isDrum ? null : { strings: tr.strings.slice().reverse() }, notes: [], hits: [], _open: {}, _lastOnString: {}, _beats: [] }));
    let start = 0, total = 0;
    headers.forEach((h, mi) => {
      const len = h.num * 16 / h.den;
      score.measureGrid.push({ start, len, nominal: len });
      const mk = {};
      if (h.marker) mk.marker = h.marker.slice(0, 40);
      if (h.rs) mk.rs = true;
      if (h.re > 0) mk.re = true;
      if (h.alt) { const end = []; for (let k = 0; k < 8; k++) if (h.alt & (1 << k)) end.push(k + 1); if (end.length) mk.end = end; }
      if (h.dbl) mk.dbl = true;
      score.measures.push(mk);
      tracks.forEach((tr, ti) => {
        const part = parts[ti];
        const voices = v5 ? 2 : 1;
        for (let vo = 0; vo < voices; vo++) {
          let pos = start;
          const beats = r.i32();
          if (beats < 0 || beats > 512) throw Error('The Guitar Pro file is damaged.');
          for (let b = 0; b < beats; b++) pos += readBeat(r, part, tr, pos, vo, { v4, v5, gp500 }, score);
        }
        if (v5 && r.p < r.b.length) r.u8();                               // line break (can be missing at the end of the file)
      });
      start += len;
      total = parts.reduce((a, p) => a + p.notes.length + p.hits.length, 0);
      if (total > CONFIG.maxNotes) throw Error('This Guitar Pro file has too many notes to import.');
    });
    // GP5 directions → bar marks
    if (v5) {
      const put = (bar, k, val) => { if (bar > 0 && score.measures[bar - 1]) score.measures[bar - 1][k] = val; };
      put(directions.segno, 'segno', true); put(directions.coda, 'coda', true); put(directions.fine, 'fine', true);
      Object.keys(directions).filter(k => k.startsWith('jump:')).forEach(k => { const bar = directions[k]; if (bar > 0) put(bar, k.includes('Coda') && !k.startsWith('jump:Da') ? 'tocoda' : 'jump', k.includes('Coda') && !k.startsWith('jump:Da') ? true : k.slice(5).replace('DC', 'D.C.').replace('DSS', 'D.S.S.').replace('DS', 'D.S.')); });
    }
    if (lyrics && lyrics.track > 0 && parts[lyrics.track - 1]) placeLyrics(parts[lyrics.track - 1], lyrics.lines, score.measureGrid, true);
    if (score.warnings.includes('meterChange')) score.warnings = score.warnings.filter(w => w !== 'meterChange').concat('The song changes its time signature. ScoreDAW keeps one time signature: the notes keep their timing.');
    if (tripletFeel || headers.some(h => h.tripletFeel)) score.warnings.push('The song uses "triplet feel" (swing); the notes are imported straight.');
    score.timeSig = [headers[0] ? headers[0].num : 4, headers[0] ? headers[0].den : 4];
    score.bars = headers.length;
    parts.forEach(finishPart);
    score.parts = parts;
    return score;
  }

  /** One beat of a GP3-5 measure. Returns its length in ticks (0 for an empty beat). */
  function readBeat(r, part, tr, pos, voice, V, score) {
    const flags = r.u8();
    let status = 1;
    if (flags & 0x40) status = r.u8();                                   // 0 empty, 1 normal, 2 rest
    const value = r.i8();
    let ticks = 16 / Math.pow(2, value + 2);                             // -2 whole … 4 = 64th
    if (flags & 0x01) ticks *= 1.5;
    let tup = 0;
    if (flags & 0x20) { const n = r.i32(); const times = { 3: 2, 5: 4, 6: 4, 7: 4, 9: 8, 10: 8, 11: 8, 12: 8, 13: 8 }[n]; if (times) { ticks = ticks * times / n; tup = n; } }
    const beat = { vib: false, strum: null, tap: false, harm: null };
    if (flags & 0x02) readChord(r, tr.strings.length, V, pos, score, part);
    if (flags & 0x04) r.intByteSizeString();                              // text
    if (flags & 0x08) readBeatEffects(r, V, beat);
    if (flags & 0x10) readMixTable(r, V, score);
    // notes
    const stringFlags = r.u8();
    const n = tr.strings.length;
    for (let s = 1; s <= n; s++) {
      if (!(stringFlags & (1 << (7 - s)))) continue;                       // string 1 = highest
      readNote(r, part, tr, s, pos, ticks, voice, V, beat, tup);
    }
    if (V.v5) { const f2 = r.i16(); if (f2 & 0x800) r.u8(); }
    if (status !== 0 && status !== 2 && stringFlags) part._beats.push({ tick: pos, voice });
    return status === 0 ? 0 : ticks;
  }
  function readChord(r, strings, V, pos, score, part) {
    const newFormat = r.bool();
    let name = '';
    if (!newFormat) {
      name = r.intByteSizeString();
      const first = r.i32(); if (first) for (let i = 0; i < 6; i++) r.i32();
    } else if (!V.v4 && !V.v5) {                                          // GP3 new chord
      r.bool(); r.skip(3); r.i32(); r.i32(); r.i32(); r.i32(); r.i32(); r.bool();
      name = r.byteSizeString(22); r.i32(); r.i32(); r.i32(); r.i32();
      for (let i = 0; i < 6; i++) r.i32();
      r.i32(); r.skip(4 * 6); r.skip(7); r.skip(1);
    } else {                                                             // GP4 / GP5 chord
      r.bool(); r.skip(3); r.u8(); r.u8(); r.u8(); r.i32(); r.i32(); r.bool();
      name = r.byteSizeString(22); r.u8(); r.u8(); r.u8(); r.i32();
      for (let i = 0; i < 7; i++) r.i32();
      r.u8(); r.skip(15); r.skip(7); r.skip(1); r.skip(7); r.bool();
    }
    name = String(name || '').trim();
    if (name && !part.isDrum && (score._chordPart === undefined || score._chordPart === part)) { score._chordPart = part; score.chords.push({ tick: pos, name: name.slice(0, 16) }); }
  }
  function readBeatEffects(r, V, beat) {
    if (!V.v4 && !V.v5) {                                                 // GP3
      const f1 = r.u8();
      if (f1 & 0x01 || f1 & 0x02) beat.vib = true;
      if (f1 & 0x20) { const slap = r.u8(); if (slap === 0) r.i32(); else { r.i32(); if (slap === 1) beat.tap = true; } }
      if (f1 & 0x40) { const down = r.i8(), up = r.i8(); beat.strum = up > 0 ? 'up' : down > 0 ? 'down' : null; }
      if (f1 & 0x04) beat.harm = 'harm';
      if (f1 & 0x08) beat.harm = 'aharm';
      return;
    }
    const f1 = r.i8(), f2 = r.i8();
    if (f1 & 0x02) beat.vib = true;
    if (f1 & 0x20) { const slap = r.i8(); if (slap === 1) beat.tap = true; }
    if (f2 & 0x04) readBend(r);                                           // tremolo bar
    if (f1 & 0x40) { const down = r.i8(), up = r.i8(); const d = up > 0 ? 'up' : down > 0 ? 'down' : null; beat.strum = V.v5 && d ? (d === 'up' ? 'down' : 'up') : d; }
    if (f2 & 0x02) r.i8();                                                // pick stroke
  }
  function readMixTable(r, V, score) {
    const vals = [];
    let tempo = -1;
    if (V.v5) {
      r.i8(); r.i32(); r.i32(); r.i32(); if (V.gp500) { r.i16(); r.skip(1); } else r.i32();     // instrument + RSE instrument
      if (V.gp500) r.skip(1);
      for (let i = 0; i < 6; i++) vals.push(r.i8());
      r.intByteSizeString(); tempo = r.i32();
    } else {
      r.i8(); for (let i = 0; i < 6; i++) vals.push(r.i8()); tempo = r.i32();
    }
    vals.forEach(v => { if (v >= 0) r.i8(); });                           // durations
    if (tempo >= 0) { r.i8(); if (V.v5 && !V.gp500) r.bool(); if (score.tempo && Math.abs(tempo - score.tempo) > 0.5 && !score.warnings.includes('tempoChange')) score.warnings.push('tempoChange'); }
    if (V.v4 || V.v5) { r.i8(); }                                         // "all tracks" flags
    if (V.v5) { r.i8(); if (!V.gp500) { r.intByteSizeString(); r.intByteSizeString(); } }   // wah, RSE effect
  }
  function readBend(r) {
    r.i8(); r.i32();
    const n = r.i32(); if (n < 0 || n > 100) throw Error('The Guitar Pro file is damaged.');
    let max = 0, first = 0, last = 0;
    for (let i = 0; i < n; i++) { r.i32(); const val = r.i32(); r.bool(); if (i === 0) first = val; last = val; if (Math.abs(val) > Math.abs(max)) max = val; }
    return n ? { max: max / CONFIG.bendUnit, first: first / CONFIG.bendUnit, last: last / CONFIG.bendUnit } : null;
  }
  function readNote(r, part, tr, s, pos, ticks, voice, V, beat, tup) {
    const flags = r.u8();
    const tech = {};
    let type = 0, vel = CONFIG.dyn.F, fret = 0;                           // without a type the note is a rest (as Guitar Pro reads it)
    if (flags & 0x02 && V.v5) tech.accent = true;
    if (flags & 0x04) tech.ghost = true;
    if (flags & 0x40) tech.accent = true;
    if (flags & 0x20) type = r.u8();                                     // 1 normal, 2 tie, 3 dead
    if (!V.v5 && (flags & 0x01)) { r.i8(); r.i8(); }                     // GP3/4 independent duration
    if (flags & 0x10) { const d = r.i8(); vel = Math.max(1, Math.min(127, 15 + 16 * d - 16)); }
    if (flags & 0x20) fret = r.i8();
    if (flags & 0x80) { r.i8(); r.i8(); }                                 // fingering
    if (V.v5) { if (flags & 0x01) r.f64(); r.u8(); }
    let fx = { hammer: false, bend: null, grace: null, slide: null, harm: null, ring: false, pm: false, stacc: false, vib: false, trem: false };
    if (flags & 0x08) fx = readNoteEffects(r, V);
    const n = tr.strings.length, string = n - s;                          // ScoreDAW: string 0 = lowest
    const tuning = tr.strings[s - 1] || 0;
    if (type === 0) return;                                              // a "rest" note
    if (part.isDrum) {
      if (type !== 2) part.hits.push({ tick: pos, gm: fret, vel });
      return;
    }
    const key = voice + ':' + string;
    if (type === 2) {                                                     // tied: lengthen the note on this string
      const prev = part._open[key];
      if (prev) prev.dur = pos + ticks - prev.tick;
      return;
    }
    const note = { tick: pos, dur: Math.max(1 / 24, ticks), pitch: Math.max(0, Math.min(127, tuning + Math.max(0, fret))), vel, voice, string, fret: Math.max(0, fret), tech };
    if (tup === 3) note.tup = 3;
    if (type === 3) tech.mute = true;
    if (fx.ring) tech.ring = true; if (fx.pm) tech.pm = true; if (fx.stacc) tech.stacc = true;
    if (fx.vib || beat.vib) tech.vib = true; if (fx.trem) tech.trem = true; if (beat.tap) tech.tap = true;
    const harm = fx.harm || beat.harm; if (harm) tech[harm] = true;
    if (beat.strum) tech.strum = beat.strum;
    if (fx.bend && Math.abs(fx.bend.max) >= 0.25) {
      tech.bend = Math.round(Math.abs(fx.bend.max) * 4) / 4;
      if (Math.abs(fx.bend.first) >= 0.25) tech.bendType = Math.abs(fx.bend.last) < 0.25 ? 'prerelease' : 'pre';
      else if (Math.abs(fx.bend.last) < 0.25 && Math.abs(fx.bend.max) >= 0.25) tech.bendType = 'release';
    }
    if (fx.slide) {
      if (fx.slide === 'shift' || fx.slide === 'legato') note._slideOut = true;          // slide TO the next note
      else tech.slide = fx.slide;
    }
    // hammer-on / pull-off and slides into this note from the previous one on the same string
    const before = part._lastOnString[key];
    if (before && before._hammer && before.tick + before.dur >= pos - 0.01) tech[note.pitch >= before.pitch ? 'h' : 'p'] = true;
    if (before && before._slideOut && before.tick + before.dur >= pos - 0.01) tech.slide = 'shift';
    if (fx.hammer) note._hammer = true;
    if (fx.grace && fx.grace.fret >= 0) {                                 // grace note: a short note just before
      part.notes.push({ tick: Math.max(0, pos - CONFIG.graceTicks), dur: CONFIG.graceTicks, pitch: Math.max(0, Math.min(127, tuning + fx.grace.fret)), vel: fx.grace.vel || vel, voice, string, fret: fx.grace.fret, grace: true, tech: fx.grace.dead ? { mute: true } : {} });
    }
    part.notes.push(note);
    part._open[key] = note;
    part._lastOnString[key] = note;
  }
  function readNoteEffects(r, V) {
    const fx = { hammer: false, bend: null, grace: null, slide: null, harm: null, ring: false, pm: false, stacc: false, vib: false, trem: false };
    if (!V.v4 && !V.v5) {                                                 // GP3
      const f = r.u8();
      fx.hammer = !!(f & 0x02); fx.ring = !!(f & 0x08);
      if (f & 0x01) fx.bend = readBend(r);
      if (f & 0x10) { const fret = r.i8(), d = r.u8(); r.u8(); r.i8(); fx.grace = { fret, vel: 15 + 16 * d - 16, dead: fret === -1 }; }
      if (f & 0x04) fx.slide = 'shift';
      return fx;
    }
    const f1 = r.i8(), f2 = r.i8();
    fx.hammer = !!(f1 & 0x02); fx.ring = !!(f1 & 0x08);
    fx.stacc = !!(f2 & 0x01); fx.pm = !!(f2 & 0x02); fx.vib = !!(f2 & 0x40);
    if (f1 & 0x01) fx.bend = readBend(r);
    if (f1 & 0x10) {
      if (V.v5) { const fret = r.u8(), d = r.u8(); r.u8(); r.u8(); const g = r.u8(); fx.grace = { fret, vel: 15 + 16 * d - 16, dead: !!(g & 1) }; }
      else { const fret = r.i8(), d = r.u8(); r.u8(); r.i8(); fx.grace = { fret, vel: 15 + 16 * d - 16, dead: fret === -1 }; }
    }
    if (f2 & 0x04) { r.i8(); fx.trem = true; }
    if (f2 & 0x08) {
      if (V.v5) { const t = r.u8(); fx.slide = t & 1 ? 'shift' : t & 2 ? 'legato' : t & 4 ? 'outDown' : t & 8 ? 'outUp' : t & 16 ? 'inBelow' : t & 32 ? 'inAbove' : null; }
      else { const t = r.i8(); fx.slide = { 1: 'shift', 2: 'legato', 3: 'outDown', 4: 'outUp', '-1': 'inBelow', '-2': 'inAbove' }[t] || null; }
    }
    if (f2 & 0x10) {
      const ht = r.i8();
      if (V.v5) { if (ht === 2) { r.u8(); r.i8(); r.u8(); } else if (ht === 3) r.u8(); }
      fx.harm = ht === 1 ? 'harm' : 'aharm';
    }
    if (f2 & 0x20) { r.i8(); r.i8(); }                                    // trill
    return fx;
  }

  /* ========================================================================== LYRICS ==== */
  /**
   * Song lyrics (one line or several, each starting at a bar): one syllable per note (beat) of the
   * track, in order. A space separates words, "-" separates the syllables of a word.
   */
  function placeLyrics(part, lines, grid, oneBased) {
    const beats = part._beats.filter(b => b.voice === 0).sort((a, b) => a.tick - b.tick);
    lines.forEach(line => {
      const text = String(line.text || '').replace(/\r/g, '');
      if (!text.trim()) return;
      const barIdx = Math.max(0, (line.bar || 1) - (oneBased ? 1 : 0));
      const from = grid[barIdx] ? grid[barIdx].start : 0;
      const tokens = [];
      text.split(/\s+/).filter(Boolean).forEach(word => {
        const parts = word.split('-').filter(x => x !== '');
        parts.forEach((p, i) => tokens.push({ text: p.replace(/^\+$/, ''), syllabic: parts.length === 1 ? 'single' : i === 0 ? 'begin' : i === parts.length - 1 ? 'end' : 'middle' }));
      });
      let k = beats.findIndex(b => b.tick >= from - 0.001);
      if (k < 0) return;
      tokens.forEach(tok => {
        const b = beats[k++]; if (!b) return;
        if (!tok.text) return;
        const note = part.notes.filter(n => Math.abs(n.tick - b.tick) < 0.001 && (n.voice || 0) === 0).sort((x, y) => y.pitch - x.pitch)[0];
        if (note && !note.lyric) { note.lyric = tok.text.slice(0, 40); note.lyricSyllabic = tok.syllabic; }
      });
    });
  }

  /* ======================================================================== GPIF (6-8) ==== */
  const kids = (el, name) => { const out = []; if (!el) return out; for (let c = el.firstChild; c; c = c.nextSibling) if (c.nodeType === 1 && (!name || c.nodeName === name)) out.push(c); return out; };
  const kid = (el, name) => { if (!el) return null; for (let c = el.firstChild; c; c = c.nextSibling) if (c.nodeType === 1 && c.nodeName === name) return c; return null; };
  const txt = (el, name) => { const k = name ? kid(el, name) : el; return k ? String(k.textContent || '').trim() : ''; };
  const ids = s => String(s || '').trim().split(/\s+/).filter(x => x !== '').map(Number);
  const NOTE_VALUE = { Whole: 16, Half: 8, Quarter: 4, Eighth: 2, '16th': 1, '32nd': 0.5, '64th': 0.25, '128th': 0.125, '256th': 0.0625 };

  /** score.gpif (Guitar Pro 6, 7, 8) → score */
  function readGpif(text, label) {
    const P = typeof DOMParser === 'function' ? DOMParser : null;
    const doc = new P().parseFromString(String(text).replace(/^\uFEFF/, ''), 'application/xml');
    const root = doc.documentElement;
    if (!root || root.nodeName !== 'GPIF') throw Error('The Guitar Pro file is damaged (no score inside).');
    const score = newScore(label);
    const sc = kid(root, 'Score');
    score.title = txt(sc, 'Title'); score.artist = txt(sc, 'Artist');
    // index the flat lists: Bars, Voices, Beats, Notes, Rhythms (id → element)
    const index = name => { const m = new Map(); kids(kid(root, name + 's'), name).forEach(e => m.set(Number(e.getAttribute('id')), e)); return m; };
    const BARS = index('Bar'), VOICES = index('Voice'), BEATS = index('Beat'), NOTES = index('Note'), RHYTHMS = index('Rhythm');
    // tempo from the master track automations (the first one; a change is reported)
    kids(kid(kid(root, 'MasterTrack'), 'Automations'), 'Automation').forEach(a => {
      if (txt(a, 'Type') !== 'Tempo') return;
      const bpm = parseFloat(txt(a, 'Value'));
      if (!(bpm >= 20 && bpm <= 400)) return;
      if (score.tempo === null) score.tempo = bpm; else if (Math.abs(bpm - score.tempo) > 0.5 && !score.warnings.includes('tempoChange')) score.warnings.push('tempoChange');
    });
    // tracks
    const tracks = kids(kid(root, 'Tracks'), 'Track').map(t => {
      const props = new Map(); kids(kid(t, 'Properties'), 'Property').forEach(p => props.set(p.getAttribute('name'), p));
      // GP7+: staves have their own properties (tuning)
      kids(kid(t, 'Staves'), 'Staff').forEach(st => kids(kid(st, 'Properties'), 'Property').forEach(p => { if (!props.has(p.getAttribute('name'))) props.set(p.getAttribute('name'), p); }));
      const tuning = props.get('Tuning') ? ids(txt(props.get('Tuning'), 'Pitches')) : [];
      const instType = txt(kid(t, 'InstrumentSet'), 'Type') || (kid(t, 'Instrument') ? kid(t, 'Instrument').getAttribute('ref') : '') || '';
      const isDrum = /drum|percussion/i.test(instType) || (kid(t, 'GeneralMidi') && txt(kid(t, 'GeneralMidi'), 'PrimaryChannel') === '9');
      let program = null;
      const sound = kid(kid(t, 'Sounds'), 'Sound');
      if (sound && kid(sound, 'MIDI')) program = Number(txt(kid(sound, 'MIDI'), 'Program'));
      else if (kid(t, 'GeneralMidi')) program = Number(txt(kid(t, 'GeneralMidi'), 'Program'));
      // drum articulations (GP7+): InstrumentArticulation index → MIDI note
      const arts = [];
      kids(kid(kid(kid(kid(t, 'InstrumentSet'), 'Elements'), 'Element'), 'Articulations'), 'Articulation').forEach(a => arts.push(Number(txt(a, 'OutputMidiNumber'))));
      kids(kid(kid(t, 'InstrumentSet'), 'Elements'), 'Element').slice(1).forEach(el => kids(kid(el, 'Articulations'), 'Articulation').forEach(a => arts.push(Number(txt(a, 'OutputMidiNumber')))));
      // chord names (beat <Chord> = item id of the track's chord collection)
      const chordNames = new Map();
      ['DiagramCollection', 'ChordCollection'].forEach(k => { const p = props.get(k); kids(kid(p, 'Items'), 'Item').forEach(it => { if (it.getAttribute('name')) chordNames.set(Number(it.getAttribute('id')), it.getAttribute('name')); }); });
      const lyr = []; kids(kid(t, 'Lyrics'), 'Line').forEach(l => lyr.push({ text: txt(l, 'Text'), bar: Number(txt(l, 'Offset')) || 0 }));
      const transpose = kid(t, 'Transpose');
      return { name: txt(t, 'Name') || txt(t, 'ShortName'), isDrum, program: Number.isFinite(program) ? program : null, tuning, arts, chordNames, lyrics: lyr };
    });
    const parts = tracks.map(tr => ({ name: tr.name, program: tr.isDrum ? null : tr.program, isDrum: tr.isDrum, tab: tr.isDrum || !tr.tuning.length ? null : { strings: tr.tuning.slice() }, notes: [], hits: [], _open: {}, _last: {}, _beats: [] }));
    // master bars
    let start = 0;
    const master = kids(kid(root, 'MasterBars'), 'MasterBar');
    let first = true;
    master.forEach((mb, mi) => {
      const [num, den] = (txt(mb, 'Time') || '4/4').split('/').map(Number);
      const len = (num || 4) * 16 / (den || 4);
      if (first) { score.timeSig = [num || 4, den || 4]; const key = kid(mb, 'Key'); if (key) score.key = { fifths: Number(txt(key, 'AccidentalCount')) || 0, mode: /minor/i.test(txt(key, 'Mode')) ? 'minor' : 'major' }; first = false; }
      else if (score.timeSig && (num !== score.timeSig[0] || den !== score.timeSig[1]) && !score.warnings.includes('meterChange')) score.warnings.push('meterChange');
      score.measureGrid.push({ start, len, nominal: len });
      const mk = {};
      const sec = kid(mb, 'Section'); if (sec) { const name = txt(sec, 'Text') || txt(sec, 'Letter'); if (name) mk.marker = name.slice(0, 40); }
      const rep = kid(mb, 'Repeat');
      if (rep) { if (rep.getAttribute('start') === 'true') mk.rs = true; if (rep.getAttribute('end') === 'true') mk.re = true; }
      const alt = ids(txt(mb, 'AlternateEndings')); if (alt.length) mk.end = alt.filter(n => n > 0).slice(0, 4);
      if (kid(mb, 'DoubleBar')) mk.dbl = true;
      const dir = kid(mb, 'Directions');
      if (dir) {
        kids(dir, 'Target').forEach(tg => { const v = txt(tg); if (/^Segno/.test(v)) mk.segno = true; else if (/Coda/.test(v)) mk.coda = true; else if (/Fine/.test(v)) mk.fine = true; });
        kids(dir, 'Jump').forEach(j => { const v = txt(j); if (/AlCoda|AlDoubleCoda/.test(v) || /^DaCoda/.test(v)) mk.tocoda = true; if (/^Da(Capo|Segno)/.test(v)) mk.jump = v.replace('DaCapo', 'D.C.').replace('DaSegnoSegno', 'D.S.S.').replace('DaSegno', 'D.S.').replace(/Al/, ' al ').replace('DoubleCoda', 'Double Coda'); });
      }
      score.measures.push(mk);
      // the bars of this master bar, one per track
      ids(txt(mb, 'Bars')).forEach((barId, ti) => {
        const part = parts[ti], tr = tracks[ti]; if (!part) return;
        const bar = BARS.get(barId); if (!bar) return;
        ids(txt(bar, 'Voices')).forEach((vid, vo) => {
          if (vid < 0) return;
          let pos = start;
          ids(txt(VOICES.get(vid), 'Beats')).forEach(bid => {
            const beat = BEATS.get(bid); if (!beat) return;
            pos += gpifBeat(beat, part, tr, pos, vo, NOTES, RHYTHMS, score);
          });
        });
      });
      start += len;
      if (parts.reduce((a, p) => a + p.notes.length + p.hits.length, 0) > CONFIG.maxNotes) throw Error('This Guitar Pro file has too many notes to import.');
    });
    tracks.forEach((tr, ti) => { if (!tr.beatLyrics && tr.lyrics.some(l => l.text)) placeLyrics(parts[ti], tr.lyrics, score.measureGrid, false); });
    if (score.tempo === null) score.tempo = 120;
    if (!score.timeSig) score.timeSig = [4, 4];
    if (!score.key) score.key = { fifths: 0, mode: 'major' };
    score.bars = master.length;
    if (score.warnings.includes('meterChange')) score.warnings = score.warnings.filter(w => w !== 'meterChange').concat('The song changes its time signature. ScoreDAW keeps one time signature: the notes keep their timing.');
    parts.forEach(finishPart);
    score.parts = parts;
    return score;
  }
  /** One beat of a GPIF voice. Returns its length in ticks. */
  function gpifBeat(beat, part, tr, pos, voice, NOTES, RHYTHMS, score) {
    const rh = RHYTHMS.get(Number((kid(beat, 'Rhythm') || { getAttribute: () => -1 }).getAttribute('ref')));
    let ticks = NOTE_VALUE[txt(rh, 'NoteValue')] || 4;
    const dot = kid(rh, 'AugmentationDot'); if (dot) { const n = Number(dot.getAttribute('count')) || 1; ticks *= n === 2 ? 1.75 : 1.5; }
    let tup = 0;
    [kid(rh, 'PrimaryTuplet'), kid(rh, 'SecondaryTuplet')].forEach(t => { if (t) { const num = Number(t.getAttribute('num')), den = Number(t.getAttribute('den')); if (num > 0 && den > 0) { ticks = ticks * den / num; if (num === 3 && den === 2) tup = 3; } } });
    const grace = !!kid(beat, 'GraceNotes');
    const vel = CONFIG.dyn[txt(beat, 'Dynamic')] || CONFIG.dyn.F;
    const bprops = new Map(); kids(kid(beat, 'Properties'), 'Property').forEach(p => bprops.set(p.getAttribute('name'), p));
    const strum = bprops.get('Brush') ? (/Up/i.test(txt(bprops.get('Brush'), 'Direction')) ? 'up' : 'down') : null;
    const beatVib = !!txt(beat, 'Vibrato') || !!bprops.get('VibratoWTremBar');
    const chord = kid(beat, 'Chord');
    if (chord && !part.isDrum && (score._chordPart === undefined || score._chordPart === part)) {
      const name = tr.chordNames.get(Number(txt(chord))); if (name) { score._chordPart = part; score.chords.push({ tick: pos, name: name.slice(0, 16) }); }
    }
    const noteIds = ids(txt(beat, 'Notes'));
    const start = grace ? Math.max(0, pos - CONFIG.graceTicks) : pos, dur = grace ? CONFIG.graceTicks : ticks;
    noteIds.forEach(nid => {
      const ne = NOTES.get(nid); if (!ne) return;
      const props = new Map(); kids(kid(ne, 'Properties'), 'Property').forEach(p => props.set(p.getAttribute('name'), p));
      const prop = (name, tag) => props.get(name) ? txt(props.get(name), tag) : '';
      const midi = Number(prop('Midi', 'Number'));
      if (part.isDrum) {
        const art = Number(txt(ne, 'InstrumentArticulation'));
        const gm = Number.isFinite(midi) && prop('Midi', 'Number') !== '' ? midi : (tr.arts[art] || 38);
        const tie = kid(ne, 'Tie');
        if (!(tie && tie.getAttribute('destination') === 'true')) part.hits.push({ tick: start, gm, vel });
        return;
      }
      const string = prop('String', 'String') !== '' ? Number(prop('String', 'String')) : null;
      const fret = prop('Fret', 'Fret') !== '' ? Number(prop('Fret', 'Fret')) : null;
      let pitch = Number.isFinite(midi) && prop('Midi', 'Number') !== '' ? midi : (string !== null && fret !== null && tr.tuning[string] !== undefined ? tr.tuning[string] + fret : null);
      if (pitch === null) return;
      const key = voice + ':' + (string !== null ? string : 'p' + pitch);
      const tie = kid(ne, 'Tie');
      if (tie && tie.getAttribute('destination') === 'true' && part._open[key]) {
        const o = part._open[key]; o.dur = start + dur - o.tick;
        if (tie.getAttribute('origin') !== 'true') delete part._open[key];
        return;
      }
      const tech = {};
      if (props.get('PalmMuted')) tech.pm = true;
      if (props.get('Muted')) tech.mute = true;
      if (kid(ne, 'LetRing')) tech.ring = true;
      if (txt(ne, 'Vibrato') || beatVib) tech.vib = true;
      const acc = Number(txt(ne, 'Accent')) || 0; if (acc & 1) tech.stacc = true; if (acc & 4 || acc & 8) tech.accent = true;
      if (kid(ne, 'AntiAccent')) tech.ghost = true;
      if (props.get('Tapped') || props.get('LeftHandTapped')) tech.tap = true;
      if (props.get('HarmonicType')) { const h = prop('HarmonicType', 'HType'); tech[/Natural/i.test(h) ? 'harm' : 'aharm'] = true; }
      if (txt(beat, 'Tremolo')) tech.trem = true;
      if (strum) tech.strum = strum;
      if (props.get('Bended')) {
        const val = n => Number(prop(n, 'Float')) || 0;
        const o = val('BendOriginValue') / CONFIG.bendUnit, m = val('BendMiddleValue') / CONFIG.bendUnit, d = val('BendDestinationValue') / CONFIG.bendUnit;
        const max = Math.max(Math.abs(o), Math.abs(m), Math.abs(d));
        if (max >= 0.25) { tech.bend = Math.round(max * 4) / 4; if (Math.abs(o) >= 0.25) tech.bendType = Math.abs(d) < 0.25 ? 'prerelease' : 'pre'; else if (Math.abs(d) < 0.25) tech.bendType = 'release'; }
      }
      const slide = Number(prop('Slide', 'Flags')) || 0;
      const note = { tick: start, dur: Math.max(1 / 24, dur), pitch, vel, voice, tech };
      if (string !== null && fret !== null) { note.string = string; note.fret = fret; }
      if (tup === 3 && !grace) note.tup = 3;
      if (slide & 4) tech.slide = 'outDown'; else if (slide & 8) tech.slide = 'outUp'; else if (slide & 16) tech.slide = 'inBelow'; else if (slide & 32) tech.slide = 'inAbove';
      const before = part._last[key];
      // hammer-on / pull-off: marked on the destination, or the note before is marked as its origin
      if (before && (props.get('HopoDestination') || (before._hopo && before.tick + before.dur >= start - 0.01))) tech[pitch >= before.pitch ? 'h' : 'p'] = true;
      if (before && before._slideOut && before.tick + before.dur >= start - 0.01) tech.slide = 'shift';
      if (slide & 1 || slide & 2) note._slideOut = true;
      if (props.get('HopoOrigin')) note._hopo = true;
      if (grace) note.grace = true;
      part.notes.push(note);
      if (!grace) { part._last[key] = note; if (tie && tie.getAttribute('origin') === 'true') part._open[key] = note; }
    });
    if (noteIds.length && !grace) part._beats.push({ tick: pos, voice });
    // lyrics written on the beat (Guitar Pro 7+): the first line, under the highest note of the beat
    const bl = kid(beat, 'Lyrics');
    if (bl && !grace) {
      const text = txt(kids(bl, 'Line')[0]);
      if (text) {
        tr.beatLyrics = true;
        const top = part.notes.filter(n => Math.abs(n.tick - pos) < 0.001 && (n.voice || 0) === voice && !n.grace).sort((a, b) => b.pitch - a.pitch)[0];
        if (top && !top.lyric) { const hy = /-$/.test(text); top.lyric = text.replace(/-$/, '').slice(0, 40); top.lyricSyllabic = hy ? 'begin' : 'single'; }
      }
    }
    return grace ? 0 : ticks;
  }

  /* ========================================================================== GPX (6) ==== */
  /** Guitar Pro 6 container: BCFZ (compressed) or BCFS → the files inside (name → bytes) */
  function readGpx(buffer) {
    let data = new Uint8Array(buffer);
    const head = latin1(data.subarray(0, 4));
    if (head === 'BCFZ') data = bcfzDecompress(data);
    else if (head !== 'BCFS') throw Error('This is not a Guitar Pro 6 file.');
    if (latin1(data.subarray(0, 4)) !== 'BCFS') throw Error('The Guitar Pro 6 file is damaged.');
    // the file system: sectors of 0x1000 bytes; sector 0 is empty; a file entry (type 2) has the name at 0x04,
    // the size at 0x8C and the list of its data sectors from 0x94 (0 ends the list). The next entry comes after its data.
    const fs = data.subarray(4), view = new DataView(fs.buffer, fs.byteOffset, fs.byteLength), SECTOR = 0x1000, files = new Map();
    const int = o => o + 4 <= fs.length ? view.getInt32(o, true) : 0;
    let off = SECTOR;
    while (off + 3 < fs.length) {
      if (int(off) === 2) {
        const entry = off;
        const raw = fs.subarray(entry + 4, entry + 4 + 127); let end = raw.indexOf(0); if (end < 0) end = raw.length;
        const name = latin1(raw.subarray(0, end)), size = Math.max(0, int(entry + 0x8C));
        const out = new Uint8Array(Math.min(size, CONFIG.maxBytes * 8)); let p = 0;
        for (let k = 0; ; k++) {
          const sector = int(entry + 0x94 + 4 * k);
          if (sector <= 0 || k > 100000) break;
          const from = sector * SECTOR;
          const chunk = fs.subarray(from, Math.min(fs.length, from + SECTOR));
          const n = Math.min(chunk.length, out.length - p); if (n > 0) { out.set(chunk.subarray(0, n), p); p += n; }
          off = from;                                                       // the next entry starts after the last data sector
        }
        files.set(name, out.subarray(0, Math.min(p, size)));
      }
      off += SECTOR;
    }
    return files;
  }
  /** The BCFZ compression of Guitar Pro 6 (a bit-level LZ77) */
  function bcfzDecompress(src) {
    const expected = new DataView(src.buffer, src.byteOffset, src.byteLength).getInt32(4, true);
    if (!(expected > 0 && expected < CONFIG.maxBytes * 8)) throw Error('The Guitar Pro 6 file is damaged.');
    const out = new Uint8Array(expected); let n = 0;
    let pos = 8, bit = 0;
    const EOF = {};
    const readBit = () => { if (pos >= src.length) throw EOF; const v = (src[pos] >> (7 - bit)) & 1; if (++bit === 8) { bit = 0; pos++; } return v; };
    const readBits = c => { let v = 0; for (let i = 0; i < c; i++) v = (v << 1) | readBit(); return v; };
    const readBitsRev = c => { let v = 0; for (let i = 0; i < c; i++) v |= readBit() << i; return v; };
    try {
      while (n < expected) {
        if (readBit()) {                                                  // a copy of earlier data
          const word = readBits(4), offset = readBitsRev(word), size = readBitsRev(word);
          const from = n - offset, count = Math.min(offset, size);
          if (from < 0) throw Error('The Guitar Pro 6 file is damaged.');
          for (let i = 0; i < count && n < expected; i++) out[n++] = out[from + i];
        } else {                                                          // 0-3 plain bytes
          const size = readBitsRev(2);
          for (let i = 0; i < size && n < expected; i++) out[n++] = readBits(8);
        }
      }
    } catch (e) { if (e !== EOF) throw e; }                                // the stream may end before the announced length
    return out.subarray(0, n);
  }

  /* ========================================================================== HELPERS ==== */
  function newScore(source) { return { source, title: '', artist: '', tempo: null, timeSig: null, key: null, bars: 0, warnings: [], measures: [], measureGrid: [], chords: [], parts: [] }; }
  function finishPart(part) {
    part.notes.forEach(n => { delete n._hammer; delete n._slideOut; delete n._hopo; });
    part.notes.sort((a, b) => a.tick - b.tick || a.pitch - b.pitch);
    part.hits.sort((a, b) => a.tick - b.tick);
    delete part._open; delete part._lastOnString; delete part._last; delete part._beats;
  }
  function finishScore(score) {
    delete score._chordPart;
    score.warnings = score.warnings.map(w => w === 'tempoChange' ? 'The song changes its tempo. ScoreDAW keeps one tempo: ' + score.tempo + ' BPM.' : w);
    score.chords.sort((a, b) => a.tick - b.tick);
    if (!score.parts.some(p => p.notes.length || p.hits.length)) throw Error('This Guitar Pro file has no notes.');
    return score;
  }

  /* ============================================================================ READ ==== */
  /** A Guitar Pro file (ArrayBuffer + name) → score */
  GPI.read = async function (buffer, name) {
    const bytes = new Uint8Array(buffer);
    if (bytes.length > CONFIG.maxBytes) throw Error('This Guitar Pro file is too large.');
    const head = latin1(bytes.subarray(0, 40));
    let score;
    if (bytes[0] === 0x50 && bytes[1] === 0x4B) {                        // Guitar Pro 7 / 8 (.gp)
      const files = await SDAW.scoreImport.unzip(buffer);
      const gpif = files.get('Content/score.gpif') || [...files.entries()].find(([k]) => /score\.gpif$/i.test(k))?.[1];
      if (!gpif) throw Error('This .gp file has no score inside.');
      score = readGpif(new TextDecoder().decode(gpif), 'Guitar Pro 7/8');
    } else if (head.startsWith('BCFZ') || head.startsWith('BCFS')) {     // Guitar Pro 6 (.gpx)
      const files = readGpx(buffer);
      const gpif = files.get('score.gpif') || [...files.entries()].find(([k]) => /\.gpif$/i.test(k))?.[1];
      if (!gpif) throw Error('This .gpx file has no score inside.');
      score = readGpif(new TextDecoder().decode(gpif), 'Guitar Pro 6');
    } else score = readBinary(buffer);
    if (!score.title && name) score.title = String(name).replace(/\.(gp[345x]?|gp)$/i, '');
    return finishScore(score);
  };
  GPI._internal = { readBinary, readGpif, readGpx, bcfzDecompress };
})(window.SDAW);
