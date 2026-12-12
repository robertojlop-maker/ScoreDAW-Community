/* =============================================================================
 *  BANDS-CLASSIC.JS — seven classic rock band profiles (part 1 of the new bands)
 *  -----------------------------------------------------------------------------
 *  Eagles · Journey · AC/DC · Def Leppard · Led Zeppelin · Toto · The Police
 *
 *  Same format as bands.js (read the header of that file): a band profile is a
 *  complete style plus keys, vocal, leadPlan, types (kinds of song) and riffs in
 *  the "bandriff" notation of legends.js. This file also adds the lead guitarist
 *  of every band to the hero library (legends.js HEROES) so the solos and fills
 *  speak each player's language.
 *
 *  Where it comes from:
 *   - Led Zeppelin: the numbers (tempo, keys, share of minor songs, drum, bass and
 *     rhythm-guitar patterns, most used progressions, singer range) come from the
 *     analysis of 88 songs of the user's Guitar Pro library (styledata).
 *     This full profile replaces the small one of artist-profiles.js.
 *   - The other six bands are not in the library: their profiles are written from
 *     what the bands are known for (published interviews, lessons and reviews:
 *     vocal style, rhythm-section feel, guitar vocabulary, arrangement, forms).
 *  The riffs, patterns, progressions and melodic gestures written here are
 *  ORIGINAL material in each idiom — no part of an existing song is copied.
 *
 *  Load order: after artist-profiles.js (needs SDAW.STYLES, SDAW.BANDS and
 *  SDAW.legends.HEROES) and before songgen.js / rock-voices.js.
 * ============================================================================= */

