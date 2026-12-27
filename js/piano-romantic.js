/* =============================================================================
 *  PIANO-ROMANTIC.JS — the solo piano engine of "Classical · Piano · Virtuoso Romantic piano"
 *  -----------------------------------------------------------------------------------------
 *  0.1.70 (Roberto, 25-dic-2026): "every time I generate a song it is the same song". The old
 *  type used one fixed left-hand figure, one fixed right-hand figure, three progressions, A minor
 *  and 98 BPM for every idea. This engine writes a NEW piece for every idea (seed).
 *
 *  Roberto gave a list of the pieces he wants it to SOUND like (Chopin nocturnes and waltzes,
 *  Beethoven's Moonlight / Pathétique / Für Elise, Liszt's Liebesträume, Debussy, Satie, Schumann,
 *  Schubert, Brahms, Rachmaninoff, Tchaikovsky, Mendelssohn, Grieg, Bach, Mozart, and today's
 *  neoclassical pianists). They are REFERENCES FOR THE SOUND, not pieces to copy: nothing here is
 *  taken from any of them. The engine knows the TYPES of romantic piano piece those works belong
 *  to (nocturne, sonata, waltz, impromptu, prelude, love song, impressionist piece, gymnopédie,
 *  modern neoclassical piece, barcarolle, ballade, baroque prelude, festive dance, elegy) and how
 *  each one is built: its meters and tempos, its usual keys, its left-hand patterns, its kind of
 *  melody, its ornaments, its harmony and its form. Every theme, rhythm, progression and run is
 *  generated from those rules and the idea number.
 *
 *  Per idea (seed), unless chosen in the panel: the piece type, the key and mode, the tempo, the
 *  meter, the form, the progressions of each section, the two themes (rhythm + melodic shape),
 *  the left-hand pattern of each section, the ornaments, the cadenza and the ending.
 *
 *  Engine interface (like romantic.js / christmas.js / flamenco.js): P.prepare · P.settings ·
 *  P.controls · P.arrange · P.chooseHarmony · P.harmonicFamily · P.meterOf · P.varyDefaults.
 *  It hooks itself into SDAW.songgen.chamberEngine, SDAW.classical.arrange / controls and
 *  SDAW.concert.chamber (which used to rewrite this type's piano part). No edits in those files.
 *  Load order: after classical.js, songgen.js and concert-styles.js.
 *  Only this song type changes: every other style and type generates exactly what it did.
 * ============================================================================= */
