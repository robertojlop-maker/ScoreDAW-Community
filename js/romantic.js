/* =============================================================================
 *  ROMANTIC.JS — "Romantic · Relaxing classical pop" arranger (Classical genre)
 *  -----------------------------------------------------------------------------
 *  Calm, romantic music between classical and pop for any combination of
 *  PIANO · CONCERT HARP · CLASSICAL GUITAR · VIOLIN I · VIOLIN II · VIOLA · CELLO.
 *
 *  Everything is chosen in the Full Song panel, in three simple steps:
 *    1. ENSEMBLE   a preset (piano solo, string quartet, piano trio…) or any instruments
 *    2. ROLES      for each instrument: what it plays (lead melody, melody + its own
 *                  accompaniment, second voice, countermelody, accompaniment, bass line,
 *                  sustained harmony or silent) and HOW (its pattern / technique)
 *    3. SECTIONS   for each part of the form: who carries the melody (one instrument,
 *                  a dialogue, a duet, everyone together or nobody) and its character
 *                  (tender, flowing, building, climax, calm)
 *  "Auto" anywhere = the idea (seed) decides, so every new idea is different.
 *
 *  Main entry points (called by classical.js / songgen.js / app.js):
 *    R.prepare(opts, style, initial)   fills opts.chamber and switches the ensemble's tracks on
 *    R.settings(opts, style)           the resolved plan of the idea (lead, second voice, roles…)
 *    R.controls(...)                   the panel controls of the style
 *    R.arrange(song, opts, style, sections, helpers)   writes every part
 *    R.chooseHarmony(...) · R.progressions() · R.harmonicFamily(...)   harmony
 *
 *  Ticks: 16 = one 4/4 bar (a 16th note = 1 tick); 3/4 and 6/8 bars = 12 ticks.
 * ============================================================================= */