(function (SDAW) {
  'use strict';

  /* ------------------------------------------------------------------ CONFIG -- */
  const CONFIG_CLASSIC_BANDS = {
    family: '🎸 Bands',              // the family of the band pickers (same as bands.js)
    // set a band to false to hide it from the pickers without deleting its profile
    enabled: { eagles: true, journey: true, acdc: true, defleppard: true, ledzeppelin: true, toto: true, police: true },
    replaceArtistProfiles: true      // the full Led Zeppelin profile replaces the small one of artist-profiles.js
  };
  SDAW.CONFIG_CLASSIC_BANDS = CONFIG_CLASSIC_BANDS;

  const STYLES = SDAW.STYLES, BANDS = SDAW.BANDS || (SDAW.BANDS = {});
  if (!STYLES) return;

  /* ---- helpers (same as bands.js) ---- */
  function T(id, name, role, inst, o) { return Object.assign({ id, name, role, inst, on: true, vol: 0.75, pan: 0 }, o || {}); }
  function IN(str) { const o = {}; (str || '').split(/\s+/).filter(Boolean).forEach(kv => { const [k, v] = kv.split(':'); o[k] = parseFloat(v); }); return o; }
  /** progression: name, mode, sections, chords, kinds of song (empty = all) */
  function P(n, mode, use, c, t) { const p = { n, m: mode, use, c }; if (t) p.t = t; return p; }
  /** vocal rhythm cells: "0:2 2:2 4:4 | 0:8 8:8" → [[[0,2],[2,2],[4,4]], [[0,8],[8,8]]] */
  function CE(str) { return str.split('|').map(b => b.trim().split(/\s+/).map(x => x.split(':').map(Number))); }
  function band(name, def) {
    if (CONFIG_CLASSIC_BANDS.enabled[def.band] === false) return;
    if (!CONFIG_CLASSIC_BANDS.replaceArtistProfiles && STYLES[name]) return;
    def.family = CONFIG_CLASSIC_BANDS.family;
    def.classic = true;
    STYLES[name] = def; BANDS[def.band] = name;
  }
  const ROCK_SCALES = { all: { major: 'Major Pentatonic', minor: 'Minor Pentatonic' }, solo: { major: 'Major Blues', minor: 'Blues' }, always: true };

  /* ======================================================== LEAD GUITARISTS == */
  /* Bar templates: [gesture, length in 16ths, options] — the lengths of one template add up to 16 (fill: 8).
   * Gestures (legends.js): mel = a sung melody · hold = a long note (bend, high, pinch) · run = a scale or
   * pentatonic run (g = notes per group, dir, fast, leg = legato, scale) · ds = double stops (thirds, sixths,
   * fourths) · cell = vocabulary of the genre pool · tap · trill · uni = unison bend · harm = harmonics ·
   * arp = arpeggio · pedal = pedal-point lick · rest. */
  const HEROES = SDAW.legends && SDAW.legends.HEROES;
  const H = (name, tag, o) => Object.assign({ name, tag, vib: 'vib', bend: 0.35, slide: 0.25, legato: 0.3, fit: true }, o);
  if (HEROES) Object.assign(HEROES, {
    felder: H('Don Felder & Joe Walsh (Eagles)', 'country-rock leads: major-pentatonic melodies, bends into chord tones, slide-like glides, twin lines in harmony (thirds and sixths)', {
      pool: 'rock', scale: { minor: 'aeolian', major: 'ionian' }, run: { minor: 'minPent', major: 'majPent' }, bend: 0.55, slide: 0.55, legato: 0.35,
      sig: [[['mel', 16, {}]], [['hold', 6, { bend: 1 }], ['run', 10, { g: 3, dir: -1 }]], [['ds', 16, { kind: 'thirds' }]], [['ds', 8, { kind: 'sixths' }], ['hold', 8, { bend: 1 }]],
        [['cell', 16, {}]], [['run', 8, { dir: 1 }], ['hold', 8, { bend: 1, high: 1 }]]],
      peak: [[['ds', 16, { kind: 'thirds', dir: 1 }]], [['hold', 8, { bend: 1, high: 1 }], ['run', 8, { g: 3, dir: -1, fast: 1 }]]],
      fill: [[['ds', 8, { kind: 'sixths' }]], [['hold', 8, { bend: 1 }]], [['mel', 8, {}]]] }),
    schon: H('Neal Schon (Journey)', 'singing melodies with long sustain and wide vibrato, then fast picked pentatonic and scale bursts; bends to the top of the chorus melody', {
      pool: 'rock', scale: { minor: 'aeolian', major: 'ionian' }, run: { minor: 'minPent', major: 'majPent' }, vib: 'wvib', bend: 0.55, legato: 0.45, slide: 0.3,
      sig: [[['mel', 16, {}]], [['hold', 8, { bend: 1, high: 1 }], ['run', 8, { g: 4, dir: -1, fast: 1 }]], [['mel', 8, {}], ['run', 8, { dir: 1, scale: 1, fast: 1 }]],
        [['cell', 16, {}]], [['hold', 6, { bend: 1 }], ['run', 10, { g: 3, dir: -1 }]]],
      peak: [[['run', 12, { dir: 1, scale: 1, fast: 1 }], ['hold', 4, { high: 1, bend: 1 }]], [['hold', 8, { high: 1, bend: 1 }], ['run', 8, { g: 4, dir: -1, fast: 1 }]]],
      fill: [[['mel', 8, {}]], [['hold', 8, { bend: 1 }]]] }),
    angus: H('Angus Young (AC/DC)', 'blues-box pentatonics hit hard: repeated pull-off licks, whole-tone bends with wide finger vibrato, fast trills, open-string pedal licks, short shouted phrases', {
      pool: 'blues', scale: { minor: 'minPent', major: 'mixoBlues' }, run: { minor: 'blues', major: 'majBlues' }, vib: 'wvib', bend: 0.7, legato: 0.5, slide: 0.15,
      sig: [[['run', 16, { g: 3, dir: -1, fast: 1 }]], [['hold', 8, { bend: 1 }], ['run', 8, { g: 4, dir: -1, fast: 1 }]], [['trill', 4, {}], ['run', 12, { g: 3, dir: -1 }]],
        [['pedal', 16, {}]], [['cell', 8, {}], ['hold', 8, { bend: 1, high: 1 }]], [['uni', 8, {}], ['run', 8, { g: 3, dir: -1, fast: 1 }]]],
      peak: [[['run', 16, { g: 3, dir: 1, fast: 1 }]], [['hold', 8, { bend: 1, high: 1 }], ['trill', 8, {}]]],
      fill: [[['run', 8, { g: 3, dir: -1 }]], [['hold', 8, { bend: 1 }]]] }),
    collen: H('Phil Collen & Steve Clark (Def Leppard)', 'melodic hard-rock solos: lines harmonised in thirds, fast legato and picked runs, tapping flourishes, big bends at the climax', {
      pool: 'rock', scale: { minor: 'aeolian', major: 'ionian' }, run: { minor: 'minPent', major: 'majPent' }, bend: 0.5, legato: 0.6, slide: 0.3,
      sig: [[['ds', 16, { kind: 'thirds' }]], [['mel', 8, {}], ['run', 8, { dir: -1, leg: 1, fast: 1 }]], [['tap', 8, {}], ['run', 8, { dir: -1, leg: 1 }]],
        [['hold', 6, { bend: 1 }], ['run', 10, { g: 4, dir: -1, fast: 1 }]], [['cell', 16, {}]]],
      peak: [[['run', 12, { dir: 1, leg: 1, fast: 1 }], ['hold', 4, { high: 1, bend: 1 }]], [['ds', 16, { kind: 'thirds', dir: 1 }]]],
      fill: [[['ds', 8, { kind: 'thirds' }]], [['run', 8, { dir: -1, leg: 1 }]]] }),
    lukather: H('Steve Lukather (Toto)', 'fluent melodic rock-fusion: bluesy bends and wide vibrato, fast legato and picked runs, chord-tone targets over rich chords, Mixolydian and Dorian colours', {
      pool: 'rock', scale: { minor: 'dorian', major: 'mixo' }, run: { minor: 'minPent', major: 'majPent' }, vib: 'wvib', bend: 0.6, legato: 0.6, slide: 0.35,
      sig: [[['mel', 16, {}]], [['hold', 6, { bend: 1 }], ['run', 10, { g: 4, dir: -1, fast: 1 }]], [['run', 8, { dir: 1, scale: 1, leg: 1, fast: 1 }], ['hold', 8, { bend: 1, high: 1 }]],
        [['arp', 8, {}], ['run', 8, { dir: -1, scale: 1 }]], [['cell', 16, {}]], [['ds', 8, { kind: 'sixths' }], ['mel', 8, {}]]],
      peak: [[['run', 16, { dir: 1, scale: 1, fast: 1 }]], [['hold', 8, { bend: 1, high: 1 }], ['run', 8, { g: 4, dir: -1, fast: 1 }]]],
      fill: [[['run', 8, { dir: -1, leg: 1 }]], [['hold', 8, { bend: 1 }]]] }),
    summers: H('Andy Summers (The Police)', 'clean, spacious lines with echo: 4th dyads and add9 colours, harmonics, arpeggiated chord tones, few bends, unexpected intervals', {
      pool: 'rock', scale: { minor: 'dorian', major: 'mixo' }, run: { minor: 'minPent', major: 'majPent' }, bend: 0.15, legato: 0.35, slide: 0.2, sparse: 1,
      sig: [[['ds', 16, { kind: 'fourths' }]], [['harm', 4, {}], ['mel', 12, {}]], [['arp', 16, {}]], [['rest', 4], ['mel', 12, {}]], [['ds', 8, { kind: 'fourths' }], ['hold', 8, {}]]],
      peak: [[['arp', 8, {}], ['run', 8, { dir: -1, scale: 1 }]], [['harm', 8, {}], ['ds', 8, { kind: 'fourths' }]]],
      fill: [[['harm', 8, {}]], [['ds', 8, { kind: 'fourths' }]], [['arp', 8, {}]]] })
  });

  /* ================================================================ EAGLES == */
  /* What the band is known for: California country-rock — acoustic and 12-string guitars under clean / crunchy
   * electric guitars that answer each other, slide-flavoured leads, piano and organ, a warm unhurried groove and
   * rich, thick four-part vocal harmonies; long story songs end with two lead guitars trading and harmonising. */
  band('Eagles', {
    band: 'eagles',
    desc: '70s California country-rock: strummed acoustic and 12-string guitars, clean and crunchy electric guitars that answer each other, slide-flavoured leads, piano and organ, a warm unhurried groove and close four-part vocal harmonies. Country rockers, harmony ballads and long minor-key epics that end with twin lead guitars.',
    tempo: [96, 128, 112], swing: 0, grid: 8, key: { major: 'G', minor: 'B' }, mode: 'major',
    keys: { major: ['G', 'D', 'A', 'C', 'E'], minor: ['B', 'E', 'A', 'D'] }, minor: 0.35,   // the user's Eagles tabs: 48 % minor keys
    structures: {
      Short: 'Intro:4 Verse:8 Chorus:8 Solo:8 Chorus:8 Outro:4',
      Standard: 'Intro:8 Verse:8 Chorus:8 Verse:8 Chorus:8 Bridge:8 Solo:8 Chorus:8 Outro:8',
      Extended: 'Intro:8 Verse:8 Verse:8 Chorus:8 Verse:8 Chorus:8 Bridge:8 Solo:16 Chorus:8 Chorus:8 Outro Solo:16'
    },
    progs: [
      P('I–IV–I–V', 'major', 'verse intro', 'I IV I V', 'country'), P('I–V–IV–I', 'major', 'verse', 'I V IV I', 'country'),
      P('I–iii–IV–I', 'major', 'verse', 'I iii IV I', 'country ballad'), P('I·IV/I–I·IV/I–V', 'major', 'verse intro', 'I-IV/I I-IV/I V V', 'country'),
      P('I–bVII–IV–I', 'major', 'verse solo', 'I bVII IV I', 'country'), P('vi–IV–I–V', 'major', 'verse', 'vi IV I V', 'country ballad'),
      P('Chorus: IV–I–V–I', 'major', 'chorus', 'IV I V I', 'country'), P('Chorus: IV–V–I–vi', 'major', 'chorus', 'IV V I vi', 'country ballad'),
      P('Chorus: ii–IV–I–V', 'major', 'chorus', 'ii IV I V', 'country ballad'), P('Chorus: bVII–IV–I–I', 'major', 'chorus solo', 'bVII IV I I', 'country'),
      P('Pre: ii–IV–V–V', 'major', 'pre', 'ii IV V V'), P('Bridge: vi–iii–IV–V', 'major', 'bridge', 'vi iii IV V', 'country ballad'),
      P('Bridge: IV–iv–I–I', 'major', 'bridge', 'IV iv I I', 'ballad'), P('Bridge: bVI–bVII–I', 'major', 'bridge', 'bVI bVII I I', 'country'),
      // harmony ballads: walking bass lines and a borrowed iv
      P('Ballad I–Imaj7–IV–iv', 'major', 'verse intro', 'I Imaj7 IV iv', 'ballad'), P('Ballad I–V/VII–vi–IV', 'major', 'verse chorus', 'I V/VII vi IV', 'ballad'),
      P('Ballad I–vi–ii–V', 'major', 'verse', 'I vi ii V', 'ballad'), P('Ballad chorus: IV–V–iii–vi', 'major', 'chorus', 'IV V iii vi', 'ballad'),
      P('Ballad chorus: IV–I/III–ii–V', 'major', 'chorus', 'IV I/III ii V', 'ballad'),
      // minor-key epics: Andalusian descents and Spanish colours (original orders)
      P('Epic i–bVII–bVI–V', 'minor', 'verse intro solo', 'i bVII bVI V', 'epic'), P('Epic i–iv–bVII–bIII', 'minor', 'verse solo', 'i iv bVII bIII', 'epic'),
      P('Epic iv–bVI–V–V', 'minor', 'verse pre', 'iv bVI V V', 'epic'), P('Epic chorus: bVI–bVII–i–i', 'minor', 'chorus', 'bVI bVII i i', 'epic'),
      P('Epic chorus: bIII–bVII–iv–V', 'minor', 'chorus solo', 'bIII bVII iv V', 'epic'), P('Epic bridge: bVI–bIII–iv–V', 'minor', 'bridge', 'bVI bIII iv V', 'epic'),
      P('Minor i–bVII–bVI–bVII', 'minor', 'verse', 'i bVII bVI bVII', 'country'), P('Minor chorus: bIII–bVII–IV–i', 'minor', 'chorus', 'bIII bVII IV i', 'country')
    ],
    tracks: [
      T('drums', 'Drums', 'drums', 'Acoustic Kit', { kit: 'set', vol: 0.8, pat: {
        intro: { kick: 'X.......X.......', snare: '....X.......X...', hhc: 'x.x.x.x.x.x.x.x.' },
        verse: { kick: 'X.....x.X.......X.....x.X.x.....', snare: '....X.......X.......X.......X...', hhc: 'x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.' },
        pre: { kick: 'X.......X.x.....', snare: '....X.......X...', ride: 'x.x.x.x.x.x.x.x.' },
        chorus: { kick: 'X.....x.X.x.....', snare: '....X.......X...', hho: 'x...x...x...x...', hhc: '..x...x...x...x.' },
        solo: { kick: 'X.....x.X.x.....', snare: '....X.......X...', ride: 'X.x.X.x.X.x.X.x.' },
        bridge: { kick: 'X.......X.......', snare: '....X.......X...', ride: 'x...x...x...x...' },
        fill: { snare: '........X.X.X.X.', tom1: '............X...', tom2: '..............XX', kick: 'X.......X.......' } } }),
      T('bass', 'Bass', 'bass', 'Electric Bass - Finger', { play: 'style', plays: ['style', 'roots', 'walking'], fx: 'Dry', vol: 0.84, p: { style: {
        intro: '0:R:8 8:5:8', verse: '0:R:6 6:R:2 8:5:4 12:R:2 14:A:2', pre: '0:R:4 4:R:4 8:R:4 12:A:4',
        chorus: '0:R:4 4:R:2 6:5:2 8:R:4 12:5:2 14:A:2', solo: '0:R:2 2:R:2 4:5:2 6:R:2 8:R:2 10:R:2 12:5:2 14:A:2', bridge: '0:R:6 6:R:2 8:R:8' } } }),
      T('aguitar', 'Acoustic Guitar', 'strum', 'Acoustic Guitar - Steel', { alt: 'guitar', play: 'mix', plays: ['mix', 'strum', 'arp'], fx: 'Room', vol: 0.56, pan: -0.4,
        mix: { intro: 'strum', verse: 'strum', pre: 'strum', chorus: 'strum', bridge: 'arp', solo: 'strum', outro: 'strum' },
        p: { arp: { bridge: '0.2.3.2.4.2.3.2.', intro: '0.2.3.4.3.2.3.2.' }, strum: { intro: 'D...D.DU.UDUD.DU', verse: 'D...D.DU.UDUD.DU', pre: 'D.DUD.DUD.DUD.DU', chorus: 'D.DUD.DUD.DUD.DU', solo: 'D...D.DU.UDUD.DU', outro: 'D...D.DU.UDUD.DU' } } }),
      T('twelve', '12-String Guitar', 'arp', '12-String Guitar', { alt: 'guitar', on: false, play: 'arp', plays: ['arp', 'strum'], fx: 'Room', vol: 0.5, pan: 0.35,
        p: { arp: { intro: '0.1.2.3.4.3.2.1.', verse: '0.2.1.3.2.4.3.2.', chorus: '0.1.2.3.4.3.2.1.', bridge: '0.2.3.4.3.2.1.2.', solo: '0.1.2.3.4.3.2.1.' } } }),
      T('rhythm', 'Electric Guitar', 'strum', 'Electric Guitar - Clean', { alt: 'guitar', play: 'bandriff', plays: ['bandriff', 'strum', 'arpriff', 'sus4', 'stabs'], fx: 'Crunch (TS-808 + Plexi)', vol: 0.5, pan: 0.45,
        riffs: {
          intro: ['0:O:6r 8:0:1 9:2:1h 10:4:2 12:O:4r', '0:T:2a 2:S:2 4:T:4 8:T:2a 10:S:2 12:T:4'],
          verse: ['0:O:4a 4:O:2. 6:O:2 8:O:4a 12:T:2 14:S:2', '0:O:6r 6:T:2 8:S:2 10:T:2 12:O:4', '0:T:2. 2:T:2. 4:S:2 6:T:2 8:T:2. 10:T:2. 12:S:2 14:T:2',
                  '0:O:6r 8:0:1 9:2:1h 10:4:2 12:O:4r'],
          pre: ['0:O:4a 4:O:4 8:O:4a 12:S:2 14:O:2'],
          chorus: ['0:O:4a 4:O:2 6:O:2 8:O:4a 12:O:2 14:O:2', '0:C:6a 6:C:2 8:C:6a 14:C:2', '0:O:2a 2:O:2 4:O:2 6:S:2 8:O:2a 10:O:2 12:T:2 14:S:2'],
          bridge: ['0:O:16r', '0:O:8r 8:S:4 12:O:4'],
          solo: ['0:O:4a 4:O:2 6:O:2 8:O:4a 12:O:2 14:O:2']
        } }),
      T('piano', 'Piano', 'harmony', 'Grand Piano', { alt: 'keys', on: false, play: 'mix', plays: ['mix', 'chords', 'arp', 'pad'], fx: 'Room', vol: 0.48, pan: 0.15,
        mix: { intro: 'arp', verse: 'arp', pre: 'chords', chorus: 'chords', bridge: 'arp', solo: 'chords', outro: 'arp' },
        p: { arp: { intro: '0.1.2.3.2.1.2.3.', verse: '0.2.1.3.2.3.1.2.', bridge: '0.1.2.3.2.1.2.3.' }, chords: { pre: '0:4 4:4 8:4 12:4', chorus: '0:4 4:4 8:4 12:2 14:2', solo: '0:4 4:4 8:4 12:4' } } }),
      T('organ', 'Organ', 'harmony', 'Organ', { alt: 'keys', on: false, play: 'pad', plays: ['pad', 'chords'], fx: 'Room', vol: 0.38, pan: -0.15, in: IN('intro:0 verse:.5 pre:1 chorus:1 bridge:1 solo:1 outro:1') }),
      T('strings', 'Strings', 'harmony', 'String Ensemble', { alt: 'pad', on: false, play: 'pad', plays: ['pad'], fx: 'Ballad Hall', vol: 0.4, in: IN('intro:0 verse:0 pre:.5 chorus:1 bridge:1 solo:1 outro:1') }),
      T('lead', 'Lead Guitar 1', 'melody', 'Electric Guitar - Lead', { alt: 'lead', fx: 'Lead (TS + Delay)', vol: 0.68, pan: -0.2, lead: true, in: IN('intro:1 verse:.5 pre:0 chorus:.5 bridge:.5 solo:1 outro:1'),
        mel: { bends: true, vibrato: true, slides: true } }),
      // the second lead joins the solos and the outro: two guitars in harmony (thirds / sixths)
      T('lead2', 'Lead Guitar 2 (harmony)', 'horn2', 'Electric Guitar - Lead', { alt: 'lead', play: 'harmony', leadOf: 'lead', fx: 'Lead (TS + Delay)', vol: 0.56, pan: 0.25, in: IN('intro:0 verse:0 pre:0 chorus:0 bridge:0 solo:1 outro:1') })
    ],
    vocal: { gender: 'male', range: [50, 69], voices: 4, choir: ['harmony', 'harmony', 'oohs', 'harmony'], scoop: 0.2, melisma: 0.1, lift: 4, above: true,
      reg: { verse: 0.38, pre: 0.5, chorus: 0.62, bridge: 0.5, outro: 0.55 },
      cells: {
        verse: CE('0:2 2:2 4:4 8:2 10:2 12:4 | 2:2 4:2 6:2 8:4 12:4 | 0:4 4:2 6:2 8:2 10:6 | 2:2 4:4 8:2 10:2 12:2 14:2 | 0:2 2:2 4:2 6:6 12:4'),
        pre: CE('0:4 4:4 8:4 12:4 | 0:2 2:2 4:4 8:8'),
        chorus: CE('0:4 4:4 8:8 | 0:6 6:2 8:4 12:4 | 0:4 4:2 6:6 12:4 | 0:8 8:8 | 0:2 2:2 4:4 8:4 12:4'),
        bridge: CE('0:8 8:8 | 0:4 4:4 8:8')
      } },
    leadPlan: { intro: 'melody', outro: 'solo' },
    melody: { heroes: ['felder'], scales: { all: { major: 'Major Pentatonic', minor: 'Minor Pentatonic' }, solo: { major: 'Major Blues', minor: 'Natural Minor' }, always: true } },
    types: {
      country: { n: 'Country rocker — acoustic strum, crunchy answers, harmony chorus', w: 3,
        d: 'The acoustic guitar strums from the first bar, the electric guitar answers the singer with ringing open chords and little walk-ups, and the chorus opens into four-part harmonies. A short melodic solo, then the twin leads in the outro.' },
      ballad: { n: 'Harmony ballad — piano, strings, walking bass line', w: 2,
        d: 'Slow and warm: piano arpeggios and a picked 12-string, chords that walk down in the bass (I – V/7 – vi), a borrowed iv, strings from the chorus, the singer close and the harmonies soft.',
        set: { tempo: [64, 86, 74], minor: 0.08, key: { major: 'G', minor: 'E' }, keys: { major: ['G', 'D', 'C', 'E', 'A'], minor: ['E', 'A'] }, leadPlan: { intro: 'melody', solo: 'melody', outro: 'melody' },
          structures: {
            Short: 'Intro:4 Verse:8 Chorus:8 Solo:8 Chorus:8 Outro:4',
            Standard: 'Intro:4 Verse:8 Verse:8 Chorus:8 Verse:8 Chorus:8 Bridge:8 Chorus:8 Outro:4',
            Extended: 'Intro:8 Verse:8 Verse:8 Chorus:8 Verse:8 Chorus:8 Bridge:8 Solo:8 Chorus:8 Chorus:8 Outro:8' },
          vocal: { gender: 'male', range: [48, 67], voices: 4, choir: ['oohs', 'harmony', 'harmony', 'oohs'], scoop: 0.25, melisma: 0.2, lift: 4, above: true,
            reg: { verse: 0.34, chorus: 0.6, bridge: 0.5, outro: 0.45 },
            cells: { verse: CE('2:2 4:4 8:4 14:2 | 0:4 4:2 6:6 12:4 | 2:2 4:2 6:6 12:4 | 0:2 2:2 4:4 8:8'), chorus: CE('0:8 8:8 | 0:6 6:2 8:8 | 0:4 4:4 8:8'), bridge: CE('0:8 8:8 | 0:12 12:4') } } },
        tracks: {
          drums: { vol: 0.7, in: IN('intro:0 verse:.5'), pat: {
            verse: { kick: 'X.......X.......', snare: '....X.......X...', hhc: 'x.x.x.x.x.x.x.x.' },
            chorus: { kick: 'X.....x.X.......', snare: '....X.......X...', ride: 'x.x.x.x.x.x.x.x.' },
            solo: { kick: 'X.....x.X.......', snare: '....X.......X...', ride: 'x.x.x.x.x.x.x.x.' },
            fill: { snare: '........X...X.X.', tom1: '..........X.....', tom2: '..............X.', kick: 'X.......X.......' } } },
          bass: { in: IN('intro:0 verse:.5'), p: { style: { verse: '0:R:8 8:5:8', chorus: '0:R:6 6:R:2 8:R:6 14:A:2', solo: '0:R:6 6:R:2 8:5:4 12:R:2 14:A:2', bridge: '0:R:8 8:5:8' } } },
          piano: { on: true, vol: 0.58, fx: 'Ballad Hall' }, twelve: { on: true }, strings: { on: true },
          aguitar: { in: IN('intro:0 verse:.5 chorus:1 bridge:.5 solo:1 outro:.5') },
          rhythm: { play: 'arp', fx: 'Clean + Chorus', vol: 0.42, in: IN('intro:0 verse:0 chorus:1 bridge:.5 solo:1 outro:.5'), p: { arp: { chorus: '0.2.3.2.4.3.2.3.', solo: '0.2.3.2.4.3.2.3.' } } },
          lead: { in: IN('intro:1 verse:0 chorus:.5 bridge:.5 solo:1 outro:1') }, lead2: { in: IN('intro:0 verse:0 chorus:0 bridge:0 solo:.5 outro:.5') } } },
      epic: { n: 'Minor-key epic — 12-string intro, story verses, twin-lead outro', w: 2,
        d: 'A picked 12-string opens alone over a slow minor progression with Spanish colours; the band enters with a relaxed, slightly syncopated groove; the story unfolds over long verses; the song ends with a long outro where two lead guitars trade phrases and then play together in harmony.',
        set: { tempo: [68, 84, 74], minor: 0.92, key: { major: 'D', minor: 'B' }, keys: { major: ['D', 'G'], minor: ['B', 'E', 'A', 'D'] },
          leadPlan: { intro: 'melody', solo: 'solo', outro: 'solo' },
          structures: {
            Short: 'Intro:8 Verse:8 Chorus:8 Solo:8 Outro:4',
            Standard: 'Intro:8 Verse:8 Chorus:8 Verse:8 Chorus:8 Solo:16 Outro:4',
            Extended: 'Intro:8 Verse:8 Verse:8 Chorus:8 Verse:8 Chorus:8 Bridge:8 Solo:16 Outro Solo:16 Outro:4' } },
        tracks: {
          drums: { in: IN('intro:0 verse:1'), pat: {
            verse: { kick: 'X.......X.....x.', snare: '....X.......X...', hhc: 'x.x.x.x.x.x.x.x.' },
            chorus: { kick: 'X.....x.X.....x.', snare: '....X.......X...', hho: 'x...x...x...x...', hhc: '..x...x...x...x.' },
            solo: { kick: 'X.....x.X.....x.', snare: '....X.......X...', ride: 'X.x.X.x.X.x.X.x.' },
            fill: { snare: '........X.X.X.X.', tom1: '............X...', tom2: '..............XX', kick: 'X.......X.......' } } },
          bass: { in: IN('intro:0'), p: { style: { verse: '0:R:4 6:R:2 8:5:4 14:R:2', chorus: '0:R:4 6:R:2 8:5:2 10:R:2 12:8:2 14:5:2', solo: '0:R:4 6:R:2 8:5:2 10:R:2 12:8:2 14:5:2' } } },
          twelve: { on: true, vol: 0.56, in: IN('intro:1 verse:1 chorus:1 bridge:1 solo:.5 outro:1') },
          aguitar: { in: IN('intro:0 verse:.5 chorus:1 bridge:1 solo:1 outro:1') },
          rhythm: { in: IN('intro:0 verse:.5 chorus:1 bridge:.5 solo:1 outro:1') }, organ: { on: true },
          lead: { in: IN('intro:.5 verse:.5 chorus:.5 bridge:.5 solo:1 outro:1') }, lead2: { in: IN('intro:0 verse:0 chorus:0 bridge:0 solo:1 outro:1') } } }
    }
  });

  /* =============================================================== JOURNEY == */
  /* What the band is known for: arena rock — a piano or synth opens, the band builds through verse and pre-chorus
   * to a soaring chorus; a very high, precise, soaring tenor with impeccable harmonies; the lead guitar has an
   * overdriven singing tone, melodic themes and fast bursts. Anthems, piano power ballads and driving rockers. */
  band('Journey', {
    band: 'journey',
    desc: '80s arena rock: piano or synth opens, the band builds through the verse and the pre-chorus into a soaring chorus; a very high, clean tenor with tight harmonies; an overdriven lead guitar that sings themes and bursts into fast runs. Anthems, piano power ballads and driving rockers.',
    tempo: [112, 140, 124], swing: 0, grid: 8, key: { major: 'E', minor: 'E' }, mode: 'major',
    keys: { major: ['E', 'A', 'D', 'B', 'G'], minor: ['E', 'B', 'F#', 'C#'] }, minor: 0.15,   // the user's Journey tabs: 12 % minor
    structures: {
      Short: 'Intro:4 Verse:8 Pre-Chorus:4 Chorus:8 Solo:8 Chorus:8 Outro:4',
      Standard: 'Intro:8 Verse:8 Pre-Chorus:4 Chorus:8 Verse:8 Pre-Chorus:4 Chorus:8 Solo:8 Chorus:8 Chorus:8 Outro:4',
      Extended: 'Intro:8 Verse:8 Verse:8 Pre-Chorus:8 Chorus:8 Verse:8 Pre-Chorus:8 Chorus:8 Bridge:8 Solo:16 Chorus:8 Chorus:8 Outro:8'
    },
    progs: [
      P('I–V–vi–IV', 'major', 'verse chorus', 'I V vi IV', 'anthem rocker'), P('I–V/VII–vi–IV', 'major', 'verse intro', 'I V/VII vi IV', 'anthem ballad'),
      P('I–IV/I–I–IV/I (pedal)', 'major', 'verse intro', 'I IV/I I IV/I', 'anthem rocker'), P('vi–IV–I–V', 'major', 'verse', 'vi IV I V', 'anthem'),
      P('I–iii–IV–V', 'major', 'verse', 'I iii IV V', 'anthem ballad'), P('I–bVII–IV–I', 'major', 'verse solo', 'I bVII IV I', 'rocker'),
      P('Pre: IV–V–IV–V', 'major', 'pre', 'IV V IV V', 'anthem rocker'), P('Pre: ii–iii–IV–V', 'major', 'pre', 'ii iii IV V', 'anthem ballad'),
      P('Pre: vi–V–IV–IVsus2', 'major', 'pre', 'vi V IV IVsus2', 'anthem ballad'),
      P('Chorus: I–V–vi–IV', 'major', 'chorus', 'I V vi IV', 'anthem ballad'), P('Chorus: IV–I/III–ii–V', 'major', 'chorus', 'IV I/III ii V', 'anthem ballad'),
      P('Chorus: I–IV–vi–V', 'major', 'chorus solo', 'I IV vi V', 'anthem rocker'), P('Chorus: IV–V–iii–vi', 'major', 'chorus', 'IV V iii vi', 'anthem ballad'),
      P('Chorus: bVI–bVII–I–I', 'major', 'chorus bridge', 'bVI bVII I I', 'anthem rocker'),
      P('Bridge: vi–IV–ii–V', 'major', 'bridge', 'vi IV ii V'), P('Bridge: iii–vi–IV–V', 'major', 'bridge', 'iii vi IV V'),
      P('Minor i–bVI–bIII–bVII', 'minor', 'verse chorus solo', 'i bVI bIII bVII'), P('Minor i–bVII–bVI–bVII', 'minor', 'verse intro', 'i bVII bVI bVII'),
      P('Minor pre: iv–iv–bVI–bVII', 'minor', 'pre', 'iv iv bVI bVII'), P('Minor chorus: bIII–bVII–bVI–bVII', 'minor', 'chorus', 'bIII bVII bVI bVII'),
      P('Minor chorus: bVI–bVII–i–i', 'minor', 'chorus bridge', 'bVI bVII i i')
    ],
    tracks: [
      T('drums', 'Drums', 'drums', 'Acoustic Kit', { kit: 'set', vol: 0.86, pat: {
        intro: { kick: 'X.......X.......', snare: '....X.......X...', hhc: 'x.x.x.x.x.x.x.x.' },
        verse: { kick: 'X.......X.x.....X.....x.X.x.....', snare: '....X.......X.......X.......X...', hhc: 'X.x.X.x.X.x.X.x.X.x.X.x.X.x.X.x.' },
        pre: { kick: 'X...X...X...X...', snare: '....X.......X...', hho: 'x.x.x.x.x.x.x.x.' },
        chorus: { kick: 'X.....x.X.x.....', snare: '....X.......X...', hho: 'X...X...X...X...', hhc: '..x...x...x...x.' },
        solo: { kick: 'X.....x.X.x.....', snare: '....X.......X...', ride: 'X.x.X.x.X.x.X.x.' },
        bridge: { kick: 'X.......X.......', snare: '........X.......', ride: 'x...x...x...x...' },
        fill: { snare: '........X.X.X.XX', tom1: '............X...', tom2: '..............XX', kick: 'X.......X.......' } } }),
      T('bass', 'Bass', 'bass', 'Electric Bass - Pick', { play: 'style', plays: ['style', '8ths', 'roots'], fx: 'Dry', vol: 0.84, p: { style: {
        intro: '0:R:8 8:R:8', verse: '0:R:2 2:R:2 4:R:2 6:R:2 8:R:2 10:R:2 12:R:2 14:R:2', pre: '0:R:2 2:R:2 4:R:2 6:R:2 8:R:2 10:R:2 12:R:2 14:A:2',
        chorus: '0:R:2 2:R:2 4:R:2 6:R:2 8:R:2 10:R:2 12:5:2 14:A:2', solo: '0:R:2 2:R:2 4:8:2 6:R:2 8:R:2 10:R:2 12:5:2 14:A:2', bridge: '0:R:8 8:R:8' } } }),
      T('piano', 'Piano', 'harmony', 'Grand Piano', { alt: 'keys', play: 'mix', plays: ['mix', 'chords', 'arp'], fx: 'Room', vol: 0.52, pan: 0.15, in: IN('intro:1 verse:1 pre:1 chorus:.5 bridge:1 solo:.5 outro:1'),
        mix: { intro: 'arp', verse: 'chords', pre: 'chords', chorus: 'chords', bridge: 'arp', solo: 'chords', outro: 'arp' },
        p: { arp: { intro: '0.2.1.3.2.3.1.2.', bridge: '0.1.2.3.2.1.2.3.', outro: '0.2.1.3.2.3.1.2.' },
             chords: { verse: '0:2 2:2 4:2 6:2 8:2 10:2 12:2 14:2', pre: '0:4 4:4 8:4 12:2 14:2', chorus: '0:4 4:2 6:2 8:4 12:4', solo: '0:4 4:4 8:4 12:4' } } }),
      T('keys', 'Synth Pad', 'harmony', 'Synthesizer - Analog Pad', { alt: 'pad', play: 'pad', plays: ['pad', 'chords'], fx: 'Synth Wide', vol: 0.36, in: IN('intro:.5 verse:0 pre:1 chorus:1 bridge:1 solo:1 outro:1') }),
      T('rhythm', 'Rhythm Guitar', 'strum', 'Electric Guitar - Clean', { alt: 'guitar', play: 'bandriff', plays: ['bandriff', 'power', 'arpriff', 'stabs', 'sus4'], fx: 'Crunch (TS-808 + Plexi)', vol: 0.58, pan: -0.4, in: IN('intro:.5'),
        riffs: {
          intro: ['0:0=0.7.12.14:4r 4:0=0.7.12.14:2 6:0=0.7.12.14:2 8:0=0.7.12:4r 12:0=0.7.12:2 14:0=0.7.12:2'],
          verse: ['0:c:2p 2:c:2p 4:c:2p 6:c:2p 8:c:2p 10:c:2p 12:c:2p 14:C:2a', '0:C:2a 2:0:2p 4:0:2p 6:7:2p 8:C:2a 10:0:2p 12:5:2 14:7:2',
                  '0:C:6a 6:C:2 8:0:2p 10:0:2p 12:C:4a'],
          pre: ['0:C:2a 2:C:2 4:C:2 6:C:2 8:C:2a 10:C:2 12:C:2 14:C:2', '0:C:4a 4:C:4 8:C:4a 12:C:4'],
          chorus: ['0:C:6a 6:C:2 8:C:4 12:C:4', '0:0=0.7.12.14:6r 6:0=0.7.12:2 8:C:6a 14:C:2', '0:C:4a 4:C:2 6:C:2 8:C:4a 12:C:2 14:C:2'],
          bridge: ['0:C:16r', '0:0=0.7.12.14:8r 8:0=0.7.12:8r'],
          solo: ['0:C:4a 4:C:2 6:C:2 8:C:4a 12:C:2 14:C:2']
        } }),
      T('hook', 'Synth Hook', 'horns', 'Synthesizer - Warm Poly', { alt: 'lead', on: false, play: 'riffs', fx: 'Synth Wide', vol: 0.46, pan: 0.3, in: IN('intro:1 verse:0 pre:0 chorus:.5 bridge:0 solo:0 outro:1') }),
      T('lead', 'Lead Guitar', 'melody', 'Electric Guitar - Lead', { alt: 'lead', fx: 'Lead (TS + Delay)', vol: 0.72, pan: 0.15, lead: true, in: IN('intro:.5 verse:0 pre:0 chorus:.5 bridge:.5 solo:1 outro:1'),
        mel: { bends: true, vibrato: true, slides: true, harmonics: true, fast: true } })
    ],
    vocal: { gender: 'male', range: [57, 76], voices: 3, choir: ['harmony', 'harmony', 'oohs'], scoop: 0.12, melisma: 0.18, lift: 6, above: true,
      reg: { verse: 0.4, pre: 0.56, chorus: 0.74, bridge: 0.6, outro: 0.66 },
      cells: {
        verse: CE('0:2 2:2 4:2 6:2 8:4 12:4 | 2:2 4:2 6:4 10:2 12:4 | 0:2 2:2 4:2 6:2 8:2 10:2 12:4 | 4:2 6:2 8:4 12:2 14:2'),
        pre: CE('0:4 4:4 8:4 12:4 | 0:2 2:2 4:4 8:2 10:2 12:4 | 0:6 6:2 8:8'),
        chorus: CE('0:6 6:2 8:8 | 0:4 4:4 8:6 14:2 | 0:2 2:4 6:2 8:8 | 0:8 8:4 12:4 | 0:4 4:2 6:10'),
        bridge: CE('0:8 8:8 | 0:12 12:4')
      } },
    leadPlan: { intro: 'melody', outro: 'solo' },
    melody: { heroes: ['schon'], scales: { all: { major: 'Major Pentatonic', minor: 'Minor Pentatonic' }, solo: { major: 'Major', minor: 'Natural Minor' }, always: true } },
    types: {
      anthem: { n: 'Arena anthem — piano opening, build-up, soaring chorus', w: 3,
        d: 'Piano arpeggios open; 8th-note piano and muted guitar drive the verse; the pre-chorus climbs with the synth pad; the chorus opens wide with the high tenor and the harmonies. The solo states a melody and then flies.' },
      ballad: { n: 'Piano power ballad — voice and piano, band from the chorus', w: 2,
        d: 'Piano and voice alone first; bass and drums enter in the second verse; distorted guitars and strings only in the chorus; a long, singing guitar solo before the last chorus.',
        set: { tempo: [62, 84, 72], minor: 0.1, key: { major: 'E', minor: 'C#' }, keys: { major: ['E', 'A', 'D', 'B', 'G'], minor: ['C#', 'F#'] }, leadPlan: { intro: 'rest', solo: 'solo', outro: 'melody' },
          structures: {
            Short: 'Intro:4 Verse:8 Chorus:8 Solo:8 Chorus:8 Outro:4',
            Standard: 'Intro:4 Verse:8 Verse:8 Chorus:8 Verse:8 Chorus:8 Solo:8 Chorus:8 Outro:4',
            Extended: 'Intro:4 Verse:8 Verse:8 Pre-Chorus:4 Chorus:8 Verse:8 Pre-Chorus:4 Chorus:8 Bridge:8 Solo:16 Chorus:8 Chorus:8 Outro:4' },
          vocal: { gender: 'male', range: [55, 75], voices: 3, choir: ['oohs', 'harmony', 'harmony'], scoop: 0.15, melisma: 0.25, lift: 6, above: true,
            reg: { verse: 0.34, pre: 0.5, chorus: 0.72, bridge: 0.58, outro: 0.55 },
            cells: { verse: CE('2:2 4:4 8:4 12:4 | 0:4 4:2 6:6 12:4 | 2:2 4:2 6:2 8:8 | 0:2 2:2 4:4 8:4 12:4'), pre: CE('0:4 4:4 8:8 | 0:6 6:2 8:8'), chorus: CE('0:8 8:8 | 0:6 6:2 8:8 | 0:4 4:4 8:8 | 0:4 4:2 6:10'), bridge: CE('0:12 12:4') } } },
        tracks: {
          drums: { vol: 0.76, in: IN('intro:0 verse:.5'), pat: {
            verse: { kick: 'X.......X.x.....', snare: '....X.......X...', hhc: 'x.x.x.x.x.x.x.x.' },
            pre: { kick: 'X.......X.......', snare: '....X.......X...', ride: 'x.x.x.x.x.x.x.x.' },
            chorus: { kick: 'X.....x.X.x.....', snare: '....X.......X...', ride: 'x.x.x.x.x.x.x.x.' },
            solo: { kick: 'X.....x.X.x...x.', snare: '....X.......X...', ride: 'X.x.X.x.X.x.X.x.' },
            fill: { snare: '........X...X.XX', tom1: '..........XX....', tom2: '..............XX', kick: 'X.......X.......' } } },
          bass: { in: IN('intro:0 verse:.5'), p: { style: { verse: '0:R:8 8:R:4 12:5:4', pre: '0:R:8 8:R:8', chorus: '0:R:6 6:R:2 8:R:6 14:A:2', solo: '0:R:6 6:R:2 8:R:4 12:5:2 14:A:2', bridge: '0:R:8 8:5:8' } } },
          piano: { vol: 0.62, fx: 'Ballad Hall', in: IN('intro:1 verse:1 pre:1 chorus:1 bridge:1 solo:1 outro:1'),
            mix: { intro: 'arp', verse: 'arp', pre: 'chords', chorus: 'chords', bridge: 'arp', solo: 'chords', outro: 'arp' },
            p: { arp: { intro: '0.1.2.3.2.1.2.3.', verse: '0.2.1.3.2.3.1.2.', bridge: '0.1.2.3.2.1.2.3.', outro: '0.1.2.3.2.1.2.3.' }, chords: { pre: '0:4 4:4 8:4 12:4', chorus: '0:4 4:4 8:4 12:2 14:2', solo: '0:4 4:4 8:4 12:4' } } },
          keys: { inst: 'String Ensemble', fx: 'Ballad Hall', in: IN('intro:0 verse:0 pre:.5 chorus:1 bridge:1 solo:1 outro:1') },
          rhythm: { vol: 0.54, in: IN('intro:0 verse:0 pre:.5 chorus:1 bridge:.5 solo:1 outro:.5'), riffs: {
            pre: ['0:C:8a 8:C:8'], chorus: ['0:C:8a 8:C:8', '0:C:8a 8:C:6 14:C:2', '0:0=0.7.12.14:8r 8:C:8a'], solo: ['0:C:8a 8:C:6 14:C:2'], bridge: ['0:C:16r'] } },
          lead: { in: IN('intro:0 verse:0 pre:0 chorus:.5 bridge:.5 solo:1 outro:1') } } },
      rocker: { n: 'Driving rocker — synth riff, 8th-note bass, shouted hooks', w: 2,
        d: 'Faster: a synth riff opens and returns in the chorus, bass and muted guitar pound 8th notes, the piano steps back, the guitar trades fills with the singer.',
        set: { tempo: [132, 152, 140], minor: 0.35, leadPlan: { intro: 'riff', verse: 'fills', outro: 'solo' } },
        tracks: {
          piano: { in: IN('intro:0 verse:.5 pre:1 chorus:.5 bridge:1 solo:0 outro:0') }, hook: { on: true },
          bass: { p: { style: { intro: '0:R:2 2:R:2 4:R:2 6:R:2 8:R:2 10:R:2 12:R:2 14:R:2', verse: '0:R:2 2:R:2 4:8:2 6:R:2 8:R:2 10:R:2 12:8:2 14:R:2', chorus: '0:R:2 2:R:2 4:8:2 6:R:2 8:R:2 10:R:2 12:5:2 14:A:2', solo: '0:R:2 2:R:2 4:8:2 6:R:2 8:R:2 10:R:2 12:5:2 14:A:2' } } },
          rhythm: { in: IN('intro:1'), riffs: {
            verse: ['0:c:2p 2:c:2p 4:c:2p 6:c:2p 8:c:2p 10:c:2p 12:C:2a 14:C:2a', '0:C:3a 3:C:1. 4:c:2p 6:c:2p 8:C:3a 11:C:1. 12:c:2p 14:C:2a'],
            chorus: ['0:C:4a 4:C:2 6:C:2 8:C:4a 12:C:2 14:C:2', '0:C:3a 3:C:3 6:C:2 8:C:3a 11:C:3 14:C:2'] } } } }
    }
  });

  /* ================================================================= AC/DC == */
  /* What the band is known for: the rhythm guitar favours open chords and power chords where the open strings
   * ring, played with space (space is the friend of the rhythm part); boogie-blues riffing; riffs that mix single
   * notes and chords; offbeat chord hits played with downstrokes; low-gain amps played loud; a metronome-like
   * backbeat; a lead guitar that blends Chuck Berry riffing with bluesy, high-voltage solos; a gravelly, screaming
   * voice and gang shouts. */
  band('AC/DC', {
    band: 'acdc',
    desc: 'Pure hard rock: open chords and power chords hit hard with lots of space, a second guitar that adds single-note boogie licks, bass locked to the kick on straight 8ths, a dead-steady backbeat with open hi-hat, a high raspy shouted voice and gang-shout choruses, and blues-scale solos with wide vibrato and fast repeated licks. Stop-start rockers, boogie shuffles and slow grinding anthems.',
    tempo: [116, 136, 126], swing: 0, grid: 8, key: { major: 'A', minor: 'E' }, mode: 'major',
    keys: { major: ['A', 'E', 'G', 'D', 'B'], minor: ['E', 'A', 'B'] }, minor: 0.15,   // the user's AC/DC tabs (139): mostly major / Mixolydian
    structures: {
      Short: 'Intro:4 Verse:8 Chorus:8 Solo:8 Chorus:8 Outro:4',
      Standard: 'Intro:8 Verse:8 Chorus:8 Verse:8 Chorus:8 Solo:16 Chorus:8 Chorus:8 Outro:4',
      Extended: 'Intro:8 Verse:8 Pre-Chorus:4 Chorus:8 Theme:4 Verse:8 Pre-Chorus:4 Chorus:8 Break:8 Solo:16 Chorus:8 Chorus:8 Outro:8'
    },
    progs: [
      P('I–IV/I–I–IV/I (pedal)', 'major', 'verse intro', 'I IV/I I IV/I', 'stomp heavy'), P('I·IV–I·IV–I·IV–I·V', 'major', 'verse intro', 'I-IV I-IV I-IV I-V', 'stomp'),
      P('I–bVII·IV–I–I', 'major', 'verse', 'I bVII-IV I I', 'stomp heavy'), P('I–bIII·IV–I–I', 'major', 'verse solo', 'I bIII-IV I I', 'stomp'),
      P('I–I–bVII–IV', 'major', 'verse', 'I I bVII IV', 'stomp heavy'), P('I–I–IV–I', 'major', 'verse solo', 'I I IV I', 'stomp boogie'),
      P('Pre: V–V–IV–IV', 'major', 'pre', 'V V IV IV', 'stomp boogie'), P('Pre: bVI–bVI–bVII–bVII', 'major', 'pre', 'bVI bVI bVII bVII', 'stomp heavy'),
      P('Chorus: IV–I–IV–I', 'major', 'chorus', 'IV I IV I', 'stomp heavy'), P('Chorus: I·IV–I·IV–V–V', 'major', 'chorus', 'I-IV I-IV V V', 'stomp'),
      P('Chorus: bVII·IV–I–bVII·IV–I', 'major', 'chorus', 'bVII-IV I bVII-IV I', 'stomp heavy'), P('Chorus: IV–V–I–I', 'major', 'chorus solo', 'IV V I I', 'stomp boogie'),
      P('Break: V–IV–V–IV', 'major', 'bridge', 'V IV V IV', 'stomp heavy'), P('Break: I–I–I–I', 'major', 'bridge', 'I I I I', 'stomp boogie'),
      P('Boogie I–I–IV–I', 'major', 'verse solo', 'I I IV I', 'boogie'), P('Boogie IV–IV–I–I', 'major', 'verse chorus', 'IV IV I I', 'boogie'),
      P('Boogie V–IV–I–V', 'major', 'chorus solo', 'V IV I V', 'boogie'),
      P('Minor i–i–bVII–IV', 'minor', 'verse intro', 'i i bVII IV', 'heavy stomp'), P('Minor i–bVII–bVI–bVII', 'minor', 'verse solo', 'i bVII bVI bVII', 'heavy'),
      P('Minor chorus: bVI–bVII–i–i', 'minor', 'chorus', 'bVI bVII i i', 'heavy stomp'), P('Minor chorus: bIII–IV–i–i', 'minor', 'chorus', 'bIII IV i i', 'heavy')
    ],
    tracks: [
      T('drums', 'Drums', 'drums', 'Acoustic Kit', { kit: 'set', vol: 0.88, pat: {
        intro: { kick: 'X.......X.......', snare: '....X.......X...', hho: 'x...x...x...x...' },
        verse: { kick: 'X.......X.......', snare: '....X.......X...', hhc: 'X.x.X.x.X.x.X.x.' },
        pre: { kick: 'X...X...X...X...', snare: '....X.......X...', hho: 'x.x.x.x.x.x.x.x.' },
        chorus: { kick: 'X.......X.x.....', snare: '....X.......X...', hho: 'X.x.X.x.X.x.X.x.' },
        solo: { kick: 'X.......X.x.....', snare: '....X.......X...', hho: 'X.x.X.x.X.x.X.x.' },
        bridge: { kick: 'X.......X.......', snare: '................', hhc: 'x.x.x.x.x.x.x.x.' },
        fill: { snare: '............X.X.', kick: 'X.......X.......' } } }),
      T('bass', 'Bass', 'bass', 'Electric Bass - Pick', { play: 'style', plays: ['style', '8ths', 'roots'], fx: 'Dry', vol: 0.86, in: IN('intro:0'),
        // AC/DC: the bass drives 8ths; it moves with fifths, octaves and approach notes into the next chord (no scale walks)
        motion: 0.75, motionFigures: { fifths: 3, approach: 3, octaves: 2 },
        p: { style: {
        intro: '0:R:2 2:R:2 4:R:2 6:R:2 8:R:2 10:R:2 12:R:2 14:R:2', verse: '0:R:2 2:R:2 4:R:2 6:R:2 8:R:2 10:R:2 12:R:2 14:R:2', pre: '0:R:2 2:R:2 4:R:2 6:R:2 8:R:2 10:R:2 12:R:2 14:R:2',
        chorus: '0:R:2 2:R:2 4:R:2 6:R:2 8:R:2 10:R:2 12:R:2 14:R:2', solo: '0:R:2 2:R:2 4:R:2 6:R:2 8:R:2 10:R:2 12:R:2 14:R:2', bridge: '0:R:2 2:R:2 4:R:2 6:R:2 8:R:2 10:R:2 12:R:2 14:R:2' } } }),
      // the rhythm guitar (left): open chords and power chords with space, offbeat hits, all downstrokes
      T('rhythm', 'Rhythm Guitar (left)', 'strum', 'Electric Guitar - Clean', { alt: 'guitar', play: 'bandriff', plays: ['bandriff', 'stabs', 'bassriff', 'power', 'berry'], fx: 'Crunch (TS-808 + Plexi)', vol: 0.62, pan: -0.55,
        riffs: {
          intro: ['0:O:2a 2:O:1. 6:O:2a 8:O:2a 10:O:1. 14:O:2a', '0:C:3a 3:C:1. 6:C:2a 12:C:2a 14:C:2'],
          verse: ['0:O:2a 2:O:1. 6:O:2a 10:O:2 14:O:2a', '0:C:2a 4:C:2. 6:C:2a 12:C+5:2a 14:C+7:2a', '0:O:3a 3:O:1. 8:O:3a 11:O:1. 14:O:2',
                  '0:C:2a 2:3:1 3:4:1h 4:0:2 6:C:2a 10:10:2 12:0:2 14:C:2a'],
          pre: ['0:C:2a 2:C:2 4:C:2 6:C:2 8:C:2a 10:C:2 12:C:2 14:C:2', '0:O:4a 6:O:2a 8:O:4a 14:O:2'],
          chorus: ['0:O:4a 6:O:2a 8:O:6a 14:O:2', '0:C:6a 6:C:2a 8:C:4a 12:C:4r', '0:O:2a 2:O:2 4:O:2. 8:O:2a 10:O:2 12:O:2. 14:O:2'],
          bridge: ['0:C:2p 2:C:2p 4:C:2p 6:C:2p 8:C:2p 10:C:2p 12:C:2p 14:C:2p', '0:O:16r'],
          solo: ['0:C:2a 2:C:2 4:C:2 6:C:2 8:C:2a 10:C:2 12:C:2 14:C:2', '0:O:4a 6:O:2a 8:O:6a 14:O:2']
        } }),
      // the second guitar (right): boogie licks (root–5th–6th–b7), single-note riffs with the b3–3 hammer-on
      T('rhythm2', 'Rhythm Guitar (right)', 'strum', 'Electric Guitar - Clean', { alt: 'guitar', play: 'bandriff', plays: ['bandriff', 'berry', 'stabs', 'bassriff'], fx: 'Crunch (TS-808 + Plexi)', vol: 0.58, pan: 0.55, in: IN('intro:1 verse:1 pre:1 chorus:1 bridge:.5 solo:0 outro:1'),
        riffs: {
          intro: ['0:0:2a 2:0:1 3:3:1 4:4:2h 6:0:2 8:7:2a 10:0:2 12:10:2 14:7:2', '0:0=0.7:2p 2:0=0.7:2p 4:0=0.9:2p 6:0=0.7:2p 8:0=0.7:2p 10:0=0.7:2p 12:0=0.9:2p 14:0=0.10:2p'],
          verse: ['0:0=0.7:2p 2:0=0.7:2p 4:0=0.9:2p 6:0=0.7:2p 8:0=0.7:2p 10:0=0.7:2p 12:0=0.9:2p 14:0=0.10:2p', '0:0:2a 2:12:1 3:10:1 4:7:2 6:0:2 8:0:2a 10:3:1 11:4:1h 12:0:2 14:C:2a',
                  '0:O:2a 2:O:1. 6:O:2a 8:7:1 9:10:1h 10:12:2 12:O:4a'],
          chorus: ['0:O:4a 6:O:2a 8:O:6a 14:O:2', '0:C:6a 6:C:2a 8:C:4a 12:C:4r'],
          bridge: ['0:0=0.7:2p 2:0=0.7:2p 4:0=0.9:2p 6:0=0.7:2p 8:0=0.7:2p 10:0=0.7:2p 12:0=0.9:2p 14:0=0.7:2p']
        } }),
      T('lead', 'Lead Guitar', 'melody', 'Electric Guitar - Lead', { alt: 'lead', fx: 'Blues Overdrive (BD-2)', vol: 0.72, pan: 0.1, lead: true, in: IN('intro:0 verse:.25 pre:0 chorus:.25 bridge:.5 solo:1 outro:1'),
        mel: { bends: true, vibrato: true, triplets: true, fast: true } })
    ],
    vocal: { gender: 'male', range: [56, 74], voices: 3, choir: ['hook', 'hook', 'hook'], scoop: 0.3, melisma: 0.05, lift: 5, blue: true,
      reg: { verse: 0.5, pre: 0.6, chorus: 0.72, bridge: 0.6, outro: 0.65 },
      cells: {
        verse: CE('0:2 2:2 4:4 | 2:2 4:2 6:2 8:4 | 0:2 2:2 4:2 6:2 8:2 10:4 | 8:2 10:2 12:4 | 4:2 6:2 8:2 10:2 12:4'),
        pre: CE('0:4 4:4 8:4 12:4 | 0:2 2:2 4:4 8:8'),
        chorus: CE('0:4 4:4 | 0:2 2:2 4:4 8:4 | 0:4 4:2 6:2 8:8 | 8:4 12:4 | 0:6 6:2 8:4'),
        bridge: CE('0:8 8:8 | 0:4 4:4')
      } },
    leadPlan: { intro: 'rest', verse: 'fills', chorus: 'rest', outro: 'solo' },
    melody: { licks: 'blues', heroes: ['angus'], scales: { all: { major: 'Major Blues', minor: 'Blues' }, solo: { major: 'Blues', minor: 'Blues' }, always: true } },
    types: {
      stomp: { n: 'Stop-start rocker — chord hits with space, gang chorus', w: 3,
        d: 'One guitar starts alone with a riff of open-chord hits and silence; the second guitar, bass and drums slam in; the verse leaves holes for the voice; the chorus is a gang shout over big ringing chords; a long blues solo over a pounding 8th-note groove.' },
      boogie: { n: 'Boogie shuffle — rock and roll riffing, swung 8ths', w: 2,
        d: 'Swung and faster: the guitars play root–5th–6th boogie patterns, the bass walks the boogie, the solo quotes rock and roll double stops.',
        set: { tempo: [136, 160, 146], swing: 0.55 },
        tracks: {
          bass: { p: { style: { intro: '0:R:2 2:R:2 4:5:2 6:6:2 8:R:2 10:R:2 12:5:2 14:6:2', verse: '0:R:2 2:R:2 4:5:2 6:6:2 8:R:2 10:R:2 12:5:2 14:6:2', chorus: '0:R:2 2:R:2 4:5:2 6:6:2 8:b7:2 10:6:2 12:5:2 14:A:2', solo: '0:R:2 2:R:2 4:5:2 6:6:2 8:b7:2 10:6:2 12:5:2 14:3:2' } } },
          rhythm: { riffs: {
            verse: ['0:0=0.7:2a 2:0=0.7:2 4:0=0.9:2 6:0=0.7:2 8:0=0.7:2a 10:0=0.7:2 12:0=0.9:2 14:0=0.7:2', '0:O:2a 2:O:1. 6:O:2a 8:O:2a 10:O:1. 14:O:2a'],
            chorus: ['0:O:4a 6:O:2a 8:O:6a 14:O:2', '0:0=0.7:2a 2:0=0.7:2 4:0=0.9:2 6:0=0.10:2 8:0=0.9:2a 10:0=0.7:2 12:0=0.9:2 14:0=0.7:2'] } },
          drums: { pat: {
            verse: { kick: 'X.......X.......', snare: '....X.......X...', hhc: 'X.x.X.x.X.x.X.x.' },
            chorus: { kick: 'X.......X.......', snare: '....X.......X...', ride: 'X.x.X.x.X.x.X.x.' },
            solo: { kick: 'X.......X.......', snare: '....X.......X...', ride: 'X.x.X.x.X.x.X.x.' } } } } },
      heavy: { n: 'Grinding anthem — slow, heavy, tolling intro', w: 2,
        d: 'Slow and heavy: one guitar rings a lonely riff while the toms build; the band lands on a crushing half-speed groove; the chorus is a shouted chant; the solo is slower and nastier, with long bends.',
        set: { tempo: [88, 106, 96], minor: 0.45, leadPlan: { intro: 'rest', verse: 'fills', chorus: 'rest', solo: 'solo', outro: 'solo' } },
        tracks: {
          drums: { in: IN('intro:.5'), pat: {
            intro: { kick: 'X...............', tom2: '........X.X.X.X.', hhc: 'x...x...x...x...' },
            verse: { kick: 'X.......X.x.....', snare: '....X.......X...', hhc: 'X.x.X.x.X.x.X.x.' },
            chorus: { kick: 'X.x.....X.x.....', snare: '....X.......X...', hho: 'X...X...X...X...' } } },
          rhythm: { riffs: {
            intro: ['0:O:6r 8:O:2a 10:O:2. 12:O:4r', '0:C:8r 8:C+2:4a 12:C:4r'],
            verse: ['0:O:6a 8:O:2a 10:O:2. 14:O:2a', '0:C:4a 6:C:2. 8:C:4a 12:C+2:2a 14:C:2'],
            chorus: ['0:O:8a 8:O:8r', '0:C:6a 6:C:2a 8:C:8r'] } },
          rhythm2: { in: IN('intro:0 verse:.5 pre:1 chorus:1 bridge:.5 solo:0 outro:1') } } }
    }
  });

  /* =========================================================== DEF LEPPARD == */
  /* What the band is known for: polished melodic hard rock produced like pop — huge backing vocals recorded many
   * times and treated as an instrument; two guitars with ringing open strings and add9 / sus colours; palm-muted
   * 8ths that open into big chords; a tight, simple, almost machine-like backbeat; melodic, harmonised solos. */
  band('Def Leppard', {
    band: 'defleppard',
    desc: 'Polished 80s melodic hard rock: two guitars with ringing open-string chords and add9 colours, palm-muted 8ths that open into big sustained chords, huge stacked backing vocals used as an instrument, a tight almost machine-like backbeat with hand claps, a subtle synth pad and melodic harmonised solos. Stadium rockers, pop-metal stomps and power ballads.',
    tempo: [104, 132, 116], swing: 0, grid: 8, key: { major: 'E', minor: 'E' }, mode: 'major',
    keys: { major: ['E', 'D', 'A', 'G', 'C'], minor: ['E', 'A', 'B', 'D'] }, minor: 0.3,   // the user's Def Leppard tabs: 35 % minor
    structures: {
      Short: 'Intro:4 Verse:8 Pre-Chorus:4 Chorus:8 Solo:8 Chorus:8 Outro:4',
      Standard: 'Intro:8 Verse:8 Pre-Chorus:8 Chorus:8 Verse:8 Pre-Chorus:8 Chorus:8 Solo:8 Chorus:8 Chorus:8 Outro:8',
      Extended: 'Intro:8 Verse:8 Pre-Chorus:8 Chorus:8 Verse:8 Pre-Chorus:8 Chorus:8 Bridge:8 Solo:8 Pre-Chorus:4 Chorus:8 Chorus:8 Outro:8'
    },
    progs: [
      P('I–bVII/I–IV/I–I (pedal)', 'major', 'verse intro', 'I bVII/I IV/I I', 'rocker stomp'), P('I–V–IV–IV', 'major', 'verse', 'I V IV IV', 'rocker ballad'),
      P('I–bVII–IV–I', 'major', 'verse solo', 'I bVII IV I', 'rocker stomp'), P('vi–IV–V–V', 'major', 'verse', 'vi IV V V', 'rocker ballad'),
      P('I–IVadd9–I–IVadd9', 'major', 'verse intro', 'I IVadd9 I IVadd9', 'rocker ballad'),
      P('Pre: ii–IV–V–V', 'major', 'pre', 'ii IV V V'), P('Pre: vi–IV–V–V', 'major', 'pre', 'vi IV V V'), P('Pre: IV–V–vi–V', 'major', 'pre', 'IV V vi V'),
      P('Chorus: I–V–IV–I', 'major', 'chorus', 'I V IV I', 'rocker stomp'), P('Chorus: IV–I–V–V', 'major', 'chorus', 'IV I V V', 'rocker ballad'),
      P('Chorus: I–IV–vi–V', 'major', 'chorus solo', 'I IV vi V', 'rocker ballad'), P('Chorus: bVI–bVII–I–I', 'major', 'chorus', 'bVI bVII I I', 'rocker stomp'),
      P('Chorus: I–V/VII–vi–IV', 'major', 'chorus', 'I V/VII vi IV', 'ballad rocker'),
      P('Bridge: vi–V–IV–V', 'major', 'bridge', 'vi V IV V'), P('Bridge: bVI–bIII–bVII–bVII', 'major', 'bridge', 'bVI bIII bVII bVII', 'rocker stomp'),
      P('Minor i–bVI–bVII–i', 'minor', 'verse solo intro', 'i bVI bVII i'), P('Minor i–i–bVII–bVI', 'minor', 'verse', 'i i bVII bVI'),
      P('Minor pre: bVI–bVII–bVI–bVII', 'minor', 'pre', 'bVI bVII bVI bVII'), P('Minor chorus: bVI–bVII–bIII–i', 'minor', 'chorus', 'bVI bVII bIII i'),
      P('Minor chorus: i–bVII–bVI–bVII', 'minor', 'chorus solo', 'i bVII bVI bVII')
    ],
    tracks: [
      T('drums', 'Drums', 'drums', 'Acoustic Kit', { kit: 'set', vol: 0.88, pat: {
        intro: { kick: 'X.......X.......', snare: '....X.......X...', hhc: 'x.x.x.x.x.x.x.x.' },
        verse: { kick: 'X.......X.......', snare: '....X.......X...', hhc: 'X.x.X.x.X.x.X.x.' },
        pre: { kick: 'X...X...X...X...', snare: '....X.......X...', hhc: 'x.x.x.x.x.x.x.x.' },
        chorus: { kick: 'X.......X.x.....', snare: '....X.......X...', hho: 'X...X...X...X...', clap: '....x.......x...' },
        solo: { kick: 'X.......X.x.....', snare: '....X.......X...', ride: 'X.x.X.x.X.x.X.x.' },
        bridge: { kick: 'X.......X.......', snare: '........X.......', hhc: 'x...x...x...x...' },
        fill: { snare: '........X.X.X.XX', tom1: '............X...', tom2: '..............X.', kick: 'X.......X.......' } } }),
      T('bass', 'Bass', 'bass', 'Electric Bass - Pick', { play: 'style', plays: ['style', '8ths', 'roots'], fx: 'Dry', vol: 0.84, p: { style: {
        intro: '0:R:8 8:R:8', verse: '0:R:2 2:R:2 4:R:2 6:R:2 8:R:2 10:R:2 12:R:2 14:R:2', pre: '0:R:4 4:R:4 8:R:4 12:R:2 14:A:2',
        chorus: '0:R:2 2:R:2 4:R:2 6:R:2 8:R:2 10:R:2 12:5:2 14:A:2', solo: '0:R:2 2:R:2 4:R:2 6:R:2 8:R:2 10:R:2 12:5:2 14:A:2', bridge: '0:R:8 8:R:8' } } }),
      T('rhythm', 'Rhythm Guitar (left)', 'strum', 'Electric Guitar - Clean', { alt: 'guitar', play: 'bandriff', plays: ['bandriff', 'power', 'pedal', 'arpriff', 'sus4'], fx: 'Rock Distortion (DS-1)', vol: 0.58, pan: -0.5,
        riffs: {
          intro: ['0:0=0.7.12.14:4r 4:0=0.7.12.14:2 6:0=0.7.12.14:2 8:0=0.7.12.16:8r', '0:C:6a 6:C:2 8:0=0.7.12.14:8r'],
          verse: ['0:c:2p 2:c:2p 4:c:2p 6:c:2p 8:c:2p 10:c:2p 12:0=0.7.12.14:4r', '0:0:2p 2:0:2p 4:0:2p 6:0:2p 8:0:2p 10:0:2p 12:C:2a 14:C:2',
                  '0:C:2a 2:c:2p 4:c:2p 6:c:2p 8:C:2a 10:c:2p 12:c:2p 14:c:2p'],
          pre: ['0:0=0.7.12.14:4r 4:0=0.7.12:4r 8:0=0.7.12.14:4r 12:0=0.7.12:2 14:0=0.7.12:2', '0:C:4a 4:C:4 8:C:4a 12:C:2 14:C:2'],
          chorus: ['0:C:6a 6:C:2 8:C:6a 14:C:2', '0:0=0.7.12.14:8r 8:C:6a 14:C:2', '0:C:4a 4:C:2 6:C:2 8:C:4a 12:C:2 14:C:2'],
          bridge: ['0:0=0.7.12.14:16r', '0:C:8r 8:0=0.7.12.14:8r'],
          solo: ['0:C:6a 6:C:2 8:C:6a 14:C:2']
        } }),
      // the second guitar (right) rings: open chords and sus moves that sustain over the muted part
      T('rhythm2', 'Rhythm Guitar (right)', 'strum', 'Electric Guitar - Clean', { alt: 'guitar', play: 'bandriff', plays: ['bandriff', 'arpriff', 'sus4', 'power'], fx: 'Crunch (TS-808 + Plexi)', vol: 0.5, pan: 0.5, in: IN('intro:.5 verse:.5 pre:1 chorus:1 bridge:.5 solo:0 outro:1'),
        riffs: {
          verse: ['0:O:16r', '0:O:8r 8:S:4 12:O:4r'],
          pre: ['0:O:4r 4:S:4 8:O:4r 12:S:2 14:O:2'],
          chorus: ['0:O:6a 6:O:2 8:O:6a 14:O:2', '0:O:8r 8:S:4 12:O:4'],
          bridge: ['0:O:16r']
        } }),
      T('keys', 'Synth Pad', 'harmony', 'Synthesizer - Analog Pad', { alt: 'pad', play: 'pad', plays: ['pad', 'chords'], fx: 'Synth Wide', vol: 0.3, in: IN('intro:.5 verse:0 pre:.5 chorus:1 bridge:1 solo:.5 outro:1') }),
      T('lead', 'Lead Guitar 1', 'melody', 'Electric Guitar - Lead', { alt: 'lead', fx: 'Lead (TS + Delay)', vol: 0.7, pan: -0.15, lead: true, in: IN('intro:.5 verse:0 pre:0 chorus:.5 bridge:.5 solo:1 outro:1'),
        mel: { bends: true, vibrato: true, slides: true, harmonics: true, fast: true } }),
      T('lead2', 'Lead Guitar 2 (harmony)', 'horn2', 'Electric Guitar - Lead', { alt: 'lead', play: 'harmony', leadOf: 'lead', fx: 'Lead (TS + Delay)', vol: 0.56, pan: 0.2, in: IN('intro:0 verse:0 pre:0 chorus:0 bridge:0 solo:1 outro:.5') })
    ],
    vocal: { gender: 'male', range: [55, 74], voices: 4, choir: ['harmony', 'hook', 'harmony', 'oohs'], scoop: 0.2, melisma: 0.12, lift: 6, above: true,
      reg: { verse: 0.4, pre: 0.55, chorus: 0.72, bridge: 0.55, outro: 0.65 },
      cells: {
        verse: CE('0:2 2:2 4:2 6:2 8:4 12:2 14:2 | 2:2 4:2 6:2 8:2 10:2 12:4 | 0:4 4:2 6:2 8:4 12:4 | 2:2 4:4 8:2 10:2 12:4'),
        pre: CE('0:4 4:4 8:4 12:4 | 0:2 2:2 4:4 8:2 10:2 12:4'),
        chorus: CE('0:4 4:4 8:4 12:4 | 0:2 2:2 4:4 8:8 | 0:6 6:2 8:8 | 4:4 8:4 12:4 | 0:4 4:2 6:2 8:8'),
        bridge: CE('0:8 8:8 | 0:4 4:4 8:8')
      } },
    leadPlan: { intro: 'melody', outro: 'solo' },
    melody: { heroes: ['collen'], scales: { all: { major: 'Major Pentatonic', minor: 'Minor Pentatonic' }, solo: { major: 'Major', minor: 'Natural Minor' }, always: true } },
    types: {
      rocker: { n: 'Stadium rocker — muted 8ths into ringing chords, stacked choruses', w: 3,
        d: 'Ringing add9 chords open; the verse is palm-muted 8ths with the second guitar sustaining above; the pre-chorus climbs; the chorus explodes with stacked harmonies and claps; the solo is two guitars in harmony.' },
      stomp: { n: 'Pop-metal stomp — slow heavy groove, claps, chant chorus', w: 2,
        d: 'Slower and heavier: a stomping kick-and-clap groove, short syncopated guitar stabs that leave space for the voice, and a chanted, call-and-answer chorus.',
        set: { tempo: [86, 102, 94] },
        tracks: {
          drums: { pat: {
            verse: { kick: 'X.......X.......', snare: '....X.......X...', clap: '....x.......x...', hhc: 'x...x...x...x...' },
            chorus: { kick: 'X.....x.X.......', snare: '....X.......X...', clap: '....x.......x...', hho: 'X...X...X...X...' } } },
          rhythm: { riffs: {
            verse: ['0:C:2a 4:C:1. 6:C:2a 12:c:2p 14:c:2p', '0:C:3a 3:C:1. 8:C:2a 10:c:2p 12:C:4r'],
            chorus: ['0:C:4a 6:C:2a 8:C:6r 14:C:2', '0:0=0.7.12.14:6r 6:C:2a 8:C:8r'] } } } },
      ballad: { n: 'Power ballad — clean arpeggios building to big chords', w: 2,
        d: 'Clean chorus-guitar arpeggios and a soft pad under a close voice; the drums enter in the second verse; distorted chords and the full choir in the chorus; a melodic, harmonised solo.',
        set: { tempo: [64, 84, 76], minor: 0.12, leadPlan: { intro: 'melody', solo: 'melody', outro: 'melody' },
          structures: {
            Short: 'Intro:4 Verse:8 Chorus:8 Solo:8 Chorus:8 Outro:4',
            Standard: 'Intro:4 Verse:8 Pre-Chorus:4 Chorus:8 Verse:8 Pre-Chorus:4 Chorus:8 Solo:8 Chorus:8 Outro:4',
            Extended: 'Intro:8 Verse:8 Pre-Chorus:4 Chorus:8 Verse:8 Pre-Chorus:4 Chorus:8 Bridge:8 Solo:8 Chorus:8 Chorus:8 Outro:8' } },
        tracks: {
          drums: { vol: 0.78, in: IN('intro:0 verse:.5'), pat: {
            verse: { kick: 'X.......X.x.....', snare: '....X.......X...', hhc: 'x.x.x.x.x.x.x.x.' },
            chorus: { kick: 'X.....x.X.x.....', snare: '....X.......X...', ride: 'x.x.x.x.x.x.x.x.' },
            solo: { kick: 'X.....x.X.x.....', snare: '....X.......X...', ride: 'X.x.X.x.X.x.X.x.' } } },
          bass: { in: IN('intro:0 verse:.5'), p: { style: { verse: '0:R:8 8:R:4 12:5:4', chorus: '0:R:6 6:R:2 8:R:6 14:A:2', solo: '0:R:6 6:R:2 8:R:4 12:5:2 14:A:2', bridge: '0:R:8 8:5:8' } } },
          rhythm: { play: 'arp', fx: 'Clean + Chorus', vol: 0.5, in: IN('intro:1 verse:1 pre:1 chorus:0 bridge:1 solo:0 outro:1'),
            p: { arp: { intro: '0.2.3.4.3.2.3.2.', verse: '0.2.3.2.4.3.2.3.', pre: '0.2.3.4.3.2.4.3.', bridge: '0.2.3.2.4.3.2.3.', outro: '0.2.3.4.3.2.3.2.' } } },
          rhythm2: { in: IN('intro:0 verse:0 pre:.5 chorus:1 bridge:.5 solo:1 outro:.5'), riffs: { chorus: ['0:C:8a 8:C:8', '0:O:8a 8:O:8r'], solo: ['0:C:8a 8:C:8'] } },
          keys: { in: IN('intro:1 verse:1 pre:1 chorus:1 bridge:1 solo:1 outro:1') } } }
    }
  });

  /* ========================================================== LED ZEPPELIN == */
  /* Library: 88 songs. 100 BPM typical (74–160), 34 % minor, 90 % in 4/4 (5 % in 12/8), E standard tuning, guitar in
   * 97 % of the songs, bass 75 %, drums 64 %, keyboards 32 % (organ, piano, mellotron strings), lead guitar: 9 notes a
   * bar, whole-tone bends (2153 of 2755 bends), triplets 16 %, legato 8 %; the lead plays in the gaps of the voice
   * (999 bars) more than under it (452); singer range 57–72, sings 55 % of the bars. Drums of the verse: the swung
   * kick doubles "X..x....X..x...." and "X.x...x.X.x...x."; solos over open hats in quarters. Rhythm guitar: chords
   * "O...O.O...O.O.O." and the riff that rests and pushes "O.............OO". Bass: root 8ths (49), a blues walking
   * line in the solos. Progressions of the verse: V–IV–V–IV (30), I–v (12); minor: i–i–i–iv (30), i–iv–i–i (29).
   * What the band is known for too: speed and power, unusual rhythms, terraced dynamics, a wailing high voice, the
   * distorted crunch of the guitar, riffs not always doubled exactly, quiet-to-loud ascensions, acoustic folk. */
  band('Led Zeppelin', {
    band: 'ledzeppelin',
    desc: 'Heavy blues-rock and folk magic: riffs that mix single notes and chords, a thunderous drummer with swung kick doubles, a melodic bass, a high wailing tenor, terraced dynamics and quiet-to-loud ascensions; acoustic folk with 12-string colours, slow electric blues, and blues-box solos with whole-tone bends and triplets.',
    tempo: [84, 136, 104], swing: 0, grid: 8, key: { major: 'A', minor: 'A' }, mode: 'major',
    keys: { major: ['A', 'E', 'D', 'G', 'C'], minor: ['A', 'E', 'D', 'B'] }, minor: 0.34,
    structures: {
      Short: 'Intro:4 Verse:8 Theme:4 Verse:8 Solo:8 Verse:8 Outro:4',
      Standard: 'Intro:8 Verse:8 Theme:4 Verse:8 Chorus:8 Solo:16 Verse:8 Chorus:8 Outro:8',
      Extended: 'Intro:8 Verse:8 Theme:4 Verse:8 Chorus:8 Theme:4 Bridge:8 Solo:16 Verse:8 Chorus:8 Outro Solo:8 Outro:4'
    },
    progs: [
      P('V–IV–V–IV', 'major', 'verse intro solo', 'V IV V IV', 'riff epic'), P('I–v–I–v', 'major', 'verse', 'I v I v', 'riff'),
      P('I–bVII–I–bVII', 'major', 'verse intro', 'I bVII I bVII', 'riff'), P('I–I–IV–IV', 'major', 'verse', 'I I IV IV', 'riff folk'),
      P('IV–IV–I–I', 'major', 'chorus verse', 'IV IV I I', 'riff folk'), P('I·bVII–IV–I–I', 'major', 'verse', 'I-bVII IV I I', 'riff'),
      P('Chorus: bVII–IV–I–I', 'major', 'chorus', 'bVII IV I I', 'riff epic'), P('Chorus: bVII–bVII–I–IV', 'major', 'chorus', 'bVII bVII I IV', 'riff'),
      P('Chorus: I–I–I–vi', 'major', 'chorus', 'I I I vi', 'riff folk'),
      P('Solo: IV–V–IV–V', 'major', 'solo', 'IV V IV V', 'riff epic'), P('Solo: I–bVII–I–I', 'major', 'solo', 'I bVII I I', 'riff'),
      P('Bridge: I–IV–I–I', 'major', 'bridge', 'I IV I I', 'riff folk'), P('Bridge: bVI–bVII–I–I', 'major', 'bridge', 'bVI bVII I I', 'riff epic'),
      P('Minor i–i–i–iv', 'minor', 'verse', 'i i i iv', 'riff blues epic'), P('Minor i–iv–i–i', 'minor', 'verse solo', 'i iv i i', 'riff blues'),
      P('Minor v–i–v–i', 'minor', 'verse', 'v i v i', 'riff'), P('Minor bIII–i–i–i', 'minor', 'intro verse', 'bIII i i i', 'riff epic'),
      P('Minor i–i–bVII–bVII', 'minor', 'intro verse', 'i i bVII bVII', 'epic riff'), P('Minor chorus: bVI–bVII–i–i', 'minor', 'chorus solo', 'bVI bVII i i', 'epic riff'),
      P('Minor i–bVII–bVI–bVII', 'minor', 'verse intro', 'i bVII bVI bVII', 'epic folk'), P('Minor chorus: bVII–bVII–bVI–i', 'minor', 'chorus', 'bVII bVII bVI i', 'folk epic'),
      // acoustic folk: hanging chords over a pedal, sus moves
      P('Folk I–IV/I–I–IV/I', 'major', 'verse intro', 'I IV/I I IV/I', 'folk'), P('Folk Isus4–I–Isus2–I', 'major', 'intro verse', 'Isus4 I Isus2 I', 'folk'),
      P('Folk I–Imaj7–I7–IV', 'major', 'verse', 'I Imaj7 I7 IV', 'folk'), P('Folk minor i–iv–i–bVII', 'minor', 'verse intro', 'i iv i bVII', 'folk epic'),
      // slow electric blues (minor 7ths)
      P('Blues i7–iv7–i7–i7', 'minor', 'verse', 'i7 iv7 i7 i7', 'blues'), P('Blues iv7–iv7–i7–i7', 'minor', 'verse chorus', 'iv7 iv7 i7 i7', 'blues'),
      P('Blues V7–iv7–i7–V7', 'minor', 'verse chorus solo', 'V7 iv7 i7 V7', 'blues'), P('Blues I7–IV7–I7–V7', 'major', 'verse solo', 'I7 IV7 I7 V7', 'blues')
    ],
    tracks: [
      T('drums', 'Drums', 'drums', 'Acoustic Kit', { kit: 'set', vol: 0.92, pat: {
        intro: { kick: 'X...X...........', snare: '........x.......', hhc: 'x...x...x...x...' },
        verse: { kick: 'X..x....X..x....X.x...x.X.x...x.', snare: '....X.......X.......X.......X...', hhc: 'x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.' },
        pre: { kick: 'X.x.....X.x.....', snare: '....X.......X...', hho: 'x.x.x.x.x.x.x.x.' },
        chorus: { kick: 'X.x.....X.x.....', snare: '....X.......X...', hho: 'x.x.x.x.x.x.x.x.' },
        solo: { kick: 'X.......X.......', snare: '....X.......X...', hho: 'x...x...x...x...' },
        bridge: { kick: 'X.....x...x...x.', snare: '....X.......X...', hhc: '..x.x.x.x.x.x.x.' },
        fill: { snare: '........X.XX.XX.', tom1: '..........X..X..', tom2: '..............XX', kick: 'X.......X.......' } } }),
      T('bass', 'Bass', 'bass', 'Electric Bass - Pick', { play: 'style', plays: ['style', '8ths', 'roots', 'walking'], fx: 'Dry', vol: 0.86, unison: { intro: 0.6, verse: 0.45, pre: 0.3 }, p: { style: {
        intro: '0:R:16', verse: '0:R:2 2:R:2 4:R:2 6:R:2 8:R:2 10:R:2 12:R:2 14:R:2', pre: '0:R:4 4:R:4 8:R:2 10:R:2 12:R:2 14:R:2',
        chorus: '0:R:2 2:R:4 6:R:2 8:R:8', solo: '0:R:2 2:2:2 4:4:2 6:5:2 8:b7:2 10:8:2 12:b7:2 14:5:2', bridge: '0:R:16' } } }),
      // Page: riffs that mix single notes (minor pentatonic over any chord) and chords; the second guitar is an
      // overdub that plays a related part, not an exact double
      T('rhythm', 'Guitar (riff)', 'strum', 'Electric Guitar - Clean', { alt: 'guitar', play: 'bandriff', plays: ['bandriff', 'bassriff', 'stabs', 'arpriff', 'power', 'sus4'], fx: 'Crunch (TS-808 + Plexi)', vol: 0.62, pan: -0.35,
        riffs: {
          verse: ['0:0:2a 2:3:1 3:5:1h 4:0:2 6:7:2 8:5:1 9:3:1p 10:0:2 12:C:4a', '0:C:3a 3:C:3 6:0:2 8:10:1 9:12:1h 10:10:2 12:7:2 14:5:2',
                  '0:0:2a 2:0:1p 3:12:1 4:10:2 6:0:2p 8:7:2 10:5:2 12:3:2 14:5:2 | 0:0:6a 6:C:2a 8:C:4 12:5:2 14:7:2', '0:O:4a 6:O:2 8:0:1 9:3:1h 10:5:2 12:O:2a 14:O:2'],
          chorus: ['0:O:4a 4:O:2 6:O:2 8:O:2 10:O:2 12:O:2 14:O:2', '0:C:6a 6:C:2 8:C:4a 12:C:2 14:C:2', '0:O:8r 8:S:4 12:O:4'],
          bridge: ['0:O:16r', '0:0=0.7.12.14:8r 8:0=0.7.12:8r'],
          solo: ['0:C:4a 4:C:2 6:C:2 8:C:4a 12:C:2 14:C:2', '0:0:2a 2:3:1 3:5:1h 4:0:2 6:7:2 8:5:1 9:3:1p 10:0:2 12:C:4a']
        } }),
      T('rhythm2', 'Guitar (overdub)', 'strum', 'Electric Guitar - Clean', { alt: 'guitar', play: 'bandriff', plays: ['bandriff', 'power', 'stabs', 'sus4'], fx: 'Rock Distortion (DS-1)', vol: 0.5, pan: 0.4, in: IN('intro:0 verse:.5 pre:1 chorus:1 bridge:.5 solo:1 outro:1'),
        riffs: {
          verse: ['0:c:3a 3:c:3 6:c:2 8:c:3a 11:c:3 14:c:2', '0:C:6a 6:C:2 8:C:6a 14:C:2'],
          chorus: ['0:C:6a 6:C:2 8:C:4a 12:C:2 14:C:2', '0:O:6a 6:O:2 8:O:6a 14:O:2'],
          bridge: ['0:C:16r']
        } }),
      T('aguitar', 'Acoustic Guitar', 'strum', 'Acoustic Guitar - Steel', { alt: 'guitar', on: false, play: 'mix', plays: ['mix', 'strum', 'arp'], fx: 'Room', vol: 0.54, pan: -0.25,
        mix: { intro: 'arp', verse: 'arp', pre: 'strum', chorus: 'strum', bridge: 'arp', solo: 'strum', outro: 'arp' },
        p: { arp: { intro: '0.2.3.4.3.2.3.2.', verse: '0.2.3.2.4.2.3.2.', bridge: '0.2.3.4.3.2.4.3.', outro: '0.2.3.4.3.2.3.2.' }, strum: { pre: 'D.DUD.DUD.DUD.DU', chorus: 'D.DUD.DUD.DUD.DU', solo: 'D...D.DU.UDUD.DU' } } }),
      T('twelve', '12-String Guitar', 'arp', '12-String Guitar', { alt: 'guitar', on: false, play: 'arp', plays: ['arp', 'strum'], fx: 'Room', vol: 0.5, pan: 0.3,
        p: { arp: { intro: '0.1.2.3.4.3.2.1.', verse: '0.2.1.3.2.4.3.2.', chorus: '0.1.2.3.4.3.2.1.', bridge: '0.2.3.4.3.2.1.2.', solo: '0.1.2.3.4.3.2.1.' } } }),
      T('organ', 'Organ', 'harmony', 'Organ', { alt: 'keys', on: false, play: 'pad', plays: ['pad', 'chords'], fx: 'Room', vol: 0.4, pan: 0.2, in: IN('intro:.5 verse:1 pre:1 chorus:1 bridge:1 solo:1 outro:1') }),
      T('mellotron', 'Strings (mellotron)', 'harmony', 'String Ensemble', { alt: 'pad', on: false, play: 'pad', plays: ['pad'], fx: 'Hall', vol: 0.38, in: IN('intro:0 verse:.5 pre:1 chorus:1 bridge:1 solo:1 outro:1') }),
      T('lead', 'Lead Guitar', 'melody', 'Electric Guitar - Lead', { alt: 'lead', fx: 'Lead (TS + Delay)', vol: 0.72, pan: 0.15, lead: true, in: IN('intro:.5 verse:.5 pre:0 chorus:.5 bridge:.5 solo:1 outro:1'),
        mel: { bends: true, vibrato: true, slides: true, triplets: true } })
    ],
    vocal: { gender: 'male', range: [57, 75], voices: 2, choir: ['oohs', 'harmony'], scoop: 0.35, melisma: 0.3, lift: 5, blue: true,
      reg: { verse: 0.48, pre: 0.56, chorus: 0.66, bridge: 0.6, outro: 0.7 },
      cells: {
        verse: CE('2:2 4:2 6:4 10:2 12:4 | 0:4 4:2 6:6 12:4 | 2:2 4:2 6:2 8:2 10:6 | 0:2 2:2 4:4 8:8 | 4:4 8:2 10:2 12:4'),
        pre: CE('0:4 4:4 8:4 12:4 | 0:6 6:2 8:8'),
        chorus: CE('0:8 8:8 | 0:4 4:4 8:8 | 0:6 6:2 8:8 | 0:12 12:4'),
        bridge: CE('0:8 8:8 | 0:16')
      } },
    leadPlan: { intro: 'melody', verse: 'fills', outro: 'solo' },
    melody: { heroes: ['jimmypage'], scales: { all: { major: 'Major Blues', minor: 'Blues' }, solo: { major: 'Major Blues', minor: 'Blues' }, always: true } },
    types: {
      riff: { n: 'Riff rocker — single-note / chord riff, heavy groove, wailing voice', w: 4,
        d: 'The riff opens alone and comes back as a theme between the verses; the bass doubles it now and then; the drums swing heavy kick doubles; the voice wails high in the gaps; a long blues-box solo with whole-tone bends and triplets.' },
      folk: { n: 'Acoustic folk — 12-string arpeggios that grow into the band', w: 2,
        d: 'Acoustic and 12-string guitars ring hanging chords over a pedal; the voice is softer; the bass and drums enter in the chorus; strings like a mellotron fill the bridge.',
        set: { tempo: [76, 108, 92], minor: 0.3, leadPlan: { intro: 'rest', verse: 'rest', solo: 'melody', outro: 'melody' } },
        tracks: {
          drums: { vol: 0.8, in: IN('intro:0 verse:0 chorus:1'), pat: {
            chorus: { kick: 'X.....x.X.......', snare: '....X.......X...', hhc: 'x.x.x.x.x.x.x.x.' },
            solo: { kick: 'X.....x.X.......', snare: '....X.......X...', ride: 'x.x.x.x.x.x.x.x.' } } },
          bass: { in: IN('intro:0 verse:0 chorus:1'), unison: {}, p: { style: { chorus: '0:R:6 6:R:2 8:5:8', solo: '0:R:6 6:R:2 8:5:6 14:A:2', bridge: '0:R:8 8:5:8' } } },
          aguitar: { on: true }, twelve: { on: true }, mellotron: { on: true, in: IN('intro:0 verse:0 pre:.5 chorus:1 bridge:1 solo:1 outro:.5') },
          rhythm: { in: IN('intro:0 verse:0 pre:.5 chorus:1 bridge:.5 solo:1 outro:.5'), riffs: { chorus: ['0:O:8r 8:S:4 12:O:4', '0:O:6a 6:O:2 8:O:8r'], solo: ['0:O:8r 8:O:8r'], bridge: ['0:O:16r'] } },
          rhythm2: { on: false },
          lead: { inst: 'Acoustic Guitar - Steel', fx: 'Room', in: IN('intro:0 verse:0 chorus:.5 bridge:.5 solo:1 outro:1') } } },
      blues: { n: 'Slow electric blues — swung, organ, long bends', w: 2,
        d: 'A slow swung blues in minor: the organ holds the chords, the guitar answers every vocal line, the singer stretches the words, and the solo builds from quiet bends to a fiery climax.',
        set: { tempo: [62, 78, 70], swing: 0.62, minor: 0.75, leadPlan: { intro: 'melody', verse: 'fills', chorus: 'fills', solo: 'solo', outro: 'solo' },
          structures: {
            Short: 'Intro:4 Verse:8 Solo:8 Verse:8 Outro:4',
            Standard: 'Intro:4 Verse:8 Verse:8 Solo:16 Verse:8 Outro:4',
            Extended: 'Intro:8 Verse:8 Verse:8 Chorus:8 Solo:16 Verse:8 Chorus:8 Outro:8' } },
        tracks: {
          drums: { vol: 0.82, pat: {
            intro: { kick: 'X.......X.......', snare: '....X.......X...', ride: 'X.x.X.x.X.x.X.x.' },
            verse: { kick: 'X.......X.......', snare: '....X.......X...', hhc: 'X.x.X.x.X.x.X.x.' },
            chorus: { kick: 'X.......X.x.....', snare: '....X.......X...', ride: 'X.x.X.x.X.x.X.x.' },
            solo: { kick: 'X.......X.x.....', snare: '....X.......X...', ride: 'X.x.X.x.X.x.X.x.' },
            fill: { snare: '........X.X.X.XX', tom1: '............X...', tom2: '..............XX', kick: 'X.......X.......' } } },
          bass: { unison: {}, p: { style: { intro: '0:R:4 4:5:4 8:b7:4 12:5:4', verse: '0:R:4 4:5:4 8:b7:4 12:5:4', chorus: '0:R:4 4:5:4 8:8:4 12:b7:4', solo: '0:R:4 4:5:4 8:b7:4 12:5:4' } } },
          organ: { on: true },
          rhythm: { vol: 0.5, riffs: { verse: ['0:C:4a 4:C:4 8:C:4a 12:C:4', '0:O:6a 6:O:2 8:O:8r'], chorus: ['0:O:8a 8:O:8r'], solo: ['0:C:4a 4:C:4 8:C:4a 12:C:4'] } },
          rhythm2: { on: false },
          lead: { in: IN('intro:1 verse:.5 pre:0 chorus:.5 bridge:.5 solo:1 outro:1') } } },
      epic: { n: 'Quiet-to-loud ascension — acoustic opening, building, epic solo', w: 2,
        d: 'A quiet acoustic and 12-string opening; the voice enters softly; strings and bass arrive; the drums crash in late; the electric guitars and a long solo take the song to its loudest point before the voice returns high and alone.',
        set: { tempo: [72, 96, 84], minor: 0.7, leadPlan: { intro: 'melody', verse: 'rest', solo: 'solo', outro: 'melody' },
          structures: {
            Short: 'Intro:8 Verse:8 Chorus:8 Solo:8 Outro:4',
            Standard: 'Intro:8 Verse:8 Verse:8 Chorus:8 Bridge:8 Solo:16 Chorus:8 Outro:4',
            Extended: 'Intro:8 Verse:8 Verse:8 Chorus:8 Verse:8 Chorus:8 Bridge:8 Solo:16 Chorus:8 Outro:4' } },
        tracks: {
          drums: { in: IN('intro:0 verse:0 pre:0 chorus:.5 bridge:1 solo:1 outro:.5') },
          bass: { in: IN('intro:0 verse:.5 chorus:1'), unison: {} },
          aguitar: { on: true, in: IN('intro:1 verse:1 pre:1 chorus:1 bridge:.5 solo:.5 outro:1') }, twelve: { on: true, in: IN('intro:1 verse:1 pre:1 chorus:1 bridge:.5 solo:0 outro:1') },
          mellotron: { on: true },
          rhythm: { in: IN('intro:0 verse:0 pre:0 chorus:.5 bridge:1 solo:1 outro:0') },
          rhythm2: { in: IN('intro:0 verse:0 pre:0 chorus:0 bridge:1 solo:1 outro:0') },
          lead: { in: IN('intro:.5 verse:0 pre:0 chorus:.5 bridge:.5 solo:1 outro:.5') } } }
    }
  });

  /* ================================================================== TOTO == */
  /* What the band is known for: Los Angeles session players — grooving drums (the half-time shuffle with ghost
   * notes, a tight 16th-note pocket), piano and synth-brass stabs, rich chords (maj7, add9, slash chords over a
   * moving bass, "IV over V"), a bright high tenor with polished harmonies, and a fluent, melodic, bluesy lead
   * guitar. */
  band('Toto', {
    band: 'toto',
    desc: 'Session-player rock from Los Angeles: grooving drums (a tight 16th-note pocket and the half-time shuffle with ghost notes), piano and synth-brass stabs, rich chords (maj7, add9, slash chords like IV over V), a bright high tenor with polished harmonies and a fluent, melodic, bluesy lead guitar. Pop-rock grooves, shuffles, synth rockers and lush ballads.',
    tempo: [92, 124, 106], swing: 0, grid: 8, key: { major: 'D', minor: 'B' }, mode: 'major',
    keys: { major: ['D', 'A', 'E', 'G', 'C'], minor: ['B', 'E', 'F#', 'A'] }, minor: 0.35,   // the user's Toto tabs: 36 % minor
    structures: {
      Short: 'Intro:4 Verse:8 Pre-Chorus:4 Chorus:8 Solo:8 Chorus:8 Outro:4',
      Standard: 'Intro:8 Verse:8 Pre-Chorus:4 Chorus:8 Verse:8 Pre-Chorus:4 Chorus:8 Solo:8 Chorus:8 Outro:8',
      Extended: 'Intro:8 Verse:8 Pre-Chorus:4 Chorus:8 Verse:8 Pre-Chorus:4 Chorus:8 Bridge:8 Solo:16 Chorus:8 Chorus:8 Outro Solo:8'
    },
    progs: [
      P('Imaj7–iii7–IVmaj7–IV/V', 'major', 'verse intro', 'Imaj7 iii7 IVmaj7 IV/V', 'groove ballad'), P('vi7–IVmaj7–I/III–ii7', 'major', 'verse', 'vi7 IVmaj7 I/III ii7', 'groove ballad shuffle'),
      P('I–V/VII–vi7–IVadd9', 'major', 'verse', 'I V/VII vi7 IVadd9', 'groove ballad'), P('ii7–IV/V–Imaj7–vi7', 'major', 'verse chorus', 'ii7 IV/V Imaj7 vi7', 'groove ballad'),
      P('I–IV/I–I–IV/I (pedal)', 'major', 'verse intro', 'I IV/I I IV/I', 'shuffle rocker'), P('I–bVII–IV/I–I', 'major', 'verse', 'I bVII IV/I I', 'shuffle rocker'),
      P('Pre: IVmaj7–V/IV–iii7–vi7', 'major', 'pre', 'IVmaj7 V/IV iii7 vi7'), P('Pre: ii7–iii7–IVmaj7–IV/V', 'major', 'pre', 'ii7 iii7 IVmaj7 IV/V'),
      P('Chorus: I–V/VII–vi–IV', 'major', 'chorus', 'I V/VII vi IV', 'groove ballad shuffle'), P('Chorus: IV–V–iii–vi', 'major', 'chorus', 'IV V iii vi', 'groove ballad'),
      P('Chorus: bVI–bVII–I–I', 'major', 'chorus bridge', 'bVI bVII I I', 'groove rocker shuffle'), P('Chorus: IV–I/III–ii7–IV/V', 'major', 'chorus', 'IV I/III ii7 IV/V', 'groove ballad'),
      P('Chorus: I–IV–I–IV/V', 'major', 'chorus solo', 'I IV I IV/V', 'shuffle rocker'),
      P('Bridge: bIIImaj7–bVImaj7–bVII–IV/V', 'major', 'bridge', 'bIIImaj7 bVImaj7 bVII IV/V'), P('Bridge: iii7–vi7–ii7–IV/V', 'major', 'bridge', 'iii7 vi7 ii7 IV/V'),
      P('Minor i–bVImaj7–bIII–bVII', 'minor', 'verse chorus solo', 'i bVImaj7 bIII bVII'), P('Minor i7–iv7–bVII–bIIImaj7', 'minor', 'verse', 'i7 iv7 bVII bIIImaj7'),
      P('Minor pre: iv7–v7–bVImaj7–bVII', 'minor', 'pre', 'iv7 v7 bVImaj7 bVII'), P('Minor chorus: bVI–bVII–i7–i7', 'minor', 'chorus', 'bVI bVII i7 i7'),
      P('Minor chorus: bIIImaj7–bVII–iv7–bVI', 'minor', 'chorus', 'bIIImaj7 bVII iv7 bVI')
    ],
    tracks: [
      T('drums', 'Drums', 'drums', 'Acoustic Kit', { kit: 'set', vol: 0.84, pat: {
        intro: { kick: 'X.....x.X.......', snare: '....X.......X...', hhc: 'x.x.x.x.x.x.x.x.' },
        verse: { kick: 'X.....x.X.x.....', snare: '....X..x....X...', hhc: 'Xx.xXx.xXx.xXx.x' },
        pre: { kick: 'X.......X.......', snare: '....X.......X...', ride: 'X.x.X.x.X.x.X.x.' },
        chorus: { kick: 'X.....x.X.x...x.', snare: '....X.......X...', hho: 'x...x...x...x...', hhc: '..x...x...x...x.' },
        solo: { kick: 'X.....x.X.x.....', snare: '....X..x....X...', ride: 'X.x.X.x.X.x.X.x.' },
        bridge: { kick: 'X.......X.......', snare: '....X.......X...', ride: 'x.x.x.x.x.x.x.x.' },
        fill: { snare: '........x.X.XxXX', tom1: '............X...', tom2: '..............XX', kick: 'X.......X.......' } } }),
      T('bass', 'Bass', 'bass', 'Electric Bass - Finger', { play: 'style', plays: ['style', 'roots', '8ths'], fx: 'Dry', vol: 0.86, p: { style: {
        intro: '0:R:3 3:R:1 6:R:2 8:5:4 12:R:4', verse: '0:R:3 3:R:1 6:R:2 8:5:2 10:R:2 12:8:2 14:A:2', pre: '0:R:4 4:R:4 8:R:4 12:A:4',
        chorus: '0:R:2 2:R:2 4:R:2 6:R:2 8:R:2 10:R:2 12:5:2 14:A:2', solo: '0:R:3 3:R:1 6:R:2 8:5:2 10:R:2 12:8:2 14:A:2', bridge: '0:R:6 6:R:2 8:R:8' } } }),
      T('piano', 'Piano', 'harmony', 'Grand Piano', { alt: 'keys', play: 'mix', plays: ['mix', 'chords', 'arp', 'pad'], fx: 'Room', vol: 0.52, pan: 0.2,
        mix: { intro: 'chords', verse: 'chords', pre: 'chords', chorus: 'chords', bridge: 'arp', solo: 'chords', outro: 'chords' },
        p: { arp: { bridge: '0.1.2.3.2.1.2.3.' }, chords: { intro: '0:3 3:3 6:2 8:8', verse: '0:3 3:3 6:2 8:3 11:3 14:2', pre: '0:4 4:4 8:4 12:4',
             chorus: '0:2 2:2 4:2 6:2 8:2 10:2 12:2 14:2', solo: '0:3 3:3 6:2 8:3 11:3 14:2', outro: '0:3 3:3 6:2 8:8' } } }),
      T('keys', 'Synth Pad', 'harmony', 'Synthesizer - Analog Pad', { alt: 'pad', play: 'pad', plays: ['pad', 'chords'], fx: 'Synth Wide', vol: 0.34, in: IN('intro:.5 verse:.5 pre:1 chorus:1 bridge:1 solo:1 outro:1') }),
      T('hook', 'Synth Brass', 'horns', 'Synthesizer - Warm Poly', { alt: 'lead', play: 'riffs', fx: 'Synth Wide', vol: 0.46, pan: -0.25, in: IN('intro:1 verse:0 pre:0 chorus:.5 bridge:0 solo:0 outro:1') }),
      T('rhythm', 'Rhythm Guitar', 'strum', 'Electric Guitar - Clean', { alt: 'guitar', play: 'bandriff', plays: ['bandriff', 'funkline', 'stabs', 'power', 'strum'], fx: 'Crunch (TS-808 + Plexi)', vol: 0.5, pan: -0.4,
        riffs: {
          verse: ['0:C:1a 3:c:1x 4:C:2. 6:c:1x 8:C:2a 11:C:1. 12:c:1x 14:C:2', '0:O:2. 3:O:1. 6:O:2a 8:O:2. 11:O:1. 14:O:2a',
                  '0:0=0.7.12.14:2. 3:0=0.7.12.14:1. 6:0=0.7.12.14:2a 10:0=0.7.12:2. 12:0=0.7.12:4r'],
          pre: ['0:C:4a 4:C:4 8:C:4a 12:C:4', '0:0=0.7.12.14:8r 8:0=0.7.12:8r'],
          chorus: ['0:C:6a 6:C:2 8:C:6a 14:C:2', '0:C:3a 3:C:3 6:C:2 8:C:3a 11:C:3 14:C:2'],
          bridge: ['0:O:16r'],
          solo: ['0:C:3a 3:C:3 6:C:2 8:C:3a 11:C:3 14:C:2']
        } }),
      T('lead', 'Lead Guitar', 'melody', 'Electric Guitar - Lead', { alt: 'lead', fx: 'Lead (TS + Delay)', vol: 0.72, pan: 0.15, lead: true, in: IN('intro:.5 verse:.25 pre:0 chorus:.5 bridge:.5 solo:1 outro:1'),
        mel: { bends: true, vibrato: true, slides: true, fast: true, triplets: true, complex: true } })
    ],
    vocal: { gender: 'male', range: [55, 74], voices: 3, choir: ['harmony', 'harmony', 'oohs'], scoop: 0.15, melisma: 0.15, lift: 5, above: true,
      reg: { verse: 0.4, pre: 0.55, chorus: 0.7, bridge: 0.55, outro: 0.62 },
      cells: {
        verse: CE('1:1 2:2 4:2 6:2 8:2 10:2 12:4 | 2:2 4:1 5:1 6:2 8:4 12:2 14:2 | 0:2 2:2 4:2 6:4 10:2 12:4 | 3:1 4:2 6:2 8:2 10:2 12:2 14:2'),
        pre: CE('0:4 4:4 8:4 12:4 | 0:2 2:2 4:4 8:2 10:2 12:4'),
        chorus: CE('0:4 4:2 6:6 12:4 | 0:2 2:2 4:4 8:8 | 0:6 6:2 8:4 12:4 | 2:2 4:4 8:2 10:6 | 0:8 8:8'),
        bridge: CE('0:8 8:8 | 0:4 4:4 8:8')
      } },
    leadPlan: { intro: 'melody', outro: 'solo' },
    melody: { heroes: ['lukather'], scales: { all: { major: 'Major Pentatonic', minor: 'Minor Pentatonic' }, solo: { major: 'Mixolydian', minor: 'Dorian' }, always: true } },
    types: {
      groove: { n: 'Pop-rock groove — 16th pocket, piano, rich chords', w: 3,
        d: 'A tight 16th-note hi-hat pocket with a ghost note on the snare, syncopated piano chords, synth brass in the intro and the chorus, a pre-chorus of maj7 and slash chords, a polished harmony chorus and a fluent solo.' },
      shuffle: { n: 'Half-time shuffle — ghost-note groove, piano, synth brass', w: 3,
        d: 'Swung and half-time: the backbeat falls only on beat 3, ghost notes fill the swung 8ths, the bass bounces, the piano answers the voice, the synth brass punches the chorus.',
        set: { tempo: [80, 96, 88], swing: 0.62 },
        tracks: {
          drums: { pat: {
            intro: { kick: 'X.....x.....x...', snare: '..x...x.X.x...x.', hhc: 'x.x.x.x.x.x.x.x.' },
            verse: { kick: 'X.....x.....x...', snare: '..x...x.X.x...x.', hhc: 'x.x.x.x.x.x.x.x.' },
            pre: { kick: 'X.......X.......', snare: '..x...x.X.x...x.', ride: 'x.x.x.x.x.x.x.x.' },
            chorus: { kick: 'X.....x...x.....', snare: '..x...x.X.x...x.', hho: 'x...x...x...x...', hhc: '..x...x...x...x.' },
            solo: { kick: 'X.....x.....x...', snare: '..x...x.X.x...x.', ride: 'x.x.x.x.x.x.x.x.' },
            fill: { snare: '........X.x.X.XX', tom1: '............X...', tom2: '..............XX', kick: 'X.......X.......' } } },
          bass: { p: { style: { intro: '0:R:4 6:R:2 8:5:4 14:A:2', verse: '0:R:4 6:R:2 8:5:2 10:8:2 12:5:2 14:A:2', chorus: '0:R:4 6:R:2 8:5:2 10:8:2 12:5:2 14:A:2', solo: '0:R:4 6:R:2 8:5:2 10:8:2 12:5:2 14:A:2', bridge: '0:R:8 8:5:8' } } },
          piano: { p: { arp: { bridge: '0.1.2.3.2.1.2.3.' }, chords: { intro: '0:2 6:2 8:4 14:2', verse: '2:2 6:2 10:2 14:2', pre: '0:4 4:4 8:4 12:4', chorus: '0:2 2:2 6:2 8:2 10:2 14:2', solo: '2:2 6:2 10:2 14:2', outro: '0:2 6:2 8:8' } } },
          rhythm: { riffs: {
            verse: ['2:C:1. 6:C:2a 10:C:1. 14:C:2a', '0:O:2. 6:O:2a 8:O:2. 14:O:2a'],
            chorus: ['0:C:6a 6:C:2 8:C:6a 14:C:2', '0:O:4a 6:O:2a 8:O:6r 14:O:2'] } } } },
      rocker: { n: 'Synth rocker — synth-brass riff, power chords, big drums', w: 2,
        d: 'Faster and louder: the synth brass plays a riff in the intro and the chorus, distorted power chords drive 8th notes, the drums open up, and the solo is a fast bluesy flight.',
        set: { tempo: [116, 136, 124], minor: 0.4 },
        tracks: {
          drums: { pat: {
            verse: { kick: 'X.......X.x.....', snare: '....X.......X...', hhc: 'X.x.X.x.X.x.X.x.' },
            chorus: { kick: 'X.....x.X.x.....', snare: '....X.......X...', hho: 'X...X...X...X...' } } },
          bass: { p: { style: { verse: '0:R:2 2:R:2 4:R:2 6:R:2 8:R:2 10:R:2 12:R:2 14:R:2', chorus: '0:R:2 2:R:2 4:8:2 6:R:2 8:R:2 10:R:2 12:5:2 14:A:2' } } },
          rhythm: { fx: 'Rock Distortion (DS-1)', vol: 0.56, riffs: {
            verse: ['0:c:2p 2:c:2p 4:c:2p 6:c:2p 8:C:2a 10:c:2p 12:c:2p 14:C:2a', '0:C:3a 3:C:3 6:C:2 8:c:2p 10:c:2p 12:C:4a'],
            chorus: ['0:C:6a 6:C:2 8:C:6a 14:C:2', '0:C:4a 4:C:2 6:C:2 8:C:4a 12:C:2 14:C:2'] } },
          piano: { in: IN('intro:0 verse:.5 pre:1 chorus:.5 bridge:1 solo:0 outro:.5') } } },
      ballad: { n: 'Lush ballad — piano, pad, rich chords, singing solo', w: 2,
        d: 'Piano and pad under a warm voice, maj7 and slash chords over a walking bass, the band enters softly, the chorus swells with harmonies, the solo sings like a second voice.',
        set: { tempo: [62, 80, 70], minor: 0.15, leadPlan: { intro: 'melody', solo: 'melody', outro: 'melody' },
          structures: {
            Short: 'Intro:4 Verse:8 Chorus:8 Solo:8 Chorus:8 Outro:4',
            Standard: 'Intro:4 Verse:8 Pre-Chorus:4 Chorus:8 Verse:8 Pre-Chorus:4 Chorus:8 Solo:8 Chorus:8 Outro:4',
            Extended: 'Intro:8 Verse:8 Pre-Chorus:4 Chorus:8 Verse:8 Pre-Chorus:4 Chorus:8 Bridge:8 Solo:8 Chorus:8 Chorus:8 Outro:8' } },
        tracks: {
          drums: { vol: 0.74, in: IN('intro:0 verse:.5'), pat: {
            verse: { kick: 'X.......X.x.....', snare: '....X.......X...', hhc: 'x.x.x.x.x.x.x.x.' },
            chorus: { kick: 'X.....x.X.x.....', snare: '....X.......X...', ride: 'x.x.x.x.x.x.x.x.' },
            solo: { kick: 'X.....x.X.x.....', snare: '....X.......X...', ride: 'x.x.x.x.x.x.x.x.' } } },
          bass: { in: IN('intro:0 verse:.5'), p: { style: { verse: '0:R:8 8:5:8', pre: '0:R:8 8:R:8', chorus: '0:R:6 6:R:2 8:R:6 14:A:2', solo: '0:R:6 6:R:2 8:5:4 12:R:2 14:A:2', bridge: '0:R:8 8:5:8' } } },
          piano: { vol: 0.6, fx: 'Ballad Hall', mix: { intro: 'arp', verse: 'arp', pre: 'chords', chorus: 'chords', bridge: 'arp', solo: 'chords', outro: 'arp' },
            p: { arp: { intro: '0.1.2.3.2.1.2.3.', verse: '0.2.1.3.2.3.1.2.', bridge: '0.1.2.3.2.1.2.3.', outro: '0.1.2.3.2.1.2.3.' }, chords: { pre: '0:4 4:4 8:4 12:4', chorus: '0:4 4:4 8:4 12:2 14:2', solo: '0:4 4:4 8:4 12:4' } } },
          hook: { on: false },
          rhythm: { play: 'arp', fx: 'Clean + Chorus', vol: 0.42, in: IN('intro:0 verse:0 pre:.5 chorus:1 bridge:.5 solo:1 outro:.5'), p: { arp: { pre: '0.2.3.2.4.3.2.3.', chorus: '0.2.3.2.4.3.2.3.', solo: '0.2.3.2.4.3.2.3.' } } },
          lead: { in: IN('intro:1 verse:0 pre:0 chorus:.5 bridge:.5 solo:1 outro:1') } } }
    }
  });

  /* ============================================================ THE POLICE == */
  /* What the band is known for: a reggae-rock / new-wave trio — a very clean guitar with chorus and echo that plays
   * add9 and sus2 shapes and offbeat skanks instead of plain barre chords; a melodic bass that moves on roots and
   * octaves and leaves space; a drummer who mixes the reggae one-drop and rim clicks with rock 8ths and busy
   * hi-hats; a high, reedy tenor with repeated vocal hooks and stacked harmonies. */
  band('The Police', {
    band: 'police',
    desc: 'Reggae-rock new-wave trio: a very clean guitar with chorus and echo playing add9 and sus2 shapes and offbeat skanks, a melodic bass on roots and octaves that leaves space, a drummer who mixes the reggae one-drop and rim clicks with rock 8ths and busy hi-hats, and a high reedy tenor with repeated vocal hooks and stacked harmonies. Reggae-rock songs, driving new-wave rockers and spacious hypnotic grooves.',
    tempo: [116, 164, 138], swing: 0, grid: 8, key: { major: 'D', minor: 'A' }, mode: 'minor',   // the user's Police tabs: median 140 BPM
    keys: { major: ['D', 'A', 'G', 'E', 'C'], minor: ['A', 'E', 'D', 'B', 'C#'] }, minor: 0.35,
    structures: {
      Short: 'Intro:4 Verse:8 Chorus:8 Verse:8 Chorus:8 Outro:4',
      Standard: 'Intro:8 Verse:8 Pre-Chorus:4 Chorus:8 Verse:8 Pre-Chorus:4 Chorus:8 Bridge:8 Chorus:8 Outro:8',
      Extended: 'Intro:8 Verse:8 Pre-Chorus:4 Chorus:8 Verse:8 Pre-Chorus:4 Chorus:8 Bridge:8 Solo:8 Chorus:8 Chorus:8 Outro:8'
    },
    progs: [
      P('Isus2–bVIIsus2–IVsus2–Isus2', 'major', 'verse intro', 'Isus2 bVIIsus2 IVsus2 Isus2'), P('Iadd9–vi–IVadd9–V', 'major', 'verse', 'Iadd9 vi IVadd9 V'),
      P('I–bVII–IV–IV', 'major', 'verse chorus', 'I bVII IV IV'), P('Iadd9–IVadd9 (vamp)', 'major', 'verse intro', 'Iadd9 IVadd9 Iadd9 IVadd9'),
      P('Pre: ii–IV–V–V', 'major', 'pre', 'ii IV V V'), P('Pre: bVII–bVII–IV–IV', 'major', 'pre', 'bVII bVII IV IV'),
      P('Chorus: IV–V–I–vi', 'major', 'chorus', 'IV V I vi'), P('Chorus: bVI–bVII–I–I', 'major', 'chorus', 'bVI bVII I I'),
      P('Chorus: IVadd9–V–vi–vi', 'major', 'chorus', 'IVadd9 V vi vi'), P('Chorus: vi–IV–V–V', 'major', 'chorus', 'vi IV V V'),
      P('Bridge: bIII–bVII–IV–IV', 'major', 'bridge', 'bIII bVII IV IV'), P('Bridge: bVI–bIII–bVII–V', 'major', 'bridge', 'bVI bIII bVII V'),
      P('Minor isus2–bVIsus2–bVIIsus2–isus2', 'minor', 'verse intro', 'isus2 bVIsus2 bVIIsus2 isus2'), P('Minor i–bVII–i–bVII', 'minor', 'verse', 'i bVII i bVII'),
      P('Minor i–iv–bVII–bIII', 'minor', 'verse', 'i iv bVII bIII'), P('Minor isus2–isus2–ivsus2–ivsus2', 'minor', 'verse intro', 'isus2 isus2 ivsus2 ivsus2'),
      P('Minor pre: iv–v–bVI–bVII', 'minor', 'pre', 'iv v bVI bVII'), P('Minor chorus: bVI–bVII–i–i', 'minor', 'chorus', 'bVI bVII i i'),
      P('Minor chorus: bIII–bVII–iv–i', 'minor', 'chorus', 'bIII bVII iv i'), P('Minor bridge: bVI–bIII–bVII–bVII', 'minor', 'bridge', 'bVI bIII bVII bVII')
    ],
    tracks: [
      T('drums', 'Drums', 'drums', 'Acoustic Kit', { kit: 'set', vol: 0.84, pat: {
        intro: { kick: '........X.......', perc: '........X.......', hhc: 'x.x.x.xxx.x.x.xx' },
        verse: { kick: '........X.......', perc: '........X.......', hhc: 'x.x.x.xxx.x.x.xx' },
        pre: { kick: 'X...X...X...X...', snare: '....X.......X...', hhc: 'x.xxx.xxx.xxx.xx' },
        chorus: { kick: 'X.......X.x.....', snare: '....X.......X...', hhc: 'X.x.X.x.X.x.X.x.' },
        solo: { kick: 'X.....x.X.......', snare: '....X.......X...', ride: 'X.x.X.x.X.x.X.x.' },
        bridge: { kick: '........X.......', perc: '....x.......x...', hho: '..x...x...x...x.' },
        fill: { snare: '..........x.X.XX', tom1: '........X.......', tom2: '...........X....', kick: 'X.......X.......' } } }),
      T('bass', 'Bass', 'bass', 'Electric Bass - Finger', { play: 'style', plays: ['style', 'roots', '8ths'], fx: 'Dry', vol: 0.9, p: { style: {
        intro: '0:R:4 6:R:2 8:5:2 10:8:2 14:R:2', verse: '0:R:4 6:R:2 8:5:2 10:8:2 14:R:2', pre: '0:R:2 2:R:2 4:8:2 6:R:2 8:R:2 10:8:2 12:R:2 14:8:2',
        chorus: '0:R:2 2:R:2 4:R:2 6:R:2 8:R:2 10:R:2 12:R:2 14:R:2', solo: '0:R:2 2:R:2 4:R:2 6:R:2 8:R:2 10:R:2 12:R:2 14:R:2', bridge: '2:R:4 8:R:2 12:5:4' } } }),
      // the guitar never plays a plain barre chord: sus2 / add9 shapes (root – 5th – 9th) and offbeat skanks
      T('rhythm', 'Guitar (clean)', 'strum', 'Electric Guitar - Clean', { alt: 'guitar', play: 'bandriff', plays: ['bandriff', 'arp', 'arpriff', 'chords', 'strum'], fx: 'Clean + Chorus', vol: 0.56, pan: -0.3,
        riffs: {
          intro: ['4:0=0.7.14:1. 6:0=0.7.14:1. 12:0=0.7.14:1. 14:0=0.7.14:1.', '0:0=0.7.12.14:4r 6:0=0.7.12.14:2. 8:0=0.7.12.14:4r 14:0=0.7.12.14:2.'],
          verse: ['4:0=0.7.14:1. 12:0=0.7.14:1.', '4:0=0.7.14:1. 7:0=0.7.14:1. 12:0=0.7.14:1. 15:0=0.7.14:1.', '2:0=0.7.14:1. 4:0=0.7.14:2. 10:0=0.7.14:1. 12:0=0.7.14:2.'],
          pre: ['0:0=0.7.12.14:2. 2:0=0.7.12.14:2. 4:0=0.7.12.14:2. 6:0=0.7.12.14:2. 8:0=0.7.12.14:2. 10:0=0.7.12.14:2. 12:0=0.7.12.14:2. 14:0=0.7.12.14:2.',
                '0:0=0.7.14:4r 4:0=0.7.14:4r 8:0=0.7.14:4r 12:0=0.7.14:4r'],
          chorus: ['0:0=0.7.12.14:2a 2:0=0.7.12.14:2 4:0=0.7.12.14:2 6:0=0.7.12.14:2 8:0=0.7.12.14:2a 10:0=0.7.12.14:2 12:0=0.7.12.14:2 14:0=0.7.12.14:2',
                   '0:0=0.7.14:6r 6:0=0.7.14:2 8:0=0.7.14:6r 14:0=0.7.14:2'],
          bridge: ['0:0=0.7.14:16r', '0:0=0.7.12.14:8r 8:0=0.7.14:8r'],
          solo: ['0:0=0.7.14:6r 6:0=0.7.14:2 8:0=0.7.14:6r 14:0=0.7.14:2']
        } }),
      T('rhythm2', 'Guitar (arpeggios + echo)', 'arp', 'Electric Guitar - Clean', { alt: 'guitar', on: false, play: 'arp', plays: ['arp', 'arpriff'], fx: 'Lead Clean (Delay)', vol: 0.44, pan: 0.35,
        p: { arp: { intro: '0.1.2.3.1.2.3.1.', verse: '0.1.2.3.1.2.3.1.', pre: '0.2.3.2.0.2.3.2.', chorus: '0.1.2.3.2.1.2.3.', bridge: '0.2.1.3.2.3.1.2.' } } }),
      T('keys', 'Synth', 'harmony', 'Synthesizer - Analog Pad', { alt: 'pad', on: false, play: 'pad', plays: ['pad'], fx: 'Synth Wide', vol: 0.3, in: IN('intro:.5 verse:.5 pre:1 chorus:1 bridge:1 solo:1 outro:1') }),
      T('lead', 'Lead Guitar', 'melody', 'Electric Guitar - Lead', { alt: 'lead', fx: 'Lead Clean (Delay)', vol: 0.64, pan: 0.15, lead: true, in: IN('intro:.5 verse:.25 pre:0 chorus:0 bridge:.5 solo:1 outro:.5'),
        mel: { vibrato: true, slides: true, harmonics: true } })
    ],
    vocal: { gender: 'male', range: [55, 74], voices: 3, choir: ['hook', 'harmony', 'oohs'], scoop: 0.2, melisma: 0.15, lift: 5, above: true,
      reg: { verse: 0.48, pre: 0.58, chorus: 0.72, bridge: 0.5, outro: 0.66 },
      cells: {
        verse: CE('2:2 4:2 6:2 8:2 10:6 | 0:2 2:2 4:4 10:2 12:4 | 4:2 6:2 8:4 12:4 | 2:2 4:2 6:6 12:2 14:2'),
        pre: CE('0:4 4:4 8:4 12:4 | 2:2 4:4 8:2 10:6'),
        chorus: CE('0:4 4:4 8:4 12:4 | 0:2 2:2 4:4 8:8 | 0:6 6:2 8:8 | 0:4 4:2 6:2 8:4 12:4 | 0:8 8:8'),
        bridge: CE('0:8 8:8 | 0:16')
      } },
    leadPlan: { intro: 'melody', verse: 'fills', chorus: 'rest', solo: 'solo' },
    melody: { heroes: ['summers'], scales: { all: { major: 'Major Pentatonic', minor: 'Minor Pentatonic' }, solo: { major: 'Mixolydian', minor: 'Dorian' }, always: true } },
    types: {
      reggaerock: { n: 'Reggae-rock — one-drop verse, offbeat skanks, rock 8ths chorus', w: 3,
        d: 'The verse floats on a reggae one-drop with rim clicks and busy hats while the guitar skanks sus2 shapes on the offbeats and the bass leaves space; the pre-chorus tightens; the chorus switches to straight rock 8ths with a repeated vocal hook.' },
      newwave: { n: 'New-wave rocker — driving 8th bass, picked arpeggios, busy hats', w: 2,
        d: 'Fast and nervous: 8th-note bass, rock beat with a busy hi-hat from the start, a second guitar picking arpeggios through an echo, ringing sus2 chords in the chorus.',
        set: { tempo: [140, 168, 152] },
        tracks: {
          drums: { pat: {
            intro: { kick: 'X.......X.x.....', snare: '....X.......X...', hhc: 'x.xxx.xxx.xxx.xx' },
            verse: { kick: 'X.......X.x.....', snare: '....X.......X...', hhc: 'x.xxx.xxx.xxx.xx' },
            bridge: { kick: 'X.......X.......', snare: '....X.......X...', ride: 'x.x.x.x.x.x.x.x.' } } },
          bass: { p: { style: { intro: '0:R:2 2:R:2 4:R:2 6:R:2 8:R:2 10:R:2 12:R:2 14:R:2', verse: '0:R:2 2:R:2 4:R:2 6:R:2 8:R:2 10:R:2 12:R:2 14:R:2', bridge: '0:R:2 2:R:2 4:8:2 6:R:2 8:R:2 10:8:2 12:R:2 14:8:2' } } },
          rhythm2: { on: true },
          rhythm: { riffs: {
            verse: ['0:0=0.7.14:4r 4:0=0.7.14:2. 6:0=0.7.14:2 8:0=0.7.14:4r 12:0=0.7.14:2. 14:0=0.7.14:2', '0:0=0.7.12.14:8r 8:0=0.7.12.14:8r'] } } } },
      atmos: { n: 'Hypnotic groove — space, echo, half-time feel', w: 2,
        d: 'Slow and spacious: a half-time rim-click groove, the bass plays long notes and one bouncing figure, the guitar rings single sus2 chords into the echo and leaves bars empty, a soft synth glows under the chorus.',
        set: { tempo: [96, 118, 106], leadPlan: { intro: 'melody', verse: 'rest', chorus: 'fills', solo: 'melody' } },
        tracks: {
          drums: { pat: {
            intro: { kick: 'X...............', perc: '........X.......', hhc: 'x...x...x...x...' },
            verse: { kick: 'X.........x.....', perc: '........X.......', hhc: 'x.x.x.x.x.x.x.x.' },
            chorus: { kick: 'X.........x.....', snare: '........X.......', hho: 'x...x...x...x...' },
            bridge: { kick: 'X...............', perc: '........X.......', hhc: 'x...x...x...x...' } } },
          bass: { p: { style: { intro: '0:R:12 12:5:2 14:8:2', verse: '0:R:6 6:8:2 8:R:8', chorus: '0:R:6 6:R:2 8:5:4 12:8:4', bridge: '0:R:16' } } },
          rhythm: { riffs: {
            intro: ['0:0=0.7.14:8r', '0:0=0.7.12.14:16r'],
            verse: ['0:0=0.7.14:8r', '0:0=0.7.14:4r 8:0=0.7.14:2. 12:0=0.7.14:4r'],
            chorus: ['0:0=0.7.12.14:8r 8:0=0.7.14:8r', '0:0=0.7.14:6r 6:0=0.7.14:2 8:0=0.7.14:8r'] } },
          rhythm2: { on: true, in: IN('intro:0 verse:.5 pre:1 chorus:.5 bridge:1 solo:.5 outro:1') },
          keys: { on: true } } }
    }
  });
})(window.SDAW);
