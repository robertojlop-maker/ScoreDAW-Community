/* =============================================================================
 *  GUITARISTS.JS — ten guitarist styles (Guitarist picker)
 *  -----------------------------------------------------------------------------
 *  Mark Knopfler · David Gilmour · Gary Moore · Jeff Beck · Randy Rhoads ·
 *  Ritchie Blackmore · John Petrucci · Joe Bonamassa · John Mayer · Zakk Wylde
 *
 *  Each guitarist is a complete style (the same format as bands.js) built around the
 *  player: the band plays the kind of music he made, the lead guitar speaks his
 *  vocabulary (legends.js HEROES: the existing knopfler / gilmour / moore / rhoads /
 *  zakk heroes, plus new beck / blackmore / petrucci / bonamassa / mayer heroes), and
 *  each one has three kinds of song. The singers (where the guitarist's music has
 *  one) sing with Voz Viva; Beck, Rhoads and Petrucci start instrumental.
 *
 *  Sources: published lessons and interviews (Guitar World, MusicRadar, Premier
 *  Guitar, Guitar Player): vocabulary, tone, techniques, the kinds of songs.
 *  All riffs, patterns and progressions are ORIGINAL material in each idiom.
 *
 *  Load order: after songgen.js (adds the names to SDAW.songgen.GUITARISTS) and
 *  before rock-voices.js.
 * ============================================================================= */
