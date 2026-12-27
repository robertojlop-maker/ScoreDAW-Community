/* The catalog is a view. Always copy a preset into the target track.
   Existing songs and generators still use the original instrument names. */
(function (S) {
  'use strict';
  const {el}=S;
  const F=S.instrumentFamilies={};
  const vivaID='64D54AF2A7124162B134EA338705D7AA';
  const isViva=p=>p && p.uid===vivaID;
  const guitarPlugin=()=>S.desktop?.on && S.desktop.info?.engine &&
    (S.desktop.plugins.find(isViva) || S.desktop.info.viva);
  function family(it) {
    if (it.engine==='vozviva') return 'Voices';
    if (it.type==='vocal'||/choir|vocal/i.test(it.name)) return 'Ensemble pads';
    if (it.engine==='rig'||it.engine==='guitar'||it.type==='guitar') return 'Guitar';
    if (it.type==='bass'||it.engine==='bass'||/\bbass\b/i.test(it.name)) return 'Bass';
    if (it.type==='drums') return 'Drums & percussion';
    if (/organ/i.test(it.name)) return 'Organ';
    if (/synth|pad/i.test(it.name)||it.engine==='synth') return 'Synth';
    if (it.engine==='pianorig'||it.engine==='keys') return 'Piano';
    if (/sax/i.test(it.name)) return 'Saxophone';
    if (/trumpet/i.test(it.name)) return 'Trumpet';
    if (/violin/i.test(it.name)) return 'Violin';
    if (/viola/i.test(it.name)) return 'Viola';
    return it.name.replace(/^(Orchestral |Solo )/,'');
  }
  F.list=()=>{
    const map=new Map();
    for (const group of CONFIG.library.instruments) for(const it of group.items) {
      const name=family(it);
      if(!map.has(name)) map.set(name,{name,icon:group.icon,options:[]});
      map.get(name).options.push({it,group:group.group});
    }
    const first=['Guitar','Voices','Piano','Bass','Drums & percussion','Synth'];
    const rank=f=>first.includes(f.name)?first.indexOf(f.name):first.length;
    return [...map.values()].sort((a,b)=>rank(a)-rank(b)||a.name.localeCompare(b.name));
  };
  F.forTrack=t=>!t.sampler && (!t.plugin || isViva(t.plugin)) &&
    F.list().find(f=>isViva(t.plugin)?f.name==='Guitar':S.ensemble.is(t)?f.name==='String Ensemble':f.options.some(({it})=>it.name===t.instrument&&it.engine===t.engine));
  F.render=(list,lib,item,match,favOk)=>{
    const cards=[];
    for(const f of F.list()){
      const key='family:'+f.name, all=match(f.name)||(f.name==='Voices'&&match('Singers'))||(f.name==='Guitar'&&match('Guitarra Viva VST3'));
      const choices=f.options.filter(({it,group})=>(all||match(it.name)||match(group))&&(favOk(key)||favOk('inst:'+it.name)));
      if(!choices.length)continue;
      const it=choices[0].it;
      const payload={...it,kind:'instrument',familyName:f.name,trackName:f.name};
      const card=item({key,name:it.engine==='vozviva'?'Singers':f.name,payload,source:it.engine==='vozviva'?f.options.length+' voices':f.options.length===1?'Edit':f.options.length+' presets',
        help:f.name+' · Click to listen. Drag to a track or double-click to open its own preset panel.',
        preview:()=>S.audio.previewInstrument(it),apply:()=>S.applyInstrument(payload)});
      card.classList.add('family-item');card.dataset.family=f.name;
      card.insertBefore(el('span',{class:'family-icon'},f.icon),card.querySelector('.nm'));
      if(!all||lib.favOnly&&!lib.favs.has(key))card.append(el('small',{},it.name));
      cards.push(card);
    }
    if(cards.length) list.append(el('div',{class:'family-list'},[
      el('p',{},'Drag to a track or double-click. Each track has its own presets and controls.'),...cards]));
  };
  F.open=(id,name)=>{
    const s=S.store, t=s.track(id);
    if(!t)return;
    const f=name?F.list().find(f=>f.name===name):F.forTrack(t);
    if(!f)return;
    s.selectTrack(id);
    document.querySelector('dialog.family-panel')?.close();
    const title=f.name==='Voices'?'Singers':f.name;
    const dlg=el('dialog',{class:'family-panel','aria-label':title+' presets'});
    const close=()=>dlg.close();
    const guard=()=>{if(s.track(id)!==t){close();return false;}return true;};
    const stop=e=>{if(e.key==='Escape'){e.preventDefault();close();}e.stopPropagation();};
    dlg.addEventListener('keydown',stop);
    dlg.addEventListener('close',()=>dlg.remove(),{once:true});
    const button=(title,fn,style='')=>el('button',{class:'btn '+style,onclick:()=>{if(guard())fn();}},title);
    const isGuitar=f.name==='Guitar', native=isGuitar&&guitarPlugin();
    function show(){
      if(!guard())return;
      const active=isViva(t.plugin);
      const current=f.options.findIndex(o=>o.it.name===t.instrument);
      const choose=i=>{
        if(!guard())return;
        const it=f.options[i]?.it;if(!it)return;
        if(it.engine==='vozviva'&&t.engine==='vozviva'&&!t.plugin){
          S.vozViva.setSinger(t,it.params.vv.voice);
        } else S.applyInstrument({...it,fromPresetPanel:true},id);
        show();
      };
      const select=el('select',{'aria-label':'Instrument preset',onchange:e=>choose(+e.target.value)});
      if(current<0)select.append(el('option',{selected:true,disabled:true},t.instrument));
      const groups=new Map();
      f.options.forEach(({it,group},i)=>{
        if(!groups.has(group)){const row=el('optgroup',{label:group});groups.set(group,row);select.append(row);}
        groups.get(group).append(el('option',{value:i,selected:current===i},it.engine==='vozviva'?S.vozViva.label(it.params.vv.voice):it.name));
      });
      const total=f.options.length;
      const control=(field,title,min,max)=>{
        const fmt=x=>Math.round(x*100)+(field==='vol'?'%':x===0?' C':'');
        const value=el('b',{},fmt(t[field]));
        const knob=el('input',{type:'range',min,max,step:0.01,value:t[field],
          oninput:e=>value.textContent=fmt(+e.target.value),
          onchange:e=>{if(guard())s.mutate(title,()=>t[field]=+e.target.value);}});
        return el('label',{},[title,knob,value]);
      };
      const hasEditor=!['harp','bowed'].includes(t.engine);
      const panel={rig:S.rigPanel,pianorig:S.prigPanel,windrig:S.wrigPanel}[t.engine];
      const advanced=()=>{close();s.selectTrack(t.id);if(panel)panel.open(id);else S.app.showView('instrument');};
      const voice=t.engine==='vozviva'&&!active;
      const extra=[];
      const ensemble=S.ensemble.is(t);
      if(ensemble)extra.push(S.ensemble.controls(t));
      if(t.engine==='bass'&&!t.plugin&&!t.sampler)extra.push(S.bass.controls(t));
      if(voice){
        const voices=el('div',{class:'singer-list'},f.options.map(({it},i)=>{
          const card=S.vozViva.guide(it.params.vv.voice,i===current?null:()=>choose(i));
          if(i===current)card.classList.add('current');
          return card;
        }));
        extra.push(el('details',{},[el('summary',{},'Compare singers · previews keep your current take'),voices]));
        extra.push(S.vozViva.guide(t.params.vv.voice));
        // Use the same validated controls and listeners as the inspector.
        const rows=S.vozViva.inspectorRows(t).filter(r=>r&&['Vowel'].includes(r.firstChild?.textContent));
        for(const r of rows)r.addEventListener('click',e=>{if(e.target.tagName==='BUTTON')show();});
        if(S.d26?.is(t))extra.push(S.d26.panel(t));
        if(rows.length)extra.push(el('div',{class:'family-voice'},rows));
      }
      const favorite=current>=0?'inst:'+t.instrument:null;
      const star=button(S.library.favs.has(favorite)?'★':'☆',()=>{
        const favs=S.library.favs;favs.has(favorite)?favs.delete(favorite):favs.add(favorite);
        localStorage.setItem('scoredaw.favs',JSON.stringify([...favs]));S.library.render();show();
      });
      star.title='Favorite this preset';
      dlg.replaceChildren(
        el('header',{},[el('span',{},f.icon+'  '+title),button('Done',close)]),
        el('p',{},'TRACK   /   '+t.name),
        (voice||ensemble)&&total===1?document.createDocumentFragment():el('div',{class:'family-pick'},[
          button('‹',()=>choose(current<=0?total-1:current-1)),select,button('›',()=>choose((current+1)%total)),favorite?star:null]),
        el('div',{class:'family-level'},[control('vol','Volume',0,1),control('pan','Pan',-1,1)]),
        ...extra,
        el('footer',{},[
          (voice||ensemble)&&total===1&&favorite?star:null,
          !active&&!voice&&!ensemble?button('▶  Listen',()=>S.inspector.listen(t)):null,
          !active&&!voice&&hasEditor?button(panel?'Open '+({rig:'Guitar',pianorig:'Piano',windrig:'Wind'}[t.engine])+' Rig':'More controls',advanced,'primary'):null,
          native?button(active?'Open Guitarra Viva · VST3':'Use Guitarra Viva · 40 presets',async()=>{
            if(!active)S.desktop.useInstrument(native,id);
            close();await S.desktop.openEditor(t,0);
          },'family-vst'):null
        ]),
        el('small',{},active?'Select a built-in preset above to switch back.':voice?'Lyrics, vocal arc and performance options are in the Inspector.':'Changes apply only to this track. Notes and clips stay in place.')
      );
    }
    dlg.addEventListener('d26refresh',show);
    document.body.append(dlg);show();dlg.showModal();
  };
})(window.SDAW);
