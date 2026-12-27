/* =============================================================================
 *  MAESTRO-ROLES.JS — what an instrument plays in one section (Part Director)
 *  -----------------------------------------------------------------------------
 *  A CELL = one instrument × one section of the song:
 *    { role, tech[], values[], feel, speed, complexity, register, dyn, shape,
 *      arp, chord, bass, double, place, groove, fill, crash, perc, follow,
 *      answerWith, riffFollow, stylePlay, styleAs }
 *  Every role is realized here as notes (absolute ticks) and written into the
 *  song as patterns (identical bars share one linked pattern, like the rest of
 *  the program). Techniques are applied afterwards, then velocities.
 *
 *  ROLES
 *    lead · solo · secondary · counter · answer · harmony2 · harmony3 · double
 *    background · chords (block, sustained, stabs, rolled, syncopated, pulse,
 *    waltz, stride, tremolo, strum, power chords, inversions, passing bass,
 *    swing, fills, boom-chick, skank, funk, chord melody) · arpeggio (up, down,
 *    up-down, Alberti, broken, harp sweeps, flowing, cascades, p-i-m-a, Travis)
 *    bass (roots, root-5th, octaves, walking, arpeggio, syncopated, driving,
 *    gallop, pedal) · ostinato · riff · pedal · perc (timpani / orchestral
 *    percussion) · groove (drum kit) · rest
 *  The "style" role (the band's / guitarist's own engine) lives in maestro-hooks.js.
 * ============================================================================= */
