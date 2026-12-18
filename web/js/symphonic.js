/* =============================================================================
 *  SYMPHONIC.JS — "Symphonic" style of the Classical family (Full Song generator)
 *  -----------------------------------------------------------------------------
 *  A full symphony orchestra with real recordings (VSCO 2 CE, CC0):
 *    SOLOISTS   solo violin · classical guitar · (piano)
 *    WOODWINDS  flute · oboe · clarinet · bassoon
 *    BRASS      French horn · trumpet · trombone · tuba
 *    PERCUSSION timpani · orchestral percussion (bass drum, snare, cymbals, gong, triangle) · glockenspiel
 *    KEYBOARDS  concert harp · piano · chamber organ
 *    STRINGS    violins I · violins II · violas · cellos · double basses
 *
 *  23 CHARACTERS (the "kind of piece"), each with its own sound, orchestra, harmony and craft:
 *    Classical symphony (Haydn) · Romantic symphony (Tchaikovsky) · Epic film score · Gentle romantic ·
 *    Heroic adventure · Dark dramatic · Beethoven · Mozart · Bach · Vivaldi · Medieval · Impressionist ·
 *    Modern minimalist · Viennese waltz · Grand march · Piano concerto · Guitar concerto · Renaissance ·
 *    Handel · Baroque ground bass · Spanish nationalist · 20th-century neoclassical · Contemporary piano
 *  The craft of each master: Beethoven's motifs, unison openings and sforzandi; Mozart's Alberti
 *  basses and balance; Bach's walking basses, organ continuo, motor rhythms and canons; Vivaldi's
 *  ritornello with a virtuoso solo violin; medieval drones, open fifths, modes and tabor; Debussy's
 *  7th / 9th chords, harp and glockenspiel colours; Glass-like phasing cells; Strauss' oom-pah-pah;
 *  the march oom-pah and snare; the concerto dialogue between a soloist and the orchestra.
 *
 *  10 EMOTIONAL JOURNEYS (any character): tense from the start, tender then growing to a climax,
 *  struggle to triumph, waves of calm and storm, serene, grand opening that fades into a farewell,
 *  mysterious, joyful… — or the character's own arcs. Auto = every idea draws one.
 *
 *  VARIETY — every idea (seed) is a different piece: key, mode, tempo, meter, form, orchestra,
 *  journey, intro kind, textures per section (+ figure variants), melody treatment (solo,
 *  dialogue, hand-off, doubled, canon), themes from character rhythm pools.
 *
 *  Panel (like the Romantic one): 1 Orchestra · 2 Roles and patterns · 3 Music · 4 Sections.
 *  Entry points: S.prepare · S.settings · S.controls · S.arrange · S.chooseHarmony · S.harmonicFamily ·
 *  S.progressions · S.varyDefaults · S.meterOf     Ticks: 16 = one 4/4 bar; 3/4 and 6/8 bars = 12.
 * ============================================================================= */
