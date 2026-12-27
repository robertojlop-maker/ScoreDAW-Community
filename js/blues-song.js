/* Blues arrangement for newly composed songs. A single melodic idea links singer,
   answering guitar and rhythm section. All note times are pre-swing ScoreDAW ticks. */
(function(D){
 'use strict';
 const S=D.bluesSong={}, B=16, P=D.bluesPhrasing;
 const pc=n=>(n%12+12)%12, clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
 function hash(seed,...keys){
   let n=(+seed||1)^0x51ed270b;
   for(const s of keys)for(const c of String(s)+'|')n=Math.imul(n^c.charCodeAt(0),16777619);
   n=Math.imul(n^(n>>>16),0x7feb352d);
   n=Math.imul(n^(n>>>15),0x846ca68b);
   return (n^(n>>>16))>>>0;
 }
 const pick=(n,a)=>a[n%a.length];
 const explicit=x=>!!x&&x!=='auto';
 const chosen=(o,k)=>explicit(o.progs?.[k])||['color','prog','rhythm'].some(p=>explicit(o.director?.harmony?.[p]?.[k]));
 function locked(o,secs,sec,track){
   return P.directs(o,secs,sec,track);
 }
 function chord(song,tick){
   const symbol=song.chords.findLast(c=>c.tick<=tick+.001)?.name||song.key;
   const ch=D.parseChord(symbol)||D.parseChord(song.key);
   const ints=ch.intervals.map(pc);
   return {root:ch.root,pcs:ints.map(x=>pc(ch.root+x)),minor:ints.includes(3)&&!ints.includes(4),
     third:ints.find(x=>x===3||x===4)??ints[1]??0, fifth:ints.find(x=>[6,7,8].includes(x))??7,
     seventh:ints.find(x=>x===10||x===11)??ints.find(x=>x===9)??7};
 }
 function nearest(x,classes,lo,hi){
   let best=-1,cost=Infinity;
   for(let p=lo;p<=hi;p++)if(classes.includes(pc(p))&&Math.abs(p-x)<cost){best=p;cost=Math.abs(p-x);}
   return best<0?clamp(Math.round(x),lo,hi):best;
 }
 const degree=(ch,d)=>pc(ch.root+(d===4?ch.third:d===7?ch.fifth:d===10?ch.seventh:d===9&&ch.minor?7:d));
 S.openings={
    dominant:'Held V7 · half-bar pickup', guitarHook:'Guitar riff', guitarBreak:'Guitar solo',
    drumTurn:'Drum pickup', lowHook:'Bass riff', stops:'Stop-time hits', pianoCut:'Piano pickup'
 };
 function intro(o,secs){
   if(secs[0]?.type!=='intro'||D.songgen.planActive({intro:o.leadPlan?.intro})||
     locked(o,secs,secs[0])||o.ref||chosen(o,'intro'))return null;
   const on=id=>!!o.tracks?.[id]?.on;
   const g=on('lead')&&o.melody?.hero!=='off'&&o.melody?.licks!==false&&
     /guitar|strat|les paul/i.test(o.tracks.lead.inst);
   const available={dominant:on('rhythm')||on('piano')||on('organ'),guitarHook:g,guitarBreak:g,
     drumTurn:on('drums'),lowHook:on('bass'),stops:g&&(on('drums')||on('rhythm')),pianoCut:on('piano')};
   if(explicit(o.entrance))return available[o.entrance]?o.entrance:null;
   // Retain the previous openings, including a cappella and three voices.
   const list=['legacy','guitarHook','dominant','guitarBreak','drumTurn','legacy','lowHook',
     'stops','legacy','guitarHook','pianoCut','dominant','guitarBreak','legacy'];
   const pool=list.filter(x=>x==='legacy'||available[x]);
   const kind=pick(hash(o.seed,'first',o.songType),pool);
   return kind==='legacy'?null:kind;
 }
 S.form=(secs,o)=>{
   const kind=intro(o,secs);
   if(kind){
     const length=kind==='dominant'?1:kind==='drumTurn'?pick(hash(o.seed,'count'),[1,2]):
       ['lowHook','pianoCut'].includes(kind)?2:secs[0].length;
     secs=[{...secs[0],length},...secs.slice(1)];
   }
   // Plan whole choruses before computing harmony, lyrics, clip offsets and transport.
   if(o.ref||o.closeStyle==='original'||secs.some(s=>locked(o,secs,s))||
      !secs.some(s=>s.type==='verse'&&s.length===12))return secs;
   const end=secs.at(-1);
   if(end.coda==='soloFade')secs=[...secs.slice(0,-1),{...end,length:24}];
   if(!explicit(o.closeStyle)&&!explicit(o.ending)&&!chosen(o,'outro')&&end.type==='outro'&&
      !explicit(o.leadPlan?.outro)){
     secs=[...secs.slice(0,-1),{...end,length:5,bluesTag:true}];
   }
   if(o.structure==='Short'||explicit(o.leadPlan?.solo)||!['Standard','Extended'].includes(o.structure))return secs;
   const lead=o.tracks?.lead?.on&&o.melody?.hero!=='off';
   if(!lead&&!['piano','organ','rhythm'].some(k=>o.tracks?.[k]?.on))return secs;
   const tempo=o.tempo||92, extended=o.structure==='Extended';
   const target=pick(hash(o.seed,'stage time'),extended?[285,318,355,380]:[184,202,223,245]);
   const bars=secs.reduce((n,s)=>n+s.length,0);
   // A target duration is a guide, never a cut point.
   const count=clamp(Math.round((tempo*target/240-bars)/12),end.coda?0:1,extended?6:5);
   const breaks=()=>({name:'Solo',type:'solo',length:12});
   const out=secs.slice();
   for(let i=0;i<count;i++){
     const last=out.findLastIndex(s=>s.type==='verse');
     const early=out.findIndex(s=>s.type==='verse')+1;
     const at=i===0?last+1:i===1&&hash(o.seed,'early')%2?early:i%2?last:last+1;
     out.splice(at,0,breaks());
   }
   let n=0;
   return out.map(s=>s.type==='solo'&&!s.coda?{...s,name:'Solo '+(++n)}:s);
 };
 // Occasional single-syllable asides on the & of four. Use the actual guitar
 // performance, never reserve a hole in the guitar part for an interjection.
 S.asides=(song,o,secs)=>{
   const t=song.tracks.find(t=>t.styleTrack==='vox'),g=song.tracks.find(t=>t.styleTrack==='lead');
   if(!t?.lyrics?.enabled||!g||g.type!=='guitar'||o.ref||!song.gen.bluesBand||
      hash(o.seed,'cheer')%100>=43)return;
   const voice=D.store.trackNotes(t),lead=D.store.trackNotes(g);
   const range=D.rockVoices?.current(t)?.range||[48,72];
   const slots=[];
   for(const s of secs){
     if(s.type!=='solo'||s.coda||s.length!==12||locked(o,secs,s,'vox')||locked(o,secs,s,'lead'))continue;
     for(const i of [1,3,5,7,9]){
       const at=(s.start+i)*B+14;
       if(voice.some(n=>n.start<at+17&&n.start+n.dur>at-8)||
          t.clips.some(c=>c.start<at+12&&c.start+c.len>at)||
          !lead.some(n=>n.start<at+3&&n.start+n.dur>at-2))continue;
       slots.push(at);
     }
   }
   if(!slots.length)return;
   const at=pick(hash(o.seed,'where'),slots);
   const word=pick(hash(o.seed,'word'),t.lyrics.language==='es-419'?['Ay','Sí','Ah','Oh','Oh']:['Yeah','Yes','Yeah','Oh','Ooh']);
   const turn=word.startsWith('O'), unit=D.lyrics.units(word,t.lyrics.language)[0];
   const center=Math.round(range[0]+(range[1]-range[0])*.58);
   const c=chord(song,at),next=chord(song,at+2);
   const dest=nearest(center,next.pcs,range[0],range[1]);
   const begin=nearest(turn?dest-3:center,c.pcs,range[0],range[1]);
   const pitches=turn?[begin,nearest(dest+3,next.pcs.filter(x=>x!==pc(dest)),range[0],range[1]),dest]:[
     nearest(center,c.pcs.filter(x=>next.pcs.includes(x)).length?c.pcs.filter(x=>next.pcs.includes(x)):next.pcs,range[0],range[1])];
   const p=D.makePattern('notes','Vocal Â· '+word,2*B,t.color);
   const clip={id:D.uid('clp'),kind:'pattern',patternId:p.id,start:at-14,len:p.length};
   const alignment=t.lyrics.alignment.slice();
   pitches.forEach((pitch,i)=>{
     const n={id:D.uid('n'),start:14+i*2,dur:turn?[2,2,4][i]:song.tempo>125?5:3,pitch,vel:[92,87,78][i],voice:0,tech:{}};
     p.notes.push(n);
     alignment.push({...unit,text:i?'':word,extend:i>0,lineEnd:i===pitches.length-1,at:clip.id+'|'+n.id+'|0'});
   });
   song.patterns.push(p);t.clips.push(clip);t.clips.sort((a,b)=>a.start-b.start);
   t.lyrics={...t.lyrics,alignment};
   song.gen.bluesBand.aside={at,word,pitches};
 };
 S.harmony=(out,o,secs)=>{
   if(o.ref)return out;
   const change=P.balance(o)==='twelve'&&S.canTrade(o,secs);
   const minor=o.mode==='minor';
   if(change&&secs.some(s=>s.type==='verse'&&s.length===12)&&!chosen(o,'verse'))
     out.verse=minor?'i7 iv7 i7 i7 iv7 iv7 i7 i7 V7 iv7 i7 V7':'I7 IV7 I7 I7 IV7 IV7 I7 I7 V7 IV7 I7 V7';
   if(secs.at(-1)?.bluesTag)out.outro=minor?'i7 iv7 i7 V7 i':'I7 IV7 I7 V7 I';
   const start=intro(o,secs);
   if(start){
      const home=minor?'i7':'I7',iv=minor?'iv7':'IV7';
      out.intro=start==='dominant'?'V7':secs[0].length===1?'V7':secs[0].length===2?home+' V7':
        (start==='stops'||start==='guitarHook')?[home,home,iv,'V7'].join(' '):[home,iv,home,'V7'].join(' ');
   }
   return out;
 };
 // Relative degrees and attack distances. The first three notes identify the tune.
 // Each A' answers the A without changing its accent. B changes the destination.
 const shapes=[
    [0,3,5,7,5,3,0],[7,10,12,10,7,5,7],[3,4,7,9,7,4,0],[7,5,3,0,3,5,7],
    [0,7,5,3,5,3,0],[4,7,9,7,4,2,0],[10,7,5,7,10,12,10],[0,2,3,4,7,4,0],
    [5,7,10,7,5,3,5],[0,3,0,-2,0,3,5],[7,9,7,4,2,4,7],[7,12,10,7,5,3,0],
    [4,2,0,2,3,4,7],[5,3,0,3,5,7,5],[3,5,7,10,7,5,4],[0,5,7,5,3,0,-2],
    [7,10,7,5,3,4,0],[10,12,10,7,10,7,5],[0,3,4,0,2,4,7],[4,7,4,0,4,5,7]
 ];
 const beats=[
    [0,2,6,8,12],[0,4,6,10,12],[2,4,8,10,12],[0,2,4,10,12],
    [0,6,8,10,14],[2,6,8,12,14],[0,4,8,10,14],[0,2,6,10,12],
    [2,4,6,8,12],[0,4,6,8,14],[0,2,8,12,14],[0,4,8,12,14]
 ];
 // Medians of occupied bars from the local guitar survey, used as starting
 // densities, with a lower ceiling for a sung reply than for a solo.
 const players={
   bbking:[5,11,3,1,1],albert:[5,9,4,1,1],moore:[6,11,4,1,2],srv:[8,9,3,3,3],
   rjohnson:[7,7,1,3,2],clapton:[5,10,2,1,3],gibbons:[6,8,2,1,1],
   hendrix:[8,8,2,3,4],trad:[6,9,2,2,2],bonamassa:[8,11,3,2,4],mayer:[6,10,2,3,3]
 };
 S.prepare=(song,o,secs,st)=>{
   const hero=D.legends?.heroFor({style:st,opts:o,mel:o.melody})||'trad';
   const seed=hash(o.seed,'tune',st.type,hero,song.scale);
   const slow=song.tempo<82,raw=pick(seed,shapes);
   const phrase=raw.map(d=>song.scale==='minor'?(d===4?3:d===9?10:d):d);
   // Remove accidental repeated attacks caused by changing major to minor.
   for(let i=1;i<phrase.length;i++)if(phrase[i]===phrase[i-1])phrase[i]=phrase[i]===3?5:7;
   const motif=pick(hash(seed,'groove'),beats);
   const tone=pick(hash(seed,'touch'),['rise','cry','scoop','hang','break','push']);
   const band=song.gen.bluesBand={version:1,style:st.type,hero,seed,phrase,beat:motif.slice(),tone,
     couplets:(!o.lyricsId||o.lyricsId==='auto')&&hash(seed,'aab')%5!==0,
     opening:intro(o,secs),slow,variation:hash(seed,'voicing')%4};
   // Groove is applied at playback once. A value of 1 is a triplet shuffle.
   if(!o.ref)song.swing=clamp((st.swing||0)+pick(hash(seed,'swing'),[-.045,-.02,0,.025,.05]),0,1);
   return band;
 };
 S.reserve=(song,o)=>{
   const plan=song.gen.bluesBand,dialogue=song.gen.bluesDialogue;
   if(!plan||!dialogue||o.melody?.slides===false||o.melody?.hero==='off'||o.melody?.licks===false)return;
   // Budget for the whole song, never for each answer or each solo.
   if(hash(plan.seed,'fall chance')%100<16){
     plan.fall=pick(hash(plan.seed,'verse for fall'),dialogue.starts)*B+
       pick(hash(plan.seed,'answer for fall'),[0,64,64]);
   }
 };
 S.window=(song,section,index,line,mode)=>{
   const b=song.gen.bluesBand;
   const v=song.gen.bluesDialogue.starts.indexOf(section.start);
   const h=hash(b.seed,'vocal',v,index===1?0:index);
   const end=index===2,classic=mode==='twelve';
   const target=classic?(end?46:30):mode==='equal'?30:mode==='voice'?pick(h,[41,44,46,47]):pick(h,[18,20,22,24]);
   const min=Math.ceil(song.tempo/120*6-1e-6)/6;
   const limit=classic?(end?47:31):mode==='equal'?31:mode==='voice'?49:26;
   const available=Math.min(61,Math.max(limit,line.length*min));
   const pickup=Math.min(Math.max(0,Math.floor(available-line.length*min)),
      pick(h>>>5,classic?[0,0,0,1,2,2]:[0,0,0,2]));
   const length=Math.min(available-pickup,Math.max(line.length*min,target-(classic?pickup:0)));
   let split=0,pause=0;
   if(line.length>=5&&length-min*line.length>=2&&(classic&&end||mode==='voice'||(h>>>8)%3===0)){
     const middle=Math.floor(line.length*.52);
     split=[middle,middle+1,middle-1].find(j=>j>1&&j<line.length-1&&!line[j].index)||0;
     if(split)pause=Math.min(Math.floor(length-min*line.length),pick(h>>>11,classic&&end?[4,6,8]:[2,2,4]));
   }
   return {mode,space:length-pause,pickup,split,pause,pulse:b.beat,third:end,seed:h};
 };
 // Fit stresses and a held vowel to the phrase. Work in sixths of a tick, just
 // like lyrics.js. Reserve pronunciation time and snap important syllables.
 S.rhythm=(weights,min,space,pickup,plan)=>{
   const pulse=plan.pulse, total=weights.length;
   const w=weights.map((a,i)=>{
     if(i===total-1)return a*(plan.third?1.50:1.13);
     const gap=i<3?pulse[i+1]-pulse[i]:2;
     return a*(gap===2?.87:gap===4?1.18:1.4);
   });
   const grid=6,pts=[0];let remain=w.reduce((a,b)=>a+b,0);
   for(let i=0;i<total-1;i++){
     const last=pts.at(-1),ideal=(space-last)*w[i]/remain;
     const hi=space-last-min*(total-i-1);
     const values=[6,9,12,18,24,30,36,42,48,60,72].filter(x=>x>=min&&x<=hi);
     function cost(x){
       const next=(pickup+last+x+(plan.split&&i+1>=plan.split?plan.pause*grid:0))/grid;
       const strong=w[i+1]>=.95;
       const snap=next%4===0?0:next%2===0?2:5;
       const copy=pts.length>2&&x===last-pts.at(-2)&&x===pts.at(-2)-pts.at(-3)?7:0;
       const hook=(i<3&&Math.abs((next%16)-pulse[i+1])<.01)?-3:0;
       return Math.abs(x-ideal)+snap*(strong?1:.28)+copy+hook;
     }
     const length=values.length?values.reduce((a,b)=>cost(a)<cost(b)?a:b):min;
     pts.push(last+length);remain-=w[i];
   }
   pts.push(space);
   return pts.map(x=>(pickup+x)/grid);
 };

 // Melody is solved for the whole line, so a chord change or a high note
 // can influence the way the singer approaches it several syllables earlier.
 const pcsFor=(song,at)=>{
   const key=D.noteIndex(song.key)+(song.gen.modulated&&at>=B*(song.sections.findLast(s=>/chorus/i.test(s.name))?.start??Infinity)?song.gen.modulated:0);
   return (song.scale==='minor'?[0,3,5,7,10]:[0,2,3,4,5,7,9,10]).map(x=>pc(x+key));
 };
 const softWords=new Set('and as of at or a an the to from in is with for be it on by if my that your'.split(' '));
 function singLine(song,line,which,repeat,range,arc){
   if(!line.length)return;
   const b=song.gen.bluesBand, [lo,hi]=range, key=D.noteIndex(song.key);
   const turn=which===2, z=hash(b.seed,'sing',repeat,which);
   const curve=arc==='off'?0:Math.min(3,repeat)+(turn?2:0);
   const center=Math.round(lo+(hi-lo)*(.40+b.variation*.035)+curve);
   const cell=b.phrase.slice();
   if(which===1)cell.splice(3,4,...pick(z,[[7,10,7,5],[5,3,0,3],[10,7,5,7],[0,3,5,7]]));
   if(turn)cell.splice(0,7,...pick(z,[[7,5,7,10,12,10,7],[10,12,10,7,5,3,0],[3,5,7,12,10,7,4],[7,10,7,5,3,4,7]]));
   const pitch0=nearest(center,[pc(key+cell[0])],lo+1,hi-2);
   const peak=line.findIndex(n=>n.tech?.vocalClimax);
   const prevs=[];let path=[];
   for(let j=0;j<line.length;j++){
     const n=line[j],last=j===line.length-1, ch=chord(song,n.start);
     const nextChange=song.chords.find(c=>c.tick>n.start+.001&&c.tick<n.start+n.dur-1.1);
     const stable=last||n.dur>=3||n.start%8===0||j===0||j===peak;
     const classes=stable?ch.pcs:[...new Set([...pcsFor(song,n.start),...ch.pcs])];
     const soft=softWords.has(n.lyricWord?.toLowerCase())||D.ENGLISH_WORDS?.[n.lyricWord]?.stress?.[n.lyricIndex]===0;
     const k=j<3?j:Math.min(6,3+Math.round(3*(j-3)/Math.max(1,line.length-4)));
     let aim=pitch0+cell[k]-cell[0];
     if(last&&turn)aim=nearest(center+(b.tone==='rise'?4:-2),[pc(ch.root)],lo,hi);
     if(j===peak)aim=Math.max(center+3,hi-(arc==='dramatic'?0:1));
     else if(peak>j&&peak-j<=3)aim=Math.max(aim,hi-2-3*(peak-j));
     if(song.scale==='minor'&&cell[k]===4)aim--;
     const crossing=nextChange?chord(song,nextChange.tick).pcs:null;
     const joint=crossing&&classes.some(x=>crossing.includes(x))&&j!==peak;
     const options=[];
     for(let p=lo;p<=hi;p++){
       if(!classes.includes(pc(p)))continue;
       const dev=Math.abs(p-aim);
       const score=dev*(peak===j?3.4:1.24)+Math.abs(p-center)*.09+
         (joint&&!crossing.includes(pc(p))?5:0)+(soft&&p>center+3?1.7:0)+
         (j!==peak&&p>=hi-1?3:0)+(last&&turn&&pc(p)!==ch.root?3:0);
       let cost=path.length?Infinity:score,prior=null;
       for(const old of path){
         const d=p-old.pitch,dist=Math.abs(d);
         const leap=dist>7?18+4*(dist-7):dist>5?2.6:0;
         const flat=dist===0?(old.prior?.pitch===p?11:soft?1.7:3.7):0;
         const repeated=old.prior?.pitch===p&&old.prior?.prior?.pitch===old.pitch?2:0;
         const moving=Math.sign(d)!==Math.sign(aim-prevs.at(-1))&&dist&&aim!==prevs.at(-1)?1.5:0;
         const c=old.cost+score+leap+flat+repeated+moving+dist*(soft?.48:.24);
         if(c<cost){cost=c;prior=old;}
       }
       options.push({pitch:p,cost,prior});
     }
     prevs.push(aim);
     if(!options.length)return;
     path=options;
   }
   let winner=path.reduce((a,x)=>x.cost<a.cost?x:a);
   for(let j=line.length-1;j>=0;j--){
     const note=line[j]._ref;
     note.pitch=winner.pitch;winner=winner.prior;
     const emphasis=(j===0?3:0)+(turn?3:0)+Math.round(3*Math.sin(Math.PI*j/line.length))+(repeat===0?-3:0);
     note.vel=clamp(note.vel+emphasis,52,121);
     if(note._vocalArcApplied)Object.assign(note._vocalArcApplied,{pitch:note.pitch,vel:note.vel});
   }
 }
 S.voice=(song,o,secs,t,subset=false)=>{
   if(!t?.lyrics||!song.gen.bluesDialogue)return;
   const all=D.store.trackNotes(t).sort((a,b)=>a.start-b.start);
   const range=D.rockVoices?.current(t)?.range||D.vozViva.writingRange(
     D.CONFIG_VV.voices.find(v=>v.id===t.params?.vv?.voice),{...song.gen?.opts,genre:'Blues',vocalArc:t.vocalArc?.mode||o?.vocalArc});
   const starts=song.gen.bluesDialogue.starts;
   for(const [v,start] of starts.entries()){
     if(subset&&!secs.some(s=>s.start===start&&s.length===12))continue;
     for(let i=0;i<3;i++){
       const at=start*B+i*64;
       const line=all.filter(n=>n.start>=at&&n.start<at+64);
       singLine(song,line,i,v,range,t.vocalArc?.mode);
     }
   }
   const high=all.find(n=>n.tech?.vocalClimax);
   if(high&&t.vocalArc?.peak)Object.assign(t.vocalArc.peak,{tick:high.start,bar:1+Math.floor(high.start/B),
       midi:high._ref.pitch,seconds:high.dur*15/song.tempo});
 };
 function put(p,start,dur,pitch,vel,tech={},pos={}){
   const n={id:D.uid('n'),start,dur:Math.min(dur,B-start),pitch,vel:clamp(Math.round(vel),30,123),tech,...pos};
   if(n.start<0||n.dur<=.001||n.start>=B||!Number.isFinite(pitch))return;
   p.notes.push(n);return n;
 }
 function replace(song,t,at,p){
   P.tools.cleanClips(song,t,at,at+B);
   if(p&&(p.drum?Object.values(p.drum.rows).some(row=>row.some(Boolean)):p.notes.length))P.tools.writeBar(song,t,at,p);
 }
 const fresh=(t,label)=>P.tools.fresh(t,'Blues · '+label);
 // These are rhythmic transformations, not a list of transcribed riffs.
 // Carry the same accent to the fourth and resolve the last question on V.
 function rhythmCell(b,h,place,role,config,mel){
   const [density]=config;
   const [a,c,d,e,f]=b.beat;
   const call=[a,c,d,e,f],short=[a,c,d,f],delay=[2,4,8,12],
     reply=[0,4,6,8,14],step=[0,2,4,6,10,12,14],jump=[0,2,6,8,10,14],
     cut=[0,6,10],long=[0,4,10],peak=[0,2,4,6,8,10,12,14];
   if(role==='hook')return density>6?[...new Set([0,...call,12,14])].sort((a,b)=>a-b):call;
   if(role==='release')return pick(h,[cut,long,[0,2,6],[2,8],[0,4,8],short.slice(0,3)]);
   if(role==='tag')return pick(h,[call,short,reply,delay,[0,8],cut,[0,2,4,8]]);
   if(role==='turn')return pick(h,density>6?[step,call,jump,peak]:[long,reply,short,[0,6,8,12],call]);
   const fast=role==='solo'||role==='lift';
   const triple=mel.triplets!==false&&density>=6&&(h>>>11)%4===0;
   if(triple)return [0,4,4+4/3,4+8/3,8,10,12];
   if(fast&&density>6)return pick(h,[step,jump,peak,[0,3,4,6,8,9,10,12],[2,4,6,8,12,13,14]]);
   if(b.slow&&density<=6)return pick(h,[short,cut,delay,[0,2,4,10],[0,4,8,12]]);
   return pick(h,[call,short,reply,long,delay,jump,...(density>6?[step,peak,jump]:[cut,short])]);
 }

 function leadBar(song,o,t,at,role,opt={}){
   const b=song.gen.bluesBand, h=hash(b.seed,at,role,opt.round||0),mel=o.melody||{};
   const cfg=players[b.hero]||players.trad;
   const [,zone,stretch,pairs,legato]=cfg;
   const p=fresh(t,({hook:'Signature riff',turn:'Turnaround',lift:'High answer',release:'Space & sustain',
      echo:'Vocal echo',tag:'Tag',solo:'Solo',answer:'Reply'})[role]||'Answer');
   const left=opt.left??0,right=opt.right??16, span=right-left;
   if(opt.fall&&span>=6&&mel.slides!==false){
     const duo=P.tools.doubleStop(chord(song,at+left),h);
     if(duo){
       const amount=Math.min(12,...duo.map(n=>n.fret-1));
       for(const pos of duo)put(p,left,span,pos.pitch,94,{slide:'outDown',slideOutSemis:amount,slideOutShare:.6},pos);
       return p;
     }
   }
   const solo=['solo','lift'].includes(role),high=role==='lift';
   const center=clamp(60+zone+(high?5:role==='release'?0:opt.sectionLift||0)+((h>>>7)%5-2),65,79);
   const motif=b.phrase.slice();
   const key=D.noteIndex(song.key);
   const first=nearest(center,[pc(key+motif[0])],62,82);
   // A change of contour or one moved accent carries the idea across the bar line.
   const variants=[
     motif,[...motif.slice(0,3),motif[1],motif[0],motif[2],motif[3]],
     [motif[2],motif[1],...motif.slice(0,5)],
     [motif[1],motif[2],motif[1],motif[2],motif[3],motif[4],motif[2]],
     [motif[0],motif[1],motif[0],motif[1],motif[2],motif[3],motif[4]],
     [motif[3],motif[4],motif[5],motif[3],motif[2],motif[0],motif[1]]
   ];
   const variation=role==='hook'?0:role==='echo'?1:1+(h>>>6)%5;
   const source=variants[variation],ring=role==='release'||(role==='tag'&&h%3===0);
   let times=rhythmCell(b,h,at,role,cfg,mel).filter(x=>x>=left&&x<right-.5);
   if(role==='echo'&&opt.vocal?.length>=3){
     const line=opt.vocal;
     const sync=line.slice(0,3).map(n=>left+Math.round((n.start-line[0].start)/2)*2);
     times=[...new Set([...sync,...times.filter(a=>Number.isInteger(a)&&a>sync.at(-1))])].filter(x=>x<right-1);
   }
   if(!times.length||times[0]>left+2||opt.exact)times=[...new Set([left,...times])];
   if(span<6)times=span<4?[left]:[left,left+2];
   if((ring||opt.right!=null)&&times.length>1&&times.at(-1)>right-2)times.pop();
   if(role==='lift'&&times.length>3)times=times.filter(a=>a<=10);
   const triplet=[4,4+4/3,4+8/3,8].every(x=>times.includes(x));
   if(!triplet)times=times.filter(Number.isInteger);
   if(!times.length)times=[left];
   const landing=pick((h>>>10),['root','third','fifth','seventh']);
   let hand=zone, prev=opt.from??first,prevNote;
   for(let j=0;j<times.length;j++){
     const x=times[j],last=j===times.length-1;
     const ch=chord(song,at+x);
     const stretchTo=(times[j+1]??right)-x;
     const isTrip=triplet&&x>=4&&x<8;
     const strong=x%8===0||stretchTo>=3||last;
     const theme=source[j%source.length];
     let aim=first+theme-motif[0];
     if(high)aim+=j<2?0:3;
     if(role==='echo'&&j<3&&opt.vocal?.[j]){
       const v=opt.vocal;
       aim=nearest(center,[pc(v[0].pitch)],62,82)+v[j].pitch-v[0].pitch;
     }
     if(role==='turn'&&j>=times.length-3){
       const next=chord(song,at+16),target=nearest(center,[next.root],63,81);
       aim=target+pick(h,[[2,1,-1],[-5,-3,-1],[7,5,2],[3,5,7]])[j+3-times.length];
     }
     aim=clamp(aim,Math.max(62,prev-7),Math.min(82,prev+7));
     let allowed=strong?ch.pcs:[...new Set([...pcsFor(song,at+x),...ch.pcs])];
     if(last&&['tag','release','lift'].includes(role)){
       const goal=landing==='root'?ch.root:pc(ch.root+ch[landing]);
       if(ch.pcs.includes(goal)){
         aim=nearest(aim,[goal],62,82);
         if(Math.abs(aim-prev)>7)aim=(prev+aim)/2;
       }
     }
     // Short passing blue notes resolve within a step, never on a held arrival.
     let pitch=nearest(aim,allowed,62,82);
     if(pitch===prev&&j&&!(j===2&&variation===4)){
       const alt=nearest(aim,allowed.filter(x=>x!==pc(prev)),62,82);
       if(Math.abs(alt-pitch)<=5&&alt!==pitch)pitch=alt;
     }
     const tech={};
     const tint=hash(h,'attack',j);
     const breath=!last&&stretchTo>=4&&(j===1&&b.tone==='break'||(tint>>>8)%4===1);
     const short=!last&&!isTrip&&stretchTo>=2&&(breath||(tint>>>2)%7===0||b.tone==='break'&&j===1);
     const dur=short?Math.max(1,stretchTo-(stretchTo>=4?2:1)):stretchTo;
     if(short)tech.stacc=true;
     const big=(last||stretchTo>=4)&&dur>=3;
     if(mel.bends!==false&&big&&pitch>=65&&(tint%6<stretch||high&&last)){
       const d=pc(pitch-ch.root);
       const amount=d===4?1:d===3&&ch.minor?1:2;
       pitch-=amount;tech.bend=amount;tech.bendType='up';
     }else if(mel.bends!==false&&!strong&&pc(pitch-key)===3&&song.scale!=='minor'&&tint%4===0){
       tech.bend=.5;tech.bendType='up';
     }else if(mel.slides!==false&&!j&&((tint>>>8)%7===0||b.hero==='rjohnson'&&h%2===0)){
       tech.slide='inBelow';
     }
     if(big&&mel.vibrato!==false&&(tech.bend||ring||tint%3===1||b.hero==='bbking'))tech.vib=true;
     const pos=P.tools.position(pitch,hand);
     if(prevNote&&!tech.bend&&!prevNote.tech.bend&&prevNote.string===pos.string&&
        Math.abs(pitch-prevNote.pitch)<=3&&pitch!==prevNote.pitch&&prevNote.dur<=2&&
        !prevNote.tech.stacc&&tint%5<legato)tech[pitch>prevNote.pitch?'h':'p']=true;
     const vel=(high?97:solo?92:88)+(j===0?6:0)+(tech.bend?6:0)+
       (big?4:0)-(tech.h||tech.p?7:0)+(tint>>>6)%11-5+(j===1&&b.tone==='push'?6:0);
     prevNote=put(p,x,dur,pitch,vel,tech,pos);
     if(isTrip)prevNote.tup=3;
     // An occasional stationary chord accent, never another sliding pair.
     if(!opt.vocal&&mel.licks!==false&&last&&dur>=3&&!tech.bend&&!tech.slide&&
        (tint>>>12)%16<pairs&&role!=='turn'){
       const duo=P.tools.doubleStop(ch,tint);
       if(duo&&Math.abs(duo[1].pitch-pitch)<=3){
         Object.assign(prevNote,duo[1]);put(p,x,dur,duo[0].pitch,vel-10,{},duo[0]);
       }
     }
     prev=prevNote.pitch+(tech.bend||0);hand=prevNote.fret;
   }
   return p;
 }
 S.answer=(song,o,sec,lead,sung)=>{
   const info=song.gen.bluesDialogue,b=song.gen.bluesBand;
   const initial=sec.start*B,v=info.starts.indexOf(sec.start);
   if(v<0||!sung.length)return false;
   const windows=[];
   for(let k=0;k<3;k++){
     const from=initial+k*64;
     const vocal=sung.filter(n=>n.start>=from&&n.start<from+64).sort((a,b)=>a.start-b.start);
     if(!vocal.length)return false;
     const end=Math.max(...vocal.map(n=>n.start+n.dur));
     const minimum=info.balance==='twelve'?from+(k===2?48:32):from;
     const left=Math.max(minimum,Math.ceil((end+.5)/2)*2), right=from+62;
     if(left>=right)return false;
     windows.push({from,left,right,vocal,k});
   }
   P.tools.cleanClips(song,lead,initial,initial+12*B);
   for(const {from,left,right,vocal,k} of windows){
     let previous;
     const id=hash(b.seed,v,'reply',k);
     const bare=o.melody?.hero==='off'||o.melody?.licks===false;
     for(let at=Math.floor(left/B)*B;at<right;at+=B){
       const first=at<=left,last=at+B>=right;
       const role=last?(k===2?'turn':pick(id,['tag','release','release','answer'])):
         first?((v+k)%3===0?'echo':k===1?'answer':'hook'):pick(id,['answer','echo','lift']);
       const p=leadBar(song,o,lead,at,bare?'release':role,{left:Math.max(0,left-at),right:Math.min(16,right-at),exact:first,
         from:previous,fall:last&&b.fall===from,sectionLift:v>0?2:0,round:k+3*v,vocal});
       if(!p.notes.length)continue;
       previous=p.notes.at(-1).pitch;
       P.tools.writeBar(song,lead,at,p);
     }
   }
   return true;
 };

 // Bass figures use degrees, with 4, 7 and 10 mapped to the sounding chord.
 // The player leaves the end of a drum break clear or walks into the next root.
 const rhythmSection={
   // bass pulse; two related lines; rhythm part; piano accents; kick pickups
   classic:[[0,2,4,6,8,10,12,14],[0,0,4,7,9,7,4,2],[0,7,9,10,9,7,4,7],'shuffle',[2,6,12],[6,10]],
   slowBurn:[[0,6,8,12],[0,7,10,7],[0,4,7,12],'arpeggio',[4,10],[10]],
   minorMidnight:[[0,4,6,8,12],[0,7,10,12,7],[0,3,5,7,3],'minor',[2,10],[6]],
   deltaStomp:[[0,4,8,12],[0,7,0,7],[0,7,0,12],'thumb',[6,14],[8,12]],
   chicago:[[0,2,4,6,8,10,12],[0,4,7,9,10,9,7],[0,0,7,7,9,10,9],'chop',[2,6,10,14],[6,10]],
   swamp:[[0,6,8,10,14],[0,10,7,0,4],[0,7,12,10,7],'swamp',[4,10],[6,10]],
   texasDrive:[[0,2,4,6,8,10,12,14],[0,7,9,7,0,7,10,9],[0,0,4,4,7,7,9,7],'drive',[4,6,12],[3,10]],
   jumpSwing:[[0,4,8,12],[0,4,7,9],[0,10,9,7],'jump',[2,8,14],[6,8]],
   boogieFast:[[0,2,4,6,8,10,12,14],[0,4,7,9,10,9,7,4],[0,7,0,9,0,10,9,7],'boogie',[0,6,10],[4,12]],
   soulMemphis:[[0,3,6,8,12,14],[0,0,7,12,9,7],[0,4,0,7,10,9],'soul',[0,6,10],[3,6,14]],
   westSide:[[0,4,6,8,12],[0,7,9,10,7],[0,4,5,7,10],'stop',[2,6,12],[6,12]],
   gospelSlow:[[0,4,8,12,14],[0,4,7,9,10],[0,7,4,0,7],'gospel',[0,8,14],[8,14]],
   piedmont:[[0,4,8,12],[0,7,0,4],[0,7,12,7],'rag',[2,10],[8]],
   british:[[0,3,4,6,8,10,14],[0,0,7,10,12,7,4],[0,7,9,0,10,9,7],'rock',[0,6,12],[3,6,10]]
 };
 function pocket(song,o,sec,i){
   const b=song.gen.bluesBand,at=B*(sec.start+i),tag=i%4===3,turn=i===sec.length-1;
   const seed=hash(b.seed,'bar',sec.start,i), band=rhythmSection[b.style]||rhythmSection.classic;
   const solo=sec.type==='solo',intro=sec.type==='intro',stop=band[3]==='stop'&&!solo&&[0,4,8].includes(i);
   const sparse=o.changes==='space'||o.density<.62;
   const busy=o.changes==='busy'||o.density>1.25;
   const flow=song.gen.arrangement,fill=flow?.fills?.find(f=>f.bar===sec.start+i+1)?.kind;
   const response=song.gen.bluesDialogue?.starts.includes(sec.start)&&
     song.tracks.find(t=>t.styleTrack==='lead')?.clips.some(c=>c.start>=at&&c.start<at+B);
   const v=song.gen.bluesDialogue?.starts.indexOf(sec.start)??-1;
   return {b,at,i,seed,band,solo,intro,stop,turn,tag,fill,sparse,busy,response,v,
     tight:!intro&&!solo&&!response&&v===0,late:v>0||solo,bar:sec.start+i};
 }
 // Place each degree on the bass in the octave that best approaches the
 // next one. The following downbeat is part of the search, including E1.
 function bassPositions(song,at,times,map){
   const dest=nearest(34,[chord(song,at+B).root],28,41);
   let previous=[];
   for(const [i,x] of times.entries()){
     const ch=chord(song,at+x),d=map.get(x),anchor=nearest(34,[ch.root],28,41);
     const walk=d==='walk',first=i===0;
     const target=walk?dest:anchor+clamp(d,-2,12);
     const options=walk?[dest+1,dest-1,dest+2,dest-2].filter(n=>n>=28&&n<=52):
       Array.from({length:25},(_,j)=>j+28).filter(n=>pc(n)===degree(ch,d)&&(!first||n===anchor));
     const row=[];
     for(const pitch of options){
       const space=Math.abs(pitch-dest);
       const last=i===times.length-1;
       const c=walk?space*.75:(Math.abs(pitch-target)*.45+(pitch>48?.8:0))+
          (last?space*.30+Math.max(0,space-7)*2:0);
       let best={pitch,cost:previous.length?Infinity:c};
       for(const prev of previous){
         const dist=Math.abs(prev.pitch-pitch),old=map.get(times[i-1]);
         const oct=old===0&&d===12||d===0&&old===12;
         const harmonic=dist===0&&d!==old?2.4:0;
         const reach=dist>12?110:dist>7&&!oct?(dist-7)*2:0;
         const contrary=walk&&pitch===prev.pitch?5:0;
         const cost=prev.cost+c+reach+dist*(oct?.07:.32)+harmonic+contrary;
         if(cost<best.cost)best={pitch,cost,prev};
       }
       row.push(best);
     }
     previous=row;
   }
   const out=[];
   for(let n=previous.reduce((a,b)=>a.cost<b.cost?a:b);n;n=n.prev)out.unshift(n.pitch);
   return out;
 }
 function bassFigure(song,t,a){
   const {b,at,i,seed,band,solo,stop,tag,turn,fill,sparse,busy,late}=a;
   const p=fresh(t,turn?'Walk home':tag?'Bass answer':'Pocket');
   const [pulse,theme,alt,kind]=band;
   let times=pulse.slice(),notes=(i%4===1||i%4===3&&late?alt:theme).slice();
   const first=chord(song,at),next=chord(song,at+B);
   const change=next.root!==first.root;
   const shuffle=['shuffle','chop','drive','boogie','rock'].includes(kind);
   const walk=kind==='jump'||t.play==='walking';
   const tune=b.phrase, riff=b.beat;
   // Carry the vocal cell in the bass only in the holes, and retain beat one.
   if((i%4===2||a.intro)&&!walk&&kind!=='thumb'&&kind!=='rag'&&(b.variation!==0||solo||a.intro)){
     times=[...new Set([0,...riff])];
     notes=times.map((x,j)=>!j?0:tune[(j-1)%tune.length]);
   }else if(walk){
     times=[0,4,8,12];notes=pick(hash(b.seed,'walk',i%4,late),[
       [0,4,7,9],[0,2,4,7],[0,7,4,2],[0,10,9,7],[0,7,9,10],[0,4,5,7]]);
   }else if((shuffle||busy)&&i%4===1&&seed%3===0){
     times=[0,2,4,8,10,12,14];notes=[0,4,7,9,7,4,2];
   }else if(b.variation===1&&i%4===0&&shuffle){
     notes=[0,7,7,9,10,9,7,4];
   }else if(b.variation===2&&i%4===0&&shuffle){
     notes=[0,0,7,9,0,0,4,7];
   }
   const map=new Map(times.map((x,j)=>[x,notes[j]??0]));
   const half=chord(song,at+8);
   if(half.root!==first.root)map.set(8,0);
   if(fill&&['cascade','roll','double'].includes(fill)){
     for(const x of map.keys())if(x>=10)map.delete(x);
   }else if((tag||change||solo||busy)&&!sparse){
     if(!walk&&(seed>>>6)%3===0)map.set(10,7);
     if(!walk||turn||busy)map.set(14,'walk');
     else map.set(12,'walk');
   }else if(!tag&&!walk&&pulse.length>5&&(seed>>>7)%3===1)map.delete(pick(seed,[2,6,10,14]));
   if(sparse)for(const x of map.keys())if(x%4!==0&&x!==14)map.delete(x);
   if(stop){map.clear();map.set(0,0);}
   times=[...map.keys()].sort((a,b)=>a-b);
   const voicing=bassPositions(song,at,times,map);
   for(const [j,x] of times.entries()){
     const d=map.get(x),pitch=voicing[j],prev=voicing[j-1]??pitch;
     const space=(times[j+1]??16)-x, gap=stop?1.5:fill&&x>=8?Math.min(3,space):
       space>2&&['stop','jump','soul','swamp'].includes(kind)?space-1:space;
     const vel=(solo?94:89)+(x===0?9:x%4===0?3:-5)+(seed>>>(j%5*4))%7-3;
     const pos=D.autoFretBass(pitch);
     const tech={};
     if(gap<space)tech.stacc=gap<2;
     if(d==='walk'&&Math.abs(pitch-prev)>=3&&seed%5===1)tech.slide='inBelow';
     if(!j&&stop)tech.accent=true;
     put(p,x,gap,pitch,vel,tech,pos||{});
   }
   return p;
 }
 // Dominant/minor shell shapes are built on a real fretboard. Walking the
 // guide tones with a close hand position keeps the comp out of the lead range.
 function shape(ch,form,hand){
   const tun=CONFIG.guitar.tuning;
   const rootFret=pc(ch.root-tun[0]),rootA=pc(ch.root-tun[1]);
   const anchor=rootFret<=rootA?0:1;
   const fret=anchor===0?rootFret:rootA;
   const base=tun[anchor]+fret;
   const pos=(s,f)=>({string:s,fret:f,pitch:tun[s]+f});
   if(['five','six','flat7','root'].includes(form)){
     const diff=form==='root'?0:form==='six'&&!ch.minor?9:form==='flat7'&&ch.seventh===10?10:ch.fifth;
     if(!diff)return [pos(anchor,fret)];
     if(diff<=9)return [pos(anchor,fret),pos(anchor+1,base+diff-tun[anchor+1])];
     return [pos(anchor,fret),pos(anchor+2,base+diff-tun[anchor+2])];
   }
   // Two guide tones, or a three-note shell plus the root for a band hit.
   const guide=[pc(ch.root+ch.third),pc(ch.root+ch.seventh)];
   const degrees=form==='pair'?guide:[ch.root,...guide];
   const cache=[];
   function add(set,remain){
     if(!remain.length){
       const frets=set.map(p=>p.fret),width=Math.max(...frets)-Math.min(...frets);
       if(width>4)return;
       const middle=frets.reduce((a,b)=>a+b,0)/frets.length;
       const span=set.at(-1).string-set[0].string+1-set.length;
       cache.push([Math.abs(middle-hand)+width*.7+span*.4+Math.abs(set.at(-1).pitch-63)*.25,set]);return;
     }
     for(let s=set.length?set.at(-1).string+1:1;s<6&&6-s>=remain.length;s++){
       for(let j=0;j<remain.length;j++){
         const fret=pc(remain[j]-tun[s]);
         if(set.some(n=>Math.abs(n.fret-fret)>4)||tun[s]+fret<48||tun[s]+fret>71)continue;
         add([...set,pos(s,fret)],remain.filter((_,k)=>j!==k));
       }
     }
   }
   add([],degrees);
   return cache.sort((x,y)=>x[0]-y[0])[0]?.[1]||[pos(anchor,fret),pos(anchor+1,fret+2)];
 }

 function guitarPart(song,t,a){
   const {b,at,band,seed,i,late,sparse,solo,response,tight,tag,stop,fill}=a;
   const p=fresh(t,'Rhythm · '+band[3]);
   const variant=(b.variation+(i%4===1?1:i%4===3?2:0)+(late?1:0))%4;
   let attacks=[],figures=['five','five','six','six','five','five','six','flat7'],pm=false;
   switch(band[3]){
     case 'shuffle':case 'drive':case 'boogie':
       attacks=[[0,2,4,6,8,10,12,14],[0,2,4,8,10,12,14],[0,4,6,8,10,12],[0,2,4,6,8,12,14]][variant];
       pm=band[3]!=='boogie';
       if(variant===1)figures=['five','six','five','flat7','six','five','six'];
       if(variant===2)figures=['five','six','flat7','six','five','six'];
       if(band[3]==='drive'&&late)figures=['shell','five','six','pair','five','five','six','shell'];break;
     case 'arpeggio':case 'minor':case 'gospel':
       attacks=pick(variant,[[0,6,8,12],[0,4,10],[2,6,8,14],[0,2,6,10,12]]);
       figures=['shell','pair','shell','pair','pair'];break;
     case 'thumb':case 'rag':
       attacks=pick(variant,[[0,2,4,6,8,12,14],[0,4,6,8,10,12,14],[0,2,4,8,10,12],[0,2,4,6,8,10,12,14]]);
       if(band[3]==='rag'&&late)attacks=[0,3,4,6,8,11,12,14];
       figures=attacks.map(x=>x%4===0?'root':'pair');break;
     case 'soul':case 'swamp':case 'jump':case 'chop':case 'stop':
       attacks=pick(variant,[[2,6,10,14],[4,10,12],[0,6,12,14],[2,4,10,12]]);
       if(band[3]==='soul')attacks=variant%2?[3,6,11,14]:[0,6,8,14];
       if(band[3]==='swamp')attacks=variant%2?[0,6,10,12]:[2,6,8,14];
       if(band[3]==='jump'&&variant%2)attacks=[0,4,8,12];
       figures=['shell','pair','pair','shell'];break;
     case 'rock':
       attacks=pick(variant,[[0,3,4,6,8,10,14],[0,2,6,8,12],[0,4,6,10,12,14],[0,3,6,8,10,12,14]]);
       figures=['five','root','five','flat7','shell','six','five'];pm=true;break;
   }
   if(tag&&variant===3&&band[3]!=='thumb'&&band[3]!=='rag'&&!fill){
     attacks=[...new Set([0,...b.beat])];figures=attacks.map((x,j)=>j===0?'shell':j%2?'pair':'five');
   }
   if(stop){attacks=[0];figures=['shell'];}
   if(sparse)attacks=attacks.filter((x,j)=>j%2===0);
   if(fill&&tag)attacks=attacks.filter(x=>x<12);
   const hand=3+b.variation+(solo?2:0);
   for(let j=0;j<attacks.length;j++){
     const x=attacks[j],ch=chord(song,at+x),form=figures[j]||'pair';
     const space=(attacks[j+1]??16)-x;
     const drag=['arpeggio','gospel','minor'].includes(band[3]);
     const stab=['soul','jump','stop','chop'].includes(band[3]);
     const dur=stop?1:Math.min(space,drag?5:stab?(x%4===0?1.5:1):pm?1.5:2);
     const vel=(tight?61:late?71:66)+(x%4===0?7:0)-(response?5:0)+(seed>>>(j*3))%7;
     let voicing=shape(ch,form,hand);
     if((band[3]==='thumb'||band[3]==='rag')&&x%8===4){
       const root=voicing[0],string=root.string+1;
       voicing=[{string,fret:root.fret+2,pitch:CONFIG.guitar.tuning[string]+root.fret+2}];
     }
     if(drag&&j>0&&j%2)voicing=voicing.slice(-1);
     for(const [q,n] of voicing.entries()){
       const tech={};
       if(pm&&form!=='shell'&&x%4===2)tech.pm=true;
       if(stab||stop)tech.stacc=true;
       if(stop||x===0&&late)tech.accent=true;
       if(drag&&!q)tech.ring=true;
       put(p,x,dur,n.pitch,vel+q*2,tech,n);
     }
   }
   return p;
 }
 // Upper shells: keep the third and seventh; let the bass carry the root.
 // Revoice each new chord by minimum motion, reserving the upper octave for
 // a small piano answer at a vocal breath.
 function keyboard(song,t,a,state){
   const {b,at,seed,band,i,late,solo,tight,fill,tag,sparse,stop,response}=a;
   const pad=t.styleTrack==='organ',choir=/^bv/.test(t.styleTrack);
   const p=fresh(t,pad?'Organ bed':choir?'Harmony':'Piano reply');
   const kind=band[3],gospel=kind==='gospel',soul=kind==='soul';
   let attacks=band[4].slice();
   if((i%4===1||i%4===2)&&!sparse)attacks=pick(seed,[attacks,[4,10,14],[0,6,12],[2,8,10],[6,12]]);
   if(tight&&attacks.length>2)attacks=attacks.filter((x,j)=>j!==1);
   if(sparse||response&&b.slow)attacks=attacks.slice(0,1);
   if(tag&&fill)attacks=attacks.filter(x=>x<=8);
   if(!attacks.length)attacks=[0];
   if(pad||choir)attacks=chord(song,at+8).root!==chord(song,at).root?[0,8]:[0];
   if(stop)attacks=[0];
   for(const [j,x] of attacks.entries()){
     const ch=chord(song,at+x),root=ch.root;
     const interval=ch.seventh===7?[0,ch.third,ch.fifth]:[ch.third,ch.seventh];
     if(!choir&&!pad&&(gospel||soul||late&&!response&&j===0)&&interval.length===2)
       interval.push(!ch.minor&&kind!=='rock'&&ch.fifth===7&&ch.seventh===10?14:ch.fifth);
     if(pad||choir)interval.splice(0,interval.length,0,ch.third,ch.seventh);
     const start=pad?50:choir?53:52+b.variation;
     const options=D.autogen.util.voicings({root,intervals:interval},start,pad?70:76,.42);
     const previous=state.get(t.id)||null;
     const notes=options.length?D.autogen.util.voiceLead(previous,options,start,pad?70:76):interval.map(d=>nearest(61,[pc(root+d)],start,76));
     state.set(t.id,notes);
     const gap=(attacks[j+1]??16)-x;
     const dur=stop?1:pad||choir?gap:gospel||b.slow?Math.min(gap,6):Math.min(gap,solo?2:3);
     const v=(pad?48:choir?57:tight?56:late?66:61)+(seed>>>j)%7-(response?5:0);
     for(const [k,pitch] of notes.entries()){
       if(choir&&k!==(Number(t.styleTrack.slice(2))-1)%notes.length)continue;
       put(p,x,dur,pitch,v+2*k,dur<2?{stacc:true}:{});
     }
   }
   if(!pad&&!choir&&!stop&&!sparse&&!fill&&!response&&
      (a.intro||i%4===1&&(seed>>>4)%3===0)&&attacks.at(-1)<=10){
     const end=chord(song,at+14);
     const dest=nearest(70,[degree(end,4),degree(end,7)],63,77);
     for(const n of p.notes)if(n.start+n.dur>12)n.dur=12-n.start;
     put(p,12,1,dest-(end.minor?2:1),59,{});
     put(p,13,1,dest,71,{});
     put(p,14,2,nearest(dest+3,end.pcs,64,78),69,{});
   }
   return p;
 }
 function hit(p,row,x,gain){
   if(p.drum?.rows[row])p.drum.rows[row][x]=clamp(gain,.03,1);
 }
 function drums(song,t,a,prior){
   const {seed,band,i,late,solo,tight,tag,stop,fill,busy,sparse}=a;
   const p=fresh(t,'Groove · '+band[3]);
   if(prior?.drum)for(const [name,row] of Object.entries(prior.drum.rows))
     if(p.drum.rows[name])p.drum.rows[name]=row.slice();
   if(stop){
     for(const row of Object.values(p.drum.rows))row.fill(0);
     hit(p,'kick',0,.93);hit(p,'snare',0,.82);hit(p,'crash',0,.64);return p;
   }
   if(!prior?.drum||!Object.values(p.drum.rows).some(row=>row.some(Boolean))){
     for(const j of [0,8])hit(p,'kick',j,.83);
     for(const j of [4,12])hit(p,'snare',j,.84);
     for(let j=0;j<16;j+=2)hit(p,solo?'ride':'hhc',j,j%4?.34:.65);
   }
   const time=solo?'ride':'hhc';
   const cutoff=fill?8:16;
   const active=band[5];
   if(late||busy||i%4===1){
     const pickup=pick(seed,active);
     if(pickup<cutoff&&!sparse)hit(p,'kick',pickup,late?.72:.58);
   }
   if(!sparse&&!fill&&(late||busy||i%4===2)&&(seed>>>4)%4!==1){
     const x=pick(seed,[3,6,10,11,14]);
     if(!p.drum.rows.snare[x])hit(p,'snare',x,.22+seed%6*.015);
   }
   if((solo||late)&&!i)hit(p,'crash',0,solo?.85:.55);
   for(let x=0;x<cutoff;x++){
     const gain=p.drum.rows[time]?.[x];
     if(gain)hit(p,time,x,Math.min(.84,gain)*(x%4?.77:1)*(tight?.84:1)*(.91+((seed>>>x)%11)/100));
     if(sparse&&x%4===2&&x!==6)p.drum.rows[time][x]=0;
   }
   if(tag&&!fill&&!sparse&&p.drum.rows.hhc[14]&&late){
     p.drum.rows.hhc[14]=0;hit(p,'hho',14,.47);
   }
   if(!fill&&tag&&!sparse&&(seed>>>7)%4===1){
     hit(p,'snare',11,.3);hit(p,'snare',12,.8);
     if(busy||solo){hit(p,'tom1',14,.69);hit(p,'floor',15,.72);}
   }
   return p;
 }

 function bandHit(song,t,at,x,len,gain,high=false){
   const ch=chord(song,at+x);
   const p=fresh(t,'Band hit');
   if(t.type==='drums'){
     hit(p,'kick',x,.94);hit(p,'crash',x,.67);
     if(x>=8){hit(p,'hhc',x-4,.42);hit(p,'snare',x-2,.55);}
   }else if(t.type==='bass'||t.styleTrack==='bass'){
     const pitch=nearest(34,[ch.root],28,42);
     put(p,x,len,pitch,gain,{accent:true},D.autoFretBass(pitch));
   }else if(t.type==='guitar'){
     for(const pos of shape(ch,'shell',high?7:4))put(p,x,len,pos.pitch,gain,{accent:true},pos);
   }else{
     const root=nearest(51,[ch.root],45,57);
     for(const d of [0,ch.third,ch.fifth,ch.seventh])put(p,x,len,root+d,gain-5,{accent:true});
   }
   return p;
 }
 function countPickup(t,seed,long,first){
   const p=fresh(t,'Drum pickup');
   const rolls=[
    [[0,'kick'],[4,'snare'],[6,'snare'],[8,'kick'],[10,'tom1'],[12,'tom2'],[14,'floor']],
    [[0,'hhc'],[4,'hhc'],[8,'snare'],[9,'snare'],[10,'snare'],[11,'snare'],[12,'tom1'],[13,'tom2'],[14,'floor'],[15,'bell']],
    [[0,'kick'],[3,'snare'],[4,'snare'],[6,'hho'],[8,'kick'],[11,'snare'],[12,'snare'],[14,'hho']],
    [[0,'ride'],[4,'snare'],[6,'snare'],[8,'tom1'],[10,'tom2'],[11,'tom2'],[12,'floor'],[14,'bell']]
   ];
   if(long&&first){
     for(const x of [0,4,8,12])hit(p,'hhc',x,.57);
     hit(p,'kick',0,.87);hit(p,'kick',8,.75);hit(p,'snare',4,.82);hit(p,'snare',12,.76);
   }else{
     for(const [x,row] of pick(seed,rolls))hit(p,row,x,x%4===0?.9:x%2?.49:.72);
     hit(p,'kick',8,.87);
   }
   return p;
 }
 function opening(song,o,sec,st,state){
   const b=song.gen.bluesBand,kind=b.opening;
   if(!kind)return;
   const leader={dominant:'rhythm',lowHook:'bass',guitarHook:'lead',guitarBreak:'lead',stops:'lead',pianoCut:'piano',drumTurn:'drums'}[kind];
   const track=song.tracks.find(x=>x.styleTrack===leader);
   if(kind!=='dominant'&&(!track||leader==='lead'&&track.type!=='guitar'))return;
   const flow=song.gen.arrangement;
   flow.entrance=kind;
   for(const k of ['bass','fills'])flow[k]=flow[k].filter(e=>e.bar>sec.length);
   for(let i=0;i<sec.length;i++){
     const a=pocket(song,o,sec,i),at=a.at,end=i===sec.length-1;
     for(const t of song.tracks){
       const id=t.styleTrack;
       const play=kind==='dominant'?['bass','piano','rhythm','organ','drums'].includes(id):
          t===track||kind!=='drumTurn'&&(
           kind==='stops'&&['bass','piano','rhythm','drums'].includes(id)||
           (i>=2||i===1&&kind==='guitarBreak')&&['bass','drums'].includes(id)||
           end&&id==='drums'||end&&kind==='guitarBreak'&&id==='rhythm');
       let p=null;
       if(play){
         if(kind==='dominant')p=bandHit(song,t,at,8,8,id==='bass'?95:80);
         else if(kind==='stops'&&id!=='lead')p=bandHit(song,t,at,0,end?4:1.5,88,true);
         else if(id==='drums')p=end||kind==='drumTurn'?countPickup(t,b.seed,sec.length>1,!end):drums(song,t,a);
         else if(id==='bass')p=bassFigure(song,t,a);
         else if(id==='piano')p=keyboard(song,t,a,state);
         else if(id==='rhythm'&&t.type==='guitar')p=guitarPart(song,t,a);
         else if(id==='lead'){
           const role=end?'turn':kind==='guitarBreak'?(i===2?'lift':'solo'):i===0?'hook':i===1?'answer':'echo';
           p=leadBar(song,o,t,at,role,{left:kind==='stops'?4:0,right:end?14:16,round:i,exact:i===0});
         }
       }
       if(id==='vox'&&t.lyrics)continue;
       replace(song,t,at,p);
     }
   }
 }
 function harmonySingers(song,t,a,lines,state){
   const p=fresh(t,'Backing · held syllables');
   const {i,at,v}=a;
   const number=Number(t.styleTrack.slice(2))-1;
   for(const n of lines){
     // Pitch is chosen from the same chord for all backing tracks. The
     // choir enters together on selected vowels and releases with the lead.
     if(n.start>=at+B||n.start+n.dur<=at||n.dur<2)continue;
     const j=Math.floor((n.start/16-a.bar+i)/4);
     if(!n.lyricLineEnd&&(n.dur<4||j===0||v===0||a.stop))continue;
     if(n.lyricLineEnd&&j===0&&v===0)continue;
     const x=Math.max(0,n.start-at),dur=Math.min(B-x,n.start+n.dur-(at+x));
     const ch=chord(song,at+x);
     const prev=state.get(t.id)||([54,60,66][number]);
     const options=[ch.root,degree(ch,4),degree(ch,7),degree(ch,10)].filter(c=>pc(n.pitch)!==c);
     const target=nearest(prev,[options[number%options.length]],48+number*5,63+number*5);
     state.set(t.id,target);
     if(dur>=.5)put(p,x,dur,target,53+v*3+(j===2?5:0));
   }
   return p;
 }
 function soloPart(song,o,lead,sec,a,old){
   const {b,i,at,turn,seed}=a;
   // Keep full measures of the selected player's language between statements
   // of the tune. The solo does not wait for a singer on an instrumental chorus.
   const num=song.sections.filter(s=>/solo/i.test(s.name)&&s.start<sec.start).length;
   const roles={0:'hook',4:'echo',8:'lift'};
   const turns=pick(hash(b.seed,'solo ending',num),[
     [10,'answer',11,'release'],[9,'release',11,'turn'],[10,'lift',11,'tag'],
     [7,'tag',11,'lift'],[6,'release',11,'hook'],[9,'solo',11,'answer']
   ]);
   roles[turns[0]]=turns[1];roles[turns[2]]=turns[3];
   const role=roles[i]||(!old?.notes?.length?'answer':null);
   if(!role)return;
   const opts={round:num*12+i,sectionLift:num*2+(i>=8?2:0)};
   if(turn)opts.right=pick(seed,[13,14,15,16]);
   const p=leadBar(song,o,lead,at,role,opts);
   replace(song,lead,at,p);
 }
 S.arrange=(song,o,secs,st,specs)=>{
   const b=song.gen.bluesBand;
   if(!b||o.ref)return;
   const patterns=new Map(song.patterns.map(p=>[p.id,p]));
   const vox=song.tracks.find(t=>t.styleTrack==='vox');
   const all=vox?.lyrics?D.store.trackNotes(vox):[];
   const state=new Map();
   const owned=(t,sec)=>!locked(o,secs,sec,t.styleTrack)&&!t.maestro;
   if(b.opening&&secs[0]?.type==='intro')opening(song,o,secs[0],st,state);
   for(const sec of secs){
     if(sec.coda||!['verse','solo'].includes(sec.type)||sec.length!==12)continue;
     const verse=sec.type==='verse',dialogue=verse&&song.gen.bluesDialogue?.starts.includes(sec.start);
     const round=all.filter(n=>n.start>=sec.start*B&&n.start<(sec.start+sec.length)*B);
     const tracks=song.tracks.filter(t=>owned(t,sec));
     for(let i=0;i<sec.length;i++){
       const a=pocket(song,o,sec,i),at=a.at;
       for(const t of tracks){
         const id=t.styleTrack,old=patterns.get(t.clips.find(c=>c.start===at&&c.kind==='pattern')?.patternId);
         if(id==='lead'){
           if(t.type!=='guitar'||explicit(o.leadPlan?.[sec.type])||o.melody?.hero==='off'||o.melody?.licks===false)continue;
           if(!verse)soloPart(song,o,t,sec,a,old);
           else if(!vox&&[0,2,4,8,11].includes(i))replace(song,t,at,leadBar(song,o,t,at,
             i===0?'hook':i===11?'turn':i===8?'lift':i===4?'echo':'release',{round:sec.start}));
           continue;
         }
         if(/^bv[123]$/.test(id)&&dialogue&&round.length){
           replace(song,t,at,harmonySingers(song,t,a,round,state));continue;
         }
         if(!['bass','rhythm','piano','organ','drums'].includes(id))continue;
         if((id==='bass'||id==='drums')&&o.changes==='original')continue;
         const spec=specs.find(s=>s.id===id);
         if(t.play&&t.play!==spec?.play)continue;
         let p;
         if(id==='bass'&&t.type==='bass')p=bassFigure(song,t,a);
         else if(id==='rhythm'&&t.type==='guitar')p=guitarPart(song,t,a);
         else if(id==='drums'&&t.type==='drums')p=drums(song,t,a,old);
         else if(['organ','piano'].includes(id)&&t.type!=='guitar')p=keyboard(song,t,a,state);
         if(p)replace(song,t,at,p);
       }
     }
   }
   const end=secs.at(-1);
   if(end.bluesTag){
     // State the hook over I, answer over IV, then hold V before the final tonic.
     for(const t of song.tracks){
       if(!owned(t,end))continue;
       const id=t.styleTrack;
       if(id==='lead'&&t.type==='guitar'&&o.melody?.hero!=='off'&&o.melody?.licks!==false){
         for(const [i,role] of ['hook','echo','release','turn'].entries()){
           const at=(end.start+i)*B;
           replace(song,t,at,leadBar(song,o,t,at,role,{round:end.start+i,right:i===3?12:16}));
         }
       }else if(['drums','bass','rhythm','piano','organ'].includes(id)&&o.changes!=='original'){
         const at=(end.start+3)*B;
         replace(song,t,at,bandHit(song,t,at,0,12,99,true));
       }
     }
   }
   for(const t of song.tracks)t.clips.sort((a,b)=>a.start-b.start);
 };

 // This preview uses the same seed, form and progression resolver as Create.
 S.canTrade=(o,secs)=>{
   const s=secs.find(x=>x.type==='verse'&&x.length===12);
   return Boolean(s&&o.vocals==='singer'&&o.lyricsId!=='off'&&
     o.tracks?.lead?.on&&/guitar|strat|les paul/i.test(o.tracks.lead.inst)&&
     ['auto','fills'].includes(o.leadPlan?.verse||'auto')&&!locked(o,secs,s,'lead')&&!locked(o,secs,s,'vox'));
 };
 S.preview=(o,secs,st,lens)=>{
   const el=D.el,sg=D.songgen;
   const mode=P.balance(o);
   const box=el('div',{class:'blues-preview','aria-label':'Blues verse preview'});
   const valid=S.canTrade(o,secs);
   const active=valid?({twelve:'12-bar dialogue',voice:'Longer vocals',guitar:'Longer guitar',equal:'Equal turns',mixed:'Mixed answers'})[mode]:'Custom parts';
   box.appendChild(el('div',{class:'blues-head'},[el('strong',{},active),
     el('span',{},'Verse · '+(o.bluesExchange&&o.bluesExchange!=='auto'?'Manual':'Auto'))]));
   const directed=['color','prog','rhythm'].some(p=>explicit(o.director?.harmony?.[p]?.verse));
   if(!valid||mode!=='twelve'||directed){
     box.appendChild(el('div',{class:'blues-help'},!valid?'To trade phrases, use a singer with lyrics and a lead guitar set to Auto or Fills. Manual parts stay in control.':
       directed?'Part Director sets the chords. Your vocal and guitar timing is preserved.':({
         voice:'The singer leads most of each four-bar line. Short guitar fills answer the last word.',
         equal:'Each four-bar line gives two bars to the singer and two to the guitar.',
         guitar:'Short vocal calls leave room for extended guitar answers.',
         mixed:'Three different exchanges in each verse, timed to the words.'
       })[mode]));
     return box;
   }
   const h=S.harmony(sg.chooseProgs(st,o.mode,o.progs,o.seed||1,lens,o.chamber),o,secs);
   const chords=h.verse.split(/\s+/).filter(Boolean),flats=sg.prefersFlats(o.key,o.mode);
   const grid=el('div',{class:'blues-grid'});
   for(let i=0;i<12;i++){
     const name=chords[i%chords.length].split('-').map(t=>sg.romanToName(t,o.key,flats)).join(' · ');
     const voice=[0,1,4,5,8,9,10].includes(i),player=voice?'Voice':'Guitar';
     grid.appendChild(el('div',{class:'blues-measure '+(voice?'call':'reply'),title:'Bar '+(i+1)+' · '+player+' · '+name},
       [el('span',{},(i+1)+' · '+player),el('b',{},name)]));
   }
   box.appendChild(grid);
   box.appendChild(el('div',{class:'blues-help'},'Change the timing in Arrangement → Vocal & guitar. Solos keep the full twelve bars.'));
   return box;
 };
 // Automatic words use complete rhyming pairs. Repeating A with a new
 // inflection followed by B avoids losing the fourth line of every quatrain.
 S.lyricLines=(song,sec,doc,original)=>{
   const info=song.gen.bluesDialogue,b=song.gen.bluesBand;
   const verse=info?.starts.indexOf(sec.start)??-1;
   if(!b?.couplets||verse<0||info.balance!=='twelve')return original;
   const source=verse<2?doc.sections.verse:doc.sections.verse2;
   if(!source||source.length<4)return original;
   const at=2*(verse%2);
   return [source[at],source[at],source[at+1]];
 };

 // The one-track dialog writes through autogen's own bar writer so undo,
 // section limits, linked patterns and "empty bars only" still work.
 S.regenerate=(ctx,results)=>{
   const base=D.store.song,opts=ctx.opts,t=ctx.track,id=t.styleTrack;
   if(!base.gen?.bluesBand||!opts.bluesReroll||opts.play||opts.register||opts.sectionAs||opts.levels||
      !['lead','rhythm','piano','bass','drums','organ'].includes(id))return;
   const permitted={lead:['melody'],rhythm:['strum','harmony'],piano:['harmony'],organ:['harmony'],bass:['bass'],drums:['drums']};
   if(!permitted[id].includes(ctx.role)||base.gen.opts.ref||t.maestro)return;
   const band={...base.gen.bluesBand,seed:hash(base.gen.bluesBand.seed,'part',opts.seed,id)};
   const o={...base.gen.opts,density:opts.density??base.gen.opts.density,melody:{...base.gen.opts.melody,...opts.melody}};
   if(o.melody.hero&&players[o.melody.hero])band.hero=o.melody.hero;
   if(id==='rhythm'){
     // Keep the same harmonic rhythm and hook but move the accents and the
     // comping hand for this take, even when the original uses a strict riff.
     band.variation=(band.variation+1+band.seed%3)%4;
   }
   if(opts.techniques===false)o.melody={...o.melody,bends:false,vibrato:false,slides:false};
   const work={...base,patterns:[],gen:{...base.gen,bluesBand:band}};
   const vox=base.tracks.find(x=>x.styleTrack==='vox');
   const sung=vox?.lyrics?D.store.trackNotes(vox):[],state=new Map();
   const sections=ctx.an.sections.list;
   for(const {sec,bars} of results){
     if(sec.length!==12||!['verse','solo'].includes(sec.type)||explicit(o.leadPlan?.[sec.type])&&id==='lead'||
        bars.length!==12||locked(o,sections,sec,id))continue;
     const buffer={...t,clips:[]};
     const trade=id==='lead'&&t.type==='guitar'&&sec.type==='verse'&&work.gen.bluesDialogue?.starts.includes(sec.start);
     if(trade&&!S.answer(work,o,sec,buffer,sung))continue;
     if(id==='lead'&&sec.type==='verse'&&!trade)continue;
     for(const [i,bar] of bars.entries()){
       const a=pocket(work,o,sec,i);
       const old=id==='drums'?{drum:{rows:bar.rows}}:{notes:bar.notes};
       let p;
       if(id==='lead'&&t.type==='guitar'){
         if(sec.type==='solo')soloPart(work,o,buffer,sec,a,old);
         const clip=buffer.clips.find(c=>c.start===a.at);
         if(clip)p=work.patterns.find(x=>x.id===clip.patternId);
         else if(trade)bar.notes=[];
       }else if(id==='bass'&&t.type==='bass')p=bassFigure(work,t,a);
       else if(id==='rhythm'&&t.type==='guitar')p=guitarPart(work,t,a);
       else if(id==='drums'&&t.type==='drums')p=drums(work,t,a,old);
       else if(['organ','piano'].includes(id)&&t.type!=='guitar')p=keyboard(work,t,a,state);
       if(p?.drum)bar.rows=p.drum.rows;
       else if(p?.notes)bar.notes=p.notes.map(n=>{
         const {id,...copy}=n;
         if(opts.techniques===false)copy.tech={};
         return copy;
       });
     }
   }
 };

})(window.SDAW);
