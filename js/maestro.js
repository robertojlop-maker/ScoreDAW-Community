/* =============================================================================
 *  MAESTRO.JS — the composition core of ScoreDAW ("Maestro engine")
 *  -----------------------------------------------------------------------------
 *  Writes melodies and parts the way trained composers do, not as a random walk:
 *
 *   1. FORM        every section is cut into PHRASES (usually 4 bars). Two phrases
 *                  make a PERIOD: the first ends OPEN (half cadence), the second
 *                  starts like the first and ends CLOSED (on the tonic). Longer
 *                  sections become A A' B A'' (statement, answer, contrast, return).
 *   2. RHYTHM      a metric tree (bar → halves → beats → 8ths → 16ths → 32nds → 64ths,
 *                  plus triplets) filled only with the NOTE VALUES you allow. A motif
 *                  rhythm is reused through the phrase (statement · answer ·
 *                  development · cadence), so the ear recognises the idea.
 *   3. SKELETON    the structural notes (strong beats, long notes, phrase start / end)
 *                  are chosen together by dynamic programming: chord tones on a
 *                  planned CONTOUR (arch, descent, rise, wave…), smooth voice
 *                  leading, leaps recovered by step, one peak per phrase, and a
 *                  CADENCE note at the end (tonic, or an open note for a half cadence).
 *   4. SURFACE     the notes between are passing tones, neighbours, turns and
 *                  arpeggio figures that travel from one structural note to the next.
 *   5. EMOTION     appoggiaturas (the "sigh" of a leaning note that resolves down),
 *                  suspensions over the bar line, chromatic approach notes and
 *                  anticipations — the devices that make a melody move the listener.
 *   6. MEMORY      a section type keeps its theme: every chorus sings the same hook,
 *                  the intro quotes it, the last chorus lifts its climax.
 *
 *  Used by:
 *    maestro-roles.js   every role of the Part Director (lead, answer, counter-melody,
 *                       2nd voice, arpeggios, bass, ostinato, drums…) + the hooks into
 *                       the Full Song generator
 *    autogen.js         the "Auto" melodies of every genre (when CONFIG.improveAuto)
 *    vocals.js          the singer (pitches improved, the genre's rhythms kept)
 *
 *  Ticks: 1 tick = a 16th note. 16 = one 4/4 bar, 12 = a 3/4 or 6/8 bar.
 *  32nd = 0.5 tick, 64th = 0.25 tick, triplets carry tup: 3 (their real length).
 *  Randomness is SEEDED: the same song idea always gives the same music.
 * ============================================================================= */

