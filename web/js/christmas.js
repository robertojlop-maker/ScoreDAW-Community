/*
 * ScoreDAW — Christmas style (christmas.js)
 * ---------------------------------------------------------------------------
 * The famous public-domain Christmas carols, arranged in endless versions:
 * solo piano, fingerstyle guitar, violins, string quartet, symphony orchestra,
 * film score, baroque, music box, brass, organ… or a band (rock, blues, jazz,
 * pop, country, reggae, bossa nova, funk, metal, salsa, bolero, merengue…).
 *
 * The MELODY and the HARMONY of every carol are fixed data (below), so every
 * version keeps the essence of the original song. What changes from idea to
 * idea (seed) is the arrangement: instruments, key, tempo, form, textures,
 * who plays the melody, how much it is embellished, intros and endings.
 *
 *   • Orchestral / solo arrangements use the Symphonic engine (symphonic.js)
 *     with a fixed melody (the "ext" hooks of SDAW.symphonic.arrange).
 *   • Band arrangements use the band generators (autogen.js) of the genre;
 *     the lead instrument plays the carol, and improvises in the Instrumental.
 *
 * Carol data formats
 *   tok: bars separated by "|", notes "E5:4" (pitch:ticks), "r:4" = rest,
 *        a note without ":ticks" lasts a quarter (4 ticks). Chords per bar:
 *        "C" or "Dm:4 G7:12" (chord:ticks). Pickup notes in `pickup`.
 *   abc: standard ABC notation (verified transcriptions), with header M/L/K;
 *        chords in "quotes". The engine transposes everything to C major /
 *        A minor first, then to the key of the song.
 * Ticks: a quarter note = 4 ticks; a 4/4 bar = 16, a 3/4 or 6/8 bar = 12.
 */
