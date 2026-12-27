/* =============================================================================
 *  PARTDIRECTOR.JS — the Part Director panel
 *  -----------------------------------------------------------------------------
 *  Choose what EVERY instrument (and every voice, the drums and the percussion)
 *  plays in EVERY section of the song:
 *
 *    PARTS    a grid: instruments × sections. Click a cell to set
 *             · its FUNCTION: the style's own part played your way (riffs, power
 *               chords, a theme, a solo, licks… of the band / guitarist / genre),
 *               main melody, solo, riff, chords, arpeggios, bass line, answers,
 *               counter-melody, 2nd / 3rd voice, doubling, background, ostinato,
 *               pedal, drum groove, percussion, silent
 *             · its RHYTHM: the note values it may use (whole … 64th, triplets,
 *               any mix), the feel, how fast / busy, how complex
 *             · its TECHNIQUES (only the ones the instrument can play)
 *             · arpeggio pattern / chord style / bass pattern / groove…
 *             · register, dynamics and a crescendo / diminuendo
 *             Quick SECTION IDEAS set several instruments at once ("bass riff with
 *             chord answers", "a cappella", "build-up"…).
 *    HARMONY  per section: a progression (a library of famous ones or your own),
 *             the chord colour, the harmonic rhythm, the melody's scale / mode
 *    SONG     the emotional climate, expression, the composer for Auto melodies,
 *             a key change for the last chorus, instruments added to any style
 *
 *  Opens from the Full Song panel (before generating) or from the Song / Arrange
 *  toolbar (on the current song: "Apply" rewrites only the cells you changed).
 *  Settings live in opts.director (and in song.gen so a song can be rebuilt).
 * ============================================================================= */
