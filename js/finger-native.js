/* ScoreDAW model adapter. One guitar, editable voices, real song ticks.
   No external player, hidden backing instrument or detached audio file. */
(function(D){
'use strict';
const F=D.fingerstyle, SG=D.songgen,AG=D.autogen;
const types={I:'intro',A:'verse',V:'verse',B:'bridge',D:'bridge',S:'solo',R:'chorus',C:'outro'};
const role={intro:'I',verse:'A',pre:'B',bridge:'B',solo:'S',chorus:'R',outro:'C'};
const makeSection=s=>({id:D.uid('s'),name:s.name,start:s.start,length:s.length,
 color:AG.CONFIG.sectionColors[s.type]||AG.CONFIG.sectionColors.part,fingerPart:s.kind});
// Remember only hashes of contours in the local profile. Manual idea
// numbers bypass this step for exact repeatability. Do not penalise the
// identical theme when a player asks for a particular lead sheet.
const historyKey='scoredaw.fingerstyle.ideas.v1',remembered=new WeakMap();
let recent;
function history(){
 if(!recent){
  try{const rows=JSON.parse(localStorage.getItem(historyKey)||'[]');
    recent=Array.isArray(rows)?rows.filter(Array.isArray).slice(-4096):[];
  }catch{recent=[]}
 }
 return recent;
}
function print(plan,bars){
 const hash=D.autogen.util.hash,theme=plan.sections.find(x=>x.kind==='A');
 const block=(from,n,melody=false)=>{
  const flat=bars.slice(from,from+n).flatMap((bar,i)=>bar.filter(x=>!melody||!x.voice)
    .map(x=>[x.pitch,i*plan.B+x.start,x.voice]));
  if(!flat.length)return 0;
  return hash(flat.map(x=>[x[0]-flat[0][0],x[1],x[2]].join('.')).join(','));
 };
 const core=plan.sheetId?plan.sections.find(x=>x.kind==='B'||x.kind==='S')||theme:theme;
 // Four phrase windows. Quantise intervals into contour, including a
 // separate category for leaps. Match either rhythm + contour or the
 // full intervals independent of tempo, octave, and tonic.
 const phrase=Array.from({length:4},(_,j)=>{
   const line=bars[core.start+j].filter(n=>n.voice===0);
   if(line.length<2)return [0,0];
   const delta=line.slice(1).map((n,i)=>n.pitch-line[i].pitch);
   const shape=delta.map(x=>Math.sign(x)*(Math.abs(x)>3?2:1));
   const rhythm=line.map(n=>Math.round(n.start*48/plan.B));
   return [hash(rhythm.join('.')+'|'+shape.join('.')),hash(delta.join('.'))];
 });
 return [plan.o.seed,block(0,3),block(core.start,4,true),block(bars.length-3,3),
   block(core.start,2,true),block(core.start+2,2,true),...phrase.flat()];
}
function resembles(old,sign,quoted){
 if(old[2]===sign[2]||old[4]===sign[4]&&old[5]===sign[5]||
    !quoted&&(old[1]===sign[1]||old[3]===sign[3]))return true;
 let similar=0;
 for(let j=6;j<14;j+=2){
  if(sign[j]&&(old[j]===sign[j]||old[j+1]===sign[j+1]))similar++;
 }
 return similar>=3;
}
F.fresh=function(genre,type,previous){
 let option;
 const recent=history();
 for(let pass=0;pass<14;pass++){
  const seed=SG.newSeed();
  if(previous?.seed===seed||recent.some(x=>x[0]===seed))continue;
  option=previous?{...previous,seed}:F.defaults(genre,seed,type);
  if(!recent.length)return option;
  const plan=F.plan(option),sign=print(plan,F.compose(plan));
  if(!recent.some(old=>resembles(old,sign,plan.sheetId)))return option;
 }
 return option||F.defaults(genre,SG.newSeed(),type);
};
F.remember=function(song){
 const sign=remembered.get(song);if(!sign)return;
 const list=history();if(list.some(x=>x[0]===sign[0]))return;
 list.push(sign);if(list.length>4096)list.shift();
 try{localStorage.setItem(historyKey,JSON.stringify(list))}catch{}
};
const isFP=g=>D.STYLES[g]?.fingerstyle===true;
function write(song,t,plan,sections,opts={}){
 const parts=F.compose(plan),B=plan.B,cache=new Map();
 if(!opts.trackId)remembered.set(song,print(plan,parts));
 let bars=0,first;

 for(const sec of sections){
  for(let b=sec.start;b<sec.start+sec.length&&b<parts.length;b++){
   const start=b*B;
   if(opts.mode==='empty'&&t.clips.some(c=>c.start<start+B&&c.start+c.len>start))continue;
   if(opts.trackId){
    D.store.carve(t,start,B);
   }
   const notes=parts[b];
   if(opts.techniques===false)notes.forEach(n=>n.tech={});
   if(opts.introRest&&sec.type==='intro'&&b===sec.start)continue;
   const key=opts.link?JSON.stringify(notes):b;
   let pat=cache.get(key);
   if(!pat){
    pat=D.makePattern('notes',sec.name+' · '+(b-sec.start+1),B,sec.color||AG.CONFIG.sectionColors[sec.type]);
    pat.notes=notes.map(n=>({id:D.uid('n'),...n}));
    song.patterns.push(pat);
    cache.set(key,pat);
   }
   t.clips.push({id:D.uid('clp'),kind:'pattern',patternId:pat.id,start,len:B});
   first=first||pat;
   bars++;
  }
 }
 t.clips.sort((a,b)=>a.start-b.start);
 if(opts.trackId){
  // User patterns may also be referenced by other clips, the pool, or another track.
  AG.lastCount={bars,patterns:cache.size};
  if(first)D.store.sel.patternId=first.id;
 }
 return bars;
}
F.song=function(opts){
 const defaults=F.defaults(opts.genre,opts.seed,opts.songType);
 const o={...defaults,...opts,songType:defaults.songType,seed:defaults.seed};
 const p=F.byId[o.songType];
 if(!p.meters.includes(o.meter))o.meter=p.meters[0];
 if(!SG.RIG_ITEMS[o.model])o.model=p.tone;
 o.tracks={lead:{on:true,inst:SG.RIG_ITEMS[o.model],fx:'Room'}};
 const plan=F.plan(o),song=D.store.newSong();
 const sheet=D.fingerLibrary.sheets[plan.sheetId];
 const meta={profile:p.id,edition:plan.sheetId||null,climax:plan.climax,emotion:plan.emotion,
  transformation:plan.movement,intro:plan.intro,source:sheet?.title||null,credit:sheet?.credit||null};
 Object.assign(song,{title:(sheet?sheet.title+' · '+p.group:p.tunes?p.group+' · Original':p.name)+' · '+o.seed,
  style:o.genre,bars:plan.bars,tempo:o.tempo,key:D.NOTE_NAMES[o.key],scale:o.mode,timeSig:plan.ts,
  keyFixed:true,swing:p.swing,swingGrid:8,vocals:null,sections:plan.sections.map(makeSection),
  chords:plan.changes,gen:{by:'songgen',v:1,seed:o.seed,opts:D.deepCopy(o),fingerstyle:meta}});
 if(D.legends)D.legends.lastHero=null;
 const prev=D.store.song;
 try{
  D.store.song=song;
  const sp=SG.styleOf(o).tracks[0];
  const t=SG.makeTrackFor({...sp,guitarEngine:'rig',name:'Fingerstyle · '+p.name},SG.RIG_ITEMS[o.model]);
  if(t.engine==='rig'&&o.model==='hollow'&&!o.preset&&D.jazzStudio?.tones){
    const tone=D.jazzStudio.tones()[p.id==='jazz_balada'?3:p.art==='octave'?1:0];
    D.guitarRig.setDiff(t,{...tone.diff,output:9},o.model); t.rigFx=tone.name;
  }
  if(o.preset&&t.engine==='rig'){
    const preset=D.artistTones?.list.find(x=>x.id===o.preset&&x.model===o.model);
    if(preset)D.artistTones.apply(t,preset);
  }
  song.tracks.push(t);
  write(song,t,plan,song.sections);
  D.mixBalance?.plan(song,[sp]);
  // Solo arrangements have no rhythm section to mask a soft bass or a
  // hard attack. Keep the rig controls and the normal lead fader independent.
  const soloTrim={nylon:0,steel:1,hollow:16.5}[o.model];
  if(t.mixLevel&&!o.preset&&t.engine==='rig'&&soloTrim!=null)t.mixLevel.trim=soloTrim;
  return D.guitarPlay.finish(song);
 }finally{D.store.song=prev}
};
F.canWrite=(song,t,opts)=>t?.type==='guitar'&&isFP(opts.style)&&
 ['auto','melody','style',undefined,null].includes(opts.role)&&(!opts.play||opts.play==='style');
F.rewrite=function(song,track,opts,sections){
 const B=D.barTicks(song),saved=song.gen?.opts;
 const same=saved?.genre===opts.style;
 const original=same?saved:null,seed=opts.seed||saved?.seed||1;
 const base=F.defaults(opts.style,seed,opts.fingerProfile||original?.songType);
 const o={...base,...(original||{}),songType:base.songType,seed,tempo:song.tempo,
   meter:song.timeSig.join('/'),key:D.noteIndex(song.key),mode:song.scale,
   complexity:opts.complexity??original?.complexity??base.complexity,
   density:opts.density??original?.density??base.density};
 if(original?.songType!==o.songType)o.source=base.source;
 // Regenerating a section honours the player's chord edits and the actual form,
 // including imported bars. Keep the chosen local theme across new ideas.
 o.tune=original&&song.gen.fingerstyle?.edition;
 const plan=F.plan(o),source=plan.rows;
 plan.B=B;plan.bars=song.bars;plan.rows=[];
 plan.climax=Math.min(song.bars-1,song.gen?.fingerstyle?.climax??Math.floor(song.bars*.78));
 const changes=(song.chords||[]).filter(c=>D.parseChord(c.name)).sort((a,b)=>a.tick-b.tick);
 let at=0,ch=null;
 for(let b=0;b<song.bars;b++){
  const s=song.sections.find(x=>b>=x.start&&b<x.start+x.length)||sections.find(x=>b>=x.start&&b<x.start+x.length);
  const section=sections.find(x=>b>=x.start&&b<x.start+x.length);
  const as=opts.sectionAs?.[section?.key];
  const k=role[as]||s?.fingerPart||role[s?.type]||'A';
  const i=b-(s?.start||0),n=s?.length||song.bars;
  const ref=source.find(x=>x.k===k&&x.i===i)||source[b%source.length];
  while(at<changes.length&&changes[at].tick<=b*B)ch=changes[at++].name;
  const grid=[ch||ref.grid[0]],times=[0];
  while(at<changes.length&&changes[at].tick<(b+1)*B){
   times.push(changes[at].tick-b*B);grid.push(ch=changes[at++].name);
  }
  const lock=ref.k===k&&ref.i===i&&ref.n===n&&same;
  plan.rows.push({...ref,b,k,i,n,grid,times,mel:lock?ref.mel:null,pickup:lock?ref.pickup:null});
 }
 return write(song,track,plan,sections.map(s=>({...s,type:s.type||types[s.fingerPart]})),{...opts,trackId:track.id});
};
})(SDAW);
