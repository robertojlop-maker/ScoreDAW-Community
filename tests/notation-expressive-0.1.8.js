async()=>{
const D=SDAW,G=D.songgen,s=D.store,wait=ms=>new Promise(r=>setTimeout(r,ms)),test={};
document.querySelectorAll('.modal-back,.welcome-overlay').forEach(e=>e.remove());
const song=s.newSong();Object.assign(song,{title:'Legato',tempo:96,bars:4,timeSig:[4,4],sections:[{id:'verse',name:'Verse',start:0,length:4}]});
song.tracks=[D.makeTrack(D.findInstrument('Real Acoustic Guitar (Steel)'))];song.patterns=[];
D.app.loadSong(song);const t=s.song.tracks[0];s.selectTrack(t.id);
s.mutate('Test',()=>{const p=D.makePattern('notes','Ties',64,t.color);p.notes=[[0,4,40],[4,4,71],[8,16,76],[24,8,69],[32,2,43],[34,2,45],[36,4,84],[40,4,83],[44,4,64],[48,16,43]].map(([start,dur,pitch])=>({id:D.uid('n'),start,dur,pitch,vel:96,voice:1,tech:{}}));s.song.patterns.push(p);s.placePattern(t,p,0,64)});
D.app.showView('scoretab');await wait(400);D.notation.render();await wait(250);
const id=s.trackNotes(t)[2].id;test.tiedHeadCount=document.querySelectorAll('[data-note="'+id+'"]').length;test.sourceNotes=s.trackNotes(t).length;
const btn=document.querySelector('#btnImport18');test.btn=btn?.getBoundingClientRect().toJSON();btn?.click();test.panel=document.querySelector('dialog[open]')?.innerText;document.querySelector('dialog[open]')?.close();
test.styles=Object.keys(D.STYLES).slice(0,17).map(k=>{const o=G.defaults(k,34),st=G.styleOf(o);return [k,st.sourceGenre,!!st.ref,G.progsFor(st,'bridge','minor').filter(x=>x.n.includes('Contrast')).length]});
return test;
}
