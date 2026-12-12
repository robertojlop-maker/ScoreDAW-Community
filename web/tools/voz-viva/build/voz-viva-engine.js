/* Voz Viva classic bundle. Source SHA-256:
engine.mjs 82bcd5a918157e9c6ec1c7be95ba444fc6206d438f4b08b3cf878deea1c170c4
project.mjs 418bc8a3dccbe0ddd3ea21847f75d9a7cd9e125b48c7ce1c9802f38afa67d1cd
dsp.mjs 7f23abacee479d70e6d4951e43a226ed9aa0f36ee350a43934f2453de2ab4b5a
pronunciation.mjs 7a1ec4f24598fdb788bda0851ad333b1593683beda7d93c1d4f422f2de3445a2
english.mjs cb4d47e462ad4f4ed1e57639c437276234fe6760c8da8de2c7cd680c5b7e6842
neural.mjs 4690cd5d2ee618d38af2b4b31f7ae9902e47d8c35a008dd4b4833040b4650095
*/
(function(global){"use strict";global.VozVivaFactory=function(VV_ENGINE_URL){
var VozExports = (() => {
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
      for (let key2 of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key2) && key2 !== except)
          __defProp(to, key2, { get: () => from[key2], enumerable: !(desc = __getOwnPropDesc(from, key2)) || desc.enumerable });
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

  // src/project.mjs?v=20261211-arc1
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
    ["trill", "Trino mel\xF3dico"],
    ["trillo", "Trillo gl\xF3tico"],
    ["lip_trill", "Trino de labios"],
    ["inhaled", "Fonaci\xF3n inhalada"],
    ["vocal_fry", "Vocal fry"],
    ["slow_piano", "Legato suave"],
    ["slow_forte", "Legato fuerte"],
    ["fast_piano", "\xC1gil suave"],
    ["fast_forte", "\xC1gil fuerte"]
  ];
  var range = (key2, label, min, max, step, value, unit, hint) => ({ key: key2, label, min, max, step, value, unit, hint });
  var CONTROL_GROUPS = {
    expression: [
      range("attack", "Ataque", 5, 180, 1, 31, "ms", "Tiempo de entrada. El legato reduce el ataque en las notas ligadas."),
      range("release", "Salida", 25, 360, 5, 115, "ms", "Tiempo de salida despu\xE9s de la duraci\xF3n escrita de cada nota."),
      range("legato", "Enlace", 0, 100, 1, 54, "%", "Solapamiento y suavidad al conectar notas contiguas de una voz."),
      range("portamento", "Portamento", 0, 260, 1, 66, "ms", "Deslizamiento desde la nota anterior cuando las notas van ligadas."),
      range("scoop", "Entrada desde abajo", 0, 220, 1, 28, "\xA2", "Desviaci\xF3n de afinaci\xF3n al inicio de una nota separada."),
      range("fall", "Ca\xEDda final", 0, 210, 5, 20, "\xA2", "Descenso sutil de afinaci\xF3n antes de una pausa."),
      range("vibrato", "Vibrato a\xF1adido", 0, 100, 1, 17, "\xA2", "Profundidad del vibrato a\xF1adido sobre la variaci\xF3n de la grabaci\xF3n."),
      range("vibratoRate", "Velocidad del vibrato", 3.5, 8, 0.1, 5.2, "Hz", "Frecuencia media del vibrato a\xF1adido."),
      range("vibratoDelay", "Entrada del vibrato", 0, 700, 10, 220, "ms", "Espera antes de incorporar el vibrato."),
      range("naturalPitch", "Afinaci\xF3n de la toma", 0, 100, 1, 72, "%", "Cantidad de oscilaci\xF3n natural de afinaci\xF3n que conserva la voz."),
      range("drift", "Deriva tonal", 0, 36, 1, 6, "\xA2", "Irregularidad lenta alrededor del centro tonal."),
      range("timing", "Variaci\xF3n de tiempo", 0, 70, 1, 9, "ms", "Peque\xF1as diferencias de ataque que se mantienen al repetir una toma."),
      range("dynamics", "Arco din\xE1mico", 0, 100, 1, 34, "%", "Crecimiento y ca\xEDda de volumen dentro de la frase."),
      range("breath", "Respiraciones", 0, 100, 1, 13, "%", "Inhalaci\xF3n suave a\xF1adida al comienzo de una frase o despu\xE9s de una pausa.")
    ],
    tone: [
      range("formant", "Formantes", -3, 3, 0.1, 0, "st", "Desplaza las resonancias de la voz manteniendo la nota musical."),
      range("body", "Cuerpo", -9, 9, 0.1, 0.5, "dB", "Balance de graves y medios bajos."),
      range("presence", "Presencia", -9, 9, 0.1, 0.2, "dB", "Realza u oscurece la zona de articulaci\xF3n."),
      range("brightness", "Brillo", -9, 9, 0.1, -0.5, "dB", "Balance de agudos y aire."),
      range("air", "Aire a\xF1adido", 0, 100, 1, 4, "%", "Ruido aspirado sutil durante la vocal."),
      range("volume", "Nivel de salida", -24, 4, 0.5, -0.5, "dB", "Volumen general del motor en la escucha y el WAV.")
    ],
    space: [
      range("choristers", "Voces por parte", 1, 4, 1, 2, "", "N\xFAmero de tomas por parte. Usa cantantes distintos cuando est\xE1n disponibles."),
      range("width", "Apertura est\xE9reo", 0, 100, 1, 68, "%", "Distribuci\xF3n de los integrantes en el campo est\xE9reo."),
      range("choirDetune", "Afinaci\xF3n del coro", 0, 28, 1, 6, "\xA2", "Diferencias de afinaci\xF3n entre integrantes del coro."),
      range("choirTiming", "Dispersi\xF3n de ataques", 0, 85, 1, 19, "ms", "Distancia de tiempo entre integrantes."),
      range("roomMix", "Mezcla de sala", 0, 58, 1, 14, "%", "Cantidad de reverberaci\xF3n est\xE9reo."),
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
        vocalEnergy: Number.isFinite(note.vocalEnergy) ? clamp(note.vocalEnergy, 0, 1) : null,
        vocalClimax: note.vocalClimax === true,
        part: allowed(note.part, ["lead", ...PARTS], "lead"),
        lyric: typeof note.lyric === "string" ? note.lyric.slice(0, 48) : "",
        lyricWord: typeof note.lyricWord === "string" ? note.lyricWord.slice(0, 48) : "",
        lyricKey: typeof note.lyricKey === "string" ? note.lyricKey.slice(0, 80) : "",
        lyricIndex: Math.max(0, Math.min(12, Math.floor(numeric(note.lyricIndex, 0))))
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
      language: input.language === "en" ? "en" : "es",
      lyricExpression: Math.max(0, Math.min(100, numeric(input.lyricExpression, 100))),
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

  // src/project.mjs
  var VOWELS2 = ["a", "e", "i", "o", "u"];
  var MODES2 = ["female", "male", "choir"];
  var PARTS2 = ["s", "a", "t", "b"];
  var TECHNIQUES2 = [
    ["straight", "Tono recto"],
    ["pp", "Pianissimo"],
    ["forte", "Forte"],
    ["breathy", "Aireado"],
    ["belt", "Belting"],
    ["vibrato", "Vibrato natural"],
    ["messa", "Messa di voce"],
    ["trill", "Trino mel\xF3dico"],
    ["trillo", "Trillo gl\xF3tico"],
    ["lip_trill", "Trino de labios"],
    ["inhaled", "Fonaci\xF3n inhalada"],
    ["vocal_fry", "Vocal fry"],
    ["slow_piano", "Legato suave"],
    ["slow_forte", "Legato fuerte"],
    ["fast_piano", "\xC1gil suave"],
    ["fast_forte", "\xC1gil fuerte"]
  ];
  var range2 = (key2, label, min, max, step, value, unit, hint) => ({ key: key2, label, min, max, step, value, unit, hint });
  var CONTROL_GROUPS2 = {
    expression: [
      range2("attack", "Ataque", 5, 180, 1, 31, "ms", "Tiempo de entrada. El legato reduce el ataque en las notas ligadas."),
      range2("release", "Salida", 25, 360, 5, 115, "ms", "Tiempo de salida despu\xE9s de la duraci\xF3n escrita de cada nota."),
      range2("legato", "Enlace", 0, 100, 1, 54, "%", "Solapamiento y suavidad al conectar notas contiguas de una voz."),
      range2("portamento", "Portamento", 0, 260, 1, 66, "ms", "Deslizamiento desde la nota anterior cuando las notas van ligadas."),
      range2("scoop", "Entrada desde abajo", 0, 220, 1, 28, "\xA2", "Desviaci\xF3n de afinaci\xF3n al inicio de una nota separada."),
      range2("fall", "Ca\xEDda final", 0, 210, 5, 20, "\xA2", "Descenso sutil de afinaci\xF3n antes de una pausa."),
      range2("vibrato", "Vibrato a\xF1adido", 0, 100, 1, 17, "\xA2", "Profundidad del vibrato a\xF1adido sobre la variaci\xF3n de la grabaci\xF3n."),
      range2("vibratoRate", "Velocidad del vibrato", 3.5, 8, 0.1, 5.2, "Hz", "Frecuencia media del vibrato a\xF1adido."),
      range2("vibratoDelay", "Entrada del vibrato", 0, 700, 10, 220, "ms", "Espera antes de incorporar el vibrato."),
      range2("naturalPitch", "Afinaci\xF3n de la toma", 0, 100, 1, 72, "%", "Cantidad de oscilaci\xF3n natural de afinaci\xF3n que conserva la voz."),
      range2("drift", "Deriva tonal", 0, 36, 1, 6, "\xA2", "Irregularidad lenta alrededor del centro tonal."),
      range2("timing", "Variaci\xF3n de tiempo", 0, 70, 1, 9, "ms", "Peque\xF1as diferencias de ataque que se mantienen al repetir una toma."),
      range2("dynamics", "Arco din\xE1mico", 0, 100, 1, 34, "%", "Crecimiento y ca\xEDda de volumen dentro de la frase."),
      range2("breath", "Respiraciones", 0, 100, 1, 13, "%", "Inhalaci\xF3n suave a\xF1adida al comienzo de una frase o despu\xE9s de una pausa.")
    ],
    tone: [
      range2("formant", "Formantes", -3, 3, 0.1, 0, "st", "Desplaza las resonancias de la voz manteniendo la nota musical."),
      range2("body", "Cuerpo", -9, 9, 0.1, 0.5, "dB", "Balance de graves y medios bajos."),
      range2("presence", "Presencia", -9, 9, 0.1, 0.2, "dB", "Realza u oscurece la zona de articulaci\xF3n."),
      range2("brightness", "Brillo", -9, 9, 0.1, -0.5, "dB", "Balance de agudos y aire."),
      range2("air", "Aire a\xF1adido", 0, 100, 1, 4, "%", "Ruido aspirado sutil durante la vocal."),
      range2("volume", "Nivel de salida", -24, 4, 0.5, -0.5, "dB", "Volumen general del motor en la escucha y el WAV.")
    ],
    space: [
      range2("choristers", "Voces por parte", 1, 4, 1, 2, "", "N\xFAmero de tomas por parte. Usa cantantes distintos cuando est\xE1n disponibles."),
      range2("width", "Apertura est\xE9reo", 0, 100, 1, 68, "%", "Distribuci\xF3n de los integrantes en el campo est\xE9reo."),
      range2("choirDetune", "Afinaci\xF3n del coro", 0, 28, 1, 6, "\xA2", "Diferencias de afinaci\xF3n entre integrantes del coro."),
      range2("choirTiming", "Dispersi\xF3n de ataques", 0, 85, 1, 19, "ms", "Distancia de tiempo entre integrantes."),
      range2("roomMix", "Mezcla de sala", 0, 58, 1, 14, "%", "Cantidad de reverberaci\xF3n est\xE9reo."),
      range2("roomSize", "Cola de sala", 0.25, 3.75, 0.05, 1.35, "s", "Tiempo aproximado de decaimiento de la sala."),
      range2("preDelay", "Pre-retardo", 0, 105, 1, 23, "ms", "Espacio entre la voz directa y las primeras reflexiones.")
    ]
  };
  var controls2 = Object.values(CONTROL_GROUPS2).flat();
  var DEFAULT_CONTROLS2 = Object.fromEntries(controls2.map((item) => [item.key, item.value]));
  var clamp2 = (n, low, high) => Math.max(low, Math.min(high, n));
  var numeric2 = (value, fallback) => typeof value === "number" && Number.isFinite(value) ? value : fallback;
  var limited2 = (value, fallback, min, max) => clamp2(numeric2(value, fallback), min, max);
  var allowed2 = (value, options, fallback) => options.includes(value) ? value : fallback;
  var isObject2 = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
  var namedTechniques2 = TECHNIQUES2.map(([id]) => id);
  var DEFAULT_PROJECT2 = {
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
    controls: DEFAULT_CONTROLS2
  };
  function sanitizeProject2(input) {
    if (!isObject2(input)) throw new TypeError("El proyecto vocal debe ser un objeto.");
    if (input.schema && input.schema !== "voz-viva" || input.version && input.version !== 1) {
      throw new TypeError("Formato de proyecto vocal incompatible.");
    }
    const overrides = isObject2(input.controls) ? input.controls : {};
    const parameters = Object.fromEntries(controls2.map((item) => [
      item.key,
      limited2(overrides[item.key], item.value, item.min, item.max)
    ]));
    parameters.choristers = Math.round(parameters.choristers);
    const notes = (Array.isArray(input.notes) ? input.notes : []).slice(0, 96).flatMap((note, index) => {
      if (!isObject2(note) || !Number.isFinite(note.midi) || !Number.isFinite(note.beat)) return [];
      return [{
        id: typeof note.id === "string" && note.id.length <= 80 ? note.id : "n" + index,
        midi: Math.round(limited2(note.midi, 60, 34, 88)),
        beat: limited2(note.beat, 0, 0, 48),
        length: limited2(note.length, 1, 0.125, 12),
        velocity: limited2(note.velocity, 0.78, 0.05, 1),
        vowel: allowed2(note.vowel, VOWELS2, "a"),
        technique: allowed2(note.technique, ["auto", ...namedTechniques2], "auto"),
        vocalEnergy: Number.isFinite(note.vocalEnergy) ? clamp2(note.vocalEnergy, 0, 1) : null,
        vocalClimax: note.vocalClimax === true,
        part: allowed2(note.part, ["lead", ...PARTS2], "lead"),
        lyric: typeof note.lyric === "string" ? note.lyric.slice(0, 48) : "",
        lyricWord: typeof note.lyricWord === "string" ? note.lyricWord.slice(0, 48) : "",
        lyricKey: typeof note.lyricKey === "string" ? note.lyricKey.slice(0, 80) : "",
        lyricIndex: Math.max(0, Math.min(12, Math.floor(numeric2(note.lyricIndex, 0))))
      }];
    });
    const used = /* @__PURE__ */ new Set();
    for (const note of notes) {
      while (used.has(note.id)) note.id += "_";
      used.add(note.id);
    }
    return {
      schema: DEFAULT_PROJECT2.schema,
      version: DEFAULT_PROJECT2.version,
      language: input.language === "en" ? "en" : "es",
      lyricExpression: Math.max(0, Math.min(100, numeric2(input.lyricExpression, 100))),
      name: typeof input.name === "string" && input.name.trim() ? input.name.trim().slice(0, 72) : DEFAULT_PROJECT2.name,
      mode: allowed2(input.mode, MODES2, DEFAULT_PROJECT2.mode),
      voice: typeof input.voice === "string" && /^[fm][0-9]{2}$/.test(input.voice) ? input.voice : DEFAULT_PROJECT2.voice,
      vowel: allowed2(input.vowel, ["auto", ...VOWELS2], DEFAULT_PROJECT2.vowel),
      technique: allowed2(input.technique, namedTechniques2, DEFAULT_PROJECT2.technique),
      harmony: allowed2(input.harmony, ["satb", "unison", "written"], DEFAULT_PROJECT2.harmony),
      tempo: Math.round(limited2(input.tempo, DEFAULT_PROJECT2.tempo, 55, 190)),
      seed: Math.round(limited2(input.seed, DEFAULT_PROJECT2.seed, 1, 4294967295)),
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
    const x = clamp2(value, 0, 1);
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
    const bend = event.linked ? clamp2(100 * (event.lastMidi - event.midi), -700, 700) : -control.scoop;
    const entry = bendLength > 0 ? bend * (1 - smooth(time / bendLength)) : 0;
    const release = event.continues ? 0 : -control.fall * smooth((time - span * 0.69) / Math.max(0.07, span * 0.37));
    const rise = smooth((time - control.vibratoDelay / 1e3) / 0.23);
    const nativeVibrato = ["vibrato", "trill"].includes(event.technique) ? 0.35 : 1;
    const tremble = Math.sin(TAU * control.vibratoRate * time + phase + 0.25 * Math.sin(TAU * 1.13 * time));
    const drift = Math.sin(TAU * 0.86 * time + phase * 0.73) * control.drift;
    return entry + release + rise * tremble * control.vibrato * nativeVibrato + drift + event.spread;
  }
  function previewContour(settings, length = 1.7, count = 190) {
    const project = sanitizeProject2(settings);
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
      const wanted = clamp2(1200 * Math.log2(sourceRate / nativePeriod / original), -340, 340);
      const cents = pitchMotion(t, event.span, settings, event, phase) + wanted * settings.naturalPitch / 100 + (pitchOffset ? pitchOffset(t) : 0);
      const period = rate / clamp2(base * 2 ** (cents / 1200), 43, rate * 0.085);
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
    const ratio = clip.rate / rate * clamp2(2 ** ((event.midi - sample.midi) / 12), 0.54, 1.78);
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
    const progress = clamp2((time - lead) / (duration - lead - tail), 0, 1);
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
    const progress = clamp2((time - syllable.starts) / Math.max(1e-3, syllable.gate - syllable.starts), 0, 1);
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
        const vocalMotion = clamp2(1200 * Math.log2(frequency / root), -95, 95);
        const nativePitch = vocalMotion * control.naturalPitch / 175;
        const voicedPitch = performance ? blend(
          smooth((time - starts) / 0.04),
          nativePitch,
          0.28 * nativePitch + contourAt(performance.pitchCents, time, syllable) * control.naturalPitch / 100
        ) : nativePitch;
        const cents = offset(time) + pitchMotion(time, event.span, expression, event, phase) + vibrato + voicedPitch;
        const period = rate / clamp2(base * 2 ** (cents / 1200), 45, rate * 0.08);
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
    const attack = clamp2(control.attack / 3200, 4e-3, 0.021);
    const release = clamp2(control.release / 4300, 6e-3, 0.033);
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
        voicing += 0.023 * (clamp2(voiced[index] / weight, 0, 1) - voicing);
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
      const arch = 0.89 + 0.17 * Math.sin(Math.PI * clamp2(time / event.span, 0, 1));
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
    const bytes2 = atob(encoded);
    const words = new Uint16Array(Math.floor(bytes2.length / 2));
    for (let index = 0; index < words.length; index += 1) {
      words[index] = bytes2.charCodeAt(index * 2) + bytes2.charCodeAt(index * 2 + 1) * 256;
    }
    return words;
  }
  var pronunciationKey = (lyrics) => lyrics.map(keyOf).filter(Boolean).join("|");
  function decodeRecording(utterance, document, key2) {
    const words = decodeWords(utterance.pcm);
    const data = Float32Array.from(words, (raw) => (raw >= 32768 ? raw - 65536 : raw) / 32768);
    const intervals = decodeWords(utterance.periods);
    const marks = new Int32Array(intervals.length + 1);
    marks[0] = utterance.marker;
    for (let index = 0; index < intervals.length; index += 1) marks[index + 1] = marks[index] + intervals[index];
    const pitch = Float32Array.from(decodeWords(utterance.pitch), (value) => value / 10);
    return {
      source: "Kokoro-82M/" + utterance.speaker + "/" + key2,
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
      throw new Error("Banco de pronunciaci\xF3n incompatible.");
    }
    const entries = /* @__PURE__ */ new Map();
    for (const [role, utterances] of Object.entries(document.voices)) {
      for (const utterance of utterances) {
        const key2 = utterance.syllables.map(([syllable]) => syllable).join("|");
        const recording = decodeRecording(utterance, document, key2);
        const performance = document.performance?.[role]?.[key2];
        const syllables = new Map(utterance.syllables.map(([syllable, vowelName, start, vowel, tail, end, sustain], index) => [
          syllable,
          { recording, index, vowelName, start, vowel, tail, end, sustain, performance: performance?.[syllable] }
        ]));
        if (!entries.has(role)) entries.set(role, []);
        entries.get(role).push({ key: key2, syllables });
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
      for (const [key2, repairs] of Object.entries(phrases)) {
        const phrase = entries.get(role)?.find((item) => item.key === key2);
        for (const [id, repaired] of Object.entries(repairs)) {
          const unit = phrase?.syllables.get(id);
          if (!unit || unit.recording.speaker !== repaired.speaker) throw new Error("Grabaci\xF3n de s\xEDlaba incompatible.");
          const recording = decodeRecording(repaired, document, key2 + "/" + id);
          const [start, end] = repaired.hold;
          if (start < 0 || start >= end || end >= recording.data.length || repaired.vowel > end) {
            throw new Error("N\xFAcleo de vocal fuera de la grabaci\xF3n.");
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
        const key2 = keyOf(text);
        return options.find((item) => item.key === context)?.syllables.get(key2) ?? options.find((item) => item.syllables.has(key2))?.syllables.get(key2);
      }
    };
  }

  // src/english.mjs
  var VOWELS3 = /* @__PURE__ */ new Set(["AA", "AE", "AH", "AO", "AW", "AY", "EH", "ER", "EY", "IH", "IY", "OW", "OY", "UH", "UW"]);
  var key = (text) => String(text || "").toLowerCase().replace(/[’]/g, "'").replace(/-$/, "").trim();
  function phoneSyllables(phones) {
    const nuclei = phones.map((p, i) => VOWELS3.has(p.replace(/\d/g, "")) ? i : -1).filter((i) => i >= 0);
    return nuclei.map((n, i) => {
      const start = i === 0 ? 0 : Math.max(nuclei[i - 1] + 1, n - 1), end = i === nuclei.length - 1 ? phones.length : Math.max(n + 1, nuclei[i + 1] - 1);
      return { onset: phones.slice(start, n), vowel: phones[n], coda: phones.slice(n + 1, end) };
    });
  }
  var bucket = (word2) => word2.charCodeAt(0) % 8;
  function bytes64(text) {
    const s = atob(text || "");
    return Uint8Array.from(s, (c) => c.charCodeAt(0));
  }
  function decode(raw) {
    const bytes2 = bytes64(raw.pcm), dv = new DataView(bytes2.buffer);
    const data = new Float32Array(bytes2.length / 2);
    for (let i = 0; i < data.length; i++) data[i] = dv.getInt16(i * 2, true) / 32768;
    const pb = bytes64(raw.pitch), pv = new DataView(pb.buffer), pitch = new Float32Array(pb.length / 2);
    for (let i = 0; i < pitch.length; i++) pitch[i] = pv.getUint16(i * 2, true) / 10;
    const mb = bytes64(raw.periods), mv = new DataView(mb.buffer), marks = mb.length ? new Int32Array(mb.length / 2 + 1) : new Int32Array();
    if (marks.length) {
      marks[0] = raw.marker;
      for (let i = 1; i < marks.length; i++) marks[i] = marks[i - 1] + mv.getUint16((i - 1) * 2, true);
    }
    return { source: "Kokoro-82M/" + raw.speaker + "/English-phone", data, pitch, marks, root: raw.root, rate: 32e3, pitchStep: 0.01 };
  }
  function compose(parts, phones, voice, word2, index) {
    const names = [...parts.onset, parts.vowel, ...parts.coda].map((p) => p.replace(/\d/g, ""));
    const clips = names.map((p) => phones.get(p));
    if (clips.some((x) => !x)) throw Error("English phone missing for " + word2);
    const length = clips.reduce((sum, c) => sum + c.data.length, 0), data = new Float32Array(length), pitch = new Float32Array(Math.ceil(length / 320) + 2), marks = [];
    let offset = 0, nucleus = 0, tail = 0;
    clips.forEach((clip, i) => {
      const edge = Math.min(80, Math.floor(clip.data.length / 5));
      data.set(clip.data, offset);
      for (let j = 0; j < edge; j++) {
        data[offset + j] *= j / edge;
        data[offset + clip.data.length - 1 - j] *= j / edge;
      }
      for (let j = 0; j < clip.pitch.length; j++) {
        const at = Math.round(offset / 320) + j;
        if (at < pitch.length) pitch[at] = clip.pitch[j];
      }
      clip.marks.forEach((m) => {
        if (m >= 0 && m < clip.data.length) marks.push(m + offset);
      });
      if (i === parts.onset.length) {
        nucleus = offset;
        tail = offset + clip.data.length;
      }
      offset += clip.data.length;
    });
    const vowel = clips[parts.onset.length], recording = { source: "Kokoro-82M/" + voice + "/English-phonetic/" + word2, data, pitch, marks: Int32Array.from(marks), root: vowel.root, rate: 32e3, pitchStep: 0.01 };
    return { recording, index, vowelName: parts.vowel, start: 0, vowel: nucleus, tail, end: length, hold: { recording, start: nucleus + Math.floor((tail - nucleus) * 0.25), end: nucleus + Math.floor((tail - nucleus) * 0.75) } };
  }
  var EnglishDiction = class {
    constructor(fetcher, bankURL) {
      this.fetcher = fetcher;
      this.bankURL = bankURL;
      this.manifest = null;
      this.loads = /* @__PURE__ */ new Map();
      this.readers = /* @__PURE__ */ new Map();
      this.fallback = /* @__PURE__ */ new Map();
      this.dictionary = null;
      this.phoneBanks = /* @__PURE__ */ new Map();
      this.approximations = /* @__PURE__ */ new Set();
    }
    async json(path) {
      const r = await this.fetcher(new URL(path, this.bankURL));
      if (!r.ok) throw Error("English diction file missing: " + path);
      return r.json();
    }
    async loadManifest() {
      this.manifest ?? (this.manifest = this.json("english-diction.json").catch((e) => {
        this.manifest = null;
        throw e;
      }));
      return this.manifest;
    }
    async loadWords(voice, b) {
      const id = voice + "/" + b;
      if (this.readers.has(id)) return this.readers.get(id);
      if (!this.loads.has(id)) this.loads.set(id, this.json("en/" + voice + "-" + b + ".json").then((d) => {
        if (d.version !== 1 || d.voice !== voice || !Array.isArray(d.utterances)) throw Error("Incompatible English voice bank");
        const reader = readPronunciation({ version: 2, sampleRate: 32e3, pitchStep: 0.01, voices: { female: d.utterances } });
        this.readers.set(id, reader);
        return reader;
      }).catch((e) => {
        this.loads.delete(id);
        throw e;
      }));
      return this.loads.get(id);
    }
    async loadPhones(voice) {
      if (!this.phoneBanks.has(voice)) this.phoneBanks.set(voice, this.json("en/" + voice + "-phones.json").then((d) => new Map(Object.entries(d.phones).map(([p, r]) => [p, decode(r)]))).catch((e) => {
        this.phoneBanks.delete(voice);
        throw e;
      }));
      return this.phoneBanks.get(voice);
    }
    async prepare(project) {
      const manifest = await this.loadManifest();
      const voice = project.voice;
      if (!manifest.speakers[voice]) throw Error("English singer not available: " + voice);
      const words = [...new Set(project.notes.filter((n) => n.lyric.trim()).map((n) => key(n.lyricWord || n.lyric)))];
      const buckets = [...new Set(words.filter((w) => manifest.words[w]).map(bucket))];
      await Promise.all(buckets.map((b) => this.loadWords(voice, b)));
      const missing = words.filter((w) => !manifest.words[w]);
      if (missing.length) {
        this.dictionary ?? (this.dictionary = this.json("english-lexicon.json").catch((e) => {
          this.dictionary = null;
          throw e;
        }));
        const dict = await this.dictionary;
        const phones = await this.loadPhones(voice);
        missing.forEach((w) => {
          const phonemes = dict.words[w];
          if (!phonemes) throw Error('English pronunciation unavailable for "' + w + '". Check spelling or use another word.');
          phoneSyllables(phonemes).forEach((s, i) => this.fallback.set(voice + "/" + w + "#" + i, compose(s, phones, voice, w, i)));
          this.approximations.add(w);
        });
      }
    }
    get(voice, text) {
      const k = key(text);
      if (!k) return void 0;
      const word2 = k.split("#")[0];
      const reader = this.readers.get(voice.id + "/" + bucket(word2));
      return reader?.get({ gender: "female", part: "s" }, k, "") || this.fallback.get(voice.id + "/" + k) || this.fallback.get(voice.id + "/" + k + "#0");
    }
  };

  // src/neural.mjs?v=20261211-sustain012
  var RATE = 44100;
  var HOP = 512;
  var STEP = HOP / RATE;
  var BINS = 128;
  var LEAD = 0.17;
  var weak = new Set("a an the and or but to of at for in on it as is was are were my your our their with from".split(" "));
  var clamp3 = (x, a, b) => Math.max(a, Math.min(b, x));
  var interp = (values, x) => {
    x = clamp3(x, 0, values.length - 1);
    const i = Math.floor(x), j = Math.min(i + 1, values.length - 1);
    return values[i] + (values[j] - values[i]) * (x - i);
  };
  var bytes = (text) => Uint8Array.fromBase64 ? Uint8Array.fromBase64(text) : Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
  function gaussian(values, sigma) {
    const radius = Math.floor(4 * sigma + 0.5), weights = [];
    let sum = 0;
    for (let k = -radius; k <= radius; k++) {
      const v = Math.exp(-0.5 * (k / sigma) ** 2);
      weights.push(v);
      sum += v;
    }
    const out = new Float64Array(values.length), reflect = (i) => i < 0 ? -i - 1 : i >= values.length ? 2 * values.length - i - 1 : i;
    for (let i = 0; i < values.length; i++) {
      let v = 0;
      for (let k = -radius; k <= radius; k++) v += values[reflect(reflect(i + k))] * weights[k + radius];
      out[i] = v / sum;
    }
    return out;
  }
  function decodeFeature(raw) {
    const binary = bytes(raw.mel), view = new DataView(binary.buffer), mel = new Float32Array(binary.length / 2);
    for (let i = 0; i < mel.length; i++) mel[i] = view.getInt16(i * 2, true) / 2048;
    if (mel.length !== raw.frames * BINS) throw Error("Incompatible sung-word features");
    return { ...raw, mel, voiced: bytes(raw.voiced), voicedStart: raw.voicedStart ?? -0.08 };
  }
  function cleanSustains(pcm, project, f0) {
    const beat = 60 / project.tempo;
    for (const n of project.notes) {
      if (!n.vocalClimax || n.length * beat < 2 || !n.lyric?.trim()) continue;
      const first = Math.max(0, Math.round(n.beat * beat * RATE));
      const count = Math.min(pcm.length - first, Math.round(n.length * beat * RATE));
      if (count < RATE * 2) continue;
      const src = pcm.subarray(first, first + count), period = new Float32Array(count);
      const target = 440 * 2 ** ((n.midi - 69) / 12);
      for (let i = 0; i < count; i++) {
        const hz = interp(f0, (first + i) / HOP);
        period[i] = RATE / (hz > target * 0.93 && hz < target * 1.07 ? hz : target);
      }
      let prev = src.slice(), next = new Float32Array(count);
      for (let step = 1; step <= 16; step *= 2) {
        for (let i = 0; i < count; i++) {
          const delta = period[i] * step, k = delta | 0, t = delta - k;
          if (i <= k || i + k + 1 >= count) {
            next[i] = prev[i];
            continue;
          }
          const pair = (prev[i - k] + prev[i + k]) * (1 - t) + (prev[i - k - 1] + prev[i + k + 1]) * t;
          next[i] = prev[i] * 0.5 + pair * 0.25;
        }
        [prev, next] = [next, prev];
      }
      const half = Math.round(RATE * 0.05);
      let raw = 0, filtered = 0;
      for (let i = 0; i < count; i++) next[i] = prev[i] * 0.82 + src[i] * 0.18;
      const powers = new Float64Array(count + 1);
      for (let i = 0; i < count; i++) powers[i + 1] = powers[i] + src[i] * src[i];
      for (let i = -half; i < count; i++) {
        if (i + half < count) filtered += next[i + half] * next[i + half];
        if (i < 0) continue;
        if (i >= half) filtered -= next[i - half] * next[i - half];
        raw = powers[Math.min(count, i + half + 1)] - powers[Math.max(0, i - half + 1)];
        const gain = clamp3(Math.sqrt(raw / Math.max(filtered, 1e-12)), 1, 2);
        const w = clamp3(Math.min(i / RATE - 0.12, (count - i) / RATE - 0.14) * 6, 0, 1);
        src[i] += (next[i] * gain - src[i]) * w * w * (3 - 2 * w);
      }
    }
  }
  var NeuralSinger = class {
    constructor({ fetcher, bankURL }) {
      this.fetcher = fetcher;
      this.bankURL = new URL(bankURL, VV_ENGINE_URL);
      this.cache = /* @__PURE__ */ new Map();
      this.decoded = /* @__PURE__ */ new Map();
      this.session = null;
      this.fallback = /* @__PURE__ */ new Map();
    }
    async read(name, cache = true) {
      if (cache && this.cache.has(name)) return this.cache.get(name);
      const work = (async () => {
        const response = await this.fetcher(new URL("neural/" + name + ".json.js", this.bankURL));
        if (!response.ok) throw Error("Singing resource missing: " + name);
        let text = await response.text();
        if (text.startsWith("VozVivaPacks.add(")) {
          const end = text.lastIndexOf(")");
          const entry = JSON.parse("[" + text.slice(17, end) + "]");
          text = entry[1];
        }
        return JSON.parse(text);
      })();
      if (cache) this.cache.set(name, work);
      try {
        return await work;
      } catch (e) {
        this.cache.delete(name);
        throw e;
      }
    }
    async runtime() {
      if (this.session) return this.session;
      this.session = (async () => {
        let ort = globalThis.ort;
        if (!ort) ort = await import(new URL("../../neural-runtime/ort.wasm.min.mjs", this.bankURL).href);
        const index = await this.read("model/index");
        const network = /^https?:$/.test(this.bankURL.protocol);
        let glueURL, wasmURL, model;
        if (network && index.runtimeModule && index.runtimeWasm) {
          glueURL = new URL(index.runtimeModule, this.bankURL).href;
          wasmURL = new URL(index.runtimeWasm, this.bankURL).href;
        } else {
          const [glue, wasm] = await Promise.all([this.read("runtime/glue", false), this.read("runtime/wasm", false)]);
          glueURL = URL.createObjectURL(new Blob([glue.source], { type: "text/javascript" }));
          wasmURL = URL.createObjectURL(new Blob([bytes(wasm.base64)], { type: "application/wasm" }));
        }
        const threads = 1; // ScoreDAW copy (2026-12-12): the threaded backend timed out under COOP/COEP; one thread per worker
        ort.env.wasm.numThreads = threads;
        ort.env.wasm.proxy = false;
        ort.env.wasm.initTimeout = 6e4;
        ort.env.wasm.wasmPaths = { mjs: glueURL, wasm: wasmURL };
        if (network && index.binary) {
          try {
            const response = await this.fetcher(new URL(index.binary, this.bankURL));
            if (response.ok) model = new Uint8Array(await response.arrayBuffer());
          } catch {
          }
        }
        if (!model) {
          model = new Uint8Array(index.bytes);
          let offset = 0;
          for (const part of index.parts) {
            const data = await this.read(part, false), chunk = bytes(data.base64);
            if (chunk.length !== data.bytes) throw Error("Incomplete singing model");
            model.set(chunk, offset);
            offset += chunk.length;
          }
          if (offset !== model.length) throw Error("Incomplete singing model");
        }
        if (model.length !== index.bytes) throw Error("Incomplete singing model");
        if (globalThis.crypto?.subtle) {
          const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", model));
          if ([...digest].map((x) => x.toString(16).padStart(2, "0")).join("") !== index.sha256) throw Error("Singing model checksum mismatch");
        }
        const session = await ort.InferenceSession.create(model, { executionProviders: ["wasm"], graphOptimizationLevel: "all", executionMode: "sequential" });
        return { ort, session, glueURL, wasmURL };
      })().catch((e) => {
        this.session = null;
        throw e;
      });
      return this.session;
    }
    async word(voice, word2, index = 0) {
      word2 = String(word2).toLowerCase();
      const key2 = voice + "/" + word2;
      if (!this.decoded.has(key2)) {
        const doc = await this.read("features/" + voice + "-" + word2.charCodeAt(0) % 8);
        const raw = doc.words[word2];
        if (raw) this.decoded.set(key2, decodeFeature(raw));
      }
      if (this.decoded.has(key2)) {
        const data = this.decoded.get(key2), part = data.parts?.[index];
        if (!part) throw Error("Syllable unavailable: " + word2);
        return { data, ...part, word: word2 };
      }
      return this.phonetic(voice, word2, index);
    }
    async phonetic(voice, word2, index) {
      const id = voice + "/" + word2 + "#" + index;
      if (this.fallback.has(id)) return this.fallback.get(id);
      this.lexicon ?? (this.lexicon = this.fetcher(new URL("english-lexicon.json", this.bankURL)).then((r) => {
        if (!r.ok) throw Error("English dictionary is missing");
        return r.json();
      }).catch((e) => {
        this.lexicon = null;
        throw e;
      }));
      const dict = await this.lexicon;
      const phones = dict.words[word2];
      if (!phones) throw Error("English pronunciation unavailable: " + word2);
      const syllable = phoneSyllables(phones)[index];
      if (!syllable) throw Error("English syllable unavailable: " + word2);
      const bank = await this.read("features/" + voice + "-phones"), names = [...syllable.onset, syllable.vowel, ...syllable.coda];
      const takes = names.map((p) => decodeFeature(bank.phones[p.replace(/\d/g, "")]));
      const frames = takes.reduce((n, t) => n + t.frames, 0), mel = new Float32Array(frames * BINS), voiced = new Uint8Array(frames);
      let cursor = 0, lo = 0, hi = 0;
      takes.forEach((take, i) => {
        mel.set(take.mel, cursor * BINS);
        for (let k = 0; k < take.frames; k++) voiced[cursor + k] = interp(take.voiced, ((k + 0.5) * STEP - take.voicedStart) / STEP) > 0.5 ? 1 : 0;
        if (i === syllable.onset.length) {
          lo = cursor * STEP;
          hi = (cursor + take.frames) * STEP;
          for (let k = 0; k < take.frames; k++) voiced[cursor + k] = 1;
        }
        cursor += take.frames;
      });
      const data = { frames, mel, voiced, voicedStart: STEP * 0.5, duration: frames * STEP };
      const unit = { data, start: 0, end: data.duration, lo, hi, word: word2, approximate: true };
      this.fallback.set(id, unit);
      return unit;
    }
    async plan(project) {
      const notes = project.notes.slice().sort((a, b) => a.beat - b.beat || b.midi - a.midi), seconds = 60 / project.tempo;
      const performance = await this.read("expression/" + project.voice), groups = [];
      let previous = null;
      for (let i = 0; i < notes.length; i++) {
        const n = notes[i], start = n.beat * seconds, end2 = start + n.length * seconds;
        if (!n.lyric.trim() && previous && start >= previous.start && start - previous.end < 0.09) {
          previous.end = Math.max(previous.end, end2);
          previous.notes.push({ n, index: i, start, end: end2 });
          continue;
        }
        let unit;
        if (n.lyric.trim()) unit = await this.word(project.voice, n.lyricWord || n.lyric.replace(/-$/, ""), n.lyricIndex || 0);
        else {
          const vowel = { a: "father", e: "day", i: "we", o: "go", u: "two" }[n.vowel] || "father";
          unit = await this.word(project.voice, vowel, 0);
        }
        const group = { start, end: end2, unit, notes: [{ n, index: i, start, end: end2 }] };
        groups.push(group);
        previous = group;
      }
      const end = Math.max(...notes.map((n) => (n.beat + n.length) * seconds)), frames = Math.ceil(end / STEP), mel = new Float32Array(frames * BINS), f0 = new Float32Array(frames), expression = clamp3(project.lyricExpression ?? 100, 0, 100) / 100;
      mel.fill(Math.log(1e-5));
      const sources = /* @__PURE__ */ new Set(), warnings = /* @__PURE__ */ new Set();
      for (const g of groups) {
        const u = g.unit, d = u.data, duration = g.end - g.start, lead = Math.min(Math.max(0, u.lo - u.start), 0.095, duration * 0.27), tail = Math.min(Math.max(0, u.end - u.hi), 0.095, duration * 0.24);
        if (u.approximate) warnings.add("Phonetic English approximation: " + u.word);
        sources.add("Kokoro-82M/" + project.voice + "/" + u.word);
        let ni = 0;
        for (let k = Math.max(0, Math.ceil(g.start / STEP - 1e-9)); k < frames && k * STEP < g.end; k++) {
          const time = k * STEP, age = time - g.start;
          while (ni + 1 < g.notes.length && time >= g.notes[ni + 1].start) ni++;
          const event = g.notes[ni], n = event.n, progress = clamp3((time - event.start) / (event.end - event.start), 0, 1);
          const choices = performance.notes[String(n.midi)] || performance.notes["60"], curve = choices[event.index % 3];
          sources.add("VocalSet/" + curve.source);
          let position;
          if (age < lead) position = u.start + (u.lo - u.start) * age / Math.max(lead, 1e-6);
          else if (tail > 0 && age > duration - tail) position = u.hi + (u.end - u.hi) * (age - duration + tail) / tail;
          else position = u.lo + (u.hi - u.lo) * clamp3((age - lead) / Math.max(1e-6, duration - lead - tail), 0, 1);
          const frame = clamp3(position / STEP - 0.5, 0, d.frames - 1), a = Math.floor(frame), b = Math.min(a + 1, d.frames - 1), fraction = frame - a;
          let cents = expression * (interp(curve.cents, progress * (curve.cents.length - 1)) - 9 * Math.exp(-(time - event.start) / 0.055));
          const final = event.index === notes.length - 1, ageV = Math.max(0, time - event.start - (event.end - event.start) + 0.45);
          if ((final || n.vocalClimax) && event.end - event.start >= 1.15 || n.technique === "vibrato") cents += (n.vocalClimax ? 7 : 4) * clamp3(ageV / 0.12, 0, 1) * Math.sin(2 * Math.PI * 6.5 * ageV);
          const voiced = interp(d.voiced, (position - d.voicedStart) / STEP) > 0.5, body = age >= lead && age <= duration - tail;
          f0[k] = voiced || body ? 440 * 2 ** ((n.midi - 69) / 12 + cents / 1200) : 0;
          const measured = interp(curve.gain, progress * (curve.gain.length - 1)), contextual = weak.has(u.word) ? 0.84 : 1;
          let envelope = (1 + expression * (contextual - 1)) * (1 + expression * 0.5 * (measured - 1));
          if (final) envelope *= 1 - expression * 0.17 * Math.max(0, (progress - 0.68) / 0.32);
          const gain = (0.3 + n.velocity ** 1.38 * 0.76) / (0.3 + 0.8 ** 1.38 * 0.76);
          const logGain = Math.log(Math.max(0.1, envelope * gain));
          const color2 = n.vocalEnergy === null || n.vocalEnergy === void 0 ? 0 : (n.vocalEnergy - 0.5) * 0.6;
          for (let j = 0; j < BINS; j++) {
            const presence = voiced || body ? color2 * Math.max(0, (j - 38) / (BINS - 38)) : 0;
            mel[k * BINS + j] = d.mel[a * BINS + j] * (1 - fraction) + d.mel[b * BINS + j] * fraction + logGain + presence;
          }
        }
      }
      if (expression > 0) {
        for (const n of notes.slice(1)) {
          const k = Math.round(n.beat * seconds / STEP);
          if (k > 2 && k < frames - 2 && f0[k - 1] > 0 && f0[k] > 0) {
            const a = mel.slice((k - 2) * BINS, (k - 1) * BINS), b = mel.slice((k + 1) * BINS, (k + 2) * BINS);
            for (let j = 0; j < 3; j++) {
              let w = (j + 1) / 4;
              w = w * w * (3 - 2 * w);
              for (let c = 0; c < BINS; c++) mel[(k - 1 + j) * BINS + c] = a[c] * (1 - w) + b[c] * w;
            }
          }
        }
      }
      const valid = [];
      for (let k = 0; k < frames; k++) if (f0[k] > 0) valid.push(k);
      if (!valid.length) throw Error("No voiced syllables found");
      const log = new Float64Array(frames);
      let at = 0;
      for (let k = 0; k < frames; k++) {
        while (at + 1 < valid.length && valid[at + 1] <= k) at++;
        const a = valid[at], b = valid[Math.min(at + 1, valid.length - 1)], w = b === a ? 0 : clamp3((k - a) / (b - a), 0, 1);
        log[k] = Math.log(f0[a]) * (1 - w) + Math.log(f0[b]) * w;
      }
      const smoothed = gaussian(log, 0.6 + expression * 1.1);
      for (let k = 0; k < frames; k++) if (f0[k] > 0) f0[k] = Math.exp(smoothed[k]);
      return { mel, f0, frames, end, sources: [...sources], warnings: [...warnings] };
    }
    async render(project, { sampleRate = 44100, dryRoom = false, signal, onProgress } = {}) {
      onProgress?.(0.03);
      const plan = await this.plan(project);
      signal?.throwIfAborted?.();
      onProgress?.(0.18);
      let mono, output, feeds;
      if (typeof globalThis.VozVivaNativeRender === "function") {
        try {
          mono = await globalThis.VozVivaNativeRender(plan.mel, plan.f0, plan.frames);
        } catch (error) {
          plan.warnings.push("Native inference unavailable; compatibility renderer used: " + error.message);
        }
      }
      if (!mono) {
        const { ort, session } = await this.runtime();
        signal?.throwIfAborted?.();
        onProgress?.(0.4);
        feeds = { mel: new ort.Tensor("float32", plan.mel, [1, plan.frames, BINS]), f0: new ort.Tensor("float32", plan.f0, [1, plan.frames]) };
        output = await session.run(feeds);
        mono = output.waveform.data;
      }
      signal?.throwIfAborted?.();
      cleanSustains(mono, project, plan.f0);
      let energy = 0, peak = 0;
      for (const x of mono) {
        if (!Number.isFinite(x)) throw Error("Invalid neural singing output");
        energy += x * x;
        peak = Math.max(peak, Math.abs(x));
      }
      const rms = Math.sqrt(energy / mono.length);
      if (rms < 1e-7) throw Error("The singer produced silence");
      const mean = project.notes.reduce((s, n) => s + 0.3 + n.velocity ** 1.38 * 0.76, 0) / project.notes.length;
      const gain = Math.min(0.064 * mean / rms, 0.9 / Math.max(1e-3, peak)), rate = clamp3(Math.round(sampleRate), 22050, 48e3), control = { ...project.controls };
      if (dryRoom) control.roomMix = 0;
      const tail = control.roomMix > 0 ? control.roomSize * 0.82 + control.preDelay / 1e3 : 0.04;
      const channels = [new Float32Array(Math.ceil((LEAD + plan.end + tail) * rate)), new Float32Array(Math.ceil((LEAD + plan.end + tail) * rate))];
      const offset = Math.round(LEAD * rate), length = Math.min(channels[0].length - offset, Math.floor(mono.length * rate / RATE));
      for (let i = 0; i < length; i++) {
        const phase = i * RATE / rate, a = Math.floor(phase), b = Math.min(a + 1, mono.length - 1), fade = Math.min(1, i / (rate * 8e-3), (length - 1 - i) / (rate * 8e-3));
        const value = (mono[a] + (mono[b] - mono[a]) * (phase - a)) * gain * Math.max(0, fade) / Math.SQRT2;
        channels[0][offset + i] = value;
        channels[1][offset + i] = value;
      }
      const stats = finish(channels, control, rate);
      onProgress?.(1);
      for (const tensor of Object.values(output || {})) tensor.dispose?.();
      for (const tensor of Object.values(feeds || {})) tensor.dispose?.();
      return { channels, sampleRate: rate, duration: channels[0].length / rate, performanceEnd: LEAD + plan.end, stats, sources: plan.sources, warnings: plan.warnings, voices: [project.voice], credit: { title: "Neural sung English \xB7 Voz Viva", creators: "hexgrad; Chiaki.C; VocalSet authors", license: "Kokoro-82M and neural vocoder: Apache-2.0; measured VocalSet expression: CC BY 4.0", source: "https://huggingface.co/chiakic/chiaki-diffsinger", modifications: "English diction fitted to the score; sung pitch and intensity measured from VocalSet, softened and time-scaled. See FUENTES-Y-LICENCIAS.md." } };
    }
  };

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
  var ENGLISH_CREDIT = {
    title: "English diction for Voz Viva \xB7 Kokoro-82M",
    creators: "hexgrad",
    source: "https://huggingface.co/hexgrad/Kokoro-82M",
    license: "Apache 2.0",
    licenseUrl: "https://www.apache.org/licenses/LICENSE-2.0",
    modifications: "English word and phoneme recordings aligned, pitch-marked and resynthesized to the written melody. Phonetic fallback: CMU Pronouncing Dictionary (see CMUDICT-LICENSE.txt)."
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
      throw new Error("Muestra vocal con formato inv\xE1lido.");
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
    const bytes2 = atob(sample.periods);
    const result = new Int32Array(1 + Math.floor(bytes2.length / 2));
    result[0] = sample.marker;
    for (let index = 1; index < result.length; index += 1) {
      const position = 2 * (index - 1);
      result[index] = result[index - 1] + bytes2.charCodeAt(position) + 256 * bytes2.charCodeAt(position + 1);
    }
    return result;
  }
  var majorSteps = /* @__PURE__ */ new Set([0, 2, 4, 5, 7, 9, 11]);
  var pitchClass = (midi) => (midi % 12 + 12) % 12;
  function inferKey(notes) {
    let closest = 0;
    let highest = -Infinity;
    for (let key2 = 0; key2 < 12; key2 += 1) {
      const score = notes.reduce((sum, note) => {
        const degree = pitchClass(note.midi - key2);
        return sum + note.length * (degree === 0 ? 1.3 : majorSteps.has(degree) ? 1 : -2);
      }, 0);
      if (score > highest) {
        closest = key2;
        highest = score;
      }
    }
    return closest;
  }
  function belowInScale(note, steps, key2) {
    let midi = note;
    for (let walked = 0; walked < steps; ) {
      midi -= 1;
      if (majorSteps.has(pitchClass(midi - key2))) walked += 1;
    }
    return midi;
  }
  function nearestOctave(midi, voice) {
    const [low, high] = voice.range;
    if (midi > high + 3 && midi - 12 >= low - 2) return midi - 12;
    if (midi < low - 3 && midi + 12 <= high + 2) return midi + 12;
    return midi;
  }
  function voiceParts(note, project, library, key2) {
    if (project.mode !== "choir") {
      const voice = library.voices.find((item) => item.id === project.voice && item.gender === project.mode) ?? library.voices.find((item) => item.gender === project.mode);
      return [{ part: "lead", voices: [voice], midi: note.midi, pan: 0 }];
    }
    const melody = note.midi;
    const lowerThird = belowInScale(melody, 2, key2);
    const lowerFifth = belowInScale(melody, 4, key2);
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
    const key2 = inferKey(project.notes);
    const sorted = [...project.notes].sort((a, b) => a.beat - b.beat || b.midi - a.midi);
    const lyricContext = diction ? pronunciationKey(sorted.map((note) => note.lyric)) : "";
    const explicitHarmony = sorted.some((note) => note.part !== "lead");
    for (const note of sorted) {
      const parts = voiceParts(note, project, library, key2);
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
            pronunciation: diction?.get(voice, note.lyricKey || note.lyric, lyricContext),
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
      this.english = null;
    }
    load() {
      this.ready ?? (this.ready = this.fetcher(this.bankURL).then(async (response) => {
        if (!response.ok) throw new Error("No se pudo abrir el banco local de voces.");
        const bank = await response.json();
        if (bank.version !== 1 || bank.voices.length < 2 || !bank.samples.length || PARTS.some((part) => !bank.voices.some((voice) => voice.part === part))) {
          throw new Error("El banco de voces es incompatible o est\xE1 incompleto.");
        }
        for (const sample of bank.samples) {
          const key2 = [sample.voice, sample.tech, sample.vowel].join("/");
          if (!this.sampleIndex.has(key2)) this.sampleIndex.set(key2, []);
          this.sampleIndex.get(key2).push(sample);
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
        if (!response.ok) throw new Error("No se pudo abrir el banco de pronunciaci\xF3n.");
        return readPronunciation(await response.json());
      }).catch((error) => {
        this.pronunciation = null;
        throw error;
      }));
      return this.pronunciation;
    }
    async dictionFor(project) {
      if (!project.notes.some((note) => note.lyric.trim())) return null;
      if (project.language !== "en") return this.loadPronunciation();
      this.english ?? (this.english = new EnglishDiction(this.fetcher, this.bankURL));
      await this.english.prepare(project);
      return this.english;
    }
    audio(sample) {
      const key2 = sample.path;
      if (!this.audioCache.has(key2)) {
        const pending = this.fetcher(new URL(key2, this.bankURL)).then(async (response) => {
          if (!response.ok) throw new Error("Falta una toma del banco: " + key2);
          const buffer = readPcm(await response.arrayBuffer());
          if (buffer.data.length !== sample.frames) throw new Error("La toma vocal y su \xEDndice no coinciden.");
          return { ...buffer, marks: marksFor(sample) };
        }).catch((error) => {
          this.audioCache.delete(key2);
          throw error;
        });
        this.audioCache.set(key2, pending);
        if (this.audioCache.size > 110) this.audioCache.delete(this.audioCache.keys().next().value);
      }
      return this.audioCache.get(key2);
    }
    async reference(input, noteId) {
      const project = sanitizeProject(input);
      const bank = await this.load();
      const diction = await this.dictionFor(project);
      const events = createPlan(project, bank, diction);
      const event = events.find((item) => item.id === noteId) ?? events[0];
      if (!event) throw new Error("A\xF1ade una nota para escuchar una toma.");
      if (event.pronunciation) {
        const { recording, start, end } = event.pronunciation.articulation ?? event.pronunciation;
        const audio = recording.data.slice(start, end);
        return {
          channels: [audio],
          sampleRate: recording.rate,
          duration: audio.length / recording.rate,
          nativeMidi: 69 + 12 * Math.log2(recording.root / 440),
          label: project.language === "en" ? "English diction" : "Dicci\xF3n espa\xF1ola",
          credit: project.language === "en" ? ENGLISH_CREDIT : SPANISH_CREDIT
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
      if (!project.notes.length) throw new Error("A\xF1ade una nota a la frase.");
      if (project.language === "en" && project.mode !== "choir" && project.notes.some((n) => n.lyric.trim())) {
        this.neural ?? (this.neural = new NeuralSinger({ fetcher: this.fetcher, bankURL: this.bankURL }));
        return this.neural.render(project, { sampleRate, dryRoom, signal, onProgress });
      }
      const bank = await this.load();
      const diction = await this.dictionFor(project);
      signal?.throwIfAborted();
      const rate = Number.isFinite(sampleRate) ? Math.round(clamp(sampleRate, 22050, 48e3)) : 44100;
      const control = { ...project.controls };
      if (dryRoom) control.roomMix = 0;
      const seen = /* @__PURE__ */ new Set();
      const warnings = /* @__PURE__ */ new Set();
      if (project.language === "en" && this.english) {
        const approximate = [...new Set(project.notes.map((n) => n.lyricWord).filter((w) => this.english.approximations.has(w)))];
        if (approximate.length) warnings.add("Phonetic English approximation: " + approximate.join(", "));
      }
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
            warnings.add("Hay notas que usan una toma compatible de otra t\xE9cnica o voz.");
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
          project.language === "en" ? "English utterances: Kokoro-82M, hexgrad, Apache 2.0: " + ENGLISH_CREDIT.source : "Spanish utterances: Kokoro-82M, hexgrad, Apache 2.0: " + SPANISH_CREDIT.source
        ].filter(Boolean).join(" ")
      } : hasDiction ? project.language === "en" ? ENGLISH_CREDIT : SPANISH_CREDIT : bank.credit;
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

return VozExports;};})(globalThis);
