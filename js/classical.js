/* Chamber composition for Auto Generate Full Song. All themes are generated. */
(function (SDAW) {
  'use strict';

  const C = SDAW.classical = {};
  const profiles = {
    bach: {
      name: 'Bach · Baroque invention', tempo: [76, 132, 108], mode: 'major', lead: 'piano', interaction: 'imitation',
      notes: [0, 1, 2, 0, 3, 2, 1, -1], rhythm: [2, 2, 2, 2], texture: 'blend',
      major: ['I IV V I', 'vi ii V7 I', 'I I7 IV V7'], minor: ['i iv V i', 'i bVI iio V7', 'i bIII iv V']
    },
    vivaldi: {
      name: 'Vivaldi · String concerto', tempo: [86, 168, 104], mode: 'minor', lead: 'violin', interaction: 'rotate',
      notes: [0, 2, 4, 2, 0, 1, 2, 4], rhythm: [1, 1, 2, 2, 2], texture: 'arpeggio',
      major: ['I V IV I', 'vi iii IV V7', 'I IV ii V'], minor: ['i iv V7 i', 'i bVII bVI V', 'i bIII iv V7']
    },
    mozart: {
      name: 'Mozart · Classical chamber music', tempo: [94, 152, 128], mode: 'major', lead: 'piano', interaction: 'dialogue',
      notes: [0, 2, 1, 0, -1, 0, 1, 2], rhythm: [4, 2, 2, 4, 2, 2], texture: 'alberti',
      major: ['I I V7 I', 'I IV ii V7', 'vi ii V7 I'], minor: ['i V i V7', 'i iv iio V', 'bIII iv V7 i']
    },
    beethoven: {
      name: 'Beethoven · Dramatic sonata', tempo: [72, 156, 120], mode: 'minor', lead: 'piano', interaction: 'rotate',
      notes: [0, 0, 0, -2, 1, 1, 0, -1], rhythm: [2, 2, 2, 8, 2], texture: 'blend',
      major: ['I ii V7 I', 'I vi IV V', 'vi IV ii V7'], minor: ['i i bVI V7', 'i iv V7 i', 'bVI iio V7 i']
    },
    chopin: {
      name: 'Chopin · Romantic nocturne', tempo: [48, 96, 60], mode: 'minor', lead: 'piano', interaction: 'solo',
      notes: [0, 1, 2, 4, 3, 2, 1, 0], rhythm: [6, 2, 4, 2, 2], texture: 'arpeggio',
      major: ['I vi ii V7', 'I III7 vi V', 'IV iv V7 I'], minor: ['i bVI iv V7', 'i bIII bVI V7', 'iv iio V7 i']
    },
    /* ---- the eras (classical.js 2026-12-12): medieval, renaissance, baroque trio sonata, impressionist,
     *      Spanish nationalist, 20th-century neoclassical and modern minimalist chamber music.
     *      Optional fields: steps (scale per mode: the modes), roles (default part per instrument),
     *      meters (weighted, drawn per idea), reply (answering instrument), cadence (closing chords per mode),
     *      form (Standard form), on (instruments the type plays: the rest start silent).
     *      All themes, progressions and figures are generated: nothing is quoted from any piece. */
    medieval: {
      name: 'Medieval · Estampie and drones', tempo: [76, 138, 104], mode: 'minor', lead: 'flute', reply: 'violin', interaction: 'dialogue',
      notes: [0, 1, 2, 1, 0, -1, 0, 2], rhythm: [2, 2, 4, 2, 2, 4], texture: 'arpeggio',
      steps: { minor: [0, 2, 3, 5, 7, 9, 10], major: [0, 2, 4, 5, 7, 9, 10] },            // dorian / mixolydian
      roles: { cello: 'drone', viola: 'drone', organ: 'drone', harp: 'arpeggio', guitar: 'arpeggio' },
      meters: [['6/8', 5], ['3/4', 3], ['4/4', 2]],
      major: ['I bVII I I', 'I IV bVII I', 'bVII IV I I'], minor: ['i bVII i i', 'i IV i bVII', 'bVII bVI bVII i'],
      cadence: { major: 'bVII bVII I I', minor: 'bVII v bVII i' },
      form: 'Prelude (Intro):4 Estampie (Verse):8 Second strain (Chorus):8 Interlude (Bridge):4 Estampie return (Verse):8 Postlude (Outro):4',
      on: ['flute', 'violin', 'harp', 'guitar', 'cello']
    },
    renaissance: {
      name: 'Renaissance · Pavane and galliard (lute and consort)', tempo: [60, 124, 84], mode: 'minor', lead: 'guitar', reply: 'flute', interaction: 'imitation',
      notes: [0, 1, 2, 2, 1, 0, -1, 0], rhythm: [4, 2, 2, 4, 4], texture: 'blend',
      roles: { cello: 'counter', viola: 'counter', violin: 'counter', organ: 'harmony' },
      meters: [['4/4', 5], ['3/4', 4]],
      major: ['I IV V I', 'I vi IV V', 'vi iii IV V'], minor: ['i bVII bIII V', 'i iv bVII bIII', 'bVI bIII iv V'],
      cadence: { major: 'IV V I I', minor: 'iv V i I' },                                    // the minor piece ends on a major chord (Picardy third)
      form: 'Intro:4 Pavane (Verse):8 Second strain (Pre-Chorus):4 Galliard (Bridge):8 Pavane return (Chorus):8 Coda (Outro):4',
      on: ['guitar', 'flute', 'violin', 'viola', 'cello']
    },
    baroque: {
      name: 'Baroque · Trio sonata (two violins and continuo)', tempo: [66, 132, 96], mode: 'major', lead: 'violin', reply: 'violin2', interaction: 'imitation',
      notes: [0, 2, 1, 3, 2, 4, 3, 1], rhythm: [2, 2, 2, 2, 4, 4], texture: 'harmony',
      roles: { cello: 'walking', organ: 'harmony', harp: 'harmony' },
      meters: [['4/4', 5], ['3/4', 3], ['6/8', 1]],
      major: ['I IV viio iii', 'vi ii V I', 'I V vi iii'], minor: ['i iv bVII bIII', 'bVI iio V i', 'i bVII bVI V'],
      cadence: { major: 'ii V7 I I', minor: 'iv V7 i i' },
      form: 'Grave (Intro):4 Allegro (Verse):8 Answer (Pre-Chorus):4 Sequence (Bridge):8 Allegro return (Chorus):8 Final cadence (Outro):4',
      on: ['violin', 'violin2', 'cello', 'organ']
    },
    impressionist: {
      name: 'Impressionist · Debussy and Ravel colours', tempo: [50, 88, 64], mode: 'major', lead: 'flute', reply: 'violin', interaction: 'dialogue',
      notes: [0, 2, 4, 2, 5, 4, 2, 0], rhythm: [6, 2, 4, 4], texture: 'arpeggio',
      steps: { major: [0, 2, 4, 6, 7, 9, 11], minor: [0, 2, 3, 5, 7, 9, 10] },            // lydian / dorian
      roles: { cello: 'sustain', viola: 'sustain', harp: 'arpeggio', piano: 'arpeggio' },
      meters: [['4/4', 3], ['3/4', 3], ['6/8', 3]],
      major: ['Imaj7 IVmaj7 Imaj7 IVmaj7', 'Imaj9 II7 IVmaj7 Imaj7', 'iii7 vi7 IVmaj7 bVIImaj7'], minor: ['im7 IV7 im7 IV7', 'im9 bVImaj7 bIIImaj7 IV7', 'bVImaj7 bVIImaj7 im9 im9'],
      cadence: { major: 'IVmaj7 bVIImaj7 Imaj9 Imaj9', minor: 'bVImaj7 IV7 im9 im9' },
      form: 'Intro:4 Reverie (Verse):8 Ripples (Bridge):8 Reverie return (Chorus):8 Coda (Outro):4',
      on: ['flute', 'harp', 'piano', 'violin', 'viola', 'cello']
    },
    spanish: {
      name: 'Spanish · Albéniz and Granados (guitar)', tempo: [72, 152, 108], mode: 'minor', lead: 'guitar', reply: 'violin', interaction: 'dialogue',
      notes: [0, 1, 0, -1, -2, -1, 0, 1], rhythm: [2, 2, 4, 2, 2, 4], texture: 'harmony',
      steps: { minor: [0, 1, 3, 5, 7, 8, 10], major: [0, 1, 4, 5, 7, 8, 10] },            // phrygian / phrygian dominant
      roles: { piano: 'arpeggio', cello: 'counter', viola: 'sustain' },
      meters: [['3/4', 5], ['6/8', 3], ['4/4', 2]],
      major: ['I bII I bII', 'I bII bIII bII', 'iv bIII bII I'], minor: ['i bVII bVI V', 'iv bIII bII i', 'i bII i bII'],
      cadence: { major: 'bIII bII bII I', minor: 'bVI bII V i' },
      form: 'Intro:4 Copla (Verse):8 Answer (Pre-Chorus):4 Falseta (Bridge):8 Copla return (Chorus):8 Coda (Outro):4',
      on: ['guitar', 'violin', 'cello', 'piano']
    },
    neoclassical: {
      name: 'Neoclassical · Stravinsky and Prokofiev (20th century)', tempo: [100, 160, 126], mode: 'major', lead: 'violin', reply: 'flute', interaction: 'dialogue',
      notes: [0, 4, 1, 5, 2, -1, 3, 0], rhythm: [2, 2, 1, 1, 2, 4, 4], texture: 'ostinato',
      roles: { cello: 'walking', viola: 'arpeggio' },
      meters: [['4/4', 4], ['3/4', 2], ['6/8', 2]],
      major: ['I bVII I bVI', 'I bIII IV I', 'I bII I V'], minor: ['i bII i bVII', 'i bVI i bII', 'iv bII V V'],
      cadence: { major: 'bII bII I I', minor: 'bII V i i' },
      on: ['violin', 'flute', 'piano', 'cello']
    },
    modern: {
      name: 'Modern · Minimalist and contemporary piano', tempo: [64, 132, 88], mode: 'minor', lead: 'piano', reply: 'violin', interaction: 'solo',
      notes: [0, 2, 4, 2, 0, 2, 4, 5], rhythm: [4, 4, 4, 4], texture: 'ostinato',
      roles: { cello: 'sustain', viola: 'sustain', violin2: 'ostinato' },
      meters: [['4/4', 6], ['3/4', 2], ['6/8', 2]],
      major: ['vi IV I V', 'I Vsus4 vi IV', 'IVmaj7 IVmaj7 I I'], minor: ['i bVI bIII bVII', 'i i bVI bVI', 'iv bVI bIII bVII'],
      cadence: { major: 'IVmaj7 IVmaj7 I I', minor: 'bVI bVI i i' },
      form: 'Intro:4 Pulse (Verse):8 Rise (Pre-Chorus):4 Stillness (Bridge):8 Pulse return (Chorus):8 Coda (Outro):4',
      on: ['piano', 'violin', 'viola', 'cello']
    },
    fugue: {
      name:'Fugue · Four-part fugue', tempo:[68,126,94], mode:'minor', lead:'violin', interaction:'imitation',
      notes:[0,2,1,0,4,3,2],rhythm:[4,2,2,2,2,2,2],texture:'counter',
      major:['I V I V','ii V7 I IV','vi ii V7 I'],minor:['i V i V','iv V7 i iv','bVI iv V7 i'],
      form:'Subject and answer (Intro):4 Episode (Verse):8 Inversion (Bridge):8 Stretto (Chorus):8 Coda (Outro):4',
      on:['violin','violin2','viola','cello']
    },
    quartet: {
      name:'Chamber · String quartet',tempo:[64,152,108],mode:'major',lead:'violin',reply:'violin2',interaction:'rotate',
      notes:[0,2,1,3,4,2,1,0],rhythm:[3,1,2,2,4,2,2],texture:'counter',
      major:['I IV ii V7','vi iii IV I','ii V7 vi IV'],minor:['i iv bVI V7','bIII bVII iv V7','bVI iv V7 i'],
      roles:{violin2:'counter',viola:'arpeggio',cello:'walking'},meters:[['4/4',2],['3/4',1]],
      on:['violin','violin2','viola','cello']
    },
    latinGuitar: {
      name:'Guitar · Latin American guitar',tempo:[76,156,108],mode:'minor',lead:'guitar',interaction:'solo',
      notes:[0,2,4,3,1,0],rhythm:[2,2,2,2,2,2],texture:'arpeggio',meters:[['6/8',2],['3/4',1]],
      major:['I V7 vi IV','ii V7 I I','vi IV ii V7'],minor:['i iv V7 i','bIII bVII bVI V7','iv i V7 i'],on:['guitar']
    },
    virtuosoPiano: {
      name:'Piano · Virtuoso Romantic piano',tempo:[64,144,98],mode:'minor',lead:'piano',interaction:'solo',
      notes:[0,1,3,2,4,6,5,3],rhythm:[3,1,2,2],texture:'arpeggio',
      major:['I III7 vi IV','IV iv I V7','ii V7 vi IV'],minor:['i bVI iv V7','bIII bVII bVI V7','iv iio V7 i'],
      form:'Prelude (Intro):4 Cantabile (Verse):8 Agitato (Bridge):8 Cadenza (Solo):4 Grand reprise (Chorus):8 Coda (Outro):4',on:['piano']
    },
    romantic: SDAW.romantic.profile
  };

  const labels = { harp: 'Concert harp', piano: 'Piano', guitar: 'Classical guitar', violin: 'Solo violin', viola: 'Viola', cello: 'Cello', flute: 'Flute', organ: 'Chamber organ' };
  const violinIds = ['violin', 'violin2', 'violin3', 'violin4'];
  const isViolin = id => violinIds.includes(id);
  const isBowed = id => isViolin(id) || id === 'viola' || id === 'cello';
  // the flute plays single lines like the bowed strings (no bowing); the organ plays like the keyboards
  const isLine = id => isBowed(id) || id === 'flute';
  const isKeys = id => id === 'piano' || id === 'harp' || id === 'organ';
  const tracks = [
    { id: 'piano', name: 'Piano', role: 'harmony', inst: 'Grand Piano', range: [39, 90], vol: .71, pan: -.10 },
    { id: 'harp', name: 'Concert Harp', role: 'arp', inst: 'Concert Harp', range: [36, 89], vol: .76, pan: .08, on: false },
    { id: 'guitar', name: 'Classical Guitar', role: 'arp', inst: 'Classical Guitar - Nylon', range: [40, 79], vol: .67, pan: .18 },
    { id: 'violin', name: 'Solo Violin', role: 'melody', inst: 'Solo Violin', range: [55, 88], vol: .81, pan: -.23 },
    ...violinIds.slice(1).map((id, i) => ({
      id, name: 'Violin ' + ['II', 'III', 'IV'][i], role: 'counter', inst: 'Violin Section', alternatives: ['Solo Violin'],
      range: [55, 84], vol: .59, pan: [.26, -.4, .41][i], on: false
    })),
    { id: 'viola', name: 'Viola', role: 'counter', inst: 'Solo Viola', alternatives: ['Viola Section'], range: [48, 76], vol: .40, pan: .25 },
    // the cello (VSCO 2 cello section): bass lines, countermelodies and warm tenor melodies
    { id: 'cello', name: 'Cello', role: 'counter', inst: 'Cello Section', range: [36, 76], vol: .62, pan: .3, on: false },
    // the era types (medieval, renaissance, baroque…): flute (recorder / pipe) and chamber organ (continuo, drones)
    { id: 'flute', name: 'Flute', role: 'counter', inst: 'Orchestral Flute', range: [60, 93], vol: .6, pan: -.05, on: false },
    { id: 'organ', name: 'Chamber Organ', role: 'harmony', inst: 'Chamber Organ', range: [36, 84], vol: .4, pan: .12, on: false }
  ];

  const progressions = p => p.romantic ? SDAW.romantic.progressions() : ['major', 'minor'].flatMap(mode => {
    const [theme, answer, development] = p[mode];
    return [
      { n: 'Theme and authentic cadence', m: mode, c: theme, use: 'verse chorus' },
      { n: 'Answer and return', m: mode, c: answer, use: 'chorus verse' },
      { n: 'Development', m: mode, c: development, use: 'bridge solo pre' },
      { n: 'Opening', m: mode, c: theme, use: 'intro' },
      { n: 'Closing cadence', m: mode, c: p.cadence?.[mode] || (mode === 'minor' ? 'i iv V7 i' : 'I ii V7 I'), use: 'outro' }
    ];
  });

  const structures = {
    Short: 'Intro:4 Exposition (Verse):4 Development (Bridge):4 Reprise (Chorus):4 Coda (Outro):4',
    Standard: 'Intro:4 Exposition (Verse):8 Reply (Pre-Chorus):4 Development (Bridge):8 Cadenza (Solo):4 Reprise (Chorus):8 Coda (Outro):4',
    Extended: 'Intro:8 Exposition (Verse):8 Reply (Pre-Chorus):8 Development (Bridge):12 Cadenza (Solo):8 Reprise (Chorus):8 Coda (Outro):4'
  };
  const romanticForms = SDAW.romantic.forms;          // the forms of the Romantic type live in romantic.js
  const standardForms = {
    bach: 'Intro:4 Subject (Verse):8 Answer (Pre-Chorus):4 Inversion (Bridge):8 Subject return (Chorus):8 Coda (Outro):4',
    vivaldi: 'Ritornello (Intro):4 First episode (Solo):8 Tutti return (Chorus):4 Second episode (Bridge):8 Ritornello return (Chorus):8 Coda (Outro):4',
    beethoven: 'Intro:4 Exposition (Verse):8 Second theme (Pre-Chorus):4 Development (Bridge):12 Recapitulation (Chorus):8 Coda (Outro):4',
    chopin: 'Intro:4 Cantabile (Verse):8 Agitato (Bridge):8 Ornamented return (Chorus):8 Coda (Outro):4'
  };
  SDAW.STYLES.Classical = {
    family: 'Classical', classical: true, desc: 'Instrumental chamber music with piano, nylon guitar, concert harp, violins, viola and cello.',
    tracks, types: Object.fromEntries(Object.entries(profiles).map(([id, p]) => [id, Object.assign({
      n: p.name, set: { mode: p.mode, tempo: p.tempo, profile: p, structures: p.romantic ? romanticForms : { ...structures, Standard: p.form || standardForms[id] || structures.Standard } }
    }, p.on ? { tracks: Object.fromEntries(tracks.map(t => [t.id, { on: p.on.includes(t.id) }])) } : {})])),
    key: { major: 'C', minor: 'A' }, tempo: profiles.bach.tempo, structures,
    progs: Object.entries(profiles).flatMap(([id, p]) => progressions(p).map(prog => ({ ...prog, t: id })))
  };

  // the meter of an era type is drawn per idea (seed) from its weighted list; the other types stay in 4/4
  const meterOf = (profile, seed) => {
    if (!profile.meters) return '4/4';
    const total = profile.meters.reduce((a, [, w]) => a + w, 0);
    let r = SDAW.autogen.util.makeRand(SDAW.autogen.util.hash('classical-meter/' + (seed || 1))).next() * total;
    for (const [m, w] of profile.meters) { r -= w; if (r <= 0) return m; }
    return profile.meters[0][0];
  };
  const defaults = (profile, seed) => ({
    lead: profile.lead, reply: profile.reply || (profile.lead === 'violin' ? 'piano' : 'guitar'),
    interaction: profile.interaction, role: {}, sections: {}, meter: meterOf(profile, seed), bow: 'auto', intro: 'auto', opening: 'lead', soloist: 'auto', soloDetail: 'ornaments'
  });
  C.settings = (opts, style) => Object.assign(defaults(style.profile || profiles.bach, opts.seed), opts.chamber);

  C.controls = function (parent, sectionColumn, opts, style, sections, row, render) {
    const { el } = SDAW;
    // the Romantic type has its own, organised panel (romantic.js)
    if (style.profile.romantic) return SDAW.romantic.controls(parent, sectionColumn, opts, style, sections, row, render);
    if (style.profile.symphonic) return SDAW.symphonic.controls(parent, sectionColumn, opts, style, sections, row, render);
    if (style.profile.christmas) return SDAW.christmas.controls(parent, sectionColumn, opts, style, sections, row, render);
    const settings = opts.chamber = C.settings(opts, style);
    tracks.forEach(spec => {
      opts.tracks[spec.id] ??= { on: spec.on !== false, inst: spec.inst, fx: 'Room', play: null };
    });
    const parts = tracks.filter(spec => opts.tracks[spec.id].on).map(spec => [spec.id, labels[spec.id] || spec.name]);
    const violinCount = violinIds.filter(id => opts.tracks[id].on).length;
    if (parts.length && !parts.some(([id]) => id === settings.lead)) settings.lead = parts[0][0];
    const answers = parts.filter(([id]) => id !== settings.lead);
    if (answers.length && !answers.some(([id]) => id === settings.reply)) settings.reply = answers[0][0];
    const select = (label, choices, value, set, redraw = false) => row(label, el('select', {
      'aria-label': label, onchange: e => { set(e.target.value); if (redraw) render(); }
    }, choices.map(([v, h]) => el('option', { value: v, selected: v === value ? true : null }, h))));
    parent.append(
      el('div', { class: 'ag-sub' }, 'Chamber arrangement'),
      select('Lead instrument', parts, settings.lead, v => { settings.lead = v; }, true),
      select('Interaction', [['solo', 'Fixed lead'], ['dialogue', 'Call and response'], ['rotate', 'Lead rotates by section'], ['imitation', 'Imitative counterpoint']], settings.interaction, v => { settings.interaction = v; }, true),
      select('Meter', [['4/4', '4/4'], ['3/4', '3/4'], ['2/4', '2/4'], ['6/8', '6/8']], settings.meter, v => { settings.meter = v; }),
      select('Violin and viola', [['auto', 'Legato with occasional pizzicato'], ['arco', 'Legato arco'], ['short', 'Spiccato / short bow'], ['pizz', 'Pizzicato']], settings.bow, v => { settings.bow = v; }),
      select('Solo technique', [['ornaments', 'Trills and fast runs'], ['runs', 'Fast runs'], ['lyrical', 'Lyrical phrasing']], settings.soloDetail, v => { settings.soloDetail = v; })
    );
    if (['dialogue', 'imitation'].includes(settings.interaction)) {
      parent.append(select('Answering instrument', answers, settings.reply, v => { settings.reply = v; }));
    }
    parent.append(el('div', { class: 'ag-sub' }, 'Instrument roles'));
    const choices = [['auto', 'Follow style'], ['blend', 'Melody, arpeggios and chords'], ['arpeggio', 'Arpeggios'], ['harmony', 'Chord accompaniment'], ['counter', 'Countermelody'],
      ['ostinato', 'Ostinato (repeated cell)'], ['walking', 'Walking bass (continuo)'], ['drone', 'Drone (open fifth)'], ['rest', 'Tacit unless featured']];
    parts.forEach(([id, label]) => {
      const roles = isLine(id)
        ? [['auto', 'Follow style'], ['counter', 'Countermelody'], ['sustain', 'Sustained background'], ['arpeggio', 'Broken chords'],
          ['ostinato', 'Ostinato (repeated cell)'], ['walking', 'Walking bass (continuo)'], ['drone', 'Drone on the tonic'], ['rest', 'Tacit unless featured']]
        : choices;
      parent.append(select(label, roles, settings.role[id] || 'auto', v => { settings.role[id] = v; }));
    });
    sectionColumn.append(
      el('div', { class: 'ag-sub' }, 'Ensemble and opening'),
      select('Violin parts', violinIds.map((_, i) => [String(i + 1), String(i + 1)]).concat([['0', 'None']]), String(violinCount), v => {
        violinIds.forEach((id, i) => { opts.tracks[id].on = i < Number(v); });
      }, true),
      el('button', { class: 'btn small', onclick: () => {
        tracks.forEach(t => { opts.tracks[t.id].on = isViolin(t.id); });
        render();
      } }, 'Violins only'),
      select('Introduction', [['auto', 'Vary with the idea'], ['ensemble', 'Full ensemble'], ['solo', 'One instrument'], ['gradual', 'Gradual entrances']], settings.intro, v => { settings.intro = v; }, true),
      select('Opening instrument', [['lead', 'Follow lead'], ...parts], settings.opening, v => { settings.opening = v; }),
      select('Cadenza soloist', [['auto', 'Vary with the idea'], ['lead', 'Follow lead'], ...parts], settings.soloist, v => { settings.soloist = v; }),
      el('div', { class: 'ag-sub' }, 'Lead by section')
    );
    sections.forEach(section => sectionColumn.append(select(section.name, [['auto', 'Follow interaction'], ...parts],
      settings.sections[section.name] || settings.sections[section.type] || 'auto', v => { settings.sections[section.name] = v; })));
  };

  const pc = n => (n % 12 + 12) % 12;
  /**
   * The pitch of one of the pitch classes closest to `target` inside low..high. When the range
   * holds none of them it widens by an octave instead of returning `low` — that fallback used to
   * put notes outside the chord (an E flat over C major) into the accompaniment.
   */
  const nearest = (target, pitches, low, high) => {
    for (let widen = 0; widen <= 12; widen += 12) {
      let best = null, distance = Infinity;
      for (let pitch = low - widen; pitch <= high + widen; pitch++) {
        const d = Math.abs(pitch - target);
        if (d < distance && pitches.includes(pc(pitch))) { best = pitch; distance = d; }
      }
      if (best !== null) return best;
    }
    return Math.max(low, Math.min(high, Math.round(target)));
  };

  function chordReader(song, opts) {
    const events = song.chords.map(ch => ({ tick: ch.tick, chord: SDAW.parseChord(ch.name) })).filter(x => x.chord);
    let index = 0;
    return tick => {
      while (events[index + 1]?.tick <= tick) index++;
      return events[index]?.chord || { root: opts.key, intervals: opts.mode === 'minor' ? [0, 3, 7] : [0, 4, 7] };
    };
  }

  /**
   * Scale of the bar, bent to the chord: a chord tone that is a semitone away from a scale
   * degree replaces it (harmonic minor leading tone on V, the major third of a secondary
   * dominant, the raised sixth of iv in melodic minor…). Before, the line ran through the
   * natural scale over chords that alter it, and long passing notes clashed with the harmony.
   */
  function barScale(mode, key, pcs, modal) {
    // modal = the type's own scale (steps per mode: dorian, mixolydian, lydian, phrygian…); default major / natural minor
    const steps = modal?.[mode] || (mode === 'minor' ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11]);
    const scale = steps.map(x => pc(x + key));
    pcs.forEach(tone => {
      if (scale.includes(tone)) return;
      const i = scale.findIndex(x => Math.abs(((x - tone + 18) % 12) - 6) === 1 && !pcs.includes(x));
      if (i >= 0) scale[i] = tone; else scale.push(tone);
    });
    return [...new Set(scale)].sort((a, b) => a - b);
  }

  /**
   * Counterpoint rule for every melodic line: notes on the beat and notes of a beat or longer
   * are chord tones; a non-chord tone is allowed only as a short passing / neighbour note that
   * moves by step (≤ 2 semitones) from the previous note and into a chord tone.
   */
  function resolveLine(notes, pcs, beat, low, high, keepFrom = Infinity) {
    const short = Math.max(1, beat / 2);
    for (let pass = 0; pass < 2; pass++) notes.forEach((note, i) => {
      if (note.at >= keepFrom || pcs.includes(pc(note.pitch))) return;
      const prev = notes[i - 1], next = notes[i + 1];
      const passing = note.at % beat !== 0 && note.dur <= short && prev && next &&
        Math.abs(note.pitch - prev.pitch) <= 2 && Math.abs(next.pitch - note.pitch) <= 2 &&
        (next.at >= keepFrom || pcs.includes(pc(next.pitch)));
      if (!passing) note.pitch = nearest(note.pitch, pcs, low, high);
    });
    return notes;
  }

  /** A melody note never repeats the note before it (Roberto, 2026-12-12: too many equal notes in a row).
   *  resolveLine moves the notes outside the chord to the nearest chord tone, so two neighbouring degrees
   *  often landed on the SAME pitch. A repeated note now moves on, in the direction the line is going:
   *  to the next chord tone (a note on a beat, a long note or the last note) or to the next scale step
   *  (a short note between beats). The ornament at the end of a bar (trill / run) is left as written. */
  function avoidRepeats(notes, before, pcs, scale, beat, low, high, keepFrom = Infinity) {
    const short = Math.max(1, beat / 2);
    let prev = before, dir = 1;
    notes.forEach((note, i) => {
      if (note.at >= keepFrom) return;
      const nextNote = notes[i + 1] && notes[i + 1].at < keepFrom ? notes[i + 1] : null;
      if (prev != null && note.pitch === prev) {
        const tones = note.at % beat !== 0 && note.dur <= short && nextNote ? scale : pcs;
        const next = nextNote ? nextNote.pitch : null;
        if (next != null && next !== prev) dir = Math.sign(next - prev);
        const pick = d => {
          let best = null;
          for (let p = prev + d; p >= low && p <= high; p += d) if (tones.includes(pc(p)) && p !== next) { best = p; break; }
          return best;
        };
        const moved = pick(dir) ?? pick(-dir);
        if (moved != null) note.pitch = moved;
      }
      if (prev != null && note.pitch !== prev) dir = Math.sign(note.pitch - prev);
      prev = note.pitch;
    });
    return notes;
  }

  function theme(state, context) {
    const { bar, index, voice, upper, low, high, chord, pcs, section, rng, profile, density, complexity, mode, key, guitar, ornament, beat } = context;
    const notes = [], B = context.length, before = state.pitch;   // the last note of the bar before (the ornament overwrites state.pitch)
    const material = profile.notes;
    const variant = section === 'bridge' ? -1 : 1;
    const ordered = barScale(mode, key, pcs, profile.steps);
    const anchor = nearest(bar % 4 === 0 ? upper : state.pitch ?? upper, pcs, low, high);
    const scaleNotes = [];
    for (let n = low; n <= high; n++) if (ordered.includes(pc(n))) scaleNotes.push(n);
    const origin = scaleNotes.indexOf(nearest(anchor, ordered, low, high));
    const turnAt = B - Math.min(beat, B / 2);
    const offset = bar % 4 === 2 ? 2 : 0;
    const accent = section === 'solo' || section === 'bridge' ? 8 : 0;
    let at = 0, ornamentAt = Infinity;
    for (let i = 0; at < B; i++) {
      const rhythm = profile.rhythm[(i + (offset ? 1 : 0)) % profile.rhythm.length];
      // a note never crosses a beat it does not start on unless it is at least a beat long
      let dur = Math.min(B - at, ornament && at < turnAt ? turnAt - at : B - at,
        Math.max(1, rhythm + (density < .5 ? 2 : 0) - (accent && complexity > .65 ? 1 : 0)));
      const toBeat = beat - at % beat;
      if (dur > toBeat && dur < beat + toBeat && at % beat !== 0) dur = toBeat;
      const degree = material[(i + index + offset) % material.length] * variant;
      const target = scaleNotes[Math.max(0, Math.min(scaleNotes.length - 1, origin + degree))];
      if (ornament && at >= turnAt) {
        // the ornament starts on a chord tone and its notes come from the scale of this chord
        ornamentAt = at;
        const base = nearest(state.pitch ?? anchor, pcs, low + 4, high - 5);
        const start = Math.max(0, scaleNotes.indexOf(base));
        const count = Math.max(2, Math.round((B - at) * 2));
        let direction = guitar || bar % 4 >= 2 ? -1 : 1;
        // a run that does not fit in the instrument's range turns round (it used to stop on the lowest /
        // highest note and repeat it: a row of equal sixteenths)
        if (direction > 0 && start - (count - 1) < 0) direction = -1;
        else if (direction < 0 && start + (count - 1) > scaleNotes.length - 1) direction = 1;
        const upperNote = scaleNotes[Math.min(scaleNotes.length - 1, start + 1)];
        for (let j = 0; j < count; j++) {
          const pitch = ornament === 'trill' ? (j % 2 ? upperNote : base)
            : scaleNotes[Math.max(0, Math.min(scaleNotes.length - 1, start + direction * (j - count + 1)))];
          notes.push({ at: at + j * .5, dur: .5, pitch: j === 0 ? nearest(pitch, pcs, low, high) : pitch, voice, vel: 91 + (j === 0 ? 4 : 0) });
          state.pitch = pitch;
        }
        break;
      }
      notes.push({ at, dur, pitch: i === 0 ? nearest(target, pcs, low, high) : target, voice, vel: 86 + accent + (at === 0 ? 9 : 0) + rng.int(-4, 4) });
      at += dur;
    }
    // the last note of a phrase (every 4th bar) closes on a chord tone
    const last = notes.filter(n => n.at < ornamentAt).at(-1);
    if (last && bar % 4 === 3) last.pitch = nearest(last.pitch, pcs, low, high);
    resolveLine(notes, pcs, beat, low, high, ornamentAt);
    avoidRepeats(notes, before, pcs, ordered, beat, low, high, ornamentAt);
    const tail = notes.filter(n => n.at < ornamentAt).at(-1);
    if (tail) state.pitch = tail.pitch;
    if (ornamentAt < Infinity) state.pitch = notes.at(-1).pitch;
    return notes;
  }

  /** a guitar chord shape: [{ pitch, string, fret }] from low to high (one note per string) */
  function guitarShape(chord, maxNotes) {
    const tones = chord.intervals.slice(0, chord.intervals.length > 3 ? 4 : 3);
    const frets = SDAW.chordVoicing(chord.root, tones);
    const shape = frets.flatMap((fret, string) => fret < 0 ? [] : [{ pitch: CONFIG.guitar.tuning[string] + fret, string, fret }]);
    // a slash chord puts its bass on the lowest string that can play it
    if (chord.bass !== undefined && shape.length) {
      const low = shape[0];
      for (let string = 0; string <= Math.min(2, low.string); string++) {
        const fret = pc(chord.bass - CONFIG.guitar.tuning[string]);
        if (fret <= 5) { shape.splice(0, shape.findIndex(n => n.string > string), { pitch: CONFIG.guitar.tuning[string] + fret, string, fret }); break; }
      }
    }
    return shape.length > maxNotes ? [shape[0], ...shape.slice(-(maxNotes - 1))] : shape;
  }

  /** broken-chord notes ring (finger left on the string / sustain pedal) until that pitch plays again */
  function letRing(notes, B) {
    notes.forEach(note => {
      const again = notes.find(n => n !== note && n.pitch === note.pitch && n.at > note.at);
      note.dur = Math.max(note.dur, (again ? again.at : B) - note.at);
    });
    return notes;
  }

  function backing(state, context, texture, bowed, piano, ceiling = Infinity) {
    const { chord, pcs, low, section, bar, length: B, index, density, violinPart } = context;
    const root = chord.bass ?? chord.root, notes = [];
    const velocity = section === 'intro' ? 57 : section === 'bridge' ? 67 : 62;
    const add = (at, dur, pitch, voice = 2, shift = 0, pos) => notes.push(Object.assign({ at, dur, pitch, voice, vel: velocity + shift }, pos));
    if (texture === 'rest') return notes;
    const tonic = pc(context.key ?? chord.root), beat = context.beat || 4;
    if (bowed) {
      // drone: the tonic (the lowest part) or its fifth (the others), held through the bar, whatever the chord
      if (texture === 'drone') {
        const pitch = nearest(state.back ?? low + 5, [violinPart > 0 || context.id === 'viola' ? pc(tonic + 7) : tonic], low, low + 14);
        state.back = pitch;
        add(0, B, pitch, 2, -6);
        return notes;
      }
      // walking bass (baroque continuo): a chord tone or a passing step on every beat
      if (texture === 'walking') {
        const base = nearest(state.back ?? low + 3, [root], low, low + 12);
        state.back = base;
        const tones = [base, nearest(base + 4, pcs, base + 1, base + 9), nearest(base + 7, pcs, base + 3, base + 12)];
        for (let at = 0, i = 0; at < B; at += beat, i++) {
          const pitch = i === 0 ? base : i % 2 ? tones[1 + (bar + i) % 2] : nearest(tones[(i / 2) % 3] + (bar % 2 ? 2 : -1), pcs.concat([pc(base + 2), pc(base + 5)]), low, low + 15);
          add(at, Math.min(beat, B - at), pitch, 2, i ? -4 : 2);
        }
        return notes;
      }
      // ostinato: a two-note cell repeated in eighths (minimalism, neoclassical motor rhythm)
      if (texture === 'ostinato') {
        const a = nearest(state.back ?? low + 7, pcs, low, low + 14);
        state.back = a;
        const b = nearest(a + 3, pcs.filter(n => n !== pc(a)), a + 1, a + 9);
        for (let at = 0, i = 0; at < B; at += 2, i++) add(at, Math.min(2, B - at), i % 2 ? b : a, 2, i % 4 ? -6 : 0);
        return notes;
      }
      const harmony = violinPart > 0 ? [pcs[(violinPart + Math.floor(bar / 2)) % pcs.length]] : pcs;
      const pitch = nearest(state.back ?? low + 7, harmony, low, low + 14);
      state.back = pitch;
      if (texture === 'arpeggio') {
        for (let at = 0; at < B; at += 2) add(at, Math.min(2, B - at), nearest(pitch + (at % 3), [pcs[(at / 2) % pcs.length]], low, low + 15));
      } else {
        add(0, texture === 'counter' ? B / 2 : B, pitch);
        if (texture === 'counter') add(B / 2, B / 2, nearest(pitch + (bar % 2 ? -2 : 2), pcs.filter(n => n !== pc(pitch)), low, low + 16));
      }
      return notes;
    }

    // the guitar plays real chord shapes (one note per string, so nothing cuts a ringing string)
    if (!piano) {
      const shape = guitarShape(chord, 4);
      if (!shape.length) return notes;
      const at0 = (at, dur, n, shift) => add(at, dur, n.pitch, 2, shift, { string: n.string, fret: n.fret });
      if (texture === 'drone' || texture === 'walking') texture = 'counter';
      if (texture === 'harmony' || (texture === 'blend' && bar % 4 === 3)) {
        shape.forEach((n, i) => at0(0, B, n, i ? 0 : 4));
        notes.forEach(n => { n.tech = { strum: 'down' }; });
      } else if (texture === 'counter') {
        at0(0, B, shape[0], 4);
        at0(B / 2, B / 2, shape[Math.min(shape.length - 1, 2)], 0);
      } else {
        const order = texture === 'alberti' ? [0, 3, 1, 3] : [0, 1, 2, 3, 2, 1, 3, 2];
        const step = density < .45 ? 4 : 2;
        for (let at = 0; at < B; at += step) {
          const i = Math.floor(at / step), n = shape[order[i % order.length] % shape.length];
          at0(at, step, n, i === 0 ? 6 : -3);
        }
        letRing(notes, B);
      }
      return notes;
    }

    // piano left hand: under the right-hand melody when the piano also plays the theme
    let bass = nearest(state.back ?? low + 4, [root], low, low + 12);
    while (bass > low + 11 && bass - 12 >= low) bass -= 12;
    state.back = bass;
    const top = Math.min(bass + 20, ceiling - 3);
    let triad = pcs.slice(0, 3).map(n => nearest(Math.min(bass + 13, top), [n], bass + 3, Math.max(bass + 3, top)))
      .filter(p => p > bass && p <= top && pcs.includes(pc(p)));
    triad = [...new Set(triad)].sort((a, b) => a - b);
    const voices = [bass, ...triad];
    if (texture === 'drone') {
      // open fifth on the tonic held all bar (medieval organ / harp drone)
      const d = nearest(low + 5, [tonic], low, low + 12);
      add(0, B, d); add(0, B, d + 7, 2, -4);
      return notes;
    }
    if (texture === 'walking') {
      // continuo: walking left hand on the beats under a held chord
      for (let at = 0, i = 0; at < B; at += beat, i++) add(at, Math.min(beat, B - at), i === 0 ? bass : nearest(bass + [0, 4, 7, 5][i % 4], pcs, low, low + 14), 2, i ? -4 : 2);
      triad.forEach(pitch => add(0, B, pitch, 3, -10));
      return notes;
    }
    if (texture === 'ostinato') {
      // a repeated broken-chord cell in eighths, the same every bar (minimalism)
      const cell = [0, 2, 1, 2];
      for (let at = 0, i = 0; at < B; at += 2, i++) add(at, Math.min(2, B - at), voices[Math.min(voices.length - 1, cell[i % 4] + (voices.length > 3 ? 1 : 0))], 2, i % 4 ? -5 : 3);
      add(0, B, bass, 3, -8);
      return notes;
    }
    if (texture === 'harmony' || (texture === 'blend' && bar % 4 === 3)) {
      voices.forEach(pitch => add(0, B, pitch));
    } else if (texture === 'counter') {
      add(0, B / 2, bass);
      add(B / 2, B / 2, nearest(bass + 4, pcs.filter(n => n !== pc(bass)), low, Math.min(low + 15, top)));
    } else {
      const order = texture === 'alberti' ? [0, 3, 1, 3] : [0, 1, 2, 3, 2, 1, 3, 2];
      const step = density < .45 ? 4 : 2;
      for (let at = 0; at < B; at += step) {
        const i = Math.floor(at / step);
        add(at, Math.min(step, B - at), voices[order[i % order.length] % voices.length], 2, i === 0 ? 6 : -3);
      }
      // Alberti bass is played legato without pedal; broken chords ring with the pedal
      if (texture !== 'alberti') letRing(notes, B);
      else notes[0].dur = Math.max(notes[0].dur, Math.min(B, 4));
      if (texture === 'blend' && index % 2 === 0 && ceiling === Infinity && triad.length) add(0, B, triad[0] + 12, 3, -13);
    }
    return notes;
  }

  /** one instrument never strikes a pitch that is still sounding: the earlier note ends there */
  function untangle(notes) {
    notes.sort((a, b) => a.at - b.at || b.dur - a.dur);
    const out = [];
    notes.forEach(note => {
      const same = out.filter(n => n.pitch === note.pitch && n.at + n.dur > note.at + 1e-6);
      if (same.some(n => Math.abs(n.at - note.at) < 1e-6)) return;     // a duplicate of a note already there
      same.forEach(n => { n.dur = note.at - n.at; });
      out.push(note);
    });
    return out.filter(n => n.dur > 1e-6);
  }

  function assignPart(track, notes, song, section, bar, length) {
    notes = untangle(notes);
    if (!notes.length) return;
    const pattern = SDAW.makePattern('notes', section.name + ' · ' + (bar + 1), length, track.color);
    pattern.notes = notes.map(n => {
      const note = { id: SDAW.uid('n'), pitch: n.pitch, start: n.at, dur: Math.min(n.dur, length - n.at), voice: n.voice, vel: n.vel, tech: n.tech || {} };
      if (n.string >= 0) { note.string = n.string; note.fret = n.fret; }
      return note;
    }).sort((a, b) => a.start - b.start || a.pitch - b.pitch);
    song.patterns.push(pattern);
    track.clips.push({ id: SDAW.uid('clp'), kind: 'pattern', patternId: pattern.id, start: (section.start + bar) * length, len: length });
  }

  C.arrange = function (song, opts, style, sections) {
    const profile = style.profile;
    // the Romantic type has its own arranger (romantic.js) that shares these helpers
    if (profile.romantic) return SDAW.romantic.arrange(song, opts, style, sections, C.helpers);
    if (profile.symphonic) return SDAW.symphonic.arrange(song, opts, style, sections, C.helpers);
    if (profile.christmas) return SDAW.christmas.arrange(song, opts, style, sections, C.helpers);
    const settings = C.settings(opts, style);
    const length = SDAW.barTicks(song), findChord = chordReader(song, opts);
    const rng = SDAW.autogen.util.makeRand(opts.seed || 1);
    const themeStart = rng.int(0, 3);
    const ids = song.tracks.map(t => t.styleTrack);
    const lead = ids.includes(settings.lead) ? settings.lead : ids[0];
    const ordering = [lead, ...ids.filter(x => x !== lead)];
    const reply = ids.includes(settings.reply) && settings.reply !== lead ? settings.reply : ordering[1];
    const states = new Map(song.tracks.map(t => [t.styleTrack, {}]));
    const choices = [lead, ...ordering.filter(id => id !== lead && id)];
    const introMode = settings.intro === 'auto' ? ['ensemble', 'solo', 'gradual'][(opts.seed || 1) % 3] : settings.intro;
    const open = ids.includes(settings.opening) ? settings.opening : settings.intro === 'auto' && introMode !== 'ensemble' ? ordering[(opts.seed || 1) % ordering.length] : lead;
    const entranceOrder = [open, ...ordering.filter(id => id !== open)];
    const cadenza = ids.includes(settings.soloist) ? settings.soloist
      : settings.soloist === 'lead' ? lead
      : ordering.includes('guitar') && (opts.seed || 1) % 4 === 1 ? 'guitar'
      : choices.find(isViolin) || lead;
    const hasCadenza = sections.some(s => s.type === 'solo');
    sections.forEach((section, si) => {
      const selected = settings.sections[section.name] || settings.sections[section.type], manual = ids.includes(selected);
      const isCadenza = section.type === 'solo' || !hasCadenza && section.type === 'bridge' && ids.includes(settings.soloist);
      const opening = si === 0 && section.type === 'intro' && introMode !== 'ensemble';
      const featured = opening ? open : manual ? selected : isCadenza ? cadenza
        : settings.interaction === 'rotate' && section.type !== 'outro' ? ordering[si % ordering.length] : lead;
      for (let bar = 0; bar < section.length; bar++) {
        const final = si === sections.length - 1 && bar === section.length - 1;
        const tick = (section.start + bar) * length;
        const chord = findChord(tick);
        const pitches = chord.intervals.map(n => pc(n + chord.root));
        const responding = !manual && reply && settings.interaction === 'dialogue' && Math.floor(bar / 2) % 2;
        let foreground = responding && !final && !opening && !isCadenza ? reply : featured;
        const available = opening ? entranceOrder.slice(0, introMode === 'solo' ? 1
          : 1 + Math.floor(bar * (entranceOrder.length - 1) / Math.max(1, section.length - 1))) : ordering;
        song.tracks.forEach(track => {
          const id = track.styleTrack, bowed = isBowed(id), line = isLine(id), piano = isKeys(id);
          if (!available.includes(id)) return;
          const violinPart = violinIds.indexOf(id);
          const spec = tracks.find(t => t.id === id), [nativeLow, high] = spec.range;
          const low = nativeLow + (violinPart >= 0 ? Math.max(0, 6 - violinPart * 2) : 0);
          const upper = violinPart >= 0 ? 76 - violinPart * 2 : id === 'viola' ? 68 : id === 'guitar' ? 67 : id === 'flute' ? 79 : 72;
          const state = states.get(id);
          const texture = settings.role[id] && settings.role[id] !== 'auto' ? settings.role[id]
            : profile.roles?.[id] ? profile.roles[id]
            : line ? section.type === 'bridge' || violinPart === 1 && bar % 4 >= 2 ? 'counter' : 'sustain' : profile.texture;
          const solo = id === foreground;
          const imitation = !manual && !opening && !isCadenza && id === reply && id !== foreground && settings.interaction === 'imitation' && bar % 4 > 0 && !final;
          const virtuosic = solo && (isViolin(id) || id === 'guitar' || id === 'flute') && !opening && (isCadenza || section.type === 'bridge')
            && settings.soloDetail !== 'lyrical' && opts.complexity > .5 && (!bowed || ['auto', 'arco'].includes(settings.bow));
          const ornament = virtuosic && bar % 2 === 1
            ? isViolin(id) && settings.soloDetail === 'ornaments' && bar % 4 === 3 ? 'trill' : 'run' : null;
          const phrasing = { length, bar, texture, index: themeStart, voice: 1, upper, low, high, chord, pcs: pitches, section: section.type,
            rng, profile, density: opts.density, complexity: opts.complexity, mode: opts.mode, key: opts.key, guitar: id === 'guitar',
            ornament, violinPart, id, beat: settings.meter === '6/8' ? 6 : 4 };
          let notes = [];
          if (final) {
            if (solo || texture !== 'rest') {
              if (id === 'guitar') {
                // the last chord of the guitar is a real shape, strummed, with the root on top when it leads
                notes = guitarShape(chord, 5).map((n, i) => ({ at: 0, dur: length, pitch: n.pitch, string: n.string, fret: n.fret, voice: 2, vel: 62 + (i ? 0 : 4), tech: { strum: 'down' } }));
              } else {
                notes = [{ at: 0, dur: length, pitch: nearest(solo ? upper : low + 4, [chord.root], low, high), voice: 1, vel: solo ? 94 : 62 }];
                if (!line) pitches.slice(1, 3).forEach(n => notes.push({ at: 0, dur: length, pitch: nearest(low + 15, [n], low + 7, high), voice: 2, vel: 65 }));
              }
            }
          } else if (solo || imitation) {
            notes = theme(state, imitation ? { ...phrasing, bar: bar - 1, upper: upper - 8, length: length / 2 } : phrasing);
            if (imitation) notes.forEach(n => { n.at += length / 2; n.vel -= 19; });
            // the left hand stays under the melody (before, both hands met on the same keys)
            if (piano && solo && texture !== 'rest') {
              const ceiling = Math.min(...notes.map(n => n.pitch));
              notes.push(...backing(state, phrasing, texture, false, true, ceiling));
            }
          } else {
            notes = backing(state, phrasing, texture, line, piano);
          }
          if (bowed && !final) {
            const art = settings.bow === 'auto'
              ? !solo && !imitation && !opening && section.type === 'pre' && bar % 4 === 2 ? 'pizz' : 'arco'
              : settings.bow;
            notes.forEach(n => {
              if (art === 'pizz') n.tech = { pizz: true };
              else if (art === 'short') n.tech = { stacc: true };
              else n.tech = { arco: true };
            });
          }
          if (solo && id === 'violin' && !final && !ornament) {
            SDAW.melodyFlow?.violin(track, notes, song, tick, length, {
              beat: phrasing.beat, lo: low, hi: high, pcs: pitches,
              scalePcs: barScale(opts.mode, opts.key, pitches, profile.steps)
            });
          }
          assignPart(track, notes, song, section, bar, length);
        });
      }
    });
    SDAW.fixSongStrings(song);
  };

  /** helpers shared with the Romantic arranger (romantic.js) */
  C.helpers = { nearest, barScale, resolveLine, avoidRepeats, guitarShape, assignPart, chordReader, letRing };

  // True ties sustain a pitch across the barline. Bow slurs connect a phrase of different pitches.
  C.phrase = function (song) {
    const patterns = new Map(song.patterns.map(p => [p.id, p]));
    const length = SDAW.barTicks(song), beat = SDAW.beatTicks(song);
    // Piano and guitar: a held note (a beat or longer) that goes on with the same pitch over the
    // barline is tied, so the chord / melody note keeps sounding instead of being struck again.
    song.tracks.filter(track => track.engine !== 'bowed' && track.type !== 'drums').forEach(track => {
      const ends = new Map();
      track.clips.slice().sort((a, b) => a.start - b.start).forEach(clip => {
        const pattern = patterns.get(clip.patternId);
        if (!pattern) return;
        pattern.notes.forEach(note => {
          const head = note.start < .001 && ends.get(clip.start + ':' + note.pitch + ':' + (note.voice || 0));
          if (head && head.dur >= beat && note.dur >= beat && !note.tech?.stacc) {
            note.tie = true;
            if (head.string >= 0) { note.string = head.string; note.fret = head.fret; }
          }
        });
        pattern.notes.forEach(note => ends.set(clip.start + note.start + note.dur + ':' + note.pitch + ':' + (note.voice || 0), note));
      });
    });
    song.tracks.filter(track => track.engine === 'bowed').forEach(track => {
      const phrase = [];
      let phraseStart = 0;
      const flush = () => {
        if (phrase.length >= 2) phrase.forEach((note, i) => {
          note.tech = { ...note.tech, bowSlur: i === 0 ? 'start' : i === phrase.length - 1 ? 'stop' : 'continue' };
        });
        phrase.length = 0;
      };
      let previous = null, previousStart = 0;
      track.clips.forEach(clip => patterns.get(clip.patternId).notes.forEach(note => {
        const start = clip.start + note.start;
        const continuous = previous && Math.abs(previousStart + previous.dur - start) < .001 && previous.voice === note.voice;
        if (note.tech?.pizz || note.tech?.stacc) { flush(); previous = null; return; }
        if (continuous && previous.pitch === note.pitch && Math.abs(start % length) < .001) note.tie = true;
        if (!continuous || note.tie || previous.tie || previous.pitch === note.pitch || Math.abs(previous.pitch - note.pitch) > 7 ||
          (phrase.length > 1 && start - phraseStart >= 8 && start % length !== 0)) {
          flush();
        }
        if (!note.tie) {
          if (!phrase.length) phraseStart = start;
          phrase.push(note);
        }
        previous = note;
        previousStart = start;
      }));
      flush();
    });
  };
})(window.SDAW);
