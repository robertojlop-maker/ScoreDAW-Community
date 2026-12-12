import { clamp, midiToHz, sanitizeProject } from "./project.mjs";

const TAU = Math.PI * 2;
const db = value => 10 ** (value / 20);
export const blend = (fraction, a, b) => a + fraction * (b - a);
function smooth(value) {
  const x = clamp(value, 0, 1);
  return x * x * (3 - 2 * x);
}

export function randomSequence(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function sourceTime(time, total, length) {
  const intro = Math.min(.075, total * .18, length * .22);
  const outro = Math.min(.090, total * .24, length * .25);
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
  for (let index = Math.max(0, Math.ceil(center - radius));
    index < Math.min(target.length, Math.floor(center + radius) + 1); index += 1) {
    const difference = index - center;
    const window = .5 + .5 * Math.cos(Math.PI * difference / radius);
    target[index] += readSample(grain, sourceCenter + difference * scale) * window;
    weights[index] += window;
  }
}

function pitchMotion(time, span, control, event, phase = 0) {
  const bendLength = Math.min(span * .45, (event.linked ? control.portamento : 90) / 1000);
  const bend = event.linked ? clamp(100 * (event.lastMidi - event.midi), -700, 700) : -control.scoop;
  const entry = bendLength > 0 ? bend * (1 - smooth(time / bendLength)) : 0;
  const release = event.continues ? 0 : -control.fall * smooth((time - span * .69) / Math.max(.07, span * .37));
  const rise = smooth((time - control.vibratoDelay / 1000) / .23);
  const nativeVibrato = ["vibrato", "trill"].includes(event.technique) ? .35 : 1;
  const tremble = Math.sin(TAU * control.vibratoRate * time + phase + .25 * Math.sin(TAU * 1.13 * time));
  const drift = Math.sin(TAU * .86 * time + phase * .73) * control.drift;
  return entry + release + rise * tremble * control.vibrato * nativeVibrato + drift + event.spread;
}

export function previewContour(settings, length = 1.7, count = 190) {
  const project = sanitizeProject(settings);
  const event = { technique: project.technique, linked: false, continues: false, spread: 0 };
  return Array.from({ length: count }, (_, index) =>
    pitchMotion(length * index / Math.max(1, count - 1), length, project.controls, event));
}

function trajectory(sequence, control, valueOf, vocalGlide = false, recordedPerformance = false) {
  const start = sequence[0].musicalStart;
  const width = vocalGlide ? .29 : .24;
  const duration = recordedPerformance ? Math.min(.006 + control.portamento * .00052, .074) :
    vocalGlide ? Math.min(.006 + control.portamento * .00029, .043) : Math.min(.005 + control.portamento * .00008, .019);
  const points = sequence.map((note, index) => ({
    time: note.musicalStart - start,
    value: valueOf(note),
    change: index === 0 ? 0 : Math.min(note.writtenSpan * width, sequence[index - 1].writtenSpan * width, duration),
  }));
  let cursor = 0;
  return time => {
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
  const phase = (event.seed % 139) / 139 * TAU;
  let cursor = 0;

  for (let center = 0; center < frames;) {
    const t = center / rate;
    const reading = sourceTime(t, total, nativeDuration) * sourceRate;
    while (cursor < marks.length - 1 && (marks[cursor] + marks[cursor + 1]) * .5 < reading) cursor += 1;
    const low = Math.max(0, cursor - 3);
    const high = Math.min(marks.length - 1, cursor + 3);
    const nativePeriod = (marks[high] - marks[low]) / (high - low);
    const wanted = clamp(1200 * Math.log2(sourceRate / nativePeriod / original), -340, 340);
    const cents = pitchMotion(t, event.span, settings, event, phase) + wanted * settings.naturalPitch / 100 +
      (pitchOffset ? pitchOffset(t) : 0);
    const period = rate / clamp(base * 2 ** (cents / 1200), 43, rate * .085);
    const radius = Math.max(nativePeriod / ratio * 1.06, period * .84);
    overlapGrain(output, weights, data, marks[cursor], center, radius, ratio * formant);
    center += period;
  }
  for (let index = 0; index < frames; index += 1) output[index] /= Math.max(.25, weights[index]);
  return output;
}

function grainSynthesis(clip, sample, event, output, rate, total, amount) {
  const target = amount === 1 ? output : new Float32Array(output.length);
  const weights = new Float32Array(output.length);
  const nativeDuration = (clip.data.length - 2) / clip.rate;
  const ratio = clip.rate / rate * clamp(2 ** ((event.midi - sample.midi) / 12), .54, 1.78);
  const random = randomSequence(event.seed + 19);
  const radius = rate * .026;
  for (let center = 0; center < output.length + radius; center += rate * .025) {
    const reading = sourceTime(Math.min(total, center / rate), total, nativeDuration) * clip.rate;
    const drift = (random() - .5) * clip.rate * .008;
    overlapGrain(target, weights, clip.data, reading + drift, center, radius, ratio);
  }
  for (let index = 0; index < output.length; index += 1) {
    const value = target[index] / Math.max(.25, weights[index]);
    output[index] = amount === 1 ? value : blend(amount, output[index], value);
  }
}

function phraseReading(time, duration, unit, smoothJoins) {
  const edge = unit.articulation ?? unit;
  const { rate } = edge.recording;
  const lead = Math.min((edge.vowel - edge.start) / rate, duration * .38, unit.openRelease ? .075 : .14);
  // An open syllable ends on its vowel. The source beyond the nucleus
  // can contain the next word's consonant or the carrier's closing breath.
  const tail = unit.openRelease ? 0 : Math.min((unit.end - unit.tail) / rate, duration * .27, .10);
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
    const transition = Math.min(unit.openRelease ? .010 : .020, (duration - lead - tail) * .24);
    if (lead > .006 && inside < transition) {
      reading.join = { recording: edge.recording, position: Math.min(edge.tail ?? edge.end, edge.vowel + inside * rate),
        amount: 1 - smooth(inside / transition) };
    } else if (tail > .006 && remaining < transition) {
      reading.join = { recording: unit.recording, position: Math.max(unit.vowel, unit.tail - remaining * rate),
        amount: 1 - smooth(remaining / transition) };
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
  const phase = spacing > expectedPeriod * .60 && spacing < expectedPeriod * 1.52 ?
    smooth((position - left) / spacing) : position - left < right - position ? 0 : 1;
  for (let index = Math.max(0, Math.ceil(center - radius));
    index < Math.min(output.length, Math.floor(center + radius) + 1); index += 1) {
    const relative = index - center;
    const window = amount * (.5 + .5 * Math.cos(Math.PI * relative / radius));
    const read = relative * scale;
    output[index] += blend(phase, readSample(data, left + read), readSample(data, right + read)) * window;
    weights[index] += window;
    voiced[index] += window;
  }
}

function pitchAtReading(reading) {
  const { pitch, pitchStep, root, rate } = reading.recording;
  const frame = Math.round(reading.position / rate / pitchStep);
  return pitch[frame] || (pitch[frame - 1] && pitch[frame + 1] ?
    (pitch[frame - 1] + pitch[frame + 1]) * .5 : reading.held ? root : 0);
}

function contourAt(points, time, syllable) {
  const progress = clamp((time - syllable.starts) / Math.max(.001, syllable.gate - syllable.starts), 0, 1);
  const position = progress * (points.length - 1);
  const left = Math.floor(position);
  return blend(position - left, points[left], points[Math.min(left + 1, points.length - 1)]);
}

export function singPhrase(syllables, events, event, control, rate) {
  const origin = event.musicalStart;
  const timeline = syllables.map(({ unit, time, release, performance }, index) => {
    const ends = Math.min(event.span, index + 1 < syllables.length ? syllables[index + 1].time - origin : event.span);
    return { unit, starts: time - origin, ends, performance, gate: unit.openRelease ? Math.min(ends, release - origin) : ends };
  });
  const count = Math.max(1, Math.floor(event.span * rate));
  const output = new Float32Array(count);
  const weights = new Float32Array(count);
  const voiced = event.solo ? new Float32Array(count) : null;
  const offset = trajectory(events, control, note => (note.midi - event.midi) * 100,
    event.solo, timeline.some(({ performance }) => performance));
  const gainAt = trajectory(events, control, note => note.gain);
  const base = midiToHz(event.midi);
  const formant = 2 ** ((control.formant + (event.voice.part === "a" ? -.55 : 0)) / 12);
  const phase = (event.seed % 139) / 139 * TAU;
  const expression = event.solo ? { ...control, vibrato: 0 } : control;
  let cursor = 0;
  let movingNote = 0;

  // Both paths read the same utterance and share a single overlap-add signal.
  // Periodic frames follow the melody. Unvoiced frames retain their consonant texture.
  for (let center = 0; center < count;) {
    const time = center / rate;
    while (cursor + 1 < timeline.length && timeline[cursor].ends <= time) cursor += 1;
    const syllable = timeline[cursor];
    const { unit, starts, ends, gate, performance } = syllable;
    if (time >= gate) {
      center = Math.max(center + 1, Math.ceil(ends * rate));
      continue;
    }
    const reading = phraseReading(time - starts, Math.max(.001, gate - starts), unit, event.solo);
    const { data, marks, root, rate: sourceRate } = reading.recording;
    const ratio = sourceRate / rate;
    const frequency = pitchAtReading(reading);
    if (frequency > 0) {
      while (movingNote + 1 < events.length && events[movingNote + 1].musicalStart - origin <= time) movingNote += 1;
      const noteAge = time - (events[movingNote].musicalStart - origin);
      const onset = event.solo ? smooth((noteAge - control.vibratoDelay / 1000) / .19) : 0;
      const vibrato = onset * control.vibrato *
        Math.sin(TAU * control.vibratoRate * time + phase + .32 * Math.sin(TAU * .82 * time));
      const vocalMotion = clamp(1200 * Math.log2(frequency / root), -95, 95);
      const nativePitch = vocalMotion * control.naturalPitch / 175;
      const voicedPitch = performance ? blend(smooth((time - starts) / .040), nativePitch,
        .28 * nativePitch + contourAt(performance.pitchCents, time, syllable) * control.naturalPitch / 100) : nativePitch;
      const cents = offset(time) + pitchMotion(time, event.span, expression, event, phase) + vibrato + voicedPitch;
      const period = rate / clamp(base * 2 ** (cents / 1200), 45, rate * .08);
      const radius = Math.max(rate / frequency * 1.05, period * .92);
      if (voiced) {
        // The splice shares the current output pulse, so the two source positions
        // cannot compete at separate pitches.
        const join = reading.join;
        const joinFrequency = join ? pitchAtReading(join) : 0;
        const joinAmount = joinFrequency > 0 ? join.amount : 0;
        interpolatePulse(output, weights, voiced, data, marks, reading.position, center, radius,
          ratio * formant, sourceRate / frequency, 1 - joinAmount);
        if (joinAmount > 0) {
          const source = join.recording;
          interpolatePulse(output, weights, voiced, source.data, source.marks, join.position,
            center, radius, source.rate / rate * formant, source.rate / joinFrequency, joinAmount);
        }
      } else {
        overlapGrain(output, weights, data, closestMark(marks, reading.position), center, radius, ratio * formant);
      }
      center += period;
    } else {
      overlapGrain(output, weights, data, reading.position, center, rate * .011, ratio);
      center += rate * .009;
    }
  }
  const attack = clamp(control.attack / 3200, .004, .021);
  const release = clamp(control.release / 4300, .006, .033);
  const cutoff = 1 - Math.exp(-TAU * 6300 / rate);
  let filtered = 0;
  let voicing = 0;
  let articulation = 0;
  for (let index = 0; index < count; index += 1) {
    const time = index / rate;
    while (articulation + 1 < timeline.length && time >= timeline[articulation].ends) articulation += 1;
    const syllable = timeline[articulation];
    const openFade = syllable.unit.openRelease ? smooth((syllable.gate - time) / .011) : 1;
    const envelope = smooth(time / attack) * smooth((event.span - time) / release) * openFade;
    if (voiced) {
      const weight = Math.max(.24, weights[index]);
      const sample = output[index] / weight;
      filtered += cutoff * (sample - filtered);
      voicing += .023 * (clamp(voiced[index] / weight, 0, 1) - voicing);
      const position = time / event.span;
      const arch = .14 * Math.sin(Math.PI * position) - .17 * smooth((position - .73) / .27);
      const dynamics = 1 + control.dynamics / 100 * arch;
      const sungGain = syllable.performance ? blend(control.dynamics / 100 * smooth((time - syllable.starts) / .035),
        1, contourAt(syllable.performance.gain, time, syllable)) : 1;
      output[index] = blend(voicing * .54, sample, filtered) * envelope * gainAt(time) * dynamics * sungGain;
    } else {
      output[index] = output[index] * envelope * gainAt(time) / Math.max(.24, weights[index]);
    }
  }
  return output;
}

export function voiceWave(clip, sample, event, control, rate, sequence) {
  const attack = Math.min(event.span * .44, (event.linked ? blend(control.legato / 100, control.attack, 9) : control.attack) / 1000);
  const release = (event.endsAtSyllable ? Math.min(control.release, 22) :
    event.continues ? blend(control.legato / 100, control.release, 41) : control.release) / 1000;
  const total = event.span + release;
  const frames = Math.ceil(total * rate);
  const pitched = clip.marks.length > 16 && sample.confidence >= .30;
  const pitchOffset = sequence && trajectory(sequence, control, note => (note.midi - event.midi) * 100);
  const gainAt = sequence && trajectory(sequence, control, note => note.gain);
  const output = pitched ? pulseSynthesis(clip, sample, event, control, frames, rate, total, pitchOffset) : new Float32Array(frames);
  if (!pitched || sample.texture) grainSynthesis(clip, sample, event, output, rate, total, pitched ? .28 : 1);

  const random = randomSequence(event.seed ^ 0x22551f40);
  const nativeDuration = (clip.data.length - 2) / clip.rate;
  const life = control.dynamics / 100;
  let noiseA = 0;
  let noiseB = 0;
  for (let index = 0; index < frames; index += 1) {
    const time = index / rate;
    const shape = smooth(time / Math.max(.005, attack)) * (1 - smooth((time - event.span) / release));
    const arch = .89 + .17 * Math.sin(Math.PI * clamp(time / event.span, 0, 1));
    const fluctuation = .025 * Math.sin(time * TAU * 3.7 + (event.seed % 29));
    const colored = random() * 2 - 1;
    noiseA += .42 * (colored - noiseA);
    noiseB += .064 * (colored - noiseB);
    const air = (noiseA - noiseB) * control.air * .00043;
    const naturalEdge = !event.linked ? .30 * (1 - smooth(time / .038)) : 0;
    const tap = naturalEdge * readSample(clip.data, sourceTime(time, total, nativeDuration) * clip.rate);
    output[index] = ((1 - naturalEdge) * output[index] + tap + air) * shape *
      (1 + life * (arch + fluctuation - 1)) * (gainAt ? gainAt(time) : event.gain);
  }
  return output;
}

export function addVoice(channels, wave, event, control, rate) {
  const start = Math.round(event.time * rate);
  const left = Math.cos((event.pan + 1) * Math.PI / 4);
  const right = Math.sin((event.pan + 1) * Math.PI / 4);
  for (let index = 0; index < wave.length; index += 1) {
    channels[0][start + index] += wave[index] * left;
    channels[1][start + index] += wave[index] * right;
  }
  if (!event.breath || control.breath === 0) return;
  const seconds = .135 + (event.seed % 60) / 1000;
  const frames = Math.round(seconds * rate);
  const random = randomSequence(event.seed ^ 0x839c308e);
  let low = 0;
  let mid = 0;
  for (let index = 0; index < frames; index += 1) {
    const position = start + index - frames - Math.round(.012 * rate);
    if (position < 0) continue;
    const raw = random() * 2 - 1;
    low += .04 * (raw - low);
    mid += .26 * (raw - mid);
    const envelope = Math.sin(Math.PI * index / frames) ** 1.7;
    const breath = (mid - low) * envelope * control.breath * .0016 * event.gain;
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
  const delays = side === 0 ? [.0277, .0329, .0383, .0449] : [.0293, .0347, .0409, .0473];
  const combs = delays.map(seconds => ({
    data: new Float32Array(Math.ceil(seconds * rate)),
    feedback: Math.pow(.001, seconds / settings.roomSize),
    position: 0, low: 0,
  }));
  const predelay = Math.round(rate * settings.preDelay / 1000);
  const reflections = (side === 0 ? [.0071, .0117, .0185] : [.0093, .0147, .0221]).map(t => Math.ceil(t * rate));
  const response = new Float32Array(input.length);
  for (let index = predelay; index < input.length; index += 1) {
    const delayed = index - predelay;
    const sample = .65 * input[delayed] + .35 * other[delayed];
    let wet = 0;
    for (const comb of combs) {
      const echo = comb.data[comb.position];
      comb.low += .24 * (echo - comb.low);
      comb.data[comb.position] = sample + comb.low * comb.feedback;
      comb.position = (comb.position + 1) % comb.data.length;
      wet += echo;
    }
    const early = .19 * (input[delayed - reflections[0]] ?? 0) +
      .14 * (other[delayed - reflections[1]] ?? 0) + .09 * (input[delayed - reflections[2]] ?? 0);
    response[index] = early + .17 * wet;
  }
  for (const seconds of [.0049, .0083]) {
    const state = new Float32Array(Math.ceil(seconds * rate));
    let cursor = 0;
    for (let index = 0; index < response.length; index += 1) {
      const delayed = state[cursor];
      const inputSample = response[index];
      response[index] = delayed - .53 * inputSample;
      state[cursor] = inputSample + .53 * delayed;
      cursor = (cursor + 1) % state.length;
    }
  }
  return response;
}

export function finish(channels, settings, rate) {
  for (const channel of channels) color(channel, settings, rate);
  if (settings.roomMix > 0) {
    const wet = [lateReverb(channels[0], channels[1], settings, rate, 0),
      lateReverb(channels[1], channels[0], settings, rate, 1)];
    const amount = settings.roomMix * .011;
    for (let side = 0; side < channels.length; side += 1) {
      const channel = channels[side];
      for (let index = 0; index < channel.length; index += 1) {
        channel[index] = channel[index] * (1 - .17 * amount) + wet[side][index] * amount;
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
  const gain = Math.min(db(settings.volume), .97 / Math.max(.01, peak));
  for (const channel of channels) {
    for (let index = 0; index < channel.length; index += 1) channel[index] *= gain;
  }
  return { peak: peak * gain, rms: gain * Math.sqrt(energy / (channels.length * channels[0].length)) };
}
