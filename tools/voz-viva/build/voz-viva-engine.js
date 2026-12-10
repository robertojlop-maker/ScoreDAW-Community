/* =====================================================================
 *  Voz Viva engine — classic-script build  (GENERATED FILE · DO NOT EDIT)
 *  ---------------------------------------------------------------------
 *  Same code as the UNCHANGED engine copy in tools/voz-viva/src, bundled
 *  by ScoreDAW with esbuild 0.24 (--bundle --format=iife); the only
 *  substitution is import.meta.url → the engineURL argument.
 *
 *  Why it exists: a page opened straight from disk (file://...) cannot
 *  load ES modules (.mjs), module workers or fetch() files. This plain
 *  script runs there, on the page and inside a data: URL worker, and the
 *  voices come from the script packs in tools/voz-viva/packs/.
 *  Served over http(s) ScoreDAW keeps using src/render-worker.mjs.
 *
 *  Use:  const VV = VozVivaFactory(engineURL);  new VV.VoiceEngine({ bankURL, fetcher })
 *
 *  Built from (SHA-256):
 *    src/engine.mjs         c068c2b2ba3a626374ad1375108850f389de01402e07739dc904c03a9aab3aa8
 *    src/project.mjs        09f95c92e18591a3e5a43db142349b38da6faf0f7462ceaba8c109ac7d2da9b3
 *    src/dsp.mjs            7f23abacee479d70e6d4951e43a226ed9aa0f36ee350a43934f2453de2ab4b5a
 *    src/pronunciation.mjs  7a1ec4f24598fdb788bda0851ad333b1593683beda7d93c1d4f422f2de3445a2
 *  Rebuild: tools/voz-viva/build/README.md
 * ===================================================================== */
