export const VOWELS = ["a", "e", "i", "o", "u"];
export const MODES = ["female", "male", "choir"];
export const PARTS = ["s", "a", "t", "b"];
export const TECHNIQUES = [
  ["straight", "Tono recto"], ["pp", "Pianissimo"], ["forte", "Forte"],
  ["breathy", "Aireado"], ["belt", "Belting"], ["vibrato", "Vibrato natural"],
  ["messa", "Messa di voce"], ["trill", "Trino melódico"], ["trillo", "Trillo glótico"],
  ["lip_trill", "Trino de labios"], ["inhaled", "Fonación inhalada"], ["vocal_fry", "Vocal fry"],
  ["slow_piano", "Legato suave"], ["slow_forte", "Legato fuerte"],
  ["fast_piano", "Ágil suave"], ["fast_forte", "Ágil fuerte"],
];

const range = (key, label, min, max, step, value, unit, hint) => ({ key, label, min, max, step, value, unit, hint });
export const CONTROL_GROUPS = {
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
    range("breath", "Respiraciones", 0, 100, 1, 13, "%", "Inhalación suave añadida al comienzo de una frase o después de una pausa."),
  ],
  tone: [
    range("formant", "Formantes", -3, 3, 0.1, 0, "st", "Desplaza las resonancias de la voz manteniendo la nota musical."),
    range("body", "Cuerpo", -9, 9, 0.1, 0.5, "dB", "Balance de graves y medios bajos."),
    range("presence", "Presencia", -9, 9, 0.1, 0.2, "dB", "Realza u oscurece la zona de articulación."),
    range("brightness", "Brillo", -9, 9, 0.1, -0.5, "dB", "Balance de agudos y aire."),
    range("air", "Aire añadido", 0, 100, 1, 4, "%", "Ruido aspirado sutil durante la vocal."),
    range("volume", "Nivel de salida", -24, 4, 0.5, -0.5, "dB", "Volumen general del motor en la escucha y el WAV."),
  ],
  space: [
    range("choristers", "Voces por parte", 1, 4, 1, 2, "", "Número de tomas por parte. Usa cantantes distintos cuando están disponibles."),
    range("width", "Apertura estéreo", 0, 100, 1, 68, "%", "Distribución de los integrantes en el campo estéreo."),
    range("choirDetune", "Afinación del coro", 0, 28, 1, 6, "¢", "Diferencias de afinación entre integrantes del coro."),
    range("choirTiming", "Dispersión de ataques", 0, 85, 1, 19, "ms", "Distancia de tiempo entre integrantes."),
    range("roomMix", "Mezcla de sala", 0, 58, 1, 14, "%", "Cantidad de reverberación estéreo."),
    range("roomSize", "Cola de sala", 0.25, 3.75, 0.05, 1.35, "s", "Tiempo aproximado de decaimiento de la sala."),
    range("preDelay", "Pre-retardo", 0, 105, 1, 23, "ms", "Espacio entre la voz directa y las primeras reflexiones."),
  ],
};

const controls = Object.values(CONTROL_GROUPS).flat();
export const DEFAULT_CONTROLS = Object.fromEntries(controls.map(item => [item.key, item.value]));
export const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
const numeric = (value, fallback) => typeof value === "number" && Number.isFinite(value) ? value : fallback;
const limited = (value, fallback, min, max) => clamp(numeric(value, fallback), min, max);
const allowed = (value, options, fallback) => options.includes(value) ? value : fallback;
const isObject = value => value !== null && typeof value === "object" && !Array.isArray(value);
const namedTechniques = TECHNIQUES.map(([id]) => id);

export const DEFAULT_PROJECT = {
  schema: "voz-viva", version: 1, name: "Toma de estudio", mode: "female", voice: "f01",
  vowel: "auto", technique: "straight", harmony: "satb", tempo: 92, seed: 16370,
  notes: [],
  controls: DEFAULT_CONTROLS,
};

