/* =============================================================================
 *  FX-UNIFY.JS — 0.1.91 · the same pedals, amps, cabinets and presets everywhere
 *  -----------------------------------------------------------------------------
 *  Roberto (29-dic-2026): "several places create and change effects; they should be the
 *  same everywhere, with the pedals of FX Studio as the reference; add what is missing in
 *  each part, never fewer. Also the cabinets." · "some cabinets sound very quiet" ·
 *  "my presets must keep showing where I saved them, after closing the program".
 *
 *  1. ONE PRESET STORE (SDAW.fxPresets) — the presets you save in FX Studio, the Inspector
 *     or the Library are the same list (browser storage 'scoredaw.fxUserPresets', kept when
 *     the program closes). Every place shows them.
 *  2. THE GUITAR RIG GETS EVERY PEDAL OF FX STUDIO. Its own effects stay exactly as they
 *     were (the songs of the generator use them) and these are ADDED to its lists:
 *       · Pedal before the amp: the wahs, compressors, overdrives and distortions
 *       · Modulation: CE-2, Small Clone, Dimension, Purple Phaser, Jet Flanger, Tube
 *         Tremolo, Rotary Vibe, Stereo Flanger, Auto-Wah, Airwindows Tremolo
 *       · Delay: Digital (DD-3), Analog (DM-2), Tape Echo (Space Echo), Ping-Pong
 *       · Reverb: Spring, Room, Concert Hall and Plate of FX Studio
 *       · Amp: Clean Twin, Chime 30, British Crunch, Hi-Gain Rectifier, Jazz Chorus
 *     They play through the SAME stages as FX Studio (fx-studio.js), inserted at the right
 *     place of the rig: pedals before its amp, modulation after its EQ, delay and reverb in
 *     parallel. FX Studio got the rig's own amps, chorus, delay and rooms (fx-studio.js),
 *     so both lists are the same.
 *  3. CABINETS LEVELLED. How loud a cabinet sounds depends on how bright it is and on the
 *     amp: with distortion the Celestion IR played 6 dB over the Mesa / Eminence IRs and the
 *     filter cabinets / DI 10 dB over them. Now every cabinet you choose plays AS LOUD AS THE
 *     TRACK'S OWN CABINET (its factory sound or the preset of the generator), measured live
 *     with the auto-level of FX Studio. The own cabinet plays untouched, so the guitars of
 *     generated songs sound exactly as before. The FX Studio amps in the rig are levelled the
 *     same way, to the rig amp they are based on (they played up to 15 dB quieter).
 *  The FX Studio amp pedal can use every cabinet of the Guitar Rig (fx-studio.js).
 *
 *  Load order: after fx-studio.js (it uses its stages and its level matcher).
 * ============================================================================= */
