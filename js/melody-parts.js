/* Instrumental sections have their own jobs. Pick the player from the style,
   never by instrument alone (a rhythm guitar or a string pad stays in the band). */
(function(D){
 'use strict';
 const P=D.phrasing, B=16;
 const inside=(a,z)=>n=>n.start<z&&n.start+n.dur>a;
 const silentOpenings=new Set(['voice','trio','leadChoir','choirOnly','choirBand']);
 const protectedStyle=(song,o,st)=>D.barTicks(song)!==B||o.director?.enabled||o.ref||
   st?.classical||st?.jsTheme||song.gen?.jazz||song.gen?.bluesBand||o.genre==='Blues';
 function write(env,t,sec,notes,label){
   const base=sec.start*B;
   D.maestro.writeSection(env,t,sec,notes.map(n=>({...n,start:base+n.start})),label);
 }
 function part(env,t,spec,sec,voices,reroll){
   const {song,opts:o,sections:secs}=env;
   if(!sec.length||sec.coda||t.play==='answers'||!song.gen)return;
   const solo=sec.type==='solo',intro=sec.type==='intro',bolero=o.genre==='Bolero';
   const interlude=/interlude/i.test(sec.name);
   const request=spec.lead&&o.leadPlan?.[sec.type==='part'?'verse':sec.type]||'auto';
   if(!['auto','melody','solo','fills'].includes(request))return;
   const level=spec.in?.[sec.type]??spec.in?.part??1;
   if(!level&&request==='auto')return;
   let a=sec.start*B;
   const z=a+sec.length*B,voice=song.tracks.find(x=>x.styleTrack==='vox');
   const sung=voices.filter(inside(a,z));
   if(spec.role==='horns'){
     if(!(intro||solo)||sung.length)return;
     // Horn hooks can carry the tune while the normal soloist rests.
     // Never put a second competing theme on top of a real lead.
     if(env.leads.some(x=>D.store.trackNotes(x).some(inside(a,z))))return;
   }
   const notes=D.store.trackNotes(t).filter(inside(a,z));
   if(sung.length){
     if(t.type!=='guitar'||!['auto','fills'].includes(request)||!(sec.type==='verse'||bolero&&(interlude||sec.type==='chorus')))return;
     // An existing composed riff, polyphonic texture or counterpoint is intentional.
     if(notes.length>sec.length*1.5||notes.some((n,i)=>i&&notes[i-1].start===n.start))return;
     const echo=P.replies(song,o,secs,sec,t,sung);
     if(echo.length||notes.length&&notes.every(n=>sung.some(inside(n.start,n.start+n.dur))))
       write(env,t,sec,echo,'Reply ·');
     return;
   }
   if(request==='fills'||!(solo||intro||bolero&&(interlude||['verse','chorus'].includes(sec.type))))return;
   if(!reroll){
     if(solo&&(song.gen.balladSolos?.some(x=>x.bar===sec.start+1)||['none','voice','band'].includes(o.balladSolo)))return;
     if(intro){
       const entry=song.gen.arrangement?.entrance;
       if(song.gen.prelude||song.gen.balladOpening||silentOpenings.has(entry))return;
       // Retain the entrance of the drums or isolated player in a layered arrangement.
       if(['one','layer','kit'].includes(entry)){
         if(!notes.length)return;
         const leadIn=Math.min(sec.length-1,Math.max(0,Math.floor((notes[0].start-a)/B)));
         if(leadIn){sec={...sec,start:sec.start+leadIn,length:sec.length-leadIn};a+=leadIn*B}
       }
     }
   }
   const hits=Array.from({length:sec.length},()=>new Set());
   for(const n of notes)if(!n.tie&&n.start>=a)hits[Math.floor((n.start-a)/B)].add(n.start);
   // Keep full existing solos, including artist-specific articulations. The bolero
   // instead presents the same sung subject on requinto at both structural points.
   const thin=hits.some(s=>!s.size)||hits.filter(s=>s.size<3).length*3>=sec.length||
      hits.reduce((sum,s)=>sum+s.size,0)<sec.length*3.5;
   if(!thin&&!(bolero&&(intro||solo||interlude))&&!(intro&&D.balladSolo.isBallad(o)))return;
   if(!notes.length&&(!spec.lead||!bolero&&!solo))return;
   const kind=P.family(t);
   const part=P.instrumentTheme(song,o,secs,sec,voice,t,t,kind,o.seed,solo?1:0);
   if(!part.notes.length)return;
   write(env,t,sec,part.notes,solo?'Solo ·':'Theme ·');
   if(!reroll)harmonize(env,spec,sec,part.notes);
 }
 // Only revoice generated doubles that were playing here. Preserve the
 // earlier staging of each secondary instrument and its original register.
 function harmonize(env,spec,sec,notes){
   const {song,specs}=env,begin=sec.start*B,end=begin+sec.length*B;
   for(const sp of specs.filter(x=>x.role==='horn2'&&x.leadOf===spec.id)){
     const t=song.tracks.find(x=>x.styleTrack===sp.id);
     if(!t)continue;
     const sounding=D.store.trackNotes(t).filter(inside(begin,end));
     if(!sounding.length)continue;
     const active=new Set(sounding.map(n=>Math.floor(n.start/B)));
     const [lo,hi]=sp.range||[t.type==='guitar'?48:46,78];
     const H=D.maestro.harmony(song,D.noteIndex(song.key),song.scale);
     const scale=D.scalePCs(song.key,song.scale==='minor'?'Natural Minor':'Major');
     const lower=[];
     for(const n of notes){
       if(n.voice||!active.has(Math.floor((begin+n.start)/B)))continue;
       const chord=H.at(begin+n.start),pool=D.maestro.localScale(scale,chord);
       const choices=(t.play==='unison'?[12,24]:[3,4,8,9,7,5,12]).map(k=>n.pitch-k).filter(k=>k>=lo&&k<=hi);
       const pitch=choices.find(p=>chord.pcs.includes(p%12))??choices.find(p=>pool.includes(p%12))??choices[0];
       if(pitch==null)continue;
       lower.push({start:n.start,dur:n.dur,pitch,vel:Math.max(32,n.vel-11),tech:{}});
     }
     if(lower.length)write(env,t,sec,lower,'Harmony ·');
   }
 }
 function voiceNotes(song){
   return song.tracks.filter(x=>x.styleTrack==='vox'||x.styleTrack==='vox2')
     .flatMap(x=>D.store.trackNotes(x)).sort((a,b)=>a.start-b.start);
 }
 // Return to the refrain at structural boundaries, leaving the rest of the
 // section (including runs, special techniques and the finale) to its player.
 function subjectFor(env,t){
   const {song,opts:o,sections}=env;
   if(t?.type!=='guitar'||t.play==='answers'||!sections?.length||o.lyricSheet||
      !(D.songgen.rockStyle(o.genre)||['Pop','Country','Funk','Reggae','Michael Jackson','Bruno Mars'].includes(o.genre)))return;
   return P.guitarSubject(song,sections,t);
 }
 function recall(env,t,sp,sec,voices,subject,reroll){
   const {song,opts:o,sections}=env;
   const intro=sec.type==='intro',solo=sec.type==='solo',chorus=sec.type==='chorus';
   if(!subject||(!intro&&!solo&&!chorus)||sec.coda||sec.length<2)return;
   const request=o.leadPlan?.[sec.type]||'auto';
   if(!['auto','melody','solo'].includes(request)||(!solo&&request==='solo'))return;
   if((chorus&&voices.length)||intro&&(song.gen.prelude||song.gen.balladOpening||
      silentOpenings.has(song.gen.arrangement?.entrance)))return;
   if(solo&&(song.gen.balladSolos?.length||['none','voice','band'].includes(o.balladSolo)))return;
   const a=sec.start*B,z=a+sec.length*B;
   if(voices.some(inside(a,z)))return;
   const original=D.store.trackNotes(t).filter(inside(a,z)).sort((x,y)=>x.start-y.start);
   if(!original.length)return;
   // Respect a staged entrance, rests, and ties into or out of a selected window.
   const first=Math.max(sec.start,Math.floor(original[0].start/B)),end=sec.start+sec.length;
   const available=bar=>bar>=first&&bar+2<=end&&
     [bar,bar+1].every(b=>original.some(n=>n.start>=b*B&&n.start<(b+1)*B))&&
     !original.some(n=>n.tie&&(n.start===bar*B||n.start===(bar+2)*B));
   const candidates=[first,first+1,first+2].filter(available);
   if(!candidates.length)return;
   // Keep the characteristic opening lick of an artist and answer it with the theme.
   const afterLick=intro&&o.melody?.hero&&o.melody.hero!=='auto'&&original.length>=sec.length*6;
   const bars=[afterLick&&available(first+2)?first+2:candidates[0]];
   if(solo&&sec.length>=8){
     const echo=[end-3,end-4,end-2].find(b=>b>=bars[0]+4&&available(b));
     if(echo!=null)bars.push(echo);
   }
   for(const [i,bar] of bars.entries()){
     const span={...sec,start:bar,length:2};
     const notes=P.guitarStatement(song,o,sections,span,t,subject,i>0);
     write(env,t,span,notes,'Theme ·');
     if(!reroll)harmonize(env,sp,span,notes);
   }
 }
 P.finishLeads=function(song,o,style,sections,specs){
   if(protectedStyle(song,o,style))return;
   const players=specs.filter(s=>s.role==='melody'&&s.lead);
   const leads=song.tracks.filter(t=>players.some(s=>s.id===t.styleTrack));
   const env={song,opts:o,sections,B,specs,leads},voices=voiceNotes(song);
   players.push(...specs.filter(s=>s.role==='horns'));
   for(const sp of players){
     const t=song.tracks.find(x=>x.styleTrack===sp.id);
     if(!t)continue;
     const subject=t===leads[0]?subjectFor(env,t):null;
     for(const sec of sections)if(['intro','verse','solo'].includes(sec.type)||o.genre==='Bolero')part(env,t,sp,sec,voices,false);
     if(subject)for(const sec of sections)recall(env,t,sp,sec,voices,subject,false);
   }
 };
 P.revisitLead=function(env,track,sp,sec,seed){
   if(!sp?.lead||sp.role!=='melody'||protectedStyle(env.song,env.opts,env.style))return;
   const opts={...env.opts,seed:seed??env.opts.seed};
   const ctx={...env,opts},voices=voiceNotes(env.song),subject=subjectFor(ctx,track);
   part(ctx,track,sp,sec,voices,true);
   recall(ctx,track,sp,sec,voices,subject,true);
 };
})(window.SDAW);