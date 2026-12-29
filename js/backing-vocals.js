// Vocal arrangements for sung songs. Generate only once the final topline,
// duet exchanges, guitar fills, chord substitutions and ending are known.
(function(D) {
 'use strict';
 const B=D.backingVocals={};
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const mod=x=>(x%12+12)%12;
 const voice=t=>t.params?.vv?.voice;
 const isBacking=t=>/^bv[1-4]$/.test(t.styleTrack);
 const end=n=>n.start+n.dur;
 const overlaps=(n,a,b)=>end(n)>a+.002&&n.start<b-.002;
 function random(seed) {
   let v=2166136261;
   for(const x of String(seed))v=Math.imul(v^x.charCodeAt(0),16777619);
   const next=()=>{v^=v<<13;v^=v>>>17;v^=v<<5;return (v>>>0)/4294967296};
   return {next,pick:a=>a[Math.floor(next()*a.length)],shuffle:a=>{
     const copy=a.slice();
     for(let i=copy.length-1;i>0;i--){const j=Math.floor(next()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]]}
     return copy;
   }};
 }
 // First choices shape the chorus. Verses, bridges and replies get separate
 // rhythmic rules. The cast lists are ordered by vocal colour, not by volume.
 const profiles={
   ballad: [['bed','tail','bloom','harmony','reply'],['diva01j','soul01','p03b','power01c'],.23,.78,.53],
   soul:   [['bloom','harmony','reply','tail','bed'],['soul01','diva01j','power01c','p03b'],.31,.84,.63],
   blues:  [['reply','tail','answer','bed'],['soul01','power01c','blues02c','diva01j'],.37,.62,.48],
   country:[['harmony','tail','harmony','bed'],['soul01','diva01j','p03b','arena04f'],.25,.78,.38],
   bossa:  [['bed','bloom','tail','reply'],['diva01j','p03b','soul01','power01c'],.16,.53,.32],
   funk:   [['punch','reply','answer','hook'],['p03b','power01c','soul01','arena04f'],.28,.77,.50],
   reggae: [['answer','punch','tail','reply'],['power01c','diva01j','soul01','p03b'],.28,.75,.54],
   rock:   [['hook','tail','harmony','punch'],['arena04f','p03b','power01c','soul01'],.12,.76,.44],
   metal:  [['hook','punch','tail'],['arena04f','blues02c','soul01','p03b'],.06,.63,.30],
   west:   [['harmony','harmony','tail','bloom','bed'],['p03b','arena04f','soul01','diva01j'],.28,.85,.55],
   arena:  [['hook','harmony','bloom','tail'],['arena04f','power01c','p03b','soul01'],.14,.87,.55],
   pop:    [['tail','reply','harmony','punch','hook'],['diva01j','p03b','power01c','soul01'],.25,.74,.49]
 };
 function family(g){
   if(g==='Romantic Soul Ballad')return 'soul';
   if(g==='Ballad')return 'ballad';
   if(g==='Bossa Nova')return 'bossa';
   if(/blues|king|vaughan|bonamassa|clapton|johnson|zz top|gary moore|john mayer|chuck berry/i.test(g))return 'blues';
   if(/country/i.test(g))return 'country';
   if(/reggae|the police/i.test(g))return 'reggae';
   if(/funk|bruno mars|michael jackson/i.test(g))return 'funk';
   if(/metal|ozzy|maiden|wylde|ac\/dc|rhoads/i.test(g))return 'metal';
   if(/beatles|eagles|extreme|toto|knopfler/i.test(g))return 'west';
   if(/kingdom|queen|boston|journey|leppard|bon jovi|van halen/i.test(g))return 'arena';
   if(/rock|santana/i.test(g)||D.STYLES[g]?.band)return 'rock';
   return 'pop';
 }
 const names={tail:'Last words',harmony:'Harmony',hook:'Refrain',bed:'Held vowels',bloom:'Vowel run',punch:'Accents',reply:'Echo',answer:'Answer',swell:'Choir swell',tag:'Rhythmic reply',opening:'Vocal opening'};
 const modes=[
  ['auto','Auto · follow the song'],['gospel','Gospel · build to a full choir'],['close','Close harmony · blend the voices'],
  ['groove','Rhythmic · short syncopated replies'],['harmony','Sing the words in harmony'],['answer','Answer the singer'],
  ['vowels','Vowels and swells'],['hook','Reinforce the hook']
 ];
 const casts=[['auto','Auto · fit the arrangement'],['mixed','Mixed voices'],['men','Men'],['women','Women']];
 const choices={
   ballad:['close','gospel','auto','auto','vowels','close','auto','gospel'],
   soul:['gospel','close','close','auto','gospel','answer','auto','gospel'],
   funk:['groove','groove','answer','auto','groove'],reggae:['answer','groove','auto','close','auto'],
   arena:['close','auto','hook','auto','hook','auto'],rock:['auto','hook','auto','auto','close'],
   bossa:['auto','vowels','auto','close'],blues:['auto','answer','auto','gospel','auto'],
   country:['auto','close','auto','close','gospel'],pop:['auto','close','groove','auto','gospel','auto'],
   metal:['auto','auto','hook','auto'],west:['close','close','auto','auto','harmony','close']
 };
 function character(o){
   if(o.backingStyle&&o.backingStyle!=='auto')return o.backingStyle;
   const r=random('intent/'+o.genre+'/'+o.seed+'/'+(o.backingIdea||0));
   const f=family(o.genre);
   if(o.genre==='Bolero')return r.pick(['close','close','close','auto','harmony']);
   if(f==='blues'&&o.tempo>=122)return r.pick(['groove','auto','groove','answer','auto']);
   return r.pick(choices[f]);
 }
 function casting(o,mode){
   if(['men','women','mixed'].includes(o.backingCast))return o.backingCast;
   if(o.genre==='Bolero'||D.soneo.enabled(o))return 'men';
   const f=family(o.genre),r=random('voices/'+o.genre+'/'+o.seed);
   if(mode==='gospel')return r.pick(['mixed','mixed','women','mixed','mixed']);
   if(mode==='close'&&['soul','ballad','west','pop'].includes(f))return r.pick(['men','mixed','men','women','mixed']);
   if(f==='blues'||f==='funk')return r.pick(['women','mixed','mixed','men','women']);
   if(['rock','arena','metal','west'].includes(f))return r.pick(['men','men','mixed','mixed','men']);
   return r.pick(['women','mixed','mixed','men','mixed']);
 }
 B.rows=(o,row,render)=>{
   const select=(name,key,items,refresh)=>row(name,D.el('select',{'data-order':'keep','aria-label':name,onchange:e=>{
     o[key]=e.target.value;
     if(o.choir==='none'&&B.isOpening(o.entrance))o.entrance='auto';
     if(refresh)render();
   }},items.map(([value,label])=>D.el('option',{value,selected:String(o[key]??'auto')===value?true:null},label))));
   const rows=[select('Backing','choir',[['auto',o.genre==='Bolero'?'Auto · 2 coristas':D.soneo.enabled(o)?'Auto · 3 coristas':'Auto · match the style'],['1','1 singer'],['2','2 singers'],['3','3 singers'],['4','4 singers'],['none','No backing vocals']],true)];
   if(o.choir!=='none'){
     const count=+o.choir;
     rows.push(select('Choir part','backingStyle',modes.map(v=>D.soneo.enabled(o)&&v[0]==='auto'?['auto','Auto · Coro y pregón']:v),true),select('Voices','backingCast',casts.filter(([k])=>count!==1||k!=='mixed').map(v=>(o.genre==='Bolero'||D.soneo.enabled(o))&&v[0]==='auto'?['auto','Auto · Voces masculinas']:v),true),
       D.el('div',{class:'st-note'},o.lyricsId==='off'?'Each backing singer has an editable vowel part.':
       (o.backingCast==='women'&&count>2?'Two female timbres share the harmony parts. ':'Each singer has an editable track. ')+'More voices take longer to render. Choose vocal openings in Arrangement.'));
   }
   return rows;
 };
 B.count=(o,sv,original)=>{
   if(o.choir==='none'||o.vocals!=='singer')return 0;
   if([1,2,3,4].includes(+o.choir))return +o.choir;
   if(o.genre==='Bolero')return 2;
   if(D.soneo.enabled(o))return 3;
   const f=family(o.genre),r=random('count/'+o.genre+'/'+o.seed);
   const mode=character(o),cast=casting(o,mode);
   let count=original||2;
   if(f==='bossa'||f==='blues')count=r.pick([1,2,2,3]);
   if(f==='arena'||f==='west')count=r.pick([2,3,3,4]);
   if(mode==='groove')count=r.pick([2,2,3]);
   if(mode==='gospel'||mode==='close')count=r.pick([3,3,4,4]);
   if(sv.voices===0&&mode==='auto')count=1;
   if(cast==='women')count=Math.min(count,2);
   if(cast==='mixed'||B.isOpening(o.entrance))count=Math.max(2,count);
   return clamp(count,1,4);
 };
 B.isOpening=kind=>['choirOnly','choirBand','leadChoir'].includes(kind);
 B.openings=o=>o.vocals==='singer'&&o.choir!=='none'&&D.songgen.vocalPlan(o)?
   {choirOnly:'Choir alone · a cappella',leadChoir:'Lead and choir · a cappella',choirBand:'Choir with instruments'}:{};
 B.opening=(o,entrance,n)=>{
   if(D.soneo.enabled(o))return entrance;
   if(!n)return B.isOpening(entrance)?'original':entrance;
   if(o.entrance&&o.entrance!=='auto'||o.ref||o.director?.enabled||['trio','voice'].includes(entrance))return entrance;
   const f=family(o.genre),mode=character(o),r=random('first/'+o.genre+'/'+o.seed);
   const chance=['ballad','soul'].includes(f)?.26:mode==='close'||mode==='gospel'?.23:f==='metal'||f==='blues'?.10:.14;
   if(r.next()>chance)return entrance;
   return r.pick(n===1?['choirBand','leadChoir']:['choirOnly','leadChoir','choirBand','choirBand']);
 };
 function ensemble(tracks,leads,ctx,r,preserve=false) {
   const ids=leads.map(voice);
   const preferred=ctx.profile[1];
   const fav=[...r.shuffle(preferred.slice(0,2)),...r.shuffle(preferred.slice(2))];
   const newLead=ids.some(id=>id==='sonero10'||D.latin?.es09?.(id));
   const trio=ctx.soneo?['profunda02','tropical04','sonero10','pablo08','latino06']:ctx.trio&&ctx.language==='es-419'?(newLead?
     (ids.includes('profunda02')?['pablo08','latino06','tropical04']:['profunda02','pablo08','latino06']):['jose08','pablo08','latino06']):[];
   const all=[...new Set([...trio,...fav,'p03b','soul01','arena04f','power01c','diva01j','blues02c',ctx.language==='es-419'?'latino06':'m26'])];
   if(ctx.language==='es-419'&&all.includes('m26'))all.splice(all.indexOf('m26'),1);
   const ready=all.filter(id=>D.d26.hasSinger(id));
   const pool=ready.length?ready:all;
   const picks=ctx.soneo?pool:pool.filter(id=>!ids.includes(id)).concat(pool.filter(id=>ids.includes(id)));
   const women=id=>D.vozViva.singer(id).mode==='female';
   const f=picks.filter(women),m=picks.filter(id=>!women(id)),total=tracks.length;
   let use=ctx.cast==='women'?f:ctx.cast==='men'?m:picks;
   if(ctx.cast==='mixed'&&total>1&&m.length&&f.length){
     use=[m[0],f[0]];
     for(const id of picks)if(!use.includes(id))use.push(id);
   }
   if(!use.length)use=pool;
   const assign=tracks.map((t,i)=>{
     const id=preserve?voice(t):use[i%use.length];
     const center=({sonero10:58,profunda02:54,tropical04:61,tropical06:61,jose08:54,pablo08:61,latino06:57,soul01:54,blues02c:53,m26:57,p03b:59,arena04f:62,power01c:65,diva01j:68})[id]||61;
     return {t,id,center,events:[],priority:i};
   });
   assign.sort((a,b)=>a.center-b.center);
   const pans=[[],[-.14],[-.46,.46],[-.53,.10,.53],[-.47,.24,-.23,.51]][total];
   const womenOnly=assign.every(x=>women(x.id)),menOnly=assign.every(x=>!women(x.id));
   const centers=womenOnly?[[],[65],[62,68],[60,65,70],[59,63,67,72]]:
     menOnly?[[],[57],[54,61],[51,57,62],[49,55,60,65]]:
     [[],[61],[55,66],[53,60,67],[51,57,63,69]];
   for(const [i,x] of assign.entries()){
     x.pan=pans[i];x.lane=i;
     const s=D.vozViva.singer(x.id);
     x.center=clamp(Math.round(.24*x.center+.76*centers[total][i])+r.pick([-1,0,1]),s.range[0]+3,s.range[1]-4);
     x.lo=Math.max(s.range[0],x.center-9);x.hi=Math.min(s.range[1]-(women(x.id)?3:2),x.center+9);
   }
   return assign;
 }
 function lyric(n){
   return {text:n.lyric||'',word:n.lyricWord||'',index:n.lyricIndex||0,key:n.lyricKey||'',syllabic:n.lyricSyllabic||'single',extend:!!n.lyricExtend,lineEnd:!!n.lyricLineEnd};
 }
 function vowelUnit(word,extend=false){
   return {text:extend?'':word[0].toUpperCase()+word.slice(1),word,key:D.ENGLISH_WORDS?.[word]?.units?.[0]||word,index:0,syllabic:'single',extend,lineEnd:false};
 }
 // Read the singer who actually carries each phrase, including a duet handoff.
 function linesOf(song,leads,secs,bar){
   const roles=song.gen?.duet?.roles||[],all=[],lines=[];
   for(const [i,t] of leads.entries()){
     for(const n of D.store.trackNotes(t)){
       if(n.dur<=0)continue;
       const main=roles.findLast(row=>row.start<=n.start+.001)?.melody||1;
       all.push({start:n.start,dur:n.dur,pitch:n.pitch,vel:n.vel,unit:lyric(n),main:i+1===main});
     }
   }
   all.sort((a,b)=>a.start-b.start);
   let line;
   for(const n of all){
     if(!n.main)continue;
     const sec=secs.findLast(x=>x.start*bar<=n.start+.001);
     if(!sec||sec.type==='solo'||n.start>=bar*(sec.start+sec.length))continue;
     const last=line?.notes.at(-1);
     if(!last||line.sec!==sec||(!n.unit.index&&!n.unit.extend&&(last.unit.lineEnd||n.start-end(last)>=bar*.38||n.start-line.start>=bar*2.8))){
       line={sec,start:n.start,notes:[]};lines.push(line);
     }
     if(!line.notes.length||n.start>line.notes.at(-1).start+.001)line.notes.push(n);
     line.end=Math.min(end(n),bar*(sec.start+sec.length));
   }
   return {all,lines:lines.filter(l=>l.end-l.start>.5)};
 }
 // Only echo complete words. Prefer a meaningful ending over a dangling
 // article, conjunction, or unstressed prefix at the front of a hook.
 const weak=new Set(('a an and as at be been but by can could did do does for from had has have he her his how i if in is it its just like my of on or our she so that the their then these they this those till to was we were when where which who will with would your im ill youre').split(' '));
 const bare=group=>group[0].unit.word.toLowerCase().replace(/[^a-z]/g,'');
 function selectWords(words,n,front){
   let row=front?words.slice(0,n):words.slice(-n);
   if(front){
     while(row.length<words.length&&weak.has(bare(row.at(-1))))row.push(words[row.length]);
     if(row.length>n+1)row=words.slice(-n);
   }
   while(row.length>1&&weak.has(bare(row[0]))&&weak.has(bare(row[1])))row.shift();
   if(!row.length||row.every(g=>weak.has(bare(g))))return [];
   if(row.length>1&&weak.has(bare(row.at(-1)))&&row.at(-1)!==words.at(-1))return selectWords(words,n,false);
   return row;
 }
 function wordsOf(line){
   if(line.words)return line.words;
   const groups=[];
   for(const note of line.notes){
     const u=note.unit;
     if(u.text&&!u.index&&!u.extend&&u.word)groups.push([note]);
     else if(groups.length&&groups.at(-1)[0].unit.word===u.word)groups.at(-1).push(note);
   }
   const complete=group=>{
     const units=group.filter(n=>!n.unit.extend);
     return units.every((n,i)=>n.unit.index===i)&&!['begin','middle'].includes(units.at(-1)?.unit.syllabic);
   };
   // Keep the final contiguous fragment. Skipping one incomplete word in
   // the middle would join unrelated snippets of the lead's sentence.
   line.words=groups.slice(1+groups.findLastIndex(group=>!complete(group)));
   return line.words;
 }
 // Leave the guitarist's answers, instrumental breaks and the ending alone.
 function answerSpace(ctx,l){
   const {all,bar,leadFills}=ctx;
   // Never postpone one answer past the beginning of the next line.
   const next=ctx.lines.find(q=>q.start>l.start+.001);
   const limit=Math.min(l.end+bar*1.35,(l.sec.start+l.sec.length)*bar,next?.start??Infinity);
   let a=Math.ceil((l.end+.35)*2)/2,b=limit-.5;
   for(const n of all){
     if(n.start>=limit)break;
     if(end(n)<=a+.01)continue;
     if(n.start<=a){a=Math.ceil((end(n)+.45)*2)/2;continue}
     b=Math.min(b,n.start-.6);break;
   }
   let best=null;
   const gap=to=>{if(to-a>=ctx.minBeat*2.2&&(!best||to-a>best.b-best.a))best={a,b:to}};
   for(const n of leadFills){
     if(n.start>=b)break;
     if(end(n)<=a)continue;
     gap(n.start-.4);a=Math.max(a,Math.ceil((end(n)+.35)*2)/2);
   }
   gap(b);
   return best;
 }
 // A repeated line of this song gives the ensemble its own hook. The first
 // statement can be two voices and the last a full answer in harmony.
 function themeOf(ctx){
   const phrases=new Map(),r=random('refrain/'+ctx.seed);
   for(const l of ctx.lines){
     if(!['verse','chorus','part'].includes(l.sec.type))continue;
     const words=wordsOf(l),text=words.map(bare).join(' ');
     if(!text||words.length<2||words.every(g=>weak.has(bare(g))))continue;
     if(!phrases.has(text))phrases.set(text,{lines:[],weight:r.next()});
     const entry=phrases.get(text);entry.lines.push(l);entry.weight+=l.sec.type==='chorus'?4:1;
   }
   const theme=[...phrases.values()].sort((a,b)=>b.weight-a.weight)[0];
   return theme?.lines||[];
 }
 // Short attacks in the gaps of the lead, with alternating rests. Leave
 // the first downbeat to the rhythm section in syncopated styles.
 function rhythmic(ctx,space,vowel,words,r){
   const min=ctx.minBeat;
   let a=Math.ceil(space.a*2)/2;
   if(space.b-a>=4){
     const off=(2-(a%4)+4)%4;
     if(off<2&&space.b-a-off>min*2)a+=off;
   }
   const span=space.b-a;
   if(span<min)return [];
   const patterns=ctx.genre==='reggae'?[[0,4,8],[0,4],[0,2,6]]:[[0,1.5,4],[0,3,6],[0,2,5,7],[0,4],[0,2,4]];
   const hits=r.pick(patterns).filter(t=>t+min<=span);
   const word=words.at(-1);
   const unit=word&&!weak.has(bare(word))&&word.filter(n=>!n.unit.extend).length===1?word[0].unit:null;
   return hits.map((t,i)=>{
     const dur=Math.min((hits[i+1]??span)-t,(i===hits.length-1?3.4:Math.max(1.25,min*1.1)));
     const u=i===hits.length-1&&unit?{...unit}:vowelUnit(vowel);
     return {start:a+t,dur,unit:u,turn:ctx.answerShape[i%3]};
   }).filter(c=>c.dur>=min*.89);
 }
 function entranceHits(ctx,cast){
   const {intro:sec,entrance,bar,tempo,minBeat}=ctx;
   if(!sec||!['trio','leadChoir','choirOnly','choirBand'].includes(entrance))return [];
   const r=random('overture/'+ctx.seed),hits=[];
   const live=ctx.lines.filter(l=>l.sec===sec);
   const trio=entrance==='trio'||entrance==='leadChoir';
   const singers=entrance==='trio'?cast.slice(0,2):cast;
   const size=singers.length;
   const alone=entrance==='choirOnly';
   if(trio&&live.length){
     for(const [i,line] of live.entries()){
       const h=shape(ctx,line,ctx.vowels?'bed':'harmony',r);
       if(h)hits.push({...h,kind:'opening',active:singers,energy:.42+.12*(i/live.length),index:-1-i});
     }
     if(hits.length)return hits;
   }
   const blocks=Math.max(1,Math.ceil(sec.length/2)),unit=bar*sec.length/blocks;
   const motif=ctx.theme[0]||ctx.lines.find(l=>l.sec!==sec);
   const hook=motif&&!ctx.vowels?selectWords(wordsOf(motif),r.pick([2,3,4]),false):[];
   const pattern=r.pick(['lift','statement','rise','sway']),wordFirst=r.next()>.48;
   const voiced=ctx.mode!=='vowels'&&hook.length&&(alone||ctx.mode==='close'||r.next()>.50);
   const vowel=r.pick(ctx.autoVeil?['ooh','ooh','oh','ah']:ctx.vowelsList);
   const cluster=r.pick([[0,2,4,2],[0,-2,3,0],[0,4,2,5]]);
   for(let j=0;j<blocks;j++){
     const base=sec.start*bar+j*unit,stop=base+unit;
     const start=base+(j>0&&pattern==='sway'?Math.min(unit*.12,2):0);
     const release=stop-Math.max(.5,Math.min(unit*.12,tempo*.21/15));
     const span=release-start,cells=[];
     const words=voiced&&(wordFirst?!(j%2):j%2||blocks===1)&&j<3;
     const notes=words?hook.flat().filter(n=>!n.unit.extend):[];
     if(notes.length&&span>=notes.length*minBeat*1.4){
       const weights=notes.map((n,i)=>i===notes.length-1?2.8:clamp(n.dur,1.3,3.1)/2);
       let at=start,left=weights.reduce((a,b)=>a+b);
       const phrase=clamp(Math.min(span,tempo*(1.3+.5*notes.length)/15),notes.length*minBeat,span);
       for(let i=0;i<notes.length;i++){
         const w=weights[i],duration=(start+phrase-at)*w/left;
         const until=i===notes.length-1?release:Math.min(release,Math.max(at+minBeat,Math.round((at+duration)*2)/2));
         cells.push({start:at,dur:until-at,unit:{...notes[i].unit,lineEnd:i===notes.length-1},turn:cluster[i%4]});
         at=until;left-=w;
       }
     }else{
       // Leave a breath between successive held vowels, even at ballad tempos.
       const count=Math.max(1,Math.ceil(span*15/tempo/3.5));
       for(let i=0;i<count;i++){
         const at=start+i*span/count,len=span/count;
         const u=vowelUnit(i?vowel:r.pick(ctx.vowelsList));u.lineEnd=i===count-1;
         cells.push({start:at,dur:len-(i<count-1?Math.min(len*.1,.7):0),unit:u,turn:cluster[(i+j)%4]});
       }
     }
     const density=pattern==='statement'||j===blocks-1?size:Math.min(size,Math.max(2,Math.ceil(size*(j+1)/blocks)));
     const active=pattern==='lift'?singers.slice(-density):singers.slice(0,density);
     if(cells.length)hits.push({cells,kind:'opening',sec,active,energy:(alone?.54:.36)+.16*j/blocks,index:-100-j});
   }
   return hits;
 }
 function shape(ctx,l,kind,r){
   const {bar,genre,minBeat}=ctx,words=ctx.vowels?[]:wordsOf(l);
   const vowel=r.pick(ctx.autoVeil?['ooh','ooh','oh','ah']:ctx.vowelsList);
   const isReply=['reply','answer','tag'].includes(kind);
   const space=isReply&&answerSpace(ctx,l);
   if(isReply&&!space)kind=words.length?(genre==='funk'?'punch':'tail'):'bed';
   if(!words.length&&!['bloom','bed','answer','reply'].includes(kind))kind=r.pick(['bed','bloom']);
   const cells=[];
   function vowelLine(a,b,run){
     const len=b-a;
     if(len<minBeat)return;
     const seq=run&&len>=minBeat*4?r.pick([[.45,.18,.37],[.22,.24,.54],[.35,.15,.15,.35]]):[1];
     const contour=r.pick([[0,3,1,-2],[0,-2,3,0],[0,2,4,2],[0,4,2,5]]);
     let at=a;
     seq.forEach((w,i)=>{
       const until=i===seq.length-1?b:Math.min(b,Math.max(at+minBeat,Math.round((at+w*len)*2)/2));
       if(until-at>=minBeat*.85)cells.push({start:at,dur:until-at,unit:vowelUnit(vowel,cells.length>0),turn:contour[i]});
       at=until;
     });
   }
   if(kind==='tag'){
     cells.push(...rhythmic(ctx,space,vowel,words,r));
   }else if(kind==='answer'||kind==='reply'){
     const span=space.b-space.a;
     const amount=Math.min(span,r.pick(genre==='funk'||genre==='reggae'?[3,4,6,8]:[5,7,8,10,12]));
     const a=space.a+(span>amount+1?r.pick([0,.5,1]):0);
     const n=Math.min(words.length,r.pick([1,2,2,3]));
     let row=selectWords(words,n,false);
     const units=()=>row.flat().filter(n=>!n.unit.extend);
     const min=Math.max(minBeat,ctx.tempo/88);
     while(row.length&&units().length*min>amount)row.shift();
     if(row.length&&kind==='reply'&&row.some(g=>!weak.has(bare(g)))){
       const picked=units(),weights=picked.map((n,i)=>i===picked.length-1?2.2:clamp(n.dur/2,.9,1.55));
       const remain=amount-picked.length*min,tot=weights.reduce((a,b)=>a+b);
       let at=a;
       for(const [j,n] of picked.entries()){
         const next=j===picked.length-1?a+amount:at+min+remain*weights[j]/tot;
         cells.push({start:at,dur:next-at,unit:{...n.unit},lead:n.pitch,turn:j===picked.length-1?0:ctx.answerShape[j%3]});at=next;
       }
     }else{kind='answer';vowelLine(a,a+amount,true)}
   }else if(kind==='bed'||kind==='bloom'||kind==='swell'){
     const max=Math.min(1.25*bar,ctx.tempo*5.2/15);
     const span=Math.min(l.end-l.start,max);
     const entrance=r.pick([0,.2,.42]);
     let a=Math.max(l.start,l.end-span+Math.floor(entrance*span));
     if(genre==='reggae'||genre==='funk')a=Math.min(l.end-minBeat,a+(2-a%4+4)%4);
     vowelLine(a,l.end,kind==='bloom');
   }else{
     const n=kind==='punch'?r.pick([1,1,2]):kind==='tail'?r.pick([2,2,3,4]):kind==='hook'?ctx.hookSize:words.length;
     const head=(kind==='punch'||kind==='hook')&&ctx.front;
     let row=selectWords(words,n,head);
     // Never accelerate the consonants to squeeze a line into too little time.
     // A held vowel is preferable to stuttering a truncated final syllable.
     const usable=group=>group.every((n,i)=>n.dur>=minBeat*.76&&(!i||n.start-group[i-1].start>=minBeat));
     if(row.some(g=>!usable(g)))row=row.slice(row.findLastIndex(g=>!usable(g))+1);
     if(!row.some(g=>!weak.has(bare(g))))row=[];
     let last=-Infinity;
     for(const n of row.flat()){
       if(n.start-last<minBeat-.001){cells.length=0;break}
       const dur=Math.min(n.dur,l.end-n.start);
       if(dur<minBeat*.7){cells.length=0;break}
       cells.push({start:n.start,dur,lead:n.pitch,unit:{...n.unit}});last=n.start;
     }
     if(!cells.length){kind='bed';vowelLine(Math.max(l.start,l.end-bar*.65),l.end,false)}
   }
   if(!cells.length)return null;
   for(let i=0;i<cells.length;i++){
     const c=cells[i],next=cells[i+1];
     c.unit.lineEnd=!next;
     c.dur=Math.min(c.dur,next?next.start-c.start:Infinity);
   }
   if(kind==='punch'&&cells.length&&cells.at(-1).dur>3)cells.at(-1).dur=2.6;
   return {cells,kind,sec:l.sec};
 }
 function arrange(ctx,cast){
   const {genre,profile,seed,mode}=ctx;
   const lines=ctx.lines.filter(l=>l.sec.type!=='intro');
   if(!lines.length)return [];
   const r=random(seed+'|arc'),wordless=mode==='vowels';
   const hooks=lines.filter(l=>l.sec.type==='chorus');
   const sparse=genre==='blues'||genre==='bossa';
   const refrain=hooks.length?hooks:lines.filter(l=>l.sec.type==='verse'||l.sec.type==='part');
   const anchor=refrain.at(-1)||lines.at(-1);
   const focus=r.pick(profile[0]),color=r.pick(profile[0].filter(x=>x!==focus));
   const arc=r.pick(['late','ladder','open','bridge','first']);
   const used=new Map(),hits=[];
   let prev='',reps=0;
   for(const [index,l] of lines.entries()){
     const sec=l.sec,k=sec.type,ord=used.get(sec)||0;
     used.set(sec,ord+1);
     const chorus=k==='chorus',peak=sec===anchor.sec;
     const first=index===0;
     let chance=chorus?profile[3]:k==='pre'||k==='bridge'?profile[4]:profile[2];
     if(first&&arc!=='open'&&arc!=='first')chance=0;
     if(k==='outro')chance=.35;
     if(arc==='bridge'&&k==='bridge')chance=.95;
     if(arc==='late'&&index<lines.length*.35)chance*=.36;
     if(arc==='ladder')chance*=.55+.65*index/lines.length;
     if(ctx.duet)chance*=.7;
     const signature=ctx.theme.includes(l);
     const rising=mode==='gospel'&&chorus;
     if(mode==='close'&&chorus)chance=Math.min(.95,chance+.16);
     if(rising)chance=peak?.99:Math.min(.82,chance+.09);
     if(mode==='groove'&&genre==='blues')chance=Math.max(chance,.53);
     if(mode==='answer'&&answerSpace(ctx,l))chance=Math.max(chance,.88);
     if(k==='intro')continue;
     if(!signature&&l!==anchor&&l!==hooks[0]&&r.next()>chance)continue;
     const early=hits.length===0;
     let kind=chorus?(ord===0?focus:r.pick([focus,color,...profile[0]])):
       k==='bridge'?r.pick(['bed','reply','bloom',color]):r.pick([color,...profile[0]]);
     if(sparse&&!chorus&&ord%3!==2&&mode==='auto')kind=r.pick(['tail','reply','answer']);
     if(k==='pre'&&mode==='auto')kind=r.pick(['bed','tail','bloom']);
     if(kind===prev&&reps>=2)kind=kind===focus?color:focus;
     if(mode==='answer')kind=r.pick(['reply','reply','answer']);
     if(mode==='hook')kind=chorus?'hook':r.pick(['hook','punch']);
     if(mode==='harmony')kind=r.pick(['harmony','tail','harmony']);
     if(mode==='gospel'){
       // Come up underneath the lead, answer in the space, then open out
       // into a full chord on the final refrain.
       kind=rising?(peak?r.pick(['harmony','reply','swell','harmony']):r.pick(['swell','reply','tail'])):
          k==='bridge'?r.pick(['swell','harmony','answer']):r.pick(['bed','reply','answer']);
       if(signature||l===anchor)kind=peak?'harmony':'tail';
     }
     if(mode==='close')kind=signature||chorus?r.pick(['harmony','harmony','tail']):r.pick(['bed','harmony','tail','bloom']);
     if(mode==='groove')kind=ord%2?r.pick(['tag','punch','tag','reply']):r.pick(['tag','hook','punch','tag']);
     if(signature&&mode==='auto')kind=ctx.hookPart;
     if(ctx.autoVeil){
       // Harmonize long vowels behind the text. A brief lyric echo is reserved
       // for the space after the lead. Keep the opening and director separate.
       const palette=ctx.duet?['bed','swell','bed']:peak?['swell','bloom','bed']:['bed','bed','swell','bloom'];
       kind=r.pick(palette.filter(x=>x!==prev||reps<2));
       if(!ctx.duet && !ctx.vowels && chorus && peak && ord%3===2 && r.next()<.28)kind='reply';
     }
     if(wordless&&!ctx.autoVeil)kind=r.pick(['bed','bloom','bed']);
     const h=shape(ctx,l,kind,signature?random('signature/'+seed+'/'+kind):r);if(!h)continue;
     if(h.kind===prev)reps++;else reps=1;prev=h.kind;
     let density=peak||h.kind==='hook'||chorus&&!early?.86:early||sparse?.26:.60;
     if(mode==='gospel')density=peak?1:chorus?.54+.24*index/lines.length:k==='bridge'?.8:.29;
     if(mode==='close'&&(signature||chorus))density=1;
     if(mode==='groove'&&!peak)density=ord%2?.84:.53;
     if(ctx.autoVeil && cast.length>1)density=Math.max(2/cast.length,density);
     const count=l===anchor?cast.length:clamp(Math.round(cast.length*density+r.next()-.32),1,cast.length);
     let active=cast;
     if(count<cast.length){
       const start=Math.floor(r.next()*(cast.length-count+1));active=cast.slice(start,start+count);
     }
     const warm=mode==='gospel'?(peak?.15:-.08):mode==='groove'?.08:0;
     h.active=active;h.energy=clamp((chorus?.65:k==='bridge'?.53:.36)+(peak?.14:0)+r.next()*.09+warm,.3,.97);
     h.index=index;h.essential=l===anchor||l===hooks[0];
     h.rank=h.essential?10:(signature?4:chance+r.next()*.68);
     hits.push(h);
   }
   // Preserve empty space. Budget grows with the form; solos never earn extra backing.
   const limit=Math.max(2,Math.min(18,Math.ceil(lines.length*(sparse?.45:mode==='close'||mode==='gospel'?.62:.55))));
   const top=hits.slice().sort((a,b)=>b.rank-a.rank).slice(0,limit);
   if(!top.length&&lines.length){
     const h=shape(ctx,anchor,'bed',r);
     if(h)top.push({...h,active:cast,energy:.58,index:0});
   }
   return top.sort((a,b)=>a.cells[0].start-b.cells[0].start);
 }
 // Split sustains where the supporting chord or a long sung pitch changes.
 // Ties on the same pitch are joined again after voice leading.
 function slices(ctx,h){
   const out=[];
   for(const c of h.cells){
     const stop=end(c),min=ctx.minBeat;
     const chordCuts=ctx.chords.filter(x=>x.tick>=c.start+min&&x.tick<=stop-min).map(x=>x.tick);
     const others=ctx.all.filter(n=>overlaps(n,c.start,stop));
     const cuts=[c.start];
     for(const t of chordCuts.concat(others.filter(x=>x.dur>=min).map(n=>n.start)).sort((a,b)=>a-b)){
       if(t-cuts.at(-1)>=min-.001&&stop-t>=min-.001)cuts.push(t);
     }
     cuts.push(stop);
     for(let i=0;i<cuts.length-1;i++){
       const a=cuts[i],b=cuts[i+1],ch=ctx.chords.findLast(x=>x.tick<=a+.005)||ctx.chords[0];
       const unit={...c.unit,lineEnd:c.unit.lineEnd&&i===cuts.length-2};
       if(i){unit.extend=true;unit.text=''}
       out.push({start:a,dur:b-a,unit,ch,lead:c.lead,turn:c.turn||0,
         live:others.filter(n=>overlaps(n,a,b)).map(n=>({p:n.pitch,weight:Math.min(1,(Math.min(end(n),b)-Math.max(a,n.start))/(b-a))}))});
     }
   }
   return out;
 }
 function pitchCost(p,c,slot,ctx){
   const pc=mod(p),stable=c.ch.pcs.includes(pc);
   let cost=stable?0:4.6;
   const goal=slot.center+clamp(((c.lead||62)-62)*.32,-3,3)+c.turn;
   cost+=Math.abs(p-goal)*.53;
   if(pc===c.ch.third)cost-=.6;
   for(const {p:q,weight} of c.live){
     const d=Math.abs(q-p),iv=d%12;
     const chordPair=stable&&c.ch.pcs.includes(mod(q));
     const clash=iv===1||iv===11?80:iv===6&&!chordPair?34:iv===2||iv===10?chordPair?3:11:0;
     cost+=weight*(clash+(d===0?11:iv===0?2.4:iv===7||iv===5?1.6:0));
   }
   return cost;
 }
 function voicings(ctx,c,active){
   let list=[{notes:[],score:0}];
   for(const slot of active){
     const options=[];
     for(let p=slot.lo;p<=slot.hi;p++){
       const pc=mod(p);
       if(!c.ch.pcs.includes(pc)&&(!ctx.scale.includes(pc)||c.ch.pcs.some(x=>[1,11].includes(mod(x-pc)))))continue;
       options.push({p,cost:pitchCost(p,c,slot,ctx)});
     }
     const next=[];
     for(const row of list)for(const {p,cost} of options){
       const gap=p-(row.notes.at(-1)??p-5);
       if(gap<3||gap>14)continue;
       let extra=gap>9?gap-9:0,ok=true;
       if(ctx.mode==='close'&&row.notes.length)extra+=Math.max(0,gap-(row.notes.length===1&&active.length===4?8:5))*1.5;
       if(ctx.mode==='gospel'&&gap>=7&&gap<10)extra-=.45;
       for(const q of row.notes){
         const ic=mod(p-q);
         if(ic===1||ic===11||ic===6&&![q,p].every(x=>c.ch.pcs.includes(mod(x)))){ok=false;break}
         if(!ic)extra+=2;
         if(ic===2||ic===10)extra+=2.5;
       }
       if(ok)next.push({notes:row.notes.concat(p),score:row.score+cost+extra});
     }
     if(!next.length)return [];
     list=next.sort((a,b)=>a.score-b.score).slice(0,40);
   }
   return list.slice(0,16);
 }
 // Dynamic programming over short vocal lines. Penalize exposed parallel
 // octaves/fifths and octave jumps, and reward a little contrary motion.
 function voiceLine(ctx,h){
   const cells=slices(ctx,h),active=h.active.slice().sort((a,b)=>a.lane-b.lane);
   if(!cells.length||!active.length)return;
   let prior=[];
   for(const [j,c] of cells.entries()){
     const options=voicings(ctx,c,active);
     if(!options.length){
       if(active.length>1)return voiceLine(ctx,{...h,active:active.slice(0,-1)});
       return;
     }
     for(const opt of options){
       let best=Infinity,parent=null;
       for(const prev of prior){
         let delta=prev.score;
         for(let i=0;i<active.length;i++){
           const a=prev.notes[i],b=opt.notes[i],step=b-a,d=Math.abs(step);
           if(ctx.autoVeil&&h.kind!=='opening')delta+=.55*d+Math.max(0,d-3)*2.2;
           delta+=.47*d+Math.max(0,d-4)*1.4;
           if(!step&&c.turn!==cells[j-1].turn)delta+=3;
           if(step&&i&&step===opt.notes[i-1]-prev.notes[i-1]&&[0,7].includes(mod(b-opt.notes[i-1])))delta+=3;
           const p=cells[j-1].lead,q=c.lead;
           if(p&&q&&step&&q-p===step&&[0,7].includes(mod(b-q)))delta+=4;
           if(p&&q&&(q-p)*step<0)delta-=.35;
         }
         if(delta<best){best=delta;parent=prev}
       }
       if(parent){opt.score+=best;opt.parent=parent}
     }
     prior=options;
   }
   let row=prior.sort((a,b)=>a.score-b.score)[0];
   for(let i=cells.length-1;i>=0;i--){cells[i].notes=row.notes;row=row.parent}
   for(const [i,slot] of active.entries()){
     const written=[];
     for(const [j,c] of cells.entries()){
       const pitch=c.notes[i],prev=written.at(-1);
       if(c.unit.extend&&prev&&prev.pitch===pitch&&prev.unit.word===c.unit.word&&Math.abs(end(prev)-c.start)<.005&&end(c)-prev.start<ctx.tempo*.55){
         prev.dur=end(c)-prev.start;prev.unit.lineEnd=c.unit.lineEnd;continue;
       }
       const arc=Math.sin(Math.PI*(j+.5)/cells.length);
       const growth=h.kind==='swell'?.2*(j/(cells.length||1)-.5):0;
       const silk=ctx.veil && !(h.kind==='opening' && ['leadChoir','choirOnly','trio'].includes(ctx.entrance));
       const energy=silk?clamp(.19+.31*h.energy+.074*arc+growth,.24,.59):clamp(h.energy*.88+.13*arc+growth+.035*Math.sin(i+j),.25,.95);
       written.push({start:c.start,dur:c.dur,pitch,vel:Math.round(44+energy*62),tech:{vocalEnergy:+energy.toFixed(3)},unit:{...c.unit},sec:h.sec,kind:h.kind,group:h.index});
     }
     if(h.kind==='swell'&&written.length&&i){
       const entry=written[0],delay=Math.min(i*ctx.minBeat*1.05,entry.dur-ctx.minBeat);
       if(delay>0){entry.start+=delay;entry.dur-=delay}
     }
     if(written.length)slot.events.push(...written);
   }
 }
 function context(song,opts,sections,leads,specs=[]){
   const bar=D.barTicks(song),tempo=song.tempo,genre=family(opts.genre);
   const seed=[opts.genre,opts.seed,opts.songType,opts.backingIdea||0].join('|');
   const r=random('palette/'+seed),profile=profiles[genre];
   const {all,lines}=linesOf(song,leads,sections,bar);
   const chords=song.chords.map(c=>{
     const ch=D.parseChord(c.name);if(!ch)return null;
     const pcs=ch.intervals.map(x=>mod(x+ch.root));
     return {tick:c.tick,pcs,third:pcs[1]};
   }).filter(Boolean).sort((a,b)=>a.tick-b.tick);
   const scale=D.scalePCs(song.key,song.scale==='minor'?'Natural Minor':'Major');
   if(!chords.length)chords.push({tick:0,pcs:[scale[0],scale[2],scale[4]],third:scale[2]});
   const answerers=new Set(specs.filter(s=>s.role==='melody'||s.lead||s.leadOf).map(s=>s.id));
   const leadFills=song.tracks.filter(t=>t.styleTrack==='lead'||answerers.has(t.styleTrack)||t.mixLevel?.role==='melody').flatMap(t=>D.store.trackNotes(t)).sort((a,b)=>a.start-b.start);
   const mode=character({...opts,tempo}),cast=casting(opts,mode);
   const intro=sections[0]?.type==='intro'?sections[0]:null,entrance=song.gen.arrangement?.entrance;
   const hookPart=r.pick(profile[0]);
   const veil=['ballad','soul'].includes(genre);
   return {trio:opts.genre==='Bolero',language:leads[0]?.lyrics?.language||opts.lyricLanguage||'en',veil,autoVeil:veil&&(!opts.backingStyle||opts.backingStyle==='auto'),seed,genre,profile,bar,tempo,all,lines,chords,scale,leadFills,mode,cast,intro,entrance,hookPart,duet:leads.length===2,
     minBeat:Math.max(.55,tempo*.145/15),front:r.next()<.4,hookSize:r.pick([2,3,4,5]),
     vowels:mode==='vowels'||opts.lyricsId==='off'||!leads.some(t=>t.lyrics?.enabled),
     vowelsList:r.pick([['oh','ooh'],['ah','oh'],['ooh','ah'],['oh','ah','ooh']]),
     answerShape:r.pick([[3,1,-2],[0,4,3],[-2,0,2],[3,0,4]])};
 }
 // If the Part Director contains an explicit line, keep that writing (or
 // silence). The monophonic singer follows the top line of a written chord.
 function directed(slot,opts,secs,ctx){
   if(!opts.director?.parts?.[slot.t.styleTrack])return;
   const existing=D.store.trackNotes(slot.t).sort((a,b)=>a.start-b.start||b.pitch-a.pitch);
   for(const sec of secs){
     const cell=D.maestro.cellFor(opts.director,slot.t.styleTrack,sec);
     if(!D.maestro.cellActive(cell))continue;
     slot.events=slot.events.filter(x=>x.sec!==sec);
     if(cell.role==='rest'||cell.stylePlay==='rest')continue;
     const a=sec.start*ctx.bar,b=a+sec.length*ctx.bar;
     let prev=-Infinity;
     for(const n of existing){
       if(n.start<a||n.start>=b||n.start-prev<ctx.minBeat||n.dur<ctx.minBeat*.7)continue;
       prev=n.start;
       let pitch=n.pitch;
       const [lo,hi]=D.vozViva.singer(slot.id).range;
       while(pitch<lo)pitch+=12;
       while(pitch>hi)pitch-=12;
       slot.events.push({start:n.start,dur:Math.min(n.dur,b-n.start),pitch,vel:n.vel,tech:n.tech||{},sec,kind:'bed',unit:vowelUnit('oh')});
     }
   }
 }
 function write(song,ctx,slot,secs,count,r){
   const t=slot.t,item=D.vozViva.item(slot.id);
   t.instrument=item.name;t.engine=item.engine;t.type=item.type;t.source=item.source;
   t.pan=slot.pan;t.color=['#d784e8','#69c8e1','#cd99fa','#62d6b5'][slot.lane];
   t.params=D.deepCopy(item.params);
   t.params.vv.d26Fx=true;
   t.params.vv.delivery=['ballad','bossa'].includes(ctx.genre)?'velvet':ctx.genre==='metal'?'bright':'natural';
   if(ctx.veil){
     const vv=t.params.vv;
     const opening=ctx.intro&&['leadChoir','choirOnly','trio'].includes(ctx.entrance);
     const original=vv.delivery;
     vv.delivery='veil';
     if(opening)D.delivery.assign(t,ctx.intro.start*ctx.bar,(ctx.intro.start+ctx.intro.length)*ctx.bar,original);
   }
   t.sendRev=['ballad','soul','arena'].includes(ctx.genre)?.13:.07;t.sendDly=0;
   // No synthetic choir, phaser or doubled voice behind the real take.
   for(const fx of Object.values(t.fx||{}))if(fx&&typeof fx==='object')fx.on=false;
   t.clips=[];
   const alignment=[],sections={},blocks=[],events=slot.events.sort((a,b)=>a.start-b.start),used=new Set();
   for(const sec of secs){
     const list=events.filter(n=>n.sec===sec);
     if(!list.length)continue;
     const start=sec.start*ctx.bar,length=sec.length*ctx.bar;
     const p=D.makePattern('notes',names[list[0].kind]+' · '+sec.name,length,t.color);
     const words=[],rows=[],labels=[];
     const flush=()=>{if(words.length)rows.push(words.splice(0).join(' '))};
     for(const [i,n] of list.entries()){
       const next=list[i+1],dur=Math.min(n.dur,(next?.start??(start+length))-n.start);
       if(dur<ctx.minBeat*.66)continue;
       const u={...n.unit};
       if((u.extend||u.index)&&(!labels.length||labels.at(-1).word!==u.word))Object.assign(u,vowelUnit('oh'));
       const id=D.uid('n');
       p.notes.push({id,start:n.start-start,dur,pitch:n.pitch,vel:n.vel,tech:{...n.tech},voice:1});
       if(!u.index&&!u.extend)words.push(D.lyrics.writtenWord(u.word,u.text));   // 0.1.66 · keeps "I" and capitals
       if(u.lineEnd||words.length>=14)flush();
       labels.push(u);used.add(n.kind);
     }
     if(!p.notes.length)continue;
     flush();song.patterns.push(p);
     const clip=D.store.placePattern(t,p,start,length);
     labels.forEach((u,i)=>alignment.push({...u,at:clip.id+'|'+p.notes[i].id+'|0'}));
     if(rows.length){
       sections['bar'+(sec.start+1)]=rows;
       blocks.push('[Bar '+(sec.start+1)+' · '+sec.name+']\n'+rows.join('\n'));
     }
   }
   t.lyrics={version:1,language:ctx.language||'en',show:true,enabled:true,title:t.name,sections,text:blocks.join('\n\n'),alignment};
   t.backing={version:1,count,parts:[...used],lagMs:Math.round(5+slot.lane*3+r.next()*7)};
 }
 B.arrange=(song,opts,specs=[])=>{
   const tracks=song.tracks.filter(isBacking);
   const leads=song.tracks.filter(t=>['vox','vox2'].includes(t.styleTrack)&&D.d26.is(t)).sort((a,b)=>a.styleTrack.localeCompare(b.styleTrack));
   if(!leads.length||!song.vocals||opts.vocals!=='singer')return;
   if(D.soneo.enabled(opts)&&leads[0].lyrics?.enabled){
     const secs=D.maestro.sectionsOf(song),ctx=context(song,opts,secs,leads,specs);
     ctx.soneo=true;
     const r=random('sonero/'+ctx.seed);
     const cast=ensemble(tracks,leads,ctx,r);
     if(D.soneo.arrange(song,opts,leads[0],cast,ctx,secs,r,write))return;
   }
   if(!tracks.length)return;
   const secs=D.maestro.sectionsOf(song),ctx=context(song,opts,secs,leads,specs);
   ctx.theme=themeOf(ctx);
   const r=random('casting/'+ctx.seed),cast=ensemble(tracks,leads,ctx,r);
   // 0.1.65 · With a Lyric Sheet the choir sings only the lines the sheet gives it (lyric-sheet.js).
   const sheetHits=opts.lyricSheet&&D.lyricSheet?.backing?D.lyricSheet.backing(song,ctx,cast,secs,{vowelUnit}):null;
   const hits=sheetHits||[...entranceHits(ctx,cast),...arrange(ctx,cast)];
   for(const h of hits)voiceLine(ctx,h);
   const old=new Set(tracks.flatMap(t=>t.clips.map(c=>c.patternId)));
   for(const slot of cast){
     directed(slot,opts,secs,ctx);
     write(song,ctx,slot,secs,tracks.length,r);
   }
   const keep=new Set(song.tracks.flatMap(t=>t.clips.map(c=>c.patternId)));
   song.patterns=song.patterns.filter(p=>!old.has(p.id)||keep.has(p.id));
   song.gen.backing={version:1,family:ctx.genre,mode:ctx.mode,cast:ctx.cast,entries:hits.length,entrance:hits.find(h=>h.kind==='opening')?ctx.entrance:null};
 };
 // One short, fixed placement per singer. Timing never accumulates and the
 // saved master stays dry. Use the same insert during playback and export.
 B.connect=(c,t,input)=>{
   if(!t.backing)return input;
   const d=c.createDelay(.05),hp=c.createBiquadFilter(),air=c.createBiquadFilter();
   d.delayTime.value=clamp(+t.backing.lagMs||0,0,30)/1000;
   hp.type='highpass';hp.frequency.value=104;hp.Q.value=-3;
   air.type='highshelf';air.frequency.value=6200;air.gain.value=-2.7;
   input.connect(d);d.connect(hp);hp.connect(air);return air;
 };
 // The mix table was measured on the old synth patch. Balance the choir as
 // a group. Keep the fader and user automation independent of this trim.
 B.level=(song,t,measured)=>{
   const id=voice(t),lead=voice(song.tracks.find(x=>x.styleTrack==='vox')||{});
   const strong=song.gen?.duet||lead==='diva01j';
   const base=measured?-4:strong?-2:-5.5;
   const count=clamp(t.backing.count||1,1,4);
   const offset=measured?0:id==='diva01j'?-4.4:id==='power01c'?.5:0;
   return Math.round((base+offset-10*Math.log10(count)+.9)*10)/10;
 };
 // The group temporarily owns the foreground in an a cappella opening.
 // Ease it behind the lead as the verse starts, using the mixer's existing
 // section automation. Manual faders, pan, mute and sends remain independent.
 B.levels=(song,t)=>{
   const a=song.gen?.backing;if(!a)return null;
   const db=t.mixLevel.roleDb,sections=song.sections||[],points={};
   const hooks=sections.filter(x=>/chorus|refrain/i.test(x.name)&&!/pre/i.test(x.name));
   const lift=a.mode==='gospel'?1.85:a.mode==='groove'?.95:a.mode==='close'?.8:0;
   const lead=voice(song.tracks.find(x=>x.styleTrack==='vox')||{});
   const hasLift=lead==='diva01j'||song.gen?.duet;
   for(const [i,sec] of sections.entries()){
     let v=0;
     if(i===0&&a.entrance==='choirOnly')v=hasLift?6.1:9.2;
     else if(i===0&&a.entrance==='choirBand')v=hasLift?4.1:6.8;
     else if(i===0&&a.entrance)v=1.8;
     else if(hooks.includes(sec))v=lift*(hooks.at(-1)===sec?1:.40);
     else if(a.mode==='gospel'&&/verse/i.test(sec.name))v=-.8;
     else if(a.mode==='groove'&&a.family==='blues')v=.75;
     if(v)points[sec.id]=Math.round((db+v)*100)/100;
   }
   return Object.keys(points).length?points:null;
 };
 B.info=t=>t.backing?[D.el('div',{class:'st-note'},'Backing vocal · '+(t.backing.parts.map(k=>names[k]).join(' / ')||'Rest')+'. Edit this singer independently in Score and Lyrics.')]:[];
})(window.SDAW);
