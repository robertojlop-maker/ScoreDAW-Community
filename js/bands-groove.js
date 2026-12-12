/* =============================================================================
 *  BANDS-GROOVE.JS — pop-funk and retro-soul profiles (part 2 of the new bands)
 *  -----------------------------------------------------------------------------
 *  Michael Jackson · Bruno Mars
 *
 *  Same format as bands.js / bands-classic.js. Both artists are built on the
 *  groove first: a 16th-note pocket, a bass line that moves, funk rhythm guitar
 *  (muted scratches and short chord stabs), keyboards, a horn section with riffs,
 *  harmony and answers, hand claps, and stacked backing vocals.
 *
 *  What the profiles come from (published production notes, interviews, reviews):
 *   - Michael Jackson: Thriller-era records built on a drum machine (LinnDrum) under
 *     session players, synth bass doubled by electric bass, sharp rhythm guitar,
 *     horn bursts arranged by Jerry Hey, synth chord stabs; disco-funk with strings
 *     and horns (Off the Wall); rock crossovers with a hard guitar solo; the swung
 *     "new jack swing" beat of Dangerous (Teddy Riley); soft ballads with electric
 *     piano. Vocal: a light high tenor with falsetto, rhythmic vocal noises.
 *   - Bruno Mars: groove-first retro pop — Minneapolis / Dayton funk with horn
 *     exclamation points, 90s new-jack R&B, 70s Philadelphia soul (strings,
 *     glockenspiel, backbeat guitar skank), Motown / doo-wop pop and piano ballads.
 *  Riffs, bass lines, patterns and progressions are ORIGINAL material in those
 *  idioms. Voz Viva cannot imitate either voice: the vocal part is a melody for the
 *  local singers (tenor range) with harmonies; the essence is in the arrangement.
 *
 *  Load order: after bands-classic.js, before songgen.js / rock-voices.js.
 * ============================================================================= */

