/* ScoreDAW · MusicXML import (0.1.69)
 * ------------------------------------------------------------------------------------------------
 * Reads a MusicXML score (.musicxml / .xml, or a compressed .mxl) from MuseScore, Sibelius, Finale,
 * Guitar Pro, Dorico… and returns a neutral SCORE object that score-import.js turns into a new song:
 *
 *   { title, artist, tempo, timeSig:[n,d], key:{fifths,mode}, bars, warnings:[],
 *     measures:[{ start, len, marker, rs, re, end:[..], segno, coda, fine, tocoda, jump, text }],
 *     chords:[{ tick, name }],
 *     parts:[{ name, program, isDrum, tab:{ strings:[midi low→high] } | null,
 *              notes:[{ tick, dur, pitch, vel, voice, string, fret, tup, tech{}, lyric, lyricSyllabic, lyricExtend, dyn }],
 *              hits:[{ tick, gm, vel }] }] }
 *
 * Time unit: 1 tick = one 16th note (the ScoreDAW grid; a quarter note = 4 ticks).
 * Tied notes become one longer note. A pickup bar (anacrusis) is placed at the end of bar 1.
 * Technique marks use the same names as ScoreDAW's own MusicXML export (export.js), so a score
 * exported by ScoreDAW comes back with its hammer-ons, slides, bends, harmonics, palm mutes…
 *
 * Pure parsing: nothing here changes the open song. Only DOM methods that exist both in the
 * browser and in the test tools (getElementsByTagName, childNodes, getAttribute) are used.
 * ------------------------------------------------------------------------------------------------ */
