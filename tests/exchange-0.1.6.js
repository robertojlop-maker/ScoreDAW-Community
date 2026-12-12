async()=>{
 const D=window.SDAW, X=D.exchange;
 const check=(b,msg)=>{if(!b)throw Error(msg);};
 X.open();
 const dlg=document.querySelector('#sd-exchange'),select=dlg.querySelector('select');
 for(const k of ['fl','cu','al']) {
   select.value=k;select.onchange();
   check(dlg.querySelector('#project').hidden===(k==='cu')&&dlg.querySelector('#xml').hidden===(k!=='cu'),'selector');
 }
 dlg.close();
 const a=new Uint8Array([70,76,104,100,6,0,0,0,0,0,1,0,96,0,70,76,100,116,0,0,0,0,
 199,5,50,48,46,48,0,156,0,244,1,0,9,0,17,4,18,4,64,0,0,21,0,233,0]);
 new DataView(a.buffer).setUint32(18,a.length-22,true);
 const data={tempo:123,meter:[4,4],ticksPerBeat:480,tracks:[{name:'Piano',notes:[
  {pitch:64,start:0,duration:120,velocity:80},{pitch:67,start:480,duration:720,velocity:96}]}]};
 const fl=await D.flExchange.write(a.buffer,data).arrayBuffer();
 const f=await X.read(new File([fl],'example.flp'),'fl');
 const template='<Ableton><LiveSet><Tracks><MidiTrack><Name><UserName Value=""/></Name><DeviceChain><MainSequencer><ClipTimeable><ArrangerAutomation><Events><MidiClip Time="0"><CurrentStart Value="0"/><CurrentEnd Value="4"/><Loop><LoopStart Value="0"/><LoopEnd Value="4"/><LoopOn Value="false"/></Loop><Notes><KeyTracks/><NoteIdGenerator><NextId Value="1"/></NoteIdGenerator></Notes></MidiClip></Events></ArrangerAutomation></ClipTimeable></MainSequencer></DeviceChain></MidiTrack></Tracks><MainTrack><Mixer><Tempo><Manual Value="120"/></Tempo><TimeSignature><Manual Value="201"/></TimeSignature></Mixer></MainTrack></LiveSet></Ableton>';
 const als=await D.alsExchange.write(new TextEncoder().encode(template).buffer,data);
 const l=await X.read(new File([als],'example.als'),'al');
 for(const r of [l,f]) {
   const n=r.tracks[0].notes;
   check(n.length===2 && r.tempo===123 && n[0].pitch===64 && n[1].pitch===67 && n[1].start===r.ticksPerBeat && n[1].duration===r.ticksPerBeat*1.5,'native notes');
 }
 let blocked=0;
 for(const k of ['fl','cu','al']){
   try{await X.read(new File(['broken'],'invalid.'+({fl:'flp',cu:'mid',al:'als'})[k]),k);}catch{blocked++;}
 }
 check(blocked===3,'invalid files');
 const song=D.store.song;
 if(!song.tracks.some(t=>t.clips.length)) await X.add(new File([fl],'pulse.flp'),'fl');
 const {data:bytes,separate}=X.midi();
 const p=D.midiImport.parse(bytes.buffer);
 check(p.format===1&&separate.length>0&&separate.every(t=>D.midiImport.parse(t.data.buffer).format===0),'midi formats');
 return {passed:true,fl:f.tracks[0].notes.length,als:l.tracks[0].notes.length,blocked,single:separate.length};
}
