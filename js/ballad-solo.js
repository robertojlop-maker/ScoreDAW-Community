/* Brief wordless replies in a generated ballad. One attack per vowel, not one per pitch. */
(function(D){
 'use strict';
 const options=[['auto','Auto · vary solo or skip it'],['none','No solo · return to the song'],['violin','Violin'],['flute','Flute'],['piano','Piano'],['band','Keep the band arrangement'],['sax','Saxophone'],['guitar','Electric guitar'],['voice','Vocal melismas with pauses']];
 const isBallad=o=>['Ballad','Romantic Soul Ballad'].includes(o.genre);
 function picker(parent,o,row,render){
   if(!isBallad(o))return;
   parent.append(row('Solo section',D.el('select',{'aria-label':'Ballad solo','data-order':'keep',onchange:e=>{o.balladSolo=e.target.value;render()}},
    options.map(([value,label])=>D.el('option',{value,selected:value===(o.balladSolo||'auto')},label))),
    'Instrumental solos develop the song melody. Auto can alternate vocal runs with instrumental replies. Manual directions and reference artists take priority.'));
   if(o.balladSolo==='voice')parent.append(row('Vocal pauses',D.el('select',{'aria-label':'Solo phrasing','data-order':'keep',onchange:e=>o.balladTurn=e.target.value},
    [['auto','Vary the length & breaths'],['short','One short reply'],['long','One long run'],['pair','Two separated runs'],['trio','Three with breaths']].map(([value,label])=>D.el('option',{value,selected:value===(o.balladTurn||'auto')},label)))));

 }
 // A separate musical seed keeps key, melody and orchestration independent.
 const openings={...D.balladDynamics.openings,ivory:'Piano · song theme',duet:'Violin & piano',afterdark:'Tenor sax & Rhodes',orchard:'Cello & piano',
   mist:'Flute & strings',velour:'Rhodes · lyrical prelude',bow:'Violin · strings enter slowly',nylon:'Nylon guitar · chord melody',lace:'Piano & soft strings'};
 function entry(o,vox,choir){
   if(o.entrance&&o.entrance!=='auto')return o.entrance;
   const texture=D.balladDynamics.pick(o);
   if(texture)return texture;
   const ideas=[...Object.keys(openings).filter(k=>!D.balladDynamics.is(k)),...(vox?['voice',...(choir.length>=2?['trio']:[])]:[])];
   return ideas[D.phrasing.hash(o.seed,202)%ideas.length];
 }
 function form(o,secs,hasVocal){
   if(!isBallad(o)||o.ref||o.director?.enabled||D.songgen.planActive({solo:o.leadPlan?.solo}))
     return hasVocal?D.songgen.vocalForm(secs):secs;
   const mode=o.balladSolo||'auto',h=D.phrasing.hash(o.seed,330);
   if(mode==='none'||mode==='auto'&&h%10<3)return secs.filter(s=>s.type!=='solo');
   let seq=secs.slice();
   if(!seq.some(s=>s.type==='solo')){
     const at=seq.findLastIndex(s=>s.type==='chorus');
     if(at<1||mode==='auto'&&h%10===3)return seq;
     seq.splice(at,0,{type:'solo',name:'Solo',length:8});
   }
   return seq.map(s=>s.type==='solo'&&!s.coda?{...s,length:[4,8,8,8,12][(h>>>7)%5]}:s);
 }
 function player(song,specs,inst,role,o,start=-1,end=-1){
   const existing=song.tracks.find(t=>t.instrument===inst&&t.styleTrack!=='vox'&&(start<0||!t.clips.some(c=>c.start<end&&c.start+c.len>start)));
   if(existing)return existing;
   const id='ballad-'+inst.toLowerCase().replaceAll(' ','-')+(start>=0?'-solo-'+start:'');
   const spec={id,name:inst,role,inst,vol:.54,pan:.03,fx:'Ballad Hall',guitarEngine:o.guitarEngine||'rig'};
   const t=D.songgen.makeTrackFor(spec,inst);specs.push(spec);song.tracks.push(t);return t;
 }
 function openSong(song,o,secs,specs){
   const sec=secs[0],kind=song.gen.arrangement?.entrance;
   if(!isBallad(o)||!Object.hasOwn(openings,kind)||sec?.type!=='intro'||D.barTicks(song)!==16)return;
   const s=D.store,stop=sec.length*16,h=D.phrasing.hash(o.seed,730);
   const removed=new Set();
   for(const t of song.tracks){
     for(const c of t.clips)if(c.start<stop)removed.add(c.patternId);
     s.carve(t,0,stop);
   }
   const keep=new Set(song.tracks.flatMap(t=>t.clips.map(c=>c.patternId)));
   song.patterns=song.patterns.filter(p=>!removed.has(p.id)||keep.has(p.id));
   if(D.balladDynamics.is(kind))return D.balladDynamics.open(song,o,secs,specs,player,kind);
   const names={ivory:['Grand Piano'],duet:['Solo Violin','Grand Piano'],afterdark:['Tenor Sax','Electric Piano - Rhodes'],
    orchard:['Cello Section','Grand Piano'],mist:['Flute','String Ensemble'],velour:['Electric Piano - Rhodes'],
    bow:['Solo Violin','String Ensemble'],nylon:['Classical Guitar - Nylon'],lace:['Grand Piano','String Ensemble']}[kind];
   names.forEach((inst,i)=>{
     const keys=inst.includes('Piano'),pad=inst==='String Ensemble',low=inst==='Cello Section';
     const t=player(song,specs,inst,i||keys?'harmony':'melody',o);
     const p=D.makePattern('notes','Intro · '+inst,stop,t.color);
     const delay=i&&kind==='bow'?1:!i&&kind==='duet'&&(h&1)?1:0;
     const voice=song.tracks.find(x=>x.styleTrack==='vox'),lead=song.tracks.find(x=>x.styleTrack==='lead');
     const start=delay*16;
     if(!i&&sec.length>delay){
       const sub={...sec,start:delay,length:sec.length-delay};
       const theme=D.phrasing.instrumentTheme(song,o,secs,sub,voice,lead,t,D.phrasing.family(t),h);
       p.notes=theme.notes.map(n=>({...n,start:n.start+start}));
     }
     if(!keys&&!pad){
       // Let the bow or breath continue through adjacent repetitions.
       const legato=[];
       for(const n of p.notes){
         const prev=legato.at(-1);
         if(prev&&prev.voice===n.voice&&prev.pitch===n.pitch&&prev.start+prev.dur===n.start&&prev.dur+n.dur<=14&&inst!=='Classical Guitar - Nylon'){prev.dur+=n.dur;continue}
         const level=inst==='Solo Violin'?.49:inst==='Tenor Sax'?.7:low?.76:.88;
         n.vel=Math.round(n.vel*level*(legato.length?1:.83));
         legato.push(n);
       }
       p.notes=legato;
     }
     if(keys||pad){
       let prev=[45,54,59];
       for(let b=delay;b<sec.length;b++){
         const a=b*16,changes=[a,...song.chords.filter(c=>c.tick>a&&c.tick<a+16).map(c=>c.tick),a+16];
         for(let j=0;j<changes.length-1;j++){
           const start=changes[j],dur=changes[j+1]-start;
           const chord=D.parseChord(song.chords.findLast(c=>c.tick<=start)?.name||song.key);
           const tones=(chord?.intervals||[0,4,7]).slice(0,3).map(n=>((chord?.root||0)+n+12)%12);
           const voices=tones.map((pc,k)=>{
             const aim=prev[k],pool=[36,48,60,72].map(n=>n+pc).filter(n=>n>=(pad?47:38)&&n<=(pad?75:61));
             return pool.reduce((v,x)=>Math.abs(x-aim)<Math.abs(v-aim)?x:v);
           });
           prev=voices;
           for(const [k,pitch] of voices.entries()){
             const offset=keys&&k&&dur>6?((h>>>3)%3===1?2:0):0;
             p.notes.push({id:D.uid('n'),start:start+offset,dur:Math.max(.25,dur-offset-(pad?0:1)),pitch,vel:pad?41+b*2:(i?62:48)+(2-k)*4,voice:0,tech:{}});
           }
         }
       }
     }
     p.notes.sort((a,b)=>a.start-b.start);
     if(t.type==='guitar')D.fixStrings(p.notes,'guitar');
     song.patterns.push(p);s.placePattern(t,p,0,stop);
   });
   song.gen.balladOpening=names;
 }
 function arrange(song,o,secs,voice,specs){
   if(!isBallad(o)||o.ref||o.director?.enabled)return;
   openSong(song,o,secs,specs);
   if(o.balladSolo==='band'||o.balladSolo==='none'||(o.leadPlan?.solo&&o.leadPlan.solo!=='auto'))return;
   const B=D.barTicks(song),s=D.store,seed=Math.abs(Number(o.seed)||1),lead=song.tracks.find(t=>t.styleTrack==='lead');
   if(B!==16)return;
   const mode=o.balladSolo||'auto';
   const cast=voice?.params?.vv?.voice;
   const canSing=voice?.lyrics?.enabled&&['soul01','diva01j','power01c'].includes(cast);
   function overlaps(t,a,z){return t&&s.trackNotes(t).some(n=>n.start<z&&n.start+n.dur>a)}
   const other=song.tracks.filter(t=>t!==lead&&specs.some(sp=>sp.id===t.styleTrack&&['melody','horns','counter','horn2'].includes(sp.role)));

   for(const [i,sec] of secs.filter(q=>q.type==='solo'&&!q.coda&&q.length>=4).entries()){
     const a=sec.start*B,z=a+sec.length*B,h=(Math.imul(seed,2654435761)+i*131071)>>>0;
     if(overlaps(voice,a,z)||other.some(t=>overlaps(t,a,z)))continue;
     const active=overlaps(lead,a,z);
     const favorVoice=canSing&&(mode==='voice'||mode==='auto'&&(h>>>4)%4===1);
     const forceInstrument=['guitar','sax','violin','flute','piano'].includes(mode);
     if(!lead&&!favorVoice&&!forceInstrument&&o.tracks?.lead?.on===false)continue;
     const unlead=()=>{
       if(!lead)return;
       const removed=new Set(lead.clips.filter(c=>c.start<z&&c.start+c.len>a).map(c=>c.patternId));
       if(!removed.size)return;
       // Trim only the solo. A linked clip may continue on the far side of the break.
       s.carve(lead,a,z-a);
       const used=new Set(song.tracks.flatMap(t=>t.clips.map(c=>c.patternId)));
       song.patterns=song.patterns.filter(p=>!removed.has(p.id)||used.has(p.id));
     };
     const record={bar:sec.start+1};
     let calls=[];
     if(favorVoice){
       calls=D.phrasing.writeTurns(song,voice,sec,{seed:h,turn:o.balladTurn});
       record.kind='voice';record.calls=calls.length;
       if(mode==='voice'||!lead){
         unlead();
         (song.gen.balladSolos??=[]).push(record);
         continue;
       }
     }
     const family=lead?.type==='guitar'?'guitar':/sax/i.test(lead?.instrument)?'sax':
       /violin/i.test(lead?.instrument)?'violin':/piano|rhodes/i.test(lead?.instrument)?'piano':
       /flute/i.test(lead?.instrument)?'flute':null;
     const palette=['guitar','sax','violin','piano','flute'];
     const keep=family&&(favorVoice||mode==='auto'&&active&&(h>>>9)%3===1);
     let kind=forceInstrument?mode:keep?family:palette[D.phrasing.hash(h,17)%palette.length];
     if(mode==='auto'&&!favorVoice&&!keep&&song.gen.balladSolos?.at(-1)?.kind===kind)
       kind=palette[(palette.indexOf(kind)+1+(h%4))%5];
     const inst={guitar:'Electric Guitar - Clean',sax:'Tenor Sax',violin:'Solo Violin',piano:'Grand Piano',flute:'Flute'}[kind];
     const reuse=family===kind&&(!forceInstrument||lead.instrument===inst||
       kind==='guitar'&&/electric/i.test(lead.instrument));
     const t=reuse?lead:player(song,specs,inst,'melody',o,a,z);
     const part=D.phrasing.instrumentTheme(song,o,secs,sec,voice,lead,t,kind,h,i,calls);
     unlead();
     if(part.notes.length){
       const p=D.makePattern('notes',(favorVoice?'Answer':'Solo')+' · '+t.instrument,z-a,t.color);
       p.notes=part.notes;
       song.patterns.push(p);s.placePattern(t,p,a,p.length);
       record.track=t.id;record.themeBar=part.themeBar;record.themeSource=part.themeSource;
       if(favorVoice)record.answer=kind;else record.kind=kind;
     }
     (song.gen.balladSolos??=[]).push(record);
   }
 }
 // Automatic ballad endings. Leave the artist arrangement and manual assignments alone.
 function ending(o,guitar){
   const k=D.phrasing.hash(o.seed,907)%100;
   if(k<5)return 'sing';
   if(k<44)return 'reply';
   if(k<62)return 'fade';
   if(k<73&&guitar&&!D.songgen.planActive(o.leadPlan))return 'solo';
   return 'music';
 }
 function closeSong(song,o,specs,vox,mode){
   if(!isBallad(o)||!vox||D.barTicks(song)!==16||o.ref||o.director?.enabled||
      !['music','solo','fade','reply'].includes(mode))return;
   const s=D.store,role=t=>specs.find(p=>p.id===t.styleTrack)?.role;
   const band=song.tracks.filter(t=>t!==vox&&!['choir','vocal','drums'].includes(role(t))&&t.type!=='drums'&&t.clips.length);
   const voices=song.tracks.filter(t=>t===vox||role(t)==='choir');
   const words=voices.flatMap(t=>s.trackNotes(t)).filter(n=>n.dur>0);
   if(!words.length||!band.length)return;
   const B=16,start=song.bars*B,release=Math.max(...words.map(n=>n.start+n.dur));
   const notes=band.flatMap(t=>s.trackNotes(t));
   if(!notes.length)return;
   const after=notes.some(n=>!n.tie&&n.start>=release);
   const last=Math.max(...notes.map(n=>n.start+n.dur));
   const tag=song.gen.balladClose={mode,release,addedBars:0};
   if(mode!=='reply'&&after&&last>=release+B&&last>=start-B*.5)return;
   if(mode==='fade'||release>start)return;
   // Reply to the last line after its release, using the actual final key (including modulations).
   const chord=song.chords.findLast(c=>c.tick<start);
   const home=D.parseChord(chord?.name);
   if(!home||home.intervals.length<3)return;
   const keys=band.find(t=>/piano|rhodes/i.test(t.instrument));
   const strings=band.find(t=>/string ensemble|strings|pad/i.test(t.instrument));
   const bass=band.find(t=>role(t)==='bass');
   const h=D.phrasing.hash(o.seed,1802);
   const lead=band.find(t=>t.styleTrack==='lead')||band.find(t=>role(t)==='melody'&&t!==keys&&t!==strings);
   const main=keys||strings||lead||band.find(t=>t!==bass)||bass;
   const solo=lead&&lead!==main&&h%3===0?lead:main;
   const minor=home.intervals.includes(3),name=(d,suffix='')=>D.NOTE_NAMES[(home.root+d)%12]+suffix;
   const tonic=chord.name,iv=name(5,minor?'m':''),dominant=name(7,'7');
   const changes=[
    [iv,tonic],[minor?iv:name(5,'m'),tonic],[dominant,tonic],
    [iv,dominant,tonic],[iv,minor?dominant:name(5,'m'),tonic],
    [name(minor?8:9,minor?'':'m'),iv,dominant,tonic]
   ][(h>>>5)%6];
   const bars=changes.length,span=bars*B;
   const chorus=song.sections.findLast(x=>/chorus/i.test(x.name)&&!/pre/i.test(x.name));
   const theme=s.trackNotes(vox).filter(n=>!chorus||n.start>=chorus.start*B&&n.start<(chorus.start+chorus.length)*B).slice(0,5);
   const nearest=(pc,target)=>pc+12*Math.round((target-pc)/12);
   const newParts=new Map();
   function write(t,at,len,pitch,vel){
     if(!t)return;
     if(!newParts.has(t))newParts.set(t,D.makePattern('notes','Coda · '+t.name,span,t.color));
     const p=newParts.get(t);
     if(p.notes.some(n=>n.pitch===pitch&&n.start<at+len&&n.start+n.dur>at))return;
     p.notes.push({id:D.uid('n'),start:at,dur:len,pitch,vel,voice:0,tech:{}});
   }
   let prev=68;
   const answer=[[0,6,10],[2,8],[0,4,7,12],[3,9,11]][(h>>>9)%4];
   for(const [i,sym] of changes.entries()){
     const at=i*B,end=i===bars-1,c=D.parseChord(sym);
     song.chords.push({tick:start+at,name:sym});
     const [root,third,fifth]=c.intervals.slice(0,3).map(v=>(v+c.root)%12);
     const level=58-i*4;
     if(main!==bass){
       if(bass)write(bass,at,end?9:11,nearest(root,36),level-10);
       if(main===keys||main===strings){
         const chordPitches=[nearest(root,bass?52:45),nearest(fifth,54),nearest(third,58)];
         chordPitches.forEach((pitch,k)=>{
           const delay=main===keys&&k&&h%2?k:0;
           write(main,at+delay,(end?14+k:15)-delay,pitch,level+(k?0:-4));
         });
       }
       if(strings&&strings!==main&&strings!==solo&&h%2){
         write(strings,at,16,nearest(third,60),level-16);
         write(strings,at,16,nearest(fifth,65),level-18);
       }
     }
     if(end||solo===bass){
       write(solo,at,end?16:14,nearest(root,solo===bass?39:68),level+5);
       continue;
     }
     const rhythm=i===0?answer:[0,7];
     for(const [j,step] of rhythm.entries()){
       const rise=theme.length>1?Math.sign(theme[(j+1)%theme.length].pitch-theme[j%theme.length].pitch):j?-1:1;
       const target=Math.max(64,Math.min(76,prev+rise*3));
       const options=[root,third,fifth].map(pc=>nearest(pc,target)).filter(p=>!j||p!==prev);
       prev=options.sort((a,b)=>Math.abs(a-target)-Math.abs(b-target))[0];
       write(solo,at+step,(rhythm[j+1]??15)-step,prev,level+11-j*3);
     }
   }
   song.bars+=bars;
   song.sections.push({id:D.uid('s'),name:'Coda',start:start/B,length:bars,color:song.sections.at(-1).color});
   for(const [t,p] of newParts){
     p.notes.sort((a,b)=>a.start-b.start||a.pitch-b.pitch);
     if(['guitar','bass'].includes(t.type))D.fixStrings(p.notes,t.type);
     song.patterns.push(p);s.placePattern(t,p,start,span);
   }
   Object.assign(tag,{addedBars:bars,answer:solo.name});
 }
 D.balladSolo={arrange,ending,closeSong,picker,form,entry,openings,isBallad};
})(window.SDAW);