(function (root) {
  'use strict';
  /** returns the engine exports { VoiceEngine, encodeWav, previewContour } */
  root.VozVivaFactory = function (VV_ENGINE_URL) {
    'use strict';
    var __vvEngine = (() => {
      var __defProp = Object.defineProperty;
      var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
      var __getOwnPropNames = Object.getOwnPropertyNames;
      var __hasOwnProp = Object.prototype.hasOwnProperty;
      var __export = (target, all) => {
        for (var name in all)
          __defProp(target, name, { get: all[name], enumerable: true });
      };
      var __copyProps = (to, from, except, desc) => {
        if (from && typeof from === "object" || typeof from === "function") {
          for (let key of __getOwnPropNames(from))
            if (!__hasOwnProp.call(to, key) && key !== except)
              __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
        }
        return to;
      };
      var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

      // src/engine.mjs
      var engine_exports = {};
      __export(engine_exports, {
        VoiceEngine: () => VoiceEngine,
        encodeWav: () => encodeWav,
        previewContour: () => previewContour
      });

      // src/project.mjs
      var VOWELS = ["a", "e", "i", "o", "u"];
      var MODES = ["female", "male", "choir"];
      var PARTS = ["s", "a", "t", "b"];
      var TECHNIQUES = [
        ["straight", "Tono recto"],
        ["pp", "Pianissimo"],
        ["forte", "Forte"],
        ["breathy", "Aireado"],
        ["belt", "Belting"],
        ["vibrato", "Vibrato natural"],
        ["messa", "Messa di voce"],
        ["trill", "Trino melódico"],
        ["trillo", "Trillo glótico"],
        ["lip_trill", "Trino de labios"],
        ["inhaled", "Fonación inhalada"],
        ["vocal_fry", "Vocal fry"],
        ["slow_piano", "Legato suave"],
        ["slow_forte", "Legato fuerte"],
        ["fast_piano", "Ágil suave"],
        ["fast_forte", "Ágil fuerte"]
      ];
      var range = (key, label, min, max, step, value, unit, hint) => ({ key, label, min, max, step, value, unit, hint });
      var CONTROL_GROUPS = {
        expression: [
          range("attack", "Ataque", 5, 180, 1, 31, "ms", "Tiempo de entrada. El legato reduce el ataque en las notas ligadas."),
          range("release", "Salida", 25, 360, 5, 115, "ms", "Tiempo de salida después de la duración escrita de cada nota."),
          range("legato", "Enlace", 0, 100, 1, 54, "%", "Solapamiento y suavidad al conectar notas contiguas de una voz."),
          range("portamento", "Portamento", 0, 260, 1, 66, "ms", "Deslizamiento desde la nota anterior cuando las notas van ligadas."),
          range("scoop", "Entrada desde abajo", 0, 220, 1, 28, "¢", "Desviación de afinación al inicio de una nota separada."),
          range("fall", "Caída final", 0, 210, 5, 20, "¢", "Descenso sutil de afinación antes de una pausa."),
          range("vibrato", "Vibrato añadido", 0, 100, 1, 17, "¢", "Profundidad del vibrato añadido sobre la variación de la grabación."),
          range("vibratoRate", "Velocidad del vibrato", 3.5, 8, 0.1, 5.2, "Hz", "Frecuencia media del vibrato añadido."),
          range("vibratoDelay", "Entrada del vibrato", 0, 700, 10, 220, "ms", "Espera antes de incorporar el vibrato."),
          range("naturalPitch", "Afinación de la toma", 0, 100, 1, 72, "%", "Cantidad de oscilación natural de afinación que conserva la voz."),
          range("drift", "Deriva tonal", 0, 36, 1, 6, "¢", "Irregularidad lenta alrededor del centro tonal."),
          range("timing", "Variación de tiempo", 0, 70, 1, 9, "ms", "Pequeñas diferencias de ataque que se mantienen al repetir una toma."),
          range("dynamics", "Arco dinámico", 0, 100, 1, 34, "%", "Crecimiento y caída de volumen dentro de la frase."),
          range("breath", "Respiraciones", 0, 100, 1, 13, "%", "Inhalación suave añadida al comienzo de una frase o después de una pausa.")
        ],
        tone: [
          range("formant", "Formantes", -3, 3, 0.1, 0, "st", "Desplaza las resonancias de la voz manteniendo la nota musical."),
          range("body", "Cuerpo", -9, 9, 0.1, 0.5, "dB", "Balance de graves y medios bajos."),
          range("presence", "Presencia", -9, 9, 0.1, 0.2, "dB", "Realza u oscurece la zona de articulación."),
          range("brightness", "Brillo", -9, 9, 0.1, -0.5, "dB", "Balance de agudos y aire."),
          range("air", "Aire añadido", 0, 100, 1, 4, "%", "Ruido aspirado sutil durante la vocal."),
          range("volume", "Nivel de salida", -24, 4, 0.5, -0.5, "dB", "Volumen general del motor en la escucha y el WAV.")
        ],
        space: [
          range("choristers", "Voces por parte", 1, 4, 1, 2, "", "Número de tomas por parte. Usa cantantes distintos cuando están disponibles."),
          range("width", "Apertura estéreo", 0, 100, 1, 68, "%", "Distribución de los integrantes en el campo estéreo."),
          range("choirDetune", "Afinación del coro", 0, 28, 1, 6, "¢", "Diferencias de afinación entre integrantes del coro."),
          range("choirTiming", "Dispersión de ataques", 0, 85, 1, 19, "ms", "Distancia de tiempo entre integrantes."),
          range("roomMix", "Mezcla de sala", 0, 58, 1, 14, "%", "Cantidad de reverberación estéreo."),
          range("roomSize", "Cola de sala", 0.25, 3.75, 0.05, 1.35, "s", "Tiempo aproximado de decaimiento de la sala."),
          range("preDelay", "Pre-retardo", 0, 105, 1, 23, "ms", "Espacio entre la voz directa y las primeras reflexiones.")
        ]
      };
      var controls = Object.values(CONTROL_GROUPS).flat();
      var DEFAULT_CONTROLS = Object.fromEntries(controls.map((item) => [item.key, item.value]));
      var clamp = (n, low, high) => Math.max(low, Math.min(high, n));
      var numeric = (value, fallback) => typeof value === "number" && Number.isFinite(value) ? value : fallback;
      var limited = (value, fallback, min, max) => clamp(numeric(value, fallback), min, max);
      var allowed = (value, options, fallback) => options.includes(value) ? value : fallback;
      var isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
      var namedTechniques = TECHNIQUES.map(([id]) => id);
      var DEFAULT_PROJECT = {
        schema: "voz-viva",
        version: 1,
        name: "Toma de estudio",
        mode: "female",
        voice: "f01",
        vowel: "auto",
        technique: "straight",
        harmony: "satb",
        tempo: 92,
        seed: 16370,
        notes: [],
        controls: DEFAULT_CONTROLS
      };
      function sanitizeProject(input) {
        if (!isObject(input)) throw new TypeError("El proyecto vocal debe ser un objeto.");
        if (input.schema && input.schema !== "voz-viva" || input.version && input.version !== 1) {
          throw new TypeError("Formato de proyecto vocal incompatible.");
        }
        const overrides = isObject(input.controls) ? input.controls : {};
        const parameters = Object.fromEntries(controls.map((item) => [
          item.key,
          limited(overrides[item.key], item.value, item.min, item.max)
        ]));
        parameters.choristers = Math.round(parameters.choristers);
        const notes = (Array.isArray(input.notes) ? input.notes : []).slice(0, 96).flatMap((note, index) => {
          if (!isObject(note) || !Number.isFinite(note.midi) || !Number.isFinite(note.beat)) return [];
          return [{
            id: typeof note.id === "string" && note.id.length <= 80 ? note.id : "n" + index,
            midi: Math.round(limited(note.midi, 60, 34, 88)),
            beat: limited(note.beat, 0, 0, 48),
            length: limited(note.length, 1, 0.125, 12),
            velocity: limited(note.velocity, 0.78, 0.05, 1),
            vowel: allowed(note.vowel, VOWELS, "a"),
            technique: allowed(note.technique, ["auto", ...namedTechniques], "auto"),
            part: allowed(note.part, ["lead", ...PARTS], "lead"),
            lyric: typeof note.lyric === "string" ? note.lyric.slice(0, 48) : ""
          }];
        });
        const used = /* @__PURE__ */ new Set();
        for (const note of notes) {
          while (used.has(note.id)) note.id += "_";
          used.add(note.id);
        }
        return {
          schema: DEFAULT_PROJECT.schema,
          version: DEFAULT_PROJECT.version,
          name: typeof input.name === "string" && input.name.trim() ? input.name.trim().slice(0, 72) : DEFAULT_PROJECT.name,
          mode: allowed(input.mode, MODES, DEFAULT_PROJECT.mode),
          voice: typeof input.voice === "string" && /^[fm][0-9]{2}$/.test(input.voice) ? input.voice : DEFAULT_PROJECT.voice,
          vowel: allowed(input.vowel, ["auto", ...VOWELS], DEFAULT_PROJECT.vowel),
          technique: allowed(input.technique, namedTechniques, DEFAULT_PROJECT.technique),
          harmony: allowed(input.harmony, ["satb", "unison", "written"], DEFAULT_PROJECT.harmony),
          tempo: Math.round(limited(input.tempo, DEFAULT_PROJECT.tempo, 55, 190)),
          seed: Math.round(limited(input.seed, DEFAULT_PROJECT.seed, 1, 4294967295)),
          controls: parameters,
          notes
        };
      }
      var midiToHz = (note) => 440 * 2 ** ((note - 69) / 12);

      // src/dsp.mjs
      var TAU = Math.PI * 2;
      var db = (value) => 10 ** (value / 20);
      var blend = (fraction, a, b) => a + fraction * (b - a);
      function smooth(value) {
        const x = clamp(value, 0, 1);
        return x * x * (3 - 2 * x);
      }
      function randomSequence(seed) {
        let state = seed >>> 0;
        return () => {
          state = Math.imul(state, 1664525) + 1013904223 >>> 0;
          return state / 4294967296;
        };
      }
      function sourceTime(time, total, length) {
        const intro = Math.min(0.075, total * 0.18, length * 0.22);
        const outro = Math.min(0.09, total * 0.24, length * 0.25);
        if (time < intro) return time;
        if (time > total - outro) return length - (total - time);
        return intro + (time - intro) * (length - intro - outro) / (total - intro - outro);
      }
      function readSample(data, index) {
        const integer = Math.floor(index);
        if (integer < 0 || integer + 1 >= data.length) return 0;
        return blend(index - integer, data[integer], data[integer + 1]);
      }
      function overlapGrain(target, weights, grain, sourceCenter, center, radius, scale) {
        for (let index = Math.max(0, Math.ceil(center - radius)); index < Math.min(target.length, Math.floor(center + radius) + 1); index += 1) {
          const difference = index - center;
          const window = 0.5 + 0.5 * Math.cos(Math.PI * difference / radius);
          target[index] += readSample(grain, sourceCenter + difference * scale) * window;
          weights[index] += window;
        }
      }
      function pitchMotion(time, span, control, event, phase = 0) {
        const bendLength = Math.min(span * 0.45, (event.linked ? control.portamento : 90) / 1e3);
        const bend = event.linked ? clamp(100 * (event.lastMidi - event.midi), -700, 700) : -control.scoop;
        const entry = bendLength > 0 ? bend * (1 - smooth(time / bendLength)) : 0;
        const release = event.continues ? 0 : -control.fall * smooth((time - span * 0.69) / Math.max(0.07, span * 0.37));
        const rise = smooth((time - control.vibratoDelay / 1e3) / 0.23);
        const nativeVibrato = ["vibrato", "trill"].includes(event.technique) ? 0.35 : 1;
        const tremble = Math.sin(TAU * control.vibratoRate * time + phase + 0.25 * Math.sin(TAU * 1.13 * time));
        const drift = Math.sin(TAU * 0.86 * time + phase * 0.73) * control.drift;
        return entry + release + rise * tremble * control.vibrato * nativeVibrato + drift + event.spread;
      }
      function previewContour(settings, length = 1.7, count = 190) {
        const project = sanitizeProject(settings);
        const event = { technique: project.technique, linked: false, continues: false, spread: 0 };
        return Array.from({ length: count }, (_, index) => pitchMotion(length * index / Math.max(1, count - 1), length, project.controls, event));
      }
      function trajectory(sequence, control, valueOf, vocalGlide = false, recordedPerformance = false) {
        const start = sequence[0].musicalStart;
        const width = vocalGlide ? 0.29 : 0.24;
        const duration = recordedPerformance ? Math.min(6e-3 + control.portamento * 52e-5, 0.074) : vocalGlide ? Math.min(6e-3 + control.portamento * 29e-5, 0.043) : Math.min(5e-3 + control.portamento * 8e-5, 0.019);
        const points = sequence.map((note, index) => ({
          time: note.musicalStart - start,
          value: valueOf(note),
          change: index === 0 ? 0 : Math.min(note.writtenSpan * width, sequence[index - 1].writtenSpan * width, duration)
        }));
        let cursor = 0;
        return (time) => {
          while (cursor + 1 < points.length && points[cursor + 1].time <= time) cursor += 1;
          const point = points[cursor];
          if (cursor === 0) return point.value;
          return blend(smooth((time - point.time) / point.change), points[cursor - 1].value, point.value);
        };
      }
      function pulseSynthesis(clip, sample, event, settings, frames, rate, total, pitchOffset) {
        const { data, rate: sourceRate, marks } = clip;
        const output = new Float32Array(frames);
        const weights = new Float32Array(frames);
        const base = midiToHz(event.midi);
        const original = midiToHz(sample.midi);
        const formant = 2 ** (settings.formant / 12);
        const ratio = sourceRate / rate;
        const nativeDuration = (data.length - 2) / sourceRate;
        const phase = event.seed % 139 / 139 * TAU;
        let cursor = 0;
        for (let center = 0; center < frames; ) {
          const t = center / rate;
          const reading = sourceTime(t, total, nativeDuration) * sourceRate;
          while (cursor < marks.length - 1 && (marks[cursor] + marks[cursor + 1]) * 0.5 < reading) cursor += 1;
          const low = Math.max(0, cursor - 3);
          const high = Math.min(marks.length - 1, cursor + 3);
          const nativePeriod = (marks[high] - marks[low]) / (high - low);
          const wanted = clamp(1200 * Math.log2(sourceRate / nativePeriod / original), -340, 340);
          const cents = pitchMotion(t, event.span, settings, event, phase) + wanted * settings.naturalPitch / 100 + (pitchOffset ? pitchOffset(t) : 0);
          const period = rate / clamp(base * 2 ** (cents / 1200), 43, rate * 0.085);
          const radius = Math.max(nativePeriod / ratio * 1.06, period * 0.84);
          overlapGrain(output, weights, data, marks[cursor], center, radius, ratio * formant);
          center += period;
        }
        for (let index = 0; index < frames; index += 1) output[index] /= Math.max(0.25, weights[index]);
        return output;
      }
      function grainSynthesis(clip, sample, event, output, rate, total, amount) {
        const target = amount === 1 ? output : new Float32Array(output.length);
        const weights = new Float32Array(output.length);
        const nativeDuration = (clip.data.length - 2) / clip.rate;
        const ratio = clip.rate / rate * clamp(2 ** ((event.midi - sample.midi) / 12), 0.54, 1.78);
        const random = randomSequence(event.seed + 19);
        const radius = rate * 0.026;
        for (let center = 0; center < output.length + radius; center += rate * 0.025) {
          const reading = sourceTime(Math.min(total, center / rate), total, nativeDuration) * clip.rate;
          const drift = (random() - 0.5) * clip.rate * 8e-3;
          overlapGrain(target, weights, clip.data, reading + drift, center, radius, ratio);
        }
        for (let index = 0; index < output.length; index += 1) {
          const value = target[index] / Math.max(0.25, weights[index]);
          output[index] = amount === 1 ? value : blend(amount, output[index], value);
        }
      }
      function phraseReading(time, duration, unit, smoothJoins) {
        const edge = unit.articulation ?? unit;
        const { rate } = edge.recording;
        const lead = Math.min((edge.vowel - edge.start) / rate, duration * 0.38, unit.openRelease ? 0.075 : 0.14);
        const tail = unit.openRelease ? 0 : Math.min((unit.end - unit.tail) / rate, duration * 0.27, 0.1);
        if (time < lead) {
          return { recording: edge.recording, position: blend(time / lead, edge.start, edge.vowel) };
        }
        if (tail && time > duration - tail) {
          return { recording: unit.recording, position: blend((time - duration + tail) / tail, unit.tail, unit.end) };
        }
        const progress = clamp((time - lead) / (duration - lead - tail), 0, 1);
        const sustain = unit.hold ?? { recording: unit.recording, start: unit.vowel, end: unit.tail };
        const reading = { recording: sustain.recording, position: blend(progress, sustain.start, sustain.end), held: Boolean(unit.hold) };
        if (smoothJoins && unit.hold) {
          const inside = time - lead;
          const remaining = duration - tail - time;
          const transition = Math.min(unit.openRelease ? 0.01 : 0.02, (duration - lead - tail) * 0.24);
          if (lead > 6e-3 && inside < transition) {
            reading.join = {
              recording: edge.recording,
              position: Math.min(edge.tail ?? edge.end, edge.vowel + inside * rate),
              amount: 1 - smooth(inside / transition)
            };
          } else if (tail > 6e-3 && remaining < transition) {
            reading.join = {
              recording: unit.recording,
              position: Math.max(unit.vowel, unit.tail - remaining * rate),
              amount: 1 - smooth(remaining / transition)
            };
          }
        }
        return reading;
      }
      function nextMarkIndex(marks, position) {
        let left = 0;
        let right = marks.length - 1;
        while (left < right) {
          const mid = Math.floor((left + right) / 2);
          if (marks[mid] < position) left = mid + 1;
          else right = mid;
        }
        return left;
      }
      function closestMark(marks, position) {
        const next = nextMarkIndex(marks, position);
        return next > 0 && position - marks[next - 1] < marks[next] - position ? marks[next - 1] : marks[next];
      }
      function interpolatePulse(output, weights, voiced, data, marks, position, center, radius, scale, expectedPeriod, amount = 1) {
        const next = nextMarkIndex(marks, position);
        const right = marks[next];
        const left = next > 0 ? marks[next - 1] : right;
        const spacing = right - left;
        const phase = spacing > expectedPeriod * 0.6 && spacing < expectedPeriod * 1.52 ? smooth((position - left) / spacing) : position - left < right - position ? 0 : 1;
        for (let index = Math.max(0, Math.ceil(center - radius)); index < Math.min(output.length, Math.floor(center + radius) + 1); index += 1) {
          const relative = index - center;
          const window = amount * (0.5 + 0.5 * Math.cos(Math.PI * relative / radius));
          const read = relative * scale;
          output[index] += blend(phase, readSample(data, left + read), readSample(data, right + read)) * window;
          weights[index] += window;
          voiced[index] += window;
        }
      }
      function pitchAtReading(reading) {
        const { pitch, pitchStep, root, rate } = reading.recording;
        const frame = Math.round(reading.position / rate / pitchStep);
        return pitch[frame] || (pitch[frame - 1] && pitch[frame + 1] ? (pitch[frame - 1] + pitch[frame + 1]) * 0.5 : reading.held ? root : 0);
      }
      function contourAt(points, time, syllable) {
        const progress = clamp((time - syllable.starts) / Math.max(1e-3, syllable.gate - syllable.starts), 0, 1);
        const position = progress * (points.length - 1);
        const left = Math.floor(position);
        return blend(position - left, points[left], points[Math.min(left + 1, points.length - 1)]);
      }
      function singPhrase(syllables, events, event, control, rate) {
        const origin = event.musicalStart;
        const timeline = syllables.map(({ unit, time, release: release2, performance }, index) => {
          const ends = Math.min(event.span, index + 1 < syllables.length ? syllables[index + 1].time - origin : event.span);
          return { unit, starts: time - origin, ends, performance, gate: unit.openRelease ? Math.min(ends, release2 - origin) : ends };
        });
        const count = Math.max(1, Math.floor(event.span * rate));
        const output = new Float32Array(count);
        const weights = new Float32Array(count);
        const voiced = event.solo ? new Float32Array(count) : null;
        const offset = trajectory(
          events,
          control,
          (note) => (note.midi - event.midi) * 100,
          event.solo,
          timeline.some(({ performance }) => performance)
        );
        const gainAt = trajectory(events, control, (note) => note.gain);
        const base = midiToHz(event.midi);
        const formant = 2 ** ((control.formant + (event.voice.part === "a" ? -0.55 : 0)) / 12);
        const phase = event.seed % 139 / 139 * TAU;
        const expression = event.solo ? { ...control, vibrato: 0 } : control;
        let cursor = 0;
        let movingNote = 0;
        for (let center = 0; center < count; ) {
          const time = center / rate;
          while (cursor + 1 < timeline.length && timeline[cursor].ends <= time) cursor += 1;
          const syllable = timeline[cursor];
          const { unit, starts, ends, gate, performance } = syllable;
          if (time >= gate) {
            center = Math.max(center + 1, Math.ceil(ends * rate));
            continue;
          }
          const reading = phraseReading(time - starts, Math.max(1e-3, gate - starts), unit, event.solo);
          const { data, marks, root, rate: sourceRate } = reading.recording;
          const ratio = sourceRate / rate;
          const frequency = pitchAtReading(reading);
          if (frequency > 0) {
            while (movingNote + 1 < events.length && events[movingNote + 1].musicalStart - origin <= time) movingNote += 1;
            const noteAge = time - (events[movingNote].musicalStart - origin);
            const onset = event.solo ? smooth((noteAge - control.vibratoDelay / 1e3) / 0.19) : 0;
            const vibrato = onset * control.vibrato * Math.sin(TAU * control.vibratoRate * time + phase + 0.32 * Math.sin(TAU * 0.82 * time));
            const vocalMotion = clamp(1200 * Math.log2(frequency / root), -95, 95);
            const nativePitch = vocalMotion * control.naturalPitch / 175;
            const voicedPitch = performance ? blend(
              smooth((time - starts) / 0.04),
              nativePitch,
              0.28 * nativePitch + contourAt(performance.pitchCents, time, syllable) * control.naturalPitch / 100
            ) : nativePitch;
            const cents = offset(time) + pitchMotion(time, event.span, expression, event, phase) + vibrato + voicedPitch;
            const period = rate / clamp(base * 2 ** (cents / 1200), 45, rate * 0.08);
            const radius = Math.max(rate / frequency * 1.05, period * 0.92);
            if (voiced) {
              const join = reading.join;
              const joinFrequency = join ? pitchAtReading(join) : 0;
              const joinAmount = joinFrequency > 0 ? join.amount : 0;
              interpolatePulse(
                output,
                weights,
                voiced,
                data,
                marks,
                reading.position,
                center,
                radius,
                ratio * formant,
                sourceRate / frequency,
                1 - joinAmount
              );
              if (joinAmount > 0) {
                const source = join.recording;
                interpolatePulse(
                  output,
                  weights,
                  voiced,
                  source.data,
                  source.marks,
                  join.position,
                  center,
                  radius,
                  source.rate / rate * formant,
                  source.rate / joinFrequency,
                  joinAmount
                );
              }
            } else {
              overlapGrain(output, weights, data, closestMark(marks, reading.position), center, radius, ratio * formant);
            }
            center += period;
          } else {
            overlapGrain(output, weights, data, reading.position, center, rate * 0.011, ratio);
            center += rate * 9e-3;
          }
        }
        const attack = clamp(control.attack / 3200, 4e-3, 0.021);
        const release = clamp(control.release / 4300, 6e-3, 0.033);
        const cutoff = 1 - Math.exp(-TAU * 6300 / rate);
        let filtered = 0;
        let voicing = 0;
        let articulation = 0;
        for (let index = 0; index < count; index += 1) {
          const time = index / rate;
          while (articulation + 1 < timeline.length && time >= timeline[articulation].ends) articulation += 1;
          const syllable = timeline[articulation];
          const openFade = syllable.unit.openRelease ? smooth((syllable.gate - time) / 0.011) : 1;
          const envelope = smooth(time / attack) * smooth((event.span - time) / release) * openFade;
          if (voiced) {
            const weight = Math.max(0.24, weights[index]);
            const sample = output[index] / weight;
            filtered += cutoff * (sample - filtered);
            voicing += 0.023 * (clamp(voiced[index] / weight, 0, 1) - voicing);
            const position = time / event.span;
            const arch = 0.14 * Math.sin(Math.PI * position) - 0.17 * smooth((position - 0.73) / 0.27);
            const dynamics = 1 + control.dynamics / 100 * arch;
            const sungGain = syllable.performance ? blend(
              control.dynamics / 100 * smooth((time - syllable.starts) / 0.035),
              1,
              contourAt(syllable.performance.gain, time, syllable)
            ) : 1;
            output[index] = blend(voicing * 0.54, sample, filtered) * envelope * gainAt(time) * dynamics * sungGain;
          } else {
            output[index] = output[index] * envelope * gainAt(time) / Math.max(0.24, weights[index]);
          }
        }
        return output;
      }
      function voiceWave(clip, sample, event, control, rate, sequence) {
        const attack = Math.min(event.span * 0.44, (event.linked ? blend(control.legato / 100, control.attack, 9) : control.attack) / 1e3);
        const release = (event.endsAtSyllable ? Math.min(control.release, 22) : event.continues ? blend(control.legato / 100, control.release, 41) : control.release) / 1e3;
        const total = event.span + release;
        const frames = Math.ceil(total * rate);
        const pitched = clip.marks.length > 16 && sample.confidence >= 0.3;
        const pitchOffset = sequence && trajectory(sequence, control, (note) => (note.midi - event.midi) * 100);
        const gainAt = sequence && trajectory(sequence, control, (note) => note.gain);
        const output = pitched ? pulseSynthesis(clip, sample, event, control, frames, rate, total, pitchOffset) : new Float32Array(frames);
        if (!pitched || sample.texture) grainSynthesis(clip, sample, event, output, rate, total, pitched ? 0.28 : 1);
        const random = randomSequence(event.seed ^ 576003904);
        const nativeDuration = (clip.data.length - 2) / clip.rate;
        const life = control.dynamics / 100;
        let noiseA = 0;
        let noiseB = 0;
        for (let index = 0; index < frames; index += 1) {
          const time = index / rate;
          const shape = smooth(time / Math.max(5e-3, attack)) * (1 - smooth((time - event.span) / release));
          const arch = 0.89 + 0.17 * Math.sin(Math.PI * clamp(time / event.span, 0, 1));
          const fluctuation = 0.025 * Math.sin(time * TAU * 3.7 + event.seed % 29);
          const colored = random() * 2 - 1;
          noiseA += 0.42 * (colored - noiseA);
          noiseB += 0.064 * (colored - noiseB);
          const air = (noiseA - noiseB) * control.air * 43e-5;
          const naturalEdge = !event.linked ? 0.3 * (1 - smooth(time / 0.038)) : 0;
          const tap = naturalEdge * readSample(clip.data, sourceTime(time, total, nativeDuration) * clip.rate);
          output[index] = ((1 - naturalEdge) * output[index] + tap + air) * shape * (1 + life * (arch + fluctuation - 1)) * (gainAt ? gainAt(time) : event.gain);
        }
        return output;
      }
      function addVoice(channels, wave, event, control, rate) {
        const start = Math.round(event.time * rate);
        const left = Math.cos((event.pan + 1) * Math.PI / 4);
        const right = Math.sin((event.pan + 1) * Math.PI / 4);
        for (let index = 0; index < wave.length; index += 1) {
          channels[0][start + index] += wave[index] * left;
          channels[1][start + index] += wave[index] * right;
        }
        if (!event.breath || control.breath === 0) return;
        const seconds = 0.135 + event.seed % 60 / 1e3;
        const frames = Math.round(seconds * rate);
        const random = randomSequence(event.seed ^ 2208051342);
        let low = 0;
        let mid = 0;
        for (let index = 0; index < frames; index += 1) {
          const position = start + index - frames - Math.round(0.012 * rate);
          if (position < 0) continue;
          const raw = random() * 2 - 1;
          low += 0.04 * (raw - low);
          mid += 0.26 * (raw - mid);
          const envelope = Math.sin(Math.PI * index / frames) ** 1.7;
          const breath = (mid - low) * envelope * control.breath * 16e-4 * event.gain;
          channels[0][position] += breath * left;
          channels[1][position] += breath * right;
        }
      }
      function color(channel, settings, rate) {
        const low = 1 - Math.exp(-TAU * 420 / rate);
        const mid = 1 - Math.exp(-TAU * 1580 / rate);
        const highs = 1 - Math.exp(-TAU * 4200 / rate);
        const body = db(settings.body) - 1;
        const presence = db(settings.presence) - 1;
        const shine = db(settings.brightness) - 1;
        let a = 0;
        let b = 0;
        let c = 0;
        for (let index = 0; index < channel.length; index += 1) {
          const sample = channel[index];
          a += low * (sample - a);
          b += mid * (sample - b);
          c += highs * (sample - c);
          channel[index] = sample + body * a + presence * (c - b) + shine * (sample - c);
        }
      }
      function lateReverb(input, other, settings, rate, side) {
        const delays = side === 0 ? [0.0277, 0.0329, 0.0383, 0.0449] : [0.0293, 0.0347, 0.0409, 0.0473];
        const combs = delays.map((seconds) => ({
          data: new Float32Array(Math.ceil(seconds * rate)),
          feedback: Math.pow(1e-3, seconds / settings.roomSize),
          position: 0,
          low: 0
        }));
        const predelay = Math.round(rate * settings.preDelay / 1e3);
        const reflections = (side === 0 ? [71e-4, 0.0117, 0.0185] : [93e-4, 0.0147, 0.0221]).map((t) => Math.ceil(t * rate));
        const response = new Float32Array(input.length);
        for (let index = predelay; index < input.length; index += 1) {
          const delayed = index - predelay;
          const sample = 0.65 * input[delayed] + 0.35 * other[delayed];
          let wet = 0;
          for (const comb of combs) {
            const echo = comb.data[comb.position];
            comb.low += 0.24 * (echo - comb.low);
            comb.data[comb.position] = sample + comb.low * comb.feedback;
            comb.position = (comb.position + 1) % comb.data.length;
            wet += echo;
          }
          const early = 0.19 * (input[delayed - reflections[0]] ?? 0) + 0.14 * (other[delayed - reflections[1]] ?? 0) + 0.09 * (input[delayed - reflections[2]] ?? 0);
          response[index] = early + 0.17 * wet;
        }
        for (const seconds of [49e-4, 83e-4]) {
          const state = new Float32Array(Math.ceil(seconds * rate));
          let cursor = 0;
          for (let index = 0; index < response.length; index += 1) {
            const delayed = state[cursor];
            const inputSample = response[index];
            response[index] = delayed - 0.53 * inputSample;
            state[cursor] = inputSample + 0.53 * delayed;
            cursor = (cursor + 1) % state.length;
          }
        }
        return response;
      }
      function finish(channels, settings, rate) {
        for (const channel of channels) color(channel, settings, rate);
        if (settings.roomMix > 0) {
          const wet = [
            lateReverb(channels[0], channels[1], settings, rate, 0),
            lateReverb(channels[1], channels[0], settings, rate, 1)
          ];
          const amount = settings.roomMix * 0.011;
          for (let side = 0; side < channels.length; side += 1) {
            const channel = channels[side];
            for (let index = 0; index < channel.length; index += 1) {
              channel[index] = channel[index] * (1 - 0.17 * amount) + wet[side][index] * amount;
            }
          }
        }
        let peak = 0;
        let energy = 0;
        for (const channel of channels) {
          for (const value of channel) {
            peak = Math.max(peak, Math.abs(value));
            energy += value * value;
          }
        }
        const gain = Math.min(db(settings.volume), 0.97 / Math.max(0.01, peak));
        for (const channel of channels) {
          for (let index = 0; index < channel.length; index += 1) channel[index] *= gain;
        }
        return { peak: peak * gain, rms: gain * Math.sqrt(energy / (channels.length * channels[0].length)) };
      }

      // src/pronunciation.mjs
      var keyOf = (text) => text.trim().toLocaleLowerCase("es").normalize("NFC").replace(/-$/, "");
      function decodeWords(encoded) {
        const bytes = atob(encoded);
        const words = new Uint16Array(Math.floor(bytes.length / 2));
        for (let index = 0; index < words.length; index += 1) {
          words[index] = bytes.charCodeAt(index * 2) + bytes.charCodeAt(index * 2 + 1) * 256;
        }
        return words;
      }
      var pronunciationKey = (lyrics) => lyrics.map(keyOf).filter(Boolean).join("|");
      function decodeRecording(utterance, document, key) {
        const words = decodeWords(utterance.pcm);
        const data = Float32Array.from(words, (raw) => (raw >= 32768 ? raw - 65536 : raw) / 32768);
        const intervals = decodeWords(utterance.periods);
        const marks = new Int32Array(intervals.length + 1);
        marks[0] = utterance.marker;
        for (let index = 0; index < intervals.length; index += 1) marks[index + 1] = marks[index] + intervals[index];
        const pitch = Float32Array.from(decodeWords(utterance.pitch), (value) => value / 10);
        return {
          source: "Kokoro-82M/" + utterance.speaker + "/" + key,
          speaker: utterance.speaker,
          rate: document.sampleRate,
          pitchStep: document.pitchStep,
          root: utterance.root,
          data,
          marks,
          pitch
        };
      }
      function readPronunciation(document) {
        if (document.version !== 2 || document.sampleRate !== 32e3 || document.pitchStep !== 0.01) {
          throw new Error("Banco de pronunciación incompatible.");
        }
        const entries = /* @__PURE__ */ new Map();
        for (const [role, utterances] of Object.entries(document.voices)) {
          for (const utterance of utterances) {
            const key = utterance.syllables.map(([syllable]) => syllable).join("|");
            const recording = decodeRecording(utterance, document, key);
            const performance = document.performance?.[role]?.[key];
            const syllables = new Map(utterance.syllables.map(([syllable, vowelName, start, vowel, tail, end, sustain], index) => [
              syllable,
              { recording, index, vowelName, start, vowel, tail, end, sustain, performance: performance?.[syllable] }
            ]));
            if (!entries.has(role)) entries.set(role, []);
            entries.get(role).push({ key, syllables });
          }
        }
        for (const utterances of entries.values()) {
          const all = utterances.flatMap((item) => [...item.syllables.values()]);
          for (const unit of all) {
            let source = unit.sustain && unit.sustain[2] >= 0.46 ? unit : null;
            if (!source) {
              const candidates = all.filter((candidate) => candidate.vowelName === unit.vowelName && candidate.sustain);
              const score = (candidate) => candidate.sustain[2] + (candidate.recording === unit.recording ? 0.15 : 0);
              source = candidates.sort((a, b) => score(b) - score(a))[0];
            }
            if (source) {
              unit.hold = { recording: source.recording, start: source.sustain[0], end: source.sustain[1] };
            }
          }
        }
        for (const [role, phrases] of Object.entries(document.openSyllables ?? {})) {
          for (const [key, repairs] of Object.entries(phrases)) {
            const phrase = entries.get(role)?.find((item) => item.key === key);
            for (const [id, repaired] of Object.entries(repairs)) {
              const unit = phrase?.syllables.get(id);
              if (!unit || unit.recording.speaker !== repaired.speaker) throw new Error("Grabación de sílaba incompatible.");
              const recording = decodeRecording(repaired, document, key + "/" + id);
              const [start, end] = repaired.hold;
              if (start < 0 || start >= end || end >= recording.data.length || repaired.vowel > end) {
                throw new Error("Núcleo de vocal fuera de la grabación.");
              }
              unit.openRelease = true;
              unit.articulation = { recording, start: 0, vowel: repaired.vowel, end };
              unit.hold = { recording, start, end };
            }
          }
        }
        return {
          get(voice, text, context) {
            if (!text.trim()) return void 0;
            const role = voice.gender === "male" && voice.part === "b" ? "bass" : voice.gender;
            const options = entries.get(role) ?? [];
            const key = keyOf(text);
            return options.find((item) => item.key === context)?.syllables.get(key) ?? options.find((item) => item.syllables.has(key))?.syllables.get(key);
          }
        };
      }

      // src/engine.mjs
      var ROOT_BANK = new URL("../assets/voices/index.json", VV_ENGINE_URL);
      var SPANISH_CREDIT = {
        title: "Kokoro-82M",
        creators: "hexgrad",
        source: "https://huggingface.co/hexgrad/Kokoro-82M",
        license: "Model: Apache 2.0",
        licenseUrl: "https://www.apache.org/licenses/LICENSE-2.0",
        modifications: "Spanish utterances resynthesized as sung phrases."
      };
      function word(view, offset) {
        return String.fromCharCode(
          view.getUint8(offset),
          view.getUint8(offset + 1),
          view.getUint8(offset + 2),
          view.getUint8(offset + 3)
        );
      }
      function readPcm(buffer) {
        const view = new DataView(buffer);
        if (view.byteLength < 44 || word(view, 0) !== "RIFF" || word(view, 8) !== "WAVE") {
          throw new Error("Muestra vocal con formato inválido.");
        }
        let rate = 0;
        for (let offset = 12; offset + 8 <= view.byteLength; ) {
          const name = word(view, offset);
          const size = view.getUint32(offset + 4, true);
          const payload = offset + 8;
          if (payload + size > view.byteLength) throw new Error("Muestra vocal incompleta.");
          if (name === "fmt ") {
            if (size < 16 || view.getUint16(payload, true) !== 1 || view.getUint16(payload + 2, true) !== 1 || view.getUint16(payload + 14, true) !== 16) throw new Error("Se requiere WAV PCM mono de 16 bits.");
            rate = view.getUint32(payload + 4, true);
          }
          if (name === "data" && rate && size >= 2) {
            const data = new Float32Array(Math.floor(size / 2));
            for (let index = 0; index < data.length; index += 1) data[index] = view.getInt16(payload + 2 * index, true) / 32768;
            return { rate, data };
          }
          offset = payload + size + size % 2;
        }
        throw new Error("La muestra vocal no contiene datos PCM.");
      }
      function marksFor(sample) {
        if (!sample.periods) return new Int32Array();
        const bytes = atob(sample.periods);
        const result = new Int32Array(1 + Math.floor(bytes.length / 2));
        result[0] = sample.marker;
        for (let index = 1; index < result.length; index += 1) {
          const position = 2 * (index - 1);
          result[index] = result[index - 1] + bytes.charCodeAt(position) + 256 * bytes.charCodeAt(position + 1);
        }
        return result;
      }
      var majorSteps = /* @__PURE__ */ new Set([0, 2, 4, 5, 7, 9, 11]);
      var pitchClass = (midi) => (midi % 12 + 12) % 12;
      function inferKey(notes) {
        let closest = 0;
        let highest = -Infinity;
        for (let key = 0; key < 12; key += 1) {
          const score = notes.reduce((sum, note) => {
            const degree = pitchClass(note.midi - key);
            return sum + note.length * (degree === 0 ? 1.3 : majorSteps.has(degree) ? 1 : -2);
          }, 0);
          if (score > highest) {
            closest = key;
            highest = score;
          }
        }
        return closest;
      }
      function belowInScale(note, steps, key) {
        let midi = note;
        for (let walked = 0; walked < steps; ) {
          midi -= 1;
          if (majorSteps.has(pitchClass(midi - key))) walked += 1;
        }
        return midi;
      }
      function nearestOctave(midi, voice) {
        const [low, high] = voice.range;
        if (midi > high + 3 && midi - 12 >= low - 2) return midi - 12;
        if (midi < low - 3 && midi + 12 <= high + 2) return midi + 12;
        return midi;
      }
      function voiceParts(note, project, library, key) {
        if (project.mode !== "choir") {
          const voice = library.voices.find((item) => item.id === project.voice && item.gender === project.mode) ?? library.voices.find((item) => item.gender === project.mode);
          return [{ part: "lead", voices: [voice], midi: note.midi, pan: 0 }];
        }
        const melody = note.midi;
        const lowerThird = belowInScale(melody, 2, key);
        const lowerFifth = belowInScale(melody, 4, key);
        const voiced = [melody, lowerThird, lowerFifth, lowerFifth - 12];
        const panning = [-0.62, 0.37, -0.26, 0.64];
        const included = note.part !== "lead" ? [note.part] : project.harmony === "written" ? ["s"] : PARTS;
        return included.map((part) => {
          const index = PARTS.indexOf(part);
          const voices = library.voices.filter((item) => item.part === part);
          const writePitch = note.part !== "lead" || project.harmony !== "satb";
          return { part, voices, midi: writePitch ? melody : voiced[index], pan: panning[index] };
        });
      }
      function createPlan(project, library, diction) {
        const byLane = /* @__PURE__ */ new Map();
        const random = randomSequence(project.seed);
        const beatSeconds = 60 / project.tempo;
        const choir = project.mode === "choir";
        const control = project.controls;
        const key = inferKey(project.notes);
        const sorted = [...project.notes].sort((a, b) => a.beat - b.beat || b.midi - a.midi);
        const lyricContext = diction ? pronunciationKey(sorted.map((note) => note.lyric)) : "";
        const explicitHarmony = sorted.some((note) => note.part !== "lead");
        for (const note of sorted) {
          const parts = voiceParts(note, project, library, key);
          const sectionScale = choir && (parts.length > 1 || explicitHarmony) ? 0.56 : 1;
          for (const part of parts) {
            const count = choir ? control.choristers : 1;
            for (let layer = 0; layer < count; layer += 1) {
              const voice = part.voices[layer % part.voices.length];
              const midi = choir && (note.part === "lead" && project.harmony !== "written") ? nearestOctave(part.midi, voice) : part.midi;
              const jitter = (random() - 0.5) * control.timing / 1e3;
              const ensembleDelay = choir ? (random() - 0.37) * control.choirTiming / 1e3 : 0;
              const lane = part.part + "-" + layer;
              const gain = sectionScale * (choir ? 0.93 / Math.sqrt(count) : 1) * (0.3 + note.velocity ** 1.38 * 0.76);
              const time = Math.max(0.16, 0.17 + note.beat * beatSeconds + jitter + ensembleDelay);
              const event = {
                id: note.id,
                lane,
                voice,
                midi,
                time,
                musicalStart: note.beat * beatSeconds,
                span: note.length * beatSeconds,
                writtenSpan: note.length * beatSeconds,
                solo: !choir,
                hasLyric: Boolean(note.lyric.trim()),
                pronunciation: diction?.get(voice, note.lyric, lyricContext),
                vowel: project.vowel === "auto" ? note.vowel : project.vowel,
                technique: note.technique === "auto" ? project.technique : note.technique,
                pan: choir ? clamp((part.pan + (random() - 0.5) * 0.45) * control.width / 70, -0.94, 0.94) : 0,
                spread: choir ? (random() - 0.5) * 2 * control.choirDetune : 0,
                seed: Math.floor(random() * 4294967295),
                gain
              };
              if (!byLane.has(lane)) byLane.set(lane, []);
              byLane.get(lane).push(event);
            }
          }
        }
        const events = [];
        for (const lane of byLane.values()) {
          for (let index = 0; index < lane.length; index += 1) {
            const event = lane[index];
            const previous = lane[index - 1];
            const next = lane[index + 1];
            const interval = previous ? event.musicalStart - (previous.musicalStart + previous.span) : Infinity;
            const after = next ? next.musicalStart - (event.musicalStart + event.span) : Infinity;
            const isNext = (value) => value >= -0.25 && value < 0.08;
            event.linked = control.legato > 0 && isNext(interval);
            event.continues = control.legato > 0 && isNext(after);
            event.endsAtSyllable = Boolean(next?.pronunciation) && isNext(after);
            event.lastMidi = event.linked ? previous.midi : event.midi;
            event.breath = interval > 0.27;
            if (event.endsAtSyllable) {
              event.span = Math.min(event.span, Math.max(0.03, next.time - event.time));
            } else if (event.continues && next) {
              const overlap = 8e-3 + 0.055 * control.legato / 100;
              event.span = Math.max(0.068, Math.min(event.span, next.time - event.time + overlap));
            }
            events.push(event);
          }
        }
        return events.sort((a, b) => a.time - b.time);
      }
      function bestFit(candidates, event) {
        if (!candidates.length) return void 0;
        const scored = candidates.map((sample) => ({
          sample,
          score: Math.abs(sample.midi - event.midi) + (sample.confidence < 0.35 ? 2 : 0) - (event.span > 1.1 ? Math.min(1.6, sample.frames / 34e3) : 0)
        })).sort((a, b) => a.score - b.score);
        const matches = scored.filter((item) => item.score - scored[0].score < 0.4).slice(0, 3);
        return matches[event.seed % matches.length].sample;
      }
      function canLinkMelisma(first, second) {
        if (second.pronunciation || first.midi === second.midi || first.technique !== second.technique || first.vowel !== second.vowel) return false;
        const shortest = Math.min(first.writtenSpan, second.writtenSpan);
        const tolerance = Math.min(0.03, shortest * 0.26);
        const gap = second.musicalStart - (first.musicalStart + first.writtenSpan);
        return shortest <= 0.26 && Math.abs(gap) <= tolerance;
      }
      function phraseJob(lane, first) {
        const entry = lane[first];
        const recording = entry.pronunciation.recording;
        const syllables = [];
        const notes = [];
        let index = first;
        function gap(previous, next) {
          return next.musicalStart - previous.musicalStart - previous.writtenSpan;
        }
        while (index < lane.length) {
          const onset = lane[index];
          const syllable = onset.pronunciation;
          const preceding = syllables.at(-1);
          if (!syllable || syllable.recording !== recording || preceding && (syllable.index !== preceding.unit.index + 1 || Math.abs(gap(notes.at(-1), onset)) > 0.1)) break;
          const performance = onset.solo && syllable.performance?.voice === onset.voice.id ? syllable.performance : null;
          const segment = { unit: syllable, time: onset.musicalStart, performance };
          syllables.push(segment);
          notes.push(onset);
          index += 1;
          while (index < lane.length) {
            const last2 = notes.at(-1);
            const next = lane[index];
            if (next.hasLyric || next.vowel !== onset.vowel || next.musicalStart <= last2.musicalStart || Math.abs(gap(last2, next)) > 0.08) break;
            notes.push(next);
            index += 1;
          }
          const release = notes.at(-1);
          segment.release = release.musicalStart + release.writtenSpan;
        }
        const last = notes.at(-1);
        const written = last.musicalStart + last.writtenSpan - entry.musicalStart;
        const available = lane[index] ? lane[index].time - entry.time : Infinity;
        const span = Math.max(0.02, Math.min(written, available));
        return { event: { ...entry, span, continues: false, breath: false }, syllables, notes, next: index };
      }
      function prepareJobs(events, control, getSamples) {
        const byLane = /* @__PURE__ */ new Map();
        for (const event of events) {
          if (!byLane.has(event.lane)) byLane.set(event.lane, []);
          byLane.get(event.lane).push(event);
        }
        const jobs = [];
        for (const lane of byLane.values()) {
          lane.sort((a, b) => a.musicalStart - b.musicalStart);
          for (let first = 0; first < lane.length; ) {
            let end = first + 1;
            const event = lane[first];
            if (event.pronunciation) {
              const job = phraseJob(lane, first);
              jobs.push(job);
              first = job.next;
              continue;
            }
            while (control.legato > 0 && end < lane.length && canLinkMelisma(lane[end - 1], lane[end])) end += 1;
            if (end - first > 1) {
              const sequence = lane.slice(first, end);
              const last = sequence.at(-1);
              const pitches = sequence.map((note) => note.midi);
              const span = last.musicalStart - event.musicalStart + last.writtenSpan;
              const sustained = getSamples(event).filter((sample2) => !sample2.texture && sample2.confidence >= 0.58 && sample2.periods?.length > 64);
              const anchor = (Math.min(...pitches) + Math.max(...pitches)) / 2;
              const sample = bestFit(sustained, { ...event, midi: anchor, span });
              if (sample) {
                jobs.push({ event: { ...event, span, continues: last.continues, endsAtSyllable: last.endsAtSyllable }, sample, sequence });
                first = end;
                continue;
              }
            }
            for (; first < end; first += 1) {
              const note = lane[first];
              jobs.push({ event: note, sample: bestFit(getSamples(note), note) });
            }
          }
        }
        return jobs.sort((a, b) => a.event.time - b.event.time);
      }
      var VoiceEngine = class {
        constructor({ bankURL = ROOT_BANK, fetcher = globalThis.fetch.bind(globalThis) } = {}) {
          this.bankURL = new URL(bankURL, ROOT_BANK);
          this.fetcher = fetcher;
          this.audioCache = /* @__PURE__ */ new Map();
          this.sampleIndex = /* @__PURE__ */ new Map();
          this.ready = null;
          this.pronunciation = null;
        }
        load() {
          this.ready ?? (this.ready = this.fetcher(this.bankURL).then(async (response) => {
            if (!response.ok) throw new Error("No se pudo abrir el banco local de voces.");
            const bank = await response.json();
            if (bank.version !== 1 || bank.voices.length < 2 || !bank.samples.length || PARTS.some((part) => !bank.voices.some((voice) => voice.part === part))) {
              throw new Error("El banco de voces es incompatible o está incompleto.");
            }
            for (const sample of bank.samples) {
              const key = [sample.voice, sample.tech, sample.vowel].join("/");
              if (!this.sampleIndex.has(key)) this.sampleIndex.set(key, []);
              this.sampleIndex.get(key).push(sample);
            }
            return bank;
          }).catch((error) => {
            this.ready = null;
            this.sampleIndex.clear();
            throw error;
          }));
          return this.ready;
        }
        samplesFor(event, bank) {
          const find = (voice, tech, vowel) => this.sampleIndex.get([voice, tech, vowel].join("/")) ?? [];
          let matching = find(event.voice.id, event.technique, event.vowel);
          if (matching.length) return matching;
          matching = bank.voices.filter((other) => other.part === event.voice.part).flatMap((other) => find(other.id, event.technique, event.vowel));
          if (matching.length) return matching;
          return find(event.voice.id, "straight", event.vowel);
        }
        loadPronunciation() {
          this.pronunciation ?? (this.pronunciation = this.fetcher(new URL("pronunciacion-es.json", this.bankURL)).then(async (response) => {
            if (response.status === 404) return null;
            if (!response.ok) throw new Error("No se pudo abrir el banco de pronunciación.");
            return readPronunciation(await response.json());
          }).catch((error) => {
            this.pronunciation = null;
            throw error;
          }));
          return this.pronunciation;
        }
        audio(sample) {
          const key = sample.path;
          if (!this.audioCache.has(key)) {
            const pending = this.fetcher(new URL(key, this.bankURL)).then(async (response) => {
              if (!response.ok) throw new Error("Falta una toma del banco: " + key);
              const buffer = readPcm(await response.arrayBuffer());
              if (buffer.data.length !== sample.frames) throw new Error("La toma vocal y su índice no coinciden.");
              return { ...buffer, marks: marksFor(sample) };
            }).catch((error) => {
              this.audioCache.delete(key);
              throw error;
            });
            this.audioCache.set(key, pending);
            if (this.audioCache.size > 110) this.audioCache.delete(this.audioCache.keys().next().value);
          }
          return this.audioCache.get(key);
        }
        async reference(input, noteId) {
          const project = sanitizeProject(input);
          const bank = await this.load();
          const diction = project.notes.some((note) => note.lyric.trim()) ? await this.loadPronunciation() : null;
          const events = createPlan(project, bank, diction);
          const event = events.find((item) => item.id === noteId) ?? events[0];
          if (!event) throw new Error("Añade una nota para escuchar una toma.");
          if (event.pronunciation) {
            const { recording, start, end } = event.pronunciation.articulation ?? event.pronunciation;
            const audio = recording.data.slice(start, end);
            return {
              channels: [audio],
              sampleRate: recording.rate,
              duration: audio.length / recording.rate,
              nativeMidi: 69 + 12 * Math.log2(recording.root / 440),
              label: "Dicción española",
              credit: SPANISH_CREDIT
            };
          }
          const sample = bestFit(this.samplesFor(event, bank), event);
          if (!sample) throw new Error("El banco no contiene una toma para esa vocal.");
          const clip = await this.audio(sample);
          return {
            channels: [new Float32Array(clip.data)],
            sampleRate: clip.rate,
            duration: clip.data.length / clip.rate,
            nativeMidi: sample.midi,
            label: bank.voices.find((item) => item.id === sample.voice)?.name,
            credit: bank.credit
          };
        }
        async render(input, { sampleRate = 44100, dryRoom = false, onProgress, signal } = {}) {
          const project = sanitizeProject(input);
          if (!project.notes.length) throw new Error("Añade una nota a la frase.");
          const bank = await this.load();
          const diction = project.notes.some((note) => note.lyric.trim()) ? await this.loadPronunciation() : null;
          signal?.throwIfAborted();
          const rate = Number.isFinite(sampleRate) ? Math.round(clamp(sampleRate, 22050, 48e3)) : 44100;
          const control = { ...project.controls };
          if (dryRoom) control.roomMix = 0;
          const seen = /* @__PURE__ */ new Set();
          const warnings = /* @__PURE__ */ new Set();
          let hasVocalSet = false;
          let hasDiction = false;
          let hasSungContours = false;
          const events = createPlan(project, bank, diction);
          const prepared = prepareJobs(events, control, (event) => this.samplesFor(event, bank));
          const performanceEnd = Math.max(...prepared.map(({ event }) => event.time + event.span)) + control.release / 1e3;
          const duration = performanceEnd + (control.roomMix > 0 ? control.roomSize * 0.82 + control.preDelay / 1e3 : 0.04);
          const frames = Math.ceil(duration * rate) + 4;
          const channels = [new Float32Array(frames), new Float32Array(frames)];
          onProgress?.(0.04);
          for (let offset = 0; offset < prepared.length; offset += 8) {
            signal?.throwIfAborted();
            const batch = prepared.slice(offset, offset + 8);
            const buffers = await Promise.all(batch.map(async (item) => item.sample ? this.audio(item.sample) : null));
            for (let index = 0; index < batch.length; index += 1) {
              const { sample, event, sequence, syllables, notes } = batch[index];
              if (syllables) {
                hasDiction = true;
                for (const { unit, performance } of syllables) {
                  seen.add(unit.recording.source);
                  if (unit.hold) seen.add(unit.hold.recording.source);
                  if (performance && (control.naturalPitch > 0 || control.dynamics > 0)) hasSungContours = true;
                }
                addVoice(channels, singPhrase(syllables, notes, event, control, rate), event, control, rate);
                continue;
              }
              if (!sample) {
                warnings.add("Alguna vocal no tiene una toma de referencia.");
                continue;
              }
              if (sample.tech !== event.technique || sample.voice !== event.voice.id) {
                warnings.add("Hay notas que usan una toma compatible de otra técnica o voz.");
              }
              if (!sample.texture && (sequence ?? [event]).some((note) => Math.abs(sample.midi - note.midi) > 8)) {
                warnings.add("Hay notas alejadas del registro grabado.");
              }
              hasVocalSet = true;
              seen.add(sample.source);
              addVoice(channels, voiceWave(buffers[index], sample, event, control, rate, sequence), event, control, rate);
            }
            onProgress?.(0.08 + 0.78 * Math.min(1, (offset + 8) / prepared.length));
            await new Promise((resolve) => setTimeout(resolve, 0));
          }
          if (!seen.size) throw new Error("La frase no tiene muestras de voz utilizables.");
          signal?.throwIfAborted();
          const stats = finish(channels, control, rate);
          onProgress?.(1);
          const credit = hasDiction && (hasVocalSet || hasSungContours) ? {
            ...bank.credit,
            modifications: [
              hasVocalSet && bank.credit.modifications,
              hasSungContours && "Sung pitch and gain contours measured, scaled and applied to the voice.",
              "Spanish utterances: Kokoro-82M, hexgrad, Apache 2.0: " + SPANISH_CREDIT.source
            ].filter(Boolean).join(" ")
          } : hasDiction ? SPANISH_CREDIT : bank.credit;
          return {
            channels,
            sampleRate: rate,
            duration: frames / rate,
            performanceEnd,
            stats,
            warnings: [...warnings],
            voices: [...new Set(events.map((event) => event.voice.id))],
            sources: [...seen],
            credit
          };
        }
        renderNote(note, patch = {}, settings = {}) {
          return this.render({ ...patch, notes: [{ length: 1, velocity: 0.8, vowel: "a", ...note, beat: 0 }] }, settings);
        }
      };
      function putWord(view, offset, value) {
        for (let index = 0; index < value.length; index += 1) view.setUint8(offset + index, value.charCodeAt(index));
      }
      function encodeWav(render, title = "Voz Viva") {
        const { channels, sampleRate, credit } = render;
        const frames = channels[0].length;
        const encoder = new TextEncoder();
        const description = credit ? [
          credit.title,
          credit.creators,
          credit.source,
          credit.license,
          credit.licenseUrl,
          credit.modifications
        ].join(" / ") : "Voz Viva";
        const entries = [["INAM", encoder.encode(title.slice(0, 80) + "\0")], ["ICMT", encoder.encode(description + "\0")]];
        const infoSize = entries.reduce((sum, [, value]) => sum + 8 + value.length + value.length % 2, 4);
        const audioBytes = frames * channels.length * 2;
        const out = new ArrayBuffer(44 + audioBytes + 8 + infoSize);
        const view = new DataView(out);
        putWord(view, 0, "RIFF");
        view.setUint32(4, out.byteLength - 8, true);
        putWord(view, 8, "WAVEfmt ");
        view.setUint32(16, 16, true);
        view.setUint16(20, 1, true);
        view.setUint16(22, channels.length, true);
        view.setUint32(24, sampleRate, true);
        view.setUint32(28, sampleRate * channels.length * 2, true);
        view.setUint16(32, channels.length * 2, true);
        view.setUint16(34, 16, true);
        putWord(view, 36, "data");
        view.setUint32(40, audioBytes, true);
        let offset = 44;
        for (let frame = 0; frame < frames; frame += 1) {
          for (const channel of channels) {
            const value = clamp(channel[frame], -1, 1);
            view.setInt16(offset, Math.round(value * (value < 0 ? 32768 : 32767)), true);
            offset += 2;
          }
        }
        putWord(view, offset, "LIST");
        view.setUint32(offset + 4, infoSize, true);
        putWord(view, offset + 8, "INFO");
        offset += 12;
        for (const [id, value] of entries) {
          putWord(view, offset, id);
          view.setUint32(offset + 4, value.length, true);
          new Uint8Array(out, offset + 8, value.length).set(value);
          offset += 8 + value.length + value.length % 2;
        }
        return out;
      }
      return __toCommonJS(engine_exports);
    })();
    return __vvEngine;
  };
})(typeof self !== 'undefined' ? self : this);
