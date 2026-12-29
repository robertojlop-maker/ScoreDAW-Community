/* ScoreDAW 0.1.20 · single lead renderer.
 * Keep the 'vozviva' engine key in saved scores. Lead singers render locally.
 * This file builds the score and schedules the one uncompressed master. */
(function(SDAW) {
  'use strict';
  const CONFIG_VV=SDAW.CONFIG_VV={
    lead:.17, engineTempo:60, phraseGapSec:.9, maxPhraseSec:12, maxPhraseNotes:64,
    minNoteSec:.125, maxNoteSec:12, staccato:.45,
    // Frozen input constants for the approved phrase seed. No extra vibrato is applied.
    voiceControls:{vibrato:0,naturalPitch:4,drift:1},
    vibrato:{minNoteSec:1.2,tailSec:.7,phraseRestSec:.3},
    library:{group:'Singing voice',icon:'🎤'},trackColor:'#ff8a3d',trackIcon:'🎤',
    voices:[
      {id:'m26',name:'Rock Singer · D26',role:'English',mode:'male',range:[45,76]},
      {id:'p03b',name:'Pop Singer · P03 B',role:'English',mode:'male',range:[48,74]},
      {id:'soul01',name:'Soul Singer · B01',role:'English',mode:'male',range:[45,72]},
      {id:'arena04f',name:'Arena Singer · A04 F',role:'English',mode:'male',range:[48,76]},
      {id:'diva01j',name:'Diva Singer · V01 J',role:'English',mode:'female',range:[55,81]},
      {id:'power01c',name:'Power Singer · W01',role:'English',mode:'female',range:[57,78]},
      {id:'blues02c',name:'Blues Singer · B02 C',role:'English',mode:'male',range:[46,69]},
      {id:'sonero10',name:'Sonero boricua · 10',role:'Español latino',mode:'male',range:[49,66]},
      {id:'tropical04',name:'Tenor tropical · 04',role:'Español latino',mode:'male',range:[50,71]},
      {id:'tropical06',name:'Tenor tropical · 06 seca',role:'Español latino',mode:'male',range:[50,71]},
      {id:'profunda02',name:'Voz profunda · 02',role:'Español latino',mode:'male',range:[46,69]},
      {id:'pablo08',name:'Tenor cálido · ES08 B',role:'Español latino',mode:'male',range:[48,70]},
      {id:'jose08',name:'Voz profunda · ES08 A',role:'Español latino',mode:'male',range:[46,69]},
      {id:'latino06',name:'Latin Singer · ES06',role:'Español latino',mode:'male',range:[46,69]}
    ],
    vowels:[['a','Aah'],['e','Eh'],['i','Ee'],['o','Oh'],['u','Ooh'],['mix','Mixed (aah · oh · eh)']],
    mixVowels:['a','o','e'],noteTech:{vib:'vibrato',trill:'trill'},
    defaults:{voice:'m26',technique:'belt',room:false,vowel:'a',expression:100}
  };
  const VV = SDAW.vozViva = {};
  const A = () => SDAW.audio;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const VOICE = Object.fromEntries(CONFIG_VV.voices.map(v => [v.id, v]));
  VV.items=CONFIG_VV.voices.map(v=>({
    name:v.name,trackName:'Lead Vocal',engine:'vozviva',type:'vocal',
    source:v.name+' · '+v.role,params:{vv:{voice:v.id,technique:'belt',vowel:'a',room:false}},
    helpFull:v.name+' sings your melody with '+v.role+' lyrics or vowels. Save the project to keep the uncompressed take.'
  }));
  VV.singer=id=>Object.hasOwn(VOICE,id)?VOICE[id]:CONFIG_VV.voices[0];
  VV.item=id=>VV.items.find(it=>it.params.vv.voice===id)||VV.items[0];
  // Keep saved instrument names and voice IDs stable across versions.
  const colors={
    m26:['Rock','Grainy, driving chest voice with a rough edge'],
    p03b:['Pop','Light, clean tone with clear rhythmic phrasing'],
    soul01:['Soul','Warm low notes, smooth runs and a soft upper register'],
    arena04f:['Arena','Bright, ringing tenor with sustained high notes'],
    diva01j:['Diva','Airy entrances and agile, flowing runs'],
    power01c:['Power','Open vowels and powerful, full high notes'],
    blues02c:['Blues','Deep, raspy tone with strong upper notes'],
    sonero10:['Sonero boricua','Español de Puerto Rico · Voz masculina de centro cálido, ataque rítmico y finales con vibrato ocasional.'],
    tropical04:['Tenor tropical','Español latino · Tenor expresivo, de timbre claro y vibrato discreto. Voz inicial del bolero.'],
    tropical06:['Tenor tropical','Español latino · Voz más seca. Marca las consonantes y separa más las palabras.'],
    profunda02:['Voz profunda','Español latino · Barítono cálido. Deja respirar las vocales y articula los finales con suavidad.'],
    pablo08:['Tenor cálido','Español latino · B. Tenor cálido, íntimo y ligero, con vibrato fino.'],
    jose08:['Voz profunda','Español latino · A. Voz cálida y profunda, con vibrato amplio y finales expresivos.'],
    latino06:['Latino','Español latino · Clara. Warm male voice with articulated vowels and natural consonants']
  };
  VV.label=id=>{
    const v=VV.singer(id);
    return colors[v.id][0]+' · '+(v.mode==='female'?'Female':'Male')+' · '+v.name.split(' · ').pop();
  };
  VV.guide=(id,use)=>{
    const el=SDAW.el,v=VV.singer(id);
    const play=()=>{
      SDAW.d26.stopPreview();
      VV.previewItem(VV.item(v.id));
    };
    return el('div',{class:'singer-guide','data-voice':v.id},[
      el('div',{},[el('strong',{},VV.label(v.id)),el('small',{},colors[v.id][1])]),
      el('button',{type:'button',class:'chip-btn','aria-label':'Hear '+VV.label(v.id),title:'Listen without changing the track',onclick:play},'▶ Demo'),
      ...(use?[el('button',{type:'button',class:'chip-btn',onclick:use},'Use')]:[])
    ]);
  };

  VV.singerSelect=(id,change,label,automatic,language='en')=>SDAW.el('select',{'aria-label':label,'data-order':'keep',
    onchange:e=>change(e.target.value)},(automatic?[{id:'auto',name:automatic},...CONFIG_VV.voices]:CONFIG_VV.voices).filter(v=>v.id==='auto'||!SDAW.latin||SDAW.latin.can(v.id,language)).map(v=>SDAW.el('option',
      {value:v.id,selected:id===v.id?true:null},v.id==='auto'?v.name:VV.label(v.id))));
  VV.setSinger=(t,id)=>{
    if(!t||!Object.hasOwn(VOICE,id)||t.params?.vv?.voice===id)return;
    if(SDAW.latin&&!SDAW.latin.can(id,SDAW.latin.track(t)?'es-419':'en'))return SDAW.toast('Change the lyric language first.');
    if(SDAW.audio?.playing||SDAW.audio?.preparing||SDAW.audio?.offline||SDAW.store.rendering||SDAW.liveRecording?.session||SDAW.d26.busy()){
      SDAW.toast('Stop playback or finish the vocal take before switching singers.');
      SDAW.inspector?.render();return;
    }
    const item=VV.item(id),s=SDAW.store;
    SDAW.d26.stopPreview();
    s.mutate('Change singer',()=>{
      t.params.vv={...VV.params(t),voice:id};
      t.instrument=item.name;t.source=item.source;
      if(s.song.gen?.duet&&['vox','vox2'].includes(t.styleTrack)){
        s.song.gen.duet[t.styleTrack==='vox'?'lead':'partner']=id;
        if(t.styleTrack==='vox2'&&s.song.gen.opts)s.song.gen.opts.duetSinger=id;
      }
      if(t.styleTrack==='vox'){
        if(s.song.gen?.opts){
          s.song.gen.opts.realisticSinger=id;
          s.song.gen.opts.voice=VOICE[id].mode;
          delete s.song.gen.opts.autoSinger;
        }
        if(s.song.vocals)s.song.vocals.gender=VOICE[id].mode;
      }
      SDAW.rockVoices?.pin(s.song,t);
    });
  };
  // Each audition uses three registers of ONE singer. Decide by phrase, never by note.
  // A comfortable top for new melodies. The editor and saved performances
  // retain the full range. Occasional high climaxes are still available.
  VV.writingRange=(singer,options={})=>{
    if(!singer)return [48,78];
    const [lo,hi]=singer.range;
    const seed=Number(options.seed)||1, arc=options.vocalArc||'natural';
    if(arc==='off')return [lo,hi];
    const lift=arc==='dramatic'?2:Math.abs(seed)%3;
    const top=singer.id==='sonero10'?64+lift:['tropical04','tropical06'].includes(singer.id)?69+lift:singer.id==='pablo08'?68+lift:['jose08','profunda02'].includes(singer.id)?67+lift:singer.id==='power01c'?76+lift:singer.id==='blues02c'?67+lift:singer.id==='diva01j'?75+lift:singer.id==='arena04f'?71+lift:
      singer.id==='soul01'?(/blues/i.test(options.genre||'')?68:67)+lift:hi;
    return [lo,Math.min(hi,top)];
  };
  VV.studioSinger=id=>id==='arena04f'||id==='diva01j'||id==='power01c'||id==='blues02c';
  function studioTone(id,notes,p){
    if(id==='power01c')return p.powerTone==='original'?'c':'cplus';
    if(id==='blues02c')return 'c';
    const diva=id==='diva01j',peak=Math.max(...notes.map(n=>n.midi));
    if(peak<(diva?73:69))return diva?'gentle':'mix';
    // A long closing melisma and high climaxes use the projected upper register.
    let tail=0;
    for(let i=notes.length-1;i>0&&!notes[i].lyric&&notes[i].lyricWord===notes[i-1].lyricWord;i--)tail++;
    const high=peak>=(diva?77:72)||tail>=3||notes.some(n=>n.climax&&n.midi===peak);
    return diva?(high?'open':'soft'):(high?'belt':'open');
  }
  VV.soulColours=[['auto','Auto · follow genre'],['strongA','Blues · B02 A · full highs'],...['A','B','C','D','E'].map(k=>[k,'Ballad · B01 '+k])];
  VV.soulMode=p=>VV.soulColours.some(([id])=>id===p.soulTone)?p.soulTone:'auto';
  function soulTone(p,notes){
    const mode=VV.soulMode(p),song=SDAW.store.song;
    if(mode!=='auto'&&mode!=='strongA')return mode;
    const blues=mode==='strongA'||/blues/i.test(song.gen?.opts?.genre||song.style||'');
    if(blues)return notes.some(n=>n.midi>=62)?'strongA':'E';
    return ['A','B','C','D','E'][(song.gen?.opts?.seed>>>0)%5];
  }
  VV.popColours=[['auto','Automatic · follow the song'],['pulso','Rhythmic verse'],['dulce','Soft and sweet'],
    ['puente','Bridge · build up'],['contraste','Strong and direct'],['cima','Climax · full voice']];
  VV.popMode=p=>VV.popColours.some(([id])=>id===p.popTone)?p.popTone:'auto';
  function popTone(p,notes){
    const mode=VV.popMode(p);
    if(mode!=='auto')return mode;
    const bar=Math.floor(notes[0].tick/SDAW.barTicks());
    const section=SDAW.store.song.sections?.findLast(s=>s.start<=bar)?.name||'';
    const energy=Math.max(...notes.map(n=>n.energy??.4));
    if(notes.some(n=>n.climax)||energy>=.86)return 'cima';
    if(/pre[- ]?chorus|bridge|build|puente/i.test(section))return 'puente';
    if(/chorus|hook|refrain|coro/i.test(section)&&energy>=.62)return 'contraste';
    if(energy>=.6)return 'puente';
    return Math.max(...notes.map(n=>n.midi))>=64?'dulce':'pulso';
  }
  /** add the group to Library → Synths (once), just before the drum group */
  VV.installLibrary = function () {
    if (typeof CONFIG === 'undefined' || !CONFIG.library || !CONFIG.library.instruments) return;
    const lib = CONFIG.library.instruments;
    if (lib.some(g => g.vozViva)) return;
    const group = { group: CONFIG_VV.library.group, icon: CONFIG_VV.library.icon, vozViva: true, items: VV.items };
    const drums = lib.findIndex(g => g.items.some(it => it.type === 'drums'));
    lib.splice(drums >= 0 ? drums : lib.length, 0, group);
    if (CONFIG.colors && !CONFIG.colors.vocal) CONFIG.colors.vocal = CONFIG_VV.trackColor;
  };
  VV.installLibrary();

  /** track icon (arrange.js defines SDAW.TRACK_ICONS; this file loads after it) */
  if (SDAW.TRACK_ICONS && !SDAW.TRACK_ICONS.vocal) SDAW.TRACK_ICONS.vocal = CONFIG_VV.trackIcon;
  const makeTrack0=SDAW.makeTrack;
  SDAW.makeTrack=function(inst,name){
    const t=makeTrack0.apply(this,arguments);
    if(inst?.engine==='vozviva')t.sendRev=0;
    return t;
  };
  VV.params=t=>{
    const p={...CONFIG_VV.defaults,...t?.params?.vv,voice:VV.singer(t?.params?.vv?.voice).id};
    if(!CONFIG_VV.vowels.some(([key])=>key===p.vowel))p.vowel='a';
    p.expression=clamp(Number.isFinite(p.expression)?p.expression:100,0,100);
    return p;
  };
  // Keep the written choir as a four-part instrument. It never goes through the monophonic D26 renderer.
  VV.choirItem=vowel=>{
    const name=vowel==='o'?'Choir Ooh':'Choir Aah';
    return {name,engine:'gen',type:'synth',source:'Ensemble',params:{gen:SDAW.genPreset(name)}};
  };
  // No auto-save here. The original file is not changed on disk. Migrate the musical part only.
  VV.upgrade=t=>{
    if(!t)return false;
    if(t.plugin||t.sampler?.zones?.length)return false;
    const vv=t.params?.vv;
    if(t.engine==='vozviva'&&vv?.concertChoir){
      const it=VV.choirItem(vv.vowel);
      t.d26Legacy={choir:true,instrument:t.instrument,settings:vv};
      Object.assign(t,{engine:it.engine,type:it.type,instrument:it.name,source:it.source,params:it.params});
      return true;
    }
    if(t.engine==='vozviva'&&Object.hasOwn(VOICE,vv?.voice)){
      // Rename legacy instruments without rewriting personal track names or cached takes.
      if(/^Voz Viva · Rock D26/.test(t.instrument||'')||t.instrument==='Rock D26'||
          (['pablo08','jose08'].includes(vv.voice)&&/ · ES08 [AB]$/.test(t.instrument||'')&&t.instrument!==VV.item(vv.voice).name)){
        const item=VV.item(vv.voice);t.instrument=item.name;t.source=item.source;
      }
      return false;
    }
    const lead=t.engine==='vozviva';
    const oldSynth=t.engine==='gen'&&['Lead Vocal','Female Vocal'].includes(t.params?.gen?.preset);
    if(!lead&&!oldSynth)return false;
    const it=VV.items[0];
    t.d26Legacy={instrument:t.instrument,engine:t.engine,settings:vv||t.params?.gen};
    t.engine=it.engine;t.type=it.type;t.instrument=it.name;t.source=it.source;
    t.params={...t.params,vv:{...it.params.vv,vowel:vv?.vowel||'a'}};
    delete t.params.gen;
    return true;
  };
  VV.upgradeSong=song=>{
    let n=0;for(const t of song.tracks||[]){if(VV.upgrade(t))n++}
    const opts=song.gen?.opts;
    if(opts?.vocals==='singer'&&!Object.hasOwn(VOICE,opts.realisticSinger)){
      if(opts.realisticSinger==='off')opts.lyricsId='off';
      opts.realisticSinger='m26';opts.voice='male';
    }
    if(n)setTimeout(()=>{if(SDAW.store.song===song)SDAW.toast('Updated the vocal parts for Rock Singer · D26. Notes and lyrics were kept. Use Save As for a new copy.')},120);
  };
  let lexicon;
  VV.fetchBankJSON=async name=>{
    if(name!=='english-lexicon.json')throw Error('Unknown English dictionary');
    if(!lexicon)lexicon=new Promise((ok,no)=>{
      const node=document.createElement('script');node.src='js/d26-english.js?v=20';
      node.onload=()=>{node.remove();const data=VV.lexicon;delete VV.lexicon;data?.words?ok(data):no(Error('No English dictionary'))};
      node.onerror=()=>{node.remove();no(Error('Cannot open the English dictionary'))};
      document.head.appendChild(node);
    }).catch(e=>{lexicon=null;throw e});
    return lexicon;
  };
  VV.isTrack = t => !!t && t.engine === 'vozviva';
  const vozTracks = () => ((SDAW.store && SDAW.store.song && SDAW.store.song.tracks) || []).filter(VV.isTrack);

  /* ============================================================= HASHES == */
  /** 53-bit string hash (cyrb53): cache keys and engine seeds */
  function hash53(str, seed = 0) {
    let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
    for (let i = 0; i < str.length; i++) { const ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return 4294967296 * (2097151 & h2) + (h1 >>> 0);
  }

  /* ============================================================ PHRASES == */
  /**
   * A phrase = the engine project + where it sits in the song.
   * notes: [{ start (s), dur (s), midi, vel 0..127, tech: engine technique | 'auto' }]
   * startSec: song time of the first note (s) · firstTick: its whole tick
   */
  function makePhrase(track, notes, startSec, firstTick) {
    const P = VV.params(track), voice = VOICE[P.voice];
    const engineNotes = notes.map((n, i) => ({
      id: 'n' + i,
      midi: n.midi,
      beat: +Math.max(0, n.start - startSec).toFixed(4),
      length: +clamp(n.dur, CONFIG_VV.minNoteSec, CONFIG_VV.maxNoteSec).toFixed(4),
      velocity: +clamp((n.vel || 100) / 127, 0.05, 1).toFixed(3),
      vowel: P.vowel === 'mix' ? CONFIG_VV.mixVowels[i % CONFIG_VV.mixVowels.length] : P.vowel,
      technique: n.tech || 'auto',
      part: P.concertChoir ? ['s','a','t','b'][n.lane-1] || 's' : 'lead',
      lyric: track.lyrics?.enabled !== false ? String(n.lyric || '') : '',
      lyricWord: n.lyricWord || '', lyricKey: n.lyricKey || '', lyricIndex: n.lyricIndex || 0,
      ...(SDAW.latin?.track(track)?{lyricExtend:!!n.lyricExtend,breakBefore:!!n.breakBefore}:{}),
      ...(Number.isFinite(n.energy)?{vocalEnergy:n.energy,vocalClimax:n.climax}: {})
    }));
    if(!track.lyrics?.enabled){
      const names={a:'ah',e:'eh',i:'ee',o:'oh',u:'ooh'};
      engineNotes.forEach((n,i)=>{
        const word=names[n.vowel]||'ah',held=i>0&&engineNotes[i-1].lyricWord===word&&n.beat-engineNotes[i-1].beat-engineNotes[i-1].length<.09;
        if(SDAW.latin?.track(track))n.lyricExtend=held;
        n.lyric=held?'':word;n.lyricWord=word;n.lyricKey=word;n.lyricIndex=0;
      });
    }
    const vibrato = CONFIG_VV.vibrato;
    const vibratos = notes.filter((n, i) => {
      const ending = n.phraseEnd === undefined ? i === notes.length - 1 : n.phraseEnd;
      return n.tech === 'vibrato' || (ending && n.dur >= vibrato.minNoteSec);
    }).map(n => {
      const end = n.start - startSec + Math.min(n.dur, CONFIG_VV.maxNoteSec) + CONFIG_VV.lead;
      return { start: end - Math.min(vibrato.tailSec, n.dur * 0.45), end };
    });
    const controls = Object.assign({}, CONFIG_VV.voiceControls);
    const neuralLyrics = track.lyrics?.language === 'en' && voice.mode !== 'choir' && engineNotes.some(n => n.lyric.trim());
    // The previous preset ID is part of the seed used by the D26 lab. It is data, never a render path.
    const identity = [track.lyrics?.language || 'es', VV.studioSinger(P.voice)?P.voice+'-v1':P.voice==='soul01'?'soul01-v1':P.voice==='p03b'?'p03b-v1':'m25', voice.mode, P.technique, P.room, engineNotes, controls, vibratos];
    if(P.voice==='power01c')identity.push(studioTone(P.voice,notes,P));
    if (neuralLyrics) identity.unshift('approved-neural-1', P.expression);
    const body = JSON.stringify(identity);
    const project = {
      schema: 'voz-viva', version: 1, name: 'ScoreDAW phrase', language: SDAW.latin?.track(track)?'es-419':!track.lyrics?.enabled?'en':track.lyrics?.language || 'es',
      mode: P.concertChoir ? 'choir' : voice.mode, voice: voice.id, vowel: 'auto', technique: P.technique, harmony: 'written',
      tempo: CONFIG_VV.engineTempo, lyricExpression: P.expression,
      seed: 1 + (hash53(body, 7) % 4294967294),            // the same phrase always sounds the same (and is cached)
      controls,
      notes: engineNotes
    };
    if(VV.studioSinger(P.voice))project.popTone=studioTone(P.voice,notes,P);
    if(P.voice==='soul01')project.popTone=soulTone(P,notes);
    if(P.voice==='p03b')project.popTone=popTone(P,notes);
    const last = notes.reduce((m, n) => Math.max(m, n.start + n.dur), startSec);
    return { key: 'vv' + hash53(body).toString(36), project, vibratos: neuralLyrics ? [] : vibratos, dry: !P.room, trackId: track.id, startSec, endSec: last, firstTick };
  }

  /** bars where playback jumps (repeats, alternate endings): a phrase never crosses them */
  function jumpTicks() {
    const a = A(); if (!a || a.patternMode || !a.unfoldBars) return [];
    let order; try { order = a.unfoldBars(); } catch (e) { return []; }
    const B = SDAW.barTicks(), cuts = new Set();
    for (let i = 0; i < order.length; i++) {
      if (i + 1 < order.length && order[i + 1] !== order[i] + 1) cuts.add((order[i] + 1) * B);
      if (i > 0 && order[i - 1] !== order[i] - 1) cuts.add(order[i] * B);
    }
    return [...cuts].sort((x, y) => x - y);
  }

  /** the notes of one track, as the transport would play them (seconds from tick 0) */
  function trackNotes(track, index, td) {
    const a = A(), DYN = a.DYN || {}, notes = [];
    const projected = SDAW.store.trackNotes(track);
    const pattern = a.patternMode ? SDAW.store.selPattern() : null;
    const chosenClip = pattern ? (track.clips.find(c => c.id === SDAW.store.sel.clipId && c.patternId === pattern.id) || track.clips.find(c => c.patternId === pattern.id)) : null;
    const lyricsByNote = new Map(projected.filter(n => !chosenClip || n._clip.id === chosenClip.id).map(n => [
      (chosenClip ? n._ref.start : n.start).toFixed(5) + '|' + n.id, n
    ]));
    const swing = a.swingShift || (() => 0);
    Object.keys(index).map(Number).sort((x, y) => x - y).forEach(tick => {
      (index[tick] || []).forEach(ev => {
        if (!ev.note || !ev.track || ev.track.id !== track.id) return;
        const n = ev.note, tech = n.tech || {};
        let vel = n.dyn ? (DYN[n.dyn] || n.vel) : n.vel;
        if (tech.accent) vel = Math.min(127, (vel || 100) + 25);
        if (tech.ghost) vel = Math.round((vel || 100) * 0.45);
        let dur = (ev.dur || n.dur) * td;
        if (tech.stacc) dur *= CONFIG_VV.staccato;
        const frac = ev.frac || 0;
        let nt = 'auto';
        Object.keys(CONFIG_VV.noteTech).forEach(k => { if (tech[k]) nt = CONFIG_VV.noteTech[k]; });
        const underlay = lyricsByNote.get((tick + frac).toFixed(5) + '|' + n.id) || n;
        notes.push({ tick, lane: n.voice, start: (tick + frac + swing(tick, frac)) * td, dur, midi: clamp(Math.round(n.pitch), 34, 88), vel: vel || 100, tech: nt, energy: Number.isFinite(tech.vocalEnergy)?tech.vocalEnergy:undefined, climax: !!tech.vocalClimax,
          lyric: underlay.lyric || '', lyricWord: underlay.lyricWord || '', lyricKey: underlay.lyricKey || '', lyricIndex: underlay.lyricIndex || 0, lyricExtend:!!underlay.lyricExtend,breakBefore:!!underlay.lyricBreakBefore,lineEnd:!!underlay.lyricLineEnd });
      });
    });
    return notes.sort((x, y) => x.start - y.start || y.midi - x.midi);
  }

  /** a phrase that is too long or has too many notes is cut at its best place (recursively) */
  function splitLong(g) {
    if (g.length < 2) return [g];
    const first = g[0].start;
    let last = first; g.forEach(n => { last = Math.max(last, n.start + Math.min(n.dur, CONFIG_VV.maxNoteSec)); });
    const span = last - first;
    if (g.length <= CONFIG_VV.maxPhraseNotes && span <= CONFIG_VV.maxPhraseSec) return [g];
    // the biggest rest wins (a singer breathes there); without rests, the note nearest the middle
    let best = 1, bestScore = -Infinity, end = g[0].start + g[0].dur;
    const mid = first + span / 2;
    for (let i = 1; i < g.length; i++) {
      const gap = g[i].start - end;
      const score = Math.max(-0.1, gap) * 4 - Math.abs(g[i].start - mid) / Math.max(span, 0.001);
      if (g[i].start > g[i - 1].start + 1e-6 && score > bestScore) { bestScore = score; best = i; }   // never inside a chord
      end = Math.max(end, g[i].start + g[i].dur);
    }
    return splitLong(g.slice(0, best)).concat(splitLong(g.slice(best)));
  }

  /** cut the notes of a track into phrases */
  function buildPlan(track, index, td) {
    const notes = trackNotes(track, index, td), cuts = jumpTicks();
    const boundaries = (SDAW.store.song.sections || []).map(s => s.start * SDAW.barTicks() * td);
    notes.forEach(n => {
      const end = n.start + n.dur;
      const next = notes.find(q => q.start > n.start + 1e-6);
      n.phraseEnd = !next || next.start - end >= CONFIG_VV.vibrato.phraseRestSec ||
        boundaries.some(boundary => Math.abs(boundary - end) <= 0.1);
    });
    const crosses = (from, to) => cuts.some(c => c > from && c <= to);
    // 1. rests and repeat jumps
    const groups = [];
    let cur = null, curEnd = -Infinity;
    const pop=SDAW.latin?.track(track)||['p03b','soul01','arena04f','diva01j','power01c','blues02c'].includes(track.params?.vv?.voice);
    notes.forEach(n => {
      const split=pop&&cur&&(!SDAW.latin?.track(track)||!n.lyricExtend)&&n.lyricIndex===0&&n.start>=curEnd-.005&&
        (cur.at(-1).lineEnd||(!(track.soneo&&SDAW.store.song.gen?.soneo?.version>=2)&&boundaries.some(b=>b>cur.at(-1).start+.001&&b<=n.start+.001)));
      if (!cur || split || n.start - curEnd >= CONFIG_VV.phraseGapSec || crosses(cur[cur.length - 1].tick, n.tick)) { cur = []; groups.push(cur); curEnd = -Infinity; }
      cur.push(n); curEnd = Math.max(curEnd, n.start + n.dur);
    });
    // 2. long phrases at their best rest
    const phrases = [].concat(...groups.map(splitLong)).map(g => makePhrase(track, g, g[0].start, g[0].tick));
    const byFirstTick = {};
    phrases.forEach(p => { (byFirstTick[p.firstTick] = byFirstTick[p.firstTick] || []).push(p); });
    return { trackId: track.id, phrases, byFirstTick, ids: new Set(phrases.map(phraseId)) };
  }
  /** one phrase in one place of the song (the same notes can be sung in several places) */
  function phraseId(ph) { return ph.key + '@' + ph.startSec.toFixed(4); }

  /** plans of every Voz Viva track for the current playback index (memoized) */
  let memo = { index: null, sig: '', plans: {} };
  function plansFor(index, td) {
    const tracks = vozTracks();
    // The playback index is rebuilt after score edits. Compare small fields only between audio ticks.
    const sig = td + '|' + tracks.map(t=>[t.id,t.params?.vv?.voice,t.params?.vv?.popTone,t.params?.vv?.soulTone,t.params?.vv?.powerTone,t.params?.vv?.vowel,t.lyrics?.enabled,t.lyrics?.language,t.d26?.sampleId].join(',')).join('|');
    if (memo.index === index && memo.sig === sig) return memo.plans;
    const plans = {};
    tracks.forEach(t => { plans[t.id] = buildPlan(t, index || {}, td); });
    memo = { index, sig, plans };
    return plans;
  }
  // Full lead only. Pattern preview must never replace the song's master with one pattern.
  VV.labPhrases = function(track) {
    const a=A(), old={index:a.index,patternMode:a.patternMode,audioClips:a.audioClips,patternLen:a.patternLen};
    try { a.patternMode=false;a.rebuildIndex();return buildPlan(track,a.index||{},a.tickDur()).phrases; }
    finally { Object.assign(a,old); }
  };
  VV.phraseProjects=track=>VV.labPhrases(track).map(p=>p.project);
  /* ===================================================== TRANSPORT HOOKS == */
  let runState = null, offlineRun = 0;
  function state() {
    const a = A(), token = a.offline ? 'off' + offlineRun : 'live' + (a.runId || 0);
    if (!runState || runState.token !== token) runState = { token, lastTick: null, lastAt: 0, playing: {}, missing: 0, warned: false };
    return runState;
  }

  /** fade out and stop what a track is singing, from time `at` */
  function stopTrack(st, id, at) {
    const list = st.playing[id]; if (!list || !list.length) return;
    const c = A().ctx, t0 = Math.max(at, c.currentTime);
    list.forEach(p => {
      if (p.end <= t0) return;
      try {
        p.g.gain.cancelScheduledValues(t0);
        // Fade the tail IN the old interval. Never layer a 30 ms fragment from the old word over the loop.
        const start=Math.max(c.currentTime,t0-.004);
        p.g.gain.setValueAtTime(1,start);
        p.g.gain.linearRampToValueAtTime(0,t0);
        p.src.stop(t0);
        const saved=A().active.find(v=>v.src===p.src);if(saved)saved.end=t0;
      } catch (x) { /* already stopped */ }
    });
    st.playing[id] = [];
  }
  VV.onTick = function (tick, at, td) {
    const tracks = vozTracks();
    if (!tracks.length) return;                       // songs without Voz Viva: nothing happens
    const a = A(), st = state();
    const jump = st.lastTick === null || tick !== st.lastTick + 1 || Math.abs(at - (st.lastAt + td)) > 0.004;
    st.lastTick = tick; st.lastAt = at;
    const plans = plansFor(a.index || {}, td);
    tracks.forEach(t => {
      const plan = plans[t.id]; if (!plan) return;
      SDAW.d26.onTick(st,t,plan,jump,tick,at,td,stopTrack);
    });
  };
  VV.whenReady=()=>null; // Prepared before transport, recording and export.
  VV.prepareOffline=async()=>{offlineRun++;runState=null};
  VV.stopAll=()=>{runState=null};
  VV.previewItem=inst=>SDAW.d26.listen(SDAW.makeTrack(inst));
  VV.previewTrack=t=>SDAW.d26.listen(t);
  VV.playNote=(t,pitch)=>SDAW.d26.listen(t,pitch);
  VV.busy=()=>SDAW.d26.busy();
  VV.status=t=>{
    const total=VV.labPhrases(t).length,ready=SDAW.d26.fresh(t)?total:0;
    return {total,ready,pending:total-ready,failed:0};
  };
  VV.diagnose=()=>({tracks:vozTracks().map(t=>({name:t.name,voice:VV.params(t).voice,phrases:VV.status(t)})),
    workers:0,singing:VV.busy()?[{engine:SDAW.d26.activeSinger()}]:[],busy:+VV.busy(),queued:0,workerFailures:0,renderMode:'Local singers',local:SDAW.d26.available()});
  // Instrument changes must end a running take, including when switching away from D26.
  SDAW.bus?.on('change',()=>{
    if(!runState||A().offline||!A().ctx)return;
    for(const id of Object.keys(runState.playing)){
      const t=SDAW.store.track(id);
      if(!SDAW.d26.is(t)||!t.d26?.sampleId)stopTrack(runState,id,A().ctx.currentTime);
    }
  });
  SDAW.bus?.on('songLoaded',()=>{runState=null;memo={index:null,sig:'',plans:{}}});
  VV.inspectorRows=t=>{
    const el=SDAW.el,P=VV.params(t);
    const vowel=el('div',{class:'insp-row'},[el('span',{},'Vowel'),
      el('select',{'aria-label':'Singer vowel',onchange:ev=>SDAW.store.mutate('Singer vowel',()=>{t.params.vv.vowel=ev.target.value})},
        CONFIG_VV.vowels.map(([value,name])=>el('option',{value,selected:P.vowel===value?true:null},name)))]);
    return [
      el('div',{class:'insp-row'},[el('span',{},'Singer'),VV.singerSelect(P.voice,id=>VV.setSinger(t,id),'Track singer',null,SDAW.latin?.track(t)?'es-419':'en')]),
      VV.guide(P.voice),
      ...SDAW.backingVocals.info(t),
      SDAW.d26.panel(t),
      ...(!t.lyrics?.enabled?[vowel]:[]),
      ...(SDAW.lyrics?SDAW.lyrics.inspectorRows(t):[]),
      ...(SDAW.vocalArc?SDAW.vocalArc.rows(t):[])
    ];
  };
})(window.SDAW);
