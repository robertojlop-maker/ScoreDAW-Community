/* Prepare only recordings used by this song, without creating a playback graph. */
(function (D) {
  'use strict';
  // On file URLs use the local script packs. HTTP(S) reads the same recordings directly.
  if (location.protocol === 'file:') {
    for (const lab of [window.GL, window.PL, window.WL]) if (lab) lab.PACKS = true;
  }
  const state = D.instrumentPreparation = { pending: 0, ready: 0, failed: 0, running: false };
  let timer, idle, generation = 0, queue = [], active = 0, done = 0, failed = 0;
  function show() {
    state.pending = active + queue.length; state.ready = done; state.failed = failed; state.running = state.pending > 0;
    let node = document.getElementById('instrumentPreparation');
    const bar = document.getElementById('statusBar');
    if (!node && bar) {
      node = document.createElement('span'); node.id = 'instrumentPreparation'; node.setAttribute('aria-live', 'polite');
      node.style.cssText = 'color:#8ddcc7;white-space:nowrap;margin-left:12px;font-size:11px';
      node.title = 'Instrument recordings are preparing in the background.'; bar.appendChild(node);
    }
    if (node) { node.hidden = !state.pending; node.textContent = state.pending ? 'Preparing instruments · ' + done + '/' + (done + state.pending) : ''; }
  }
  function pump() {
    if (D.store.rendering || D.audio?.offline || D.liveRecording?.busy?.()) { schedule(); return; }
    while (active < 2 && queue.length) {
      const job = queue.shift(), token = generation; active++;
      Promise.resolve().then(() => job.rig.preload(job.track)).then(() => { if (token === generation) done++; }, () => { if (token === generation) failed++; }).finally(() => { active--; show(); pump(); });
    }
    show();
  }
  function prepare() {
    idle = null;
    if (!D.store.song?.tracks || D.store.rendering || D.audio?.offline) return;
    generation++; queue = []; done = failed = 0;
    const keys = new Set(), solo = D.store.song.tracks.some(t => t.solo);
    for (const track of D.store.song.tracks) {
      if (!track.clips?.length || track.mute || (solo && !track.solo)) continue;
      for (const [family, rig] of [['guitar', D.guitarRig], ['piano', D.pianoRig], ['wind', D.windRig], ['bass', D.bass], ['ensemble', D.ensemble]]) {
        const key = rig?.libraryKey?.(track); if (!key || keys.has(family + ':' + key)) continue;
        keys.add(family + ':' + key); queue.push({rig, track});
      }
    }
    pump();
  }
  function schedule() {
    clearTimeout(timer); if (idle !== undefined && idle !== null && window.cancelIdleCallback) cancelIdleCallback(idle);
    timer = setTimeout(() => { if (window.requestIdleCallback) idle = requestIdleCallback(prepare, { timeout: 1000 }); else prepare(); }, 350);
  }
  state.refresh = schedule;
  D.bus.on('songLoaded', schedule); D.bus.on('change', schedule);
  window.addEventListener('load', schedule);
})(window.SDAW);