(function (SDAW) {
  'use strict';

  /* ------------------------------------------------------------------ CONFIG -- */
  const CONFIG_GUITARISTS = {
    family: '🎸 Bands',
    enabled: { knopfler: true, gilmour: true, moore: true, beck: true, rhoads: true, blackmore: true, petrucci: true, bonamassa: true, mayer: true, zakk: true },
    instrumental: ['beck', 'rhoads', 'petrucci']     // these styles start without a singer (the guitar sings the themes)
  };
  SDAW.CONFIG_GUITARISTS = CONFIG_GUITARISTS;
  const STYLES = SDAW.STYLES, BANDS = SDAW.BANDS || (SDAW.BANDS = {}), SG = SDAW.songgen;
  if (!STYLES) return;

  /* ---- helpers ---- */
  function T(id, name, role, inst, o) { return Object.assign({ id, name, role, inst, on: true, vol: 0.75, pan: 0 }, o || {}); }
  function IN(str) { const o = {}; (str || '').split(/\s+/).filter(Boolean).forEach(kv => { const [k, v] = kv.split(':'); o[k] = parseFloat(v); }); return o; }
  function P(n, mode, use, c, t) { const p = { n, m: mode, use, c }; if (t) p.t = t; return p; }
  function CE(str) { return str.split('|').map(b => b.trim().split(/\s+/).map(x => x.split(':').map(Number))); }
  const ROCK = { all: { major: 'Major Pentatonic', minor: 'Minor Pentatonic' }, solo: { major: 'Major Blues', minor: 'Blues' }, always: true };
  const BLUES = { all: { major: 'Major Blues', minor: 'Blues' }, solo: { major: 'Major Blues', minor: 'Blues' }, always: true };

  /* the common rhythm section (each guitarist overrides what he needs) */
  const DRUMS_ROCK = {
    intro: { kick: 'X.......X.......', snare: '....X.......X...', hhc: 'x.x.x.x.x.x.x.x.' },
    verse: { kick: 'X.......X.x.....', snare: '....X.......X...', hhc: 'X.x.X.x.X.x.X.x.' },
    pre: { kick: 'X...X...X...X...', snare: '....X.......X...', hho: 'x.x.x.x.x.x.x.x.' },
    chorus: { kick: 'X.....x.X.x.....', snare: '....X.......X...', hho: 'X...X...X...X...' },
    solo: { kick: 'X.....x.X.x.....', snare: '....X.......X...', ride: 'X.x.X.x.X.x.X.x.' },
    bridge: { kick: 'X.......X.......', snare: '........X.......', ride: 'x...x...x...x...' },
    fill: { snare: '........X.X.X.XX', tom1: '............X...', tom2: '..............XX', kick: 'X.......X.......' } };
  const DRUMS_SLOW = {
    intro: { kick: 'X.......X.......', snare: '....X.......X...', hhc: 'x.x.x.x.x.x.x.x.' },
    verse: { kick: 'X.......X.x.....', snare: '....X.......X...', hhc: 'x.x.x.x.x.x.x.x.' },
    chorus: { kick: 'X.....x.X.x.....', snare: '....X.......X...', ride: 'x.x.x.x.x.x.x.x.' },
    solo: { kick: 'X.....x.X.x...x.', snare: '....X.......X...', ride: 'X.x.X.x.X.x.X.x.' },
    bridge: { kick: 'X.......X.......', snare: '........X.......', hhc: 'x...x...x...x...' },
    fill: { snare: '........X...X.XX', tom1: '..........XX....', tom2: '..............XX', kick: 'X.......X.......' } };
  const DRUMS_SHUFFLE = {
    intro: { kick: 'X.......X.......', snare: '....X.......X...', hhc: 'x.x.x.x.x.x.x.x.' },
    verse: { kick: 'X.....x.X.....x.', snare: '....X.......X...', hhc: 'X.x.X.x.X.x.X.x.' },
    chorus: { kick: 'X.....x.X...X.x.', snare: '....X.......X...', ride: 'X.x.X.x.X.x.X.x.' },
    solo: { kick: 'X.....x.X.....x.', snare: '....X.......X...', ride: 'X.x.X.x.X.x.X.x.' },
    fill: { snare: '........X.X.X.XX', tom1: '................', tom2: '..............XX', kick: 'X.......X.......' } };
  const BASS_ROCK = { intro: '0:R:8 8:R:8', verse: '0:R:2 2:R:2 4:R:2 6:R:2 8:R:2 10:R:2 12:5:2 14:A:2', pre: '0:R:4 4:R:4 8:R:4 12:A:4',
    chorus: '0:R:2 2:R:2 4:8:2 6:R:2 8:R:2 10:R:2 12:5:2 14:A:2', solo: '0:R:2 2:R:2 4:8:2 6:R:2 8:R:2 10:5:2 12:6:2 14:A:2', bridge: '0:R:8 8:5:8' };
  const BASS_SLOW = { intro: '0:R:16', verse: '0:R:6 6:R:2 8:5:4 12:3:2 14:A:2', pre: '0:R:8 8:R:8', chorus: '0:R:6 6:R:2 8:R:6 14:A:2',
    solo: '0:R:6 6:R:2 8:5:4 12:R:2 14:A:2', bridge: '0:R:8 8:5:8' };
  const BASS_SHUFFLE = { intro: '0:R:2 2:R:2 4:5:2 6:6:2 8:R:2 10:R:2 12:5:2 14:6:2', verse: '0:R:2 2:R:2 4:5:2 6:6:2 8:b7:2 10:6:2 12:5:2 14:3:2',
    chorus: '0:R:2 2:3:2 4:5:2 6:6:2 8:8:2 10:6:2 12:5:2 14:A:2', solo: '0:R:2 2:3:2 4:5:2 6:6:2 8:b7:2 10:6:2 12:5:2 14:3:2', bridge: '0:R:4 4:5:4 8:b7:4 12:A:4' };

  /**
   * Build a guitarist style. cfg: id, hero, desc, tempo, swing, key, keys, minor, structures, progs, vocal (null =
   * instrumental), rhythm: { inst, fx, play, plays, riffs, p, mix }, keys: [extra keyboard/pad tracks], extra: [tracks],
   * drums, bass, lead: { fx, mel }, scales, leadPlan, types.
   */
  function guitarist(name, cfg) {
    if (CONFIG_GUITARISTS.enabled[cfg.id] === false) return;
    const r = cfg.rhythm || {};
    const tracks = [
      T('drums', 'Drums', 'drums', 'Acoustic Kit', { kit: 'set', vol: 0.84, pat: cfg.drums || DRUMS_ROCK }),
      T('bass', 'Bass', 'bass', cfg.bassInst || 'Electric Bass - Finger', { play: 'style', plays: ['style', '8ths', 'roots', 'walking'], fx: 'Dry', vol: 0.84, p: { style: cfg.bass || BASS_ROCK } }),
      T('rhythm', 'Rhythm Guitar', 'strum', r.inst || 'Electric Guitar - Clean', Object.assign({ alt: 'guitar', play: r.play || 'bandriff',
        plays: r.plays || ['bandriff', 'power', 'stabs', 'arpriff', 'sus4', 'strum', 'arp'], fx: r.fx || 'Crunch (TS-808 + Plexi)', vol: 0.56, pan: -0.4 },
        r.riffs ? { riffs: r.riffs } : {}, r.p ? { p: r.p } : {}, r.mix ? { mix: r.mix } : {})),
      T('aguitar', 'Acoustic Guitar', 'strum', cfg.acoustic || 'Acoustic Guitar - Steel', { alt: 'guitar', on: false, play: 'mix', plays: ['mix', 'strum', 'arp'], fx: 'Room', vol: 0.52, pan: 0.35,
        mix: { intro: 'arp', verse: 'arp', pre: 'strum', chorus: 'strum', bridge: 'arp', solo: 'strum', outro: 'arp' },
        p: { arp: { intro: '0.2.3.4.3.2.3.2.', verse: '0.2.3.2.4.2.3.2.', bridge: '0.2.3.4.3.2.4.3.', outro: '0.2.3.4.3.2.3.2.' }, strum: { pre: 'D...D.DU.UDUD.DU', chorus: 'D.DUD.DUD.DUD.DU', solo: 'D...D.DU.UDUD.DU' } } })
    ].concat(cfg.keys || [], cfg.extra || [], [
      T('lead', 'Lead Guitar', 'melody', cfg.leadInst || 'Electric Guitar - Lead', { alt: 'lead', fx: (cfg.lead && cfg.lead.fx) || 'Lead (TS + Delay)', vol: 0.74, pan: 0.15, lead: true,
        in: IN(cfg.vocal ? 'intro:1 verse:.25 pre:0 chorus:.25 bridge:.5 solo:1 outro:1' : 'intro:1 verse:1 pre:.5 chorus:1 bridge:1 solo:1 outro:1'),
        mel: Object.assign({ bends: true, vibrato: true, slides: true }, (cfg.lead && cfg.lead.mel) || {}) })
    ]);
    const def = {
      band: cfg.id, family: CONFIG_GUITARISTS.family, guitarist: true, desc: cfg.desc,
      tempo: cfg.tempo, swing: cfg.swing || 0, grid: cfg.grid || 8, key: cfg.key, mode: cfg.mode || 'major', keys: cfg.keys2, minor: cfg.minor,
      structures: cfg.structures || {
        Short: 'Intro:4 Verse:8 Chorus:8 Solo:8 Chorus:8 Outro:4',
        Standard: 'Intro:8 Verse:8 Chorus:8 Verse:8 Chorus:8 Solo:16 Chorus:8 Outro:8',
        Extended: 'Intro:8 Verse:8 Pre-Chorus:4 Chorus:8 Verse:8 Pre-Chorus:4 Chorus:8 Bridge:8 Solo:16 Chorus:8 Outro Solo:8 Outro:4' },
      progs: cfg.progs, tracks, leadPlan: cfg.leadPlan || { intro: 'melody', outro: 'solo' },
      melody: { heroes: [cfg.hero], scales: cfg.scales || ROCK }, types: cfg.types
    };
    if (cfg.vocal) def.vocal = cfg.vocal;
    STYLES[name] = def; BANDS[cfg.id] = name;
    if (SG && SG.GUITARISTS && !SG.GUITARISTS.includes(name)) SG.GUITARISTS.push(name);
    // instrumental guitarists: their hero id goes in SG.INSTRUMENTAL_HEROES (each one has its own hero id, so a band
    // that uses the same player's vocabulary, e.g. Ozzy Osbourne with 'rhoads', keeps its singer)
    if (SG && SG.INSTRUMENTAL_HEROES && CONFIG_GUITARISTS.instrumental.includes(cfg.id) && !SG.INSTRUMENTAL_HEROES.includes(cfg.hero)) SG.INSTRUMENTAL_HEROES.push(cfg.hero);
  }
  const pad = (o) => T('keys', 'Synth Pad', 'harmony', 'Synthesizer - Analog Pad', Object.assign({ alt: 'pad', play: 'pad', plays: ['pad', 'chords'], fx: 'Synth Wide', vol: 0.34, in: IN('intro:1 verse:.5 pre:1 chorus:1 bridge:1 solo:1 outro:1') }, o || {}));
  const organ = (o) => T('organ', 'Organ', 'harmony', 'Organ', Object.assign({ alt: 'keys', play: 'pad', plays: ['pad', 'chords'], fx: 'Room', vol: 0.4, pan: 0.25, in: IN('intro:.5 verse:1 pre:1 chorus:1 bridge:1 solo:1 outro:1') }, o || {}));
  const piano = (o) => T('piano', 'Piano', 'harmony', 'Grand Piano', Object.assign({ alt: 'keys', on: false, play: 'mix', plays: ['mix', 'chords', 'arp'], fx: 'Room', vol: 0.5, pan: 0.15,
    mix: { intro: 'arp', verse: 'arp', pre: 'chords', chorus: 'chords', bridge: 'arp', solo: 'chords', outro: 'arp' },
    p: { arp: { intro: '0.1.2.3.2.1.2.3.', verse: '0.2.1.3.2.3.1.2.', bridge: '0.1.2.3.2.1.2.3.', outro: '0.1.2.3.2.1.2.3.' }, chords: { pre: '0:4 4:4 8:4 12:4', chorus: '0:4 4:4 8:4 12:2 14:2', solo: '0:4 4:4 8:4 12:4' } } }, o || {}));
  const strings = (o) => T('strings', 'Strings', 'harmony', 'String Ensemble', Object.assign({ alt: 'pad', on: false, play: 'pad', plays: ['pad'], fx: 'Hall', vol: 0.38, in: IN('intro:.5 verse:.5 pre:1 chorus:1 bridge:1 solo:1 outro:1') }, o || {}));
  const ep = (o) => T('ep', 'Electric Piano', 'harmony', 'Electric Piano', Object.assign({ alt: 'keys', on: false, play: 'chords', plays: ['chords', 'arp', 'pad'], fx: 'Room', vol: 0.44, pan: -0.15,
    p: { chords: { verse: '0:3 3:3 6:2 8:3 11:3 14:2', pre: '0:4 4:4 8:4 12:4', chorus: '0:2 2:2 6:2 8:2 10:2 14:2', bridge: '0:8 8:8', solo: '0:3 3:3 6:2 8:3 11:3 14:2' } } }, o || {}));
  const male = (range, o) => Object.assign({ gender: 'male', range, voices: 2, choir: ['harmony', 'oohs'], scoop: 0.25, melisma: 0.15, lift: 4,
    reg: { verse: 0.4, pre: 0.5, chorus: 0.62, bridge: 0.5, outro: 0.55 },
    cells: { verse: CE('2:2 4:2 6:2 8:4 12:4 | 0:2 2:2 4:4 8:2 10:2 12:4 | 2:2 4:4 8:2 10:6 | 0:4 4:2 6:6 12:4'), pre: CE('0:4 4:4 8:4 12:4'),
      chorus: CE('0:4 4:4 8:8 | 0:6 6:2 8:8 | 0:4 4:2 6:6 12:4 | 0:8 8:8'), bridge: CE('0:8 8:8') } }, o || {});

  /* ======================================================== NEW LEAD HEROES == */
  const HEROES = SDAW.legends && SDAW.legends.HEROES;
  const H = (name, tag, o) => Object.assign({ name, tag, vib: 'vib', bend: 0.35, slide: 0.25, legato: 0.3, fit: true }, o);
  if (HEROES) Object.assign(HEROES, {
    beck: H('Jeff Beck', 'fingerstyle melodies shaped with the whammy bar (scoops, faux slide, flutter), harmonics, volume swells, Mixolydian and Indian-flavoured lines', {
      pool: 'rock', scale: { minor: 'dorian', major: 'mixo' }, run: { minor: 'minPent', major: 'majPent' }, vib: 'wvib', bend: 0.5, slide: 0.7, legato: 0.45,
      sig: [[['hold', 8, { si: 1 }], ['mel', 8, {}]], [['harm', 4, {}], ['mel', 12, { slow: 1 }]], [['hold', 6, { dive: 1 }], ['run', 10, { g: 3, dir: -1, leg: 1 }]],
        [['mel', 16, {}]], [['ds', 8, { kind: 'sixths' }], ['hold', 8, { si: 1 }]], [['run', 8, { dir: 1, scale: 1 }], ['hold', 8, { dive: 1, high: 1 }]]],
      peak: [[['hold', 8, { si: 1, high: 1 }], ['run', 8, { dir: -1, fast: 1, leg: 1 }]], [['harm', 8, {}], ['hold', 8, { dive: 1, high: 1 }]]],
      fill: [[['hold', 8, { si: 1 }]], [['harm', 8, {}]], [['mel', 8, {}]]] }),
    blackmore: H('Ritchie Blackmore', 'blues-rock pentatonics mixed with classical colours: harmonic minor and Phrygian dominant runs, fourth dyads, fast tremolo-picked bursts, wide vibrato', {
      pool: 'rock', scale: { minor: 'harmMin', major: 'mixo' }, run: { minor: 'minPent', major: 'majPent' }, vib: 'wvib', bend: 0.5, legato: 0.35,
      sig: [[['run', 16, { g: 4, dir: -1, scale: 1, fast: 1 }]], [['ds', 8, { kind: 'fourths' }], ['run', 8, { g: 3, dir: -1 }]], [['hold', 6, { bend: 1 }], ['run', 10, { g: 3, dir: -1 }]],
        [['pedal', 16, {}]], [['trem', 4, {}], ['run', 12, { dir: 1, scale: 1 }]], [['cell', 16, {}]]],
      peak: [[['run', 12, { dir: 1, scale: 1, fast: 1 }], ['hold', 4, { high: 1, bend: 1 }]], [['trem', 8, { high: 1 }], ['run', 8, { g: 4, dir: -1, scale: 1, fast: 1 }]]],
      fill: [[['ds', 8, { kind: 'fourths' }]], [['run', 8, { g: 3, dir: -1 }]]] }),
    petrucci: H('John Petrucci', 'precise alternate-picked runs in odd note groups, sweeps, legato, tapping, and slow emotive bends between the fast passages', {
      pool: 'shred', scale: { minor: 'aeolian', major: 'ionian' }, run: { minor: 'minPent', major: 'majPent' }, vib: 'wvib', bend: 0.5, legato: 0.45,
      sig: [[['run', 16, { g: 5, dir: -1, scale: 1, fast: 1 }]], [['hold', 8, { bend: 1, high: 1 }], ['run', 8, { g: 3, dir: 1, scale: 1, fast: 1 }]], [['sweep', 8, {}], ['run', 8, { dir: -1, scale: 1, fast: 1 }]],
        [['mel', 16, { slow: 1 }]], [['tap', 8, { walk: 1 }], ['run', 8, { dir: -1, leg: 1 }]], [['run', 8, { g: 6, dir: 1, scale: 1, fast: 1 }], ['hold', 8, { bend: 1 }]]],
      peak: [[['run', 16, { g: 5, dir: 1, scale: 1, fast: 1 }]], [['sweep', 8, {}], ['hold', 8, { high: 1, bend: 1 }]]],
      fill: [[['run', 8, { g: 5, dir: -1, scale: 1, fast: 1 }]], [['hold', 8, { bend: 1 }]]] }),
    bonamassa: H('Joe Bonamassa', 'British blues-rock: fast pentatonic runs across the boxes, curled minor thirds, Clapton / Beck / Page phrasing, wide bends with vibrato', {
      pool: 'blues', scale: { minor: 'minPent', major: 'mixoBlues' }, run: { minor: 'blues', major: 'majBlues' }, vib: 'wvib', bend: 0.65, legato: 0.4, slide: 0.3,
      sig: [[['run', 16, { g: 4, dir: -1, fast: 1 }]], [['hold', 8, { bend: 1 }], ['run', 8, { g: 3, dir: -1, fast: 1 }]], [['cell', 16, {}]], [['dsb', 16, { kind: 'gbe', trip: 1 }]],
        [['run', 8, { dir: 1, fast: 1 }], ['hold', 8, { bend: 1, high: 1 }]], [['uni', 8, {}], ['run', 8, { g: 4, dir: -1 }]]],
      peak: [[['run', 16, { g: 4, dir: 1, fast: 1 }]], [['hold', 8, { bend: 1, high: 1 }], ['run', 8, { g: 3, dir: -1, fast: 1 }]]],
      fill: [[['run', 8, { g: 3, dir: -1 }]], [['hold', 8, { bend: 1 }]]] }),
    mayer: H('John Mayer', 'lyrical blues phrasing woven through the changes, Hendrix-style chord embellishments, double stops, clean touch-sensitive lines', {
      pool: 'blues', scale: { minor: 'dorian', major: 'mixo' }, run: { minor: 'minPent', major: 'majPent' }, bend: 0.5, legato: 0.35, slide: 0.4,
      sig: [[['mel', 16, {}]], [['ds', 16, { kind: 'hendrix' }]], [['hold', 6, { bend: 1 }], ['mel', 10, {}]], [['ds', 8, { kind: 'sixths' }], ['run', 8, { g: 3, dir: -1 }]], [['cell', 16, {}]]],
      peak: [[['hold', 8, { bend: 1, high: 1 }], ['run', 8, { g: 4, dir: -1, fast: 1 }]], [['ds', 8, { kind: 'hendrix' }], ['hold', 8, { bend: 1, high: 1 }]]],
      fill: [[['ds', 8, { kind: 'hendrix' }]], [['mel', 8, {}]]] })
  });
  // Randy Rhoads' own (instrumental) style uses a copy of the 'rhoads' hero, so Ozzy Osbourne (also 'rhoads') keeps its singer
  if (HEROES && HEROES.rhoads && !HEROES.rhoadssolo) HEROES.rhoadssolo = Object.assign({}, HEROES.rhoads);

  /* ---- the players learn from the user's own Guitar Pro library (artist-profile-data-2.js, 2026-12-12) ----
   *  data = the artist entry of SDAW.styleData (rhythm cells, interval transitions, bent degrees, the degrees he
   *  really plays, technique rates); pool = the genre whose shared cells fill in when he has few of his own.
   *  The 'dna' and 'cell' gestures then speak his statistics (legends.js). Randy Rhoads keeps the Ozzy data
   *  (his solos with Ozzy are in that folder of the library; his own folder holds only 5 short files). */
  const LEARNED = { mayer: ['johnmayer', 'blues'], moore: ['garymoore', 'blues'], petrucci: ['petrucci', 'shred'],
    zakk: ['zakkwylde', 'metal'], blackmore: ['blackmore', 'rock'], mjguitar: ['michaeljackson', 'rock'],
    // artist-profile-data-3.js: the guitarists and the bands of bands-classic.js
    knopfler: ['knopfler', 'rock'], gilmour: ['pinkfloyd', 'rock'], beck: ['jeffbeck', 'rock'], felder: ['eagles', 'rock'], schon: ['journey', 'rock'],
    angus: ['acdc', 'rock'], collen: ['defleppard', 'rock'], lukather: ['toto', 'rock'], summers: ['police', 'rock'] };
  if (HEROES) Object.entries(LEARNED).forEach(([id, [data, pool]]) => {
    const h = HEROES[id];
    if (!h || !SDAW.styleData?.artists?.[data]) return;
    h.data = data; h.pool = pool;
    h.sig = h.sig.concat([[['dna', 16, {}]], [['cell', 8, {}], ['dna', 8, {}]]]);
    h.peak = h.peak.concat([[['dna', 16, { fast: 1 }]]]);
    h.fill = h.fill.concat([[['dna', 8, {}]]]);
  });

  /* ========================================================= MARK KNOPFLER == */
  guitarist('Mark Knopfler', {
    id: 'knopfler', hero: 'knopfler',
    desc: 'Clean fingerstyle Strat over a relaxed roots-rock band: picked triads and quick pull-off fills answering a low, half-spoken storytelling voice; 80s arena songs with synth pads and long outro solos; Celtic folk with acoustic guitars and fiddle.',
    tempo: [84, 140, 112], key: { major: 'D', minor: 'D' }, keys2: { major: ['D', 'A', 'G', 'F', 'C'], minor: ['D', 'A', 'E'] }, minor: 0.5,
    progs: [
      P('I–bVII–IV–I', 'major', 'verse solo', 'I bVII IV I', 'swing anthem'), P('I–IV–I–V', 'major', 'verse', 'I IV I V', 'swing celtic'), P('vi–IV–I–V', 'major', 'chorus', 'vi IV I V', 'swing anthem'),
      P('IV–I–V–V', 'major', 'chorus', 'IV I V V', 'swing celtic'), P('Bridge: ii–IV–I–V', 'major', 'bridge', 'ii IV I V'),
      P('Minor i–bVII–bVI–V', 'minor', 'verse intro solo', 'i bVII bVI V', 'swing anthem'), P('Minor i–bVI–bVII–i', 'minor', 'verse chorus solo', 'i bVI bVII i', 'swing anthem celtic'),
      P('Minor chorus: bVI–bVII–i–i', 'minor', 'chorus', 'bVI bVII i i', 'anthem celtic'), P('Minor bridge: iv–i–bVII–V', 'minor', 'bridge', 'iv i bVII V'),
      P('Celtic I–bVII–I–IV', 'major', 'verse intro', 'I bVII I IV', 'celtic'), P('Celtic minor i–bVII–i–v', 'minor', 'verse intro', 'i bVII i v', 'celtic')
    ],
    rhythm: { fx: 'Clean + Chorus', play: 'bandriff', riffs: {
      verse: ['0:T:2a 2:T:2 4:S:2 6:T:2 8:T:2a 10:T:2 12:S:2 14:T:2', '0:0:2 2:T:2 4:0:2 6:T:2 8:0:2 10:T:2 12:7:2 14:T:2', '0:O:6r 6:T:2 8:0:2 10:2:1h 11:4:1 12:O:4r'],
      chorus: ['0:O:4a 4:O:2 6:O:2 8:O:4a 12:O:2 14:O:2', '0:T:2a 2:T:2 4:T:2 6:S:2 8:T:2a 10:T:2 12:T:2 14:S:2'], bridge: ['0:O:16r'], solo: ['0:T:2a 2:T:2 4:S:2 6:T:2 8:T:2a 10:T:2 12:S:2 14:T:2'] } },
    keys: [pad({ on: false })], extra: [T('fiddle', 'Fiddle', 'horn2', 'Fiddle', { alt: 'lead', on: false, play: 'harmony', leadOf: 'lead', fx: 'Room', vol: 0.45, pan: -0.3, in: IN('intro:1 verse:0 chorus:.5 bridge:.5 solo:1 outro:1') })],
    drums: DRUMS_SHUFFLE, bass: BASS_ROCK, lead: { fx: 'Lead Clean (Delay)', mel: { bends: true, vibrato: true, slides: true } },
    vocal: male([47, 63], { voices: 1, choir: ['oohs'], scoop: 0.3, melisma: 0.05, lift: 2, reg: { verse: 0.35, chorus: 0.5, bridge: 0.45, outro: 0.45 } }),
    leadPlan: { intro: 'melody', verse: 'fills', chorus: 'fills', solo: 'solo', outro: 'solo' },
    types: {
      swing: { n: 'Clean roots-rock — fingerpicked triads and fills', w: 3,
        d: 'A relaxed swinging rock beat, the guitar picking triads and answering every vocal line with quick pull-off fills, a melodic bass and a long, clean, conversational solo.', set: { swing: 0.25 } },
      anthem: { n: '80s anthem — synth pad, slow build, long outro solo', w: 2,
        d: 'A synth pad and a slow, heavy backbeat; the guitar enters with a singing melody; the song builds over long verses and ends with an extended solo over the groove.',
        set: { tempo: [86, 108, 96], minor: 0.6,
          structures: { Short: 'Intro:8 Verse:8 Chorus:8 Solo:8 Outro:8', Standard: 'Intro:8 Verse:8 Chorus:8 Verse:8 Chorus:8 Solo:16 Outro Solo:16', Extended: 'Intro:8 Verse:8 Verse:8 Chorus:8 Verse:8 Chorus:8 Bridge:8 Solo:16 Outro Solo:16 Outro:4' } },
        tracks: { keys: { on: true }, drums: { pat: DRUMS_SLOW }, bass: { p: { style: BASS_SLOW } } } },
      celtic: { n: 'Celtic folk — acoustic guitars, fiddle, modal melodies', w: 2,
        d: 'Acoustic guitars ring modal chords, a fiddle doubles the guitar themes, the drums are light and the melody has a Celtic lilt.',
        set: { tempo: [92, 124, 108], minor: 0.45 },
        tracks: { aguitar: { on: true }, fiddle: { on: true }, rhythm: { in: IN('intro:0 verse:.5 chorus:1 bridge:.5 solo:1 outro:.5') }, drums: { vol: 0.72, pat: DRUMS_SLOW },
          lead: { inst: 'Acoustic Guitar - Steel', fx: 'Room' } } }
    }
  });

  /* ========================================================= DAVID GILMOUR == */
  guitarist('David Gilmour', {
    id: 'gilmour', hero: 'gilmour',
    desc: 'Spacious progressive rock: slow tempos, organ and synth pads, a melodic bass, long sections that breathe; the guitar sings with perfectly placed bends, long releases and echo. Space-rock epics, slow progressive blues and acoustic 12-string ballads.',
    tempo: [60, 104, 76], key: { major: 'G', minor: 'E' }, keys2: { major: ['G', 'D', 'C', 'A'], minor: ['E', 'G', 'B', 'D', 'A'] }, minor: 0.5,
    structures: { Short: 'Intro:8 Verse:8 Chorus:8 Solo:8 Outro:8', Standard: 'Intro:8 Verse:8 Chorus:8 Verse:8 Chorus:8 Solo:16 Outro:8', Extended: 'Intro:16 Verse:8 Chorus:8 Verse:8 Chorus:8 Bridge:8 Solo:16 Chorus:8 Outro Solo:16' },
    progs: [
      P('Minor i–bVII–bVI–bVII', 'minor', 'verse intro solo', 'i bVII bVI bVII', 'space blues'), P('Minor i–iv–bVII–bIII', 'minor', 'verse solo', 'i iv bVII bIII', 'space'),
      P('Minor i–i–iv–iv', 'minor', 'verse', 'i i iv iv', 'space blues'), P('Minor chorus: bIII–bVII–iv–i', 'minor', 'chorus', 'bIII bVII iv i', 'space'),
      P('Minor chorus: bVI–bIII–bVII–i', 'minor', 'chorus solo', 'bVI bIII bVII i', 'space'), P('Minor bridge: iv–bVII–bIII–bVI', 'minor', 'bridge', 'iv bVII bIII bVI', 'space'),
      P('I–V/VII–vi–IV', 'major', 'verse chorus', 'I V/VII vi IV', 'acoustic space'), P('I–iii–IV–IV', 'major', 'verse', 'I iii IV IV', 'acoustic'),
      P('IV–I–V–vi', 'major', 'chorus', 'IV I V vi', 'acoustic space'), P('Bridge: ii–IV–I–V', 'major', 'bridge', 'ii IV I V', 'acoustic'),
      P('Blues i7–iv7–i7–V7', 'minor', 'verse solo', 'i7 iv7 i7 V7', 'blues'), P('Blues iv7–iv7–i7–i7', 'minor', 'chorus', 'iv7 iv7 i7 i7', 'blues')
    ],
    rhythm: { fx: 'Clean + Chorus', play: 'arp', plays: ['arp', 'bandriff', 'strum', 'power'], p: { arp: { intro: '0.2.3.4.3.2.3.2.', verse: '0.2.3.2.4.3.2.3.', chorus: '0.2.3.4.3.2.4.3.', bridge: '0.2.3.2.4.3.2.3.', solo: '0.2.3.4.3.2.4.3.' } } },
    keys: [pad(), organ({ vol: 0.34 })], extra: [piano()],
    drums: DRUMS_SLOW, bass: BASS_SLOW, lead: { fx: 'Lead (TS + Delay)', mel: { bends: true, vibrato: true, slides: true } },
    vocal: male([50, 66], { voices: 2, choir: ['oohs', 'harmony'], scoop: 0.2, melisma: 0.15, lift: 3 }),
    leadPlan: { intro: 'melody', verse: 'fills', chorus: 'rest', bridge: 'melody', solo: 'solo', outro: 'solo' },
    types: {
      space: { n: 'Space-rock epic — pads, slow build, soaring solos', w: 3,
        d: 'A long pad-and-organ intro with a singing guitar melody, slow verses with clean arpeggios, a choir of oohs in the chorus and two long, soaring solos built from a few perfectly placed bends.' },
      blues: { n: 'Slow progressive blues — organ, swung feel, singing bends', w: 2,
        d: 'A slow minor blues with a swung feel, organ holding the chords, the guitar answering the voice with slow, wide bends and a long solo.',
        set: { swing: 0.5, minor: 0.9 }, tracks: { keys: { on: false }, rhythm: { play: 'bandriff', fx: 'Crunch (TS-808 + Plexi)', riffs: { verse: ['0:C:4a 4:C:4 8:C:4a 12:C:4', '0:O:6a 6:O:2 8:O:8r'], chorus: ['0:O:8a 8:O:8r'], solo: ['0:C:4a 4:C:4 8:C:4a 12:C:4'] } } } },
      acoustic: { n: 'Acoustic ballad — 12-string, soft voice, slide-like melody', w: 2,
        d: 'A strummed 12-string and a soft voice, a slide-like guitar melody between the lines, the band entering gently and a melodic solo.',
        set: { minor: 0.2, tempo: [68, 92, 80] }, tracks: { aguitar: { on: true, inst: '12-String Guitar' }, organ: { on: false }, rhythm: { in: IN('intro:0 verse:0 chorus:1 bridge:.5 solo:1 outro:0') },
          drums: { in: IN('intro:0 verse:.5') } } }
    }
  });

  /* ============================================================ GARY MOORE == */
  guitarist('Gary Moore', {
    id: 'moore', hero: 'moore',
    desc: 'Blues-rock with a hard-rock edge: a Les Paul with wide expressive vibrato and endless sustain, fast hammered pentatonic flurries, minor-key instrumental ballads that climb chord by chord, heavy shuffles, and Celtic-flavoured hard rock.',
    tempo: [76, 140, 100], key: { major: 'A', minor: 'E' }, keys2: { major: ['A', 'G', 'D', 'E'], minor: ['E', 'A', 'B', 'D', 'C'] }, minor: 0.72,
    progs: [
      P('Ballad i–iv–bVII–bIII', 'minor', 'verse intro solo', 'i iv bVII bIII', 'ballad'), P('Ballad bVI–iiø–V7–i', 'minor', 'verse chorus solo', 'bVI iiø V7 i', 'ballad'),
      P('Ballad chorus: iv–V7–i–i', 'minor', 'chorus', 'iv V7 i i', 'ballad'), P('Ballad bridge: bVI–bVII–bIII–V7', 'minor', 'bridge', 'bVI bVII bIII V7', 'ballad'),
      P('Blues I7–IV7–I7–V7', 'major', 'verse solo', 'I7 IV7 I7 V7', 'blues'), P('Blues IV7–IV7–I7–I7', 'major', 'verse chorus', 'IV7 IV7 I7 I7', 'blues'),
      P('Blues minor i7–iv7–i7–V7', 'minor', 'verse solo', 'i7 iv7 i7 V7', 'blues'), P('Blues chorus: V7–IV7–I7–V7', 'major', 'chorus solo', 'V7 IV7 I7 V7', 'blues'),
      P('Celtic i–bVII–bVI–bVII', 'minor', 'verse intro solo', 'i bVII bVI bVII', 'celtic'), P('Celtic I–bVII–IV–I', 'major', 'verse', 'I bVII IV I', 'celtic'),
      P('Celtic chorus: bVI–bVII–i–i', 'minor', 'chorus', 'bVI bVII i i', 'celtic'), P('Celtic bridge: iv–bVII–bIII–bVI', 'minor', 'bridge', 'iv bVII bIII bVI', 'celtic')
    ],
    rhythm: { fx: 'Crunch (TS-808 + Plexi)', play: 'bandriff', riffs: {
      verse: ['0:C:4a 4:C:2 6:C:2 8:C:4a 12:C:2 14:C:2', '0:O:6r 6:O:2 8:O:6r 14:O:2', '0:0:2p 2:0:2p 4:C:2a 6:0:2p 8:0:2p 10:C:2a 12:0:2p 14:C:2'],
      chorus: ['0:C:6a 6:C:2 8:C:6a 14:C:2', '0:O:8a 8:O:8r'], bridge: ['0:O:16r'], solo: ['0:C:4a 4:C:2 6:C:2 8:C:4a 12:C:2 14:C:2'] } },
    keys: [organ({ on: false }), strings()], extra: [piano()],
    drums: DRUMS_ROCK, bass: BASS_ROCK, lead: { fx: 'Lead (TS + Delay)', mel: { bends: true, vibrato: true, slides: true, fast: true } },
    vocal: male([52, 68], { voices: 2, choir: ['harmony', 'oohs'], scoop: 0.3, melisma: 0.15, lift: 4, blue: true }),
    leadPlan: { intro: 'melody', verse: 'fills', solo: 'solo', outro: 'solo' },
    types: {
      ballad: { n: 'Minor-key guitar ballad — clean arpeggios, endless sustain', w: 3,
        d: 'Slow and dramatic: clean arpeggiated chords and strings under a minor progression that climbs through the circle of fourths; the guitar plays the theme with endless sustain and wide vibrato, then bursts into fast flurries in the solo.',
        set: { tempo: [64, 84, 72], minor: 1, leadPlan: { intro: 'melody', verse: 'melody', chorus: 'melody', solo: 'solo', outro: 'melody' } },
        tracks: { rhythm: { play: 'arp', fx: 'Clean + Chorus', p: { arp: { intro: '0.2.3.4.3.2.3.2.', verse: '0.2.3.2.4.3.2.3.', chorus: '0.2.3.4.3.2.4.3.', solo: '0.2.3.4.3.2.4.3.' } } },
          strings: { on: true }, drums: { pat: DRUMS_SLOW, in: IN('intro:0 verse:.5') }, bass: { p: { style: BASS_SLOW } } } },
      blues: { n: 'Heavy blues shuffle — horns of the Les Paul, organ', w: 3,
        d: 'A heavy, swung blues-rock shuffle with organ, crunchy riffs, a gritty voice and solos that move from B.B. King-style phrases to fast hammered pentatonic flurries.',
        set: { swing: 0.58, minor: 0.25, tempo: [96, 132, 112] }, tracks: { organ: { on: true }, drums: { pat: DRUMS_SHUFFLE }, bass: { p: { style: BASS_SHUFFLE } } } },
      celtic: { n: 'Celtic hard rock — modal melodies, driving 8ths', w: 2,
        d: 'Driving hard rock with Celtic-flavoured modal melodies: the guitar plays a folk-like theme in the intro and between the choruses, and solos with fast runs.',
        set: { tempo: [116, 140, 128], minor: 0.7, leadPlan: { intro: 'melody', verse: 'fills', bridge: 'melody', solo: 'solo', outro: 'melody' } } }
    }
  });

  /* ============================================================== JEFF BECK == */
  guitarist('Jeff Beck', {
    id: 'beck', hero: 'beck',
    desc: 'Instrumental guitar music: melodies played with the fingers and shaped with the whammy bar (scoops, faux slide, flutter), harmonics and volume swells over 70s jazz-rock grooves, lyrical ballads with strings, and hard blues-rock instrumentals.',
    tempo: [72, 132, 104], key: { major: 'D', minor: 'E' }, keys2: { major: ['D', 'A', 'E', 'G'], minor: ['E', 'A', 'D', 'B'] }, minor: 0.3,
    progs: [
      P('Fusion i7–IV7 vamp', 'minor', 'verse intro solo', 'i7 IV7 i7 IV7', 'fusion'), P('Fusion i7–bVII–bVI–bVII', 'minor', 'verse chorus', 'i7 bVII bVI bVII', 'fusion rocker'),
      P('Fusion I7–bVII7 (Mixolydian)', 'major', 'verse solo', 'I7 bVII7 I7 bVII7', 'fusion'), P('Fusion chorus: IVmaj7–iii7–ii7–V7sus4', 'major', 'chorus', 'IVmaj7 iii7 ii7 V7sus4', 'fusion ballad'),
      P('Ballad Imaj7–iii7–vi7–IV/V', 'major', 'verse intro', 'Imaj7 iii7 vi7 IV/V', 'ballad'), P('Ballad IV–I/III–ii7–IV/V', 'major', 'chorus', 'IV I/III ii7 IV/V', 'ballad'),
      P('Ballad minor i–bVImaj7–bIIImaj7–bVII', 'minor', 'verse chorus', 'i bVImaj7 bIIImaj7 bVII', 'ballad'),
      P('Rocker I7–IV7–I7–V7', 'major', 'verse solo', 'I7 IV7 I7 V7', 'rocker'), P('Rocker minor i–bIII–IV–i', 'minor', 'verse', 'i bIII IV i', 'rocker')
    ],
    rhythm: { fx: 'Crunch (TS-808 + Plexi)', play: 'bandriff', riffs: {
      verse: ['0:0:2a 2:0:1 3:3:1h 4:0:2 6:5:2 8:7:2a 10:5:2 12:3:2 14:0:2', '0:C:3a 3:C:1. 6:0:2p 8:C:3a 11:C:1. 14:5:2'], chorus: ['0:C:6a 6:C:2 8:C:6a 14:C:2'], bridge: ['0:O:16r'] } },
    keys: [ep(), strings()], drums: DRUMS_ROCK, bass: BASS_ROCK, lead: { fx: 'Lead (TS + Delay)', mel: { bends: true, vibrato: true, slides: true, harmonics: true } },
    vocal: null, scales: { all: { major: 'Mixolydian', minor: 'Dorian' }, solo: { major: 'Major Blues', minor: 'Minor Pentatonic' }, always: true },
    types: {
      fusion: { n: '70s jazz-rock — electric piano, funky groove, whammy melodies', w: 3,
        d: 'A funky 16th-note groove with electric piano on 7th chords; the guitar states the theme with whammy-bar scoops and harmonics and stretches out over the vamp.',
        set: { grid: 16 }, tracks: { ep: { on: true }, drums: { pat: { intro: { kick: 'X.....x...X.....', snare: '....X.......X...', hhc: 'x-x-x-x-x-x-x-x-' }, verse: { kick: 'X.....x...X..x..', snare: '....X..-.-..X...', hhc: 'x-x-x-x-x-x-x-x-' },
          chorus: { kick: 'X.....x.X.x...x.', snare: '....X.......X...', hho: 'x...x...x...x...' }, solo: { kick: 'X.....x...X..x..', snare: '....X..-.-..X...', ride: 'X.x.X.x.X.x.X.x.' } } },
          bass: { p: { style: { verse: '0:R:2 3:R:1 6:8:1 7:R:1 10:R:2 13:b7:1 14:5:2', chorus: '0:R:1 2:8:1 3:R:1 6:R:1 8:b7:2 10:R:1 11:8:1 12:5:2 14:A:2', solo: '0:R:2 3:R:1 6:8:1 7:R:1 10:R:2 13:b7:1 14:5:2' } } } } },
      ballad: { n: 'Lyrical ballad — strings, whammy-bar melody', w: 2,
        d: 'A slow ballad with strings and a soft pocket; the guitar sings the melody like a voice, sliding into notes with the whammy bar and floating harmonics.',
        set: { tempo: [64, 84, 72], minor: 0.3 }, tracks: { strings: { on: true }, rhythm: { play: 'arp', fx: 'Clean + Chorus' }, drums: { pat: DRUMS_SLOW, in: IN('intro:0 verse:.5') }, bass: { p: { style: BASS_SLOW } } } },
      rocker: { n: 'Blues-rock instrumental — riff, power trio feel', w: 2,
        d: 'A hard blues-rock riff in a power-trio feel; the guitar plays the riff and the theme and solos with fast fingerstyle runs and whammy dives.',
        set: { tempo: [112, 136, 124] } }
    }
  });

  /* ========================================================== RANDY RHOADS == */
  guitarist('Randy Rhoads', {
    id: 'rhoads', hero: 'rhoadssolo',
    desc: 'Classical-minded heavy metal: minor-key riffs with pedal tones, natural and harmonic minor instead of the blues box, solos built like cadenzas with trills, fast scale sequences and tapping, and nylon-string classical pieces that open into the band.',
    tempo: [96, 152, 128], key: { major: 'A', minor: 'F#' }, keys2: { major: ['A', 'E', 'D'], minor: ['F#', 'E', 'A', 'B', 'C#'] }, minor: 0.85,
    progs: [
      P('Metal i–bVI–bVII–i', 'minor', 'verse intro solo', 'i bVI bVII i', 'metal classical'), P('Metal i–i–bVII–bVI', 'minor', 'verse', 'i i bVII bVI', 'metal'),
      P('Metal i–bIII–bVII–IV', 'minor', 'verse solo', 'i bIII bVII IV', 'metal'), P('Metal chorus: bVI–bVII–i–i', 'minor', 'chorus', 'bVI bVII i i', 'metal classical'),
      P('Metal chorus: bIII–bVII–bVI–V', 'minor', 'chorus solo', 'bIII bVII bVI V', 'metal classical'), P('Metal bridge: iv–V–i–i', 'minor', 'bridge', 'iv V i i', 'metal classical'),
      P('Classical i–iv–V7–i', 'minor', 'verse intro', 'i iv V7 i', 'classical ballad'), P('Classical i–bVI–iiø–V7', 'minor', 'verse bridge', 'i bVI iiø V7', 'classical ballad'),
      P('Ballad I–V/VII–vi–IV', 'major', 'verse chorus', 'I V/VII vi IV', 'ballad'), P('Ballad IV–V–iii–vi', 'major', 'chorus', 'IV V iii vi', 'ballad')
    ],
    rhythm: { fx: 'Metal (MT-2)', play: 'bandriff', plays: ['bandriff', 'pedal', 'power', 'gallop', 'arpriff'], riffs: {
      verse: ['0:0:1p 1:0:1p 2:C+3:2a 4:0:1p 5:0:1p 6:C+5:2a 8:0:1p 9:0:1p 10:C+7:2a 12:C+5:2 14:C+3:2', '0:C:2a 2:0:1p 3:0:1p 4:0:2p 6:C+1:2a 8:0:2p 10:C+3:2a 12:C+1:2 14:0:2p'],
      chorus: ['0:C:6a 6:C:2 8:C:6a 14:C:2', '0:C:4a 4:C:2 6:C:2 8:C:4a 12:C:2 14:C:2'], bridge: ['0:C:8r 8:C:8r'] } },
    keys: [organ({ on: false })], drums: DRUMS_ROCK, bass: BASS_ROCK, acoustic: 'Classical Guitar - Nylon',
    lead: { fx: 'Lead (TS + Delay)', mel: { bends: true, vibrato: true, fast: true, triplets: true } }, vocal: null,
    scales: { all: { major: 'Major Pentatonic', minor: 'Natural Minor' }, solo: { major: 'Major', minor: 'Harmonic Minor' }, always: true },
    types: {
      metal: { n: 'Neoclassical metal — pedal-tone riffs, cadenza solos', w: 3,
        d: 'Minor-key riffs that pedal on the low string while chords move above, a driving rhythm section, and a solo built like a classical cadenza: trills, scale sequences, tapping.' },
      classical: { n: 'Classical opening — nylon guitar piece into the band', w: 2,
        d: 'A nylon-string classical guitar plays an arpeggiated piece alone; the band crashes in later and the electric guitar takes the theme up an octave.',
        set: { tempo: [84, 112, 96] }, tracks: { aguitar: { on: true, in: IN('intro:1 verse:1 pre:1 chorus:.5 bridge:1 solo:.5 outro:1') },
          rhythm: { in: IN('intro:0 verse:.5 pre:1 chorus:1 bridge:0 solo:1 outro:0') }, drums: { in: IN('intro:0 verse:.5') }, bass: { in: IN('intro:0 verse:.5') } } },
      ballad: { n: 'Acoustic ballad — arpeggios, melodic solo', w: 1,
        d: 'Acoustic arpeggios and a soft band; the guitar plays a lyrical theme and a melodic, classical-flavoured solo.',
        set: { tempo: [66, 88, 76], minor: 0.5 }, tracks: { aguitar: { on: true }, rhythm: { in: IN('intro:0 verse:0 chorus:1 bridge:.5 solo:1 outro:0') }, drums: { pat: DRUMS_SLOW, in: IN('intro:0 verse:.5') } } }
    }
  });

  /* ===================================================== RITCHIE BLACKMORE == */
  guitarist('Ritchie Blackmore', {
    id: 'blackmore', hero: 'blackmore',
    desc: 'Hard rock with an organ: riffs in fourth dyads, guitar and organ trading solos; Rainbow-style "castle metal" with harmonic minor and Phrygian-dominant themes and a high, powerful voice; and Renaissance-flavoured acoustic folk with flute and fiddle.',
    tempo: [92, 152, 120], key: { major: 'G', minor: 'E' }, keys2: { major: ['G', 'A', 'E', 'D'], minor: ['E', 'A', 'B', 'G', 'D'] }, minor: 0.72,
    progs: [
      P('Hard rock I–bIII–IV–I', 'major', 'verse intro', 'I bIII IV I', 'hardrock'), P('Hard rock I–bVII–IV–I', 'major', 'verse solo', 'I bVII IV I', 'hardrock'),
      P('Hard rock chorus: IV–V–I–I', 'major', 'chorus', 'IV V I I', 'hardrock'), P('Hard rock minor i–bIII–IV–i', 'minor', 'verse solo', 'i bIII IV i', 'hardrock'),
      P('Castle i–bVI–bVII–i', 'minor', 'verse intro solo', 'i bVI bVII i', 'castle'), P('Castle i–iv–V–i (harmonic minor)', 'minor', 'verse chorus solo', 'i iv V i', 'castle renaissance'),
      P('Castle chorus: bVI–bVII–i–i', 'minor', 'chorus', 'bVI bVII i i', 'castle'), P('Castle bridge: i–bII–i–bII (Phrygian)', 'minor', 'bridge', 'i bII i bII', 'castle'),
      P('Castle i–bVII–bVI–V', 'minor', 'verse solo', 'i bVII bVI V', 'castle renaissance'),
      P('Renaissance i–bVII–bIII–bVII', 'minor', 'verse intro', 'i bVII bIII bVII', 'renaissance'), P('Renaissance chorus: bIII–bVII–i–V', 'minor', 'chorus', 'bIII bVII i V', 'renaissance'),
      P('Renaissance I–V–vi–IV', 'major', 'verse chorus', 'I V vi IV', 'renaissance')
    ],
    rhythm: { fx: 'Crunch (TS-808 + Plexi)', play: 'bandriff', riffs: {
      verse: ['0:0=0.5:2a 2:0=0.5:2 4:3=0.5:2 6:5=0.5:4 10:3=0.5:2 12:0=0.5:4', '0:C:2a 2:0:2p 4:3:2 6:5:2 8:C:2a 10:0:2p 12:6:1 13:5:1 14:3:2', '0:0=0.5:3a 3:0=0.5:3 6:5=0.5:2 8:3=0.5:3a 11:3=0.5:3 14:0=0.5:2'],
      chorus: ['0:C:6a 6:C:2 8:C:6a 14:C:2', '0:C:4a 4:C:2 6:C:2 8:C:4a 12:C:2 14:C:2'], bridge: ['0:C:16r'] } },
    keys: [organ({ in: IN('intro:1 verse:1 pre:1 chorus:1 bridge:1 solo:1 outro:1') })],
    extra: [T('flute', 'Flute', 'horn2', 'Flute', { alt: 'lead', on: false, play: 'harmony', leadOf: 'lead', fx: 'Hall', vol: 0.45, pan: -0.3, in: IN('intro:1 verse:0 chorus:.5 bridge:1 solo:1 outro:1') }),
      T('fiddle', 'Fiddle', 'horn2', 'Fiddle', { alt: 'lead', on: false, play: 'harmony', leadOf: 'lead', fx: 'Room', vol: 0.42, pan: 0.3, in: IN('intro:1 verse:0 chorus:.5 bridge:.5 solo:1 outro:1') })],
    drums: DRUMS_ROCK, bass: BASS_ROCK, lead: { fx: 'Lead (TS + Delay)', mel: { bends: true, vibrato: true, fast: true, triplets: true } },
    vocal: male([55, 73], { voices: 2, choir: ['harmony', 'oohs'], scoop: 0.2, melisma: 0.25, lift: 6, reg: { verse: 0.45, pre: 0.55, chorus: 0.72, bridge: 0.6, outro: 0.65 } }),
    scales: { all: { major: 'Major Pentatonic', minor: 'Minor Pentatonic' }, solo: { major: 'Mixolydian', minor: 'Harmonic Minor' }, always: true },
    types: {
      hardrock: { n: 'Organ hard rock — fourth-dyad riffs, guitar and organ solos', w: 3,
        d: 'A driving hard-rock beat, a riff in fourth dyads doubled by the organ, a shouting chorus and a solo section where the guitar answers the organ.' },
      castle: { n: 'Castle metal — harmonic minor, epic themes, high voice', w: 3,
        d: 'Epic and dark: harmonic-minor and Phrygian themes, a galloping beat, the organ and the guitar playing the theme together and a high, powerful voice.',
        set: { minor: 0.95, tempo: [108, 144, 126] } },
      renaissance: { n: 'Renaissance folk — acoustic guitar, flute, fiddle', w: 2,
        d: 'Acoustic guitar with flute and fiddle on modal, dance-like themes, a light hand-drum feel and a folk melody in the voice.',
        set: { tempo: [96, 128, 112], minor: 0.75 }, tracks: { aguitar: { on: true }, flute: { on: true }, fiddle: { on: true }, organ: { on: false },
          rhythm: { on: false }, drums: { vol: 0.66, pat: DRUMS_SLOW }, lead: { inst: 'Acoustic Guitar - Steel', fx: 'Room' } } }
    }
  });

  /* ========================================================== JOHN PETRUCCI == */
  guitarist('John Petrucci', {
    id: 'petrucci', hero: 'petrucci',
    desc: 'Progressive metal guitar: walls of power chords and thrash-fast palm-muted riffs, intricate melodic motifs, lush clean arpeggios, alternate-picked runs in odd note groups and sweeps — and slow emotive solos between the fast passages.',
    tempo: [96, 166, 132], key: { major: 'E', minor: 'E' }, keys2: { major: ['E', 'D', 'A'], minor: ['E', 'B', 'F#', 'C#', 'D'] }, minor: 0.6,
    progs: [
      P('Prog i–bVI–bVII–i', 'minor', 'verse intro solo', 'i bVI bVII i', 'prog shred'), P('Prog i–bII–bVII–i', 'minor', 'verse', 'i bII bVII i', 'prog shred'),
      P('Prog i–bIII–bVII–IV', 'minor', 'verse solo', 'i bIII bVII IV', 'prog'), P('Prog chorus: bVI–bIII–bVII–i', 'minor', 'chorus', 'bVI bIII bVII i', 'prog'),
      P('Prog chorus: bVImaj7–bVII–i–i', 'minor', 'chorus solo', 'bVImaj7 bVII i i', 'prog shred'), P('Prog bridge: iv–bVI–V–V', 'minor', 'bridge', 'iv bVI V V', 'prog shred'),
      P('Ballad Imaj7–V/VII–vi7–IVmaj7', 'major', 'verse intro', 'Imaj7 V/VII vi7 IVmaj7', 'ballad'), P('Ballad IVmaj7–V–iii7–vi7', 'major', 'chorus', 'IVmaj7 V iii7 vi7', 'ballad')
    ],
    rhythm: { fx: 'Metal (MT-2)', play: 'bandriff', plays: ['bandriff', 'pedal', 'gallop', 'power', 'arpriff'], riffs: {
      verse: ['0:0:1p 1:0:1p 2:0:1p 3:1:1 4:C:2a 6:0:1p 7:0:1p 8:3:1 9:0:1p 10:C+5:2a 12:0:1p 13:0:1p 14:C+3:2', '0:C:3a 3:C:3 6:0:2p 8:C+1:3a 11:C+1:3 14:0:2p'],
      chorus: ['0:C:6a 6:C:2 8:C:6a 14:C:2', '0:0=0.7.12.14:8r 8:0=0.7.12:8r'], bridge: ['0:0=0.7.12.14:16r'] } },
    keys: [pad({ in: IN('intro:1 verse:.5 pre:1 chorus:1 bridge:1 solo:.5 outro:1') })],
    drums: { intro: { kick: 'X.......X.......', snare: '....X.......X...', ride: 'x.x.x.x.x.x.x.x.' }, verse: { kick: 'X.x.X.x.X.x.X.x.', snare: '....X.......X...', hhc: 'x.x.x.x.x.x.x.x.' },
      chorus: { kick: 'X.....x.X.x.....', snare: '....X.......X...', ride: 'X.x.X.x.X.x.X.x.' }, solo: { kick: 'X.x.X.x.X.x.X.x.', snare: '....X.......X...', ride: 'X.x.X.x.X.x.X.x.' },
      bridge: { kick: 'X.......X.......', snare: '........X.......', ride: 'x...x...x...x...' }, fill: { snare: '........XXXXXXXX', tom1: '............X...', tom2: '..............XX', kick: 'X.......X.......' } },
    bass: BASS_ROCK, lead: { fx: 'Lead (TS + Delay)', mel: { bends: true, vibrato: true, fast: true, complex: true, triplets: true } }, vocal: null,
    scales: { all: { major: 'Major', minor: 'Natural Minor' }, solo: { major: 'Major', minor: 'Harmonic Minor' }, always: true },
    types: {
      prog: { n: 'Prog metal — heavy riffs, melodic motifs, virtuosic solo', w: 3,
        d: 'A heavy palm-muted riff with a double-kick feel, a melodic guitar motif, a lush clean bridge, and a solo that moves from slow emotive bends to alternate-picked runs and sweeps.' },
      shred: { n: 'Instrumental shred — fast theme, unison runs', w: 2,
        d: 'Faster: the guitar plays a fast instrumental theme over driving double-time drums, with long picked runs and sweeps in the solo.',
        set: { tempo: [140, 172, 156] } },
      ballad: { n: 'Clean ballad — arpeggios, emotive solo', w: 2,
        d: 'Clean chorus-guitar arpeggios on major-7th chords, a soft pad and a slow, emotive solo that builds to a fast climax.',
        set: { tempo: [64, 88, 74], minor: 0.2 }, tracks: { rhythm: { play: 'arp', fx: 'Clean + Chorus' }, drums: { pat: DRUMS_SLOW, in: IN('intro:0 verse:.5') }, bass: { p: { style: BASS_SLOW } } } }
    }
  });

  /* ========================================================= JOE BONAMASSA == */
  guitarist('Joe Bonamassa', {
    id: 'bonamassa', hero: 'bonamassa',
    desc: 'British-style blues-rock on a Les Paul: heavy shuffles and driving rockers with fast pentatonic runs across the neck, slow minor blues with organ and long bends, and big riff rockers with a gritty voice.',
    tempo: [64, 140, 108], key: { major: 'A', minor: 'A' }, keys2: { major: ['A', 'E', 'G', 'D', 'C'], minor: ['A', 'E', 'D', 'G', 'C'] }, minor: 0.5,
    progs: [
      P('Blues I7–IV7–I7–V7', 'major', 'verse solo', 'I7 IV7 I7 V7', 'shuffle'), P('Blues IV7–IV7–I7–I7', 'major', 'verse chorus', 'IV7 IV7 I7 I7', 'shuffle'),
      P('Blues chorus: V7–IV7–I7–V7', 'major', 'chorus solo', 'V7 IV7 I7 V7', 'shuffle'), P('Slow blues i7–iv7–i7–i7', 'minor', 'verse', 'i7 iv7 i7 i7', 'slowblues'),
      P('Slow blues iv7–iv7–i7–i7', 'minor', 'verse chorus', 'iv7 iv7 i7 i7', 'slowblues'), P('Slow blues bVI7–V7–i7–V7', 'minor', 'chorus solo', 'bVI7 V7 i7 V7', 'slowblues'),
      P('Rock i–bVII–IV–i', 'minor', 'verse intro', 'i bVII IV i', 'rocker'), P('Rock i–bIII–IV–IV', 'minor', 'verse', 'i bIII IV IV', 'rocker'),
      P('Rock chorus: bVI–bVII–i–i', 'minor', 'chorus solo', 'bVI bVII i i', 'rocker'), P('Rock I–bVII–IV–I', 'major', 'verse chorus', 'I bVII IV I', 'rocker')
    ],
    rhythm: { fx: 'Blues Overdrive (BD-2)', play: 'bandriff', plays: ['bandriff', 'texas', 'stabs', 'power', 'berry'], riffs: {
      verse: ['0:0:2a 2:0:1 3:3:1h 4:4:2 6:0:2 8:7:2a 10:9:2 12:10:2 14:9:2', '0:C:3a 3:C:1. 6:0:2p 8:C:3a 11:C:1. 14:7:2', '0:0=0.7:2a 2:0=0.7:2 4:0=0.9:2 6:0=0.7:2 8:0=0.10:2a 10:0=0.9:2 12:0=0.7:2 14:0=0.9:2'],
      chorus: ['0:C:6a 6:C:2 8:C:6a 14:C:2', '0:O:4a 4:O:2 6:O:2 8:O:4a 12:O:2 14:O:2'], bridge: ['0:O:16r'] } },
    keys: [organ({ in: IN('intro:.5 verse:.5 pre:1 chorus:1 bridge:1 solo:1 outro:1') })], extra: [piano()],
    drums: DRUMS_SHUFFLE, bass: BASS_SHUFFLE, lead: { fx: 'Lead (TS + Delay)', mel: { bends: true, vibrato: true, fast: true, triplets: true } },
    vocal: male([50, 67], { voices: 2, choir: ['harmony', 'oohs'], scoop: 0.35, melisma: 0.2, lift: 4, blue: true }),
    scales: BLUES, leadPlan: { intro: 'melody', verse: 'fills', solo: 'solo', outro: 'solo' },
    types: {
      shuffle: { n: 'Blues-rock shuffle — swung riff, organ, fast pentatonics', w: 3,
        d: 'A swung blues-rock shuffle with a boogie riff and organ; the voice is gritty and the solos fly through the pentatonic boxes.', set: { swing: 0.58, minor: 0.2 } },
      slowblues: { n: 'Slow minor blues — organ, piano, long bends', w: 2,
        d: 'A slow 12/8-feel minor blues: organ and piano hold the chords, the guitar answers every line and builds a long solo from quiet bends to a fiery climax.',
        set: { swing: 0.62, minor: 1, tempo: [58, 76, 66] }, tracks: { piano: { on: true }, drums: { pat: DRUMS_SLOW }, bass: { p: { style: { intro: '0:R:4 4:5:4 8:b7:4 12:5:4', verse: '0:R:4 4:5:4 8:b7:4 12:5:4', chorus: '0:R:4 4:5:4 8:8:4 12:b7:4', solo: '0:R:4 4:5:4 8:b7:4 12:5:4' } } } } },
      rocker: { n: 'Riff rocker — big riff, driving 8ths, gritty voice', w: 2,
        d: 'A big minor riff over driving 8ths, the band hitting hard, a shouted chorus and a fast, aggressive solo.', set: { tempo: [112, 138, 124], minor: 0.7 },
        tracks: { drums: { pat: DRUMS_ROCK }, bass: { p: { style: BASS_ROCK } } } }
    }
  });

  /* ============================================================ JOHN MAYER == */
  guitarist('John Mayer', {
    id: 'mayer', hero: 'mayer',
    desc: 'Modern blues-pop guitar: soulful clean rhythm with Hendrix and Curtis Mayfield-style chord embellishments over a deep pocket, lyrical solos woven through the changes; trio blues with an overdriven Strat; and percussive fingerstyle acoustic songs.',
    tempo: [80, 132, 104], key: { major: 'E', minor: 'C#' }, keys2: { major: ['E', 'D', 'A', 'G', 'C'], minor: ['C#', 'B', 'F#', 'E'] }, minor: 0.12, grid: 16,
    progs: [
      P('Soul Imaj7–IVmaj7', 'major', 'verse intro', 'Imaj7 IVmaj7 Imaj7 IVmaj7', 'soulpop'), P('Soul I–iii7–IV–IV', 'major', 'verse', 'I iii7 IV IV', 'soulpop acoustic'),
      P('Soul chorus: IV–V–iii7–vi7', 'major', 'chorus', 'IV V iii7 vi7', 'soulpop acoustic'), P('Soul chorus: ii7–IV/V–Imaj7–vi7', 'major', 'chorus', 'ii7 IV/V Imaj7 vi7', 'soulpop'),
      P('Soul bridge: vi7–V–IV–IV/V', 'major', 'bridge', 'vi7 V IV IV/V', 'soulpop acoustic'),
      P('Trio blues I7–IV7–I7–V7', 'major', 'verse solo', 'I7 IV7 I7 V7', 'blues'), P('Trio blues IV7–IV7–I7–I7', 'major', 'chorus', 'IV7 IV7 I7 I7', 'blues'),
      P('Trio blues minor i7–iv7–i7–V7', 'minor', 'verse solo chorus', 'i7 iv7 i7 V7', 'blues'),
      P('Acoustic I–V/VII–vi–IV', 'major', 'verse', 'I V/VII vi IV', 'acoustic'), P('Acoustic vi–IV–I–V', 'major', 'chorus', 'vi IV I V', 'acoustic')
    ],
    rhythm: { fx: 'Clean + Chorus', play: 'bandriff', plays: ['bandriff', 'hendrix', 'funk', 'strum', 'arp'], riffs: {
      verse: ['0:O:4a 4:T:2 6:S:2 8:O:4a 12:T:2 14:S:2', '0:T:2. 3:T:1 4:S:2 6:T:2a 8:T:2. 11:T:1 12:O:4r', '0:O:3a 3:T:1 4:T:2 6:S:1 7:T:1 8:O:3a 11:T:1 12:T:2 14:S:2'],
      chorus: ['0:O:4a 4:O:2 6:O:2 8:O:4a 12:T:2 14:S:2', '0:O:6r 6:T:2 8:O:6r 14:S:2'], bridge: ['0:O:16r'] } },
    keys: [ep({ on: true, in: IN('intro:.5 verse:.5 pre:1 chorus:1 bridge:1 solo:1 outro:.5') })],
    drums: { intro: { kick: 'X.......X.x.....', snare: '....X.......X...', hhc: 'x-x-x-x-x-x-x-x-' }, verse: { kick: 'X.....x.X.x.....', snare: '....X..-.-..X...', hhc: 'x-x-x-x-x-x-x-x-' },
      chorus: { kick: 'X.....x.X.x...x.', snare: '....X.......X...', hho: 'x...x...x...x...', hhc: '..x...x...x...x.' }, solo: { kick: 'X.....x.X.x.....', snare: '....X..-.-..X...', ride: 'X.x.X.x.X.x.X.x.' },
      bridge: { kick: 'X.......X.......', snare: '....X.......X...', ride: 'x.x.x.x.x.x.x.x.' }, fill: { snare: '........x.X.XxXX', tom1: '............X...', tom2: '..............XX', kick: 'X.......X.......' } },
    // the library's Mayer bass: the downbeat, the '&a' pickups (16ths 5 and 13), beats 2&, 3 and 4& (soul pocket)
    bass: { intro: '0:R:6 6:R:2 8:5:4 12:R:2 14:A:2', verse: '0:R:5 5:R:1 6:5:2 8:R:5 13:3:1 14:A:2', pre: '0:R:4 4:R:4 8:R:4 12:A:4',
      chorus: '0:R:5 5:R:1 6:R:2 8:R:4 12:3:1 13:5:1 14:A:2', solo: '0:R:5 5:R:1 6:5:2 8:R:5 13:3:1 14:A:2', bridge: '0:R:6 6:R:2 8:R:8' },
    lead: { fx: 'Blues Overdrive (BD-2)', mel: { bends: true, vibrato: true, slides: true } },
    vocal: male([50, 66], { voices: 2, choir: ['harmony', 'oohs'], scoop: 0.25, melisma: 0.25, lift: 4 }),
    scales: { all: { major: 'Major Pentatonic', minor: 'Minor Pentatonic' }, solo: { major: 'Major Blues', minor: 'Blues' }, always: true },
    leadPlan: { intro: 'melody', verse: 'fills', chorus: 'rest', solo: 'solo', outro: 'melody' },
    types: {
      soulpop: { n: 'Soul-pop — embellished clean chords, deep pocket, lyrical solo', w: 3,
        d: 'A deep 16th-note pocket, clean guitar chords decorated with hammer-ons and slides in the style of 60s soul, electric piano, and a short, lyrical solo that weaves through the changes.' },
      blues: { n: 'Trio blues — overdriven Strat, bass and drums', w: 2,
        d: 'A power-trio blues: overdriven guitar riffs, a bass that walks, and long expressive solos on the blues scale.',
        set: { swing: 0.45, minor: 0.35, grid: 8 }, tracks: { ep: { on: false }, rhythm: { fx: 'Blues Overdrive (BD-2)', riffs: { verse: ['0:C:3a 3:C:1. 6:0:2p 8:C:3a 11:C:1. 14:7:2'], chorus: ['0:O:6a 6:O:2 8:O:6a 14:O:2'] } }, drums: { pat: DRUMS_SHUFFLE }, bass: { p: { style: BASS_SHUFFLE } } } },
      acoustic: { n: 'Fingerstyle acoustic — percussive picking, intimate voice', w: 2,
        d: 'A percussive fingerstyle acoustic guitar with thumb bass notes and slapped accents carries an intimate song; the band stays light.',
        set: { tempo: [76, 104, 88], minor: 0.2 }, tracks: { aguitar: { on: true, vol: 0.62, in: IN('intro:1 verse:1 pre:1 chorus:1 bridge:1 solo:1 outro:1') }, rhythm: { on: false }, ep: { on: false },
          drums: { vol: 0.66, in: IN('intro:0 verse:.5') }, lead: { inst: 'Acoustic Guitar - Steel', fx: 'Room' } } }
    }
  });

  /* ============================================================ ZAKK WYLDE == */
  guitarist('Zakk Wylde', {
    id: 'zakk', hero: 'zakk',
    desc: 'Heavy, Southern-tinged metal: crushing riffs with screaming pinch harmonics, machine-gun pentatonic solos with wide vibrato, Southern-rock boogies with chicken picking, and big piano or acoustic power ballads.',
    tempo: [72, 140, 108], key: { major: 'E', minor: 'D' }, keys2: { major: ['E', 'D', 'A', 'G'], minor: ['D', 'E', 'C#', 'B'] }, minor: 0.7,
    progs: [
      P('Metal i–bVII–bVI–bVII', 'minor', 'verse intro solo', 'i bVII bVI bVII', 'metal'), P('Metal i–i–bIII–IV', 'minor', 'verse', 'i i bIII IV', 'metal'),
      P('Metal chorus: bVI–bVII–i–i', 'minor', 'chorus', 'bVI bVII i i', 'metal'), P('Metal bridge: iv–bVI–bVII–bVII', 'minor', 'bridge', 'iv bVI bVII bVII', 'metal'),
      P('Southern I–bVII–IV–I', 'major', 'verse solo', 'I bVII IV I', 'southern'), P('Southern I7–IV7–I7–V7', 'major', 'verse', 'I7 IV7 I7 V7', 'southern'),
      P('Southern chorus: IV–I–V–V', 'major', 'chorus', 'IV I V V', 'southern'),
      P('Ballad I–V/VII–vi–IV', 'major', 'verse intro', 'I V/VII vi IV', 'ballad'), P('Ballad IV–V–iii–vi', 'major', 'chorus', 'IV V iii vi', 'ballad'),
      P('Ballad minor i–bVI–bIII–bVII', 'minor', 'verse chorus', 'i bVI bIII bVII', 'ballad')
    ],
    rhythm: { fx: 'Metal (MT-2)', play: 'bandriff', plays: ['bandriff', 'pedal', 'power', 'stabs'], riffs: {
      verse: ['0:0:2p 2:0:1p 3:3:1 4:0:2p 6:5:2 8:0:2p 10:0:1p 11:6:1 12:5:2 14:3:2', '0:C:3a 3:C:1. 6:0:2p 8:C+3:3a 11:C+3:1. 14:C+5:2'],
      chorus: ['0:C:6a 6:C:2 8:C:6a 14:C:2', '0:C:8r 8:C+5:4a 12:C+3:4'], bridge: ['0:C:16r'] } },
    keys: [organ({ on: false })], extra: [piano()],
    drums: DRUMS_ROCK, bass: BASS_ROCK, lead: { fx: 'Lead (TS + Delay)', mel: { bends: true, vibrato: true, fast: true, harmonics: true } },
    vocal: male([50, 67], { voices: 2, choir: ['harmony', 'hook'], scoop: 0.35, melisma: 0.1, lift: 4, blue: true }),
    leadPlan: { intro: 'melody', verse: 'fills', solo: 'solo', outro: 'solo' },
    types: {
      metal: { n: 'Heavy metal — crushing riff, pinch harmonics, machine-gun solo', w: 3,
        d: 'A heavy, slow-to-mid riff with screaming pinch harmonics, a big chorus and a solo of fast repeated pentatonic licks with wide vibrato.' },
      southern: { n: 'Southern rock boogie — organ, chicken picking', w: 2,
        d: 'A swung Southern-rock boogie with organ, crunchy open chords and a solo mixing chicken picking with fast pentatonic runs.',
        set: { swing: 0.5, minor: 0.15, tempo: [104, 132, 118] }, tracks: { organ: { on: true }, rhythm: { fx: 'Crunch (TS-808 + Plexi)' }, drums: { pat: DRUMS_SHUFFLE }, bass: { p: { style: BASS_SHUFFLE } } } },
      ballad: { n: 'Power ballad — piano or acoustic, big emotional solo', w: 2,
        d: 'Piano and voice open, acoustic guitar joins, the band comes in for a heavy chorus and a big, emotional solo.',
        set: { tempo: [64, 84, 72], minor: 0.3 }, tracks: { piano: { on: true }, aguitar: { on: true }, rhythm: { in: IN('intro:0 verse:0 chorus:1 bridge:.5 solo:1 outro:0') },
          drums: { pat: DRUMS_SLOW, in: IN('intro:0 verse:.5') }, bass: { p: { style: BASS_SLOW } } } }
    }
  });

  /* =============================================================== JOE PASS == */
  // Built on the Jazz style, from the user's 18 Joe Pass tabs: 17 of 18 are ONE guitar (chord melody: the melody on
  // top, walking bass and shell chords under it on the same guitar); 61 % of his bars mix chords and single-note
  // lines; triplets 16 % of his events; the dyads he grips are tritones (21 %: the 3rd + 7th shells) and 3rds;
  // with a band, brushes on the swing ride pattern with the hi-hat on 2 and 4, and a walking bass (quarters 42 %,
  // steps 25 %, octaves 13 %). Median 119 BPM (90 – 160).
  (function joePass() {
    const J = STYLES.Jazz;
    if (!J || CONFIG_GUITARISTS.enabled.joepass === false) return;
    const BRUSH = { intro: { ride: 'x...x.x.x...x.x.', hhc: '....x.......x...' }, verse: { ride: 'x...x.x.x...x.x.', hhc: '....x.......x...', snare: '............-...' },
      bridge: { ride: 'x...x.x.x...x.x.', hhc: '....x.......x...', snare: '..-.......-.....' }, solo: { ride: 'x...x.xxx...x.x.', hhc: '....x.......x...', snare: '......-.......-.' },
      fill: { snare: '........-.-.x.x.', kick: '........X.......' } };
    const tracks = J.tracks.map(t => {
      if (t.id === 'drums') return Object.assign({}, t, { vol: 0.5, pat: BRUSH });
      if (t.id === 'piano') return Object.assign({}, t, { on: false });
      if (t.id === 'guitar') return Object.assign({}, t, { on: true, name: 'Chord Melody Guitar', vol: 0.52, pan: 0.05, in: IN('intro:1 verse:.5 pre:.5 chorus:.5 bridge:.5 solo:.5 outro:1') });
      if (t.id === 'lead') return Object.assign({}, t, { mel: Object.assign({}, t.mel, { hero: 'joepass' }) });
      if (t.id === 'sax' || t.id === 'trumpet') return Object.assign({}, t, { on: false });
      return t;
    });
    const name = 'Joe Pass';
    STYLES[name] = Object.assign({}, J, {
      band: 'joepass', family: CONFIG_GUITARISTS.family, guitarist: true,
      desc: 'Joe Pass: the virtuoso of the solo jazz guitar — chord melody with the walking bass and the shell chords on the same guitar, bebop lines that spell the changes, triplet turns; alone, or with upright bass and brushes.',
      tempo: [84, 176, 120], tracks,
      melody: Object.assign({}, J.melody, { heroes: ['joepass'] }),
      types: {
        virtuoso: { n: 'Virtuoso — solo jazz guitar, chord melody and walking bass', w: 3,
          d: 'One guitar alone: the melody on top, the walking bass and the shell chords under it, then a bebop solo — the way he plays a standard alone.',
          tracks: { drums: { on: false }, bass: { on: false } } },
        trio: { n: 'Trio — guitar, upright bass and brushes', w: 2,
          d: 'The guitar with a walking upright bass and brushes on the swing ride pattern: the head in chord melody, long bebop solos.' },
        ballad: { n: 'Ballad — slow chord melody, rubato feel', w: 1,
          d: 'A slow standard: rich chord melody, the bass and brushes enter softly, a lyrical solo full of triplet turns.',
          set: { tempo: [56, 84, 70], swing: 0.5 }, tracks: { drums: { in: IN('intro:0 verse:.5') }, bass: { in: IN('intro:0') } } }
      }
    });
    BANDS.joepass = name;
    if (SG && SG.GUITARISTS && !SG.GUITARISTS.includes(name)) SG.GUITARISTS.push(name);
  })();
})(window.SDAW);
