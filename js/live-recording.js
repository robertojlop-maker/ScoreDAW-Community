(function (SDAW) {
  'use strict';
  const { el, $ } = SDAW;
  const LR = SDAW.liveRecording = { session: null, importing: false, midiAccess: null };
  let generation = 0;
  LR.busy = () => !!LR.session || LR.importing || !!SDAW.trackFreeze?.busy || !!SDAW.guidedExport?.busy;

  function checkTarget(t){
    if(t.type!=='audio'||t.frozen||!SDAW.store.song.tracks.includes(t))throw Error('Select an editable audio track.');
  }
  LR.addTrack=()=>{
    const s=SDAW.store;
    if(LR.busy()||s.rendering)return SDAW.toast('Finish recording or exporting first.');
    const t=audioTrack('Audio '+(1+s.song.tracks.filter(q=>q.type==='audio').length));
    s.mutate('Add audio track',()=>s.song.tracks.push(t));
    s.selectTrack(t.id);SDAW.app.showView('wave');
    requestAnimationFrame(()=>document.querySelector('.trk-head.sel')?.scrollIntoView({block:'nearest'}));
    return t;
  };
  function syncAudioButtons(node){
    for(const b of node.querySelectorAll('.audio-action')){
      const rec=b.classList.contains('audio-record'),live=LR.session,own=live?.options?.target?.id===b.dataset.target;
      b.disabled=!!(LR.importing||live&&(!rec||!own||live.state==='saving'));
      b.classList.toggle('is-recording',rec&&!!own);
      b.title=rec?(own?'Stop recording':'Record live on this track…'):'Import audio here · MP3, WAV… (next free space from playhead)';
      b.setAttribute('aria-label',b.title);b.dataset.help=b.title;
    }
  }
  LR.buttons=t=>{
    if(t.type!=='audio'||t.frozen)return [];
    const box=el('div');
    for(const rec of [true,false]){
      const b=el('button',{class:'ms-btn audio-action '+(rec?'audio-record':'audio-upload'),'data-target':t.id,
        onmousedown:e=>e.stopPropagation(),onclick:e=>{
          e.stopPropagation();
          if(rec&&LR.session?.options?.target===t)return LR.stop();
          SDAW.store.selectTrack(t.id);
          if(rec) LR.open(t);else LR.pickFile('audio',Math.floor(SDAW.audio.getTick()),t);
        }});
      if(!rec)b.innerHTML='<svg width="15" height="15" viewBox="0 0 20 20" stroke="currentColor" stroke-width="1.8" fill="none" aria-hidden="true"><path d="M3 12v5h14v-5M10 13V2m-5 5 5-5 5 5"/></svg>';
      box.append(b);
    }
    syncAudioButtons(box);return [...box.children];
  };

  function status(text, active) {
    syncAudioButtons(document);
    const node = $('#liveRecordingStatus');
    if (node) { node.textContent = text; node.hidden = !text; node.classList.toggle('recording', !!active); }
    const button = $('#btnLiveRecord');
    if (button) {
      button.textContent = LR.session ? '■ Stop Recording' : 'Live audio / MIDI · new tracks…';
      button.classList.toggle('on', !!LR.session);
      button.disabled = LR.session?.state === 'saving' || LR.importing;
    }
  }
  function audioTrack(name) {
    const track = SDAW.makeTrack({ name: 'Audio', type: 'audio', engine: 'audio', source: 'Audio input', params: {} }, name);
    track.color = '#36c9bf'; track.sendRev = 0;
    return track;
  }
  function messageError(err) { SDAW.toast(err.message || String(err)); }

  LR.importAudio = async function (file, start, guide = null, target = null) {
    if (LR.busy() || SDAW.store.rendering) throw new Error('Finish recording or exporting before importing audio.');
    const s = SDAW.store, song = s.song;
    LR.importing = true; status('Reading audio…');
    try {
      const id = await SDAW.samples.importFile(file, file.name);
      const buffer = SDAW.samples.buffers[id];
      if (!buffer?.duration) throw new Error('The audio file has no playable audio.');
      if (s.song !== song || s.rendering) throw new Error('The project changed. Import the file again.');
      if(target)checkTarget(target);
      const track = target || audioTrack(file.name.replace(/\.[^.]+$/, ''));
      let at = Math.max(0, start || 0), length = Math.max(1, Math.ceil(buffer.duration / SDAW.audio.tickDur()));
      const requested=at;
      if(target)for(const c of [...track.clips].sort((a,b)=>a.start-b.start))
        if(c.start<at+length&&at<c.start+c.len)at=c.start+c.len;
      let clip;
      if (guide && (!song.tracks.includes(guide) || !SDAW.vozViva.isTrack(guide) || SDAW.audio.playing))
        throw new Error('Stop playback and select the original vocal track again.');
      s.mutate(guide ? 'Return vocal from lab' : 'Import audio', () => {
        if (guide) {
          track.solo = !!guide.solo; guide.solo = false; guide.mute = true;
          track.pan = guide.pan; track.vol = guide.vol;
          for(const pedal of Object.values(track.fx||{}))if(pedal&&typeof pedal==='object')pedal.on=false;
          track.sendRev=0;track.sendDly=0;
        }
        if(!target)song.tracks.push(track);
        SDAW.registerSample(id);
        clip = s.placeAudio(track, id, at, length);
        song.bars = Math.max(song.bars, Math.ceil((at + length) / SDAW.barTicks(song)));
      });
      s.selectClip(track.id, clip.id);
      SDAW.arrange.render();
      SDAW.app.showView('wave');
      SDAW.toast('Audio added · ' + buffer.duration.toFixed(1) + ' s'+(at!==requested?' · Moved to free space at '+SDAW.barText(at):''));
      return { track, clip };
    } finally { LR.importing = false; status(''); }
  };

  LR.pickFile = function (kind, start, target=null) {
    if (LR.busy() || SDAW.store.rendering) return SDAW.toast('Finish the current recording or export first.');
    const input = el('input', { type: 'file', accept: kind === 'midi' ? '.mid,.midi,audio/midi' : '.mp3,.wav,.ogg,.flac,.m4a,.aif,.aiff,audio/*' });
    input.onchange = async () => {
      const file = input.files[0]; if (!file) return;
      try {
        if (kind === 'midi') {
          LR.importing = true; status('Reading MIDI…');
          try { await SDAW.midiImport.importFile(file, start, true); }
          finally { LR.importing = false; status(''); }
        }
        else await LR.importAudio(file, start, null, target);
      } catch (err) { messageError(err); }
    };
    input.click();
  };

  function click(at, accent, session) {
    const ctx = SDAW.audio.ctx, oscillator = ctx.createOscillator(), gain = ctx.createGain();
    oscillator.frequency.value = accent ? 1600 : 1000;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(CONFIG.audio.metronomeVolume || 0.15, at + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.07);
    oscillator.connect(gain); gain.connect(SDAW.audio.master);
    oscillator.start(at); oscillator.stop(at + 0.08);
    session.clicks.push(oscillator);
  }
  function lockTransport(session) {
    session.controls = ['inTempo', 'inMeter', 'btnLoop', 'btnPatMode', 'btnUndo', 'btnRedo', 'btnHome'].map(id => {
      const node = $('#' + id);
      if (!node) return null;
      const old = node.disabled; node.disabled = true;
      return { node, old };
    }).filter(Boolean);
  }
  function release(session) {
    clearInterval(session.timer);
    clearTimeout(session.endTimer);
    session.clicks.forEach(node => { try { node.stop(); } catch (err) { /* finished */ } });
    session.controls?.forEach(({ node, old }) => { node.disabled = old; });
    if (session.oldLoop) SDAW.audio.loop = session.oldLoop;
    if (LR.session === session) LR.session = null;
    SDAW.store.song.tracks.forEach(track => SDAW.audio.updateTrack(track));
    SDAW.app.recording = false;
    SDAW.app.syncTransport();
    status('');
  }

  LR.start = async function (options) {
    if (LR.busy() || SDAW.store.rendering) return;
    if (SDAW.recorder.take || SDAW.recorder.stopping || SDAW.recStudio?.rec || SDAW.app.recording) throw new Error('Finish the other recording first.');
    if (SDAW.recorder.failedTake) throw new Error('Retry saving your previous audio take first.');
    const a = SDAW.audio, s = SDAW.store;
    if(options.target){
      checkTarget(options.target);
      const bounds=options.range?LR.rangeTicks(options.startBar,options.endBar,s.songTicks()):{start:options.fromCursor?options.cursor:0,end:s.songTicks()};
      if(options.target.clips.some(c=>c.start<bounds.end && c.start+c.len>bounds.start) &&
         !window.confirm('Recording here will replace overlapping audio in '+options.target.name+'. Continue?'))return;
      options.takeCount=1;
    }
    SDAW.app.stop();
    a.init();
    const session = { state: 'preparing', mode: options.mode, inputId: options.inputId || '',
      song: s.song, clicks: [], notes: [], down: new Map(), held: [], sustain: new Map(),
      cue: options.fromCursor ? Math.max(0, Math.floor(options.cursor || 0)) : 0,
      options: Object.assign({}, options), token: ++generation };
    session.initializing = new Promise(resolve => { session.initialized = resolve; });
    LR.session = session; lockTransport(session); status('Preparing recording…');
    try {
      await a.ctx.resume();
      if (session.token !== generation) return;
      session.td = a.tickDur();
      session.songEnd = s.songTicks();
      session.endTick = session.songEnd;
      if (options.range) {
        const bounds = LR.rangeTicks(options.startBar, options.endBar, session.songEnd);
        session.cue = bounds.start; session.endTick = bounds.end;
      }
      session.options.takeCount = Math.max(1, Math.min(8, Math.floor(+options.takeCount || 1)));
      session.options.takeIndex = Math.max(1, Math.floor(+options.takeIndex || 1));
      session.options.takeGroup = options.takeGroup || SDAW.uid('takes');
      if (session.cue >= session.songEnd) throw new Error('Choose a start position inside the song.');
      session.track = options.mode === 'audio' ? options.target || audioTrack('Live Audio ' + (s.song.tracks.filter(t => t.type === 'audio').length + 1)) :
        SDAW.makeTrack(options.instrument || SDAW.findInstrument('Grand Piano'), 'Live MIDI');
      if (session.mode === 'midi') session.track.midiExpr = { bend: [], mod: [], sustain: [] };
      if(!options.target) session.track.recordTake = { group: session.options.takeGroup, index: session.options.takeIndex,
        count: session.options.takeCount, start: session.cue, end: session.endTick, mode: session.mode };
      if(!options.target) session.track.name += ' · Take ' + session.options.takeIndex;
      if(SDAW.d26) await SDAW.d26.beforeRecording();
      if(session.token!==generation)return;
      const waits = a.prepareTracks();
      if (options.mode === 'midi') waits.push(...[SDAW.bowed?.whenReady(session.track, a.ctx), SDAW.harp?.whenReady(session.track, a.ctx)].filter(Boolean));
      waits.push(...[SDAW.guitarRig, SDAW.pianoRig, SDAW.windRig].map(r => r?.whenReady?.(session.track)).filter(Boolean));
      await Promise.allSettled(waits);
      if (LR.session !== session || session.token !== generation) return;
      if (s.song !== session.song) throw new Error('The project changed before recording started.');
      if (options.mode === 'audio') {
        const ready = await SDAW.recorder.start({ track: session.track, live: true, inputId: options.inputId || '', channel: options.channel });
        if (!ready) throw new Error('Recording cancelled because the audio input is unavailable.');
        if (LR.session !== session || session.token !== generation) return;
        SDAW.recorder.take.stream.getAudioTracks().forEach(track => track.addEventListener('ended', () => {
          if (LR.session === session) { SDAW.toast('Audio input disconnected · finishing the take'); LR.stop(); }
        }, { once: true }));
      } else if (!options.inputId || !LR.midiAccess?.inputs.get(options.inputId)?.state || LR.midiAccess.inputs.get(options.inputId).state === 'disconnected') {
        throw new Error('Connect and select an enabled MIDI input first.');
      }
      const meter = SDAW.timeSig(), beat = 60 / s.song.tempo * 4 / meter.den;
      const count = meter.num;
      session.countStart = a.ctx.currentTime + 0.12;
      session.startAt = session.countStart + count * beat;
      session.beat = beat; session.count = count;
      session.endAt = session.startAt + (session.endTick - session.cue) * session.td;
      if (options.mode === 'audio') {
        SDAW.recorder.take.captureAt = session.startAt;
        SDAW.recorder.take.startTick = session.cue;
      }
      session.oldLoop = a.loop;
      a.loop = { on: false, start: 0, end: null };
      a.patternMode = false;
      for (let i = 0; i < count; i++) click(session.countStart + i * beat, i === 0, session);
      session.state = 'countin';
      const update = () => {
        if (LR.session !== session || session.state === 'saving') return;
        const now = a.ctx.currentTime;
        if (now >= session.endAt) { LR.stop(true); return; }
        if (now < session.startAt) {
          status('Count-in ' + Math.min(count, Math.max(1, Math.ceil((session.startAt - now) / beat))));
        } else {
          session.state = 'recording';
          const seconds = Math.max(0, now - session.startAt);
          const time = Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
          status('Take ' + session.options.takeIndex + '/' + session.options.takeCount + ' · ● ' + (options.mode === 'audio' ? 'Audio' : 'MIDI') + ' recording · ' + time, true);
        }
      };
      update(); session.timer = setInterval(update, 50);
      s.song.tracks.forEach(track => a.updateTrack(track));
      a.play(session.cue, { noWait: true, startTime: session.startAt, onePass: true, endTick: session.endTick });
    } catch (err) {
      if (SDAW.recorder.take?.live && SDAW.recorder.take.track === session.track) await SDAW.recorder.stop({ discard: true });
      if (!session.cancelled) release(session);
      throw err;
    } finally { session.initialized(); }
  };

  function finishNote(session, note, end) {
    const first = Math.max(session.startAt, note.at);
    const last = Math.min(end, session.endAt);
    if (last <= first) return;
    session.notes.push({ id: SDAW.uid('n'), pitch: note.pitch, vel: note.vel, tech: {},
      keyDur: Math.max(1 / 24, (Math.min(last, note.keyAt ?? last) - first) / session.td),
      start: (first - session.startAt) / session.td, dur: Math.max(1 / 24, (last - first) / session.td) });
  }
  function releaseHeld(session, channel, at) {
    for (let i = session.held.length - 1; i >= 0; i--) {
      if (session.held[i].channel === channel) finishNote(session, session.held.splice(i, 1)[0], at);
    }
  }
  LR.handleMidi = function (event, input) {
    const session = LR.session;
    if (!session || session.mode !== 'midi') return false;
    if (session.state === 'saving' || session.inputId !== input.id) return true;
    const a = SDAW.audio, now = a.ctx.currentTime;
    const stamp = Number.isFinite(event.receivedTime) ? event.receivedTime : event.timeStamp;
    const age = Number.isFinite(stamp) ? (stamp - performance.now()) / 1000 : 0;
    const at = Math.min(now + 0.01, now + age);
    const [statusByte, pitch, velocity] = event.data, command = statusByte & 240, channel = statusByte & 15;
    if (session.track && session.startAt && at < session.endAt && (command === 224 || (command === 176 && (pitch === 1 || pitch === 64)))) {
      const kind = command === 224 ? 'bend' : pitch === 1 ? 'mod' : 'sustain';
      const value = command === 224 ? ((velocity * 128 + pitch) - 8192) / 8192 * 2 : velocity;
      const points = session.track.midiExpr[kind], t = session.cue + Math.max(0, (at-session.startAt)/session.td);
      if (points.length && Math.abs(points[points.length-1].t-t)<0.01) points[points.length-1] = {t,v:value}; else points.push({t,v:value});
    }
    if (command === 176 && pitch === 64) {
      session.sustain.set(channel, velocity >= 64);
      if (velocity < 64 && session.startAt && at >= session.startAt) releaseHeld(session, channel, at);
      return true;
    }
    if (!session.startAt || at < session.startAt || at >= session.endAt) return true;
    session.state = 'recording';
    const key = channel + ':' + pitch;
    if (command === 144 && velocity > 0) {
      if (!session.down.has(key)) session.down.set(key, []);
      session.down.get(key).push({ pitch, vel: velocity, at, channel });
      a.previewNote(session.track, pitch, { vel: velocity, dur: 0.8 });
    } else if (command === 128 || (command === 144 && !velocity)) {
      const note = session.down.get(key)?.shift();
      if (note) {
        note.keyAt = at;
        if (session.sustain.get(channel)) session.held.push(note);
        else finishNote(session, note, at);
      }
    } else if (command === 176 && (pitch === 120 || pitch === 123)) {
      session.down.forEach(queue => {
        for (let i = queue.length - 1; i >= 0; i--) if (queue[i].channel === channel) finishNote(session, queue.splice(i, 1)[0], at);
      });
      releaseHeld(session, channel, at);
    }
    return true;
  };

  LR.stop = function (automatic) {
    const session = LR.session;
    if (!session) return Promise.resolve();
    if (session.saving) return session.saving;
    const preparing = session.state === 'preparing';
    if(preparing)SDAW.d26?.cancel();
    session.cancelled = preparing;
    const a = SDAW.audio, end = Math.min(a.ctx.currentTime, session.endAt || a.ctx.currentTime);
    const complete = automatic === true || (session.endAt && a.ctx.currentTime >= session.endAt - 0.01);
    const started = Number.isFinite(session.startAt) && end > session.startAt;
    session.state = 'saving'; generation++;
    clearInterval(session.timer); status(started ? 'Saving recording…' : 'Cancelling count-in…');
    if (a.playing || a.preparing) a.stop();
    session.saving = (async () => {
      try {
        if (preparing) await session.initializing;
        if (session.mode === 'audio' && SDAW.recorder.take?.live) {
          SDAW.recorder.take.captureEnd = end;
          session.saved = !!(await SDAW.recorder.stop({ discard: !started }));
        } else if (session.mode === 'midi' && started) {
          session.down.forEach(queue => queue.forEach(note => finishNote(session, note, end)));
          session.held.forEach(note => finishNote(session, note, end));
          if (session.notes.length) {
            const s = SDAW.store, track = session.track;
            if (s.song !== session.song || s.rendering) throw new Error('The project changed before the MIDI take was saved.');
            const length = Math.min(session.endTick - session.cue, Math.max(1, Math.ceil((end - session.startAt) / session.td))); 
            const pattern = SDAW.makePattern('notes', 'Live MIDI', length, track.color);
            pattern.notes = session.notes.sort((x, y) => x.start - y.start || x.pitch - y.pitch);
            SDAW.fixStrings(pattern.notes, track.type);
            let clip;
            s.mutate('Record live MIDI', () => {
              LR.activateTake(track);
              s.song.tracks.push(track); s.song.patterns.push(pattern);
              clip = s.placePattern(track, pattern, session.cue, length);
            });
            session.saved = true;
            s.selectClip(track.id, clip.id); s.setCursor(session.cue);
            SDAW.app.showView('score');
            SDAW.toast('MIDI recorded · ' + pattern.notes.length + ' editable notes');
          } else SDAW.toast('No MIDI notes received · check the selected input.');
        }
      } catch (err) { messageError(err); }
      finally {
        release(session);
        if (SDAW.recorder.failedTake) status('Audio take retained · open Live Recording to retry saving');
        if (session.saved && complete && session.options.takeIndex < session.options.takeCount && sSongMatches(session)) {
          const next = Object.assign({}, session.options, { takeIndex: session.options.takeIndex + 1 });
          // Start the next take only after the capture was saved and released.
          LR.start(next).catch(messageError);
        }
      }
    })();
    return session.saving;
  };

  function sSongMatches(session) { return SDAW.store.song === session.song && !SDAW.recorder.failedTake; }
  LR.rangeTicks = function (first, last, length) {
    const bar = SDAW.barTicks();
    first = Number(first); last = Number(last);
    if (!Number.isInteger(first) || !Number.isInteger(last) || first < 1 || last < first || (first - 1) * bar >= length || last > Math.ceil(length / bar)) {
      throw new Error('Choose valid first and last bars inside the song.');
    }
    return { start: (first - 1) * bar, end: Math.min(last * bar, length) };
  };
  LR.isBackingExcluded = function (track) {
    const session = LR.session, group = session?.options?.takeGroup;
    return !!group && track.id !== session.track?.id && (track.recordTake?.group === group || track.compGroup === group);
  };
  LR.activateTake = function (track) {
    if (!track.recordTake) return;
    SDAW.store.song.tracks.forEach(other => {
      if (other.recordTake?.group === track.recordTake.group || other.compGroup === track.recordTake.group) other.mute = true;
    });
    track.mute = false;
  };

  LR.open = function (target=null) {
    if (LR.session) { LR.stop(); return; }
    if (LR.importing || SDAW.store.rendering) return SDAW.toast('Wait for the current import or export.');
    const selected = SDAW.store.selTrack();
    const options = { target, mode: 'audio', inputId: SDAW.settings?.data.inputId || '', channel: 'left',
      range: false, startBar: 1, endBar: Math.ceil(SDAW.store.songTicks() / SDAW.barTicks()), takeCount: 1,
      fromCursor: !!target, cursor: Math.max(0, Math.floor(SDAW.audio.getTick())),
      instrument: selected && selected.type !== 'drums' && selected.type !== 'audio' ? selected : SDAW.findInstrument('Grand Piano') };
    let devices = [], midiPorts = [], mode = 'audio', closed = false;
    const body = el('div');
    const close = () => { closed = true; back.remove(); };
    const back = el('div', { class: 'modal-back', onmousedown: e => { if (e.target === back) close(); } }, [
      el('div', { class: 'modal live-recording-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Live Recording' }, [
        el('button', { class: 'close', 'aria-label': 'Close Live Recording', onclick: close }, '×'),
        el('h2', {},target?'Record · '+target.name:'Live Recording'),
        el('p', {}, target?'Select an input and follow the count-in. Press Stop to finish the take.':'Record audio or MIDI on new tracks. Choose a start point and follow the count-in.'), body
      ])
    ]);
    const select = (value, choices, onChange) => el('select', { onchange: e => onChange(e.target.value) },
      choices.map(([key, text]) => el('option', { value: key, selected: String(value) === String(key) ? true : null }, text)));
    const row = (label, input) => el('label', { class: 'live-recording-row' }, [el('span', {}, label), input]);
    async function refreshMidi() {
      try {
        if (!navigator.requestMIDIAccess) throw new Error('Web MIDI is unavailable in this browser. MIDI files can still be imported.');
        LR.midiAccess = await SDAW.input.connectMidi();
        midiPorts = [...LR.midiAccess.inputs.values()].filter(port => port.state !== 'disconnected' && SDAW.settings.midiEnabled(port.id));
        options.inputId = midiPorts[0]?.id || '';
        if (!closed) render();
      } catch (err) { messageError(err); }
    }
    function render() {
      body.replaceChildren();
      const tabs = el('div', { class: 'live-recording-types' }, [
        el('button', { class: 'btn' + (mode === 'audio' ? ' primary' : ''), onclick: () => {
          mode = options.mode = 'audio'; options.inputId = SDAW.settings?.data.inputId || ''; render();
        } }, '🎙 Audio'),
        el('button', { class: 'btn' + (mode === 'midi' ? ' primary' : ''), onclick: () => {
          mode = options.mode = 'midi'; options.inputId = ''; render(); refreshMidi();
        } }, '🎹 MIDI')
      ]);
      if(!target)body.appendChild(tabs);
      if (mode === 'audio') {
        body.appendChild(row('Audio input', select(options.inputId,
          [['', 'System default input'], ...devices.map((d, i) => [d.deviceId, d.label || 'Audio input ' + (i + 1)])], value => { options.inputId = value; })));
        body.appendChild(row('Record channels', select(options.channel,
          [['left', 'Input 1 / mono'], ['right', 'Input 2 / mono'], ['stereo', 'Stereo']], value => { options.channel = value; })));
        const meter=el('div',{class:'st-meter'},[el('i')]);
        body.appendChild(el('div',{class:'take-choice'},[el('button',{class:'btn',onclick:()=>{SDAW.audio.init();SDAW.settings.testInput(meter,options.inputId);}},'Test input level · 6 s'),meter]));
      } else {
        body.appendChild(row('MIDI input', select(options.inputId,
          midiPorts.length ? midiPorts.map(port => [port.id, port.name || 'MIDI input']) : [['', 'Connect a MIDI keyboard or instrument']], value => { options.inputId = value; })));
        body.appendChild(el('button', { class: 'btn small', onclick: refreshMidi }, 'Refresh MIDI inputs'));
        const choices = [];
        if (selected && selected.type !== 'drums' && selected.type !== 'audio') choices.push(['selected', selected.instrument + ' · selected track sound']);
        CONFIG.library.instruments.forEach(group => group.items.forEach(item => {
          if (item.type !== 'drums' && item.type !== 'audio') choices.push([item.name, item.name]);
        }));
        const instrumentValue = options.instrument === selected ? 'selected' : options.instrument.name;
        body.appendChild(row('Playback instrument', select(instrumentValue, choices, value => {
          options.instrument = value === 'selected' ? selected : SDAW.findInstrument(value);
        })));
      }
      body.appendChild(row('Start from', select(options.fromCursor ? 'cursor' : 'start',
        [['start', 'Beginning of the song'], ['cursor', 'Current playhead position']], value => { options.fromCursor = value === 'cursor'; })));
      body.appendChild(row('Recording range', select(options.range ? 'range' : 'song',
        [['song', 'To the end of the song'], ['range', 'Selected bars · automatic punch in/out']], value => { options.range = value === 'range'; render(); })));
      if (options.range) {
        const bars = Math.ceil(SDAW.store.songTicks() / SDAW.barTicks());
        const number = (key, label) => row(label, el('input', { type: 'number', min: 1, max: bars, step: 1, value: options[key],
          onchange: e => { options[key] = +e.target.value; } }));
        body.appendChild(number('startBar', 'First bar'));
        body.appendChild(number('endBar', 'Last bar · included'));
      }
      if(!target){
      body.appendChild(row('Number of takes', select(options.takeCount, Array.from({ length: 8 }, (_, i) => [i + 1, (i + 1) + (i ? ' takes · repeat the range' : ' take')]), value => { options.takeCount = +value; })));
      body.appendChild(el('p', { class: 'live-recording-note' }, 'Each take is kept on a separate track. The latest take plays by default. Use Takes & Comp to compare takes or combine the best bars.'));
      body.appendChild(el('button', { class: 'btn', onclick: () => { close(); SDAW.recordingTakes.open(); } }, 'Takes & Comp…'));
      }
      const meter = SDAW.timeSig();
      body.appendChild(el('p', { class: 'live-recording-note' }, 'One-bar count-in · ' + meter.num + '/' + meter.den +
        ' · ' + SDAW.store.song.tempo + ' BPM. ' + (target ? 'Record into '+target.name+'.' : 'Records one pass into a new track.')));
      const recordButton = el('button', { class: 'btn primary live-recording-start', disabled: mode === 'midi' && !midiPorts.length ? true : null,
        onclick: () => { try { if (options.range) LR.rangeTicks(options.startBar, options.endBar, SDAW.store.songTicks()); close(); LR.start(options).catch(messageError); } catch (err) { messageError(err); } } }, '● Record ' + (mode === 'audio' ? 'Audio' : 'MIDI'));
      body.appendChild(recordButton);
      if (SDAW.recorder.failedTake) body.appendChild(el('button', { class: 'btn', onclick: async () => {
        try { await SDAW.recorder.stop({ retry: true }); status(''); close(); } catch (err) { messageError(err); }
      } }, 'Retry saving audio take'));
      if(!target) body.appendChild(el('div', { class: 'live-recording-import' }, [
        el('span', {}, 'Add an existing recording'),
        el('button', { class: 'btn', onclick: () => { close(); LR.pickFile('audio', options.fromCursor ? options.cursor : 0); } }, 'Import Audio…'),
        el('button', { class: 'btn', onclick: () => { close(); LR.pickFile('midi', options.fromCursor ? options.cursor : 0); } }, 'Import MIDI…')
      ]));
    }
    back.addEventListener('keydown', event => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(); }
    });
    $('#modalRoot').appendChild(back); render();
    back.querySelector('.live-recording-modal').style.setProperty('--live-recording-scale', SDAW.app.scale || 1);
    back.querySelector('.close').focus();
    navigator.mediaDevices?.enumerateDevices().then(list => {
      devices = list.filter(d => d.kind === 'audioinput'); if (!closed && mode === 'audio') render();
    }).catch(() => {});
  };
  LR.init = function () { $('#btnLiveRecord').onclick = () => LR.open(); };
  SDAW.bus.on('layout', () => {
    const dialog = document.querySelector('.live-recording-modal');
    if (dialog) dialog.style.setProperty('--live-recording-scale', SDAW.app.scale || 1);
  });
  SDAW.bus.on('transport', event => {
    const session = LR.session;
    if (session && event && event.playing === false && !event.preparing && session.state !== 'preparing' && session.state !== 'saving') LR.stop();
  });
})(window.SDAW);
