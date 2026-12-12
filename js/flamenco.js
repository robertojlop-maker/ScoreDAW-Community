/* =============================================================================
 *  FLAMENCO.JS — the flamenco engine of the "Paco de Lucía" guitarist style
 *  -----------------------------------------------------------------------------
 *  Built from an analysis of the user's own Guitar Pro library (15 Paco de Lucía tabs,
 *  2026-12-12). What the tabs show, and what this engine plays:
 *    · THE FLAMENCO MODE: 11 of 15 pieces are Phrygian with a MAJOR tonic chord (E "por arriba",
 *      A "por medio", B in the rumbas): the scale has both thirds (G and G# in E). Cadences: the
 *      Andalusian descent iv–bIII–bII–I and the close bvii–bII–I (Dm–F–E). Major-key palos
 *      (alegrías, guajiras) rock between I and V7.
 *    · THE COMPÁS: the 3/4 palos (bulería, soleá, alegrías, guajira) count 12 beats over 4 bars with
 *      the accents on 3 · 6 · 8 · 10 · 12; the rumbas strum with the accents on the off-beats
 *      (16ths 2, 6, 14); tangos clap 2-3-4; the fandango leans on the first beat of every bar.
 *    · THE RIGHT HAND: single-note lines are 70-85 % of the events: PICADO runs in 16ths and
 *      sextuplets (median 10 notes, more often upwards), falsetas with turns around the half step
 *      (the b2) and an OPEN-STRING PEDAL between the melody notes (the 4ths / 5ths jumps), TREMOLO
 *      (p-a-m-i), ARPEGGIOS (p-i-m-a), ALZAPÚA (thumb melody + chord strokes) and RASGUEADO chords
 *      on the accents. Low positions: median fret 2-3, open strings 25 %.
 *  Nothing is copied: every falseta, run and pattern is generated from these statistics.
 *
 *  Engine interface (like romantic.js / symphonic.js / christmas.js): F.prepare · F.settings ·
 *  F.controls · F.arrange · F.chooseHarmony · F.harmonicFamily · F.meterOf · F.varyDefaults.
 *  Hooks itself into SDAW.songgen.chamberEngine and SDAW.classical.arrange / controls (no edits there).
 *  Load order: after songgen.js and artist-profiles.js (it replaces the simple 4/4 Paco style).
 * ============================================================================= */
