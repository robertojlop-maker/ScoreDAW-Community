async()=>{
 const D=SDAW,G=D.songgen,errors=[],examples=[],report=[];
 for(const genre of ['Blues','Jazz','Rock','Van Halen','Pop','Joe Satriani'])for(const seed of [125,933,65])for(const closeStyle of ['soloFade','refrainFade','refrainHit']){
  const o={...G.defaults(genre,seed),changes:seed===125?'cascade':'busy',closeStyle};
  const s=G.createSong(o),a=s.gen.arrangement,m=new Map(s.patterns.map(p=>[p.id,p])),info=a.coda;
  const validate=(v,why)=>{if(!v)errors.push([genre,seed,closeStyle,why])};
  validate(info,'missing');if(!info)continue;
  const from=(info.bar-1)*16,to=from+info.length*16;
  const notes=t=>t?.clips.filter(c=>c.start>=from&&c.start<to).flatMap(c=>m.get(c.patternId).notes)||[];
  const v=s.tracks.find(t=>t.styleTrack==='vox'),g=s.tracks.find(t=>t.styleTrack==='lead');
  validate(notes(g).length>=8,'guitar');validate(!D.validateProject(s),'invalid');
  if(info.cycles===2){
    validate(notes(v).length>0,'singer');
    const c=v.clips.filter(c=>c.start>=from&&c.start<to);
    if(v.lyrics){
      const words=c.map(clip=>v.lyrics.alignment.filter(n=>n.at.startsWith(clip.id+'|')).map(n=>n.text).join(' '));
      validate(words.length===2&&words[0]&&words[0]===words[1],'lyrics');
    }
  }else validate(notes(v).length===0,'voices on solo');
  if(a.finale.endsWith('Fade'))for(const t of s.tracks){
    const pts=t.auto.vol;validate(pts.at(-1).v===0&&pts.at(-1).t===s.bars*16-1&&pts.every((x,i)=>!i||x.v<=pts[i-1].v+.0001),'fade');
  }
  if(a.finale==='refrainHit')validate(g.clips.some(c=>c.start===to),'hit');
  for(const p of s.patterns)if(p.notes?.some(n=>n.dur<=0||!Number.isFinite(n.pitch)))validate(false,'bad note');
  if(seed===125&&(genre==='Rock'||genre==='Van Halen'&&closeStyle==='refrainFade'))examples.push(s);
  report.push([genre,seed,closeStyle,a.finale,notes(g).length,notes(v).length]);
 }
 for(const genre of ['Jazz','Blues']){
   const o={...G.defaults(genre,125),changes:'busy'};const s=G.createSong(o);examples.push(s);
   const st=G.styleOf(o);for(const mode of ['major','minor'])for(const part of ['intro','verse','bridge','solo']){
     const l=G.progsFor(st,part,mode);for(const p of l)for(const token of p.c.split(/[\s-]+/))if(!D.parseChord(G.romanToName(token,0,false)))errors.push(['chord',genre,token]);
     report.push([genre,part,mode,l.length]);
   }
 }
 const s=G.createSong({...G.defaults('Jazz',125),tempo:106,jazzFormat:'chordMelody',jazzTexture:'walk'});
 await D.app.openProjectText(JSON.stringify(s),'Solo.sdaw.json');D.app.selectDefaultTrack();
 if(D.app.view!=='scoretab')errors.push('editor');examples.push(s);
 return {report,errors,examples}
}
