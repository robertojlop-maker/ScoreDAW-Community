(function (SDAW) {
  'use strict';
  const MI = SDAW.midiImport = {};

  MI.parse = function (buffer) {
    const bytes = new Uint8Array(buffer);
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let position = 0, end = bytes.length;
    const need = n => { if (position + n > end) throw new Error('The MIDI file is incomplete.'); };
    const byte = () => { need(1); return bytes[position++]; };
    const word = () => { need(2); const n = view.getUint16(position); position += 2; return n; };
    const long = () => { need(4); const n = view.getUint32(position); position += 4; return n; };
    const tag = () => String.fromCharCode(byte(), byte(), byte(), byte());
    const variable = () => {
      let value = 0;
      for (let i = 0; i < 4; i++) {
        const n = byte(); value = value * 128 + (n & 127);
        if (!(n & 128)) return value;
      }
      throw new Error('Invalid MIDI event length.');
    };
    if (tag() !== 'MThd') throw new Error('Choose a Standard MIDI File (.mid or .midi).');
    const header = long();
    if (header < 6) throw new Error('Invalid MIDI header.');
    need(header);
    const headerEnd = position + header;
    const format = word(), count = word(), division = word();
    if (format > 1) throw new Error('This MIDI file contains independent songs (format 2). Export it as format 0 or 1.');
    if (!count || !division || (format === 0 && count !== 1)) throw new Error('Invalid MIDI timing or track count.');
    let scale;
    if (division & 0x8000) {
      const fps = 256 - (division >> 8), ticks = division & 255;
      if (![24, 25, 29, 30].includes(fps) || !ticks) throw new Error('Invalid SMPTE timing.');
      scale = { secondsPerTick: 1 / ((fps === 29 ? 29.97 : fps) * ticks) };
    } else scale = { ticksPerBeat: division };
    position = headerEnd;
    const tracks = [];
    let tempo = null, meter = null;
    for (let trackIndex = 0; trackIndex < count; trackIndex++) {
      end = bytes.length;
      if (tag() !== 'MTrk') throw new Error('A MIDI track is missing.');
      const size = long(); need(size); end = position + size;
      let tick = 0, running = 0, name = '';
      const programs = new Array(16).fill(0), sustain = new Array(16).fill(false);
      // 0.1.66 · pitch-bend range per channel (RPN 0, set with controllers 101/100 then 6): ±2 semitones
      // unless the file sets another range (ScoreDAW writes a wider range for bends above 1 tone).
      const rpn = new Array(16).fill(null), bendRange = new Array(16).fill(2);
      const down = new Map(), held = [];
      const notes = [], controllers = [];
      const finish = (note, at) => { note.duration = Math.max(1, at - note.start); notes.push(note); };
      const release = (channel, at) => {
        for (let i = held.length - 1; i >= 0; i--) if (held[i].channel === channel) finish(held.splice(i, 1)[0], at);
      };
      while (position < end) {
        tick += variable();
        let status = byte();
        if (status < 128) {
          if (!running) throw new Error('Invalid MIDI running status.');
          position--; status = running;
        } else if (status < 240) running = status;
        if (status === 255) {
          const kind = byte(), length = variable(); need(length);
          const data = bytes.subarray(position, position + length);
          if (kind === 3) {
            try { name = new TextDecoder('utf-8',{fatal:true}).decode(data); }
            catch { name = new TextDecoder('windows-1252').decode(data); }
            name = name.replace(/\0/g,'').trim();
          }
          if (kind === 81 && length === 3 && tempo === null) tempo = 60000000 / (data[0] * 65536 + data[1] * 256 + data[2]);
          if (kind === 88 && length >= 2 && meter === null) meter = [data[0], 2 ** data[1]];
          position += length;
          if (kind === 47) break;
          continue;
        }
        if (status === 240 || status === 247) { const length = variable(); need(length); position += length; running = 0; continue; }
        if (status >= 240) throw new Error('Unsupported system event in MIDI file.');
        const command = status & 240, channel = status & 15;
        const a = byte(), b = command === 192 || command === 208 ? 0 : byte();
        if (a > 127 || b > 127) throw new Error('Invalid MIDI note or controller.');
        const key = channel + ':' + a;
        if (command === 176 && (a === 101 || a === 100)) { const r = rpn[channel] || [127, 127]; r[a === 101 ? 0 : 1] = b; rpn[channel] = r; }
        if (command === 176 && a === 6 && rpn[channel] && rpn[channel][0] === 0 && rpn[channel][1] === 0 && b > 0) bendRange[channel] = Math.min(24, b);
        if (command === 224 || (command === 176 && (a === 1 || a === 64))) controllers.push({ t: tick, channel, kind: command === 224 ? 'bend' : a === 1 ? 'mod' : 'sustain', v: command === 224 ? (b*128+a-8192)/8192*bendRange[channel] : b });
        if (command === 144 && b) {
          if (!down.has(key)) down.set(key, []);
          down.get(key).push({ pitch: a, velocity: b, start: tick, channel, program: programs[channel] });
        } else if (command === 128 || (command === 144 && !b)) {
          const note = down.get(key)?.shift();
          if (note) { note.keyDuration = Math.max(1, tick-note.start); if (sustain[channel]) held.push(note); else finish(note, tick); }
        } else if (command === 192) programs[channel] = a;
        else if (command === 176 && a === 64) { sustain[channel] = b >= 64; if (!sustain[channel]) release(channel, tick); }
        else if (command === 176 && (a === 120 || a === 123)) {
          down.forEach(queue => {
            for (let i = queue.length - 1; i >= 0; i--) if (queue[i].channel === channel) finish(queue.splice(i, 1)[0], tick);
          });
          release(channel, tick);
        }
      }
      down.forEach(queue => queue.forEach(note => finish(note, tick)));
      held.forEach(note => finish(note, tick));
      position = end;
      tracks.push({ name, controllers, notes: notes.sort((a, b) => a.start - b.start || a.pitch - b.pitch) });
    }
    if (!tracks.some(track => track.notes.length)) throw new Error('This MIDI file has no notes.');
    return { format, ...scale, tempo, meter, tracks };
  };

  function instrument(program) {
    const names = program < 8 ? 'Grand Piano' : program < 16 ? 'Electric Piano - Rhodes' :
      program < 24 ? 'Organ' : program < 32 ? 'Acoustic Guitar - Steel' :
      program < 40 ? 'Electric Bass - Finger' : program < 56 ? 'String Ensemble' :
      program < 64 ? 'Trumpet' : program < 72 ? 'Tenor Sax' : 'Saw Lead';
    return SDAW.findInstrument(names);
  }

  MI.importFile = async function (file, at, importingFromDialog, exchange) {
    const s = SDAW.store, song = s.song;
    const busy = () => SDAW.liveRecording?.session || (SDAW.liveRecording?.importing && !importingFromDialog);
    if (s.rendering || busy()) throw new Error('Finish recording or exporting before importing MIDI.');
    const parsed = exchange || MI.parse(await file.arrayBuffer());
    if (s.song !== song || s.rendering || busy()) throw new Error('The project changed while reading the file. Import it again.');
    const start = Math.max(0, at || 0);
    const factor = parsed.ticksPerBeat ? 4 / parsed.ticksPerBeat : parsed.secondsPerTick / SDAW.audio.tickDur();
    const groups = new Map();
    parsed.tracks.forEach((source, index) => source.notes.forEach(note => {
      const key = index + ':' + note.channel + ':' + note.program;
      if (!groups.has(key)) groups.set(key, { source, channel: note.channel, program: note.program, notes: [] });
      groups.get(key).notes.push(note);
    }));
    const adopt = exchange && !song.tracks.some(t=>t.clips.length) && Number.isFinite(parsed.tempo) && parsed.tempo>=20 && parsed.tempo<=400;
    const sig = adopt && parsed.meter && parsed.meter[0]>=1 && parsed.meter[0]<=16 && parsed.meter[0]*16/parsed.meter[1]>=2 && [2,4,8].includes(parsed.meter[1]) ? parsed.meter : null;
    const bar = sig ? sig[0]*16/sig[1] : SDAW.barTicks();
    const additions = [...groups.values()].map(group => {
      const drum = group.channel === 9;
      const track = SDAW.makeTrack(drum ? SDAW.findInstrument('Studio Kit') : instrument(group.program),
        (group.source.name || file.name.replace(/\.midi?$/i, '')) + (exchange && !group.source.notes.some(n=>n.channel!==group.channel) ? '' : ' · Ch ' + (group.channel + 1)));
      if (!drum) { track.midiExpr = { bend: [], mod: [], sustain: [] }; (group.source.controllers || []).filter(c=>c.channel===group.channel).forEach(c=>track.midiExpr[c.kind].push({t:start+c.t*factor,v:c.v})); }
      const last = group.notes.reduce((value, n) => Math.max(value, (n.start + n.duration) * factor), 0);
      const length = Math.max(bar, Math.ceil(last / bar) * bar);
      const pattern = SDAW.makePattern(drum ? 'drums' : 'notes', track.name, length, track.color);
      if (drum) {
        const mapping = { 35: 'kick', 36: 'kick', 37: 'snare', 38: 'snare', 40: 'snare', 39: 'clap', 42: 'hhc', 44: 'hhc', 46: 'hho',
          41: 'floor', 43: 'tom2', 45: 'tom2', 47: 'tom1', 48: 'tom1', 50: 'tom1', 49: 'crash', 52: 'crash', 55: 'crash', 57: 'crash', 51: 'ride', 53: 'bell', 59: 'ride' };
        group.notes.forEach(note => {
          const row = mapping[note.pitch] || 'perc', step = Math.min(length - 1, Math.round(note.start * factor));
          pattern.drum.rows[row][step] = Math.max(pattern.drum.rows[row][step], note.velocity / 127);
        });
      } else {
        pattern.notes = group.notes.map(note => ({ id: SDAW.uid('n'), pitch: note.pitch, vel: note.velocity,
          keyDur: Math.max(1 / 24, (note.keyDuration || note.duration) * factor),
          start: note.start * factor, dur: Math.max(1 / 24, note.duration * factor), tech: {} }));
        SDAW.fixStrings(pattern.notes, track.type);
      }
      return { track, pattern };
    });
    s.mutate('Import MIDI', () => {
      if(adopt) song.tempo=Math.round(parsed.tempo*1000)/1000;
      if(sig) song.timeSig=sig.slice();
      additions.forEach(({ track, pattern }) => {
      s.song.tracks.push(track); s.song.patterns.push(pattern);
      s.placePattern(track, pattern, start, pattern.length);
      if(exchange) song.bars=Math.max(song.bars,Math.ceil((start+pattern.length)/bar));
      });
    });
    const first = additions.find(x => x.track.type !== 'drums') || additions[0];
    s.selectClip(first.track.id, first.track.clips[0].id);
    s.setCursor(start);
    SDAW.app.showView(first.track.type === 'drums' ? 'pattern' : 'score');
    SDAW.toast('MIDI imported · ' + additions.length + ' track(s) · follows the song tempo');
    return additions;
  };
})(window.SDAW);