export function sanitizeProject(input) {
  if (!isObject(input)) throw new TypeError("El proyecto vocal debe ser un objeto.");
  if (input.schema && input.schema !== "voz-viva" || input.version && input.version !== 1) {
    throw new TypeError("Formato de proyecto vocal incompatible.");
  }
  const overrides = isObject(input.controls) ? input.controls : {};
  const parameters = Object.fromEntries(controls.map(item => [
    item.key, limited(overrides[item.key], item.value, item.min, item.max),
  ]));
  parameters.choristers = Math.round(parameters.choristers);
  const notes = (Array.isArray(input.notes) ? input.notes : []).slice(0, 96).flatMap((note, index) => {
    if (!isObject(note) || !Number.isFinite(note.midi) || !Number.isFinite(note.beat)) return [];
    return [{
      id: typeof note.id === "string" && note.id.length <= 80 ? note.id : "n" + index,
      midi: Math.round(limited(note.midi, 60, 34, 88)),
      beat: limited(note.beat, 0, 0, 48),
      length: limited(note.length, 1, .125, 12),
      velocity: limited(note.velocity, .78, .05, 1),
      vowel: allowed(note.vowel, VOWELS, "a"),
      technique: allowed(note.technique, ["auto", ...namedTechniques], "auto"),
      vocalEnergy: Number.isFinite(note.vocalEnergy)?clamp(note.vocalEnergy,0,1):null,
      vocalClimax: note.vocalClimax===true,
      part: allowed(note.part, ["lead", ...PARTS], "lead"),
      lyric: typeof note.lyric === "string" ? note.lyric.slice(0, 48) : "",
      lyricWord: typeof note.lyricWord === "string" ? note.lyricWord.slice(0, 48) : "",
      lyricKey: typeof note.lyricKey === "string" ? note.lyricKey.slice(0, 80) : "",
      lyricIndex: Math.max(0, Math.min(12, Math.floor(numeric(note.lyricIndex, 0)))),
    }];
  });
  const used = new Set();
  for (const note of notes) {
    while (used.has(note.id)) note.id += "_";
    used.add(note.id);
  }
  return {
    schema: DEFAULT_PROJECT.schema, version: DEFAULT_PROJECT.version,
    language: input.language === "en" ? "en" : "es",
    lyricExpression: Math.max(0,Math.min(100,numeric(input.lyricExpression,100))),
    name: typeof input.name === "string" && input.name.trim() ? input.name.trim().slice(0, 72) : DEFAULT_PROJECT.name,
    mode: allowed(input.mode, MODES, DEFAULT_PROJECT.mode),
    voice: typeof input.voice === "string" && /^[fm][0-9]{2}$/.test(input.voice) ? input.voice : DEFAULT_PROJECT.voice,
    vowel: allowed(input.vowel, ["auto", ...VOWELS], DEFAULT_PROJECT.vowel),
    technique: allowed(input.technique, namedTechniques, DEFAULT_PROJECT.technique),
    harmony: allowed(input.harmony, ["satb", "unison", "written"], DEFAULT_PROJECT.harmony),
    tempo: Math.round(limited(input.tempo, DEFAULT_PROJECT.tempo, 55, 190)),
    seed: Math.round(limited(input.seed, DEFAULT_PROJECT.seed, 1, 0xffffffff)),
    controls: parameters,
    notes,
  };
}

export const midiToHz = note => 440 * 2 ** ((note - 69) / 12);
const PITCH_NAMES = ["Do", "Do♯", "Re", "Re♯", "Mi", "Fa", "Fa♯", "Sol", "Sol♯", "La", "La♯", "Si"];
export function pitchLabel(midi) {
  const note = Math.round(midi);
  return PITCH_NAMES[((note % 12) + 12) % 12] + (Math.floor(note / 12) - 1);
}