(function (SDAW) {
  'use strict';

  /* ============================================================================ CONFIG ==== */
  const CONFIG = {
    maxBytes: 40 * 1024 * 1024,     // a score file larger than this is refused
    maxNotes: 400000,
    maxParts: 64,
    graceTicks: 0.5,                // a grace note lasts a 32nd note (it steals time from the note before)
    dynVel: { pppp: 12, ppp: 20, pp: 33, p: 49, mp: 64, mf: 80, f: 96, ff: 112, fff: 124, ffff: 127, sfz: 110, sf: 110, fz: 110, sffz: 120, fp: 96 },
    defaultVel: 90,
    // unpitched notes without a MIDI instrument: where common programs draw each drum (step+octave → GM note)
    drumDisplay: { F4: 36, E4: 36, C5: 38, G5: 42, A5: 49, E5: 48, A4: 45, D5: 39, G4: 41, F5: 51, B4: 47, D4: 35, B5: 57 }
  };
  const MX = SDAW.musicXmlImport = { CONFIG };

  /* ============================================================================= DOM ==== */
  const kids = (el, name) => { const out = []; if (!el) return out; for (let c = el.firstChild; c; c = c.nextSibling) if (c.nodeType === 1 && (!name || c.nodeName === name)) out.push(c); return out; };
  const kid = (el, name) => { if (!el) return null; for (let c = el.firstChild; c; c = c.nextSibling) if (c.nodeType === 1 && c.nodeName === name) return c; return null; };
  const txt = (el, name) => { const k = name ? kid(el, name) : el; return k ? String(k.textContent || '').trim() : ''; };
  const num = (el, name, def) => { const v = parseFloat(txt(el, name)); return Number.isFinite(v) ? v : def; };
  const deep = (el, name) => el ? Array.from(el.getElementsByTagName(name)) : [];

  const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const pitchOf = p => (Number(txt(p, 'octave')) + 1) * 12 + STEP[txt(p, 'step').toUpperCase()] + Math.round(num(p, 'alter', 0));

  /** Chord symbol text of a <harmony> element: C, Am, G7, Fmaj7, Bm7b5, D/F#… */
  const KIND = {
    major: '', minor: 'm', augmented: 'aug', diminished: 'dim', dominant: '7', 'major-seventh': 'maj7', 'minor-seventh': 'm7',
    'diminished-seventh': 'dim7', 'augmented-seventh': 'aug7', 'half-diminished': 'm7b5', 'major-minor': 'm(maj7)', 'major-sixth': '6',
    'minor-sixth': 'm6', 'dominant-ninth': '9', 'major-ninth': 'maj9', 'minor-ninth': 'm9', 'dominant-11th': '11', 'major-11th': 'maj11',
    'minor-11th': 'm11', 'dominant-13th': '13', 'major-13th': 'maj13', 'minor-13th': 'm13', 'suspended-second': 'sus2', 'suspended-fourth': 'sus4',
    power: '5', none: ''
  };
  const noteName = (step, alter) => step + (alter > 0 ? '#'.repeat(alter) : alter < 0 ? 'b'.repeat(-alter) : '');
  function chordName(h) {
    const root = kid(h, 'root'); if (!root) return null;
    const kindEl = kid(h, 'kind'), kind = txt(kindEl);
    let name = noteName(txt(root, 'root-step'), Math.round(num(root, 'root-alter', 0)));
    const shown = kindEl && kindEl.getAttribute('text');
    name += shown !== null && shown !== undefined && shown !== '' && kind !== 'major' ? shown : (KIND[kind] !== undefined ? KIND[kind] : '');
    const bass = kid(h, 'bass');
    if (bass) name += '/' + noteName(txt(bass, 'bass-step'), Math.round(num(bass, 'bass-alter', 0)));
    return name;
  }

  /* ============================================================================ PARSE ==== */
  /** A MusicXML document (text) → score object. Throws an Error with a clear message. */
  MX.parse = function (text, DOMParserImpl) {
    if (String(text || '').length > CONFIG.maxBytes) throw Error('This score file is too large.');
    if (/<!ENTITY/i.test(String(text).slice(0, 4000))) throw Error('This MusicXML file uses entities, which are not supported.');
    const P = DOMParserImpl || (typeof DOMParser === 'function' ? DOMParser : null);
    const doc = new P().parseFromString(String(text).replace(/<!DOCTYPE[^>]*>/i, ''), 'application/xml');
    const root = doc.documentElement;
    if (!root || deep(doc, 'parsererror').length) throw Error('This file is not valid MusicXML.');
    if (root.nodeName === 'score-timewise') throw Error('This is a "timewise" MusicXML file. Export it again as a normal (partwise) MusicXML.');
    if (root.nodeName !== 'score-partwise') throw Error('This file is not a MusicXML score.');

    const score = { title: '', artist: '', tempo: null, timeSig: null, key: null, bars: 0, warnings: [], measures: [], chords: [], parts: [] };
    const warn = w => { if (!score.warnings.includes(w)) score.warnings.push(w); };
    score.title = txt(kid(root, 'work'), 'work-title') || txt(root, 'movement-title') || '';
    kids(kid(root, 'identification'), 'creator').forEach(c => { if (!score.artist && /composer|artist/i.test(c.getAttribute('type') || 'composer')) score.artist = txt(c); });
    if (!score.title) { const cr = deep(root, 'credit-words').map(txt).filter(Boolean); if (cr.length) score.title = cr[0].slice(0, 80); }

    // part list: names and MIDI programs
    const info = {};
    kids(kid(root, 'part-list'), 'score-part').forEach(sp => {
      const id = sp.getAttribute('id'), mi = kids(sp, 'midi-instrument'), insts = {};
      mi.forEach(m => { insts[m.getAttribute('id')] = { channel: num(m, 'midi-channel', 1), program: num(m, 'midi-program', 1) - 1, unpitched: num(m, 'midi-unpitched', 0) - 1 }; });
      const first = mi[0];
      const sound = deep(sp, 'instrument-sound').map(txt).join(' ');
      info[id] = { name: txt(sp, 'part-name') || txt(sp, 'part-abbreviation') || id, program: first ? num(first, 'midi-program', 1) - 1 : null,
        channel: first ? num(first, 'midi-channel', 1) : null, insts, sound, instName: deep(sp, 'instrument-name').map(txt).join(' ') };
    });

    const parts = kids(root, 'part').slice(0, CONFIG.maxParts);
    if (!parts.length) throw Error('This MusicXML score has no parts.');
    let totalNotes = 0, measureGrid = null;
    const chordPart = parts.findIndex(p => p.getElementsByTagName('harmony').length);   // chord symbols come from one part

    parts.forEach((partEl, pi) => {
      const pinfo = info[partEl.getAttribute('id')] || { name: 'Part ' + (pi + 1), program: null, channel: null, insts: {}, sound: '' };
      const part = { name: pinfo.name, program: pinfo.program, isDrum: pinfo.channel === 10, tab: null, notes: [], hits: [], staves: {} };
      let divisions = 1, transpose = 0, beats = 4, beatType = 4, tick = 0, measureStart = 0, dynVel = CONFIG.defaultVel, curDyn = null;
      const open = {};            // tied notes waiting for their end: key → note
      const lastByVoice = {};     // last note of each voice (hammer-on / slide marks)
      const pendingLyricExtend = {};
      const grid = [];
      const measures = kids(partEl, 'measure');
      measures.forEach((m, mi) => {
        // ---- attributes (divisions, key, time, staves, clefs, tab tuning, transposition)
        kids(m, 'attributes').forEach(at => {
          divisions = num(at, 'divisions', divisions) || divisions;
          const key = kid(at, 'key');
          if (key && !score.key && kid(key, 'fifths')) score.key = { fifths: num(key, 'fifths', 0), mode: txt(key, 'mode') || 'major' };
          const time = kid(at, 'time');
          if (time && kid(time, 'beats')) {
            const b = parseInt(txt(time, 'beats'), 10), bt = parseInt(txt(time, 'beat-type'), 10);
            if (b > 0 && bt > 0) {
              if (score.timeSig && mi > 0 && (b !== beats || bt !== beatType)) warn('The score changes its time signature. ScoreDAW keeps one time signature: the notes keep their timing, the bar lines follow ' + score.timeSig.join('/') + '.');
              beats = b; beatType = bt;
              if (!score.timeSig) score.timeSig = [b, bt];
            }
          }
          kids(at, 'clef').forEach(c => { const n = c.getAttribute('number') || '1', sign = txt(c, 'sign'); part.staves[n] = part.staves[n] || {}; part.staves[n].sign = sign; if (sign === 'percussion') part.isDrum = true; });
          kids(at, 'staff-details').forEach(sd => {
            const n = sd.getAttribute('number') || '1', tunings = kids(sd, 'staff-tuning');
            if (tunings.length) {
              const strings = tunings.map(t => ({ line: Number(t.getAttribute('line')), pitch: (num(t, 'tuning-octave', 4) + 1) * 12 + STEP[txt(t, 'tuning-step').toUpperCase()] + Math.round(num(t, 'tuning-alter', 0)) })).sort((a, b) => a.line - b.line).map(x => x.pitch);
              part.tab = { strings, staff: n };
              part.staves[n] = part.staves[n] || {}; part.staves[n].tab = true;
            }
          });
          const tr = kid(at, 'transpose');
          if (tr) transpose = Math.round(num(tr, 'chromatic', 0) + 12 * num(tr, 'octave-change', 0));
        });
        const nominal = beats * 16 / beatType;
        // ---- the length of this bar: a short first bar (pickup) is placed at the end of bar 1
        let content = 0, pos = 0;
        for (const el of kids(m)) {
          if (el.nodeName === 'note' && !kid(el, 'chord') && !kid(el, 'grace')) { pos += num(el, 'duration', 0); content = Math.max(content, pos); }
          else if (el.nodeName === 'backup') pos -= num(el, 'duration', 0);
          else if (el.nodeName === 'forward') { pos += num(el, 'duration', 0); content = Math.max(content, pos); }
        }
        const contentTicks = content / divisions * 4;
        const pickup = mi === 0 && (m.getAttribute('implicit') === 'yes' || contentTicks < nominal - 0.01) && contentTicks > 0;
        const offset = pickup ? nominal - contentTicks : 0;
        const len = nominal;
        grid.push({ start: measureStart, len, nominal });

        // ---- notes and directions
        let cur = 0;                             // position inside the bar, in divisions
        let prevStart = 0;
        const at = d => measureStart + offset + d / divisions * 4;     // divisions in this bar → song ticks
        for (const el of kids(m)) {
          const name = el.nodeName;
          if (name === 'backup') { cur -= num(el, 'duration', 0); continue; }
          if (name === 'forward') { cur += num(el, 'duration', 0); continue; }
          if (name === 'harmony') { const c = chordName(el); if (c && pi === chordPart) score.chords.push({ tick: at(cur + num(el, 'offset', 0)), name: c }); continue; }
          if (name === 'direction') {
            const t = at(cur + num(el, 'offset', 0));
            deep(el, 'dynamics').forEach(dy => { const k = kids(dy)[0]; if (k && CONFIG.dynVel[k.nodeName]) { dynVel = CONFIG.dynVel[k.nodeName]; curDyn = k.nodeName; } });
            const snd = kid(el, 'sound');
            if (snd && snd.getAttribute('tempo')) setTempo(parseFloat(snd.getAttribute('tempo')));
            deep(el, 'metronome').forEach(mt => { const pm = num(mt, 'per-minute', NaN), unit = txt(mt, 'beat-unit'); if (Number.isFinite(pm)) setTempo(pm * ({ half: 2, eighth: 0.5, whole: 4 }[unit] || 1) * (kid(mt, 'beat-unit-dot') ? 1.5 : 1)); });
            if (pi === 0) markDirection(el, mi, t);
            continue;
          }
          if (name === 'barline' && pi === 0) { markBarline(el, mi); continue; }
          if (name !== 'note') continue;

          const isChord = !!kid(el, 'chord'), grace = !!kid(el, 'grace'), rest = !!kid(el, 'rest');
          const durDiv = grace ? 0 : num(el, 'duration', 0);
          // a chord note starts with the note before it; any other note starts where the voice is now
          let noteStart;
          if (isChord) noteStart = prevStart; else { noteStart = cur; prevStart = cur; cur += durDiv; }
          // a grace note sounds just before its main note
          const start = grace ? Math.max(0, at(noteStart) - CONFIG.graceTicks) : at(noteStart);
          const dur = grace ? CONFIG.graceTicks : durDiv / divisions * 4;
          if (rest || kid(el, 'cue')) continue;
          const staff = txt(el, 'staff') || '1';
          const tabStaff = part.staves[staff] && part.staves[staff].tab && Object.keys(part.staves).some(k => k !== staff && !part.staves[k].tab);
          const voice = Math.max(0, (parseInt(txt(el, 'voice'), 10) || 1) - 1) % 4;
          const notations = kid(el, 'notations'), tech = {}, technical = notations && kid(notations, 'technical');
          const tieStart = kids(el, 'tie').some(t => t.getAttribute('type') === 'start') || deep(notations, 'tied').some(t => t.getAttribute('type') === 'start');
          const tieStop = kids(el, 'tie').some(t => t.getAttribute('type') === 'stop') || deep(notations, 'tied').some(t => t.getAttribute('type') === 'stop');

          // ---- drums
          const unp = kid(el, 'unpitched');
          if (part.isDrum || unp) {
            part.isDrum = true;
            const instEl = kid(el, 'instrument'), inst = instEl && pinfo.insts[instEl.getAttribute('id')];
            let gm = inst && inst.unpitched >= 0 ? inst.unpitched : null;
            if (gm === null && unp) gm = CONFIG.drumDisplay[txt(unp, 'display-step') + txt(unp, 'display-octave')] || 38;
            if (gm === null && kid(el, 'pitch')) gm = pitchOf(kid(el, 'pitch'));
            if (!tieStop) part.hits.push({ tick: start, gm: gm || 38, vel: dynVel });
            totalNotes++;
            continue;
          }
          const p = kid(el, 'pitch'); if (!p) continue;
          const pitch = pitchOf(p) + transpose;
          // tied continuation: lengthen the open note instead of adding a new one
          const tkey = staff + ':' + voice + ':' + pitch;
          if (tieStop && open[tkey]) {
            open[tkey].dur = start + dur - open[tkey].tick;
            if (!tieStart) delete open[tkey];
            continue;
          }
          const note = { tick: start, dur: Math.max(1 / 24, dur), pitch, vel: dynVel, voice, tech, staff };
          if (curDyn) { note.dyn = curDyn; curDyn = null; }
          const tm = kid(el, 'time-modification');
          if (tm && num(tm, 'actual-notes', 0) === 3 && num(tm, 'normal-notes', 0) === 2) note.tup = 3;
          // technical marks (same names as ScoreDAW's export)
          if (technical) {
            if (kid(technical, 'string') && kid(technical, 'fret')) { note.mxString = num(technical, 'string', 0); note.fret = num(technical, 'fret', 0); }
            kids(technical, 'hammer-on').forEach(h => { if (h.getAttribute('type') === 'stop') tech.h = true; });
            kids(technical, 'pull-off').forEach(h => { if (h.getAttribute('type') === 'stop') tech.p = true; });
            const bend = kid(technical, 'bend');
            if (bend) { tech.bend = Math.round(num(bend, 'bend-alter', 2) * 4) / 4; tech.bendType = kid(bend, 'pre-bend') ? (kid(bend, 'release') ? 'prerelease' : 'pre') : kid(bend, 'release') ? 'release' : 'bend'; if (tech.bendType === 'bend') delete tech.bendType; }
            const harm = kid(technical, 'harmonic');
            if (harm) { if (kid(harm, 'artificial')) tech.aharm = true; else tech.harm = true; }
            if (kid(technical, 'tap')) tech.tap = true;
            kids(technical, 'other-technical').forEach(o => { const t = txt(o).toLowerCase(); if (/p\.?\s*m|palm/.test(t)) tech.pm = true; if (/let ring/.test(t)) tech.ring = true; if (/pizz/.test(t)) tech.pizz = true; });
          }
          if (notations) {
            const art = kid(notations, 'articulations');
            if (art) {
              if (kid(art, 'accent') || kid(art, 'strong-accent')) tech.accent = true;
              if (kid(art, 'staccato') || kid(art, 'staccatissimo')) tech.stacc = true;
              if (kid(art, 'scoop')) tech.slide = 'inBelow'; else if (kid(art, 'plop')) tech.slide = 'inAbove';
              else if (kid(art, 'falloff')) tech.slide = 'outDown'; else if (kid(art, 'doit')) tech.slide = 'outUp';
            }
            const orn = kid(notations, 'ornaments');
            if (orn) { if (kid(orn, 'wavy-line') || kid(orn, 'vibrato')) tech.vib = true; if (kid(orn, 'tremolo')) tech.trem = true; }
            kids(notations, 'slide').concat(kids(notations, 'glissando')).forEach(s => { if (s.getAttribute('type') === 'stop') tech.slide = 'shift'; });
            const arp = kid(notations, 'arpeggiate'); if (arp && !isChord) tech.strum = arp.getAttribute('direction') === 'up' ? 'down' : 'up';
            kids(notations, 'slur').forEach(s => { if (s.getAttribute('type') === 'start') tech.bowSlur = 'start'; if (s.getAttribute('type') === 'stop') tech.bowSlur = 'stop'; });
          }
          const head = kid(el, 'notehead');
          if (head) { if (txt(head) === 'x') tech.mute = true; else if (head.getAttribute('parentheses') === 'yes') tech.ghost = true; }
          // lyrics (the first verse)
          const lyr = kids(el, 'lyric').find(l => (l.getAttribute('number') || '1') === '1') || kids(el, 'lyric')[0];
          if (lyr && kid(lyr, 'text')) {
            note.lyric = txt(lyr, 'text'); note.lyricSyllabic = txt(lyr, 'syllabic') || 'single';
            pendingLyricExtend[voice] = !!kid(lyr, 'extend');
          } else if (pendingLyricExtend[voice] && !isChord) note.lyricExtend = true;
          if (!Object.keys(tech).length) note.tech = {};
          if (tabStaff) note.fromTab = true;
          part.notes.push(note);
          lastByVoice[staff + ':' + voice] = note;
          if (tieStart) open[tkey] = note;
          if (++totalNotes > CONFIG.maxNotes) throw Error('This score has too many notes to import.');
        }
        measureStart += len;
      });
      if (!measureGrid || grid.length > measureGrid.length) measureGrid = grid;
      finishPart(part);
      score.parts.push(part);
    });

    function setTempo(bpm) {
      if (!(bpm >= 20 && bpm <= 400)) return;
      if (score.tempo === null) score.tempo = Math.round(bpm * 1000) / 1000;
      else if (Math.abs(bpm - score.tempo) > 0.5) warn('The score changes its tempo. ScoreDAW keeps one tempo: ' + score.tempo + ' BPM.');
    }
    function mark(mi) { return (score.measures[mi] = score.measures[mi] || {}); }
    function markDirection(el, mi, t) {
      deep(el, 'rehearsal').forEach(r => { const v = txt(r); if (v) mark(mi).marker = v.slice(0, 40); });
      if (deep(el, 'segno').length) mark(mi).segno = true;
      if (deep(el, 'coda').length) { const s = kid(el, 'sound'); if (s && s.getAttribute('tocoda')) mark(mi).tocoda = true; else mark(mi).coda = true; }
      const s = kid(el, 'sound');
      if (s && s.getAttribute('fine')) mark(mi).fine = true;
      if (s && s.getAttribute('dalsegno')) mark(mi).jump = 'D.S. al Fine';
      if (s && s.getAttribute('dacapo')) mark(mi).jump = 'D.C. al Fine';
      deep(el, 'words').forEach(w => {
        const v = txt(w); if (!v) return;
        if (/^(intro|verse|chorus|pre-?chorus|bridge|solo|outro|interlude|coda|refrain|estrofa|coro|puente)\b/i.test(v) && !mark(mi).marker) mark(mi).marker = v.slice(0, 40);
        else if (!/^(fine|to coda|d\.?\s?[cs]\.?)/i.test(v)) mark(mi).text = (mark(mi).text ? mark(mi).text + ' · ' : '') + v.slice(0, 60);
      });
    }
    function markBarline(el, mi) {
      const rep = kid(el, 'repeat'), end = kid(el, 'ending');
      if (rep && rep.getAttribute('direction') === 'forward') mark(mi).rs = true;
      if (rep && rep.getAttribute('direction') === 'backward') mark(mi).re = true;
      if (end && end.getAttribute('type') === 'start') mark(mi).end = String(end.getAttribute('number') || '1').split(/[,\s]+/).map(Number).filter(n => n > 0);
      const style = txt(el, 'bar-style');
      if (style === 'light-light') mark(mi).dbl = true;
    }

    /** One part: merge the notation staff with its TAB staff, turn MusicXML strings into ScoreDAW strings */
    function finishPart(part) {
      const hasNotation = part.notes.some(n => !n.fromTab);
      if (part.tab && hasNotation) {
        // the TAB staff repeats the notes of the notation staff: keep one note, with its string and fret
        const byKey = new Map();
        part.notes.filter(n => n.fromTab).forEach(n => byKey.set(Math.round(n.tick * 24) + ':' + n.pitch, n));
        part.notes = part.notes.filter(n => !n.fromTab).map(n => {
          const t = byKey.get(Math.round(n.tick * 24) + ':' + n.pitch);
          if (t && n.mxString === undefined && t.mxString !== undefined) { n.mxString = t.mxString; n.fret = t.fret; }
          if (t) Object.keys(t.tech || {}).forEach(k => { if (n.tech[k] === undefined) n.tech[k] = t.tech[k]; });
          return n;
        });
      }
      const nStr = part.tab ? part.tab.strings.length : 0;
      part.notes.forEach(n => {
        if (n.mxString !== undefined && nStr) { n.string = nStr - n.mxString; n.tuningPitch = part.tab.strings[n.string]; }
        delete n.mxString; delete n.fromTab; delete n.staff;
      });
      part.notes.sort((a, b) => a.tick - b.tick || a.pitch - b.pitch);
      part.hits.sort((a, b) => a.tick - b.tick);
      delete part.staves;
    }

    score.bars = measureGrid ? measureGrid.length : 0;
    score.measureGrid = measureGrid || [];
    score.measures = Array.from({ length: score.bars }, (_, i) => score.measures[i] || {});
    if (!score.timeSig) score.timeSig = [4, 4];
    if (!score.key) score.key = { fifths: 0, mode: 'major' };
    if (score.tempo === null) score.tempo = 120;
    score.chords.sort((a, b) => a.tick - b.tick);
    if (!score.parts.some(p => p.notes.length || p.hits.length)) throw Error('This MusicXML score has no notes.');
    return score;
  };

  /* ============================================================================ FILES ==== */
  /** A .musicxml / .xml / .mxl file (ArrayBuffer + name) → score */
  MX.read = async function (buffer, name) {
    const bytes = new Uint8Array(buffer);
    if (bytes.length > CONFIG.maxBytes) throw Error('This score file is too large.');
    let text;
    if (bytes[0] === 0x50 && bytes[1] === 0x4B) {          // .mxl = ZIP
      const files = await SDAW.scoreImport.unzip(buffer);
      let path = null;
      const container = files.get('META-INF/container.xml');
      if (container) { const m = new TextDecoder().decode(container).match(/full-path="([^"]+)"/); if (m) path = m[1]; }
      if (!path || !files.has(path)) path = [...files.keys()].find(k => !/^META-INF\//i.test(k) && /\.(musicxml|xml)$/i.test(k));
      if (!path) throw Error('This .mxl file has no score inside.');
      text = decodeXml(files.get(path));
    } else text = decodeXml(bytes);
    const score = MX.parse(text);
    if (!score.title && name) score.title = String(name).replace(/\.(musicxml|mxl|xml)$/i, '');
    score.source = 'MusicXML';
    return score;
  };
  /** XML bytes → text (UTF-8, UTF-16 with BOM) */
  function decodeXml(bytes) {
    if (bytes[0] === 0xFF && bytes[1] === 0xFE) return new TextDecoder('utf-16le').decode(bytes);
    if (bytes[0] === 0xFE && bytes[1] === 0xFF) return new TextDecoder('utf-16be').decode(bytes);
    return new TextDecoder('utf-8').decode(bytes).replace(/^\uFEFF/, '');
  }
})(window.SDAW);
