/* =============================================================================
 *  MAESTRO-HOOKS.JS — how the Maestro engine joins the Full Song generator
 *  -----------------------------------------------------------------------------
 *  BEFORE the parts are written (M.beforeParts, called by songgen.js):
 *    · progressions chosen per section in the Part Director (any library or your own)
 *    · harmonic rhythm (slow: a chord every 2 bars · fast: passing chords every half bar)
 *    · chord colour per section (7ths, 9ths, add9, sus, jazz, cinematic, dark, gospel)
 *    · the climate of the song → the Symphonic journey
 *  AFTER every part is written (M.afterParts):
 *    1. instruments added in the Part Director get their tracks
 *    2. every cell you set is written: STYLE cells with the band's / guitarist's own
 *       engine (what it plays, "like the chorus"…), then leads and solos, then the
 *       accompaniment, then the lines that follow the lead (answers, 2nd voices…)
 *    3. parts that depend on a changed line (backing vocals, 2nd horn) follow it again
 *    4. EXPRESSION: section dynamics, crescendos into choruses, a fading outro, phrase
 *       shaping (high notes sing louder), metric accents, a little humanizing
 *    5. RESOLUTION: long melody notes on strong beats that clash with the chord move to a
 *       chord tone (blue notes in blues / rock and jazz tensions are kept)
 *    6. the key change of the last chorus
 *  The "Auto" melodies of every genre and the singer are written by the composer
 *  (M.autoMelody / the vocals wrapper) — the guitar heroes, blues licks and jazz lines
 *  keep their own engines and only get steps 4–5.
 * ============================================================================= */
