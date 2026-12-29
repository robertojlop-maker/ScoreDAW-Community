/* Salsa cantada. El reloj de ScoreDAW cuenta dos negras por pulso de baile.
   Las células se expresan en ticks de la partitura, nunca en segundos de audio. */
(function(D){
 'use strict';
 const S=D.soneo={};
 S.enabled=o=>o?.genre==='Salsa'&&o.vocals==='singer'&&D.latin.language(o)==='es-419'&&
   o.lyricsId!=='off'&&!o.lyricSheet&&!o.ref&&!o.director?.enabled&&
   (!o.backingStyle||['auto','answer','groove'].includes(o.backingStyle))&&(!o.entrance||['auto','original'].includes(o.entrance));
 S.structures={
   Short:'Intro:4 Verse:16 Coro (Montuno):16 Mambo:4 Coro (Montuno):16 Outro:4',
   Standard:'Intro:8 Verse:16 Chorus:16 Verse 2:16 Bridge:16 Coro (Montuno):32 Mambo:8 Coro (Montuno):16 Outro:4',
   Extended:'Intro:8 Verse:16 Chorus:16 Verse 2:16 Chorus:16 Bridge:16 Coro (Montuno):32 Mambo:8 Coro (Montuno):16 Mambo:8 Coro (Montuno):16 Outro:8'
 };
 // Laboratorio Sonero PR, Las manos del barrio. Una vuelta de clave son 32 ticks.
 // Las entradas negativas son anacrusas reales, no un desplazamiento de toda la frase.
 const barrio=[
   [[-4,-2,4,11,16,20,26,38,45],[53,55,57,57,60,57,62,60]],
   [[2,6,12,20,26,34,38,51],[58,57,55,53,55,58,57]],
   [[-2,2,6,12,18,22,28,39,46],[57,58,60,62,60,57,65,64]],
   [[-4,-2,2,6,14,20,26,30,36,49],[58,57,55,58,62,61,58,57,62]],
   [[0,4,7,12,18,22,26,32,35,38,46,52],[62,60,57,65,62,60,62,60,58,57,53]],
   [[-4,-1,4,12,18,21,24,29,36,50],[53,55,58,62,60,58,55,57,61]],
   [[-2,2,6,14,19,22,26,31,42,49],[57,60,65,64,60,58,57,62,60]],
   [[-4,-2,2,6,12,18,20,24,30,34,39,53],[58,58,60,62,60,58,55,57,58,61,62]],
   [[-4,-2,4,10,14,18,22,28,38,45],[53,55,57,57,60,57,60,62,60]],
   [[0,4,8,12,16,21,26,36,49],[58,57,55,53,52,55,58,57]],
   [[-4,-1,6,12,18,22,26,30,42,48],[57,58,60,62,60,57,60,65,64]],
   [[-2,1,4,8,15,22,28,36,50],[58,57,55,58,62,61,57,62]],
   [[0,6,10,14,22,26,32,42,50],[58,62,62,65,64,62,60,57]],
   [[-2,2,8,18,22,30,36,51],[55,57,58,62,60,58,61]],
   [[0,6,10,12,15,22,26,30,42,49],[62,60,57,60,65,64,62,58,55]],
   [[-5,-2,4,11,15,20,26,36,52],[55,58,61,58,57,55,57,62]],
   [[0,4,6,12,18,24],[62,60,57,65,62]],
   [[-2,2,7,10,14,21,26],[57,62,60,58,57,53]],
   [[-3,0,3,6,10,14,19,26],[57,57,62,60,58,55,57]],
   [[-4,-2,2,6,9,11,16,22,27],[62,60,62,57,57,58,61,57]],
   [[-4,-2,0,4,8,11,15,22,27],[57,58,60,65,62,60,58,57]],
   [[-5,-2,2,7,9,12,15,22,28],[55,57,58,55,53,55,57,50]]
 ];
 const hook=[[0,6,8,12,14,20,26,32,38,46],[57,62,60,57,58,55,55,57,53]];
 const calls=[
   [[-4,-2,2,6,10,13,20,23,28,34,36,40,45,51],[53,55,57,57,62,60,55,58,61,57,55,53,50]],
   [[2,5,8,10,14,18,22,24,27,34,38,46,54],[62,62,60,57,58,55,55,61,57,57,62,57]],
   [[-6,-2,4,8,20,22,25,28,31,34,38,44,52],[57,62,64,65,62,60,58,61,62,64,65,62]],
   [[-4,4,7,10,14,18,22,26,29,34,38,46,55],[65,62,60,62,58,55,57,61,57,57,65,62]]
 ];
 // Los que esperan de pie. Tiempos del bajo en 6,12,22,28 y la clave en 4,8,16,22,28.
 const plaza=[
   [[0,4,8,14,18,20,22,30,35],[57,55,60,57,55,55,59,57]],
   [[2,6,8,12,18,20,28,36,41],[60,57,55,60,59,57,55,53]],
   [[-4,-2,4,8,10,12,16,20,22,30,35],[55,55,59,57,55,57,60,57,62,60]],
   [[0,4,6,12,16,18,20,22,30,35],[60,57,62,60,57,55,55,59,57]],
   [[4,8,10,12,20,24,28,36],[57,57,59,62,60,57,55]],
   [[-2,0,6,8,14,18,22,31],[53,57,55,60,57,55,57]],
   [[0,2,6,12,16,22,24,28,36,40],[55,55,60,57,62,60,59,57,55]],
   [[0,4,8,14,18,20,22,32],[60,57,62,60,57,55,57]]
 ];
 const plazaCalls=[
   [[-4,0,4,6,12,14,16,22,26,28,36,46],[55,60,57,62,60,59,60,57,55,57,60]],
   [[0,4,6,8,12,18,20,22,28,30,32,36,44,48],[62,60,57,55,60,57,55,62,60,59,57,60,57]],
   [[-4,0,4,8,10,12,16,22,26,28,36,46],[57,55,60,57,55,57,62,60,57,55,57]],
   [[0,4,6,12,14,16,22,24,26,28,32,36,38,48],[62,60,64,62,60,65,62,60,57,59,62,60,57]]
 ];
 // Contexto propio de la letra. El resto del catálogo responde con sus propios versos.
 const books={
  'es-031':{hook:'¿Quién tiene la llave del solar?',calls:['Yo le di dos golpes y gritó mi vecino','Dice que la llave la tiene Tomasa','La dejó en la mata que da al camino','¡Ay, mira quién viene bailando a casa!'],short:['¡Pasa el agua!','¡De mano en mano!'],answers:['Que la mata tiene sed','Riega la flor del vecino','Que mañana vuelve usted','Por la sombra del camino']},
  'es-030':{hook:'Traigo un puerto en el bolsillo',calls:['Que me cuente la nieve si sabe de mar','Oigo la bocina al pisar el andén','Si un muchacho silba me pongo a cantar','Y hasta las ventanas bailan en el tren'],short:['¡Traigo mi isla!','¡En el hablar!'],answers:['En un granito de sal','La llevo cuando me voy','En la voz de mi arrabal','Y en el paso que te doy']},
  'es-034':{hook:'Qué manera de cuidarme',calls:['Sin decir palabra me dejaste abrir','Dos manos me diste para empezar','A la tercera me sentí reír','Pon la mesa que hoy te quiero acompañar'],short:['¡Dame el doble!','¡Doble seis!'],answers:['Hoy te toca sonreír','Saca el juego compañero','Hoy me toca a mí servir','Tú repartes primero']},
  'es-038':{hook:'Los que esperan de pie',calls:['Llegó la guagua y nadie se montó','Ella con su flauta lo invitó a bailar','Con los dos zapatos él le contestó','Y hasta el de la guagua se puso a cantar'],short:['¡De pie!','¡A bailar!'],answers:['Que la flauta ya sonó','Con los pies en el solar','Hasta el chofer se bajó','Y se quedó a bailar']}
 };
 // 32 ticks por vuelta de clave. Duración mínima a 204 BPM: 147 ms.
 const clave=new Set([4,8,16,22,28]),bass=new Set([6,12,22,28]);
 const support=at=>clave.has((at+32)%32)||bass.has((at+32)%32);
 function cadence(units){
   const end=units.length-1,word=units[end].word;
   let k=end;
   while(k>0&&units[k].index&&!units[k].stress)k--;
   if(!units[k].stress)k=end;
   // La asonancia se cuenta desde la última vocal fuerte. No reordenar el relato.
   const tail=units.slice(k).map(u=>u.text.normalize('NFD').replace(/[^aeiou]/gi,'').toLowerCase());
   const vowel=s=>s.match(/[aeo]/)?.[0]||s.at(-1)||'';
   return {k,rhyme:tail.map(vowel).join('')||word};
 }
 function landings(lines,short,variant){
   const rows=lines.map(text=>cadence(D.latin.units(text)));
   return rows.map(({k,rhyme},i)=>{
     const peers=rows.filter(q=>q.rhyme===rhyme);
     const longest=Math.max(...peers.map(q=>q.k));
     const pair=rows.findIndex(q=>q.rhyme===rhyme);
     if(short)return longest<=5?16:22;
     if(longest<=3)return 16;
     if(longest<=6)return (pair+variant)%2?28:22;
     // 38 (tumbao), not 36: during a bridge drop the clave may rest over a live bass.
     if(longest<=8)return (pair+variant)%2?38:28;
     if(longest<=11)return (pair+variant)%2?44:38;
     return longest<=14?44:54;
   });
 }
 // Plan from the rhyme backwards. Short unstressed runs feed an accent,
 // with room for a breath before the next response. Keep the lab contour as a guide.
 function rhythm(units,cell,width,tempo,chorus,exact,landing,variant,earliest,bridge){
   const n=units.length,{k}=cadence(units),short=width===32;
   if(cell===hook&&exact&&n===9){
     const a=hook[0].slice();a[n]=a[n-1]+Math.round(.59*tempo/15);return a;
   }
   // "Los que esperan ... de pie": let the band answer between words,
   // then resolve on the two side of the clave just before the pickup.
   if(cell===plaza[4]&&exact&&n===7)return [8,10,12,16,24,34,36,44];
   if(chorus&&!short&&units[0].word==='traigo'&&units.at(-1).word==='bolsillo'&&n===10)return [4,8,12,16,22,30,32,34,38,42,46];
   const min=Math.ceil(.145*tempo/15),limit=width-(short?4:7);
   const first=Math.max(earliest,chorus?0:short?-4:-6);
   // Budget the pickup before choosing the rhyme. Never push the entire
   // phrase to the right just because it has fewer syllables.
   const pickup=short?-4:[-4,-6,-4,-2][variant%4];
   const opening=Math.max(first,chorus?(short?4:0):pickup);
   const cap=chorus?(short?14:10):Math.max(first,short?-2:-4);
   let reach=Math.max(first,cap);
   for(let i=0;i<k;i++){
     const u=units[i];
     reach+=units[i+1].index===0&&u.syllabic!=='single'?8:u.stress?6:u.syllabic==='single'?3:4;
   }
   if(chorus&&!short&&k>=5)landing=Math.max(landing,k>=7?38:36);
   const possible=at=>at>=first+k*min&&at+(n-k)*min<=limit&&at<=reach;
   const options=[landing,44,38,28,22,16,12,8,6,4,48,54,0].filter(at=>possible(at)&&(!bridge||bass.has(at%32)));
   const anchor=options[0]??Math.max(first+k*min,width-2-(n-k)*min);
   let states=new Map();
   for(let pos=first;pos<=Math.min(Math.max(first,cap),anchor-2*k);pos++){
     if(pos%2)continue;
     states.set(pos,{cost:.95*(pos-opening)**2+(support(pos)||pos%8===0?0:.55),path:[pos]});
   }
   for(let i=0;i<n;i++){
     const u=units[i],last=i===n-1,strong=!!u.stress,link=!strong&&u.syllabic==='single';
     const weight=last?(strong?(short?5:6):3):i===k?4:strong?4:link?2:2.5;
     const next=new Map();
     for(const [at,state] of states){
       if(i===k&&at!==anchor)continue;
       const sync=support(at)||at%8===0;
       const attack=strong?(sync?-1:1.65):link&&sync ? .45:0;
       const hint=exact&&cell[1].length===n?cell[0][i]:undefined;
       const aim=hint==null?0:Math.min(1.2,.045*(at-hint)**2);
       const space=!last&&units[i+1].index===0&&u.syllabic!=='single';
       for(const len of space?[2,4,6,3,5,8]:[2,4,6,3,5]){
         const end=at+len;
         if(len<min||end>width-2-(n-1-i)*min||i<k&&end>anchor-2*(k-i-1))continue;
         if(len>4&&!strong&&!space||len>3&&link&&!last||last&&end>Math.max(limit,anchor+(n-k)*min))continue;
         const repeated=i>1&&len===at-state.path[i-1]&&len===state.path[i-1]-state.path[i-2];
         const pull=(variant+i)%4===1&&i<k&&!link&&strong;
         const cost=state.cost+attack+aim+.28*(Math.min(len,space?4:6)-weight)**2+(space&&len>4?(len===8?2.8:1.25):0)+
            (len%2 ? .86:0)+(at%2 ? .8:0)+(repeated?1.25:0)+(pull&&len===6?-.85:0);
         if(!next.has(end)||cost<next.get(end).cost)next.set(end,{cost,path:[...state.path,end]});
       }
     }
     states=next;
   }
   return [...states.values()].sort((a,b)=>a.cost-b.cost)[0]?.path;
 }
 // Elegir la inversión completa, con movimiento conjunto y espacio entre voces.
 // Una sílaba de enlace nunca debe provocar un salto de octava en un corista.
 function harmony(cast,pcs,previous,guide,strong,last){
   let best,cost=Infinity;
   const pitches=[];
   function visit(j,sum){
     if(sum>=cost)return;
     if(j===cast.length){best=pitches.slice();cost=sum;return;}
     const v=cast[j],prior=previous?.[j],top=j===cast.length-1;
     const goal=v.center+Math.max(-5,Math.min(4,guide-59))*(top?1:.7);
     for(let p=Math.max(v.lo,j?pitches[j-1]+3:v.lo);p<=v.hi;p++){
       if(!pcs.includes(p%12))continue;
       const delta=prior==null?0:Math.abs(p-prior);
       const duplicate=pitches.slice(0,j).some(x=>x%12===p%12);
       const fee=.5*(p-goal)**2+(strong ? .34:.82)*delta**2+8*Math.max(0,delta-5)**2+
         (duplicate&&j<pcs.length?10:0)+(last&&top&&p>prior?18:0);
       pitches[j]=p;visit(j+1,sum+fee);
     }
   }
   visit(0,0);
   return best;
 }
 // Plan the approach and the release together. A chord change at a rhyme
 // must not push an isolated final syllable into a higher octave.
 function sing(notes,range,scale,variant){
   const [lo,hi]=range,n=notes.length;
   const {k}=cadence(notes.map(x=>x.u));
   const home=Math.min(hi-3,Math.max(lo+3,[55,53,57,54][variant%4]));
   let paths=[{cost:0,pitches:[]}];
   for(const [i,{u,ch,guide,link,start}] of notes.entries()){
     const last=i===n-1,tail=i>=k,strong=u.stress||start%8===0;
     const finalPC=ch.pcs.filter(p=>scale.includes(p)).slice(0,3);
     const pcs=tail&&finalPC.length?finalPC:strong||tail?ch.pcs:scale;
     const aim=tail?home+(last?-1:2):i===k-1?home+3:guide;
     const next=[];
     for(let p=lo;p<=hi;p++){
       if(!pcs.includes(p%12))continue;
       let best;
       for(const state of paths){
         const prev=state.pitches.at(-1),step=prev==null?0:p-prev;
         const dist=Math.abs(step),unison=prev===p;
         const rise=tail?Math.max(0,step):0;
         const target=link&&prev!=null ? .7*prev+.3*aim:aim;
         const repeats=unison&&state.pitches.at(-2)===p;
         const cost=state.cost+.39*(p-target)**2+.16*step**2+
           8*Math.max(0,dist-(tail?4:5))**2+8*rise**2+
           (tail&&ch.pcs.indexOf(p%12)>1?1:0)+(tail&&p>home+3?6:0)+
           (repeats?4:0)+(unison&&tail?3.6:0)+(unison&&u.stress?1.3:0);
         if(!best||cost<best.cost)best={cost,pitches:[...state.pitches,p]};
       }
       if(best)next.push(best);
     }
     paths=next;
   }
   return paths.sort((a,b)=>a.cost-b.cost)[0]?.pitches;
 }
 S.arrange=(song,o,t,cast,ctx,secs,r,write)=>{
   const doc=t.lyrics,src=doc.sections;
   if(!src?.verse?.length||!src.chorus?.length||!secs.some(s=>/montuno/i.test(s.name)))return false;
   const id=doc.libraryId||song.gen.lyrics?.id,book=books[id]||D.latin.byId(id)?.montuno,bar=ctx.bar;
   const range=D.vozViva.singer(t.params.vv.voice).range;
   const key=D.noteIndex(song.key),shift=((key-2+18)%12)-6;
   const variant=r.pick([0,1,2,3]),lift=r.pick([-2,0,0,2]);
   const lead=[],old=new Set([t,...cast.map(c=>c.t)].flatMap(t=>t.clips.map(c=>c.patternId)));
   const sections={},blocks=[];
   let turns=0,round=0,free=0;
   function phrase(sec,b,len,text,cell,reply,exact,landing,style){
     const group=reply&&cast.length>0,units=D.latin.units(text);
     const width=len*bar,base=(sec.start+b)*bar;
     if(!units.length||units.length*Math.ceil(.145*ctx.tempo/15)>width-2)return false;
     const earliest=Math.max(free-base,reply&&b===0?0:-6);
     const grid=rhythm(units,cell,width,ctx.tempo,reply,exact,landing,style,earliest,sec.type==='bridge');
     if(!grid||grid[0]<earliest||grid.at(-1)>width)return false;
     free=base+grid.at(-1)+2;
     const {k}=cadence(units);
     const phraseNotes=units.map((u,i)=>{
       const start=base+grid[i],span=grid[i+1]-grid[i],last=i===units.length-1;
       const breath=!last&&span>=4&&units[i+1].index===0&&!u.stress&&i<k-1;
       let dur=span-(breath?1:0);
       if(!last&&span>4&&units[i+1].index===0)dur=Math.min(dur,u.stress?6:3);
       const anticipate=start%16===12&&dur>=4;
       const change=ctx.chords.find(c=>c.tick>start&&c.tick<start+dur);
       let ch=ctx.chords.findLast(c=>c.tick<=start)||ctx.chords[0];
       if(change&&i>=k){
         const common=ch.pcs.filter(pc=>change.pcs.includes(pc));
         if(common.length&&!group)ch={pcs:common};
         else if(anticipate)ch=change;
         else dur=Math.max(2,change.tick-start);
       }else if(anticipate)ch=ctx.chords.findLast(c=>c.tick<=start+4)||ch;
       const contour=cell[1],idx=Math.round(i*(contour.length-1)/Math.max(1,units.length-1));
       const guide=contour[idx]+Math.max(-2,Math.min(2,shift+lift));
       const link=!u.stress&&u.syllabic==='single'&&!last;
       const tech={},vel=(i===k?96:u.stress?91:link?68:77)+Math.floor(r.next()*8);
       return {u,start,dur,last,ch,guide,link,vel,tech};
     });
     if(!group){
       const pitches=sing(phraseNotes,range,ctx.scale,style);
       if(!pitches)return false;
       for(const [i,{u,start,dur,vel,tech}] of phraseNotes.entries())
         lead.push({sec,start,dur,pitch:pitches[i],vel,tech,unit:u});
       (sections['bar'+(sec.start+1)]??=[]).push(text);
     }else{
       let voicing;
       for(const [i,{u,start,dur,ch,guide,link,vel,tech}] of phraseNotes.entries()){
         const tone=i>=k?55:link&&voicing?voicing.at(-1):guide;
         voicing=harmony(cast,ch.pcs,voicing,tone,!!u.stress,i>=k);
         if(!voicing)voicing=harmony(cast.map(v=>{
           const [lo,hi]=D.vozViva.singer(v.id).range;
           return {...v,lo,hi};
         }),ch.pcs,null,tone,!!u.stress,i>=k);
         if(!voicing)return false;
         for(const [j,v] of cast.entries())
           v.events.push({sec,start,dur,pitch:voicing[j],vel:vel-6,tech,unit:u,kind:'answer'});
       }
       turns++;
     }
     return true;
   }
   const other=src.verse2||src.verse,bridge=src.bridge||other;
   for(const sec of secs){
     if(/montuno/i.test(sec.name)){
       const short=round>0&&book&&sec.length===16;
       const span=short?2:4;
       const hookLine=book?.hook||src.chorus[variant%src.chorus.length];
       const responses=book?.calls||[...other,...bridge];
       const answers=short?book.answers:responses;
       const ends=landings(answers,short,variant);
       const refrains=short?book.short:[hookLine];
       const hooks=landings(refrains,short,variant);
       for(let j=0;j<sec.length/(2*span);j++){
         const k=short?j%4:(j+round*2)%answers.length,offset=j*span*2;
         const answer=answers[k];
         const h=short?(j+round-1)%2:0,refrain=refrains[h];
         const lab=id==='es-031',fila=id==='es-038',idx=(j+round*2)%4;
         const response=lab&&short?barrio[16+h]:fila&&!short?plaza[4]:hook;
         const call=lab?(short?barrio[18+k]:calls[idx]):fila&&!short?plazaCalls[idx]:calls[(j+variant+round)%4];
         if(!phrase(sec,offset,span,refrain,response,true,lab||fila&&!short,hooks[h],variant)||
            !phrase(sec,offset+span,span,answer,call,false,lab||fila&&!short,ends[k],variant+j+round))return false;
       }
       round++;
     }else if(['verse','chorus','bridge'].includes(sec.type)){
       const rows=sec.type==='bridge'?bridge:sec.type==='chorus'?src.chorus:/2/.test(sec.name)?other:src.verse;
       const ends=landings(rows,false,variant);
       const offset=sec.type==='bridge'?12:sec.type==='chorus'?4:/2/.test(sec.name)?8:0;
       for(let j=0;j<4;j++){
         const exact=id==='es-031'?barrio[offset+j]:id==='es-038'?plaza[offset+j]:null;
         const cell=exact||barrio[offset+(j+variant)%4];
         if(!phrase(sec,4*j,4,rows[j%rows.length],cell,sec.type==='chorus'&&j%2===0,!!exact,ends[j%rows.length],variant+offset+j))return false;
       }
     }
   }
   if(!lead.length||cast.some(v=>!v.events.length))return false;
   t.clips=[];const alignment=[];delete t.vocalArc;
   for(const sec of secs){
     const list=lead.filter(e=>e.sec===sec);
     if(!list.length)continue;
     blocks.push('[Bar '+(sec.start+1)+' · '+sec.name+']\n'+sections['bar'+(sec.start+1)].join('\n'));
     const from=Math.min(sec.start*bar,list[0].start);
     const end=(sec.start+sec.length)*bar;
     const next=lead.find(e=>e.sec!==sec&&e.start>=end-6);
     const until=Math.min(end,next?.start??end);
     const p=D.makePattern('notes','Sonero · '+sec.name,until-from,t.color);
     song.patterns.push(p);
     const clip=D.store.placePattern(t,p,from,p.length);
     for(const e of list){
       const id=D.uid('n');
       p.notes.push({id,start:e.start-from,dur:e.dur,pitch:e.pitch,vel:e.vel,tech:e.tech,voice:1});
       alignment.push({...e.unit,at:clip.id+'|'+id+'|0'});
     }
   }
   t.lyrics={...doc,sections,text:blocks.join('\n\n'),alignment};
   t.soneo=true;
   for(const v of cast){
     write(song,ctx,v,secs,cast.length,r);
     v.t.soneo=true;
     if(t.params.vv.voice==='sonero10')v.t.params.vv.esDiction=o.esDiction==='pr10q'?'pr10q':'pr10';
   }
   const keep=new Set(song.tracks.flatMap(t=>t.clips.map(c=>c.patternId)));
   song.patterns=song.patterns.filter(p=>!old.has(p.id)||keep.has(p.id));
   song.gen.soneo={version:4,rounds:round,turns,variant};
   if(cast.length)song.gen.backing={version:1,family:'salsa',mode:'answer',cast:ctx.cast,entries:turns};
   return true;
 };
})(window.SDAW);
