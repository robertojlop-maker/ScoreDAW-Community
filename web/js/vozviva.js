/* =====================================================================
 *  ScoreDAW — vozviva.js : Voz Viva real singers (OPTIONAL instruments)
 *  ---------------------------------------------------------------------
 *  Voz Viva is a separate singing engine (developed with Codex). It turns
 *  a vocal line into audio built from real recorded singers (VocalSet,
 *  CC BY 4.0): breaths, legato, portamento, vibrato and a small room.
 *
 *  ScoreDAW uses an UNCHANGED copy of the engine and its voice bank:
 *
 *      tools/voz-viva/src/engine.mjs, project.mjs, dsp.mjs,
 *                         pronunciation.mjs, render-worker.mjs
 *      tools/voz-viva/assets/voices/   (index.json, pronunciacion-es.json, audio/)
 *      tools/voz-viva/VOZVIVA-SHA256.txt   checksums of the copied files
 *
 *  This file is only the bridge. It never edits the engine files.
 *
 *  WHAT IT ADDS
 *    • Library → Synths → "Voz Viva — Real Singers (optional)": 4 female
 *      and 4 male voices. Drag one onto the Arrange (new track) or onto a
 *      track (replace its sound), or double-click it.
 *    • Track type 'vocal', engine 'vozviva'. The full-song generator offers these voices explicitly.
 *      Existing projects keep their own sounds; English lyrics add Kokoro diction.
 *    • Inspector → Sound Slot: voice, vowel, technique and room for the
 *      selected Voz Viva track.
 *
 *  OPENED FROM THE DISK (file:///…/index.html)
 *    The browser blocks module workers there, so the phrases used to be
 *    sung on the main thread (the whole program froze for seconds). Now a
 *    classic background worker is built from build/voz-viva-engine.js +
 *    neural-runtime/ort.wasm.min.source.js; the page reads each voice pack
 *    (script packs) and hands it to the worker. If that worker cannot be
 *    made, the old main-thread path is used.
 *
 *  HOW A TRACK IS SUNG
 *    The engine sings whole PHRASES, not single notes (a phrase needs to
 *    know the next note for legato, breaths and portamento). So:
 *      1. plan    — the notes of the track (from the playback index, with
 *                   ties, swing and dynamics) are cut into phrases at rests
 *                   ≥ phraseGapSec and at repeat / ending jumps; a phrase
 *                   longer than maxPhraseSec is cut again at its best rest.
 *      2. render  — each phrase becomes a Voz Viva project (tempo 60, so
 *                   1 engine beat = 1 second) and is rendered by the
 *                   engine's own Web Worker (render-worker.mjs) into a
 *                   stereo AudioBuffer. Renders are cached by content: a
 *                   phrase is rendered again only when its notes change.
 *      3. play    — the transport calls onTick() for every tick it
 *                   schedules; a phrase starts `lead` seconds before its
 *                   first note (the engine puts a breath there). The phrase
 *                   under the playhead that is not singing yet (seek, loop,
 *                   a voice dropped or edited while the song plays, a
 *                   render that finished late) starts at once from that
 *                   point; a phrase that was edited stops its old take.
 *    ▶ waits until the phrases are ready (same "Loading the real
 *    instruments…" wait as the Guitar / Piano / Wind Rigs); exports render
 *    every phrase first (prepareOffline).
 *
 *  PUBLIC API (SDAW.vozViva)
 *    onTick(tick, at, td)          transport hook (audio.js)
 *    whenReady(track)              promise while the track's phrases render, or null
 *    prepareOffline(ctx, onProg)   exports: render everything first
 *    stopAll()                     transport stopped
 *    playNote(track, pitch, time, dur, opts, dest)   one note (clicks, previews)
 *    previewItem(inst) / previewTrack(track)          short sung phrase
 *    inspectorRows(track)          controls for the Inspector
 *    status(track)                 { total, ready, pending, failed }
 * ===================================================================== */
