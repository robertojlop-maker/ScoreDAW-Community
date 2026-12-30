/* =============================================================================
 *  APP.JS — application bootstrap and glue
 *  -----------------------------------------------------------------------------
 *  - UI scaling (CONFIG.ui: fit to window or manual, Ctrl +/-/0)
 *  - Menus, file (new / open / save / autosave), undo / redo
 *  - Transport (play, stop, record, loop, metronome) + LCD
 *  - Tempo / key / scale controls
 *  - Editor view switching (F2..F7) and per-view toolbars
 *  - Keyboard shortcuts with focus zones (notation typing vs PC piano)
 *  - Contextual help bar, welcome screen, help window, dialogs, toast
 *  - Animation loop (playhead, meters, fretboard highlights)
 * ============================================================================= */

(function (SDAW) {
  'use strict';
  const { $, $$, el } = SDAW;

  const app = {
    scale: 1,
    view: 'scoretab',
    recording: false,
    focusZone: 'other',     // 'notation' | 'pianoroll' | 'input' | 'other'
    mode: CONFIG.ui.startMode
  };
  SDAW.app = app;

  /* ================================================== UI SCALING ===== */
  app.applyScale = function () {
    const U = CONFIG.ui;
    const vw = window.innerWidth, vh = window.innerHeight;
    let sc = U.scaleMode === 'fit' ? Math.min(vw / U.designWidth, vh / U.designHeight) : U.manualScale;
    sc = SDAW.clamp(sc, U.minScale, U.maxScale);
    app.scale = sc;
    const appEl = $('#app');
    // the app fills the window: its logical size = window / scale
    appEl.style.width = (vw / sc) + 'px';
    appEl.style.height = (vh / sc) + 'px';
    appEl.style.transform = `scale(${sc})`;
    $('#scaleLabel').textContent = U.scaleMode === 'fit' ? 'Auto' : Math.round(sc * 100) + '%';
    $('#statusRate').textContent = 'UI ' + Math.round(sc * 100) + '%  ·  ' + vw + '×' + vh;
    SDAW.bus.emit('layout');
  };
  app.changeScale = function (dir) {
    const U = CONFIG.ui;
    if (dir === 0) { U.scaleMode = 'fit'; }
    else { U.manualScale = SDAW.clamp((U.scaleMode === 'fit' ? app.scale : U.manualScale) + dir * U.scaleStep, U.minScale, U.maxScale); U.scaleMode = 'manual'; }
    localStorage.setItem('scoredaw.scale', JSON.stringify({ mode: U.scaleMode, value: U.manualScale }));
    app.applyScale();
  };

  /* ======================================================== MODES ===== */
  app.setMode = function (mode) {
    app.mode = mode;
    document.body.classList.toggle('mode-simple', mode === 'simple');
    document.body.classList.toggle('mode-pro', mode === 'pro');
    $('#btnSimple').classList.toggle('active', mode === 'simple');
    $('#btnPro').classList.toggle('active', mode === 'pro');
    localStorage.setItem('scoredaw.mode', mode);
    SDAW.bus.emit('layout');
  };

  /* ======================================================== VIEWS ===== */
  app.showView = function (v) {
    v=SDAW.workspaces.resolve(v);
    app.view = v;
    if (app.wakeFrame) app.wakeFrame();
    $$('#editorTabs .tab').forEach(b => b.classList.toggle('active', b.dataset.view === v));
    $$('#editorBody .view').forEach(n => n.classList.remove('active'));
    const id = (v === 'score' || v === 'tab' || v === 'scoretab') ? 'view-notation' : 'view-' + v;
    $('#' + id).classList.add('active');
    if (id === 'view-notation') SDAW.notation.mode = v;
    app.renderEditor();
  };

  /* ============================================ EDITOR MINI TRANSPORT === *
   *  ⏮ ▶ ■ inside the editor toolbar: plays ONLY the current pattern in a
   *  loop (to try it before / without playing the song). Shift+Space too.  */

  /** Pattern shown by the current editor view */
  app.viewPattern = function () {
    const s = SDAW.store, v = app.view;
    if (v === 'pattern') return SDAW.pattern.current();
    if (v === 'pianoroll') return SDAW.pianoroll.current();
    if (['score', 'tab', 'scoretab'].includes(v)) {
      const t = s.selTrack(), c = s.clipAt(t, s.sel.cursor);
      if (c && c.kind === 'pattern') return s.pattern(c.patternId);
      return SDAW.pianoroll.current();
    }
    return null;
  };
  app.patPreview = false;       // true while the editor transport is playing
  let songTickBeforePreview = 0;
  app.previewOffset = 0;        // song position of the previewed block (for the score playhead)

  app.playViewPattern = function (fromStart) {
    const A = SDAW.audio, s = SDAW.store;
    if (A.playing && app.patPreview && !fromStart) { app.stopViewPattern(); return; }
    const p = app.viewPattern();
    if (!p) return SDAW.toast('No pattern here yet — write some notes or create a pattern first');
    if (!app.patPreview) songTickBeforePreview = A.getTick();
    if (A.playing || A.preparing) A.stop();
    s.sel.patternId = p.id;
    const t = s.selTrack(), c = t && t.clips.find(x => x.patternId === p.id && s.sel.cursor >= x.start && s.sel.cursor < x.start + x.len) || (t && t.clips.find(x => x.patternId === p.id));
    app.previewOffset = c ? c.start : 0;
    app.patPreview = true;
    A.patternMode = true;
    A.stopTick = 0;
    A.play(0);
    app.syncTransport(); syncMini();
  };
  app.stopViewPattern = function (flush) {
    const A = SDAW.audio;
    if (A.playing || A.preparing) A.stop();
    if (app.patPreview) { app.patPreview = false; A.patternMode = false; A.stopTick = songTickBeforePreview; }
    if (flush) A.flushEffectTails();
    app.syncTransport(); syncMini();
  };
  app.rewindViewPattern = function () {
    if (SDAW.audio.playing && app.patPreview) app.playViewPattern(true);
    else SDAW.toast('Back to the start of the pattern');
  };

  function miniTransport() {
    const p = app.viewPattern();
    const playing = SDAW.audio.playing && app.patPreview;
    return el('div', { class: 'mini-transport', 'data-help': 'Plays ONLY this pattern in a loop, to try it before adding it to the song (Shift+Space). The big Play button at the top plays the whole song.' }, [
      el('button', { class: 'mt-btn', 'data-help': 'Back to the start of the pattern', onclick: () => app.rewindViewPattern() }, '⏮'),
      el('button', { class: 'mt-btn play' + (playing ? ' playing' : ''), id: 'mtPlay', 'data-help': 'Play / pause this pattern only (Shift+Space)', onclick: () => app.playViewPattern() }, playing ? '❚❚' : '▶'),
      el('button', { class: 'mt-btn', 'data-help': 'Stop the pattern', onclick: () => app.stopViewPattern(true) }, '■'),
      el('span', { class: 'mt-label' }, p ? '⟳ ' + p.name : 'no pattern')
    ]);
  }
  function syncMini() {
    const b = $('#mtPlay'); if (!b) return;
    const playing = SDAW.audio.playing && app.patPreview;
    b.textContent = playing ? '❚❚' : '▶';
    b.classList.toggle('playing', playing);
  }

  app.renderEditor = function () {
    if (SDAW.cancelRender) SDAW.cancelRender('editor');   // drawn now: a redraw already waiting for the next frame is not needed
    const v = app.view;
    const resolved=SDAW.workspaces.resolve(v);
    if(resolved!==v)return app.showView(resolved);
    const tools = $('#editorTools');
    tools.innerHTML = '';
    if (v !== 'wave' && v !== 'mixer' && v !== 'instrument') $('#editorMini').replaceChildren(miniTransport()); else $('#editorMini').replaceChildren();
    if (v==='wave') SDAW.workspaces.wave(tools);
    else if (v === 'pattern') { SDAW.pattern.render(); SDAW.pattern.tools(tools); }
    else if (v === 'pianoroll') { SDAW.pianoroll.render(); SDAW.pianoroll.tools(tools); }
    else if (v === 'mixer') { SDAW.mixer.render(); SDAW.mixer.tools(tools); }
    else if (v === 'instrument') { SDAW.instrumentView.render(); SDAW.instrumentView.tools(tools); }
    else { SDAW.notation.render(); SDAW.notation.tools(tools); }
  };

  /* ==================================================== TRANSPORT ===== */
  app.cueSong = function (tick) {
    if (SDAW.liveRecording?.session) return SDAW.toast('Finish recording before changing the playhead.');
    const A = SDAW.audio;
    if (app.patPreview) app.stopViewPattern();
    if (A.patternMode) {
      A.patternMode = false;
      app.syncTransport();
    }
    if (A.loop.on && A.loop.end !== null && (tick < A.loop.start || tick >= A.loop.end)) {
      A.loop = { on: false, start: 0, end: null };
      app.syncTransport();
      SDAW.arrange.render();
    }
    A.seek(tick);
  };
  app.rewindSong = function () {
    app.cueSong(0);
    // A paused transport does not auto-scroll, so reveal the start explicitly.
    const scroll = $('#arrScroll');
    if (scroll) scroll.scrollLeft = 0;
    SDAW.arrange.updatePlayhead(0);
    updateLcd(0);
    if (['score', 'tab', 'scoretab'].includes(app.view)) SDAW.notation.updatePlayhead(0);
    if (app.view === 'pattern') SDAW.pattern.updatePlayhead(0);
  };
  app.togglePlay = function () {
    if (SDAW.trackFreeze?.busy || SDAW.guidedExport?.busy) return SDAW.toast('Wait for rendering or export to finish.');
    if (app.patPreview) app.stopViewPattern();
    if (SDAW.audio.playing && SDAW.audio.ctx?.state !== 'running') {
      SDAW.audio.resumeOutput()?.then(ok => {
        if (!ok && SDAW.audio.playing) { app.pause(); SDAW.toast('Check the audio output and press Play again.'); }
      });
      return;
    }
    // ▶ pressed again while the real instruments / Voz Viva phrases are still loading: keep waiting
    // (Roberto, 2026-12-12: a second press used to cancel the wait, so Play needed three presses).
    // ❚❚ Pause and ■ Stop still cancel the wait.
    if (SDAW.audio.preparing) return SDAW.toast('⏳ Getting the instruments ready… the song starts by itself in a moment (■ Stop cancels).');
    if (SDAW.audio.playing) app.pause();
    else SDAW.audio.play(Math.floor(SDAW.audio.stopTick || 0));
  };
  app.pause = function () {
    if (app.patPreview) app.stopViewPattern();
    else if (SDAW.audio.playing || SDAW.audio.preparing) SDAW.audio.stop();
  };
  app.stop = function () {
    if (app.patPreview) { app.stopViewPattern(true); return; }
    SDAW.audio.stop({ flush: true });
    SDAW.audio.stopTick = 0;
    app.recording = false;
    app.syncTransport();
    SDAW.bus.emit('transport', { playing: false });
  };
  app.toggleRecord = async function () {
    if (SDAW.trackFreeze?.busy || SDAW.guidedExport?.busy) return SDAW.toast('Wait for rendering or export to finish.');
    if (SDAW.liveRecording?.busy()) { await SDAW.liveRecording.stop(); return; }
    const selected=SDAW.store.selTrack();
    if(!app.recording&&selected?.type==='audio'&&!selected.frozen)return SDAW.liveRecording.open(selected);
    app.recording = !app.recording;
    const armed = SDAW.recorder.armedTrack();
    if (app.recording && armed) {
      // audio take: open the input first, then roll the transport
      const ok = await SDAW.recorder.start();
      if (!ok) { app.recording = false; app.syncTransport(); return; }
      if (!SDAW.audio.playing) app.togglePlay();
      app.syncTransport();
      SDAW.toast('🎙 Recording audio on "' + armed.name + '" — press R or Stop to finish');
      return;
    }
    if (!app.recording && SDAW.recorder.take) await SDAW.recorder.stop();
    if (app.recording && !SDAW.audio.playing) app.togglePlay();
    app.syncTransport();
    SDAW.toast(app.recording ? 'Recording on the selected track — play the PC keys, piano, fretboard or MIDI keyboard' : 'Recording stopped');
  };
  app.toggleLoop = function () {
    if (SDAW.liveRecording?.session) return SDAW.toast('Finish live recording before changing the loop.');
    SDAW.audio.loop = { on: !SDAW.audio.loop.on, start: 0, end: null };
    app.syncTransport();
    SDAW.arrange.render();
  };
  app.syncTransport = function () {
    // ⏳ while ▶ waits for the real instruments / Voz Viva (the song starts by itself when they are ready)
    const prep = !SDAW.audio.playing && !!SDAW.audio.preparing;
    $('#btnPlay').classList.toggle('playing', SDAW.audio.playing);
    $('#btnPlay').classList.toggle('preparing', prep);
    $('#btnPlay').textContent = SDAW.audio.playing ? '❚❚' : prep ? '⏳' : '▶';
    $('#btnPlay').title = prep ? 'Loading the instruments… the song starts by itself' : '';
    $('#btnPause').disabled = !(SDAW.audio.playing || SDAW.audio.preparing);
    document.body.classList.toggle('notes-recording',!!app.recording);
    $('#btnRec').classList.toggle('on', app.recording);
    $('#btnRec').classList.toggle('audio', !!SDAW.recorder.take);
    $('#btnLoop').classList.toggle('on', SDAW.audio.loop.on);
    $('#btnLoop').setAttribute('aria-pressed', String(SDAW.audio.loop.on));
    $('#btnMetronome').classList.toggle('on', CONFIG.audio.metronome);
    const pm = $('#btnPatMode');
    pm.textContent = SDAW.audio.patternMode ? 'PAT' : 'SONG';
    pm.classList.toggle('pat', SDAW.audio.patternMode);
  };
  app.togglePatternMode = function () {
    if (SDAW.liveRecording?.session) return SDAW.toast('Finish live recording before changing playback mode.');
    SDAW.audio.setPatternMode(!SDAW.audio.patternMode);
    app.syncTransport();
    const p = SDAW.store.selPattern();
    SDAW.toast(SDAW.audio.patternMode ? 'PATTERN mode: looping "' + (p ? p.name : '—') + '"' : 'SONG mode: playing the whole arrangement');
  };

  function updateLcd(tick) {
    const song = SDAW.store.song;
    // 0.1.67 · PAT mode: the clock shows the bar of the SONG where the looped pattern is (Roberto,
    // 2026-12-25), like the score's playback line, not the bar inside the pattern (it used to say Bar 1)
    if (SDAW.audio.patternMode) tick += app.patPreview ? (app.previewOffset || 0) : (SDAW.notation.patternPlace ? SDAW.notation.patternPlace() : 0);
    const sec = tick * 60 / song.tempo / CONFIG.grid.ticksPerBeat;
    const t = Math.floor(tick);
    // write only what changed (a text write makes the browser lay out the page again)
    const time = SDAW.formatTime(sec);
    const bars = SDAW.audio.preparing
      ? 'Loading ' + Math.floor((performance.now() - SDAW.audio.prepStarted) / 1000) + ' s'
      : 'Bar ' + SDAW.posText(t);
    const lt = $('#lcdTime'), lb = $('#lcdBars');
    if (lt.textContent !== time) lt.textContent = time;
    if (lb.textContent !== bars) lb.textContent = bars;
  }

  /* ================================================= SONG PARAMS ===== */
  function bindParams() {
    const keySel = $('#inKey');
    SDAW.NOTE_NAMES.forEach(n => keySel.appendChild(el('option', { value: n }, n)));
    $('#inTempo').addEventListener('change', e => {
      const v = SDAW.clamp(+e.target.value || 120, CONFIG.transport.minTempo, CONFIG.transport.maxTempo);
      e.target.value = v;
      const was = SDAW.audio.playing, at = SDAW.audio.getTick();
      if (was) SDAW.audio.stop();
      SDAW.store.mutate('Tempo', song => { song.tempo = v; });
      if (was) SDAW.audio.play(Math.floor(at));
    });
    // drag on the tempo box to change it
    $('#inTempo').addEventListener('wheel', e => { e.preventDefault(); e.target.value = +e.target.value + (e.deltaY < 0 ? 1 : -1); e.target.dispatchEvent(new Event('change')); });
    keySel.addEventListener('change', e => SDAW.store.mutate('Key', song => { song.key = e.target.value; song.keyFixed = true; }));
    const meter = $('#inMeter');
    SDAW.TIME_SIGS.forEach(([n, d]) => meter.appendChild(el('option', { value: n + '/' + d }, n + '/' + d)));
    meter.addEventListener('change', e => { const [n, d] = e.target.value.split('/').map(Number); app.changeTimeSig(n, d); });
    $('#inScale').addEventListener('change', e => SDAW.store.mutate('Scale', song => { song.scale = e.target.value; song.keyFixed = true; }));
  }
  function syncParams() {
    const song = SDAW.store.song;
    $('#inTempo').value = song.tempo;
    $('#inKey').value = song.key;
    $('#inScale').value = song.scale;
    const ts = SDAW.timeSig(song); $('#inMeter').value = ts.num + '/' + ts.den;
  }

  /**
   * Change the time signature. An empty song changes at once; a song with
   * blocks asks how: keep the music in time (bar lines move) or keep each
   * bar (every bar is cut / padded to the new length).
   */
  app.changeTimeSig = function (num, den) {
    const s = SDAW.store, cur = SDAW.timeSig();
    if (cur.num === num && cur.den === den) return;
    const was = SDAW.audio.playing; if (was) SDAW.audio.stop();
    const hasContent = s.song.tracks.some(t => t.clips.length);
    const apply = (mode) => {
      s.setTimeSig(num, den, mode);
      SDAW.audio.stopTick = 0;
      if (!SDAW.is44()) SDAW.toast('Time signature ' + num + '/' + den + ' — note: Auto Generate writes in 4/4 only');
      syncParams();
    };
    if (!hasContent) { apply('time'); return; }
    const close = () => { back.remove(); syncParams(); };
    const choice = (label, help, mode) => el('button', { class: 'btn', style: { display: 'block', width: '100%', textAlign: 'left', margin: '8px 0', padding: '12px' },
      onclick: () => { back.remove(); apply(mode); } }, [el('b', {}, label), el('div', { style: { fontSize: '12.5px', color: 'var(--text-dim)', marginTop: '4px', whiteSpace: 'normal' } }, help)]);
    const back = el('div', { class: 'modal-back', onmousedown: e => { if (e.target === back) close(); } }, [
      el('div', { class: 'modal', style: { width: '540px' } }, [
        el('h3', { style: { marginTop: 0 } }, 'Change time signature ' + cur.num + '/' + cur.den + ' → ' + num + '/' + den),
        choice('Keep each bar (recommended for written music)', 'Every bar keeps its notes and its number. Bars get shorter (notes past the new end are removed) or longer (silence is added). Sections and repeats stay on their bars.', 'bars'),
        choice('Keep the music in time', 'Nothing moves in time — only the bar lines move. Sections and repeats are re-counted to the nearest new bar.', 'time'),
        el('div', { style: { display: 'flex', justifyContent: 'flex-end' } }, [el('button', { class: 'btn', onclick: close }, 'Cancel')])
      ])
    ]);
    $('#modalRoot').appendChild(back);
  };

  /* ========================================================= FILE ===== */
  /**
   * Save the project as a .sdaw.json file (recorded / imported samples are embedded in it).
   * The result is reported honestly: saved, cancelled (nothing written), or failed (the
   * previous file is unchanged). Chrome / Edge / Windows: "Save as" dialog of the system
   * (File System Access API) — the file is replaced only when the new one is complete;
   * Ctrl+S saves again into the same file. Other browsers: a download.
   * Returns true when the file was written.
   */
  app.saveFile = async function (saveAs) {
    if (SDAW.desktop && SDAW.desktop.on) await SDAW.desktop.collectStates();     // plugin settings go into the project
    const song = SDAW.store.song;
    let pack;
    try { pack = await SDAW.samples.exportForSave(song); }
    catch (e) { SDAW.toast('⚠ Not saved: the samples of the project could not be read (' + e.message + ')'); return false; }
    if (pack.missing.length) {
      const names = pack.missing.slice(0, 6).join(', ') + (pack.missing.length > 6 ? '…' : '');
      if (!window.confirm(pack.missing.length + ' sample(s) of this project are not on this computer and cannot be put in the file:\n' + names + '\n\nSave the project without them?')) { SDAW.toast('Not saved'); return false; }
    }
    const text = JSON.stringify(Object.assign({}, song, { embeddedSamples: pack.list }));
    const savedJson = JSON.stringify(song);           // 0.1.66 · what "saved" means for the unsaved-changes mark
    const name = SDAW.fileSafe(song.title, 'song') + '.sdaw.json';   // 0.1.66 · accents and ñ are kept
    const note = pack.missing.length ? ' · ⚠ without ' + pack.missing.length + ' missing sample(s)' : (pack.list.length ? ' · ' + pack.list.length + ' sample(s) inside' : '');
    if (window.showSaveFilePicker) {
      try {
        // 0.1.66 · the file belongs to the opened project (store.projectSerial). Before, it was tied to the
        // song object, which Undo / Redo replace, so Ctrl+S asked for a file again after any undo.
        let h = !saveAs && app.fileHandle && app.fileHandleProject === SDAW.store.projectSerial ? app.fileHandle : null;
        if (!h) h = await window.showSaveFilePicker({ suggestedName: name, types: [{ description: 'ScoreDAW project', accept: { 'application/json': ['.json'] } }] });
        SDAW.toast('Saving…');
        const w = await h.createWritable();           // writes a temporary copy: the old file stays until close()
        try { await w.write(text); await w.close(); } catch (err) { try { await w.abort(); } catch (e2) { /* already closed */ } throw err; }
        app.fileHandle = h; app.fileHandleProject = SDAW.store.projectSerial;
        app.markSaved(savedJson);
        SDAW.toast('💾 Project saved: ' + h.name + note);
        return true;
      } catch (err) {
        if (err && err.name === 'AbortError') { SDAW.toast('Save cancelled — nothing was written'); return false; }
        if (!(err && (err.name === 'SecurityError' || err.name === 'NotAllowedError' || err instanceof TypeError))) {
          SDAW.toast('⚠ Could not save: ' + (err && err.message) + ' — the previous file is unchanged'); return false;
        }
        // the dialog is not allowed here: fall back to a download
      }
    }
    const blob = new Blob([text], { type: 'application/json' });
    const a = el('a', { href: URL.createObjectURL(blob), download: name });
    const result = SDAW.desktop && SDAW.desktop.on && SDAW.desktop.waitDownload ? SDAW.desktop.waitDownload(name) : null;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    if (!result) { app.markSaved(savedJson); SDAW.toast('⇩ Project downloaded: ' + name + note + ' (see the browser downloads)'); return true; }
    const r = await result;                         // Windows: the "Save as" dialog answers
    if (r.state === 'completed') { app.markSaved(savedJson); SDAW.toast('💾 Project saved: ' + (r.path || name) + note); return true; }
    if (r.state === 'cancelled') { SDAW.toast('Save cancelled — nothing was written'); return false; }
    if (r.state === 'unknown') { app.markSaved(savedJson); SDAW.toast('⇩ Project sent to the "Save as" dialog: ' + name + note); return true; }   // ScoreDAW.exe older than this version
    SDAW.toast('⚠ Could not save: ' + (r.reason || 'write error') + ' — the previous file is unchanged'); return false;
  };
  /**
   * File → Open. 0.1.66 · asks first when the current project has unsaved changes (Save / Don't save /
   * Cancel). The file dialog needs a recent click: after a slow "Save as" a small window asks for it.
   */
  app.openFile = async function () {
    if (!(await app.guardUnsaved('open another project'))) return;
    if (!navigator.userActivation || navigator.userActivation.isActive) $('#fileOpen').click();
    else SDAW.confirm('Open a project', 'Your project was saved. Choose the project to open.', 'Open…', () => $('#fileOpen').click());
  };
  /**
   * The ONE loader of project files (File → Open, and a .sdaw.json opened with ScoreDAW.exe):
   * checks the structure and the version, restores the embedded samples, and only then replaces
   * the current project (which stays open when the file cannot be opened).
   */
  app.openProjectText = async function (text, name) {
    let song;
    try { song = JSON.parse(text); } catch (e) { throw new Error('this is not a ScoreDAW project (' + e.message + ')'); }
    const bad = SDAW.validateProject(song);
    if (bad) throw new Error(bad);
    const emb = song.embeddedSamples || []; delete song.embeddedSamples;
    SDAW.migrateSong(SDAW.deepCopy(song));          // a test conversion: errors here leave the current project open
    if (app.busyRecording()) throw new Error('finish recording, importing or saving your take first');
    if (emb.length) await SDAW.samples.importEmbedded(emb);
    // 0.1.66 · loadSong can refuse (recording): then nothing changes and no "Opened" message is shown
    // (before, the toast said "Opened" and Ctrl+S lost its file although the old project stayed open)
    if (app.loadSong(song) === false) throw new Error('finish recording, importing or saving your take first');
    SDAW.toast('Opened: ' + (name || song.title || 'project') + (emb.length ? ' · ' + emb.length + ' sample(s) restored' : ''));
    return song;
  };
  function onFileChosen(e) {
    const f = e.target.files[0]; if (!f) return;
    e.target.value = '';
    f.text().then(text => app.openProjectText(text, f.name)).catch(err => SDAW.toast('⚠ Could not open ' + f.name + ': ' + err.message + ' — the current project is still open'));
  }
  /** A recording (or a take waiting to be saved) is in progress: no other song can be opened now */
  app.busyRecording = () => !!(SDAW.liveRecording?.busy() || SDAW.recorder.take || SDAW.recStudio?.rec || app.recording || SDAW.recorder.failedTake);
  app.loadSong = function (song, keepUndo) {
    if (app.busyRecording()) {
      SDAW.toast('Finish recording, importing or saving your take before opening another song.');
      return false;
    }
    if (app.patPreview) app.stopViewPattern();
    if (SDAW.audio.playing || SDAW.audio.preparing) SDAW.audio.stop();
    if (!keepUndo) app.fileHandle = null;            // Ctrl+S of another project asks for a file again
    SDAW.audio.patternMode = false;
    SDAW.audio.stopTick = 0;
    SDAW.audio.loop = { on: false, start: 0, end: null };
    SDAW.store.load(song, keepUndo);
    // 0.1.66 · a song that was just opened or created has no unsaved changes. A song that replaces the
    // current one inside the same project (keepUndo: Auto Generate Full Song, one undo step) keeps the mark.
    if (!keepUndo) app.markSaved(JSON.stringify(SDAW.store.song));
    else app.updateDirty();
    // Warm the JS lead and its accompaniment without scheduling any notes.
    const rig = SDAW.guitarRig, audio = SDAW.audio;
    if (rig?.ok() && !audio.offline && song.tracks.some(t => {
      if (t.mute || !t.clips?.length || !rig.active(t) || !['lespaul','jsHH'].includes(rig.model(t))) return false;
      const s=rig.settings(t);
      return s.singingLead > 0 || rig.jsLeadPresets().some(p=>Object.keys(p.diff).every(k=>s[k]===p.diff[k]));
    })) {
      // Fetch the DI bank in parallel with graph creation, starting with the first bar.
      if (song.gen?.jsTheme && window.GL?.assetsAvailable?.()) {
        for (const t of song.tracks) if (!t.mute && t.clips?.length && rig.active(t))
          rig.preload(t)?.catch(() => {});
      }
      setTimeout(() => {
      if (SDAW.store.song !== song || audio.offline || audio.playing || audio.preparing) return;
      try {
        audio.init();
        const active=song.tracks.filter(t=>!t.mute && t.clips?.length);
        Promise.allSettled(active.map(t=>rig.active(t)?rig.whenReady(t):SDAW.bass?.whenReady(t)));
      } catch (error) { console.warn('Lead preload deferred to Play',error); }
      },0);
    }
    syncParams();
    app.syncTransport();
  };

  /**
   * The track a song opens on (app start, a new or generated song), in this order:
   *   1. the Lead Guitar          2. the instrument that plays the melody (not a singer)
   *   3. a piano                  4. the drums / percussion          5. the first track
   * and the editor tab that fits it: drums → Pattern, guitar → Score + Tab, others → Score.
   */
  app.defaultTrack = function (song) {
    song = song || SDAW.store.song;
    const tracks = song.tracks || [];
    let specs = null;
    try { specs = song.gen?.by === 'songgen' && SDAW.songgen ? SDAW.songgen.styleOf(song.gen.opts).tracks : null; } catch (e) { specs = null; }
    const specOf = t => specs && specs.find(sp => sp.id === t.styleTrack);
    const isVoice = t => /vocal|choir|coro|voz|voice/i.test(t.name + ' ' + (t.instrument || '')) || ['vocal', 'choir'].includes(specOf(t)?.role);
    const role = t => SDAW.autogen ? SDAW.autogen.autoRole(t, song) : '';
    const isLead = t => specOf(t)?.lead || (specs ? false : /lead/i.test(t.name));
    // chamber music: the lead instrument chosen in the Classical panel
    let chamberLead = song.gen?.opts?.chamber?.lead || null;
    if (SDAW.STYLES[song.gen?.opts?.genre]?.classical && SDAW.classical) {
      // chamber / orchestral styles: the lead of the arranger (Romantic, Symphonic) or of the Classical panel
      const options = SDAW.deepCopy(song.gen.opts), style = SDAW.songgen.styleOf(options), engine = SDAW.songgen.chamberEngine(style);
      if (engine) engine.prepare(options, style);
      chamberLead = engine ? engine.settings(options, style).lead : SDAW.classical.settings(options, style).lead;
    }
    return tracks.find(t => t.type === 'guitar' && isLead(t))
      || tracks.find(t => t.type === 'guitar' && /lead guitar/i.test(t.name))
      || (chamberLead && tracks.find(t => t.styleTrack === chamberLead))
      || tracks.find(t => t.type !== 'drums' && !isVoice(t) && (isLead(t) || specOf(t)?.role === 'melody'))
      || tracks.find(t => t.type !== 'drums' && t.type !== 'bass' && !isVoice(t) && !specs && role(t) === 'melody')
      // no lead line in the band (funk, some Latin grooves): the horn section plays the melodic riffs
      || tracks.find(t => !isVoice(t) && ['horns', 'counter'].includes(specOf(t)?.role))
      || tracks.find(t => /piano/i.test(t.name + ' ' + (t.instrument || '')))
      || tracks.find(t => t.type === 'drums')
      || tracks[0] || null;
  };
  /** select the default track of the song and open the editor tab that fits it */
  app.selectDefaultTrack = function () {
    const s = SDAW.store, track = app.defaultTrack(s.song);
    if (!track) return false;
    s.selectTrack(track.id);
    SDAW.input.followTrack?.();          // piano keyboard for a keyboard track, fretboard for a guitar
    if (track.type === 'drums') {
      const clip = track.clips.find(c => c.kind === 'pattern' && s.pattern(c.patternId)?.kind === 'drums');
      if (clip) s.setCursor(clip.start);
      SDAW.pattern.rack.open[track.id] = true;
      app.showView('pattern');
      $('#view-pattern .ch-name.sel')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    } else {
      app.showView(track.type === 'guitar' ? 'scoretab' : 'score');
      const firstNote = s.trackNotes(track)[0];
      if (firstNote) s.setCursor(firstNote.start);
      SDAW.notation.scrollToTick(firstNote?.start ?? 0);
    }
    $('#arrScroll .trk-head.sel')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    return true;
  };

  app.loadNewSong = function (song, keepUndo) {
    app.loadSong(song, keepUndo);
    SDAW.fingerstyle?.remember(song);
    app.selectDefaultTrack();
  };
  /**
   * Autosave: localStorage (fast); when it is full, IndexedDB (no size limit) + one warning.
   * The last valid copy is removed only AFTER the new one is written; a failed write keeps it
   * and is reported once. Returns a promise: true = written, false = failed.
   */
  let autosaveWarned = false, autosaveFailWarned = false;
  app.autosaveState = { ok: true, at: 0 };
  const autosaveBody = () => {
    let json;
    try { json = JSON.stringify(SDAW.store.song); } catch (e) { return Promise.resolve(false); }
    const KEY = CONFIG.app.storageKey;
    app.updateDirty(json);
    const done = (ok, err) => {
      app.autosaveState = { ok, at: Date.now(), err: err ? String(err.message || err) : '' };
      SDAW.bus.emit('autosave', app.autosaveState);
      if (!ok && !autosaveFailWarned) { autosaveFailWarned = true; SDAW.toast('⚠ Autosave failed (' + app.autosaveState.err + '): the last autosaved copy is kept — save the project with Ctrl+S'); }
      if (ok) autosaveFailWarned = false;
      return ok;
    };
    try {
      localStorage.setItem(KEY, json);
      localStorage.removeItem(KEY + '.idb');
      return Promise.resolve(done(true));
    } catch (e) {
      // too big for localStorage: write the database copy first, then retire the small one
      return SDAW.samples.saveAutosave(json).then(() => {
        try { localStorage.setItem(KEY + '.idb', '1'); localStorage.removeItem(KEY); } catch (e2) { /* the flag is tiny */ }
        if (!autosaveWarned) { autosaveWarned = true; SDAW.toast('This project is large: autosave now uses the browser database. Save it with Ctrl+S to keep a file.'); }
        return done(true);
      }).catch(err => done(false, err));
    }
  };
  const autosave = SDAW.debounce(autosaveBody, 800);

  /* ------------------------------------------------ 0.1.66 · UNSAVED CHANGES --- *
   * app.savedJson is the song as it was last opened, created or saved to a file (null = changes that
   * were never saved, for example an autosaved song restored after a restart). The window title shows
   * "• " before the song title while there are unsaved changes, and New project / Open / Exit ask
   * "Save changes?" only then. The mark survives a restart through localStorage (<autosave key>.dirty). */
  app.savedJson = null;
  app.discardedJson = null;                    // the user answered "Don't save" for exactly this state
  const DIRTY_KEY = () => CONFIG.app.storageKey + '.dirty';
  app.isDirty = function (json) {
    json = json || JSON.stringify(SDAW.store.song);
    return json !== app.savedJson;
  };
  app.updateDirty = function (json) {
    const dirty = app.isDirty(json);
    app.dirty = dirty;
    const title = (SDAW.store.song && SDAW.store.song.title) || 'Song';
    document.title = (dirty ? '• ' : '') + title;
    try { localStorage.setItem(DIRTY_KEY(), dirty ? '1' : '0'); } catch (e) { /* the mark is only a convenience */ }
    return dirty;
  };
  app.markSaved = function (json) {
    app.savedJson = json || JSON.stringify(SDAW.store.song);
    app.discardedJson = null;
    app.updateDirty(app.savedJson);
  };
  /** Save / Don't save / Cancel. Resolves 'save' | 'discard' | 'cancel' */
  app.askSaveChanges = function (what) {
    return new Promise(resolve => {
      const title = (SDAW.store.song && SDAW.store.song.title) || 'this song';
      let done = false;
      const finish = answer => { if (done) return; done = true; back.remove(); document.removeEventListener('keydown', onKey, true); resolve(answer); };
      const onKey = e => {
        if (!back.isConnected) { finish('cancel'); return; }          // the window was closed by other code
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finish('cancel'); }
      };
      const back = el('div', { class: 'modal-back', onmousedown: e => { if (e.target === back) finish('cancel'); } }, [
        el('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Save changes', style: { width: '520px' } }, [
          el('h3', { style: { marginTop: 0 } }, 'Save changes?'),
          el('p', { style: { whiteSpace: 'pre-line', color: 'var(--text-dim)', lineHeight: 1.5 } },
            '"' + title + '" has changes that are not saved in a project file.\nSave them before you ' + what + '?'),
          el('div', { style: { display: 'flex', gap: '8px', justifyContent: 'flex-end', marginTop: '14px' } }, [
            el('button', { class: 'btn', onclick: () => finish('cancel') }, 'Cancel'),
            el('button', { class: 'btn danger-btn', onclick: () => finish('discard') }, "Don't save"),
            el('button', { class: 'btn primary', onclick: () => finish('save') }, '💾 Save')
          ])
        ])
      ]);
      document.addEventListener('keydown', onKey, true);
      $('#modalRoot').appendChild(back);
    });
  };
  /** true = go on (nothing to save, saved, or "Don't save"); false = stay */
  app.guardUnsaved = async function (what) {
    const json = JSON.stringify(SDAW.store.song);
    if (!app.isDirty(json) || json === app.discardedJson) return true;
    const answer = await app.askSaveChanges(what);
    if (answer === 'cancel') return false;
    if (answer === 'discard') { app.discardedJson = json; return true; }
    return !!(await app.saveFile());
  };
  /** File → New project (Ctrl+N, the New button): the welcome screen, after the unsaved-changes question */
  app.newProject = async function () {
    if (await app.guardUnsaved('start a new project')) app.showWelcome();
  };
  /** File → Exit: asks only when there are unsaved changes */
  app.exitApp = async function () {
    if (!(await app.guardUnsaved('exit ScoreDAW'))) return;
    SDAW.desktop.call('close');
  };
  app.autosaveNow = autosaveBody;            // immediate (Windows version, before closing)

  /* ======================================================== MENUS ===== */
  const MENUS = {
    File: [['New project…', 'Ctrl+N', () => app.newProject()], ['Open…', 'Ctrl+O', () => app.openFile()], ['Save', 'Ctrl+S', () => app.saveFile()], ['Save as…', 'Ctrl+Shift+S', () => app.saveFile(true)], null, ['⇪ Export…', 'Ctrl+E', () => SDAW.exporter.open()], ['Exchange with other DAWs…', '', () => SDAW.exchange.open()], ['Export audio (WAV / MP3)…', '', () => SDAW.exporter.open('audio')], ['Export MIDI…', '', () => SDAW.exporter.open('midi')], ['Export MusicXML (Guitar Pro / MuseScore)…', '', () => SDAW.exporter.open('xml')], ['Print / Save as PDF…', 'Ctrl+P', () => SDAW.exporter.open('print')], null,
      ['Lyrics catalog · EN / ES…', '', () => SDAW.lyricCatalog.open()],
      ['Rock Singer · D26 · Every Day With You…', '', () => SDAW.d26.example()],
      ['Pop Singer · P03 B · A cappella…', '', () => SDAW.d26.example('p03b')],
      ['Import audio…', '', () => SDAW.liveRecording.pickFile('audio', SDAW.store.sel.cursor)],
      ['Import MIDI…', '', () => SDAW.liveRecording.pickFile('midi', SDAW.store.sel.cursor)], null,
      ['Settings…', 'Ctrl+,', () => SDAW.settings.open()], ['Audio devices…', '', () => SDAW.settings.open('audio')], ['MIDI devices…', '', () => SDAW.settings.open('midi')], ['Library folders…', '', () => SDAW.settings.open('folders')], null, ['Song title…', '', () => app.renameSong()],
      ...(window.chrome?.webview ? [null, ['Exit', 'Alt+F4', () => app.exitApp()]] : [])],
    Edit: [['Undo', 'Ctrl+Z', () => SDAW.store.undo()], ['Redo', 'Ctrl+Y', () => SDAW.store.redo()], null, ['Delete selected notes', 'Del', () => SDAW.store.deleteSelectedNotes()], ['Select all notes of track', 'Ctrl+A', () => selectAll()]],
    Track: [['Vocal delivery… (keep notes and lyrics)', '', () => SDAW.delivery.menu(SDAW.store.track(SDAW.store.sel.trackId))], ['Add audio track', '', () => SDAW.liveRecording.addTrack()], ['Add track…', '', (e) => $('#btnAddTrack').click()], ['Duplicate selected track', '', () => dupTrack()], ['Delete selected track', '', () => delTrack()], null,
      ['New notes pattern', '', () => SDAW.store.newPattern('notes', 'Pattern ' + (SDAW.store.song.patterns.length + 1), SDAW.barTicks())], ['New drum pattern', '', () => SDAW.store.newPattern('drums', 'Beat ' + (SDAW.store.song.patterns.length + 1), SDAW.barTicks())],
      ['Song length…', '', () => SDAW.ask('Song length in bars', String(SDAW.store.song.bars), v => {
        const want = Math.max(1, parseInt(v, 10) || SDAW.store.song.bars);
        SDAW.store.mutate('Song length', s => { s.bars = want; });
        // 0.1.66 · blocks keep the song long enough to hold them: say so instead of ignoring the value
        if (SDAW.store.song.bars > want) SDAW.toast('The song has blocks up to bar ' + SDAW.store.song.bars + ': delete or shorten them first to make it ' + want + ' bars long.');
      })],
      ['Connect sound folder…', '', () => SDAW.samples.connectFolder()]],
    Score: [['Score + Tab', 'F6', () => SDAW.workspaces.open('scoretab')], ['Score only', 'F4', () => SDAW.workspaces.open('score')], ['Tab only', 'F5', () => SDAW.workspaces.open('tab')], null, ['Insert chord (Chord Builder)', '', () => SDAW.input.setMode('chords')]],
    Settings: [['Vocal rendering…', '', () => SDAW.settings.open('voice')], ['All settings…', 'Ctrl+,', () => SDAW.settings.open('audio')]],
    Tools: [['✨ Auto Generate Track (melody / harmony / bass / drums)…', 'Ctrl+G', () => SDAW.autogen.open()], ['🎼 Auto Generate Full Song (genre, key, band)…', 'Ctrl+Shift+G', () => SDAW.songgen.open()], null, ['Song Builder (start with a style)…', '', () => app.showWelcome()], ['Load style groove…', '', () => app.showView('pattern')], null, ['Metronome', 'M', () => toggleMetronome()], ['Simple mode', '', () => app.setMode('simple')], ['Pro mode', '', () => app.setMode('pro')]],
    View: [['Classic layout','',()=>SDAW.workspaces.switchTo('classic')],['DAW layout','',()=>SDAW.workspaces.switchTo('daw')],['Score layout','',()=>SDAW.workspaces.switchTo('score')],null,['Pattern', 'F2', () => SDAW.workspaces.open('pattern')], ['Piano Roll', 'F3', () => SDAW.workspaces.open('pianoroll')], ['Mixer', 'F7', () => SDAW.workspaces.open('mixer')], ['Generator (instrument panel)', 'F8', () => SDAW.workspaces.open('instrument')], null, ['Library panel', 'Alt+1', () => SDAW.layout.toggle('libOpen')], ['Song / Arrange panel', 'Alt+2', () => SDAW.layout.toggle('arrOpen')], ['Input panel', 'Alt+3', () => SDAW.layout.toggle('inOpen')], ['Editor panel', 'Alt+4', () => SDAW.layout.toggle('edOpen')], ['Inspector panel', 'Alt+5', () => SDAW.layout.toggle('inspOpen')], ['Mano izquierda · Guitar hand', 'F9', () => SDAW.hand.toggle()], ['Reset panel layout', 'Alt+0', () => SDAW.layout.reset()], null, ['Interface: Auto size', 'Ctrl+0', () => app.changeScale(0)], ['Interface: larger', 'Ctrl +', () => app.changeScale(1)], ['Interface: smaller', 'Ctrl −', () => app.changeScale(-1)]],
    Help: [
      ['User Manual (English)', '', () => app.openManual('en')],
      ['Manual de usuario (Español)', '', () => app.openManual('es')],
      ['Help & shortcuts', 'F1', () => app.showHelp()],
      ['About', '', () => app.showAbout()]
    ]
  };
  function buildMenus() {
    const bar = $('#menubar');
    Object.keys(MENUS).forEach(name => {
      const item = el('div', { class: 'menu-item', onclick: (e) => {
        e.stopPropagation();
        const open = item.classList.contains('open');
        closeMenus();
        if (open) return;
        item.classList.add('open');
        // the dropdown lives in #app (the top bar clips its children)
        const drop = el('div', { class: 'menu-drop glass', id: 'menuDrop' }, MENUS[name].map(m => m ? el('div', { class: 'mi', onclick: (ev) => { ev.stopPropagation(); closeMenus(); m[2](ev); } }, [m[0], el('kbd', {}, m[1])]) : el('div', { class: 'msep' })));
        const ar = $('#app').getBoundingClientRect(), r = item.getBoundingClientRect();
        drop.style.left = ((r.left - ar.left) / app.scale) + 'px';
        drop.style.top = ((r.bottom - ar.top) / app.scale + 4) + 'px';
        $('#app').appendChild(drop);
      } }, name);
      item.addEventListener('mouseenter', () => { if ($('#menuDrop') && !item.classList.contains('open')) item.click(); });
      bar.appendChild(item);
    });
    document.addEventListener('click', closeMenus);
  }
  function closeMenus() { $$('.menu-item.open').forEach(m => m.classList.remove('open')); const d = $('#menuDrop'); if (d) d.remove(); }

  function selectAll() { const p = SDAW.pianoroll.current(); if (p) SDAW.store.selectNotes(p.notes.map(n => n.id)); }
  // 0.1.66 · the copy gets its own patterns and keeps its lyrics (model.js duplicateTrackRaw)
  function dupTrack() { const t = SDAW.store.selTrack(); if (!t) return; SDAW.store.mutate('Duplicate track', song => { SDAW.store.duplicateTrackRaw(song, t); }); }
  function delTrack() { const t = SDAW.store.selTrack(); if (!t) return; SDAW.store.mutate('Delete track', song => { song.tracks = song.tracks.filter(x => x !== t); }); SDAW.audio.removeTrack(t.id); SDAW.store.validateSelection(); SDAW.bus.emit('selection', { type: 'track' }); }
  function toggleMetronome() { CONFIG.audio.metronome = !CONFIG.audio.metronome; app.syncTransport(); SDAW.toast('Metronome ' + (CONFIG.audio.metronome ? 'ON' : 'OFF')); }

  /* ===================================================== DIALOGS ===== */
  SDAW.toast = function (msg) {
    const t = $('#toast');
    t.textContent = msg; t.classList.add('show');
    clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2600);
  };

  app.renameSong = function () {
    const store = SDAW.store;
    SDAW.ask('Song title', store.song.title || '', value => {
      const title = value.trim();
      if (title && title !== store.song.title) store.mutate('Title', song => { song.title = title; });
    });
  };

  SDAW.ask = function (title, value, cb) {
    const input = el('input', { type: 'text', value: value || '', style: { width: '100%', fontSize: '16px', padding: '10px' } });
    const close = () => back.remove();
    const ok = () => { const v = input.value.trim(); close(); if (v) cb(v); };
    input.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') ok(); if (e.key === 'Escape') close(); });
    const back = el('div', { class: 'modal-back', onmousedown: e => { if (e.target === back) close(); } }, [
      el('div', { class: 'modal', style: { width: '480px' } }, [
        el('h3', { style: { marginTop: 0 } }, title), input,
        el('div', { style: { display: 'flex', gap: '8px', justifyContent: 'flex-end', marginTop: '14px' } }, [el('button', { class: 'btn', onclick: close }, 'Cancel'), el('button', { class: 'btn primary', onclick: ok }, 'OK')])
      ])
    ]);
    $('#modalRoot').appendChild(back);
    setTimeout(() => { input.focus(); input.select(); }, 30);
  };

  /** Yes / No dialog */
  SDAW.confirm = function (title, msg, okLabel, cb) {
    const close = () => back.remove();
    const back = el('div', { class: 'modal-back', onmousedown: e => { if (e.target === back) close(); } }, [
      el('div', { class: 'modal', style: { width: '500px' } }, [
        el('h3', { style: { marginTop: 0 } }, title),
        el('p', { style: { whiteSpace: 'pre-line', color: 'var(--text-dim)', lineHeight: 1.5 } }, msg),
        el('div', { style: { display: 'flex', gap: '8px', justifyContent: 'flex-end', marginTop: '14px' } }, [
          el('button', { class: 'btn', onclick: close }, 'Cancel'),
          el('button', { class: 'btn danger-btn', onclick: () => { close(); cb(); } }, okLabel || 'OK')
        ])
      ])
    ]);
    $('#modalRoot').appendChild(back);
  };

  SDAW.contextMenu = function (e, items) {
    const m = $('#ctxMenu');
    m.innerHTML = '';
    items.forEach(it => m.appendChild(it ? el('div', { class: 'mi', onclick: () => { m.classList.add('hidden'); it[1](); } }, it[0]) : el('div', { class: 'msep' })));
    const r = $('#app').getBoundingClientRect();
    m.style.left = ((e.clientX - r.left) / app.scale) + 'px';
    m.style.top = ((e.clientY - r.top) / app.scale) + 'px';
    m.classList.remove('hidden');
    setTimeout(() => document.addEventListener('mousedown', function h(ev) { if (!m.contains(ev.target)) { m.classList.add('hidden'); document.removeEventListener('mousedown', h); } }), 0);
  };

  /* ================================================ WELCOME SCREEN ===== */
  app.showWelcome = function () {
    const close = () => back.remove();
    /* "Start with a style": three small tabs (Genre · Band · Guitarist) fill one short dropdown,
     * alphabetical (genres grouped by family). It always opens on the tab and style of
     * CONFIG.ui.welcomeDefault. */
    const SG = SDAW.songgen, groups = SG.styleGroups();
    const KINDS = [['genre', 'Genre'], ['band', 'Band'], ['guitarist', 'Guitarist'], ['fingerstyle', 'Fingerstyle Guitar']];
    const W = CONFIG.ui.welcomeDefault || {};
    let kind = SDAW.STYLES[W.style] ? SG.groupOfStyle(W.style) : 'genre';
    const genreSel = el('select', { onclick: e => e.stopPropagation(), 'aria-label': 'Style' });
    const fp = el('select', { class:'fp-welcome', 'data-order':'keep', 'aria-label':'Fingerstyle subgenre', onclick:e=>e.stopPropagation() });
    function fillFP(){
      fp.hidden=kind!=='fingerstyle';
      fp.replaceChildren(...(fp.hidden?[]:SDAW.fingerstyle.profileOptions(genreSel.value,'auto',true)));
    }
    genreSel.addEventListener('change',fillFP);
    const fillStyles = () => {
      genreSel.innerHTML = '';
      if (kind === 'genre') groups.genre.forEach(([fam, names]) => genreSel.appendChild(el('optgroup', { label: fam }, names.map(g => el('option', { value: g, selected: g === W.style ? true : null }, g)))));
      else groups[kind].forEach(g => genreSel.appendChild(el('option', { value: g, selected: g === W.style ? true : null }, SDAW.STYLES[g].fpLabel || g)));
      fillFP();
    };
    const kindTabs = el('div', { class: 'w-kinds', role: 'tablist', onclick: e => e.stopPropagation() });
    const drawTabs = () => {
      kindTabs.innerHTML = '';
      KINDS.forEach(([k, label]) => kindTabs.appendChild(el('button', {
        class: 'w-kind' + (k === kind ? ' active' : ''), role: 'tab', 'aria-selected': k === kind ? 'true' : 'false',
        'data-help': { genre: 'Musical genres (Pop, Salsa, Blues, Classical…)', band: 'Songs in the style of a band', guitarist: 'Songs in the style of a great guitarist', fingerstyle:'Solo guitar · melody, harmony and bass in one part' }[k],
        onclick: e => {
          e.stopPropagation(); kind = k;
          drawTabs(); fillStyles();
        } }, label)));
    };
    drawTabs(); fillStyles();
    const meterSel = el('select', { onclick: e => e.stopPropagation(), 'data-help': 'Time signature of the new song' }, SDAW.TIME_SIGS.map(([n, d]) => el('option', { value: n + '/' + d, selected: n === 4 && d === 4 ? true : null }, n + '/' + d)));
    const back = el('div', { class: 'modal-back' }, [
      el('div', { class: 'modal' }, [
        el('button', { class: 'close', onclick: close }, '✕'),
        el('div', { class: 'welcome-head' }, [
          el('img', { src: 'assets/scoredaw-logo.svg', width: 116, height: 116, alt: 'ScoreDAW' }),
          el('div', {}, [el('h1', { html: 'Welcome to<br>Score<span>DAW</span>' }), el('p', {}, 'Compose, arrange and write music easily — DAW, score and guitar tab in one place.')])
        ]),
        el('div', { class: 'wcards' }, [
          el('div', { class: 'wcard style', 'data-help': 'Creates a full band or a solo guitar in the chosen style. Everything stays editable.', onclick: () => {
            // the welcome style starts with its own options (e.g. Van Halen: the lead as soloist, fast runs)
            const sg = kind==='fingerstyle'? SG.createSong(SG.genrePreset(genreSel.value,undefined,fp.value)) : genreSel.value === W.style ? SG.createSong(SG.startDefaults(SG.variedDefaults(genreSel.value))) : SDAW.buildSong(genreSel.value); close(); app.loadNewSong(sg); SDAW.d26?.afterGeneration(sg); SDAW.toast(genreSel.value + ' song ready (' + SDAW.songIdeaText(sg) + ') — press Space to play');
          } }, [el('div', { class: 'wico' }, '🎵'), el('h3', {}, 'Start with a style'), el('p', {}, 'Choose a genre, band, guitarist or solo fingerstyle piece.'), kindTabs, genreSel, fp,
            // every option of the Full Song panel: instruments, key, form, progressions, the lead in each section, ending…
            el('button', { class: 'btn small w-custom', 'data-help': 'Choose everything: instruments (add any), singer, key, tempo, form, progressions, complexity, the guitarist style, what the lead plays in each section and the ending',
              onclick: e => { e.stopPropagation(); SDAW.songgen.open({ genre: genreSel.value, songType:fp.value||undefined, onDone: close }); } }, '⚙ Choose everything…')]),
          el('div', { class: 'wcard guitar', onclick: () => {
            app.loadSong(SDAW.emptySong(meterSel.value.split('/').map(Number), 'guitar')); close(); app.showView('scoretab'); SDAW.input.setMode('fretboard');
            SDAW.toast('Click the fretboard or type fret numbers in the tab to start writing');
          } }, [el('div', { class: 'wico' }, '🎸'), el('h3', {}, 'Write for guitar'), el('p', {}, 'Score + tab with the fretboard ready to write, like Guitar Pro.'), el('label', { class: 'w-meter', onclick: e => e.stopPropagation() }, ['Time sig. ', meterSel])]),
          el('div', { class: 'wcard beat', onclick: () => {
            close(); app.loadNewSong(SDAW.beatSong('Pop'));
            SDAW.audio.setPatternMode(true); app.syncTransport();
            SDAW.toast('Click the steps to build your beat — Space to play (PAT mode)');
          } }, [el('div', { class: 'wico' }, '🥁'), el('h3', {}, 'Make a beat'), el('p', {}, 'Build a rhythm with the step sequencer and style grooves.')])
        ]),
        el('div', { class: 'welcome-foot' }, [
          el('button', { class: 'btn', onclick: () => { close(); app.openFile(); } }, '📂 Open project'),
          el('span', { style: { color: 'var(--text-dim)' } }, 'Popular:'),
          ...['Pop', 'Rock', 'Salsa', 'Bachata', 'Blues', 'Ballad'].map(g => el('button', { class: 'tpl-chip', onclick: () => { const sg = SDAW.buildSong(g); close(); app.loadNewSong(sg); SDAW.d26?.afterGeneration(sg); SDAW.toast(g + ' template loaded (' + SDAW.songIdeaText(sg) + ')'); } }, g)),
          el('button', { class: 'tpl-chip', 'data-help': 'An empty song with a Grand Piano track, in the time signature chosen on the guitar card', onclick: () => { app.loadSong(SDAW.emptySong(meterSel.value.split('/').map(Number))); close(); } }, 'Empty project'),
          el('span', { class: 'spacer' }),
          el('label', { style: { fontSize: '13px', color: 'var(--text-dim)', display: 'flex', gap: '6px', alignItems: 'center' } }, [
            el('input', { type: 'checkbox', checked: localStorage.getItem('scoredaw.noWelcome') ? null : true, onchange: e => e.target.checked ? localStorage.removeItem('scoredaw.noWelcome') : localStorage.setItem('scoredaw.noWelcome', '1') }), 'Show at start'])
        ])
      ])
    ]);
    $('#modalRoot').appendChild(back);
  };

  /* =================================================== HELP WINDOW ===== */
  app.openManual = function (language) {
    window.open(language === 'en' ? 'manual/en.html' : 'manual/index.html', '_blank', 'noopener');
  };

  app.showAbout = function () {
    const close = () => back.remove();
    const back = el('div', { class: 'modal-back', onmousedown: e => { if (e.target === back) close(); } }, [
      el('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'about-title' }, [
        el('button', { class: 'close', 'aria-label': 'Close About', onclick: close }, '✕'),
        el('h2', { id: 'about-title', style: { marginTop: 0 } }, 'About ' + CONFIG.app.name),
        el('p', {}, ['Version ', el('strong', {}, CONFIG.app.version)]),
        el('p', {}, 'Created 100% with AI using Claude (Anthropic) and ChatGPT (OpenAI), under Roberto’s direction.'),
        el('h3', {}, 'Third-party credits'),
        el('p', {}, 'Recordings from FreePats, Gestalt LUR, Karoryfer Samples, Jeff Learman, quartertone, N. Brosowsky, Alexander Holm, Greg Sullivan, kinwie and Versilian Studios.'),
        el('p', {}, 'Amp modeling by TONE3000 and Steven Atkinson’s Neural Amp Modeler. MP3 export uses lamejs. The Windows edition integrates Steinberg VST3, CLAP from the free-audio community and Microsoft WebView2.'),
        el('a', { href: 'manual/en.html#credits', target: '_blank', rel: 'noopener' }, 'View credits and licenses'),
        el('div', { style: { display: 'flex', justifyContent: 'flex-end', marginTop: '16px' } }, [
          el('button', { class: 'btn', onclick: close }, 'Close')
        ])
      ])
    ]);
    $('#modalRoot').appendChild(back);
    back.querySelector('button').focus();
  };

  app.showHelp = function () {
    const close = () => back.remove();
    const rows = (list) => el('table', {}, list.map(([k, v]) => el('tr', {}, [el('td', {}, k), el('td', {}, v)])));
    const back = el('div', { class: 'modal-back', onmousedown: e => { if (e.target === back) close(); } }, [
      el('div', { class: 'modal help-modal' }, [
        el('button', { class: 'close', onclick: close }, '✕'),
        el('h2', { style: { marginTop: 0 } }, 'Help & Shortcuts'),
        el('p', {}, [
          el('a', { href: 'manual/en.html', target: '_blank', rel: 'noopener' }, 'User Manual (English)'),
          ' · ',
          el('a', { href: 'manual/index.html', target: '_blank', rel: 'noopener', lang: 'es', hreflang: 'es' }, 'Manual de usuario (Español)')
        ]),
        el('p', { style: { color: 'var(--text-dim)' } }, 'One song, many views: a note written on the fretboard appears in the tab, the score, the piano roll and the arrange view at once. Move the mouse over any control — the help bar at the bottom explains it.'),
        el('div', { class: 'help-cols' }, [
          el('div', {}, [el('h3', {}, 'General'), rows([
            ['Space', 'Play / pause the song'], ['Shift+Space', 'Play / stop only the current pattern (loop)'], ['Home', 'Go to start'], ['R', 'Record'], ['L', 'Loop on/off'], ['M', 'Metronome'],
            ['Ctrl+Z / Ctrl+Y', 'Undo / redo'], ['Ctrl+S / Ctrl+O', 'Save / open'], ['F1', 'This help'],
            ['F2 … F7', 'Pattern, Piano Roll, Score, Tab, Score+Tab, Mixer'], ['Alt+1 … Alt+5', 'Open / close Library, Arrange, Input, Editor, Inspector'], ['Alt+0', 'Reset the panel layout'], ['Ctrl + / − / 0', 'Interface size (0 = auto)'], ['Esc', 'Close dialogs, clear selection']
          ])]),
          el('div', {}, [el('h3', {}, 'Writing notes'), rows([
            ['Fretboard click', 'Write the note at the cursor (Shift = chord)'], ['Z S X D C V G B H N J M', 'PC keyboard piano (lower octave)'],
            ['Q 2 W 3 E R 5 T 6 Y 7 U I', 'PC keyboard piano (upper octave)'], ['[ / ]', 'PC keyboard octave down / up'], ['Shift + 1…7', 'Insert the chords of the key (I … vii)'],
            ['Tab: 0 … 9', 'Type a fret number on the cursor string'], ['← → / Ctrl+← →', 'Move cursor by duration / by bar'], ['↑ ↓', 'Change string (or pitch of selected notes)'],
            ['+ / −', 'Longer / shorter duration'], ['H P S B V X O K', 'Hammer, pull-off, slide, bend, vibrato, dead, harmonic, palm mute'], ['Delete', 'Delete selected notes']
          ])])
        ])
      ])
    ]);
    $('#modalRoot').appendChild(back);
  };

  /* ===================================================== KEYBOARD ===== */
  function onKey(e) {
    if (e.target.matches('input[type=text], input[type=number], input[type=search], select, textarea')) return;
    if ($('#modalRoot').children.length) { if (e.key === 'Escape') $('#modalRoot').innerHTML = ''; return; }
    const k = e.key, ctrl = e.ctrlKey || e.metaKey;
    if (ctrl && SDAW.liveRecording?.busy() && ['z', 'y'].includes(k.toLowerCase())) {
      e.preventDefault(); SDAW.toast('Finish live recording before undo or redo.'); return;
    }
    // global with Ctrl
    if (ctrl) {
      const map = { ',': () => SDAW.settings.open(), g: () => (e.shiftKey ? SDAW.songgen.open() : SDAW.autogen.open()), e: () => SDAW.exporter.open(), p: () => SDAW.exporter.open('print'), z: () => SDAW.store.undo(), y: () => SDAW.store.redo(), s: () => app.saveFile(e.shiftKey), o: () => app.openFile(), n: () => app.newProject(), a: selectAll, '=': () => app.changeScale(1), '+': () => app.changeScale(1), '-': () => app.changeScale(-1), '0': () => app.changeScale(0) };
      if (app.focusZone === 'arrange' && ['d', 'c', 'v'].includes(k.toLowerCase()) && SDAW.arrange.handleKey(e)) { e.preventDefault(); return; }
      const f = map[k.toLowerCase()];
      if (f && !(app.focusZone === 'notation' && (k === 'ArrowLeft' || k === 'ArrowRight'))) { e.preventDefault(); f(); return; }
    }
    if (SDAW.layout.handleKey(e)) { e.preventDefault(); return; }
    if (k === ' ' && e.shiftKey) { e.preventDefault(); app.playViewPattern(); return; }
    if (k === ' ') { e.preventDefault(); app.togglePlay(); return; }
    const fkeys = { F1: () => app.showHelp(), F2: () => SDAW.workspaces.open('pattern'), F3: () => SDAW.workspaces.open('pianoroll'), F4: () => SDAW.workspaces.open('score'), F5: () => SDAW.workspaces.open('tab'), F6: () => SDAW.workspaces.open('scoretab'), F7: () => SDAW.workspaces.open('mixer'), F8: () => SDAW.workspaces.open('instrument'), F9: () => SDAW.hand.toggle() };
    if (fkeys[k]) { e.preventDefault(); fkeys[k](); return; }
    if (k === 'Escape') { if (SDAW.arrange.clearRange) SDAW.arrange.clearRange(); SDAW.store.selectNotes([]); return; }
    if (k === 'Home') { app.rewindSong(); return; }
    // focus zones
    if (app.focusZone === 'arrange' && SDAW.arrange.handleKey(e)) { e.preventDefault(); return; }
    if (app.focusZone === 'notation' && (app.view === 'score' || app.view === 'tab' || app.view === 'scoretab')) {
      if (SDAW.notation.handleKey(e)) { e.preventDefault(); return; }
    }
    if ((k === 'Delete' || k === 'Backspace') && SDAW.store.sel.noteIds.length) { SDAW.store.deleteSelectedNotes(); e.preventDefault(); return; }
    // PC keyboard piano: active when the Piano input is shown or the input strip was clicked last
    if (app.focusZone !== 'notation' && (SDAW.input.mode === 'piano' || app.focusZone === 'input') && SDAW.input.handlePcKey(e)) { e.preventDefault(); return; }
    const lower = k.toLowerCase();
    if (lower === 'r') return app.toggleRecord();
    if (lower === 'l') return app.toggleLoop();
    if (lower === 'm') return toggleMetronome();
    if (lower === 'p') return app.togglePatternMode();
  }

  /* ====================================================== HELP BAR ===== */
  function bindHelpBar() {
    let last = null;
    document.addEventListener('mouseover', e => {
      const n = e.target.closest && e.target.closest('[data-help]');
      if (!n || n === last) return;
      last = n;
      $('#helpText').innerHTML = '<b>Tip:</b> ' + n.getAttribute('data-help').replace(/</g, '&lt;');
    });
  }

  /* ===================================================== ANIMATION ===== */
  /* The loop runs every screen frame (60–240 per second on a gaming monitor) only while something
   * moves: playing, a seek, the mixer meters, or a click / key in the last moments. Stopped and
   * untouched, it rests: one quick check 4 times a second, and any transport event, edit, click,
   * key or wheel wakes it at once. (Each frame the browser has to prepare a new picture of the
   * whole page, even when nothing changed: that kept the computer busy with the song stopped.) */
  const CONFIG_FRAME = {
    graceMs: 700,          // keep full speed this long after the last movement / input
    restPollMs: 250        // resting: check the playhead this often (a seek without events still shows)
  };
  let lastHeavyPlaybackFrame = 0, lastFrameTick = -1, lastFrameView = '', lastFramePlace = '';
  let frameReq = 0, restTimer = 0, lastMotion = 0;
  /** run the animation loop at full speed again (cheap to call often) */
  app.wakeFrame = function () {
    lastMotion = performance.now();
    if (frameReq) return;
    if (restTimer) { clearTimeout(restTimer); restTimer = 0; }
    frameReq = requestAnimationFrame(frame);
  };
  function nextFrame(moving) {
    const now = performance.now();
    if (moving) lastMotion = now;
    if (now - lastMotion < CONFIG_FRAME.graceMs) frameReq = requestAnimationFrame(frame);
    else restTimer = setTimeout(() => { restTimer = 0; frameReq = requestAnimationFrame(frame); }, CONFIG_FRAME.restPollMs);
  }
  let wasPreparing = false;
  function frame() {
    frameReq = 0;
    const A = SDAW.audio;
    // 0.1.65 · the playheads and the clock show what is heard (scheduled position minus the output delay)
    const tick = A.playing && A.heardTick ? A.heardTick() : A.getTick();
    if (A.preparing || wasPreparing) updateLcd(tick);
    wasPreparing = !!A.preparing;
    // 0.1.67 · in PAT mode the clock shows the song bar of the looped pattern: a new PAT state or a new
    // pattern place (another block selected) redraws it even when the transport is stopped
    const place = A.patternMode ? 'p' + (app.patPreview ? app.previewOffset : (SDAW.notation.patternPlace ? SDAW.notation.patternPlace() : 0)) : 's';
    const moved = A.playing || tick !== lastFrameTick || app.view !== lastFrameView || place !== lastFramePlace;
    // stopped and nothing moved: no clock / playhead writes (the loop used to rewrite them 60 times a
    // second even with the song stopped, keeping the browser busy laying out the page)
    if (moved) {
      lastFrameTick = tick; lastFrameView = app.view; lastFramePlace = place;
      updateLcd(tick);
      SDAW.arrange.updatePlayhead(tick);
      if (app.view === 'pattern') SDAW.pattern.updatePlayhead(tick);
      if ((app.view === 'score' || app.view === 'tab' || app.view === 'scoretab')) SDAW.notation.updatePlayhead(tick);
    }
    if (app.view === 'mixer') SDAW.mixer.updateMeters();
    const frameTime = performance.now();
    if (SDAW.audio.playing && frameTime - lastHeavyPlaybackFrame >= 50) {
      lastHeavyPlaybackFrame = frameTime;
      if (app.view === 'pianoroll') SDAW.pianoroll.render();
      if (SDAW.input.mode === 'fretboard') SDAW.input.drawFretboard();
    }
    SDAW.input.updatePianoPlayback();             // light the piano keys of the notes that sound
    SDAW.hand?.frame();
    nextFrame(moved || A.preparing || app.view === 'mixer');   // the mixer meters always move (they fall back to zero)
  }

  /* =========================================================== INIT ==== */
  app.init = function () {
    // restore preferences
    try { const sc = JSON.parse(localStorage.getItem('scoredaw.scale') || 'null'); if (sc) { CONFIG.ui.scaleMode = sc.mode; CONFIG.ui.manualScale = sc.value; } } catch (e) { /* ignore */ }
    app.setMode(localStorage.getItem('scoredaw.mode') || CONFIG.ui.startMode);
    window.addEventListener('resize', SDAW.debounce(app.applyScale, 60));
    app.applyScale();

    // song: autosave or a demo song
    let song = null;
    try { song = JSON.parse(localStorage.getItem(CONFIG.app.storageKey) || 'null'); } catch (e) { song = null; }
    const bigAutosave = localStorage.getItem(CONFIG.app.storageKey + '.idb') === '1';
    const needsDemo = !song?.tracks;
    if (needsDemo) {
      const style = CONFIG.ui.welcomeDefault?.style;
      const sg = SDAW.songgen;
      song = SDAW.STYLES[style] ? sg.createSong(sg.startDefaults(sg.variedDefaults(style))) : SDAW.buildSong('Pop');
    }
    SDAW.audio.loop = { on: false, start: 0, end: null };
    SDAW.store.load(song);
    // 0.1.66 · an autosaved song that had unsaved changes keeps the mark after a restart
    const restoredDirty = !needsDemo && localStorage.getItem(CONFIG.app.storageKey + '.dirty') === '1';
    if (restoredDirty) { app.savedJson = null; app.updateDirty(); } else app.markSaved();
    // a large project was autosaved in IndexedDB: open it as soon as it is read
    if (bigAutosave) SDAW.samples.loadAutosave().then(json => { if (json) { const sg = JSON.parse(json); if (sg && sg.tracks) { app.loadSong(sg); app.selectDefaultTrack(); if (restoredDirty) { app.savedJson = null; app.updateDirty(); } } } }).catch(() => {});

    buildMenus();
    bindParams(); syncParams();
    SDAW.library.init();
    SDAW.arrange.init();
    SDAW.input.init();
    SDAW.pianoroll.init();
    SDAW.notation.init();
    SDAW.inspector.init();
    SDAW.layout.init();

    // buttons
    $('#btnNew').onclick = () => app.newProject();
    $('#btnOpen').onclick = () => app.openFile();
    $('#btnSave').onclick = () => app.saveFile();
    $('#btnUndo').onclick = () => SDAW.store.undo();
    $('#btnRedo').onclick = () => SDAW.store.redo();
    $('#fileOpen').addEventListener('change', onFileChosen);
    $('#btnPlay').onclick = () => app.togglePlay();
    $('#btnPause').onclick = () => app.pause();
    $('#btnStop').onclick = () => app.stop();
    $('#btnHome').onclick = () => app.rewindSong();
    $('#btnRec').onclick = () => app.toggleRecord();
    SDAW.liveRecording.init();
    $('#btnLoop').onclick = () => app.toggleLoop();
    $('#btnPatMode').onclick = () => app.togglePatternMode();
    $('#btnMetronome').onclick = () => toggleMetronome();
    $('#btnSimple').onclick = () => app.setMode('simple');
    $('#btnPro').onclick = () => app.setMode('pro');
    $('#btnScaleUp').onclick = () => app.changeScale(1);
    $('#btnScaleDown').onclick = () => app.changeScale(-1);
    $('#btnHelp').onclick = $('#btnHelp2').onclick = () => app.showHelp();
    $('#btnSettings').onclick = () => SDAW.settings.open();
    $$('#editorTabs .tab').forEach(b => b.addEventListener('click', () => SDAW.workspaces.open(b.dataset.view)));

    // focus zones
    $('#editorBody').addEventListener('mousedown', () => { if (['score', 'tab', 'scoretab'].includes(app.view)) app.focusZone = 'notation'; else app.focusZone = 'other'; }, true);
    $('#inputStrip').addEventListener('mousedown', () => { app.focusZone = 'input'; }, true);
    $('#arrangePanel').addEventListener('mousedown', () => { app.focusZone = 'arrange'; }, true);
    $('#library').addEventListener('mousedown', () => { app.focusZone = 'other'; }, true);

    document.addEventListener('keydown', onKey);
    bindHelpBar();

    // global redraws
    // the editor redraws once per screen frame, however many events one gesture sends (renderSoon, util.js)
    SDAW.bus.on('change', () => { SDAW.renderSoon('editor', app.renderEditor); autosave(); syncParams(); });
    SDAW.bus.on('selection', (e) => {
      if (e && e.type === 'duration') return;
      // only the cursor moved in the score / tab: move the cursor box instead of drawing the whole score again
      if (e && e.type === 'cursor' && SDAW.notation.moveCursor && SDAW.notation.moveCursor()) return;
      SDAW.renderSoon('editor', app.renderEditor);
    });
    SDAW.bus.on('songLoaded', () => { SDAW.arrange.render(); SDAW.inspector.render(); SDAW.library.render(); });
    SDAW.bus.on('transport', () => { app.syncTransport(); syncMini(); });
    SDAW.bus.on('layout', () => requestAnimationFrame(() => { SDAW.input.drawFretboard(); if (['score', 'tab', 'scoretab'].includes(app.view)) SDAW.notation.render(); if (app.view === 'pianoroll') SDAW.pianoroll.render(); }));
    window.addEventListener('resize', SDAW.debounce(() => { if (app.view === 'pianoroll') SDAW.pianoroll.render(); }, 120));
    // audio starts only after a user gesture (browser rule)
    document.addEventListener('mousedown', () => SDAW.audio.init(), { once: true });
    document.addEventListener('keydown', () => SDAW.audio.init(), { once: true });

    SDAW.arrange.render();
    SDAW.inspector.render();
    // the song opens on its Lead Guitar (or melody / piano / drums) with the matching editor tab
    let opened = false;
    try { opened = app.selectDefaultTrack(); } catch (e) { console.warn('ScoreDAW: default track', e); }
    if (!opened) app.showView(app.view);
    app.syncTransport();
    app.wakeFrame();
    // anything that can move the playhead or the view wakes the animation loop at once
    ['transport', 'change', 'selection', 'layout', 'songLoaded'].forEach(ev => SDAW.bus.on(ev, app.wakeFrame));
    ['pointerdown', 'keydown', 'wheel'].forEach(ev => window.addEventListener(ev, app.wakeFrame, { capture: true, passive: true }));
    if (CONFIG.ui.showWelcome && !localStorage.getItem('scoredaw.noWelcome')) app.showWelcome();
  };

  document.addEventListener('DOMContentLoaded', app.init);

})(window.SDAW);
