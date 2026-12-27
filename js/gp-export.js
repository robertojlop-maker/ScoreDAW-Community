/* ScoreDAW · Guitar Pro export (0.1.69)
 * ------------------------------------------------------------------------------------------------
 * Export → "Guitar Pro": writes the song as a Guitar Pro 5 file (.gp5, version 5.10). Guitar Pro 5,
 * 6, 7 and 8, TuxGuitar, MuseScore and Songsterr open it directly with notation + TAB.
 *
 *   - one Guitar Pro track per ScoreDAW track (guitars and basses keep their string / fret; other
 *     instruments get a wide "keyboard" tuning so every note has a place; drums go on channel 10);
 *   - General MIDI sound, volume and pan of each track (the same mapping as the MIDI export);
 *   - tempo, key, time signature, section names (markers), repeats and alternate endings, chord names;
 *   - rhythm: notes and rests are written as Guitar Pro beats (whole … 64th, dots, triplets); a note
 *     that crosses a bar line is split into tied notes; voices 1 and 2;
 *   - techniques: hammer-on / pull-off, slides (shift, in, out), bends (also pre-bend and release),
 *     vibrato, natural and artificial harmonics, palm mute, let ring, staccato, accents, ghost and dead
 *     notes, tremolo picking, tapping, strums, and the velocity of each note.
 *
 * Sounds, effects, lyrics and audio tracks are not part of this export (use WAV / MP3 or MusicXML).
 * Only reads the song.
 * ------------------------------------------------------------------------------------------------ */
