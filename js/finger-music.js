/* Fingerstyle Guitar · melodic development and two-hand arrangement.
   Compose in an abstract register first. A second pass chooses strings for
   all voices together, before ScoreDAW's shared anatomical check. */
(function(D){
'use strict';
const F=D.fingerstyle,{pc}=F,clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
const uniq=a=>[...new Set(a)].sort((a,b)=>a-b);
const smooth=(a,b,t)=>a+(b-a)*t;
function near(target,pcs,l=54,h=79){
 let best=l,cost=Infinity;
 for(const v of pcs){
  for(let n=pc(v)+12*Math.ceil((l-pc(v))/12);n<=h;n+=12){
   const d=Math.abs(n-target);
   if(d<cost){best=n;cost=d}
  }
 }
 return best;
}
function theme(r,p,o){
 // A directed cell, its answer and a recognisable leap. Use short steps
 // after a leap. Changing the seed changes intervals AND metrical placements.
 const turn=r.pick([1,-1]),hook=r.pick([2,3,4,-3,-2]),gap=r.int(1,3);
 const notes=[0],direction=r.chance(.5)?1:-1;
 let dir=direction;
 for(let i=1;i<18;i++){
  if(i===gap)dir=Math.sign(hook);
  else if(i===gap+1||r.chance(.35))dir*=-1;
  let d=i===gap?hook:dir*r.pick([1,1,1,2,2,3]);
  if(notes.at(-1)+d>6||notes.at(-1)+d< -5){dir*=-1;d=-Math.sign(notes.at(-1))*r.pick([1,2])}
  notes.push(notes.at(-1)+d);
 }
 const grid=o.meter==='12/8'?12:o.meter==='2/4'?4:o.meter==='4/4'?8:6;
 const cell=(i)=>{
  let taps=uniq([...p.top[i%p.top.length]].map(Number).filter(v=>v<grid));
  const free=Array.from({length:grid},(_,j)=>j).filter(j=>j>0&&!taps.includes(j));
  if(taps.length>3&&r.chance(.66))taps.splice(r.int(1,taps.length-2),1);
  if(free.length&&r.chance(.72))taps.push(r.pick(free));
  if(i===0&&(!taps.includes(0)&&r.chance(.7)))taps.push(0);
  return uniq(taps);
 };
 return {notes,turn,accent:r.int(1,4),octave:r.int(-2,2),cells:[cell(0),cell(1),cell(0),cell(1)]};
}
function harmony(row,t,B){
 const raw=row.grid[row.times?row.times.findLastIndex(x=>x<=t+.001):Math.min(row.grid.length-1,Math.floor((t+.01)*row.grid.length/B))];
 return D.parseChord(raw)||D.parseChord(row.grid[0]);
}
function pulse(plan,row){
 const {emotion,climax}=plan,{k,i,n,b}=row;
 const lift=Math.max(0,1-Math.abs(b-climax)/(b>climax?2.7:5.5));
 const phr=[-.04,.05,.12,-.05][i%4];
 const dyn={I:.27,A:.48,V:.62,B:.46,S:.76,D:.32,R:.61,C:.42}[k];
 const energy=clamp(dyn+phr+.08*i/n+.39*lift+(emotion==='fire'?.07:emotion==='yearning'?-.08:0)+(b===climax?.1:0),.14,1);
 return {lift,energy,peak:b===climax};
}
F.energy=pulse;
function treble(plan,row,state,r,dyn){
 const {B,o,p,movement,emotion}=plan,{i,b,n,k,local}=row,{lift,peak,energy}=dyn;
 const max=Math.min(79,64+o.cap),lo=55;
 const a=k==='B'||k==='D'?state.B:state.A, pos=i%4;
 const call=(k==='A'||k==='R'||k==='V')&&i<2;
 const close=i===n-1||pos===3, final=k==='C'&&i===n-1;
 const out=[],at=(t,pitch,v,extra)=>out.push({t,pitch,v,...extra});
 let cap=B;
 const pickup=row.pickup;
 if(pickup)cap=Math.max(0,B-pickup.reduce((n,x)=>n+x[1],0));
 if(row.mel){
  let t=0;
  for(const [m,d] of row.mel){
   if(m!=null&&t<cap-.02){
    let note=m+row.transpose;
    while(note>max)note-=12;
    while(note<51)note+=12;
    at(t,note,0,{fixed:true,dur:Math.min(d,cap-t)});
   }
   t+=d;
  }
 }else if(final){
  at(0,near(65+state.A.octave,[o.key],lo,max),1,{dur:B,last:true});
 }else{
  const root=local.key, blues=p.harmony.includes('blues');
  let steps=F.scale(local);
  if(blues)steps=[0,3,5,6,7,10];
  else if(['island','folk'].includes(p.harmony)&&o.mode==='major'&&!o.scale)steps=[0,2,4,7,9];
  const palette=steps.map(x=>root+x);
  const rising=energy>.67;
  const arc={I:-3,A:-1,V:1,B:-3,S:2,D:-4,R:1,C:-3}[k];
  const band=clamp(66+a.octave+arc+lift*5+(pos===2?2:0)+(emotion==='bright'?2:0),60,max-2);
  let cell=a.cells[pos].map(x=>x*2).filter(x=>x<cap);
  const first=i===0||pos===0;
  if(k==='I'&&plan.intro==='bass'&&!i)cell=r.pick([[B/2,B-4,B-2],[B-4,B-2],[B/2,B-2]]);
  if(k==='I'&&plan.intro==='rubato')cell=i%2?[0,B/2,B-2]:r.pick([[0,Math.round(B*.66)],[0,B/2-2,B-2],[2,B/2,B-3]]);
  if(k==='I'&&plan.intro==='cascade')cell=[0,4,8,12,16,20].filter(x=>x<cap);
  if(k==='C')cell=r.pick([[0,2,Math.floor(B/2),B-4],[0,B/2-2,B/2,B-2],[0,B/2,B-3,B-1]]);
  if(emotion==='yearning'&&cell.length>=4&&b%4===1)cell.splice(1,1);
  if(emotion==='fire'&&B>=12&&pos===2&&o.complexity>.56)cell.push(B-1);
  if(emotion==='lyric'&&close)cell=cell.filter(x=>x<=B*.72);
  if(k==='S'||k==='V'&&!call||k==='B'&&pos===2){
   if(r.chance(.56))cell=cell.map((x,j)=>j&&r.chance(.4)?x-1:x);
   if(r.chance(.75))cell.push(r.int(0,B/2-1)*2);
  }
  if(p.art==='tremolo'&&k!=='I'&&k!=='C')cell=Array.from({length:B},(_,j)=>j).filter(j=>j%4);
  else {
   if(o.density<.55||k==='D'||(close&&!rising))cell=cell.filter((_,j)=>j%2===0||j===cell.length-1);
   if(p.art==='stop'&&pos===3)cell=cell.filter(t=>t<B*.6);
   if(peak)cell=[0,...cell.filter(t=>t>B*.42)];
   else if((!call||k==='V')&&o.complexity>.52&&o.tempo<169&&B>=12&&
        (b===plan.climax-1||k==='S'&&pos===2||p.art==='picado'&&pos===1||(!close&&r.chance(o.complexity*.21)))){
     const start=B-(o.tempo<116&&o.complexity>.7?6:4);
     cell=[...cell.filter(t=>t<start),...Array.from({length:B-start},(_,j)=>start+j)];
   }
   if(close&&k!=='S'&&r.chance(.69))cell=cell.filter(t=>t<B-2);
   if(first&&(!cell.length||cell[0]>2)&&!(k==='I'&&plan.intro==='bass'))cell.unshift(0);
  }
  cell=uniq(cell.filter(t=>t>=0&&t<cap));
  if(!cell.length&&cap>0)cell=[0];
  let last=state.prev||band;
  const initial=(k==='I'&&plan.intro==='echo')||call;
  const direction=(k==='V'&&movement==='invert'||pos===2&&a.turn===-1)?-1:1;
  let runDir=b===plan.climax-1?1:(r.chance(.5)?1:-1);
  for(let j=0;j<cell.length;j++){
   const t=cell[j],ch=harmony(row,t,B),tones=ch.intervals.map(x=>ch.root+x);
   let index=(j+pos*4)%a.notes.length;
   if(k==='V'&&movement==='mirror')index=a.notes.length-index-1;
   if(k==='S')index=(index+i*2)%a.notes.length;
   const degree=direction*a.notes[index],stride=steps.length;
   const rel=steps[(degree%stride+stride)%stride]+12*Math.floor(degree/stride);
   const offset=(i>=4&&movement==='sequence'?2:0)+(k==='V'&&movement==='answer'?2:0);
   let target=band+rel*.92+offset;
   const strong=j===0||t===0||t===B/2||close&&j===cell.length-1;
   const quick=j&&t-cell[j-1]===1;
   if(quick&&p.art!=='tremolo'){
    if(last>max-2)runDir=-1;
    if(last<=lo+2)runDir=1;
    target=last+runDir*1.85;
   }else if(!initial||j)target=smooth(target,last,strong?.14:.28);
   let pitch=near(target,strong?tones:palette,lo,max);
   if(p.art==='tremolo'&&t%4>1&&out.length)pitch=out.at(-1).pitch;
   else if(p.art==='riff'&&pos%2===0&&j===2)pitch=out[0].pitch;
   else if((p.art==='bebop'||p.art==='slide')&&!strong&&cell[j+1]%4===0&&r.chance(.45))
      pitch=clamp(near(target,tones,lo,max)-1,lo,max);
   else if(last===pitch&&!strong) pitch=near(pitch+(pitch>band?-2:2),palette,lo,max);
   if(peak&&!j)pitch=near(Math.min(max,emotion==='yearning'?74:77),tones,lo,max);
   if(b===plan.climax-1&&j>=cell.length-3&&p.art!=='tremolo'){
    const next=harmony(plan.rows[b+1],0,B),peaktone=near(Math.min(max,emotion==='yearning'?74:77),next.intervals.map(x=>next.root+x),lo,max);
    pitch=near(peaktone-(cell.length-j)*1.84,strong&&j<cell.length-1?tones:palette,lo,max);
   }
   if(close&&j===cell.length-1&&!peak&&b!==plan.climax-1&&p.art!=='tremolo')pitch=near(band-2,tones.slice(0,3),lo,max);
   // Preserve the leap at the crest, then recover by step. Avoid octave
   // breaks between unrelated phrase cells, especially on fast subdivisions.
   if((j||state.prev)&&!final&&Math.abs(last-pitch)>(peak&&j===1?4:quick?5:8)&&!(peak&&!j)){
    const radius=peak&&j===1?4:quick?5:7;
    const low=Math.max(lo,last-radius),high=Math.min(max,last+radius);
    if(high>=low)pitch=near(pitch,strong?tones:palette,low,high);
   }
   at(t,pitch,(j===a.accent?4:0)+(quick?-4:0)+(strong?4:0),{fast:quick});
   last=pitch;
  }
 }
 if(pickup){
  let t=cap;
  for(const [m,d] of pickup){if(m!=null&&t<B)at(t,m+row.transpose,-3,{dur:Math.min(d,B-t),fixed:true});t+=d}
 }
 if(out.length)state.prev=out.at(-1).pitch;
 return out;
}
// Bass patterns have their own timing. The last letter in each pair selects
// a root, fifth, third, step into the next bass, or a sustained pedal.
const bassLines={
 root:'0r4f 0r6n',line:'0r4t7n 0r4f6n',pulse:'0r2t4f6t 0r2f4t6n',
 walk:'0r2t4f6n 0r2f4t6n',skip:'0r4f 0r4t',travis:'0r2f4r6t 0r2t4f6t',
 stride:'0r4f 0r4t',stomp:'0r2r4f6r 0r2r4r6f',shuffle:'0r3f4r7s 0r2f4s6f',
 boogie:'0r1f2s3f4r5f6s7n 0r1t2f3s4r5s6f7t',slow:'0r3t6f9n 0r3f6t9n',
 pedal:'0p4f 0p6n',drone:'0p4p 0p4f',waltz:'0r 0r5n',jig:'0r3f 0r3t',
 bossa:'0r3f4f7n 0r3t4f',samba:'0r3f4t7n 0r3t4f7n',bolero:'0r3f6t 0r4f7n',
 bachata:'0r2t4f6n 0r2f4r6t',milonga:'0r3f6t 0r3t6n',cadence:'0r4f 0r2t',
 rumba:'0r3f6r 0r4f7n',tumbao:'0r3f6a 3f6a',cha:'0r3f4t6a 0r3t6a',pompe:'0r4f 0r4t',
 polka:'0r2f 0r2t'
};
function thumb(plan,row,r){
 const {B,o,p,rows}=plan,{i,k,n,b}=row;
 let pattern=p.thumb;
 if(B===12&&!['bossa','cadence','waltz','jig','pedal','drone','line'].includes(pattern))pattern=o.meter==='6/8'?'jig':'waltz';
 if(k==='I'&&plan.intro==='bass')pattern='walk';
 if(B===12&&p.thumb==='root')pattern='line';
 if(k==='D')pattern='pedal';
 let src=bassLines[pattern].split(' ')[i%2];
 if(pattern==='line'&&B===12)src=i%2?'0r6f10n':'0r8t';
 if(k==='I'&&i===0&&plan.intro==='bass')src=r.pick(['0r2t4f6n','0r3t4f6n','0r2f4t6n']);
 if(k==='V'&&pattern==='waltz')src=i%2?'0r4t':'0r5n';
 if(k==='C'&&i===n-1)src='0r';
 if(pattern==='cadence')src=['0r4f','4r','2r','0r4f'][i%4];
 if(o.complexity<.4&&src.length>4)src=src.slice(0,2)+src.slice(4,6);
 if(k==='S'&&pattern==='line')src='0r2t4f6n';
 const notes=new Map();
 for(const [,slot,role] of src.matchAll(/(\d)([a-z])/g))if(+slot*2<B)notes.set(+slot*2,role);
 if(!notes.size)notes.set(0,'r');
 row.grid.slice(1).forEach((_,j)=>notes.set(row.times?.[j+1]??Math.round((j+1)*B/row.grid.length),'r'));
 const next=D.parseChord(rows[b+1]?.grid[0]||row.grid[0]);
 return [...notes].sort((a,b)=>a[0]-b[0]).map(([t,role],j)=>{
  const ch=harmony(row,t,B),rt=ch.root;
  if(!j&&role==='r'&&r.chance(.17)&&i%4&&k!=='C'&&!row.mel&&pattern==='line')role='t';
  return {t,tone:pc({r:ch.bass??rt,t:rt+ch.intervals[1],f:rt+ch.intervals[2],p:row.local.key,
   n:next.root+(pc(next.root-rt)>6?1:-1),a:next.root,s:rt+9}[role]),role};
 });
}
function accents(p,b,t,B){
 if(p.art==='compas'){
  const beat=((b%4)*3+t/4)%12;
  return (p.id==='bulerias'?[0,3,6,8,10]:[2,5,7,9,11]).includes(beat);
 }
 if(p.harmony==='clave'||p.art==='montuno')return (b%2?[4,8]:[0,6,12]).includes(t);
 if(p.art==='hemiola')return b%2?t%6===0:t%4===0;
 return t===0||t===B/2;
}
function events(plan,row,state){
 const {o,p,B,rand,emotion}=plan,{b,i,k,n}=row;
 const r=rand('bar'+b),dyn=pulse(plan,row),{energy,peak}=dyn;
 const top=treble(plan,row,state,r,dyn),bass=thumb(plan,row,r);
 const final=k==='C'&&i===n-1,art=p.art,map=new Map();
 function get(t){if(!map.has(t))map.set(t,{t,ch:harmony(row,t,B)});return map.get(t)}
 const strength=60+energy*41+(emotion==='fire'?3:0);
 const vel=t=>Math.round(strength+(accents(p,b,t,B)?6:0)+r.int(-3,3)+(peak?4:0));
 top.forEach((a,j)=>{
  const d=Math.min(top[j+1]?.t-a.t||B-a.t,a.dur||B);
  const tech={};
  if(!a.fixed&&d>=5&&r.chance(.18+energy*.24)&&!final)tech.vib=true;
  if((art==='slide'||art==='blue')&&j===0&&r.chance(.48)&&o.complexity>.42)tech.slide='inBelow';
  if((art==='pompe'||art==='stop')&&!a.fixed&&d>=2&&j%2)tech.stacc=true;
  get(a.t).top={...a,dur:d,vel:vel(a.t)+a.v-(final?9:0),tech};
 });
 bass.forEach((a,j)=>{
  const d=(bass[j+1]?.t-a.t||B-a.t);
  const mute=['travis','pompe','stomp','stride','boogie'].includes(p.thumb)&&!final;
  get(a.t).bass={...a,dur:d,vel:vel(a.t)-15+(a.t?0:3),tech:mute?{pm:true}:{}};
 });
 const brush=['brush','compas','pompe','stop','dance'].includes(art);
 const full=['shell','octave','thirds','gospel','fourth','son'].includes(art);
 let taps=[...p.inner[i%p.inner.length]].map(t=>+t*2).filter(t=>t<B);
 if(art==='tremolo')taps=[];
 if(art==='hemiola')taps=i%2?[0,6]:[0,4,8];
 if(art==='compas')taps=[0,4,8].filter(t=>accents(p,b,t,B));
 if(['cascade','roll'].includes(art)||k==='I'&&plan.intro==='cascade'){
   taps=Array.from({length:B/2},(_,j)=>2*j).filter(t=>!map.get(t)?.top);
 }
 if(o.meter==='12/8')taps.push(14,16,20,22);
 if((art==='cascade'||p.id==='barroco_preludio')&&o.complexity>.66&&o.tempo<118&&
    k!=='I'&&k!=='D'&&i%4!==3&&!peak){
   const lane=row.b%3===0?1:3;
   for(let beat=0;beat<B;beat+=4)if(!map.get(beat+lane)?.top&&beat+lane<B)taps.push(beat+lane);
 }
 if(o.density>.65&&o.tempo<138&&o.complexity>.6&&k==='V'&&art!=='tremolo'){
  for(let t=2;t<B;t+=4)if(!map.get(t)?.top)taps.push(t);
 }
 if(!final)for(const t of uniq(taps.filter(x=>x<B))){
   const e=map.get(t);
   if(k==='D'&&t>0&&r.chance(.55)||art==='stop'&&i%4===3&&t>B*.58)continue;
   if(e?.top?.fast||r.chance((1-o.density)*.68))continue;
   get(t).voices=(brush||full&&energy>.65)&&o.complexity>.47?2:1;
 }
 if(!final)for(const a of top){
  const e=get(a.t);
  if((peak&&a===top[0])||(full&&a.dur>=2&&r.chance(o.density))||
   (a.t===0&&i%4===0&&art!=='tremolo'))e.voices=full&&o.complexity>.53?2:1;
 }
 if(final)get(0).voices=2;
 // Preserve the tune on top. Re-articulate its long notes from below.
 const seq=[...map.values()].sort((a,b)=>a.t-b.t);
 for(let j=0;j<seq.length;j++){
  const e=seq[j];
  e.vel=vel(e.t)-(e.t%2?25:19);
  e.brush=(brush||final||peak&&j===0)&&e.voices>0;
  e.len=final?B:Math.min(B-e.t,brush?2:art==='cascade'||art==='chime'?5:3);
 }
 return seq;
}

// Joint search over string assignments for bass + melody. Inner notes may
// release to keep the outer voices. Keep open strings out of the stretch test.
const tune=()=>CONFIG.guitar.tuning;
function positions(o,pitch,min,max,octaves){
 const out=[];
 for(let string=min;string<=max;string++){
  const open=tune()[string];
  for(let fret=octaves?pc(pitch-open):pitch-open;fret>=0&&fret<=o.cap;fret+=octaves?12:100){
   out.push({pitch:open+fret,string,fret});
  }
 }
 return out;
}
function fit(a,n,reach){
 if(!n)return true;
 if(a.length>=4)return false;
 for(const x of a)if(x.pitch===n.pitch||x.string===n.string||x.fret&&n.fret&&Math.abs(x.fret-n.fret)>reach)return false;
 return true;
}
function choose(o,p,e,ring,state){
 const highs=e.top?positions(o,e.top.pitch,1,5,false):[null];
 if(!highs.length)highs.push(...positions(o,e.top.pitch,1,5,true));
 const lows=e.bass?positions(o,e.bass.tone,0,3,true):[];
 if(e.bass)for(const tone of [e.ch.root,e.ch.root+e.ch.intervals[2],e.ch.root+e.ch.intervals[1]]){
  if(pc(tone)!==e.bass.tone)lows.push(...positions(o,tone,0,2,true));
 }
 lows.push(null);
 let best,price=Infinity;
 for(const hi of highs)for(const low of lows){
   if(hi&&low&&(low.pitch>=hi.pitch-3||low.string>=hi.string||!fit([hi],low,o.reach)))continue;
   const hand=[hi,low].filter(Boolean);
   let cost=0;
   for(const x of hand)cost+=x.fret?Math.abs(x.fret-state.pos)*.4+x.fret*.07:-.65;
   if(low){
    const diff=pc(low.pitch-e.ch.root);
    cost+=(pc(low.pitch)===e.bass.tone?0:diff===0?6:diff===7?9:13)+
      Math.abs(low.pitch-(state.lastBass||46))*.19+Math.max(0,low.pitch-52)*.8;
    if(p.thumb==='travis'&&state.lastString===low.string)cost+=2.2;
   }else if(e.bass)cost+=35;
   if(hi){
    cost+=Math.abs(e.top.pitch-hi.pitch)*2;
    if(state.treble?.string===hi.string&&Math.abs(state.treble.pitch-hi.pitch)<=3)cost-=.85;
   }
   for(const x of ring)if(!fit(hand,x,o.reach))cost+=x.voice===0&&!hi?16:x.voice===1&&!low?4:.5;
   if(cost<price){best={hi,low,hand};price=cost}
 }
 return best;
}
function fret(plan,row,state){
 const {B,o,p}=plan,seq=events(plan,row,state),r=plan.rand('touch'+row.b);
 const out=[];let ring=[];
 for(const e of seq){
  ring=ring.filter(x=>x.start+x.dur>e.t+.001);
  const {hi,low,hand}=choose(o,p,e,ring,state);
  for(const x of ring.sort((a,b)=>a.voice-b.voice)){
   if(!fit(hand,x,o.reach))x.dur=e.t-x.start;
   else hand.push(x);
  }
  ring=ring.filter(x=>x.start+x.dur>e.t+.001);
  const struck=[];
  const hit=(n,voice,x)=>{
    const note={...n,voice,start:e.t,dur:x.dur,vel:clamp(x.vel,31,120),tech:{...x.tech}};
    struck.push(note);ring.push(note);out.push(note);return note;
  };
  if(hi){
   const note=hit(hi,0,e.top),last=state.treble;
   if(last&&last.string===note.string&&Math.abs(last.pitch-note.pitch)<=3&&last.pitch!==note.pitch&&
     Math.abs(last.start+last.dur-note.start)<.01&&o.complexity>.4&&!note.tech.slide&&
     r.chance((e.top.fast||['picado','cut','sigh','roll'].includes(p.art))?.62:.22)){
     note.tech[last.pitch<note.pitch?'h':'p']=true;
   }
   state.treble=note;
  }
  if(low){hit(low,1,e.bass);state.lastBass=low.pitch;state.lastString=low.string}
  if(e.voices){
   const top=hi||ring.find(x=>x.voice===0),bot=low||ring.find(x=>x.voice===1);
   const targets=e.ch.intervals.map(v=>pc(e.ch.root+v));
   const candidates=targets.flatMap(x=>positions(o,x,1,4,true));
   for(let j=0;j<e.voices;j++){
    const roof=top?.pitch||Math.max(66,state.treble?.pitch||67);
    const center=p.art==='thirds'?roof-3.5:p.art==='octave'?roof-12:p.art==='fourth'?roof-5:
      p.art==='cascade'||p.art==='roll'?([54,58,62,59][Math.floor(e.t/2)%4]):state.inside[j]||roof-5-j*4;
    let best,cost=Infinity;
    for(const x of candidates){
     if(x.pitch>=roof||x.pitch<=(bot?.pitch||44)||!fit(hand,x,o.reach))continue;
     const dup=hand.some(n=>pc(n.pitch-x.pitch)===0);
     const rank=targets.indexOf(pc(x.pitch));
     const price=Math.abs(x.pitch-center)*.52+(x.fret?Math.abs(x.fret-state.pos)*.28:-.8)+
      (dup&&p.art!=='octave'?5:0)+(rank===1||rank===3?-1.5:0)+(top&&roof-x.pitch<3?3:0);
     if(price<cost){best=x;cost=price}
    }
    if(!best)break;
    const note=hit(best,2,{dur:e.len,vel:e.vel-j*3,tech:p.art==='pompe'?{stacc:true}:{}});
    hand.push(note);state.inside[j]=best.pitch;
   }
  }
  if(e.brush&&struck.length>1){
    const dir=e.t%4?'up':'down';
    for(const x of struck)x.tech.strum=dir;
  }
  const fretted=hand.filter(x=>x.fret);
  if(fretted.length)state.pos=fretted.reduce((a,x)=>a+x.fret,0)/fretted.length;
 }
 state.treble=null;
 return out.sort((a,b)=>a.start-b.start||a.pitch-b.pitch);
}
F.compose=function(plan){
 const {p,o}=plan,state={A:theme(plan.rand('theme A'),p,o),B:theme(plan.rand('theme B'),p,o),pos:3,inside:[]};
 return plan.rows.map(row=>fret(plan,row,state));
};
})(SDAW);
