/* =============================================================================
 *  PEDALS.JS — pedalboard: pedal types, simulated models and their DSP
 *  -----------------------------------------------------------------------------
 *  Every track has 8 pedals in this order:
 *     COMP → OD → DIST → AMP → EQ → CHORUS → DELAY → REVERB
 *  Each pedal has a MODEL that simulates the character of a classic unit
 *  (names say "style": they are sound simulations, not the original products).
 *
 *  A model of a drive/distortion pedal is described by:
 *    hp       high-pass before clipping (Hz) — how much bass is cut
 *    mid      { f, g, q } mid boost/cut before clipping (Hz, dB)
 *    gain     maximum extra gain (drive knob = 1)
 *    curve    'soft' | 'asym' | 'hard' | 'fuzz' clipping shape
 *    tone     [min, max] range of the tone knob (low-pass, Hz)
 *    post     { f, g, q } EQ after clipping (scoop / presence)
 *    blend    clean signal mixed in (Klon style)
 *    out      output trim
 *
 *  Add your own models to the lists below — the Inspector shows them
 *  automatically in the Model selector.
 *
 *  "REAL" MODELS (alternative path of the stage, built by addRealPath):
 *    aw: 'aw-…'   a port of an Airwindows plugin (tools/guitar-lab/airwindows.js,
 *                 MIT) running in an AudioWorklet: Drive, Density, Chorus,
 *                 Ensemble, Flanger, Vibrato, Tremolo, TapeDelay2, Galactic
 *    nam: 'file'  a Neural Amp Modeler capture of a REAL amp / pedal (the six
 *                 bundled amps, or 'user:amp' / 'user:pedal' = the .nam YOU loaded
 *                 in Guitar Rig → Amp), amps with a real cabinet IR
 *    buffa: '…'   a port of a Web Audio Plugin by Michel Buffa's team (Université
 *                 Côte d'Azur, github.com/micbuffa/WebAudioPlugins, MIT):
 *                 QuadraFuzz, PingPongDelay, StereoFlanger, WahVox (as auto-wah)
 *    fallback     the simulated model that plays while the real one loads (or
 *                 when the browser cannot run it)
 *    trim         (NAM amps) level correction in dB so the real capture plays as
 *                 loud as its fallback (measured with a guitar-like signal)
 *
 *  AUDIT 2026-12-09 (offline test bench, every model and knob):
 *    - simulated delays: the saturator in the repeat loop had a gain of ~2×, so
 *      Feedback above ~55 % made the repeats GROW forever → unity-gain saturator
 *    - NAM amps were 6–22 dB quieter than their fallback (volume dropped when the
 *      capture finished loading) → per-model trim
 *    - QuadraFuzz Tone changed the highs by only ~2 dB → band levels follow Tone
 *    - asymmetric drives (SD-1) and QuadraFuzz left a DC offset → DC blocker after the clipper
 *    - Ping-Pong: the first echo depended on Feedback (silent at 0) → input goes straight to the delay
 * ============================================================================= */

