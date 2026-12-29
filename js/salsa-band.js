/* Original salsa arrangements. One bar = 16 ticks, one full 2–3 cycle = 32.
   All decisions are made at composition time. The sections still belong to
   the ordinary pattern editor and the singer keeps the same pulse grid. */
(function(D){
 'use strict';
 const util=()=>D.autogen.util;
 const rng=(seed,part)=>util().makeRand(util().hash('salsa|'+part+'|'+seed));
 const automatic=x=>!x||x==='auto';
 const enabled=o=>o.genre==='Salsa'&&!o.ref&&!o.director?.enabled&&!o.lyricSheet&&
   !D.songgen.planActive(o.leadPlan)&&(D.soneo.enabled(o)||o.vocals==='instrumental');
 const S=D.salsaBand={enabled};
 const openings=['metales','piano','timbales','flauta','bajo','diálogo','campana','descarga'];
 const endings=['corte','abanico','escalera','eco','sostenido','contratiempo'];
 const changes={
   major:{
    intro:['I6 IV6 ii7 V7','I-VI7 ii7-V7 I6 V7','ii7 V7 Imaj7 V7','IV6 iv6 I-VI7 ii7-V7','I6 I6 IV-V7 I6','vi7 II7 ii7 V7'],
    verse:['Imaj7 iii7 IV6 V7','I6 VI7 ii7 V7','I IV6 I V7','Imaj7 IVmaj7 iii7-VI7 ii7-V7','I ii7 iii7 IV-V7'],
    chorus:['I-IV V7-IV','ii7-V7 I6','I6 IV6 V7 IV6','I6 VI7 ii7 V7','I-IV ii7-V7','I6 I6 IV6-V7 I6'],
    solo:['ii7 V7 I6 VI7','I6-IV V7-IV','I6 vi7 ii7 V7','I7 IV7 II7 V7'],
    outro:['IV6 iv6 V7 I6','I6 VI7 ii7-V7 I69','ii7 V7 V7 I','I-IV ii7-V7 I-V7 I6','IV6 I6 II7-V7 I','I6 ii7 V7 Imaj7']
   },
   minor:{
    intro:['i iv V7 i','i7 bVII bVI V7','iv7 bVII7 bIII V7','i-V7 i iv6 V7','i6 bVI iiø V7','i-iv V7-i iv-V7 i'],
    verse:['i iv7 iiø V7','i bVII bVI V7','i i7 iv6 V7','i bIII iv V7','i iv7 bVII7 bIII bVI iv iiø V7'],
    chorus:['i-iv V7-i','i7 iv7 V7 i','iiø-V7 i','i bVII bVI V7','i7-iv7 i-V7','i6 iv6 V7-iv i'],
    solo:['i7 iv7 iiø V7','i-iv V7-i','iv7 bVII7 bIII V7','i bVII bVI V7'],
    outro:['iv7 iiø V7 i6','i-bVII bVI V7 i','iv i V7 i','i-iv V7-i iiø-V7 i6','bVI iv6 V7 i','i7 iiø V7 i']
   }
 };
 S.mode=seed=>rng(seed,'mode').chance(.42)?'major':'minor';
 S.flute=seed=>rng(seed,'flute').chance(.39);
 S.balance=(song,t)=>{
   const meta=song.gen.salsaBand,m=t.mixLevel;
   if(!meta||!m||!['piano','lead','trumpet','trombone','congas','bongo','guiro','timbales'].includes(t.styleTrack))return;
   let turn=0;
   for(const sec of song.sections){
     if(!/Mambo/.test(sec.name))continue;
     const solo=meta.solos[turn++];
     if(!solo)continue;
     const offset=solo===t.styleTrack?(solo==='piano'?3.4:solo==='timbales'?2.2:1.6):
       t.styleTrack==='congas'&&solo==='timbales'?-4:t.styleTrack==='guiro'?-3:-1.6;
     m.secDb??={};m.secDb[sec.id]=(m.secDb[sec.id]??m.roleDb)+offset;
   }
 };
 const keyMap={major:[0,2,3,5,7,9,10],minor:[0,2,4,5,7,9,11]};
 S.key=(seed,mode)=>rng(seed,'key').pick(keyMap[mode]);
 S.harmony=(out,mode,chosen,seed,lens)=>{
   for(const [group,list] of Object.entries(changes[mode])){
     if(!automatic(chosen?.[group])){out[group]=chosen[group];continue;}
     const valid=list.filter(x=>!lens?.[group]||lens[group]%x.split(' ').length===0);
     out[group]=rng(seed,group).pick(valid.length?valid:list);
   }
   return out;
 };
 function plan(o){
   const on=id=>!!o.tracks?.[id]?.on,soloPiano=on('piano')&&o.tracks.piano.play==='mix'&&/piano|keys/i.test(o.tracks.piano.inst);
   const flute=on('lead')&&/flute/i.test(o.tracks.lead.inst);
   const pool=[...(on('timbales')?['timbales','timbales']:[]),...(soloPiano?['piano','piano']:[]),
     ...(on('trumpet')?['trumpet','trumpet']:[]),...(flute?['lead']:[])];
   const a=rng(o.seed,'mambo'),solo=a.pick(pool);
   const names={piano:soloPiano,metales:on('trumpet'),timbales:on('timbales'),bajo:on('bass'),campana:on('bongo'),flauta:flute,
     diálogo:on('trumpet')&&soloPiano,descarga:pool.length>0};
   const open=rng(o.seed,'entry').pick(openings.filter(k=>names[k]))||'conjunto';
   const close=rng(o.seed,'finish').pick(endings.filter(k=>k!=='abanico'||on('timbales')));
   return {open,close,solos:[solo,a.pick(pool.filter(x=>x!==solo))||solo].filter(Boolean),
     piano:rng(o.seed,'guajeo').int(0,5),bell:rng(o.seed,'bell').int(0,3)};
 }
 S.style=(st,o)=>{
   const meta=plan(o);
   const structures={};
   for(const [k,f] of Object.entries(st.structures)){
     const intro=k==='Short'?4:rng(o.seed,'length').pick([4,8,8,12]);
     const outro=['escalera','eco'].includes(meta.close)?8:4;
     let str=f;
     if(automatic(o.entrance))str=str.replace(/^Intro:\d+/,'Intro:'+intro);
     if(automatic(o.closeStyle)&&automatic(o.ending))str=str.replace(/Outro:\d+$/,'Outro:'+outro);
     if(k==='Short'&&!str.includes('Mambo:'))str=str.replace('Outro:', 'Mambo:4 Outro:');
     structures[k]=str;
   }
   const tracks=st.tracks.map(t=>{
     if(t.id==='bongo')return {...t,name:'Bongó / Campana'};
     if(t.id!=='piano')return t;
     const guajeos=[
       'A...A.B...B.A.N...B.A...A.B...N.','..A...B.A...N...B...A.B...A...N.',
       'A.....B...A.B.N...B...A.B...N...','..B.A...B...A.N.A.....B...A...N.',
       'A...B...A.B...N...B.A...B.A.N...','..A.B.A...B...N.A...B.A...B.N...'
     ];
     const light=['A.....B.....A.N...A...B.....A.N.','..A...B.....N...A.....B...A...N.','A.....B...A...N...A.....B...N...'];
     return {...t,p:{...t.p,montuno:{verse:guajeos[meta.piano]},'montuno-light':{verse:light[meta.piano%3]}}};
   });
   return {...st,tracks,structures,salsaBand:meta};
 };
 // Pressure at the mouth of the bell (capitals) alternates with the higher
 // closed stroke. A bongo player swaps instruments during the montuno.
 const bells=[
 'X...x.x.X...x.x.X...x...X...x.x.',
 'X...x.x.X...x...X...x.x.X...x.x.',
 'X...x.x.X...x.x.X...x.x.X...x...',
 'X...x...X...x.x.X...x.x.X...x.x.'
 ];
 const shells=['X...x.x...x...x.X...x...X.x...x.','X...x.x...X.x...X.x...x...X...x.','..x.X...x.x...X.X...x...X.x...x.'];
 const mambo=['..x...X...x...x...X...x...x.X...','..x...x...X...x...x...X...x...x.','..x...X...x...x...x...X...x...x.'];
 const fills=['H..h..LH.h.hL.L.','l.H...r.hhlhL.H.','H.h.l.l.H...hhlL','r.r.H..hL.h.HhLl','..H.l.h.HhlhL.hL'];
 const breaks=[
 ['H...r.h.L...h.H.','..L.H...r.r.HhLl','r.h.L.h...H.l.H.','L...l.H.HhlhL.H.'],
 ['L.h...H.h.l.H...','HhL...r.r.H...L.','..r.Hhl.HhL...l.','L.H.r.h.L...hhlH'],
 ['r.r...h.L.H...r.','r.r...h.L.HhL.H.','H.hlH...L.l.H.h.','..L.h.H.hhlhL...'],
 ['H..hL.h...H.h.L.','....L.hlH.r.r.h.','HhlhL...HhlhL.h.','l.l.H.h.H...hhlL']
 ];
 const pc=x=>(x%12+12)%12;
 const nearest=(goal,tones,lo,hi)=>{
   let best=lo,cost=999;
   for(let p=lo;p<=hi;p++)if(tones.includes(pc(p))&&Math.abs(goal-p)<cost){best=p;cost=Math.abs(goal-p)}
   return best;
 };
 const phrases=[[0,3,2,1,4,3,2,0,-1,0],[0,2,4,5,4,1,2,0,-2,0],[2,1,0,4,3,2,5,4,2,1],[0,-1,2,3,1,4,2,1,0,2],[0,4,2,3,4,6,4,2,1,0]];
 const pianoRuns=[[0,2,4,5,6,8,10,11,12,13,14],[2,4,6,7,8,9,10,12,14],[0,1,2,3,4,6,8,10,11,12,14],[0,4,6,8,9,10,11,12,13,14,15]];
 const calls=[[0,4,6,10,12],[2,6,8,10,14],[0,2,6,12],[0,6,10,12,14],[2,4,6,10,12,14]];
 S.write=(song,o,style)=>{
   if(!style.salsaBand)return;
   const meta=song.gen.salsaBand={...style.salsaBand};
   meta.solos=meta.solos.slice(0,song.sections.filter(sec=>/Mambo/.test(sec.name)).length);
   const R=rng(o.seed,'phrase'),theme=R.pick(phrases),figure=R.int(0,calls.length-1);
   const ts=Object.fromEntries(song.tracks.map(t=>[t.styleTrack,t]));
   const tracks=['congas','timbales','bongo','clave','guiro','bass','piano','trumpet','trombone','lead'].filter(id=>ts[id]);
   const colors=song.sections;
   const key=D.noteIndex(song.key),minor=song.scale==='minor';
   const scale=(minor?[0,2,3,5,7,8,10]:[0,2,4,5,7,9,11]).map(x=>pc(x+key));
   const changes=song.chords.map(c=>({at:c.tick,ch:D.parseChord(c.name)})).filter(x=>x.ch);
   const chord=at=>changes.findLast(x=>x.at<=at)?.ch||{root:key,intervals:minor?[0,3,7]:[0,4,7]};
   const tones=ch=>ch.intervals.slice(0,4).map(i=>pc(i+ch.root));
   const old=new Set();
   const omit=(id,b)=>{
     const t=ts[id];if(!t)return;
     t.clips=t.clips.filter(c=>{
       if(c.start!==16*b)return true;
       old.add(c.patternId);return false;
     });
   };
   function put(id,b,title,data){
     const t=ts[id];if(!t)return;
     omit(id,b);
     const drum=t.type==='drums';
     if(drum?!Object.values(data).some(a=>a.some(Boolean)):!data.length)return;
     const p=D.makePattern(drum?'drums':'notes','Son · '+title,16,t.color);
     if(drum)p.drum.rows=data;
     else p.notes=data.sort((a,b)=>a.start-b.start||a.pitch-b.pitch);
     song.patterns.push(p);
     t.clips.push({id:D.uid('clp'),kind:'pattern',patternId:p.id,start:b*16,len:16});
   }
   const note=(start,pitch,dur,vel,tech={})=>({id:D.uid('n'),start,pitch,dur:Math.min(16-start,dur),vel,tech});
   const rows=()=>util().emptyRows();
   const pattern=(row,str,bar,level=1)=>{
     const data=rows();
     for(let i=0;i<16;i++){
       const x=str[i+16*(bar%2)];
       if(x==='X'||x==='x')data[row][i]=(x==='X'?.96:.64)*level;
     }
     return data;
   };
   function roll(str,weight=1){
     const data=rows();
     [...str].forEach((x,j)=>{
       const pad={l:'tom2',h:'tom1',r:'perc'}[x.toLowerCase()];
       if(pad&&j<16)data[pad][j]=(x===x.toUpperCase()?.98:.61+R.range(-.06,.12))*weight;
     });
     return data;
   }
   function line(id,b,k,steps,solo=false,response=false){
     const arr=[],brass=id==='trumpet',keys=id==='piano';
     const high=brass?81:keys?86:88,low=brass?63:keys?63:68;
     const start=nearest((brass?69:keys?70:75)+(solo&&k%4===2?3:0),tones(chord(b*16)),low,high-4);
     let prev=start;
     for(const [i,a] of steps.entries()){
       const ch=chord(b*16+a),pcs=tones(ch),last=i===steps.length-1;
       const palette=scale.filter(n=>!pcs.some(p=>pc(p-n)===1&&n!==key));
       const dir=response?-1:1;
       const y=theme[(i+(k%2?2:0)+(solo&&k>=4?3:0))%theme.length];
       const goal=start+dir*(last&&k%2?0:y*1.65);
       const target=Math.max(prev-5,Math.min(prev+5,goal));
       const anchor=i===0||last||a%4===0;
       let pitch=nearest(target,anchor?pcs:palette,low,high);
       if(solo&&i>0&&pitch===prev&&!last){
         const pool=(anchor?pcs:scale).filter(x=>x!==pc(prev));
         if(pool.length)pitch=nearest(prev+(i%3===0?-2:2),pool,low,high);
       }
       const gap=(steps[i+1]??16)-a;
       const len=last?Math.min(gap,k%2?4:2):Math.min(gap,brass?2:3);
       const vel=(solo?103:93)+(anchor?5:-6)+R.int(-4,4);
       arr.push(note(a,pitch,len,vel,len===1?{stacc:true}:{}));
       if(keys){
         // Left-hand shell under the accents, occasional double stops at the top.
         if((a===0||a===6||a===12)&&i%2===0){
           const base=nearest(51,[pcs[1]],45,57);
           arr.push(note(a,base,2,78),note(a,nearest(base+6,[pcs.at(-1)],base+2,base+13),2,74));
         }
         if(anchor&&a%4===0&&pitch>=72&&!arr.some(n=>n.start===a&&n.pitch===pitch-12))arr.push(note(a,pitch-12,len,vel-11));
       }
       prev=pitch;
     }
     return arr;
   }
   // The general arranger can leave the bass out of a sparse introduction.
   // Give it an actual lead-in, including the anticipation of the next chord.
   function bassCall(b,k){
     const figures=[[0,3,6,10,12],[0,6,8,10,12],[0,2,6,12],[0,4,6,10,12],[0,6,10,12]];
     const starts=figures[(figure+k)%figures.length];
     const notes=starts.map((a,j)=>{
       const next=a===12,ch=chord((b+(next?1:0))*16+(next?0:a));
       const pcs=tones(ch),root=nearest(38,[ch.root],31,45);
       const pitch=next||!a?root:a===6?nearest(root+7,[pcs[2]??pc(root+7)],32,54):
         a===10?nearest(root+12,[ch.root],32,55):nearest(root+4,[pcs[1]??ch.root],32,52);
       const n=note(a,pitch,Math.min((starts[j+1]??16)-a,a===6?3:next?4:2),a===6||next?106:!a?102:85);
       return Object.assign(n,D.autoFretBass(pitch)||{});
     });
     put('bass',b,'Llamada de bajo',notes);
   }
   function horns(b,k,steps,solo=false){
     const top=line('trumpet',b,k,steps,solo,k%4===3);
     put('trumpet',b,'Metales',top);
     put('trombone',b,'Respuesta',top.filter((n,i)=>!solo||i===0||i===top.length-1||n.start%4===0)
       .map(n=>note(n.start,nearest(n.pitch-8,tones(chord(16*b+n.start)),Math.max(47,n.pitch-14),n.pitch-3),n.dur,n.vel-9,n.tech)));
   }
   function tutti(b,k,steps,length,level){
     for(const id of tracks){
       if(ts[id].type==='drums'){
         const data=rows();
         const row={timbales:'tom1',clave:'perc',congas:'tom1',bongo:'perc',guiro:'hhc'}[id];
         for(const a of steps){
           if(id==='clave'&&![4,8,16,22,28].includes((16*b+a)%32))continue;
           if(id==='guiro'&&a!==steps[0])continue;
           data[row][a]=(a===steps.at(-1)?.94:.72)*level;
         }
         if(id==='timbales'&&length>2)data.crash[steps.at(-1)]=.54*level;
         put(id,b,'Corte',data);
       }else{
         const arr=[];
         steps.forEach((a,j)=>{
           const ch=chord(16*b+a),pcs=tones(ch),end=j===steps.length-1;
           const dur=end?length:Math.min(2,steps[j+1]-a);
           const v=Math.round((end?109:94)*level);
           const top=nearest(72+theme[(k+j)%theme.length],pcs,67,80);
           if(id==='lead'&&meta.open!=='flauta'&&!meta.solos.includes('lead'))return;
           if(id==='piano'){
             const bottom=nearest(54,[pcs[0]],47,58);
             for(const pitch of [bottom,...ch.intervals.slice(1,4).map(x=>bottom+x),bottom+12])arr.push(note(a,pitch,dur,v-13));
           }else{
             const pitch=id==='bass'?nearest(40,[ch.root],32,48):id==='trombone'?nearest(top-8,pcs,50,top-4):id==='lead'?nearest(top+6,pcs,72,86):top;
             const n=note(a,pitch,dur,v);
             if(id==='bass')Object.assign(n,D.autoFretBass(pitch)||{});
             arr.push(n);
           }
         });
         put(id,b,'Corte',arr);
       }
     }
   }
   for(const id of ['timbales','bongo','clave','congas','guiro'])if(ts[id])ts[id].params.salsaKit=id;
   const shell=R.int(0,2),cycle=R.int(0,2);
   let turn=0;
   for(const sec of colors){
     const intro=/^Intro/.test(sec.name),outro=/^Outro/.test(sec.name),mamboPart=/Mambo/.test(sec.name);
     const chorus=/Montuno|Chorus/.test(sec.name),montuno=/Montuno/.test(sec.name);
     const spotlight=mamboPart?meta.solos[turn++]:null;
     if(intro&&!automatic(o.entrance)||outro&&(!automatic(o.closeStyle)||!automatic(o.ending)))continue;
     const n=sec.length;
     for(let k=0;k<n;k++){
       const b=sec.start+k,last=k===n-1;
       const hits=calls[(figure+k%2+(k%8>=4?2:0))%calls.length];
       const active=montuno||mamboPart||chorus&&k>=n/2||outro||intro&&meta.open==='campana';
       // Keep the written stops in bridges and verses.
       const live=id=>ts[id]?.clips.some(c=>c.start===b*16);
       if(live('timbales')||intro||mamboPart||outro){
         const dat=active?pattern('ride',mambo[(cycle+Math.floor(k/8))%3],b,.83):pattern('perc',shells[shell],b,.87);
         if(active&&b%2)dat.tom2[14]=.66;
         if(last||k%8===7&&R.chance(.6)){
           const fill=roll(R.pick(fills),last?1:.86);
           for(const row in dat)for(let a=last?6:10;a<16;a++)dat[row][a]=fill[row][a];
         }
         put('timbales',b,active?'Campana de mambo':'Cáscara',dat);
       }
       if(active&&(live('bongo')||intro||outro||mamboPart)){
         put('bongo',b,'Campana de bongó',pattern('perc',bells[(meta.bell+Math.floor(k/8))%4],b));
       }
       if(intro){
         for(const id of ['lead','trumpet','trombone'])omit(id,b);
         const up=k>=n/2,mode=meta.open;
         const starts={piano:['piano'],metales:['trumpet','trombone','bass','clave'],flauta:['lead','piano'],
           timbales:['timbales','clave'],bajo:['bass','clave','congas'],diálogo:['piano','trumpet','trombone','clave'],
           campana:['bongo','congas','clave'],descarga:tracks,conjunto:tracks};
         if(!up&&tracks.some(id=>starts[mode].includes(id)))for(const id of tracks)if(!starts[mode].includes(id)&&!(k>=2&&['bass','congas','piano'].includes(id)))omit(id,b);
         if(mode==='bajo'&&(k<2||!live('bass')))bassCall(b,k);
         if(mode==='timbales'&&k<2)put('timbales',b,'Abanico',roll(breaks[figure%4][k]));
         if(mode==='flauta'&&(!up||k%2===0))put('lead',b,'Flauta',line('lead',b,k,hits,false,k%2));
         else if((mode==='piano'&&!up)||(mode==='diálogo'&&k%2===0))put('piano',b,'Entrada',line('piano',b,k,k%2?hits:pianoRuns[figure%4].slice(0,7),false,k%2));
         else if(mode==='metales'||mode==='diálogo'||mode==='descarga'||up)horns(b,k,last?[0,4,6]:hits);
         if(last&&ts.timbales)put('timbales',b,'Llamada',roll(fills[(figure+1)%5]));
       }else if(mamboPart&&spotlight){
         for(const id of ['lead','trumpet','trombone'])omit(id,b);
         if(spotlight==='timbales'){
           if(k%4===0||k%4===2)omit('piano',b);
           if(k%4<2)omit('guiro',b);
           const cell=breaks[(figure+Math.floor(k/4))%4][k%4];
           put('timbales',b,'Solo de timbal',roll(last?R.pick(fills):cell));
           if(k%4===3)horns(b,k,[0,4]);
         }else if(spotlight==='piano'){
           const run=pianoRuns[(k+figure+(k>=4?1:0))%4];
           const seq=k===0?hits:last?[0,1,2,3,4,5,6,8,10]:k%4===3?run.filter(a=>a<11):run;
           put('piano',b,'Solo de piano',line('piano',b,k,seq,true,k%4===3));
           if(k%4===3)horns(b,k,[12,14]);
         }else if(spotlight==='lead'){
           put('lead',b,'Solo de flauta',line('lead',b,k,k%4===2?pianoRuns[figure%4]:hits,true,k%2));
           if(k%4===3)horns(b,k,[0,6]);
         }else horns(b,k,k%4===2?[0,2,4,6,8,10,12,14]:hits,true);
       }else if(outro){
         const mode=meta.close;
         if(last){
           const final={corte:[[0,4,6],2],abanico:[[0],12],escalera:[[0,2,6,8],6],eco:[[0,6,12],3],
             sostenido:[[0],16],contratiempo:[[2,6,10],5]}[mode];
           tutti(b,k,...final,1);continue;
         }
         if(k===n-2){
           if(mode==='abanico'){
             tutti(b,k,[0,4],2,.94);
             put('timbales',b,'Abanico final',roll('H...L...hhllhhLH'));
           }else tutti(b,k,({corte:[0,6],eco:[0,4,6],escalera:[0,2,4,6,10,12,14],sostenido:[4,8,12],contratiempo:[2,6,12,14]})[mode],2,.96);
           continue;
         }
         omit('lead',b);
         if(ts.piano&&(mode==='eco'&&k%2||mode==='sostenido'&&k===0)){
           omit('trumpet',b);omit('trombone',b);
           if(ts.piano)put('piano',b,'Eco',line('piano',b,k,hits,false,true));
         }else if(mode==='contratiempo')horns(b,k,k%2?[2,6,10,14]:[2,4,6,10,14]);
         else if(mode==='abanico')horns(b,k,k%2?[0,6,8]:[0,4,6,8,10,12,14]);
         else if(mode==='sostenido')horns(b,k,[0,6,12]);
         else horns(b,k,mode==='escalera'?[0,2,4,6,8,10,12]:hits);
       }
     }
   }
   // The sonero starts before the bar line. Answer the actual sung notes,
   // including pickups in the preceding measure, and leave room for breaths.
   if(automatic(o.passage)){
     const pats=new Map(song.patterns.map(p=>[p.id,p]));
     const sung=song.tracks.filter(t=>/^vox|^bv/.test(t.styleTrack)).flatMap(t=>
       t.clips.flatMap(c=>(pats.get(c.patternId)?.notes||[]).map(n=>[c.start+n.start,c.start+n.start+n.dur])));
     for(const sec of colors.filter(x=>/^Bridge/.test(x.name))){
       const n=sec.length,choice=rng(o.seed,'respuesta'+sec.start).int(0,3);
       for(let k=0;k<n;k++){
         const b=sec.start+k,at=b*16;
         // Keep the martillo until the last phrase, then lift into the coro.
         if(k>=n-4&&ts.bongo)put('bongo',b,'Campana de enlace',pattern('perc',bells[meta.bell],b,.85));
         if(k===n-1&&ts.timbales){
           const data=pattern('perc',shells[shell],b);
           const fan=roll(fills[(choice+figure)%fills.length]);
           for(const row in data)for(let j=8;j<16;j++)data[row][j]=fan[row][j];
           put('timbales',b,'Llamada al coro',data);
         }
         if(o.vocals==='instrumental')continue;
         const free=(a,d)=>!sung.some(([l,h])=>l<at+a+d+1&&h>at+a-1);
         const wind=ts.lead&&/flute/i.test(o.tracks.lead?.inst)&&((k>>2)+choice)%3===0;
         const steps=(k===n-1?[0,4,6]:calls[(figure+choice+k)%calls.length]).filter(a=>free(a,4));
         if(steps.length<2)continue;
         const answer=k%2===1;
         if(wind||(!ts.trumpet&&!ts.trombone&&ts.lead&&/flute/i.test(o.tracks.lead?.inst))){
           const notes=line('lead',b,k,steps,false,answer);
           for(const x of notes)x.vel-=14;
           put('lead',b,'Flauta · puente',notes);
         }else if(ts.trumpet||ts.trombone){
           const top=line('trumpet',b,k,steps,false,answer);
           for(const x of top)x.vel-=k<n/2?16:10;
           put('trumpet',b,'Pregón de metales',top);
           if(ts.trombone&&(!ts.trumpet||answer||k>=n/2))put('trombone',b,'Respuesta grave',top.map(x=>
             note(x.start,nearest(x.pitch-8,tones(chord(at+x.start)),Math.max(47,x.pitch-14),x.pitch-3),x.dur,x.vel-6)));
         }
       }
     }
   }

   for(const id of tracks)ts[id].clips.sort((a,b)=>a.start-b.start);
   const keep=new Set(song.tracks.flatMap(t=>t.clips.map(c=>c.patternId)));
   song.patterns=song.patterns.filter(p=>!old.has(p.id)||keep.has(p.id));
 };
 // Fallback only. Optional recorded pads and plug-ins have priority in playDrum.
 S.hit=(kit,row,v,tone,noise)=>{
   if(kit==='timbales'&&(row==='tom1'||row==='tom2')){
     const f=(row==='tom1'?329:222)*(1+.018*v);
     tone(1.12*f,f,.39,.36);
     tone(1.62*f,1.59*f,.21,.298);
     tone(2.18*f,2.15*f,.142,.204);
     tone(3.32*f,3.29*f,.082,.176);
     tone(6.21*f,6.17*f,.062,.15);
     noise('bandpass',3080,1.2,.48,.079);
     noise('highpass',6100,.6,.2,.087);
   }else if(kit==='timbales'&&row==='perc'){
     tone(1350,1310,.175,.105);
     tone(2310,2300,.083,.08);
     noise('bandpass',4390,1.6,.53,.07);
   }else if(kit==='timbales'&&row==='ride'||kit==='bongo'&&row==='perc'){
     const open=v>.78,small=kit==='timbales',f=(small?792:539)*(open?1:1.19),d=open?.46:.19;
     tone(f,f*.997,.25,d);
     tone(f*1.493,f*1.491,.19,d*.86);
     tone(f*2.57,f*2.56,.06,d*.46);
     tone(f*3.94,f*3.94,.035,d*.34);
     noise('bandpass',3970,1.1,.28,.031);
   }else if(kit==='clave'&&row==='perc'){
     tone(2280,2180,.31,.064);tone(3210,3180,.078,.039);
     noise('bandpass',2910,1.6,.24,.032);
   }else if(kit==='bongo'&&(row==='tom1'||row==='tom2')){
     const f=row==='tom1'?462:348;
     tone(f*1.16,f,.44,.142);tone(1.62*f,1.6*f,.1,.09);
     noise('bandpass',2300,1,.21,.036);
   }else if(kit==='congas'&&row==='perc'){
     tone(513,410,.19,.084);noise('bandpass',1670,.73,.62,.082);
   }else if(kit==='guiro'&&(row==='hho'||row==='hhc')){
     const n=row==='hho'?11:4;
     for(let j=0;j<n;j++)noise('bandpass',3950+j*62,1.5,.17*(1-j/n*.53),.025,.015*j);
   }else return false;
   return true;
 };
})(window.SDAW);
