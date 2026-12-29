/* =============================================================================
 *  SONGGEN.JS — "Auto Generate Full Song" + the genre engine
 *  -----------------------------------------------------------------------------
 *  Builds a complete song of a genre (styles.js) in the chosen key:
 *    1. FORM         sections of the chosen structure (Short / Standard / Extended)
 *    2. HARMONY      a progression per section group (chosen or picked from the
 *                    genre library), written as chord symbols over the score
 *    3. BAND         the instruments of the genre, each with its real sound
 *                    (factory samples when available), effect chain and volume
 *    4. PARTS        every track is generated bar by bar:
 *                      drums / percussion  genre patterns per section, crashes, fills
 *                      bass                tumbao, walking, boogie, one-drop, 808…
 *                      harmony             montuno, rootless jazz voicings, pads,
 *                                          arpeggios, chord rhythms (skank, bubble…)
 *                      guitars             strum, power chords, funk scratch,
 *                                          boom-chick, bossa, shuffle, arpeggios
 *                      melodies            autogen.js (themes, phrases, cadences)
 *                                          with the genre scales and the chosen
 *                                          techniques, placed where they fit
 *                      horns               2-bar riffs / answers + a 2nd voice in 3rds
 *  The same realizers are used by "Auto Generate Track" when a style is chosen.
 *
 *  PATTERN FORMATS used in styles.js (one char = one 16th; 16 = 1 bar, 32 = 2 bars)
 *    drums      X x o - .                    (accent … ghost, rest)
 *    bass       "p:tok:len …"  tok = R root · 5 · 3 · b7 · 6 · 8 octave · N next root
 *                                     (anticipation) · A chromatic approach
 *    chords     "p:len[:N] …"  N = play the NEXT chord (anticipation)
 *    arp        digits = voice of the chord (0 = bass)  "." = hold
 *    strum      D U down/up · d u muted · x scratch · B bass · b alternate bass
 *    power      P palm-muted power chord · O open accent · o open
 *    funk       X chord stab · x muted scratch
 *    montuno    T top note in octaves · M middle note in octaves · C chord · N next chord
 *    bossa      B thumb bass · C fingers chord · X both
 * ============================================================================= */

