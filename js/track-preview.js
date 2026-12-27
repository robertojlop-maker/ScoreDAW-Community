/* =============================================================================
 *  TRACK-PREVIEW.JS — 0.1.67 · ▶ ❚❚ ■ for ONE track in the Score editor
 *  -----------------------------------------------------------------------------
 *  Roberto (2026-12-25): "in Score I want a play, stop and pause of its own for the track of the
 *  editor". His answers:
 *    - it starts at the PLAYBACK CURSOR (the position where the big ▶ would start);
 *    - it STOPS AT THE END OF THE PHRASE;
 *    - backing singers (choir) can be heard TOGETHER or SEPARATELY (an option).
 *
 *  How it works (nothing of the project changes: no undo step, mute / solo buttons untouched):
 *    - audio.js plays with popts.audition = { trackIds, from, endTick }: only those tracks are heard,
 *      the song runs straight from the cursor to endTick, then the cursor goes back to `from`;
 *    - the singers (D26 / Voz Viva) prepare only the previewed tracks; their per-phrase cache sings
 *      again only the phrases that changed since the last take;
 *    - ❚❚ keeps the place: ▶ continues from there up to the same end. ■ goes back to the start.
 *    - the big ▶ / Space, ■, a seek or an export end the preview: the normal mix is back.
 *
 *  Phrase:
 *    - singers: a line of the lyrics (the note marked as line end), as the singers phrase them;
 *    - instruments: notes separated by a rest of CONFIG.restBeats or more; an instrument that never
 *      rests stops at the end of its section (Verse, Chorus…) or after CONFIG.maxBars bars;
 *    - drums: the end of the section (or CONFIG.maxBars bars).
 *    When the cursor is in a long rest (more than CONFIG.leadInBars bars before the next phrase), the
 *    preview starts CONFIG.leadInBars bar before that phrase, so there is no long silence.
 * ============================================================================= */
