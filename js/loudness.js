/* ScoreDAW · Loudness (0.1.68)
 * ------------------------------------------------------------------------------------------------
 * Loudness measurement and normalization following ITU-R BS.1770-4 / EBU R128:
 *
 *   SDAW.loudness.kWeighting(sampleRate)   the two K-weighting filters (IIR coefficients)
 *   SDAW.loudness.measure(channels, sr)    integrated loudness (LUFS, gated), true peak (dBTP, 4× oversampled),
 *                                          sample peak (dBFS) and the loudest short-term value (3 s)
 *   SDAW.loudness.normalize(buffer, opts)  export option: bring the mix to a target loudness (for example
 *                                          −14 LUFS for Spotify / YouTube) with a look-ahead TRUE-PEAK limiter,
 *                                          so the file never goes above the ceiling (for example −1 dBTP).
 *
 * Used by:
 *   export.js        (option "Level": −14 / −16 LUFS) — only when the user chooses it; the normal export
 *                    (peak −1 dB or the mix level) does not call this file and stays exactly as before.
 *   master-meter.js  (the LUFS meter in the top bar) — uses kWeighting() only.
 *
 * Nothing here plays sound or changes the song: it only reads samples and returns new ones.
 * ------------------------------------------------------------------------------------------------ */
(function (SDAW) {
  'use strict';

  /* ============================================================================ CONFIG ==== */
  const CONFIG = {
    blockSec: 0.4,           // BS.1770 gating block (momentary loudness)
    hopSec: 0.1,             // 75 % overlap between blocks
    shortTermSec: 3,         // EBU short-term loudness window
    absoluteGate: -70,       // LUFS
    relativeGate: -10,       // LU below the ungated loudness
    oversample: 4,           // true-peak measurement: 4× oversampling (BS.1770-4 Annex 2)
    interpTaps: 16,          // taps of each interpolation phase (windowed sinc)
    lookaheadSec: 0.003,     // limiter look-ahead: the gain is already down when the peak arrives
    releaseSec: 0.15,        // limiter release: how fast the gain comes back after a peak
    maxBoostDb: 24,          // never raise a very quiet mix by more than this
    passes: 2,               // limiter passes (the second one recovers loudness lost to limiting)
    yieldEvery: 1 << 18      // samples between pauses that let the window repaint (progress bar)
  };
  const L = SDAW.loudness = { CONFIG };
  /**
   * The "Level" choices of the export windows (export.js, guided-export.js).
   *   peak   = the old "Normalize to −1 dB" (loudest sample at −1 dBFS) — export.js does it, not this file
   *   lufs14 / lufs16 = this file: target loudness + true-peak limiter at −1 dBTP
   *   off    = the mix as it is
   */
  L.LEVELS = [
    { id: 'peak', short: 'Peak −1 dB', label: 'Peak · loudest point at −1 dB (as before)' },
    { id: 'lufs14', short: '−14 LUFS', label: 'Streaming · −14 LUFS (Spotify, YouTube) · limiter −1 dBTP', target: -14, ceiling: -1 },
    { id: 'lufs16', short: '−16 LUFS', label: 'Apple Music, podcasts · −16 LUFS · limiter −1 dBTP', target: -16, ceiling: -1 },
    { id: 'off', short: 'Mix level', label: 'Off · keep my mix level' }
  ];
  /** Export options for a level id: { normalize, loudness, ceiling } (normalize = the old peak option) */
  L.levelOptions = function (id) {
    const lv = L.LEVELS.find(x => x.id === id) || L.LEVELS[0];
    return { level: lv.id, normalize: lv.id === 'peak', loudness: lv.target ?? null, ceiling: lv.ceiling ?? null };
  };
  /** The level id of saved export options (old settings only had normalize: true / false) */
  L.levelOf = o => (o && L.LEVELS.some(x => x.id === o.level)) ? o.level : (o && o.normalize === false ? 'off' : 'peak');
  const pause = () => new Promise(r => setTimeout(r, 0));
  const db = x => 20 * Math.log10(Math.max(x, 1e-12));

  /* ======================================================================= K-WEIGHTING ==== */
  /**
   * The two filters of BS.1770 for any sample rate (same formulas as libebur128): a high shelf
   * (+4 dB above ~1.7 kHz, the head) and a high pass at 38 Hz (RLB). Exact at 48 kHz.
   * Returns [{ b:[b0,b1,b2], a:[1,a1,a2] }, { b, a }].
   */
  L.kWeighting = function (sr) {
    let f0 = 1681.974450955533, G = 3.999843853973347, Q = 0.7071752369554196;
    let K = Math.tan(Math.PI * f0 / sr);
    const Vh = Math.pow(10, G / 20), Vb = Math.pow(Vh, 0.4996667741545416);
    let a0 = 1 + K / Q + K * K;
    const shelf = { b: [(Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0], a: [1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0] };
    f0 = 38.13547087602444; Q = 0.5003270373238773;
    K = Math.tan(Math.PI * f0 / sr);
    a0 = 1 + K / Q + K * K;
    const hp = { b: [1, -2, 1], a: [1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0] };
    return [shelf, hp];
  };

  /** Energy (sum of squares of the K-weighted signal) of every hop (100 ms) of one channel */
  function hopEnergies(x, sr, hop) {
    const [f1, f2] = L.kWeighting(sr), n = x.length, hops = Math.ceil(n / hop), out = new Float64Array(hops);
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0, z1 = 0, z2 = 0, acc = 0, h = 0, k = 0;
    const [b0, b1, b2] = f1.b, [, a1, a2] = f1.a, [c0, c1, c2] = f2.b, [, d1, d2] = f2.a;
    for (let i = 0; i < n; i++) {
      const v = x[i];
      const y = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = v;
      const z = c0 * y + c1 * y1 + c2 * y2 - d1 * z1 - d2 * z2; y2 = y1; y1 = y; z2 = z1; z1 = z;
      acc += z * z;
      if (++k === hop) { out[h++] = acc; acc = 0; k = 0; }
    }
    if (k) out[h] = acc;
    return out;
  }

  /** Interpolation filters of the true-peak meter: one row of taps per fractional position 1/4, 2/4, 3/4 */
  const phaseCache = {};
  function phases() {
    const key = CONFIG.oversample + ':' + CONFIG.interpTaps;
    if (phaseCache[key]) return phaseCache[key];
    const os = CONFIG.oversample, T = CONFIG.interpTaps, half = T / 2, rows = [];
    for (let p = 1; p < os; p++) {
      const frac = p / os, row = new Float64Array(T);
      let sum = 0;
      for (let j = 0; j < T; j++) {
        const t = (j - half + 1) - frac;                       // distance (in samples) from the wanted point
        const sinc = t === 0 ? 1 : Math.sin(Math.PI * t) / (Math.PI * t);
        const w = 0.5 + 0.5 * Math.cos(Math.PI * t / (half + 0.5));   // Hann window over the span
        row[j] = sinc * w; sum += row[j];
      }
      for (let j = 0; j < T; j++) row[j] /= sum;                   // unity gain at low frequencies
      rows.push(row);
    }
    return (phaseCache[key] = rows);
  }
  /**
   * Peak of every sample position including the points between samples (4× oversampled), for linked
   * channels: out[i] = max over channels of |x[i]| and |x(i + 1/4)|, |x(i + 2/4)|, |x(i + 3/4)|.
   */
  async function truePeaks(chans, out) {
    const rows = phases(), T = CONFIG.interpTaps, half = T / 2, n = chans[0].length;
    out.fill(0);
    for (const x of chans) {
      for (let i = 0; i < n; i++) {
        let m = Math.abs(x[i]);
        if (i >= half - 1 && i + half < n) {
          const base = i - half + 1;
          for (let r = 0; r < rows.length; r++) {
            const row = rows[r]; let s = 0;
            for (let j = 0; j < T; j++) s += row[j] * x[base + j];
            const a = Math.abs(s); if (a > m) m = a;
          }
        }
        if (m > out[i]) out[i] = m;
        if ((i & (CONFIG.yieldEvery - 1)) === 0 && i) await pause();
      }
    }
    return out;
  }

  /* ========================================================================= MEASURE ==== */
  /**
   * Loudness of a mix. chans = [Float32Array…] (1 or 2 channels), sr = sample rate.
   * Returns { integrated (LUFS, −Infinity = silence), truePeak (dBTP), samplePeak (dBFS), shortTermMax (LUFS) }.
   */
  L.measure = async function (chans, sr) {
    const hop = Math.round(sr * CONFIG.hopSec), perBlock = Math.round(CONFIG.blockSec / CONFIG.hopSec), perShort = Math.round(CONFIG.shortTermSec / CONFIG.hopSec);
    const energies = chans.map(x => hopEnergies(x, sr, hop));
    const hops = energies[0].length, sum = new Float64Array(hops);
    energies.forEach(e => { for (let i = 0; i < hops; i++) sum[i] += e[i]; });      // channel weights 1.0 (L, R)
    const blocks = [];
    const blockLen = hop * perBlock;
    for (let i = 0; i + perBlock <= hops; i++) { let e = 0; for (let k = 0; k < perBlock; k++) e += sum[i + k]; blocks.push(e / blockLen); }
    if (!blocks.length && hops) { let e = 0; for (let i = 0; i < hops; i++) e += sum[i]; blocks.push(e / Math.max(1, chans[0].length)); }
    const lufs = z => -0.691 + 10 * Math.log10(z);
    const abs = blocks.filter(z => z > 0 && lufs(z) > CONFIG.absoluteGate);
    let integrated = -Infinity;
    if (abs.length) {
      const rel = lufs(abs.reduce((a, b) => a + b, 0) / abs.length) + CONFIG.relativeGate;
      const kept = abs.filter(z => lufs(z) > rel);
      if (kept.length) integrated = lufs(kept.reduce((a, b) => a + b, 0) / kept.length);
    }
    let shortTermMax = -Infinity;
    for (let i = 0; i + perShort <= hops; i++) { let e = 0; for (let k = 0; k < perShort; k++) e += sum[i + k]; const v = lufs(e / (hop * perShort)); if (v > shortTermMax) shortTermMax = v; }
    let sp = 0; chans.forEach(x => { for (let i = 0; i < x.length; i++) { const a = Math.abs(x[i]); if (a > sp) sp = a; } });
    const tp = await truePeaks(chans, new Float32Array(chans[0].length));
    let tpMax = 0; for (let i = 0; i < tp.length; i++) if (tp[i] > tpMax) tpMax = tp[i];
    return { integrated, truePeak: db(tpMax), samplePeak: db(sp), shortTermMax };
  };

  /* ======================================================================== LIMITER ==== */
  /**
   * Gain curve of a look-ahead true-peak limiter (linked channels). Never lets a sample or an
   * in-between point pass the ceiling: the needed gain is held over the look-ahead window (sliding
   * minimum), smoothed by a moving average of the same length (the gain starts going down before the
   * peak, so there is no click) and released slowly. Returns the deepest reduction in dB (0 = untouched).
   */
  async function limiterGain(chans, ceiling, sr, gain) {
    const n = chans[0].length, la = Math.max(1, Math.round(CONFIG.lookaheadSec * sr));
    await truePeaks(chans, gain);
    let touched = false;
    for (let i = 0; i < n; i++) { const p = gain[i]; gain[i] = p > ceiling ? ceiling / p : 1; if (gain[i] < 1) touched = true; }
    if (!touched) return { reductionDb: 0, curve: null };
    // sliding minimum over [i, i + la] (monotonic queue), written into minG
    const minG = new Float32Array(n), q = new Int32Array(n + la + 1);
    let head = 0, tail = 0;
    for (let i = n - 1; i >= 0; i--) {
      while (tail > head && gain[q[tail - 1]] >= gain[i]) tail--;
      q[tail++] = i;
      while (q[head] > i + la) head++;
      minG[i] = gain[q[head]];
    }
    // moving average over [i − la, i] (each value ≤ the need at i, so the average is too) → gain
    let acc = 0;
    for (let i = 0; i < n; i++) {
      acc += minG[i];
      if (i - la - 1 >= 0) acc -= minG[i - la - 1];
      gain[i] = acc / Math.min(i + 1, la + 1);
    }
    // the first la samples of the average include fewer values: keep them under the need too
    for (let i = 0; i < Math.min(n, la); i++) gain[i] = Math.min(gain[i], minG[i]);
    // release: the gain goes down at once and comes back up slowly
    const rel = 1 - Math.exp(-1 / (CONFIG.releaseSec * sr));
    let g = 1, deepest = 1;
    for (let i = 0; i < n; i++) {
      const want = gain[i];
      g = want < g ? want : g + (want - g) * rel;
      gain[i] = g; if (g < deepest) deepest = g;
      if ((i & (CONFIG.yieldEvery - 1)) === 0 && i) await pause();
    }
    return { reductionDb: -db(deepest), curve: gain };
  }

  /* ====================================================================== NORMALIZE ==== */
  /**
   * Bring a rendered mix to a target loudness with a true-peak ceiling.
   *   buffer   AudioBuffer (or { sampleRate, numberOfChannels, length, getChannelData })
   *   opts     { target: −14 (LUFS), ceiling: −1 (dBTP), onProgress(text, 0..1) }
   * Returns { buffer (a new AudioBuffer), before, after, gainDb, limitedDb }.
   * Throws when the mix is silent.
   */
  L.normalize = async function (buffer, opts = {}) {
    const target = Number.isFinite(opts.target) ? opts.target : -14;
    const ceilingDb = Number.isFinite(opts.ceiling) ? opts.ceiling : -1;
    const ceiling = Math.pow(10, ceilingDb / 20), sr = buffer.sampleRate, n = buffer.length;
    const step = (t, p) => opts.onProgress && opts.onProgress(t, p);
    const src = []; for (let c = 0; c < buffer.numberOfChannels; c++) src.push(buffer.getChannelData(c));
    step('Measuring loudness…', 0.05);
    const before = await L.measure(src, sr);
    if (!Number.isFinite(before.integrated)) throw Error('The mix is silent: there is nothing to normalize.');
    let gainDb = Math.min(CONFIG.maxBoostDb, target - before.integrated);
    const out = src.map(() => new Float32Array(n)), curve = new Float32Array(n);
    let after = null, limitedDb = 0;
    for (let pass = 0; pass < CONFIG.passes; pass++) {
      step(pass ? 'Limiter · second pass…' : 'Limiter (true peak ' + ceilingDb + ' dBTP)…', 0.25 + pass * 0.35);
      const g = Math.pow(10, gainDb / 20);
      for (let c = 0; c < src.length; c++) { const s = src[c], o = out[c]; for (let i = 0; i < n; i++) o[i] = s[i] * g; }
      const lim = await limiterGain(out, ceiling, sr, curve);
      limitedDb = lim.reductionDb;
      if (lim.curve) for (const o of out) for (let i = 0; i < n; i++) o[i] *= lim.curve[i];
      step('Checking the result…', 0.45 + pass * 0.35);
      after = await L.measure(out, sr);
      // the limiter took some loudness away: try once more with a little more gain (never more than +3 dB)
      const short = target - after.integrated;
      if (pass + 1 < CONFIG.passes && short > 0.3 && limitedDb > 0) gainDb = Math.min(gainDb + Math.min(short, 3), CONFIG.maxBoostDb);
      else break;
    }
    // last safety: a tiny static trim if an in-between point is still above the ceiling
    if (after.truePeak > ceilingDb + 0.01) {
      const t = Math.pow(10, (ceilingDb - after.truePeak - 0.02) / 20);
      for (const o of out) for (let i = 0; i < n; i++) o[i] *= t;
      after = await L.measure(out, sr);
    }
    const result = typeof AudioBuffer === 'function' ? new AudioBuffer({ length: n, numberOfChannels: out.length, sampleRate: sr }) : null;
    const buf = result || { sampleRate: sr, numberOfChannels: out.length, length: n, duration: n / sr, getChannelData: c => out[c] };
    if (result) out.forEach((o, c) => result.copyToChannel(o, c));
    step('Loudness ready', 1);
    return { buffer: buf, before, after, gainDb, limitedDb, target, ceiling: ceilingDb };
  };
})(window.SDAW);
