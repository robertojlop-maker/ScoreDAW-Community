/* ScoreDAW · Master loudness meter (0.1.68)
 * ------------------------------------------------------------------------------------------------
 * A small meter in the top bar, next to the clock: how loud the whole mix really is while it plays.
 *
 *   big number   short-term loudness (last 3 seconds) in LUFS — the unit Spotify, YouTube and Apple use
 *   bar          the same value from −40 to 0 LUFS; the white mark is −14 LUFS (the streaming level)
 *   "Peak"       the loudest sample of the song so far (dBFS); it turns red at −1 dB or more
 *
 * Click it for the details: now (0.4 s), short-term (3 s), the whole song so far (integrated, gated as in
 * ITU-R BS.1770 / EBU R128), the loudest peak, the targets and a Reset button.
 *
 * It ONLY MEASURES: it listens to a copy of the master output (after the master limiter, as you hear it)
 * and never changes the sound, the song or the export. The K-weighting filters come from loudness.js.
 * The measurement starts again when you play from a new position (a resume after Pause keeps counting).
 * ------------------------------------------------------------------------------------------------ */
(function (SDAW) {
  'use strict';

  /* ============================================================================ CONFIG ==== */
  const CONFIG = {
    pollMs: 100,             // how often the meter reads the audio (BS.1770 blocks overlap 75 %)
    fftSize: 32768,          // analyser memory: up to 0.68 s at 48 kHz between two readings
    momentarySec: 0.4,
    shortTermSec: 3,
    historySec: 3.2,         // audio segments kept for the short-term value
    absoluteGate: -70,       // LUFS
    relativeGate: -10,       // LU
    barMin: -40, barMax: 0,  // range of the bar (LUFS)
    target: -14,             // the white mark on the bar (streaming level)
    hotPeak: -1,             // dBFS: the peak text turns red from here
    loud: -9,                // LUFS: the bar turns orange from here (very loud)
    silent: -70              // below this the meter shows "—"
  };
  const MM = SDAW.masterMeter = { CONFIG };
  const lufsOf = z => -0.691 + 10 * Math.log10(Math.max(z, 1e-20));
  const dbOf = x => 20 * Math.log10(Math.max(x, 1e-12));
  const fmt = v => Number.isFinite(v) && v > CONFIG.silent ? v.toFixed(1) : '—';

  /* ============================================================================ STATE ==== */
  let tap = null;            // { ctx, source, nodes, kw:[AnalyserNode×2], raw:[AnalyserNode×2] }
  let segs = [];             // recent audio: { e: sum of squares (both channels, K-weighted), n: samples }
  let blocks = [];           // momentary mean squares (one per reading, for the integrated value)
  let peak = 0, lastT = 0, lastEndTick = null, timer = null, wasPlaying = false;
  const now = { momentary: -Infinity, shortTerm: -Infinity, integrated: -Infinity, peakDb: -Infinity };
  MM.values = () => ({ ...now });

  /* ============================================================================= TAP ==== */
  /** Connect the meter to the master output of the real (not offline) audio context, once per context */
  function attach() {
    const A = SDAW.audio;
    if (!A || !A.ctx || A.offline || !A.masterAnalyser || typeof A.ctx.createIIRFilter !== 'function') return false;
    if (typeof OfflineAudioContext === 'function' && A.ctx instanceof OfflineAudioContext) return false;
    if (tap && tap.ctx === A.ctx && tap.source === A.masterAnalyser) return true;
    detach();
    const c = A.ctx, split = c.createChannelSplitter(2), kw = [], raw = [], nodes = [split];
    const [f1, f2] = SDAW.loudness.kWeighting(c.sampleRate);
    A.masterAnalyser.connect(split);                       // a copy of what you hear: the sound itself is not touched
    for (let ch = 0; ch < 2; ch++) {
      const k1 = c.createIIRFilter(f1.b, f1.a), k2 = c.createIIRFilter(f2.b, f2.a);
      const ak = c.createAnalyser(), ar = c.createAnalyser();
      ak.fftSize = ar.fftSize = CONFIG.fftSize;
      split.connect(k1, ch); k1.connect(k2); k2.connect(ak);
      split.connect(ar, ch);
      kw.push(ak); raw.push(ar); nodes.push(k1, k2, ak, ar);
    }
    tap = { ctx: c, source: A.masterAnalyser, nodes, kw, raw, buf: new Float32Array(CONFIG.fftSize) };
    lastT = c.currentTime;
    return true;
  }
  function detach() {
    if (!tap) return;
    try { tap.source.disconnect(tap.nodes[0]); } catch (e) { /* already gone */ }
    tap.nodes.forEach(n => { try { n.disconnect(); } catch (e) { /* not connected */ } });
    tap = null;
  }

  /* ========================================================================= MEASURE ==== */
  MM.reset = function () {
    segs = []; blocks = []; peak = 0;
    now.momentary = now.shortTerm = now.integrated = now.peakDb = -Infinity;
    if (tap) lastT = tap.ctx.currentTime;
    paint();
  };
  /** Mean square of the newest `sec` seconds of the kept segments */
  function windowMs(sec, sr) {
    let e = 0, n = 0;
    const want = sec * sr;
    for (let i = segs.length - 1; i >= 0 && n < want; i--) {
      const s = segs[i], take = Math.min(s.n, want - n);
      e += s.e * (take / s.n); n += take;
    }
    return n >= want * 0.98 ? e / n : null;
  }
  function read() {
    if (!attach()) return;
    const c = tap.ctx, sr = c.sampleRate, t = c.currentTime;
    const n = Math.min(CONFIG.fftSize, Math.max(0, Math.round((t - lastT) * sr)));
    lastT = t;
    if (n < 64) return;
    let e = 0, p = 0;
    const buf = tap.buf;
    for (let ch = 0; ch < 2; ch++) {
      tap.kw[ch].getFloatTimeDomainData(buf);
      for (let i = CONFIG.fftSize - n; i < CONFIG.fftSize; i++) e += buf[i] * buf[i];
      tap.raw[ch].getFloatTimeDomainData(buf);
      for (let i = CONFIG.fftSize - n; i < CONFIG.fftSize; i++) { const a = Math.abs(buf[i]); if (a > p) p = a; }
    }
    segs.push({ e, n });
    let kept = 0; for (let i = segs.length - 1; i >= 0; i--) { kept += segs[i].n; if (kept > CONFIG.historySec * sr) { segs = segs.slice(i); break; } }
    if (p > peak) peak = p;
    const m = windowMs(CONFIG.momentarySec, sr), s = windowMs(CONFIG.shortTermSec, sr);
    now.momentary = m === null ? -Infinity : lufsOf(m);
    now.shortTerm = s === null ? now.momentary : lufsOf(s);
    if (m !== null) blocks.push(m);
    now.integrated = integrated();
    now.peakDb = peak > 0 ? dbOf(peak) : -Infinity;
  }
  /** Gated loudness of the blocks measured so far (BS.1770: absolute gate −70, relative gate −10 LU) */
  function integrated() {
    const abs = blocks.filter(z => lufsOf(z) > CONFIG.absoluteGate);
    if (!abs.length) return -Infinity;
    const rel = lufsOf(abs.reduce((a, b) => a + b, 0) / abs.length) + CONFIG.relativeGate;
    const kept = abs.filter(z => lufsOf(z) > rel);
    return kept.length ? lufsOf(kept.reduce((a, b) => a + b, 0) / kept.length) : -Infinity;
  }

  /* ========================================================================== VIEW ==== */
  let box = null, numEl, barEl, peakEl, popup = null;
  function build() {
    const lcd = document.getElementById('lcd');
    if (!lcd || box) return;
    const { el } = SDAW;
    numEl = el('b', { class: 'mm-num' }, '—');
    barEl = el('i', { class: 'mm-fill' });
    peakEl = el('span', { class: 'mm-peak' }, 'Peak —');
    const mark = el('i', { class: 'mm-mark', style: { left: ((CONFIG.target - CONFIG.barMin) / (CONFIG.barMax - CONFIG.barMin) * 100) + '%' } });
    box = el('button', { type: 'button', class: 'mm', id: 'masterMeter', 'aria-label': 'Master loudness meter',
      'data-help': 'How loud the whole mix is (LUFS, last 3 seconds). The white mark is −14 LUFS, the level of Spotify and YouTube. Click for details. It only measures: the sound does not change.',
      onclick: () => togglePopup() }, [
      el('span', { class: 'mm-top' }, [numEl, el('small', {}, 'LUFS')]),
      el('span', { class: 'mm-bar' }, [barEl, mark]),
      peakEl
    ]);
    lcd.insertAdjacentElement('afterend', box);
    paint();
  }
  function paint() {
    if (!box) return;
    const v = SDAW.audio && SDAW.audio.playing ? now.shortTerm : now.integrated;
    const txt = fmt(v);
    if (numEl.textContent !== txt) numEl.textContent = txt;
    const pct = Number.isFinite(v) ? Math.max(0, Math.min(100, (v - CONFIG.barMin) / (CONFIG.barMax - CONFIG.barMin) * 100)) : 0;
    barEl.style.width = pct.toFixed(1) + '%';
    box.classList.toggle('mm-loud', Number.isFinite(v) && v >= CONFIG.loud);
    const ptxt = 'Peak ' + (Number.isFinite(now.peakDb) && now.peakDb > -90 ? now.peakDb.toFixed(1) + ' dB' : '—');
    if (peakEl.textContent !== ptxt) peakEl.textContent = ptxt;
    box.classList.toggle('mm-hot', Number.isFinite(now.peakDb) && now.peakDb >= CONFIG.hotPeak);
    box.classList.toggle('mm-stopped', !(SDAW.audio && SDAW.audio.playing));
    if (popup) paintPopup();
  }
  function togglePopup() {
    if (popup) { closePopup(); return; }
    const { el } = SDAW;
    popup = el('div', { class: 'mm-pop', role: 'dialog', 'aria-label': 'Master loudness' }, [
      el('h4', {}, 'Master loudness'),
      el('dl', { class: 'mm-rows' }),
      el('p', { class: 'mm-help' }, 'Targets: Spotify and YouTube −14 LUFS · Apple Music and podcasts −16 LUFS. Keep the peak under −1 dB. ' +
        'To make a file at one of these levels, choose it in Export → Level. This meter only measures; the sound does not change.'),
      el('div', { class: 'mm-actions' }, [
        el('button', { type: 'button', class: 'btn small', onclick: () => MM.reset() }, 'Reset'),
        el('button', { type: 'button', class: 'btn small', onclick: () => closePopup() }, 'Close')
      ])
    ]);
    document.body.appendChild(popup);
    const r = box.getBoundingClientRect();
    popup.style.left = Math.max(8, Math.min(window.innerWidth - 300, r.left)) + 'px';
    popup.style.top = (r.bottom + 6) + 'px';
    setTimeout(() => document.addEventListener('mousedown', outside, true), 0);
    paintPopup();
  }
  function outside(e) { if (popup && !popup.contains(e.target) && !box.contains(e.target)) closePopup(); }
  function closePopup() { if (popup) popup.remove(); popup = null; document.removeEventListener('mousedown', outside, true); }
  function paintPopup() {
    const { el } = SDAW;
    const rows = [['Now (0.4 s)', fmt(now.momentary) + ' LUFS'], ['Last 3 seconds', fmt(now.shortTerm) + ' LUFS'], ['Song so far', fmt(now.integrated) + ' LUFS'],
      ['Loudest peak', Number.isFinite(now.peakDb) && now.peakDb > -90 ? now.peakDb.toFixed(1) + ' dB' : '—']];
    popup.querySelector('.mm-rows').replaceChildren(...rows.map(([k, v]) => el('div', {}, [el('dt', {}, k), el('dd', {}, v)])));
  }

  /* ========================================================================== LOOP ==== */
  function tick() {
    const A = SDAW.audio;
    if (!A) return;
    const playing = !!A.playing;
    if (playing && !wasPlaying) {
      // a new start position starts a new measurement; a resume after Pause keeps counting
      if (lastEndTick === null || Math.abs((A.startTick || 0) - lastEndTick) > 1) MM.reset();
      if (tap) lastT = tap.ctx.currentTime;
    }
    if (!playing && wasPlaying) { try { lastEndTick = Math.round(A.getTick()); } catch (e) { lastEndTick = null; } }
    wasPlaying = playing;
    if (playing && !document.hidden) read();
    paint();
  }
  MM.start = function () {
    build();
    if (!timer) timer = setInterval(tick, CONFIG.pollMs);
  };
  // test hook: measure right now (used by the automatic tests)
  MM._readNow = () => { read(); paint(); return MM.values(); };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(MM.start, 0));
  else setTimeout(MM.start, 0);
})(window.SDAW);