(function (SDAW) {
  'use strict';

  /* ----------------------------------------------------------- CONFIG --- */
  const CONFIG_PEDALS = {
    delayWetGain: 1.2,        // simulated delays: echo level = Mix × this (same as the Airwindows tape port)
    delaySatDrive: 1.0,       // saturation of the repeats (tanh): 1 = unity gain for quiet repeats, never > 1
    dcBlockHz: 12,            // drive / dist: high-pass after the clipper (removes the DC of asymmetric clipping)
    namUserTrimDb: 16.5,      // NAM "My amp capture": level correction (median of the bundled captures)
    quadraToneDb: 12          // QuadraFuzz: Tone 0 → upper bands −12 dB … Tone 1 → +12 dB (Tone 50 % = original plugin)
  };

  /* ------------------------------------------------------------ TYPES --- */
  /** Knobs of each pedal type: [key, label, min, max, step, unit] */
  SDAW.PEDAL_TYPES = [
    { key: 'comp',   label: 'COMP',   name: 'Compressor', knobs: [['amount', 'Sustain', 0, 1, 0.01, '%'], ['level', 'Level', 0, 1, 0.01, '%']] },
    { key: 'drive',  label: 'OD',     name: 'Overdrive',  knobs: [['amount', 'Drive', 0, 1, 0.01, '%'], ['tone', 'Tone', 0, 1, 0.01, '%'], ['level', 'Level', 0, 1, 0.01, '%']] },
    { key: 'dist',   label: 'DIST',   name: 'Distortion', knobs: [['amount', 'Dist', 0, 1, 0.01, '%'], ['tone', 'Tone', 0, 1, 0.01, '%'], ['level', 'Level', 0, 1, 0.01, '%']] },
    { key: 'amp',    label: 'AMP',    name: 'Amp',        knobs: [['gain', 'Gain', 0, 1, 0.01, '%'], ['bass', 'Bass', 0, 1, 0.01, '%'], ['mid', 'Middle', 0, 1, 0.01, '%'], ['treble', 'Treble', 0, 1, 0.01, '%'], ['presence', 'Presence', 0, 1, 0.01, '%'], ['level', 'Master', 0, 1, 0.01, '%']] },
    { key: 'eq',     label: 'EQ',     name: 'EQ',         knobs: [['low', 'Low', -12, 12, 0.5, 'dB'], ['mid', 'Mid', -12, 12, 0.5, 'dB'], ['high', 'High', -12, 12, 0.5, 'dB']] },
    { key: 'chorus', label: 'CHORUS', name: 'Chorus',     knobs: [['rate', 'Rate', 0, 1, 0.01, '%'], ['depth', 'Depth', 0, 1, 0.01, '%'], ['mix', 'Mix', 0, 1, 0.01, '%']] },
    { key: 'delay',  label: 'DELAY',  name: 'Delay',      knobs: [['time', 'Time', 0, 5, 1, 'sync'], ['feedback', 'Feedback', 0, 0.9, 0.01, '%'], ['mix', 'Mix', 0, 1, 0.01, '%']] },
    { key: 'reverb', label: 'REVERB', name: 'Reverb',     knobs: [['mix', 'Mix', 0, 1, 0.01, '%'], ['tone', 'Tone', 0, 1, 0.01, '%']] }
  ];

  /** Delay time knob positions (in beats) */
  SDAW.DELAY_SYNC = [
    { beats: 0.25, name: '1/16' }, { beats: 0.5, name: '1/8' }, { beats: 0.75, name: '1/8 dotted' },
    { beats: 1, name: '1/4' }, { beats: 1.5, name: '1/4 dotted' }, { beats: 2, name: '1/2' }
  ];

  /* ----------------------------------------------------------- MODELS --- */
  SDAW.PEDAL_MODELS = {
    comp: [
      { id: 'dyna',   name: 'Orange Squeezer (Dyna Comp style)', short: 'DYNA', color: '#ff6a1f', ratio: 8, attack: 0.003, release: 0.25, knee: 4, thr: -18, desc: 'Strong squash, long sustain, snappy attack — country / funk.' },
      { id: 'cs3',    name: 'Blue Sustainer (CS-3 style)',       short: 'CS-3', color: '#2f7cff', ratio: 5, attack: 0.008, release: 0.3, knee: 8, thr: -15, desc: 'Smooth sustain with a soft knee.' },
      { id: 'studio', name: 'Studio Optical (LA-2A style)',      short: 'OPTO', color: '#8a8f99', ratio: 3, attack: 0.02, release: 0.45, knee: 12, thr: -12, desc: 'Gentle, transparent leveling.' }
    ],
    drive: [
      { id: 'ts808', name: 'Green Screamer (TS-808 style)', short: 'TS', color: '#2bbf5a', hp: 720, mid: { f: 720, g: 7, q: 0.7 }, gain: 40, curve: 'soft', tone: [1200, 5000], post: { f: 3000, g: -2, q: 0.7 }, blend: 0.15, out: 1.0, desc: 'Mid hump, tight bass, smooth clipping. The classic lead booster.' },
      { id: 'sd1',   name: 'Yellow Drive (SD-1 style)',     short: 'SD-1', color: '#ffd21f', hp: 450, mid: { f: 900, g: 5, q: 0.8 }, gain: 45, curve: 'asym', tone: [1500, 6500], post: { f: 2500, g: 0, q: 1 }, blend: 0.1, out: 1.0, desc: 'Asymmetric clipping, a bit brighter and grittier.' },
      { id: 'bd2',   name: 'Blue Driver (BD-2 style)',      short: 'BD-2', color: '#2a6fe0', hp: 180, mid: { f: 1000, g: 2, q: 0.5 }, gain: 55, curve: 'soft', tone: [2000, 9000], post: { f: 4000, g: 2, q: 0.8 }, blend: 0.05, out: 0.95, desc: 'Full range, dynamic, amp-like breakup.' },
      { id: 'klon',  name: 'Gold Centaur (Klon style)',     short: 'KLON', color: '#d4a640', hp: 120, mid: { f: 1000, g: 3, q: 0.6 }, gain: 30, curve: 'soft', tone: [2500, 9000], post: { f: 3000, g: 1, q: 0.8 }, blend: 0.45, out: 1.1, desc: 'Clean blend + gentle drive: transparent boost.' },
      { id: 'aw-drive', name: 'Airwindows Drive (plugin port)', short: 'AW·DRV', color: '#ff4fd8', aw: 'aw-drive', fallback: 'bd2', desc: 'Port of the Airwindows Drive plugin: smooth, dynamic overdrive that cleans up when you play softly.' },
      { id: 'nam-pedal', name: 'NAM · My pedal capture (.nam)', short: 'NAM', color: '#22e0ff', nam: 'user:pedal', fallback: 'ts808', desc: 'A neural capture of a REAL pedal you loaded (Guitar Rig → Amp → 📂 Load pedal .nam). Captured at fixed knobs: Drive does nothing, Tone + Level act.' }
    ],
    dist: [
      { id: 'ds1',       name: 'Orange Distortion (DS-1 style)', short: 'DS-1', color: '#ff7a1a', hp: 160, mid: { f: 500, g: -3, q: 0.8 }, gain: 140, curve: 'hard', tone: [1800, 8000], post: { f: 2800, g: 2, q: 0.9 }, blend: 0, out: 0.8, desc: 'Bright, cutting hard clipping. Classic rock distortion.' },
      { id: 'ds2',       name: 'Turbo Distortion (DS-2 style)',  short: 'DS-2', color: '#ff9a3a', hp: 140, mid: { f: 850, g: 5, q: 0.9 }, gain: 170, curve: 'hard', tone: [1800, 7500], post: { f: 2500, g: 1, q: 0.9 }, blend: 0, out: 0.8, desc: 'DS-1 with a mid boost (turbo mode) for leads.' },
      { id: 'rat',       name: 'Black Rodent (RAT style)',       short: 'RAT', color: '#2b2b30', hp: 90, mid: { f: 1200, g: 2, q: 0.6 }, gain: 220, curve: 'hard', tone: [1200, 11000], post: { f: 3500, g: 0, q: 1 }, blend: 0, out: 0.75, desc: 'Thick, aggressive, from overdrive to fuzz. Filter knob = tone.' },
      { id: 'mt2',       name: 'Metal Zone (MT-2 style)',        short: 'MT-2', color: '#3a3a3a', hp: 120, mid: { f: 1000, g: 6, q: 1.1 }, gain: 400, curve: 'hard', tone: [2500, 9000], post: { f: 600, g: -6, q: 0.8 }, blend: 0, out: 0.7, desc: 'Very high gain with scooped mids and tight bass — metal.' },
      { id: 'muff',      name: 'Big Fuzz (Big Muff style)',      short: 'MUFF', color: '#c0c0c8', hp: 70, mid: { f: 1000, g: -8, q: 0.6 }, gain: 300, curve: 'fuzz', tone: [900, 6000], post: { f: 200, g: 3, q: 0.7 }, blend: 0, out: 0.75, desc: 'Huge sustaining fuzz with a deep mid scoop.' },
      { id: 'fuzzface',  name: 'Round Fuzz (Fuzz Face style)',   short: 'FUZZ', color: '#d8323c', hp: 60, mid: { f: 800, g: 1, q: 0.5 }, gain: 120, curve: 'fuzz', tone: [2500, 8000], post: { f: 3000, g: 0, q: 1 }, blend: 0, out: 0.8, desc: 'Vintage, round, cleans up with the guitar volume (60s rock).' },
      { id: 'aw-density', name: 'Airwindows Density (plugin port)', short: 'AW·DNS', color: '#ff4fd8', aw: 'aw-density', fallback: 'fuzzface', desc: 'Port of the Airwindows Density plugin: thick saturation that becomes a fuzz at high settings.' },
      { id: 'bf-quadrafuzz', name: 'QuadraFuzz (WebAudioPlugins port)', short: 'QUADRA', color: '#ffb02e', buffa: 'quadrafuzz', fallback: 'muff', desc: 'Port of the QuadraFuzz web plugin: the guitar is split into 4 bands, each with its own fuzz — articulate even with chords. Tone = more highs.' }
    ],
    amp: [
      { id: 'twin',    name: 'Clean Twin (Fender Twin style)',     short: 'TWIN', color: '#1f1f24', preGain: 3, curve: 'soft', bassF: 120, midF: 500, trebleF: 3000, midBase: -4, cab: 5200, desc: 'Sparkling cleans, scooped mids, big headroom.' },
      { id: 'ac30',    name: 'Chime 30 (Vox AC30 style)',          short: 'AC30', color: '#7a1f1f', preGain: 8, curve: 'asym', bassF: 150, midF: 1200, trebleF: 3500, midBase: 2, cab: 6000, desc: 'Jangly top end, compresses into a sweet breakup.' },
      { id: 'plexi',   name: 'British Crunch (Marshall Plexi style)', short: 'PLEXI', color: '#c8a55a', preGain: 18, curve: 'asym', bassF: 110, midF: 800, trebleF: 2800, midBase: 4, cab: 5000, desc: 'Classic rock crunch with strong mids.' },
      { id: 'rect',    name: 'Hi-Gain Rectifier (Mesa style)',     short: 'RECT', color: '#5a5a62', preGain: 60, curve: 'hard', bassF: 90, midF: 700, trebleF: 3200, midBase: -5, cab: 4800, desc: 'Modern high gain, tight lows, scooped mids.' },
      { id: 'jc120',   name: 'Jazz Chorus (JC-120 style)',         short: 'JC', color: '#3a3a40', preGain: 1.5, curve: 'soft', bassF: 120, midF: 700, trebleF: 3500, midBase: 0, cab: 7000, desc: 'Ultra clean solid-state tone, great for chorus and jazz.' },
      // captures of REAL amplifiers (Neural Amp Modeler, tools/guitar-lab/nam) + a real cabinet IR
      { id: 'nam-deluxe', name: 'NAM · Fender Deluxe Reverb (real amp)', short: 'DLX', color: '#22e0ff', nam: 'deluxe-a2.nam', ir: 'celestion.wav', fallback: 'twin', trim: 17, desc: 'Capture of a real Fender Deluxe Reverb: glassy cleans that break up when pushed.' },
      { id: 'nam-jc', name: 'NAM · Roland JC-120 (real amp)', short: 'JC·N', color: '#22e0ff', nam: 'jc.nam', ir: 'eminence.wav', fallback: 'jc120', trim: 16.5, desc: 'Capture of a real JC-120: the cleanest clean.' },
      { id: 'nam-ac10', name: 'NAM · Vox AC10 (real amp)', short: 'AC10', color: '#22e0ff', nam: 'ac10.nam', ir: 'celestion.wav', fallback: 'ac30', trim: 6.5, desc: 'Capture of a real Vox AC10: chime and sweet breakup.' },
      { id: 'nam-jcm', name: 'NAM · Marshall JCM800 (real amp)', short: 'JCM', color: '#22e0ff', nam: 'jcm.nam', ir: 'mesa.wav', fallback: 'plexi', trim: 19.5, desc: 'Capture of a real JCM800: classic rock crunch.' },
      { id: 'nam-dumble', name: 'NAM · Dumble ODS (real amp)', short: 'ODS', color: '#22e0ff', nam: 'dumble.nam', ir: 'celestion.wav', fallback: 'plexi', trim: 22, desc: 'Capture of a real Dumble Overdrive Special: smooth, vocal lead tone.' },
      { id: 'nam-5153', name: 'NAM · EVH 5153 (real amp)', short: '5153', color: '#22e0ff', nam: '5153.nam', ir: 'mesa.wav', fallback: 'rect', trim: 14, desc: 'Capture of a real EVH 5150III: tight modern high gain.' },
      { id: 'nam-user', name: 'NAM · My amp capture (.nam)', short: 'MY·AMP', color: '#22e0ff', nam: 'user:amp', ir: 'user:cab', irFallback: 'celestion.wav', fallback: 'twin', desc: 'The amp capture YOU loaded (Guitar Rig → Amp → 📂 Load amp .nam), with your cabinet IR if you loaded one.' }
    ],
    eq: [
      { id: 'graphic', name: 'Graphic EQ (GE-7 style)', short: 'GE-7', color: '#e9e9ee', lowF: 200, midF: 1000, highF: 4000, desc: '3-band graphic EQ: shape the tone before or after the drive.' },
      { id: 'tilt',    name: 'Warm Tilt EQ',            short: 'TILT', color: '#14c4b0', lowF: 300, midF: 1400, highF: 3000, desc: 'Broad, musical curves.' }
    ],
    chorus: [
      { id: 'ce2',       name: 'Vintage Chorus (CE-2 style)',  short: 'CE-2', color: '#3fa9ff', delay: 0.008, rate: [0.3, 3], depth: 0.0035, desc: 'Warm analog 80s chorus.' },
      { id: 'clone',     name: 'Small Clone style',            short: 'CLONE', color: '#9aa0aa', delay: 0.006, rate: [0.4, 4], depth: 0.003, desc: 'Lush and watery (90s grunge).' },
      { id: 'dimension', name: 'Dimension style (stereo)',     short: 'DIM', color: '#b8bcc4', delay: 0.012, rate: [0.2, 1.2], depth: 0.0015, desc: 'Subtle, wide doubling.' },
      { id: 'aw-chorus', name: 'Airwindows Chorus (plugin port)', short: 'AW·CH', color: '#ff4fd8', aw: 'aw-chorus', map: 'chorus', rate: [0.2, 4], fallback: 'ce2', desc: 'Port of the Airwindows Chorus: clear, high-fidelity chorus.' },
      { id: 'aw-ensemble', name: 'Airwindows Ensemble (plugin port)', short: 'AW·ENS', color: '#ff4fd8', aw: 'aw-ensemble', map: 'ensemble', rate: [0.7, 4.9], fallback: 'dimension', desc: 'Port of the Airwindows Ensemble: up to 48 voices — a 12-string / string-machine shimmer.' },
      { id: 'aw-flanger', name: 'Airwindows Flanger (plugin port)', short: 'AW·FL', color: '#ff4fd8', aw: 'aw-chorus', map: 'flanger', rate: [0.05, 1.5], fallback: 'clone', desc: 'The Airwindows Chorus at very short delays: a jet-plane flanger.' },
      { id: 'aw-vibrato', name: 'Airwindows Vibrato (plugin port)', short: 'AW·VIB', color: '#ff4fd8', aw: 'aw-vibrato', map: 'vibrato', rate: [1, 9], fallback: 'ce2', desc: 'Port of the Airwindows Vibrato: pitch wobble (Mix = 100% for pure vibrato).' },
      { id: 'aw-tremolo', name: 'Airwindows Tremolo (plugin port)', short: 'AW·TRM', color: '#ff4fd8', aw: 'aw-tremolo', map: 'tremolo', rate: [1, 12], fallback: 'ce2', desc: 'Port of the Airwindows Tremolo: tube-amp style volume pulse (Depth × Mix = amount).' },
      { id: 'bf-flanger', name: 'Stereo Flanger (WebAudioPlugins port)', short: 'ST·FL', color: '#ffb02e', buffa: 'flanger', fallback: 'clone', desc: 'Port of the StereoFlanger web plugin: cross-fed left / right flanger, wide and swirly.' },
      { id: 'bf-wah', name: 'Auto-Wah (WahVox port)', short: 'WAH', color: '#ffb02e', buffa: 'wah', fallback: 'ce2', desc: 'The WahVox web plugin (Vox V847 wah circuit) rocked automatically: Rate = foot speed, Depth = sweep, Mix = amount.' }
    ],
    delay: [
      { id: 'digital', name: 'Digital Delay (DD-3 style)',    short: 'DD-3', color: '#ffffff', filter: 12000, wobble: 0, desc: 'Clean, exact repeats.' },
      { id: 'analog',  name: 'Analog Delay (DM-2 style)',     short: 'DM-2', color: '#a35cff', filter: 2600, wobble: 0.0006, desc: 'Dark, warm repeats that fade into the mix.' },
      { id: 'tape',    name: 'Tape Echo (Space Echo style)',  short: 'TAPE', color: '#2d6b4f', filter: 3800, wobble: 0.0018, desc: 'Wobbly, saturated tape repeats.' },
      { id: 'aw-tape', name: 'Airwindows TapeDelay2 (plugin port)', short: 'AW·TAPE', color: '#ff4fd8', aw: 'aw-tapedelay', fallback: 'tape', desc: 'Port of the Airwindows TapeDelay2: repeats darken, soften and drift like a real tape machine.' },
      { id: 'bf-pingpong', name: 'Ping-Pong Delay (WebAudioPlugins port)', short: 'PING', color: '#ffb02e', buffa: 'pingpong', fallback: 'digital', desc: 'Port of the PingPongDelay web plugin: the repeats bounce left ↔ right.' }
    ],
    reverb: [
      { id: 'spring', name: 'Spring Reverb (amp tank style)', short: 'SPRING', color: '#18b7e0', seconds: 1.8, decay: 3.2, bright: 0.8, predelay: 0.004, desc: 'Drippy surf / amp spring.' },
      { id: 'room',   name: 'Room',                           short: 'ROOM', color: '#3fd0a0', seconds: 0.9, decay: 2.5, bright: 0.6, predelay: 0.006, desc: 'Small natural room.' },
      { id: 'hall',   name: 'Concert Hall',                   short: 'HALL', color: '#6b7bff', seconds: 3.2, decay: 2.0, bright: 0.5, predelay: 0.02, desc: 'Big, smooth hall.' },
      { id: 'plate',  name: 'Plate',                          short: 'PLATE', color: '#c0c6d0', seconds: 2.2, decay: 2.6, bright: 0.9, predelay: 0.0, desc: 'Bright, dense studio plate.' },
      { id: 'aw-galactic', name: 'Airwindows Galactic (plugin port)', short: 'GALAXY', color: '#ff4fd8', aw: 'aw-galactic', fallback: 'hall', desc: 'Port of the Airwindows Galactic: an enormous, slowly shimmering space (ambient, pads, swells).' }
    ]
  };

  /** Default state of a whole pedalboard */
  SDAW.defaultPedals = function () {
    return {
      comp:   { on: false, model: 'dyna',  amount: 0.5, level: 0.6 },
      drive:  { on: false, model: 'ts808', amount: 0.4, tone: 0.5, level: 0.6 },
      dist:   { on: false, model: 'ds1',   amount: 0.55, tone: 0.5, level: 0.5 },
      amp:    { on: false, model: 'twin',  gain: 0.4, bass: 0.5, mid: 0.5, treble: 0.55, presence: 0.5, level: 0.6 },
      eq:     { on: false, model: 'graphic', low: 0, mid: 0, high: 0 },
      chorus: { on: false, model: 'ce2',   rate: 0.35, depth: 0.5, mix: 0.5 },
      delay:  { on: false, model: 'analog', time: 2, feedback: 0.35, mix: 0.25 },
      reverb: { on: true,  model: 'room',  mix: 0.18, tone: 0.6 }
    };
  };
  /**
   * Fill missing pedals / fields (old projects).
   * The pedal objects are completed IN PLACE (never replaced by copies): the Inspector and
   * Mixer sliders stay bound to t.fx[pedal] while you drag, and every drag step calls
   * updateTrack() → normalizePedals(). Replacing the objects there detached the slider after
   * its first step, so the knob jumped back to that first value when released.
   */
  SDAW.normalizePedals = function (fx) {
    const d = SDAW.defaultPedals();
    fx = fx || {};
    Object.keys(d).forEach(k => {
      const p = fx[k];
      if (!p || typeof p !== 'object') { fx[k] = d[k]; return; }
      Object.keys(d[k]).forEach(f => { if (p[f] === undefined) p[f] = d[k][f]; });
    });
    return fx;
  };
  SDAW.pedalModel = function (type, id) {
    const list = SDAW.PEDAL_MODELS[type];
    return list.find(m => m.id === id) || list[0];
  };

  /* ============================================================== DSP === */

  const curveCache = {};
  /** Clipping transfer curve for a model shape and gain */
  function clipCurve(shape, k) {
    const key = shape + '|' + Math.round(k);
    if (curveCache[key]) return curveCache[key];
    // odd length: input 0 falls exactly on a point of the curve (an even length gave a DC offset)
    const n = 2049, c = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = i * 2 / (n - 1) - 1, y = x * k;
      let v;
      if (shape === 'soft') v = Math.tanh(y) / Math.tanh(Math.max(1, k * 0.5));
      else if (shape === 'asym') v = y >= 0 ? Math.tanh(y) : Math.tanh(y * 0.55) / 0.85;
      else if (shape === 'hard') v = y / Math.pow(1 + Math.pow(Math.abs(y), 6), 1 / 6);
      else v = Math.sign(y) * (1 - Math.exp(-Math.abs(y) * 1.6));      // fuzz
      c[i] = Math.max(-1, Math.min(1, v));
    }
    curveCache[key] = c;
    return c;
  }

  let loopCurve = null;
  /** tanh saturation with slope 1 at zero (unity gain for quiet repeats); loud repeats are softly squashed */
  function loopSatCurve() {
    if (loopCurve) return loopCurve;
    const n = 2049, d = CONFIG_PEDALS.delaySatDrive;
    loopCurve = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = i * 2 / (n - 1) - 1; loopCurve[i] = Math.tanh(x * d) / d; }   // curve index ↔ input −1 … +1
    return loopCurve;
  }

  const irCache = {};
  /** Generated stereo impulse response for a reverb model */
  function reverbIR(ctx, m) {
    const ck = m.id + '@' + ctx.sampleRate;          // one impulse per sample rate (exports can render at 48 kHz…)
    if (irCache[ck]) return irCache[ck];
    const len = Math.floor(ctx.sampleRate * m.seconds), pre = Math.floor(ctx.sampleRate * m.predelay);
    const buf = ctx.createBuffer(2, len + pre, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        let s = (Math.random() * 2 - 1) * Math.pow(1 - t, m.decay);
        lp += (1 - m.bright * 0.7 - t * 0.25) * (s - lp);          // darker tail
        let v = lp;
        if (m.id === 'spring') v *= 1 + 0.6 * Math.sin(i / ctx.sampleRate * 2 * Math.PI * 9) * (1 - t);  // drip
        d[i + pre] = v;
      }
    }
    irCache[ck] = buf;
    return buf;
  }

  const lin = (a, b, t) => a + (b - a) * t;
  const logRange = (a, b, t) => a * Math.pow(b / a, t);

  /**
   * Build one pedal stage: { in, out, update(state, tempo) }
   * The stage is inserted in the track chain only when the pedal is ON.
   */
  SDAW.makePedalStage = function (ctx, type) {
    const st = { in: ctx.createGain(), out: ctx.createGain(), type };

    if (type === 'comp') {
      const c = ctx.createDynamicsCompressor(), mk = ctx.createGain();
      st.in.connect(c); c.connect(mk); mk.connect(st.out);
      st.update = (s) => {
        const m = SDAW.pedalModel('comp', s.model);
        c.threshold.value = m.thr - s.amount * 25; c.ratio.value = m.ratio; c.attack.value = m.attack; c.release.value = m.release; c.knee.value = m.knee;
        mk.gain.value = (0.6 + s.amount * 1.6) * (s.level * 1.6);
      };
    }

    if (type === 'drive' || type === 'dist') {
      const hp = ctx.createBiquadFilter(); hp.type = 'highpass';
      const mid = ctx.createBiquadFilter(); mid.type = 'peaking';
      const pre = ctx.createGain();
      const sh = ctx.createWaveShaper(); sh.oversample = '4x';
      // DC blocker: asymmetric clipping ('asym' curve) creates a DC offset that thumps when the pedal is switched
      const dcb = ctx.createBiquadFilter(); dcb.type = 'highpass'; dcb.frequency.value = CONFIG_PEDALS.dcBlockHz; dcb.Q.value = 0.707;
      const tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.Q.value = 0.7;
      const post = ctx.createBiquadFilter(); post.type = 'peaking';
      const wet = ctx.createGain(), dry = ctx.createGain(), lvl = ctx.createGain();
      st.in.connect(hp); hp.connect(mid); mid.connect(pre); pre.connect(sh); sh.connect(dcb); dcb.connect(tone); tone.connect(post); post.connect(wet); wet.connect(lvl);
      st.in.connect(dry); dry.connect(lvl); lvl.connect(st.out);
      st.update = (s) => {
        const m = SDAW.pedalModel(type, s.model);
        hp.frequency.value = m.hp;
        mid.frequency.value = m.mid.f; mid.gain.value = m.mid.g; mid.Q.value = m.mid.q;
        const k = 1 + s.amount * m.gain;
        pre.gain.value = 1.4;
        sh.curve = clipCurve(m.curve, k);
        tone.frequency.value = logRange(m.tone[0], m.tone[1], s.tone);
        post.frequency.value = m.post.f; post.gain.value = m.post.g; post.Q.value = m.post.q;
        wet.gain.value = 1 - m.blend; dry.gain.value = m.blend;
        lvl.gain.value = m.out * s.level * 1.6;
      };
    }

    if (type === 'amp') {
      const pre = ctx.createGain(), sh = ctx.createWaveShaper(); sh.oversample = '4x';
      const bass = ctx.createBiquadFilter(); bass.type = 'lowshelf';
      const mid = ctx.createBiquadFilter(); mid.type = 'peaking'; mid.Q.value = 0.8;
      const treb = ctx.createBiquadFilter(); treb.type = 'highshelf';
      const pres = ctx.createBiquadFilter(); pres.type = 'peaking'; pres.frequency.value = 2800; pres.Q.value = 1;
      const cabHp = ctx.createBiquadFilter(); cabHp.type = 'highpass'; cabHp.frequency.value = 85;
      const cabLp = ctx.createBiquadFilter(); cabLp.type = 'lowpass'; cabLp.Q.value = 0.9;
      const lvl = ctx.createGain();
      st.in.connect(pre); pre.connect(sh); sh.connect(bass); bass.connect(mid); mid.connect(treb); treb.connect(pres); pres.connect(cabHp); cabHp.connect(cabLp); cabLp.connect(lvl); lvl.connect(st.out);
      st.update = (s) => {
        const m = SDAW.pedalModel('amp', s.model);
        sh.curve = clipCurve(m.curve, 1 + s.gain * m.preGain * 3);
        pre.gain.value = 1;
        bass.frequency.value = m.bassF; bass.gain.value = lin(-10, 10, s.bass);
        mid.frequency.value = m.midF; mid.gain.value = m.midBase + lin(-10, 10, s.mid);
        treb.frequency.value = m.trebleF; treb.gain.value = lin(-10, 10, s.treble);
        pres.gain.value = lin(-4, 8, s.presence);
        cabLp.frequency.value = m.cab;
        lvl.gain.value = s.level * 1.4 / Math.sqrt(1 + s.gain * m.preGain * 0.15);
      };
    }

    if (type === 'eq') {
      const lo = ctx.createBiquadFilter(); lo.type = 'lowshelf';
      const mi = ctx.createBiquadFilter(); mi.type = 'peaking';
      const hi = ctx.createBiquadFilter(); hi.type = 'highshelf';
      st.in.connect(lo); lo.connect(mi); mi.connect(hi); hi.connect(st.out);
      st.update = (s) => {
        const m = SDAW.pedalModel('eq', s.model);
        lo.frequency.value = m.lowF; mi.frequency.value = m.midF; hi.frequency.value = m.highF;
        mi.Q.value = m.id === 'tilt' ? 0.4 : 0.9;
        lo.gain.value = s.low; mi.gain.value = s.mid; hi.gain.value = s.high;
      };
    }

    if (type === 'chorus') {
      const dry = ctx.createGain(), wet = ctx.createGain();
      const d1 = ctx.createDelay(0.05), d2 = ctx.createDelay(0.05);
      const lfo = ctx.createOscillator(), g1 = ctx.createGain(), g2 = ctx.createGain();
      const pan1 = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain();
      const pan2 = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain();
      if (pan1.pan) { pan1.pan.value = -0.6; pan2.pan.value = 0.6; }
      lfo.connect(g1); g1.connect(d1.delayTime);
      lfo.connect(g2); g2.connect(d2.delayTime);
      lfo.start();
      st.lfos = [lfo];
      st.in.connect(dry); dry.connect(st.out);
      st.in.connect(d1); d1.connect(pan1); pan1.connect(wet);
      st.in.connect(d2); d2.connect(pan2); pan2.connect(wet);
      wet.connect(st.out);
      st.update = (s) => {
        const m = SDAW.pedalModel('chorus', s.model);
        lfo.frequency.value = lin(m.rate[0], m.rate[1], s.rate);
        d1.delayTime.value = m.delay; d2.delayTime.value = m.delay * 1.3;
        g1.gain.value = m.depth * (0.3 + s.depth); g2.gain.value = -m.depth * (0.3 + s.depth);
        wet.gain.value = s.mix * 0.8; dry.gain.value = 1 - s.mix * 0.35;
      };
    }

    if (type === 'delay') {
      const dry = ctx.createGain(), wet = ctx.createGain();
      const d = ctx.createDelay(4), fb = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'lowpass';
      // saturation of the repeats. It must have UNITY gain for quiet signals: the old curve had ~2× gain,
      // so the loop gain was Feedback × 2 and above ~55 % the repeats grew forever instead of fading.
      const sat = ctx.createWaveShaper(); sat.curve = loopSatCurve();
      const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.7; lfo.connect(lg); lg.connect(d.delayTime); lfo.start();
      st.lfos = [lfo];
      st.in.connect(dry); dry.connect(st.out);
      st.in.connect(d); d.connect(f); f.connect(sat); sat.connect(fb); fb.connect(d);
      sat.connect(wet); wet.connect(st.out);
      st.update = (s, tempo) => {
        const m = SDAW.pedalModel('delay', s.model);
        const beats = (SDAW.DELAY_SYNC[Math.round(s.time)] || SDAW.DELAY_SYNC[2]).beats;
        d.delayTime.setTargetAtTime(Math.min(3.9, beats * 60 / (tempo || 120)), ctx.currentTime, 0.05);
        f.frequency.value = m.filter; lg.gain.value = m.wobble;
        fb.gain.value = Math.min(0.95, s.feedback); wet.gain.value = s.mix * CONFIG_PEDALS.delayWetGain; dry.gain.value = 1;
      };
    }

    if (type === 'reverb') {
      const dry = ctx.createGain(), wet = ctx.createGain();
      const conv = ctx.createConvolver(), tone = ctx.createBiquadFilter(); tone.type = 'lowpass';
      st.in.connect(dry); dry.connect(st.out);
      st.in.connect(conv); conv.connect(tone); tone.connect(wet); wet.connect(st.out);
      let lastModel = null;
      st.update = (s) => {
        const m = SDAW.pedalModel('reverb', s.model);
        if (lastModel !== m.id) { conv.buffer = reverbIR(ctx, m); lastModel = m.id; }
        tone.frequency.value = logRange(1500, 14000, s.tone);
        wet.gain.value = s.mix * 1.2; dry.gain.value = 1;
      };
    }
    addRealPath(ctx, st, type);
    /** the track was deleted: take the stage out of the graph and stop its oscillators */
    st.dispose = () => {
      if (st.disposed) return;
      st.disposed = true; st.last = null;
      st.update = () => {}; // late model-load callbacks must not revive a retired effect
      try { st.in.disconnect(); } catch (e) { /* not connected */ }
      try { st.out.disconnect(); } catch (e) { /* not connected */ }
      (st.lfos || []).forEach(o => { try { o.stop(); o.disconnect(); } catch (e) { /* stopped */ } });
      if (st.real) st.real.dispose();
    };
    return st;
  };

  /* ======================================================= REAL MODELS == *
   * Every stage gets a second path for the "real" models (aw / nam above):
   *     in ─┬─ sim  → (the simulated stage)          ─┬─ out
   *         └─ real → [Airwindows / NAM node] → tone ─┘
   * While a real node loads (or when the browser cannot run it) the model's
   * `fallback` simulation plays, so the pedal is never silent.
   * Exports wait for the real nodes: SDAW.pedalsReady(ctx) (audio.js).
   * --------------------------------------------------------------------- */
  const jobs = new WeakMap();                       // ctx → Set of pending loads
  function track(ctx, p) { let set = jobs.get(ctx); if (!set) { set = new Set(); jobs.set(ctx, set); } set.add(p); p.finally(() => set.delete(p)); return p; }
  /** wait until every real pedal of this context is ready (offline renders) */
  SDAW.pedalsReady = async function (ctx) {
    // a finished load can start the next one (capture → its cabinet IR): wait a few rounds
    for (let i = 0; i < 4; i++) { const set = jobs.get(ctx); if (!set || !set.size) return; await Promise.allSettled([...set]); }
  };
  const dbg = d => Math.pow(10, d / 20);

  /* ---------- WebAudioPlugins ports (MIT, github.com/micbuffa/WebAudioPlugins) ----------
   * Each factory returns { in, out, set(s, tempo), dispose() } built from native nodes. */
  const BUFFA = {
    /** QuadraFuzz (Buffa / WASABI): 4 bands (147 Hz LP, 587 + 2490 Hz BP, 4980 Hz HP), a fuzz per band */
    quadrafuzz(ctx) {
      const g = { in: ctx.createGain(), out: ctx.createGain(), bands: [] };
      // the 4 bands are summed here, then a DC blocker (a symmetric fuzz on an asymmetric guitar wave leaves a DC offset)
      const sum = ctx.createGain(), dcb = ctx.createBiquadFilter(); dcb.type = 'highpass'; dcb.frequency.value = CONFIG_PEDALS.dcBlockHz; dcb.Q.value = 0.707;
      sum.connect(dcb); dcb.connect(g.out);
      const curve = gain => { const n = 4097, c = new Float32Array(n), deg = Math.PI / 180; for (let i = 0; i < n; i++) { const x = i * 2 / (n - 1) - 1; c[i] = (3 + gain) * x * 20 * deg / (Math.PI + gain * Math.abs(x)); } return c; };
      [['lowpass', 147], ['bandpass', 587], ['bandpass', 2490], ['highpass', 4980]].forEach(([t, f]) => {
        const fl = ctx.createBiquadFilter(); fl.type = t; fl.frequency.value = f; fl.Q.value = 0.7071;
        const sh = ctx.createWaveShaper(); sh.oversample = '2x';
        const lv = ctx.createGain();                                         // band level (follows Tone)
        g.in.connect(fl); fl.connect(sh); sh.connect(lv); lv.connect(sum); g.bands.push({ sh, lv, last: -1 });
      });
      g.set = s => {
        // the plugin's four band gains (0.6 / 0.8 / 0.5 / 0.5 by default) follow Dist; Tone lifts the two upper bands
        const w = [0.6, 0.8, 0.5 + 0.4 * s.tone, 0.5 + 0.5 * s.tone];
        g.bands.forEach((b, i) => { const k = Math.round(w[i] * s.amount * 150); if (k !== b.last) { b.sh.curve = curve(k); b.last = k; } });
        // the fuzz saturates, so changing its amount barely changes the highs: Tone also sets the band LEVELS
        // (upper bands ±quadraToneDb, low bands a little down when brighter; Tone 50 % = the original plugin).
        // A brighter tone is trimmed at the output so the volume stays about the same (guitar-like test: ±2 dB).
        const t = CONFIG_PEDALS.quadraToneDb * (s.tone * 2 - 1), up = Math.max(0, t);
        [-0.25 * up, -0.1 * up, t, t].forEach((db, i) => { g.bands[i].lv.gain.value = dbg(db); });
        g.out.gain.value = s.level * 1.6 * 5 * dbg(-0.4 * up);
      };
      g.dispose = () => { try { g.in.disconnect(); g.out.disconnect(); } catch (e) { /* */ } };
      return g;
    },
    /** PingPongDelay (Buffa / WASABI): left delay → right delay → feedback → left */
    pingpong(ctx) {
      const g = { in: ctx.createGain(), out: ctx.createGain() };
      const dl = ctx.createDelay(4), dr = ctx.createDelay(4), fb = ctx.createGain(), merge = ctx.createChannelMerger(2), wet = ctx.createGain(), dry = ctx.createGain(), mono = ctx.createGain();
      mono.channelCount = 1; mono.channelCountMode = 'explicit';
      g.in.connect(dry); dry.connect(g.out);
      // the guitar goes straight into the left delay. (In the original plugin it went through the feedback gain,
      // so the first echo was Feedback × Mix: ~10 dB quieter than the other delays, and NO echo at Feedback 0.)
      g.in.connect(mono); mono.connect(dl);
      fb.connect(dl); dl.connect(dr); dr.connect(fb);
      dl.connect(merge, 0, 0); dr.connect(merge, 0, 1); merge.connect(wet); wet.connect(g.out);
      g.set = (s, tempo) => {
        const beats = (SDAW.DELAY_SYNC[Math.round(s.time)] || SDAW.DELAY_SYNC[2]).beats, t = Math.min(1.9, beats * 60 / (tempo || 120));
        dl.delayTime.setTargetAtTime(t, ctx.currentTime, 0.05); dr.delayTime.setTargetAtTime(t, ctx.currentTime, 0.05);
        fb.gain.value = s.feedback; wet.gain.value = s.mix * 1.1; dry.gain.value = 1;
      };
      g.dispose = () => { try { g.in.disconnect(); g.out.disconnect(); fb.disconnect(); } catch (e) { /* */ } };
      return g;
    },
    /** StereoFlanger (Buffa / WASABI, after C. Wilson): cross-fed L/R delays swept by a triangle LFO */
    flanger(ctx) {
      const g = { in: ctx.createGain(), out: ctx.createGain() };
      const split = ctx.createChannelSplitter(2), merge = ctx.createChannelMerger(2), dL = ctx.createDelay(0.1), dR = ctx.createDelay(0.1);
      const fL = ctx.createGain(), fR = ctx.createGain(), osc = ctx.createOscillator(), depL = ctx.createGain(), depR = ctx.createGain(), wet = ctx.createGain(), dry = ctx.createGain();
      g.in.channelCount = 2; g.in.channelCountMode = 'explicit';
      g.in.connect(dry); dry.connect(g.out);
      g.in.connect(split); split.connect(dL, 0); split.connect(dR, 1);
      dL.connect(fL); dR.connect(fR); fL.connect(dR); fR.connect(dL);
      osc.type = 'triangle'; osc.connect(depL); osc.connect(depR); depL.connect(dL.delayTime); depR.connect(dR.delayTime); osc.start();
      dL.connect(merge, 0, 0); dR.connect(merge, 0, 1); merge.connect(wet); wet.connect(g.out);
      g.set = s => {
        const d = 0.003, depth = lin(0.0005, 0.0028, s.depth);
        dL.delayTime.value = d; dR.delayTime.value = d;
        depL.gain.value = depth; depR.gain.value = -depth;
        osc.frequency.value = logRange(0.05, 2, s.rate);
        fL.gain.value = fR.gain.value = 0.5; wet.gain.value = s.mix; dry.gain.value = 1 - s.mix * 0.3;
      };
      g.dispose = () => { try { osc.stop(); g.in.disconnect(); g.out.disconnect(); } catch (e) { /* */ } };
      return g;
    },
    /** WahVox (Buffa / WASABI, Vox V847): band-pass 450–1600 Hz, Q 7 → 2, +18 dB in; here rocked by an LFO */
    wah(ctx) {
      const g = { in: ctx.createGain(), out: ctx.createGain() };
      const boost = ctx.createGain(), bp = ctx.createBiquadFilter(), osc = ctx.createOscillator(), sweep = ctx.createGain(), wet = ctx.createGain(), dry = ctx.createGain();
      bp.type = 'bandpass'; bp.frequency.value = 850; bp.Q.value = 4;
      boost.gain.value = Math.pow(10, 18 / 20);
      g.in.connect(dry); dry.connect(g.out);
      g.in.connect(boost); boost.connect(bp); bp.connect(wet); wet.connect(g.out);
      osc.type = 'sine'; osc.connect(sweep); sweep.connect(bp.detune); osc.start();      // ±1100 cents ≈ 450 … 1600 Hz
      g.set = s => {
        osc.frequency.value = logRange(0.3, 6, s.rate);
        sweep.gain.value = 1100 * (0.2 + 0.8 * s.depth);
        wet.gain.value = s.mix * 0.35; dry.gain.value = 1 - s.mix * 0.85;
      };
      g.dispose = () => { try { osc.stop(); g.in.disconnect(); g.out.disconnect(); } catch (e) { /* */ } };
      return g;
    }
  };

  function addRealPath(ctx, st, type) {
    const GLx = () => window.GL;
    const IN = ctx.createGain(), sim = ctx.createGain(), real = ctx.createGain(), realOut = ctx.createGain();
    IN.connect(sim); sim.connect(st.in); IN.connect(real); real.gain.value = 0;
    realOut.connect(st.out);
    const simUpdate = st.update;
    st.in = IN;
    // parts of the real path, made when a real model is chosen the first time
    const R = st.real = { aw: null, awKind: '', nam: null, namKey: '', namReady: '', namInfo: null, ir: '', on: false, tok: 0 };
    let chain = null;
    /** the fixed part after the real node: tone / EQ / cabinet / level (per type) */
    function makeChain() {
      if (chain) return chain;
      const c = chain = { input: ctx.createGain(), lvl: ctx.createGain(), dry: ctx.createGain(), wet: ctx.createGain() };
      if (type === 'drive' || type === 'dist') {
        c.tone = ctx.createBiquadFilter(); c.tone.type = 'lowpass'; c.tone.Q.value = 0.6;
        c.input.connect(c.tone); c.tone.connect(c.lvl); c.lvl.connect(realOut);
      } else if (type === 'amp') {
        c.pre = ctx.createGain();
        c.bass = ctx.createBiquadFilter(); c.bass.type = 'lowshelf'; c.bass.frequency.value = 110;
        c.mid = ctx.createBiquadFilter(); c.mid.type = 'peaking'; c.mid.frequency.value = 650; c.mid.Q.value = 0.7;
        c.treb = ctx.createBiquadFilter(); c.treb.type = 'highshelf'; c.treb.frequency.value = 3200;
        c.pres = ctx.createBiquadFilter(); c.pres.type = 'peaking'; c.pres.frequency.value = 2800; c.pres.Q.value = 0.9;
        c.cab = ctx.createConvolver(); c.cabLP = ctx.createBiquadFilter(); c.cabLP.type = 'lowpass'; c.cabLP.frequency.value = 5200;
        c.irOn = ctx.createGain(); c.irOff = ctx.createGain(); c.irOn.gain.value = 0;
        c.input.connect(c.bass); c.bass.connect(c.mid); c.mid.connect(c.treb); c.treb.connect(c.pres);
        c.pres.connect(c.cab); c.cab.connect(c.irOn); c.irOn.connect(c.lvl);
        c.pres.connect(c.cabLP); c.cabLP.connect(c.irOff); c.irOff.connect(c.lvl);       // filter cabinet until the IR is loaded
        c.lvl.connect(realOut);
      } else if (type === 'delay' || type === 'reverb') {
        // parallel effect: the dry signal passes, the node is wet only
        real.connect(c.dry); c.dry.connect(realOut);
        c.input.connect(c.wet); c.wet.connect(realOut);
      } else { c.input.connect(c.lvl); c.lvl.connect(realOut); }
      return c;
    }
    function useAw(kind) {
      const G = GLx();
      if (!G || !G.awEnsure) return false;
      if (!G.awReady(ctx)) { track(ctx, G.awEnsure(ctx).then(ok => { if (ok && st.last) st.update(st.last.s, st.last.tempo); })); return false; }
      if (R.awKind !== kind) {
        if (R.aw) G.awDispose(R.aw);
        R.aw = G.awNode(ctx, kind, {}); R.awKind = kind;
        R.aw.connect(makeChain().input);
      }
      if (!R.on) { real.connect(R.aw); R.on = true; }
      return true;
    }
    function useNam(key) {
      const G = GLx();
      if (!G || !G.createNamNode || !G.namAvailable()) return false;
      const k = G.userKey(key);
      if (R.namKey !== k) {
        R.namKey = k; R.namReady = ''; const tok = ++R.tok;
        track(ctx, (async () => {
          if (!R.nam) {
            R.nam = await G.createNamNode(ctx); R.nam.connect(makeChain().input);
            if (type === 'amp') makeChain().pre.connect(R.nam);                       // amp: input gain → capture
          }
          const info = await G.namLoad(R.nam, k, () => tok === R.tok);
          if (!info || tok !== R.tok) return;
          R.namInfo = info; R.namReady = k;
          if (st.last) st.update(st.last.s, st.last.tempo);
        })().catch(err => { console.warn('Pedal NAM', err); if (SDAW.toast && key.startsWith('user:')) SDAW.toast('⚠ ' + (key === 'user:amp' ? 'Amp' : 'Pedal') + ' capture: ' + err.message); }));
      }
      if (R.namReady !== k) return false;
      if (!R.on) { real.connect(type === 'amp' ? makeChain().pre : R.nam); R.on = true; }
      return true;
    }
    function useIR(file, fallback) {
      const G = GLx(), c = makeChain();
      if (!file || !G || !G.loadIRBuffer) return;
      const k = G.userKey(file);
      if (R.ir === k) return; R.ir = k;
      track(ctx, G.loadIRBuffer(ctx, k).then(buf => { if (R.ir !== k) return; c.cab.buffer = buf; c.irOn.gain.value = 1; c.irOff.gain.value = 0; })
        .catch(() => { if (fallback && fallback !== file) { R.ir = ''; useIR(fallback); } }));
    }
    function useBuffa(kind) {
      if (R.bfKind !== kind) {
        if (R.bf) R.bf.dispose();
        R.bf = BUFFA[kind](ctx); R.bfKind = kind; R.bf.out.connect(realOut);
      }
      if (chain && chain.dry) chain.dry.gain.value = 0;           // the port has its own dry signal
      if (!R.on) { real.connect(R.bf.in); R.on = true; }
      return true;
    }
    function off() {
      if (R.on) { try { real.disconnect(); } catch (e) { /* */ } R.on = false; if (chain && (type === 'delay' || type === 'reverb')) real.connect(chain.dry); }
    }
    st.update = (s, tempo) => {
      st.last = { s, tempo };
      const m = SDAW.pedalModel(type, s.model);
      let ok = false;
      if (R.on && R.kindOn !== (m.aw || m.nam || m.buffa)) off();      // another real model: reconnect
      if (m.aw) ok = useAw(m.aw);
      else if (m.nam) ok = useNam(m.nam);
      else if (m.buffa) ok = useBuffa(m.buffa);
      if (!ok) off(); else R.kindOn = m.aw || m.nam || m.buffa;
      if (!m.aw && !m.nam && !m.buffa) { sim.gain.value = 1; real.gain.value = 0; simUpdate(s, tempo); return; }
      // the simulation stands in while the real model loads
      simUpdate(Object.assign({}, s, { model: m.fallback || SDAW.PEDAL_MODELS[type][0].id }), tempo);
      sim.gain.value = ok ? 0 : 1; real.gain.value = ok ? 1 : 0;
      if (!ok) return;
      if (m.buffa) { R.bf.set(s, tempo); return; }
      const c = makeChain(), G = GLx(), M = G.awMap;
      if (type === 'drive' || type === 'dist') {
        if (m.aw) G.awSet(R.aw, m.aw === 'aw-drive' ? M.drive(s.amount) : M.density(s.amount));
        c.tone.frequency.value = logRange(1200, 14000, s.tone);
        // levels matched to the simulated pedals of this board (TS / DS-1 at the same Level knob)
        const comp = m.aw === 'aw-drive' ? 6 : 0;
        c.lvl.gain.value = dbg(comp) * s.level * 1.6;
      } else if (type === 'amp') {
        const loud = R.namInfo && Number.isFinite(R.namInfo.loudness) ? R.namInfo.loudness : -18;
        c.pre.gain.value = dbg(lin(-12, 14, s.gain));                                // how hard the guitar hits the amp
        c.bass.gain.value = lin(-10, 10, s.bass); c.mid.gain.value = lin(-10, 10, s.mid); c.treb.gain.value = lin(-10, 10, s.treble);
        c.pres.gain.value = lin(-4, 8, s.presence);
        // the captures are normalized to -18 dB, then trimmed so they play as loud as their fallback model
        // (without the trim the amp became 6–22 dB quieter the moment the capture finished loading)
        const trim = Number.isFinite(m.trim) ? m.trim : CONFIG_PEDALS.namUserTrimDb;
        c.lvl.gain.value = dbg(-18 - loud + trim) * s.level * 1.6;
        useIR(m.ir, m.irFallback);
      } else if (type === 'chorus') {
        const rate = lin(m.rate[0], m.rate[1], s.rate), sr = ctx.sampleRate;
        const P = m.map === 'ensemble' ? M.ensemble(rate, s.depth, s.mix) : m.map === 'vibrato' ? M.vibrato(rate, s.depth, s.mix, sr)
          : m.map === 'tremolo' ? M.tremolo(rate, s.depth * s.mix) : M.chorus(rate, s.depth, m.map === 'flanger' ? 0.5 * s.mix : s.mix, sr, m.map === 'flanger');
        G.awSet(R.aw, P);
        c.lvl.gain.value = dbg((m.map === 'ensemble' ? 9 : m.map === 'chorus' ? 3 : m.map === 'flanger' ? 2 : 0) * Math.min(1, s.mix * 1.5));
      } else if (type === 'delay') {
        const beats = (SDAW.DELAY_SYNC[Math.round(s.time)] || SDAW.DELAY_SYNC[2]).beats;
        G.awSet(R.aw, M.tape(Math.min(1.8, beats * 60 / (tempo || 120)), s.feedback, 0.5, 0.35));
        c.dry.gain.value = 1; c.wet.gain.value = s.mix * 1.2;
      } else if (type === 'reverb') {
        G.awSet(R.aw, M.galactic(3.2, s.tone));
        c.dry.gain.value = 1; c.wet.gain.value = s.mix * 1.4;
      }
    };
    R.dispose = () => {
      const G = GLx();
      R.tok++;
      if (R.aw && G) G.awDispose(R.aw);
      if (R.nam) { try { R.nam.port.postMessage({ type: 'dispose' }); R.nam.disconnect(); } catch (e) { /* closed */ } }
      if (R.bf) R.bf.dispose();
    };
  }

})(window.SDAW);
