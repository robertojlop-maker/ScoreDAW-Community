/* =============================================================================
 *  AUTO-REWIND.JS — rewind the transport after generating a song or a track
 *  -----------------------------------------------------------------------------
 *  Roberto (2026-12-11): "when I generate a new song or a new track, rewind
 *  automatically". After any of these finishes and has really changed the song,
 *  the playhead goes back to bar 1 (the same as the ⏮ button / Home key):
 *    - Auto Generate Full Song .............. SDAW.songgen.generateFullSong
 *    - Auto Generate Track (simple panel) .... SDAW.autogen.generate
 *    - Auto Generate Track (Part Director,
 *      and the ✨ menu of the arrangement) ... SDAW.maestro.generateTrack
 *  If the song is playing while a track is generated, playback restarts from the
 *  beginning. A generation that writes nothing (an error, nothing ticked) does
 *  not move the playhead.
 *
 *  The functions are wrapped on their objects, so every caller (buttons, menus,
 *  dialogs, shortcuts) gets the behaviour. Load after app.js.
 * ============================================================================= */
(function (SDAW) {
  'use strict';

  /* ------------------------------------------------------------------ CONFIG -- */
  const CONFIG_AUTO_REWIND = {
    enabled: true,        // master switch
    onFullSong: true,     // rewind after "Auto Generate Full Song"
    onTrack: true,        // rewind after "Auto Generate Track" (simple panel and Part Director)
    settleFrame: true     // repeat the visual part of the rewind on the next frame (after the views redraw)
  };
  SDAW.CONFIG_AUTO_REWIND = CONFIG_AUTO_REWIND;

  /* ---- did the song change during the call? (the store emits 'change' / 'songLoaded') ---- */
  let depth = 0, changed = false;
  if (SDAW.bus) {
    SDAW.bus.on('change', () => { if (depth) changed = true; });
    SDAW.bus.on('songLoaded', () => { if (depth) changed = true; });
  }

  /** back to the start: playhead, LCD, arrangement scroll and the open editor (app.rewindSong) */
  function rewind() {
    const app = SDAW.app;
    if (!app || typeof app.rewindSong !== 'function') return;
    if (SDAW.liveRecording?.session) return;                    // never move the playhead while recording
    try { app.rewindSong(); } catch (e) { console.error('auto-rewind', e); return; }
    if (CONFIG_AUTO_REWIND.settleFrame && typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => {
        const A = SDAW.audio;
        // only the view: the transport may already be playing again from bar 1
        const scroll = SDAW.$ && SDAW.$('#arrScroll');
        if (scroll) scroll.scrollLeft = 0;
        if (A && !A.playing && !A.preparing && (A.stopTick || 0) === 0) {
          try { SDAW.arrange?.updatePlayhead?.(0); } catch (e) { /* view not ready */ }
        }
      });
    }
  }

  /** wrap obj[name]: run it, then rewind when the song changed (only once for nested generations) */
  function wrap(obj, name, kind) {
    if (!obj || typeof obj[name] !== 'function' || obj[name].__autoRewind) return false;
    const original = obj[name];
    const wrapped = function () {
      if (depth === 0) changed = false;
      depth++;
      let result;
      try { result = original.apply(this, arguments); }
      finally {
        depth--;
        const want = CONFIG_AUTO_REWIND.enabled && (kind === 'song' ? CONFIG_AUTO_REWIND.onFullSong : CONFIG_AUTO_REWIND.onTrack);
        if (depth === 0 && changed && want) rewind();
      }
      return result;
    };
    wrapped.__autoRewind = true;
    obj[name] = wrapped;
    return true;
  }

  function install() {
    wrap(SDAW.songgen, 'generateFullSong', 'song');
    wrap(SDAW.autogen, 'generate', 'track');
    wrap(SDAW.maestro, 'generateTrack', 'track');
  }
  install();
  // late-loading modules: try again once the page is ready (wrap() skips what is already wrapped)
  if (typeof document !== 'undefined') document.addEventListener('DOMContentLoaded', install);
})(window.SDAW);