(function (SDAW) {
  'use strict';
  const M = SDAW.maestro = {};

  /* ================================================================ CONFIG == */
  const CONFIG = M.CONFIG = {
    // the composer also writes the "Auto" melodies of every genre and the pitches of the singer
    // (the guitar heroes, blues licks and jazz lines keep their own engines)
    improveAuto: true,

    /* ---------------------------------------------------------- NOTE VALUES --
     * t = length in ticks (16th = 1). tup = triplet (3 notes in the time of 2), span = the
     * length the 3 notes fill together. These are the values you can tick per instrument.   */
    values: {
      w:  { n: 'Whole',            sym: '𝅝',  t: 16 },
      hd: { n: 'Dotted half',      sym: '𝅗𝅥.', t: 12 },
      h:  { n: 'Half',             sym: '𝅗𝅥',  t: 8 },
      qd: { n: 'Dotted quarter',   sym: '♩.', t: 6 },
      q:  { n: 'Quarter',          sym: '♩',  t: 4 },
      ed: { n: 'Dotted 8th',       sym: '♪.', t: 3 },
      e:  { n: '8th',              sym: '♪',  t: 2 },
      s:  { n: '16th',             sym: '𝅘𝅥𝅯',  t: 1 },
      t:  { n: '32nd',             sym: '𝅘𝅥𝅰',  t: 0.5 },
      x:  { n: '64th',             sym: '𝅘𝅥𝅱',  t: 0.25 },
      qt: { n: 'Quarter triplets', sym: '♩³', t: 8 / 3, tup: 3, span: 8 },
      et: { n: '8th triplets',     sym: '♪³', t: 4 / 3, tup: 3, span: 4 },
      st: { n: '16th triplets',    sym: '𝅘𝅥𝅯⁶', t: 2 / 3, tup: 3, span: 2 }
    },
    valueOrder: ['w', 'hd', 'h', 'qd', 'q', 'ed', 'e', 's', 't', 'x', 'qt', 'et', 'st'],
    // one-click rhythm sets (the chips of the editor)
    rhythmPresets: [
      ['Slow (whole + half)', ['w', 'h']],
      ['Lyrical (half, quarter, 8th)', ['h', 'qd', 'q', 'e']],
      ['Quarters + 8ths', ['q', 'e']],
      ['Flowing 8ths', ['e', 'q']],
      ['8ths + 16ths', ['e', 's']],
      ['Fast 16ths', ['s']],
      ['Virtuoso (16ths + 32nds)', ['s', 't']],
      ['Extreme (32nds + 64ths)', ['t', 'x']],
      ['Triplets', ['et', 'q']],
      ['Sextuplets', ['st', 's']],
      ['Mixed (everything)', ['w', 'h', 'qd', 'q', 'ed', 'e', 's', 't', 'et', 'qt']]
    ],
    feels: [['auto', 'Auto'], ['straight', 'Straight'], ['syncopated', 'Syncopated'], ['dotted', 'Dotted rhythms'], ['shuffle', 'Shuffle / swing triplets']],

    /* --------------------------------------------------------------- ROLES --
     * The function of an instrument in a section. `short` = the tag in the grid.        */
    roles: {
      turns:{n:'Sing a melisma · one vowel across several notes',short:'Melisma',color:'#ff9c85'},
      vowels:{n:'Sustain soft vowels with gentle movement',short:'Vowels',color:'#f09cf3'},
      response:{n:'Sing short wordless replies with pauses',short:'Replies',color:'#74dbcc'},
      cantabile:{n:'Play a lyrical solo with breathing space',short:'Lyrical solo',color:'#ffa5d8'},
      echo:{n:'Answer on the last beats of each bar',short:'Short answers',color:'#74dbcc'},
      heartbeat:{n:'Play a soft pulse that builds at the end',short:'Soft pulse',color:'#ffad7e'},
      auto:       { n: 'Auto (the style decides)', short: 'Auto', color: '#5d6178' },
      style:      { n: 'Style part (the band / guitarist / genre plays it your way)', short: 'Style', color: '#ff9f2e' },
      lead:       { n: 'Play the main melody', short: 'Lead', color: '#ff4fd8' },
      solo:       { n: 'Play an expressive solo', short: 'Solo', color: '#ff2e7e' },
      secondary:  { n: 'Play a supporting melody', short: '2nd mel.', color: '#c77dff' },
      counter:    { n: 'Weave a melody around the lead', short: 'Counter', color: '#9b5cff' },
      answer:     { n: 'Answer the lead in its pauses', short: 'Answer', color: '#3fa9ff' },
      harmony2:   { n: 'Harmonize above the lead (3rds or 6ths)', short: '2nd voice', color: '#36c5f1' },
      harmony3:   { n: 'Harmonize below the lead', short: '3rd voice', color: '#36f1cd' },
      double:     { n: 'Play along in unison or octaves', short: 'Double', color: '#2bdc7a' },
      background: { n: 'Hold long notes behind the lead', short: 'Backgr.', color: '#7c8cff' },
      chords:     { n: 'Accompany with chords', short: 'Chords', color: '#ffd23f' },
      arpeggio:   { n: 'Play chords one note at a time', short: 'Arpeggio', color: '#ffb02e' },
      bass:       { n: 'Play the bass line', short: 'Bass', color: '#3f7bff' },
      ostinato:   { n: 'Repeat a short rhythmic pattern', short: 'Ostinato', color: '#ff8a3d' },
      riff:       { n: 'Repeat a melodic hook', short: 'Riff', color: '#ff5a3d' },
      pedal:      { n: 'Sustain a single note under changing chords', short: 'Pedal', color: '#8a8cc8' },
      perc:       { n: 'Add percussion accents', short: 'Perc.', color: '#7cff4f' },
      groove:     { n: 'Play a drum beat', short: 'Groove', color: '#7cff4f' },
      rest:       { n: 'Leave this part silent', short: 'Silent', color: '#2a2d3a' }
    },
    // roles that play WITH another line (they need a lead to follow)
    followRoles: ['answer', 'counter', 'harmony2', 'harmony3', 'double'],

    /* ------------------------------------------------------------ FAMILIES --
     * What every kind of instrument can do: its roles and its techniques.               */
    families: {
      voice:    { n: 'Voice', icon: '🎤', roles: ['auto', 'lead', 'harmony2', 'harmony3', 'double', 'answer', 'counter', 'secondary', 'background', 'rest'],
        tech: ['legato', 'staccato', 'accents', 'vibrato', 'vibEnd', 'melisma', 'scoops', 'falls', 'graces', 'turns', 'appoggiatura', 'portamento', 'falsetto', 'belt', 'swells', 'sequences', 'chromatic'] },
      guitar:   { n: 'Guitar', icon: '🎸', roles: ['auto', 'lead', 'solo', 'riff', 'chords', 'arpeggio', 'answer', 'secondary', 'counter', 'harmony2', 'double', 'ostinato', 'bass', 'background', 'rest'],
        tech: ['bends', 'slides', 'hammer', 'vibrato', 'wideVib', 'vibEnd', 'harmonics', 'artHarm', 'pinch', 'tapping', 'tremolo', 'palmMute', 'deadNotes', 'pedalRing', 'doubleStops', 'octaves', 'sweep', 'runs', 'arpFig', 'rolled', 'staccato', 'accents', 'legato', 'graces', 'trills', 'sequences', 'chromatic', 'appoggiatura', 'portamento'] },
      bass:     { n: 'Bass', icon: '🎸', roles: ['auto', 'bass', 'riff', 'lead', 'solo', 'counter', 'answer', 'ostinato', 'pedal', 'rest'],
        tech: ['slides', 'hammer', 'ghost', 'deadNotes', 'palmMute', 'octaves', 'staccato', 'accents', 'harmonics', 'vibrato', 'chromatic', 'runs'] },
      piano:    { n: 'Piano / keys', icon: '🎹', roles: ['auto', 'lead', 'solo', 'chords', 'arpeggio', 'secondary', 'counter', 'answer', 'harmony2', 'double', 'riff', 'bass', 'ostinato', 'background', 'pedal', 'rest'],
        tech: ['legato', 'staccato', 'accents', 'sforzando', 'octaves', 'runs', 'arpFig', 'glissando', 'trills', 'turns', 'graces', 'rolled', 'tremolo', 'pedalRing', 'appoggiatura', 'sequences', 'chromatic'] },
      pad:      { n: 'Organ / pad / synth', icon: '🎛️', roles: ['auto', 'chords', 'background', 'pedal', 'lead', 'secondary', 'counter', 'answer', 'arpeggio', 'riff', 'bass', 'ostinato', 'rest'],
        tech: ['legato', 'staccato', 'accents', 'swells', 'octaves', 'trills', 'runs', 'appoggiatura', 'sequences', 'chromatic'] },
      harp:     { n: 'Harp', icon: '🪉', roles: ['auto', 'arpeggio', 'chords', 'lead', 'secondary', 'counter', 'answer', 'harmony2', 'double', 'bass', 'ostinato', 'background', 'rest'],
        tech: ['glissando', 'rolled', 'pedalRing', 'tremolo', 'staccato', 'octaves', 'arpFig', 'runs', 'graces', 'trills', 'appoggiatura'] },
      bowed:    { n: 'Bowed strings', icon: '🎻', roles: ['auto', 'lead', 'solo', 'secondary', 'counter', 'answer', 'harmony2', 'harmony3', 'double', 'background', 'chords', 'arpeggio', 'ostinato', 'riff', 'bass', 'pedal', 'rest'],
        tech: ['legato', 'staccato', 'pizzicato', 'tremolo', 'accents', 'sforzando', 'vibrato', 'vibEnd', 'trills', 'turns', 'graces', 'runs', 'arpFig', 'portamento', 'doubleStops', 'swells', 'fanfare', 'appoggiatura', 'sequences', 'chromatic'] },
      winds:    { n: 'Woodwinds', icon: '🪈', roles: ['auto', 'lead', 'solo', 'secondary', 'counter', 'answer', 'harmony2', 'harmony3', 'double', 'background', 'arpeggio', 'riff', 'ostinato', 'bass', 'pedal', 'rest'],
        tech: ['legato', 'staccato', 'doubleTongue', 'accents', 'vibrato', 'vibEnd', 'trills', 'turns', 'graces', 'runs', 'arpFig', 'scoops', 'falls', 'portamento', 'swells', 'appoggiatura', 'sequences', 'chromatic'] },
      brass:    { n: 'Brass', icon: '🎺', roles: ['auto', 'lead', 'solo', 'secondary', 'counter', 'answer', 'harmony2', 'harmony3', 'double', 'background', 'chords', 'riff', 'ostinato', 'bass', 'pedal', 'rest'],
        tech: ['legato', 'staccato', 'accents', 'sforzando', 'fanfare', 'doubleTongue', 'vibrato', 'vibEnd', 'scoops', 'falls', 'swells', 'trills', 'graces', 'runs', 'portamento', 'appoggiatura', 'sequences'] },
      mallets:  { n: 'Mallets', icon: '🔔', roles: ['auto', 'lead', 'secondary', 'answer', 'double', 'arpeggio', 'ostinato', 'background', 'rest'],
        tech: ['tremolo', 'staccato', 'accents', 'arpFig', 'glissando', 'runs', 'octaves', 'pedalRing', 'graces'] },
      timpani:  { n: 'Timpani', icon: '🥁', roles: ['auto', 'perc', 'bass', 'pedal', 'rest'], tech: ['tremolo', 'accents', 'sforzando'] },
      orchperc: { n: 'Orchestral percussion', icon: '🥁', roles: ['auto', 'perc', 'rest'], tech: ['accents'] },
      drums:    { n: 'Drums / percussion', icon: '🥁', roles: ['auto', 'groove', 'rest'], tech: [] }
    },

    /* ---------------------------------------------------------- TECHNIQUES --
     * The label of every technique (what it does is in maestro-roles.js, TECH).         */
    techniques: {
      legato: 'Legato (slurred)', staccato: 'Staccato / spiccato', accents: 'Accents / marcato', sforzando: 'Sforzando hits',
      vibrato: 'Vibrato on long notes', vibEnd: 'Vibrato at phrase ends', wideVib: 'Wide vibrato',
      graces: 'Grace notes', trills: 'Trills', turns: 'Mordents / turns', runs: 'Fast scale runs', arpFig: 'Arpeggio figures in the line',
      sequences: 'Melodic sequences', chromatic: 'Chromatic approach notes', appoggiatura: 'Appoggiaturas & suspensions (emotion)',
      octaves: 'Octaves', doubleStops: 'Double stops (3rds / 6ths)', tremolo: 'Tremolo (picking / bowing / rolls)',
      pizzicato: 'Pizzicato', portamento: 'Glissando / portamento (slides between notes)', glissando: 'Glissando runs (sweeps)',
      rolled: 'Rolled chords', pedalRing: 'Sustain pedal / let ring', swells: 'Swells (crescendo – diminuendo)', fanfare: 'Fanfare figures',
      doubleTongue: 'Double tonguing (fast repeated notes)',
      bends: 'Bends', slides: 'Slides', hammer: 'Hammer-ons / pull-offs', harmonics: 'Natural harmonics', artHarm: 'Artificial harmonics',
      pinch: 'Pinch harmonics', tapping: 'Tapping', palmMute: 'Palm mute', deadNotes: 'Dead notes (muted)', ghost: 'Ghost notes', sweep: 'Sweep-picked arpeggios',
      melisma: 'Melismas (vocal runs)', scoops: 'Scoops into notes', falls: 'Falls at phrase ends', falsetto: 'Falsetto / head voice (higher)', belt: 'Belted high notes'
    },

    /* --------------------------------------------- ROLE-SPECIFIC CHOICES -- */
    arpPatterns: [['auto', 'Auto'], ['up', 'Up'], ['down', 'Down'], ['updown', 'Up and down'], ['alberti', 'Alberti bass'], ['broken', 'Broken thirds'],
      ['harp', 'Harp-like sweeps (wide)'], ['flowing', 'Flowing (bass + rising 10ths)'], ['cascade', 'Cascades (falling)'], ['pima', 'Fingerpicking p-i-m-a'], ['travis', 'Travis (alternating bass)']],
    chordStyles: [['auto', 'Auto'], ['block', 'Block chords on the rhythm'], ['sustain', 'Sustained (one per chord)'], ['strum', 'Strummed (down / up)'],
      ['power', 'Power chords (palm-muted / open)'], ['inversions', 'Inverted triads (high, voice-led)'], ['passing', 'Chords with passing bass notes'],
      ['fills', 'Chords with melodic fills'], ['chordMelody', 'Chord melody (melody on top of the chords)'], ['boomchick', 'Bass + chord (boom-chick)'],
      ['syncopated', 'Syncopated pop comping'], ['stabs', 'Short stabs (syncopated)'], ['swing', 'Swing / shuffle comping'], ['skank', 'Off-beat skank (reggae / ska)'],
      ['funk', 'Funk 16ths (muted scratches + stabs)'], ['pulse', 'Pulsing repeated chords'], ['rolled', 'Rolled / arpeggiated chords'], ['waltz', 'Waltz / oom-pah'],
      ['stride', 'Stride (bass + chord)'], ['tremolo', 'Tremolo chords']],
    answerWith: [['melody', 'A melodic answer'], ['echo', 'Echo / imitation of the lead'], ['chords', 'Chord stabs'], ['riff', 'A repeated riff figure']],
    riffFollow: [['chords', 'Moves with the chords'], ['key', 'Stays on the key (pedal riff)']],
    pedalNotes: [['1', 'Tonic'], ['5', 'Dominant (more tension)']],
    bassPatterns: [['auto', 'Auto'], ['roots', 'Roots'], ['rootfifth', 'Root – fifth'], ['octaves', 'Octaves'], ['walking', 'Walking bass'], ['arpeggio', 'Arpeggiated'],
      ['syncopated', 'Syncopated (anticipations)'], ['driving', 'Driving 8ths'], ['gallop', 'Gallop'], ['pedal', 'Pedal tone']],
    doubleModes: [['unison', 'Unison'], ['octDown', 'Octave below'], ['octUp', 'Octave above']],
    harmonyPlacement: [['auto', 'Auto (where the instrument sits)'], ['below', 'Below the lead'], ['above', 'Above the lead']],
    grooves: [['auto', 'Auto (the genre groove)'], ['sparse', 'Sparse (intro / verse feel)'], ['half', 'Half-time'], ['full', 'Full (with ghost notes)'],
      ['double', 'Double-time'], ['four', 'Four on the floor'], ['toms', 'Epic toms (tribal / film)'], ['build', 'Build-up (snare roll crescendo)'], ['silent', 'Silent']],
    fills: [['auto', 'Auto'], ['none', 'No fills'], ['end', 'Fill at the end of the section'], ['every4', 'Fill every 4 bars']],
    crashes: [['auto', 'Auto'], ['yes', 'Crash on the first beat'], ['no', 'No crash']],
    percParts: [['auto', 'Auto'], ['hits', 'Hits on the strong beats'], ['rolls', 'Rolls'], ['ostinato', 'Epic ostinato'], ['build', 'Crescendo roll into the next section'],
      ['march', 'March (snare + bass drum)'], ['cymbals', 'Cymbal crashes and swells'], ['film', 'Film hits (bass drum, gong)'], ['triangle', 'Triangle colour']],
    registers: [['auto', 'Auto'], ['low', 'Low'], ['mid', 'Middle'], ['high', 'High'], ['top', 'Very high']],
    dynamics: [['auto', 'Auto'], ['pp', 'pp (very soft)'], ['p', 'p (soft)'], ['mp', 'mp'], ['mf', 'mf'], ['f', 'f (loud)'], ['ff', 'ff (very loud)']],
    shapes: [['auto', 'Auto'], ['steady', 'Steady'], ['cresc', 'Crescendo'], ['dim', 'Diminuendo'], ['swell', 'Swell (up then down)']],
    dynVel: { pp: 38, p: 52, mp: 66, mf: 80, f: 96, ff: 112 },

    /* ------------------------------------------------------------ CLIMATES --
     * The emotional climate of the whole song. energy 0..1, dyn = velocity offset,
     * speed = faster / slower note values for the Maestro parts, appo = appoggiatura rate,
     * color = chord colour for the sections left on Auto, emotion = Symphonic journey.     */
    climates: {
      auto:        { n: 'Auto (the style decides)' },
      calm:        { n: 'Calm / relaxing', energy: .25, dyn: -14, speed: -.25, appo: .25, color: 'add9', emotion: 'serene', perc: .2 },
      dreamy:      { n: 'Dreamy / atmospheric', energy: .3, dyn: -10, speed: -.2, appo: .3, color: 'ninths', emotion: 'serene', perc: .2 },
      tender:      { n: 'Tender / romantic', energy: .35, dyn: -8, speed: -.15, appo: .45, color: 'sevenths', emotion: 'growing', perc: .3 },
      melancholic: { n: 'Melancholic / sad', energy: .35, dyn: -8, speed: -.15, appo: .5, color: 'sevenths', emotion: 'farewell', perc: .3 },
      mysterious:  { n: 'Mysterious / suspense', energy: .35, dyn: -10, speed: -.1, appo: .2, color: 'dark', emotion: 'mystery', perc: .4 },
      hopeful:     { n: 'Hopeful / uplifting', energy: .6, dyn: 0, speed: 0, appo: .3, color: 'add9', emotion: 'growing', perc: .6 },
      joyful:      { n: 'Joyful / bright', energy: .7, dyn: 3, speed: .1, appo: .15, color: 'auto', emotion: 'joyful', perc: .7 },
      epic:        { n: 'Epic / heroic', energy: .9, dyn: 9, speed: .15, appo: .25, color: 'cinematic', emotion: 'triumph', perc: 1 },
      triumphant:  { n: 'Triumphant / glorious', energy: .95, dyn: 10, speed: .1, appo: .2, color: 'cinematic', emotion: 'triumph', perc: 1 },
      tense:       { n: 'Tense / dark (powerful tension)', energy: .85, dyn: 6, speed: .2, appo: .2, color: 'dark', emotion: 'tense', perc: 1 },
      aggressive:  { n: 'Aggressive / high energy', energy: 1, dyn: 11, speed: .3, appo: .05, color: 'auto', emotion: 'tense', perc: 1 }
    },

    /* ------------------------------------------------------------- HARMONY -- */
    chordColors: [['auto', 'Auto (as written)'], ['triads', 'Plain triads'], ['sevenths', '7th chords'], ['ninths', '9th chords (lush)'],
      ['add9', 'add9 / sus2 colour (modern pop, film)'], ['sus', 'Suspended (sus4 → resolution)'], ['jazz', 'Jazz (9ths, 13ths, #11)'],
      ['cinematic', 'Cinematic (add9, maj7, borrowed iv)'], ['dark', 'Dark (minor 9ths, half-diminished, dim7)'], ['gospel', 'Gospel / soul (7sus4, 9ths, 13ths)']],
    harmRhythms: [['auto', 'As written'], ['slow', 'Slow (each chord 2 bars)'], ['fast', 'Fast (passing chords every half bar)']],
    melodyScales: ['auto', 'Ionian (major)', 'Dorian', 'Phrygian', 'Lydian', 'Mixolydian', 'Aeolian (natural minor)', 'Locrian', 'Harmonic Minor', 'Melodic Minor',
      'Phrygian Dominant', 'Major Pentatonic', 'Minor Pentatonic', 'Blues', 'Major Blues', 'Hungarian Minor', 'Whole Tone', 'Diminished'],
    modulations: [['none', 'No key change'], ['up1', 'Last chorus up a half step'], ['up2', 'Last chorus up a whole step'], ['up3', 'Last chorus up a minor 3rd']],
    expressions: [['off', 'Off (exactly as generated)'], ['natural', 'Natural (phrasing and dynamics)'], ['dramatic', 'Dramatic (bigger dynamic arc)']],
    // a universal library of famous progressions (Roman numerals; "a-b" = two chords in a bar, "V/VII" = V over the VII bass)
    progressions: [
      ['I V vi IV', 'Axis — pop anthem', 'major'], ['vi IV I V', 'Sensitive — emotional pop', 'major'], ['I vi IV V', '50s doo-wop', 'major'],
      ['I V vi iii IV I IV V', 'Pachelbel canon', 'major'], ['IVmaj7 V7 iii7 vi', 'Royal road — bittersweet', 'major'], ['I V/VII vi I/V IV I/III ii V', 'Descending bass (Bach)', 'major'],
      ['I iii IV iv', 'Tender — borrowed minor iv', 'major'], ['I III IV iv', 'Bittersweet (III major, iv minor)', 'major'], ['IV V iii vi', 'Hopeful rise', 'major'],
      ['I bVII IV I', 'Mixolydian rock', 'major'], ['I IV I V', 'Folk / country', 'major'], ['I IV vii iii vi ii V I', 'Circle of fifths (baroque)', 'major'],
      ['ii7 V7 Imaj7 Imaj7', 'ii – V – I (jazz)', 'major'], ['Imaj7 vi7 ii7 V7', 'Jazz turnaround', 'major'], ['I bVI bVII I', 'Epic major (film)', 'major'],
      ['i bVII bVI V', 'Andalusian cadence — drama', 'minor'], ['i bVI bIII bVII', 'Epic minor — film / rock', 'minor'], ['i iv bVII bIII', 'Minor circle', 'minor'],
      ['i bVI iv V', 'Dramatic minor', 'minor'], ['i iv V i', 'Classical minor cadence', 'minor'], ['i bII i bII', 'Phrygian tension', 'minor'],
      ['i IV i IV', 'Dorian vamp (soul, Santana)', 'minor'], ['iiø V7 i i', 'Minor ii – V – i', 'minor'], ['i i/bVII i/bVI V', 'Lament bass (passacaglia)', 'minor'],
      ['i bIII bVII iv', 'Melancholic rock', 'minor'], ['i v bVI bIII iv i iv V', 'Minor canon', 'minor'], ['i bVI bVII i', 'Heroic minor', 'minor']
    ],

    /* ------------------------------------------------------------ DYNAMICS -- */
    sectionLevel: { intro: .84, verse: .92, part: .92, pre: .98, chorus: 1.06, bridge: .95, solo: 1.06, outro: .82 },
    roleVel: { lead: 90, solo: 96, secondary: 76, counter: 74, answer: 80, harmony2: 82, harmony3: 76, double: 84, background: 62, chords: 70,
      arpeggio: 66, bass: 86, ostinato: 72, pedal: 60, perc: 84, groove: 100 },
    // note values a role uses when you tick none, and how busy it is (0..1)
    roleValues: { lead: ['h', 'qd', 'q', 'e'], solo: ['e', 's', 'et'], secondary: ['h', 'q', 'e'], counter: ['h', 'q', 'e'], answer: ['q', 'e', 's'],
      background: ['w', 'h'], chords: ['q'], arpeggio: ['e'], bass: ['q', 'e'], ostinato: ['e'], pedal: ['w'], perc: ['q', 'e'] },
    roleSpeed: { lead: .45, solo: .78, secondary: .35, counter: .45, answer: .55, background: .15, chords: .5, arpeggio: .6, bass: .45, ostinato: .6, pedal: .1, perc: .5 },

    /* ------------------------------------------------------------- MELODY --- */
    // cost of a melodic interval (semitones 0..12) between two structural notes: steps are cheap,
    // the tritone and the 7ths are expensive, an octave is a "landmark" leap
    intervalCost: [1.3, 0.25, 0, 0.2, 0.35, 0.65, 2.6, 0.95, 1.6, 1.8, 2.7, 3.2, 1.5],
    contourWeight: 0.32,        // how strongly the line follows its planned contour
    rootPenalty: 0.45,          // the root in the middle of a phrase sounds final: prefer 3rds / 5ths
    appoggiatura: 0.14,         // base rate of appoggiaturas / suspensions (the climate and the technique raise it)
    phraseBars: 4,
    // contour shapes per section type (weights)
    contours: {
      intro: [['descent', 3], ['arch', 2], ['wave', 1]], verse: [['arch', 3], ['wave', 2], ['descent', 2]], part: [['arch', 3], ['wave', 2]],
      pre: [['rise', 4], ['arch', 1]], chorus: [['arch', 4], ['descent', 2], ['rise', 1]], bridge: [['valley', 2], ['wave', 2], ['rise', 2]],
      solo: [['wave', 3], ['rise', 2], ['arch', 2]], outro: [['descent', 4], ['arch', 1]]
    },
    // how far the contour moves (semitones) per section type, and the register lift of the section
    amplitude: { intro: 5, verse: 6, part: 6, pre: 7, chorus: 8, bridge: 7, solo: 11, outro: 5 },
    lift: { intro: -1, verse: 0, part: 0, pre: 2, chorus: 4, bridge: 2, solo: 5, outro: -1 },
    // note speed per section type (choruses sing broader notes, verses are more syllabic, solos fly)
    sectionSpeed: { intro: -0.1, verse: 0.04, part: 0.02, pre: 0.06, chorus: -0.06, bridge: 0, solo: 0.25, outro: -0.15 },

    /* --------------------------------------------------------- EXPRESSION -- */
    expression: {
      natural: { arc: 0.55, phrase: 5, metric: 3, crescBars: 1, fadeBars: 2, humanize: 0.45 },
      dramatic: { arc: 1, phrase: 8, metric: 4, crescBars: 2, fadeBars: 3, humanize: 0.6 }
    },

    /* ------------------------------------------------- ADDED INSTRUMENTS --
     * Instruments the Part Director can add to ANY song (genres, bands, symphonic…).
     * They are written entirely by the Maestro engine with the role you give them.
     * [library instrument, name, function, { default choices of its cells }]               */
    addable: [
      ['Strings', [['Violin Section', 'Violins', 'lead'], ['Solo Violin', 'Solo violin', 'lead'], ['Viola Section', 'Violas', 'counter'], ['Cello Section', 'Cellos', 'counter'],
        ['Contrabass', 'Double basses', 'bass'], ['String Ensemble', 'String pad', 'background']]],
      ['Woodwinds', [['Orchestral Flute', 'Flute', 'answer'], ['Oboe', 'Oboe', 'counter'], ['Clarinet', 'Clarinet', 'secondary'], ['Bassoon', 'Bassoon', 'bass'],
        ['Alto Sax', 'Alto sax', 'answer'], ['Tenor Sax', 'Tenor sax', 'answer']]],
      ['Brass', [['French Horn', 'French horn', 'background'], ['Orchestral Trumpet', 'Trumpet', 'answer'], ['Orchestral Trombone', 'Trombone', 'harmony3'], ['Tuba', 'Tuba', 'bass']]],
      ['Keys & harp', [['Grand Piano', 'Piano', 'arpeggio'], ['Electric Piano', 'Electric piano', 'chords'], ['Organ', 'Organ', 'background'], ['Concert Harp', 'Harp', 'arpeggio'],
        ['Warm Pad', 'Warm pad', 'background'], ['Glockenspiel', 'Glockenspiel', 'answer'], ['Vibraphone', 'Vibraphone', 'arpeggio']]],
      ['Guitars & bass', [['Classical Guitar - Nylon', 'Nylon guitar', 'arpeggio'], ['Acoustic Guitar - Steel', 'Acoustic guitar', 'chords'], ['Electric Guitar - Clean', 'Clean electric guitar', 'arpeggio'],
        ['Electric Guitar - Lead', 'Lead guitar', 'answer'], ['Electric Bass - Finger', 'Electric bass', 'bass'], ['Synth Bass', 'Synth bass', 'bass']]],
      ['Ensemble pads', [['Choir Aah', 'Choir (aah)', 'background'], ['Choir Ooh', 'Choir (ooh)', 'background']]],
      ['Percussion', [['Timpani', 'Timpani', 'perc'], ['Orchestral Percussion', 'Orchestral percussion', 'perc', { perc: 'film' }], ['Studio Kit', 'Epic drums (toms)', 'groove', { groove: 'toms', crash: 'yes' }],
        ['Studio Kit', 'Drum kit', 'groove'], ['Latin Percussion Kit', 'Latin percussion', 'groove', { groove: 'sparse' }]]]
    ]
  };

  /* ============================================================= UTILITIES == */
  const mod12 = n => ((n % 12) + 12) % 12;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const EPS = 1e-6;
  const U = () => SDAW.autogen.util;
  M.mod12 = mod12; M.clamp = clamp;
  /** seeded random generator for one purpose ("label") of a song idea */
  M.rng = (seed, label) => U().makeRand((((seed >>> 0) || 1) ^ U().hash('maestro|' + label)) >>> 0);
  /** weighted pick from [[value, weight], …] */
  M.pickW = (R, list) => R.weighted(list.filter(x => x[1] > 0).length ? list.filter(x => x[1] > 0) : list);

  /* ================================================================ THEORY == */
  /** scales (semitones from the tonic) — the library's scales plus the modes */
  M.SCALES = Object.assign({}, SDAW.SCALES, {
    'Ionian (major)': [0, 2, 4, 5, 7, 9, 11], 'Phrygian': [0, 1, 3, 5, 7, 8, 10], 'Aeolian (natural minor)': [0, 2, 3, 5, 7, 8, 10],
    'Locrian': [0, 1, 3, 5, 6, 8, 10], 'Hungarian Minor': [0, 2, 3, 6, 7, 8, 11], 'Whole Tone': [0, 2, 4, 6, 8, 10], 'Diminished': [0, 2, 3, 5, 6, 8, 9, 11]
  });
  /** pitch classes of a key (+ an optional scale / mode name) */
  M.keyScale = function (root, mode, scaleName) {
    const sc = scaleName && scaleName !== 'auto' && M.SCALES[scaleName] ? M.SCALES[scaleName]
      : mode === 'minor' ? M.SCALES['Natural Minor'] : M.SCALES.Major;
    return sc.map(i => mod12(root + i));
  };

  /** everything a composer needs to know about a chord */
  M.chordInfo = function (ch) {
    const ivs = (ch && ch.intervals) || [0, 4, 7], root = ch ? ch.root : 0;
    const has = i => ivs.some(x => mod12(x) === i && x < 12);
    const third = has(4) ? 4 : has(3) ? 3 : null;
    const fifth = has(7) ? 7 : has(6) ? 6 : has(8) ? 8 : null;
    const seventh = ivs.find(x => x === 10 || x === 11) ?? (ch && ch.type === 'dim7' ? 9 : null);
    const susTone = third === null ? (has(5) ? 5 : has(2) ? 2 : null) : null;
    const core = [0, third, fifth, seventh, susTone].filter(x => x !== null && x !== undefined).map(x => mod12(root + x));
    const pcs = [...new Set(ivs.map(x => mod12(root + x)))];
    const quality = third === 3 && fifth === 6 ? 'dim' : third === 4 && fifth === 8 ? 'aug' : third === 3 ? 'min' : third === null ? 'sus' : seventh === 10 ? 'dom' : 'maj';
    return {
      root, name: ch ? ch.name : '', type: ch ? ch.type : '', pcs, core: [...new Set(core)],
      third: third === null ? null : mod12(root + third), fifth: fifth === null ? null : mod12(root + fifth),
      seventh: seventh === null || seventh === undefined ? null : mod12(root + seventh),
      tensions: pcs.filter(pc => !core.includes(pc)), quality, bass: ch && ch.bass !== undefined ? ch.bass : root
    };
  };
  /** colour notes a melody may hold over a chord (9th, 11th on minor, 13th / 6th on major) */
  M.colorTones = function (info, scale) {
    const c = [mod12(info.root + 2)];
    if (info.quality === 'min') c.push(mod12(info.root + 5));
    if (info.quality === 'maj' || info.quality === 'dom') c.push(mod12(info.root + 9));
    return c.filter(pc => scale.includes(pc) && !info.pcs.includes(pc));
  };
  /**
   * The scale of a moment: the key scale bent to the chord — a chord tone a semitone away
   * from a degree replaces it (G# over E7 in A minor, F# over D7 in C…).
   */
  M.localScale = function (scale, info) {
    const sc = scale.slice();
    const missing = info.pcs.filter(t => !sc.includes(t));
    if (!missing.length) return sc;
    if (sc.length === 7) {
      // a 7-note scale: the chord tone replaces the degree with the same letter (A# over F#7 in B minor replaces A,
      // B♭ over B♭ in C replaces B, C# over A7 in C replaces C)
      let rootL = sc.indexOf(info.root);
      if (rootL < 0) { const up = sc.indexOf(mod12(info.root + 1)), dn = sc.indexOf(mod12(info.root - 1)); rootL = up > 0 ? up : dn >= 0 ? dn : up; }
      const LETTER = [0, 1, 1, 2, 2, 3, 4, 4, 4, 5, 6, 6];
      missing.forEach(t => {
        if (rootL < 0) { sc.push(t); return; }
        const L = (rootL + LETTER[mod12(t - info.root)]) % 7;
        if (!info.pcs.includes(sc[L]) && Math.abs(((sc[L] - t + 18) % 12) - 6) >= 4) sc[L] = t; else if (!sc.includes(t)) sc.push(t);
      });
      return sc;
    }
    missing.forEach(t => {
      const i = sc.findIndex(x => (mod12(x - t) === 1 || mod12(t - x) === 1) && !info.pcs.includes(x));
      if (i >= 0) sc[i] = t; else sc.push(t);
    });
    return [...new Set(sc)];
  };
  /** the nearest pitch to `target` whose pitch class is in pcs, inside lo..hi (widens if needed) */
  M.nearest = function (target, pcs, lo, hi, dir) {
    let best = null, bd = Infinity;
    for (let widen = 0; widen <= 12 && best === null; widen += 12) {
      for (let p = lo - widen; p <= hi + widen; p++) {
        if (!pcs.includes(mod12(p))) continue;
        let d = Math.abs(p - target);
        if (dir && Math.sign(p - target) === -dir && p !== target) d += 0.5;
        if (d < bd) { bd = d; best = p; }
      }
    }
    return best === null ? clamp(Math.round(target), lo, hi) : best;
  };
  /** move `n` steps (signed) along a scale from a pitch (a pitch outside the scale snaps first) */
  M.step = function (p, n, scale) {
    if (!n) return p;
    const dir = Math.sign(n);
    let q = p, k = Math.abs(n);
    if (!scale.includes(mod12(q))) { do { q += dir; } while (!scale.includes(mod12(q))); k--; }
    for (; k > 0; k--) { do { q += dir; } while (!scale.includes(mod12(q))); }
    return q;
  };
  /** signed number of scale steps from a to b */
  M.stepsBetween = function (a, b, scale) {
    if (a === b) return 0;
    const dir = Math.sign(b - a);
    let n = 0, q = a;
    while ((dir > 0 ? q < b : q > b) && n < 40) { q = M.step(q, dir, scale); n += dir; }
    return n;
  };
  /** fold a pitch into lo..hi by octaves */
  M.fold = function (p, lo, hi) { while (p > hi) p -= 12; while (p < lo) p += 12; return p > hi ? p - 12 >= lo - 6 ? p - 12 : p : p; };

  /* ============================================================== HARMONY == */
  /**
   * The chords of a song as a fast reader: at(tick) → chord info, changes(t0, t1) → the
   * chord events inside a span. Uses song.chords (the chord symbols over the score).
   */
  M.harmony = function (song, keyRoot, mode) {
    const evs = (song.chords || []).slice().sort((a, b) => a.tick - b.tick)
      .map(c => ({ tick: c.tick, ch: SDAW.parseChord(c.name) })).filter(x => x.ch)
      .map(x => ({ tick: x.tick, info: M.chordInfo(x.ch) }));
    const fallback = M.chordInfo(SDAW.parseChord(SDAW.NOTE_NAMES[keyRoot] + (mode === 'minor' ? 'm' : '')));
    function index(tick) {
      let lo = 0, hi = evs.length - 1, ans = -1;
      while (lo <= hi) { const m = (lo + hi) >> 1; if (evs[m].tick <= tick + EPS) { ans = m; lo = m + 1; } else hi = m - 1; }
      return ans;
    }
    return {
      events: evs,
      at(tick) { const i = index(tick); return i >= 0 ? evs[i].info : (evs[0] ? evs[0].info : fallback); },
      /** chord events that start inside [t0, t1), plus the chord sounding at t0 */
      spans(t0, t1) {
        const out = [];
        let i = index(t0);
        out.push({ start: t0, info: i >= 0 ? evs[i].info : (evs[0] ? evs[0].info : fallback) });
        for (let k = i + 1; k < evs.length && evs[k].tick < t1 - EPS; k++) if (evs[k].tick > t0 + EPS) out.push({ start: evs[k].tick, info: evs[k].info });
        out.forEach((s, j) => { s.end = j < out.length - 1 ? out[j + 1].start : t1; });
        return out;
      },
      nextChange(tick) { const i = index(tick); return evs[i + 1] ? evs[i + 1].tick : Infinity; }
    };
  };

  /* ========================================================== ENVIRONMENT == */
  /** sections of a song with a stable key "Name#occurrence" (used by the Part Director) */
  M.sectionsOf = function (song) {
    const counts = {};
    const list = (song.sections || []).slice().sort((a, b) => a.start - b.start);
    if (!list.length) return [{ name: 'Song', type: 'part', start: 0, length: song.bars || 8, occ: 1, idx: 0, key: 'Song#1', total: 1 }];
    const out = list.map((s, idx) => {
      const occ = counts[s.name] = (counts[s.name] || 0) + 1;
      return { name: s.name, type: SDAW.autogen.sectionType(s.name), start: s.start, length: s.length, occ, idx, key: s.name + '#' + occ, id: s.id };
    });
    const typeCount = {};
    out.forEach(s => { s.typeOcc = typeCount[s.type] = (typeCount[s.type] || 0) + 1; });
    out.forEach(s => { s.typeTotal = typeCount[s.type]; s.lastOfType = s.typeOcc === s.typeTotal; });
    return out;
  };
  M.sectionKeyList = function (secs) {
    const counts = {};
    return secs.map(s => { const occ = counts[s.name] = (counts[s.name] || 0) + 1; return s.name + '#' + occ; });
  };

  /** the environment every Maestro function works in */
  M.env = function (song, opts, style) {
    opts = opts || {};
    const director = opts.director || {};
    const keyRoot = Math.max(0, SDAW.noteIndex(song.key || 'C'));
    const mode = song.scale === 'minor' ? 'minor' : 'major';
    const B = SDAW.barTicks(song), beat = SDAW.beatTicks(song), compound = SDAW.isCompound(song);
    const climate = CONFIG.climates[director.climate] && director.climate !== 'auto' ? CONFIG.climates[director.climate] : null;
    return {
      song, opts, style: style || (song.style && SDAW.STYLES && SDAW.STYLES[song.style]) || null, director,
      B, beat, compound, keyRoot, mode, scale: M.keyScale(keyRoot, mode),
      H: M.harmony(song, keyRoot, mode), sections: M.sectionsOf(song),
      seed: (song.gen && song.gen.seed) || opts.seed || 1, climate, memory: {}, tempo: song.tempo || 120
    };
  };
  /** metric weight of a position inside the bar (1 = downbeat … 0.08 = a 32nd) */
  M.metric = function (env, at) {
    const { B, beat, compound } = env;
    at = ((at % B) + B) % B;
    if (at < EPS) return 1;
    if (!compound && B === 16 && Math.abs(at - 8) < EPS) return 0.8;
    if (Math.abs(at / beat - Math.round(at / beat)) < EPS) return 0.6;
    if (compound && Math.abs(at / 2 - Math.round(at / 2)) < EPS) return 0.3;
    if (!compound && Math.abs(at / 2 - Math.round(at / 2)) < EPS) return 0.35;
    if (Math.abs(at - Math.round(at)) < EPS) return 0.15;
    return 0.08;
  };
  /** the melody scale of a section (the Part Director's choice, else the key) */
  M.sectionScale = function (env, sec) {
    const h = env.director.harmony || {};
    const name = h.scale && (h.scale[sec.type === 'part' ? 'verse' : sec.type]);
    return M.keyScale(env.keyRoot, env.mode, name && name !== 'auto' ? name : null);
  };

  /* =============================================================== RHYTHM == *
   * A metric tree filled with the allowed note values. spec = {
   *   values: ['q','e'…] · speed 0..1 (busier) · complexity 0..1 (more mixing) · feel ·
   *   rest 0..1 (chance of a rest) · busy(at, len) → factor (counter-melodies breathe with the lead)
   * }                                                                                       */
  const RH = M.rhythm = {};
  RH.prepare = function (values) {
    const keys = (values && values.length ? values : ['q', 'e']).filter(k => CONFIG.values[k]);
    const leaves = new Set(), tuplets = [];
    keys.forEach(k => { const v = CONFIG.values[k]; if (v.tup) tuplets.push(v); else leaves.add(v.t); });
    const lens = [...leaves].concat(tuplets.map(v => v.t));
    return { keys, leaves, tuplets, minT: Math.min(...lens), maxT: Math.max(...lens) };
  };
  /** the ways a node of length L may be divided (meter aware); w = base weight */
  function splitsFor(L, env, feel) {
    const out = [];
    const syn = feel === 'syncopated' ? 2.4 : feel === 'auto' ? 0.7 : feel === 'shuffle' ? 0.2 : 0.3;
    const dot = feel === 'dotted' ? 2.6 : feel === 'auto' ? 0.8 : 0.35;
    const near = (a, b) => Math.abs(a - b) < EPS;
    if (env.compound) {
      if (near(L, env.B) && L > 6 && Math.abs(L / 6 - Math.round(L / 6)) < EPS) out.push({ parts: Array(Math.round(L / 6)).fill(6), w: 1 });
      if (near(L, 6)) out.push({ parts: [2, 2, 2], w: 1 }, { parts: [4, 2], w: 0.8 }, { parts: [2, 4], w: 0.25 * syn }, { parts: [3, 3], w: 0.15 });
    } else {
      if (near(L, 16)) out.push({ parts: [8, 8], w: 1 }, { parts: [12, 4], w: 0.12 * dot }, { parts: [4, 12], w: 0.04 * syn }, { parts: [4, 8, 4], w: 0.14 * syn });
      if (near(L, 12)) out.push({ parts: [4, 4, 4], w: 1 }, { parts: [8, 4], w: 0.4 }, { parts: [4, 8], w: 0.16 * syn });
      if (near(L, 8)) out.push({ parts: [4, 4], w: 1 }, { parts: [6, 2], w: 0.3 * dot }, { parts: [2, 6], w: 0.08 * syn }, { parts: [2, 4, 2], w: 0.25 * syn });
      if (near(L, 4)) {
        out.push({ parts: [2, 2], w: 1 }, { parts: [3, 1], w: 0.3 * dot }, { parts: [1, 3], w: 0.05 * syn + (feel === 'dotted' ? 0.12 : 0) }, { parts: [1, 2, 1], w: 0.2 * syn });
        if (feel === 'shuffle') out.push({ parts: [8 / 3, 4 / 3], tup: 3, w: 4 });
      }
      if (near(L, 20)) out.push({ parts: [12, 8], w: 1 }, { parts: [8, 12], w: 0.6 });          // 5/4
      if (near(L, 28)) out.push({ parts: [16, 12], w: 1 });                                     // 7/4
    }
    if (near(L, 2)) out.push({ parts: [1, 1], w: 1 }, { parts: [1.5, 0.5], w: 0.12 * dot });
    if (near(L, 3)) out.push({ parts: [2, 1], w: 1 }, { parts: [1, 2], w: 0.3 }, { parts: [1, 1, 1], w: 0.6 });
    if (near(L, 1.5)) out.push({ parts: [1, 0.5], w: 1 }, { parts: [0.5, 0.5, 0.5], w: 0.5 });
    if (near(L, 1)) out.push({ parts: [0.5, 0.5], w: 1 });
    if (near(L, 0.5)) out.push({ parts: [0.25, 0.25], w: 1 });
    if (!out.length && L > env.beat + EPS && Math.abs(L / env.beat - Math.round(L / env.beat)) < EPS) out.push({ parts: Array(Math.round(L / env.beat)).fill(env.beat), w: 1 });
    if (!out.length && L > 2 + EPS && Math.abs(L / 2 - Math.round(L / 2)) < EPS) out.push({ parts: Array(Math.round(L / 2)).fill(2), w: 1 });
    return out;
  }
  /**
   * One bar (or any span) of rhythm: [{ at, dur, tup?, rest? }] with `at` relative to the span start.
   * len defaults to a bar. offset = where the span starts inside the bar (for metric weights).
   */
  RH.span = function (env, spec, R, len, offset) {
    const P = spec.P || RH.prepare(spec.values);
    len = len || env.B; offset = offset || 0;
    const feel = spec.feel || 'auto';
    const memo = new Map();
    function realizable(L) {
      const k = Math.round(L * 1000);
      if (memo.has(k)) return memo.get(k);
      memo.set(k, false);
      let ok = [...P.leaves].some(x => Math.abs(x - L) < EPS) || P.tuplets.some(v => Math.abs(v.span - L) < EPS) || (feel === 'shuffle' && Math.abs(L - 4) < EPS && P.tuplets.some(v => v.span === 4));
      if (!ok) ok = splitsFor(L, env, feel).some(sp => !sp.tup && sp.parts.every(realizable));
      memo.set(k, ok);
      return ok;
    }
    // the target mean note length from the speed (busier = shorter)
    const speed = clamp(spec.speed === undefined ? 0.5 : spec.speed, 0, 1);
    const A0 = Math.exp(Math.log(P.maxT) + (Math.log(P.minT) - Math.log(P.maxT)) * speed);
    const cx = clamp(spec.complexity === undefined ? 0.5 : spec.complexity, 0, 1);
    function realize(L, at) {
      const busy = spec.busy ? spec.busy(offset + at, L) : 1;
      const A = A0 * busy * Math.pow(2, (R.next() * 2 - 1) * cx * 1.1);
      const r = Math.log2(L / A);
      const opts = [];
      // a note of length L stays whole with a logistic chance: 50 % when L is √2 × the target length
      const isLeaf = [...P.leaves].some(x => Math.abs(x - L) < EPS);
      const pLeaf = isLeaf ? 1 / (1 + Math.exp(3 * (r - 0.5))) : 0;
      if (isLeaf) opts.push({ kind: 'leaf', w: pLeaf });
      const alts = [];
      P.tuplets.forEach(v => { if (Math.abs(v.span - L) < EPS) alts.push({ kind: 'tup', v, w: 1.4 * Math.exp(-Math.abs(Math.log2(v.t / A)) * 1.2) }); });
      splitsFor(L, env, feel).forEach(sp => {
        if (sp.tup) { if (P.tuplets.length || feel === 'shuffle') alts.push({ kind: 'split', sp, w: sp.w }); return; }
        if (sp.parts.every(realizable)) alts.push({ kind: 'split', sp, w: sp.w });
      });
      const tot = alts.reduce((a, o) => a + o.w, 0);
      alts.forEach(o => { o.w = (isLeaf ? 1 - pLeaf : 1) * o.w / (tot || 1); opts.push(o); });
      if (!opts.length) return [{ at, dur: L }];
      const ch = R.weighted(opts.map(o => [o, Math.max(1e-5, o.w)]));
      if (ch.kind === 'leaf') return [{ at, dur: L }];
      if (ch.kind === 'tup') return [0, 1, 2].map(i => ({ at: at + i * ch.v.t, dur: ch.v.t, tup: 3 }));
      if (ch.sp.tup) { let t = at; return ch.sp.parts.map(p => { const e = { at: t, dur: p, tup: 3 }; t += p; return e; }); }
      let t = at; const out = [];
      ch.sp.parts.forEach(p => { out.push(...realize(p, t)); t += p; });
      return out;
    }
    // a span that is not a whole bar: cut it into beats first
    let evs = [];
    if (Math.abs(len - env.B) < EPS || splitsFor(len, env, feel).length || P.leaves.has(len)) evs = realize(len, 0);
    else { let t = 0; while (t < len - EPS) { const L = Math.min(env.beat, len - t); evs.push(...realize(L, t)); t += L; } }
    // rests (never the first note)
    if (spec.rest) evs.forEach((e, i) => { if (i && R.chance(spec.rest * (e.dur <= 1 ? 0.6 : 1))) e.rest = true; });
    return evs;
  };
  /** a rhythmic variation of a bar: one beat / half bar is written again */
  RH.vary = function (env, spec, R, evs, amount) {
    const out = evs.map(e => Object.assign({}, e));
    const nodes = [];
    const node = Math.abs(env.B - 16) < EPS && amount > 0.5 ? 8 : env.beat;
    for (let s = 0; s < env.B - EPS; s += node) {
      // a node can be rewritten when no note crosses its borders
      const crosses = out.some(e => (e.at < s - EPS && e.at + e.dur > s + EPS) || (e.at < s + node - EPS && e.at + e.dur > s + node + EPS));
      if (!crosses) nodes.push(s);
    }
    if (!nodes.length) return out;
    const s = R.pick(nodes.filter(x => x > 0).length ? nodes.filter(x => x > 0) : nodes);
    const fresh = RH.span(env, spec, R, node, s).map(e => Object.assign(e, { at: e.at + s }));
    return out.filter(e => e.at < s - EPS || e.at >= s + node - EPS).concat(fresh).sort((a, b) => a.at - b.at);
  };
  /** the cadence bar of a phrase: the motif's first half, then a long arrival note (and a breath) */
  RH.cadence = function (env, spec, R, motif, breath) {
    const half = env.compound ? env.B / 2 : Math.abs(env.B - 12) < EPS ? 8 : env.B / 2;
    let arrive = half;
    const keep = motif.filter(e => e.at < half - EPS && !e.rest).map(e => Object.assign({}, e));
    keep.forEach(e => { if (e.at + e.dur > half + EPS) e.dur = half - e.at; });
    if (!keep.length) arrive = 0;
    const end = env.B - (breath ? Math.min(env.beat, breath) : 0);
    const out = keep.filter(e => e.at < arrive - EPS);
    out.push({ at: arrive, dur: Math.max(env.beat / 2, end - arrive), arrival: true });
    return out;
  };
  /** a bar made from the motif's first notes, repeated twice (fragmentation: the "continuation") */
  RH.fragment = function (env, motif) {
    const half = env.B / 2;
    const first = motif.filter(e => e.at < half - EPS).map(e => Object.assign({}, e, { dur: Math.min(e.dur, half - e.at) }));
    if (!first.length) return motif.map(e => Object.assign({}, e));
    return first.concat(first.map(e => Object.assign({}, e, { at: e.at + half })));
  };
  /**
   * The rhythm of a whole phrase (n bars): statement · answer · development · cadence.
   * Returns [[events of bar 0], [bar 1]…]. close: 'cadence' (long last note) | 'none'.
   */
  RH.phrase = function (env, spec, R, n, close, motif) {
    motif = motif || RH.span(env, spec, R);
    const bars = [];
    for (let k = 0; k < n; k++) {
      const last = k === n - 1;
      const pos = n <= 2 ? (k === 0 ? 'statement' : 'cadence') : last ? 'cadence' : ['statement', 'answer', 'develop'][k % 3];
      let b;
      if (last && close !== 'none') b = RH.cadence(env, spec, R, k === 0 ? motif : (R.chance(0.6) ? motif : bars[k - 1] || motif), spec.breath);
      else if (pos === 'statement') b = k === 0 ? motif.map(e => Object.assign({}, e)) : (R.chance(0.7) ? motif.map(e => Object.assign({}, e)) : RH.vary(env, spec, R, motif, 0.4));
      else if (pos === 'answer') b = R.chance(0.45) ? motif.map(e => Object.assign({}, e)) : RH.vary(env, spec, R, motif, 0.3);
      else b = R.chance(0.45) ? RH.fragment(env, motif) : RH.span(env, Object.assign({}, spec, { speed: clamp((spec.speed ?? 0.5) + 0.22, 0, 1) }), R);
      bars.push(b);
    }
    return bars;
  };

  /* ============================================================ CONTOURS == */
  /** contour shapes: position 0..1 in the phrase → -1..1 */
  const SHAPES = {
    arch: x => Math.sin(Math.PI * Math.pow(clamp(x, 0, 1), 0.8)) * 1.1 - 0.15,
    descent: x => 0.8 - x * 1.5,
    rise: x => -0.6 + Math.pow(x, 1.2) * 1.5,
    wave: x => Math.sin(x * Math.PI * 2 + 0.4) * 0.75,
    valley: x => -Math.sin(Math.PI * x) * 0.9 + 0.3,
    flat: () => 0
  };
  M.SHAPES = SHAPES;

  /* ============================================================== MELODY == *
   * composePhrase(env, events, cfg) gives pitches to a list of rhythm events of ONE phrase.
   *   events: [{ start (abs tick), dur, tup?, arrival?, keep? (pitch fixed) }]
   *   cfg: { lo, hi, center, amp, shape, cadence ('final'|'full'|'half'|'open'|'none'),
   *          scale (key/section scale), R, complexity, vocal, avoid(t) → lead pitch or null,
   *          relation ('free'|'below'|'above'), startPitch, peak (max pitch), appo, chromatic,
   *          arp (prefer chord tones), techs (Set), colors (allow 9ths…) }                     */
  function isStrong(env, e) { return M.metric(env, e.start) >= 0.6 || e.dur >= env.beat - EPS || e.arrival; }
  function vertCost(cfg, t, p, strong) {
    if (!cfg.avoid) return 0;
    const L = cfg.avoid(t);
    if (L === null || L === undefined) return 0;
    let c = 0;
    const d = cfg.relation === 'above' ? p - L : cfg.relation === 'free' ? Math.abs(L - p) : L - p;
    if (d < 0) c += 3 + Math.min(4, -d * 0.3);                 // crossing the lead
    if (d === 0) c += 2.2;                                       // unison collision
    const iv = mod12(Math.abs(L - p));
    if (strong && [1, 6, 11].includes(iv)) c += 1.6;            // harsh clashes on strong beats
    else if (strong && [2, 10].includes(iv)) c += 0.5;
    if ([3, 4, 8, 9].includes(iv)) c -= 0.35;                   // 3rds and 6ths: the sweetest
    if (iv === 0 && d > 0) c += 0.5;                             // octaves: hollow
    if (d > 0 && d < 3) c += 0.6;                                // too close below the lead
    return c;
  }
  M.composePhrase = function (env, events, cfg) {
    const n = events.length;
    if (!n) return [];
    const R = cfg.R;
    const lo = cfg.lo, hi = cfg.hi;
    const t0 = cfg.phraseStart !== undefined ? cfg.phraseStart : events[0].start;
    const t1 = cfg.phraseEnd !== undefined ? cfg.phraseEnd : events[n - 1].start + events[n - 1].dur;
    const shape = SHAPES[cfg.shape] || SHAPES.arch;
    const target = t => cfg.center + shape((t - t0) / Math.max(1, t1 - t0)) * cfg.amp;
    const info = events.map(e => env.H.at(e.start));
    const scales = info.map(inf => M.localScale(cfg.scale, inf));
    // structural notes: strong beats, long notes, first and last (and notes fixed by a motif)
    const S = [];
    events.forEach((e, i) => { if (i === 0 || i === n - 1 || e.keep !== undefined || isStrong(env, e)) S.push(i); });
    if (S.length > 3 && cfg.fast) {
      // very busy lines: one structural note per beat is enough
      const kept = []; let lastBeat = -1;
      S.forEach(i => { const b = Math.floor(events[i].start / env.beat); if (i === 0 || i === n - 1 || events[i].keep !== undefined || b !== lastBeat) { kept.push(i); lastBeat = b; } });
      S.length = 0; S.push(...kept);
    }
    const keyRoot = env.keyRoot, lt = mod12(keyRoot - 1);
    const dominantPcs = M.chordInfo({ root: mod12(keyRoot + 7), intervals: [0, 4, 7, 10] }).pcs;
    // candidates of every structural note
    const cands = S.map((i, j) => {
      const e = events[i], inf = info[i];
      if (e.keep !== undefined) return [e.keep];
      let pcs = inf.core.slice();
      const last = i === n - 1 && e.arrival !== false;
      if (cfg.colors && !last) pcs = pcs.concat(M.colorTones(inf, scales[i]));
      if (cfg.scaleTones && !last) pcs = pcs.concat(scales[i]);
      if (last) {
        if (cfg.cadence === 'final' || cfg.cadence === 'full') {
          const tonic = inf.pcs.includes(keyRoot) ? [keyRoot] : [inf.root];
          pcs = cfg.cadence === 'full' && R.chance(0.3) && inf.third !== null ? tonic.concat([inf.third]) : tonic;
        } else if (cfg.cadence === 'half') {
          const open = inf.pcs.filter(pc => pc !== keyRoot && dominantPcs.includes(pc));
          pcs = open.length ? open : inf.core.filter(pc => pc !== keyRoot);
        } else if (cfg.cadence === 'open') pcs = inf.core.filter(pc => pc !== keyRoot && pc !== inf.root).length ? inf.core.filter(pc => pc !== keyRoot && pc !== inf.root) : inf.core;
        if (!pcs.length) pcs = inf.core;
      }
      const list = [];
      for (let p = lo; p <= hi; p++) if (pcs.includes(mod12(p))) list.push(p);
      if (!list.length) list.push(M.nearest(target(e.start), pcs, lo, hi));
      return list;
    });
    // node cost
    const nodeCost = (j, p) => {
      const i = S[j], e = events[i], inf = info[i];
      let c = CONFIG.contourWeight * Math.abs(p - target(e.start));
      const last = i === n - 1;
      if (!last && mod12(p) === inf.root && e.keep === undefined) c += CONFIG.rootPenalty * (e.dur >= env.beat ? 1 : 0.5);
      if (!inf.core.includes(mod12(p)) && e.keep === undefined) c += e.dur >= env.beat ? 0.9 : 0.4;    // colour tones: only now and then
      if (cfg.peak !== undefined && p > cfg.peak) c += (p - cfg.peak) * 2.5;
      if (last && mod12(p) === lt && cfg.cadence !== 'half') c += 2.5;
      if (j === 0 && cfg.startPitch !== undefined) c += Math.abs(p - cfg.startPitch) * 0.45;
      c += vertCost(cfg, e.start, p, isStrong(env, e));
      if (cfg.vocal && (p < lo + 1 || p > hi - 1)) c += 0.8;            // singers avoid the very edges
      return c;
    };
    const ivCost = (a, b, dt) => {
      const iv = Math.abs(b - a);
      let c = iv <= 12 ? CONFIG.intervalCost[iv] : 4 + (iv - 12) * 0.5;
      if (iv >= 5) c *= (1 - 0.35 * (cfg.complexity || 0)) * (dt >= env.B ? 0.7 : 1);
      if (cfg.vocal && iv > 7) c += 1.2;
      return c;
    };
    // 2nd-order dynamic programming: state = (pitch of this note, pitch of the previous note)
    let layer = new Map();                 // key "p|q" → { cost, path }
    cands[0].forEach(p => layer.set(p + '|x', { cost: nodeCost(0, p), path: [p], p, q: null }));
    for (let j = 1; j < S.length; j++) {
      const next = new Map();
      const dt = events[S[j]].start - events[S[j - 1]].start;
      const slope = target(events[S[j]].start) - target(events[S[j - 1]].start);
      cands[j].forEach(p => {
        const nc = nodeCost(j, p);
        layer.forEach(st => {
          let c = st.cost + nc + ivCost(st.p, p, dt);
          const mv = p - st.p;
          if (Math.abs(slope) > 1.5 && mv && Math.sign(mv) !== Math.sign(slope)) c += 0.55;
          if (st.q !== null) {
            const prevMv = st.p - st.q;
            if (!mv && !prevMv) c += 1.8;                                   // three equal notes in a row
            if (Math.abs(prevMv) > 4 && Math.sign(mv) === Math.sign(prevMv) && Math.abs(mv) > 2) c += 1.6;   // a leap goes back by step
            if (Math.abs(prevMv) > 4 && Math.sign(mv) === -Math.sign(prevMv) && Math.abs(mv) <= 2) c -= 0.4;
          }
          if (cfg.peak !== undefined && p >= cfg.peak - 1 && st.path.some(x => x >= cfg.peak - 1)) c += 1.4;   // one peak only
          const key = p + '|' + st.p;
          const old = next.get(key);
          if (!old || c < old.cost) next.set(key, { cost: c, path: null, prev: st, p, q: st.p });
        });
      });
      // keep the best states (beam) to stay fast
      const sorted = [...next.values()].sort((a, b) => a.cost - b.cost).slice(0, 160);
      layer = new Map();
      sorted.forEach(st => { st.path = st.prev.path.concat([st.p]); delete st.prev; layer.set(st.p + '|' + st.q, st); });
    }
    let best = null;
    layer.forEach(st => { if (!best || st.cost < best.cost) best = st; });
    const skel = best.path;
    const pitches = new Array(n).fill(null);
    S.forEach((i, j) => { pitches[i] = skel[j]; });
    // surface notes: travel from one structural note to the next
    for (let j = 0; j < S.length - 1; j++) {
      const a = S[j], b = S[j + 1];
      if (b - a <= 1) continue;
      const path = M.fill(env, events.slice(a + 1, b), pitches[a], pitches[b], scales.slice(a + 1, b), info.slice(a + 1, b), cfg);
      path.forEach((p, k) => { pitches[a + 1 + k] = p; });
    }
    // notes out of range (rare): fold
    for (let i = 0; i < n; i++) if (pitches[i] !== null) pitches[i] = clamp(pitches[i] < lo - 2 || pitches[i] > hi + 2 ? M.fold(pitches[i], lo, hi) : pitches[i], lo - 2, hi + 2);
    return events.map((e, i) => ({ start: e.start, dur: e.dur, tup: e.tup, pitch: pitches[i], strong: S.includes(i), arrival: !!e.arrival }));
  };

  /**
   * The surface between two structural notes pa → pb: steps of the scale (passing notes),
   * neighbours and turns when there are more notes than steps, arpeggio leaps when the
   * distance is too large. Long surface notes on a beat become chord tones.
   */
  M.fill = function (env, evs, pa, pb, scales, infos, cfg) {
    const R = cfg.R, n = evs.length, out = [];
    const sc0 = scales[0];
    const D = M.stepsBetween(pa, pb, sc0);
    const moves = n + 1;
    const arp = cfg.arp && R.chance(0.7);
    if (arp || Math.abs(D) > moves * 2) {
      // arpeggio: chord tones on a straight line from pa to pb
      for (let k = 0; k < n; k++) {
        const x = (k + 1) / moves, t = pa + (pb - pa) * x + (arp && Math.abs(pb - pa) < 3 ? (k % 2 ? -3 : 3) : 0);
        out.push(M.nearest(t, infos[k].core, cfg.lo - 2, cfg.hi + 2));
      }
      return out;
    }
    // a walk of n+1 moves of -2..2 scale steps that reaches pb exactly (enclosures, turns, overshoots)
    const steps = [];
    let d = D;
    const style = R.weighted([['pass', 3], ['over', 1.2 + (cfg.complexity || 0)], ['enclose', 0.8], ['neighbor', 1]]);
    for (let m = 0; m < moves; m++) {
      const rem = moves - m;
      const opts = [];
      [-2, -1, 0, 1, 2].forEach(s => {
        const after = d - s;
        if (Math.abs(after) > 2 * (rem - 1)) return;                 // could not arrive any more
        if (rem === 1 && after !== 0) return;
        let w = 0.4;
        const toward = Math.sign(s) === Math.sign(d) && d !== 0;
        if (Math.abs(s) === 1) w = toward ? 3 : 1;
        if (Math.abs(s) === 2) w = toward ? 0.8 + (cfg.complexity || 0) : 0.25;
        if (s === 0) w = cfg.vocal ? 0.6 : 0.2;
        if (style === 'over' && m === moves - 2 && !toward && d === 0) w += 2;
        if (style === 'enclose' && rem === 2 && Math.abs(after) === 1) w += 2;
        if (style === 'neighbor' && Math.abs(d) <= 1 && m < moves - 1) w += Math.abs(s) === 1 ? 1.5 : 0;
        if (rem === 1 && Math.abs(s) === 1) w += 2;                    // step into the target
        if (steps.length && steps[steps.length - 1] === 0 && s === 0) w *= 0.1;
        opts.push([s, w]);
      });
      const s = opts.length ? R.weighted(opts) : Math.sign(d) * Math.min(2, Math.abs(d));
      steps.push(s); d -= s;
    }
    let p = pa;
    for (let k = 0; k < n; k++) {
      p = M.step(p, steps[k], scales[k]);
      const e = evs[k];
      // a long surface note on a beat must be a chord tone (counterpoint rule)
      if ((e.dur >= env.beat - EPS || (M.metric(env, e.start) >= 0.6 && e.dur >= env.beat / 2)) && !infos[k].pcs.includes(mod12(p))) p = M.nearest(p, infos[k].core, cfg.lo - 2, cfg.hi + 2, Math.sign(steps[k]) || 1);
      // a chromatic approach note into the next structural note
      if (k === n - 1 && cfg.chromatic && e.dur <= 2 && R.chance(0.45)) p = pb + (p >= pb ? 1 : -1);
      out.push(p);
    }
    return out;
  };

  /**
   * Expressive devices on a composed phrase (notes: [{start, dur, pitch, strong, tup}]):
   *   appoggiatura  a strong long note starts one step ABOVE (a leaning dissonance) and resolves
   *   suspension    the previous note is held over the chord change and resolves down by step
   *   anticipation  the arrival note comes an 8th early (pop / Latin phrasing)
   * Returns the new note list.
   */
  M.emote = function (env, notes, cfg) {
    const R = cfg.R, rate = cfg.appo || 0, out = [];
    notes.forEach((n, i) => {
      const prev = out[out.length - 1];
      const inf = env.H.at(n.start), sc = M.localScale(cfg.scale, inf);
      const long = n.dur >= env.beat - EPS && !n.tup;
      if (rate > 0 && long && n.strong && i > 0 && !n.fixed && inf.pcs.includes(mod12(n.pitch)) && R.chance(rate * (n.arrival ? 0.8 : 0.55))) {
        const upper = M.step(n.pitch, 1, sc);
        const lower = M.step(n.pitch, -1, sc);
        const lean = R.chance(0.78) ? upper : lower;
        const prepared = prev && prev.pitch === lean && Math.abs(prev.start + prev.dur - n.start) < EPS;
        if (!inf.pcs.includes(mod12(lean)) && lean <= cfg.hi + 1 && Math.abs(lean - n.pitch) <= 2) {
          const first = Math.min(n.dur / 2, env.beat * (n.dur >= env.beat * 3 ? 2 : 1));
          if (prepared && prev.dur >= 1) {
            // suspension: the held note goes on over the change, then falls to the chord tone
            out.push({ start: n.start, dur: first, pitch: lean, tie: true, susp: true, tup: n.tup });
          } else out.push({ start: n.start, dur: first, pitch: lean, appo: true, tup: n.tup });
          out.push(Object.assign({}, n, { start: n.start + first, dur: n.dur - first, strong: false, resolution: true }));
          return;
        }
      }
      out.push(Object.assign({}, n));
    });
    // anticipation of phrase arrivals (syncopated styles)
    if (cfg.anticipate) {
      for (let i = 1; i < out.length; i++) {
        const n = out[i], p = out[i - 1];
        if (!n.arrival || !R.chance(cfg.anticipate)) continue;
        const shift = env.beat / 2;
        if (p.dur > shift + EPS && Math.abs(p.start + p.dur - n.start) < EPS) { p.dur -= shift; n.start -= shift; n.dur += shift; }
      }
    }
    return out;
  };

  /**
   * The phrases of a section and their cadences (a period: open – closed; the end of the
   * section prepares what comes next) and their place in the form (A A2 B A3).
   */
  M.phrasePlan = function (env, o, R) {
    const { sec } = o;
    const pb = o.phraseBars || (sec.length >= 8 ? CONFIG.phraseBars : sec.length >= 4 ? (sec.length % 4 === 0 ? 4 : 2) : sec.length);
    const phrases = [];
    for (let b = 0; b < sec.length; b += pb) phrases.push({ bar: sec.start + b, n: Math.min(pb, sec.length - b), i: phrases.length });
    phrases.forEach((ph, i) => {
      const last = i === phrases.length - 1;
      if (last) ph.cad = o.final ? 'final' : (sec.type === 'pre' || sec.type === 'intro' || sec.type === 'bridge' || (o.nextType === 'chorus' && sec.type !== 'verse')) ? 'half' : 'full';
      else ph.cad = i % 2 === 0 ? 'half' : (R.chance(0.7) ? 'full' : 'open');
      if (o.cadence && last) ph.cad = o.cadence;
      ph.form = i === 0 ? 'A' : i % 4 === 1 ? 'A2' : i % 4 === 2 ? 'B' : 'A3';
    });
    return phrases;
  };
  /** the memory key of a section theme (same type + length + chords = the same music) */
  M.memoryKey = function (env, o) {
    const sec = o.sec, B = env.B;
    const chordSig = env.H.spans(sec.start * B, (sec.start + sec.length) * B).map(s => Math.round((s.start - sec.start * B) * 4) + ':' + s.info.name).join(',');
    return (o.memoryKey || o.seedLabel || 'mel') + '|' + sec.type + '|' + sec.length + '|' + chordSig;
  };
  /** a remembered theme placed in a new section (the last chorus lifts its climax a step) */
  M.recall = function (env, o, mem) {
    const sec = o.sec, B = env.B;
    const notes = mem.map(n => Object.assign({}, n, { start: n.start + sec.start * B }));
    if (sec.type === 'chorus' && sec.lastOfType && sec.typeTotal > 1 && notes.length) {
      const peak = Math.max(...notes.map(n => n.pitch));
      notes.forEach(n => {
        if (n.pitch !== peak || n.dur < env.beat) return;
        const inf = env.H.at(n.start), sc = M.localScale(o.scale || env.scale, inf);
        for (const k of [1, 2]) { const up = M.step(n.pitch, k, sc); if (up <= o.hi + 2 && inf.pcs.includes(mod12(up))) { n.pitch = up; break; } }
      });
    }
    return notes;
  };
  /**
   * Pitches for planned phrases (each phrase carries its rhythm: ph.rhythm = [[{at, dur, tup, rest, arrival}] per bar]).
   * A2 / A3 phrases begin like A (motif transfer, re-fitted to the chords; A3 may be a sequence a step higher).
   */
  M.pitchPhrases = function (env, phrases, o, R) {
    const B = env.B, sec = o.sec, techs = o.techs || new Set();
    const shapes = CONFIG.contours[sec.type] || CONFIG.contours.verse;
    const baseShape = o.shape || M.pickW(R, shapes);
    const climaxPhrase = phrases.length >= 3 ? phrases.length - 2 : phrases.length - 1;
    const scale = o.scale || env.scale;
    const notes = [];
    let lastPitch = o.startPitch;
    phrases.forEach((ph, pi) => {
      const evs = [];
      (ph.rhythm || []).forEach((bar, k) => bar.forEach(e => { if (!e.rest) evs.push({ start: (ph.bar + k) * B + e.at, dur: e.dur, tup: e.tup, arrival: !!e.arrival, tech: e.tech }); }));
      if (!evs.length) { ph.notes = []; return; }
      evs.forEach(e => { const end = (Math.floor(e.start / B + EPS) + 1) * B; if (e.start + e.dur > end + EPS) e.dur = end - e.start; });
      const first = phrases[0].notes;
      if ((ph.form === 'A2' || ph.form === 'A3') && first && first.length && phrases[0].rhythmKey === ph.rhythmKey) {
        const shift = (ph.bar - phrases[0].bar) * B;
        const half = Math.max(1, Math.floor(Math.min(ph.n, phrases[0].n) / 2)) * B;
        const seq = ph.form === 'A3' && (techs.has('sequences') ? R.chance(0.7) : R.chance(0.2)) ? 1 : 0;
        const copied = first.filter(n => n.start - phrases[0].bar * B < half - EPS && !n.resolution);
        const copyEnd = ph.bar * B + half;
        const keepEvs = copied.map(n => {
          const st = n.start + shift, inf = env.H.at(st), sc = M.localScale(scale, inf);
          let p = seq ? M.step(n.pitch, seq, sc) : n.pitch;
          if ((n.strong || n.dur >= env.beat) && !inf.pcs.includes(mod12(p))) p = M.nearest(p, inf.core, o.lo, o.hi);
          else if (!sc.includes(mod12(p))) p = M.nearest(p, sc, o.lo, o.hi);
          return { start: st, dur: n.dur, tup: n.tup, keep: p, tech: n.tech };
        }).filter(e => e.start < copyEnd - EPS);
        const rest = evs.filter(e => e.start >= copyEnd - EPS);
        if (keepEvs.length && rest.length) { evs.length = 0; evs.push(...keepEvs, ...rest); }
      }
      const amp = (o.amp || CONFIG.amplitude[sec.type] || 6) * (pi === climaxPhrase ? 1.25 : 1);
      const shape = ph.form === 'B' && !o.shape ? M.pickW(R, [['rise', 2], ['wave', 2], ['valley', 1], [baseShape, 1]])
        : pi === phrases.length - 1 && ph.cad !== 'half' && !o.shape ? M.pickW(R, [['descent', 2], [baseShape, 2]]) : baseShape;
      const cfg = {
        R, lo: o.lo, hi: o.hi, center: o.center + (ph.form === 'B' ? (R.chance(0.5) ? 2 : -2) : 0), amp, shape, cadence: ph.cad,
        scale, complexity: o.complexity, vocal: o.vocal, avoid: o.avoid, relation: o.relation,
        startPitch: lastPitch, peak: o.peak, chromatic: techs.has('chromatic'), arp: techs.has('arpFig') || o.arp, colors: o.colors,
        phraseStart: ph.bar * B, phraseEnd: (ph.bar + ph.n) * B, fast: !!o.fast, scaleTones: o.scaleTones
      };
      let line = M.composePhrase(env, evs, cfg);
      line.forEach((n, i) => { if (evs[i] && evs[i].tech) n.tech = Object.assign({}, evs[i].tech); if (evs[i] && evs[i].keep !== undefined) n.fixed = true; });
      const appo = (o.appo !== undefined ? o.appo : CONFIG.appoggiatura) * (techs.has('appoggiatura') ? 2 : 1);
      line = M.emote(env, line, Object.assign({}, cfg, { appo, anticipate: o.anticipate || 0 }));
      ph.notes = line;
      if (line.length) lastPitch = line[line.length - 1].pitch;
      notes.push(...line);
    });
    return notes;
  };

  /**
   * A whole section of melody for one track (lead, secondary, counter, solo…).
   *  o = { sec, lo, hi, center, amp, values, speed, complexity, feel, techs, seedLabel, memoryKey,
   *        avoid(t), relation, appo, vocal, rest, breath, phraseBars, scale, final, nextType,
   *        colors, busy(at, len), peak, fresh (do not reuse the theme), anticipate, fast }
   * Returns absolute notes [{ start, dur, pitch, tup, strong, arrival, appo, resolution… }].
   */
  M.composeSection = function (env, o) {
    const R = M.rng(env.seed, (o.seedLabel || 'mel') + '|' + o.sec.type + '|' + (o.uniqueBy || ''));
    const memKey = M.memoryKey(env, o);
    if (env.memory[memKey] && !o.fresh) return M.recall(env, o, env.memory[memKey]);
    const P = RH.prepare(o.values);
    const spec = { P, values: o.values, speed: o.speed, complexity: o.complexity, feel: o.feel, rest: o.rest || 0, breath: o.breath, busy: o.busy };
    if (o.fast === undefined) o = Object.assign({}, o, { fast: P.minT <= 1 && (o.speed ?? 0.5) > 0.55 });
    const phrases = M.phrasePlan(env, o, R);
    const motif0 = RH.span(env, spec, R);
    const motifB = RH.span(env, Object.assign({}, spec, { speed: clamp((o.speed ?? 0.5) + 0.12, 0, 1) }), R);
    phrases.forEach(ph => {
      const motif = ph.form === 'B' ? motifB : motif0;
      ph.rhythmKey = ph.form === 'B' ? 'B' : 'A';
      ph.rhythm = RH.phrase(env, spec, R, ph.n, ph.cad === 'none' ? 'none' : 'cadence', motif);
    });
    // the 2nd phrase begins with the rhythm of the first (so the motif can be transferred)
    phrases.forEach(ph => {
      if ((ph.form === 'A2' || ph.form === 'A3') && phrases[0].rhythm) {
        const h = Math.max(1, Math.floor(Math.min(ph.n, phrases[0].n) / 2));
        for (let k = 0; k < h; k++) ph.rhythm[k] = phrases[0].rhythm[k].map(e => Object.assign({}, e, { arrival: false }));
      }
    });
    const notes = M.pitchPhrases(env, phrases, o, R);
    env.memory[memKey] = notes.map(n => Object.assign({}, n, { start: n.start - o.sec.start * env.B }));
    return notes;
  };

  /** velocity of composed notes: metric accents + the contour (high notes sing louder) */
  M.velocities = function (env, notes, base, spread) {
    if (!notes.length) return notes;
    spread = spread === undefined ? 1 : spread;
    const mean = notes.reduce((a, n) => a + n.pitch, 0) / notes.length;
    notes.forEach(n => {
      const met = M.metric(env, n.start);
      let v = base + (met >= 1 ? 6 : met >= 0.6 ? 3 : met <= 0.15 ? -5 : 0) + (n.pitch - mean) * 0.7 * spread;
      if (n.appo || n.susp) v += 6;
      if (n.resolution) v -= 7;
      n.vel = Math.round(clamp(v, 28, 124));
    });
    return notes;
  };
})(window.SDAW);