(function (SDAW) {
  'use strict';
  const M = SDAW.maestro, C = M.CONFIG, RH = M.rhythm;
  const mod12 = M.mod12, clamp = M.clamp, EPS = 1e-6;

  /* ============================================================ FAMILIES == */
  M.familyOf = function (track) {
    if (!track) return 'piano';
    if (track.type === 'drums') return 'drums';
    const n = ((track.instrument || '') + ' ' + (track.name || '')).toLowerCase();
    if (/vocal|choir|voice|singer|\bvoz\b/.test(n)) return 'voice';
    if (/timpani/.test(n)) return 'timpani';
    if (/orchestral percussion/.test(n)) return 'orchperc';
    if (/glock|vibraphone|marimba|xylo|celesta|tubular/.test(n)) return 'mallets';
    if (/harp/.test(n)) return 'harp';
    if (/violin|viola|cello|contrabass|double bass|fiddle/.test(n)) return 'bowed';
    if (/flute|oboe|clarinet|bassoon|sax|harmonica|melodica|recorder|piccolo|pipe/.test(n)) return 'winds';
    if (/trumpet|horn|trombone|tuba|brass|flugel/.test(n)) return 'brass';
    if (track.type === 'guitar') return 'guitar';
    if (track.type === 'bass') return 'bass';
    if (/organ|pad|ensemble|synth|accordion|strings|choir/.test(n) || track.type === 'strings' || track.type === 'synth') return 'pad';
    return 'piano';
  };
  // the real compass of every instrument (MIDI)
  const COMPASS = [
    [/piccolo/, [74, 108]], [/flute/, [60, 96]], [/oboe/, [58, 89]], [/clarinet/, [50, 89]], [/bassoon/, [34, 72]], [/alto sax/, [49, 81]],
    [/sax/, [44, 76]], [/harmonica/, [60, 84]], [/melodica/, [53, 84]], [/trumpet/, [54, 84]], [/horn/, [41, 77]], [/trombone/, [40, 72]],
    [/tuba/, [28, 58]], [/contrabass|double bass/, [28, 60]], [/cello/, [36, 76]], [/viola/, [48, 84]], [/violin|fiddle/, [55, 96]],
    [/timpani/, [38, 57]], [/orchestral percussion/, [36, 84]], [/glock/, [79, 105]], [/vibraphone/, [53, 89]], [/harp/, [24, 103]],
    [/female/, [55, 79]], [/choir/, [48, 79]], [/vocal|voice|singer/, [45, 69]]
  ];
  M.compassOf = function (track) {
    const n = ((track.instrument || '') + ' ' + (track.name || '')).toLowerCase();
    for (const [re, r] of COMPASS) if (re.test(n)) return r.slice();
    if (track.type === 'guitar') return [40, 86];
    if (track.type === 'bass') return [28, 62];
    if (track.type === 'drums') return [35, 81];
    if (track.type === 'strings' || track.type === 'synth') return [36, 96];
    return [21, 108];
  };
  const REG_SHIFT = { low: -7, mid: 0, high: 5, top: 10, auto: 0 };
  /** the pitch range an instrument uses for a role (inside its compass), moved by the register choice */
  M.rangeFor = function (track, fam, role, register) {
    const [cl, ch] = M.compassOf(track), span = ch - cl;
    let lo, hi;
    const wide = ['piano', 'harp', 'pad'].includes(fam);
    if (role === 'bass' || (role === 'pedal' && fam !== 'pad' && fam !== 'voice')) {
      if (wide) { lo = 28; hi = 50; } else if (fam === 'guitar') { lo = 40; hi = 55; } else if (fam === 'bass') { lo = 28; hi = 52; }
      else { lo = cl; hi = Math.min(ch, cl + 19); }
    } else if (role === 'riff') {
      if (fam === 'guitar') { lo = 40; hi = 64; } else if (fam === 'bass') { lo = 28; hi = 52; } else if (wide) { lo = 43; hi = 67; } else { lo = cl; hi = Math.min(ch, cl + 22); }
    } else if (['lead', 'solo', 'secondary', 'answer', 'double', 'harmony2'].includes(role)) {
      if (wide) { lo = 60; hi = 86; } else if (fam === 'guitar') { lo = 55; hi = role === 'solo' ? 86 : 81; } else if (fam === 'voice') { lo = cl; hi = ch; }
      else if (fam === 'bass') { lo = 36; hi = 60; } else { lo = Math.round(cl + span * 0.18); hi = Math.round(ch - span * 0.1); }
      if (role === 'secondary') { lo -= 4; hi -= 5; }
    } else if (['counter', 'background', 'harmony3'].includes(role)) {
      if (wide) { lo = 50; hi = 76; } else if (fam === 'guitar') { lo = 47; hi = 74; } else if (fam === 'voice') { lo = cl; hi = ch - 2; }
      else { lo = Math.round(cl + span * 0.08); hi = Math.round(ch - span * 0.25); }
    } else {                                                   // chords · arpeggio · ostinato · pedal (pads) · perc
      if (fam === 'piano') { lo = 43; hi = 81; } else if (fam === 'harp') { lo = 38; hi = 86; } else if (fam === 'pad') { lo = 48; hi = 79; }
      else if (fam === 'guitar') { lo = 40; hi = 79; } else if (fam === 'voice') { lo = cl; hi = ch; }
      else { lo = cl; hi = Math.max(cl + 14, ch - 10); }
    }
    const sh = REG_SHIFT[register] || 0;
    lo = clamp(lo + sh, cl, ch - 12); hi = clamp(hi + sh, lo + 12, ch);
    if (hi - lo < 12) hi = Math.min(ch, lo + 12);
    return [lo, hi];
  };

  /* ================================================================ CELLS == */
  M.trackKey = t => t.styleTrack || t.id;
  M.blankCell = () => ({ role: 'auto', tech: [], values: [], feel: 'auto', speed: null, complexity: null, register: 'auto', dyn: 'auto', shape: 'auto',
    arp: 'auto', chord: 'auto', bass: 'auto', double: 'unison', place: 'auto', groove: 'auto', fill: 'auto', crash: 'auto', perc: 'auto', follow: 'auto',
    answerWith: 'melody', riffFollow: 'chords', stylePlay: 'auto', styleAs: 'auto' });
  /** the cell of a track in a section (null = nothing chosen) */
  M.cellFor = function (director, key, sec) {
    const c = director && director.parts && director.parts[key] && director.parts[key][sec.key];
    return c ? Object.assign(M.blankCell(), c) : null;
  };
  /** does a cell change anything? (an Auto role can still add techniques, dynamics or a register) */
  M.cellActive = c => !!c && (c.role !== 'auto' || (c.tech && c.tech.length) || c.dyn !== 'auto' || c.shape !== 'auto' || (c.register && c.register !== 'auto'));

  /* =========================================================== LEAD LINE == */
  /** notes of a track (absolute), cached for one pass */
  M.notesOf = function (env, track) {
    env._notes = env._notes || new Map();
    if (!env._notes.has(track.id)) env._notes.set(track.id, SDAW.store.trackNotes(track).map(n => ({ start: n.start, dur: n.dur, pitch: n.pitch, vel: n.vel, tech: n.tech || {}, tup: n.tup })));
    return env._notes.get(track.id);
  };
  M.forget = (env, track) => { if (env._notes) env._notes.delete(track.id); };
  function lineObj(env, track, sec) {
    const B = env.B, t0 = sec.start * B, t1 = (sec.start + sec.length) * B;
    const notes = M.notesOf(env, track).filter(n => n.start >= t0 - EPS && n.start < t1 - EPS);
    if (!notes.length) return null;
    const center = Math.round(notes.reduce((a, n) => a + n.pitch, 0) / notes.length);
    return {
      track, notes, center,
      at(t) { let best = null; for (const n of notes) { if (n.start > t + EPS) break; if (n.start <= t + EPS && n.start + n.dur > t + EPS && (best === null || n.pitch > best)) best = n.pitch; } return best; }
    };
  }
  /**
   * The line a following role plays with: the chosen track, else the track whose cell is Lead /
   * Solo in this section, else the singer, else the style's lead, else the highest melodic track.
   */
  M.leadLine = function (env, sec, excludeKey, follow) {
    const tracks = env.song.tracks.filter(t => M.trackKey(t) !== excludeKey && t.type !== 'drums');
    if (follow && follow !== 'auto') { const t = tracks.find(x => M.trackKey(x) === follow); if (t) return lineObj(env, t, sec); }
    for (const t of tracks) { const c = M.cellFor(env.director, M.trackKey(t), sec); if (c && (c.role === 'lead' || c.role === 'solo')) { const l = lineObj(env, t, sec); if (l) return l; } }
    const vox = tracks.find(t => t.styleTrack === 'vox');
    if (vox) { const l = lineObj(env, vox, sec); if (l) return l; }
    const st = env.style;
    if (st && st.tracks) {
      for (const sp of st.tracks.filter(x => x.lead || x.role === 'melody')) { const t = tracks.find(x => x.styleTrack === sp.id); if (t) { const l = lineObj(env, t, sec); if (l) return l; } }
    }
    let best = null;
    tracks.forEach(t => {
      if (t.type === 'bass' || ['drums', 'timpani', 'orchperc'].includes(M.familyOf(t))) return;
      const l = lineObj(env, t, sec); if (!l) return;
      // a melody is mostly one note at a time
      const onsets = new Set(l.notes.map(n => Math.round(n.start * 4))).size;
      if (onsets < l.notes.length * 0.75) return;
      if (!best || l.center > best.center) best = l;
    });
    return best;
  };
  /** how busy the lead is around a moment (0 = holding / silent, 1+ = moving) */
  function activity(lead, t, len) {
    if (!lead) return 0.5;
    const n = lead.notes.filter(x => x.start >= t - EPS && x.start < t + len - EPS).length;
    return n / Math.max(1, len / 2);
  }

  /* ============================================================= CONTEXT == */
  const HERO_SCALES = { minPent: 'Minor Pentatonic', blues: 'Blues', majPent: 'Major Pentatonic', majBlues: 'Major Blues', aeolian: 'Natural Minor', dorian: 'Dorian',
    harmMin: 'Harmonic Minor', ionian: 'Major', mixo: 'Mixolydian', lydian: 'Lydian' };
  const EXTRA_SCALES = { mixoBlues: [0, 2, 3, 4, 5, 7, 9, 10], minPent6: [0, 3, 5, 7, 9, 10] };
  function scaleByName(root, name) {
    if (EXTRA_SCALES[name]) return EXTRA_SCALES[name].map(i => mod12(root + i));
    const n = HERO_SCALES[name] || name;
    return (M.SCALES[n] || M.SCALES.Major).map(i => mod12(root + i));
  }
  /** the guitarist whose style a guitar track keeps (band / guitarist styles, or the lead options) */
  M.heroOf = function (env, track) {
    const L = SDAW.legends;
    if (!L || track.type !== 'guitar') return null;
    const st = env.style || {}, sp = st.tracks && st.tracks.find(x => x.id === track.styleTrack);
    if (sp && !sp.lead && sp.role !== 'melody') return null;
    const id = (env.opts.melody && env.opts.melody.hero && env.opts.melody.hero !== 'auto') ? env.opts.melody.hero : (st.melody && st.melody.heroes && st.melody.heroes[0]);
    return id && L.HEROES[id] ? Object.assign({ id }, L.HEROES[id]) : null;
  };
  /** does the style speak blues / rock (blue notes are part of its language)? */
  M.bluesy = function (env) {
    const st = env.style || {}, g = env.opts.genre || '';
    if (st.melody && st.melody.licks === 'blues') return true;
    if (/blues|rock|metal|funk|soul|grunge|punk|hard|boogie/i.test(g)) return true;
    // bands and guitarists (their own families) speak the rock / blues language
    return !!(st.band || (SDAW.songgen && st.family === SDAW.songgen.BAND_FAMILY));
  };
  M.jazzy = function (env) {
    const st = env.style || {}, g = (env.opts.genre || '') + ' ' + (st.family || '');
    return /jazz|bossa|swing|bebop/i.test(g) || !!(st.melody && st.melody.licks === 'jazz');
  };
  function makeCtx(env, track, sec, cell) {
    const fam = M.familyOf(track), key = M.trackKey(track), role = cell.role;
    const R = M.rng(env.seed, key + '|' + role + '|' + sec.key);
    const clim = env.climate || {};
    let [lo, hi] = M.rangeFor(track, fam, role, cell.register);
    // a singer keeps the register the song already gives him / her (the rest of the song)
    if (fam === 'voice' && ['lead', 'secondary', 'answer', 'counter', 'background'].includes(role)) {
      const own = M.notesOf(env, track).filter(n => n.start < sec.start * env.B || n.start >= (sec.start + sec.length) * env.B);
      if (own.length >= 8) {
        const mean = own.reduce((a, n) => a + n.pitch, 0) / own.length, sh = REG_SHIFT[cell.register] || 0;
        const [cl, ch] = M.compassOf(track);
        lo = clamp(Math.round(mean - 8 + sh), cl, ch - 12); hi = clamp(Math.round(mean + 9 + sh), lo + 12, ch);
      }
    }
    const techs = new Set(cell.tech || []);
    const values = cell.values && cell.values.length ? cell.values.slice() : (C.roleValues[role] || ['q', 'e']).slice();
    const auto = cell.speed === null || cell.speed === undefined;
    const speed = clamp(auto ? (C.roleSpeed[role] ?? 0.5) + (C.sectionSpeed[sec.type] || 0) + (clim.speed || 0) : cell.speed, 0, 1);
    const complexity = cell.complexity ?? 0.5;
    const idx = env.sections.indexOf(sec);
    const level = 1 + ((C.sectionLevel[sec.type] || 1) - 1) * 0.8;
    const vel = cell.dyn && cell.dyn !== 'auto' ? C.dynVel[cell.dyn] : Math.round((C.roleVel[role] || 80) * level + (clim.dyn || 0) * 0.6);
    const hero = M.heroOf(env, track);
    const c = {
      env, track, fam, key, sec, cell, role, R, lo, hi, techs, values, speed, complexity, feel: cell.feel || 'auto', vel,
      next: env.sections[idx + 1] || null, isLast: idx === env.sections.length - 1, B: env.B, beat: env.beat,
      scale: M.sectionScale(env, sec), hero, appo: C.appoggiatura + (clim.appo || 0) * 0.5
    };
    if (hero && !(env.director.harmony && env.director.harmony.scale && env.director.harmony.scale[sec.type] && env.director.harmony.scale[sec.type] !== 'auto')) {
      c.heroScale = scaleByName(env.keyRoot, hero.scale && hero.scale[env.mode]);
      c.heroRun = scaleByName(env.keyRoot, (hero.run || hero.scale || {})[env.mode]);
    }
    return c;
  }
  M.makeCtx = makeCtx;
  /** above or below the lead: the user's choice, else where the instrument sits */
  const isAbove = (c, lead) => c.cell.place === 'above' || (c.cell.place !== 'below' && !!lead && (c.lo + c.hi) / 2 > lead.center + 5);
  const center = (c, lift) => Math.round((c.lo + c.hi) / 2 - 2 + (lift ? (C.lift[c.sec.type] || 0) * 0.6 : 0));
  const t0Of = c => c.sec.start * c.B, t1Of = c => (c.sec.start + c.sec.length) * c.B;

  /* =============================================================== ROLES == */
  const ROLES = M.ROLES = {};
  for(const [fam,def] of Object.entries(C.families)){
    if(fam==='drums')def.roles.splice(1,0,'heartbeat');
    else if(!['voice','orchperc','timpani'].includes(fam))def.roles.splice(2,0,'cantabile','echo');
  }
  ROLES.cantabile=ROLES.echo=c=>{
    const middle=Math.round((c.lo+c.hi)/2);
    return SDAW.phrasing.line(c.env.song,c.sec.start*c.B,c.sec.length,c.env.seed,Math.max(c.lo,middle-10),Math.min(c.hi,middle+10),c.vel,c.role);
  };

  /* ---- main melody ---- */
  ROLES.lead = function (c) {
    const voice = c.fam === 'voice';
    const notes = M.composeSection(c.env, {
      sec: c.sec, lo: c.lo, hi: c.hi, center: center(c, true), values: c.values, speed: c.speed, complexity: c.complexity, feel: c.feel, techs: c.techs,
      seedLabel: c.key + '|lead', memoryKey: c.key + '|lead', vocal: voice, rest: voice ? 0.06 : 0.03,
      breath: voice || c.fam === 'winds' || c.fam === 'brass' ? c.beat : 0, final: c.isLast, nextType: c.next && c.next.type,
      appo: c.appo, colors: c.complexity > 0.6, anticipate: c.feel === 'syncopated' ? 0.35 : 0, scale: c.heroScale || c.scale
    });
    return M.velocities(c.env, notes, c.vel);
  };

  /* ---- solo: a virtuoso improvisation that builds to a climax ---- */
  ROLES.solo = function (c) {
    if (!(c.cell.values && c.cell.values.length)) c.values = c.complexity > 0.7 ? ['e', 's', 'et', 't'] : ['e', 's', 'et', 'q'];
    const bluesScale = M.bluesy(c.env) ? (c.env.mode === 'minor' ? 'Minor Pentatonic' : 'Major Pentatonic') : null;
    const notes = M.composeSection(c.env, {
      sec: c.sec, lo: c.lo, hi: c.hi, center: center(c, true), values: c.values, speed: Math.max(c.speed, 0.6), complexity: Math.max(c.complexity, 0.6),
      feel: c.feel, techs: c.techs, seedLabel: c.key + '|solo', uniqueBy: c.sec.key, fresh: true, phraseBars: 2, amp: 11,
      shape: M.pickW(c.R, [['rise', 2], ['wave', 2], ['arch', 1]]), final: c.isLast, nextType: c.next && c.next.type, appo: c.appo * 0.6,
      scale: c.heroRun || (bluesScale ? scaleOfName(c.env.keyRoot, bluesScale) : c.scale), colors: true, rest: 0.05
    });
    // the climax: the last arrival of the solo is the highest, held note
    const last = notes.filter(n => n.arrival).pop();
    if (last) { const hiP = M.nearest(c.hi - 2, c.env.H.at(last.start).core, c.lo, c.hi); if (hiP > last.pitch) last.pitch = hiP; last.climax = true; }
    // the solo grows: softer at the start, full at the end
    const t0 = t0Of(c), len = t1Of(c) - t0;
    M.velocities(c.env, notes, c.vel, 1.2).forEach(n => { n.vel = Math.round(clamp(n.vel * (0.86 + 0.2 * (n.start - t0) / len), 30, 127)); });
    return notes;
  };
  function scaleOfName(root, name) { return (M.SCALES[name] || M.SCALES.Major).map(i => mod12(root + i)); }

  /* ---- secondary melody: its own tune, under the lead ---- */
  ROLES.secondary = function (c) {
    const lead = M.leadLine(c.env, c.sec, c.key, c.cell.follow);
    const above = isAbove(c, lead);
    const ctr = lead ? clamp(lead.center + (above ? 5 : -7), c.lo + 4, c.hi - 4) : center(c);
    const notes = M.composeSection(c.env, {
      sec: c.sec, lo: c.lo, hi: c.hi, center: ctr, values: c.values, speed: c.speed * 0.85, complexity: c.complexity, feel: c.feel, techs: c.techs,
      seedLabel: c.key + '|second', memoryKey: c.key + '|second' + (lead ? lead.track.id : ''), avoid: lead && lead.at.bind(lead), relation: above ? 'above' : 'below',
      final: c.isLast, nextType: c.next && c.next.type, appo: c.appo * 0.7, scale: c.scale, vocal: c.fam === 'voice', fresh: !!lead
    });
    return M.velocities(c.env, notes, c.vel);
  };

  /* ---- counter-melody: moves when the lead holds, rests when the lead is busy, contrary motion ---- */
  ROLES.counter = function (c) {
    const env = c.env, B = c.B, lead = M.leadLine(env, c.sec, c.key, c.cell.follow);
    const above = isAbove(c, lead);
    const o = { sec: c.sec, final: c.isLast, nextType: c.next && c.next.type };
    const phrases = M.phrasePlan(env, o, c.R);
    const P = RH.prepare(c.values);
    phrases.forEach(ph => {
      ph.rhythm = [];
      for (let k = 0; k < ph.n; k++) {
        const bs = (ph.bar + k) * B;
        const spec = { P, values: c.values, speed: c.speed, complexity: c.complexity, feel: c.feel, rest: 0.08,
          busy: (at, len) => { const a = activity(lead, bs + at, len); return a > 0.6 ? 2.2 : a < 0.15 ? 0.6 : 1; } };
        let bar = RH.span(env, spec, c.R);
        if (k === ph.n - 1) bar = RH.cadence(env, spec, c.R, bar, 0);
        ph.rhythm.push(bar);
      }
      ph.rhythmKey = 'c' + ph.i;
    });
    const ctr = lead ? clamp(lead.center + (above ? 6 : -8), c.lo + 4, c.hi - 4) : center(c);
    const notes = M.pitchPhrases(env, phrases, { sec: c.sec, lo: c.lo, hi: c.hi, center: ctr, amp: 6, complexity: c.complexity, techs: c.techs,
      avoid: lead && lead.at.bind(lead), relation: above ? 'above' : 'below', scale: c.scale, appo: c.appo, vocal: c.fam === 'voice' }, c.R);
    return M.velocities(env, notes, c.vel);
  };

  /* ---- answers: fills the lead's silences (call & response) ---- */
  function answerWindows(c, lead) {
    const t0 = t0Of(c), t1 = t1Of(c), B = c.B, beat = c.beat, wins = [];
    if (!lead || !lead.notes.length) {
      // no lead here: answer the 2nd bar of every 2
      for (let b = 1; b < c.sec.length; b += 2) wins.push([t0 + b * B, t0 + (b + 1) * B]);
      return wins;
    }
    const ns = lead.notes;
    let cursor = t0;
    ns.forEach(n => {
      if (n.start - cursor >= beat - EPS) wins.push([cursor, n.start]);
      // a long held note: the answer can sound under it
      if (n.dur >= beat * 1.5 - EPS) wins.push([n.start + beat / 2, n.start + n.dur]);
      cursor = Math.max(cursor, n.start + n.dur);
    });
    if (t1 - cursor >= beat - EPS) wins.push([cursor, t1]);
    // align to the beat grid, keep windows of a beat or more
    let out = wins.map(([a, b]) => [Math.ceil((a - EPS) / (beat / 2)) * (beat / 2), Math.floor((b + EPS) / (beat / 2)) * (beat / 2)])
      .filter(([a, b]) => b - a >= beat - EPS).map(([a, b]) => [a, Math.min(b, a + B * 2)]);
    // overlapping windows merge
    out.sort((x, y) => x[0] - y[0]);
    out = out.reduce((acc, w) => { const l = acc[acc.length - 1]; if (l && w[0] <= l[1]) l[1] = Math.max(l[1], w[1]); else acc.push(w.slice()); return acc; }, []);
    // a lead that never breathes: answer at the end of every 2 bars (softly, under its phrase end)
    if (!out.length) for (let b = 1; b < c.sec.length; b += 2) out.push([t0 + b * B + B / 2, t0 + (b + 1) * B]);
    return out;
  }
  ROLES.answer = function (c) {
    const env = c.env, lead = M.leadLine(env, c.sec, c.key, c.cell.follow), B = c.B;
    const wins = answerWindows(c, lead);
    const above = isAbove(c, lead);
    const mid = (c.lo + c.hi) / 2;
    const ctr = lead ? clamp(Math.round(above ? Math.max(lead.center + 7, mid - 3) : Math.min(lead.center - 7, mid + 3)), c.lo + 3, c.hi - 3) : center(c);
    const P = RH.prepare(c.values);
    const out = [];
    let lastPitch;
    const motif = { evs: null };
    wins.forEach(([a, b], wi) => {
      const len = b - a, offset = a % B;
      let evs;
      if (c.cell.answerWith === 'echo' && lead) {
        // imitation: the lead's last figure, a moment later
        const src = lead.notes.filter(n => n.start >= a - Math.min(len, 2 * c.beat) - EPS && n.start < a - EPS);
        const sh = a - (src.length ? src[0].start : a);
        evs = src.map(n => ({ start: n.start + sh, dur: Math.min(n.dur, b - (n.start + sh)), tup: n.tup, keepRel: n.pitch })).filter(e => e.dur > EPS);
      }
      if (!evs || !evs.length) {
        if (c.cell.answerWith === 'riff' && motif.evs) evs = motif.evs.filter(e => e.at < len - EPS).map(e => ({ start: a + e.at, dur: Math.min(e.dur, len - e.at), tup: e.tup }));
        else {
          const rel = RH.span(env, { P, values: c.values, speed: c.speed, complexity: c.complexity, feel: c.feel }, c.R, len, offset);
          if (!motif.evs) motif.evs = rel;
          evs = rel.filter(e => !e.rest).map(e => ({ start: a + e.at, dur: e.dur, tup: e.tup }));
        }
      }
      if (!evs.length) return;
      const lastE = evs[evs.length - 1]; lastE.arrival = true;
      if (c.cell.answerWith === 'chords') {
        evs.forEach(e => {
          const inf = env.H.at(e.start);
          voicing(inf, c.lo, c.hi, null, 3, false, ctr).forEach(p => out.push({ start: e.start, dur: Math.min(e.dur, c.beat), pitch: p, vel: c.vel, tech: { stacc: e.dur < c.beat } }));
        });
        return;
      }
      if (c.cell.answerWith === 'echo' && evs[0].keepRel !== undefined) {
        // the lead's figure an octave / a 6th away, fitted to the chords
        const shift = above ? 12 : (lead.center - ctr > 9 ? -12 : -9);
        evs.forEach(e => {
          const inf = env.H.at(e.start), sc = M.localScale(c.scale, inf);
          let p = M.nearest(e.keepRel + shift, sc, c.lo, c.hi);
          if ((e.dur >= c.beat || M.metric(env, e.start) >= 0.6) && !inf.pcs.includes(mod12(p))) p = M.nearest(p, inf.core, c.lo, c.hi);
          out.push({ start: e.start, dur: e.dur, tup: e.tup, pitch: p });
        });
        return;
      }
      const line = M.composePhrase(env, evs, { R: c.R, lo: c.lo, hi: c.hi, center: ctr, amp: 4, shape: wi % 2 ? 'descent' : 'arch', cadence: wi % 2 ? 'full' : 'open',
        scale: c.scale, complexity: c.complexity, avoid: lead && lead.at.bind(lead), relation: c.cell.place === 'auto' ? 'free' : above ? 'above' : 'below', startPitch: lastPitch,
        chromatic: c.techs.has('chromatic'), arp: c.techs.has('arpFig'), phraseStart: a, phraseEnd: b, vocal: c.fam === 'voice' });
      if (line.length) lastPitch = line[line.length - 1].pitch;
      out.push(...line);
    });
    return M.velocities(env, out.filter(n => n.pitch !== null), c.vel);
  };

  /* ---- 2nd / 3rd voice and doubling: follow the lead note by note ---- */
  function followNotes(c, fn) {
    const lead = M.leadLine(c.env, c.sec, c.key, c.cell.follow);
    if (!lead) return [];
    const out = [];
    lead.notes.forEach(n => {
      const inf = c.env.H.at(n.start), sc = M.localScale(c.scale, inf);
      const strong = M.metric(c.env, n.start) >= 0.6 || n.dur >= c.beat;
      let p = fn(n, inf, sc, strong);
      if (p === null) return;
      const tech = {};
      ['vib', 'stacc', 'accent', 'slide', 'bowSlur', 'trem', 'pizz'].forEach(k => { if (n.tech && n.tech[k]) tech[k] = n.tech[k]; });
      out.push({ start: n.start, dur: n.dur, tup: n.tup, pitch: p, vel: Math.max(30, (n.vel || c.vel) - 8), tech, _lead: n.pitch });
    });
    return out;
  }
  ROLES.harmony2 = function (c) {
    const above = isAbove(c, M.leadLine(c.env, c.sec, c.key, c.cell.follow));
    return followNotes(c, (n, inf, sc, strong) => {
      let p = M.step(n.pitch, above ? 2 : -2, sc);                       // a 3rd
      if (strong && !inf.pcs.includes(mod12(p))) {
        const sixth = M.step(n.pitch, above ? 5 : -5, sc);
        if (inf.pcs.includes(mod12(sixth))) p = sixth;
        else { const q = M.nearest(n.pitch + (above ? 4 : -4), inf.core.filter(pc => pc !== mod12(n.pitch)), c.lo - 12, c.hi + 12, above ? 1 : -1); p = q; }
      }
      if (!above && p >= n.pitch) p -= 12; if (above && p <= n.pitch) p += 12;
      // out of the voice's range: the same harmony note on the other side of the lead (an inversion)
      if (p > c.hi + 2) p -= 12; if (p < c.lo - 2) p += 12;
      return clamp(p, c.lo - 2, c.hi + 2);
    });
  };
  ROLES.harmony3 = function (c) {
    const above = isAbove(c, M.leadLine(c.env, c.sec, c.key, c.cell.follow));
    return followNotes(c, (n, inf, sc, strong) => {
      let p = M.step(n.pitch, above ? 4 : -4, sc);                       // a 5th
      if (strong && !inf.pcs.includes(mod12(p))) { const s6 = M.step(n.pitch, above ? 5 : -5, sc); p = inf.pcs.includes(mod12(s6)) ? s6 : M.nearest(n.pitch + (above ? 7 : -7), inf.core, c.lo - 12, c.hi + 12); }
      if (!above && p >= n.pitch - 2) p -= 12; if (above && p <= n.pitch + 2) p += 12;
      if (p > c.hi + 2) p -= 12; if (p < c.lo - 2) p += 12;
      return clamp(p, c.lo - 2, c.hi + 2);
    });
  };
  ROLES.double = function (c) {
    const sh = c.cell.double === 'octDown' ? -12 : c.cell.double === 'octUp' ? 12 : 0;
    return followNotes(c, n => { let p = n.pitch + sh; while (p > c.hi + 4) p -= 12; while (p < c.lo - 4) p += 12; return p; });
  };

  /* ---- background melody: a slow guide-tone line (3rds and 7ths) that fills the space ---- */
  ROLES.background = function (c) {
    const env = c.env, lead = M.leadLine(env, c.sec, c.key, c.cell.follow);
    const spans = env.H.spans(t0Of(c), t1Of(c));
    const longest = Math.max(...c.values.map(k => (C.values[k] || {}).t || 4));
    const out = [];
    let prev = lead ? clamp(lead.center - 7, c.lo + 3, c.hi - 3) : center(c);
    spans.forEach((s, si) => {
      const inf = s.info;
      const guide = [inf.third, inf.seventh, inf.fifth, inf.root].filter(x => x !== null);
      // pieces of the span (re-struck every `longest`, never longer than a bar)
      const step = Math.min(longest, c.B);
      for (let t = s.start; t < s.end - EPS; t += step) {
        const d = Math.min(step, s.end - t);
        let best = null, bc = Infinity;
        for (let p = c.lo; p <= c.hi; p++) {
          const pc = mod12(p), gi = guide.indexOf(pc);
          if (gi < 0) continue;
          let cost = Math.abs(p - prev) + gi * 0.8 + c.R.next() * 0.6;
          if (lead) { const L = lead.at(t); if (L !== null) { if (p >= L) cost += 6; if (Math.abs(L - p) < 3) cost += 3; } }
          if (cost < bc) { bc = cost; best = p; }
        }
        if (best === null) best = M.nearest(prev, inf.core, c.lo, c.hi);
        out.push({ start: t, dur: d, pitch: best });
        prev = best;
      }
      // a passing note into the next chord (complexity)
      const nx = spans[si + 1];
      if (nx && c.complexity > 0.55 && s.end - s.start >= c.B - EPS && c.R.chance(0.5)) {
        const last = out[out.length - 1];
        if (last.dur >= c.beat * 2) {
          const sc = M.localScale(c.scale, inf);
          const nxt = M.nearest(last.pitch, [nx.info.third ?? nx.info.root], c.lo, c.hi);
          const pass = M.step(last.pitch, Math.sign(nxt - last.pitch) || 1, sc);
          last.dur -= c.beat;
          out.push({ start: last.start + last.dur, dur: c.beat, pitch: pass });
        }
      }
    });
    return M.velocities(env, out, c.vel, 0.4);
  };

  /* ================================================================ CHORDS == */
  /**
   * A chord voicing of n notes inside lo..hi, as close as possible to the previous one
   * (voice leading) or to a centre. colors = add the chord's tensions.
   */
  function voicing(inf, lo, hi, prev, n, colors, ctr, preferInversion) {
    let pcs = [inf.root, inf.third, inf.fifth, inf.seventh].filter(x => x !== null && x !== undefined);
    if (inf.third === null) pcs = inf.core.slice();
    if (colors) inf.tensions.forEach(t => { if (!pcs.includes(t)) pcs.push(t); });
    pcs = [...new Set(pcs)];
    while (pcs.length > n) {
      if (inf.fifth !== null && pcs.includes(inf.fifth) && pcs.length > 3) pcs.splice(pcs.indexOf(inf.fifth), 1);
      else pcs.pop();
    }
    while (pcs.length < n) pcs.push(pcs[0]);
    let best = null, bc = Infinity;
    for (let r = 0; r < pcs.length; r++) {
      const rot = pcs.slice(r).concat(pcs.slice(0, r));
      for (let base = lo; base < lo + 12; base++) {
        if (mod12(base) !== rot[0]) continue;
        const arr = [base];
        for (let k = 1; k < rot.length; k++) { let p = arr[k - 1] + 1; while (mod12(p) !== rot[k]) p++; arr.push(p); }
        for (let oct = 0; arr[arr.length - 1] + oct <= hi; oct += 12) {
          const v = arr.map(p => p + oct);
          let cost;
          if (prev && prev.length === v.length) cost = v.reduce((a, p, i) => a + Math.abs(p - prev[i]), 0);
          else cost = Math.abs(v.reduce((a, p) => a + p, 0) / v.length - (ctr || (lo + hi) / 2)) * 1.5;
          if (preferInversion && mod12(v[0]) === inf.root) cost += 3;
          cost += (v[v.length - 1] - v[0]) * 0.05;
          if (cost < bc) { bc = cost; best = v; }
        }
      }
    }
    return best || [M.nearest((lo + hi) / 2, [inf.root], lo, hi)];
  }
  M.voicing = voicing;
  /** a playable guitar chord shape (pitches with string / fret) */
  function guitarShape(inf) {
    const frets = SDAW.chordVoicing(inf.root, inf.pcs.map(pc => mod12(pc - inf.root)));
    const tun = CONFIG.guitar.tuning, out = [];
    frets.forEach((f, s) => { if (f >= 0) out.push({ pitch: tun[s] + f, string: s, fret: f }); });
    return out;
  }
  /** one bar of a chord rhythm: [{ at, dur, kind: 'chord'|'bass'|'mute'|'fill', tup?, dir? }] */
  function chordBarRhythm(c, style, R, bar) {
    const B = c.B, beat = c.beat, four = Math.abs(B - 16) < EPS, three = Math.abs(B - 12) < EPS && !c.env.compound;
    const P = RH.prepare(c.values);
    const spec = { P, values: c.values, speed: c.speed, complexity: c.complexity * 0.6, feel: c.feel };
    const grid = step => { const o = []; for (let t = 0; t < B - EPS; t += step) o.push({ at: t, dur: step, kind: 'chord' }); return o; };
    switch (style) {
      case 'pulse': return grid(Math.min(...c.values.map(k => (C.values[k] || {}).t || 2)));
      case 'stabs': {
        const evs = RH.span(c.env, Object.assign({}, spec, { feel: 'syncopated', speed: Math.max(0.55, c.speed) }), R);
        return evs.filter((e, i) => i === 0 || M.metric(c.env, e.at) < 0.6 || R.chance(0.35)).map(e => ({ at: e.at, dur: Math.min(e.dur, beat / 2), kind: 'chord', short: true }));
      }
      case 'syncopated':
        if (four) return [[0, 3], [3, 3], [6, 2], [8, 3], [11, 3], [14, 2]].map(([a, d]) => ({ at: a, dur: d, kind: 'chord' }));
        if (three) return [[0, 3], [3, 3], [6, 6]].map(([a, d]) => ({ at: a, dur: d, kind: 'chord' }));
        return RH.span(c.env, Object.assign({}, spec, { feel: 'syncopated' }), R).map(e => Object.assign(e, { kind: 'chord' }));
      case 'waltz': case 'boomchick': case 'stride':
        if (c.env.compound) return [{ at: 0, dur: 2, kind: 'bass' }, { at: 2, dur: 2, kind: 'chord', short: true }, { at: 4, dur: 2, kind: 'chord', short: true },
          { at: 6, dur: 2, kind: 'bass', alt: true }, { at: 8, dur: 2, kind: 'chord', short: true }, { at: 10, dur: 2, kind: 'chord', short: true }].filter(e => e.at < B - EPS);
        if (three) return [{ at: 0, dur: 4, kind: 'bass' }, { at: 4, dur: 4, kind: 'chord', short: true }, { at: 8, dur: 4, kind: 'chord', short: true }];
        { const o = []; for (let t = 0; t < B - EPS; t += beat) o.push({ at: t, dur: beat, kind: (t / beat) % 2 ? 'chord' : 'bass', short: !!((t / beat) % 2), alt: (t / beat) % 4 === 2 }); return o; }
      case 'skank': {
        const o = [];
        if (c.speed < 0.5 && four) [4, 12].forEach(t => o.push({ at: t, dur: 2, kind: 'chord', short: true }));
        else for (let t = beat / 2; t < B - EPS; t += beat) o.push({ at: t, dur: beat / 2, kind: 'chord', short: true });
        return o;
      }
      case 'swing': {
        if (!four) return grid(beat);
        return bar % 2 ? [{ at: 4, dur: 2, kind: 'chord', short: true }, { at: 12, dur: 2, kind: 'chord', short: true }]
          : [{ at: 0, dur: 8 / 3, tup: 3, kind: 'chord' }, { at: 8 / 3, dur: 4 / 3, tup: 3, kind: 'chord', short: true }, { at: 8, dur: 8 / 3, tup: 3, kind: 'chord' }, { at: 8 + 8 / 3, dur: 4 / 3, tup: 3, kind: 'chord', short: true }];
      }
      case 'funk': {
        const o = [];
        for (let t = 0; t < B - EPS; t += 1) {
          const acc = [0, 3, 6, 10, 13].includes(t % 16) ? 0.75 : 0.12;
          if (R.chance(acc)) o.push({ at: t, dur: 1, kind: 'chord', short: true });
          else if (c.fam === 'guitar' && R.chance(0.55)) o.push({ at: t, dur: 1, kind: 'mute' });
        }
        return o;
      }
      case 'fills': {
        const o = [{ at: 0, dur: B - beat, kind: 'chord' }];
        if (bar % 2 === 1 || c.speed > 0.6) for (let t = B - beat; t < B - EPS; t += beat / 4 >= 1 ? 1 : beat / 4) o.push({ at: t, dur: 1, kind: 'fill' });
        else o[0].dur = B;
        return o;
      }
      case 'passing': return four ? [{ at: 0, dur: 8, kind: 'chord' }, { at: 8, dur: 4, kind: 'pass' }, { at: 12, dur: 4, kind: 'pass' }] : [{ at: 0, dur: B - beat, kind: 'chord' }, { at: B - beat, dur: beat, kind: 'pass' }];
      default: return RH.span(c.env, spec, R).filter(e => !e.rest).map(e => Object.assign(e, { kind: 'chord' }));
    }
  }
  ROLES.chords = function (c) {
    const env = c.env, B = c.B, out = [];
    let style = c.cell.chord && c.cell.chord !== 'auto' ? c.cell.chord : null;
    if (!style) style = c.fam === 'guitar' ? (M.bluesy(env) ? 'power' : 'strum') : c.fam === 'bowed' || c.fam === 'pad' || c.fam === 'brass' ? 'sustain' : c.fam === 'harp' ? 'rolled' : 'block';
    if (style === 'chordMelody') return chordMelody(c);
    const colors = c.complexity > 0.65 || M.jazzy(env);
    const n = c.fam === 'bowed' || c.fam === 'brass' || c.fam === 'voice' ? 3 : style === 'inversions' ? 3 : 4;
    const lo = style === 'inversions' ? Math.max(c.lo, c.fam === 'guitar' ? 55 : 60) : c.lo;
    const ctr = (lo + c.hi) / 2;
    let prev = null;
    const lhBass = (c.fam === 'piano' || c.fam === 'harp') && !['stabs', 'skank', 'funk', 'inversions', 'waltz', 'boomchick', 'stride'].includes(style) && c.cell.register !== 'high' && c.cell.register !== 'top';
    const motif = chordBarRhythm(c, style, c.R, 0);
    const addChord = (t, dur, inf, extra) => {
      if (c.fam === 'guitar' && ['strum', 'block', 'syncopated', 'stabs', 'pulse', 'rolled', 'sustain', 'skank', 'funk', 'swing', 'fills', 'boomchick'].includes(style)) {
        guitarShape(inf).forEach(g => out.push(Object.assign({ start: t, dur, pitch: g.pitch, string: g.string, fret: g.fret, tech: {} }, extra)));
        return;
      }
      if (style === 'power') {
        const r = M.nearest(c.lo + 3, [inf.root], c.lo, c.lo + 11);
        [r, r + 7, r + 12].forEach(p => out.push(Object.assign({ start: t, dur, pitch: p, tech: {} }, extra)));
        return;
      }
      const v = voicing(inf, lhBass ? Math.max(lo, 52) : lo, c.hi, prev, n, colors, ctr, style === 'inversions');
      prev = v;
      v.forEach(p => out.push(Object.assign({ start: t, dur, pitch: p, tech: {} }, extra)));
    };
    if (['sustain', 'rolled', 'tremolo'].includes(style)) {
      env.H.spans(t0Of(c), t1Of(c)).forEach(s => {
        for (let t = s.start; t < s.end - EPS;) {
          const barEnd = (Math.floor(t / B + EPS) + 1) * B, d = Math.min(s.end, barEnd) - t;
          addChord(t, d, s.info, { tech: style === 'tremolo' ? { trem: true } : style === 'rolled' ? { strum: 'up' } : {} });
          if (lhBass && Math.abs(t - s.start) < EPS) out.push({ start: t, dur: d, pitch: M.nearest(40, [s.info.bass], 28, 52), tech: {} });
          t += d;
        }
      });
      return M.velocities(env, out, c.vel, 0.2);
    }
    for (let b = 0; b < c.sec.length; b++) {
      const bs = (c.sec.start + b) * B;
      const evs = ['swing', 'fills', 'funk'].includes(style) ? chordBarRhythm(c, style, c.R, b) : motif;
      let lastChord = null;
      evs.forEach((e, i) => {
        const t = bs + e.at, inf = env.H.at(t);
        const short = e.short || style === 'stabs';
        if (e.kind === 'mute') { out.push({ start: t, dur: e.dur, pitch: M.nearest(52, inf.core, 45, 60), tech: { mute: true }, vel: c.vel - 30 }); return; }
        if (e.kind === 'bass') {
          const root = e.alt ? (inf.fifth ?? inf.root) : inf.bass;
          const p = M.nearest(c.fam === 'guitar' ? 45 : 40, [root], c.fam === 'guitar' ? 40 : 28, c.fam === 'guitar' ? 52 : 50);
          out.push({ start: t, dur: e.dur, pitch: p, tech: {}, vel: c.vel + 6 });
          return;
        }
        if (e.kind === 'pass') {
          // passing bass notes toward the next chord's root
          const nextRoot = env.H.at(bs + B).bass, cur = inf.bass;
          const from = M.nearest(40, [cur], 28, 52), to = M.nearest(from, [nextRoot], 28, 55);
          const sc = M.localScale(c.scale, inf);
          const p = e.at >= 12 || B - e.at <= c.beat ? (to === from ? M.step(from, 1, sc) : to + (to > from ? -1 : 1)) : M.step(from, Math.sign(to - from) || 1, sc);
          out.push({ start: t, dur: e.dur, pitch: p, tech: {}, vel: c.vel + 4 });
          return;
        }
        if (e.kind === 'fill') {
          const sc = c.env.mode === 'minor' || M.bluesy(env) ? scaleOfName(env.keyRoot, 'Minor Pentatonic') : scaleOfName(env.keyRoot, 'Major Pentatonic');
          const top = (lastChord && Math.max(...lastChord)) || c.hi - 8;
          const k = Math.round((t - bs - (B - c.beat)) / 1);
          const p = M.step(M.nearest(top + 2, sc, c.lo, c.hi), [0, 1, -1, 0][k % 4] + (k > 1 ? -1 : 0), sc);
          out.push({ start: t, dur: e.dur, pitch: p, tech: c.fam === 'guitar' && k === 1 ? { h: true } : {}, fill: true });
          return;
        }
        const extra = { tup: e.tup };
        if (short) extra.tech = { stacc: true };
        if (style === 'strum' || (c.fam === 'guitar' && ['block', 'pulse', 'syncopated', 'swing', 'boomchick'].includes(style))) extra.tech = Object.assign({}, extra.tech, { strum: Math.abs((e.at / (c.values.includes('s') ? 1 : 2)) % 2) < EPS ? 'down' : 'up' });
        if (style === 'power' && c.sec.type !== 'chorus' && e.dur <= 2 && !(b === 0 && i === 0)) extra.tech = { pm: true };
        if (lhBass && i === 0) out.push({ start: t, dur: Math.max(e.dur, c.beat), pitch: M.nearest(40, [inf.bass], 28, 52), tech: {} });
        addChord(t, e.dur, inf, extra);
        lastChord = out.filter(x => Math.abs(x.start - t) < EPS).map(x => x.pitch);
      });
    }
    return M.velocities(env, out, c.vel, 0.15);
  };
  /** chord melody: a melody on top, chord tones under its important notes (Joe Pass, piano ballads) */
  function chordMelody(c) {
    const env = c.env;
    const values = c.cell.values && c.cell.values.length ? c.values : C.roleValues.lead.slice();
    const mel = ROLES.lead(Object.assign({}, c, { values, lo: Math.max(c.lo, c.fam === 'guitar' ? 59 : 64), hi: c.hi }));
    const out = [];
    mel.forEach(n => {
      out.push(n);
      if (!(M.metric(env, n.start) >= 0.6 || n.dur >= c.beat)) return;
      const inf = env.H.at(n.start);
      let p = n.pitch;
      for (let k = 0; k < (c.fam === 'guitar' ? 2 : 3); k++) {
        let q = p - 1; while (q > p - 10 && !inf.core.includes(mod12(q))) q--;
        if (q <= p - 10 || q < c.lo - 12) break;
        out.push({ start: n.start, dur: n.dur, pitch: q, vel: n.vel - 14, tech: {} });
        p = q;
      }
    });
    return out;
  }

  /* ============================================================= ARPEGGIO == */
  function ladder(inf, lo, hi, colors) {
    const pcs = colors ? inf.pcs : inf.core;
    const out = [];
    for (let p = lo; p <= hi; p++) if (pcs.includes(mod12(p))) out.push(p);
    return out.length ? out : [M.nearest((lo + hi) / 2, inf.core, lo - 12, hi + 12)];
  }
  ROLES.arpeggio = function (c) {
    const env = c.env, B = c.B, out = [];
    let pat = c.cell.arp && c.cell.arp !== 'auto' ? c.cell.arp : c.fam === 'guitar' ? 'pima' : c.fam === 'harp' ? 'harp' : c.fam === 'piano' ? (c.speed > 0.6 ? 'flowing' : 'updown') : 'updown';
    if ((pat === 'pima' || pat === 'travis') && c.fam !== 'guitar') pat = pat === 'pima' ? 'updown' : 'alberti';
    // the grid: one chosen value (the fastest when several are ticked; harp sweeps go fast)
    const vals = c.values.map(k => C.values[k]).filter(Boolean);
    let v = vals.reduce((a, b) => (b.t < a.t ? b : a), vals[0] || C.values.e);
    if (!(c.cell.values && c.cell.values.length)) v = pat === 'harp' ? (c.speed > 0.5 ? C.values.s : C.values.e) : c.speed > 0.7 ? C.values.s : c.speed < 0.3 ? C.values.q : C.values.e;
    const step = v.t;
    const colors = c.complexity > 0.6;
    const bassRange = [c.fam === 'guitar' ? 40 : 31, c.fam === 'guitar' ? 52 : 50];
    for (let b = 0; b < c.sec.length; b++) {
      const bs = (c.sec.start + b) * B;
      let k = 0, lastInf = null;
      for (let t = 0; t < B - EPS; t += step, k++) {
        const at = bs + t, inf = env.H.at(at);
        if (lastInf && lastInf.name !== inf.name) k = 0;
        lastInf = inf;
        const L = ladder(inf, c.lo, c.hi, colors);
        const m = Math.min(L.length, pat === 'harp' ? 9 : 5);
        const start = Math.max(0, Math.min(L.length - m, L.findIndex(p => p >= c.lo + (pat === 'harp' ? 0 : 5))));
        let p;
        const bassNote = () => M.nearest(bassRange[0] + 4, [inf.bass], bassRange[0], bassRange[1]);
        switch (pat) {
          case 'up': p = L[start + (k % m)]; break;
          case 'down': p = L[start + m - 1 - (k % m)]; break;
          case 'cascade': p = L[Math.min(L.length - 1, start + m) - (k % m)] ?? L[L.length - 1]; break;
          case 'updown': case 'harp': { const per = Math.max(1, 2 * m - 2), i = k % per; p = L[start + (i < m ? i : per - i)]; break; }
          case 'broken': { const seq = [0, 2, 1, 3, 2, 4, 3, 2]; p = L[start + (seq[k % seq.length] % m)]; break; }
          case 'alberti': {
            const low = M.nearest(c.lo + 2, [inf.root], c.lo, c.hi - 7);
            const top = M.nearest(low + 7, [inf.fifth ?? inf.root], low + 3, low + 12), mid = M.nearest(low + 4, [inf.third ?? inf.root], low + 1, top - 1);
            p = [low, top, mid, top][k % 4]; break;
          }
          case 'flowing': {
            const r = bassNote(), seq = [0, 7, 12, 16, 19, 16, 12, 7];
            const want = r + seq[k % 8] + (inf.third !== null && mod12(inf.third - inf.root) === 3 && [16].includes(seq[k % 8]) ? -1 : 0);
            p = k % 8 === 0 ? r : M.nearest(want, inf.core, r + 1, c.hi); break;
          }
          case 'pima': {
            const top = ladder(inf, 55, 71, false).slice(-3);
            const seq = ['p', 0, 1, 2, 1, 0];
            const s = seq[k % 6]; p = s === 'p' ? bassNote() : (top[s] ?? top[top.length - 1]); break;
          }
          case 'travis': {
            const top = ladder(inf, 55, 71, false).slice(-2);
            if (Math.abs((t / c.beat) - Math.round(t / c.beat)) < EPS) p = Math.round(t / c.beat) % 2 ? M.nearest(47, [inf.fifth ?? inf.root], 40, 55) : bassNote();
            else p = top[k % 2] ?? top[0];
            break;
          }
          default: p = L[start + (k % m)];
        }
        if (p === undefined || p === null) p = L[0];
        out.push({ start: at, dur: step, tup: v.tup, pitch: p, tech: {}, arp: true });
      }
    }
    // a final bar: the last chord rings
    return M.velocities(env, out, c.vel, 0.3);
  };

  /* ================================================================= BASS == */
  ROLES.bass = function (c) {
    const env = c.env, B = c.B, beat = c.beat, out = [];
    let pat = c.cell.bass && c.cell.bass !== 'auto' ? c.cell.bass : M.jazzy(env) ? 'walking' : c.fam === 'timpani' ? 'roots' : (c.speed > 0.6 ? 'driving' : 'rootfifth');
    const lo = c.lo, hi = c.hi;
    let prev = M.nearest(lo + 7, [env.H.at(t0Of(c)).bass], lo, hi);
    const rootNear = (pc, ref) => M.nearest(ref ?? prev, [pc], lo, hi);
    const P = RH.prepare(c.values);
    const motif = RH.span(env, { P, values: c.values, speed: c.speed, complexity: c.complexity * 0.5, feel: c.feel }, c.R);
    for (let b = 0; b < c.sec.length; b++) {
      const bs = (c.sec.start + b) * B;
      const inf0 = env.H.at(bs), nextInf = env.H.at(bs + B);
      const push = (at, dur, p, tech) => { out.push({ start: bs + at, dur, pitch: p, tech: tech || {} }); prev = p; };
      if (pat === 'pedal') { push(0, B, M.nearest(lo + 5, [c.cell.pedalNote === '5' ? mod12(env.keyRoot + 7) : env.keyRoot], lo, hi)); continue; }
      if (pat === 'walking') {
        const beats = Math.round(B / beat);
        const target = rootNear(nextInf.bass, prev);
        for (let k = 0; k < beats; k++) {
          const at = k * beat, inf = env.H.at(bs + at), sc = M.localScale(c.scale, inf);
          let p;
          if (k === 0 || env.H.at(bs + at - EPS).name !== inf.name) p = rootNear(inf.bass);
          else if (k === beats - 1) p = target + (c.R.chance(0.6) ? (target > prev ? -1 : 1) : (c.R.chance(0.5) ? 7 - 12 : 0));
          else { const dir = Math.sign(target - prev) || (c.R.chance(0.5) ? 1 : -1); p = c.R.chance(0.6) ? M.step(prev, dir, sc) : M.nearest(prev + dir * 4, inf.core, lo, hi); }
          p = clamp(p, lo, hi);
          push(at, beat, p);
        }
        continue;
      }
      if (pat === 'syncopated' && Math.abs(B - 16) < EPS) {
        const r = rootNear(inf0.bass);
        push(0, 3, r); push(3, 3, r); push(6, 2, M.nearest(r + 7, [inf0.fifth ?? inf0.root], lo, hi));
        const inf2 = env.H.at(bs + 8), r2 = rootNear(inf2.bass, r);
        push(8, 3, r2); push(11, 3, r2 + 12 <= hi ? r2 + 12 : r2);
        push(14, 2, nextInf.name !== inf2.name ? rootNear(nextInf.bass, r2) : M.nearest(r2 + 7, [inf2.fifth ?? inf2.root], lo, hi));
        continue;
      }
      if (pat === 'driving' || pat === 'gallop' || pat === 'octaves') {
        const step = pat === 'gallop' ? null : (c.values.includes('s') && c.speed > 0.7 ? 1 : 2);
        const evs = pat === 'gallop' ? (() => { const o = []; for (let t = 0; t < B - EPS; t += beat) { o.push([t, beat / 2], [t + beat / 2, beat / 4], [t + beat * 3 / 4, beat / 4]); } return o; })()
          : (() => { const o = []; for (let t = 0; t < B - EPS; t += step) o.push([t, step]); return o; })();
        evs.forEach(([at, d], i) => {
          const inf = env.H.at(bs + at), r = rootNear(inf.bass, prev);
          let p = r;
          if (pat === 'octaves') p = i % 2 ? (r + 12 <= hi ? r + 12 : r) : r;
          if (pat === 'driving' && at >= B - 2 * (step || 2) - EPS && nextInf.name !== inf.name) p = at >= B - (step || 2) - EPS ? rootNear(nextInf.bass, r) + (c.R.chance(0.5) ? -1 : 1) : r + 7 <= hi ? r + 7 : r - 5;
          push(at, d, p, pat === 'driving' && c.fam === 'guitar' ? { pm: true } : {});
        });
        continue;
      }
      // roots / rootfifth / arpeggio on the bass rhythm
      let k = 0;
      motif.filter(e => !e.rest).forEach(e => {
        const inf = env.H.at(bs + e.at);
        const onBeat = Math.abs(e.at / beat - Math.round(e.at / beat)) < EPS;
        let p;
        if (pat === 'rootfifth') p = onBeat && Math.round(e.at / beat) % 2 === 1 ? M.nearest(prev, [inf.fifth ?? inf.root], lo, hi) : rootNear(inf.bass);
        else if (pat === 'arpeggio') { const seq = [inf.bass, inf.third ?? inf.root, inf.fifth ?? inf.root, inf.root]; p = M.nearest(k % 4 === 3 ? prev + 5 : prev + 2, [seq[k % 4]], lo, hi); if (k % 4 === 0) p = rootNear(inf.bass); }
        else p = rootNear(inf.bass);
        // an approach note into the next chord
        if (e.at + e.dur >= B - EPS && e.dur <= beat && nextInf.name !== inf.name && c.R.chance(0.5)) { const t = rootNear(nextInf.bass, p); p = t + (t > p ? -1 : 1); }
        push(e.at, e.dur, p); k++;
      });
    }
    return M.velocities(env, out, c.vel, 0.1);
  };

  /* ========================================================= OSTINATO / RIFF == */
  ROLES.ostinato = function (c) {
    const env = c.env, B = c.B, out = [];
    const P = RH.prepare(c.values);
    const motif = RH.span(env, { P, values: c.values, speed: c.speed, complexity: c.complexity * 0.5, feel: c.feel }, M.rng(env.seed, c.key + '|ostinato'));
    const shapes = [[0, 2, 1, 2], [0, 1, 2, 1], [0, 2, 3, 2], [2, 1, 0, 1], [0, 0, 2, 1], [0, 3, 2, 1]];
    const shape = M.rng(env.seed, c.key + '|ost-shape').pick(shapes);
    for (let b = 0; b < c.sec.length; b++) {
      const bs = (c.sec.start + b) * B;
      motif.filter(e => !e.rest).forEach((e, i) => {
        const inf = env.H.at(bs + e.at), L = ladder(inf, c.lo, c.hi, false);
        const base = Math.max(0, L.findIndex(p => p >= center(c) - 5));
        const p = L[Math.min(L.length - 1, base + shape[i % shape.length])];
        out.push({ start: bs + e.at, dur: e.dur, tup: e.tup, pitch: p, tech: {} });
      });
    }
    if (!c.techs.has('legato') && ['bowed', 'winds', 'brass', 'pad'].includes(c.fam)) out.forEach(n => { if (n.dur <= c.beat) n.tech.stacc = true; });
    return M.velocities(env, out, c.vel, 0.2);
  };

  /**
   * A RIFF: a memorable 1–2 bar figure in the style's scale (pentatonic / blues for rock),
   * repeated through the section. It moves with the chords (parallel, like rock riffs) or
   * stays on the key (a pedal riff).
   */
  ROLES.riff = function (c) {
    const env = c.env, B = c.B, out = [];
    const R = M.rng(env.seed, c.key + '|riff|' + c.sec.type);
    const bl = M.bluesy(env);
    const scName = bl ? (env.mode === 'minor' || R.chance(0.6) ? 'Blues' : 'Major Blues') : (env.mode === 'minor' ? 'Natural Minor' : 'Major');
    const scaleIv = c.heroRun ? c.heroRun.map(pc => mod12(pc - env.keyRoot)) : (M.SCALES[scName] || M.SCALES.Major);
    if (!(c.cell.values && c.cell.values.length)) c.values = c.speed > 0.6 ? ['e', 's'] : ['q', 'e', 's'];
    const P = RH.prepare(c.values);
    const spec = { P, values: c.values, speed: Math.max(0.5, c.speed), complexity: c.complexity, feel: c.feel === 'auto' ? 'syncopated' : c.feel };
    const two = c.speed < 0.55 && c.sec.length >= 2;
    const bars = [RH.span(env, spec, R)];
    if (two) bars.push(RH.vary(env, spec, R, bars[0], 0.6));
    // scale-degree contour: starts on the root, walks the scale, returns to the root on strong beats, ends on a hook note
    const degs = [];
    let d = 0;
    bars.forEach((bar, bi) => bar.forEach((e, i) => {
      if (e.rest) { degs.push(null); return; }
      const strong = M.metric(env, e.at) >= 0.6;
      if (i === 0 && bi === 0) d = 0;
      else if (strong && R.chance(0.55)) d = 0;
      else d = clamp(d + R.weighted([[1, 3], [-1, 2], [2, 1.2], [-2, 0.8], [3, 0.4]]), -2, scaleIv.length + 1);
      if (bi === bars.length - 1 && i === bar.length - 1 && R.chance(0.6)) d = R.pick([scaleIv.length - 1, Math.min(3, scaleIv.length - 1)]);
      degs.push(d);
    }));
    // rock / blues riffs move in parallel with the chord roots; other styles move inside the key (diatonic)
    const degPitch = (root, dg, at) => {
      if (!bl && c.cell.riffFollow !== 'key') return M.step(root, dg, M.localScale(c.scale, env.H.at(at)));
      const n = scaleIv.length, oct = Math.floor(dg / n), idx = ((dg % n) + n) % n;
      return root + scaleIv[idx] + 12 * oct;
    };
    for (let b = 0; b < c.sec.length; b++) {
      const bs = (c.sec.start + b) * B, bar = bars[b % bars.length];
      const inf = env.H.at(bs);
      const rootPc = c.cell.riffFollow === 'key' ? env.keyRoot : inf.root;
      const root = M.nearest(c.lo + 2, [rootPc], c.lo, c.lo + 11);
      let j = bars.slice(0, b % bars.length).reduce((a, x) => a + x.length, 0);
      bar.forEach(e => {
        const dg = degs[j++];
        if (dg === null || e.rest) return;
        let p = degPitch(root, dg, bs + e.at);
        while (p > c.hi) p -= 12; while (p < c.lo) p += 12;
        const tech = {};
        if (dg === 0 && e.dur <= 2 && c.fam === 'guitar' && !c.techs.has('legato')) tech.pm = true;
        out.push({ start: bs + e.at, dur: e.dur, tup: e.tup, pitch: p, tech, riffRoot: dg === 0 });
      });
    }
    // power riffs: a fifth above the accented roots (guitar / keys)
    if (c.techs.has('doubleStops') || (c.fam === 'guitar' && bl && c.R.chance(0.5))) out.slice().forEach(n => { if (n.riffRoot && n.dur >= 2 && !n.tech.pm) out.push({ start: n.start, dur: n.dur, pitch: n.pitch + 7, tech: {}, tup: n.tup }); });
    return M.velocities(env, out, c.vel + 4, 0.2);
  };

  /* ---- pedal / drone ---- */
  ROLES.pedal = function (c) {
    const env = c.env, B = c.B, out = [];
    const pc = c.cell.pedalNote === '5' ? mod12(env.keyRoot + 7) : env.keyRoot;
    const p = M.nearest(c.fam === 'pad' || c.fam === 'voice' ? (c.lo + c.hi) / 2 - 5 : c.lo + 5, [pc], c.lo, c.hi);
    for (let b = 0; b < c.sec.length; b++) {
      out.push({ start: (c.sec.start + b) * B, dur: B, pitch: p, tech: c.fam === 'timpani' ? { trem: true } : {}, tie: b > 0 });
      if (c.fam === 'pad' || c.fam === 'bowed') out.push({ start: (c.sec.start + b) * B, dur: B, pitch: p + 7 <= c.hi ? p + 7 : p - 5, tech: {}, tie: b > 0 });
    }
    return M.velocities(env, out, c.vel, 0);
  };

  /* ============================================== PERCUSSION (notes) == *
   * Timpani (tonic / dominant) and the orchestral percussion pack (keys: bass drum 36,
   * snare 38, snare roll 40, gong 43, crash 49, suspended cymbal 51, swell 52, triangle 81).  */
  const OP = { bassDrum: 36, snare: 38, snareRoll: 40, gong: 43, crash: 49, susCymbal: 51, swell: 52, triangle: 81 };
  ROLES.perc = function (c) {
    const env = c.env, B = c.B, beat = c.beat, out = [], energy = env.climate ? env.climate.perc ?? 0.7 : 0.7;
    const timp = c.fam === 'timpani';
    let part = c.cell.perc && c.cell.perc !== 'auto' ? c.cell.perc : timp ? (energy > 0.8 ? 'ostinato' : c.sec.type === 'chorus' ? 'hits' : 'rolls') : (energy > 0.8 ? 'film' : 'cymbals');
    if (timp && ['march', 'cymbals', 'film', 'triangle'].includes(part)) part = part === 'march' ? 'ostinato' : 'hits';
    const tonic = M.nearest(45, [env.keyRoot], 38, 57), dom = M.nearest(tonic - 5, [mod12(env.keyRoot + 7)], 38, 57);
    const tim = t => { const inf = env.H.at(t); return mod12(inf.root - env.keyRoot) === 7 ? dom : tonic; };
    const n = c.sec.length;
    for (let b = 0; b < n; b++) {
      const bs = (c.sec.start + b) * B, lastBar = b === n - 1, phraseStart = b % 4 === 0;
      const add = (at, dur, p, v, tech) => out.push({ start: bs + at, dur, pitch: p, vel: Math.round(clamp(v, 20, 127)), tech: tech || {} });
      if (timp) {
        if (part === 'rolls') add(0, B, tim(bs), c.vel - 16 + (b / n) * 24, { trem: true });
        else if (part === 'hits') { add(0, beat, tim(bs), c.vel + (phraseStart ? 10 : 0)); if (b % 2 && Math.abs(B - 16) < EPS) add(8, beat, tim(bs + 8), c.vel - 8); }
        else if (part === 'ostinato') { for (let t = 0; t < B - EPS; t += beat / 2) add(t, beat / 2, (t / (beat / 2)) % 4 === 3 ? dom : tonic, c.vel - 6 + (t % beat ? -10 : 4)); }
        else if (part === 'build') add(0, B, tim(bs), 40 + (b / Math.max(1, n - 1)) * 70, { trem: true });
        if (lastBar && part !== 'build' && c.next && ['chorus', 'solo'].includes(c.next.type)) { out.pop(); add(0, B, tim(bs), c.vel, { trem: true }); }
        continue;
      }
      if (part === 'march') { for (let t = 0; t < B - EPS; t += beat / 2) add(t, beat / 2, OP.snare, c.vel - 10 + (t % beat ? -12 : 6)); add(0, beat, OP.bassDrum, c.vel); if (Math.abs(B - 16) < EPS) add(8, beat, OP.bassDrum, c.vel - 6); }
      else if (part === 'cymbals') { if (b === 0) add(0, B, OP.crash, c.vel + 4); if (lastBar) add(0, B, OP.swell, c.vel - 4); }
      else if (part === 'film') { if (phraseStart) { add(0, B, OP.bassDrum, c.vel + 12); if (b === 0) add(0, B, OP.gong, c.vel); } else if (b % 2 === 1) add(B - beat, beat, OP.bassDrum, c.vel - 6); }
      else if (part === 'triangle') add(0, beat, OP.triangle, c.vel - 20);
      else if (part === 'build') { add(0, B, OP.snareRoll, 40 + (b / Math.max(1, n - 1)) * 70); if (lastBar) add(B - beat, beat, OP.swell, c.vel); }
      else if (part === 'rolls') add(0, B, OP.snareRoll, c.vel - 20 + (b / n) * 30);
      else if (part === 'hits') add(0, beat, OP.bassDrum, c.vel + (phraseStart ? 10 : 0));
      else if (part === 'ostinato') { for (let t = 0; t < B - EPS; t += beat / 2) add(t, beat / 2, (t / (beat / 2)) % 4 === 0 ? OP.bassDrum : OP.snare, c.vel - 8 + (t % beat ? -10 : 0)); }
    }
    return out;
  };

  /* ============================================================ DRUM KIT == */
  const ROWS = () => SDAW.DRUM_ROWS.map(r => r.id);
  function emptyRows(L) { const o = {}; ROWS().forEach(r => { o[r] = new Array(L).fill(0); }); return o; }
  /** the drum rows of every bar of a section (what the track plays now) */
  M.drumBars = function (env, track, sec) {
    const s = SDAW.store, B = env.B, out = [];
    for (let b = 0; b < sec.length; b++) {
      const bs = (sec.start + b) * B, rows = emptyRows(B);
      track.clips.forEach(cl => {
        if (cl.kind !== 'pattern' || cl.start >= bs + B || cl.start + cl.len <= bs) return;
        const p = s.pattern(cl.patternId); if (!p || p.kind !== 'drums') return;
        for (let k = 0; k < B; k++) {
          const tick = bs + k; if (tick < cl.start || tick >= cl.start + cl.len) continue;
          const pos = ((tick - cl.start + (cl.offsetTicks || 0)) % p.length + p.length) % p.length;
          ROWS().forEach(r => { const v = p.drum.rows[r] && p.drum.rows[r][pos]; if (v > rows[r][k]) rows[r][k] = v; });
        }
      });
      out.push(rows);
    }
    return out;
  };
  /** a plain rock / pop beat (for an added kit or an empty section) */
  function basicBeat(B, beat) {
    const r = emptyRows(B);
    for (let t = 0; t < B; t += beat / 2) r.hhc[t] = t % beat ? 0.55 : 0.8;
    r.kick[0] = 1; if (B >= 16) { r.kick[8] = 0.9; r.kick[10] = 0.6; }
    for (let t = beat; t < B; t += beat * 2) r.snare[t] = 0.95;
    return r;
  }
  ROLES.groove = function (c) {
    const env = c.env, B = c.B, beat = c.beat, n = c.sec.length;
    const g = c.cell.groove || 'auto';
    let bars = M.drumBars(env, c.track, c.sec);
    if (!bars.some(r => Object.values(r).some(a => a.some(v => v > 0))) || g === 'four' || g === 'toms' || g === 'double' || g === 'half' || g === 'build') {
      if (g !== 'auto' && g !== 'sparse' && g !== 'full') bars = bars.map(() => basicBeat(B, beat));
      else if (!bars.some(r => Object.values(r).some(a => a.some(v => v > 0)))) bars = bars.map(() => basicBeat(B, beat));
    }
    const lvl = c.cell.dyn && c.cell.dyn !== 'auto' ? C.dynVel[c.cell.dyn] / 100 : 1;
    bars = bars.map((rows, b) => {
      const r = JSON.parse(JSON.stringify(rows));
      const clear = id => r[id].fill(0);
      const hats = Math.max(...r.hhc) > 0 ? 'hhc' : Math.max(...r.ride) > 0 ? 'ride' : 'hhc';
      switch (g) {
        case 'sparse':
          ['snare', 'hho', 'tom1', 'tom2', 'clap', 'crash'].forEach(clear);
          r.kick = r.kick.map((v, i) => (i % (beat * 2) === 0 ? Math.max(v, i === 0 ? 0.9 : 0) : 0));
          r[hats] = r[hats].map((v, i) => (i % beat === 0 ? 0.55 : 0));
          r.perc = r.perc.map((v, i) => (i === beat * 2 && B >= 16 ? 0.5 : 0));
          break;
        case 'half':
          clear('snare'); clear('clap'); r.snare[Math.min(B - 1, beat * 2)] = 1;
          r.kick = r.kick.map((v, i) => (i === 0 ? 1 : i === beat * 1.5 && B >= 16 ? 0.6 : 0));
          r[hats] = r[hats].map((v, i) => (i % (beat / 2) === 0 ? (i % beat ? 0.5 : 0.75) : 0));
          break;
        case 'double':
          clear('snare'); clear('kick');
          for (let t = 0; t < B; t += beat) { r.kick[t] = 0.95; if (t + beat / 2 < B) r.snare[t + beat / 2] = 0.9; }
          r[hats] = r[hats].map((v, i) => (i % (beat / 2) === 0 ? 0.7 : 0));
          break;
        case 'four':
          clear('kick'); for (let t = 0; t < B; t += beat) r.kick[t] = 1;
          clear('snare'); for (let t = beat; t < B; t += beat * 2) r.clap[t] = 0.9, r.snare[t] = 0.7;
          clear('hhc'); clear('hho'); for (let t = beat / 2; t < B; t += beat) r.hho[t] = 0.7;
          break;
        case 'toms':
          ['hhc', 'hho', 'snare', 'clap', 'ride'].forEach(clear);
          clear('kick'); clear('tom1'); clear('tom2');
          [0, 3, 6, 8, 11, 14].filter(t => t < B).forEach(t => { r.tom2[t] = t % 8 === 0 ? 1 : 0.75; });
          [4, 12].filter(t => t < B).forEach(t => { r.tom1[t] = 0.85; r.snare[t] = 0.6; });
          r.kick[0] = 1; if (B >= 16) r.kick[8] = 0.9;
          break;
        case 'build': {
          ['hhc', 'hho', 'ride', 'tom1', 'tom2', 'clap'].forEach(clear); clear('snare');
          const f = n > 1 ? b / (n - 1) : 1, step = f < 0.34 ? beat : f < 0.67 ? beat / 2 : 1;
          for (let t = 0; t < B; t += step) r.snare[t] = clamp(0.35 + 0.6 * (f + t / B / n), 0.2, 1);
          r.kick = r.kick.map((v, i) => (i % beat === 0 ? 0.85 : 0));
          break;
        }
        case 'full':
          for (let t = 1; t < B; t += 2) if (!r.snare[t] && c.R.chance(0.3)) r.snare[t] = 0.22;
          if (B >= 16 && !r.hho[B - 2]) r.hho[B - 2] = 0.6;
          break;
        case 'silent': Object.keys(r).forEach(clear); break;
        default: break;
      }
      return r;
    });
    // fills and crashes
    const fill = c.cell.fill || 'auto';
    const fillBar = b => fill === 'end' ? b === n - 1 : fill === 'every4' ? b % 4 === 3 : false;
    bars.forEach((r, b) => {
      if (g !== 'silent' && fillBar(b)) {
        const from = B - beat * 2;
        ['hhc', 'hho', 'ride'].forEach(id => { for (let t = from; t < B; t++) r[id][t] = 0; });
        for (let t = from; t < B; t++) {
          const k = t - from, row = k < beat * 0.5 ? 'snare' : k < beat ? 'tom1' : k < beat * 1.5 ? 'tom2' : 'snare';
          r[row][t] = clamp(0.55 + k / (beat * 2) * 0.45, 0, 1);
        }
      }
      if (b === 0) { if (c.cell.crash === 'yes' && g !== 'silent') r.crash[0] = 1; if (c.cell.crash === 'no') r.crash[0] = 0; }
      if (lvl !== 1) Object.keys(r).forEach(id => { r[id] = r[id].map(v => (v ? clamp(v * lvl, 0.05, 1) : 0)); });
    });
    return { rows: bars };
  };

  ROLES.rest = () => [];

  /* ========================================================== TECHNIQUES == *
   * Applied to the notes of a cell after they are composed. Each one decides WHERE it fits
   * (long notes, phrase ends, strong beats, fast steps…).                                    */
  const TECH = M.TECH = {};
  function phraseEnds(c, notes) {
    const set = new Set();
    notes.forEach((n, i) => { const nx = notes[i + 1]; if (!nx || nx.start - (n.start + n.dur) >= c.beat - EPS || n.arrival) set.add(n); });
    return set;
  }
  const melodic = notes => { const m = new Map(); notes.forEach(n => { const k = Math.round(n.start * 8); if (!m.has(k) || m.get(k).pitch < n.pitch) m.set(k, n); }); return [...m.values()].sort((a, b) => a.start - b.start); };
  /** split a note into representable pieces (keeps the notation clean) */
  function graceSplit(dur) {
    for (const d of [16, 8, 4, 2, 1]) if (Math.abs(dur - d) < EPS) return dur / 4;
    for (const d of [12, 6, 3, 1.5]) if (Math.abs(dur - d) < EPS) return dur / 3;
    return 0;
  }
  TECH.staccato = (c, notes) => { notes.forEach(n => { if (n.dur <= c.beat + EPS || c.role === 'ostinato' || c.role === 'chords') { n.tech.stacc = true; delete n.tech.bowSlur; } }); return notes; };
  TECH.accents = (c, notes) => { notes.forEach(n => { const m = M.metric(c.env, n.start); if (m >= 1 || (m < 0.6 && n.dur >= c.beat && !n.tup)) n.tech.accent = true; }); return notes; };
  TECH.sforzando = (c, notes) => {
    const firsts = new Set(); let last = -Infinity;
    notes.forEach(n => { if (n.start - last >= c.B * 2 - EPS || Math.abs(n.start % (c.B * 4)) < EPS) firsts.add(n.start); last = n.start; });
    notes.forEach(n => { if (firsts.has(n.start)) { n.tech.accent = true; n.vel = Math.min(127, (n.vel || 90) + 16); } });
    return notes;
  };
  TECH.vibrato = (c, notes) => { notes.forEach(n => { if (n.dur >= c.beat * 1.5 - EPS) n.tech.vib = true; }); return notes; };
  TECH.wideVib = (c, notes) => { notes.forEach(n => { if (n.dur >= c.beat * 1.5 - EPS) { n.tech.wvib = true; delete n.tech.vib; } }); return notes; };
  TECH.vibEnd = (c, notes) => { const e = phraseEnds(c, melodic(notes)); e.forEach(n => { if (n.dur >= c.beat / 2 - EPS) n.tech.vib = true; }); return notes; };
  TECH.tremolo = (c, notes) => { notes.forEach(n => { if (n.dur >= c.beat - EPS) n.tech.trem = true; }); return notes; };
  TECH.pizzicato = (c, notes) => { notes.forEach(n => { n.tech = Object.assign({}, n.tech, { pizz: true }); delete n.tech.bowSlur; delete n.tech.trem; }); return notes; };
  TECH.pedalRing = (c, notes) => { notes.forEach(n => { if (!n.tech.stacc) n.tech.ring = true; }); return notes; };
  TECH.rolled = (c, notes) => {
    const groups = new Map(); notes.forEach(n => { const k = Math.round(n.start * 8); (groups.get(k) || groups.set(k, []).get(k)).push(n); });
    groups.forEach(g => { if (g.length >= 2) g.forEach(n => { n.tech.strum = n.tech.strum || 'up'; }); });
    return notes;
  };
  TECH.legato = (c, notes) => {
    const line = melodic(notes);
    // connect the notes of a phrase (no tiny gaps), bowed strings get slurs, guitars hammer and pull
    line.forEach((n, i) => { const nx = line[i + 1]; if (nx && nx.start - (n.start + n.dur) > EPS && nx.start - (n.start + n.dur) < 1 + EPS && !n.tup) n.dur = nx.start - n.start; delete n.tech.stacc; });
    if (c.fam === 'bowed') {
      let run = [];
      const flush = () => { if (run.length >= 2) run.forEach((n, k) => { n.tech.bowSlur = k === 0 ? 'start' : k === run.length - 1 ? 'stop' : 'continue'; }); run = []; };
      line.forEach((n, i) => {
        const p = line[i - 1];
        const joined = p && Math.abs(p.start + p.dur - n.start) < EPS && Math.abs(p.pitch - n.pitch) <= 7 && p.pitch !== n.pitch && run.length < 6;
        if (!joined) flush();
        if (!n.tech.pizz && !n.tech.stacc) run.push(n);
      });
      flush();
    }
    if (c.fam === 'guitar' || c.fam === 'bass') TECH.hammer(c, notes, true);
    return notes;
  };
  TECH.hammer = (c, notes, soft) => {
    const line = melodic(notes);
    line.forEach((n, i) => {
      const p = line[i - 1]; if (!p) return;
      const d = n.pitch - p.pitch;
      if (p.dur <= 2 + EPS && Math.abs(p.start + p.dur - n.start) < EPS && Math.abs(d) >= 1 && Math.abs(d) <= 3 && c.R.chance(soft ? 0.35 : 0.6)) { if (d > 0) n.tech.h = true; else n.tech.p = true; }
    });
    return notes;
  };
  TECH.slides = (c, notes) => {
    const line = melodic(notes), ends = phraseEnds(c, line);
    line.forEach((n, i) => {
      const p = line[i - 1];
      if (!p || p.start + p.dur < n.start - c.beat) { if (c.R.chance(0.35)) n.tech.slide = 'inBelow'; return; }
      const d = Math.abs(n.pitch - p.pitch);
      if (d >= 3 && d <= 7 && c.R.chance(0.45)) n.tech.slide = c.R.chance(0.5) ? 'legato' : 'shift';
      if (ends.has(n) && n.dur <= c.beat && c.R.chance(0.25)) n.tech.slide = 'outDown';
    });
    return notes;
  };
  TECH.portamento = (c, notes) => {
    const line = melodic(notes);
    line.forEach((n, i) => { const p = line[i - 1]; if (p && Math.abs(p.start + p.dur - n.start) < EPS && Math.abs(n.pitch - p.pitch) >= 4 && Math.abs(n.pitch - p.pitch) <= 12 && c.R.chance(0.5)) n.tech.slide = 'legato'; });
    return notes;
  };
  TECH.scoops = (c, notes) => {
    const line = melodic(notes);
    line.forEach((n, i) => { const p = line[i - 1]; if ((!p || n.start - (p.start + p.dur) >= c.beat / 2) && c.R.chance(0.55) || (n.dur >= c.beat * 2 && c.R.chance(0.3))) n.tech.slide = 'inBelow'; });
    return notes;
  };
  TECH.falls = (c, notes) => { phraseEnds(c, melodic(notes)).forEach(n => { if (c.R.chance(0.6)) n.tech.slide = 'outDown'; }); return notes; };
  TECH.bends = (c, notes) => {
    const line = melodic(notes);
    line.forEach(n => {
      if (n.dur < c.beat - EPS || n.tech.slide || n.tup) return;
      const strong = M.metric(c.env, n.start) >= 0.6;
      if (!(strong || n.arrival || n.climax) || !c.R.chance(n.climax ? 0.9 : 0.45)) return;
      const sc = M.localScale(c.scale, c.env.H.at(n.start));
      const half = sc.includes(mod12(n.pitch - 1)) && !sc.includes(mod12(n.pitch - 2));
      const amt = half ? 1 : 2;
      if (n.pitch - amt < 52) return;
      n.pitch -= amt; n.tech.bend = amt; n.tech.bendType = c.role === 'solo' && c.R.chance(0.35) ? 'release' : 'up';
      delete n.tech.vib; n.tech.vib = n.dur >= c.beat * 2;
      if (!n.tech.vib) delete n.tech.vib;
    });
    return notes;
  };
  TECH.harmonics = (c, notes) => {
    const tun = CONFIG.guitar.tuning;
    melodic(notes).forEach(n => {
      if (n.dur < c.beat * 2 - EPS || !c.R.chance(0.5)) return;
      if (c.fam !== 'guitar' && c.fam !== 'bass') return;
      const inf = c.env.H.at(n.start);
      for (const [fret, add] of [[12, 12], [7, 19], [5, 24]]) {
        const s = [5, 4, 3, 2, 1, 0].find(st => tun[st] !== undefined && inf.pcs.includes(mod12(tun[st] + add)) && Math.abs(tun[st] + add - n.pitch) <= 12);
        if (s !== undefined) { n.pitch = tun[s] + add; n.string = s; n.fret = fret; n.tech = { harm: true }; return; }
      }
    });
    return notes;
  };
  TECH.artHarm = (c, notes) => { melodic(notes).forEach(n => { if (n.dur >= c.beat * 2 - EPS && c.R.chance(0.4)) n.tech.aharm = true; }); return notes; };
  TECH.pinch = (c, notes) => { melodic(notes).forEach(n => { if (n.dur >= c.beat - EPS && (n.tech.accent || n.arrival || n.climax || M.metric(c.env, n.start) >= 1) && c.R.chance(0.5)) n.tech.pinch = true; }); return notes; };
  TECH.tapping = (c, notes) => {
    const fast = notes.filter(n => n.dur <= 1 + EPS);
    const byBeat = new Map(); fast.forEach(n => { const k = Math.floor(n.start / c.beat); if (!byBeat.has(k) || byBeat.get(k).pitch < n.pitch) byBeat.set(k, n); });
    byBeat.forEach(n => { n.tech.tap = true; });
    return notes;
  };
  TECH.palmMute = (c, notes) => { notes.forEach(n => { if (n.dur <= 2 + EPS && n.pitch <= 62 && !n.tech.accent) n.tech.pm = true; }); return notes; };
  TECH.deadNotes = (c, notes) => {
    const out = notes.slice(), line = melodic(notes);
    line.forEach((n, i) => {
      const nx = line[i + 1], gapStart = n.start + n.dur, gapEnd = nx ? nx.start : gapStart;
      for (let t = Math.ceil(gapStart); t < gapEnd - EPS; t += 1) if (c.R.chance(0.4)) out.push({ start: t, dur: 1, pitch: n.pitch, vel: 50, tech: { mute: true } });
    });
    return out;
  };
  TECH.ghost = (c, notes) => {
    const out = notes.slice(), line = melodic(notes);
    line.forEach((n, i) => {
      const nx = line[i + 1]; if (!nx) return;
      const t = n.start + n.dur;
      if (nx.start - t >= 1 - EPS && Math.abs(t - Math.round(t)) < EPS && c.R.chance(0.45)) out.push({ start: t, dur: 1, pitch: n.pitch, vel: 40, tech: { ghost: true } });
    });
    return out;
  };
  TECH.octaves = (c, notes) => {
    const add = [];
    melodic(notes).forEach(n => { const up = c.fam === 'bass' ? n.pitch + 12 : n.pitch + 12 <= c.hi + 12 ? n.pitch + 12 : n.pitch - 12; add.push(Object.assign({}, n, { pitch: c.role === 'bass' && c.fam !== 'bass' ? n.pitch - 12 : up, tech: Object.assign({}, n.tech), vel: (n.vel || 80) - 6 })); });
    return notes.concat(add.filter(n => n.pitch >= 21 && n.pitch <= 108));
  };
  TECH.doubleStops = (c, notes) => {
    const add = [];
    melodic(notes).forEach(n => {
      if (n.dur < c.beat / 2 - EPS || !c.R.chance(0.6)) return;
      const sc = M.localScale(c.scale, c.env.H.at(n.start));
      const p = M.step(n.pitch, c.R.chance(0.6) ? -2 : -5, sc);
      add.push(Object.assign({}, n, { pitch: p, tech: {}, vel: (n.vel || 80) - 8 }));
    });
    return notes.concat(add);
  };
  TECH.graces = (c, notes) => {
    const out = [];
    notes.forEach(n => {
      const g = graceSplit(n.dur);
      if (!g || n.tup || n.dur < c.beat - EPS || !(M.metric(c.env, n.start) >= 0.6) || !c.R.chance(0.4)) { out.push(n); return; }
      const sc = M.localScale(c.scale, c.env.H.at(n.start));
      out.push(Object.assign({}, n, { dur: g, pitch: M.step(n.pitch, c.R.chance(0.6) ? 1 : -1, sc), tech: {}, vel: (n.vel || 80) - 10 }));
      out.push(Object.assign({}, n, { start: n.start + g, dur: n.dur - g }));
    });
    return out;
  };
  TECH.turns = (c, notes) => {
    const out = [];
    notes.forEach(n => {
      if (n.tup || n.dur < c.beat - EPS || !c.R.chance(0.35)) { out.push(n); return; }
      const sc = M.localScale(c.scale, c.env.H.at(n.start)), up = M.step(n.pitch, 1, sc), dn = M.step(n.pitch, -1, sc);
      const d = n.dur;
      if ([2, 4, 8, 16].some(x => Math.abs(x - d) < EPS) && c.R.chance(0.5)) {
        const m = d / 8;                                                      // mordent: main – upper – main
        out.push(Object.assign({}, n, { dur: m }), Object.assign({}, n, { start: n.start + m, dur: m, pitch: up, tech: {} }), Object.assign({}, n, { start: n.start + 2 * m, dur: d - 2 * m, tech: Object.assign({}, n.tech) }));
      } else {
        const t = c.beat / 4, head = d - c.beat;                               // turn at the end: upper – main – lower – main
        if (head > EPS) out.push(Object.assign({}, n, { dur: head }));
        [up, n.pitch, dn, n.pitch].forEach((p, k) => out.push(Object.assign({}, n, { start: n.start + Math.max(0, head) + k * t, dur: t, pitch: p, tech: {} })));
      }
    });
    return out;
  };
  TECH.trills = (c, notes) => {
    const out = [];
    const fast = c.env.tempo > 110 ? 1 : 0.5;
    notes.forEach(n => {
      if (n.tup || n.dur < c.beat - EPS || !(n.arrival || n.dur >= c.beat * 2 || c.R.chance(0.3))) { out.push(n); return; }
      const sc = M.localScale(c.scale, c.env.H.at(n.start)), up = M.step(n.pitch, 1, sc);
      const cnt = Math.round(n.dur / fast);
      for (let k = 0; k < cnt; k++) out.push(Object.assign({}, n, { start: n.start + k * fast, dur: fast, pitch: k % 2 ? up : n.pitch, tech: k ? {} : Object.assign({}, n.tech), vel: (n.vel || 80) - (k ? 8 : 0) }));
    });
    return out;
  };
  TECH.runs = (c, notes) => {
    const line = melodic(notes), drop = new Set(), add = [];
    line.forEach((n, i) => {
      const nx = line[i + 1];
      if (!nx || n.tup || n.dur < c.beat - EPS || Math.abs(nx.pitch - n.pitch) < 5 || Math.abs(n.start + n.dur - nx.start) > EPS || !c.R.chance(0.6)) return;
      // the 2nd half of the note becomes a scale run toward the next note
      const half = n.dur >= c.beat * 2 ? c.beat : n.dur / 2, step = half >= c.beat ? 0.5 : 0.5;
      const sc = M.localScale(c.scale, c.env.H.at(n.start + n.dur - half)), dir = Math.sign(nx.pitch - n.pitch);
      n.dur -= half;
      let p = n.pitch;
      for (let t = 0; t < half - EPS; t += step) { p = M.step(p, dir, sc); add.push({ start: n.start + n.dur + t, dur: step, pitch: p, vel: (n.vel || 80) - 6, tech: {} }); }
    });
    return notes.filter(n => !drop.has(n)).concat(add);
  };
  TECH.glissando = (c, notes) => {
    const line = melodic(notes), add = [];
    line.forEach((n, i) => {
      const p = line[i - 1];
      if (!p || Math.abs(p.start + p.dur - n.start) > EPS || n.pitch - p.pitch < 7 || p.dur < 1 - EPS || !c.R.chance(0.7)) return;
      const len = p.dur >= 8 ? 4 : p.dur >= 4 ? 2 : p.dur >= 2 ? 1 : 0.5;
      p.dur -= len;
      const sc = M.localScale(c.scale, c.env.H.at(n.start));
      const cnt = Math.max(4, Math.round(len / 0.25)), stepT = len / cnt;
      let q = n.pitch;
      const seq = []; for (let k = 0; k < cnt; k++) { q = M.step(q, -1, sc); seq.unshift(q); }
      seq.forEach((x, k) => add.push({ start: p.start + p.dur + k * stepT, dur: stepT, pitch: x, vel: (n.vel || 80) - 12, tech: c.fam === 'harp' ? { harpRun: true } : {} }));
    });
    return notes.concat(add);
  };
  TECH.sweep = (c, notes) => {
    const line = melodic(notes), add = [];
    line.forEach((n, i) => {
      const p = line[i - 1];
      if (!p || p.dur < c.beat - EPS || Math.abs(p.start + p.dur - n.start) > EPS || !(n.arrival || n.climax || c.R.chance(0.3))) return;
      p.dur -= c.beat;
      const inf = c.env.H.at(n.start), L = ladder(inf, n.pitch - 14, n.pitch - 1, false).slice(-5);
      L.forEach((x, k) => add.push({ start: p.start + p.dur + k * (c.beat / L.length), dur: c.beat / L.length, pitch: x, vel: (n.vel || 80) - 8, tech: {} }));
    });
    return notes.concat(add);
  };
  TECH.melisma = (c, notes) => {
    const out = [], ends = phraseEnds(c, melodic(notes));
    notes.forEach(n => {
      if (!ends.has(n) || n.dur < c.beat - EPS || n.tup || !c.R.chance(0.6)) { out.push(n); return; }
      const sc = M.localScale(c.scale, c.env.H.at(n.start)), long = n.dur >= c.beat * 2;
      const seq = long ? [2, 1, 0, -1] : [1, 0], t = long ? 1 : c.beat / 4;
      seq.forEach((s, k) => out.push(Object.assign({}, n, { start: n.start + k * t, dur: t, pitch: M.step(n.pitch, s, sc), tech: {}, vel: (n.vel || 80) - 6 })));
      out.push(Object.assign({}, n, { start: n.start + seq.length * t, dur: n.dur - seq.length * t, tech: Object.assign({}, n.tech, { vib: true }) }));
    });
    return out;
  };
  TECH.belt = (c, notes) => { const hiZone = c.hi - (c.hi - c.lo) / 3; notes.forEach(n => { if (n.pitch >= hiZone) { n.vel = Math.min(127, (n.vel || 90) + 12); if (n.dur >= c.beat) n.tech.vib = true; } }); return notes; };
  TECH.falsetto = (c, notes) => { notes.forEach(n => { if (n.pitch >= c.hi - 5) n.vel = Math.max(30, (n.vel || 90) - 10); }); return notes; };
  TECH.swells = (c, notes) => {
    const line = melodic(notes); let ph = [];
    const flush = () => { const L = ph.length; ph.forEach((n, k) => { const x = L > 1 ? k / (L - 1) : 0.5; n.vel = Math.round(clamp((n.vel || 80) + (Math.sin(Math.PI * x) - 0.4) * 18, 25, 124)); }); if (L > 1) { ph[0].tech.hair = '<'; ph[Math.floor(L / 2)].tech.hair = '>'; } ph = []; };
    line.forEach((n, i) => { const p = line[i - 1]; if (p && n.start - (p.start + p.dur) >= c.beat - EPS) flush(); ph.push(n); });
    flush();
    return notes;
  };
  TECH.fanfare = (c, notes) => {
    const out = [];
    let lastEnd = -Infinity;
    notes.forEach(n => {
      const phraseStart = n.start - lastEnd >= c.beat - EPS;
      lastEnd = n.start + n.dur;
      if (!phraseStart || n.dur < c.beat * 2 - EPS || n.tup || !c.R.chance(0.7) || c.env.compound) { out.push(n); return; }
      const t = c.beat / 3;
      [0, 1, 2].forEach(k => out.push(Object.assign({}, n, { start: n.start + k * t, dur: t, tup: 3, tech: { stacc: true, accent: k === 0 }, vel: (n.vel || 90) + (k ? -6 : 4) })));
      out.push(Object.assign({}, n, { start: n.start + c.beat, dur: n.dur - c.beat, tech: Object.assign({}, n.tech, { accent: true }) }));
    });
    return out;
  };
  TECH.doubleTongue = (c, notes) => {
    const out = [];
    notes.forEach(n => {
      if (n.tup || !(Math.abs(n.dur - 2) < EPS || Math.abs(n.dur - 4) < EPS) || !c.R.chance(0.5)) { out.push(n); return; }
      const cnt = n.dur, t = 1;
      for (let k = 0; k < cnt; k++) out.push(Object.assign({}, n, { start: n.start + k * t, dur: t, tech: { stacc: true }, vel: (n.vel || 80) - (k % 2 ? 8 : 0) }));
    });
    return out;
  };
  // handled while composing (kept here so every technique id is known)
  TECH.sequences = (c, n) => n; TECH.chromatic = (c, n) => n; TECH.appoggiatura = (c, n) => n; TECH.arpFig = (c, n) => n;
  // the order techniques are applied in (structure first, articulation last)
  const TECH_ORDER = ['trills', 'turns', 'graces', 'runs', 'glissando', 'sweep', 'melisma', 'fanfare', 'doubleTongue', 'doubleStops', 'octaves',
    'legato', 'staccato', 'accents', 'sforzando', 'pizzicato', 'tremolo', 'bends', 'slides', 'hammer', 'portamento', 'scoops', 'falls',
    'harmonics', 'artHarm', 'pinch', 'tapping', 'palmMute', 'deadNotes', 'ghost', 'vibrato', 'wideVib', 'vibEnd', 'belt', 'falsetto', 'swells', 'rolled', 'pedalRing'];
  /** default techniques when a solo / role has none chosen (they keep the instrument idiomatic) */
  function defaultTechs(c) {
    const t = new Set();
    if (c.role === 'solo') {
      if (c.fam === 'guitar') { ['bends', 'vibEnd', 'hammer', 'slides'].forEach(x => t.add(x)); if (c.hero && c.hero.vib === 'wvib') t.add('wideVib'); }
      else if (['bowed', 'winds'].includes(c.fam)) ['runs', 'vibEnd', 'trills'].forEach(x => t.add(x));
      else if (c.fam === 'piano') ['runs'].forEach(x => t.add(x));
      else if (c.fam === 'brass') ['vibEnd', 'falls'].forEach(x => t.add(x));
    } else if (['lead', 'secondary', 'counter', 'answer'].includes(c.role)) {
      if (c.fam === 'guitar' && c.hero) { if (c.hero.bend >= 0.4) t.add('bends'); if (c.hero.slide >= 0.35) t.add('slides'); if (c.hero.legato >= 0.4) t.add('hammer'); t.add(c.hero.vib === 'wvib' ? 'wideVib' : 'vibEnd'); }
      else if (['voice', 'bowed', 'winds', 'brass'].includes(c.fam)) t.add('vibEnd');
      if (c.fam === 'bowed') t.add('legato');
    } else if (c.role === 'arpeggio' && ['guitar', 'harp', 'piano'].includes(c.fam)) t.add('pedalRing');
    return t;
  }
  M.applyTechniques = function (c, notes) {
    let techs = new Set(c.techs);
    if (!techs.size && !(c.cell.tech && c.cell.tech.length)) techs = defaultTechs(c);
    notes.forEach(n => { n.tech = n.tech || {}; });
    TECH_ORDER.forEach(id => { if (techs.has(id) && TECH[id]) notes = TECH[id](c, notes) || notes; });
    // the cell's dynamic shape over the section
    const shape = c.cell.shape;
    if (shape && shape !== 'auto' && shape !== 'steady') {
      const t0 = t0Of(c), len = t1Of(c) - t0;
      notes.forEach(n => {
        const x = (n.start - t0) / len;
        const f = shape === 'cresc' ? 0.72 + 0.4 * x : shape === 'dim' ? 1.12 - 0.42 * x : 0.78 + 0.34 * Math.sin(Math.PI * x);
        n.vel = Math.round(clamp((n.vel || c.vel) * f, 20, 127));
      });
    }
    return notes;
  };

  /* ============================================================= WRITING == */
  /** remove the patterns that no clip uses any more (only those the Maestro replaced) */
  function prune(song, ids) {
    const used = new Set(); song.tracks.forEach(t => t.clips.forEach(cl => used.add(cl.patternId)));
    song.patterns = song.patterns.filter(p => !ids.has(p.id) || used.has(p.id));
  }
  /** write absolute notes into a section of a track (old clips of the section are replaced) */
  M.writeSection = function (env, track, sec, notes, label) {
    const s = SDAW.store, song = env.song, B = env.B;
    const t0 = sec.start * B, t1 = (sec.start + sec.length) * B;
    const removed = new Set(track.clips.filter(cl => cl.start < t1 && cl.start + cl.len > t0).map(cl => cl.patternId));
    s.carve(track, t0, t1 - t0);
    const pieces = [];
    notes.filter(n => n.pitch !== null && n.pitch !== undefined && n.start >= t0 - EPS && n.start < t1 - EPS && n.dur > EPS).forEach(n => {
      let st = n.start, rem = Math.min(n.dur, t1 - n.start), first = true;
      while (rem > EPS) {
        const barEnd = (Math.floor(st / B + EPS) + 1) * B, d = Math.min(rem, barEnd - st);
        const tech = first ? Object.assign({}, n.tech || {}) : (n.tech && n.tech.trem ? { trem: true } : {});
        const piece = { start: st, dur: d, pitch: Math.round(clamp(n.pitch, 0, 127)), vel: Math.round(clamp(n.vel || 80, 1, 127)), tech };
        if (n.tup && first) piece.tup = 3;
        if (!first || n.tie) piece.tie = true;
        if (n.string !== undefined && first) { piece.string = n.string; piece.fret = n.fret; }
        if (n.voice !== undefined) piece.voice = n.voice;
        pieces.push(piece);
        st += d; rem -= d; first = false;
      }
    });
    const cache = new Map(), color = (SDAW.autogen.CONFIG.sectionColors || {})[sec.type] || null;
    for (let b = 0; b < sec.length; b++) {
      const bs = t0 + b * B;
      const bn = pieces.filter(p => p.start >= bs - EPS && p.start < bs + B - EPS).map(p => Object.assign({}, p, { start: Math.round((p.start - bs) * 1e6) / 1e6 }));
      if (!bn.length) continue;
      // two notes of the same pitch at the same time: keep the longer one
      const seen = new Map();
      bn.forEach(n => { const k = Math.round(n.start * 8) + ':' + n.pitch; if (!seen.has(k) || seen.get(k).dur < n.dur) seen.set(k, n); });
      const list = [...seen.values()].sort((a, b2) => a.start - b2.start || a.pitch - b2.pitch);
      if (track.type === 'guitar' || track.type === 'bass') SDAW.fixStrings(list, track.type);
      const content = JSON.stringify(list.map(n => [n.start, n.dur, n.pitch, n.vel, n.string, n.fret, n.tech, n.tup, n.tie]));
      let p = cache.get(content);
      if (!p) {
        p = SDAW.makePattern('notes', (label || '🎛') + ' ' + sec.name + (sec.occ > 1 ? ' ' + sec.occ : '') + ' · b' + (b + 1), B, color);
        p.notes = list.map(n => Object.assign({ id: SDAW.uid('n') }, n));
        song.patterns.push(p);
        cache.set(content, p);
      }
      track.clips.push({ id: SDAW.uid('clp'), kind: 'pattern', patternId: p.id, start: bs, len: B });
    }
    track.clips.sort((a, b) => a.start - b.start);
    prune(song, removed);
    M.forget(env, track);
  };
  /** write drum rows (one object of rows per bar) into a section of a kit track */
  M.writeDrums = function (env, track, sec, bars, label) {
    const s = SDAW.store, song = env.song, B = env.B;
    const t0 = sec.start * B, t1 = (sec.start + sec.length) * B;
    const removed = new Set(track.clips.filter(cl => cl.start < t1 && cl.start + cl.len > t0).map(cl => cl.patternId));
    s.carve(track, t0, t1 - t0);
    const cache = new Map(), color = (SDAW.autogen.CONFIG.sectionColors || {})[sec.type] || null;
    bars.forEach((rows, b) => {
      if (!Object.values(rows).some(a => a.some(v => v > 0))) return;
      const content = JSON.stringify(rows);
      let p = cache.get(content);
      if (!p) {
        p = SDAW.makePattern('drums', (label || '🎛') + ' ' + sec.name + ' · b' + (b + 1), B, color);
        SDAW.DRUM_ROWS.forEach(r => { p.drum.rows[r.id] = (rows[r.id] || new Array(B).fill(0)).slice(0, B); });
        song.patterns.push(p); cache.set(content, p);
      }
      track.clips.push({ id: SDAW.uid('clp'), kind: 'pattern', patternId: p.id, start: t0 + b * B, len: B });
    });
    track.clips.sort((a, b) => a.start - b.start);
    prune(song, removed);
  };

  /**
   * Realize ONE cell (Maestro roles) and write it. Returns true when the section was written.
   * A cell on Auto with techniques / dynamics / register re-writes the style's own notes with them.
   */
  M.realizeCell = function (env, track, sec, cell) {
    const fam = M.familyOf(track);
    // a role the instrument cannot play (a saved setting after the instrument changed): leave the part as it is
    if (cell.role !== 'auto' && cell.role !== 'style' && !(C.families[fam] || C.families.piano).roles.includes(cell.role)) return false;
    if (cell.role === 'rest') { if (fam === 'drums') M.writeDrums(env, track, sec, []); else M.writeSection(env, track, sec, []); return true; }
    if (fam === 'drums' || (track.type === 'drums')) {
      if(cell.role==='heartbeat'){
        const rows=Array.from({length:sec.length},(_,b)=>{
          const r=basicBeat(env.B,env.beat),v=(C.dynVel[cell.dyn]||76)/95;
          for(const lane of Object.values(r))lane.fill(0);
          r.kick[0]=.64*v;r.snare[Math.floor(env.B/2)]=.43*v;
          for(let i=0;i<env.B;i+=Math.max(1,Math.floor(env.B/4)))r.hhc[i]=(.24+.08*b/sec.length)*v;
          if(b===sec.length-1){r.tom1[env.B-3]=.36*v;r.tom2[env.B-1]=.48*v}
          return r;
        });
        M.writeDrums(env,track,sec,rows,'Soft pulse');return true;
      }
      if (cell.role !== 'groove' && cell.role !== 'auto') return false;
      const c = makeCtx(env, track, sec, Object.assign({}, cell, { role: 'groove' }));
      M.writeDrums(env, track, sec, ROLES.groove(c).rows);
      return true;
    }
    let notes;
    let c;
    if (cell.role === 'auto') {
      // keep the style's notes; add techniques, dynamics and the register
      c = makeCtx(env, track, sec, Object.assign({}, cell, { role: 'lead' }));
      c.role = 'auto';
      const t0 = sec.start * env.B, t1 = (sec.start + sec.length) * env.B;
      notes = M.notesOf(env, track).filter(n => n.start >= t0 - EPS && n.start < t1 - EPS).map(n => Object.assign({}, n, { tech: Object.assign({}, n.tech) }));
      const sh = { low: -12, top: 12 }[cell.register] || 0;
      if (sh) notes.forEach(n => { n.pitch += sh; delete n.string; delete n.fret; });
      if (cell.dyn && cell.dyn !== 'auto') { const mean = notes.reduce((a, n) => a + (n.vel || 80), 0) / Math.max(1, notes.length); const target = C.dynVel[cell.dyn]; notes.forEach(n => { n.vel = Math.round(clamp((n.vel || 80) - mean + target, 15, 127)); }); }
      c.techs = new Set(cell.tech || []);
      c.cell = Object.assign({}, cell, { tech: cell.tech && cell.tech.length ? cell.tech : ['__none'] });
    } else {
      const role = cell.role === 'chords' && cell.chord === 'riff' ? 'riff' : cell.role;
      if (!ROLES[role]) return false;
      c = makeCtx(env, track, sec, Object.assign({}, cell, { role }));
      notes = ROLES[role](c) || [];
    }
    notes = M.applyTechniques(c, notes);
    M.writeSection(env, track, sec, notes);
    return true;
  };
})(window.SDAW);