(function (SDAW) {
  'use strict';

  /* ================================================================ CONFIG == */
  const CONFIG_VV = {
    base: 'tools/voz-viva/',               // Voz Viva engine + VocalSet and English diction banks
    workerFile: 'src/render-worker.mjs?v=20261212-thread1',   // the engine's own render worker (ES module worker)
    engineFile: 'src/engine.mjs?v=20261212-thread1',          // used on the main thread if module workers fail
    // renders running at the same time. 'auto' = one per 4 processor threads, at most maxWorkers
    // (measured on a 32-thread PC: 1 worker ≈ 6.8 s per 8.8 s phrase, 4 workers ≈ 3× faster, 8 ≈ 5.7×).
    // Each worker keeps its own copy of the singing model (~300 MB), so less memory = fewer workers.
    workers: 'auto',
    maxWorkers: 6,
    idleWorkerSec: 90,                     // workers with nothing to sing for this long are closed (their memory is freed)
    // file:// pages: background workers built from the classic engine bundle (the page loads the voice
    // packs for them). They keep the screen responsive. Each one loads the ~100 MB singing model once.
    diskWorkers: 'auto',                   // same rule, at most 4 (on file:// the page reads the voice packs for each worker)
    ortSourcePack: 'neural-runtime/ort.wasm.min.source.js?v=5cb7741463a7',   // the ONNX runtime as text, for that worker
    bankErrorRe: /Could not load|has no data|outside the voice bank|Invalid voice resource/,   // missing voice files: not the worker's fault
    renderTimeoutSec: 120,
    playWaitSec: 4,                        // ▶ waits only for the phrases of the first seconds of song (the rest is sung as it gets ready)                  // a render that takes longer is retried (then rendered on the main thread)
    errorToastEverySec: 30,                // at most one error message on screen in this time

    // timing of the engine (src/engine.mjs: time = 0.17 s + beat · 60 / tempo)
    lead: 0.17,                            // seconds in a rendered phrase before its first note
    engineTempo: 60,                       // 1 engine beat = 1 second (the engine allows 55–190)

    // phrases
    phraseGapSec: 0.9,                     // a rest at least this long starts a new phrase
    maxPhraseSec: 12,                      // longer phrases are cut at their best rest (engine limit: 48 s);
                                           // short phrases are ready sooner and start sooner after an edit
    maxPhraseNotes: 64,                    // engine limit: 96 notes
    minNoteSec: 0.125,                     // engine limits of a note length (beats = seconds)
    maxNoteSec: 12,
    staccato: 0.45,                        // same shortening as the other engines

    // sound
    level: 1.0,                            // gain from the engine output into the track chain
    // Stretching a recording also slows its pitch fluctuations. Keep only
    // a little of that movement and add a small, faster vibrato instead.
    voiceControls: { vibrato: 0, naturalPitch: 4, drift: 1 },
    vibrato: { depth: 4, rate: 6.5, minNoteSec: 1.2, tailSec: 0.7, phraseRestSec: 0.3 },
    fadeSec: 0.03,                         // fade when a phrase is cut (stop, loop, jump)
    trackSendRev: 0.08,                    // new Voz Viva tracks: the engine already has its own room

    // memory: rendered phrases kept (seconds of stereo audio; 60 s ≈ 21 MB)
    cacheMaxSec: 600,

    // previews (Library click, Inspector ▶ Listen, note clicks)
    previewNoteSec: [0.3, 3],
    previewPhrase: [[0, 0.5], [2, 0.5], [4, 0.5], [5, 0.5], [7, 1.6], [4, 0.5], [2, 0.5], [0, 2.2]],

    // Library group (Library → Synths)
    library: { group: 'Voz Viva — Real Singers (optional)', icon: '🎤' },
    trackColor: '#ff8a3d',
    trackIcon: '🎤',
    source: 'Voz Viva · VocalSet recordings (CC BY 4.0)',

    // the eight singers of the Voz Viva bank (assets/voices/index.json); range = comfortable MIDI notes
    voices: [
      { id: 'f01', name: 'Luz',    role: 'Soprano',       mode: 'female', range: [60, 78] },
      { id: 'f02', name: 'Clara',  role: 'Soprano',       mode: 'female', range: [61, 78] },
      { id: 'f05', name: 'Iris',   role: 'Mezzo-soprano', mode: 'female', range: [60, 75] },
      { id: 'f08', name: 'Alba',   role: 'Mezzo-soprano', mode: 'female', range: [59, 78] },
      { id: 'm01', name: 'Bruno',  role: 'Baritone',      mode: 'male',   range: [47, 62] },
      { id: 'm02', name: 'Elías',  role: 'Tenor',         mode: 'male',   range: [48, 67] },
      { id: 'm08', name: 'Damián', role: 'Bass',          mode: 'male',   range: [47, 73] },
      { id: 'm11', name: 'Mateo',  role: 'Tenor',         mode: 'male',   range: [47, 69] }
    ],
    // techniques of the engine (src/project.mjs TECHNIQUES), English names for the UI
    techniques: [
      ['straight', 'Straight tone'], ['vibrato', 'Natural vibrato'], ['breathy', 'Breathy'],
      ['pp', 'Pianissimo'], ['forte', 'Forte'], ['belt', 'Belting'], ['messa', 'Messa di voce'],
      ['slow_piano', 'Soft legato'], ['slow_forte', 'Strong legato'], ['fast_piano', 'Agile soft'],
      ['fast_forte', 'Agile strong'], ['trill', 'Melodic trill'], ['trillo', 'Glottal trillo'],
      ['lip_trill', 'Lip trill'], ['inhaled', 'Inhaled'], ['vocal_fry', 'Vocal fry']
    ],
    vowels: [['a', 'Aah'], ['e', 'Eh'], ['i', 'Ee'], ['o', 'Oh'], ['u', 'Ooh'], ['mix', 'Mixed (aah · oh · eh)']],
    mixVowels: ['a', 'o', 'e'],
    defaults: { technique: 'straight', vowel: 'a', room: true, expression: 100 },
    // ScoreDAW note techniques → engine technique of that note (else the track technique)
    noteTech: { vib: 'vibrato', trill: 'trill' }
  };
  SDAW.CONFIG_VV = CONFIG_VV;

  const VV = SDAW.vozViva = {};
  const A = () => SDAW.audio;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const VOICE = Object.fromEntries(CONFIG_VV.voices.map(v => [v.id, v]));
  const noteName = m => (SDAW.midiToName ? SDAW.midiToName(m) : String(m));

  /* ============================================================ LIBRARY == */
  /** Library items: one per singer, female first. Not used by any generator or default. */
  VV.items = CONFIG_VV.voices.map(v => ({
    name: 'Voz Viva · ' + v.name + ' — ' + v.role + (v.mode === 'female' ? ' (female)' : ' (male)'),
    trackName: v.name + ' (Voz Viva)',
    engine: 'vozviva', type: 'vocal', source: CONFIG_VV.source,
    params: { vv: { voice: v.id, technique: CONFIG_VV.defaults.technique, vowel: CONFIG_VV.defaults.vowel, room: CONFIG_VV.defaults.room } },
    helpFull: 'Voz Viva · ' + v.name + ' — real ' + (v.mode === 'female' ? 'female' : 'male') + ' singer (' + v.role.toLowerCase() +
      ', best range ' + noteName(v.range[0]) + '–' + noteName(v.range[1]) + '). Optional instrument: the notes of the track are sung as phrases from real VocalSet recordings (rendered when you press ▶). ' +
      'Click = hear · double-click = use on the selected track · drag onto the Arrange = new track, onto a track = replace its sound.'
  }));

  /** add the group to Library → Synths (once), just before the drum group */
  VV.installLibrary = function () {
    if (typeof CONFIG === 'undefined' || !CONFIG.library || !CONFIG.library.instruments) return;
    const lib = CONFIG.library.instruments;
    if (lib.some(g => g.vozViva)) return;
    const group = { group: CONFIG_VV.library.group, icon: CONFIG_VV.library.icon, vozViva: true, items: VV.items };
    const drums = lib.findIndex(g => g.items.some(it => it.type === 'drums'));
    lib.splice(drums >= 0 ? drums : lib.length, 0, group);
    if (CONFIG.colors && !CONFIG.colors.vocal) CONFIG.colors.vocal = CONFIG_VV.trackColor;
  };
  VV.installLibrary();

  /** track icon (arrange.js defines SDAW.TRACK_ICONS; this file loads after it) */
  if (SDAW.TRACK_ICONS && !SDAW.TRACK_ICONS.vocal) SDAW.TRACK_ICONS.vocal = CONFIG_VV.trackIcon;

  /** a new Voz Viva track: the engine has its own room, so a smaller send to the song reverb */
  const makeTrack0 = SDAW.makeTrack;
  if (makeTrack0) SDAW.makeTrack = function (inst, name) {
    const t = makeTrack0.apply(this, arguments);
    if (inst && inst.engine === 'vozviva') t.sendRev = CONFIG_VV.trackSendRev;
    return t;
  };

  /* ===================================================== TRACK SETTINGS == */
  /** settings of a Voz Viva track (defaults filled in) */
  VV.params = function (t) {
    const p = Object.assign({}, CONFIG_VV.defaults, (t && t.params && t.params.vv) || {});
    if (!VOICE[p.voice]) p.voice = 'f01';
    if (!CONFIG_VV.techniques.some(([id]) => id === p.technique)) p.technique = CONFIG_VV.defaults.technique;
    if (!CONFIG_VV.vowels.some(([id]) => id === p.vowel)) p.vowel = CONFIG_VV.defaults.vowel;
    p.room = p.room !== false;
    p.expression = clamp(Number.isFinite(p.expression) ? p.expression : 100,0,100);
    return p;
  };
  VV.isTrack = t => !!t && t.engine === 'vozviva';
  const vozTracks = () => ((SDAW.store && SDAW.store.song && SDAW.store.song.tracks) || []).filter(VV.isTrack);

  /* ============================================================= HASHES == */
  /** 53-bit string hash (cyrb53): cache keys and engine seeds */
  function hash53(str, seed = 0) {
    let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
    for (let i = 0; i < str.length; i++) { const ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return 4294967296 * (2097151 & h2) + (h1 >>> 0);
  }

  /* ============================================================ PHRASES == */
  /**
   * A phrase = the engine project + where it sits in the song.
   * notes: [{ start (s), dur (s), midi, vel 0..127, tech: engine technique | 'auto' }]
   * startSec: song time of the first note (s) · firstTick: its whole tick
   */
  function makePhrase(track, notes, startSec, firstTick) {
    const P = VV.params(track), voice = VOICE[P.voice];
    const engineNotes = notes.map((n, i) => ({
      id: 'n' + i,
      midi: n.midi,
      beat: +Math.max(0, n.start - startSec).toFixed(4),
      length: +clamp(n.dur, CONFIG_VV.minNoteSec, CONFIG_VV.maxNoteSec).toFixed(4),
      velocity: +clamp((n.vel || 100) / 127, 0.05, 1).toFixed(3),
      vowel: P.vowel === 'mix' ? CONFIG_VV.mixVowels[i % CONFIG_VV.mixVowels.length] : P.vowel,
      technique: n.tech || 'auto',
      part: P.concertChoir ? ['s','a','t','b'][n.lane-1] || 's' : 'lead',
      lyric: track.lyrics?.enabled !== false ? String(n.lyric || '') : '',
      lyricWord: n.lyricWord || '', lyricKey: n.lyricKey || '', lyricIndex: n.lyricIndex || 0,
      ...(Number.isFinite(n.energy)?{vocalEnergy:n.energy,vocalClimax:n.climax}: {})
    }));
    const vibrato = CONFIG_VV.vibrato;
    const vibratos = notes.filter((n, i) => {
      const ending = n.phraseEnd === undefined ? i === notes.length - 1 : n.phraseEnd;
      return n.tech === 'vibrato' || (ending && n.dur >= vibrato.minNoteSec);
    }).map(n => {
      const end = n.start - startSec + Math.min(n.dur, CONFIG_VV.maxNoteSec) + CONFIG_VV.lead;
      return { start: end - Math.min(vibrato.tailSec, n.dur * 0.45), end };
    });
    const controls = Object.assign({}, CONFIG_VV.voiceControls);
    const neuralLyrics = track.lyrics?.language === 'en' && voice.mode !== 'choir' && engineNotes.some(n => n.lyric.trim());
    const identity = [track.lyrics?.language || 'es', voice.id, voice.mode, P.technique, P.room, engineNotes, controls, vibratos];
    if (neuralLyrics) identity.unshift('approved-neural-1', P.expression);
    const body = JSON.stringify(identity);
    const project = {
      schema: 'voz-viva', version: 1, name: 'ScoreDAW phrase', language: track.lyrics?.language || 'es',
      mode: P.concertChoir ? 'choir' : voice.mode, voice: voice.id, vowel: 'auto', technique: P.technique, harmony: 'written',
      tempo: CONFIG_VV.engineTempo, lyricExpression: P.expression,
      seed: 1 + (hash53(body, 7) % 4294967294),            // the same phrase always sounds the same (and is cached)
      controls,
      notes: engineNotes
    };
    const last = notes.reduce((m, n) => Math.max(m, n.start + n.dur), startSec);
    return { key: 'vv' + hash53(body).toString(36), project, vibratos: neuralLyrics ? [] : vibratos, dry: !P.room, trackId: track.id, startSec, endSec: last, firstTick };
  }

  /** bars where playback jumps (repeats, alternate endings): a phrase never crosses them */
  function jumpTicks() {
    const a = A(); if (!a || a.patternMode || !a.unfoldBars) return [];
    let order; try { order = a.unfoldBars(); } catch (e) { return []; }
    const B = SDAW.barTicks(), cuts = new Set();
    for (let i = 0; i < order.length; i++) {
      if (i + 1 < order.length && order[i + 1] !== order[i] + 1) cuts.add((order[i] + 1) * B);
      if (i > 0 && order[i - 1] !== order[i] - 1) cuts.add(order[i] * B);
    }
    return [...cuts].sort((x, y) => x - y);
  }

  /** the notes of one track, as the transport would play them (seconds from tick 0) */
  function trackNotes(track, index, td) {
    const a = A(), DYN = a.DYN || {}, notes = [];
    const projected = SDAW.store.trackNotes(track);
    const pattern = a.patternMode ? SDAW.store.selPattern() : null;
    const chosenClip = pattern ? (track.clips.find(c => c.id === SDAW.store.sel.clipId && c.patternId === pattern.id) || track.clips.find(c => c.patternId === pattern.id)) : null;
    const lyricsByNote = new Map(projected.filter(n => !chosenClip || n._clip.id === chosenClip.id).map(n => [
      (chosenClip ? n._ref.start : n.start).toFixed(5) + '|' + n.id, n
    ]));
    const swing = a.swingShift || (() => 0);
    Object.keys(index).map(Number).sort((x, y) => x - y).forEach(tick => {
      (index[tick] || []).forEach(ev => {
        if (!ev.note || !ev.track || ev.track.id !== track.id) return;
        const n = ev.note, tech = n.tech || {};
        let vel = n.dyn ? (DYN[n.dyn] || n.vel) : n.vel;
        if (tech.accent) vel = Math.min(127, (vel || 100) + 25);
        if (tech.ghost) vel = Math.round((vel || 100) * 0.45);
        let dur = (ev.dur || n.dur) * td;
        if (tech.stacc) dur *= CONFIG_VV.staccato;
        const frac = ev.frac || 0;
        let nt = 'auto';
        Object.keys(CONFIG_VV.noteTech).forEach(k => { if (tech[k]) nt = CONFIG_VV.noteTech[k]; });
        const underlay = lyricsByNote.get((tick + frac).toFixed(5) + '|' + n.id) || n;
        notes.push({ tick, lane: n.voice, start: (tick + frac + swing(tick, frac)) * td, dur, midi: clamp(Math.round(n.pitch), 34, 88), vel: vel || 100, tech: nt, energy: Number.isFinite(tech.vocalEnergy)?tech.vocalEnergy:undefined, climax: !!tech.vocalClimax,
          lyric: underlay.lyric || '', lyricWord: underlay.lyricWord || '', lyricKey: underlay.lyricKey || '', lyricIndex: underlay.lyricIndex || 0 });
      });
    });
    return notes.sort((x, y) => x.start - y.start || y.midi - x.midi);
  }

  /** a phrase that is too long or has too many notes is cut at its best place (recursively) */
  function splitLong(g) {
    if (g.length < 2) return [g];
    const first = g[0].start;
    let last = first; g.forEach(n => { last = Math.max(last, n.start + Math.min(n.dur, CONFIG_VV.maxNoteSec)); });
    const span = last - first;
    if (g.length <= CONFIG_VV.maxPhraseNotes && span <= CONFIG_VV.maxPhraseSec) return [g];
    // the biggest rest wins (a singer breathes there); without rests, the note nearest the middle
    let best = 1, bestScore = -Infinity, end = g[0].start + g[0].dur;
    const mid = first + span / 2;
    for (let i = 1; i < g.length; i++) {
      const gap = g[i].start - end;
      const score = Math.max(-0.1, gap) * 4 - Math.abs(g[i].start - mid) / Math.max(span, 0.001);
      if (g[i].start > g[i - 1].start + 1e-6 && score > bestScore) { bestScore = score; best = i; }   // never inside a chord
      end = Math.max(end, g[i].start + g[i].dur);
    }
    return splitLong(g.slice(0, best)).concat(splitLong(g.slice(best)));
  }

  /** cut the notes of a track into phrases */
  function buildPlan(track, index, td) {
    const notes = trackNotes(track, index, td), cuts = jumpTicks();
    const boundaries = (SDAW.store.song.sections || []).map(s => s.start * SDAW.barTicks() * td);
    notes.forEach(n => {
      const end = n.start + n.dur;
      const next = notes.find(q => q.start > n.start + 1e-6);
      n.phraseEnd = !next || next.start - end >= CONFIG_VV.vibrato.phraseRestSec ||
        boundaries.some(boundary => Math.abs(boundary - end) <= 0.1);
    });
    const crosses = (from, to) => cuts.some(c => c > from && c <= to);
    // 1. rests and repeat jumps
    const groups = [];
    let cur = null, curEnd = -Infinity;
    notes.forEach(n => {
      if (!cur || n.start - curEnd >= CONFIG_VV.phraseGapSec || crosses(cur[cur.length - 1].tick, n.tick)) { cur = []; groups.push(cur); curEnd = -Infinity; }
      cur.push(n); curEnd = Math.max(curEnd, n.start + n.dur);
    });
    // 2. long phrases at their best rest
    const phrases = [].concat(...groups.map(splitLong)).map(g => makePhrase(track, g, g[0].start, g[0].tick));
    const byFirstTick = {};
    phrases.forEach(p => { (byFirstTick[p.firstTick] = byFirstTick[p.firstTick] || []).push(p); });
    return { trackId: track.id, phrases, byFirstTick, ids: new Set(phrases.map(phraseId)) };
  }
  /** one phrase in one place of the song (the same notes can be sung in several places) */
  function phraseId(ph) { return ph.key + '@' + ph.startSec.toFixed(4); }

  /** plans of every Voz Viva track for the current playback index (memoized) */
  let memo = { index: null, sig: '', plans: {} };
  let wanted = new Set();                // phrase keys of the latest plans (kept in the cache)
  function plansFor(index, td) {
    const tracks = vozTracks();
    const sig = td + '|' + tracks.map(t => t.id + JSON.stringify([t.params && t.params.vv, t.lyrics])).join('|');
    if (memo.index === index && memo.sig === sig) return memo.plans;
    const plans = {};
    tracks.forEach(t => { plans[t.id] = buildPlan(t, index || {}, td); });
    memo = { index, sig, plans };
    if (!A().offline) { wanted = new Set(); Object.values(plans).forEach(p => p.phrases.forEach(ph => wanted.add(ph.key))); }
    return plans;
  }
  /** fresh playback index when the transport is not running (audio.js rebuilds it on every edit once audio started) */
  function freshPlans() {
    const a = A();
    if (!a.playing && !a.offline && !SDAW.store.rendering) a.rebuildIndex();
    return plansFor(a.index || {}, a.tickDur());
  }

  /* ========================================================== RENDERING == */
  const cache = new Map();               // key → { key, state: queued|rendering|ready|error, promise, buffer, dur, used }
  const queue = [];                      // jobs waiting for a worker
  const pool = { slots: [], failures: 0, broken: false, mainBusy: false, engine: null, bankWarned: false, diskFailures: 0, diskBroken: false };
  let jobN = 0, useN = 0;

  const baseURL = file => new URL(CONFIG_VV.base + file, document.baseURI).href;
  const fromDisk = location.protocol === 'file:';
  const pendingPacks = new Map();
  // file:// packs already read (path -> promise). The singing model is ~92 MB of script packs: each
  // background worker asks for it, and re-reading it for every worker froze the page (and the song) for
  // seconds (2026-12-13). Read once, kept for the session; a failed read is tried again next time.
  const packCache = new Map();
  let diskEngine;

  function loadScript(url) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = url;
      script.onload = () => { script.remove(); resolve(); };
      script.onerror = () => { script.remove(); reject(new Error('Could not load ' + url)); };
      document.head.appendChild(script);
    });
  }

  // Script packs contain the same JSON and WAV bytes as the bank. Classic
  // scripts can read them when file:// blocks fetch and module imports.
  if (fromDisk) {
    window.VozVivaPacks = {
      add(path, data) {
        const pack = pendingPacks.get(path);
        if (pack) pack.data = data;
      }
    };
  }
  VV.fetchBankJSON = async function(path) {
    if (!/^[a-zA-Z0-9_./-]+$/.test(path) || path.includes('..')) throw new Error('Invalid voice resource');
    const response = await (fromDisk ? diskFetch : fetch)(baseURL('assets/voices/' + path));
    if (!response.ok) throw new Error('Could not read voice resource: ' + path);
    return response.json();
  };
  VV.phraseProjects = function(track) { return freshPlans()[track.id]?.phrases.map(p => p.project) || []; };
  function diskFetch(url) {
    const bankRoot = baseURL('assets/voices/');
    const resource = new URL(url, bankRoot).href;
    if (!resource.startsWith(bankRoot)) return Promise.reject(new Error('Voice resource outside the voice bank'));
    const path = decodeURIComponent(resource.slice(bankRoot.length));
    const kept = packCache.get(path);
    if (kept) return kept;
    const existing = pendingPacks.get(path);
    if (existing) return existing.promise;
    const pack = {};
    pendingPacks.set(path, pack);
    pack.promise = loadScript(baseURL(path.startsWith('neural/') && path.endsWith('.json.js') ? 'assets/voices/' + path : 'packs/' + path + '.js')).then(() => {
      if (typeof pack.data !== 'string') throw new Error('Voice pack has no data: ' + path);
      const data = pack.data;
      return {
        ok: true, status: 200,
        json: async () => JSON.parse(data),
        text: async () => data,
        arrayBuffer: async () => {
          if (Uint8Array.fromBase64) return Uint8Array.fromBase64(data).buffer;
          const bytes = atob(data);
          const output = new Uint8Array(bytes.length);
          for (let i = 0; i < bytes.length; i++) output[i] = bytes.charCodeAt(i);
          return output.buffer;
        }
      };
    }).finally(() => pendingPacks.delete(path));
    packCache.set(path, pack.promise);
    pack.promise.catch(() => packCache.delete(path));
    return pack.promise;
  }

  /** the engine result → an AudioBuffer that any context (live or export) can play */
  function toBuffer(result) {
    const chans = result.channels || [], len = chans[0] ? chans[0].length : 1;
    const buf = new AudioBuffer({ length: Math.max(1, len), numberOfChannels: 2, sampleRate: result.sampleRate || 44100 });
    buf.copyToChannel(chans[0] || new Float32Array(len), 0);
    buf.copyToChannel(chans[1] || chans[0] || new Float32Array(len), 1);
    return buf;
  }

  function finishJob(job, err, result) {
    const e = cache.get(job.key);
    clearTimeout(job.timer);
    if (!e || e.job !== job) return;
    if (err) {
      e.state = 'error'; e.err = err; e.at = Date.now();
      if (err.message === 'stale') cache.delete(job.key);
      else {
        console.warn('Voz Viva render failed:', err.message || err);
        pool.lastError = String(err.message || err);
        const now = Date.now();
        if (SDAW.toast && now - (pool.toastAt || 0) > CONFIG_VV.errorToastEverySec * 1000) {
          pool.toastAt = now;
          SDAW.toast(/banco|bank|abrir|toma/i.test(pool.lastError)
            ? '⚠ Voz Viva: the voice bank could not be read (' + CONFIG_VV.base + 'assets/voices). The other instruments are not affected.'
            : '⚠ Voz Viva could not sing a phrase: ' + pool.lastError);
        }
      }
      job.reject(err);
    } else {
      try { e.buffer = toBuffer(result); e.dur = e.buffer.duration; e.state = 'ready'; e.warnings = result.warnings; job.resolve(e); }
      catch (x) { e.state = 'error'; e.err = x; e.at = Date.now(); job.reject(x); }
      evict();
    }
    updateStatus();
  }

  /** how many render workers this computer gets ('auto': processor threads / 4, memory permitting) */
  function workerLimit(disk) {
    const v = disk ? CONFIG_VV.diskWorkers : CONFIG_VV.workers;
    if (typeof v === 'number') return Math.max(1, v);
    const threads = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 8;
    let n = Math.floor(threads / 4);
    if (mem < 4) n = 1; else if (mem < 8) n = Math.min(n, 2);
    return Math.max(1, Math.min(n, CONFIG_VV.maxWorkers || 6, disk ? 4 : 99));
  }
  // Keep English phrases on one shared multi-threaded model where available.
  // For plain HTTP or file URLs at most two single-thread sessions run concurrently.
  function slotsFor(project, disk) {
    const realtime=SDAW.audio?.playing && !SDAW.audio.offline;
    const limit = realtime ? Math.min(workerLimit(disk),2) : workerLimit(disk);
    if (SDAW.desktop?.info?.nativeSinging || project.language !== 'en' ||
        project.mode === 'choir' || !project.notes.some(n => n.lyric?.trim())) return limit;
    // one thread per session now (see tools/voz-viva/src/neural.mjs): isolated pages also run two sessions
    return Math.min(limit, 2);
  }
  /** close the workers that have had nothing to sing for idleWorkerSec (frees their copy of the model) */
  function scheduleIdleClose() {
    clearTimeout(pool.idleTimer);
    if (!pool.slots.length) return;
    pool.idleTimer = setTimeout(() => {
      if (queue.length) return;
      pool.slots.filter(s => !s.job).forEach(s => { try { s.w.terminate(); } catch (x) { /* gone */ } });
      pool.slots = pool.slots.filter(s => s.job);
    }, (CONFIG_VV.idleWorkerSec || 90) * 1000);
  }

  /* ------------------------------------------------ file:// background worker --
   * A page opened from the disk (file://) cannot start the engine's module worker, so every phrase
   * used to be sung on the main thread: the whole program froze for seconds per phrase. Instead a
   * classic worker is built from a blob: the classic engine bundle (build/voz-viva-engine.js, unchanged)
   * + the ONNX runtime source; it asks this page for each voice pack (only the page can read file://). */
  let diskWorkerURL = null, diskWorkerPrep = null;
  const useDiskWorker = () => fromDisk && !pool.broken && !pool.diskBroken && typeof Worker !== 'undefined' && typeof Blob !== 'undefined';
  function prepareDiskWorker() {
    if (diskWorkerPrep) return diskWorkerPrep;
    diskWorkerPrep = (async () => {
      if (!diskEngine) diskEngine = loadScript(baseURL('build/voz-viva-engine.js?v=20261212-thread1')).catch(err => { diskEngine = null; throw err; });
      await diskEngine;
      if (typeof window.VozVivaOrtSource !== 'string') await loadScript(baseURL(CONFIG_VV.ortSourcePack));
      const factory = typeof window.VozVivaFactory === 'function' ? window.VozVivaFactory.toString() : '';
      if (!factory || typeof window.VozVivaOrtSource !== 'string') throw new Error('engine bundle unavailable');
      const source = '"use strict";\n' + window.VozVivaOrtSource + '\n;self.VozVivaFactory = ' + factory + ';\n(' +
        diskWorkerMain.toString() + ')(' + JSON.stringify(baseURL(CONFIG_VV.engineFile)) + ');\n';
      diskWorkerURL = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
      return diskWorkerURL;
    })().catch(err => {
      pool.diskBroken = true;
      console.warn('Voz Viva: no background worker on file:// pages, singing on the main thread —', err.message || err);
      throw err;
    });
    return diskWorkerPrep;
  }
  /** runs INSIDE the file:// worker (stringified): the engine, with a fetcher that asks the page */
  function diskWorkerMain(engineURL) {
    const waiting = new Map();
    let n = 0;
    const bytes = text => { if (Uint8Array.fromBase64) return Uint8Array.fromBase64(text).buffer; const b = atob(text), out = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) out[i] = b.charCodeAt(i); return out.buffer; };
    const fetcher = url => new Promise((resolve, reject) => {
      const reqId = ++n;
      waiting.set(reqId, { resolve, reject });
      self.postMessage({ type: 'vv-fetch', reqId, url: String((url && url.href) || url) });
    }).then(data => ({ ok: true, status: 200, json: async () => JSON.parse(data), text: async () => data, arrayBuffer: async () => bytes(data) }));
    const engine = new (self.VozVivaFactory(engineURL).VoiceEngine)({ fetcher });
    self.onmessage = async ({ data }) => {
      if (data && data.type === 'vv-fetch-result') {
        const w = waiting.get(data.reqId); waiting.delete(data.reqId);
        if (w) { if (data.error) w.reject(new Error(data.error)); else w.resolve(data.data); }
        return;
      }
      if (!data || data.action !== 'render') return;
      const { id, project, dryRoom } = data;
      try {
        const result = await engine.render(project, { dryRoom, onProgress(progress) { self.postMessage({ id, progress }); } });
        self.postMessage({ id, result }, result.channels.map(c => c.buffer));
      } catch (error) {
        self.postMessage({ id, error: String((error && error.message) || error) });
      }
    };
  }

  function makeWorker() {
    const disk = useDiskWorker() && !!diskWorkerURL;
    const w = disk ? new Worker(diskWorkerURL, { name: 'voz-viva-render-file' }) : new Worker(baseURL(CONFIG_VV.workerFile), { type: 'module', name: 'voz-viva-render' });
    const slot = { w, job: null, disk };
    w.onmessage = ({ data }) => {
      if(data?.type==='vv-native') {
        if(!slot.job||slot.job.id!==data.id)return;
        const encode=array=>{const bytes=new Uint8Array(array.buffer,array.byteOffset,array.byteLength);if(bytes.toBase64)return bytes.toBase64();let raw='';for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(raw);};
        SDAW.desktop.call('sing',{frames:data.frames,mel:encode(data.mel),f0:encode(data.f0)}).then(result=>{
          try{w.postMessage({type:'vv-native-result',token:data.token,result});}catch(_){}
        },error=>{try{w.postMessage({type:'vv-native-result',token:data.token,error:error.message});}catch(_){}});
        return;
      }
      // the file:// worker asks for a voice pack: this page loads it (script pack) and sends the text
      if (data && data.type === 'vv-fetch') {
        diskFetch(data.url).then(r => r.text()).then(text => w.postMessage({ type: 'vv-fetch-result', reqId: data.reqId, data: text }),
          err => w.postMessage({ type: 'vv-fetch-result', reqId: data.reqId, error: String((err && err.message) || err) }));
        return;
      }
      const job = slot.job;
      if (!job || !data || data.id !== job.id) return;
      if (data.progress !== undefined && !data.result && !data.error) { if (job.onProgress) job.onProgress(data.progress); return; }
      slot.job = null;
      // the file:// worker failed for a reason of its own (not a missing voice file, which the main thread
      // could not read either): this phrase is sung once on the main thread; after two such failures
      // the worker is retired and every phrase is sung on the main thread (as before)
      if (data.error && slot.disk && !job.mainRetry && !CONFIG_VV.bankErrorRe.test(data.error)) {
        job.mainRetry = true; clearTimeout(job.timer);
        if (++pool.diskFailures >= 2) { pool.diskBroken = true; try { w.terminate(); } catch (x) { /* gone */ } pool.slots = pool.slots.filter(s => s !== slot); }
        console.warn('Voz Viva: the file:// worker could not sing (' + data.error + '), this phrase is sung on the main thread');
        queue.unshift(job); pump();
        return;
      }
      finishJob(job, data.error ? new Error(data.error) : null, data.result);
      pump();
    };
    w.onerror = (ev) => {
      // the worker could not start (module workers unsupported, file missing…): retry, then render on the main thread
      if (ev && ev.preventDefault) ev.preventDefault();
      const job = slot.job; slot.job = null;
      try { w.terminate(); } catch (x) { /* gone */ }
      pool.slots = pool.slots.filter(s => s !== slot);
      if (++pool.failures >= 2) { pool.broken = true; console.warn('Voz Viva: render worker unavailable, rendering on the main thread'); }
      if (job) { clearTimeout(job.timer); queue.unshift(job); }
      pump();
    };
    return slot;
  }

  /** main-thread fallback: the same engine, imported as a module */
  let neuralRuntimeScript;
  async function renderMain(job) {
    if (fromDisk && job.project.language === 'en' && job.project.notes.some(n=>n.lyric)) {
      neuralRuntimeScript ??= loadScript(baseURL('neural-runtime/ort.wasm.min.js')).catch(e=>{neuralRuntimeScript=null;throw e;});
      await neuralRuntimeScript;
    }
    if (!pool.engine) {
      let mod;
      if (fromDisk) {
        if (!diskEngine) diskEngine = loadScript(baseURL('build/voz-viva-engine.js?v=20261212-thread1')).catch(err => {
          diskEngine = null;
          throw err;
        });
        await diskEngine;
        mod = window.VozVivaFactory(baseURL(CONFIG_VV.engineFile));
      } else {
        mod = await import(baseURL(CONFIG_VV.engineFile));
      }
      pool.engine = new mod.VoiceEngine(fromDisk ? { fetcher: diskFetch } : {});
    }
    return pool.engine.render(job.project, { dryRoom: job.dry, onProgress: job.onProgress });
  }

  /** start queued jobs on free workers */
  function pump() {
    while (queue.length) {
      const job = queue[0];
      // a background job whose phrase changed meanwhile is not rendered any more
      if (job.playback && !wanted.has(job.key)) { queue.shift(); finishJob(job, new Error('stale')); continue; }
      const disk = useDiskWorker() && !job.mainRetry;
      if (disk && !diskWorkerURL) { prepareDiskWorker().then(pump, pump); return; }      // built once, then pump again
      if (job.mainRetry || (!disk && (fromDisk || pool.broken || typeof Worker === 'undefined'))) {
        if (pool.mainBusy) return;
        queue.shift(); pool.mainBusy = true;
        renderMain(job).then(r => finishJob(job, null, r), err => finishJob(job, err))
          .finally(() => { pool.mainBusy = false; setTimeout(pump, 0); });
        return;
      }
      // Background lyrics can wait while the band is playing. Never defer an imminent phrase.
      const spare = job.playback && job.prio==='bg' && SDAW.rigPower?.light()
        && job.at > A().getTick()*A().tickDur()+CONFIG_VV.playWaitSec;
      const limit = spare ? 1 : slotsFor(job.project, disk);
      // Let jobs already rendering finish, including those outside the new playback limit.
      if (pool.slots.filter(s=>s.job).length >= limit) return;
      let slot = pool.slots.slice(0, limit).find(s => !s.job);
      if (!slot && pool.slots.length < limit) {
        try { slot = makeWorker(); pool.slots.push(slot); } catch (err) { pool.broken = true; continue; }
      }
      if (!slot) return;
      queue.shift();
      slot.job = job;
      const e = cache.get(job.key); if (e) e.state = 'rendering';
      job.timer = setTimeout(() => {
        // no answer: this worker is replaced; the phrase is tried once more (after two failures: main thread)
        if (slot.job !== job) return;
        slot.job = null;
        try { slot.w.terminate(); } catch (x) { /* gone */ }
        pool.slots = pool.slots.filter(s => s !== slot);
        if (++pool.failures >= 2) pool.broken = true;
        if ((job.retries = (job.retries || 0) + 1) <= 1) queue.unshift(job);
        else finishJob(job, new Error('render timeout'));
        pump();
      }, CONFIG_VV.renderTimeoutSec * 1000);
      slot.w.postMessage({ id: job.id, action: 'render', project: job.project, dryRoom: job.dry, nativeSinging: !disk && !!SDAW.desktop?.info?.nativeSinging });
    }
    scheduleIdleClose();                 // the queue is empty: idle workers close after a while
  }

  /**
   * Ask for a phrase. prio 'fg' = someone waits for it (▶, export, preview: never dropped,
   * rendered first), 'bg' = prepared in advance while you edit (dropped if the phrase changes).
   * Returns the cache entry; entry.promise resolves when it is ready.
   */
  function request(ph, prio = 'bg', onProgress, defer = false, playback = false) {
    let e = cache.get(ph.key);
    if (e && e.state === 'error' && Date.now() - e.at > 4000) { cache.delete(ph.key); e = null; }
    if (e) {
      e.used = ++useN;
      if (!playback && e.job) e.job.playback = false; // shared with export or preview
      // someone waits for it now: to the front of the queue (even if it was already 'fg' — ▶ from another place)
      if (prio === 'fg' && e.job) {
        e.job.prio = 'fg';
        const i = queue.indexOf(e.job); if (i > 0) { queue.splice(i, 1); queue.unshift(e.job); }
      }
      if (onProgress && e.job) e.job.onProgress = onProgress;
      return e;
    }
    e = { key: ph.key, state: 'queued', used: ++useN, dur: 0 };
    e.promise = new Promise((resolve, reject) => {
      e.job = { playback, id: ++jobN, key: ph.key, project: ph.project, dry: ph.dry, prio, resolve, reject, onProgress, at: ph.startSec };
    });
    e.promise.catch(() => { /* reported by finishJob */ });
    cache.set(ph.key, e);
    if (prio === 'fg') queue.unshift(e.job); else queue.push(e.job);
    if (!defer) pump();
    return e;
  }

  /** keep the cache under cacheMaxSec: the least recently used phrases that no track needs now go first */
  function evict() {
    let total = 0; cache.forEach(e => { if (e.state === 'ready') total += e.dur; });
    if (total <= CONFIG_VV.cacheMaxSec) return;
    const old = [...cache.values()].filter(e => e.state === 'ready' && !wanted.has(e.key)).sort((x, y) => x.used - y.used);
    for (const e of old) { if (total <= CONFIG_VV.cacheMaxSec) break; total -= e.dur; cache.delete(e.key); }
  }

  /** prepare the phrases while you edit (debounced), so ▶ rarely has to wait */
  const prefetch = SDAW.debounce ? SDAW.debounce(() => {
    try {
      if (!vozTracks().length || SDAW.store.rendering || A().offline) return;
      const plans = freshPlans();
      Object.values(plans).forEach(p => p.phrases.forEach(ph => request(ph, 'bg', null, false, true)));
      updateStatus();
    } catch (err) { console.warn('Voz Viva prefetch', err); }
  }, 600) : () => {};
  // Jobs also used for an export, preview or separate render stay alive.
  SDAW.bus?.on('songLoaded', () => {
    memo = { index: null, sig: '', plans: {} };
    wanted.clear();
    for (let i = queue.length - 1; i >= 0; --i) {
      if (queue[i].playback) finishJob(queue.splice(i, 1)[0], new Error('stale'));
    }
    for (const slot of pool.slots.slice()) {
      const job = slot.job;
      if (!job?.playback) continue;
      slot.job = null;
      slot.w.terminate();
      pool.slots = pool.slots.filter(s => s !== slot);
      finishJob(job, new Error('stale'));
    }
    pump();
  });
  if (SDAW.bus) SDAW.bus.on('change', () => { if (vozTracks().length) prefetch(); });

  /* ===================================================== TRANSPORT HOOKS == */
  let runState = null, offlineRun = 0;
  function state() {
    const a = A(), token = a.offline ? 'off' + offlineRun : 'live' + (a.runId || 0);
    if (!runState || runState.token !== token) runState = { token, lastTick: null, lastAt: 0, playing: {}, missing: 0, warned: false };
    return runState;
  }

  /** fade out and stop what a track is singing, from time `at` */
  function stopTrack(st, id, at) {
    const list = st.playing[id]; if (!list || !list.length) return;
    const c = A().ctx, t0 = Math.max(at, c.currentTime);
    list.forEach(p => {
      if (p.end <= t0) return;
      try {
        p.g.gain.cancelScheduledValues(t0);
        p.g.gain.setValueAtTime(CONFIG_VV.level, t0);
        p.g.gain.linearRampToValueAtTime(0, t0 + CONFIG_VV.fadeSec);
        p.src.stop(t0 + CONFIG_VV.fadeSec + 0.005);
      } catch (x) { /* already stopped */ }
    });
    st.playing[id] = [];
  }

  /**
   * play a rendered phrase whose first note sounds at context time `onset`
   * notBefore: never sound before this time (a jump into the middle of a phrase starts at the playhead)
   */
  function startPhrase(st, track, ph, onset, notBefore) {
    const e = cache.get(ph.key);
    if (!e || e.state !== 'ready') {
      request(ph, 'fg', null, false, true); st.missing++;
      if (!st.warned && !A().offline && SDAW.toast && !(e && e.state === 'error')) { st.warned = true; SDAW.toast('🎤 Voz Viva is preparing "' + track.name + '"… it sings as soon as each phrase is ready'); }
      return false;
    }
    e.used = ++useN;
    const a = A(), c = a.ctx, now = c.currentTime;
    let when = onset - CONFIG_VV.lead, offset = 0;
    const earliest = Math.max(a.offline ? now : now + 0.005, notBefore || 0);
    if (when < earliest) { offset = earliest - when; when = earliest; }
    if (offset >= e.buffer.duration - 0.02) return false;
    const src = c.createBufferSource(); src.buffer = e.buffer;
    const g = c.createGain();
    if (offset > CONFIG_VV.lead - 0.02) {            // started inside a sung note: short fade-in, no click
      g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(CONFIG_VV.level, when + 0.015);
    } else g.gain.value = CONFIG_VV.level;
    src.connect(g); g.connect(a.getChain(track).input);
    scheduleVibrato(src, ph, offset, when);
    src.start(when, offset);
    const end = when + e.buffer.duration - offset;
    a.keep(src, end);
    const list = st.playing[track.id] = (st.playing[track.id] || []).filter(p => p.end > now);
    list.push({ src, g, end, key: ph.key, id: phraseId(ph), startSec: ph.startSec, endSec: ph.endSec });
    return true;
  }
  /** is this phrase (in this place) singing now on this track? */
  const isSinging = (st, id, ph) => (st.playing[id] || []).some(p => p.id === phraseId(ph));
  /** the phrase whose notes are under the playhead (song time `now`) */
  const phraseAt = (plan, now) => plan.phrases.find(ph => ph.startSec <= now + 1e-6 && now < ph.endSec);
  /** a phrase that was edited or deleted while the song plays: its old take stops */
  function dropOldTakes(st, id, plan, at, now) {
    const list = st.playing[id]; if (!list || !list.length) return;
    const c = A().ctx, t0 = Math.max(at, c.currentTime);
    st.playing[id] = list.filter(p => {
      if (plan.ids.has(p.id) || p.end <= t0 || !(p.startSec <= now + 1e-6 && now < p.endSec)) return true;
      try {
        p.g.gain.cancelScheduledValues(t0);
        p.g.gain.setValueAtTime(CONFIG_VV.level, t0);
        p.g.gain.linearRampToValueAtTime(0, t0 + CONFIG_VV.fadeSec);
        p.src.stop(t0 + CONFIG_VV.fadeSec + 0.005);
      } catch (x) { /* already stopped */ }
      return false;
    });
  }

  /**
   * Called by the transport (live and export) for every tick it schedules, BEFORE the notes
   * of that tick. `at` = context time of the tick, td = seconds per tick.
   */
  VV.onTick = function (tick, at, td) {
    const tracks = vozTracks();
    if (!tracks.length) return;                       // songs without Voz Viva: nothing happens
    const a = A(), st = state();
    const jump = st.lastTick === null || tick !== st.lastTick + 1 || Math.abs(at - (st.lastAt + td)) > 0.004;
    st.lastTick = tick; st.lastAt = at;
    const plans = plansFor(a.index || {}, td), now = tick * td;
    tracks.forEach(t => {
      const plan = plans[t.id]; if (!plan) return;
      // the playhead moved (start, seek, loop, repeat, stalled UI): what sang belongs to the old place
      if (jump) stopTrack(st, t.id, at);
      // a phrase edited or deleted while the song plays stops its old take
      dropOldTakes(st, t.id, plan, at, now);
      // phrases whose first note is in this tick start with their breath
      (plan.byFirstTick[tick] || []).forEach(ph => { if (!isSinging(st, t.id, ph)) startPhrase(st, t, ph, at + (ph.startSec - now)); });
      // the phrase under the playhead that is not singing yet starts from this point:
      // start / seek / loop, a voice dropped on the track while playing, a render that finished late
      const ph = phraseAt(plan, now);
      if (ph && ph.firstTick !== tick && !isSinging(st, t.id, ph)) startPhrase(st, t, ph, at - (now - ph.startSec), at);
    });
  };

  /** ▶: a promise while the phrases of this track are rendering (null when ready or not a Voz Viva track) */
  /**
   * ▶ is about to play from `fromTick`: the phrases are rendered in song order from there (the first one
   * first) and ▶ waits only for those of the first CONFIG_VV.playWaitSec seconds; the later ones keep
   * rendering in the background and sing as soon as they are ready. (It used to wait for every phrase of
   * the song, and asked for them in reverse order, so the beginning of the song was rendered last.)
   */
  VV.whenReady = function (track, fromTick) {
    if (!VV.isTrack(track)) return null;
    let plans; try { plans = freshPlans(); } catch (err) { console.warn('Voz Viva plan', err); return null; }
    const plan = plans[track.id]; if (!plan) return null;
    const a = A();
    const from = a.patternMode ? 0 : Math.max(0, fromTick !== undefined && fromTick !== null ? fromTick : (a.stopTick || 0));
    const ordered = plan.phrases.slice().sort((x, y) => x.firstTick - y.firstTick || x.startSec - y.startSec);
    // the phrase that may still sound at the start position + every phrase after it
    let first = ordered.findIndex(ph => ph.firstTick >= from);
    if (first < 0) first = ordered.length;
    if (first > 0) {                     // the phrase before still sounds at the start position?
      const prev = ordered[first - 1], fromSec = prev.startSec + (from - prev.firstTick) * a.tickDur();
      if (prev.endSec > fromSec) first--;
    }
    const ahead = ordered.slice(first), before = ordered.slice(0, first);
    // wait only for the phrases that start within playWaitSec of the place ▶ starts from (2026-12-12: it used to
    // count from the first sung phrase, so a long instrumental intro still waited for the first verse); the others
    // keep rendering while the song plays and a phrase that is ready late enters with a short fade-in
    const fromSec = from * a.tickDur();
    const limit = ahead.length ? fromSec + CONFIG_VV.playWaitSec : -Infinity;
    // asked from the last to the first: each 'fg' request goes to the front of the queue, so the first phrase ends up first
    // Start workers only after sorting. Otherwise the last phrases occupy all slots before the first is even queued.
    const urgent = ahead.filter(ph => ph.startSec < limit);
    const entries = urgent.reverse().map(ph => ({ ph, e: request(ph, 'fg', null, true, true) }));
    for (const ph of ahead) if (ph.startSec >= limit) request(ph, 'bg', null, true, true);
    pump();
    before.forEach(ph => request(ph, 'bg', null, false, true));
    const waits = entries.filter(({ ph, e }) => ph.startSec < limit && e.state !== 'ready' && e.state !== 'error').map(({ e }) => e.promise.catch(() => null));
    if (!waits.length) { updateStatus(); return null; }
    return Promise.all(waits).then(() => { updateStatus(); return true; });
  };

  /** export: every phrase of every Voz Viva track is rendered before the offline render starts */
  VV.prepareOffline = async function (ctx, onProgress) {
    offlineRun++; runState = null;
    if (!vozTracks().length) return;
    const a = A(), plans = plansFor(a.index || {}, a.tickDur());
    const all = [].concat(...Object.values(plans).map(p => p.phrases));
    if (!all.length) return;
    let done = 0;
    const entries = all.map(ph => request(ph, 'fg'));
    await Promise.all(entries.map(e => e.promise.then(() => null, err => err).then(() => { done++; if (onProgress) onProgress(0.01 * done / entries.length); })));
    const failed = entries.filter(e => e.state !== 'ready').length;
    if (failed) console.warn('Voz Viva: ' + failed + ' phrase(s) could not be rendered for the export');
  };

  /** the transport stopped (audio.js stops the sources themselves) */
  VV.stopAll = function () { runState = null; };

  /* ============================================================ PREVIEWS == */
  let previewSrc = [];
  // Apply the same small tail vibrato to live playback, offline export and previews.
  // The curve follows the original buffer position, including seeks into a note.
  function scheduleVibrato(src, phrase, offset, when) {
    const settings = CONFIG_VV.vibrato;
    let scheduledEnd = offset;
    (phrase.vibratos || []).forEach(range => {
      const start = Math.max(offset, range.start, scheduledEnd);
      const end = Math.min(range.end, src.buffer.duration);
      if (end <= start + 0.001) return;
      const curve = new Float32Array(129);
      for (let i = 0; i < curve.length; i++) {
        const position = start + (end - start) * i / (curve.length - 1);
        const age = position - range.start;
        const fadeIn = Math.min(1, age / 0.18);
        const fadeOut = Math.min(1, (range.end - position) / 0.08);
        curve[i] = settings.depth * fadeIn * fadeOut * Math.sin(2 * Math.PI * settings.rate * age);
      }
      src.detune.setValueCurveAtTime(curve, when + start - offset, end - start);
      scheduledEnd = end;
    });
  }
  function stopPreviews() {
    const c = A().ctx; if (!c) return;
    previewSrc.forEach(p => { try { p.g.gain.setTargetAtTime(0, c.currentTime, 0.02); p.src.stop(c.currentTime + 0.1); } catch (x) { /* done */ } });
    previewSrc = [];
  }
  /** play a rendered phrase at once (from `skip` seconds into it) */
  function playNow(entry, dest, skip, when, phrase) {
    const a = A(), c = a.ctx;
    const src = c.createBufferSource(); src.buffer = entry.buffer;
    const g = c.createGain(); g.gain.value = CONFIG_VV.level;
    src.connect(g); g.connect(dest);
    const t0 = Math.max(c.currentTime + 0.01, when || 0);
    const offset = Math.min(skip || 0, entry.buffer.duration - 0.05);
    if (phrase) scheduleVibrato(src, phrase, offset, t0);
    src.start(t0, offset);
    a.keep(src, t0 + entry.buffer.duration);
    return { src, g };
  }
  /** a short phrase of a voice (Library click, Inspector ▶ Listen) */
  function previewPhrase(track) {
    const a = A(); a.init(); a.updateTrack(track);
    const P = VV.params(track), v = VOICE[P.voice], root = Math.round((v.range[0] + v.range[1]) / 2) - 4;
    let t = 0;
    const notes = CONFIG_VV.previewPhrase.map(([iv, d]) => { const n = { start: t, dur: d * 0.95, midi: root + iv, vel: 92, tech: 'auto' }; t += d; return n; });
    const ph = makePhrase(track, notes, 0, 0);
    const e = request(ph, 'fg');
    const id = ++previewN;
    const go = () => { if (id !== previewN || e.state !== 'ready') return; stopPreviews(); previewSrc.push(playNow(e, a.getChain(track).input, 0.02, undefined, ph)); };
    if (e.state === 'ready') go();
    else { if (SDAW.toast) SDAW.toast('🎤 Voz Viva: preparing ' + v.name + '…'); e.promise.then(go, err => { if (SDAW.toast) SDAW.toast('⚠ Voz Viva could not sing (' + (err.message || err) + ')'); }); }
  }
  let previewN = 0;
  VV.previewItem = function (inst) {
    const tmp = SDAW.makeTrack(inst); tmp.id = '__preview';
    previewPhrase(tmp);
  };
  VV.previewTrack = function (track) { previewPhrase(track); };

  /** one note (note clicks in the editors, MIDI keyboard): sung on its own, from just before the attack */
  VV.playNote = function (track, pitch, time, dur, opts, dest) {
    const o = opts || {}, tech = o.tech || {};
    let nt = 'auto'; Object.keys(CONFIG_VV.noteTech).forEach(k => { if (tech[k]) nt = CONFIG_VV.noteTech[k]; });
    const len = +clamp(dur || 0.6, CONFIG_VV.previewNoteSec[0], CONFIG_VV.previewNoteSec[1]).toFixed(2);
    const ph = makePhrase(track, [{ start: 0, dur: len, midi: clamp(Math.round(pitch), 34, 88), vel: o.vel || 100, tech: nt }], 0, 0);
    const e = request(ph, 'fg');
    const skip = CONFIG_VV.lead - 0.03;                   // skip the breath: the note starts almost at once
    const go = () => { if (e.state === 'ready') playNow(e, dest, skip, time, ph); };
    if (e.state === 'ready') go(); else e.promise.then(go, () => {});
  };

  /* wrap the Library preview: Voz Viva items sing a phrase, every other item is untouched */
  if (SDAW.audio && SDAW.audio.previewInstrument) {
    const previewInstrument0 = SDAW.audio.previewInstrument;
    SDAW.audio.previewInstrument = function (inst) {
      if (inst && inst.engine === 'vozviva') return VV.previewItem(inst);
      return previewInstrument0.apply(this, arguments);
    };
  }

  /* ========================================================== DIAGNOSE == */
  /** what the engine bridge is doing (for the console: SDAW.vozViva.diagnose()) */
  /** true while phrases are still being sung in the background (audio.js schedules further ahead then) */
  VV.busy = () => queue.length > 0 || pool.mainBusy || pool.slots.some(s => s.job);

  VV.diagnose = function () {
    const states = {}; cache.forEach(e => { states[e.state] = (states[e.state] || 0) + 1; });
    return {
      tracks: vozTracks().map(t => ({ name: t.name, voice: VV.params(t).voice, phrases: VV.status(t) })),
      workers: pool.slots.length, workerLimit: Math.min(workerLimit(useDiskWorker()), SDAW.audio?.playing && !SDAW.audio.offline ? 2 : Infinity), busy: pool.slots.filter(s => s.job).length, workerFailures: pool.failures,
      mainThreadFallback: pool.broken, queued: queue.length, cache: states, lastError: pool.lastError || null,
      singing: pool.slots.filter(s => s.job).map(s => s.job.at), next: queue.slice(0, 6).map(j => j.at),   // song seconds of the phrases
      renderMode: fromDisk ? (useDiskWorker() ? 'local-script-packs + background worker' : 'local-script-packs (main thread)') : pool.broken ? 'main-thread' : 'module-workers',
      base: baseURL(''), moduleWorkers: typeof Worker !== 'undefined'
    };
  };

  /** sing one engine project now (diagnostics and tests): resolves to { buffer, warnings } */
  VV.renderProject = function (project, dry) {
    const ph = { key: 'test:' + (++jobN) + ':' + Date.now(), project, dry: !!dry };
    return request(ph, 'fg').promise.then(e => { const out = { buffer: e.buffer, warnings: e.warnings }; cache.delete(ph.key); return out; });
  };

  /* ============================================================= STATUS == */
  /** phrases of a track: total / ready / pending / failed */
  VV.status = function (track) {
    const plan = memo.plans && memo.plans[track.id];
    const out = { total: 0, ready: 0, pending: 0, failed: 0 };
    if (!plan) return out;
    plan.phrases.forEach(ph => {
      out.total++;
      const e = cache.get(ph.key);
      if (e && e.state === 'ready') out.ready++;
      else if (e && e.state === 'error') out.failed++;
      else out.pending++;
    });
    return out;
  };
  function statusText(track) {
    const s = VV.status(track);
    if (!s.total && SDAW.store.trackNotes(track).length) return 'Preparing vocal phrases…';
    if (!s.total) return 'No notes yet — write a melody in the score, the piano roll or with the MIDI keyboard.';
    return s.ready + ' / ' + s.total + ' phrase' + (s.total > 1 ? 's' : '') + ' ready' +
      (s.pending ? ' · ' + s.pending + ' rendering…' : '') + (s.failed ? ' · ⚠ ' + s.failed + ' failed' + (pool.lastError ? ' (' + pool.lastError + ')' : '') : '');
  }
  function updateStatus() {
    const node = typeof document !== 'undefined' && document.getElementById('vvStatus');
    if (!node) return;
    const t = SDAW.store.track(node.getAttribute('data-track'));
    if (t) node.textContent = statusText(t);
  }

  /* ========================================================== INSPECTOR == */
  /** controls shown in Inspector → Sound Slot for a Voz Viva track */
  VV.inspectorRows = function (t) {
    const el = SDAW.el, s = SDAW.store, P = VV.params(t);
    const set = (label, k, v) => s.mutate(label, () => {
      t.params = t.params || {}; t.params.vv = Object.assign({}, VV.params(t), { [k]: v });
      if (k === 'voice') { const it = VV.items.find(x => x.params.vv.voice === v); if (it) t.instrument = it.name; SDAW.rockVoices?.pin(s.song,t); }
    });
    const select = (label, help, value, options, onPick) => el('div', { class: 'insp-row' }, [
      el('span', {}, label),
      el('select', { 'data-help': help, onchange: e => onPick(e.target.value) }, options.map(o => o.group
        ? el('optgroup', { label: o.group }, o.items.map(it => el('option', { value: it[0], selected: it[0] === value ? true : null }, it[1])))
        : el('option', { value: o[0], selected: o[0] === value ? true : null }, o[1])))
    ]);
    const v = VOICE[P.voice];
    const voiceOpts = ['female', 'male'].map(m => ({
      group: m === 'female' ? 'Female' : 'Male',
      items: CONFIG_VV.voices.filter(x => x.mode === m).map(x => [x.id, x.name + ' — ' + x.role + ' (' + noteName(x.range[0]) + '–' + noteName(x.range[1]) + ')'])
    }));
    // the plan of this track (for the status line) is prepared in the background
    setTimeout(prefetch, 0);
    return [
      select('Singer', 'Voz Viva singer of this track (real VocalSet recordings). Best range shown in brackets.', P.voice, voiceOpts, val => set('Voz Viva singer', 'voice', val)),
      select('Vowel', 'The vowel the singer uses for every note ("Mixed" alternates aah · oh · eh). Used when lyrics are off or no text is assigned.', P.vowel, CONFIG_VV.vowels, val => set('Voz Viva vowel', 'vowel', val)),
      ...(SDAW.lyrics ? SDAW.lyrics.inspectorRows(t) : []),
      t.lyrics ? el('div', {class:'insp-row'}, [el('span',{},'Expression'),el('input',{type:'range',min:0,max:100,step:5,value:P.expression,'aria-label':'Sung lyric expression','data-help':'Natural pitch and intensity variation from recorded singing. 100 uses the approved performance. The melody stays as written.',onchange:e=>set('Vocal expression','expression',Number(e.target.value))})]) : null,
      ...(SDAW.vocalArc ? SDAW.vocalArc.rows(t) : []),
      select('Technique', 'How the voice is produced. Notes marked Vibrato use the natural-vibrato recordings.', P.technique, CONFIG_VV.techniques, val => set('Voz Viva technique', 'technique', val)),
      el('div', { class: 'insp-row' }, [
        el('span', {}, 'Room'),
        el('button', { class: 'chip-btn' + (P.room ? ' on' : ''), 'data-help': 'The small room of the Voz Viva engine. Turn it off to use only the reverb of ScoreDAW.', onclick: () => set('Voz Viva room', 'room', !P.room) }, P.room ? '◉ Engine room' : '○ Dry')
      ]),
      el('div', { class: 'rig-status', id: 'vvStatus', 'data-track': t.id, 'data-help': 'Voz Viva renders the track as phrases. ▶ waits until they are ready.' }, statusText(t)),
      el('div', { class: 'insp-row', style: { opacity: 0.7, fontSize: '11px' } }, 'Best range of ' + v.name + ': ' + noteName(v.range[0]) + '–' + noteName(v.range[1]) + (t.lyrics?.enabled ? ' · English diction: Kokoro-82M (Apache 2.0)' : ' · voices: VocalSet (CC BY 4.0)'))
    ];
  };
})(window.SDAW);
