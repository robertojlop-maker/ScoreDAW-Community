function checkCatalog(){
 const D=window.SDAW,sg=D.songgen,g=sg.styleGroups(),out={band:g.band,guitarist:g.guitarist,generated:[],fail:[]};
 for(const [group,names] of Object.entries({band:['Michael Jackson','Bruno Mars','Journey','AC/DC','Toto','The Police','Def Leppard','Eagles','Led Zeppelin'],guitarist:['Eddie Van Halen','Paco de Lucía','Joe Pass','Mark Knopfler','Jeff Beck','John Petrucci','John Mayer','David Gilmour','Gary Moore','Joe Bonamassa','Randy Rhoads','Ritchie Blackmore','Zakk Wylde']})){
   for(const name of names)if(!g[group].includes(name))out.fail.push('Missing '+name);
   if(new Set(g[group]).size!==g[group].length)out.fail.push('Duplicate '+group);
 }
 for(const genre of [...g.band,...g.guitarist,'Classical','Symphonic']){
   const types=Object.keys(D.STYLES[genre]?.types||{});
   const all=['Michael Jackson','Bruno Mars','Paco de Lucía','Classical','Symphonic','Joe Pass'].includes(genre);
   for(const type of all&&types.length?types:types.includes('arc')?['arc']:[undefined]){
    try{
     const o=sg.defaults(genre,381,type),song=sg.createSong(o);
     const ns=song.patterns.flatMap(p=>p.notes||[]);
     if(!song.tracks.length||!ns.length||ns.some(n=>!Number.isFinite(n.pitch)||!(n.dur>0)))throw Error('invalid notes');
     if(['Michael Jackson','Bruno Mars'].includes(genre)&&!song.tracks.some(t=>t.styleTrack==='vox'&&t.params?.vv?.voice))throw Error('no singer');
     out.generated.push({genre,type,tracks:song.tracks.length,notes:ns.length});
    }catch(e){out.fail.push([genre,type,String(e)])}
   }
 }
 if(!sg.generateFullSong.__autoRewind||!D.autogen.generate.__autoRewind||!D.maestro.generateTrack.__autoRewind)out.fail.push('Rewind');
 return out;
}
