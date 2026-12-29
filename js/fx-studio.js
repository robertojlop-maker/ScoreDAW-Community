/* =============================================================================
 *  FX-STUDIO.JS — the STUDIO engine of the pedalboard (Track FX), 0.1.83
 *  -----------------------------------------------------------------------------
 *  Roberto (28-dic-2026): "the guitar effects do not sound real; when I switch one
 *  on, the volume goes up a lot — while a song plays, the instrument gets much louder".
 *
 *  WHAT WAS WRONG (measured on a guitar track, 8 bars, BS.1770 loudness):
 *    overdrive pedals +13.6 … +18.2 dB with peaks up to +6.7 dBFS (clipping),
 *    compressors +3.5 … +5.5 dB. The pedals clip the signal to full scale and
 *    send it out at that level; the chain is re-wired at once (no fade); a drive
 *    with no amplifier after it is heard without any speaker (pure fizz).
 *
 *  WHAT THIS FILE DOES
 *    1. AUTO LEVEL. Every gain pedal (compressor, overdrive, distortion, amp) has a
 *       level matcher after it (AudioWorklet 'sdaw-fx-match'): it listens to the
 *       signal before the pedal and after it (loudness-weighted) and keeps the pedal
 *       as loud as the dry signal. The pedal's LEVEL knob then sets the difference:
 *       at its factory position the pedal is as loud as the guitar without it.
 *       Too loud → corrected in ~0.1 s; too soft → in ~0.6 s; silence holds.
 *    2. SOFT SWITCHING. Switching a pedal on or off while the song plays fades the
 *       track in ~12 ms, re-wires, fades back: no click, no jump.
 *    3. NEW SOUND. The simulated models get new circuits (pedals.js keeps the old ones):
 *       overdrives with the clean path of an op-amp clipper and a low-pass after the
 *       diodes; distortions with cascaded stages and gain-dependent bandwidth (RAT);
 *       amps with two tube stages, tone stack, power-amp sag and a REAL cabinet
 *       impulse response (Celestion / Eminence / Mesa, tools/guitar-lab/nam/irs);
 *       a drive with no amp after it gets a speaker voicing; chorus with a BBD-like
 *       triangle LFO and wet low-pass, stereo; delays with filtered, saturated repeats
 *       and wow / flutter; reverbs with early reflections and highs that die first,
 *       plus the real spring and plate impulse responses.
 *       New models: Phaser, Jet Flanger, Tube Tremolo, Rotary Vibe, Spring Tank (IR),
 *       Studio Plate (IR).
 *
 *  WHO USES THE STUDIO ENGINE (everything else sounds exactly as before)
 *    · guitar tracks (type 'guitar' or Guitar Rig engine), unless track.fxPro === false
 *    · any track with track.fxPro === true (set when you edit it in the FX Studio window)
 *    Songs made by the generator keep the classic engine on vocals, bass, pads…
 *    (their pedals are tuned), and no generated guitar track has a pedal on.
 *
 *  HOW IT PLUGS IN (no change in pedals.js or audio.js)
 *    SDAW.makePedalStage   → a HYBRID stage: classic stage of pedals.js, or the studio
 *                            core, or a real model (Airwindows / NAM / web plugin, from
 *                            pedals.js) with the level matcher after it
 *    SDAW.audio.updateTrack→ tells the stages which engine the track uses; soft switching
 *    SDAW.pedalsReady      → exports also wait for the level-matcher worklet
 *  Load order: after pedals.js, audio.js and guitarrig.js.
 * ============================================================================= */