(function (SDAW) {
  'use strict';
  const X = SDAW.christmas = {};
  const pc = n => ((n % 12) + 12) % 12;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const S = () => SDAW.symphonic;
  const R = () => SDAW.romantic.engine;
  const AG = () => SDAW.autogen;
  const random = (seed, purpose) => SDAW.autogen.util.makeRand(SDAW.autogen.util.hash('christmas/' + purpose + '/' + (seed || 1)));

  /* ============================================================ CONFIG == */
  const CONFIG = X.CONFIG = {
    /** the band genres a carol can be played in (their line-ups come from SDAW.STYLES) */
    bandGenres: ['Rock', 'Blues', 'Jazz', 'Pop', 'Ballad', 'Country', 'Reggae', 'Bossa Nova', 'Funk', 'Metal', 'Salsa', 'Latin Rock', 'Bolero', 'Merengue', 'Cumbia'],
    /** orchestral instruments a band arrangement may add (strings pad, glockenspiel bells) */
    bandExtras: ['violin', 'glock'],
    /** the intro is the last phrase of the carol (bars) */
    introBars: 4,
    /** the ending repeats the last phrase of the carol (bars; the last one is the final chord) */
    endingBars: 4,
    /** chance that the band lead plays the last phrase in the intro (else the band alone) */
    bandIntroMelody: 0.5,
    /** forms: S = stanza (every part of the carol), I = instrumental, L = last part again */
    forms: { Short: ['S'], Standard: ['S', 'S'], Extended: ['S', 'I', 'S'] },
    formWeights: [['Short', 0.2], ['Standard', 0.5], ['Extended', 0.3]],
    /** embellishment of the melody when it comes back (first statement always plain) */
    embellish: [['auto', 'Auto (varies)'], ['plain', 'Plain — the melody exactly as written'], ['light', 'Light (graces on the repeats)'], ['rich', 'Rich (turns, runs in the instrumental)']],
    /** keys that sound well per arrangement family */
    keys: {
      guitar: { major: ['C', 'D', 'G', 'A', 'E'], minor: ['A', 'E', 'D', 'B'] },
      piano: { major: ['C', 'F', 'G', 'D', 'Bb', 'Eb', 'A'], minor: ['A', 'D', 'E', 'G', 'C'] },
      orchestra: { major: ['D', 'G', 'C', 'F', 'Bb', 'Eb', 'A'], minor: ['D', 'G', 'A', 'E', 'C'] },
      band: { major: ['C', 'D', 'G', 'A', 'E', 'F'], minor: ['A', 'E', 'D', 'B'] }
    },
    /** major-key emotions (Symphonic journeys) that suit Christmas, per carol mood */
    emotions: { lively: ['joyful', 'character', 'triumph'], gentle: ['serene', 'growing', 'character'], majestic: ['triumph', 'growing', 'joyful'] }
  };

  /**
   * The arrangements. kind 'orch' = Symphonic engine (character = a Symphonic character,
   * ids = the instruments, melody = who plays the tune by default, '' = varies);
   * kind 'band' = a band genre. w = weight on Auto, mood = the carol moods it suits best,
   * meters = allowed carol meters (default all).
   */
  CONFIG.arrangements = [
    { id: 'solopiano', n: 'Solo piano', kind: 'orch', character: 'romantic', ids: ['piano'], melody: 'piano', keys: 'piano', w: 3 },
    { id: 'guitar', n: 'Solo fingerstyle guitar', kind: 'orch', character: 'gentle', ids: ['guitar'], melody: 'guitar', keys: 'guitar', w: 3 },
    { id: 'pianoguitar', n: 'Piano & guitar duo', kind: 'orch', character: 'gentle', ids: ['piano', 'guitar'], melody: '', keys: 'guitar', w: 1.5 },
    { id: 'violinpiano', n: 'Violin & piano', kind: 'orch', character: 'romantic', ids: ['soloviolin', 'piano'], melody: 'soloviolin', keys: 'orchestra', w: 2 },
    { id: 'strings', n: 'Violins (string orchestra)', kind: 'orch', character: 'romantic', ids: ['violin', 'violin2', 'viola', 'cello', 'bass'], melody: 'violin', keys: 'orchestra', w: 2.5 },
    { id: 'quartet', n: 'String quartet', kind: 'orch', character: 'classical', ids: ['violin', 'violin2', 'viola', 'cello'], melody: 'violin', keys: 'orchestra', w: 1.5 },
    { id: 'symphony', n: 'Symphony orchestra', kind: 'orch', character: 'epic', ids: ['flute', 'oboe', 'clarinet', 'bassoon', 'horn', 'trumpet', 'trombone', 'tuba', 'timpani', 'harp', 'violin', 'violin2', 'viola', 'cello', 'bass'], melody: '', keys: 'orchestra', w: 2.5, mood: ['majestic', 'lively'] },
    { id: 'film', n: 'Film score (orchestra, bells & choir-like strings)', kind: 'orch', character: 'epic', ids: ['flute', 'clarinet', 'horn', 'trumpet', 'trombone', 'timpani', 'perc', 'glock', 'harp', 'piano', 'violin', 'violin2', 'viola', 'cello', 'bass'], melody: '', keys: 'orchestra', w: 2 },
    { id: 'baroque', n: 'Baroque (Bach: strings, oboe & organ)', kind: 'orch', character: 'bach', ids: ['oboe', 'bassoon', 'organ', 'violin', 'violin2', 'viola', 'cello', 'bass'], melody: '', keys: 'orchestra', w: 1.2 },
    { id: 'vivaldi', n: 'Vivaldi strings (solo violin)', kind: 'orch', character: 'vivaldi', ids: ['soloviolin', 'violin', 'violin2', 'viola', 'cello', 'bass', 'harp'], melody: 'soloviolin', keys: 'orchestra', w: 1.2, mood: ['lively', 'majestic'] },
    { id: 'mozart', n: 'Classical (Mozart: winds & strings)', kind: 'orch', character: 'mozart', ids: ['flute', 'oboe', 'bassoon', 'horn', 'violin', 'violin2', 'viola', 'cello', 'bass'], melody: '', keys: 'orchestra', w: 1.2 },
    { id: 'waltz', n: 'Viennese waltz', kind: 'orch', character: 'waltz', ids: ['flute', 'clarinet', 'horn', 'trumpet', 'glock', 'harp', 'violin', 'violin2', 'viola', 'cello', 'bass', 'timpani'], melody: '', keys: 'orchestra', w: 2, meters: ['3/4'] },
    { id: 'march', n: 'Christmas march (brass & drums)', kind: 'orch', character: 'march', ids: ['flute', 'clarinet', 'horn', 'trumpet', 'trombone', 'tuba', 'glock', 'perc', 'timpani'], melody: '', keys: 'orchestra', w: 1.2, meters: ['4/4', '6/8'], mood: ['lively', 'majestic'] },
    { id: 'impressionist', n: 'Impressionist (harp, flute & soft strings)', kind: 'orch', character: 'impressionist', ids: ['flute', 'clarinet', 'harp', 'piano', 'violin', 'viola', 'cello'], melody: '', keys: 'orchestra', w: 1, mood: ['gentle'] },
    { id: 'musicbox', n: 'Music box (glockenspiel & harp)', kind: 'orch', character: 'gentle', ids: ['glock', 'harp'], melody: 'glock', keys: 'piano', w: 1.2 },
    { id: 'harpflute', n: 'Harp & flute', kind: 'orch', character: 'gentle', ids: ['flute', 'harp'], melody: 'flute', keys: 'orchestra', w: 1.2, mood: ['gentle'] },
    { id: 'pianoconcerto', n: 'Piano concerto (piano + orchestra)', kind: 'orch', character: 'pianoconcerto', ids: ['piano', 'flute', 'oboe', 'clarinet', 'horn', 'timpani', 'violin', 'violin2', 'viola', 'cello', 'bass'], melody: '', keys: 'piano', w: 1.5 },
    { id: 'guitarconcerto', n: 'Guitar concerto (guitar + strings)', kind: 'orch', character: 'guitarconcerto', ids: ['guitar', 'flute', 'oboe', 'violin', 'violin2', 'viola', 'cello', 'bass'], melody: '', keys: 'guitar', w: 1.2 },
    { id: 'brass', n: 'Brass choir', kind: 'orch', character: 'heroic', ids: ['trumpet', 'horn', 'trombone', 'tuba', 'timpani'], melody: 'trumpet', keys: 'orchestra', w: 1, mood: ['majestic', 'lively'] },
    { id: 'organ', n: 'Church organ', kind: 'orch', character: 'bach', ids: ['organ'], melody: 'organ', keys: 'orchestra', w: 1, mood: ['majestic', 'gentle'] },
    { id: 'medieval', n: 'Medieval consort', kind: 'orch', character: 'medieval', ids: ['flute', 'oboe', 'soloviolin', 'harp', 'perc'], melody: '', keys: 'orchestra', w: 0.6 },
    { id: 'minimalist', n: 'Minimalist (piano & strings pulse)', kind: 'orch', character: 'minimalist', ids: ['piano', 'clarinet', 'violin', 'viola', 'cello'], melody: '', keys: 'piano', w: 0.6 },
    // bands
    { id: 'rock', n: 'Rock band', kind: 'band', genre: 'Rock', keys: 'band', w: 2, mood: ['lively', 'majestic'] },
    { id: 'blues', n: 'Blues band (shuffle)', kind: 'band', genre: 'Blues', keys: 'band', w: 1.5, reharm: 'blues' },
    { id: 'jazz', n: 'Jazz combo (swing)', kind: 'band', genre: 'Jazz', keys: 'piano', w: 2, reharm: 'jazz' },
    { id: 'pop', n: 'Pop Christmas (band + strings + bells)', kind: 'band', genre: 'Pop', keys: 'band', w: 2, extras: ['violin', 'glock'] },
    { id: 'ballad', n: 'Piano ballad (band)', kind: 'band', genre: 'Ballad', keys: 'piano', w: 1.5, mood: ['gentle', 'majestic'] },
    { id: 'country', n: 'Country', kind: 'band', genre: 'Country', keys: 'guitar', w: 1.2, mood: ['lively', 'gentle'] },
    { id: 'reggae', n: 'Reggae', kind: 'band', genre: 'Reggae', keys: 'band', w: 0.8 },
    { id: 'bossa', n: 'Bossa nova', kind: 'band', genre: 'Bossa Nova', keys: 'guitar', w: 1, reharm: 'jazz' },
    { id: 'funk', n: 'Funk', kind: 'band', genre: 'Funk', keys: 'band', w: 0.8, reharm: 'blues', mood: ['lively'] },
    { id: 'metal', n: 'Metal', kind: 'band', genre: 'Metal', keys: 'guitar', w: 0.7, mood: ['lively', 'majestic'] },
    { id: 'salsa', n: 'Salsa navideña', kind: 'band', genre: 'Salsa', keys: 'band', w: 1, mood: ['lively'] },
    { id: 'latinrock', n: 'Latin rock', kind: 'band', genre: 'Latin Rock', keys: 'guitar', w: 0.8 },
    { id: 'bolero', n: 'Bolero', kind: 'band', genre: 'Bolero', keys: 'guitar', w: 0.8, mood: ['gentle'] },
    { id: 'merengue', n: 'Merengue navideño', kind: 'band', genre: 'Merengue', keys: 'band', w: 0.7, mood: ['lively'] },
    { id: 'cumbia', n: 'Cumbia', kind: 'band', genre: 'Cumbia', keys: 'band', w: 0.6, mood: ['lively'] }
  ];
  const ARR = Object.fromEntries(CONFIG.arrangements.map(a => [a.id, a]));

  /* ============================================================ CAROLS == */
  /**
   * Every carol: title, meter, mode (the tonic is C for major, A for minor in tok data; abc
   * carols give their own key in K: and `tonic`), tempo range (quarter-note BPM), mood,
   * parts {id: {name, m/c/pickup | abc}}, stanza = the order of the parts in one verse.
   * Parts without chords get them from the harmonizer (harmonize()).
   */
  X.CAROLS = {
    jingle: {
      title: 'Jingle Bells', origin: 'James Lord Pierpont, 1857', meter: '4/4', mode: 'major', tempo: [100, 152], mood: 'lively',
      stanza: ['A', 'B'],
      parts: {
        A: { name: 'Verse', m: 'G4 E5 D5 C5|G4:12 G4:2 G4:2|G4 E5 D5 C5|A4:16|A4 F5 E5 D5|B4:16|G5 G5 F5 D5|E5:16|G4 E5 D5 C5|G4:16|G4 E5 D5 C5|A4:12 A4:4|A4 F5 E5 D5|G5 G5 G5 G5|A5 G5 F5 D5|C5:16',
          c: 'C|C|C|F|F|G|G7|C|C|C|C|F|F|G|Dm:4 G7:12|C' },
        B: { name: 'Chorus', m: 'E5 E5 E5:8|E5 E5 E5:8|E5 G5 C5:6 D5:2|E5:16|F5 F5 F5:6 F5:2|F5 E5 E5 E5:2 E5:2|E5 D5 D5 E5|D5:8 G5:8|E5 E5 E5:8|E5 E5 E5:8|E5 G5 C5:6 D5:2|E5:16|F5 F5 F5:6 F5:2|F5 E5 E5 E5:2 E5:2|G5 G5 F5 D5|C5:16',
          c: 'C|C|C|C|F|F:4 C:12|D7|G7|C|C|C|C|F|F:4 C:12|G7|C' }
      }
    },
    silent: {
      title: 'Silent Night', origin: 'Franz Xaver Gruber, 1818', meter: '6/8', mode: 'major', tempo: [66, 92], mood: 'gentle',
      stanza: ['A'],
      parts: {
        A: { name: 'Verse', m: 'G4:3 A4:1 G4:2 E4:6|G4:3 A4:1 G4:2 E4:6|D5:4 D5:2 B4:6|C5:4 C5:2 G4:6|A4:4 A4:2 C5:3 B4:1 A4:2|G4:3 A4:1 G4:2 E4:6|A4:4 A4:2 C5:3 B4:1 A4:2|G4:3 A4:1 G4:2 E4:6|D5:4 D5:2 F5:3 D5:1 B4:2|C5:6 E5:6|C5:3 G4:1 E4:2 G4:3 F4:1 D4:2|C4:12',
          c: 'C|C|G7|C|F|C|F|C|G7|C|C:6 G7:6|C' }
      }
    },
    wewish: {
      title: 'We Wish You a Merry Christmas', origin: 'English West Country carol', meter: '3/4', mode: 'major', tempo: [104, 144], mood: 'lively',
      stanza: ['A', 'B'],
      parts: {
        A: { name: 'Verse', pickup: 'G4:4', m: 'C5:4 C5:2 D5:2 C5:2 B4:2|A4 A4 A4|D5:4 D5:2 E5:2 D5:2 C5:2|B4 G4 G4|E5:4 E5:2 F5:2 E5:2 D5:2|C5 A4 G4:2 G4:2|A4 D5 B4|C5:12',
          c: 'C|F|D7|G|E7|Am|F:4 G7:8|C' },
        B: { name: 'Chorus', pickup: 'G4:4', m: 'C5 C5 C5|B4:8 B4:4|C5 B4 A4|G4:8 D5:4|E5 D5 C5|G5:4 G4:4 G4:2 G4:2|A4 D5 B4|C5:12',
          c: 'C|G|Am:4 G:4 F:4|G|C|C|F:4 G7:8|C' }
      }
    },
    deck: {
      title: 'Deck the Halls', origin: 'Welsh melody (Nos Galan), 16th c.', meter: '4/4', mode: 'major', tempo: [96, 144], mood: 'lively',
      stanza: ['A', 'B'],
      parts: {
        A: { name: 'Verse', m: 'G5:6 F5:2 E5:4 D5:4|C5 D5 E5 C5|D5:2 E5:2 F5:2 D5:2 E5:6 D5:2|C5:4 B4:4 C5:8|G5:6 F5:2 E5:4 D5:4|C5 D5 E5 C5|D5:2 E5:2 F5:2 D5:2 E5:6 D5:2|C5:4 B4:4 C5:8',
          c: 'C:12 G:4|C:4 G:4 C:8|G7:8 C:8|F:4 G7:4 C:8|C:12 G:4|C:4 G:4 C:8|G7:8 C:8|F:4 G7:4 C:8' },
        B: { name: 'Chorus', m: 'D5:6 E5:2 F5:4 D5:4|E5:6 F5:2 G5:4 D5:4|E5:2 F#5:2 G5:4 A5:2 B5:2 C6:4|B5:4 A5:4 G5:8|G5:6 F5:2 E5:4 D5:4|C5 D5 E5 C5|A5:2 A5:2 A5:2 A5:2 G5:6 F5:2|E5:4 D5:4 C5:8',
          c: 'G7|C:8 G:8|Em:4 G:4 D:4 Am:4|G:4 D7:4 G:8|C:12 G:4|C:4 G:4 C:8|F:8 C:8|C:4 G7:4 C:8' }
      }
    },
    holynight: {
      title: 'O Holy Night', origin: 'Adolphe Adam, 1847', meter: '4/4', mode: 'major', tempo: [52, 72], mood: 'majestic',
      stanza: ['A', 'B'],
      parts: {
        A: { name: 'Verse', pickup: 'E4:4 E4:3 E4:1', m: 'G4:7 G4:1 A4:3 A4:1 F4:3 A4:1|C5:8 G4:2 r:1 G4:1 E4:3 D4:1|C4:4 E4:3 F4:1 G4:4 F4:3 D4:1|C4:8 E4:4 E4:3 E4:1|G4:7 G4:1 A4:3 A4:1 F4:3 A4:1|C5:8 G4:2 r:1 G4:1 F4:3 E4:1|B4:4 G4:3 A4:1 B4:4 C5:3 B4:1|E4:12 r:3 G4:1|G4:4 A4:4 D4:4 G4:4|A4:3 G4:1 C5:3 E4:1 A4:4 G4:2 r:1 G4:1|G4:4 A4:4 D4:4 G4:4|A4:3 G4:1 C5:3 E4:1 G4:8',
          c: 'C:8 F:8|C|C:8 G7:8|C|C:8 F:8|C|Em:8 B7:8|Em|G:4 D7:8 G:4|D7|G:4 D7:8 G:4|D7:8 G:8' },
        B: { name: 'Chorus', m: 'C5:12 B4:3 A4:1|B4:8 B4:6 r:1 B4:1|D5:11 A4:1 A4:3 A4:1|C5:8 C5:4 r:3 C5:1|E5:8 D5:7 G4:1|C5:12 B4:3 A4:1|G4:11 G4:1 A4:3 G4:1|G4:12 r:3 C5:1|D5:15 G4:1|E5:12 D5:4|C5:8 B4:4 C5:3 D5:1|C5:16',
          c: 'Am|Em|Dm|Am|Am:8 G:8|C|C|G:12 G7:4|G|C:12 G:4|C:8 G7:8|C' }
      }
    },
    carolbells: {
      title: 'Carol of the Bells', origin: 'Mykola Leontovych (Shchedryk), 1914', meter: '3/4', mode: 'minor', tempo: [126, 176], mood: 'lively',
      stanza: ['A', 'B', 'C', 'A'],
      parts: {
        A: { name: 'Verse', m: 'C5:4 B4:2 C5:2 A4:4|C5:4 B4:2 C5:2 A4:4|C5:4 B4:2 C5:2 A4:4|C5:4 B4:2 C5:2 A4:4', c: 'Am|Am/G|Am/F#|Am/F' },
        B: { name: 'Chorus', m: 'E5:4 D5:2 E5:2 C5:4|E5:4 D5:2 E5:2 C5:4|E5:4 D5:2 E5:2 C5:4|E5:4 D5:2 E5:2 C5:4', c: 'Am|Am/G|Am/F#|Am/F' },
        C: { name: 'Bridge', m: 'A5:4 A5:2 A5:2 G5:2 F5:2|E5:4 E5:2 E5:2 D5:2 C5:2|D5:4 D5:2 D5:2 E5:2 D5:2|A4:12', c: 'Dm|Am|Dm|Am' }
      }
    },
    joy: {
      title: 'Joy to the World', origin: 'Antioch (Lowell Mason after Handel), 1839', meter: '4/4', mode: 'major', tempo: [88, 124], mood: 'majestic',
      stanza: ['A', 'B'],
      parts: {
        A: { name: 'Verse', m: 'C6:4 B5:3 A5:1 G5:6 F5:2|E5:4 D5:4 C5:6 G5:2|A5:6 A5:2 B5:6 B5:2|C6:6 C6:2 C6:2 B5:2 A5:2 G5:2', c: 'C|C:4 G7:4 C:8|F:8 G:8|C' },
        B: { name: 'Chorus', m: 'G5:3 F5:1 E5:2 C6:2 C6:2 B5:2 A5:2 G5:2|G5:3 F5:1 E5:2 E5:2 E5:2 E5:2 E5:2 E5:1 F5:1|G5:6 F5:1 E5:1 D5:2 D5:2 D5:2 D5:1 E5:1|F5:6 E5:1 D5:1 C5:2 C6:4 A5:2|G5:3 F5:1 E5:2 F5:2 E5:4 D5:4|C5:16',
          c: 'C|C|C:8 G7:8|G7:8 F:8|C:12 G7:4|C' }
      }
    },
    hark: {
      title: 'Hark! The Herald Angels Sing', origin: 'Felix Mendelssohn, 1840', meter: '4/4', mode: 'major', tempo: [84, 116], mood: 'majestic',
      stanza: ['A', 'B'],
      parts: {
        A: { name: 'Verse', m: 'G4 C5 C5:6 B4:2|C5 E5 E5 D5|G5 G5 G5 F5|E5 D5 E5:8|G4 C5 C5:6 B4:2|C5 E5 E5 D5|G4 D5 D5:6 B4:2|B4 A4 G4:8',
          c: 'C:12 G:4|C:12 G:4|C:8 G7:8|C:4 G:4 C:8|C:12 G:4|C:12 G:4|C:4 G:12|G:4 D:4 G:8' },
        B: { name: 'Chorus', m: 'G5 G5 G5 C5|F5 E5 E5 D5|G5 G5 G5 C5|F5 E5 E5 D5|A5 A5 A5 G5|F5 E5 F5:8|D5 E5 F5:6 G5:2|C5 C5 D5:8|A5 A5 A5 G5|F5 E5 F5:8|D5 E5 F5:6 G5:2|C5 C5 D5:8|C5:16',
          c: 'C|F:4 C:8 G:4|C|F:4 C:8 G:4|F:12 C:4|Dm:4 C:4 Dm:8|G:4 C:4 F:6 C:2|C:8 G:8|F:12 C:4|Dm:4 C:4 Dm:8|G:4 C:4 F:6 C:2|C:8 G:8|C' }
      }
    },
    wenceslas: {
      title: 'Good King Wenceslas', origin: 'Piae Cantiones, 1582', meter: '4/4', mode: 'major', tempo: [92, 132], mood: 'lively',
      stanza: ['A', 'B'],
      parts: {
        A: { name: 'Verse', m: 'C5 C5 C5 D5|C5 C5 G4:8|A4 G4 A4 B4|C5:8 C5:8|C5 C5 C5 D5|C5 C5 G4:8|A4 G4 A4 B4|C5:8 C5:8',
          c: 'C|C|F:4 C:4 F:4 G:4|C|C|C|F:4 C:4 F:4 G:4|C' },
        B: { name: 'Chorus', m: 'G5 F5 E5 D5|E5 D5 C5:8|A4 G4 A4 B4|C5:8 C5:8|G4 G4 A4 B4|C5 C5 D5:8|G5 F5 E5 D5|C5:8 F5:8|C5:16',
          c: 'C:4 G7:4 C:4 G:4|C:4 G:4 C:8|F:4 C:4 F:4 G:4|C|C:8 F:4 G:4|C:8 G:8|C:4 G7:4 Am:4 G:4|C:8 F:8|C' }
      }
    },
    firstnoel: {
      title: 'The First Noel', origin: 'Cornish carol (Sandys, 1833)', meter: '3/4', mode: 'major', tempo: [84, 120], mood: 'gentle', fmt: 'abc', M: '3/4', L: '1/4', K: 'D',
      stanza: ['A', 'A2', 'B'],
      parts: {
        A: { name: 'Verse', abc: 'F/2E/2 | "D"D>E "Bm"F/2G/2 | "A"A2 "A7"B/2c/2 | "D"d "A"c "G"B | "D"A2 "G"B/2c/2 | "D"d "A"c "G"B | "D"A "Em7"B "A7"c | "D"d A "A7"G | "D"F2' },
        A2: { name: 'Verse cont', abc: 'F/2E/2 | "D"D>E "Bm7"F/2G/2 | "A"A2 "A7"B/2c/2 | "D"d "A"c "G"B | "D"A2 "G"B/2c/2 | "D"d "C#dim"c "G"B | "A"A "G"B "A7"c | "D"d A "A7"G | "D"F2' },
        B: { name: 'Refrain', abc: 'F/2E/2 | "D"D>E "Bm"F/2G/2 | "F#m"A2 "Bm"d/2c/2 | "G"B2 B | "D"A3 | "Bm"d "F#m"c "G"B | "D"A "G"B "A7"c | "D"d A "A7"G | "D"F2' }
      }
    },
    whatchild: {
      title: 'What Child Is This (Greensleeves)', origin: 'English tune Greensleeves, 16th c.', meter: '3/4', mode: 'minor', tonic: 'D', tempo: [84, 112], mood: 'gentle', fmt: 'abc', M: '3/4', L: '1/4', K: 'C',
      stanza: ['A', 'B'],
      parts: {
        A: { name: 'Verse', abc: 'D | "Dm"F2 G | "G7"A>B A | "C"G2 E | "Am"C>D E | "Bb"F2 D | D>^C D | "A"E2 ^C | "A"A,2 "Dm"D | "Dm"F2 G | "G7"A>B A | "C"G2 E | "Am"C>D E | "Bb"F>E D | "A7"^C>B, C | "Dm"D3 | D3' },
        B: { name: 'Refrain', abc: '"F"c3 | c>B A | "Em"G2 E | "Am"C>D E | "Dm"F2 D | "Bb"D>^C D | "A"E2 ^C | A,3 | "F"c3 | c>B A | "C"G2 E | "Am"C>D E | "Bb"F>E D | "A7"^C>B, C | "Dm"D3 | D2' }
      }
    },
    itcame: {
      title: 'It Came Upon the Midnight Clear', origin: 'Richard Storrs Willis, 1850', meter: '6/8', mode: 'major', tempo: [84, 116], mood: 'gentle', fmt: 'abc', M: '6/8', L: '1/8', K: 'C',
      stanza: ['A', 'B'],
      parts: {
        A: { name: 'Verse', abc: 'G | "C"e2d "F"dcA | "C"G2A G2G | "F"ABc "D7"cde | "G"d3- d2G | "C"e2d "F"dcA | "C"G2A G2G | "F"A2A "G7"BAG | "C"c3- c2' },
        B: { name: 'Chorus', abc: 'e | "E7"e2E E=F^G | "Am"A2B c2e | "G"dcB "D7"ABA | "G"G3- "G7"G2G | "C"e2d "F"dcA | "C"G2A G2G | "F"A2A "G7"BAG | "C"c3- c2' }
      }
    },
    dingdong: {
      title: 'Ding Dong Merrily on High', origin: 'Thoinot Arbeau (Branle), 1588', meter: '4/4', mode: 'major', tempo: [96, 132], mood: 'lively', fmt: 'abc', M: '4/4', L: '1/4', K: 'Bb',
      stanza: ['A', 'A', 'B'],
      parts: {
        A: { name: 'Verse', abc: '"Bb"B B "Cm"c/B/ A/G/ | "F"F3 F | "Eb"G B "F7"B A | "Bb"B2 B2' },
        B: { name: 'Chorus', abc: '"Bb"f>e d/e/ f/d/ | "Cm"e>d c/d/ e/c/ | "F"d>c "Gm"B/c/ d/B/ | "F"c>B A/B/ c/A/ | "Gm"B>A "Eb"G/A/ B/G/ | "F"A>G F F | "Eb"G B "F7"B A | "Bb"B2 B2' }
      }
    },
    angelsrealms: {
      title: 'Angels from the Realms of Glory', origin: 'Regent Square (Henry Smart), 1867', meter: '4/4', mode: 'major', tempo: [88, 120], mood: 'majestic', fmt: 'abc', M: '4/4', L: '1/4', K: 'G',
      stanza: ['A', 'B', 'B'],
      parts: {
        A: { name: 'Verse', abc: '"G"d B G D | B>A G D | "C"E E "G"D G | "D7"D C "G"B,2 | "G"d B G D | B>A "B7"G F | "Em"G F E F/G/ | "A7"F E "D"D2' },
        B: { name: 'Chorus', abc: '"D7"A>A F D | "G"B>A "C"G E | "Am"c B "Em"A G | "D7"G F "G"G2' }
      }
    },
    jolly: {
      title: 'Jolly Old Saint Nicholas', origin: 'American, 19th c.', meter: '4/4', mode: 'major', tempo: [96, 128], mood: 'lively', fmt: 'abc', M: '2/4', L: '1/8', K: 'Bb', merge: 2,
      stanza: ['A', 'B'],
      parts: {
        A: { name: 'Verse', abc: 'dd dd | cc c2 | BB BB | d4 | GG GG | FF B2 | AB cd | c4' },
        B: { name: 'Chorus', abc: 'dd dd | cc c2 | BB BB | d4 | GG GG | FF B2 | cB cd | B4' }
      }
    },
    wethree: {
      title: 'We Three Kings', origin: 'John Henry Hopkins Jr., 1857', meter: '6/8', mode: 'minor', tonic: 'E', tempo: [72, 100], mood: 'majestic', fmt: 'abc', M: '6/8', L: '1/8', K: 'Em',
      stanza: ['A', 'B'],
      parts: {
        A: { name: 'Verse', abc: '"Em"B2A G2E | "B7"FGF "Em"E3 | "Em"B2A G2E | "B7"FGF "Em"E3 | "Em"G2G "D"A2A | "G"B2B dcB | "Am"ABA "B7"G2F | "Em"E6 | "D7"F3 A3' },
        B: { name: 'Chorus', abc: '"G"G2G G2D | "C"G2E "G"G3 | G2G G2D | "C"G2E "G"G3 | "Em"G2G "D"A2"G"B | "C"c2"G"B "D"A2"G"B | "G"G2G G2D | "C"G2E "G"G3' }
      }
    },
    godrest: {
      title: 'God Rest You Merry, Gentlemen', origin: 'English traditional, 18th c.', meter: '4/4', mode: 'minor', tonic: 'E', tempo: [96, 136], mood: 'lively', fmt: 'abc', M: '4/4', L: '1/4', K: 'Em',
      stanza: ['A', 'B'],
      parts: {
        A: { name: 'Verse', abc: 'E | "Em"E B B A | "Em"G F E D | "Em"E F G A | "B7"B3 E | "Em"E B B A | "Em"G F E D | "Em"E F G A | "B7"B3 B' },
        B: { name: 'Chorus', abc: '"D7"c A B c | "G"d e "B7"B A | "Em"G E "A7"F G | "D7"A2 G A | "G"B2 "C"c B | "D"B A "B7"G F | "Em"E2 "A7"(3GFE | "D7"A2 G A | "G"B c d "Em"e | "A"B A "B7"G F | "Em"E4 | E3' }
      }
    },
    ocome: {
      title: 'O Come, All Ye Faithful', origin: 'Adeste Fideles (John Francis Wade), 1751', meter: '4/4', mode: 'major', tempo: [80, 108], mood: 'majestic', fmt: 'abc', M: '4/4', L: '1/4', K: 'F',
      stanza: ['A', 'B'],
      parts: {
        A: { name: 'Verse', abc: 'F | "F"F2 C F | "C"G2 C2 | "F"A "C"G "F"A "Bb"B | "F"A2 "C"G "F"F | "Dm"F2 "C"E "G"D | "C"E "F"F "C"G "F"A | "C"E2 "G"D>C | "C"C3 z' },
        B: { name: 'Chorus', abc: '"F"c2 "Bb"B "F"A | "Gm"B2 "Dm"A2 | "Gm"G "Dm"A "Bb"F "Gm"G | "C"E>D C "F"F | "F"F "C"E "F"F "C"G | "F"F2 C A | "F"A "C"G "F"A "Bb"B | "F"A2 "C"G "F"A | "Gm"B "Dm"A "Bb"G "F"F | "C"E2 "F"F "Bb"B | "F"A2 "C7"G>F | "F"F3 z' }
      }
    },
    angels: {
      title: 'Angels We Have Heard on High', origin: 'French carol (Les Anges dans nos campagnes)', meter: '4/4', mode: 'major', tempo: [88, 120], mood: 'majestic', fmt: 'abc', M: '4/4', L: '1/4', K: 'G',
      stanza: ['A', 'B'],
      parts: {
        A: { name: 'Verse', abc: 'B B B d | d>c B2 | B A B d | B>A G2 | B B B d | d>c B2 | B A B d | B>A G2' },
        B: { name: 'Chorus', abc: 'd2 e/2d/2c/2B/2 | c2 d/2c/2B/2A/2 | B2 c/2B/2A/2G/2 | A>D D2 | G A B c | B2 A2 | d2 e/2d/2c/2B/2 | c2 d/2c/2B/2A/2 | B2 c/2B/2A/2G/2 | A>D D2 | G A B c | B2 A2 | G4' }
      }
    },
    away: {
      title: 'Away in a Manger (Cradle Song)', origin: 'William J. Kirkpatrick, 1895', meter: '3/4', mode: 'major', tempo: [72, 100], mood: 'gentle', fmt: 'abc', M: '3/4', L: '1/8', K: 'F',
      stanza: ['A'],
      parts: {
        A: { name: 'Verse', abc: 'C2|F2F2GA|F2F2AB|c2c2d2|B4 GA|B2B2c2|A2A2FA|G2D2F2|E4 C2|F2F2GA|F2F2AB|c2c2d2|B4 GA|B2B2c2|A2A2FA|G2D2E2|F4' }
      }
    }
  };

  /* ===================================================== NOTE PARSING == */
  const LETTER = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
  /** "F#5" → MIDI 78 (C4 = 60) */
  const midiOf = s => { const m = /^([A-G])([#b]?)(-?\d)$/.exec(s); if (!m) throw new Error('Bad note ' + s); return LETTER[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (+m[3] + 1) * 12; };
  const rootPc = s => LETTER[s[0]] + (s[1] === '#' ? 1 : s[1] === 'b' ? -1 : 0);
  /** transpose a chord name ("F#m7", "Am/G") by k semitones, spelled with flats or sharps */
  function transposeChord(name, k, flats) {
    const names = flats ? FLAT_NAMES : SHARP_NAMES;
    const [main, bass] = name.split('/');
    const m = /^([A-G][#b]?)(.*)$/.exec(main);
    if (!m) return name;
    let out = names[pc(rootPc(m[1]) + k)] + m[2];
    if (bass) { const b = /^([A-G][#b]?)/.exec(bass); if (b) out += '/' + names[pc(rootPc(b[1]) + k)]; }
    return out;
  }
  /** chord name → pitch classes (via SDAW.parseChord) */
  const chordPcs = name => { const c = SDAW.parseChord(name); return c ? c.intervals.map(i => pc(i + c.root)) : []; };

  /** tok format: one part → { pickup, bars:[{len, notes, chords}] } */
  function parseTok(part, B) {
    const notesOf = str => {
      let at = 0; const out = [];
      str.trim().split(/\s+/).filter(Boolean).forEach(tok => {
        const [p, d] = tok.split(':'), dur = d ? +d : 4;
        if (p !== 'r') out.push({ at, dur, pitch: midiOf(p) });
        at += dur;
      });
      return { notes: out, len: at };
    };
    const mbars = part.m.split('|'), cbars = (part.c || '').split('|');
    const bars = mbars.map((m, i) => {
      const { notes, len } = notesOf(m);
      const chords = [];
      const cs = (cbars[i] || '').trim();
      if (cs) {
        const toks = cs.split(/\s+/);
        let at = 0;
        toks.forEach(t => {
          const [n, d] = t.split(':');
          chords.push({ at, name: n });
          at += d ? +d : B / toks.length;
        });
      }
      return { len, notes, chords };
    });
    const pickup = part.pickup ? notesOf(part.pickup) : null;
    return { pickup: pickup ? { len: pickup.len, notes: pickup.notes, chords: [] } : null, bars };
  }

  /* ---------------------------------------------------- ABC notation -- */
  const KEY_ACC = (() => {
    // number of sharps (+) / flats (−) of every key signature
    const major = { C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, 'F#': 6, F: -1, Bb: -2, Eb: -3, Ab: -4, Db: -5 };
    const out = {};
    Object.entries(major).forEach(([k, n]) => {
      out[k] = n;
      out[SHARP_NAMES[pc(rootPc(k) + 9)] + 'm'] = n;   // relative minor
      out[FLAT_NAMES[pc(rootPc(k) + 9)] + 'm'] = n;
    });
    return out;
  })();
  function signature(key) {
    const n = KEY_ACC[key.replace(/\s.*$/, '')] ?? 0, acc = {};
    'FCGDAEB'.slice(0, Math.max(0, n)).split('').forEach(l => { acc[l] = 1; });
    'BEADGCF'.slice(0, Math.max(0, -n)).split('').forEach(l => { acc[l] = -1; });
    return acc;
  }
  /**
   * A small ABC reader: notes, rests, lengths (2, /2, 3/2, /), broken rhythm (> <), ties,
   * triplets (3, accidentals (bar-scoped), octave marks, chord symbols, inline [K:].
   * Returns bars in ticks (L:1/8 → an eighth = 2 ticks).
   */
  function parseAbc(src, header) {
    const [ln, ld] = header.L.split('/').map(Number);
    const unit = 16 * ln / ld;                 // ticks of the unit note (a whole note = 16)
    let sig = signature(header.K);
    const bars = [];
    let bar = { items: [], chords: [], pos: 0 }, barAcc = {};
    let broken = 1, tuplet = null, lastNote = null, tie = false;
    const endBar = () => {
      if (bar.items.length || bar.chords.length || bar.pos > 0) bars.push(bar);
      bar = { items: [], chords: [], pos: 0 }; barAcc = {}; lastNote = null;
    };
    let i = 0;
    while (i < src.length) {
      const ch = src[i];
      if (ch === ' ' || ch === '\n' || ch === '\t' || ch === ')') { i++; continue; }
      if (ch === '|' || ch === ':' || (ch === '[' && src[i + 1] === '|')) {
        while (i < src.length && /[|:\][]/.test(src[i]) && !(src[i] === '[' && src[i + 1] === 'K')) i++;
        endBar(); continue;
      }
      if (ch === '[' && src[i + 1] === 'K') { const j = src.indexOf(']', i); sig = signature(src.slice(i + 3, j).trim()); i = j + 1; continue; }
      if (ch === '"') { const j = src.indexOf('"', i + 1); const name = src.slice(i + 1, j); if (/^[A-G]/.test(name)) bar.chords.push({ at: bar.pos, name }); i = j + 1; continue; }
      if (ch === '(') {
        if (/\d/.test(src[i + 1])) { tuplet = { n: +src[i + 1], left: +src[i + 1] }; i += 2; } else i++;
        continue;
      }
      if (ch === '-') { tie = true; i++; continue; }
      if (ch === '>' || ch === '<') {
        if (lastNote) { const f = ch === '>' ? 1.5 : 0.5; lastNote.dur *= f; bar.pos += lastNote.dur / f * (f - 1); broken = ch === '>' ? 0.5 : 1.5; }
        i++; continue;
      }
      if ('H~.Tuv'.includes(ch)) { i++; continue; }
      if (ch === '!') { i = src.indexOf('!', i + 1) + 1; continue; }
      // a note or a rest
      let acc = null;
      while (src[i] === '^' || src[i] === '_' || src[i] === '=') { acc = (acc || 0) + (src[i] === '^' ? 1 : src[i] === '_' ? -1 : 0); if (src[i] === '=') acc = 0; i++; }
      const L = src[i];
      if (!/[A-Ga-gzx]/.test(L)) { i++; continue; }
      i++;
      let octave = 0;
      while (src[i] === ',' || src[i] === "'") { octave += src[i] === "'" ? 1 : -1; i++; }
      let num = '', den = 1;
      while (/\d/.test(src[i])) num += src[i++];
      let mult = num ? +num : 1;
      if (src[i] === '/') {
        let slashes = 0; while (src[i] === '/') { slashes++; i++; }
        let d = ''; while (/\d/.test(src[i])) d += src[i++];
        den = d ? +d : Math.pow(2, slashes);
      }
      let dur = mult / den * unit * broken;
      broken = 1;
      if (tuplet) { dur = dur * (tuplet.n === 3 ? 2 : tuplet.n === 2 ? 3 : tuplet.n - 1) / tuplet.n; if (--tuplet.left <= 0) tuplet = null; }
      if (L === 'z' || L === 'x') { bar.pos += dur; lastNote = { dur, rest: true }; tie = false; continue; }
      const upper = L.toUpperCase();
      const base = LETTER[upper] + (L === upper ? 60 : 72) + octave * 12;
      const key = upper + octave + (L === upper ? 'u' : 'l');
      if (acc !== null) barAcc[key] = acc;
      const alter = barAcc[key] !== undefined ? barAcc[key] : (sig[upper] || 0);
      const pitch = base + alter;
      if (tie && lastNote && !lastNote.rest && lastNote.pitch === pitch) { lastNote.dur += dur; bar.pos += dur; tie = false; continue; }
      tie = false;
      const note = { at: bar.pos, dur, pitch };
      bar.items.push(note); bar.pos += dur; lastNote = note;
    }
    endBar();
    // round onsets to whole ticks (triplets), durations to the next onset
    return bars.map(b => {
      const notes = b.items.map(n => ({ at: Math.round(n.at), end: Math.round(n.at + n.dur), pitch: n.pitch }))
        .map(n => ({ at: n.at, dur: Math.max(1, n.end - n.at), pitch: n.pitch }));
      return { len: Math.round(b.pos), notes, chords: b.chords.map(c => ({ at: Math.round(c.at), name: c.name })) };
    });
  }
  /** an abc part → { pickup, bars } (the first bar is a pickup when it is shorter than a bar) */
  function parseAbcPart(carol, part, B) {
    let bars = parseAbc(part.abc, carol);
    // 2/4 bars merged into 4/4 (Jolly Old Saint Nicholas)
    if (carol.merge) {
      const merged = [];
      for (let k = 0; k < bars.length; k += carol.merge) {
        const group = bars.slice(k, k + carol.merge);
        let off = 0; const m = { len: 0, notes: [], chords: [] };
        group.forEach(g => { g.notes.forEach(n => m.notes.push({ ...n, at: n.at + off })); g.chords.forEach(c => m.chords.push({ ...c, at: c.at + off })); off += g.len; });
        m.len = off; merged.push(m);
      }
      bars = merged;
    }
    let pickup = null;
    if (bars.length > 1 && bars[0].len < B) pickup = bars.shift();
    return { pickup, bars };
  }

  /* ======================================================== HARMONIZER == */
  /**
   * Chords for a part written without them: the diatonic chord (I IV V V7 vi ii, minor:
   * i iv V V7 VI III VII) that best covers the melody of every half bar (4/4) or bar (3/4, 6/8),
   * weighted by duration and the strong beat, favouring I-IV-V and few changes; the last bar is I.
   */
  function harmonize(bars, mode, B) {
    const C = mode === 'minor' ? ['Am', 'Dm', 'E', 'E7', 'F', 'C', 'G'] : ['C', 'F', 'G', 'G7', 'Am', 'Dm', 'Em'];
    const bonus = mode === 'minor' ? { Am: .5, Dm: .25, E: .3, E7: .2, F: .1, C: 0, G: -.1 } : { C: .5, F: .3, G: .3, G7: .2, Am: 0, Dm: -.05, Em: -.3 };
    const seg = B === 16 ? 8 : B;
    let prev = null;
    bars.forEach((bar, bi) => {
      if (bar.chords.length) { prev = bar.chords[bar.chords.length - 1].name; return; }
      for (let s = 0; s < B; s += seg) {
        const lastSeg = bi === bars.length - 1;
        let best = prev || C[0], bestScore = -Infinity;
        const ns = bar.notes.filter(n => n.at < s + seg && n.at + n.dur > s);
        if (!ns.length && prev) { if (s === 0) bar.chords.push({ at: 0, name: prev }); continue; }
        C.forEach(name => {
          const pcs = chordPcs(name);
          let sc = bonus[name] + (name === prev ? .35 : 0);
          ns.forEach(n => {
            const o = Math.min(n.at + n.dur, s + seg) - Math.max(n.at, s);
            const w = o * (n.at === s ? 2 : n.at % 4 === 0 ? 1.3 : 1) / 4;
            if (pcs.includes(pc(n.pitch))) sc += w;
            else sc -= w * (pcs.some(p => Math.abs(((p - pc(n.pitch) + 18) % 12) - 6) === 5) ? 1.3 : .7);
          });
          if (lastSeg) sc += name === C[0] ? 3 : -3;
          if (name.endsWith('7') && !ns.some(n => pc(n.pitch) === (mode === 'minor' ? 2 : 5))) sc -= .25;
          if (sc > bestScore) { bestScore = sc; best = name; }
        });
        if (best !== prev || s === 0) bar.chords.push({ at: s, name: best });
        prev = best;
      }
    });
  }

  /* ======================================================== CAROL DATA == */
  const cache = new Map();
  /** a carol in C major / A minor: { B, meter, parts: {id: {name, pickup, bars}} } */
  X.carol = function (id) {
    if (cache.has(id)) return cache.get(id);
    const c = X.CAROLS[id];
    const meter = c.meter, B = meter === '4/4' ? 16 : 12;
    // abc carols are moved to C major / A minor (the tok carols already are)
    const tonic = c.fmt === 'abc' ? rootPc(c.tonic || c.K.replace(/m$/, '')) : (c.mode === 'minor' ? 9 : 0);
    let shift = pc((c.mode === 'minor' ? 9 : 0) - tonic); if (shift > 6) shift -= 12;
    const parts = {};
    Object.entries(c.parts).forEach(([pid, p]) => {
      const raw = c.fmt === 'abc' ? parseAbcPart(c, p, B) : parseTok(p, B);
      const move = b => b && { len: b.len, notes: b.notes.map(n => ({ ...n, pitch: n.pitch + shift })), chords: b.chords.map(ch => ({ ...ch, name: transposeChord(ch.name, shift, false) })) };
      const data = { name: p.name, pickup: move(raw.pickup), bars: raw.bars.map(move) };
      if (!data.bars.some(b => b.chords.length)) harmonize(data.bars, c.mode, B);
      parts[pid] = data;
    });
    const out = { id, meta: c, B, meter, parts };
    cache.set(id, out);
    return out;
  };
  /** problems of a carol's data (used by the tests): bars that do not add up */
  X.validate = function (id) {
    const k = X.carol(id), errs = [];
    Object.entries(k.parts).forEach(([pid, p]) => p.bars.forEach((b, i) => {
      const last = i === p.bars.length - 1;
      const short = last && b.len < k.B && (p.pickup || Object.values(k.parts).some(q => q.pickup));
      if (b.len !== k.B && !short) errs.push(id + ' ' + pid + ' bar ' + (i + 1) + ': ' + b.len + ' ticks');
      b.notes.forEach(n => { if (n.at + n.dur > k.B + .01) errs.push(id + ' ' + pid + ' bar ' + (i + 1) + ' note past the bar'); });
    }));
    return errs;
  };

  /* ============================================================ FORMS == */
  /** the sections of a form: [{name, kind, part, length}] */
  X.formOf = function (id, formName) {
    const k = X.carol(id), stanza = k.meta.stanza;
    const plan = CONFIG.forms[formName] || CONFIG.forms.Standard;
    const lenOf = pid => k.parts[pid].bars.length;
    const out = [{ name: 'Intro', kind: 'intro', length: CONFIG.introBars }];
    let stanzaNo = 0, instrNo = 0;
    plan.forEach(step => {
      if (step === 'S') {
        stanzaNo++;
        const seen = {};
        stanza.forEach(pid => {
          const base = k.parts[pid].name;
          let name = base + (stanzaNo > 1 ? ' ' + stanzaNo : '');
          if (seen[name]) name += ' again';
          seen[name] = true;
          out.push({ name, kind: 'part', part: pid, length: lenOf(pid), stanza: stanzaNo });
        });
      } else if (step === 'I') {
        // the instrumental: the first part of the carol (or the whole stanza when it is short)
        const total = stanza.reduce((a, pid) => a + lenOf(pid), 0);
        const parts = total <= 16 ? [...new Set(stanza)] : [stanza[0]];
        parts.forEach(pid => { instrNo++; out.push({ name: 'Instrumental' + (instrNo > 1 ? ' ' + instrNo : ''), kind: 'instr', part: pid, length: lenOf(pid), stanza: 99 }); });
      }
    });
    out.push({ name: 'Ending', kind: 'ending', length: CONFIG.endingBars });
    return out;
  };
  X.structuresOf = id => Object.fromEntries(Object.keys(CONFIG.forms).map(f => [f, X.formOf(id, f).map(s => s.name + ':' + s.length).join(' ')]));
  const formNameOf = (opts, style) => {
    const id = carolIdOf(opts, style), st = X.structuresOf(id);
    return Object.keys(st).find(f => f === opts.structure) || 'Standard';
  };

  /* ========================================================= TIMELINE == */
  /**
   * The whole song, bar by bar, in C major / A minor and in the carol's meter:
   * bars[i] = { notes, chords, tag } — notes = the melody (pickups of the next section already
   * placed at the end of the bar), tag = the last phrase of the carol in the intro (played only
   * when the intro has a melody instrument).
   */
  function timeline(id, formName) {
    const k = X.carol(id), B = k.B, form = X.formOf(id, formName);
    const bars = [];
    const lastPart = k.parts[k.meta.stanza[k.meta.stanza.length - 1]];
    const tail = lastPart.bars.slice(-CONFIG.endingBars);
    let start = 0, carry = null;
    form.forEach((sec, si) => {
      sec.start = start;
      for (let b = 0; b < sec.length; b++) {
        let src;
        if (sec.kind === 'intro' || sec.kind === 'ending') src = tail[tail.length - sec.length + b] || tail[tail.length - 1];
        else src = k.parts[sec.part].bars[b];
        const bar = { notes: sec.kind === 'intro' ? [] : src.notes.map(n => ({ ...n })), tag: sec.kind === 'intro' ? src.notes.map(n => ({ ...n })) : null,
          chords: src.chords.map(c => ({ ...c })), section: si, stanza: sec.stanza || 0, kind: sec.kind };
        if (!bar.chords.length || bar.chords[0].at > 0) bar.chords.unshift({ at: 0, name: carry || (k.meta.mode === 'minor' ? 'Am' : 'C') });
        carry = bar.chords[bar.chords.length - 1].name;
        bars.push(bar);
      }
      start += sec.length;
      // the pickup of the next section goes at the end of this section's last bar
      const next = form[si + 1];
      const pick = next && next.part && k.parts[next.part].pickup;
      if (pick) {
        const last = bars[bars.length - 1], from = B - pick.len;
        [last.notes, last.tag].forEach(list => {
          if (!list) return;
          for (let j = list.length - 1; j >= 0; j--) { const n = list[j]; if (n.at >= from) list.splice(j, 1); else if (n.at + n.dur > from) n.dur = from - n.at; }
          pick.notes.forEach(n => list.push({ ...n, at: n.at + from, pickup: true }));
        });
      }
    });
    return { id, B, meter: k.meter, mode: k.meta.mode, form, bars };
  }
  /** 3/4 and 6/8 bars into 4/4 bars (for the band genres) */
  function to44(T) {
    if (T.B === 16) return T;
    const map = T.meter === '3/4' ? t => (t <= 4 ? t * 2 : t + 4) : t => Math.round(t * 4 / 3);
    const conv = list => list && list.map(n => { const a = map(n.at), e = map(n.at + n.dur); return { ...n, at: a, dur: Math.max(1, e - a) }; });
    return { ...T, B: 16, meter: '4/4', bars: T.bars.map(b => ({ ...b, notes: conv(b.notes), tag: conv(b.tag), chords: b.chords.map(c => ({ ...c, at: map(c.at) })) })) };
  }
  /**
   * The band generators follow at most two chords per bar (beats 1 and 3): a carol that changes
   * chord on beat 2 or 4 keeps, in each half bar, the chord that fits the melody of that half best.
   */
  function coarsen(T) {
    T.bars.forEach(b => {
      const spans = b.chords.map((c, i) => ({ name: c.name, at: c.at, end: b.chords[i + 1]?.at ?? T.B }));
      const out = [];
      [0, T.B / 2].forEach(h => {
        const e = h + T.B / 2;
        const cands = spans.filter(c => c.at < e && c.end > h);
        let best = cands[0], bestScore = -Infinity;
        cands.forEach(c => {
          const pcs = chordPcs(c.name);
          let sc = (Math.min(c.end, e) - Math.max(c.at, h)) * 0.08 + (c.at <= h ? 0.2 : 0);
          b.notes.forEach(n => {
            const o = Math.min(n.at + n.dur, e) - Math.max(n.at, h);
            if (o > 0) sc += (pcs.includes(pc(n.pitch)) ? 1 : -1) * o * (n.at % 4 === 0 ? 1.5 : 1);
          });
          if (sc > bestScore) { bestScore = sc; best = c; }
        });
        if (best && (!out.length || out[out.length - 1].name !== best.name)) out.push({ at: h, name: best.name });
      });
      b.chords = out;
    });
  }
  /** jazz / blues colours on the carol's chords (only where the melody allows them) */
  function reharm(T, kind) {
    const tonic = T.mode === 'minor' ? 9 : 0;
    T.bars.forEach(b => b.chords.forEach((c, ci) => {
      if (c.name.includes('/')) return;
      const ch = SDAW.parseChord(c.name); if (!ch) return;
      const end = b.chords[ci + 1]?.at ?? T.B;
      const mel = b.notes.filter(n => n.at < end && n.at + n.dur > c.at).map(n => pc(n.pitch - ch.root));
      const root = c.name.match(/^[A-G][#b]?/)[0];
      if (kind === 'jazz') {
        if (ch.type === '') c.name = pc(ch.root - tonic) === 7 ? root + '7' : mel.includes(0) || mel.includes(1) ? root + '6' : root + 'maj7';
        else if (ch.type === 'm' && !mel.includes(11)) c.name = root + 'm7';
      } else if (kind === 'blues') {
        const deg = pc(ch.root - tonic);
        if (ch.type === '' && [0, 5, 7].includes(deg) && !mel.includes(11)) c.name = root + '7';
      }
    }));
  }
  /** the timeline in the key of the song (k semitones from C / A) */
  function transpose(T, k, flats) {
    return { ...T, k, bars: T.bars.map(b => ({ ...b, notes: b.notes.map(n => ({ ...n, pitch: n.pitch + k })), tag: b.tag && b.tag.map(n => ({ ...n, pitch: n.pitch + k })),
      chords: b.chords.map(c => ({ ...c, name: transposeChord(c.name, k, flats) })) })) };
  }
  /** the octave shift that puts a melody inside [lo, hi] (as centred as possible) */
  function octaveFit(notes, lo, hi) {
    if (!notes.length) return 0;
    const ps = notes.map(n => n.pitch), mn = Math.min(...ps), mx = Math.max(...ps);
    let best = 0, score = Infinity;
    for (let o = -48; o <= 48; o += 12) {
      const out = Math.max(0, lo - (mn + o)) + Math.max(0, (mx + o) - hi);
      const centre = Math.abs((mn + mx) / 2 + o - (lo + hi) / 2) / 24;
      if (out * 2 + centre < score) { score = out * 2 + centre; best = o; }
    }
    return best;
  }

  /* =========================================================== CHOICES == */
  const carolIdOf = (opts, style) => style?.profile?.carol || (style?.type && X.CAROLS[style.type] ? style.type : 'jingle');
  const fits = (arr, carol, meterless) => {
    const c = X.CAROLS[carol];
    if (arr.meters && !meterless && !arr.meters.includes(c.meter)) return false;
    if (arr.kind === 'band') {
      const g = SDAW.STYLES[arr.genre]; if (!g) return false;
      const [lo, hi] = g.tempo;
      return lo <= c.tempo[1] * 1.35 && hi >= c.tempo[0] * 0.75;
    }
    return true;
  };
  /** the arrangements a carol can have */
  X.arrangementsFor = carol => CONFIG.arrangements.filter(a => fits(a, carol));
  /** the arrangement of the song (the panel's choice, or one drawn by the idea) */
  X.arrangementOf = function (opts, style) {
    const carol = carolIdOf(opts, style), chosen = opts.xmas?.arrangement;
    if (chosen && chosen !== 'auto' && ARR[chosen]) return ARR[chosen];
    const mood = X.CAROLS[carol].mood;
    const list = X.arrangementsFor(carol).map(a => [a.id, a.w * (a.mood ? (a.mood.includes(mood) ? 1.4 : 0.55) : 1)]);
    return ARR[random(opts.seed, 'arrangement/' + carol).weighted(list)];
  };
  const prefixOf = genre => genre.toLowerCase().replace(/[^a-z]/g, '') + '_';
  /** the instruments (style track ids) of an arrangement */
  function ensembleOf(arr) {
    if (arr.kind === 'orch') return arr.ids.slice();
    const g = SDAW.STYLES[arr.genre], pre = prefixOf(arr.genre);
    return g.tracks.filter(t => t.on !== false).map(t => pre + t.id).concat(arr.extras || []);
  }
  /** every instrument the panel offers for an arrangement */
  function poolOf(arr) {
    const ORCH = S().engine.IDS;
    if (arr.kind === 'orch') return ORCH.slice();
    const pre = prefixOf(arr.genre);
    return SDAW.STYLES[arr.genre].tracks.map(t => pre + t.id).concat(CONFIG.bandExtras);
  }
  const embellishOf = (opts, arr) => {
    const e = opts.xmas?.embellish;
    if (e && e !== 'auto') return e;
    return random(opts.seed, 'embellish/' + arr.id).weighted([['plain', .25], ['light', .45], ['rich', .3]]);
  };

  /* ============================================================ HOOKS == */
  const DEFAULTS = () => ({ arrangement: 'auto', custom: false, melodyBy: 'auto', embellish: 'auto' });
  X.isActive = (opts, style) => !!style?.profile?.christmas;
  /** a new idea: key, tempo and form for the carol and the arrangement the idea picks */
  X.varyDefaults = function (o, style) {
    if (!X.isActive(o, style)) return o;
    const carol = carolIdOf(o, style), c = X.CAROLS[carol];
    o.xmas = Object.assign(DEFAULTS(), o.xmas || {});
    const arr = X.arrangementOf(o, style);
    const rng = random(o.seed, 'defaults/' + carol + '/' + arr.id);
    o.mode = c.mode;
    o.key = SDAW.noteIndex(rng.pick(CONFIG.keys[arr.keys || 'orchestra'][c.mode]));
    let [lo, hi] = c.tempo;
    if (arr.kind === 'band') { const g = SDAW.STYLES[arr.genre].tempo; lo = Math.max(lo, g[0]); hi = Math.min(hi, g[1]); if (lo > hi) lo = hi = clamp((c.tempo[0] + c.tempo[1]) / 2, g[0], g[1]); }
    o.tempo = Math.round((lo + ((rng.next() + rng.next()) / 2) * (hi - lo)) / 2) * 2;
    o.structure = rng.weighted(CONFIG.formWeights);
    return o;
  };
  X.meterOf = function (opts, style) {
    const arr = X.arrangementOf(opts, style), c = X.CAROLS[carolIdOf(opts, style)];
    return arr.kind === 'band' ? '4/4' : c.meter;
  };
  X.prepare = function (opts, style, initial = false) {
    if (!X.isActive(opts, style)) return opts;
    const x = opts.xmas = Object.assign(DEFAULTS(), opts.xmas || {});
    style.tracks.forEach(t => { opts.tracks[t.id] ??= { on: false, inst: t.inst, play: t.play || null, fx: t.fx || 'Hall' }; });
    const arr = X.arrangementOf(opts, style);
    const pool = poolOf(arr);
    if (!x.custom) {
      const ids = ensembleOf(arr);
      Object.keys(opts.tracks).forEach(id => { opts.tracks[id].on = ids.includes(id); });
    } else {
      Object.keys(opts.tracks).forEach(id => { if (!pool.includes(id)) opts.tracks[id].on = false; });
      if (!pool.some(id => opts.tracks[id]?.on)) ensembleOf(arr).forEach(id => { if (opts.tracks[id]) opts.tracks[id].on = true; });
    }
    if (arr.kind === 'band') { const g = SDAW.STYLES[arr.genre].tempo; opts.tempo = clamp(opts.tempo || g[2], g[0], g[1]); }
    opts.mode = X.CAROLS[carolIdOf(opts, style)].mode;
    if (initial) { opts.complexity = .6; opts.density = .6; }
    return opts;
  };
  /** createSong builds a placeholder harmony from these (arrange() writes the carol's own chords) */
  X.chooseHarmony = function (style, mode) {
    const t = mode === 'minor' ? 'i' : 'I';
    return { intro: t, verse: t, pre: t, chorus: t, bridge: t, solo: t, outro: t };
  };
  X.harmonicFamily = () => 'carol';

  /** the settings the rest of the program reads (app.js: the lead track) */
  X.settings = function (opts, style) {
    const arr = X.arrangementOf(opts, style), carol = carolIdOf(opts, style);
    const on = id => opts.tracks?.[id]?.on;
    let lead;
    if (arr.kind === 'orch') {
      const pick = opts.xmas?.melodyBy;
      lead = pick && pick !== 'auto' && on(pick) ? pick : arr.melody && on(arr.melody) ? arr.melody : S().settings(orchOpts(opts, arr, carol), fakeStyle(arr)).lead;
    } else lead = bandLead(opts, arr)?.id;
    return { lead, arrangement: arr, carol, embellish: embellishOf(opts, arr), meter: X.meterOf(opts, style) };
  };

  /* ===================================================== ORCHESTRAL == */
  const fakeStyle = arr => ({ profile: { symphonic: true, character: arr.character }, tracks: S().style.tracks });
  /** the options the Symphonic engine is run with */
  function orchOpts(opts, arr, carol) {
    const c = X.CAROLS[carol];
    const emotion = random(opts.seed, 'emotion/' + carol + '/' + arr.id).pick(CONFIG.emotions[c.mood] || CONFIG.emotions.gentle);
    const tracks = {};
    S().engine.IDS.forEach(id => { tracks[id] = { ...(opts.tracks[id] || { inst: S().CONFIG.instruments.find(i => i.id === id).inst }), on: !!opts.tracks[id]?.on }; });
    return Object.assign({}, opts, { tracks, chamber: { orchestra: 'custom', role: {}, pattern: {}, sections: {}, melody: {}, leadStyle: 'auto', harmony: 'auto', meter: X.meterOf(opts, { profile: { christmas: true, carol } }), ending: 'auto', emotion } });
  }
  function arrangeOrch(song, opts, sections, H, arr, T, carol) {
    const o2 = orchOpts(opts, arr, carol), style2 = fakeStyle(arr);
    const plan0 = S().settings(o2, style2);
    const pick = opts.xmas?.melodyBy;
    const melodyBy = pick && pick !== 'auto' && plan0.ids.includes(pick) ? pick : arr.melody && plan0.ids.includes(arr.melody) ? arr.melody : null;
    const embellish = embellishOf(opts, arr);
    const fit = new Map();
    let theScore = null;
    const ext = {
      score(score, plan) {
        score.forEach((sp, si) => {
          const kind = T.form[si]?.kind;
          if (sp.treatment === 'canon') { sp.treatment = 'solo'; sp.partner = null; }
          if (kind === 'intro') { if (melodyBy && sp.main) sp.main = melodyBy; return; }
          sp.silentUntil = 0;
          if (melodyBy) { sp.main = melodyBy; sp.treatment = 'solo'; sp.partner = null; }
          else if (!sp.main) sp.main = plan.lead;
        });
        theScore = score;
        return score;
      },
      melodist(si, bar, score, plan) {
        const b = T.bars[sections[si].start + bar];
        return b && b.notes.length ? (melodyBy || score[si + 1]?.main || plan.lead) : null;
      },
      melody(si, bar, id, c, rng, Hx) {
        const abs = sections[si].start + bar, b = T.bars[abs];
        if (!b) return [];
        const sp = theScore?.[si];
        const useTag = b.kind === 'intro' && sp && sp.main;
        let notes = (useTag ? b.tag : b.notes) || [];
        if (b.kind === 'intro' && !useTag) notes = notes.filter(n => n.pickup);
        // one octave for the whole section and instrument (the tune keeps its shape)
        const keyF = si + '/' + id + '/' + (useTag ? 't' : 'n');
        if (!fit.has(keyF)) {
          const all = []; for (let j = 0; j < sections[si].length; j++) { const bb = T.bars[sections[si].start + j]; all.push(...((useTag ? bb.tag : bb.notes) || [])); }
          fit.set(keyF, octaveFit(all.length ? all : notes, c.lo, c.hi));
        }
        const o = fit.get(keyF);
        notes = notes.map(n => ({ at: n.at, dur: n.dur, pitch: n.pitch + o }));
        // the first statement is plain; the repeats and the instrumental may be embellished
        const later = b.stanza > 1 || b.kind === 'instr' || b.kind === 'ending';
        const style = embellish === 'plain' || !later ? 'simple' : embellish === 'light' ? 'lyrical' : b.kind === 'instr' ? (id === plan0.soloist || ['piano', 'guitar', 'soloviolin', 'flute'].includes(id) ? 'virtuoso' : 'expressive') : 'expressive';
        if (style !== 'simple') notes = R().ornament(notes, { ...c, style }, Hx, rng);
        return notes;
      }
    };
    S().arrange(song, o2, style2, sections, H, ext);
  }

  /* ============================================================= BAND == */
  function bandLead(opts, arr) {
    const g = SDAW.STYLES[arr.genre], pre = prefixOf(arr.genre);
    const on = id => opts.tracks?.[id]?.on;
    const pick = opts.xmas?.melodyBy;
    if (pick && pick !== 'auto' && on(pick)) return { id: pick };
    const specs = g.tracks.map(t => ({ ...t, id: pre + t.id }));
    return specs.find(t => t.lead && on(t.id)) || specs.find(t => ['melody', 'horns', 'counter'].includes(t.role) && on(t.id))
      || CONFIG.bandExtras.filter(on).map(id => ({ id }))[0] || specs.find(t => ['harmony', 'arp', 'strum'].includes(t.role) && on(t.id)) || null;
  }
  function arrangeBand(song, opts, sections, H, arr, T) {
    const G = SDAW.STYLES[arr.genre], pre = prefixOf(arr.genre), SG = SDAW.songgen;
    const gst = Object.assign({}, G, { tracks: G.tracks.map(t => ({ ...t, id: pre + t.id, leadOf: t.leadOf ? pre + t.leadOf : t.leadOf })) });
    song.swing = G.swing || 0; song.swingGrid = G.grid || 8;
    const trackOf = new Map(song.tracks.map(t => [t.styleTrack, t]));
    const specs = gst.tracks.filter(sp => trackOf.has(sp.id));
    const leadRef = bandLead(opts, arr);
    const leadSpec = leadRef && (specs.find(sp => sp.id === leadRef.id) || { id: leadRef.id, role: 'melody', range: [60, 96] });
    const lead = leadSpec && trackOf.get(leadSpec.id);
    const seed = opts.seed || 1, B = 16;
    const embellish = embellishOf(opts, arr);
    const bandSpec = leadSpec && specs.includes(leadSpec);
    const findChord = H.chordReader(song, opts);
    // 1) the improvised solo of the Instrumental (only a band instrument improvises)
    const improv = !!(lead && bandSpec && sections.some(s => s.type === 'solo'));
    if (improv) {
      AG().generateRaw({ trackId: lead.id, role: 'melody', style: gst, genre: arr.genre, play: lead.play, seed, density: opts.density ?? .8, complexity: opts.complexity ?? .8,
        levels: { intro: 0, verse: 0, pre: 0, chorus: 0, bridge: 0, solo: 1, outro: 0, part: 0 }, range: leadSpec.range, mode: 'replace', link: false, techniques: true,
        melody: Object.assign({}, opts.melody || {}, leadSpec.mel || {}) });
    }
    // 2) the carol on the lead
    const range = leadSpec?.range || (SDAW.symphonic.engine.INST[leadSpec?.id]?.reg?.lead) || [60, 88];
    const introMelody = random(seed, 'bandintro/' + arr.id).chance(CONFIG.bandIntroMelody);
    const fit = new Map();
    if (lead) sections.forEach((sec, si) => {
      if (improv && sec.type === 'solo') return;
      const fsec = T.form[si];
      const src = b => (fsec.kind === 'intro' ? (introMelody ? b.tag : (b.tag || []).filter(n => n.pickup).concat(b.notes.filter(n => n.pickup))) : b.notes) || [];
      if (!fit.has(si)) { const all = []; for (let j = 0; j < sec.length; j++) all.push(...src(T.bars[sec.start + j])); fit.set(si, octaveFit(all, range[0] + 2, range[1] - 2)); }
      const o = fit.get(si);
      for (let bar = 0; bar < sec.length; bar++) {
        const b = T.bars[sec.start + bar];
        let notes = src(b).map(n => ({ at: n.at, dur: Math.min(n.dur, B - n.at), pitch: n.pitch + o }));
        if (fsec.kind === 'intro' && introMelody) notes = notes.concat(b.notes.filter(n => n.pickup && !notes.some(m => m.at === n.at)).map(n => ({ at: n.at, dur: n.dur, pitch: n.pitch + o })));
        const later = (b.stanza > 1 || b.kind === 'instr' || b.kind === 'ending') && embellish !== 'plain';
        if (later && notes.length) {
          const chord = findChord((sec.start + bar) * B), pcs = chord.intervals.map(i => pc(i + chord.root));
          const c = { id: leadSpec.id, B, beat: 4, lo: range[0], hi: range[1], pcs, scalePcs: H.barScale(opts.mode, opts.key, pcs), mood: 'flowing', bar, style: embellish === 'rich' ? 'expressive' : 'lyrical' };
          notes = R().ornament(notes, c, H, random(seed, 'orn/' + si + '/' + bar));
        }
        const vel = 88 + (sec.type === 'chorus' ? 8 : 0) + (sec.type === 'intro' ? -10 : 0);
        notes = notes.filter(n => n.at < B - .05 && n.dur > .05).map(n => ({ ...n, dur: Math.min(n.dur, B - n.at), voice: 1, vel: clamp(vel + (n.at % 4 === 0 ? 4 : 0) - (n.orn ? 10 : 0), 30, 120), tech: {} }));
        notes.forEach(n => delete n.orn);
        H.assignPart(lead, notes, song, sec, bar, B);
      }
    });
    // 3) the band (generated on the carol's chords, the lead instruments answer the melody)
    const order = ['drums', 'bass', 'harmony', 'strum', 'arp', 'horns', 'counter', 'melody', 'horn2'];
    specs.filter(sp => sp !== leadSpec).sort((a, b) => order.indexOf(a.role) - order.indexOf(b.role)).forEach(sp => {
      const t = trackOf.get(sp.id);
      const lt = sp.leadOf ? trackOf.get(sp.leadOf) : null;
      if (sp.role === 'horn2' && !lt) return;
      const leadish = ['melody', 'horns', 'counter'].includes(sp.role);
      AG().generateRaw({ trackId: t.id, role: sp.role === 'melody' ? 'counter' : sp.role, style: gst, genre: arr.genre, play: t.play || sp.play, seed, density: opts.density ?? .8, complexity: opts.complexity ?? .8,
        levels: leadish && lead ? SG.levelsWithSinger(sp.in) : sp.in, range: sp.range, leadTrackId: lt ? lt.id : null, avoidTrackId: leadish && lead ? lead.id : null,
        voice: sp.voice || 0, mode: 'replace', link: true, techniques: true, melody: leadish ? Object.assign({}, opts.melody || {}, sp.mel || {}) : null });
    });
    // 4) orchestral colours: a string pad, bells doubling the melody in the choruses
    const melodyLow = new Map();
    if (lead) lead.clips.forEach(cl => { const p = song.patterns.find(x => x.id === cl.patternId); if (p?.notes?.length) melodyLow.set(cl.start / B, Math.min(...p.notes.map(n => n.pitch))); });
    sections.forEach((sec, si) => {
      const fsec = T.form[si];
      for (let bar = 0; bar < sec.length; bar++) {
        const abs = sec.start + bar, b = T.bars[abs];
        const vt = trackOf.get('violin');
        if (vt && leadSpec?.id !== 'violin' && (fsec.kind !== 'intro' || bar >= 2)) {
          const top = Math.min(79, (melodyLow.get(abs) ?? 84) - 3);
          const notes = [];
          b.chords.forEach((c, ci) => {
            const end = b.chords[ci + 1]?.at ?? B, pcs = chordPcs(c.name);
            const voice = []; for (let p = top; p >= 52 && voice.length < 3; p--) if (pcs.includes(pc(p)) && !voice.some(q => q - p < 3)) voice.push(p);
            voice.forEach(p => notes.push({ at: c.at, dur: end - c.at, pitch: p, voice: 2, vel: 58 + (sec.type === 'chorus' ? 8 : 0), tech: { arco: true } }));
          });
          if (notes.length) H.assignPart(vt, notes, song, sec, bar, B);
        }
        const gt = trackOf.get('glock');
        if (gt && leadSpec?.id !== 'glock' && ['chorus', 'outro'].includes(sec.type) && b.notes.length) {
          const o = octaveFit(b.notes, 79, 100);
          const notes = b.notes.filter(n => n.dur >= 2).map(n => ({ at: n.at, dur: Math.min(n.dur, B - n.at), pitch: n.pitch + o, voice: 1, vel: 64, tech: { pizz: true } }));
          if (notes.length) H.assignPart(gt, notes, song, sec, bar, B);
        }
      }
    });
    SDAW.fixSongStrings(song);
  }

  /* ========================================================== ARRANGE == */
  X.arrange = function (song, opts, style, sections, H) {
    const carol = carolIdOf(opts, style), arr = X.arrangementOf(opts, style);
    const formName = formNameOf(opts, style);
    let T = timeline(carol, formName);
    if (arr.kind === 'band') { T = to44(T); coarsen(T); if (arr.reharm) reharm(T, arr.reharm); }
    const k0 = pc(opts.key - (T.mode === 'minor' ? 9 : 0));
    const k = k0 > 6 ? k0 - 12 : k0;
    const flats = SDAW.songgen.prefersFlats(opts.key, opts.mode);
    T = transpose(T, k, flats);
    // the last bar is one final tonic chord (the ending's long chord)
    const lastBar = T.bars[T.bars.length - 1];
    lastBar.chords = [{ at: 0, name: lastBar.chords[lastBar.chords.length - 1].name }];
    X.lastTimeline = T;
    const B = SDAW.barTicks(song);
    // the carol's own harmony replaces the placeholder chords
    song.chords = [];
    let last = null;
    T.bars.forEach((b, i) => b.chords.forEach(c => { if (c.name !== last) { song.chords.push({ tick: i * B + c.at, name: c.name }); last = c.name; } }));
    song.title = X.CAROLS[carol].title + ' — ' + arr.n;
    song.gen.christmas = { carol, arrangement: arr.id, form: formName, embellish: embellishOf(opts, arr) };
    if (arr.kind === 'band') arrangeBand(song, opts, sections, H, arr, T);
    else arrangeOrch(song, opts, sections, H, arr, T, carol);
  };

  /* ============================================================ PANEL == */
  X.controls = function (parent, sectionColumn, opts, style, sections, row, render) {
    const { el } = SDAW;
    X.prepare(opts, style);
    const x = opts.xmas, carol = carolIdOf(opts, style), meta = X.CAROLS[carol];
    const arr = X.arrangementOf(opts, style), plan = X.settings(opts, style);
    const select = (choices, value, set, redraw = true, help) => el('select', { 'data-help': help || null, onchange: e => { set(e.target.value); if (redraw) render(); } },
      choices.map(([v, h]) => el('option', { value: v, selected: v === value ? true : null }, h)));
    const nameOf = id => S().names[id] || (style.tracks.find(t => t.id === id)?.name) || id;
    parent.append(el('p', { class: 'st-note' }, '🎄 ' + meta.title + ' · ' + meta.origin + ' · ' + meta.meter + ' · ' + (meta.mode === 'minor' ? 'minor' : 'major') + ' (public domain)'));
    /* ---- 1. arrangement ---- */
    parent.append(el('div', { class: 'ag-sub', 'data-help': 'Who plays the carol and in which style. On Auto every idea brings a different arrangement.' }, '1 · Arrangement'));
    const list = X.arrangementsFor(carol);
    const autoArr = X.arrangementOf({ ...opts, xmas: { ...x, arrangement: 'auto' } }, style);
    parent.append(row('Arrangement', select([['auto', 'Auto (varies) · ' + autoArr.n.toLowerCase()], ...list.map(a => [a.id, (a.kind === 'band' ? '🎸 ' : '🎻 ') + a.n])],
      x.arrangement, v => { x.arrangement = v; x.custom = false; x.melodyBy = 'auto'; X.prepare(opts, style); })));
    /* ---- 2. instruments ---- */
    parent.append(el('div', { class: 'ag-sub', 'data-help': 'Switch instruments on and off: one instrument alone (solo piano, solo guitar, violins…) or any mix.' }, '2 · Instruments'));
    const pool = poolOf(arr);
    const groups = arr.kind === 'orch'
      ? S().CONFIG.groups.map(([g, label]) => [label, S().CONFIG.instruments.filter(i => i.group === g).map(i => i.id)])
      : [[arr.genre + ' band', pool.filter(id => !CONFIG.bandExtras.includes(id))], ['Orchestral colours', CONFIG.bandExtras]];
    groups.forEach(([label, ids]) => {
      parent.append(el('div', { class: 'sy-fam' }, [el('span', { class: 'sy-fam-name' }, label), el('div', { class: 'rm-instruments' }, ids.map(id => el('label', { class: 'rm-inst' + (opts.tracks[id]?.on ? ' on' : '') }, [
        el('input', { type: 'checkbox', checked: opts.tracks[id]?.on ? true : null, onchange: e => {
          x.custom = true; opts.tracks[id].on = e.target.checked;
          if (!pool.some(p => opts.tracks[p]?.on)) opts.tracks[id].on = true;
          render();
        } }), nameOf(id)])))]));
    });
    /* ---- 3. music ---- */
    parent.append(el('div', { class: 'ag-sub' }, '3 · Melody'));
    const melodic = pool.filter(id => opts.tracks[id]?.on && !/drums|congas|timbales|bongo|clave|guiro|guira|tambora|maracas|cowbell|shaker/.test(id) && !['timpani', 'perc'].includes(id));
    parent.append(row('Melody played by', select([['auto', 'Auto · ' + (plan.lead ? nameOf(plan.lead) : '—')], ...melodic.map(id => [id, nameOf(id)])], x.melodyBy, v => { x.melodyBy = v; }, true, 'The instrument that plays the carol')));
    parent.append(row('Embellishment', select(CONFIG.embellish.map(([v, l]) => [v, v === 'auto' ? 'Auto · ' + plan.embellish : l]), x.embellish, v => { x.embellish = v; }, false,
      'The first time the melody is always exactly as written; the repeats may add graces and turns')));
    /* ---- 4. sections ---- */
    sectionColumn.append(el('div', { class: 'ag-sub', 'data-help': 'The form of this version: intro and ending use the last phrase of the carol' }, '4 · Song sections'));
    X.formOf(carol, formNameOf(opts, style)).forEach(s => {
      const what = s.kind === 'intro' ? 'last phrase as intro' : s.kind === 'ending' ? 'last phrase + final chord' : s.kind === 'instr' ? (arr.kind === 'band' ? 'improvised solo on the chords' : 'the melody, embellished') : meta.parts[s.part].name;
      sectionColumn.append(row(s.name, el('span', { class: 'st-note' }, s.length + ' bars · ' + what)));
    });
  };

  /* ===================================================== REGISTRATION == */
  function buildStyle() {
    const orch = S().style.tracks.map(t => ({ ...t, on: false, fx: 'Hall' }));
    const band = [];
    CONFIG.bandGenres.forEach(g => {
      const G = SDAW.STYLES[g]; if (!G) return;
      const pre = prefixOf(g);
      G.tracks.forEach(t => band.push({ ...t, id: pre + t.id, leadOf: t.leadOf ? pre + t.leadOf : t.leadOf, on: false, lead: false, fx: t.fx || 'Room' }));
    });
    const first = Object.keys(X.CAROLS)[0];
    return {
      family: 'Holiday', classical: true,
      desc: 'Christmas carols in endless versions — solo piano, fingerstyle guitar, violins, string quartet, symphony orchestra, film score, music box, brass, organ, or a band (rock, blues, jazz, pop, country, reggae, bossa nova, salsa…). The melody and harmony of every carol stay true to the original.',
      tracks: orch.concat(band), key: { major: 'C', minor: 'A' }, tempo: [52, 204, 104], mode: 'major',
      structures: X.structuresOf(first),
      types: Object.fromEntries(Object.entries(X.CAROLS).map(([id, c]) => [id, {
        n: 'Carol · ' + c.title, w: 1,
        set: { mode: c.mode, tempo: [c.tempo[0], c.tempo[1], Math.round((c.tempo[0] + c.tempo[1]) / 2)], key: { major: 'C', minor: 'A' },
          profile: { christmas: true, carol: id, name: c.title }, structures: X.structuresOf(id) }
      }])),
      // a placeholder library entry (the Library / welcome screen list one progression per style)
      progs: [{ n: 'Carol cadence', c: 'I IV V I', m: 'major', use: 'verse chorus' }, { n: 'Carol cadence (minor)', c: 'i iv V i', m: 'minor', use: 'verse chorus' }]
    };
  }
  X.style = buildStyle();
  SDAW.STYLES.Christmas = X.style;
})(window.SDAW);
