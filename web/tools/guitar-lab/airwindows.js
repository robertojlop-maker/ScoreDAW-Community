/* =====================================================================
 *  GUITAR LAB — airwindows.js : AIRWINDOWS EFFECTS (AudioWorklet)
 *  ---------------------------------------------------------------------
 *  JavaScript ports of eight Airwindows plugins by Chris Johnson
 *  (https://github.com/airwindows/airwindows — MIT licence, see CREDITS.md).
 *  The DSP of every effect is a line-by-line port of the plugin's
 *  "processReplacing" routine (the 32-bit float path of the VST source);
 *  only the final 32-bit dither is left out (the Web Audio graph is float).
 *
 *    processor        Airwindows plugin   used as
 *    'aw-chorus'      Chorus              chorus and flanger (short range)
 *    'aw-ensemble'    Ensemble            many-voice ensemble chorus
 *    'aw-vibrato'     Vibrato             pitch vibrato (Uni-Vibe-like with FM)
 *    'aw-tremolo'     Tremolo             tube-style amplitude tremolo
 *    'aw-tapedelay'   TapeDelay2          tape echo with filtered repeats
 *    'aw-galactic'    Galactic            huge modulated reverb
 *    'aw-drive'       Drive               overdrive pedal
 *    'aw-density'     Density             saturation / fuzz pedal
 *
 *  HOW TO USE (main thread)
 *      await GL.awEnsure(ctx)                 module loaded in that AudioContext
 *      const node = GL.awNode(ctx, 'aw-chorus', { A: 0.3, B: 0.4, C: 0.5 })
 *      GL.awSet(node, { C: 0.7 })             change parameters (A … F, 0..1)
 *      GL.awDispose(node)                     the processor ends (frees CPU)
 *  Every processor is stereo in / stereo out (a mono input is used on both
 *  sides). Parameters are the plugin's own knobs A … F (0..1), exactly as in
 *  the original; a few take an extra value in natural units (see GL.AW below).
 *
 *  Sample rate: the originals scale some timings by (rate / 44100). Where the
 *  original multiplies an LFO speed by that factor (Chorus, Ensemble) the
 *  port DIVIDES instead, so a knob means the same speed at 44.1 and 48 kHz.
 * ===================================================================== */