(function (SDAW) {
  'use strict';

  /* ================================================================== CONFIG == */
  const CONFIG_FX = {
    switchFadeMs: 12,          // soft switching: fade out → re-wire → fade in (each side)
    match: {
      powerSec: 0.45,          // loudness detector window (both sides)
      downSec: 0.06,           // the pedal is louder than the dry signal → corrected this fast
      upSec: 0.6,              // the pedal is softer → raised this slowly (no pumping)
      gateDb: -62,             // dry signal under this → the gain holds (silence, tails)
      minDb: -40, maxDb: 14    // the correction never goes beyond
    },
    levelDbPerUnit: 30,        // LEVEL knob: (knob − factory position) × this = dB over the dry level
    levelFloorDb: -40,         // LEVEL at 0 → this
    factoryLevel: { wah: 0.6, comp: 0.6, drive: 0.6, dist: 0.5, amp: 0.6 },   // = pedals.js defaultPedals (+ the wah of 0.1.91)
    cabIR: { twin: 'eminence.wav', jc120: 'eminence.wav', ac30: 'celestion.wav', plexi: 'celestion.wav', rect: 'mesa.wav' },
    voicingIR: 'celestion.wav',          // a drive / distortion with no amplifier after it (a Guitar Rig track gets only the speaker high cut)
    reverbIR: { 'ir-spring': 'spring.wav', 'ir-plate': 'plate.wav' },
    curvePoints: 8193,         // transfer-curve resolution of the studio clippers
    ceiling: { knee: 0.89, max: 0.995 },  // safety at the output of the gain pedals: linear up to −1 dBFS, then a soft stop under 0 dBFS
    // studio engine: level trims (dB) of the models that have no level matcher (modulation, delay, reverb), factory knobs.
    // Measured on two guitars (Pop acoustic, Rock rhythm through its Guitar Rig): the trim centres both within about ±1.7 dB.
    realTrimDb: { 'aw-ensemble': -1.4, 'aw-tremolo': 1.8, 'bf-wah': 3.2, 'aw-chorus': 1.1, 'aw-vibrato': 0.7 },
    studioTrimDb: { 'st-vibe': -1.0, 'st-flanger': 0.8, 'ir-plate': -1.2 },
    // 0.1.91 · the Guitar Rig models inside FX Studio: reverb sizes (s) of its synthetic rooms (GL.makeIR)
    rigReverb: { 'rig-room': ['Room', 1.2], 'rig-studio': ['Studio', 0.9], 'rig-hall': ['Hall', 2.6], 'rig-plate': ['Plate', 1.8], 'rig-spring': ['Spring', 1.6] },
    // 0.1.91 · the cabinet of the amp pedal: 'auto' = the IR of its model (cabIR above), or any cabinet of the Guitar Rig
    ampCabDefault: 'auto'
  };
  const FX = SDAW.fxStudio = { CONFIG: CONFIG_FX, current: null, version: 1 };
  const MATCHED = new Set(['wah', 'comp', 'drive', 'dist', 'amp']);
  const ORDER = ['wah', 'comp', 'drive', 'dist', 'amp', 'eq', 'chorus', 'delay', 'reverb'];
  const dbg = d => Math.pow(10, d / 20);
  const lin = (a, b, t) => a + (b - a) * t;
  const logR = (a, b, t) => a * Math.pow(b / a, t);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ======================================================= NEW MODELS == *
   * Added to the model lists of pedals.js. `studio: true` = this model exists only in
   * the studio engine: choosing it switches the pedal to the studio engine. */
  const NEW_MODELS = {
    chorus: [
      { id: 'st-phaser', studio: true, name: 'Purple Phaser (6-stage)', short: 'PHASE', color: '#8f4dff', stages: 6, f: [300, 3200], desc: 'Six-stage phaser: the swirling, vocal sweep of 70s funk and rock. Rate = speed, Depth = sweep, Mix = intensity.' },
      { id: 'st-flanger', studio: true, name: 'Jet Flanger', short: 'JET', color: '#5fb8ff', desc: 'Through-zero style jet flanger with feedback: from subtle metallic shimmer to the jet-plane whoosh.' },
      { id: 'st-tremolo', studio: true, name: 'Tube Tremolo', short: 'TREM', color: '#ff9f2e', desc: 'Amp-style tremolo: the volume pulses. Rate = speed, Depth = how deep, Mix = from round (sine) to choppy (square).' },
      { id: 'st-vibe', studio: true, name: 'Rotary Vibe', short: 'VIBE', color: '#3dd6a0', f: [180, 2400], desc: 'Photocell vibe: four staggered phase stages that throb and swirl — the 60s psychedelic lead sound.' },
      { id: 'rig-chorus', studio: true, name: 'Classic Chorus · Guitar Rig', short: 'R·CH', color: '#7fc8ff', desc: 'The built-in two-voice chorus of the Guitar Rig, panned left and right.' }
    ],
    // 0.1.91 · the Guitar Rig's own effects, so FX Studio has every effect of the program
    delay: [
      { id: 'rig-digital', studio: true, name: 'Rig Digital Delay (Guitar Rig)', short: 'RIG·DL', color: '#e8ecf2', desc: 'The digital delay of the Guitar Rig: clean repeats darkened a little in the loop.' }
    ],
    amp: [
      { id: 'rig-di', studio: true, rig: 'Direct (DI)', name: 'Direct (DI) · Guitar Rig', short: 'DI', color: '#8a8f99', desc: 'No amp: the guitar straight to the cabinet (or to the mix with the DI cabinet).' },
      { id: 'rig-twin', studio: true, rig: 'Clean (Twin)', name: 'Clean (Twin) · Guitar Rig', short: 'R·TWIN', color: '#26262c', desc: 'The clean Twin of the Guitar Rig: sparkle and headroom.' },
      { id: 'rig-jc', studio: true, rig: 'Jazz (JC)', name: 'Jazz (JC) · Guitar Rig', short: 'R·JC', color: '#3a3a40', desc: 'The solid-state jazz clean of the Guitar Rig.' },
      { id: 'rig-tweed', studio: true, rig: 'Tweed (Bluesy)', name: 'Tweed (Bluesy) · Guitar Rig', short: 'TWEED', color: '#c9a86a', desc: 'The Tweed of the Guitar Rig: warm, bluesy break-up.' },
      { id: 'rig-crunch', studio: true, rig: 'British Crunch', name: 'British Crunch · Guitar Rig', short: 'R·BRIT', color: '#b8954e', desc: 'The British crunch of the Guitar Rig.' },
      { id: 'rig-higain', studio: true, rig: 'Hi-Gain', name: 'Hi-Gain · Guitar Rig', short: 'R·HI', color: '#4a4a52', desc: 'The high-gain amp of the Guitar Rig.' }
    ],
    wah: [
      { id: 'st-wah-cry', studio: true, auto: true, voice: 'cry', name: 'Crying Wah · Auto (Cry Baby style)', short: 'CRY', color: '#1c1c20', f: [350, 2200], q: [3, 9], desc: 'Auto-wah with the classic crying voice: the harder you pick, the more it opens. Range = how far it opens, Speed = how fast it follows you, Q = how vocal, Sens = how easily it opens.' },
      { id: 'st-wah-vox', studio: true, auto: true, voice: 'vox', name: 'Vox Wah · Auto (V847 style)', short: 'V847', color: '#3b3b42', f: [450, 1750], q: [2.2, 6], desc: 'Auto-wah with the smoother, more vocal Vox voice. Range, Speed, Q and Sens as on the Crying Wah.' },
      { id: 'st-wah-lfo', studio: true, lfo: true, voice: 'cry', name: 'Rhythm Wah · LFO (synced)', short: 'LFO', color: '#c8102e', f: [350, 2200], q: [3, 9], desc: 'The wah rocks by itself in time with the song. Speed = 1 bar · 1/2 · 1/4 · 1/8 · 1/16, Range = how far it opens, Q = how vocal, Sens = the swing (smooth ↔ sharp).' },
      { id: 'st-wah-funk', studio: true, lfo: true, voice: 'vox', name: 'Funk Wah · LFO (Vox voice)', short: 'FUNK', color: '#6a2bd9', f: [450, 1750], q: [2.2, 6], desc: 'Synced wah with the Vox voice: the 70s funk rhythm guitar. Speed in note values, Range, Q, Sens = swing.' }
    ],
    reverb: [
      { id: 'rig-room', studio: true, name: 'Room · Guitar Rig', short: 'R·ROOM', color: '#3fd0a0', desc: 'The room reverb of the Guitar Rig.' },
      { id: 'rig-studio', studio: true, name: 'Studio · Guitar Rig', short: 'R·STU', color: '#58c9b0', desc: 'The small studio room of the Guitar Rig.' },
      { id: 'rig-hall', studio: true, name: 'Hall · Guitar Rig', short: 'R·HALL', color: '#6b7bff', desc: 'The hall of the Guitar Rig.' },
      { id: 'rig-plate', studio: true, name: 'Plate · Guitar Rig', short: 'R·PLT', color: '#c0c6d0', desc: 'The plate of the Guitar Rig.' },
      { id: 'rig-spring', studio: true, name: 'Spring · Guitar Rig', short: 'R·SPR', color: '#18b7e0', desc: 'The spring of the Guitar Rig.' },
      { id: 'ir-spring', studio: true, name: 'Spring Tank (real IR)', short: 'TANK', color: '#18b7e0', desc: 'The impulse response of a real amp spring tank: drippy, bouncy surf and blues reverb.' },
      { id: 'ir-plate', studio: true, name: 'Studio Plate (real IR)', short: 'PLATE·R', color: '#d8dde6', desc: 'The impulse response of a real studio plate: dense, bright and smooth.' }
    ]
  };
  /* 0.1.91 · the WAH pedal: a new first pedal of the board (wah → comp → OD → DIST → AMP → EQ → MOD → DELAY → REVERB) */
  if (!SDAW.PEDAL_TYPES.some(p => p.key === 'wah'))
    SDAW.PEDAL_TYPES.unshift({ key: 'wah', label: 'WAH', name: 'Wah', knobs: [['range', 'Range', 0, 1, 0.01, '%'], ['rate', 'Speed', 0, 1, 0.01, '%'], ['reso', 'Q', 0, 1, 0.01, '%'], ['sens', 'Sens', 0, 1, 0.01, '%']] });
  if (!SDAW.PEDAL_MODELS.wah) SDAW.PEDAL_MODELS.wah = [];
  const prevDefaults = SDAW.defaultPedals;
  SDAW.defaultPedals = function () {
    const d = Object.assign({ wah: { on: false, model: 'st-wah-cry', range: 0.75, rate: 0.5, reso: 0.55, sens: 0.6, level: 0.6 } }, prevDefaults());
    d.amp.cab = CONFIG_FX.ampCabDefault;                      // the cabinet of the amp pedal ('auto' = by model)
    return d;
  };
  Object.keys(NEW_MODELS).forEach(type => NEW_MODELS[type].forEach(m => {
    const list = SDAW.PEDAL_MODELS[type];
    if (list && !list.some(x => x.id === m.id)) list.push(m);
  }));
  /* the studio circuit of every simulated model (the classic values stay in pedals.js) */
  const CIRCUIT = {
    drive: {
      ts808: { hp: 720, clipLp: 5600, curve: 'diode', drive: [6, 41], clean: 1, mid: [720, 4, 0.8], tone: [800, 5200], shelf: 2.5, post: [3000, -1.5, 0.7] },
      sd1:   { hp: 560, clipLp: 6200, curve: 'diodeAsym', drive: [6, 44], clean: 0.85, mid: [900, 3, 0.8], tone: [1000, 6500], shelf: 3, post: [2500, 0, 1] },
      bd2:   { hp: 160, clipLp: 7800, curve: 'diode', drive: [4, 38], clean: 0.35, mid: [1000, 1, 0.6], tone: [1500, 9000], shelf: 4, post: [4000, 1.5, 0.8], stage2: 2.2 },
      klon:  { hp: 110, clipLp: 9000, curve: 'germanium', drive: [3, 30], clean: 1.6, mid: [1000, 2, 0.6], tone: [2500, 10000], shelf: 5, post: [3000, 1, 0.8] }
    },
    dist: {
      ds1:      { hp: 150, curve: 'hard', drive: [10, 46], gbw: 0, bump: [800, 3, 0.8], scoop: [500, -4, 0.9], tone: [1400, 7000], post: [2800, 2, 0.9] },
      ds2:      { hp: 140, curve: 'hard', drive: [12, 50], gbw: 0, bump: [850, 6, 0.9], scoop: [450, -2, 0.9], tone: [1400, 7000], post: [2500, 1, 0.9] },
      rat:      { hp: 90,  curve: 'hard', drive: [12, 56], gbw: 1, bump: [1200, 2, 0.6], scoop: [600, 0, 1], tone: [700, 9000], post: [3500, 0, 1] },
      mt2:      { hp: 120, curve: 'hard', drive: [20, 60], gbw: 0, bump: [1000, 5, 1.1], scoop: [650, -8, 0.8], tone: [2500, 9000], post: [3500, 4, 1], stage2: 3 },
      muff:     { hp: 70,  curve: 'soft', drive: [18, 54], gbw: 0, bump: [1000, 0, 1], scoop: [1000, -9, 0.55], tone: [700, 5000], post: [180, 3, 0.7], stage2: 6 },
      fuzzface: { hp: 60,  curve: 'fuzz', drive: [10, 44], gbw: 0, bump: [800, 1, 0.5], scoop: [800, 0, 1], tone: [2500, 8000], post: [3000, 0, 1], gate: true }
    },
    amp: {
      twin:  { pre: [0, 18], stage2: 0, curve: 'tube', bassF: 110, midF: 500, trebleF: 2600, mid0: -5, bright: 4, sag: -10, coup: 120 },
      ac30:  { pre: [4, 26], stage2: 6, curve: 'tubeAsym', bassF: 140, midF: 1100, trebleF: 3200, mid0: 2, bright: 3, sag: -16, coup: 150 },
      plexi: { pre: [8, 32], stage2: 10, curve: 'tubeAsym', bassF: 110, midF: 750, trebleF: 2600, mid0: 4, bright: 2, sag: -18, coup: 130 },
      rect:  { pre: [14, 40], stage2: 18, curve: 'tube', bassF: 90, midF: 700, trebleF: 3000, mid0: -6, bright: 1, sag: -14, coup: 160 },
      jc120: { pre: [0, 12], stage2: 0, curve: 'solid', bassF: 120, midF: 700, trebleF: 3500, mid0: 0, bright: 3, sag: -6, coup: 80 }
    },
    comp: { dyna: { blend: 0, attack: 0.002 }, cs3: { blend: 0.1, attack: 0.005 }, studio: { blend: 0.2, attack: 0.008 } },
    chorus: {
      ce2:       { voices: 1, delay: 0.0075, depth: 0.0026, rate: [0.25, 3.2], lp: 6500, wide: 0.7 },
      clone:     { voices: 1, delay: 0.0060, depth: 0.0032, rate: [0.35, 4.5], lp: 7000, wide: 0.6 },
      dimension: { voices: 2, delay: 0.0110, depth: 0.0012, rate: [0.2, 1.0], lp: 11000, wide: 1 },
      'rig-chorus': { voices: 1, delay: 0.0120, depth: 0.0024, rate: [0.1, 5], lp: 16000, wide: 0.7 }
    },
    delay: {
      digital: { lp: 12000, hp: 60, sat: 0.2, wow: 0, flutter: 0 },
      analog:  { lp: 2600, hp: 120, sat: 0.7, wow: 0.0005, flutter: 0 },
      tape:    { lp: 4200, hp: 140, sat: 1, wow: 0.0012, flutter: 0.00018 },
      'rig-digital': { lp: 4500, hp: 20, sat: 0, wow: 0, flutter: 0 }
    },
    reverb: {
      spring: { seconds: 2.2, rt: 1.8, early: 0.010, damp: 0.75, spring: true, pre: 0.004 },
      room:   { seconds: 1.0, rt: 0.6, early: 0.006, damp: 0.6, pre: 0.006 },
      hall:   { seconds: 3.6, rt: 2.6, early: 0.025, damp: 0.5, pre: 0.022 },
      plate:  { seconds: 2.6, rt: 2.0, early: 0.002, damp: 0.25, plate: true, pre: 0 }
    }
  };

  /* ========================================================= CURVES == */
  const curveCache = {};
  /** studio clipping curves: input −1…+1 already multiplied by the gain k */
  function curve(shape, k) {
    const key = shape + '|' + k.toFixed(2);
    if (curveCache[key]) return curveCache[key];
    const n = CONFIG_FX.curvePoints, c = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2 / (n - 1) - 1) * k;
      let v;
      switch (shape) {
        case 'diode': v = Math.tanh(x * 0.9) * 0.9 + Math.tanh(x * 0.25) * 0.1; break;                   // 1N914 pair: soft knee
        case 'diodeAsym': v = x >= 0 ? Math.tanh(x * 0.9) : Math.tanh(x * 0.62) * 0.82; break;           // 2 diodes one way, 1 the other
        case 'germanium': v = x / Math.pow(1 + Math.pow(Math.abs(x * 0.8), 1.6), 1 / 1.6); break;        // very soft, early
        case 'hard': v = x / Math.pow(1 + Math.pow(Math.abs(x), 5), 1 / 5); break;                       // diodes to ground
        case 'soft': v = Math.tanh(x); break;
        case 'fuzz': { const y = x >= 0 ? x : x * 0.7; v = Math.sign(y) * (1 - Math.exp(-Math.abs(y) * 1.4)); break; }
        case 'tube': v = Math.tanh(x + 0.08) - Math.tanh(0.08); break;
        case 'tubeAsym': v = x >= 0 ? Math.tanh(x) : Math.tanh(x * 0.72) / 0.88; break;
        case 'solid': v = x / Math.pow(1 + Math.pow(Math.abs(x * 0.7), 8), 1 / 8); break;               // clean until the rails
        default: v = Math.tanh(x);
      }
      c[i] = clamp(v, -1.2, 1.2);
    }
    // the curve passes through 0 (no DC offset at rest)
    const mid = c[(n - 1) / 2]; if (mid) for (let i = 0; i < n; i++) c[i] -= mid;
    curveCache[key] = c;
    return c;
  }
  const quant = (v, st) => Math.round(v / st) * st;        // fewer distinct curves while a knob turns
  let ceilCurve = null;
  /** the output ceiling: input −2…+2 (scaled by ½ before the shaper), linear to the knee, then a soft stop at `max` */
  function ceilingCurve() {
    if (ceilCurve) return ceilCurve;
    const n = 4097, { knee, max } = CONFIG_FX.ceiling; ceilCurve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2 / (n - 1) - 1) * 2, a = Math.abs(x);
      const y = a <= knee ? a : knee + (max - knee) * Math.tanh((a - knee) / (max - knee));
      ceilCurve[i] = Math.sign(x) * y / 2;
    }
    return ceilCurve;
  }
  /**
   * Split a clipper gain g into a pre-gain (a node) and the gain baked into the curve. A WaveShaper only
   * reads −1…+1 (beyond, it holds the end value), so the curve keeps at least ×4 of the gain — saturated at
   * its ends — and the steep middle part stays finely resolved even at ×1000 (60 dB).
   */
  const split = g => { const a = Math.max(1, g / 4); return { pre: a, k: quant(g / a, 0.25) || 0.25 }; };
  const shapeCache = {};
  /** control curves of the wah: 'abs' |x| · 'lim' a soft limit to 0…1 · 'log' 1e-4…1 → 0…1 (80 dB) · 'swing' an LFO 0…1 from smooth (0) to sharp (1) */
  function shapeCurve(kind, v) {
    const key = kind + (v === undefined ? '' : v);
    if (shapeCache[key]) return shapeCache[key];
    const n = kind === 'log' ? 16385 : 2049, cv = new Float32Array(n);          // the log curve needs the fine steps near 0
    for (let i = 0; i < n; i++) {
      const x = i * 2 / (n - 1) - 1;
      cv[i] = kind === 'abs' ? Math.abs(x) : kind === 'lim' ? (x <= 0 ? 0 : Math.tanh(2.5 * x) / Math.tanh(2.5))
        : kind === 'log' ? Math.max(0, (Math.log10(Math.max(Math.abs(x), 1e-4)) + 4) / 4)
        : 0.5 + 0.5 * Math.sign(x) * Math.pow(Math.abs(x), 1 - 0.75 * v);
    }
    return (shapeCache[key] = cv);
  }

  /* ================================================== LEVEL MATCHER == */
  const WORKLET = `
  class SdawFxMatch extends AudioWorkletProcessor {
    constructor(o) {
      super();
      const p = (o && o.processorOptions) || {};
      this.g = p.g || 1; this.pr = -1; this.pw = -1;
      const blk = 128 / sampleRate;
      this.aP = 1 - Math.exp(-blk / (p.powerSec || 0.45));
      this.aD = 1 - Math.exp(-blk / (p.downSec || 0.06));
      this.aU = 1 - Math.exp(-blk / (p.upSec || 0.6));
      this.gate = Math.pow(10, (p.gateDb || -62) / 10);
      this.lo = Math.pow(10, (p.minDb || -40) / 20); this.hi = Math.pow(10, (p.maxDb || 14) / 20);
      // loudness weighting (high-pass 60 Hz + high shelf +4 dB at 1.5 kHz), one set per side and channel
      const bq = (b0, b1, b2, a1, a2) => ({ b0, b1, b2, a1, a2 });
      const w0 = 2 * Math.PI * 60 / sampleRate, al = Math.sin(w0) / (2 * 0.707), cs = Math.cos(w0), a0 = 1 + al;
      this.hp = bq((1 + cs) / 2 / a0, -(1 + cs) / a0, (1 + cs) / 2 / a0, -2 * cs / a0, (1 - al) / a0);
      const A = Math.pow(10, 4 / 40), w1 = 2 * Math.PI * 1500 / sampleRate, c1 = Math.cos(w1), s1 = Math.sin(w1), al1 = s1 / 2 * Math.SQRT2, sq = 2 * Math.sqrt(A) * al1;
      const b0 = A * ((A + 1) + (A - 1) * c1 + sq), b1 = -2 * A * ((A - 1) + (A + 1) * c1), b2 = A * ((A + 1) + (A - 1) * c1 - sq);
      const q0 = (A + 1) - (A - 1) * c1 + sq, q1 = 2 * ((A - 1) - (A + 1) * c1), q2 = (A + 1) - (A - 1) * c1 - sq;
      this.hs = bq(b0 / q0, b1 / q0, b2 / q0, q1 / q0, q2 / q0);
      this.st = [0, 1, 2, 3].map(() => [new Float64Array(4), new Float64Array(4)]);   // [side*2+ch] → [hp state, shelf state]
      this.port.onmessage = e => { const d = e.data || {}; if (d.g) this.g = d.g; if (d.reset) { this.pr = -1; this.pw = -1; } };
    }
    filt(x, f, s) { const y = f.b0 * x + s[0]; s[0] = f.b1 * x - f.a1 * y + s[1]; s[1] = f.b2 * x - f.a2 * y; return y; }
    pow(inp, side) {
      if (!inp || !inp.length) return 0;
      let sum = 0, n = 0;
      for (let c = 0; c < Math.min(2, inp.length); c++) {
        const d = inp[c], s = this.st[side * 2 + c];
        for (let i = 0; i < d.length; i++) { const y = this.filt(this.filt(d[i], this.hp, s[0]), this.hs, s[1]); sum += y * y; }
        n += d.length;
      }
      return n ? sum / n : 0;
    }
    process(inputs, outputs) {
      const wet = inputs[0], ref = inputs[1], out = outputs[0];
      const pw = this.pow(wet, 0), pr = this.pow(ref, 1);
      if (this.pr < 0) { this.pr = pr; this.pw = pw; } else { this.pr += this.aP * (pr - this.pr); this.pw += this.aP * (pw - this.pw); }
      const g0 = this.g;
      if (this.pr > this.gate && this.pw > 1e-12) {
        const t = Math.min(this.hi, Math.max(this.lo, Math.sqrt(this.pr / this.pw)));
        this.g += (t < this.g ? this.aD : this.aU) * (t - this.g);
      }
      for (let c = 0; c < out.length; c++) {
        const o = out[c], d = wet && wet.length ? wet[Math.min(c, wet.length - 1)] : null;
        if (!d) { o.fill(0); continue; }
        const n = o.length, step = (this.g - g0) / n;
        for (let i = 0; i < n; i++) o[i] = d[i] * (g0 + step * i);
      }
      return true;
    }
  }
  registerProcessor('sdaw-fx-match', SdawFxMatch);`;
  const modules = new WeakMap();                 // ctx → Promise<boolean>
  let moduleURL = null;
  FX.ensure = function (ctx) {
    if (!ctx || !ctx.audioWorklet || typeof AudioWorkletNode === 'undefined') return Promise.resolve(false);
    let p = modules.get(ctx);
    if (!p) {
      if (!moduleURL) moduleURL = URL.createObjectURL(new Blob([WORKLET], { type: 'application/javascript' }));
      p = ctx.audioWorklet.addModule(moduleURL).then(() => true).catch(err => { console.warn('FX Studio level matcher', err); return false; });
      modules.set(ctx, p);
      p.then(ok => { p.ok = ok; });
    }
    return p;
  };
  const ready = ctx => { const p = modules.get(ctx); return !!(p && p.ok); };
  /** wait for the worklet (exports) — before the real pedals of pedals.js */
  const prevReady = SDAW.pedalsReady;
  SDAW.pedalsReady = async function (ctx) { await (modules.get(ctx) || Promise.resolve()); for (const job of [...(pending.get(ctx) || [])]) await job.catch(() => {}); return prevReady ? prevReady(ctx) : undefined; };
  const pending = new WeakMap();
  function trackJob(ctx, p) { let s = pending.get(ctx); if (!s) { s = new Set(); pending.set(ctx, s); } s.add(p); p.finally(() => s.delete(p)); return p; }

  /** a cabinet / reverb impulse response of the Guitar Lab folder, or null */
  function loadIR(ctx, file) {
    if (!file || !window.GL || !GL.loadIRBuffer) return null;
    return trackJob(ctx, GL.loadIRBuffer(ctx, file));
  }

  /* ===================================================== STUDIO CORES == *
   * core = { in, out, set(s, m, info, tempo), dispose(), est(s) }   est = first guess of the matcher (gain)  */
  function biquad(ctx, type, f, q, g) { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q !== undefined) b.Q.value = q; if (g !== undefined) b.gain.value = g; return b; }
  function chainNodes(nodes) { for (let i = 0; i < nodes.length - 1; i++) nodes[i].connect(nodes[i + 1]); return nodes; }
  const P = (param, v, ctx) => { param.setTargetAtTime(v, ctx.currentTime, 0.015); };

  /**
   * "speaker voicing" after a drive / distortion with no amp pedal after it:
   *   'ir' a real cabinet IR (the track has no cabinet at all);
   *   'lp' only the speaker's high cut, 24 dB/oct (a Guitar Rig track: its cabinet sits BEFORE the pedalboard,
   *        so a second cabinet would colour it twice, but the fizz the clipping adds above it must still go);
   *   false: nothing (an amp pedal follows, with its own cabinet).
   */
  function voicing(ctx) {
    const v = { in: ctx.createGain(), out: ctx.createGain(), on: null };
    const conv = ctx.createConvolver(), dry = ctx.createGain(), wet = ctx.createGain(), fb = [biquad(ctx, 'highpass', 85, 0.7), biquad(ctx, 'peaking', 110, 1.1, 2), biquad(ctx, 'lowpass', 5200, 0.8)];
    const cut = [biquad(ctx, 'lowpass', 6200, 0.71), biquad(ctx, 'lowpass', 6200, 0.71)];
    v.in.connect(dry); dry.connect(v.out);
    conv.normalize = true; wet.connect(v.out);
    chainNodes(fb); chainNodes(cut);
    let irOn = false;
    /** the speaker path is connected only while it is used (a convolver costs CPU even when muted) */
    const link = mode => {
      try { v.in.disconnect(fb[0]); } catch (e) { /* */ }
      try { v.in.disconnect(cut[0]); } catch (e) { /* */ }
      try { fb[0].disconnect(); } catch (e) { /* */ }
      try { fb[2].disconnect(); } catch (e) { /* */ }
      try { cut[1].disconnect(); } catch (e) { /* */ }
      try { conv.disconnect(); } catch (e) { /* */ }
      if (!mode) return;
      if (mode === 'lp') { v.in.connect(cut[0]); cut[1].connect(wet); return; }
      v.in.connect(fb[0]);
      if (irOn) { fb[0].connect(conv); conv.connect(wet); }      // real IR (after a high-pass)
      else { fb[0].connect(fb[1]); fb[2].connect(wet); }          // filter cabinet until the IR is decoded
    };
    const job = loadIR(ctx, CONFIG_FX.voicingIR);
    if (job) job.then(buf => { if (!buf) return; conv.buffer = buf; irOn = true; if (v.on === 'ir') { link('ir'); P(wet.gain, 1.6, ctx); } }).catch(() => {});
    v.set = mode => {
      mode = mode === true ? 'ir' : mode || false;
      if (mode !== v.on) { v.on = mode; link(mode); }
      P(dry.gain, mode ? 0 : 1, ctx); P(wet.gain, mode === 'ir' && irOn ? 1.6 : mode ? 1 : 0, ctx);
    };
    v.set(false);
    return v;
  }

  const CORES = {
    comp(ctx) {
      const c = { in: ctx.createGain(), out: ctx.createGain() };
      const cmp = ctx.createDynamicsCompressor(), dry = ctx.createGain(), wet = ctx.createGain();
      c.in.connect(cmp); cmp.connect(wet); wet.connect(c.out); c.in.connect(dry); dry.connect(c.out);
      c.set = (s, m) => {
        const k = CIRCUIT.comp[m.id] || CIRCUIT.comp.studio;
        cmp.threshold.value = (m.thr || -15) - s.amount * 26; cmp.ratio.value = m.ratio || 4; cmp.knee.value = m.knee || 6;
        cmp.attack.value = k.attack; cmp.release.value = m.release || 0.25;
        P(wet.gain, 1 - k.blend, ctx); P(dry.gain, k.blend, ctx);
      };
      c.est = s => dbg(4 + s.amount * 10);
      return c;
    },

    drive(ctx) {
      const c = { in: ctx.createGain(), out: ctx.createGain() };
      const hp = biquad(ctx, 'highpass', 720, 0.6), mid = biquad(ctx, 'peaking', 720, 0.8, 4), pre = ctx.createGain();
      const sh = ctx.createWaveShaper(); sh.oversample = '4x';
      const sh2 = ctx.createWaveShaper(); sh2.oversample = '4x';
      const clipLp = biquad(ctx, 'lowpass', 5600, 0.6), clipG = ctx.createGain(), clean = ctx.createGain(), sum = ctx.createGain();
      const tone = biquad(ctx, 'lowpass', 3000, 0.55), shelf = biquad(ctx, 'highshelf', 2500, undefined, 0), post = biquad(ctx, 'peaking', 3000, 0.7, 0);
      const dcb = biquad(ctx, 'highpass', 18, 0.7), voice = voicing(ctx);
      c.in.connect(hp); hp.connect(mid); mid.connect(pre); pre.connect(sh); sh.connect(sh2); sh2.connect(clipLp); clipLp.connect(clipG); clipG.connect(sum);
      c.in.connect(clean); clean.connect(sum);
      chainNodes([sum, tone, shelf, post, dcb, voice.in]); voice.out.connect(c.out);
      let last = '';
      c.set = (s, m, info) => {
        const k = CIRCUIT.drive[m.id] || CIRCUIT.drive.ts808;
        const gDb = lin(k.drive[0], k.drive[1], s.amount), g = dbg(gDb);
        const key = m.id + quant(s.amount, 0.02), sp = split(g);
        if (key !== last) { last = key; sh.curve = curve(k.curve, sp.k); sh2.curve = curve('soft', k.stage2 || 1); P(pre.gain, sp.pre, ctx); }
        hp.frequency.value = k.hp; mid.frequency.value = k.mid[0]; mid.gain.value = k.mid[1]; mid.Q.value = k.mid[2];
        clipLp.frequency.value = k.clipLp;
        // op-amp clipper: the clean signal always passes; the clipped part grows with Drive
        P(clean.gain, k.clean * dbg(-gDb * 0.35), ctx); P(clipG.gain, 1, ctx);
        P(tone.frequency, logR(k.tone[0], k.tone[1], s.tone), ctx); P(shelf.gain, lin(-k.shelf, k.shelf, s.tone), ctx);
        post.frequency.value = k.post[0]; post.gain.value = k.post[1]; post.Q.value = k.post[2];
        voice.set((info && info.voicing) || false);
      };
      c.est = s => dbg(-(4 + s.amount * 12));
      return c;
    },

    dist(ctx) {
      const c = { in: ctx.createGain(), out: ctx.createGain() };
      const hp = biquad(ctx, 'highpass', 150, 0.6), bump = biquad(ctx, 'peaking', 800, 0.8, 3);
      const gbw = biquad(ctx, 'lowpass', 20000, 0.5), pre = ctx.createGain();     // RAT: the op-amp loses bandwidth as gain rises
      const sh = ctx.createWaveShaper(); sh.oversample = '4x';
      const inter = biquad(ctx, 'lowpass', 7000, 0.6), inter2 = biquad(ctx, 'highpass', 90, 0.6);
      const sh2 = ctx.createWaveShaper(); sh2.oversample = '4x';
      const scoop = biquad(ctx, 'peaking', 500, 0.9, -4), tone = biquad(ctx, 'lowpass', 4000, 0.6), post = biquad(ctx, 'peaking', 2800, 0.9, 2);
      const dcb = biquad(ctx, 'highpass', 18, 0.7), voice = voicing(ctx);
      chainNodes([c.in, hp, bump, gbw, pre, sh, inter, inter2, sh2, scoop, tone, post, dcb, voice.in]); voice.out.connect(c.out);
      let last = '';
      c.set = (s, m, info) => {
        const k = CIRCUIT.dist[m.id] || CIRCUIT.dist.ds1;
        const gDb = lin(k.drive[0], k.drive[1], s.amount), g = dbg(gDb);
        const key = m.id + quant(s.amount, 0.02), sp = split(g);
        if (key !== last) { last = key; sh.curve = curve(k.curve, sp.k); sh2.curve = curve(k.stage2 ? k.curve : 'soft', k.stage2 || 1); P(pre.gain, sp.pre, ctx); }
        hp.frequency.value = k.hp;
        bump.frequency.value = k.bump[0]; bump.gain.value = k.bump[1]; bump.Q.value = k.bump[2];
        gbw.frequency.value = k.gbw ? clamp(1000000 / g, 1800, 20000) : 20000;
        inter.frequency.value = k.stage2 ? 5500 : 9000;
        scoop.frequency.value = k.scoop[0]; scoop.gain.value = k.scoop[1]; scoop.Q.value = k.scoop[2];
        P(tone.frequency, logR(k.tone[0], k.tone[1], s.tone), ctx);
        post.frequency.value = k.post[0]; post.gain.value = k.post[1]; post.Q.value = k.post[2];
        voice.set((info && info.voicing) || false);
      };
      c.est = s => dbg(-(8 + s.amount * 14));
      return c;
    },

    amp(ctx) {
      const c = { in: ctx.createGain(), out: ctx.createGain() };
      const inHp = biquad(ctx, 'highpass', 70, 0.6), pre1 = ctx.createGain(), pre2 = ctx.createGain();
      const sh1 = ctx.createWaveShaper(); sh1.oversample = '4x';
      const coup = biquad(ctx, 'highpass', 120, 0.6), bright = biquad(ctx, 'highshelf', 3000, undefined, 3);
      const sh2 = ctx.createWaveShaper(); sh2.oversample = '4x';
      const bass = biquad(ctx, 'lowshelf', 110, undefined, 0), mid = biquad(ctx, 'peaking', 600, 0.7, 0), treb = biquad(ctx, 'highshelf', 2800, undefined, 0);
      const sag = ctx.createDynamicsCompressor(); sag.ratio.value = 3; sag.attack.value = 0.006; sag.release.value = 0.14; sag.knee.value = 10;
      const pwr = ctx.createWaveShaper(); pwr.curve = curve('tube', 1.6); pwr.oversample = '2x';
      const pres = biquad(ctx, 'highshelf', 3600, undefined, 0);
      // 0.1.91 · the amps of the Guitar Rig (its built-in amp, ported: two shapers + its tone stack)
      const rIn = ctx.createGain(), rHp = biquad(ctx, 'highpass', 60, 0.7), rMid = biquad(ctx, 'peaking', 800, 0.7, 0);
      const rSh1 = ctx.createWaveShaper(), rInter = ctx.createGain(), rSh2 = ctx.createWaveShaper(); rSh1.oversample = '4x'; rSh2.oversample = '4x';
      const rLow = biquad(ctx, 'lowshelf', 110, 0.7, 0), rTMid = biquad(ctx, 'peaking', 650, 0.8, 0), rHigh = biquad(ctx, 'highshelf', 3200, 0.7, 0), rPres = biquad(ctx, 'peaking', 4500, 1, 0), rOut = ctx.createGain();
      chainNodes([rIn, rHp, rMid, rSh1, rInter, rSh2, rLow, rTMid, rHigh, rPres, rOut]);
      const studioIn = ctx.createGain(), amped = ctx.createGain();   // amped = the amp before its cabinet
      // cabinet: a real IR (by model, or the one you choose) or a filter cabinet of the Guitar Rig, or none
      const conv = ctx.createConvolver(); conv.normalize = true;
      const cabF = [biquad(ctx, 'highpass', 80, 0.7), biquad(ctx, 'peaking', 105, 1.2, 3), biquad(ctx, 'peaking', 2400, 1.4, 3), biquad(ctx, 'lowpass', 5000, 0.8), biquad(ctx, 'peaking', 3200, 1.2, 0)];
      const irG = ctx.createGain(), fG = ctx.createGain(), diG = ctx.createGain(); irG.gain.value = 0; diG.gain.value = 0;
      chainNodes([studioIn, inHp, pre1, sh1, coup, bright, pre2, sh2, bass, mid, treb, sag, pwr, pres, amped]);
      rOut.connect(amped);
      amped.connect(conv); conv.connect(irG); irG.connect(c.out);
      amped.connect(cabF[0]); chainNodes(cabF); cabF[4].connect(fG); fG.connect(c.out);
      amped.connect(diG); diG.connect(c.out);
      let last = '', irFile = '', path = '';
      c.set = (s, m, info) => {
        const rigAmp = m.rig && window.GL && GL.AMPS && GL.AMPS[m.rig];
        const want = rigAmp ? 'rig' : 'studio';
        if (want !== path) {                       // studio circuit ↔ Guitar Rig circuit
          path = want; last = '';
          try { c.in.disconnect(); } catch (e) { /* */ }
          c.in.connect(rigAmp ? rIn : studioIn);
        }
        if (rigAmp) {
          // the Guitar Rig amp (engine.js apply): knobs 0…1 here = 0…10 there, Master fixed (the LEVEL knob does the level)
          const A = rigAmp, drive = s.gain, k1 = A.k + A.kr * drive * drive, k2 = A.k2 + A.k2r * drive * drive;
          const key = m.id + quant(s.gain, 0.02);
          if (key !== last) { last = key; rSh1.curve = k1 > 0.02 ? GL.curve(k1, A.bias) : null; rSh2.curve = k2 > 0.02 ? GL.curve(k2, A.bias * 0.5) : null; }
          rHp.frequency.value = A.hp; rMid.frequency.value = A.mid; rMid.gain.value = k1 > 1 ? 3 : 0;
          rInter.gain.value = k2 > 0.02 ? 0.7 : 1;
          rLow.gain.value = (s.bass * 10 - 5) * 2.4; rTMid.frequency.value = A.mid; rTMid.Q.value = A.midQ; rTMid.gain.value = (s.mid * 10 - 5) * 2.4;
          rHigh.gain.value = (s.treble * 10 - 5) * 2.4 + A.bright; rPres.gain.value = (s.presence * 10 - 5) * 2;
          P(rOut.gain, A.level / (1 + 0.035 * (k1 + k2)), ctx);
        } else {
          const k = CIRCUIT.amp[m.id] || CIRCUIT.amp.twin;
          const g1 = dbg(lin(k.pre[0], k.pre[1], s.gain)), g2 = dbg(k.stage2 * s.gain);
          const key = m.id + quant(s.gain, 0.02), s1 = split(g1), s2 = split(Math.max(1, g2));
          if (key !== last) { last = key; sh1.curve = curve(k.curve, s1.k); sh2.curve = curve(k.curve, s2.k); P(pre1.gain, s1.pre, ctx); P(pre2.gain, s2.pre, ctx); }
          coup.frequency.value = k.coup;
          bright.gain.value = k.bright * (1 - s.gain * 0.7);
          bass.frequency.value = k.bassF; bass.gain.value = lin(-12, 10, s.bass);
          mid.frequency.value = k.midF; mid.gain.value = k.mid0 + lin(-10, 10, s.mid);
          treb.frequency.value = k.trebleF; treb.gain.value = lin(-12, 10, s.treble);
          pres.gain.value = lin(-6, 8, s.presence);
          sag.threshold.value = k.sag - s.level * 8;                         // a louder master pushes the power stage
        }
        // ---- the cabinet
        const GLC = window.GL && GL.CABS ? GL.CABS : {};
        const choice = info && info.noCab ? 'none' : s.cab && s.cab !== 'auto' && GLC[s.cab] ? s.cab : 'auto';
        let file = null, filt = null;
        if (choice === 'auto') file = CONFIG_FX.cabIR[m.id] || 'celestion.wav';
        else if (choice !== 'none' && choice !== 'None (DI)') {
          if (GLC[choice].ir) file = GLC[choice].ir; else filt = GLC[choice];
        }
        if (filt) {                                     // a filter cabinet of the Guitar Rig (its on-axis microphone)
          const CM = (GL.CAB_MICS && GL.CAB_MICS['On-axis']) || { f: 3200, q: 1.2, db: 3, lpMul: 1.15 };
          cabF[0].frequency.value = filt.hp; cabF[0].Q.value = 0.7;
          cabF[1].frequency.value = filt.p1[0]; cabF[1].Q.value = filt.p1[1]; cabF[1].gain.value = filt.p1[2];
          cabF[2].frequency.value = filt.p2[0]; cabF[2].Q.value = filt.p2[1]; cabF[2].gain.value = filt.p2[2];
          cabF[3].frequency.value = Math.min(20000, filt.lp * CM.lpMul); cabF[4].frequency.value = CM.f; cabF[4].Q.value = CM.q; cabF[4].gain.value = CM.db;
          P(irG.gain, 0, ctx); P(fG.gain, 1, ctx); P(diG.gain, 0, ctx); irFile = '';
        } else if (!file) {                             // no cabinet (inside the Guitar Rig: its own cabinet follows)
          P(irG.gain, 0, ctx); P(fG.gain, 0, ctx); P(diG.gain, 1, ctx); irFile = '';
        } else {
          // the filter cabinet stands in until the IR is decoded
          cabF[0].frequency.value = 80; cabF[1].frequency.value = 105; cabF[1].Q.value = 1.2; cabF[1].gain.value = 3;
          cabF[2].frequency.value = 2400; cabF[2].Q.value = 1.4; cabF[2].gain.value = 3; cabF[3].frequency.value = 5000; cabF[4].gain.value = 0;
          P(diG.gain, 0, ctx);
          if (file !== irFile) {
            irFile = file; P(irG.gain, 0, ctx); P(fG.gain, 1, ctx);
            const job = loadIR(ctx, file);
            if (job) job.then(buf => { if (!buf || irFile !== file) return; conv.buffer = buf; P(irG.gain, 1.6, ctx); P(fG.gain, 0, ctx); }).catch(() => {});
          }
        }
      };
      c.est = s => dbg(-(2 + s.gain * 14));
      return c;
    },

    /**
     * 0.1.91 · WAH: a resonant low-pass + a band-pass (the "voice") swept in cents (detune = exponential in Hz).
     * Auto models: an envelope follower opens it as you pick harder. It compares the fast envelope with the
     * slow average of your playing in dB (log curves), so it works the same on a quiet or a loud track:
     * a note opens it, its decay closes it, and a steady sound or silence leaves it at rest (about ⅓ open).
     * LFO models: an oscillator in time with the song (1 bar … 1/16). Native nodes only: it renders offline too.
     */
    wah(ctx) {
      const c = { in: ctx.createGain(), out: ctx.createGain() };
      const hp = biquad(ctx, 'highpass', 70, 0.7), lp = biquad(ctx, 'lowpass', 400, 8), bp = biquad(ctx, 'bandpass', 400, 4);
      const lpG = ctx.createGain(), bpG = ctx.createGain();
      chainNodes([c.in, hp]); hp.connect(lp); hp.connect(bp); lp.connect(lpG); bp.connect(bpG); lpG.connect(c.out); bpG.connect(c.out);
      const ctl = ctx.createGain(); ctl.connect(lp.detune); ctl.connect(bp.detune);
      // envelope follower: (log fast envelope − log slow average) × sensitivity + rest position → soft limit
      const rect = ctx.createWaveShaper(), envLp = biquad(ctx, 'lowpass', 8, 0.5), avgLp = biquad(ctx, 'lowpass', 0.6, 0.5);
      const logF = ctx.createWaveShaper(), logS = ctx.createWaveShaper(), gF = ctx.createGain(), gS = ctx.createGain(), sum = ctx.createGain();
      const rest = ctx.createConstantSource(), lim = ctx.createWaveShaper(), envOut = ctx.createGain();
      rect.curve = shapeCurve('abs'); logF.curve = shapeCurve('log'); logS.curve = shapeCurve('log'); lim.curve = shapeCurve('lim');
      chainNodes([c.in, rect, envLp, logF, gF, sum]); rect.connect(avgLp); chainNodes([avgLp, logS, gS, sum]);
      rest.offset.value = 0.12; rest.start(); rest.connect(sum);                        // a steady note: the pedal about ⅓ open
      chainNodes([sum, lim, envOut, ctl]);
      // tempo LFO
      const osc = ctx.createOscillator(), lfoShape = ctx.createWaveShaper(), lfoOut = ctx.createGain();
      osc.type = 'sine'; osc.start(); chainNodes([osc, lfoShape, lfoOut, ctl]);
      envOut.gain.value = 0; lfoOut.gain.value = 0;
      let lastSwing = -1;
      c.set = (s, m, info, tempo) => {
        const f = m.f || [350, 2200], q = m.q || [3, 9], vox = m.voice === 'vox';
        const cents = 1200 * Math.log2(f[1] / f[0]) * (0.3 + 0.7 * clamp(s.range, 0, 1));
        lp.frequency.value = f[0]; bp.frequency.value = f[0];
        bp.Q.value = lin(q[0], q[1], s.reso); lp.Q.value = lin(4, 14, s.reso);           // band-pass Q · low-pass resonance (dB)
        P(lpG.gain, vox ? 0.55 : 0.32, ctx); P(bpG.gain, vox ? 0.75 : 1, ctx);
        if (m.lfo) {
          const notes = [4, 2, 1, 0.5, 0.25], beats = notes[Math.min(4, Math.round(clamp(s.rate, 0, 1) * 4))];
          osc.frequency.setTargetAtTime((tempo || 120) / 60 / beats, ctx.currentTime, 0.05);
          const sw = quant(s.sens, 0.05);
          if (sw !== lastSwing) { lastSwing = sw; lfoShape.curve = shapeCurve('swing', sw); }
          P(lfoOut.gain, cents, ctx); P(envOut.gain, 0, ctx);
        } else {
          envLp.frequency.value = logR(3, 30, clamp(s.rate, 0, 1));                      // how fast it follows the picking
          const g = lin(6, 40, clamp(s.sens, 0, 1));                                     // 1 unit of the log curves = 80 dB
          P(gF.gain, g, ctx); P(gS.gain, -g, ctx);
          P(envOut.gain, cents, ctx); P(lfoOut.gain, 0, ctx);
        }
      };
      c.est = () => dbg(3);
      c.dispose = () => { [osc, rest].forEach(o => { try { o.stop(); o.disconnect(); } catch (e) { /* */ } }); };
      return c;
    },

    chorus(ctx) {
      const c = { in: ctx.createGain(), out: ctx.createGain() };
      const dry = ctx.createGain(), wet = ctx.createGain(), wetLp = biquad(ctx, 'lowpass', 7000, 0.5);
      const merge = ctx.createChannelMerger(2);
      c.in.connect(dry); dry.connect(c.out);
      wetLp.connect(wet); wet.connect(c.out);
      // three generic parts, built on first use: modulated delays, phase stages, tremolo
      let mode = '', parts = null;
      const lfos = c.lfos = [];
      const osc = (type, f) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.start(); lfos.push(o); return o; };
      function build(newMode) {
        if (parts) parts.forEach(n => { try { n.disconnect(); } catch (e) { /* */ } });
        lfos.forEach(o => { try { o.stop(); o.disconnect(); } catch (e) { /* */ } }); lfos.length = 0;
        try { c.in.disconnect(); } catch (e) { /* */ }
        try { merge.disconnect(); } catch (e) { /* */ }
        c.in.connect(dry);
        parts = []; mode = newMode;
        const keep = n => { parts.push(n); return n; };
        if (mode === 'bbd' || mode === 'flanger') {
          // two voices: left and right, the LFO of the right one inverted (stereo spread)
          const lfo = osc('triangle', 1);
          c.voices = [0, 1].map(i => {
            const d = keep(ctx.createDelay(0.06)), dep = keep(ctx.createGain()), fb = keep(ctx.createGain());
            c.in.connect(d); lfo.connect(dep); dep.connect(d.delayTime);
            if (mode === 'flanger') { d.connect(fb); fb.connect(d); }
            d.connect(merge, 0, i);
            return { d, dep, fb };
          });
          merge.connect(wetLp);
        } else if (mode === 'phase') {
          const lfo = osc('sine', 1), sweep = keep(ctx.createGain());
          lfo.connect(sweep);
          let node = c.in;
          c.aps = [];
          for (let i = 0; i < 6; i++) { const ap = keep(biquad(ctx, 'allpass', 600, 0.6)); sweep.connect(ap.detune); node.connect(ap); node = ap; c.aps.push(ap); }
          node.connect(wetLp);
          c.sweep = sweep;
        } else if (mode === 'trem') {
          const lfo = osc('sine', 4), shape = keep(ctx.createWaveShaper()), depth = keep(ctx.createGain()), vca = keep(ctx.createGain());
          lfo.connect(shape); shape.connect(depth); depth.connect(vca.gain);
          c.in.connect(vca); vca.connect(wetLp);
          c.trem = { shape, depth, vca, last: -1 };
        }
        c.lfo = lfos[0];
      }
      c.set = (s, m) => {
        const want = m.id === 'st-flanger' ? 'flanger' : m.id === 'st-phaser' || m.id === 'st-vibe' ? 'phase' : m.id === 'st-tremolo' ? 'trem' : 'bbd';
        if (want !== mode) build(want);
        // equal-power mix: as loud with the effect as without
        const mix = clamp(s.mix, 0, 1), dG = Math.cos(mix * Math.PI / 4) * 1.12, wG = Math.sin(mix * Math.PI / 4) * 1.12;
        if (mode === 'bbd') {
          const k = CIRCUIT.chorus[m.id] || CIRCUIT.chorus.ce2;
          c.lfo.frequency.value = lin(k.rate[0], k.rate[1], s.rate);
          c.voices.forEach((v, i) => { v.d.delayTime.value = k.delay * (i ? 1.18 : 1); P(v.dep.gain, (i ? -1 : 1) * k.depth * (0.25 + s.depth), ctx); });
          wetLp.frequency.value = k.lp; P(dry.gain, dG, ctx); P(wet.gain, wG, ctx);
        } else if (mode === 'flanger') {
          c.lfo.frequency.value = logR(0.05, 2.5, s.rate);
          c.voices.forEach((v, i) => { v.d.delayTime.value = 0.0032; P(v.dep.gain, (i ? -1 : 1) * lin(0.0004, 0.0028, s.depth), ctx); P(v.fb.gain, 0.45 + 0.3 * s.depth, ctx); });
          wetLp.frequency.value = 12000; P(dry.gain, 0.78, ctx); P(wet.gain, 0.78 * mix, ctx);
        } else if (mode === 'phase') {
          const vibe = m.id === 'st-vibe', f = vibe ? [180, 2400] : [300, 3200];
          c.lfo.frequency.value = vibe ? logR(0.6, 9, s.rate) : logR(0.08, 6, s.rate);
          const centre = Math.sqrt(f[0] * f[1]);
          c.aps.forEach((ap, i) => { ap.frequency.value = vibe ? centre * [0.5, 0.9, 1.4, 2.2, 1, 1][i] : centre; ap.Q.value = vibe ? 0.5 : 0.7; });
          P(c.sweep.gain, 1200 * Math.log2(f[1] / f[0]) / 2 * (0.25 + 0.75 * s.depth), ctx);
          wetLp.frequency.value = 16000;
          // the classic phaser is 50 / 50: the notches come from the sum (Mix = how much of the phased signal)
          // (levels: the dry + phased sum keeps about the loudness of the dry signal; the notches take ~1 dB)
          const g = 1.12 / Math.sqrt(1 + mix * mix);
          if (vibe) { P(dry.gain, g * (1 - mix * 0.5), ctx); P(wet.gain, g, ctx); }
          else { P(dry.gain, g, ctx); P(wet.gain, g * mix, ctx); }
        } else if (mode === 'trem') {
          c.lfo.frequency.value = logR(1, 12, s.rate);
          const T = c.trem, sq = quant(s.mix, 0.05);
          if (sq !== T.last) { T.last = sq; const n = 513, cv = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i * 2 / (n - 1) - 1; cv[i] = Math.tanh(x * lin(1, 12, sq)) / Math.tanh(lin(1, 12, sq)); } T.shape.curve = cv; }
          const d = clamp(s.depth, 0, 1) * 0.5;
          T.vca.gain.value = 1 - d; P(T.depth.gain, d, ctx);
          wetLp.frequency.value = 20000;
          // the average loss of a tremolo is made up so it does not sound quieter
          P(dry.gain, 0, ctx); P(wet.gain, 1 / (1 - d * 0.7), ctx);
        }
      };
      c.dispose = () => { lfos.forEach(o => { try { o.stop(); o.disconnect(); } catch (e) { /* */ } }); };
      return c;
    },

    delay(ctx) {
      const c = { in: ctx.createGain(), out: ctx.createGain() };
      const dry = ctx.createGain(), wet = ctx.createGain(), d = ctx.createDelay(4), fb = ctx.createGain();
      const lp = biquad(ctx, 'lowpass', 4000, 0.6), hp = biquad(ctx, 'highpass', 120, 0.6), sat = ctx.createWaveShaper();
      const wow = ctx.createOscillator(), wowG = ctx.createGain(), flut = ctx.createOscillator(), flutG = ctx.createGain();
      wow.frequency.value = 0.55; flut.frequency.value = 6.3; wow.connect(wowG); flut.connect(flutG); wowG.connect(d.delayTime); flutG.connect(d.delayTime); wow.start(); flut.start();
      c.lfos = [wow, flut];
      c.in.connect(dry); dry.connect(c.out);
      c.in.connect(d); d.connect(lp); lp.connect(hp); hp.connect(sat); sat.connect(fb); fb.connect(d);
      sat.connect(wet); wet.connect(c.out);
      let lastSat = -1;
      c.set = (s, m, info, tempo) => {
        const k = CIRCUIT.delay[m.id] || CIRCUIT.delay.analog;
        const beats = (SDAW.DELAY_SYNC[Math.round(s.time)] || SDAW.DELAY_SYNC[2]).beats;
        d.delayTime.setTargetAtTime(Math.min(3.9, beats * 60 / (tempo || 120)), ctx.currentTime, 0.06);
        lp.frequency.value = k.lp; hp.frequency.value = k.hp;
        if (k.sat !== lastSat) { lastSat = k.sat; const n = 2049, cv = new Float32Array(n), dr = 1 + k.sat * 1.5; for (let i = 0; i < n; i++) { const x = i * 2 / (n - 1) - 1; cv[i] = Math.tanh(x * dr) / dr; } sat.curve = cv; }
        P(wowG.gain, k.wow, ctx); P(flutG.gain, k.flutter, ctx);
        P(fb.gain, Math.min(0.92, s.feedback), ctx);
        P(wet.gain, s.mix * 1.1, ctx); P(dry.gain, info && info.wetOnly ? 0 : 1, ctx);
      };
      c.dispose = () => { [wow, flut].forEach(o => { try { o.stop(); o.disconnect(); } catch (e) { /* */ } }); };
      return c;
    },

    reverb(ctx) {
      const c = { in: ctx.createGain(), out: ctx.createGain() };
      const dry = ctx.createGain(), wet = ctx.createGain(), conv = ctx.createConvolver(), tone = biquad(ctx, 'lowpass', 8000, 0.5), lowCut = biquad(ctx, 'highpass', 140, 0.6);
      conv.normalize = false;
      c.in.connect(dry); dry.connect(c.out);
      c.in.connect(lowCut); lowCut.connect(conv); conv.connect(tone); tone.connect(wet); wet.connect(c.out);
      let model = '';
      c.set = (s, m, info) => {
        if (m.id !== model) {
          model = m.id;
          const file = CONFIG_FX.reverbIR[m.id], rig = CONFIG_FX.rigReverb[m.id];
          if (rig && window.GL && GL.makeIR) conv.buffer = normalizeIR(ctx, GL.makeIR(ctx, rig[0], rig[1], 12));   // the Guitar Rig rooms
          else if (file) {
            conv.buffer = studioIR(ctx, m.id === 'ir-spring' ? 'spring' : 'plate');          // meanwhile
            const job = loadIR(ctx, file);
            if (job) job.then(buf => { if (buf && model === m.id) conv.buffer = normalizeIR(ctx, buf); }).catch(() => {});
          } else conv.buffer = studioIR(ctx, CIRCUIT.reverb[m.id] ? m.id : 'room');
        }
        P(tone.frequency, logR(1800, 15000, s.tone), ctx);
        P(wet.gain, s.mix * 1.25, ctx); P(dry.gain, info && info.wetOnly ? 0 : 1, ctx);
      };
      return c;
    }
  };
  CORES.eq = null;              // the EQ of pedals.js is used (it is already a clean, exact EQ)

  /* ===================================================== REVERB IRs == */
  const irCache = {};
  /** copy of an IR scaled so its energy is 1 (the wet signal is as loud as the dry one at Mix 100 %) */
  function normalizeIR(ctx, buf) {
    let e = 0; for (let ch = 0; ch < buf.numberOfChannels; ch++) { const d = buf.getChannelData(ch); for (let i = 0; i < d.length; i++) e += d[i] * d[i]; }
    const k = 1 / Math.sqrt(e / buf.numberOfChannels || 1);
    const out = ctx.createBuffer(Math.max(2, buf.numberOfChannels), buf.length, buf.sampleRate);
    for (let ch = 0; ch < out.numberOfChannels; ch++) { const s = buf.getChannelData(Math.min(ch, buf.numberOfChannels - 1)), d = out.getChannelData(ch); for (let i = 0; i < s.length; i++) d[i] = s[i] * k; }
    return out;
  }
  /** synthetic stereo IR: early reflections, a dense tail whose highs die first, spring chirps */
  function studioIR(ctx, id) {
    const key = id + '@' + ctx.sampleRate;
    if (irCache[key]) return irCache[key];
    const k = CIRCUIT.reverb[id] || CIRCUIT.reverb.room, sr = ctx.sampleRate;
    const len = Math.floor(sr * k.seconds), pre = Math.floor(sr * k.pre), buf = ctx.createBuffer(2, len + pre, sr);
    let seed = 1;
    for (const ch of [0, 1]) seed = studioFill(buf.getChannelData(ch), k, sr, pre, len, ch, seed);
    irCache[key] = normalizeIR(ctx, buf);
    return irCache[key];
  }
  function studioFill(d, k, sr, pre, len, ch, seed) {
    const rnd = () => { seed = (seed * 16807 + 11 + ch * 7) % 2147483647; return seed / 2147483647 * 2 - 1; };
    const decay = 6.91 / k.rt;                                      // −60 dB in rt seconds
    let lp = 0, lp2 = 0;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      // highs fade first: the low-pass of the noise closes with time
      const fc = 9000 * Math.exp(-t * (1 + k.damp * 3)) + 900 * (1 - k.damp * 0.5);
      const a = Math.exp(-2 * Math.PI * fc / sr);
      const n = rnd();
      lp = (1 - a) * n + a * lp; lp2 = (1 - a) * lp + a * lp2;
      let v = (k.plate ? lp * 0.7 + n * 0.3 : lp2) * Math.exp(-decay * t);
      // build-up (a plate is dense at once, a hall grows)
      v *= k.plate ? 1 : 1 - Math.exp(-t / (k.early * 2 + 0.004));
      if (k.spring) {
        // the spring: chirps every ~33 ms (dispersion: highs arrive first) and the "drip"
        const period = 0.033, ph = (t % period) / period;
        v *= 0.55 + 0.45 * Math.cos(2 * Math.PI * ph * (3 + 9 * (1 - ph)));
        v *= 1 + 0.5 * Math.sin(2 * Math.PI * 8.5 * t) * Math.exp(-t * 2);
      }
      d[i + pre] = v;
    }
    // early reflections (a few discrete echoes, left and right different)
    const taps = k.spring ? 0 : 9;
    for (let j = 0; j < taps; j++) {
      const at = pre + Math.floor((k.early + j * k.early * 0.7 * (1 + 0.3 * rnd())) * sr);
      if (at < d.length) d[at] += 0.6 * Math.pow(0.82, j) * (rnd() > 0 ? 1 : -1);
    }
    return seed;
  }

  /* ===================================================== HYBRID STAGE == *
   * The stage audio.js puts in the chain. It plays one of:
   *   classic   the stage of pedals.js (exactly as before)
   *   studio    the studio core of this file + the level matcher (gain pedals)
   *   real      a real model (Airwindows / NAM / web plugin) of pedals.js + the level matcher
   * ------------------------------------------------------------------ */
  const legacyMake = SDAW.makePedalStage;
  SDAW.makePedalStage = function (ctx, type) {
    const st = { in: ctx.createGain(), out: ctx.createGain(), type, mode: '' };
    let legacy = null, core = null, match = null, matchFallback = null, lvl = null, ceil = null, cur = null, trim = null;
    const getLegacy = () => legacy || (legacy = legacyMake(ctx, type));
    const getCore = () => core || (core = CORES[type](ctx));
    /** the level matcher (worklet) or, until it is ready, a fixed gain */
    function getMatch(est) {
      if (match) return match;
      if (!lvl) {
        lvl = ctx.createGain();
        // safety ceiling after the level: nothing under −1 dBFS is touched
        const pre = ctx.createGain(), sh = ctx.createWaveShaper(), post = ctx.createGain();
        pre.gain.value = 0.5; sh.curve = ceilingCurve(); post.gain.value = 2;
        lvl.connect(pre); pre.connect(sh); sh.connect(post);
        ceil = post;
      }
      if (ready(ctx)) {
        const node = new AudioWorkletNode(ctx, 'sdaw-fx-match', {
          numberOfInputs: 2, numberOfOutputs: 1, outputChannelCount: [2], channelCount: 2, channelCountMode: 'explicit',
          processorOptions: Object.assign({ g: est || 1 }, CONFIG_FX.match)
        });
        match = { node, wet: node, ref: node, worklet: true };
      } else {
        if (!matchFallback) { matchFallback = ctx.createGain(); FX.ensure(ctx).then(ok => { if (ok && st.last && !st.disposed) { const l = st.last; st.mode = ''; st.update(l.s, l.tempo); } }); }
        match = { node: matchFallback, worklet: false };
      }
      return match;
    }
    function disconnectAll() {
      try { st.in.disconnect(); } catch (e) { /* */ }
      [legacy && legacy.out, core && core.out, match && match.node, ceil, trim].forEach(n => { if (n) try { n.disconnect(); } catch (e) { /* */ } });
    }
    /** wire the stage for a mode: in → body → [matcher → level] → out */
    function wire(mode, body, est) {
      disconnectAll();
      st.in.connect(body.in);
      if (mode === 'classic') { body.out.connect(st.out); return; }
      if (!MATCHED.has(type)) {
        // studio / real modulation, delay, reverb: a level trim per model (realTrimDb / studioTrimDb, 0 dB for the rest)
        trim = trim || ctx.createGain();
        body.out.connect(trim); trim.connect(st.out); return;
      }
      const m = getMatch(est);
      if (m.worklet) { body.out.connect(m.node, 0, 0); st.in.connect(m.node, 0, 1); }
      else { body.out.connect(m.node); m.node.gain.value = est || 1; }
      m.node.connect(lvl); ceil.connect(st.out);
    }
    st.update = function (s, tempo) {
      st.last = { s, tempo };
      const info = FX.current || st.info || {};
      st.info = info;
      const m = SDAW.pedalModel(type, s.model);
      const studio = info.studio || !!m.studio;
      const real = !!(m.aw || m.nam || m.buffa);
      const mode = !studio ? 'classic' : real || !CORES[type] ? 'real' : 'studio';
      const body = mode === 'studio' ? getCore() : getLegacy();
      if (mode !== st.mode || (match && match.worklet === false && ready(ctx))) {
        if (match && !match.worklet && ready(ctx)) { try { match.node.disconnect(); } catch (e) { /* */ } match = null; }
        // a change of engine while sound passes: a short fade (the track fade of updateTrack covers on / off)
        const now = ctx.currentTime;
        st.out.gain.cancelScheduledValues(now); st.out.gain.setValueAtTime(st.mode ? 0 : 1, now);
        wire(mode, body, mode === 'classic' ? 1 : (body.est ? body.est(s) : 1));
        if (st.mode) st.out.gain.linearRampToValueAtTime(1, now + 0.02);
        st.mode = mode; cur = body;
      }
      if (mode === 'studio') core.set(s, m, info, tempo);
      else getLegacy().update(s, tempo);
      if (trim && mode !== 'classic' && !MATCHED.has(type)) P(trim.gain, dbg((mode === 'real' ? CONFIG_FX.realTrimDb : CONFIG_FX.studioTrimDb)[m.id] || 0), ctx);
      if (mode !== 'classic' && MATCHED.has(type)) {
        // LEVEL knob: (knob − factory position) × 30 dB over the dry level (classic Level of the pedal is neutralised)
        const fac = CONFIG_FX.factoryLevel[type], v = s.level;
        const dB = v <= 0.005 ? CONFIG_FX.levelFloorDb : Math.max(CONFIG_FX.levelFloorDb, (v - fac) * CONFIG_FX.levelDbPerUnit);
        P(lvl.gain, dbg(dB), ctx);
      }
    };
    st.dispose = () => {
      if (st.disposed) return;
      st.disposed = true; st.update = () => {};
      disconnectAll();
      if (legacy && legacy.dispose) legacy.dispose();
      if (core && core.dispose) core.dispose();
      if (match && match.worklet) { try { match.node.port.postMessage({ reset: true }); } catch (e) { /* */ } }
    };
    FX.ensure(ctx);
    return st;
  };

  /* ======================================================= TRACK RULES == */
  /** does this track use the studio engine? */
  FX.isGuitar = t => !!t && (t.type === 'guitar' || t.engine === 'rig');
  FX.isStudio = t => !!t && (t.fxPro === true || (t.fxPro !== false && FX.isGuitar(t)));
  FX.isRig = t => !!(t && SDAW.guitarRig && SDAW.guitarRig.isRigTrack && SDAW.guitarRig.isRigTrack(t));
  /** context the stages read while audio.js applies a track */
  function infoOf(t) {
    const fx = t.fx || {}, studio = FX.isStudio(t), amp = !!(fx.amp && fx.amp.on);
    // a drive / distortion with no amp pedal after it is heard through a speaker: a real cabinet IR, or only the
    // speaker's high cut on a Guitar Rig track (its cabinet is already before the pedalboard)
    return { studio, voicing: studio && !amp ? (FX.isRig(t) ? 'lp' : 'ir') : false, trackId: t.id };
  }

  /* ================================================ SOFT SWITCHING == */
  const A = SDAW.audio;
  const origUpdate = A.updateTrack;
  A.updateTrack = function (track) {
    if (!A.ctx || !track) return origUpdate.apply(this, arguments);
    const ch = A.chains[track.id];
    if (ch && ch._fxDip) return;                                   // a switch is under way: it applies the latest state
    const fx = SDAW.normalizePedals(track.fx);
    const dryD26 = SDAW.d26 && SDAW.d26.dry && SDAW.d26.dry(track);
    const sig = ORDER.map(k => !dryD26 && fx[k] && fx[k].on ? 1 : 0).join('');
    const fade = CONFIG_FX.switchFadeMs / 1000;
    const live = ch && ch.sig && sig !== ch.sig && !A.offline && A.ctx.state === 'running' && !ch.awaitingInput && fade > 0;
    if (live) {
      // fade the track out, re-wire the pedals, fade back in
      const g = ch.input.gain, now = A.ctx.currentTime;
      g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); g.linearRampToValueAtTime(0, now + fade);
      ch._fxDip = setTimeout(() => {
        ch._fxDip = 0;
        const t = SDAW.store.track(track.id) || track;
        FX.current = infoOf(t);
        try { origUpdate.call(A, t); } finally { FX.current = null; }
        const t2 = A.ctx.currentTime;
        g.cancelScheduledValues(t2); g.setValueAtTime(0, t2); g.linearRampToValueAtTime(1, t2 + fade);
      }, fade * 1000 + 6);
      return;
    }
    FX.current = infoOf(track);
    try { return origUpdate.apply(this, arguments); } finally { FX.current = null; }
  };

  /* ================================================== PUBLIC HELPERS == */
  /** dB the LEVEL knob of a gain pedal sets over the dry level (studio engine) */
  FX.levelDb = (type, v) => {
    const fac = CONFIG_FX.factoryLevel[type];
    if (fac === undefined) return null;
    return v <= 0.005 ? -Infinity : Math.max(CONFIG_FX.levelFloorDb, (v - fac) * CONFIG_FX.levelDbPerUnit);
  };
  /** meter taps for the FX Studio window: { in: AnalyserNode, out: AnalyserNode } of a track (live context) */
  FX.taps = function (track) {
    if (!A.ctx || !track) return null;
    if (!A.chains[track.id]) A.updateTrack(track);
    const ch = A.chains[track.id];
    if (!ch) return null;
    if (!ch._fxTapIn) { ch._fxTapIn = A.ctx.createAnalyser(); ch._fxTapIn.fftSize = 1024; ch.input.connect(ch._fxTapIn); }
    return { in: ch._fxTapIn, out: ch.analyser };
  };
  FX.CIRCUIT = CIRCUIT;
})(window.SDAW);
