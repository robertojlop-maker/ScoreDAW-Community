/* ScoreDAW · project files for Cubase and Ableton Live (0.1.69)
 * ------------------------------------------------------------------------------------------------
 * Export → "Cubase / Ableton" writes the song as a project of another DAW, ready to open:
 *
 *   - Cubase 14 or newer (also Studio One 6.5+, Bitwig 5+): a DAWproject file (.dawproject), the open
 *     project format of Bitwig and PreSonus (https://github.com/bitwig/dawproject);
 *   - Ableton Live 12 or newer (Lite, Intro, Standard, Suite): a Live Set (.als). ScoreDAW builds it
 *     from an empty Live 12 set (js/lib/live12-template.js) — no template is needed from you.
 *
 * Each track with notes becomes a MIDI / instrument track with one clip holding all its notes (the
 * same notes, lengths and velocities as the MIDI export: staccato, accents and ghost notes included),
 * plus its name, volume, pan and mute. Drums keep the General MIDI drum notes (kick C1 = 36…).
 * The song keeps its tempo, time signature and section names (markers / locators); repeats and
 * alternate endings are written out as they play. The DAW chooses the instruments: sounds, effects,
 * lyrics and audio tracks do not travel (use WAV stems for the sound).
 *
 * These files were checked against the format specifications; they have not yet been opened in
 * Cubase or Ableton Live (not installed on the test PC). Only reads the song.
 * ------------------------------------------------------------------------------------------------ */
