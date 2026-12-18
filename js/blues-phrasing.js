// Call, answer and last chord of a newly generated 4/4 blues.
// All positions are ScoreDAW ticks. Do not process a saved song on load.
(function (D) {
  'use strict';
  const B = 16, cycle = 4 * B, P = D.bluesPhrasing = {};
  const pc = n => (n % 12 + 12) % 12;
  const kinds = { twelve: '12 bars · 2/2, 2/2, 3/1', voice: 'Longer vocal · short guitar', guitar: 'Short vocal · longer guitar',
    equal: 'Equal time · 2 + 2 bars', mixed: 'Mixed within each verse' };
  P.control = (o, row, render) => {
    const el = D.el, label = 'Vocal & guitar';
    return row(label, el('select', {'aria-label': label, title: 'Call and response in sung blues verses',
      onchange: e => {o.bluesExchange = e.target.value; o.showForm = true; render();}},
      Object.entries({auto:'Auto · 70% classic dialogue', ...kinds}).map(([id, text]) =>
        el('option', {value:id, selected:(o.bluesExchange || 'auto') === id ? true : null}, text))));
  };
  // Fourteen of twenty automatic ideas use the two/two, two/two, three/one exchange.
  P.balance = o => {
    if (Object.hasOwn(kinds, o.bluesExchange)) return o.bluesExchange;
    const slot = (7 * (Math.abs(o.seed || 1) % 20) + 3) % 20;
    return slot < 14 ? 'twelve' : slot < 17 ? 'voice' : slot === 17 ? 'guitar' : slot === 18 ? 'equal' : 'mixed';
  };
  const pick = (n, list) => list[Math.abs(n) % list.length];
  function mix(seed, at) {
    let n = Math.imul(seed ^ Math.imul(at + 1, 0x9e3779b1), 0x85ebca6b);
    n = Math.imul(n ^ n >>> 16, 0xc2b2ae35);
    return (n ^ n >>> 13) >>> 0;
  }
  function directs(o, sections, sec, track) {
    const key = D.maestro.sectionKeyList(sections)[sections.indexOf(sec)];
    return Object.keys(o.director?.parts || {}).some(id => (!track || id === track) &&
      D.maestro.cellActive(D.maestro.cellFor(o.director, id, {key})));
  }
  P.enable = (song, o, sections) => {
    if (o.genre !== 'Blues' || D.barTicks(song) !== B || o.lyricsId === 'off' ||
        !song.tracks.some(t => t.styleTrack === 'vox') ||
        !song.tracks.some(t => t.type === 'guitar' && t.styleTrack === 'lead')) return;
    const verses = sections.filter(s => s.length === 12 && D.songgen.VOCAL_SECTIONS.includes(s.type) &&
      (!o.leadPlan?.[s.type] || ['auto','fills'].includes(o.leadPlan[s.type])) &&
      !directs(o, sections, s, 'lead') && !directs(o, sections, s, 'vox'));
    if (verses.length) song.gen.bluesDialogue = {version:1, balance:P.balance(o), starts:verses.map(s => s.start)};
  };
  // Reserve the guitar's space first. Keep real words and accents rather than
  // stretching a recorded phrase. A breath is allowed only between words.
  P.call = (song, section, i, line) => {
    const info = song.gen?.bluesDialogue;
    if (!info?.starts?.includes(section.start)) return null;
    const v = info.starts.indexOf(section.start);
    const mode = info.balance === 'mixed' ? pick(song.gen.seed + v + i, ['voice','equal','guitar']) : info.balance;
    if (song.gen.bluesBand) return D.bluesSong.window(song,section,i,line,mode);
    const h = mix(song.gen.seed, section.start + 4*i);
    const short = mode === 'guitar', long = mode === 'voice';
    const length = long ? pick(h,[40,44,44,48]) : short ? pick(h,[18,20,22,24]) : 30;
    const pickup = !long || length === 48 ? 0 : pick(h >>> 6,[0,0,0,2]);
    const min = Math.ceil(.125 * song.tempo / 15 * 6) / 6;
    const space = Math.max(length, min * line.length);
    let split = 0, pause = 0;
    if (!short && line.length >= 5) {
      const middle = Math.floor(line.length / 2);
      split = [middle, middle + 1, middle - 1].find(j => j > 1 && j < line.length-1 && !line[j].index) || 0;
      if (split) pause = Math.max(0, Math.min(long ? pick(h >>> 10,[2,4,4,6]) : 2,
        Math.floor(space - line.length * min)));
    }
    return {mode, space:space-pause, pickup:Math.max(0,Math.min(pickup, cycle-space-2)), split, pause};
  };
  function near(center, pitchClasses, low = 60, high = 83) {
    let best = null;
    for (let m = low; m <= high; m++) if (pitchClasses.includes(pc(m)) &&
       (best === null || Math.abs(center-m) < Math.abs(center-best))) best = m;
    return best;
  }
  function chordAt(song, t) {
    const name = song.chords.findLast(c => c.tick <= t + .001)?.name || song.key;
    const ch = D.parseChord(name);
    return {root:ch.root, pcs:ch.intervals.map(i => pc(ch.root+i))};
  }
  // Put the lead on the plain strings, close to the previous hand position.
  function position(pitch, hand) {
    const frets = CONFIG.guitar.tuning.map(open => pitch-open);
    const strings = [5,4,3].filter(s => frets[s] >= 1 && frets[s] <= CONFIG.guitar.frets);
    strings.sort((a,b) => Math.abs(frets[a]-hand)-Math.abs(frets[b]-hand));
    return {string:strings[0], fret:frets[strings[0]]};
  }
  // Adjacent strings, at most two frets apart. Both pitches belong to the
  // sounding chord and the fingers travel the same distance down the neck.
  function doubleStop(ch, h) {
    const out = [];
    for (const s of [4,3]) for (let f=9; f<=17; f++) for (let d=-2; d<=2; d++) {
      const a=CONFIG.guitar.tuning[s]+f, b=CONFIG.guitar.tuning[s+1]+f+d;
      if (f+d < 9 || b > 83 || b-a < 3 || !ch.pcs.includes(pc(a)) || !ch.pcs.includes(pc(b))) continue;
      out.push([{pitch:a,string:s,fret:f}, {pitch:b,string:s+1,fret:f+d}]);
    }
    return out.length ? pick(h,out) : null;
  }
  function writeBar(song, t, start, p) {
    song.patterns.push(p);
    t.clips.push({id:D.uid('clp'),kind:'pattern',patternId:p.id,start,len:p.length});
  }
  function cleanClips(song, t, from, to) {
    // The automatic arranger writes a pattern per bar. Leave linked copies in
    // other sections in place, including a prefix or suffix of a longer clip.
    t.clips = t.clips.flatMap(c => {
      const end = c.start+c.len;
      if (c.kind !== 'pattern' || end <= from || c.start >= to) return [c];
      const keep = [];
      if (c.start < from) keep.push({...c,len:from-c.start});
      if (end > to) keep.push({...c,id:D.uid('clp'),start:to,len:end-to,offsetTicks:(c.offsetTicks||0)+to-c.start});
      return keep;
    });
  }
  function fresh(t, name) {
    return D.makePattern(t.type === 'drums' ? 'drums' : 'notes', name, B, t.color);
  }
  P.directs = directs;
  P.tools = { position, doubleStop, writeBar, cleanClips, fresh };
  P.answer = (song, o, sec, lead, sung, licks, finale) => {
    const verse = song.gen.bluesDialogue?.starts.includes(sec.start);
    if (verse && song.gen.bluesBand && D.bluesSong.answer(song,o,sec,lead,sung)) return true;
    // The singer's actual line endings also govern fills in an automatic outro.
    // A vocal-only ending leaves the final two bars to the singer. Do not put
    // back a lick that the arranger deliberately removed from those bars.
    if (!verse && (!finale || !licks.length)) return false;
    const start = sec.start * B, stop = start + sec.length * B;
    const replyStop = finale === 'sing' ? Math.max(start, stop - 2*B) : stop;
    const bars = new Map(), mel = o.melody || {};
    const root = pc(D.noteIndex(song.key) + (song.gen.modulated && sec.start >= (song.sections.findLast(s=>/chorus/i.test(s.name))?.start ?? Infinity) ? song.gen.modulated : 0));
    const scale = (song.scale==='minor' ? [0,3,5,7,10] : [0,2,3,4,5,7,9,10]).map(x=>pc(x+root));
    // Keep the chosen player's contour and attack in the longer answers.
    // Rhythm-guitar palm mutes and chord strums are not lead vocabulary.
    const pool = licks.map(notes => notes.filter((n,j) => !n.tech?.pm && !n.tech?.mute && !n.tech?.strum &&
        (!j || notes[j-1].start !== n.start))).filter(notes => notes.length >= 2);
    function put(at, note) {
      const k = Math.floor(at/B)*B, rel = at-k;
      if (!bars.has(k)) bars.set(k, fresh(lead, 'Blues · '+sec.name+' · answer'));
      bars.get(k).notes.push({id:D.uid('n'),start:rel,...note,dur:Math.min(note.dur,B-rel)});
    }
    const voice = sung.filter(n => n.start < stop && n.start+n.dur > start);
    if (!voice.length) return false;
    let hand = 10;
    for (let i = 0; i < voice.length; i++) {
      const last = voice[i], next = voice[i+1];
      if (!last.lyricLineEnd && next) continue;
      if (last.start >= replyStop) break;
      const slot = Math.floor((last.start-start)/cycle);
      const edge = Math.min(replyStop, verse ? start+(slot+1)*cycle : stop, next?.start ?? stop);
      const left = Math.ceil((last.start+last.dur+.7)/2)*2, right = Math.floor((edge-1)/2)*2;
      if (right-left < 2) continue;
      const h = mix(o.seed, verse ? sec.start+slot*4 : sec.start+last.start);
      let cursor = left, pitch = 68 + h%8, fragment = 0;
      // Long answers may quote a lick in their first bar. Finish with a
      // different contour or a single high falling double stop.
      const fall = !song.gen.bluesBand && mel.slides !== false && (h >>> 5)%4 === 0 && right-left >= 8;
      const finalBar = Math.floor((right-1)/B)*B;
      if (fall && right-left <= 16) cursor = Math.max(cursor,finalBar);
      while (cursor < right) {
        const limit = Math.min(right, (Math.floor(cursor/B)+1)*B);
        const room = limit-cursor, end = limit === right;
        const ch = chordAt(song,cursor);
        const tag = mix(h,fragment++);
        if (end && fall && room >= 6) {
          const pair = doubleStop(ch,tag);
          if (pair) {
            const amount = Math.min(12, ...pair.map(n=>n.fret-1));
            for (const n of pair) put(cursor,{...n,dur:room,vel:88+tag%8,
              tech:{slide:'outDown',slideOutSemis:amount,slideOutShare:.6}});
            hand = pair[0].fret;
            break;
          }
        }
        const riff = pool.length ? pick(tag,pool) : null;
        const cells = [[0,3,5,7],[7,10,7,5,3],[3,5,7,10,12],[12,7,10,7],[5,3,0,3,5],[7,5,3,0],[0,7,10,12,10]];
        const cell = pick(tag,cells);
        const quote = !end && riff && room >= 6 && (tag%3 !== 1);
        const count = Math.max(1, Math.min(Math.floor(room/2), quote ? riff.length :
          end ? (room<=6 ? 1 : 2+tag%3) : 2+(tag>>>6)%4));
        let at = cursor;
        for (let j=0; j<count && at<limit; j++) {
          const src=quote ? riff[j] : null, landing = j===count-1;
          const harmony = chordAt(song,at);
          let target = src ? src.pitch : root+cell[j%cell.length];
          // Octave placement changes the register without copying any bass line.
          target = near(pitch, [pc(target)], 62,82);
          const duration = landing ? limit-at : Math.min(limit-at-2*(count-j-1),
              src ? (src.dur>=3?4:2) : pick(tag>>>j,[2,2,4]));
          const tones = j===0 || landing || duration>=4 || at%4===0 ? harmony.pcs : scale;
          pitch = near(target, tones, 62,82);
          const tech = {};
          if (mel.bends !== false && duration>=4 && pitch>=65 && !landing &&
             (src?.tech?.bend || (tag+j)%5===0)) {tech.bend=2; pitch-=2;}
          if (mel.vibrato !== false && landing && duration>=4) tech.vib=true;
          if (mel.slides !== false && !tech.bend && !j && (src?.tech?.slide==='inBelow' || tag%5===1))
            tech.slide='inBelow';
          const pos=position(pitch,hand); hand=pos.fret;
          put(at,{...pos,pitch,dur:duration,vel:Math.max(72,Math.min(109,(src?.vel||89)+(j?0:6))),tech});
          at+=duration;
        }
        cursor=limit;
      }
    }
    if (!bars.size && verse) return false;
    cleanClips(song,lead,start,stop);
    for (const [bar,p] of bars) writeBar(song,lead,bar,p);
    return true;
  };
  P.canClose = (song, o, st, sections, finale) => {
    if (o.genre !== 'Blues' || D.barTicks(song)!==B || st.openEnding || o.closeStyle==='original') return false;
    const end = sections.at(-1);
    if (end?.type !== 'outro' || end.coda || end.length<2 ||
        !['music','solo','original','hit','sing'].includes(finale) ||
        directs(o, sections, end) || D.songgen.planActive({outro:o.leadPlan?.outro})) return false;
    const harm = o.director?.harmony;
    return ![o.progs?.outro,harm?.prog?.outro,harm?.color?.outro,harm?.rhythm?.outro]
      .some(v=>v && v !== 'auto');
  };
  function resolveVoice(song,track,at,root) {
    if (!track) return null;
    const n = D.store.trackNotes(track).at(-1);
    if (!n || n.start+n.dur <= at) return null;
    const range=D.rockVoices?.current(track)?.range || [48,78];
    const final=near(n.pitch,[root],range[0],range[1]);
    const linked=track.clips.some(c=>c!==n._clip && c.patternId===n._clip.patternId);
    // Only change an independent final syllable. Its clip, note id, timing
    // and lyric alignment are retained, including multi-syllable words.
    if (final!==null && !linked && n.start>=at && n._clip.len<=n._pattern.length) n._ref.pitch=final;
    return n;
  }
  function finalVoicing(t, root, minor, prev) {
    if (t.type === 'guitar') {
      // E and A barre families, using the nearer position. Frets are derived
      // from the same tuning as the tablature, not from a piano inversion.
      const e=pc(root-40),a=pc(root-45);
      const offsets = e <= a ? [0,2,2,minor?0:1,0,0] : [null,0,2,2,minor?1:2,0];
      return offsets.flatMap((n,string) => n===null ? [] : [{string,fret:n+Math.min(e,a),
        pitch:CONFIG.guitar.tuning[string]+n+Math.min(e,a)}]);
    }
    const U=D.autogen.util;
    const options=U.voicings({root,intervals:[0,minor?3:4,7]},49,76,.45);
    return U.voiceLead(prev.length?prev:null,options,49,76).map(pitch=>({pitch}));
  }
  // Close only after the arrangement and syllables are final. A manually
  // requested fade, a coda or a directed part keeps its own ending.
  P.close = (song, o, specs, finale) => {
    const minor=song.scale==='minor', root=pc(D.noteIndex(song.key)+(song.gen.modulated||0));
    const chord=D.songgen.romanToName(minor?'i':'I',root,D.songgen.prefersFlats(root,song.scale));
    const h=mix(o.seed, song.bars);
    let at=(song.bars-1)*B;
    const singer=song.tracks.find(t=>t.styleTrack==='vox');
    // In a vocal-only close the last syllable can start before the last
    // bar line. Resolve it across the two bars reserved for the singer.
    const word=resolveVoice(song,singer,finale==='sing'?at-B:at,root);
    const role=t=>specs.find(sp=>sp.id===t.styleTrack)?.role;
    const band=song.tracks.filter(t=>!['choir','vocal'].includes(role(t)) && !t.maestro &&
      t.clips.some(c=>c.kind==='pattern' && c.start+c.len>at-2*B));
    const tail=song.tempo>=150?6:4;
    const record=song.gen.arrangement;
    if (finale==='sing' || !band.length) {
      if (word && word.start+word.dur > at+B-3 && word.start<=at+B-5) word._ref.dur=at+B-3-word.start;
      if (record) record.cadence={kind:'voice',bar:song.bars};
      return;
    }
    // A sung last bar gets a real one-bar instrumental answer. The lyric
    // itself has already been fitted to its original four bars.
    if (word) { song.bars++; song.sections.at(-1).length++; at+=B; }
    const lead = band.find(t=>t.type==='guitar' && t.styleTrack==='lead');
    const kind = finale==='hit' ? 'stop' : word && lead ? 'answer' : finale==='solo' && lead ? 'lick' :
      pick(h,song.tempo<88 ? ['ring','ring','double','lift'] : ['lift','double','ring','double','stop']);
    const arr = kind==='double' ? [[0,2],[8,4]] :
      kind==='lift' ? [[0,2],[4,Math.min(8,B-tail-4)]] :
      kind==='stop' ? [[0,2]] : [[0,B-tail]];
    const leadAt = kind==='lick' || kind==='answer' ? (song.tempo<100 ? 4: 6) : arr.at(-1)[0];
    const energy = song.tempo>140?104:98;
    song.chords = song.chords.filter(c=>c.tick<at);
    if (song.chords.at(-1)?.name!==chord) song.chords.push({tick:at,name:chord});
    for (const t of band) {
      const notes = t.type==='drums'?[]:D.store.trackNotes(t).filter(n=>n.start<at);
      const prev = notes.at(-1);
      const p=fresh(t,'Blues · '+(kind==='stop'?'Final stop':kind==='double'?'Double hit':kind==='lift'?'Lift':'Resolution'));
      const strike = (a,d,n,v,tech={})=>p.notes.push({id:D.uid('n'),start:a,dur:d,vel:v,tech,...n});
      if (p.drum) {
        const rows=p.drum.rows;
        for (const [i,[a]] of arr.entries()) {
          if (rows.kick) rows.kick[a]=.95;
          if (rows.crash && i===arr.length-1) rows.crash[a]=song.tempo<85?.69:.87;
          else if (rows.snare) rows.snare[a]=.78;
        }
      } else if (t === lead) {
        const tonic = near(prev?.pitch || 71,[root],64,80);
        const positions = pitch=>({pitch,...position(pitch,11)});
        if (kind==='lick' || kind==='answer') {
          const approach = pick(h>>>3,[[7,10],[minor?3:4,7],[5,minor?3:4],[10,2]]);
          const octave = tonic>72 ? tonic-12 : tonic;
          const a=near(octave+approach[0],[pc(root+approach[0])],61,81);
          const b=near(tonic,[pc(root+approach[1])],61,81);
          strike(0,2,positions(a),94,o.melody?.slides!==false?{slide:'inBelow'}:{});
          strike(2,leadAt-2,positions(b),92);
        } else if (arr.length>1) {
          strike(0,2,positions(near(tonic,[pc(root+7)],62,81)),92,{stacc:true});
        }
        const d=kind==='stop'?2:B-tail-leadAt;
        strike(leadAt,d,positions(tonic),energy+3,d<3?{stacc:true}:o.melody?.vibrato!==false?{vib:true}:{});
      } else {
        const bass = role(t)==='bass'||t.type==='bass';
        const mono=['counter','horn2','horns','melody'].includes(role(t));
        const pitch = bass ? near(prev?.pitch||37,[root],29,45) : near(prev?.pitch||65,[root],54,79);
        const voicing=bass ? [{pitch,...D.autoFretBass(pitch)}] : mono ? [{pitch}] :
          finalVoicing(t,root,minor,notes.filter(n=>n.start===prev?.start).map(n=>n.pitch));
        for (const [i,[a,d]] of arr.entries()) for (const pos of voicing)
          strike(a,d,pos,energy-(bass?0:9)-(i<arr.length-1?8:0),d<=2?{stacc:true}:{});
      }
      cleanClips(song,t,at,at+B);
      writeBar(song,t,at,p);
    }
    record.cadence={kind,bar:song.bars,chord,leadAt,releaseTicks:tail};
  };
  P.prune = song => {
    const used = new Set(song.tracks.flatMap(t=>t.clips.map(c=>c.patternId)));
    song.patterns=song.patterns.filter(p=>used.has(p.id));
  };
})(window.SDAW);
