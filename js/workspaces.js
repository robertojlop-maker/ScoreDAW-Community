/* The workspace controls panels and editors only. Song, selection and transport are shared. */
(function(D){
 'use strict';
 const W=D.workspaces={}, $=s=>document.querySelector(s),el=D.el;
 const isScore=v=>['score','tab','scoretab'].includes(v);
 const fretted=t=>['guitar','bass'].includes(t?.type);
 const read=(k,d)=>{try{return JSON.parse(localStorage.getItem('scoredaw.'+k))??d}catch{return d}};
 const save=(k,x)=>{try{localStorage.setItem('scoredaw.'+k,JSON.stringify(x))}catch{}};
 const icons={
   classic:'M3 4h18v16H3zM8 4v16m8-16v16M8 12h8',
   daw:'M3 5h18M3 12h18M3 19h18M5 3h6v4H5zm8 7h6v4h-6zM6 17h8v4H6z',
   score:'M15 17V4l5 2M3 7h9M3 11h9M3 15h6M3 19h5M15 17a3 2.4 -15 1 1 -6 1 3 2.4 -15 1 1 6 -1',
   width:'M3 4v16M21 4v16M6 12h12m-9-3-3 3 3 3m6-6 3 3-3 3',
   full:'M5 3h14v18H5zM9 8h6m-6 4h6m-6 4h4',
   plus:'M4 12h16M12 4v16',minus:'M4 12h16'
 };
 function icon(key,text,title,fn){
   const b=el('button',{type:'button',title,'aria-label':title,'data-help':title,onclick:fn});
   b.innerHTML='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[key]+'"/></svg>';
   if(text)b.append(el('span',{},text));return b;
 }
 W.key=()=>W.mode==='daw'?'scoredaw.layout.daw':'scoredaw.layout';
 const preference=t=>t?.type==='audio'?'wave':W.mode==='daw'?(t?.type==='drums'?'pattern':'pianoroll'):
   t?.type==='drums'&&W.mode!=='score'?'pattern':fretted(t)?(W.mode==='score'?W.notation:t.type==='guitar'?'scoretab':'score'):'score';
 W.switchTo=(mode,view)=>{
   if(!['classic','score','daw'].includes(mode))mode='classic';
   const L=D.layout;
   if(mode==='score')D.app.focusZone='notation';
   else if(W.mode==='score'&&mode==='daw')D.app.focusZone='arrange';
   W.mode=document.body.dataset.desk=mode;save('desk',mode);
   L.state=Object.assign(L.defaults(),mode==='score'?{}:read(mode==='daw'?'layout.daw':'layout',{}));
   if(mode==='daw'&&!read('layout.daw',null))L.state.arrH=Math.max(145,Math.min(350,Math.round($('#center').clientHeight*.46)));
   if(view)L.state.edOpen=true;
   document.querySelectorAll('[data-workspace]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.workspace===mode));
   L.apply();
   if(mode==='daw'&&L.state.inOpen&&L.state.arrOpen&&L.state.edOpen){
     const h=$('#center').clientHeight;
     if(h>0&&L.state.arrH+L.state.inH+250>h){
       L.state.arrH=Math.max(138,Math.floor(h*.40));L.state.inH=Math.max(90,Math.min(L.state.inH,h-L.state.arrH-250));L.apply();
     }
   }
   const t=D.store.selTrack();
   if(t?.type==='drums')D.pattern.rack.open[t.id]=true;
   D.app.showView(view||preference(t));
   if(isScore(D.app.view)&&W.zoom!=='full')D.notation.scrollToTick(D.store.sel.cursor);
   if(mode!=='score')requestAnimationFrame(()=>$('#arrScroll .trk-head.sel')?.scrollIntoView({block:'nearest'}));
 };
 W.open=v=>{
   if(W.mode==='score'&&!isScore(v))return W.switchTo('daw',v);
   if(W.mode==='daw'&&isScore(v))return W.switchTo('score',v);
   if(!D.layout.state.edOpen)D.layout.toggle('edOpen');
   if(isScore(v)&&fretted(D.store.selTrack())){W.notation=v;save('deskNotation',v);}
   D.app.showView(v);
 };
 W.resolve=v=>{
   if(!W.mode)return v;
   const t=D.store.selTrack();
   if(t?.type==='audio'&&!['mixer','instrument'].includes(v))v='wave';
   else if(v==='wave'||(W.mode==='score'&&!isScore(v))||(W.mode==='daw'&&isScore(v)))v=preference(t);
   if(!fretted(t)&&isScore(v))v='score';
   document.body.dataset.edit=v;
   if(isScore(v)&&W.mode==='score')D.app.focusZone='notation';
   for(const n of document.querySelectorAll('#editorTabs [data-view="tab"],#editorTabs [data-view="scoretab"]'))n.disabled=!fretted(t);
   $('#waveTab').hidden=t?.type!=='audio';
   return v;
 };
 function picker(){
   const s=D.store;
   return el('select',{class:'track-pick','aria-label':'Active track',onchange:e=>{s.selectTrack(e.target.value);D.app.showView(preference(s.selTrack()))}},
     s.song.tracks.map(t=>el('option',{value:t.id,selected:s.sel.trackId===t.id?true:null},t.name)));
 }
 W.wave=tools=>{
   const t=D.store.selTrack(),box=$('#view-wave');box.replaceChildren();
   if(!t)return;
   tools.append(picker());
   if(W.mode==='score'||!D.layout.state.arrOpen)tools.append(...D.liveRecording.buttons(t));
   box.append(el('h3',{},t.name+(t.frozen?' · Frozen audio':' · Audio')));
   const clips=t.clips.filter(c=>c.kind==='audio').sort((a,b)=>a.start-b.start);
   if(!clips.length)box.append(el('p',{},'On the audio track, use the red circle to record, or the upload arrow to add an audio file to this track.'));
   for(const c of clips){
     const b=el('button',{class:'wave-block',title:'Select and edit this audio clip',onclick:()=>{
       D.store.selectClip(t.id,c.id);D.audioClipEditor.open(c.id);
     }},'Bar '+D.barText(c.start)+'   ·   '+(c.len*D.audio.tickDur()).toFixed(2)+' s   ·   Edit audio…');
     const a=D.samples.peaks(c.sampleId),buf=D.samples.buffer(c.sampleId);
     if(a&&buf){
       const cv=el('canvas',{width:1024,height:80}),g=cv.getContext('2d'),dt=D.audio.tickDur();
       const off=(c.offsetTicks||0)*dt+(c.offset||0),span=Math.min(buf.duration-off,c.len*dt);
       g.fillStyle='#52d6c2';
       for(let i=0;i<1024;i++){
         const time=off+span*(c.reverse?1023-i:i)/1024;
         const amp=Math.max(1,(a[Math.floor(a.length*time/buf.duration)]||0)*39);
         g.fillRect(i,40-amp,1,2*amp);
       }
       b.append(cv);
     }
     box.append(b);
   }
 };
 W.notation=read('deskNotation','scoretab');if(!isScore(W.notation))W.notation='scoretab';
 W.zoom=read('scoreZoom','width');
 W.fit=(reset=false)=>{
   const paper=$('#paper'),view=$('#view-notation');
   if(!view?.clientWidth||!paper.offsetWidth||!$('#scorePercent'))return;
   const w=(view.clientWidth-8-($('#npal')?.offsetWidth||0))/(paper.offsetWidth+32),
     h=(view.clientHeight-6)/(paper.offsetHeight+24);
   W.scale=Math.max(.001,Math.min(3,W.zoom==='full'?Math.min(w,h,1):Number(W.zoom)||Math.min(1,w)));
   paper.style.zoom=W.scale;
   $('#scorePercent').textContent=+(W.scale*100).toFixed(W.scale<.1?1:0)+'%';
   for(const x of ['width','full'])$('#fit-'+x).setAttribute('aria-pressed',W.zoom===x);
   if(reset||W.zoom==='full'){view.scrollTop=0;view.scrollLeft=0}
 };
 W.setZoom=z=>{
   const v=$('#view-notation'),old=W.scale||1,x=(v.scrollLeft+v.clientWidth/2)/old,y=(v.scrollTop+v.clientHeight/2)/old;
   W.zoom=typeof z==='number'?Math.max(.001,Math.min(3,z)):z;save('scoreZoom',W.zoom);W.fit();
   if(z!=='full'){v.scrollTop=y*W.scale-v.clientHeight/2;v.scrollLeft=x*W.scale-v.clientWidth/2}
 };
 W.init=(tb,title,second,liveStatus,main)=>{
   if($('#workspaceBar'))return;
   title.textContent='Tracks';
   const bar=el('div',{id:'workspaceBar',role:'toolbar','aria-label':'Song and workspaces'}),layouts=el('div',{class:'desk-switch',role:'group','aria-label':'Workspace'});
   const pop=$('#uiMorePop'),rec=$('#btnRec'),live=$('#btnLiveRecord');
   live.textContent='Live audio / MIDI · new tracks…';rec.textContent='Record played notes   (R)';rec.className='btn';
   for(const b of [live,rec]){b.setAttribute('role','menuitem');pop.append(b)}
   const add=el('button',{class:'btn',id:'addAudio',title:'Add an empty audio track to record or import a file',onclick:D.liveRecording.addTrack},'＋ Audio');
   main.append(add);
   const create=$('#btnAutoSong');create.classList.add('primary');
   bar.append(el('span',{class:'ui-tb-title'},'Song'),create,second,liveStatus,el('div',{class:'spacer'}),layouts);
   $('#main').before(bar);
   for(const [key,label,hint] of [['classic','Classic','All editors and panels'],['daw','DAW','Tracks, Pattern, Piano Roll, Mixer and Generator'],['score','Score','Focus on the score and tablature']]){
     const b=icon(key,label,label+' · '+hint,()=>W.switchTo(key));b.dataset.workspace=key;layouts.append(b);
   }
   const tabs=$('#editorTabs'),seq=el('div',{class:'desk-seq'}),score=el('div',{class:'desk-score'});
   for(const b of [...tabs.querySelectorAll('.tab')])(isScore(b.dataset.view)?score:seq).append(b);
   const wave=el('button',{class:'tab',id:'waveTab','data-view':'wave',onclick:()=>D.app.showView('wave')},'∿ Audio');
   tabs.append(seq,score,wave);$('#editorBody').append(el('div',{class:'view',id:'view-wave'}));
   const controls=el('div',{id:'scoreZoom',role:'group','aria-label':'Score zoom'});
   const change=d=>W.setZoom(Math.round((W.scale||1)*d*1000)/1000);
   controls.append(icon('minus','','Zoom out',()=>change(.8)),el('button',{id:'scorePercent',title:'Reset score to 100%',onclick:()=>W.setZoom(1)},'100%'),icon('plus','','Zoom in',()=>change(1.25)));
   for(const [key,label] of [['width','Fit width'],['full','Entire score']]){
     const b=icon(key,'',label,()=>W.setZoom(key));b.id='fit-'+key;controls.append(b);
   }
   tabs.after(controls);
   $('#view-notation').addEventListener('wheel',e=>{if(e.ctrlKey){e.preventDefault();change(e.deltaY>0?.8:1.25)}},{passive:false});
   W.switchTo(read('desk','classic'));
   D.hand?.init();
 };
})(window.SDAW);