(function (SDAW) {
  'use strict';

  /* ------------------------------------------------------------------ CONFIG -- */
  const CONFIG_GROOVE_BANDS = {
    family: '🎸 Bands',
    enabled: { mj: true, brunomars: true }
  };
  SDAW.CONFIG_GROOVE_BANDS = CONFIG_GROOVE_BANDS;

  const STYLES = SDAW.STYLES, BANDS = SDAW.BANDS || (SDAW.BANDS = {});
  if (!STYLES) return;

  /* ---- helpers (same as bands.js) ---- */
  function T(id, name, role, inst, o) { return Object.assign({ id, name, role, inst, on: true, vol: 0.75, pan: 0 }, o || {}); }
  function IN(str) { const o = {}; (str || '').split(/\s+/).filter(Boolean).forEach(kv => { const [k, v] = kv.split(':'); o[k] = parseFloat(v); }); return o; }
  function P(n, mode, use, c, t) { const p = { n, m: mode, use, c }; if (t) p.t = t; return p; }
  function CE(str) { return str.split('|').map(b => b.trim().split(/\s+/).map(x => x.split(':').map(Number))); }
  function band(name, def) {
    if (CONFIG_GROOVE_BANDS.enabled[def.band] === false) return;
    def.family = CONFIG_GROOVE_BANDS.family; def.groove = true;
    STYLES[name] = def; BANDS[def.band] = name;
  }
  const ROCK_SCALES = { all: { major: 'Major Pentatonic', minor: 'Minor Pentatonic' }, solo: { major: 'Major Blues', minor: 'Blues' }, always: true };
  const FUNK_SCALES = { all: { major: 'Mixolydian', minor: 'Dorian' }, solo: { major: 'Major Blues', minor: 'Minor Pentatonic' }, always: true };

  /* ======================================================== LEAD GUITARISTS == */
  const HEROES = SDAW.legends && SDAW.legends.HEROES;
  const H = (name, tag, o) => Object.assign({ name, tag, vib: 'vib', bend: 0.35, slide: 0.25, legato: 0.3, fit: true }, o);
  if (HEROES) Object.assign(HEROES, {
    mjguitar: H('Pop-funk session guitar (Michael Jackson records)', 'short funky answers between the vocal lines: muted 16ths, double stops in sixths and thirds, octave licks, clean pentatonic phrases', {
      pool: 'blues', scale: { minor: 'dorian', major: 'mixo' }, run: { minor: 'minPent', major: 'majPent' }, bend: 0.3, legato: 0.3, slide: 0.35, sparse: 1,
      sig: [[['ds', 8, { kind: 'sixths' }], ['rest', 8]], [['oct', 8, {}], ['ds', 8, { kind: 'thirds' }]], [['chick', 8, {}], ['mel', 8, {}]], [['rest', 4], ['run', 12, { g: 3, dir: -1 }]], [['cell', 16, {}]]],
      peak: [[['hold', 8, { bend: 1, high: 1 }], ['run', 8, { g: 4, dir: -1, fast: 1 }]], [['oct', 16, {}]]],
      fill: [[['ds', 8, { kind: 'sixths' }]], [['chick', 8, {}]], [['oct', 8, {}]]] }),
    brunogtr: H('Retro-soul & funk guitar (Bruno Mars records)', 'soul and funk vocabulary: double stops in sixths, chord embellishments, singing bends, octave melodies, 16th-note rhythmic licks', {
      pool: 'blues', scale: { minor: 'dorian', major: 'mixo' }, run: { minor: 'minPent', major: 'majPent' }, bend: 0.5, legato: 0.4, slide: 0.4,
      sig: [[['ds', 16, { kind: 'hendrix' }]], [['ds', 8, { kind: 'sixths' }], ['hold', 8, { bend: 1 }]], [['oct', 8, {}], ['mel', 8, {}]], [['hold', 6, { bend: 1 }], ['run', 10, { g: 3, dir: -1 }]],
        [['cell', 16, {}]], [['chick', 8, {}], ['ds', 8, { kind: 'thirds' }]]],
      peak: [[['uni', 8, {}], ['run', 8, { g: 4, dir: -1, fast: 1 }]], [['hold', 8, { bend: 1, high: 1 }], ['oct', 8, {}]]],
      fill: [[['ds', 8, { kind: 'sixths' }]], [['ds', 8, { kind: 'hendrix' }]], [['chick', 8, {}]]] })
  });

  /* ======================================================= MICHAEL JACKSON == */
  band('Michael Jackson', {
    band: 'mj',
    desc: 'Pop-funk built on the groove: a tight drum-machine pocket with hand claps and 16th hats, a synth bass ostinato that moves, sharp funk rhythm guitar, synth chord stabs, horn bursts, stacked backing vocals with call-and-response. Thriller-era pop-funk, Off-the-Wall disco with strings, rock crossovers with a hard guitar solo, swung new-jack beats and soft electric-piano ballads.',
    tempo: [104, 126, 116], swing: 0, grid: 16, key: { major: 'E', minor: 'F#' }, mode: 'minor',
    keys: { major: ['E', 'A', 'D', 'G', 'B'], minor: ['F#', 'B', 'E', 'C#', 'D#'] }, minor: 0.65,   // 0.65: the share of minor keys in the user's MJ library
    structures: {
      Short: 'Intro:4 Verse:8 Pre-Chorus:4 Chorus:8 Break:4 Chorus:8 Outro:4',
      Standard: 'Intro:8 Verse:8 Pre-Chorus:4 Chorus:8 Verse:8 Pre-Chorus:4 Chorus:8 Bridge:8 Chorus:8 Outro:8',
      Extended: 'Intro:8 Verse:8 Verse:8 Pre-Chorus:4 Chorus:8 Verse:8 Pre-Chorus:4 Chorus:8 Break:8 Bridge:8 Chorus:8 Chorus:8 Outro:8'
    },
    progs: [
      // minor pop-funk (Thriller era) and new jack swing
      P('Minor groove i–i–bVII–bVII', 'minor', 'verse intro', 'i i bVII bVII', 'pop80s newjack'), P('Minor i7–iv7 vamp', 'minor', 'verse intro', 'i7 iv7 i7 iv7', 'pop80s newjack discofunk'),
      P('Minor i–bVI–bVII–i', 'minor', 'verse chorus', 'i bVI bVII i', 'pop80s rockpop'), P('Minor i7 (one-chord vamp)', 'minor', 'verse intro', 'i7 i7 i7 i7', 'pop80s newjack'),
      P('Minor pre: iv7–v7–bVImaj7–bVII', 'minor', 'pre', 'iv7 v7 bVImaj7 bVII', 'pop80s newjack'), P('Minor pre: bVImaj7–bVII–bVImaj7–V7', 'minor', 'pre', 'bVImaj7 bVII bVImaj7 V7', 'pop80s newjack'),
      P('Minor chorus: bVI–bVII–i–i', 'minor', 'chorus', 'bVI bVII i i', 'pop80s rockpop newjack'), P('Minor chorus: i–bVII–bVI–bVII', 'minor', 'chorus solo', 'i bVII bVI bVII', 'pop80s rockpop'),
      P('Minor chorus: bIIImaj7–bVII–i7–i7', 'minor', 'chorus', 'bIIImaj7 bVII i7 i7', 'pop80s newjack'), P('Minor chorus: iv7–v7–i7–i7', 'minor', 'chorus', 'iv7 v7 i7 i7', 'pop80s discofunk'),
      P('Minor bridge: bVImaj7–bVII–bIIImaj7–V7', 'minor', 'bridge', 'bVImaj7 bVII bIIImaj7 V7', 'pop80s newjack'), P('New jack i7–bVII–bVI–V7', 'minor', 'verse chorus', 'i7 bVII bVI V7', 'newjack'),
      // major-key pop-funk (the brighter songs of the same era)
      P('Pop I–V/VII–vi7–IVmaj7', 'major', 'verse intro', 'I V/VII vi7 IVmaj7', 'pop80s'), P('Pop vi7–IVmaj7–I–V', 'major', 'verse', 'vi7 IVmaj7 I V', 'pop80s'),
      P('Pop pre: IVmaj7–V–iii7–vi7', 'major', 'pre', 'IVmaj7 V iii7 vi7', 'pop80s'), P('Pop chorus: IV–V–iii7–vi7', 'major', 'chorus solo', 'IV V iii7 vi7', 'pop80s'),
      P('Pop bridge: ii7–iii7–IVmaj7–IV/V', 'major', 'bridge', 'ii7 iii7 IVmaj7 IV/V', 'pop80s'),
      // disco-funk (major 7ths and dominant 7ths, IV over V)
      P('Disco Imaj7–ii7 vamp', 'major', 'verse intro', 'Imaj7 ii7 Imaj7 ii7', 'discofunk'), P('Disco ii7–V7–Imaj7–vi7', 'major', 'verse chorus', 'ii7 V7 Imaj7 vi7', 'discofunk ballad'),
      P('Disco IVmaj7–iii7–ii7–Imaj7', 'major', 'chorus pre', 'IVmaj7 iii7 ii7 Imaj7', 'discofunk ballad'), P('Disco pre: vi7–ii7–IV/V–IV/V', 'major', 'pre', 'vi7 ii7 IV/V IV/V', 'discofunk ballad'),
      P('Disco chorus: Imaj7–vi7–IVmaj7–IV/V', 'major', 'chorus', 'Imaj7 vi7 IVmaj7 IV/V', 'discofunk ballad'), P('Disco bridge: iii7–vi7–ii7–V7', 'major', 'bridge', 'iii7 vi7 ii7 V7', 'discofunk'),
      // rock crossover
      P('Rock i–bVII–bVI–bVII', 'minor', 'verse chorus solo', 'i bVII bVI bVII', 'rockpop'), P('Rock i–i–bIII–IV', 'minor', 'verse', 'i i bIII IV', 'rockpop'),
      P('Rock pre: bVI–bVI–bVII–bVII', 'minor', 'pre', 'bVI bVI bVII bVII', 'rockpop'), P('Rock bridge: iv–iv–bVI–bVII', 'minor', 'bridge', 'iv iv bVI bVII', 'rockpop'),
      // soft ballads
      P('Ballad Imaj7–iii7–vi7–IV/V', 'major', 'verse intro', 'Imaj7 iii7 vi7 IV/V', 'ballad'), P('Ballad IVmaj7–V/IV–iii7–vi7', 'major', 'pre chorus', 'IVmaj7 V/IV iii7 vi7', 'ballad'),
      P('Ballad chorus: IV–I/III–ii7–IV/V', 'major', 'chorus', 'IV I/III ii7 IV/V', 'ballad'), P('Ballad bridge: bVImaj7–bVII–Imaj7–Imaj7', 'major', 'bridge', 'bVImaj7 bVII Imaj7 Imaj7', 'ballad'),
      // minor-key ballads
      P('Minor ballad i7–bVImaj7–bIIImaj7–bVII', 'minor', 'verse intro', 'i7 bVImaj7 bIIImaj7 bVII', 'ballad'), P('Minor ballad pre: iv7–v7–bVImaj7–bVII', 'minor', 'pre', 'iv7 v7 bVImaj7 bVII', 'ballad'),
      P('Minor ballad chorus: bVImaj7–bVII–i7–i7', 'minor', 'chorus', 'bVImaj7 bVII i7 i7', 'ballad'), P('Minor ballad bridge: bIIImaj7–bVII–iv7–V7', 'minor', 'bridge', 'bIIImaj7 bVII iv7 V7', 'ballad')
    ],
    tracks: [
      T('drums', 'Drums', 'drums', 'Acoustic Kit', { kit: 'set', vol: 0.86, pat: {
        intro: { kick: 'X.......X.......', snare: '....X.......X...', clap: '....x.......x...', hhc: 'x-x-x-x-x-x-x-x-' },
        verse: { kick: 'X.....x...X.....', snare: '....X.......X...', clap: '....x.......x...', hhc: 'x-x-x-x-x-x-x-x-' },
        pre: { kick: 'X...X...X...X...', snare: '....X.......X...', hhc: 'x-x-x-x-x-x-x-x-' },
        chorus: { kick: 'X.....x.X.....x.', snare: '....X.......X...', clap: '....x.......x...', hhc: 'x-x-x-x-x-x-x-..', hho: '..............x.' },
        solo: { kick: 'X.....x.X.....x.', snare: '....X.......X...', clap: '....x.......x...', hhc: 'x-x-x-x-x-x-x-x-' },
        bridge: { kick: 'X.......X.......', snare: '....X.......X...', hhc: 'x.x.x.x.x.x.x.x.' },
        fill: { snare: '........X.X.XxXx', tom1: '............X...', tom2: '..............X.', kick: 'X.......X.......' } } }),
      T('shaker', 'Shaker', 'drums', 'Shaker', { kit: 'shaker', vol: 0.4, pan: 0.35, in: IN('intro:0 verse:1 pre:1 chorus:1 bridge:0 solo:1 outro:1'), pat: { verse: { hhc: 'xoxoxoxoxoxoxoxo' } } }),
      // a synth bass ostinato that moves. The user's MJ library (24 tabs): a steady 8th-note pulse with the
      // anticipation on the '&' of 4, and the line moving by STEPS (±2 semitones 34 %, repeats 29 %, leaps rare)
      T('bass', 'Synth Bass', 'bass', 'Synthesizer - Bass', { play: 'style', plays: ['style', '8ths', 'roots'], fx: 'Dry', vol: 0.86,
        motion: 0.85, motionFigures: { walk: 4, climb: 3, approach: 2, fifths: 1 }, p: { style: {
        intro: '0:R:2 2:R:1 3:5:1 4:8:2 6:R:2 8:R:2 10:b7:1 11:8:1 12:5:2 14:R:2', verse: '0:R:2 2:R:2 4:2:2 6:3:2 8:5:2 10:4:2 12:3:2 14:2:2',
        pre: '0:R:2 2:R:2 4:5:2 6:R:2 8:R:2 10:R:2 12:5:2 14:A:2', chorus: '0:R:1 2:R:1 3:8:1 6:R:1 8:5:2 10:R:1 11:8:1 12:b7:2 14:A:2',
        solo: '0:R:1 2:R:1 3:8:1 6:R:1 8:5:2 10:R:1 11:8:1 12:b7:2 14:A:2', bridge: '0:R:3 3:R:1 6:5:2 8:R:4 12:8:2 14:A:2' } } }),
      T('rhythm', 'Funk Guitar', 'strum', 'Electric Guitar - Clean', { alt: 'guitar', play: 'funk', plays: ['funk', 'funkline', 'chords', 'strum', 'bandriff'], fx: 'Funk (Comp + Clean)', vol: 0.5, pan: -0.4,
        p: { funk: { intro: 'x.xxX.x.x.xxX.x.', verse: 'x.xxX.x.x.xxX.x.', pre: 'X.x.X.xxX.x.X.xx', chorus: 'X.xxX.x.xXx.X.x.', bridge: 'X.......X...x.x.', solo: 'X.xxX.x.xXx.X.x.', outro: 'X.xxX.x.xXx.X.x.' } } }),
      T('synth', 'Synth Stabs', 'harmony', 'Synthesizer - Warm Poly', { alt: 'keys', play: 'chords', plays: ['chords', 'pad'], fx: 'Synth Wide', vol: 0.42, pan: 0.3, in: IN('intro:1 verse:.5 pre:1 chorus:1 bridge:1 solo:1 outro:1'),
        p: { chords: { intro: '0:1 3:1 6:2 10:1 12:2', verse: '0:1 3:1 6:2 10:1 12:2', pre: '0:4 4:4 8:4 12:4', chorus: '0:2 3:1 6:2 8:2 11:1 14:2', bridge: '0:8 8:8', solo: '0:2 3:1 6:2 8:2 11:1 14:2' } } }),
      T('pad', 'Synth Pad', 'harmony', 'Synthesizer - Analog Pad', { alt: 'pad', on: false, play: 'pad', plays: ['pad'], fx: 'Synth Wide', vol: 0.32, in: IN('intro:1 verse:.5 pre:1 chorus:1 bridge:1 solo:1 outro:1') }),
      T('ep', 'Electric Piano', 'harmony', 'Electric Piano', { alt: 'keys', on: false, play: 'mix', plays: ['mix', 'chords', 'arp', 'pad'], fx: 'Room', vol: 0.46, pan: -0.2,
        mix: { intro: 'arp', verse: 'chords', pre: 'chords', chorus: 'chords', bridge: 'arp', solo: 'chords', outro: 'arp' },
        p: { arp: { intro: '0.1.2.3.2.1.2.3.', bridge: '0.2.1.3.2.3.1.2.', outro: '0.1.2.3.2.1.2.3.' }, chords: { verse: '0:3 3:3 6:2 8:3 11:3 14:2', pre: '0:4 4:4 8:4 12:4', chorus: '0:2 2:2 6:2 8:2 10:2 14:2', solo: '0:3 3:3 6:2 8:3 11:3 14:2' } } }),
      T('strings', 'Strings', 'harmony', 'String Ensemble', { alt: 'pad', on: false, play: 'pad', plays: ['pad', 'chords'], fx: 'Hall', vol: 0.38, in: IN('intro:.5 verse:0 pre:1 chorus:1 bridge:1 solo:.5 outro:1') }),
      // the horn section: trumpet riffs, tenor sax in harmony, trombone an octave below
      T('horns', 'Trumpet', 'horns', 'Trumpet', { alt: 'lead', play: 'riffs', plays: ['riffs', 'answers'], fx: 'Brass Room', vol: 0.58, pan: 0.25, in: IN('intro:.5 verse:0 pre:.5 chorus:1 bridge:.5 solo:1 outro:1') }),
      T('sax', 'Tenor Sax', 'horn2', 'Tenor Sax', { alt: 'lead', leadOf: 'horns', play: 'harmony', plays: ['harmony', 'unison'], fx: 'Brass Room', vol: 0.5, pan: -0.25, in: IN('intro:.5 verse:0 pre:.5 chorus:1 bridge:.5 solo:1 outro:1') }),
      T('trombone', 'Trombone', 'horn2', 'Trombone', { alt: 'lead', leadOf: 'horns', play: 'unison', plays: ['unison', 'harmony'], fx: 'Brass Room', vol: 0.46, pan: 0.1, in: IN('intro:.5 verse:0 pre:.5 chorus:1 bridge:.5 solo:1 outro:1') }),
      T('lead', 'Lead Guitar', 'melody', 'Electric Guitar - Lead', { alt: 'lead', fx: 'Lead Clean (Delay)', vol: 0.62, pan: 0.15, lead: true, in: IN('intro:0 verse:.25 pre:0 chorus:0 bridge:.5 solo:1 outro:.25'),
        mel: { bends: true, vibrato: true, slides: true } })
    ],
    vocal: { gender: 'male', range: [57, 76], voices: 3, choir: ['hook', 'harmony', 'call'], scoop: 0.1, melisma: 0.25, lift: 6, above: true,
      reg: { verse: 0.5, pre: 0.6, chorus: 0.72, bridge: 0.6, outro: 0.7 },
      cells: {
        verse: CE('0:1 1:1 2:2 4:1 5:1 6:2 8:2 10:2 12:4 | 2:1 3:1 4:2 6:1 7:1 8:2 10:2 12:2 14:2 | 1:1 2:1 3:1 4:2 6:2 9:1 10:2 12:4 | 0:2 3:1 4:2 6:2 8:1 9:1 10:2 12:2 14:2'),
        pre: CE('0:2 2:2 4:2 6:2 8:4 12:4 | 2:2 4:2 6:2 8:8'),
        chorus: CE('0:2 2:2 4:4 8:2 10:2 12:4 | 0:3 3:3 6:2 8:4 12:4 | 2:2 4:2 6:2 8:8 | 0:4 4:2 6:2 8:4 12:2 14:2'),
        bridge: CE('0:4 4:4 8:8 | 0:2 2:2 4:4 8:8')
      } },
    leadPlan: { intro: 'rest', verse: 'fills', pre: 'rest', chorus: 'rest', bridge: 'fills', solo: 'solo', outro: 'fills' },
    melody: { heroes: ['mjguitar'], scales: FUNK_SCALES },
    types: {
      pop80s: { n: 'Pop-funk — synth bass ostinato, drum machine, synth stabs, horns', w: 3,
        d: 'A tight drum-machine groove with claps and a shaker, a synth bass ostinato that moves under the whole song, muted funk guitar scratches, synth chord stabs, the horns bursting in the chorus, call-and-response backing vocals and a long groove outro.',
        set: { minor: 0.75 } },
      discofunk: { n: 'Disco-funk — octave bass, strings, electric piano, horns', w: 2,
        d: 'Four on the floor with open hats on the offbeats, an electric bass jumping octaves, strings and electric piano on major-7th chords, chicken-scratch guitar and the horn section answering the voice.',
        set: { tempo: [108, 122, 114], minor: 0.2 },
        tracks: {
          drums: { pat: {
            intro: { kick: 'X...X...X...X...', snare: '....X.......X...', hhc: 'x.x.x.x.x.x.x.x.', hho: '..x...x...x...x.' },
            verse: { kick: 'X...X...X...X...', snare: '....X.......X...', hhc: 'x-x-x-x-x-x-x-x-', hho: '..x...x...x...x.' },
            pre: { kick: 'X...X...X...X...', snare: '....X.......X...', hhc: 'x-x-x-x-x-x-x-x-' },
            chorus: { kick: 'X...X...X...X...', snare: '....X.......X...', clap: '....x.......x...', hho: '..x...x...x...x.' },
            solo: { kick: 'X...X...X...X...', snare: '....X.......X...', hho: '..x...x...x...x.' } } },
          bass: { inst: 'Electric Bass - Finger', name: 'Bass', p: { style: {
            intro: '0:R:2 2:8:2 4:R:2 6:8:2 8:R:2 10:8:2 12:R:2 14:8:2', verse: '0:R:2 2:8:2 4:R:2 6:8:2 8:R:2 10:8:2 12:5:2 14:8:2',
            pre: '0:R:2 2:8:2 4:R:2 6:8:2 8:R:2 10:8:2 12:R:2 14:A:2', chorus: '0:R:2 2:8:2 4:R:2 6:8:2 8:5:2 10:8:2 12:b7:2 14:A:2',
            solo: '0:R:2 2:8:2 4:R:2 6:8:2 8:5:2 10:8:2 12:b7:2 14:A:2', bridge: '0:R:4 4:8:2 6:R:2 8:5:4 12:8:2 14:A:2' } } },
          strings: { on: true }, ep: { on: true }, synth: { on: false }, shaker: { in: IN('intro:1 verse:1 pre:1 chorus:1 bridge:.5 solo:1 outro:1') } } },
      rockpop: { n: 'Rock crossover — distorted riff, driving beat, hard guitar solo', w: 2,
        d: 'A distorted guitar riff over a driving straight beat and a synth pad, the voice tense and high, a short shouted chorus, and a hard, fast rock guitar solo in the middle.',
        set: { tempo: [128, 142, 134], minor: 0.85, melody: { heroes: ['vanhalen', 'mjguitar'], scales: ROCK_SCALES }, leadPlan: { intro: 'rest', verse: 'fills', solo: 'solo', outro: 'solo' } },
        tracks: {
          drums: { pat: {
            verse: { kick: 'X.......X.x.....', snare: '....X.......X...', hhc: 'X.x.X.x.X.x.X.x.' },
            chorus: { kick: 'X.....x.X.x.....', snare: '....X.......X...', hho: 'X...X...X...X...' },
            solo: { kick: 'X.....x.X.x.....', snare: '....X.......X...', ride: 'X.x.X.x.X.x.X.x.' } } },
          rhythm: { play: 'bandriff', fx: 'Rock Distortion (DS-1)', vol: 0.56, riffs: {
            intro: ['0:0:2p 2:0:2p 4:3:2 6:0:2p 8:5:2 10:3:2 12:0:2p 14:C:2a', '0:C:3a 3:C:1. 6:0:2p 8:C:3a 11:C:1. 14:5:2'],
            verse: ['0:0:2p 2:0:2p 4:3:2 6:0:2p 8:5:2 10:3:2 12:0:2p 14:C:2a', '0:c:2p 2:c:2p 4:c:2p 6:c:2p 8:C:2a 10:c:2p 12:c:2p 14:C:2a'],
            chorus: ['0:C:6a 6:C:2 8:C:6a 14:C:2', '0:C:4a 4:C:2 6:C:2 8:C:4a 12:C:2 14:C:2'], bridge: ['0:C:16r'] } },
          synth: { on: false }, pad: { on: true }, horns: { on: false }, sax: { on: false }, trombone: { on: false }, shaker: { on: false },
          lead: { fx: 'Lead (TS + Delay)', vol: 0.7, in: IN('intro:0 verse:.25 pre:0 chorus:.25 bridge:.5 solo:1 outro:1'), mel: { bends: true, vibrato: true, slides: true, harmonics: true, fast: true } } } },
      newjack: { n: 'New jack swing — swung 16ths, 808 hits, synth bass, stabs', w: 2,
        d: 'A swung 16th-note beat with hard snare hits and claps on the backbeat, a syncopated synth bass, synth stabs on the offbeats and chanted group vocals.',
        set: { tempo: [100, 112, 106], swing: 0.6, grid: 16, minor: 0.8 },
        tracks: {
          drums: { inst: '808 Kit', kit: 'set808', pat: {
            intro: { kick: 'X..x..x...X..x..', snare: '....X.......X...', clap: '....X.......X...', hhc: 'x.xxx.xxx.xxx.xx' },
            verse: { kick: 'X..x..x...X..x..', snare: '....X.......X...', clap: '....X.......X...', hhc: 'x.xxx.xxx.xxx.xx' },
            pre: { kick: 'X.....x...X.....', snare: '....X.......X...', hhc: 'x.xxx.xxx.xxx.xx' },
            chorus: { kick: 'X..x..x...X.x..x', snare: '....X.......X...', clap: '....X.......X...', hhc: 'x.xxx.xxx.xxx.xx', hho: '..............x.' },
            solo: { kick: 'X..x..x...X..x..', snare: '....X.......X...', clap: '....X.......X...', hhc: 'x.xxx.xxx.xxx.xx' } } },
          bass: { p: { style: { intro: '0:R:3 3:R:1 6:8:2 10:R:1 11:5:1 14:b7:2', verse: '0:R:3 3:R:1 6:8:2 10:R:1 11:5:1 14:b7:2', chorus: '0:R:2 3:8:1 6:R:2 8:5:2 11:R:1 12:b7:2 14:A:2', solo: '0:R:2 3:8:1 6:R:2 8:5:2 11:R:1 12:b7:2 14:A:2' } } },
          synth: { p: { chords: { intro: '2:1 6:1 10:1 14:1', verse: '2:1 6:1 10:1 14:1', pre: '0:4 4:4 8:4 12:4', chorus: '0:1 2:1 6:1 8:1 10:1 14:1', bridge: '0:8 8:8', solo: '2:1 6:1 10:1 14:1' } } },
          horns: { on: false }, sax: { on: false }, trombone: { on: false }, shaker: { on: false },
          rhythm: { in: IN('intro:0 verse:.5 pre:.5 chorus:1 bridge:.5 solo:1 outro:1') } } },
      ballad: { n: 'Soft ballad — electric piano, pad, clean guitar arpeggios', w: 2,
        d: 'Electric piano arpeggios on major-7th chords, a soft pad and clean guitar arpeggios, gentle drums with a side-stick feel, a bass that walks between the chords, and soft stacked harmonies in the chorus.',
        set: { tempo: [70, 92, 80], minor: 0.12, leadPlan: { intro: 'melody', verse: 'rest', chorus: 'fills', solo: 'melody', outro: 'melody' },
          structures: {
            Short: 'Intro:4 Verse:8 Chorus:8 Verse:8 Chorus:8 Outro:4',
            Standard: 'Intro:4 Verse:8 Pre-Chorus:4 Chorus:8 Verse:8 Pre-Chorus:4 Chorus:8 Bridge:8 Chorus:8 Outro:4',
            Extended: 'Intro:8 Verse:8 Pre-Chorus:4 Chorus:8 Verse:8 Pre-Chorus:4 Chorus:8 Bridge:8 Solo:8 Chorus:8 Chorus:8 Outro:8' } },
        tracks: {
          drums: { vol: 0.72, in: IN('intro:0 verse:.5'), pat: {
            verse: { kick: 'X.......X.x.....', perc: '....x.......x...', hhc: 'x.x.x.x.x.x.x.x.' },
            chorus: { kick: 'X.....x.X.x.....', snare: '....X.......X...', hhc: 'x-x-x-x-x-x-x-x-' },
            solo: { kick: 'X.....x.X.x.....', snare: '....X.......X...', ride: 'x.x.x.x.x.x.x.x.' } } },
          bass: { inst: 'Electric Bass - Finger', name: 'Bass', in: IN('intro:0 verse:.5'), p: { style: { verse: '0:R:6 6:R:2 8:5:4 12:3:2 14:A:2', pre: '0:R:4 4:5:4 8:R:4 12:A:4', chorus: '0:R:4 4:5:2 6:8:2 8:R:4 12:3:2 14:A:2', solo: '0:R:4 4:5:2 6:8:2 8:R:4 12:3:2 14:A:2', bridge: '0:R:8 8:5:4 12:A:4' } } },
          ep: { on: true, vol: 0.56, fx: 'Ballad Hall', mix: { intro: 'arp', verse: 'arp', pre: 'chords', chorus: 'chords', bridge: 'arp', solo: 'chords', outro: 'arp' } },
          pad: { on: true }, synth: { on: false }, strings: { on: true, in: IN('intro:0 verse:0 pre:.5 chorus:1 bridge:1 solo:1 outro:.5') },
          horns: { on: false }, sax: { on: false }, trombone: { on: false }, shaker: { in: IN('intro:0 verse:0 pre:0 chorus:1 bridge:0 solo:1 outro:0') },
          rhythm: { play: 'arp', fx: 'Clean + Chorus', vol: 0.4, p: { arp: { intro: '0.2.3.2.4.3.2.3.', verse: '0.2.3.2.4.3.2.3.', chorus: '0.2.3.4.3.2.4.3.', bridge: '0.2.3.2.4.3.2.3.' } } },
          lead: { in: IN('intro:1 verse:0 pre:0 chorus:.25 bridge:.5 solo:1 outro:1') } } }
    }
  });

  /* ============================================================ BRUNO MARS == */
  band('Bruno Mars', {
    band: 'brunomars',
    desc: 'Groove-first retro pop: a tight funk pocket with claps, a syncopated bass that moves, funk guitar scratches and clavinet, horn exclamation points, polished stacked harmonies. Minneapolis-style funk, swung new-jack R&B, 70s Philadelphia soul with strings and glockenspiel, Motown / doo-wop pop and piano ballads.',
    tempo: [100, 124, 112], swing: 0, grid: 16, key: { major: 'F', minor: 'D' }, mode: 'major',
    keys: { major: ['F', 'C', 'Bb', 'D', 'G', 'E'], minor: ['D', 'F#', 'A', 'E'] }, minor: 0.4,
    structures: {
      Short: 'Intro:4 Verse:8 Pre-Chorus:4 Chorus:8 Chorus:8 Outro:4',
      Standard: 'Intro:4 Verse:8 Pre-Chorus:8 Chorus:8 Verse:8 Pre-Chorus:8 Chorus:8 Bridge:8 Chorus:8 Outro:4',
      Extended: 'Intro:8 Verse:8 Pre-Chorus:8 Chorus:8 Verse:8 Pre-Chorus:8 Chorus:8 Break:8 Bridge:8 Chorus:8 Chorus:8 Outro:8'
    },
    progs: [
      // funk: two-chord dominant / Dorian vamps with a lift in the pre-chorus.
      // 2026-12-12 (published analyses of his funk records, MusicRadar / MuseScore): a two-chord MINOR 9th/11th
      // vamp that cycles one chord per bar, colour from the voicings, and a Stevie-Wonder-style turnaround
      // (bVImaj7 into an altered V7#9) at the end of the phrase; the bass walks chromatically between bars.
      P('Funk vamp im9–iv9', 'minor', 'verse chorus intro', 'im9 iv9 im9 iv9', 'funk newjack'),
      P('Funk vamp + turnaround: im9–iv9–bVImaj7–V7#9', 'minor', 'chorus pre verse', 'im9 iv9 bVImaj7 V7#9', 'funk'),
      P('Funk intro: im9–bIIImaj7–bVImaj7–V7#9', 'minor', 'intro bridge', 'im9 bIIImaj7 bVImaj7 V7#9', 'funk newjack'),
      P('Funk vamp i7–IV7', 'minor', 'verse chorus intro', 'i7 IV7 i7 IV7', 'funk'), P('Funk i7–i7–IV7–IV7', 'minor', 'verse', 'i7 i7 IV7 IV7', 'funk'),
      P('Funk I7–IV7 vamp', 'major', 'verse chorus intro', 'I7 IV7 I7 IV7', 'funk'), P('Funk pre: bVII7–bVII7–IV7–V7', 'major', 'pre', 'bVII7 bVII7 IV7 V7', 'funk'),
      P('Funk pre: iv7–iv7–bVII7–bVII7', 'minor', 'pre', 'iv7 iv7 bVII7 bVII7', 'funk'), P('Funk chorus: iv7–bVII7–i7–i7', 'minor', 'chorus', 'iv7 bVII7 i7 i7', 'funk'),
      P('Funk bridge: bVI7–bVII7–i7–i7', 'minor', 'bridge', 'bVI7 bVII7 i7 i7', 'funk'), P('Funk bridge: IV7–IV7–bVII7–V7', 'major', 'bridge', 'IV7 IV7 bVII7 V7', 'funk'),
      // new-jack R&B
      P('New jack ii7–V7–Imaj7–vi7', 'major', 'verse chorus', 'ii7 V7 Imaj7 vi7', 'newjack soul'), P('New jack IVmaj7–iii7–vi7–V7sus4', 'major', 'verse pre', 'IVmaj7 iii7 vi7 V7sus4', 'newjack'),
      P('New jack chorus: IVmaj7–V/IV–iii7–vi7', 'major', 'chorus', 'IVmaj7 V/IV iii7 vi7', 'newjack'), P('New jack i7–bVImaj7–bVII7–i7', 'minor', 'verse chorus', 'i7 bVImaj7 bVII7 i7', 'newjack'),
      // 70s Philadelphia soul
      P('Soul Imaj7–iii7–vi7–ii7·V7', 'major', 'verse', 'Imaj7 iii7 vi7 ii7-V7', 'soul'), P('Soul IVmaj7–iii7–ii7–V7sus4', 'major', 'pre verse', 'IVmaj7 iii7 ii7 V7sus4', 'soul'),
      P('Soul chorus: Imaj7–I7–IVmaj7–iv7', 'major', 'chorus', 'Imaj7 I7 IVmaj7 iv7', 'soul'), P('Soul chorus: IVmaj7–V/IV–iii7–VI7', 'major', 'chorus', 'IVmaj7 V/IV iii7 VI7', 'soul'),
      P('Soul bridge: bVImaj7–bVII7–Imaj7–Imaj7', 'major', 'bridge', 'bVImaj7 bVII7 Imaj7 Imaj7', 'soul'),
      // Motown / doo-wop pop
      P('Doo-wop I–vi–IV–V', 'major', 'verse chorus', 'I vi IV V', 'motown ballad'), P('Motown I–IV–I–V', 'major', 'verse', 'I IV I V', 'motown'),
      P('Motown chorus: IV–V–iii–vi', 'major', 'chorus', 'IV V iii vi', 'motown ballad'), P('Motown pre: ii–iii–IV–V', 'major', 'pre', 'ii iii IV V', 'motown ballad'),
      P('Motown bridge: vi–III7–vi–V7', 'major', 'bridge', 'vi III7 vi V7', 'motown'),
      // piano ballads
      P('Piano ballad I–V/VII–vi–IV', 'major', 'verse intro', 'I V/VII vi IV', 'ballad'), P('Ballad pre: IV–I/III–ii–IV/V', 'major', 'pre chorus', 'IV I/III ii IV/V', 'ballad'),
      P('Ballad chorus: vi–IV–I–V', 'major', 'chorus', 'vi IV I V', 'ballad'), P('Ballad bridge: ii–iii–IV–IV/V', 'major', 'bridge', 'ii iii IV IV/V', 'ballad'),
      // minor keys for the slow songs (soul, Motown, ballads)
      P('Minor soul i7–iv7–bVII7–bIIImaj7', 'minor', 'verse intro', 'i7 iv7 bVII7 bIIImaj7', 'soul ballad motown'), P('Minor soul pre: bVImaj7–bVII7–bIIImaj7–V7', 'minor', 'pre', 'bVImaj7 bVII7 bIIImaj7 V7', 'soul ballad motown'),
      P('Minor soul chorus: iv7–bVII7–i7–bVImaj7', 'minor', 'chorus', 'iv7 bVII7 i7 bVImaj7', 'soul ballad motown'), P('Minor soul bridge: bVImaj7–bIIImaj7–iv7–V7', 'minor', 'bridge', 'bVImaj7 bIIImaj7 iv7 V7', 'soul ballad motown')
    ],
    tracks: [
      T('drums', 'Drums', 'drums', 'Acoustic Kit', { kit: 'set', vol: 0.86, pat: {
        intro: { kick: 'X.....x...X.....', snare: '....X.......X...', clap: '....X.......X...', hhc: 'x-x-x-x-x-x-x-x-' },
        verse: { kick: 'X.....x...X..x..', snare: '....X..-.-..X...', clap: '....X.......X...', hhc: 'x-x-x-x-x-x-x-x-' },
        pre: { kick: 'X...X...X...X...', snare: '....X.......X...', hhc: 'x-x-x-x-x-x-x-x-' },
        chorus: { kick: 'X.....x.X.x...x.', snare: '....X..-.-..X...', clap: '....X.......X...', hhc: 'x-x-x-x-x-x-x-..', hho: '..............x.' },
        solo: { kick: 'X.....x...X..x..', snare: '....X.......X...', clap: '....X.......X...', hhc: 'x-x-x-x-x-x-x-x-' },
        bridge: { kick: 'X.......X.......', snare: '....X.......X...', hhc: 'x.x.x.x.x.x.x.x.' },
        fill: { snare: '........X-X-XxXx', tom1: '............X...', tom2: '..............X.', kick: 'X.......X.......' } } }),
      T('bass', 'Bass', 'bass', 'Electric Bass - Finger', { play: 'style', plays: ['style', '8ths', 'roots', 'walking'], fx: 'Funk (Comp + Clean)', vol: 0.88, p: { style: {
        intro: '0:R:2 3:R:1 6:8:1 7:R:1 10:R:2 13:b7:1 14:5:2', verse: '0:R:2 3:R:1 6:8:1 7:R:1 10:R:2 13:b7:1 14:5:2',
        pre: '0:R:2 2:R:2 4:5:2 6:R:2 8:R:2 10:5:2 12:8:2 14:A:2', chorus: '0:R:1 2:8:1 3:R:1 6:R:1 7:5:1 8:b7:2 10:R:1 11:8:1 12:5:2 14:A:2',
        solo: '0:R:1 2:8:1 3:R:1 6:R:1 7:5:1 8:b7:2 10:R:1 11:8:1 12:5:2 14:A:2', bridge: '0:R:4 4:5:2 6:8:2 8:R:4 12:b7:2 14:A:2' } } }),
      T('rhythm', 'Funk Guitar', 'strum', 'Electric Guitar - Clean', { alt: 'guitar', play: 'funk', plays: ['funk', 'funkline', 'chords', 'strum', 'arp'], fx: 'Funk (Comp + Clean)', vol: 0.5, pan: -0.4,
        p: { funk: { intro: 'X.x.x.xXx.x.X.xx', verse: 'x.xXx.xXx.xXx.xx', pre: 'X.x.X.x.X.x.X.xx', chorus: 'X.xxX.xXx.xxX.x.', bridge: 'X...X...X...x.x.', solo: 'X.xxX.xXx.xxX.x.', outro: 'X.xxX.xXx.xxX.x.' } } }),
      T('clav', 'Clavinet', 'harmony', 'Clavinet', { alt: 'keys', play: 'chords', plays: ['chords', 'pad'], fx: 'Funk (Comp + Clean)', vol: 0.42, pan: 0.4,
        p: { chords: { intro: '0:1 3:1 6:1 10:1 12:1 14:1', verse: '0:1 3:1 6:1 10:1 12:1 14:1', pre: '0:2 4:2 8:2 12:2', chorus: '0:1 2:1 6:1 8:1 11:1 14:2', bridge: '0:4 8:4', solo: '0:1 2:1 6:1 8:1 11:1 14:2' } } }),
      T('synth', 'Synth', 'harmony', 'Synthesizer - Warm Poly', { alt: 'keys', play: 'chords', plays: ['chords', 'pad'], fx: 'Synth Wide', vol: 0.36, pan: -0.2, in: IN('intro:.5 verse:0 pre:1 chorus:1 bridge:1 solo:1 outro:1'),
        p: { chords: { pre: '0:4 4:4 8:4 12:4', chorus: '0:2 3:1 6:2 8:2 11:1 14:2', bridge: '0:8 8:8', solo: '0:2 3:1 6:2 8:2 11:1 14:2', intro: '0:8 8:8' } } }),
      T('piano', 'Piano', 'harmony', 'Grand Piano', { alt: 'keys', on: false, play: 'mix', plays: ['mix', 'chords', 'arp'], fx: 'Room', vol: 0.5, pan: 0.15,
        mix: { intro: 'arp', verse: 'chords', pre: 'chords', chorus: 'chords', bridge: 'arp', solo: 'chords', outro: 'arp' },
        p: { arp: { intro: '0.1.2.3.2.1.2.3.', bridge: '0.2.1.3.2.3.1.2.', outro: '0.1.2.3.2.1.2.3.' }, chords: { verse: '0:2 2:2 4:2 6:2 8:2 10:2 12:2 14:2', pre: '0:4 4:4 8:4 12:4', chorus: '0:2 2:2 4:2 6:2 8:2 10:2 12:2 14:2', solo: '0:4 4:4 8:4 12:4' } } }),
      T('ep', 'Electric Piano', 'harmony', 'Electric Piano', { alt: 'keys', on: false, play: 'chords', plays: ['chords', 'arp', 'pad'], fx: 'Room', vol: 0.44, pan: -0.15,
        p: { chords: { verse: '0:3 3:3 6:2 8:3 11:3 14:2', pre: '0:4 4:4 8:4 12:4', chorus: '0:2 2:2 6:2 8:2 10:2 14:2', bridge: '0:8 8:8', solo: '0:3 3:3 6:2 8:3 11:3 14:2' } } }),
      T('strings', 'Strings', 'harmony', 'String Ensemble', { alt: 'pad', on: false, play: 'pad', plays: ['pad', 'chords'], fx: 'Hall', vol: 0.4, in: IN('intro:.5 verse:.5 pre:1 chorus:1 bridge:1 solo:1 outro:1') }),
      T('glock', 'Glockenspiel', 'arp', 'Glockenspiel', { alt: 'keys', on: false, play: 'arp', plays: ['arp'], fx: 'Hall', vol: 0.3, pan: 0.3, in: IN('intro:1 verse:0 pre:.5 chorus:1 bridge:0 solo:0 outro:1'),
        p: { arp: { intro: '0...2...3...2...', pre: '0...2...3...4...', chorus: '0...2...3...2...', outro: '3...2...1...0...' } } }),
      T('horns', 'Trumpet', 'horns', 'Trumpet', { alt: 'lead', play: 'riffs', plays: ['riffs', 'answers'], fx: 'Brass Room', vol: 0.58, pan: 0.25, in: IN('intro:1 verse:0 pre:.5 chorus:1 bridge:.5 solo:1 outro:1') }),
      T('sax', 'Tenor Sax', 'horn2', 'Tenor Sax', { alt: 'lead', leadOf: 'horns', play: 'harmony', plays: ['harmony', 'unison'], fx: 'Brass Room', vol: 0.5, pan: -0.25, in: IN('intro:1 verse:0 pre:.5 chorus:1 bridge:.5 solo:1 outro:1') }),
      T('trombone', 'Trombone', 'horn2', 'Trombone', { alt: 'lead', leadOf: 'horns', play: 'unison', plays: ['unison', 'harmony'], fx: 'Brass Room', vol: 0.46, pan: 0.1, in: IN('intro:1 verse:0 pre:.5 chorus:1 bridge:.5 solo:1 outro:1') }),
      T('lead', 'Lead Guitar', 'melody', 'Electric Guitar - Lead', { alt: 'lead', fx: 'Lead (TS + Delay)', vol: 0.64, pan: 0.15, lead: true, in: IN('intro:0 verse:.25 pre:0 chorus:0 bridge:.5 solo:1 outro:.5'),
        mel: { bends: true, vibrato: true, slides: true } })
    ],
    vocal: { gender: 'male', range: [55, 74], voices: 3, choir: ['harmony', 'oohs', 'call'], scoop: 0.15, melisma: 0.3, lift: 5, above: true,
      reg: { verse: 0.46, pre: 0.58, chorus: 0.72, bridge: 0.6, outro: 0.68 },
      cells: {
        verse: CE('0:1 1:1 2:2 4:2 6:2 8:2 10:2 12:4 | 2:2 4:1 5:1 6:2 8:2 10:1 11:1 12:4 | 0:2 2:2 4:2 6:1 7:1 8:4 12:2 14:2 | 1:1 2:1 3:1 4:2 6:2 8:2 10:2 12:4'),
        pre: CE('0:2 2:2 4:2 6:2 8:4 12:4 | 0:4 4:4 8:4 12:4'),
        chorus: CE('0:2 2:2 4:4 8:2 10:2 12:4 | 0:4 4:2 6:2 8:8 | 2:2 4:2 6:2 8:4 12:4 | 0:3 3:3 6:2 8:4 12:4'),
        bridge: CE('0:4 4:4 8:8 | 0:8 8:8')
      } },
    leadPlan: { intro: 'rest', verse: 'fills', pre: 'rest', chorus: 'rest', bridge: 'fills', solo: 'solo', outro: 'fills' },
    melody: { heroes: ['brunogtr'], scales: FUNK_SCALES },
    types: {
      funk: { n: 'Funk party — tight pocket, horn hits, clavinet, claps', w: 3,
        d: 'A tight funk pocket with claps and ghost notes, a syncopated bass that jumps octaves, funk guitar and clavinet locking together, the horn section punching every chorus, a breakdown and a chanted, call-and-response chorus.',
        // his funk hits sit near 107 BPM on minor 9th / 11th vamps (24K Magic: Fm11–Bbm9, a C7#5 turnaround)
        set: { tempo: [102, 118, 108], minor: 0.65 } },
      newjack: { n: 'New-jack R&B — swung 16ths, 808, synth bass, stacked harmonies', w: 2,
        d: 'Swung 16ths on an 808 kit, a synth bass that bounces, electric piano and synth stabs on rich 7th chords, tight stacked harmonies and a smooth falsetto-style chorus.',
        set: { tempo: [96, 110, 104], swing: 0.6, grid: 16, minor: 0.35 },
        tracks: {
          drums: { inst: '808 Kit', kit: 'set808', pat: {
            intro: { kick: 'X..x..x...X..x..', snare: '....X.......X...', clap: '....X.......X...', hhc: 'x.xxx.xxx.xxx.xx' },
            verse: { kick: 'X..x..x...X..x..', snare: '....X.......X...', clap: '....X.......X...', hhc: 'x.xxx.xxx.xxx.xx' },
            pre: { kick: 'X.....x...X.....', snare: '....X.......X...', hhc: 'x.xxx.xxx.xxx.xx' },
            chorus: { kick: 'X..x..x...X.x..x', snare: '....X.......X...', clap: '....X.......X...', hhc: 'x.xxx.xxx.xxx.xx', hho: '..............x.' },
            solo: { kick: 'X..x..x...X..x..', snare: '....X.......X...', clap: '....X.......X...', hhc: 'x.xxx.xxx.xxx.xx' } } },
          bass: { inst: 'Synthesizer - Bass', name: 'Synth Bass', fx: 'Dry', p: { style: { intro: '0:R:3 3:R:1 6:8:2 10:R:1 11:5:1 14:b7:2', verse: '0:R:3 3:R:1 6:8:2 10:R:1 11:5:1 14:b7:2', chorus: '0:R:2 3:8:1 6:R:2 8:5:2 11:R:1 12:b7:2 14:A:2', solo: '0:R:2 3:8:1 6:R:2 8:5:2 11:R:1 12:b7:2 14:A:2' } } },
          ep: { on: true }, clav: { on: false }, horns: { on: false }, sax: { on: false }, trombone: { on: false },
          rhythm: { in: IN('intro:0 verse:.5 pre:.5 chorus:1 bridge:.5 solo:1 outro:1') } } },
      soul: { n: '70s Philly soul — strings, glockenspiel, backbeat guitar, smooth harmonies', w: 2,
        d: 'Slow and lush: piano and strings on major-7th chords, a glockenspiel doubling the melody hooks, a clean guitar skank on 2 and 4, a melodic bass, soft drums with a rim click, honeyed stacked harmonies and a swooning chorus.',
        set: { tempo: [64, 80, 70], minor: 0.08, swing: 0.12, leadPlan: { intro: 'melody', verse: 'rest', chorus: 'fills', solo: 'melody', outro: 'melody' },
          structures: {
            Short: 'Intro:4 Verse:8 Chorus:8 Verse:8 Chorus:8 Outro:4',
            Standard: 'Intro:4 Verse:8 Pre-Chorus:4 Chorus:8 Verse:8 Pre-Chorus:4 Chorus:8 Bridge:8 Chorus:8 Outro:4',
            Extended: 'Intro:4 Verse:8 Pre-Chorus:4 Chorus:8 Verse:8 Pre-Chorus:4 Chorus:8 Bridge:8 Chorus:8 Chorus:8 Outro:8' } },
        tracks: {
          drums: { vol: 0.74, pat: {
            intro: { kick: 'X.......X.......', perc: '....x.......x...', ride: 'x.x.x.x.x.x.x.x.' },
            verse: { kick: 'X.......X.x.....', perc: '....x.......x...', hhc: 'x.x.x.x.x.x.x.x.' },
            pre: { kick: 'X.......X.......', snare: '....X.......X...', ride: 'x.x.x.x.x.x.x.x.' },
            chorus: { kick: 'X.....x.X.x.....', snare: '....X.......X...', ride: 'x.x.x.x.x.x.x.x.' },
            fill: { snare: '........x.x.X.XX', tom1: '............X...', tom2: '..............X.', kick: 'X.......X.......' } } },
          bass: { fx: 'Dry', p: { style: { intro: '0:R:4 4:5:2 6:8:2 8:R:4 12:3:2 14:A:2', verse: '0:R:4 4:5:2 6:8:2 8:R:4 12:3:2 14:A:2', pre: '0:R:4 4:5:4 8:R:4 12:A:4', chorus: '0:R:3 3:R:1 4:5:2 6:8:2 8:R:3 11:R:1 12:3:2 14:A:2', bridge: '0:R:8 8:5:4 12:A:4' } } },
          rhythm: { play: 'chords', fx: 'Clean + Chorus', vol: 0.4, p: { chords: { intro: '4:1 12:1', verse: '4:1 12:1', pre: '4:1 12:1', chorus: '4:1 12:1', bridge: '4:2 12:2' } } },
          piano: { on: true, vol: 0.56, fx: 'Ballad Hall', p: { arp: { intro: '0.1.2.3.2.1.2.3.', bridge: '0.2.1.3.2.3.1.2.', outro: '0.1.2.3.2.1.2.3.' }, chords: { verse: '0:4 4:4 8:4 12:4', pre: '0:4 4:4 8:4 12:4', chorus: '0:4 4:2 6:2 8:4 12:2 14:2' } } },
          strings: { on: true, in: IN('intro:1 verse:.5 pre:1 chorus:1 bridge:1 solo:1 outro:1') }, glock: { on: true },
          clav: { on: false }, synth: { on: false }, horns: { in: IN('intro:0 verse:0 pre:0 chorus:.5 bridge:.5 solo:.5 outro:.5') },
          lead: { fx: 'Lead Clean (Delay)', in: IN('intro:1 verse:0 pre:0 chorus:.25 bridge:.5 solo:1 outro:1') } } },
      motown: { n: 'Motown / doo-wop pop — piano, claps, walking bass, horn answers', w: 2,
        d: 'A bright retro pop beat with hand claps on every backbeat, piano in 8ths, a bass walking between the chords, the horns answering the voice and doo-wop harmonies in the chorus.',
        set: { tempo: [104, 128, 116], minor: 0.05 },
        tracks: {
          drums: { pat: {
            intro: { kick: 'X.......X.......', snare: '....X.......X...', clap: '....X.......X...', hhc: 'x.x.x.x.x.x.x.x.' },
            verse: { kick: 'X.......X.x.....', snare: '....X.......X...', clap: '....X.......X...', hhc: 'x.x.x.x.x.x.x.x.' },
            chorus: { kick: 'X.....x.X.x.....', snare: '....X.......X...', clap: '....X.......X...', hho: 'x.x.x.x.x.x.x.x.' },
            solo: { kick: 'X.....x.X.x.....', snare: '....X.......X...', clap: '....X.......X...', ride: 'X.x.X.x.X.x.X.x.' } } },
          bass: { fx: 'Dry', p: { style: { intro: '0:R:4 4:3:4 8:5:4 12:A:4', verse: '0:R:4 4:3:4 8:5:4 12:A:4', pre: '0:R:4 4:5:4 8:8:4 12:A:4', chorus: '0:R:4 4:5:2 6:6:2 8:8:4 12:A:4', solo: '0:R:4 4:3:4 8:5:4 12:A:4', bridge: '0:R:4 4:5:4 8:R:4 12:A:4' } } },
          piano: { on: true }, clav: { on: false }, synth: { on: false }, horns: { play: 'answers' },
          rhythm: { play: 'chords', fx: 'Clean + Chorus', vol: 0.42, p: { chords: { intro: '4:1 12:1', verse: '4:1 12:1', pre: '4:1 12:1', chorus: '4:1 12:1', bridge: '4:2 12:2' } } } } },
      ballad: { n: 'Piano ballad — voice and piano first, strings in the chorus', w: 2,
        d: 'Piano and voice open alone; bass and soft drums enter later; strings swell in the chorus; a big, emotional last chorus with harmonies.',
        set: { tempo: [62, 78, 70], minor: 0.05, leadPlan: { intro: 'rest', verse: 'rest', chorus: 'rest', bridge: 'melody', solo: 'melody', outro: 'rest' },
          structures: {
            Short: 'Intro:4 Verse:8 Chorus:8 Verse:8 Chorus:8 Outro:4',
            Standard: 'Intro:4 Verse:8 Pre-Chorus:4 Chorus:8 Verse:8 Pre-Chorus:4 Chorus:8 Bridge:8 Chorus:8 Outro:4',
            Extended: 'Intro:4 Verse:8 Pre-Chorus:4 Chorus:8 Verse:8 Pre-Chorus:4 Chorus:8 Bridge:8 Chorus:8 Chorus:8 Outro:4' } },
        tracks: {
          drums: { vol: 0.7, in: IN('intro:0 verse:0 pre:.5 chorus:1 bridge:.5 solo:1 outro:0'), pat: {
            pre: { kick: 'X.......X.......', perc: '....x.......x...', hhc: 'x.x.x.x.x.x.x.x.' },
            chorus: { kick: 'X.....x.X.x.....', snare: '....X.......X...', ride: 'x.x.x.x.x.x.x.x.' } } },
          bass: { fx: 'Dry', in: IN('intro:0 verse:.5'), p: { style: { verse: '0:R:8 8:5:4 12:A:4', pre: '0:R:4 4:5:4 8:R:4 12:A:4', chorus: '0:R:6 6:R:2 8:5:4 12:3:2 14:A:2', bridge: '0:R:8 8:5:4 12:A:4' } } },
          piano: { on: true, vol: 0.64, fx: 'Ballad Hall', mix: { intro: 'arp', verse: 'arp', pre: 'chords', chorus: 'chords', bridge: 'arp', solo: 'chords', outro: 'arp' },
            p: { arp: { intro: '0.1.2.3.2.1.2.3.', verse: '0.2.1.3.2.3.1.2.', bridge: '0.1.2.3.2.1.2.3.', outro: '0.1.2.3.2.1.2.3.' }, chords: { pre: '0:4 4:4 8:4 12:4', chorus: '0:4 4:4 8:4 12:2 14:2', solo: '0:4 4:4 8:4 12:4' } } },
          strings: { on: true, in: IN('intro:0 verse:0 pre:.5 chorus:1 bridge:1 solo:1 outro:.5') },
          rhythm: { on: false }, clav: { on: false }, synth: { on: false }, horns: { on: false }, sax: { on: false }, trombone: { on: false },
          lead: { in: IN('intro:0 verse:0 pre:0 chorus:0 bridge:.5 solo:1 outro:0') } } }
    }
  });
})(window.SDAW);