(function (SDAW) {
  'use strict';

  /* ============================================================================ CONFIG ==== */
  const CONFIG = {
    appName: 'ScoreDAW',
    maxLiveTracks: 128,                 // Live Lite opens up to 16 tracks (it says so when a set has more)
    liveColors: [26, 14, 3, 9, 17, 20, 5, 12, 23, 1, 7, 24],   // Live color index of the tracks, in turn
    liveFirstTrackId: 100,              // Track Id of the first exported Live track (the template uses < 20)
    templateScript: 'js/lib/live12-template.js'
  };
  const DP = SDAW.dawProjects = { CONFIG };

  /* ====================================================================== THE SONG ==== */
  /**
   * The notes of the song, track by track, exactly as the MIDI export writes them (repeats written out).
   * Returns { title, artist, tempo, num, den, beatsPerBar, length (beats), sections[{time, name}],
   *           tracks[{ name, track, drum, notes[{ time, dur, key, vel }] }], skipped[] }  — times in beats.
   */
  DP.collect = function () {
    const s = SDAW.store, song = s.song, EX = SDAW.exporter;
    const separate = [];
    EX.buildMidi({ drums: true, unfold: true, separate });
    const ts = SDAW.timeSig(), beatsPerBar = ts.num * 4 / ts.den;
    const order = SDAW.audio && SDAW.audio.unfoldBars ? SDAW.audio.unfoldBars() : [...Array(song.bars).keys()];
    const tracks = separate.map(x => {
      const buf = x.data.buffer.slice(x.data.byteOffset, x.data.byteOffset + x.data.byteLength);
      const p = SDAW.midiImport.parse(buf), tpb = p.ticksPerBeat || 480, notes = [];
      p.tracks.forEach(t => t.notes.forEach(n => notes.push({ time: n.start / tpb, dur: Math.max(1, n.duration) / tpb, key: n.pitch, vel: Math.max(1, Math.min(127, n.velocity || 90)) })));
      notes.sort((a, b) => a.time - b.time || a.key - b.key);
      const track = x.track || song.tracks.find(t => t.name === x.name) || {};
      return { name: String(x.name || track.name || 'Track').slice(0, 100), track, drum: track.type === 'drums', notes };
    }).filter(t => t.notes.length);
    const sections = [];
    order.forEach((src, j) => { const sec = (song.sections || []).find(x => x.start === src); if (sec) sections.push({ time: j * beatsPerBar, name: String(sec.name || 'Section').trim().slice(0, 60) || 'Section' }); });
    const skipped = song.tracks.filter(t => t.clips.length && !tracks.some(x => x.track === t)).map(t => t.name);
    if (!tracks.length) throw Error('There are no tracks with notes to export. Use WAV stems for audio tracks.');
    return { title: song.title || 'ScoreDAW song', artist: song.artist || '', tempo: Math.max(20, Math.min(999, +song.tempo || 120)), num: ts.num, den: ts.den,
      beatsPerBar, length: Math.max(1, order.length) * beatsPerBar, sections, tracks, skipped };
  };
  /** Linear gain of a ScoreDAW track (the mixer uses vol² × 1.2) */
  const gainOf = t => Math.max(0, Math.min(1.99, 1.2 * Math.pow(t.vol === undefined ? 0.8 : t.vol, 2)));
  const num = x => String(Math.round(x * 1e6) / 1e6);
  const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '');
  const hexColor = c => /^#[0-9a-f]{6}$/i.test(String(c || '')) ? String(c).toLowerCase() : '#a0a0a0';

  /* ===================================================================== DAWPROJECT ==== */
  /** The song → project.xml + metadata.xml of a DAWproject (strings) */
  DP.dawprojectXml = function (data) {
    const d = data || DP.collect();
    let id = 0;
    const nid = () => 'id' + (id++);
    const master = nid(), masterCh = nid();
    const tracks = d.tracks.map(t => ({ t, id: nid(), ch: nid() }));
    const L = [];
    L.push('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>');
    L.push('<Project version="1.0">');
    L.push(`  <Application name="${esc(CONFIG.appName)}" version="${esc((window.CONFIG && window.CONFIG.app && window.CONFIG.app.version) || '1.0')}"/>`);
    L.push('  <Transport>');
    L.push(`    <Tempo unit="bpm" value="${num(d.tempo)}" min="20" max="999" id="${nid()}" name="Tempo"/>`);
    L.push(`    <TimeSignature numerator="${d.num}" denominator="${d.den}" id="${nid()}"/>`);
    L.push('  </Transport>');
    L.push('  <Structure>');
    tracks.forEach(({ t, id: tid, ch }) => {
      const tr = t.track || {};
      L.push(`    <Track contentType="notes" loaded="true" id="${tid}" name="${esc(t.name)}" color="${hexColor(tr.color)}">`);
      L.push(`      <Channel audioChannels="2" destination="${masterCh}" role="regular" solo="false" id="${ch}">`);
      L.push(`        <Mute value="${tr.mute ? 'true' : 'false'}" id="${nid()}" name="Mute"/>`);
      L.push(`        <Pan max="1" min="0" unit="normalized" value="${num(0.5 + Math.max(-1, Math.min(1, tr.pan || 0)) / 2)}" id="${nid()}" name="Pan"/>`);
      L.push(`        <Volume max="2" min="0" unit="linear" value="${num(gainOf(tr))}" id="${nid()}" name="Volume"/>`);
      L.push('      </Channel>');
      L.push('    </Track>');
    });
    L.push(`    <Track contentType="audio notes" loaded="true" id="${master}" name="Master">`);
    L.push(`      <Channel audioChannels="2" role="master" solo="false" id="${masterCh}">`);
    L.push(`        <Mute value="false" id="${nid()}" name="Mute"/>`);
    L.push(`        <Pan max="1" min="0" unit="normalized" value="0.5" id="${nid()}" name="Pan"/>`);
    L.push(`        <Volume max="2" min="0" unit="linear" value="1" id="${nid()}" name="Volume"/>`);
    L.push('      </Channel>');
    L.push('    </Track>');
    L.push('  </Structure>');
    L.push(`  <Arrangement id="${nid()}">`);
    L.push(`    <Lanes timeUnit="beats" id="${nid()}">`);
    tracks.forEach(({ t, id: tid }) => {
      L.push(`      <Lanes track="${tid}" id="${nid()}">`);
      L.push(`        <Clips id="${nid()}">`);
      L.push(`          <Clip time="0" duration="${num(d.length)}" playStart="0" name="${esc(t.name)}">`);
      L.push(`            <Notes id="${nid()}">`);
      t.notes.forEach(n => L.push(`              <Note time="${num(n.time)}" duration="${num(n.dur)}" channel="${t.drum ? 9 : 0}" key="${n.key}" vel="${num(n.vel / 127)}" rel="0.5"/>`));
      L.push('            </Notes>');
      L.push('          </Clip>');
      L.push('        </Clips>');
      L.push('      </Lanes>');
    });
    L.push('    </Lanes>');
    if (d.sections.length) {
      L.push(`    <Markers id="${nid()}">`);
      d.sections.forEach(m => L.push(`      <Marker time="${num(m.time)}" name="${esc(m.name)}"/>`));
      L.push('    </Markers>');
    }
    L.push('  </Arrangement>');
    L.push('</Project>');
    const meta = ['<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', '<MetaData>', `  <Title>${esc(d.title)}</Title>`];
    if (d.artist) meta.push(`  <Artist>${esc(d.artist)}</Artist>`);
    meta.push(`  <Comment>${esc('Made with ' + CONFIG.appName + '. Notes only: choose an instrument for each track.')}</Comment>`, '</MetaData>');
    return { project: L.join('\n') + '\n', metadata: meta.join('\n') + '\n', data: d };
  };
  /** The .dawproject file (a ZIP with project.xml and metadata.xml) */
  DP.buildDawproject = async function () {
    const x = DP.dawprojectXml();
    const blob = await SDAW.exporter.zip([
      { name: 'project.xml', blob: new Blob([x.project], { type: 'application/xml' }) },
      { name: 'metadata.xml', blob: new Blob([x.metadata], { type: 'application/xml' }) }]);
    return { blob, data: x.data };
  };

  /* ========================================================================= ALS ==== */
  const kid = (el, tag) => { for (let c = el && el.firstChild; c; c = c.nextSibling) if (c.nodeType === 1 && c.nodeName === tag) return c; return null; };
  const kids = (el, tag) => { const out = []; for (let c = el && el.firstChild; c; c = c.nextSibling) if (c.nodeType === 1 && (!tag || c.nodeName === tag)) out.push(c); return out; };
  const at = (el, path) => path.split('>').map(x => x.trim()).reduce((e, tag) => e && kid(e, tag), el);
  const setVal = (el, path, v) => { const e = at(el, path); if (!e) throw Error('Live template: missing ' + path); e.setAttribute('Value', String(v)); };
  function descendants(el, out = []) { for (let c = el.firstChild; c; c = c.nextSibling) if (c.nodeType === 1) { out.push(c); descendants(c, out); } return out; }
  function loadTemplateScript() {
    if (window.SDAW_LIVE12_TEMPLATE) return Promise.resolve();
    return new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = CONFIG.templateScript; sc.onload = res; sc.onerror = () => rej(Error('Live template missing: ' + CONFIG.templateScript)); document.head.appendChild(sc); });
  }
  async function gunzip(bytes) { return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); }
  async function gzip(text) { return new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))).blob(); }

  /** The song → the XML text of a Live 12 set (the empty template + one MIDI track per exported track) */
  DP.alsXml = async function (data) {
    const d = data || DP.collect();
    await loadTemplateScript();
    const b64 = window.SDAW_LIVE12_TEMPLATE, raw = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
    const text = new TextDecoder().decode(await gunzip(raw));
    const doc = new DOMParser().parseFromString(text, 'application/xml');
    const set = kid(doc.documentElement, 'LiveSet');
    const tracksEl = set && kid(set, 'Tracks'), proto = tracksEl && kid(tracksEl, 'MidiTrack'), main = set && (kid(set, 'MainTrack') || kid(set, 'MasterTrack'));
    if (!proto || !main) throw Error('The Live template is damaged.');
    const list = d.tracks.slice(0, CONFIG.maxLiveTracks);
    // the template's own tracks go away (its return tracks A-Reverb and B-Delay stay)
    kids(tracksEl).filter(e => e.nodeName === 'MidiTrack' || e.nodeName === 'AudioTrack').forEach(e => tracksEl.removeChild(e));
    const firstReturn = kid(tracksEl, 'ReturnTrack');
    let next = +kid(set, 'NextPointeeId').getAttribute('Value');
    const E = (tag, attrs, children) => { const e = doc.createElement(tag); Object.entries(attrs || {}).forEach(([k, v]) => e.setAttribute(k, String(v))); (children || []).forEach(c => e.appendChild(c)); return e; };
    const V = (tag, v) => E(tag, { Value: v });
    list.forEach((t, i) => {
      const tr = t.track || {}, el = proto.cloneNode(true);
      el.setAttribute('Id', String(CONFIG.liveFirstTrackId + i));
      // every automation / modulation target of the copy gets a new number (they are unique in a set)
      const map = new Map();
      descendants(el).forEach(e => {
        const n = e.nodeName;
        if ((n === 'AutomationTarget' || n === 'ModulationTarget' || n === 'Pointee' || n.startsWith('ControllerTargets.')) && e.hasAttribute('Id')) { map.set(e.getAttribute('Id'), String(next)); e.setAttribute('Id', String(next++)); }
      });
      descendants(el).forEach(e => { if (e.nodeName === 'PointeeId' && map.has(e.getAttribute('Value'))) e.setAttribute('Value', map.get(e.getAttribute('Value'))); });
      setVal(el, 'Name > EffectiveName', t.name); setVal(el, 'Name > UserName', t.name);
      setVal(el, 'Color', CONFIG.liveColors[i % CONFIG.liveColors.length]);
      setVal(el, 'DeviceChain > Mixer > Volume > Manual', num(gainOf(tr)));
      setVal(el, 'DeviceChain > Mixer > Pan > Manual', num(Math.max(-1, Math.min(1, tr.pan || 0))));
      setVal(el, 'DeviceChain > Mixer > Speaker > Manual', tr.mute ? 'false' : 'true');
      const events = at(el, 'DeviceChain > MainSequencer > ClipTimeable > ArrangerAutomation > Events');
      if (!events) throw Error('Live template: no Arrangement lane');
      // the notes, one KeyTrack per pitch
      const byKey = new Map();
      t.notes.forEach(n => { if (!byKey.has(n.key)) byKey.set(n.key, []); byKey.get(n.key).push(n); });
      let noteId = 1;
      const keyTracks = [...byKey.keys()].sort((a, b) => a - b).map((key, k) => E('KeyTrack', { Id: k }, [
        E('Notes', {}, byKey.get(key).map(n => E('MidiNoteEvent', { Time: num(n.time), Duration: num(n.dur), Velocity: n.vel, OffVelocity: 64, NoteId: noteId++ }))),
        V('MidiKey', key)]));
      const len = num(d.length);
      const grid = () => [V('FixedNumerator', 1), V('FixedDenominator', 16), V('GridIntervalPixel', 20), V('Ntoles', 2), V('SnapToGrid', 'true'), V('Fixed', 'false')];
      const clip = E('MidiClip', { Id: 0, Time: 0 }, [
        V('LomId', 0), V('LomIdView', 0), V('CurrentStart', 0), V('CurrentEnd', len),
        E('Loop', {}, [V('LoopStart', 0), V('LoopEnd', len), V('StartRelative', 0), V('LoopOn', 'false'), V('OutMarker', len), V('HiddenLoopStart', 0), V('HiddenLoopEnd', len)]),
        V('Name', t.name), V('Annotation', ''), V('Color', CONFIG.liveColors[i % CONFIG.liveColors.length]), V('LaunchMode', 0), V('LaunchQuantisation', 0),
        E('TimeSignature', {}, [E('TimeSignatures', {}, [E('RemoteableTimeSignature', { Id: 0 }, [V('Numerator', d.num), V('Denominator', d.den), V('Time', 0)])])]),
        E('Envelopes', {}, [E('Envelopes')]),
        E('ScrollerTimePreserver', {}, [V('LeftTime', 0), V('RightTime', len)]),
        E('TimeSelection', {}, [V('AnchorTime', 0), V('OtherTime', 0)]),
        V('Legato', 'false'), V('Ram', 'false'), E('GrooveSettings', {}, [V('GrooveId', -1)]), V('Disabled', 'false'), V('VelocityAmount', 0),
        E('FollowAction', {}, [V('FollowTime', 4), V('IsLinked', 'true'), V('LoopIterations', 1), V('FollowActionA', 4), V('FollowActionB', 0), V('FollowChanceA', 100), V('FollowChanceB', 0), V('JumpIndexA', 1), V('JumpIndexB', 1), V('FollowActionEnabled', 'false')]),
        E('Grid', {}, grid()), V('FreezeStart', 0), V('FreezeEnd', 0), V('IsWarped', 'true'), V('TakeId', 0), V('IsInKey', 'false'),
        E('ScaleInformation', {}, [V('Root', 0), V('Name', 0)]),
        E('Notes', {}, [E('KeyTracks', {}, keyTracks), E('PerNoteEventStore', {}, [E('EventLists')]), E('NoteProbabilityGroups'),
          E('ProbabilityGroupIdGenerator', {}, [V('NextId', 1)]), E('NoteIdGenerator', {}, [V('NextId', noteId)])]),
        V('BankSelectCoarse', -1), V('BankSelectFine', -1), V('ProgramChange', -1),
        V('NoteEditorFoldInZoom', -1), V('NoteEditorFoldInScroll', 0), V('NoteEditorFoldOutZoom', -1), V('NoteEditorFoldOutScroll', 0), V('NoteEditorFoldScaleZoom', -1), V('NoteEditorFoldScaleScroll', 0),
        V('NoteSpellingPreference', 0), V('AccidentalSpellingPreference', 3), V('PreferFlatRootNote', 'false'), E('ExpressionGrid', {}, grid())]);
      events.appendChild(clip);
      tracksEl.insertBefore(el, firstReturn);
    });
    kid(set, 'NextPointeeId').setAttribute('Value', String(next));
    // tempo and time signature (the value and its one automation point)
    const tsValue = Math.round(Math.log2(d.den)) * 99 + d.num - 1;
    [['Tempo', num(d.tempo)], ['TimeSignature', tsValue]].forEach(([param, value]) => {
      const p = at(main, 'DeviceChain > Mixer > ' + param);
      if (!p) throw Error('Live template: no ' + param);
      setVal(p, 'Manual', value);
      const target = kid(p, 'AutomationTarget') && kid(p, 'AutomationTarget').getAttribute('Id');
      const envs = at(main, 'AutomationEnvelopes > Envelopes');
      kids(envs, 'AutomationEnvelope').forEach(env => {
        if (at(env, 'EnvelopeTarget > PointeeId')?.getAttribute('Value') !== target) return;
        kids(at(env, 'Automation > Events')).forEach(ev => ev.setAttribute('Value', String(value)));
      });
    });
    // section names → locators
    const locs = at(set, 'Locators > Locators');
    if (locs) d.sections.forEach((m, k) => locs.appendChild(E('Locator', { Id: k }, [V('LomId', 0), V('Time', num(m.time)), V('Name', m.name), V('Annotation', ''), V('IsSongStart', 'false')])));
    const tp = kid(set, 'Transport');
    if (tp) { ['LoopOn', 'CurrentTime', 'LoopStart', 'LoopLength'].forEach(k => { if (kid(tp, k)) kid(tp, k).setAttribute('Value', k === 'LoopOn' ? 'false' : k === 'LoopLength' ? num(Math.min(d.length, 16 * d.beatsPerBar)) : '0'); }); }
    return { xml: '<?xml version="1.0" encoding="UTF-8"?>\n' + new XMLSerializer().serializeToString(doc.documentElement), data: d, tracks: list.length };
  };
  /** The .als file (gzip-compressed XML) */
  DP.buildAls = async function () {
    const x = await DP.alsXml();
    return { blob: await gzip(x.xml), data: x.data };
  };

  /* ======================================================================= DOWNLOAD ==== */
  function save(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }
  const base = () => SDAW.fileSafe ? SDAW.fileSafe(SDAW.store.song.title || 'ScoreDAW', 'ScoreDAW', true) : 'ScoreDAW';
  /** Export → Cubase: downloads the .dawproject. Returns a short report. */
  DP.exportCubase = async function () {
    const { blob, data } = await DP.buildDawproject();
    save(blob, base() + '.dawproject');
    return { name: base() + '.dawproject', bytes: blob.size, tracks: data.tracks.length, notes: data.tracks.reduce((a, t) => a + t.notes.length, 0), skipped: data.skipped };
  };
  /** Export → Ableton Live: downloads the .als. Returns a short report. */
  DP.exportAbleton = async function () {
    const { blob, data } = await DP.buildAls();
    save(blob, base() + '.als');
    return { name: base() + '.als', bytes: blob.size, tracks: Math.min(data.tracks.length, CONFIG.maxLiveTracks), notes: data.tracks.reduce((a, t) => a + t.notes.length, 0), skipped: data.skipped };
  };
})(window.SDAW);
