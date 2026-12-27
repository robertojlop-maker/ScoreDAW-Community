/* Studying the fretting hand is read only. The optional track review
   below has an explicit preview, confirmation and a single undo step. */
(function(D){
'use strict';
const P=D.handPlan,colors=D.handScene.colors,$=s=>document.querySelector(s);
const H=D.hand={},key='scoredaw.fretHand.v1',clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
const prefs={w:738,hand:100,strict:false,flip:false,studio:true,roll:28,tilt:22,open:false};
try{const raw=JSON.parse(localStorage.getItem(key));if(raw&&Number.isFinite(raw.w)&&Number.isFinite(raw.hand)){
 for(const k of ['left','top','w','hand'])if(Number.isFinite(raw[k]))prefs[k]=raw[k];prefs.strict=!!raw.strict;prefs.flip=!!raw.flip;prefs.open=!!raw.open;prefs.studio=raw.studio!==false;
 if(Number.isFinite(raw.roll))prefs.roll=clamp(raw.roll,0,46);if(Number.isFinite(raw.tilt))prefs.tilt=clamp(raw.tilt,-38,45)
}}catch{}
const save=()=>{try{localStorage.setItem(key,JSON.stringify(prefs))}catch{}};
const icon='<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12V6a1.7 1.7 0 0 1 3.4 0v5-7a1.7 1.7 0 0 1 3.4 0v7-8a1.7 1.7 0 0 1 3.4 0v8-6a1.7 1.7 0 0 1 3.4 0v8l1.2-2a1.65 1.65 0 0 1 3 1.4l-4.4 7a7 7 0 0 1-6 3C7 22 5 18 5 12Z"/></svg>';
let lastSource=null;
let root,toggle,stage,scene,trackPick,menuKey='',source='auto',cache=null,shapeKey='',hold=null,stamp='',preview=null,full=false,min=false,focus=false;
let changed=true,tabMode=false,nowTick=0,anchor=null,lastCursor=-1,prevTime=0;
const find=q=>root.querySelector(q);
const text=(q,v)=>{const el=find(q);if(el.textContent!==String(v))el.textContent=v};
function setAttr(q,n,v){const e=find(q);if(e.getAttribute(n)!==String(v))e.setAttribute(n,String(v))}
const usable=t=>t&&(t.type==='guitar'||t.type==='bass');

const timeOf=x=>x.time,at=x=>x.tick;
function limit(){
 const app=$('#app'),w=app.clientWidth,h=app.clientHeight;
 const maxW=Math.min(w-18,Math.max(408,(h-234)*(prefs.studio?1.91:2.22))),minW=Math.min(480,maxW);
 const width=clamp(full?maxW:prefs.w,minW,maxW);
 root.style.width=width+'px';root.style.maxHeight=(h-16)+'px';
 const tall=root.offsetHeight;
 const x=full?(w-width)/2:prefs.left??(w-width-25),y=full?(h-tall)/2:prefs.top??Math.max(108,(h-tall)*.44);
 root.style.left=clamp(x,6,Math.max(6,w-width-7))+'px';root.style.top=clamp(y,6,Math.max(6,h-tall-6))+'px'
}
function geometry(){
 if(!root||root.hidden)return;
 root.classList.toggle('is-mini',min);root.classList.toggle('is-max',full);
 limit();shapeKey='';render()
}
function drag(grip,size){
 grip.onpointerdown=e=>{
  if(e.button!==0||e.target.closest('button,input,select')||full)return;
  e.preventDefault();grip.setPointerCapture(e.pointerId);
  const sx=e.clientX,sy=e.clientY,x=root.offsetLeft,y=root.offsetTop,w=root.offsetWidth;let raf;
  grip.onpointermove=m=>{
   const dx=(m.clientX-sx)/D.app.scale,dy=(m.clientY-sy)/D.app.scale;
   if(size){prefs.w=clamp(w+dx,410,$('#app').clientWidth-x-7);prefs.left=x;prefs.top=y}
   else{prefs.left=x+dx;prefs.top=y+dy}
   if(!raf)raf=requestAnimationFrame(()=>{raf=0;if(size)geometry();else limit()})
  };
  grip.onlostpointercapture=()=>{grip.onpointermove=null;cancelAnimationFrame(raf);limit();prefs.left=root.offsetLeft;prefs.top=root.offsetTop;prefs.w=root.offsetWidth;save();geometry()}
 }
}
function refreshSource(){
 const s=D.store,ts=s.song.tracks.filter(usable),sel=s.selTrack();
 if(!['auto','map','builder'].includes(source)&&!ts.some(x=>x.id===source))source='auto';
 const t=source==='auto'?(usable(sel)?sel:ts.find(x=>x.type==='guitar'&&x.clips.length)||ts.find(x=>x.type==='guitar')||ts[0]):ts.find(x=>x.id===source);
 const name=ts.map(x=>x.id+' '+x.name).join('|')+'-'+t?.id+'-'+source;
 if(name!==menuKey){
   const opts=[['auto','Seguir pista'+(source==='auto'?' · '+(t?t.name:'Acordes'):'')],...ts.map(q=>[q.id,q.name]),['map','Acordes de la canción'],['builder','Constructor de acordes']];
   trackPick.replaceChildren(...opts.map(([id,title])=>new Option(title,id,false,id===source)));menuKey=name
 }

 return t
}
// Chord chart mode is a separate suggested voicing, never confused with the
// actual played voicing. Respect slash bass and favor thirds, sevenths and color.
function chordShape(symbol,fromBuilder){
 const T=CONFIG.guitar.tuning,c=D.parseChord(symbol),outline={notes:[],base:1,groups:[],missed:0};
 if(!c||(!fromBuilder&&symbol!==c.name))return {...outline,unknown:true};
 function map(frets){return frets.flatMap((f,s)=>f<0?[]:[{pitch:T[s]+f,fret:f,string:s,start:0,dur:1}])}
 if(fromBuilder)return P.solve(map(D.chordVoicing(D.input.chordRoot,D.CHORDS[D.input.chordType])),T);
 const bass=c.bass??c.root,all=c.intervals.map(v=>(c.root+v)%12),want=new Set(all);
 let best=null;
 for(let low=0;low<3;low++)for(let b=(bass-T[low]%12+12)%12;b<=13;b+=12){
  for(let pos=Math.max(1,b-3);pos<=(b||4);pos++){
    const frets=T.map(()=>-1);frets[low]=b;
    function rec(j,used){
      if(j===6){
       if(used<3)return;
       const a=map(frets),pcs=new Set(a.map(n=>n.pitch%12));
       let cost=.31*pos+Math.abs(Math.min(5,all.length+1)-used)*1.1+(low===2?1:0);
       for(const v of c.intervals)if(!pcs.has((c.root+v)%12))cost+=v===7?1:v===0?6:12;
       if(best&&cost>=best.value)return;
       const form=P.solve(a,T,{},pos);
       if(form.stretch||form.missed)return;
       const value=cost+form.score*.2;
       if(!best||value<best.value)best={value,form,partial:[...want].some(pc=>!pcs.has(pc))};
       return
      }
      for(let f=(pos<=2?0:pos);f<=pos+3;f++){
        if((f&&f<pos)||!want.has((T[j]+f)%12)||T[j]+f<=T[low]+b)continue;
        frets[j]=f;rec(j+1,used+1)
      }
      frets[j]=-1;rec(j+1,used)
    }
    rec(low+1,1)
  }
 }
 return best?{...best.form,partial:best.partial}:{...outline,unknown:true}
}
function rebuild(){
 const s=D.store,A=D.audio,t=refreshSource(),pat=A.patternMode?s.selPattern():null;
 const patOn=!!pat&&pat.kind==='notes'&&t===s.selTrack()&&!!t;
 const tune=t?.type==='bass'?D.BASS_TUNING:CONFIG.guitar.tuning;
 const chords=(s.song.chords||[]).slice().sort((a,b)=>a.tick-b.tick);
 const notes=t?(patOn?pat.notes:s.trackNotes(t)):[];
 cache={t,tune,pat:patOn?pat:null,chords,chart:new Map(),...P.index(notes,tune)};
 if(!t)cache.starts=chords.map(c=>c.tick);
 changed=false;shapeKey='';stamp='';
}
function cursor(){
 const A=D.audio,s=D.store,playing=A.playing;
 if(playing){anchor=null;preview=null;prevTime=A.heardTick();return prevTime}
 if(focus){focus=false;anchor=A.getTick()}
 if(anchor!==null&&Math.abs(prevTime-A.getTick())>.0001)anchor=A.getTick();
 prevTime=A.getTick();
 if(cache.pat)return anchor??(A.stopTick||0);
 return anchor??s.sel.cursor??0
}
function render(){
 if(!root||root.hidden||!D.store?.song||D.audio.offline)return;
 const A=D.audio,s=D.store;
 if(changed||!cache||tabMode!==A.patternMode||cache.song!==s.song||cache.revision!==s.revision){
   tabMode=A.patternMode;rebuild();cache.song=s.song;cache.revision=s.revision
 }
 if(lastCursor!==s.sel.cursor){lastCursor=s.sel.cursor;if(!A.playing)anchor=null}
 const c=cache,B=D.barTicks(),live=cursor();focus=!!A.playing;
 const tick=hold??live;
 nowTick=tick;
 const where=c.pat?(D.app.patPreview?D.app.previewOffset:D.notation.patternPlace?.()||0):0;
 const t0=tick+where,i=P.before(c.rows,tick,timeOf),ci=P.before(c.chords,t0,at),k=P.before(c.starts,tick);
 const meter=s.song.timeSig||[4,4],bar=Math.floor(t0/B)+1,beat=Math.floor((t0%B)*meter[0]/B)+1;
 const builder=source==='builder',manual=builder||(!A.playing&&preview),map=!c.t;
 const name=builder?D.NOTE_NAMES[D.input.chordRoot]+D.input.chordType:c.chords[ci]?.name||'';
 const next=builder?'':c.chords[ci+1]?.name;
 const state=builder?'Constructor':source==='map'&&hold===null?'Acordes':hold!==null?'En estudio':A.playing?(c.pat?'Patrón':'En vivo'):preview?'Entrada':'Cursor';
 const id=[i,ci,bar,beat,state,preview?.id,name,where,k].join('|');
 if(!min)scene.phase(A.playing&&!manual&&!map?tick:null);
 if(H.current)H.current.tick=tick;
 if(id===stamp&&shapeKey)return;
 stamp=id;
 setAttr('[data-act=map]','aria-pressed',source==='map');
 setAttr('[data-act=strict]','aria-pressed',prefs.strict);
 find('[data-act=strict]').disabled=!!map;
 find('[data-act=review]').hidden=c.t?.type!=='guitar'||!!c.pat;
 text('[data-act=strict]',prefs.strict?'TAB exacta':'Adaptar');
 const label=builder?'ACORDE':c.pat?'PATRÓN':'ARMONÍA';
 text('.fh-ch',name||'—');text('.fh-kicker',label);
 text('.fh-next',next&&next!==name?'→  '+next:'');text('.fh-time',builder?'':(c.pat?'PAT · ':'')+'Compás '+bar+'  ·  '+beat+'/'+meter[0]);
 text('.fh-state',state);root.classList.toggle('is-live',A.playing&&hold===null&&!builder);
 const btn=find('[data-act=follow]');btn.setAttribute('aria-pressed',String(hold===null));btn.textContent=hold===null?'Siguiendo':'Reanudar';btn.disabled=builder;
 find('[data-act=prev]').disabled=builder||k<0||k===0&&c.starts[0]>=tick-.0001;
 find('[data-act=next]').disabled=builder||k>=c.starts.length-1;
 const visual=(manual&&!builder?'p'+preview.id:map?'map'+name:'row'+i);
 if(visual===shapeKey)return;
 let shape;
 if(preview&&!A.playing&&!builder)shape=preview.shape;
 else if(map){
   if(!c.chart.has(name))c.chart.set(name,chordShape(name,builder));
   shape=c.chart.get(name)
 }else {
   shape=P.pose(c,i,c.tune);
   if(shape.stretch&&!prefs.strict){
     if(!c.rows[i].adapt)c.rows[i].adapt=P.alternative(shape,c.tune);
     shape=c.rows[i].adapt
   }
 }
 const needSlide=!!shapeKey;shapeKey=visual;
 const notes=shape.notes;
 let tech=new Set();
 for(const n of notes){
   const t=n.tech||{};
   if(t.bend)tech.add('Bend'+(typeof t.bend==='number'?' +'+t.bend:''));if(t.slide)tech.add('Slide');if(t.vib||t.wvib)tech.add('Vibrato');
   if(t.hammer||t.ho||t.h)tech.add('Hammer-on');if(t.pull||t.po||t.p)tech.add('Pull-off');if(t.harmonic||t.harm||t.aharm||t.pinch)tech.add('Armónico');if(t.tap)tech.add('Tapping');if(t.mute)tech.add('Apagada');
   if(t.pm||t.palmMute)tech.add('Palm mute')
 }
 if(shape.substitution)tech.add('Cambio de dedo');
 const bars=shape.groups.filter(g=>g.lo<g.hi).map(g=>'Cejilla · '+g.fret+'  ('+(c.tune.length-g.lo)+'–'+(c.tune.length-g.hi)+')');
 const message=shape.unknown?'Sin postura para este símbolo':shape.missed?'Fuera del diapasón · '+shape.missed+' sin ubicar':shape.stretch?'Extensión difícil · revisa la tablatura':
 !notes.length?(c.starts.length?'Silencio':'Sin notas en la pista'):
 [map?(builder?'Diagrama del constructor':shape.partial?'Acorde sugerido · parcial':'Acorde sugerido'):shape.reduced?'Sin '+shape.reduced+' duplicada'+(shape.reduced>1?'s':''):shape.alternate?'Mismas notas · otras cuerdas':shape.adjusted?'Posición sugerida':'',...bars,...tech].filter(Boolean).join('  ·  ')||
 (notes.length===1?D.midiToName(notes[0].pitch)+'  ·  '+(notes[0].finger?P.names[notes[0].finger]:'Al aire'):notes.length+' cuerdas');
 text('.fh-info',message);find('.fh-info').title=message+(shape.reduced?' · Conserva melodía y bajo. Solo se omiten notas repetidas de la misma clase en la guía.':'');
 root.classList.toggle('fh-warn',!!(shape.stretch||shape.unknown||shape.missed||shape.reduced||shape.alternate));
 const cells=find('.fh-grid');
 if(cells.children.length!==c.tune.length){
   cells.replaceChildren(...c.tune.map((v,j)=>{
      const div=document.createElement('div');
      div.innerHTML='<span></span><strong></strong><small></small>';return div
   }))
 }
 for(let j=0;j<c.tune.length;j++){
   const note=notes.find(n=>n.string===j),el=cells.children[j],f=note?.finger;
   el.className=note?'hit':'';el.style.setProperty('--finger',colors[f]||'#a6adc8');
   const desc=note?(note.fret===0?'Al aire':P.names[f]||'Revisar'):'Sin tocar';
   el.firstChild.textContent=(c.tune.length-j)+'ª '+D.NOTE_NAMES[c.tune[j]%12];
   el.children[1].textContent=note?(note.fret||'0'):'×';el.lastChild.textContent=note?D.midiToName(note.pitch)+' · '+(f||(!note.fret?'Aire':'?')):'—';
   el.title=el.firstChild.textContent+'  ·  '+desc+(note?'  ·  '+D.midiToName(note.pitch)+'  ·  Traste '+note.fret:'')
 }
 H.current={shape,tick,name,track:c.t?.name};
 if(!min){
   let cue=null;
   if(A.playing&&!map&&hold===null&&c.rows[i+1]){
     const next=c.rows[i+1];
     let following=P.pose(c,i+1,c.tune);
     if(!prefs.strict&&following.stretch)following=next.adapt??(next.adapt=P.alternative(following,c.tune));
     if(!following.stretch&&!following.missed)cue={tick:next.time,pose:following}
   }
   scene.render(shape,c.tune,prefs,needSlide&&A.playing&&hold===null,cue)
 }
}
function step(dir){
 if(!cache||source==='builder')return;
 const a=cache.starts,k=P.before(a,nowTick);
 const next=dir>0?k+1:k-(k>=0&&Math.abs(a[k]-nowTick)<.0001?1:0);
 if(a[next]===undefined)return;
 hold=a[next];preview=null;stamp='';render()
}
function setTrack(v){if(v==='map'&&source!=='map')lastSource=source;source=v;hold=null;anchor=null;preview=null;menuKey='';changed=true;render()}
function review(){
 const s=D.store,t=cache?.t,song=s.song,stamp=s.revision;
 if(t?.type!=='guitar')return;
 if(D.audio.playing||s.rendering||D.liveRecording?.busy()||t.frozen)return D.toast('Pausa la reproducción y usa una pista de guitarra sin congelar.');
 const edit=D.guitarPlay.plan(song,t),r=edit.report;
 const dialog=document.createElement('dialog');dialog.id='fh-review';dialog.setAttribute('aria-labelledby','fh-review-name');
 const line=(tag,value)=>{const item=document.createElement(tag);item.textContent=value;dialog.append(item);return item};
 line('small','MANO IZQUIERDA · PISTA COMPLETA');
 line('h2',t.name).id='fh-review-name';
 if(r.blocked)line('p','No se pudo resolver la pista completa. Se conservará la versión original.');
 else if(!r.changed)line('p','La revisión de '+r.notes+' notas no propone cambios de digitación.');
 else{
  line('p','Revisión de '+r.notes+' notas. Se proponen estos ajustes en la tablatura y en la interpretación de esta pista.');
  const list=line('ul','');
  for(const [v,label] of [[r.moved,'Notas en otra cuerda o traste'],[r.octaves,'Cambios de octava'],[r.duplicates,'Duplicaciones que se omiten'],[r.released,'Duraciones ajustadas'],[r.rolled,'Acordes repartidos en el tiempo'],[r.ornaments,'Articulaciones ajustadas']]){
   if(v){const li=document.createElement('li');li.textContent=label+' · '+v;list.append(li)}
  }
  line('p','Puedes deshacer todos los cambios con Ctrl+Z.');
 }
 if(r.shifts)line('p','Cambios rápidos que merece la pena practicar despacio · '+r.shifts);
 const actions=line('footer','');
 const cancel=document.createElement('button');cancel.className='btn';cancel.textContent=r.changed&&!r.blocked?'Cancelar':'Cerrar';cancel.onclick=()=>dialog.close();actions.append(cancel);
 if(r.changed&&!r.blocked){
   const apply=document.createElement('button');apply.className='btn primary';apply.textContent='Aplicar a la pista';apply.id='fh-apply';
   apply.onclick=()=>{
     dialog.close();
     if(song!==s.song||s.revision!==stamp||D.audio.playing||s.rendering||D.liveRecording?.busy()||t.frozen)return D.toast('Vuelve a revisar la pista antes de aplicar los cambios.');
     s.mutate('Revisar digitación',()=>{edit.apply()});
     changed=true;preview=null;render();D.toast('Digitación actualizada · Ctrl+Z para deshacer')
   };
   actions.append(apply)
 }
 dialog.addEventListener('close',()=>dialog.remove(),{once:true});
 dialog.addEventListener('keydown',e=>e.stopPropagation());
 document.body.append(dialog);dialog.showModal()
}
function click(action){
 if(action==='review')return review();
 if(action==='close')return H.toggle(false);
 if(action==='map')return setTrack(source==='map'?(lastSource||'auto'):'map');
 if(action==='strict')prefs.strict=!prefs.strict;
 if(action==='flip')prefs.flip=!prefs.flip;
 if(action==='mini'){min=!min;full=false}
 if(action==='max'){full=!full;min=false}
 if(action==='prev'||action==='next')return step(action==='prev'?-1:1);
 if(action==='follow'){hold=hold===null?nowTick:null;preview=null}
 if(action==='studio'){prefs.studio=!prefs.studio;cameraUI()}
 if(action==='home'){prefs.roll=28;prefs.tilt=22;prefs.studio=true;cameraUI();delete prefs.left;delete prefs.top;prefs.w=738;full=min=false}
 setAttr('[data-act=flip]','aria-pressed',prefs.flip);
 text('[data-act=flip]',prefs.flip?'De frente':'Como TAB');
 text('[data-act=mini]',min?'＋':'−');text('[data-act=max]',full?'❐':'⛶');
 save();geometry()
}
function cameraUI(){
 root.classList.toggle('fh-3d',prefs.studio);
 setAttr('[data-act=studio]','aria-pressed',prefs.studio);
 find('[data-act=flip]').hidden=prefs.studio;
}
function orbit(){
 const update=()=>{if(root.hidden||!prefs.studio)return;shapeKey='';render()};
 stage.onpointerdown=e=>{
   if(!prefs.studio||e.button!==0)return;
   e.preventDefault();stage.setPointerCapture(e.pointerId);
   const x=e.clientX,y=e.clientY,r=prefs.roll,t=prefs.tilt;
   let raf=0;
   stage.onpointermove=m=>{
    prefs.roll=clamp(r+(m.clientX-x)*.17,0,46);prefs.tilt=clamp(t+(m.clientY-y)*.2,-38,45);
    if(!raf)raf=requestAnimationFrame(()=>{raf=0;update()})
   };
   stage.onlostpointercapture=()=>{stage.onpointermove=null;save();update()}
 };
 stage.ondblclick=()=>{if(prefs.studio){prefs.roll=28;prefs.tilt=22;save();update()}}
}
function build(){
 root=document.createElement('section');root.id='frettingHand';root.setAttribute('role','region');root.setAttribute('aria-label','Mano izquierda · Digitación');root.hidden=true;
 root.innerHTML=`<header class="fh-top"><b>${icon} Mano izquierda</b><span class="fh-state"></span><i></i><button data-act="home" title="Restablecer tamaño y posición" aria-label="Restablecer posición">↺</button><button data-act="mini" title="Plegar o desplegar" aria-label="Plegar o desplegar">−</button><button data-act="max" title="Ampliar o restaurar" aria-label="Ampliar o restaurar">⛶</button><button data-act="close" title="Ocultar · F9" aria-label="Ocultar mano">×</button></header>
 <div class="fh-main">
 <div class="fh-select"><select aria-label="Pista de digitación" title="Seguir la selección, fijar una pista o consultar acordes"></select>
 <button data-act="review" title="Revisar la digitación de toda la pista de guitarra. Muestra los cambios antes de aplicarlos.">Revisar TAB</button>
 <button data-act="strict" title="Adaptar busca otras cuerdas y puede omitir notas duplicadas si no cabe la postura. TAB exacta mantiene la digitación escrita.">Adaptar</button>
 <button data-act="studio" title="Perspectiva 3D · Arrastra sobre el mástil para girar. Doble clic para centrar. Desactiva para ver la TAB plana.">3D</button>
 <button data-act="flip" title="Girar el mástil 180° entre la orientación de la tablatura y la vista de frente"></button>
 <label>Mano<input type="range" min="0" max="100" step="5" aria-label="Opacidad de la mano" title="Transparencia de la mano · 0 para ver solo la digitación"></label></div>
 <div class="fh-meta"><button class="fh-key" data-act="map" title="Ver el acorde completo sugerido. Vuelve a pulsar para seguir las notas de la pista."><small class="fh-kicker"></small><strong class="fh-ch"></strong><span class="fh-next"></span></button><div class="fh-info"></div><span class="fh-time"></span></div>
 <div class="fh-stage" aria-hidden="true"><canvas></canvas><canvas></canvas><canvas></canvas><canvas></canvas></div>
 <div class="fh-grid" aria-label="Cuerda, traste, nota y dedo"></div>
 <div class="fh-foot"><div class="fh-legend"></div><div class="fh-nav"><button data-act="prev" aria-label="Posición anterior" title="Estudiar la posición anterior">‹</button><button data-act="follow" title="Fijar la posición o volver al cursor y a la música">Siguiendo</button><button data-act="next" aria-label="Posición siguiente" title="Estudiar la posición siguiente">›</button></div></div>
 <div class="fh-resize" title="Arrastra para ajustar el tamaño"></div></div>`;
 $('#app').append(root);stage=find('.fh-stage');scene=D.handScene.Scene(stage);
 cameraUI();orbit();trackPick=find('select');trackPick.onchange=()=>{setTrack(trackPick.value);trackPick.blur()};
 const range=find('input');range.value=prefs.hand;
 range.oninput=()=>{prefs.hand=+range.value;shapeKey='';render()};range.onchange=save;
 range.onkeydown=e=>{if(e.key!=='F9')e.stopPropagation()};
 find('.fh-legend').innerHTML=P.names.map((s,i)=>'<span style="--finger:'+colors[i]+'"><b>'+i+'</b>'+(s||'Aire')+'</span>').join('');
 root.addEventListener('click',e=>{const b=e.target.closest('button[data-act]');if(b){click(b.dataset.act);b.blur()}});
 drag(find('.fh-top'),false);drag(find('.fh-resize'),true);
 find('header').ondblclick=e=>{if(!e.target.closest('button'))click('max')};
 setAttr('[data-act=flip]','aria-pressed',prefs.flip);
 text('[data-act=flip]',prefs.flip?'De frente':'Como TAB')
}
H.frame=()=>{if(!root||root.hidden)return;
 try{render()}catch(e){
   console.error('Fretting hand',e);H.toggle(false);D.toast('No se pudo mostrar la mano. El audio sigue disponible.')
 }};
H.toggle=(open=!!(!root||root.hidden))=>{
 if(!toggle||!root&&!open)return;
 if(!root)build();root.hidden=!open;prefs.open=open;save();
 toggle.setAttribute('aria-pressed',String(open));
 if(open){changed=true;anchor=D.audio.getTick()||null;lastCursor=D.store.sel.cursor;geometry();D.app.wakeFrame()}
 else{hold=null;preview=null;scene.stop();cache=null;H.current=null}
};
H.info=()=>scene?.info();
H.audition=(pitch,pos)=>{
 if(!root||root.hidden||D.audio.playing||!pos||!cache?.t||cache.t!==D.store.selTrack()||hold!==null)return;
 preview={id:performance.now(),shape:P.solve([{...pos,pitch,start:0,dur:1}],cache.tune)};
 render()
};
H.init=()=>{
 if(toggle)return;
 const bar=$('#workspaceBar .desk-switch');
 if(!bar)return;
 toggle=document.createElement('button');toggle.id='btnFretHand';toggle.innerHTML=icon+'<span>Mano</span>';
 toggle.title='Mano izquierda · F9';toggle.setAttribute('aria-label','Mano izquierda · F9');toggle.setAttribute('aria-pressed','false');
 toggle.onclick=()=>{H.toggle();toggle.blur()};bar.before(toggle);
 D.bus.on('songLoaded',()=>{anchor=hold=preview=null;changed=true;source='auto';menuKey=''});
 D.bus.on('change',()=>{changed=true;hold=preview=null});
 D.bus.on('selection',e=>{
   if(!root||root.hidden)return;
   requestAnimationFrame(H.frame);
   if(['track','pattern','clip'].includes(e?.type))changed=true;
   if(['cursor','notes','clip'].includes(e?.type)){anchor=hold=preview=null;stamp=''}
   if(e?.type==='track'&&source==='auto'){hold=preview=null}
 });
 D.bus.on('transport',()=>{anchor=D.audio.getTick();prevTime=anchor;preview=null;stamp=''});
 D.bus.on('layout',()=>{if(root&&!root.hidden)requestAnimationFrame(geometry)});
 window.addEventListener('resize',geometry);
 let firstUse=false;
 try{firstUse=localStorage.getItem(key)===null&&D.store.song?.tracks.some(usable)}catch{}
 if(prefs.open||firstUse)H.toggle(true)
};
})(window.SDAW);