(function (SDAW) {
  'use strict';
  const M = SDAW.maestro, C = M.CONFIG;
  const mod12 = M.mod12, clamp = M.clamp, EPS = 1e-6;
  const SG = () => SDAW.songgen;

  // chord colours that the library did not have yet
  Object.assign(SDAW.CHORDS, { madd9: [0, 3, 7, 14], m11: [0, 3, 7, 10, 14, 17], '5': [0, 7] });

  /** the session of a Full Song generation (the Part Director settings) */
  M.session = null;
  M.useAuto = () => {
    const d = M.session && M.session.director;
    return d && d.improveMelodies === false ? false : C.improveAuto;
  };

  /* ============================================================= HARMONY == */
  const nameOf = (root, type, flats, bass) => (flats ? SDAW.FLAT_NAMES : SDAW.NOTE_NAMES)[mod12(root)] + type + (bass !== undefined && bass !== null && mod12(bass) !== mod12(root) ? '/' + (flats ? SDAW.FLAT_NAMES : SDAW.NOTE_NAMES)[mod12(bass)] : '');
  /** one explicit chord event per bar (so a section can be rewritten without touching the next one) */
  function expandChords(song, B) {
    const evs = (song.chords || []).slice().sort((a, b) => a.tick - b.tick);
    const out = [];
    let i = 0, cur = evs[0] ? evs[0].name : null;
    for (let bar = 0; bar < (song.bars || 0); bar++) {
      const t = bar * B, te = t + B;
      while (i < evs.length && evs[i].tick <= t + EPS) { cur = evs[i].name; i++; }
      if (cur) out.push({ tick: t, name: cur });
      while (i < evs.length && evs[i].tick < te - EPS) { out.push({ tick: evs[i].tick, name: evs[i].name }); cur = evs[i].name; i++; }
    }
    song.chords = out;
  }
  function compressChords(song) {
    const out = [];
    song.chords.slice().sort((a, b) => a.tick - b.tick).forEach(c => {
      const last = out[out.length - 1];
      if (last && Math.abs(last.tick - c.tick) < EPS) { last.name = c.name; return; }
      if (last && last.name === c.name) return;
      out.push({ tick: c.tick, name: c.name });
    });
    song.chords = out;
  }
  /** the type of a chord in a colour (see CONFIG.chordColors) */
  function colorType(inf, keyRoot, mode, color, R) {
    const deg = mod12(inf.root - keyRoot), q = inf.quality;
    const isV = deg === 7 && (q === 'maj' || q === 'dom');
    switch (color) {
      case 'triads': return q === 'min' ? 'm' : q === 'dim' ? 'dim' : q === 'aug' ? 'aug' : q === 'sus' ? inf.type : '';
      case 'sevenths': return q === 'min' ? 'm7' : q === 'dim' ? 'm7b5' : q === 'aug' ? 'aug' : q === 'sus' ? (isV ? '7sus4' : inf.type) : (isV || q === 'dom') ? '7' : 'maj7';
      case 'ninths': return q === 'min' ? 'm9' : q === 'dim' ? 'm7b5' : q === 'aug' ? 'aug' : q === 'sus' ? inf.type : (isV || q === 'dom') ? '9' : 'maj9';
      case 'add9': return q === 'min' ? 'madd9' : q === 'dim' ? 'dim' : q === 'aug' ? 'aug' : q === 'sus' ? 'sus2' : q === 'dom' ? '9' : isV ? '' : 'add9';
      case 'jazz': return q === 'min' ? (R.chance(0.5) ? 'm9' : 'm7') : q === 'dim' ? 'm7b5' : q === 'aug' ? 'aug' : q === 'sus' ? '7sus4' : (isV || q === 'dom') ? (R.chance(0.5) ? '13' : '9') : deg === 5 ? 'maj7#11' : (R.chance(0.5) ? 'maj9' : '69');
      case 'dark': return q === 'min' ? (R.chance(0.6) ? 'm9' : 'm7') : q === 'dim' ? 'dim7' : (isV || q === 'dom') ? '7b9' : q === 'sus' ? inf.type : 'maj7';
      case 'gospel': return q === 'min' ? 'm9' : q === 'dim' ? 'dim7' : (isV || q === 'dom' || deg === 5) ? '9' : (R.chance(0.5) ? '6' : 'maj9');
      case 'cinematic': return q === 'min' ? 'madd9' : q === 'dim' ? 'dim' : q === 'aug' ? 'aug' : q === 'sus' ? 'sus2' : isV ? '' : deg === 5 ? 'maj7' : 'add9';
      case 'sus': return inf.type;
      default: return inf.type;
    }
  }
  /**
   * Before the parts: the Part Director's harmony choices rewrite the chord symbols of the
   * song, so every instrument of every engine plays the new harmony.
   */
  M.beforeParts = function (song, opts, st, secs) {
    M.session = { director: opts.director || null, opts };
    const D = opts.director;
    if (!D) return;
    // the climate of the song → the emotional journey of a symphony
    const clim = D.climate && D.climate !== 'auto' ? C.climates[D.climate] : null;
    if (clim && st && st.profile && st.profile.symphonic) { opts.chamber = opts.chamber || {}; if (!opts.chamber.emotion || opts.chamber.emotion === 'auto') opts.chamber.emotion = clim.emotion; }
    const h = D.harmony || {};
    const B = SDAW.barTicks(song), keyRoot = opts.key, mode = opts.mode;
    const flats = SG().prefersFlats(keyRoot, mode);
    const sections = M.sectionsOf(song);
    const anyProg = h.prog && Object.values(h.prog).some(x => x && String(x).trim());
    const anyRhythm = h.rhythm && Object.values(h.rhythm).some(x => x && x !== 'auto');
    const anyColor = (h.color && Object.values(h.color).some(x => x && x !== 'auto')) || (clim && clim.color && clim.color !== 'auto');
    if (!anyProg && !anyRhythm && !anyColor) return;
    expandChords(song, B);
    const R = M.rng(opts.seed || 1, 'harmony');
    const lastSec = sections[sections.length - 1];
    // 1. progressions
    sections.forEach(sec => {
      const g = SG().groupOf(sec.type), prog = h.prog && h.prog[g];
      if (!prog || !String(prog).trim()) return;
      const toks = String(prog).trim().split(/\s+/);
      const t0 = sec.start * B, t1 = (sec.start + sec.length) * B;
      song.chords = song.chords.filter(c => c.tick < t0 - EPS || c.tick >= t1 - EPS);
      for (let b = 0; b < sec.length; b++) {
        let tok = toks[b % toks.length];
        if (sec === lastSec && b === sec.length - 1 && !(st && st.openEnding)) { const parts = tok.split('-'), lastH = parts[parts.length - 1]; tok = SG().isTonic(lastH, keyRoot) ? lastH : (mode === 'minor' ? 'i' : 'I'); }
        tok.split('-').forEach((hh, hi, arr) => song.chords.push({ tick: t0 + b * B + (arr.length > 1 ? hi * B / 2 : 0), name: SG().romanToName(hh, keyRoot, flats) }));
      }
    });
    song.chords.sort((a, b) => a.tick - b.tick);
    // 2. harmonic rhythm
    sections.forEach(sec => {
      const want = h.rhythm && h.rhythm[sec.type === 'part' ? 'verse' : sec.type];
      if (!want || want === 'auto') return;
      const t0 = sec.start * B, t1 = (sec.start + sec.length) * B;
      const H0 = M.harmony(song, keyRoot, mode);
      const barChord = b => nameOf(H0.at(t0 + b * B).root, H0.at(t0 + b * B).type, flats, H0.at(t0 + b * B).bass);
      if (want === 'slow') {
        const names = []; for (let b = 0; b < sec.length; b++) names.push(barChord(Math.floor(b / 2)));
        if (sec === lastSec) names[sec.length - 1] = barChord(sec.length - 1);
        song.chords = song.chords.filter(c => c.tick < t0 - EPS || c.tick >= t1 - EPS).concat(names.map((n, b) => ({ tick: t0 + b * B, name: n })));
      } else if (want === 'fast') {
        for (let b = 0; b < sec.length; b++) {
          const bs = t0 + b * B;
          if (sec === lastSec && b === sec.length - 1) continue;
          if (song.chords.some(c => c.tick > bs + EPS && c.tick < bs + B - EPS)) continue;
          const cur = H0.at(bs), nx = H0.at(bs + B);
          const half = SDAW.isCompound(song) ? B / 2 : Math.abs(B - 12) < EPS ? 8 : B / 2;
          let pass;
          if (nx.name !== cur.name) pass = R.chance(0.7) ? nameOf(nx.root + 7, '7', flats) : nameOf(nx.root + 2, 'm7', flats);
          else if (R.chance(0.45)) pass = nameOf(cur.root + 5, cur.quality === 'min' ? 'm' : '', flats);
          if (pass) song.chords.push({ tick: bs + half, name: pass });
        }
      }
      song.chords.sort((a, b) => a.tick - b.tick);
    });
    // 3. chord colours (the climate gives a colour to the sections left on Auto)
    const evs = song.chords.slice().sort((a, b) => a.tick - b.tick), out = [];
    evs.forEach((ev, i) => {
      const sec = sections.find(s => ev.tick >= s.start * B - EPS && ev.tick < (s.start + s.length) * B - EPS) || sections[0];
      let color = h.color && h.color[sec.type === 'part' ? 'verse' : sec.type];
      if ((!color || color === 'auto') && clim && clim.color && clim.color !== 'auto') color = clim.color;
      const ch = SDAW.parseChord(ev.name);
      if (!color || color === 'auto' || !ch) { out.push(ev); return; }
      const inf = M.chordInfo(ch), end = evs[i + 1] ? evs[i + 1].tick : (song.bars || 0) * B, len = end - ev.tick;
      const bass = ch.bass;
      const type = colorType(inf, keyRoot, mode, color, R);
      const deg = mod12(inf.root - keyRoot), isV = deg === 7 && (inf.quality === 'maj' || inf.quality === 'dom');
      const nextInf = evs[i + 1] ? M.chordInfo(SDAW.parseChord(evs[i + 1].name) || ch) : null;
      // sus colours: the chord is suspended first and resolves in its second half
      if ((color === 'sus' || color === 'gospel') && (inf.quality === 'maj' || inf.quality === 'dom') && len >= B - EPS && (color === 'sus' || isV)) {
        out.push({ tick: ev.tick, name: nameOf(inf.root, isV || inf.quality === 'dom' ? '7sus4' : 'sus4', flats, bass) });
        out.push({ tick: ev.tick + len / 2, name: nameOf(inf.root, color === 'gospel' ? '9' : type, flats, bass) });
        return;
      }
      // cinematic: IV turns minor (iv) before the tonic — the "bittersweet" film move
      if (color === 'cinematic' && mode === 'major' && deg === 5 && inf.quality === 'maj' && len >= B - EPS && nextInf && mod12(nextInf.root - keyRoot) === 0) {
        out.push({ tick: ev.tick, name: nameOf(inf.root, 'add9', flats, bass) });
        out.push({ tick: ev.tick + len / 2, name: nameOf(inf.root, 'm', flats, bass) });
        return;
      }
      out.push({ tick: ev.tick, name: nameOf(inf.root, type, flats, bass) });
    });
    song.chords = out;
    compressChords(song);
  };

  /* ========================================================= STYLE CELLS == *
   * "Style" = the genre's / band's / guitarist's own engine plays this section, the way YOU
   * choose: what it plays (its riffs, power chords, arpeggios, a theme, a solo, licks…) and
   * like which section of the style (a chorus groove in the verse, a sung intro…).          */
  M.SECTION_AS = [['auto', 'Its own section'], ['intro', 'Like the intro'], ['verse', 'Like a verse'], ['pre', 'Like the pre-chorus'], ['chorus', 'Like the chorus'],
    ['bridge', 'Like the bridge'], ['solo', 'Like the solo'], ['outro', 'Like the outro']];
  M.CHOIR_MODES = [['auto', 'The song\'s backing style'], ['harmony', 'Harmonies with the singer'], ['oohs', 'Oohs / aahs (held chords)'], ['call', 'Coro (call & response)'], ['hook', 'Gang hook (shout the chorus)']];
  /** the specs of a style track (genre tracks, extra instruments, the singer and the backing vocals) */
  M.specOf = function (env, track) {
    const st = env.style;
    const id = track.styleTrack;
    if (!id) return null;
    let sp = st && st.tracks && st.tracks.find(t => t.id === id);
    if (!sp && env.opts.extras && SG()) { const i = env.opts.extras.findIndex(x => x.id === id); if (i >= 0) sp = SG().extraSpec(env.opts.extras[i], st, i); }
    if (!sp && (id === 'vox' || /^bv\d$/.test(id)) && SG()) {
      const plan = SG().vocalPlan(env.opts);
      if (plan) sp = id === 'vox' ? plan.singer : plan.choir.find(x => x.id === id);
      const cast=id==='vox'&&SDAW.rockVoices?.current(track);
      if (sp && cast) sp.range=cast.range.slice();
    }
    return sp || null;
  };
  /** the choices of the Style role for a track: what it plays and how the lead may play */
  M.styleChoices = function (st, spec, heroName) {
    if (!spec) return null;
    const PL = (SG() && SG().PLAY_LABEL) || {};
    const who = heroName ? ' (' + heroName + ' style)' : '';
    if (spec.role === 'vocal') return { modes: [['auto', 'Sing (the style\'s singer)'], ['rest', 'Silent']], as: true };
    if (spec.role === 'choir') return { modes: M.CHOIR_MODES, as: true };
    if (spec.role === 'drums') return { modes: [['auto', 'The style\'s groove']], as: true };
    if (['melody', 'horns', 'counter', 'horn2'].includes(spec.role) && spec.lead) return {
      modes: [['auto', 'Auto (the style decides)'], ['melody', 'Theme melody' + who], ['solo', 'Solo — runs, licks, climax' + who], ['riff', 'Riff — a repeated lick' + who],
        ['fills', 'Answers / fills between phrases' + who], ['rest', 'Silent']], as: true };
    if (spec.plays && spec.plays.length) return { modes: [['auto', 'Auto (its usual way)']].concat(spec.plays.map(p => [p, PL[p] || p])), as: true };
    return { modes: [['auto', 'Auto (its usual way)']], as: true };
  };
  /** write one section of a track with the style's own engine (autogen.js / songgen.js / legends.js) */
  M.realizeStyle = function (env, track, sec, cell) {
    const AG = SDAW.autogen, sg = SG();
    const spec = M.specOf(env, track);
    if (!spec || !env.style || !AG || !sg) return false;
    if (env.style.classical) return false;                   // chamber engines write whole pieces
    const opts = env.opts, agKey = sec.type + sec.typeOcc;
    const asType = cell.styleAs && cell.styleAs !== 'auto' ? cell.styleAs : null;
    const planType = (asType || sec.type) === 'part' ? 'verse' : (asType || sec.type);
    const vox = env.song.tracks.find(t => t.styleTrack === 'vox');
    const sp = cell.stylePlay || 'auto';
    const g = {
      trackId: track.id, role: spec.role, style: env.style, genre: opts.genre, play: track.play || spec.play || null, seed: opts.seed || 1,
      density: cell.speed ?? opts.density, complexity: cell.complexity ?? opts.complexity, levels: null, range: spec.range,
      voice: spec.voice || 0, choirMode: (sg.vocalPlan(opts) || {}).choirMode || null, mode: 'replace', link: true, techniques: true,
      sections: [agKey], sectionAs: asType ? { [agKey]: asType } : null
    };
    const leadish = ['melody', 'horns', 'counter'].includes(spec.role);
    if (sp === 'rest') { M.writeSection(env, track, sec, []); return true; }
    if (leadish) {
      g.melody = spec.lead ? Object.assign({}, opts.melody, sg.planActive(opts.leadPlan) ? { plan: Object.assign({}, opts.leadPlan) } : {}) : Object.assign({}, opts.melody, spec.mel || {});
      if (spec.lead && sp !== 'auto') g.melody.plan = Object.assign({}, g.melody.plan || {}, { [planType]: sp });
      if (vox && vox.id !== track.id) { g.avoidTrackId = vox.id; g.levels = spec.lead ? sg.levelsWithSinger(spec.in, true) : sg.levelsWithSinger(null, spec.role === 'horns' || spec.role === 'melody'); }
      else g.levels = spec.lead && sp === 'auto' ? spec.in || null : null;
    } else if (spec.role === 'choir') {
      g.leadTrackId = vox ? vox.id : null;
      if (sp !== 'auto') g.choirMode = sp;
    } else if (spec.role === 'horn2') {
      const lt = env.song.tracks.find(t => t.styleTrack === spec.leadOf);
      g.leadTrackId = lt ? lt.id : null;
    } else if (sp !== 'auto' && spec.plays && spec.plays.includes(sp)) g.play = sp;
    AG.generateRaw(g);
    if (!asType && sp === 'auto') SDAW.phrasing.revisitLead(env, track, spec, sec, g.seed);
    M.forget(env, track);
    return true;
  };

  /* ========================================================= EXPRESSION == */
  const MELODIC = ['voice', 'winds', 'brass', 'bowed', 'guitar', 'mallets'];
  /** the dynamic level of a section (the arc of the whole song) */
  function sectionGain(env, sec, X) {
    let g = 1 + ((C.sectionLevel[sec.type] || 1) - 1) * X.arc;
    if (sec.type === 'chorus' && sec.lastOfType && sec.typeTotal > 1) g += 0.05 * X.arc;
    if (env.climate) g += (env.climate.dyn || 0) / 220;
    return g;
  }
  /**
   * Natural dynamics for every track: the song's arc, crescendos into the choruses, a fading
   * outro, phrase shaping and metric accents. Patterns that sound in places with a different
   * dynamic become their own copies (so a linked chorus can still be louder the last time).
   */
  M.express = function (env, level) {
    const X = C.expression[level];
    if (!X) return;
    const song = env.song, B = env.B, secs = env.sections;
    const secAt = bar => secs.find(x => bar >= x.start && bar < x.start + x.length) || secs[secs.length - 1];
    const gainAt = tick => {
      const bar = Math.floor(tick / B + EPS), sec = secAt(bar);
      let g = sectionGain(env, sec, X);
      const idx = secs.indexOf(sec), nx = secs[idx + 1], fromEnd = sec.start + sec.length - (tick / B);
      // crescendo into a chorus / solo
      if (nx && ['chorus', 'solo'].includes(nx.type) && fromEnd <= X.crescBars + EPS) {
        const x = 1 - fromEnd / X.crescBars, g2 = sectionGain(env, nx, X);
        g = g + (Math.max(g2, g) * 1.04 - g) * clamp(x, 0, 1);
      }
      // the outro fades
      if (sec.type === 'outro' && idx === secs.length - 1 && fromEnd <= X.fadeBars + EPS) g *= 0.75 + 0.25 * clamp(fromEnd / X.fadeBars, 0, 1);
      return g;
    };
    const ramps = tick0 => { const bar = Math.floor(tick0 / B + EPS), sec = secAt(bar), idx = secs.indexOf(sec), nx = secs[idx + 1], fromEnd = sec.start + sec.length - bar;
      return (nx && ['chorus', 'solo'].includes(nx.type) && fromEnd <= X.crescBars + EPS) || (sec.type === 'outro' && idx === secs.length - 1 && fromEnd <= X.fadeBars + EPS); };
    const byId = new Map(song.patterns.map(p => [p.id, p]));
    song.tracks.forEach(t => {
      if (t.technique && (t.technique.humanize === undefined || t.technique.humanize === 0.2) && t.type !== 'drums') t.technique.humanize = X.humanize;
      const fam = M.familyOf(t), drums = t.type === 'drums';
      // group the clips: one key per dynamic situation
      const groups = new Map();                // patternId → Map(key → clips)
      t.clips.forEach(cl => {
        if (cl.kind !== 'pattern') return;
        const key = ramps(cl.start) ? 'r' + cl.id : 'g' + gainAt(cl.start).toFixed(3);
        if (!groups.has(cl.patternId)) groups.set(cl.patternId, new Map());
        const m = groups.get(cl.patternId);
        (m.get(key) || m.set(key, []).get(key)).push(cl);
      });
      const shaped = new Set();
      groups.forEach((m, pid) => {
        let first = true;
        m.forEach((clips, key) => {
          let p = byId.get(pid);
          if (!p) return;
          if (!first) {                         // another dynamic situation: its own copy of the pattern
            const q = SDAW.deepCopy(p); q.id = SDAW.uid('pat');
            if (q.notes) q.notes.forEach(n => { n.id = SDAW.uid('n'); });
            song.patterns.push(q); byId.set(q.id, q);
            clips.forEach(cl => { cl.patternId = q.id; });
            p = q;
          }
          first = false;
          const cl0 = clips[0];
          if (p.kind === 'drums') {
            const k = drums ? 0.6 : 1;
            for (const r of Object.keys(p.drum.rows)) p.drum.rows[r] = p.drum.rows[r].map((v, i) => v ? clamp(v * (1 + (gainAt(cl0.start + i) - 1) * k), 0.05, 1) : 0);
            return;
          }
          (p.notes || []).forEach(n => { n.vel = Math.round(clamp((n.vel || 90) * gainAt(cl0.start + n.start), 8, 127)); });
          // phrase shaping and metric accents (melodic lines only, once per pattern)
          if (!MELODIC.includes(fam) || shaped.has(p.id)) return;
          shaped.add(p.id);
          const ns = p.notes || [];
          const onsets = new Set(ns.map(n => Math.round(n.start * 8))).size;
          if (!ns.length || onsets < ns.length * 0.8) return;
          const mean = ns.reduce((a, n) => a + n.pitch, 0) / ns.length;
          ns.forEach(n => {
            const met = M.metric(env, n.start);
            n.vel = Math.round(clamp(n.vel + (n.pitch - mean) * X.phrase / 12 + (met >= 1 ? X.metric : met <= 0.15 ? -X.metric / 2 : 0), 8, 127));
          });
        });
      });
    });
  };

  /* ========================================================= RESOLUTION == */
  /** does a pitch class clash with a chord (a semitone against a chord tone, or a tritone over the root)? */
  M.clashes = function (env, pc, inf, bluesy, jazzy) {
    if (inf.pcs.includes(pc)) return false;
    const k = env.keyRoot;
    if (bluesy && [mod12(k + 3), mod12(k + 10), mod12(k + 5)].includes(pc) && inf.quality !== 'min') return false;   // blue 3rd, b7, 4th
    if (bluesy && inf.quality === 'min' && [mod12(k + 3), mod12(k + 5), mod12(k + 10), mod12(k + 7)].includes(pc)) return false;
    if (jazzy && (inf.quality === 'dom' || inf.quality === 'sus') && [1, 3, 6, 8].includes(mod12(pc - inf.root))) return false;
    if (jazzy && inf.quality === 'maj' && mod12(pc - inf.root) === 6) return false;
    if (inf.core.some(t => mod12(pc - t) === 1 || mod12(t - pc) === 1)) return true;
    if (mod12(pc - inf.root) === 6 && inf.quality !== 'dim') return true;
    return false;
  };
  /**
   * Long melody notes on strong beats that clash with the harmony move to the nearest chord
   * tone — unless the note resolves by step right away (an appoggiatura) or carries a bend /
   * slide / harmonic. Linked patterns are fixed only where the fix is right in every place.
   */
  M.resolveLines = function (env) {
    const song = env.song;
    const bl = M.bluesy(env), jz = M.jazzy(env);
    const byId = new Map(song.patterns.map(p => [p.id, p]));
    let fixed = 0;
    song.tracks.forEach(t => {
      const fam = M.familyOf(t);
      if (!MELODIC.includes(fam) && fam !== 'piano' && fam !== 'pad') return;
      const uses = new Map();
      t.clips.forEach(cl => { if (cl.kind === 'pattern') (uses.get(cl.patternId) || uses.set(cl.patternId, []).get(cl.patternId)).push(cl); });
      uses.forEach((clips, pid) => {
        const p = byId.get(pid);
        if (!p || p.kind !== 'notes' || !p.notes || !p.notes.length) return;
        const onsets = new Set(p.notes.map(n => Math.round(n.start * 8))).size;
        if (onsets < p.notes.length * 0.85) return;           // chords: leave them
        const ns = p.notes.slice().sort((a, b) => a.start - b.start);
        ns.forEach((n, i) => {
          if (n.dur < env.beat - EPS || M.metric(env, n.start) < 0.6) return;
          const tech = n.tech || {};
          if (tech.bend || tech.slide || tech.harm || tech.mute || tech.pinch || tech.aharm || n.tie) return;
          const nx = ns[i + 1];
          const ctxs = clips.map(cl => env.H.at(cl.start + n.start - (cl.offsetTicks || 0)));
          if (!ctxs.every(inf => M.clashes(env, mod12(n.pitch), inf, bl, jz))) return;
          if (nx && Math.abs(nx.pitch - n.pitch) <= 2 && ctxs.every(inf => inf.pcs.includes(mod12(nx.pitch))) && n.dur <= env.beat * 2) return;   // appoggiatura
          for (const d of [1, -1, 2, -2, 3, -3]) {
            const q = n.pitch + d;
            if (ctxs.every(inf => inf.pcs.includes(mod12(q)))) { n.pitch = q; delete n.string; delete n.fret; fixed++; break; }
          }
        });
      });
    });
    return fixed;
  };

  /* ========================================================== KEY CHANGE == */
  M.modulate = function (env, semis) {
    if (!semis) return;
    const song = env.song, B = env.B;
    const last = env.sections.slice().reverse().find(x => x.type === 'chorus');
    if (!last) return;
    const from = last.start * B;
    const flats = SG() ? SG().prefersFlats(mod12(env.keyRoot + semis), env.mode) : false;
    // the chord sounding at the change becomes an explicit symbol, then everything after it moves
    const H0 = M.harmony(song, env.keyRoot, env.mode), at = H0.at(from);
    if (!song.chords.some(c => Math.abs(c.tick - from) < EPS)) song.chords.push({ tick: from, name: nameOf(at.root, at.type, flats, at.bass) });
    song.chords.forEach(c => {
      if (c.tick < from - EPS) return;
      const ch = SDAW.parseChord(c.name); if (!ch) return;
      c.name = nameOf(ch.root + semis, ch.type, flats, ch.bass !== undefined ? ch.bass + semis : undefined);
    });
    song.chords.sort((a, b) => a.tick - b.tick);
    const byId = new Map(song.patterns.map(p => [p.id, p]));
    song.tracks.forEach(t => {
      const fam = M.familyOf(t);
      if (t.type === 'drums' || fam === 'orchperc') return;
      const [lo, hi] = M.compassOf(t);
      const before = new Set(t.clips.filter(cl => cl.start < from - EPS).map(cl => cl.patternId));
      const done = new Map();
      t.clips.forEach(cl => {
        if (cl.kind !== 'pattern' || cl.start < from - EPS) return;
        let p = byId.get(cl.patternId);
        if (!p || p.kind !== 'notes') return;
        if (done.has(p.id)) { cl.patternId = done.get(p.id); return; }
        let q = p;
        if (before.has(p.id)) { q = SDAW.deepCopy(p); q.id = SDAW.uid('pat'); q.notes.forEach(n => { n.id = SDAW.uid('n'); }); song.patterns.push(q); byId.set(q.id, q); }
        q.notes.forEach(n => { let x = n.pitch + semis; if (x > hi) x -= 12; if (x < lo) x += 12; n.pitch = x; delete n.string; delete n.fret; });
        done.set(p.id, q.id);
        cl.patternId = q.id;
      });
    });
    song.gen = song.gen || {};
    song.gen.modulated = semis;
  };

  /* ===================================================== ADDED INSTRUMENTS == */
  M.addedTrack = function (env, item, n) {
    const sg = SG();
    const drums = /studio kit|latin percussion/i.test(item.inst);
    const spec = { id: item.id, name: item.name || item.inst, role: drums ? 'drums' : 'harmony', inst: item.inst, kit: drums ? 'set' : undefined,
      vol: drums ? 0.62 : 0.58, pan: [-0.3, 0.3, -0.15, 0.15, 0][n % 5], fx: /vocal|choir|harp|piano|violin|viola|cello|flute|oboe|horn|trumpet|trombone|tuba|clarinet|bassoon|contrabass|glock|timpani|percussion/i.test(item.inst) ? 'Hall' : 'Room' };
    const t = sg ? sg.makeTrackFor(spec, item.inst) : SDAW.makeTrack(SDAW.findInstrument(item.inst), spec.name);
    t.styleTrack = item.id; t.maestro = true;
    env.song.tracks.push(t);
    return t;
  };

  /* ================================================================ AFTER == */
  const PHASE = { style: 0, lead: 1, solo: 1, secondary: 2, background: 2, chords: 2, arpeggio: 2, bass: 2, riff: 2, ostinato: 2, pedal: 2, perc: 2, groove: 2, rest: 2,
    answer: 3, counter: 3, harmony2: 3, harmony3: 3, double: 3, auto: 4 };
  /**
   * After the parts: write every cell of the Part Director, then expression, resolution and
   * the key change. Works on the song the store points to (songgen.js sets it).
   */
  M.afterParts = function (song, opts, st, secs) {
    const s = SDAW.store, prev = s.song;
    s.song = song;
    const D = opts.director || {};
    try {
      const env = M.env(song, opts, st);
      env.director = D;
      // 1. added instruments
      const added = (D.added || []).map((item, i) => ({ item, track: M.addedTrack(env, item, i) }));
      // 2. the cells
      const jobs = [];
      song.tracks.forEach(t => {
        const key = M.trackKey(t), add = added.find(a => a.track === t);
        env.sections.forEach(sec => {
          let cell = M.cellFor(D, key, sec);
          if (add && (!cell || cell.role === 'auto')) cell = Object.assign(cell || M.blankCell(), add.item.cell || {}, { role: add.item.role || 'background' });
          if (!M.cellActive(cell)) return;
          jobs.push({ t, sec, cell, phase: PHASE[cell.role] ?? 2 });
        });
      });
      jobs.sort((a, b) => a.phase - b.phase || (a.t.styleTrack === 'vox' ? -1 : 0) - (b.t.styleTrack === 'vox' ? -1 : 0));
      const changed = new Set();
      jobs.forEach(j => {
        try {
          let ok;
          if (j.cell.role === 'style') {
            ok = M.realizeStyle(env, j.t, j.sec, j.cell);
            if (ok && ((j.cell.tech && j.cell.tech.length) || j.cell.dyn !== 'auto' || j.cell.shape !== 'auto' || j.cell.register !== 'auto')) M.realizeCell(env, j.t, j.sec, Object.assign({}, j.cell, { role: 'auto' }));
          } else ok = M.realizeCell(env, j.t, j.sec, j.cell);
          if (ok) changed.add(j.t.styleTrack + '|' + j.sec.key);
        } catch (e) { console.error('Maestro cell', M.trackKey(j.t), j.sec.key, e); }
      });
      // 3. parts that follow a changed line (backing vocals → singer, 2nd horn → its lead)
      if (changed.size && st && !st.classical) song.tracks.forEach(t => {
        const sp = M.specOf(env, t); if (!sp) return;
        const dep = sp.role === 'choir' ? 'vox' : sp.role === 'horn2' ? sp.leadOf : null;
        if (!dep) return;
        env.sections.forEach(sec => {
          if (!changed.has(dep + '|' + sec.key) || changed.has(t.styleTrack + '|' + sec.key)) return;
          const own = M.cellFor(D, M.trackKey(t), sec);
          if (own && own.role !== 'auto') return;
          try { M.realizeStyle(env, t, sec, Object.assign(M.blankCell(), { role: 'style' })); } catch (e) { console.error('Maestro follow', e); }
        });
      });
      // 4. expression · 5. resolution · 6. key change
      const level = D.expression || 'natural';
      if (level !== 'off') M.express(env, level);
      if (M.useAuto() && level !== 'off') song.gen._resolved = M.resolveLines(env);
      const semis = { up1: 1, up2: 2, up3: 3 }[D.modulate] || 0;
      if (semis) M.modulate(env, semis);
      SDAW.fixSongStrings(song);
      if (st && st.classical && SDAW.classical && changed.size) SDAW.classical.phrase(song);
      song.gen = song.gen || {};
      if (opts.director) song.gen.director = true;
    } finally { s.song = prev; M.session = null; }
    return song;
  };

  /* ===================================================== AUTO MELODIES == *
   * autogen.js calls M.autoMelody for the genre's own melodies (lead / counter) when no
   * guitar hero, blues or jazz engine writes them: same rhythm character, composed lines.   */
  function envFromCtx(ctx) {
    if (ctx._maeEnv) return ctx._maeEnv;
    const an = ctx.an, cache = new Map();
    const infoOf = ch => { let inf = cache.get(ch.name); if (!inf) { inf = M.chordInfo(SDAW.parseChord(ch.name) || ch); cache.set(ch.name, inf); } return inf; };
    const H = {
      at: t => infoOf(an.chordAt(t)),
      spans(t0, t1) {
        const out = [];
        for (let t = t0; t < t1 - EPS; t += 8) { const inf = infoOf(an.chordAt(t)); const last = out[out.length - 1]; if (last && last.info.name === inf.name) last.end = t + 8; else out.push({ start: t, end: Math.min(t1, t + 8), info: inf }); }
        return out;
      }
    };
    const sections = an.sections.list.map((x, idx) => Object.assign({}, x, { idx }));
    const tc = {}; sections.forEach(x => { x.typeOcc = tc[x.type] = (tc[x.type] || 0) + 1; }); sections.forEach(x => { x.typeTotal = tc[x.type]; x.lastOfType = x.typeOcc === x.typeTotal; });
    ctx._maeEnv = { song: SDAW.store.song, opts: ctx.opts, style: ctx.style, director: (M.session && M.session.director) || {}, B: 16, beat: 4, compound: false,
      keyRoot: an.key.root, mode: an.key.mode, scale: M.keyScale(an.key.root, an.key.mode), H, sections, seed: ctx.seed, climate: null, memory: {}, tempo: an.tempo || 120 };
    return ctx._maeEnv;
  }
  M.autoMelody = function (ctx, sec, isLast) {
    if (!M.useAuto()) return null;
    if (!(ctx.role === 'melody' || ctx.role === 'counter')) return null;
    if (ctx.play === 'riffs' || ctx.play === 'answers' || ctx.level !== 1 || ctx.leadMode === 'riff') return null;
    if (ctx.role === 'counter' && !(ctx.lead && ctx.lead.length)) return null;
    const env = envFromCtx(ctx), an = ctx.an;
    const s2 = env.sections.find(x => x.start === sec.start) || Object.assign({}, sec, { typeOcc: 1, typeTotal: 1 });
    const secE = Object.assign({}, s2, { type: sec.type, key: sec.key || (sec.type + (sec.occ || 1)) });
    const prof = SDAW.autogen.CONFIG.profiles[sec.type] || SDAW.autogen.CONFIG.profiles.part;
    const mel = ctx.mel || {}, cx = clamp((ctx.opts.complexity ?? 0.5) * 0.8, 0, 1);
    const values = ['h', 'qd', 'q', 'e'];
    if (mel.fast || mel.complex || cx > 0.65 || an.rhythm.sixteenth) values.push('s');
    if (mel.triplets) values.push('et');
    const speed = clamp(prof.density * 0.55 + (ctx.opts.density ?? 0.7) * 0.15 + (C.sectionSpeed[sec.type] || 0), 0.1, 0.95);
    const idx = env.sections.findIndex(x => x.start === sec.start);
    const next = env.sections[idx + 1];
    const counter = ctx.role === 'counter';
    let leadObj = null;
    if (counter) {
      const notes = ctx.lead.filter(n => n.start >= sec.start * 16 - EPS && n.start < (sec.start + sec.length) * 16 - EPS);
      leadObj = { notes, at(t) { let b = null; for (const n of notes) { if (n.start > t + EPS) break; if (n.start + n.dur > t + EPS && (b === null || n.pitch > b)) b = n.pitch; } return b; } };
    }
    const [lo, hi] = ctx.range;
    const notes = M.composeSection(env, {
      sec: secE, lo, hi, center: Math.round(ctx.center + (C.lift[sec.type] || 0) * (counter ? 0.3 : 0.6)), values, speed, complexity: cx,
      feel: an.rhythm.syncopation > 0.34 ? 'syncopated' : 'auto', techs: new Set(mel.complex ? ['sequences'] : []),
      seedLabel: 'auto|' + ctx.role + '|' + ctx.track.name, memoryKey: 'auto|' + ctx.role + '|' + ctx.track.id, final: isLast, nextType: next && next.type,
      appo: C.appoggiatura * 0.85, colors: cx > 0.6, anticipate: an.rhythm.syncopation > 0.34 ? 0.4 : 0, rest: 0.03,
      avoid: leadObj ? leadObj.at.bind(leadObj) : null, relation: 'below', fresh: counter, scale: M.keyScale(env.keyRoot, env.mode, null)
    });
    M.velocities(env, notes, ctx.baseVel || 84);
    const bars = [];
    for (let k = 0; k < sec.length; k++) bars.push({ bar: sec.start + k, notes: [], idx: k });
    notes.forEach(n => {
      const b = Math.floor(n.start / 16 + EPS) - sec.start;
      if (b < 0 || b >= sec.length) return;
      const nn = { start: Math.round((n.start - (sec.start + b) * 16) * 1e6) / 1e6, dur: n.dur, pitch: n.pitch, vel: n.vel, tech: {} };
      if (n.tup) nn.tup = 3;
      if (n.tie) nn.tie = true;
      bars[b].notes.push(nn);
    });
    return bars;
  };

  /* ================================================================ SINGER == *
   * The lead vocal keeps the genre's (or the band's) rhythm cells, breaths, AAB blues lines,
   * Latin coro answers and ornaments — its pitches come from the composer: phrases with
   * a contour, cadences, a chorus hook that is the same every time, appoggiaturas.          */
  M.vocalSection = function (ctx, sec, isLast) {
    const V = SDAW.vocals;
    if (!V || !V.CELLS || !M.useAuto()) return null;
    if (sec.type === 'intro' || sec.type === 'solo') return null;
    const f = V.flavorOf(ctx.style, ctx.opts.genre);
    if (f.flow) return null;                           // reggaeton flow: rhythm is everything — keep it
    const env = envFromCtx(ctx);
    const [LO, HI] = ctx.range;
    const chorus = sec.type === 'chorus', pre = sec.type === 'pre', bridge = sec.type === 'bridge';
    const kind = chorus || pre ? 'chorus' : 'verse';
    const cellObj = typeof f.cells === 'object' ? f.cells : (V.CELLS[f.cells] || V.CELLS.pop);
    const cellSet = cellObj[sec.type] || cellObj[kind] || cellObj.verse;
    const R = M.rng(ctx.seed, 'vox|' + sec.type + '|' + (bridge ? sec.occ || 0 : 0));
    const call = ctx.opts.choirMode === 'call' && chorus;
    const motif = [R.pick(cellSet), R.pick(cellSet)], motifB = [R.pick(cellSet), R.pick(cellSet)];
    const span = HI - LO;
    let ctr = LO + Math.round(span * (chorus ? 0.55 : pre ? 0.48 : bridge ? 0.5 : 0.38)) + (chorus ? f.lift - 3 : 0);
    if (f.reg && f.reg[sec.type] !== undefined) ctr = LO + Math.round(span * f.reg[sec.type]);
    ctr = clamp(ctr, LO + 3, HI - 4);
    // rhythm per bar (the genre's cells, breaths, AAB, coro answers)
    const rhythm = [];
    for (let k = 0; k < sec.length; k++) {
      const inPhrase = k % 2, line = Math.floor(k / 2) % 4, lastBarOfPhrase = inPhrase === 1;
      if ((f.aab && (k % 4) >= 2) || (call && (k % 4) < 2) || (sec.type === 'outro' && k >= 2)) { rhythm.push([]); continue; }
      let cell = (line === 2 && !chorus ? motifB : motif)[inPhrase].map(x => x.slice());
      if (lastBarOfPhrase) { cell = cell.filter(([t]) => t < 10); if (cell.length) { const l = cell[cell.length - 1]; l[1] = Math.max(l[1], Math.min(8, 12 - l[0])); } }
      rhythm.push(cell.map(([t, d], i) => ({ at: t, dur: Math.min(d, 16 - t), arrival: lastBarOfPhrase && i === cell.length - 1 && line % 2 === 1 })));
    }
    const s2 = env.sections.find(x => x.start === sec.start) || Object.assign({}, sec, { typeOcc: 1, typeTotal: 1 });
    const secE = Object.assign({}, s2, { type: sec.type, key: sec.key || sec.type });
    const idx = env.sections.findIndex(x => x.start === sec.start), next = env.sections[idx + 1];
    const o = { sec: secE, lo: LO, hi: HI, center: ctr, amp: chorus ? 6 : 5, vocal: true, final: isLast && sec.type !== 'outro' ? true : isLast, nextType: next && next.type,
      appo: C.appoggiatura * 1.2, scale: f.blue ? M.keyScale(env.keyRoot, 'minor', 'Blues').concat(env.scale).filter((v, i, a) => a.indexOf(v) === i) : env.scale,
      phraseBars: 4, memoryKey: 'vox|' + ctx.track.id, seedLabel: 'vox' };
    const memKey = M.memoryKey(env, o);
    let notes;
    if (env.memory[memKey] && !bridge) notes = M.recall(env, o, env.memory[memKey]);
    else {
      const phrases = M.phrasePlan(env, o, R);
      phrases.forEach(ph => { ph.rhythm = rhythm.slice(ph.bar - sec.start, ph.bar - sec.start + ph.n); ph.rhythmKey = JSON.stringify(ph.rhythm.slice(0, Math.max(1, Math.floor(ph.n / 2)))); });
      notes = M.pitchPhrases(env, phrases, o, R);
      env.memory[memKey] = notes.map(n => Object.assign({}, n, { start: n.start - sec.start * 16 }));
    }
    // the singer's ornaments (genre flavour) and velocities
    const bars = [];
    for (let k = 0; k < sec.length; k++) bars.push({ bar: sec.start + k, notes: [], curated: true });
    const Rv = M.rng(ctx.seed, 'vox-orn|' + sec.type);
    notes.forEach(n => {
      const b = Math.floor(n.start / 16 + EPS) - sec.start;
      if (b < 0 || b >= sec.length) return;
      const t = n.start - (sec.start + b) * 16, d = Math.min(n.dur, 16 - t);
      const tech = {};
      const longN = d >= 6;
      if (longN) tech.vib = true;
      if (longN && Rv.chance(f.scoop)) tech.slide = 'inBelow';
      const strong = t % 8 === 0 || d >= 4;
      const vel = Math.round(clamp((chorus ? 98 : 86) + (strong ? 6 : 0) + (n.appo ? 5 : 0) - (n.resolution ? 6 : 0) + Rv.int(-4, 3), 50, 120));
      bars[b].notes.push({ start: Math.round(t * 1e6) / 1e6, dur: d, pitch: n.pitch, vel, tech, tup: n.tup });
    });
    bars.forEach(b => {
      b.notes.sort((x, y) => x.start - y.start);
      // melisma: a quick turn into some long notes (bolero, bachata, ballad, pop)
      const add = [];
      b.notes.forEach((n, i) => {
        if (n.dur >= 6 && i > 0 && n.start >= 2 && Rv.chance(f.melisma)) {
          const p0 = b.notes[i - 1];
          if (p0.start + p0.dur <= n.start - 2 + EPS || p0.dur > 2) {
            const sc = M.localScale(env.scale, env.H.at((b.bar) * 16 + n.start));
            if (p0.start + p0.dur > n.start - 2) p0.dur = Math.max(1, n.start - 2 - p0.start);
            add.push({ start: n.start - 2, dur: 1, pitch: M.step(n.pitch, 1, sc), vel: n.vel - 10, tech: {} }, { start: n.start - 1, dur: 1, pitch: n.pitch, vel: n.vel - 12, tech: {} });
          }
        }
      });
      b.notes = b.notes.concat(add).sort((x, y) => x.start - y.start);
      for (let i = 0; i < b.notes.length - 1; i++) { const a = b.notes[i], c2 = b.notes[i + 1]; if (a.start + a.dur > c2.start + EPS) a.dur = Math.max(0.5, c2.start - a.start); }
      b.notes = b.notes.filter((n, i, arr) => n.dur > EPS && !arr.some((m, j) => j < i && Math.abs(m.start - n.start) < EPS));
      b.notes.forEach(n => { if (!n.tup) delete n.tup; });
    });
    if (isLast && sec.type !== 'outro') { const lb = bars[bars.length - 1]; const n = lb.notes[lb.notes.length - 1]; if (n) { n.dur = Math.max(n.dur, 16 - n.start); n.tech.vib = true; } }
    return bars;
  };
  // wrap the singer of vocals.js (the original stays the fallback)
  if (SDAW.vocals && SDAW.vocals.leadSection && !SDAW.vocals._maestro) {
    const orig = SDAW.vocals.leadSection;
    SDAW.vocals.leadSection = function (ctx, sec, isLast) {
      try { const r = M.vocalSection(ctx, sec, isLast); if (r) return r; } catch (e) { console.error('Maestro singer', e); }
      return orig.apply(this, arguments);
    };
    SDAW.vocals._maestro = true;
  }

  /* ===================================================== TRACK DIRECTOR == *
   * Auto Generate Track in Detailed mode: ONE track, any of its sections or just the bars
   * you selected (Shift + drag in Song / Arrange), each part with its own cell.            */
  /**
   * Run a generator that writes a whole section, then keep only the selected bars: the track
   * gets its old blocks back and only the bars of `part` change (a "crop").
   */
  M.cropRun = function (env, track, part, fn) {
    const song = env.song, B = env.B;
    const snap = track.clips.map(c => Object.assign({}, c));
    const oldPatterns = song.patterns.slice();               // the generator may prune patterns the restored blocks still use
    const before = new Set(oldPatterns.map(p => p.id));
    fn();
    const t0 = part.start * B, t1 = (part.start + part.length) * B;
    M.forget(env, track);
    let notes = null, rows = null;
    if (track.type === 'drums') rows = M.drumBars(env, track, part);
    else notes = SDAW.store.trackNotes(track).filter(n => n.start >= t0 - EPS && n.start < t1 - EPS)
      .map(n => ({ start: n.start, dur: n.dur, pitch: n.pitch, vel: n.vel, tech: Object.assign({}, n.tech || {}), tup: n.tup, string: n.string, fret: n.fret, tie: n.tie }));
    track.clips = snap;
    const used = new Set(); song.tracks.forEach(tr => tr.clips.forEach(c => used.add(c.patternId)));
    // every pattern of before comes back (same objects); of the new ones, only those a block still uses
    song.patterns = oldPatterns.concat(song.patterns.filter(p => !before.has(p.id) && used.has(p.id)));
    M.forget(env, track);
    if (rows) M.writeDrums(env, track, part, rows, '✨'); else M.writeSection(env, track, part, notes, '✨');
  };
  /** the genre engine of autogen.js on the sections a part touches (any genre, any song) */
  M.realizeGenre = function (env, track, part, cell) {
    const AG = SDAW.autogen, song = env.song;
    const meter = AG.meterSupport(song);
    if (!meter.ok) throw new Error(meter.text);
    const an = AG.analyze(song, track.id);
    const keys = an.sections.list.filter(x => x.start < part.start + part.length && x.start + x.length > part.start).map(x => x.key);
    if (!keys.length) return false;
    const g = {
      trackId: track.id, role: cell.agRole || 'auto', style: cell.genre && cell.genre !== 'Generic' ? cell.genre : null, play: cell.agPlay || null, seed: env.seed,
      density: cell.speed ?? 0.85, complexity: cell.complexity ?? 0.7, melody: cell.hero && cell.hero !== 'auto' ? { hero: cell.hero } : null,
      sections: keys, sectionAs: cell.styleAs && cell.styleAs !== 'auto' ? Object.fromEntries(keys.map(k => [k, cell.styleAs])) : null,
      mode: 'replace', link: true, techniques: true
    };
    const cast=SDAW.rockVoices?.current(track);
    if(cast && (g.role==='auto'||g.role==='vocal')) Object.assign(g,{role:'vocal',range:cast.range,genre:g.style||song.style});
    if (meter.B === 16) AG.generateRaw(g); else AG.generateInMeter(g, meter.B);
    M.forget(env, track);
    return true;
  };
  /**
   * Write the chosen parts of one track (one undo step).
   *  parts: [{ secKey, start, length, full }] · cells: the cell of each part
   *  o: { seed, fit: 'own' (a part is a phrase of its own) | 'section' (the bars of the section's phrase),
   *       director (the song's Part Director settings), save() (inside the undo step) }
   */
  M.generateTrack = function (trackId, parts, cells, o) {
    const s = SDAW.store, song = s.song, sg = SG();
    const t = s.track(trackId);
    if (!t) return 0;
    let n = 0;
    const lyricBefore = SDAW.lyrics?.capture(t);
    const write=() => {
      if (o.prepare) o.prepare(song);
      const cast = cells.every(c=>!c?.role||c.role==='style') ? SDAW.rockVoices?.prepareTrack(song,t,o,parts) : SDAW.rockVoices?.current(t);                       // detected sections / chords written first (same undo step)
      const recipe = song.gen && song.gen.by === 'songgen' && song.gen.opts && SDAW.STYLES[song.gen.opts.genre] ? SDAW.deepCopy(song.gen.opts) : null;
      const saved = song.gen && ((song.gen.opts && song.gen.opts.director) || song.gen.director);
      const director = SDAW.deepCopy(saved || {});
      const opts = recipe ? Object.assign(recipe, { director, seed: o.seed || recipe.seed })
        : { genre: song.style, key: SDAW.noteIndex(song.key), mode: song.scale, seed: o.seed || 1, director, melody: {}, density: 0.8, complexity: 0.7 };
      if (cast) opts.realisticSinger=cast.voice;
      const st = recipe && sg ? sg.styleOf(recipe) : (SDAW.STYLES[song.style] || null);
      const env = M.env(song, opts, st);
      env.director = director; env.seed = o.seed || env.seed;
      const specOK = !o.genreMode && !!(recipe && st && !st.classical && M.specOf(env, t));
      // the style's own part first (it may be cropped), then the Maestro functions that follow other lines
      const order = parts.map((pc, i) => ({ pc, cell: Object.assign(M.blankCell(), cells[i] || {}) }));
      order.sort((a, b) => (PHASE[a.cell.role] ?? 2) - (PHASE[b.cell.role] ?? 2));
      order.forEach(({ pc, cell }) => {
        // the section of the piece (a virtual one for bars outside the sections, or when the detected sections were not written)
        const sec = env.sections.find(x => x.key === pc.secKey) || Object.assign({}, pc.sec);
        const part = pc.full ? sec : Object.assign({}, sec, { start: pc.start, length: pc.length, key: sec.key + '@' + pc.start + '+' + pc.length });
        const extras = (cell.tech && cell.tech.length) || cell.dyn !== 'auto' || cell.shape !== 'auto' || (cell.register && cell.register !== 'auto');
        try {
          if(t.engine==='vozviva'&&cell.delivery)SDAW.delivery.assign(t,part.start*env.B,(part.start+part.length)*env.B,cell.delivery);
          if(t.engine==='vozviva'&&['turns','vowels','response'].includes(cell.role)){
            SDAW.phrasing.writeTurns(song,t,part,{...cell,seed:env.seed});
            M.forget(env,t);
          } else if (cell.role === 'style') {
            const run = () => (specOK ? M.realizeStyle(env, t, sec, cell) : M.realizeGenre(env, t, part, cell));
            const fingerSource=specOK?song.style:cell.genre;
            const fg={style:fingerSource,role:specOK?'auto':cell.agRole,play:specOK?'':cell.agPlay,
              seed:env.seed,density:cell.speed,complexity:cell.complexity};
            if(SDAW.fingerstyle?.canWrite(song,t,fg)){
              SDAW.fingerstyle.rewrite(song,t,fg,[part]);M.forget(env,t);
            }
            else if (pc.full && specOK) run();
            else M.cropRun(env, t, part, run);              // the engines write whole sections: keep only these bars
            if (extras) M.realizeCell(env, t, part, Object.assign({}, cell, { role: 'auto' }));
          } else if (!pc.full && o.fit === 'section' && !['auto', 'rest'].includes(cell.role)) M.cropRun(env, t, part, () => M.realizeCell(env, t, sec, cell));
          else M.realizeCell(env, t, part, cell);
          n++;
        } catch (e) { if(o.batch)throw e; console.error('Generate part', e); SDAW.toast('⚠ ' + (e.message || e)); }
      });
      if(t.type==='guitar')SDAW.guitarPlay.parts(song,t,parts,env.B);
      else if(t.type==='bass')SDAW.fixSongStrings({patterns:song.patterns,tracks:[t]});
      if(SDAW.lyrics && t.engine==='vozviva'){
        const toSing=parts.filter((pc,i)=>!['turns','vowels','response','rest'].includes(cells[i]?.role)&&pc.sec.type!=='solo');
        if(toSing.length)SDAW.lyrics.regenerated(t,{seed:o.seed,lyricBefore},toSing.map(pc=>({...pc.sec,start:pc.start,length:pc.length})));
        const allowed=new Set(t.clips.map(c=>c.id));
        if(t.lyrics)t.lyrics.alignment=t.lyrics.alignment.filter(x=>allowed.has(x.at.split('|')[0]));
      }
      if (o.save) o.save();
    };
    if(o.batch)write();else s.mutate('Generate part ('+t.name+')',write);
    return n;
  };

  /* ====================================================== CURRENT SONG == *
   * The Part Director opened on the song you are working on: apply the changed cells to it
   * (one undo step). Cells put back on Auto come back from the song's recipe when it has one.  */
  M.applyToSong = function (director, before) {
    const s = SDAW.store, song = s.song, sg = SG();
    const recipe = song.gen && song.gen.by === 'songgen' && song.gen.opts && SDAW.STYLES[song.gen.opts.genre] ? SDAW.deepCopy(song.gen.opts) : null;
    const opts = recipe ? Object.assign(recipe, { director }) : { genre: song.style, key: SDAW.noteIndex(song.key), mode: song.scale, seed: (song.gen && song.gen.seed) || 1, director, melody: {}, density: 0.7, complexity: 0.6 };
    const st = recipe && sg ? sg.styleOf(recipe) : (SDAW.STYLES[song.style] || null);
    const env = M.env(song, opts, st);
    env.director = director;
    // which cells changed
    const keys = new Set();
    const collect = d => Object.keys((d && d.parts) || {}).forEach(k => Object.keys(d.parts[k]).forEach(sk => keys.add(k + '\u0001' + sk)));
    collect(director); collect(before);
    const changed = [];
    keys.forEach(id => {
      const [k, sk] = id.split('\u0001');
      const a = director.parts && director.parts[k] && director.parts[k][sk], b = before && before.parts && before.parts[k] && before.parts[k][sk];
      if (JSON.stringify(a || null) !== JSON.stringify(b || null)) changed.push({ k, sk, cell: a ? Object.assign(M.blankCell(), a) : null });
    });
    // instruments added now
    const newAdded = (director.added || []).filter(it => !song.tracks.some(t => t.styleTrack === it.id));
    if (!changed.length && !newAdded.length) return 0;
    let recipeSong = null;
    const fromRecipe = () => {
      if (recipeSong || !recipe || !sg) return recipeSong;
      const o2 = SDAW.deepCopy(song.gen.opts); delete o2.director;
      try { recipeSong = sg.createSong(o2); } catch (e) { recipeSong = null; }
      return recipeSong;
    };
    let count = 0;
    s.mutate('Part Director', () => {
      newAdded.forEach((item, i) => { const t = M.addedTrack(env, item, i); env.sections.forEach(sec => { const own = M.cellFor(director, item.id, sec); M.realizeCell(env, t, sec, M.cellActive(own) && own.role !== 'auto' ? own : Object.assign(own || M.blankCell(), item.cell || {}, { role: item.role || 'background' })); count++; }); });
      const order = changed.map(ch => ({ ch, sec: env.sections.find(x => x.key === ch.sk), t: song.tracks.find(t => M.trackKey(t) === ch.k) })).filter(x => x.sec && x.t);
      order.sort((a, b) => (PHASE[a.ch.cell ? a.ch.cell.role : 'auto'] ?? 2) - (PHASE[b.ch.cell ? b.ch.cell.role : 'auto'] ?? 2));
      order.forEach(({ ch, sec, t }) => {
        if (newAdded.some(it => it.id === ch.k)) return;
        const cell = ch.cell;
        if (cell && cell.role === 'style') { M.realizeStyle(env, t, sec, cell); if ((cell.tech && cell.tech.length) || cell.dyn !== 'auto' || cell.shape !== 'auto') M.realizeCell(env, t, sec, Object.assign({}, cell, { role: 'auto' })); count++; return; }
        if (M.cellActive(cell) && cell.role !== 'auto') { M.realizeCell(env, t, sec, cell); count++; return; }
        // back to Auto: the recipe's music for that track and section (when the song has a recipe)
        const rs = fromRecipe();
        const rt = rs && rs.tracks.find(x => x.styleTrack === t.styleTrack);
        if (rt) {
          const prevSong = s.song; s.song = rs;
          const notes = rt.type === 'drums' ? null : SDAW.store.trackNotes(rt).filter(n => n.start >= sec.start * env.B - EPS && n.start < (sec.start + sec.length) * env.B - EPS).map(n => ({ start: n.start, dur: n.dur, pitch: n.pitch, vel: n.vel, tech: Object.assign({}, n.tech || {}), tup: n.tup, string: n.string, fret: n.fret, tie: n.tie }));
          const rows = rt.type === 'drums' ? M.drumBars(Object.assign({}, env, { song: rs }), rt, sec) : null;
          s.song = prevSong;
          if (rows) M.writeDrums(env, t, sec, rows, '✨'); else M.writeSection(env, t, sec, notes, '✨');
          if (cell && M.cellActive(cell)) M.realizeCell(env, t, sec, cell);
          count++;
        }
      });
      for(const t of song.tracks){
        const secs=order.filter(x=>x.t===t).map(x=>x.sec);
        const added=newAdded.some(x=>x.id===t.styleTrack);
        if(!added&&!secs.length)continue;
        if(t.type==='guitar')SDAW.guitarPlay.parts(song,t,added?env.sections:secs,env.B);
        if(t.type==='bass')SDAW.fixSongStrings({patterns:song.patterns,tracks:[t]});
      }
      song.gen = song.gen || { by: 'director' };
      if (song.gen.opts) song.gen.opts.director = SDAW.deepCopy(director);
      else song.gen.director = SDAW.deepCopy(director);
    });
    return count;
  };
})(window.SDAW);
