async()=>{
 const D=window.SDAW,G=D.songgen,results=[],errors=[],same=[],profiles=Object.keys(D.legends.HEROES),styles=Object.keys(D.STYLES);
 const start=performance.now(),round=x=>Math.round(x*1000)/1000;
 const key=s=>s.patterns.map(p=>p.notes?.map(n=>[n.pitch,round(n.start),round(n.dur),n.vel])||p.drum?.rows);
 for(const [kind,list] of [['style',styles],['artist',profiles]]){
  for(let j=0;j<list.length;j++){
    const id=list[j],seed=5712+j;
    try{
      const opts=kind==='style'?G.defaults(id,seed):G.artistPreset(G.defaults('Rock',seed),id);
      const stamp=performance.now(),s=G.createSong(opts);
      const notes=s.patterns.flatMap(p=>p.notes||[]),bad=notes.filter(n=>![n.start,n.pitch,n.dur,n.vel].every(Number.isFinite)||n.pitch<0||n.pitch>127||n.start<0||n.dur<=0||n.vel<=0||n.vel>127);
      if(!notes.length||bad.length||!s.chords.length||s.tracks.some(t=>t.clips.some(c=>c.patternId&&!s.patterns.some(p=>p.id===c.patternId))))errors.push([kind,id,'integrity',bad.length,bad.slice(0,1)]);
      results.push({kind,id,ms:Math.round(performance.now()-stamp),notes:notes.length,chords:s.chords.length,bars:s.bars});
      if(j%10===0){
        const check=G.createSong(opts);
        if(JSON.stringify(key(check))!==JSON.stringify(key(s)))same.push(id);
        await new Promise(r=>setTimeout(r,1));
      }
    }catch(e){errors.push([kind,id,e.stack.slice(0,290)])}
  }
 }
 const prog=G.progsFor(G.styleOf(G.defaults('Rock',34)),'bridge','minor').filter(x=>x.n.includes('Contrast'));
 const chosen=G.chooseProgs(G.styleOf(G.defaults('Rock',34)),'minor',{bridge:'i iv i V'},34,{bridge:4}).bridge;
 return {n:results.length,notes:results.reduce((n,x)=>n+x.notes,0),errors,same,prog,chosen,seconds:(performance.now()-start)/1000,results};
}
