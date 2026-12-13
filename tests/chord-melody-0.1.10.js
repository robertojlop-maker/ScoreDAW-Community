async()=>{
 const D=SDAW,G=D.songgen,errors=[],samples=[],rows=[];
 for(const mode of ['major','minor'])for(const jazzTexture of ['balanced','space','walk'])for(let key=0;key<12;key++){
   try{
    const o={...G.defaults('Jazz',120+key),mode,key,tempo:108,jazzFormat:'chordMelody',jazzTexture};
    const s=G.createSong(o),stat=s.gen.chordMelody;
    if(D.validateProject(s)||s.tracks.length!==1||s.tracks[0].type!=='guitar')throw Error('track');
    const ns=s.patterns.flatMap(p=>p.notes);
    if(ns.some(n=>n.pitch!==CONFIG.guitar.tuning[n.string]+n.fret||n.start<0||n.start+n.dur>16||n.fret<0||n.fret>18))throw Error('position');
    let grips=0;
    for(const p of s.patterns){
      for(const tick of new Set(p.notes.map(n=>n.start))){
       const active=p.notes.filter(n=>n.start<=tick&&n.start+n.dur>tick),fs=active.map(n=>n.fret).filter(Boolean);
       if(new Set(active.map(n=>n.string)).size!==active.length||Math.max(...fs)-Math.min(...fs)>4||active.length>4)throw Error('hand');
       if(active.length>=3)grips++;
      }
    }
    if(!grips||!ns.some(x=>x.voice===1))throw Error('voices');
    if(key===5&&mode==='major')samples.push(s);rows.push([key,mode,jazzTexture,s.bars,grips,ns.length]);
   }catch(e){errors.push([key,mode,jazzTexture,e.stack.slice(0,240)])}
 }
 if(samples.length){
   await D.app.openProjectText(JSON.stringify(samples[0]),'Chord Melody.sdaw.json');D.app.selectDefaultTrack();
 }
 G.open({genre:'Jazz'});const a=document.querySelector('[aria-label="Jazz style"]');if(a){a.value='chordMelody';a.dispatchEvent(new Event('change'));}if(!document.querySelector('[aria-label="Chord melody texture"]'))errors.push('ui');
 return {rows,errors,samples}
}

