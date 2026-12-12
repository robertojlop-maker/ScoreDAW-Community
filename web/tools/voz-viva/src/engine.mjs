import { PARTS, clamp, sanitizeProject } from "./project.mjs?v=20261211-arc1";
import { addVoice, finish, randomSequence, singPhrase, voiceWave } from "./dsp.mjs";
import { pronunciationKey, readPronunciation } from "./pronunciation.mjs";
import { EnglishDiction } from "./english.mjs";
import { NeuralSinger } from "./neural.mjs?v=20261212-thread1";
export { previewContour } from "./dsp.mjs";

const ROOT_BANK = new URL("../assets/voices/index.json", import.meta.url);
const SPANISH_CREDIT = {
  title: "Kokoro-82M", creators: "hexgrad", source: "https://huggingface.co/hexgrad/Kokoro-82M",
  license: "Model: Apache 2.0", licenseUrl: "https://www.apache.org/licenses/LICENSE-2.0",
  modifications: "Spanish utterances resynthesized as sung phrases.",
};

const ENGLISH_CREDIT = { title: "English diction for Voz Viva · Kokoro-82M", creators: "hexgrad",
  source: "https://huggingface.co/hexgrad/Kokoro-82M", license: "Apache 2.0",
  licenseUrl: "https://www.apache.org/licenses/LICENSE-2.0",
  modifications: "English word and phoneme recordings aligned, pitch-marked and resynthesized to the written melody. Phonetic fallback: CMU Pronouncing Dictionary (see CMUDICT-LICENSE.txt)." };

function word(view, offset) {
  return String.fromCharCode(view.getUint8(offset), view.getUint8(offset + 1),
    view.getUint8(offset + 2), view.getUint8(offset + 3));
}