(function (SDAW) {
  'use strict';

  /* ================================================================== CONFIG == */
  const CONFIG_UNI = {
    lsPresets: 'scoredaw.fxUserPresets',                 // the store FX Studio used since 0.1.83
    rigModRate: [0.1, 5],                                // Guitar Rig "Chorus rate" knob (Hz)
    // FX Studio amps inside the Guitar Rig play as loud as the rig's own amp they are based on
    // (measured live). This is a fine trim after that level, in dB (0 = exactly as loud).
    rigAmpTrimDb: { twin: 0, ac30: 0, plexi: 0, rect: 0, jc120: 0 },
    // the knobs of a Guitar Rig pedal (Drive / Tone / Level) → the FX Studio pedal
    wahRange: 0.75, wahReso: 0.55
  };
  SDAW.CONFIG_UNI = CONFIG_UNI;

  /* ============================================================ 1. PRESETS == */
  const store = SDAW.fxPresets = {
    /** your presets: [{ name, fx }] */
    list() { try { const l = JSON.parse(localStorage.getItem(CONFIG_UNI.lsPresets) || '[]'); return Array.isArray(l) ? l.filter(p => p && p.name && p.fx) : []; } catch (e) { return []; } },
    save(name, fx) {
      name = String(name || '').trim(); if (!name) return false;
      const list = store.list().filter(p => p.name !== name);
      list.push({ name, fx: JSON.parse(JSON.stringify(fx)), saved: new Date().toISOString() });
      try { localStorage.setItem(CONFIG_UNI.lsPresets, JSON.stringify(list)); } catch (e) { return false; }
      SDAW.bus && SDAW.bus.emit('fxPresets'); return true;
    },
    remove(name) {
      try { localStorage.setItem(CONFIG_UNI.lsPresets, JSON.stringify(store.list().filter(p => p.name !== name))); } catch (e) { /* */ }
      SDAW.bus && SDAW.bus.emit('fxPresets');
    },
    /** the whole board of a preset onto a track (one undo step); pedals the preset does not have are switched off */
    apply(t, p) {
      if (!t || !p) return;
      SDAW.store.mutate('Preset ' + p.name, () => {
        t.fx = SDAW.normalizePedals(t.fx);
        Object.keys(t.fx).forEach(k => {
          if (p.fx[k]) Object.assign(t.fx[k], JSON.parse(JSON.stringify(p.fx[k])));
          else t.fx[k].on = false;
        });
      });
    },
    /** does the board of a track match a preset of yours? */
    matches(t, p) { return !!t && !!p && Object.keys(t.fx || {}).every(k => (p.fx[k] ? JSON.stringify(p.fx[k]) === JSON.stringify(t.fx[k]) : !t.fx[k].on)); },
    /** ask a name and save the board of a track */
    saveFrom(t) {
      if (!t) return;
      const ask = SDAW.ask || ((q, d, cb) => { const v = window.prompt(q, d); if (v) cb(v); });
      ask('Name of your preset', 'My sound', name => {
        if (store.save(name, SDAW.normalizePedals(t.fx))) SDAW.toast('💾 Preset "' + String(name).trim() + '" saved — it shows in FX Studio, the Inspector and the Library');
        else SDAW.toast('⚠ Could not save the preset');
      });
    }
  };

  /* ===================================================== 2. THE GUITAR RIG == */
  const GL = window.GL, FX = SDAW.fxStudio;
  if (!GL || !GL.Engine || !FX) return;
  const PM = SDAW.PEDAL_MODELS;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const tempo = () => (SDAW.store && SDAW.store.song && SDAW.store.song.tempo) || 120;

  // ---- catalog: what the rig did not have (its own entries keep their names and sound)
  GL.FX_DELAYS = {}; GL.FX_REVERBS = {};
  const word = { wah: 'Wah', comp: 'Compressor', drive: 'Overdrive', dist: 'Distortion' };
  ['wah', 'comp', 'drive', 'dist'].forEach(type => (PM[type] || []).forEach(m => {
    if (m.aw || m.nam) return;                                   // Airwindows Drive / Density and NAM pedal: the rig has them
    GL.PEDALS[word[type] + ' · ' + m.name] = { studio: { type, model: m.id }, comp: () => 0 };
  }));
  const RIG_MODS = { 'aw-chorus': 1, 'aw-ensemble': 1, 'aw-flanger': 1, 'aw-vibrato': 1, 'rig-chorus': 1 };   // already in the rig
  (PM.chorus || []).forEach(m => { if (!RIG_MODS[m.id]) GL.MODS[m.name] = { studio: { type: 'chorus', model: m.id }, makeup: 0 }; });
  (PM.delay || []).forEach(m => { if (m.id !== 'aw-tape' && m.id !== 'rig-digital') GL.FX_DELAYS[m.name] = m.id; });
  (PM.reverb || []).forEach(m => { if (['spring', 'room', 'hall', 'plate'].includes(m.id)) GL.FX_REVERBS[m.name + ' · FX Studio'] = m.id; });
  const AMP_BASE = { twin: 'Clean (Twin)', ac30: 'Tweed (Bluesy)', plexi: 'British Crunch', rect: 'Hi-Gain', jc120: 'Jazz (JC)' };
  (PM.amp || []).forEach(m => { if (AMP_BASE[m.id]) GL.AMPS['FX · ' + m.name] = Object.assign({}, GL.AMPS[AMP_BASE[m.id]], { studio: { model: m.id, base: AMP_BASE[m.id] } }); });
  // the option lists the Guitar Rig window shows
  const P = id => (GL.PARAMS || []).find(p => p.id === id);
  const addOpts = (id, names) => { const p = P(id); if (p) p.options = p.options.concat(names.filter(n => !p.options.includes(n))); };
  addOpts('pedalType', Object.keys(GL.PEDALS));
  addOpts('chorusType', Object.keys(GL.MODS));
  addOpts('delayType', Object.keys(GL.FX_DELAYS));
  addOpts('reverbType', Object.keys(GL.FX_REVERBS));
  { const p = P('ampModel'); if (p) p.options = Object.keys(GL.NAM_MODELS).concat(Object.keys(GL.AMPS).filter(k => !GL.AMPS[k].nam)); }
  { const p = P('pedalType'); if (p) p.label = 'Pedal (before the amp)'; }

  // ---- the stages of FX Studio inside a rig engine
  const E = GL.Engine.prototype;
  /** put (or take out) an FX Studio stage between two nodes of a rig engine */
  function useStage(eng, name, type, from, to, state, info, bpm) {
    const slots = eng.fxSlots || (eng.fxSlots = {});
    let sl = slots[name];
    if (!state || !type || eng.disposed) {
      if (sl && sl.on) { try { sl.from.disconnect(sl.st.in); } catch (e) { /* */ } sl.on = false; }
      return null;
    }
    if (!sl || sl.type !== type || sl.to !== to) {
      if (sl) { if (sl.on) try { sl.from.disconnect(sl.st.in); } catch (e) { /* */ } try { sl.st.out.disconnect(); } catch (e) { /* */ } if (sl.st.dispose) sl.st.dispose(); }
      const st = SDAW.makePedalStage(eng.ctx, type);
      st.out.connect(to);
      sl = slots[name] = { type, st, on: false, from, to };
      eng.pending = (eng.pending || []).concat(SDAW.pedalsReady(eng.ctx).catch(() => {}));
    }
    if (sl.on && sl.from !== from) { try { sl.from.disconnect(sl.st.in); } catch (e) { /* */ } sl.on = false; }
    sl.from = from;
    FX.current = Object.assign({ studio: true, voicing: false, trackId: 'rig' }, info || {});
    try { sl.st.update(state, bpm || tempo()); } finally { FX.current = null; }
    if (!sl.on && !eng.asleep) { from.connect(sl.st.in); sl.on = true; }
    return sl.st;
  }
  const fac = { wah: 0.6, comp: 0.6, drive: 0.6, dist: 0.5 };
  const lvl = (type, dB) => clamp(fac[type] + (dB || 0) / 30, 0.01, 1);

  // pedal before the amp
  const origPedal = E.applyPedal;
  E.applyPedal = function (type, s, set) {
    const T = GL.TYPES[type], PD = T && T.cat === 'electric' ? GL.PEDALS[s.pedalType] : null, n = this.n;
    if (!(PD && PD.studio)) { useStage(this, 'pedal', null, n.pedSend); return origPedal.call(this, type, s, set); }
    origPedal.call(this, type, Object.assign({}, s, { pedalType: 'Off' }), set);       // the rig's own pedal rests
    const k = PD.studio.type, g = s.pedalGain, tn = s.pedalTone;
    const state = k === 'wah' ? { on: true, model: PD.studio.model, range: CONFIG_UNI.wahRange, rate: tn, reso: CONFIG_UNI.wahReso, sens: g, level: lvl(k, s.pedalLevel) }
      : k === 'comp' ? { on: true, model: PD.studio.model, amount: g, level: lvl(k, s.pedalLevel) }
      : { on: true, model: PD.studio.model, amount: g, tone: tn, level: lvl(k, s.pedalLevel) };
    useStage(this, 'pedal', k, n.pedSend, n.pedTone, state, { voicing: false });
    set(n.pedSend.gain, 1); set(n.pedDry.gain, 0); set(n.pedTone.frequency, 20000); set(n.pedOut.gain, 1);
  };

  // the rig "Chorus rate" (Hz) → the 0…1 Rate knob of an FX Studio modulation model
  function rateKnob(m, hz) {
    const C = FX.CIRCUIT && FX.CIRCUIT.chorus && FX.CIRCUIT.chorus[m.id];
    const logInv = (a, b) => clamp(Math.log(hz / a) / Math.log(b / a), 0, 1);
    if (C) return clamp((hz - C.rate[0]) / (C.rate[1] - C.rate[0]), 0, 1);
    if (m.id === 'st-flanger') return logInv(0.05, 2.5);
    if (m.id === 'st-vibe') return logInv(0.6, 9);
    if (m.id === 'st-phaser') return logInv(0.08, 6);
    if (m.id === 'st-tremolo') return logInv(1, 12);
    if (m.rate) return clamp((hz - m.rate[0]) / (m.rate[1] - m.rate[0]), 0, 1);
    return clamp((hz - CONFIG_UNI.rigModRate[0]) / (CONFIG_UNI.rigModRate[1] - CONFIG_UNI.rigModRate[0]), 0, 1);
  }
  const G = (eng, v) => { const g = eng.ctx.createGain(); g.gain.value = v; return g; };

  // modulation (series), delay and reverb (parallel, wet only)
  const origAw = E.applyAirwindows;
  E.applyAirwindows = function (type, s, set, MOD, tape, galactic) {
    origAw.apply(this, arguments);
    const n = this.n;
    if (MOD && MOD.studio && s.chorusMix > 0.001) {
      const m = SDAW.pedalModel('chorus', MOD.studio.model);
      useStage(this, 'mod', 'chorus', n.modSend, n.modRet, { on: true, model: m.id, rate: rateKnob(m, s.chorusRate), depth: s.chorusDepth, mix: s.chorusMix }, {});
      set(n.modSend.gain, 1); set(n.modDry.gain, 0); set(n.modRet.gain, 1);
    } else useStage(this, 'mod', null, n.modSend);
    // delay: the repeats come back at the delay time of the rig (1 beat at the tempo 60000 / ms)
    const dl = GL.FX_DELAYS[s.delayType];
    if (dl && s.delayMix > 0.001) {
      if (!n.fxDlSend) { n.fxDlSend = G(this, 0); n.post.connect(n.fxDlSend); n.fxDlInv = G(this, 0); n.fxDlSend.connect(n.fxDlInv); n.fxDlInv.connect(n.sum); }
      const bpm = 60000 / clamp(s.delayTime || 380, 40, 3900);
      useStage(this, 'delay', 'delay', n.fxDlSend, n.sum, { on: true, model: dl, time: 3, feedback: s.delayFeedback, mix: s.delayMix }, { wetOnly: true }, bpm);
      set(n.dlSend.gain, 0); set(n.fxDlSend.gain, 1);
      // the Ping-Pong is a plugin with its own dry signal: it is taken away here (−1 × the same input)
      set(n.fxDlInv.gain, SDAW.pedalModel('delay', dl).buffa ? -1 : 0);
    } else if (n.fxDlSend) { useStage(this, 'delay', null, n.fxDlSend); set(n.fxDlSend.gain, 0); set(n.fxDlInv.gain, 0); }
    const rv = GL.FX_REVERBS[s.reverbType];
    if (rv && s.reverbMix > 0.001) {
      if (!n.fxRvSend) { n.fxRvSend = G(this, 0); n.post.connect(n.fxRvSend); }
      useStage(this, 'reverb', 'reverb', n.fxRvSend, n.sum, { on: true, model: rv, mix: s.reverbMix, tone: 0.6 }, { wetOnly: true });
      set(n.rvSend.gain, 0); set(n.fxRvSend.gain, 1);
    } else if (n.fxRvSend) { useStage(this, 'reverb', null, n.fxRvSend); set(n.fxRvSend.gain, 0); }
  };

  // amp + the cabinet level
  const origRoute = E.routeAmpCab;
  E.routeAmpCab = function (set, s, namFile, irFile, CM) {
    origRoute.apply(this, arguments);
    this.lastRoute = arguments;
    const n = this.n, A = GL.AMPS[s.ampModel];
    if (A && A.studio && this.lastType && GL.TYPES[this.lastType] && GL.TYPES[this.lastType].cat === 'electric') {
      const id = A.studio.model;
      if (!n.ampFx) n.ampFx = G(this, 1);                 // the FX Studio amp plays into this, then the amp level
      useStage(this, 'amp', 'amp', n.ampCore, n.ampFx, { on: true, model: id, gain: s.gain / 10, bass: s.bass / 10, mid: s.mid / 10, treble: s.treble / 10, presence: s.presence / 10, level: 0.6, cab: 'auto' }, { noCab: true });
      set(n.namIn.gain, 0);
      levelAmp(this, true, CONFIG_UNI.rigAmpTrimDb[id] || 0);
    } else { useStage(this, 'amp', null, n.ampCore); levelAmp(this, false, 0); }
    levelCab(this, s);
  };

  /* ============================================ 2b. THE FX AMP LEVEL == *
   * The amps of the rig are levelled by their own output stage, made for their own circuit; an
   * FX Studio amp put in their place played up to 15 dB quieter (measured: British Crunch on the
   * clean Funk Strat, gain 6). So the rig's own amp it is based on keeps running hidden, never
   * heard, and the FX Studio amp is kept as loud as it, with the same level matcher as the cabinets:
   *     ampCore ─ FX Studio amp stage ─ ampFx ─► matcher (input 0) ─ trim ─► ampLevel ─► cabinet
   *     ampCore ─ ampA … pres (the rig's own amp, hidden) ──► matcher (input 1, reference)
   * With a rig amp or a NAM capture nothing of this is used (the graph stays as before).
   * ---------------------------------------------------------------------- */
  const dBg = d => Math.pow(10, d / 20);
  function levelAmp(eng, want, trimDb) {
    const n = eng.n;
    if (!want && !n.ampLv) return;                       // never used on this track: nothing to undo
    const L = n.ampLv || (n.ampLv = { mode: 'rig', trim: G(eng, 1) });
    let mode = 'rig';
    if (want) {
      const p = FX.ensure(eng.ctx);
      if (p.ok) mode = 'match';
      else {
        mode = 'direct';                                  // until the level matcher is loaded (or no AudioWorklet)
        if (!L.waiting && !L.gaveUp) {
          L.waiting = true;
          eng.pending = (eng.pending || []).concat(p.then(ok => {
            L.waiting = false; if (!ok) { L.gaveUp = true; return; }
            if (!eng.disposed && eng.lastRoute) eng.routeAmpCab.apply(eng, eng.lastRoute);
          }));
        }
      }
    }
    L.trim.gain.value = dBg(trimDb || 0);
    if (mode === L.mode) return;
    // undo the old wiring
    if (L.mode === 'rig') { try { n.pres.disconnect(n.ampLevel); } catch (e) { /* */ } }
    if (L.mode === 'direct') { try { n.ampFx.disconnect(n.ampLevel); } catch (e) { /* */ } }
    if (L.mode === 'match') {
      try { n.ampFx.disconnect(L.node); } catch (e) { /* */ }
      try { n.pres.disconnect(L.node); } catch (e) { /* */ }
      try { L.node.disconnect(); } catch (e) { /* */ }
      try { L.node.port.postMessage({ reset: true }); } catch (e) { /* */ }
    }
    // the new wiring
    if (mode === 'rig') n.pres.connect(n.ampLevel);
    else if (mode === 'direct') n.ampFx.connect(n.ampLevel);
    else {
      if (!L.node) {
        L.node = new AudioWorkletNode(eng.ctx, 'sdaw-fx-match', {
          numberOfInputs: 2, numberOfOutputs: 1, outputChannelCount: [2], channelCount: 2, channelCountMode: 'explicit',
          processorOptions: Object.assign({ g: 1 }, FX.CONFIG.match)
        });
        L.node.connect(L.trim); L.trim.connect(n.ampLevel);
      } else L.node.connect(L.trim);
      n.ampFx.connect(L.node, 0, 0); n.pres.connect(L.node, 0, 1);
    }
    L.mode = mode;
  }

  /* ============================================== 3. THE CABINET LEVEL == *
   * Measured (0.1.91): on a CLEAN guitar every cabinet is within 0.5 dB, except the filter cabinets and
   * the DI (+3 dB). With DISTORTION the brightness of each cabinet decides: Celestion IR −11 LUFS, Mesa
   * and Eminence IR −17, filter cabinets / DI −7. No fixed trim can fit both, so the level is measured
   * live: a hidden copy of the track's OWN cabinet (the one of its factory sound or of the generator's
   * preset) tells how loud the guitar should be, and the cabinet you chose is kept at that level.
   * The own cabinet itself plays untouched (the songs of the generator sound exactly as before).
   * ---------------------------------------------------------------------- */
  if (SDAW.guitarRig && SDAW.guitarRig.settings) {
    const origSettings = SDAW.guitarRig.settings;
    SDAW.guitarRig.settings = function (t, model) {
      const st = origSettings.apply(this, arguments);
      try {
        const m = model || SDAW.guitarRig.model(t), SG = SDAW.songgen, pre = t && t.rigFx && SG && SG.RIG_FX && SG.RIG_FX[t.rigFx];
        const f = GL.factory(m);
        st._cabRef = (pre && pre.cab) || f.cab;           // the cabinet of the track's own sound
        st._micRef = f.cabMic || 'On-axis';
      } catch (e) { /* not a guitar of the rig */ }
      return st;
    };
  }
  /** the hidden copy of a cabinet (only measured, never heard): an IR or a filter cabinet */
  function refPath(eng, L, ref, micName) {
    const c = eng.ctx, C = GL.CABS[ref];
    if (L.refIn) { try { eng.n.ampLevel.disconnect(L.refIn); } catch (e) { /* */ } try { L.refOut.disconnect(); } catch (e) { /* */ } }
    L.refIn = c.createGain();
    if (C.ir) {
      const conv = c.createConvolver();                    // normalize = true, like the cabinet of the rig
      const job = GL.loadIRBuffer(c, GL.userKey(C.ir)).then(buf => { conv.buffer = buf; });
      eng.pending = (eng.pending || []).concat(job.catch(() => {}));
      L.refIn.connect(conv); L.refOut = conv;
    } else {
      const CM = GL.CAB_MICS[micName] || GL.CAB_MICS['On-axis'], di = ref === 'None (DI)';
      const B = (type, f, q, g) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; if (g !== undefined) b.gain.value = g; return b; };
      const list = [B('highpass', C.hp, 0.7), B('lowpass', di ? 20000 : Math.min(20000, C.lp * CM.lpMul), 0.7), B('peaking', C.p1[0], C.p1[1], C.p1[2]), B('peaking', C.p2[0], C.p2[1], C.p2[2]), B('peaking', CM.f, CM.q, di ? 0 : CM.db)];
      L.refIn.connect(list[0]); for (let i = 0; i < list.length - 1; i++) list[i].connect(list[i + 1]); L.refOut = list[list.length - 1];
    }
    eng.n.ampLevel.connect(L.refIn); L.refOut.connect(L.node, 0, 1);
    L.refCab = ref;
  }
  function levelCab(eng, s) {
    const n = eng.n, ref = s._cabRef && GL.CABS[s._cabRef] ? s._cabRef : null;
    const want = !!ref && s.cab !== ref;
    if (!want && !n.cabLv) return;                       // the track's own cabinet: the graph stays exactly as before
    if (!n.cabLv) {
      // one sum of both cabinet paths (filter / IR) before the output, so the level can act on it
      n.cabSum = G(eng, 1);
      try { n.cabMic.disconnect(n.elOut); } catch (e) { /* */ }
      try { n.cabIRout.disconnect(n.elOut); } catch (e) { /* */ }
      n.cabMic.connect(n.cabSum); n.cabIRout.connect(n.cabSum); n.cabSum.connect(n.elOut);
      n.cabLv = { on: false };
    }
    const L = n.cabLv;
    const p = FX.ensure(eng.ctx);
    if (want && !p.ok) {                                  // the level matcher is not loaded yet: it switches on when it is
      if (!L.waiting && !L.gaveUp) {
        L.waiting = true;
        eng.pending = (eng.pending || []).concat(p.then(ok => {
          L.waiting = false; if (!ok) { L.gaveUp = true; return; }      // no AudioWorklet in this browser: no level
          if (!eng.disposed && eng.lastRoute) eng.routeAmpCab.apply(eng, eng.lastRoute);
        }));
      }
      return;
    }
    if (want && !L.node) {
      L.node = new AudioWorkletNode(eng.ctx, 'sdaw-fx-match', {
        numberOfInputs: 2, numberOfOutputs: 1, outputChannelCount: [2], channelCount: 2, channelCountMode: 'explicit',
        processorOptions: Object.assign({ g: 1 }, FX.CONFIG.match)
      });
    }
    if (want && L.refCab !== ref) refPath(eng, L, ref, s._micRef);
    if (want && !L.on) {
      try { n.cabSum.disconnect(n.elOut); } catch (e) { /* */ }
      n.cabSum.connect(L.node, 0, 0); L.node.connect(n.elOut); L.on = true;
    } else if (!want && L.on) {
      try { n.cabSum.disconnect(L.node); } catch (e) { /* */ }
      try { L.node.disconnect(); } catch (e) { /* */ }
      n.cabSum.connect(n.elOut); L.on = false;
      try { L.node.port.postMessage({ reset: true }); } catch (e) { /* */ }
    }
  }

  // ---- sleep / wake / dispose also for the FX Studio stages
  const origSleep = E.sleep, origWake = E.wake, origDispose = E.dispose;
  E.sleep = function () {
    const was = this.asleep; origSleep.apply(this, arguments);
    if (was || !this.fxSlots) return;
    Object.keys(this.fxSlots).forEach(k => { const sl = this.fxSlots[k]; if (sl.on) { try { sl.from.disconnect(sl.st.in); } catch (e) { /* */ } sl.on = false; sl.wake = true; } });
  };
  E.wake = function () {
    const was = this.asleep; origWake.apply(this, arguments);
    if (!was || !this.fxSlots) return;
    Object.keys(this.fxSlots).forEach(k => { const sl = this.fxSlots[k]; if (sl.wake) { sl.wake = false; sl.from.connect(sl.st.in); sl.on = true; } });
  };
  E.dispose = function () {
    if (this.fxSlots) Object.keys(this.fxSlots).forEach(k => { const sl = this.fxSlots[k]; try { if (sl.on) sl.from.disconnect(sl.st.in); sl.st.out.disconnect(); } catch (e) { /* */ } if (sl.st.dispose) sl.st.dispose(); });
    this.fxSlots = {};
    [this.n && this.n.cabLv, this.n && this.n.ampLv].forEach(L => { if (L && L.node) { try { L.node.port.postMessage({ reset: true }); L.node.disconnect(); } catch (e) { /* */ } } });
    return origDispose.apply(this, arguments);
  };
})(window.SDAW);