(function (SDAW) {
  'use strict';
  const D = SDAW.director = {};
  const M = SDAW.maestro, C = M.CONFIG;
  const SG = () => SDAW.songgen;

  /* ================================================================ CONFIG == */
  const UI = D.CONFIG = {
    // the quick ideas of a section (they set several instruments at once)
    recipes: [
      ['bassRiffAnswers', 'Bass riff + guitar / keys answer with chords'],
      ['guitarRiffAlone', 'Guitar riff alone (the band waits)'],
      ['bandRiff', 'Whole band in unison on a riff'],
      ['leadLick', 'Lead lick / melody over the band'],
      ['arpIntro', 'Soft arpeggios (guitar / keys / harp), no drums'],
      ['balladIntro', 'Ballad: piano arpeggios + sustained strings'],
      ['powerRiffs', 'Power chords + driving bass + full drums'],
      ['callResponse', 'Call & response: the lead calls, the others answer'],
      ['acapella', 'A cappella (voices only)'],
      ['breakdown', 'Breakdown: drums and bass only'],
      ['buildUp', 'Build-up: snare roll, crescendo, rising strings'],
      ['silence', 'Everyone silent (a stop)'],
      ['reset', 'Reset this section to Auto']
    ]
  };

  /* ============================================================ SETTINGS == */
  D.ensure = function (d) {
    d = d || {};
    d.v = 1; d.parts = d.parts || {}; d.added = d.added || [];
    d.harmony = d.harmony || {}; ['color', 'rhythm', 'prog', 'scale'].forEach(k => { d.harmony[k] = d.harmony[k] || {}; });
    d.climate = d.climate || 'auto'; d.expression = d.expression || 'natural'; d.modulate = d.modulate || 'none';
    if (d.improveMelodies === undefined) d.improveMelodies = true;
    return d;
  };
  D.customCount = d => !d ? 0 : Object.values(d.parts || {}).reduce((a, m) => a + Object.values(m).filter(c => M.cellActive(Object.assign(M.blankCell(), c))).length, 0);
  D.summary = function (d) {
    if (!d) return 'Every instrument on Auto';
    const bits = [];
    const n = D.customCount(d);
    bits.push(n ? n + ' custom part' + (n > 1 ? 's' : '') : 'all parts on Auto');
    if (d.climate && d.climate !== 'auto') bits.push(C.climates[d.climate].n.toLowerCase());
    if ((d.added || []).length) bits.push('+' + d.added.length + ' instrument' + (d.added.length > 1 ? 's' : ''));
    const h = d.harmony || {};
    const hn = ['color', 'rhythm', 'scale'].reduce((a, k) => a + Object.values(h[k] || {}).filter(v => v && v !== 'auto').length, 0) + Object.values(h.prog || {}).filter(v => v && String(v).trim()).length;
    if (hn) bits.push(hn + ' harmony choice' + (hn > 1 ? 's' : ''));
    if (d.modulate && d.modulate !== 'none') bits.push('key change');
    return bits.join(' · ');
  };

  /* =============================================================== MODEL == */
  const FAM_TYPE = { guitar: 'guitar', bass: 'bass', drums: 'drums' };
  function trackEntry(key, name, inst, spec, extra) {
    const sg = SG();
    const type = spec && spec.role === 'drums' ? 'drums' : sg ? sg.instType(inst) : 'keys';
    const fam = M.familyOf({ instrument: inst, name, type: FAM_TYPE[type] || type });
    return Object.assign({ key, name, inst, spec, fam, type }, extra || {});
  }
  /** the instruments and sections of the Full Song panel (before the song exists) */
  function modelFromDialog(o, st, secs) {
    const sg = SG(), tracks = [];
    const heroId = o.melody && o.melody.hero && o.melody.hero !== 'auto' ? o.melody.hero : st.melody && st.melody.heroes && st.melody.heroes[0];
    const heroName = SDAW.legends && SDAW.legends.HEROES[heroId] ? SDAW.legends.HEROES[heroId].name : null;
    st.tracks.forEach(sp => { const tr = o.tracks[sp.id]; if (tr && tr.on) tracks.push(trackEntry(sp.id, sp.name, tr.inst || sp.inst, sp, { styleOK: !st.classical, heroName: sp.lead ? heroName : null })); });
    if (!st.classical) (o.extras || []).forEach((x, i) => { const sp = sg.extraSpec(x, st, i); if (sp) tracks.push(trackEntry(sp.id, sp.name, sp.inst, sp, { styleOK: true })); });
    if (!st.classical && o.vocals === 'singer' && SDAW.vocals && SDAW.vocals.supports(o.genre)) {
      const plan = sg.vocalPlan(o);
      if (plan) [plan.singer].concat(plan.choir).forEach(sp => tracks.push(trackEntry(sp.id, sp.name, sp.inst, sp, { styleOK: true })));
    }
    const d = D.ensure(o.director);
    d.added.forEach(it => tracks.push(trackEntry(it.id, it.name, it.inst, null, { added: true, addRole: it.role })));
    let list = secs;
    if (!st.classical && o.vocals === 'singer' && SDAW.vocals && SDAW.vocals.supports(o.genre)) list = SDAW.balladSolo.form(o,secs,true);
    const keys = M.sectionKeyList(list);
    const sections = list.map((x, i) => ({ key: keys[i], name: x.name, type: x.type, length: x.length, start: x.start }));
    return { tracks, sections, style: st, opts: o, key: o.key, mode: o.mode, classical: !!st.classical };
  }
  /** the instruments and sections of the current song */
  function modelFromSong() {
    const song = SDAW.store.song, sg = SG();
    const recipe = song.gen && song.gen.by === 'songgen' && song.gen.opts && SDAW.STYLES[song.gen.opts.genre] ? song.gen.opts : null;
    const st = recipe && sg ? sg.styleOf(recipe) : (SDAW.STYLES[song.style] || null);
    const opts = recipe ? SDAW.deepCopy(recipe) : { genre: song.style, key: SDAW.noteIndex(song.key), mode: song.scale, seed: 1, melody: {} };
    const env = M.env(song, opts, st);
    const heroId = opts.melody && opts.melody.hero && opts.melody.hero !== 'auto' ? opts.melody.hero : st && st.melody && st.melody.heroes && st.melody.heroes[0];
    const heroName = SDAW.legends && SDAW.legends.HEROES[heroId] ? SDAW.legends.HEROES[heroId].name : null;
    const tracks = song.tracks.map(t => {
      const spec = M.specOf(env, t);
      const e = { key: M.trackKey(t), name: t.name, inst: t.instrument, spec, fam: M.familyOf(t), type: t.type, styleOK: !!(spec && st && !st.classical && recipe), heroName: spec && spec.lead ? heroName : null, trackId: t.id };
      return e;
    });
    const sections = M.sectionsOf(song).map(s => ({ key: s.key, name: s.name, type: s.type, length: s.length, start: s.start }));
    return { tracks, sections, style: st, opts, key: env.keyRoot, mode: env.mode, classical: !!(st && st.classical), song, recipe };
  }

  /* ============================================================= HELPERS == */
  const el = (...a) => SDAW.el(...a);
  const opt = (v, l, cur) => el('option', { value: v, selected: v === cur ? true : null }, l);
  const sel = (list, cur, on, attrs) => el('select', Object.assign({ onchange: e => on(e.target.value) }, attrs || {}), list.map(([v, l]) => opt(v, l, cur)));
  function rolesFor(t, model) {
    const fam = C.families[t.fam] || C.families.piano;
    let roles = fam.roles.slice();
    if (t.styleOK && t.spec) roles.splice(1, 0, 'style');
    return roles;
  }
  function cellTag(t, cell) {
    if (!cell) return { text: 'Auto', color: C.roles.auto.color, auto: true };
    const c = Object.assign(M.blankCell(), cell);
    if (c.role === 'auto') return M.cellActive(c) ? { text: 'Auto +', color: '#7a7f9c', auto: true, extra: true } : { text: 'Auto', color: C.roles.auto.color, auto: true };
    const r = C.roles[c.role] || C.roles.auto;
    let text = r.short;
    if (c.role === 'style') {
      const ch = M.styleChoices(null, t.spec, t.heroName);
      const m = ch && ch.modes.find(([v]) => v === c.stylePlay);
      text = m && c.stylePlay !== 'auto' ? m[1].replace(/\s*\(.*\)$/, '').replace(/ — .*$/, '').slice(0, 14) : 'Style';
      if (c.styleAs && c.styleAs !== 'auto') text += ' ≈' + c.styleAs;
    }
    if (c.role === 'chords' && c.chord !== 'auto') text = (C.chordStyles.find(x => x[0] === c.chord) || [0, text])[1].split(/[ (]/)[0];
    if (c.role === 'arpeggio' && c.arp !== 'auto') text = 'Arp ' + c.arp;
    if (c.role === 'groove' && c.groove !== 'auto') text = (C.grooves.find(x => x[0] === c.groove) || [0, text])[1].split(/[ (]/)[0];
    return { text, color: r.color };
  }

  /* ======================================================= CELL EDITOR == *
   * The editor of ONE cell — shared by the Part Director (song × sections) and the Track
   * Director (one track: its sections or the bars you selected).
   *   x = { t (track entry), s (section / part: name, type, length), cell, save(), model,
   *         roles: [ids], followers: [track entries], styleMode: 'spec' | 'genre' | null,
   *         genre: { defaultGenre, trackType } (genre mode), actions: [buttons], noFollow }     */
  const RHYTHM_ROLES = ['lead', 'solo', 'secondary', 'counter', 'answer', 'background', 'chords', 'arpeggio', 'bass', 'ostinato', 'riff'];
  function cellEditor(x) {
    const { t, s, cell, save, model } = x;
    const box = el('div', { class: 'pd-editor' });
    const famDef = C.families[t.fam] || C.families.piano;
    const set = (k, v) => { cell[k] = v; save(); };
    box.appendChild(el('div', { class: 'pd-ed-head' }, [
      el('span', { class: 'pd-ico big' }, famDef.icon),
      el('div', {}, [el('h3', {}, t.name + ' — ' + s.name.replace(/\s*\(.*\)$/, '')), el('small', {}, t.inst + ' · ' + famDef.n + ' · ' + s.length + ' bar' + (s.length > 1 ? 's' : ''))])
    ]));
    const rows = el('div', { class: 'pd-rows' });
    const row = (label, ctrl, help) => el('div', { class: 'pd-row', 'data-help': help || null }, [el('label', {}, label), ctrl]);
    // FUNCTION
    const roles = x.roles;
    if (!roles.includes(cell.role)) cell.role = 'auto';
    const styleLabel = x.styleMode === 'genre' ? '★ Genre engine — a genre\'s own part (riffs, comping, bass lines, grooves…)'
      : t.heroName ? '🎸 Style of ' + t.heroName + ' / the band — played your way' : '★ The style\'s own part — played your way';
    rows.appendChild(row('Function', sel(roles.map(r => [r, x.labels && x.labels[r] ? x.labels[r] : r === 'style' ? styleLabel : C.roles[r].n]), cell.role, v => set('role', v), { 'data-order': 'keep', class: 'pd-role' }),
      'What this instrument does here. "Style" keeps the band\'s / guitarist\'s / genre\'s own vocabulary and lets you choose what it plays.'));
    const role = cell.role;
    if(x.vocalTrack && role!=='rest'){
      rows.append(row('Delivery',sel([['','Keep current delivery'],...SDAW.delivery.choices],cell.delivery||'',v=>set('delivery',v),{'aria-label':'Vocal delivery','data-order':'keep'})));
      if(['turns','vowels','response'].includes(role)){
        rows.append(row('Phrasing',sel([['auto','Vary the phrases'],['short','A short reply'],['long','One long phrase'],['pair','Two with a breath'],['trio','Three spaced phrases']],cell.turn||'auto',v=>set('turn',v),{'aria-label':'Phrasing','data-order':'keep'})),
          row('Vowel',sel([['auto','Vary vowels'],['ah','Ah'],['oh','Oh'],['ooh','Ooh']],cell.vowel||'auto',v=>set('vowel',v),{'aria-label':'Vowel','data-order':'keep'})),
          row('Register',sel([['auto','Comfortable'],['low','Lower'],['top','Higher']],cell.register||'auto',v=>set('register',v))),
          row('Dynamics',sel(C.dynamics,cell.dyn,v=>set('dyn',v))));
        box.append(rows,el('p',{class:'st-note'},'Replaces the selected bars with wordless singing. Short ranges fit fewer replies. For the same words and notes, choose Track → Vocal delivery.'));
        if(x.actions)box.append(el('div',{class:'pd-actions'},x.actions));
        return box;
      }
    }
    // STYLE (the band's / guitarist's engine)
    if (role === 'style' && x.styleMode !== 'genre') {
      const ch = M.styleChoices(model.style, t.spec, t.heroName) || { modes: [['auto', 'Auto']] };
      rows.appendChild(row('It plays', sel(ch.modes, cell.stylePlay, v => set('stylePlay', v), { 'data-order': 'keep' }), 'What the style\'s engine plays here (its riffs, power chords, arpeggios, a theme, a solo…).'));
      rows.appendChild(row('Like', sel(M.SECTION_AS, cell.styleAs, v => set('styleAs', v), { 'data-order': 'keep' }), 'Play it the way the style plays another section: a chorus groove in a verse, a sung intro, a solo feel in the bridge…'));
    }
    // STYLE (any genre engine of the program — songs made by hand, or another genre)
    if (role === 'style' && x.styleMode === 'genre') genreRows(x, rows, row, set);
    // FOLLOW (roles that play with another line)
    if (!x.noFollow && ['answer', 'counter', 'harmony2', 'harmony3', 'double', 'secondary', 'background'].includes(role))
      rows.appendChild(row('Plays with', sel([['auto', 'Auto (the lead / singer here)']].concat((x.followers || []).map(f => [f.key, f.name])), cell.follow, v => set('follow', v), { 'data-order': 'keep' }), 'The line it answers, harmonizes or doubles.'));
    if (['harmony2', 'harmony3', 'secondary', 'counter', 'answer'].includes(role)) rows.appendChild(row('Placed', sel(C.harmonyPlacement, cell.place, v => set('place', v), { 'data-order': 'keep' })));
    if (role === 'double') rows.appendChild(row('Doubling', sel(C.doubleModes, cell.double, v => set('double', v), { 'data-order': 'keep' })));
    if (role === 'answer') rows.appendChild(row('Answers with', sel(C.answerWith, cell.answerWith, v => set('answerWith', v), { 'data-order': 'keep' })));
    if (role === 'riff') rows.appendChild(row('The riff', sel(C.riffFollow, cell.riffFollow, v => set('riffFollow', v), { 'data-order': 'keep' })));
    if (role === 'chords') rows.appendChild(row('Chord style', sel(C.chordStyles, cell.chord, v => set('chord', v), { 'data-order': 'keep' }), 'How the chords are played: strummed, power chords, inverted triads, passing bass notes, fills, chord melody, swing, skank…'));
    if (role === 'arpeggio') rows.appendChild(row('Arpeggio', sel(C.arpPatterns, cell.arp, v => set('arp', v), { 'data-order': 'keep' })));
    if (role === 'bass') rows.appendChild(row('Bass line', sel(C.bassPatterns, cell.bass, v => set('bass', v), { 'data-order': 'keep' })));
    if (role === 'pedal' || (role === 'bass' && cell.bass === 'pedal')) rows.appendChild(row('Pedal note', sel(C.pedalNotes, cell.pedalNote || '1', v => set('pedalNote', v), { 'data-order': 'keep' })));
    if (role === 'perc') rows.appendChild(row('Percussion', sel(C.percParts, cell.perc, v => set('perc', v), { 'data-order': 'keep' })));
    if (role === 'groove') {
      rows.appendChild(row('Groove', sel(C.grooves, cell.groove, v => set('groove', v), { 'data-order': 'keep' })));
      rows.appendChild(row('Fills', sel(C.fills, cell.fill, v => set('fill', v), { 'data-order': 'keep' })));
      rows.appendChild(row('Crash', sel(C.crashes, cell.crash, v => set('crash', v), { 'data-order': 'keep' })));
    }
    box.appendChild(rows);
    // RHYTHM
    if (RHYTHM_ROLES.includes(role)) box.appendChild(rhythmBlock(cell, save));
    if (role === 'style') box.appendChild(sliderBlock(cell, save, 'How busy (the engine\'s density)', 'How complex'));
    // TECHNIQUES
    if (role !== 'rest' && famDef.tech.length) {
      const on = new Set(cell.tech || []);
      box.appendChild(el('div', { class: 'ag-sub', 'data-help': role === 'auto' || role === 'style' ? 'Added on top of the style\'s own part.' : 'Ticked techniques are used where they fit (long notes, phrase ends, fast steps…). None ticked = the instrument\'s natural ones.' },
        'Techniques' + (role === 'auto' || role === 'style' ? ' (added to the style\'s part)' : '')));
      box.appendChild(el('div', { class: 'pd-chips' }, famDef.tech.map(id => el('button', {
        class: 'pd-chip' + (on.has(id) ? ' on' : ''), onclick: () => { if (on.has(id)) on.delete(id); else on.add(id); cell.tech = [...on]; save(); }
      }, C.techniques[id] || id))));
    }
    // EXPRESSION
    if (role !== 'rest') {
      const ex = el('div', { class: 'pd-rows three' });
      if (t.fam !== 'drums') ex.appendChild(row('Register', sel(C.registers, cell.register, v => set('register', v), { 'data-order': 'keep' })));
      ex.appendChild(row('Dynamics', sel(C.dynamics, cell.dyn, v => set('dyn', v), { 'data-order': 'keep' })));
      if (t.fam !== 'drums') ex.appendChild(row('Shape', sel(C.shapes, cell.shape, v => set('shape', v), { 'data-order': 'keep' })));
      box.appendChild(el('div', { class: 'ag-sub' }, 'Expression'));
      box.appendChild(ex);
    }
    if (x.actions && x.actions.length) box.appendChild(el('div', { class: 'pd-actions' }, x.actions));
    const rdesc = C.roles[role] ? C.roles[role].n : '';
    box.appendChild(el('p', { class: 'st-note' }, role === 'auto' ? (x.autoNote || 'Auto: the style writes this part (any technique, dynamics or register you choose here is added on top).') : role === 'style'
      ? (x.styleMode === 'genre' ? 'The genre engine of the program writes this part with the genre\'s own patterns — you choose the genre, what it plays and like which section.'
        : 'The ' + (t.heroName ? t.heroName + ' / band' : 'style\'s') + ' engine writes this part with its own vocabulary — you choose what it plays and like which section.')
      : rdesc + '. Written by the Maestro composer: phrases, cadences and techniques fitted to the chords.'));
    return box;
  }
  /** genre mode of the Style function: any genre of the library + what it plays (autogen.js) */
  function genreRows(x, rows, row, set) {
    const AGC = SDAW.autogen.CONFIG, t = x.t, cell = x.cell;
    if (cell.genre === undefined) cell.genre = x.genre && x.genre.defaultGenre || 'Generic';
    const type = t.type;
    const styles = ['Generic'].concat(Object.keys(SDAW.STYLES || {}));
    rows.appendChild(row('Genre', sel(styles.map(g => [g, g === 'Generic' ? 'Generic (no genre)' : g]), cell.genre, v => { cell.genre = v; cell.agPlay = ''; x.save(); }),
      'The genre whose real patterns, voicings, bass lines and scales the engine uses'));
    const roles = AGC.roles.filter(([v]) => type === 'drums' ? v === 'drums' || v === 'auto' : v !== 'drums' && (v !== 'strum' || type === 'guitar'));
    if (!cell.agRole || !roles.some(r => r[0] === cell.agRole)) cell.agRole = 'auto';
    rows.appendChild(row('Part', sel(roles, cell.agRole, v => { cell.agRole = v; cell.agPlay = ''; x.save(); }, { 'data-order': 'keep' }), 'Melody, counter-melody, harmony, strumming, arpeggio, bass or drums'));
    const autoR = SDAW.autogen.autoRole(SDAW.store.track(x.genre.trackId), SDAW.store.song);
    const roleNow = cell.agRole === 'auto' ? autoR : cell.agRole;
    const PL = (SG() && SG().PLAY_LABEL) || {};
    const playOpts = type === 'drums' ? [] : roleNow === 'bass' ? ['style', 'roots', '8ths', 'walking', 'boogie', 'tumbao']
      : roleNow === 'melody' || roleNow === 'counter' ? [] : roleNow === 'horns' ? ['riffs', 'answers']
      : type === 'guitar' ? ['mix', 'strum', 'arp', 'chords', 'power', 'funk', 'boomchick', 'bossa', 'shuffle'] : ['mix', 'chords', 'arp', 'pad', 'montuno', 'montuno-light', 'jazz'];
    if (playOpts.length && cell.genre !== 'Generic') rows.appendChild(row('It plays', sel([['', 'Genre default']].concat(playOpts.map(v => [v, PL[v] || v])), cell.agPlay || '', v => set('agPlay', v), { 'data-order': 'keep' })));
    if (SDAW.legends && roleNow === 'melody' && type === 'guitar') {
      const stH = cell.genre !== 'Generic' ? SDAW.STYLES[cell.genre] : null;
      rows.appendChild(row('🎸 In the style of', sel(SDAW.legends.options(stH), cell.hero || 'auto', v => set('hero', v)), 'Scales, techniques and phrasing of a great guitarist (original phrases over your chords)'));
    }
    rows.appendChild(row('Like', sel(M.SECTION_AS, cell.styleAs, v => set('styleAs', v), { 'data-order': 'keep' }), 'Play it the way the genre plays another section'));
  }
  function rhythmBlock(cell, save) {
    const blk = el('div', { class: 'pd-rhythm' });
    const on = new Set(cell.values || []);
    blk.appendChild(el('div', { class: 'ag-sub', 'data-help': 'The note values this instrument may use here. Tick several to combine them (e.g. quarters + 8ths, 32nds + 64ths, triplets). None ticked = the function\'s natural rhythm.' }, 'Rhythm — note values (combine freely)'));
    blk.appendChild(el('div', { class: 'pd-values' }, C.valueOrder.map(k => {
      const v = C.values[k];
      return el('button', { class: 'pd-val' + (on.has(k) ? ' on' : ''), title: v.n, onclick: () => { if (on.has(k)) on.delete(k); else on.add(k); cell.values = C.valueOrder.filter(y => on.has(y)); save(); } },
        [el('span', { class: 'pd-sym' }, v.sym), el('small', {}, v.n)]);
    })));
    const presets = el('select', { 'data-order': 'keep', onchange: e => { const p = C.rhythmPresets[+e.target.value]; if (p) { cell.values = p[1].slice(); save(); } } },
      [opt('', 'Quick sets…', '')].concat(C.rhythmPresets.map((p, i) => opt(String(i), p[0], ''))));
    blk.appendChild(el('div', { class: 'pd-rows' }, [
      el('div', { class: 'pd-row' }, [el('label', {}, 'Quick set'), presets]),
      el('div', { class: 'pd-row' }, [el('label', {}, 'Feel'), sel(C.feels, cell.feel, v => { cell.feel = v; save(); }, { 'data-order': 'keep' })])
    ]));
    blk.appendChild(sliderBlock(cell, save, 'Speed (busy)', 'Complexity'));
    return blk;
  }
  function sliderBlock(cell, save, l1, l2) {
    const mk = (key, label, fmt) => {
      const auto = cell[key] === null || cell[key] === undefined;
      const val = el('span', { class: 'st-val' }, auto ? 'Auto' : fmt(cell[key]));
      const range = el('input', { type: 'range', min: 0, max: 1, step: 0.05, value: auto ? 0.5 : cell[key], disabled: auto ? true : null,
        oninput: e => { cell[key] = parseFloat(e.target.value); val.textContent = fmt(cell[key]); }, onchange: () => save() });
      const chk = el('input', { type: 'checkbox', checked: auto ? true : null, onchange: e => { cell[key] = e.target.checked ? null : 0.5; save(); } });
      return el('div', { class: 'pd-row' }, [el('label', {}, label), el('div', { class: 'pd-slider' }, [range, val, el('label', { class: 'pd-auto' }, [chk, 'auto'])])]);
    };
    return el('div', { class: 'pd-rows' }, [
      mk('speed', l1, v => v < 0.2 ? 'Very slow' : v < 0.4 ? 'Slow' : v < 0.6 ? 'Medium' : v < 0.8 ? 'Fast' : 'Very fast'),
      mk('complexity', l2, v => v < 0.3 ? 'Simple' : v < 0.7 ? 'Normal' : 'Advanced')
    ]);
  }

  /* =============================================================== PANEL == */
  /**
   * ctx = { opts, style, sections (dialog) , onClose } → edits opts.director in place
   * or { song: true } → edits a copy of the current song's settings, "Apply" rewrites the song
   */
  D.open = function (ctx) {
    ctx = ctx || {};
    const songMode = !!ctx.song;
    let model, d, before;
    if (songMode) {
      model = modelFromSong();
      const saved = (model.song.gen && ((model.song.gen.opts && model.song.gen.opts.director) || model.song.gen.director)) || null;
      d = D.ensure(SDAW.deepCopy(saved || {}));
      before = SDAW.deepCopy(d);
    } else {
      ctx.opts.director = D.ensure(ctx.opts.director);
      d = ctx.opts.director;
      model = modelFromDialog(ctx.opts, ctx.style, ctx.sections);
    }
    let tab = 'parts';
    let selT = (model.tracks.find(t => t.spec && t.spec.lead) || model.tracks[0] || {}).key;
    let selS = (model.sections[0] || {}).key;
    const root = el('div', { class: 'pd-root' });
    const close = () => { back.remove(); if (ctx.onClose) ctx.onClose(); };
    const getCell = (tk, sk) => d.parts[tk] && d.parts[tk][sk] ? Object.assign(M.blankCell(), d.parts[tk][sk]) : null;
    const putCell = (tk, sk, cell) => {
      d.parts[tk] = d.parts[tk] || {};
      if (!cell || !M.cellActive(Object.assign(M.blankCell(), cell))) { delete d.parts[tk][sk]; if (!Object.keys(d.parts[tk]).length) delete d.parts[tk]; }
      else d.parts[tk][sk] = SDAW.deepCopy(cell);
    };
    const refresh = () => { if (!songMode && ctx.style) model = modelFromDialog(ctx.opts, ctx.style, ctx.sections); render(); };

    function render() {
      const scroll = root.querySelector('.pd-grid-wrap');
      const sx = scroll ? scroll.scrollLeft : 0, sy = scroll ? scroll.scrollTop : 0;
      root.innerHTML = '';
      root.appendChild(el('div', { class: 'pd-tabs' }, [['parts', '🎚 Parts — instrument × section'], ['harmony', '🎼 Harmony'], ['song', '✨ Song & climate']].map(([k, l]) =>
        el('button', { class: 'pd-tab' + (tab === k ? ' active' : ''), onclick: () => { tab = k; render(); } }, l))));
      if (tab === 'parts') renderParts(); else if (tab === 'harmony') renderHarmony(); else renderSong();
      const sc2 = root.querySelector('.pd-grid-wrap');
      if (sc2) { sc2.scrollLeft = sx; sc2.scrollTop = sy; }
      SDAW.sortSelects(root);
    }

    /* ---------------------------------------------------------- PARTS -- */
    function renderParts() {
      const wrap = el('div', { class: 'pd-parts' });
      // the grid
      const grid = el('div', { class: 'pd-grid', style: { gridTemplateColumns: '190px repeat(' + model.sections.length + ', minmax(84px, 1fr))' } });
      grid.appendChild(el('div', { class: 'pd-corner' }, 'Instrument \\ Section'));
      model.sections.forEach(s => grid.appendChild(el('button', {
        class: 'pd-sec' + (s.key === selS ? ' sel' : ''), style: { '--sc': (SDAW.autogen.CONFIG.sectionColors[s.type] || '#8a8cc8') },
        'data-help': s.name + ' — ' + s.length + ' bars. Click to edit this section.', onclick: () => { selS = s.key; render(); }
      }, [el('b', {}, s.name.replace(/\s*\(.*\)$/, '')), el('small', {}, s.length + ' bars')])));
      model.tracks.forEach(t => {
        const fam = C.families[t.fam] || C.families.piano;
        const n = d.parts[t.key] ? Object.keys(d.parts[t.key]).length : 0;
        grid.appendChild(el('button', { class: 'pd-inst' + (t.key === selT ? ' sel' : ''), onclick: () => { selT = t.key; render(); }, 'data-help': t.name + ' · ' + t.inst + ' · ' + fam.n },
          [el('span', { class: 'pd-ico' }, fam.icon), el('span', { class: 'pd-iname' }, t.name), n ? el('em', {}, String(n)) : null, t.added ? el('i', { class: 'pd-added' }, '＋') : null]));
        model.sections.forEach(s => {
          const addItem = t.added ? d.added.find(it => it.id === t.key) : null;
          const tag = cellTag(t, getCell(t.key, s.key) || (addItem ? Object.assign({}, addItem.cell || {}, { role: addItem.role || 'background' }) : null));
          grid.appendChild(el('button', {
            class: 'pd-cell' + (t.key === selT && s.key === selS ? ' sel' : '') + (tag.auto ? ' auto' : ''), style: { '--rc': tag.color },
            'data-help': t.name + ' in ' + s.name + ': ' + tag.text, onclick: () => { selT = t.key; selS = s.key; render(); }
          }, tag.text));
        });
      });
      wrap.appendChild(el('div', { class: 'pd-grid-wrap' }, grid));
      // under the grid: the editor of the selected cell + the section ideas / added instruments
      const lower = el('div', { class: 'pd-lower' });
      lower.appendChild(editor());
      lower.appendChild(sidePanel());
      wrap.appendChild(lower);
      root.appendChild(wrap);
    }

    function sidePanel() {
      const box = el('div', { class: 'pd-side' });
      const s = model.sections.find(x => x.key === selS) || model.sections[0];
      box.appendChild(el('div', { class: 'ag-sub' }, '💡 Quick ideas for ' + (s ? s.name.replace(/\s*\(.*\)$/, '') : 'this section')));
      box.appendChild(el('div', { class: 'pd-recipes' }, UI.recipes.map(([id, label]) => el('button', { class: 'btn small pd-recipe', 'data-help': 'Sets several instruments of this section at once. You can change each one afterwards.', onclick: () => { applyRecipe(id, s); render(); } }, label))));
      // instruments added to the song
      box.appendChild(el('div', { class: 'ag-sub', 'data-help': 'Any instrument can join any style — strings in a rock song, epic drums in a symphony, a choir in a ballad. It is written by the Maestro composer with the function you give it.' }, '＋ Add an instrument to this song'));
      const choice = el('select', { class: 'pd-add-sel' }, [opt('', 'Choose an instrument…', '')].concat(C.addable.map(([grp, items], gi) => el('optgroup', { label: grp }, items.map(([inst, name, role], ii) => opt(gi + '|' + ii, name + ' — ' + C.roles[role].short.toLowerCase(), ''))))));
      box.appendChild(el('div', { class: 'pd-add' }, [choice, el('button', { class: 'btn small primary', onclick: () => {
        if (!choice.value) return SDAW.toast('Choose an instrument to add');
        const [gi, ii] = choice.value.split('|').map(Number);
        const [inst, name, role, cellDefaults] = C.addable[gi][1][ii];
        const id = 'mx' + Date.now().toString(36);
        d.added.push(Object.assign({ id, inst, name, role }, cellDefaults ? { cell: SDAW.deepCopy(cellDefaults) } : {}));
        if (songMode) model.tracks.push(trackEntry(id, name, inst, null, { added: true, addRole: role })); else refresh();
        selT = id; render();
      } }, 'Add')]));
      if (d.added.length) box.appendChild(el('div', { class: 'pd-addlist' }, d.added.map((it, i) => el('div', { class: 'pd-additem' }, [
        el('span', {}, '＋ ' + it.name + ' · ' + (C.roles[it.role] || C.roles.background).short),
        (songMode && model.song.tracks.some(t => t.styleTrack === it.id)) ? el('small', {}, 'in the song') : el('button', { class: 'btn small', title: 'Remove', onclick: () => {
          d.added.splice(i, 1); delete d.parts[it.id];
          if (songMode) model.tracks = model.tracks.filter(t => t.key !== it.id); else refresh();
          selT = (model.tracks[0] || {}).key; render();
        } }, '✕')]))));
      return box;
    }

    function editor() {
      const t = model.tracks.find(x => x.key === selT), s = model.sections.find(x => x.key === selS);
      if (!t || !s) return el('div', { class: 'pd-editor' }, el('p', { class: 'st-note' }, 'Choose an instrument and a section in the grid.'));
      const stored = getCell(t.key, s.key);
      const addItem = t.added ? d.added.find(it => it.id === t.key) : null;
      const cell = stored || Object.assign(M.blankCell(), addItem ? Object.assign({}, addItem.cell || {}, { role: addItem.role || 'background' }) : {});
      const save = () => { putCell(t.key, s.key, cell); render(); };
      const sameType = model.sections.filter(x => x.type === s.type);
      const idx = model.sections.indexOf(s);
      return cellEditor({
        t, s, cell, save, model, roles: rolesFor(t, model), styleMode: t.styleOK && t.spec ? 'spec' : null,
        followers: model.tracks.filter(x => x.key !== t.key && !['drums', 'timpani', 'orchperc'].includes(x.fam)),
        actions: [
          el('button', { class: 'btn small', onclick: () => { model.sections.forEach(x => putCell(t.key, x.key, cell)); render(); }, 'data-help': 'The same choice for ' + t.name + ' in every section' }, '⇉ All sections'),
          sameType.length > 1 ? el('button', { class: 'btn small', onclick: () => { sameType.forEach(x => putCell(t.key, x.key, cell)); render(); } }, '⇉ Every ' + s.type) : null,
          idx > 0 ? el('button', { class: 'btn small', onclick: () => { const p = getCell(t.key, model.sections[idx - 1].key); putCell(t.key, s.key, p); render(); } }, '⇠ Copy previous section') : null,
          el('button', { class: 'btn small', onclick: () => { putCell(t.key, s.key, null); render(); } }, '↺ Auto')
        ]
      });
    }

    /* -------------------------------------------------------- RECIPES -- */
    function applyRecipe(id, s) {
      if (!s) return;
      const T = model.tracks;
      const put = (t, cell) => { if (t) putCell(t.key, s.key, Object.assign(M.blankCell(), cell)); };
      const isLead = t => t.spec && (t.spec.lead || t.spec.role === 'melody');
      const voices = T.filter(t => t.fam === 'voice');
      const guitars = T.filter(t => t.fam === 'guitar' && !isLead(t));
      const leadG = T.find(t => isLead(t)) || T.find(t => t.fam === 'guitar');
      const bass = T.find(t => t.fam === 'bass') || T.find(t => t.spec && t.spec.role === 'bass');
      const drums = T.filter(t => t.fam === 'drums');
      const keys = T.filter(t => ['piano', 'pad', 'harp'].includes(t.fam));
      const strings = T.filter(t => t.fam === 'bowed' || t.fam === 'pad');
      const riffPlay = t => t.spec && t.spec.plays ? ['vh', 'bandriff', 'octriff', 'power', 'pedal', 'gallop', 'arpriff', 'hendrix', 'texas', 'funkline', 'bassriff'].find(p => t.spec.plays.includes(p)) : null;
      const rest = (except) => T.forEach(t => { if (!except.includes(t)) put(t, { role: 'rest' }); });
      const styleOr = (t, play, fallback) => t && t.styleOK && play ? put(t, { role: 'style', stylePlay: play }) : put(t, fallback);
      switch (id) {
        case 'bassRiffAnswers':
          put(bass, { role: 'riff' });
          guitars.concat(keys).forEach(t => put(t, { role: 'answer', answerWith: 'chords' }));
          if (leadG && !guitars.includes(leadG)) put(leadG, { role: 'rest' });
          drums.forEach(t => put(t, { role: 'groove', groove: 'sparse' }));
          voices.forEach(t => put(t, { role: 'rest' }));
          break;
        case 'guitarRiffAlone': {
          const g = guitars[0] || leadG;
          rest([g]);
          styleOr(g, riffPlay(g), { role: 'riff' });
          break;
        }
        case 'bandRiff': {
          const g = guitars[0] || leadG;
          styleOr(g, riffPlay(g), { role: 'riff' });
          if (bass) put(bass, { role: 'double', follow: g ? g.key : 'auto', double: 'octDown' });
          guitars.slice(1).concat(leadG && leadG !== g ? [leadG] : []).forEach(t => put(t, { role: 'double', follow: g ? g.key : 'auto', double: 'unison' }));
          drums.forEach(t => put(t, { role: 'groove', groove: 'full', crash: 'yes' }));
          break;
        }
        case 'leadLick':
          if (leadG) styleOr(leadG, leadG.spec && leadG.spec.lead ? 'melody' : null, { role: 'lead' });
          break;
        case 'arpIntro':
          T.forEach(t => {
            if (['guitar', 'piano', 'harp'].includes(t.fam) && !isLead(t)) put(t, { role: 'arpeggio', dyn: 'p', tech: ['pedalRing'] });
            else if (t.fam === 'drums' || t.fam === 'voice' || isLead(t)) put(t, { role: 'rest' });
            else if (t.fam === 'bass') put(t, { role: 'bass', bass: 'roots', values: ['h', 'w'], dyn: 'p' });
            else if (t.fam === 'bowed' || t.fam === 'pad') put(t, { role: 'background', dyn: 'p' });
          });
          break;
        case 'balladIntro':
          T.forEach(t => {
            if (t.fam === 'piano' || t.fam === 'harp') put(t, { role: 'arpeggio', arp: 'flowing', dyn: 'mp', tech: ['pedalRing'] });
            else if (t.fam === 'bowed' || t.fam === 'pad') put(t, { role: 'background', dyn: 'p', shape: 'swell' });
            else put(t, { role: 'rest' });
          });
          break;
        case 'powerRiffs':
          guitars.forEach(t => styleOr(t, t.spec && t.spec.plays && t.spec.plays.includes('power') ? 'power' : null, { role: 'chords', chord: 'power' }));
          if (bass) put(bass, { role: 'bass', bass: 'driving' });
          drums.forEach(t => put(t, { role: 'groove', groove: 'full', crash: 'yes' }));
          break;
        case 'callResponse': {
          const lead = T.find(t => t.key === 'vox') || leadG;
          if (lead && lead !== leadG && leadG) put(leadG, { role: 'answer', answerWith: 'echo' });
          T.filter(t => ['winds', 'brass', 'bowed', 'piano'].includes(t.fam) && t !== lead).slice(0, 2).forEach((t, i) => put(t, { role: 'answer', answerWith: i ? 'chords' : 'melody' }));
          break;
        }
        case 'acapella':
          T.forEach(t => { if (t.fam !== 'voice') put(t, { role: 'rest' }); });
          if (!voices.length) SDAW.toast('This song has no voices — choose "With singer" or add a voice first');
          break;
        case 'breakdown': rest(drums.concat(bass ? [bass] : [])); break;
        case 'buildUp':
          drums.forEach(t => put(t, { role: 'groove', groove: 'build' }));
          strings.forEach(t => put(t, { role: 'background', shape: 'cresc' }));
          T.filter(t => !drums.includes(t) && !strings.includes(t)).forEach(t => put(t, { role: 'auto', shape: 'cresc' }));
          T.filter(t => t.fam === 'timpani').forEach(t => put(t, { role: 'perc', perc: 'build' }));
          break;
        case 'silence': rest([]); break;
        case 'reset': T.forEach(t => putCell(t.key, s.key, null)); break;
        default: break;
      }
    }

    /* -------------------------------------------------------- HARMONY -- */
    function renderHarmony() {
      const h = d.harmony;
      const box = el('div', { class: 'pd-harmony' });
      if (model.classical && !songMode) box.appendChild(el('p', { class: 'st-note' }, 'The chamber / orchestral styles choose their harmony in their own panel; chord colours, harmonic rhythm and the melody scale here still apply.'));
      if (songMode) box.appendChild(el('p', { class: 'st-note' }, 'Harmony changes rebuild the whole song from its recipe (button "Rebuild the song" below).'));
      const groups = [...new Set(model.sections.map(s => SG().groupOf(s.type)))];
      const flats = SG().prefersFlats(model.key, model.mode);
      const names = { intro: 'Intro', verse: 'Verses', pre: 'Pre-chorus', chorus: 'Choruses', bridge: 'Bridge', solo: 'Solo', outro: 'Outro' };
      const tbl = el('div', { class: 'pd-htable' });
      tbl.appendChild(el('div', { class: 'pd-hrow head' }, ['Section', 'Progression', 'Chord colour', 'Harmonic rhythm', 'Melody scale / mode'].map(x => el('b', {}, x))));
      groups.forEach(g => {
        const cur = h.prog[g] || '';
        const lib = C.progressions;
        const inLib = lib.some(p => p[0] === cur);
        const progSel = el('select', { 'data-order': 'keep', onchange: e => { const v = e.target.value; if (v === 'custom') { h.prog[g] = cur || (model.mode === 'minor' ? 'i bVI bIII bVII' : 'I V vi IV'); } else h.prog[g] = v; render(); } }, [
          opt('', 'Auto — the style\'s progression', cur),
          el('optgroup', { label: model.mode === 'minor' ? 'Minor (this song)' : 'Major (this song)' }, lib.filter(p => p[2] === model.mode).map(p => opt(p[0], p[1] + ' · ' + p[0], cur))),
          el('optgroup', { label: model.mode === 'minor' ? 'Major colours' : 'Minor colours' }, lib.filter(p => p[2] !== model.mode).map(p => opt(p[0], p[1] + ' · ' + p[0], cur))),
          opt('custom', 'Your own (type Roman numerals)…', cur && !inLib ? 'custom' : '')
        ]);
        const cell = el('div', { class: 'pd-prog' }, [progSel]);
        if (cur && !inLib) cell.appendChild(el('input', { type: 'text', value: cur, placeholder: 'e.g. I V vi IV  ·  i bVII bVI V  ·  ii7-V7 Imaj7', onchange: e => { h.prog[g] = e.target.value.trim(); render(); } }));
        if (cur) cell.appendChild(el('div', { class: 'sg-chords' }, cur.split(/\s+/).filter(Boolean).map(tk => el('span', {}, tk.split('-').map(x => SG().romanToName(x, model.key, flats)).join('·')))));
        tbl.appendChild(el('div', { class: 'pd-hrow' }, [
          el('b', { style: { color: SDAW.autogen.CONFIG.sectionColors[g] || '#9b5cff' } }, names[g] || g), cell,
          sel(C.chordColors, h.color[g] || 'auto', v => { h.color[g] = v; render(); }, { 'data-order': 'keep' }),
          sel(C.harmRhythms, h.rhythm[g] || 'auto', v => { h.rhythm[g] = v; render(); }, { 'data-order': 'keep' }),
          sel(C.melodyScales.map(x => [x, x === 'auto' ? 'Auto (the key)' : x]), h.scale[g] || 'auto', v => { h.scale[g] = v; render(); }, { 'data-order': 'keep' })
        ]));
      });
      box.appendChild(tbl);
      box.appendChild(el('p', { class: 'st-note' }, 'Progressions in Roman numerals: capitals = major, small = minor, b / # = borrowed roots, 7 maj7 9 sus4 add9 ø o = colours, "V/VII" = V over the VII bass, "ii7-V7" = two chords in one bar. Chord colours change every instrument of the song (voicings, bass, melodies). The melody scale is used by the Maestro parts.'));
      root.appendChild(box);
    }

    /* ----------------------------------------------------------- SONG -- */
    function renderSong() {
      const box = el('div', { class: 'pd-song' });
      const row = (label, ctrl, help) => el('div', { class: 'pd-row wide', 'data-help': help || null }, [el('label', {}, label), ctrl]);
      box.appendChild(el('div', { class: 'ag-sub' }, 'Emotional climate'));
      box.appendChild(el('div', { class: 'pd-climates' }, Object.entries(C.climates).map(([id, c]) => el('button', {
        class: 'pd-climate' + (d.climate === id ? ' on' : ''), onclick: () => { d.climate = id; render(); }
      }, c.n))));
      const cl = C.climates[d.climate];
      box.appendChild(el('p', { class: 'st-note' }, d.climate === 'auto' ? 'Auto: the style\'s own character.' :
        cl.n + ': dynamics ' + (cl.dyn > 0 ? '+' : '') + cl.dyn + ', Maestro parts ' + (cl.speed > 0 ? 'faster' : cl.speed < 0 ? 'calmer' : 'as chosen') + ', chord colour "' + cl.color + '" on the sections left on Auto' +
        (model.style && model.style.profile && model.style.profile.symphonic ? ', symphonic journey "' + cl.emotion + '" (timpani, percussion and brass follow it)' : '') + '.'));
      box.appendChild(el('div', { class: 'ag-sub' }, 'Musicality'));
      box.appendChild(row('Expression', sel(C.expressions, d.expression, v => { d.expression = v; render(); }, { 'data-order': 'keep' }), 'Dynamics of the whole song (louder choruses, crescendos into them, a fading outro), phrasing (high notes sing louder) and a human touch.'));
      box.appendChild(row('Composer', el('label', { class: 'ag-check-opt' }, [el('input', { type: 'checkbox', checked: d.improveMelodies ? true : null, onchange: e => { d.improveMelodies = e.target.checked; } }),
        'Maestro composer for the Auto melodies and the singer (phrases, cadences, themes that return, appoggiaturas). The guitar heroes, blues and jazz engines keep their own style.']),
      'Off = the previous melody engine.'));
      box.appendChild(row('Key change', sel(C.modulations, d.modulate, v => { d.modulate = v; render(); }, { 'data-order': 'keep' }), 'The last chorus rises (the classic lift of the great pop and rock ballads).'));
      box.appendChild(el('div', { class: 'ag-sub' }, 'Summary'));
      box.appendChild(el('p', { class: 'st-note' }, D.summary(d)));
      box.appendChild(el('button', { class: 'btn small', onclick: () => { d.parts = {}; render(); } }, '↺ Every part back to Auto'));
      root.appendChild(box);
    }

    /* ---------------------------------------------------------- FOOTER -- */
    const foot = el('div', { class: 'ag-foot' });
    if (songMode) {
      foot.append(
        el('span', { class: 'sg-warn' }, model.recipe ? 'Apply = only the cells you changed are rewritten (Ctrl+Z undoes it).' : 'This song has no recipe: cells set back to Auto keep the notes they have.'),
        el('span', { class: 'spacer' }),
        el('button', { class: 'btn', onclick: () => back.remove() }, 'Cancel'),
        model.recipe ? el('button', { class: 'btn', 'data-help': 'Rebuild the whole song (same idea) with every setting of this panel — harmony and climate included. Manual edits of the song are replaced (Ctrl+Z restores).', onclick: () => {
          const o2 = SDAW.deepCopy(model.song.gen.opts); o2.director = SDAW.deepCopy(d);
          back.remove(); setTimeout(() => SG().generateFullSong(o2), 20);
        } }, '⟳ Rebuild the song') : null,
        el('button', { class: 'btn primary', onclick: () => {
          let n = 0;
          try { n = M.applyToSong(d, before); } catch (e) { console.error(e); SDAW.toast('Part Director: ' + e.message); return; }
          back.remove();
          SDAW.toast(n ? '🎛 ' + n + ' part' + (n > 1 ? 's' : '') + ' rewritten — Ctrl+Z restores' : 'Nothing changed in the parts');
        } }, '🎛 Apply to the song'));
    } else {
      foot.append(el('span', { class: 'sg-warn' }, 'Your choices are used when the song is generated. Cells on Auto keep the style\'s own parts.'), el('span', { class: 'spacer' }),
        el('button', { class: 'btn primary', onclick: close }, 'Done'));
    }
    const back = el('div', { class: 'modal-back pd-back', onmousedown: e => { if (e.target === back) { if (songMode) back.remove(); else close(); } } }, [
      el('div', { class: 'modal pd-modal' }, [
        el('button', { class: 'close', onclick: () => { if (songMode) back.remove(); else close(); } }, '×'),
        el('h2', {}, '🎛 Part Director'),
        el('div', { class: 'st-note', style: { marginTop: 0 } }, 'Choose what every instrument, voice and drum plays in every part of the song — its function, rhythm, techniques and expression. The style of the band / guitarist / genre is kept wherever you want it.'),
        root, foot
      ])
    ]);
    SDAW.$('#modalRoot').appendChild(back);
    render();
  };

  /** the button of the Full Song panel (column 3) */
  D.panelButton = function (o, st, secs, onChange) {
    const d = o.director;
    const n = D.customCount(d);
    return SDAW.el('div', { class: 'pd-launch' }, [
      SDAW.el('button', { class: 'btn pd-open', 'data-help': 'Control every instrument in every section: what it plays (keeping the style), its rhythm, techniques and expression; harmony and climate.',
        onclick: () => D.open({ opts: o, style: st, sections: secs, onClose: onChange }) }, '🎛 Part Director — every instrument, every section'),
      SDAW.el('div', { class: 'st-note pd-sum' }, (n ? '★ ' : '') + D.summary(d))
    ]);
  };

  /* ====================================================== TRACK DIRECTOR == *
   * Auto Generate Track → 🎛 Detailed. ONE track: every section of the song, or only the bars
   * you selected with Shift + drag in Song / Arrange. The selection is cut into PIECES (the part
   * of each section inside it); every piece has its own cell — function, rhythm, techniques,
   * complexity, expression — exactly like a cell of the Part Director.
   *   ctx = { trackId, range: { start, end } (bars, end excluded), sections: ['verse1'…] (AG keys) }
   * ========================================================================== */
  const TD = D.track = {
    memory: {},          // the last cell used for a piece (track key | piece id) — remembered for this session
    seed: null,          // the idea of the last generation (↺ reuses it)
    fit: 'own'           // a piece smaller than its section: 'own' phrase or 'section' (the bars of the section's phrase)
  };
  D.openTrack = function (ctx) {
    ctx = ctx || {};
    const s = SDAW.store, song = s.song, AG = SDAW.autogen;
    if (!song.tracks.length) return SDAW.toast('Add a track first');
    let trackId = s.track(ctx.trackId) ? ctx.trackId : (s.track(s.sel.trackId) ? s.sel.trackId : song.tracks[0].id);
    const lastBar = () => Math.max(song.bars || 1, 1);
    let range = ctx.range ? { start: Math.max(0, ctx.range.start), end: Math.min(Math.max(ctx.range.end, ctx.range.start + 1), lastBar()) } : null;
    let target = range ? 'range' : 'song';
    if (!range) range = { start: 0, end: Math.min(4, lastBar()) };
    const singerPolicy = new Map();
    const queue=new Map();
    const fromQuick = ctx.sections ? new Set(ctx.sections) : null;      // the sections ticked in the Quick dialog
    let seed = Math.floor(Math.random() * 99999) + 1;
    const songIdea = (song.gen && song.gen.seed) || (song.gen && song.gen.opts && song.gen.opts.seed) || TD.seed || null;
    const ui = { writeSections: true, writeChords: true, saveDirector: true, fit: TD.fit };
    let model, tEntry, secInfo, pieces, sel0 = null;
    const root = el('div', { class: 'pd-root td-root' });
    const close = () => back.remove();

    /** sections of the song (or the ones Auto Generate detects when the song has none) */
    function sectionsNow() {
      if ((song.sections || []).length) return { list: M.sectionsOf(song), detected: null };
      try {
        const an = AG.analyze(song, trackId);
        const det = an.sections.list.filter(x => !x.gap || an.sections.list.length === 1);
        const fake = { bars: song.bars, sections: det.map(x => ({ name: x.name, start: x.start, length: x.length })) };
        return { list: M.sectionsOf(fake), detected: an.sections.detected ? det : null };
      } catch (e) { return { list: M.sectionsOf(song), detected: null }; }
    }
    /** the pieces to generate: whole sections, or the parts of the sections inside the bars */
    function makePieces() {
      const secs = secInfo.list, out = [];
      if (target === 'song') secs.forEach(x => out.push({ id: x.key, sec: x, start: x.start, length: x.length, full: true }));
      else {
        let bar = range.start;
        secs.forEach(x => {
          const a = Math.max(x.start, range.start), b = Math.min(x.start + x.length, range.end);
          if (b <= a) return;
          if (a > bar) out.push(gapPiece(bar, a));
          out.push({ id: x.key + '@' + a + '+' + (b - a), sec: x, start: a, length: b - a, full: a === x.start && b === x.start + x.length });
          bar = b;
        });
        if (bar < range.end) out.push(gapPiece(bar, range.end));
      }
      out.forEach(pc => {
        const mem = TD.memory[tEntry.key + '|' + pc.id];
        const saved = pc.full ? savedCell(pc.sec.key) : null;
        pc.cell = Object.assign(M.blankCell(), mem || saved || defaultCell(), {});
        pc.on = fromQuick && target === 'song' ? fromQuick.has(pc.sec.type + pc.sec.typeOcc) : true;
      });
      return out;
    }
    function gapPiece(a, b) {
      const sec = { name: 'Bars ' + (a + 1) + '–' + b, type: 'part', start: a, length: b - a, occ: 1, typeOcc: 1, key: 'bars@' + a + '+' + (b - a) };
      return { id: sec.key, sec, start: a, length: b - a, full: true, gap: true };
    }
    /** the cell this track has in the song's Part Director (whole sections) */
    function savedCell(secKey) {
      const d = song.gen && ((song.gen.opts && song.gen.opts.director) || song.gen.director);
      const c = d && d.parts && d.parts[tEntry.key] && d.parts[tEntry.key][secKey];
      return c ? SDAW.deepCopy(c) : null;
    }
    /** the start of every piece: the style's own part (a new idea) */
    function defaultCell() {
      const c = { role: 'style' };
      if (styleMode() === 'genre') { c.genre = SDAW.STYLES && SDAW.STYLES[song.style] ? song.style : 'Generic'; c.agRole = 'auto'; }
      return c;
    }
    const styleMode = () => (tEntry && tEntry.styleOK && tEntry.spec ? 'spec' : 'genre');
    function rebuild() {
      model = modelFromSong();
      tEntry = model.tracks.find(t => t.trackId === trackId) || model.tracks[0];
      secInfo = sectionsNow();
      pieces = makePieces();
      if (!pieces.some(p => p.id === sel0)) sel0 = (pieces.find(p => p.on) || pieces[0] || {}).id || null;
    }
    const remember = pc => { TD.memory[tEntry.key + '|' + pc.id] = SDAW.deepCopy(pc.cell); };
    function tagOf(pc) {
      const c = pc.cell;
      if (c.role === 'style' && styleMode() === 'genre') return { text: (c.genre && c.genre !== 'Generic' ? c.genre : 'Generic').slice(0, 14) + (c.agPlay ? ' · ' + c.agPlay : ''), color: C.roles.style ? C.roles.style.color : '#ffd23f' };
      if (c.role === 'auto') return M.cellActive(c) ? { text: 'Keep +', color: '#7a7f9c' } : { text: 'Keep', color: '#5b5f78' };
      return cellTag(tEntry, c);
    }

    function render() {
      root.innerHTML = '';
      root.appendChild(el('div', { class: 'pd-tabs' }, [
        el('button', { class: 'pd-tab', 'data-help': 'The genre engine: one set of options for the whole track', onclick: () => {
          AG.lastMode = 'quick'; s.sel.trackId = trackId; close(); AG.open({ quick: true });
        } }, '⚡ Quick — genre engine'),
        el('button', { class: 'pd-tab active' }, '🎛 Detailed — every section / selected bars')
      ]));
      // TRACK + TARGET
      const top = el('div', { class: 'td-top' });
      top.appendChild(el('div', { class: 'pd-row' }, [el('label', {}, 'Track'),
        sel(song.tracks.map(t => [t.id, t.name + ' — ' + t.instrument]), trackId, v => { trackId = v; s.sel.trackId = v; if (SDAW.arrange && SDAW.arrange.range) SDAW.arrange.range.trackId = v; rebuild(); render(); }, { 'data-order': 'keep' })]));
      top.appendChild(el('div', { class: 'pd-row' }, [el('label', {}, 'Generate'),
        sel([['song', 'Every section of the song'], ['range', 'Only some bars']], target, v => { target = v; pieces = makePieces(); sel0 = (pieces[0] || {}).id; render(); }, { 'data-order': 'keep' })]));
      if (target === 'range') {
        const num = (val, on) => el('input', { type: 'number', min: 1, max: lastBar(), value: val, class: 'td-num', onchange: e => on(Math.round(+e.target.value || 1)) });
        top.appendChild(el('div', { class: 'pd-row td-bars' }, [el('label', {}, 'Bars'), el('div', { class: 'td-inline' }, [
          num(range.start + 1, v => { range.start = Math.max(0, Math.min(v - 1, lastBar() - 1)); if (range.end <= range.start) range.end = range.start + 1; syncArrange(); pieces = makePieces(); sel0 = (pieces[0] || {}).id; render(); }),
          el('span', {}, 'to'),
          num(range.end, v => { range.end = Math.max(range.start + 1, Math.min(v, lastBar())); syncArrange(); pieces = makePieces(); sel0 = (pieces[0] || {}).id; render(); }),
          el('small', {}, (range.end - range.start) + ' bar' + (range.end - range.start > 1 ? 's' : ''))
        ])]));
      }
      root.appendChild(top);
      const batch=el('div',{class:'pd-actions',style:{flexWrap:'wrap',margin:'5px 0'}},[
        el('button',{class:'btn small',onclick:()=>{
          if(!pieces.some(p=>p.on))return SDAW.toast('Choose at least one section.');
          const t=s.track(trackId);
          if(t.frozen||t.type==='audio')return SDAW.toast('Select an unfrozen instrument or singer.');
          queue.set(trackId,{list:SDAW.deepCopy(pieces.filter(p=>p.on)),seed,policy:singerPolicy.get(trackId),fit:ui.fit,genreMode:styleMode()==='genre',tk:tEntry.key});
          render();root.querySelector('.td-top select')?.focus();
        }},'＋ Include track'),
        el('small',{},queue.size?'Choose the next track above. Your current track is included.':'For several tracks, include this one first.'),
        ...[...queue.keys()].map(id=>el('button',{class:'btn small',onclick:()=>{queue.delete(id);render()}},s.track(id).name+' ×'))
      ]);
      if(SDAW.d26.is(s.track(trackId)))batch.append(el('button',{class:'btn small',onclick:()=>SDAW.delivery.menu(s.track(trackId))},'Vocal delivery only…'));
      root.append(batch);
      const picker=target==='song' && SDAW.rockVoices?.trackPicker(s.track(trackId),null,singerPolicy.get(trackId),v=>singerPolicy.set(trackId,v));
      if (picker) root.appendChild(el('div',{class:'pd-row'},[el('label',{},'Singer'),picker]));
      if(s.track(trackId)?.engine==='vozviva')root.appendChild(el('p',{class:'st-note'},(SDAW.latin.track(s.track(trackId))?'Español latino':'English')+' · Current lyrics follow the selected bars. Choose a language in Quick or edit the text with ♪ Lyrics.'));
      if (target === 'song') root.appendChild(el('p', { class: 'st-note td-tip' }, 'Tip: in Song / Arrange, Shift + drag over the bars of a track (Shift + click extends) and press Ctrl+G — or right-click → ✨ Generate — to write only those bars.'));
      // PIECES
      const strip = el('div', { class: 'td-strip' });
      pieces.forEach(pc => {
        const tag = tagOf(pc);
        const color = (AG.CONFIG.sectionColors || {})[pc.sec.type] || '#8a8cc8';
        strip.appendChild(el('div', { class: 'td-piece' + (pc.id === sel0 ? ' sel' : '') + (pc.on ? '' : ' off'), style: { '--sc': color, '--rc': tag.color },
          onclick: e => { if (e.target.tagName === 'INPUT') return; sel0 = pc.id; render(); }, 'data-help': pc.sec.name + ' — bars ' + (pc.start + 1) + '–' + (pc.start + pc.length) + (pc.full ? '' : ' (part of the section)') }, [
          el('input', { type: 'checkbox', checked: pc.on ? true : null, onchange: e => { pc.on = e.target.checked; render(); } }),
          el('div', { class: 'td-pname' }, [el('b', {}, pc.sec.name.replace(/\s*\(.*\)$/, '') + (pc.sec.typeTotal > 1 && !pc.gap ? ' ' + pc.sec.typeOcc : '')),
            el('small', {}, 'bars ' + (pc.start + 1) + (pc.length > 1 ? '–' + (pc.start + pc.length) : '') + (pc.full ? '' : ' · part'))]),
          el('span', { class: 'td-tag' }, tag.text)
        ]));
      });
      root.appendChild(el('div', { class: 'td-strip-head' }, [
        el('span', { class: 'ag-sub' }, 'Parts to write (' + pieces.filter(p => p.on).length + ' of ' + pieces.length + ') — click one to decide how it is played'),
        el('span', { class: 'spacer' }),
        el('button', { class: 'btn small', onclick: () => { pieces.forEach(p => { p.on = true; }); render(); } }, 'All'),
        el('button', { class: 'btn small', onclick: () => { pieces.forEach(p => { p.on = false; }); render(); } }, 'None')
      ]));
      root.appendChild(strip);
      // THE EDITOR OF THE SELECTED PIECE
      const pc = pieces.find(p => p.id === sel0);
      const lower = el('div', { class: 'pd-lower td-lower' });
      if (pc && tEntry) {
        const idx = pieces.indexOf(pc), same = pieces.filter(p => p.sec.type === pc.sec.type);
        const save = () => { remember(pc); render(); };
        const roles = rolesFor(tEntry, model).filter(r => r !== 'style');
        roles.splice(1, 0, 'style');
        const vocalTrack=SDAW.d26.is(s.track(trackId));
        if(vocalTrack)roles.splice(2,0,'turns','vowels','response');
        lower.appendChild(cellEditor({vocalTrack,
          t: tEntry, s: { name: pc.sec.name + (pc.full ? '' : ' · bars ' + (pc.start + 1) + '–' + (pc.start + pc.length)), type: pc.sec.type, length: pc.length },
          cell: pc.cell, save, model, roles, styleMode: styleMode(),
          genre: { defaultGenre: SDAW.STYLES && SDAW.STYLES[song.style] ? song.style : 'Generic', trackId },
          labels: { auto: '— Keep its notes (only add techniques / dynamics / register)' },
          autoNote: 'Keep: the notes stay as they are — the techniques, dynamics, shape or register you choose are added to them.',
          followers: model.tracks.filter(x => x.key !== tEntry.key && !['drums', 'timpani', 'orchperc'].includes(x.fam)),
          actions: [
            el('button', { class: 'btn small', onclick: () => { pieces.forEach(p => { p.cell = SDAW.deepCopy(pc.cell); remember(p); }); render(); }, 'data-help': 'The same choice for every part of the list' }, '⇉ All parts'),
            same.length > 1 ? el('button', { class: 'btn small', onclick: () => { same.forEach(p => { p.cell = SDAW.deepCopy(pc.cell); remember(p); }); render(); } }, '⇉ Every ' + pc.sec.type) : null,
            idx > 0 ? el('button', { class: 'btn small', onclick: () => { pc.cell = SDAW.deepCopy(pieces[idx - 1].cell); remember(pc); render(); } }, '⇠ Copy previous') : null,
            el('button', { class: 'btn small', onclick: () => { pc.cell = Object.assign(M.blankCell(), defaultCell()); delete TD.memory[tEntry.key + '|' + pc.id]; render(); } }, '↺ Style default')
          ]
        }));
      } else lower.appendChild(el('div', { class: 'pd-editor' }, el('p', { class: 'st-note' }, 'No bars to write — choose the bars or the sections above.')));
      lower.appendChild(optionsPanel());
      root.appendChild(lower);
      updateFoot();
      SDAW.sortSelects(root);
    }

    /** idea seed, how a part fits its section, what is written into the song */
    function optionsPanel() {
      const box = el('div', { class: 'pd-side td-side' });
      box.appendChild(el('div', { class: 'ag-sub' }, 'Idea'));
      const seedIn = el('input', { type: 'number', min: 1, max: 99999, value: seed, class: 'td-num', onchange: e => { seed = Math.max(1, Math.round(+e.target.value || 1)); } });
      box.appendChild(el('div', { class: 'pd-row', 'data-help': 'The same number gives the same music with the same choices. 🎲 = a new idea.' }, [el('label', {}, 'Idea seed'), el('div', { class: 'td-inline' }, [
        seedIn,
        el('button', { class: 'btn small', onclick: () => { seed = Math.floor(Math.random() * 99999) + 1; seedIn.value = seed; } }, '🎲'),
        songIdea ? el('button', { class: 'btn small', 'data-help': 'The idea of the song (or of the last generation)', onclick: () => { seed = songIdea; seedIn.value = seed; } }, '↺') : null
      ])]));
      if (pieces.some(p => !p.full)) {
        box.appendChild(el('div', { class: 'pd-row', 'data-help': 'Own phrase: the selected bars are a complete little phrase (it starts and ends there). Part of its section: the bars are written as they would sound inside the whole section\'s phrase (it continues the music around it).' }, [
          el('label', {}, 'The bars are'), sel([['own', 'A phrase of their own'], ['section', 'Part of their section\'s phrase']], ui.fit, v => { ui.fit = TD.fit = v; }, { 'data-order': 'keep' })]));
      }
      const chk = (k, label, help) => el('label', { class: 'pd-check', 'data-help': help || null }, [el('input', { type: 'checkbox', checked: ui[k] ? true : null, onchange: e => { ui[k] = e.target.checked; } }), label]);
      box.appendChild(el('div', { class: 'ag-sub' }, 'Song'));
      if (secInfo.detected) box.appendChild(chk('writeSections', 'Write the detected sections (' + secInfo.list.map(x => x.name).slice(0, 4).join(', ') + (secInfo.list.length > 4 ? '…' : '') + ')', 'The song has no sections: these were found from its music. Writing them lets you edit every section later.'));
      if (!(song.chords || []).length) box.appendChild(chk('writeChords', 'Write the detected chords as chord symbols', 'The song has no chord symbols. The Maestro functions (lead, answers, arpeggios, chords…) follow them.'));
      box.appendChild(chk('saveDirector', 'Remember the choices of whole sections in the Part Director', 'Whole sections keep their settings in the song (🎛 Part Director shows them). Parts of a section are remembered while the program is open.'));
      box.appendChild(el('p', { class: 'st-note' }, styleMode() === 'spec'
        ? '★ "Style" = this track\'s part in ' + (model.style ? model.style.name || song.style : 'the style') + (tEntry && tEntry.heroName ? ' (' + tEntry.heroName + ')' : '') + ', written again with your choices.'
        : '★ "Genre engine" writes with the patterns of the genre you choose (like the Quick mode), only in these parts.'));
      return box;
    }

    function syncArrange() {
      if (SDAW.arrange) { SDAW.arrange.range = { trackId, start: range.start, end: range.end }; if (SDAW.arrange.drawLanes) SDAW.arrange.drawLanes(); }
    }
    const goBtn = el('button', { class: 'btn primary ag-go', onclick: generate }, '✨ Generate');
    const footNote = el('span', { class: 'sg-warn' }, '');
    function updateFoot() {
      const n = pieces.filter(p => p.on).length, bars = pieces.filter(p => p.on).reduce((a, p) => a + p.length, 0);
      goBtn.textContent = '✨ Generate ' + n + ' part' + (n === 1 ? '' : 's') + ' (' + bars + ' bar' + (bars === 1 ? '' : 's') + ')';
      const ids=new Set(queue.keys());if(n)ids.add(trackId);
      goBtn.disabled=!ids.size;
      if(queue.size){
        goBtn.textContent='Generate '+ids.size+' track'+(ids.size>1?'s':'');
        footNote.textContent='Write selected parts on '+[...ids].map(id=>s.track(id).name).join(', ')+' · One undo step';
        return;
      }
      footNote.textContent = 'Only ' + (tEntry ? tEntry.name : 'this track') + ' changes, and only in the parts ticked — Ctrl+Z undoes it.';
    }
    function generate() {
      const list = pieces.filter(p => p.on);
      if (!list.length&&!queue.size) return SDAW.toast('Tick at least one part');
      const meter = AG.meterSupport(song);
      if (!meter.ok && list.some(p => p.cell.role === 'style' && styleMode() === 'genre')) return SDAW.toast(meter.text);
      AG.lastMode = 'detailed'; TD.seed = seed;
      const tk = tEntry.key;
      const det = secInfo.detected && ui.writeSections ? secInfo.detected : null;
      const prepare = sg => {
        if (det && !(sg.sections || []).length) sg.sections = det.map(x => ({ id: SDAW.uid('s'), name: x.name, start: x.start, length: x.length, color: (AG.CONFIG.sectionColors || {})[x.type] }));
        if (ui.writeChords && !(sg.chords || []).length) {
          const an = AG.analyze(sg, trackId); let last = null; sg.chords = [];
          an.chords.forEach(c => { if (last !== c.name) sg.chords.push({ tick: c.tick, name: c.name }); last = c.name; });   // one symbol per chord change
        }
      };
      const saveCells = (list,tk,genreMode) => {
        if (!ui.saveDirector) return;
        const g = song.gen = song.gen || { by: 'director' };
        const d = D.ensure(g.opts ? (g.opts.director = g.opts.director || {}) : (g.director = g.director || {}));
        list.filter(p => p.full && !p.gap&&!['turns','vowels','response'].includes(p.cell.role)).forEach(p => {
          d.parts[tk] = d.parts[tk] || {};
          const genreCell = p.cell.role === 'style' && genreMode;
          // the style's own part with nothing changed = Auto in the Part Director (no tag in its grid)
          const plainStyle = p.cell.role === 'style' && (!p.cell.stylePlay || p.cell.stylePlay === 'auto') && (!p.cell.styleAs || p.cell.styleAs === 'auto') &&
            p.cell.speed == null && p.cell.complexity == null && !M.cellActive(Object.assign({}, p.cell, { role: 'auto' }));
          if (genreCell || plainStyle || !M.cellActive(p.cell)) delete d.parts[tk][p.sec.key];
          else d.parts[tk][p.sec.key] = SDAW.deepCopy(p.cell);
          if (!Object.keys(d.parts[tk]).length) delete d.parts[tk];
        });
      };
      const tasks=new Map(queue);
      if(list.length)tasks.set(trackId,{list,seed,policy:singerPolicy.get(trackId),fit:ui.fit,genreMode:styleMode()==='genre',tk});
      if([...tasks.keys()].some(id=>s.track(id).frozen||s.track(id).type==='audio'))return SDAW.toast('Choose unfrozen instruments or singers.');
      if(s.rendering||SDAW.trackFreeze?.busy||SDAW.guidedExport?.busy||SDAW.liveRecording?.busy())return SDAW.toast('Finish recording or exporting first.');
      const original=s.song,copy=SDAW.deepCopy(original);
      try{
        s.song=copy;
        prepare(copy);
        for(const [id,q] of tasks){
          const parts=q.list.map(p=>({secKey:p.sec.key,sec:p.sec,start:p.start,length:p.length,full:p.full}));
          M.generateTrack(id,parts,q.list.map(p=>p.cell),{batch:true,seed:q.seed,singerPolicy:q.policy,fit:q.fit,genreMode:q.genreMode});
        }
      }catch(e){SDAW.toast(e.message||String(e));return}
      finally{s.song=original}
      close();
      s.mutate('Generate selected tracks',()=>{
        Object.assign(original,copy);
        for(const q of tasks.values())saveCells(q.list,q.tk,q.genreMode);
      });
      SDAW.arrange?.drawLanes();
      SDAW.toast('Generated '+tasks.size+' track(s) · Ctrl+Z to undo');
    }

    rebuild();
    const back = el('div', { class: 'modal-back pd-back', onmousedown: e => { if (e.target === back) close(); } }, [
      el('div', { class: 'modal pd-modal td-modal' }, [
        el('button', { class: 'close', onclick: close }, '×'),
        el('h2', {}, '✨ Generate tracks'),
        el('div', { class: 'st-note', style: { marginTop: 0 } }, 'Choose a track, select bars or sections and set their roles. To combine tracks, include each one before choosing the next.'),
        root,
        el('div', { class: 'ag-foot' }, [footNote, el('span', { class: 'spacer' }), el('button', { class: 'btn', onclick: close }, 'Cancel'), goBtn])
      ])
    ]);
    SDAW.$('#modalRoot').appendChild(back);
    render();
  };

  /* ============================================ toolbar of Song / Arrange == */
  function addToolbarButton() {
    const after = SDAW.$('#btnAutoSong');
    if (!after || SDAW.$('#btnDirector')) return;
    const b = SDAW.el('button', { class: 'btn ag-btn pd-btn', id: 'btnDirector', 'data-help': 'Part Director (Ctrl+Shift+D): change what any instrument plays in any section of THIS song — function, rhythm, techniques, dynamics — and apply only those parts',
      onclick: () => { if (!SDAW.store.song || !SDAW.store.song.tracks.length) return SDAW.toast('Create or open a song first'); D.open({ song: true }); } }, '🎛 Part Director');
    after.insertAdjacentElement('afterend', b);
    // capture phase + stopPropagation: Ctrl+Shift+D must not also run the Ctrl+D of the Song view (duplicate a block)
    window.addEventListener('keydown', e => {
      if (!(e.ctrlKey && e.shiftKey && (e.key === 'D' || e.key === 'd'))) return;
      if (e.target.matches && e.target.matches('input, select, textarea')) return;
      e.preventDefault(); e.stopPropagation();
      if (!SDAW.$('#modalRoot').children.length) b.click();
    }, true);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addToolbarButton); else addToolbarButton();
})(window.SDAW);
