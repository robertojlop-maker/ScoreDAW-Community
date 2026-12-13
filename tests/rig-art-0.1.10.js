async ()=>{
  const D=window.SDAW,s=D.store;
  const names=['Real Electric - Les Paul','Real Electric - Stratocaster','Real Electric - Hollow Body','Real Classical Guitar (Nylon)','Real Acoustic Guitar (Steel)','Grand Piano','Organ','Electric Piano - Rhodes','Electric Piano - Wurlitzer','Synthesizer - Warm Poly','Tenor Sax','Trumpet','Trumpet - Harmon Mute','Trumpet - Straight Mute'];
  const verify=(ok,msg)=>{if(!ok)throw Error(msg);};
  const metrics=[];
  for(const [i,name] of names.entries()){
    const p=i<5?D.rigPanel:i<10?D.prigPanel:D.wrigPanel;
    const t=D.makeTrack(D.findInstrument(name),name);
    s.song.tracks.push(t);
    p.open(t.id);
    const get=()=>p.win.querySelector('.rig-art svg');
    const img=get(),v=img.viewBox.baseVal,r=img.getBoundingClientRect(),bb=img.getBBox();
    verify(r.width>0&&Math.abs(v.width/v.height-r.width/r.height)<.04,name+' aspect ratio');
    verify(bb.x>=v.x-1 && bb.x+bb.width<=v.x+v.width+1 && bb.y>=v.y-1 && bb.y+bb.height<=v.y+v.height+1,name+' clipping');
    const selectors=i<3?'.rg-pu':'.rg-mic';
    const choices=[...img.querySelectorAll(selectors)].map(n=>n.getAttribute('aria-label'));
    if(i<5){
      verify(choices.length===[2,3,2,4,4][i],name+' selector count');
      for(const [j,choice] of choices.entries()){
        const button=get().querySelectorAll(selectors)[j];
        button.dispatchEvent(new MouseEvent('click',{bubbles:true}));
        await new Promise(resolve=>setTimeout(resolve,35));
        const settings=D.guitarRig.settings(t);
        verify(settings[i<3?'pickupSel':'micPos']===choice,name+' control '+choice);
        verify(get().querySelectorAll(selectors)[j].classList.contains('lit'),name+' highlight '+choice);
      }
    }
    metrics.push({name,choices:choices.length,aspect:r.width/r.height});p.close();
  }
  return metrics;
}
