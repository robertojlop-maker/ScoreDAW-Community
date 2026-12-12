const keyOf = text => text.trim().toLocaleLowerCase("es").normalize("NFC").replace(/-$/, "");

function decodeWords(encoded) {
  const bytes = atob(encoded);
  const words = new Uint16Array(Math.floor(bytes.length / 2));
  for (let index = 0; index < words.length; index += 1) {
    words[index] = bytes.charCodeAt(index * 2) + bytes.charCodeAt(index * 2 + 1) * 256;
  }
  return words;
}

export const pronunciationKey = lyrics => lyrics.map(keyOf).filter(Boolean).join("|");

function decodeRecording(utterance, document, key) {
  const words = decodeWords(utterance.pcm);
  const data = Float32Array.from(words, raw => (raw >= 32768 ? raw - 65536 : raw) / 32768);
  const intervals = decodeWords(utterance.periods);
  const marks = new Int32Array(intervals.length + 1);
  marks[0] = utterance.marker;
  for (let index = 0; index < intervals.length; index += 1) marks[index + 1] = marks[index] + intervals[index];
  const pitch = Float32Array.from(decodeWords(utterance.pitch), value => value / 10);
  return { source: "Kokoro-82M/" + utterance.speaker + "/" + key, speaker: utterance.speaker,
    rate: document.sampleRate, pitchStep: document.pitchStep, root: utterance.root, data, marks, pitch };
}

export function readPronunciation(document) {
  if (document.version !== 2 || document.sampleRate !== 32000 || document.pitchStep !== .01) {
    throw new Error("Banco de pronunciación incompatible.");
  }
  const entries = new Map();
  for (const [role, utterances] of Object.entries(document.voices)) {
    for (const utterance of utterances) {
      const key = utterance.syllables.map(([syllable]) => syllable).join("|");
      const recording = decodeRecording(utterance, document, key);
      const performance = document.performance?.[role]?.[key];
      const syllables = new Map(utterance.syllables.map(([syllable, vowelName, start, vowel, tail, end, sustain], index) => [
        syllable, { recording, index, vowelName, start, vowel, tail, end, sustain, performance: performance?.[syllable] },
      ]));
      if (!entries.has(role)) entries.set(role, []);
      entries.get(role).push({ key, syllables });
    }
  }
  for (const utterances of entries.values()) {
    const all = utterances.flatMap(item => [...item.syllables.values()]);
    for (const unit of all) {
      let source = unit.sustain && unit.sustain[2] >= .46 ? unit : null;
      if (!source) {
        const candidates = all.filter(candidate => candidate.vowelName === unit.vowelName && candidate.sustain);
        const score = candidate => candidate.sustain[2] + (candidate.recording === unit.recording ? .15 : 0);
        source = candidates.sort((a, b) => score(b) - score(a))[0];
      }
      if (source) {
        unit.hold = { recording: source.recording, start: source.sustain[0], end: source.sustain[1] };
      }
    }
  }
  for (const [role, phrases] of Object.entries(document.openSyllables ?? {})) {
    for (const [key, repairs] of Object.entries(phrases)) {
      const phrase = entries.get(role)?.find(item => item.key === key);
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
      if (!text.trim()) return undefined;
      const role = voice.gender === "male" && voice.part === "b" ? "bass" : voice.gender;
      const options = entries.get(role) ?? [];
      const key = keyOf(text);
      return options.find(item => item.key === context)?.syllables.get(key) ??
        options.find(item => item.syllables.has(key))?.syllables.get(key);
    },
  };
}
