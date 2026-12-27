// Arrange a finished topline, retaining its word boundaries, ornaments and ending.
(function(D){
 'use strict';
 const B=D.balladDuet={};
 B.supports=g=>g==='Ballad'||g==='Romantic Soul Ballad';
 const available=id=>D.d26.hasSinger(id);
 const choose=(ids,seed)=>{const ok=ids.filter(available);return (ok.length?ok:ids)[Math.abs(seed||0)%(ok.length||ids.length)]};
 B.female=o=>choose(['power01c','diva01j'],o.seed);
 B.partner=(id,requested,language='en')=>{
   if(D.latin?.can(requested,language)!==false&&requested!==id&&D.CONFIG_VV.voices.some(v=>v.id===requested))return requested;
    return D.vozViva.singer(id).mode==='female'?(language==='es-419'?'latino06':choose(['soul01','p03b','arena04f','m26','blues02c'],0)):choose(['power01c','diva01j'],0);
 };
 B.picker=(o,row,render)=>{
   const el=D.el,duet=B.supports(o.genre)&&o.vocals==='singer'&&o.balladDuet;
   const choices=[['instrumental','Instrumental (the lead plays the melody)'],['singer','With singer (+ backing vocals)']];
   if(B.supports(o.genre))choices.push(['duet','Duet · two solo singers']);
   return row('Song',el('select',{'aria-label':'Vocal arrangement','data-order':'keep',onchange:e=>{
     const val=e.target.value;
     o.balladDuet=val==='duet';o.vocals=o.balladDuet?'singer':val;
     if(o.balladDuet){
       // 0.1.62: a duet starts with Soul Singer (B01) leading and Power Singer (W01) as the second voice
       const P=D.songgen?.BALLAD_DEFAULTS;
       if(P){o.realisticSinger=P.lead;o.duetSinger=P.second;}
       else{o.realisticSinger='auto';o.duetSinger=B.partner(B.female(o));}
       delete o.autoSinger;
     }
     render();
   }},choices.map(([value,label])=>el('option',{value,selected:(duet?'duet':o.vocals)===value?true:null},label))));
 };
 B.partnerPicker=(parent,o,id,row,render)=>{
   const el=D.el,V=D.vozViva,second=o.duetSinger=B.partner(id,o.duetSinger,o.lyricLanguage);
   const pick=V.singerSelect(second,v=>{o.duetSinger=v;render()},'Duet partner',null,o.lyricLanguage);
   for(const opt of pick.options)if(opt.value===id)opt.disabled=true;
   parent.append(row('Second voice',pick),V.guide(second),
     el('div',{class:'st-note'},'Each singer has an editable track. They take turns leading, harmonizing and answering with vowel runs. Each voice renders separately.'));
 };
 function phrases(notes,secs,bar){
   const lines=[];
   let group;
   for(const n of notes){
     const sec=secs.findLast(s=>s.start*bar<=n.start)||secs[0],last=group?.notes.at(-1);
     const boundary=last&&!n.lyricExtend&&!n.lyricIndex&&
       (last.lyricLineEnd||last.start+last.dur+bar*.4<=n.start||n.start-group.notes[0].start>=bar*3);
     if(!group||group.sec!==sec||boundary){
       group={sec,notes:[]};lines.push(group);
     }
     group.notes.push(n);
   }
   return lines;
 }
 // Optimize a whole line, including chord changes inside a held syllable.
 // Keep both voices consonant, prefer chord tones and economical motion.
 function harmonize(song,line,range,above,turn){
   const scale=D.scalePCs(song.key,song.scale==='minor'?'Natural Minor':'Major');
   let prior=[];
   const segments=[];
   for(const e of line){
     const {note:n,unit}=e,end=n.start+n.dur;
     const cuts=[n.start,...song.chords.map(c=>c.tick).filter(t=>t>n.start+.25&&t<end-.25),end];
     for(let k=0;k<cuts.length-1;k++){
       const start=cuts[k],dur=cuts[k+1]-start;
       const label=unit?{...unit,lineEnd:k===cuts.length-2&&unit.lineEnd,...(k?{extend:true,text:''}:{})}:null;
       segments.push({...e,note:{...n,start,dur},unit:label});
       const ch=D.parseChord(song.chords.findLast(c=>c.tick<=start+.001)?.name||song.key);
       const tones=(ch?.intervals||[]).map(i=>(i+ch.root)%12);
       const pcs=tones.length?tones:scale;
       const target=n.pitch+(above?1:-1)*(e.interval||5);
       const choices=[];
       for(let p=range[0];p<=range[1];p++){
         const gap=Math.abs(p-n.pitch),ic=gap%12,stable=pcs.includes(p%12);
         if(gap<3||![0,3,4,5,7,8,9].includes(ic))continue;
         if(!stable&&(!scale.includes(p%12)||pcs.some(pc=>[1,11].includes((12+p-pc)%12))))continue;
         const cost=([3,4,8,9].includes(ic)?0:ic===0?4:2.8)
           +(stable?0:dur>=3||start%4===0?9:3)+((p>n.pitch)===above?0:10)
           +Math.abs(p-target)*(turn ? .8 : .46);
         let best=Infinity,prev=null;
         for(const last of prior){
           const jump=Math.abs(p-last.pitch);
           const parallel=jump&&[0,7].includes(ic)&&last.ic===ic&&p-last.pitch===n.pitch-last.lead;
           const path=last.score+.26*jump+Math.max(0,jump-4)*1.35+(parallel?7:0)+(turn&&!jump?6:0);
           if(path<best){best=path;prev=last}
         }
         choices.push({pitch:p,ic,lead:n.pitch,score:cost+(prev?best:0),prev});
       }
       // A nonstandard chord may not yield a suitable chord or scale tone.
       if(!choices.length){
         const p=soloPitch(n.pitch,above?12:-12,range);
         const prev=prior.sort((a,b)=>a.score-b.score)[0];
         choices.push({pitch:p,ic:0,lead:n.pitch,score:prev?.score||0,prev});
       }
       prior=choices;
     }
   }
   let best=prior.sort((a,b)=>a.score-b.score)[0];
   for(let k=segments.length-1;k>=0;k--){segments[k].note.pitch=best.pitch;best=best.prev}
   return segments;
 }
 function soloPitch(pitch,down,range){
   let p=pitch+down;
   while(p<range[0])p+=12;
   while(p>range[1])p-=12;
   return p;
 }
 // 0.1.65 · sheet (optional): role of the line at a tick from the Lyric Sheet ('first' | 'second' | 'both').
 // With a sheet any sung style can have a second singer, and only the lines the sheet gives it.
 B.arrange=(song,o,secs,lead,sheet)=>{
   if(!lead||o.vocals!=='singer'||(!sheet&&(!o.balladDuet||!B.supports(o.genre))))return;
   const s=D.store,V=D.vozViva,bar=D.barTicks(song),notes=s.trackNotes(lead);
   if(!notes.length)return;
   const first=V.singer(lead.params.vv.voice),other=V.singer(B.partner(first.id,o.duetSinger,o.lyricLanguage));
   const partner=D.makeTrack(V.item(other.id),'Duet Vocal');
   Object.assign(partner,{styleTrack:'vox2',color:'#46ced5',vol:lead.vol,pan:.085,sendRev:lead.sendRev,sendDly:lead.sendDly});
   D.rockVoices?.pin(song,partner);
   const range=other.range,above=other.mode==='female'&&first.mode==='male';
   const labels=new Map((lead.lyrics?.alignment||[]).map(a=>[a.at,a]));
   const parts=[[],[]],lines=phrases(notes,secs,bar),seed=Math.abs(o.seed||1);
   const old=new Set(lead.clips.map(c=>c.patternId));
   let trade=0,chorus=0,runs=0,shared=0,exchanges=0;
   const roles=[];
   const long=lines.filter(l=>l.notes.length>=4&&l.notes.at(-1).start-l.notes[0].start>=5);
   const runLine=long.find(l=>l.sec.type==='chorus'&&lines.indexOf(l)>=3)||long.find(l=>lines.indexOf(l)>=3);
   for(const [i,line] of lines.entries()){
     const {notes:seq,sec}=line;
     const refrain=sec.type==='chorus',solo=sec.type==='solo';
     let role=solo?'first':refrain?(chorus++%4===2?'second':'both'):
        ['first','second',seed%2?'second':'first','both'][trade++%4];
     if(i===0)role='first';
     else if(i===1)role='second';
     else if(i===2)role='both';
     else if(line===runLine||(!solo&&long.includes(line)&&i%7===seed%7&&runs<1+(seed%3)))role='run';
     else if(i===lines.length-1&&!solo)role='both';
     if(sheet)role=sheet(seq[0].start)||'first';
     const lo=Math.min(...seq.map(n=>n.pitch)),hi=Math.max(...seq.map(n=>n.pitch));
     const offset=[-12,0,12].sort((a,b)=>{
       const cost=x=>8*(Math.max(0,range[0]-lo-x)+Math.max(0,hi+x-range[1]))+Math.abs((lo+hi)/2+x-(range[0]+range[1])/2);
       return cost(a)-cost(b);
     })[0];
     // A singer keeps their track, even when the tune changes hands.
     const swap=!sheet&&((role==='both'&&refrain&&shared>0&&i!==lines.length-1&&(exchanges===0||(chorus+seed)%3===0))
       ||(role==='run'&&runs%2===1));
     if(swap&&role==='both')exchanges++;
     const main=swap||role==='second'?1:0,answer=1-main;
     const bounds=swap?first.range:range;
     const higher=swap?!above:above;
     const melody=n=>main?soloPitch(n.pitch,offset,range):soloPitch(n.pitch,0,first.range);
     roles.push({start:seq[0].start,melody:main+1,response:role==='both'?'harmony':role==='run'?'melisma':'solo'});
     const harmony=[];
     for(const n of seq){
       const unit=labels.get(D.lyrics.key(n));
       const note={...n._ref,start:n.start,dur:n.dur,pitch:melody(n)};
       parts[main].push({note,unit,sec});
       if(role==='both')harmony.push({note:{...note,vel:Math.max(32,Math.round(n.vel*.85))},unit,sec});
     }
     if(role==='both'){parts[answer].push(...harmonize(song,harmony,bounds,higher,false));shared++}
     if(role==='run'){
       // An answer has a single vowel, a changing contour and room to breathe.
       // Anchor the vowel to the last few lead notes. Only subdivide long
       // tones, so quick syllables never produce another stream of attacks.
       const phrase=seq.slice(-Math.min(seq.length,3+(seed+runs)%3));
       const offsets=(seed+runs)%2?[9,7,4,7]:[4,7,9,7,4];
       const word='oh',run=[];
       for(const n of phrase){
         const count=n.dur>=6?3:n.dur>=3?2:1;
         for(let j=0;j<count;j++){
           const start=n.start+n.dur*j/count;
           const unit={word,key:D.ENGLISH_WORDS?.oh?.units?.[0]||word,index:0,text:run.length?'':'Oh',extend:!!run.length,syllabic:'single'};
           run.push({sec,unit,interval:offsets[run.length%offsets.length],note:{pitch:melody(n),start,dur:n.dur/count,vel:72+Math.round(9*Math.sin(run.length)),voice:0,tech:{vocalEnergy:.5}}});
         }
       }
       run.at(-1).unit.lineEnd=true;
       parts[answer].push(...harmonize(song,run,bounds,higher,true));
       runs++;
     }
   }
   if(!parts[1].length)return;
   const doc=lead.lyrics;
   song.tracks.splice(song.tracks.indexOf(lead)+1,0,partner);
   for(const [i,t] of [lead,partner].entries()){
     const alignment=[],sections={},blocks=[];
     t.clips=[];if(o.lyricLanguage==='es-419')t.lyricLanguage=o.lyricLanguage;
     for(const sec of secs){
       const events=parts[i].filter(x=>x.sec===sec);
       if(!events.length)continue;
       // Keep the lyric editor scoped to what THIS singer actually sings.
       const words=[],rows=[];
       for(const {unit:u} of events){
         if(!u||u.extend)continue;
         if(!u.index&&u.word)words.push(D.lyrics.writtenWord(u.word,u.text));   // 0.1.66 · keeps "I" and capitals
         if(u.lineEnd&&words.length)rows.push(words.splice(0).join(' '));
       }
       if(words.length)rows.push(words.join(' '));
       if(rows.length){
         sections['bar'+(sec.start+1)]=rows;
         blocks.push('[Bar '+(sec.start+1)+' · '+sec.name+']\n'+rows.join('\n'));
       }
       const start=sec.start*bar,length=sec.length*bar;
       const p=D.makePattern('notes',(i?'Duet':'Vocal')+' · '+sec.name,length,t.color);
       song.patterns.push(p);
       const clip=s.placePattern(t,p,start,length);
       events.forEach(({note,unit},k)=>{
         const id=D.uid('n'),dur=Math.min(note.dur,(events[k+1]?.note.start??(start+length))-note.start);
         if(dur<=0)return;
         p.notes.push({...D.deepCopy(note),id,start:note.start-start,dur});
         if(unit)alignment.push({...unit,at:clip.id+'|'+id+'|0'});
       });
     }
     if(doc)t.lyrics={...D.deepCopy(doc),libraryId:null,sections,text:blocks.join('\n\n'),alignment};
   }
   const used=new Set(song.tracks.flatMap(t=>t.clips.map(c=>c.patternId)));
   song.patterns=song.patterns.filter(p=>!old.has(p.id)||used.has(p.id));
   song.gen.duet={lead:first.id,partner:other.id,shared,runs,exchanges,roles};
 };
})(window.SDAW);