(function (SDAW) {
  'use strict';
  const R = SDAW.romantic = {};

  /* ============================================================ CONFIG == */
  const CONFIG = {
    instruments: ['piano', 'harp', 'guitar', 'violin', 'violin2', 'viola', 'cello'],
    names: { piano: 'Piano', harp: 'Concert harp', guitar: 'Classical guitar', violin: 'Violin I (solo)', violin2: 'Violin II', viola: 'Viola', cello: 'Cello' },
    // instruments that can accompany themselves (melody + accompaniment on one instrument)
    selfAccompanying: ['piano', 'harp', 'guitar'],
    strings: ['violin', 'violin2', 'viola', 'cello'],
    // MIDI registers: lead = where its melody sings, acc = accompaniment, bass = bass line
    register: {
      piano: { lead: [62, 86], acc: [36, 74], bass: [31, 50] },
      harp: { lead: [62, 89], acc: [38, 79], bass: [31, 50] },
      guitar: { lead: [59, 81], acc: [40, 71], bass: [40, 52] },
      violin: { lead: [64, 93], acc: [57, 81] },
      violin2: { lead: [62, 86], acc: [55, 76] },
      viola: { lead: [55, 79], acc: [50, 71] },
      cello: { lead: [48, 74], acc: [41, 62], bass: [36, 52] }
    },
    // who usually leads when the lead is on Auto (weights, among the instruments that are on)
    leadWeights: { violin: 5, cello: 3, piano: 4, harp: 2, guitar: 2, violin2: 1, viola: 1 },
    // velocity of every section character (lead / accompaniment)
    mood: {
      calm: { lead: 66, acc: 50, density: .7 }, tender: { lead: 72, acc: 54, density: .8 },
      flowing: { lead: 78, acc: 58, density: 1 }, building: { lead: 82, acc: 62, density: 1.1 },
      climax: { lead: 92, acc: 70, density: 1.25 }
    },
    tempo: [56, 90],
    // ensemble presets (id, label, instruments)
    presets: [
      ['piano-solo', 'Piano solo', ['piano']],
      ['guitar-solo', 'Guitar solo', ['guitar']],
      ['harp-solo', 'Harp solo', ['harp']],
      ['violins', 'Violins only (I + II)', ['violin', 'violin2']],
      ['quartet', 'String quartet', ['violin', 'violin2', 'viola', 'cello']],
      ['piano-violin', 'Piano + violin', ['piano', 'violin']],
      ['piano-cello', 'Piano + cello', ['piano', 'cello']],
      ['guitar-violin', 'Guitar + violin', ['guitar', 'violin']],
      ['harp-violin', 'Harp + violin', ['harp', 'violin']],
      ['harp-cello', 'Harp + cello', ['harp', 'cello']],
      ['guitar-cello', 'Guitar + cello', ['guitar', 'cello']],
      ['piano-guitar', 'Piano + guitar', ['piano', 'guitar']],
      ['piano-harp', 'Piano + harp', ['piano', 'harp']],
      ['guitar-harp', 'Guitar + harp', ['guitar', 'harp']],
      ['piano-trio', 'Piano trio (piano, violin, cello)', ['piano', 'violin', 'cello']],
      ['harp-trio', 'Harp, violin and cello', ['harp', 'violin', 'cello']],
      ['guitar-trio', 'Guitar, violin and cello', ['guitar', 'violin', 'cello']],
      ['piano-harp-violin', 'Piano, harp and violin', ['piano', 'harp', 'violin']],
      ['piano-strings', 'Piano + string quartet', ['piano', 'violin', 'violin2', 'viola', 'cello']],
      ['harp-strings', 'Harp + strings', ['harp', 'violin', 'violin2', 'viola', 'cello']],
      ['guitar-strings', 'Guitar + strings', ['guitar', 'violin', 'viola', 'cello']],
      ['all', 'Full romantic ensemble', ['piano', 'harp', 'guitar', 'violin', 'violin2', 'viola', 'cello']]
    ]
  };
  R.CONFIG = CONFIG;
  R.names = CONFIG.names;

  /* ----------------------------------------------- choice lists (panel) -- */
  R.ROLES = [
    ['auto', 'Auto'], ['lead', 'Lead melody'], ['solo', 'Melody + its own accompaniment'], ['second', 'Second voice (answers / duets)'],
    ['counter', 'Countermelody'], ['accomp', 'Accompaniment'], ['bass', 'Bass line'], ['pad', 'Sustained harmony'], ['rest', 'Silent']
  ];
  R.PATTERNS = {
    piano: [['auto', 'Auto'], ['flowing', 'Flowing arpeggios (nocturne)'], ['alberti', 'Alberti bass'], ['ballad', 'Pop ballad (bass + chords)'],
      ['block', 'Block chords'], ['rolled', 'Rolled chords'], ['waltz', 'Waltz (bass + two chords)'], ['ostinato', 'Minimal ostinato'],
      ['octaves', 'Bass octaves + chords'], ['cascade', 'Cascading arpeggios']],
    harp: [['auto', 'Auto'], ['rolling', 'Rolling arpeggios'], ['wave', 'Up-and-down arpeggios'], ['rolled', 'Rolled chords (arpeggiando)'],
      ['gliss', 'Glissando + chord'], ['bassbroken', 'Bass + broken chord'], ['bisbig', 'Bisbigliando shimmer'], ['ostinato', 'Ostinato'], ['cascade', 'Cascades']],
    guitar: [['auto', 'Auto'], ['pima', 'Fingerpicking p-i-m-a'], ['pimami', 'Arpeggio p-i-m-a-m-i'], ['travis', 'Alternating bass'],
      ['tremolo', 'Tremolo (p-a-m-i)'], ['block', 'Plucked chords'], ['bassChords', 'Bass + chords']],
    strings: [['auto', 'Auto'], ['sustain', 'Long sustained notes'], ['pulse', 'Pulsing eighths'], ['pizz', 'Pizzicato'], ['broken', 'Broken chords'], ['tremolo', 'Tremolo']]
  };
  R.LEAD_STYLES = [['auto', 'Vary with each idea'], ['lyrical', 'Lyrical cantabile'], ['expressive', 'Expressive (graces, turns, double stops)'],
    ['virtuoso', 'Virtuoso (runs, trills, arpeggios)'], ['simple', 'Simple pop melody']];
  R.INTERACTIONS = [['auto', 'Vary with each idea'], ['solo', 'One lead'], ['dialogue', 'Call and response'], ['duet', 'Duet in thirds / sixths'],
    ['rotate', 'Lead changes by section'], ['canon', 'Canon (the second voice imitates)']];
  R.SECTION_LEADS = [['auto', 'Auto'], ['dialogue', 'Dialogue (lead ↔ second voice)'], ['duet', 'Duet (lead + second voice)'],
    ['tutti', 'Everyone plays the melody'], ['accomp', 'No melody (accompaniment)']];
  R.MOODS = [['auto', 'Auto'], ['calm', 'Calm'], ['tender', 'Tender'], ['flowing', 'Flowing'], ['building', 'Building'], ['climax', 'Climax']];
  R.ENDINGS = [['auto', 'Vary with each idea'], ['chord', 'Long final chord'], ['arpeggio', 'Rising arpeggio'], ['gliss', 'Harp glissando'], ['fade', 'Fading echo of the theme']];
  R.introCharacters = [
    ['cantabile', 'The theme, softly'], ['alberti', 'Classical piano / Alberti bass'], ['motif', 'Dramatic motif'],
    ['pop', 'Pop ballad (bass and chords)'], ['cascade', 'Harp / piano cascades'], ['dialogue', 'Two instruments in dialogue'], ['chords', 'Quiet chord prelude']
  ];

  const random = (seed, purpose) => SDAW.autogen.util.makeRand(SDAW.autogen.util.hash('romantic/' + purpose + '/' + (seed || 1)));
  const pc = n => (n % 12 + 12) % 12;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const isString = id => CONFIG.strings.includes(id);
  const patternList = id => R.PATTERNS[isString(id) ? 'strings' : id] || R.PATTERNS.strings;

  /* ============================================================ PROFILE == */
  // the song type of the Classical genre (classical.js reads it)
  R.profile = {
    romantic: true, name: 'Romantic · Relaxing classical pop',
    tempo: [56, 90, 72], mode: 'major', lead: 'auto', interaction: 'auto',
    notes: [0, 1, 2, 4, 3, 2, 1, 0], rhythm: [4, 2, 2, 4, 4], texture: 'blend',
    major: ['I vi IV V', 'I V vi IV', 'vi IV ii V7'], minor: ['i bVI bIII bVII', 'i iv bVI V7', 'iv bVI V7 i']
  };
  R.forms = {
    Short: 'Intro:4 Main theme (Verse):8 Refrain (Chorus):8 Coda (Outro):4',
    Standard: 'Intro:4 Main theme (Verse):8 Refrain (Chorus):8 Interlude (Bridge):4 Main theme return (Verse):8 Final refrain (Chorus):8 Coda (Outro):4',
    Ballad: 'Intro:4 Main theme (Verse):8 Build (Pre-Chorus):4 Refrain (Chorus):8 Main theme (Verse):8 Build (Pre-Chorus):4 Refrain (Chorus):8 Interlude (Bridge):8 Final refrain (Chorus):8 Coda (Outro):4',
    Extended: 'Intro:4 Main theme (Verse):8 Refrain (Chorus):8 Interlude (Bridge):8 Main theme return (Verse):8 Refrain return (Chorus):8 Intimate reprise (Solo):8 Final refrain (Chorus):8 Coda (Outro):4'
  };
  R.isActive = (opts, style) => !!style.profile?.romantic;

  /* ========================================================== PREPARE == */
  const DEFAULTS = () => ({
    ensemble: 'auto', lead: 'auto', second: 'auto', interaction: 'auto', leadStyle: 'auto', role: {}, pattern: {},
    sections: {}, mood: {}, harmony: 'auto', meter: '4/4', intro: 'auto', introCharacter: 'auto', opening: 'auto', ending: 'auto'
  });
  /** the instruments of a preset / of the idea */
  R.ensembleOf = function (opts) {
    const c = opts.chamber || {};
    const preset = CONFIG.presets.find(([id]) => id === c.ensemble);
    if (preset) return preset[2].slice();
    if (c.ensemble === 'custom' || c.ensemble === 'manual') return CONFIG.instruments.filter(id => opts.tracks[id]?.on);
    // Auto: a preset chosen by the idea (solo and duo ensembles a little more often: calm music)
    const weights = CONFIG.presets.map(([id, , ids]) => [id, ids.length <= 2 ? 3 : ids.length === 3 ? 2 : 1]);
    const id = random(opts.seed, 'ensemble').weighted(weights);
    return CONFIG.presets.find(p => p[0] === id)[2].slice();
  };
  R.prepare = function (opts, style, initial = false) {
    if (!R.isActive(opts, style)) return opts;
    const c = opts.chamber = Object.assign(DEFAULTS(), opts.chamber || {});
    c.role = { ...c.role }; c.pattern = { ...c.pattern }; c.sections = { ...c.sections }; c.mood = { ...c.mood };
    if (c.ensemble === 'manual') c.ensemble = 'custom';
    style.tracks.forEach(t => { opts.tracks[t.id] ??= { on: false, inst: t.inst, play: t.play || null, fx: t.fx || 'Room' }; });
    const ids = R.ensembleOf(opts);
    Object.keys(opts.tracks).forEach(id => { opts.tracks[id].on = ids.includes(id); });
    if (initial) {
      opts.complexity = .6;
      opts.density = .55;
      opts.tempo = random(opts.seed, 'tempo').int(CONFIG.tempo[0] + 6, CONFIG.tempo[1] - 8);
    }
    return opts;
  };

  /* ============================================================ THE PLAN == */
  /**
   * The resolved plan of the idea: lead, second voice, interaction, lead style, the role and
   * pattern of every instrument, intro and ending. Auto values are decided by the seed.
   */
  R.settings = function (opts, style) {
    const c = Object.assign(DEFAULTS(), opts.chamber || {});
    const ids = CONFIG.instruments.filter(id => opts.tracks?.[id]?.on);
    const rng = random(opts.seed, 'plan');
    const plan = { ids, role: {}, pattern: {}, sections: { ...c.sections }, mood: { ...c.mood }, meter: c.meter || '4/4', harmony: c.harmony };
    // roles fixed by the user
    const fixed = id => c.role?.[id] && c.role[id] !== 'auto' ? c.role[id] : null;
    // LEAD: the user's choice, an instrument set to Lead / Melody + accompaniment, or the idea's
    const asked = ids.find(id => ['lead', 'solo'].includes(fixed(id)));
    // inner voices (Violin II, viola) lead on Auto only when no other instrument can
    const inner = id => id === 'violin2' || id === 'viola';
    const weight = id => inner(id) && ids.some(x => !inner(x)) ? 0 : CONFIG.leadWeights[id] || 1;
    plan.lead = ids.includes(c.lead) ? c.lead : asked || (ids.length ? rng.weighted(ids.map(id => [id, weight(id)])) : null);
    // SECOND VOICE: answers, duets and canons; none when only one instrument plays
    const melodic = ids.filter(id => id !== plan.lead && fixed(id) !== 'rest' && fixed(id) !== 'bass');
    const askedSecond = ids.find(id => fixed(id) === 'second');
    plan.second = c.second === 'none' ? null : ids.includes(c.second) && c.second !== plan.lead ? c.second
      : askedSecond || (melodic.length ? rng.weighted(melodic.map(id => [id, (CONFIG.leadWeights[id] || 1) + (isString(id) !== isString(plan.lead) ? 2 : 0)])) : null);
    plan.interaction = c.interaction !== 'auto' ? c.interaction
      : !plan.second ? 'solo' : rng.weighted([['solo', 3], ['dialogue', 3], ['duet', 2], ['rotate', 2], ['canon', 1]]);
    if (!plan.second && plan.interaction !== 'solo') plan.interaction = 'solo';
    plan.leadStyle = c.leadStyle !== 'auto' ? c.leadStyle
      : plan.lead === 'violin' ? rng.weighted([['expressive', 3], ['virtuoso', 2], ['lyrical', 3]])
      : rng.weighted([['lyrical', 4], ['expressive', 2], ['simple', 2], ['virtuoso', 1]]);
    // ROLES: the user's, else the arranger's (one main accompanist, the others lighter)
    const keyboards = ids.filter(id => CONFIG.selfAccompanying.includes(id));
    const accompanist = keyboards.find(id => id !== plan.lead && id !== plan.second) || keyboards.find(id => id !== plan.lead);
    ids.forEach(id => {
      let role = fixed(id);
      if (!role) {
        if (id === plan.lead) role = CONFIG.selfAccompanying.includes(id) && !keyboards.some(k => k !== id) ? 'solo' : 'lead';
        else if (id === plan.second) role = 'second';
        else if (id === accompanist) role = 'accomp';
        else if (CONFIG.selfAccompanying.includes(id)) role = 'accomp';
        else if (id === 'cello') role = keyboards.length ? rng.pick(['bass', 'counter', 'pad']) : 'bass';
        else if (id === 'viola' || id === 'violin2') role = keyboards.length ? 'pad' : 'accomp';
        else role = 'counter';
      }
      plan.role[id] = role;
    });
    if (plan.lead && plan.role[plan.lead] !== 'solo') plan.role[plan.lead] = 'lead';
    // PATTERNS: the user's, else a pattern that suits the instrument and the others
    const used = new Set();
    ids.forEach(id => {
      const own = c.pattern?.[id];
      if (own && own !== 'auto') { plan.pattern[id] = own; return; }
      const list = patternList(id).map(([p]) => p).filter(p => p !== 'auto');
      let options = list.filter(p => !used.has(p));
      // the main accompanist flows; the others are lighter so the texture never gets thick
      if (id !== accompanist && CONFIG.selfAccompanying.includes(id) && plan.role[id] === 'accomp') {
        options = options.filter(p => ['rolled', 'block', 'gliss', 'bisbig', 'bassChords', 'ostinato', 'pima'].includes(p));
      }
      if (plan.meter === '3/4' && id === 'piano') options = options.concat(['waltz', 'waltz']);
      const p = rng.pick(options.length ? options : list);
      used.add(p);
      plan.pattern[id] = p;
    });
    plan.introCharacter = R.introCharacters.some(([id]) => id === c.introCharacter) ? c.introCharacter : rng.pick(R.introCharacters)[0];
    plan.intro = c.intro !== 'auto' ? c.intro : ids.length < 2 ? 'solo' : rng.weighted([['solo', 2], ['gradual', 2], ['ensemble', 1]]);
    const preferred = plan.introCharacter === 'cascade' ? ids.find(id => id === 'harp' || id === 'piano')
      : ['alberti', 'motif', 'pop', 'chords'].includes(plan.introCharacter) ? ids.find(id => CONFIG.selfAccompanying.includes(id)) : null;
    plan.opening = ids.includes(c.opening) ? c.opening : c.opening === 'lead' ? plan.lead : preferred || accompanist || plan.lead;
    plan.ending = c.ending !== 'auto' ? c.ending : rng.weighted([['chord', 3], ['arpeggio', 2], ['gliss', ids.includes('harp') ? 3 : 0], ['fade', 2]]);
    plan.harmony = R.harmonicFamily(opts.seed, c.harmony);
    return plan;
  };

  /* ============================================================ HARMONY == */
  R.harmonicFamilies = [
    ['ballad', 'Lyrical ballad'], ['descending', 'Flowing descending bass'], ['circle', 'Sequences in fifths'],
    ['pastoral', 'Pastoral / modal'], ['chromatic', 'Romantic chromatic colour'], ['classical', 'Classical question and answer'],
    ['cinematic', 'Cinematic / film score'], ['pop', 'Pop piano ballad']
  ];
  const harmonyLibrary = {
    ballad: {
      major: {
        intro: ['vi IV I V', 'IV I/III ii V', 'I IV vi V'],
        verse: ['vi IV I V vi IV ii V', 'IV I vi V ii IV I V', 'I vi IV I/III ii IV V I', 'I V vi iii IV I ii V'],
        chorus: ['I V/VII vi IV I V ii-V I', 'IV V I vi IV I ii V', 'IV V iii vi ii V I I'],
        bridge: ['iii vi IV V', 'vi ii IV V', 'ii iii IV V'],
        outro: ['IV I/III ii-V I', 'vi IV V I', 'IV V I I']
      },
      minor: {
        intro: ['bVI bIII bVII i', 'iv i bVI V7', 'i bVII bVI V7'],
        verse: ['i bVI bIII bVII iv bVI V7 i', 'bVI bIII iv i bVI iv V7 i', 'iv i bVII bVI i iv V7 i', 'i bVII bVI bVII i iv V7 i'],
        chorus: ['bIII bVII bVI iv i bVI V7 i', 'bVI bVII bIII i iv bVI V7 i', 'bVI bVII i i iv bVII bIII V7'],
        bridge: ['iv bVI bIII V7', 'bIII bVII iv V7', 'bVI bVII bIII V7'],
        outro: ['bVI iv V7 i', 'iv i/V V7 i', 'bVI bVII i i']
      }
    },
    descending: {
      major: {
        intro: ['I V/VII vi I/V', 'IV I/III ii V'],
        verse: ['I V/VII vi I/V IV I/III ii V7', 'I Imaj7/VII vi vi7/V IV I/III ii V7', 'vi I/V IV I/III ii I V7 I'],
        chorus: ['IV I/III ii I vi IV V I', 'vi V IV I/III ii IV V7 I'],
        bridge: ['vi vi7/V IV V', 'IV I/III ii V7'],
        outro: ['IV I/III ii-V7 I', 'I/III IV iv I']
      },
      minor: {
        intro: ['i im7/bVII bVI V7', 'bIII bVII/II i bVI'],
        verse: ['i im7/bVII bVI V7 i im7/bVII iv/bVI V7', 'i bVII bVI V7 iv i/bIII iio V7', 'bIII bVII/II i im7/bVII bVI iv V7 i'],
        chorus: ['bVI bIII/V bVII iv i bVI V7 i', 'iv i/bIII iio V7 i bVII bVI V7'],
        bridge: ['i im7/bVII bVI V7', 'bVI iv i/V V7'],
        outro: ['iv i/bIII iio-V7 i', 'i im7/bVII bVI-V7 i']
      }
    },
    circle: {
      major: {
        intro: ['iii vi ii V7', 'I IV ii V7'],
        verse: ['iii vi ii V7 I IV ii V7', 'I IV viio iii vi ii V7 I', 'ii V7 I IV viio iii vi ii-V7'],
        chorus: ['IV V7 I vi ii V7 I I', 'ii V7 I IV iii vi ii-V7 I'],
        bridge: ['III7 vi II7 V7', 'vi II7 ii V7'],
        outro: ['iii-vi ii V7 I', 'IV ii-V7 I I']
      },
      minor: {
        intro: ['i iv bVII bIII', 'bVI iio V7 i'],
        verse: ['i iv bVII bIII bVI iio V7 i', 'bIII bVI iio V7 i iv V7 i', 'iv bVII bIII bVI iio V7 i i'],
        chorus: ['bVI bVII bIII i iv iio V7 i', 'bIII bVI iv bVII bIII iio V7 i'],
        bridge: ['I7 iv bVII bIII', 'bVI II7 V7 V7'],
        outro: ['iv-bVII bIII bVI-V7 i', 'bVI iio V7 i']
      }
    },
    pastoral: {
      major: {
        intro: ['I I IV/I I', 'IV I bVII IV'],
        verse: ['I I IV/I IV/I I I bVII IV', 'I bVII IV I vi IV I I', 'IV IV I I ii IV I I'],
        chorus: ['IV I V IV vi IV I I', 'I IV I bVII IV ii IV I'],
        bridge: ['vi IV I V', 'bVII IV ii V'],
        outro: ['I bVII IV I', 'IV IV I I']
      },
      minor: {
        intro: ['i i bVII iv', 'iv i bVII i'],
        verse: ['i i bVII bVII iv iv i i', 'i bVII iv i bVI bVII iv i', 'iv iv i i bIII bVII iv i'],
        chorus: ['bIII bVII iv i bVI iv i i', 'bVI bVII i iv bIII bVII iv i'],
        bridge: ['bVII iv i i', 'iv bVI bVII V7'],
        outro: ['bVII iv i i', 'iv i iv-i i']
      }
    },
    chromatic: {
      major: {
        intro: ['I Imaj7 IV iv', 'I III7 vi V'],
        verse: ['I III7 vi I7 IV iv I V7', 'I Imaj7 IV iv I VI7 ii V7', 'vi II7 V I7 IV iv I V7'],
        chorus: ['IV iv I VI7 ii II7 V7 I', 'vi III7 vi I7 IV iv I I'],
        bridge: ['bVI bVII I V7', 'IV iv bVI V7'],
        outro: ['IV iv I I', 'bVI bVII I I']
      },
      minor: {
        intro: ['i imMaj7 im7 IV', 'i I7 iv V7'],
        verse: ['i imMaj7 im7 IV iv i/bIII V7 i', 'i I7 iv bVI bII V7 i i', 'bVI bVImaj7 iv II7 V7 bVI V7 i'],
        chorus: ['bIII III7 bVI iv bII V7 i i', 'iv IV i/bIII bVI ii7 V7 i i'],
        bridge: ['iv bII V7 i', 'bVI II7 V7 V7'],
        outro: ['bII V7 i i', 'iv IV i i']
      }
    },
    classical: {
      major: {
        intro: ['I V I IV', 'I/III IV ii V7'],
        verse: ['I I/III IV ii V V7 I I', 'I IV I/V V I vi ii V7', 'I I V V I/III IV ii-V7 I'],
        chorus: ['IV ii I/V V7 I vi ii-V7 I', 'I vi IV ii I/V V7 I I'],
        bridge: ['vi III7 vi V7', 'ii II7 V V7'],
        outro: ['ii I/V V7 I', 'IV I/V V7 I']
      },
      minor: {
        intro: ['i V7 i iv', 'i/bIII iv iio V7'],
        verse: ['i i/bIII iv iio V V7 i i', 'i iv i/V V7 i bVI iio V7', 'i i V7 V7 bIII iv iio-V7 i'],
        chorus: ['iv iio i/V V7 i bVI V7 i', 'bIII bVI iv iio i/V V7 i i'],
        bridge: ['bVI III7 bVI V7', 'iv II7 V V7'],
        outro: ['iv i/V V7 i', 'iio i/V V7 i']
      }
    },
    cinematic: {
      major: {
        intro: ['I V/VII vi IV', 'vi IV I V', 'IVmaj7 I/III ii V'],
        verse: ['I V/VII vi IV I/III IV ii V', 'vi IV I V vi IV I V', 'I iii IV iv I V/VII vi V'],
        chorus: ['IV V vi I/III IV V I I', 'bVI bVII I I IV V vi V', 'IV I/III ii I/III IV V7 I I'],
        bridge: ['vi V IV V', 'bVI bVII I I', 'iv bVII I V'],
        outro: ['IV iv I I', 'bVI bVII I I', 'IV V I I']
      },
      minor: {
        intro: ['i bVI bIII bVII', 'i i/bVII bVI V7', 'bVI bVII i i'],
        verse: ['i bVI bIII bVII i bVI iv V7', 'i bVII bVI bVII i bVII bVI V7', 'i bIII bVII iv i bVI bVII i'],
        chorus: ['bVI bVII bIII bIII bVI bVII i i', 'bVI bIII bVII i bVI bIII V7 i', 'iv bVI bIII bVII iv bVI V7 i'],
        bridge: ['bVI bVII i i', 'iv bVII bIII bVI', 'bII bVII i V7'],
        outro: ['bVI bVII i i', 'iv V7 i i', 'bVI V7 i i']
      }
    },
    pop: {
      major: {
        intro: ['I V vi IV', 'I IV I V', 'vi IV I V'],
        verse: ['I V vi IV I V vi IV', 'vi IV I V vi IV I V', 'I iii vi IV I V ii V'],
        chorus: ['IV V I vi IV V I I', 'I V vi iii IV I IV V', 'vi IV I V IV V I I'],
        bridge: ['ii IV vi V', 'IV V iii vi', 'ii V I vi'],
        outro: ['IV V I I', 'IV I V I', 'vi IV V I']
      },
      minor: {
        intro: ['i bVI bIII bVII', 'i bVII bVI bVII', 'bVI bVII i i'],
        verse: ['i bVI bIII bVII i bVI bIII bVII', 'i iv bVI bVII i iv bVII bIII', 'bVI bIII bVII i bVI bIII bVII i'],
        chorus: ['bVI bVII bIII i bVI bVII i i', 'bIII bVII i bVI bIII bVII iv V7', 'iv bVI bIII bVII iv bVI V7 i'],
        bridge: ['iv bVII bIII bVI', 'bVI bVII bIII V7', 'iv i bVI V7'],
        outro: ['bVI bVII i i', 'iv V7 i i', 'bVI V7 i i']
      }
    }
  };
  R.harmonicFamily = function (seed, selected) {
    return R.harmonicFamilies.some(([id]) => id === selected) ? selected : random(seed, 'harmonic-family').pick(R.harmonicFamilies)[0];
  };
  R.progressions = function () {
    return Object.entries(harmonyLibrary).flatMap(([family, modes]) =>
      Object.entries(modes).flatMap(([mode, groups]) =>
        Object.entries(groups).flatMap(([group, sequences]) => sequences.map((sequence, i) => ({
          n: R.harmonicFamilies.find(([id]) => id === family)[1] + ' · ' +
            ({ intro: 'Opening', verse: 'Theme', chorus: 'Refrain', bridge: 'Interlude', outro: 'Closing' })[group] + ' ' + (i + 1),
          family, m: mode, c: sequence, use: group === 'bridge' ? 'bridge pre solo' : group
        })))));
  };
  // One harmonic family per song gives it an identity; the refrain takes another route than the theme.
  R.chooseHarmony = function (style, mode, chosen, seed, lens, chamber) {
    const family = R.harmonicFamily(seed, chamber?.harmony);
    const rng = random(seed, 'harmony-path/' + family), out = {};
    const roots = c => c.split(/\s+/).flatMap(token => token.split('-').map(h => SDAW.songgen.parseRoman(h.split('/')[0], 0)?.root));
    for (const group of ['verse', 'chorus', 'intro', 'pre', 'bridge', 'solo', 'outro']) {
      if (chosen?.[group] && chosen[group] !== 'auto') { out[group] = chosen[group]; continue; }
      const all = SDAW.songgen.progsFor(style, group, mode).filter(p => p.family === family);
      const fit = all.filter(p => !lens?.[group] || lens[group] % p.c.split(/\s+/).length === 0);
      let list = fit.length ? fit : all;
      if (!list.length) { out[group] = group === 'outro' ? (mode === 'minor' ? 'iv V7 i i' : 'IV V I I') : out.verse || (mode === 'minor' ? 'i bVI bIII bVII' : 'I V vi IV'); continue; }
      if (group === 'chorus' && out.verse && list.length > 1) {
        const theme = roots(out.verse), score = p => roots(p.c).reduce((sum, root, i) => sum + (root === theme[i % theme.length] ? 1 : 0), 0);
        const least = Math.min(...list.map(score));
        list = list.filter(p => score(p) === least);
      }
      out[group] = rng.pick(list).c;
    }
    return out;
  };

  /* ============================================================ MELODY == */
  // 2-bar rhythms (in 16ths) of a theme, per meter; the last note of each one is the long one
  const RHYTHMS = {
    '4/4': [[8, 4, 4, 12, 4], [4, 4, 4, 4, 8, 8], [6, 2, 4, 4, 12, 4], [4, 2, 2, 8, 4, 4, 8], [2, 2, 4, 8, 4, 4, 8],
      [12, 4, 8, 8], [4, 4, 8, 4, 4, 8], [6, 2, 8, 6, 2, 8], [3, 1, 4, 8, 3, 1, 4, 8], [4, 4, 4, 4, 4, 4, 8]],
    '3/4': [[8, 4, 12], [4, 4, 4, 8, 4], [6, 2, 4, 12], [4, 8, 4, 4, 4], [8, 2, 2, 12], [2, 2, 8, 4, 8]],
    '6/8': [[6, 2, 4, 12], [4, 2, 6, 6, 6], [2, 2, 2, 6, 12], [6, 6, 4, 2, 6], [3, 1, 2, 6, 12]]
  };
  // melodic contours (scale degrees from the tonic); the last value is where the phrase rests
  const CONTOURS = [
    [0, 1, 2, 4, 2, 1, 0, -1, 0], [2, 1, 0, 1, 3, 2, 1, 0, 0], [0, 2, 4, 3, 2, 0, 1, 0, 0], [4, 3, 2, 1, 0, 1, 2, 0, 0],
    [0, -1, 0, 2, 1, 3, 2, 0, 0], [2, 4, 3, 2, 1, 0, -1, 0, 0], [4, 5, 4, 2, 3, 1, 2, 0, 0], [0, 4, 3, 2, 3, 4, 5, 4, 2],
    [7, 6, 4, 5, 3, 4, 2, 1, 0], [2, 3, 4, 7, 6, 4, 5, 2, 4], [0, 2, 1, 3, 2, 4, 3, 5, 4], [5, 4, 3, 2, 1, 2, 3, 1, 0]
  ];
  /** the themes of the idea: A (main theme) and B (refrain), each a 2-bar rhythm + contour */
  R.themes = function (opts, meter) {
    const rng = random(opts.seed, 'themes'), rh = RHYTHMS[meter] || RHYTHMS['4/4'];
    const a = { rhythm: rng.pick(rh), degrees: rng.pick(CONTOURS).slice() };
    let b;
    do { b = { rhythm: rng.pick(rh), degrees: rng.pick(CONTOURS).slice() }; } while (b.degrees === a.degrees && rh.length > 1);
    b.degrees = b.degrees.map(d => d + 2);              // the refrain sings higher
    return { a, b };
  };
  // how a phrase of 2 bars is varied along an 8-bar section: a, a (sequence), b (contrast), a (cadence)
  const PHRASE_PLAN = [{ shift: 0 }, { shift: 1, vary: true }, { shift: -1, contrast: true }, { shift: 0, cadence: true }];

  /** one bar of melody: notes { at, dur, pitch } from the theme, the bar's chord and the instrument's register */
  function melodyBar(ctx, H) {
    const { theme, bar, B, beat, lo, hi, center, pcs, scalePcs, key, mode, sectionType, isLastSection, barsInSection } = ctx;
    const scale = mode === 'minor' ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11];
    const phrase = PHRASE_PLAN[Math.floor(bar / 2) % 4], half = bar % 2;
    const lastPhrase = bar >= barsInSection - 2;
    const unit = B / 16;                                  // the rhythms are written in 4/4 sixteenths
    const total = theme.rhythm.reduce((a, b) => a + b, 0), scaleTo = (2 * B) / (total * unit);
    const tonic = H.nearest(center - 3, [key], lo + 2, hi - 7);
    // the ladders the line moves on: chord tones (strong beats, long notes) and scale tones (passing notes)
    const ladder = set => { const l = []; for (let p = lo; p <= hi; p++) if (set.includes(pc(p))) l.push(p); return l; };
    const chordL = ladder(pcs), scaleL = ladder(scalePcs);
    const notes = [];
    let cursor = 0, prev = null, prevDeg = null;
    theme.rhythm.forEach((d, i) => {
      const startTicks = cursor * unit * scaleTo, dur = d * unit * scaleTo;
      cursor += d;
      let degree = theme.degrees[i % theme.degrees.length] + phrase.shift;
      if (phrase.contrast) degree = theme.degrees[0] - (theme.degrees[i % theme.degrees.length] - theme.degrees[0]) + 2;
      if (sectionType === 'bridge') degree -= 2;
      const inBar = Math.floor(startTicks / B + 1e-6) === half;
      const idx = ((degree % 7) + 7) % 7;
      let pitch = tonic + scale[idx] + Math.floor(degree / 7) * 12;
      while (pitch > hi) pitch -= 12;
      while (pitch < lo) pitch += 12;
      const at = startTicks - half * B;
      const strong = inBar && (at % beat === 0 || dur >= beat);
      const L = strong ? chordL : scaleL;
      if (L.length) {
        let k = 0, best = Infinity;
        L.forEach((q, j) => { if (Math.abs(q - pitch) < best) { best = Math.abs(q - pitch); k = j; } });
        pitch = L[k];
        // the line moves where the contour moves: no accidental repeated notes
        if (prev !== null && pitch === prev && prevDeg !== null && degree !== prevDeg) {
          const dir = degree > prevDeg ? 1 : -1;
          pitch = L[clamp(k + dir, 0, L.length - 1)];
          if (pitch === prev) pitch = L[clamp(k - dir, 0, L.length - 1)];
        }
      }
      if (inBar) notes.push({ at, dur, pitch });
      prev = pitch; prevDeg = degree;
    });
    // the last note of a phrase: tonic at the end of the piece / of the theme, the 5th at a half cadence
    const last = notes[notes.length - 1];
    if (last && half === 1) {
      const end = (phrase.cadence || lastPhrase);
      const target = end ? (isLastSection || sectionType === 'chorus' ? key : pcs[0]) : pcs[Math.min(1, pcs.length - 1)];
      last.pitch = H.nearest(last.pitch, [target].concat(end ? [] : pcs), lo, hi);
    }
    H.resolveLine(notes, pcs, beat, lo, hi);
    // resolveLine can land two neighbouring notes on the same chord tone again: the line keeps moving (classical.js)
    if (H.avoidRepeats) H.avoidRepeats(notes, null, pcs, scalePcs, beat, lo, hi);
    return notes;
  }

  /** the lead style: ornaments, runs, trills, double stops… (violin / cello get the full vocabulary) */
  function ornament(notes, ctx, H, rng) {
    const { style, id, B, beat, lo, hi, pcs, scalePcs, mood, bar } = ctx;
    if (style === 'simple' || !notes.length) return notes;
    const scale = []; for (let p = lo - 2; p <= hi + 2; p++) if (scalePcs.includes(pc(p))) scale.push(p);
    const stepFrom = (p, k) => { const i = scale.indexOf(H.nearest(p, scalePcs, lo - 2, hi + 2)); // Reflect the solo violin's run at the edge of its register. Clamping
      // every out-of-range step to the same pitch created up to seven identical attacks.
      if ((id === 'violin' || id === 'soloviolin') && scale.length > 1) {
        const edge = scale.length - 1, step = Math.abs(i + k) % (2 * edge);
        return scale[step <= edge ? step : 2 * edge - step];
      }
      return scale[clamp(i + k, 0, scale.length - 1)]; };
    const bowed = isString(id), out = [];
    const busy = mood === 'climax' || mood === 'building';
    notes.forEach((n, i) => {
      const next = notes[i + 1];
      const long = n.dur >= beat * 2, strong = n.at % beat === 0;
      // VIRTUOSO: a long note becomes a run into the next note, an arpeggio burst, or a trill
      if (style === 'virtuoso' && long && rng.chance(busy ? .9 : .7)) {
        const kind = rng.weighted([['run', 3], ['arp', bowed ? 2 : 1], ['trill', bowed ? 2 : 1]]);
        const hold = Math.max(beat, Math.round(n.dur / 2)), rest = n.dur - hold;
        out.push({ ...n, dur: hold });
        if (kind === 'trill') {                           // trill on the note, closing with a turn
          out[out.length - 1].dur = 0.5;
          for (let t = 0.5, k = 1; t < n.dur - 0.5; t += 0.5, k++) out.push({ at: n.at + t, dur: 0.5, pitch: k % 2 ? stepFrom(n.pitch, 1) : n.pitch, orn: 1 });
          return;
        }
        const count = Math.max(3, Math.min(12, Math.round(rest / 0.5)));
        const step = rest / count;
        const goal = next ? next.pitch : n.pitch + (bowed ? 7 : 5);
        for (let k = 0; k < count; k++) {
          let p;
          if (kind === 'arp') {
            // arpeggio up the chord and back down (bariolage), never stuck on the top note
            const ct = []; for (let q = n.pitch; q <= Math.min(hi + 2, n.pitch + 19); q++) if (pcs.includes(pc(q))) ct.push(q);
            if ((id === 'violin' || id === 'soloviolin') && ct.length < 2) {
              for (let q = n.pitch - 1; q >= lo - 2 && ct.length < 3; --q) if (pcs.includes(pc(q))) ct.push(q);
            }
            const cycle = ct.length > 1 ? ct.concat(ct.slice(1, -1).reverse()) : ct;
            p = cycle[k % cycle.length];
          }
          else { const dir = goal >= n.pitch ? 1 : -1; p = stepFrom(goal, -dir * (count - k)); }
          out.push({ at: n.at + hold + k * step, dur: step, pitch: clamp(p, lo - 2, hi + 2), orn: 1 });
        }
        return;
      }
      // EXPRESSIVE: a grace note from a step below / above into strong long notes, a turn before cadences
      if ((style === 'expressive' || style === 'virtuoso' || (style === 'lyrical' && bowed)) && long && strong && i > 0 && rng.chance(style === 'lyrical' ? .2 : .5)) {
        const turn = !next && rng.chance(.5);
        if (turn) {
          [1, 0, -1].forEach((k, j) => out.push({ at: n.at + j * 0.5, dur: 0.5, pitch: stepFrom(n.pitch, k), orn: 1 }));
          out.push({ ...n, at: n.at + 1.5, dur: n.dur - 1.5 });
        } else {
          out.push({ at: n.at, dur: 0.5, pitch: stepFrom(n.pitch, rng.chance(.6) ? -1 : 1), orn: 1 });
          out.push({ ...n, at: n.at + 0.5, dur: n.dur - 0.5 });
        }
      } else if (style === 'virtuoso' && Math.abs(n.dur - beat) < 1e-6 && n.at % (beat * 2) !== 0 && next && rng.chance(.5)) {
        // filigree: a quarter note on a weak beat becomes two eighths moving toward the next note
        out.push({ ...n, dur: beat / 2 });
        out.push({ at: n.at + beat / 2, dur: beat / 2, pitch: stepFrom(next.pitch, next.pitch >= n.pitch ? -1 : 1), orn: 1 });
      } else out.push(n);
      // double stop (a third / sixth below) on long notes of bowed strings and piano at cadences or climaxes
      const last = out[out.length - 1];
      if ((style === 'expressive' || style === 'virtuoso') && long && (busy || !next) && (bowed || id === 'piano') && rng.chance(bowed ? .5 : .35)) {
        const below = H.nearest(last.pitch - (rng.chance(.5) ? 4 : 9), pcs.filter(t => t !== pc(last.pitch)), lo - 5, last.pitch - 3);
        if (below < last.pitch) out.push({ at: last.at, dur: last.dur, pitch: below, dbl: 1 });
      }
    });
    // the piano doubles its melody in octaves at the climax
    if (id === 'piano' && mood === 'climax') out.slice().forEach(n => { if (!n.orn && !n.dbl && n.pitch - 12 >= lo - 12) out.push({ ...n, pitch: n.pitch - 12, dbl: 1 }); });
    void bar;
    return out;
  }

  /* ===================================================== ACCOMPANIMENT == */
  /** the notes a chord gives in a register: bass (near the previous bass) + chord tones above it */
  function voicing(ctx, H, state, regKey) {
    const { chord, pcs, id } = ctx;
    const reg = CONFIG.register[id][regKey] || CONFIG.register[id].acc;
    const bassReg = CONFIG.register[id].bass || reg;
    const root = chord.bass ?? chord.root;
    const bass = H.nearest(state.bass ?? (bassReg[0] + bassReg[1]) / 2, [root], bassReg[0], bassReg[1]);
    state.bass = bass;
    const top = Math.min(reg[1], ctx.ceiling - 3);
    const tones = [];
    for (let p = Math.max(bass + 3, reg[0]); p <= top; p++) if (pcs.includes(pc(p))) tones.push(p);
    return { bass, tones: tones.length ? tones : [bass + 12] };
  }
  /** notes ring (sustain pedal / let ring) until the same pitch plays again or the bar ends */
  function ring(notes, B) {
    notes.forEach(n => { const again = notes.find(m => m !== n && m.pitch === n.pitch && m.at > n.at); n.dur = Math.max(n.dur, (again ? again.at : B) - n.at); });
    return notes;
  }
  /** keyboard / harp accompaniment patterns */
  function keyboardPattern(pattern, ctx, H, state) {
    const { B, beat, density, vel } = ctx;
    const { bass, tones } = voicing(ctx, H, state, 'acc');
    const out = [], add = (at, dur, pitch, v = vel, tech) => { if (at < B && pitch !== undefined) out.push({ at, dur: Math.min(dur, B - at), pitch, vel: v, tech }); };
    const t3 = tones.slice(0, 3), step = density < .5 ? 4 : 2, triple = B === 12;
    const arp = (seq, st, ringIt = true) => { const n = []; for (let at = 0, i = 0; at < B; at += st, i++) n.push({ at, dur: st, pitch: seq[i % seq.length], vel: vel - (i ? 4 : -4) }); out.push(...(ringIt ? ring(n, B) : n)); };
    const wide = () => { const s = [bass]; tones.forEach(t => { if (t - s[s.length - 1] >= 3 && s.length < 6) s.push(t); }); return s; };
    // glissandos and cascades are gestures, not wallpaper: at phrase starts only
    if (pattern === 'gliss' && ctx.bar % 4 !== 0) pattern = 'rolled';
    if (pattern === 'cascade' && ctx.bar % 2 === 1) pattern = ctx.id === 'harp' ? 'rolling' : 'flowing';
    switch (pattern) {
      case 'flowing': { const s = wide(); arp(s.concat(s.slice(1, -1).reverse()), triple ? 2 : step); break; }
      case 'wave': { const s = wide(); arp(s.concat(s.slice(1, -1).reverse()), 2); break; }
      case 'rolling': { const s = wide(); arp(s, ctx.mood === 'climax' ? 1 : 2); break; }
      case 'alberti': add(0, B, bass, vel + 2); arp([t3[0], t3[2] ?? t3[0], t3[1] ?? t3[0], t3[2] ?? t3[0]], 2, false); break;
      case 'ballad': add(0, B / 2, bass, vel + 4); add(B / 2, B / 2, bass, vel); for (let at = 2; at < B; at += 2) t3.forEach(p => add(at, 1.8, p, vel - 6)); break;
      case 'block': for (let at = 0; at < B; at += triple ? B : B / 2) { add(at, triple ? B : B / 2, bass, vel + 2); t3.forEach(p => add(at, triple ? B : B / 2, p, vel - 3)); } break;
      case 'rolled': case 'arpeggiando': {
        const s = wide(); const hits = triple || density < .5 ? [0] : [0, B / 2];
        hits.forEach(h => s.forEach((p, i) => add(h + i * 0.25, (hits.length > 1 ? B / 2 : B) - i * 0.25, p, vel - i * 2, ctx.id === 'harp' ? undefined : undefined)));
        break;
      }
      case 'waltz': {
        // 3/4: bass – chord – chord · 4/4: bass – chord – fifth – chord
        if (triple) { add(0, beat, bass, vel + 4); [beat, beat * 2].forEach(at => t3.forEach(p => add(at, beat * .9, p, vel - 6))); }
        else {
          const fifth = H.nearest(bass + 7, ctx.pcs, bass + 5, bass + 8);
          [0, B / 2].forEach((h, k) => { add(h, beat, k ? fifth : bass, vel + 4); t3.forEach(p => add(h + beat, beat * .9, p, vel - 6)); });
        }
        break;
      }
      case 'ostinato': { add(0, B, bass, vel); const cell = [t3[0], t3[2] ?? t3[1] ?? t3[0], t3[1] ?? t3[0]]; arp(cell, 2, false); break; }
      case 'octaves': add(0, B / 2, bass, vel + 4); add(0, B / 2, bass + 12, vel); t3.forEach(p => add(B / 2, B / 2, p, vel - 4)); { const fifth = H.nearest(bass + 7, ctx.pcs, bass + 3, bass + 9); add(B / 2, B / 2, fifth <= tones[0] ? fifth : bass, vel); } break;   // a chord tone (inversions too)
      case 'cascade': { const s = wide(); const up = s.concat(s.slice(1).map(p => p + 12).filter(p => p <= CONFIG.register[ctx.id].acc[1] + 7)); arp(up.concat(up.slice(1, -1).reverse()), 1); break; }
      case 'gliss': {
        // a quick glissando (harp: the strings swept) up to a chord tone, then a rolled chord
        const scale = []; for (let p = bass + 5; p <= (tones[tones.length - 1] || bass + 24); p++) if (ctx.scalePcs.includes(pc(p))) scale.push(p);
        const run = scale.slice(-8); run.forEach((p, i) => add(i * 0.25, 0.4, p, vel - 8 + i, { harpRun: true }));
        const s = wide(); s.forEach((p, i) => add(beat + i * 0.25, B - beat - i * 0.25, p, vel - i * 2));
        break;
      }
      case 'bassbroken': add(0, B, bass, vel + 3); for (let at = beat / 2, i = 0; at < B; at += 2, i++) add(at, 2, t3[i % t3.length], vel - 4); ring(out, B); break;
      case 'bisbig': { add(0, B, bass, vel); const pair = [t3[t3.length - 1], t3[Math.max(0, t3.length - 2)]]; for (let at = 0, i = 0; at < B; at += 1, i++) add(at, 1, pair[i % 2], vel - 14 + (i % 4 === 0 ? 4 : 0)); break; }
      default: { const s = wide(); arp(s, step); }
    }
    return out;
  }
  /** classical-guitar right-hand patterns on a real chord shape (thumb on the bass strings) */
  function guitarPattern(pattern, ctx, H) {
    const { B, beat, vel, chord } = ctx;
    const shape = H.guitarShape(chord, 5).filter(n => n.pitch < ctx.ceiling - 2);
    if (!shape.length) return [];
    const p = shape[0], treble = shape.slice(1), out = [];
    const t = k => treble[Math.min(k, treble.length - 1)] || p;
    const add = (at, dur, n, v = vel, tech) => { if (at < B && n) out.push({ at, dur: Math.min(dur, B - at), pitch: n.pitch, string: n.string, fret: n.fret, vel: v, tech }); };
    const alt = shape.find(n => n !== p && n.string <= 2 && n.pitch !== p.pitch) || p;
    switch (pattern) {
      case 'pimami': {
        // eighth notes: p-i-m-a-m-i (3/4, 6/8) · p-i-m-a-m-i-m-i (4/4)
        const seq = B === 12 ? [p, t(0), t(1), t(2), t(1), t(0)] : [p, t(0), t(1), t(2), t(1), t(0), t(1), t(0)];
        seq.forEach((n, i) => add(i * 2, 2, n, i ? vel - 5 : vel + 3));
        break;
      }
      case 'travis': for (let at = 0, k = 0; at < B; at += beat, k++) { add(at, beat, k % 2 ? alt : p, vel + 2); add(at + beat / 2, beat / 2, t(1 + (k % 2)), vel - 6); } break;
      case 'tremolo': for (let at = 0; at < B; at += beat) { add(at, beat / 4, p, vel + 2); add(at + beat / 4, beat * 3 / 4, t(treble.length - 1), vel - 8, { trem: true }); } break;
      case 'block': [0, B / 2].forEach(h => { add(h, B / 2, p, vel + 2); [t(0), t(1), t(2)].forEach(n => add(h, B / 2, n, vel - 4)); }); break;
      case 'bassChords': add(0, beat, p, vel + 3); for (let at = beat; at < B; at += beat) [t(0), t(1), t(2)].forEach(n => add(at, beat * .8, n, vel - 6)); break;
      default: { const seq = [p, t(0), t(1), t(2)]; for (let at = 0, i = 0; at < B; at += 2, i++) add(at, 2, seq[i % 4], i % 4 ? vel - 5 : vel + 3); }
    }
    return ring(out, B);
  }
  /** bowed-string accompaniment: one voice per instrument, voice-led from bar to bar */
  function stringPattern(pattern, ctx, H, state) {
    const { B, beat, vel, pcs, chord, id } = ctx;
    const reg = CONFIG.register[id].acc;
    const order = { violin: 2, violin2: 1, viola: 0, cello: -1 }[id] ?? 0;
    const want = order < 0 ? [chord.bass ?? chord.root] : [pcs[Math.min(pcs.length - 1, order + 1)], pcs[order % pcs.length]];
    const pitch = H.nearest(state.pad ?? (reg[0] + reg[1]) / 2, want, reg[0], Math.min(reg[1], ctx.ceiling - 2));
    state.pad = pitch;
    const out = [], add = (at, dur, p, tech, v = vel) => { if (at < B) out.push({ at, dur: Math.min(dur, B - at), pitch: p, vel: v, tech }); };
    switch (pattern) {
      case 'pulse': for (let at = 0; at < B; at += 2) add(at, 1.8, pitch, { arco: true }, vel - (at % beat ? 6 : 0)); break;
      case 'pizz': for (let at = order < 0 ? 0 : beat; at < B; at += order < 0 ? B / 2 : beat * 2) add(at, beat, pitch, { pizz: true }, vel + 6); break;
      case 'broken': { const ct = []; for (let p = reg[0]; p <= Math.min(reg[1], ctx.ceiling - 2); p++) if (pcs.includes(pc(p))) ct.push(p); const s = ct.slice(Math.max(0, ct.indexOf(pitch) - 1), ct.indexOf(pitch) + 3); for (let at = 0, i = 0; at < B; at += 2, i++) add(at, 2, s[i % s.length] ?? pitch, { arco: true }, vel - 4); break; }
      case 'tremolo': add(0, B, pitch, { trem: true, arco: true }, vel - 4); break;
      default: add(0, B, pitch, { arco: true });
    }
    return out;
  }
  /** a bass line: root on the downbeat, the fifth / an approach note on the half bar */
  function bassLine(ctx, H, state) {
    const { B, beat, vel, chord, id, pcs } = ctx;
    const reg = CONFIG.register[id].bass || CONFIG.register[id].acc;
    const root = H.nearest(state.bass ?? (reg[0] + reg[1]) / 2, [chord.bass ?? chord.root], reg[0], reg[1]);
    state.bass = root;
    const tech = isString(id) ? { arco: true } : undefined, out = [{ at: 0, dur: B === 12 ? B : B / 2, pitch: root, vel: vel + 4, tech }];
    if (B !== 12) out.push({ at: B / 2, dur: B / 2, pitch: H.nearest(root + 7, pcs, reg[0], reg[1]), vel, tech });
    void beat;
    return out;
  }
  /** a countermelody: guide tones (3rd / 7th) moving by step, slower than the melody */
  function counterLine(ctx, H, state, leadNotes) {
    const { B, beat, vel, pcs, id, chord, scalePcs } = ctx;
    const reg = CONFIG.register[id].acc;
    const leadLow = leadNotes.length ? Math.min(...leadNotes.map(n => n.pitch)) : Infinity;
    const top = Math.min(reg[1], leadLow - 3, ctx.ceiling);
    const third = pc(chord.root + chord.intervals[1]);
    const a = H.nearest(state.counter ?? (reg[0] + top) / 2, [third], reg[0], Math.max(reg[0], top));
    const b = H.nearest(a + (state.dir || 1) * 2, scalePcs, reg[0], Math.max(reg[0], top));
    state.dir = (b > reg[1] - 4 ? -1 : b < reg[0] + 4 ? 1 : state.dir || 1);
    const end = H.nearest(b, pcs, reg[0], Math.max(reg[0], top));
    state.counter = end;
    const tech = isString(id) ? { arco: true } : undefined;
    const out = [{ at: 0, dur: B / 2 + (B === 12 ? beat : 0), pitch: a, vel, tech }, { at: B / 2 + (B === 12 ? beat : 0), dur: B / 2 - (B === 12 ? beat : 0), pitch: end, vel: vel - 3, tech }];
    return out.filter(n => n.pitch <= top || top < reg[0]);
  }

  /* ============================================================ ARRANGE == */
  /**
   * Write every part of the song.
   *   helpers (from classical.js): nearest, barScale, resolveLine, guitarShape, assignPart, chordReader
   */
  R.arrange = function (song, opts, style, sections, H) {
    const plan = R.settings(opts, style);
    const B = SDAW.barTicks(song), beat = plan.meter === '6/8' ? 6 : B === 12 ? 4 : 4;
    const findChord = H.chordReader(song, opts);
    const themes = R.themes(opts, plan.meter);
    const tracks = new Map(song.tracks.map(t => [t.styleTrack, t]));
    const ids = plan.ids.filter(id => tracks.has(id));
    const states = new Map(ids.map(id => [id, {}]));
    const rngFor = (purpose) => random(opts.seed, purpose);
    const lastIndex = sections.length - 1;
    const chorusCount = sections.filter(s => s.type === 'chorus').length;
    let chorusSeen = 0;
    const leaders = [plan.lead, plan.second, ...ids.filter(id => id !== plan.lead && id !== plan.second && plan.role[id] !== 'rest' && plan.role[id] !== 'bass')].filter(Boolean);

    sections.forEach((section, si) => {
      if (section.type === 'chorus') chorusSeen++;
      // CHARACTER of the section
      const autoMood = { intro: 'calm', verse: 'tender', pre: 'building', chorus: chorusSeen === chorusCount && chorusCount > 1 ? 'climax' : 'flowing', bridge: 'calm', solo: 'flowing', outro: 'calm' }[section.type] || 'flowing';
      const pickMood = plan.mood[section.name] && plan.mood[section.name] !== 'auto' ? plan.mood[section.name] : autoMood;
      const mood = CONFIG.mood[pickMood] ? pickMood : 'flowing';
      // WHO SINGS the melody here
      const sel = plan.sections[section.name] || plan.sections[section.type] || 'auto';
      let leader = plan.lead, mode = plan.interaction;
      if (ids.includes(sel)) { leader = sel; mode = 'solo'; }
      else if (['dialogue', 'duet', 'tutti', 'accomp'].includes(sel)) mode = sel;
      else if (plan.interaction === 'rotate' && section.type !== 'intro' && section.type !== 'outro') leader = leaders[si % Math.max(1, leaders.length)] || plan.lead;
      else if (plan.interaction === 'duet' && !['chorus', 'solo'].includes(section.type)) mode = 'solo';       // the duet blooms in the refrains
      else if (plan.interaction === 'canon' && section.type === 'verse' && si < 2) mode = 'solo';             // the theme is heard alone first
      const second = leader === plan.lead ? plan.second : plan.lead;
      const theme = ['chorus', 'pre'].includes(section.type) ? themes.b : themes.a;
      const intro = section.type === 'intro', isLastSection = si === lastIndex;
      if (intro && plan.introCharacter !== 'cantabile' && plan.introCharacter !== 'dialogue') mode = 'accomp';

      for (let bar = 0; bar < section.length; bar++) {
        const tick = (section.start + bar) * B;
        const chord = findChord(tick);
        const pcs = chord.intervals.map(n => pc(n + chord.root));
        const scalePcs = H.barScale(opts.mode, opts.key, pcs);
        const final = isLastSection && bar === section.length - 1;
        const rng = rngFor('bar/' + si + '/' + bar);
        // the intro: one instrument, gradual entrances or everybody (accompanying)
        const order = [plan.opening, ...ids.filter(id => id !== plan.opening)];
        const playing = !intro ? ids : plan.intro === 'solo' ? [plan.opening]
          : plan.intro === 'gradual' ? order.slice(0, 1 + Math.floor(bar * order.length / Math.max(1, section.length))) : ids;
        // dialogue: the lead and the second voice take turns every two bars
        const turn = mode === 'dialogue' && second && Math.floor(bar / 2) % 2 === 1;
        const singer = mode === 'accomp' ? null : turn ? second : leader;
        const vel = CONFIG.mood[mood];
        const crescendo = mood === 'building' ? Math.round(bar * 8 / Math.max(1, section.length - 1)) : 0;
        const leadNotes = [];   // the melody of this bar (the others keep out of its way)

        const ctxOf = (id, extra) => {
          const reg = CONFIG.register[id];
          const lift = mood === 'climax' ? 3 : mood === 'calm' ? -2 : 0;
          return Object.assign({
            id, B, beat, chord, pcs, scalePcs, key: opts.key, mode: opts.mode, bar, barsInSection: section.length, sectionType: section.type,
            isLastSection, lo: reg.lead[0], hi: reg.lead[1], center: Math.round((reg.lead[0] + reg.lead[1]) / 2) + lift,
            ceiling: Infinity, density: (opts.density ?? .55) * vel.density, mood, style: plan.leadStyle,
            vel: vel.acc + crescendo
          }, extra || {});
        };

        // 1) the MELODY (the singer, and the second voice in duet / canon / tutti)
        const melodyOf = (id, offset = 0, from = null) => {
          const c = ctxOf(id, { theme });
          let notes = from ? from.map(n => ({ ...n })) : melodyBar(c, H);
          if (from) {
            // a second voice: the same line a third / sixth below, or an octave lower for canon / tutti
            notes.forEach(n => {
              n.at += offset;
              const target = n.pitch - (mode === 'duet' ? (rng.chance(.5) ? 3 : 4) : 12);
              n.pitch = H.nearest(target, n.at % beat === 0 || n.dur >= beat ? pcs : scalePcs, c.lo - 12, c.hi);
              while (n.pitch < CONFIG.register[id].acc[0]) n.pitch += 12;
              while (n.pitch > c.hi) n.pitch -= 12;
            });
            notes = notes.filter(n => n.at < B).map(n => ({ ...n, dur: Math.min(n.dur, B - n.at) }));
          } else notes = ornament(notes, c, H, rng);
          const v = CONFIG.mood[mood].lead + crescendo + (from ? -8 : 0);
          return notes.map(n => ({ at: n.at, dur: n.dur, pitch: n.pitch, voice: 1, vel: clamp(Math.round(v + (n.at === 0 ? 4 : 0) - (n.orn ? 8 : 0) - (n.dbl ? 10 : 0) + rng.int(-3, 3)), 30, 110),
            tech: isString(id) ? { arco: true } : id === 'guitar' && n.dur >= beat * 2 && plan.pattern.guitar === 'tremolo' ? { trem: true } : {} }));
        };
        const parts = new Map();
        if (singer && playing.includes(singer) && !final) {
          const line = melodyOf(singer);
          parts.set(singer, line);
          leadNotes.push(...line);
          if (second && playing.includes(second) && second !== singer) {
            if (mode === 'duet') parts.set(second, melodyOf(second, 0, line));
            if (mode === 'canon') parts.set(second, melodyOf(second, B / 2, melodyBar(ctxOf(second, { theme }), H).map(n => ({ ...n, pitch: n.pitch }))));
          }
          if (mode === 'tutti') ids.filter(id => id !== singer && playing.includes(id) && plan.role[id] !== 'rest' && plan.role[id] !== 'bass' && (isString(id) || id === 'harp'))
            .forEach(id => parts.set(id, melodyOf(id, 0, line)));
        }
        const melodyLow = leadNotes.length ? Math.min(...leadNotes.map(n => n.pitch)) : Infinity;

        // 2) every other instrument plays its role
        ids.forEach(id => {
          if (!playing.includes(id)) return;
          const track = tracks.get(id), state = states.get(id);
          let role = plan.role[id];
          if (role === 'rest' && id !== singer) return;
          let notes = parts.get(id) || [];
          const ownMelody = parts.has(id) && id === singer;
          // everybody else stays under the melody (a cello melody lets the upper strings sit above it)
          const above = singer === 'cello' && ['violin', 'violin2'].includes(id);
          const c = ctxOf(id, { ceiling: ownMelody ? melodyLow - 2 : above ? Infinity : Math.max(48, melodyLow - 1) });
          if (final) {
            notes = finalBar(id, c, H, state, plan, id === leader);
          } else if (ownMelody) {
            // melody + its own accompaniment (piano, harp, guitar playing alone or leading)
            const selfAcc = role === 'solo' || (CONFIG.selfAccompanying.includes(id) && !ids.some(o => o !== id && CONFIG.selfAccompanying.includes(o) && playing.includes(o)));
            if (selfAcc) notes = notes.concat(accompany(id, plan.pattern[id], { ...c, ceiling: melodyLow - 2 }, H, state));
          } else if (parts.has(id)) {
            // second voice in duet / canon / tutti: nothing else to add
          } else {
            if (role === 'second' || role === 'lead' || role === 'solo') {
              // a melodic instrument that is not singing now: an answer in the gaps, else accompaniment
              role = CONFIG.selfAccompanying.includes(id) ? 'accomp' : mode === 'dialogue' ? 'counter' : 'pad';
              if (mode === 'dialogue' && !turn && id === second && leadNotes.length) {
                const gap = leadNotes.reduce((g, n) => Math.max(g, n.at + n.dur), 0) < B - beat ? 0 : longestHold(leadNotes, beat);
                if (gap) notes = answer(id, c, H, gap, leadNotes);
              }
            }
            if (!notes.length) {
              if (role === 'accomp') notes = accompany(id, plan.pattern[id], c, H, state);
              else if (role === 'bass') notes = bassLine(c, H, state);
              else if (role === 'counter') notes = section.type === 'verse' && bar < 2 ? stringPattern('sustain', c, H, state) : counterLine(c, H, state, leadNotes);
              else if (role === 'pad') notes = isString(id) ? stringPattern(['chorus', 'pre'].includes(section.type) && plan.pattern[id] !== 'auto' ? plan.pattern[id] : 'sustain', c, H, state) : accompany(id, 'rolled', c, H, state);
              // strings that accompany play their pattern; in calm sections they sustain
              if (role === 'accomp' && isString(id) && mood === 'calm') notes = stringPattern('sustain', c, H, state);
            }
          }
          notes = followHarmony(notes, song, tick, { ...c, low: c.lo - 24, high: c.hi, length: B }, H);
          notes.forEach(n => { n.voice = n.voice || 2; n.vel = clamp(Math.round(n.vel ?? c.vel), 25, 112); });
          if (isString(id)) notes.forEach(n => { n.tech = n.tech && (n.tech.pizz || n.tech.trem || n.tech.arco || n.tech.stacc) ? n.tech : { arco: true }; });
          if (ownMelody && id === 'violin' && !final) SDAW.melodyFlow?.violin(track, notes, song, tick, B, c);
          H.assignPart(track, notes, song, section, bar, B);
        });
      }
    });
    SDAW.fixSongStrings(song);
  };

  /**
   * Retune the notes when the chord changes inside the bar (progressions with two chords a bar):
   * sustained / accompaniment notes move to the new chord, short melody notes keep passing.
   */
  function followHarmony(notes, song, tick, context, H) {
    const B = context.length;
    const changes = song.chords.filter(c => c.tick > tick && c.tick < tick + B)
      .map(c => ({ at: c.tick - tick, chord: SDAW.parseChord(c.name) })).filter(c => c.chord);
    if (!changes.length) return notes;
    const segments = [{ at: 0, chord: context.chord }, ...changes];
    const out = [];
    notes.forEach(note => {
      const end = Math.min(B, note.at + note.dur);
      const cuts = [note.at, ...changes.map(c => c.at).filter(at => at > note.at && at < end), end];
      let previous;
      for (let i = 0; i < cuts.length - 1; i++) {
        const at = cuts[i], dur = cuts[i + 1] - at;
        const active = segments.filter(c => c.at <= at).pop();
        let pitch = note.pitch;
        if (active.at > 0) {
          const pcs = active.chord.intervals.map(n => (n + active.chord.root) % 12);
          const tones = note.voice !== 1 || dur >= context.beat ? pcs : H.barScale(context.mode, context.key, pcs);
          pitch = H.nearest(pitch, tones, context.low, context.high + 12);
        }
        if (previous && previous.pitch === pitch && Math.abs(previous.at + previous.dur - at) < 1e-6) previous.dur += dur;
        else {
          const next = { ...note, at, dur, pitch, tech: note.tech ? { ...note.tech } : undefined };
          if (pitch !== note.pitch) { delete next.string; delete next.fret; }
          out.push(next); previous = next;
        }
      }
    });
    return out;
  }
  R.followHarmony = followHarmony;

  /** accompaniment of an instrument with its pattern */
  function accompany(id, pattern, c, H, state) {
    if (id === 'guitar') return guitarPattern(pattern, c, H);
    if (isString(id)) return stringPattern(pattern, c, H, state);
    return keyboardPattern(pattern, c, H, state);
  }
  function longestHold(notes, beat) {
    const n = notes.slice().sort((a, b) => b.dur - a.dur)[0];
    return n && n.dur >= beat * 2 ? { at: n.at + beat, dur: n.dur - beat } : 0;
  }
  /** a short answer of the second voice while the lead holds a long note (call and response) */
  function answer(id, c, H, gap, leadNotes) {
    const reg = CONFIG.register[id].acc;
    const lead = leadNotes.find(n => n.at <= gap.at && n.at + n.dur >= gap.at) || leadNotes[0];
    const scale = []; for (let p = reg[0]; p <= reg[1] + 7; p++) if (c.scalePcs.includes(pc(p))) scale.push(p);
    const start = scale.indexOf(H.nearest(lead.pitch - 9, c.scalePcs, reg[0], reg[1] + 7));
    const n = Math.max(2, Math.min(4, Math.floor(gap.dur / 2)));
    const out = [];
    for (let k = 0; k < n; k++) out.push({ at: gap.at + k * 2, dur: k === n - 1 ? gap.dur - k * 2 : 2, pitch: scale[clamp(start + k, 0, scale.length - 1)], vel: c.vel + 6, tech: isString(id) ? { arco: true } : undefined });
    out[out.length - 1].pitch = H.nearest(out[out.length - 1].pitch, c.pcs, reg[0], reg[1] + 7);
    return out.filter(x => x.dur > 0.4);
  }
  /** the last bar: the final chord, the way the ending was chosen */
  function finalBar(id, c, H, state, plan, isLeader) {
    const { B, pcs, key } = c, reg = CONFIG.register[id], out = [];
    const tonic = key, v = c.vel;
    if (isLeader) {
      const top = H.nearest(c.center, [tonic], reg.lead[0], reg.lead[1]);
      out.push({ at: 0, dur: B, pitch: top, vel: v + 14, tech: isString(id) ? { arco: true } : undefined });
      if (!CONFIG.selfAccompanying.includes(id)) return out;
    }
    if (id === 'guitar') return H.guitarShape(c.chord, 5).map((n, i) => ({ at: i * 0.2, dur: B - i * 0.2, pitch: n.pitch, string: n.string, fret: n.fret, vel: v - i, tech: { strum: 'down' } }));
    if (isString(id)) {
      const want = id === 'cello' ? [tonic] : pcs;
      return out.concat([{ at: 0, dur: B, pitch: H.nearest(state.pad ?? state.bass ?? (reg.acc[0] + reg.acc[1]) / 2, want, reg.acc[0], reg.acc[1]), vel: v, tech: { arco: true } }]);
    }
    // piano / harp: a rolled chord, a rising arpeggio or (harp) a glissando into the chord
    const { bass, tones } = voicing({ ...c, ceiling: isLeader ? out[0].pitch - 2 : Infinity }, H, state, 'acc');
    const s = [bass, ...tones.filter((t, i) => i % 2 === 0 || tones.length < 4)];
    if (plan.ending === 'gliss' && id === 'harp') {
      const scale = []; for (let p = bass; p <= s[s.length - 1] + 12; p++) if (c.scalePcs.includes(pc(p))) scale.push(p);
      scale.slice(-12).forEach((p, i) => out.push({ at: i * 0.25, dur: 0.4, pitch: p, vel: v - 6 + i, tech: { harpRun: true } }));
      s.forEach((p, i) => out.push({ at: 3 + i * 0.2, dur: B - 3 - i * 0.2, pitch: p, vel: v }));
    } else if (plan.ending === 'arpeggio') {
      s.concat(s.slice(1).map(p => p + 12)).forEach((p, i) => out.push({ at: i * 0.5, dur: B - i * 0.5, pitch: p, vel: v - i }));
    } else s.forEach((p, i) => out.push({ at: i * 0.25, dur: B - i * 0.25, pitch: p, vel: v - i }));
    return out;
  }

  /** building blocks shared with the Symphonic arranger (symphonic.js) */
  R.engine = { melodyBar, ornament, followHarmony, ring, keyboardPattern, guitarPattern, harmonyLibrary };

  /* ============================================================ PANEL == */
  /**
   * The controls of the style in the Full Song panel.
   *   parent   column 2 (ensemble, roles, melody)      sections   column 3 (the form, part by part)
   */
  R.controls = function (parent, sectionColumn, opts, style, sections, row, render) {
    const { el } = SDAW;
    R.prepare(opts, style);
    const c = opts.chamber, plan = R.settings(opts, style);
    const select = (choices, value, set, redraw = true, help) => el('select', {
      'data-help': help || null, onchange: e => { set(e.target.value); if (redraw) render(); }
    }, choices.map(([v, h]) => el('option', { value: v, selected: v === value ? true : null }, h)));
    const name = id => CONFIG.names[id];
    const on = plan.ids;

    /* ---- 1. ensemble ---- */
    parent.append(el('div', { class: 'ag-sub', 'data-help': 'Choose a ready-made group, or switch the instruments on and off one by one (Custom).' }, '1 · Ensemble'));
    parent.append(row('Group', select([['auto', 'Vary with each idea'], ...CONFIG.presets.map(([id, label]) => [id, label]), ['custom', 'Custom (choose below)']],
      c.ensemble, v => { c.ensemble = v; R.prepare(opts, style); })));
    parent.append(el('div', { class: 'rm-instruments' }, CONFIG.instruments.map(id => el('label', { class: 'rm-inst' + (opts.tracks[id]?.on ? ' on' : '') }, [
      el('input', { type: 'checkbox', checked: opts.tracks[id]?.on ? true : null, onchange: e => {
        c.ensemble = 'custom'; opts.tracks[id].on = e.target.checked;
        if (!CONFIG.instruments.some(x => opts.tracks[x]?.on)) opts.tracks[id].on = true;     // at least one instrument
        render();
      } }), name(id)]))));
    parent.append(el('p', { class: 'st-note', style: { marginTop: '4px' } }, on.length + ' instrument' + (on.length === 1 ? '' : 's') + ' · this idea: ' +
      (plan.lead ? name(plan.lead) + ' leads' : '—') + (plan.second ? ', ' + name(plan.second) + ' answers' : '') + ' · ' +
      R.INTERACTIONS.find(([v]) => v === plan.interaction)[1].toLowerCase()));

    /* ---- 2. roles and patterns ---- */
    parent.append(el('div', { class: 'ag-sub', 'data-help': 'For every instrument: what it plays and how. Auto = the arranger decides with the idea (one main accompanist, the others lighter).' }, '2 · Roles and patterns'));
    on.forEach(id => {
      const roles = R.ROLES.filter(([r]) => r !== 'solo' || CONFIG.selfAccompanying.includes(id)).filter(([r]) => r !== 'bass' || id !== 'violin' && id !== 'violin2');
      const resolved = plan.role[id], pat = plan.pattern[id];
      parent.append(row(name(id), el('div', { class: 'rm-pair' }, [
        select(roles.map(([v, l]) => [v, v === 'auto' ? 'Auto · ' + (R.ROLES.find(([r]) => r === resolved)?.[1] || '').toLowerCase() : l]), c.role[id] || 'auto', v => { c.role[id] = v; }, true, 'What ' + name(id) + ' plays'),
        select(patternList(id).map(([v, l]) => [v, v === 'auto' ? 'Auto · ' + (patternList(id).find(([p]) => p === pat)?.[1] || '').toLowerCase() : l]), c.pattern[id] || 'auto', v => { c.pattern[id] = v; }, false, 'How ' + name(id) + ' accompanies (pattern / technique)')
      ])));
    });

    /* ---- 3. melody ---- */
    parent.append(el('div', { class: 'ag-sub' }, '3 · Melody'));
    parent.append(row('Lead', select([['auto', 'Auto · ' + (plan.lead ? name(plan.lead) : '—')], ...on.map(id => [id, name(id)])], c.lead, v => { c.lead = v; })));
    if (on.length > 1) parent.append(row('Second voice', select([['auto', 'Auto · ' + (plan.second ? name(plan.second) : 'none')], ['none', 'None'], ...on.filter(id => id !== plan.lead).map(id => [id, name(id)])], c.second, v => { c.second = v; })));
    if (on.length > 1) parent.append(row('Together', select(R.INTERACTIONS.map(([v, l]) => [v, v === 'auto' ? 'Auto · ' + R.INTERACTIONS.find(([i]) => i === plan.interaction)[1].toLowerCase() : l]), c.interaction, v => { c.interaction = v; })));
    parent.append(row('Lead style', select(R.LEAD_STYLES.map(([v, l]) => [v, v === 'auto' ? 'Auto · ' + R.LEAD_STYLES.find(([s]) => s === plan.leadStyle)[1].toLowerCase() : l]), c.leadStyle, v => { c.leadStyle = v; }, true,
      'Lyrical = long singing lines · Expressive = grace notes, turns and double stops · Virtuoso = scale runs, arpeggio bursts and trills (prodigious violin) · Simple = a plain pop tune')));
    parent.append(row('Harmony', select([['auto', 'Auto · ' + R.harmonicFamilies.find(([h]) => h === plan.harmony)[1].toLowerCase()], ...R.harmonicFamilies], c.harmony || 'auto', v => { c.harmony = v; })));
    parent.append(row('Meter', select([['4/4', '4/4'], ['3/4', '3/4 (waltz)'], ['6/8', '6/8 (barcarolle)']], c.meter, v => { c.meter = v; }, false)));

    /* ---- sections (column 3) ---- */
    sectionColumn.append(el('div', { class: 'ag-sub', 'data-help': 'Each part of the form: who carries the melody and its character. Auto = follows the melody settings.' }, '4 · Song sections'));
    sectionColumn.append(row('Intro', el('div', { class: 'rm-pair' }, [
      select([['auto', 'Auto · ' + R.introCharacters.find(([i]) => i === plan.introCharacter)[1].toLowerCase()], ...R.introCharacters], c.introCharacter, v => { c.introCharacter = v; }, true, 'How the piece opens'),
      select([['auto', 'Auto · ' + plan.intro], ['solo', 'One instrument'], ['gradual', 'Gradual entrances'], ['ensemble', 'Everybody']], c.intro, v => { c.intro = v; }, true, 'Who plays in the intro')
    ])));
    if (on.length > 1) sectionColumn.append(row('Opens', select([['auto', 'Auto · ' + name(plan.opening)], ['lead', 'The lead'], ...on.map(id => [id, name(id)])], c.opening, v => { c.opening = v; })));
    sectionColumn.append(row('Ending', select(R.ENDINGS.map(([v, l]) => [v, v === 'auto' ? 'Auto · ' + R.ENDINGS.find(([e]) => e === plan.ending)[1].toLowerCase() : l]), c.ending, v => { c.ending = v; })));
    const leadChoices = [...R.SECTION_LEADS.filter(([v]) => on.length > 1 || !['dialogue', 'duet', 'tutti'].includes(v)), ...on.map(id => [id, name(id) + ' leads'])];
    sections.filter(s => s.type !== 'intro').forEach(s => {
      sectionColumn.append(row(s.name.replace(/\s*\(.*\)$/, ''), el('div', { class: 'rm-pair' }, [
        select(leadChoices, c.sections[s.name] || 'auto', v => { c.sections[s.name] = v; }, false, 'Who carries the melody in ' + s.name),
        select(R.MOODS, c.mood[s.name] || 'auto', v => { c.mood[s.name] = v; }, false, 'Character of ' + s.name)
      ])));
    });
  };
})(window.SDAW);
