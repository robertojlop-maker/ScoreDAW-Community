// Live Arrangement MIDI interchange. Keep the template's object identities and routing.
((D)=>{
 'use strict';
 const v=(e,path,def='')=>e?.querySelector(path)?.getAttribute('Value')??def;
 const val=(e,path,n)=>Number(v(e,path,n));
 const put=(e,path,n)=>e.querySelector(path)?.setAttribute('Value',String(n));
 const check=(ok,msg='Invalid or unsupported Live Set.')=>{if(!ok)throw Error(msg);};
 const clips=t=>Array.from(t.querySelectorAll(':scope > DeviceChain > MainSequencer > ClipTimeable > ArrangerAutomation > Events > MidiClip'));
 async function xml(buffer){
   let bytes=new Uint8Array(buffer);
   const max=48*1024*1024;
   if(bytes[0]===31 && bytes[1]===139) {
     const reader=new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
     const parts=[];let total=0;
     for(;;){
       const {done,value}=await reader.read();if(done)break;
       if((total+=value.length)>max){await reader.cancel();throw Error('Live Set exceeds 48 MB uncompressed.');}
       parts.push(value);
     }
     bytes=new Uint8Array(await new Blob(parts).arrayBuffer());
   }
   check(bytes.length<=max);
   const text=new TextDecoder().decode(bytes);
   check(!/<!DOCTYPE|<!ENTITY|<\?xml-stylesheet/i.test(text));
   const doc=new DOMParser().parseFromString(text,'application/xml');
   const set=doc.querySelector('Ableton > LiveSet');
   check(set&&!doc.querySelector('parsererror'));
   const tracks=Array.from(set.querySelectorAll(':scope > Tracks > MidiTrack'));
   const main=set.querySelector(':scope > MainTrack, :scope > MasterTrack');
   check(main && tracks.length,'No Arrangement MIDI tracks in this Live Set.');
   return {doc,set,tracks,main};
 }
 async function read(buffer){
   const {set,tracks,main}=await xml(buffer), result=[];
   const ts=val(main,'Mixer > TimeSignature > Manual',201);
   const tempo=val(main,'Mixer > Tempo > Manual',120);
   let total=0;
   for(const t of tracks){
     const name=v(t,'Name > UserName')||v(t,'Name > EffectiveName')||'Live MIDI';
     const notes=[],channel=t.querySelector('DrumGroupDevice')?9:0;
     for(const c of clips(t)){
       if(v(c,'Disabled')==='true')continue;
       const start=val(c,'CurrentStart',Number(c.getAttribute('Time'))),end=val(c,'CurrentEnd',0);
       const loop=val(c,'Loop > LoopStart',0), offset=loop+val(c,'Loop > StartRelative',0);
       const period=val(c,'Loop > LoopEnd',0)-loop,repeat=v(c,'Loop > LoopOn')==='true';
       check(Number.isFinite(start+end+offset+period)&&end>start&&(!repeat||period>0));
       for(const key of c.querySelectorAll('Notes > KeyTracks > KeyTrack')){
         const pitch=val(key,'MidiKey',-1);
         if(!Number.isInteger(pitch)||pitch<0||pitch>127)continue;
         for(const e of key.querySelectorAll('Notes > MidiNoteEvent')){
           if(e.getAttribute('IsEnabled')==='false')continue;
           const at=Number(e.getAttribute('Time')),len=Number(e.getAttribute('Duration')),velocity=Number(e.getAttribute('Velocity')||100);
           check(Number.isFinite(at+len+velocity)&&len>0);
           if(repeat && (at>=loop+period||at<Math.min(offset,loop)))continue;
           const first=start+at-offset;
           const cycles=repeat&&at>=loop?Math.ceil((end-first)/period):1;
           const from=repeat&&at>=loop?Math.max(0,Math.floor((start-first)/period)):0;
           check(Number.isSafeInteger(cycles)&&Number.isSafeInteger(from)&&cycles-from<=200000);
           for(let i=from;i<cycles;i++){
             check(++total<=200000,'Too many Live notes. Export fewer tracks.');
             const onset=first+period*i, left=Math.max(start,0,onset);
             const stop=Math.min(end,onset+len,repeat?onset+loop+period-at:Infinity);
             if(stop>left)notes.push({pitch,start:left*480,duration:(stop-left)*480,velocity:Math.min(127,Math.max(1,Math.round(velocity))),channel,program:0});
           }
         }
       }
     }
     if(notes.length)result.push({name,notes});
   }
   check(result.length,'No enabled notes in Arrangement View. Export Session clips as MIDI.');
   return {tracks:result,tempo,ticksPerBeat:480,meter:[ts%99+1,2**Math.floor(ts/99)],
     info:'Arrangement only · '+set.querySelectorAll('ArrangerAutomation > Events > AudioClip').length+' audio clips excluded.'};
 }
 async function write(buffer,song){
   const {doc,set,tracks,main}=await xml(buffer), lanes=song.tracks.filter(t=>t.notes.length);
   check(lanes.length===tracks.length && tracks.every(t=>clips(t).length===1),
     'Use exactly '+lanes.length+' MIDI tracks with one placeholder Arrangement clip on each.');
   check(!set.querySelector('ArrangerAutomation > Events > AudioClip, ClipSlot MidiClip, ClipSlot AudioClip'),
     'Use a clean template without audio or Session clips.');
   const [num,den]=song.meter, beats=num*4/den;
   check(song.tempo>=20 && song.tempo<=999 && num>0 && num<=99 && Number.isInteger(Math.log2(den)));
   const tempo=Math.round(song.tempo*1000)/1000;
   for(const [param,value] of [['Tempo',tempo],['TimeSignature',Math.log2(den)*99+num-1]]) {
     const control=main.querySelector('Mixer > '+param);check(control?.querySelector('Manual'));
     put(control,'Manual',value);
     const target=control.querySelector('AutomationTarget')?.getAttribute('Id');
     for(const env of main.querySelectorAll('AutomationEnvelope')){
       if(!target || v(env,'PointeeId')!==target)continue;
       const events=env.querySelectorAll('Events > *');check(events.length<=1,'Remove tempo and meter automation from the template.');
       events[0]?.setAttribute('Value',String(value));
     }
   }
   const create=(tag,attrs={})=>{
     const e=doc.createElement(tag);for(const k of Object.keys(attrs))e.setAttribute(k,String(attrs[k]));return e;
   };
   let end=beats;
   for(const t of lanes)for(const n of t.notes)end=Math.max(end,(n.start+n.duration)/song.ticksPerBeat);
   end=Math.ceil(end/beats)*beats;
   tracks.forEach((t,i)=>{
     const c=clips(t)[0],lane=lanes[i],keys=c.querySelector('Notes > KeyTracks');
     check(keys && c.querySelector('NoteIdGenerator > NextId') && !c.querySelector('Envelopes > Envelopes > *'),
       'Use plain MIDI clips without automation in the template.');
     keys.replaceChildren();c.querySelector('PerNoteEventStore > EventLists')?.replaceChildren();
     c.querySelector('NoteProbabilityGroups')?.replaceChildren();
     c.setAttribute('Time','0');
     for(const [path,x] of Object.entries({CurrentStart:0,CurrentEnd:end,Disabled:false,Name:lane.name,
       'Loop > StartRelative':0,'Loop > LoopStart':0,'Loop > LoopEnd':end,'Loop > OutMarker':end,'Loop > LoopOn':false,
       'Loop > HiddenLoopStart':0,'Loop > HiddenLoopEnd':end,'RemoteableTimeSignature > Numerator':num,'RemoteableTimeSignature > Denominator':den}))put(c,path,x);
     put(t,'Name > UserName',lane.name);put(t,'Name > EffectiveName',lane.name);
     let id=1;const byPitch=new Map();
     for(const n of lane.notes){
       if(!byPitch.has(n.pitch))byPitch.set(n.pitch,create('Notes'));
       byPitch.get(n.pitch).append(create('MidiNoteEvent',{Time:n.start/song.ticksPerBeat,Duration:(n.keyDuration||n.duration)/song.ticksPerBeat,
         Velocity:n.velocity,IsEnabled:true,NoteId:id++,VelocityDeviation:0,Probability:1,OffVelocity:64}));
     }
     [...byPitch.keys()].sort((a,b)=>a-b).forEach((pitch,Id)=>{
       const key=create('KeyTrack',{Id});key.append(byPitch.get(pitch),create('MidiKey',{Value:pitch}));keys.append(key);
     });
     put(c,'NoteIdGenerator > NextId',id);
   });
   put(set,'Transport > LoopOn',false);put(set,'Transport > CurrentTime',0);put(set,'Transport > LoopStart',0);put(set,'Transport > LoopLength',end);
   const s='<?xml version="1.0" encoding="UTF-8"?>\n'+new XMLSerializer().serializeToString(doc.documentElement);
   return new Response(new Blob([s]).stream().pipeThrough(new CompressionStream('gzip'))).blob();
 }
 D.alsExchange={read,write};
})(window.SDAW);
