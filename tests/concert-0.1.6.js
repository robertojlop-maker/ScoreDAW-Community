async()=>{
 const D=SDAW,G=D.songgen,out={ok:0,fail:[],info:{},audio:[]};
 for(const [genre,names] of Object.entries({Classical:['fugue','quartet','latinGuitar','virtuosoPiano'],Symphonic:['belcanto','zarzuela','ballet','celloconcerto','choral','requiem']})){
  for(const name of names)for(const seed of [381,11,18,916,1029,88]){
   try {
    const o=G.genrePreset(genre,seed,name),s=G.createSong(o),ns=s.patterns.flatMap(p=>p.notes),ts=s.tracks;
    if(!s.title||!ns.length||ns.some(n=>!Number.isFinite(n.pitch)||!(n.dur>0)))throw Error('notes/title '+s.title);
    const v=ts.filter(t=>t.engine==='vozviva');
    if(['belcanto','zarzuela','choral','requiem'].includes(name)&&!v.length)throw Error('voice missing');
    if(['quartet','fugue'].includes(name)&&ts.length!==4)throw Error('quartet '+ts.map(t=>t.name));
    if(name==='celloconcerto'&&!ts.some(t=>t.styleTrack==='cello'&&t.clips.length))throw Error('missing cello');
    if(seed===381)out.info[name]=[s.title,ts.length,v.length,ns.length,...(name==='celloconcerto'?[D.symphonic.settings(o,G.styleOf(o)).soloist]:[])];
    if(seed===381&&v.length){
     D.app.loadSong(s,true);
     const projects=D.vozViva.phraseProjects(v[0]);
     const p=projects.find(p=>p.mode!=='choir'||new Set(p.notes.map(n=>n.part)).size===4);
     if(!p)throw Error('no SATB phrase');
     const {buffer}=await D.vozViva.renderProject(p,true);
     let e=0;for(const x of buffer.getChannelData(0))e+=x*x;
     if(!(e>0))throw Error('silent');
     out.audio.push([name,p.mode,p.notes.length,buffer.duration,Math.sqrt(e/buffer.length)]);
    }
    out.ok++;
   }catch(e){out.fail.push([name,seed,String(e.stack).slice(0,320)]);break}
  }
 }
 return out
}