(function (SDAW) {
  'use strict';
  const S = SDAW.symphonic = {};
  const R = () => SDAW.romantic.engine;          // melody / ornament / harmony / keyboard / guitar helpers (romantic.js)

  /* ============================================================ CONFIG == */
  // every instrument: family (how it plays), group (where the panel lists it), library instrument,
  // registers (lead / acc / bass), mix (vol, pan = orchestra seating)
  const I = (id, name, family, group, inst, reg, vol, pan) => ({ id, name, family, group, inst, reg, vol, pan });
  const CONFIG = {
    instruments: [
      I('soloviolin', 'Solo violin', 'strings', 'solo', 'Solo Violin', { lead: [67, 96], acc: [60, 88] }, .74, -.18),
      I('guitar', 'Classical guitar', 'keys', 'solo', 'Classical Guitar - Nylon', { lead: [59, 81], acc: [40, 71], bass: [40, 52] }, .82, -.05),
      I('flute', 'Flute', 'woodwinds', 'woodwinds', 'Orchestral Flute', { lead: [72, 96], acc: [67, 91] }, .62, -.08),
      I('oboe', 'Oboe', 'woodwinds', 'woodwinds', 'Oboe', { lead: [65, 89], acc: [60, 84] }, .6, .08),
      I('clarinet', 'Clarinet', 'woodwinds', 'woodwinds', 'Clarinet', { lead: [58, 86], acc: [52, 79] }, .58, -.14),
      I('bassoon', 'Bassoon', 'woodwinds', 'woodwinds', 'Bassoon', { lead: [46, 72], acc: [43, 65], bass: [40, 58] }, .58, .14),
      I('horn', 'French horn', 'brass', 'brass', 'French Horn', { lead: [53, 77], acc: [45, 72] }, .64, -.3),
      I('trumpet', 'Trumpet', 'brass', 'brass', 'Orchestral Trumpet', { lead: [60, 84], acc: [55, 79] }, .58, .2),
      I('trombone', 'Trombone', 'brass', 'brass', 'Orchestral Trombone', { lead: [46, 70], acc: [41, 65], bass: [34, 55] }, .58, .34),
      I('tuba', 'Tuba', 'brass', 'brass', 'Tuba', { lead: [36, 58], acc: [33, 55], bass: [29, 50] }, .6, .42),
      I('timpani', 'Timpani', 'percussion', 'percussion', 'Timpani', { acc: [38, 57], bass: [38, 57] }, .72, -.06),
      I('perc', 'Percussion', 'percussion', 'percussion', 'Orchestral Percussion', { acc: [36, 81] }, .6, .1),
      I('glock', 'Glockenspiel', 'percussion', 'percussion', 'Glockenspiel', { lead: [79, 103], acc: [79, 103] }, .4, .22),
      I('harp', 'Harp', 'keys', 'keys', 'Concert Harp', { lead: [62, 89], acc: [38, 79], bass: [31, 50] }, .64, -.45),
      I('piano', 'Piano', 'keys', 'keys', 'Grand Piano', { lead: [60, 88], acc: [36, 76], bass: [31, 50] }, .58, .05),
      I('organ', 'Chamber organ', 'keys', 'keys', 'Chamber Organ', { lead: [60, 84], acc: [48, 76], bass: [36, 55] }, .36, .12),
      I('violin', 'Violins I', 'strings', 'strings', 'Violin Section', { lead: [64, 93], acc: [60, 84] }, .72, -.38),
      I('violin2', 'Violins II', 'strings', 'strings', 'Violin Section', { lead: [60, 86], acc: [55, 79] }, .62, -.14),
      I('viola', 'Violas', 'strings', 'strings', 'Viola Section', { lead: [55, 79], acc: [48, 72] }, .6, .16),
      I('cello', 'Cellos', 'strings', 'strings', 'Cello Section', { lead: [48, 74], acc: [43, 65], bass: [36, 55] }, .64, .32),
      I('bass', 'Double basses', 'strings', 'strings', 'Contrabass', { lead: [36, 55], acc: [33, 52], bass: [28, 48] }, .66, .44)
    ],
    groups: [['solo', 'Soloists'], ['woodwinds', 'Woodwinds'], ['brass', 'Brass'], ['percussion', 'Percussion'], ['keys', 'Harp & keyboards'], ['strings', 'Strings']],
    // keys of the orchestral percussion pack (assets/bowed-strings/orch-percussion.js)
    perc: { bassDrum: 36, snare: 38, snareRoll: 40, gong: 43, crash: 49, susCymbal: 51, swell: 52, triangle: 81 },
    // velocity of every orchestration level (melody / the others)
    levels: {
      calm: { lead: 64, acc: 46 }, solo: { lead: 72, acc: 50 }, chamber: { lead: 76, acc: 56 }, strings: { lead: 80, acc: 62 },
      winds: { lead: 76, acc: 58 }, brass: { lead: 90, acc: 72 }, build: { lead: 80, acc: 58 }, tutti: { lead: 96, acc: 78 }, climax: { lead: 104, acc: 86 },
      cadenza: { lead: 82, acc: 62 }
    },
    // dynamics inside a 4-bar phrase (a small swell toward the 3rd bar; baroque terraces have none)
    phraseSwell: [0, 3, 6, 2],
    // the orchestras ([id, name, instruments])
    presets: [
      ['full', 'Full symphony orchestra', ['flute', 'oboe', 'clarinet', 'bassoon', 'horn', 'trumpet', 'trombone', 'tuba', 'timpani', 'perc', 'harp', 'violin', 'violin2', 'viola', 'cello', 'bass']],
      ['classical', 'Classical orchestra (Haydn / Mozart)', ['flute', 'oboe', 'clarinet', 'bassoon', 'horn', 'trumpet', 'timpani', 'violin', 'violin2', 'viola', 'cello', 'bass']],
      ['beethoven', 'Beethoven orchestra (with trombones)', ['flute', 'oboe', 'clarinet', 'bassoon', 'horn', 'trumpet', 'trombone', 'timpani', 'violin', 'violin2', 'viola', 'cello', 'bass']],
      ['mozart', 'Mozart orchestra (oboes, horns, strings)', ['flute', 'oboe', 'bassoon', 'horn', 'trumpet', 'timpani', 'violin', 'violin2', 'viola', 'cello', 'bass']],
      ['romantic', 'Romantic orchestra', ['flute', 'oboe', 'clarinet', 'bassoon', 'horn', 'trumpet', 'trombone', 'tuba', 'timpani', 'perc', 'harp', 'violin', 'violin2', 'viola', 'cello', 'bass']],
      ['film', 'Epic film orchestra', ['horn', 'trumpet', 'trombone', 'tuba', 'timpani', 'perc', 'piano', 'violin', 'violin2', 'viola', 'cello', 'bass']],
      ['chamber', 'Chamber orchestra', ['flute', 'oboe', 'clarinet', 'bassoon', 'horn', 'violin', 'violin2', 'viola', 'cello', 'bass']],
      ['strings', 'String orchestra', ['violin', 'violin2', 'viola', 'cello', 'bass']],
      ['strings-harp', 'Strings + harp', ['harp', 'violin', 'violin2', 'viola', 'cello', 'bass']],
      ['pastoral', 'Pastoral (woodwinds, horn, harp, strings)', ['flute', 'oboe', 'clarinet', 'horn', 'harp', 'violin', 'violin2', 'viola', 'cello', 'bass']],
      ['strings-brass', 'Strings + brass + timpani', ['horn', 'trumpet', 'trombone', 'tuba', 'timpani', 'violin', 'violin2', 'viola', 'cello', 'bass']],
      ['strings-winds', 'Strings + woodwinds', ['flute', 'oboe', 'clarinet', 'bassoon', 'violin', 'violin2', 'viola', 'cello', 'bass']],
      ['baroque', 'Baroque orchestra (organ continuo)', ['oboe', 'bassoon', 'trumpet', 'timpani', 'organ', 'violin', 'violin2', 'viola', 'cello', 'bass']],
      ['baroque-strings', 'Baroque strings + organ', ['organ', 'violin', 'violin2', 'viola', 'cello', 'bass']],
      ['baroque-winds', 'Baroque flute, oboe + strings', ['flute', 'oboe', 'bassoon', 'organ', 'violin', 'violin2', 'viola', 'cello', 'bass']],
      ['violin-concerto', 'Solo violin + baroque strings', ['soloviolin', 'organ', 'violin', 'violin2', 'viola', 'cello', 'bass']],
      ['violin-orchestra', 'Solo violin + orchestra', ['soloviolin', 'flute', 'oboe', 'clarinet', 'bassoon', 'horn', 'timpani', 'violin', 'violin2', 'viola', 'cello', 'bass']],
      ['medieval', 'Medieval consort (flute, oboe, fiddle, harp, organ, drum)', ['flute', 'oboe', 'soloviolin', 'harp', 'organ', 'viola', 'cello', 'perc']],
      ['medieval-small', 'Medieval trio (flute, fiddle, harp, drum)', ['flute', 'soloviolin', 'harp', 'cello', 'perc']],
      ['impressionist', 'Impressionist orchestra (harp, glockenspiel)', ['flute', 'oboe', 'clarinet', 'bassoon', 'horn', 'harp', 'glock', 'timpani', 'violin', 'violin2', 'viola', 'cello', 'bass']],
      ['minimalist', 'Minimalist ensemble (piano, organ, winds, strings)', ['flute', 'clarinet', 'bassoon', 'horn', 'piano', 'organ', 'violin', 'violin2', 'viola', 'cello', 'bass']],
      ['minimal-keys', 'Minimalist keys + strings', ['piano', 'organ', 'clarinet', 'violin', 'violin2', 'viola', 'cello']],
      ['strauss', 'Strauss orchestra (waltz)', ['flute', 'oboe', 'clarinet', 'bassoon', 'horn', 'trumpet', 'trombone', 'timpani', 'perc', 'harp', 'glock', 'violin', 'violin2', 'viola', 'cello', 'bass']],
      ['march', 'Concert march orchestra', ['flute', 'oboe', 'clarinet', 'bassoon', 'horn', 'trumpet', 'trombone', 'tuba', 'timpani', 'perc', 'glock', 'violin', 'violin2', 'viola', 'cello', 'bass']],
      ['piano-orchestra', 'Piano + classical orchestra', ['piano', 'flute', 'oboe', 'clarinet', 'bassoon', 'horn', 'timpani', 'violin', 'violin2', 'viola', 'cello', 'bass']],
      ['piano-concerto', 'Piano + romantic orchestra', ['piano', 'flute', 'oboe', 'clarinet', 'bassoon', 'horn', 'trumpet', 'trombone', 'timpani', 'violin', 'violin2', 'viola', 'cello', 'bass']],
      ['piano-strings', 'Piano + strings', ['piano', 'violin', 'violin2', 'viola', 'cello', 'bass']],
      ['guitar-concerto', 'Guitar + orchestra', ['guitar', 'flute', 'oboe', 'clarinet', 'bassoon', 'horn', 'violin', 'violin2', 'viola', 'cello', 'bass']],
      ['guitar-strings', 'Guitar + strings', ['guitar', 'violin', 'violin2', 'viola', 'cello', 'bass']],
      ['woodwinds', 'Woodwind quintet', ['flute', 'oboe', 'clarinet', 'bassoon', 'horn']],
      // the eras added on 2026-12-12 (Renaissance, Spanish, neoclassical, contemporary)
      ['renaissance', 'Renaissance consort (recorder, shawm, lute, viols, organ, tabor)', ['flute', 'oboe', 'bassoon', 'guitar', 'organ', 'soloviolin', 'viola', 'cello', 'perc']],
      ['renaissance-viols', 'Renaissance viols + lute and organ', ['soloviolin', 'violin2', 'viola', 'cello', 'bass', 'guitar', 'organ']],
      ['spanish', 'Spanish orchestra (guitar, harp, percussion)', ['guitar', 'flute', 'oboe', 'clarinet', 'bassoon', 'horn', 'trumpet', 'timpani', 'perc', 'harp', 'violin', 'violin2', 'viola', 'cello', 'bass']],
      ['neoclassical', 'Neoclassical chamber orchestra (dry winds, piano, strings)', ['flute', 'oboe', 'clarinet', 'bassoon', 'horn', 'trumpet', 'trombone', 'timpani', 'perc', 'piano', 'violin', 'violin2', 'viola', 'cello', 'bass']],
      ['modern-piano', 'Contemporary piano + string quartet', ['piano', 'violin', 'violin2', 'viola', 'cello']],
      ['modern-piano-cello', 'Contemporary piano, cello and violin', ['piano', 'violin', 'cello']],
      ['brass', 'Brass ensemble + timpani', ['horn', 'trumpet', 'trombone', 'tuba', 'timpani']]
    ],
    // orchestras whose protagonist is a soloist (the orchestra answers it)
    soloistOf: { 'piano-orchestra': 'piano', 'piano-concerto': 'piano', 'piano-strings': 'piano', 'guitar-concerto': 'guitar', 'guitar-strings': 'guitar',
      'violin-concerto': 'soloviolin', 'violin-orchestra': 'soloviolin', 'modern-piano': 'piano', 'modern-piano-cello': 'piano' },

    /*  EMOTIONAL JOURNEYS (applied to any character)
     *    arc = level per section type · curve = level from the position in the piece (growing, farewell, waves)
     *    minor = share of minor keys (null = the character's) · tempo = factor · dyn = dynamics offset
     *    prefer = textures it favours (only those the character owns) · exclude = instruments it silences
     *    intros = the intro kinds it favours · ending                                                        */
    emotions: {
      character: { n: 'The character\'s own drama' },
      tense: { n: 'Tense from the very start', minor: .92, tempo: 1.06, dyn: 4,
        arc: { intro: 'build', verse: 'strings', pre: 'build', chorus: 'climax', bridge: 'strings', solo: 'brass', outro: 'tutti' },
        prefer: { strings: ['tremolo', 'ostinato16', 'ostinato8', 'gallop', 'motor'], timpani: ['rolls', 'epic'], brass: ['swell', 'hits'], bass: ['ostinato8', 'tremolo'] },
        intros: ['roll', 'ostinato', 'unison', 'pulse'], ending: 'tutti' },
      growing: { n: 'Tender, then growing to a great climax', curve: 'growing', dyn: 0, intros: ['solo', 'harp', 'strings', 'drone', 'soloist', 'pulse'], ending: 'tutti' },
      triumph: { n: 'Struggle that ends in triumph', tempo: 1.02,
        arc: { intro: 'calm', verse: 'strings', pre: 'build', chorus: 'tutti', bridge: 'solo', solo: 'build', outro: 'climax' },
        prefer: { brass: ['fanfare', 'chorale'], timpani: ['beats', 'rolls'] }, intros: ['solo', 'roll', 'strings', 'unison'], ending: 'fanfare' },
      waves: { n: 'Waves of calm and storm', curve: 'waves', intros: ['solo', 'chords', 'harp', 'strings'] },
      serene: { n: 'Serene and tender throughout', minor: .15, tempo: .92, dyn: -8,
        arc: { intro: 'solo', verse: 'chamber', pre: 'strings', chorus: 'strings', bridge: 'calm', solo: 'winds', outro: 'calm' },
        prefer: { strings: ['sustain', 'arpeggio', 'pizz', 'drone'], winds: ['sustain', 'arpeggio'], keys: ['rolling', 'flowing', 'wave', 'gliss'] },
        exclude: ['trumpet', 'trombone', 'tuba', 'perc', 'timpani'], intros: ['solo', 'harp', 'strings', 'drone', 'soloist'], ending: 'soft' },
      farewell: { n: 'Grand opening that fades into a farewell', curve: 'farewell', minor: .6, tempo: .96, intros: ['chords', 'unison', 'fanfare', 'continuo'], ending: 'soft' },
      mystery: { n: 'Mysterious and suspenseful', minor: .9, tempo: .95, dyn: -6,
        arc: { intro: 'calm', verse: 'solo', pre: 'build', chorus: 'strings', bridge: 'calm', solo: 'winds', outro: 'calm' },
        prefer: { strings: ['tremolo', 'pizz', 'sustain', 'drone'], winds: ['sustain', 'trill'], timpani: ['rolls'], keys: ['rolled', 'ostinato', 'gliss'] },
        exclude: ['trumpet', 'perc'], intros: ['roll', 'solo', 'strings', 'drone', 'pulse'], ending: 'soft' },
      joyful: { n: 'Joyful and bright', minor: .1, tempo: 1.06, dyn: 2,
        arc: { intro: 'tutti', verse: 'chamber', pre: 'winds', chorus: 'tutti', bridge: 'winds', solo: 'chamber', outro: 'tutti' },
        prefer: { strings: ['syncop', 'ostinato8', 'alberti', 'pizz', 'stabs', 'waltz', 'oompah', 'motor'], winds: ['staccato', 'arpeggio'] },
        intros: ['chords', 'fanfare', 'strings', 'continuo'], ending: 'tutti' }
    },

    /*  The characters (song types). Every list is a POOL the idea (seed) draws from:
     *    tempo [lo, hi, mid] · minor = share of minor-key pieces · keys per mode · meters / forms (weights)
     *    presets = the orchestras it may use · harmony families · leads = melody instruments · big = who sings
     *    the tutti / climax · styles = lead styles · arcs = level per section type · intros = kinds of intro
     *    tex = texture pools per family · rhythms = theme rhythm pool · emotions = journeys it may take
     *    craft flags: terraced (baroque dynamics), accents (sforzandi), canon (share of imitation),
     *    soloist + soloStyle (concertos), dyn (dynamics offset)                                              */
    characters: {
      classical: {
        n: 'Classical symphony (Haydn)', tempo: [92, 152, 120], minor: .3, big: ['violin', 'flute', 'oboe'],
        keys: { major: ['C', 'D', 'G', 'F', 'Bb', 'Eb', 'A'], minor: ['G', 'C', 'D', 'A'] },
        meters: [['4/4', 6], ['3/4', 3], ['6/8', 1]], forms: [['Standard', 4], ['Rondo', 3], ['Overture', 2], ['Extended', 2], ['Short', 1], ['Arch', 1]],
        presets: [['classical', 6], ['chamber', 3], ['strings-winds', 2], ['piano-orchestra', 1], ['strings', 1]],
        harmony: ['classical', 'circle', 'pop'], leads: ['violin', 'flute', 'oboe', 'clarinet', 'horn'], styles: ['expressive', 'expressive', 'simple', 'virtuoso'],
        arcs: [
          { intro: 'tutti', verse: 'chamber', pre: 'winds', chorus: 'tutti', bridge: 'strings', solo: 'winds', outro: 'tutti' },
          { intro: 'strings', verse: 'strings', pre: 'build', chorus: 'tutti', bridge: 'winds', solo: 'chamber', outro: 'tutti' },
          { intro: 'winds', verse: 'chamber', pre: 'strings', chorus: 'tutti', bridge: 'calm', solo: 'winds', outro: 'tutti' },
          { intro: 'tutti', verse: 'strings', pre: 'chamber', chorus: 'tutti', bridge: 'winds', solo: 'strings', outro: 'calm' }
        ],
        intros: ['chords', 'chords', 'fanfare', 'solo', 'strings', 'chorale'],
        tex: { strings: ['syncop', 'alberti', 'ostinato8', 'sustain', 'arpeggio', 'pizz', 'stabs'], winds: ['sustain', 'staccato', 'arpeggio', 'trill'],
          brass: ['chorale', 'hits', 'fanfare'], timpani: ['cadence', 'beats', 'rolls'], perc: ['cymbals', 'triangle'], keys: ['alberti', 'flowing', 'block', 'waltz', 'octaves'] },
        rhythms: 'classical', canon: .08, emotions: [['character', 3], ['joyful', 2], ['waves', 1], ['triumph', 1], ['growing', 1]]
      },
      romantic: {
        n: 'Romantic symphony (Tchaikovsky)', tempo: [60, 112, 82], minor: .5, big: ['violin', 'horn', 'cello'],
        keys: { major: ['Eb', 'Db', 'Ab', 'E', 'D', 'C', 'F'], minor: ['B', 'E', 'F', 'C', 'G#', 'D', 'F#'] },
        meters: [['4/4', 5], ['3/4', 3], ['6/8', 3]], forms: [['Standard', 3], ['Extended', 2], ['Overture', 2], ['Film', 1], ['Rondo', 1], ['Arch', 2]],
        presets: [['romantic', 6], ['full', 3], ['strings-harp', 2], ['piano-concerto', 1], ['guitar-strings', 1], ['strings', 1]],
        harmony: ['chromatic', 'descending', 'ballad', 'cinematic'], leads: ['violin', 'horn', 'cello', 'oboe', 'clarinet', 'flute'], styles: ['expressive', 'lyrical', 'virtuoso'],
        arcs: [
          { intro: 'solo', verse: 'strings', pre: 'build', chorus: 'tutti', bridge: 'winds', solo: 'solo', outro: 'calm' },
          { intro: 'calm', verse: 'winds', pre: 'strings', chorus: 'climax', bridge: 'solo', solo: 'chamber', outro: 'calm' },
          { intro: 'build', verse: 'chamber', pre: 'build', chorus: 'tutti', bridge: 'strings', solo: 'winds', outro: 'tutti' },
          { intro: 'winds', verse: 'solo', pre: 'build', chorus: 'strings', bridge: 'brass', solo: 'strings', outro: 'calm' }
        ],
        intros: ['solo', 'harp', 'chorale', 'roll', 'strings', 'solo'],
        tex: { strings: ['tremolo', 'sustain', 'arpeggio', 'ostinato8', 'pizz', 'syncop'], winds: ['sustain', 'arpeggio', 'trill'],
          brass: ['chorale', 'swell', 'hits'], timpani: ['rolls', 'beats', 'cadence'], perc: ['cymbals', 'triangle'], keys: ['flowing', 'rolling', 'gliss', 'cascade', 'rolled', 'wave'] },
        rhythms: 'lyrical', emotions: [['character', 3], ['growing', 2], ['waves', 2], ['farewell', 1], ['tense', 1], ['triumph', 1]]
      },
      epic: {
        n: 'Epic film score', tempo: [76, 144, 110], minor: .85, big: ['horn', 'trumpet', 'violin'],
        keys: { major: ['D', 'C', 'Eb', 'F'], minor: ['D', 'C', 'E', 'A', 'G', 'F', 'B'] },
        meters: [['4/4', 6], ['6/8', 2], ['3/4', 1]], forms: [['Film', 4], ['Standard', 2], ['Extended', 1], ['Overture', 1], ['Arch', 1]],
        presets: [['film', 6], ['full', 4], ['strings-brass', 3]],
        harmony: ['epic', 'cinematic', 'dark', 'heroic'], leads: ['horn', 'violin', 'trumpet', 'cello', 'trombone'], styles: ['simple', 'simple', 'lyrical'],
        arcs: [
          { intro: 'build', verse: 'brass', pre: 'build', chorus: 'climax', bridge: 'calm', solo: 'strings', outro: 'tutti' },
          { intro: 'calm', verse: 'strings', pre: 'build', chorus: 'tutti', bridge: 'solo', solo: 'brass', outro: 'climax' },
          { intro: 'solo', verse: 'build', pre: 'brass', chorus: 'climax', bridge: 'calm', solo: 'strings', outro: 'calm' },
          { intro: 'brass', verse: 'strings', pre: 'build', chorus: 'climax', bridge: 'winds', solo: 'build', outro: 'tutti' }
        ],
        intros: ['ostinato', 'roll', 'solo', 'fanfare', 'chorale', 'unison'],
        tex: { strings: ['ostinato16', 'ostinato8', 'tremolo', 'gallop', 'sustain'], winds: ['sustain', 'arpeggio', 'staccato'],
          brass: ['chorale', 'hits', 'swell', 'fanfare'], timpani: ['epic', 'rolls', 'beats'], perc: ['film', 'cymbals'], keys: ['ostinato', 'block', 'octaves', 'rolling'] },
        rhythms: 'broad', emotions: [['character', 3], ['tense', 3], ['growing', 2], ['triumph', 2]]
      },
      gentle: {
        n: 'Gentle romantic (soft symphonic)', tempo: [54, 92, 70], minor: .2, big: ['violin', 'flute', 'horn'], dyn: -2,
        keys: { major: ['F', 'G', 'D', 'Eb', 'Ab', 'C', 'Bb'], minor: ['D', 'E', 'A'] },
        meters: [['4/4', 4], ['3/4', 4], ['6/8', 3]], forms: [['Standard', 3], ['Short', 2], ['Rondo', 2], ['Extended', 1], ['Arch', 2]],
        presets: [['pastoral', 6], ['strings-harp', 4], ['chamber', 2], ['strings-winds', 2], ['piano-strings', 1], ['guitar-strings', 1]],
        harmony: ['pastoral', 'ballad', 'pop', 'descending'], leads: ['flute', 'violin', 'clarinet', 'oboe', 'horn', 'harp', 'cello'], styles: ['lyrical', 'lyrical', 'expressive'],
        arcs: [
          { intro: 'solo', verse: 'chamber', pre: 'strings', chorus: 'strings', bridge: 'winds', solo: 'solo', outro: 'calm' },
          { intro: 'calm', verse: 'winds', pre: 'chamber', chorus: 'tutti', bridge: 'solo', solo: 'winds', outro: 'calm' },
          { intro: 'chamber', verse: 'solo', pre: 'strings', chorus: 'chamber', bridge: 'calm', solo: 'strings', outro: 'solo' }
        ],
        intros: ['harp', 'solo', 'chorale', 'strings', 'harp', 'soloist'],
        tex: { strings: ['sustain', 'arpeggio', 'pizz', 'ostinato8'], winds: ['sustain', 'arpeggio', 'trill'],
          brass: ['chorale', 'swell'], timpani: ['cadence', 'rolls'], perc: ['triangle', 'cymbals'], keys: ['rolling', 'flowing', 'gliss', 'rolled', 'wave', 'waltz'] },
        rhythms: 'lyrical', emotions: [['character', 3], ['serene', 3], ['growing', 1], ['farewell', 1]]
      },
      heroic: {
        n: 'Heroic adventure (film)', tempo: [96, 152, 124], minor: .2, big: ['trumpet', 'horn', 'violin'],
        keys: { major: ['Bb', 'Eb', 'C', 'D', 'F', 'G'], minor: ['D', 'C', 'G'] },
        meters: [['4/4', 6], ['6/8', 3]], forms: [['Film', 3], ['Standard', 3], ['Overture', 2], ['Extended', 1], ['Rondo', 1]],
        presets: [['full', 6], ['film', 3], ['strings-brass', 3], ['romantic', 2]],
        harmony: ['heroic', 'cinematic', 'pop', 'classical'], leads: ['trumpet', 'horn', 'violin', 'flute'], styles: ['simple', 'expressive', 'simple'],
        arcs: [
          { intro: 'tutti', verse: 'strings', pre: 'build', chorus: 'climax', bridge: 'winds', solo: 'brass', outro: 'tutti' },
          { intro: 'brass', verse: 'chamber', pre: 'build', chorus: 'tutti', bridge: 'calm', solo: 'strings', outro: 'climax' },
          { intro: 'build', verse: 'brass', pre: 'strings', chorus: 'climax', bridge: 'winds', solo: 'tutti', outro: 'tutti' }
        ],
        intros: ['fanfare', 'fanfare', 'ostinato', 'roll', 'chords'],
        tex: { strings: ['gallop', 'ostinato16', 'ostinato8', 'syncop', 'tremolo'], winds: ['staccato', 'arpeggio', 'sustain', 'trill'],
          brass: ['fanfare', 'hits', 'chorale'], timpani: ['epic', 'beats', 'rolls'], perc: ['march', 'cymbals', 'film'], keys: ['rolling', 'ostinato', 'block', 'gliss'] },
        rhythms: 'heroic', emotions: [['character', 3], ['triumph', 3], ['joyful', 1], ['growing', 1]]
      },
      dark: {
        n: 'Dark dramatic', tempo: [56, 108, 76], minor: .92, big: ['horn', 'cello', 'violin'],
        keys: { major: ['C', 'D'], minor: ['C', 'D', 'F', 'Bb', 'E', 'G', 'B'] },
        meters: [['4/4', 4], ['3/4', 3], ['6/8', 2]], forms: [['Standard', 3], ['Film', 2], ['Extended', 1], ['Rondo', 1], ['Arch', 1]],
        presets: [['romantic', 5], ['film', 3], ['strings-brass', 3], ['strings', 2], ['piano-strings', 1]],
        harmony: ['dark', 'epic', 'chromatic'], leads: ['cello', 'horn', 'viola', 'bassoon', 'violin', 'clarinet'], styles: ['lyrical', 'expressive'],
        arcs: [
          { intro: 'calm', verse: 'strings', pre: 'build', chorus: 'tutti', bridge: 'solo', solo: 'brass', outro: 'calm' },
          { intro: 'solo', verse: 'chamber', pre: 'build', chorus: 'climax', bridge: 'calm', solo: 'strings', outro: 'solo' },
          { intro: 'build', verse: 'strings', pre: 'brass', chorus: 'tutti', bridge: 'winds', solo: 'build', outro: 'calm' }
        ],
        intros: ['roll', 'solo', 'strings', 'chorale', 'ostinato', 'unison'],
        tex: { strings: ['tremolo', 'ostinato8', 'sustain', 'pizz', 'ostinato16'], winds: ['sustain', 'trill', 'arpeggio'],
          brass: ['swell', 'chorale', 'hits'], timpani: ['rolls', 'beats', 'cadence', 'epic'], perc: ['film', 'cymbals'], keys: ['rolled', 'ostinato', 'rolling', 'octaves'] },
        rhythms: 'broad', emotions: [['character', 3], ['tense', 2], ['mystery', 3], ['farewell', 1]]
      },
      /* ---------------------------------------------------------- THE MASTERS -- */
      beethoven: {
        n: 'Beethoven (heroic, dramatic classical)', tempo: [72, 168, 116], minor: .6, big: ['violin', 'horn', 'flute'], accents: true,
        keys: { major: ['Eb', 'C', 'F', 'D', 'A', 'Bb'], minor: ['C', 'F', 'D', 'A', 'E'] },
        meters: [['4/4', 6], ['3/4', 3], ['6/8', 1]], forms: [['Standard', 3], ['Overture', 2], ['Extended', 2], ['Arch', 1], ['Rondo', 1]],
        presets: [['beethoven', 6], ['classical', 3], ['piano-orchestra', 1]],
        harmony: ['classical', 'circle', 'chromatic'], leads: ['violin', 'flute', 'oboe', 'clarinet', 'horn', 'cello'], styles: ['simple', 'expressive', 'simple'],
        arcs: [
          { intro: 'tutti', verse: 'strings', pre: 'build', chorus: 'climax', bridge: 'calm', solo: 'winds', outro: 'tutti' },
          { intro: 'calm', verse: 'chamber', pre: 'build', chorus: 'tutti', bridge: 'strings', solo: 'build', outro: 'climax' },
          { intro: 'tutti', verse: 'calm', pre: 'build', chorus: 'tutti', bridge: 'winds', solo: 'strings', outro: 'tutti' }
        ],
        intros: ['unison', 'unison', 'chords', 'chords', 'roll', 'strings'],
        tex: { strings: ['tremolo', 'syncop', 'ostinato8', 'stabs', 'sustain', 'alberti'], winds: ['sustain', 'staccato', 'stabs'],
          brass: ['chorale', 'hits', 'fanfare'], timpani: ['beats', 'rolls', 'cadence'], perc: ['none'], keys: ['block', 'octaves', 'alberti'] },
        rhythms: 'fate', canon: .1, emotions: [['character', 3], ['tense', 2], ['triumph', 3], ['waves', 2]]
      },
      mozart: {
        n: 'Mozart (elegant, balanced classical)', tempo: [84, 152, 120], minor: .25, big: ['violin', 'flute', 'oboe'],
        keys: { major: ['C', 'D', 'G', 'F', 'Bb', 'Eb', 'A'], minor: ['G', 'D', 'C', 'A'] },
        meters: [['4/4', 5], ['3/4', 4], ['6/8', 2]], forms: [['Standard', 3], ['Rondo', 3], ['Short', 1], ['Overture', 1], ['Extended', 1]],
        presets: [['mozart', 6], ['classical', 3], ['piano-orchestra', 2], ['strings', 1], ['woodwinds', 1]],
        harmony: ['classical', 'circle', 'pop'], leads: ['violin', 'flute', 'oboe', 'piano', 'clarinet', 'bassoon'], styles: ['expressive', 'expressive', 'virtuoso'],
        arcs: [
          { intro: 'tutti', verse: 'chamber', pre: 'winds', chorus: 'tutti', bridge: 'strings', solo: 'winds', outro: 'tutti' },
          { intro: 'strings', verse: 'strings', pre: 'chamber', chorus: 'tutti', bridge: 'winds', solo: 'chamber', outro: 'tutti' },
          { intro: 'chamber', verse: 'winds', pre: 'strings', chorus: 'tutti', bridge: 'calm', solo: 'strings', outro: 'chamber' }
        ],
        intros: ['chords', 'strings', 'solo', 'chorale', 'chords'],
        tex: { strings: ['alberti', 'syncop', 'pizz', 'sustain', 'stabs', 'ostinato8', 'arpeggio'], winds: ['sustain', 'staccato', 'arpeggio', 'trill'],
          brass: ['chorale', 'hits'], timpani: ['cadence', 'beats'], perc: ['none'], keys: ['alberti', 'flowing', 'waltz'] },
        rhythms: 'classical', canon: .08, emotions: [['character', 4], ['joyful', 3], ['serene', 1], ['waves', 1]]
      },
      bach: {
        n: 'Bach (baroque counterpoint)', tempo: [66, 124, 92], minor: .45, big: ['violin', 'trumpet', 'oboe'], terraced: true,
        keys: { major: ['D', 'G', 'C', 'F', 'Bb'], minor: ['D', 'B', 'A', 'G', 'C', 'E'] },
        meters: [['4/4', 6], ['3/4', 3], ['6/8', 2]], forms: [['Ritornello', 3], ['Standard', 2], ['Rondo', 1], ['Short', 1]],
        presets: [['baroque', 5], ['baroque-strings', 3], ['baroque-winds', 3]],
        harmony: ['baroque', 'circle'], leads: ['violin', 'oboe', 'trumpet', 'flute'], styles: ['expressive', 'virtuoso'],
        arcs: [
          { intro: 'tutti', verse: 'strings', pre: 'chamber', chorus: 'tutti', bridge: 'chamber', solo: 'strings', outro: 'tutti' },
          { intro: 'strings', verse: 'chamber', pre: 'strings', chorus: 'tutti', bridge: 'winds', solo: 'chamber', outro: 'tutti' }
        ],
        intros: ['continuo', 'continuo', 'chords', 'strings'],
        tex: { strings: ['motor', 'motor', 'sustain', 'stabs', 'pizz'], bass: ['walking', 'walking', 'walking', 'ostinato8'], winds: ['sustain', 'staccato'],
          brass: ['fanfare', 'hits', 'chorale'], timpani: ['beats', 'cadence'], perc: ['none'], keys: ['continuo'] },
        rhythms: 'baroque', canon: .45, emotions: [['character', 5], ['joyful', 1], ['serene', 1]]
      },
      vivaldi: {
        n: 'Vivaldi (baroque violin concerto)', tempo: [88, 152, 120], minor: .45, big: ['violin'], terraced: true, soloist: 'soloviolin', soloStyle: 'virtuoso',
        keys: { major: ['E', 'D', 'G', 'C', 'F', 'A'], minor: ['G', 'A', 'E', 'D', 'F', 'B'] },
        meters: [['4/4', 6], ['3/4', 2], ['6/8', 2]], forms: [['Ritornello', 5], ['Concerto', 1], ['Short', 1]],
        presets: [['violin-concerto', 7], ['violin-orchestra', 1]],
        harmony: ['baroque', 'circle', 'classical'], leads: ['soloviolin', 'violin'], styles: ['virtuoso', 'expressive'],
        arcs: [
          { intro: 'tutti', verse: 'solo', pre: 'strings', chorus: 'tutti', bridge: 'solo', solo: 'cadenza', outro: 'tutti' },
          { intro: 'tutti', verse: 'chamber', pre: 'solo', chorus: 'tutti', bridge: 'solo', solo: 'cadenza', outro: 'tutti' }
        ],
        intros: ['continuo', 'chords', 'strings'],
        tex: { strings: ['motor', 'motor', 'stabs', 'tremolo', 'pizz', 'sustain'], bass: ['walking', 'ostinato8', 'walking'], winds: ['sustain', 'staccato'],
          brass: ['chorale'], timpani: ['cadence'], perc: ['none'], keys: ['continuo'] },
        rhythms: 'baroque', canon: .12, emotions: [['character', 5], ['tense', 1], ['joyful', 2]]
      },
      medieval: {
        n: 'Medieval / early music (drones, modes, dances)', tempo: [60, 126, 96], minor: .6, big: ['flute', 'soloviolin', 'oboe'], dyn: -4,
        keys: { major: ['D', 'G', 'F', 'C'], minor: ['D', 'E', 'A', 'G'] },
        meters: [['6/8', 5], ['3/4', 4], ['4/4', 2]], forms: [['Estampie', 4], ['Short', 2], ['Rondo', 1]],
        presets: [['medieval', 6], ['medieval-small', 4]],
        harmony: ['modal'], leads: ['flute', 'oboe', 'soloviolin', 'harp'], styles: ['simple', 'expressive'],
        arcs: [
          { intro: 'calm', verse: 'chamber', pre: 'solo', chorus: 'tutti', bridge: 'calm', solo: 'winds', outro: 'chamber' },
          { intro: 'solo', verse: 'winds', pre: 'chamber', chorus: 'tutti', bridge: 'solo', solo: 'chamber', outro: 'tutti' }
        ],
        intros: ['drone', 'drone', 'solo', 'harp'],
        tex: { strings: ['drone', 'drone', 'pizz', 'sustain'], bass: ['drone', 'pizz'], winds: ['sustain', 'staccato'], brass: ['chorale'],
          timpani: ['cadence'], perc: ['tabor', 'tabor', 'triangle'], keys: ['drone', 'rolling', 'rolled'] },
        rhythms: 'medieval', canon: .25, emotions: [['character', 4], ['serene', 2], ['mystery', 1], ['joyful', 2]]
      },
      impressionist: {
        n: 'Impressionist (Debussy / Ravel)', tempo: [50, 88, 66], minor: .25, big: ['violin', 'flute', 'horn'], dyn: -5,
        keys: { major: ['Db', 'Gb', 'E', 'A', 'D', 'F'], minor: ['C#', 'F#', 'D', 'E'] },
        meters: [['4/4', 3], ['3/4', 3], ['6/8', 3]], forms: [['Arch', 3], ['Standard', 2], ['Short', 2], ['Film', 1]],
        presets: [['impressionist', 7], ['strings-harp', 2], ['pastoral', 2]],
        harmony: ['impressionist', 'impressionist', 'pastoral'], leads: ['flute', 'oboe', 'clarinet', 'violin', 'horn', 'harp'], styles: ['lyrical', 'expressive'],
        arcs: [
          { intro: 'calm', verse: 'winds', pre: 'strings', chorus: 'tutti', bridge: 'solo', solo: 'winds', outro: 'calm' },
          { intro: 'solo', verse: 'chamber', pre: 'build', chorus: 'strings', bridge: 'calm', solo: 'winds', outro: 'solo' },
          { intro: 'winds', verse: 'calm', pre: 'chamber', chorus: 'climax', bridge: 'winds', solo: 'strings', outro: 'calm' }
        ],
        intros: ['harp', 'solo', 'strings', 'harp'],
        tex: { strings: ['tremolo', 'sustain', 'arpeggio', 'pizz'], winds: ['arpeggio', 'sustain', 'trill'], brass: ['swell', 'chorale'],
          timpani: ['rolls', 'cadence'], perc: ['none'], keys: ['gliss', 'rolling', 'flowing', 'cascade', 'wave'], glock: ['sparkle', 'chime'] },
        rhythms: 'impressionist', emotions: [['character', 3], ['serene', 2], ['mystery', 2], ['waves', 2], ['growing', 1]]
      },
      minimalist: {
        n: 'Modern minimalist (Glass / Nyman)', tempo: [100, 152, 126], minor: .5, big: ['violin', 'horn'], dyn: -2,
        keys: { major: ['C', 'D', 'G', 'A', 'F'], minor: ['A', 'D', 'E', 'C', 'F#'] },
        meters: [['4/4', 6], ['6/8', 2], ['3/4', 2]], forms: [['Minimal', 5], ['Film', 2], ['Arch', 1]],
        presets: [['minimalist', 6], ['minimal-keys', 4]],
        harmony: ['minimal', 'cinematic'], leads: ['violin', 'cello', 'horn', 'clarinet', 'flute'], styles: ['simple', 'lyrical'],
        arcs: [
          { intro: 'build', verse: 'chamber', pre: 'build', chorus: 'tutti', bridge: 'calm', solo: 'build', outro: 'strings' },
          { intro: 'calm', verse: 'build', pre: 'strings', chorus: 'climax', bridge: 'chamber', solo: 'build', outro: 'calm' }
        ],
        intros: ['pulse', 'pulse', 'strings', 'ostinato'],
        tex: { strings: ['minimal', 'minimal', 'minimal', 'ostinato8'], winds: ['minimal', 'minimal', 'sustain'], brass: ['chorale', 'swell'],
          timpani: ['cadence', 'rolls'], perc: ['none'], keys: ['minimal', 'minimal', 'ostinato'] },
        rhythms: 'minimal', emotions: [['character', 3], ['growing', 3], ['tense', 2], ['waves', 1]]
      },
      waltz: {
        n: 'Viennese waltz (Strauss)', tempo: [150, 192, 172], minor: .1, big: ['violin', 'flute'],
        keys: { major: ['D', 'F', 'Bb', 'Eb', 'G', 'A'], minor: ['A', 'D'] },
        meters: [['3/4', 1]], forms: [['Waltz', 5], ['Rondo', 1], ['Standard', 1]],
        presets: [['strauss', 7], ['romantic', 1], ['strings-harp', 1]],
        harmony: ['classical', 'pop', 'ballad'], leads: ['violin', 'flute', 'clarinet', 'cello', 'horn'], styles: ['expressive', 'simple'],
        arcs: [
          { intro: 'strings', verse: 'chamber', pre: 'winds', chorus: 'tutti', bridge: 'winds', solo: 'strings', outro: 'tutti' },
          { intro: 'calm', verse: 'strings', pre: 'build', chorus: 'tutti', bridge: 'chamber', solo: 'winds', outro: 'climax' }
        ],
        intros: ['strings', 'chords', 'harp', 'solo'],
        tex: { strings: ['waltz', 'waltz', 'waltz', 'tremolo', 'pizz'], bass: ['waltz'], winds: ['sustain', 'staccato', 'trill'], brass: ['waltz', 'chorale'],
          timpani: ['downbeat', 'rolls'], perc: ['triangle', 'cymbals'], keys: ['waltz', 'gliss', 'rolling'], glock: ['sparkle', 'chime'] },
        rhythms: 'waltz', emotions: [['character', 4], ['joyful', 3], ['farewell', 1]]
      },
      march: {
        n: 'Grand march (Elgar / Sousa)', tempo: [104, 128, 116], minor: .05, big: ['trumpet', 'horn', 'violin'],
        keys: { major: ['Bb', 'Eb', 'F', 'D', 'G', 'C'], minor: ['C', 'D'] },
        meters: [['4/4', 6], ['6/8', 4]], forms: [['March', 5], ['Standard', 1], ['Short', 1]],
        presets: [['march', 7], ['full', 2], ['brass', 1]],
        harmony: ['heroic', 'classical', 'pop'], leads: ['trumpet', 'horn', 'flute', 'violin', 'clarinet'], styles: ['simple', 'simple', 'expressive'],
        arcs: [
          { intro: 'brass', verse: 'tutti', pre: 'winds', chorus: 'tutti', bridge: 'chamber', solo: 'brass', outro: 'climax' },
          { intro: 'tutti', verse: 'brass', pre: 'build', chorus: 'tutti', bridge: 'strings', solo: 'winds', outro: 'climax' }
        ],
        intros: ['fanfare', 'fanfare', 'chords', 'unison'],
        tex: { strings: ['oompah', 'oompah', 'oompah', 'syncop', 'tremolo'], bass: ['oompah'], winds: ['oompah', 'staccato', 'sustain', 'trill'],
          brass: ['oompah', 'fanfare', 'hits', 'chorale'], timpani: ['beats', 'rolls'], perc: ['march', 'march', 'cymbals'], keys: ['block'], glock: ['chime', 'sparkle'] },
        rhythms: 'march', emotions: [['character', 5], ['triumph', 3]]
      },
      pianoconcerto: {
        n: 'Piano concerto (Rachmaninoff / Grieg)', tempo: [60, 120, 84], minor: .6, big: ['violin', 'horn', 'cello'], soloist: 'piano', soloStyle: 'expressive',
        keys: { major: ['C', 'Db', 'Eb', 'A', 'E', 'F'], minor: ['A', 'C', 'F#', 'D', 'E', 'B'] },
        meters: [['4/4', 5], ['3/4', 3], ['6/8', 2]], forms: [['Concerto', 5], ['Extended', 2], ['Standard', 1]],
        presets: [['piano-concerto', 6], ['piano-orchestra', 3], ['piano-strings', 2]],
        harmony: ['chromatic', 'descending', 'ballad', 'cinematic', 'classical'], leads: ['piano', 'violin', 'horn', 'cello', 'oboe'], styles: ['expressive', 'lyrical', 'virtuoso'],
        arcs: [
          { intro: 'tutti', verse: 'solo', pre: 'chamber', chorus: 'tutti', bridge: 'calm', solo: 'cadenza', outro: 'climax' },
          { intro: 'cadenza', verse: 'strings', pre: 'build', chorus: 'climax', bridge: 'solo', solo: 'cadenza', outro: 'tutti' }
        ],
        intros: ['soloist', 'soloist', 'chords', 'unison', 'roll', 'strings'],
        tex: { strings: ['sustain', 'tremolo', 'pizz', 'arpeggio', 'syncop'], winds: ['sustain', 'arpeggio'], brass: ['chorale', 'swell', 'hits'],
          timpani: ['rolls', 'beats', 'cadence'], perc: ['cymbals', 'none'], keys: ['cascade', 'flowing', 'octaves', 'rolling', 'wave'] },
        rhythms: 'lyrical', emotions: [['character', 3], ['growing', 2], ['tense', 1], ['triumph', 2], ['farewell', 1]]
      },
      guitarconcerto: {
        n: 'Guitar concerto (Rodrigo / Spanish)', tempo: [56, 112, 76], minor: .55, big: ['violin', 'oboe'], soloist: 'guitar', soloStyle: 'expressive', dyn: -3,
        keys: { major: ['D', 'A', 'E', 'G', 'C'], minor: ['B', 'E', 'A', 'D', 'F#'] },
        meters: [['4/4', 3], ['3/4', 4], ['6/8', 3]], forms: [['Concerto', 4], ['Standard', 2], ['Arch', 1], ['Short', 1]],
        presets: [['guitar-concerto', 6], ['guitar-strings', 4]],
        harmony: ['spanish', 'spanish', 'ballad', 'pastoral'], leads: ['guitar', 'oboe', 'flute', 'violin', 'cello'], styles: ['expressive', 'lyrical'],
        arcs: [
          { intro: 'solo', verse: 'solo', pre: 'winds', chorus: 'tutti', bridge: 'calm', solo: 'cadenza', outro: 'calm' },
          { intro: 'cadenza', verse: 'chamber', pre: 'strings', chorus: 'strings', bridge: 'solo', solo: 'cadenza', outro: 'solo' }
        ],
        intros: ['soloist', 'soloist', 'strings', 'solo'],
        tex: { strings: ['pizz', 'sustain', 'pizz', 'tremolo'], winds: ['sustain', 'arpeggio'], brass: ['chorale'], timpani: ['cadence'], perc: ['none'],
          keys: ['rolling'], guitar: ['pimami', 'pima', 'tremolo', 'travis', 'bassChords'] },
        rhythms: 'lyrical', emotions: [['character', 4], ['serene', 2], ['farewell', 1], ['mystery', 1]]
      },
      /* ---- the eras added on 2026-12-12: every theme, chord path and figure is generated (no quotations) ---- */
      renaissance: {
        n: 'Renaissance (dances and consort: pavane, galliard)', tempo: [60, 132, 92], minor: .55, big: ['flute', 'soloviolin', 'oboe'], dyn: -3,
        keys: { major: ['G', 'F', 'D', 'C'], minor: ['D', 'G', 'A', 'E'] },
        meters: [['4/4', 5], ['3/4', 4], ['6/8', 1]], forms: [['Pavane', 4], ['Estampie', 2], ['Variations', 1], ['Short', 2]],
        presets: [['renaissance', 6], ['renaissance-viols', 3], ['medieval-small', 1]],
        harmony: ['renaissance', 'renaissance', 'modal'], leads: ['flute', 'soloviolin', 'oboe', 'guitar'], styles: ['simple', 'expressive'],
        arcs: [
          { intro: 'solo', verse: 'chamber', pre: 'winds', chorus: 'tutti', bridge: 'calm', solo: 'chamber', outro: 'tutti' },
          { intro: 'calm', verse: 'winds', pre: 'chamber', chorus: 'tutti', bridge: 'solo', solo: 'winds', outro: 'chamber' }
        ],
        intros: ['solo', 'continuo', 'drone', 'harp'],
        tex: { strings: ['sustain', 'sustain', 'pizz', 'walking'], bass: ['pizz', 'drone', 'walking'], winds: ['sustain', 'staccato'], brass: ['chorale'],
          timpani: ['cadence'], perc: ['tabor', 'tabor', 'none'], keys: ['rolled', 'continuo', 'rolling'], guitar: ['pima', 'block', 'bassChords'] },
        rhythms: 'renaissance', canon: .45, emotions: [['character', 4], ['serene', 2], ['joyful', 2], ['farewell', 1]]
      },
      handel: {
        n: 'Handel (baroque grandeur: overture, water music)', tempo: [60, 132, 100], minor: .3, big: ['trumpet', 'violin', 'oboe'], terraced: true,
        keys: { major: ['D', 'G', 'F', 'C', 'A'], minor: ['D', 'G', 'B', 'E'] },
        meters: [['4/4', 5], ['3/4', 3], ['6/8', 1]], forms: [['Overture', 3], ['Ritornello', 3], ['Standard', 2], ['Rondo', 1]],
        presets: [['baroque', 6], ['baroque-winds', 3], ['baroque-strings', 1]],
        harmony: ['baroque', 'circle', 'classical'], leads: ['trumpet', 'violin', 'oboe', 'flute'], styles: ['simple', 'expressive', 'virtuoso'],
        arcs: [
          { intro: 'tutti', verse: 'strings', pre: 'winds', chorus: 'tutti', bridge: 'chamber', solo: 'brass', outro: 'tutti' },
          { intro: 'brass', verse: 'chamber', pre: 'strings', chorus: 'tutti', bridge: 'winds', solo: 'strings', outro: 'tutti' }
        ],
        intros: ['chords', 'fanfare', 'continuo', 'unison'],
        tex: { strings: ['motor', 'stabs', 'sustain', 'motor', 'tremolo'], bass: ['walking', 'walking', 'ostinato8'], winds: ['sustain', 'staccato', 'trill'],
          brass: ['fanfare', 'fanfare', 'hits', 'chorale'], timpani: ['beats', 'cadence', 'rolls'], perc: ['none'], keys: ['continuo'] },
        rhythms: 'heroic', canon: .2, emotions: [['character', 5], ['joyful', 2], ['triumph', 2]]
      },
      ground: {
        n: 'Baroque ground bass (passacaglia / chaconne variations)', tempo: [56, 104, 72], minor: .6, big: ['violin', 'cello', 'oboe'], terraced: true,
        keys: { major: ['D', 'G', 'C', 'F'], minor: ['D', 'G', 'C', 'A', 'E'] },
        meters: [['3/4', 5], ['4/4', 4]], forms: [['Variations', 6], ['Ritornello', 1]],
        presets: [['baroque-strings', 5], ['baroque', 2], ['baroque-winds', 2], ['violin-concerto', 2]],
        harmony: ['ground', 'ground', 'chaconne'], leads: ['violin', 'oboe', 'flute', 'cello', 'soloviolin'], styles: ['expressive', 'lyrical', 'virtuoso'],
        arcs: [
          { intro: 'calm', verse: 'chamber', pre: 'strings', chorus: 'tutti', bridge: 'winds', solo: 'strings', outro: 'tutti' },
          { intro: 'solo', verse: 'strings', pre: 'chamber', chorus: 'strings', bridge: 'calm', solo: 'tutti', outro: 'climax' }
        ],
        intros: ['continuo', 'continuo', 'solo', 'strings'],
        tex: { strings: ['sustain', 'motor', 'arpeggio', 'pizz', 'syncop'], bass: ['walking', 'walking', 'pizz'], winds: ['sustain', 'arpeggio', 'trill'],
          brass: ['chorale'], timpani: ['cadence'], perc: ['none'], keys: ['continuo', 'continuo', 'rolled'] },
        rhythms: 'baroque', canon: .55, emotions: [['character', 4], ['growing', 3], ['farewell', 1], ['serene', 1]]
      },
      spanish: {
        n: 'Spanish nationalist (Albéniz / Falla / Granados)', tempo: [72, 160, 112], minor: .65, big: ['violin', 'oboe', 'trumpet'], accents: true,
        keys: { major: ['A', 'E', 'D', 'G'], minor: ['E', 'A', 'D', 'B'] },
        meters: [['3/4', 5], ['6/8', 3], ['4/4', 2]], forms: [['Standard', 3], ['Rondo', 2], ['Arch', 2], ['Short', 1]],
        presets: [['spanish', 6], ['guitar-concerto', 2], ['romantic', 1]],
        harmony: ['spanish', 'spanish', 'dark'], leads: ['oboe', 'violin', 'guitar', 'flute', 'trumpet', 'clarinet'], styles: ['expressive', 'virtuoso', 'lyrical'],
        arcs: [
          { intro: 'tutti', verse: 'chamber', pre: 'build', chorus: 'tutti', bridge: 'solo', solo: 'winds', outro: 'climax' },
          { intro: 'solo', verse: 'winds', pre: 'strings', chorus: 'tutti', bridge: 'calm', solo: 'cadenza', outro: 'tutti' }
        ],
        intros: ['chords', 'solo', 'soloist', 'unison'],
        tex: { strings: ['pizz', 'stabs', 'syncop', 'tremolo', 'sustain'], winds: ['staccato', 'trill', 'arpeggio'], brass: ['hits', 'fanfare', 'chorale'],
          timpani: ['beats', 'rolls'], perc: ['triangle', 'cymbals', 'tabor'], keys: ['rolling', 'rolled'], guitar: ['bassChords', 'tremolo', 'block', 'pimami'] },
        rhythms: 'spanish', canon: .08, emotions: [['character', 4], ['tense', 2], ['joyful', 2], ['mystery', 1]]
      },
      neoclassical: {
        n: '20th-century neoclassical (Stravinsky / Prokofiev)', tempo: [96, 160, 128], minor: .4, big: ['trumpet', 'violin', 'clarinet'], accents: true,
        keys: { major: ['C', 'G', 'D', 'F', 'Bb'], minor: ['C', 'D', 'G', 'A'] },
        meters: [['4/4', 4], ['3/4', 2], ['6/8', 2]], forms: [['Rondo', 3], ['Standard', 3], ['Short', 2], ['March', 1]],
        presets: [['neoclassical', 6], ['chamber', 2], ['woodwinds', 1]],
        harmony: ['neoclassical', 'neoclassical', 'dark'], leads: ['trumpet', 'clarinet', 'violin', 'oboe', 'bassoon', 'flute'], styles: ['simple', 'virtuoso'],
        arcs: [
          { intro: 'tutti', verse: 'winds', pre: 'chamber', chorus: 'tutti', bridge: 'solo', solo: 'brass', outro: 'climax' },
          { intro: 'winds', verse: 'chamber', pre: 'build', chorus: 'tutti', bridge: 'calm', solo: 'winds', outro: 'tutti' }
        ],
        intros: ['chords', 'unison', 'ostinato', 'solo'],
        tex: { strings: ['stabs', 'ostinato8', 'pizz', 'motor', 'syncop'], bass: ['ostinato8', 'pizz', 'walking'], winds: ['staccato', 'staccato', 'arpeggio', 'stabs'],
          brass: ['hits', 'fanfare', 'chorale'], timpani: ['beats', 'cadence'], perc: ['cymbals', 'none', 'march'], keys: ['block', 'ostinato', 'octaves'] },
        rhythms: 'neoclassical', canon: .15, emotions: [['character', 4], ['tense', 2], ['joyful', 2]]
      },
      contemporary: {
        n: 'Contemporary neo-classical (piano and strings, Einaudi / Pärt)', tempo: [60, 108, 76], minor: .65, big: ['violin', 'cello'], dyn: -6,
        keys: { major: ['C', 'G', 'D', 'F', 'A'], minor: ['A', 'E', 'D', 'B', 'F#', 'C'] },
        meters: [['4/4', 6], ['3/4', 2], ['6/8', 2]], forms: [['Film', 3], ['Arch', 3], ['Minimal', 2], ['Short', 1]],
        presets: [['modern-piano', 6], ['modern-piano-cello', 3], ['piano-strings', 2], ['minimal-keys', 1]],
        harmony: ['contemporary', 'contemporary', 'minimal'], leads: ['piano', 'cello', 'violin'], styles: ['simple', 'lyrical'],
        arcs: [
          { intro: 'solo', verse: 'solo', pre: 'chamber', chorus: 'strings', bridge: 'calm', solo: 'cadenza', outro: 'solo' },
          { intro: 'calm', verse: 'chamber', pre: 'build', chorus: 'climax', bridge: 'solo', solo: 'strings', outro: 'calm' }
        ],
        intros: ['soloist', 'soloist', 'pulse', 'strings'],
        tex: { strings: ['sustain', 'sustain', 'minimal', 'pizz', 'tremolo'], bass: ['drone', 'pizz'], winds: ['sustain'], brass: ['swell'],
          timpani: ['cadence'], perc: ['none'], keys: ['minimal', 'flowing', 'ostinato', 'rolling', 'wave'] },
        rhythms: 'contemporary', canon: .1, emotions: [['character', 3], ['growing', 3], ['serene', 2], ['farewell', 2]]
      }
    },
    // the theme rhythms (two bars, in 16ths of a 4/4 bar; 3/4 and 6/8 bars are 12) per pool — every rhythm lands on the barline
    rhythms: {
      '4/4': {
        classical: [[4, 4, 4, 4, 8, 8], [2, 2, 2, 2, 8, 8, 8], [4, 2, 2, 4, 4, 16], [8, 4, 4, 8, 8], [6, 2, 4, 4, 12, 4], [4, 4, 8, 4, 4, 8], [3, 1, 4, 8, 3, 1, 4, 8]],
        lyrical: [[12, 4, 8, 8], [8, 4, 4, 12, 4], [6, 2, 4, 4, 12, 4], [4, 8, 4, 16], [8, 4, 4, 16], [12, 4, 4, 4, 8], [4, 4, 4, 4, 16]],
        broad: [[16, 8, 8], [12, 4, 16], [8, 8, 12, 4], [16, 4, 4, 8], [8, 8, 16], [12, 4, 8, 8]],
        heroic: [[6, 2, 8, 6, 2, 8], [3, 1, 12, 3, 1, 12], [6, 2, 4, 4, 16], [4, 2, 2, 8, 8, 8], [12, 4, 4, 4, 8], [6, 2, 8, 16]],
        fate: [[2, 2, 2, 10, 2, 2, 2, 10], [2, 2, 2, 6, 4, 4, 12], [4, 4, 4, 4, 8, 8], [2, 2, 2, 10, 4, 4, 8], [8, 4, 4, 8, 8]],
        baroque: [[2, 2, 2, 2, 2, 2, 4, 2, 2, 2, 2, 8], [4, 2, 2, 4, 2, 2, 4, 4, 8], [2, 2, 4, 2, 2, 4, 2, 2, 4, 8], [1, 1, 2, 4, 4, 4, 4, 4, 8], [4, 4, 2, 2, 2, 2, 8, 8]],
        medieval: [[4, 4, 8, 4, 4, 8], [8, 8, 4, 4, 8], [4, 4, 4, 4, 8, 8]],
        minimal: [[16, 16], [16, 8, 8], [12, 4, 16], [8, 8, 16]],
        impressionist: [[12, 4, 16], [8, 4, 4, 16], [4, 4, 8, 16], [6, 2, 8, 16], [12, 2, 2, 16]],
        march: [[6, 2, 8, 6, 2, 8], [4, 4, 4, 4, 8, 8], [6, 2, 6, 2, 16], [4, 2, 2, 8, 4, 4, 8]],
        waltz: [[8, 4, 4, 16]],
        renaissance: [[8, 4, 4, 8, 8], [4, 4, 8, 8, 8], [8, 8, 4, 4, 8], [4, 2, 2, 8, 4, 4, 8], [12, 4, 8, 8]],
        spanish: [[2, 2, 4, 8, 4, 4, 8], [4, 2, 2, 4, 4, 12, 4], [1, 1, 2, 4, 8, 8, 8], [3, 1, 4, 8, 4, 4, 8]],
        neoclassical: [[2, 2, 4, 2, 2, 4, 8, 8], [4, 2, 2, 2, 2, 4, 16], [2, 2, 2, 2, 8, 4, 4, 8], [6, 2, 2, 2, 4, 16]],
        contemporary: [[4, 4, 4, 4, 16], [8, 4, 4, 16], [4, 4, 8, 8, 8], [12, 4, 16]]
      },
      '3/4': {
        classical: [[4, 4, 4, 8, 4], [2, 2, 4, 4, 12], [4, 2, 2, 4, 12], [8, 4, 4, 4, 4]],
        lyrical: [[8, 4, 12], [4, 8, 12], [6, 2, 4, 12], [8, 2, 2, 12]],
        broad: [[12, 6, 6], [6, 6, 12], [12, 12], [8, 4, 12]],
        heroic: [[6, 2, 4, 12], [3, 1, 8, 12], [6, 2, 4, 4, 8]],
        fate: [[2, 2, 2, 6, 12], [4, 4, 4, 12], [8, 4, 4, 8]],
        baroque: [[2, 2, 2, 2, 4, 4, 8], [4, 2, 2, 4, 4, 8], [2, 2, 4, 4, 4, 8]],
        medieval: [[4, 4, 4, 8, 4], [8, 4, 8, 4], [4, 8, 4, 8]],
        minimal: [[12, 12], [12, 6, 6], [12, 8, 4]],
        impressionist: [[8, 4, 12], [12, 4, 8], [6, 2, 4, 12]],
        waltz: [[8, 4, 12], [4, 4, 4, 12], [12, 4, 4, 4], [2, 2, 8, 12], [12, 12]],
        march: [[6, 2, 4, 12], [4, 4, 4, 12]],
        renaissance: [[8, 4, 8, 4], [4, 4, 4, 12], [8, 4, 12], [6, 2, 4, 12]],
        spanish: [[2, 2, 4, 4, 12], [4, 4, 4, 4, 8], [4, 2, 2, 4, 12], [8, 4, 4, 4, 4]],
        neoclassical: [[2, 2, 4, 4, 12], [4, 2, 2, 4, 12], [2, 2, 2, 2, 4, 12]],
        contemporary: [[4, 4, 4, 12], [8, 4, 12], [12, 12]]
      },
      '6/8': {
        classical: [[4, 2, 6, 6, 6], [2, 2, 2, 6, 12], [6, 2, 4, 6, 6]],
        lyrical: [[6, 2, 4, 12], [6, 6, 12], [6, 4, 2, 12]],
        broad: [[12, 6, 6], [6, 6, 12], [6, 6, 6, 6]],
        heroic: [[3, 1, 2, 6, 12], [6, 2, 4, 12], [4, 2, 6, 12]],
        fate: [[2, 2, 2, 6, 12], [6, 6, 12]],
        baroque: [[2, 2, 2, 2, 2, 2, 6, 6], [3, 1, 2, 6, 6, 6], [4, 2, 4, 2, 12]],
        medieval: [[4, 2, 4, 2, 12], [6, 6, 4, 2, 6], [4, 2, 6, 4, 2, 6]],
        minimal: [[12, 12], [12, 6, 6], [12, 8, 4]],
        impressionist: [[6, 6, 12], [12, 6, 6], [6, 2, 4, 12]],
        march: [[4, 2, 4, 2, 6, 6], [6, 4, 2, 12], [4, 2, 6, 12]],
        renaissance: [[4, 2, 4, 2, 12], [6, 6, 6, 6], [4, 2, 6, 12]],
        spanish: [[2, 2, 2, 6, 6, 6], [4, 2, 4, 2, 6, 6], [6, 6, 4, 2, 6]],
        neoclassical: [[2, 2, 2, 6, 12], [4, 2, 6, 12], [2, 2, 2, 2, 2, 2, 12]],
        contemporary: [[6, 6, 12], [12, 6, 6], [12, 12]]
      }
    },
    // theme contours (scale degrees from the tonic; the last value is where the phrase rests)
    contours: [
      [0, 1, 2, 4, 2, 1, 0, -1, 0], [2, 1, 0, 1, 3, 2, 1, 0, 0], [0, 2, 4, 3, 2, 0, 1, 0, 0], [4, 3, 2, 1, 0, 1, 2, 0, 0],
      [0, -1, 0, 2, 1, 3, 2, 0, 0], [2, 4, 3, 2, 1, 0, -1, 0, 0], [4, 5, 4, 2, 3, 1, 2, 0, 0], [0, 4, 3, 2, 3, 4, 5, 4, 2],
      [7, 6, 4, 5, 3, 4, 2, 1, 0], [2, 3, 4, 7, 6, 4, 5, 2, 4], [0, 2, 1, 3, 2, 4, 3, 5, 4], [5, 4, 3, 2, 1, 2, 3, 1, 0],
      [0, 4, 7, 6, 4, 5, 4, 2, 0], [0, 2, 4, 7, 4, 2, 3, 1, 0], [4, 2, 0, 4, 5, 7, 4, 2, 0], [0, 0, 4, 4, 5, 4, 2, 1, 0],
      [7, 4, 5, 2, 4, 1, 2, -1, 0], [0, -3, -1, 0, 2, 1, -1, -2, 0]
    ],
    // contours of Beethoven's motifs (repeated notes, the falling third, the rising arpeggio of the Eroica)
    fateContours: [[4, 4, 4, 2, 3, 3, 3, 1, 0], [0, 0, 0, -2, -1, -1, -1, -3, 0], [0, 2, 4, 7, 4, 2, 0, -3, 0], [4, 4, 4, 2, 5, 5, 5, 4, 0]]
  };
  S.CONFIG = CONFIG;
  const INST = Object.fromEntries(CONFIG.instruments.map(i => [i.id, i]));
  const IDS = CONFIG.instruments.map(i => i.id);
  S.names = Object.fromEntries(CONFIG.instruments.map(i => [i.id, i.name]));

  /* ----------------------------------------------- choice lists (panel) -- */
  S.ROLES = [['auto', 'Auto'], ['melody', 'Melody'], ['double', 'Doubles the melody'], ['imitate', 'Imitates the melody (canon)'], ['counter', 'Countermelody'],
    ['harmony', 'Harmony'], ['ostinato', 'Ostinato / rhythm'], ['bass', 'Bass line'], ['accents', 'Accents / fanfare'], ['colour', 'Colour (arpeggios)'],
    ['percussion', 'Percussion'], ['rest', 'Silent']];
  S.PATTERNS = {
    strings: [['auto', 'Auto (varies)'], ['sustain', 'Sustained'], ['tremolo', 'Tremolo'], ['ostinato8', 'Ostinato in eighths'], ['ostinato16', 'Ostinato in 16ths (film)'],
      ['gallop', 'Gallop (heroic)'], ['syncop', 'Syncopated eighths (classical)'], ['alberti', 'Broken chords (Alberti)'], ['stabs', 'Short chords (stabs)'],
      ['pizz', 'Pizzicato'], ['arpeggio', 'Arpeggios'], ['motor', 'Motor rhythm (baroque)'], ['walking', 'Walking bass (baroque)'], ['drone', 'Drone fifths (medieval)'],
      ['waltz', 'Waltz (oom-pah-pah)'], ['oompah', 'March (oom-pah)'], ['minimal', 'Minimalist cells (Glass)']],
    woodwinds: [['auto', 'Auto (varies)'], ['sustain', 'Sustained'], ['arpeggio', 'Arpeggios / runs'], ['staccato', 'Staccato pulses'], ['stabs', 'Short chords (stabs)'],
      ['trill', 'Trills and turns'], ['oompah', 'March afterbeats'], ['waltz', 'Waltz afterbeats'], ['minimal', 'Minimalist cells']],
    brass: [['auto', 'Auto (varies)'], ['chorale', 'Chorale (sustained)'], ['fanfare', 'Fanfare rhythm'], ['hits', 'Accents (stabs)'], ['swell', 'Long swells'],
      ['oompah', 'March afterbeats'], ['waltz', 'Waltz afterbeats']],
    timpani: [['auto', 'Auto (varies)'], ['rolls', 'Rolls'], ['beats', 'Beats (1 and 3)'], ['epic', 'Film rhythm'], ['downbeat', 'On the downbeat'], ['cadence', 'Only at cadences']],
    perc: [['auto', 'Auto (varies)'], ['cymbals', 'Cymbal crashes and swells'], ['march', 'March (snare + bass drum)'], ['film', 'Film hits (bass drum, gong)'],
      ['triangle', 'Triangle colour'], ['tabor', 'Tabor (medieval dance)'], ['none', 'Silent']],
    glock: [['auto', 'Auto (varies)'], ['sparkle', 'Sparkles'], ['chime', 'Chimes on the downbeat']],
    keys: [['auto', 'Auto (varies)'], ['rolling', 'Arpeggios'], ['flowing', 'Flowing arpeggios'], ['wave', 'Waves'], ['alberti', 'Alberti bass'], ['waltz', 'Waltz'],
      ['gliss', 'Glissandi (harp)'], ['cascade', 'Cascades'], ['rolled', 'Rolled chords'], ['ostinato', 'Ostinato'], ['block', 'Block chords'], ['octaves', 'Octaves'],
      ['continuo', 'Continuo (baroque)'], ['drone', 'Drone'], ['minimal', 'Minimalist cells']],
    guitar: [['auto', 'Auto (varies)'], ['pima', 'Fingerpicking p-i-m-a'], ['pimami', 'Arpeggio p-i-m-a-m-i'], ['travis', 'Alternating bass'],
      ['tremolo', 'Tremolo (p-a-m-i)'], ['block', 'Plucked chords'], ['bassChords', 'Bass + chords']]
  };
  S.LEVELS = [['auto', 'Auto'], ['solo', 'Solo instrument'], ['chamber', 'Chamber (strings + winds)'], ['strings', 'Strings only'], ['winds', 'Woodwinds feature'],
    ['brass', 'Brass feature'], ['build', 'Build-up (crescendo)'], ['tutti', 'Full orchestra'], ['climax', 'Climax (fortissimo)'], ['calm', 'Calm'], ['cadenza', 'Soloist alone (cadenza)']];
  S.INTROS = { chords: 'Big opening chords', fanfare: 'Brass fanfare', solo: 'Solo instrument', strings: 'Strings alone', harp: 'Harp and flute',
    chorale: 'Horn chorale', roll: 'Timpani roll crescendo', ostinato: 'String ostinato build', unison: 'Unison motif (all in octaves)',
    continuo: 'Strings over the continuo', drone: 'Drone and a solo pipe', soloist: 'The soloist alone', pulse: 'Pulsing cells, layer by layer' };
  S.LEAD_STYLES = [['auto', 'Auto (varies)'], ['lyrical', 'Lyrical cantabile'], ['expressive', 'Expressive (graces, turns)'], ['virtuoso', 'Virtuoso (runs, trills)'], ['simple', 'Simple, broad theme']];
  S.ENDINGS = [['auto', 'Follow the character'], ['tutti', 'Big final chord (crash + timpani roll)'], ['soft', 'Soft final chord'], ['fanfare', 'Fanfare cadence']];

  const random = (seed, purpose) => SDAW.autogen.util.makeRand(SDAW.autogen.util.hash('symphonic/' + purpose + '/' + (seed || 1)));
  const pc = n => (n % 12 + 12) % 12;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const familyOf = id => INST[id]?.family;
  const isStr = id => familyOf(id) === 'strings';
  const SELF_ACC = ['piano', 'harp', 'guitar', 'organ'];
  // the real compass of every instrument: a note outside it moves by octaves (same pitch class, same harmony)
  const COMPASS = { soloviolin: [55, 100], violin: [55, 100], violin2: [55, 96], viola: [48, 88], cello: [36, 81], bass: [28, 67], flute: [60, 98], oboe: [58, 91],
    clarinet: [50, 91], bassoon: [34, 75], horn: [34, 79], trumpet: [54, 86], trombone: [40, 72], tuba: [28, 62], timpani: [38, 57], glock: [79, 108],
    harp: [24, 103], piano: [21, 108], organ: [24, 96], guitar: [40, 86] };               // instruments that accompany their own melody
  const NO_ARCO = ['piano', 'harp', 'guitar', 'organ', 'glock', 'timpani', 'perc'];
  const patternList = id => id === 'timpani' ? S.PATTERNS.timpani : id === 'perc' ? S.PATTERNS.perc : id === 'glock' ? S.PATTERNS.glock
    : id === 'guitar' ? S.PATTERNS.guitar : S.PATTERNS[familyOf(id)] || S.PATTERNS.strings;
  const charOf = style => CONFIG.characters[style.profile?.character] || CONFIG.characters.classical;

  /* ============================================================ HARMONY == */
  const EXTRA_HARMONY = {
    epic: {
      major: { intro: ['I V vi IV', 'vi IV I V', 'I bVII IV I'], verse: ['vi IV I V vi IV I V', 'I V/VII vi IV I V vi V', 'I iii vi IV I iii IV V'],
        chorus: ['IV V vi I/III IV V I I', 'bVI bVII I I bVI bVII I I', 'vi IV I V vi IV bVII V'], bridge: ['vi IV V V', 'bVI bVII I I', 'ii IV vi V'], outro: ['bVI bVII I I', 'IV V I I', 'IV iv I I'] },
      minor: { intro: ['i bVI bIII bVII', 'i i bVI bVI', 'i iv i bVI'], verse: ['i bVI bIII bVII i bVI bIII bVII', 'i bVI iv bVII i bVI iv V7', 'i i bVI bVI bIII bIII bVII bVII', 'i bVII bVI bVII i bVII bVI V7', 'i iv bVI bIII i iv bVI V7'],
        chorus: ['bVI bVII i i bVI bVII bIII V7', 'i bVI bIII bVII iv bVI bVII i', 'bVI bIII bVII i bVI bIII bVII bVII', 'bIII bVII i bVI bIII bVII iv V7', 'iv bVI bVII i iv bVI V7 i'],
        bridge: ['iv bVI bVII i', 'bVI bVII bVI bVII', 'iv iv bVI V7', 'bII bVI bVII V7'], outro: ['bVI bVII i i', 'iv bVI V7 i', 'bVI V7 i i'] }
    },
    heroic: {
      major: { intro: ['I bVII IV I', 'I IV I V', 'I V IV I'], verse: ['I bVII IV I I bVI bVII I', 'I V vi IV I V IV V', 'I iii IV V I iii IV I', 'I IV vi V I IV V I', 'I V/VII vi iii IV I ii V'],
        chorus: ['I V vi IV bVI bVII I I', 'IV V I vi IV V I I', 'I bVII bVI bVII I IV V I', 'I IV I V vi IV V I', 'IV I V vi IV I V V'], bridge: ['vi IV I V', 'bVI bVII I I', 'ii V I IV', 'iii vi IV V'], outro: ['bVI bVII I I', 'IV V I I', 'I IV V I'] },
      minor: { intro: ['i bVII bVI bVII', 'i bIII bVII i'], verse: ['i bVII bVI bVII i bVII bVI V7', 'i bIII bVII iv i bIII bVII i', 'i iv bVII bIII bVI iv V7 i'],
        chorus: ['bVI bVII i i bVI bVII bIII i', 'bIII bVII i bVI bIII bVII iv V7', 'bIII bVI bVII i bIII bVI V7 i'], bridge: ['bVI bVII bIII V7', 'iv bVI V7 V7'], outro: ['bVI bVII i i', 'iv V7 i i'] }
    },
    dark: {
      major: { intro: ['I bVI I bVI'], verse: ['I bVI bIII bVII I bVI iv I'], chorus: ['bVI bVII I I bVI bVII iv I'], bridge: ['iv bVI bVII V7'], outro: ['iv iv I I'] },
      minor: { intro: ['i i bII i', 'i bVI iv V7', 'i iv i bII'], verse: ['i bII i bVII i bVI iv V7', 'i iv bVI V7 i iv bII V7', 'i i bVI bVI iv iv V7 V7', 'i bVI i bVI iv bII V7 V7'],
        chorus: ['bVI iv i V7 bVI iv bII V7', 'i bVI bIII bVII iv bII V7 i', 'iv i bVI V7 iv i bII V7'], bridge: ['bII bII i i', 'iv bVI bII V7', 'bVI bVI bII V7'], outro: ['bII V7 i i', 'iv V7 i i', 'bVI bII i i'] }
    },
    // Bach / Vivaldi: circle-of-fifths sequences, the lament bass, the Pachelbel canon, cadences with the dominant 7th
    baroque: {
      major: { intro: ['I IV V I', 'I V vi IV', 'I ii V I'], verse: ['I IV viio iii vi ii V I', 'I V vi iii IV I IV V', 'I vi ii V I vi IV V', 'I V I IV ii V I I'],
        chorus: ['IV viio iii vi ii V I I', 'I V vi iii IV I ii V7', 'vi ii V I IV viio iii V7'], bridge: ['vi ii V I', 'iii vi ii V', 'IV ii V7 I'], outro: ['IV V7 I I', 'ii V7 I I'] },
      minor: { intro: ['i iv V7 i', 'i bVII bVI V', 'i V7 i V7'], verse: ['i iv bVII bIII bVI iio V7 i', 'i bVII bVI V i iv V7 i', 'i iv V7 i bVI iv V7 i', 'i V7 i iv bVII bIII V7 i'],
        chorus: ['iv bVII bIII bVI iio V7 i i', 'bIII bVI iio V7 i iv V7 i', 'i bVII bVI V iv V7 i i'], bridge: ['bIII bVI iio V7', 'iv V7 i bVI', 'bVI iio V7 V7'], outro: ['iv V7 i i', 'iio V7 i i'] }
    },
    // medieval modes: dorian (major IV in minor), mixolydian (bVII in major), open cadences on the final — no dominant 7th
    modal: {
      major: { intro: ['I bVII I I', 'I IV I I'], verse: ['I bVII I I I IV bVII I', 'I ii I bVII I IV I I', 'I IV bVII I I bVII IV I', 'I I bVII bVII IV IV I I'],
        chorus: ['IV bVII I I IV bVII I I', 'I bVII IV I ii I bVII I', 'bVII IV I I bVII ii I I'], bridge: ['ii I bVII I', 'IV IV bVII I', 'bVII bVII I I'], outro: ['bVII bVII I I', 'IV bVII I I'] },
      minor: { intro: ['i bVII i i', 'i IV i i'], verse: ['i bVII i i i IV i bVII', 'i i bVII bVII i IV i i', 'i bVII bVI bVII i v bVII i', 'i IV i bVII i v i i'],
        chorus: ['bVII bVII i i bVI bVII i i', 'i IV bVII i i v bVII i', 'bIII bVII i i bIII IV i i'], bridge: ['IV IV i i', 'bVII bVI bVII i', 'v v bVII i'], outro: ['bVII bVII i i', 'v bVII i i'] }
    },
    // Debussy / Ravel: major 7ths and 9ths, the lydian II7, the mixolydian bVII, plagal colours
    impressionist: {
      major: { intro: ['Imaj7 IVmaj7 Imaj7 IVmaj7', 'Imaj9 II7 Imaj9 II7'], verse: ['Imaj7 IVmaj7 Imaj7 IVmaj7 iii7 vi7 ii7 IVmaj7', 'Imaj7 II7 IVmaj7 Imaj7 vi7 II7 IVmaj7 Imaj7', 'Imaj9 bVIImaj7 IVmaj7 Imaj9 iii7 IVmaj7 ii7 Imaj7'],
        chorus: ['IVmaj7 iii7 vi7 Imaj7 IVmaj7 bVIImaj7 Imaj7 Imaj7', 'vi7 IVmaj7 Imaj7 II7 vi7 IVmaj7 bVIImaj7 Imaj7', 'IVmaj9 Imaj7 bVIImaj7 IVmaj7 ii7 iii7 IVmaj7 Imaj9'], bridge: ['bVImaj7 bVIImaj7 Imaj7 Imaj7', 'iii7 vi7 IVmaj7 II7', 'ii7 iii7 IVmaj7 IVmaj7'], outro: ['IVmaj7 IVmaj7 Imaj9 Imaj9', 'bVIImaj7 IVmaj7 Imaj7 Imaj7'] },
      minor: { intro: ['im7 IV7 im7 IV7', 'im9 bVImaj7 im9 bVImaj7'], verse: ['im7 IV7 im7 IV7 bVImaj7 bVIImaj7 im7 im7', 'im9 iv9 bVImaj7 bIIImaj7 im9 IV7 bVImaj7 im9', 'im7 bVIImaj7 bVImaj7 bVIImaj7 im7 IV7 bIIImaj7 im9'],
        chorus: ['bVImaj7 bVIImaj7 bIIImaj7 im7 bVImaj7 IV7 im7 im7', 'bIIImaj7 bVImaj7 iv9 im9 bIIImaj7 bVIImaj7 im9 im9'], bridge: ['bVImaj7 bIIImaj7 IV7 IV7', 'iv9 iv9 bVImaj7 bVIImaj7'], outro: ['bVImaj7 bVImaj7 im9 im9', 'IV7 IV7 im9 im9'] }
    },
    // Glass / Nyman: slow harmony, every chord held for two bars
    minimal: {
      major: { intro: ['I I IV IV', 'vi vi IV IV'], verse: ['I I iii iii vi vi IV IV', 'vi vi IV IV I I V V', 'I I V V vi vi IV IV', 'IV IV I I V V vi vi'],
        chorus: ['vi vi IV IV I I V V', 'IV IV V V vi vi I I', 'I I vi vi IV IV V V'], bridge: ['IV IV vi vi', 'ii ii IV IV', 'vi vi V V'], outro: ['IV IV I I', 'V V I I'] },
      minor: { intro: ['i i bVI bVI', 'i i iv iv'], verse: ['i i bVI bVI bIII bIII bVII bVII', 'i i iv iv bVI bVI V V', 'i i bVII bVII bVI bVI bVII bVII', 'bVI bVI bIII bIII bVII bVII i i'],
        chorus: ['bVI bVI bVII bVII i i i i', 'iv iv bVI bVI bIII bIII V V', 'bVI bVI bIII bIII bVII bVII i i'], bridge: ['bVI bVI bVII bVII', 'iv iv V V', 'bIII bIII bVII bVII'], outro: ['bVI bVI i i', 'iv iv i i'] }
    },
    // Spain (Rodrigo, Albéniz): the Andalusian cadence, the phrygian half step, the major V of harmonic minor
    spanish: {
      major: { intro: ['I bII I I', 'I IV V I'], verse: ['I IV V I I bII I I', 'I vi IV V I IV bII I', 'I bVII bVI bII I IV V I'],
        chorus: ['IV V I vi IV bII I I', 'I bII bIII bII I IV V I'], bridge: ['bVI bVII I I', 'IV IV bII I'], outro: ['bII bII I I', 'IV V I I'] },
      minor: { intro: ['i bVII bVI V', 'i bII i bII'], verse: ['i bVII bVI V i bVII bVI V', 'i iv bVII bIII bVI bII V V', 'i bII i bVII bVI bVII bII V', 'iv bIII bII i iv bIII bII V'],
        chorus: ['iv bVII bIII bVI bII bII V V', 'i bVII bVI V iv bVI bII V', 'bVI bVII i i bVI bII V V'], bridge: ['bII bII i i', 'iv iv V V', 'bVI bII V V'], outro: ['bII bII V i', 'bVI bII i i'] }
    },
    // Renaissance: modal triads, plagal and phrygian cadences, the minor piece ending on a major chord (Picardy third)
    renaissance: {
      major: { intro: ['I IV I V', 'I bVII IV I'], verse: ['I IV V I vi IV V I', 'I vi IV V I IV I V', 'I V vi iii IV I IV V', 'I bVII IV I ii V I I'],
        chorus: ['IV I V vi IV I V I', 'vi iii IV I ii V I I', 'IV V I vi ii IV V I'], bridge: ['vi iii IV V', 'ii vi IV V', 'bVII IV V V'], outro: ['IV IV I I', 'IV V I I'] },
      minor: { intro: ['i bVII i V', 'i iv i V'], verse: ['i bVII bIII bVII i iv V i', 'i bVII bVI V i iv V I', 'i bIII bVII i iv i V V', 'i iv bVII bIII bVI iv V V'],
        chorus: ['bIII bVII i V bIII bVII iv V', 'bVI bIII iv V i bVII V I', 'bIII bVII bVI V i iv V V'], bridge: ['bIII bVII bVI V', 'iv i bVII bIII', 'bVI iv V V'], outro: ['iv V I I', 'iv iv I I'] }
    },
    // the ground bass: one loop repeated under every variation (Pachelbel-type ground, the lament tetrachord)
    ground: {
      major: { intro: ['I V vi iii IV I IV V'], verse: ['I V vi iii IV I IV V'], chorus: ['I V vi iii IV I IV V'],
        bridge: ['I V vi iii IV I IV V'], outro: ['IV V I I'] },
      minor: { intro: ['i v/bVII bVI V'], verse: ['i v/bVII bVI V'], chorus: ['i v/bVII bVI V'], bridge: ['i v/bVII bVI V'], outro: ['iv V i i'] }
    },
    // the chaconne: a repeated chord pattern over a descending bass, the dominant closing every 4 bars
    chaconne: {
      major: { intro: ['I V/VII vi V'], verse: ['I V/VII vi iii IV I ii V'], chorus: ['I V/VII vi iii IV I ii V'],
        bridge: ['I V/VII vi iii IV I ii V'], outro: ['ii V I I'] },
      minor: { intro: ['i bVII bVI V'], verse: ['i bVII bVI V i bVII bVI V'], chorus: ['i bVII bVI V i bVII bVI V'],
        bridge: ['i bVII bVI V i bVII bVI V'], outro: ['iv V i i'] }
    },
    // Stravinsky / Prokofiev: "wrong-note" side-steps (bII, bIII, bVI against the tonic), sudden shifts, dry cadences
    neoclassical: {
      major: { intro: ['I bVII I bVI', 'I bIII I IV'], verse: ['I bVI I bVII I bIII IV I', 'I bII I V I bVI bVII I', 'I IV bIII bVII I bVI IV V', 'I I bIII bIII IV IV bII I'],
        chorus: ['bVI bVII I I bIII IV bII I', 'IV bVII I bVI bIII bVII I I', 'I bVI bVII I IV bIII bII I'], bridge: ['bII bII bIII bIII', 'bVI bVI bII V', 'IV bVII bIII bVI'], outro: ['bII bII I I', 'bVI bVII I I'] },
      minor: { intro: ['i bII i bII', 'i bVI i bII'], verse: ['i bII i bVII i bVI V i', 'i iv bII bVI i bIII V i', 'i bVII bVI bII i iv V i', 'i i bIII bIII iv bII V V'],
        chorus: ['bVI bII i i bIII bII V V', 'iv bII i bVI bIII bVII bII V', 'i bVI bII V i bIII bII i'], bridge: ['bII bVI bII V', 'iv bII V V', 'bVI bIII bII V'], outro: ['bII V i i', 'bVI bII i i'] }
    },
    // contemporary neo-classical piano: slow, open, suspended chords that circle back
    contemporary: {
      major: { intro: ['vi vi IV IV', 'I I IVmaj7 IVmaj7'], verse: ['vi IV I V vi IV I Vsus4', 'I Vsus4 vi IV I Vsus4 IV IV', 'vi vi IVmaj7 IVmaj7 I I Vsus4 V', 'I iii vi IV I iii IV IV'],
        chorus: ['IV V vi vi IV V I I', 'IVmaj7 I vi Vsus4 IVmaj7 I Vsus4 V', 'vi IV I V vi IV Vsus4 V'], bridge: ['ii IV vi V', 'IVmaj7 IVmaj7 vi vi', 'vi V IV IV'], outro: ['IVmaj7 IVmaj7 I I', 'IV IV I I'] },
      minor: { intro: ['i i bVI bVI', 'i bVI i bVI'], verse: ['i bVI bIII bVII i bVI bIII bVII', 'i i bVI bVI iv iv bVII bVII', 'i bVII bVI bVII i bVII bVI V', 'i bIII bVII iv i bIII bVI bVI'],
        chorus: ['bVI bIII bVII i bVI bIII bVII bVII', 'iv bVI bIII bVII iv bVI V V', 'bVI bVII i i bVI bVII bIII bIII'], bridge: ['bVI bVII bIII bIII', 'iv iv bVI bVII', 'bIII bVII bVI bVI'], outro: ['bVI bVI i i', 'iv iv i i'] }
    }
  };
  S.harmonicFamilies = [
    ['classical', 'Classical question and answer'], ['circle', 'Sequences in fifths'], ['chromatic', 'Romantic chromatic colour'],
    ['descending', 'Flowing descending bass'], ['ballad', 'Lyrical ballad'], ['pastoral', 'Pastoral / modal'], ['pop', 'Simple and singable'],
    ['cinematic', 'Cinematic'], ['epic', 'Epic minor (film)'], ['heroic', 'Heroic major (film)'], ['dark', 'Dark / phrygian'],
    ['baroque', 'Baroque (sequences, lament bass)'], ['modal', 'Medieval modes (dorian, mixolydian)'], ['impressionist', 'Impressionist 7ths and 9ths'],
    ['minimal', 'Minimalist slow harmony'], ['spanish', 'Spanish (Andalusian cadence)'],
    ['renaissance', 'Renaissance modes (Picardy third)'], ['ground', 'Ground bass (repeated loop)'], ['chaconne', 'Chaconne (descending bass loop)'],
    ['neoclassical', 'Neoclassical side-steps (20th century)'], ['contemporary', 'Contemporary piano (suspended, open)']
  ];
  const library = () => Object.assign({}, R().harmonyLibrary, EXTRA_HARMONY);
  S.progressions = function () {
    const types = fam => Object.keys(CONFIG.characters).filter(t => CONFIG.characters[t].harmony.includes(fam)).join(' ');
    return Object.entries(library()).flatMap(([family, modes]) => {
      const t = types(family); if (!t) return [];
      const label = S.harmonicFamilies.find(([id]) => id === family)?.[1] || family;
      return Object.entries(modes).flatMap(([mode, groups]) => Object.entries(groups).flatMap(([group, list]) => list.map((c, i) => ({
        n: label + ' · ' + ({ intro: 'Opening', verse: 'Theme A', chorus: 'Theme B', bridge: 'Development', outro: 'Coda' })[group] + ' ' + (i + 1),
        family, m: mode, c, use: group === 'bridge' ? 'bridge pre solo' : group, t
      }))));
    });
  };
  S.harmonicFamily = function (seed, selected, character) {
    if (S.harmonicFamilies.some(([id]) => id === selected)) return selected;
    const allowed = CONFIG.characters[character]?.harmony || ['classical'];
    return random(seed, 'harmony-family/' + character).pick(allowed);
  };
  S.chooseHarmony = function (style, mode, chosen, seed, lens, chamber) {
    const character = style.profile?.character;
    const family = S.harmonicFamily(seed, chamber?.harmony, character);
    const rng = random(seed, 'harmony-path/' + family), out = {};
    for (const group of ['verse', 'chorus', 'intro', 'pre', 'bridge', 'solo', 'outro']) {
      if (chosen?.[group] && chosen[group] !== 'auto') { out[group] = chosen[group]; continue; }
      let all = SDAW.songgen.progsFor(style, group, mode).filter(p => p.family === family);
      if (!all.length) all = SDAW.songgen.progsFor(style, group, mode);
      const fit = all.filter(p => !lens?.[group] || lens[group] % p.c.split(/\s+/).length === 0);
      const list = fit.length ? fit : all;
      if (!list.length) { out[group] = group === 'outro' ? (mode === 'minor' ? 'iv V7 i i' : 'IV V I I') : out.verse || (mode === 'minor' ? 'i bVI bIII bVII' : 'I IV V I'); continue; }
      const others = list.filter(p => p.c !== out.verse && p.c !== out.chorus);
      out[group] = rng.pick(group !== 'verse' && others.length ? others : list).c;
    }
    return out;
  };

  /* ============================================================ STYLE == */
  // section names avoid a leading "Theme" and the word "solo" outside cadenzas (the section detector reads them)
  S.forms = {
    Short: 'Intro:4 First theme (Verse):8 Second theme (Chorus):8 Coda (Outro):4',
    Standard: 'Intro:4 First theme (Verse):8 Transition (Pre-Chorus):4 Second theme (Chorus):8 Development (Bridge):8 First theme return (Verse):8 Second theme finale (Chorus):8 Coda (Outro):4',
    Rondo: 'Intro:4 Rondo theme (Verse):8 First episode (Chorus):8 Rondo theme return (Verse):8 Second episode (Bridge):8 Rondo finale (Chorus):8 Coda (Outro):4',
    Overture: 'Slow introduction (Intro):8 Allegro (Verse):8 Transition (Pre-Chorus):4 Main theme (Chorus):8 Development (Bridge):8 Recapitulation (Verse):8 Main theme finale (Chorus):8 Coda (Outro):4',
    Arch: 'Intro:4 First theme (Verse):8 Second theme (Chorus):8 Development (Bridge):8 Second theme return (Chorus):8 First theme return (Verse):8 Coda (Outro):4',
    Film: 'Opening (Intro):8 Main theme (Verse):8 Rise (Pre-Chorus):8 Climax (Chorus):8 Calm (Bridge):8 Final climax (Chorus):8 Ending (Outro):4',
    Extended: 'Intro:4 First theme (Verse):8 Transition (Pre-Chorus):4 Second theme (Chorus):8 Development (Bridge):8 Cadenza (Solo):8 First theme return (Verse):8 Second theme finale (Chorus):8 Coda (Outro):4',
    Ritornello: 'Ritornello (Intro):4 First episode (Verse):8 Ritornello II (Chorus):8 Second episode (Bridge):8 Final ritornello (Chorus):8 Closing (Outro):4',
    Concerto: 'Orchestral introduction (Intro):8 First theme (Verse):8 Transition (Pre-Chorus):4 Second theme (Chorus):8 Development (Bridge):8 Cadenza (Solo):8 Second theme finale (Chorus):8 Coda (Outro):4',
    Estampie: 'Prelude (Intro):4 Dance I (Verse):8 Dance II (Chorus):8 Interlude (Bridge):8 Dance I return (Verse):8 Dance II finale (Chorus):8 Postlude (Outro):4',
    Minimal: 'Pulse (Intro):8 Phase I (Verse):8 Phase II (Pre-Chorus):8 Phase III (Chorus):8 Stillness (Bridge):8 Phase IV (Chorus):8 Fade (Outro):4',
    Waltz: 'Introduction (Intro):8 First waltz (Verse):8 Second waltz (Chorus):8 Third waltz (Bridge):8 First waltz return (Verse):8 Second waltz finale (Chorus):8 Coda (Outro):4',
    March: 'Intro:4 First strain (Verse):8 Second strain (Chorus):8 Trio (Bridge):8 Trio grandioso (Chorus):8 Stinger (Outro):4',
    Pavane: 'Intro:4 Pavane (Verse):8 Second strain (Pre-Chorus):8 Galliard (Chorus):8 Interlude (Bridge):4 Pavane return (Verse):8 Galliard finale (Chorus):8 Coda (Outro):4',
    Variations: 'Ground (Intro):4 Variation I (Verse):8 Variation II (Pre-Chorus):8 Variation III (Chorus):8 Variation IV (Bridge):8 Variation V (Verse):8 Final variation (Chorus):8 Coda (Outro):4'
  };
  const tracks = CONFIG.instruments.map(i => ({ id: i.id, name: i.name, role: i.family === 'percussion' ? 'counter' : i.id === 'violin' ? 'melody' : 'counter',
    inst: i.inst, range: [i.reg.acc[0], (i.reg.lead || i.reg.acc)[1]], vol: i.vol, pan: i.pan, on: true }));
  S.style = {
    family: 'Classical', classical: true,
    desc: 'A symphony orchestra with real recordings — and the styles of the masters: Haydn, Beethoven, Mozart, Bach, Vivaldi, Tchaikovsky, Debussy, Strauss, Glass, medieval consorts, film scores, marches, piano and guitar concertos. Each idea also takes an emotional journey (tense, growing, triumphant, serene, mysterious…).',
    tracks, key: { major: 'D', minor: 'D' }, tempo: [50, 192, 100], mode: 'major', structures: S.forms,
    types: Object.fromEntries(Object.entries(CONFIG.characters).map(([id, c]) => [id, {
      n: c.n, w: 1,
      set: { mode: c.minor > .5 ? 'minor' : 'major', tempo: c.tempo, profile: { symphonic: true, character: id, name: c.n, lead: 'auto', interaction: 'solo' }, structures: S.forms }
    }])),
    progs: []
  };
  S.isActive = (opts, style) => !!style.profile?.symphonic;

  /* =================================================== IDEA DEFAULTS == */
  /** the emotional journey of the piece: chosen in the panel, or drawn from the character's journeys */
  S.emotionOf = function (opts, style) {
    const e = opts.chamber?.emotion;
    if (e && e !== 'auto' && CONFIG.emotions[e]) return e;
    return random(opts.seed, 'emotion/' + style.profile?.character).weighted(charOf(style).emotions);
  };
  /** a new idea: key, mode, tempo and form from the character's pools, shaped by the journey */
  S.varyDefaults = function (o, style) {
    if (!S.isActive(o, style)) return o;
    const ch = charOf(style), emo = CONFIG.emotions[S.emotionOf(o, style)] || {};
    const rng = random(o.seed, 'defaults/' + style.profile.character);
    o.mode = rng.chance(emo.minor ?? ch.minor) ? 'minor' : 'major';
    o.key = SDAW.noteIndex(rng.pick(ch.keys[o.mode]));
    const [lo, hi] = ch.tempo, u = (rng.next() + rng.next()) / 2;       // centred on the middle, but the whole range is possible
    o.tempo = Math.round(clamp((lo + u * (hi - lo)) * (emo.tempo || 1), lo, hi) / 2) * 2;
    o.structure = rng.weighted(ch.forms);
    return o;
  };
  /** the meter: chosen in the panel, or drawn from the character's meters by the idea */
  S.meterOf = function (opts, style) {
    const m = opts.chamber?.meter;
    if (m && m !== 'auto') return m;
    return random(opts.seed, 'meter/' + style.profile?.character).weighted(charOf(style).meters);
  };

  /* ========================================================== PREPARE == */
  const DEFAULTS = () => ({ orchestra: 'auto', role: {}, pattern: {}, sections: {}, melody: {}, leadStyle: 'auto', harmony: 'auto', meter: 'auto', ending: 'auto', emotion: 'auto' });
  /** the orchestra on Auto: one of the character's presets (the idea picks it) */
  S.autoPreset = (opts, style) => random(opts.seed, 'preset/' + style.profile?.character).weighted(charOf(style).presets);
  S.presetOf = (opts, style) => { const c = opts.chamber || {}; return c.orchestra && c.orchestra !== 'auto' ? c.orchestra : S.autoPreset(opts, style); };
  S.orchestraOf = function (opts, style) {
    const c = opts.chamber || {};
    if (c.orchestra === 'custom') return IDS.filter(id => opts.tracks[id]?.on);
    return ((CONFIG.presets.find(p => p[0] === S.presetOf(opts, style)) || CONFIG.presets[0])[2]).slice();
  };
  S.prepare = function (opts, style, initial = false) {
    if (!S.isActive(opts, style)) return opts;
    const c = opts.chamber = Object.assign(DEFAULTS(), opts.chamber || {});
    ['role', 'pattern', 'sections', 'melody'].forEach(k => { c[k] = { ...c[k] }; });
    style.tracks.forEach(t => { opts.tracks[t.id] ??= { on: false, inst: t.inst, play: null, fx: 'Hall' }; });
    const ids = S.orchestraOf(opts, style);
    Object.keys(opts.tracks).forEach(id => { opts.tracks[id].on = ids.includes(id); opts.tracks[id].fx = opts.tracks[id].fx || 'Hall'; });
    if (initial) { opts.complexity = .6; opts.density = .6; }
    return opts;
  };

  /* ============================================================ THE PLAN == */
  S.settings = function (opts, style) {
    const c = Object.assign(DEFAULTS(), opts.chamber || {});
    const character = style.profile?.character || 'classical', ch = charOf(style);
    const ids = IDS.filter(id => opts.tracks?.[id]?.on);
    const rng = random(opts.seed, 'plan/' + character);
    const emotion = S.emotionOf(opts, style), emo = CONFIG.emotions[emotion];
    const melodic = ids.filter(id => !['timpani', 'perc', 'glock'].includes(id));
    // the soloist: the character's (concertos), the orchestra's (piano + orchestra…), or a soloist instrument switched on by hand
    const preset = c.orchestra === 'custom' ? null : S.presetOf(opts, style);
    let soloist = [ch.soloist, CONFIG.soloistOf[preset]].find(id => id && ids.includes(id)) || null;
    if (!soloist && c.orchestra === 'custom') soloist = ['guitar', 'soloviolin'].find(id => ids.includes(id)) || null;
    const fixedMelody = melodic.find(id => c.role?.[id] === 'melody');
    const pool = ch.leads.filter(id => ids.includes(id));
    const lead = fixedMelody || soloist || (pool.length ? rng.pick(pool) : melodic[0] || ids[0]);
    // the voice of the tutti / climax: an orchestral voice (never the soloist), the main melody when it can carry them
    const bigPool = ch.big.filter(id => ids.includes(id) && id !== soloist);
    const big = ch.big.includes(lead) && lead !== soloist ? lead : bigPool[0] || ['violin', 'horn', 'flute', 'oboe', 'trumpet'].find(id => ids.includes(id) && id !== soloist) || lead;
    const hasBrass = ids.some(id => familyOf(id) === 'brass');
    let ending = c.ending !== 'auto' ? c.ending : emo.ending || (['epic', 'heroic', 'classical', 'beethoven', 'march'].includes(character) ? (rng.chance(.25) ? 'fanfare' : 'tutti') : rng.chance(.6) ? 'soft' : 'tutti');
    if (ending === 'fanfare' && !hasBrass) ending = 'tutti';
    return {
      character, ch, ids, lead, big, soloist, emotion, emo,
      leadStyle: c.leadStyle !== 'auto' ? c.leadStyle : rng.pick(ch.styles),
      harmony: S.harmonicFamily(opts.seed, c.harmony, character),
      meter: S.meterOf(opts, style),
      arc: rng.int(0, ch.arcs.length - 1),
      ending,
      role: { ...c.role }, pattern: { ...c.pattern }, sections: { ...c.sections }, melody: { ...c.melody }
    };
  };

  /** the orchestration level of a section (the user's choice, the journey, or the character's arc) */
  function levelOf(plan, section, si, sections) {
    const own = plan.sections[section.name];
    if (own && own !== 'auto') return own;
    const n = sections.length, f = n > 1 ? si / (n - 1) : 0, emo = plan.emo || {};
    const lastChorus = section.type === 'chorus' && !sections.slice(si + 1).some(s => s.type === 'chorus');
    let level;
    if (section.type === 'solo' && plan.soloist) level = 'cadenza';            // the concerto's cadenza: the soloist alone
    else if (emo.curve === 'growing') level = section.type === 'outro' ? 'tutti' : section.type === 'pre' ? 'build' : ['solo', 'calm', 'chamber', 'strings', 'build', 'tutti', 'climax'][Math.min(6, Math.round(f * 6))];
    else if (emo.curve === 'farewell') level = section.type === 'outro' ? 'solo' : ['tutti', 'climax', 'tutti', 'strings', 'chamber', 'winds', 'calm'][Math.min(6, Math.round(f * 6))];
    else if (emo.curve === 'waves') level = section.type === 'pre' ? 'build' : si % 2 ? (section.type === 'chorus' ? 'climax' : 'tutti') : (si % 4 === 0 ? 'calm' : 'chamber');
    else level = (emo.arc || plan.ch.arcs[plan.arc])[section.type] || 'chamber';
    if (lastChorus && !['serene', 'mystery', 'farewell'].includes(plan.emotion) && sections.filter(s => s.type === 'chorus').length > 1 && ['tutti', 'strings', 'chamber'].includes(level)) level = level === 'tutti' ? 'climax' : 'tutti';
    // baroque terraces: no crescendo, a block of strings instead
    if (plan.ch.terraced && level === 'build') level = 'strings';
    if (level === 'cadenza' && !plan.soloist) level = 'solo';
    return level;
  }
  /** which instruments play in a level (and at which point of a build-up) */
  function activeIn(level, plan, progress, si = 0) {
    const has = id => plan.ids.includes(id);
    const fam = f => plan.ids.filter(id => familyOf(id) === f && id !== 'guitar' && id !== 'organ');
    const strings = fam('strings'), winds = fam('woodwinds'), brass = fam('brass');
    const harp = ['harp'].filter(has), piano = ['piano'].filter(has);
    const low = ['cello', 'bass'].filter(has);
    if (level === 'cadenza' && plan.soloist) return [plan.soloist];
    let set;
    switch (level) {
      case 'solo': set = [...strings.filter(id => id !== 'violin'), ...harp]; break;
      case 'calm': set = [...strings, ...harp, ...['glock'].filter(has)]; break;
      case 'chamber': set = [...strings, ...[0, 1].map(k => winds[(si + k) % Math.max(1, winds.length)]).filter(Boolean), ...harp, ...piano, ...['glock'].filter(has)]; break;
      case 'strings': set = [...strings, ...harp]; break;
      case 'winds': set = [...winds, ...brass.filter(id => id === 'horn'), ...low, ...harp]; break;
      case 'brass': set = [...brass, ...strings, ...['timpani'].filter(has)]; break;
      case 'build': {
        // strings and bass first, the woodwinds join, then the brass, the percussion at the end
        // (an orchestra without strings starts with what it has: the woodwinds, else the brass)
        const base = strings.length ? strings : winds.length ? winds : brass;
        set = [...base, ...piano];
        if (progress >= .3) set.push(...winds);
        if (progress >= .55) set.push(...brass);
        if (progress >= .4) set.push(...['timpani'].filter(has));
        if (progress >= .75) set.push(...['perc', 'glock'].filter(has));
        break;
      }
      default: set = plan.ids.filter(id => id !== 'guitar' && id !== 'organ');
    }
    // the continuo organ plays everywhere; the soloist is always on stage (it answers or accompanies)
    if (has('organ')) set.push('organ');
    if (plan.soloist && !set.includes(plan.soloist)) set.push(plan.soloist);
    if (has('guitar') && plan.soloist !== 'guitar' && ['calm', 'solo', 'chamber', 'strings'].includes(level)) set.push('guitar');
    const exclude = plan.emo?.exclude || [];
    set = set.filter(id => !exclude.includes(id) || id === plan.soloist);
    if (!set.length) set = plan.ids.slice();
    return [...new Set(set)];
  }

  /* ========================================================= THE SCORE == */
  // the next, more intense pattern (used when a section grows half-way)
  const INTENSIFY = { sustain: 'tremolo', tremolo: 'ostinato8', ostinato8: 'ostinato16', arpeggio: 'ostinato8', pizz: 'ostinato8', syncop: 'ostinato8',
    alberti: 'syncop', stabs: 'syncop', gallop: 'ostinato16', ostinato16: 'ostinato16', chorale: 'hits', swell: 'chorale', hits: 'fanfare', fanfare: 'fanfare',
    cadence: 'beats', rolls: 'beats', beats: 'beats', epic: 'epic', staccato: 'arpeggio', trill: 'arpeggio',
    motor: 'motor', walking: 'walking', drone: 'drone', waltz: 'waltz', oompah: 'oompah', minimal: 'minimal', downbeat: 'downbeat', continuo: 'continuo' };
  const QUIET = ['sustain', 'arpeggio', 'pizz', 'alberti', 'drone', 'minimal', 'waltz'];   // string textures that fit a calm / solo section
  const OSTI = ['ostinato8', 'ostinato16', 'gallop', 'alberti', 'arpeggio', 'minimal'];    // the upper strings play these as an ostinato
  const HARM = ['tremolo', 'sustain', 'syncop', 'stabs', 'pizz', 'motor', 'drone', 'waltz', 'oompah'];
  const GUITAR = { rolling: 'pimami', flowing: 'pima', wave: 'pimami', alberti: 'pima', waltz: 'bassChords', block: 'block', rolled: 'block', ostinato: 'travis',
    octaves: 'block', cascade: 'pimami', gliss: 'pimami', continuo: 'block', drone: 'pima', minimal: 'pima' };
  const guitarName = p => S.PATTERNS.guitar.some(([id]) => id === p && id !== 'auto') ? p : GUITAR[p] || 'pima';
  /** what each kind of intro does: level, melody (null = none), texture, unison */
  function introPlan(kind, plan, rng) {
    const has = id => plan.ids.includes(id), first = list => list.filter(has);
    const any = list => { const l = first(list); return l.length ? rng.pick(l) : plan.lead; };
    switch (kind) {
      case 'chords': return { level: 'tutti', melody: null, tex: { strings: 'stabs', winds: 'stabs', brass: 'hits', timpani: 'beats' } };
      case 'fanfare': return first(['trumpet', 'horn']).length ? { level: 'brass', melody: first(['trumpet', 'horn'])[0], tex: { brass: 'fanfare', strings: 'tremolo', timpani: 'beats' } } : null;
      case 'solo': return { level: 'solo', melody: any(['oboe', 'clarinet', 'flute', 'horn', 'cello']) };
      case 'strings': return first(['violin', 'cello', 'viola']).length ? { level: 'strings', melody: any(['violin', 'violin', 'cello', 'viola']), tex: { strings: rng.pick(['arpeggio', 'pizz', 'sustain']) } } : null;
      case 'harp': return has('harp') ? { level: 'calm', melody: any(['flute', 'clarinet', 'oboe', 'harp']), tex: { keys: rng.pick(['rolling', 'gliss', 'flowing']), strings: 'sustain' } } : null;
      case 'chorale': return first(['horn', 'clarinet', 'trombone']).length ? { level: 'winds', melody: first(['horn', 'clarinet', 'trombone'])[0], tex: { brass: 'chorale', winds: 'sustain' } } : null;
      case 'roll': return has('timpani') ? { level: 'build', melody: null, tex: { timpani: 'rolls', strings: 'tremolo' } } : null;
      case 'ostinato': return { level: 'build', melody: null, tex: { strings: rng.pick(['ostinato16', 'ostinato8']) } };
      case 'unison': return first(['violin', 'cello', 'flute', 'horn']).length ? { level: 'tutti', melody: plan.big, unison: true } : null;
      case 'continuo': return first(['violin', 'oboe', 'soloviolin']).length ? { level: 'strings', melody: any(['violin', 'oboe', 'soloviolin']), tex: { strings: 'motor', bass: 'walking', keys: 'continuo' } } : null;
      case 'drone': return first(['flute', 'oboe', 'soloviolin']).length ? { level: 'calm', melody: any(['flute', 'oboe', 'soloviolin']), tex: { strings: 'drone', bass: 'drone', keys: 'drone' } } : null;
      case 'soloist': return plan.soloist ? { level: 'cadenza', melody: plan.soloist } : null;
      case 'pulse': return { level: 'build', melody: null, tex: { strings: 'minimal', winds: 'minimal', keys: 'minimal' } };
      default: return null;
    }
  }
  /** the texture of a section: one pattern per family (from the character's pools, favouring the journey's) + the figure variant */
  function drawTexture(plan, level, rng) {
    const t = plan.ch.tex, prefer = plan.emo?.prefer || {};
    const choose = (fam, pool) => { const p = (prefer[fam] || []).filter(x => pool.includes(x)); return p.length && rng.chance(.75) ? rng.pick(p) : rng.pick(pool); };
    const quiet = ['calm', 'solo', 'cadenza'].includes(level);
    const quietPool = t.strings.filter(p => QUIET.includes(p)), loud = t.strings.filter(p => p !== 'pizz' && p !== 'arpeggio');
    const strings = quiet ? (quietPool.length ? choose('strings', quietPool) : 'sustain')
      : ['tutti', 'climax', 'brass', 'build'].includes(level) && loud.length ? choose('strings', loud) : choose('strings', t.strings);
    const keys = choose('keys', t.keys);
    return {
      strings, bass: t.bass ? choose('bass', t.bass) : null, winds: choose('winds', t.winds), brass: choose('brass', t.brass), keys,
      guitar: t.guitar ? rng.pick(t.guitar) : guitarName(keys), glock: rng.pick(t.glock || ['sparkle', 'chime']),
      timpani: level === 'build' && !plan.ch.terraced && rng.chance(.6) ? 'rolls' : choose('timpani', t.timpani), perc: rng.pick(t.perc),
      counter: rng.pick(['halves', 'quarters', 'dotted', 'whole', 'quarters']), variant: rng.int(0, 11)
    };
  }
  /** melody candidates for a partner in a dialogue / hand-off / doubling / canon */
  const PARTNERS = {
    quiet: ['flute', 'oboe', 'clarinet', 'violin', 'cello', 'viola', 'harp'],
    light: ['flute', 'oboe', 'clarinet', 'violin', 'cello', 'viola', 'horn'],
    big: ['violin', 'flute', 'oboe', 'clarinet', 'horn', 'cello', 'trumpet', 'trombone'],
    canon: ['violin2', 'viola', 'cello', 'oboe', 'bassoon', 'flute', 'violin']
  };
  function partnerOf(main, plan, rng, list, level, si = 0) {
    const kind = ['calm', 'solo'].includes(level) ? 'quiet' : ['chamber', 'strings', 'winds'].includes(level) ? 'light' : 'big';
    const playing = kind === 'quiet' ? plan.ids : activeIn(level, plan, 1, si);
    const pool = (list || PARTNERS[kind]).filter(id => plan.ids.includes(id) && playing.includes(id) && id !== main && id !== plan.soloist);
    const other = pool.filter(id => familyOf(id) !== familyOf(main));
    return (other.length ? rng.pick(other) : pool.length ? rng.pick(pool) : null);
  }
  /** the whole score plan: per section the level, intro kind, melody treatment, textures */
  S.score = function (plan, sections, seed) {
    const out = [], seen = {};
    sections.forEach((section, si) => {
      const rng = random(seed, 'score/' + si + '/' + section.type);
      let level = levelOf(plan, section, si, sections), intro = null, melodyFixed;
      // the kind of intro (only when the section is on Auto): the journey's kinds that the character owns, else the character's
      if (section.type === 'intro' && (!plan.sections[section.name] || plan.sections[section.name] === 'auto')) {
        const own = plan.ch.intros, fav = (plan.emo?.intros || []).filter(k => own.includes(k));
        for (let tries = 0; tries < 8 && !intro; tries++) {
          const kind = rng.pick(fav.length && rng.chance(.7) ? fav : own); const ip = introPlan(kind, plan, rng);
          if (ip) intro = { kind, ...ip };
        }
        if (intro) { level = intro.level; melodyFixed = intro.melody; }
      }
      // a repeated section (the theme comes back) keeps its texture or varies it
      let tex;
      if (seen[section.type] && rng.chance(.45)) tex = { ...seen[section.type], variant: seen[section.type].variant + 1 };
      else tex = drawTexture(plan, level, rng);
      if (intro?.tex) tex = { ...tex, ...intro.tex };
      seen[section.type] = tex;
      // the second half grows (sections of 8+ bars, not the quiet ones, never in baroque terraces)
      const grows = section.length >= 8 && !plan.ch.terraced && !['calm', 'solo', 'cadenza'].includes(level) && section.type !== 'outro' && rng.chance(level === 'build' ? .7 : .38);
      const tex2 = grows ? Object.fromEntries(Object.entries(tex).map(([k, v]) => [k, typeof v === 'string' ? INTENSIFY[v] || v : v])) : null;
      // who plays the melody, and how
      const user = plan.melody[section.name];
      let main, treatment = 'solo', partner = null, silentUntil = 0;
      const light = ['solo', 'calm', 'chamber', 'strings', 'winds'].includes(level);
      if (user === 'none') main = null;
      else if (user && user !== 'auto' && plan.ids.includes(user)) main = user;
      else if (intro) { main = melodyFixed; if (!main) silentUntil = section.length >= 8 ? section.length / 2 : section.length; }
      else if (level === 'cadenza') main = plan.soloist;
      else if (plan.soloist && light && rng.chance(.85)) {
        // the concerto: the soloist sings, the orchestra answers every two bars or listens
        main = plan.soloist;
        treatment = rng.weighted([['solo', .5], ['dialogue', .5]]);
        if (treatment === 'dialogue') { partner = partnerOf(main, plan, rng, ['violin', 'oboe', 'flute', 'clarinet', 'horn', 'cello'], level === 'solo' ? 'strings' : level, si); if (!partner) treatment = 'solo'; }
      } else {
        const prefer = {
          winds: ['oboe', 'flute', 'clarinet', 'oboe', 'flute', 'horn', 'bassoon'], brass: ['horn', 'trumpet', 'horn', 'trombone'], strings: ['violin', 'cello', 'violin', 'cello', 'viola'],
          solo: plan.ch.leads, calm: ['violin', 'cello', 'flute', 'harp', 'clarinet'], chamber: plan.ch.leads, build: ['violin', 'horn', 'cello'],
          tutti: [plan.big], climax: [plan.big]
        }[level] || plan.ch.leads;
        const usable = prefer.filter(id => plan.ids.includes(id) && id !== plan.soloist && (level === 'solo' || level === 'calm' || activeIn(level, plan, 1, si).includes(id)));
        // the character's own melody voices first (a medieval fiddle, not a cello section)
        const ownVoices = usable.filter(id => plan.ch.leads.includes(id));
        main = ['tutti', 'climax'].includes(level) && plan.big ? plan.big
          : usable.includes(plan.lead) && rng.chance(.4) ? plan.lead : ownVoices.length && rng.chance(.75) ? rng.pick(ownVoices) : usable.length ? rng.pick(usable) : plan.big || plan.lead;
        if (plan.ch.leads.includes('soloviolin') && main === 'violin' && plan.ids.includes('soloviolin') && light) main = 'soloviolin';
        const weights = {
          solo: [['solo', .8], ['handoff', .2]], calm: [['solo', .75], ['handoff', .25]],
          chamber: [['solo', .3], ['dialogue', .4], ['handoff', .3]], strings: [['solo', .4], ['dialogue', .3], ['handoff', .3]], winds: [['solo', .3], ['dialogue', .45], ['handoff', .25]],
          brass: [['solo', .5], ['handoff', .25], ['doubled', .25]], build: [['solo', .45], ['handoff', .3], ['doubled', .25]],
          tutti: [['doubled', .55], ['solo', .25], ['handoff', .2]], climax: [['doubled', .65], ['solo', .2], ['handoff', .15]]
        }[level] || [['solo', 1]];
        treatment = rng.weighted(weights);
        // imitation (Bach's canons, medieval rounds): a second voice repeats the line one bar later
        if (!['solo', 'calm'].includes(level) && rng.chance(plan.ch.canon || 0)) treatment = 'canon';
        if (treatment !== 'solo') {
          const list = treatment === 'doubled' ? ['flute', 'violin', 'horn', 'oboe', 'cello', 'trumpet', 'clarinet'] : treatment === 'canon' ? PARTNERS.canon : null;
          partner = partnerOf(main, plan, rng, list, level, si);
          if (!partner) treatment = 'solo';
        }
      }
      out.push({ section, level, intro: intro?.kind || null, unison: !!intro?.unison, main, treatment, partner, silentUntil, tex, tex2 });
    });
    return out;
  };
  /** the melody instrument of a bar of a section */
  function melodyAt(sp, bar, len) {
    if (!sp.main || bar < sp.silentUntil) return null;
    if (sp.treatment === 'dialogue') return Math.floor(bar / 2) % 2 ? sp.partner : sp.main;
    if (sp.treatment === 'handoff') return bar < len / 2 ? sp.main : sp.partner;
    return sp.main;
  }
  /** the role of an instrument in a bar when it is on Auto */
  function autoRole(id, ctx) {
    const { level, melody, character, doubler, tex, flip, unison, canonPartner } = ctx;
    const fam = familyOf(id), big = level === 'tutti' || level === 'climax';
    if (id === melody) return 'melody';
    if (unison && melody && !NO_ARCO.includes(id)) return 'double';
    if (id === canonPartner && melody) return 'imitate';
    if (id === doubler && melody) return 'double';
    if (id === 'timpani' || id === 'perc') return 'percussion';
    if (id === 'glock') return big && flip && melody && ['waltz', 'march', 'impressionist'].includes(character) ? 'double' : 'colour';
    if (id === 'soloviolin') return big && melody ? 'double' : melody ? 'counter' : 'harmony';
    if (fam === 'keys') return 'colour';                                         // harp, piano, organ, guitar
    if (tex.strings === 'minimal' && fam === 'strings' && id !== 'bass') return 'ostinato';
    if (tex.winds === 'minimal' && fam === 'woodwinds' && id !== 'bassoon') return 'ostinato';
    if (id === 'bass' || id === 'tuba') return 'bass';
    if (id === 'cello') return big || level === 'strings' ? (melody && INST[melody].reg.lead && INST[melody].reg.lead[0] > 60 && flip && !tex.bass ? 'counter' : 'bass') : 'bass';
    if (id === 'bassoon') return level === 'winds' && melody !== 'bassoon' ? 'counter' : 'bass';
    if (id === 'violin') return big && melody && familyOf(melody) !== 'strings' ? 'double' : ['ostinato8', 'ostinato16', 'gallop'].includes(tex.strings) ? 'ostinato' : 'harmony';
    if (id === 'violin2' || id === 'viola') return OSTI.includes(tex.strings) ? 'ostinato' : 'harmony';
    if (id === 'flute') return big && melody && !doubler ? 'double' : level === 'winds' && flip ? 'counter' : 'harmony';
    if (id === 'oboe') return (level === 'winds' || level === 'chamber') && !flip ? 'counter' : 'harmony';
    if (id === 'clarinet') return tex.winds === 'arpeggio' ? 'colour' : 'harmony';
    if (id === 'horn') return big && melody && familyOf(melody) === 'strings' && flip && !['oompah', 'waltz'].includes(tex.brass) ? 'counter' : 'harmony';
    if (id === 'trumpet') return big ? (character === 'heroic' && melody !== 'trumpet' && !doubler ? 'double' : 'accents') : 'harmony';
    if (id === 'trombone') return big && ['epic', 'heroic', 'dark', 'beethoven'].includes(character) ? 'accents' : 'harmony';
    return 'harmony';
  }
  /** the pattern an instrument uses on Auto: the section's texture for its family */
  function autoPattern(id, role, tex) {
    const fam = familyOf(id);
    if (id === 'timpani') return tex.timpani;
    if (id === 'perc') return tex.perc;
    if (id === 'glock') return tex.glock;
    if (id === 'guitar') return tex.guitar;
    if (fam === 'keys') return tex.keys;
    if (fam === 'strings') {
      if (role === 'ostinato') return OSTI.includes(tex.strings) ? tex.strings : 'ostinato8';
      if (role === 'bass') return tex.bass || tex.strings;
      return HARM.includes(tex.strings) ? tex.strings : 'sustain';
    }
    if (fam === 'brass') return role === 'accents' ? (['chorale', 'swell', 'oompah', 'waltz'].includes(tex.brass) ? 'hits' : tex.brass) : tex.brass === 'hits' ? 'chorale' : tex.brass;
    if (fam === 'woodwinds') {
      if (role === 'colour') return 'arpeggio';
      if (role === 'ostinato') return 'minimal';
      if (role === 'bass') return tex.bass || (['walking', 'drone', 'waltz', 'oompah'].includes(tex.strings) ? tex.strings : 'sustain');
      return tex.winds === 'arpeggio' || tex.winds === 'trill' || tex.winds === 'minimal' ? 'sustain' : tex.winds;
    }
    return 'sustain';
  }

  /* ========================================================= PATTERNS == */
  const order = { flute: 0, violin: 0, soloviolin: 0, oboe: 1, trumpet: 1, violin2: 1, clarinet: 2, horn: 2, viola: 2, trombone: 3, bassoon: 3, cello: 4, tuba: 5, bass: 5, harp: 1, piano: 2, organ: 2 };
  /** a held chord tone of the instrument, voice-led from the previous bar */
  function harmonyNote(id, c, H, state) {
    const reg = INST[id].reg.acc, top = Math.min(reg[1], c.ceiling);
    const k = order[id] ?? 0, want = [c.pcs[k % c.pcs.length], c.pcs[(k + 1) % c.pcs.length]];
    const p = H.nearest(state.pad ?? (reg[0] + top) / 2, want, reg[0], Math.max(reg[0], top));
    state.pad = p;
    return p;
  }
  function tech(id, kind) {
    if (id === 'timpani' || id === 'perc' || id === 'glock') return { pizz: true };
    if (NO_ARCO.includes(id)) return {};
    if (kind === 'short') return { stacc: true };
    if (kind === 'pizz') return isStr(id) ? { pizz: true } : { stacc: true };
    if (kind === 'trem') return { trem: true, arco: true };
    return { arco: true };
  }
  // short-chord rhythms (stabs) per variant: 4/4 and the 12-tick bars
  const STABS = { 16: [[0], [0, 6], [0, 8], [0, 10, 12], [0, 3, 8]], 12: [[0], [0, 6], [0, 8], [0, 4, 8]] };
  // afterbeats: the waltz "pah-pah" and the march "pah" per bar shape (12 ticks with a 4-tick beat = 3/4, with a 6-tick beat = 6/8)
  const afterbeats = (kind, B, beat) => kind === 'waltz' ? (B === 16 ? [4, 8, 12] : beat === 4 ? [4, 8] : [2, 4, 8, 10]) : (B === 16 ? [4, 12] : beat === 4 ? [4, 8] : [3, 9]);
  function harmonyPart(id, pattern, c, H, state) {
    const { B, beat, vel } = c, p = harmonyNote(id, c, H, state), out = [];
    const add = (at, dur, pitch, t, v = vel) => { if (at < B) out.push({ at, dur: Math.min(dur, B - at), pitch, vel: v, tech: t }); };
    switch (pattern) {
      case 'tremolo': add(0, B, p, tech(id, 'trem')); break;
      case 'syncop': for (let at = 2; at < B; at += 4) add(at, 2, p, tech(id, 'short'), vel - 4); add(0, 2, p, tech(id, 'short')); break;
      case 'staccato': for (let at = 0; at < B; at += c.variant % 2 ? beat / 2 : beat) add(at, 1.5, p, tech(id, 'short'), vel - (at % beat ? 6 : 0)); break;
      case 'stabs': { const list = STABS[B] || STABS[16]; list[c.variant % list.length].forEach((at, i) => add(at, 2, p, tech(id, 'short'), vel + (i ? 0 : 8))); break; }
      case 'fanfare': fanfare(id, c, H, state, out); break;
      case 'hits': { const list = STABS[B] || STABS[16]; list[(c.variant + 1) % list.length].forEach((at, i) => add(at, 2, p, tech(id, 'short'), vel + (i ? 4 : 8))); break; }
      case 'pizz': for (let at = 0; at < B; at += c.variant % 2 ? beat : beat * 2) add(at, beat, p, tech(id, 'pizz'), vel + 6); break;
      case 'chorale': if (B === 12) add(0, B, p, tech(id)); else { add(0, B / 2, p, tech(id)); add(B / 2, B / 2, harmonyNote(id, c, H, state), tech(id), vel - 3); } break;
      case 'swell': add(0, B, p, tech(id), vel - 6 + (c.bar % 2) * 8); break;
      case 'motor': {
        // baroque motor rhythm: repeated detached eighths (16ths in slow pieces), a second chord tone in the second half
        const step = c.variant % 2 && !c.fast ? 1 : 2, reg = INST[id].reg.acc;
        const p2 = c.variant % 3 ? H.nearest(p + 3, c.pcs, reg[0], Math.max(reg[0], Math.min(reg[1], c.ceiling))) : p;
        for (let at = 0; at < B; at += step) add(at, step * .85, at < B / 2 ? p : p2, tech(id, 'short'), vel - (at % beat ? 6 : 0));
        break;
      }
      case 'drone': {
        // medieval drone: the low instruments hold the root, the others the open fifth above it
        const reg = INST[id].reg.acc, low = ['cello', 'bass', 'bassoon', 'tuba'].includes(id);
        const want = low ? (c.chord.bass ?? c.chord.root) : (c.pcs[2] ?? c.pcs[0]);
        const q = H.nearest(state.drone ?? (reg[0] + Math.min(reg[1], c.ceiling)) / 2 - 2, [want], reg[0], Math.max(reg[0], Math.min(reg[1], c.ceiling)));
        state.drone = q; add(0, B, q, tech(id), vel - 4);
        break;
      }
      case 'waltz': case 'oompah': afterbeats(pattern, B, beat).forEach(at => add(at, (B === 16 ? 2 : beat === 4 ? 3 : 2), p, tech(id, 'short'), vel - 2)); break;
      default: add(0, B, p, tech(id));
    }
    return out;
  }
  // fanfare figures per variant: [at, dur] + the step on the chord-tone ladder
  const FANFARES = {
    16: [{ fig: [[0, 3], [3, 1], [4, 2], [6, 2], [8, 6], [14, 2]], steps: [0, 0, 1, 0, 2, 1] }, { fig: [[0, 2], [2, 2], [4, 4], [8, 3], [11, 1], [12, 4]], steps: [0, 1, 2, 1, 1, 0] },
      { fig: [[0, 4], [4, 2], [6, 2], [8, 8]], steps: [0, 1, 2, 1] }, { fig: [[0, 1], [1, 1], [2, 2], [4, 4], [8, 4], [12, 4]], steps: [0, 0, 0, 1, 2, 0] }],
    12: [{ fig: [[0, 3], [3, 1], [4, 4], [8, 4]], steps: [0, 0, 1, 2] }, { fig: [[0, 2], [2, 2], [4, 2], [6, 6]], steps: [0, 1, 2, 1] }, { fig: [[0, 6], [6, 3], [9, 3]], steps: [0, 1, 2] }]
  };
  /** the fanfare rhythm of the brass: a dotted figure on chord tones */
  function fanfare(id, c, H, state, out) {
    const { B, vel, pcs } = c, reg = INST[id].reg.acc, base = harmonyNote(id, c, H, state);
    const list = FANFARES[B] || FANFARES[16], f = list[c.variant % list.length];
    const ladder = []; for (let p = reg[0]; p <= Math.min(reg[1], c.ceiling); p++) if (pcs.includes(pc(p))) ladder.push(p);
    const i0 = Math.max(0, ladder.indexOf(base));
    f.fig.forEach(([at, dur], k) => { if (at < B) out.push({ at, dur: Math.min(dur, B - at), pitch: ladder[clamp(i0 + f.steps[k], 0, ladder.length - 1)] ?? base, vel: vel + (k === 0 ? 8 : 2), tech: dur <= 2 ? { stacc: true } : { arco: true } }); });
  }
  // ostinato cells: indexes into [root, fifth, octave, third]
  const CELLS16 = [[0, 0, 1, 0, 2, 0, 1, 0], [0, 1, 2, 1, 0, 1, 2, 1], [0, 0, 0, 1, 0, 0, 2, 1], [2, 0, 1, 0, 2, 0, 1, 0], [0, 3, 1, 3, 0, 3, 1, 3], [0, 0, 1, 1, 2, 2, 1, 1]];
  const CELLS8 = [[0, 1], [0, 2, 1, 2], [0, 0, 1, 0], [0, 3, 1, 3], [0, 1, 2, 1]];
  // minimalist cells of different lengths: the layers drift against each other (phasing)
  const MINIMAL = [[0, 3, 1], [0, 3, 1, 3], [0, 1, 3, 2, 3], [0, 2, 1, 3], [3, 1, 2, 1, 3, 0], [0, 3, 1, 2, 1, 3, 1]];
  /** string / keyboard / wind ostinati: repeated eighths, film 16ths, gallop, arpeggios, Alberti, minimalist cells */
  function ostinatoPart(id, pattern, c, H, state) {
    const { B, beat, vel, pcs } = c, reg = INST[id].reg.acc, top = Math.min(reg[1], c.ceiling);
    const root = H.nearest(state.ost ?? (reg[0] + top) / 2 - 3, [c.chord.bass ?? c.chord.root], reg[0], Math.max(reg[0], top - 7));
    state.ost = root;
    const fifth = H.nearest(root + 7, pcs, root + 5, root + 8), oct = root + 12 <= top + 2 ? root + 12 : fifth;
    const third = H.nearest(root + 4, pcs, root + 3, root + 5);
    const tones = [root, fifth, oct, third], v = c.variant || 0;
    const out = [], add = (at, dur, pitch, vv, t) => { if (at < B) out.push({ at, dur: Math.min(dur, B - at), pitch, vel: vv, tech: t || tech(id, 'short') }); };
    switch (pattern) {
      case 'ostinato16': { const cell = CELLS16[v % CELLS16.length]; for (let at = 0, i = 0; at < B; at += 1, i++) add(at, 1, tones[cell[i % 8]], vel - (i % 4 ? 8 : 0)); break; }
      case 'gallop': for (let at = 0; at < B; at += beat) {
        if (v % 3 === 1) { add(at, 1, root, vel - 4); add(at + 1, 1, root, vel - 6); add(at + 2, 2, fifth, vel + 2); }        // reversed gallop
        else if (v % 3 === 2) { add(at, 3, root, vel + 2); add(at + 3, 1, fifth, vel - 6); }                                   // dotted
        else { add(at, 2, root, vel + 2); add(at + 2, 1, fifth, vel - 6); add(at + 3, 1, fifth, vel - 6); }
      } break;
      case 'arpeggio': { const shapes = [[0, 3, 1, 2, 1, 3], [0, 3, 1, 2], [0, 1, 3, 2, 3, 1]], s = shapes[v % 3]; for (let at = 0, i = 0; at < B; at += 2, i++) add(at, 2, tones[s[i % s.length]], vel - 4, tech(id)); break; }
      case 'alberti': { const step = B === 12 || c.fast ? 2 : v % 2 ? 1 : 2; const s = [0, 1, 3, 1]; for (let at = 0, i = 0; at < B; at += step, i++) add(at, step, tones[s[i % 4]], vel - (i % 4 ? 6 : 0)); break; }
      case 'syncop': add(0, 2, third, vel); for (let at = 2; at < B; at += 4) add(at, 2, third, vel - 4); break;
      case 'minimal': {
        // every instrument cycles its own cell; the position carries across bars, so the layers phase
        const cell = MINIMAL[((order[id] ?? 0) + v) % MINIMAL.length];
        state.mi = state.mi || 0;
        for (let at = 0; at < B; at += 2) { const i = state.mi++; add(at, 1.9, tones[cell[i % cell.length]], vel - (i % cell.length ? 6 : 0), NO_ARCO.includes(id) ? {} : { arco: true }); }
        break;
      }
      case 'sustain': case 'tremolo': case 'stabs': case 'motor': case 'drone': case 'waltz': case 'oompah': return harmonyPart(id, pattern, c, H, state);
      case 'pizz': return harmonyPart(id, 'pizz', c, H, state);
      default: { const cell = CELLS8[v % CELLS8.length]; for (let at = 0, i = 0; at < B; at += 2, i++) add(at, 1.8, tones[cell[i % cell.length]], vel - (i % 2 ? 6 : 0)); }
    }
    return out;
  }
  function bassPart(id, pattern, c, H, state) {
    const { B, beat, vel, chord, pcs, scalePcs } = c, reg = INST[id].reg.bass || INST[id].reg.acc;
    const root = H.nearest(state.bass ?? (reg[0] + reg[1]) / 2, [chord.bass ?? chord.root], reg[0], reg[1]);
    state.bass = root;
    const fifth = H.nearest(root + 7, pcs, reg[0], reg[1]), out = [];
    const add = (at, dur, pitch, t, v = vel + 4) => { if (at < B) out.push({ at, dur: Math.min(dur, B - at), pitch, vel: v, tech: t }); };
    if (pattern === 'walking') {
      // baroque walking bass in eighths: chord tones on the beats, scale steps between them
      let p = root, dir = state.walk || 1;
      for (let at = 0; at < B; at += 2) {
        if (at % beat === 0) {
          if (at) { let q = H.nearest(p + dir * 3, pcs, reg[0], reg[1]); if (q === p) { dir = -dir; q = H.nearest(p + dir * 3, pcs, reg[0], reg[1]); } p = q; }
          add(at, 1.8, p, tech(id, 'short'), vel + (at === 0 ? 6 : 2));
        } else {
          const next = H.nearest(p + dir * 3, pcs, reg[0], reg[1]);
          let mid = H.nearest(Math.round((p + next) / 2), scalePcs, reg[0], reg[1]);
          if (mid === p) mid = H.nearest(p + dir, scalePcs, reg[0], reg[1]);
          add(at, 1.8, mid, tech(id, 'short'), vel - 2);
        }
        if (p >= reg[1] - 3) dir = -1; else if (p <= reg[0] + 3) dir = 1;
      }
      state.walk = dir;
    }
    else if (pattern === 'pizz' && isStr(id)) { add(0, beat, root, tech(id, 'pizz')); add(B === 12 ? beat * 2 : B / 2, beat, fifth, tech(id, 'pizz'), vel); }
    else if (pattern === 'waltz') add(0, beat, c.bar % 2 && B === 12 ? fifth : root, tech(id, 'short'), vel + 8);
    else if (pattern === 'oompah') { add(0, B === 16 ? 2 : beat === 4 ? 3 : 2, root, tech(id, 'short'), vel + 8); add(B === 16 ? 8 : beat === 4 ? 8 : 6, 2, fifth, tech(id, 'short'), vel + 4); }
    else if (pattern === 'drone') add(0, B, root, tech(id), vel - 2);
    else if (['ostinato16', 'gallop', 'ostinato8', 'motor'].includes(pattern) && (isStr(id) || id === 'bassoon')) for (let at = 0; at < B; at += 2) add(at, 1.8, root, tech(id, 'short'), vel + (at % beat ? -4 : 4));
    else if (['syncop', 'alberti', 'stabs'].includes(pattern) && ['tutti', 'chamber', 'climax', 'strings'].includes(c.level)) for (let at = 0; at < B; at += beat) add(at, beat * .9, at === B / 2 ? fifth : root, tech(id, 'short'));
    else if (pattern === 'tremolo' && isStr(id)) add(0, B, root, tech(id, 'trem'));
    else if (pattern === 'minimal') add(0, B, root, tech(id), vel - 4);
    else { add(0, B === 12 ? B : B / 2, root, tech(id)); if (B !== 12) add(B / 2, B / 2, c.bar % 2 ? fifth : root, tech(id), vel); }
    return out;
  }
  /** a countermelody under the melody: halves, quarters (a walking chord line), dotted or whole notes */
  function counterPart(id, c, H, state, leadNotes) {
    const { B, beat, vel, pcs, chord, scalePcs } = c, reg = INST[id].reg.acc;
    const leadLow = leadNotes.length ? Math.min(...leadNotes.map(n => n.pitch)) : Infinity;
    const top = Math.max(reg[0], Math.min(reg[1], leadLow - 3, c.ceiling));
    const third = pc(chord.root + chord.intervals[1]);
    const start = H.nearest(state.counter ?? (reg[0] + top) / 2, [third], reg[0], top);
    state.dir = start > top - 4 ? -1 : start < reg[0] + 4 ? 1 : state.dir || 1;
    const against = at => leadNotes.filter(n => n.at <= at && n.at + n.dur > at).map(n => n.pitch);
    // never a minor 2nd / major 7th against the melody note sounding at the same time
    const safe = (p, at) => against(at).every(q => ![1, 11].includes(((q - p) % 12 + 12) % 12)) ? p : H.nearest(p, pcs, reg[0], top);
    const out = [];
    const style = c.counter || 'halves';
    if (style === 'whole' || B === 12 && style === 'halves') out.push({ at: 0, dur: B, pitch: start, vel, tech: tech(id) });
    else if (style === 'quarters') {
      let p = start;
      for (let at = 0, i = 0; at < B; at += beat, i++) {
        const strong = at === 0 || (B === 16 && at === B / 2);
        // a walking line on the chord tones (a held passing tone would rub against the harmony)
        if (i) { const q = H.nearest(p + state.dir * 3, pcs, reg[0], top); p = q === p ? H.nearest(p - state.dir * 3, pcs, reg[0], top) : q; }
        out.push({ at, dur: beat, pitch: safe(p, at), vel: vel - (strong ? 0 : 5), tech: tech(id) });
      }
      state.counter = p;
    } else if (style === 'dotted') {
      const long = B === 12 ? beat * 2 : beat * 3;
      const end = H.nearest(start + state.dir * 2, pcs, reg[0], top);
      out.push({ at: 0, dur: long, pitch: start, vel, tech: tech(id) }, { at: long, dur: B - long, pitch: safe(end, long), vel: vel - 4, tech: tech(id) });
      state.counter = end;
    } else {
      const b = H.nearest(start + state.dir * 2, scalePcs, reg[0], top), end = H.nearest(b, pcs, reg[0], top);
      out.push({ at: 0, dur: B / 2, pitch: start, vel, tech: tech(id) }, { at: B / 2, dur: B / 2, pitch: safe(end, B / 2), vel: vel - 3, tech: tech(id) });
      state.counter = end;
    }
    if (!state.counter) state.counter = start;
    return out;
  }
  /** a canon: the melody of the previous bar, in the instrument's register, fitted to this bar's chord */
  function imitatePart(id, line, c, H, state, leadNotes) {
    if (!line || !line.length) return harmonyPart(id, 'sustain', c, H, state);
    const reg = INST[id].reg.lead || INST[id].reg.acc, center = (reg[0] + reg[1]) / 2;
    const avg = line.reduce((s, n) => s + n.pitch, 0) / line.length;
    const shift = Math.round((center - avg) / 12) * 12;
    const against = at => leadNotes.filter(n => n.at <= at && n.at + n.dur > at).map(n => n.pitch);
    return line.filter(n => !n.orn).map(n => {
      let p = n.pitch + shift;
      while (p > reg[1]) p -= 12; while (p < reg[0]) p += 12;
      if (n.dur >= 3) p = H.nearest(p, c.pcs, reg[0], reg[1]);                                    // long notes: chord tones
      else if (!c.scalePcs.includes(pc(p))) p = H.nearest(p, c.scalePcs, reg[0], reg[1]);           // short notes: in the scale
      if (against(n.at).some(q => [1, 11].includes(((q - p) % 12 + 12) % 12))) p = H.nearest(p, c.pcs, reg[0], reg[1]);
      return { at: n.at, dur: n.dur, pitch: p, vel: n.vel - 10, tech: tech(id), voice: 2 };
    });
  }
  /** glockenspiel: sparkles on chord tones, or a chime on the downbeat */
  function glockPart(pattern, c, H, state) {
    const { B, vel, pcs, bar } = c, reg = INST.glock.reg.acc, out = [];
    const ladder = []; for (let p = reg[0]; p <= reg[1]; p++) if (pcs.includes(pc(p))) ladder.push(p);
    if (!ladder.length) return out;
    if (pattern === 'chime') { if (bar % 2 === 0) out.push({ at: 0, dur: B, pitch: ladder[Math.min(2, ladder.length - 1)], vel: vel - 12, tech: { pizz: true } }); return out; }
    if (bar % 2 && !(c.variant % 2)) return out;
    const at0 = B === 16 ? [2, 6, 10] : [2, 6], k0 = (c.variant + bar) % Math.max(1, ladder.length - 3);
    at0.forEach((at, i) => out.push({ at, dur: B - at, pitch: ladder[clamp(k0 + i, 0, ladder.length - 1)], vel: vel - 14 + i * 2, tech: { pizz: true } }));
    return out;
  }
  /** harp / piano / organ / guitar / woodwind colour */
  function colourPart(id, pattern, c, H, state) {
    if (id === 'glock') return glockPart(pattern, c, H, state);
    if (id === 'guitar') return R().guitarPattern(guitarName(pattern), c, H);
    if (familyOf(id) !== 'keys') return ostinatoPart(id, 'arpeggio', c, H, state).map(n => ({ ...n, tech: { arco: true }, vel: n.vel - 6 }));
    if (pattern === 'minimal') return ostinatoPart(id, 'minimal', c, H, state);
    if (pattern === 'drone') {
      const reg = INST[id].reg.bass || INST[id].reg.acc, r = H.nearest(state.drone ?? (reg[0] + reg[1]) / 2, [c.chord.bass ?? c.chord.root], reg[0], reg[1]);
      state.drone = r;
      const f = H.nearest(r + 7, [c.pcs[2] ?? c.pcs[0]], r + 5, r + 8);
      return [{ at: 0, dur: c.B, pitch: r, vel: c.vel - 4 }, { at: 0, dur: c.B, pitch: f, vel: c.vel - 8 }];
    }
    const kid = id === 'organ' ? 'piano' : id;                         // the organ voices its chords like the piano
    const map = { arpeggio: id === 'harp' ? 'rolling' : 'flowing', gliss: id === 'harp' ? 'gliss' : 'rolled', cascade: id === 'harp' ? 'cascade' : 'flowing', continuo: 'block' };
    const known = ['rolling', 'flowing', 'wave', 'alberti', 'ballad', 'block', 'rolled', 'waltz', 'ostinato', 'octaves', 'cascade', 'gliss'];
    let name = map[pattern] || pattern;
    if (!known.includes(name)) name = 'rolling';
    if (id === 'organ' && !['block', 'rolled', 'waltz', 'alberti', 'ostinato'].includes(name)) name = 'block';      // an organ holds chords
    return R().keyboardPattern(name, { ...c, id: kid }, H, state);
  }
  // film rhythms of the timpani per variant (4/4 and 12-tick bars)
  const TIMP_EPIC = { 16: [[0, 3, 6, 8, 10, 11, 14], [0, 6, 8, 14], [0, 3, 6, 8, 11, 14], [0, 2, 4, 8, 10, 12]], 12: [[0, 3, 6, 9], [0, 6, 9, 10, 11], [0, 4, 6, 10]] };
  /** timpani: rolls, beats, film rhythm, downbeats or cadences only */
  function timpaniPart(pattern, c, H, state) {
    const { B, beat, vel, chord, bar, barsInSection, level } = c;
    const root = H.nearest(state.timp ?? 45, [chord.bass ?? chord.root], 38, 57), fifth = H.nearest(root - 5, [c.pcs[2] ?? c.pcs[0]], 38, 57);     // the chord's own fifth
    state.timp = root;
    const out = [], hit = (at, p, v = vel + 6) => { if (at < B) out.push({ at, dur: Math.min(B - at, beat * 2), pitch: p, vel: v, tech: { pizz: true } }); };
    const roll = (at, dur, v = vel) => out.push({ at, dur, pitch: root, vel: v, tech: { arco: true } });
    const lastBar = bar === barsInSection - 1;
    switch (pattern) {
      case 'rolls': if (level === 'build' || lastBar || bar % 2 === 0 || c.variant % 2) roll(0, B, vel - (level === 'build' ? 10 - Math.round(bar * 14 / Math.max(1, barsInSection)) : 0)); break;
      case 'beats': hit(0, root); hit(B === 12 ? beat * 2 : B / 2, c.variant % 2 ? root : fifth, vel); break;
      case 'downbeat': if (bar % 2 === 0 || c.variant % 2) hit(0, bar % 2 ? fifth : root); break;
      case 'epic': { const list = TIMP_EPIC[B] || TIMP_EPIC[16]; list[c.variant % list.length].forEach((at, i) => hit(at, i % 3 === 2 ? fifth : root, vel + (i === 0 ? 10 : 0))); break; }
      default: if (lastBar) { hit(0, root); roll(beat, B - beat, vel - 6); } else if (bar === 0) hit(0, root);
    }
    return out;
  }
  /** orchestral percussion: crashes, swells, march, film hits, triangle, medieval tabor */
  function percPart(pattern, c, sectionStartBar, lastBarOfBuild) {
    const { B, beat, vel, bar } = c, K = CONFIG.perc, out = [], v = c.variant || 0;
    const add = (at, key, dur, vv = vel) => { if (at < B) out.push({ at, dur: Math.min(dur, B - at), pitch: key, vel: vv, tech: { pizz: true } }); };
    if (pattern === 'none') return out;
    if (lastBarOfBuild) { add(0, K.swell, B, vel); add(0, K.snareRoll, B, vel - 10); return out; }
    switch (pattern) {
      case 'march': {
        add(0, K.bassDrum, beat, vel + 4); if (B === 16) add(B / 2, K.bassDrum, beat, vel);
        const snares = B === 12 ? [[3, 6, 9], [6, 9, 10, 11]][v % 2] : [[4, 6, 7, 12, 14, 15], [4, 12], [2, 4, 6, 10, 12, 14]][v % 3];
        snares.forEach(at => add(at, K.snare, 1, vel - 6));
        if (bar % 4 === 3) add(B - beat, K.snareRoll, beat, vel - 4);
        break;
      }
      case 'film': {
        if (sectionStartBar) { add(0, K.crash, B, vel + 8); add(0, K.gong, B, vel); }
        const kicks = B === 12 ? [[0], [0, 9], [0, 6]][v % 3] : [[0, 10], [0, 6, 8], [0, 3, 6], [0]][v % 4];
        kicks.forEach((at, i) => add(at, K.bassDrum, beat, vel + (i ? 0 : 6)));
        break;
      }
      case 'tabor': {
        // the medieval dance drum: a soft low drum on the strong beats, a light tap between them
        const low = B === 12 ? (beat === 6 ? [0, 6] : [0]) : [0, 8], taps = B === 12 ? (beat === 6 ? [3, 4, 9, 10] : [4, 8]) : [4, 6, 12, 14];
        low.forEach(at => add(at, K.bassDrum, beat, vel - 16));
        taps.filter((at, i) => v % 2 || i % 2 === 0).forEach(at => add(at, K.snare, 1, vel - 30));
        if (bar % 4 === 3 && v % 3 === 0) add(0, K.triangle, B, vel - 24);
        break;
      }
      case 'triangle': if (bar % (v % 2 ? 2 : 4) === 0) add(0, K.triangle, B, vel - 14); break;
      default: if (sectionStartBar) add(0, K.crash, B, vel + 6); else if (bar % 4 === 3) add(beat * 2, K.susCymbal, B, vel - 12);
    }
    return out;
  }

  /* ============================================================ THEMES == */
  /** the three themes of an idea: A (main), B (second theme) and C (development), from the character's pools */
  S.themes = function (opts, meter, character) {
    const rng = random(opts.seed, 'themes/' + character);
    const byMeter = CONFIG.rhythms[meter] || CONFIG.rhythms['4/4'];
    const pool = byMeter[CONFIG.characters[character]?.rhythms] || byMeter.lyrical;
    const all = Object.values(byMeter).flat();
    const pickRhythm = () => rng.chance(.8) ? rng.pick(pool) : rng.pick(all);
    const contours = CONFIG.contours.slice();
    const take = () => character === 'beethoven' && rng.chance(.5) ? rng.pick(CONFIG.fateContours).slice() : contours.splice(rng.int(0, contours.length - 1), 1)[0].slice();
    const a = { rhythm: pickRhythm(), degrees: take() };
    const b = { rhythm: pickRhythm(), degrees: take().map(d => d + 2) };        // the second theme sings higher
    const c = { rhythm: pickRhythm(), degrees: take().map(d => d - 1) };        // the development wanders lower
    return { a, b, c };
  };

  /* ============================================================ ARRANGE == */
  /**
   * ext (optional, used by the Christmas engine): a FIXED melody instead of the composed themes.
   *   ext.score(score, plan)            → adjusts the score (who plays the melody, no canons…)
   *   ext.melodist(si, bar, score, plan) → the instrument for a bar without a melody player (pickups)
   *   ext.melody(si, bar, id, ctx, rng, H) → the notes of the melody in that bar (already in the instrument's range)
   * Fixed melody notes are never moved by followHarmony.
   */
  S.arrange = function (song, opts, style, sections, H, ext) {
    const plan = S.settings(opts, style), E = R(), ch = plan.ch;
    const B = SDAW.barTicks(song), beat = plan.meter === '6/8' ? 6 : 4;
    const findChord = H.chordReader(song, opts);
    const themes = S.themes(opts, plan.meter, plan.character);
    const trackOf = new Map(song.tracks.map(t => [t.styleTrack, t]));
    const ids = plan.ids.filter(id => trackOf.has(id));
    const states = new Map(ids.map(id => [id, {}]));
    const Hx = { ...H, followHarmony: E.followHarmony };
    let score = S.score(plan, sections, opts.seed);
    if (ext?.score) score = ext.score(score, plan) || score;
    S.lastScore = score.map(sp => ({ section: sp.section.name, level: sp.level, intro: sp.intro, melody: sp.main, treatment: sp.treatment, partner: sp.partner,
      strings: sp.tex.strings, brass: sp.tex.brass, timpani: sp.tex.timpani, grows: !!sp.tex2, emotion: plan.emotion, soloist: plan.soloist }));
    const fast = song.tempo >= 132;
    const dyn = (plan.emo?.dyn || 0) + (ch.dyn || 0);
    sections.forEach((section, si) => {
      const sp = score[si], level = sp.level;
      const isLast = si === sections.length - 1;
      const nextLevel = score[si + 1]?.level || null;
      const theme = ['chorus', 'pre'].includes(section.type) ? themes.b : ['bridge', 'solo'].includes(section.type) ? themes.c : themes.a;
      let prevLead = [];
      for (let bar = 0; bar < section.length; bar++) {
        const tick = (section.start + bar) * B, chord = findChord(tick);
        const pcs = chord.intervals.map(n => pc(n + chord.root)), scalePcs = H.barScale(opts.mode, opts.key, pcs);
        const progress = section.length > 1 ? bar / (section.length - 1) : 1;
        const final = isLast && bar === section.length - 1;
        const tex = sp.tex2 && bar >= section.length / 2 ? sp.tex2 : sp.tex;
        const active = ids.filter(id => activeIn(final ? 'tutti' : level, plan, progress, si).includes(id));
        let melody = melodyAt(sp, bar, section.length);
        if (!melody && ext?.melodist) melody = ext.melodist(si, bar, score, plan) || null;
        if (melody && !active.includes(melody) && trackOf.has(melody)) active.push(melody);
        const doubler = sp.treatment === 'doubled' && sp.partner && melody ? sp.partner : null;
        const canonPartner = sp.treatment === 'canon' && sp.partner && melody ? sp.partner : null;
        [doubler, canonPartner].forEach(x => { if (x && !active.includes(x) && trackOf.has(x)) active.push(x); });
        const lv = CONFIG.levels[level] || CONFIG.levels.chamber;
        const swell = ch.terraced ? 0 : CONFIG.phraseSwell[bar % 4];
        const ramp = level === 'build' ? Math.round(progress * 26) - 10 : 0;
        // a soft soloist (the guitar) needs the orchestra to step back
        const behind = melody === 'guitar' ? -12 : melody && melody === plan.soloist ? -4 : 0;
        // Beethoven's sforzandi: hammered downbeats in the big sections
        const sforzando = ch.accents && ['tutti', 'climax', 'brass', 'build'].includes(level) && (bar % 4 === 0 || (bar % 4 === 2 && tex.variant % 2)) ? 12 : 0;
        const rng = random(opts.seed, 'bar/' + si + '/' + bar);
        const leadNotes = [];
        const ctxOf = (id, extra) => {
          const reg = INST[id].reg, lead = reg.lead || reg.acc;
          const style = level === 'cadenza' ? 'virtuoso' : id === plan.soloist && ch.soloStyle ? ch.soloStyle : plan.leadStyle;
          return Object.assign({ id, B, beat, chord, pcs, scalePcs, key: opts.key, mode: opts.mode, bar, barsInSection: section.length, sectionType: section.type,
            isLastSection: isLast, lo: lead[0], hi: lead[1], center: Math.round((lead[0] + lead[1]) / 2) + (level === 'climax' ? 3 : level === 'calm' ? -2 : 0),
            ceiling: Infinity, density: opts.density ?? .6, mood: level === 'climax' ? 'climax' : level === 'build' ? 'building' : 'flowing', style,
            vel: lv.acc + ramp + Math.round(swell / 2) + dyn + behind, level, character: plan.character, variant: tex.variant, counter: tex.counter, fast }, extra || {});
        };
        // 1) the melody
        if (melody && !final && trackOf.has(melody)) {
          const c = ctxOf(melody, { theme });
          // ornaments may spill past the barline: keep the bar's own notes only
          const raw = ext?.melody ? ext.melody(si, bar, melody, c, rng, Hx) : E.ornament(E.melodyBar(c, Hx), c, Hx, rng);
          const line = raw.filter(n => n.at < B - .05).map(n => ({ ...n, dur: Math.min(n.dur, B - n.at) }));
          line.forEach(n => leadNotes.push({ at: n.at, dur: n.dur, pitch: n.pitch, voice: 1, orn: n.orn,
            vel: clamp(Math.round(lv.lead + ramp + swell + dyn + (n.at === 0 ? 4 : 0) - (n.orn ? 8 : 0) - (n.dbl ? 10 : 0) + rng.int(-3, 3)), 30, 120),
            tech: NO_ARCO.includes(melody) ? {} : { arco: true }, fixed: !!ext }));
        }
        const melodyLow = leadNotes.length ? Math.min(...leadNotes.map(n => n.pitch)) : Infinity;
        const sectionStart = bar === 0 && ['tutti', 'climax', 'brass'].includes(level);
        const lastBarOfBuild = level === 'build' && bar === section.length - 1 && ['tutti', 'climax'].includes(nextLevel);
        const flip = (si + Math.floor(bar / 4)) % 2 === 1;          // who answers the melody changes every 4 bars
        // 2) every instrument
        active.forEach(id => {
          const state = states.get(id), track = trackOf.get(id);
          const userRole = plan.role[id] && plan.role[id] !== 'auto' ? plan.role[id] : null;
          if (userRole === 'rest') return;
          let role = userRole === 'melody' ? (id === melody ? 'melody' : 'double') : userRole || autoRole(id, { level, melody, character: plan.character, doubler, tex, flip, unison: sp.unison, canonPartner });
          if (role === 'melody' && id !== melody) role = melody ? 'double' : 'harmony';
          if ((role === 'double' || role === 'imitate') && !melody) role = 'harmony';
          const pattern = plan.pattern[id] && plan.pattern[id] !== 'auto' ? plan.pattern[id] : autoPattern(id, role, tex);
          const c = ctxOf(id, { ceiling: role === 'double' || role === 'melody' || role === 'imitate' ? Infinity : Math.max(40, melodyLow - 1) });
          if (id === melody) c.vel -= behind;                         // the soloist's own accompaniment is not pushed back
          let notes = [];
          if (final) notes = finalChord(id, c, H, state, plan, id === plan.lead);
          else if (role === 'melody') {
            notes = leadNotes.map(n => ({ ...n }));
            // piano, harp and guitar accompany their own melody (the left hand, the thumb)
            if (SELF_ACC.includes(id)) notes = notes.concat(colourPart(id, plan.pattern[id] && plan.pattern[id] !== 'auto' ? plan.pattern[id] : autoPattern(id, 'colour', tex),
              { ...c, ceiling: melodyLow - 2, vel: c.vel - 6 }, H, state).filter(n => n.pitch < melodyLow - 1));
          }
          else if (role === 'double') {
            const reg = INST[id].reg.lead || INST[id].reg.acc, mreg = INST[melody].reg.lead || INST[melody].reg.acc;
            const center = (reg[0] + reg[1]) / 2;
            // unison openings and doubling: the octave that sits best in the instrument; strings double the violins in unison
            const shift = sp.unison ? null : familyOf(id) === familyOf(melody) ? 0 : reg[1] > mreg[1] ? 12 : -12;
            notes = leadNotes.filter(n => !n.orn).map(n => {
              let p = shift === null ? n.pitch + Math.round((center - n.pitch) / 12) * 12 : n.pitch + shift;
              while (p > reg[1]) p -= 12; while (p < reg[0]) p += 12;
              return { ...n, pitch: p, voice: 1, vel: n.vel - 8 + behind, tech: tech(id) };
            });
          }
          else if (role === 'imitate') notes = imitatePart(id, prevLead, c, H, state, leadNotes);
          else if (role === 'counter') notes = counterPart(id, c, H, state, leadNotes);
          else if (role === 'ostinato') notes = ostinatoPart(id, pattern, c, H, state);
          else if (role === 'bass') notes = bassPart(id, pattern, c, H, state);
          else if (role === 'accents') notes = harmonyPart(id, ['chorale', 'swell', 'fanfare', 'hits'].includes(pattern) ? pattern : 'hits', c, H, state);
          else if (role === 'colour') notes = colourPart(id, pattern, c, H, state);
          else if (role === 'percussion') notes = id === 'timpani' ? timpaniPart(pattern, c, H, state) : id === 'perc' ? percPart(pattern, c, sectionStart, lastBarOfBuild) : harmonyPart(id, pattern, c, H, state);
          else notes = familyOf(id) === 'keys' || id === 'glock' ? colourPart(id, pattern, c, H, state) : harmonyPart(id, pattern, c, H, state);
          if (sforzando && id !== melody && role !== 'double') notes.forEach(n => { if (n.at === 0) n.vel = (n.vel ?? c.vel) + sforzando; });
          // a chord change inside the bar: every note of a beat or longer (4 ticks) moves onto the new chord
          if (id !== 'perc') {
            const fixed = notes.filter(n => n.fixed);
            notes = E.followHarmony(notes.filter(n => !n.fixed), song, tick, { ...c, beat: Math.min(c.beat, 4), low: c.lo - 24, high: c.hi, length: B }, H).concat(fixed);
          }
          notes = notes.filter(n => n.at < B - .05 && n.dur > .05).map(n => ({ ...n, dur: Math.min(n.dur, B - n.at) }));
          if (!final && role === 'melody' && !ext && (id === 'violin' || id === 'soloviolin'))
            SDAW.melodyFlow?.violin(track, notes, song, tick, B, c);
          const compass = COMPASS[id];
          if (compass) notes.forEach(n => {
            const p0 = n.pitch; while (n.pitch < compass[0]) n.pitch += 12; while (n.pitch > compass[1]) n.pitch -= 12;
            if (n.pitch !== p0) { delete n.string; delete n.fret; }
          });
          notes.forEach(n => { n.voice = n.voice || 2; n.vel = clamp(Math.round(n.vel ?? c.vel), 20, 124); if (!n.tech) n.tech = tech(id); delete n.orn; delete n.fixed; });
          H.assignPart(track, notes, song, section, bar, B);
        });
        prevLead = leadNotes;
      }
    });
    SDAW.fixSongStrings(song);
  };
  /** the last bar: the final chord of every instrument */
  function finalChord(id, c, H, state, plan, isLead) {
    const { B, key, pcs, vel } = c, reg = INST[id].reg, big = plan.ending !== 'soft';
    const v = vel + (big ? 10 : -6);
    if (id === 'perc') return big ? [{ at: 0, dur: B, pitch: CONFIG.perc.crash, vel: v + 6, tech: { pizz: true } }, { at: 0, dur: B, pitch: CONFIG.perc.bassDrum, vel: v, tech: { pizz: true } }] : [];
    if (id === 'timpani') return [{ at: 0, dur: B, pitch: H.nearest(45, [key], 38, 57), vel: v, tech: big ? { arco: true } : { pizz: true } }];
    if (id === 'glock') return [{ at: 0, dur: B, pitch: H.nearest(91, [key], 79, 103), vel: v - 14, tech: { pizz: true } }];
    if (id === 'guitar') return R().guitarPattern('block', c, H).filter(n => n.at === 0).map(n => ({ ...n, dur: B }));
    if (familyOf(id) === 'keys') return R().keyboardPattern('rolled', { ...c, id: id === 'organ' ? 'piano' : id, vel: v }, H, state).map(n => ({ ...n, dur: B - n.at }));
    if (isLead) return [{ at: 0, dur: B, pitch: H.nearest(c.center, [key], (reg.lead || reg.acc)[0], (reg.lead || reg.acc)[1]), vel: v + 6, tech: { arco: true } }];
    if (id === 'bass' || id === 'tuba' || (id === 'bassoon' && !plan.ids.includes('bass'))) {
      const r = reg.bass || reg.acc; return [{ at: 0, dur: B, pitch: H.nearest((r[0] + r[1]) / 2, [key], r[0], r[1]), vel: v, tech: { arco: true } }];
    }
    if (plan.ending === 'fanfare' && familyOf(id) === 'brass') { const out = []; fanfare(id, { ...c, B: B / 2, variant: 2 }, H, state, out); out.push({ at: B / 2, dur: B / 2, pitch: harmonyNote(id, c, H, state), vel: v, tech: { arco: true } }); return out; }
    return [{ at: 0, dur: B, pitch: harmonyNote(id, { ...c, pcs }, H, state), vel: v, tech: { arco: true } }];
  }

  /* ============================================================ PANEL == */
  S.controls = function (parent, sectionColumn, opts, style, sections, row, render) {
    const { el } = SDAW;
    S.prepare(opts, style);
    const c = opts.chamber, plan = S.settings(opts, style);
    const select = (choices, value, set, redraw = true, help) => el('select', { 'data-help': help || null, onchange: e => { set(e.target.value); if (redraw) render(); } },
      choices.map(([v, h]) => el('option', { value: v, selected: v === value ? true : null }, h)));
    const name = id => S.names[id];
    const autoName = S.autoPreset(opts, style);
    if (style.profile.concertVoice) parent.append(row('Vocal part',select([
      ['on',['satb','requiem'].includes(style.profile.concertVoice)?'SATB choir':style.profile.concertVoice==='duet'?'Rock Singer · D26 · two parts':'Rock Singer · D26 · aria'],
      ['off','Orchestra only']],c.concertVoice||'on',v=>{c.concertVoice=v;})));
    /* ---- 1. orchestra ---- */
    parent.append(el('div', { class: 'ag-sub', 'data-help': 'A ready-made orchestra, or switch instruments on and off one by one (Custom). On Auto every idea may use a different orchestra of the character.' }, '1 · Orchestra'));
    parent.append(row('Orchestra', select([['auto', 'Auto (varies) · ' + CONFIG.presets.find(p => p[0] === autoName)[1].toLowerCase()],
      ...CONFIG.presets.map(([id, l]) => [id, l]), ['custom', 'Custom (choose below)']], c.orchestra, v => { c.orchestra = v; S.prepare(opts, style); })));
    CONFIG.groups.forEach(([grp, label]) => {
      const members = CONFIG.instruments.filter(i => i.group === grp);
      parent.append(el('div', { class: 'sy-fam' }, [el('span', { class: 'sy-fam-name' }, label), el('div', { class: 'rm-instruments' }, members.map(i => el('label', { class: 'rm-inst' + (opts.tracks[i.id]?.on ? ' on' : '') }, [
        el('input', { type: 'checkbox', checked: opts.tracks[i.id]?.on ? true : null, onchange: e => {
          c.orchestra = 'custom'; opts.tracks[i.id].on = e.target.checked;
          if (!IDS.some(x => opts.tracks[x]?.on)) opts.tracks[i.id].on = true;
          render();
        } }), i.name])))]));
    });
    parent.append(el('p', { class: 'st-note', style: { marginTop: '4px' } }, plan.ids.length + ' instruments · ' + (plan.soloist ? 'soloist: ' + name(plan.soloist) + ' (the orchestra answers)' : 'main melody: ' + name(plan.lead))));
    /* ---- 2. roles and patterns ---- */
    parent.append(el('div', { class: 'ag-sub', 'data-help': 'What every instrument plays and how. Auto = the orchestration and the patterns change section by section, and every idea is different.' }, '2 · Roles and patterns'));
    plan.ids.forEach(id => {
      const allowed = ['timpani', 'perc'].includes(id) ? ['auto', 'percussion', 'rest'] : id === 'glock' ? ['auto', 'colour', 'double', 'rest'] : S.ROLES.map(x => x[0]).filter(x => x !== 'percussion');
      parent.append(row(name(id), el('div', { class: 'rm-pair' }, [
        select(S.ROLES.filter(([r]) => allowed.includes(r)), c.role[id] || 'auto', v => { c.role[id] = v; }, true, 'What ' + name(id) + ' plays'),
        select(patternList(id), c.pattern[id] || 'auto', v => { c.pattern[id] = v; }, false, 'How ' + name(id) + ' plays')
      ])));
    });
    /* ---- 3. music ---- */
    parent.append(el('div', { class: 'ag-sub' }, '3 · Music'));
    parent.append(row('Emotion', select([['auto', 'Auto (varies) · ' + CONFIG.emotions[plan.emotion].n.toLowerCase()], ...Object.entries(CONFIG.emotions).map(([id, e]) => [id, e.n])],
      c.emotion || 'auto', v => { c.emotion = v; }, true, 'The emotional journey of the piece: how the intensity moves from the first bar to the last')));
    parent.append(row('Lead style', select(S.LEAD_STYLES.map(([v, l]) => [v, v === 'auto' ? 'Auto · ' + (S.LEAD_STYLES.find(([s]) => s === plan.leadStyle)?.[1] || '').toLowerCase() : l]), c.leadStyle, v => { c.leadStyle = v; })));
    parent.append(row('Harmony', select([['auto', 'Auto · ' + S.harmonicFamilies.find(([h]) => h === plan.harmony)[1].toLowerCase()], ...S.harmonicFamilies.filter(([h]) => library()[h])], c.harmony || 'auto', v => { c.harmony = v; })));
    parent.append(row('Meter', select([['auto', 'Auto · ' + plan.meter], ['4/4', '4/4'], ['3/4', '3/4 (minuet / waltz)'], ['6/8', '6/8']], c.meter || 'auto', v => { c.meter = v; })));
    parent.append(row('Ending', select(S.ENDINGS.map(([v, l]) => [v, v === 'auto' ? 'Auto · ' + plan.ending : l]), c.ending, v => { c.ending = v; }, false)));
    /* ---- 4. sections ---- */
    sectionColumn.append(el('div', { class: 'ag-sub', 'data-help': 'Each part of the form: how big the orchestra is and who plays the melody. Auto shows what this idea will do.' }, '4 · Song sections'));
    const melodic = plan.ids.filter(id => !['timpani', 'perc'].includes(id));
    const preview = S.score({ ...plan, sections: {}, melody: {} }, sections, opts.seed);
    sections.forEach((s, si) => {
      const sp = preview[si];
      const levelText = (sp.intro ? S.INTROS[sp.intro] : (S.LEVELS.find(([x]) => x === sp.level)?.[1] || sp.level)).toLowerCase();
      const melText = !sp.main ? 'no melody' : name(sp.main) + (sp.partner ? (sp.treatment === 'doubled' ? ' + ' : sp.treatment === 'canon' ? ' ⟶ canon ' : ' ↔ ') + name(sp.partner) : '');
      sectionColumn.append(row(s.name.replace(/\s*\(.*\)$/, ''), el('div', { class: 'rm-pair' }, [
        select(S.LEVELS.map(([v, l]) => [v, v === 'auto' ? 'Auto · ' + levelText : l]), c.sections[s.name] || 'auto', v => { c.sections[s.name] = v; }, true, 'Orchestration of ' + s.name),
        select([['auto', 'Melody: auto · ' + melText], ['none', 'No melody'], ...melodic.map(id => [id, name(id)])], c.melody[s.name] || 'auto', v => { c.melody[s.name] = v; }, false, 'Who plays the melody in ' + s.name)
      ])));
    });
  };

  /** internals shared with the Christmas engine (christmas.js) */
  S.engine = { INST, IDS, familyOf, random };
  /* ===================================================== REGISTRATION == */
  SDAW.STYLES.Symphonic = S.style;
  S.style.progs = S.progressions();
})(window.SDAW);
