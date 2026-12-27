((D)=>{
 'use strict';
 const hosts={
   fl:{name:'FL Studio',ext:'.flp',guide:'Use song.mid or a trusted empty FL 12–20 template. Each nonempty MIDI track uses the next template channel, including drums. Use the same order and a /4 meter. FLP import reads pattern notes in the first playlist.'},
   cu:{name:'Cubase',file:'Cubase project (.dawproject)',guide:'Cubase project: opens in Cubase 14 or newer (File › Import › DAWproject) with every track, its notes, tempo, meter and section markers. Older Cubase: import song.mid as a new project. For a return trip, export a Standard MIDI File. Native .cpr projects are not supported.'},
   al:{name:'Ableton Live',ext:'.als',file:'Ableton Live Set (.als)',guide:'Live Set: opens in Ableton Live 12 or newer with every track and its notes in Arrangement View, tempo, meter and section locators. Or drag individual MIDI files to separate Arrangement lanes, or use your own template (one placeholder Arrangement MIDI clip per MIDI track). Import reads Arrangement MIDI, not Session View.'}
 };
 function safe(name){return String(name||'ScoreDAW').replace(/[^\p{L}\p{N} _-]/gu,'_').trim().slice(0,80)||'ScoreDAW';}
 function save(blob,name){
   const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;
   document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
 }
 function midi(){
   const separate=[], data=D.exporter.buildMidi({drums:true,unfold:false,separate});
   if(!separate.length)throw Error('No playable MIDI notes. Use WAV for audio tracks.');
   return {data,separate};
 }
 async function pack(key){
   const {data,separate}=midi(),song=D.store.song;
   const files=[{name:'song.mid',blob:new Blob([data])}];
   separate.forEach((t,i)=>files.push({name:String(i+1).padStart(2,'0')+' '+safe(t.name)+'.mid',blob:new Blob([t.data])}));
   files.push({name:'README.txt',blob:new Blob([hosts[key].guide+'\n'+song.tempo+' BPM · '+D.timeSig().num+'/'+D.timeSig().den+
     '\nUse song.mid (type 1) OR numbered files (type 0), starting at bar 1. Do not load both.\nAssign instruments and drum kits in the destination. Use aligned WAV stems for vocals, recorded audio and effects.'])});
   return D.exporter.zip(files);
 }
 async function read(file,key){
   if(!file || file.size>64000000)throw Error('Choose a file up to 64 MB.');
   const bytes=await file.arrayBuffer(),ext=file.name.toLowerCase().split('.').pop();
   let p;
   if(ext==='flp'&&key==='fl')p=D.flExchange.read(bytes);
   else if(ext==='als'&&key==='al')p=await D.alsExchange.read(bytes);
   else if(/^midi?$/.test(ext))p=D.midiImport.parse(bytes);
   else throw Error('Choose a supported project or MIDI file.');
   let total=0;const groups=new Set();
   p.tracks.forEach((t,i)=>{
     t.name=String(t.name||'Track '+(i+1)).replace(/[<>\x00-\x1f]/g,'').slice(0,100);
     t.notes.forEach(n=>{
       groups.add(i+'-'+n.channel+'-'+n.program);
       const end=(n.start+n.duration)*(p.ticksPerBeat?4/p.ticksPerBeat:p.secondsPerTick/D.audio.tickDur());
       if(++total>200000||groups.size>128||!(end>0&&end<=65536))throw Error('Import a shorter selection or fewer tracks.');
     });
     t.notes.sort((x,y)=>x.start-y.start||x.pitch-y.pitch);
   });
   if(!total)throw Error('No playable MIDI notes found.');
   return p;
 }
 async function add(file,key){
   const song=D.store.song, p=await read(file,key);
   if(song!==D.store.song)throw Error('Project changed. Try again.');
   const result=await D.midiImport.importFile(file,0,false,p);
   return result.length+' tracks added. '+(p.info||'');
 }
 async function native(key,file){
   if(!file||file.size>64000000||!file.name.toLowerCase().endsWith(hosts[key].ext))throw Error('Choose a matching template up to 64 MB.');
   const parsed=D.midiImport.parse(midi().data.buffer);
   return (key==='fl'?D.flExchange:D.alsExchange).write(await file.arrayBuffer(),parsed);
 }
 function open(){
   if(document.getElementById('sd-exchange'))return;
   const dlg=document.createElement('dialog');dlg.id='sd-exchange';
   dlg.setAttribute('aria-labelledby','sd-ex-title');
   dlg.innerHTML='<style>#sd-exchange{margin:auto;width:min(540px,92vw);max-height:88vh;overflow:auto;color:#f5f4ff;background:#181933;border:1px solid #535280;border-radius:16px;padding:22px;box-shadow:0 18px 60px #0009;font:14px/1.5 system-ui}#sd-exchange::backdrop{background:#030412ab}#sd-exchange div{display:flex;gap:8px;flex-wrap:wrap;align-items:center}#sd-exchange h2{margin:0 auto 0 0;font-size:20px}#sd-exchange h3{font-size:14px;margin:15px 0 7px;color:#6ef0d5}#sd-exchange p{margin:10px 0;color:#cdcee9}#sd-exchange select{margin-top:14px;width:100%;padding:9px;background:#101029;border:1px solid #58578e;color:white;border-radius:7px}#sd-exchange output{display:block;color:#ffdc92;margin-top:12px}#sd-exchange button[hidden]{display:none}</style>'+
    '<div><h2 id="sd-ex-title">Exchange with other DAWs</h2><button class="btn" id="done">Close</button></div>'+
    '<select aria-label="Other DAW"><option value="fl">FL Studio</option><option value="cu">Cubase</option><option value="al">Ableton Live</option></select>'+
    '<p id="guide"></p><h3>Send from ScoreDAW</h3><div><button class="btn primary" id="pack">MIDI package</button><button class="btn" id="wav">WAV stems</button><button class="btn" id="newproj"></button><button class="btn" id="project"></button><button class="btn" id="xml">MusicXML score</button></div>'+
    '<p>Project copies are experimental and transfer notes only. Save a backup first. Use WAV stems for the sound of vocals, instruments and effects. Muted tracks are excluded from WAV.</p>'+
    '<h3>Bring into ScoreDAW</h3><div><button class="btn primary" id="notes"></button><button class="btn" id="audio">Audio files</button></div>'+
    '<p>Adds tracks at bar 1. An empty song adopts the first supported MIDI tempo and meter. Existing music keeps its timing. Plug-ins, automation and tempo changes do not transfer.</p><output role="status"></output>';
   document.body.append(dlg);const q=s=>dlg.querySelector(s),select=q('select'),status=q('output');
   let busy=false;
   const refresh=()=>{
     const h=hosts[select.value];q('#guide').textContent=h.guide;q('#xml').hidden=!!h.ext;
     q('#project').hidden=!h.ext;q('#project').textContent='Use '+(h.ext||'')+' template…';
     q('#newproj').hidden=!(h.file&&D.dawProjects);q('#newproj').textContent=h.file||'';
     q('#notes').textContent=h.ext?'Import MIDI or '+h.ext+'…':'Import MIDI…';status.textContent='';
   };
   select.onchange=refresh;refresh();
   dlg.oncancel=e=>{if(busy)e.preventDefault();};dlg.onclose=()=>dlg.remove();q('#done').onclick=()=>dlg.close();
   dlg.onkeydown=e=>e.stopPropagation();
   const run=async fn=>{
     if(busy)return;
     if(D.store.rendering||D.liveRecording.busy()||D.guidedExport.busy){status.textContent='Finish the current import, recording or export first.';return;}
     busy=true;const lock=b=>dlg.querySelectorAll('button,select').forEach(x=>x.disabled=b);
     lock(true);status.textContent='Working…';
     try{status.textContent=await fn(select.value,safe(D.store.song.title))||'Download requested.';}
     catch(e){status.textContent=e.message||'Unable to convert the file.';}
     finally{lock(false);busy=false;}
   };
   function choose(accept,fn,multiple=false){
     const input=document.createElement('input');input.type='file';input.accept=accept;input.multiple=multiple;
     input.onchange=()=>{if(input.files.length)run((k,n)=>fn(k,n,[...input.files]));};input.click();
   }
   q('#pack').onclick=()=>run(async(k,n)=>save(await pack(k),n+' - MIDI.zip'));
   q('#wav').onclick=()=>run(async(k,n)=>{await D.guidedExport.run('stems',n,msg=>status.textContent=msg);});
   q('#xml').onclick=()=>run(()=>{D.exporter.exportMusicXml({drums:true});});
   // 0.1.69 · a project file made by ScoreDAW (no template needed): Cubase .dawproject, Ableton .als
   q('#newproj').onclick=()=>run(async k=>{const r=await(k==='cu'?D.dawProjects.exportCubase():D.dawProjects.exportAbleton());return r.tracks+' tracks · '+r.notes+' notes · '+r.name+' requested.';});
   q('#project').onclick=()=>choose(hosts[select.value].ext,async(k,n,[file])=>save(await native(k,file),n+' - copy'+hosts[k].ext));
   q('#notes').onclick=()=>choose('.mid,.midi'+(hosts[select.value].ext?','+hosts[select.value].ext:''),(k,n,[file])=>add(file,k));
   q('#audio').onclick=()=>choose('.wav,.mp3,.flac,.ogg,.aiff,.m4a',async(k,n,files)=>{
     let count=0;
     for(const file of files) {
       status.textContent='Importing '+file.name;
       try{await D.liveRecording.importAudio(file,0);count++;}
       catch(e){throw Error(count+' imported. Stopped at '+file.name+' · '+e.message);}
     }
     return count+' audio files added.';
   },true);
   dlg.showModal();
 }
 D.exchange={open,midi,pack,read,add,native};
})(window.SDAW);
