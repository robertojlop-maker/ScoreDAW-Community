/* Recorded violin, viola and cello with dynamic layers and bow / pizzicato articulations.
 *
 * STEADY LOUDNESS (2026-12-08): the recordings differ a lot from note to note (the held tones of
 * the solo violin vary by 10 dB, its staccato samples by more than 25 dB) and the soft layer of the
 * violin needs 0.7–2.3 s to reach its level (it fades in). Every recording is now measured once when
 * it is decoded and played at the level its velocity asks for:
 *   · each sample is scaled to the bank's own level of its articulation (the median of its loud layer);
 *   · an arco note follows a gain curve that levels the slow start of the bow and the swells of the
 *     recording, so a fast note is as present as a long one and a long note does not grow louder;
 *   · when the soft layer fades in too slowly, arco notes use the loud layer at a lower level with a
 *     gentle low-pass for soft velocities (a lighter, darker bow).
 * The percussion, glockenspiel and organ banks keep their recorded balance (see CONFIG.exclude).
 */
(function (SDAW) {
  'use strict';

  /* ================================================================ CONFIG == */
  const CONFIG = {
    frame: .01,                                   // seconds per loudness measurement
    exclude: ['timpani', 'orch-percussion', 'glockenspiel', 'organ'],   // played as recorded
    artGain: { arco: 1, short: 1.25, pizz: 1 },   // on top of each articulation's own level: short notes +2 dB (a 0.1 s note sounds softer than a held one)
    shortWindow: .12,                             // a short / pizzicato sample is measured over its first 0.12 s (what a fast note lets you hear)
    speakAt: .25,                                 // a short sample speaks where its tone reaches 25 % of its peak (−12 dB)…
    preRoll: .015,                                // …and starts 15 ms before that (the attack stays natural)
    shortToArco: true,                            // short notes sit at the level of the held notes (a fast run is as present as the long notes)
    softLayerDb: -2,                              // a soft-layer sample sits a little below the loud one at the same velocity
    levelExp: .85,                                // how much the swells are flattened (1 = completely, 0 = not at all)
    boostMax: 4,                                  // most the slow start of a bow is raised (×4 = +12 dB)
    cutMin: .5,                                   // most a swell is lowered (×0.5 = −6 dB)
    attackFrames: 1,                              // smoothing of the measurement in the first 0.25 s (±1 frame = 30 ms)
    sustainFrames: 6,                             // smoothing after it (±6 frames = 130 ms: the vibrato keeps its life)
    step: [.02, .06],                             // gain points every 20 ms at the start of a note, every 60 ms after 0.3 s
    slowAttack: .4,                               // a soft arco layer that needs more than 0.4 s to speak is not used
    soft: { below: 100, hz: 3000, oct: 3 },       // loud layer at a soft velocity: low-pass at hz × 2^(oct × vel / 127)
    violinBoostDb: 6.5                            // the solo violin bank sits this much above its recordings (it leads)
  };

  const base = new URL('../assets/bowed-strings/', document.currentScript.src);
  const packs = new Map(), loads = new Map();
  const decoded = new WeakMap(), iterations = new Map();
  const B = SDAW.bowed = {};
  B.CONFIG = CONFIG;

  B.register = (id, rows) => packs.set(id, rows);

  function load(id) {
    if (packs.has(id)) return Promise.resolve(packs.get(id));
    if (!loads.has(id)) {
      const job = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = new URL(id + '.js?v=vsco2-1', base);
        script.onload = () => { script.remove(); packs.has(id) ? resolve(packs.get(id)) : reject(new Error('Missing string sample bank ' + id)); };
        script.onerror = () => { script.remove(); reject(new Error('Could not load string sample bank ' + id)); };
        document.head.appendChild(script);
      });
      loads.set(id, job);
      job.catch(() => loads.delete(id));
    }
    return loads.get(id);
  }

  // Read-only Opus packs shared with the ensemble player.
  B.recordings = load;

  // Find the voiced body of the recording, then match phase at its loop boundaries.
  function sustainLoop(buffer, root, offset) {
    const data = buffer.getChannelData(0), rate = buffer.sampleRate;
    const period = Math.round(rate / (440 * Math.pow(2, (root - 69) / 12)));
    const frame = Math.ceil(rate * .02), energies = [];
    const first = Math.ceil(offset * rate);
    let peak = 0;
    for (let at = first; at + frame <= data.length; at += frame) {
      let energy = 0;
      for (let i = at; i < at + frame; i += 2) energy += data[i] ** 2;
      energies.push(energy);
      peak = Math.max(peak, energy);
    }
    let startFrame = 0, endFrame = 0, cursor = 0;
    energies.forEach((energy, i) => {
      if (energy < peak * .16) cursor = i + 1;
      else if (i + 1 - cursor > endFrame - startFrame) { startFrame = cursor; endFrame = i + 1; }
    });
    if (!peak || endFrame - startFrame < 3) return null;
    const activeStart = first + startFrame * frame, activeLength = (endFrame - startFrame) * frame;
    const start = Math.round(activeStart + activeLength * .18);
    const ideal = Math.round(activeStart + activeLength * .82);
    let best = Infinity, end = ideal;
    for (let j = ideal - period; j <= ideal + period; j++) {
      let error = 0, energy = 0;
      for (let i = -period; i < period; i += 2) {
        const l = data[start + i], r = data[j + i];
        error += (l - r) ** 2;
        energy += l * l + r * r;
      }
      const cost = error / Math.max(energy, .000001);
      if (cost < best) { best = cost; end = j; }
    }
    return [start / rate, end / rate];
  }

  // Remove the recording's leading silence while leaving the physical attack intact.
  function attackOffset(buffer) {
    const data = buffer.getChannelData(0);
    let peak = 0;
    for (let i = 0; i < data.length; i += 2) peak = Math.max(peak, Math.abs(data[i]));
    const threshold = peak * .015, window = Math.ceil(buffer.sampleRate * .003);
    for (let i = 0; i < data.length; i += window) {
      let strong = 0;
      for (let j = i; j < Math.min(data.length, i + window); j++) if (Math.abs(data[j]) > threshold) strong++;
      if (strong >= window / 4) return Math.max(0, i / buffer.sampleRate - .008);
    }
    return 0;
  }

  /* ------------------------------------------------------------ LOUDNESS -- */
  /** RMS of every frame of a recording (all channels together) */
  function envelope(buffer) {
    const n = Math.max(1, Math.round(buffer.sampleRate * CONFIG.frame)), frames = Math.floor(buffer.length / n);
    const env = new Float32Array(Math.max(1, frames)), chans = buffer.numberOfChannels;
    for (let c = 0; c < chans; c++) {
      const d = buffer.getChannelData(c);
      for (let f = 0; f < frames; f++) { let e = 0; for (let i = f * n, end = i + n; i < end; i += 2) e += d[i] * d[i]; env[f] += e; }
    }
    const div = chans * Math.ceil(n / 2);
    for (let f = 0; f < env.length; f++) env[f] = Math.sqrt(env[f] / div);
    return env;
  }
  /** the RMS of the frames around i (±w) */
  function around(env, i, w) {
    i = Math.max(0, Math.min(env.length - 1, Math.round(i)));
    let e = 0, k = 0;
    for (let j = Math.max(0, i - w); j <= Math.min(env.length - 1, i + w); j++) { e += env[j] * env[j]; k++; }
    return Math.sqrt(e / Math.max(1, k));
  }
  const median = a => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : 0; };
  /**
   * Measure every sample of a bank: its steady level (ref), how fast it speaks (t80) and the scale
   * (norm) that brings it to the bank's level. Banks in CONFIG.exclude are left as recorded.
   */
  function measure(id, samples) {
    const F = CONFIG.frame;
    samples.forEach(s => {
      s.env = envelope(s.buffer);
      const on = Math.floor(s.offset / F);
      if (s.art === 'arco') {
        // the held tone: the loop region (the steady body of the note) or 0.5–6 s after the start
        const a = s.loop ? Math.floor(s.loop[0] / F) : on + 50, b = s.loop ? Math.ceil(s.loop[1] / F) : Math.min(s.env.length, on + 600);
        const vals = []; for (let i = a; i < b; i++) vals.push(around(s.env, i, CONFIG.sustainFrames));
        s.ref = median(vals) || around(s.env, on + 20, 3);
        let k = on; while (k < s.env.length && around(s.env, k, CONFIG.attackFrames) < s.ref * .8) k++;
        s.t80 = (k - on) * F;
      } else {
        // a short note / pizzicato speaks where its tone reaches a quarter of its peak (a flute staccato starts with
        // 80–150 ms of breath): a fast note starts there, on time, and is measured over its first 0.12 s
        let mx = 0; for (let i = on; i < s.env.length; i++) mx = Math.max(mx, s.env[i]);
        let k = on; while (k < s.env.length - 1 && s.env[k] < mx * CONFIG.speakAt) k++;
        s.speak = Math.max(s.offset, k * F - CONFIG.preRoll);
        const a = Math.floor(s.speak / F), n = Math.max(1, Math.round(CONFIG.shortWindow / F));
        let e = 0; for (let i = a; i < Math.min(s.env.length, a + n); i++) e += s.env[i] * s.env[i];
        s.ref = Math.sqrt(e / n);
      }
    });
    if (CONFIG.exclude.includes(id)) { samples.forEach(s => { s.norm = 1; s.level = false; }); return { target: 0, slowSoft: false }; }
    // the level of each articulation = the median of its loud layer (the bank's own balance between arco, short and pizz)
    const levels = {};
    [...new Set(samples.map(s => s.art))].forEach(a => {
      const all = samples.filter(s => s.art === a), loud = all.filter(s => s.layer === 1);
      levels[a] = { ref: median((loud.length ? loud : all).map(s => s.ref)), both: loud.length > 0 && loud.length < all.length };
    });
    const arcoLoud = samples.filter(s => s.art === 'arco' && s.layer === 1), soft = samples.filter(s => s.art === 'arco' && s.layer === 0);
    const slowSoft = !!(soft.length && arcoLoud.length && median(soft.map(s => s.t80)) > CONFIG.slowAttack);
    samples.forEach(s => {
      const L = levels[s.art];
      const base = s.art === 'short' && CONFIG.shortToArco && levels.arco ? levels.arco.ref : L.ref;
      const want = base * (CONFIG.artGain[s.art] || 1) * (s.layer === 0 && L.both ? 10 ** (CONFIG.softLayerDb / 20) : 1);
      s.norm = s.ref > 0 && L.ref > 0 ? Math.max(.05, Math.min(20, want / s.ref)) : 1;
      s.level = s.art === 'arco';
    });
    return { target: levels.arco ? levels.arco.ref : 0, slowSoft };
  }
  /**
   * The gain curve of an arco note: a factor every few ms that brings the recording to its steady
   * level (the slow start of the bow is raised, the swells are lowered). Times are seconds after the
   * note starts; the buffer time follows the playback rate and the loop.
   */
  function levelCurve(s, offset, rate, from, to, loop) {
    const F = CONFIG.frame, out = [];
    const bufAt = dt => {
      let b = offset + dt * rate;
      if (loop && b > loop[1]) b = loop[0] + (b - loop[0]) % Math.max(.01, loop[1] - loop[0]);
      return b;
    };
    const factor = dt => {
      const e = around(s.env, bufAt(dt) / F, dt < .25 ? CONFIG.attackFrames : CONFIG.sustainFrames);
      const f = e > 1e-7 ? Math.pow(s.ref / e, CONFIG.levelExp) : CONFIG.boostMax;
      return Math.max(CONFIG.cutMin, Math.min(CONFIG.boostMax, f));
    };
    out.push([from, factor(from)]);
    for (let dt = from; dt < to - 1e-4;) {
      dt = Math.min(to, dt + (dt < .3 ? CONFIG.step[0] : CONFIG.step[1]));
      out.push([dt, factor(dt)]);
    }
    return out;
  }

  function bank(context, id) {
    if (!decoded.has(context)) decoded.set(context, new Map());
    const cache = decoded.get(context);
    if (!cache.has(id)) {
      const entry = { samples: null };
      cache.set(id, entry);
      entry.ready = load(id).then(async rows => {
        const result = [];
        // Limit simultaneous decodes to keep memory bounded.
        for (let i = 0; i < rows.length; i += 8) {
          const group = await Promise.all(rows.slice(i, i + 8).map(async ([art, root, layer, rr, data]) => {
            const buffer = await context.decodeAudioData((Uint8Array.fromBase64 ? Uint8Array.fromBase64(data) : Uint8Array.from(atob(data), c => c.charCodeAt(0))).buffer);
            const offset = attackOffset(buffer);
            return { art, root, layer, rr, buffer, offset, loop: art === 'arco' ? sustainLoop(buffer, root, offset) : null };
          }));
          result.push(...group);
        }
        Object.assign(entry, measure(id, result));     // steady loudness (see CONFIG)
        entry.samples = result;
      }).catch(error => { cache.delete(id); throw error; });
    }
    return cache.get(id);
  }

  // every recorded bank of assets/bowed-strings (strings, woodwinds, brass, timpani, orchestral percussion)
  const BANKS = ['violin', 'violin-section', 'viola', 'solo-viola', 'cello', 'contrabass', 'flute', 'oboe', 'clarinet', 'bassoon',
    'horn', 'trumpet', 'trombone', 'tuba', 'timpani', 'orch-percussion', 'organ', 'glockenspiel'];
  // loudness match of the banks (1 = as recorded)
  const LEVEL = { 'solo-viola': .8, viola: .94, cello: 1, 'violin-section': 1.06, contrabass: 1.05, flute: .9, oboe: .85, clarinet: .9, bassoon: .95,
    horn: .95, trumpet: .8, trombone: .88, tuba: .95, timpani: 1.1, 'orch-percussion': 1, organ: .55, glockenspiel: .7 };
  const instrument = track => BANKS.includes(track.params?.bowed) ? track.params.bowed : 'violin';
  B.whenReady = (track, context) => {
    if (track.engine !== 'bowed') return null;
    const entry = bank(context, instrument(track));
    return entry.samples ? null : entry.ready;
  };

  // Separate phrase histories for live playback, previews and offline export.
  const fluteLines = new WeakMap();
  B.play = function (context, track, pitch, time, duration, opts, input, keep) {
    const id = instrument(track), entry = bank(context, id);
    if (!entry.samples) { entry.ready.catch(() => {}); return false; }
    const tech = opts.tech || {}, velocity = opts.vel ?? 96;
    const slur = tech.bowSlur;
    const flute = id === 'flute';
    let joined = false;
    if (flute) {
      let lines = fluteLines.get(context);
      if (!lines) fluteLines.set(context, lines = new WeakMap());
      const prev = lines.get(track);
      joined = prev && !slur && !tech.accent && !tech.stacc && !prev.short &&
        time > prev.start + .04 && Math.abs(time - prev.end) <= .05 &&
        pitch !== prev.pitch && Math.abs(pitch - prev.pitch) <= 5;
      lines.set(track, {start:time, end:time+duration, pitch, short:tech.stacc || duration < .16});
    }
    const legatoIn = joined || slur === 'continue' || slur === 'stop';
    const legatoOut = slur === 'continue' || slur === 'start';
    const art = tech.pizz ? 'pizz' : tech.stacc || (!tech.arco && !opts.heldBow && duration < .16) ? 'short' : 'arco';
    let layer = Number(velocity >= 87);
    let cost = Infinity, choices = [];
    let recordedArt = id === 'solo-viola' && art === 'short' ? 'arco' : art;
    // a bank without this articulation (woodwinds have no pizzicato, percussion only one-shots) uses the closest one
    if (!entry.samples.some(s => s.art === recordedArt)) recordedArt = ['arco', 'short', 'pizz'].find(a => entry.samples.some(s => s.art === a)) || recordedArt;
    // the soft arco layer fades in too slowly (solo violin: 0.7–2.3 s): the loud layer, played softer and darker
    const lighter = recordedArt === 'arco' && layer === 0 && entry.slowSoft;
    if (lighter) layer = 1;
    for (const sample of entry.samples) {
      if (sample.art !== recordedArt) continue;
      const score = Math.abs(pitch - sample.root) * 2 + Number(sample.layer !== layer);
      if (score < cost) { choices = []; cost = score; }
      if (score === cost) choices.push(sample);
    }
    if (!choices.length) return false;
    const key = id + ':' + art + ':' + pitch + ':' + layer;
    const next = iterations.get(key) || 0;
    const sample = choices[next % choices.length];
    iterations.set(key, (next + 1) % choices.length);

    const src = context.createBufferSource(), gain = context.createGain();
    // a soft velocity on the loud layer: a gentle low-pass (a lighter bow sounds darker)
    let tone = null;
    if ((lighter || (recordedArt === 'arco' && entry.slowSoft)) && velocity < CONFIG.soft.below) {
      tone = context.createBiquadFilter();
      tone.type = 'lowpass'; tone.Q.value = .5;
      tone.frequency.value = Math.min(20000, CONFIG.soft.hz * 2 ** (CONFIG.soft.oct * velocity / 127));
    }
    src.buffer = sample.buffer;
    const rate = Math.pow(2, (pitch - sample.root) / 12);
    src.playbackRate.value = rate;
    const release = legatoOut ? .026 : flute ? (art === 'short' ? .075 : duration > .7 ? .23 : .12) : art === 'arco' ? .16 : .11;
    if (flute) {
      src.finishFlute = now => {
        if (time > now) { src.stop(now); return; }
        if (time + duration <= now + .025) return; // already has its release
        gain.gain.cancelAndHoldAtTime(now);
        gain.gain.setTargetAtTime(0, now, .043);
        src.stop(now + .26);
      };
      if (art === 'arco') {
        // Subtle pressure changes, retaining the recorded player's own vibrato.
        src.detune.setValueAtTime(legatoIn ? 0 : -5, time);
        src.detune.linearRampToValueAtTime(0, time + Math.min(.08, duration * .3));
        if (duration > .45) {
          for (let dt = .24; dt < duration * .85; dt += .016) {
            const depth = tech.vib || tech.wvib ? 9 : 2.4;
            const cents = depth * Math.min(1,(dt-.24)/.48) * Math.sin(6.283185*(4.9*dt+.055*Math.sin(6*dt)));
            src.detune.linearRampToValueAtTime(cents, time + dt);
          }
          src.detune.linearRampToValueAtTime(0, time + duration * .9);
          src.detune.linearRampToValueAtTime(legatoOut ? 0 : -4, time + duration);
        }
      }
    }
    const skipAttack = legatoIn ? Math.min(.072, sample.buffer.duration / 8) : 0;
    const offset = opts.heldBow && sample.loop ? sample.loop[0] : (sample.speak ?? sample.offset) + skipAttack;
    if (sample.loop && (opts.heldBow || offset + (duration + release) * rate > sample.loop[1])) {
      src.loop = true;
      [src.loopStart, src.loopEnd] = sample.loop;
    }
    // Bring the quieter solo violin recordings up to the ensemble, with room for the lead (the same for every velocity:
    // a boost that grew with the velocity made the loud notes jump out).
    const level = LEVEL[id] ?? .85 * 10 ** (CONFIG.violinBoostDb / 20);
    // the velocity alone decides the loudness: every sample is first brought to the bank's level (norm)
    const peak = (.16 + .84 * (velocity / 127) ** 1.45) * level * (sample.norm || 1);
    const attack = Math.min(duration * .25, flute && art === 'arco' ?
      (legatoIn ? .019 : tech.accent ? .009 : .054 - .035 * velocity / 127) : legatoIn ? .016 : art === 'arco' ? .022 : .003);
    gain.gain.setValueAtTime(.0001, time);
    let endValue = peak;
    if (sample.level && sample.env && duration > attack + .005) {
      // arco: follow the recording so its level stays steady (the bow's slow start raised, its swells lowered)
      const curve = levelCurve(sample, offset, rate, attack, duration, src.loop ? sample.loop : null);
      if (flute) {
        const shape = Math.min(1, duration / .95);
        for (const pt of curve) {
          const u = pt[0] / duration;
          const arch = Math.sin(Math.PI*u);
          const pressure = 1 + shape*(.16*arch - .17*u*u) + (tech.accent ? .18*Math.exp(-pt[0]/.08) : 0);
          pt[1] = pressure * Math.pow(pt[1], .76 + .24*Math.max(0,1-pt[0]/.18));
        }
      }
      gain.gain.linearRampToValueAtTime(Math.max(.0001, peak * curve[0][1]), time + attack);
      for (let i = 1; i < curve.length; i++) gain.gain.linearRampToValueAtTime(Math.max(.0001, peak * curve[i][1]), time + curve[i][0]);
      endValue = Math.max(.0001, peak * curve[curve.length - 1][1]);
    } else gain.gain.linearRampToValueAtTime(peak, time + attack);
    gain.gain.setValueAtTime(endValue, time + duration);
    if (legatoOut) gain.gain.linearRampToValueAtTime(.0001, time + duration + release);
    else if (flute) gain.gain.setTargetAtTime(0,time+duration,release/5);
    else gain.gain.exponentialRampToValueAtTime(.0001, time + duration + release);
    if (tone) src.connect(tone).connect(gain).connect(input); else src.connect(gain).connect(input);
    src.onended = () => { src.disconnect(); gain.disconnect(); if (tone) tone.disconnect(); };
    src.start(time, offset);
    src.stop(time + duration + release + .02);
    keep(src, time + duration + release + .02);
    return true;
  };
})(window.SDAW);
