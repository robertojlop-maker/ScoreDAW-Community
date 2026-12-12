/* Runs inside an isolated ScoreDAW test instance. */
async function checkRock(renderAudio=true) {
 const D=window.SDAW, sg=D.songgen, A=D.autogen, cast=D.rockVoices;
 const ok=(v,msg)=>{if(!v)throw Error(msg);};
 const result={};
 const groups=sg.styleGroups();
 ok(groups.band.includes('Van Halen')&&groups.guitarist.includes('Eddie Van Halen'),'Missing Van Halen option');
 ok(groups.guitarist.slice().sort(D.byName).join('|')===groups.guitarist.join('|')&&new Set(groups.guitarist).size===groups.guitarist.length,'Guitarists order');
 const styles=[...groups.band,...groups.guitarist,'Rock','Metal','Latin Rock'].filter(name=>cast.supports({genre:name}));
 const opts=(genre,seed)=>Object.assign(sg.defaults(genre,seed),{seed,choir:'none',vocals:'singer',lyricsId:'en-003'});
 const lead=s=>s.tracks.find(t=>t.styleTrack==='vox');
 const notes=(s,t)=>t.clips.flatMap(c=>s.patterns.find(p=>p.id===c.patternId).notes.filter(n=>n.start>=(c.offsetTicks||0)-.001&&n.start<(c.offsetTicks||0)+c.len-.001).map(n=>({...n,tick:c.start+n.start-(c.offsetTicks||0)}))).sort((a,b)=>a.tick-b.tick);
 const measure=(s,t)=>{
   ok(t?.lyrics,s.style+' missing lyrics');
   const c=cast.current(t),ns=notes(s,t),peaks=ns.filter(n=>n.tech?.vocalClimax);
   ok(c&&c.voice===t.params.vv.voice,s.style+' missing profile');
   ok(peaks.length===1,s.style+' '+c.seed+' climax count '+peaks.length);
   ok(ns.every(n=>n.pitch>=c.range[0]&&n.pitch<=c.range[1]&&n.dur>0),s.style+' invalid range');
   ok(ns.every((n,i)=>!i||ns[i-1].tick+ns[i-1].dur<=n.tick+.001),s.style+' overlapped words');
   const v=s.sections.find(x=>A.sectionType(x.name)==='verse'),B=D.barTicks(s);
   const vs=ns.filter(n=>v&&n.tick>=v.start*B&&n.tick<(v.start+v.length)*B);
   const mean=(ar,k)=>ar.reduce((sum,x)=>sum+x[k],0)/(ar.length||1);
   const peak=t.vocalArc.peak;
   return {name:s.style,id:c.voice,seed:c.seed,peak:peak.midi,section:peak.section,seconds:+peak.seconds.toFixed(2),lift:+(peak.midi-mean(vs,'pitch')).toFixed(1),dynamics:Math.round(peaks[0].vel-mean(vs,'vel')),syllables:ns.length};
 };
 const data=[];
 for(const name of styles) {
   const auto=opts(name,571);
   ok(auto.realisticSinger==='auto',name+' default '+auto.realisticSinger);
   if(['Joe Satriani','Steve Vai','Eric Johnson','Jimi Hendrix','Paul Gilbert','Yngwie Malmsteen'].includes(name))ok(sg.defaults(name,571).vocals==='instrumental',name+' lost instrumental default');
   const singers=new Set();
   for(let n=1;n<=36;n++){
     const a={...auto,seed:n},p=sg.vocalPlan(a),c=cast.plan(a);
     ok(p?.singer&&p.singer.range.join()===c.range.join(),name+' wrong part');
     ok(JSON.stringify(p.cast)===JSON.stringify(c),name+' non-reproducible');
     singers.add(c.voice);
   }
   ok(singers.size>1,name+' never varies');
   const s=sg.createSong(auto), t=lead(s);
   data.push(measure(s,t));
   if(name==='Eddie Van Halen')ok(s.gen.opts.melody.hero==='vanhalen'&&s.tracks.some(t=>t.type==='guitar'),'Eddie guitar');
 }
 result.styles=data;
 for(const name of ['Van Halen','Eddie Van Halen','Queen','Iron Maiden','Led Zeppelin','Boston','Bon Jovi',"Guns N' Roses"]) {
   const info=data.find(x=>x.name===name);
   ok(info&&['m11','m02'].includes(info.id)&&info.dynamics>0&&info.lift>2&&info.seconds>1.7,name+' weak climax '+JSON.stringify(info));
 }
 const low=data.find(x=>x.name==='Joe Satriani');
 ok(low.peak<=61,'Satriani too high');
 ok(sg.defaults('Pop',123).realisticSinger==='m01','Changed Pop');
 for(const id of ['off','m01','f01','m11']){
   const o=Object.assign(opts('Van Halen',355),{realisticSinger:id}),song=sg.createSong(o),t=lead(song);
   if(id==='off')ok(t.engine!=='vozviva','Synth lost');
   else {ok(t.params.vv.voice===id&&!cast.current(t).auto,'Manual choice changed');measure(song,t);}
 }
 const seed=381, demo=sg.createSong(opts('Eddie Van Halen',seed));
 const t=lead(demo),id=t.id,initial=measure(demo,t),savedLyrics=JSON.stringify(t.lyrics);
 D.app.loadSong(demo);D.store.selectTrack(id);D.app.showView('score');
 const others=()=>JSON.stringify(D.store.song.tracks.filter(x=>x.id!==id).map(x=>[x,x.clips.map(c=>D.store.song.patterns.find(p=>p.id===c.patternId))]));
 const accompany=others();
 D.vocalArc.set(t,'dramatic');
 const dramatic=measure(D.store.song,D.store.track(id));
 ok(dramatic.seconds>=initial.seconds-.05&&JSON.stringify(D.store.track(id).lyrics)===savedLyrics,'Lost words or hold');
 result.example={initial,dramatic};
 D.inspector.render();
 const button=Array.from(document.querySelectorAll('button')).find(b=>b.textContent==='Go to climax');
 ok(button,'No peak control');button.click();
 const peak=D.store.track(id).vocalArc.peak;
 ok(Math.abs(D.audio.getTick()-peak.tick)<.001,'Climax position');
 const excerpt=D.vozViva.phraseProjects(D.store.track(id)).find(p=>p.notes.some(n=>n.vocalClimax));
 const note=excerpt?.notes.find(n=>n.vocalClimax);
 ok(note&&note.lyric&&Math.abs(note.length-peak.seconds)<.09,'Rendered length or words');
 const original=JSON.stringify(D.store.song);
 D.vocalArc.set(D.store.track(id),'off');
 ok(!notes(D.store.song,D.store.track(id)).some(n=>n.tech?.vocalClimax),'Original is not reversible');
 D.store.undo();
 ok(JSON.stringify(D.store.song)===original,'Undo');
 const quick=(seed,extra={})=>A.generate({...A.last,role:'auto',seed,style:demo.style,trackId:id,mode:'replace',addIntro:false,addOutro:false,...extra});
 const otherSeed=(cur)=>Array.from({length:50},(_,i)=>i+1).find(n=>cast.plan(opts(demo.style,n)).voice!==cur);
 const alt=otherSeed(initial.id);
 quick(alt);
 const q=measure(D.store.song,D.store.track(id));
 ok(q.id!==initial.id,'Quick singer did not change');
 ok(others()===accompany,'Quick changed the accompaniment');
 const before=JSON.stringify(D.store.track(id).vocalArc.peak);
 const verse=A.analyze(D.store.song,id).sections.list.find(s=>s.type==='verse');
 quick(seed,{sections:[verse.key]});
 ok(D.store.track(id).params.vv.voice===q.id&&JSON.stringify(D.store.track(id).vocalArc.peak)===before,'Partial changed voice or climax');
 quick(seed,{singerPolicy:'keep'});
 ok(D.store.track(id).params.vv.voice===q.id&&!cast.current(D.store.track(id)).auto,'Keep singer');
 const parts=D.maestro.sectionsOf(D.store.song).map(sec=>({sec,secKey:sec.key,start:sec.start,length:sec.length,full:true}));
 const count=D.maestro.generateTrack(id,parts,parts.map(()=>({role:'style'})),{seed,singerPolicy:'auto'});
 const d=measure(D.store.song,D.store.track(id));
 ok(count===parts.length&&d.id===initial.id&&others()===accompany,'Detailed regeneration');
 const saved=JSON.stringify(D.store.song);
 await D.app.openProjectText(saved,'rock.sdaw.json');
 const restored=measure(D.store.song,D.store.track(id));
 ok(JSON.stringify(d)===JSON.stringify(restored),'Reopen');
 const xml=D.exporter.buildMusicXml({tracks:[id],drums:false});
 ok(xml.includes('<lyric')&&!new DOMParser().parseFromString(xml,'text/xml').querySelector('parsererror'),'MusicXML');
 result.regeneration={quick:q,detailed:d,partial:true,lock:true,unchanged:true,reopened:true};
 if(renderAudio){
   const s=D.store.newSong();s.tracks=[];D.app.loadSong(s);
   const {buffer,warnings}=await D.vozViva.renderProject({...excerpt,notes:[{...note,beat:0}]},true);
   let sum=0,max=0;
   for (const x of buffer.getChannelData(0)){sum+=x*x;max=Math.max(max,Math.abs(x));}
   const rms=Math.sqrt(sum/buffer.length);
   ok(!warnings.length&&rms>.002&&max<1,'Render '+JSON.stringify(warnings));
   result.render={hz:buffer.sampleRate,seconds:buffer.duration,rms,max};
 }
 return result;
}