(function () {
  'use strict';
  const GL = window.GL = window.GL || {};

  /* ============================================================ CONFIG == */
  GL.AW_CONFIG = {
    tailSeconds: { 'aw-galactic': 14, 'aw-tapedelay': 12, default: 0.5 },   // keeps running this long after the input stops
    blockLimit: 128                                                          // frames per render quantum (Web Audio)
  };

  /** Knob descriptions (shown in the help texts) and factory values */
  GL.AW = {
    'aw-chorus':    { name: 'Airwindows Chorus',     knobs: { A: 'Speed', B: 'Range', C: 'Dry/Wet' }, def: { A: 0.5, B: 0.5, C: 0.5 } },
    'aw-ensemble':  { name: 'Airwindows Ensemble',   knobs: { A: 'Ensemble (voices)', B: 'Fullness / speed', C: 'Brighten', D: 'Dry/Wet' }, def: { A: 0.5, B: 0, C: 1, D: 1 } },
    'aw-vibrato':   { name: 'Airwindows Vibrato',    knobs: { A: 'Speed', B: 'Depth', C: 'FM Speed', D: 'FM Depth', E: 'Inv/Wet' }, def: { A: 0.3, B: 0, C: 0.4, D: 0, E: 1 } },
    'aw-tremolo':   { name: 'Airwindows Tremolo',    knobs: { A: 'Speed', B: 'Depth' }, def: { A: 0.5, B: 1 } },
    'aw-tapedelay': { name: 'Airwindows TapeDelay2', knobs: { A: 'Time', B: 'Regen', C: 'Freq', D: 'Reso', E: 'Flutter', F: 'Dry/Wet' }, def: { A: 1, B: 0, C: 0.5, D: 0, E: 0, F: 1 } },
    'aw-galactic':  { name: 'Airwindows Galactic',   knobs: { A: 'Replace', B: 'Brightness', C: 'Detune', D: 'Bigness', E: 'Dry/Wet' }, def: { A: 0.5, B: 0.5, C: 0.5, D: 1, E: 1 } },
    'aw-drive':     { name: 'Airwindows Drive',      knobs: { A: 'Drive', B: 'Highpass', C: 'Out Level', D: 'Dry/Wet' }, def: { A: 0, B: 0, C: 1, D: 1 } },
    'aw-density':   { name: 'Airwindows Density',    knobs: { A: 'Density', B: 'Highpass', C: 'Out Level', D: 'Dry/Wet' }, def: { A: 0.2, B: 0, C: 1, D: 1 } }
  };

  /* ===================================================== THE WORKLET == */
  /* Everything inside awMain runs in the AudioWorkletGlobalScope (its source
   * text becomes the module): no access to GL or the page from here. */
  GL.awMain = function () {
    const PI = 3.141592653589793238, TUPI = PI * 2;

    /** Common base: parameters by port message, silence detection, dispose */
    class AwBase extends AudioWorkletProcessor {
      constructor(options) {
        super();
        const o = (options && options.processorOptions) || {};
        this.p = Object.assign({}, this.defaults(), o.params || {});
        this.tail = Math.round((o.tail || 0.5) * sampleRate);
        this.quiet = this.tail;                  // frames processed since the input went away
        this.dead = false;
        this.os = sampleRate / 44100;            // Airwindows "overallscale"
        this.port.onmessage = e => {
          const d = e.data || {};
          if (d.type === 'set') Object.assign(this.p, d.p || {});
          else if (d.type === 'reset') this.init();
          else if (d.type === 'dispose') this.dead = true;
        };
        this.init();
      }
      defaults() { return {}; }
      init() { /* state of the effect */ }
      process(inputs, outputs) {
        if (this.dead) return false;
        const out = outputs[0]; if (!out || !out.length) return true;
        const oL = out[0], oR = out[1] || out[0], n = oL.length;
        const inp = inputs[0];
        let iL = inp && inp.length ? inp[0] : null, iR = inp && inp.length > 1 ? inp[1] : iL;
        // a connected but silent input counts as "no input" (an idle track costs nothing)
        if (iL) { let pk = 0; for (let i = 0; i < n; i += 4) { const a = Math.abs(iL[i]) + Math.abs(iR[i]); if (a > pk) pk = a; } if (pk < 1e-7) iL = iR = null; }
        if (!iL) {
          // nothing connected: let the tail ring out, then stay silent at no cost
          if (this.quiet >= this.tail) { oL.fill(0); if (oR !== oL) oR.fill(0); return true; }
          this.quiet += n;
          if (!this.zero || this.zero.length !== n) this.zero = new Float32Array(n);
          iL = iR = this.zero;
        } else this.quiet = 0;
        this.block(iL, iR, oL, oR, n);
        // a runaway value (NaN / huge) would silence the whole track: reset the effect
        if (!isFinite(oL[0]) || Math.abs(oL[0]) > 64) { this.init(); oL.fill(0); if (oR !== oL) oR.fill(0); }
        return true;
      }
    }

    /** the Airwindows "air" stage: puts back the highs lost by the interpolation */
    function airState() { return { prev: 0, even: 0, odd: 0, factor: 0 }; }
    function air(s, x, flip) {
      s.factor = s.prev - x;
      if (flip) { s.even += s.factor; s.odd -= s.factor; s.factor = s.even; }
      else { s.odd += s.factor; s.even -= s.factor; s.factor = s.odd; }
      s.odd = (s.odd - ((s.odd - s.even) / 256.0)) / 1.0001;
      s.even = (s.even - ((s.even - s.odd) / 256.0)) / 1.0001;
      s.prev = x;
      return s.factor;
    }

    /* ---------------------------------------------------------- Chorus */
    class AwChorus extends AwBase {
      defaults() { return { A: 0.5, B: 0.5, C: 0.5 }; }
      init() {
        this.total = 16386;
        this.dL = new Float32Array(this.total); this.dR = new Float32Array(this.total);
        this.sweep = PI / 2; this.gcount = 0; this.aL = airState(); this.aR = airState(); this.flip = true;
      }
      block(iL, iR, oL, oR, n) {
        const p = this.p, os = this.os;
        // speed in radians per sample: divided by the rate factor (see header)
        const speed = (p.speedRad !== undefined ? p.speedRad : Math.pow(p.A, 4) * 0.001) / os;
        const loopLimit = Math.floor(this.total * 0.499);
        let range = (p.rangeSmp !== undefined ? p.rangeSmp : Math.pow(p.B, 4) * loopLimit * 0.499) * os;
        range = Math.min(range, loopLimit * 0.48);
        const wet = p.C, modulation = range * wet, dL = this.dL, dR = this.dR;
        for (let i = 0; i < n; i++) {
          let L = iL[i], R = iR[i];
          const dryL = L, dryR = R;
          L += air(this.aL, L, this.flip) * wet;
          R += air(this.aR, R, this.flip) * wet;
          if (this.gcount < 1 || this.gcount > loopLimit) this.gcount = loopLimit;
          let count = this.gcount;
          dL[count + loopLimit] = dL[count] = L;
          dR[count + loopLimit] = dR[count] = R;
          this.gcount--;
          const offset = range + (modulation * Math.sin(this.sweep));
          const fl = Math.floor(offset), fr = offset - fl;
          count += fl;
          L = dL[count] * (1 - fr) + dL[count + 1] + dL[count + 2] * fr - (((dL[count] - dL[count + 1]) - (dL[count + 1] - dL[count + 2])) / 50);
          R = dR[count] * (1 - fr) + dR[count + 1] + dR[count + 2] * fr - (((dR[count] - dR[count + 1]) - (dR[count + 1] - dR[count + 2])) / 50);
          L *= 0.5; R *= 0.5;
          this.sweep += speed; if (this.sweep > TUPI) this.sweep -= TUPI;
          if (wet !== 1.0) { L = (L * wet) + (dryL * (1.0 - wet)); R = (R * wet) + (dryR * (1.0 - wet)); }
          this.flip = !this.flip;
          oL[i] = L; oR[i] = R;
        }
      }
    }

    /* -------------------------------------------------------- Ensemble */
    class AwEnsemble extends AwBase {
      defaults() { return { A: 0.5, B: 0.0, C: 1.0, D: 1.0 }; }
      init() {
        this.dL = new Float32Array(65540); this.dR = new Float32Array(65540);
        this.sweep = new Float64Array(49).fill(PI / 2);
        this.gcount = 0; this.aL = airState(); this.aR = airState(); this.flip = true;
        this.start = new Float64Array(49); this.sinoffset = new Float64Array(49); this.speed = new Float64Array(49);
      }
      block(iL, iR, oL, oR, n) {
        const p = this.p, os = this.os;
        const spd = (p.spdRad !== undefined ? p.spdRad : Math.pow(0.4 + (p.B / 12), 10)) / os;
        const depth = Math.min(0.002 / spd, 300);
        const taps = Math.floor((p.A * 46.0) + 2.9), brighten = p.C, wet = p.D, hapi = PI / taps;
        const start = this.start, sinoffset = this.sinoffset, speed = this.speed, sweep = this.sweep;
        for (let c = 1; c <= taps; c++) { start[c] = depth * c; sinoffset[c] = hapi * (c - 1); speed[c] = spd / (1 + (c / taps)); }
        const dL = this.dL, dR = this.dR, norm = 4.0 * Math.sqrt(taps);
        for (let i = 0; i < n; i++) {
          let L = iL[i], R = iR[i];
          const dryL = L, dryR = R;
          L += air(this.aL, L, this.flip) * brighten;
          R += air(this.aR, R, this.flip) * brighten;
          this.flip = !this.flip;
          if (this.gcount < 1 || this.gcount > 32767) this.gcount = 32767;
          let count = this.gcount;
          dL[count + 32767] = dL[count] = L;
          dR[count + 32767] = dR[count] = R;
          let tL = L, tR = R;
          for (let e = 1; e <= taps; e++) {
            const offset = start[e] + (depth * Math.sin(sweep[e] + sinoffset[e]));
            const fl = Math.floor(offset), fo = offset - fl;
            count = this.gcount + fl;
            tL += dL[count] * (1 - fo) + dL[count + 1] + dL[count + 2] * fo - ((dL[count] - dL[count + 1]) - (dL[count + 1] - dL[count + 2])) / 50;
            tR += dR[count] * (1 - fo) + dR[count + 1] + dR[count + 2] * fo - ((dR[count] - dR[count + 1]) - (dR[count + 1] - dR[count + 2])) / 50;
            sweep[e] += speed[e]; if (sweep[e] > TUPI) sweep[e] -= TUPI;
          }
          this.gcount--;
          L = tL / norm; R = tR / norm;
          if (wet !== 1.0) { L = (L * wet) + (dryL * (1.0 - wet)); R = (R * wet) + (dryR * (1.0 - wet)); }
          oL[i] = L; oR[i] = R;
        }
      }
    }

    /* --------------------------------------------------------- Vibrato */
    class AwVibrato extends AwBase {
      defaults() { return { A: 0.3, B: 0.0, C: 0.4, D: 0.0, E: 1.0 }; }
      init() {
        this.pL = new Float64Array(16386); this.pR = new Float64Array(16386);
        this.sweep = PI / 2; this.sweepB = PI / 2; this.gcount = 0; this.aL = airState(); this.aR = airState(); this.flip = false;
      }
      block(iL, iR, oL, oR, n) {
        const p = this.p;
        const speed = p.speedRad !== undefined ? p.speedRad : Math.pow(0.1 + p.A, 6);
        const depth = Math.min(4000, (Math.pow(p.B, 3) / Math.sqrt(speed)) * 4.0);
        const speedB = Math.pow(0.1 + p.C, 6), depthB = Math.pow(p.D, 3) / Math.sqrt(speedB);
        const wet = (p.E * 2.0) - 1.0, pL = this.pL, pR = this.pR;
        for (let i = 0; i < n; i++) {
          let L = iL[i], R = iR[i];
          const dryL = L, dryR = R;
          L += air(this.aL, L, this.flip);
          R += air(this.aR, R, this.flip);
          this.flip = !this.flip;
          if (this.gcount < 1 || this.gcount > 8192) this.gcount = 8192;
          let count = this.gcount;
          pL[count + 8192] = pL[count] = L;
          pR[count + 8192] = pR[count] = R;
          const offset = depth + (depth * Math.sin(this.sweep));
          const fl = Math.floor(offset), fo = offset - fl;
          count += fl;
          L = (pL[count] * (1.0 - fo) + pL[count + 1] + pL[count + 2] * fo - ((pL[count] - pL[count + 1]) - (pL[count + 1] - pL[count + 2])) / 50.0) * 0.5;
          R = (pR[count] * (1.0 - fo) + pR[count + 1] + pR[count + 2] * fo - ((pR[count] - pR[count + 1]) - (pR[count + 1] - pR[count + 2])) / 50.0) * 0.5;
          this.sweep += (speed + (speedB * Math.sin(this.sweepB) * depthB));
          this.sweepB += speedB;
          if (this.sweep > TUPI) this.sweep -= TUPI;
          if (this.sweep < 0.0) this.sweep += TUPI;          // through-zero FM
          if (this.sweepB > TUPI) this.sweepB -= TUPI;
          this.gcount--;
          if (wet !== 1.0) { L = (L * wet) + (dryL * (1.0 - Math.abs(wet))); R = (R * wet) + (dryR * (1.0 - Math.abs(wet))); }
          oL[i] = L; oR[i] = R;
        }
      }
    }

    /* --------------------------------------------------------- Tremolo */
    class AwTremolo extends AwBase {
      defaults() { return { A: 0.5, B: 1.0 }; }
      init() {
        this.sweep = PI / 2; this.speedChase = 0; this.depthChase = 0; this.speedAmount = 1; this.depthAmount = 0;
        this.lastSpeed = 1000; this.lastDepth = 1000;
      }
      block(iL, iR, oL, oR, n) {
        const p = this.p, os = this.os;
        this.speedChase = p.speedAmt !== undefined ? p.speedAmt : Math.pow(p.A, 4);
        this.depthChase = p.B;
        const speedSpeed = 300 / (Math.abs(this.lastSpeed - this.speedChase) + 1.0);
        const depthSpeed = 300 / (Math.abs(this.lastDepth - this.depthChase) + 1.0);
        this.lastSpeed = this.speedChase; this.lastDepth = this.depthChase;
        const tupi = PI;                                       // (sic) the original sweeps 0..π
        const shape = (x, thickness, out) => {
          let br = Math.abs(x); if (br > 1.57079633) br = 1.57079633;
          br = thickness > 0 ? Math.sin(br) : 1 - Math.cos(br);
          return x > 0 ? (x * (1 - out)) + (br * out) : (x * (1 - out)) - (br * out);
        };
        for (let i = 0; i < n; i++) {
          const dryL = iL[i], dryR = iR[i];
          this.speedAmount = (((this.speedAmount * speedSpeed) + this.speedChase) / (speedSpeed + 1.0));
          this.depthAmount = (((this.depthAmount * depthSpeed) + this.depthChase) / (depthSpeed + 1.0));
          const speed = (0.0001 + (this.speedAmount / 1000.0)) / os;
          const depth = 1.0 - Math.pow(1.0 - this.depthAmount, 5);
          const skew = 1.0 + Math.pow(this.depthAmount, 9);
          const density = ((1.0 - this.depthAmount) * 2.0) - 1.0;
          const offset = Math.sin(this.sweep);
          this.sweep += speed; if (this.sweep > tupi) this.sweep -= tupi;
          let control = Math.abs(offset);
          if (density > 0) control = (control * (1.0 - density)) + (Math.sin(control) * density);
          else control = (control * (1.0 + density)) + ((1 - Math.cos(control)) * -density);
          const thickness = ((control * 2.0) - 1.0) * skew, out = Math.abs(thickness);
          let L = shape(dryL, thickness, out) * (1.0 - control) * 2.0;
          let R = shape(dryR, thickness, out) * (1.0 - control) * 2.0;
          oL[i] = (dryL * (1 - depth)) + (L * depth);
          oR[i] = (dryR * (1 - depth)) + (R * depth);
        }
      }
    }

    /* ------------------------------------------------------ TapeDelay2 */
    class AwTapeDelay extends AwBase {
      defaults() { return { A: 1.0, B: 0.0, C: 0.5, D: 0.0, E: 0.0, F: 1.0 }; }
      init() {
        this.dL = new Float64Array(88211); this.dR = new Float64Array(88211);
        this.prevL = 0; this.delayL = 0; this.sweepL = 0; this.prevR = 0; this.delayR = 0; this.sweepR = 0;
        this.rfL = new Float64Array(9); this.ofL = new Float64Array(9); this.lrL = new Float64Array(10);
        this.rfR = new Float64Array(9); this.ofR = new Float64Array(9); this.lrR = new Float64Array(10);
        this.cycle = 0;
      }
      /** one channel of the tape: write with the moving head, read, filter */
      tape(x, ch) {
        const d = ch ? this.dR : this.dL, rf = ch ? this.rfR : this.rfL, of = ch ? this.ofR : this.ofL;
        const k = ch ? 'R' : 'L';
        let pos = Math.floor(this['delay' + k]);
        let ns = x + d[pos] * this.feedback;
        let t = (ns * rf[2]) + rf[7];
        rf[7] = -(t * rf[5]) + rf[8];
        rf[8] = (ns * rf[4]) - (t * rf[6]);
        ns = t;
        const sp = ch ? this.speedR : this.speedL;
        this['delay' + k] -= sp; if (this['delay' + k] < 0) this['delay' + k] += 88200.0;
        let prev = this['prev' + k];
        const inc = (ns - prev) / sp;
        d[pos] = prev;
        let guard = 0;
        while (pos !== Math.floor(this['delay' + k]) && guard++ < 64) {
          d[pos] = prev; prev += inc;
          pos--; if (pos < 0) pos += 88200;
        }
        this['prev' + k] = ns;
        pos = Math.floor(this['delay' + k]);
        const y0 = d[pos];
        t = (y0 * of[2]) + of[7];
        of[7] = -(t * of[5]) + of[8];
        of[8] = (y0 * of[4]) - (t * of[6]);
        return t;
      }
      block(iL, iR, oL, oR, n) {
        const p = this.p;
        let cycleEnd = Math.floor(this.os); if (cycleEnd < 1) cycleEnd = 1; if (cycleEnd > 4) cycleEnd = 4;
        if (this.cycle > cycleEnd - 1) this.cycle = cycleEnd - 1;
        // tape speed: from the time in seconds when given (sync to the song), else knob A
        let baseSpeed = (Math.pow(p.A, 4) * 25.0) + 1.0;
        if (p.timeSec > 0) baseSpeed = Math.min(26, Math.max(1, 88200 * cycleEnd / (p.timeSec * sampleRate)));
        this.feedback = Math.min(0.98, Math.pow(p.B, 2));
        const f0 = (Math.pow(p.C, 3) * 0.4) + 0.0001, q0 = Math.pow(p.D, 2) + 0.01;
        const setBP = (a, f, q) => {
          a[0] = f; a[1] = q;
          const K = Math.tan(PI * f), norm = 1.0 / (1.0 + K / q + K * K);
          a[2] = K / q * norm; a[4] = -a[2]; a[5] = 2.0 * (K * K - 1.0) * norm; a[6] = (1.0 - K / q + K * K) * norm;
        };
        setBP(this.rfL, f0, q0); setBP(this.rfR, f0, q0);
        setBP(this.ofL, f0, q0 * 1.618033988749894848204586); setBP(this.ofR, f0, q0 * 1.618033988749894848204586);
        const vibSpeed = Math.pow(p.E, 5) * baseSpeed * ((f0 * 0.09) + 0.025);
        let wet = p.F * 2.0, dry = 2.0 - wet;
        wet = Math.min(1, Math.max(0, wet)); dry = Math.min(1, Math.max(0, dry));
        const lL = this.lrL, lR = this.lrR;
        for (let i = 0; i < n; i++) {
          let L = iL[i], R = iR[i];
          let dryL = L, dryR = R;
          this.cycle++;
          if (this.cycle === cycleEnd) {
            this.speedL = baseSpeed + (vibSpeed * (Math.sin(this.sweepL) + 1.0));
            this.speedR = baseSpeed + (vibSpeed * (Math.sin(this.sweepR) + 1.0));
            this.sweepL += (0.05 * L * L); if (this.sweepL > 6.283185307179586) this.sweepL -= 6.283185307179586;
            this.sweepR += (0.05 * R * R); if (this.sweepR > 6.283185307179586) this.sweepR -= 6.283185307179586;
            L = this.tape(L, 0); R = this.tape(R, 1);
            if (cycleEnd === 4) {
              lL[0] = lL[4]; lL[2] = (lL[0] + L) / 2; lL[1] = (lL[0] + lL[2]) / 2; lL[3] = (lL[2] + L) / 2; lL[4] = L;
              lR[0] = lR[4]; lR[2] = (lR[0] + R) / 2; lR[1] = (lR[0] + lR[2]) / 2; lR[3] = (lR[2] + R) / 2; lR[4] = R;
            } else if (cycleEnd === 3) {
              lL[0] = lL[3]; lL[2] = (lL[0] + lL[0] + L) / 3; lL[1] = (lL[0] + L + L) / 3; lL[3] = L;
              lR[0] = lR[3]; lR[2] = (lR[0] + lR[0] + R) / 3; lR[1] = (lR[0] + R + R) / 3; lR[3] = R;
            } else if (cycleEnd === 2) {
              lL[0] = lL[2]; lL[1] = (lL[0] + L) / 2; lL[2] = L;
              lR[0] = lR[2]; lR[1] = (lR[0] + R) / 2; lR[2] = R;
            } else { lL[0] = L; lR[0] = R; }
            this.cycle = 0;
          }
          L = lL[this.cycle]; R = lR[this.cycle];
          // multi-pole average (higher rates)
          if (cycleEnd >= 4) { lL[8] = L; L = (L + lL[7]) * 0.5; lL[7] = lL[8]; lR[8] = R; R = (R + lR[7]) * 0.5; lR[7] = lR[8]; }
          if (cycleEnd >= 3) { lL[8] = L; L = (L + lL[6]) * 0.5; lL[6] = lL[8]; lR[8] = R; R = (R + lR[6]) * 0.5; lR[6] = lR[8]; }
          if (cycleEnd >= 2) { lL[8] = L; L = (L + lL[5]) * 0.5; lL[5] = lL[8]; lR[8] = R; R = (R + lR[5]) * 0.5; lR[5] = lR[8]; }
          if (wet < 1.0) { L *= wet; R *= wet; }
          if (dry < 1.0) { dryL *= dry; dryR *= dry; }
          oL[i] = L + dryL; oR[i] = R + dryR;
        }
      }
    }

    /* -------------------------------------------------------- Galactic */
    class AwGalactic extends AwBase {
      defaults() { return { A: 0.5, B: 0.5, C: 0.5, D: 1.0, E: 1.0 }; }
      init() {
        const F = k => new Float64Array(k);
        this.L = { I: F(6480), J: F(3660), K: F(1720), Lb: F(680), A: F(9700), B: F(6000), C: F(2320), D: F(940), E: F(15220), F: F(8460), G: F(4540), H: F(3200), M: F(3111) };
        this.R = { I: F(6480), J: F(3660), K: F(1720), Lb: F(680), A: F(9700), B: F(6000), C: F(2320), D: F(940), E: F(15220), F: F(8460), G: F(4540), H: F(3200), M: F(3111) };
        this.iirAL = 0; this.iirAR = 0; this.iirBL = 0; this.iirBR = 0;
        this.fbL = [0, 0, 0, 0]; this.fbR = [0, 0, 0, 0];
        this.lrL = new Float64Array(7); this.lrR = new Float64Array(7);
        this.c = { I: 1, J: 1, K: 1, Lb: 1, A: 1, B: 1, C: 1, D: 1, E: 1, F: 1, G: 1, H: 1, M: 1 };
        this.cycle = 0; this.vibM = 3.0; this.oldfpd = 0.4294967295;
        this.fpd = 17 + Math.floor(Math.random() * 1e9);
      }
      rnd() { let x = this.fpd >>> 0; x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; this.fpd = x; return x; }
      block(iL, iR, oL, oR, n) {
        const p = this.p, os = this.os;
        let cycleEnd = Math.floor(os); if (cycleEnd < 1) cycleEnd = 1; if (cycleEnd > 4) cycleEnd = 4;
        if (this.cycle > cycleEnd - 1) this.cycle = cycleEnd - 1;
        const regen = 0.0625 + ((1.0 - p.A) * 0.0625);
        const attenuate = (1.0 - (regen / 0.125)) * 1.333;
        const lowpass = Math.pow(1.00001 - (1.0 - p.B), 2.0) / Math.sqrt(os);
        const drift = Math.pow(p.C, 3) * 0.001;
        const size = (p.D * 1.77) + 0.1;
        const wet = 1.0 - (Math.pow(1.0 - p.E, 3));
        const dl = {
          I: Math.floor(3407.0 * size), J: Math.floor(1823.0 * size), K: Math.floor(859.0 * size), Lb: Math.floor(331.0 * size),
          A: Math.floor(4801.0 * size), B: Math.floor(2909.0 * size), C: Math.floor(1153.0 * size), D: Math.floor(461.0 * size),
          E: Math.floor(7607.0 * size), F: Math.floor(4217.0 * size), G: Math.floor(2269.0 * size), H: Math.floor(1597.0 * size), M: 256
        };
        const c = this.c, BL = this.L, BR = this.R, fbL = this.fbL, fbR = this.fbR, lL = this.lrL, lR = this.lrR;
        const step = k => { c[k]++; if (c[k] < 0 || c[k] > dl[k]) c[k] = 0; };
        const rd = (buf, k) => buf[c[k] - ((c[k] > dl[k]) ? dl[k] + 1 : 0)];
        for (let i = 0; i < n; i++) {
          let L = iL[i], R = iR[i];
          const dryL = L, dryR = R;
          this.vibM += (this.oldfpd * drift);
          if (this.vibM > (PI * 2.0)) { this.vibM = 0.0; this.oldfpd = 0.4294967295 + (this.rnd() * 0.0000000000618); }
          BL.M[c.M] = L * attenuate; BR.M[c.M] = R * attenuate;
          step('M');
          const oML = (Math.sin(this.vibM) + 1.0) * 127, oMR = (Math.sin(this.vibM + (PI / 2.0)) + 1.0) * 127;
          const wML = c.M + Math.floor(oML), wMR = c.M + Math.floor(oMR);
          const fML = oML - Math.floor(oML), fMR = oMR - Math.floor(oMR), dM = dl.M;
          L = BL.M[wML - ((wML > dM) ? dM + 1 : 0)] * (1 - fML) + BL.M[wML + 1 - ((wML + 1 > dM) ? dM + 1 : 0)] * fML;
          R = BR.M[wMR - ((wMR > dM) ? dM + 1 : 0)] * (1 - fMR) + BR.M[wMR + 1 - ((wMR + 1 > dM) ? dM + 1 : 0)] * fMR;
          this.iirAL = (this.iirAL * (1.0 - lowpass)) + (L * lowpass); L = this.iirAL;
          this.iirAR = (this.iirAR * (1.0 - lowpass)) + (R * lowpass); R = this.iirAR;
          this.cycle++;
          if (this.cycle === cycleEnd) {
            BL.I[c.I] = L + (fbR[0] * regen); BL.J[c.J] = L + (fbR[1] * regen); BL.K[c.K] = L + (fbR[2] * regen); BL.Lb[c.Lb] = L + (fbR[3] * regen);
            BR.I[c.I] = R + (fbL[0] * regen); BR.J[c.J] = R + (fbL[1] * regen); BR.K[c.K] = R + (fbL[2] * regen); BR.Lb[c.Lb] = R + (fbL[3] * regen);
            step('I'); step('J'); step('K'); step('Lb');
            const IL = rd(BL.I, 'I'), JL = rd(BL.J, 'J'), KL = rd(BL.K, 'K'), LL = rd(BL.Lb, 'Lb');
            const IR = rd(BR.I, 'I'), JR = rd(BR.J, 'J'), KR = rd(BR.K, 'K'), LR = rd(BR.Lb, 'Lb');
            BL.A[c.A] = IL - (JL + KL + LL); BL.B[c.B] = JL - (IL + KL + LL); BL.C[c.C] = KL - (IL + JL + LL); BL.D[c.D] = LL - (IL + JL + KL);
            BR.A[c.A] = IR - (JR + KR + LR); BR.B[c.B] = JR - (IR + KR + LR); BR.C[c.C] = KR - (IR + JR + LR); BR.D[c.D] = LR - (IR + JR + KR);
            step('A'); step('B'); step('C'); step('D');
            const AL = rd(BL.A, 'A'), BLv = rd(BL.B, 'B'), CL = rd(BL.C, 'C'), DL = rd(BL.D, 'D');
            const AR = rd(BR.A, 'A'), BRv = rd(BR.B, 'B'), CR = rd(BR.C, 'C'), DR = rd(BR.D, 'D');
            BL.E[c.E] = AL - (BLv + CL + DL); BL.F[c.F] = BLv - (AL + CL + DL); BL.G[c.G] = CL - (AL + BLv + DL); BL.H[c.H] = DL - (AL + BLv + CL);
            BR.E[c.E] = AR - (BRv + CR + DR); BR.F[c.F] = BRv - (AR + CR + DR); BR.G[c.G] = CR - (AR + BRv + DR); BR.H[c.H] = DR - (AR + BRv + CR);
            step('E'); step('F'); step('G'); step('H');
            const EL = rd(BL.E, 'E'), FL = rd(BL.F, 'F'), GL_ = rd(BL.G, 'G'), HL = rd(BL.H, 'H');
            const ER = rd(BR.E, 'E'), FR = rd(BR.F, 'F'), GR = rd(BR.G, 'G'), HR = rd(BR.H, 'H');
            fbL[0] = EL - (FL + GL_ + HL); fbL[1] = FL - (EL + GL_ + HL); fbL[2] = GL_ - (EL + FL + HL); fbL[3] = HL - (EL + FL + GL_);
            fbR[0] = ER - (FR + GR + HR); fbR[1] = FR - (ER + GR + HR); fbR[2] = GR - (ER + FR + HR); fbR[3] = HR - (ER + FR + GR);
            L = (EL + FL + GL_ + HL) / 8.0; R = (ER + FR + GR + HR) / 8.0;
            if (cycleEnd === 4) {
              lL[0] = lL[4]; lL[2] = (lL[0] + L) / 2; lL[1] = (lL[0] + lL[2]) / 2; lL[3] = (lL[2] + L) / 2; lL[4] = L;
              lR[0] = lR[4]; lR[2] = (lR[0] + R) / 2; lR[1] = (lR[0] + lR[2]) / 2; lR[3] = (lR[2] + R) / 2; lR[4] = R;
            } else if (cycleEnd === 3) {
              lL[0] = lL[3]; lL[2] = (lL[0] + lL[0] + L) / 3; lL[1] = (lL[0] + L + L) / 3; lL[3] = L;
              lR[0] = lR[3]; lR[2] = (lR[0] + lR[0] + R) / 3; lR[1] = (lR[0] + R + R) / 3; lR[3] = R;
            } else if (cycleEnd === 2) {
              lL[0] = lL[2]; lL[1] = (lL[0] + L) / 2; lL[2] = L;
              lR[0] = lR[2]; lR[1] = (lR[0] + R) / 2; lR[2] = R;
            } else { lL[0] = L; lR[0] = R; }
            this.cycle = 0;
          }
          L = lL[this.cycle]; R = lR[this.cycle];
          this.iirBL = (this.iirBL * (1.0 - lowpass)) + (L * lowpass); L = this.iirBL;
          this.iirBR = (this.iirBR * (1.0 - lowpass)) + (R * lowpass); R = this.iirBR;
          if (wet < 1.0) { L = (L * wet) + (dryL * (1.0 - wet)); R = (R * wet) + (dryR * (1.0 - wet)); }
          oL[i] = L; oR[i] = R;
        }
      }
    }

    /* ----------------------------------------------------------- Drive */
    class AwDrive extends AwBase {
      defaults() { return { A: 0.0, B: 0.0, C: 1.0, D: 1.0 }; }
      init() { this.aL = 0; this.bL = 0; this.aR = 0; this.bR = 0; this.flip = true; }
      block(iL, iR, oL, oR, n) {
        const p = this.p;
        const driveone = Math.pow(p.A * 2.0, 2), iirAmount = Math.pow(p.B, 3) / this.os;
        const output = p.C, wet = p.D, dry = 1.0 - wet, glitch = 0.60;
        const sat = x => {
          if (x > 1.0) x = 1.0; if (x < -1.0) x = -1.0;
          let out = driveone;
          while (out > glitch) { out -= glitch; x -= (x * (Math.abs(x) * glitch) * (Math.abs(x) * glitch)); x *= (1.0 + glitch); }
          x -= (x * (Math.abs(x) * out) * (Math.abs(x) * out));
          return x * (1.0 + out);
        };
        for (let i = 0; i < n; i++) {
          let L = iL[i], R = iR[i];
          const dryL = L, dryR = R;
          if (this.flip) { this.aL = (this.aL * (1.0 - iirAmount)) + (L * iirAmount); L -= this.aL; this.aR = (this.aR * (1.0 - iirAmount)) + (R * iirAmount); R -= this.aR; }
          else { this.bL = (this.bL * (1.0 - iirAmount)) + (L * iirAmount); L -= this.bL; this.bR = (this.bR * (1.0 - iirAmount)) + (R * iirAmount); R -= this.bR; }
          this.flip = !this.flip;
          L = sat(L); R = sat(R);
          if (output < 1.0) { L *= output; R *= output; }
          if (wet < 1.0) { L = (dryL * dry) + (L * wet); R = (dryR * dry) + (R * wet); }
          oL[i] = L; oR[i] = R;
        }
      }
    }

    /* --------------------------------------------------------- Density */
    class AwDensity extends AwBase {
      defaults() { return { A: 0.2, B: 0.0, C: 1.0, D: 1.0 }; }
      init() { this.aL = 0; this.bL = 0; this.aR = 0; this.bR = 0; this.flip = true; }
      block(iL, iR, oL, oR, n) {
        const p = this.p;
        let density = (p.A * 5.0) - 1.0;
        const iirAmount = Math.pow(p.B, 3) / this.os, output = p.C, wet = p.D, dry = 1.0 - wet;
        let outv = Math.abs(density);
        density = density * Math.abs(density);
        while (outv > 1.0) outv -= 1.0;
        const sat = x => {
          let count = density;
          while (count > 1.0) {
            let br = Math.abs(x) * 1.57079633; if (br > 1.57079633) br = 1.57079633;
            br = Math.sin(br); x = x > 0.0 ? br : -br;
            count -= 1.0;
          }
          let br = Math.abs(x) * 1.57079633; if (br > 1.57079633) br = 1.57079633;
          br = density > 0 ? Math.sin(br) : 1 - Math.cos(br);
          return x > 0 ? (x * (1 - outv)) + (br * outv) : (x * (1 - outv)) - (br * outv);
        };
        for (let i = 0; i < n; i++) {
          let L = iL[i], R = iR[i];
          const dryL = L, dryR = R;
          if (this.flip) { this.aL = (this.aL * (1.0 - iirAmount)) + (L * iirAmount); L -= this.aL; this.aR = (this.aR * (1.0 - iirAmount)) + (R * iirAmount); R -= this.aR; }
          else { this.bL = (this.bL * (1.0 - iirAmount)) + (L * iirAmount); L -= this.bL; this.bR = (this.bR * (1.0 - iirAmount)) + (R * iirAmount); R -= this.bR; }
          this.flip = !this.flip;
          L = sat(L); R = sat(R);
          if (output < 1.0) { L *= output; R *= output; }
          if (wet < 1.0) { L = (dryL * dry) + (L * wet); R = (dryR * dry) + (R * wet); }
          oL[i] = L; oR[i] = R;
        }
      }
    }

    registerProcessor('aw-chorus', AwChorus);
    registerProcessor('aw-ensemble', AwEnsemble);
    registerProcessor('aw-vibrato', AwVibrato);
    registerProcessor('aw-tremolo', AwTremolo);
    registerProcessor('aw-tapedelay', AwTapeDelay);
    registerProcessor('aw-galactic', AwGalactic);
    registerProcessor('aw-drive', AwDrive);
    registerProcessor('aw-density', AwDensity);
  };

  /* ============================================== MAIN-THREAD HELPERS == */
  /** Module URL (blob: over http, data: from disk — like the string-model worklet) */
  GL.awURL = function () {
    if (!GL._awurl) {
      const src = '(' + GL.awMain.toString() + ')();';
      GL._awurl = location.protocol === 'file:' ? 'data:application/javascript;charset=utf-8,' + encodeURIComponent(src)
        : URL.createObjectURL(new Blob([src], { type: 'application/javascript' }));
    }
    return GL._awurl;
  };
  const awCtx = new WeakMap();
  /** Load the Airwindows module into an AudioContext once; resolves true / false */
  GL.awEnsure = function (ctx) {
    if (!ctx || !ctx.audioWorklet) return Promise.resolve(false);
    let p = awCtx.get(ctx);
    if (!p) {
      p = ctx.audioWorklet.addModule(GL.awURL()).then(() => { ctx._awOK = true; return true; })
        .catch(err => { console.warn('Airwindows effects not available:', err); ctx._awOK = false; return false; });
      awCtx.set(ctx, p);
    }
    return p;
  };
  /** Is the module ready in this context (synchronous check)? */
  GL.awReady = ctx => !!(ctx && ctx._awOK);
  /** Make an effect node (module must be ready: GL.awReady(ctx)) */
  GL.awNode = function (ctx, kind, params) {
    const tail = GL.AW_CONFIG.tailSeconds[kind] || GL.AW_CONFIG.tailSeconds.default;
    const node = new AudioWorkletNode(ctx, kind, {
      numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2],
      channelCount: 2, channelCountMode: 'explicit', channelInterpretation: 'speakers',
      processorOptions: { params: Object.assign({}, (GL.AW[kind] || {}).def, params || {}), tail }
    });
    node._aw = kind; node._p = Object.assign({}, params || {});
    return node;
  };
  /** Change parameters (only sends what changed) */
  GL.awSet = function (node, params) {
    if (!node) return;
    const ch = {}; let any = false;
    Object.keys(params).forEach(k => { const v = params[k]; if (!(node._p[k] === v || (typeof v === 'number' && typeof node._p[k] === 'number' && Math.abs(node._p[k] - v) < 1e-7))) { ch[k] = v; node._p[k] = v; any = true; } });
    if (any) node.port.postMessage({ type: 'set', p: ch });
  };
  /** End the processor (the browser can free it) */
  GL.awDispose = function (node) {
    if (!node) return;
    try { node.port.postMessage({ type: 'dispose' }); } catch (e) { /* closed */ }
    try { node.disconnect(); } catch (e) { /* not connected */ }
  };

  /* -------------------------------------------- natural units → knobs */
  // These helpers turn the Guitar Lab / pedalboard knobs (Hz, seconds, 0..1)
  // into the parameters of each Airwindows processor.
  GL.awMap = {
    /** chorus / flanger: rate Hz, depth 0..1, mix 0..1 */
    chorus(rateHz, depth, mix, sr, flanger) {
      const speedRad = 2 * Math.PI * rateHz / 44100;                   // the processor divides by rate/44100
      const B = flanger ? 0.2 + 0.25 * depth : 0.36 + 0.24 * depth;      // flanger 0.15–3.8 ms · chorus 4–12 ms
      return { speedRad, B, rangeSmp: Math.pow(B, 4) * Math.floor(16386 * 0.499) * 0.499, C: Math.min(1, Math.max(0, mix)) };
    },
    /** ensemble: rate Hz → speed, depth → number of voices, mix */
    ensemble(rateHz, depth, mix) {
      const spdRad = Math.min(Math.pow(0.4 + 1 / 12, 10), Math.max(Math.pow(0.4, 10), 2 * Math.PI * rateHz / 44100));   // 0.74 … 4.9 Hz
      return { spdRad, A: 0.12 + 0.6 * depth, C: 1, D: Math.min(1, Math.max(0, mix)) };
    },
    /** vibrato: rate Hz, depth 0..1, mix (1 = pure vibrato) */
    vibrato(rateHz, depth, mix, sr) {
      return { speedRad: 2 * Math.PI * rateHz / (sr || 48000), B: 0.12 + 0.5 * depth, C: 0.4, D: 0, E: (1 + Math.min(1, Math.max(0, mix))) / 2 };
    },
    /** tremolo: rate Hz, depth 0..1 (the original sweeps 0..π: f = speed·44100/π) */
    tremolo(rateHz, depth) {
      const speedAmt = Math.min(1, Math.max(0, (rateHz * Math.PI / 44100 - 0.0001) * 1000));
      return { speedAmt, B: Math.min(1, Math.max(0, depth)) };
    },
    /** tape echo: time seconds, feedback 0..0.9, tone 0..1, wow 0..1 → wet only */
    tape(timeSec, feedback, tone, wow) {
      return { timeSec: Math.max(0.03, timeSec), B: Math.sqrt(Math.min(0.95, Math.max(0, feedback))), C: 0.42 + 0.3 * (tone === undefined ? 0.5 : tone), D: 0.15, E: 0.25 + 0.5 * (wow || 0), F: 1 };
    },
    /** Galactic reverb: time seconds (0.2–5), brightness 0..1 → wet only */
    galactic(seconds, bright) {
      const t = Math.min(1, Math.max(0, (seconds - 0.2) / 4.8));
      return { A: 0.85 - 0.75 * t, B: 0.35 + 0.5 * (bright === undefined ? 0.5 : bright), C: 0.5, D: 0.15 + 0.85 * Math.pow(t, 0.7), E: 1 };
    },
    /** Drive pedal: gain 0..1 */
    drive(gain) { return { A: 0.25 + 0.75 * gain, B: 0.12, C: 1, D: 1 }; },
    /** Density pedal (fuzz): gain 0..1 */
    density(gain) { return { A: 0.35 + 0.65 * gain, B: 0.1, C: 1, D: 1 }; }
  };
})();
