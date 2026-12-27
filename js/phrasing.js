// Melodic gestures shared by the bar editor and the ballad arranger.
(function(D){
 'use strict';
 const P=D.phrasing={},clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
 P.hash=(seed,bar)=>{
   let x=Math.imul((seed|0)^Math.imul(bar+1,0x45d9f3b),0x85ebca6b);
   x=Math.imul(x^(x>>>16),0xc2b2ae35);
   return (x^(x>>>13))>>>0;
 };
 const nearest=(list,p)=>list.reduce((a,b)=>Math.abs(b-p)<Math.abs(a-p)?b:a);
 P.tones=(song,at,lo,hi,scale=false)=>{
   const c=D.parseChord(song.chords.findLast(x=>x.tick<=at+.0001)?.name||song.key);
   const notes=(c?.intervals||[0,4,7]).slice(0,3).map(i=>((c?.root||0)+i+12)%12);
   if(scale)notes.push(...D.scalePCs(song.key,song.scale==='minor'?'Natural Minor':'Major'));
   return Array.from({length:hi-lo+1},(_,i)=>i+lo).filter(p=>notes.includes(p%12));
 };
 const shapes=[
  [[0,1,2,1,0,-1,0],[5,2,1,1,2,2,6]],[[0,-1,0,2,1],[4,1,2,2,6]],
  [[0,1,2,1,0,-1,-2],[4,2,2,1,1,2,7]],[[0,1,-1,0],[5,2,2,5]],
  [[0,2,3,2,1,0],[4,2,1,1,2,7]],[[0,-2,-1,0],[4,2,2,8]],
  [[0,1,0,-1,0,2,1,0],[3,1,1,2,2,2,2,6]],[[0,-1,-2,-1,0],[6,1,2,2,8]]
 ];
 P.turns=(song,track,sec,o={})=>{
   const B=D.barTicks(song),a=sec.start*B,L=sec.length*B;
   const h=P.hash(o.seed,sec.start),diva=['diva01j','power01c'].includes(track.params.vv.voice);
   const range=D.rockVoices.current(track)?.range||D.CONFIG_VV.voices.find(x=>x.id===track.params.vv.voice)?.range||[48,72];
   const lo=Math.max(range[0],diva?56:47),hi=Math.max(lo+7,Math.min(range[1]-1,diva?75:69));
   const style=o.turn||'auto',requested=({long:1,short:1,pair:2,trio:3})[style]||[1,2,2,3,1][h%5];
   const count=Math.min(requested,Math.max(1,Math.floor(L/23)));
   const slot=L/count,events=[];
   for(let j=0;j<count;j++){
     const x=P.hash(h,j+11),end=j===count-1;
     const how=style==='long'||(count===1&&style==='auto'&&h%2===0);
     const duration=Math.min(Math.floor(slot*(L<=16?.78:.47)),Math.round((how?30+x%9:style==='short'?9+x%4:13+x%9)*B/16),Math.floor(song.tempo*.42));
     const span=Math.max(3,duration);
     const start=a+Math.round(j*slot+(slot-span)*(.28+(x%5)*.1));
     const vowel=o.vowel&&o.vowel!=='auto'?o.vowel:['oh','ah','ooh'][((h>>>4)+j)%3];
     let [steps,weights]=shapes[(diva?[0,2,4,6,1,7]:[3,5,1,0,7,4])[x%6]];
     if(o.role==='vowels'){steps=[0,1,0];weights=[6,2,7]}
     if(o.role==='response'){steps=[-1,1,0,-2];weights=[2,2,1,4]}
     if(span<9){steps=[0,1,0];weights=[3,1,4]}
     if(how&&span>=24&&o.role!=='vowels'){steps=[0,-1,0,...steps];weights=[5,2,2,...weights]}
     const centre=lo+(hi-lo)*(o.register==='top'?.79:o.register==='low'?.25:.45+.2*(j+1)/count);
     const anchor=nearest(P.tones(song,start+span-.01,lo,hi),centre);
     const total=weights.reduce((a,b)=>a+b),notes=[];
     let pos=0,cum=0;
     for(const [k,step] of steps.entries()){
       cum+=weights[k];
       const next=clamp(Math.round(cum/total*span),pos+1,span-(steps.length-1-k));
       const dur=next-pos,at=start+pos,final=k===steps.length-1;
       const scale=P.tones(song,at,lo,hi,true),idx=scale.indexOf(nearest(scale,anchor));
       let pitch=scale[clamp(idx+step-steps.at(-1),0,scale.length-1)];
       if(!k||dur>=4)pitch=nearest(P.tones(song,at,lo,hi),pitch);
       if(final)pitch=anchor;
       else if(pitch===notes.at(-1)?.pitch)pitch=nearest(scale.filter(p=>p!==pitch),pitch+Math.sign(step-steps[k-1]));
       const energy=.43+.31*Math.sin(k*Math.PI/(steps.length-1))+(end?.05:0);
       notes.push({id:D.uid('n'),start:pos,dur,pitch,voice:0,vel:clamp(Math.round((D.maestro.CONFIG.dynVel[o.dyn]||86)+(energy-.55)*52-(final?9:0)),30,121),tech:{vocalEnergy:energy}});
       pos=next;
     }
     events.push({notes,vowel,start,length:span});
   }
   return events;
 };
 P.writeTurns=(song,t,sec,o)=>{
   const B=D.barTicks(song),start=sec.start*B,stop=start+sec.length*B,s=D.store;
   const previous=D.lyrics.capture(t);
   const events=P.turns(song,t,sec,o);
   s.carve(t,start,stop-start);
   const alignment=[];
   for(const n of s.trackNotes(t)){
    const old=previous?.get(n.start.toFixed(5)+'|'+n.id);
    if(old)alignment.push({...old,at:D.lyrics.key(n)});
   }
   for(const e of events){
     const p=D.makePattern('notes','Vocal · '+e.vowel+' · '+sec.name,e.length,t.color);
     p.notes=e.notes;song.patterns.push(p);
     const clip=s.placePattern(t,p,e.start,e.length);clip.vocalAside=true;
     e.notes.forEach((n,k)=>alignment.push({at:clip.id+'|'+n.id+'|0',word:e.vowel,text:k?'':e.vowel,key:e.vowel,index:0,syllabic:'single',extend:k>0,lineEnd:k===e.notes.length-1}));
   }
   t.clips.sort((a,b)=>a.start-b.start);
   t.lyrics={version:1,language:'en',text:'',sections:{},...t.lyrics,enabled:true,show:t.lyrics?.show!==false,alignment};
   return events;
 };
 // Two-bar questions with space before the answer. Return to the opening shape with a changed cadence.
 P.line=(song,a,bars,seed,lo,hi,level,kind)=>{
   const B=D.barTicks(song),h=P.hash(seed,a),notes=[];
   const motif=[[0,2,1,-1],[0,-2,1,0],[0,1,3,2],[1,0,-2,0],[-1,1,0,2],[0,1,-1,-2]][h%6];
   const cells=[[[0,6],[7,2],[9,6]],[[2,3],[5,2],[7,2],[9,6]],[[0,9],[10,3]],[[3,3],[6,2],[8,7]],[[0,4],[4,2],[6,2],[8,5]],[[0,11],[12,2]]];
   let prev=(lo+hi)/2;
   for(let b=0;b<bars;b++){
     const last=b===bars-1,peak=Math.sin(Math.PI*(b+1)/(bars+1)),centre=(lo+hi)/2-3+peak*5;
     const rhythm=kind==='echo'?[[8,2],[10,2],[12,3]]:last?[[0,3],[3,2],[5,9]]:cells[((h>>>6)+b%4+(b>=4&&b%2?2:0))%6];
     for(const [k,[step,length]] of rhythm.entries()){
       const start=a+b*B+Math.round(step*B/16),dur=Math.max(.5,Math.round(length*B/16));
       const pool=P.tones(song,start,lo,hi),pitch=nearest(pool,.74*(centre+motif[k]*(b%2?-1:1)*2)+.26*prev);
       const vel=clamp(Math.round(level+9*peak-4*k+(b%2?-4:0)),31,116);
       notes.push({id:D.uid('n'),start,dur,pitch,voice:0,vel,tech:dur>5&&kind!=='keys'?{vibrato:true}:{}});
       prev=pitch;
     }
   }
   return notes;
 };
})(window.SDAW);