(function (SDAW) {
  'use strict';

  /* ================================================================== CONFIG == */
  const CONFIG = {
    styleName: 'Classical',
    typeId: 'virtuosoPiano',
    typeName: 'Piano · Virtuoso Romantic piano',
    // velocities of the dynamic levels (MIDI 1-127)
    dyn: { ppp: 30, pp: 40, p: 52, mp: 63, mf: 75, f: 88, ff: 101, fff: 112 },
    // the melody sounds this much louder than the accompaniment
    melodyLift: 12,
    // keyboard ranges (MIDI): right-hand melody, left hand, bass notes
    rh: [57, 98], lh: [24, 67], bass: [26, 50],
    // the panel choices
    keepChoices: [['vary', 'Vary with each idea'], ['keep', 'Keep the key and tempo I set']],
    virtuosity: [['auto', 'Follow the piece type'], ['gentle', 'Gentle (few runs)'], ['brilliant', 'Brilliant (more runs and cadenzas)']],
    ornaments: [['auto', 'Follow the piece type'], ['few', 'Few ornaments'], ['many', 'Many ornaments (turns, trills, runs)']],
    /* ---- THE PIECE TYPES ----
     *  w        how often "Vary with each idea" picks it
     *  meters   [meter, weight]                tempo [lowest, highest] BPM (quarter notes, as in the whole program)
     *  minor    share of minor-key ideas        keys  usual piano keys (semitones from C)
     *  harmony  the progression family          form  the form family
     *  lh / rh  the left-hand pattern and the right-hand writing of each role of the form
     *           (a list = one is picked per idea)
     *  dyn      the dynamic level of each role
     *  orn      ornament level 0-1               runs  virtuoso runs 0-1
     *  center   middle of the melody register (MIDI)
     *  roles: intro · A (theme) · A2 (theme answer) · B (contrast) · cad (cadenza) · climax (theme return) · coda */
    types: {
      nocturne: {
        n: 'Nocturne', d: 'singing melody over wide left-hand arpeggios, turns and fioritura runs', w: 4,
        meters: [['12/8', 3], ['4/4', 2], ['6/8', 1]], tempo: [52, 72], minor: .5,
        keys: { major: [3, 1, 8, 6, 4, 11], minor: [1, 4, 6, 8, 3, 10] }, harmony: 'romantic', form: 'romantic',
        lh: { intro: 'nocturne', A: 'nocturne', A2: 'nocturne', B: ['nocturne', 'triplets', 'harp'], cad: 'sustain', climax: ['octaveArp', 'nocturne'], coda: 'nocturne' },
        rh: { intro: ['none', 'cantabile'], A: 'cantabile', A2: 'cantabile', B: ['cantabile', 'chordal'], cad: 'cadenza', climax: 'octaves', coda: 'cantabile' },
        dyn: { intro: 'p', A: 'p', A2: 'mp', B: 'mf', cad: 'f', climax: 'f', coda: 'pp' }, orn: .85, runs: .7, center: 75
      },
      moonlight: {
        n: 'Dark sonata', d: 'slow triplet arpeggios, deep bass octaves and a sparse, solemn melody', w: 3,
        meters: [['4/4', 3], ['2/4', 1]], tempo: [50, 64], minor: .9,
        keys: { major: [1, 4, 3], minor: [1, 8, 2, 9, 7, 0, 5] }, harmony: 'dark', form: 'sonata',
        lh: { intro: 'triplets', A: 'triplets', A2: 'triplets', B: ['triplets', 'crossTriplets'], cad: 'triplets', climax: 'triplets', coda: 'triplets' },
        rh: { intro: 'none', A: 'sparse', A2: 'sparse', B: ['cantabile', 'sparse'], cad: 'sparse', climax: 'octaves', coda: 'sparse' },
        dyn: { intro: 'pp', A: 'p', A2: 'p', B: 'mp', cad: 'mf', climax: 'mf', coda: 'pp' }, orn: .1, runs: .1, center: 72
      },
      cantabile: {
        n: 'Sonata cantabile', d: 'a hymn-like singing theme over flowing sixteenths', w: 2,
        meters: [['4/4', 3], ['2/4', 1]], tempo: [54, 72], minor: .25,
        keys: { major: [8, 3, 0, 5, 1, 10], minor: [0, 5, 7, 2] }, harmony: 'classical', form: 'romantic',
        lh: { intro: 'flowing', A: 'flowing', A2: 'flowing', B: ['triplets', 'flowing'], cad: 'sustain', climax: 'flowing', coda: 'flowing' },
        rh: { intro: 'none', A: 'cantabile', A2: 'chordal', B: 'cantabile', cad: 'cadenza', climax: 'chordal', coda: 'cantabile' },
        dyn: { intro: 'p', A: 'mp', A2: 'mp', B: 'mf', cad: 'f', climax: 'f', coda: 'p' }, orn: .35, runs: .3, center: 72
      },
      bagatelle: {
        n: 'Bagatelle / rondo', d: 'a playful motif in sixteenths that keeps coming back, with contrasting episodes', w: 3,
        meters: [['6/8', 2], ['3/4', 2], ['2/4', 1]], tempo: [60, 84], minor: .75,
        keys: { major: [0, 5, 7, 2, 10], minor: [9, 4, 2, 7, 0] }, harmony: 'classical', form: 'rondo',
        lh: { intro: 'brokenUp', A: 'brokenUp', A2: 'brokenUp', B: ['alberti', 'brokenUp', 'block'], cad: 'sustain', climax: 'brokenUp', coda: 'brokenUp' },
        rh: { intro: 'oscillate', A: 'oscillate', A2: 'oscillate', B: ['cantabile', 'chordal'], cad: 'cadenza', climax: 'oscillate', coda: 'oscillate' },
        dyn: { intro: 'p', A: 'p', A2: 'mp', B: 'mf', cad: 'f', climax: 'mf', coda: 'pp' }, orn: .3, runs: .45, center: 76
      },
      waltz: {
        n: 'Romantic waltz', d: 'oom-pah-pah left hand, a lilting melody with grace notes and runs, a trio in another key', w: 3,
        meters: [['3/4', 1]], tempo: [126, 168], minor: .55,
        keys: { major: [3, 8, 1, 6, 10, 4], minor: [9, 1, 4, 11, 6, 2] }, harmony: 'romantic', form: 'waltz',
        lh: { intro: 'waltz', A: 'waltz', A2: 'waltz', B: ['waltz', 'nocturne'], cad: 'sustain', climax: 'waltz', coda: 'waltz' },
        rh: { intro: ['none', 'cantabile'], A: 'cantabile', A2: 'cantabile', B: 'cantabile', cad: 'cadenza', climax: 'octaves', coda: 'cantabile' },
        dyn: { intro: 'p', A: 'mp', A2: 'mf', B: 'p', cad: 'f', climax: 'f', coda: 'p' }, orn: .6, runs: .55, center: 77
      },
      impromptu: {
        n: 'Impromptu', d: 'fast swirling runs over cross-rhythm arpeggios, a slow singing middle section', w: 3,
        meters: [['4/4', 2], ['12/8', 1]], tempo: [104, 144], minor: .7,
        keys: { major: [3, 8, 1, 6], minor: [1, 6, 8, 3, 9, 4] }, harmony: 'romantic', form: 'impromptu',
        lh: { intro: 'crossTriplets', A: 'crossTriplets', A2: 'crossTriplets', B: ['nocturne', 'triplets'], cad: 'sustain', climax: 'crossTriplets', coda: 'crossTriplets' },
        rh: { intro: 'figuration', A: 'figuration', A2: 'figuration', B: 'cantabile', cad: 'cadenza', climax: 'figuration', coda: 'figuration' },
        dyn: { intro: 'mf', A: 'mf', A2: 'f', B: 'p', cad: 'ff', climax: 'f', coda: 'pp' }, orn: .5, runs: 1, center: 76
      },
      prelude: {
        n: 'Prelude with a repeated note', d: 'a calm melody over a steady repeated note, a dark middle section', w: 2,
        meters: [['4/4', 1]], tempo: [56, 76], minor: .45,
        keys: { major: [1, 8, 3, 6], minor: [1, 8, 4, 11] }, harmony: 'romantic', form: 'prelude',
        lh: { intro: 'pedal', A: 'pedal', A2: 'pedal', B: ['pedal', 'block'], cad: 'pedal', climax: 'pedal', coda: 'pedal' },
        rh: { intro: 'none', A: 'cantabile', A2: 'cantabile', B: 'chordal', cad: 'chordal', climax: 'cantabile', coda: 'sparse' },
        dyn: { intro: 'p', A: 'p', A2: 'mp', B: 'f', cad: 'f', climax: 'mp', coda: 'pp' }, orn: .4, runs: .25, center: 72
      },
      liebestraum: {
        n: 'Love dream', d: 'a warm melody wrapped in harp-like arpeggios, a passionate climax and cadenzas', w: 3,
        meters: [['6/8', 2], ['4/4', 1]], tempo: [56, 76], minor: .15,
        keys: { major: [8, 3, 1, 5, 6], minor: [5, 0, 10] }, harmony: 'romantic', form: 'romantic',
        lh: { intro: 'harp', A: 'harp', A2: 'harp', B: ['harp', 'octaveArp'], cad: 'sustain', climax: 'octaveArp', coda: 'harp' },
        rh: { intro: ['none', 'cantabile'], A: 'cantabile', A2: 'cantabile', B: 'chordal', cad: 'cadenza', climax: 'octaves', coda: 'cantabile' },
        dyn: { intro: 'p', A: 'mp', A2: 'mf', B: 'f', cad: 'f', climax: 'ff', coda: 'pp' }, orn: .55, runs: .85, center: 74
      },
      impressionist: {
        n: 'Impressionist piece', d: 'moonlit colours: rich seventh and ninth chords, flowing arpeggios, floating melody', w: 3,
        meters: [['9/8', 2], ['3/4', 2], ['6/8', 1], ['4/4', 1]], tempo: [50, 72], minor: .2,
        keys: { major: [1, 4, 6, 3, 8], minor: [1, 4, 9] }, harmony: 'impressionist', form: 'romantic',
        lh: { intro: ['harp', 'rolled'], A: ['harp', 'nocturne'], A2: 'harp', B: ['harp', 'rolled'], cad: 'harp', climax: 'octaveArp', coda: 'rolled' },
        rh: { intro: ['none', 'sparse'], A: 'cantabile', A2: ['chordal', 'cantabile'], B: 'cantabile', cad: 'cadenza', climax: 'octaves', coda: 'sparse' },
        dyn: { intro: 'pp', A: 'p', A2: 'mp', B: 'mp', cad: 'mf', climax: 'f', coda: 'ppp' }, orn: .3, runs: .5, center: 76
      },
      gymnopedie: {
        n: 'Gymnopédie', d: 'slow 3/4, a low note and a floating chord in every bar, a simple melancholy melody', w: 2,
        meters: [['3/4', 1]], tempo: [60, 78], minor: .5,
        keys: { major: [7, 2, 5, 0], minor: [2, 4, 9, 11] }, harmony: 'gymnopedie', form: 'gymnopedie',
        lh: { intro: 'gymno', A: 'gymno', A2: 'gymno', B: 'gymno', cad: 'gymno', climax: 'gymno', coda: 'gymno' },
        rh: { intro: 'none', A: 'sparse', A2: 'sparse', B: 'sparse', cad: 'sparse', climax: 'sparse', coda: 'sparse' },
        dyn: { intro: 'pp', A: 'p', A2: 'p', B: 'mp', cad: 'p', climax: 'mp', coda: 'pp' }, orn: 0, runs: 0, center: 74
      },
      neoclassical: {
        n: 'Modern neoclassical', d: 'a repeating arpeggio, a simple melody that grows into octaves and a big climax', w: 4,
        meters: [['4/4', 3], ['3/4', 1], ['6/8', 1]], tempo: [66, 104], minor: .6,
        keys: { major: [0, 7, 2, 5, 9], minor: [9, 4, 2, 7, 11, 1] }, harmony: 'neoclassical', form: 'neoclassical',
        lh: { intro: 'ostinato', A: 'ostinato', A2: 'ostinato', B: ['ostinato', 'flowing'], cad: 'ostinato', climax: 'octaveArp', coda: 'ostinato' },
        rh: { intro: 'none', A: 'simple', A2: 'simple', B: ['simple', 'chordal'], cad: 'figuration', climax: 'octaves', coda: 'simple' },
        dyn: { intro: 'p', A: 'mp', A2: 'mp', B: 'mf', cad: 'f', climax: 'ff', coda: 'p' }, orn: 0, runs: .2, center: 74
      },
      barcarolle: {
        n: 'Barcarolle / song without words', d: 'a rocking 6/8 left hand and a long singing melody', w: 2,
        meters: [['6/8', 3], ['12/8', 1]], tempo: [60, 84], minor: .6,
        keys: { major: [5, 0, 7, 3], minor: [6, 7, 2, 9] }, harmony: 'classical', form: 'romantic',
        lh: { intro: 'barcarolle', A: 'barcarolle', A2: 'barcarolle', B: ['barcarolle', 'nocturne'], cad: 'sustain', climax: 'barcarolle', coda: 'barcarolle' },
        rh: { intro: 'none', A: 'cantabile', A2: 'chordal', B: 'cantabile', cad: 'cadenza', climax: 'octaves', coda: 'cantabile' },
        dyn: { intro: 'p', A: 'mp', A2: 'mp', B: 'mf', cad: 'f', climax: 'f', coda: 'pp' }, orn: .45, runs: .4, center: 73
      },
      ballade: {
        n: 'Romantic ballade', d: 'dramatic: a dark theme, big chords and octaves, cascading runs, a stormy climax', w: 3,
        meters: [['6/8', 1], ['4/4', 1]], tempo: [60, 92], minor: .85,
        keys: { major: [1, 8], minor: [7, 1, 6, 9, 2, 3] }, harmony: 'dark', form: 'ballade',
        lh: { intro: ['rolled', 'octaves'], A: ['nocturne', 'flowing'], A2: 'flowing', B: ['octaveArp', 'crossTriplets'], cad: 'sustain', climax: 'octaves', coda: 'rolled' },
        rh: { intro: ['chordal', 'sparse'], A: 'cantabile', A2: 'cantabile', B: ['figuration', 'chordal'], cad: 'cadenza', climax: 'octaves', coda: 'chordal' },
        dyn: { intro: 'f', A: 'p', A2: 'mf', B: 'f', cad: 'ff', climax: 'fff', coda: 'p' }, orn: .45, runs: .95, center: 74
      },
      baroquePrelude: {
        n: 'Baroque prelude', d: 'one broken-chord figure through a slow chain of harmonies (both hands)', w: 1,
        meters: [['4/4', 1]], tempo: [64, 84], minor: .4,
        keys: { major: [0, 7, 2, 9], minor: [9, 2, 4, 7] }, harmony: 'baroque', form: 'baroque',
        lh: { intro: 'broken16', A: 'broken16', A2: 'broken16', B: 'broken16', cad: 'broken16', climax: 'broken16', coda: 'broken16' },
        rh: { intro: 'none', A: 'none', A2: 'none', B: 'none', cad: 'none', climax: 'none', coda: 'none' },
        dyn: { intro: 'p', A: 'p', A2: 'mp', B: 'mf', cad: 'f', climax: 'mf', coda: 'p' }, orn: 0, runs: 0, center: 72
      },
      festive: {
        n: 'Festive piece', d: 'a bright march-like dance with crisp chords, and a lyrical middle part', w: 1,
        meters: [['4/4', 1], ['2/4', 1]], tempo: [100, 128], minor: .1,
        keys: { major: [2, 7, 0, 9], minor: [4, 9] }, harmony: 'festive', form: 'romantic',
        lh: { intro: 'march', A: 'march', A2: 'march', B: ['flowing', 'nocturne'], cad: 'march', climax: 'march', coda: 'march' },
        rh: { intro: 'chordal', A: 'chordal', A2: 'simple', B: 'cantabile', cad: 'cadenza', climax: 'octaves', coda: 'chordal' },
        dyn: { intro: 'f', A: 'f', A2: 'mf', B: 'mp', cad: 'f', climax: 'ff', coda: 'ff' }, orn: .2, runs: .5, center: 76
      },
      elegy: {
        n: 'Elegy / intermezzo', d: 'a sighing melody, warm triplets, aching suspensions', w: 2,
        meters: [['4/4', 2], ['6/8', 1], ['3/4', 1]], tempo: [52, 70], minor: .85,
        keys: { major: [10, 3, 8], minor: [4, 11, 6, 1, 10, 3] }, harmony: 'dark', form: 'romantic',
        lh: { intro: 'triplets', A: ['triplets', 'nocturne'], A2: 'triplets', B: ['harp', 'octaveArp'], cad: 'sustain', climax: 'octaveArp', coda: 'triplets' },
        rh: { intro: 'none', A: 'cantabile', A2: 'cantabile', B: 'chordal', cad: 'cadenza', climax: 'octaves', coda: 'sparse' },
        dyn: { intro: 'p', A: 'p', A2: 'mp', B: 'f', cad: 'f', climax: 'f', coda: 'pp' }, orn: .35, runs: .45, center: 72
      }
    },
    /* ---- THE FORMS ----  the section names tell the role in brackets (Intro · Verse = A · Pre-Chorus = A2 ·
     *  Bridge = B · Solo = cadenza · Chorus = theme return / climax · Outro = coda) */
    forms: {
      romantic: {
        Short: 'Introduction (Intro):2 Main theme (Verse):8 Contrast (Bridge):8 Main theme return (Chorus):8 Coda (Outro):4',
        Standard: 'Introduction (Intro):4 Main theme (Verse):8 Main theme answer (Pre-Chorus):8 Contrast (Bridge):8 Cadenza (Solo):2 Main theme return (Chorus):8 Coda (Outro):4',
        Extended: 'Introduction (Intro):4 Main theme (Verse):8 Main theme answer (Pre-Chorus):8 Contrast (Bridge):8 Contrast answer (Bridge):8 Cadenza (Solo):4 Main theme return (Chorus):8 Main theme climax (Chorus):8 Coda (Outro):4'
      },
      sonata: {
        Short: 'Opening (Intro):2 Main theme (Verse):8 Development (Bridge):8 Main theme return (Chorus):8 Coda (Outro):4',
        Standard: 'Opening (Intro):4 Main theme (Verse):8 Main theme answer (Pre-Chorus):8 Development (Bridge):8 Dominant pedal (Solo):4 Main theme return (Chorus):8 Coda (Outro):4',
        Extended: 'Opening (Intro):4 Main theme (Verse):8 Main theme answer (Pre-Chorus):8 Development (Bridge):12 Dominant pedal (Solo):4 Main theme return (Chorus):8 Main theme answer return (Pre-Chorus):8 Coda (Outro):6'
      },
      rondo: {
        Short: 'Rondo theme (Verse):8 Episode B (Bridge):8 Rondo theme return (Chorus):8 Coda (Outro):4',
        Standard: 'Rondo theme (Verse):8 Episode B (Pre-Chorus):8 Rondo theme return (Chorus):8 Episode C (Bridge):8 Lead-in (Solo):2 Rondo theme last return (Chorus):8 Coda (Outro):4',
        Extended: 'Rondo theme (Verse):8 Rondo theme answer (Pre-Chorus):8 Episode B (Bridge):8 Rondo theme return (Chorus):8 Episode C (Bridge):8 Lead-in (Solo):4 Rondo theme last return (Chorus):8 Coda (Outro):4'
      },
      waltz: {
        Short: 'Introduction (Intro):4 Waltz (Verse):16 Trio (Bridge):16 Waltz return (Chorus):16 Coda (Outro):4',
        Standard: 'Introduction (Intro):4 Waltz (Verse):16 Second strain (Pre-Chorus):16 Trio (Bridge):16 Lead-in (Solo):4 Waltz return (Chorus):16 Coda (Outro):8',
        Extended: 'Introduction (Intro):4 Waltz (Verse):16 Second strain (Pre-Chorus):16 Trio (Bridge):16 Trio answer (Bridge):16 Lead-in (Solo):4 Waltz return (Chorus):16 Second strain return (Pre-Chorus):16 Coda (Outro):8'
      },
      impromptu: {
        Short: 'Introduction (Intro):2 Allegro (Verse):8 Cantabile (Bridge):8 Allegro return (Chorus):8 Coda (Outro):4',
        Standard: 'Introduction (Intro):2 Allegro (Verse):8 Allegro answer (Pre-Chorus):8 Cantabile middle part (Bridge):16 Cadenza (Solo):2 Allegro return (Chorus):8 Coda (Outro):4',
        Extended: 'Introduction (Intro):2 Allegro (Verse):8 Allegro answer (Pre-Chorus):8 Cantabile middle part (Bridge):16 Cadenza (Solo):4 Allegro return (Chorus):8 Allegro answer return (Pre-Chorus):8 Coda (Outro):6'
      },
      prelude: {
        Short: 'Main theme (Verse):8 Dark middle part (Bridge):8 Main theme return (Chorus):8 Coda (Outro):4',
        Standard: 'Introduction (Intro):2 Main theme (Verse):8 Main theme answer (Pre-Chorus):8 Dark middle part (Bridge):8 Climax (Solo):4 Main theme return (Chorus):8 Coda (Outro):4',
        Extended: 'Introduction (Intro):2 Main theme (Verse):8 Main theme answer (Pre-Chorus):8 Dark middle part (Bridge):12 Climax (Solo):4 Main theme return (Chorus):8 Coda (Outro):6'
      },
      gymnopedie: {
        Short: 'Introduction (Intro):4 Melody (Verse):8 Melody return (Chorus):8 Ending (Outro):4',
        Standard: 'Introduction (Intro):4 Melody (Verse):8 Second phrase (Pre-Chorus):8 Interlude (Bridge):8 Melody return (Chorus):8 Ending (Outro):4',
        Extended: 'Introduction (Intro):4 Melody (Verse):8 Second phrase (Pre-Chorus):8 Interlude (Bridge):8 Melody return (Chorus):8 Second phrase return (Pre-Chorus):8 Ending (Outro):4'
      },
      neoclassical: {
        Short: 'Opening (Intro):4 Main theme (Verse):8 Build (Bridge):8 Climax (Chorus):8 Ending (Outro):4',
        Standard: 'Opening (Intro):4 Main theme (Verse):8 Main theme with more voices (Pre-Chorus):8 Build (Bridge):8 Rush (Solo):4 Climax (Chorus):8 Main theme alone (Verse):4 Ending (Outro):4',
        Extended: 'Opening (Intro):4 Main theme (Verse):8 Main theme with more voices (Pre-Chorus):8 Build (Bridge):8 Second build (Bridge):8 Rush (Solo):4 Climax (Chorus):8 Second climax (Chorus):8 Main theme alone (Verse):4 Ending (Outro):4'
      },
      ballade: {
        Short: 'Introduction (Intro):4 Main theme (Verse):8 Storm (Bridge):8 Main theme in triumph (Chorus):8 Coda (Outro):4',
        Standard: 'Introduction (Intro):4 Main theme (Verse):8 Main theme answer (Pre-Chorus):8 Storm (Bridge):8 Cadenza (Solo):4 Main theme in triumph (Chorus):8 Coda (Outro):6',
        Extended: 'Introduction (Intro):4 Main theme (Verse):8 Main theme answer (Pre-Chorus):8 Second theme (Bridge):8 Storm (Bridge):8 Cadenza (Solo):4 Main theme in triumph (Chorus):8 Coda (Outro):6'
      },
      baroque: {
        Short: 'Figuration (Verse):12 Sequence (Bridge):8 Close (Outro):4',
        Standard: 'Figuration (Verse):12 Sequence (Bridge):8 Dominant pedal (Solo):4 Return (Chorus):8 Close (Outro):4',
        Extended: 'Figuration (Verse):12 Answer (Pre-Chorus):8 Sequence (Bridge):12 Dominant pedal (Solo):6 Return (Chorus):8 Close (Outro):4'
      }
    },
    /* ---- THE HARMONY ----  roman numerals, one chord per bar ("a-b" = two chords in the bar, "X/Y" = X over the Y bass).
     *  For every family and mode: progressions for the theme (8), the answer (8 or 4), the contrast (8), the cadenza (4),
     *  the introduction (4) and the coda (4). The idea picks one of each. */
    harmony: {
      romantic: {
        major: {
          theme: ['I III7 vi I7 IV iv I/V V7', 'I V/VII vi iii/V IV I/III ii-V7 I', 'I vi ii V7 I III7 vi-IV ii-V7', 'I IV/I I V7 I III7 IV-iv I', 'I iii vi I7 IV ii I/V-V7 I'],
          answer: ['IV V7 iii vi ii V7 I-vi ii-V7', 'vi II7 V I IV #ivo7 I/V V7', 'IV iv I/III vi ii V7 I V7'],
          contrast: ['vi iii IV I ii vi II7 V7', 'bVI bVII I vi bVI bII V7 V7', 'iii vi ii V I IV #ivo7 V7', 'IV iv I vi bVI bVII I V7'],
          cad: ['I/V I/V V7 V7', 'IV #ivo7 I/V V7', 'bVI V7 I/V V7'],
          intro: ['I IV/I I V7', 'I I vi V7', 'I/V V7 I V7'],
          coda: ['I IV iv I', 'IV iv I I', 'ii-V7 I IV-iv I', 'I bVI-bVII I I']
        },
        minor: {
          theme: ['i iv V7 i bVI iio V7 i', 'i iv bVII bIII bVI iio V7 i', 'i i/bVII bVI V7 i iv bVI-V7 i', 'i V7 i iv i bVI bII-V7 i', 'i iv i V7 bVI iv iio-V7 i'],
          answer: ['iv V7 i bVI iv i/V V7 i', 'bIII bVII bVI bIII iv bII V7 V7', 'iv bVII bIII bVI iio V7 i V7'],
          contrast: ['bIII bVII bVI bIII iv bVII bIII V7', 'I IV I V7 I IV V7 V7', 'bVI bIII bVII bIII iv i bII V7', 'bIII bVI bII V7 i iv bVI7 V7'],
          cad: ['i/V i/V V7 V7', 'bVI7 V7 bVI7 V7', 'iv #ivo7 i/V V7'],
          intro: ['i iv/i i V7', 'i bVI iv V7', 'i i V7 V7'],
          coda: ['iv V7 i i', 'i iv i I', 'bII V7 i i', 'iv i V7 i']
        }
      },
      classical: {
        major: {
          theme: ['I V7 I IV I/V V7 I I', 'I IV I V I vi ii-V7 I', 'I ii V7 I vi ii I/V-V7 I', 'I V/VII vi IV I/V V7 I V7'],
          answer: ['V7 I V7 I IV I/V V7 I', 'vi ii V7 I IV ii V7 I'],
          contrast: ['vi iii IV I ii V7 I V7', 'V II7 V V vi II7 V V7', 'IV I/III ii I V7 vi ii V7'],
          cad: ['I/V I/V V7 V7', 'ii I/V V7 V7'],
          intro: ['I V7 I V7', 'I IV I V7'],
          coda: ['I IV I/V-V7 I', 'IV I V7 I', 'ii V7 I I']
        },
        minor: {
          theme: ['i V7 i iv i/V V7 i i', 'i iv V7 i bVI iio V7 i', 'i iio V7 i iv i V7 i', 'i iv bVII bIII bVI iio V7 i'],
          answer: ['bIII bVII bIII bVI iio V7 i V7', 'iv V7 i bVI iv V7 i V7'],
          contrast: ['bIII bVII bIII bVI iv V7 i V7', 'I IV V7 I vi IV V7 V7', 'bVI iv V7 i bII V7 i V7'],
          cad: ['i/V i/V V7 V7', 'iv i/V V7 V7'],
          intro: ['i V7 i V7', 'i iv V7 i'],
          coda: ['iv i/V-V7 i i', 'i iv V7 i', 'bII V7 i I']
        }
      },
      dark: {
        major: {
          theme: ['I vi IV V7 I III7 vi V7', 'I iii IV iv I/V vi ii V7'],
          answer: ['vi IV ii V7 bVI bVII I V7'],
          contrast: ['vi iii bVI bIII ii vi V7 V7', 'bVI bIII bVII IV iv I V7 V7'],
          cad: ['I/V V7 I/V V7'],
          intro: ['I vi IV V7'],
          coda: ['IV iv I I', 'bVI bVII I I']
        },
        minor: {
          theme: ['i i/bVII bVI V7 i iv V7 i', 'i bVI iv V7 i bII V7 i', 'i iv bVII bIII bVI bII V7 i', 'i V7 i bVI iv bII V7 i', 'i bVI bIII bVII iv i bII V7'],
          answer: ['iv i V7 i bVI iv bII V7', 'bVI bIII iv i bII bVI7 V7 V7'],
          contrast: ['bIII bVII bVI bIII bVI iv bII V7', 'bVI bII i V7 iv bVI7 V7 V7', 'iv bVII bIII bVI iio V7 i V7'],
          cad: ['i/V V7 i/V V7', 'bVI7 V7 bVI7 V7', 'iv #ivo7 i/V V7'],
          intro: ['i i V7 V7', 'i bVI bII V7', 'i iv/i i V7'],
          coda: ['iv V7 i i', 'bII V7 i I', 'iv i bII-V7 i']
        }
      },
      impressionist: {
        major: {
          theme: ['Imaj7 IVmaj7 Imaj7 iii7 vi7 ii7 IVmaj7 V9', 'Imaj9 ii7 iii7 IVmaj7 iii7 vi7 ii9 V7sus4', 'Imaj7 bVIImaj7 IVmaj7 Imaj7 vi9 IVmaj7 ii7 V9', 'Imaj7 II7 IVmaj7 iv6 Imaj7 vi7 ii9 V7sus4'],
          answer: ['IVmaj7 iii7 ii7 Imaj7 bVIImaj7 IVmaj7 ii9 V9', 'vi9 IVmaj7 iii7 vi7 ii9 bVIImaj7 IVmaj7 V9'],
          contrast: ['bVImaj7 bVIImaj7 Imaj7 Imaj7 bVImaj7 IVmaj7 ii9 V7sus4', 'iii7 vi9 IVmaj7 Imaj7 bIIImaj7 bVImaj7 ii9 V9'],
          cad: ['IVmaj7 bVIImaj7 IVmaj7 V9', 'ii9 V7sus4 ii9 V9'],
          intro: ['Imaj7 IVmaj7 Imaj7 IVmaj7', 'Imaj9 bVIImaj7 Imaj9 V7sus4'],
          coda: ['IVmaj7 iv6 Imaj7 Imaj7', 'bVIImaj7 IVmaj7 Imaj9 I', 'ii9 V7sus4 Imaj9 I']
        },
        minor: {
          theme: ['i7 iv7 i7 bVImaj7 bIIImaj7 iv7 bVIImaj7 V7sus4', 'i9 bVImaj7 iv9 bVIImaj7 bIIImaj7 bVImaj7 ii7 V7sus4'],
          answer: ['iv9 bVIImaj7 bIIImaj7 bVImaj7 iv7 bIIImaj7 bVImaj7 V7sus4'],
          contrast: ['bVImaj7 bIIImaj7 bVIImaj7 IVmaj7 bVImaj7 bIIImaj7 iv9 V7sus4'],
          cad: ['iv9 V7sus4 iv9 V7'],
          intro: ['i7 bVImaj7 i7 bVImaj7'],
          coda: ['iv9 bVImaj7 i9 i', 'bVImaj7 V7sus4 i9 i']
        }
      },
      gymnopedie: {
        major: {
          theme: ['Imaj7 IVmaj7 Imaj7 IVmaj7 vi7 iii7 ii7 V7sus4', 'Imaj7 Vmaj7 Imaj7 Vmaj7 IVmaj7 iii7 ii7 IVmaj7', 'IVmaj7 Imaj7 IVmaj7 Imaj7 ii7 iii7 IVmaj7 V7sus4'],
          answer: ['ii7 iii7 IVmaj7 iii7 ii7 vi7 IVmaj7 V7sus4'],
          contrast: ['vi7 iii7 vi7 iii7 IVmaj7 Imaj7 ii7 V7sus4'],
          cad: ['IVmaj7 Imaj7 IVmaj7 V7sus4'],
          intro: ['Imaj7 IVmaj7 Imaj7 IVmaj7', 'IVmaj7 Imaj7 IVmaj7 Imaj7'],
          coda: ['IVmaj7 Imaj7 IVmaj7 I', 'ii7 V7sus4 Imaj7 I']
        },
        minor: {
          theme: ['i7 iv7 i7 iv7 bVImaj7 bIIImaj7 iv7 v7', 'iv7 i7 iv7 i7 bVImaj7 bVIImaj7 iv7 v7'],
          answer: ['bVImaj7 bIIImaj7 iv7 i7 bVImaj7 bVIImaj7 iv7 v7'],
          contrast: ['bIIImaj7 bVImaj7 bIIImaj7 bVImaj7 iv7 i7 iv7 v7'],
          cad: ['iv7 v7 iv7 v7'],
          intro: ['i7 iv7 i7 iv7'],
          coda: ['iv7 v7 i7 i', 'bVImaj7 iv7 i7 i']
        }
      },
      neoclassical: {
        major: {
          theme: ['I V vi IV I V IV V', 'vi IV I V vi IV I V', 'I iii IV I I iii IV V', 'I V/VII vi I/V IV I/III ii V'],
          answer: ['IV I V vi IV I ii V', 'vi IV I V IV V I I'],
          contrast: ['vi IV I V vi IV ii V', 'IV V iii vi IV V I V', 'ii IV vi V ii IV V V'],
          cad: ['IV V vi V', 'IV IV V V'],
          intro: ['I V vi IV', 'vi IV I V'],
          coda: ['IV V I I', 'vi IV I I', 'IV iv I I']
        },
        minor: {
          theme: ['i bVI bIII bVII i bVI bIII bVII', 'i bVI iv V i bVI iv V', 'i iv bVI bVII i iv bVI V', 'bVI bVII i i bVI bVII bIII V'],
          answer: ['bVI bIII bVII i bVI bIII iv V', 'iv bVI bIII bVII iv bVI V V'],
          contrast: ['bVI bVII bIII bVI iv bVI bVII bVII', 'bIII bVII bVI bIII iv bVI V V', 'i bVII bVI bVII i bVII bVI V'],
          cad: ['bVI bVII bVI V', 'iv iv V V'],
          intro: ['i bVI bIII bVII', 'i i bVI bVI'],
          coda: ['bVI bVII i i', 'iv V i i', 'bVI iv i i']
        }
      },
      baroque: {
        major: {
          theme: ['I ii7/I V7/VII I vi/I II7/I ii/I V7 I IV/III ii7 V7', 'I IV/I V7/I I vi ii V7 I IV/III vi/II V7 I'],
          answer: ['V7/VII I vi ii7 V7 I IV ii'],
          contrast: ['vi ii7 V7 Imaj7 IVmaj7 viio7 III7 vi IV ii7 V7 I'],
          cad: ['V7/II V7/II V7/II V7/II V7 V7'],
          intro: ['I IV/I V7/I I'],
          coda: ['IV/I viio7/I V7/I I']
        },
        minor: {
          theme: ['i iio/i V7/i i iv/i bVII7 bIIImaj7 bVImaj7 iio V7 i i', 'i iv/i V7/i i bVI iv iio V7 i bVI iv V7'],
          answer: ['iv7 bVII7 bIIImaj7 bVImaj7 iio V7 i V7'],
          contrast: ['iv7 bVII7 bIIImaj7 bVImaj7 iio V7 i iv bII7 V7 i V7'],
          cad: ['V7/v V7/v V7/v V7/v V7 V7'],
          intro: ['i iv/i V7/i i'],
          coda: ['iv/i viio7/i V7/i I']
        }
      },
      festive: {
        major: {
          theme: ['I IV I V7 I IV V7 I', 'I V I IV I V7 I I', 'I I IV IV V7 V7 I I'],
          answer: ['IV I V7 I IV I V7 I', 'vi ii V7 I IV I V7 I'],
          contrast: ['vi iii IV I ii V7 I V7', 'IV iv I vi ii V7 I V7'],
          cad: ['I/V V7 I/V V7'],
          intro: ['I V7 I V7', 'I IV V7 I'],
          coda: ['I IV V7 I', 'IV V7 I I']
        },
        minor: {
          theme: ['i iv i V7 i iv V7 i', 'i V7 i iv bVI V7 i i'],
          answer: ['bIII bVII bIII V7 i iv V7 i'],
          contrast: ['I IV I V7 I IV V7 V7'],
          cad: ['i/V V7 i/V V7'],
          intro: ['i V7 i V7'],
          coda: ['iv V7 i I']
        }
      }
    }
  };
  const P = SDAW.pianoRomantic = { CONFIG };

  /* =================================================================== TOOLS == */
  const U = () => SDAW.autogen.util;
  const rand = (seed, tag) => U().makeRand(U().hash('pianoRomantic|' + tag + '|' + ((seed >>> 0) || 1)));
  const pc = n => ((n % 12) + 12) % 12;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const typeIds = () => Object.keys(CONFIG.types);
  const typeOf = id => CONFIG.types[id] || CONFIG.types.nocturne;
  const pickFrom = (R, v) => Array.isArray(v) ? R.pick(v) : v;
  /** the nearest pitch to `target` whose pitch class is in pcs, inside lo..hi */
  function nearest(target, pcs, lo, hi) {
    let best = null, d = Infinity;
    for (let p = lo; p <= hi; p++) if (pcs.includes(pc(p)) && Math.abs(p - target) < d) { best = p; d = Math.abs(p - target); }
    return best ?? clamp(Math.round(target), lo, hi);
  }
  /** the scale of a bar bent to its chord (helpers of classical.js) */
  const scaleOf = (mode, key, pcs) => SDAW.classical.helpers.barScale(mode, key, pcs);
  /** pitches of a pitch-class list in lo..hi, low to high */
  const pitchesIn = (pcs, lo, hi) => { const out = []; for (let p = lo; p <= hi; p++) if (pcs.includes(pc(p))) out.push(p); return out; };

  /* ================================================================ SETTINGS == */
  const DEFAULTS = () => ({ type: 'auto', keep: 'vary', virtuosity: 'auto', ornaments: 'auto', ideaSeed: 0 });
  P.isActive = (opts, style) => !!style?.profile?.pianoRomantic;
  /** the piece type of the idea: the one chosen in the panel, or one picked by the idea */
  P.typeOfIdea = function (opts) {
    const x = opts.piano || DEFAULTS();
    if (x.type && x.type !== 'auto' && CONFIG.types[x.type]) return x.type;
    return rand(opts.seed, 'type').weighted(typeIds().map(id => [id, CONFIG.types[id].w]));
  };
  const meterPick = (opts, type) => rand(opts.seed, 'meter|' + type).weighted(typeOf(type).meters);
  /** key, mode, tempo and meter of an idea (seed) for a piece type */
  function ideaOf(opts, type) {
    const t = typeOf(type), R = rand(opts.seed, 'key|' + type);
    const mode = R.next() < t.minor ? 'minor' : 'major';
    const key = R.pick(t.keys[mode]);
    const [lo, hi] = t.tempo;
    // tempos near the middle of the range are a little more frequent
    const tempo = Math.round(lo + (hi - lo) * ((R.next() + R.next()) / 2));
    return { mode, key, tempo, meter: meterPick(opts, type) };
  }
  /** applies the idea's key, mode and tempo (unless the user keeps their own) */
  function applyIdea(opts, force) {
    const x = opts.piano;
    const type = P.typeOfIdea(opts);
    if (x.keep === 'keep' && !force) { x.ideaSeed = opts.seed; return; }
    if (!force && x.ideaSeed === opts.seed && x.ideaType === type) return;
    const idea = ideaOf(opts, type);
    opts.mode = idea.mode; opts.key = idea.key; opts.tempo = idea.tempo;
    x.ideaSeed = opts.seed; x.ideaType = type;
  }
  P.prepare = function (opts, style, initial = false) {
    if (!P.isActive(opts, style)) return opts;
    opts.piano = Object.assign(DEFAULTS(), opts.piano || {});
    style.tracks.forEach(t => { opts.tracks[t.id] ??= { on: false, inst: t.inst, play: t.play || null, fx: t.fx || 'Room' }; });
    Object.keys(opts.tracks).forEach(id => { opts.tracks[id].on = id === 'piano'; });
    opts.tracks.piano.inst = opts.tracks.piano.inst || 'Grand Piano';
    if (initial) { opts.complexity = 1; opts.density = 1; }
    applyIdea(opts, false);
    // the form family of the piece type (the Form choice keeps its name: Short / Standard / Extended)
    style.structures = CONFIG.forms[typeOf(P.typeOfIdea(opts)).form];
    if (!style.structures[opts.structure]) opts.structure = 'Standard';
    return opts;
  };
  /** a new idea (the "New idea" button and the welcome screen): new piece type, key, mode, tempo */
  P.varyDefaults = function (o, style) {
    o.piano = Object.assign(DEFAULTS(), o.piano || {});
    applyIdea(o, o.piano.keep !== 'keep');
    style.structures = CONFIG.forms[typeOf(P.typeOfIdea(o)).form];
    if (!style.structures[o.structure]) o.structure = 'Standard';
  };
  P.meterOf = (opts, style) => meterPick(opts, P.typeOfIdea(opts));
  /** what the rest of the program reads (app.js: the lead track) */
  P.settings = (opts, style) => ({ lead: 'piano', reply: 'piano', type: P.typeOfIdea(opts) });

  /* ================================================================= HARMONY == */
  P.harmonicFamily = (seed, selected, character) => 'piano · ' + (character || 'romantic');
  /** the progressions offered in the "Progressions" step for a piece type (its harmony family, both modes) */
  const GROUP_USE = { theme: 'verse chorus', answer: 'pre', contrast: 'bridge', cad: 'solo', intro: 'intro', coda: 'outro' };
  const GROUP_NAME = { theme: 'Theme', answer: 'Answer', contrast: 'Contrast', cad: 'Cadenza', intro: 'Introduction', coda: 'Coda' };
  P.progressions = function (type) {
    const fam = CONFIG.harmony[typeOf(type).harmony] || CONFIG.harmony.romantic, out = [];
    Object.entries(fam).forEach(([m, g]) => Object.entries(g).forEach(([grp, list]) => list.forEach((c, i) =>
      out.push({ n: GROUP_NAME[grp] + ' ' + (i + 1), m, c, use: GROUP_USE[grp], t: CONFIG.typeId }))));
    return out;
  };
  /**
   * The progression of every section group (createSong writes the chords from them). The family
   * comes from the piece type; the idea picks one progression of each group, the contrast is never
   * the same as the theme.
   */
  P.chooseHarmony = function (style, mode, chosen, seed, lens, chamber, opts) {
    const type = style?.profile?.ideaType || 'nocturne';
    const fam = CONFIG.harmony[typeOf(type).harmony] || CONFIG.harmony.romantic;
    const g = fam[mode] || fam.minor;
    const R = rand(seed, 'harmony|' + type + '|' + mode);
    const theme = R.pick(g.theme), answer = R.pick(g.answer), contrast = R.pick(g.contrast);
    const out = { verse: theme, pre: answer, chorus: R.chance(.6) ? theme : R.pick(g.theme), bridge: contrast, solo: R.pick(g.cad), intro: R.pick(g.intro), outro: R.pick(g.coda) };
    Object.keys(out).forEach(k => { if (chosen && chosen[k] && chosen[k] !== 'auto') out[k] = chosen[k]; });
    return out;
  };

  /* ================================================================== THEMES == */
  /**
   * Rhythm cells of one beat (16th-note ticks). simple = a quarter-note beat (4 ticks),
   * compound = a dotted-quarter beat (6 ticks). Weighted by how busy the melody of the type is.
   */
  const CELLS = {
    simple: { calm: [[[4], 5], [[2, 2], 4], [[3, 1], 3], [[2, 1, 1], 1]], busy: [[[2, 2], 4], [[1, 1, 2], 3], [[3, 1], 3], [[1, 1, 1, 1], 3], [[4], 2], [[2, 1, 1], 2]] },
    compound: { calm: [[[6], 4], [[4, 2], 5], [[2, 2, 2], 2], [[3, 1, 2], 2]], busy: [[[4, 2], 4], [[2, 2, 2], 4], [[3, 1, 2], 3], [[1, 1, 2, 2], 2], [[6], 1]] }
  };
  /** one bar of rhythm (list of durations) for a melody type */
  function barRhythm(R, B, beat, busy, longEnd) {
    const kind = beat === 6 ? 'compound' : 'simple';
    const beats = Math.round(B / beat), out = [];
    for (let b = 0; b < beats; b++) {
      // a long note over two beats now and then (romantic melodies breathe)
      if (!busy && b < beats - 1 && R.chance(.22)) { out.push(beat * 2); b++; continue; }
      out.push(...R.weighted(CELLS[kind][busy ? 'busy' : 'calm']));
    }
    if (longEnd) {
      // the cadence bar: the last beat (or two) is one long note
      let sum = 0, cut = beats > 2 ? B - beat * 2 : B - beat;
      const kept = [];
      for (const d of out) { if (sum + d > cut) break; kept.push(d); sum += d; }
      kept.push(B - sum);
      return kept;
    }
    return out;
  }
  /** melodic shapes (scale steps between the notes of a bar) */
  const SHAPES = {
    rise: [1, 1, 1, -1, 1, 1], fall: [-1, -1, -1, 1, -1, -1], arch: [1, 2, -1, -1, -1, 1],
    leap6: [5, -1, -1, -1, 1, -1], leap4: [3, -1, -1, 2, -1, -1], turn: [1, -1, -1, 1, 2, -1], sigh: [-1, 2, -1, -2, 1, -1],
    waveUp: [2, -1, 2, -1, 2, -1], waveDown: [-2, 1, -2, 1, -2, 1], neighbour: [1, -1, 2, -1, -1, 1]
  };
  /**
   * The two themes of the piece (A for the theme sections, B for the contrast): for each bar
   * kind of a 4-bar phrase (a = opening bar, b = answer bar, c = cadence bar) a rhythm and a shape.
   * The same rhythm and shape come back in every phrase (that is what makes a theme memorable);
   * the pitches follow the chords.
   */
  function themes(opts, type, B, beat) {
    const t = typeOf(type), R = rand(opts.seed, 'themes|' + type);
    const busy = ['bagatelle', 'impromptu', 'festive'].includes(type);
    const make = calm => {
      const shapeIds = Object.keys(SHAPES);
      const a = { rhythm: barRhythm(R, B, beat, busy && !calm, false), shape: SHAPES[R.pick(shapeIds)] };
      const b = { rhythm: barRhythm(R, B, beat, busy && !calm, false), shape: SHAPES[R.pick(shapeIds.filter(s => SHAPES[s] !== a.shape))] };
      const c = { rhythm: barRhythm(R, B, beat, false, true), shape: SHAPES[R.pick(['fall', 'sigh', 'arch', 'turn'])] };
      // a sparse melody (dark sonata, gymnopédie): few, long notes
      return { a, b, c, peak: R.pick([2, 2, 1]), climb: R.int(3, 6) };
    };
    return { A: make(false), B: make(true), center: t.center + (opts.mode === 'minor' ? -1 : 0) };
  }

  /* =========================================================== RIGHT HAND == */
  /**
   * One bar of melody. c = bar context. The phrase target rises to the peak bar of the 4-bar phrase
   * and falls to the cadence: the second phrase of a period (bars 5-8) climbs higher and ends on the
   * tonic, the first one ends on a note of the dominant (a "question").
   */
  function melodyBar(c, theme, opt = {}) {
    const { B, beat, phrasePos, periodPos } = c;
    const kind = phrasePos === 3 ? 'c' : phrasePos === 1 ? 'b' : 'a';
    const cell = theme[kind];
    const rhythm = opt.rhythm || cell.rhythm;
    const lo = Math.max(CONFIG.rh[0], c.floor), hi = CONFIG.rh[1];
    const second = periodPos >= 4;
    const arch = [0, theme.climb * (phrasePos >= theme.peak ? 1 : .55), theme.climb + (second ? 2 : 0), second ? -2 : 1][phrasePos];
    const target = c.center + arch + (opt.lift || 0);
    // start of the bar: the chord tone nearest to the phrase target, pulled a little towards the last note
    // (keeps the line moving smoothly from bar to bar)
    let cur = nearest(target + (c.st.rh != null ? (c.st.rh - target) * .35 : 0), c.pcsAt(0), lo, hi);
    const notes = [];
    let at = 0;
    rhythm.forEach((dur, i) => {
      const pcs = c.pcsAt(at), sn = pitchesIn(c.scaleAt(at), lo, hi);
      let k = sn.indexOf(cur);
      if (k < 0) k = sn.reduce((best, p, j) => Math.abs(p - cur) < Math.abs(sn[best] - cur) ? j : best, 0);
      if (i > 0) k = clamp(k + cell.shape[(i - 1) % cell.shape.length] * (opt.invert ? -1 : 1), 0, sn.length - 1);
      let pitch = sn[k];
      const strong = at % beat === 0 || dur >= beat;
      if (strong && !pcs.includes(pc(pitch))) {
        // a romantic appoggiatura now and then: a step above the chord tone, on the beat, resolving down
        if (opt.appoggiatura && dur >= beat && c.R.chance(.25)) {
          const res = nearest(pitch - 1, pcs, pitch - 3, pitch);
          if (res < pitch) { notes.push({ at, dur: dur / 2, pitch, vel: 0 }); notes.push({ at: at + dur / 2, dur: dur / 2, pitch: res, vel: -6 }); at += dur; cur = res; return; }
        }
        pitch = nearest(pitch, pcs, lo, hi);
      }
      // the cadence bar ends on the tonic (2nd phrase) or on a note of the chord (1st phrase: a "question")
      if (kind === 'c' && i === rhythm.length - 1 && second && pcs.includes(pc(c.key))) pitch = nearest(pitch, [pc(c.key)], lo, hi);
      notes.push({ at, dur, pitch, vel: 0 });
      cur = pitch;
      at += dur;
    });
    // no note repeats the note before (a repeated note sounds like a mistake in these melodies)
    // (a note on the beat moves to the next chord tone, a note between beats to the next scale note)
    for (let i = 1; i < notes.length; i++) if (notes[i].pitch === notes[i - 1].pitch && !opt.repeats) {
      const n = notes[i], onBeat = n.at % beat === 0 || n.dur >= beat;
      const pool = pitchesIn(onBeat ? c.pcsAt(n.at) : c.scaleAt(n.at), lo, hi);
      const up = pool.find(p => p > n.pitch), down = [...pool].reverse().find(p => p < n.pitch);
      const nextP = notes[i + 1]?.pitch;
      n.pitch = nextP != null && nextP < n.pitch ? (down ?? up) : (up ?? down);
    }
    if (notes.length) c.st.rh = notes[notes.length - 1].pitch;
    return notes;
  }

  /** ornaments on a melody bar: turns on long notes, grace notes, a fioritura run before the cadence */
  function ornament(notes, c, level) {
    if (!notes.length || level <= 0) return notes;
    const { R, beat, scale, phrasePos, B } = c;
    const lo = CONFIG.rh[0], hi = CONFIG.rh[1];
    const scaleNotes = pitchesIn(scale, lo - 12, hi + 12);
    const out = [];
    notes.forEach((n, i) => {
      const next = notes[i + 1];
      // a turn: the note, then upper - note - lower - note in the last beat of a long note
      if (n.dur >= beat * 2 && phrasePos !== 3 && R.chance(.35 * level)) {
        const k = scaleNotes.indexOf(n.pitch);
        if (k > 0 && k < scaleNotes.length - 1) {
          const tail = beat / 2, step = tail / 4, start = n.at + n.dur - tail;
          out.push({ ...n, dur: n.dur - tail });
          [scaleNotes[k + 1], n.pitch, scaleNotes[k - 1], n.pitch].forEach((p, j) => out.push({ at: start + j * step, dur: step, pitch: p, vel: -8, orn: true }));
          return;
        }
      }
      // a fioritura: a fast run that fills the end of a long note before the cadence bar
      if (n.dur >= beat * 1.5 && phrasePos === 2 && !next && R.chance(.55 * level)) {
        const span = n.dur >= beat * 2 ? beat : n.dur / 2;
        const count = Math.round(span * 2);                      // 32nd notes
        const k = scaleNotes.indexOf(n.pitch);
        if (k >= 0 && count >= 4) {
          out.push({ ...n, dur: n.dur - span });
          const up = R.chance(.5), start = n.at + n.dur - span, step = span / count;
          for (let j = 0; j < count; j++) {
            const kk = up ? k + 1 + j - Math.max(0, 2 * (j - Math.floor(count * .6))) : k - 1 - j + Math.max(0, 2 * (j - Math.floor(count * .6)));
            out.push({ at: start + j * step, dur: step, pitch: scaleNotes[clamp(kk, 0, scaleNotes.length - 1)], vel: -10, orn: true });
          }
          return;
        }
      }
      // a grace note (acciaccatura) from the step above, before a note on the beat
      if (i > 0 && n.at % beat === 0 && n.dur >= 2 && out.length && out[out.length - 1].dur >= 1.5 && R.chance(.18 * level)) {
        const prev = out[out.length - 1], k = scaleNotes.indexOf(n.pitch);
        if (k >= 0 && k < scaleNotes.length - 1) { prev.dur -= .5; out.push({ at: n.at - .5, dur: .5, pitch: scaleNotes[k + 1], vel: -14, orn: true }); }
      }
      out.push(n);
    });
    return out.filter(n => n.at >= 0 && n.at < B && n.dur > 0);
  }

  /** a sparse melody (dark sonata, gymnopédie, endings): a few long notes, mostly by step */
  function sparseBar(c, theme) {
    const { B, beat, pcs, scale, phrasePos, periodPos } = c;
    const lo = Math.max(CONFIG.rh[0], c.floor), hi = CONFIG.rh[1] - 6;
    const scaleNotes = pitchesIn(scale, lo, hi);
    const second = periodPos >= 4;
    const target = c.center + [0, 2, 3 + (second ? 2 : 0), second ? -3 : 0][phrasePos];
    // rhythms of a few long notes (a dotted rhythm in 4/4, beat 2 entry in 3/4 like a gymnopédie)
    const sets = B === 12 && beat === 4 ? [[{ at: 4, dur: 8 }], [{ at: 4, dur: 4 }, { at: 8, dur: 4 }], [{ at: 0, dur: 12 }], [{ at: 4, dur: 2 }, { at: 6, dur: 2 }, { at: 8, dur: 4 }]]
      : beat === 6 ? [[{ at: 0, dur: B }], [{ at: 0, dur: B / 2 }, { at: B / 2, dur: B / 2 }], [{ at: 0, dur: 4 }, { at: 4, dur: 2 }, { at: 6, dur: B - 6 }]]
      : [[{ at: 0, dur: 6 }, { at: 6, dur: 2 }, { at: 8, dur: B - 8 }], [{ at: 0, dur: B }], [{ at: 0, dur: 8 }, { at: 8, dur: B - 8 }], [{ at: 0, dur: 4 }, { at: 4, dur: 4 }, { at: 8, dur: B - 8 }]];
    const rhythm = phrasePos === 3 ? sets[1 % sets.length] : sets[(theme.a.rhythm.length + phrasePos) % sets.length];
    let prev = c.st.rh ?? nearest(target, pcs, lo, hi);
    const notes = rhythm.filter(r => r.at < B).map((r, i) => {
      const options = scaleNotes.filter(p => Math.abs(p - prev) <= 4 && p !== prev);
      let pitch = options.length ? options.reduce((a, b) => Math.abs(b - target) < Math.abs(a - target) ? b : a) : nearest(target, pcs, lo, hi);
      const here = c.pcsAt(r.at);
      if (r.at % beat === 0 || r.dur >= beat) pitch = nearest(pitch, here, lo, hi);
      if (phrasePos === 3 && i === rhythm.length - 1) pitch = nearest(pitch, second && here.includes(pc(c.key)) ? [pc(c.key)] : here, lo, hi);
      prev = pitch;
      return { at: r.at, dur: Math.min(r.dur, B - r.at), pitch, vel: 0 };
    });
    if (notes.length) c.st.rh = notes[notes.length - 1].pitch;
    return notes;
  }

  /** the bagatelle motif: a neighbour-note oscillation in sixteenths, then a broken chord that lands */
  function oscillateBar(c, theme) {
    const { B, beat, pcs, scale, phrasePos } = c;
    const lo = Math.max(CONFIG.rh[0] + 7, c.floor), hi = CONFIG.rh[1] - 4;
    const scaleNotes = pitchesIn(scale, lo - 2, hi);
    const top = nearest(c.center + (phrasePos === 2 ? 3 : 0), pcs, lo, hi);
    const below = top - (scaleNotes.includes(top - 1) ? 1 : 2);
    const notes = [], six = B / (beat === 6 ? 12 : 16) >= 1 ? 1 : 1;
    if (phrasePos === 0 || phrasePos === 2) {
      // top · below · top · below · top, a step down, then down the chord, long note
      const cell = [top, below, top, below, top];
      const chord = pitchesIn(pcs, lo - 2, top - 1).reverse();
      const fall = [scaleNotes[Math.max(0, scaleNotes.indexOf(top) - 2)], chord[2] ?? chord[0], chord[3] ?? chord[1]];
      [...cell, ...fall].forEach((p, i) => { if (i * six < B - beat / 2) notes.push({ at: i * six, dur: six, pitch: p, vel: i % 2 ? -6 : 0 }); });
      const end = notes.length ? notes[notes.length - 1].at + six : 0;
      if (end < B) notes.push({ at: end, dur: B - end, pitch: nearest((chord[1] ?? top) - 2, c.pcsAt(end), lo - 2, hi), vel: 2 });
    } else {
      // up the broken chord in sixteenths to a long note (the answer)
      const chord = pitchesIn(pcs, lo - 2, hi);
      const start = chord.findIndex(p => p >= (c.st.rh ?? top) - 7);
      const run = chord.slice(Math.max(0, start), Math.max(0, start) + 3);
      run.forEach((p, i) => notes.push({ at: i * six, dur: six, pitch: p, vel: -4 }));
      const end = run.length * six;
      const endPcs = c.pcsAt(end);
      const land = phrasePos === 3 ? nearest(top - 2, c.periodPos >= 4 && endPcs.includes(pc(c.key)) ? [pc(c.key)] : endPcs, lo, hi) : nearest(top + 2, endPcs, lo, hi);
      notes.push({ at: end, dur: B - end, pitch: land, vel: 4 });
    }
    if (notes.length) c.st.rh = notes[notes.length - 1].pitch;
    return notes;
  }

  /** fast figuration (impromptu, rush): sixteenths over the chord; the first note of each beat sings the line */
  function figurationBar(c, theme) {
    const { B, beat, pcs, R, phrasePos } = c;
    const lo = Math.max(CONFIG.rh[0] - 2, c.floor), hi = CONFIG.rh[1];
    const line = melodyBar(c, theme, { rhythm: Array(Math.round(B / beat)).fill(beat) });
    const per = beat === 6 ? 6 : 4, step = beat / per, notes = [];
    line.forEach((m, bi) => {
      const here = c.pcsAt(m.at), chordNotes = pitchesIn(here, lo, hi);
      const top = nearest(m.pitch, here, lo, hi), k = chordNotes.indexOf(top);
      const shape = (bi + phrasePos) % 2 ? [0, -1, -2, -1, 0, -1] : [0, -2, -1, -3, -2, -1];
      for (let j = 0; j < per; j++) {
        const p = j === 0 ? top : chordNotes[clamp(k + shape[j % shape.length], 0, chordNotes.length - 1)];
        notes.push({ at: m.at + j * step, dur: step, pitch: p, vel: j === 0 ? 4 : -10 + R.int(-2, 2) });
      }
    });
    return notes;
  }

  /** chordal writing: the melody on top of two or three chord notes (or of the octave below) */
  function chordal(notes, c, octaves) {
    const { beat } = c, out = [];
    notes.forEach(n => {
      out.push(n);
      if (n.orn || n.dur < (octaves ? 1 : beat / 2)) return;
      if (octaves) out.push({ ...n, pitch: n.pitch - 12, vel: n.vel - 8, inner: true });
      if (!octaves || n.dur >= beat) {
        const under = pitchesIn(c.pcsAt(n.at), n.pitch - (octaves ? 11 : 9), n.pitch - 3).reverse().slice(0, 2);
        under.forEach(p => out.push({ at: n.at, dur: n.dur, pitch: p, vel: n.vel - 14, inner: true }));
      }
    });
    return out;
  }

  /** a cadenza bar: a sweep up the chord, a cascade down the scale, a trill on the last beat */
  function cadenzaBar(c, last) {
    const { B, beat, pcs, scale, R } = c;
    const notes = [];
    const lo = 52, hi = CONFIG.rh[1] + 3;
    const chordNotes = pitchesIn(pcs, lo, hi), scaleNotes = pitchesIn(scale, lo, hi);
    const kind = R.pick(['sweep', 'cascade', 'zigzag']);
    // notes per sixteenth: 32nds (2) or sextuplets (1.5) in slow pieces, plain sixteenths when the tempo is fast
    const rate = c.tempo > 118 ? 1 : c.tempo > 92 ? 1.5 : R.chance(.5) ? 2 : 1.5;
    const span = last ? B - beat : B, count = Math.max(4, Math.round(span * rate));
    const step = span / count;
    for (let j = 0; j < count; j++) {
      let p;
      if (kind === 'sweep') { const up = Math.floor(count * .55); p = j < up ? chordNotes[Math.min(chordNotes.length - 1, Math.round(j * (chordNotes.length - 1) / up))] : scaleNotes[Math.max(0, scaleNotes.length - 1 - (j - up) * 2)]; }
      else if (kind === 'cascade') { p = scaleNotes[Math.max(0, scaleNotes.length - 1 - j)]; }
      else { const base = Math.floor(j / 4) * 2, z = [0, 2, 1, 3][j % 4]; p = scaleNotes[Math.min(scaleNotes.length - 1, 4 + base + z)]; }
      notes.push({ at: j * step, dur: step, pitch: p, vel: -6 + Math.round(10 * Math.sin(Math.PI * j / count)), orn: true });
    }
    if (last) {
      // a trill on the second degree, ending on the leading note: it leads into the theme
      const t2 = nearest(76, [pc(c.key + 2)], 70, 86), up = t2 + (scale.includes(pc(t2 + 1)) ? 1 : 2);
      const n = Math.round(beat * 2);
      for (let j = 0; j < n; j++) notes.push({ at: span + j * beat / n, dur: beat / n, pitch: j % 2 ? up : t2, vel: -8, orn: true });
    }
    return notes;
  }

  /* ============================================================ LEFT HAND == */
  /** the bass note of a chord, close to the previous bass (smooth bass line) */
  function bassOf(c, chord) {
    const pcB = chord.bass ?? chord.root;
    const prev = c.st.bass ?? 40;
    // close to the previous bass note, but drawn back to the middle of the bass register (about E2)
    const options = pitchesIn([pcB], CONFIG.bass[0], CONFIG.bass[1]);
    const b = options.reduce((best, p) => (Math.abs(p - prev) + .45 * Math.abs(p - 40)) < (Math.abs(best - prev) + .45 * Math.abs(best - 40)) ? p : best, options[0]);
    c.st.bass = b;
    return b;
  }
  /** notes of the chord above the bass, limited by the right hand (ceiling) */
  const above = (c, chord, from, to) => pitchesIn(chord.intervals.map(i => pc(i + chord.root)), from, Math.min(to, c.ceiling));
  /** a note keeps sounding (pedal) until the chord changes or the same key is struck again */
  function pedal(notes, segEnd) {
    notes.forEach(n => {
      const again = notes.find(m => m !== n && m.pitch === n.pitch && m.at > n.at);
      n.dur = Math.max(n.dur, (again ? again.at : segEnd) - n.at);
    });
    return notes;
  }
  /** the left-hand patterns: f(c, seg) → notes of one chord segment { at, len, chord } */
  const LH = {
    // wide nocturne arpeggio: bass, fifth, octave, tenth… up and back, held with the pedal
    nocturne(c, s) {
      const b = bassOf(c, s.chord), t = above(c, s.chord, b + 3, b + 24);
      const at_ = (i, f) => t[Math.min(t.length - 1, i)] ?? f;
      // compound meters: a 6-note wave per dotted half; simple meters: an 8-note wave per bar
      const shape = (c.beat === 6 ? [b, at_(0), at_(1), at_(2), at_(1), at_(0)] : [b, at_(0), at_(1), at_(2), at_(3), at_(2), at_(1), at_(0)]).filter(v => v != null);
      const step = 2, out = [];
      for (let at = 0, i = 0; at < s.len; at += step, i++) out.push({ at: s.at + at, dur: step, pitch: shape[i % shape.length], vel: i % shape.length ? -8 : 4 });
      return pedal(out, s.at + s.len);
    },
    // a bass octave held, triplet eighths of the chord in the middle (dark sonata)
    triplets(c, s) {
      const b = bassOf(c, s.chord), out = [{ at: s.at, dur: s.len, pitch: b, vel: 0 }];
      if (b - 12 >= CONFIG.lh[0]) out.push({ at: s.at, dur: s.len, pitch: b - 12, vel: -4 });
      const mid = above(c, s.chord, Math.max(b + 7, 52), 70).slice(0, 3);
      if (!mid.length) return out;
      const order = mid.length >= 3 ? [0, 1, 2] : [0, 1, 0];
      const step = c.beat === 6 ? 2 : 4 / 3;
      for (let at = 0, i = 0; at < s.len - 1e-6; at += step, i++) out.push({ at: s.at + at, dur: step, pitch: mid[order[i % 3] % mid.length], vel: -14 + (i % 3 === 0 ? 3 : 0), tup: c.beat === 6 ? 0 : 3 });
      return out;
    },
    // sixteenths flowing over the chord under a hymn melody (sonata cantabile)
    flowing(c, s) {
      const b = bassOf(c, s.chord), out = [{ at: s.at, dur: s.len, pitch: b, vel: 2 }];
      const mid = above(c, s.chord, b + 7, b + 22);
      const order = [0, 2, 1, 2, 0, 2, 1, 2];
      const step = c.beat === 6 ? 1 : 1;
      if (mid.length) for (let at = 0, i = 0; at < s.len; at += step, i++) out.push({ at: s.at + at, dur: step, pitch: mid[order[i % 8] % mid.length], vel: -16 });
      return out;
    },
    // left hand alone, arpeggios across two octaves (love dream, impressionist): up, then back down
    harp(c, s) {
      const b = bassOf(c, s.chord), tones = above(c, s.chord, b + 3, b + 30);
      const up = [b, ...tones.slice(0, 5)], wave = [...up, ...up.slice(1, -1).reverse()];
      const step = c.beat === 6 ? 1 : 2 / 3, out = [];
      for (let at = 0, i = 0; at < s.len - 1e-6; at += step, i++) out.push({ at: s.at + at, dur: step, pitch: wave[i % wave.length], vel: i % wave.length ? -12 : 2, tup: c.beat === 6 ? 0 : 3 });
      return pedal(out, s.at + s.len);
    },
    // eighth-note triplets against the right hand's sixteenths (impromptu)
    crossTriplets(c, s) {
      const b = bassOf(c, s.chord), tones = above(c, s.chord, b + 3, b + 19);
      const wave = [b, tones[0], tones[1] ?? tones[0], tones[2] ?? tones[1], tones[1] ?? tones[0], tones[0]].filter(Boolean);
      const step = c.beat === 6 ? 2 : 4 / 3, out = [];
      for (let at = 0, i = 0; at < s.len - 1e-6; at += step, i++) out.push({ at: s.at + at, dur: step, pitch: wave[i % wave.length], vel: i % wave.length ? -10 : 3, tup: c.beat === 6 ? 0 : 3 });
      return pedal(out, s.at + s.len);
    },
    // oom-pah-pah (waltz): the bass on 1, the chord on 2 and 3
    waltz(c, s) {
      const b = bassOf(c, s.chord), chord = above(c, s.chord, 52, 66).slice(0, 3), out = [];
      for (let at = 0; at < s.len; at += c.beat) {
        const first = (s.at + at) % c.B === 0;
        if (first) out.push({ at: s.at + at, dur: c.beat * 1.5, pitch: b, vel: 4 });
        else chord.forEach(p => out.push({ at: s.at + at, dur: c.beat * .7, pitch: p, vel: -14, tech: { stacc: true } }));
      }
      return out;
    },
    // a bass and the chord broken upwards in sixteenths (bagatelle), the hands answering each other
    brokenUp(c, s) {
      const b = bassOf(c, s.chord), tones = above(c, s.chord, b + 7, b + 20).slice(0, 2), out = [];
      const cell = [b, ...tones];
      const step = 1;
      for (let at = 0; at < s.len; at += c.beat) for (let j = 0; j < cell.length; j++) if (at + j * step < s.len) out.push({ at: s.at + at + j * step, dur: step, pitch: cell[j], vel: j ? -12 : -2 });
      return pedal(out, s.at + s.len);
    },
    // Alberti bass: low - high - middle - high
    alberti(c, s) {
      const b = bassOf(c, s.chord), tones = above(c, s.chord, b + 3, b + 16), out = [];
      const v = [b + 12 <= c.ceiling ? nearest(b + 12, [pc(b)], b, c.ceiling) : b, tones[2] ?? tones[1] ?? tones[0], tones[1] ?? tones[0], tones[2] ?? tones[1] ?? tones[0]];
      for (let at = 0, i = 0; at < s.len; at += 2, i++) out.push({ at: s.at + at, dur: 2, pitch: v[i % 4] ?? b, vel: i % 4 ? -14 : -4 });
      return out;
    },
    // a repeating eighth-note arpeggio, the same every bar (modern neoclassical)
    ostinato(c, s) {
      const b = bassOf(c, s.chord), tones = above(c, s.chord, b + 5, b + 21);
      const cell = c.st.ostinato || (c.st.ostinato = c.R.pick([[0, 1, 2, 3, 2, 1], [0, 1, 2, 1], [0, 2, 3, 2], [0, 1, 3, 1, 2, 1]]));
      const pool = [b, ...tones], step = 2, out = [];
      for (let at = 0, i = 0; at < s.len; at += step, i++) out.push({ at: s.at + at, dur: step, pitch: pool[Math.min(pool.length - 1, cell[i % cell.length])], vel: i % cell.length ? -12 : 2 });
      return pedal(out, s.at + s.len);
    },
    // the climax: the bass in octaves, a wide arpeggio above
    octaveArp(c, s) {
      const b = bassOf(c, s.chord), out = [{ at: s.at, dur: s.len, pitch: b, vel: 6 }];
      if (b - 12 >= CONFIG.lh[0]) out.push({ at: s.at, dur: s.len, pitch: b - 12, vel: 4 });
      const tones = above(c, s.chord, b + 7, b + 26);
      const wave = [...tones.slice(0, 4), ...tones.slice(1, 3).reverse()];
      const step = c.beat === 6 ? 1 : 1;
      if (wave.length) for (let at = step, i = 0; at < s.len; at += step, i++) out.push({ at: s.at + at, dur: step, pitch: wave[i % wave.length], vel: -8 });
      return pedal(out, s.at + s.len);
    },
    // the bass on the beat, the chord on the third eighth of each dotted beat (rocking barcarolle)
    barcarolle(c, s) {
      const b = bassOf(c, s.chord), chord = above(c, s.chord, b + 7, b + 19).slice(0, 2), out = [];
      const beat = c.beat === 6 ? 6 : c.beat;
      for (let at = 0; at < s.len; at += beat) {
        out.push({ at: s.at + at, dur: beat * .66, pitch: at % (beat * 2) ? nearest(b + 7, s.chord.intervals.map(i => pc(i + s.chord.root)), b + 3, b + 10) : b, vel: 0 });
        chord.forEach(p => out.push({ at: s.at + at + beat * 2 / 3, dur: beat / 3, pitch: p, vel: -14 }));
      }
      return out;
    },
    // a repeated eighth note (the dominant of the key) under every chord, the bass held (prelude)
    pedal(c, s) {
      const b = bassOf(c, s.chord), out = [{ at: s.at, dur: s.len, pitch: b, vel: 0 }];
      const pedalP = c.st.pedalP || (c.st.pedalP = nearest(58, [pc(c.key + 7)], 52, 64));
      for (let at = 0; at < s.len; at += 2) out.push({ at: s.at + at, dur: 2, pitch: pedalP <= c.ceiling ? pedalP : pedalP - 12, vel: -18 + (at % c.beat === 0 ? 3 : 0) });
      return out;
    },
    // chords on the beats (chorale / episode)
    block(c, s) {
      const b = bassOf(c, s.chord), chord = above(c, s.chord, b + 4, b + 16).slice(0, 3), out = [];
      for (let at = 0; at < s.len; at += c.beat) { out.push({ at: s.at + at, dur: c.beat, pitch: b, vel: 0 }); chord.forEach(p => out.push({ at: s.at + at, dur: c.beat, pitch: p, vel: -10 })); }
      return out;
    },
    // gymnopédie: a low note on 1, a floating chord on 2, both held to the end of the bar
    gymno(c, s) {
      const b = bassOf(c, s.chord), chord = above(c, s.chord, 50, 65).slice(-3), out = [];
      out.push({ at: s.at, dur: s.len, pitch: b, vel: -2 });
      if (s.len > c.beat) chord.forEach(p => out.push({ at: s.at + c.beat, dur: s.len - c.beat, pitch: p, vel: -12 }));
      return out;
    },
    // a rolled chord held through the segment (openings, endings, impressionist colour)
    rolled(c, s) {
      const b = bassOf(c, s.chord), tones = above(c, s.chord, b + 7, b + 28).slice(0, 5), out = [{ at: s.at, dur: s.len, pitch: b, vel: 2 }];
      tones.forEach((p, i) => out.push({ at: s.at + Math.min(s.len - .25, (i + 1) * .25), dur: s.len - (i + 1) * .25, pitch: p, vel: -10 }));
      return out.filter(n => n.dur > 0);
    },
    // bass in octaves on the beats and chords in between (ballade climax)
    octaves(c, s) {
      const b = bassOf(c, s.chord), chord = above(c, s.chord, b + 7, b + 19).slice(0, 3), out = [];
      for (let at = 0; at < s.len; at += c.beat) {
        out.push({ at: s.at + at, dur: c.beat, pitch: b, vel: 6 });
        if (b - 12 >= CONFIG.lh[0]) out.push({ at: s.at + at, dur: c.beat, pitch: b - 12, vel: 4 });
        chord.forEach(p => out.push({ at: s.at + at + c.beat / 2, dur: c.beat / 2, pitch: p, vel: -8 }));
      }
      return out;
    },
    // march (festive): the bass on 1 and 3, short chords on 2 and 4
    march(c, s) {
      const b = bassOf(c, s.chord), chord = above(c, s.chord, b + 4, b + 16).slice(0, 3), out = [];
      for (let at = 0, i = 0; at < s.len; at += c.beat, i++) {
        if (i % 2 === 0) { out.push({ at: s.at + at, dur: c.beat * .6, pitch: b, vel: 6 }); if (b - 12 >= CONFIG.lh[0]) out.push({ at: s.at + at, dur: c.beat * .6, pitch: b - 12, vel: 2 }); }
        else chord.forEach(p => out.push({ at: s.at + at, dur: c.beat * .5, pitch: p, vel: -8, tech: { stacc: true } }));
      }
      return out;
    },
    // a long bass note under a cadenza
    sustain(c, s) {
      const b = bassOf(c, s.chord), out = [{ at: s.at, dur: s.len, pitch: b, vel: 4 }];
      if (b - 12 >= CONFIG.lh[0]) out.push({ at: s.at, dur: s.len, pitch: b - 12, vel: 0 });
      above(c, s.chord, b + 7, b + 16).slice(0, 2).forEach(p => out.push({ at: s.at, dur: s.len, pitch: p, vel: -12 }));
      return out;
    },
    // baroque prelude: bass and tenor held, the three upper notes broken in sixteenths (both hands)
    broken16(c, s) {
      const b = bassOf(c, s.chord), tones = above({ ...c, ceiling: 88 }, s.chord, b + 7, b + 30);
      const tenor = tones[0], upper = tones.slice(1, 4);
      const out = [];
      const half = c.B / 2;
      for (let h = 0; h < s.len; h += half) {
        out.push({ at: s.at + h, dur: half, pitch: b, vel: 0 });
        if (tenor) out.push({ at: s.at + h + 1, dur: half - 1, pitch: tenor, vel: -8 });
        for (let j = 2; j < half; j++) { const p = upper[(j - 2) % 3]; if (p) out.push({ at: s.at + h + j, dur: 1, pitch: p, vel: -12, voice: 1 }); }
      }
      return out;
    }
  };

  /* ================================================================= ARRANGE == */
  /** the role of a section in the form */
  function roleOf(sec, si, sections) {
    if (sec.type === 'intro') return 'intro';
    if (sec.type === 'outro') return 'coda';
    if (sec.type === 'solo') return 'cad';
    if (sec.type === 'pre') return 'A2';
    if (sec.type === 'bridge') return 'B';
    if (sec.type === 'chorus') return 'climax';
    // a verse after the climax ("Main theme alone") is quiet
    return sections.slice(0, si).some(s => s.type === 'chorus') ? 'coda' : 'A';
  }
  /** chord segments of a bar (one per chord change) */
  function segmentsOf(song, read, tick, B) {
    const segs = [];
    const inBar = song.chords.filter(ch => ch.tick > tick && ch.tick < tick + B).map(ch => ch.tick - tick);
    const starts = [0, ...inBar];
    starts.forEach((at, i) => {
      const len = (starts[i + 1] ?? B) - at;
      segs.push({ at, len, chord: read(tick + at) });
    });
    return segs;
  }
  /** writes the notes of one bar as a pattern clip (the classical.js helper, keeping triplet marks) */
  function writeBar(track, notes, song, section, bar, B) {
    const clean = [];
    notes.sort((a, b) => a.at - b.at || b.dur - a.dur).forEach(n => {
      if (!(n.at >= 0 && n.at < B && n.dur > 1e-6 && n.pitch >= 21 && n.pitch <= 108)) return;
      const same = clean.filter(m => m.pitch === n.pitch && m.at + m.dur > n.at + 1e-6);
      if (same.some(m => Math.abs(m.at - n.at) < 1e-6)) return;
      same.forEach(m => { m.dur = n.at - m.at; });
      clean.push(n);
    });
    const list = clean.filter(n => n.dur > 1e-6);
    if (!list.length) return;
    const pattern = SDAW.makePattern('notes', section.name + ' · ' + (bar + 1), B, track.color);
    pattern.notes = list.map(n => {
      const note = { id: SDAW.uid('n'), pitch: n.pitch, start: n.at, dur: Math.min(n.dur, B - n.at), voice: n.voice ?? 1, vel: clamp(Math.round(n.vel), 8, 124), tech: n.tech || {} };
      if (n.tup) note.tup = 3;
      return note;
    }).sort((a, b) => a.start - b.start || a.pitch - b.pitch);
    song.patterns.push(pattern);
    track.clips.push({ id: SDAW.uid('clp'), kind: 'pattern', patternId: pattern.id, start: (section.start + bar) * B, len: B });
  }

  P.arrange = function (song, opts, style, sections, H) {
    const piano = song.tracks.find(t => t.styleTrack === 'piano');
    if (!piano) return;
    const x = Object.assign(DEFAULTS(), opts.piano || {});
    const type = P.typeOfIdea(opts), T = typeOf(type);
    const B = SDAW.barTicks(song), beat = SDAW.beatTicks(song), read = SDAW.classical.helpers.chordReader(song, opts);
    const th = themes(opts, type, B, beat);
    const orn = x.ornaments === 'few' ? T.orn * .35 : x.ornaments === 'many' ? Math.min(1, T.orn + .45) : T.orn;
    const runs = x.virtuosity === 'gentle' ? T.runs * .3 : x.virtuosity === 'brilliant' ? Math.min(1, T.runs + .5) : T.runs;
    const st = {};
    const plan = {};
    const R0 = rand(opts.seed, 'plan|' + type);
    // the left-hand pattern and the right-hand writing of each role are chosen once per idea
    ['intro', 'A', 'A2', 'B', 'cad', 'climax', 'coda'].forEach(role => { plan[role] = { lh: pickFrom(R0, T.lh[role]), rh: pickFrom(R0, T.rh[role]) }; });
    const total = sections.reduce((a, s) => Math.max(a, s.start + s.length), 0);
    sections.forEach((sec, si) => {
      const role = roleOf(sec, si, sections), p = plan[role];
      const base = CONFIG.dyn[T.dyn[role]] ?? CONFIG.dyn.mp;
      const theme = role === 'B' ? th.B : th.A;
      for (let bar = 0; bar < sec.length; bar++) {
        const tick = (sec.start + bar) * B, final = sec.start + bar === total - 1;
        const segs = segmentsOf(song, read, tick, B);
        const chord = segs[0].chord, pcs = chord.intervals.map(i => pc(i + chord.root));
        const R = rand(opts.seed, 'bar|' + si + '|' + bar);
        // the dynamic swell of the section: up to its middle, a little down at the end; the coda fades
        const swell = role === 'coda' ? -bar * 3 : Math.round(8 * Math.sin(Math.PI * (bar + .5) / sec.length));
        const c = {
          B, beat, R, st, key: opts.key, mode: opts.mode, pcs, chord, scale: scaleOf(opts.mode, opts.key, pcs),
          phrasePos: bar % 4, periodPos: bar % 8, center: th.center + (role === 'climax' ? 4 : role === 'B' ? -2 : role === 'coda' ? -2 : 0),
          floor: 0, ceiling: 70, bar, role, tempo: opts.tempo,
          // the chord and the bent scale under a given moment of the bar (a bar can hold two chords)
          pcsAt: at => { const sg = segs.filter(x => x.at <= at + 1e-6).pop() || segs[0]; return sg.chord.intervals.map(i => pc(i + sg.chord.root)); },
          scaleAt: at => { const sg = segs.filter(x => x.at <= at + 1e-6).pop() || segs[0]; return scaleOf(opts.mode, opts.key, sg.chord.intervals.map(i => pc(i + sg.chord.root))); }
        };
        let rh = [];
        if (final) {
          // the last bar: a rolled tonic chord over the whole keyboard, held
          const tonicPcs = pcs;
          const b = nearest(36, [pc(chord.bass ?? chord.root)], 28, 43);
          const notes = [{ at: 0, dur: B, pitch: b, vel: 0, voice: 2 }, { at: 0, dur: B, pitch: b + 12, vel: -4, voice: 2 }];
          pitchesIn(tonicPcs, b + 16, b + 26).slice(0, 3).forEach((q, i) => notes.push({ at: .25 * (i + 1), dur: B - .25 * (i + 1), pitch: q, vel: -8, voice: 2 }));
          pitchesIn(tonicPcs, 64, 84).slice(-4).forEach((q, i) => notes.push({ at: 1 + .25 * i, dur: B - 1 - .25 * i, pitch: q, vel: (i === 3 ? 6 : -4), voice: 1 }));
          notes.forEach(n => { n.vel += base + (role === 'coda' ? -4 : 6); });
          writeBar(piano, notes, song, sec, bar, B);
          continue;
        }
        const lastOfSection = bar === sec.length - 1;
        // --- right hand
        const rhStyle = p.rh;
        // an introduction with a melody: the accompaniment alone first, the melody only in its last two bars
        const silentIntro = role === 'intro' && ['cantabile', 'simple', 'sparse', 'chordal'].includes(rhStyle) && bar < sec.length - 2;
        if (rhStyle === 'none' || silentIntro) rh = [];
        else if (rhStyle === 'cadenza') rh = cadenzaBar(c, lastOfSection);
        else if (rhStyle === 'sparse') rh = sparseBar(c, theme);
        else if (rhStyle === 'oscillate') rh = oscillateBar(c, theme);
        else if (rhStyle === 'figuration') rh = figurationBar(c, theme);
        else {
          rh = melodyBar(c, theme, { appoggiatura: ['nocturne', 'elegy', 'liebestraum', 'impressionist'].includes(type), invert: role === 'B' && type === 'bagatelle' });
          if (rhStyle === 'cantabile' || rhStyle === 'simple') rh = ornament(rh, c, rhStyle === 'simple' ? 0 : orn);
          if (rhStyle === 'chordal') rh = chordal(rh, c, false);
          if (rhStyle === 'octaves') rh = chordal(ornament(rh, c, orn * .5), c, true);
          if (rhStyle === 'simple' && role === 'A2') rh = chordal(rh, c, true);       // the theme comes back in octaves
        }
        // a virtuoso run at the end of a section (into the next one)
        if (lastOfSection && runs > 0 && !['cad', 'coda', 'intro'].includes(role) && rhStyle !== 'none' && rhStyle !== 'figuration' && R.chance(runs * .8) && sections[si + 1] && sections[si + 1].type !== 'outro') {
          const keep = rh.filter(n => n.at < B / 2);
          const run = cadenzaBar({ ...c, B: B / 2 }, false).map(n => ({ ...n, at: n.at + B / 2 }));
          if (keep.length) keep[keep.length - 1].dur = Math.min(keep[keep.length - 1].dur, B / 2 - keep[keep.length - 1].at);
          rh = keep.concat(run);
        }
        rh.forEach(n => { n.voice = n.inner ? 3 : 1; n.vel += base + CONFIG.melodyLift + swell + (n.at === 0 ? 4 : 0); });
        // --- left hand (under the right hand)
        const lowestRh = rh.filter(n => !n.orn).reduce((m, n) => Math.min(m, n.pitch), 127);
        c.ceiling = Math.min(72, (lowestRh < 127 ? lowestRh : 76) - 2);
        let lh = [];
        segs.forEach(s => { lh = lh.concat((LH[p.lh] || LH.nocturne)(c, s)); });
        lh.forEach(n => { n.voice = n.voice ?? 2; n.vel += base + swell + (n.at === 0 ? 3 : 0); });
        writeBar(piano, rh.concat(lh), song, sec, bar, B);
      }
    });
    song.title = T.n + ' in ' + (SDAW.songgen.prefersFlats(opts.key, opts.mode) ? SDAW.FLAT_NAMES : SDAW.NOTE_NAMES)[opts.key] + ' ' + opts.mode;
    song.gen = song.gen || {};
    song.gen.pianoType = type;
  };

  /* ==================================================================== PANEL == */
  P.controls = function (parent, sectionColumn, opts, style, sections, row, render) {
    const { el } = SDAW;
    P.prepare(opts, style);
    const x = opts.piano, type = P.typeOfIdea(opts), T = typeOf(type);
    const select = (choices, value, set) => el('select', { onchange: e => { set(e.target.value); render(); } },
      choices.map(([v, h]) => el('option', { value: v, selected: v === value ? true : null }, h)));
    const NOTE = (SDAW.songgen.prefersFlats(opts.key, opts.mode) ? SDAW.FLAT_NAMES : SDAW.NOTE_NAMES)[opts.key];
    parent.append(el('p', { class: 'st-note' }, '🎹 This idea: ' + T.n + ' — ' + T.d + ' · ' + NOTE + ' ' + opts.mode + ' · ' + P.meterOf(opts, style) + ' · ' + opts.tempo + ' BPM'));
    parent.append(el('div', { class: 'ag-sub' }, 'Solo piano'));
    parent.append(row('Piece type', select([['auto', 'Vary with each idea']].concat(typeIds().map(id => [id, CONFIG.types[id].n])), x.type, v => { x.type = v; x.ideaSeed = 0; P.prepare(opts, style); })));
    parent.append(row('Key and tempo', select(CONFIG.keepChoices, x.keep, v => { x.keep = v; if (v === 'vary') x.ideaSeed = 0; P.prepare(opts, style); })));
    parent.append(row('Virtuosity', select(CONFIG.virtuosity, x.virtuosity, v => { x.virtuosity = v; })));
    parent.append(row('Ornaments', select(CONFIG.ornaments, x.ornaments, v => { x.ornaments = v; })));
    sectionColumn.append(el('div', { class: 'ag-sub' }, 'Sections'));
    (sections || []).forEach(s => sectionColumn.append(row(s.name, el('span', { class: 'st-note' }, s.length + ' bars'))));
  };

  // internals, for the automatic tests (tools/ui-test) only
  P._internals = { melodyBar, ornament, sparseBar, oscillateBar, figurationBar, cadenzaBar, chordal, themes, LH, roleOf };

  /* ============================================================ REGISTRATION == */
  const C = SDAW.classical, SG = SDAW.songgen;
  const classical = SDAW.STYLES[CONFIG.styleName];
  const entry = classical?.types?.[CONFIG.typeId];
  if (entry) {
    // the type keeps its id, name and weight; its profile now points to this engine
    entry.set = Object.assign({}, entry.set, {
      profile: { pianoRomantic: true, name: CONFIG.typeName, lead: 'piano', interaction: 'solo' },
      structures: CONFIG.forms.romantic, tempo: [48, 168, 72]
    });
    entry.d = 'Solo piano in the style of the great romantic pianists. Every idea writes a new piece: nocturne, dark sonata, waltz, impromptu, love dream, impressionist piece, gymnopédie, modern neoclassical, ballade and more — each in its own key, tempo and meter. The Piano panel can fix the piece type or keep your key and tempo.';
    entry.tracks = Object.fromEntries(classical.tracks.map(t => [t.id, { on: t.id === 'piano' }]));
    // the old three progressions of this type leave the shared list (the other types keep theirs)
    classical.progs = classical.progs.filter(x => x.t !== CONFIG.typeId).concat(P.progressions('nocturne'));
  }
  // the type of the idea travels with the style (chooseHarmony only receives the style)
  if (SG && !SG.styleOf.pianoRomantic) {
    const styleOf = SG.styleOf;
    SG.styleOf = function (opts) {
      const st = styleOf.apply(this, arguments);
      if (st?.profile?.pianoRomantic) {
        st.profile = Object.assign({}, st.profile, { ideaType: P.typeOfIdea(opts) });
        st.structures = CONFIG.forms[typeOf(st.profile.ideaType).form];
        st.progs = P.progressions(st.profile.ideaType);      // the Progressions step lists the family of this piece type
      }
      return st;
    };
    SG.styleOf.pianoRomantic = true;
  }
  if (SG && !SG.chamberEngine.pianoRomantic) {
    const prev = SG.chamberEngine;
    SG.chamberEngine = style => style?.profile?.pianoRomantic ? P : prev(style);
    SG.chamberEngine.pianoRomantic = true;
  }
  if (C && !C.arrange.pianoRomantic) {
    const arrange = C.arrange, controls = C.controls;
    C.arrange = function (song, opts, style, sections) { return style?.profile?.pianoRomantic ? P.arrange(song, opts, style, sections, C.helpers) : arrange.apply(this, arguments); };
    C.controls = function (parent, sectionColumn, opts, style, sections, row, render) {
      return style?.profile?.pianoRomantic ? P.controls(parent, sectionColumn, opts, style, sections, row, render) : controls.apply(this, arguments);
    };
    Object.assign(C.arrange, arrange);   // keep the flags of earlier hooks (flamenco)
    C.arrange.pianoRomantic = true;
  }
  // concert-styles.js rewrote this type's piano part after the arranger: not any more for this engine
  if (SDAW.concert && !SDAW.concert.chamber.pianoRomantic) {
    const chamber = SDAW.concert.chamber;
    SDAW.concert.chamber = function (song, opts, style, sections) { if (style?.profile?.pianoRomantic) return; return chamber.apply(this, arguments); };
    SDAW.concert.chamber.pianoRomantic = true;
  }
})(window.SDAW);