(function (SDAW) {
  'use strict';
  const BAR = 16;
  const SG = {};
  SDAW.songgen = SG;
  const U = () => SDAW.autogen.util;

  /* ======================================================== INSTRUMENTS == */
  /** How every instrument name of styles.js is made */
  SG.INSTR = {
    // Grand Piano / Electric Piano / Organ = the realistic Piano Rig (pianorig.js)
    'Grand Piano': { base: 'Grand Piano' },
    'Upright Piano': { base: 'Grand Piano (light)', factory: 'upright-piano' },
    'Electric Piano': { base: 'Electric Piano - Rhodes' }, 'Organ': { base: 'Organ' },
    'Clavinet': { gen: 'Clavinet', type: 'keys' }, 'Vibraphone': { gen: 'Vibraphone', type: 'keys' },
    'Accordion': { gen: 'Accordion', type: 'synth' }, 'Pluck': { gen: 'Pluck', type: 'synth' },
    'Soft Pad': { gen: 'Soft Pad', type: 'strings' }, 'String Ensemble': { base: 'String Ensemble' }, 'Warm Pad': { base: 'Warm Pad' },
    'Upright Bass': { engine: 'bass', type: 'bass', params: { brightness: 0.22, decay: 0.993 } },
    '808 Bass': { gen: '808 Bass', type: 'bass' },
    // Trumpet / Tenor Sax = the realistic Wind Rig (windrig.js); the others are generator models
    'Trumpet': { base: 'Trumpet' }, 'Trombone': { gen: 'Trombone', type: 'synth' },
    'Alto Sax': { gen: 'Alto Sax', type: 'synth' }, 'Tenor Sax': { base: 'Tenor Sax' },
    'Flute': { gen: 'Flute', type: 'synth' }, 'Fiddle': { gen: 'Fiddle', type: 'strings' },
    'Harmonica': { gen: 'Harmonica', type: 'synth' }, 'Melodica': { gen: 'Melodica', type: 'synth' },
    // voices (formant generator: vowel filters + a singer's delayed vibrato)
    'Choir Aah': { gen: 'Choir Aah', type: 'synth' }, 'Choir Ooh': { gen: 'Choir Ooh', type: 'synth' }
  };
  SG.instType = function (name) {
    const d = SG.INSTR[name];
    if (d && d.type) return d.type;
    const it = SDAW.findInstrument(d && d.base || name);
    return it ? it.type : 'keys';
  };

  /** Percussion kits: which real sample each pad uses (first match wins, plain acoustic names preferred) */
  SG.KITS = {
    set:      { base: 'Studio Kit', factoryKit: 'acoustic-kit' },
    set808:   { base: 'Studio Kit', factoryKit: '808-kit' },
    congas:   { base: 'Latin Percussion Kit', rows: { tom1: [/conga.*(hi|high|open)/i, /conga/i], tom2: [/conga.*(low|lo\b)/i, /tumba/i], perc: [/conga.*slap/i, /conga 70s 2/i, /conga.*mid/i], hhc: [/conga.*(mute|mid)/i, /conga/i] } },
    timbales: { base: 'Latin Percussion Kit', rows: { tom1: [/timbales? high/i, /timbale/i], tom2: [/timbales? low/i, /timbale skin/i], perc: [/timbale rim/i, /wood block high/i, /^rim/i], ride: [/cowbell/i] } },
    bongo:    { base: 'Latin Percussion Kit', rows: { tom1: [/bongo.*(hi|high)/i, /bongo/i], tom2: [/bongo.*(low|lo\b)/i, /bongo/i], perc: [/cowbell/i] } },
    clave:    { base: 'Latin Percussion Kit', rows: { perc: [/^clave c78$/i, /clave/i] } },
    guiro:    { base: 'Latin Percussion Kit', rows: { hhc: [/guiro.*short$/i, /guiro/i], hho: [/guiro.*long/i, /guiro/i] } },
    guira:    { base: 'Latin Percussion Kit', rows: { hhc: [/cabasa/i, /shaker.*acoustic/i, /shaker/i], hho: [/guiro.*long/i, /guiro/i] } },
    tambora:  { base: 'Latin Percussion Kit', rows: { tom2: [/tom.*(floor|low)/i, /conga.*low/i], tom1: [/conga.*slap/i, /conga.*(hi|high)/i], snare: [/rim/i, /side.?stick/i] } },
    maracas:  { base: 'Latin Percussion Kit', rows: { hhc: [/maracas/i, /shaker/i] } },
    shaker:   { base: 'Latin Percussion Kit', rows: { hhc: [/shaker acoustic/i, /shaker/i] } },
    cowbell:  { base: 'Latin Percussion Kit', rows: { perc: [/cowbell/i] } }
  };
  function findSound(regs) {
    const F = SDAW.factory;
    if (!F || !F.hasSounds()) return null;
    const bad = /808|edm|glitch|processed|chop|fx|lo.?fi|reverse|vinyl|distort|weback|kick/i;
    for (const re of regs) {
      const all = F.index.sounds.filter(s => re.test(s.name));
      const good = all.filter(s => !bad.test(s.name));
      const pick = (good.length ? good : all)[0];
      if (pick) return pick.id;
    }
    return null;
  }

  /** Effect chains offered for every track (pedalboard settings) */
  SG.FX = {
    'Dry': {},
    'Room': { reverb: { on: true, model: 'room', mix: 0.18 } },
    'Hall': { reverb: { on: true, model: 'hall', mix: 0.3 } },
    'Spring': { reverb: { on: true, model: 'spring', mix: 0.25 } },
    'Ballad Hall': { comp: { on: true, model: 'studio', amount: 0.4 }, reverb: { on: true, model: 'hall', mix: 0.34 } },
    'Brass Room': { comp: { on: true, model: 'studio', amount: 0.35 }, eq: { on: true, model: 'tilt', low: -2, mid: 2, high: 1 }, reverb: { on: true, model: 'room', mix: 0.2 } },
    'Clean + Chorus': { comp: { on: true, model: 'cs3', amount: 0.4 }, amp: { on: true, model: 'jc120', gain: 0.3 }, chorus: { on: true, model: 'ce2', mix: 0.45 }, reverb: { on: true, model: 'room', mix: 0.2 } },
    'Jazz Clean': { amp: { on: true, model: 'jc120', gain: 0.25, treble: 0.4, bass: 0.6 }, reverb: { on: true, model: 'room', mix: 0.18 } },
    'Lead Clean (Delay)': { comp: { on: true, model: 'cs3', amount: 0.4 }, amp: { on: true, model: 'twin', gain: 0.35 }, delay: { on: true, model: 'digital', time: 2, feedback: 0.3, mix: 0.22 }, reverb: { on: true, model: 'hall', mix: 0.22 } },
    'Crunch (TS-808 + Plexi)': { drive: { on: true, model: 'ts808', amount: 0.35 }, amp: { on: true, model: 'plexi', gain: 0.5 }, reverb: { on: true, model: 'room', mix: 0.15 } },
    'Blues Overdrive (BD-2)': { drive: { on: true, model: 'bd2', amount: 0.4 }, amp: { on: true, model: 'ac30', gain: 0.45 }, reverb: { on: true, model: 'spring', mix: 0.22 } },
    'Rock Distortion (DS-1)': { dist: { on: true, model: 'ds1', amount: 0.55 }, amp: { on: true, model: 'plexi', gain: 0.55 }, reverb: { on: true, model: 'room', mix: 0.14 } },
    'Lead (TS + Delay)': { drive: { on: true, model: 'ts808', amount: 0.6 }, amp: { on: true, model: 'plexi', gain: 0.6 }, delay: { on: true, model: 'analog', time: 2, feedback: 0.3, mix: 0.22 }, reverb: { on: true, model: 'hall', mix: 0.22 } },
    // Van Halen "brown sound": a cranked Marshall (no distortion pedal), mids forward, a plate; the lead adds a short echo
    'Brown Sound (Plexi)': { drive: { on: true, model: 'ts808', amount: 0.25, level: 0.7 }, amp: { on: true, model: 'plexi', gain: 0.72, mid: 0.6, presence: 0.6 }, reverb: { on: true, model: 'plate', mix: 0.14 } },
    'Brown Sound Lead': { drive: { on: true, model: 'ts808', amount: 0.35, level: 0.7 }, amp: { on: true, model: 'plexi', gain: 0.75, mid: 0.6, presence: 0.6 }, delay: { on: true, model: 'tape', time: 2, feedback: 0.25, mix: 0.18 }, reverb: { on: true, model: 'plate', mix: 0.18 } },
    'Metal (MT-2)': { dist: { on: true, model: 'mt2', amount: 0.6 }, amp: { on: true, model: 'rect', gain: 0.6 }, reverb: { on: true, model: 'room', mix: 0.12 } },
    'Country Twang': { comp: { on: true, model: 'dyna', amount: 0.55 }, amp: { on: true, model: 'twin', gain: 0.35, treble: 0.65 }, delay: { on: true, model: 'digital', time: 0, feedback: 0.1, mix: 0.2 }, reverb: { on: true, model: 'spring', mix: 0.2 } },
    'Reggae Skank (Spring)': { amp: { on: true, model: 'twin', gain: 0.3 }, eq: { on: true, model: 'graphic', low: -6, mid: 2, high: 3 }, reverb: { on: true, model: 'spring', mix: 0.25 } },
    'Dub Delay': { delay: { on: true, model: 'tape', time: 2, feedback: 0.5, mix: 0.3 }, reverb: { on: true, model: 'plate', mix: 0.25 } },
    'Funk (Comp + Clean)': { comp: { on: true, model: 'dyna', amount: 0.6 }, amp: { on: true, model: 'twin', gain: 0.3 }, reverb: { on: true, model: 'room', mix: 0.12 } },
    'Vocal Plate': { comp: { on: true, model: 'studio', amount: 0.5 }, eq: { on: true, model: 'tilt', low: -3, mid: 1, high: 2 }, delay: { on: true, model: 'digital', time: 2, feedback: 0.2, mix: 0.07 }, reverb: { on: true, model: 'plate', mix: 0.15 } },
    'Choir Hall': { comp: { on: true, model: 'studio', amount: 0.35 }, eq: { on: true, model: 'tilt', low: -4, mid: 0, high: 1 }, reverb: { on: true, model: 'hall', mix: 0.38 } },
    'Synth Wide': { chorus: { on: true, model: 'dimension', mix: 0.4 }, delay: { on: true, model: 'digital', time: 2, feedback: 0.25, mix: 0.18 }, reverb: { on: true, model: 'plate', mix: 0.25 } }
  };
  SG.applyFx = function (t, name) {
    const fx = SDAW.defaultPedals();
    Object.keys(fx).forEach(k => { fx[k].on = false; });
    const chain = SG.FX[name] || {};
    Object.keys(chain).forEach(k => Object.assign(fx[k], chain[k]));
    t.fx = fx; t.fxChain = name;
  };

  /** Create the track of a style track spec (inside a song being built) */
  /* ---------------------------------------------- guitars: Guitar Rig --- *
   * Guitar tracks of the genres play the realistic Guitar Rig (guitarrig.js, the Guitar Lab
   * engine) unless the song option "Guitars" is "Light synth". The effect preset of the genre
   * is translated into the rig's own amp / cabinet / effects (real amp captures + real cabinet
   * IRs), so a Rock guitar keeps its distortion and nothing is doubled by the pedalboard.
   */
  SG.RIG_ITEMS = { jsHH:'JS Double Cut HH', nylon: 'Real Classical Guitar (Nylon)', steel: 'Real Acoustic Guitar (Steel)', strat: 'Real Electric - Stratocaster', lespaul: 'Real Electric - Les Paul', hollow: 'Real Electric - Hollow Body' };
  SG.RIG_FX = {
    'Dry': { reverbMix: 0.05 },
    'Room': { reverbType: 'Room', reverbMix: 0.16 },
    'Hall': { reverbType: 'Hall', reverbMix: 0.26 },
    'Spring': { reverbType: 'Real spring (IR)', reverbMix: 0.22 },
    'Ballad Hall': { comp: 0.4, reverbType: 'Hall', reverbMix: 0.3 },
    'Clean + Chorus': { ampModel: 'NAM · Fender Deluxe Reverb', gain: 2.5, comp: 0.4, chorusMix: 0.45, chorusRate: 0.8, chorusDepth: 0.45, reverbType: 'Room', reverbMix: 0.2 },
    'Jazz Clean': { ampModel: 'NAM · Roland JC-120', gain: 2, comp: 0.2, reverbType: 'Room', reverbMix: 0.15 },
    'Lead Clean (Delay)': { ampModel: 'NAM · Fender Deluxe Reverb', comp: 0.4, delayMix: 0.22, delayTime: 380, delayFeedback: 0.3, reverbType: 'Real plate (IR)', reverbMix: 0.2 },
    'Crunch (TS-808 + Plexi)': { ampModel: 'NAM · Marshall JCM800', namInput: 6, gain: 6, cab: 'IR · Mesa 4x12 (real cab)', reverbType: 'Room', reverbMix: 0.14 },
    'Blues Overdrive (BD-2)': { ampModel: 'NAM · Vox AC10', namInput: 6, gain: 6, cab: 'IR · Celestion (real cab)', reverbType: 'Real spring (IR)', reverbMix: 0.2 },
    'Rock Distortion (DS-1)': { ampModel: 'NAM · Marshall JCM800', namInput: 12, gain: 8, cab: 'IR · Mesa 4x12 (real cab)', reverbType: 'Room', reverbMix: 0.12 },
    'Lead (TS + Delay)': { ampModel: 'NAM · Dumble ODS', namInput: 9, gain: 7.5, cab: 'IR · Celestion (real cab)', delayMix: 0.22, delayTime: 420, delayFeedback: 0.3, reverbType: 'Room', reverbMix: 0.16 },
    'Brown Sound (Plexi)': { ampModel: 'NAM · Marshall JCM800', namInput: 10, gain: 7.5, mid: 6, presence: 6, cab: 'IR · Celestion (real cab)', reverbType: 'Real plate (IR)', reverbMix: 0.14 },
    'Brown Sound Lead': { ampModel: 'NAM · Marshall JCM800', namInput: 11, gain: 8, mid: 6, presence: 6, cab: 'IR · Celestion (real cab)', delayMix: 0.16, delayTime: 320, delayFeedback: 0.22, reverbType: 'Real plate (IR)', reverbMix: 0.18 },
    'Metal (MT-2)': { ampModel: 'NAM · EVH 5153 (high gain)', namInput: 6, gain: 8, mid: 4.5, cab: 'IR · Mesa 4x12 (real cab)', reverbType: 'Room', reverbMix: 0.1, palmMute: 0.85 },
    'Country Twang': { ampModel: 'NAM · Fender Deluxe Reverb', pickupSel: 'Bridge', comp: 0.55, treble: 6.5, delayMix: 0.18, delayTime: 110, delayFeedback: 0.1, reverbType: 'Real spring (IR)', reverbMix: 0.14 },
    'Funk (Comp + Clean)': { ampModel: 'NAM · Roland JC-120', pickupSel: 'Middle + Bridge', comp: 0.6, reverbType: 'Room', reverbMix: 0.1 },
    'Reggae Skank (Spring)': { ampModel: 'NAM · Fender Deluxe Reverb', eqLow: -6, eqUpMid: 2, reverbType: 'Real spring (IR)', reverbMix: 0.25 },
    'Dub Delay': { delayMix: 0.3, delayTime: 500, delayFeedback: 0.5, reverbType: 'Real plate (IR)', reverbMix: 0.25 }
  };
  const DIST_FX = /Distortion|Metal|Crunch|Lead \(TS|Brown Sound/;
  /** which Guitar Rig guitar plays a guitar instrument of a genre (null = not a guitar) */
  SG.rigModelFor = function (instName, fxName) {
    const item = Object.keys(SG.RIG_ITEMS).find(m => SG.RIG_ITEMS[m] === instName);
    if (item) return item;
    if (/Nylon|Classical|Requinto/i.test(instName)) return 'nylon';
    if (/Acoustic|12-String/i.test(instName)) return 'steel';
    if (/Electric Guitar/i.test(instName)) return /Jazz/.test(fxName || '') ? 'hollow' : DIST_FX.test(fxName || '') ? 'lespaul' : 'strat';
    return null;
  };
  /** the rig settings of a genre's effect preset (only what this guitar has) */
  SG.rigDiffFor = function (model, instName, fxName) {
    const GL = window.GL, d = Object.assign({}, SG.RIG_FX[fxName] || SG.RIG_FX.Room);
    const electric = GL && GL.TYPES[model] && GL.TYPES[model].cat === 'electric';
    if (!electric) Object.keys(d).forEach(k => { if (!/^(reverb|delay|chorus|comp|eq|predelay)/.test(k)) delete d[k]; });
    if (d.pickupSel && model !== 'strat') delete d.pickupSel;
    if (/12-String/i.test(instName)) Object.assign(d, { chorusMix: 0.35, chorusDepth: 0.25, chorusRate: 0.6 });
    return d;
  };
  /** can the Guitar Rig play here? */
  SG.rigAvailable = () => !!(SDAW.guitarRig && SDAW.guitarRig.ok());

  /**
   * MIX BALANCE of a generated band (the mixer volume of every new track). The genre gives each
   * instrument its volume (styles.js `vol`); on top of it the bass sits a little lower and the
   * melody a little higher, so the lead line stands out of the band. Only new songs: a saved
   * project keeps the volumes it was saved with.
   */
  // the fader is quadratic: 0.86 = −2.6 dB, 1.2 = +3.2 dB. `vocal` is the fader of the lead singer itself (70 %).
  SG.MIX = { bass: 0.86, lead: 1.2, vocal: 0.70, max: 1 };
  SG.mixVolume = function (spec) {
    // ScoreDAW 0.1.13/0.1.14: faders from mix-balance.js (60 %, lead guitar 80 %, bass 50 %); the equal loudness, the singer above the band and the
    // solos above everything come from the level trim of mix-balance.js (SDAW.mixBalance.plan)
    if (SDAW.mixBalance && SDAW.CONFIG_MIX.enabled) return SDAW.CONFIG_MIX.fader;
    let v = spec.vol || 0.75;
    if (spec.role === 'bass') v *= SG.MIX.bass;
    else if (spec.role === 'vocal') v = SG.MIX.vocal;
    else if (spec.lead) v *= SG.MIX.lead;
    return Math.min(SG.MIX.max, Math.round(v * 100) / 100);
  };

  SG.makeTrackFor = function (spec, instName) {
    instName = instName || spec.inst;
    let t;
    const rigModel = spec.role !== 'drums' && spec.guitarEngine !== 'light' && SG.rigAvailable() ? SG.rigModelFor(instName, spec.fxChoice || spec.fx) : null;
    if (rigModel) {
      // a real guitar (Guitar Rig) with the genre's amp / effects translated into the rig
      const R = SDAW.guitarRig, fxName = spec.fxChoice || spec.fx;
      t = SDAW.makeTrack(SDAW.findInstrument(SG.RIG_ITEMS[rigModel]), spec.name);
      t.instrument = SG.RIG_ITEMS[rigModel];
      R.setDiff(t, Object.assign({}, R.labReference(rigModel) || {}, SG.rigDiffFor(rigModel, instName, fxName)), rigModel);
      t.rigFx = fxName || null;               // which genre preset the rig settings came from (shown in the Inspector)
    } else if (spec.role === 'drums') {
      const kit = SG.KITS[spec.kit] || SG.KITS.set;
      t = SDAW.makeTrack(SDAW.findInstrument(kit.base), spec.name);
      t.instrument = instName;
      const F = SDAW.factory;
      if (F && F.hasSounds()) {
        if (kit.factoryKit) { const fk = F.index.kits.find(k => k.id === kit.factoryKit); if (fk) Object.keys(fk.pads).forEach(pad => { t.drumMap[pad] = F.addToSong(fk.pads[pad]); }); }
        if (kit.rows) Object.keys(kit.rows).forEach(row => { const id = findSound(kit.rows[row]); if (id) t.drumMap[row] = F.addToSong(id); });
        if (Object.keys(t.drumMap).length) t.source = 'Real samples';
      }
    } else {
      const d = SG.INSTR[instName] || { base: instName };
      let inst;
      if (d.gen) inst = { name: instName, engine: 'gen', type: d.type, source: 'Generator', params: { gen: SDAW.genPreset(d.gen) } };
      else if (d.engine) inst = { name: instName, engine: d.engine, type: d.type, source: 'Built-in', params: SDAW.deepCopy(d.params || {}) };
      else inst = SDAW.findInstrument(d.base || instName);
      t = SDAW.makeTrack(inst, spec.name);
      t.instrument = instName;
      const F = SDAW.factory;
      if (d.factory && F && F.hasSounds()) {
        const fi = F.index.instruments.find(i => i.id === d.factory);
        if (fi) { t.sampler = { zones: fi.zones.map(z => ({ sampleId: F.addToSong(z.id), root: z.root })) }; t.source = 'Real samples'; }
      }
    }
    t.styleTrack = spec.id;
    if (spec.sectionPreset && SDAW.ensemble.is(t)) t.params.sectionPreset=spec.sectionPreset;
    if (spec.kit) t.kit = spec.kit;
    if (spec.feelMs) t.feelMs = spec.feelMs;       // behind (+) / ahead (-) of the beat, in ms (audio.js)
    t.vol = SG.mixVolume(spec); t.pan = spec.pan || 0;
    SG.applyFx(t, spec.fxChoice || spec.fx || (spec.role === 'drums' ? 'Room' : 'Room'));
    // Piano / Guitar / Wind Rig: the rig has its own reverb and effects — no second reverb from the pedalboard
    if (SDAW.isRigEngine(t.engine)) { Object.keys(t.fx).forEach(k => { t.fx[k].on = false; }); t.sendRev = 0; }
    if (spec.role === 'drums') { t.fx.reverb.on = /set/.test(spec.kit) ? false : true; t.fx.reverb.mix = 0.1; }
    return t;
  };

  /* ======================================================= PROGRESSIONS == */
  const ROMAN = { I: 0, II: 2, III: 4, IV: 5, V: 7, VI: 9, VII: 11 };
  /** Roman numeral → { root (pc), type }   e.g. "bVII7", "iiø", "#ivo7", "Imaj7" */
  SG.parseRoman = function (tok, keyRoot) {
    const m = /^([b#]?)(VII|VI|V|IV|III|II|I|vii|vi|v|iv|iii|ii|i)(.*)$/.exec(tok.trim());
    if (!m) return null;
    const acc = m[1] === 'b' ? -1 : m[1] === '#' ? 1 : 0;
    const upper = m[2] === m[2].toUpperCase();
    const root = ((keyRoot + ROMAN[m[2].toUpperCase()] + acc) % 12 + 12) % 12;
    let suf = m[3], type;
    if (suf === '' ) type = upper ? '' : 'm';
    else if (suf === '7') type = upper ? '7' : 'm7';
    else if (suf === '9') type = upper ? '9' : 'm9';
    else if (suf === '6') type = upper ? '6' : 'm6';
    else if (suf === 'ø' || suf === 'ø7') type = 'm7b5';
    else if (suf === 'o') type = 'dim';
    else if (suf === 'o7') type = 'dim7';
    else if (suf === 'm7' || suf === 'm9' || suf === 'm6' || suf === 'maj7' || suf === 'maj9' || suf === '13' || suf === 'sus4' || suf === 'sus2' || suf === '7sus4' || suf === 'add9' || suf === '7b9') type = suf;
    else if (suf === 'm') type = 'm';
    else if (suf === '69') type = upper ? '69' : 'm69';                              // jazz colours (endings)
    else if (suf === 'maj7#11' || suf === 'maj13' || suf === '7#9' || suf === '9#11' || suf === 'mMaj7' || suf === 'm69') type = suf;
    else type = upper ? '' : 'm';
    return { root, type, flat: acc < 0, sharp: acc > 0 };
  };
  /** Chord symbol of a roman token in a key ("bVII" in C → "Bb") */
  SG.romanToName = function (tok, keyRoot, preferFlats) {
    const [main, over] = tok.split('/');                 // "IV/I" = IV chord over the I bass
    const r = SG.parseRoman(main, keyRoot);
    if (!r) return tok;
    const names = r.sharp ? SDAW.NOTE_NAMES : (r.flat || preferFlats ? SDAW.FLAT_NAMES : SDAW.NOTE_NAMES);
    let name = names[r.root] + r.type;
    if (over) { const b = SG.parseRoman(over, keyRoot); if (b && b.root !== r.root) name += '/' + (preferFlats || b.flat ? SDAW.FLAT_NAMES : SDAW.NOTE_NAMES)[b.root]; }
    return name;
  };
  /** is this Roman numeral the tonic chord (same root as the key, bass on the root)? "IV", "ii", "bIII", "I/V" → false */
  SG.isTonic = function (tok, keyRoot) {
    const [main, over] = String(tok).split('/');
    const r = SG.parseRoman(main, keyRoot);
    if (!r || r.root !== keyRoot) return false;
    if (over) { const b = SG.parseRoman(over, keyRoot); if (!b || b.root !== keyRoot) return false; }
    return true;
  };
  SG.prefersFlats = (keyRoot, mode) => mode === 'minor' ? [2, 7, 0, 5, 10, 3, 8].includes(keyRoot) : [5, 10, 3, 8, 1, 6].includes(keyRoot);

  /** The section group a progression is chosen for */
  SG.groupOf = type => ({ intro: 'intro', verse: 'verse', part: 'verse', pre: 'pre', chorus: 'chorus', bridge: 'bridge', solo: 'solo', outro: 'outro' }[type] || 'verse');
  /** Progressions of a style usable for a group in a mode */
  SG.progsFor = function (style, group, mode) {
    const available=SDAW.expression18.progressions(style,group,mode);
    if(style.bolero&&!style.ref){const add=SDAW.bolero.offers(group,mode);return [...add,...available.filter(p=>!add.some(a=>a.c===p.c))]}
    if(!style.jazz)return available;
    const extra=SDAW.jazzStudio.offers(style,group,mode);
    return [...extra,...available.filter(p=>!extra.some(x=>x.c===p.c))];
  };
  const GENERIC = { major: { verse: 'I V vi IV', chorus: 'I V vi IV', pre: 'IV V IV V', bridge: 'vi IV I V', solo: 'I IV V IV' }, minor: { verse: 'i bVI bIII bVII', chorus: 'i bVI bIII bVII', pre: 'bVI bVII bVI bVII', bridge: 'iv bVI bVII bVII', solo: 'i bVII bVI bVII' } };
  /** Choose the progression (roman string) of every group */
  /** the arranger of a chamber / orchestral style with its own engine (Romantic, Symphonic), or null */
  SG.chamberEngine = style => style?.profile?.romantic ? SDAW.romantic : style?.profile?.symphonic ? SDAW.symphonic : style?.profile?.christmas ? SDAW.christmas : null;
  SG.chooseProgs = function (style, mode, chosen, seed, lens, chamber) {
    if(style.bolero&&!style.ref)return SDAW.bolero.choose(mode,chosen,seed,lens);
    if(style.jazz&&!style.ref)return SDAW.jazzStudio.progressions(style,mode,chosen,seed,lens);
    const engine = SG.chamberEngine(style);
    if (engine) return engine.chooseHarmony(style, mode, chosen, seed, lens, chamber);
    const R = U().makeRand(seed ^ 0x51ED);
    const out = {};
    // a progression must fit the section: its bars divide the section length
    // (12-bar blues for 12-bar verses — never an 8-bar progression cut at bar 12)
    const fits = (p, g) => {
      const n = p.c.split(/\s+/).filter(Boolean).length, L = lens && lens[g];
      return !L || L % n === 0;
    };
    ['verse', 'chorus', 'pre', 'bridge', 'solo'].forEach(g => {
      if (chosen && chosen[g] && chosen[g] !== 'auto') { out[g] = chosen[g]; return; }
      const all = SG.progsFor(style, g, mode), ok = all.filter(p => fits(p, g));
      const list = ok.length ? ok : all;
      // the first progression of a style is its signature (12-bar blues, montuno…): chosen half of the time
      if((style.balladFamily || style.band === 'satriani') && list.length){
        const options=list.filter(p=>!Object.values(out).includes(p.c));
        out[g]=R.pick(options.length?options:list).c;
      }else if (list.length) out[g] = (style.profile?.romantic||style.balladFamily ? R.pick(list) : R.chance(0.5) ? list[0] : R.pick(list)).c;
    });
    if (!out.verse) out.verse = GENERIC[mode].verse;
    if (!out.chorus) out.chorus = SG.progsFor(style, 'verse', mode).length ? out.verse : GENERIC[mode].chorus;
    if (!out.solo) out.solo = out.chorus;
    if (!out.pre) out.pre = GENERIC[mode].pre;
    if (!out.bridge) out.bridge = SG.progsFor(style, 'chorus', mode).filter(p => p.c !== out.chorus).map(p => p.c)[0] || GENERIC[mode].bridge;
    // intro: one of the progressions tagged for intros (the intro-only turnarounds first), chosen with the
    // idea, so a style with many intro progressions does not open every song the same way
    if (chosen && chosen.intro && chosen.intro !== 'auto') out.intro = chosen.intro;
    else {
      const intros = SG.progsFor(style, 'intro', mode).filter(p => fits(p, 'intro'));
      const only = intros.filter(p => !p.use.includes('verse') && !p.use.includes('chorus') && !p.use.includes('solo'));
      const list = only.length && R.chance(0.6) ? only : intros;
      out.intro = list.length ? R.pick(list).c : out.chorus;
    }
    if(style.salsaBand)return SDAW.salsaBand.harmony(out,mode,chosen,seed,lens);
    const endings = SG.progsFor(style, 'outro', mode);
    const outro = (style.profile?.romantic||style.balladFamily||style.band==='satriani') && endings.length ? R.pick(endings) : endings[0];
    if ((style.profile?.romantic||style.balladFamily) && chosen?.outro && chosen.outro !== 'auto') out.outro = chosen.outro;
    else if (outro) out.outro = outro.c;
    else { const toks = out.chorus.split(' '); toks[toks.length - 1] = mode === 'minor' ? 'i' : 'I'; out.outro = toks.join(' '); }
    return out;
  };

  /* ======================================================== REALIZERS == */
  const VEL = { X: 1, x: 0.78, o: 0.5, '-': 0.3 };
  const FALLBACK = { pre: 'verse', solo: 'chorus', bridge: 'verse', intro: 'verse', outro: 'chorus', part: 'verse', chorus: 'verse' };
  function pick(obj, type) {
    if (!obj) return null;
    let t = type, guard = 0;
    while (t && guard++ < 4) { if (obj[t] !== undefined) return obj[t]; t = FALLBACK[t]; }
    return obj.verse !== undefined ? obj.verse : null;
  }
  /** Default patterns when a style track does not define one */
  const DEF = {
    style: { verse: '0:R:6 6:R:2 8:5:4 12:R:4', chorus: '0:R:2 2:R:2 4:R:2 6:8:2 8:R:2 10:R:2 12:5:2 14:A:2', intro: '0:R:8 8:5:8' },
    roots: { verse: '0:R:8 8:R:8' }, '8ths': { verse: '0:R:2 2:R:2 4:R:2 6:R:2 8:R:2 10:R:2 12:R:2 14:R:2' },
    tumbao: { verse: '6:R:6 12:N:4' }, boogie: { verse: '0:R:2 2:3:2 4:5:2 6:6:2 8:b7:2 10:6:2 12:5:2 14:3:2' },
    chords: { verse: '0:6 6:4 10:6', chorus: '0:3 3:3 6:2 8:3 11:3 14:2', intro: '0:16', bridge: '0:8 8:8' },
    arp: { verse: '0.1.2.3.2.1.2.3.' }, strum: { verse: 'D...D.U...U.D.U.', chorus: 'D.DU.UDUD.DU.UDU' },
    power: { verse: 'P.P.P.P.P.P.P.P.', chorus: 'O.....O.O...O.P.' }, funk: { verse: 'x.xXx.x.x.xXx.x.' },
    boomchick: { verse: 'B...D.U.b...D.U.' }, bossa: { verse: 'X..C..C.B.C..C..B.C...C.B..C..C.' },
    montuno: { verse: 'A...A.B...B.A.N...B.A...A.B...N.' },
    'montuno-light': { verse: 'A.....B.....A.N...A...B.....A.N.' }
  };
  const DEFAULT_MIX = { intro: 'arp', verse: 'arp', pre: 'chords', chorus: 'chords', bridge: 'arp', solo: 'chords', outro: 'arp' };

  /** Which style track spec describes a song track */
  SG.specFor = function (track, style, role) {
    if (!style) return null;
    if (track.styleTrack) { const sp = style.tracks.find(t => t.id === track.styleTrack); if (sp) return sp; }
    if (role === 'drums') {
      const kits = style.tracks.filter(t => t.role === 'drums');
      return kits.find(t => /^set/.test(t.kit)) || (kits.length ? mergedPerc(style) : null);
    }
    const like = { harmony: ['harmony', 'strum', 'arp'], strum: ['strum', 'arp', 'harmony'], arp: ['arp', 'strum', 'harmony'], bass: ['bass'] }[role] || [role];
    const cands = style.tracks.filter(t => like.includes(t.role));
    return cands.find(t => SG.instType(t.inst) === track.type) || cands[0] || null;
  };
  /** All the percussion of a Latin style on ONE drum kit (for a normal drum track) */
  function mergedPerc(style) {
    const kits = style.tracks.filter(t => t.role === 'drums');
    const pat = {};
    ['intro', 'verse', 'pre', 'chorus', 'bridge', 'solo', 'outro'].forEach(type => {
      const rows = {};
      kits.forEach(k => { const p = pick(k.pat, type); if (!p) return; Object.keys(p).forEach(r => {
        const a = rows[r] || '', b = p[r]; const L = Math.max(a.length, b.length);
        let s = ''; for (let i = 0; i < L; i++) { const ca = a[i % (a.length || 1)] || '.', cb = b[i % b.length] || '.'; s += (VEL[cb] || 0) > (VEL[ca] || 0) ? cb : ca; }
        rows[r] = s;
      }); });
      if (Object.keys(rows).length) pat[type] = rows;
    });
    return { id: 'merged', role: 'drums', kit: 'merged', pat };
  }

  SG.handles = (role) => ['drums', 'bass', 'harmony', 'strum', 'arp'].includes(role);

  /** Realize one section of a track with the genre patterns */
  SG.realizeSection = function (ctx, sec, isLast) {
    const spec = SG.specFor(ctx.track, ctx.style, ctx.role) || { role: ctx.role };
    const type = sec.type;
    let play = ctx.play || spec.play || (ctx.role === 'bass' ? 'style' : ctx.role === 'strum' ? 'strum' : ctx.role === 'arp' ? 'arp' : 'chords');
    if (play === 'mix' && spec.mixPool && ctx.track.type === 'guitar') {
      // the genre offers several ways to accompany each section: the idea (seed) picks one per section type,
      // so two songs of the same genre do not share the same rhythm guitar (spec.mixPool, e.g. Rock)
      const pool = pick(spec.mixPool, type) || ['strum'];
      play = U().makeRand(ctx.seed ^ U().hash('mixpool|' + type)).pick(pool);
    }
    if (play === 'mix') play = (spec.mix || (ctx.track.type === 'guitar' ? { intro: 'arp', verse: 'arp', pre: 'strum', chorus: 'strum', bridge: 'arp', solo: 'strum', outro: 'arp' } : DEFAULT_MIX))[type] || 'chords';
    if (ctx.track.type !== 'guitar' && (['strum', 'power', 'funk', 'boomchick', 'bossa', 'shuffle'].includes(play) || (SDAW.legends && SDAW.legends.RHYTHMS[play]))) play = 'chords';
    if (ctx.track.type === 'guitar' && /montuno/.test(play)) play = 'arp';
    const bars = [];
    for (let k = 0; k < sec.length; k++) {
      const bar = sec.start + k;
      const lastBar = k === sec.length - 1, finalBar = isLast && lastBar;
      const sig = ctx.an.chords.filter(c => c.bar === bar || c.bar === bar + 1).map(c => c.name).join('');
      const R = U().makeRand(ctx.seed ^ U().hash([ctx.role, play, type, k % 4, sig, lastBar ? 'L' : ''].join('|')));
      const c = { ctx, spec, sec, k, bar, R, type, play, lastBar, finalBar, isLast };
      if (ctx.role === 'drums') bars.push({ bar, rows: drumBar(c) });
      else if (ctx.role === 'bass') bars.push({ bar, notes: bassBar(c) });
      else bars.push({ bar, notes: compBar(c) });
    }
    return bars;
  };

  /* ---------------------------------------------------------- drums --- */
  function drumBar(c) {
    const { ctx, spec, sec, k, type } = c;
    const rows = U().emptyRows();
    const pat = pick(spec.pat, type) || {};
    const energy = (SDAW.autogen.CONFIG.profiles[type] || SDAW.autogen.CONFIG.profiles.part).energy;
    const scale = 0.82 + energy * 0.18;
    Object.keys(pat).forEach(row => {
      const str = pat[row]; if (!str || !rows[row]) return;
      const off = str.length >= 32 ? (k % 2) * 16 : 0;
      for (let p = 0; p < 16; p++) {
        let v = VEL[str[off + p]] || 0;
        if (ctx.level === 0.5 && v < 0.7) v = 0;
        rows[row][p] = Math.min(1, v * scale);
      }
    });
    const set = /^set/.test(spec.kit || '') || spec.kit === 'merged';
    // the drummer's own variations of the genre groove (they change with the idea / seed)
    if (set && ctx.level === 1 && !c.finalBar) drumVariation(rows, c);
    else if (!set && spec.kit !== 'clave' && ctx.level === 1 && !c.finalBar) percVariation(rows, c);
    // crash at the start of sections (not the first one)
    if (set && k === 0 && sec.start > 0 && ctx.level === 1 && (type !== 'verse' || prevType(ctx, sec) === 'intro')) rows.crash[0] = 0.92;
    // fill on the last bar of a section
    if (c.lastBar && !c.isLast && sec.length >= 4 && ctx.level === 1 && spec.pat && spec.pat.fill) {
      // the genre's fill, or (drum set) another fill of the same length — every fill of the song can differ
      const FR = U().makeRand(ctx.seed ^ U().hash('fill|' + sec.start));
      const f = set && FR.chance(0.6) ? Object.assign({ kick: spec.pat.fill.kick || '' }, FR.pick(DRUM_FILLS)) : spec.pat.fill;
      if (set) ['hhc', 'hho', 'ride'].forEach(r => { for (let p = 8; p < 16; p++) rows[r][p] = 0; });
      Object.keys(f).forEach(row => { if (!rows[row]) return; for (let p = 8; p < 16; p++) { const v = VEL[f[row][p]]; if (v) rows[row][p] = v; } });
    }
    // final bar of the song: one big hit
    if (c.finalBar) {
      const had = Object.keys(rows).filter(r => rows[r].some(v => v > 0));
      Object.keys(rows).forEach(r => rows[r].fill(0));
      if (set) { rows.kick[0] = 1; rows.crash[0] = 1; }
      else if (had.length) rows[had[0]][0] = 1;
    }
    return rows;
  }
  // second half of the bar (steps 8–15) of a fill on a drum set
  const DRUM_FILLS = [
    { snare: '........x.x.X.X.', tom1: '................', tom2: '..............X.' },
    { snare: '........XxXx....', tom1: '............Xx..', tom2: '..............XX' },
    { snare: '........x..x..X.', tom1: '..........X.....', tom2: '.............X.X' },
    { snare: '........X.x.x.xx', tom1: '................', tom2: '...............X' },
    { snare: '............xxxx', tom1: '........X.X.....', tom2: '................' },
    { snare: '........x.......', tom1: '..........x.X...', tom2: '.............XX.' }
  ];
  /**
   * Variations a drummer adds to the genre groove. They are chosen per SECTION TYPE (every verse
   * of a song has the same variation, so the form stays clear), and change with the idea:
   * 16th hi-hats in loud sections, an open hi-hat on the "and" of 4, a syncopated kick, ghost notes.
   * Swing styles keep their ride / hi-hat (no straight 16ths).
   */
  function drumVariation(rows, c) {
    const { ctx, type, k } = c;
    const V = U().makeRand(ctx.seed ^ U().hash('drumvar|' + type));
    const swing = ctx.style && ctx.style.swing > 0;
    const hat = rows.hhc && rows.hhc.some(v => v > 0);
    const busy = ['chorus', 'solo', 'pre'].includes(type);
    if (!swing && hat && busy && V.chance(0.4)) for (let p = 1; p < 16; p += 2) if (!rows.hhc[p] && rows.hhc[p - 1] > 0 && !rows.hho[p]) rows.hhc[p] = 0.32;
    const openOn = !swing && hat && V.chance(0.45), openBar = V.int(0, 1);
    if (openOn && k % 2 === openBar && rows.hho) { rows.hhc[14] = 0; rows.hho[14] = 0.62; }
    const kp = V.pick([null, null, 3, 6, 10, 11, 14]), kBar = V.int(0, 1);
    if (kp !== null && rows.kick && k % 2 === kBar && !rows.kick[kp] && !(rows.snare && rows.snare[kp] > 0.5)) rows.kick[kp] = 0.68;
    if (rows.snare && V.chance(0.5)) V.pick([[7], [15], [7, 15], [10], [3, 11]]).forEach(p => { if (!rows.snare[p] && !(rows.kick && rows.kick[p])) rows.snare[p] = 0.22; });
  }
  /**
   * Latin percussion keeps its genre pattern (the clave is never touched); the player only varies
   * the ghost strokes (per section type, so repeats stay repeats) and plays a short roll into the
   * next section — both chosen by the idea / seed.
   */
  function percVariation(rows, c) {
    const { ctx, type, k, spec } = c;
    const V = U().makeRand(ctx.seed ^ U().hash('percvar|' + type + '|' + (spec.kit || '')));
    const live = Object.keys(rows).filter(r => rows[r].filter(v => v > 0).length >= 3);
    if (!live.length) return;
    const r = V.pick(live), bar2 = V.int(0, 1), free = [];
    for (let p = 1; p < 16; p += 2) if (!rows[r][p]) free.push(p);
    if (free.length && k % 2 === bar2) { const n = V.int(1, Math.min(2, free.length)); for (let i = 0; i < n; i++) { const p = free.splice(V.int(0, free.length - 1), 1)[0]; rows[r][p] = 0.3; } }
    const weak = rows[r].map((v, p) => (v > 0 && v < 0.5 && p % 4 ? p : -1)).filter(p => p >= 0);
    if (weak.length > 2 && V.chance(0.4) && k % 2 !== bar2) rows[r][V.pick(weak)] = 0;
    // a short roll into the next section (last bar, no fill of the genre)
    if (c.lastBar && !c.isLast && !(spec.pat && spec.pat.fill) && c.sec.length >= 4 && V.chance(0.7)) {
      const R2 = U().makeRand(ctx.seed ^ U().hash('roll|' + c.sec.start + '|' + (spec.kit || '')));
      const rr = ['tom1', 'tom2'].filter(x => rows[x] && rows[x].some(v => v > 0));
      const rowA = rr[0] || r, rowB = rr[1] || rowA;
      const steps = R2.pick([[12, 13, 14, 15], [12, 14, 15], [13, 14, 15], [10, 12, 14, 15]]);
      steps.forEach((p, i) => { Object.keys(rows).forEach(x => { if (x !== 'perc') rows[x][p] = 0; }); rows[i % 2 ? rowB : rowA][p] = 0.55 + i * 0.12; });
    }
  }
  function prevType(ctx, sec) { const l = ctx.an.sections.list, i = l.indexOf(sec); return i > 0 ? l[i - 1].type : null; }

  /* ----------------------------------------------------------- bass --- */
  function nearPc(pc, ref, lo, hi) {
    let best = null;
    for (let p = lo; p <= hi; p++) if (((p % 12) + 12) % 12 === pc && (best === null || Math.abs(p - ref) < Math.abs(best - ref))) best = p;
    return best === null ? lo + pc : best;
  }
  function bassBar(c) {
    const { ctx, spec, bar, R, type, play } = c;
    const an = ctx.an, lo = 28, hi = 55;
    const out = [];
    const prev = () => ctx.prevBass || 38;
    const push = (p, len, pitch, vel) => {
      const n = { start: p, dur: Math.max(1, Math.min(len, 16 - p)), pitch, vel: Math.round(Math.min(127, vel)), tech: {} };
      const fp = SDAW.autoFretBass(pitch); if (fp && ctx.track.engine === 'bass') { n.string = fp.string; n.fret = fp.fret; }
      out.push(n); ctx.prevBass = pitch;
    };
    if (c.finalBar) { const ch = an.chordAt(bar * BAR); push(0, 16, nearPc(ch.bass !== undefined ? ch.bass : ch.root, prev(), lo, hi - 7), ctx.baseVel + 8); return out; }
    if (unisonBar(c, push, lo, hi)) return out;
    if (play === 'walking' && ctx.level === 1) {
      for (let b = 0; b < 4; b++) {
        const tick = bar * BAR + b * 4, ch = an.chordAt(tick);
        const changeHere = b === 0 || an.chordAt(tick - 1).name !== ch.name;
        const nextCh = an.chordAt(tick + 4), changeNext = nextCh.name !== ch.name || b === 3;
        let p;
        if (changeHere) p = nearPc(ch.bass !== undefined ? ch.bass : ch.root, prev(), lo, 50);
        else if (changeNext) { const tgt = nearPc(nextCh.root, prev(), lo + 1, 50); p = tgt + (prev() > tgt ? 1 : -1); if (p === prev()) p = tgt + (p > tgt ? -2 : 2); }
        else { const tones = ch.intervals.slice(1, 3).map(iv => nearPc((ch.root + iv) % 12, prev(), lo, 50)); p = R.pick(tones); if (p === prev()) p = tones.find(x => x !== p) || p + 2; }
        push(b * 4, 4, U().fold(p, lo, 52), ctx.baseVel + (b === 0 ? 8 : 0) + R.range(-4, 4));
      }
      return out;
    }
    let str = play === 'walking' ? DEF.roots.verse : (pick(spec.p && spec.p[play], type) || pick(DEF[play], type) || DEF.style.verse);
    let toks = str.split(/\s+/).filter(Boolean).map(t => { const [p, tok, len] = t.split(':'); return { p: +p, tok, len: +len }; });
    if (ctx.level === 0.5) toks = toks.filter(t => t.p === 0 || t.p === 8).map(t => Object.assign(t, { len: 8 }));
    if (!toks.length) toks = [{ p: 0, tok: 'R', len: 8 }, { p: 8, tok: 'R', len: 8 }];
    toks = bassMotion(c, toks, play);
    const bases = {};      // one octave per chord inside the bar (the figure does not jump around)
    toks.forEach(t => {
      const tick = bar * BAR + t.p, ch = an.chordAt(tick), nextCh = an.chordAt((bar + 1) * BAR);
      const base = bases[ch.name] !== undefined ? bases[ch.name] : (bases[ch.name] = nearPc(ch.root, prev(), lo, Math.min(hi - 10, 45)));
      let pitch = base;
      if (ch.bass !== undefined && (t.tok === 'R' || t.p === 0)) pitch = nearPc(ch.bass, base, lo, hi - 7);   // slash chord: C/E plays E
      else switch (t.tok) {
        case '5': pitch = base + (ch.intervals[2] || 7); break;
        case '3': pitch = base + (ch.intervals[1] || 4); break;
        case 'b7': pitch = base + (ch.intervals[3] || 10); break;
        case '6': pitch = base + 9; break;
        case '2': pitch = base + 2; break;
        case '4': pitch = base + 5; break;
        case '8': pitch = base + 12; break;
        case 'N': pitch = nearPc(nextCh.root, prev(), lo, hi - 7); break;
        case 'A': { const tg = nearPc(nextCh.root, base, lo, hi - 5); pitch = tg === base ? base + 7 : tg + (tg > base ? -1 : 1); break; }
        default: pitch = base;
      }
      push(t.p, t.len, U().fold(pitch, lo, hi), ctx.baseVel + (t.p === 0 ? 8 : 0) + (t.p % 4 === 0 ? 3 : -2) + R.range(-3, 3));
    });
    return out;
  }

  /**
   * BASS MOTION (Roberto, 2026-12-12: "the bass hardly changes notes, the same note repeated in many songs;
   * it can happen, but it must not be the dominant pattern"). A bass figure made only of roots (8ths of the
   * root, roots in half notes…) gets movement written in the idiom of the bass: octaves on the offbeats,
   * fifths on 2 and 4, a walk-up or a chromatic approach into the next chord, a climb 1-3-5 to the change.
   * The idea (seed) picks ONE figure per section type, so a verse keeps its groove all the way through,
   * and two songs of the same style get different bass lines. How much: SG.BASS_MOTION.amount, or the
   * style's bassMotion, or the bass track's spec.motion (0 = only roots, as written; 1 = always moves).
   */
  SG.BASS_MOTION = {
    amount: 0.8,                 // default share of root-only sections that get a moving figure
    rootShare: 0.75,             // a figure counts as "root only" when this share of its notes are roots
    phraseApproach: 0.8,         // chance of a chromatic approach note at the end of a 4-bar phrase (chord change)
    plays: ['style', '8ths', 'roots'],
    // figure → weight (picked per song and section type)
    figures: { octaves: 3, fifths: 3, walk: 3, climb: 2, approach: 2 }
  };
  function bassMotion(c, toks, play) {
    const C = SG.BASS_MOTION, { ctx, spec, type, k, bar } = c;
    if (!C.plays.includes(play) || ctx.level !== 1 || c.finalBar || toks.length < 1) return toks;
    const roots = toks.filter(t => t.tok === 'R').length;
    if (roots / toks.length < C.rootShare) return toks;                       // the figure already moves
    const amount = spec.motion !== undefined ? spec.motion : (ctx.style && ctx.style.bassMotion !== undefined ? ctx.style.bassMotion : C.amount);
    if (amount <= 0) return toks;
    const an = ctx.an, chNow = an.chordAt(bar * BAR), chNext = an.chordAt((bar + 1) * BAR);
    const change = chNext.name !== chNow.name;
    // the seed goes inside the hashed string (XOR with a small seed gave poorly spread first draws)
    const Rs = U().makeRand(U().hash('bassmotion|' + type + '|' + ((((ctx.opts && ctx.opts.seed) >>> 0) || 1))));
    const moves = Rs.chance(amount);                                           // this section type moves (or stays on roots)
    const fig = Rs.weighted(Object.entries(spec.motionFigures || (ctx.style && ctx.style.bassFigures) || C.figures));   // a band can prefer its own figures
    // which bars of the 4-bar phrase carry the figure: every bar (busy) or the 2nd and 4th (lighter)
    const everyBar = Rs.chance(Math.min(1, amount + 0.1));
    const onBar = moves && (everyBar || k % 2 === 1);
    const out = toks.map(t => Object.assign({}, t));
    const at = p => out.find(t => t.p === p && t.tok === 'R');
    const set = (p, tok) => { const t = at(p); if (t) t.tok = tok; return !!t; };
    const longNotes = out.every(t => t.len >= 4);
    if (onBar) {
      if (longNotes) {
        // roots in long notes (ballads, half notes): split the last note into a passing / approach note
        const last = out[out.length - 1];
        if (last && last.len >= 8) { const half = last.len / 2; last.len = half; out.push({ p: last.p + half, tok: change ? 'A' : (fig === 'octaves' ? '8' : '5'), len: half }); }
        else if (last && last.len >= 4 && last.p >= 8) last.tok = change ? 'A' : '5';
      } else if (fig === 'octaves') { [2, 6, 10, 14].forEach((p, i) => { if (everyBar || i % 2 === 1) set(p, '8'); }); }
      else if (fig === 'fifths') { set(4, '5'); set(12, '5'); if (change) set(14, 'A'); }
      else if (fig === 'walk') { set(10, '3'); set(12, '5'); set(14, change ? 'A' : '6'); }
      else if (fig === 'climb') { set(8, 'R'); set(10, '3'); set(12, '5'); set(14, change ? 'A' : '8'); }
      else if (fig === 'approach') { if (!set(14, change ? 'A' : '5')) set(12, change ? 'A' : '5'); set(6, '8'); }
    }
    // the end of a phrase leads into the next chord, even on a driving root figure (AC/DC style)
    if ((k % 4 === 3 || c.lastBar) && change && c.R.chance(C.phraseApproach * Math.max(0.35, amount))) {
      const tail = out.filter(t => t.p >= 12).sort((a, b) => b.p - a.p)[0];
      if (tail && tail.tok === 'R') tail.tok = 'A';
    }
    return out;
  }

  /**
   * Bass riffs in unison with the guitar (band profiles: bass spec.unison = { section: chance }): the bass
   * doubles the riff of the rhythm guitar an octave lower — its lowest note of every hit, same rhythm.
   * The guitar's riff is computed exactly as the guitar track computes it (same seed), so both play the
   * same figure. The idea (seed) decides per section type whether the bass doubles there.
   */
  function unisonBar(c, push, lo, hi) {
    const { ctx, spec, type } = c;
    if (!spec.unison || !spec.unison[type] || ctx.level !== 1 || !SDAW.legends) return false;
    if (!U().makeRand(((ctx.opts && ctx.opts.seed) >>> 0 || 1) ^ U().hash('unison|' + type)).chance(spec.unison[type])) return false;
    const gs = (ctx.style && ctx.style.tracks || []).find(t => t.id === (spec.unisonWith || 'rhythm'));
    if (!gs || (gs.in && gs.in[type] === 0)) return false;
    const gt = SDAW.store.song.tracks.find(t => t.styleTrack === gs.id);
    if (!gt) return false;
    const gctx = Object.assign({}, ctx, { track: gt, role: gs.role, seed: (((ctx.opts && ctx.opts.seed) >>> 0) || 1) ^ U().hash(gt.name + gs.role) });
    let notes = null;
    try { notes = SDAW.legends.rhythmBar(Object.assign({}, c, { ctx: gctx, spec: gs }), gt.play || gs.play || 'bandriff'); } catch (e) { notes = null; }
    if (!notes || !notes.length) return false;
    const low = {};
    notes.forEach(n => { if (!(n.tech && n.tech.harm) && (!low[n.start] || n.pitch < low[n.start].pitch)) low[n.start] = n; });
    const hits = Object.values(low).sort((a, b) => a.start - b.start);
    if (hits.length < 2) return false;
    hits.forEach(n => push(n.start, n.dur, U().fold(n.pitch - 12, lo, hi - 7), ctx.baseVel + (n.start === 0 ? 8 : n.start % 4 === 0 ? 3 : -2) + (n.tech && n.tech.pm ? -6 : 0)));
    return true;
  }

  /* ---------------------------------------------- harmony & guitars --- */
  const shapeCache = {};
  function shape(ch) {
    const key = ch.name;
    if (!shapeCache[key]) shapeCache[key] = SDAW.chordVoicing(ch.root, ch.intervals.slice(0, 4));
    return shapeCache[key];
  }
  function strings(ch) { const f = shape(ch), out = []; f.forEach((fr, s) => { if (fr >= 0) out.push({ s, f: fr, pitch: CONFIG.guitar.tuning[s] + fr }); }); return out; }
  function voicing(ctx, ch) {
    const [lo, hi] = ctx.range;
    const v = U().voiceLead(ctx.prevVoicing, U().voicings(ch, lo, hi, ctx.opts.complexity || 0.4), lo, hi);
    if (v) ctx.prevVoicing = v;
    return v || [60, 64, 67];
  }
  /** Rootless jazz voicing (3-7-9 / 7-3-13 family) near the previous one */
  function rootless(ctx, ch) {
    const t = ch.type, r = ch.root;
    const sets = t.includes('maj') ? [[4, 7, 11, 14], [11, 14, 16, 19]] : t === 'm7b5' ? [[3, 6, 10, 12], [10, 12, 15, 18]] : t === 'dim7' || t === 'dim' ? [[0, 3, 6, 9]]
      : t.startsWith('m') ? [[3, 7, 10, 14], [10, 14, 15, 19]] : (ch.intervals.includes(10) ? [[4, 9, 10, 14], [10, 14, 16, 21]] : [[4, 7, 9, 14], [9, 14, 16, 19]]);
    const cands = [];
    sets.forEach(set => { for (let base = 48; base < 60; base++) if (base % 12 === r) { const v = set.map(i => base + i); if (v[0] >= 50 && v[3] <= 76) cands.push(v); if (v[0] - 12 >= 50) cands.push(v.map(x => x - 12)); } });
    const v = U().voiceLead(ctx.prevVoicing, cands.length ? cands : [voicing(ctx, ch)], 50, 76);
    ctx.prevVoicing = v;
    return v;
  }
  const JAZZ_RHYTHMS = ['0:3 6:2', '2:2 10:3', '6:2 14:2:N', '0:2 8:2 14:2:N', '4:3 12:2', '0:3 10:2', '6:3 12:2'];

  function compBar(c) {
    const { ctx, spec, bar, R, type } = c;
    let play = c.play;
    const an = ctx.an, gtr = ctx.track.type === 'guitar';
    const out = [];
    const t0 = bar * BAR;
    const vel0 = ctx.baseVel - 8;
    const chAt = p => an.chordAt(t0 + p);
    const addKeys = (p, len, pitches, vel, tech) => pitches.forEach((pt, i) => out.push({ start: p, dur: Math.max(1, Math.min(len, 16 - p)), pitch: pt, vel: Math.round(Math.max(25, Math.min(120, vel - (i ? 5 : 0)))), tech: Object.assign({}, tech || {}) }));
    const addStr = (p, len, list, vel, tech) => list.forEach((x, i) => out.push({ start: p, dur: Math.max(1, Math.min(len, 16 - p)), pitch: x.pitch, string: x.s, fret: x.f, vel: Math.round(Math.max(25, Math.min(120, vel - i * 1.5))), tech: Object.assign({}, tech || {}) }));
    const durTo = (str, i) => { let j = i + 1; while (j < str.length && str[j] === '.') j++; return j - i; };
    const strOf = s => s && s.length >= 32 ? s.slice((c.k % 2) * 16, (c.k % 2) * 16 + 16) : (s || '');

    // final bar of the song: one long chord
    if (c.finalBar) {
      let ch = chAt(0);
      // Four voices are available: preserve the third and color tones by omitting the fifth.
      if (ctx.style.ending === 'jazz' && ch.intervals.length > 4) {
        ch = Object.assign({}, ch, { intervals: ch.intervals.slice(0, 2).concat(ch.intervals.filter(i => i > 7).slice(-2)) });
      }
      if (gtr) addStr(0, 16, strings(ch), vel0 + 6, { strum: 'down', ring: true });
      else addKeys(0, 16, voicing(ctx, ch), vel0 + 4);
      return out;
    }
    // A repeated two-bar guitar figure with a different last beat in the answer.
    // Keep the selected player's full mix on alternating lines, intros and turnarounds.
    if(gtr&&ctx.level===1&&spec.id==='rhythm'&&spec.mix&&(ctx.play||spec.play)==='mix'&&
       ctx.style?.sourceGenre==='Blues'&&['verse','solo'].includes(c.type)&&!c.lastBar){
      const patterns={
        chicago:[[0,2,0],[2,2,0],[4,2,1],[6,1,0],[8,3,0],[12,2,2],[14,2,1]],
        texasDrive:[[0,3,0],[3,1,1],[4,2,2],[6,2,1],[8,2,0],[10,1,0],[12,3,1]],
        jumpSwing:[[0,1,0],[2,1,1],[6,2,2],[8,1,0],[12,1,1],[14,1,0]],
        swamp:[[0,4,0],[6,2,2],[10,3,0],[14,2,1]],
        boogieFast:[[0,2,0],[2,2,1],[4,2,2],[6,2,1],[8,2,0],[10,2,0],[12,2,1],[14,2,0]],
        slowBurn:[[0,5,0],[6,2,1],[8,5,2],[14,2,1]],
        deltaStomp:[[0,3,0],[4,1,0],[6,2,2],[8,3,0],[12,2,1]],
        minorMidnight:[[0,4,0],[6,1,2],[8,4,0],[12,2,2]]
      };
      const figure=patterns[ctx.style.type];
      if(figure&&c.k%4<2){
        const tun=CONFIG.guitar.tuning;
        for(const [pos,len,step] of figure){
          const chord=chAt(pos),base=(chord.root-tun[0]+120)%12;
          const string=base>6?1:0,f=(chord.root-tun[string]+120)%12;
          const intervals=chord.intervals;
          const color=intervals.includes(6)?[6,3,9]:intervals.includes(3)?[7,3,10]:[7,9,10];
          const delta=color[c.k%2&&pos>=12?2-step:step]-5;
          const pair=[{s:string,f,pitch:tun[string]+f}];
          if(f+delta>=0)pair.push({s:string+1,f:f+delta,pitch:tun[string+1]+f+delta});
          addStr(pos,len,pair,vel0+(pos%4===0?6:-3),{pm:len<=2&&pos%4===0});
        }
        return out;
      }
    }
    // sparse level: long chords only
    if (ctx.level === 0.5) play = gtr ? 'strumSparse' : 'pad';

    switch (play) {
      case 'pad': {
        let p = 0;
        while (p < 16) { const ch = chAt(p); let q = p + 1; while (q < 16 && chAt(q).name === ch.name) q++; addKeys(p, q - p, voicing(ctx, ch), vel0 - (ctx.level === 0.5 ? 14 : 4)); p = q; }
        break;
      }
      case 'strumSparse': { [0, 8].forEach(p => { if (p === 8 && chAt(8).name === chAt(0).name) return; addStr(p, p ? 8 : (chAt(8).name === chAt(0).name ? 16 : 8), strings(chAt(p)), vel0 - 6, { strum: 'down', ring: true }); }); break; }
      case 'chords': {
        const toks = (pick(spec.p && spec.p.chords, type) || pick(DEF.chords, type)).split(/\s+/).filter(Boolean).map(t => t.split(':'));
        toks.forEach(([ps, ls, n]) => {
          const p = +ps, len = +ls;
          const ch = n === 'N' ? an.chordAt((bar + 1) * BAR) : chAt(p);
          const segs = (!n && p < 8 && p + len > 8 && chAt(8).name !== ch.name) ? [[p, 8 - p, ch], [8, p + len - 8, chAt(8)]] : [[p, len, ch]];
          segs.forEach(([sp, sl, sc]) => {
            const v = vel0 + an.rhythm.accent[sp % 16] * 8 + R.range(-3, 3);
            if (gtr) addStr(sp, sl, strings(sc).filter(x => x.s >= 2), v, sl <= 1 ? { stacc: true } : {});
            else addKeys(sp, sl, voicing(ctx, sc), v, sl <= 1 ? { stacc: true } : {});
          });
        });
        break;
      }
      case 'arp': {
        const str = strOf(pick(spec.p && spec.p.arp, type) || pick(DEF.arp, type));
        for (let i = 0; i < 16; i++) {
          const ch = str[i]; if (!ch || ch === '.') continue;
          const d = parseInt(ch, 10); if (isNaN(d)) continue;
          const chord = chAt(i), len = durTo(str, i);
          if (gtr) { const list = strings(chord); const x = list[d % list.length]; if (x) addStr(i, Math.max(len, 2), [x], vel0 - 4 + (i % 4 === 0 ? 6 : 0), { ring: true }); }
          else {
            const v = voicing(ctx, chord);
            const bass = nearPc(chord.root, 48, 43, 54);
            const list = [bass].concat(v.filter(p => p > bass));
            addKeys(i, Math.min(Math.max(len, 2), 6), [list[d % list.length]], vel0 - 4 + (i % 4 === 0 ? 6 : 0));
          }
        }
        break;
      }
      case 'montuno': case 'montuno-light': {
        /* Salsa montuno played like a real pianist: BLOCKS in octaves
         *   A = octave on a chord tone with one chord tone inside   (e.g. E·G·E)
         *   B = the same block one chord tone higher                 (e.g. G·C·G)
         *   N = block A of the NEXT chord, anticipated (locks with the tumbao bass)
         * The top line only moves between two neighbouring chord tones, so it
         * sounds like one sung line, not an arpeggio.                                 */
        const str = strOf(pick(spec.p && spec.p[play], type) || DEF[play].verse);
        for (let i = 0; i < 16; i++) {
          const ch = str[i]; if (!ch || ch === '.') continue;
          const chord = ch === 'N' ? an.chordAt((bar + 1) * BAR) : chAt(i);
          const pcs = chord.intervals.slice(0, 3).map(x => (chord.root + x) % 12);   // triad: clearer, less heavy
          // top note of block A: the chord tone nearest to the previous top (smooth line)
          const ref = ctx.montunoTop || 74;
          let top = null;
          for (let p = 69; p <= 79; p++) if (pcs.includes(p % 12) && (top === null || Math.abs(p - ref) < Math.abs(top - ref))) top = p;
          if (ch === 'B') { let up = top + 1; while (!pcs.includes(up % 12)) up++; top = up > 81 ? top : up; }
          else ctx.montunoTop = top;
          let inner = top - 1; while (!pcs.includes(((inner % 12) + 12) % 12) || top - inner < 3) inner--;
          const len = Math.min(durTo(str, i), 2);
          const vel = vel0 - 10 + (ch === 'N' ? 6 : 0) + (i % 4 === 0 ? 3 : 0) + R.range(-3, 3);
          addKeys(i, len, [top - 12, inner, top], vel, len <= 1 ? { stacc: true } : {});
        }
        break;
      }
      case 'jazz': {
        const rh = R.pick(JAZZ_RHYTHMS);
        rh.split(' ').forEach(t => { const [ps, ls, n] = t.split(':'); const p = +ps; const chord = n === 'N' ? an.chordAt((bar + 1) * BAR) : chAt(p); addKeys(p, +ls, rootless(ctx, chord), vel0 - 2 + R.range(-6, 6)); });
        break;
      }
      case 'strum': case 'boomchick': {
        const str = strOf(pick(spec.p && spec.p[play], type) || pick(DEF[play], type));
        for (let i = 0; i < 16; i++) {
          const ch = str[i]; if (!ch || ch === '.') continue;
          const list = strings(chAt(i)), len = durTo(str, i);
          if (ch === 'D') addStr(i, len, list, vel0 + (i % 4 === 0 ? 6 : 0), { strum: 'down' });
          else if (ch === 'U') addStr(i, len, list.filter(x => x.s >= 2), vel0 - 10, { strum: 'up' });
          else if (ch === 'd' || ch === 'u' || ch === 'x') addStr(i, 1, list, vel0 - 30, { strum: ch === 'u' ? 'up' : 'down', mute: true });
          else if (ch === 'B') addStr(i, len, list.slice(0, 1), vel0 + 4, {});
          else if (ch === 'b') addStr(i, len, list.slice(1, 2), vel0 + 2, {});
        }
        break;
      }
      case 'power': {
        const str = strOf(pick(spec.p && spec.p.power, type) || pick(DEF.power, type));
        for (let i = 0; i < 16; i++) {
          const ch = str[i]; if (!ch || ch === '.') continue;
          const root = chAt(i).root, tun = CONFIG.guitar.tuning;
          let s = 0, f = ((root - tun[0]) % 12 + 12) % 12;
          if (f > 7) { s = 1; f = ((root - tun[1]) % 12 + 12) % 12; }
          const list = [{ s, f, pitch: tun[s] + f }, { s: s + 1, f: f + 2, pitch: tun[s + 1] + f + 2 }, { s: s + 2, f: f + 2, pitch: tun[s + 2] + f + 2 }];
          const len = durTo(str, i);
          if (ch === 'P') addStr(i, Math.min(len, 2), list.slice(0, 2), vel0 + 2, { pm: true });
          else addStr(i, len, list, vel0 + (ch === 'O' ? 14 : 4), {});
        }
        break;
      }
      case 'funk': {
        const str = strOf(pick(spec.p && spec.p.funk, type) || DEF.funk.verse);
        for (let i = 0; i < 16; i++) {
          const ch = str[i]; if (!ch || ch === '.') continue;
          const list = strings(chAt(i)).filter(x => x.s >= 2);
          if (ch === 'X') addStr(i, 1, list, vel0 + 10, { stacc: true, strum: i % 2 ? 'up' : 'down' });
          else addStr(i, 1, list, vel0 - 30, { mute: true, strum: i % 2 ? 'up' : 'down' });
        }
        break;
      }
      case 'bossa': {
        const str = strOf(pick(spec.p && spec.p.bossa, type) || DEF.bossa.verse);
        for (let i = 0; i < 16; i++) {
          const ch = str[i]; if (!ch || ch === '.') continue;
          const list = strings(chAt(i)), len = Math.min(durTo(str, i), 3);
          const bass = i < 8 ? list[0] : (list[1] || list[0]);
          if (ch === 'B' || ch === 'X') addStr(i, i < 8 ? 6 : 6, [bass], vel0 + 2, {});
          if (ch === 'C' || ch === 'X') addStr(i, len, list.slice(-4).filter(x => x !== bass), vel0 - 4, {});
        }
        break;
      }
      case 'shuffle': {
        for (let q = 0; q < 4; q++) {
          const root = chAt(q * 4).root, tun = CONFIG.guitar.tuning;
          let s = 0, f = ((root - tun[0]) % 12 + 12) % 12;
          if (f > 7) { s = 1; f = ((root - tun[1]) % 12 + 12) % 12; }
          const chord=chAt(q*4);
          const up = chord.intervals.includes(6)?1:q%2&&!chord.intervals.includes(3)?4:2;
          const pair = [{ s, f, pitch: tun[s] + f }, { s: s + 1, f: f + up, pitch: tun[s + 1] + f + up }];
          [0, 2].forEach(o => addStr(q * 4 + o, 2, pair, vel0 + (o ? -6 : 4), { pm: true }));
        }
        break;
      }
      default: {
        // riffs and rhythm styles of the great guitarists (legends.js)
        const lg = SDAW.legends && SDAW.legends.RHYTHMS[play] ? SDAW.legends.rhythmBar(c, play) : null;
        if (lg) return lg;
        addKeys(0, 16, voicing(ctx, chAt(0)), vel0);
      }
    }
    return out;
  }

  /* ======================================================= FULL SONG == */

  /** Default options of a genre (used by the welcome screen and the panel) */
  /** A new idea: a random seed (1 … 999 999). The seed is saved in the song (song.gen) */
  SG.newSeed = function () {
    try { const a = new Uint32Array(1); crypto.getRandomValues(a); return 1 + (a[0] % 999999); } catch (e) { return 1 + Math.floor(Math.random() * 999999); }
  };
  /**
   * Default options of a genre. Every call brings a NEW seed (a new composition);
   * pass `seed` to rebuild a known one. The welcome screen also varies the key and
   * the tempo inside the genre (SG.variedDefaults) so quick songs do not all sound alike.
   */
  /* ---- styles with song types (band profiles, bands.js) ----
   * style.types = { id: { n, w (weight), set: { tempo, mode, structures, vocal… }, tracks: { trackId: overrides } } }
   * A progression tagged P(..., t) belongs only to those types. opts.songType = a type id, or 'auto' (the idea picks). */
  SG.typeOf = function (st, opts) {
    if (!st || !st.types) return null;
    const ids = Object.keys(st.types).filter(id=>!st.jazzMenu||!id.startsWith("classic"));
    if (opts && opts.songType && st.types[opts.songType]) return opts.songType;
    return U().makeRand(U().hash('songtype|' + (((opts && opts.seed) >>> 0) || 1))).weighted(ids.map(id => [id, st.types[id].w || 1]));
  };
  SG.typedStyle = function (st, id) {
    const t = st.types && st.types[id]; if (!t) return st;
    const tracks = st.tracks.map(tr => t.tracks && t.tracks[tr.id] ? Object.assign({}, tr, t.tracks[tr.id]) : tr);
    const progs = st.progs.filter(p => !p.t || p.t.split(' ').includes(id));
    return Object.assign({}, st, t.set || {}, { tracks, progs, type: id, typeName: t.n, sourceGenre:Object.keys(SDAW.STYLES).find(k=>SDAW.STYLES[k]===st) });
  };
  /** The style a song is built with: the genre (or band), its song type, and the reference artist */
  SG.styleOf = function (opts) {
    let st = SDAW.STYLES[opts.genre] || SDAW.STYLES.Pop;
    if (st.types) st = SG.typedStyle(st, SG.typeOf(st, opts));
    if(st.jazz)st=SDAW.jazzStudio.decorate(st);
    if(SDAW.soneo.enabled(opts))st={...st,structures:SDAW.soneo.structures};
    if(opts.genre==='Salsa'&&SDAW.salsaBand.enabled(opts))st=SDAW.salsaBand.style(st,opts);
    const reference = opts.ref || st.reference;
    if (reference && (!st.band || st.reference)) st = SG.applyRef(st, reference, opts.mode, opts.seed || 1);
    return st;
  };
  /** guitarists who made instrumental records: their styles start without a singer */
  SG.INSTRUMENTAL_HEROES = ['malmsteen', 'satriani', 'vai'];
  /** the lead plan of an instrumental: the guitar sings the themes, riffs before the chorus, solos in the solo */
  SG.INSTRUMENTAL_PLAN = { intro: 'melody', verse: 'melody', pre: 'riff', chorus: 'melody', bridge: 'melody', solo: 'solo', outro: 'melody' };
  // Vocal defaults and instrumental styles apply to the NEW song
  // generator. Existing projects and independently edited tracks retain their parts.
  SG.VOCAL_DEFAULTS = {singByDefault:true,realisticSinger:'m26',lyricsId:'auto'};
  // 0.1.62 · Ballad and Romantic Soul Ballad start as a DUET: Soul Singer (B01, male) leads,
  // Power Singer (W01, female) is the second voice, and the form is Extended. Every value can be
  // changed in the Create Song dialog (Style → Vocals, Singer step, Song & form → Form).
  SG.BALLAD_DEFAULTS = {genres:['Ballad','Romantic Soul Ballad'],lead:'soul01',second:'power01c',structure:'Extended'};
  /** puts the ballad defaults on a NEW preset of a ballad genre (other genres are returned unchanged) */
  function balladDefaults(o) {
    const B=SG.BALLAD_DEFAULTS;
    if(!o||!B||!B.genres.includes(o.genre))return o;
    Object.assign(o,{vocals:'singer',balladDuet:true,realisticSinger:B.lead,duetSinger:B.second});
    o.melody={...o.melody,fast:true};
    delete o.autoSinger;
    if(o.vocals==='singer'&&SDAW.vozViva?.singer)o.voice=SDAW.vozViva.singer(B.lead).mode;
    if(SG.styleOf(o).structures?.[B.structure])o.structure=B.structure;
    return o;
  }
  SG.balladDefaults = balladDefaults;
  const boleroVoices=['pablo08','jose08','tropical04','tropical06','profunda02','sonero10'];
  const spanishInstrumentals=new Set(['Merengue','Bachata','Reggaeton','Cumbia']);
  const balladVoices=['soul01','diva01j','power01c'],rockVoices=['m26','arena04f'];
  // The rock range planner also serves blues and pop performers. Select only
  // the rock arrangements rather than every style that happens to use it.
  const rockBands=new Set([
    'gnr','bonjovi','vanhalen','queen','boston','thinlizzy','beatles','zztop','ozzy','clapton','berry',
    'malmsteen','satriani','vai','santana','extreme','paulgilbert','ironmaiden','ericjohnson',
    'ledzeppelin','metallica','eagles','journey','acdc','defleppard','toto','police','hendrix',
    'knopfler','gilmour','moore','beck','rhoads','blackmore','petrucci','zakk'
  ]);
  function singersFor(g,lang) {
    if(lang==='es-419')return g==='Bolero'?boleroVoices:null;
    if(spanishInstrumentals.has(g))return null;
    if(g==='Ballad'||g==='Romantic Soul Ballad')return balladVoices;
    if(['Rock','Metal','Latin Rock'].includes(g)||rockBands.has(SDAW.STYLES[g]?.band))return rockVoices;
    return null;
  }
  function defaultSinger(g,lang) {
    const pair=singersFor(g,lang);
    if(pair){
      const available=pair.filter(id=>SDAW.d26?.hasSinger(id));
      if(available.length>=2)return 'auto';
      if(available.length===1)return available[0];
    }
    if(lang==='es-419')return 'latino06';
    if(g==='Blues'&&SDAW.d26?.hasSinger('blues02c'))return 'blues02c';
    return g==='Blues'&&SDAW.d26?.hasSinger('soul01')?'soul01':SG.VOCAL_DEFAULTS.realisticSinger;
  }
  function singerForIdea(o) {
    const id=o.realisticSinger;
    if(id!=='auto'&&SDAW.CONFIG_VV?.voices.some(v=>v.id===id))return id;
    if(o.balladDuet&&SDAW.balladDuet.supports(o.genre))return SDAW.balladDuet.female(o);
    const fallback=defaultSinger(o.genre,o.lyricLanguage);
    if(fallback!=='auto')return fallback;
    // Use an independent draw. Opening the panel and regenerating the same
    // idea must not change the voice, chord progression or arrangement.
    return U().makeRand(U().hash('lead singer|'+o.genre+'|'+(o.seed||1))).pick(singersFor(o.genre,o.lyricLanguage).filter(id=>SDAW.d26?.hasSinger(id)));
  }
  function withVocalDefaults(o) {
    if(!o)return o;
    const D=SG.VOCAL_DEFAULTS;
    if(spanishInstrumentals.has(o.genre)){
      o.vocals='instrumental';o.choir='none';o.voice='auto';
      delete o.realisticSinger;delete o.autoSinger;delete o.lyricsId;
      return o;
    }
    if(SDAW.latin){
      if(o.genre==='Bolero'||o.genre==='Salsa')o.lyricLanguage??='es-419';
      SDAW.latin.change(o,SDAW.latin.language(o),false);
    }
    if(o.realisticSinger==='off')o.lyricsId='off';
    if(!SDAW.CONFIG_VV?.voices.some(v=>v.id===o.realisticSinger))o.realisticSinger=defaultSinger(o.genre,o.lyricLanguage);
    if(o.lyricsId===undefined)o.lyricsId=D.lyricsId;
    if(o.vocalArc===undefined)o.vocalArc='natural';
    if(o.vocals==='singer')o.voice=SDAW.vozViva.singer(singerForIdea(o)).mode;
    return o;
  }
  function resolveSinger(opts) {
    const o=withVocalDefaults({...opts});
    if(o.realisticSinger==='auto'){
      o.realisticSinger=singerForIdea(o);
      o.autoSinger=true;
    }
    return o;
  }
  SG.withVocalDefaults = withVocalDefaults;
  SG.defaults = function (genre, seed, songType) {
    seed = seed || SG.newSeed();
    const base = SDAW.STYLES[genre] || SDAW.STYLES.Pop;
    const st = base.types ? SG.typedStyle(base, SG.typeOf(base, { seed, songType })) : base;
    if(st.jazz)return SDAW.jazzStudio.defaults(genre,seed,songType,st);
    if (st.band) {
      const mode = st.mode || 'major', tracks = {};
      st.tracks.forEach(t => { tracks[t.id] = { on: t.on !== false, inst: t.inst, play: t.play || null, fx: t.fx || 'Room' }; });
      const lead = st.tracks.find(t => t.lead) || {};
      // instrumental guitarists (Malmsteen, Satriani, Vai): no singer by default — the lead guitar plays the
      // melody of every section (a singer can still be chosen in the panel)
      const instrumental = SG.INSTRUMENTAL_HEROES.includes(st.melody?.heroes?.[0]);
      return withVocalDefaults({ genre, songType: songType && base.types && base.types[songType] ? songType : 'auto', key: SDAW.noteIndex(st.key[mode]), mode, tempo: st.tempo[2], structure: 'Standard', complexity: 1, density: 1, seed, progs: {}, tracks,
        vocals: st.vocal && !instrumental ? 'singer' : 'instrumental', voice: (st.vocal && st.vocal.gender) || 'auto',
        choir: instrumental ? 'none' : st.vocal && st.vocal.voices !== undefined ? (st.vocal.voices ? String(st.vocal.voices) : 'none') : 'auto',
        leadPlan: Object.assign({}, instrumental ? SG.INSTRUMENTAL_PLAN : st.leadPlan || {}),
        melody: Object.assign({ complex: false, fast: st.band==='satriani', triplets: st.band==='satriani', modes: false, slides: false, harmonics: false, bends: false, vibrato: true, hero: st.melody?.heroes?.[0] || 'auto' }, lead.mel || {}) });
    }
    const mode = st.mode || 'major';
    const tracks = {};
    st.tracks.forEach(t => { tracks[t.id] = { on: t.on !== false, inst: t.inst, play: t.play || null, fx: t.fx || 'Room' }; });
    const lead = st.tracks.find(t => t.lead) || {};
    const options = { genre, songType: st.type || 'auto', key: SDAW.noteIndex(st.key[mode]), mode, tempo: st.tempo[2], structure: 'Standard', complexity: 1, density: 1, seed, progs: {}, tracks,
      vocals: SG.VOCAL_DEFAULTS.singByDefault && !st.jazzMenu && !st.classical && SDAW.vocals && SDAW.vocals.supports(genre) ? 'singer' : 'instrumental', voice: 'auto', choir: 'auto', leadPlan: {},
      melody: Object.assign({ complex: false, fast: SG.BALLAD_DEFAULTS.genres.includes(genre), triplets: false, modes: false, slides: false, harmonics: false, bends: false, vibrato: true, hero: 'auto' }, lead.mel || {}) };
    withVocalDefaults(options);
    const engine = SG.chamberEngine(st);
    return engine ? engine.prepare(options, st, true) : options;
  };


  // Editable starting points built from the existing band arrangements and lead vocabulary.
  const ARTIST_START = {
    malmsteen: ['Metal', 168, 1, 1, 'showcase'],
    satriani: ['Rock', 132, .9, .85, 'showcase'],
    vai: ['Rock', 128, 1, .9, 'showcase'],
    santana: ['Latin Rock', 118, .75, .65, 'hot'],
    vanhalen: ['Rock', 138, 1, .9, 'riffverse'],
    srv: ['Blues', 126, .85, .8, 'hot'],
    bbking: ['Blues', 82, .35, .3, 'song'],
    albert: ['Blues', 88, .45, .35, 'song'],
    gilmour: ['Rock', 76, .45, .3, 'song'],
    moore: ['Blues', 82, .7, .55, 'hot'],
    joepass: ['Jazz', 150, 1, 1, 'showcase']
  };
  SG.artistPreset = function (current, id) {
    const jazzChoice=SDAW.jazzStudio?.chooseHero(current,id);
    if(jazzChoice)return jazzChoice;
    if(id==='satriani')return {...SG.variedDefaults('Joe Satriani',current.seed),extras:[],ending:'auto'};
    const h = SDAW.legends?.HEROES[id];
    if (!h) {
      const plain = SDAW.deepCopy(current);
      plain.melody.hero = id;
      return plain;
    }
    const data = SDAW.styleData?.artists[h.data];
    const setting = ARTIST_START[id];
    const band = Object.keys(SDAW.STYLES).find(g => SDAW.STYLES[g].band && SDAW.STYLES[g].melody?.heroes?.includes(id));
    const genre = band || (h.chordScale ? 'Jazz' : setting?.[0]) || data?.genres?.[0] || current.genre;
    const base = SDAW.STYLES[genre] || SDAW.STYLES.Rock;
    const firstType = base.types && Object.keys(base.types)[0];
    const o = SG.defaults(SDAW.STYLES[genre] ? genre : 'Rock', current.seed, firstType);
    const gestures = JSON.stringify([h.sig, h.peak, h.fill]);
    const sparse = !!h.sparse;
    const activity = Math.max(.25, Math.min(1, (data?.lead?.notesPerBar || (sparse ? 7 : 17)) / 24));
    o.complexity = setting?.[2] ?? Math.round(Math.min(1, activity + (h.legato || 0) * .2) * 100) / 100;
    o.density = setting?.[3] ?? Math.round(activity * 100) / 100;
    o.tempo = setting?.[1] ?? data?.tempo?.[2] ?? o.tempo;
    o.melody = {
      hero: id, complex: o.complexity >= .65, fast: !sparse,
      triplets: h.chordScale || /t8|trip|bop|dsb/.test(gestures),
      modes: !!h.chordScale || /lydian|mixo|dorian|harmMinor/.test(JSON.stringify([h.scale, h.run])),
      slides: h.slide > 0, harmonics: /harm|pinch|dive/.test(gestures),
      bends: !h.chordScale && h.bend > 0, vibrato: !!h.vib
    };
    if (['malmsteen', 'satriani', 'vai'].includes(id)) Object.assign(o.melody, { fast: true, modes: true, harmonics: true });
    const instrumental = ['malmsteen', 'satriani', 'vai', 'santana'].includes(id) || h.chordScale;
    if (instrumental) { o.vocals = 'instrumental'; o.choir = 'none'; }
    if (id === 'joepass') Object.assign(o.melody, { triplets: true, slides: true, harmonics: true, modes: true });
    o.leadPlan = Object.assign({}, SG.LEAD_PRESETS[setting?.[4] || (instrumental ? 'showcase' : 'song')].plan);
    o.extras = [];
    o.ending = 'auto';
    return o;
  };
  SG.genrePreset = function (genre, seed, type) { return SG.startDefaults(balladDefaults(genrePresetOf(genre, seed, type))); };
  function genrePresetOf(genre, seed, type) {
    if (SDAW.jazzStudio?.isJazz(genre)) return Object.assign(SG.defaults(genre,seed,type),{extras:[],ending:'auto'});
    if(genre==='Joe Satriani'||genre==='Bolero'||genre==='Salsa')return {...SG.variedDefaults(genre,seed,type),extras:[],ending:'auto'};
    const base = SDAW.STYLES[genre];
    if(base.balladFamily && (!type||type==='auto')){
      const v=SG.variedDefaults(genre,seed);
      return {...v,songType:'auto',extras:[],ending:'auto'};
    }
    const o = SG.defaults(genre, seed, type || (base.types && Object.keys(base.types)[0]));
    const hero = o.melody.hero;
    if (base.band && base.reference) return Object.assign(o, { extras: [], ending: 'auto' });
    if (base.band || genre === 'Jazz') {
      const artist = SG.artistPreset(o, hero);
      // Keep the selected band and its arrangement, even when several bands share a guitarist.
      artist.genre = o.genre; artist.songType = o.songType;
      artist.key = o.key; artist.mode = o.mode; artist.tracks = o.tracks;
      if (!type) return artist;
      // An explicitly chosen ballad or other song type supplies its own arrangement.
      artist.tempo = o.tempo; artist.mode = o.mode; artist.key = o.key;
      artist.songType = o.songType; artist.tracks = o.tracks;
      artist.leadPlan = o.leadPlan; artist.vocals = o.vocals; artist.choir = o.choir;
      return artist;
    }
    o.extras = []; o.ending = 'auto';
    return o;
  }

  /**
   * Defaults with a key and a tempo chosen by the seed, inside what suits the genre:
   * the key moves by a 4th, 5th or whole tone from the genre's usual key (guitar-friendly
   * keys stay guitar-friendly), the tempo stays inside the tempo range of the genre.
   */
  /** the start options of the welcome style (CONFIG.ui.welcomeDefault) applied to a preset of that style */
  SG.startDefaults = function (o) {
    const W = CONFIG.ui.welcomeDefault;
    if (!W || !o || o.genre !== W.style || !W.options) return o;
    const x = W.options;
    if (x.leadPlan && SG.LEAD_PRESETS[x.leadPlan]) o.leadPlan = Object.assign({}, SG.LEAD_PRESETS[x.leadPlan].plan);
    if (x.melody) o.melody = Object.assign({}, o.melody, x.melody);
    if (x.vocals) o.vocals = x.vocals;
    // the intro changes with the idea (seed), mostly a riff (weights in CONFIG.ui.welcomeDefault.options.intro)
    if (x.intro) {
      const r = U().makeRand(U().hash('intro|' + (o.seed || 1))).next();
      const total = Object.values(x.intro).reduce((a, b) => a + b, 0) || 1;
      let acc = 0;
      const pick = Object.keys(x.intro).find(k => (acc += x.intro[k] / total) > r) || Object.keys(x.intro)[0];
      o.leadPlan = Object.assign({}, o.leadPlan, { intro: pick });
    }
    return o;
  };

  SG.variedDefaults = function (genre, seed, songType) {
    const o = SG.defaults(genre, seed, songType), st = SG.styleOf(o);
    if(st.jazz)return o;
    const R = U().makeRand(o.seed ^ 0x6B3D);
    if (st.bolero&&!st.ref) o.mode=U().makeRand(U().hash('bolero|'+o.seed)).next()<.43?'major':'minor';
    if (st.band) {
      const R = U().makeRand(U().hash('bandkey|' + o.seed));
      // a band: one of ITS keys and modes (st.keys = { major: [...], minor: [...] }, st.minor = share of minor songs)
      if (st.minor !== undefined) o.mode = R.next() < st.minor ? 'minor' : 'major';
      const ks = st.keys && st.keys[o.mode];
      o.key = SDAW.noteIndex(ks && ks.length ? R.pick(ks) : st.key[o.mode]);
      const [lo, hi, mid] = st.tempo;
      o.tempo = Math.round(Math.max(lo, Math.min(hi, mid + (R.next() * 2 - 1) * Math.min(mid - lo, hi - mid))));
      return o;
    }
    const guitarGenre = st.tracks.some(t => t.lead && /Guitar|Requinto/i.test(t.inst));
    const offs = guitarGenre ? [0, 0, 5, -5, 7, -2] : [0, 0, 5, -5, 7, 2, -2, 3];
    o.key = ((o.key + R.pick(offs)) % 12 + 12) % 12;
    if(genre==='Salsa'){
      o.mode=SDAW.salsaBand.mode(o.seed);
      o.key=SDAW.salsaBand.key(o.seed,o.mode);
      if(o.vocals==='singer'&&o.tracks.lead)o.tracks.lead.on=SDAW.salsaBand.flute(o.seed);
    }
    const [lo, hi, mid] = st.tempo;
    o.tempo = Math.round(Math.max(lo, Math.min(hi, mid + (R.next() * 2 - 1) * Math.min(mid - lo, hi - mid, mid * 0.08))));
    // an engine with its own idea pools (Symphonic: key, mode, tempo and form per character)
    const engine = SG.chamberEngine(st);
    if (engine?.varyDefaults) engine.varyDefaults(o, st);
    return o;
  };

  /** Parse "Intro:4 Verse:8 Coro (Montuno):16" */
  SG.parseStructure = function (str) {
    const out = []; let bar = 0; const re = /([^:]+?):(\d+)/g; let m;
    while ((m = re.exec(str))) { const name = m[1].trim(), len = +m[2]; out.push({ name, length: len, start: bar, type: SDAW.autogen.sectionType(name) }); bar += len; }
    return out;
  };

  /* ======================================================= ENDINGS == */
  /**
   * Jazz endings: the last bars of the song (one entry = one bar, "a-b" = two chords in the bar).
   * The last bar is the big final chord (held: drums, bass and piano play one long hit there).
   * The classic endings of the standards: tritone walk-down, bVI–bII–I, the "flat-five" chromatic
   * descent, the Lady Bird turnaround (bIII–bVI–bII), the 3× "tag" of the last ii–V, the backdoor
   * (iv–bVII), landing on a 6/9, a maj9, a maj13 or a maj7(#11) instead of a plain major 7th.
   */
  SG.JAZZ_ENDINGS = {
    major: [
      { id: 'walkdown', n: 'Tritone walk-down → 6/9', bars: ['iii7-biii7', 'ii7-bII7', 'I69'] },
      { id: 'b6b2', n: 'bVI – bII – I maj7(#11)', bars: ['ii7', 'V7b9', 'bVImaj7-bIImaj7', 'Imaj7#11'] },
      { id: 'flat5', n: 'Flat-five chromatic descent → maj9', bars: ['#ivø-ivm7', 'iii7-biiio7', 'ii7-V7b9', 'Imaj9'] },
      { id: 'ladybird', n: 'Lady Bird (bIII – bVI – bII) → maj9', bars: ['Imaj7-bIIImaj7', 'bVImaj7-bIImaj7', 'Imaj9'] },
      { id: 'tag', n: 'Tag ending (last ii–V three times) → 6/9', bars: ['iii7-VI7', 'ii7-V7', 'iii7-VI7', 'ii7-V7', 'iii7-VI7', 'ii7-bII7', 'I69'] },
      { id: 'backdoor', n: 'Backdoor (iv – bVII) → maj13', bars: ['IVmaj7', 'ivm7-bVII7', 'Imaj13'] }
    ],
    minor: [
      { id: 'mii', n: 'Minor ii – V → m6/9', bars: ['iiø', 'V7b9', 'im69'] },
      { id: 'mb6b2', n: 'bVI – bII – i(maj7)', bars: ['bVImaj7', 'bIImaj7', 'iiø-V7#9', 'imMaj7'] },
      { id: 'mline', n: 'Line cliché → m6/9', bars: ['im7-imMaj7', 'im7-im6', 'iiø-V7b9', 'im69'] },
      { id: 'mtag', n: 'Minor tag (ii–V three times) → m9', bars: ['iiø-V7b9', 'im7-im7', 'iiø-V7b9', 'iiø-bII7', 'im9'] }
    ]
  };
  /** the ending of a song: null = the normal outro (its last chord on the tonic) */
  SG.endingFor = function (opts, st) {
    const want = opts.ending || 'auto';
    if (want === 'tonic' || (want === 'auto' && st.ending !== 'jazz')) return null;
    const list = SG.JAZZ_ENDINGS[opts.mode === 'minor' ? 'minor' : 'major'];
    return list.find(e => e.id === want) || U().makeRand(((opts.seed >>> 0) || 1) ^ U().hash('jazzend|' + opts.genre)).pick(list);
  };

  /* ============================================= EXTRA INSTRUMENTS == */
  /** what can be added to any band (Full Song panel → "＋ Add instrument") */
  SG.EXTRA_KINDS = {
    counter: { n: 'Counter-melody (answers the lead)', role: 'counter', list: 'lead', in: { intro: 0.5, solo: 0 } },
    second: { n: '2nd voice of the lead (3rds / 6ths)', role: 'horn2', list: 'lead', play: 'harmony', needsLead: true, in: { intro: 0, solo: 0 } },
    riffs: { n: 'Horn riffs (2-bar figures)', role: 'horns', list: 'lead', play: 'riffs', in: { intro: 0.5, verse: 0.5 } },
    chords: { n: 'Chords (rhythm)', role: 'harmony', list: 'keys', play: 'chords' },
    pad: { n: 'Pad (sustained chords)', role: 'harmony', list: 'pad', play: 'pad' },
    arp: { n: 'Arpeggio', role: 'arp', list: 'keys' },
    strum: { n: 'Strummed guitar', role: 'strum', list: 'guitar', play: 'strum' }
  };
  /** every Latin / auxiliary percussion of the library (Güiro, Congas, Bongó, Maracas, Claves, Güira, Tambora…) */
  SG.percussionList = function () {
    const out = [], seen = new Set();
    Object.keys(SDAW.STYLES).forEach(g => SDAW.STYLES[g].tracks.forEach(t => {
      if (t.role !== 'drums' || /^set/.test(t.kit || '') || seen.has(t.inst)) return;
      seen.add(t.inst);
      out.push({ id: 'perc:' + g + ':' + t.id, n: t.name + ' (' + g + ' pattern)', inst: t.inst });
    }));
    return out;
  };
  /** an extra instrument of the panel → a band spec (the same format as the tracks of styles.js) */
  SG.extraSpec = function (x, st, n) {
    if (/^perc:/.test(x.kind)) {
      const parts = x.kind.split(':'), src = SDAW.STYLES[parts[1]] && SDAW.STYLES[parts[1]].tracks.find(t => t.id === parts[2]);
      return src ? Object.assign(SDAW.deepCopy(src), { id: x.id, on: true, extra: true }) : null;
    }
    const K = SG.EXTRA_KINDS[x.kind]; if (!K) return null;
    const lead = st.tracks.find(t => t.lead);
    if (K.needsLead && !lead) return null;
    const sp = { id: x.id, name: x.inst + ' (' + K.n.replace(/ \(.*\)/, '').toLowerCase() + ')', role: K.role, inst: x.inst, on: true, vol: 0.55, pan: n % 2 ? -0.35 : 0.35, fx: 'Room', extra: true };
    if (K.play) sp.play = K.play;
    if (K.in) sp.in = Object.assign({}, K.in);
    if (K.role === 'horn2') sp.leadOf = lead.id;
    return sp;
  };

  /* ===================================================== LEAD PLAN == */
  /** what the lead plays in each section ("auto" everywhere = the genre's normal way: theme + solo) */
  SG.LEAD_MODES = [['auto', 'Auto (the genre decides)'], ['melody', 'Melody — a singable theme'], ['solo', 'Solo — fast runs, licks, riffs'], ['riff', 'Riff — a repeated phrase / lick'], ['fills', 'Answers — short fills'], ['rest', 'Silent']];
  SG.LEAD_SECTIONS = [['intro', 'Intro'], ['verse', 'Verses'], ['pre', 'Pre-chorus'], ['chorus', 'Chorus'], ['bridge', 'Bridge'], ['solo', 'Solo'], ['outro', 'Outro']];
  SG.LEAD_PRESETS = {
    song: { n: 'Song: melody, solo only in the solo (default)', plan: {} },
    showcase: { n: 'Instrumental showcase: solo dynamics after the intro', plan: { intro: 'melody', verse: 'solo', pre: 'solo', chorus: 'solo', bridge: 'solo', solo: 'solo', outro: 'melody' } },
    riffverse: { n: 'Riffs in the verses, melody in the chorus', plan: { verse: 'riff', pre: 'riff', chorus: 'melody', bridge: 'melody', solo: 'solo' } },
    hot: { n: 'Melody in the verses, licks in the chorus', plan: { verse: 'melody', pre: 'riff', chorus: 'solo', bridge: 'riff', solo: 'solo' } }
  };
  SG.planActive = plan => !!plan && Object.keys(plan).some(k => plan[k] && plan[k] !== 'auto');

  /* ======================================================= VOCALS == */
  /**
   * The vocal plan of a song (null = instrumental). Decided from the options and
   * the seed, so every new idea can bring another voice, choir and arrangement:
   *   { gender, choirMode, voices, singer: spec, choir: [specs] }
   */
  SG.MALE_LEAN = { Rock: 0.7, Blues: 0.75, Bolero: 0.65, Salsa: 0.7, Merengue: 0.65, Bachata: 0.75, Reggaeton: 0.8, Cumbia: 0.6, Country: 0.6, Reggae: 0.7, Funk: 0.55 };
  SG.vocalPlan = function (opts) {
    const V = SDAW.vocals;
    if (opts.vocals !== 'singer' || !V || !V.supports(opts.genre) || spanishInstrumentals.has(opts.genre)) return null;
    opts=resolveSinger(opts);
    const R = U().makeRand(U().hash('vocal plan|' + opts.genre + '|' + (opts.seed || 1)));
    const sv = SG.styleOf(opts).vocal || {};
    const cast = SDAW.rockVoices?.plan(opts);
    const realistic=SDAW.vozViva.singer(opts.realisticSinger), gender=realistic.mode;
    let voices = opts.choir === 'none' ? 0 : opts.choir === 2 || opts.choir === '2' ? 2 : opts.choir === 3 || opts.choir === '3' ? 3 : sv.voices !== undefined ? sv.voices : R.pick([2, 2, 3]);
    voices = SDAW.backingVocals.count(opts,sv,voices);
    let choirMode = voices ? V.chooseChoir(opts.genre, opts.seed || 1) : null;
    const singer={id:'vox',name:'Lead Vocal',role:'vocal',inst:SDAW.vozViva.item(realistic.id).name,
      vol:.9,pan:0,fx:'Vocal Plate',range:(cast?.range||SDAW.vozViva.writingRange(realistic,opts)).slice(),in:{intro:0,solo:0}};
    const choir = [];
    const pans = [-0.4, 0.4, -.20, .20];
    for (let v = 1; v <= voices; v++) {
      choir.push({ id: 'bv' + v, name: 'Backing Vocal ' + v, role: 'choir', inst: choirMode === 'oohs' ? 'Choir Ooh' : 'Choir Aah', vol: choirMode === 'call' || choirMode === 'hook' ? 0.6 : 0.46,
        pan: pans[v - 1], fx: 'Choir Hall', range: gender === 'female' ? [53, 79] : [48, 74], voice: v, in: { intro: 0, solo: 0 } });
    }
    return { gender, voices, choirMode, singer, choir, cast };
  };
  /** With a singer the soloists step back: answers in the vocal sections, a solo where there is none */
  SG.vocalForm = function (secs) {
    const hasSolo = secs.some(x => x.type === 'solo');
    const ch = secs.map((x, i) => x.type === 'chorus' ? i : -1).filter(i => i >= 0);
    if (hasSolo || ch.length < 2) return secs;
    const at = ch[ch.length - 1];
    const out = secs.slice(0, at).concat([{ name: 'Solo', length: 8, type: 'solo' }], secs.slice(at));
    let bar = 0;
    return out.map(x => { const y = Object.assign({}, x, { start: bar }); bar += x.length; return y; });
  };
  SG.VOCAL_SECTIONS = ['verse', 'pre', 'chorus', 'bridge', 'part'];
  SG.levelsWithSinger = function (inn, soloist = false) {
    const o = Object.assign({}, inn || {});
    const base = o.part !== undefined ? o.part : 1;
    // 'part' is also the fallback for unspecified sections. Save the
    // instrumental levels before lowering the sung passages to answers.
    if (soloist) { o.intro ??= base; o.solo ??= base; }
    SG.VOCAL_SECTIONS.forEach(t => { const v = o[t] !== undefined ? o[t] : base; o[t] = v > 0 ? 0.5 : 0; });
    return o;
  };

  /* ================================================= REFERENCE ARTIST == */
  /**
   * "Reference artist" (styledata.js): the band of the genre plays the way a real band of the
   * reference library plays — its drum grooves, bass lines and power-chord rhythms per section,
   * its progressions (offered first), and its guitarist on the lead. Only patterns the band uses in
   * at least two different songs exist in the library, so the song sounds like the band without
   * copying one of its songs. Everything else (form, instruments, sounds) stays the genre's.
   */
  /* ------------------------------------------ STYLE GROUPS (pickers) --- *
   * The genres, the bands and the guitarists, each list in alphabetical order. Used by the
   * Welcome screen (Genre · Band · Guitarist) and by the genre grid of the Full Song panel.   */
  SG.BAND_FAMILY = '🎸 Bands';
  SG.GUITARISTS = ['Albert King', 'B.B. King', 'Biréli Lagrène', 'Chuck Berry', 'Django Reinhardt', 'Eric Clapton', 'Eric Johnson',
    'Joe Satriani', 'Paco de Lucía', 'Paul Gilbert', 'Robert Johnson', 'Santana', 'Steve Vai', 'Stevie Ray Vaughan', 'Yngwie Malmsteen'];
  /** 'genre' | 'band' | 'guitarist' */
  SG.groupOfStyle = function (name) {
    const st = SDAW.STYLES[name];
    if (!st || st.family !== SG.BAND_FAMILY) return 'genre';
    return SG.GUITARISTS.includes(name) ? 'guitarist' : 'band';
  };
  /** { genre: [[family, [names…]], …], band: [names…], guitarist: [names…] } — all alphabetical */
  SG.styleGroups = function () {
    const fams = {}, band = [], guitarist = [];
    Object.keys(SDAW.STYLES).forEach(name => {
      const g = SG.groupOfStyle(name);
      if (g === 'band') band.push(name);
      else if (g === 'guitarist') guitarist.push(name);
      else (fams[SDAW.STYLES[name].family || 'Other'] = fams[SDAW.STYLES[name].family || 'Other'] || []).push(name);
    });
    return {
      genre: Object.keys(fams).sort(SDAW.byName).map(f => [f, fams[f].sort(SDAW.byName)]),
      band: band.sort(SDAW.byName), guitarist: guitarist.sort(SDAW.byName)
    };
  };

  SG.refArtists = function (genre) {
    const d = SDAW.styleData; if (!d) return [];
    return Object.keys(d.artists).map(id => { const a = d.artists[id]; return { id, name: a.name, fits: a.genres.includes(genre), songs: a.songs }; })
      .sort((x, y) => x.name.localeCompare(y.name));
  };
  SG.applyRef = function (st, ref, mode, seed) {
    const d = SDAW.styleData, a = d && ref && d.artists[ref];
    if (!a) return st;
    const RU = U(), SEC = ['intro', 'verse', 'pre', 'chorus', 'bridge', 'solo', 'outro'];
    // the band's pattern of a section: its own, else the verse's, else any (weighted pick among the most played)
    const pickSec = (obj, sec, min) => {
      const list = (obj && (obj[sec] || ((sec === 'pre' || sec === 'bridge') && obj.verse) || obj.part || obj.all)) || [];
      const top = list.slice(0, 3).filter(x => x[1] >= (min || 2));
      return top.length ? RU.makeRand(((seed >>> 0) || 1) ^ RU.hash('ref|' + ref + '|' + sec)).weighted(top.map(x => [x[0], x[1]])) : null;
    };
    const tracks = st.tracks.map(t => {
      if (t.role === 'drums' && /^set/.test(t.kit || '')) {
        const pat = Object.assign({}, t.pat);
        SEC.forEach(sec => {
          const g = pickSec(a.drums, sec); if (!g) return;
          const rows = {}; g.split('|').forEach((str, i) => { if (/[^.]/.test(str)) rows[['kick', 'snare', 'hhc', 'hho', 'ride'][i]] = str; });
          pat[sec] = rows;
        });
        return Object.assign({}, t, { pat });
      }
      if (t.role === 'bass' && (t.play || 'style') === 'style') {
        const style = {};
        SEC.forEach(sec => { const b = pickSec(a.bass, sec); if (b) style[sec] = b; });
        if (!Object.keys(style).length) return t;
        return Object.assign({}, t, { p: Object.assign({}, t.p, { style: Object.assign({}, (t.p && t.p.style) || {}, style) }) });
      }
      if (t.role === 'strum' && t.plays && t.plays.includes('power')) {
        const power = {};
        SEC.forEach(sec => { const c = pickSec(a.comp, sec); if (c) power[sec] = c; });
        if (!Object.keys(power).length) return t;
        const o = { p: Object.assign({}, t.p, { power: Object.assign({}, (t.p && t.p.power) || {}, power) }) };
        // the band's rhythms join the riff pool of every section (twice: they are the reference)
        if (t.mixPool) { o.mixPool = {}; SEC.forEach(sec => { o.mixPool[sec] = ['power', 'power'].concat(t.mixPool[sec] || t.mixPool.verse || []); }); }
        return Object.assign({}, t, o);
      }
      return t;
    });
    // progressions of the band first (the program picks the first one of a section half of the time)
    const short = a.name.replace(/\s*\(.*\)$/, ''), progs = [];
    const m = a.progs && a.progs[mode];
    if (m) Object.keys(m).forEach(sec => {
      const use = sec === 'part' ? 'verse chorus solo' : sec;
      m[sec].slice(0, 4).forEach(([c]) => { if (!progs.some(p => p.c === c && p.use === use)) progs.push({ n: '★ ' + short + ': ' + c, m: mode, use, c }); });
    });
    const hero = SDAW.legends && SDAW.legends.HEROES[a.hero] ? a.hero : null;
    return Object.assign({}, st, { tracks, progs: st.preferAuthoredHarmony ? st.progs.concat(progs) : progs.concat(st.progs), ref,
      melody: hero ? Object.assign({}, st.melody, { heroes: [hero] }) : st.melody });
  };

  /** Extend the written cadence inside one pattern so playback merges the tied notes. */
  function sustainEnding(song, specs, BAR = 16) {
    const end = song.bars * BAR;
    const starting = new Map(song.patterns.map(p => [p.id, p]));
    const roles = new Map(specs.map(spec => [spec.id, spec.role]));
    const extended = new Set();
    song.tracks.forEach(track => {
      if (['drums', 'vocal', 'choir'].includes(roles.get(track.styleTrack))) return;
      const clip = track.clips.find(c => c.kind === 'pattern' && c.start === end - BAR && c.len === BAR);
      if (!clip) return;
      const source = starting.get(clip.patternId);
      if (source?.kind !== 'notes') return;
      const held = source.notes.filter(n => Math.abs(n.start + n.dur - BAR) < 1e-5);
      if (!held.length) return;
      const pattern = SDAW.makePattern('notes', source.name, BAR * 2, source.color);
      pattern.notes = source.notes.map(n => {
        const note = Object.assign(SDAW.deepCopy(n), { id: SDAW.uid('n') });
        if (held.includes(n) && note.tech) delete note.tech.ring;
        return note;
      });
      held.forEach(n => pattern.notes.push(Object.assign({}, n, {
        id: SDAW.uid('n'), start: BAR, dur: BAR, tie: true, tech: {}
      })));
      extended.add(source.id);
      song.patterns.push(pattern);
      clip.patternId = pattern.id;
      clip.len = pattern.length;
    });
    const used = new Set(song.tracks.flatMap(track => track.clips.map(clip => clip.patternId)));
    song.patterns = song.patterns.filter(p => !extended.has(p.id) || used.has(p.id));
    song.bars++;
    song.sections[song.sections.length - 1].length++;
  }

  /** Build a new song object (does not touch the current song) */
  function jsArrangement(st,opts) {
    const r=U().makeRand(opts.seed^0x21345), fast=st.type==='overdrive', slow=st.type==='skyline';
    const structures={...st.structures};
    for(const k of Object.keys(structures)){
      const a=structures[k].split(' ');
      if(st.type==='boogie'){
        a[0]='Intro:'+r.pick([4,4,8]);
        structures[k]=a.join(' ');
        continue;
      }
      a[0]='Intro:'+r.pick(fast?[4,8,12]:[2,4,4,8]);
      a[a.length-1]='Outro:'+r.pick(fast?[4,8,12]:[4,4,8]);
      const i=a.findIndex(x=>x.startsWith('Solo'));
      if(i>0){
        a[i]='Solo:'+r.pick(fast?[16,24,32]:[8,12,16]);
        if(k!=='Short'&&r.next()<.52)a.splice(i,0,r.pick(['Verse:8','Bridge:4','Bridge:8']));
        if(k==='Extended'&&r.next()<.5)a.splice(-1,0,'Solo:8');
      }
      structures[k]=a.join(' ');
    }
    const tracks=SDAW.deepCopy(st.tracks);
    for(const t of tracks){
      if(t.id==='bass'&&t.p?.style){
        const p=t.p.style;
        p.verse=r.pick([p.verse,slow?'0:R:8 8:5:4 12:3:2 14:A:2':fast?'0:R:2 2:R:2 4:5:2 6:R:2 8:R:2 10:R:2 12:8:2 14:A:2':'0:R:3 3:5:3 6:8:4 10:5:3 13:A:3'].filter(Boolean));
      }
      if(t.id==='drums'&&t.pat?.verse){
        t.pat.verse.kick=r.pick([t.pat.verse.kick,fast?'X.x...x.X.x...x.':slow?'X.......X.....x.':'X..x..x...x..x..']);
      }
    }
    const melody=SDAW.deepCopy(st.melody);
    const pent={major:'Major Pentatonic',minor:'Minor Pentatonic'};
    melody.scales.verse=r.pick([pent,melody.scales.verse||melody.scales.all,melody.scales.all]);
    if(fast)melody.scales.bridge=r.pick([pent,{major:'Mixolydian',minor:'Dorian'}]);
    if(!slow&&st.type!=='boogie'&&r.next()<.4)melody.scales.solo=pent;
    if(slow&&r.next()<.5)melody.scales.solo=melody.scales.all;
    return SDAW.satriani.arrange({...st,structures,tracks,melody},opts);
  }
  function jsPerformance(song,st,opts){
    const r=U().makeRand(opts.seed^0x79d1),fast=['overdrive','rocker'].includes(st.type),slow=['skyline','ballad'].includes(st.type);
    const rig=SDAW.guitarRig;
    const lead=song.tracks.find(t=>t.styleTrack==='lead');
    for(const t of song.tracks){
      if(t.engine!=='rig'||!['lead','lead2','rhythm','clean'].includes(t.styleTrack))continue;
      const id=rig.model(t);
      if(id==='steel'||id==='nylon'||id==='hollow')continue;
      if(t===lead&&t.rigFx==='Lead (TS + Delay)'&&id==='lespaul'){
        const tone=rig.js02()[st.type==='prism'?3:r.pick(fast?[0,2,2]:slow?[1,4,1]:[3,3,0])];
        t.instrument=SG.RIG_ITEMS.jsHH;t.params.rig='jsHH';
        rig.setDiff(t,tone.diff);t.rigFx=tone.name;
      }else if(t!==lead&&['Lead (TS + Delay)','Crunch (TS-808 + Plexi)','Rock Distortion (DS-1)','Clean + Chorus'].includes(t.rigFx)){
        const clean=t.rigFx==='Clean + Chorus',settings=rig.settings(t);
        if(id==='lespaul'){t.instrument=SG.RIG_ITEMS.jsHH;t.params.rig='jsHH'}
        rig.setDiff(t,{...settings,output:clean?-2:3,ampModel:clean?'Clean (Twin)':'British Crunch',master:clean?6:6.3,gain:clean?2:5.8});
        t.rigFx=clean?'Clean + Chorus':(t.styleTrack==='lead2'?'JS Harmony':'JS Rhythm');
      }
    }
    song.gen.jsScales=st.melody.scales;
    SDAW.satriani.supportLinks(song);
    song.gen.jsTheme={version:3, family:st.type, introBars:st.jsBandBars||0};
  }
  function leadTone(st,opts) {
    if(opts.genre==='Blues'||['bbking','srv','albertking','bonamassa','mayer'].includes(st.band))return 'blues';
    if(['Rock','Metal','Latin Rock'].includes(opts.genre)||rockBands.has(st.band))return 'rock';
    return '';
  }
  SG.createSong = function (opts) {
    if(SDAW.jazzStudio?.isJazz(opts.genre)&&!opts.jazzFormat){
      const base=SDAW.STYLES[opts.genre];
      const kind=SG.typeOf(base,opts);
      if(kind==='classicSolo')return SDAW.chordMelody({...opts,jazzFormat:'chordMelody'});
      if(!opts.songType||opts.songType==='auto'){
        if(opts.jazzIdea&&opts.jazzIdea!==kind)opts=SDAW.jazzStudio.nextIdea(opts);
        opts={...opts,songType:kind,autoType:true};
      }
      const setting=base.types[kind]?.set?.jazz;
      if(setting?.solo&&opts.jazzFormat!=='chordMelody'){
        const tracks={};
        for(const [id,x] of Object.entries(opts.tracks))tracks[id]={...x,on:id==='lead'};
        opts={...opts,tracks,extras:[],vocals:'instrumental',choir:'none'};
      }
    }
    if(opts.vocals==='singer'||spanishInstrumentals.has(opts.genre))opts=resolveSinger(opts);
    // 0.1.65 · Lyric Sheet: your own words, parts and singers (lyric-sheet.js). Without one nothing changes.
    if(opts.lyricSheet&&SDAW.lyricSheet)opts=SDAW.lyricSheet.prepare(opts);
    if(opts.genre==='Jazz'&&opts.jazzFormat==='chordMelody')return SDAW.chordMelody(opts);
    // a band with song types and "Auto": the idea picks the type, and the type brings its line-up, tempo, key and mode
    const base0 = SDAW.STYLES[opts.genre];
    if (base0?.balladFamily && (!opts.songType||opts.songType==='auto'))opts={...opts,songType:SG.typeOf(base0,opts),autoType:true};
    if(opts.jazzFormat==='combo'&&opts.genre==='Jazz')opts={...opts,songType:'classic'};
    if (base0 && base0.types && !(opts.songType && base0.types[opts.songType])) {
      const d = SG.variedDefaults(opts.genre, opts.seed || 1, SG.typeOf(base0, opts));
      opts = Object.assign({}, opts, { songType: d.songType, tracks: d.tracks, tempo: d.tempo, key: d.key, mode: d.mode, leadPlan: SG.planActive(opts.leadPlan) ? opts.leadPlan : d.leadPlan, autoType: true });
    }
    let st = SG.styleOf(opts);
    const jsNew=st.band==='satriani' && ['auto','satriani'].includes(opts.melody?.hero || 'auto');
    if(jsNew)st=jsArrangement(st,opts);
    if (SG.chamberEngine(st)) opts = SG.chamberEngine(st).prepare(SDAW.deepCopy(opts), st);
    // extra instruments of the panel join the band of the genre (only for this song)
    const extras = (st.classical ? [] : opts.extras || []).map((x, i) => SG.extraSpec(x, st, i)).filter(Boolean);
    const trackOpts = Object.assign({}, opts.tracks);
    if (extras.length) {
      st = Object.assign({}, st, { tracks: st.tracks.concat(extras) });
      extras.forEach(sp => { trackOpts[sp.id] = { on: true, inst: sp.inst, play: sp.play || null, fx: sp.fx || 'Room' }; });
    }
    const s = SDAW.store, AG = SDAW.autogen;
    const song = s.newSong();
    if (SDAW.legends) SDAW.legends.lastHero = null;
    const keyRoot = opts.key, mode = opts.mode;
    song.title = st.classical ? st.typeName.split(' · ')[1] : opts.genre + ' Song';
    if (st.classical) song.timeSig = (SG.chamberEngine(st)?.meterOf ? SG.chamberEngine(st).meterOf(opts, st) : SDAW.classical.settings(opts, st).meter).split('/').map(Number);
    const barLength = st.classical ? SDAW.barTicks(song) : BAR;
    song.style = opts.genre;
    // the recipe of the song: the same options + seed rebuild the same composition ("Reuse this song's idea")
    song.gen = { by: 'songgen', v: 1, seed: opts.seed || 1, opts: SDAW.deepCopy(opts) };
    song.tempo = opts.tempo || st.tempo[2];
    song.key = SDAW.NOTE_NAMES[keyRoot]; song.scale = mode; song.keyFixed = true;
    song.swing = st.swing || 0; song.swingGrid = st.grid || 8;
    // 1. form
    const plan = st.classical ? null : SG.vocalPlan(opts);
    let secs = SG.parseStructure(st.structures[opts.structure] || st.structures.Standard);
    secs=SDAW.balladSolo.form(opts,secs,!!plan);
    if(!st.classical&&!SDAW.soneo.enabled(opts))secs=SDAW.arrangeFlow.form(secs,opts);
    // 0.1.65 · with a Lyric Sheet the form is the list of its parts, exactly in that order
    if(plan&&opts.lyricSheet&&SDAW.lyricSheet){secs=SDAW.lyricSheet.form({...opts,tempo:song.tempo});SDAW.lyricSheet.adjustPlan(plan,opts);}
    song.vocals = plan ? { gender: plan.gender, choir: plan.choirMode, voices: plan.voices } : null;
    const colors = AG.CONFIG.sectionColors;
    song.sections = secs.map(x => ({ id: SDAW.uid('s'), name: x.name, start: x.start, length: x.length, color: colors[x.type] || colors.part }));
    song.bars = secs.reduce((a, x) => a + x.length, 0);
    // 2. harmony
    const lens = {};
    secs.forEach(x => { const g = SG.groupOf(x.type); lens[g] = Math.max(lens[g] || 0, x.length); });
    const progs = SG.chooseProgs(st, mode, opts.progs, opts.seed || 1, lens, opts.chamber);
    if(st.bolero&&!st.ref)song.gen.boleroHarmony={version:1,progressions:SDAW.deepCopy(progs)};
    if(opts.genre==='Blues')SDAW.bluesSong.harmony(progs,opts,secs);
    if (SG.chamberEngine(st)) song.gen.harmony = { family: SG.chamberEngine(st).harmonicFamily(opts.seed || 1, opts.chamber?.harmony, st.profile?.character), progressions: SDAW.deepCopy(progs) };
    const flats = SG.prefersFlats(keyRoot, mode);
    song.chords = [];
    let last = null;
    const ending = st.classical ? null : SG.endingFor(opts, st), lastSec = secs[secs.length - 1];
    if (ending) song.gen.ending = ending.n;
    secs.forEach(x => {
      const toks = progs[x.coda?.startsWith('refrain')?'chorus':SG.groupOf(x.type)].split(/\s+/).filter(Boolean);
      for (let b = 0; b < x.length; b++) {
        let tok = toks[b % toks.length];
        // jazz ending: the last bars of the song (as many as fit in the last section)
        const fromEnd = x === lastSec && !x.coda && ending ? x.length - b : 0;
        if (fromEnd && fromEnd <= ending.bars.length) tok = ending.bars[ending.bars.length - fromEnd];
        else if (x.type === 'outro' && b === x.length - 1 && !st.openEnding) {
          // the last chord of the song is the tonic: only the exact degree I / i, without accidental,
          // in root position (extensions such as Imaj7, I6, i7, I9 are kept). An open ending of the
          // style (st.openEnding) is respected.
          const parts = tok.split('-'), lastH = parts[parts.length - 1];
          tok = SG.isTonic(lastH, keyRoot) ? lastH : (mode === 'minor' ? 'i' : 'I');
        }
        tok.split('-').forEach((h, hi, arr) => {
          const name = SG.romanToName(h, keyRoot, flats);
          const tick = (x.start + b) * barLength + (arr.length > 1 ? hi * barLength / 2 : 0);
          if (name !== last) { song.chords.push({ tick, name }); last = name; }
        });
      }
    });
    if(SDAW.jazzStudio?.eligible(opts,st))SDAW.jazzStudio.changes(song,secs,opts,st,progs,ending);
    // Part Director (maestro-hooks.js): progressions, harmonic rhythm and chord colours chosen per section
    if (SDAW.maestro && SDAW.maestro.beforeParts) SDAW.maestro.beforeParts(song, opts, st, secs);
    // 3. band + 4. parts (the store temporarily points to the new song)
    const prev = s.song;
    s.song = song;
    try {
      const specs = st.tracks.filter(t => (trackOpts[t.id] || {}).on);
      const tone=leadTone(st,opts);
      specs.forEach(sp => {
        const o=trackOpts[sp.id];
        const auto=tone && (!jsNew || sp.id!=='lead') && ['lead','lead2','solo'].includes(sp.id)
          && (/^Electric Guitar/.test(o.inst||sp.inst) || (tone==='rock' && /Acoustic Guitar/.test(sp.inst))) && !o.manualRig && (!o.inst||o.inst===sp.inst)
          && (!o.fx||o.fx===sp.fx) && opts.guitarEngine!=='light' && SG.rigAvailable();
        const model=tone==='blues'?'lespaul':'jsHH';
        const t=SG.makeTrackFor({...sp,fxChoice:o.fx,guitarEngine:opts.guitarEngine||'rig'},auto?SG.RIG_ITEMS[model]:o.inst);
        if(auto && t.engine==='rig'){
          const rig=SDAW.guitarRig;
          const preset=tone==='blues'?rig.bluesHH()[song.tempo<83?1:song.tempo>=137?2:0]:rig.js02()[0];
          rig.setDiff(t,preset.diff,model);
          t.rigFx=preset.name;
        }
        t.play = o.play || sp.play || null; song.tracks.push(t); });
      if (plan) {
        // Leave headroom for the lead vocal in newly generated sung arrangements (before 0.1.13; now the
        // level trims of mix-balance.js put the singer 3 dB over the band)
        if (!(SDAW.mixBalance && SDAW.CONFIG_MIX.enabled)) song.tracks.forEach(t => { t.vol = Math.round(t.vol * 0.75 * 100) / 100; });
        [plan.singer].concat(plan.choir).forEach(sp => {
          specs.push(sp);
          song.tracks.push(SG.makeTrackFor(sp, sp.inst));
        });
      }
      if (st.classical) {
        SDAW.classical.arrange(song, opts, st, secs);
        SDAW.concert?.chamber(song,opts,st,secs);
        sustainEnding(song, specs, barLength);
        SDAW.classical.phrase(song);
        // Part Director cells, expression, resolution, key change (maestro-hooks.js)
        if (SDAW.maestro && SDAW.maestro.afterParts) SDAW.maestro.afterParts(song, opts, st, secs);
        if (st.profile.concertVoice) SDAW.concert.voices(song,opts,st,secs);
        if (SDAW.lyrics) SDAW.lyrics.generated(song, opts);
        SDAW.expression18.shape(song,opts,specs,st);
        // faders 60 % (lead guitar 80 %, bass 50 %), equal loudness (an orchestra keeps part of its own balance: orchestralLimit), roles
        if (SDAW.mixBalance) SDAW.mixBalance.plan(song, specs, { limit: SDAW.CONFIG_MIX.orchestralLimit });
        return SDAW.guitarPlay.finish(song);
      }
      const vox = plan ? song.tracks.find(x => x.styleTrack === 'vox') : null;
      if(opts.genre==='Blues'&&barLength===16)SDAW.bluesSong.prepare(song,opts,secs,st);
      if (vox?.params?.vv && plan.cast) vox.params.vv.casting = plan.cast;
      const order = ['drums', 'bass', 'harmony', 'strum', 'arp', 'vocal', 'choir', 'melody', 'horns', 'counter', 'horn2'];
      const sorted = specs.slice().sort((a, b) => order.indexOf(a.role) - order.indexOf(b.role));
      sorted.forEach(sp => {
        if(song.gen.jazz&&SDAW.jazzStudio.writes(opts,st,sp))return;
        const t = song.tracks.find(x => x.styleTrack === sp.id);
        const lt = sp.leadOf ? song.tracks.find(x => x.styleTrack === sp.leadOf) : null;
        if (sp.role === 'horn2' && !lt) return;
        const leadish = ['melody', 'horns', 'counter'].includes(sp.role);
        const sing = sp.role === 'vocal' || sp.role === 'choir';
        // with a singer: lead instruments answer the voice (fills in its gaps), and play fully in intros / solos
        const levels = vox && leadish ? SG.levelsWithSinger(sp.in, sp.role === 'melody' || sp.role === 'horns') : sp.in;
        if(vox && sp.role==='melody' && t.type==='guitar' && st.melody?.licks==='blues' && sp.in?.solo==null)
          levels.solo=sp.in?.part??1;
        AG.generateRaw({
          trackId: t.id, role: sp.role, style: st, genre: opts.genre, play: t.play, seed: opts.seed || 1,
          bluesScore: !!song.gen.bluesBand && !opts.ref,
          density: opts.density, complexity: opts.complexity, levels, range: sp.range,
          leadTrackId: sing && sp.role === 'choir' && vox ? vox.id : (lt ? lt.id : null), avoidTrackId: vox && leadish ? vox.id : null,
          voice: sp.voice || 0, choirMode: plan ? plan.choirMode : null, mode: 'replace', link: true, techniques: true,
          melody: leadish ? (sp.lead ? Object.assign({}, opts.melody, SG.planActive(opts.leadPlan) ? { plan: Object.assign({}, opts.leadPlan) } : {}) : Object.assign({}, opts.melody, sp.mel || {})) : null
        });
      });
      const salsaEnd=st.salsaBand&&(!opts.closeStyle||opts.closeStyle==='auto')&&(!opts.ending||opts.ending==='auto');
      let finale=salsaEnd?'original':SDAW.arrangeFlow.finale(opts,st,secs,song.tracks,specs);
      if(opts.lyricSheet&&SDAW.lyricSheet)finale=SDAW.lyricSheet.finale(opts,finale);
      const bluesClose=SDAW.bluesPhrasing.canClose(song, opts, st, secs, finale);
      if (!salsaEnd&&!song.gen.jazz&&!bluesClose&&!secs.at(-1)?.coda&&!['hit','solo','sing','reply'].includes(finale)) sustainEnding(song, specs);
      // Part Director cells, expression, resolution, key change (maestro-hooks.js)
      if (SDAW.maestro && SDAW.maestro.afterParts) SDAW.maestro.afterParts(song, opts, st, secs);
      const flow=SDAW.arrangeFlow.prepare(song,opts,st,specs,secs,finale);
      SDAW.bluesPhrasing.enable(song,opts,secs);
      if(song.gen.bluesBand)SDAW.bluesSong.reserve(song,opts);
      if (SDAW.lyrics) SDAW.lyrics.generated(song, opts);
      // no long rows of equal notes in the melody (lead vocal / lead melody): melody-flow.js. After the
      // vocal arc (lyrics.generated), which snaps notes to the scale and can join neighbours again;
      // the arc keeps these moves as corrections when it is applied once more.
      // This phrase was already voiced and fingered as a whole. A generic repeated-note
      // fix here can move the start of a pull-off to another string.
      if (SDAW.melodyFlow) SDAW.melodyFlow.apply(song, st.jsTheme ? specs.filter(sp=>sp.id!=='lead') : specs);
      SDAW.expression18.shape(song,opts,specs,st);
      SDAW.arrangeFlow.finish(song,flow);
      if(['Ballad','Romantic Soul Ballad'].includes(opts.genre) && vox?.lyrics?.enabled && !opts.ref && !opts.director?.enabled){
        // Preserve a single word on a turn. Leave consonants on the original onset.
        const notes=s.trackNotes(vox).sort((a,b)=>a.start-b.start);
        const alignment=vox.lyrics.alignment.slice();
        const groups=secs.filter(sec=>['chorus','bridge'].includes(sec.type));
        const bounds=SDAW.rockVoices?.current(vox)?.range||[48,72];
        let ornaments=0;
        for(const [i,sec] of groups.entries()){
          const end=(sec.start+sec.length)*barLength;
          const n=notes.findLast(x=>x.start>=sec.start*barLength&&x.start+x.dur<=end+.001&&
            x.lyricLineEnd&&x.dur>=4&&!x.tech?.vocalClimax&&x._clip&&x._pattern&&
            x._clip.len===x._pattern.length&&vox.clips.filter(c=>c.patternId===x._clip.patternId).length===1);
          if(!n||i===0&&groups.length>2)continue;
          const label=alignment.find(x=>x.at===SDAW.lyrics.key(n));
          if(!label)continue;
          const active=song.chords.findLast(c=>c.tick<=n.start)?.name;
          if(!active||song.chords.some(c=>c.tick>n.start&&c.tick<n.start+n.dur))continue;
          const ch=SDAW.parseChord(active);if(!ch)continue;
          const pitches=ch.intervals.map(x=>(x+ch.root)%12);
          const nearby=[2,-2,1,-1,3,-3,4,-4].map(x=>x+n.pitch).filter(q=>q>=bounds[0]&&q<=bounds[1]&&pitches.includes(q%12));
          if(!nearby.length)continue;
          const span=n.dur>=7?2:1,original=n._ref,first=original.dur-2*span;
          if(first<1.9)continue;
          original.dur=first;
          for(const [j,pitch] of [nearby[((opts.seed+i)>>>0)%nearby.length],n.pitch].entries()){
            const sub={id:SDAW.uid('n'),start:original.start+first+j*span,dur:span,pitch,
              voice:original.voice,vel:Math.max(38,n.vel-6-j*6),tech:{vocalEnergy:.56-j*.09}};
            n._pattern.notes.push(sub);
            alignment.push({...label,at:n._clip.id+'|'+sub.id+'|0',text:'',extend:true,lineEnd:j===1});
          }
          alignment[alignment.indexOf(label)]={...label,lineEnd:false};
          n._pattern.notes.sort((a,b)=>a.start-b.start);ornaments++;
        }
        vox.lyrics={...vox.lyrics,alignment};
        song.gen.soulTurns=ornaments;
      }
      // Only newly composed blues. Use the final fitted vocal intervals,
      // not the provisional melody that existed when the band was created.
      if(opts.genre==='Blues'&&SDAW.barTicks(song)===16){
        SDAW.bluesSong.voice(song,opts,secs,vox);
        const lead=song.tracks.find(t=>t.type==='guitar'&&t.styleTrack==='lead');
        if(lead){
          const sung=vox?.lyrics?s.trackNotes(vox).sort((a,b)=>a.start-b.start):[];
          const pats=new Map(song.patterns.map(p=>[p.id,p]));
          // Anchor arrivals to the actual chord, including half-bar turnarounds.
          function anchor(n,t,guitar){
            if(n.tech?.bend||n.tech?.slide)return;
            const ch=SDAW.parseChord(song.chords.filter(c=>c.tick<=t+.001).at(-1)?.name||'');
            if(!ch)return;
            for(const d of [0,-1,1,2,-2,-3,3]){
              if(!ch.intervals.some(x=>(ch.root+x)%12===(n.pitch+d)%12))continue;
              if(guitar&&Number.isFinite(n.fret)){
                if(n.fret+d<0||n.fret+d>22)continue;
                n.fret+=d;
              }
              n.pitch+=d;break;
            }
          }
          if(vox?.lyrics)for(const c of vox.clips){
            if(song.gen.bluesDialogue?.starts.includes(c.start/16))continue;
            const section=secs.find(x=>x.start*16<=c.start&&(x.start+x.length)*16>c.start);
            if(section&&SDAW.bluesPhrasing.directs(opts,secs,section,'vox'))continue;
            for(const n of pats.get(c.patternId)?.notes||[]){
              if(n.dur>=3||n.start%16===0||n.lyricLineEnd)anchor(n,c.start+n.start,false);
            }
          }
          const play=(Math.imul(opts.seed||1,2654435761)>>>0)%3;
          for(const sec of secs){
            if(opts.leadPlan?.[sec.type]==='rest'||SDAW.bluesPhrasing.directs(opts,secs,sec,'lead'))continue;
            if(sec.type==='verse'&&opts.leadPlan?.verse&&!['auto','fills'].includes(opts.leadPlan.verse))continue;
            if(sec.type==='solo'&&opts.leadPlan?.solo!=='fills'&&!sec.coda){
              // A later arrangement cut can also erase the bar before a verse.
              const first=sec.start*16,stop=first+16*sec.length;
              const pool=lead.clips.filter(c=>c.start>=first&&c.start<stop&&c.len===16&&pats.get(c.patternId)?.notes.length);
              for(let at=first;pool.length&&at<stop;at+=16){
                if(lead.clips.some(c=>c.start<=at&&c.start+c.len>at&&pats.get(c.patternId)?.notes.length))continue;
                const like=pool.filter(c=>(at-c.start)%64===0);
                const src=pats.get((like.at(-1)||pool.at(-1)).patternId);
                const p=SDAW.makePattern('notes','Blues · solo pickup',16,lead.color);
                const tail=src.notes.slice(-4),edge=tail[0].start;
                p.notes=tail.map(n=>({...SDAW.deepCopy(n),id:SDAW.uid('n'),start:n.start-edge,vel:Math.max(35,n.vel-4)}));
                song.patterns.push(p);pats.set(p.id,p);
                lead.clips.push({id:SDAW.uid('clp'),kind:'pattern',patternId:p.id,start:at,len:16});
              }
              continue;
            }
            if(!SG.VOCAL_SECTIONS.includes(sec.type)&&sec.type!=='outro')continue;
            const a=sec.start*16,z=a+sec.length*16;
            const voice=sung.filter(n=>n.start<z&&n.start+n.dur>a);
            if(!voice.length)continue;
            const clips=lead.clips.filter(c=>c.start>=a&&c.start<z&&c.kind!=="audio");
            const licks=clips.map(c=>pats.get(c.patternId)?.notes).filter(n=>n?.length);
            const outro=bluesClose&&sec.type==='outro'?finale:null;
            if(SDAW.bluesPhrasing.answer(song,opts,sec,lead,voice,licks,outro))continue;
            if(!licks.length)continue;
            // Reuse the player's own vocabulary. Some songs answer every
            // line, others leave alternate openings or just a turnaround.
            const byBar=new Map();
            let cursor=a;
            for(let i=0;i<voice.length;i++){
              cursor=Math.max(cursor,voice[i].start+voice[i].dur);
              const next=voice[i+1]?.start??z;
              // Answer after a complete line, never inside a breath or before the pickup.
              if(next-cursor<6)continue;
              const left=Math.ceil((cursor+.35)/4)*4;
              const end=Math.floor((next-1)/4)*4;
              if(end-left<4)continue;
              const start=left+((play+i)%3===1&&end-left>=16?4:0);
              for(let b=Math.floor(start/16)*16;b<end;b+=16){
                const lo=Math.max(start,b),hi=Math.min(end,b+16);
                const riff=licks[(i+b/16+Math.abs(opts.seed||0))%licks.length];
                const notes=[];
                for(const src of riff){
                  const t=lo+src.start-riff[0].start,dur=Math.min(src.dur,hi-t);
                  if(t<lo||dur<.75)continue;
                  const n={...SDAW.deepCopy(src),id:SDAW.uid('n'),start:t-b,dur};
                  if(!notes.length||dur>=3||t%4===0)anchor(n,t,true);
                  notes.push(n);
                }
                if(notes.length){
                  const last=notes.at(-1);anchor(last,b+last.start,true);
                  byBar.set(b,[...(byBar.get(b)||[]),...notes]);
                }
              }
            }
            lead.clips=lead.clips.filter(c=>!clips.includes(c));
            for(const [start,notes] of byBar){
              const p=SDAW.makePattern('notes','Blues · '+sec.name,16,lead.color);
              p.notes=notes;song.patterns.push(p);
              lead.clips.push({id:SDAW.uid('clp'),kind:'pattern',patternId:p.id,start,len:16});
            }
          }
          lead.clips.sort((a,b)=>a.start-b.start);
        }
        SDAW.bluesSong.arrange(song,opts,secs,st,specs);
        SDAW.bluesSong.asides(song,opts,secs);
        if(bluesClose)SDAW.bluesPhrasing.close(song,opts,specs,finale);
        if(bluesClose||song.gen.bluesDialogue||song.gen.bluesBand)SDAW.bluesPhrasing.prune(song);
      }
      const d26Default=SDAW.settings?.data?.d26_default;
      if(vox?.params?.vv?.voice==='m26'&&['balanced','direct'].includes(d26Default))vox.params.vv.d26Mode=d26Default;
      SDAW.balladSolo.arrange(song,opts,secs,vox,specs);
      SDAW.balladSolo.closeSong(song,opts,specs,vox,finale);
      if(opts.lyricLanguage==='es-419'&&vox){
        vox.lyricLanguage='es-419';
        if(opts.esDiction&&vox.params?.vv)vox.params.vv.esDiction=opts.esDiction;
      }
      if(opts.genre==='Bolero')SDAW.bolero.voice(song,opts,secs,vox);
      SDAW.balladDuet.arrange(song,opts,secs,vox,opts.lyricSheet&&SDAW.lyricSheet?SDAW.lyricSheet.duetRole(song,opts):undefined);
      SDAW.balladPrelude(song,opts,secs);
      if(plan?.voices||SDAW.soneo.enabled(opts)) SDAW.backingVocals.arrange(song,opts,specs);
      if(opts.lyricSheet&&SDAW.lyricSheet)SDAW.lyricSheet.finish(song,opts);
      if(song.gen.balladScene) SDAW.balladDynamics.build(song,opts,secs);
      if(jsNew)jsPerformance(song,st,opts);
      if(song.gen.jazz)SDAW.jazzStudio.arrange(song,opts,st,secs,specs);
      SDAW.phrasing.finishLeads(song,opts,st,secs,specs);
      if(opts.lyricLanguage==='es-419'&&['pr10','pr10q'].includes(opts.esDiction)){
        for(const t of song.tracks)if(t.engine==='vozviva'&&t.params?.vv&&SDAW.latin.track(t))t.params.vv.esDiction=opts.esDiction;
      }
      if(st.salsaBand)SDAW.salsaBand.write(song,opts,st);
      if (SDAW.mixBalance) SDAW.mixBalance.plan(song, specs);
    } finally { s.song = prev; }
    return SDAW.guitarPlay.finish(song);
  };

  /** Replace the current song by a generated one (one undo step) */
  SG.generateFullSong = function (opts) {
    const s = SDAW.store;
    const song = SG.createSong(opts);
    s.beginEdit();
    // Use the same transport reset as opening a project (loop, pattern mode and pending playback).
    if (SDAW.app?.loadSong) SDAW.app.loadSong(song, true); else s.load(song, true);
    SDAW.d26?.afterGeneration(song);
    // the new song opens on its Lead Guitar (or melody / piano / drums) with the matching editor tab
    if (SDAW.app?.selectDefaultTrack) SDAW.app.selectDefaultTrack();
    const v = song.vocals, CH = { harmony: 'harmonies', oohs: 'oohs', call: 'coro (call & response)', hook: 'gang hook' };
    const vx = v ? ' · '+SDAW.vozViva.singer(song.gen.opts.realisticSinger).name + (song.gen.duet?' + '+SDAW.vozViva.label(song.gen.duet.partner):'') + (v.voices ? ' + ' + v.voices + (song.gen?.backing ? (v.voices===1?' backing singer':' backing singers') : '-voice ' + CH[v.choir]) : '') : '';
    const hero = SDAW.legends && SDAW.legends.lastHero ? ' · lead guitar in the style of ' + SDAW.legends.lastHero : '';
    const ra = opts.ref && SDAW.styleData && SDAW.styleData.artists[opts.ref];
    SDAW.toast('✨ ' + opts.genre + (ra ? ' (like ' + ra.name + ')' : '') + ' song in ' + SDAW.NOTE_NAMES[opts.key] + ' ' + opts.mode + ' · idea #' + (opts.seed || 1) + ': ' + song.tracks.length + ' tracks, ' + song.bars + ' bars' + vx + hero + ' — Ctrl+Z restores the previous song');
  };

  /* ================================================================ UI == */
  SG.last = null;
  // 0.1.61 · steps of the Create Song dialog: [id, title, what it holds]. A step without controls is hidden.
  SG.STEPS = [
    ['style', 'Style', 'Genre, band or guitarist, kind of song — and whether it has a singer'],
    ['form', 'Song & form', 'Key, tempo, form, arrangement, complexity and density'],
    ['chords', 'Chords', 'The progression of each section and the harmonic ending'],
    ['vocals', 'Singer', 'Voice, lyrics, vocal arc and backing vocals'],
    ['band', 'Band', 'Instruments, how they play and their effects'],
    ['lead', 'Lead & solos', 'Techniques, guitarist style and what the lead plays in each section']
  ];
  SG.open = function (init) {
    const { el, $ } = SDAW;
    init = init || {};
    // the last options of the dialog, but always a NEW idea (seed); the buttons next to "Idea" bring back
    // the last idea or the recipe saved in the current song. From the welcome screen: the chosen genre.
    let o = init.genre && SDAW.STYLES[init.genre] ? SG.genrePreset(init.genre)
      : SG.last && SDAW.STYLES[SG.last.genre] ? SDAW.deepCopy(SG.last) : SG.genrePreset(SDAW.store.song.style && SDAW.STYLES[SDAW.store.song.style] ? SDAW.store.song.style : 'Salsa');
    o.seed = SG.newSeed();
    if(SDAW.jazzStudio?.isJazz(o.genre)&&o.songType==='auto')o=SDAW.jazzStudio.nextIdea(o);
    if (init.genre) o = SG.startDefaults(o);   // the welcome style: its start options with this new idea
    if (!o.leadPlan) o.leadPlan = {};
    if (!o.extras) o.extras = [];
    if (!o.ending) o.ending = 'auto';
    const songGen = SDAW.store.song.gen && SDAW.store.song.gen.by === 'songgen' && SDAW.store.song.gen.opts && SDAW.STYLES[SDAW.store.song.gen.opts.genre] ? SDAW.store.song.gen : null;
    const body = el('div', { class: 'sg-body' });
    const close = () => back.remove();
    // style picker (like the Welcome screen): Genre · Band · Guitarist tabs + one alphabetical dropdown
    const styleGroups = SG.styleGroups();
    const PICK_KINDS = [['genre', 'Genre'], ['band', 'Band'], ['guitarist', 'Guitarist']];
    let pickKind = SG.groupOfStyle(o.genre);
    // 0.1.61 · the dialog is organised in steps (see SG.STEPS). The step shown survives every redraw.
    let step = 'style';
    // An arrangement preset may change instrumentation. Keep the selected
    // singer when switching styles and artists inside this dialog.
    let chosenSinger=false;
    function keepSinger(next){
      if(spanishInstrumentals.has(next.genre))return withVocalDefaults(next);
      if((next.genre==='Bolero'||next.genre==='Salsa')&&o.genre!==next.genre)chosenSinger=false;
      const fromBallad=SDAW.balladDuet.supports(o.genre),toBallad=SDAW.balladDuet.supports(next.genre);
      // 0.1.62: entering Ballad / Romantic Soul Ballad from another style → its own defaults (duet, Extended)
      if(toBallad&&!fromBallad){chosenSinger=false;return next;}
      // between the two ballad styles, or a new kind of ballad: keep what you chose (duet or not, voices, form)
      if(fromBallad&&toBallad){
        Object.assign(next,{balladDuet:!!o.balladDuet,vocals:o.vocals,realisticSinger:o.realisticSinger});
        if(o.balladDuet)next.duetSinger=o.duetSinger;else delete next.duetSinger;
        if(o.voice)next.voice=o.voice;
        if(SG.styleOf(next).structures?.[o.structure])next.structure=o.structure;
      }
      if(o.vocals==='singer'&&next.vocals==='singer'&&(next.genre!=='Salsa'||o.genre==='Salsa')){for(const k of ['backingStyle','backingCast'])if(o[k])next[k]=o[k];
        if(next.genre===o.genre||fromBallad&&toBallad){next.lyricLanguage=o.lyricLanguage;next.lyricsId=o.lyricsId;}
      }
      // 0.1.65 · your Lyric Sheet stays chosen when the style, artist or kind of song changes
      if(o.lyricSheet&&o.lyricsId==='sheet'&&next.vocals==='singer'){next.lyricSheet=o.lyricSheet;next.lyricsId='sheet';if(o.duetSinger)next.duetSinger=o.duetSinger;}
      if(!chosenSinger)return next;
      if(SDAW.CONFIG_VV?.voices.some(v=>v.id===o.realisticSinger))next.realisticSinger=o.realisticSinger;
      return next;
    }
    let keepDirector = o.director || null;   // the Part Director settings survive a change of genre / idea

    function render() { renderPanel(); SDAW.sortSelects(body); }
    function renderPanel() {
      if (o.director) keepDirector = o.director; else if (keepDirector) o.director = keepDirector;
      if (o.ref && !(SDAW.styleData && SDAW.styleData.artists[o.ref])) o.ref = '';
      const base = SDAW.STYLES[o.genre];
      if (base.band) o.ref = '';
      const st = SG.styleOf(o);
      if(leadTone(st,o) && o.guitarEngine!=='light' && o.tracks?.lead?.on!==false) SDAW.guitarRig?.warmJS?.();
      if (SG.chamberEngine(st)) SG.chamberEngine(st).prepare(o, st);
      // keep the scroll position of the step being edited (every change redraws the dialog)
      const oldPane = body.querySelector('.sg-pane');
      const lastScroll = oldPane ? { step: oldPane.dataset.step, top: oldPane.scrollTop } : null;
      body.innerHTML = '';
      /* ---- 0.1.61: one section per step. The old column variables (c1, c2, c3) now point at
         the section being filled, so every control is built by exactly the same code as before. ---- */
      const S = {};
      SG.STEPS.forEach(([k]) => { S[k] = el('div', { class: 'sg-step-body', 'data-step': k }); });
      S.idea = el('div', { class: 'sg-ideabar' });
      const endBox = el('div', { class: 'sg-endbox' });   // harmonic ending → shown in the Chords step
      let vocalStep = false;                               // the Singer step only exists with a singer
      /* ---- step 1: style ---- */
      let c1 = S.style;
      const inGroup = SG.groupOfStyle(o.genre) === pickKind;
      const styleSel = el('select', { class: 'sg-style', 'aria-label': 'Style', onchange: e => {
        if (!e.target.value) return;
        o = keepSinger(SG.genrePreset(e.target.value, o.seed));
        render(); } },
        (inGroup ? [] : [el('option', { value: '', selected: true }, { genre: 'Choose a genre…', band: 'Choose a band…', guitarist: 'Choose a guitarist…' }[pickKind])])
          .concat(pickKind === 'genre'
            ? styleGroups.genre.map(([fam, names]) => el('optgroup', { label: fam }, names.map(g => el('option', { value: g, selected: g === o.genre ? true : null }, g))))
            : styleGroups[pickKind].map(g => el('option', { value: g, selected: g === o.genre ? true : null }, g))));
      c1.appendChild(el('div', { class: 'ag-sub' }, 'Style'));
      c1.appendChild(el('div', { class: 'sg-pick' }, [
        el('div', { class: 'sg-kinds', role: 'tablist' }, PICK_KINDS.map(([k, l]) => el('button', {
          class: 'sg-kind' + (k === pickKind ? ' active' : ''), role: 'tab', 'aria-selected': k === pickKind ? 'true' : 'false',
          onclick: () => { pickKind = k; render(); } }, l))),
        styleSel
      ]));
      const chordSolo=!!st.jazz?.solo||o.songType==='classicSolo'||o.jazzFormat==='chordMelody';
      c1.appendChild(el('div', {class:'sg-desc'},st.jazz?st.jazz.name:st.desc));
      // reference artist: the band of the genre plays like a band of the reference library (styledata.js)
      // a band profile (bands.js): its kinds of song — each brings its own line-up, tempo, key, form and progressions
      if (base.types) {
        const cur = o.jazzFormat==='chordMelody'?'classicSolo':o.songType && base.types[o.songType] ? o.songType : 'auto';
        c1.appendChild(el('div', { class: 'ag-sub' }, st.classical ? 'Classical style' : base.jazzMenu?'Jazz style':o.genre==='Blues'?'Blues style':'🎤 Kind of song'));
        c1.appendChild(el('select', { class: 'sg-ref', 'aria-label':base.jazzMenu?'Jazz style':'Kind of song','data-order':base.jazzMenu?'keep':null, onchange: e => {
          const v = e.target.value;
          const next = SG.genrePreset(o.genre, o.seed, v === 'auto' && !base.balladFamily && !base.jazzMenu ? SG.typeOf(base, { seed: o.seed }) : v);
          if(base.jazzMenu){
            if(o.guitarEngine)next.guitarEngine=o.guitarEngine;
            if(next.jazzIdea&&SG.styleOf(next).structures[o.structure])next.structure=o.structure;
          }
          if(o.genre==='Blues'){
            if(o.melody)next.melody={...o.melody};
            for(const key of ['bluesExchange','entrance','changes','passage','closeStyle','showForm','balladSolo','balladTurn','lyricsId','esForm','lyricLanguage','vocals','choir','vocalArc','structure','leadPlan','backingStyle','backingCast'])
              if(o[key]!==undefined)next[key]=o[key];
          }
          if (st.classical) {
            if (SG.styleOf(next).structures[o.structure]) next.structure = o.structure;
            if (!SG.chamberEngine(st) && !SG.chamberEngine(SG.styleOf(next)) &&
                !base.types[v]?.tracks && !['fugue','quartet','latinGuitar','virtuosoPiano'].includes(st.type)) next.tracks = o.tracks;
          }
          if (SDAW.rockVoices?.supports(o)) Object.assign(next,{vocals:o.vocals,voice:o.voice,choir:o.choir,backingStyle:o.backingStyle,backingCast:o.backingCast,realisticSinger:o.realisticSinger,lyricsId:o.lyricsId,lyricLanguage:o.lyricLanguage,vocalArc:o.vocalArc});
          o = keepSinger(next);
          render(); } },
          (st.classical ? [] : [el('option', { value: 'auto', selected: cur === 'auto' ? true : null }, 'Pick a kind for this idea')]).concat(Object.keys(base.types).map(id => el('option', { value: id, selected: cur === id ? true : null }, base.types[id].n)))));
        c1.appendChild(el('div', { class: 'st-note sg-refnote' }, (cur === 'auto' ? 'This idea: ' + st.typeName + '. With Auto, the line-up, tempo, key and mode come with the kind of song the idea picks (your changes below apply when you choose a kind). ' : '') + (base.types[st.type].d || '')));
      }
      const refs = chordSolo || base.band || st.classical ? [] : SG.refArtists(o.genre);
      if (refs.length) {
        c1.appendChild(el('div', { class: 'ag-sub', 'data-help': 'Pick a band (★ = plays this genre) and the drums, bass, rhythm guitar, progressions and lead follow how that band really plays — learned from your Guitar Pro library.' }, '🎯 Reference artist'));
        c1.appendChild(el('select', { class: 'sg-ref', onchange: e => {
          const ref = e.target.value, ra = SDAW.styleData.artists[ref];
          if(o.genre==='Blues'&&(!ra||ra.genres?.includes('Blues')||SDAW.STYLES.Blues.melody.heroes.includes(ra.hero))){
            o.ref=ra?ref:'';
            o.melody.hero=ra?.hero||'auto';
          }else o=keepSinger(ra ? SG.artistPreset(o, ra.hero) : SG.genrePreset(o.genre, o.seed));
          if (ra && !SDAW.STYLES[o.genre].band && !(base.jazzMenu&&SDAW.jazzStudio.artists[ra.hero])) {
            o.ref = ref;
            o.tempo = ra.tempo?.[2] || o.tempo;
          }
          render(); } },
          [el('option', { value: '' }, 'None — the genre\'s own band')].concat(refs.map(r => el('option', { value: r.id, selected: o.ref === r.id ? true : null }, r.name + (r.fits ? ' ★' : '') + ' · ' + r.songs + ' songs')))));
        const ra = o.ref && SDAW.styleData.artists[o.ref];
        if (ra) {
          const tech = Object.entries(ra.lead.tech).filter(([, v]) => v >= 0.02).slice(0, 4).map(([k, v]) => k + ' ' + Math.round(v * 100) + '%').join(', ');
          const tun = Object.keys(ra.tuning)[0] || 'E standard';
          c1.appendChild(el('div', { class: 'st-note sg-refnote' }, 'Learned from ' + ra.songs + ' songs: ' + ra.tempo[0] + '–' + ra.tempo[1] + ' BPM (usual ' + ra.tempo[2] + '), ' + Math.round(ra.minor * 100) + '% in minor, tuning ' + tun +
            '. Lead: ' + ra.lead.notesPerBar + ' notes per bar, ' + tech + (ra.lead.triplets >= 0.15 ? ', many triplets' : '') + '. Drums, bass, rhythm guitar and the progressions (★ in the next column) follow the band; the lead plays ' + (SDAW.legends && SDAW.legends.HEROES[ra.hero] ? SDAW.legends.HEROES[ra.hero].name : 'the genre lead') + '. Patterns the band plays in several songs — never a copy of one song.'));
        }
      }
      /* ---- step 2: song & form ---- */
      c1 = S.form;
      c1.appendChild(el('div', { class: 'ag-sub' }, 'Key, tempo & form'));
      c1.appendChild(row('Key', el('div', { class: 'sg-inline' }, [
        el('select', { 'data-order': 'keep', onchange: e => { o.key = +e.target.value; render(); } }, SDAW.NOTE_NAMES.map((n, i) => el('option', { value: i, selected: i === o.key ? true : null }, SG.prefersFlats(i, o.mode) ? SDAW.FLAT_NAMES[i] : n))),
        el('select', { 'data-order': 'keep', onchange: e => { o.mode = e.target.value; o.progs = {}; render(); } }, [['major', 'Major'], ['minor', 'Minor']].map(([v, l]) => el('option', { value: v, selected: o.mode === v ? true : null }, l)))
      ])));
      c1.appendChild(row('Tempo', el('div', { class: 'sg-inline' }, [el('input', { type: 'number', min: 40, max: 240, value: o.tempo, style: { width: '80px' }, onchange: e => { o.tempo = +e.target.value || st.tempo[2]; } }), el('small', {}, (chordSolo&&!st.jazz?'70–140':st.tempo[0] + '–' + st.tempo[1]) + ' BPM' + (st.swing ? ' · swing ' + Math.round(st.swing * 100) + '%' : ''))])));
      c1.appendChild(row('Form', el('select', { 'data-order': 'keep', onchange: e => { o.structure = e.target.value; render(); } }, Object.keys(st.structures).map(k => el('option', { value: k, selected: o.structure === k ? true : null }, k)))));
      const baseForm = SG.parseStructure(st.structures[o.structure]);
      const sheetForm = !st.classical&&!chordSolo&&o.lyricsId==='sheet'&&SDAW.lyricSheet?.active(o);
      const secs = sheetForm?SDAW.lyricSheet.form(o):st.classical||chordSolo||SDAW.soneo.enabled(o)?baseForm:SDAW.arrangeFlow.form(SDAW.balladSolo.form(o,baseForm,!!SG.vocalPlan(o)),o);
      if(sheetForm)c1.appendChild(SDAW.lyricSheet.formNote(o));
      if(SDAW.jazzStudio?.eligible(o,st)&&secs.at(-1)?.type==='outro'){
        const n=SG.endingFor(o,st)?.bars.length||1;
        if(secs.at(-1).length<n)secs.at(-1).length=Math.ceil(n/2)*2;
      }
      if(!st.classical&&!chordSolo)c1.appendChild(SDAW.arrangeFlow.controls(o,row,render));
      c1.appendChild(el('div', { class: 'sg-form' }, secs.map(x => el('span', { style: { '--sc': SDAW.autogen.CONFIG.sectionColors[x.type] } }, x.name + ' ' + x.length))));
      // ending: the genre's own, the plain tonic, or one of the classic jazz endings
      const endList = SG.JAZZ_ENDINGS[o.mode === 'minor' ? 'minor' : 'major'];
      if (o.ending !== 'auto' && o.ending !== 'tonic' && o.ending !== 'jazz' && !endList.some(e => e.id === o.ending)) o.ending = 'auto';
      if (!st.classical) endBox.appendChild(row('Harmonic ending', el('select', { onchange: e => { o.ending = e.target.value; render(); } }, [
        ['auto', st.ending === 'jazz' ? 'Auto — a big jazz ending (changes with 🎲)' : 'Auto — on the tonic (the genre\'s way)'], ['tonic', 'Simple — last chord on the tonic'], ['jazz', 'Jazz ending — any (changes with 🎲)']]
        .concat(endList.map(e => [e.id, '🎷 ' + e.n])).map(([v, l]) => el('option', { value: v, selected: o.ending === v ? true : null }, l)))));
      const endSel = endList.find(e => e.id === o.ending);
      if (endSel) endBox.appendChild(el('div', { class: 'sg-chords' }, endSel.bars.slice(-secs[secs.length - 1].length).map(t => el('span', {}, t.split('-').map(h => SG.romanToName(h, o.key, SG.prefersFlats(o.key, o.mode))).join(' · ')))));
      if (!st.classical&&!chordSolo) {
        SDAW.balladSolo.picker(c1,o,row,render);
        // The full-song generator only offers vocals for supported styles and languages.
        const instrumental=spanishInstrumentals.has(o.genre);
        if(instrumental)withVocalDefaults(o);
        const canSing = !instrumental && SDAW.vocals && SDAW.vocals.supports(o.genre);
        if (!o.vocals) Object.assign(o, { vocals: 'instrumental', voice: 'auto', choir: 'auto' });
        // the vocal choice belongs to step 1: it decides whether the Singer step appears
        S.style.appendChild(el('div', { class: 'ag-sub', 'data-help': instrumental?'The lead instruments play the melody. English vocals stay off in this style.':'With a singer, the guitar or horns answer between phrases and take a solo. Each new idea changes the arrangement.' }, 'Vocals'));
        if (!canSing) S.style.appendChild(el('div', { class: 'st-note', style: { marginTop: 0, color: 'var(--text-dim)' } }, instrumental?'Instrumental · The lead instruments carry the melody. Vocals in this style are reserved for a future version.':o.genre + ' is generated instrumental: the lead instruments carry the melody.'));
        else {
          S.style.appendChild(segmented(SDAW.balladDuet.picker(o,row,render)));
          if (o.vocals !== 'singer') S.style.appendChild(el('div', { class: 'st-note sg-vnote' }, 'Instrumental · the lead instruments play the melody. Pick “With singer” to add the Singer step (voice, lyrics and backing vocals).'));
          if (o.vocals === 'singer') {
            /* ---- step 4: singer (only with a singer or a duet) ---- */
            vocalStep = true;
            c1 = S.vocals;
            S.style.appendChild(el('div', { class: 'st-note sg-vnote' }, (o.balladDuet ? 'Duet' : 'With singer') + ' · the voice, lyrics and backing vocals are in the Singer step.'));
            if (SDAW.vozViva && SDAW.lyrics) {
              withVocalDefaults(o);
              const spanish=o.lyricLanguage==='es-419';
              const resolved=resolveSinger(o),id=resolved.realisticSinger;
              const cast=SDAW.rockVoices?.plan(resolved);
              const duet=o.balladDuet&&SDAW.balladDuet.supports(o.genre);
              const pair=duet?['power01c','diva01j']:singersFor(o.genre,o.lyricLanguage);
              const automatic=defaultSinger(o.genre,o.lyricLanguage)==='auto'?(spanish&&o.genre==='Bolero'?'Auto · Voces masculinas de bolero':'Auto · '+pair.filter(id=>SDAW.d26.hasSinger(id)).map(id=>SDAW.vozViva.singer(id).name.split(spanish?' · ':' ')[0]).join(' / ')):null;
              c1.appendChild(row('Singing language',SDAW.latin.select(o.lyricLanguage,'Singing language',value=>{
                chosenSinger=false;SDAW.latin.change(o,value);render();
              })));
              if(spanish&&!SDAW.d26.hasSinger('latino06'))c1.appendChild(el('div',{class:'st-note ls-warn'},[
                'Spanish vocals need the local ES06 engine. You can edit lyrics here or choose instrumental playback. ',
                el('button',{class:'btn small',onclick:()=>{o.vocals='instrumental';o.balladDuet=false;render();}},'Use instrumental')
              ]));
              c1.appendChild(el('div',{class:'ag-sub'},duet?'Voices':'Voice'));
              c1.appendChild(row(duet?'Lead voice':'Singer',SDAW.vozViva.singerSelect(o.realisticSinger,value=>{
                chosenSinger=value!=='auto';o.realisticSinger=value;delete o.autoSinger;render();
              },'Singing sound',automatic,o.lyricLanguage)));
              c1.appendChild(SDAW.vozViva.guide(id));
              if(duet)SDAW.balladDuet.partnerPicker(c1,o,id,row,render);
              if(spanish&&(SDAW.desktop?.info?.latin10||SDAW.latin.pr10(id,o.esDiction))){
                c1.appendChild(row('Dicción',SDAW.latin.diction(id,o.esDiction,v=>{o.esDiction=v;render()},false,true)));
                if(o.esDiction==='pr10q')c1.appendChild(el('div',{class:'st-note'},'Compara hasta tres tomas por frase. La preparación tarda más.'));
              }
              const detail=spanish?(SDAW.latin.pr10(id,o.esDiction)?'Español de Puerto Rico · ES10. ':id==='latino06'?'Español latino · Clara ES06. ':SDAW.latin.es09(id)?'Español latino · ES09. ':SDAW.latin.esOnly(id)?'Español latino · ES08. ':'ES06 · Spanish with this voice is experimental. '):o.realisticSinger==='auto'?'':
                id==='power01c'?'Power · open vowels and expressive highs. ':
                id==='blues02c'?'Blues · gritty lead and strong highs. ':
                id==='soul01'?(o.genre==='Blues'?'Soul · full blues highs. ':'Soul · lyrical phrasing. '):
                id==='p03b'?'Pop · Follows the phrasing and intensity. ':
                SDAW.vozViva.studioSinger(id)?'Natural · follows the register of each phrase. ':'Studio · ';
              const automaticLabel=o.realisticSinger==='auto';
              const note=(!spanish||SDAW.d26.hasSinger('latino06'))&&SDAW.d26.hasSinger(id)?detail+(SDAW.settings.voiceOptions().early&&SDAW.desktop?.on?'The lead starts rendering after generation.':'Play prepares the lead locally.')+' Save to keep the take.':'New takes need the local Windows profile. Saved performances play here.';
              c1.appendChild(el('div',{class:'st-note','data-d26-hint':'1',style:{color:'var(--text-dim)'}},[
                automaticLabel?el('strong',{style:{display:'block',color:'var(--accent-2)'}},'This idea · '+SDAW.vozViva.singer(id).name):null,
                (automaticLabel?'Each new idea picks one of the available singers. ':'')+note
              ]));
              if(cast&&!automaticLabel)c1.appendChild(el('div',{class:'st-note'},SDAW.rockVoices.describe(cast)));
              else if(cast)c1.appendChild(el('div',{class:'st-note'},'Vocal range · '+cast.range.map(n=>SDAW.NOTE_NAMES[n%12]+(Math.floor(n/12)-1)).join('–')));

                const choices = SDAW.latin.bank(o.lyricLanguage).slice().sort((a,b) => a.title.localeCompare(b.title,o.lyricLanguage));
                c1.appendChild(el('div',{class:'ag-sub'},'Lyrics & interpretation'));
                c1.appendChild(row(spanish?'Letra en español':'English lyrics', el('select', { 'aria-label': spanish?'Generated Spanish lyrics':'Generated English lyrics', 'data-order': 'keep', onchange: e => {
                    // 0.1.65 · "My own lyrics" opens the Lyric Sheet; any other choice stops using it
                    if(e.target.value==='sheet'&&SDAW.lyricSheet){SDAW.lyricSheet.pick(o,render);return;}
                    const had=o.lyricsId==='sheet';o.lyricsId = e.target.value;delete o.lyricSheet;if(o.genre==='Blues'||o.genre==='Bolero'||had)render(); } },
                  [el('option', { value: 'auto', selected: !o.lyricsId || o.lyricsId === 'auto' ? true : null }, 'Auto — an original lyric for this idea'),
                  ...(SDAW.lyricSheet?.supports(o)?[el('option',{value:'sheet',selected:o.lyricsId==='sheet'?true:null},'My own lyrics · Lyric Sheet…')]:[]),...(spanish?[]:[el('option',{value:'alternate',selected:o.lyricsId==='alternate'?true:null},'Auto · Collection 2 · Lines 2 & 4 (300)'),el('option',{value:'pairs',selected:o.lyricsId==='pairs'?true:null},'Auto · Collection 1 · Mixed rhymes (300)')]),el('option',{value:'off',selected:o.lyricsId==='off'?true:null},'Vowels only')].concat(choices.map(e => el('option', { value: e.id, selected: o.lyricsId === e.id ? true : null }, e.title + ' · ' + SDAW.latin.theme(e) + (spanish?'':e.rhyme==='xAxA'?' · 2 & 4':' · Mixed')))))));
                c1.appendChild(SDAW.lyricCatalog.button(chosen=>{const lang=SDAW.latin.fromId(chosen);delete o.lyricSheet;SDAW.latin.change(o,lang,lang!==o.lyricLanguage);o.lyricsId=chosen;render();}));
                if(SDAW.lyricSheet)SDAW.lyricSheet.rows(c1,o,id,row,render);
                if(spanish&&o.genre==='Bolero'&&o.lyricsId!=='sheet'&&o.lyricsId!=='off'){
                  const forms=[['auto','Automática · estrofas y regreso del coro'],['story','Historia ampliada'],['reprise','Repetir versos y coro'],['original','Breve · texto original']];
                  c1.appendChild(row('Forma de la letra',el('select',{'aria-label':'Forma de la letra','data-order':'keep',onchange:e=>{o.esForm=e.target.value;}},forms.map(([value,label])=>el('option',{value,selected:(o.esForm||'auto')===value?true:null},label)))));
                }
                c1.appendChild(row('Vocal arc', el('select', { 'aria-label':'Generated vocal arc', 'data-order':'keep', onchange:e=>{o.vocalArc=e.target.value;} }, [['off','Original interpretation'],['natural','Natural build and release'],['dramatic','Dramatic climax']].map(([value,label])=>el('option',{value,selected:(o.vocalArc||'natural')===value?true:null},label)))));
                c1.appendChild(el('div', { class: 'st-note' }, choices.length+(spanish?' letras en español.':' original English lyrics.')+' Edit the words under the vocal notes with ♪ Lyrics.'));
            }
            c1.appendChild(el('div',{class:'ag-sub'},'Backing vocals'));
            for(const field of SDAW.backingVocals.rows(o,row,render))c1.appendChild(field);
          }
        }
        c1 = S.form;
      }
      c1.appendChild(row('Complexity', slider('complexity', v => v < 0.3 ? 'Simple' : v < 0.7 ? 'Normal' : 'Advanced')));
      c1.appendChild(row('Density', slider('density', v => v < 0.3 ? 'Sparse' : v < 0.7 ? 'Medium' : 'Busy')));
      function jazzIdea(){
        if(!base.jazzMenu)return false;
        if(o.songType==='auto'||!o.songType)o=keepSinger(SDAW.jazzStudio.nextIdea(o));
        render();return true;
      }
      const seedIn = el('input', { type: 'number', min: 1, value: o.seed, style: { width: '80px' }, onchange: e => { o.seed = +e.target.value || 1; if(jazzIdea())return; if (o.genre==='Blues'||o.genre==='Bolero'||SG.chamberEngine(st)||o.realisticSinger==='auto') render(); } });
      S.idea.appendChild(row('Idea', el('div', { class: 'sg-inline', 'data-help': 'Every new song is a new idea. The idea number is saved in the song: the same options with the same idea rebuild the same song.' }, [seedIn,
        el('button', { class: 'btn small', 'data-help': 'A new composition with the same options', onclick: () => { o.seed = SG.newSeed(); seedIn.value = o.seed; if(jazzIdea())return; if (SG.chamberEngine(st)) { SG.chamberEngine(st).varyDefaults?.(o, st); render(); return; } if (base.types && !(o.songType && base.types[o.songType])) { o = SG.startDefaults(Object.assign(SG.variedDefaults(o.genre, o.seed), { songType: 'auto', complexity: o.complexity, density: o.density, structure: o.structure, extras: o.extras, ending: o.ending, entrance:o.entrance, passage:o.passage, closeStyle:o.closeStyle, changes:o.changes, bluesExchange:o.bluesExchange, showForm:o.showForm, balladSolo:o.balladSolo, balladTurn:o.balladTurn, balladDuet:o.balladDuet, duetSinger:o.duetSinger, vocals:o.vocals, voice:o.voice, choir:o.choir, backingStyle:o.backingStyle, backingCast:o.backingCast, realisticSinger: o.realisticSinger, lyricsId: o.lyricsId, esForm:o.esForm, vocalArc: o.vocalArc })); render(); } else if(o.genre==='Blues'||o.genre==='Bolero'||o.realisticSinger==='auto') render(); } }, '🎲 New idea'),
        SG.last && SG.last.seed ? el('button', { class: 'btn small', 'data-help': 'Use again the idea (seed) of the last generated song: same options + same idea = the same song', onclick: () => { o.seed = SG.last.seed; seedIn.value = o.seed; if(jazzIdea())return; if (o.genre==='Blues'||o.genre==='Bolero'||SG.chamberEngine(st)||o.realisticSinger==='auto') render(); } }, '↺ Last #' + SG.last.seed) : null,
        songGen ? el('button', { class: 'btn small', 'data-help': 'Load every option and the idea saved in the current song (to rebuild it or make a variation)', onclick: () => { o = Object.assign(SG.defaults(songGen.opts.genre, songGen.seed), SDAW.deepCopy(songGen.opts)); if(o.autoSinger&&defaultSinger(o.genre)==='auto')o.realisticSinger='auto'; chosenSinger=!!o.realisticSinger&&o.realisticSinger!=='auto'; pickKind=SG.groupOfStyle(o.genre); render(); } }, '📄 This song #' + songGen.seed) : null])));

      /* ---- step 3: chords (progressions + harmonic ending) ---- */
      const c2 = S.chords;
      const chamberSections = st.classical ? el('div', {}) : null;
      // classical styles: their chamber arrangement gets its own step (the Lead step is not used by them)
      if (chamberSections) SDAW.classical.controls(S.lead, chamberSections, o, st, secs, row, render);
      if (!st.profile?.christmas) c2.appendChild(el('div', { class: 'ag-sub', 'data-help': 'Intro and Outro take their own progressions (turnarounds, endings) or reuse the chorus and end on the tonic.' + (o.genre === 'Blues' ? ' Blues uses few progressions: the 12-bar form is the genre.' : '') },
        'Progressions · ' + o.genre));
      const groups = [...new Set(secs.map(x => SG.groupOf(x.type)))].filter(g => !st.profile?.christmas && (SG.chamberEngine(st) || (st.bolero&&!st.ref||((g !== 'intro'||['Jazz','Blues'].includes(o.genre)) && g !== 'outro'))));
      const previewLens = Object.fromEntries(groups.map(g =>
        [g, Math.max(...secs.filter(sec => SG.groupOf(sec.type) === g).map(sec => sec.length))]));
      const harmonyPreview = st.bolero&&!st.ref||SG.chamberEngine(st)||st.jazz&&!st.ref
        ? SG.chooseProgs(st, o.mode, o.progs, o.seed || 1, previewLens, o.chamber) : null;
      const flats = SG.prefersFlats(o.key, o.mode);
      groups.forEach(g => {
        const list = SG.progsFor(st, g, o.mode);
        const sel = el('select', { 'data-help': list.length ? list.length + ' progressions of the genre for this section' : 'Generic progression (none tagged for this section)', onchange: e => { o.progs[g] = e.target.value; render(); } },
          [el('option', { value: 'auto' }, 'Auto — the program chooses')].concat(list.map(p => el('option', { value: p.c, selected: o.progs[g] === p.c ? true : null }, p.n))));
        const cur = o.progs[g] && o.progs[g] !== 'auto' ? o.progs[g] : null;
        const shown = cur || harmonyPreview?.[g];
        // one line per section; the chords appear only when a progression is chosen
        c2.appendChild(el('div', { class: 'sg-prog' + (cur ? ' chosen' : '') }, [
          el('b', {}, (st.classical ? { intro: 'Introduction', verse: 'Exposition', chorus: 'Return', pre: 'Answer', bridge: 'Development', solo: 'Episode / Cadenza', outro: 'Coda' } : { intro:'Intro',verse: base.jazzMenu?'Head':'Verse', chorus: 'Chorus', pre: 'Pre-Chorus', bridge: 'Bridge', solo: base.jazzMenu||['Blues','Jazz'].includes(o.genre)?'Solo':'Solo / Mambo / Jaleo' })[g] || g), sel,
          shown ? el('div', { class: 'sg-chords', title: cur ? 'Your chosen progression' : 'Automatic progression for this idea' }, shown.split(' ').map(t => el('span', {}, t + ' → ' + t.split('-').map(h => SG.romanToName(h, o.key, flats)).join('·')))) : null]));
      });
      if (!st.classical&&!chordSolo) {
        if(o.genre==='Blues')c2.appendChild(SDAW.bluesSong.preview(o,secs,st,previewLens));
        // Lead options: melody techniques, the guitarist style and what the lead plays per section — folded by default
        const heroName = SDAW.legends && SDAW.legends.HEROES[o.melody.hero] ? SDAW.legends.HEROES[o.melody.hero].name : 'Auto';
        // 0.1.61: the lead options have their own step (step 6) instead of a folded block
        const lead = S.lead;
        lead.appendChild(el('div', { class: 'st-note sg-step-intro' }, 'Everything on Auto works well — change only what you want to control. Lead guitar style now: ' + heroName + '.'));
        lead.appendChild(el('div', { class: 'ag-sub', 'data-help': 'The program decides where each one fits: runs in solos and climaxes, triplets in answers and pickups, bends in choruses and solos, harmonics on calm endings, slides into phrases…' }, 'Melody — what the lead may use'));
        const M = [['complex', 'Complex lines (leaps, 16ths, variations)'], ['fast', 'Fast runs'], ['triplets', 'Triplets'], ['modes', 'Mix modes / scales per section'], ['slides', 'Slides'], ['harmonics', 'Harmonics (guitar)'], ['bends', 'Bends'], ['vibrato', 'Vibrato']];
        lead.appendChild(el('div', { class: 'sg-mel' }, M.map(([k, l]) => el('label', { class: 'ag-check-opt' }, [el('input', { type: 'checkbox', checked: o.melody[k] ? true : null, onchange: e => { o.melody[k] = e.target.checked; } }), l]))));

        // lead guitar "in the style of" a great guitarist (legends.js)
        if (SDAW.legends) {
          const heroSel = el('select', { onchange: e => {
            const id=e.target.value;
            if(o.genre==='Blues'&&(['auto','off'].includes(id)||SDAW.STYLES.Blues.melody.heroes.includes(id)))o.melody.hero=id;
            else o=keepSinger(SG.artistPreset(o,id));
            render(); } },
            SDAW.legends.options(st).map(([v, l]) => el('option', { value: v, selected: (o.melody.hero || 'auto') === v ? true : null }, l)));
          lead.appendChild(el('div', { class: 'ag-sub', 'data-help': 'When the lead instrument is a guitar, its solos and melodies use the scales, techniques and phrasing of a guitarist of the genre (★). Original phrases over your chords — not copies of recorded solos. The rhythm guitar has its own styles in the band list (riffs, shuffles…).' }, '🎸 Lead guitar in the style of'));
          lead.appendChild(heroSel);
          const hh = SDAW.legends.HEROES[o.melody.hero];
          if (hh) lead.appendChild(el('div', { class: 'st-note', style: { marginTop: '4px' } }, hh.name + ': ' + hh.tag + '.'));
        }

        // the lead in every section of the form: a theme, a solo, a riff, answers or silence
        lead.appendChild(el('div', { class: 'ag-sub', 'data-help': 'Solo = the same dynamics as the solos (fast scales, licks, riffs, bends) from the first verse — for instrumental songs. With a singer, the lead keeps to the breaths of the voice in the sung sections.' }, '🎼 Lead — what it plays in each section'));
        const presetOf = () => Object.keys(SG.LEAD_PRESETS).find(k => { const pl = SG.LEAD_PRESETS[k].plan; return SG.LEAD_SECTIONS.every(([sk]) => (pl[sk] || 'auto') === (o.leadPlan[sk] || 'auto')); }) || 'custom';
        lead.appendChild(el('select', { class: 'sg-lp-preset', onchange: e => { if (SG.LEAD_PRESETS[e.target.value]) o.leadPlan = Object.assign({}, SG.LEAD_PRESETS[e.target.value].plan); render(); } },
          Object.keys(SG.LEAD_PRESETS).map(k => el('option', { value: k, selected: presetOf() === k ? true : null }, SG.LEAD_PRESETS[k].n)).concat([el('option', { value: 'custom', selected: presetOf() === 'custom' ? true : null }, 'Custom (choose below)')])));
        const inForm = new Set(secs.map(x => x.type === 'part' ? 'verse' : x.type));
        lead.appendChild(el('div', { class: 'sg-lp' }, SG.LEAD_SECTIONS.filter(([k]) => inForm.has(k)).map(([k, l]) => el('label', { class: 'sg-lp-row' }, [el('span', {}, l),
          el('select', { onchange: e => { o.leadPlan[k] = e.target.value; render(); } }, SG.LEAD_MODES.map(([v, t]) => el('option', { value: v, selected: (o.leadPlan[k] || 'auto') === v ? true : null }, t)))]))));
      }

      // the harmonic ending closes the Chords step
      if (endBox.childNodes.length) { c2.appendChild(el('div', { class: 'ag-sub' }, 'Ending')); c2.appendChild(endBox); }

      /* ---- step 5: band ---- */
      const c3 = S.band;
      // Part Director (partdirector.js): every instrument in every section, harmony and climate
      if(chordSolo){
        c3.appendChild(el('div',{class:'ag-sub'},'Solo guitar · one track'));
        c3.appendChild(row('Texture',el('select',{'aria-label':'Chord melody texture',onchange:e=>o.jazzTexture=e.target.value},
        [['balanced','Melody & chords'],['space','More space'],['walk','Moving bass']].map(([v,n])=>el('option',{value:v,selected:(o.jazzTexture||'balanced')===v?true:null},n)))));
        c3.appendChild(row('Guitar',el('select',{onchange:e=>o.guitarEngine=e.target.value},[['rig',st.jazz?.id==='soloBossa'?'Nylon · Guitar Rig':'Hollow body · Guitar Rig'],['light','Light synth']].map(([v,n])=>el('option',{value:v,selected:(o.guitarEngine||'rig')===v?true:null},n)))));
        c3.appendChild(el('p',{class:'st-note'},'Open Score + Tab to follow both voices. The bass uses voice 2. The top line and inner chords use voice 1. Choose a group in Jazz style to edit the full band.'));
        layout(S, st, vocalStep, chordSolo, lastScroll);return;
      }
      if (SDAW.director) c3.appendChild(SDAW.director.panelButton(o, st, secs, render));
      c3.appendChild(el('div', { class: 'ag-sub' }, st.classical ? 'Chamber instruments and effects' : 'Band — instruments, how they play, effects'));
      if (st.tracks.some(sp => SG.rigModelFor(o.tracks[sp.id] ? o.tracks[sp.id].inst : sp.inst, sp.fx))) {
        const rigOk = SG.rigAvailable();
        c3.appendChild(row('🎸 Guitars', el('select', { disabled: rigOk ? null : true, onchange: e => { o.guitarEngine = e.target.value; } }, [
          el('option', { value: 'rig', selected: (o.guitarEngine || 'rig') === 'rig' && rigOk ? true : null }, 'Guitar Rig — real recordings, real amps'),
          el('option', { value: 'light', selected: o.guitarEngine === 'light' || !rigOk ? true : null }, 'Light synth (old guitar engine)')])));
        c3.appendChild(el('div', { class: 'st-note', style: { marginTop: 0 } }, rigOk
          ? (leadTone(st,o)?(leadTone(st,o)==='blues'?'Blues HH · touch-sensitive lead':'JS Double Cut HH · rock lead')+' by default. Change the instrument or FX to override.':'Real guitars through the amp and effects of the FX column.')
          : 'Guitar Rig is not available in this browser (needs AudioWorklet: Chrome / Edge) — the light guitars play.'));
      }
      const tbl = el('div', { class: 'sg-tracks' });
      st.tracks.forEach(sp => {
        const tr = o.tracks[sp.id];
        const alt = sp.role === 'drums' ? [sp.inst] : (sp.alternatives || SDAW.STYLE_ALT[sp.alt] || (sp.role === 'bass' ? SDAW.STYLE_ALT.bass : [sp.inst]));
        const insts = [...new Set([sp.inst].concat(alt))];
        const ico = st.classical ? ({ piano: '🎹', guitar: '🎸', harp: '🪉' })[sp.id] || '🎻' : sp.role === 'drums' ? '🥁' : sp.role === 'bass' ? '🎸' : ['melody', 'horns', 'horn2', 'counter'].includes(sp.role) ? '🎺' : '🎹';
        tbl.appendChild(el('div', { class: 'sg-track' + (tr.on ? '' : ' off') }, [
          el('label', { class: 'sg-tname' }, [el('input', { type: 'checkbox', checked: tr.on ? true : null, onchange: e => {
            tr.on = e.target.checked;
            if (st.profile?.romantic) o.chamber.ensemble = 'manual';
            if (st.profile?.symphonic) o.chamber.orchestra = 'custom';
            render();
          } }), el('span', {}, ico + ' ' + sp.name)]),
          el('select', { title: 'Instrument', disabled: sp.role === 'drums' ? true : null, onchange: e => { tr.inst = e.target.value; tr.manualRig=true; if(o.genre==='Blues')render(); } }, insts.map(n => el('option', { value: n, selected: tr.inst === n ? true : null }, n))),
          sp.plays ? el('select', { title: 'How it plays', onchange: e => { tr.play = e.target.value; } }, sp.plays.map(pl => el('option', { value: pl, selected: tr.play === pl ? true : null }, PLAY_LABEL[pl] || pl)))
            : el('span', { class: 'sg-role' }, st.classical ? '' : ROLE_LABEL[sp.role] || sp.role),
          el('select', { title: 'Effects', onchange: e => { tr.fx = e.target.value; tr.manualRig=true; } }, Object.keys(SG.FX).map(n => el('option', { value: n, selected: tr.fx === n ? true : null }, n)))
        ]));
      });
      // extra instruments chosen by the user (they join the band of this song)
      o.extras.forEach((x, i) => {
        const K = SG.EXTRA_KINDS[x.kind], perc = /^perc:/.test(x.kind);
        const label = perc ? (SG.percussionList().find(p => p.id === x.kind) || { n: x.inst }).n : x.inst + ' · ' + (K ? K.n : x.kind);
        tbl.appendChild(el('div', { class: 'sg-track sg-extra' }, [
          el('span', { class: 'sg-tname' }, (perc ? '🪘 ' : '✚ ') + label),
          el('button', { class: 'btn small', title: 'Remove', onclick: () => { o.extras.splice(i, 1); render(); } }, '✕')]));
      });
      c3.appendChild(tbl);
      if (chamberSections) c3.appendChild(chamberSections);
      if (!st.classical) {
        const kinds = [['', '＋ Add an instrument…']].concat(Object.keys(SG.EXTRA_KINDS).filter(k => !SG.EXTRA_KINDS[k].needsLead || st.tracks.some(t => t.lead)).map(k => [k, SG.EXTRA_KINDS[k].n])).concat([['perc', 'Percussion (güiro, congas, bongó, maracas…)']]);
        const kindSel = el('select', { onchange: () => fillInst() }, kinds.map(([v, l]) => el('option', { value: v }, l)));
        const instSel = el('select', {});
        function fillInst() {
          const k = kindSel.value; instSel.innerHTML = '';
          const list = !k ? [] : k === 'perc' ? SG.percussionList().map(p => [p.id, p.n]) : (SDAW.STYLE_ALT[SG.EXTRA_KINDS[k].list] || []).map(n => [n, n]);
          list.forEach(([v, l]) => instSel.appendChild(el('option', { value: v }, l)));
          instSel.disabled = !list.length;
        }
        fillInst();
        c3.appendChild(el('div', { class: 'sg-add' }, [kindSel, instSel, el('button', { class: 'btn small primary', onclick: () => {
          const k = kindSel.value; if (!k || !instSel.value) return SDAW.toast('Choose what to add and the instrument');
          const id = 'x' + Date.now().toString(36) + o.extras.length;
          if (k === 'perc') { const pc = SG.percussionList().find(p => p.id === instSel.value); o.extras.push({ id, kind: pc.id, inst: pc.inst }); }
          else o.extras.push({ id, kind: k, inst: instSel.value });
          render();
        } }, 'Add')]));
        c3.appendChild(el('div', { class: 'st-note', style: { marginTop: '4px' } }, 'Add a sax counter-melody, a trumpet in thirds with the lead, a pad or a güiro.'+(spanishInstrumentals.has(o.genre)||!SDAW.vocals?.supports(o.genre)?'':' Choose the singer in step 1 (Style → Vocals).')));
      }
      layout(S, st, vocalStep, chordSolo, lastScroll);
    }
    /* ---- 0.1.61 · step layout: a list of steps on the left, one step at a time on the right ---- */
    function layout(S, st, vocalStep, chordSolo, lastScroll) {
      const visible = SG.STEPS.filter(([k]) => S[k].childNodes.length && (k !== 'vocals' || vocalStep));
      if (!visible.some(([k]) => k === step)) step = 'style';
      const title = k => k === 'lead' && st.classical ? 'Arrangement' : SG.STEPS.find(x => x[0] === k)[1];
      const hint = k => k === 'lead' && st.classical ? 'Lead instrument, interaction, meter and the role of each instrument' : SG.STEPS.find(x => x[0] === k)[2];
      const nav = el('nav', { class: 'sg-steps', 'aria-label': 'Steps' });
      const pane = el('div', { class: 'sg-pane', 'data-step': step });
      const head = el('div', { class: 'sg-step-head' });
      const backBtn = el('button', { class: 'btn', onclick: () => go(-1) }, '← Back');
      const next = el('button', { class: 'btn primary sg-next', onclick: () => go(1) });
      const last = el('span', { class: 'sg-last' }, 'Last step · press Generate when you are ready.');
      const buttons = visible.map(([k], i) => el('button', { class: 'sg-stepbtn', type: 'button', 'data-step': k, onclick: () => show(k) }, [
        el('span', { class: 'sg-stepnum' }, String(i + 1)),
        el('span', { class: 'sg-steptxt' }, [el('b', {}, title(k)), el('small', {}, stepSummary(k, st, chordSolo))])]));
      nav.append(...buttons, el('div', { class: 'sg-steps-note' }, 'Every step starts with good automatic choices. You can generate at any step.'));
      visible.forEach(([k]) => pane.appendChild(S[k]));
      function show(k, keepTop) {
        step = k; pane.dataset.step = k;
        const i = visible.findIndex(x => x[0] === k);
        buttons.forEach((b, j) => { b.classList.toggle('active', j === i); b.classList.toggle('done', j < i); b.setAttribute('aria-current', j === i ? 'step' : 'false'); });
        visible.forEach(([v]) => { S[v].hidden = v !== k; });
        head.replaceChildren(el('div', { class: 'sg-step-of' }, 'Step ' + (i + 1) + ' of ' + visible.length), el('h3', {}, title(k)), el('p', {}, hint(k)));
        backBtn.disabled = i === 0;
        const nx = visible[i + 1];
        next.hidden = !nx; last.hidden = !!nx;
        if (nx) next.textContent = 'Next · ' + title(nx[0]) + ' →';
        if (!keepTop) pane.scrollTop = 0;
      }
      function go(d) { const i = visible.findIndex(x => x[0] === step), nx = visible[i + d]; if (nx) show(nx[0]); }
      body.append(nav, el('div', { class: 'sg-main' }, [S.idea, head, pane, el('div', { class: 'sg-stepnav' }, [backBtn, el('span', { class: 'spacer' }), last, next])]));
      show(step, true);
      if (lastScroll && lastScroll.step === step) pane.scrollTop = lastScroll.top;
    }
    // one-line summary of what each step has chosen (shown under the step name)
    function stepSummary(k, st, chordSolo) {
      try {
        if (k === 'style') {
          const kind = SDAW.STYLES[o.genre].types && st.typeName ? ' · ' + st.typeName : '';
          const voice = chordSolo || st.classical ? '' : o.vocals === 'singer' ? (o.balladDuet && SDAW.balladDuet.supports(o.genre) ? ' · duet' : ' · with singer') : ' · instrumental';
          return o.genre + kind + voice;
        }
        if (k === 'form') return (SG.prefersFlats(o.key, o.mode) ? SDAW.FLAT_NAMES : SDAW.NOTE_NAMES)[o.key] + ' ' + o.mode + ' · ' + o.tempo + ' BPM · ' + o.structure;
        if (k === 'chords') { const n = Object.values(o.progs || {}).filter(v => v && v !== 'auto').length; return (n ? n + ' chosen by you' : 'Automatic progressions') + (o.ending && o.ending !== 'auto' ? ' · custom ending' : ''); }
        if (k === 'vocals') {
          const name = !o.realisticSinger || o.realisticSinger === 'auto' ? 'Auto singer' : SDAW.vozViva.singer(o.realisticSinger).name;
          return name + (o.balladDuet ? ' + second voice' : '') + (o.choir === 'none' ? ' · no backing' : ' · backing vocals');
        }
        if (k === 'band') { const n = Object.values(o.tracks || {}).filter(t => t && t.on).length + (o.extras || []).length; return n + ' instrument' + (n === 1 ? '' : 's'); }
        if (k === 'lead') return st.classical ? ({ solo: 'Fixed lead', dialogue: 'Call and response', rotate: 'Lead rotates by section', imitation: 'Imitative counterpoint' })[o.chamber && o.chamber.interaction] || 'Chamber roles' : 'Style: ' + (SDAW.legends && SDAW.legends.HEROES[o.melody.hero] ? SDAW.legends.HEROES[o.melody.hero].name : 'Auto');
      } catch (err) { /* a summary must never break the dialog */ }
      return '';
    }
    // a select shown as large buttons (the select stays in the page and keeps its own logic)
    function segmented(rowEl) {
      const sel = rowEl && rowEl.querySelector && rowEl.querySelector('select');
      if (!sel) return rowEl;
      sel.classList.add('sg-seg-native');
      sel.tabIndex = -1;
      const seg = el('div', { class: 'sg-seg', role: 'radiogroup', 'aria-label': sel.getAttribute('aria-label') || 'Choice' }, [...sel.options].map(opt => {
        const m = /^(.*?)\s*[(·]\s*(.*?)\)?$/.exec(opt.textContent) || [0, opt.textContent, ''];
        return el('button', { type: 'button', class: 'sg-seg-btn' + (opt.selected ? ' active' : ''), role: 'radio', 'aria-checked': opt.selected ? 'true' : 'false',
          onclick: () => { if (sel.value === opt.value) return; sel.value = opt.value; sel.dispatchEvent(new Event('change')); } },
          [el('b', {}, m[1]), m[2] ? el('small', {}, m[2]) : null]);
      }));
      return el('div', { class: 'sg-vchoice' }, [seg, rowEl]);
    }
    function row(label, ctrl) { return el('div', { class: 'st-row ag-row' }, [el('label', {}, label), ctrl, el('span')]); }
    function slider(key, fmt) {
      const val = el('span', { class: 'st-val' }, fmt(o[key]));
      return el('div', { class: 'ag-slider' }, [el('input', { type: 'range', min: 0, max: 1, step: 0.05, value: o[key], oninput: e => { o[key] = parseFloat(e.target.value); val.textContent = fmt(o[key]); } }), val]);
    }

    const back = el('div', { class: 'modal-back', onmousedown: e => { if (e.target === back) close(); } }, [
      el('div', { class: 'modal sg-modal' }, [
        el('button', { class: 'close', onclick: close }, '×'),
        el('h2', { style: { margin: '0 0 4px' } }, '✨ Auto Generate Full Song'),
        el('div', { class: 'st-note sg-sub', style: { marginTop: 0 } }, 'Go through the steps in order or jump to any of them. Every instrument is generated with the rhythm, voicings and sound of the genre, section by section.'),
        body,
        el('div', { class: 'ag-foot' }, [
          el('span', { class: 'sg-warn' }, init.genre ? 'A new song with everything you chose — every instrument stays editable.' : '⚠ Replaces every track of the current song (Ctrl+Z restores it).'),
          el('span', { class: 'spacer' }),
          el('button', { class: 'btn', onclick: close }, 'Cancel'),
          el('button', { class: 'btn primary ag-go', onclick: async () => {
            if (SDAW.STYLES[o.genre].classical && !Object.values(o.tracks).some(t => t.on)) {
              SDAW.toast('Select at least one instrument');
              return;
            }
            // 0.1.65 · a Lyric Sheet: check its words (and keep their pronunciations) before closing
            if (o.lyricsId === 'sheet' && SDAW.lyricSheet?.active(o)) {
              try { await SDAW.lyricSheet.ready(o); } catch (e) { SDAW.toast('Lyric Sheet · ' + (e.message || e)); step = 'vocals'; render(); return; }
            }
            SG.last = SDAW.deepCopy(o); close(); setTimeout(() => { SG.generateFullSong(o); if (init.onDone) init.onDone(); }, 20); } }, init.genre ? '✨ Create the song' : '✨ Generate Full Song')
        ])
      ])
    ]);
    $('#modalRoot').appendChild(back);
    render();
  };
  const PLAY_LABEL = { mix: 'Mix (decides per section)', chords: 'Chords (rhythm)', arp: 'Arpeggio', pad: 'Pad (sustained)', montuno: 'Montuno (blocks in octaves)', jazz: 'Jazz comping (rootless)',
    'montuno-light': 'Montuno light (few hits)', strum: 'Strumming', power: 'Power chords', funk: 'Funk scratch', boomchick: 'Bass + strum (boom-chick)', bossa: 'Bossa nova', shuffle: 'Blues shuffle',
    style: 'Genre pattern', roots: 'Roots', '8ths': 'Straight 8ths', walking: 'Walking bass', boogie: 'Boogie', tumbao: 'Tumbao (anticipated)',
    riffs: 'Riffs (2-bar figures)', answers: 'Answers (call & response)', harmony: '2nd voice in 3rds/6ths', unison: 'Octave unison' };
  const ROLE_LABEL = { drums: 'Rhythm of the genre', melody: 'Lead melody', counter: 'Counter-melody', horns: 'Riffs', horn2: '2nd voice' };
  if (SDAW.legends) Object.assign(PLAY_LABEL, SDAW.legends.RHYTHMS);
  SG.PLAY_LABEL = PLAY_LABEL;

  /* ============================================ integration with the app == */
  // genre list of the whole program = the style library
  CONFIG.library.genres = Object.keys(SDAW.STYLES);
  // grooves / progressions shown in the Library come from the styles too
  Object.keys(SDAW.STYLES).forEach(g => {
    const st = SDAW.STYLES[g];
    const spec = SG.specFor({ type: 'drums' }, st, 'drums');
    if (spec && spec.pat) {
      const v = pick(spec.pat, 'verse') || {};
      const conv = s => (s || '').slice(0, 16).padEnd(16, '.').split('').map(ch => ch === 'X' ? 'o' : ch === 'x' ? 'x' : (ch === 'o' || ch === '-') ? '-' : '.').join('');
      const rows = {}; Object.keys(v).forEach(r => { rows[r] = conv(v[r]); });
      SDAW.RHYTHMS[g] = rows;
    }
    if (!SDAW.PROGRESSIONS[g]) {
      const p = st.progs.find(x => x.m === st.mode) || st.progs[0];
      const degs = p.c.split(' ').map(t => { const m = /(VII|VI|V|IV|III|II|I)/i.exec(t.split('-')[0]); return m ? ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'].indexOf(m[1].toUpperCase()) + 1 : 1; });
      SDAW.PROGRESSIONS[g] = { mode: p.m, degrees: degs };
    }
    SDAW.GENRE_TEMPO[g] = st.tempo[2];
  });
  // the welcome screen / templates build genre songs with the full engine
  /** "E minor · 118 BPM · idea #4521" */
  SDAW.songIdeaText = song => song.key + (song.scale === 'minor' ? ' minor' : ' major') + ' · ' + song.tempo + ' BPM' + (song.gen ? ' · idea #' + song.gen.seed : '');
  // every song built from the welcome screen / templates is a new idea (new seed, key and tempo of the genre)
  SDAW.buildSong = function (genre, seed) { return SG.createSong(balladDefaults(SG.variedDefaults(SDAW.STYLES[genre] ? genre : 'Pop', seed))); };

})(window.SDAW);