export const DEMOS = {
  studio: { label: "Frase de estudio", mode: "female", voice: "f01", technique: "straight", tempo: 92, sequence: [
    [67, 0, .92, "a", .66], [69, 1, .97, "a", .76], [72, 2, 1.42, "e", .91, "vibrato"],
    [71, 3.5, .47, "e", .76], [69, 4, .84, "o", .71], [67, 5, 2.92, "a", .78],
  ] },
  intimate: { label: "Barítono íntimo", mode: "male", voice: "m01", technique: "breathy", tempo: 81,
    changes: { vibrato: 11, roomMix: 9, attack: 28, naturalPitch: 66 }, sequence: [
      [53, 0, .95, "u", .61], [55, 1, 1.4, "o", .73], [57, 2.5, .47, "o", .77], [60, 3, .94, "e", .8, "slow_piano"],
      [57, 4, .94, "a", .74], [55, 5, 2.92, "a", .72, "straight"],
    ] },
  choir: { label: "Coro de cámara", mode: "choir", voice: "f05", technique: "straight", tempo: 76,
    changes: { vibrato: 9, roomMix: 27, roomSize: 2.1, width: 79, choirTiming: 22 }, sequence: [
      [67, 0, 1.92, "o", .68], [69, 2, 1.94, "o", .77], [71, 4, 1.94, "a", .85], [72, 6, 2.8, "a", .8],
    ] },
  techniques: { label: "Prueba de técnicas", mode: "female", voice: "f05", technique: "straight", tempo: 96, sequence: [
    [76, 0, 1.36, "a", .70, "pp"], [67, 1.5, 1.36, "a", .82, "breathy"], [69, 3, 1.35, "a", .89, "belt"],
    [67, 4.5, 1.32, "a", .77, "vibrato"], [76, 6, 1.84, "a", .78, "trill"],
  ] },
  luna: { label: "La luna me mira", mode: "female", voice: "f01", technique: "straight", tempo: 102,
    changes: { naturalPitch: 89, dynamics: 61, portamento: 108, vibrato: 4, roomMix: 10, timing: 3 }, sequence: [
      [64, 0, .48, "a", .68, "auto", "La"], [67, .5, .74, "u", .85, "auto", "lu-"],
      [65, 1.25, .65, "a", .70, "auto", "na"], [64, 2, .47, "e", .66, "auto", "me"],
      [69, 2.5, .72, "i", .87, "auto", "mi-"], [67, 3.25, .375, "a", .77, "auto", "ra"],
      [65, 3.625, .375, "a", .75], [64, 4, 1.2, "a", .72],
    ] },
  guia: { label: "Tu voz me guía", mode: "male", voice: "m02", technique: "straight", tempo: 88,
    changes: { vibrato: 23, vibratoRate: 4.9, vibratoDelay: 245, portamento: 115, dynamics: 51,
      body: 1.8, presence: -.8, brightness: -1.3, roomMix: 11, timing: 3 }, sequence: [
      [55, 0, .53, "u", .72, "auto", "Tu"], [59, .625, 1.02, "o", .86, "auto", "voz"],
      [57, 1.75, .45, "e", .72, "auto", "me"], [62, 2.25, .48, "i", .87, "auto", "guí-"],
      [60, 2.75, .25, "i", .82], [59, 3, .25, "i", .76], [55, 3.25, 1.22, "a", .68, "auto", "a"],
    ] },
  brisa: { label: "Canta con la brisa", mode: "choir", voice: "f05", technique: "straight", tempo: 96,
    changes: { vibrato: 8, roomMix: 18, roomSize: 1.42, choirTiming: 14, timing: 3 }, sequence: [
      [67, 0, .63, "a", .84, "auto", "Can-"], [65, .75, .44, "a", .70, "auto", "ta"],
      [64, 1.25, .67, "o", .73, "auto", "con"], [67, 2, .47, "a", .73, "auto", "la"],
      [69, 2.5, .73, "i", .91, "auto", "bri-"], [72, 3.25, .375, "a", .85, "auto", "sa"],
      [71, 3.625, .375, "a", .81], [67, 4, 1.25, "a", .77],
    ] },
};

export function demoProject(id) {
  const demo = DEMOS[id] ?? DEMOS.studio;
  return sanitizeProject({
    name: demo.label, mode: demo.mode, voice: demo.voice, technique: demo.technique, tempo: demo.tempo,
    controls: { ...DEFAULT_CONTROLS, ...demo.changes },
    notes: demo.sequence.map(([midi, beat, length, vowel, velocity, technique, lyric], index) => ({
      id: "demo-" + index, midi, beat, length, vowel, velocity, technique: technique ?? "auto", lyric,
    })),
  });
}

export function importProject(text) {
  const data = JSON.parse(text);
  if (!isObject(data) || data.schema !== "voz-viva" || data.version !== 1 || !Array.isArray(data.notes)) {
    throw new TypeError("Selecciona un preset de Voz Viva (.voz.json).");
  }
  return sanitizeProject(data);
}