(function (D) {
  'use strict';

  /* ------------------------------------------------------------ CONFIG -- */
  const CONFIG = {
    restBeats: 1,            // a rest of at least this many beats ends an instrumental phrase
    tailBeats: 1,            // after the last note of the phrase: let it ring this long
    maxBars: 8,              // longest preview (an instrument that never rests)
    leadInBars: 1,           // a cursor in a long rest: start this many bars before the next phrase
    storageKey: 'scoredaw.trackPreview.choir'   // 'together' | 'alone'
  };

  const TP = D.trackPreview = {
    CONFIG,
    state: 'idle',           // 'idle' | 'playing' | 'paused'
    trackId: null,           // track the preview was started on
    ids: [],                 // tracks heard (the track + its choir when "together")
    from: 0,                 // where the preview started (the cursor goes back there at the end)
    end: 0,                  // song tick where it stops
    pausedAt: 0,             // ❚❚ position
    pausedCursor: null,      // the playback cursor right after ❚❚ (moving the cursor = a new start)
    pat: null                // { on, stopTick }: PAT mode is switched off during a preview and restored after
  };
  let internal = false;      // a stop made by this module (the transport listener ignores it)

  const S = () => D.store, A = () => D.audio;
  const isSinger = t => !!t && (!!(D.d26 && D.d26.is && D.d26.is(t)) || t.engine === 'vozviva');
  const hasNotes = t => !!t && (t.clips || []).some(c => c.kind === 'pattern' || c.kind === 'audio');

  /* ------------------------------------------------------- CHOIR OPTION -- */
  TP.choirMode = function () {
    try { return localStorage.getItem(CONFIG.storageKey) === 'alone' ? 'alone' : 'together'; } catch (e) { return 'together'; }
  };
  TP.setChoirMode = function (mode) {
    try { localStorage.setItem(CONFIG.storageKey, mode === 'alone' ? 'alone' : 'together'); } catch (e) { /* only a preference */ }
    D.app.renderEditor();
  };
  /** Choir tracks (backing singers) of the song that have something to sing */
  const choirTracks = () => S().song.tracks.filter(t => t.backing && hasNotes(t));
  /** Is the choir option meaningful for this track? */
  TP.choirApplies = t => isSinger(t) && choirTracks().some(c => c.id !== t.id);
  /**
   * Tracks heard when previewing t:
   *   "together": a choir voice -> every choir voice; a lead (or second) singer -> the singer + the choir;
   *   "alone"   : only t.
   */
  TP.groupOf = function (t) {
    if (!t) return [];
    if (TP.choirMode() === 'alone' || !TP.choirApplies(t)) return [t.id];
    const choir = choirTracks().map(c => c.id);
    return t.backing ? choir : [t.id, ...choir.filter(id => id !== t.id)];
  };

  /* ------------------------------------------------------------ PHRASE -- */
  /** Phrases of a track: [{ start, end }] in song ticks, sorted */
  TP.phrasesOf = function (t) {
    const s = S(), beat = D.beatTicks();
    if (!t || t.type === 'drums' || t.type === 'audio') return [];
    const notes = s.trackNotes(t).filter(n => n.dur > 0).sort((a, b) => a.start - b.start);
    const singer = isSinger(t) && notes.some(n => n.lyricLineEnd);
    const out = [];
    let cur = null, lineClosed = false;
    for (const n of notes) {
      const end = n.start + n.dur;
      const gap = cur ? n.start - cur.end : Infinity;
      // singers: a new lyric line starts a new phrase; instruments (and wordless singers): a rest does
      if (!cur || (singer ? lineClosed : gap >= CONFIG.restBeats * beat - 1e-6)) { cur = { start: n.start, end }; out.push(cur); }
      else cur.end = Math.max(cur.end, end);
      lineClosed = singer && !!n.lyricLineEnd;
    }
    return out;
  };
  /**
   * Where a preview that starts at `from` begins and ends: { start, end, note } or { error }.
   * start can move forward to just before the next phrase when the cursor is in a long rest.
   */
  TP.rangeFor = function (t, from) {
    const s = S(), B = D.barTicks(), beat = D.beatTicks(), songEnd = s.songTicks();
    const sec = (s.song.sections || []).find(x => from >= x.start * B && from < (x.start + x.length) * B);
    const secEnd = sec ? (sec.start + sec.length) * B : songEnd;
    const cap = Math.min(songEnd, from + CONFIG.maxBars * B);
    if (t.type === 'drums' || t.type === 'audio') {
      if (!(t.clips || []).some(c => c.start + c.len > from)) return { error: 'This track has nothing more to play after the cursor.' };
      return { start: from, end: Math.min(secEnd > from ? secEnd : cap, cap) };
    }
    const phrase = TP.phrasesOf(t).find(p => p.end > from + 0.01);
    if (!phrase) return { error: 'This track has no notes after the cursor. Move the cursor (click the bar in the arrangement) and press ▶ again.' };
    let start = from, note = '';
    if (phrase.start - from > CONFIG.leadInBars * B) {
      start = Math.max(from, Math.floor(phrase.start / B) * B - CONFIG.leadInBars * B);
      note = ' · the track is silent at the cursor: starting at bar ' + (Math.floor(start / B) + 1);
    }
    let end = phrase.end;
    // an instrument that never rests: the end of its section, never more than maxBars
    if (!isSinger(t) && end - start > CONFIG.maxBars * B) end = Math.min(end, secEnd > start + B ? secEnd : start + CONFIG.maxBars * B, start + CONFIG.maxBars * B);
    end = Math.min(songEnd, Math.max(end, start + beat) + CONFIG.tailBeats * beat);
    return { start, end, note };
  };

  /* ---------------------------------------------------------- CURSOR ---- */
  /** The playback cursor in song ticks (in PAT mode: where the looped pattern is in the song) */
  TP.cursorTick = function () {
    const a = A(), app = D.app;
    let tick = a.playing ? a.getTick() : (a.stopTick || 0);
    if (a.patternMode) tick += app.patPreview ? (app.previewOffset || 0) : (D.notation.patternPlace ? D.notation.patternPlace() : 0);
    return Math.max(0, Math.floor(tick));
  };
  function savePat() {
    const a = A();
    if (!TP.pat) TP.pat = { on: !!a.patternMode, stopTick: a.stopTick || 0 };
    a.patternMode = false;
  }
  function restorePat(songTick) {
    const a = A(), p = TP.pat;
    TP.pat = null;
    if (p && p.on) { a.patternMode = true; a.stopTick = p.stopTick; }
    else if (songTick !== undefined) a.stopTick = songTick;
    D.app.syncTransport();
  }

  /* ----------------------------------------------------------- ACTIONS -- */
  const busy = () => D.trackFreeze?.busy || D.guidedExport?.busy || D.liveRecording?.busy?.() || S().rendering || D.app.recording;

  /** ▶ — start the preview of the selected track at the cursor (or continue after ❚❚) */
  TP.play = function () {
    const s = S(), a = A(), app = D.app, t = s.selTrack();
    if (!t) return D.toast('Choose a track first.');
    if (busy()) return D.toast('Finish recording, rendering or exporting first.');
    if (TP.state === 'playing') return;
    if (a.preparing && !a.audition) return D.toast('⏳ The song is getting ready… press ■ first.');
    let from, end, ids, note = '';
    if (TP.state === 'paused' && TP.trackId === t.id && TP.cursorTick() === TP.pausedCursor) {
      from = TP.pausedAt; end = TP.end; ids = TP.ids;
    } else {
      const cursor = TP.cursorTick(), r = TP.rangeFor(t, cursor);
      if (r.error) return D.toast(r.error);
      ids = TP.groupOf(t); from = r.start; end = r.end; note = r.note;
      TP.trackId = t.id; TP.ids = ids; TP.from = from; TP.end = end;
    }
    if (from >= end - 0.5) { TP.state = 'idle'; return TP.play(); }
    if (app.patPreview) app.stopViewPattern();
    internal = true;
    if (a.playing || a.preparing) a.stop();
    internal = false;
    savePat();
    TP.state = 'playing';
    const B = D.barTicks();
    D.toast('▶ ' + (ids.length > 1 ? t.name + ' + ' + (ids.length - 1) + ' choir voice(s)' : t.name) + ' · bars ' + (Math.floor(from / B) + 1) + '–' + Math.ceil(end / B) + note);
    a.play(Math.floor(from), { audition: { trackIds: ids, from: TP.from, endTick: end } });
    TP.sync();
  };
  /** ❚❚ — pause: the place is kept, ▶ continues from it */
  TP.pause = function () {
    const a = A();
    if (TP.state !== 'playing') return;
    const at = a.playing ? a.getTick() : TP.from;
    internal = true;
    a.stop();
    internal = false;
    TP.state = 'paused'; TP.pausedAt = Math.max(TP.from, Math.floor(at));
    restorePat(TP.pausedAt);
    TP.pausedCursor = TP.cursorTick();
    TP.sync();
  };
  /** ■ — stop: the cursor goes back to where the preview started */
  TP.stop = function () {
    const a = A();
    internal = true;
    if (a.playing || a.preparing) a.stop({ flush: true });
    internal = false;
    const was = TP.state;
    TP.state = 'idle';
    if (was !== 'idle') restorePat(TP.from);
    D.bus.emit('transport', { playing: false, seek: true });
    TP.sync();
  };

  /* ---------------------------------------------- OTHER CONTROLS -------- */
  // The big ▶ / ■, Space, a seek, the end of the phrase or an error: the preview is over.
  D.bus.on('transport', () => {
    if (internal) return;
    const a = A();
    if (TP.state === 'playing' && !a.playing && !a.preparing) { TP.state = 'idle'; restorePat(); }
    else if (TP.state === 'paused' && (a.playing || a.preparing) && !a.audition) TP.state = 'idle';
    TP.sync();
  });
  // another track was chosen: a paused preview of the old track is forgotten
  D.bus.on('selection', () => { if (TP.state === 'paused' && S().sel.trackId !== TP.trackId) { TP.state = 'idle'; TP.sync(); } });

  /* ---------------------------------------------------------------- UI -- */
  /** Buttons in the Score toolbar, next to the track list (views/notation.js) */
  TP.tools = function (box) {
    const t = S().selTrack(), el = D.el;
    const group = el('div', { class: 'mini-transport track-preview', 'data-help': 'Play ONLY this track, from the playback cursor to the end of its phrase. The big Play button plays the whole song.' }, [
      el('button', { class: 'mt-btn play', id: 'tpPlay', 'aria-label': 'Play this track', 'data-help': 'Play this track from the playback cursor to the end of the phrase (singers: only the phrases you changed are sung again)', onclick: () => TP.play() }, '▶'),
      el('button', { class: 'mt-btn', id: 'tpPause', 'aria-label': 'Pause this track', 'data-help': 'Pause — ▶ continues from here', onclick: () => TP.pause() }, '❚❚'),
      el('button', { class: 'mt-btn', id: 'tpStop', 'aria-label': 'Stop this track', 'data-help': 'Stop — back to where the track started playing', onclick: () => TP.stop() }, '■'),
      TP.choirApplies(t) ? el('button', {
        class: 'mt-btn', id: 'tpChoir', 'aria-label': 'Choir together or alone',
        'data-help': TP.choirMode() === 'alone' ? 'Now: only this voice. Click to hear the choir together' : 'Now: the choir together. Click to hear only this voice',
        onclick: () => TP.setChoirMode(TP.choirMode() === 'alone' ? 'together' : 'alone')
      }, TP.choirMode() === 'alone' ? '👤 Alone' : '👥 Choir') : null,
      el('span', { class: 'mt-label', id: 'tpLabel' }, '♪ Track')
    ]);
    box.appendChild(group);
    TP.sync();
  };
  /** Buttons follow the state (▶ lit while playing, ⏳ while the singers are getting ready) */
  TP.sync = function () {
    const play = document.getElementById('tpPlay'), pause = document.getElementById('tpPause'), label = document.getElementById('tpLabel');
    if (!play) return;
    const a = A(), playing = TP.state === 'playing', waiting = playing && a.preparing && !a.playing;
    const text = waiting ? '⏳' : '▶';
    if (play.textContent !== text) play.textContent = text;
    play.classList.toggle('playing', playing);
    if (pause) pause.classList.toggle('playing', TP.state === 'paused');
    if (label) {
      const B = D.barTicks();
      const l = TP.state === 'idle' ? '♪ Track' : (TP.state === 'paused' ? '❚❚ ' : '♪ ') + (Math.floor(TP.from / B) + 1) + '–' + Math.ceil(TP.end / B);
      if (label.textContent !== l) label.textContent = l;
    }
  };
})(window.SDAW);