(function (SDAW) {
  'use strict';

  /* ------------------------------------------------------------------ CONFIG -- */
  const CONFIG = {
    styleName: 'Paco de Lucía',
    // scale steps from the tonic
    scales: { phr: [0, 1, 3, 4, 5, 7, 8, 10], major: [0, 2, 4, 5, 7, 9, 10, 11] },
    // where the accents of a compás fall: per bar of the cycle, the tick of each accent (16ths; 3/4 bar = 12 ticks)
    accents: {
      twelve: [[8], [8], [4], [0, 8]],             // 3 · 6 · 8 · 10 · 12 over 4 bars of 3/4
      fandango: [[0], [0], [0], [0, 8]],           // the first beat of every bar, the cadence on the 4th bar
      rumba: [[2, 6, 14]],                         // the off-beats of the rumba strum
      tangos: [[4, 8, 12]]                         // 2 · 3 · 4 (the 1 is silent)
    },
    // flamenco voicings in the guitar's open positions (string 6 → 1; -1 = not played)
    voicings: {
      E: [0, 2, 2, 1, 0, 0], E7: [0, 2, 0, 1, 0, 0], F: [1, 3, 3, 2, 1, 0], G: [3, 2, 0, 0, 0, 3], Am: [-1, 0, 2, 2, 1, 0],
      Dm: [-1, -1, 0, 2, 3, 1], C: [-1, 3, 2, 0, 1, 0], A: [-1, 0, 2, 2, 2, 0], A7: [-1, 0, 2, 0, 2, 0], Bb: [-1, 1, 3, 3, 3, 1],
      Gm: [3, 5, 5, 3, 3, 3], D: [-1, -1, 0, 2, 3, 2], Dm7: [-1, -1, 0, 2, 1, 1], Em: [0, 2, 2, 0, 0, 0], B7: [-1, 2, 1, 2, 0, 2],
      B: [-1, 2, 4, 4, 4, 2], 'C7': [-1, 3, 2, 3, 1, 0], Fmaj7: [1, -1, 3, 2, 1, 0], Bm: [-1, 2, 4, 4, 3, 2], E7b9: [0, 2, 0, 1, 3, 1]
    },
    ranges: { lead: [45, 84], compas: [40, 76], bass: [28, 55], flute: [64, 93] },
    // the techniques of the lead guitar, per kind of section (weights; "auto")
    techniques: {
      intro: [['salida', 4], ['arpeggio', 2], ['rasgueado', 2]],
      verse: [['falseta', 5], ['alzapua', 2], ['arpeggio', 1]],
      pre: [['falseta', 3], ['picado', 2]],
      chorus: [['theme', 4], ['rasgueado', 2], ['falseta', 2]],
      bridge: [['tremolo', 4], ['arpeggio', 3], ['falseta', 1]],
      solo: [['picado', 6], ['falseta', 1]],
      outro: [['remate', 1]],
      part: [['falseta', 1]]
    },
    emphasis: [['auto', 'Auto (each section its own technique)'], ['picado', 'Picado (fast runs)'], ['falseta', 'Falsetas (melodies + open-string pedal)'],
      ['tremolo', 'Tremolo (p-a-m-i)'], ['arpeggio', 'Arpeggios (p-i-m-a)'], ['alzapua', 'Alzapúa (thumb melody + strokes)'], ['rasgueado', 'Rasgueado (strummed compás)']]
  };

  /* ---- the palos: meter, tempo, keys, harmony per kind of section, ensemble, compás ---- */
  const H4 = (verse, chorus, intro, bridge, outro) => ({ verse, chorus, intro, bridge, outro, pre: bridge, solo: verse });
  const PALOS = {
    rumba: {
      n: 'Rumba flamenca (bass, cajón, palmas)', meter: '4/4', tempo: [92, 124, 108], mode: 'phr', keys: ['B', 'E', 'A'], compas: 'rumba',
      ensemble: ['lead', 'compas', 'bass', 'cajon', 'palmas'], flute: 0.35,
      harmony: H4(['iv bIII bII I', 'iv bIII bII I7', 'iv iv bIII bIII bII bII I I'], ['bVI bVII I I', 'iv bIII bII I', 'bII bII I I'], ['I bII I bII', 'iv bIII bII I'],
        ['bVI bVI bVII bVII', 'iv iv bII bII', 'bvii bII bII I'], ['iv bIII bII I']),
      forms: { Standard: 'Intro:4 Tema (Verse):8 Rumba (Chorus):8 Tema (Verse):8 Falseta (Bridge):8 Picado solo (Solo):8 Rumba (Chorus):8 Remate (Outro):4',
        Short: 'Intro:4 Tema (Verse):8 Picado solo (Solo):8 Rumba (Chorus):8 Remate (Outro):4',
        Extended: 'Intro:8 Tema (Verse):8 Rumba (Chorus):8 Tema (Verse):8 Falseta (Bridge):8 Picado solo (Solo):16 Rumba (Chorus):8 Rumba (Chorus):8 Remate (Outro):4' }
    },
    tangos: {
      n: 'Tangos (palmas 2-3-4, por medio)', meter: '4/4', tempo: [104, 132, 118], mode: 'phr', keys: ['A', 'E'], compas: 'tangos',
      ensemble: ['lead', 'compas', 'cajon', 'palmas'], flute: 0.1,
      harmony: H4(['I bII I bII', 'bvii bII bII I', 'iv bIII bII I'], ['iv bIII bII I', 'bvii bII bII I'], ['I bII I I'], ['bVI bVI bII bII', 'iv iv bIII bII'], ['bvii bII bII I']),
      forms: { Standard: 'Intro:4 Falseta (Verse):8 Compás (Chorus):8 Falseta (Verse):8 Trémolo (Bridge):8 Picado (Solo):8 Compás (Chorus):8 Remate (Outro):4',
        Short: 'Intro:4 Falseta (Verse):8 Picado (Solo):8 Remate (Outro):4',
        Extended: 'Intro:8 Falseta (Verse):8 Compás (Chorus):8 Falseta (Verse):8 Trémolo (Bridge):8 Picado (Solo):8 Falseta (Verse):8 Compás (Chorus):8 Remate (Outro):4' }
    },
    bulerias: {
      n: 'Bulerías (12-beat compás, fast)', meter: '3/4', tempo: [150, 204, 176], mode: 'phr', keys: ['A', 'E'], compas: 'twelve',
      ensemble: ['lead', 'compas', 'cajon', 'palmas'], flute: 0,
      harmony: H4(['I bII bII I', 'iv bIII bII I', 'bvii bII bII I'], ['I bII bII I', 'bVI bII bII I'], ['I bII bII I'], ['iv iv bIII bII', 'bVI bVI bII I'], ['bvii bII bII I']),
      forms: { Standard: 'Salida (Intro):4 Falseta (Verse):8 Compás (Chorus):8 Falseta (Verse):8 Alzapúa (Bridge):8 Picado (Solo):8 Compás (Chorus):8 Remate (Outro):4',
        Short: 'Salida (Intro):4 Falseta (Verse):8 Picado (Solo):8 Remate (Outro):4',
        Extended: 'Salida (Intro):4 Falseta (Verse):8 Compás (Chorus):8 Falseta (Verse):8 Alzapúa (Bridge):8 Picado (Solo):8 Falseta (Verse):8 Compás (Chorus):8 Remate (Outro):4' }
    },
    solea: {
      n: 'Soleá (12-beat compás, slow, por arriba)', meter: '3/4', tempo: [56, 84, 70], mode: 'phr', keys: ['E'], compas: 'twelve',
      ensemble: ['lead', 'compas', 'palmas'], flute: 0,
      harmony: H4(['I I bII bII', 'iv bIII bII I', 'I bII I bII'], ['iv bIII bII I', 'bvii bII bII I'], ['I bII bII I'], ['iv iv I I', 'bVI bVI bII I'], ['iv bIII bII I']),
      forms: { Standard: 'Salida (Intro):4 Falseta (Verse):8 Compás (Chorus):4 Trémolo (Bridge):8 Falseta (Verse):8 Picado (Solo):8 Remate (Outro):4',
        Short: 'Salida (Intro):4 Falseta (Verse):8 Trémolo (Bridge):8 Remate (Outro):4',
        Extended: 'Salida (Intro):8 Falseta (Verse):8 Compás (Chorus):4 Trémolo (Bridge):8 Falseta (Verse):8 Arpegio (Bridge):8 Picado (Solo):8 Compás (Chorus):4 Remate (Outro):4' }
    },
    alegrias: {
      n: 'Alegrías (12-beat compás, major key)', meter: '3/4', tempo: [126, 168, 146], mode: 'major', keys: ['E', 'A'], compas: 'twelve',
      ensemble: ['lead', 'compas', 'cajon', 'palmas'], flute: 0.2,
      harmony: H4(['I I V7 V7', 'V7 V7 I I', 'IV IV V7 I'], ['I I V7 V7', 'IV V7 I I'], ['I I V7 V7'], ['vi vi V7 V7', 'IV IV V7 V7'], ['IV V7 I I']),
      forms: { Standard: 'Salida (Intro):4 Falseta (Verse):8 Compás (Chorus):8 Falseta (Verse):8 Silencio (Bridge):8 Picado (Solo):8 Compás (Chorus):8 Remate (Outro):4',
        Short: 'Salida (Intro):4 Falseta (Verse):8 Picado (Solo):8 Remate (Outro):4',
        Extended: 'Salida (Intro):4 Falseta (Verse):8 Compás (Chorus):8 Falseta (Verse):8 Silencio (Bridge):8 Falseta (Verse):8 Picado (Solo):8 Compás (Chorus):8 Remate (Outro):4' }
    },
    guajira: {
      n: 'Guajira (12-beat compás, 6/8 + 3/4, major)', meter: '3/4', tempo: [88, 120, 102], mode: 'major', keys: ['A', 'E'], compas: 'twelve',
      ensemble: ['lead', 'compas', 'palmas'], flute: 0.25,
      harmony: H4(['I I IV IV', 'V7 V7 I I', 'I IV V7 I'], ['IV IV I I', 'V7 V7 I I'], ['I I V7 V7'], ['ii ii V7 V7', 'IV IV V7 V7'], ['IV V7 I I']),
      forms: { Standard: 'Salida (Intro):4 Falseta (Verse):8 Compás (Chorus):8 Trémolo (Bridge):8 Falseta (Verse):8 Picado (Solo):8 Remate (Outro):4',
        Short: 'Salida (Intro):4 Falseta (Verse):8 Picado (Solo):8 Remate (Outro):4',
        Extended: 'Salida (Intro):4 Falseta (Verse):8 Compás (Chorus):8 Trémolo (Bridge):8 Falseta (Verse):8 Arpegio (Bridge):8 Picado (Solo):8 Remate (Outro):4' }
    },
    fandango: {
      n: 'Fandangos de Huelva (3/4, por arriba)', meter: '3/4', tempo: [120, 160, 138], mode: 'phr', keys: ['E', 'A'], compas: 'fandango',
      ensemble: ['lead', 'compas', 'palmas'], flute: 0,
      harmony: H4(['I bII I bII', 'iv bIII bII I', 'I I iv iv'], ['IV IV I I', 'iv bIII bII I'], ['I bII I bII'], ['bVI bVI bII bII', 'iv iv bII I'], ['iv bIII bII I']),
      forms: { Standard: 'Salida (Intro):4 Falseta (Verse):8 Compás (Chorus):8 Falseta (Verse):8 Arpegio (Bridge):8 Picado (Solo):8 Remate (Outro):4',
        Short: 'Salida (Intro):4 Falseta (Verse):8 Picado (Solo):8 Remate (Outro):4',
        Extended: 'Salida (Intro):4 Falseta (Verse):8 Compás (Chorus):8 Falseta (Verse):8 Arpegio (Bridge):8 Falseta (Verse):8 Picado (Solo):8 Remate (Outro):4' }
    }
  };
  CONFIG.palos = PALOS;

  const F = SDAW.flamenco = { CONFIG };
  const pc = n => (n % 12 + 12) % 12;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const U = () => SDAW.autogen.util;
  const random = (seed, purpose) => U().makeRand(U().hash('flamenco/' + purpose + '/' + (seed || 1)));
  const paloOf = style => PALOS[style?.profile?.palo] || PALOS.rumba;
  const paloIdOf = style => PALOS[style?.profile?.palo] ? style.profile.palo : 'rumba';

  /* ================================================================ TRACKS == */
  const tracks = [
    { id: 'lead', name: 'Flamenco Guitar', role: 'melody', inst: 'Classical Guitar - Nylon', range: CONFIG.ranges.lead, vol: .84, pan: .1, lead: true, fx: 'Room' },
    { id: 'compas', name: 'Compás Guitar', role: 'strum', inst: 'Classical Guitar - Nylon', range: CONFIG.ranges.compas, vol: .58, pan: -.35, fx: 'Room' },
    { id: 'bass', name: 'Bass', role: 'bass', inst: 'Electric Bass - Finger', range: CONFIG.ranges.bass, vol: .74, pan: 0, fx: 'Room' },
    { id: 'cajon', name: 'Cajón', role: 'drums', inst: 'Latin Percussion Kit', vol: .62, pan: .15, fx: 'Room' },
    { id: 'palmas', name: 'Palmas', role: 'drums', inst: 'Latin Percussion Kit', vol: .5, pan: -.2, fx: 'Room' },
    { id: 'flute', name: 'Flute', role: 'counter', inst: 'Orchestral Flute', range: CONFIG.ranges.flute, vol: .5, pan: .3, fx: 'Hall', on: false }
  ];
  F.tracks = tracks;

  /* ============================================================== DEFAULTS == */
  const DEFAULTS = () => ({ custom: false, emphasis: 'auto', percussion: 'auto' });
  F.isActive = (opts, style) => !!style?.profile?.flamenco;
  F.meterOf = (opts, style) => paloOf(style).meter;
  const modeOf = palo => palo.mode === 'major' ? 'major' : 'minor';
  F.varyDefaults = function (o, style) {
    if (!F.isActive(o, style)) return o;
    const palo = paloOf(style), rng = random(o.seed, 'defaults/' + paloIdOf(style));
    o.mode = modeOf(palo);
    o.key = SDAW.noteIndex(rng.pick(palo.keys));
    const [lo, hi] = palo.tempo;
    o.tempo = Math.round(lo + ((rng.next() + rng.next()) / 2) * (hi - lo));
    o.structure = rng.weighted([['Standard', 5], ['Short', 1], ['Extended', 2]]);
    return o;
  };
  F.prepare = function (opts, style, initial = false) {
    if (!F.isActive(opts, style)) return opts;
    const x = opts.flamenco = Object.assign(DEFAULTS(), opts.flamenco || {});
    const palo = paloOf(style);
    tracks.forEach(t => { opts.tracks[t.id] ??= { on: false, inst: t.inst, play: null, fx: t.fx || 'Room' }; });
    if (!x.custom) {
      const flute = palo.flute > 0 && random(opts.seed, 'flute/' + paloIdOf(style)).chance(palo.flute);
      tracks.forEach(t => { opts.tracks[t.id].on = palo.ensemble.includes(t.id) || (t.id === 'flute' && flute); });
    }
    opts.tracks.lead.on = true;
    opts.mode = modeOf(palo);
    if (!palo.keys.some(k => SDAW.noteIndex(k) === opts.key)) opts.key = SDAW.noteIndex(palo.keys[0]);
    opts.tempo = clamp(opts.tempo || palo.tempo[2], palo.tempo[0], palo.tempo[1]);
    if (initial) { opts.complexity = .75; opts.density = .75; }
    return opts;
  };
  F.settings = (opts, style) => Object.assign({ lead: 'lead' }, opts.flamenco || {});

  /* =============================================================== HARMONY == */
  F.chooseHarmony = function (style, mode, chosen, seed, lens) {
    const palo = paloOf(style), rng = random(seed, 'harmony/' + paloIdOf(style)), out = {};
    for (const group of ['verse', 'chorus', 'intro', 'pre', 'bridge', 'solo', 'outro']) {
      if (chosen?.[group] && chosen[group] !== 'auto') { out[group] = chosen[group]; continue; }
      const list = palo.harmony[group] || palo.harmony.verse;
      const fit = list.filter(c => !lens?.[group] || lens[group] % c.split(/\s+/).length === 0);
      out[group] = rng.pick(fit.length ? fit : list);
    }
    return out;
  };
  F.harmonicFamily = (seed, selected, character) => 'flamenco';
  F.progressions = () => Object.entries(PALOS).flatMap(([id, p]) => Object.entries(p.harmony).flatMap(([group, list]) =>
    list.map((c, i) => ({ n: p.n.split(' (')[0] + ' · ' + group + ' ' + (i + 1), m: modeOf(p), c, use: group, t: id }))));

  /* ============================================================ HELPERS == */
  const ladder = (pcs, lo, hi) => { const out = []; for (let p = lo; p <= hi; p++) if (pcs.includes(pc(p))) out.push(p); return out; };
  const nearIdx = (arr, p) => { let k = 0, d = Infinity; arr.forEach((x, i) => { const e = Math.abs(x - p); if (e < d) { d = e; k = i; } }); return k; };
  function chordsOf(song) {
    const ev = song.chords.map(c => ({ tick: c.tick, name: c.name, chord: SDAW.parseChord(c.name) })).filter(c => c.chord);
    return tick => { let cur = ev[0]; for (const e of ev) { if (e.tick <= tick + 1e-6) cur = e; else break; } return cur || { name: 'E', chord: { root: 4, intervals: [0, 4, 7] } }; };
  }
  /** the guitar voicing of a chord: the flamenco open shape when there is one, else the engine's shape */
  function voicing(entry, H, max = 6) {
    const name = (entry.name || '').split('/')[0].replace(/^Db/, 'C#').replace(/^Gb/, 'F#');
    const frets = CONFIG.voicings[name] || CONFIG.voicings[name.replace(/7$/, '')];
    const tuning = (window.CONFIG && window.CONFIG.guitar && window.CONFIG.guitar.tuning) || [40, 45, 50, 55, 59, 64];
    if (frets) return frets.flatMap((f, s) => f < 0 ? [] : [{ pitch: tuning[s] + f, string: s, fret: f }]).slice(-max);
    return H.guitarShape(entry.chord, max);
  }
  const pcsOf = chord => chord.intervals.map(i => pc(i + chord.root));

  /* ========================================================= THE GUITAR == */
  /**
   * Context of one bar for the lead: B (ticks), beat, key, scale pcs bent to the chord (the flamenco mode
   * keeps both thirds: over the tonic chord the major third, elsewhere the minor one), the open-string pedal.
   */
  function barContext(F0, bar, entry) {
    const { key, palo, B } = F0, chord = entry.chord, cp = pcsOf(chord);
    let steps = CONFIG.scales[palo.mode === 'major' ? 'major' : 'phr'];
    let scale = steps.map(s => pc(key + s));
    if (palo.mode !== 'major') {
      const onTonic = pc(chord.root) === pc(key);
      scale = scale.filter(p => onTonic ? p !== pc(key + 3) || cp.includes(p) : p !== pc(key + 4) || cp.includes(p));
    } else if (!cp.includes(pc(key + 10))) scale = scale.filter(p => p !== pc(key + 10));
    cp.forEach(p => { if (!scale.includes(p)) scale.push(p); });
    // the open string nearest the tonic or the fifth (E, B or A strings) is the pedal of the falsetas
    const opens = [64, 59, 57, 52, 45, 40].filter(p => cp.includes(pc(p)) || pc(p) === pc(key));
    return { chord, cp, scale, pedal: opens.find(p => p >= 57) ?? opens[0] ?? (key + 52), B, beat: 4 };
  }

  /** PICADO: a fast scale run (16ths, or sextuplets at the climax), up or down, that lands on a chord tone */
  function picado(S, ctx, len, fast) {
    const R = S.R, sc = ladder(ctx.scale, 52, 84), step = fast ? 2 / 3 : 1, notes = [];
    let k = nearIdx(sc, S.p), dir = S.p > 74 ? -1 : S.p < 60 ? 1 : (R.chance(0.6) ? 1 : -1);
    const n = Math.floor(len / step) - 1;
    for (let i = 0; i < n; i++) {
      notes.push({ at: i * step, dur: step, pitch: sc[k], vel: 78 + (i % (fast ? 6 : 4) === 0 ? 10 : 0) });
      // a turn now and then (the 0,+1,0,-1 cells of the tabs), else straight steps
      if (R.chance(0.12) && i < n - 2) { k = clamp(k - dir, 0, sc.length - 1); continue; }
      k += dir;
      if (k >= sc.length - 1 || k <= 0) { dir = -dir; k = clamp(k, 0, sc.length - 1); }
    }
    const land = ladder(ctx.cp, 52, 84);
    const last = land[nearIdx(land, sc[k])];
    notes.push({ at: n * step, dur: len - n * step, pitch: last, vel: 96, tech: { vibrato: true } });
    S.p = last;
    return notes;
  }

  /** FALSETA: a melodic line of 8ths and 16ths built from the cells of the tabs, with the open-string pedal */
  const CELLS = [[0, -1, -2, -3], [0, 1, 0, -1], [0, 1, 2, 3], [0, -1, 0, 1], [0, 1, 0, -2], [0, -1, -2, -1], [0, 2, 1, 0], [0, -2, -1, 0]];   // scale steps
  const RHYTHMS = { 16: [[2, 2, 2, 2, 1, 1, 1, 1, 4], [1, 1, 1, 1, 2, 2, 4, 4], [2, 1, 1, 2, 1, 1, 4, 4], [4, 2, 2, 1, 1, 1, 1, 4]],
    12: [[2, 2, 1, 1, 1, 1, 4], [1, 1, 1, 1, 2, 2, 4], [2, 1, 1, 2, 2, 4], [4, 1, 1, 1, 1, 4]] };
  function falseta(S, ctx, len, pedal) {
    const R = S.R, sc = ladder(ctx.scale, 47, 79), notes = [];
    const rh = R.pick(RHYTHMS[len === 12 ? 12 : 16] || RHYTHMS[16]);
    let k = nearIdx(sc, S.p), cell = R.pick(CELLS), ci = 0, t = 0;
    rh.forEach((d, i) => {
      if (t >= len) return;
      d = Math.min(d, len - t);
      if (pedal && d === 1 && i % 2 === 1) {
        // the open-string pedal between the melody notes (thumb / index on the open string)
        notes.push({ at: t, dur: d, pitch: ctx.pedal, vel: 64 });
      } else {
        if (ci >= cell.length) { cell = R.pick(CELLS); ci = 1; }
        const kk = clamp(k + cell[ci] - (ci ? cell[ci - 1] : 0), 0, sc.length - 1);
        k = kk; ci++;
        let p = sc[k];
        // long notes and notes on the beat are chord tones (the half-step turns stay short)
        if ((d >= 2 || t % ctx.beat === 0) && !ctx.cp.includes(pc(p))) { const ct = ladder(ctx.cp, 47, 79); p = ct[nearIdx(ct, p)]; k = nearIdx(sc, p); }
        notes.push({ at: t, dur: d, pitch: p, vel: t % ctx.beat === 0 ? 86 : 74, tech: d === 1 && R.chance(0.25) ? { h: true } : {} });
        S.p = p;
      }
      t += d;
    });
    return notes;
  }

  /** TREMOLO (p-a-m-i): the thumb on the beat, the melody note repeated three times above it */
  function tremolo(S, ctx, len) {
    const R = S.R, notes = [], beat = ctx.beat, mel = ladder(ctx.scale, 60, 81), bassL = ladder(ctx.cp, 40, 52);
    let k = nearIdx(mel, S.p < 60 ? 69 : S.p);
    for (let t = 0, b = 0; t < len - 0.01; t += beat, b++) {
      const bass = bassL[(b * 2) % Math.max(1, bassL.length)] ?? 45;
      notes.push({ at: t, dur: 1, pitch: bass, vel: 70, voice: 2 });
      if (b > 0) k = clamp(k + R.pick([-1, -1, 0, 1, 1, -2, 2]), 0, mel.length - 1);
      let p = mel[k];
      if (b === 0 && !ctx.cp.includes(pc(p))) { const ct = ladder(ctx.cp, 60, 81); p = ct[nearIdx(ct, p)]; k = nearIdx(mel, p); }
      for (let i = 1; i < 4 && t + i < len; i++) notes.push({ at: t + i, dur: 1, pitch: p, vel: 70 + (i === 1 ? 6 : 0) });
      S.p = p;
    }
    return notes;
  }

  /** ARPEGGIO (p-i-m-a, sometimes p-i-m-a-m-i): bass then the chord upwards on the strings */
  function arpeggio(S, ctx, len, entry, H) {
    const shape = voicing(entry, H), notes = [], beat = ctx.beat;
    if (shape.length < 3) return falseta(S, ctx, len, false);
    const bass = shape[0], top = shape.slice(-3);
    const order = S.R.chance(0.5) ? [bass, top[0], top[1], top[2]] : [bass, top[0], top[1], top[2], top[1], top[0]];
    const step = beat / order.length;
    for (let t = 0; t < len - 0.01; t += beat) order.forEach((n, i) => notes.push({ at: t + i * step, dur: step, pitch: n.pitch, string: n.string, fret: n.fret, vel: i ? 66 : 76 }));
    S.p = top[2].pitch;
    return H.letRing(notes, len);
  }

  /** ALZAPÚA: the thumb plays the melody on the bass strings, then strikes the chord down and up */
  function alzapua(S, ctx, len, entry, H) {
    const R = S.R, notes = [], beat = ctx.beat, low = ladder(ctx.scale, 40, 57), shape = voicing(entry, H).slice(-3);
    let k = nearIdx(low, 47);
    for (let t = 0; t < len - 0.01; t += beat) {
      k = clamp(k + R.pick([-1, 1, 1, -2, 2, 0]), 0, low.length - 1);
      let p = low[k];
      if (!ctx.cp.includes(pc(p)) && t === 0) { const ct = ladder(ctx.cp, 40, 57); p = ct[nearIdx(ct, p)]; }
      notes.push({ at: t, dur: 2, pitch: p, vel: 84 });
      [2, 3].forEach((o, j) => { if (t + o < len) shape.forEach(n => notes.push({ at: t + o, dur: 1, pitch: n.pitch, string: n.string, fret: n.fret, vel: 62 - j * 6, tech: { strum: j ? 'up' : 'down' } })); });
    }
    return notes;
  }

  /** RASGUEADO: chord strokes on the accents of the compás (a roll of three before the strongest) */
  function rasgueado(ctx, len, entry, H, accents, roll, soft) {
    const shape = voicing(entry, H), notes = [];
    const stroke = (at, dur, vel, dir) => shape.forEach((n, i) => notes.push({ at, dur, pitch: n.pitch, string: n.string, fret: n.fret, vel: vel - (i ? 0 : 4), tech: { strum: dir } }));
    for (let t = 0; t < len - 0.01; t += ctx.beat) {
      const acc = accents.includes(t);
      if (acc) {
        if (roll && t >= 1) [1, 2 / 3, 1 / 3].forEach((back, j) => stroke(t - back, 1 / 3, 64 + j * 4, j % 2 ? 'up' : 'down'));
        stroke(t, ctx.beat, 100, 'down');
      } else if (!soft) stroke(t, ctx.beat / 2, 62, 'down');
    }
    accents.filter(a => a % ctx.beat).forEach(a => stroke(a, 1, 96, 'down'));
    return notes.filter(n => n.at >= 0);
  }

  /** the THEME of a rumba chorus: a singable line of 8ths with off-beat accents (it comes back every chorus) */
  function themeBar(S, ctx, len, motif, bar) {
    const sc = ladder(ctx.scale, 57, 81), notes = [];
    const base = sc[nearIdx(sc, 69)];
    let k = nearIdx(sc, base);
    motif.rh.forEach(([at, d], i) => {
      if (at >= len) return;
      const step = motif.steps[(i + (bar % 2) * 2) % motif.steps.length];
      k = clamp(nearIdx(sc, base) + step, 0, sc.length - 1);
      let p = sc[k];
      if (d >= 2 && !ctx.cp.includes(pc(p))) { const ct = ladder(ctx.cp, 57, 81); p = ct[nearIdx(ct, p)]; }
      notes.push({ at, dur: Math.min(d, len - at), pitch: p, vel: at % 4 === 2 ? 92 : 82, tech: d >= 4 ? { vibrato: true } : {} });
      S.p = p;
    });
    return notes;
  }

  /* ============================================================ ARRANGER == */
  F.arrange = function (song, opts, style, sections, H) {
    const palo = paloOf(style), paloId = paloIdOf(style), x = F.settings(opts, style);
    const B = SDAW.barTicks(song), beat = B === 12 ? 4 : 4, key = opts.key, seed = opts.seed || 1;
    const chordAt = chordsOf(song), trackOf = id => song.tracks.find(t => t.styleTrack === id);
    const lead = trackOf('lead'), compas = trackOf('compas'), bass = trackOf('bass'), cajon = trackOf('cajon'), palmas = trackOf('palmas'), flute = trackOf('flute');
    const rng = random(seed, 'arrange/' + paloId);
    const S = { R: rng, p: 66 };
    const F0 = { key, palo, B };
    const accentsOf = absBar => { const cyc = CONFIG.accents[palo.compas]; return cyc[absBar % cyc.length]; };
    const motif = { rh: B === 16 ? [[0, 2], [2, 2], [4, 1], [5, 1], [6, 2], [8, 4], [12, 2], [14, 2]] : [[0, 2], [2, 2], [4, 2], [6, 2], [8, 4]],
      steps: rng.pick([[0, 1, 2, 1, 0, -1, -2, 0], [2, 1, 0, -1, 0, 1, 2, 3], [0, -1, -2, -3, -2, -1, 0, 1], [4, 3, 2, 1, 2, 1, 0, -1]]) };
    const lastAbs = sections.reduce((m, s) => Math.max(m, s.start + s.length - 1), 0);
    song.gen.flamenco = { palo: paloId };
    if (!/Paco|flamenco/i.test(song.title || '')) song.title = palo.n.split(' (')[0] + ' — flamenco guitar';

    sections.forEach((sec, si) => {
      const type = sec.type in CONFIG.techniques ? sec.type : 'part';
      const tech = x.emphasis !== 'auto' && type !== 'outro' && !(type === 'intro' && x.emphasis === 'picado') ? x.emphasis : random(seed, 'tech/' + si).weighted(CONFIG.techniques[type]);
      const pedal = random(seed, 'pedal/' + si).chance(0.4);
      for (let bar = 0; bar < sec.length; bar++) {
        const abs = sec.start + bar, tick = abs * B, final = abs === lastAbs;
        const entry = chordAt(tick), ctx = barContext(F0, abs, entry);
        const acc = accentsOf(abs);
        const lastOfSec = bar === sec.length - 1;
        /* ---- the lead guitar ---- */
        if (lead) {
          let notes;
          if (final) notes = voicing(entry, H).map((n, i) => ({ at: 0, dur: B, pitch: n.pitch, string: n.string, fret: n.fret, vel: 96 - i, tech: { strum: 'down' } }));
          else {
            let t = tech;
            if (t === 'salida') t = bar === 0 ? 'rasgueado' : bar % 2 ? 'picado' : 'arpeggio';
            if (t === 'remate') t = lastOfSec ? 'rasgueado' : bar >= sec.length - 2 ? 'rasgueado' : 'picado';
            // the falsetas, themes and tremolos end their 4-bar phrases with a picado run or a rasgueado accent
            if (['falseta', 'tremolo', 'arpeggio', 'alzapua', 'theme'].includes(t) && bar % 4 === 3) t = rng.chance(0.55) ? 'picado' : 'rasgueado';
            if (t === 'picado') notes = picado(S, ctx, B, type === 'solo' && bar >= sec.length / 2 && opts.tempo <= 150);
            else if (t === 'falseta') notes = falseta(S, ctx, B, pedal);
            else if (t === 'tremolo') notes = tremolo(S, ctx, B);
            else if (t === 'arpeggio') notes = arpeggio(S, ctx, B, entry, H);
            else if (t === 'alzapua') notes = alzapua(S, ctx, B, entry, H);
            else if (t === 'theme') notes = themeBar(S, ctx, B, motif, bar);
            else notes = rasgueado(ctx, B, entry, H, acc, true, false);
          }
          H.assignPart(lead, notes.map(n => Object.assign({ voice: 1, tech: {} }, n)), song, sec, bar, B);
        }
        /* ---- the compás guitar ---- */
        if (compas && !(sec.type === 'intro' && bar === 0 && si === 0)) {
          let notes;
          if (final) notes = voicing(entry, H).map(n => ({ at: 0, dur: B, pitch: n.pitch, string: n.string, fret: n.fret, vel: 88, tech: { strum: 'down' }, voice: 2 }));
          else if (palo.compas === 'rumba') {
            const shape = voicing(entry, H).slice(-4);
            notes = [];
            [[0, 'down', 74], [2, 'up', 92], [4, 'down', 0], [6, 'up', 90], [8, 'down', 72], [10, 'up', 84], [12, 'down', 80], [14, 'up', 92]].forEach(([at, dir, vel]) => {
              if (!vel) return;          // the muted golpe on the 2 (silence)
              shape.forEach(n => notes.push({ at, dur: 2, pitch: n.pitch, string: n.string, fret: n.fret, vel, tech: { strum: dir }, voice: 2 }));
            });
          } else {
            const soft = ['verse', 'bridge'].includes(sec.type) && !lastOfSec;
            notes = rasgueado(ctx, B, entry, H, acc, !soft && (sec.type === 'chorus' || sec.type === 'outro'), soft).map(n => Object.assign(n, { voice: 2, vel: n.vel - (soft ? 14 : 4) }));
            if (soft) {
              // under a falseta the second guitar keeps the compás with the thumb (bass on every beat, chord on the accents)
              const lowRoot = ladder([pc(entry.chord.root)], 40, 52)[0];
              for (let t = 0; t < B; t += beat) if (!acc.includes(t)) notes.push({ at: t, dur: beat, pitch: lowRoot, vel: 58, voice: 2 });
            }
          }
          H.assignPart(compas, notes, song, sec, bar, B);
        }
        /* ---- the bass (Benavent-style: roots on the accents, a passing step into the next chord) ---- */
        if (bass && !(sec.type === 'intro' && bar < 2)) {
          const root = ladder([pc(entry.chord.root)], 31, 45)[0];
          const next = chordAt(tick + B), nroot = ladder([pc(next.chord.root)], 31, 45)[0];
          const fifth = root + 7 <= 50 ? root + 7 : root - 5;
          let notes;
          if (final) notes = [{ at: 0, dur: B, pitch: root, vel: 92 }];
          else if (B === 16) notes = [{ at: 0, dur: 3, pitch: root, vel: 92 }, { at: 3, dur: 1, pitch: root, vel: 70 }, { at: 6, dur: 2, pitch: fifth, vel: 84 },
            { at: 8, dur: 3, pitch: root, vel: 88 }, { at: 11, dur: 1, pitch: root + 12 <= 55 ? root + 12 : root, vel: 70 }, { at: 12, dur: 2, pitch: fifth, vel: 80 },
            { at: 14, dur: 2, pitch: nroot === root ? root : nroot + (nroot > root ? -1 : 1), vel: 84, tech: nroot !== root ? { slide: 'shift' } : {} }];
          else notes = acc.map((a, i) => ({ at: a, dur: Math.min(4, B - a), pitch: i % 2 ? fifth : root, vel: 88 })).concat(acc.includes(0) ? [] : [{ at: 0, dur: 4, pitch: root, vel: 76 }]);
          H.assignPart(bass, notes.map(n => Object.assign({ voice: 1 }, n)), song, sec, bar, B);
        }
        /* ---- percussion: cajón and palmas ---- */
        const drums = (track, fill) => {
          const p = SDAW.makePattern('drums', sec.name + ' · ' + (bar + 1), B, track.color);
          fill(p.drum.rows);
          song.patterns.push(p);
          track.clips.push({ id: SDAW.uid('clp'), kind: 'pattern', patternId: p.id, start: tick, len: B });
        };
        const soft = sec.type === 'intro' || (sec.type === 'bridge' && palo.meter === '3/4');
        if (cajon && !(sec.type === 'intro' && bar < sec.length / 2)) drums(cajon, rows => {
          if (final) { rows.kick[0] = 1; rows.snare[0] = 1; return; }
          if (B === 16) {
            [0, 8].forEach(i => { rows.kick[i] = .95; }); [4, 12].forEach(i => { rows.snare[i] = .9; });
            [2, 6, 7, 10, 14, 15].forEach(i => { rows.snare[i] = Math.max(rows.snare[i], soft ? .18 : .32); });
            if (palo.compas === 'rumba') rows.kick[11] = .6;
          } else {
            acc.forEach(a => { rows.snare[a] = .95; });
            for (let i = 0; i < B; i += 2) if (!acc.includes(i)) rows.snare[i] = soft ? .15 : .28;
            rows.kick[0] = acc.includes(0) ? .9 : .7;
          }
          if (lastOfSec && !final && sec.type !== 'intro') for (let i = B - 4; i < B; i++) rows.snare[i] = Math.max(rows.snare[i], .55 + (i - B + 4) * .1);
        });
        if (palmas && !(sec.type === 'intro' && bar === 0)) drums(palmas, rows => {
          if (final) { rows.clap[0] = 1; return; }
          if (palo.compas === 'rumba') [2, 6, 10, 14].forEach(i => { rows.clap[i] = .7; });
          else if (palo.compas === 'tangos') { [4, 8, 12].forEach(i => { rows.clap[i] = .85; }); [6, 10, 14].forEach(i => { rows.clap[i] = .35; }); }
          else { for (let i = 0; i < B; i += 4) rows.clap[i] = acc.includes(i) ? .9 : soft ? 0 : .35; acc.forEach(a => { rows.clap[a] = .9; }); }
        });
        /* ---- the flute (Paco's sextet): doubles the rumba theme an octave up, answers the falsetas ---- */
        if (flute && ['chorus', 'verse'].includes(sec.type) && !final) {
          const leadPat = lead && song.patterns.find(p => p.id === lead.clips[lead.clips.length - 1]?.patternId);
          let notes = (leadPat?.notes || []).filter(n => n.dur >= 1).map(n => ({ at: n.start, dur: n.dur, pitch: n.pitch + (n.pitch < 64 ? 24 : 12), vel: 70, voice: 1 }))
            .filter(n => n.pitch >= CONFIG.ranges.flute[0] && n.pitch <= CONFIG.ranges.flute[1]);
          if (sec.type === 'verse') notes = bar % 4 === 3 ? notes : [];
          if (notes.length) H.assignPart(flute, notes, song, sec, bar, B);
        }
      }
    });
    SDAW.fixSongStrings(song);
  };

  /* ================================================================ PANEL == */
  F.controls = function (parent, sectionColumn, opts, style, sections, row, render) {
    const { el } = SDAW;
    F.prepare(opts, style);
    const x = opts.flamenco, palo = paloOf(style);
    const select = (choices, value, set) => el('select', { onchange: e => { set(e.target.value); render(); } },
      choices.map(([v, h]) => el('option', { value: v, selected: v === value ? true : null }, h)));
    parent.append(el('p', { class: 'st-note' }, '🪕 ' + palo.n + ' · ' + palo.meter + (palo.compas === 'twelve' ? ' (12-beat compás: accents 3 · 6 · 8 · 10 · 12)' : '') +
      ' · ' + (palo.mode === 'major' ? 'major key' : 'flamenco mode (Phrygian, major tonic chord)')));
    parent.append(el('div', { class: 'ag-sub' }, '1 · Instruments'));
    parent.append(el('div', { class: 'rm-instruments' }, tracks.map(t => el('label', { class: 'rm-inst' + (opts.tracks[t.id]?.on ? ' on' : '') },
      [el('input', { type: 'checkbox', checked: opts.tracks[t.id]?.on ? true : null, disabled: t.id === 'lead' ? true : null, onchange: e => {
        x.custom = true; opts.tracks[t.id].on = e.target.checked; render();
      } }), t.name]))));
    parent.append(el('div', { class: 'ag-sub' }, '2 · Right hand'));
    parent.append(row('Lead technique', select(CONFIG.emphasis, x.emphasis, v => { x.emphasis = v; })));
    sectionColumn.append(el('div', { class: 'ag-sub' }, '3 · Sections'));
    (sections || []).forEach(s => sectionColumn.append(row(s.name, el('span', { class: 'st-note' }, s.length + ' bars'))));
  };

  /* ========================================================= REGISTRATION == */
  const FORM_OF = id => PALOS[id].forms;
  F.style = {
    family: '🎸 Bands', classical: true, flamencoStyle: true,
    desc: 'Paco de Lucía\'s flamenco guitar, learned from the user\'s tabs: the flamenco mode with both thirds, Andalusian and bvii–bII–I cadences, the real compás of each palo (rumba, tangos, bulerías, soleá, alegrías, guajira, fandangos) with a second guitar, bass, cajón, palmas and sometimes a flute, and the right hand of the lead — picado, falsetas over an open-string pedal, tremolo, arpeggios, alzapúa and rasgueado.',
    tracks, key: { major: 'E', minor: 'E' }, tempo: [56, 204, 112], mode: 'minor', structures: FORM_OF('rumba'),
    types: Object.fromEntries(Object.entries(PALOS).map(([id, p]) => [id, {
      n: 'Flamenco · ' + p.n, w: 1,
      set: { mode: modeOf(p), tempo: p.tempo, key: { major: p.keys[0], minor: p.keys[0] }, profile: { flamenco: true, palo: id, name: p.n }, structures: FORM_OF(id) }
    }])),
    progs: F.progressions()
  };
  SDAW.STYLES[CONFIG.styleName] = F.style;

  /* ---- hooks: the song generator and the chamber arranger hand the flamenco style to this engine ---- */
  const SG = SDAW.songgen, C = SDAW.classical;
  if (SG && !SG.chamberEngine.flamenco) {
    const prev = SG.chamberEngine;
    SG.chamberEngine = style => style?.profile?.flamenco ? F : prev(style);
    SG.chamberEngine.flamenco = true;
  }
  if (C && !C.arrange.flamenco) {
    const arrange = C.arrange, controls = C.controls;
    C.arrange = function (song, opts, style, sections) { return style?.profile?.flamenco ? F.arrange(song, opts, style, sections, C.helpers) : arrange.apply(this, arguments); };
    C.controls = function (parent, sectionColumn, opts, style, sections, row, render) {
      return style?.profile?.flamenco ? F.controls(parent, sectionColumn, opts, style, sections, row, render) : controls.apply(this, arguments);
    };
    C.arrange.flamenco = true;
  }
})(window.SDAW);
