// Ballad prelude and singer entrance. Only called while composing a new song.
(function(D){
 'use strict';
 const pc=x=>(x%12+12)%12,dist=(a,b)=>Math.min(pc(a-b),pc(b-a));
 const range=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
 const nearest=(list,cost)=>list.reduce((a,b)=>cost(b)<cost(a)?b:a);
 function harmony(song,t){
   const chord=D.parseChord(song.chords.findLast(x=>x.tick<=t)?.name||song.key)||{root:0,intervals:[0,4,7]};
   const {root,intervals}=chord,pcs=intervals.map(i=>pc(root+i));
   const scale=D.scalePCs(song.key,song.scale==='minor'?'Natural Minor':'Major');
   const add=[2,9,11,10].filter(i=>scale.includes(pc(root+i))&&!pcs.includes(pc(root+i))
     &&!(i===11&&intervals.includes(10))&&!(i===10&&intervals.includes(11))
     &&!(i===9&&(intervals.includes(10)||intervals.includes(8)))&&!(i===11&&intervals.includes(3)));
   return {pcs,bass:chord.bass??root,colors:add.map(i=>pc(root+i)),scale};
 }
 function settle(song,t,others,B){
   // Work on the singer's own entrance, after the duet has traded lines.
   const line=D.store.trackNotes(t).sort((a,b)=>a.start-b.start);
   if(!line.length)return;
   const first=Math.floor(line[0].start/B)*B;
   const early=line.filter(n=>n.start<first+B*6);
   let row=[],last;
   for(const n of early){
     const bar=Math.floor((n.start-first)/B),top=[65,66,67,67,70,73][bar];
     const ch=harmony(song,n.start),mate=others.find(q=>q.start<=n.start&&q.start+q.dur>n.start);
     const long=n.dur>=3||n.start%4===0;
     const next=range(57,top).map(p=>{
       const d=dist(p,n.pitch),gap=mate?pc(Math.abs(p-mate.pitch)):null;
       let cost=d*1.5+Math.abs(p-(62+bar*.75))*.32+(p===n.pitch?-1:0);
       if(!ch.pcs.includes(pc(p)))cost+=ch.scale.includes(pc(p))?(long?3.7:1):9;
       if(mate)cost+=[1,11,6].includes(gap)?16:[0,2,10].includes(gap)?5:0;
       let score=Infinity,parent;
       for(const prev of row){
         const step=p-prev.p,desired=Math.max(-5,Math.min(5,n.pitch-last.pitch));
         const a=prev.score+Math.abs(step-desired)*.69+Math.max(0,Math.abs(step)-4)*2.5;
         if(a<score){parent=prev;score=a}
       }
       return {p,parent,score:cost+(row.length?score:0),n,bar};
     });
     row=next;last=n;
   }
   for(let x=nearest(row,a=>a.score);x;x=x.parent){
     const n=x.n._ref;
     n.pitch=x.p;n.vel=Math.min(n.vel??80,68+x.bar*4);
     n.tech={...n.tech,vocalEnergy:Math.min(n.tech?.vocalEnergy??.5,.31+x.bar*.065)};
     for(const k of ['vocalClimax','belt','belting'])delete n.tech[k];
     if(n._vocalArcApplied)n._vocalArcApplied={...n._vocalArcApplied,pitch:n.pitch,vel:n.vel};
   }
 }
 // Search playable chord shapes under the entire upper line. Fretted notes
 // share one four-fret position. Open strings may ring outside that position.
 function shape(ch,top,hand){
   const tuning=CONFIG.guitar.tuning;
   let best=null;
   for(let pos=1;pos<=10;pos++){
     const strings=tuning.map((base,s)=>[0,pos,pos+1,pos+2,pos+3].map(f=>({pitch:base+f,string:s,fret:f})));
     const high=strings.slice(4).flat();
     const melody=[];
     let error=0;
     for(const [i,p] of top.entries()){
       const pool=high.filter(n=>ch.pcs.includes(pc(n.pitch))||ch.colors.includes(pc(n.pitch))||(i&&ch.scale.includes(pc(n.pitch))));
       if(!pool.length)break;
       const val=n=>Math.abs(n.pitch-p)+(n.pitch===melody.at(-1)?.pitch&&p!==top[i-1]?3:0);
       const pick=nearest(pool,val);error+=val(pick);melody.push(pick);
     }
     if(melody.length!==top.length)continue;
     const limit=Math.min(...melody.map(n=>n.string));
     const low=strings.slice(0,3).flat().filter(n=>pc(n.pitch)===ch.bass);
     for(const bass of low){
       const pool=strings.slice(bass.string+1,limit).flat().filter(n=>n.pitch>bass.pitch+3&&n.pitch<Math.min(...melody.map(n=>n.pitch))-1&&
         (ch.pcs.includes(pc(n.pitch))||ch.colors.includes(pc(n.pitch))));
       for(const m of [[],...pool.map(n=>[n]),...pool.flatMap(n=>pool.filter(v=>v.string>n.string&&v.pitch>n.pitch+1).map(v=>[n,v]))]){
         const pcs=new Set([...m.map(n=>pc(n.pitch)),pc(melody[0].pitch),pc(bass.pitch)]);
         const score=error*1.8+Math.abs(pos-hand)*.38+pos*.1-1.4*pcs.size-(pcs.has(ch.pcs[1])?4:0)
           -(ch.colors.some(c=>pcs.has(c))?3:0)-m.length;
         if(!best||score<best.score)best={score,pos,melody,lower:[bass,...m]};
       }
     }
   }
   return best;
 }
 function prelude(song,o,secs,leads){
   const sec=secs[0],kind=song.gen.arrangement?.entrance;
   if(sec?.type!=='intro'||!['ivory','nylon','velour','lace','one','layer','pianoStill'].includes(kind))return;
   const stop=sec.length*16,short=['one','layer'].includes(kind);
   const targets=song.tracks.filter(t=>t.clips.some(c=>c.start===0)&&
     (/piano|rhodes/i.test(t.instrument)||t.type==='guitar'));
   if(!targets.length)return;
   const t=targets[0],g=t.type==='guitar';
   const len=short?Math.min(stop,...song.tracks.filter(x=>x!==t).flatMap(x=>x.clips.map(c=>c.start))):stop;
   if(len<4)return;
   const seed=D.phrasing.hash(o.seed,937),s=D.store;
   const hook=secs.find(x=>x.type==='chorus'),start=(hook?.start??sec.length)*16;
   const sources=[...leads,...song.tracks.filter(x=>x.styleTrack==='lead')];
   const lines=sources.map(x=>s.trackNotes(x).sort((a,b)=>a.start-b.start));
   const line=lines.map(l=>l.filter(n=>n.start>=start&&n.start<start+64)).find(l=>l.length>=3)
     ||lines.map(l=>l.filter(n=>n.start>=stop)).find(l=>l.length>=3);
   const fallback=[[0,2,5,4,2,0],[0,5,4,2,-2,0],[0,-2,2,7,5,4],[0,3,7,9,7,3]][seed%4];
   const motif=line?line.slice(0,7).map(n=>Math.max(-7,Math.min(8,n.pitch-line[0].pitch))):fallback;
   const p=D.makePattern('notes',g?'Prelude · chord melody':'Prelude · song theme',len,t.color);
   const push=(n,start,dur,vel,voice)=>p.notes.push({id:D.uid('n'),start,dur,pitch:n.pitch,vel,voice,tech:{},...n});
   const ticks=[...new Set([0,...song.chords.map(c=>c.tick).filter(x=>x>0&&x<len),...range(1,Math.ceil(len/16)).map(i=>i*16).filter(x=>x<len),len])].sort((a,b)=>a-b);
   let hand=3,last=g?66:72,prev=[52,57,61],k=0;
   for(let j=0;j<ticks.length-1;j++){
     const a=ticks[j],d=ticks[j+1]-a,ch=harmony(song,a),final=a+d===len;
     const rhythm=[[0,6,8,12],[0,4,10,12],[0,3,6,12],[0,6,10],[0,4,7,10,14]][(seed+j%2)%5];
     const beats=(d>=12?rhythm:d>=6?[0,Math.floor(d*.6)]:[0]).filter(x=>x<d&&(!final||x<d*.68));
     if(a%32===0)k=0;
     const anchor=(g?66:72)+(a>=32?2:0);
     let top=beats.map((b,i)=>{
       const target=anchor+motif[k++%motif.length];
       const pool=range(g?60:64,g?75:83).filter(x=>(i===0||final&&i===beats.length-1?[...ch.pcs,...ch.colors]:ch.scale).includes(pc(x)));
       last=nearest(pool,x=>Math.abs(x-target)+.32*Math.abs(x-last)+(x===last?2.6:0));
       return last;
     });
     let lower,melody;
     if(g){
       const voicing=shape(ch,top,hand);
       if(!voicing)return;
       last=voicing.melody.at(-1).pitch;
       hand=voicing.pos;lower=voicing.lower;melody=voicing.melody;
     }else{
       const bass=nearest(range(36,49).filter(x=>pc(x)===ch.bass),x=>Math.abs(x-43));
       const pcs=[ch.pcs[1],ch.colors[(seed+j)%ch.colors.length]??ch.pcs[2],ch.pcs[3]??ch.pcs[2]];
       const inner=[];
       for(const [i,c] of pcs.entries()){
         const choices=range(bass+5,Math.min(...top)-2).filter(x=>pc(x)===c&&inner.every(v=>Math.abs(v-x)>1));
         if(choices.length)inner.push(nearest(choices,x=>Math.abs(x-prev[i])));
       }
       inner.sort((a,b)=>a-b);prev=prev.map((x,i)=>inner[i]??x);
       lower=[bass,...inner].map(pitch=>({pitch}));melody=top.map(pitch=>({pitch}));
     }
     const lift=Math.round(7*Math.sin(Math.PI*a/len));
     lower.forEach((n,i)=>{
       const lag=i&&d>=8?(g?(i===1&&j%2?2:0):((seed+j)%3===0?i: i===1?0:2)):0;
       push(n,a+lag,Math.max(.125,d-lag-.45),(i?44+lift:51+lift)-(g?8:0),1);
     });
     beats.forEach((b,i)=>push(melody[i],a+b,Math.max(.125,(beats[i+1]??d)-b-(final&&i===beats.length-1?1:.15)),(i?62:69)+lift-(final?5:0)-(g?(i?9:11):0),0));
   }
   const old=new Set(t.clips.filter(c=>c.start<len).map(c=>c.patternId));
   s.carve(t,0,len);
   const keep=new Set(song.tracks.flatMap(x=>x.clips.map(c=>c.patternId)));
   song.patterns=song.patterns.filter(x=>!old.has(x.id)||keep.has(x.id));
   p.notes.sort((a,b)=>a.start-b.start||b.pitch-a.pitch);
   song.patterns.push(p);s.placePattern(t,p,0,len);
   song.gen.prelude={kind,track:t.id,source:line?'song':'gesture',length:len};
 }
 D.balladPrelude=(song,o,secs)=>{
   if(!D.balladSolo.isBallad(o)||o.ref||o.director?.enabled)return;
   const leads=song.tracks.filter(t=>['vox','vox2'].includes(t.styleTrack));
   for(const t of leads)if(t.params?.vv?.voice==='power01c')settle(song,t,leads.filter(x=>x!==t).flatMap(x=>D.store.trackNotes(x)),D.barTicks(song));
   if(D.barTicks(song)===16)prelude(song,o,secs,leads);
 };
})(window.SDAW);