(function (SDAW) {
  'use strict';

  /* ============================================================================ CONFIG ==== */
  const CONFIG = {
    version: 'FICHIER GUITAR PRO v5.10',
    unitsPerTick: 1680,             // rhythm grid: 1/1680 of a 16th note (triplets, quintuplets, sextuplets, septuplets fit)
    keyboardTuning: [98, 86, 74, 62, 50, 38, 21],   // strings for instruments without frets (high → low): A0 … C9
    frets: 24,
    maxTracks: 64,
    defaultVolume: 104,             // MIDI 0-127
    strokeValue: 4                  // strum speed (Guitar Pro: 4 = a 16th note)
  };
  const GPX = SDAW.gpExport = { CONFIG };

  /* =================================================================== BINARY WRITER ==== */
  class Writer {
    constructor() { this.buf = new Uint8Array(1 << 16); this.n = 0; }
    grow(k) { if (this.n + k <= this.buf.length) return; let s = this.buf.length; while (s < this.n + k) s *= 2; const b = new Uint8Array(s); b.set(this.buf.subarray(0, this.n)); this.buf = b; }
    u8(x) { this.grow(1); this.buf[this.n++] = x & 255; }
    i8(x) { this.u8(x < 0 ? 256 + Math.max(-128, x) : Math.min(127, x)); }
    bool(x) { this.u8(x ? 1 : 0); }
    i16(x) { this.grow(2); new DataView(this.buf.buffer).setInt16(this.n, x, true); this.n += 2; }
    i32(x) { this.grow(4); new DataView(this.buf.buffer).setInt32(this.n, x, true); this.n += 4; }
    f64(x) { this.grow(8); new DataView(this.buf.buffer).setFloat64(this.n, x, true); this.n += 8; }
    bytes(arr) { this.grow(arr.length); this.buf.set(arr, this.n); this.n += arr.length; }
    zeros(k) { this.grow(k); this.buf.fill(0, this.n, this.n + k); this.n += k; }
    text(s) { return encode1252(s); }
    byteSizeString(s, size) { const b = this.text(s).subarray(0, size); this.u8(b.length); this.bytes(b); this.zeros(size - b.length); }
    intSizeString(s) { const b = this.text(s); this.i32(b.length); this.bytes(b); }
    intByteSizeString(s) { const b = this.text(s).subarray(0, 255); this.i32(b.length + 1); this.u8(b.length); this.bytes(b); }
    color(r, g, b) { this.u8(r); this.u8(g); this.u8(b); this.u8(0); }
    result() { return this.buf.slice(0, this.n); }
  }
  /** Text in the Windows code page of Guitar Pro (characters outside it become "?") */
  const CP1252_EXTRA = { 0x20AC: 0x80, 0x201A: 0x82, 0x0192: 0x83, 0x201E: 0x84, 0x2026: 0x85, 0x2020: 0x86, 0x2021: 0x87, 0x02C6: 0x88, 0x2030: 0x89, 0x0160: 0x8A, 0x2039: 0x8B, 0x0152: 0x8C, 0x017D: 0x8E,
    0x2018: 0x91, 0x2019: 0x92, 0x201C: 0x93, 0x201D: 0x94, 0x2022: 0x95, 0x2013: 0x96, 0x2014: 0x97, 0x02DC: 0x98, 0x2122: 0x99, 0x0161: 0x9A, 0x203A: 0x9B, 0x0153: 0x9C, 0x017E: 0x9E, 0x0178: 0x9F };
  function encode1252(s) {
    const str = String(s == null ? '' : s), out = new Uint8Array(str.length); let k = 0;
    for (const ch of str) { const c = ch.codePointAt(0); out[k++] = c < 0x80 || (c >= 0xA0 && c <= 0xFF) ? c : (CP1252_EXTRA[c] || 0x3F); }
    return out.subarray(0, k);
  }

  /* ========================================================================= RHYTHM ==== */
  // Guitar Pro durations in grid units (1 tick = one 16th note = 1680 units, so triplets, quintuplets,
  // sextuplets and septuplets down to 64th notes are whole numbers).
  //   v: -2 whole, -1 half, 0 quarter, 1 eighth, 2 16th, 3 32nd, 4 64th · dot · tup (3, 5, 6, 7 = "enters")
  const U = CONFIG.unitsPerTick;
  const TUPLETS = { 3: 2, 5: 4, 6: 4, 7: 4 };                 // enters : times
  const DURS = [];
  [[-2, 16], [-1, 8], [0, 4], [1, 2], [2, 1], [3, 0.5], [4, 0.25]].forEach(([v, ticks]) => {
    DURS.push({ v, dot: false, tup: 0, units: Math.round(ticks * U) });
    if (v < 4) DURS.push({ v, dot: true, tup: 0, units: Math.round(ticks * 1.5 * U) });
    Object.entries(TUPLETS).forEach(([enters, times]) => DURS.push({ v, dot: false, tup: +enters, units: Math.round(ticks * times / enters * U) }));
  });
  const POOL = {};
  DURS.forEach(d => { (POOL[d.tup] = POOL[d.tup] || []).push(d); });
  Object.values(POOL).forEach(list => list.sort((a, b) => b.units - a.units || (a.dot ? 1 : -1)));
  /** The tuplet a length belongs to (0 = straight): the kind that writes it with one value */
  function tupletOf(units, hint) {
    if (hint && POOL[hint] && POOL[hint].some(d => d.units === units)) return hint;
    if (POOL[0].some(d => d.units === units)) return 0;
    for (const t of [3, 6, 5, 7]) if (POOL[t].some(d => d.units === units)) return t;
    return hint || 0;
  }
  // Times are first put on a grid of 1/12 of a 16th note (G units), where every gap of two grid steps or
  // more can be written with straight, dotted and triplet values. Quintuplet / septuplet positions that
  // are exact (scores opened from Guitar Pro or MusicXML) keep their own grid.
  const G = U / 12;
  const GRID_DURS = DURS.filter(d => (d.tup === 0 || d.tup === 3 || d.tup === 6) && d.units % G === 0);
  const memo = new Map();
  /** n grid steps → the fewest Guitar Pro values (the note's own tuplet family preferred), or null */
  function gridSplit(n, hint) {
    const key = n + ':' + (hint ? 3 : 0);
    if (memo.has(key)) return memo.get(key);
    const cost = new Float64Array(n + 1).fill(Infinity), from = new Array(n + 1).fill(null);
    cost[0] = 0;
    for (let i = 1; i <= n; i++) for (const d of GRID_DURS) {
      const k = d.units / G; if (k > i || cost[i - k] === Infinity) continue;
      const c = cost[i - k] + 1 + ((d.tup ? 3 : 0) === (hint ? 3 : 0) ? 0 : 0.01) + (d.dot ? 0.001 : 0);
      if (c < cost[i]) { cost[i] = c; from[i] = d; }
    }
    let out = null;
    if (cost[n] < Infinity) { out = []; for (let i = n; i > 0; i -= from[i].units / G) out.push(from[i]); out.sort((x, y) => y.units - x.units); }
    if (memo.size > 5000) memo.clear();
    memo.set(key, out);
    return out;
  }
  /** A length in units → Guitar Pro durations that add up to it (the note's own tuplet first) */
  function split(units, hint) {
    if (units <= 0) return [];
    const order = [hint || 0, 0, 3, 6, 5, 7].filter((t, i, a) => a.indexOf(t) === i);
    for (const t of order) { const d = POOL[t].find(x => x.units === units); if (d) return [d]; }    // one value fits exactly
    if (units % G === 0) { const r = gridSplit(units / G, hint === 3 || hint === 6); if (r) return r; }
    for (const t of [5, 7]) {                                         // exact quintuplets / septuplets
      const base = POOL[t][POOL[t].length - 1].units;
      if (units % base === 0) { const out = []; let left = units; for (const d of POOL[t]) while (d.units <= left) { out.push(d); left -= d.units; } if (!left) return out; }
    }
    const out = [];                                                   // anything else: as close as possible
    let left = units, guard = 0;
    while (left > 0 && guard++ < 64) {
      let d = null;
      for (const t of order) { d = POOL[t].find(x => x.units <= left && !x.dot); if (d) break; }
      if (!d) break;
      out.push(d); left -= d.units;
    }
    return out;
  }
  const snapTime = x => (x % 336 === 0 || x % 240 === 0) ? x : Math.round(x / G) * G;

  /* ======================================================================= THE SONG ==== */
  const FIFTHS = [0, -5, 2, -3, 4, -1, 6, 1, -4, 3, -2, 5];
  /** The key signature (fifths) of the song */
  function keyFifths(song) {
    let k = SDAW.noteIndex(song.key); if (k < 0) k = 0;
    if (song.scale === 'minor') k = (k + 3) % 12;
    return FIFTHS[k];
  }
  /** Drum hits of a drum track: [{ tick, gm, vel }] (every clip, pattern loops unfolded) */
  function drumHits(track) {
    const s = SDAW.store, hits = [], map = SDAW.exporter && SDAW.exporter.drumMapFor ? SDAW.exporter.drumMapFor(track) : {};
    track.clips.forEach(c => {
      if (c.kind !== 'pattern') return;
      const p = s.pattern(c.patternId);
      if (!p || p.kind !== 'drums' || !p.length) return;
      const L = p.length, o = c.offsetTicks || 0, rows = (SDAW.DRUM_ROWS || []).map(r => r.id);
      for (let k = 0; k < c.len; k++) rows.forEach(row => {
        const v = ((p.drum.rows || {})[row] || [])[(k + o) % L];
        if (v > 0) hits.push({ tick: c.start + k, gm: map[row] || 38, vel: Math.max(1, Math.min(127, Math.round(v * 120))) });   // the same notes and velocities as the MIDI export
      });
    });
    return hits;
  }
  /**
   * Strings of a ScoreDAW track in Guitar Pro order (high → low). Guitars and basses use their normal
   * tuning when every note fits on it; otherwise the export tries the usual lower tunings (Drop D,
   * half a step down, a whole step down, Drop C#, Drop C, B standard, 7-string guitar / 5-string bass)
   * and keeps the one where the most notes have a place (see tuningFor).
   */
  const GUITAR_TUNINGS = [[0, 0, 0, 0, 0, 0], [-2, 0, 0, 0, 0, 0], [-1, -1, -1, -1, -1, -1], [-2, -2, -2, -2, -2, -2], [-3, -1, -1, -1, -1, -1],
    [-4, -2, -2, -2, -2, -2], [-5, -5, -5, -5, -5, -5], [-7, -5, -5, -5, -5, -5], [-5, 0, 0, 0, 0, 0, 0], [-7, 0, 0, 0, 0, 0, 0]];
  const BASS_TUNINGS = [[0, 0, 0, 0], [-2, 0, 0, 0], [-1, -1, -1, -1], [-2, -2, -2, -2], [-5, 0, 0, 0, 0], [-7, 0, 0, 0, 0]];
  function stringsOf(track, minPitch, maxPitch, variant) {
    if (track.type === 'drums') return [0, 0, 0, 0, 0, 0];
    if (track.type !== 'guitar' && track.type !== 'bass') {
      // instruments without frets (piano, strings, winds, voices…): 7 "strings" spread over the range of
      // the track, so chords find a place (Guitar Pro shows these tracks as standard notation only)
      if (!Number.isFinite(minPitch)) return CONFIG.keyboardTuning.slice();
      const lo = Math.max(0, minPitch), top = Math.max(lo + 6, Math.min(127, maxPitch) - CONFIG.frets);
      const out = [];
      for (let k = 0; k < 7; k++) out.push(Math.round(lo + (top - lo) * k / 6));
      return out.reverse();
    }
    const std = (track.type === 'bass' ? (SDAW.BASS_TUNING || [28, 33, 38, 43]) : CONFIG_G().tuning).slice();   // low → high
    const off = (track.type === 'bass' ? BASS_TUNINGS : GUITAR_TUNINGS)[variant || 0];
    const low = off.length > std.length ? [std[0] + off[0]].concat(std) : std.map((x, i) => x + off[i]);   // the extra low string
    return low.reverse();
  }
  /** The tuning of a guitar / bass track for Guitar Pro: the first of the list where the most notes fit */
  function tuningFor(track, groups) {
    const list = track.type === 'bass' ? BASS_TUNINGS : GUITAR_TUNINGS;
    let best = null;
    for (let v = 0; v < list.length; v++) {
      const strings = stringsOf(track, 0, 0, v);
      let lost = 0;
      for (const g of groups) { lost += g.length - placeStrings(g, strings, true).length; if (best && lost >= best.lost) break; }
      if (!best || lost < best.lost) best = { v, lost, strings };
      if (!lost) break;
    }
    return best.strings;
  }
  function CONFIG_G() { return (window.CONFIG && window.CONFIG.guitar) || { tuning: [40, 45, 50, 55, 59, 64] }; }
  /**
   * Give every note of a chord its own string (Guitar Pro: one note per string in a beat).
   * notes: notes starting together; strings: tuning high → low (GP order). The tab of the song is kept
   * when every note has its own valid string; otherwise the chord is fingered again (all notes fit
   * when possible, the smallest hand stretch, the song's own strings preferred).
   */
  function placeStrings(notes, strings, fretted) {
    const n = strings.length, gpOf = st => n - 1 - st;                // ScoreDAW string (0 = lowest) → GP index
    const sorted = notes.slice().sort((a, b) => b.pitch - a.pitch).slice(0, n);
    const fretOn = (nt, gi) => { const f = nt.pitch - strings[gi]; return f >= 0 && f <= CONFIG.frets ? f : -1; };
    // 1. the song's own tab, when it is complete and valid
    if (fretted) {
      const used = new Set(), out = [];
      for (const nt of sorted) {
        const own = Number.isFinite(nt.wantGi) ? nt.wantGi : Number.isFinite(nt.string) && nt.string >= 0 && nt.string < n ? gpOf(nt.string) : -1;
        if (own < 0) break;
        const gi = own, fret = fretOn(nt, gi);
        if (fret < 0 || used.has(gi)) break;
        used.add(gi); out.push({ note: nt, gi, fret });
      }
      if (out.length === sorted.length) return out;
    }
    // 2. search: every note on its own string, as many notes as possible, small stretch
    let best = null;
    const pick = [], used = new Array(n).fill(false);
    const score = () => {
      const placed = pick.filter(x => x), frets = placed.map(x => x.fret).filter(f => f > 0);
      const span = frets.length ? Math.max(...frets) - Math.min(...frets) : 0;
      const want = nt => Number.isFinite(nt.wantGi) ? nt.wantGi : Number.isFinite(nt.string) ? gpOf(nt.string) : -1;
      const moved = placed.filter(x => fretted && want(x.note) >= 0 && want(x.note) !== x.gi).length;
      const high = frets.length ? Math.max(...frets) : 0;
      return [placed.length, -(span > 4 ? 100 + span : span), -moved, -high];
    };
    const better = (x, y) => { for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; };
    let steps = 0;
    (function walk(i) {
      if (++steps > 20000) return;
      if (i === sorted.length) { const sc = score(); if (!best || better(sc, best.sc)) best = { sc, pick: pick.slice() }; return; }
      for (let gi = 0; gi < n; gi++) {
        if (used[gi]) continue;
        const fret = fretOn(sorted[i], gi);
        if (fret < 0) continue;
        used[gi] = true; pick[i] = { note: sorted[i], gi, fret }; walk(i + 1); used[gi] = false;
      }
      pick[i] = null; walk(i + 1);                                       // or leave this note out
    })(0);
    return best ? best.pick.filter(x => x) : [];
  }

  /**
   * One ScoreDAW track → Guitar Pro measures: for each bar, two voices of beats
   * [{ units, dur:{v,dot,tup}, notes:[{gi, fret, vel, tech, tie, dead…}], beat:{strum, tap} | rest }].
   * Voice 1 of ScoreDAW → Guitar Pro voice 1; voices 2–4 → voice 2. A note that rings past the next
   * note of its voice (a bass note under a melody, a chord under a solo) moves to voice 2 when voice 2
   * is free there, so its length stays right; otherwise it is shortened to the next note.
   */
  function trackMeasures(track, song, report, strings) {
    const s = SDAW.store, bar = SDAW.barTicks(), bars = song.bars, barUnits = Math.round(bar * U), end = bars * barUnits;
    const drums = track.type === 'drums', fretted = track.type === 'guitar' || track.type === 'bass';
    let evs;
    if (drums) evs = drumHits(track).map(h => ({ start: Math.round(h.tick * U), dur: U, pitch: h.gm, vel: h.vel, voice: 0, tech: {}, drum: true }));
    else evs = s.trackNotes(track).map(n => ({ start: Math.round(n.start * U), dur: Math.max(1, Math.round(n.dur * U)), pitch: n.pitch, vel: n.vel || 95, voice: (n.voice || 0) > 0 ? 1 : 0, tech: n.tech || {}, string: n.string, tup: n.tup }));
    evs.forEach(e => { const a = snapTime(e.start), b = snapTime(e.start + e.dur); e.start = a; e.dur = Math.max(2 * G, b - a); });
    evs = evs.filter(e => e.start >= 0 && e.start < end);
    evs.forEach(e => { e.dur = Math.min(e.dur, end - e.start); });
    // hammer-on / pull-off and slides are marked on the note BEFORE in Guitar Pro
    // (the note before = the last note on the same string; for a single-note line, the note just before
    // in the voice, so the pair is written on one string even when the song has it on two)
    const lastOn = new Map(), lastGroup = new Map();
    evs.sort((a, b) => a.start - b.start || b.pitch - a.pitch).forEach(e => {
      const key = e.voice + ':' + (Number.isFinite(e.string) ? e.string : 'p');
      const legato = e.tech.h || e.tech.p || ['shift', 'legato', true].includes(e.tech.slide);
      if (legato) {
        let prev = lastOn.get(key);
        const lg = lastGroup.get(e.voice);
        if (lg && lg.start < e.start && lg.notes.length === 1 && (!prev || prev.start < lg.start)) prev = lg.notes[0];
        if (prev && prev.start < e.start) {
          if (e.tech.h || e.tech.p) prev.hammerOut = true;
          if (['shift', 'legato', true].includes(e.tech.slide)) prev.slideOut = e.tech.slide === 'legato' ? 2 : 1;
          e.legatoFrom = prev;
        }
      }
      lastOn.set(key, e);
      const g = lastGroup.get(e.voice);
      if (g && g.start === e.start) g.notes.push(e); else lastGroup.set(e.voice, { start: e.start, notes: [e] });
    });
    // voice 2: notes of ScoreDAW voices 2–4, then long notes of voice 1 that fit where voice 2 is free
    const busy = [];                                                    // [start, end) spans used in GP voice 2
    const free = (a, b) => busy.every(([x, y]) => b <= x || a >= y);
    // notes that start together form a chord; starts one grid step apart (a humanized or strummed chord)
    // count as together, so every gap left between two beats can be written
    const groupsOf = list => { const gs = []; list.forEach(e => { const last = gs[gs.length - 1], g = last && e.start - last.start < 2 * G ? last : null; if (g) { if (e.start !== g.start) { e.dur = Math.max(2 * G, e.dur + e.start - g.start); e.start = g.start; } g.notes.push(e); } else gs.push({ start: e.start, notes: [e] }); }); return gs; };
    groupsOf(evs.filter(e => e.voice === 1)).forEach(g => busy.push([g.start, g.start + Math.max(...g.notes.map(n => n.dur))]));
    if (!drums) {
      const v0 = groupsOf(evs.filter(e => e.voice === 0));
      const tol = U / 2;                                                // durations closer than a 32nd count as equal
      // 0. a chord with more notes than fit on the strings: the notes left over go to voice 2 when it is free
      v0.forEach(g => {
        if (g.notes.length < 2) return;
        const placed = new Set(placeStrings(g.notes, strings, fretted).map(p => p.note));
        const left = g.notes.filter(n => !placed.has(n));
        if (!left.length) return;
        const span = [g.start, g.start + Math.max(...left.map(n => n.dur))];
        if (free(span[0], span[1]) && placeStrings(left, strings, fretted).length === left.length) {
          left.forEach(n => { n.voice = 1; }); busy.push(span);
          g.notes = g.notes.filter(n => placed.has(n)); g.moved = true;
        }
      });
      v0.forEach((g, i) => {
        if (g.moved) return;
        const next = i + 1 < v0.length ? v0[i + 1].start : end;
        const durs = g.notes.map(n => n.dur), main = Math.min(...durs), longest = Math.max(...durs);
        // 1. notes of the chord that last longer than the rest (a bass note under a melody, a sustained top note)
        const longer = g.notes.filter(n => n.dur > main + tol);
        if (longer.length && longer.length < g.notes.length) {
          const span = [g.start, g.start + Math.max(...longer.map(n => n.dur))];
          if (free(span[0], span[1])) { longer.forEach(n => { n.voice = 1; }); busy.push(span); }
          return;
        }
        // 2. the whole chord rings over the next notes of the voice (a chord under a solo)
        if (next < g.start + longest - tol) {
          const span = [g.start, g.start + longest];
          if (free(span[0], span[1])) { g.notes.forEach(n => { n.voice = 1; }); busy.push(span); }
        }
      });
    }
    const measures = [];
    for (let m = 0; m < bars; m++) measures.push([[], []]);
    const carry = [null, null];
    [0, 1].forEach(voice => {
      const groups = groupsOf(evs.filter(e => e.voice === voice).sort((a, b) => a.start - b.start || b.pitch - a.pitch));
      // the length of each group: its notes, cut at the next onset of the voice (a voice plays one rhythm)
      groups.forEach((g, i) => {
        const next = i + 1 < groups.length ? groups[i + 1].start : end;
        const durs = g.notes.map(n => n.dur);
        g.dur = Math.max(1, Math.min(Math.max(...durs), next - g.start));
        if (next - g.start - g.dur > 0 && next - g.start - g.dur < 2 * G) g.dur = next - g.start;   // no gap too small to write
        if (g.dur < Math.max(...durs) - 1) report.shortened += g.notes.length;
        g.tup = tupletOf(g.dur, g.notes.some(n => n.tup === 3) ? 3 : 0);
      });
      // write the voice bar by bar: rests in the gaps, notes split at bar lines (tied). pos = what has
      // really been written, so a gap that cannot be written exactly never shifts the rest of the bar.
      let gi = 0;
      for (let m = 0; m < bars; m++) {
        const b0 = m * barUnits, b1 = b0 + barUnits, beats = measures[m][voice];
        let pos = b0;
        let last = null;                                                // the last thing written (it can grow by a grid step)
        const write = (len, hint, make) => { const from = beats.length; let w = 0; split(len, hint).forEach((d, k) => { beats.push(make(d, k)); w += d.units; }); if (w) last = { from, hint, make, w }; return w; };
        const tieOf = notes => notes.map(x => Object.assign({}, x, { tie: true, hammerOut: false, slideOut: 0 }));
        const rest = len => { if (len > 0) pos += write(len, tupletOf(len, 0), d => ({ units: d.units, dur: d, rest: true })); };
        const pending = carry[voice];
        if (pending) {                                                  // the tied end of a note from the bar before
          const len = Math.min(pending.left, barUnits), tied = tieOf(pending.notes);
          pos += write(len, pending.tup, d => ({ units: d.units, dur: d, notes: tied, beat: {} }));
          pending.left -= len;
          if (pending.left <= 0) carry[voice] = null;
        }
        while (gi < groups.length && groups[gi].start < b1) {
          const g = groups[gi], noteEnd = g.start + g.dur;
          if (noteEnd - pos < 2 * G) { report.dropped += g.notes.length; gi++; continue; }   // nothing left of it
          if (g.start > pos) rest(g.start - pos);
          const len = Math.min(noteEnd, b1) - pos;                      // (starts a grid step early if that gap could not be written)
          g.notes.forEach(n => { const f = n.legatoFrom; n.wantGi = f && Number.isFinite(f._gi) && n.pitch - strings[f._gi] >= 0 && n.pitch - strings[f._gi] <= CONFIG.frets ? f._gi : undefined; });
          const placed = drums ? g.notes.slice(0, 6).map((n, k) => ({ note: n, gi: k, fret: n.pitch })) : placeStrings(g.notes, strings, fretted);
          placed.forEach(p => { p.note._gi = p.gi; });
          if (placed.length < g.notes.length) report.dropped += g.notes.length - placed.length;
          const notes = placed.map(p => ({ gi: p.gi, fret: p.fret, vel: p.note.vel, tech: p.note.tech, dead: !!p.note.tech.mute, hammerOut: !!p.note.hammerOut, slideOut: p.note.slideOut || 0, pitch: p.note.pitch, drum: drums }));
          const beatFx = { strum: g.notes.map(n => n.tech.strum).find(Boolean) || null, tap: g.notes.some(n => n.tech.tap) };
          const tied = tieOf(notes);
          pos += write(len, g.tup, (d, k) => ({ units: d.units, dur: d, notes: k === 0 ? notes : tied, beat: k === 0 ? beatFx : {} }));
          if (noteEnd > b1) carry[voice] = { left: noteEnd - b1, notes, tup: g.tup };
          gi++;
        }
        if (b1 - pos > 0 && b1 - pos < 2 * G && last) {                // a gap too small to write before the bar line: the last beat grows
          const more = b1 - pos; beats.length = last.from; pos -= last.w;
          pos += write(last.w + more, last.hint, last.make);
        }
        if (pos < b1 && (voice === 0 || beats.length)) rest(b1 - pos);
      }
    });
    report.notes += evs.length;
    return measures;
  }

  /* ========================================================================== WRITE ==== */
  /** The song → bytes of a .gp5 file. Returns { bytes, report }. */
  GPX.build = function (opts = {}) {
    const s = SDAW.store, song = s.song, EX = SDAW.exporter;
    const report = { tracks: 0, notes: 0, dropped: 0, shortened: 0, retuned: [], skipped: [] };
    const tracks = song.tracks.filter(t => t.clips.some(c => c.kind === 'pattern') && (!opts.tracks || opts.tracks.includes(t.id))).slice(0, CONFIG.maxTracks);
    song.tracks.filter(t => t.clips.length && !t.clips.some(c => c.kind === 'pattern')).forEach(t => report.skipped.push(t.name + ' (audio)'));
    if (!tracks.length) throw Error('There are no tracks with notes to export.');
    const bar = SDAW.barTicks(), ts = SDAW.timeSig ? SDAW.timeSig() : { num: 4, den: 4 };
    const w = new Writer();
    // ---- header and song information
    w.byteSizeString(CONFIG.version, 30);
    [song.title || 'ScoreDAW song', '', song.artist || '', '', '', '', '', 'ScoreDAW', ''].forEach(x => w.intByteSizeString(x));
    w.i32(0);                                                             // notice lines
    w.i32(0); for (let i = 0; i < 5; i++) { w.i32(1); w.intSizeString(''); }       // lyrics (none)
    w.i32(100); w.i32(0); w.zeros(11);                                    // RSE master volume + equalizer
    [210, 297, 10, 10, 15, 10, 100].forEach(x => w.i32(x)); w.u8(0xFF); w.u8(1);   // page setup
    ['%TITLE%', '%SUBTITLE%', '%ARTIST%', '%ALBUM%', 'Words by %WORDS%', 'Music by %MUSIC%', 'Words & Music by %WORDSMUSIC%', 'Copyright %COPYRIGHT%',
      'All Rights Reserved - International Copyright Secured', 'Page %N%/%P%'].forEach(x => w.intByteSizeString(x));
    w.intByteSizeString('Moderate');
    w.i32(Math.max(20, Math.min(999, Math.round(song.tempo || 120))));
    w.bool(false);                                                        // hide tempo
    w.i8(keyFifths(song)); w.i32(0);
    // ---- MIDI channels: one per track (drums on channel 10)
    const chOf = []; let next = 0;
    const channels = new Array(64).fill(null);
    tracks.forEach((t, i) => {
      let ch;
      if (t.type === 'drums') ch = 9;
      else { if (next === 9) next++; ch = next < 64 ? next++ : 0; if (next === 9) next++; }
      chOf[i] = ch;
      if (!channels[ch]) channels[ch] = { program: t.type === 'drums' ? 0 : (EX && EX.gmProgram ? EX.gmProgram(t) : 25), vol: Math.round((t.vol === undefined ? 0.8 : t.vol) * 127), pan: Math.round(64 + (t.pan || 0) * 63) };
    });
    for (let c = 0; c < 64; c++) {
      const x = channels[c] || { program: c % 16 === 9 ? -1 : 24, vol: CONFIG.defaultVolume, pan: 64 };
      w.i32(x.program); w.i8(Math.round(Math.max(0, Math.min(127, x.vol)) / 8)); w.i8(Math.round(Math.max(0, Math.min(127, x.pan)) / 8));
      w.i8(0); w.i8(0); w.i8(0); w.i8(0); w.zeros(2);
    }
    // ---- directions (segno, coda, fine, D.S., D.C.…): bar numbers (1-based), -1 = none
    const marks = song.barMarks || {};
    const find = fn => { const k = Object.keys(marks).map(Number).sort((a, b) => a - b).find(b => fn(marks[b] || {})); return k === undefined ? -1 : k + 1; };
    const dir = { Coda: find(m => m.coda), Segno: find(m => m.segno), Fine: find(m => m.fine) };
    const jumpBar = find(m => m.jump), jumpTxt = jumpBar > 0 ? String((marks[jumpBar - 1] || {}).jump || '') : '';
    const toCoda = find(m => m.tocoda);
    [dir.Coda, -1, dir.Segno, -1, dir.Fine].forEach(x => w.i16(x));
    const ds = /S/.test(jumpTxt.slice(0, 4)), alCoda = /coda/i.test(jumpTxt), alFine = /fine/i.test(jumpTxt);
    const from = { 'Da Capo': !ds && jumpBar > 0 && !alCoda && !alFine ? jumpBar : -1, 'Da Capo al Coda': !ds && alCoda ? jumpBar : -1, 'Da Capo al Double Coda': -1, 'Da Capo al Fine': !ds && alFine ? jumpBar : -1,
      'Da Segno': ds && !alCoda && !alFine ? jumpBar : -1, 'Da Segno al Coda': ds && alCoda ? jumpBar : -1, 'Da Segno al Double Coda': -1, 'Da Segno al Fine': ds && alFine ? jumpBar : -1,
      'Da Segno Segno': -1, 'Da Segno Segno al Coda': -1, 'Da Segno Segno al Double Coda': -1, 'Da Segno Segno al Fine': -1, 'Da Coda': toCoda, 'Da Double Coda': -1 };
    Object.values(from).forEach(x => w.i16(x));
    w.i32(0);                                                             // master reverb
    // ---- counts
    w.i32(song.bars); w.i32(tracks.length);
    // ---- measure headers
    const sectionAt = {}; (song.sections || []).forEach(sc => { sectionAt[sc.start] = sc; });
    const beams = ts.den === 8 ? [3, 3, 3, 3] : [2, 2, 2, 2];
    for (let m = 0; m < song.bars; m++) {
      if (m > 0) w.u8(0);
      const mk = marks[m] || {}, sc = sectionAt[m];
      let flags = 0;
      if (m === 0) flags |= 0x01 | 0x02;
      if (mk.rs) flags |= 0x04;
      if (mk.re) flags |= 0x08;
      if (mk.end && mk.end.length) flags |= 0x10;
      if (sc) flags |= 0x20;
      if (m === 0) flags |= 0x40;
      if (mk.dbl) flags |= 0x80;
      w.u8(flags);
      if (flags & 0x01) w.i8(ts.num);
      if (flags & 0x02) w.i8(ts.den);
      if (flags & 0x08) w.i8(2);                                          // play twice
      if (flags & 0x20) { w.intByteSizeString(String(sc.name || 'Section').slice(0, 40)); const c = hex(sc.color); w.color(c[0], c[1], c[2]); }
      if (flags & 0x40) { w.i8(keyFifths(song)); w.i8(song.scale === 'minor' ? 1 : 0); }
      if (flags & 0x10) { let mask = 0; mk.end.forEach(n => { if (n >= 1 && n <= 8) mask |= 1 << (n - 1); }); w.u8(mask); }
      if (flags & 0x03) beams.forEach(b => w.u8(b));
      if (!(flags & 0x10)) w.u8(0);
      w.u8(0);                                                            // triplet feel: none
    }
    // ---- tracks (strings: the tuning that fits the notes of the track)
    const tunings = tracks.map(t => {
      if (t.type === 'drums') return stringsOf(t);
      const notes = s.trackNotes(t), pitches = notes.map(n => n.pitch);
      if (t.type === 'guitar' || t.type === 'bass') {
        const byStart = new Map();
        notes.forEach(n => { const k = Math.round(n.start * U) + ':' + ((n.voice || 0) > 0 ? 1 : 0); if (!byStart.has(k)) byStart.set(k, []); byStart.get(k).push(n); });
        return tuningFor(t, [...byStart.values()]);
      }
      return stringsOf(t, pitches.length ? Math.min(...pitches) : undefined, pitches.length ? Math.max(...pitches) : undefined);
    });
    tracks.forEach((t, i) => {
      if (i === 0) w.u8(0);
      const strings = tunings[i];
      if (t.type === 'guitar' || t.type === 'bass') { const std = stringsOf(t); if (strings.join() !== std.join()) report.retuned.push(t.name); }
      w.u8((t.type === 'drums' ? 0x01 : 0) | 0x08 | (t.mute ? 0x20 : 0));
      w.byteSizeString(String(t.name || 'Track').slice(0, 40), 40);
      w.i32(strings.length);
      for (let k = 0; k < 7; k++) w.i32(k < strings.length ? strings[k] : 0);
      w.i32(1);                                                           // port
      w.i32(chOf[i] + 1); w.i32(chOf[i] + 1);                             // channel, effect channel
      w.i32(CONFIG.frets); w.i32(0);                                      // frets, capo
      const c = hex(t.color); w.color(c[0], c[1], c[2]);
      w.i16(t.type === 'guitar' || t.type === 'bass' ? 0x01 | 0x02 : 0x02);   // TAB + notation (guitars), notation only (others); no chord-diagram list
      w.u8(0); w.u8(0); w.u8(0);                                          // accentuation, bank, humanize
      w.i32(0); w.i32(0); w.i32(100); w.zeros(12);                        // clef transposition ×2, unknown
      w.i32(-1); w.i32(-1); w.i32(-1); w.i32(-1);                         // RSE instrument (none)
      w.zeros(4);                                                         // RSE equalizer
      w.intByteSizeString(''); w.intByteSizeString('');                   // RSE effect, category
      report.tracks++;
    });
    w.u8(0);
    // ---- measures: bar 1 of every track, bar 2 of every track…
    const all = tracks.map((t, i) => trackMeasures(t, song, report, tunings[i]));
    const chordsByBar = {};
    (song.chords || []).forEach(c => { const b = Math.floor(c.tick / bar + 1e-6); (chordsByBar[b] = chordsByBar[b] || []).push({ units: Math.round((c.tick - b * bar) * U), name: c.name }); });
    const chordTrack = tracks.findIndex(t => t.type === 'guitar') >= 0 ? tracks.findIndex(t => t.type === 'guitar') : 0;
    for (let m = 0; m < song.bars; m++) {
      all.forEach((measures, ti) => {
        const strings = tunings[ti];
        [0, 1].forEach(voice => {
          const beats = measures[m][voice];
          if (!beats.length) { w.i32(1); writeEmptyBeat(w); return; }
          w.i32(beats.length);
          let pos = 0;
          const chords = ti === chordTrack && voice === 0 ? (chordsByBar[m] || []).slice() : [];
          beats.forEach(b => {
            const chord = chords.length && chords[0].units <= pos ? chords.shift() : null;
            writeBeat(w, b, strings, chord && chord.name);
            pos += b.units;
          });
        });
        w.u8(0);                                                          // line break
      });
    }
    return { bytes: w.result(), report };
  };

  function writeEmptyBeat(w) { w.u8(0x40); w.u8(0); w.i8(0); w.u8(0); w.i16(0); }
  function writeBeat(w, b, strings, chordName) {
    const fxBeat = b.beat && (b.beat.strum || b.beat.tap);
    let flags = 0;
    if (b.dur.dot) flags |= 0x01;
    if (chordName) flags |= 0x02;
    if (fxBeat) flags |= 0x08;
    if (b.dur.tup) flags |= 0x20;
    if (b.rest) flags |= 0x40;
    w.u8(flags);
    if (flags & 0x40) w.u8(2);                                            // rest
    w.i8(b.dur.v);
    if (flags & 0x20) w.i32(b.dur.tup);
    if (flags & 0x02) writeChord(w, chordName);
    if (flags & 0x08) {
      w.i8((b.beat.tap ? 0x20 : 0) | (b.beat.strum ? 0x40 : 0)); w.i8(0);
      if (b.beat.tap) w.i8(1);                                            // tapping
      if (b.beat.strum) { if (b.beat.strum === 'down') { w.i8(0); w.i8(CONFIG.strokeValue); } else { w.i8(CONFIG.strokeValue); w.i8(0); } }   // GP5 stores the stroke swapped
    }
    let mask = 0;
    const notes = b.rest ? [] : (b.notes || []).slice().sort((x, y) => x.gi - y.gi);
    notes.forEach(n => { mask |= 1 << (7 - (n.gi + 1)); });
    w.u8(mask);
    notes.forEach(n => writeNote(w, n, strings));
    w.i16(0);                                                             // beat display flags
  }
  function writeChord(w, name) {
    w.bool(true); w.bool(false); w.zeros(3);                              // new format, sharp, 3 blanks
    w.u8(0); w.u8(0); w.u8(0); w.i32(-1); w.i32(0); w.bool(false);       // root, type, extension, bass, tonality, add
    w.byteSizeString(String(name).slice(0, 21), 22);
    w.u8(0); w.u8(0); w.u8(0); w.i32(0);                                  // 5th, 9th, 11th, first fret (0 = no diagram)
    for (let i = 0; i < 7; i++) w.i32(-1);
    w.u8(0); w.zeros(15);                                                 // barres
    for (let i = 0; i < 7; i++) w.bool(true);                             // omissions
    w.zeros(1); for (let i = 0; i < 7; i++) w.i8(-2); w.bool(true);       // fingerings, show
  }
  function writeNote(w, n, strings) {
    const t = n.tech || {};
    const fx = !n.tie && !n.drum && (t.bend || n.hammerOut || t.ring || t.stacc || t.pm || t.trem || n.slideOut || ['inBelow', 'inAbove', 'outDown', 'outUp'].includes(t.slide) || t.harm || t.aharm || t.vib);
    let flags = 0x20 | 0x10;                                              // type + fret, velocity
    if (!n.tie && t.ghost) flags |= 0x04;
    if (!n.tie && t.accent) flags |= 0x40;
    if (fx) flags |= 0x08;
    w.u8(flags);
    w.u8(n.tie ? 2 : n.dead ? 3 : 1);
    w.i8(Math.max(1, Math.min(8, Math.floor(((n.vel || 95) + 1) / 16))));
    w.i8(n.tie ? 0 : Math.max(0, Math.min(99, n.fret)));
    w.u8(0);                                                              // note flags 2
    if (!fx) return;
    let f1 = 0, f2 = 0;
    if (t.bend) f1 |= 0x01;
    if (n.hammerOut) f1 |= 0x02;
    if (t.ring) f1 |= 0x08;
    if (t.stacc) f2 |= 0x01;
    if (t.pm) f2 |= 0x02;
    if (t.trem) f2 |= 0x04;
    const slideBits = (n.slideOut === 1 ? 1 : 0) | (n.slideOut === 2 ? 2 : 0) | (t.slide === 'outDown' ? 4 : 0) | (t.slide === 'outUp' ? 8 : 0) | (t.slide === 'inBelow' ? 16 : 0) | (t.slide === 'inAbove' ? 32 : 0);
    if (slideBits) f2 |= 0x08;
    if (t.harm || t.aharm) f2 |= 0x10;
    if (t.vib) f2 |= 0x40;
    w.i8(f1); w.i8(f2);
    if (f1 & 0x01) writeBend(w, t);
    if (f2 & 0x04) w.i8(2);                                               // tremolo picking: 16th notes
    if (f2 & 0x08) w.u8(slideBits);
    if (f2 & 0x10) {
      if (t.aharm) { w.i8(2); w.u8(((n.pitch || 60) + 12) % 12); w.i8(0); w.u8(1); }   // artificial harmonic, an octave up
      else w.i8(1);                                                       // natural harmonic
    }
  }
  /** Bend points: positions 0-60, values 50 per semitone (100 = a full tone) */
  function writeBend(w, t) {
    const v = Math.round(Math.max(0.25, Math.min(6, t.bend)) * 50);
    const type = t.bendType === 'pre' ? 4 : t.bendType === 'prerelease' ? 5 : t.bendType === 'release' ? 2 : 1;
    const pts = type === 4 ? [[0, v], [60, v]] : type === 5 ? [[0, v], [30, v], [60, 0]] : type === 2 ? [[0, 0], [15, v], [30, v], [45, 0], [60, 0]] : [[0, 0], [30, v], [60, v]];
    w.i8(type); w.i32(v); w.i32(pts.length);
    pts.forEach(([p, val]) => { w.i32(p); w.i32(val); w.bool(false); });
  }
  const hex = c => { const m = /^#?([0-9a-f]{6})$/i.exec(String(c || '')); const x = m ? parseInt(m[1], 16) : 0xFF4040; return [(x >> 16) & 255, (x >> 8) & 255, x & 255]; };

  /** Export → Guitar Pro: builds and downloads the .gp5 file. Returns the report. */
  GPX.export = function (opts = {}) {
    const { bytes, report } = GPX.build(opts);
    const name = (SDAW.fileSafe ? SDAW.fileSafe(SDAW.store.song.title || 'ScoreDAW', 'ScoreDAW', true) : 'ScoreDAW') + '.gp5';
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([bytes], { type: 'application/x-guitar-pro' }));
    a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    report.bytes = bytes.length; report.name = name;
    return report;
  };
  GPX._internal = { split, placeStrings, Writer };
})(window.SDAW);