function readPcm(buffer) {
  const view = new DataView(buffer);
  if (view.byteLength < 44 || word(view, 0) !== "RIFF" || word(view, 8) !== "WAVE") {
    throw new Error("Muestra vocal con formato inválido.");
  }
  let rate = 0;
  for (let offset = 12; offset + 8 <= view.byteLength;) {
    const name = word(view, offset);
    const size = view.getUint32(offset + 4, true);
    const payload = offset + 8;
    if (payload + size > view.byteLength) throw new Error("Muestra vocal incompleta.");
    if (name === "fmt ") {
      if (size < 16 || view.getUint16(payload, true) !== 1 || view.getUint16(payload + 2, true) !== 1 ||
          view.getUint16(payload + 14, true) !== 16) throw new Error("Se requiere WAV PCM mono de 16 bits.");
      rate = view.getUint32(payload + 4, true);
    }
    if (name === "data" && rate && size >= 2) {
      const data = new Float32Array(Math.floor(size / 2));
      for (let index = 0; index < data.length; index += 1) data[index] = view.getInt16(payload + 2 * index, true) / 32768;
      return { rate, data };
    }
    offset = payload + size + (size % 2);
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

const majorSteps = new Set([0, 2, 4, 5, 7, 9, 11]);
const pitchClass = midi => ((midi % 12) + 12) % 12;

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
  for (let walked = 0; walked < steps;) {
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
    const voice = library.voices.find(item => item.id === project.voice && item.gender === project.mode) ??
      library.voices.find(item => item.gender === project.mode);
    return [{ part: "lead", voices: [voice], midi: note.midi, pan: 0 }];
  }
  const melody = note.midi;
  const lowerThird = belowInScale(melody, 2, key);
  const lowerFifth = belowInScale(melody, 4, key);
  const voiced = [melody, lowerThird, lowerFifth, lowerFifth - 12];
  const panning = [-.62, .37, -.26, .64];
  const included = note.part !== "lead" ? [note.part] : project.harmony === "written" ? ["s"] : PARTS;
  return included.map(part => {
    const index = PARTS.indexOf(part);
    const voices = library.voices.filter(item => item.part === part);
    const writePitch = note.part !== "lead" || project.harmony !== "satb";
    return { part, voices, midi: writePitch ? melody : voiced[index], pan: panning[index] };
  });
}

function createPlan(project, library, diction) {
  const byLane = new Map();
  const random = randomSequence(project.seed);
  const beatSeconds = 60 / project.tempo;
  const choir = project.mode === "choir";
  const control = project.controls;
  const key = inferKey(project.notes);
  const sorted = [...project.notes].sort((a, b) => a.beat - b.beat || b.midi - a.midi);
  const lyricContext = diction ? pronunciationKey(sorted.map(note => note.lyric)) : "";
  const explicitHarmony = sorted.some(note => note.part !== "lead");
  for (const note of sorted) {
    const parts = voiceParts(note, project, library, key);
    const sectionScale = choir && (parts.length > 1 || explicitHarmony) ? .56 : 1;
    for (const part of parts) {
      const count = choir ? control.choristers : 1;
      for (let layer = 0; layer < count; layer += 1) {
        const voice = part.voices[layer % part.voices.length];
        const midi = choir && (note.part === "lead" && project.harmony !== "written") ?
          nearestOctave(part.midi, voice) : part.midi;
        const jitter = (random() - .5) * control.timing / 1000;
        const ensembleDelay = choir ? (random() - .37) * control.choirTiming / 1000 : 0;
        const lane = part.part + "-" + layer;
        const gain = sectionScale * (choir ? .93 / Math.sqrt(count) : 1) * (.30 + note.velocity ** 1.38 * .76);
        const time = Math.max(.16, .17 + note.beat * beatSeconds + jitter + ensembleDelay);
        const event = {
          id: note.id, lane, voice, midi, time, musicalStart: note.beat * beatSeconds,
          span: note.length * beatSeconds, writtenSpan: note.length * beatSeconds,
          solo: !choir,
          hasLyric: Boolean(note.lyric.trim()),
          pronunciation: diction?.get(voice, note.lyricKey || note.lyric, lyricContext),
          vowel: project.vowel === "auto" ? note.vowel : project.vowel,
          technique: note.technique === "auto" ? project.technique : note.technique,
          pan: choir ? clamp((part.pan + (random() - .5) * .45) * control.width / 70, -.94, .94) : 0,
          spread: choir ? (random() - .5) * 2 * control.choirDetune : 0,
          seed: Math.floor(random() * 4294967295),
          gain,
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
      const isNext = value => value >= -.25 && value < .08;
      event.linked = control.legato > 0 && isNext(interval);
      event.continues = control.legato > 0 && isNext(after);
      event.endsAtSyllable = Boolean(next?.pronunciation) && isNext(after);
      event.lastMidi = event.linked ? previous.midi : event.midi;
      event.breath = interval > .27;
      if (event.endsAtSyllable) {
        event.span = Math.min(event.span, Math.max(.030, next.time - event.time));
      } else if (event.continues && next) {
        const overlap = .008 + .055 * control.legato / 100;
        event.span = Math.max(.068, Math.min(event.span, next.time - event.time + overlap));
      }
      events.push(event);
    }
  }
  return events.sort((a, b) => a.time - b.time);
}

function bestFit(candidates, event) {
  if (!candidates.length) return undefined;
  const scored = candidates.map(sample => ({
    sample,
    score: Math.abs(sample.midi - event.midi) + (sample.confidence < .35 ? 2 : 0) -
      (event.span > 1.1 ? Math.min(1.6, sample.frames / 34000) : 0),
  })).sort((a, b) => a.score - b.score);
  const matches = scored.filter(item => item.score - scored[0].score < .40).slice(0, 3);
  return matches[event.seed % matches.length].sample;
}

function canLinkMelisma(first, second) {
  if (second.pronunciation || first.midi === second.midi || first.technique !== second.technique ||
      first.vowel !== second.vowel) return false;
  const shortest = Math.min(first.writtenSpan, second.writtenSpan);
  const tolerance = Math.min(.030, shortest * .26);
  const gap = second.musicalStart - (first.musicalStart + first.writtenSpan);
  return shortest <= .26 && Math.abs(gap) <= tolerance;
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
    if (!syllable || syllable.recording !== recording ||
        (preceding && (syllable.index !== preceding.unit.index + 1 || Math.abs(gap(notes.at(-1), onset)) > .10))) break;
    const performance = onset.solo && syllable.performance?.voice === onset.voice.id ? syllable.performance : null;
    const segment = { unit: syllable, time: onset.musicalStart, performance };
    syllables.push(segment);
    notes.push(onset);
    index += 1;
    while (index < lane.length) {
      const last = notes.at(-1);
      const next = lane[index];
      if (next.hasLyric || next.vowel !== onset.vowel || next.musicalStart <= last.musicalStart ||
          Math.abs(gap(last, next)) > .08) break;
      notes.push(next);
      index += 1;
    }
    const release = notes.at(-1);
    segment.release = release.musicalStart + release.writtenSpan;
  }
  const last = notes.at(-1);
  const written = last.musicalStart + last.writtenSpan - entry.musicalStart;
  const available = lane[index] ? lane[index].time - entry.time : Infinity;
  const span = Math.max(.020, Math.min(written, available));
  return { event: { ...entry, span, continues: false, breath: false }, syllables, notes, next: index };
}

function prepareJobs(events, control, getSamples) {
  const byLane = new Map();
  for (const event of events) {
    if (!byLane.has(event.lane)) byLane.set(event.lane, []);
    byLane.get(event.lane).push(event);
  }
  const jobs = [];
  for (const lane of byLane.values()) {
    lane.sort((a, b) => a.musicalStart - b.musicalStart);
    for (let first = 0; first < lane.length;) {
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
        const pitches = sequence.map(note => note.midi);
        const span = last.musicalStart - event.musicalStart + last.writtenSpan;
        const sustained = getSamples(event).filter(sample =>
          !sample.texture && sample.confidence >= .58 && sample.periods?.length > 64);
        const anchor = (Math.min(...pitches) + Math.max(...pitches)) / 2;
        const sample = bestFit(sustained, { ...event, midi: anchor, span });
        if (sample) {
          // The lane keeps its entrance timing. The interior follows one timing and pitch trajectory.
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

export class VoiceEngine {
  constructor({ bankURL = ROOT_BANK, fetcher = globalThis.fetch.bind(globalThis) } = {}) {
    this.bankURL = new URL(bankURL, ROOT_BANK);
    this.fetcher = fetcher;
    this.audioCache = new Map();
    this.sampleIndex = new Map();
    this.ready = null;
    this.pronunciation = null;
    this.english = null;
  }

  load() {
    this.ready ??= this.fetcher(this.bankURL).then(async response => {
      if (!response.ok) throw new Error("No se pudo abrir el banco local de voces.");
      const bank = await response.json();
      if (bank.version !== 1 || bank.voices.length < 2 || !bank.samples.length ||
          PARTS.some(part => !bank.voices.some(voice => voice.part === part))) {
        throw new Error("El banco de voces es incompatible o está incompleto.");
      }
      for (const sample of bank.samples) {
        const key = [sample.voice, sample.tech, sample.vowel].join("/");
        if (!this.sampleIndex.has(key)) this.sampleIndex.set(key, []);
        this.sampleIndex.get(key).push(sample);
      }
      return bank;
    }).catch(error => {
      this.ready = null;
      this.sampleIndex.clear();
      throw error;
    });
    return this.ready;
  }

  samplesFor(event, bank) {
    const find = (voice, tech, vowel) => this.sampleIndex.get([voice, tech, vowel].join("/")) ?? [];
    let matching = find(event.voice.id, event.technique, event.vowel);
    if (matching.length) return matching;
    matching = bank.voices.filter(other => other.part === event.voice.part)
      .flatMap(other => find(other.id, event.technique, event.vowel));
    if (matching.length) return matching;
    return find(event.voice.id, "straight", event.vowel);
  }

  loadPronunciation() {
    this.pronunciation ??= this.fetcher(new URL("pronunciacion-es.json", this.bankURL)).then(async response => {
      if (response.status === 404) return null;
      if (!response.ok) throw new Error("No se pudo abrir el banco de pronunciación.");
      return readPronunciation(await response.json());
    }).catch(error => {
      this.pronunciation = null;
      throw error;
    });
    return this.pronunciation;
  }

  async dictionFor(project) {
    if (!project.notes.some(note => note.lyric.trim())) return null;
    if (project.language !== "en") return this.loadPronunciation();
    this.english ??= new EnglishDiction(this.fetcher, this.bankURL);
    await this.english.prepare(project);
    return this.english;
  }

  audio(sample) {
    const key = sample.path;
    if (!this.audioCache.has(key)) {
      const pending = this.fetcher(new URL(key, this.bankURL)).then(async response => {
        if (!response.ok) throw new Error("Falta una toma del banco: " + key);
        const buffer = readPcm(await response.arrayBuffer());
        if (buffer.data.length !== sample.frames) throw new Error("La toma vocal y su índice no coinciden.");
        return { ...buffer, marks: marksFor(sample) };
      }).catch(error => {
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
    const diction = await this.dictionFor(project);
    const events = createPlan(project, bank, diction);
    const event = events.find(item => item.id === noteId) ?? events[0];
    if (!event) throw new Error("Añade una nota para escuchar una toma.");
    if (event.pronunciation) {
      const { recording, start, end } = event.pronunciation.articulation ?? event.pronunciation;
      const audio = recording.data.slice(start, end);
      return { channels: [audio], sampleRate: recording.rate, duration: audio.length / recording.rate,
        nativeMidi: 69 + 12 * Math.log2(recording.root / 440), label: project.language === "en" ? "English diction" : "Dicción española", credit: project.language === "en" ? ENGLISH_CREDIT : SPANISH_CREDIT };
    }
    const sample = bestFit(this.samplesFor(event, bank), event);
    if (!sample) throw new Error("El banco no contiene una toma para esa vocal.");
    const clip = await this.audio(sample);
    return { channels: [new Float32Array(clip.data)], sampleRate: clip.rate, duration: clip.data.length / clip.rate,
      nativeMidi: sample.midi, label: bank.voices.find(item => item.id === sample.voice)?.name, credit: bank.credit };
  }

  async render(input, { sampleRate = 44100, dryRoom = false, onProgress, signal } = {}) {
    const project = sanitizeProject(input);
    if (!project.notes.length) throw new Error("Añade una nota a la frase.");
    if (project.language === "en" && project.mode !== "choir" && project.notes.some(n => n.lyric.trim())) {
      this.neural ??= new NeuralSinger({fetcher:this.fetcher,bankURL:this.bankURL});
      return this.neural.render(project,{sampleRate,dryRoom,signal,onProgress});
    }
    const bank = await this.load();
    const diction = await this.dictionFor(project);
    signal?.throwIfAborted();
    const rate = Number.isFinite(sampleRate) ? Math.round(clamp(sampleRate, 22050, 48000)) : 44100;
    const control = { ...project.controls };
    if (dryRoom) control.roomMix = 0;
    const seen = new Set();
    const warnings = new Set();
    if (project.language === "en" && this.english) {
      const approximate = [...new Set(project.notes.map(n => n.lyricWord).filter(w => this.english.approximations.has(w)))];
      if (approximate.length) warnings.add("Phonetic English approximation: " + approximate.join(", "));
    }
    let hasVocalSet = false;
    let hasDiction = false;
    let hasSungContours = false;
    const events = createPlan(project, bank, diction);
    const prepared = prepareJobs(events, control, event => this.samplesFor(event, bank));
    const performanceEnd = Math.max(...prepared.map(({ event }) => event.time + event.span)) + control.release / 1000;
    const duration = performanceEnd + (control.roomMix > 0 ? control.roomSize * .82 + control.preDelay / 1000 : .04);
    const frames = Math.ceil(duration * rate) + 4;
    const channels = [new Float32Array(frames), new Float32Array(frames)];

    onProgress?.(0.04);
    for (let offset = 0; offset < prepared.length; offset += 8) {
      signal?.throwIfAborted();
      const batch = prepared.slice(offset, offset + 8);
      const buffers = await Promise.all(batch.map(async item => item.sample ? this.audio(item.sample) : null));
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
        if (!sample.texture && (sequence ?? [event]).some(note => Math.abs(sample.midi - note.midi) > 8)) {
          warnings.add("Hay notas alejadas del registro grabado.");
        }
        hasVocalSet = true;
        seen.add(sample.source);
        addVoice(channels, voiceWave(buffers[index], sample, event, control, rate, sequence), event, control, rate);
      }
      onProgress?.(.08 + .78 * Math.min(1, (offset + 8) / prepared.length));
      await new Promise(resolve => setTimeout(resolve, 0));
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
        (project.language === "en" ? "English utterances: Kokoro-82M, hexgrad, Apache 2.0: " + ENGLISH_CREDIT.source : "Spanish utterances: Kokoro-82M, hexgrad, Apache 2.0: " + SPANISH_CREDIT.source),
      ].filter(Boolean).join(" "),
    } : hasDiction ? (project.language === "en" ? ENGLISH_CREDIT : SPANISH_CREDIT) : bank.credit;
    return { channels, sampleRate: rate, duration: frames / rate, performanceEnd, stats, warnings: [...warnings],
      voices: [...new Set(events.map(event => event.voice.id))], sources: [...seen], credit };
  }

  renderNote(note, patch = {}, settings = {}) {
    return this.render({ ...patch, notes: [{ length: 1, velocity: .8, vowel: "a", ...note, beat: 0 }] }, settings);
  }
}

function putWord(view, offset, value) {
  for (let index = 0; index < value.length; index += 1) view.setUint8(offset + index, value.charCodeAt(index));
}

export function encodeWav(render, title = "Voz Viva") {
  const { channels, sampleRate, credit } = render;
  const frames = channels[0].length;
  const encoder = new TextEncoder();
  const description = credit ? [
    credit.title, credit.creators, credit.source, credit.license, credit.licenseUrl, credit.modifications,
  ].join(" / ") : "Voz Viva";
  const entries = [["INAM", encoder.encode(title.slice(0, 80) + "\0")], ["ICMT", encoder.encode(description + "\0")]];
  const infoSize = entries.reduce((sum, [, value]) => sum + 8 + value.length + (value.length % 2), 4);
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
    offset += 8 + value.length + (value.length % 2);
  }
  return out;
}
